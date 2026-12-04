// Real-Chrome playtests for EMBERLIGHT SURVEY — headless Chromium over CDP,
// the game served by serve.ts, real key presses, real rendering.
// Run: node test-browser.mjs   (exit 0 when every check passes)

import { spawn } from 'node:child_process';
import { writeFileSync, statSync } from 'node:fs';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const PORT = 8901;
const DEBUG_PORT = 9223;
const GAME_URL = `http://localhost:${PORT}/`;

let pass = 0;
let fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass += 1; console.log(`PASS ${name}`); }
  else { fail += 1; console.log(`FAIL ${name} ${detail}`); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeoutMs, label) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try { if (await fn()) return true; } catch { /* retry */ }
    await sleep(200);
  }
  throw new Error(`timeout waiting for ${label}`);
}

const server = spawn('node', ['serve.ts'], {
  cwd: new URL('.', import.meta.url).pathname,
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${DEBUG_PORT}`,
  '--window-size=1280,720', '--no-sandbox', '--disable-gpu',
  '--user-data-dir=/tmp/chrome-ember-test', GAME_URL,
], { stdio: 'ignore' });

try {
  await waitFor(async () => {
    const res = await fetch(`http://localhost:${DEBUG_PORT}/json/list`);
    const targets = await res.json();
    return targets.some((t) => t.type === 'page');
  }, 20000, 'chrome devtools');

  const targets = await (await fetch(`http://localhost:${DEBUG_PORT}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  let msgId = 0;
  const pending = new Map();
  const jsErrors = [];
  const consoleErrors = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      jsErrors.push(msg.params.exceptionDetails?.text || 'exception');
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value || a.description || '').join(' '));
    }
  };
  function send(method, params = {}) {
    const id = ++msgId;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evalJs(expression) {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval failed');
    return r.result.value;
  }
  async function key(code, keyName, type) {
    await send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: keyName === ' ' ? 32 : code.charCodeAt(code.length - 1) });
  }
  async function tap(code, keyName) {
    await key(code, keyName, 'keyDown');
    await sleep(60);
    await key(code, keyName, 'keyUp');
  }

  await send('Runtime.enable');
  await send('Page.enable');
  await waitFor(async () => (await evalJs('document.title')) !== '', 10000, 'page title');
  await sleep(1500);

  // 1 — the page announces the game.
  const title = await evalJs('document.title');
  check('1 title announces the game', title.includes('Emberlight'), title);

  // 2 — the title screen is up and the game object is live.
  const phase0 = await evalJs('window.__game && window.__game.phase');
  check('2 title screen live', phase0 === 'title', `phase ${phase0}`);

  // 3 — Space launches the survey.
  await tap('Space', ' ');
  await sleep(400);
  const phase1 = await evalJs('window.__game.phase');
  check('3 space launches the survey', phase1 === 'playing', `phase ${phase1}`);

  // 4 — holding W for 3 s burns fuel and moves the ship.
  const before = await evalJs('({ fuel: window.__game.world.ship.fuel, x: window.__game.world.ship.x, y: window.__game.world.ship.y })');
  await key('KeyW', 'w', 'keyDown');
  await sleep(3000);
  await key('KeyW', 'w', 'keyUp');
  const after = await evalJs('({ fuel: window.__game.world.ship.fuel, x: window.__game.world.ship.x, y: window.__game.world.ship.y })');
  const moved = Math.hypot(after.x - before.x, after.y - before.y);
  check('4 thrust burns fuel + moves ship', after.fuel < before.fuel && moved > 50,
    `fuel ${before.fuel} -> ${after.fuel}, moved ${Math.round(moved)}`);

  // 5 — P pauses and resumes.
  await tap('KeyP', 'p');
  await sleep(300);
  const paused = await evalJs('window.__game.phase');
  await tap('KeyP', 'p');
  await sleep(300);
  const resumed = await evalJs('window.__game.phase');
  check('5 pause + resume', paused === 'paused' && resumed === 'playing', `${paused} -> ${resumed}`);

  // 6 — a real render comes back as a screenshot, and the run stayed clean.
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync('/tmp/playtest.png', Buffer.from(shot.data, 'base64'));
  const size = statSync('/tmp/playtest.png').size;
  check('6 screenshot renders + zero JS errors', size > 10000 && jsErrors.length === 0 && consoleErrors.length === 0,
    `png ${size} B, jsErrors ${jsErrors.length}, consoleErrors ${consoleErrors.length} ${jsErrors.join('; ')} ${consoleErrors.join('; ')}`);

  ws.close();
} finally {
  chrome.kill('SIGKILL');
  server.kill('SIGKILL');
}

console.log(`\ntest-browser: ${pass} passed, ${fail} failed (6 checks)`);
process.exit(fail === 0 ? 0 : 1);
