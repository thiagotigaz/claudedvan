// Screenshot WebGL pages through the Chrome DevTools protocol, waiting in real time for frames
// to paint, and print any page errors. Usage: node scripts/shot3d.mjs name=hash [name=hash ...]
// SEED=file.json fills localStorage before every page load: each key gets its value as JSON.
// At phone width (SIZE under 700 wide) it also reads document.documentElement.scrollWidth after load
// and prints `OVERFLOW <name> <width>` when that is over the screen width, then exits non-zero once
// every page is done. The screenshot is still written.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL = process.env.URL ?? 'http://localhost:5173';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = Number(process.env.CDP_PORT ?? 9333);
const [W, H] = (process.env.SIZE ?? '1600x1000').split('x').map(Number);
const SEED = process.env.SEED ? JSON.parse(readFileSync(process.env.SEED, 'utf8')) : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'shot3d-'))}`,
  `--window-size=${W},${H}`, 'about:blank',
], { stdio: 'ignore' });

try {
  let targets;
  for (let i = 0; i < 50 && !targets; i++) {
    await sleep(200);
    targets = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).catch(() => undefined);
  }
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') console.log('  page error:', msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
      const text = msg.params.args.map((a) => a.value ?? a.description).join(' ');
      if (!/THREE\.Clock/.test(text)) console.log(`  console.${msg.params.type}:`, text);
    }
  });
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 700 });
  if (SEED) {
    const source = `try { if (location.origin === ${JSON.stringify(new globalThis.URL(URL).origin)}) for (const [k, v] of Object.entries(${JSON.stringify(SEED)})) localStorage.setItem(k, JSON.stringify(v)); } catch {}`;
    await send('Page.addScriptToEvaluateOnNewDocument', { source });
  }

  for (const arg of process.argv.slice(2)) {
    // name=hash, or name=hash!space to press the space bar (play) after the page loads
    const [name, rest] = arg.split('=');
    const [hash, key] = rest.split('!');
    await send('Page.navigate', { url: 'about:blank' });
    await sleep(200);
    await send('Page.navigate', { url: `${URL}/#${hash}` });
    await sleep(3500);
    if (key === 'space') {
      for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
      await sleep(Number(process.env.AFTER ?? 1500));
    }
    if (key?.startsWith('click:')) {
      // name=hash!click:<css selector> clicks the first element that matches (no = or ! in the selector), then waits a moment.
      // Several selectors separated by ; are clicked one after the other (a ; never occurs in a selector).
      for (const selector of key.slice('click:'.length).split(';')) {
        await send('Runtime.evaluate', {
          expression: `(() => { const b = document.querySelector(${JSON.stringify(selector.trim())}); if (b) { b.scrollIntoView({ block: 'start' }); b.click(); } return !!b; })()`,
          returnByValue: true,
        });
        await sleep(800);
      }
    }
    if (W < 700) {
      // sideways scroll: the page is wider than the phone screen. Still take the shot, and fail at the end.
      const { result } = await send('Runtime.evaluate', { expression: 'document.documentElement.scrollWidth', returnByValue: true });
      if (result?.value > W) {
        console.log(`OVERFLOW ${name} ${result.value}`);
        process.exitCode = 1;
      }
    }
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`.shots/${name}.png`, Buffer.from(data, 'base64'));
    console.log(`.shots/${name}.png`);
  }
  ws.close();
} finally {
  chrome.kill();
}
