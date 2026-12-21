// Builds / tears down the current arena from a map definition (Maps.js).
import { THREE, scene, boxGeo, applyGraphicsQuality, fitShadowMap } from './Engine.js?v=1.4';
import { MAPS } from './Maps.js?v=1.4';
import { GRAPHICS, makeSurfaceTexture } from './SurfaceTextures.js?v=1.4';
import { S } from './gamestate.js?v=1.4';

export const boxes = [], SPAWNS = [], PICKUP_SPOTS = [], CHEST_SPOTS = [];
export const world = { half: 50, id: 'blockout', name: 'Blockout' };

export const MAP_SCALE = 1.3;
let objs = [], mats = {}, textures = [], activeSurface = 'concrete', activeQuality = 'high', surfaceMaps = null;
const SURFACE_BY_MAP = { warehouse: 'metal', colosseum: 'stone', labyrinth: 'tech', terraces: 'terrain', redrock: 'rock', skyport: 'metal', foundry: 'metal', overgrowth: 'terrain', frostline: 'ice', sunken: 'stone', mesa: 'rock', nightmarket: 'night', crater: 'rock', canyon: 'rock' };
function getSurfaceMap() {
  if (!surfaceMaps) {
    const map = makeSurfaceTexture(activeSurface, activeQuality), bumpMap = map.clone();
    bumpMap.colorSpace = THREE.NoColorSpace; bumpMap.needsUpdate = true;
    textures.push(map, bumpMap); surfaceMaps = { map, bumpMap };
  }
  return surfaceMaps;
}
function material(col, surface = activeSurface) {
  const key = `${col}:${surface}`;
  if (mats[key]) return mats[key];
  if (surface !== activeSurface) surfaceMaps = null;
  activeSurface = surface;
  const maps = getSurfaceMap();
  return mats[key] = new THREE.MeshStandardMaterial({ color: col, map: maps.map, bumpMap: maps.bumpMap, bumpScale: GRAPHICS[activeQuality].bump, roughness: surface === 'metal' ? .66 : .78, metalness: surface === 'metal' || surface === 'tech' ? .18 : .05 });
}
const mat = col => material(col);
function makeChamferedBox() {
  const s = new THREE.Shape(), a = .46;
  s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .92, steps: 1, bevelEnabled: true, bevelSegments: 1, bevelSize: .04, bevelThickness: .04, curveSegments: 1 });
  g.translate(0, 0, -.46); return g;
}
const coverGeo = makeChamferedBox();
const sharedGeometries = new Set([boxGeo, coverGeo]);
const edgeColor = col => {
  const r=(col>>16)&255,g=(col>>8)&255,b=col&255;
  return (Math.min(255,r+56)<<16)|(Math.min(255,g+56)<<8)|Math.min(255,b+56);
};

