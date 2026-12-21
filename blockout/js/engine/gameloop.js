// requestAnimationFrame loop: sim -> camera/viewmodel -> render.
import { THREE, renderer, scene, cam, vm } from './Engine.js?v=1.3';
import { S } from './gamestate.js?v=1.3';
import { W } from './Weapons.js?v=1.3';
import { $ } from './utils.js?v=1.3';
import { updFx } from './FX.js?v=1.3';
import { sim } from './Game.js?v=1.3';
import { updateHUD } from './UI.js?v=1.3';
import { setHeldWeapon } from './CharacterModel.js?v=1.3';
import { net, netTick } from '../network/NetworkManager.js?v=1.3';
import { rayWorld } from './Collision.js?v=1.3';

const clock = new THREE.Clock();

function chaseCamera(target, dt) {
  const yaw = target.yaw || 0, pitch = target.remote ? (target.tpitch || 0) : (target.pitch || 0);
  const bx = Math.sin(yaw), bz = Math.cos(yaw), focusY = target.y + 1.28;
  let distance = 4.2;
  const wall = rayWorld(target.x, focusY, target.z, bx, 0, bz, distance);
  if (wall < distance) distance = Math.max(1.15, wall - .28);
  const desired = new THREE.Vector3(target.x + bx * distance, focusY + 1.05, target.z + bz * distance);
  cam.position.lerp(desired, Math.min(1, 14 * dt));
  cam.lookAt(target.x - bx * 2.2, focusY + Math.sin(pitch) * 2.1, target.z - bz * 2.2);
}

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
    const w = W[P.wi], fov = S.cfg.fov;
    let followed;
    if (S.spectator) {
      const live = S.ents.filter(e => e.id && e.alive && (e.remote || e.nb));
      followed = live.find(e => e.id === S.spectateId) || live[0];
      S.spectateId = followed?.id || null;
      $('#watchName').textContent = followed ? `FOLLOWING ${followed.name}` : (net.on ? 'WAITING FOR PLAYERS…' : 'CONNECTING TO ROOM…');
      $('#viewMode').textContent = 'SPECTATING · [ ] CYCLE PLAYER';
    } else if (!P.alive && S.deathWatching) {
      const live = S.ents.filter(e => e !== P && e.alive && (e.bot || e.remote || e.nb));
      followed = live.find(e => e === S.spectateTarget || (S.spectateId && e.id === S.spectateId)) || live[0];
      S.spectateTarget = followed || null; S.spectateId = followed?.id || null;
      $('#following').textContent = followed ? `SPECTATING ${followed.name}` : 'NO LIVE PLAYERS TO WATCH';
      $('#spectateDeath').textContent = 'NEXT PLAYER';
    } else {
      followed = !P.alive && (S.spectateTarget || (S.spectateId && (S.remotes[S.spectateId] || S.nbots[S.spectateId] || S.ents.find(e => e.id === S.spectateId))));
      if (!P.alive) {
        $('#following').textContent = followed ? `FOLLOWING ${followed.name || 'THE KILLER'}` : 'NO KILLER TO FOLLOW';
        $('#spectateDeath').textContent = 'SPECTATE';
      }
    }
    const third = !!followed || (P.alive && S.cameraMode === 'third' && !S.ads);
    const tgt = !third && S.ads && P.alive ? fov / w.zoom : fov;
    cam.fov += (tgt - cam.fov) * Math.min(1, 14 * dt); cam.updateProjectionMatrix();
    if (followed) chaseCamera(followed, dt);
    else if (third) chaseCamera(P, dt);
    else {
      cam.position.set(P.x, P.y + 1.6, P.z); cam.rotation.y = P.yaw;
      P.pitchKick *= Math.max(0, 1 - 9 * dt); P.kick *= Math.max(0, 1 - 12 * dt);
      cam.rotation.x = P.pitch + P.pitchKick; cam.rotation.z = 0;
    }
    const scoped = !third && !!(w.scope && S.ads && P.alive);
    $('#scope').style.display = scoped ? 'block' : 'none'; $('#cross').style.display = scoped || !P.alive ? 'none' : 'block';
    const spreadMove = Math.hypot(P.vx, P.vz) > 3 ? (P.sprinting ? 2 : 1.6) : 1;
    const spreadMul = (S.ads ? .35 : 1) * spreadMove * (P.grounded ? 1 : 2);
    const spreadPixels = Math.tan(w.sp * spreadMul * Math.SQRT2) * innerHeight / (2 * Math.tan(cam.fov * Math.PI / 360));
    const reticleSize = Math.max(18, Math.min(110, 18 + spreadPixels * 2));
    const cross = $('#cross'); cross.style.width = reticleSize + 'px'; cross.style.height = reticleSize + 'px';
    cross.style.margin = -reticleSize / 2 + 'px';
    $('#viewMode').textContent = followed ? 'SPECTATING · THIRD PERSON' : (third ? 'THIRD PERSON · V' : 'FIRST PERSON · V');
    vm.visible = P.alive && !third && !scoped;
    const bob = P.grounded ? Math.sin(performance.now() / 110) * Math.hypot(P.vx, P.vz) * .0012 : 0;
    vm.position.x += ((S.ads ? 0 : .26) - vm.position.x) * Math.min(1, 14 * dt);
    vm.position.y += ((S.ads ? -.17 : -.22) + bob - vm.position.y) * Math.min(1, 14 * dt);
    vm.position.z = -.45 + P.kick * .07;
    const rl = P.rel > 0, k = Math.min(1, 10 * dt);
    vm.rotation.x += ((rl ? -.6 : 0) - vm.rotation.x) * k; vm.rotation.z += ((rl ? .3 : 0) - vm.rotation.z) * k;
    vm.rotation.y += ((P.sprinting ? .45 : 0) - vm.rotation.y) * k;
    S.flashT = Math.max(0, S.flashT - dt); if (S.vmMuzzle) S.vmMuzzle.visible = S.flashT > 0;
    for (const e of S.ents) if (e.mesh) { // place + animate characters (walk cycle, aim pitch, held weapon)
      const g = e.mesh, u = g.userData;
      g.visible = e.alive && (e !== P || S.cameraMode === 'third' || !P.alive);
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
