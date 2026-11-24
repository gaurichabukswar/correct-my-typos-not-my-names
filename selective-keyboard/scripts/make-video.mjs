// Records a ~40 s walkthrough of the REAL app as an MP4 (1920x1080, H.264) for the presentation.
//   node scripts/make-video.mjs [output.mp4]
// Needs Chrome and ffmpeg. Frames come from Chrome's screencast; ffmpeg assembles a constant-30fps video.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';

const OUT = path.resolve(process.argv[2] || '../presentation/walkthrough.mp4');
const CHROME = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => fs.existsSync(p));
const FFMPEG = ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg'].find((p) => fs.existsSync(p)) || 'ffmpeg';

const server = await createServer({ logLevel: 'error', server: { port: 5197, host: '127.0.0.1' } });
await server.listen();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--hide-scrollbars'] });
const page = await browser.newPage();
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1.5 });
await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle0' });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('sak.tab', 'demo'); localStorage.setItem('sak.llm', 'off'); });
await page.reload({ waitUntil: 'networkidle0' });
await page.waitForFunction(() => window.__SAK__);

// ---------- presentation overlays (captions, click ripple, title cards) ----------
await page.addStyleTag({ content: `
  #vcap { position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 9999; background: rgba(17,17,17,.88);
    color: #fff; font: 600 22px Inter, -apple-system, Helvetica, sans-serif; padding: 14px 26px; border-radius: 14px; max-width: 1300px;
    text-align: center; transition: opacity .25s; letter-spacing: .2px; }
  #vcap .n { display: inline-block; background: #1BAF7A; color: #fff; border-radius: 50%; width: 34px; height: 34px; line-height: 34px; margin-right: 12px; font-size: 20px; }
  #vcap .sub { display: block; font-weight: 400; font-size: 16px; opacity: .85; margin-top: 4px; }
  .vripple { position: fixed; z-index: 10000; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; border: 4px solid #1BAF7A;
    background: rgba(27,175,122,.18); pointer-events: none; animation: vr .6s ease-out forwards; }
  @keyframes vr { from { transform: scale(.4); opacity: 1; } to { transform: scale(1.5); opacity: 0; } }
  #vcard { position: fixed; inset: 0; z-index: 10001; background: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center;
    font-family: Inter, -apple-system, Helvetica, sans-serif; color: #111; text-align: center; transition: opacity .4s; }
  #vcard h1 { font-size: 44px; margin: 0 0 14px; } #vcard p { font-size: 22px; color: #555; margin: 6px 0; }
  #vcard .bar { width: 70px; height: 6px; background: #1BAF7A; border-radius: 3px; margin-bottom: 26px; }
  #vcard .big { font-size: 34px; font-weight: 700; color: #111; } #vcard .big b { color: #1BAF7A; } #vcard .big s { color: #EB6834; text-decoration: none; }
`});
await page.evaluate(() => {
  const c = document.createElement('div'); c.id = 'vcap'; c.style.opacity = '0'; document.body.appendChild(c);
});
const caption = (n, text, sub = '') => page.evaluate((n, text, sub) => {
  const c = document.getElementById('vcap');
  c.innerHTML = (n ? `<span class="n">${n}</span>` : '') + text + (sub ? `<span class="sub">${sub}</span>` : '');
  c.style.opacity = '1';
}, n, text, sub);
const card = (html) => page.evaluate((html) => {
  let el = document.getElementById('vcard');
  if (!el) { el = document.createElement('div'); el.id = 'vcard'; document.body.appendChild(el); }
  el.innerHTML = html; el.style.opacity = '1'; el.style.display = 'flex';
}, html);
const hideCard = () => page.evaluate(() => { const el = document.getElementById('vcard'); el.style.opacity = '0'; setTimeout(() => (el.style.display = 'none'), 400); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function clickEl(handle) {
  const box = await handle.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.evaluate((x, y) => { const r = document.createElement('div'); r.className = 'vripple'; r.style.left = `${x}px`; r.style.top = `${y}px`; document.body.appendChild(r); setTimeout(() => r.remove(), 700); }, x, y);
  await page.mouse.click(x, y);
}
const byText = async (sel, text) => {
  for (const h of await page.$$(sel)) if ((await h.evaluate((e) => e.innerText.trim())).includes(text)) return h;
  throw new Error(`no ${sel} with "${text}"`);
};
const type = async (text, delay = 55) => { await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.type(text, { delay }); };

// ---------- record ----------
const frames = [];
const cdp = await page.createCDPSession();
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  frames.push({ data, t: metadata.timestamp });
  try { await cdp.send('Page.screencastFrameAck', { sessionId }); } catch { /* closing */ }
});