function rng(seed) {
  let s = seed;
  return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function clear() {
  for (const o of objs) {
    scene.remove(o);
    if (o.geometry && !sharedGeometries.has(o.geometry)) o.geometry.dispose();
    if (o.material && !o.userData.shared) {
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      for (const material of materials) material.dispose();
    }
  }
  objs = []; for (const k in mats) mats[k].dispose(); mats = {};
  for (const texture of textures) texture.dispose(); textures = []; surfaceMaps = null;
  boxes.length = 0; SPAWNS.length = 0; PICKUP_SPOTS.length = 0; CHEST_SPOTS.length = 0;
}

function box(cx, cz, w, d, h, y0 = 0, col = 0x5a6b82) {
  // Keep raw collision boxes during map generation; builders use these to avoid
  // overlaps. Collision bounds are expanded together after the full layout is built.
  boxes.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, y0, y1: y0 + h });
  const m = new THREE.Mesh(coverGeo, mat(col)); m.scale.set(w * MAP_SCALE, h, d * MAP_SCALE); m.position.set(cx * MAP_SCALE, y0 + h / 2, cz * MAP_SCALE);
  m.castShadow = true; m.receiveShadow = true; m.userData.shared = true; scene.add(m); objs.push(m);
  // Colored top plates give cover, pillars, stairs and walls a finished edge across every arena.
  if (h >= 2 && w >= 2.5 && d >= 2.5 && w <= 32 && d <= 32) {
    const edge = new THREE.Mesh(coverGeo, mat(edgeColor(col)));
    edge.scale.set(w * .88 * MAP_SCALE, .08, d * .88 * MAP_SCALE); edge.position.set(cx * MAP_SCALE, y0 + h + .04, cz * MAP_SCALE);
    edge.castShadow = true; edge.receiveShadow = true; edge.userData.shared = true; scene.add(edge); objs.push(edge);
  }
  // Medium cover gets inset-looking ID plates on each face, so structures read as built objects instead of raw blocks.
  if (h >= 2.5 && w >= 4 && d >= 4 && w <= 24 && d <= 24) {
    const y = y0 + h * .62, ph = Math.min(.38, h * .24), detail = mat(edgeColor(col));
    for (const side of [-1, 1]) {
      const faceZ = new THREE.Mesh(boxGeo, detail); faceZ.scale.set(w * .5 * MAP_SCALE, ph, .025); faceZ.position.set(cx * MAP_SCALE, y, cz * MAP_SCALE + side * (d * .5 * MAP_SCALE + .014)); faceZ.userData.shared = true; scene.add(faceZ); objs.push(faceZ);
      const faceX = new THREE.Mesh(boxGeo, detail); faceX.scale.set(.025, ph, d * .5 * MAP_SCALE); faceX.position.set(cx * MAP_SCALE + side * (w * .5 * MAP_SCALE + .014), y, cz * MAP_SCALE); faceX.userData.shared = true; scene.add(faceX); objs.push(faceX);
    }
  }
}
// Stairs rise from (x,z) in direction (dx,dz); step height sh keeps them walkable (auto-step <= 0.5).
function stairs(x, z, dx, dz, n, width, len, sh, col) {
  for (let i = 0; i < n; i++) {
    const cx = x + dx * (i + .5) * len, cz = z + dz * (i + .5) * len;
    box(cx, cz, dx ? len : width, dx ? width : len, (i + 1) * sh, 0, col);
  }
}
function walls(half) {
  box(0, -half - 1, half * 2 + 4, 2, 12, 0, 0x45566b); box(0, half + 1, half * 2 + 4, 2, 12, 0, 0x45566b);
  box(-half - 1, 0, 2, half * 2, 12, 0, 0x45566b); box(half + 1, 0, 2, half * 2, 12, 0, 0x45566b);
  // Raised coping makes the arena boundary read as a finished structure from below.
  const cap = 0x71869a, y = 11.75;
  box(0, -half - 1, half * 2 + 4, 2.4, .5, y, cap); box(0, half + 1, half * 2 + 4, 2.4, .5, y, cap);
  box(-half - 1, 0, 2.4, half * 2, .5, y, cap); box(half + 1, 0, 2.4, half * 2, .5, y, cap);
  for (let p = -half + 8; p < half; p += 16) {
    box(p, -half - 1, 2.2, 2.5, 1.2, 0, 0x53697c); box(p, half + 1, 2.2, 2.5, 1.2, 0, 0x53697c);
    box(-half - 1, p, 2.5, 2.2, 1.2, 0, 0x53697c); box(half + 1, p, 2.5, 2.2, 1.2, 0, 0x53697c);
  }
}
function freeSpot(x, z, half, margin) {
  for (let r = 0; r < 24; r += 1.5) {
    const n = r ? 10 : 1;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (Math.abs(px) > half - 2 || Math.abs(pz) > half - 2) continue;
      if (!boxes.some(b => px > b.x0 - margin && px < b.x1 + margin && pz > b.z0 - margin && pz < b.z1 + margin)) return [px, pz];
    }
  }
  return [x, z];
}

// Small illuminated route pads give every arena a finished, easy-to-read perimeter.
function routePads(half, accent, offset = 0) {
  for (let i = 0; i < 8; i++) {
    const a = offset + i * Math.PI / 4, x = Math.cos(a) * half * .7, z = Math.sin(a) * half * .7;
    if (boxes.some(b => x + 1.45 > b.x0 && x - 1.45 < b.x1 && z + 1.45 > b.z0 && z - 1.45 < b.z1)) continue;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3 * MAP_SCALE, 1.45 * MAP_SCALE, .12, 12), mat(0x202b35));
    base.position.set(x, .06, z); base.receiveShadow = true; base.castShadow = true; base.userData.shared = true; scene.add(base); objs.push(base);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.02 * MAP_SCALE, .055, 6, 20), mat(accent));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, .14, z); ring.userData.shared = true; scene.add(ring); objs.push(ring);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(.18 * MAP_SCALE, .24 * MAP_SCALE, .045, 8), mat(accent));
    core.position.set(x, .15, z); core.userData.shared = true; scene.add(core); objs.push(core);
  }
}

