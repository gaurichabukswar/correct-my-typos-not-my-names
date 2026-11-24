// GOMS / Keystroke-Level Model (KLM) analysis of task completion time.
//   node scripts/klm.mjs        (uses tests/benchmark/results-test.json from `npm run bench -- --split=test`)
//
// Operators (Card, Moran & Newell 1980; Kieras' recommended values):
//   K = 0.28 s  tap one key / button (average typist)
//   P = 1.10 s  point to a target on screen
//   M = 1.35 s  mental act (notice / decide)
// Typing a message      = characters × K
// Fixing one bad word   = M (notice) + P (reach word) + K (tap it) + P (reach fix) + K (tap fix) = 4.11 s
//   (applies to: undoing a wrong autocorrection, fixing a missed typo, accepting a suggestion,
//    or picking the right word after a wrong fix — all one-tap repairs in this keyboard)
import fs from 'node:fs';
import { createServer } from 'vite';

const K = 0.28, P = 1.1, M = 1.35;
const FIX = M + P + K + P + K;

const server = await createServer({ root: process.cwd(), logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
const { processSentence } = await server.ssrLoadModule('/src/engine/pipeline.js');

// --- 1. Worked example (the demo sentence)
const typed = 'hey Rohan kal ka plan kya hai yaar, I am so tierd';
const intended = 'hey Rohan kal ka plan kya hai yaar, I am so tired';
console.log(`GOAL: send "${intended}"  (${intended.length} characters)`);
console.log(`Typing = ${intended.length} × K(${K}) = ${(intended.length * K).toFixed(2)} s;  one repair = M+P+K+P+K = ${FIX.toFixed(2)} s\n`);
for (const mode of ['off', 'standard', 'selective']) {
  const out = processSentence(mode, typed).text;
  const ow = out.split(/\s+/), iw = intended.split(/\s+/);
  const bad = iw.filter((w, i) => w.toLowerCase() !== (ow[i] || '').toLowerCase()).length;
  const total = intended.length * K + bad * FIX;
  console.log(`${mode.padEnd(10)} → "${out}"\n           repairs ${bad} × ${FIX.toFixed(2)} = ${(bad * FIX).toFixed(2)} s · TOTAL ${total.toFixed(2)} s`);
}

// --- 2. Expected time per message over the held-out benchmark
const items = fs.readFileSync('tests/benchmark/test.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const chars = items.reduce((s, i) => s + i.intended.length, 0) / items.length;
const words = items.reduce((s, i) => s + i.tokens.length, 0) / items.length;
const R = JSON.parse(fs.readFileSync('tests/benchmark/results-test.json', 'utf8'));
console.log(`\nHeld-out test set: ${items.length} messages, avg ${chars.toFixed(1)} characters / ${words.toFixed(1)} words → typing ${(chars * K).toFixed(2)} s`);
console.log('System | repairs per message | repair time (s) | total time (s) | effective WPM');
for (const r of R.filter((x) => !x.name.startsWith(' '))) {
  const a = r.all;
  const fixed = Math.round((a.typos * a.typoFixed) / 100) || 0;
  const repairs = (a.wronglyChanged + (a.typos - fixed - a.typoWrongFix) + a.typoWrongFix) / a.sentences;
  const total = chars * K + repairs * FIX;
  console.log(`${r.name} | ${repairs.toFixed(2)} | ${(repairs * FIX).toFixed(2)} | ${total.toFixed(2)} | ${(words / (total / 60)).toFixed(1)}`);
}
await server.close();
