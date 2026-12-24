import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';

/**
 * Magical ink effects: orbiting glowing spirit wisps, floating calligraphy rune rings,
 * and vibrant ink-energy bursts.
 */
export class MagicInkEffects {
  constructor() {
    this.time = 0;
    this.wisps = [];
    this.bursts = [];

    for (let i = 0; i < 14; i++) {
      this.wisps.push({
        x: Math.random() * VIRTUAL_WIDTH,
        y: Math.random() * VIRTUAL_HEIGHT,
        phase: Math.random() * Math.PI * 2,
        radius: 3 + Math.random() * 5,
        speedY: 14 + Math.random() * 28,
        drift: 16 + Math.random() * 24,
        color:
          i % 3 === 0 ? PALETTE.cyanGlow : i % 3 === 1 ? PALETTE.vermilionGlow : PALETTE.goldLight,
      });
    }
  }

  triggerBurst(x, y, color = PALETTE.cyanGlow) {
    this.bursts.push({
      x,
      y,
      r: 12,
      maxR: 130,
      life: 0,
      maxLife: 0.6,
      color,
    });
  }

  update(dt) {
    this.time += dt;

    for (const w of this.wisps) {
      w.phase += dt * 2.2;
      w.y -= w.speedY * dt;
      w.x += Math.sin(w.phase) * w.drift * dt;
      if (w.y < -20) {
        w.y = VIRTUAL_HEIGHT + 20;
        w.x = Math.random() * VIRTUAL_WIDTH;
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life += dt;
      const t = b.life / b.maxLife;
      b.r = 12 + (b.maxR - 12) * (1 - Math.pow(1 - t, 3));
      if (b.life >= b.maxLife) {
        this.bursts.splice(i, 1);
      }
    }
  }

  renderRuneCircle(ctx, cx, cy, radius, color = PALETTE.goldLight, alpha = 0.28) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.time * 0.25);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([10, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, radius - 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4 cardinal ink glyphs
    const glyphs = ['墨', '速', '魂', '機'];
    ctx.fillStyle = color;
    ctx.font = '700 18px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.save();
      ctx.translate(Math.cos(a) * (radius + 14), Math.sin(a) * (radius + 14));
      ctx.rotate(-this.time * 0.25);
      ctx.fillText(glyphs[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  renderWisps(ctx) {
    ctx.save();
    for (const w of this.wisps) {
      const pulse = 0.65 + Math.sin(w.phase * 1.7) * 0.35;
      const glow = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.radius * 4.5);
      glow.addColorStop(0, w.color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.55 * pulse;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius * 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderBursts(ctx) {
    ctx.save();
    for (const b of this.bursts) {
      const t = 1 - b.life / b.maxLife;
      ctx.globalAlpha = t * 0.75;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 4 * t;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
