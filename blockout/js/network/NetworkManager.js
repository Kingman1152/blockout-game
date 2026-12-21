// Multiplayer over Supabase Realtime (broadcast channel, no database tables needed).
//
// Events:  s = player state   f = shot visuals   h = hit (damage to a specific player)
//          x = kill notice
// The shooter detects hits; the victim's browser applies the damage.
import { SUPABASE, GAME } from '../../config.js?v=1.3';
import { S } from '../engine/gamestate.js?v=1.3';
import { W } from '../engine/Weapons.js?v=1.3';
import { r2 } from '../engine/utils.js?v=1.3';
import { mkRemote, refreshLook, disposeEnt } from '../engine/Player.js?v=1.3';
import { remoteTake, addRemoteDrop, remoteOpenChest, getRoomLoot, applyRoomLoot } from '../engine/Pickups.js?v=1.3';
import { botTick, applyBotList } from './BotHost.js?v=1.3';
import { tracer, boom, feed } from '../engine/FX.js?v=1.3';
import { gunSnd } from '../engine/AudioManager.js?v=1.3';
import { hurt } from '../engine/Combat.js?v=1.3';
import { chatMessage, toast } from '../engine/UI.js?v=1.3';

export const net = { on: false, ch: null, id: Math.random().toString(36).slice(2, 10), gen: 0, ready: false, t0: 0 };
let supa = null, netT = 0, settingsTimer = null, lastChatAt = 0;

function roomSettings() { return { map: S.mapId, mode: S.mode, bots: S.botFill, diff: S.cfg.diff }; }

export function send(ev, p) {
  if (net.on && net.ch) { try { net.ch.send({ type: 'broadcast', event: ev, payload: p }); } catch {} }
}

export function sendState() {
  const P = S.P; if (!P || S.spectator) return;
  send('s', { id: net.id, n: P.name, x: r2(P.x), y: r2(P.y), z: r2(P.z), yaw: r2(P.yaw), pi: r2(P.pitch), w: P.wi, t: P.team, a: P.alive ? 1 : 0, k: P.kills, d: P.deaths, hp:P.hp, sh:P.shield });
}

export function sendChat(raw) {
  if (!S.online || !net.on || !net.ch) { toast('Chat is connecting to the room'); return false; }
  const t = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  if (!t) return false;
  const now = performance.now(); if (now - lastChatAt < 700) return false; lastChatAt = now;
  const m = { id: net.id, n: String(S.cfg.name || 'Player').trim().slice(0, 12) || 'Player', t };
  send('chat', m); chatMessage(m); return true;
}

// called every frame by the game loop
export function netTick(dt) {
  if (!S.online) return;
  if (S.spectator) return;
  botTick(dt);
  if (!net.on) return;
  netT += dt; if (netT > GAME.NET_INTERVAL) { netT = 0; sendState(); }
}

function onState(m) {
  if (!m || m.id === net.id || S.state !== 'play') return;
  let e = S.remotes[m.id];
  if (!e) { e = mkRemote(m.id, m.n, m); feed(m.n + ' joined'); }
  if (e.name !== m.n || (S.mode === 'tdm' && (m.t === 0 || m.t === 1) && e.team !== m.t)) {
    e.name = m.n; if (S.mode === 'tdm' && (m.t === 0 || m.t === 1)) e.team = m.t; refreshLook(e);
  }
  e.name = m.n; e.tx = m.x; e.ty = m.y; e.tz = m.z; e.tyaw = m.yaw; e.tpitch = m.pi || 0; e.wi = m.w;
  e.kills = m.k; e.deaths = m.d; e.alive = !!m.a; e.seen = performance.now();
  if(Number.isFinite(m.hp))e.hp=m.hp;if(Number.isFinite(m.sh))e.shield=m.sh;
  if (e.mesh) e.mesh.visible = e.alive;
}

function dropRemote(e) {
  disposeEnt(e);
  const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1);
  delete S.remotes[e.id]; feed(e.name + ' left');
}
setInterval(() => {
  const now = performance.now();
  for (const id in S.remotes) { const e = S.remotes[id]; if (now - e.seen > GAME.NET_STALE_MS) dropRemote(e); }
}, 1000);