const WEAPON_LIST = [3, 2, 5, 1, 0, 6, 7, 8, 9, 10, 11, 12, 0, 2, 3, 5, 4, 1, 6, 7, 8, 9];

export function loadMap(id) {
  clear();
  applyGraphicsQuality(S.cfg.quality);
  activeQuality = S.cfg.quality;
  const def = MAPS[id] || MAPS.blockout;
  activeSurface = SURFACE_BY_MAP[def.id] || 'concrete';
  const cfg = def.build({ rnd: rng(def.seed), boxes, box, stairs, walls });
  for (const b of boxes) { b.x0 *= MAP_SCALE; b.x1 *= MAP_SCALE; b.z0 *= MAP_SCALE; b.z1 *= MAP_SCALE; }
  const half = cfg.half * MAP_SCALE;
  world.half = half; world.id = def.id; world.name = def.name;
  fitShadowMap(half);

  scene.background.set(cfg.sky);
  scene.fog.color.set(cfg.fog[0]); scene.fog.near = cfg.fog[1]; scene.fog.far = cfg.fog[2];

  const maps = getSurfaceMap(), floorTexture = maps.map.clone(), floorBump = maps.bumpMap.clone();
  floorTexture.repeat.set(half / 6, half / 6); floorTexture.needsUpdate = true;
  floorBump.repeat.set(half / 6, half / 6); floorBump.needsUpdate = true; textures.push(floorTexture, floorBump);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), new THREE.MeshStandardMaterial({ color: cfg.floor, map: floorTexture, bumpMap: floorBump, bumpScale: GRAPHICS[activeQuality].bump * .55, roughness: .88 }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); objs.push(fl);
  const g = new THREE.GridHelper(half * 2, cfg.half, cfg.grid[0], cfg.grid[1]); g.position.y = .02; scene.add(g); objs.push(g);
  routePads(half, cfg.grid[0], (def.seed % 8) * Math.PI / 64);

  for (const s of cfg.spawns) SPAWNS.push(freeSpot(s[0] * MAP_SCALE, s[1] * MAP_SCALE, half, 1.2 * MAP_SCALE));
  for (const s of (cfg.chestSpots || ringFallback(cfg.half * .55, 6))) { const p=freeSpot(s.x * MAP_SCALE,s.z * MAP_SCALE,half,1.2 * MAP_SCALE); CHEST_SPOTS.push({x:p[0],z:p[1]}); }

  const pr = rng(def.seed + 999), gap = (cfg.pickGap || 9) * MAP_SCALE, wanted = Math.ceil(cfg.pickups * 1.35);
  let tries = 0;
  while (PICKUP_SPOTS.length < wanted && tries++ < 1600) {
    let x, z;
    if (cfg.pickAt) { const c = cfg.pickAt[(pr() * cfg.pickAt.length) | 0]; x = c[0] * MAP_SCALE; z = c[1] * MAP_SCALE; }
    else { const f = freeSpot((pr() - .5) * (half * 2 - 12 * MAP_SCALE), (pr() - .5) * (half * 2 - 12 * MAP_SCALE), half, 1.4 * MAP_SCALE); x = f[0]; z = f[1]; }
    if (PICKUP_SPOTS.some(p => Math.hypot(p.x - x, p.z - z) < gap)) continue;
    if (SPAWNS.some(s => Math.hypot(s[0] - x, s[1] - z) < 4 * MAP_SCALE)) continue;
    if (CHEST_SPOTS.some(c => Math.hypot(c.x - x, c.z - z) < 3.5 * MAP_SCALE)) continue;
    PICKUP_SPOTS.push({ x, z, w: WEAPON_LIST[PICKUP_SPOTS.length % WEAPON_LIST.length] });
  }
}

function ringFallback(r,n) { return Array.from({length:n},(_,i)=>({x:Math.cos(i/n*Math.PI*2)*r,z:Math.sin(i/n*Math.PI*2)*r})); }
