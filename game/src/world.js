// EMBERLIGHT SURVEY — world state and rules. Pure logic: no DOM, no canvas,
// so the headless world tests drive the real game through this module.
//
// The loop is a bet on fuel and time: thrust burns fuel, fuel costs credits,
// credits come from selling cargo, and the far systems pay five times the
// inner ones. Every scan can change the route — scan the Pale Anomaly and
// the Long Door wormhole opens, cutting the nine-minute burn to the Far
// Beacon down to forty seconds.

import {
  MAP_W, MAP_H, SOL_SECONDS, SURVEY_SOLS, RUSH_SECONDS,
  FUEL_PRICE, REPAIR_PRICE, CARGO_CAP, SCAN_RANGE, SCAN_TIME,
  HARVEST_RANGE, HARVEST_COOLDOWN, DOCK_RANGE, JUMP_RANGE, NAV_STOP, PRICES,
} from './config.js';
import { makeRng } from './random.js';
import {
  SITES, DISCOVERIES, CONTRACTS, RADIO, BELTS, EVENT_TYPES,
  WORMHOLE_GATE, WORMHOLE_EXIT, siteById, discoveriesForSite,
} from './galaxy.js';
import { createShip, stepShip } from './ship.js';

const SAVE_KEY = 'emberlight-save-v1';
const BEST_KEY = 'emberlight-best-v1';

// In Node there is no localStorage; a module-level map keeps save/load
// working for the headless tests without touching the real API.
const memoryStore = new Map();
function storage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}
function storeGet(key) {
  const s = storage();
  if (s) { try { return s.getItem(key); } catch { return null; } }
  return memoryStore.has(key) ? memoryStore.get(key) : null;
}
function storeSet(key, value) {
  const s = storage();
  if (s) { try { s.setItem(key, value); return; } catch { /* fall through */ } }
  memoryStore.set(key, value);
}

export function cargoTotal(world) {
  return Object.values(world.cargo).reduce((a, b) => a + b, 0);
}

export function computeScore(world) {
  const done = world.contracts.filter((c) => c.done).length;
  return world.earned + world.discoveries.length * 150 + done * 400
    + world.scanned.length * 50 + world.bonusScore;
}

export function createWorld(seed, mode) {
  const rng = makeRng(seed);
  const richness = {};
  for (const s of SITES) richness[s.id] = s.richness;
  const world = {
    seed, mode, rng,
    phase: 'title', // title | playing | paused | docked | summary
    time: 0, sol: 1,
    ship: createShip(1700, 1300, -Math.PI / 2),
    cargo: { FERRUM: 0, ICE: 0, HELIUM3: 0, XENOFLORA: 0, RELIC: 0, DATA: 0 },
    sold: { FERRUM: 0, ICE: 0, HELIUM3: 0, XENOFLORA: 0, RELIC: 0, DATA: 0 },
    credits: 120, earned: 0, bonusScore: 0,
    scanned: [], discoveries: [], thorough: [],
    contracts: CONTRACTS.map((c) => ({ id: c.id, done: false })),
    richness,
    navTarget: null, // { x, y, siteId } | null
    scan: null, // { siteId, progress }
    harvestCooldown: 0,
    wormhole: { active: false },
    cacheSite: null,
    fuelPriceMult: 1, fuelScarcityUntil: 0,
    fuelDiscount: false, repairDiscount: false, flareWarning: false,
    race: null, // { until }
    pending: [], // { type, at }
    nextEventAt: 25 + rng.next() * 15,
    lastEvent: null, inBelt: false,
    warnedFuel: false, warnedHull: false,
    log: [], banner: null, dockedAt: null,
    particles: [],
    stats: { distance: 0, harvests: 0, scans: 0 },
    endReason: '',
    best: Number(storeGet(BEST_KEY) || 0) || 0,
  };
  log(world, 'SSV Emberlight cleared Port Meridian. The Reach is yours, Rook.');
  log(world, RADIO.start[seed % RADIO.start.length]);
  return world;
}

export function log(world, text) {
  world.log.push({ t: world.time, text });
  if (world.log.length > 40) world.log.shift();
}

export function showBanner(world, title, sub, seconds = 4) {
  world.banner = { title, sub, until: world.time + seconds };
}

function radio(world, lines) {
  log(world, '📻 ' + lines[Math.floor(world.rng.next() * lines.length)]);
}

