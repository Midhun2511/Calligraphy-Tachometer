import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from './config.js';
import { ResponsiveCanvas } from './core/canvas.js';
import { InputManager } from './core/input.js';
import { GameLoop } from './core/loop.js';
import { LoadingScreen } from './screens/loadingScreen.js';
import { TitleScreen } from './screens/titleScreen.js';

const canvasEl = document.getElementById('gameCanvas');
const uiHintEl = document.getElementById('uiHint');

const responsiveCanvas = new ResponsiveCanvas(canvasEl);
const input = new InputManager(responsiveCanvas);

let activeScreen = null;
let transitionAlpha = 0;
let transitioningTo = null;

function setHint(text) {
  if (uiHintEl) {
    uiHintEl.textContent = text;
  }
}

const titleScreen = new TitleScreen();
const loadingScreen = new LoadingScreen(() => {
  if (!transitioningTo) {
    transitioningTo = titleScreen;
  }
});

activeScreen = loadingScreen;
activeScreen.enter();
setHint('Drag to paint ink & rev the tachometer');

const loop = new GameLoop(
  (dt) => {
    if (activeScreen) {
      activeScreen.update(dt, input);
    }

    if (transitioningTo) {
      transitionAlpha += dt * 2.2;
      if (transitionAlpha >= 1) {
        transitionAlpha = 1;
        activeScreen = transitioningTo;
        activeScreen.enter();
        transitioningTo = null;
        setHint('Calligraphy Tachometer — Initial Build Ready');
      }
    } else if (transitionAlpha > 0) {
      transitionAlpha = Math.max(0, transitionAlpha - dt * 1.8);
    }

    input.endFrame();
  },
  () => {
    responsiveCanvas.beginFrame();
    const ctx = responsiveCanvas.ctx;

    if (activeScreen) {
      activeScreen.render(ctx);
    }

    // Ink fade transition overlay
    if (transitionAlpha > 0) {
      ctx.save();
      ctx.fillStyle = PALETTE.inkDeep;
      ctx.globalAlpha = transitionAlpha;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      ctx.restore();
    }

    responsiveCanvas.endFrame();
  }
);

loop.start();
