import ENGLISH from '../data/english.json';
import PROPER from '../data/proper.json';
import TUNED_RANKING from '../data/gen/ranking.json';
import MISSPELLINGS from '../data/gen/misspellings.json';
import BIGRAMS from '../data/gen/bigrams.json';

const WORDS = Object.keys(ENGLISH);
const BY_FREQ = [...WORDS].sort((a, b) => ENGLISH[b] - ENGLISH[a]);
const BY_LEN = new Map();
for (const w of WORDS) {
  const k = w.length;
  if (!BY_LEN.has(k)) BY_LEN.set(k, []);
  BY_LEN.get(k).push(w);
}

export const isEnglish = (w) => Object.prototype.hasOwnProperty.call(ENGLISH, w.toLowerCase());
export const freqOf = (w) => ENGLISH[w.toLowerCase()] || 0;
export const englishWords = () => WORDS;

// ---------- keyboard geometry (QWERTY) ----------
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const POS = {};
ROWS.forEach((row, r) => [...row].forEach((ch, c) => (POS[ch] = [r, c + r * 0.5])));
export function keysAdjacent(a, b) {
  const pa = POS[a];
  const pb = POS[b];
  if (!pa || !pb) return false;
  return Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) < 1.6;
}

// Weighted optimal-string-alignment distance. Typo-like edits are cheap:
// adjacent-key substitution 0.6, transposition 0.6, doubled-letter insert/delete 0.5.
export function typoDistance(a, b, max = 3) {
  const n = a.length;
  const m = b.length;
  if (Math.abs(n - m) > max) return Infinity;
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i;
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= m; j++) {
      const ca = a[i - 1];
      const cb = b[j - 1];
      const sub = ca === cb ? 0 : keysAdjacent(ca, cb) ? 0.6 : 1;
      const del = ca === a[i - 2] || ca === b[j - 1] ? 0.5 : 1; // extra (often doubled) letter typed
      const ins = cb === "'" ? 0.3 : cb === b[j - 2] || cb === a[i - 1] ? 0.5 : RANKING.omit; // dropped apostrophe / doubled letter / dropped letter
      let v = Math.min(d[i - 1][j] + del, d[i][j - 1] + ins, d[i - 1][j - 1] + sub);
      if (i > 1 && j > 1 && ca === b[j - 2] && a[i - 2] === cb) v = Math.min(v, d[i - 2][j - 2] + 0.6);
      d[i][j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return Infinity;
  }
  return d[n][m];
}

// Edit count with transpositions (optimal string alignment), for display and error rates.
export function levenshtein(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
    {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

// Words that are never offered as corrections (slurs and profanity). They stay "known words"
// (a user who types one on purpose is not corrected), but no typo is ever turned INTO one.
const NEVER_SUGGEST = new Set(
  'nigga nigger niggas niggers faggot faggots fag fags dyke dykes retard retards retarded tranny trannies chink chinks spic spics kike kikes paki pakis gook gooks wetback wetbacks coon coons slut sluts whore whores cunt cunts bitch bitches bastard bastards dick dicks cock cocks pussy pussies twat twats wanker wankers fuck fucks fucked fucker fuckers fucking shit shits shitty asshole assholes rape raped rapist'.split(' '),
);

const cache = new Map();
// Ranking = log10(frequency) − lambda · typoDistance  (a noisy-channel approximation).
// lambda is tuned on the TRAINING split by scripts/tune-ranking.mjs.
export const RANKING = { lambda: TUNED_RANKING.lambda ?? 2.2, omit: TUNED_RANKING.omit ?? 1, mu: TUNED_RANKING.mu ?? 0.5 };

// Known common misspelling (Wikipedia list, training portion) -> intended word, or undefined.
export const knownMisspelling = (w) => MISSPELLINGS[w.toLowerCase()];

// log10 count of the word pair (a b), 0 if unseen (Norvig / Google Web 1T sample).
export const bigram = (a, b) => (a && b && BIGRAMS[a.toLowerCase()]?.[b.toLowerCase()]) || 0;

/**
 * Re-rank candidates using the neighbouring words (context-sensitive correction).
 * bonus = mu * (fit(prev, cand) + fit(cand, next)), where fit = log10 pair count above a floor.
 */
export function rankInContext(cands, prev, next) {
  if (!cands.length || (!prev && !next)) return cands.map((c) => ({ ...c, ctxFit: 0 }));
  const fit = (a, b) => Math.max(0, bigram(a, b) - 5.4); // ~250k occurrences = neutral
  return cands
    .map((c) => {
      const ctxFit = fit(prev, c.word) + fit(c.word, next);
      return { ...c, ctxFit, score: c.score + RANKING.mu * ctxFit };
    })
    .sort((a, b) => b.score - a.score);
}
export function setRanking(params) {
  Object.assign(RANKING, params);
  cache.clear();
}
// Best dictionary corrections for an out-of-vocabulary word.
export function corrections(word, limit = 3) {
  const w = word.toLowerCase();
  const key = `${w}|${limit}`;
  if (cache.has(key)) return cache.get(key);
  const max = w.length <= 3 ? 1 : w.length <= 6 ? 2 : 2.5;
  const out = [];
  for (let L = Math.max(1, w.length - 2); L <= w.length + 2; L++) {
    for (const cand of BY_LEN.get(L) || []) {
      // cheap pre-filter: share first letter or second letter (most typos keep one of them)
      if (NEVER_SUGGEST.has(cand)) continue;
      if (cand[0] !== w[0] && cand[1] !== w[1] && !keysAdjacent(cand[0], w[0]) && !(cand[0] === w[1] && cand[1] === w[0])) continue;
      const dist = typoDistance(w, cand, max);
      if (dist <= max) {
        const f = ENGLISH[cand];
        out.push({ word: cand, dist, edits: levenshtein(w, cand), freq: f, score: Math.log10(f + 1) - RANKING.lambda * dist });
      }
    }
  }
  const known = MISSPELLINGS[w];
  if (known && !out.some((c) => c.word === known)) {
    const f = ENGLISH[known] || 1;
    out.push({ word: known, dist: 1, edits: levenshtein(w, known), freq: f, score: Math.log10(f + 1) - RANKING.lambda });
  }
  for (const c of out) if (c.word === known) { c.score += RANKING.lambda; c.known = true; }
  out.sort((a, b) => b.score - a.score);
  const res = out.slice(0, limit);
  cache.set(key, res);
  if (cache.size > 2000) cache.clear();
  return res;
}

export function completions(prefix, limit = 3) {
  const p = prefix.toLowerCase();
  const out = [];
  for (const w of BY_FREQ) {
    if (w.length > p.length && w.startsWith(p)) {
      out.push(w);
      if (out.length >= limit) break;
    }
  }
  return out;
}

// Apply the case pattern of `typed` to `replacement`.
export function matchCase(typed, replacement) {
  if (typed.length > 1 && typed === typed.toUpperCase()) return replacement.toUpperCase();
  // proper nouns keep their own capitalization ("christms" -> "Christmas", "whatsap" -> "WhatsApp")
  if (PROPER[replacement.toLowerCase()]) return PROPER[replacement.toLowerCase()];
  if (typed[0] && typed[0] === typed[0].toUpperCase() && typed[0] !== typed[0].toLowerCase())
    return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement;
}
