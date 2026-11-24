// Browser side of the LLM sentence-context stage. Talks to /api/llm/* on the dev server,
// which holds the API key. Everything degrades gracefully to the local engine if it is unavailable.

let status = { enabled: false, model: null, checked: false };
const listeners = new Set();

const PREF = 'sak.llm';
export function llmPreferred() {
  try {
    return localStorage.getItem(PREF) !== 'off';
  } catch {
    return true;
  }
}
export function setLlmPreferred(on) {
  try {
    localStorage.setItem(PREF, on ? 'on' : 'off');
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l(getLlmStatus()));
}

export const getLlmStatus = () => ({ ...status, active: status.enabled && llmPreferred() });
export function onLlmStatus(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function refreshLlmStatus() {
  try {
    const r = await fetch('/api/llm/status');
    const j = await r.json();
    status = { enabled: !!j.enabled, model: j.model, checked: true };
  } catch {
    status = { enabled: false, model: null, checked: true };
  }
  listeners.forEach((l) => l(getLlmStatus()));
  return getLlmStatus();
}

// Only words the local engine is unsure about go to Claude (keeps it fast and cheap).
export function needsLlm(decision) {
  if (!decision || !getLlmStatus().active) return false;
  if (decision.action !== 'correct' && decision.action !== 'protect') return false;
  if (decision.signals.some((s) => s.id === 'contact' || s.id === 'history')) return false;
  return Math.abs(decision.score) < 4;
}

const cache = new Map();
export async function judgeWord({ message, word, index, candidate }) {
  const key = JSON.stringify([message, word, index, candidate]);
  if (cache.has(key)) return cache.get(key);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  const p = fetch('/api/llm/judge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, word, index, candidate }),
    signal: ctrl.signal,
  })
    .then(async (r) => {
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      return j;
    })
    .finally(() => clearTimeout(timer));
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}

// Merge Claude's verdict into a local decision. Returns the updated decision.
export function mergeLlm(decision, verdict, matchCase) {
  const keep = verdict.verdict === 'keep';
  const signal = {
    id: 'llm',
    label: 'Claude — reads the whole sentence',
    detail: `${keep ? 'Keep' : `Correct to “${verdict.correction}”`} · ${verdict.category} · ${verdict.reason} (${Math.round((verdict.confidence ?? 0) * 100)}% sure)`,
    weight: keep ? -6 : 6,
  };
  const signals = [...decision.signals.filter((s) => s.id !== 'llm'), signal];
  const score = signals.reduce((a, s) => a + s.weight, 0);
  const correction = keep ? decision.typed : matchCase(decision.typed, verdict.correction || decision.candidate || decision.typed);
  return { ...decision, signals, score, action: keep ? 'protect' : 'correct', output: correction, llm: verdict };
}
