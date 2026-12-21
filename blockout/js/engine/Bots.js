// Offline bot AI.
import { S } from './gamestate.js?v=1.4';
import { W } from './Weapons.js?v=1.4';
import { wrap } from './utils.js?v=1.4';
import { rayWorld } from './Collision.js?v=1.4';
import { fire } from './Combat.js?v=1.4';

const EYE = 1.6;

export function botAI(b, dt) {
  const w = W[b.wi], sk = S.cfg.diff;
  b.think -= dt;
  if (b.think <= 0) {
    b.think = .2 + Math.random() * .2; let best = null, bd = 1e9;
    for (const o of S.ents) {
      if (o === b || !o.alive || (S.mode === 'tdm' && o.team === b.team)) continue;
      const dx = o.x - b.x, dy = (o.y + 1) - (b.y + EYE), dz = o.z - b.z, d = Math.hypot(dx, dy, dz);
      if (d < 75 && d < bd) { const t = rayWorld(b.x, b.y + EYE, b.z, dx / d, dy / d, dz / d, d); if (t >= d - .5) { bd = d; best = o; } }
    }
    if (best !== b.tgt) { b.tgt = best; b.react = (.35 + Math.random() * .5) / sk; }
  }
  let f = 0, s = 0, want = b.yaw, wp = 0;
  if (b.tgt && b.tgt.alive) {
    const o = b.tgt, dx = o.x - b.x, dz = o.z - b.z, dy = (o.y + 1.2) - (b.y + EYE), hd = Math.hypot(dx, dz);
    want = Math.atan2(-dx, -dz); wp = Math.atan2(dy, hd);
    b.sTimer -= dt; if (b.sTimer <= 0) { b.sTimer = .8 + Math.random() * 1.4; b.strafe = Math.random() < .5 ? -1 : 1; }
    const ideal = b.wi === 3 ? 8 : b.wi === 1 ? 35 : 16;
    f = hd > ideal + 4 ? 1 : hd < ideal - 4 ? -1 : 0; s = b.strafe * .8;
    const diff = wrap(want - b.yaw); b.react -= dt;
    if (b.react <= 0 && Math.abs(diff) < .18 && hd < w.rng * .7) fire(b, 1 + (1.8 - sk) * 1.2 + (hd > 40 ? 1 : 0), .45 + .2 * sk);
  } else {
    b.tgt = null;
    if (!b.goal || Math.hypot(b.goal[0] - b.x, b.goal[1] - b.z) < 3) b.goal = [(Math.random() - .5) * 88, (Math.random() - .5) * 88];
    want = Math.atan2(-(b.goal[0] - b.x), -(b.goal[1] - b.z)); f = 1; wp = 0;
  }
  const diff = wrap(want - b.yaw), tr = (2.2 + 1.6 * sk) * dt; b.yaw += Math.max(-tr, Math.min(tr, diff));
  b.pitch += (wp - b.pitch) * Math.min(1, 6 * dt);
  b.stuck += dt; if (b.stuck > 1) { if (Math.hypot(b.x - b.lx, b.z - b.lz) < .6) { b.goal = null; b.strafe *= -1; if (b.grounded) b.vy = 8.6; } b.lx = b.x; b.lz = b.z; b.stuck = 0; }
  if (b.hit && b.grounded) b.vy = 8.6;
  const spd = 7 * (.9 + .1 * sk) * (b.tgt ? 1 : 1.1), c = Math.cos(b.yaw), sn = Math.sin(b.yaw);
  const wx = -sn * f + c * s, wz = -c * f - sn * s, k = Math.min(1, (b.grounded ? 10 : 3) * dt);
  b.vx += (wx * spd - b.vx) * k; b.vz += (wz * spd - b.vz) * k;
}
