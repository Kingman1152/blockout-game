// Menu wiring, HUD updates, scoreboard, toasts, fullscreen.
import { S, saveCfg } from './gamestate.js?v=1.4';
import { W, TEAM_COL, TEAM_NAME } from './Weapons.js?v=1.4';
import { MAP_LIST } from './Maps.js?v=1.4';
import { world } from './Map.js?v=1.4';
import { $ } from './utils.js?v=1.4';
import { audio, vol } from './AudioManager.js?v=1.4';
import { switchW } from './Combat.js?v=1.4';
import { startMatch, toMenu, setPause, createRoom, joinRoom, spectateRoom, cycleSpectator, spectateAfterDeath, respawnPlayer } from './Game.js?v=1.4';
import { net, sendChat } from '../network/NetworkManager.js?v=1.4';
import { loadMap } from './Map.js?v=1.4';

export function toast(m, col = '#c33', ms = 4500) {
  const d = document.createElement('div'); d.textContent = m;
  d.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);background:' + col + ';color:#fff;padding:10px 16px;border-radius:8px;z-index:99;font-weight:700;max-width:90vw;text-align:center;touch-action:none;pointer-events:none';
  document.body.appendChild(d); setTimeout(() => d.remove(), ms);
}

export function toggleFS(silent) {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen)?.call(d); return; }
  const fn = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!fn || d.fullscreenEnabled === false) { if (silent !== true) toast('Fullscreen is blocked here. Open the game in its own browser tab (not an embedded preview).'); return; }
  const p = fn.call(el); p?.catch?.(() => { if (silent !== true) toast('Fullscreen was blocked. Open the game in its own browser tab.'); });
  try { screen.orientation?.lock?.('landscape')?.catch?.(() => {}); } catch {}
}

export function buildWbar() {
  const bar = $('#wbar'); bar.innerHTML = '';
  for(let i=0;i<5;i++) {
    const s = document.createElement('span'); s.dataset.slot=String(i); s.textContent = String(i+1); s.title = 'Empty slot';
    s.addEventListener('click', () => switchW(i));
    s.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); switchW(i); }, { passive: false });
    bar.appendChild(s);
  }
}

export function fillTable(t, list) {
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const col = e => S.mode === 'tdm' && e.team >= 0 ? ` style="color:#${TEAM_COL[e.team].toString(16).padStart(6, '0')}"` : '';
  t.innerHTML = '<tr><th>#</th><th>PLAYER</th><th>KILLS</th><th>DEATHS</th></tr>' +
    list.map((e, i) => `<tr class="${e === S.P ? 'me' : ''}"><td>${i + 1}</td><td${col(e)}>${esc(e.name)}</td><td>${e.kills}</td><td>${e.deaths}</td></tr>`).join('');
}

export function chatMessage(m) {
  if (!m || typeof m.t !== 'string') return;
  const log = $('#chatLog'); if (!log) return;
  const row = document.createElement('div'), name = document.createElement('b'), msg = document.createElement('span');
  name.className = 'chat-name'; name.textContent = String(m.n || 'Player').slice(0, 12) + ': ';
  msg.className = 'chat-text'; msg.textContent = m.t.slice(0, 140);
  row.append(name, msg); log.appendChild(row);
  while (log.children.length > 30) log.firstElementChild.remove();
  log.scrollTop = log.scrollHeight;
}

