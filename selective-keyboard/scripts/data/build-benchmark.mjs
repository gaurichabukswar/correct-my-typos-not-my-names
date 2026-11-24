// M1 — builds the benchmark (train / dev / test) from real sentences + a documented typo noise model.
//   node scripts/data/build-benchmark.mjs
//
// Sources
//   hinglish : real code-mixed tweets, L3Cube-HingLID (train -> train, validation -> dev, test -> test)
//   names    : real mobile sentences (EnronMobile mem1 -> train, mem2 -> dev, mem3-5 -> test) with a first name
//              inserted; train uses gazetteer names, dev/test use HELD-OUT names never seen by the engine
//   spanglish: semi-synthetic — EnronMobile sentences + a short Spanish phrase; test uses held-out Spanish words
//              (replace with LinCE when available)
//
// Noise model (non-word typos only; real-word errors are out of scope):
//   P(word gets a typo) = 0.25 for English words of length >= 3; at least one typo in 70% of sentences.
//   Typo type: neighbouring-key substitution 45%, omission 25%, transposition 15%, insertion (doubled or neighbour) 15%.
//   The first letter is kept 90% of the time (people rarely mistype the first letter). Resampled until the
//   result is not a dictionary / lexicon / name word.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ENGLISH = JSON.parse(fs.readFileSync(path.join(root, 'src/data/english.json'), 'utf8'));
const HINGLISH = new Set(JSON.parse(fs.readFileSync(path.join(root, 'src/data/gen/hinglish.json'), 'utf8')).map((x) => x[0]));
const SPANISH = JSON.parse(fs.readFileSync(path.join(root, 'src/data/gen/spanish.json'), 'utf8'));
const NAMES = JSON.parse(fs.readFileSync(path.join(root, 'src/data/gen/names.json'), 'utf8'));
const { namesHeldOut, spanishHeldOut, misspellTrain, misspellHeldOut } = JSON.parse(fs.readFileSync(path.join(root, 'data/splits.json'), 'utf8'));
const isEn = (w) => Object.prototype.hasOwnProperty.call(ENGLISH, w.toLowerCase());
// only real ENGLISH words are avoided (real-word errors are out of scope); typos MAY collide with Hinglish words or names, as in real life
const known = (w) => isEn(w);

// seeded RNG for reproducibility
let seed = 20261123;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const shuffle = (arr) => arr.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

// ---------- noise model ----------
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const POS = {};
ROWS.forEach((r, ri) => [...r].forEach((c, ci) => (POS[c] = [ri, ci + ri * 0.5])));
const neighbours = (c) => Object.keys(POS).filter((k) => k !== c && POS[c] && Math.hypot(POS[k][0] - POS[c][0], POS[k][1] - POS[c][1]) < 1.6);

function makeTypo(word) {
  const w = word.toLowerCase();
  for (let attempt = 0; attempt < 20; attempt++) {
    const start = rnd() < 0.9 ? 1 : 0;
    const i = start + Math.floor(rnd() * (w.length - start));
    const r = rnd();
    let t;
    if (r < 0.45) { const nb = neighbours(w[i]); if (!nb.length) continue; t = w.slice(0, i) + pick(nb) + w.slice(i + 1); }
    else if (r < 0.70) { if (w.length < 4) continue; t = w.slice(0, i) + w.slice(i + 1); }
    else if (r < 0.85) { if (i >= w.length - 1) continue; t = w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2); }
    else { const ins = rnd() < 0.5 ? w[i] : pick(neighbours(w[i]) || [w[i]]); t = w.slice(0, i) + ins + w.slice(i); }
    if (t && t !== w && !known(t)) return word[0] === word[0].toUpperCase() ? t[0].toUpperCase() + t.slice(1) : t;
  }
  return null;
}

