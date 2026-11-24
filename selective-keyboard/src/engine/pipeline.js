// Runs a whole typed sentence through a mode exactly as the keyboard does word-by-word,
// including the Phase 2 bidirectional pass (recent words are re-decided once later words exist).
// Used by the Compare page, the offline benchmark and model training.
import { decide } from './autocorrect.js';

const WORD = /^[A-Za-z'\-À-ſ]+$/;

/**
 * @param {string} mode  off | standard | selective | selective-v1
 * @param {string} text  the sentence as typed
 * @param {object} opts  { contacts, personal, disable, bidirectional = true, model, featuresOut }
 * @returns {{ parts: Array<{word:boolean, typed?:string, output?:string, text?:string, decision?:object, revised?:boolean}>, text: string }}
 */
export function processSentence(mode, text, opts = {}) {
  const bidirectional = opts.bidirectional !== false && (mode === 'selective');
  const raw = text.match(/[A-Za-z'\-À-ſ]+|[^A-Za-z'\-À-ſ]+/g) || [];
  const parts = [];
  const wordIdx = [];
  let sentenceStart = true;
  const ctxBase = { contacts: opts.contacts, personal: opts.personal, disable: opts.disable, model: opts.model };

  // pass 1 — left-to-right, as each word is committed
  for (const p of raw) {
    if (WORD.test(p)) {
      const prevWords = wordIdx.map((i) => parts[i].output).slice(-8);
      const d = decide(mode, p, { ...ctxBase, prevWords, sentenceStart });
      parts.push({ word: true, typed: p, output: d.output, decision: d, sentenceStart });
      wordIdx.push(parts.length - 1);
      sentenceStart = false;
    } else {
      parts.push({ word: false, text: p });
      if (/[.!?]/.test(p)) sentenceStart = true;
    }
  }

  // pass 2 — re-decide each word now that the words after it are known
  if (bidirectional) {
    wordIdx.forEach((pi, k) => {
      const part = parts[pi];
      const d0 = part.decision;
      if (!d0 || d0.action === 'keep') return;
      const prevWords = wordIdx.slice(0, k).map((i) => parts[i].output).slice(-8);
      const nextWords = wordIdx.slice(k + 1, k + 5).map((i) => parts[i].typed);
      if (!nextWords.length) return;
      const d = decide(mode, part.typed, { ...ctxBase, prevWords, nextWords, sentenceStart: part.sentenceStart });
      if (d.output !== part.output || d.action !== d0.action) part.revised = true;
      part.decision = d;
      part.output = d.output;
    });
  }

  const out = parts.map((p) => (p.word ? p.output : p.text)).join('');
  return { parts, text: out };
}
