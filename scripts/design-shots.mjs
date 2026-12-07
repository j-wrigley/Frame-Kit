#!/usr/bin/env node
// Full-size screenshots of docs pages in a chosen design, theme and density,
// for reviewing designs side by side.
//
//   node scripts/design-shots.mjs <out-dir> <page,page> [design] [theme] [density]
//   e.g. node scripts/design-shots.mjs shots buttons,inputs studio dark comfortable
//
// Needs the docs app running (npm run dev) and Google Chrome. Talks to Chrome
// over the DevTools protocol directly, so it needs no packages. Set
// SHOT_PORT to run several at once, SHOT_URL to point at another server.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [out, pagesArg, design = 'studio', theme = 'light', density = 'compact'] = process.argv.slice(2);
if (!out || !pagesArg) {
  console.error('usage: design-shots.mjs <out-dir> <page,page> [design] [theme] [density]');
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const base = process.env.SHOT_URL || 'http://localhost:5180';
const port = Number(process.env.SHOT_PORT || 9351);
const profile = mkdtempSync(join(tmpdir(), 'fk-shot-'));
const chrome = spawn(
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--window-size=1440,900', '--hide-scrollbars', '--force-device-scale-factor=2', 'about:blank'],
  { stdio: 'ignore' }
);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 150 && !target; i++) {
  await wait(200);
  try {
    target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
const send = (method, params = {}) =>
  new Promise((r) => {
    const i = ++id;
    pending.set(i, r);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const evaluate = async (expression) =>
  (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;

await send('Page.enable');
await send('Page.navigate', { url: `${base}/` });
await wait(1500);
await evaluate(
  `localStorage.setItem('fk-theme','${theme}'); localStorage.setItem('fk-design','${design}'); localStorage.setItem('fk-density','${density}')`
);
for (const page of pagesArg.split(',')) {
  // A fresh document per page (a unique query forces a full load).
  await send('Page.navigate', { url: `${base}/?shot=${page}-${Date.now()}#/${page}` });
  for (let i = 0; i < 60; i++) {
    await wait(250);
    if ((await evaluate(`(document.querySelector('main')?.innerText || '').length`)) > 200) break;
  }
  await evaluate('document.fonts.ready');
  await wait(600);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(out, `${design}-${theme}-${density}-${page}.png`), Buffer.from(shot.result.data, 'base64'));
}
ws.close();
const exited = new Promise((r) => chrome.once('exit', r));
chrome.kill();
await exited;
try {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
} catch {}
console.log(`${pagesArg.split(',').length} shots → ${out}`);
