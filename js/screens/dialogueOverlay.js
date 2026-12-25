import {
  VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE, DIALOGUE,
} from '../config.js';
import { SPEAKERS, getLevelScript } from '../game/dialogue.js';
import { drawPortrait, PORTRAIT_ANCHOR } from '../entities/portraits.js';
import { SteampunkEnvironment } from '../environment/steampunkBg.js';
import { ParticleSystem } from '../effects/particles.js';
import { MagicInkEffects } from '../effects/magicInk.js';

/* =========================================================================
 * Cinematic dialogue overlay.
 *
 * Drives a script (array of beats) with:
 *   - typewriter text reveal + hold-to-fast-forward
 *   - animated anime portraits that swap with a cross-fade
 *   - expression changes per line
 *   - narration bars (no portrait)
 *   - branching choices
 *   - skip + auto-advance
 *
 * Usage:
 *   const dlg = new DialogueOverlay({ script, onComplete });
 *   dlg.start();
 *   // in your screen update(dt, input):  dlg.update(dt, input)
 *   // in your screen render(ctx):         dlg.render(ctx)
 *
 * While active, `dlg.active === true`. The overlay dims the scene behind it.
 * ========================================================================= */

const LINE_COOLDOWN = 0.12; // small delay before advancing so a mash doesn't skip 2 lines

export class DialogueOverlay {
  constructor({ script, onComplete, levelTitle = '' } = {}) {
    this.script = script || [];
    this.onComplete = onComplete || null;
    this.levelTitle = levelTitle;

    this.env = new SteampunkEnvironment();
    this.particles = new ParticleSystem();
    this.magicInk = new MagicInkEffects();

    this.active = false;
    this.done = false;

    this.index = -1;          // beat index
    this.beat = null;         // current beat
    this.visibleChars = 0;    // typewriter progress
    this.typing = false;
    this.cooldown = 0;

    this.time = 0;
    this.globalTime = 0;

    // Portrait state
    this.currentSpeaker = null;   // { id, name, title, color, side, expression }
    this.portraitFade = 1;        // 1 = fully visible
    this.portraitSlide = 0;       // 0 = in place, 1 = fully slid off
    this.prevSpeaker = null;
    this.prevFade = 0;

    // Choice state
    this.choice = null;
    this.hoveredChoice = -1;

    // Labels / jump targets
    this.labels = {};
    this._indexLabels();

    // Skip flag (Esc / held fast-forward)
    this.skipRequested = false;

    // Background tint (script can change via { type: 'bg' })
    this.bgTheme = 'dark';
    this.bgFlash = 0;
  }

  /* ---------------------------------------------------------------- *
   * Lifecycle
   * ---------------------------------------------------------------- */

  start() {
    this.active = true;
    this.done = false;
    this.index = -1;
    this.beat = null;
    this.visibleChars = 0;
    this.typing = false;
    this.cooldown = 0;
    this.time = 0;
    this.choice = null;
    this.hoveredChoice = -1;
    this.currentSpeaker = null;
    this.portraitFade = 1;
    this.portraitSlide = 0;
    this.prevSpeaker = null;
    this.prevFade = 0;
    this._advance();
  }

  _indexLabels() {
    this.labels = {};
    for (let i = 0; i < this.script.length; i++) {
      const b = this.script[i];
      if (b.type === 'label') this.labels[b.name] = i;
    }
  }

  /* ---------------------------------------------------------------- *
   * Beat flow
   * ---------------------------------------------------------------- */

  _advance() {
    // Walk forward until we find a renderable beat, resolving jumps/labels.
    let guard = 0;
    while (guard++ < 512) {
      this.index++;
      if (this.index >= this.script.length) {
        this._finish();
        return;
      }
      const b = this.script[this.index];

      if (b.type === 'label') continue;

      if (b.type === 'jump') {
        const target = this.labels[b.to];
        if (target !== undefined) {
          this.index = target;
          continue;
        }
        continue;
      }

      if (b.type === 'bg') {
        this.bgTheme = b.theme || 'dark';
        this.bgFlash = 0.4;
        continue;
      }

      // Renderable beat
      this.beat = b;
      this.time = 0;
      this.cooldown = LINE_COOLDOWN;

      if (b.type === 'line') {
        const sp = SPEAKERS[b.speaker] || SPEAKERS.narrator;
        this._setSpeaker({
          id: sp.id,
          name: sp.name,
          title: sp.title,
          color: sp.color,
          side: sp.side,
          expression: b.expression || 'neutral',
        });
        this.visibleChars = 0;
        this.typing = true;
      } else if (b.type === 'narrate') {
        this._setSpeaker(null);
        this.visibleChars = 0;
        this.typing = true;
      } else if (b.type === 'choice') {
        this.choice = b;
        this.hoveredChoice = -1;
        this.visibleChars = 0;
        this.typing = false;
      }

      // Small transition burst at the start of each beat
      if (b.type === 'line' || b.type === 'narrate') {
        this.magicInk.triggerBurst(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.5, PALETTE.goldLight);
      }
      return;
    }
    this._finish();
  }