export function updateHUD(dt) {
  if (S.spectator) {
    $('#bl').classList.add('hide'); $('#br').classList.add('hide'); $('#score').classList.add('hide');
    $('#cross').style.display = 'none'; $('#scope').style.display = 'none';
    $('#time').textContent = net.on ? `${S.ents.filter(e => e.alive).length} LIVE` : 'CONNECTING…';
    $('#mode').textContent = `SPECTATING ROOM ${S.room} · ${world.name}`;
    $('#sb').classList.toggle('hide', !S.sbOn);
    if (S.sbOn) fillTable($('#sbt'), [...S.ents].sort((x, y) => y.kills - x.kills || x.deaths - y.deaths));
    return;
  }
  $('#bl').classList.remove('hide'); $('#br').classList.remove('hide'); $('#score').classList.remove('hide');
  const p = S.P, w = W[p.wi], a = p.ammo[p.wi];
  $('#hpn').textContent = Math.max(0, Math.ceil(p.hp)); $('#hpf').style.width = Math.max(0, p.hp / p.mhp * 100) + '%';
  $('#shn').textContent=Math.max(0,Math.ceil(p.shield));$('#shf').style.width=Math.max(0,p.shield/p.maxShield*100)+'%';
  $('#hpf').style.background = p.hp < 35 ? '#f55' : '#4f8';
  $('#ammo').textContent = p.rel > 0 ? 'RELOADING' : `${a.m} / ${a.r}`; $('#wn').textContent = w.n;
  [...$('#wbar').children].forEach((s, i) => {const wi=p.slots[i];s.textContent=wi==null?String(i+1):`${i+1} ${W[wi].n}`;s.title=wi==null?'Empty slot':W[wi].n;s.classList.toggle('on',i===p.slot);s.classList.toggle('off',wi==null);});
  if (S.online) $('#time').textContent = net.on ? `${S.ents.length} PLAYING` : 'CONNECTING…';
  else { const m = Math.max(0, S.matchT) | 0; $('#time').textContent = `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`; }
  const rank = [...S.ents].sort((x, y) => y.kills - x.kills).indexOf(p) + 1;
  const hex = t => '#' + TEAM_COL[t].toString(16).padStart(6, '0');
  if (S.mode === 'tdm') {
    const k = [0, 0]; for (const e of S.ents) if (e.team >= 0) k[e.team] += e.kills;
    $('#mode').innerHTML = `${S.online ? 'ROOM ' + S.room + ' · ' : ''}<span style="color:${hex(0)}">${TEAM_NAME[0]} ${k[0]}</span> · <span style="color:${hex(1)}">${k[1]} ${TEAM_NAME[1]}</span> · ${world.name}`;
    $('#score').innerHTML = `KILLS ${p.kills} · DEATHS ${p.deaths}<br>TEAM <b style="color:${hex(p.team)}">${TEAM_NAME[p.team]}</b>`;
  } else {
    $('#mode').textContent = `${S.online ? 'ROOM ' + S.room + ' · ' : ''}FREE FOR ALL · ${world.name}`;
    $('#score').innerHTML = `KILLS ${p.kills} · DEATHS ${p.deaths}<br>RANK ${rank}/${S.ents.length}`;
  }
  const v = $('#vig'); v.style.opacity = Math.max(0, (+v.style.opacity || 0) - dt * 1.2);
  if (S.hmT > 0) { S.hmT -= dt; if (S.hmT <= 0) $('#hm').className = ''; }
  $('#sb').classList.toggle('hide', !S.sbOn);
  if (S.sbOn) fillTable($('#sbt'), [...S.ents].sort((x, y) => y.kills - x.kills || x.deaths - y.deaths));
}

function bindSet(id, key, fmt, num = true) {
  const el = $('#' + id), out = $('#v' + id.slice(1)), cfg = S.cfg;
  el.value = cfg[key]; if (out) out.textContent = fmt ? fmt(cfg[key]) : cfg[key];
  el.addEventListener('input', () => { cfg[key] = num ? +el.value : el.value; if (out) out.textContent = fmt ? fmt(cfg[key]) : cfg[key]; saveCfg(); vol(); });
}

