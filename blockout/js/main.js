// Entry point: wires every module together.
import { initResize } from './engine/Engine.js?v=1.3';
import { loadMap } from './engine/Map.js?v=1.3';
import { initInput } from './engine/InputManager.js?v=1.3';
import { initMenu } from './engine/UI.js?v=1.3';
import { startLoop } from './engine/gameloop.js?v=1.3';
import { S } from './engine/gamestate.js?v=1.3';

loadMap(S.cfg.map); // menu backdrop; the map is rebuilt at match start
initResize();
initInput();
initMenu();
startLoop();

setTimeout(() => document.getElementById('splash')?.remove(), 1900);