// cognitive misspellings (Wikipedia list): train split uses the training portion, dev/test the held-out portion
const reverse = (pairs) => pairs.reduce((m, [bad, good]) => ((m[good] ||= []).push(bad), m), {});
const MISSPELL = { train: reverse(misspellTrain), dev: reverse(misspellHeldOut), test: reverse(misspellHeldOut) };

function addTypos(tokens, split) {
  const eligible = tokens.map((t, i) => (t.label === 'en' && /^[a-z]{3,}$/i.test(t.intended) ? i : -1)).filter((i) => i >= 0);
  const chosen = new Set(eligible.filter(() => rnd() < 0.25));
  if (!chosen.size && eligible.length && rnd() < 0.7) chosen.add(pick(eligible));
  for (const i of chosen) {
    const word = tokens[i].intended;
    const options = MISSPELL[split]?.[word.toLowerCase()];
    // 40% of words that have a known human misspelling get that misspelling instead of a finger slip
    const t = options && rnd() < 0.4 ? (word[0] === word[0].toUpperCase() ? cap(pick(options)) : pick(options)) : makeTypo(word);
    if (t) tokens[i].typed = t;
  }
  return tokens;
}

// ---------- Hinglish from HingLID ----------
function readConll(file) {
  const sents = [];
  let cur = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t) { if (cur.length) sents.push(cur); cur = []; continue; }
    const [tok, tag] = t.split('\t');
    cur.push({ tok, tag });
  }
  return sents;
}
function hinglishItems(file, n, split) {
  const out = [];
  for (const s of shuffle(readConll(path.join(root, 'data/raw/hinglid', file)))) {
    if (s.length < 5 || s.length > 18) continue;
    if (!s.every((x) => /^[a-zA-Z']+$/.test(x.tok))) continue;
    const en = s.filter((x) => x.tag === 'EN');
    const hi = s.filter((x) => x.tag === 'HI');
    if (en.length < 1 || hi.length < 2) continue;
    if (!en.every((x) => isEn(x.tok))) continue; // English tokens must be real words (so we know the intended text)
    const tokens = s.map((x) => ({ intended: x.tok, typed: x.tok, label: x.tag === 'EN' ? 'en' : 'hi' }));
    out.push({ split, source: 'hinglid', lang: 'hinglish', tokens: addTypos(tokens, split) });
    if (out.length >= n) break;
  }
  return out;
}

// ---------- English sentences with names (EnronMobile) ----------
function enronSentences(files) {
  return files.flatMap((f) => fs.readFileSync(path.join(root, 'data/raw/enron', f), 'utf8').split('\n').map((l) => l.split('\t')[1]).filter(Boolean));
}
function cap(w) { return w[0].toUpperCase() + w.slice(1); }
const labelEn = (w) => (isEn(w.replace(/[^a-zA-Z']/g, '')) || !/[a-z]/i.test(w) ? 'en' : 'other');
const lowerFirst = (tok) => {
  if (tok.label === 'en' && tok.intended !== 'I' && !/^I'/.test(tok.intended)) tok.intended = tok.typed = tok.intended[0].toLowerCase() + tok.intended.slice(1);
};
function nameItems(sentences, namePool, split) {
  return sentences.map((sent) => {
    const words = sent.trim().split(/\s+/);
    const name = pick(namePool);
    const shown = rnd() < 0.75 ? cap(name) : name; // 25% typed in lowercase
    const tokens = words.map((w) => ({ intended: w, typed: w, label: labelEn(w) }));
    const style = rnd();
    if (style < 0.4) { lowerFirst(tokens[0]); tokens.unshift({ intended: `${shown},`, typed: `${shown},`, label: 'name' }); }
    else if (style < 0.7) { tokens.unshift({ intended: 'hey', typed: 'hey', label: 'en' }, { intended: `${shown},`, typed: `${shown},`, label: 'name' }); }
    else { const last = tokens[tokens.length - 1]; last.intended = last.typed = last.intended.replace(/[.!?]$/, ','); tokens.push({ intended: 'thanks', typed: 'thanks', label: 'en' }, { intended: shown, typed: shown, label: 'name' }); }
    return { split, source: 'enron+name', lang: 'english', tokens: addTypos(tokens, split) };
  });
}

// ---------- semi-synthetic Spanglish ----------
const ES_OPENERS = [['oye'], ['pues'], ['mira'], ['bueno'], ['ay', 'no'], ['no', 'se'], ['la', 'neta'], ['ojala'], ['claro'], ['oye', 'mija']];
function spanglishItems(sentences, spanishPool, split) {
  return sentences.map((sent) => {
    const words = sent.trim().split(/\s+/);
    const tokens = words.map((w) => ({ intended: w, typed: w, label: labelEn(w) }));
    lowerFirst(tokens[0]);
    const opener = pick(ES_OPENERS).map((w) => ({ intended: w, typed: w, label: 'es' }));
    const extra = [pick(spanishPool), pick(spanishPool)].map((w) => ({ intended: w, typed: w, label: 'es' }));
    opener[opener.length - 1].intended += ','; opener[opener.length - 1].typed += ',';
    const mid = Math.max(1, Math.floor(tokens.length / 2));
    tokens.splice(mid, 0, ...extra);
    return { split, source: 'enron+spanish(synthetic)', lang: 'spanglish', tokens: addTypos([...opener, ...tokens], split) };
  });
}

// ---------- assemble ----------
const heldNamesDev = namesHeldOut.filter((_, i) => i % 2 === 0);
const heldNamesTest = namesHeldOut.filter((_, i) => i % 2 === 1);
// common Spanish words only (people code-switch with frequent words): top of each list
const esTrain = SPANISH.slice(0, 3000).map((x) => x[0]);
const esHeld = spanishHeldOut.slice(0, 800);
const esDev = esHeld.filter((_, i) => i % 2 === 0);
const esTest = esHeld.filter((_, i) => i % 2 === 1);

const enTrain = enronSentences(['mem1.txt']);
const enDev = enronSentences(['mem2.txt']);
const enTest = enronSentences(['mem3.txt', 'mem4.txt', 'mem5.txt']);

const splits = {
  train: [...hinglishItems('train.txt', 1500, 'train'), ...nameItems([...enTrain, ...enTrain, ...enTrain, ...enTrain, ...enTrain], NAMES, 'train'), ...spanglishItems([...enTrain, ...enTrain], esTrain, 'train')],
  dev: [...hinglishItems('validation.txt', 300, 'dev'), ...nameItems(enDev, heldNamesDev, 'dev'), ...spanglishItems(enDev, esDev, 'dev')],
  test: [...hinglishItems('test.txt', 600, 'test'), ...nameItems(enTest, heldNamesTest, 'test'), ...spanglishItems(enTest, esTest, 'test')],
};

fs.mkdirSync(path.join(root, 'tests/benchmark'), { recursive: true });
for (const [name, items] of Object.entries(splits)) {
  items.forEach((it, i) => {
    it.id = `${name}-${i + 1}`;
    it.typed = it.tokens.map((t) => t.typed).join(' ');
    it.intended = it.tokens.map((t) => t.intended).join(' ');
  });
  fs.writeFileSync(path.join(root, `tests/benchmark/${name}.jsonl`), items.map((x) => JSON.stringify(x)).join('\n') + '\n');
  const by = (k) => items.filter((x) => x.lang === k).length;
  const typos = items.flatMap((x) => x.tokens).filter((t) => t.typed !== t.intended).length;
  console.log(`${name.padEnd(5)} ${items.length} sentences (hinglish ${by('hinglish')}, english+names ${by('english')}, spanglish ${by('spanglish')}) · ${typos} typos`);
}
console.log('\nSample:');
for (const it of splits.test.filter((_, i) => i % 230 === 0)) console.log(` [${it.lang}] ${it.typed}\n   want: ${it.intended}`);
