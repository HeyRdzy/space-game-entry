// Canvas rendering of the Reach: starfield, suns, sites, belts, the ship.
// Everything is drawn from world state — the screenshots are real renders
// of this code, staged only by choosing where the ship starts.

import { MAP_W, MAP_H, SCAN_RANGE } from './config.js';
import { mulberry32 } from './random.js';
import { SYSTEMS, SITES, BELTS, WORMHOLE_GATE, siteById } from './galaxy.js';

const STARS = [];
{
  const rng = mulberry32(20261204);
  for (let i = 0; i < 420; i++) {
    STARS.push({
      x: rng() * MAP_W, y: rng() * MAP_H,
      r: 0.6 + rng() * 1.6, a: 0.25 + rng() * 0.65,
      tw: rng() * Math.PI * 2,
    });
  }
}

const NEBULAE = [
  { x: 1500, y: 1200, r: 1500, color: 'rgba(70, 90, 180, 0.10)' },
  { x: 7200, y: 1500, r: 1700, color: 'rgba(40, 140, 90, 0.09)' },
  { x: 4700, y: 5200, r: 1900, color: 'rgba(150, 110, 220, 0.11)' },
  { x: 8500, y: 5500, r: 1400, color: 'rgba(200, 120, 60, 0.07)' },
];

const KIND_COLORS = {
  station: '#ffd27d', planet: '#7dc4ff', gas: '#e8b06a', rock: '#b8b0a4',
  ice: '#aee8ff', ruin: '#d8b4fe', beacon: '#ffe66d', anomaly: '#e8ddff',
  comet: '#cfe8ff', ring: '#ffb454',
};

function circle(ctx, x, y, r, fill, stroke = null) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

