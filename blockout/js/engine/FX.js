// Tracers, explosions, kill feed, hit marker.
import { THREE, scene, boxGeo } from './Engine.js?v=1.4';
import { S } from './gamestate.js?v=1.4';
import { $ } from './utils.js?v=1.4';
import { noise, tone } from './AudioManager.js?v=1.4';

const fx = [];
const trMat = new THREE.MeshBasicMaterial({ color: 0xffee99, transparent: true, opacity: .8 });

export function tracer(ax, ay, az, bx, by, bz, col) {
  const len = Math.hypot(bx - ax, by - ay, bz - az); if (len < .5) return;
  const m = new THREE.Mesh(boxGeo, col ? new THREE.MeshBasicMaterial({ color: col }) : trMat); m.scale.set(.025, .025, len);
  m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); m.lookAt(bx, by, bz); scene.add(m); fx.push({ m, t: .07, ownMaterial: !!col });
}
export function boom(x, y, z) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffaa33, transparent: true, opacity: .8 }));
  m.position.set(x, y, z); scene.add(m); fx.push({ m, t: .4, life: .4, grow: 5, ownGeometry: true, ownMaterial: true }); noise(.5, 300, .6);
}
export function updFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t -= dt;
    if (f.grow) { const k = 1 - f.t / f.life; f.m.scale.setScalar(.5 + f.grow * k); f.m.material.opacity = .8 * (1 - k); }
    if (f.t <= 0) { scene.remove(f.m); if (f.ownGeometry) f.m.geometry.dispose(); if (f.ownMaterial) f.m.material.dispose(); fx.splice(i, 1); }
  }
}
export function feed(txt) {
  const d = document.createElement('div'); d.textContent = txt; const f = $('#feed'); f.prepend(d);
  setTimeout(() => d.remove(), 4000); while (f.children.length > 5) f.lastChild.remove();
}
export function hitMark(head) {
  const h = $('#hm'); h.className = 'on' + (head ? ' hs' : ''); S.hmT = .15; tone(head ? 1500 : 900, .06, 'square', .08);
}
