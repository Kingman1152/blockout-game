// Renderer, scene, camera, viewmodel root.
import * as THREE from 'three';
import { S } from './gamestate.js';
import { $ } from './utils.js';

export { THREE };
export const canvas = $('#c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: !S.touch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, S.touch ? 1.25 : 1.75));

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b6dd);
scene.fog = new THREE.Fog(0x9eb5c9, 45, 170);

export const cam = new THREE.PerspectiveCamera(90, 1, .05, 300);
cam.rotation.order = 'YXZ';
scene.add(cam);

scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.7));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(30, 60, 20);
scene.add(sun);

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
