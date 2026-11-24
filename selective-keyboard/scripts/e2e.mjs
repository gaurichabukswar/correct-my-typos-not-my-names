// End-to-end test: types every sentence in tests/e2e/sentences.txt into the REAL app (headless Chrome),
// in each autocorrect mode, reads back the sent message, and scores it word by word against the intended text.
//
//   npm run e2e                 all modes, all sentences
//   npm run e2e -- --headed     watch it type
//   npm run e2e -- --learn      keep the selective keyboard's learning between sentences
//   npm run e2e -- --only=hinglish   one language group
//   npm run e2e -- --file=sentences-holdout.txt   another corpus
//
// Outputs: tests/e2e/report.md, tests/e2e/results.json, tests/e2e/failures.csv
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'tests/e2e');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const MODES = ['off', 'standard', 'selective'];

const CHROME = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].find((p) => fs.existsSync(p));
if (!CHROME) throw new Error('Chrome not found — set CHROME_PATH');

// ---------- corpus ----------
const corpusFile = args.file || 'sentences.txt';
const corpus = fs.readFileSync(path.join(outDir, corpusFile), 'utf8').split('\n')
  .map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((l, i) => {
    const m = l.match(/^(\w+)\s*\|\s*(.+?)\s*=>\s*(.+)$/);
    if (!m) throw new Error(`Bad line ${i + 1}: ${l}`);
    return { id: i + 1, lang: m[1], typed: m[2], intended: m[3] };
  })
  .filter((s) => !args.only || s.lang === args.only);

const words = (s) => s.split(/\s+/).filter(Boolean);
const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z']/g, '');
for (const s of corpus) {
  if (words(s.typed).length !== words(s.intended).length) throw new Error(`Word count mismatch in #${s.id}: ${s.typed}`);
}

// ---------- start the app ----------
const server = await createServer({ root, logLevel: 'error', server: { port: 5199, strictPort: false, host: '127.0.0.1' } });
await server.listen();
const url = server.resolvedUrls.local[0];
const { isEnglish } = await server.ssrLoadModule('/src/engine/dictionary.js');
const { lexiconLanguage } = await server.ssrLoadModule('/src/engine/language.js');

const browser = await puppeteer.launch({ executablePath: CHROME, headless: args.headed ? false : 'new', defaultViewport: { width: 1400, height: 950 } });
const page = await browser.newPage();
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/favicon|404/.test(m.text()) && pageErrors.push(m.text()));

await page.goto(url, { waitUntil: 'networkidle0' });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('sak.tab', 'demo'); localStorage.setItem('sak.llm', 'off'); });
await page.reload({ waitUntil: 'networkidle0' });
await page.waitForFunction(() => window.__SAK__);

async function typeSentence(text) {
  const before = await page.$$eval('.bubble.me', (b) => b.length);
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.type(text, { delay: 0 });
  await page.keyboard.press('Enter');
  await page.waitForFunction((n) => document.querySelectorAll('.bubble.me').length > n, { timeout: 10000 }, before);
  return page.$$eval('.bubble.me', (b) => b[b.length - 1].innerText);
}

