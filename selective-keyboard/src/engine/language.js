// Character-trigram language identification: English vs Hinglish vs Spanish.
// Trained in-browser from the lexicons, so it generalises to unseen words
// (e.g. "jaayenge", "trabajando") that are not in any word list.
import { englishWords, freqOf } from './dictionary.js';
import { HINGLISH, SPANISH, NAMES } from '../data/lexicons.js';
import GEN_HI from '../data/gen/hinglish.json';
import GEN_ES from '../data/gen/spanish.json';
import GEN_NAMES from '../data/gen/names.json';

// Data-driven lexicons (built by scripts/data/build-resources.mjs from TRAINING data only),
// merged with the small hand-written lists. Values are corpus counts.
const HI_FREQ = new Map(GEN_HI);
for (const w of HINGLISH) if (!HI_FREQ.has(w)) HI_FREQ.set(w, 50);
const ES_FREQ = new Map(GEN_ES);
for (const w of SPANISH) if (!ES_FREQ.has(w)) ES_FREQ.set(w, 20000);
const ALL_NAMES = new Set([...GEN_NAMES, ...NAMES]);
const HI_MAX = Math.log10(Math.max(...HI_FREQ.values()) + 1);
const ES_MAX = Math.log10(Math.max(...ES_FREQ.values()) + 1);

function train(words, weightFn = () => 1) {
  const c = new Map(); // n-gram counts for n = 1..3, plus context counts (prefix "|")
  const inc = (k, v) => c.set(k, (c.get(k) || 0) + v);
  let total = 0;
  for (const w of words) {
    const s = `^^${w}$`;
    const wt = weightFn(w);
    for (let i = 2; i < s.length; i++) {
      inc(s.slice(i - 2, i + 1), wt); // trigram
      inc('|' + s.slice(i - 2, i), wt); // trigram context
      inc(s.slice(i - 1, i + 1), wt); // bigram
      inc('|' + s[i - 1], wt); // bigram context
      inc(s[i], wt); // unigram
      total += wt;
    }
  }
  return { c, total };
}

// Interpolated trigram model (Jelinek-Mercer) so unseen contexts don't get free probability.
function logProb(model, word) {
  const { c, total } = model;
  const s = `^^${word}$`;
  let lp = 0;
  for (let i = 2; i < s.length; i++) {
    const tc = c.get('|' + s.slice(i - 2, i)) || 0;
    const bc = c.get('|' + s[i - 1]) || 0;
    const pTri = tc ? (c.get(s.slice(i - 2, i + 1)) || 0) / tc : 0;
    const pBi = bc ? (c.get(s.slice(i - 1, i + 1)) || 0) / bc : 0;
    const pUni = ((c.get(s[i]) || 0) + 0.5) / (total + 14);
    lp += Math.log(0.6 * pTri + 0.3 * pBi + 0.1 * pUni);
  }
  return lp / (s.length - 2); // per-character
}

let models = null;
function getModels() {
  if (!models) {
    models = {
      en: train(englishWords(), (w) => 1 + Math.log10(freqOf(w) + 1) / 2),
      hi: train([...HI_FREQ.keys()], (w) => 1 + Math.log10(HI_FREQ.get(w) + 1)),
      es: train([...ES_FREQ.keys()].slice(0, 12000), (w) => 1 + Math.log10(ES_FREQ.get(w) + 1) / 2),
    };
  }
  return models;
}

const ascii = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Relative lexicon strength in [0, 1] per language (log-frequency scaled).
export function lexiconStrength(word) {
  const w = ascii(word);
  return {
    hi: HI_FREQ.has(w) ? Math.log10(HI_FREQ.get(w) + 1) / HI_MAX : 0,
    es: ES_FREQ.has(w) ? Math.log10(ES_FREQ.get(w) + 1) / ES_MAX : 0,
  };
}
export function lexiconLanguage(word) {
  const s = lexiconStrength(word);
  if (!s.hi && !s.es) return null;
  return s.hi >= s.es ? 'hi' : 'es';
}
export const isKnownName = (word) => ALL_NAMES.has(ascii(word));
export const hinglishWords = () => HI_FREQ;

// Returns { lang, margin } where margin = per-char log-likelihood advantage over English.
const detectCache = new Map();
export function detectLanguage(word) {
  const key = ascii(word).replace(/[^a-z]/g, '');
  const hit = detectCache.get(key);
  if (hit) return hit;
  const res = detectLanguageUncached(key);
  if (detectCache.size > 5000) detectCache.clear();
  detectCache.set(key, res);
  return res;
}
function detectLanguageUncached(w) {
  if (w.length < 2) return { lang: 'en', margin: 0, scores: {} };
  const m = getModels();
  const scores = { en: logProb(m.en, w), hi: logProb(m.hi, w), es: logProb(m.es, w) };
  const best = scores.hi > scores.es ? 'hi' : 'es';
  const margin = scores[best] - scores.en;
  return { lang: margin > 0 ? best : 'en', margin, scores };
}

export const LANG_NAME = { en: 'English', hi: 'Hinglish', es: 'Spanish' };
