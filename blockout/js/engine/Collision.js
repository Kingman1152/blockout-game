// Ray/box intersection and player-vs-world movement.
import { boxes, world } from './Map.js?v=1.3';
import { GAME } from '../../config.js?v=1.3';
const { R, H } = GAME;

export function slab(ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
  let tn = -1e9, tf = 1e9, a, b, t;
  if (Math.abs(dx) < 1e-9) { if (ox < x0 || ox > x1) return 1e9 } else { a = (x0 - ox) / dx; b = (x1 - ox) / dx; if (a > b) { t = a; a = b; b = t } tn = Math.max(tn, a); tf = Math.min(tf, b) }
  if (Math.abs(dy) < 1e-9) { if (oy < y0 || oy > y1) return 1e9 } else { a = (y0 - oy) / dy; b = (y1 - oy) / dy; if (a > b) { t = a; a = b; b = t } tn = Math.max(tn, a); tf = Math.min(tf, b) }
  if (Math.abs(dz) < 1e-9) { if (oz < z0 || oz > z1) return 1e9 } else { a = (z0 - oz) / dz; b = (z1 - oz) / dz; if (a > b) { t = a; a = b; b = t } tn = Math.max(tn, a); tf = Math.min(tf, b) }
  if (tn > tf || tf < 0) return 1e9; return tn < 0 ? 0 : tn;
}

export function rayWorld(ox, oy, oz, dx, dy, dz, max) {
  let best = max;
  for (const b of boxes) { const t = slab(ox, oy, oz, dx, dy, dz, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1); if (t < best) best = t; }
  if (dy < 0) { const t = -oy / dy; if (t > 0 && t < best) best = t; }
  return best;
}

function overlap(e, b) {
  return e.x + R > b.x0 && e.x - R < b.x1 && e.z + R > b.z0 && e.z - R < b.z1 && e.y + H > b.y0 && e.y < b.y1;
}

export function move(e, dt) {
  e.hit = false; e.grounded = false;
  for (const ax of ['x', 'z']) {
    const v = ax === 'x' ? e.vx : e.vz; if (!v) continue; e[ax] += v * dt;
    for (const b of boxes) if (overlap(e, b)) {
      if (b.y1 - e.y <= .5 && e.vy <= .5 && b.y1 - e.y > 0) { e.y = b.y1 + .001; continue; }
      const lo = ax === 'x' ? b.x0 : b.z0, hi = ax === 'x' ? b.x1 : b.z1;
      e[ax] = v > 0 ? lo - R - .001 : hi + R + .001;
      if (ax === 'x') e.vx = 0; else e.vz = 0;
      e.hit = true;
    }
  }
  e.vy = Math.max(e.vy - GAME.GRAVITY * dt, -55); e.y += e.vy * dt;
  for (const b of boxes) if (overlap(e, b)) { if (e.vy <= 0) { e.y = b.y1; e.grounded = true } else e.y = b.y0 - H; e.vy = 0; }
  if (e.y <= 0) { e.y = 0; if (e.vy < 0) e.vy = 0; e.grounded = true; }
  const L = world.half - R; e.x = Math.max(-L, Math.min(L, e.x)); e.z = Math.max(-L, Math.min(L, e.z));
}
