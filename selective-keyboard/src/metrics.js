// Per-trial text-entry metrics computed from the keyboard event log.
import { levenshtein } from './engine/dictionary.js';

export const normWords = (s) => s.toLowerCase().replace(/[^a-z'\s]/g, ' ').split(/\s+/).filter(Boolean);
const normText = (s) => normWords(s).join(' ');

function wordLevenshtein(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

export function computeTrialMetrics(events, target, finalText) {
  const keyEvents = events.filter((e) => e.type === 'key' || e.type === 'backspace');
  const first = keyEvents[0]?.t ?? events[0]?.t ?? 0;
  const end = events.find((e) => e.type === 'send')?.t ?? events[events.length - 1]?.t ?? first;
  const timeMs = Math.max(1, end - first);
  const targetSet = new Set(normWords(target));
  const commits = events.filter((e) => e.type === 'commit');
  const norm1 = (w) => normWords(w)[0] || '';
  // Final system output per word: the commit decision, possibly revised later by Claude.
  const sys = new Map();
  commits.forEach((e, i) => sys.set(e.tokenId ?? `c${i}`, { typed: e.typed, output: e.output }));
  const llmRevisions = events.filter((e) => e.type === 'llm' || e.type === 'revise');
  llmRevisions.forEach((e) => sys.has(e.tokenId) && (sys.get(e.tokenId).output = e.to));
  const changed = [...sys.values()].filter((x) => norm1(x.output) !== norm1(x.typed));
  const autos = changed;
  const wrongAuto = changed.filter((e) => targetSet.has(norm1(e.typed))).length;
  const helpfulAuto = changed.filter((e) => targetSet.has(norm1(e.output)) && !targetSet.has(norm1(e.typed))).length;
  const protectedWords = commits.filter((e) => e.action === 'protect').length;
  const fw = normWords(finalText);
  const tw = normWords(target);
  const ft = normText(finalText);
  const tt = normText(target);
  return {
    timeMs: Math.round(timeMs),
    wpm: +(((Math.max(finalText.length - 1, 0)) / 5) / (timeMs / 60000)).toFixed(2),
    keystrokes: keyEvents.length,
    backspaces: events.filter((e) => e.type === 'backspace').length,
    undos: events.filter((e) => e.type === 'revert').length,
    manualFixes: events.filter((e) => ['replace', 'suggestion', 'keepTap', 'acceptSuggestion'].includes(e.type)).length,
    autoCorrections: autos.length,
    wrongAutoCorrections: wrongAuto,
    helpfulAutoCorrections: helpfulAuto,
    protectedWords,
    revisions: llmRevisions.length,
    suggestionsAccepted: events.filter((e) => e.type === 'acceptSuggestion').length,
    wordErrors: wordLevenshtein(fw, tw),
    cer: +(levenshtein(ft, tt) / Math.max(1, tt.length)).toFixed(4),
    // KSPC: keystrokes per character of final text (higher = more correction effort)
    kspc: +(keyEvents.length / Math.max(1, finalText.length)).toFixed(3),
  };
}

export const METRIC_INFO = {
  timeMs: { label: 'Time (s)', fmt: (v) => (v / 1000).toFixed(1), better: 'low' },
  wpm: { label: 'Words / min', fmt: (v) => v.toFixed(1), better: 'high' },
  backspaces: { label: 'Backspaces', fmt: (v) => v.toFixed(1), better: 'low' },
  undos: { label: 'Undo taps', fmt: (v) => v.toFixed(2), better: 'low' },
  manualFixes: { label: 'Manual fixes', fmt: (v) => v.toFixed(2), better: 'low' },
  kspc: { label: 'Keystrokes / char', fmt: (v) => v.toFixed(2), better: 'low' },
  wrongAutoCorrections: { label: 'Wrong autocorrections', fmt: (v) => v.toFixed(2), better: 'low' },
  helpfulAutoCorrections: { label: 'Helpful autocorrections', fmt: (v) => v.toFixed(2), better: 'high' },
  wordErrors: { label: 'Uncorrected word errors', fmt: (v) => v.toFixed(2), better: 'low' },
  cer: { label: 'Char error rate (%)', fmt: (v) => (v * 100).toFixed(1), better: 'low' },
};
