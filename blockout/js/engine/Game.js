// Match flow: start / end / pause / menu, plus one simulation step.
import { canvas } from './Engine.js?v=1.3';
import { S } from './gamestate.js?v=1.3';
import { W, BOTW, TEAM_NAME } from './Weapons.js?v=1.3';
import { GAME } from '../../config.js?v=1.3';
import { $, wrap } from './utils.js?v=1.3';
import { mkEnt, spawn, refreshLook, disposeEnt } from './Player.js?v=1.3';
import { loadMap } from './Map.js?v=1.3';
import { initPickups, updatePickups } from './Pickups.js?v=1.3';
import { move } from './Collision.js?v=1.3';
import { updPlayer } from './PlayerController.js?v=1.3';
import { botAI } from './Bots.js?v=1.3';
import { fire, startReload, buildVM } from './Combat.js?v=1.3';
import { buildWbar, fillTable, toggleFS, toast } from './UI.js?v=1.3';
import { placeJB } from './InputManager.js?v=1.3';
import { net, netStart, netStop, sendState, probeRoom } from '../network/NetworkManager.js?v=1.3';

// opts: { online, room, map, mode, bots } - a joined room's settings override the menu ones for this match only
export function startMatch(opts = {}) {
  netStop();
  const oldEntities = new Set(S.ents);
  if (S.P) oldEntities.add(S.P);
  for (const e of oldEntities) disposeEnt(e);
  S.ents.length = 0; S.remotes = {};
  const cfg = S.cfg; S.online = !!opts.online; S.spectator = !!opts.spectator; S.chatTyping = false; S.room = opts.room || '';
  if (opts.diff != null) cfg.diff = +opts.diff;
  S.mode = (opts.mode || cfg.mode) === 'tdm' ? 'tdm' : 'ffa'; S.mapId = opts.map || cfg.map; S.botFill = opts.bots ?? cfg.bots;
  loadMap(S.mapId); initPickups();
  $('#roomInfo').textContent = S.online ? 'Room code: ' + S.room : 'Offline match'; $('#copyCode').classList.toggle('hide', !S.online);
  const P = S.P = mkEnt(S.online ? ((cfg.name || 'Player').trim() || 'Player') : 'YOU', false, 0);
  P.pitchKick = 0; P.kick = 0; P.id = net.id;
  if (S.spectator) {
    S.ents.length = 0; P.alive = false; P.team = -1; P.mesh.visible = false;
  } else {
    if (!S.online) for (let i = 0; i < S.botFill; i++) { const b = mkEnt('Bot ' + (i + 1), true, i); b.wi = BOTW[i % BOTW.length]; }
    if (S.mode === 'tdm') { // teams: 0 = BLUE, 1 = RED
      P.team = S.online ? (Math.random() < .5 ? 0 : 1) : 0;
      S.ents.forEach((e, i) => { if (e.bot) e.team = i % 2; });
      for (const e of S.ents) refreshLook(e);
    }
    for (const e of S.ents) spawn(e);
  }
  P.yaw = Math.atan2(P.x, P.z); buildVM(); buildWbar();
  S.matchT = S.online ? 1e9 : GAME.MATCH_TIME; S.state = 'play'; S.paused = false; S.fireHeld = false; S.ads = false; S.respT = 0; S.respawnQueued = false; S.spectateId = null; S.spectateTarget = null; S.deathWatching = false;
  for (const k in S.keys) S.keys[k] = false; $('#feed').innerHTML = ''; $('#chatLog').innerHTML = '';
  for (const id of ['menu', 'end', 'pause', 'sb']) $('#' + id).classList.add('hide');
  $('#resp').classList.add('hide'); $('#resp').classList.remove('watching'); $('#hud').classList.remove('hide');
  $('#watchBar').classList.toggle('hide', !S.spectator); $('#chat').classList.toggle('hide', !S.online);
  const compactChat = S.touch || matchMedia('(max-width: 600px)').matches;
  $('#chat').classList.remove('chat-open'); $('#chat').classList.toggle('chat-compact', compactChat); $('#chatToggle').textContent = compactChat ? 'CHAT' : '−';
  $('#chatToggle').setAttribute('aria-expanded', String(!compactChat)); $('#chatToggle').setAttribute('aria-label', compactChat ? 'Open chat' : 'Collapse chat');
  $('#watchName').textContent = 'Waiting for players…';
  $('#touch').classList.toggle('hide', !S.touch || S.spectator); if (S.touch) placeJB();
  S.lockFailed = false; try { window.focus(); canvas.focus(); } catch {}
  if (!S.touch && !S.spectator) { try { canvas.requestPointerLock?.()?.catch?.(() => { S.lockFailed = true; }); } catch { S.lockFailed = true; } }
  if (S.touch && !S.spectator && !document.fullscreenElement && !document.webkitFullscreenElement) toggleFS(true);
  if (S.online) netStart();
}

