import { PALETTE } from '../config.js';

/**
 * Physically connected flywheel system.
 *
 * Wheels are coupled via belts (velocity ratio = radius ratio) or gears
 * (velocity ratio = -teeth ratio). Each wheel has its own inertia,
 * friction, redline limit, and can be driven by external torque.
 *
 * Coupling model: for a belt/gear pair (A, B), the constraint is
 *   ω_A * r_A = ±ω_B * r_B
 * Solved with inertia-weighted relaxation + a slip factor.
 *
 * Feedback hooks: setFeedback(feedbackLayer) enables wheel shudder and
 * belt whip driven by the FeedbackLayer.
 */
export class FlywheelSystem {
  constructor() {
    this.time = 0;
    this.wheels = [];
    this.links = [];
    this.stress = 0;
    this.sparks = [];
    this.feedback = null;
    this._buildDefaultSystem();
  }

  setFeedback(feedback) {
    this.feedback = feedback;
  }

  _buildDefaultSystem() {
    const W = (id, x, y, r, opts = {}) => ({
      id,
      x,
      y,
      r,
      teeth: opts.teeth || Math.round(r / 6),
      inertia: opts.inertia ?? (r * r * 0.0012),
      friction: opts.friction ?? 0.35,
      omega: 0,
      maxOmega: opts.maxOmega ?? 18,
      drive: opts.drive ?? 0,
      angle: Math.random() * Math.PI * 2,
      color: opts.color || PALETTE.gold,
      rim: opts.rim || PALETTE.goldLight,
      overheated: false,
      heat: 0,
    });

    this.wheels = [
      W('driver', 640, 360, 78, { inertia: 1.4, friction: 0.28, maxOmega: 20, color: '#9c7238', rim: PALETTE.goldLight }),
      W('left', 360, 300, 52, { inertia: 0.7, friction: 0.42, maxOmega: 16, color: '#6b4d2a', rim: PALETTE.gold }),
      W('right', 1000, 300, 52, { inertia: 0.7, friction: 0.42, maxOmega: 16, color: '#6b4d2a', rim: PALETTE.gold }),
      W('bottom', 640, 560, 64, { inertia: 0.95, friction: 0.36, maxOmega: 18, color: '#5e4328', rim: PALETTE.gold }),
    ];

    this.links = [
      { a: 'driver', b: 'left', type: 'belt', ratio: 78 / 52, sign: 1 },
      { a: 'driver', b: 'right', type: 'belt', ratio: 78 / 52, sign: 1 },
      { a: 'driver', b: 'bottom', type: 'belt', ratio: 78 / 64, sign: 1 },
    ];
  }

  _wheel(id) {
    return this.wheels.find(w => w.id === id);
  }

  setDrive(amount) {
    const driver = this._wheel('driver');
    if (driver) driver.drive = Math.max(0, Math.min(1, amount));
  }

  impulse(id, deltaOmega) {
    const w = this._wheel(id);
    if (!w) return;
    w.omega += deltaOmega / w.inertia;
    w.omega = Math.max(-w.maxOmega * 1.6, Math.min(w.maxOmega * 1.6, w.omega));
  }