  _setSpeaker(next) {
    // Begin a cross-fade from the previous speaker to the new one.
    if (this.currentSpeaker && next &&
      this.currentSpeaker.id === next.id &&
      this.currentSpeaker.side === next.side) {
      // Same character — just swap expression, no re-slide.
      this.currentSpeaker = next;
      return;
    }

    if (this.currentSpeaker && (!next || this.currentSpeaker.id !== next.id)) {
      this.prevSpeaker = this.currentSpeaker;
      this.prevFade = 1;
      this.portraitSlide = 1; // start slid-out
      this.portraitFade = 0;
    } else if (!this.currentSpeaker && next) {
      this.portraitSlide = 1;
      this.portraitFade = 0;
    }

    this.currentSpeaker = next;
  }

  _finish() {
    this.active = false;
    this.done = true;
    if (this.onComplete) this.onComplete();
  }

  /** Skip the entire script. */
  skip() {
    if (!this.active) return;
    this.skipRequested = true;
    this._finish();
  }

  /* ---------------------------------------------------------------- *
   * Per-frame update
   * ---------------------------------------------------------------- */

  update(dt, input) {
    if (!this.active) return;

    this.globalTime += dt;
    this.time += dt;
    this.bgFlash = Math.max(0, this.bgFlash - dt * 1.2);

    // Ambient effects keep running behind the dialogue.
    this.env.update(dt, 0.25);
    this.magicInk.update(dt);
    this.particles.update(dt, 0.2);

    // Portrait cross-fade / slide-in animation.
    if (this.currentSpeaker) {
      this.portraitFade = Math.min(1, this.portraitFade + dt / DIALOGUE.portraitFade);
      this.portraitSlide = Math.max(0, this.portraitSlide - dt * 3.2);
    }
    if (this.prevSpeaker) {
      this.prevFade = Math.max(0, this.prevFade - dt / DIALOGUE.portraitFade);
      if (this.prevFade <= 0) this.prevSpeaker = null;
    }

    // Cooldown gates input for a beat.
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);

    const p = input.pointer;
    const confirmPressed =
      input.wasKeyJustPressed('Space') ||
      input.wasKeyJustPressed('Enter') ||
      p.justPressed;

    const fastForward =
      input.keys.has('Space') ||
      input.keys.has('Enter') ||
      input.keys.has('ShiftLeft') ||
      input.keys.has('ShiftRight') ||
      p.down;

    // Esc skips the whole scene.
    if (input.wasKeyJustPressed('Escape')) {
      this.skip();
      return;
    }

    if (!this.beat) return;

