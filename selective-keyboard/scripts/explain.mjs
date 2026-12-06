// Prints how the selective keyboard handles each word of a sentence (for explanations / viva).
//   node scripts/explain.mjs "your sentence here"
import { createServer } from 'vite';
const server = await createServer({ root: process.cwd(), logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
const { processSentence } = await server.ssrLoadModule('/src/engine/pipeline.js');
const text = process.argv[2] || 'hey Rohan kal ka plan kya hai yaar, I am so tierd';
const { parts, text: out } = processSentence('selective', text);
console.log(`TYPED : ${text}\nOUTPUT: ${out}\n`);
for (const p of parts.filter((x) => x.word)) {
  const d = p.decision;
  const top = (d.signals || []).filter((s) => s.weight).slice(0, 4).map((s) => `${s.label} (${s.weight > 0 ? '+' : ''}${s.weight.toFixed(1)})`).join('; ');
  console.log(`${p.typed.padEnd(7)} → ${d.action.padEnd(8)} ${d.p !== undefined && d.action !== 'keep' ? `P(typo)=${Math.round(d.p * 100)}%` : ''.padEnd(0)} ${d.category === 'dictionary' ? '[dictionary word]' : ''} ${top}${d.candidate && d.action !== 'keep' ? ` · best fix: ${d.candidate}` : ''}`);
}
await server.close();
