// Load times and frame rate on an emulated phone (docs/specs/phone-performance.md §2).
//
//   npm run build                        # first: this script never builds
//   npm run perf                         # load times: Build steps 4, 24 and 51, Setup, Budget; 4G and slow 4G
//   npm run perf -- fps                  # a 4 s drag on the 3D at each of the three Build steps
//   npm run perf -- next                 # → key to the next painted step title, five times per step
//   npm run perf -- --gtag               # load a 163 KB-gzip stand-in for gtag.js, as analytics.ts loads it (page ready, idle, 8 s cap)
//   npm run perf -- --runs 3             # repeat every measurement and print the median
//
// It serves dist/ with `vite preview` on a free port and drives headless Chrome (SwiftShader WebGL)
// over the DevTools protocol, as scripts/shot3d.mjs does. Every load gets a new Chrome profile with
// the cache off. Phone: 390 x 844, dpr 3, mobile, CPU 4x. Env: CHROME (browser path), as in shot3d.mjs.
//
// The default run is the load table only; `fps` and `next` print their own tables.
//
// Setup is measured at `#setup`: a hash in the URL means "not a first visit" (isFirstVisit), so this
// is the full Setup page, not the "Pick your van" intro that a bare URL shows on a first visit.
// Budget and Setup report "content" as the largest contentful paint.
//
// Sizes are KB of 1000 bytes (as Vite's build report), taken from the DevTools `encodedDataLength`
// (body plus response headers) of every script from our own origin, up to the moment the page shows.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { get as httpGet } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const STANDIN = join(DIST, '__gtag-standin.js');
const STANDIN_URL = '/__gtag-standin.js';
// gtag.js measured 163 KB gzip from Google (spec §2)
const STANDIN_GZIP_BYTES = 163 * 1024;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const mbit = (m) => (m * 1e6) / 8;
const NETS = {
  '4g': { label: '4G', latency: 165, down: mbit(8.1), up: mbit(1.35) },
  slow4g: { label: 'Slow 4G', latency: 562.5, down: mbit(1.44), up: mbit(0.675) },
};
const PHONE = { width: 390, height: 844, deviceScaleFactor: 3, mobile: true };
const CPU_RATE = 4;

const BUILD_STEPS = [
  { n: 4, id: 'tank-order' },
  { n: 24, id: 'rough-check' },
  { n: 51, id: 'mattresses' },
].map((s) => ({ ...s, label: `Build step ${s.n} (${s.id})`, hash: `#build/${s.id}` }));
const OTHER_PAGES = [
  { label: 'Setup', hash: '#setup' },
  { label: 'Budget', hash: '#budget' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.error(...a);

// ---------------------------------------------------------------- cleanup

const children = new Set();
const tmpDirs = new Set();
let preview = null;

/** Signal a child and everything it started (each one is spawned as its own process group). */
function killTree(proc, signal) {
  try {
    process.kill(-proc.pid, signal);
  } catch {
    try {
      proc.kill(signal);
    } catch {
      // already gone
    }
  }
}
const rmDir = (dir) => {
  try {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } catch {
    // a temp folder left behind is harmless
  }
  tmpDirs.delete(dir);
};
const rmStandin = () => rmSync(STANDIN, { force: true });

/** Last resort, synchronous: runs on every exit, including Ctrl-C (below). */
process.on('exit', () => {
  for (const c of children) killTree(c, 'SIGKILL');
  for (const d of tmpDirs) rmDir(d);
  try {
    rmStandin();
  } catch {
    // dist/ may be gone
  }
});
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130));

/** Start a process as the leader of its own group, so killTree reaches what it starts (npx, Chrome's helpers). */
function launch(cmd, args, opts = {}) {
  const proc = spawn(cmd, args, { stdio: 'ignore', detached: true, ...opts });
  const state = { proc, spawnError: null, done: false };
  state.exited = new Promise((resolve) => {
    proc.once('exit', () => {
      state.done = true;
      resolve();
    });
    proc.once('error', (e) => {
      state.spawnError = e;
      state.done = true;
      resolve();
    });
  });
  children.add(proc);
  state.stop = async () => {
    if (!state.done) killTree(proc, 'SIGTERM');
    await Promise.race([state.exited, sleep(3000)]);
    if (!state.done) killTree(proc, 'SIGKILL');
    children.delete(proc);
  };
  return state;
}

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

