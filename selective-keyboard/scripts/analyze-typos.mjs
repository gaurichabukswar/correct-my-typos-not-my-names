// Diagnostic: why are typos on the dev split missed or mis-fixed?  node scripts/analyze-typos.mjs
import { createServer } from 'vite';
import fs from 'node:fs';
const server = await createServer({ root: process.cwd(), logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
const { processSentence } = await server.ssrLoadModule('/src/engine/pipeline.js');
const { corrections } = await server.ssrLoadModule('/src/engine/dictionary.js');
const items = fs.readFileSync('tests/benchmark/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);
const stats = { fixed:0, wrongFix:0, missedNoCandRight:0, missedButCandRight:0 }; const ex = {wrongFix:[], missedButCandRight:[], missedNoCandRight:[]};
for (const it of items) {
  const { parts } = processSentence('selective', it.typed);
  const ws = parts.filter(p=>p.word);
  // align by tokens (punct split may differ) — use typed words only
  for (const t of it.tokens) if (t.typed !== t.intended) {
    const w = t.typed.replace(/[^A-Za-z']/g,''); const want = t.intended.replace(/[^A-Za-z']/g,'').toLowerCase();
    const p = ws.find(x=>x.typed===w); if (!p) continue;
    const out = p.output.toLowerCase(); const top = corrections(w,3).map(c=>c.word);
    if (out===want) stats.fixed++;
    else if (out!==w.toLowerCase()) { stats.wrongFix++; ex.wrongFix.push(`${w}→${out} (want ${want}; cands ${top.join('/')})`); }
    else if (top[0]===want) { stats.missedButCandRight++; ex.missedButCandRight.push(`${w} want ${want} p=${p.decision.p?.toFixed(2)} [${p.decision.signals.slice(0,4).map(s=>s.id+':'+s.weight.toFixed(1)).join(' ')}]`); }
    else { stats.missedNoCandRight++; ex.missedNoCandRight.push(`${w} want ${want} cands ${top.join('/')}`); }
  }
}
console.log(stats);
for (const k of Object.keys(ex)) console.log('\n'+k+'\n  '+ex[k].slice(0,25).join('\n  '));
await server.close();