export function drawWorld(ctx, world, view) {
  const { w, h, scale } = view;
  const camX = world.ship.x - w / 2 / scale;
  const camY = world.ship.y - h / 2 / scale;
  const toX = (x) => (x - camX) * scale;
  const toY = (y) => (y - camY) * scale;

  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, w, h);

  // Nebulae.
  for (const n of NEBULAE) {
    const g = ctx.createRadialGradient(toX(n.x), toY(n.y), 0, toX(n.x), toY(n.y), n.r * scale);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(toX(n.x) - n.r * scale, toY(n.y) - n.r * scale, n.r * 2 * scale, n.r * 2 * scale);
  }

  // Stars (twinkle by world time so stills differ slightly per frame).
  for (const s of STARS) {
    const sx = toX(s.x);
    const sy = toY(s.y);
    if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
    ctx.globalAlpha = s.a * (0.75 + 0.25 * Math.sin(world.time * 2 + s.tw));
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(sx, sy, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  // System suns: a glow at each system's heart.
  for (const sys of SYSTEMS) {
    const sx = toX(sys.x);
    const sy = toY(sys.y);
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 260 * scale);
    g.addColorStop(0, sys.color);
    g.addColorStop(0.25, sys.color + '44');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, 260 * scale, 0, Math.PI * 2); ctx.fill();
    circle(ctx, sx, sy, 26 * scale, sys.color);
    // Name centred below the sun: the station / beacon at the same point
    // carries its own label to the right, so the two never collide.
    ctx.fillStyle = sys.color;
    ctx.font = `bold ${Math.round(15 * scale + 6)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(sys.name, sx, sy + 52 * scale);
    ctx.textAlign = 'left';
  }

  // Asteroid belts: dashed rings of rock.
  ctx.setLineDash([8, 10]);
  for (const b of BELTS) {
    ctx.beginPath();
    ctx.arc(toX(b.x), toY(b.y), b.r * scale, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(200, 170, 130, 0.5)';
    ctx.lineWidth = 26 * scale;
    ctx.stroke();
    ctx.fillStyle = 'rgba(220, 190, 150, 0.75)';
    ctx.font = `${Math.round(12 * scale + 5)}px sans-serif`;
    ctx.fillText(b.name, toX(b.x) - b.r * scale * 0.4, toY(b.y) - b.r * scale - 8);
  }
  ctx.setLineDash([]);

  // Wormhole gate, once the Long Door is open.
  if (world.wormhole.active) {
    const gx = toX(WORMHOLE_GATE.x);
    const gy = toY(WORMHOLE_GATE.y);
    const pulse = 1 + 0.12 * Math.sin(world.time * 3);
    ctx.beginPath();
    ctx.arc(gx, gy, 34 * scale * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#e8ddff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, gy, 18 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(232, 221, 255, 0.85)';
    ctx.fill();
    ctx.fillStyle = '#e8ddff';
    ctx.font = `bold ${Math.round(13 * scale + 5)}px sans-serif`;
    ctx.fillText('LONG DOOR — press G', gx - 70, gy - 44 * scale);
  }

  // Sites.
  for (const site of SITES) {
    const sx = toX(site.x);
    const sy = toY(site.y);
    const color = KIND_COLORS[site.kind] || '#ffffff';
    const scanned = world.scanned.includes(site.id);
    const isTarget = world.navTarget && world.navTarget.siteId === site.id;
    const r = site.kind === 'gas' ? 30 : site.kind === 'planet' ? 22 : 13;
    if (site.kind === 'station') {
      ctx.fillStyle = color;
      ctx.fillRect(sx - 12, sy - 12, 24, 24);
      ctx.strokeStyle = '#05070f';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 12, sy - 12, 24, 24);
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy); ctx.lineTo(sx + 18, sy);
      ctx.moveTo(sx, sy - 18); ctx.lineTo(sx, sy + 18);
      ctx.strokeStyle = color; ctx.stroke();
    } else if (site.kind === 'beacon') {
      const p = 1 + 0.25 * Math.sin(world.time * 4);
      circle(ctx, sx, sy, 10 * p, '#ffe66d', '#fff7c0');
      ctx.beginPath();
      ctx.moveTo(sx, sy - 18); ctx.lineTo(sx, sy + 18);
      ctx.moveTo(sx - 18, sy); ctx.lineTo(sx + 18, sy);
      ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 2; ctx.stroke();
    } else if (site.kind === 'anomaly') {
      ctx.beginPath();
      ctx.arc(sx, sy, 20, world.time * 0.6, world.time * 0.6 + Math.PI * 1.4);
      ctx.strokeStyle = '#e8ddff'; ctx.lineWidth = 4; ctx.stroke();
      circle(ctx, sx, sy, 8, 'rgba(232, 221, 255, 0.9)');
    } else if (site.kind === 'ring') {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 30, 10, 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
      circle(ctx, sx, sy, 6, color);
    } else if (site.kind === 'comet') {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 46, sy + 20);
      ctx.strokeStyle = 'rgba(207, 232, 255, 0.7)'; ctx.lineWidth = 3; ctx.stroke();
      circle(ctx, sx, sy, 9, color);
    } else {
      circle(ctx, sx, sy, r, color, scanned ? '#7dff9e' : 'rgba(255,255,255,0.35)');
      if (site.kind === 'gas') {
        ctx.beginPath();
        ctx.ellipse(sx, sy, r + 12, 6, -0.3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(232, 176, 106, 0.8)'; ctx.lineWidth = 2; ctx.stroke();
      }
      if (site.kind === 'ruin') {
        ctx.fillStyle = '#05070f';
        ctx.font = `bold ${Math.round(11 * scale + 4)}px sans-serif`;
        ctx.fillText('?', sx - 3, sy + 4);
      }
    }
    // Label: name, resource, scanned tick.
    ctx.font = `${scanned ? 'bold ' : ''}${Math.round(12 * scale + 5)}px sans-serif`;
    ctx.fillStyle = scanned ? '#7dff9e' : '#dfe8ff';
    ctx.fillText(site.name + (scanned ? ' ✓' : ''), sx + 18, sy - 12);
    if (site.resource) {
      ctx.font = `${Math.round(10 * scale + 4)}px sans-serif`;
      ctx.fillStyle = '#8fa3c8';
      const left = world.richness[site.id] ?? site.richness;
      ctx.fillText(`${site.resource} ×${left}`, sx + 18, sy + 4);
    }
    if (isTarget) {
      ctx.beginPath();
      ctx.arc(sx, sy, (r + 14) * 1, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffb454';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Nav line from the ship to its target.
  if (world.navTarget) {
    ctx.beginPath();
    ctx.moveTo(toX(world.ship.x), toY(world.ship.y));
    ctx.lineTo(toX(world.navTarget.x), toY(world.navTarget.y));
    ctx.strokeStyle = 'rgba(255, 180, 84, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Scan ring on the site being scanned.
  if (world.scan) {
    const site = siteById(world.scan.siteId);
    if (site) {
      const sx = toX(site.x);
      const sy = toY(site.y);
      ctx.beginPath();
      ctx.arc(sx, sy, SCAN_RANGE * scale * 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(107, 232, 255, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, sy, 44, -Math.PI / 2, -Math.PI / 2 + world.scan.progress * Math.PI * 2);
      ctx.strokeStyle = '#6be8ff';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#6be8ff';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`SCANNING ${Math.floor(world.scan.progress * 100)}%`, sx - 42, sy - 52);
    }
  }

  // Engine + harvest particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.kind === 'harvest' ? '#7dff9e' : '#ffb454';
    ctx.fillRect(toX(p.x) - 2, toY(p.y) - 2, 4, 4);
  }
  ctx.globalAlpha = 1;

  // The ship: a little survey skiff, flame when thrusting.
  const sh = world.ship;
  const sx = toX(sh.x);
  const sy = toY(sh.y);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(sh.angle);
  if (sh.thrusting) {
    ctx.beginPath();
    ctx.moveTo(-12, 5); ctx.lineTo(-22 - Math.random() * 8, 0); ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fillStyle = '#ffb454';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(-10, 9); ctx.lineTo(-6, 0); ctx.lineTo(-10, -9);
  ctx.closePath();
  ctx.fillStyle = '#ffd27d';
  ctx.fill();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Low-hull red vignette.
  if (sh.hull < 30) {
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.75);
    g.addColorStop(0, 'rgba(255, 60, 60, 0)');
    g.addColorStop(1, 'rgba(255, 60, 60, 0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}