// ---------- run ----------
const results = [];
const t0 = Date.now();
for (const mode of MODES) {
  await page.evaluate((m) => { window.__SAK__.setMode(m); window.__SAK__.clearLearned(); window.__SAK__.clearChat(); }, mode);
  process.stdout.write(`\n${mode.padEnd(10)}`);
  for (const s of corpus) {
    if (!args.learn) await page.evaluate(() => window.__SAK__.clearLearned());
    const output = await typeSentence(s.typed);
    const tw = words(s.typed);
    const iw = words(s.intended);
    const ow = words(output);
    const wordResults = iw.map((iWord, k) => {
      const t = norm(tw[k]);
      const i = norm(iWord);
      const o = norm(ow[k] ?? '');
      const isTypo = t !== i;
      let kind;
      if (isEnglish(i) || isEnglish(i.replace(/'s$/, ''))) kind = 'english';
      else if (/^[A-Z]/.test(iWord)) kind = 'name';
      else if (lexiconLanguage(i) === 'hi' || s.lang === 'hinglish') kind = 'hinglish';
      else if (lexiconLanguage(i) === 'es' || s.lang === 'spanglish') kind = 'spanish';
      else kind = 'other';
      let outcome;
      if (isTypo) outcome = o === i ? 'typo-fixed' : o === t ? 'typo-missed' : 'typo-wrong-fix';
      else outcome = o === i ? 'kept' : 'wrongly-changed';
      return { typed: tw[k], intended: iWord, output: ow[k] ?? '', kind, outcome };
    });
    const exact = ow.length === iw.length && wordResults.every((w) => w.outcome === 'kept' || w.outcome === 'typo-fixed');
    results.push({ mode, id: s.id, lang: s.lang, typed: s.typed, intended: s.intended, output, exact, wordCountOk: ow.length === iw.length, words: wordResults });
    process.stdout.write(exact ? '.' : 'x');
  }
}
console.log(`\n\nTyped ${corpus.length} sentences × ${MODES.length} modes in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

// ---------- smoke tests of the other tabs ----------
const smoke = [];
async function check(name, fn) {
  try { await fn(); smoke.push({ name, ok: true }); } catch (e) { smoke.push({ name, ok: false, error: e.message }); }
}
const clickTab = (label) => page.$$eval('.tabs button', (bs, l) => bs.find((b) => b.innerText === l).click(), label);
const clickButton = (label) => page.$$eval('button', (bs, l) => { const b = bs.find((x) => x.innerText.trim() === l); if (!b) throw new Error(`no button "${l}"`); b.click(); }, label);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await check('Compare tab renders 3 modes for every example', async () => {
  await clickTab('Compare'); await wait(200);
  const n = await page.$$eval('.presets button', (b) => b.length);
  for (let i = 0; i < n; i++) {
    await page.$$eval('.presets button', (bs, k) => bs[k].click(), i); await wait(100);
    const rows = await page.$$eval('.cmp-row', (r) => r.length);
    if (rows < 3) throw new Error(`example ${i + 1}: only ${rows} rows`);
  }
});
await check('Study: full session (1 sentence × 3 keyboards) saves data', async () => {
  await page.evaluate(() => localStorage.removeItem('sak.sessions'));
  await clickTab('Study'); await wait(200);
  const inputs = await page.$$('input[type=number]');
  await inputs[1].click({ clickCount: 3 }); await inputs[1].type('1');
  await page.$$eval('.check input', (c) => c[0].checked && c[0].click());
  await clickButton('Start session'); await wait(150);
  for (let c = 0; c < 3; c++) {
    await clickButton('Begin'); await wait(150);
    const target = await page.$eval('.target-text', (e) => e.innerText);
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.type(target); await page.keyboard.press('Enter'); await wait(300);
    await page.$$eval('.likert', (ls) => ls.forEach((l) => l.querySelectorAll('button')[4].click())); await wait(50);
    await clickButton('Continue'); await wait(150);
  }
  await page.$$eval('.choice button', (b) => b[2].click()); await clickButton('Finish'); await wait(150);
  const sessions = await page.evaluate(() => JSON.parse(localStorage.getItem('sak.sessions') || '[]'));
  if (sessions.length !== 1 || sessions[0].trials.length !== 3 || !sessions[0].complete) throw new Error(`saved ${JSON.stringify(sessions.map((s) => s.trials.length))}`);
});
await check('Results tab shows charts for the saved session', async () => {
  await clickTab('Results'); await wait(300);
  const charts = await page.$$eval('.chart', (c) => c.length);
  if (charts < 6) throw new Error(`only ${charts} charts`);
  await page.evaluate(() => localStorage.removeItem('sak.sessions'));
});
await check('Settings tab renders contacts and Claude status', async () => {
  await clickTab('Settings'); await wait(300);
  const txt = await page.$eval('.page', (e) => e.innerText);
  if (!/Contacts/.test(txt) || !/Claude/.test(txt)) throw new Error('missing sections');
});
await check('No JavaScript errors in the page', async () => {
  if (pageErrors.length) throw new Error(pageErrors.slice(0, 3).join(' | '));
});

await browser.close();
await server.close();

// ---------- scoring ----------
function summarize(mode, filter = () => true) {
  const rs = results.filter((r) => r.mode === mode && filter(r));
  const ws = rs.flatMap((r) => r.words);
  const typos = ws.filter((w) => w.outcome.startsWith('typo'));
  const intentionalOOV = ws.filter((w) => !w.outcome.startsWith('typo') && w.kind !== 'english');
  const dictWords = ws.filter((w) => !w.outcome.startsWith('typo') && w.kind === 'english');
  const pct = (a, b) => (b ? (100 * a) / b : NaN);
  return {
    sentences: rs.length,
    exact: pct(rs.filter((r) => r.exact).length, rs.length),
    typos: typos.length,
    typoFixed: pct(typos.filter((w) => w.outcome === 'typo-fixed').length, typos.length),
    typoWrongFix: typos.filter((w) => w.outcome === 'typo-wrong-fix').length,
    intentional: intentionalOOV.length,
    intentionalKept: pct(intentionalOOV.filter((w) => w.outcome === 'kept').length, intentionalOOV.length),
    wronglyChanged: intentionalOOV.filter((w) => w.outcome === 'wrongly-changed').length + dictWords.filter((w) => w.outcome === 'wrongly-changed').length,
    byKind: Object.fromEntries(['name', 'hinglish', 'spanish', 'other'].map((k) => {
      const kw = intentionalOOV.filter((w) => w.kind === k);
      return [k, { n: kw.length, kept: pct(kw.filter((w) => w.outcome === 'kept').length, kw.length) }];
    })),
  };
}
const f1 = (x) => (Number.isFinite(x) ? `${x.toFixed(1)}%` : '–');
const summary = Object.fromEntries(MODES.map((m) => [m, summarize(m)]));
const LABEL = { off: 'Off', standard: 'Standard', selective: 'Selective' };

let md = `# End-to-end test report\n\nGenerated ${new Date().toLocaleString()} · ${corpus.length} sentences × ${MODES.length} modes, typed into the real app in headless Chrome.\n`;
md += `Learning between sentences: ${args.learn ? 'ON' : 'OFF (reset before every sentence)'} · Claude stage: OFF\n\n`;
md += `## Overall\n\n| Measure | ${MODES.map((m) => LABEL[m]).join(' | ')} |\n|---|${MODES.map(() => '---').join('|')}|\n`;
const row = (label, fn) => `| ${label} | ${MODES.map((m) => fn(summary[m])).join(' | ')} |\n`;
md += row('Sentences fully correct', (s) => f1(s.exact));
md += row(`Typos fixed (of ${summary.off.typos})`, (s) => f1(s.typoFixed));
md += row('Typos "fixed" to the wrong word', (s) => s.typoWrongFix);
md += row(`Intentional non-dictionary words kept (of ${summary.off.intentional})`, (s) => f1(s.intentionalKept));
md += row('Words wrongly changed (total)', (s) => s.wronglyChanged);
for (const k of ['name', 'hinglish', 'spanish', 'other']) md += row(`· ${k} words kept (n=${summary.off.byKind[k].n})`, (s) => f1(s.byKind[k].kept));
md += `\n## By language group\n\n| Group | Mode | Sentences fully correct | Typos fixed | Intentional kept | Wrongly changed |\n|---|---|---|---|---|---|\n`;
for (const lang of [...new Set(corpus.map((s) => s.lang))]) {
  for (const m of MODES) {
    const s = summarize(m, (r) => r.lang === lang);
    md += `| ${lang} | ${LABEL[m]} | ${f1(s.exact)} | ${f1(s.typoFixed)} | ${f1(s.intentionalKept)} | ${s.wronglyChanged} |\n`;
  }
}
md += `\n## Smoke tests of the rest of the app\n\n${smoke.map((s) => `- ${s.ok ? '✅' : '❌'} ${s.name}${s.ok ? '' : ` — ${s.error}`}`).join('\n')}\n`;
const selFails = results.filter((r) => r.mode === 'selective' && !r.exact);
md += `\n## Selective-mode failures (${selFails.length})\n\n| # | Group | Typed | Got | Wanted | Problem words |\n|---|---|---|---|---|---|\n`;
for (const r of selFails) {
  const bad = r.words.filter((w) => !['kept', 'typo-fixed'].includes(w.outcome)).map((w) => `${w.typed}→${w.output} (${w.outcome}, ${w.kind})`).join('; ');
  md += `| ${r.id} | ${r.lang} | ${r.typed} | ${r.output} | ${r.intended} | ${bad} |\n`;
}

fs.writeFileSync(path.join(outDir, 'report.md'), md);
fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify({ generated: new Date().toISOString(), args, summary, smoke, results }, null, 2));
const csv = ['mode,id,lang,typed,intended,output,word_typed,word_output,word_wanted,outcome,kind'];
for (const r of results) for (const w of r.words) if (!['kept', 'typo-fixed'].includes(w.outcome)) {
  csv.push([r.mode, r.id, r.lang, r.typed, r.intended, r.output, w.typed, w.output, w.intended, w.outcome, w.kind].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
}
fs.writeFileSync(path.join(outDir, 'failures.csv'), csv.join('\n'));

console.log('\n' + md.split('## By language group')[0]);
console.log(smoke.map((s) => `${s.ok ? 'PASS' : 'FAIL'}  ${s.name}${s.ok ? '' : ' — ' + s.error}`).join('\n'));
console.log(`\nFull report: tests/e2e/report.md (${selFails.length} selective failures listed)`);
process.exit(smoke.every((s) => s.ok) ? 0 : 1);
