// Phase 2 — per-word feature extraction for the selective autocorrect model.
// Every out-of-vocabulary word is described by a small vector of interpretable features.
// A logistic-regression model (weights learned by scripts/train-model.mjs) turns them into
// P(typo): the probability that the word is an accidental slip rather than an intentional word.
import { isEnglish, corrections, freqOf, keysAdjacent, rankInContext } from './dictionary.js';
import { detectLanguage, lexiconStrength, isKnownName, LANG_NAME } from './language.js';
import { SLANG } from '../data/lexicons.js';
import PROPER from '../data/proper.json';

const NAME_CUES = new Set('hi hey hello dear with to and from by call text tell ask meet met message ping cc thanks thank love miss bye ok sir madam mr mrs ms dr bhai didi ji'.split(' '));

// Human-readable descriptions used by the "Why?" panel.
export const FEATURES = [
  { id: 'edit_close', label: 'Close to a dictionary word', group: 'edit' },
  { id: 'no_candidate', label: 'No dictionary word nearby', group: 'edit' },
  { id: 'typo_pattern', label: 'Looks like a finger slip', group: 'edit' },
  { id: 'cand_freq', label: 'Correction is a common word', group: 'edit' },
  { id: 'ambiguous', label: 'Several possible fixes', group: 'edit' },
  { id: 'strong_fix', label: 'Clear slip of a common word', group: 'edit' },
  { id: 'known_misspelling', label: 'Common misspelling', group: 'edit' },
  { id: 'ctx_fit', label: 'Correction fits the neighbouring words', group: 'context' },
  { id: 'short_word', label: 'Very short word', group: 'edit' },
  { id: 'cap_mid', label: 'Capitalized mid-sentence', group: 'caps' },
  { id: 'cap_start', label: 'Capitalized at sentence start', group: 'caps' },
  { id: 'possessive', label: 'Possessive (’s)', group: 'caps' },
  { id: 'slang', label: 'Chat abbreviation', group: 'slang' },
  { id: 'name_gaz', label: 'Known first name', group: 'name' },
  { id: 'lex_hi', label: 'Hinglish word (corpus)', group: 'lang' },
  { id: 'lex_es', label: 'Spanish word (corpus)', group: 'lang' },
  { id: 'lm_foreign', label: 'Spelled like Hinglish/Spanish', group: 'lang' },
  { id: 'lm_english', label: 'Spelled like English', group: 'lang' },
  { id: 'ctx_left', label: 'Code-mixed words before it', group: 'context' },
  { id: 'ctx_right', label: 'Code-mixed words after it', group: 'context' },
  { id: 'ctx_x_foreign', label: 'Code-mixed sentence × foreign-looking word', group: 'context' },
  { id: 'ctx_english', label: 'Surrounding sentence is English', group: 'context' },
  { id: 'name_cue', label: 'Follows a name cue (hey, with, thanks…)', group: 'context' },
];
export const FEATURE_IDS = FEATURES.map((f) => f.id);
export const FEATURE_GROUPS = [...new Set(FEATURES.map((f) => f.group))];