// ---------------------------------------------------------------- the preview server and the gtag stand-in

/** Random base64 in a comment, sized so it gzips to about STANDIN_GZIP_BYTES (random data barely compresses). */
function writeStandin() {
  let n = STANDIN_GZIP_BYTES;
  let body = '';
  let size = 0;
  for (let i = 0; i < 8; i++) {
    body = `/* stand-in for gtag.js: random bytes, so it does not compress */\nwindow.__gtagStandin = 1;\n/*${randomBytes(n).toString('base64')}*/\n`;
    size = gzipSync(body).length;
    if (Math.abs(size - STANDIN_GZIP_BYTES) / STANDIN_GZIP_BYTES < 0.005) break;
    n = Math.round((n * STANDIN_GZIP_BYTES) / size);
  }
  writeFileSync(STANDIN, body);
  log(`gtag stand-in: ${(size / 1000).toFixed(1)} KB gzip (${(body.length / 1000).toFixed(0)} KB raw)`);
}

/** What the preview server sends for a URL when the client takes gzip: the encoding and the bytes on the wire. */
const probe = (url) =>
  new Promise((resolve, reject) => {
    httpGet(url, { headers: { 'accept-encoding': 'gzip' } }, (res) => {
      let bytes = 0;
      res.on('data', (c) => (bytes += c.length));
      res.on('end', () => resolve({ encoding: res.headers['content-encoding'] ?? 'none', bytes }));
      res.on('error', reject);
    }).on('error', reject);
  });

