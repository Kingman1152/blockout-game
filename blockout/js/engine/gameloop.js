// requestAnimationFrame loop: sim -> camera/viewmodel -> render.
import { THREE, renderer, scene, cam, vm } from './Engine.js';
import { S } from './gamestate.js';
import { W } from './Weapons.js';
import { $ } from './utils.js';
import { updFx } from './FX.js';
import { sim } from './Game.js';
import { updateHUD } from './UI.js';
import { setHeldWeapon } from './CharacterModel.js';
import { netTick } from '../network/NetworkManager.js';

const clock = new THREE.Clock();

export function startLoop() { frame(); }

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05);
  if (S.state === 'play' && (!S.paused || S.online)) { // online: the world keeps running while you're in the pause menu
    const steps = Math.ceil(dt / (1 / 90)), h = dt / steps;
    for (let s = 0; s < steps; s++) sim(h);
    if (S.state === 'play') updateHUD(dt);
  }
  updFx(dt);
  const P = S.P;
  if (P && S.state === 'play') {
    const followed = !P.alive && S.spectateId
      ? (S.remotes[S.spectateId] || S.nbots[S.spectateId] || S.ents.find(e => e.id === S.spectateId))
      : null;
    if (followed && followed.alive) {
      cam.position.set(followed.x, followed.y + 1.6, followed.z);
      cam.rotation.y = followed.yaw;
      cam.rotation.x = followed.remote ? (followed.tpitch || 0) : followed.pitch;
      cam.rotation.z = 0;
    } else {
    const w = W[P.wi], fov = S.cfg.fov, tgt = S.ads && P.alive ? fov / w.zoom : fov;
    cam.fov += (tgt - cam.fov) * Math.min(1, 14 * dt); cam.updateProjectionMatrix();
    cam.position.set(P.x, P.y + (P.alive ? 1.6 : .4), P.z); cam.rotation.y = P.yaw;
    P.pitchKick *= Math.max(0, 1 - 9 * dt); P.kick *= Math.max(0, 1 - 12 * dt);
    cam.rotation.x = P.pitch + P.pitchKick; cam.rotation.z = P.alive ? 0 : .8;
    const scoped = !!(w.scope && S.ads && P.alive);
    $('#scope').style.display = scoped ? 'block' : 'none'; $('#cross').style.display = scoped ? 'none' : 'block';
    vm.visible = P.alive && !scoped;
    const bob = P.grounded ? Math.sin(performance.now() / 110) * Math.hypot(P.vx, P.vz) * .0012 : 0;
    vm.position.x += ((S.ads ? 0 : .26) - vm.position.x) * Math.min(1, 14 * dt);
    vm.position.y += ((S.ads ? -.17 : -.22) + bob - vm.position.y) * Math.min(1, 14 * dt);
    vm.position.z = -.45 + P.kick * .07;
    const rl = P.rel > 0, k = Math.min(1, 10 * dt);       // reload dip + sprint tilt
    vm.rotation.x += ((rl ? -.6 : 0) - vm.rotation.x) * k; vm.rotation.z += ((rl ? .3 : 0) - vm.rotation.z) * k;
    vm.rotation.y += ((P.sprinting ? .45 : 0) - vm.rotation.y) * k;
    }
    S.flashT = Math.max(0, S.flashT - dt); if (S.vmMuzzle) S.vmMuzzle.visible = S.flashT > 0;
    for (const e of S.ents) if (e.mesh) { // place + animate characters (walk cycle, aim pitch, held weapon)
      const g = e.mesh, u = g.userData;
      g.position.set(e.x, e.y, e.z); g.rotation.y = e.yaw;
      const sp = e.px === undefined ? 0 : Math.hypot(e.x - e.px, e.z - e.pz) / Math.max(dt, .001); e.px = e.x; e.pz = e.z;
      e.spd = (e.spd || 0) + (Math.min(sp, 12) - (e.spd || 0)) * Math.min(1, 10 * dt);
      e.ph = (e.ph || 0) + e.spd * dt * 1.6; const amp = Math.min(1, e.spd / 4) * .7;
      u.legL.rotation.x = Math.sin(e.ph) * amp; u.legR.rotation.x = -Math.sin(e.ph) * amp;
      u.kneeL.rotation.x = Math.max(0,Math.sin(e.ph+Math.PI/2))*amp*.7;
      u.kneeR.rotation.x = Math.max(0,Math.sin(e.ph-Math.PI/2))*amp*.7;
      const lateral=e.vx*Math.cos(e.yaw)-e.vz*Math.sin(e.yaw),forward=-e.vx*Math.sin(e.yaw)-e.vz*Math.cos(e.yaw);
      u.torso.rotation.z=Math.max(-.12,Math.min(.12,-lateral*.018));
      u.torso.rotation.x=Math.max(-.1,Math.min(.1,-forward*.012+(e.sprinting?-.035:0)));
      u.armL.elbow.rotation.x=Math.sin(e.ph+Math.PI)*amp*.12;
      u.armR.elbow.rotation.x=Math.sin(e.ph)*amp*.12;
      e.vp = (e.vp || 0) + ((e.remote ? e.tpitch || 0 : e.pitch) - (e.vp || 0)) * Math.min(1, 12 * dt);
      u.aim.rotation.x = e.vp;
      if (u.heldWi !== e.wi) setHeldWeapon(g, e.wi);
    }
    netTick(dt);
  }
  renderer.render(scene, cam);
}
