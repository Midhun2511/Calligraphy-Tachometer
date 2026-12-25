import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from './config.js';
import { ResponsiveCanvas } from './canvas.js';
import { InputManager } from './input.js';
import { GameLoop } from './loop.js';
import { Player } from './player.js';
import { FactoryWorld } from './game/factoryLevel.js';
import { ParticleSystem } from './particles.js';
import { MagicInkEffects } from './magicInk.js';
import { SteampunkEnvironment } from './steampunkBg.js';
import { CutsceneEngine } from './cutscene/cutsceneEngine.js';

const canvas = document.getElementById('gameCanvas');
const uiHint = document.getElementById('uiHint');

const rc = new ResponsiveCanvas(canvas);
const input = new InputManager(rc);
const world = new FactoryWorld();
const player = new Player(200, 660);
const particles = new ParticleSystem();
const magic = new MagicInkEffects();
const env = new SteampunkEnvironment();
const cutscene = new CutsceneEngine();

let score = 0;
let health = 3;
let invuln = 0;
let gameOver = false;
let checkpoint = { x: 200, y: 660 };
let shake = 0;

const checkpoints = [
  { x: 200, y: 660 },
  { x: 480, y: 660 },
  { x: 780, y: 660 },
  { x: 1120, y: 660 },
];

function resetGame() {
  score = 0;
  health = 3;
  invuln = 0;
  gameOver = false;
  checkpoint = { x: 200, y: 660 };
  player.reset(checkpoint.x, checkpoint.y);
  world.storyTriggers.forEach((t) => (t.fired = false));
  uiHint.textContent = '';
}

function damagePlayer() {
  if (invuln > 0 || gameOver) return;
  health -= 1;
  invuln = 1.4;
  shake = 12;
  particles.emitInkBurst(player.x, player.y - player.height * 0.5, 14, PALETTE.vermilionGlow);
  magic.triggerBurst(player.x, player.y - player.height * 0.5, PALETTE.vermilionGlow);
  if (health <= 0) {
    gameOver = true;
    uiHint.textContent = 'INKED OUT — PRESS R TO RETRY';
  } else {
    player.reset(checkpoint.x, checkpoint.y);
  }
}

function playCutscene(scriptName, onComplete = null) {
  player.locked = true;
  cutscene.play(scriptName, () => {
    player.locked = false;
    if (onComplete) onComplete();
  });
}

// Start the intro cutscene on first load
playCutscene('intro');

function update(dt) {
  if (cutscene.isActive()) {
    cutscene.update(dt);
    if (input.pointer.justPressed || input.wasKeyJustPressed('Space') || input.wasKeyJustPressed('Enter')) {
      cutscene.advance();
    }
    if (input.wasKeyJustPressed('Escape')) {
      cutscene.skip();
    }
    env.update(dt, 0.3);
    magic.update(dt);
    particles.update(dt, 0.2);
    world.update(dt);
    input.endFrame();
    return;
  }

  if (gameOver) {
    if (input.wasKeyJustPressed('KeyR')) resetGame();
    input.endFrame();
    return;
  }

  world.update(dt);
  env.update(dt, 0.3);
  magic.update(dt);
  particles.update(dt, 0.2);

  player.update(dt, input, world, input.pointer);

  for (const cp of checkpoints) {
    if (player.onGround && Math.abs(player.x - cp.x) < 40 && Math.abs(player.y - cp.y) < 30) {
      checkpoint = { x: cp.x, y: cp.y };
    }
  }

  const trig = world.checkStoryTriggers(player);
  if (trig) {
    playCutscene(trig.script);
    input.endFrame();
    return;
  }

  if (invuln <= 0) {
    const hazards = world.getHazards();
    for (const h of hazards) {
      const px = player.x;
      const py = player.y - player.height * 0.5;
      const dist = Math.hypot(px - h.x, py - h.y);
      if (dist < h.r + 22) { damagePlayer(); break; }
    }
    for (const pool of world.getInkPools()) {
      const px = player.x;
      const py = player.y;
      if (px > pool.x && px < pool.x + pool.w && py > pool.y - 10 && py < pool.y + pool.h + 10) {
        damagePlayer();
        break;
      }
    }
  }

  if (invuln > 0) invuln = Math.max(0, invuln - dt);
  if (shake > 0) shake = Math.max(0, shake - dt * 40);

  score += dt * 10;
  uiHint.textContent = `SCORE ${Math.floor(score)}  ·  INK ${health}/3`;

  input.endFrame();
}

function render() {
  rc.beginFrame();
  const ctx = rc.ctx;

  ctx.save();
  if (cutscene.isActive()) {
    const camShake = cutscene.shake;
    const sx = camShake > 0 ? (Math.random() - 0.5) * camShake : 0;
    const sy = camShake > 0 ? (Math.random() - 0.5) * camShake : 0;
    ctx.translate(VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2);
    ctx.scale(cutscene.camZoom, cutscene.camZoom);
    ctx.translate(-VIRTUAL_WIDTH / 2 + cutscene.camPanX + sx, -VIRTUAL_HEIGHT / 2 + cutscene.camPanY + sy);
  } else {
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }
  }

  env.render(ctx, cutscene.isActive() ? cutscene.bgTheme : 'dark');
  magic.renderWisps(ctx);
  magic.renderRuneCircle(ctx, VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.42, 240, PALETTE.goldLight, 0.18);

  particles.renderPetals(ctx);
  world.render(ctx);

  if (!gameOver && !cutscene.isActive()) {
    if (invuln <= 0) {
      player.render(ctx);
    } else if (Math.floor(invuln * 12) % 2 === 0) {
      player.render(ctx);
    }
  } else if (!gameOver && cutscene.isActive()) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    player.render(ctx);
    ctx.restore();
  }

  particles.renderSparks(ctx);
  magic.renderBursts(ctx);

  if (gameOver) {
    ctx.fillStyle = 'rgba(11,10,15,0.65)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.font = '700 64px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('墨 尽', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 - 30);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PRESS R TO RETRY', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 + 50);
  }

  ctx.restore();

  if (cutscene.isActive()) {
    ctx.save();
    ctx.setTransform(rc.dpr, 0, 0, rc.dpr, 0, 0);
    ctx.translate(rc.offsetX, rc.offsetY);
    ctx.scale(rc.scale, rc.scale);
    cutscene.render(ctx);
    ctx.restore();
  }

  rc.endFrame();
}

const loop = new GameLoop(update, render);
loop.start();

canvas.focus();
canvas.addEventListener('pointerdown', () => canvas.focus());

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && gameOver) resetGame();
});