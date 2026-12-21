// Turns keyboard / touch input into player velocity.
import { S } from './gamestate.js?v=1.3';
import { CLS } from './Weapons.js?v=1.3';

export function updPlayer(dt) {
  const p = S.P; if (!p.alive) return;
  const k = S.keys, tj = S.tj;
  const fw = k.KeyW || k.ArrowUp, bk = k.KeyS || k.ArrowDown, rt = k.KeyD || k.ArrowRight, lf = k.KeyA || k.ArrowLeft;
  let f = (fw ? 1 : 0) - (bk ? 1 : 0) + tj.f, s = (rt ? 1 : 0) - (lf ? 1 : 0) + tj.s;
  const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  const sprint = (k.ShiftLeft || k.ShiftRight || tj.sprint) && f > 0 && !S.ads;
  const spd = 7.5 * CLS[S.cfg.cls].spd * (sprint ? 1.4 : 1) * (S.ads ? .6 : 1) * (p.wi === 5 ? .9 : 1);
  const c = Math.cos(p.yaw), sn = Math.sin(p.yaw), wx = -sn * f + c * s, wz = -c * f - sn * s, kk = Math.min(1, (p.grounded ? 12 : 3) * dt);
  p.vx += (wx * spd - p.vx) * kk; p.vz += (wz * spd - p.vz) * kk;
  if ((k.Space || tj.jump) && p.grounded) { p.vy = 8.6; p.grounded = false; }
  p.sprinting = sprint;
}
