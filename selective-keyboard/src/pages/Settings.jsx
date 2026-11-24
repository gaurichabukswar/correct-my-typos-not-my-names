import { useState } from 'react';
import { DEFAULT_CONTACTS } from '../data/lexicons.js';
import { useLlmStatus } from '../useLlmStatus.js';
import { refreshLlmStatus, setLlmPreferred, llmPreferred, judgeWord } from '../engine/llm.js';
import { getModel } from '../engine/autocorrect.js';
import { FEATURES } from '../engine/features.js';

function ModelPanel() {
  const m = getModel();
  const rows = FEATURES.map((f) => ({ ...f, w: m.weights[f.id] ?? 0 })).sort((a, b) => b.w - a.w);
  const max = Math.max(...rows.map((r) => Math.abs(r.w)), 1);
  return (
    <section className="panel narrow">
      <h2>How the selective model decides</h2>
      <p className="small">
        A logistic-regression model estimates <b>P(typo)</b> for every word that is not in the dictionary. It was trained on {m.metrics ? 'real code-mixed sentences (L3Cube-HingLID tweets, EnronMobile messages) with simulated typos and real misspellings' : 'hand-set weights'}.
        {' '}Autocorrect when P ≥ {Math.round(m.thresholds.auto * 100)}%, suggest when P ≥ {Math.round(m.thresholds.suggest * 100)}%, otherwise keep the word.
      </p>
      {m.metrics && <p className="small muted">Model {m.version} · AUC {m.metrics.devAUC} on held-out dev data · calibration error {m.metrics.devECE}</p>}
      <div className="weights">
        {rows.map((r) => (
          <div key={r.id} className="wrow">
            <span className="wlabel">{r.label}</span>
            <span className="wbar"><span className={`wfill ${r.w >= 0 ? 'pos' : 'neg'}`} style={{ width: `${(Math.abs(r.w) / max) * 50}%`, [r.w >= 0 ? 'left' : 'right']: '50%' }} /></span>
            <span className={`wval ${r.w >= 0 ? 'pos' : 'neg'}`}>{r.w > 0 ? '+' : ''}{r.w.toFixed(2)}</span>
          </div>
        ))}
      </div>
      <p className="small muted">Blue (+) pushes toward “this is a typo”, green (−) toward “keep it”. Contacts and words you taught it are always kept.</p>
    </section>
  );
}

function ClaudeSettings() {
  const st = useLlmStatus();
  const [test, setTest] = useState(null);
  const runTest = async () => {
    setTest({ busy: true });
    await refreshLlmStatus();
    try {
      const v = await judgeWord({ message: 'kal Tanmay ke ghar chalenge, bring teh cake', word: 'Tanmay', index: 1, candidate: 'tansy' });
      setTest({ ok: true, text: `Claude says “Tanmay” → ${v.verdict} (${v.category}): ${v.reason} · ${v.ms} ms · ${v.model}` });
    } catch (e) {
      setTest({ ok: false, text: e.message });
    }
  };
  return (
    <section className="panel narrow">
      <h2>Claude sentence-context stage</h2>
      <p className="small">
        <span className={`status-dot ${st.enabled ? 'on' : 'off'}`} />
        {!st.checked ? 'Checking…' : st.enabled ? `Server has an API key — model ${st.model}` : 'No API key on the server. Add ANTHROPIC_API_KEY to selective-keyboard/.env.local and restart npm run dev.'}
      </p>
      <label className="check">
        <input type="checkbox" checked={llmPreferred()} disabled={!st.enabled} onChange={(e) => setLlmPreferred(e.target.checked)} />
        Ask Claude about words the selective keyboard is unsure of
      </label>
      <p className="muted small">Only uncertain words go to Claude (score between −4 and +4), together with the whole message, including the words typed after them. If Claude disagrees, the word is revised in place (shimmer while it checks; double underline when Claude changed it). Contacts and learned words are never sent for judgment.</p>
      <button className="btn" onClick={runTest} disabled={test?.busy}>Test connection</button>
      {test && !test.busy && <p className={`small ${test.ok ? '' : 'btn-danger'}`}>{test.text}</p>}
    </section>
  );
}

export default function Settings({ lex }) {
  const [draft, setDraft] = useState(lex.contacts.join('\n'));
  return (
    <div className="page center">
      <ModelPanel />
      <ClaudeSettings />
      <section className="panel narrow">
        <h2>Contacts</h2>
        <p className="muted small">The selective keyboard never corrects a word that matches a contact name (first or last). One contact per line.</p>
        <textarea rows={10} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <div className="row gap">
          <button className="btn btn-primary" onClick={() => lex.setContacts(draft.split('\n').map((s) => s.trim()).filter(Boolean))}>Save contacts</button>
          <button className="btn btn-ghost" onClick={() => { setDraft(DEFAULT_CONTACTS.join('\n')); lex.setContacts(DEFAULT_CONTACTS); }}>Reset to demo contacts</button>
        </div>
      </section>
      <section className="panel narrow">
        <h2>Personal word history</h2>
        <p className="muted small">Words learned from undos, or from typing and keeping the same unknown word twice. Used only by the selective keyboard.</p>
        <div className="chips">
          {[...lex.personal.entries()].map(([w, why]) => (
            <span key={w} className="chip">{w} <span className="muted small">{why}</span><button onClick={() => lex.forget(w)} aria-label={`forget ${w}`}>×</button></span>
          ))}
          {!lex.personal.size && <span className="muted small">Nothing learned yet.</span>}
        </div>
        <button className="btn btn-danger" disabled={!lex.personal.size} onClick={lex.clearPersonal}>Clear history</button>
      </section>
      <section className="panel narrow">
        <h2>About the technique</h2>
        <p className="small">Phase 1 used hand-set rules. Phase 2 replaces them with the learned model above, data-driven Hinglish/Spanish/name lexicons, a list of common English misspellings, context-sensitive ranking of corrections (word-pair statistics), a three-tier decision (autocorrect / suggest / keep), and a second look at each word once the next words are typed.</p>
        <p className="small muted">The sentence-context stage runs locally (the <code>contextJudge</code> function in <code>src/engine/autocorrect.js</code>). When an API key is configured, uncertain words are additionally judged by Claude reading the whole message (see above).</p>
      </section>
    </div>
  );
}
