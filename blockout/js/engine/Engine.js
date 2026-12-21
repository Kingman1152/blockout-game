// Renderer, scene, camera, viewmodel root.
import * as THREE from 'three';
import { S } from './gamestate.js?v=1.4';
import { $ } from './utils.js?v=1.4';
import { GRAPHICS, setFinishTextureQuality } from './SurfaceTextures.js?v=1.4';

export { THREE };
export const canvas = $('#c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: !S.touch, powerPreference: 'high-performance' });
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b6dd);
scene.fog = new THREE.Fog(0x9eb5c9, 45, 170);

export const cam = new THREE.PerspectiveCamera(90, 1, .05, 300);
cam.rotation.order = 'YXZ';
scene.add(cam);

scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.7));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(30, 60, 20);
Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 1, far: 260 });
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.035;
scene.add(sun);

export function applyGraphicsQuality(value = S.cfg.quality) {
  const name = GRAPHICS[value] ? value : 'high', quality = GRAPHICS[name];
  S.cfg.quality = name;
  setFinishTextureQuality(name);
  const ratio = S.touch ? Math.min(quality.pixelRatio, name === 'ultra' ? 1.55 : 1.4) : quality.pixelRatio;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratio));
  const shadows = quality.shadowSize > 0;
  renderer.shadowMap.enabled = shadows;
  sun.castShadow = shadows;
  if (shadows) {
    const size = S.touch ? Math.min(quality.shadowSize, 1024) : quality.shadowSize;
    sun.shadow.mapSize.set(size, size);
  }
  renderer.shadowMap.needsUpdate = true;
  sun.shadow.needsUpdate = true;
  resize();
  return name;
}
export function fitShadowMap(half) {
  const radius = Math.max(78, half * 1.42);
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, far: Math.max(200, half * 2.6) });
  sun.shadow.camera.updateProjectionMatrix();
}
applyGraphicsQuality();

export const vm = new THREE.Group();   // first-person weapon model
cam.add(vm);
export const boxGeo = new THREE.BoxGeometry(1, 1, 1);

export function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  $('#hint').classList.toggle('need', innerHeight > innerWidth);
}
export function initResize() {
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 200));
  resize();
}
