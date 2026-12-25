import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { MagicInkEffects } from '../effects/magicInk.js';
import { ParticleSystem } from '../effects/particles.js';
import { drawAkiro, drawMira, drawLordObsidian } from '../entities/characters.js';

const SCENES = [
  {
    speaker: 'LORD OBSIDIAN',
    kanji: '黒鉄',
    color: PALETTE.vermilionGlow,
    text: 'Impossible! The five flywheels were meant to tear your rhythm apart!',
    cam: { x: 880, y: 340, zoom: 1.24 },
    focus: 'obsidian',
    expression: 'SHOCKED',
    sfx: 'thunder',
    bg: 'storm',
    shake: 10,
  },
  {
    speaker: 'AKIRO',
    kanji: '暁',
    color: PALETTE.goldLight,
    text: 'A brush moves with the heart, not by force. Feel the final stroke!',
    cam: { x: 400, y: 350, zoom: 1.22 },
    focus: 'akiro',
    expression: 'FIERCE',
    sfx: 'slash',
    bg: 'storm',
    shake: 8,
  },
  {
    speaker: 'MIRA',
    kanji: '未羅',
    color: PALETTE.cyanGlow,
    text: 'Synchronization locked at 100%! All ink conduits are aligned, Akiro!',
    cam: { x: 560, y: 360, zoom: 1.16 },
    focus: 'mira',
    expression: 'TRIUMPHANT',
    sfx: 'chime',
    bg: 'surge',
    shake: 5,
  },
  {
    speaker: 'LORD OBSIDIAN',
    kanji: '黒鉄',
    color: PALETTE.vermilionGlow,
    text: 'My Obsidian Seal... shattering?! No! The tower cannot obey silence!',
    cam: { x: 860, y: 345, zoom: 1.3 },
    focus: 'obsidian',
    expression: 'DEFEATED',
    sfx: 'boom',
    bg: 'shatter',
    shake: 18,
  },
  {
    speaker: 'AKIRO',
    kanji: '暁',
    color: PALETTE.goldLight,
    text: 'The gears rest at last. Let the parchment dry beneath a quiet dawn.',
    cam: { x: 640, y: 360, zoom: 1.0 },
    focus: 'dawn',
    expression: 'PEACE',
    sfx: 'chime',
    bg: 'dawn',
    shake: 0,
  },
  {
    speaker: 'NARRATOR',
    kanji: '完',
    color: PALETTE.washiLight,
    text: 'And so the Grand Ink Tower fell still — its tachometer tuned to harmony once more.',
    cam: { x: 640, y: 350, zoom: 1.02 },
    focus: 'dawn',
    expression: 'FINALE',
    sfx: 'chime',
    bg: 'dawn',
    shake: 0,
  },
];

/**
 * Anime-style Final Confrontation cutscene with cinematic camera transitions,
 * character expressions, animated typewriter dialogue, villain reactions,
 * synthesized Web Audio dramatic SFX, and a dawn finale sequence.
 */
export class FinalConfrontationScreen {
  constructor(onFinish) {
    this.onFinish = onFinish;
    this.magicInk = new MagicInkEffects();
    this.particles = new ParticleSystem();

    this.time = 0;
    this.sceneIndex = 0;
    this.typedChars = 0;
    this.typeTimer = 0;
    this.cam = { x: 640, y: 360, zoom: 1.0 };
    this.shake = 0;
    this.flash = 0;
    this.audioCtx = null;
    this.finished = false;
  }

  enter() {
    this.time = 0;
    this.sceneIndex = 0;
    this.typedChars = 0;
    this.typeTimer = 0;
    this.cam = { x: 640, y: 360, zoom: 1.0 };
    this.shake = 0;
    this.flash = 0.7;
    this.finished = false;
    this._triggerSceneEffects(SCENES[0]);
  }

