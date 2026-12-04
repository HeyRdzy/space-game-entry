// Headless logic tests for EMBERLIGHT SURVEY — the real world.step,
// the real actions, no browser. Run: node test-world.mjs
// Exit 0 when every check passes, 1 otherwise.

import {
  createWorld, step, startScan, harvest, dock, jump, setNavTarget,
  checkContracts, computeScore, saveWorld, loadWorld, cargoTotal,
} from './game/src/world.js';
import { siteById } from './game/src/galaxy.js';

let pass = 0;
let fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass += 1; console.log(`PASS ${name}`); }
  else { fail += 1; console.log(`FAIL ${name} ${detail}`); }
}

function fresh(mode = 'survey') {
  const w = createWorld(7, mode);
  w.phase = 'playing';
  return w;
}

function place(w, siteId) {
  const s = siteById(siteId);
  w.ship.x = s.x; w.ship.y = s.y; w.ship.vx = 0; w.ship.vy = 0;
}

function scanSite(w, siteId) {
  place(w, siteId);
  startScan(w);
  for (let i = 0; i < 35; i++) step(w, {}, 0.1);
}

const idle = {};

// 1 — a fresh survey starts with full tanks and the opening stake.
{
  const w = fresh();
  check('1 fresh survey state', w.mode === 'survey' && w.sol === 1 && w.ship.fuel === 100
    && w.ship.hull === 100 && w.credits === 120, JSON.stringify({ sol: w.sol, fuel: w.ship.fuel }));
}
// 2 — thrust moves the ship and burns fuel.
{
  const w = fresh();
  const y0 = w.ship.y;
  step(w, { thrust: true }, 1);
  check('2 thrust moves + burns fuel', w.ship.y < y0 && w.ship.fuel < 100,
    `y ${y0} -> ${w.ship.y}, fuel ${w.ship.fuel}`);
}
// 3 — drifting burns no fuel.
{
  const w = fresh();
  step(w, {}, 1);
  check('3 no thrust, no fuel burn', w.ship.fuel === 100, `fuel ${w.ship.fuel}`);
}
// 4 — the brake slows the ship.
{
  const w = fresh();
  step(w, { thrust: true }, 1);
  const fast = Math.hypot(w.ship.vx, w.ship.vy);
  step(w, { brake: true }, 1);
  const slow = Math.hypot(w.ship.vx, w.ship.vy);
  check('4 brake slows the ship', slow < fast, `${fast} -> ${slow}`);
}
// 5 — a scan completes and grants a discovery.
{
  const w = fresh();
  place(w, 'thale');
  check('5a scan starts in range', startScan(w) === true);
  for (let i = 0; i < 35; i++) step(w, {}, 0.1);
  check('5b scan completes + discovery', w.scan === null && w.discoveries.length === 1
    && w.scanned.includes('thale'), `discoveries ${w.discoveries.length}`);
}
// 6 — nothing to scan in deep space.
{
  const w = fresh();
  w.ship.x = 4800; w.ship.y = 3200;
  check('6 scan fails far from any site', startScan(w) === false);
}
// 7 — harvesting adds cargo.
{
  const w = fresh();
  place(w, 'ferrum-rock');
  check('7a harvest works', harvest(w) === true);
  check('7b cargo gained', w.cargo.FERRUM > 0, `FERRUM ${w.cargo.FERRUM}`);
}
// 8 — harvesting depletes a site.
{
  const w = fresh();
  place(w, 'ferrum-rock');
  const before = w.richness['ferrum-rock'];
  harvest(w);
  check('8 harvest depletes richness', w.richness['ferrum-rock'] < before,
    `${before} -> ${w.richness['ferrum-rock']}`);
}
// 9 — autopilot closes 1021 m to under 200 m.
{
  const w = fresh();
  const target = siteById('brume');
  w.ship.x = target.x - 1021; w.ship.y = target.y; w.ship.angle = 0;
  setNavTarget(w, 'brume');
  for (let i = 0; i < 300; i++) step(w, {}, 0.1);
  const d = Math.hypot(target.x - w.ship.x, target.y - w.ship.y);
  check('9 autopilot closes distance', d < 200, `distance ${Math.round(d)}`);
}
// 10 — docking sells cargo and refuels 40 -> 100.
{
  const w = fresh();
  place(w, 'port-meridian');
  w.cargo.FERRUM = 6; w.ship.fuel = 40; w.credits = 500;
  check('10a dock works', dock(w) === true);
  check('10b dock sells + refuels', w.cargo.FERRUM === 0 && w.ship.fuel === 100 && w.credits === 742,
    `cargo ${w.cargo.FERRUM}, fuel ${w.ship.fuel}, credits ${w.credits}`);
}
// 11 — FIRST LIGHT closes after three scans.
{
  const w = fresh();
  scanSite(w, 'thale'); scanSite(w, 'brume'); scanSite(w, 'ferrum-rock');
  check('11 first light closes', w.contracts[0].done === true
    && w.scanned.length === 3, `scanned ${w.scanned.length}`);
}
// 12 — FERRUM RUN closes after selling 6 Ferrum.
{
  const w = fresh();
  place(w, 'port-meridian');
  w.cargo.FERRUM = 6;
  dock(w);
  check('12 ferrum run closes', w.contracts[1].done === true && w.sold.FERRUM === 6);
}
// 13 — PALE ANOMALY contract closes on scanning the anomaly.
{
  const w = fresh();
  scanSite(w, 'pale-anomaly');
  check('13 pale anomaly contract closes', w.contracts[2].done === true);
}
// 14 — scanning the anomaly opens the wormhole.
{
  const w = fresh();
  scanSite(w, 'pale-anomaly');
  check('14 wormhole opens on anomaly scan', w.wormhole.active === true);
}
// 15 — the wormhole jump lands by the Far Beacon.
{
  const w = fresh();
  w.wormhole.active = true;
  w.ship.x = 4400; w.ship.y = 5350;
  const beacon = siteById('far-beacon');
  check('15a jump works', jump(w) === true);
  const d = Math.hypot(beacon.x - w.ship.x, beacon.y - w.ship.y);
  check('15b jump lands by the beacon', d < 500, `distance ${Math.round(d)}`);
}
// 16 — save/load round-trip keeps score and discoveries.
{
  const w = fresh();
  w.earned = 475;
  w.discoveries = ['d-charter', 'd-tides', 'd-storm-eye'];
  w.scanned = ['port-meridian', 'thale'];
  w.contracts[0].done = true;
  const before = computeScore(w);
  saveWorld(w);
  const loaded = loadWorld();
  check('16 save/load round-trip', loaded !== null && computeScore(loaded) === before
    && loaded.discoveries.length === 3, `score ${loaded && computeScore(loaded)} vs ${before}`);
}
// 17 — Contract Run is sequential: later contracts wait their turn.
{
  const w = fresh('contract');
  w.sold.FERRUM = 6;
  checkContracts(w);
  check('17a later contract waits', w.contracts[1].done === false);
  scanSite(w, 'thale'); scanSite(w, 'brume'); scanSite(w, 'ferrum-rock');
  checkContracts(w);
  check('17b first contract opens the next', w.contracts[0].done === true && w.contracts[1].done === true);
}
// 18 — Rush ends when its six minutes run out.
{
  const w = fresh('rush');
  w.time = 359;
  step(w, {}, 2);
  check('18 rush ends at 360s', w.phase === 'summary', `phase ${w.phase}`);
}
// 19 — Survey ends after Sol 12.
{
  const w = fresh('survey');
  w.time = 479;
  step(w, {}, 2);
  check('19 survey ends after sol 12', w.phase === 'summary', `phase ${w.phase} sol ${w.sol}`);
}
// 20 — an asteroid belt damages the hull.
{
  const w = fresh();
  w.ship.x = 4500; w.ship.y = 1600;
  step(w, {}, 2);
  check('20 belt damages hull', w.ship.hull < 100, `hull ${w.ship.hull}`);
}
// 21 — a solar flare hit damages the hull.
{
  const w = fresh();
  w.pending.push({ type: 'flare-hit', at: w.time + 0.1 });
  step(w, {}, 0.5);
  check('21 flare hit damages hull', w.ship.hull === 92, `hull ${w.ship.hull}`);
}
// 22 — a pirate cache pays 120 credits on scan.
{
  const w = fresh();
  w.cacheSite = 'thale';
  scanSite(w, 'thale');
  check('22 pirate cache pays out', w.credits === 240, `credits ${w.credits}`);
}
// 23 — fuel scarcity ends and prices return to normal.
{
  const w = fresh();
  w.fuelPriceMult = 2;
  w.fuelScarcityUntil = w.time + 0.5;
  step(w, {}, 1);
  check('23 fuel scarcity expires', w.fuelPriceMult === 1);
}
// 24 — a full hold blocks harvesting.
{
  const w = fresh();
  place(w, 'ferrum-rock');
  w.cargo.FERRUM = 40;
  check('24 full hold blocks harvest', harvest(w) === false && cargoTotal(w) === 40);
}
// 25 — re-scanning a fully charted site grants nothing new.
{
  const w = fresh();
  scanSite(w, 'thale'); scanSite(w, 'thale'); scanSite(w, 'thale');
  check('25 re-scan grants nothing new', w.discoveries.length === 2, `discoveries ${w.discoveries.length}`);
}
// 26 — docking repairs the hull for credits.
{
  const w = fresh();
  place(w, 'port-meridian');
  w.ship.fuel = 100; w.ship.hull = 50; w.credits = 500;
  dock(w);
  check('26 dock repairs hull', w.ship.hull === 100 && w.credits === 450,
    `hull ${w.ship.hull}, credits ${w.credits}`);
}
// 27 — a discovery raises the score.
{
  const w = fresh();
  const before = computeScore(w);
  scanSite(w, 'thale');
  check('27 discovery raises score', computeScore(w) > before, `${before} -> ${computeScore(w)}`);
}

console.log(`\ntest-world: ${pass} passed, ${fail} failed (27 checks)`);
process.exit(fail === 0 ? 0 : 1);
