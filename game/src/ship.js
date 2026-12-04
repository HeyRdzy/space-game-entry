// Ship physics: thrust, steering, braking, drag and fuel burn.
// Pure math — no DOM, no canvas — so the world tests can drive it directly.

import {
  SHIP_ACCEL, SHIP_MAX_SPEED, SHIP_TURN, SHIP_DRAG, SHIP_BRAKE,
  FUEL_BURN, NAV_STOP,
} from './config.js';

export function createShip(x, y, angle) {
  return { x, y, vx: 0, vy: 0, angle, fuel: 100, hull: 100, thrusting: false };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// input: { thrust, left, right, brake } held keys, plus navTarget {x,y}|null
// for autopilot. Returns nothing; mutates the ship in place.
export function stepShip(ship, input, dt, navTarget) {
  ship.thrusting = false;
  let wantThrust = !!input.thrust;
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;

  if (navTarget) {
    const dx = navTarget.x - ship.x;
    const dy = navTarget.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const want = Math.atan2(dy, dx);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    steer = diff > 0.08 ? 1 : diff < -0.08 ? -1 : 0;
    // Thrust only once roughly lined up, and stop when close. Brake early
    // when the ship is too fast to stop at the target: arriving at 400 u/s
    // just blows past it and the autopilot has to turn the whole skiff.
    const speed = shipSpeed(ship);
    if (dist <= NAV_STOP) {
      // Ease to a stop near the target instead of orbiting it forever.
      ship.vx *= Math.max(0, 1 - 3 * dt);
      ship.vy *= Math.max(0, 1 - 3 * dt);
    } else if (speed > Math.max(60, dist * 0.55)) {
      ship.vx *= Math.max(0, 1 - 2.5 * dt);
      ship.vy *= Math.max(0, 1 - 2.5 * dt);
    } else {
      wantThrust = Math.abs(diff) < 0.6;
    }
  }

  ship.angle += steer * SHIP_TURN * dt;

  if (input.brake) {
    const sp = shipSpeed(ship);
    if (sp > 0) {
      const cut = Math.min(sp, SHIP_BRAKE * dt);
      ship.vx -= (ship.vx / sp) * cut;
      ship.vy -= (ship.vy / sp) * cut;
    }
  }

  if (wantThrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP_ACCEL * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_ACCEL * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN * dt);
    ship.thrusting = true;
  }

  // Gentle drag keeps the skiff from drifting forever.
  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  const sp = shipSpeed(ship);
  if (sp > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / sp) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / sp) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
}
