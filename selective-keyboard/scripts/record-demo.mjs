// Records the short README demo video: the same sentence typed with Standard and then Selective
// autocorrect. Needs Google Chrome and ffmpeg.
//
//   node scripts/record-demo.mjs          → ../screenshots/demo.webm, then:
//   ffmpeg -i demo.webm -vf "tpad=stop_mode=clone:stop_duration=2.5" -r 30 -pix_fmt yuv420p demo.mp4
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, '../screenshots/demo.webm');
const CHROME = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].find((p) => fs.existsSync(p));
if (!CHROME) throw new Error('Chrome not found — set CHROME_PATH');

const SENTENCE = 'hey Rohan kal ka plan kya hai yaar, I am so tierd';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const server = await createServer({ root, logLevel: 'error', server: { port: 5198, strictPort: false, host: '127.0.0.1' } });
await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1400, height: 950 } });
const page = await browser.newPage();
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle0' });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('sak.tab', 'demo'); localStorage.setItem('sak.llm', 'off'); });
await page.reload({ waitUntil: 'networkidle0' });
await page.waitForFunction(() => window.__SAK__);
await page.evaluate(() => { window.__SAK__.setMode('standard'); window.__SAK__.clearChat(); window.__SAK__.clearLearned(); });
await wait(300);

const clickText = (sel, label) => page.$$eval(sel, (bs, l) => bs.find((b) => b.innerText.trim() === l).click(), label);
async function typeAndSend() {
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.type(SENTENCE, { delay: 35 });
  await wait(1200);
  await page.keyboard.press('Enter');
  await wait(900);
}

const recorder = await page.screencast({ path: out });
await wait(500);
await typeAndSend();                          // Standard: Rohan → Roman, hai → hair, yaar → year …
await clickText('.seg button', 'Selective');
await wait(800);
await typeAndSend();                          // Selective: names and Hinglish kept, tierd → tired
await wait(1500);
await recorder.stop();

await browser.close();
await server.close();
console.log(`Saved ${out}`);
