// Sunpetal Hollow — headless play-test over the DevTools protocol.
// Serves game/, drives it in Chromium with real clicks and the game's own
// debug handle, and fails loudly on console errors, page errors or any
// request that is not local. Run: node tools/playtest.mjs

import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PLAY_PORT ?? 8124);
const debugPort = Number(process.env.DEBUG_PORT ?? 9224);
const chrome = process.env.CHROME
  ?? join(process.env.HOME ?? '', '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');

const failures = [];
const consoleErrors = [];
const pageErrors = [];
const foreignRequests = [];
const failedRequests = [];

function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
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
    this.listeners = [];
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve: res, reject: rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method) {
        for (const fn of this.listeners) fn(msg);
      }
    };
  }

  ready() {
    return new Promise((resolvePromise, rejectPromise) => {
      this.ws.onopen = resolvePromise;
      this.ws.onerror = rejectPromise;
    });
  }

  onEvent(fn) {
    this.listeners.push(fn);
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

  async click(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
}

const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(port)], { cwd: root, stdio: 'pipe' });
await waitForServer(`http://127.0.0.1:${port}/index.html`);
const browser = spawn(chrome, [
  '--headless=new',
  '--no-sandbox',
  '--no-proxy-server',
  '--disable-gpu',
  `--remote-debugging-port=${debugPort}`,
  '--window-size=1280,1000',
  `http://127.0.0.1:${port}/index.html`,
], { stdio: 'pipe' });

