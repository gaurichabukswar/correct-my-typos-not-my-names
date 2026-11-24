import { useCallback, useRef, useState } from 'react';
import Phone from '../components/Phone.jsx';
import { useComposer } from '../useComposer.js';
import { useLexicon } from '../useLexicon.js';
import { SENTENCE_SETS, PRACTICE, ORDERS, SURVEY } from '../data/sentences.js';
import { computeTrialMetrics } from '../metrics.js';
import { MODES } from '../engine/autocorrect.js';
import { loadSessions, saveSession } from '../store.js';
import { getLlmStatus } from '../engine/llm.js';

const SET_IDS = ['A', 'B', 'C'];

function newSession(pnum, perCond, noise, practice) {
  const order = ORDERS[(pnum - 1) % 6];
  const sets = order.map((_, i) => SET_IDS[(pnum - 1 + i) % 3]);
  return {
    id: `P${String(pnum).padStart(2, '0')}-${Date.now()}`,
    participant: `P${String(pnum).padStart(2, '0')}`,
    pnum, order, sets, perCond, noise, practice,
    llm: getLlmStatus().active ? getLlmStatus().model : null,
    startedAt: new Date().toISOString(),
    trials: [], surveys: {}, final: null, complete: false,
  };
}

export default function Study() {
  const nextNum = (loadSessions().reduce((m, s) => Math.max(m, s.pnum || 0), 0) || 0) + 1;
  const [setup, setSetup] = useState({ pnum: nextNum, perCond: 6, noise: 0, practice: true, blind: true });
  const [session, setSession] = useState(null);
  const [phase, setPhase] = useState('setup'); // setup | intro | trial | survey | final | done
  const [cond, setCond] = useState(0);
  const [trial, setTrial] = useState(0); // -1 = practice
  const [messages, setMessages] = useState([]);
  const [answers, setAnswers] = useState({});
  const [final, setFinal] = useState({ preferred: '', comment: '' });
  const events = useRef([]);
  const lex = useLexicon({ persist: false }); // fresh personal history per participant

  const mode = session ? session.order[cond] : 'off';
  const label = (i) => (setup.blind ? `Keyboard ${i + 1}` : MODES[session.order[i]].label);

  const composer = useComposer({
    mode,
    contacts: lex.contactSet,
    personal: lex.personal,
    onLearn: lex.learn,
    onEvent: (e) => events.current.push(e),
    noise: session?.noise || 0,
  });

  const sentences = session ? SENTENCE_SETS[session.sets[cond]].slice(0, session.perCond) : [];
  const target = trial < 0 ? PRACTICE : sentences[trial];

  const persist = (s) => {
    setSession(s);
    saveSession(s);
  };

  const start = () => {
    const s = newSession(setup.pnum, setup.perCond, setup.noise, setup.practice);
    lex.clearPersonal();
    persist(s);
    setCond(0);
    setPhase('intro');
  };

  const beginCondition = () => {
    setTrial(session.practice ? -1 : 0);
    setMessages([]);
    composer.reset();
    events.current = [];
    setPhase('trial');
  };

  const onSend = useCallback(async () => {
    if (!composer.getText() || composer.flushing) return;
    await composer.flush();
    const { text, tokens } = composer.send();
    if (mode === 'selective') lex.observeSent(tokens);
    const ev = events.current;
    events.current = [];
    setMessages((m) => [...m, { from: 'me', text }]);
    if (trial >= 0) {
      const metrics = computeTrialMetrics(ev, target, text);
      const rec = {
        participant: session.participant, condition: mode, conditionIndex: cond, set: session.sets[cond],
        trial: trial + 1, target, final: text,
        typedWords: tokens.filter((t) => t.typed).map((t) => t.typed).join(' '),
        ...metrics, ts: new Date().toISOString(),
      };
      persist({ ...session, trials: [...session.trials, rec] });
    }
    if (trial + 1 >= sentences.length) setPhase('survey');
    else setTrial(trial + 1);
  }, [composer, mode, lex, trial, target, session, cond, sentences.length]);

  const submitSurvey = () => {
    const s = { ...session, surveys: { ...session.surveys, [mode]: answers } };
    persist(s);
    setAnswers({});
    if (cond + 1 < session.order.length) {
      setCond(cond + 1);
      setPhase('intro');
    } else setPhase('final');
  };

  const submitFinal = () => {
    persist({ ...session, final, complete: true, endedAt: new Date().toISOString() });
    setPhase('done');
  };

  // ---------------- views ----------------
  if (phase === 'setup') {
    return (
      <div className="page center">
        <section className="panel narrow">
          <h2>Within-subjects study</h2>
          <p className="muted">Each participant types sentences with names and code-mixed text under all three keyboards. Condition order is fully counterbalanced (6 orders) and sentence sets rotate so that no set is tied to one condition.</p>
          <label className="field"><span>Participant number</span>
            <input type="number" min="1" value={setup.pnum} onChange={(e) => setSetup({ ...setup, pnum: Math.max(1, Number(e.target.value)) })} />
          </label>
          <label className="field"><span>Sentences per condition</span>
            <input type="number" min="1" max="6" value={setup.perCond} onChange={(e) => setSetup({ ...setup, perCond: Math.min(6, Math.max(1, Number(e.target.value))) })} />
          </label>
          <label className="field"><span>Simulated typing noise (for laptop keyboards)</span>
            <select value={setup.noise} onChange={(e) => setSetup({ ...setup, noise: Number(e.target.value) })}>
              <option value={0}>Off — natural typos only (use on a phone)</option>
              <option value={0.03}>3% neighbouring-key slips</option>
              <option value={0.06}>6% neighbouring-key slips</option>
            </select>
          </label>
          <label className="check"><input type="checkbox" checked={setup.practice} onChange={(e) => setSetup({ ...setup, practice: e.target.checked })} /> One unrecorded practice sentence per keyboard</label>
          <label className="check"><input type="checkbox" checked={setup.blind} onChange={(e) => setSetup({ ...setup, blind: e.target.checked })} /> Blind labels (participants see “Keyboard 1/2/3”)</label>
          <div className="order-preview">
            Order for P{String(setup.pnum).padStart(2, '0')}:{' '}
            {ORDERS[(setup.pnum - 1) % 6].map((m, i) => (
              <span key={m} className={`pill mode-${m}`}>{i + 1}. {MODES[m].short} · set {SET_IDS[(setup.pnum - 1 + i) % 3]}</span>
            ))}
          </div>
          <button className="btn btn-primary btn-block" onClick={start}>Start session</button>
        </section>
      </div>
    );
  }

  if (phase === 'intro') {
    return (
      <div className="page center">
        <section className="panel narrow">
          <p className="muted small">{session.participant} · part {cond + 1} of 3</p>
          <h2>{label(cond)}</h2>
          <p>You will type {sentences.length} short messages{session.practice ? ' after one practice message' : ''}. Type each one as you normally would on your phone. Fix anything you want to fix — the goal is for the final message to match what you meant.</p>
          <p className="muted small">Tip: tap a word you already typed to change or undo it. Press <b>send</b> when a message is finished.</p>
          <button className="btn btn-primary btn-block" onClick={beginCondition}>Begin</button>
        </section>
      </div>
    );
  }

  if (phase === 'trial') {
    const banner = (
      <div className="target">
        <div className="target-meta">{trial < 0 ? 'Practice' : `Message ${trial + 1} of ${sentences.length}`}</div>
        <div className="target-text">{target}</div>
      </div>
    );
    return (
      <div className="page center">
        <Phone composer={composer} mode={mode} title={label(cond)} subtitle="Type the message shown" messages={messages} onSend={onSend} banner={banner} showModeBadge={!setup.blind} />
      </div>
    );
  }

  if (phase === 'survey') {
    const done = SURVEY.every((q) => answers[q.id]);
    return (
      <div className="page center">
        <section className="panel narrow">
          <p className="muted small">{session.participant} · {label(cond)}</p>
          <h2>How was {label(cond)}?</h2>
          <p className="muted small">1 = strongly disagree, 7 = strongly agree</p>
          {SURVEY.map((q) => (
            <div key={q.id} className="likert">
              <div className="likert-q">{q.text}</div>
              <div className="likert-scale">
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <button key={n} className={answers[q.id] === n ? 'on' : ''} onClick={() => setAnswers((a) => ({ ...a, [q.id]: n }))}>{n}</button>
                ))}
              </div>
            </div>
          ))}
          <button className="btn btn-primary btn-block" disabled={!done} onClick={submitSurvey}>Continue</button>
        </section>
      </div>
    );
  }

  if (phase === 'final') {
    return (
      <div className="page center">
        <section className="panel narrow">
          <h2>Last question</h2>
          <p>Which keyboard would you choose to keep using?</p>
          <div className="choice">
            {session.order.map((m, i) => (
              <button key={m} className={final.preferred === m ? 'on' : ''} onClick={() => setFinal({ ...final, preferred: m })}>{label(i)}</button>
            ))}
          </div>
          <label className="field"><span>Anything else? (optional)</span>
            <textarea rows={3} value={final.comment} onChange={(e) => setFinal({ ...final, comment: e.target.value })} />
          </label>
          <button className="btn btn-primary btn-block" disabled={!final.preferred} onClick={submitFinal}>Finish</button>
        </section>
      </div>
    );
  }

  return (
    <div className="page center">
      <section className="panel narrow">
        <h2>Thank you!</h2>
        <p>Session {session.participant} saved ({session.trials.length} messages). Open the <b>Results</b> tab to see the summary or export CSV.</p>
        <p className="muted small">Order was: {session.order.map((m, i) => `${i + 1}. ${MODES[m].label}`).join(' · ')}</p>
        <button className="btn btn-block" onClick={() => { setSetup({ ...setup, pnum: setup.pnum + 1 }); setSession(null); setPhase('setup'); }}>Next participant</button>
      </section>
    </div>
  );
}
