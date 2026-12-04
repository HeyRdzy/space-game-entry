// EMBERLIGHT SURVEY — boot, game loop, screens and controls.
// Title → playing → paused / docked → summary. ?shot=1..4 stages a
// screenshot scene; ?seed=N picks the galaxy seed (default 7).

import { createWorld, step, startScan, harvest, dock, undock, jump, setNavTarget, loadWorld, nearestSite } from './world.js';
import { createInput } from './input.js';
import { createSound } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud, drawTitle, drawDock, drawSummary, drawPaused } from './hud.js';
import { applyShot } from './shots.js';
import { siteById } from './galaxy.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const W = canvas.width;
const H = canvas.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shotNum = Number(params.get('shot') || 0) || 0;

const MODES = ['survey', 'contract', 'rush'];
let selectedMode = 0;
let world = createWorld(seed, MODES[selectedMode]);
const sound = createSound();
const input = createInput(canvas, { onClick: handleClick });

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function handleClick(x, y) {
  sound.unlock();
  if (world.phase === 'title') {
    // Clicking a mode card launches it.
    const card = Math.floor((y - 258) / 84);
    if (x > W / 2 - 330 && x < W / 2 + 330 && card >= 0 && card < 3) {
      selectedMode = card;
      startGame();
    }
    return;
  }
  if (world.phase !== 'playing') return;
  // Convert the click to world coordinates and lock onto the nearest site.
  const scale = 0.55;
  const camX = world.ship.x - W / 2 / scale;
  const camY = world.ship.y - H / 2 / scale;
  const wx = camX + x / scale;
  const wy = camY + y / scale;
  let best = null;
  let bestD = 120;
  for (const site of ['port-meridian', 'thale', 'brume', 'ferrum-rock', 'cinder-flats', 'lantern-anchorage', 'vireo-prime', 'xeno-garden', 'relic-field', 'ice-shelf', 'far-beacon', 'pale-anomaly', 'hollow-comet', 'dust-ring']) {
    const s = siteById(site);
    const d = Math.hypot(s.x - wx, s.y - wy);
    if (d < bestD) { bestD = d; best = s; }
  }
  if (best) setNavTarget(world, best.id);
}

function startGame() {
  world = createWorld(seed, MODES[selectedMode]);
  world.phase = 'playing';
  sound.unlock();
  sound.chime();
  setStatus('Playing survey — W thrust, E scan, F harvest/dock.');
}

function togglePause() {
  if (world.phase === 'playing') { world.phase = 'paused'; sound.thrust(false); }
  else if (world.phase === 'paused') { world.phase = 'playing'; }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;

  // Edge-triggered actions.
  if (input.take('mute')) {
    const muted = sound.toggleMute();
    setStatus(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (world.phase === 'title') {
    if (input.take('mode1')) selectedMode = 0;
    if (input.take('mode2')) selectedMode = 1;
    if (input.take('mode3')) selectedMode = 2;
    if (input.take('confirm')) startGame();
  } else if (world.phase === 'playing') {
    if (input.take('pause')) togglePause();
    if (input.take('scan')) { if (startScan(world)) sound.ping(); }
    if (input.take('act')) {
      const near = nearestSite(world, 260);
      if (near && near.kind === 'station') { if (dock(world)) sound.coin(); }
      else if (harvest(world)) { sound.coin(); }
    }
    if (input.take('jump')) jump(world);
  } else if (world.phase === 'paused') {
    if (input.take('pause')) togglePause();
  } else if (world.phase === 'docked') {
    if (input.take('escape') || input.take('act')) undock(world);
  } else if (world.phase === 'summary') {
    if (input.take('confirm')) {
      world = createWorld(seed, MODES[selectedMode]);
      world.phase = 'title';
    }
  }

  // Continuous simulation — frozen for staged screenshots (?shot=), so the
  // scene the shot stages is the scene the capture shows.
  if (world.phase === 'playing' && !shotNum) {
    const before = world.discoveries.length;
    step(world, input.keys, dt);
    sound.thrust(world.ship.thrusting);
    if (world.discoveries.length > before) sound.chime();
    if (world.ship.hull <= 0) sound.thud();
  }

  // Render.
  if (world.phase === 'title') {
    drawTitle(ctx, world, W, H, selectedMode);
  } else if (world.phase === 'summary') {
    drawSummary(ctx, world, W, H);
  } else {
    drawWorld(ctx, world, { w: W, h: H, scale: 0.55 });
    drawHud(ctx, world, W, H);
    if (world.phase === 'docked') drawDock(ctx, world, W, H);
    if (world.phase === 'paused') drawPaused(ctx, W, H);
  }

  if (shotNum && !frame.shotReady) {
    frame.frames = (frame.frames || 0) + 1;
    if (frame.frames > 30) {
      frame.shotReady = true;
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(frame);
}
frame.last = performance.now();

// Expose the live game for the browser tests (and curious pilots).
window.__game = {
  get world() { return world; },
  get phase() { return world.phase; },
  start: startGame,
};

// A staged screenshot scene starts playing immediately, no title screen.
if (shotNum) {
  if (applyShot(world, shotNum)) {
    setStatus(`Screenshot scene ${shotNum} — staged render of the real game.`);
    window.__shotReady = false;
  } else {
    setStatus('Unknown ?shot= scene. Try 1–4.');
  }
} else {
  const saved = loadWorld();
  if (saved && saved.scanned.length > 0) {
    setStatus(`Save found: ${saved.scanned.length} sites charted, score ${saved.earned}. Press SPACE to launch a fresh survey.`);
  } else {
    setStatus('EMBERLIGHT SURVEY — press SPACE or click a mode to launch.');
  }
}

document.title = 'Emberlight Survey — Chart the Kestrel Reach';
requestAnimationFrame(frame);
