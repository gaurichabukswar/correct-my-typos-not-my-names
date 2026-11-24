import { useMemo, useState } from 'react';
import { loadSessions, deleteSessions, replaceSessions } from '../store.js';
import { METRIC_INFO } from '../metrics.js';
import { MODES } from '../engine/autocorrect.js';
import { SURVEY } from '../data/sentences.js';

const CONDS = ['off', 'standard', 'selective'];
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const sd = (a) => {
  if (a.length < 2) return NaN;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
};

// Participant-level means first, then mean/SD across participants (standard for within-subjects).
function summarize(sessions, getter) {
  const out = {};
  for (const c of CONDS) {
    const perP = sessions
      .map((s) => s.trials.filter((t) => t.condition === c).map(getter))
      .filter((a) => a.length)
      .map(mean);
    out[c] = { mean: mean(perP), sd: sd(perP), n: perP.length };
  }
  return out;
}

function BarChart({ title, data, fmt, better }) {
  const max = Math.max(...CONDS.map((c) => (Number.isFinite(data[c].mean) ? data[c].mean + (data[c].sd || 0) : 0)), 1e-9);
  const H = 120;
  return (
    <figure className="chart">
      <figcaption>{title} <span className="muted small">({better === 'low' ? 'lower is better' : 'higher is better'})</span></figcaption>
      <svg viewBox="0 0 240 160" role="img" aria-label={title}>
        <line x1="10" x2="230" y1={H + 10} y2={H + 10} className="axis" />
        {CONDS.map((c, i) => {
          const v = data[c].mean;
          if (!Number.isFinite(v)) return null;
          const h = (v / max) * H;
          const x = 22 + i * 72;
          const errTop = Number.isFinite(data[c].sd) ? ((v + data[c].sd) / max) * H : null;
          const errBot = Number.isFinite(data[c].sd) ? (Math.max(0, v - data[c].sd) / max) * H : null;
          return (
            <g key={c} className="bar-g">
              <title>{`${MODES[c].label}: ${fmt(v)}${Number.isFinite(data[c].sd) ? ` ± ${fmt(data[c].sd)}` : ''} (n=${data[c].n})`}</title>
              <rect x={x - 6} y={0} width={60} height={H + 30} fill="transparent" />
              <path d={`M${x},${H + 10} V${H + 10 - h + Math.min(4, h)} q0,-${Math.min(4, h)} 4,-${Math.min(4, h)} h40 q4,0 4,${Math.min(4, h)} V${H + 10} Z`} className={`bar bar-${c}`} style={{ opacity: h > 0 ? 1 : 0 }} />
              {errTop !== null && <line x1={x + 24} x2={x + 24} y1={H + 10 - errTop} y2={H + 10 - errBot} className="err" />}
              <text x={x + 24} y={H + 10 - Math.max(h, errTop || 0) - 5} textAnchor="middle" className="val">{fmt(v)}</text>
              <text x={x + 24} y={H + 26} textAnchor="middle" className="lbl">{MODES[c].short}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function toCSV(rows) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v) => {
    const s = v === undefined || v === null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}
function download(name, text, type = 'text/csv') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export default function Results() {
  const [sessions, setSessions] = useState(loadSessions);
  const [showTable, setShowTable] = useState(false);
  const withData = sessions.filter((s) => s.trials.length);

  const effort = (t) => t.backspaces + t.undos + t.manualFixes;
  const charts = useMemo(() => [
    { key: 'wrongAutoCorrections', ...METRIC_INFO.wrongAutoCorrections, data: summarize(withData, (t) => t.wrongAutoCorrections) },
    { key: 'wordErrors', ...METRIC_INFO.wordErrors, data: summarize(withData, (t) => t.wordErrors) },
    { key: 'effort', label: 'Correction effort (backspaces + undos + fixes)', fmt: (v) => v.toFixed(1), better: 'low', data: summarize(withData, effort) },
    { key: 'timeMs', ...METRIC_INFO.timeMs, data: summarize(withData, (t) => t.timeMs) },
    { key: 'wpm', ...METRIC_INFO.wpm, data: summarize(withData, (t) => t.wpm) },
    { key: 'cer', ...METRIC_INFO.cer, data: summarize(withData, (t) => t.cer) },
  ], [withData]);

  const surveyData = useMemo(() => {
    const out = {};
    for (const q of SURVEY) {
      out[q.id] = {};
      for (const c of CONDS) {
        const vals = withData.map((s) => s.surveys?.[c]?.[q.id]).filter(Boolean);
        out[q.id][c] = { mean: mean(vals), sd: sd(vals), n: vals.length };
      }
    }
    return out;
  }, [withData]);

  const prefs = CONDS.map((c) => ({ c, n: withData.filter((s) => s.final?.preferred === c).length }));

  const trialRows = withData.flatMap((s) => s.trials);
  const surveyRows = withData.flatMap((s) => CONDS.filter((c) => s.surveys?.[c]).map((c) => ({ participant: s.participant, condition: c, order: s.order.indexOf(c) + 1, ...s.surveys[c], preferred: s.final?.preferred || '', comment: s.final?.comment || '' })));

  const importJSON = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    f.text().then((txt) => {
      try {
        const incoming = JSON.parse(txt);
        const merged = [...sessions.filter((s) => !incoming.some((x) => x.id === s.id)), ...incoming];
        replaceSessions(merged);
        setSessions(merged);
      } catch {
        alert('Could not read that file.');
      }
    });
  };

  return (
    <div className="page results">
      <section className="panel wide">
        <div className="row spread">
          <div>
            <h2>Study results</h2>
            <p className="muted">{withData.length} participant session(s), {trialRows.length} messages. Means are computed per participant first, then averaged; error bars show ±1 SD across participants.</p>
          </div>
          <div className="row gap wrap">
            <button className="btn" disabled={!trialRows.length} onClick={() => download('trials.csv', toCSV(trialRows))}>Trials CSV</button>
            <button className="btn" disabled={!surveyRows.length} onClick={() => download('questionnaire.csv', toCSV(surveyRows))}>Questionnaire CSV</button>
            <button className="btn" disabled={!sessions.length} onClick={() => download('sessions.json', JSON.stringify(sessions, null, 2), 'application/json')}>Backup JSON</button>
            <label className="btn">Import JSON<input type="file" accept="application/json" hidden onChange={importJSON} /></label>
            <button className="btn btn-danger" disabled={!sessions.length} onClick={() => { if (confirm('Delete all study data on this device?')) { deleteSessions(); setSessions([]); } }}>Delete all</button>
          </div>
        </div>
        <div className="legend-row">
          {CONDS.map((c) => <span key={c} className="legend-item"><i className={`sw bar-${c}`} />{MODES[c].label}</span>)}
        </div>
      </section>

      {!withData.length ? (
        <section className="panel wide"><p>No study data yet. Run a session from the <b>Study</b> tab — results appear here automatically.</p></section>
      ) : (
        <>
          <section className="panel wide">
            <h3>Performance</h3>
            <div className="charts">
              {charts.map((ch) => <BarChart key={ch.key} title={ch.label} data={ch.data} fmt={ch.fmt} better={ch.better} />)}
            </div>
          </section>
          <section className="panel wide">
            <h3>Questionnaire (1–7)</h3>
            <div className="charts">
              {SURVEY.map((q) => <BarChart key={q.id} title={q.text} data={surveyData[q.id]} fmt={(v) => v.toFixed(1)} better={q.reverse ? 'low' : 'high'} />)}
            </div>
            <h3>Preferred keyboard</h3>
            <div className="row gap wrap">
              {prefs.map((p) => <span key={p.c} className="legend-item"><i className={`sw bar-${p.c}`} />{MODES[p.c].label}: <b>{p.n}</b></span>)}
            </div>
          </section>
          <section className="panel wide">
            <div className="row spread">
              <h3>Per-condition summary</h3>
              <button className="btn btn-ghost small" onClick={() => setShowTable(!showTable)}>{showTable ? 'Hide' : 'Show'} all messages</button>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Measure</th>{CONDS.map((c) => <th key={c}>{MODES[c].short}</th>)}</tr></thead>
                <tbody>
                  {Object.entries(METRIC_INFO).map(([k, info]) => {
                    const d = summarize(withData, (t) => t[k]);
                    return (
                      <tr key={k}>
                        <td>{info.label}</td>
                        {CONDS.map((c) => <td key={c}>{Number.isFinite(d[c].mean) ? `${info.fmt(d[c].mean)}${Number.isFinite(d[c].sd) ? ` ± ${info.fmt(d[c].sd)}` : ''}` : '–'}</td>)}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {showTable && (
              <div className="table-wrap">
                <table className="small">
                  <thead><tr><th>P</th><th>Cond.</th><th>#</th><th>Target</th><th>Final</th><th>Time</th><th>⌫</th><th>Undo</th><th>Wrong AC</th><th>Word err</th></tr></thead>
                  <tbody>
                    {trialRows.map((t, i) => (
                      <tr key={i}>
                        <td>{t.participant}</td><td>{MODES[t.condition].short}</td><td>{t.trial}</td><td>{t.target}</td><td>{t.final}</td>
                        <td>{(t.timeMs / 1000).toFixed(1)}s</td><td>{t.backspaces}</td><td>{t.undos}</td><td>{t.wrongAutoCorrections}</td><td>{t.wordErrors}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
