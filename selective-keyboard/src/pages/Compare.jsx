import { useMemo, useState } from 'react';
import { MODES } from '../engine/autocorrect.js';
import { processSentence } from '../engine/pipeline.js';
import WhyPanel from '../components/WhyPanel.jsx';

const PRESETS = [
  { typed: 'hey Rohan kal ka plan kya hai yaar, I am so tierd', intended: 'hey Rohan kal ka plan kya hai yaar, I am so tired' },
  { typed: 'estoy cansada pero I will call Xiomara tommorow', intended: 'estoy cansada pero I will call Xiomara tomorrow' },
  { typed: 'can you send teh notes to Chinmay and Ishaan tonight', intended: 'can you send the notes to Chinmay and Ishaan tonight' },
  { typed: 'chalo lets meet near the libary, Priyanka bhi aayegi', intended: 'chalo lets meet near the library, Priyanka bhi aayegi' },
  { typed: 'oye Alejandro que pasa with the projcet becuase the deadline is friday', intended: 'oye Alejandro que pasa with the project because the deadline is friday' },
];

function run(mode, text, lex) {
  // same word-by-word pipeline the keyboard uses (including the bidirectional pass for Selective)
  const { parts } = processSentence(mode, text, { contacts: lex.contactSet, personal: lex.personal });
  return parts.map((p) => (p.word ? { word: true, typed: p.typed, output: p.output, decision: p.decision, revised: p.revised } : { word: false, text: p.text }));
}

const norm = (w) => w.toLowerCase().replace(/[^a-z']/g, '');

function score(result, intended, typedText) {
  if (!intended) return null;
  const iw = intended.split(/\s+/).map(norm).filter(Boolean);
  const tw = typedText.split(/\s+/).map(norm).filter(Boolean);
  const ow = result.filter((r) => r.word).map((r) => norm(r.output));
  let wrongFix = 0;
  let residual = 0;
  let fixed = 0;
  // word lists align 1:1 because corrections are word-for-word
  const tWords = result.filter((r) => r.word).map((r) => norm(r.typed));
  ow.forEach((o, i) => {
    const target = iw[i];
    const t = tWords[i];
    if (o !== target) {
      if (t === target) wrongFix++;
      else residual++;
    } else if (t !== target) fixed++;
  });
  return { wrongFix, residual, fixed, total: iw.length, aligned: ow.length === iw.length && tw.length >= 0 };
}

export default function Compare({ lex }) {
  const [typed, setTyped] = useState(PRESETS[0].typed);
  const [intended, setIntended] = useState(PRESETS[0].intended);
  const [focus, setFocus] = useState(null);

  const results = useMemo(
    () => Object.keys(MODES).map((m) => ({ mode: m, res: run(m, typed, lex), sc: null })).map((r) => ({ ...r, sc: score(r.res, intended, typed) })),
    [typed, intended, lex],
  );

  return (
    <div className="page compare">
      <section className="panel wide">
        <h2>Side-by-side comparison</h2>
        <p className="muted">Paste or type a sentence the way it was actually typed (typos included). Each mode processes it word-by-word, exactly as the keyboard would on every space.</p>
        <div className="presets">
          {PRESETS.map((p, i) => (
            <button key={i} className="btn btn-ghost small" onClick={() => { setTyped(p.typed); setIntended(p.intended); setFocus(null); }}>Example {i + 1}</button>
          ))}
        </div>
        <label className="field">
          <span>As typed</span>
          <input value={typed} onChange={(e) => { setTyped(e.target.value); setFocus(null); }} />
        </label>
        <label className="field">
          <span>Intended (optional — enables scoring)</span>
          <input value={intended} onChange={(e) => setIntended(e.target.value)} />
        </label>
      </section>

      {results.map(({ mode, res, sc }) => (
        <section key={mode} className={`panel wide cmp-row cmp-${mode}`}>
          <div className="cmp-head">
            <h3>{MODES[mode].label}</h3>
            {sc && (
              <div className="cmp-score">
                <span className="pill pill-good">{sc.fixed} {sc.fixed === 1 ? 'typo' : 'typos'} fixed</span>
                <span className={`pill ${sc.residual ? 'pill-warn' : 'pill-ok'}`}>{sc.residual} {sc.residual === 1 ? 'typo' : 'typos'} left</span>
                <span className={`pill ${sc.wrongFix ? 'pill-bad' : 'pill-ok'}`}>{sc.wrongFix} {sc.wrongFix === 1 ? 'word' : 'words'} wrongly changed</span>
              </div>
            )}
          </div>
          <p className="cmp-text">
            {res.map((r, i) =>
              r.word ? (
                <span
                  key={i}
                  className={`tok tok-${r.decision.action === 'correct' ? 'corrected' : r.decision.action === 'protect' ? 'protected' : r.decision.action === 'suggest' ? 'suggested' : r.decision.action === 'flag' ? 'flagged' : 'plain'} ${r.revised ? 'tok-llm' : ''} clickable`}
                  onClick={() => setFocus({ mode, i })}
                  title={r.output !== r.typed ? `typed “${r.typed}”` : ''}
                >
                  {r.output}
                </span>
              ) : (
                <span key={i}>{r.text}</span>
              ),
            )}
          </p>
          {focus?.mode === mode && res[focus.i]?.decision && <WhyPanel decision={res[focus.i].decision} />}
        </section>
      ))}
    </div>
  );
}
