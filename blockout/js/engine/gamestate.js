// Single shared mutable state object (avoids circular-import headaches).
import { DEFAULT_SETTINGS, STORAGE_KEY } from '../../config.js?v=1.4';

export const S = {
  cfg: { ...DEFAULT_SETTINGS },
  ents: [],          // every entity: local player, bots, remote players
  remotes: {},       // remote human players by network id
  room: '',          // current online room code
  mapId: 'blockout', botFill: 6, // settings of the current match (own, or the joined room's)
  flashT: 0, vmMuzzle: null,
  nbots: {},         // online lobby bots by id (b0, b1, ...)
  P: null,           // local player
  state: 'menu',     // menu | play | end
  paused: false,
  online: false,
  spectator: false,
  chatTyping: false,
  mode: 'ffa',       // ffa | tdm
  matchT: 180,
  respT: 0,
  spectateId: null, // killer followed during the local player's respawn countdown
  spectateTarget: null,
  deathWatching: false,
  cameraMode: 'first', // first | third; death spectating always uses third person
  touch: matchMedia('(pointer:coarse)').matches ||
         (navigator.maxTouchPoints > 0 && !matchMedia('(any-pointer:fine)').matches),
  lockFailed: false,
  keys: {},
  ads: false,
  fireHeld: false,
  sbOn: false,
  tj: { f: 0, s: 0, sprint: false, jump: false }, // touch joystick
  hmT: 0
};

try { Object.assign(S.cfg, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')); } catch {}
if (!S.cfg.name) S.cfg.name = 'Player' + (100 + Math.floor(Math.random() * 900));

export const saveCfg = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S.cfg)); } catch {} };
