// Shooting, damage, reload, weapon switching, viewmodel.
import { THREE, vm, boxGeo, cam } from './Engine.js?v=1.4';
import { S } from './gamestate.js?v=1.4';
import { W } from './Weapons.js?v=1.4';
import { $, dirOf, r2 } from './utils.js?v=1.4';
import { slab, rayWorld } from './Collision.js?v=1.4';
import { tone, gunSnd } from './AudioManager.js?v=1.4';
import { buildWeapon } from './WeaponModels.js?v=1.4';
import { tracer, boom, feed, hitMark } from './FX.js?v=1.4';
import { net, send, sendState } from '../network/NetworkManager.js?v=1.4';
import { dropLoadout } from './Pickups.js?v=1.4';

let pend = null; // damage to remote players accumulated during one shot

export function hurt(v, amt, att, head, wn) {
  if (!v.alive) return;
  if (S.mode === 'tdm' && att && att !== v && v.team >= 0 && att.team === v.team) return; // no friendly fire
  if (v.remote) { // the victim's own browser applies the damage
    if (att === S.P) hitMark(head);
    if (pend) { const q = pend[v.id] || (pend[v.id] = { d: 0, h: false }); q.d += amt; q.h = q.h || head; }
    return;
  }
  if (v.prot > 0) return;
  if (att && (att.bot || att.nb) && v === S.P) amt *= Math.max(.25, .35 + (+S.cfg.diff || 1) * .65);
  const absorbed = Math.min(v.shield || 0, amt); v.shield = Math.max(0, (v.shield || 0) - absorbed); v.hp -= amt - absorbed; v.regen = 4;
  if (v === S.P) { $('#vig').style.opacity = Math.min(1, .4 + amt / 60); tone(90, .15, 'sine', .2); }
  if (att === S.P && v !== S.P) hitMark(head);
  if (v.hp <= 0) {
    v.alive = false; v.deaths++; if (att && att !== v) att.kills++;
    if (v.mesh) v.mesh.visible = false; v.respawn = 3;
    feed(att === v ? `${v.name} ☠ eliminated themselves` : `${att.name} [${wn}${head ? ' ★' : ''}] ${v.name}`);
    if (v.nb && net.on) send('x', { k: att.id || null, kn: att.name, vn: v.name, w: wn, h: head ? 1 : 0 }); // lobby bot died
    if (v === S.P) {
      dropLoadout(v);
      S.deathWatching = false; $('#resp').classList.remove('watching'); $('#spectateDeath').textContent = 'SPECTATE';
      S.spectateId = att && att !== v ? att.id : null;
      S.spectateTarget = att && att !== v && Number.isFinite(att.x) ? att : null;
      S.respawnQueued = false;
      $('#following').textContent = att && att !== v ? `FOLLOWING ${att.name || 'THE KILLER'}` : 'NO KILLER TO FOLLOW';
      S.respT = 3; $('#resp').classList.remove('hide'); $('#scope').style.display = 'none'; S.P.trig = false;
      if (net.on) { send('x', { k: att.id || null, kn: att.name, vn: v.name, w: wn, h: head ? 1 : 0 }); sendState(); }
    }
  }
}

