import { ResponsiveCanvas } from './core/canvas.js';
import { InputManager } from './core/input.js';
import { GameLoop } from './core/loop.js';
import { SoundEngine } from './audio/soundEngine.js';
import { ScreenTransition } from './effects/cinematics.js';
import { LoadingScreen } from './screens/loadingScreen.js';
import { TitleScreen } from './screens/titleScreen.js';
import { CampaignScreen } from './screens/campaignScreen.js';
import { ForbiddenInkLaboratory } from './screens/laboratoryScreen.js';
import { GrandInkTower } from './screens/grandTowerScreen.js';
import { FinalConfrontationScreen } from './screens/finalConfrontationScreen.js';

const canvasEl = document.getElementById('gameCanvas');
const uiHintEl = document.getElementById('uiHint');

const rc = new ResponsiveCanvas(canvasEl);
const input = new InputManager(rc);
const sound = new SoundEngine();
const transition = new ScreenTransition();

let activeScreen = null;

function setHint(text) {
  if (uiHintEl) uiHintEl.textContent = text;
}

function switchTo(nextScreen, hint = '', enterArg = undefined) {
  if (transition.active) return;
  sound.playInkSplash();
  transition.start(() => {
    activeScreen = nextScreen;
    if (typeof nextScreen.enter === 'function') {
      nextScreen.enter(enterArg);
    }
    if (hint) setHint(hint);
  });
}

// Unlock Web Audio on first user interaction
let audioUnlocked = false;
function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  sound.startMusic();
}
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

// Construct all screens
const loadingScreen = new LoadingScreen(() => {
  switchTo(titleScreen, 'Arrow Keys / Click Menu • Press M to toggle Music');
});

const titleScreen = new TitleScreen(
  () => switchTo(loadingScreen, 'Drag to paint ink & charge the tachometer'),
  () => switchTo(campaignScreen, 'Select a level or press ESC for Menu'),
  () => switchTo(campaignScreen, 'Brass Workshop — Level II', 1),
  () => switchTo(labScreen, 'Forbidden Ink Laboratory — ESC for Menu'),
  () => switchTo(towerScreen, 'Grand Ink Tower — Lord Obsidian Boss Arena')
);

const campaignScreen = new CampaignScreen(
  () => switchTo(titleScreen, 'Calligraphy Tachometer — Main Menu'),
  () => switchTo(finalScreen, 'Final Confrontation — Click / Space to advance')
);

const labScreen = new ForbiddenInkLaboratory(() => {
  switchTo(titleScreen, 'Calligraphy Tachometer — Main Menu');
});

const towerScreen = new GrandInkTower(() => {
  switchTo(finalScreen, 'Final Confrontation — Click / Space to advance');
});

const finalScreen = new FinalConfrontationScreen(() => {
  sound.playVictory();
  switchTo(titleScreen, 'Thanks for playing Calligraphy Tachometer!');
});

// Boot directly into the playable anime loading screen
activeScreen = loadingScreen;
activeScreen.enter();
setHint('Drag to paint ink & rev the tachometer • Press M to mute');

const loop = new GameLoop(
  (dt) => {
    // Global mute toggle
    if (input.wasKeyJustPressed('KeyM')) {
      sound.setMuted(!sound.muted);
      setHint(sound.muted ? 'Audio Muted (Press M to unmute)' : 'Audio Unmuted');
    }

    if (activeScreen) {
      activeScreen.update(dt, input);
    }
    transition.update(dt);
    input.endFrame();
  },
  () => {
    rc.beginFrame();
    const ctx = rc.ctx;
    if (activeScreen) {
      activeScreen.render(ctx);
    }
    transition.render(ctx);
    rc.endFrame();
  }
);

loop.start();
