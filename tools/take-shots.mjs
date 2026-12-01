// Sunpetal Hollow — deterministic screenshot taker.
// Serves game/ locally, renders each ?shot= state in headless Chromium over
// the DevTools protocol, and writes JPEGs into screenshots/ (or $SHOTS_OUT).
// Run: node tools/take-shots.mjs
// Chromium is the Playwright-cache build; override with $CHROME.
// Note: headless Chrome's viewport is 200px shorter than --window-size, so
// 1280x1000 is asked for to get a 1280x800 viewport and a 1:1 canvas.

import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const outDir = resolve(process.env.SHOTS_OUT ?? join(root, 'screenshots'));
const port = Number(process.env.SHOT_PORT ?? 8123);
const debugPort = Number(process.env.SHOT_DEBUG_PORT ?? 9223);
const chrome = process.env.CHROME
  ?? join(process.env.HOME ?? '', '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const tmpDir = join(root, '.shot-tmp');

const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function convertToJpeg(pngPath, jpgPath) {
  const script = `
from PIL import Image
img = Image.open(${JSON.stringify(pngPath)}).convert("RGB")
img.save(${JSON.stringify(jpgPath)}, "JPEG", quality=85, optimize=True)
`;
  execFileSync('python3', ['-c', script], { stdio: 'pipe' });
}

async function waitForServer(url, tries = 50) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error(`server did not come up at ${url}`);
}

/** Minimal DevTools client over Node's built-in WebSocket. */
class DevTools {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve: res, reject: rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      }
    };
  }

  ready() {
    return new Promise((resolvePromise, rejectPromise) => {
      this.ws.onopen = resolvePromise;
      this.ws.onerror = rejectPromise;
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolvePromise, rejectPromise) => {
      this.pending.set(id, { resolve: resolvePromise, reject: rejectPromise });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(`evaluate failed: ${result.exceptionDetails.text}`);
    return result.result.value;
  }
}

async function captureShot(devtools, shot, pngPath) {
  await devtools.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html${shot.query}` });
  for (let i = 0; i < 50; i++) {
    const ready = await devtools.evaluate(`!!window.__garden`);
    if (ready) break;
    await sleep(200);
  }
  const geometry = await devtools.evaluate(`(() => {
    const c = document.getElementById('game');
    const r = c.getBoundingClientRect();
    return { inner: [window.innerWidth, window.innerHeight], rect: [r.x, r.y, r.width, r.height] };
  })()`);
  if (geometry.inner[0] !== 1280 || geometry.inner[1] !== 800) {
    throw new Error(`viewport is ${geometry.inner}, expected 1280x800`);
  }
  if (geometry.rect[2] !== 1280 || geometry.rect[3] !== 800) {
    throw new Error(`canvas is ${geometry.rect}, expected 1280x800`);
  }
  await sleep(400);
  const shotResult = await devtools.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(pngPath, Buffer.from(shotResult.data, 'base64'));
}

mkdirSync(outDir, { recursive: true });
mkdirSync(tmpDir, { recursive: true });
const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(port)], {
  cwd: root,
  stdio: 'pipe',
});
let browser;
try {
  await waitForServer(`http://127.0.0.1:${port}/index.html`);
  browser = spawn(chrome, [
    '--headless=new',
    '--no-sandbox',
    '--no-proxy-server',
    '--disable-gpu',
    `--remote-debugging-port=${debugPort}`,
    '--window-size=1280,1000',
    'about:blank',
  ], { stdio: 'pipe' });
  let targets;
  for (let i = 0; i < 50; i++) {
    try {
      targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      if (targets.some((t) => t.type === 'page')) break;
    } catch { /* not up yet */ }
    await sleep(200);
  }
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target found');
  const devtools = new DevTools(page.webSocketDebuggerUrl);
  await devtools.ready();
  await devtools.send('Runtime.enable');
  await devtools.send('Page.enable');
  for (const shot of shots) {
    const pngPath = join(tmpDir, `${shot.name}.png`);
    const jpgPath = join(outDir, shot.name);
    rmSync(pngPath, { force: true });
    await captureShot(devtools, shot, pngPath);
    convertToJpeg(pngPath, jpgPath);
    const size = readFileSync(jpgPath).length;
    console.log(`${shot.name}: ${size} bytes sha256=${sha256(jpgPath)}`);
    if (size > 262144) throw new Error(`${shot.name} is over the 256 KiB cap`);
  }
} finally {
  browser?.kill();
  server.kill();
  rmSync(tmpDir, { recursive: true, force: true });
}
console.log('shots done');
