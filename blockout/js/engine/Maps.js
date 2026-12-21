// Map definitions. Each build(m) uses the builder API from Map.js and returns the map's look + spawns.
// Everything is seeded/deterministic so all online players get the identical map.
export const MAP_LIST = [
  { id: 'blockout',  name: 'Blockout' },
  { id: 'warehouse', name: 'Warehouse' },
  { id: 'colosseum', name: 'Colosseum' },
  { id: 'labyrinth', name: 'Labyrinth' },
  { id: 'terraces',  name: 'Terraces' }
];

const ring = (r, n, off = 0) => { const a = []; for (let i = 0; i < n; i++) { const t = off + i / n * Math.PI * 2; a.push([Math.cos(t) * r, Math.sin(t) * r]); } return a; };
const hitsAny = (m, x, z, s, pad) => m.boxes.slice(4).some(b => x + s / 2 + pad > b.x0 && x - s / 2 - pad < b.x1 && z + s / 2 + pad > b.z0 && z - s / 2 - pad < b.z1);

export const MAPS = {
  // ---------------------------------------------------------------- original
  blockout: { id: 'blockout', name: 'Blockout', seed: 1337, build(m) {
    const half = 50; m.walls(half);
    const spawns = ring(39, 12);
    const cols = [0x2774a8, 0x963f43, 0x477b65, 0x9a773b], hs = [1.2, 2.6, 4];
    m.box(0, 0, 10, 10, 4.5, 0, 0x5a6b82); m.box(0, 0, 4, 4, 1.2, 4.5, 0x5a6b82);
    let n = 0, tries = 0;
    while (n < 30 && tries++ < 400) {
      const x = (m.rnd() - .5) * 84, z = (m.rnd() - .5) * 84, w = 3 + m.rnd() * 5, d = 3 + m.rnd() * 5;
      if (Math.hypot(x, z) < 10) continue;
      if (spawns.some(p => Math.hypot(p[0] - x, p[1] - z) < w / 2 + d / 2 + 3.5)) continue;
      if (m.boxes.slice(4).some(b => x + w / 2 + 2 > b.x0 && x - w / 2 - 2 < b.x1 && z + d / 2 + 2 > b.z0 && z - d / 2 - 2 < b.z1)) continue;
      const h = hs[(m.rnd() * 3) | 0]; m.box(x, z, w, d, h, 0, cols[n % 4]);
      if (h > 2 && m.rnd() < .7) m.box(x + w / 2 + 1.2, z, 2, 2.5, 1.2, 0, 0x6a7b92);
      n++;
    }
    return { half, sky: 0x87b6dd, fog: [0x9eb5c9, 45, 170], floor: 0x303c4c, grid: [0x4a5a70, 0x3a475a], spawns, pickups: 12 };
  } },

  // ---------------------------------------------------------------- indoor racks + mezzanine
  warehouse: { id: 'warehouse', name: 'Warehouse', seed: 4242, build(m) {
    const half = 38; m.walls(half);
    for (const z of [-17, -8, 10, 19]) for (const [a, b] of [[-34, -12], [-6, 6], [12, 34]]) m.box((a + b) / 2, z, b - a, 2.4, 3.4, 0, 0x7a5c34);
    m.box(0, -33.5, 30, 4, 3, 0, 0x59636f);                       // mezzanine
    m.stairs(-12, -26.7, 0, -1, 6, 3, .8, .5, 0x6b7683);          // two stairways up to it
    m.stairs(12, -26.7, 0, -1, 6, 3, .8, .5, 0x6b7683);
    for (let i = 0; i < 14; i++) {
      const s = 2 + m.rnd() * 1.2, h = m.rnd() < .5 ? 1.2 : 2.4, x = (m.rnd() - .5) * 60, z = (m.rnd() - .5) * 8;
      if (hitsAny(m, x, z, s, 1)) continue; m.box(x, z, s, s, h, 0, 0xa07a3c);
    }
    return { half, sky: 0x232a33, fog: [0x232a33, 25, 90], floor: 0x3b3f45, grid: [0x555b64, 0x464b53], spawns: ring(31, 12), pickups: 12 };
  } },

  // ---------------------------------------------------------------- open arena, dais + pillars
  colosseum: { id: 'colosseum', name: 'Colosseum', seed: 777, build(m) {
    const half = 46; m.walls(half);
    m.box(0, 0, 16, 16, 2, 0, 0x8a7a58);                          // central dais, stairs on all four sides
    m.stairs(0, 12, 0, -1, 4, 5, 1, .5, 0x9c8b65); m.stairs(0, -12, 0, 1, 4, 5, 1, .5, 0x9c8b65);
    m.stairs(12, 0, -1, 0, 4, 5, 1, .5, 0x9c8b65); m.stairs(-12, 0, 1, 0, 4, 5, 1, .5, 0x9c8b65);
    for (const [x, z] of ring(21, 12)) m.box(Math.round(x), Math.round(z), 2.6, 2.6, 7, 0, 0xb7a67e);   // pillars
    for (const [x, z] of ring(33, 16, Math.PI / 16)) m.box(Math.round(x), Math.round(z), 3.5, 3.5, 1.4, 0, 0x9a8a63); // low cover
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { m.box(sx * 38, sz * 38, 7, 7, 1.3, 0, 0x8a7a58); m.box(sx * 38, sz * 38, 2.2, 2.2, 1.2, 1.3, 0x9c8b65); }
    return { half, sky: 0xe6c590, fog: [0xe0c08c, 60, 200], floor: 0xb69a68, grid: [0xa88f60, 0xa88f60], spawns: ring(40, 12, .2), pickups: 12 };
  } },

  // ---------------------------------------------------------------- close-quarters maze
  labyrinth: { id: 'labyrinth', name: 'Labyrinth', seed: 9001, build(m) {
    const N = 9, C = 8, half = 36; m.walls(half);
    const V = Array.from({ length: N }, () => Array(N).fill(true)), Hh = Array.from({ length: N }, () => Array(N).fill(true));
    const seen = Array.from({ length: N }, () => Array(N).fill(false)), st = [[0, 0]]; seen[0][0] = true;
    while (st.length) {
      const [i, j] = st[st.length - 1], nb = [];
      if (i > 0 && !seen[i - 1][j]) nb.push([i - 1, j, V, i - 1, j]);
      if (i < N - 1 && !seen[i + 1][j]) nb.push([i + 1, j, V, i, j]);
      if (j > 0 && !seen[i][j - 1]) nb.push([i, j - 1, Hh, i, j - 1]);
      if (j < N - 1 && !seen[i][j + 1]) nb.push([i, j + 1, Hh, i, j]);
      if (!nb.length) { st.pop(); continue; }
      const [ni, nj, arr, a, b] = nb[(m.rnd() * nb.length) | 0]; arr[a][b] = false; seen[ni][nj] = true; st.push([ni, nj]);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { if (i < N - 1 && V[i][j] && m.rnd() < .22) V[i][j] = false; if (j < N - 1 && Hh[i][j] && m.rnd() < .22) Hh[i][j] = false; }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < N; j++) if (V[i][j]) m.box(-half + (i + 1) * C, -half + (j + .5) * C, 1.2, C + 1.2, 4, 0, (i + j) % 2 ? 0x3f6a6e : 0x356064);
    for (let i = 0; i < N; i++) for (let j = 0; j < N - 1; j++) if (Hh[i][j]) m.box(-half + (i + .5) * C, -half + (j + 1) * C, C + 1.2, 1.2, 4, 0, (i + j) % 2 ? 0x3f6a6e : 0x356064);
    const cells = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) cells.push([-half + (i + .5) * C, -half + (j + .5) * C]);
    const sh = cells.slice(); for (let k = sh.length - 1; k > 0; k--) { const r = (m.rnd() * (k + 1)) | 0; [sh[k], sh[r]] = [sh[r], sh[k]]; }
    return { half, sky: 0x16222a, fog: [0x16222a, 12, 55], floor: 0x2a3a3d, grid: [0x3c5256, 0x30464a], spawns: sh.slice(0, 12), pickAt: cells, pickGap: 7.5, pickups: 14 };
  } },

  // ---------------------------------------------------------------- jump-up platforms
  terraces: { id: 'terraces', name: 'Terraces', seed: 31337, build(m) {
    const half = 46; m.walls(half);
    m.box(0, 0, 22, 22, 1, 0, 0x5f8a63); m.box(0, 0, 14, 14, 2, 0, 0x6f9a73); m.box(0, 0, 7, 7, 3, 0, 0x7faa83);
    m.stairs(0, 13, 0, -1, 2, 4, 1, .5, 0x7aa07d); m.stairs(0, -13, 0, 1, 2, 4, 1, .5, 0x7aa07d);
    m.stairs(13, 0, -1, 0, 2, 4, 1, .5, 0x7aa07d); m.stairs(-13, 0, 1, 0, 2, 4, 1, .5, 0x7aa07d);
    for (const [x, z] of ring(30, 8, Math.PI / 8)) { m.box(x, z, 9, 9, 1.2, 0, 0x8a7a5a); m.box(x + 1.5, z - 1.5, 2.2, 2.2, 1.1, 1.2, 0x9a8a6a); }
    for (let i = 0, t = 0; i < 12 && t < 200; t++) {
      const x = (m.rnd() - .5) * 84, z = (m.rnd() - .5) * 84, s = 2 + m.rnd() * 1.5, d = Math.hypot(x, z);
      if (d < 17 || Math.abs(d - 30) < 8 || hitsAny(m, x, z, s, 2)) continue;
      m.box(x, z, s, s, m.rnd() < .5 ? 1.2 : 2.4, 0, 0x6b6f5a); i++;
    }
    return { half, sky: 0xbfd8ee, fog: [0xcfe0ee, 60, 200], floor: 0x4d6b4f, grid: [0x5f7f61, 0x557557], spawns: ring(41, 12, .1), pickups: 12 };
  } }
};