function wordLang(w) {
  const lw = w.toLowerCase().replace(/[^a-z']/g, '');
  if (!lw) return null;
  if (isEnglish(lw)) return 'en';
  const s = lexiconStrength(lw);
  if (s.hi > 0.25 || s.es > 0.25) return s.hi >= s.es ? 'hi' : 'es';
  if (lw.length < 4) return null;
  const d = detectLanguage(lw);
  return d.margin > 0.35 ? d.lang : null;
}

function mixOf(words) {
  const counts = { en: 0, hi: 0, es: 0 };
  for (const w of words) {
    const l = wordLang(w);
    if (l) counts[l]++;
  }
  const n = counts.en + counts.hi + counts.es;
  const foreign = counts.hi >= counts.es ? 'hi' : 'es';
  return { mix: n ? counts[foreign] / n : 0, lang: foreign, n, en: n ? counts.en / n : 0 };
}

export function isTypoPattern(a, b) {
  if (a.length === b.length) {
    const diff = [...a].map((ch, i) => (ch !== b[i] ? i : -1)).filter((i) => i >= 0);
    if (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) return 'swapped letters';
    if (diff.length === 1 && keysAdjacent(a[diff[0]], b[diff[0]])) return 'neighbouring key';
    if (diff.length === 1 && /[aeiou]/.test(a[diff[0]]) && /[aeiou]/.test(b[diff[0]])) return 'vowel mix-up';
  }
  const undouble = (s) => s.replace(/(.)\1+/g, '$1');
  if (a !== b && undouble(a) === undouble(b)) return 'double-letter error';
  if (Math.abs(a.length - b.length) === 1) {
    const [s, l] = a.length < b.length ? [a, b] : [b, a];
    for (let i = 0; i < l.length; i++) if (l.slice(0, i) + l.slice(i + 1) === s) return a.length < b.length ? 'missing letter' : 'extra letter';
  }
  return null;
}

/**
 * Extract features for one typed word.
 * ctx: { prevWords: string[], nextWords?: string[], sentenceStart: boolean, contacts?: Set, personal?: Map }
 * Returns { x: {featureId: value}, hard: null | {id,label,detail}, best, cands, details: {featureId: text} }
 */
export function extractFeatures(typed, ctx = {}) {
  const w = typed.replace(/'s$/i, '');
  const lw = w.toLowerCase();
  const x = Object.fromEntries(FEATURE_IDS.map((id) => [id, 0]));
  const details = {};

  // hard protections (not learned: the user explicitly told us)
  let hard = null;
  if (ctx.contacts?.has(lw)) hard = { id: 'contact', label: 'In your contacts', detail: `“${w}” matches a saved contact` };
  else if (ctx.personal?.has(lw)) {
    const why = ctx.personal.get?.(lw);
    hard = { id: 'history', label: 'Your word history', detail: why === 'undo' ? 'You undid a correction of this word before' : 'You have typed and kept this word before' };
  }

  const clean = (t) => (t || '').toLowerCase().replace(/[^a-z']/g, '');
  const prevWord = clean((ctx.prevWords || []).filter(Boolean).slice(-1)[0]);
  const nextWord = clean((ctx.nextWords || [])[0]);
  const cands = rankInContext(corrections(w, 5), prevWord, nextWord).slice(0, 3);
  const best = cands[0];

  // --- edit-distance evidence
  if (!best) {
    x.no_candidate = 1;
    details.no_candidate = 'No dictionary word within 2 edits';
  } else {
    x.edit_close = Math.max(0, 2.5 - best.dist) / 2.5;
    details.edit_close = `“${best.word}” is ${best.edits} edit${best.edits === 1 ? '' : 's'} away`;
    const pat = isTypoPattern(lw, best.word);
    if (pat) { x.typo_pattern = 1; details.typo_pattern = `${pat} (${lw} → ${best.word})`; }
    x.cand_freq = Math.log10(freqOf(best.word) + 1) / 7.5;
    details.cand_freq = `“${PROPER[best.word] || best.word}” frequency rank`;
    if (cands[1] && cands[1].score > best.score - 0.4) { x.ambiguous = 1; details.ambiguous = `“${best.word}” or “${cands[1].word}”`; }
    if (best.known) { x.known_misspelling = 1; details.known_misspelling = `“${lw}” is a well-known misspelling of “${best.word}”`; }
    if (best.ctxFit) { x.ctx_fit = Math.min(1, best.ctxFit / 3); details.ctx_fit = `“${[prevWord, best.word, nextWord].filter(Boolean).join(' ')}” is a common phrase`; }
    // interaction: a slip-shaped edit to a common word is strong evidence even inside a code-mixed sentence
    x.strong_fix = (pat ? 1 : 0.4) * x.edit_close * x.cand_freq;
    if (x.strong_fix > 0.3) details.strong_fix = `${pat || 'small edit'} of the common word “${best.word}”`;
  }
  if (lw.length <= 3) { x.short_word = 1; details.short_word = `${lw.length} letters`; }

  // --- capitalization & punctuation
  const cap = /^[A-Z][a-z']+$/.test(w);
  // a capital letter is evidence of a name — unless the likely correction is itself capitalized ("Tuesady" -> Tuesday)
  const candIsProper = best && PROPER[best.word];
  if (cap && !ctx.sentenceStart && !candIsProper) { x.cap_mid = 1; details.cap_mid = 'Capital letter in the middle of a sentence'; }
  if (cap && ctx.sentenceStart) { x.cap_start = 1; details.cap_start = 'Weak hint — every sentence starts with a capital'; }
  if (/'s$/i.test(typed)) { x.possessive = 1; details.possessive = `“${typed}”`; }

  // --- lexicons
  if (SLANG.has(lw)) { x.slang = 1; details.slang = `“${lw}” is common chat spelling`; }
  if (isKnownName(lw)) { x.name_gaz = 1; details.name_gaz = `“${w}” is in the first-name list`; }
  const lex = lexiconStrength(lw);
  if (lex.hi) { x.lex_hi = lex.hi; details.lex_hi = `Seen in real Hinglish messages (strength ${lex.hi.toFixed(2)})`; }
  if (lex.es) { x.lex_es = lex.es; details.lex_es = `Common Spanish word (strength ${lex.es.toFixed(2)})`; }

  // --- character language model (length-scaled: unreliable on very short strings)
  const det = detectLanguage(lw);
  const lenF = Math.min(1, Math.max(0, (lw.length - 2) / 4));
  if (det.margin > 0) { x.lm_foreign = Math.min(1, det.margin / 2) * lenF; details.lm_foreign = `Letter patterns look ${LANG_NAME[det.lang]} (margin ${det.margin.toFixed(2)})`; }
  else { x.lm_english = Math.min(1, -det.margin / 2) * lenF; details.lm_english = `Letter patterns look English (margin ${(-det.margin).toFixed(2)})`; }

  // --- sentence context, both sides (bidirectional when nextWords are available)
  const left = mixOf((ctx.prevWords || []).slice(-6));
  const right = mixOf((ctx.nextWords || []).slice(0, 4));
  x.ctx_left = left.mix;
  x.ctx_right = right.mix;
  if (left.mix) details.ctx_left = `${Math.round(left.mix * 100)}% of the words before are ${LANG_NAME[left.lang]}`;
  if (right.mix) details.ctx_right = `${Math.round(right.mix * 100)}% of the words after are ${LANG_NAME[right.lang]}`;
  // how non-English the word itself looks: corpus evidence, or a clear letter-pattern margin
  const foreignLooking = Math.max(lex.hi, lex.es, det.margin > 0.5 ? Math.min(1, det.margin / 2) * lenF : 0);
  x.ctx_x_foreign = Math.max(left.mix, right.mix) * foreignLooking;
  if (x.ctx_x_foreign) details.ctx_x_foreign = 'Code-mixed sentence and the word itself looks non-English';
  const enCtx = (left.n + right.n) >= 2 ? (left.en * left.n + right.en * right.n) / (left.n + right.n) : 0;
  x.ctx_english = enCtx;
  if (enCtx) details.ctx_english = `${Math.round(enCtx * 100)}% of nearby words are English`;
  const prev = (ctx.prevWords || []).filter(Boolean).slice(-1)[0]?.toLowerCase().replace(/[^a-z]/g, '');
  if (prev && NAME_CUES.has(prev)) { x.name_cue = 1; details.name_cue = `Follows “${prev}”`; }

  return { x, hard, best, cands, details, det, lex };
}