export function endMatch() {
  S.state = 'end'; document.exitPointerLock?.();
  $('#hud').classList.add('hide'); $('#touch').classList.add('hide'); $('#sb').classList.add('hide');
  const list = [...S.ents].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
  if (S.mode === 'tdm') {
    const k = [0, 0]; for (const e of S.ents) if (e.team >= 0) k[e.team] += e.kills;
    $('#win').textContent = k[0] === k[1] ? `DRAW ${k[0]} - ${k[1]}` : `${TEAM_NAME[k[0] > k[1] ? 0 : 1]} TEAM WINS  ${k[0]} - ${k[1]}`;
  } else $('#win').textContent = list[0] === S.P ? '🏆 YOU WIN!' : `${list[0].name} wins`;
  fillTable($('#et'), list); $('#end').classList.remove('hide');
}

export function setPause(v) {
  if (S.state !== 'play') return; S.paused = v; $('#pause').classList.toggle('hide', !v);
  if (v) { document.exitPointerLock?.(); S.fireHeld = false; S.ads = false; for (const k in S.keys) S.keys[k] = false; S.tj.f = S.tj.s = 0; S.tj.jump = false; }
  else if (!S.touch) canvas.requestPointerLock?.();
}

export function respawnPlayer() {
  const p = S.P;
  if (!p || p.alive || S.spectator || S.state !== 'play') return;
  if (S.respT > 0) { S.respawnQueued = true; $('#respawnNow').textContent = 'RESPAWN QUEUED'; return; }
  spawn(p); S.spectateId = null; S.spectateTarget = null; S.deathWatching = false;
  S.respawnQueued = false;
  $('#resp').classList.add('hide'); $('#resp').classList.remove('watching'); $('#spectateDeath').textContent = 'SPECTATE'; buildVM();
  if (net.on) sendState();
}

export function toMenu() {
  netStop(); S.state = 'menu'; S.paused = false; S.spectator = false; S.deathWatching = false; S.chatTyping = false; document.exitPointerLock?.();
  for (const id of ['end', 'pause', 'hud', 'touch']) $('#' + id).classList.add('hide');
  $('#menu').classList.remove('hide');
}

export function cycleSpectator(step = 1) {
  if (!S.spectator && !S.deathWatching) return;
  const live = S.ents.filter(e => e !== S.P && e.alive && (S.spectator ? e.id && (e.remote || e.nb) : (e.bot || e.remote || e.nb)));
  if (!live.length) { S.spectateId = null; S.spectateTarget = null; return; }
  const i = live.findIndex(e => e === S.spectateTarget || (S.spectateId && e.id === S.spectateId));
  const target = live[i < 0 ? 0 : (i + step + live.length) % live.length];
  S.spectateId = target.id || null; S.spectateTarget = S.deathWatching ? target : null;
}

export function spectateAfterDeath() {
  if (S.spectator || S.P?.alive || S.state !== 'play') return;
  S.deathWatching = true;
  $('#resp').classList.add('watching');
  cycleSpectator(1);
  $('#spectateDeath').textContent = 'SPECTATING · [ ] NEXT';
}

