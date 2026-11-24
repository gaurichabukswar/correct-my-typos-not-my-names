// Offline sanity evaluation: synthetic typos of common words vs. names / code-mixed words.
import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { selectiveDecide, standardDecide } = await server.ssrLoadModule('/src/engine/autocorrect.js');
const { englishWords, freqOf, keysAdjacent } = await server.ssrLoadModule('/src/engine/dictionary.js');
const { HINGLISH, SPANISH, NAMES } = await server.ssrLoadModule('/src/data/lexicons.js');
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const common = englishWords().filter((w) => w.length >= 4 && /^[a-z]+$/.test(w)).sort((a, b) => freqOf(b) - freqOf(a)).slice(0, 300);
const QW = 'qwertyuiopasdfghjklzxcvbnm';
function typo(w) {
  const i = 1 + Math.floor(rnd() * (w.length - 1)); const k = rnd();
  if (k < 0.4) { const nb = [...QW].filter((c) => c !== w[i] && keysAdjacent(c, w[i])); return w.slice(0, i) + nb[Math.floor(rnd() * nb.length)] + w.slice(i + 1); }
  if (k < 0.7 && i < w.length - 1) return w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2);
  return w.slice(0, i) + w.slice(i + 1);
}
const ctx = { prevWords: ['i', 'think', 'that'], sentenceStart: false, contacts: new Set(), personal: new Map() };
let tot = 0, selFixed = 0, stdFixed = 0, selTouched = 0; const misses = [];
for (const w of common) {
  const t = typo(w); if (t === w || freqOf(t)) continue; tot++;
  const s = selectiveDecide(t, ctx), d = standardDecide(t);
  if (s.output === w) selFixed++; if (d.output === w) stdFixed++;
  if (s.action === 'correct') selTouched++; else misses.push(`${t}(${w})`);
}
console.log(`Typos of common words: n=${tot}  standard fixed ${(100*stdFixed/tot).toFixed(1)}%  selective fixed ${(100*selFixed/tot).toFixed(1)}%  selective attempted ${(100*selTouched/tot).toFixed(1)}%`);
console.log('selective left alone:', misses.slice(0, 25).join(' '));
const intent = (set, name, cap) => {
  const ws = [...set].filter((w) => !freqOf(w) && w.length > 1); let sp = 0, dp = 0;
  for (const w0 of ws) { const w = cap ? w0[0].toUpperCase() + w0.slice(1) : w0; if (selectiveDecide(w, ctx).output === w) sp++; if (standardDecide(w).output === w) dp++; }
  console.log(`${name}: n=${ws.length}  preserved by standard ${(100*dp/ws.length).toFixed(1)}%  by selective ${(100*sp/ws.length).toFixed(1)}%`);
};
intent(HINGLISH, 'Hinglish words (no context)'); intent(SPANISH, 'Spanish words (no context)'); intent(NAMES, 'Names, capitalized mid-sentence', true);
// Held-out words that are NOT in any lexicon (tests generalisation of capitalization + char model + context)
const HELD_NAMES = 'Tanmay Vedant Kshitij Bhagyashree Gautam Harshal Pranjal Sayali Ruchita Anvay Devansh Mahika Prathamesh Shravani Yohan Itzel Mateus Yaretzi Xochitl Thiago Eunji Dmitri Anneliese Kofi Tendai'.split(' ');
const HELD_HI = 'jaayenge karunga bataunga dikhao khelenge padhai likhna sochna samjhaya milega bulao bhejna chhodo pakdo ruko soja uthke nikal gussa jhooth sachchi'.split(' ');
const HELD_ES = 'trabajando comiendo durmiendo llamame escribeme platicamos cocinando estudiando manejar llegamos pendejo chamaco abuelita tamales pozole'.split(' ');
const test = (ws, name, prev) => { let sp = 0, dp = 0; const fails = [];
  for (const w of ws) { const c = { ...ctx, prevWords: prev }; const so = selectiveDecide(w, c).output; if (so === w) sp++; else fails.push(`${w}→${so}`); if (standardDecide(w).output === w) dp++; }
  console.log(`HELD-OUT ${name}: n=${ws.length} preserved by standard ${(100*dp/ws.length).toFixed(0)}%  selective ${(100*sp/ws.length).toFixed(0)}%  ${fails.length ? 'fails: ' + fails.join(' ') : ''}`); };
test(HELD_NAMES, 'names (capitalized, mid-sentence)', ['i', 'met']);
test(HELD_NAMES.map((w) => w.toLowerCase()), 'names (lowercase!)', ['i', 'met']);
test(HELD_HI, 'Hinglish, no context', ['so']);
test(HELD_HI, 'Hinglish, code-mixed context', ['hum', 'kal']);
test(HELD_ES, 'Spanish, no context', ['so']);
test(HELD_ES, 'Spanish, code-mixed context', ['yo', 'estoy']);
await server.close();
