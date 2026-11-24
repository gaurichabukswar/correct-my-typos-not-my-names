// Two autocorrect policies:
//   standardDecide  — conventional global autocorrect (dictionary + edit distance only)
//   selectiveDecide — per-word correct-or-protect decision combining several signals
//
// Both return a Decision:
//   { action: 'keep' | 'correct' | 'protect' | 'flag', typed, output, candidate, score, signals[], category }
//   signals: { id, label, detail, weight }  (weight > 0 pushes toward CORRECT, < 0 toward PROTECT)
import { isEnglish, corrections, matchCase, freqOf, keysAdjacent } from './dictionary.js';
import { detectLanguage, lexiconLanguage, isKnownName, LANG_NAME, hinglishWords, lexiconStrength } from './language.js';
import { typoDistance } from './dictionary.js';
import { SLANG } from '../data/lexicons.js';
import { extractFeatures, FEATURES } from './features.js';
import MODEL from '../data/gen/model.json';

export const MODES = {
  off: { id: 'off', label: 'Autocorrect Off', short: 'Off' },
  standard: { id: 'standard', label: 'Standard Autocorrect', short: 'Standard' },
  selective: { id: 'selective', label: 'Selective Autocorrect', short: 'Selective' },
};

const LETTERS = /^[a-zA-ZÀ-ſ']+$/;

function core(word) {
  // strip possessive so "Gauri's" is judged as "Gauri"
  return word.replace(/'s$/i, '');
}

function baseChecks(typed) {
  if (!typed || !LETTERS.test(typed)) return { action: 'keep', category: 'symbol', reason: 'Not a plain word (numbers, symbols, handle, link)' };
  if (typed.length === 1) return { action: 'keep', category: 'short', reason: 'Single letter' };
  if (isEnglish(typed) || isEnglish(core(typed))) return { action: 'keep', category: 'dictionary', reason: 'Dictionary word' };
  return null;
}

// ---------------- Standard (baseline) ----------------
export function standardDecide(typed) {
  const base = baseChecks(typed);
  if (base) return { action: 'keep', typed, output: typed, category: base.category, signals: [{ id: 'base', label: base.reason, weight: 0 }] };
  const [best] = corrections(core(typed), 1);
  if (best) {
    return {
      action: 'correct', typed, output: matchCase(typed, best.word), candidate: best.word, category: 'oov',
      signals: [{ id: 'edit', label: 'Edit distance', detail: `"${best.word}" is ${best.edits} edit(s) away`, weight: 1 }],
    };
  }
  return { action: 'keep', typed, output: typed, category: 'oov', signals: [{ id: 'edit', label: 'No close dictionary word', weight: 0 }] };
}

// ---------------- Off (baseline) ----------------
export function offDecide(typed) {
  const base = baseChecks(typed);
  if (base) return { action: 'keep', typed, output: typed, category: base.category, signals: [] };
  const [best] = corrections(core(typed), 1);
  return { action: 'flag', typed, output: typed, candidate: best?.word, category: 'oov', signals: [{ id: 'spell', label: 'Not in dictionary (underlined only)', weight: 0 }] };
}

// ---------------- Sentence-context stage ----------------
// Reads the surrounding words. This is the slot where an LLM would read the sentence;
// here it is a local model so the prototype runs offline. See contextJudge() below.
const NAME_CUES = new Set('hi hey hello dear with to and from by call text tell ask meet met message ping cc thanks thank love miss bye ok'.split(' '));

function wordLang(w) {
  const lw = w.toLowerCase();
  const lex = lexiconLanguage(lw);
  if (lex) return lex;
  if (isEnglish(lw)) return 'en';
  if (lw.length < 4) return null;
  const d = detectLanguage(lw);
  return d.margin > 0.35 ? d.lang : null; // unknown OOV: don't count either way
}

export function contextJudge(word, ctx) {
  const window = (ctx.prevWords || []).slice(-6).filter((w) => LETTERS.test(w));
  const counts = { en: 0, hi: 0, es: 0 };
  for (const w of window) {
    const l = wordLang(w);
    if (l) counts[l]++;
  }
  const n = counts.en + counts.hi + counts.es;
  const foreign = counts.hi >= counts.es ? 'hi' : 'es';
  const mix = n ? counts[foreign] / n : 0;
  const prev = (window[window.length - 1] || '').toLowerCase();
  return { mix, mixLang: foreign, nameCue: NAME_CUES.has(prev) ? prev : null, windowSize: n };
}

// ---------------- Selective v2: learned, calibrated model (Phase 2) ----------------
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
const FEATURE_BY_ID = Object.fromEntries(FEATURES.map((f) => [f.id, f]));
let activeModel = MODEL;
export const getModel = () => activeModel;
export const setModel = (m) => { activeModel = m; };

/**
 * Returns a Decision with p = P(typo). Three tiers:
 *   p >= thresholds.auto     -> 'correct'  (autocorrect)
 *   p >= thresholds.suggest  -> 'suggest'  (leave the word, offer the fix with a soft underline)
 *   otherwise                -> 'protect'  (keep as typed)
 * ctx.disable: Set of feature groups to switch off (ablation study).
 */
export function selectiveDecide(typed, ctx = {}) {
  const base = baseChecks(typed);
  if (base) return { action: 'keep', typed, output: typed, category: base.category, score: -9, p: 0, signals: [{ id: 'base', label: base.reason, weight: 0 }] };
  const model = ctx.model || activeModel;
  const f = extractFeatures(typed, ctx);
  const { best, cands } = f;
  if (ctx.disable) for (const ft of FEATURES) if (ctx.disable.has(ft.group)) f.x[ft.id] = 0;

  const signals = [];
  // curated chat abbreviations (plz, lol, idk...) are always intentional
  if (!f.hard && SLANG.has(typed.toLowerCase()) && !ctx.disable?.has('slang')) f.hard = { id: 'slang', label: 'Chat abbreviation', detail: `“${typed}” is common chat spelling` };
  if (f.hard && !(ctx.disable?.has('personal'))) {
    signals.push({ id: f.hard.id, label: f.hard.label, detail: f.hard.detail, weight: -10 });
    return finishV2('protect', 0, -10);
  }
  let z = model.bias;
  for (const [id, v] of Object.entries(f.x)) {
    const wgt = model.weights[id] || 0;
    if (!v || !wgt) continue;
    z += wgt * v;
    signals.push({ id, label: FEATURE_BY_ID[id].label, detail: f.details[id], weight: wgt * v });
  }
  signals.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
  const p = sigmoid(z);
  const { auto, suggest } = model.thresholds;
  const action = best && p >= auto ? 'correct' : best && p >= suggest ? 'suggest' : 'protect';
  // Typos inside Hinglish words ("nahu" -> "nahi"): only ever a SUGGESTION, never automatic,
  // because romanized Hindi has many legitimate spellings.
  if (action === 'protect' && !ctx.disable?.has('lang')) {
    const hiFix = hinglishSlipFix(typed, f, ctx);
    if (hiFix) {
      signals.unshift({ id: 'hinglish_fix', label: 'Possible slip in a Hinglish word', detail: `“${hiFix}” is a very common Hinglish word one key away`, weight: 0 });
      const d = finishV2('suggest', p, z);
      return { ...d, suggestion: matchCase(typed, hiFix), candidate: hiFix };
    }
  }
  return finishV2(action, p, z);

  function finishV2(action, p, z) {
    const lw = typed.toLowerCase();
    const category = f.x.lex_hi || f.x.lex_es ? 'code-mix' : SLANG.has(lw) ? 'slang' : f.x.cap_mid || f.x.name_gaz ? 'name' : 'oov';
    const out = best ? matchCase(typed, best.word) + (typed.endsWith("'s") && !best.word.endsWith("'s") ? "'s" : '') : typed;
    return {
      action, typed, category, p, score: z, thresholds: model.thresholds, signals, candidate: best?.word, alternatives: (cands || []).map((x) => x.word),
      suggestion: action === 'suggest' ? out : null,
      output: action === 'correct' ? out : typed,
    };
  }
}

function hinglishSlipFix(typed, f, ctx) {
  const lw = typed.toLowerCase();
  if (lw.length < 3 || f.x.lex_hi || f.x.lex_es || f.x.name_gaz || f.x.cap_mid || ctx.contacts?.has(lw)) return null;
  if (Math.max(f.x.ctx_left, f.x.ctx_right) < 0.5) return null; // sentence must be clearly Hinglish
  let best = null;
  for (const [w, count] of hinglishWords()) {
    if (count < 300 || Math.abs(w.length - lw.length) > 1 || w[0] !== lw[0]) continue;
    if (typoDistance(lw, w, 0.6) <= 0.6 && (!best || count > best[1])) best = [w, count];
  }
  return best && lexiconStrength(best[0]).hi > 0.5 ? best[0] : null;
}

// ---------------- Selective v1: Phase 1 hand-written rules (kept for comparison) ----------------
export function selectiveRulesDecide(typed, ctx = {}) {
  const base = baseChecks(typed);
  if (base) return { action: 'keep', typed, output: typed, category: base.category, score: -9, signals: [{ id: 'base', label: base.reason, weight: 0 }] };

  const w = core(typed);
  const lw = w.toLowerCase();
  const signals = [];
  const add = (id, label, detail, weight) => signals.push({ id, label, detail, weight });

  const cands = corrections(w, 3);
  const best = cands[0];

  // 1. hard protections: personal lexicon & contacts
  if (ctx.contacts?.has(lw)) {
    add('contact', 'In your contacts', `"${w}" matches a saved contact`, -10);
    return finish('protect', 'name');
  }
  if (ctx.personal?.has(lw)) {
    const why = ctx.personal.get?.(lw) || 'learned';
    add('history', 'Your word history', why === 'undo' ? 'You undid a correction of this word before' : 'You have typed and kept this word before', -10);
    return finish('protect', 'personal');
  }

  // 2. edit distance to the dictionary
  if (!best) {
    add('edit', 'Edit distance', 'No dictionary word within 2 edits — unlikely to be a slip', -3);
  } else {
    const typoLike = isTypoPattern(lw, best.word);
    const strength = best.dist <= 0.6 ? 2.6 : best.dist <= 1 ? 2.0 : best.dist <= 1.6 ? 1.2 : 0.6;
    add('edit', 'Edit distance', `"${best.word}" is ${best.edits} edit(s) away${typoLike ? ` (${typoLike})` : ''}`, strength + (typoLike ? 0.8 : 0));
    const f = Math.log10(freqOf(best.word) + 1);
    if (f >= 4) add('freq', 'Common correction', `"${best.word}" is a very frequent word`, 0.5);
    else if (f < 3) add('freq', 'Uncommon correction', `"${best.word}" is an uncommon word — less likely intended`, -0.9);
    if (cands[1] && cands[1].score > best.score - 0.4) add('ambig', 'Ambiguous fix', `"${best.word}" vs "${cands[1].word}"`, -0.6);
  }

  // 3. capitalization & punctuation
  const cap = /^[A-Z][a-z']+$/.test(w);
  if (cap && !ctx.sentenceStart) add('caps', 'Capitalized mid-sentence', 'Looks like a proper noun', -2.6);
  else if (cap && ctx.sentenceStart) add('caps', 'Capitalized at sentence start', 'Weak hint — could still be a name', -0.4);
  if (/'s$/i.test(typed)) add('punct', 'Possessive', `"${typed}" — possessive suggests a name`, -0.8);
  if (ctx.trailing && /[!?]{2,}|\.{2,}/.test(ctx.trailing)) add('punct', 'Expressive punctuation', 'Informal register', -0.3);

  if (SLANG.has(lw)) add('slang', 'Chat abbreviation', `"${w}" is common informal spelling`, -3.5);

  // 4. names gazetteer
  if (isKnownName(lw)) add('name', 'Known name', `"${w}" is a common first name`, -3);

  // 5. language detection (lexicon + character model)
  const lex = lexiconLanguage(lw);
  const det = detectLanguage(lw);
  if (lex) add('lang', 'Language detection', `${LANG_NAME[lex]} word`, -4);
  else if (det.lang !== 'en' && det.margin > 0.4) {
    // character statistics are unreliable for very short strings, so scale by length
    const lenF = Math.min(1, Math.max(0, (lw.length - 2) / 4));
    const wgt = -Math.min(3, det.margin * 3.2) * lenF;
    add('lang', 'Language detection', `Spelled like ${LANG_NAME[det.lang]} (char-model margin ${det.margin.toFixed(2)})`, wgt);
  } else {
    add('lang', 'Language detection', 'Spelled like English', 0.4);
  }

  // 6. sentence context (LLM slot)
  const c = contextJudge(w, ctx);
  if (c.mix >= 0.25 && c.windowSize >= 1) {
    const wordLooksForeign = lex || (det.lang !== 'en' && det.margin > 0);
    const wgt = wordLooksForeign ? -1.8 * c.mix - 0.6 : -0.9 * c.mix;
    add('context', 'Sentence context', `${Math.round(c.mix * 100)}% of nearby words are ${LANG_NAME[c.mixLang]} — sentence is code-mixed`, wgt);
  } else if (c.windowSize >= 2) {
    add('context', 'Sentence context', 'Surrounding sentence is English', 0.3);
  }
  if (c.nameCue) add('context', 'Name cue', `Follows "${c.nameCue}" — names often come next`, -0.8);

  const score = signals.reduce((s, x) => s + x.weight, 0);
  return finish(score > 0.6 && best ? 'correct' : 'protect', lex ? 'code-mix' : SLANG.has(lw) ? 'slang' : cap || isKnownName(lw) ? 'name' : 'oov');

  function finish(action, category) {
    const s = signals.reduce((acc, x) => acc + x.weight, 0);
    const candidate = best?.word || (action !== 'protect' ? null : corrections(w, 1)[0]?.word);
    return {
      action, typed, category, score: s, signals, candidate,
      alternatives: (cands || []).map((x) => x.word),
      output: action === 'correct' ? matchCase(typed, best.word) + (typed.endsWith("'s") && !best.word.endsWith("'s") ? "'s" : '') : typed,
    };
  }
}

function isTypoPattern(a, b) {
  if (a.length === b.length) {
    const diff = [...a].map((ch, i) => (ch !== b[i] ? i : -1)).filter((i) => i >= 0);
    if (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) return 'swapped letters';
    if (diff.length === 1 && keysAdjacent(a[diff[0]], b[diff[0]])) return 'neighbouring key';
  }
  if (Math.abs(a.length - b.length) === 1) {
    const [s, l] = a.length < b.length ? [a, b] : [b, a];
    for (let i = 0; i < l.length; i++) {
      if (l.slice(0, i) + l.slice(i + 1) === s) return a.length < b.length ? 'missing letter' : 'extra letter';
    }
  }
  return null;
}

export function decide(mode, typed, ctx) {
  if (mode === 'off') return offDecide(typed);
  if (mode === 'standard') return standardDecide(typed);
  if (mode === 'selective-v1') return selectiveRulesDecide(typed, ctx);
  return selectiveDecide(typed, ctx);
}
