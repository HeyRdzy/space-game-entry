// Staged screenshot scenes (?shot=1..4). Each scene sets up real world state
// — the ship, cargo, scans and banners come from the game's own rules —
// then the main loop renders it. No compositing, no borrowed images.

import { SITES, siteById } from './galaxy.js';
import { setNavTarget, showBanner, log, computeScore } from './world.js';

function scanSite(world, siteId) {
  if (!world.scanned.includes(siteId)) world.scanned.push(siteId);
}

function grantDiscoveryId(world, id) {
  if (!world.discoveries.includes(id)) world.discoveries.push(id);
}

function fillLog(world, lines) {
  for (const line of lines) log(world, line);
}

// 1 — cover: mid-map, ship near Thale, HUD full, cargo and contracts visible.
function shotCover(world) {
  world.phase = 'playing';
  // Between Port Meridian, Thale and Brume, so three sites share the frame.
  world.ship.x = 1650; world.ship.y = 1850;
  world.ship.angle = -0.5;
  world.cargo = { FERRUM: 6, ICE: 4, HELIUM3: 0, XENOFLORA: 0, RELIC: 0, DATA: 2 };
  world.credits = 340; world.earned = 220;
  scanSite(world, 'port-meridian'); scanSite(world, 'thale');
  scanSite(world, 'brume'); scanSite(world, 'ferrum-rock');
  grantDiscoveryId(world, 'd-charter'); grantDiscoveryId(world, 'd-tides');
  grantDiscoveryId(world, 'd-storm-eye'); grantDiscoveryId(world, 'd-vein');
  world.contracts[0].done = true;
  world.time = 132;
  setNavTarget(world, 'brume');
  fillLog(world, [
    'Discovery — Storm Eye of Brume: Inside the eye it is calm, and the helium is thick as soup.',
    'Harvested 4 Ferrum at Ferrum Rock. Hold: 10/40.',
    'Contract complete: FIRST LIGHT (+150 cr).',
    'Nav locked: Brume. Autopilot will burn when lined up.',
  ]);
}

// 2 — scan: scan ring on Brume plus the discovery banner.
function shotScan(world) {
  world.phase = 'playing';
  // Close on Brume so the scan ring fills the frame.
  world.ship.x = 2350; world.ship.y = 2150;
  world.ship.angle = 0.6;
  world.cargo = { FERRUM: 4, ICE: 0, HELIUM3: 3, XENOFLORA: 0, RELIC: 0, DATA: 0 };
  world.credits = 210; world.earned = 90;
  scanSite(world, 'port-meridian'); scanSite(world, 'thale'); scanSite(world, 'ferrum-rock');
  grantDiscoveryId(world, 'd-charter'); grantDiscoveryId(world, 'd-tides'); grantDiscoveryId(world, 'd-vein');
  world.time = 210;
  world.scan = { siteId: 'brume', progress: 0.62 };
  showBanner(world, 'STORM EYE OF BRUME', 'Inside the eye it is calm, and the helium is thick as soup.', 600);
  fillLog(world, [
    'Scanning Brume… hold position.',
    'Voss: the Office just sat up. Keep scanning, whatever that was.',
  ]);
}

// 3 — far: the Pale Belt, Far Beacon, Pale Anomaly and the open Long Door.
function shotFar(world) {
  world.phase = 'playing';
  world.ship.x = 4580; world.ship.y = 4900;
  world.ship.angle = 1.35;
  world.cargo = { FERRUM: 0, ICE: 6, HELIUM3: 0, XENOFLORA: 5, RELIC: 2, DATA: 0 };
  world.credits = 610; world.earned = 490;
  for (const id of ['port-meridian', 'thale', 'brume', 'ferrum-rock', 'lantern-anchorage', 'vireo-prime', 'xeno-garden', 'pale-anomaly']) {
    scanSite(world, id);
  }
  for (const id of ['d-charter', 'd-tides', 'd-storm-eye', 'd-vein', 'd-lantern', 'd-bloom', 'd-spores', 'd-long-door']) {
    grantDiscoveryId(world, id);
  }
  world.wormhole.active = true;
  world.contracts[0].done = true; world.contracts[1].done = true; world.contracts[2].done = true;
  world.time = 402;
  setNavTarget(world, 'far-beacon');
  fillLog(world, [
    'Discovery — The Long Door: The anomaly is a door, and it is open.',
    'Voss: ...Rook, did the anomaly just open? Say again. The Long Door is OPEN?',
    'The Long Door is open. Press G near the gate to cross to the Far Beacon.',
    'Nav locked: Far Beacon. Autopilot will burn when lined up.',
  ]);
}

// 4 — end: contract-complete summary with all six contracts ticked.
function shotEnd(world) {
  world.phase = 'summary';
  world.time = 468;
  world.ship.x = 4700; world.ship.y = 5050;
  world.cargo = { FERRUM: 0, ICE: 0, HELIUM3: 0, XENOFLORA: 0, RELIC: 0, DATA: 0 };
  world.credits = 2140; world.earned = 2020;
  world.bonusScore = 480;
  for (const s of SITES) scanSite(world, s.id);
  for (const id of ['d-charter', 'd-ledger', 'd-tides', 'd-footfall', 'd-storm-eye', 'd-lightning', 'd-vein', 'd-rig', 'd-glass', 'd-lantern', 'd-logs', 'd-bloom', 'd-rings', 'd-spores', 'd-keeper', 'd-relic-bed', 'd-signal', 'd-blue-ice', 'd-far-light', 'd-beacon-code', 'd-long-door', 'd-whisper', 'd-comet-heart', 'd-choir']) {
    grantDiscoveryId(world, id);
  }
  for (const c of world.contracts) c.done = true;
  world.endReason = 'All six contracts closed. The Office is very pleased.';
  world.stats = { distance: 48210, harvests: 23, scans: 14 };
  world.best = computeScore(world);
  fillLog(world, [
    'Contract complete: CHART COMPLETE (+500 cr).',
    'All six contracts closed. The Office is very pleased.',
  ]);
}

export function applyShot(world, n) {
  if (n === 1) shotCover(world);
  else if (n === 2) shotScan(world);
  else if (n === 3) shotFar(world);
  else if (n === 4) shotEnd(world);
  else return false;
  return true;
}
