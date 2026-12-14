/* Velma & Louise: House of X. Boots the game and wires the title screen. */
import './styles.css';
import { $ } from './lib/util.js';
import { game, world } from './game/state.js';
import { ROOMS } from './rooms/data.js';
import { loadRun } from './progress/storage.js';
import { setupScreens } from './ui/screens.js';
import { setupPuzzle, debugCur, openPuzzle, closePuzzle } from './ui/puzzle.js';
import { setupCalculator } from './ui/calculator.js';
import { setupInput, startLoop, walkTo } from './game/loop.js';
import { loadLevel, begin, nextRoom } from './game/flow.js';
import { skip as skipCutscene, cutsceneOn, seek as seekCutscene } from './game/cutscene.js';
import { velma, louise } from './rats/index.js';
import { camera } from './rooms/world.js';
import { setupDash, openDash } from './ui/dash.js';
import { renderStreak } from './ui/stickers.js';
import titleArt from './assets/title-rats.jpg';

setupScreens(); setupPuzzle(); setupCalculator(); setupInput(); setupDash();

// title screen: the painted portrait (a stylized copy of a family photo; the original isn't in the repo) and the streak
$('titleArt').src = titleArt;
renderStreak();
$('titleDash').addEventListener('click', () => openDash({ practice: true, onDone: renderStreak }));

// keep the Investigate button above the speech bubbles
const talk = $('talk');
new ResizeObserver(() => document.documentElement.style.setProperty('--talk-h', talk.offsetHeight + 'px')).observe(talk);

const run = loadRun();
if (run && run.level > 0 && run.level < ROOMS.length) {
  const c = $('contBtn'); c.hidden = false; c.textContent = `Continue in the ${ROOMS[run.level].short}`;
  c.onclick = () => begin(run.level, run.cheese || 0, run.head || 0, run.jokes);
}
$('startBtn').addEventListener('click', () => begin(0, 0, 0, []));
$('againBtn').addEventListener('click', () => { $('victory').hidden = true; begin(0, 0, 0, []); });

// test hook for automated playtests: open the game with #debug
if (location.hash === '#debug') window.__mr = { openDash, cur: debugCur, game, world, begin, walkTo, nextRoom, skipCutscene, cutsceneOn, seekCutscene, velma, louise, openPuzzle, closePuzzle, camera };

// title backdrop: kitchen preview
loadLevel(0, true); game.paused = true;
startLoop();
