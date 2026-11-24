import { useState } from 'react';
import Demo from './pages/Demo.jsx';
import Compare from './pages/Compare.jsx';
import Study from './pages/Study.jsx';
import Results from './pages/Results.jsx';
import Settings from './pages/Settings.jsx';
import { useLexicon } from './useLexicon.js';

const TABS = [
  ['demo', 'Keyboard'],
  ['compare', 'Compare'],
  ['study', 'Study'],
  ['results', 'Results'],
  ['settings', 'Settings'],
];

export default function App() {
  const [tab, setTab] = useState(() => {
    try { return localStorage.getItem('sak.tab') || 'demo'; } catch { return 'demo'; }
  });
  const lex = useLexicon();
  const go = (t) => {
    setTab(t);
    try { localStorage.setItem('sak.tab', t); } catch { /* ignore */ }
  };
  return (
    <div className="app">
      <nav className="topbar">
        <div className="brand">
          <span className="brand-mark">Aa</span>
          <span>
            <b>Correct My Typos, Not My Names</b>
            <span className="muted small brand-sub">Selective autocorrection prototype</span>
          </span>
        </div>
        <div className="tabs">
          {TABS.map(([id, label]) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => go(id)}>{label}</button>
          ))}
        </div>
      </nav>
      {tab === 'demo' && <Demo lex={lex} />}
      {tab === 'compare' && <Compare lex={lex} />}
      {tab === 'study' && <Study />}
      {tab === 'results' && <Results />}
      {tab === 'settings' && <Settings lex={lex} />}
    </div>
  );
}
