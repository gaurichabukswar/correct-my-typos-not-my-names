// Text-composition state machine for the prototype keyboard.
// Words are judged when committed (space / punctuation / send) by the active autocorrect mode.
import { useCallback, useReducer, useRef } from 'react';
import { decide } from './engine/autocorrect.js';
import { corrections, completions, isEnglish, keysAdjacent, matchCase } from './engine/dictionary.js';
import { needsLlm, judgeWord, mergeLlm } from './engine/llm.js';

let nextId = 1;
const statusOf = (d) => (d.action === 'correct' ? 'corrected' : d.action === 'protect' ? 'protected' : d.action === 'suggest' ? 'suggested' : d.action === 'flag' ? 'flagged' : 'plain');
const WORD_CHAR = /^[a-zA-Z'\-À-ſ]$/;
const QWERTY = 'qwertyuiopasdfghjklzxcvbnm';

function addNoise(ch, rate) {
  if (!rate || !/[a-z]/i.test(ch) || Math.random() > rate) return ch;
  const neighbours = [...QWERTY].filter((k) => k !== ch.toLowerCase() && keysAdjacent(k, ch.toLowerCase()));
  const n = neighbours[Math.floor(Math.random() * neighbours.length)] || ch;
  return ch === ch.toUpperCase() ? n.toUpperCase() : n;
}

export function useComposer({ mode, contacts, personal, onLearn, onEvent, noise = 0 }) {
  const s = useRef({ tokens: [], current: '', reopened: null, selectedId: null, shift: true, capsLock: false, llmQueue: [], llmInflight: new Set(), llmTimer: null, flushing: false });
  const [, force] = useReducer((x) => x + 1, 0);
  const cfg = useRef({});
  cfg.current = { mode, contacts, personal, onLearn, onEvent, noise };

  const emit = (e) => cfg.current.onEvent?.({ t: performance.now(), mode: cfg.current.mode, ...e });

  const sentenceStartAt = (tokens) => tokens.length === 0 || /[.!?\n]/.test(tokens[tokens.length - 1].sep);
  const ctxFor = (tokens, sep = '') => ({
    prevWords: tokens.slice(-8).map((t) => t.display).filter(Boolean),
    sentenceStart: sentenceStartAt(tokens),
    contacts: cfg.current.contacts,
    personal: cfg.current.personal,
    trailing: sep,
  });

  const autoShift = () => {
    const st = s.current;
    st.shift = st.capsLock || (st.current === '' && sentenceStartAt(st.tokens));
  };

  const commit = (sep) => {
    const st = s.current;
    const word = st.current;
    if (!word) {
      if (st.tokens.length) st.tokens[st.tokens.length - 1].sep += sep;
      else st.tokens.push({ id: nextId++, typed: '', display: '', status: 'plain', sep });
      return;
    }
    let token;
    if (st.reopened && st.reopened.display === word) {
      token = { ...st.reopened, sep };
    } else {
      const ctx = ctxFor(st.tokens, sep);
      const d = decide(cfg.current.mode, word, ctx);
      token = { id: nextId++, typed: word, display: d.output, status: statusOf(d), decision: d, sep, sentenceStart: ctx.sentenceStart };
      emit({ type: 'commit', tokenId: token.id, typed: word, output: d.output, action: d.action });
      if (cfg.current.mode === 'selective' && needsLlm(d)) {
        token.pending = true;
        st.llmQueue.push(token.id);
      }
    }
    st.tokens.push(token);
    st.current = '';
    st.reopened = null;
    reviseRecent();
    scheduleLlm();
  };

  // ---------- Phase 2: bidirectional re-decision ----------
  // Once more words follow, re-decide the last few words with the words typed AFTER them.
  // Only words the user hasn't touched are revised (corrected / protected / suggested).
  const REVISABLE = new Set(['corrected', 'protected', 'suggested']);
  const reviseRecent = () => {
    const st = s.current;
    if (cfg.current.mode !== 'selective') return;
    const n = st.tokens.length;
    for (let k = Math.max(0, n - 5); k < n - 1; k++) {
      const tok = st.tokens[k];
      if (!tok.decision || !REVISABLE.has(tok.status) || tok.pending || tok.userTouched) continue;
      if (tok.decision.signals?.some((x) => x.id === 'contact' || x.id === 'history' || x.id === 'llm')) continue;
      const prevWords = st.tokens.slice(Math.max(0, k - 8), k).map((t) => t.display).filter(Boolean);
      const nextWords = st.tokens.slice(k + 1, k + 5).map((t) => t.typed).filter(Boolean);
      const d = decide('selective', tok.typed, { contacts: cfg.current.contacts, personal: cfg.current.personal, prevWords, nextWords, sentenceStart: tok.sentenceStart });
      if (d.output !== tok.display || d.action !== tok.decision.action) {
        const from = tok.display;
        tok.display = d.output;
        tok.status = statusOf(d);
        tok.revised = true;
        if (from !== d.output) emit({ type: 'revise', tokenId: tok.id, typed: tok.typed, from, to: d.output });
      }
      tok.decision = d;
    }
  };

  // ---------- Claude sentence-context stage (async) ----------
  // Uncertain words wait briefly so Claude also sees the words typed AFTER them,
  // then the verdict can revise the word in place (like modern keyboards do).
  const scheduleLlm = () => {
    const st = s.current;
    if (!st.llmQueue.length) return;
    // a queued word is sent once one more word follows it, or after a short pause
    const ready = st.llmQueue.filter((id) => st.tokens.findIndex((t) => t.id === id) < st.tokens.length - 1);
    ready.forEach(startLlm);
    clearTimeout(st.llmTimer);
    st.llmTimer = setTimeout(() => [...s.current.llmQueue].forEach(startLlm), 1200);
  };

  const startLlm = (id) => {
    const st = s.current;
    st.llmQueue = st.llmQueue.filter((x) => x !== id);
    const idx = st.tokens.findIndex((t) => t.id === id);
    if (idx < 0) return;
    const tok = st.tokens[idx];
    const before = st.tokens.slice(0, idx).map((t) => t.display + t.sep).join('');
    const after = st.tokens.slice(idx + 1).map((t) => t.display + t.sep).join('') + st.current;
    const message = before + tok.typed + tok.sep + after;
    const index = before.trim() ? before.trim().split(/\s+/).length : 0;
    const p = judgeWord({ message, word: tok.typed, index, candidate: tok.decision.candidate })
      .then((verdict) => applyLlm(id, verdict))
      .catch((err) => {
        const t = s.current.tokens.find((x) => x.id === id);
        if (t) {
          t.pending = false;
          t.decision = { ...t.decision, signals: [...t.decision.signals, { id: 'llm', label: 'Claude unavailable', detail: err.message, weight: 0 }] };
          force();
        }
      })
      .finally(() => {
        s.current.llmInflight.delete(p);
      });
    st.llmInflight.add(p);
  };

  const applyLlm = (id, verdict) => {
    const st = s.current;
    const tok = st.tokens.find((t) => t.id === id);
    if (!tok) return; // message already sent / word deleted
    tok.pending = false;
    const merged = mergeLlm(tok.decision, verdict, matchCase);
    tok.decision = merged;
    // only revise words the user hasn't touched
    const untouched = ['corrected', 'protected', 'suggested'].includes(tok.status) && !tok.userTouched;
    if (untouched && merged.output !== tok.display) {
      const from = tok.display;
      tok.display = merged.output;
      tok.status = merged.action === 'correct' ? 'corrected' : 'protected';
      tok.llmRevised = true;
      emit({ type: 'llm', tokenId: id, typed: tok.typed, from, to: merged.output });
    }
    force();
  };

  // Wait (bounded) for pending Claude verdicts — used right before sending.
  const flush = useCallback(async (timeoutMs = 3000) => {
    const st = s.current;
    if (st.current) {
      commit('');
    }
    [...st.llmQueue].forEach(startLlm);
    if (!st.llmInflight.size) return;
    st.flushing = true;
    force();
    await Promise.race([Promise.allSettled([...st.llmInflight]), new Promise((r) => setTimeout(r, timeoutMs))]);
    st.flushing = false;
    force();
  }, []);

  const press = useCallback((key, { physical = false } = {}) => {
    const st = s.current;
    st.selectedId = null;
    if (key === 'shift') {
      st.shift = !st.shift;
      st.capsLock = false;
    } else if (key === 'capslock') {
      st.capsLock = !st.capsLock;
      st.shift = st.capsLock;
    } else if (key === 'backspace') {
      emit({ type: 'backspace' });
      if (st.current) st.current = st.current.slice(0, -1);
      else if (st.tokens.length) {
        const last = st.tokens[st.tokens.length - 1];
        last.sep = last.sep.slice(0, -1);
        if (!last.sep) {
          st.tokens.pop();
          st.current = last.display;
          st.reopened = last.display ? last : null;
        }
      }
      autoShift();
    } else if (key === 'space' || key === ' ') {
      emit({ type: 'key', key: ' ' });
      commit(' ');
      autoShift();
    } else if (key === 'enter') {
      return; // handled by send()
    } else if (key.length === 1) {
      emit({ type: 'key', key });
      if (WORD_CHAR.test(key)) {
        let ch = addNoise(key, cfg.current.noise);
        if (!physical && st.shift) ch = ch.toUpperCase();
        st.current += ch;
        if (!st.capsLock) st.shift = false;
      } else {
        commit(key);
        autoShift();
      }
    }
    force();
  }, []);

  const applyToken = useCallback((id, newDisplay, kind) => {
    const st = s.current;
    const tok = st.tokens.find((t) => t.id === id);
    if (!tok) return;
    const before = tok.display;
    tok.display = newDisplay;
    tok.userTouched = true;
    if (kind === 'accept') {
      tok.status = 'replaced';
      emit({ type: 'acceptSuggestion', from: before, to: newDisplay });
    } else if (kind === 'keep') {
      tok.status = 'kept';
      emit({ type: 'keepTap', typed: before });
      if (cfg.current.mode === 'selective') cfg.current.onLearn?.(before, 'undo');
    } else if (kind === 'revert') {
      tok.status = 'reverted';
      emit({ type: 'revert', from: before, to: newDisplay });
      if (cfg.current.mode === 'selective') cfg.current.onLearn?.(newDisplay, 'undo');
    } else {
      tok.status = 'replaced';
      emit({ type: 'replace', from: before, to: newDisplay });
    }
    st.selectedId = null;
    force();
  }, []);

  // Suggestion-bar tap while a word is being typed.
  const pickSuggestion = useCallback((sugg) => {
    const st = s.current;
    if (!st.current) return;
    const typed = st.current;
    if (sugg.keep) {
      st.tokens.push({ id: nextId++, typed, display: typed, status: 'kept', sep: ' ' });
      emit({ type: 'keepTap', typed });
      if (cfg.current.mode === 'selective' && !isEnglish(typed)) cfg.current.onLearn?.(typed, 'undo');
    } else {
      st.tokens.push({ id: nextId++, typed, display: sugg.word, status: 'replaced', sep: ' ' });
      emit({ type: 'suggestion', typed, to: sugg.word });
    }
    st.current = '';
    st.reopened = null;
    autoShift();
    force();
  }, []);

  const select = useCallback((id) => {
    s.current.selectedId = s.current.selectedId === id ? null : id;
    force();
  }, []);

  const getText = () => {
    const st = s.current;
    return (st.tokens.map((t) => t.display + t.sep).join('') + st.current).trim();
  };

  // Commits any pending word (autocorrecting it) and returns the final message.
  const send = useCallback(() => {
    const st = s.current;
    if (st.current) commit('');
    const text = getText();
    const tokens = st.tokens;
    emit({ type: 'send', text });
    clearTimeout(st.llmTimer);
    st.llmQueue = [];
    st.tokens = [];
    st.current = '';
    st.reopened = null;
    st.selectedId = null;
    st.shift = true;
    force();
    return { text, tokens };
  }, []);

  const reset = useCallback(() => {
    clearTimeout(s.current.llmTimer);
    Object.assign(s.current, { tokens: [], current: '', reopened: null, selectedId: null, shift: true, capsLock: false, llmQueue: [], flushing: false });
    force();
  }, []);

  // ---- derived: live suggestions for the word in progress
  const st = s.current;
  let suggestions = [];
  let live = null;
  if (st.current && /[a-z]/i.test(st.current)) {
    const w = st.current;
    if (st.reopened && st.reopened.status === 'corrected' && st.reopened.display === w) {
      suggestions = [{ word: st.reopened.typed, keep: false, label: `↩ ${st.reopened.typed}` }, { word: w, keep: true }];
    } else {
      live = decide(mode, w, ctxFor(st.tokens));
      const alts = isEnglish(w) ? completions(w, 2) : corrections(w, 3).map((c) => c.word);
      const list = [];
      list.push({ word: w, keep: true, protect: live.action === 'protect' });
      if (live.action === 'correct') list.push({ word: live.output, auto: true });
      for (const a of alts) {
        const cased = matchCase(w, a);
        if (list.length < 3 && !list.some((x) => x.word.toLowerCase() === a)) list.push({ word: cased });
      }
      suggestions = list;
    }
  }

  return {
    tokens: st.tokens,
    current: st.current,
    shift: st.shift,
    capsLock: st.capsLock,
    selectedId: st.selectedId,
    suggestions,
    live,
    press,
    pickSuggestion,
    applyToken,
    select,
    send,
    flush,
    flushing: st.flushing,
    reset,
    getText,
  };
}
