import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { ParticleSystem } from '../effects/particles.js';

/**
 * Main anime-inspired title screen displayed after the playable loading screen.
 */
export class TitleScreen {
  constructor() {
    this.particles = new ParticleSystem();
    this.time = 0;
    this.buttonHovered = false;
    this.pulseConfirm = 0;
    this.trail = [];
    this.btn = {
      x: VIRTUAL_WIDTH * 0.5 - 120,
      y: 500,
      w: 240,
      h: 64,
    };
  }

  enter() {
    this.time = 0;
    this.trail = [];
    this.pulseConfirm = 0;
  }

  update(dt, input) {
    this.time += dt;
    const p = input.pointer;

    // Track hover over the START seal button
    this.buttonHovered =
      p.x >= this.btn.x &&
      p.x <= this.btn.x + this.btn.w &&
      p.y >= this.btn.y &&
      p.y <= this.btn.y + this.btn.h;

    if ((p.justPressed && this.buttonHovered) || input.wasKeyJustPressed('Enter') || input.wasKeyJustPressed('Space')) {
      this.pulseConfirm = 1;
      this.particles.emitInkBurst(VIRTUAL_WIDTH * 0.5, this.btn.y + this.btn.h * 0.5, 24, PALETTE.vermilionGlow);
    }

    // Subtle pointer ink trail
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

    this.particles.update(dt, this.buttonHovered ? 0.65 : 0.25);
  }

  render(ctx) {
    // Rich dusk-to-ink anime sky gradient
    const bg = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    bg.addColorStop(0, '#181421');
    bg.addColorStop(0.55, '#251c2e');
    bg.addColorStop(1, '#120f17');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Giant crimson moon
    const moonX = VIRTUAL_WIDTH * 0.5;
    const moonY = 300;
    const glow = ctx.createRadialGradient(moonX, moonY, 60, moonX, moonY, 320);
    glow.addColorStop(0, 'rgba(214, 59, 47, 0.42)');
    glow.addColorStop(0.5, 'rgba(214, 59, 47, 0.14)');
    glow.addColorStop(1, 'rgba(214, 59, 47, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    ctx.fillStyle = PALETTE.vermilion;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 152, 0, Math.PI * 2);
    ctx.fill();

    // Animated ink tachometer ring around the moon
    ctx.save();
    ctx.translate(moonX, moonY);
    const sweep = Math.PI * 1.5;
    const start = Math.PI * 0.75;
    const idleRpm = 0.52 + Math.sin(this.time * 1.6) * 0.18 + this.pulseConfirm * 0.25;
    ctx.strokeStyle = 'rgba(250, 245, 234, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 186, start, start + sweep);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.goldLight;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 186, start, start + sweep * Math.min(1, idleRpm));
    ctx.stroke();
    ctx.restore();

    // Title typography
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '700 18px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText('墨 速 計  —  S U M I   R P M', VIRTUAL_WIDTH * 0.5, 200);

    ctx.fillStyle = PALETTE.washiLight;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 18;
    ctx.font = '900 72px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CALLIGRAPHY', VIRTUAL_WIDTH * 0.5, 305);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '900 58px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('TACHOMETER', VIRTUAL_WIDTH * 0.5, 372);
    ctx.restore();

    // Vermilion seal button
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
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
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

    this.particles.renderPetals(ctx);
    this.particles.renderSparks(ctx);
  }
}
