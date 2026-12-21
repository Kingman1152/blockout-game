// Keyboard, mouse, pointer-lock and touch controls.
import { canvas, applyGraphicsQuality } from './Engine.js?v=1.4';
import { S } from './gamestate.js?v=1.4';
import { W } from './Weapons.js?v=1.4';
import { $ } from './utils.js?v=1.4';
import { audio } from './AudioManager.js?v=1.4';
import { startReload, switchW, cycleW } from './Combat.js?v=1.4';
import { setPause, respawnPlayer, cycleSpectator } from './Game.js?v=1.4';
import { toggleFS } from './UI.js?v=1.4';
import { dropWeapon, interactChest } from './Pickups.js?v=1.4';

const GAMEKEYS = /^(Space|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Tab)$/;

export function placeJB() {
  const jb = $('#jb'), jk = $('#jk');
  jb.style.left = '28px'; jb.style.top = Math.max(80, innerHeight - 170) + 'px'; jk.style.transform = '';
}

export function initInput() {
  const cv = canvas, keys = S.keys, tj = S.tj;

  // keep keyboard focus inside embedded iframes (CodeHS etc.)
  addEventListener('pointerdown', () => { try { window.focus(); } catch {} }, true);
  addEventListener('load', () => { try { window.focus(); } catch {} });

  // a touch on a "desktop" device switches to touch UI
  addEventListener('touchstart', () => {
    if (S.touch) return; S.touch = true; applyGraphicsQuality(S.cfg.quality); document.body.classList.add('touch');
    if (S.online) { $('#chat').classList.remove('chat-open'); $('#chat').classList.add('chat-compact'); $('#chatToggle').textContent = 'CHAT'; $('#chatToggle').setAttribute('aria-expanded', 'false'); $('#chatToggle').setAttribute('aria-label', 'Open chat'); $('#chatInput').blur(); }
    if (S.state === 'play') { $('#touch').classList.remove('hide'); placeJB(); }
  }, { capture: true, passive: true });
  if (S.touch) document.body.classList.add('touch');

  addEventListener('keydown', e => {
    if (S.state !== 'play') return;
    if (S.chatTyping) {
      if (e.code === 'Escape') { e.preventDefault(); $('#chatInput').blur(); }
      return;
    }
    if (GAMEKEYS.test(e.code)) e.preventDefault();
    if (S.online && !S.paused && (e.code === 'KeyT' || (e.code === 'Enter' && (S.P?.alive || S.spectator)))) { e.preventDefault(); $('#chatInput').focus(); return; }
    if (e.code === 'Tab') { S.sbOn = true; return; }
    if (S.deathWatching) {
      if (e.code === 'BracketLeft') cycleSpectator(-1);
      if (e.code === 'BracketRight') cycleSpectator(1);
      if (e.code === 'Enter' || e.code === 'Space') respawnPlayer();
      return;
    }
    if (S.spectator) {
      if (e.code === 'BracketLeft') cycleSpectator(-1);
      if (e.code === 'BracketRight') cycleSpectator(1);
      return;
    }
    if (!S.P?.alive) { if (e.code === 'Enter' || e.code === 'Space') respawnPlayer(); return; }
    if (e.code === 'Escape') { if (document.pointerLockElement !== cv) setPause(!S.paused); return; }
    if (S.paused) return;
    if (!e.repeat) {
      keys[e.code] = true;
      if (e.code === 'KeyR') startReload(S.P);
      if (/^Digit[1-5]$/.test(e.code)) switchW(+e.code[5] - 1);
      if (e.code === 'KeyG' && S.P?.alive) dropWeapon(S.P.wi);
      if (e.code === 'KeyE') interactChest();
      if (e.code === 'KeyF') toggleFS();
      if (e.code === 'KeyV') S.cameraMode = S.cameraMode === 'third' ? 'first' : 'third';
    }
  });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Tab') S.sbOn = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; S.sbOn = false; });

  addEventListener('mousemove', e => {
    if (S.state !== 'play' || S.paused || S.chatTyping || (document.pointerLockElement !== cv && !S.lockFailed) || !S.P.alive) return;
    const P = S.P, s = .0022 * S.cfg.sens * (S.ads ? W[P.wi].zoom > 2 ? .35 : .7 : 1);
    P.yaw -= e.movementX * s; P.pitch = Math.max(-1.5, Math.min(1.5, P.pitch - e.movementY * s));
  });
  addEventListener('mousedown', e => {
    if (S.state !== 'play' || S.paused || e.target.closest('#wbar, #chat, #watchBar, #resp')) return;
    try { cv.focus(); } catch {}
    if (document.pointerLockElement !== cv && !S.lockFailed) { try { const r = cv.requestPointerLock?.(); r?.catch?.(() => { S.lockFailed = true; }); } catch { S.lockFailed = true; } }
    audio();
    if (e.button === 0) S.fireHeld = true; if (e.button === 2) S.ads = true;
  });
  addEventListener('mouseup', e => { if (e.button === 0) { S.fireHeld = false; S.P && (S.P.trig = false); } if (e.button === 2) S.ads = false; });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('wheel', e => { if (S.state === 'play' && !S.paused && !e.target.closest('#chat, #watchBar') && S.P.alive) cycleW(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  document.addEventListener('pointerlockerror', () => { S.lockFailed = true; });
  document.addEventListener('pointerlockchange', () => {
    if (!S.touch && S.state === 'play' && S.P?.alive && document.pointerLockElement !== cv && !S.paused && !S.lockFailed && !S.chatTyping) setPause(true);
  });

  // ---- touch controls ----
  const zone = $('#zone'), jb = $('#jb'), jk = $('#jk');
  let jId = null, jx = 0, jy = 0, lId = null, lx = 0, ly = 0;
  placeJB(); addEventListener('resize', () => { if (jId === null) placeJB(); });

  zone.addEventListener('touchstart', e => {
    e.preventDefault(); audio();
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * .45 && jId === null) { jId = t.identifier; jx = t.clientX; jy = t.clientY; jb.style.opacity = 1; jb.style.left = jx - 60 + 'px'; jb.style.top = jy - 60 + 'px'; jk.style.transform = ''; }
      else if (lId === null) { lId = t.identifier; lx = t.clientX; ly = t.clientY; }
    }
  }, { passive: false });
  zone.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === jId) {
        let dx = t.clientX - jx, dy = t.clientY - jy; const m = Math.hypot(dx, dy), r = 55; if (m > r) { dx *= r / m; dy *= r / m; }
        jk.style.transform = `translate(${dx}px,${dy}px)`; tj.s = dx / r; tj.f = -dy / r; tj.sprint = m > r * .95;
      } else if (t.identifier === lId && S.state === 'play' && !S.paused && S.P.alive) {
        const P = S.P, s = .0045 * S.cfg.sens * (S.ads ? .6 : 1);
        P.yaw -= (t.clientX - lx) * s; P.pitch = Math.max(-1.5, Math.min(1.5, P.pitch - (t.clientY - ly) * s)); lx = t.clientX; ly = t.clientY;
      }
    }
  }, { passive: false });
  const end = e => {
    for (const t of e.changedTouches) {
      if (t.identifier === jId) { jId = null; tj.f = tj.s = 0; tj.sprint = false; jb.style.opacity = .6; placeJB(); }
      if (t.identifier === lId) lId = null;
    }
  };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);

  document.querySelectorAll('.tb').forEach(b => {
    const a = b.dataset.a;
    b.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation(); audio(); b.classList.add('on');
      if (a === 'fire') S.fireHeld = true; if (a === 'ads') S.ads = !S.ads; if (a === 'jump') tj.jump = true;
      if (a === 'reload') startReload(S.P); if (a === 'swap') cycleW(1);
      if (a === 'view' && S.P?.alive) S.cameraMode = S.cameraMode === 'third' ? 'first' : 'third';
      if (a === 'drop' && S.P?.alive) dropWeapon(S.P.wi); if (a === 'open') interactChest();
      if (a === 'sb') S.sbOn = !S.sbOn; if (a === 'pause') setPause(true);
    }, { passive: false });
    const up = e => { e.preventDefault(); b.classList.remove('on'); if (a === 'fire') { S.fireHeld = false; S.P.trig = false; } if (a === 'jump') tj.jump = false; };
    b.addEventListener('touchend', up, { passive: false }); b.addEventListener('touchcancel', up, { passive: false });
  });
}