  update(dt) {
    this.time += dt;

    for (const w of this.wheels) {
      if (w.drive > 0) {
        const torque = w.drive * 26;
        w.omega += torque * dt;
      }
      w.omega *= Math.max(0, 1 - w.friction * dt);
    }

    for (let iter = 0; iter < 3; iter++) {
      for (const link of this.links) {
        const a = this._wheel(link.a);
        const b = this._wheel(link.b);
        if (!a || !b) continue;
        const targetB = a.omega * link.ratio * link.sign;
        const error = targetB - b.omega;
        const invA = 1 / a.inertia;
        const invB = 1 / b.inertia;
        const total = invA + invB;
        const slip = 0.55;
        const corrB = error * (invB / total) * slip;
        const corrA = -error * (invA / total) * slip;
        b.omega += corrB;
        a.omega += corrA;
      }
    }

    let stress = 0;
    for (const w of this.wheels) {
      const over = Math.max(0, Math.abs(w.omega) - w.maxOmega);
      const overRatio = over / w.maxOmega;
      stress = Math.max(stress, overRatio);

      if (overRatio > 0) {
        w.heat = Math.min(1, w.heat + overRatio * dt * 1.8);
        if (w.heat > 0.35 && Math.random() < dt * 22 * overRatio) {
          const ang = Math.random() * Math.PI * 2;
          const rad = w.r * (0.7 + Math.random() * 0.5);
          this.sparks.push({
            x: w.x + Math.cos(ang) * rad,
            y: w.y + Math.sin(ang) * rad,
            vx: Math.cos(ang) * (60 + Math.random() * 120),
            vy: Math.sin(ang) * (60 + Math.random() * 120) - 40,
            life: 0,
            maxLife: 0.28 + Math.random() * 0.3,
            color: Math.random() < 0.6 ? PALETTE.vermilionGlow : PALETTE.goldLight,
          });
        }
      } else {
        w.heat = Math.max(0, w.heat - dt * 0.7);
      }

      if (w.heat > 0.7) {
        w.overheated = true;
        w.omega *= Math.max(0, 1 - dt * 2.2);
      } else if (w.heat < 0.4) {
        w.overheated = false;
      }
    }
    this.stress = Math.min(1, stress);

    for (const w of this.wheels) w.angle += w.omega * dt;

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 260 * dt;
      s.vx *= 0.96;
      if (s.life >= s.maxLife) this.sparks.splice(i, 1);
    }
  }

  get rpm() {
    const driver = this._wheel('driver');
    if (!driver) return 0;
    return Math.min(1.2, Math.abs(driver.omega) / driver.maxOmega);
  }

  get speeds() {
    return this.wheels.map(w => ({
      id: w.id,
      rpm: Math.min(1.2, Math.abs(w.omega) / w.maxOmega),
      redline: Math.abs(w.omega) > w.maxOmega,
      heat: w.heat,
      overheated: w.overheated,
    }));
  }

  // ---------- Rendering ----------

  renderBelts(ctx) {
    ctx.save();
    const whip = this.feedback ? this.feedback.beltWhip : 0;
    for (const link of this.links) {
      const a = this._wheel(link.a);
      const b = this._wheel(link.b);
      if (!a || !b) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const angle = Math.atan2(dy, dx);
      const rA = a.r + 6;
      const rB = b.r + 6;

      const offset = Math.asin(Math.max(-1, Math.min(1, (rA - rB) / dist)));
      const t1 = angle + Math.PI / 2 - offset;
      const t2 = angle - Math.PI / 2 + offset;

      const p1a = { x: a.x + Math.cos(t1) * rA, y: a.y + Math.sin(t1) * rA };
      const p1b = { x: b.x + Math.cos(t1) * rB, y: b.y + Math.sin(t1) * rB };
      const p2a = { x: a.x + Math.cos(t2) * rA, y: a.y + Math.sin(t2) * rA };
      const p2b = { x: b.x + Math.cos(t2) * rB, y: b.y + Math.sin(t2) * rB };

      // Belt whip displacement (perpendicular wobble)
      const wobble = Math.sin(this.time * 30) * whip * 6;
      const nx = Math.cos(angle + Math.PI / 2) * wobble;
      const ny = Math.sin(angle + Math.PI / 2) * wobble;

      ctx.strokeStyle = 'rgba(20, 16, 28, 0.85)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1a.x, p1a.y);
      ctx.quadraticCurveTo((p1a.x + p1b.x) / 2 + nx, (p1a.y + p1b.y) / 2 + ny, p1b.x, p1b.y);
      ctx.moveTo(p2a.x, p2a.y);
      ctx.quadraticCurveTo((p2a.x + p2b.x) / 2 + nx, (p2a.y + p2b.y) / 2 + ny, p2b.x, p2b.y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(217, 164, 65, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -this.time * 40 * Math.sign(a.omega || 1);
      ctx.beginPath();
      ctx.moveTo(p1a.x, p1a.y);
      ctx.quadraticCurveTo((p1a.x + p1b.x) / 2 + nx, (p1a.y + p1b.y) / 2 + ny, p1b.x, p1b.y);
      ctx.moveTo(p2a.x, p2a.y);
      ctx.quadraticCurveTo((p2a.x + p2b.x) / 2 + nx, (p2a.y + p2b.y) / 2 + ny, p2b.x, p2b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  renderWheels(ctx) {
    ctx.save();
    for (const w of this.wheels) {
      this._renderWheel(ctx, w);
    }
    ctx.restore();
  }

  _renderWheel(ctx, w) {
    // Apply shudder offset from feedback layer
    const sh = this.feedback && this.feedback.shudders[w.id]
      ? this.feedback.shudders[w.id] : 0;

    ctx.save();
    if (sh > 0.01) {
      ctx.translate(
        (Math.random() - 0.5) * 4 * sh,
        (Math.random() - 0.5) * 4 * sh
      );
    }
    ctx.translate(w.x, w.y);

    const rpm = Math.abs(w.omega) / w.maxOmega;
    const redline = rpm > 1;

    // Red shudder flash
    if (sh > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.4, sh * 0.35);
      ctx.fillStyle = PALETTE.vermilionGlow;
      ctx.beginPath();
      ctx.arc(0, 0, w.r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (rpm > 0.5) {
      const glow = ctx.createRadialGradient(0, 0, w.r * 0.4, 0, 0, w.r * 1.8);
      const intensity = Math.min(1, (rpm - 0.5) * 2);
      glow.addColorStop(0, redline
        ? `rgba(255, 99, 82, ${0.32 * intensity})`
        : `rgba(62, 198, 216, ${0.22 * intensity})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, w.r * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(w.angle);

    const teeth = w.teeth;
    const outer = w.r + 10;
    const inner = w.r - 4;
    ctx.fillStyle = w.color;
    ctx.strokeStyle = redline ? PALETTE.vermilionGlow : w.rim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const step = (Math.PI * 2) / teeth;
      ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
      ctx.lineTo(Math.cos(a0 + step * 0.18) * outer, Math.sin(a0 + step * 0.18) * outer);
      ctx.lineTo(Math.cos(a0 + step * 0.48) * outer, Math.sin(a0 + step * 0.48) * outer);
      ctx.lineTo(Math.cos(a0 + step * 0.66) * inner, Math.sin(a0 + step * 0.66) * inner);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = w.rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, w.r * 0.66, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = Math.max(4, w.r * 0.09);
    for (let i = 0; i < 5; i++) {
      const sa = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * w.r * 0.2, Math.sin(sa) * w.r * 0.2);
      ctx.lineTo(Math.cos(sa) * w.r * 0.66, Math.sin(sa) * w.r * 0.66);
      ctx.stroke();
    }

    ctx.fillStyle = w.rim;
    ctx.beginPath();
    ctx.arc(0, 0, w.r * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-w.angle);
    ctx.strokeStyle = redline ? PALETTE.vermilionGlow : PALETTE.vermilion;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, w.r + 16, -Math.PI * 0.5 - 0.12, -Math.PI * 0.5 + 0.12);
    ctx.stroke();

    ctx.restore();

    if (w.heat > 0.05) {
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.globalAlpha = Math.min(0.6, w.heat * 0.7);
      const heatGrad = ctx.createRadialGradient(0, 0, w.r * 0.3, 0, 0, w.r * 1.3);
      heatGrad.addColorStop(0, 'rgba(255, 99, 82, 0.9)');
      heatGrad.addColorStop(1, 'rgba(255, 99, 82, 0)');
      ctx.fillStyle = heatGrad;
      ctx.beginPath();
      ctx.arc(0, 0, w.r * 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(w.x, w.y + w.r + 22);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = redline ? PALETTE.vermilionGlow : PALETTE.goldLight;
    ctx.fillText(`${Math.round(Math.abs(w.omega) * 100)} RPM`, 0, 0);
    if (w.overheated) {
      ctx.fillStyle = PALETTE.vermilionGlow;
      ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('OVERHEAT', 0, 14);
    }
    ctx.restore();
  }

  renderSparks(ctx) {
    ctx.save();
    for (const s of this.sparks) {
      const t = 1 - s.life / s.maxLife;
      ctx.globalAlpha = t;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2 + t * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.02, s.y - s.vy * 0.02);
      ctx.stroke();
    }
    ctx.restore();
  }
}