export function initMenu() {
  bindSet('sBots', 'bots'); bindSet('sSens', 'sens', v => (+v).toFixed(2)); bindSet('sFov', 'fov', v => v + '°');
  bindSet('sVol', 'vol', v => v + '%'); bindSet('sDiff', 'diff'); const sm = $('#sMap'); for (const m of MAP_LIST) { const o = document.createElement('option'); o.value = m.id; o.textContent = m.name; sm.appendChild(o); }
  bindSet('sMap', 'map', null, false); bindSet('sMode', 'mode', null, false); bindSet('sQuality', 'quality', null, false);
  $('#sQuality').addEventListener('change', () => { S.cfg.quality = $('#sQuality').value; saveCfg(); loadMap(S.cfg.map); });
  bindSet('sName', 'name', null, false);
  const rc = $('#sRoom'); rc.value = (S.cfg.room || '').toUpperCase();
  rc.addEventListener('input', () => { rc.value = rc.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); S.cfg.room = rc.value; saveCfg(); });

  const sel = () => document.querySelectorAll('.cls').forEach(b => b.classList.toggle('sel', b.dataset.c === S.cfg.cls));
  document.querySelectorAll('.cls').forEach(b => b.addEventListener('click', () => { S.cfg.cls = b.dataset.c; saveCfg(); sel(); })); sel();

  const busy = async fn => { // disable the room buttons while the server is being asked
    const bs = ['#create', '#join', '#spectate', '#play'].map(s => $(s)); bs.forEach(b => b.disabled = true);
    const old = document.body.style.cursor; document.body.style.cursor = 'progress';
    try { audio(); vol(); await fn(); } finally { bs.forEach(b => b.disabled = false); document.body.style.cursor = old; }
  };
  $('#play').addEventListener('click', () => busy(() => startMatch({ online: false })));
  $('#create').addEventListener('click', () => busy(() => createRoom($('#sRoom').value)));
  $('#join').addEventListener('click', () => busy(() => joinRoom($('#sRoom').value)));
  $('#spectate').addEventListener('click', () => busy(() => spectateRoom($('#sRoom').value)));
  $('#sRoom').addEventListener('keydown', e => { if (e.key === 'Enter') $('#join').click(); });
  $('#copyCode').addEventListener('click', () => {
    const msg = () => toast('Room code: ' + S.room, '#2a7a4a');
    try { navigator.clipboard.writeText(S.room).then(() => toast('Code copied: ' + S.room, '#2a7a4a'), msg); } catch { msg(); }
  });
  $('#again').addEventListener('click', () => { audio(); startMatch({ online: false }); });
  $('#tomenu').addEventListener('click', toMenu);
  $('#resume').addEventListener('click', () => setPause(false));
  $('#leave').addEventListener('click', toMenu);
  $('#watchPrev').addEventListener('click', () => cycleSpectator(-1));
  $('#watchNext').addEventListener('click', () => cycleSpectator(1));
  $('#spectateDeath').addEventListener('click', spectateAfterDeath);
  $('#watchLeave').addEventListener('click', toMenu);
  $('#watchJoin').addEventListener('click', () => startMatch({ online: true, room: S.room, map: S.mapId, mode: S.mode, bots: S.botFill, diff: S.cfg.diff }));
  const chatInput = $('#chatInput');
  const chatBox = $('#chat'), chatToggle = $('#chatToggle');
  chatToggle.addEventListener('click', () => {
    const open = chatBox.classList.toggle('chat-open'), compact = !open;
    chatBox.classList.toggle('chat-compact', compact);
    chatToggle.textContent = compact ? 'CHAT' : '−';
    chatToggle.setAttribute('aria-expanded', String(!compact));
    chatToggle.setAttribute('aria-label', compact ? 'Open chat' : 'Collapse chat');
    if (compact) chatInput.blur(); else chatInput.focus();
  });
  chatInput.addEventListener('focus', () => { S.chatTyping = true; });
  chatInput.addEventListener('blur', () => { S.chatTyping = false; });
  $('#chatForm').addEventListener('submit', e => { e.preventDefault(); if (sendChat(chatInput.value)) chatInput.value = ''; });
  const respawn = $('#respawnNow');
  respawn.addEventListener('click', respawnPlayer);
  respawn.addEventListener('pointerdown', e => { e.preventDefault(); respawnPlayer(); });
  respawn.addEventListener('pointerup', e => { e.preventDefault(); respawnPlayer(); });
  respawn.addEventListener('touchend', e => { e.preventDefault(); respawnPlayer(); }, { passive: false });
  $('#fsb').addEventListener('click', () => toggleFS()); $('#fs2').addEventListener('click', () => toggleFS());
}
