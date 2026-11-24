// Trains the selective-autocorrect logistic-regression model.
//   node scripts/train-model.mjs
// 1. Extract features for every out-of-vocabulary word in tests/benchmark/train.jsonl (label: is it a typo?)
// 2. Fit L2-regularised logistic regression (batch gradient descent)
// 3. Choose thresholds on the DEV split with a cost-sensitive utility:
//      +1 per typo fixed correctly, −1 per typo "fixed" to the wrong word, −2 per intentional word changed
//    (a wrong change costs more: users must notice it and undo it, ~5.5 s each — Alharbi & Stuerzlinger 2022)
// 4. Write src/data/gen/model.json (+ training report)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
const { extractFeatures, FEATURE_IDS } = await server.ssrLoadModule('/src/engine/features.js');
const { isEnglish } = await server.ssrLoadModule('/src/engine/dictionary.js');

let augSeed = 7;
const augRnd = () => ((augSeed = (augSeed * 48271) % 2147483647) / 2147483647);
const WORD = /^[A-Za-z'\-À-ſ]+$/;
const norm = (w) => w.toLowerCase().replace(/[^a-z']/g, '');

function examples(split) {
  const items = fs.readFileSync(path.join(root, `tests/benchmark/${split}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const out = [];
  for (const it of items) {
    const typedWords = it.tokens.map((t) => t.typed);
    let sentenceStart = true;
    it.tokens.forEach((t, k) => {
      const w = t.typed.replace(/^[^A-Za-z]+|[^A-Za-z']+$/g, '');
      const trailing = t.typed.slice(t.typed.indexOf(w) + w.length);
      const isStart = sentenceStart;
      sentenceStart = /[.!?]$/.test(t.typed);
      if (!w || !WORD.test(w) || w.length < 2 || isEnglish(w) || isEnglish(w.replace(/'s$/i, ''))) return;
      const f = extractFeatures(w, {
        prevWords: typedWords.slice(Math.max(0, k - 8), k),
        nextWords: typedWords.slice(k + 1, k + 5),
        sentenceStart: isStart,
      });
      // augmentation: half of the training names are treated as "not in the name list",
      // so the model also learns capitalization / context cues for unseen names
      if (split === 'train' && t.label === 'name' && augRnd() < 0.5) f.x.name_gaz = 0;
      const y = norm(t.typed) !== norm(t.intended) ? 1 : 0;
      const fixable = f.best && norm(f.best.word) === norm(t.intended.replace(/[^A-Za-z']/g, ''));
      out.push({ x: FEATURE_IDS.map((id) => f.x[id]), y, fixable, hasCand: !!f.best, label: t.label, word: w, trailing });
    });
  }
  return out;
}

const train = examples('train');
const dev = examples('dev');
console.log(`train: ${train.length} OOV words (${train.filter((e) => e.y).length} typos) · dev: ${dev.length} (${dev.filter((e) => e.y).length} typos)`);

// ---- logistic regression
const D = FEATURE_IDS.length;
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
let w = new Array(D).fill(0);
let b = 0;
const lambda = 0.002;
const lr = 0.5;
for (let epoch = 0; epoch < 4000; epoch++) {
  const gw = new Array(D).fill(0);
  let gb = 0;
  for (const e of train) {
    const p = sigmoid(b + e.x.reduce((s, v, i) => s + v * w[i], 0));
    const err = p - e.y;
    for (let i = 0; i < D; i++) gw[i] += err * e.x[i];
    gb += err;
  }
  for (let i = 0; i < D; i++) w[i] -= lr * (gw[i] / train.length + lambda * w[i]);
  b -= lr * gb / train.length;
}
const prob = (e) => sigmoid(b + e.x.reduce((s, v, i) => s + v * w[i], 0));

// ---- evaluation helpers
function auc(data) {
  const s = data.map((e) => [prob(e), e.y]).sort((a, c) => a[0] - c[0]);
  let rankSum = 0;
  s.forEach(([, y], i) => { if (y) rankSum += i + 1; });
  const pos = data.filter((e) => e.y).length;
  const neg = data.length - pos;
  return (rankSum - (pos * (pos + 1)) / 2) / (pos * neg);
}
function calibration(data, bins = 10) {
  const out = [];
  for (let k = 0; k < bins; k++) {
    const inBin = data.filter((e) => { const p = prob(e); return p >= k / bins && (p < (k + 1) / bins || k === bins - 1); });
    if (inBin.length) out.push({ bin: `${k / bins}-${(k + 1) / bins}`, n: inBin.length, meanP: inBin.reduce((s, e) => s + prob(e), 0) / inBin.length, rate: inBin.filter((e) => e.y).length / inBin.length });
  }
  const ece = out.reduce((s, r) => s + (r.n / data.length) * Math.abs(r.meanP - r.rate), 0);
  return { table: out, ece };
}
function utilityAt(data, tau) {
  let fixed = 0, wrongFix = 0, wrongChange = 0, missed = 0;
  for (const e of data) {
    const act = e.hasCand && prob(e) >= tau;
    if (e.y) { if (act && e.fixable) fixed++; else if (act) wrongFix++; else missed++; }
    else if (act) wrongChange++;
  }
  return { tau, fixed, wrongFix, wrongChange, missed, utility: fixed - wrongFix - 2 * wrongChange };
}

let bestT = null;
for (let t = 0.2; t <= 0.951; t += 0.025) {
  const u = utilityAt(dev, t);
  if (!bestT || u.utility > bestT.utility) bestT = u;
}
const tauAuto = +bestT.tau.toFixed(3);
const tauSuggest = +Math.max(0.1, tauAuto - 0.3).toFixed(3);

const weights = Object.fromEntries(FEATURE_IDS.map((id, i) => [id, +w[i].toFixed(4)]));
const model = {
  version: `lr-${new Date().toISOString().slice(0, 10)}`,
  note: 'Logistic regression trained by scripts/train-model.mjs on tests/benchmark/train.jsonl; thresholds tuned on dev.',
  bias: +b.toFixed(4),
  weights,
  thresholds: { auto: tauAuto, suggest: tauSuggest },
  metrics: { trainAUC: +auc(train).toFixed(4), devAUC: +auc(dev).toFixed(4), devECE: +calibration(dev).ece.toFixed(4), devAtThreshold: bestT },
};
fs.writeFileSync(path.join(root, 'src/data/gen/model.json'), JSON.stringify(model, null, 2));

let md = `# Model training report\n\n${model.version}\n\n- Training examples: ${train.length} OOV words (${train.filter((e) => e.y).length} typos)\n- Dev examples: ${dev.length}\n- AUC train ${model.metrics.trainAUC} · dev ${model.metrics.devAUC}\n- Expected calibration error (dev): ${model.metrics.devECE}\n- Thresholds: auto-correct ≥ ${tauAuto}, suggest ≥ ${tauSuggest}\n- Dev at threshold: ${JSON.stringify(bestT)}\n\n## Learned weights (positive = evidence of a typo)\n\n| Feature | Weight |\n|---|---|\n`;
for (const [id, v] of Object.entries(weights).sort((a, c) => c[1] - a[1])) md += `| ${id} | ${v} |\n`;
md += `| (bias) | ${model.bias} |\n\n## Calibration (dev)\n\n| P(typo) bin | n | mean predicted | actual typo rate |\n|---|---|---|---|\n`;
for (const r of calibration(dev).table) md += `| ${r.bin} | ${r.n} | ${r.meanP.toFixed(3)} | ${r.rate.toFixed(3)} |\n`;
fs.writeFileSync(path.join(root, 'tests/benchmark/model-report.md'), md);
console.log(md);
await server.close();