async function startPreview() {
  const port = await freePort();
  const origin = `http://127.0.0.1:${port}`;
  preview = launch('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT });
  for (let i = 0; i < 150; i++) {
    if (preview.done) throw new Error(`vite preview did not start${preview.spawnError ? `: ${preview.spawnError.message}` : ' (is the port taken, or vite missing? try npm install)'}`);
    try {
      if ((await fetch(`${origin}/`)).ok) return origin;
    } catch {
      // not up yet
    }
    await sleep(200);
  }
  throw new Error('vite preview did not answer within 30 s');
}

// ---------------------------------------------------------------- Chrome

/** Start Chrome with a new profile and connect to its page over the DevTools protocol. */
async function openBrowser() {
  const port = await freePort();
  const dir = mkdtempSync(join(tmpdir(), 'perf-'));
  tmpDirs.add(dir);
  const chrome = launch(CHROME, [
    '--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars',
    '--no-first-run', '--no-default-browser-check',
    `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`,
    `--window-size=${PHONE.width},${PHONE.height}`, 'about:blank',
  ]);
  const close = async () => {
    await chrome.stop();
    rmDir(dir);
  };
  try {
    let targets;
    for (let i = 0; i < 75 && !targets; i++) {
      await sleep(200);
      if (chrome.done) throw new Error(chrome.spawnError ? `Could not start Chrome at ${CHROME} (${chrome.spawnError.message}). Set CHROME.` : 'Chrome exited at start-up');
      targets = await fetch(`http://127.0.0.1:${port}/json`)
        .then((r) => r.json())
        .then((t) => (t.some((x) => x.type === 'page') ? t : undefined))
        .catch(() => undefined);
    }
    if (!targets) throw new Error('Chrome did not open a page within 15 s');
    const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve);
      ws.addEventListener('error', () => reject(new Error('Could not connect to Chrome DevTools')));
    });
    let id = 0;
    const pending = new Map();
    const listeners = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id !== undefined) {
        const p = pending.get(msg.id);
        if (!p) return;
        pending.delete(msg.id);
        if (msg.error) p.reject(new Error(`${p.method}: ${msg.error.message}`));
        else p.resolve(msg.result ?? {});
        return;
      }
      for (const fn of listeners.get(msg.method) ?? []) fn(msg.params);
    });
    ws.addEventListener('close', () => {
      for (const p of pending.values()) p.reject(new Error('Chrome DevTools connection closed'));
      pending.clear();
    });
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const n = ++id;
        pending.set(n, { resolve, reject, method });
        ws.send(JSON.stringify({ id: n, method, params }));
      });
    const on = (method, fn) => listeners.set(method, [...(listeners.get(method) ?? []), fn]);
    const evaluate = async (expression, awaitPromise = false) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
      if (r.exceptionDetails) throw new Error(`page script failed: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
      return r.result?.value;
    };
    return {
      send, on, evaluate,
      close: async () => {
        try {
          ws.close();
        } catch {
          // already closed
        }
        await close();
      },
    };
  } catch (e) {
    await close();
    throw e;
  }
}

/**
 * Script that runs in every new document, before the page's own: it records the moments in
 * `window.__perf` (ms since navigation start). Kept as one template string; no backticks or dollar
 * signs inside, and nothing in it may throw into the page.
 */
const pageScript = ({ gtag, frames }) => `(() => {
  const P = (window.__perf = { fcp: null, lcp: null, step: null, first3d: null, draws: 0, frames: 0, tasks: [] });
  const watch = (type, fn) => {
    try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }); } catch (e) {}
  };
  watch('paint', (e) => { if (e.name === 'first-contentful-paint' && P.fcp === null) P.fcp = e.startTime; });
  watch('largest-contentful-paint', (e) => { P.lcp = e.startTime; });
  watch('longtask', (e) => { P.tasks.push([e.startTime, e.duration]); });

  // Build step text: the step title is in the page
  const seen = () => { if (P.step === null && document.querySelector('.steptitle')) P.step = performance.now(); };
  try { seen(); new MutationObserver(seen).observe(document, { childList: true, subtree: true }); } catch (e) {}

  // first 3D frame: the first WebGL draw call, and a count of all of them
  const wrap = (proto) => {
    if (!proto) return;
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
      try {
        const orig = proto[name];
        if (typeof orig !== 'function') continue;
        proto[name] = function () {
          if (P.first3d === null) {
            P.first3d = performance.now();
            // the page is ready: the gtag stand-in (below, when asked for) may load now
            try { if (window.__standinReady) window.__standinReady(); } catch (e) {}
          }
          P.draws++;
          return orig.apply(this, arguments);
        };
      } catch (e) {}
    }
  };
  wrap(window.WebGLRenderingContext && WebGLRenderingContext.prototype);
  wrap(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype);

  // The canvas uses frameloop="demand", so a plain rAF count would read 60 whatever is drawn:
  // a frame is an animation frame in which something was drawn.
  if (${frames ? 'true' : 'false'}) {
    let last = 0;
    const tick = () => {
      if (P.draws !== last) { last = P.draws; P.frames++; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // stand-in for gtag.js, loaded as src/analytics.ts loads it: after the load event and once the page
  // is ready (on Build the first draw call, above; on other pages at once), at idle with a 2 s timeout,
  // and at the latest 8 s after the load event
  if (${gtag ? 'true' : 'false'}) {
    const hash = window.location.hash;
    let loaded = false;
    let ready = hash.indexOf('#build') !== 0 && hash !== '#3d';
    let started = false;
    let cap = 0;
    const inject = () => {
      if (started) return;
      started = true;
      clearTimeout(cap);
      const s = document.createElement('script');
      s.async = true;
      s.src = '${STANDIN_URL}';
      document.head.appendChild(s);
    };
    const schedule = () => {
      if (!loaded || !ready || started) return;
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(inject, { timeout: 2000 });
      else setTimeout(inject, 0);
    };
    window.__standinReady = () => { ready = true; schedule(); };
    window.addEventListener('load', () => {
      loaded = true;
      cap = setTimeout(inject, 8000);
      schedule();
    }, { once: true });
  }

  // next mode: from the arrow key to the next painted frame with a different step title
  window.__perfArm = () => {
    const title = () => { const t = document.querySelector('.steptitle'); return t ? t.textContent : ''; };
    const before = title();
    window.__perfDone = new Promise((resolve) => {
      let t0 = null;
      let mo = null;
      let timer = 0;
      const finish = (v) => {
        if (mo) mo.disconnect();
        window.removeEventListener('keydown', onKey, true);
        clearTimeout(timer);
        resolve(v);
      };
      const check = () => {
        if (t0 === null || title() === before) return;
        mo.disconnect();
        requestAnimationFrame(() => setTimeout(() => finish(performance.now() - t0), 0));
      };
      const onKey = (e) => { if (e.key === 'ArrowRight' && t0 === null) { t0 = performance.now(); check(); } };
      timer = setTimeout(() => finish(null), 10000);
      mo = new MutationObserver(check);
      mo.observe(document.body, { subtree: true, childList: true, characterData: true });
      window.addEventListener('keydown', onKey, true);
    });
    return true;
  };
})();`;

/** A fresh browser, set up as the phone on a network, with the in-page script installed. */
async function openPhone(origin, net, { gtag = false, frames = false } = {}) {
  const b = await openBrowser();
  try {
    const { send, on } = b;
    // page problems, the way shot3d.mjs reports them
    on('Runtime.exceptionThrown', (p) => log('  page error:', p.exceptionDetails.exception?.description ?? p.exceptionDetails.text));
    on('Runtime.consoleAPICalled', (p) => {
      if (!['error', 'warning'].includes(p.type)) return;
      const text = p.args.map((a) => a.value ?? a.description).join(' ');
      if (!/THREE\.Clock/.test(text)) log(`  console.${p.type}:`, text);
    });
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    await send('Network.clearBrowserCache');
    await send('Emulation.setDeviceMetricsOverride', PHONE);
    await send('Emulation.setCPUThrottlingRate', { rate: CPU_RATE });
    await send('Network.emulateNetworkConditions', { offline: false, latency: net.latency, downloadThroughput: net.down, uploadThroughput: net.up });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: pageScript({ gtag, frames }) });

    // JS bytes: scripts from our own origin (not the gtag stand-in), by transfer size
    const scripts = new Map();
    b.scriptBytes = () => [...scripts.values()].reduce((sum, n) => sum + n, 0);
    on('Network.responseReceived', (p) => {
      const url = p.response.url;
      if (p.type === 'Script' && url.startsWith(origin) && !url.endsWith(STANDIN_URL)) scripts.set(p.requestId, null);
    });
    on('Network.loadingFinished', (p) => {
      if (scripts.has(p.requestId)) scripts.set(p.requestId, p.encodedDataLength);
    });
    return b;
  } catch (e) {
    await b.close();
    throw e;
  }
}

// ---------------------------------------------------------------- measurements

const readState = async (b) => JSON.parse((await b.evaluate('JSON.stringify(Object.assign({}, window.__perf || {}, { href: location.href }))')) ?? '{}');

/**
 * Navigate and wait for the page to show. Build: step text and first 3D frame. Other pages: `load`
 * and a largest contentful paint, then a second of settling for the paint to be the final one.
 */
async function loadPage(b, origin, hash, build) {
  let loaded = false;
  b.on('Page.loadEventFired', () => (loaded = true));
  await b.send('Page.navigate', { url: `${origin}/${hash}` });
  const t0 = Date.now();
  let state;
  let bytes;
  for (;;) {
    if (Date.now() - t0 > 90000) throw new Error(`${hash}: the page did not show within 90 s: ${JSON.stringify(state)}`);
    await sleep(50);
    state = await readState(b);
    if (!state.href?.startsWith(origin)) continue;
    const ready = build ? state.step !== null && state.first3d !== null : loaded && state.fcp !== null && state.lcp !== null;
    if (ready) {
      bytes = b.scriptBytes();
      break;
    }
  }
  if (!build) {
    await sleep(1000);
    state = await readState(b);
  }
  // long tasks over 50 ms from first paint to the first 3D frame (Build only)
  const blocking = build
    ? state.tasks.filter(([start, dur]) => start + dur > state.fcp && start < state.first3d).reduce((sum, [, dur]) => sum + Math.max(0, dur - 50), 0)
    : null;
  return { fcp: state.fcp, lcp: state.lcp, step: state.step, first3d: state.first3d, jsKb: bytes / 1000, blocking };
}

async function measureLoad(origin, route, net, build, opts) {
  const b = await openPhone(origin, net, { gtag: opts.gtag });
  try {
    return await loadPage(b, origin, route.hash, build);
  } finally {
    await b.close();
  }
}

/** A 4 s mouse drag on the 3D: frames per second and draw calls per frame. */
async function measureFps(origin, step) {
  const b = await openPhone(origin, NETS['4g'], { frames: true });
  try {
    await loadPage(b, origin, step.hash, true);
    await sleep(500);
    const rect = await b.evaluate(`(() => {
      const c = document.querySelector('.model3d canvas');
      if (!c) return null;
      c.scrollIntoView({ block: 'center' });
      const r = c.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    })()`);
    if (!rect) throw new Error('no 3D canvas on the page');
    await sleep(200);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const radius = Math.min(rect.w, rect.h) * 0.3;
    const counters = () => b.evaluate('({ t: performance.now(), draws: window.__perf.draws, frames: window.__perf.frames })');
    const mouse = (type, x, y) => b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: type === 'mouseMoved' ? 0 : 1 });
    await mouse('mousePressed', cx + radius, cy);
    const a = await counters();
    const start = Date.now();
    for (let angle = 0; Date.now() - start < 4000; angle += 0.15) {
      await mouse('mouseMoved', cx + radius * Math.cos(angle), cy + (radius / 2) * Math.sin(angle));
      await sleep(16);
    }
    const z = await counters();
    await mouse('mouseReleased', cx + radius, cy);
    const frames = z.frames - a.frames;
    return { fps: frames / ((z.t - a.t) / 1000), draws: frames > 0 ? (z.draws - a.draws) / frames : null };
  } finally {
    await b.close();
  }
}

/** The → key, five times: ms from the key to the next painted frame showing a different step title. */
async function measureNext(origin, step) {
  const b = await openPhone(origin, NETS['4g']);
  try {
    await loadPage(b, origin, step.hash, true);
    await sleep(1000);
    const times = [];
    for (let i = 0; i < 5; i++) {
      await b.evaluate('window.__perfArm()');
      // rawKeyDown, not keyDown: the arrow key has no text (as puppeteer sends it)
      await b.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
      times.push(await b.evaluate('window.__perfDone', true));
      await sleep(400);
    }
    return times;
  } finally {
    await b.close();
  }
}

// ---------------------------------------------------------------- output

function median(xs) {
  const v = xs.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
const secs = (ms) => (ms == null ? '—' : `${(ms / 1000).toFixed(2)} s`);
const millis = (ms) => (ms == null ? '—' : `${Math.round(ms)} ms`);
const num = (x, d = 0) => (x == null ? '—' : x.toFixed(d));
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const med = (runs, key) => median(runs.map((r) => r[key]));

function printLoad(results, opts) {
  const nets = Object.keys(NETS);
  const rows = [];
  for (const [route, build, byNet] of results) {
    const cell = (fmt, key) => nets.map((n) => fmt(med(byNet[n], key)));
    if (build) {
      rows.push([`${route.label}: first paint`, ...cell(secs, 'fcp')]);
      rows.push([`${route.label}: step text`, ...cell(secs, 'step')]);
      rows.push([`${route.label}: first 3D frame`, ...cell(secs, 'first3d')]);
      rows.push([`${route.label}: JS before the 3D shows (KB)`, ...cell((x) => num(x, 0), 'jsKb')]);
      rows.push([`${route.label}: blocking time`, ...cell(millis, 'blocking')]);
    } else {
      rows.push([`${route.label}: first paint`, ...cell(secs, 'fcp')]);
      rows.push([`${route.label}: content`, ...cell(secs, 'lcp')]);
      rows.push([`${route.label}: JS before content (KB)`, ...cell((x) => num(x, 0), 'jsKb')]);
    }
  }
  console.log(`### Load times${opts.gtag ? ', with the gtag.js stand-in' : ''}\n`);
  console.log(`Phone 390 x 844 at dpr 3, CPU ${CPU_RATE}x, cache off, new profile per load; median of ${opts.runs} run${opts.runs === 1 ? '' : 's'}. Setup is the full page (not the first-visit intro). Build steps 4, 24 and 51 are \`tank-order\`, \`rough-check\` and \`mattresses\`.\n`);
  console.log(table(['Moment', ...nets.map((n) => NETS[n].label)], rows));
}

