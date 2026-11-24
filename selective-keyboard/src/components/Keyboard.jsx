import { useRef, useState } from 'react';

const LETTERS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const SYMBOLS = ['1234567890', `-/:;()$&@"`, `.,?!'`];

export default function Keyboard({ onKey, onSend, shift, capsLock, sendLabel = 'send' }) {
  const [layer, setLayer] = useState('abc');
  const repeat = useRef(null);
  const lastShift = useRef(0);

  const down = (fn) => (e) => {
    e.preventDefault();
    fn();
  };

  const startBackspace = (e) => {
    e.preventDefault();
    onKey('backspace');
    let delay = 380;
    const tick = () => {
      onKey('backspace');
      delay = Math.max(60, delay * 0.8);
      repeat.current = setTimeout(tick, delay);
    };
    repeat.current = setTimeout(tick, delay);
  };
  const stopBackspace = () => clearTimeout(repeat.current);

  const shiftTap = () => {
    const now = Date.now();
    if (now - lastShift.current < 300) onKey('capslock');
    else onKey('shift');
    lastShift.current = now;
  };

  const rows = layer === 'abc' ? LETTERS : SYMBOLS;
  const label = (k) => (layer === 'abc' && shift ? k.toUpperCase() : k);

  return (
    <div className="kb" onContextMenu={(e) => e.preventDefault()}>
      <div className="kb-row">
        {[...rows[0]].map((k) => (
          <button key={k} className="key" onPointerDown={down(() => onKey(label(k)))}>{label(k)}</button>
        ))}
      </div>
      <div className="kb-row kb-row-2">
        {[...rows[1]].map((k) => (
          <button key={k} className="key" onPointerDown={down(() => onKey(label(k)))}>{label(k)}</button>
        ))}
      </div>
      <div className="kb-row">
        {layer === 'abc' ? (
          <button className={`key key-mod ${shift ? 'on' : ''} ${capsLock ? 'lock' : ''}`} onPointerDown={down(shiftTap)} aria-label="shift">
            {capsLock ? '⇪' : '⇧'}
          </button>
        ) : (
          <span className="key-spacer" />
        )}
        {[...rows[2]].map((k) => (
          <button key={k} className="key" onPointerDown={down(() => onKey(label(k)))}>{label(k)}</button>
        ))}
        <button className="key key-mod" onPointerDown={startBackspace} onPointerUp={stopBackspace} onPointerLeave={stopBackspace} aria-label="backspace">⌫</button>
      </div>
      <div className="kb-row">
        <button className="key key-mod key-wide" onPointerDown={down(() => setLayer(layer === 'abc' ? '123' : 'abc'))}>{layer === 'abc' ? '123' : 'ABC'}</button>
        <button className="key key-mod" onPointerDown={down(() => onKey(','))}>,</button>
        <button className="key key-space" onPointerDown={down(() => onKey('space'))}>space</button>
        <button className="key key-mod" onPointerDown={down(() => onKey('.'))}>.</button>
        <button className="key key-send key-wide" onPointerDown={down(onSend)}>{sendLabel}</button>
      </div>
    </div>
  );
}
