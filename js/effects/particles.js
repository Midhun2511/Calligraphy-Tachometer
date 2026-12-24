import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';

/**
 * Manages drifting anime sakura petals and ink-splash spark particles.
 */
export class ParticleSystem {
  constructor() {
    this.petals = [];
    this.sparks = [];
    this.seedPetals(26);
  }

  seedPetals(count) {
    this.petals = [];
    for (let i = 0; i < count; i++) {
      this.petals.push({
        x: Math.random() * VIRTUAL_WIDTH,
        y: Math.random() * VIRTUAL_HEIGHT,
        size: 5 + Math.random() * 7,
        speedX: -28 - Math.random() * 34,
        speedY: 18 + Math.random() * 32,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 2.2,
        swayPhase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.45,
        color: Math.random() > 0.35 ? PALETTE.petalLight : PALETTE.petalMid,
      });
    }
  }

  emitInkBurst(x, y, count = 6, color = PALETTE.inkDeep) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 190;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.35,
        color,
      });
    }
  }

  update(dt, windBoost = 0) {
    for (const p of this.petals) {
      p.swayPhase += dt * 1.8;
      p.x += (p.speedX - windBoost * 90) * dt + Math.sin(p.swayPhase) * 14 * dt;
      p.y += (p.speedY + windBoost * 15) * dt;
      p.rot += p.rotSpeed * dt;

      if (p.x < -30 || p.y > VIRTUAL_HEIGHT + 30) {
        p.x = VIRTUAL_WIDTH + 20 + Math.random() * 120;
        p.y = -20 + Math.random() * (VIRTUAL_HEIGHT * 0.8);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
      }
    }
  }

  renderPetals(ctx) {
    ctx.save();
    for (const p of this.petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.8, -p.size * 0.5, p.size * 0.8, p.size * 0.6, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.8, p.size * 0.6, -p.size * 0.8, -p.size * 0.5, 0, -p.size);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  renderSparks(ctx) {
    ctx.save();
    for (const s of this.sparks) {
      const t = 1 - s.life / s.maxLife;
      ctx.globalAlpha = t * 0.85;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * t, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
