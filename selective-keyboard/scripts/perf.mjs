// Performance check: page load time and per-word decision latency in a real browser.
//   node scripts/perf.mjs   (starts its own dev server)
import fs from 'node:fs';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';

const CHROME = process.env.CHROME_PATH || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => fs.existsSync(p));
const server = await createServer({ logLevel: 'error', server: { port: 5198, host: '127.0.0.1' } });
await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
const page = await browser.newPage();
const t0 = Date.now();
await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle0' });
await page.waitForFunction(() => window.__SAK__);
const loadMs = Date.now() - t0;
await page.evaluate(() => window.__SAK__.setMode('selective'));
const words = 'kaal arraha haina bhai christms festivall subah hey Rohan kal ka plan kya hai yaar tierd definately'.split(' ');
const t1 = Date.now();
await page.evaluate(() => document.activeElement?.blur());
for (const w of words) await page.keyboard.type(`${w} `, { delay: 0 });
const typeMs = (Date.now() - t1) / words.length;
console.log(`page ready: ${loadMs} ms · avg time per typed word (incl. decision + re-render): ${typeMs.toFixed(1)} ms`);
await browser.close();
await server.close();
