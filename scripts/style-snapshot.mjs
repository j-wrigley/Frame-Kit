#!/usr/bin/env node
// Captures the computed style of every Frame Kit element on every docs page,
// in both themes, so a refactor can prove the look did not change.
//
//   node scripts/style-snapshot.mjs out.json [--url http://localhost:5180] [--pages a,b] [--design studio] [--density compact]
//   node scripts/style-snapshot.mjs --diff before.json after.json [--only fk-button,fk-input]
//   --port 9339 picks the DevTools port, so several snapshots can run at once.
//
// Needs the docs app running (npm run dev) and Google Chrome installed. Talks
// to Chrome over the DevTools protocol directly, so it needs no packages.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};

if (args[0] === '--diff') {
  const only = flag('only', '') ? flag('only', '').split(',') : null;
  diff(JSON.parse(readFileSync(args[1], 'utf8')), JSON.parse(readFileSync(args[2], 'utf8')), only);
  process.exit(0);
}

const out = args[0];
if (!out || out.startsWith('--')) {
  console.error('usage: style-snapshot.mjs out.json [--url …] [--pages a,b] | --diff a.json b.json');
  process.exit(1);
}
const base = flag('url', 'http://localhost:5180');
const design = flag('design', '');
const density = flag('density', '');
const port = flag('port', '9339');
const nav = readFileSync(new URL('../apps/docs/src/nav.ts', import.meta.url), 'utf8');
const pages = flag('pages', '')
  ? flag('pages', '').split(',')
  : [...nav.matchAll(/id: '([a-z0-9-]+)'/g)].map((m) => m[1]);

const PROPS = [
  'display', 'position', 'box-sizing', 'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'gap', 'row-gap', 'column-gap',
  'grid-template-columns', 'grid-template-rows', 'flex-direction', 'align-items', 'justify-content',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
  'background-color', 'background-image', 'color', 'opacity',
  'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-transform',
  'text-decoration-line', 'box-shadow', 'outline-style', 'outline-width', 'outline-color', 'outline-offset',
  'transform', 'filter', 'backdrop-filter', 'cursor', 'transition-duration', 'transition-timing-function',
  'transition-property', 'fill', 'stroke', 'stroke-width', 'visibility', 'z-index',
];

// Runs in the page: one record per element that carries a Frame Kit class
// (or is inside one), keyed by its class path and position, so the same
// markup yields the same keys run to run.
const collect = `(() => {
  const props = ${JSON.stringify(PROPS)};
  const rows = {};
  const seen = new Map();
  for (const el of document.querySelectorAll('[class*="fk-"], [class*="fk-"] *')) {
    // An icon's second design drawing is hidden unless its design is on;
    // skip it so Frame snapshots compare like for like.
    if (el.closest('.fk-icon-studio') && getComputedStyle(el.closest('.fk-icon-studio')).display === 'none') continue;
    const cls = typeof el.className === 'string' ? el.className : el.getAttribute('class') || '';
    // Keyed per region, so docs chrome (the sidebar) can change without
    // renumbering every element on the page itself.
    const region = el.closest('main') ? 'main' : 'chrome';
    const id = region + ':' + el.tagName.toLowerCase() + '.' + cls.trim().split(/\\s+/).filter((c) => c.startsWith('fk-')).sort().join('.');
    const n = (seen.get(id) || 0) + 1;
    seen.set(id, n);
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const row = { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
    for (const p of props) row[p] = s.getPropertyValue(p);
    for (const pseudo of ['::before', '::after']) {
      const ps = getComputedStyle(el, pseudo);
      if (ps.content && ps.content !== 'none') for (const p of props) row[pseudo + p] = ps.getPropertyValue(p);
    }
    rows[id + '#' + n] = row;
  }
  return rows;
})()`;

const profile = mkdtempSync(join(tmpdir(), 'fk-snap-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--window-size=1440,1000', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank',
], { stdio: 'ignore' });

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
let nextId = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = ++nextId;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) =>
  (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send('Page.enable');
await send('Animation.enable');
// Animations frozen at their first frame, so two runs read the same values.
const freeze = () => send('Animation.setPlaybackRate', { playbackRate: 0 });
await send('Page.navigate', { url: base + '/' });
await wait(1500);

const result = {};
for (const theme of ['light', 'dark']) {
  for (const page of pages) {
    await evaluate(`localStorage.setItem('fk-theme', '${theme}'); ${design ? `localStorage.setItem('fk-design', '${design}');` : ''} ${density ? `localStorage.setItem('fk-density', '${density}');` : ''}`);
    // A fresh document per page (a unique query forces a full load), so
    // nothing from the previous page can linger in the capture.
    await send('Page.navigate', { url: `${base}/?snap=${theme}-${page}-${Date.now()}#/${page}` });
    await freeze();
    // Wait until this page (not the last one) has rendered and stopped
    // changing: the same hash, and the same element count four reads in a row.
    let last = -1;
    let steady = 0;
    for (let i = 0; i < 80 && steady < 4; i++) {
      await wait(250);
      const count = await evaluate(
        `location.hash === '#/${page}' && document.readyState === 'complete' && (document.querySelector('main')?.innerText || '').length > 200 ? document.querySelectorAll('*').length : -1`
      );
      steady = count > 0 && count === last ? steady + 1 : 0;
      last = count;
    }
    await wait(300);
    await evaluate('document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))');
    result[`${theme}/${page}`] = await evaluate(collect);
    process.stdout.write('.');
  }
}
process.stdout.write('\n');
writeFileSync(out, JSON.stringify(result));
ws.close();
const exited = new Promise((r) => chrome.once('exit', r));
chrome.kill();
await exited;
try {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
} catch {}
const count = Object.values(result).reduce((n, rows) => n + Object.keys(rows || {}).length, 0);
console.log(`${Object.keys(result).length} page views, ${count} elements → ${out}`);

function diff(a, b, only) {
  let changed = 0;
  const report = [];
  for (const view of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const ra = a[view] || {};
    const rb = b[view] || {};
    for (const key of new Set([...Object.keys(ra), ...Object.keys(rb)])) {
      if (only && !only.some((o) => key.includes(o))) continue;
      if (!ra[key] || !rb[key]) {
        changed++;
        if (report.length < 200) report.push(`${view}  ${key}  ${ra[key] ? 'removed' : 'added'}`);
        continue;
      }
      for (const p of Object.keys({ ...ra[key], ...rb[key] })) {
        if (ra[key][p] !== rb[key][p]) {
          changed++;
          if (report.length < 200) report.push(`${view}  ${key}  ${p}: ${ra[key][p]} → ${rb[key][p]}`);
        }
      }
    }
  }
  console.log(report.join('\n'));
  console.log(changed === 0 ? 'No differences.' : `${changed} differences.`);
}
