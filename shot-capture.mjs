// Captures the four submission screenshots: real renders of the game's own
// code in headless Chromium, staged by ?shot= (see game/src/shots.js).
// Run: node shot-capture.mjs   — writes screenshots/01-cover.jpg … 04-end.jpg
// Each must land at 1280x720 and at most 256 KiB; the script prints sizes.

import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const PORT = 8902;
const DEBUG_PORT = 9224;
const SHOTS = [
  { n: 1, name: '01-cover.jpg' },
  { n: 2, name: '02-scan.jpg' },
  { n: 3, name: '03-far.jpg' },
  { n: 4, name: '04-end.jpg' },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeoutMs, label) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try { if (await fn()) return true; } catch { /* retry */ }
    await sleep(200);
  }
  throw new Error(`timeout waiting for ${label}`);
}

mkdirSync('screenshots', { recursive: true });
const server = spawn('node', ['serve.ts'], {
  cwd: new URL('.', import.meta.url).pathname,
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});

try {
  for (const shot of SHOTS) {
    const chrome = spawn(CHROME, [
      '--headless=new', `--remote-debugging-port=${DEBUG_PORT}`,
      '--window-size=1280,720', '--no-sandbox', '--disable-gpu',
      '--user-data-dir=/tmp/chrome-ember-shot', `http://localhost:${PORT}/?shot=${shot.n}&seed=7`,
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
      await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
      let msgId = 0;
      const pending = new Map();
      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && pending.has(msg.id)) {
          const { resolve, reject } = pending.get(msg.id);
          pending.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      };
      const send = (method, params = {}) => new Promise((resolve, reject) => {
        const id = ++msgId;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
      await send('Runtime.enable');
      await send('Page.enable');
      await waitFor(async () => {
        const r = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
        return r.result.value === true;
      }, 15000, `shot ${shot.n} ready`);
      await sleep(400);
      // The headless viewport is shorter than the 720-tall canvas, so
      // capture the full 1280x720 game area beyond the viewport.
      const img = await send('Page.captureScreenshot', {
        format: 'jpeg', quality: 82,
        clip: { x: 0, y: 0, width: 1280, height: 720, scale: 1 },
        captureBeyondViewport: true,
      });
      const bytes = Buffer.from(img.data, 'base64');
      writeFileSync(`screenshots/${shot.name}`, bytes);
      console.log(`${shot.name}: ${bytes.length} bytes ${bytes.length <= 262144 ? 'OK (<=256 KiB)' : 'OVER 256 KiB!'}`);
      ws.close();
    } finally {
      chrome.kill('SIGKILL');
    }
  }
} finally {
  server.kill('SIGKILL');
}
console.log('done.');
