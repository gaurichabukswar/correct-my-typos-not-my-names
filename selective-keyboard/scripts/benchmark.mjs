// Offline benchmark: runs the engine directly (no browser) over the benchmark splits.
//   npm run bench                      dev split, all systems
//   npm run bench -- --split=test      held-out test split (report this one; don't tune on it)
//   npm run bench -- --ablation        also run the selective model with each feature group switched off
//   npm run bench -- --split=handmade  the 160 hand-written e2e sentences (dev)
//   npm run bench -- --split=holdout   100 hand-written sentences never used for tuning
// Writes tests/benchmark/report-<split>.md and results-<split>.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { scoreSentence, summarize, fmt } from './lib/score.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const split = args.split || 'dev';

const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
const { processSentence } = await server.ssrLoadModule('/src/engine/pipeline.js');
const { FEATURE_GROUPS } = await server.ssrLoadModule('/src/engine/features.js');
const { isEnglish } = await server.ssrLoadModule('/src/engine/dictionary.js');
const { getModel } = await server.ssrLoadModule('/src/engine/autocorrect.js');

// ---- load items
const KIND = { en: 'english', hi: 'hinglish', es: 'spanish', name: 'name', other: 'other' };
let items;
if (split === 'handmade' || split === 'holdout') {
  items = fs.readFileSync(path.join(root, split === 'holdout' ? 'tests/e2e/sentences-holdout.txt' : 'tests/e2e/sentences.txt'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
    .map((l, i) => { const m = l.match(/^(\w+)\s*\|\s*(.+?)\s*=>\s*(.+)$/); return { id: `hand-${i + 1}`, lang: m[1], typed: m[2], intended: m[3] }; });
} else {
  items = fs.readFileSync(path.join(root, `tests/benchmark/${split}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
}
const kindOf = (lang) => (orig, i) => (isEnglish(i) || isEnglish(i.replace(/'s$/, '')) ? 'english' : /^[A-Z]/.test(orig) ? 'name' : lang === 'hinglish' ? 'hinglish' : lang === 'spanglish' ? 'spanish' : 'other');

function evaluate(mode, opts = {}) {
  return items.map((it) => {
    const { text } = processSentence(mode, it.typed, opts);
    const s = scoreSentence({ typed: it.typed, intended: it.intended, output: text, kinds: it.tokens?.map((t) => KIND[t.label]), kindOf: kindOf(it.lang) });
    return { id: it.id, lang: it.lang, typed: it.typed, intended: it.intended, output: text, ...s };
  });
}

const systems = [
  ['Off', 'off', {}],
  ['Standard', 'standard', {}],
  ['Selective v1 (Phase 1 rules)', 'selective-v1', {}],
  ['Selective v2 (left context only)', 'selective', { bidirectional: false }],
  ['Selective v2 (bidirectional)', 'selective', {}],
];
if (args.ablation) for (const g of FEATURE_GROUPS) systems.push([`  − without ${g}`, 'selective', { disable: new Set([g]) }]);

const t0 = Date.now();
const results = systems.map(([name, mode, opts]) => {
  const rows = evaluate(mode, opts);
  return { name, mode, rows, all: summarize(rows), byLang: Object.fromEntries([...new Set(items.map((i) => i.lang))].map((l) => [l, summarize(rows.filter((r) => r.lang === l))])) };
});
await server.close();

// ---- report
const m = getModel();
let md = `# Benchmark — ${split} split\n\n${items.length} sentences · model ${m.version} · ${new Date().toLocaleString()} · ${((Date.now() - t0) / 1000).toFixed(1)} s\n\n`;
md += `| System | Sentences fully correct | Typos fixed (recall) | Correction precision | F1 | Intentional words kept | Words wrongly changed | Names kept | Hinglish kept | Spanish kept |\n|---|---|---|---|---|---|---|---|---|---|\n`;
for (const r of results) {
  const a = r.all;
  md += `| ${r.name} | ${fmt(a.exact)} | ${fmt(a.typoFixed)} | ${fmt(a.precision)} | ${fmt(a.f1)} | ${fmt(a.intentionalKept)} | ${a.wronglyChanged} | ${fmt(a.byKind.name.kept)} | ${fmt(a.byKind.hinglish.kept)} | ${fmt(a.byKind.spanish.kept)} |\n`;
}
md += `\nCounts: ${results[0].all.typos} typos, ${results[0].all.intentional} intentional non-dictionary words.\n\n## By language group (sentences fully correct)\n\n| System | ${Object.keys(results[0].byLang).join(' | ')} |\n|---|${Object.keys(results[0].byLang).map(() => '---').join('|')}|\n`;
for (const r of results) md += `| ${r.name} | ${Object.values(r.byLang).map((s) => fmt(s.exact)).join(' | ')} |\n`;
const main = results.find((r) => r.name === 'Selective v2 (bidirectional)');
const fails = main.rows.filter((r) => !r.exact);
md += `\n## Selective v2 failures (${fails.length}, first 60)\n\n| id | Typed | Got | Problem words |\n|---|---|---|---|\n`;
for (const r of fails.slice(0, 60)) md += `| ${r.id} | ${r.typed} | ${r.output} | ${r.words.filter((w) => !['kept', 'typo-fixed'].includes(w.outcome)).map((w) => `${w.typed}→${w.output} (${w.outcome}, ${w.kind})`).join('; ')} |\n`;

fs.writeFileSync(path.join(root, `tests/benchmark/report-${split}.md`), md);
fs.writeFileSync(path.join(root, `tests/benchmark/results-${split}.json`), JSON.stringify(results.map(({ rows, ...r }) => r), null, 1));
console.log(md.split('## Selective v2 failures')[0]);
