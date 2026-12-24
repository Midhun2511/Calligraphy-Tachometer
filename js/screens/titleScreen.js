import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { ParticleSystem } from '../effects/particles.js';
import { SteampunkEnvironment } from '../environment/steampunkBg.js';
import { MagicInkEffects } from '../effects/magicInk.js';
import { CHARACTER_ROSTER } from '../entities/characters.js';

/**
 * Main anime-inspired steampunk title screen showcasing Akiro, Mira,
 * and Lord Obsidian alongside animated gears, parchment textures, and magical ink.
 */
export class TitleScreen {
  constructor() {
    this.particles = new ParticleSystem();
    this.env = new SteampunkEnvironment();
    this.magicInk = new MagicInkEffects();

    this.time = 0;
    this.buttonHovered = false;
    this.pulseConfirm = 0;
    this.trail = [];
    this.selectedCharIndex = 0;
    this.hoveredCharIndex = -1;

    this.btn = {
      x: VIRTUAL_WIDTH * 0.5 - 125,
      y: 590,
      w: 250,
      h: 58,
    };

    // Showcase positions for Akiro, Mira, and Lord Obsidian
    this.charSlots = [
      { x: 255, y: 425, scale: 1.05 },
      { x: 640, y: 435, scale: 1.02 },
      { x: 1025, y: 422, scale: 1.06 },
    ];
  }

  enter() {
    this.time = 0;
    this.trail = [];
    this.pulseConfirm = 0;
  }

  update(dt, input) {
    this.time += dt;
    const p = input.pointer;

    this.buttonHovered =
      p.x >= this.btn.x &&
      p.x <= this.btn.x + this.btn.w &&
      p.y >= this.btn.y &&
      p.y <= this.btn.y + this.btn.h;

    this.hoveredCharIndex = -1;
    for (let i = 0; i < this.charSlots.length; i++) {
      const s = this.charSlots[i];
      if (Math.hypot(p.x - s.x, p.y - (s.y - 20)) < 115) {
        this.hoveredCharIndex = i;
        break;
      }
    }

    if (p.justPressed && this.hoveredCharIndex !== -1) {
      this.selectedCharIndex = this.hoveredCharIndex;
      const slot = this.charSlots[this.selectedCharIndex];
      const ch = CHARACTER_ROSTER[this.selectedCharIndex];
      this.magicInk.triggerBurst(slot.x, slot.y - 20, ch.color);
      this.particles.emitInkBurst(slot.x, slot.y - 20, 18, ch.color);
    }

    if ((p.justPressed && this.buttonHovered) || input.wasKeyJustPressed('Enter') || input.wasKeyJustPressed('Space')) {
      this.pulseConfirm = 1;
      const ch = CHARACTER_ROSTER[this.selectedCharIndex];
      this.magicInk.triggerBurst(VIRTUAL_WIDTH * 0.5, this.btn.y + this.btn.h * 0.5, ch.color);
      this.particles.emitInkBurst(VIRTUAL_WIDTH * 0.5, this.btn.y + this.btn.h * 0.5, 24, ch.color);
    }

    if (p.speed > 1.5) {
      this.trail.push({ x: p.x, y: p.y, life: 1 });
      if (this.trail.length > 26) this.trail.shift();
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt * 2.8;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }

    if (this.pulseConfirm > 0) {
      this.pulseConfirm = Math.max(0, this.pulseConfirm - dt * 1.8);
    }

    this.env.update(dt, this.buttonHovered ? 0.5 : 0.15);
    this.magicInk.update(dt);
    this.particles.update(dt, this.buttonHovered ? 0.65 : 0.25);
  }

  render(ctx) {
    // Detailed animated steampunk parchment & spinning gears background
    this.env.render(ctx, 'dark');

    // Magical ink rune ring centered behind title
    this.magicInk.renderRuneCircle(ctx, VIRTUAL_WIDTH * 0.5, 220, 225, PALETTE.goldLight, 0.2);

    // Title header
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '700 16px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText('墨 速 計  —  S U M I   R P M', VIRTUAL_WIDTH * 0.5, 92);

    ctx.fillStyle = PALETTE.washiLight;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 16;
    ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CALLIGRAPHY TACHOMETER', VIRTUAL_WIDTH * 0.5, 146);
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(246, 239, 226, 0.72)';
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CLICK A CHARACTER TO INSPECT THEIR INK AURA', VIRTUAL_WIDTH * 0.5, 178);
    ctx.restore();

    // Render Akiro, Mira, and Lord Obsidian sprites
    for (let i = 0; i < CHARACTER_ROSTER.length; i++) {
      const ch = CHARACTER_ROSTER[i];
      const slot = this.charSlots[i];
      const highlighted = i === this.selectedCharIndex || i === this.hoveredCharIndex;

      // Pedestal ring
      ctx.save();
      ctx.strokeStyle = highlighted ? ch.color : 'rgba(217, 164, 65, 0.25)';
      ctx.lineWidth = highlighted ? 3 : 1.5;
      ctx.beginPath();
      ctx.ellipse(slot.x, slot.y + 94, 78, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ch.draw(ctx, slot.x, slot.y, highlighted ? slot.scale * 1.04 : slot.scale, this.time, highlighted);

      // Nameplate
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = highlighted ? ch.color : PALETTE.washiLight;
      ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(ch.name, slot.x, slot.y + 128);
      ctx.fillStyle = 'rgba(246, 239, 226, 0.68)';
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(ch.title.toUpperCase(), slot.x, slot.y + 146);
      ctx.restore();
    }

    // Start seal button
    const { x, y, w, h } = this.btn;
    const scale = this.buttonHovered ? 1.04 : 1 + Math.sin(this.time * 3) * 0.015;
    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.5);
    ctx.scale(scale, scale);

    ctx.fillStyle = this.buttonHovered ? PALETTE.vermilionGlow : PALETTE.vermilion;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 8);
    ctx.fill();

    ctx.strokeStyle = PALETTE.goldLight;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = PALETTE.washiLight;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('START SESSION', 0, 1);
    ctx.restore();

    // Pointer brush trail
    if (this.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        ctx.strokeStyle = `rgba(243, 212, 133, ${b.life * 0.55})`;
        ctx.lineWidth = b.life * 8;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    this.magicInk.renderWisps(ctx);
    this.magicInk.renderBursts(ctx);
    this.particles.renderPetals(ctx);
    this.particles.renderSparks(ctx);
  }
}