export function sim(dt) {
  const P = S.P;
  S.matchT -= dt; if (S.matchT <= 0) { endMatch(); return; }
  for (const e of S.ents) {
    if (e.remote) { // interpolate toward last network state
      const k = Math.min(1, 14 * dt);
      e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; e.z += (e.tz - e.z) * k; e.yaw += wrap(e.tyaw - e.yaw) * k; continue;
    }
    if (e.cool > 0) e.cool -= dt; if (e.prot > 0) e.prot -= dt;
    if (!e.alive) {
      if (e !== P) { e.respawn -= dt; if (e.respawn <= 0) spawn(e); }
      continue;
    }
    if(e.burstLeft>0){
      e.burstT-=dt;
      if(e.burstT<=0&&e.cool<=0){
        e.burstLeft--;e.inBurst=true;const fired=fire(e);e.inBurst=false;
        if(!fired)e.burstLeft=0;else if(e.burstLeft>0)e.burstT=.01;
      }
    }
    if (e.rel > 0 && !e.bot) { e.rel -= dt; if (e.rel <= 0) { const a = e.ammo[e.wi], n = Math.min(W[e.wi].mag - a.m, a.r); a.m += n; a.r -= n; } }
    if (e.bot) botAI(e, dt); else updPlayer(dt);
    move(e, dt);
    if (e.regen > 0) e.regen -= dt; else if (e.hp < e.mhp) e.hp = Math.min(e.mhp, e.hp + (e.bot ? 8 : 20) * dt);
  }
  if (P.alive) {
    const w = W[P.wi];
    if (S.fireHeld && (w.auto || !P.trig)) {
      if (P.ammo[P.wi].m <= 0) startReload(P);
      else if (fire(P, (S.ads ? .35 : 1) * (Math.hypot(P.vx, P.vz) > 3 ? (P.sprinting ? 2 : 1.6) : 1) * (P.grounded ? 1 : 2))) P.trig = true;
    }
    if (!S.fireHeld) P.trig = false;
  }
  updatePickups(dt);
  if (S.spectator) return;
  if (!P.alive) {
    S.respT = Math.max(0, S.respT - dt);
    const left = Math.ceil(S.respT), b = $('#respawnNow');
    $('#rc').textContent = left ? `RESPAWN IN ${left}` : 'READY';
    b.disabled = false;
    if (S.respawnQueued && S.respT <= 0) respawnPlayer();
    else if (!S.respawnQueued) b.textContent = S.respT > 0 ? `RESPAWN NOW · ${left}` : 'RESPAWN';
  }
}

// ---------- rooms ----------
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 4 }, () => CODE_CHARS[(Math.random() * CODE_CHARS.length) | 0]).join('');

// Create: uses the code typed in the box (3-6 letters/numbers) or picks a free random 4-letter one,
// then starts a room with the menu's map / mode / bot settings.
export async function createRoom(raw) {
  const cfg = S.cfg, custom = (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const start = code => { startMatch({ online: true, room: code, map: cfg.map, mode: cfg.mode, bots: cfg.bots }); toast('Room created. Code: ' + code + ' (share it with friends)', '#2a7a4a', 9000); };
  if (custom) {
    if (custom.length < 3) { toast('Room codes need at least 3 letters or numbers'); return; }
    const r = await probeRoom(custom);
    if (r.error) { toast('Could not reach the multiplayer server: ' + r.error, '#c33', 9000); return; }
    if (r.exists) { toast(`Room "${custom}" is already in use. Pick another code, or press Join Room.`); return; }
    start(custom); return;
  }
  for (let i = 0; i < 5; i++) {
    const code = genCode(), r = await probeRoom(code);
    if (r.error) { toast('Could not reach the multiplayer server: ' + r.error, '#c33', 9000); return; }
    if (!r.exists) { start(code); return; }
  }
  toast('Could not find a free room code, try again');
}

// Join: only the code is needed; the room's map / mode / bots are read from the room itself.
export async function joinRoom(raw) {
  const code = (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 3) { toast('Enter a room code first'); return; }
  const r = await probeRoom(code);
  if (r.error) { toast('Could not reach the multiplayer server: ' + r.error, '#c33', 9000); return; }
  const set = r.set || {};
  // Presence can be empty briefly even when the room channel is live. The actual
  // match uses that same channel, so let the join proceed after a negative probe.
  if (!r.exists) toast(`Connecting to room ${code}…`, '#d69a36', 5000);
  startMatch({ online: true, room: code, map: set.map || 'blockout', mode: set.mode || 'ffa', bots: set.bots ?? S.cfg.bots, diff:set.diff ?? S.cfg.diff });
}

export async function spectateRoom(raw) {
  const code = (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 3) { toast('Enter a live room code first'); return; }
  const r = await probeRoom(code);
  if (r.error) { toast('Could not reach the multiplayer server: ' + r.error, '#c33', 9000); return; }
  if (!r.exists) { toast(`Room "${code}" is not live right now`); return; }
  const set = r.set || {};
  startMatch({ online: true, spectator: true, room: code, map: set.map || 'blockout', mode: set.mode || 'ffa', bots: set.bots ?? S.cfg.bots, diff: set.diff ?? S.cfg.diff });
  toast('Spectating room ' + code, '#2a7a4a', 5000);
}