export function nearestSite(world, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of SITES) {
    const d = Math.hypot(s.x - world.ship.x, s.y - world.ship.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

function siteDiscoveredCount(world, siteId) {
  return world.discoveries.filter((id) => {
    const d = DISCOVERIES.find((x) => x.id === id);
    return d && d.site === siteId;
  }).length;
}

function applyEffect(world, discovery) {
  const e = discovery.effect;
  if (!e) return;
  if (e.kind === 'credits') {
    world.credits += e.amount; world.earned += e.amount;
  } else if (e.kind === 'fuel') {
    world.ship.fuel = Math.min(100, world.ship.fuel + e.amount);
  } else if (e.kind === 'score') {
    world.bonusScore += e.amount;
  } else if (e.kind === 'rich') {
    world.richness[e.site] = Math.min(8, (world.richness[e.site] || 0) + e.amount);
  } else if (e.kind === 'wormhole') {
    world.wormhole.active = true;
    radio(world, RADIO.wormhole);
    log(world, 'The Long Door is open. Press G near the gate to cross to the Far Beacon.');
  } else if (e.kind === 'fuel-discount') {
    world.fuelDiscount = true;
  } else if (e.kind === 'repair-discount') {
    world.repairDiscount = true;
  } else if (e.kind === 'flare-warning') {
    world.flareWarning = true;
  }
}

function grantDiscovery(world, site) {
  const remaining = discoveriesForSite(site.id)
    .filter((d) => !world.discoveries.includes(d.id));
  if (remaining.length === 0) {
    if (!world.thorough.includes(site.id)) {
      world.thorough.push(site.id);
      world.bonusScore += 25;
      log(world, `Thorough survey of ${site.name}: +25. Nothing new, but the chart is cleaner.`);
    } else {
      log(world, `Nothing new at ${site.name}. The chart already holds it all.`);
    }
    return null;
  }
  const d = remaining[0];
  world.discoveries.push(d.id);
  applyEffect(world, d);
  showBanner(world, d.name.toUpperCase(), d.text);
  log(world, `Discovery — ${d.name}: ${d.text}`);
  radio(world, RADIO.discovery);
  return d;
}

export function startScan(world) {
  if (world.phase !== 'playing' || world.scan) return false;
  const site = nearestSite(world, SCAN_RANGE);
  if (!site) { log(world, 'No site in scan range. Fly closer — the ring must touch it.'); return false; }
  world.scan = { siteId: site.id, progress: 0 };
  log(world, `Scanning ${site.name}… hold position.`);
  return true;
}

function completeScan(world) {
  const site = siteById(world.scan.siteId);
  world.scan = null;
  world.stats.scans += 1;
  if (!world.scanned.includes(site.id)) world.scanned.push(site.id);
  grantDiscovery(world, site);
  if (world.cacheSite === site.id) {
    world.cacheSite = null;
    world.credits += 120; world.earned += 120;
    log(world, 'Pirate cache cracked open: +120 credits of unmarked salvage.');
  }
  checkContracts(world);
  if (world.race && site.id === 'far-beacon' && world.time <= world.race.until) {
    world.bonusScore += 250;
    world.race = null;
    showBanner(world, 'BEACON RACE WON', '+250 — the Far Beacon is yours with time to spare.');
    log(world, 'Beacon race won: +250. Voss is already telling the story in the mess hall.');
  }
}

export function harvest(world) {
  if (world.phase !== 'playing' || world.harvestCooldown > 0) return false;
  const site = nearestSite(world, HARVEST_RANGE);
  if (!site || !site.resource) { log(world, 'Nothing to harvest here.'); return false; }
  const have = world.richness[site.id] || 0;
  if (have <= 0) { log(world, `${site.name} is tapped out. Its richness is spent.`); return false; }
  const room = CARGO_CAP - cargoTotal(world);
  if (room <= 0) { log(world, 'Cargo hold is full. Sell at a station before harvesting more.'); return false; }
  const yield_ = Math.min(have, room);
  world.cargo[site.resource] += yield_;
  world.richness[site.id] = have - 1;
  world.harvestCooldown = HARVEST_COOLDOWN;
  world.stats.harvests += 1;
  world.particles.push({ x: site.x, y: site.y, life: 0.8, kind: 'harvest' });
  log(world, `Harvested ${yield_} ${site.resource} at ${site.name}. Hold: ${cargoTotal(world)}/${CARGO_CAP}.`);
  checkContracts(world);
  return true;
}

export function dock(world) {
  if (world.phase !== 'playing') return false;
  const site = nearestSite(world, DOCK_RANGE);
  if (!site || site.kind !== 'station') { log(world, 'No station in dock range.'); return false; }
  world.phase = 'docked';
  world.dockedAt = site.id;
  world.navTarget = null;
  // Sell everything in the hold.
  let sale = 0;
  for (const res of Object.keys(world.cargo)) {
    const qty = world.cargo[res];
    if (qty > 0) {
      world.sold[res] += qty;
      sale += qty * PRICES[res];
      world.cargo[res] = 0;
    }
  }
  world.credits += sale; world.earned += sale;
  // Refuel as far as credits allow, then repair the same way.
  const fuelUnit = FUEL_PRICE * world.fuelPriceMult * (world.fuelDiscount ? 0.8 : 1);
  const fuelNeed = 100 - world.ship.fuel;
  const fuelBuy = Math.min(fuelNeed, Math.floor(world.credits / fuelUnit));
  world.ship.fuel += fuelBuy;
  world.credits -= Math.round(fuelBuy * fuelUnit * 100) / 100;
  const repairUnit = REPAIR_PRICE * (world.repairDiscount ? 0.8 : 1);
  const hullNeed = 100 - world.ship.hull;
  const hullBuy = Math.min(hullNeed, Math.floor(world.credits / repairUnit));
  world.ship.hull += hullBuy;
  world.credits -= Math.round(hullBuy * repairUnit * 100) / 100;
  radio(world, RADIO.dock);
  log(world, `Docked at ${site.name}: sold cargo for ${sale} cr, refuelled ${fuelBuy}, repaired ${hullBuy}.`);
  checkContracts(world);
  return true;
}

export function undock(world) {
  if (world.phase !== 'docked') return false;
  world.phase = 'playing';
  world.dockedAt = null;
  log(world, 'Undocked. The Reach is waiting.');
  return true;
}

export function jump(world) {
  if (world.phase !== 'playing' || !world.wormhole.active) return false;
  const gateD = Math.hypot(WORMHOLE_GATE.x - world.ship.x, WORMHOLE_GATE.y - world.ship.y);
  const beacon = siteById('far-beacon');
  const beaconD = Math.hypot(beacon.x - world.ship.x, beacon.y - world.ship.y);
  if (gateD < JUMP_RANGE) {
    world.ship.x = WORMHOLE_EXIT.x; world.ship.y = WORMHOLE_EXIT.y;
    world.ship.vx *= 0.3; world.ship.vy *= 0.3;
    world.navTarget = null;
    log(world, 'Through the Long Door — the Far Beacon burns just ahead.');
    return true;
  }
  if (beaconD < JUMP_RANGE) {
    world.ship.x = WORMHOLE_GATE.x; world.ship.y = WORMHOLE_GATE.y;
    world.ship.vx *= 0.3; world.ship.vy *= 0.3;
    world.navTarget = null;
    log(world, 'Through the Long Door — back to the Pale Anomaly.');
    return true;
  }
  log(world, 'The Long Door only opens near its gate, or near the Far Beacon.');
  return false;
}

export function setNavTarget(world, siteId) {
  const site = siteById(siteId);
  if (!site) { world.navTarget = null; return false; }
  world.navTarget = { x: site.x, y: site.y, siteId: site.id };
  log(world, `Nav locked: ${site.name}. Autopilot will burn when lined up.`);
  return true;
}

export function checkContracts(world) {
  const doneNow = [];
  for (let i = 0; i < CONTRACTS.length; i++) {
    const def = CONTRACTS[i];
    const state = world.contracts[i];
    if (state.done) continue;
    // Contract Run is sequential: only the first open contract can close.
    if (world.mode === 'contract') {
      const firstOpen = world.contracts.findIndex((c) => !c.done);
      if (firstOpen !== i) continue;
    }
    if (def.check(world)) {
      state.done = true;
      world.credits += def.reward;
      world.earned += def.reward;
      showBanner(world, 'CONTRACT COMPLETE', `${def.name} — +${def.reward} credits.`);
      log(world, `Contract complete: ${def.name} (+${def.reward} cr).`);
      radio(world, RADIO.contract);
      doneNow.push(def.id);
    }
  }
  return doneNow;
}

function fireEvent(world) {
  let type = world.rng.pick(EVENT_TYPES);
  if (type === world.lastEvent) type = world.rng.pick(EVENT_TYPES);
  world.lastEvent = type;
  if (type === 'solar-flare') {
    radio(world, RADIO.flare);
    log(world, 'SOLAR FLARE in 5 seconds. Brace or dock.');
    world.pending.push({ type: 'flare-hit', at: world.time + 5 });
  } else if (type === 'pirate-cache') {
    const candidates = SITES.filter((s) => s.kind !== 'station' && !world.scanned.includes(s.id));
    const site = candidates.length ? world.rng.pick(candidates) : world.rng.pick(SITES);
    world.cacheSite = site.id;
    log(world, `Voss: a pirate cache pinged near ${site.name}. Scan it and crack it open.`);
  } else if (type === 'comet-pass') {
    world.richness['hollow-comet'] = Math.min(8, (world.richness['hollow-comet'] || 0) + 2);
    log(world, 'A comet pass feeds the Hollow Comet. Its ice is richer now.');
  } else if (type === 'fuel-scarcity') {
    world.fuelPriceMult = 2;
    world.fuelScarcityUntil = world.time + 60;
    log(world, 'Fuel scarcity on the lanes: station fuel costs double for 60 seconds.');
  } else if (type === 'derelict-rescue') {
    world.credits += 80; world.earned += 80;
    log(world, 'Derelict rescue: you tow a stranded crew to Lantern Anchorage. +80 cr, and their thanks.');
  } else if (type === 'hull-breach') {
    world.ship.hull = Math.max(0, world.ship.hull - 10);
    log(world, 'Micrometeorite strike! Hull -10. The Reach does not forgive inattention.');
  } else if (type === 'beacon-race') {
    world.race = { until: world.time + 90 };
    radio(world, RADIO.race);
    log(world, 'BEACON RACE: reach the Far Beacon and scan it within 90 seconds for +250.');
  } else if (type === 'belt-warning') {
    log(world, 'Voss: the belts between the systems chew up careless pilots. Fly around, not through.');
  }
}

function endSurvey(world, reason) {
  if (world.phase === 'summary') return;
  world.phase = 'summary';
  world.endReason = reason;
  const score = computeScore(world);
  if (score > world.best) {
    world.best = score;
    storeSet(BEST_KEY, String(score));
  }
  radio(world, RADIO.end);
  log(world, `${reason} Final score: ${score}.`);
  saveWorld(world);
}

export function step(world, input, dt) {
  if (world.phase !== 'playing') return;
  world.time += dt;
  world.sol = 1 + Math.floor(world.time / SOL_SECONDS);

  // Mode clocks.
  if (world.mode === 'rush' && world.time >= RUSH_SECONDS) {
    endSurvey(world, 'Rush over — six minutes on the clock, spent.');
    return;
  }
  if ((world.mode === 'survey' || world.mode === 'contract') && world.sol > SURVEY_SOLS) {
    endSurvey(world, 'Survey complete — 12 sols charted, the Reach mapped.');
    return;
  }
  if (world.mode === 'contract' && world.contracts.every((c) => c.done)) {
    endSurvey(world, 'All six contracts closed. The Office is very pleased.');
    return;
  }

  // Fuel scarcity expires on its own.
  if (world.fuelPriceMult > 1 && world.time > world.fuelScarcityUntil) {
    world.fuelPriceMult = 1;
    log(world, 'Fuel prices are back to normal on the lanes.');
  }

  // Pending timed effects (solar flare impact).
  for (let i = world.pending.length - 1; i >= 0; i--) {
    const p = world.pending[i];
    if (world.time >= p.at) {
      world.pending.splice(i, 1);
      if (p.type === 'flare-hit') {
        if (world.flareWarning) {
          world.flareWarning = false;
          log(world, 'Solar flare washed over you — your Brume charts kept the hull safe.');
        } else if (world.phase === 'docked' || world.dockedAt) {
          log(world, 'Solar flare broke on the station shields. Not a scratch.');
        } else {
          world.ship.hull = Math.max(0, world.ship.hull - 8);
          log(world, 'Solar flare hit the hull: -8. The lights flicker, then hold.');
        }
      }
    }
  }

  // Beacon race clock.
  if (world.race && world.time > world.race.until) {
    world.race = null;
    log(world, 'Beacon race lost — the ninety seconds ran out in the dark.');
  }

  // Random events on a slow drumbeat.
  if (world.time >= world.nextEventAt) {
    fireEvent(world);
    world.nextEventAt = world.time + 30 + world.rng.next() * 20;
  }

  // Fly the ship.
  const before = { x: world.ship.x, y: world.ship.y };
  stepShip(world.ship, input, dt, world.navTarget);
  world.stats.distance += Math.hypot(world.ship.x - before.x, world.ship.y - before.y);
  world.ship.x = Math.max(0, Math.min(MAP_W, world.ship.x));
  world.ship.y = Math.max(0, Math.min(MAP_H, world.ship.y));
  if (world.ship.thrusting) {
    world.particles.push({ x: world.ship.x, y: world.ship.y, life: 0.4, kind: 'engine' });
  }
  for (let i = world.particles.length - 1; i >= 0; i--) {
    world.particles[i].life -= dt;
    if (world.particles[i].life <= 0) world.particles.splice(i, 1);
  }
  if (world.particles.length > 120) world.particles.splice(0, world.particles.length - 120);

  // Arriving at the nav target clears it — but only once the skiff is
  // actually slow enough to stay there, not while blowing past at speed.
  if (world.navTarget) {
    const d = Math.hypot(world.navTarget.x - world.ship.x, world.navTarget.y - world.ship.y);
    const sp = Math.hypot(world.ship.vx, world.ship.vy);
    if (d < NAV_STOP * 0.8 && sp < 80) {
      const site = siteById(world.navTarget.siteId);
      log(world, `Arrived at ${site ? site.name : 'destination'}.`);
      world.navTarget = null;
    }
  }

  // Scan progress.
  if (world.scan) {
    world.scan.progress += dt / SCAN_TIME;
    if (world.scan.progress >= 1) completeScan(world);
  }
  if (world.harvestCooldown > 0) world.harvestCooldown -= dt;

  // Asteroid belts chew hull.
  let inBelt = false;
  for (const b of BELTS) {
    if (Math.hypot(b.x - world.ship.x, b.y - world.ship.y) < b.r) { inBelt = true; break; }
  }
  if (inBelt) {
    if (!world.inBelt) log(world, 'Asteroid belt! Rocks on all sides — hull taking hits. Get clear.');
    world.ship.hull = Math.max(0, world.ship.hull - 2 * dt);
    world.inBelt = true;
  } else {
    world.inBelt = false;
  }

  // Low fuel / hull warnings, once each until the situation improves.
  if (world.ship.fuel < 20 && !world.warnedFuel) {
    world.warnedFuel = true;
    radio(world, RADIO.lowFuel);
  } else if (world.ship.fuel >= 25) {
    world.warnedFuel = false;
  }
  if (world.ship.hull < 30 && !world.warnedHull) {
    world.warnedHull = true;
    radio(world, RADIO.lowHull);
  } else if (world.ship.hull >= 40) {
    world.warnedHull = false;
  }

  // Hull zero ends the run.
  if (world.ship.hull <= 0) {
    endSurvey(world, 'The Emberlight broke up in the dark. The chart ends here.');
    return;
  }

  // Autosave every ten seconds of play.
  if (Math.floor(world.time) % 10 === 0 && Math.floor(world.time - dt) % 10 !== 0) {
    saveWorld(world);
  }
}

// ---- save / load ----

export function saveWorld(world) {
  const data = {
    v: 1, mode: world.mode, seed: world.seed, time: world.time,
    ship: { x: world.ship.x, y: world.ship.y, vx: world.ship.vx, vy: world.ship.vy, angle: world.ship.angle, fuel: world.ship.fuel, hull: world.ship.hull },
    cargo: world.cargo, sold: world.sold, credits: world.credits, earned: world.earned,
    bonusScore: world.bonusScore, scanned: world.scanned, discoveries: world.discoveries,
    contracts: world.contracts, richness: world.richness,
    wormholeActive: world.wormhole.active, best: world.best,
  };
  storeSet(SAVE_KEY, JSON.stringify(data));
  return data;
}

export function loadWorld() {
  const raw = storeGet(SAVE_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (data.v !== 1) return null;
    const world = createWorld(data.seed, data.mode);
    world.time = data.time;
    world.sol = 1 + Math.floor(data.time / SOL_SECONDS);
    Object.assign(world.ship, data.ship);
    world.cargo = data.cargo; world.sold = data.sold;
    world.credits = data.credits; world.earned = data.earned;
    world.bonusScore = data.bonusScore;
    world.scanned = data.scanned; world.discoveries = data.discoveries;
    world.contracts = data.contracts; world.richness = data.richness;
    world.wormhole.active = !!data.wormholeActive;
    world.best = data.best || world.best;
    world.phase = 'playing';
    return world;
  } catch {
    return null;
  }
}
