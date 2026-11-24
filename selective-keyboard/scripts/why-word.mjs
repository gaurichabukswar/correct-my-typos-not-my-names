// Diagnostic: explain the selective decision for words.  node scripts/why-word.mjs teh "prev words|next words" ...
import { createServer } from 'vite';
const server = await createServer({ root: process.cwd(), logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
const { selectiveDecide } = await server.ssrLoadModule('/src/engine/autocorrect.js');
const { lexiconStrength, isKnownName } = await server.ssrLoadModule('/src/engine/language.js');
for (const arg of process.argv.slice(2)) {
  const [w, prev = 'i think', next = ''] = arg.split('|');
  const d = selectiveDecide(w, { prevWords: prev.split(' ').filter(Boolean), nextWords: next.split(' ').filter(Boolean), sentenceStart: false });
  const lx = lexiconStrength(w);
  console.log(`${w.padEnd(12)} ${d.action.padEnd(8)} p=${(d.p ?? 0).toFixed(2)} cand=${d.candidate} hi=${lx.hi.toFixed(2)} es=${lx.es.toFixed(2)} name=${isKnownName(w)} | ${d.signals.slice(0, 5).map((s) => `${s.id}:${s.weight.toFixed(1)}`).join(' ')}`);
}
await server.close();