// ---------------------------------------------------------------- main

const USAGE = 'Usage: node scripts/perf.mjs [fps|next] [--gtag] [--runs N]   (run `npm run build` first)';

function parseArgs(argv) {
  const opts = { mode: 'load', gtag: false, runs: 1 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === 'fps' || a === 'next') opts.mode = a;
    else if (a === '--gtag') opts.gtag = true;
    else if (a === '--runs' || a.startsWith('--runs=')) {
      const v = a === '--runs' ? argv[++i] : a.slice('--runs='.length);
      opts.runs = Number(v);
      if (!Number.isInteger(opts.runs) || opts.runs < 1) fail(`--runs needs a whole number of 1 or more, got ${v}\n${USAGE}`, 2);
    } else fail(`Unknown argument ${a}\n${USAGE}`, 2);
  }
  return opts;
}

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!existsSync(join(DIST, 'index.html'))) fail('dist/index.html not found: run `npm run build` first. This script never builds.');
  if (!existsSync(join(ROOT, 'node_modules', 'vite'))) fail('vite is not installed: run `npm install` first.');

  try {
    if (opts.gtag) writeStandin();
    const origin = await startPreview();
    log(`preview at ${origin}`);
    if (opts.gtag) {
      const p = await probe(`${origin}${STANDIN_URL}`);
      if (p.encoding !== 'gzip' || Math.abs(p.bytes - STANDIN_GZIP_BYTES) / STANDIN_GZIP_BYTES > 0.05) {
        log(`warning: vite preview sent the stand-in as ${p.encoding}, ${(p.bytes / 1000).toFixed(1)} KB; the "with gtag" numbers will not match a 163 KB gzip script`);
      }
    }

    if (opts.mode === 'load') {
      const routes = [...BUILD_STEPS.map((r) => [r, true]), ...OTHER_PAGES.map((r) => [r, false])];
      const results = routes.map(([route, build]) => [route, build, Object.fromEntries(Object.keys(NETS).map((n) => [n, []]))]);
      for (let run = 1; run <= opts.runs; run++) {
        for (const [route, build, byNet] of results) {
          for (const n of Object.keys(NETS)) {
            log(`run ${run}/${opts.runs}: ${route.label}, ${NETS[n].label}`);
            byNet[n].push(await measureLoad(origin, route, NETS[n], build, opts));
          }
        }
      }
      printLoad(results, opts);
    } else if (opts.mode === 'fps') {
      const rows = [];
      for (const step of BUILD_STEPS) {
        const runs = [];
        for (let run = 1; run <= opts.runs; run++) {
          log(`run ${run}/${opts.runs}: ${step.label}, drag`);
          runs.push(await measureFps(origin, step));
        }
        rows.push([step.label, num(med(runs, 'draws')), num(med(runs, 'fps'))]);
      }
      console.log('### The 3D: a 4 s drag on the canvas\n');
      console.log(`Phone 390 x 844 at dpr 3, 4G, CPU ${CPU_RATE}x, software WebGL (SwiftShader); median of ${opts.runs} run${opts.runs === 1 ? '' : 's'}. A frame is an animation frame in which something was drawn. The mouse sends about 57 events a second, so fps tops out near 57; the CPU slowdown does not change it. Draw calls per frame are the number that carries over to a phone.\n`);
      console.log(table(['Step', 'Draw calls per frame', 'fps'], rows));
    } else {
      const rows = [];
      for (const step of BUILD_STEPS) {
        const times = [];
        for (let run = 1; run <= opts.runs; run++) {
          log(`run ${run}/${opts.runs}: ${step.label}, → key x 5`);
          times.push(...(await measureNext(origin, step)));
        }
        const ok = times.filter((t) => typeof t === 'number');
        rows.push([step.label, millis(median(ok)), millis(ok.length ? Math.min(...ok) : null), millis(ok.length ? Math.max(...ok) : null), `${ok.length}/${times.length}`]);
      }
      console.log('### Changing step: the → key to the next painted frame with the new step title\n');
      console.log(`Phone 390 x 844 at dpr 3, 4G, CPU ${CPU_RATE}x; five key presses per run, ${opts.runs} run${opts.runs === 1 ? '' : 's'}.\n`);
      console.log(table(['Step', 'Median', 'Fastest', 'Slowest', 'Presses that changed the step'], rows));
    }
  } finally {
    if (preview) await preview.stop();
    rmStandin();
  }
}

main().catch((e) => {
  console.error(e?.stack ?? e);
  process.exitCode = 1;
});
