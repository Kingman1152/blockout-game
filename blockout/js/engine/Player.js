// Entity factory (local, bot, remote), name tags, team colours, respawn.
import { THREE, scene, boxGeo } from './Engine.js?v=1.4';
import { S } from './gamestate.js?v=1.4';
import { W, CLS, BOT_COLORS, TEAM_COL } from './Weapons.js?v=1.4';
import { pickSpawn } from './SpawnManager.js?v=1.4';
import { mkCharacter, setHeldWeapon } from './CharacterModel.js?v=1.4';
import { releaseFinishTexture } from './SurfaceTextures.js?v=1.4';

function drawTag(sp, text, color) {
  const c = sp.userData.canvas, x = c.getContext('2d');
  x.clearRect(0, 0, c.width, c.height); x.font = 'bold 30px system-ui,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.85)'; x.strokeText(text, 128, 32); x.fillStyle = color; x.fillText(text, 128, 32);
  sp.material.map.needsUpdate = true;
}
function makeTag() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
  sp.scale.set(2.4, .6, 1); sp.position.y = 2.25; sp.renderOrder = 10; sp.userData.canvas = c; return sp;
}

export function mkMesh(col) {
  const g = mkCharacter(col); setHeldWeapon(g, 0);
  const tag = makeTag(); g.add(tag); g.userData.tag = tag;
  scene.add(g); return g;
}

// Entities own their team material and name-tag texture. Character geometry and
// the remaining palette are shared across matches and stay alive.
export function disposeEnt(e) {
  if (!e) return;
  if (e.mesh) {
    scene.remove(e.mesh);
    const body = e.mesh.userData.body;
    if (body) { releaseFinishTexture(body); body.dispose(); }
    const tag = e.mesh.userData.tag;
    tag?.material?.map?.dispose();
    tag?.material?.dispose();
    e.mesh = null;
  }
  e.tag = null;
}

// Re-applies team colour + name tag (call after a name or team changes).
export function refreshLook(e) {
  if (!e.mesh) return;
  const tdm = S.mode === 'tdm' && e.team >= 0;
  if (tdm) e.mesh.userData.body.color.setHex(TEAM_COL[e.team]);
  const css = tdm ? '#' + TEAM_COL[e.team].toString(16).padStart(6, '0') : '#ffffff';
  drawTag(e.tag, e.name, css);
  e.tag.material.depthTest = !(tdm && S.P && S.P.team === e.team); // teammates visible through walls
}

export function mkEnt(name, bot, i) {
  const e = { name, bot, team: -1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, hp: 100, mhp: 100, shield: 100, maxShield: 100, kills: 0, deaths: 0, alive: true, wi: 0, slot: 0, slots: [4,null,null,null,null], cool: 0, rel: 0, prot: 0, grounded: false, hit: false,
    tgt: null, think: 0, react: 0, strafe: 1, sTimer: 0, goal: null, stuck: 0, lx: 0, lz: 0, ammo: W.map(w => ({ m: w.mag, r: w.res })), has: W.map(() => false),
    mesh: mkMesh(bot ? BOT_COLORS[i % BOT_COLORS.length] : 0x3c9fea), tag: null, regen: 0, trig: false };
  if (e.mesh) { e.tag = e.mesh.userData.tag; refreshLook(e); }
  S.ents.push(e); return e;
}

// A player controlled by another browser. Position is interpolated toward tx/ty/tz.
export function mkRemote(id, name, st) {
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  const e = mkEnt(name, true, Math.abs(h));
  e.bot = false; e.remote = true; e.id = id; e.team = (st.t === 0 || st.t === 1) ? st.t : -1;
  e.x = e.tx = st.x; e.y = e.ty = st.y; e.z = e.tz = st.z; e.yaw = e.tyaw = st.yaw;
  refreshLook(e); S.remotes[id] = e; return e;
}

export function spawn(e) {
  const p = pickSpawn(e);
  e.x = p[0]; e.z = p[1]; e.y = 0; e.vx = e.vy = e.vz = 0; e.yaw = Math.atan2(e.x, e.z); e.pitch = 0;
  e.alive = true; e.prot = 1.5; e.rel = 0; e.cool = 0; e.burstLeft=0; e.burstT=0; e.inBurst=false; e.tgt = null;
  e.mhp = 100; e.hp = e.mhp; e.maxShield = 100; e.shield = e.maxShield;
  if (!e.bot) { e.ammo = W.map(w => ({ m: w.mag, r: w.res })); e.has = W.map((_, i) => i === 4); e.slots = [4,null,null,null,null]; e.slot = 0; e.wi = 4; } // pistol only
  if (e.mesh) e.mesh.visible = true;
}
