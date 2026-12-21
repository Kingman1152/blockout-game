// Lobby bots for online rooms.
// The player with the lowest network id is the "host": their browser runs the bot AI and broadcasts the
// bots (event 'b'). Everyone else shows them as remote players. Bots needed = botFill - (humans - 1),
// so an empty lobby is full of bots and each human who joins removes one (highest number first).
// If the host leaves, the next-lowest id takes over and the bots carry on.
import { S } from '../engine/gamestate.js';
import { scene } from '../engine/Engine.js';
import { BOTW } from '../engine/Weapons.js';
import { mkEnt, spawn, refreshLook } from '../engine/Player.js';
import { r2 } from '../engine/utils.js';
import { GAME } from '../../config.js';
import { net, send } from './NetworkManager.js';

const MAXB = 11;
let sendT = 0, manageT = 0;

export function isHost() {
  if (S.spectator) return false;
  let low = net.id; for (const id in S.remotes) if (id < low) low = id;
  return low === net.id;
}
// wait until we've heard from the room (or given up connecting) before creating bots
const ready = () => net.ready || (!net.on && performance.now() - net.t0 > 5000);

function removeEnt(e) {
  if (e.mesh) scene.remove(e.mesh);
  const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1);
  delete S.nbots[e.id];
}
function addBot(i) {
  const e = mkEnt('Bot ' + (i + 1), true, i); e.id = 'b' + i; e.nb = true; e.wi = BOTW[i % BOTW.length];
  if (S.mode === 'tdm') { e.team = i % 2; refreshLook(e); }
  spawn(e); S.nbots[e.id] = e;
}
function promote(e) { // became host: take over simulating this bot
  e.remote = false; e.bot = true; e.vx = e.vy = e.vz = 0; e.goal = null; e.tgt = null; e.hp = e.mhp = 100; e.prot = 1;
  if (!e.alive) e.respawn = 3;
}
function demote(e) { // someone with a lower id is host now
  e.bot = false; e.remote = true; e.tx = e.x; e.ty = e.y; e.tz = e.z; e.tyaw = e.yaw;
}

function manage() {
  const host = isHost();
  for (const id in S.nbots) { const e = S.nbots[id]; if (host && e.remote) promote(e); else if (!host && !e.remote) demote(e); }
  if (!host || !ready()) return;
  const humans = 1 + Object.keys(S.remotes).length;
  const want = Math.max(0, Math.min(MAXB, S.botFill - (humans - 1)));
  for (let i = 0; i < want; i++) if (!S.nbots['b' + i]) addBot(i);
  for (let i = MAXB - 1; i >= want; i--) if (S.nbots['b' + i]) removeEnt(S.nbots['b' + i]);
}

// called every frame while online
export function botTick(dt) {
  manageT -= dt; if (manageT <= 0) { manageT = .25; manage(); }
  if (!net.on || !isHost()) return;
  sendT += dt; if (sendT < GAME.NET_INTERVAL) return; sendT = 0;
  const l = [];
  for (const id in S.nbots) { const e = S.nbots[id]; l.push([+id.slice(1), r2(e.x), r2(e.y), r2(e.z), r2(e.yaw), e.wi, e.alive ? 1 : 0, e.kills, e.deaths, e.team, r2(e.pitch)]); }
  send('b', { h: net.id, l });
}

// non-host: mirror the host's bot list
export function applyBotList(m) {
  if (!m || !m.l || S.state !== 'play' || isHost()) return;
  const seen = new Set();
  for (const [i, x, y, z, yaw, wi, a, k, d, t, pi] of m.l) {
    const id = 'b' + i; seen.add(id);
    let e = S.nbots[id];
    if (!e) {
      e = mkEnt('Bot ' + (i + 1), true, i); e.bot = false; e.remote = true; e.nb = true; e.id = id;
      e.x = e.tx = x; e.y = e.ty = y; e.z = e.tz = z; e.yaw = e.tyaw = yaw; S.nbots[id] = e;
    }
    e.tx = x; e.ty = y; e.tz = z; e.tyaw = yaw; e.tpitch = pi || 0; e.wi = wi; e.alive = !!a; e.kills = k; e.deaths = d;
    if (S.mode === 'tdm' && (t === 0 || t === 1) && e.team !== t) { e.team = t; refreshLook(e); }
    if (e.mesh) e.mesh.visible = e.alive;
  }
  for (const id in S.nbots) if (!seen.has(id)) removeEnt(S.nbots[id]);
}
