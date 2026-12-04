// EMBERLIGHT SURVEY — tuning numbers and palette.
// One place for every magic number so balancing is a one-line change.

export const MAP_W = 9600;
export const MAP_H = 6400;

export const SOL_SECONDS = 40; // one in-game sol lasts 40 real seconds
export const SURVEY_SOLS = 12; // Survey mode ends after 12 sols
export const RUSH_SECONDS = 360; // Rush mode: 6-minute timed score run
export const CONTRACT_SOLS = 12; // Contract Run also ends at Sol 12

export const SHIP_ACCEL = 260; // thrust acceleration, units / s^2
export const SHIP_MAX_SPEED = 430;
export const SHIP_TURN = 3.4; // radians / s
export const SHIP_DRAG = 0.12; // velocity damping / s
export const SHIP_BRAKE = 320; // brake deceleration, units / s^2
export const FUEL_BURN = 2.2; // fuel per second of thrust
export const FUEL_START = 100;
export const HULL_START = 100;
export const CREDITS_START = 120;
export const CARGO_CAP = 40; // total cargo units the hold can carry

export const SCAN_RANGE = 260; // must be this close to scan a site
export const SCAN_TIME = 3; // seconds a scan takes
export const HARVEST_RANGE = 220;
export const HARVEST_COOLDOWN = 1.2; // seconds between harvests
export const DOCK_RANGE = 260;
export const JUMP_RANGE = 420; // must be this close to the wormhole gate
export const NAV_STOP = 150; // autopilot stops thrusting this close

export const FUEL_PRICE = 0.5; // credits per unit of fuel
export const REPAIR_PRICE = 1; // credits per point of hull

export const PRICES = {
  FERRUM: 12,
  ICE: 10,
  HELIUM3: 18,
  XENOFLORA: 25,
  RELIC: 60,
  DATA: 45,
};

export const RESOURCE_NAMES = {
  FERRUM: 'Ferrum',
  ICE: 'Ice',
  HELIUM3: 'Helium-3',
  XENOFLORA: 'Xenoflora',
  RELIC: 'Relic shards',
  DATA: 'Data cores',
};

export const PALETTE = {
  bg: '#05070f',
  panel: 'rgba(10, 16, 32, 0.82)',
  panelBorder: '#2a3f66',
  text: '#dfe8ff',
  dim: '#8fa3c8',
  accent: '#ffb454',
  good: '#7dff9e',
  warn: '#ffcf5c',
  bad: '#ff6b6b',
  scan: '#6be8ff',
  ship: '#ffd27d',
};