try {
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
  await devtools.send('Network.enable');
  devtools.onEvent((msg) => {
    if (msg.method === 'Runtime.exceptionThrown') {
      pageErrors.push(msg.params.exceptionDetails?.text ?? 'exception');
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
    if (msg.method === 'Network.requestWillBeSent') {
      const url = msg.params.request.url;
      if (!url.startsWith('http://127.0.0.1') && !url.startsWith('http://localhost') && !url.startsWith('data:')) {
        foreignRequests.push(url);
      }
    }
    if (msg.method === 'Network.loadingFailed') {
      failedRequests.push(msg.params.errorText);
    }
    if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) {
      failedRequests.push(`${msg.params.response.status} ${msg.params.response.url}`);
    }
  });
  await sleep(1500);

  check('game boots with debug handle', await devtools.evaluate(`!!window.__garden`));
  const geometry = await devtools.evaluate(`(() => {
    const c = document.getElementById('game');
    const r = c.getBoundingClientRect();
    return { inner: [window.innerWidth, window.innerHeight], rect: [r.x, r.y, r.width, r.height] };
  })()`);
  check('viewport is 1280x800 with a 1:1 canvas', geometry.inner[0] === 1280 && geometry.inner[1] === 800 && geometry.rect[0] === 0 && geometry.rect[1] === 0 && geometry.rect[2] === 1280 && geometry.rect[3] === 800, JSON.stringify(geometry));

  // Real click on the title screen's Start button (stage 490..790, 560..624).
  await devtools.click(640, 592);
  await sleep(300);
  check('title Start button begins play', await devtools.evaluate(`window.__garden.state().screen === 'play'`));

  // Real clicks: pick the radish seed row, then plant in bed 1.
  await devtools.click(120, 579);
  await sleep(150);
  check('seed row click selects radish', await devtools.evaluate(`window.__garden.state().selectedCrop === 'radish'`));
  await devtools.click(141, 189);
  await sleep(150);
  check('click plants radish in bed 1', await devtools.evaluate(`window.__garden.state().beds[0].crop === 'radish'`));

  // Water with the real tool flow, then end the day and watch it grow.
  const watered = await devtools.evaluate(`(() => {
    const g = window.__garden; const s = g.state();
    const before = s.beds[0].moisture; const canBefore = s.can;
    g.actions.selectTool('water'); g.actions.useToolOnBed(0);
    return { moistureUp: s.beds[0].moisture > before, canDown: s.can === canBefore - 1 };
  })()`);
  check('watering raises moisture and spends the can', watered.moistureUp && watered.canDown, JSON.stringify(watered));
  const grew = await devtools.evaluate(`(() => {
    const g = window.__garden; const s = g.state();
    g.actions.endDay(); g.actions.dismissReport();
    return { day: s.day, growth: s.beds[0].growth };
  })()`);
  check('ending the day advances and grows a moist bed', grew.day === 2 && grew.growth > 0, JSON.stringify(grew));

  // Harvest a forced-ripe bed and check the coins land.
  const harvested = await devtools.evaluate(`(() => {
    const g = window.__garden; const s = g.state();
    const coinsBefore = s.coins;
    s.beds[0].growth = 1;
    g.actions.selectTool('harvest'); g.actions.useToolOnBed(0);
    return { coinsUp: s.coins > coinsBefore, count: s.harvests.radish, empty: s.beds[0].crop === null };
  })()`);
  check('harvest pays coins and empties the bed', harvested.coinsUp && harvested.count === 1 && harvested.empty, JSON.stringify(harvested));

  // Shop, pond, pause, help and restart.
  const shopped = await devtools.evaluate(`(() => {
    const g = window.__garden; const s = g.state();
    const coinsBefore = s.coins; const seedsBefore = s.seeds.tomato;
    g.actions.buySeed('tomato');
    return { paid: s.coins === coinsBefore - 12, got: s.seeds.tomato === seedsBefore + 1 };
  })()`);
  check('buying a tomato seed costs 12 coins', shopped.paid && shopped.got, JSON.stringify(shopped));
  const refilled = await devtools.evaluate(`(() => {
    const g = window.__garden; const s = g.state();
    g.actions.refillCan();
    return s.can === 6;
  })()`);
  check('refill restores the can to 6 pours', refilled);
  const paused = await devtools.evaluate(`(() => {
    const g = window.__garden; const s = g.state();
    g.actions.togglePause(); const on = s.paused;
    g.actions.togglePause();
    return on && !s.paused;
  })()`);
  check('pause toggles on and off', paused);
  const helped = await devtools.evaluate(`(() => {
    const g = window.__garden; const s = g.state();
    g.actions.toggleHelp(); const on = s.helpOpen;
    g.actions.toggleHelp();
    return on && !s.helpOpen;
  })()`);
  check('help toggles on and off', helped);
  await devtools.click(1048, 748);
  await sleep(150);
  check('mute button click toggles sound off', await devtools.evaluate(`window.__garden.ui().muted === true`));
  await devtools.click(1048, 748);
  await sleep(150);
  check('mute button click toggles sound back on', await devtools.evaluate(`window.__garden.ui().muted === false`));
  const restarted = await devtools.evaluate(`(() => {
    const g = window.__garden; const s = g.state();
    g.actions.restartGame();
    const after = g.state();
    return { day: after.day, screen: after.screen, coins: after.coins };
  })()`);
  check('restart resets to day 1 with 40 coins', restarted.day === 1 && restarted.screen === 'play' && restarted.coins === 40, JSON.stringify(restarted));

  // A full season fast-forward: plant, water and end days until the festival.
  const season = await devtools.evaluate(`(() => {
    const g = window.__garden; const s = g.state();
    let days = 0;
    while (!s.over && days < 40) {
      for (let i = 0; i < 8; i++) {
        if (s.beds[i].crop === null && s.seeds.radish > 0) { s.selectedCrop = 'radish'; g.actions.selectTool('plant'); g.actions.useToolOnBed(i); }
        if (s.beds[i].crop !== null && s.can > 0) { g.actions.selectTool('water'); g.actions.useToolOnBed(i); }
        if (s.beds[i].crop !== null && s.beds[i].growth >= 1) { g.actions.selectTool('harvest'); g.actions.useToolOnBed(i); }
      }
      if (s.can < 6) g.actions.refillCan();
      g.actions.endDay(); g.actions.dismissReport();
      days++;
    }
    return { over: s.over, screen: s.screen, day: s.day, earned: s.earned, rating: s.rating };
  })()`);
  check('a full season reaches the festival results', season.over && season.screen === 'results' && season.day === 28 && season.earned > 0, JSON.stringify(season));

  await sleep(500);
  check('zero console errors', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 300));
  check('zero page errors', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 300));
  check('zero failed requests', failedRequests.length === 0, failedRequests.join(' | ').slice(0, 300));
  check('zero non-localhost requests', foreignRequests.length === 0, foreignRequests.join(' | ').slice(0, 300));
} finally {
  browser.kill();
  server.kill();
}

if (failures.length > 0) {
  console.error(`play-test FAILED: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('play-test passed');