async function ensureSupa() {
  if (supa) return;
  // try the import-map copy first, then other CDNs in case one is blocked on this host
  const urls = ['@supabase/supabase-js', 'https://esm.sh/@supabase/supabase-js@2.45.4', 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm'];
  let last;
  for (const u of urls) {
    try {
      const m = await import(u);
      supa = m.createClient(SUPABASE.URL, SUPABASE.ANON_KEY, { realtime: { params: { eventsPerSecond: GAME.NET_EPS } } });
      return;
    } catch (e) { last = e; console.warn('supabase-js failed to load from', u, e); }
  }
  throw last || new Error('could not load supabase-js');
}

// Looks into a room without joining it. Rooms exist while anyone is inside; every member publishes the
// room's settings (map / mode / bots) via presence, so a joiner can pick them up from just the code.
// Resolves { exists, set } or { error: "reason" }.
export async function probeRoom(code) {
  try { await ensureSupa(); } catch (err) { return { error: 'could not load the Supabase library: ' + String(err && err.message || err) }; }
  return new Promise(resolve => {
    let ch; try { ch = supa.channel('blockout:' + code); } catch (err) { resolve({ error: 'client error: ' + (err && err.message || err) }); return; }
    let done = false, subscribed = false, t2 = null, emptySince = 0;
    const fin = r => {
      if (done) return; done = true; clearTimeout(tm); clearTimeout(t2);
      Promise.resolve(supa.removeChannel(ch)).catch(() => {}).then(() => resolve(r));
    };
    const tm = setTimeout(() => fin(subscribed ? { exists: false, set: null } : { error: 'timed out connecting (WebSocket blocked, or the Supabase project is paused / Realtime is off)' }), 9000);
    ch.on('presence', { event: 'sync' }, () => {
      let count = 0, set = null; const st = ch.presenceState();
      for (const k in st) for (const m of st[k]) { count++; if (m.set && !set) set = m.set; }
      if (count > 0) { fin({ exists: true, set }); return; }
      // Supabase emits an initial empty sync before the room's track has propagated.
      // Require a quiet period after subscription before treating that snapshot as empty.
      if (!emptySince) emptySince = performance.now();
      clearTimeout(t2);
      t2 = setTimeout(() => {
        const state = ch.presenceState(); let current = 0, currentSet = null;
        for (const k in state) for (const m of state[k]) { current++; if (m.set && !currentSet) currentSet = m.set; }
        fin({ exists: current > 0, set: currentSet });
      }, 1800);
    });
    ch.on('broadcast', { event: 'c' }, ({ payload }) => {
      if (payload && payload.set) fin({ exists: true, set: payload.set });
    });
    ch.subscribe((s, err) => {
      if (s === 'SUBSCRIBED') {
        subscribed = true;
        // A sync normally follows subscription; this also covers SDKs that omit an empty sync.
        t2 = setTimeout(() => {
          const state = ch.presenceState(); let count = 0, set = null;
          for (const k in state) for (const m of state[k]) { count++; if (m.set && !set) set = m.set; }
          fin({ exists: count > 0, set });
        }, 4500);
      }
      else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { console.warn('probe channel', s, err); fin({ error: s + (err ? ': ' + (err.message || err) : '') }); }
    });
  });
}

export async function netStart() {
  const my = ++net.gen; net.ready = false; net.t0 = performance.now();
  try {
    await ensureSupa();
    if (my !== net.gen) return;
    const room = S.room;
    const ch = supa.channel('blockout:' + room, { config: { broadcast: { self: false } } });

    ch.on('presence', { event: 'sync' }, () => {}); // keeps presence enabled
    ch.on('broadcast', { event: 's' }, ({ payload }) => onState(payload));
    ch.on('broadcast', { event: 'f' }, ({ payload: m }) => {
      if (S.state !== 'play' || !m || m.id === net.id) return;
      const w = W[m.w]; if (!w) return;
      gunSnd(w, true);
      for (const s of m.s) tracer(s[0], s[1], s[2], s[3], s[4], s[5]);
      if (m.r && m.s[0]) boom(m.s[0][3], m.s[0][4], m.s[0][5]);
    });
    ch.on('broadcast', { event: 'h' }, ({ payload: m }) => {
      const P = S.P;
      if (!m || S.state !== 'play' || !P) return;
      const a = S.remotes[m.from] || S.nbots[m.from] || { name: m.fn || '?', kills: 0, id: m.from };
      const wn = (W[m.w] || W[0]).n;
      if (m.to === net.id) { if (P.alive) hurt(P, m.d, a, !!m.h, wn); }
      else { const b = S.nbots[m.to]; if (b && !b.remote && b.alive) hurt(b, m.d, a, !!m.h, wn); } // a lobby bot I host
    });
    ch.on('broadcast', { event: 'x' }, ({ payload: m }) => {
      if (S.state !== 'play' || !m) return;
      feed(`${m.kn} [${m.w}${m.h ? ' â˜…' : ''}] ${m.vn}`);
      if (m.k === net.id && S.P) S.P.kills++;
      const kb = S.nbots[m.k]; if (kb && !kb.remote) kb.kills++; // a bot I host got a kill
    });

    ch.on('broadcast', { event: 'chat' }, ({ payload }) => chatMessage(payload));
    ch.on('broadcast', { event: 'b' }, ({ payload }) => applyBotList(payload));
    ch.on('broadcast', { event: 'c' }, () => {});
    ch.on('broadcast', { event: 'p' }, ({ payload: m }) => { if (m && S.state === 'play') remoteTake(m.i); });
    ch.on('broadcast', { event: 'd' }, ({ payload: m }) => { if(m&&S.state==='play')addRemoteDrop(m.i,m.w,m.x,m.z); });
    ch.on('broadcast', { event: 'o' }, ({ payload: m }) => { if(m&&S.state==='play')remoteOpenChest(m.i,m.loot,m.actor,m.w,m.pi); });
    ch.on('broadcast', { event: 'l' }, ({ payload: m }) => { if(m&&m.h&&m.h<net.id&&S.state==='play')applyRoomLoot(m); });

    net.ch = ch;
    ch.subscribe(st => {
      if (my !== net.gen) return;
      if (st === 'SUBSCRIBED') { net.on = true; toast((S.spectator ? 'Spectating room ' : 'Room ') + room, '#2a7a4a'); sendState();
        const announce = () => {
          if(my!==net.gen||!net.on)return;
          ch.send({type:'broadcast',event:'c',payload:{set:roomSettings()}});
          if(!S.spectator&&Object.keys(S.remotes).every(id=>net.id<id))ch.send({type:'broadcast',event:'l',payload:{h:net.id,...getRoomLoot()}});
        };
        announce(); clearInterval(settingsTimer); settingsTimer = setInterval(announce, 1000);
        try { ch.track({ n: S.cfg.name, set: roomSettings(), spectator: S.spectator }); } catch {}
        // team balance: after hearing from the room, join the smaller team
        setTimeout(() => {
          if (my !== net.gen) return; net.ready = true;
          if (S.spectator || S.mode !== 'tdm' || !S.P) return;
          const c = [0, 0]; for (const id in S.remotes) { const t = S.remotes[id].team; if (t === 0 || t === 1) c[t]++; }
          const nt = c[0] < c[1] ? 0 : c[1] < c[0] ? 1 : S.P.team;
          if (nt !== S.P.team) { S.P.team = nt; for (const e of S.ents) refreshLook(e); }
          sendState();
        }, 1500);
      }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { net.on = false; toast('Lost connection to multiplayer server (' + st + ')'); }
    });
  } catch (err) { toast('Multiplayer failed to load: ' + (err && err.message || err)); }
}

export function netStop() {
  net.gen++; net.on = false; clearInterval(settingsTimer); settingsTimer = null; const c = net.ch; net.ch = null;
  if (c && supa) { try { supa.removeChannel(c); } catch {} }
  S.remotes = {}; S.nbots = {}; net.ready = false;
}