    switch (this.beat.type) {
      case 'line':
      case 'narrate': {
        const text = this.beat.text || '';
        const total = text.length;

        if (this.typing) {
          const speed = fastForward
            ? DIALOGUE.fastCharsPerSecond
            : DIALOGUE.charsPerSecond;
          this.visibleChars = Math.min(total, this.visibleChars + speed * dt);
          if (this.visibleChars >= total) {
            this.visibleChars = total;
            this.typing = false;
            this.cooldown = LINE_COOLDOWN;
          }
        }

        if (confirmPressed && this.cooldown <= 0) {
          if (this.typing) {
            // First press: finish the typewriter immediately.
            this.visibleChars = total;
            this.typing = false;
            this.cooldown = LINE_COOLDOWN;
          } else {
            this._advance();
          }
        }
        break;
      }

      case 'choice': {
        // Hover detection against option rects.
        this.hoveredChoice = this._choiceHitTest(p.x, p.y);
        if (confirmPressed && this.cooldown <= 0) {
          let picked = this.hoveredChoice;
          if (picked === -1 && (input.wasKeyJustPressed('Enter') || input.wasKeyJustPressed('Space'))) {
            // Keyboard: pick first option if nothing hovered.
            picked = 0;
          }
          if (picked >= 0) {
            const opt = this.beat.options[picked];
            this.magicInk.triggerBurst(p.x || VIRTUAL_WIDTH * 0.5, p.y || VIRTUAL_HEIGHT * 0.7, PALETTE.cyanGlow);
            this._choose(opt);
          }
        }
        break;
      }

      default:
        break;
    }
  }

  _choose(opt) {
    this.choice = null;
    this.hoveredChoice = -1;
    if (opt && opt.next) {
      const target = this.labels[opt.next];
      if (target !== undefined) {
        this.index = target;
        this._advance();
        return;
      }
    }
    this._advance();
  }

  /* ---------------------------------------------------------------- *
   * Layout helpers
   * ---------------------------------------------------------------- */

  _choiceRects() {
    if (!this.beat || this.beat.type !== 'choice') return [];
    const opts = this.beat.options || [];
    const w = 720;
    const h = 54;
    const gap = 14;
    const totalH = opts.length * h + (opts.length - 1) * gap;
    const startY = VIRTUAL_HEIGHT * 0.5 - totalH * 0.5 + 40;
    const x = (VIRTUAL_WIDTH - w) * 0.5;
    return opts.map((_, i) => ({
      x, y: startY + i * (h + gap), w, h,
    }));
  }

  _choiceHitTest(px, py) {
    const rects = this._choiceRects();
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
    }
    return -1;
  }

  /* ---------------------------------------------------------------- *
   * Rendering
   * ---------------------------------------------------------------- */

  render(ctx) {
    if (!this.active) return;

    // ---- Cinematic letterbox + backdrop ----
    ctx.save();
    ctx.fillStyle = 'rgba(6, 5, 9, 0.55)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Environment behind the dialogue (keeps the scene alive)
    this.env.render(ctx, this.bgTheme);
    // Re-dim after the env render.
    ctx.fillStyle = 'rgba(6, 5, 9, 0.42)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Background flash on {type:'bg'}
    if (this.bgFlash > 0) {
      ctx.globalAlpha = this.bgFlash * 0.35;
      ctx.fillStyle = PALETTE.goldLight;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      ctx.globalAlpha = 1;
    }

    // Letterbox bars
    const barH = 54;
    ctx.fillStyle = '#050408';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, barH);
    ctx.fillRect(0, VIRTUAL_HEIGHT - barH, VIRTUAL_WIDTH, barH);
    ctx.fillStyle = 'rgba(217, 164, 65, 0.35)';
    ctx.fillRect(0, barH - 2, VIRTUAL_WIDTH, 2);
    ctx.fillRect(0, VIRTUAL_HEIGHT - barH, VIRTUAL_WIDTH, 2);

    // Level title tag in the top bar
    if (this.levelTitle) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(246, 239, 226, 0.75)';
      ctx.fillText(this.levelTitle.toUpperCase(), VIRTUAL_WIDTH * 0.5, barH * 0.5);
    }

    // Ambient wisps / petals (subtle, behind portraits)
    this.magicInk.renderWisps(ctx);
    this.particles.renderPetals(ctx);

    // ---- Portraits ----
    this._renderPortraits(ctx);

    // ---- Choice panel (replaces text box on choice beats) ----
    if (this.beat && this.beat.type === 'choice') {
      this._renderChoicePanel(ctx);
    } else {
      this._renderDialogueBox(ctx);
    }

    // Foreground sparkles
    this.magicInk.renderBursts(ctx);
    this.particles.renderSparks(ctx);

    // Skip hint
    this._renderSkipHint(ctx);

    ctx.restore();
  }

  _renderPortraits(ctx) {
    // Previous speaker fades out first.
    if (this.prevSpeaker) {
      this._renderSpeaker(ctx, this.prevSpeaker, this.prevFade, true);
    }
    // Current speaker fades in.
    if (this.currentSpeaker) {
      this._renderSpeaker(ctx, this.currentSpeaker, this.portraitFade, false);
    }
  }

  _renderSpeaker(ctx, speaker, alpha, isLeaving) {
    const anchor = PORTRAIT_ANCHOR[speaker.id] || { x: 0, y: 0, scale: 1 };
    const side = speaker.side === 'left' ? -1 : speaker.side === 'right' ? 1 : 0;
    const baseX =
      side === -1 ? VIRTUAL_WIDTH * 0.24 :
        side === 1 ? VIRTUAL_WIDTH * 0.76 :
          VIRTUAL_WIDTH * 0.5;

    const slide = (1 - (alpha || 0)) * 60 * side;
    const leaveOffset = isLeaving ? 90 * side : 0;
    const x = baseX + slide + leaveOffset;
    const y = VIRTUAL_HEIGHT * 0.62;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    // Soft glow behind the active speaker
    if (!isLeaving) {
      const glow = ctx.createRadialGradient(x, y - 180, 30, x, y - 180, 360);
      glow.addColorStop(0, this._hexToRgba(speaker.color, 0.28));
      glow.addColorStop(1, this._hexToRgba(speaker.color, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 180, 360, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw the bust
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(anchor.scale, anchor.scale);
    drawPortrait(ctx, speaker.id, speaker.expression, this.globalTime);
    ctx.restore();

    ctx.restore();
  }

  _renderDialogueBox(ctx) {
    const isNarrate = !this.beat || this.beat.type === 'narrate';
    const speaker = this.currentSpeaker;

    const boxH = DIALOGUE.boxHeight;
    const boxY = VIRTUAL_HEIGHT - boxH - 60;
    const boxX = 140;
    const boxW = VIRTUAL_WIDTH - 280;
    const pad = DIALOGUE.textPadding;

    // ---- Panel ----
    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.roundRect(boxX + 6, boxY + 8, boxW, boxH, 16);
    ctx.fill();

    // Body
    const grad = ctx.createLinearGradient(0, boxY, 0, boxY + boxH);
    grad.addColorStop(0, 'rgba(27, 22, 36, 0.96)');
    grad.addColorStop(1, 'rgba(16, 13, 21, 0.96)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 16);
    ctx.fill();

    // Border (speaker color or gold for narration)
    ctx.strokeStyle = isNarrate ? PALETTE.gold : (speaker ? speaker.color : PALETTE.gold);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 16);
    ctx.stroke();

    // Accent bar on the left
    ctx.fillStyle = isNarrate ? PALETTE.gold : (speaker ? speaker.color : PALETTE.gold);
    ctx.beginPath();
    ctx.roundRect(boxX + 12, boxY + 16, 6, boxH - 32, 3);
    ctx.fill();

    // ---- Name plate ----
    if (!isNarrate && speaker) {
      const nameW = 260;
      const nameH = 42;
      const nameX = boxX + 34;
      const nameY = boxY - nameH * 0.55;

      ctx.fillStyle = '#0d0b12';
      ctx.beginPath();
      ctx.roundRect(nameX, nameY, nameW, nameH, 10);
      ctx.fill();
      ctx.strokeStyle = speaker.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(nameX, nameY, nameW, nameH, 10);
      ctx.stroke();

      // Seal glyph
      ctx.fillStyle = speaker.color;
      ctx.beginPath();
      ctx.roundRect(nameX + 8, nameY + 8, 26, 26, 6);
      ctx.fill();
      ctx.fillStyle = '#0d0b12';
      ctx.font = '900 14px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const glyph = speaker.id === 'akiro' ? '墨' : speaker.id === 'mira' ? '時' : '王';
      ctx.fillText(glyph, nameX + 21, nameY + 22);

      // Name + title
      ctx.textAlign = 'left';
      ctx.fillStyle = speaker.color;
      ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(speaker.name, nameX + 46, nameY + 18);
      ctx.fillStyle = 'rgba(246, 239, 226, 0.6)';
      ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(speaker.title.toUpperCase(), nameX + 46, nameY + 34);
    }

    // ---- Text (typewriter) ----
    const text = (this.beat && this.beat.text) || '';
    const shown = text.slice(0, Math.floor(this.visibleChars));

    ctx.textAlign = isNarrate ? 'center' : 'left';
    ctx.textBaseline = 'top';

    if (isNarrate) {
      // Narration: centered italic, wrapped
      ctx.font = 'italic 600 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = PALETTE.washiLight;
      this._wrapText(ctx, shown, boxX + pad, boxY + pad + 16, boxW - pad * 2, 32, 'center');
    } else {
      ctx.font = '600 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = PALETTE.washiLight;
      this._wrapText(ctx, shown, boxX + pad + 20, boxY + pad, boxW - pad * 2 - 20, 32, 'left');
    }

    // ---- Continue arrow (blinking) ----
    if (!this.typing && this.cooldown <= 0 && text.length > 0) {
      const blink = 0.5 + 0.5 * Math.sin(this.globalTime * 6);
      const ax = boxX + boxW - 46;
      const ay = boxY + boxH - 38;
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.55 * blink;
      ctx.fillStyle = isNarrate ? PALETTE.gold : (speaker ? speaker.color : PALETTE.gold);
      ctx.beginPath();
      ctx.moveTo(ax - 10, ay - 6);
      ctx.lineTo(ax + 12, ay - 6);
      ctx.lineTo(ax + 1, ay + 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // ---- "Skip" hint ----
    ctx.restore();
  }

  _renderChoicePanel(ctx) {
    const beat = this.beat;
    if (!beat) return;

    // Prompt bar
    const boxX = 140;
    const boxW = VIRTUAL_WIDTH - 280;
    const promptY = VIRTUAL_HEIGHT * 0.5 - 160;

    ctx.save();
    // Panel
    ctx.fillStyle = 'rgba(16, 13, 21, 0.92)';
    ctx.beginPath();
    ctx.roundRect(boxX, promptY - 70, boxW, 96, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(boxX, promptY - 70, boxW, 96, 14);
    ctx.stroke();

    // Prompt text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(beat.prompt || 'Choose...', VIRTUAL_WIDTH * 0.5, promptY - 22);

    // Options
    const rects = this._choiceRects();
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      const hovered = i === this.hoveredChoice;
      const opt = beat.options[i];

      ctx.fillStyle = hovered ? 'rgba(62, 198, 216, 0.22)' : 'rgba(27, 22, 36, 0.92)';
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 10);
      ctx.fill();

      ctx.strokeStyle = hovered ? PALETTE.cyanGlow : PALETTE.gold;
      ctx.lineWidth = hovered ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 10);
      ctx.stroke();

      // Bullet
      ctx.fillStyle = hovered ? PALETTE.cyanGlow : PALETTE.gold;
      ctx.beginPath();
      ctx.arc(r.x + 32, r.y + r.h * 0.5, 7, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = hovered ? PALETTE.washiLight : 'rgba(246, 239, 226, 0.9)';
      ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(opt.text, r.x + 58, r.y + r.h * 0.5 + 1);
    }

    // Footer hint
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(246, 239, 226, 0.55)';
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Click an option or press Enter to choose the first', VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT - 90);
    ctx.restore();
  }

  _renderSkipHint(ctx) {
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(246, 239, 226, 0.45)';
    ctx.fillText('Space / Click: next    Hold: fast    Esc: skip', VIRTUAL_WIDTH - 32, VIRTUAL_HEIGHT - 26);
    ctx.restore();
  }

  /* ---------------------------------------------------------------- *
   * Utilities
   * ---------------------------------------------------------------- */

  _wrapText(ctx, text, x, y, maxWidth, lineHeight, align) {
    const lines = [];
    const paragraphs = String(text).split('\n');
    for (const para of paragraphs) {
      let line = '';
      for (const ch of para) {
        const test = line + ch;
        if (ctx.measureText(test).width > maxWidth && line !== '') {
          lines.push(line);
          line = ch;
        } else {
          line = test;
        }
      }
      lines.push(line);
    }
    let cy = y;
    for (const ln of lines) {
      ctx.textAlign = align;
      ctx.fillText(ln, x, cy);
      cy += lineHeight;
    }
  }

  _hexToRgba(hex, alpha) {
    if (!hex || hex[0] !== '#') return `rgba(217, 164, 65, ${alpha})`;
    let h = hex.slice(1);
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}

export function buildLevelDialogue(levelId, phase, onComplete) {
  const scripts = getLevelScript(levelId);
  const script = phase === 'intro' ? scripts.intro : scripts.outro;
  return new DialogueOverlay({
    script,
    levelTitle: scripts.title,
    onComplete,
  });
}