// Ten larger arenas built from deterministic layout families. Their geometry,
// loot locations and spawn rings are generated from fixed seeds for multiplayer.
const EXPANSIONS = [
  ['redrock','Redrock Basin',0,0xb76b46,0x4d332b], ['skyport','Skyport',1,0x89b8cf,0x3e5665],
  ['foundry','Iron Foundry',2,0x5f6875,0x343a43], ['overgrowth','Overgrowth',3,0x80a76a,0x354b35],
  ['frostline','Frostline',4,0xc9e1eb,0x506675], ['sunken','Sunken City',5,0x67a5a0,0x29494b],
  ['mesa','Mesa Station',6,0xd6b36e,0x67513c], ['nightmarket','Night Market',7,0x9a72b0,0x34263f],
  ['crater','Crater Field',8,0x998b80,0x423b37], ['canyon','Canyon Run',9,0xd17d62,0x583b36]
];
const ringAt = (r, n, offset = 0) => ring(r, n, offset);
for (const [id, name, style, sky, floor] of EXPANSIONS) {
  const seed = 5011 + style * 1937;
  MAP_LIST.push({ id, name });
  MAPS[id] = { id, name, seed, build(m) {
    const half = 72; m.walls(half);
    // Each expansion has its own landmark and cover plan; seeds keep every layout deterministic.
    const col = [0xa86742,0x657a89,0x737b82,0x527349,0x8297a1,0x39746f,0x8d744d,0x765080,0x665b55,0x9b5947][style];
    if (style === 0) { // Redrock Basin: concentric broken canyon rings
      m.box(0,0,20,20,2,0,col);
      for (const [x,z] of ringAt(31,10,.12)) m.box(x,z,11,4,4.5,0,col);
      for (const [x,z] of ringAt(52,14,.22)) m.box(x,z,8,3,2.2,0,0x81513a);
    } else if (style === 1) { // Skyport: long runways and terminal islands
      for (const z of [-42,0,42]) m.box(0,z,108,5,2.4,0,col);
      for (const x of [-42,0,42]) for (const z of [-21,21]) m.box(x,z,13,13,4,0,0x506b7a);
      for (const x of [-58,58]) m.box(x,0,5,72,3,0,0x29343d);
    } else if (style === 2) { // Iron Foundry: dense staggered blocks around two hot lanes
      for (const z of [-46,-23,23,46]) for (const x of [-46,-23,23,46]) if ((x+z)%46===0) m.box(x,z,16,12,5,0,col);
      for (const x of [-12,12]) m.box(x,0,5,94,2,0,0xa94e35);
      for (const [x,z] of ringAt(38,8,Math.PI/8)) m.box(x,z,5,5,8,0,0x303944);
    } else if (style === 3) { // Overgrowth: branching paths around garden clearings
      for (const z of [-48,-24,0,24,48]) m.box(0,z,82,3,2,0,col);
      for (const x of [-48,-24,24,48]) m.box(x,0,3,82,2,0,col);
      for (const [x,z] of [[-36,-36],[-36,36],[36,-36],[36,36],[0,-36],[0,36]]) {
        m.box(x,z,15,15,1.4,0,0x6c8550); m.box(x,z,5,5,5,0,0x354b35);
      }
    } else if (style === 4) { // Frostline: central ice basin and radial fins
      m.box(0,0,24,24,1.5,0,col);
      for (let i=0;i<12;i++) { const a=i*Math.PI/6; m.box(Math.cos(a)*34,Math.sin(a)*34,15,4,5,0,col); }
      for (const [x,z] of ringAt(55,8,Math.PI/8)) m.box(x,z,8,8,2,0,0x506675);
    } else if (style === 5) { // Sunken City: offset street blocks and flooded plazas
      for (const z of [-48,-24,24,48]) for (const x of [-45,-15,15,45]) m.box(x+(z%48?7:-7),z,18,12,2.5,0,col);
      for (const [x,z] of [[-30,0],[0,-30],[30,0],[0,30]]) { m.box(x,z,18,18,.8,0,0x29494b); m.box(x,z,7,7,4,0,0x4e7772); }
    } else if (style === 6) { // Mesa Station: tiered central mesa with four approaches
      m.box(0,0,34,34,1.5,0,col); m.box(0,0,24,24,3,1.5,col); m.box(0,0,12,12,5,4.5,0x9b7448);
      for (const [x,z] of [[0,-32],[0,32],[-32,0],[32,0]]) m.stairs(x,z,x? -Math.sign(x):0,z? -Math.sign(z):0,5,8,2,1,0x9b7448);
      for (const [x,z] of ringAt(53,12,Math.PI/12)) m.box(x,z,6,6,2,0,0x67513c);
    } else if (style === 7) { // Night Market: narrow winding stalls with central boulevard
      for (const z of [-48,-32,-16,16,32,48]) for (const x of [-42,-21,21,42]) m.box(x,z,13,7,3,0,col);
      for (const x of [-52,52]) m.box(x,0,5,88,4,0,0x34263f);
      for (const [x,z] of ringAt(20,8,Math.PI/8)) m.box(x,z,5,5,5,0,0x9b72b0);
    } else if (style === 8) { // Crater Field: broken outer rim and crater terraces
      m.box(0,0,30,30,1,0,col); m.box(0,0,18,18,3,1,0x77706b);
      for (const [x,z] of ringAt(39,12,Math.PI/12)) m.box(x,z,12,5,3.5,0,col);
      for (const [x,z] of ringAt(59,16,Math.PI/16)) if (Math.abs(x)>12) m.box(x,z,8,4,1.6,0,0x514a45);
    } else { // Canyon Run: parallel ridges crossed by narrow bridges
      for (const x of [-48,-24,24,48]) m.box(x,0,9,104,6,0,col);
      for (const z of [-36,0,36]) for (const x of [-36,0,36]) m.box(x,z,24,4,1.5,0,0xb86e56);
      for (const z of [-52,52]) m.box(0,z,28,12,3,0,0x583b36);
    }
    const spawns = ringAt(59,16,Math.PI/16), chestSpots = ringAt(38,10,Math.PI/10).map(p=>({x:p[0],z:p[1]}));
    return { half, sky, fog:[sky,55,220], floor, grid:[col,0x303b44], spawns, chestSpots, pickups:18 };
  } };
}