export function fire(e, spreadMul = 1, dmgMul = 1) {
  const w = W[e.wi], P = S.P;
  if (e.cool > 0 || e.rel > 0) return false;
  if (!e.bot && !e.has[e.wi]) return false;
  if (e === P && S.cfg.cls === 'hunter' && w.scope) dmgMul *= 1.2;
  if (!e.bot) { const a = e.ammo[e.wi]; if (a.m <= 0) { startReload(e); return false; } a.m--; }
  e.cool = w.r / 1000;
  const ox = e.x, oy = e.y + 1.6, oz = e.z;
  let aimYaw = e.yaw, aimPitch = e.pitch;
  if (e === P) {
    if (S.cameraMode === 'third' && !S.ads) {
      // Third-person shots converge on the point at the screen-center camera ray.
      const view = cam.getWorldDirection(new THREE.Vector3());
      const range = rayWorld(cam.position.x, cam.position.y, cam.position.z, view.x, view.y, view.z, w.rng);
      const tx = cam.position.x + view.x * range, ty = cam.position.y + view.y * range, tz = cam.position.z + view.z * range;
      const dx = tx - ox, dy = ty - oy, dz = tz - oz, flat = Math.hypot(dx, dz);
      aimYaw = Math.atan2(-dx, -dz); aimPitch = Math.atan2(dy, flat);
    } else aimPitch += P.pitchKick || 0;
  }
  gunSnd(w, e !== P);
  const segs = []; pend = (e === P || e.nb) ? {} : null; // shots by me or by bots I host are shared online
  for (let p = 0; p < w.pel; p++) {
    const sp = w.sp * spreadMul, yy = aimYaw + (Math.random() - .5) * 2 * sp, pp = aimPitch + (Math.random() - .5) * 2 * sp;
    const [dx, dy, dz] = dirOf(yy, pp);
    const tw = rayWorld(ox, oy, oz, dx, dy, dz, w.rng); let best = tw, vic = null, head = false;
    for (const o of S.ents) {
      if (o === e || !o.alive) continue;
      const t = slab(ox, oy, oz, dx, dy, dz, o.x - .4, o.y, o.z - .4, o.x + .4, o.y + 1.8, o.z + .4);
      if (t < best) { best = t; vic = o; head = (oy + dy * t) - o.y > 1.45; }
    }
    const hx = ox + dx * best, hy = oy + dy * best, hz = oz + dz * best;
    if (e === P) { const f = dirOf(aimYaw, aimPitch); tracer(ox + f[0] * .8 + Math.cos(aimYaw) * .25, oy - .2, oz + f[2] * .8 - Math.sin(aimYaw) * .25, hx, hy, hz); }
    else tracer(ox, oy - .2, oz, hx, hy, hz);
    if (pend) segs.push([r2(ox), r2(oy - .2), r2(oz), r2(hx), r2(hy), r2(hz)]);
    if (w.rocket) {
      boom(hx - dx * .3, hy - dy * .3, hz - dz * .3);
      for (const o of S.ents) {
        if (!o.alive) continue; const d = Math.hypot(o.x - hx, o.y + .9 - hy, o.z - hz);
        if (d < 5.5) { const k = 1 - d / 5.5; hurt(o, w.d * k * dmgMul * (o === e ? .5 : 1), e, false, w.n); }
      }
    } else if (vic) hurt(vic, w.d * dmgMul * (head ? (w.scope ? 2 : 1.5) : 1), e, head, w.n);
  }
  if (net.on && pend) {
    send('f', { id: e.id, w: e.wi, s: segs, r: w.rocket ? 1 : 0 });
    for (const id in pend) send('h', { to: id, from: e.id, fn: e.name, d: Math.round(pend[id].d * 10) / 10, h: pend[id].h ? 1 : 0, w: e.wi });
  }
  pend = null;
  if(w.burst&&!e.inBurst&&!(e.burstLeft>0)){e.burstLeft=w.burst-1;e.burstT=.075;}
  if (e === P) { P.pitchKick += w.rec; P.kick = 1; S.flashT = .05; }
  return true;
}

export function startReload(e) {
  if (e.rel > 0) return; const w = W[e.wi], a = e.ammo[e.wi]; if (a.m >= w.mag || a.r <= 0) return;
  e.rel = w.rl * (e.wi === 1 && S.cfg.cls === 'hunter' ? 1.1 : 1); if (e === S.P) tone(300, .1, 'triangle', .1);
}

export function switchW(i) {
  const P = S.P; if (!P || !P.alive || i < 0 || i >= 5 || P.slots[i] == null || i === P.slot) return;
  P.slot = i; P.wi = P.slots[i]; P.burstLeft=0;P.rel = 0; P.cool = .25; buildVM(); tone(500, .05, 'triangle', .1);
}

export function cycleW(dir) { // next owned weapon
  const P = S.P; if (!P || !P.alive) return;
  for (let k = 1; k <= 5; k++) { const i = (((P.slot + dir * k) % 5) + 5) % 5; if (P.slots[i] != null) { switchW(i); return; } }
}

let vmMesh = null;
export function buildVM() {
  if (vmMesh) vm.remove(vmMesh);
  vmMesh = buildWeapon(S.P.wi, { fp: true }); vm.add(vmMesh); S.vmMuzzle = vmMesh.userData.muzzle;
}
