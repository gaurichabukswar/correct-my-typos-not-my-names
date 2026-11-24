import { MODES } from '../engine/autocorrect.js';

export default function ModeSwitch({ mode, setMode }) {
  return (
    <div className="seg" role="tablist" aria-label="Autocorrect mode">
      {Object.values(MODES).map((m) => (
        <button key={m.id} role="tab" aria-selected={mode === m.id} className={mode === m.id ? 'on' : ''} onClick={() => setMode(m.id)}>
          {m.short}
        </button>
      ))}
    </div>
  );
}
