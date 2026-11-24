import { useEffect, useRef, useState } from 'react';
import Keyboard from './Keyboard.jsx';
import { corrections, matchCase } from '../engine/dictionary.js';
import { MODES } from '../engine/autocorrect.js';
import WhyPanel from './WhyPanel.jsx';
import { useLlmStatus } from '../useLlmStatus.js';

const STATUS_HINT = {
  corrected: 'Autocorrected — tap to undo',
  pending: 'Claude is checking this word',
  suggested: 'Possible typo — tap to fix or keep',
  protected: 'Kept as typed (protected) — tap for options',
  flagged: 'Not in dictionary — tap for suggestions',
  reverted: 'You undid the correction',
};

// Actions offered when the user taps a committed word.
function tokenActions(tok) {
  const out = [];
  const alts = corrections(tok.typed || tok.display, 3).map((c) => matchCase(tok.typed || tok.display, c.word));
  if (tok.status === 'suggested' && tok.decision?.suggestion) {
    out.push({ label: `✓ ${tok.decision.suggestion}`, value: tok.decision.suggestion, kind: 'accept', primary: true });
    out.push({ label: `Keep “${tok.typed}”`, value: tok.typed, kind: 'keep' });
    return out;
  }
  if (tok.status === 'corrected') out.push({ label: `↩ ${tok.typed}`, value: tok.typed, kind: 'revert', primary: true });
  if (tok.status === 'reverted' && tok.decision) out.push({ label: tok.decision.output, value: tok.decision.output, kind: 'replace' });
  if (tok.typed && tok.display !== tok.typed && tok.status !== 'corrected') out.push({ label: `↩ ${tok.typed}`, value: tok.typed, kind: 'revert' });
  for (const a of alts) if (!out.some((o) => o.value === a) && a !== tok.display) out.push({ label: a, value: a, kind: 'replace' });
  return out.slice(0, 3);
}

export default function Phone({ composer, mode, title = 'Chat', subtitle, messages = [], onSend, physicalKeys = true, banner, sendLabel = 'send', showModeBadge = true }) {
  const llmOn = useLlmStatus().active;
  const [whyId, setWhyId] = useState(null);
  const threadRef = useRef(null);
  const { tokens, current, selectedId } = composer;

  // physical keyboard support (laptop demos)
  useEffect(() => {
    if (!physicalKeys) return undefined;
    const h = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Backspace') composer.press('backspace');
      else if (e.key === 'Enter') onSend();
      else if (e.key === ' ') composer.press('space');
      else if (e.key.length === 1) composer.press(e.key, { physical: true });
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [composer, onSend, physicalKeys]);

  useEffect(() => {
    threadRef.current?.scrollTo(0, threadRef.current.scrollHeight);
  }, [messages.length]);

  const selected = tokens.find((t) => t.id === selectedId);
  const whyTok = tokens.find((t) => t.id === whyId) || (whyId === 'live' ? { typed: current, decision: composer.live } : null);

  return (
    <div className="phone">
      <div className="phone-notch" />
      <header className="phone-head">
        <div className="avatar">{title[0]}</div>
        <div className="head-text">
          <div className="head-title">{title}</div>
          {subtitle && <div className="head-sub">{subtitle}</div>}
        </div>
        {showModeBadge && <span className={`mode-badge mode-${mode}`}>{MODES[mode].short}{mode === 'selective' && llmOn ? ' + Claude' : ''}</span>}
      </header>
      {banner}
      <div className="thread" ref={threadRef}>
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.from === 'me' ? 'me' : 'them'}`}>{m.text}</div>
        ))}
      </div>

      <div className="composer">
        <div className="compose-box" aria-label="message being typed">
          {tokens.length === 0 && !current && <span className="placeholder">Message</span>}
          {tokens.map((t) => (
            <span key={t.id}>
              <span
                className={`tok tok-${t.status} ${t.id === selectedId ? 'sel' : ''} ${t.pending ? 'tok-pending' : ''} ${t.llmRevised || t.revised ? 'tok-llm' : ''}`}
                title={STATUS_HINT[t.status] || ''}
                onPointerDown={(e) => {
                  e.preventDefault();
                  composer.select(t.id);
                }}
              >
                {t.display}
              </span>
              {t.sep}
            </span>
          ))}
          <span className="tok-current">{current}</span>
          <span className="caret" />
        </div>
        {composer.flushing && <div className="checking">Claude is checking the sentence…</div>}
      </div>

      <div className="suggest">
        {selected ? (
          <>
            {tokenActions(selected).map((a) => (
              <button key={a.label} className={`sugg ${a.primary ? 'sugg-primary' : ''}`} onPointerDown={(e) => { e.preventDefault(); composer.applyToken(selected.id, a.value, a.kind); }}>
                {a.label}
              </button>
            ))}
            {selected.decision && mode === 'selective' && (
              <button className="sugg sugg-why" onPointerDown={(e) => { e.preventDefault(); setWhyId(selected.id); }}>Why?</button>
            )}
          </>
        ) : (
          composer.suggestions.map((sg, i) => (
            <button
              key={i}
              className={`sugg ${sg.auto ? 'sugg-auto' : ''} ${sg.keep ? 'sugg-keep' : ''}`}
              onPointerDown={(e) => { e.preventDefault(); composer.pickSuggestion(sg); }}
            >
              {sg.label || (sg.keep ? `“${sg.word}”` : sg.word)}
              {sg.keep && sg.protect && mode === 'selective' && <span className="shield" title="Will be kept as typed">●</span>}
            </button>
          ))
        )}
        {!selected && composer.live && mode === 'selective' && (
          <button className="sugg sugg-why" onPointerDown={(e) => { e.preventDefault(); setWhyId('live'); }}>Why?</button>
        )}
      </div>

      <Keyboard onKey={composer.press} onSend={onSend} shift={composer.shift} capsLock={composer.capsLock} sendLabel={sendLabel} />

      {whyTok?.decision && (
        <div className="sheet" onPointerDown={() => setWhyId(null)}>
          <div className="sheet-body" onPointerDown={(e) => e.stopPropagation()}>
            <WhyPanel decision={whyTok.decision} />
            <button className="btn btn-block" onClick={() => setWhyId(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
