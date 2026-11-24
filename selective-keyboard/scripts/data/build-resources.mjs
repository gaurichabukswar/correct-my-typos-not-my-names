// M1 — builds the engine's data-driven word lists from real corpora (TRAINING splits only).
//   node scripts/data/build-resources.mjs
// Outputs src/data/gen/{hinglish,spanish,names}.json and data/splits.json (held-out names / Spanish words for testing).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const raw = (p) => path.join(root, 'data/raw', p);
const ENGLISH = JSON.parse(fs.readFileSync(path.join(root, 'src/data/english.json'), 'utf8'));
const isEn = (w) => Object.prototype.hasOwnProperty.call(ENGLISH, w);
const ascii = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// deterministic hash split (same word always lands in the same split)
function bucket(word, mod = 10) {
  let h = 2166136261;
  for (const c of word) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return Math.abs(h) % mod;
}

// ---------- Hinglish: HI-labelled tokens from the HingLID TRAIN split ----------
function readConll(file) {
  const sents = [];
  let cur = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t) { if (cur.length) sents.push(cur); cur = []; continue; }
    const [tok, tag] = t.split('\t');
    cur.push([tok, tag]);
  }
  if (cur.length) sents.push(cur);
  return sents;
}
const hiCounts = new Map();
const enInHinglish = new Map();
for (const s of readConll(raw('hinglid/train.txt'))) {
  for (const [tok, tag] of s) {
    const w = tok.toLowerCase();
    if (!/^[a-z]{2,}$/.test(w)) continue;
    if (tag === 'HI') hiCounts.set(w, (hiCounts.get(w) || 0) + 1);
    else enInHinglish.set(w, (enInHinglish.get(w) || 0) + 1);
  }
}
// keep words seen >= 3 times that are mostly labelled HI (filters label noise)
const hinglish = [...hiCounts]
  .filter(([w, c]) => c >= 3 && c >= 2 * (enInHinglish.get(w) || 0))
  .sort((a, b) => b[1] - a[1])
  .slice(0, 25000);

// ---------- Spanish: frequency list minus English words; ranks split into lexicon vs held-out ----------
const esRows = fs.readFileSync(raw('es_50k.txt'), 'utf8').split('\n').map((l) => l.trim().split(' ')).filter((r) => r[0]);
const spanishAll = [];
const seen = new Set();
for (const [w0, c] of esRows) {
  const w = ascii(w0);
  if (!/^[a-z]{2,}$/.test(w) || isEn(w) || seen.has(w)) continue;
  seen.add(w);
  spanishAll.push([w, Number(c)]);
}
const spanish = spanishAll.filter(([w]) => bucket(w) < 8).slice(0, 20000); // 80% of words -> lexicon
const spanishHeldOut = spanishAll.filter(([w]) => bucket(w) >= 8).slice(0, 4000).map(([w]) => w); // 20% never seen

// ---------- Names: SSA (US) + Indian lists; 70% gazetteer / 30% held out ----------
const nameSet = new Map();
for (const line of fs.readFileSync(raw('names/ssa_top1000_1880_2008.csv'), 'utf8').split('\n').slice(1)) {
  const m = line.match(/^\d+,"([^"]+)",([\d.]+)/);
  if (m) { const n = ascii(m[1]); nameSet.set(n, Math.max(nameSet.get(n) || 0, Number(m[2]))); }
}
for (const line of fs.readFileSync(raw('names/indian_names.csv'), 'utf8').split('\n').slice(1)) {
  const n = ascii((line.split(',')[1] || '').trim());
  if (n) nameSet.set(n, Math.max(nameSet.get(n) || 0, 0.0001));
}
const allNames = [...nameSet.keys()].filter((n) => /^[a-z]{3,}$/.test(n) && !isEn(n));
const names = allNames.filter((n) => bucket(n, 10) < 7).sort();
const namesHeldOut = allNames.filter((n) => bucket(n, 10) >= 7).sort();

// ---------- Common misspellings (Wikipedia): 70% used by the engine / training, 30% held out ----------
const misspellAll = [];
for (const line of fs.readFileSync(raw('wiki_misspellings.txt'), 'utf8').split('\n')) {
  const m = line.trim().match(/^([a-z']+)->([a-z']+)$/); // single-word corrections only
  if (!m || !isEn(m[2]) || isEn(m[1])) continue;
  misspellAll.push([m[1], m[2]]);
}
const misspellings = Object.fromEntries(misspellAll.filter(([w]) => bucket(w, 10) < 7));
const misspellHeldOut = misspellAll.filter(([w]) => bucket(w, 10) >= 7);

// ---------- Word-pair (bigram) counts from Norvig's Google Web 1T sample ----------
const bigrams = {};
let kept = 0;
for (const line of fs.readFileSync(raw('count_2w.txt'), 'utf8').split('\n')) {
  const [pair, c] = line.split('\t');
  if (!pair) continue;
  const [a, b] = pair.split(' ');
  if (!/^[a-z']+$/.test(a) || !/^[a-z']+$/.test(b) || !isEn(a) || !isEn(b)) continue;
  const n = Number(c);
  if (n < 300_000) continue; // keep frequent pairs only (bundle size)
  (bigrams[a] ||= {})[b] = +Math.log10(n).toFixed(2);
  kept++;
}

fs.mkdirSync(path.join(root, 'src/data/gen'), { recursive: true });
fs.writeFileSync(path.join(root, 'src/data/gen/misspellings.json'), JSON.stringify(misspellings));
fs.writeFileSync(path.join(root, 'src/data/gen/bigrams.json'), JSON.stringify(bigrams));
fs.writeFileSync(path.join(root, 'src/data/gen/hinglish.json'), JSON.stringify(hinglish));
fs.writeFileSync(path.join(root, 'src/data/gen/spanish.json'), JSON.stringify(spanish));
fs.writeFileSync(path.join(root, 'src/data/gen/names.json'), JSON.stringify(names));
fs.writeFileSync(path.join(root, 'data/splits.json'), JSON.stringify({ namesHeldOut, spanishHeldOut, misspellTrain: Object.entries(misspellings), misspellHeldOut }, null, 1));

console.log(`Hinglish lexicon: ${hinglish.length} words (from HingLID train)`);
console.log(`Spanish lexicon:  ${spanish.length} words · held-out ${spanishHeldOut.length}`);
console.log(`Names gazetteer:  ${names.length} · held-out ${namesHeldOut.length}`);
console.log(`Misspellings:     ${Object.keys(misspellings).length} · held-out ${misspellHeldOut.length}`);
console.log(`Bigrams kept:     ${kept}`);
console.log('Top Hinglish:', hinglish.slice(0, 25).map((x) => x[0]).join(' '));
