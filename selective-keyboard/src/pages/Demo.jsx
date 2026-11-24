import { useCallback, useEffect, useState } from 'react';
import Phone from '../components/Phone.jsx';
import WhyPanel from '../components/WhyPanel.jsx';
import ModeSwitch from '../components/ModeSwitch.jsx';
import { useComposer } from '../useComposer.js';
import { useLlmStatus } from '../useLlmStatus.js';

const TRY = [
  'hey Ninad kal ka plan kya hai yaar, I am tierd',
  'estoy tired pero I will call Sofia tommorow',
  'can you send teh notes to Chinmay tonight',
  'chalo lets meet at the libary at four',
];

export default function Demo({ lex }) {
  const [mode, setMode] = useState('selective');
  const [messages, setMessages] = useState([{ from: 'them', text: 'Type a message — try a name, some Hinglish or Spanglish, and a typo.' }]);
  const [lastSent, setLastSent] = useState([]);
  const [noise, setNoise] = useState(0);

  const llm = useLlmStatus();
  const composer = useComposer({ mode, contacts: lex.contactSet, personal: lex.personal, onLearn: lex.learn, noise });

  const onSend = useCallback(async () => {
    if (composer.flushing) return;
    await composer.flush();
    const { text, tokens } = composer.send();
    if (!text) return;
    if (mode === 'selective') lex.observeSent(tokens);
    setMessages((m) => [...m, { from: 'me', text }]);
    setLastSent(tokens);
  }, [composer, mode, lex]);

  // Test hook used by the end-to-end script (scripts/e2e.mjs). Harmless in normal use.
  useEffect(() => {
    window.__SAK__ = {
      setMode: (m) => { setMode(m); composer.reset(); },
      clearLearned: () => lex.clearPersonal(),
      clearChat: () => setMessages([]),
    };
  }, [composer, lex]);

  const shown = composer.tokens.length ? composer.tokens : lastSent;
  const judged = shown.filter((t) => t.decision && t.decision.category !== 'symbol' && t.decision.category !== 'short');
  const selectedTok = shown.find((t) => t.id === composer.selectedId);

  return (
    <div className="page demo">
      <aside className="panel side-left">
        <h2>Autocorrect mode</h2>
        <ModeSwitch mode={mode} setMode={(m) => { setMode(m); composer.reset(); }} />
        <p className="muted small">
          {mode === 'off' && 'Nothing is changed. Unknown words are only underlined; the user fixes typos by hand.'}
          {mode === 'standard' && 'Every unknown word is replaced with the closest dictionary word — including names and Hinglish/Spanish.'}
          {mode === 'selective' && 'A learned model estimates, for every unknown word, the probability that it is a typo — from edit distance, common misspellings, capitalization, names, contacts, your history, Hinglish/Spanish corpora and the words on both sides. High → autocorrect, medium → suggest, low → keep.'}
        </p>
        {mode === 'selective' && (
          <p className="small"><span className={`status-dot ${llm.active ? 'on' : 'off'}`} />{llm.active ? `Claude checks uncertain words (${llm.model})` : llm.enabled ? 'Claude is turned off in Settings' : 'Claude not connected — local engine only'}</p>
        )}

        <h3>Try typing</h3>
        <ul className="try-list">
          {TRY.map((t) => <li key={t}><code>{t}</code></li>)}
        </ul>

        <h3>Legend</h3>
        <ul className="legend">
          <li><span className="tok tok-corrected">word</span> autocorrected (tap to undo)</li>
          <li><span className="tok tok-protected">word</span> protected — kept as typed</li>
          <li><span className="tok tok-flagged">word</span> not in dictionary (Off mode)</li>
          <li><span className="tok tok-suggested">word</span> possible typo — left alone, tap for the fix</li>
          <li><span className="tok tok-reverted">word</span> correction undone</li>
          <li><span className="tok tok-llm">word</span> re-decided after the words that followed it</li>
        </ul>

        <h3>Simulated typing noise</h3>
        <label className="row small">
          <input type="range" min="0" max="0.1" step="0.01" value={noise} onChange={(e) => setNoise(Number(e.target.value))} />
          <span>{Math.round(noise * 100)}% of letters hit a neighbouring key</span>
        </label>
        <p className="muted small">Useful on a laptop keyboard, where people make fewer fat-finger slips than on a phone.</p>
      </aside>

      <Phone composer={composer} mode={mode} title="Ninad Joshi" subtitle="online" messages={messages} onSend={onSend} />

      <aside className="panel side-right">
        <h2>Decision log</h2>
        <p className="muted small">{composer.tokens.length ? 'Current message' : lastSent.length ? 'Last sent message' : 'Words appear here as you type them.'}</p>
        {selectedTok?.decision ? (
          <WhyPanel decision={selectedTok.decision} />
        ) : (
          <div className="log">
            {judged.slice().reverse().map((t) => (
              <details key={t.id} className="log-item" open={t === judged[judged.length - 1]}>
                <summary>
                  <span className={`dot dot-${t.decision.action}`} />
                  <b>{t.typed}</b>
                  {t.decision.output !== t.typed && <> → <b>{t.decision.output}</b></>}
                  <span className="muted small"> {t.decision.action === 'keep' ? 'dictionary' : t.decision.action}</span>
                </summary>
                <WhyPanel decision={t.decision} compact />
              </details>
            ))}
          </div>
        )}
        {mode === 'selective' && (
          <>
            <h3>Learned words <span className="muted small">({lex.personal.size})</span></h3>
            <div className="chips">
              {[...lex.personal.entries()].slice(-30).map(([w, why]) => (
                <span key={w} className="chip" title={why === 'undo' ? 'learned from an undo' : 'typed and kept twice'}>{w}<button onClick={() => lex.forget(w)} aria-label={`forget ${w}`}>×</button></span>
              ))}
              {lex.personal.size === 0 && <span className="muted small">Undo a correction and the word is learned.</span>}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
