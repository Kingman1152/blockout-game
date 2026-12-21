// Picks the spawn point farthest from every living entity.
import { SPAWNS } from './Map.js?v=1.3';
import { S } from './gamestate.js?v=1.3';

export function pickSpawn(e) {
  let best = SPAWNS[0], bs = -1;
  for (const s of SPAWNS) {
    let m = 1e9;
    for (const o of S.ents) if (o !== e && o.alive) m = Math.min(m, Math.hypot(o.x - s[0], o.z - s[1]));
    m += Math.random() * 6;
    if (m > bs) { bs = m; best = s; }
  }
  return best;
}