  _playSfx(type) {
    try {
      if (!this.audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'boom') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
      } else if (type === 'thunder') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(95, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.35);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'slash') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(820, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.24);
      } else if (type === 'chime') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.35);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.62);
      }
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  _triggerSceneEffects(scene) {
    this.typedChars = 0;
    this.typeTimer = 0;
    this.shake = scene.shake || 0;
    this.flash = scene.bg === 'shatter' || scene.bg === 'surge' ? 0.65 : 0.25;
    this._playSfx(scene.sfx);

    if (scene.focus === 'obsidian') {
      this.magicInk.triggerBurst(920, 360, PALETTE.vermilionGlow);
      this.particles.emitInkBurst(920, 360, 18, PALETTE.vermilionGlow);
    } else if (scene.focus === 'akiro') {
      this.magicInk.triggerBurst(310, 380, PALETTE.goldLight);
    } else if (scene.focus === 'mira') {
      this.magicInk.triggerBurst(490, 390, PALETTE.cyanGlow);
    }
  }

  _advance() {
    const scene = SCENES[this.sceneIndex];
    if (this.typedChars < scene.text.length) {
      this.typedChars = scene.text.length;
      return;
    }

    if (this.sceneIndex < SCENES.length - 1) {
      this.sceneIndex++;
      this._triggerSceneEffects(SCENES[this.sceneIndex]);
    } else if (!this.finished) {
      this.finished = true;
      if (this.onFinish) this.onFinish();
    }
  }

  update(dt, input) {
    this.time += dt;
    const scene = SCENES[this.sceneIndex];

    if (input.wasKeyJustPressed('Escape')) {
      if (this.onFinish) this.onFinish();
      return;
    }

    if (
      input.pointer.justPressed ||
      input.wasKeyJustPressed('Space') ||
      input.wasKeyJustPressed('Enter')
    ) {
      this._advance();
    }

    // Smooth typewriter effect
    if (this.typedChars < scene.text.length) {
      this.typeTimer += dt;
      while (this.typeTimer >= 0.028 && this.typedChars < scene.text.length) {
        this.typeTimer -= 0.028;
        this.typedChars++;
      }
    }

    // Smooth cinematic camera lerp
    const lerp = Math.min(1, dt * 3.8);
    this.cam.x += (scene.cam.x - this.cam.x) * lerp;
    this.cam.y += (scene.cam.y - this.cam.y) * lerp;
    this.cam.zoom += (scene.cam.zoom - this.cam.zoom) * lerp;

    this.shake *= 0.9;
    this.flash = Math.max(0, this.flash - dt * 1.9);

    this.magicInk.update(dt);
    this.particles.update(dt, scene.bg === 'dawn' ? 0.3 : 1.1);
  }

  render(ctx) {
    const scene = SCENES[this.sceneIndex];

    ctx.save();
    // Apply cinematic camera transform
    ctx.translate(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.5);
    ctx.scale(this.cam.zoom, this.cam.zoom);
    ctx.translate(
      -this.cam.x + (Math.random() - 0.5) * this.shake,
      -this.cam.y + (Math.random() - 0.5) * this.shake
    );

    this._renderBackdrop(ctx, scene.bg);
    this._renderCharacters(ctx, scene);

    this.magicInk.renderWisps(ctx);
    this.magicInk.renderBursts(ctx);
    this.particles.renderPetals(ctx);
    this.particles.renderSparks(ctx);
    ctx.restore();

    // Screen flash impact
    if (this.flash > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 245, 230, ${this.flash})`;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      ctx.restore();
    }

    // Anime widescreen letterbox bars
    ctx.fillStyle = '#07050a';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, 52);
    ctx.fillRect(0, VIRTUAL_HEIGHT - 52, VIRTUAL_WIDTH, 52);

    this._renderDialogueBox(ctx, scene);
  }

  _renderBackdrop(ctx, bgMode) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    if (bgMode === 'dawn') {
      grad.addColorStop(0, '#f5c27d');
      grad.addColorStop(0.45, '#e89578');
      grad.addColorStop(1, '#2d2236');
    } else if (bgMode === 'shatter') {
      grad.addColorStop(0, '#2a0d16');
      grad.addColorStop(0.5, '#180c18');
      grad.addColorStop(1, '#09060c');
    } else if (bgMode === 'surge') {
      grad.addColorStop(0, '#102433');
      grad.addColorStop(0.55, '#1c1830');
      grad.addColorStop(1, '#0b0912');
    } else {
      grad.addColorStop(0, '#140c21');
      grad.addColorStop(0.55, '#241428');
      grad.addColorStop(1, '#0c0811');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(-200, -150, VIRTUAL_WIDTH + 400, VIRTUAL_HEIGHT + 300);

    // Sun or eclipse orb
    ctx.save();
    ctx.fillStyle = bgMode === 'dawn' ? 'rgba(255, 240, 200, 0.55)' : 'rgba(214, 59, 47, 0.32)';
    ctx.beginPath();
    ctx.arc(640, bgMode === 'dawn' ? 280 : 250, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this.magicInk.renderRuneCircle(
      ctx,
      640,
      330,
      240,
      bgMode === 'dawn' ? PALETTE.goldLight : bgMode === 'surge' ? PALETTE.cyanGlow : PALETTE.vermilionGlow,
      0.22
    );
  }

  _renderCharacters(ctx, scene) {
    const obsidianRecoil = scene.expression === 'DEFEATED' ? Math.sin(this.time * 28) * 6 : 0;
    const obsidianAlpha = scene.bg === 'dawn' ? 0.0 : 1.0;

    drawAkiro(ctx, 315, 425, 1.25, this.time, scene.focus === 'akiro' || scene.focus === 'dawn');
    drawMira(ctx, 495, 435, 1.18, this.time, scene.focus === 'mira' || scene.focus === 'dawn');

    if (obsidianAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = obsidianAlpha;
      drawLordObsidian(ctx, 920 + obsidianRecoil, 410, 1.38, this.time, scene.focus === 'obsidian');
      ctx.restore();
    }

    // Expression badge floating near focused character
    if (scene.expression && scene.expression !== 'FINALE') {
      const bx = scene.focus === 'obsidian' ? 920 : scene.focus === 'mira' ? 495 : scene.focus === 'akiro' ? 315 : 640;
      const by = scene.focus === 'obsidian' ? 235 : 270;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = scene.color;
      ctx.font = '900 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`[ ${scene.expression} ]`, bx, by + Math.sin(this.time * 5) * 3);
      ctx.restore();
    }
  }

  _renderDialogueBox(ctx, scene) {
    const x = 110;
    const y = VIRTUAL_HEIGHT - 188;
    const w = VIRTUAL_WIDTH - 220;
    const h = 122;

    ctx.save();
    ctx.fillStyle = 'rgba(14, 10, 20, 0.9)';
    ctx.strokeStyle = scene.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    // Speaker tag
    ctx.fillStyle = scene.color;
    ctx.beginPath();
    ctx.roundRect(x + 22, y - 18, 250, 32, 6);
    ctx.fill();

    ctx.fillStyle = '#0d0912';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${scene.kanji}  ${scene.speaker}`, x + 36, y - 2);

    // Typewriter text
    const visibleText = scene.text.slice(0, this.typedChars);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '600 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(visibleText, x + 30, y + 54);

    // Advance prompt
    const done = this.typedChars >= scene.text.length;
    ctx.textAlign = 'right';
    ctx.fillStyle = done ? scene.color : 'rgba(246, 239, 226, 0.45)';
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      done
        ? this.sceneIndex === SCENES.length - 1
          ? 'CLICK OR PRESS ENTER TO FINISH ▶'
          : 'CLICK OR PRESS SPACE ▼'
        : '...',
      x + w - 24,
      y + h - 18
    );
    ctx.restore();
  }
}
