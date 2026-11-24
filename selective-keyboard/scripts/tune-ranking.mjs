// Tunes the correction-ranking parameters on the TRAINING split (grid search):
//   lambda — weight of edit distance vs. word frequency
//   omit   — cost of a dropped letter
//   mu     — weight of the context (word-pair) fit
// Objective: top-1 candidate == intended word, for every injected typo, using its real neighbours.
//   node scripts/tune-ranking.mjs
import fs from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ root: process.cwd(), logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
const { corrections, setRanking, rankInContext } = await server.ssrLoadModule('/src/engine/dictionary.js');
const load = (s) => fs.readFileSync(`tests/benchmark/${s}.jsonl`, 'utf8').trim().split('\n').map(JSON.parse);
const clean = (w) => (w || '').toLowerCase().replace(/[^a-z']/g, '');
const pairs = (items) => items.flatMap((it) => it.tokens.map((t, k) => (t.typed !== t.intended
  ? { typed: t.typed.replace(/[^A-Za-z']/g, ''), want: clean(t.intended), prev: clean(it.tokens[k - 1]?.typed), next: clean(it.tokens[k + 1]?.typed) }
  : null)).filter(Boolean));
const train = pairs(load('train'));
const dev = pairs(load('dev'));
const top1 = (ps) => ps.filter((p) => rankInContext(corrections(p.typed, 5), p.prev, p.next)[0]?.word === p.want).length / ps.length;

const grid = [];
for (const lambda of [3, 4, 5])
  for (const omit of [0.6, 0.8, 1.0])
    for (const mu of [0, 0.3, 0.6, 1.0]) {
      setRanking({ lambda, omit, mu });
      const a = top1(train);
      grid.push({ lambda, omit, mu, a });
      console.log(`lambda ${lambda} omit ${omit} mu ${mu}: train top-1 ${(a * 100).toFixed(1)}%`);
    }
grid.sort((x, y) => y.a - x.a);
const best = grid[0];
setRanking(best);
const devAcc = top1(dev);
console.log(`\nbest ${JSON.stringify({ lambda: best.lambda, omit: best.omit, mu: best.mu })} · train ${(best.a * 100).toFixed(1)}% · dev ${(devAcc * 100).toFixed(1)}%`);
fs.writeFileSync('src/data/gen/ranking.json', JSON.stringify({ lambda: best.lambda, omit: best.omit, mu: best.mu, trainTop1: +best.a.toFixed(4), devTop1: +devAcc.toFixed(4) }, null, 2));
await server.close();
