import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';

/**
 * Computes smooth anime character pose offsets for expressive state animations.
 */
export function getCharacterPose(time, state = 'idle') {
  if (state === 'charge') {
    return { dy: Math.sin(time * 12) * 3 - 4, tilt: Math.sin(time * 14) * 0.04, scale: 1.04 };
  }
  if (state === 'hit') {
    return { dy: Math.sin(time * 32) * 5, tilt: Math.sin(time * 38) * 0.08, scale: 0.96 };
  }
  if (state === 'victory') {
    return { dy: -Math.abs(Math.sin(time * 5)) * 10, tilt: Math.sin(time * 3) * 0.03, scale: 1.05 };
  }
  if (state === 'defeat') {
    return { dy: 12, tilt: 0.14, scale: 0.94 };
  }
  return { dy: Math.sin(time * 2.6) * 3.5, tilt: Math.sin(time * 1.4) * 0.015, scale: 1.0 };
}

/**
 * Organic ink-splash particle system for brushstrokes, impacts, and seals.
 */
export class InkSplashSystem {
  constructor() {
    this.splashes = [];
  }

  spawn(x, y, color = PALETTE.inkDeep, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 12 + Math.random() * 68;
      this.splashes.push({
        x: x + Math.cos(angle) * dist * 0.35,
        y: y + Math.sin(angle) * dist * 0.35,
        vx: Math.cos(angle) * (60 + Math.random() * 140),
        vy: Math.sin(angle) * (60 + Math.random() * 140),
        r: 4 + Math.random() * 11,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        color,
      });
    }
  }

  update(dt) {
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 120 * dt; // subtle ink gravity drip
      s.vx *= 0.94;
      if (s.life >= s.maxLife) {
        this.splashes.splice(i, 1);
      }
    }
  }

  render(ctx) {
    ctx.save();
    for (const s of this.splashes) {
      const t = 1 - s.life / s.maxLife;
      ctx.globalAlpha = t * 0.85;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.4 + 0.6 * t), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/**
 * Dramatic anime diagonal slash / ink wipe cinematic screen transition.
 */
export class ScreenTransition {
  constructor() {
    this.active = false;
    this.progress = 0; // 0 -> 1 (in -> out)
    this.phase = 'idle'; // 'in' | 'out' | 'idle'
    this.onMidpoint = null;
    this.color = PALETTE.inkDeep;
  }

  start(onMidpoint, color = PALETTE.inkDeep) {
    this.active = true;
    this.phase = 'in';
    this.progress = 0;
    this.onMidpoint = onMidpoint;
    this.color = color;
  }

  update(dt) {
    if (!this.active) return;
    const speed = 2.6;
    if (this.phase === 'in') {
      this.progress += dt * speed;
      if (this.progress >= 1) {
        this.progress = 1;
        this.phase = 'out';
        if (this.onMidpoint) {
          this.onMidpoint();
          this.onMidpoint = null;
        }
      }
    } else if (this.phase === 'out') {
      this.progress -= dt * speed;
      if (this.progress <= 0) {
        this.progress = 0;
        this.phase = 'idle';
        this.active = false;
      }
    }
  }

  render(ctx) {
    if (!this.active || this.progress <= 0) return;
    ctx.save();
    const coverW = VIRTUAL_WIDTH * this.progress;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(coverW + 120, 0);
    ctx.lineTo(coverW - 120, VIRTUAL_HEIGHT);
    ctx.lineTo(0, VIRTUAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Glowing gold leading slash edge
    ctx.strokeStyle = PALETTE.goldLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(coverW + 120, 0);
    ctx.lineTo(coverW - 120, VIRTUAL_HEIGHT);
    ctx.stroke();
    ctx.restore();
  }
}