await card(`<div class="bar"></div><h1>Correct My Typos, Not My Names</h1><p>Selective autocorrection for names and code-mixed text</p><p style="font-size:20px;color:#888;margin-top:18px">Live walkthrough of the prototype</p>`);
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
const start = Date.now();
await wait(3800);
await hideCard();
await wait(400);

// 1 — Standard
await clickEl(await byText('.seg button', 'Standard'));
await caption(1, 'Standard autocorrect', 'one global switch: rewrites names and Hinglish words');
await wait(600);
await type('hey Rohan kal ka plan kya hai yaar, I am so tierd ');
await wait(2600);
await page.keyboard.press('Enter'); // keep Standard's result on screen as a sent bubble
await wait(900);

// 2 — Selective, same message
await clickEl(await byText('.seg button', 'Selective'));
await caption(2, 'Selective autocorrect: same message', 'above: Standard’s result · below: name and Hinglish kept, only the typo fixed');
await wait(500);
await type('hey Rohan kal ka plan kya hai yaar, I am so tierd ');
await wait(3800);

// 3 — uncertain word -> suggestion
await caption(3, 'Not sure? It only suggests', 'amber underline · one tap fixes it');
await type('so prowd of Tanmay ');
await wait(900);
await clickEl(await page.$('.compose-box .tok-suggested'));
await wait(1800);
await clickEl(await byText('.suggest .sugg', 'proud'));
await wait(1900);

// 4 — Keep teaches the keyboard
await page.keyboard.press('Enter');
await caption(4, '“Keep” teaches the keyboard your words');
await wait(500);
await type('call vedant ');
await wait(700);
await clickEl(await page.$('.compose-box .tok-suggested'));
await wait(1000);
await clickEl(await byText('.suggest .sugg', 'Keep'));
await wait(700);
await caption(4, '“Keep” teaches the keyboard your words', 'next time it is protected automatically (see “Learned words”)');
await type('and vedant again ');
await wait(2400);

// 5 — side-by-side comparison
await caption(5, 'Side-by-side comparison', 'Off · Standard · Selective, scored automatically');
await clickEl(await byText('.tabs button', 'Compare'));
await wait(2700);
await clickEl(await byText('.presets button', 'Example 3'));
await wait(2700);

// end card
await page.evaluate(() => (document.getElementById('vcap').style.opacity = '0'));
await card(`<div class="bar"></div><p class="big">Words wrongly changed: <s>4,613</s> → <b>57</b></p><p>Standard autocorrect vs ours · 787 real held-out sentences</p><p style="margin-top:18px">Names kept <b style="color:#1BAF7A">97.5%</b> · typos fixed <b style="color:#2B6FD6">83.5%</b></p>`);
await wait(4400);
await cdp.send('Page.stopScreencast');
const total = (Date.now() - start) / 1000;
await browser.close();
await server.close();

// ---------- assemble constant-frame-rate MP4 ----------
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sakvid-'));
const lines = [];
frames.forEach((f, i) => {
  const name = `f${String(i).padStart(5, '0')}.jpg`;
  fs.writeFileSync(path.join(dir, name), Buffer.from(f.data, 'base64'));
  const dur = i < frames.length - 1 ? frames[i + 1].t - f.t : 0.5;
  lines.push(`file '${name}'`, `duration ${Math.max(0.001, dur).toFixed(4)}`);
});
lines.push(`file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'`);
fs.writeFileSync(path.join(dir, 'list.txt'), lines.join('\n'));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
  '-vf', 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=white,fps=30,scale=in_range=pc:out_range=tv,format=yuv420p',
  '-color_range', 'tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart', OUT]);
fs.rmSync(dir, { recursive: true, force: true });
console.log(`Saved ${OUT} · ${frames.length} frames · ~${total.toFixed(1)} s`);
