const VERDICT = {
  correct: { text: 'Corrected', cls: 'v-correct' },
  protect: { text: 'Protected', cls: 'v-protect' },
  keep: { text: 'Kept', cls: 'v-keep' },
  flag: { text: 'Flagged', cls: 'v-flag' },
  suggest: { text: 'Suggested', cls: 'v-suggest' },
};

export default function WhyPanel({ decision, compact = false }) {
  if (!decision) return null;
  const v = VERDICT[decision.action] || VERDICT.keep;
  const score = decision.score ?? 0;
  const pct = Math.max(0, Math.min(100, 50 + (score / 8) * 50));
  const maxW = Math.max(1, ...decision.signals.map((s) => Math.abs(s.weight)));
  return (
    <div className={`why ${compact ? 'why-compact' : ''}`}>
      <div className="why-head">
        <span className={`verdict ${v.cls}`}>{v.text}</span>
        <span className="why-word">
          <b>{decision.typed}</b>
          {decision.output !== decision.typed && <> → <b>{decision.output}</b></>}
          {decision.suggestion && <> · suggests <b>{decision.suggestion}</b></>}
        </span>
      </div>
      {decision.p !== undefined && decision.action !== 'keep' && decision.thresholds && (
        <div className="meter" aria-label={`probability of a typo ${Math.round(decision.p * 100)} percent`}>
          <div className="meter-labels"><span>intentional</span><span>P(typo) = {Math.round(decision.p * 100)}%</span><span>typo</span></div>
          <div className="meter-track meter-prob">
            <div className="meter-tick" style={{ left: `${decision.thresholds.suggest * 100}%` }} title="suggest threshold" />
            <div className="meter-tick" style={{ left: `${decision.thresholds.auto * 100}%` }} title="autocorrect threshold" />
            <div className="meter-dot" style={{ left: `${decision.p * 100}%` }} />
          </div>
          <div className="meter-legend small muted">keep · <span style={{ color: 'var(--suggest)' }}>suggest ≥ {Math.round(decision.thresholds.suggest * 100)}%</span> · autocorrect ≥ {Math.round(decision.thresholds.auto * 100)}%</div>
        </div>
      )}
      {decision.p === undefined && decision.score !== undefined && decision.action !== 'keep' && (
        <div className="meter" aria-label={`decision score ${score.toFixed(1)}`}>
          <div className="meter-labels"><span>protect</span><span>score {score.toFixed(1)}</span><span>correct</span></div>
          <div className="meter-track">
            <div className="meter-mid" />
            <div className="meter-dot" style={{ left: `${pct}%` }} />
          </div>
        </div>
      )}
      <ul className="signals">
        {decision.signals.map((s, i) => (
          <li key={i}>
            <div className="sig-top">
              <span className="sig-label">{s.label}</span>
              {s.weight !== 0 && (
                <span className={`sig-w ${s.weight > 0 ? 'pos' : 'neg'}`}>{s.weight > 0 ? '+' : ''}{s.weight.toFixed(1)}</span>
              )}
            </div>
            {s.detail && <div className="sig-detail">{s.detail}</div>}
            {s.weight !== 0 && (
              <div className="sig-bar">
                <div className={`sig-fill ${s.weight > 0 ? 'pos' : 'neg'}`} style={{ width: `${(Math.abs(s.weight) / maxW) * 50}%`, [s.weight > 0 ? 'left' : 'right']: '50%' }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
