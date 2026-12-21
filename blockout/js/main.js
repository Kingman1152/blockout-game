// Entry point: wires every module together.
import { initResize } from './engine/Engine.js';
import { loadMap } from './engine/Map.js';
import { initInput } from './engine/InputManager.js';
import { initMenu } from './engine/UI.js';
import { startLoop } from './engine/gameloop.js';
import { S } from './engine/gamestate.js';

loadMap(S.cfg.map); // menu backdrop; the map is rebuilt at match start
initResize();
initInput();
initMenu();
startLoop();

const splashName = document.getElementById('splashName');
if (splashName) splashName.textContent = (S.cfg.name || 'PLAYER').trim().toUpperCase();
setTimeout(() => document.getElementById('splash')?.remove(), 1900);
