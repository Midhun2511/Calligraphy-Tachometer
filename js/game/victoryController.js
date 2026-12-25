import { PALETTE } from '../config.js';

/**
 * Victory condition controller for Level 1 (Apprentice Workshop).
 *
 * Requirements (all must hold simultaneously for HOLD_DURATION seconds):
 *   1. Both flywheels are below their redline limits
 *        |ω_small| < smallWheel.maxOmega
 *        |ω_large| < largeWheel.maxOmega
 *   2. The central pressure gauge stays below its critical threshold
 *        gauge.pressure < gauge.CRITICAL
 *
 * The controller tracks a continuous "healthy hold" timer. Any violation
 * resets the timer to zero. When the timer reaches HOLD_DURATION the
 * level is won.
 *
 * It also tracks per-wheel "redline strikes" and pressure "critical
 * strikes" for the results screen.
 */
export class VictoryController {
  constructor() {
    this.HOLD_DURATION = 12; // seconds of sustained healthy operation

    this.holdTime = 0;
    this.won = false;
    this.winTime = 0;

    this.redlineStrikes = { small: 0, large: 0 };
    this.criticalStrikes = 0;

    // Track rising edges so we only count a violation once per entry
    this._wasOverSmall = false;
    this._wasOverLarge = false;
    this._wasCritical = false;

    // Failure/celebration feedback
    this.lastViolation = '';
    this.lastViolationTimer = 0;
    this.winFlash = 0;
  }

  reset() {
    this.holdTime = 0;
    this.won = false;
    this.winTime = 0;
    this.redlineStrikes = { small: 0, large: 0 };
    this.criticalStrikes = 0;
    this._wasOverSmall = false;
    this._wasOverLarge = false;
    this._wasCritical = false;
    this.lastViolation = '';
    this.lastViolationTimer = 0;
    this.winFlash = 0;
  }

  update(dt, workshop, gauge) {
    this.winFlash = Math.max(0, this.winFlash - dt * 1.6);
    if (this.lastViolationTimer > 0) this.lastViolationTimer -= dt;

    if (this.won) {
      this.winTime += dt;
      return;
    }

    const sw = workshop.smallWheel;
    const lw = workshop.largeWheel;

    const swOver = Math.abs(sw.omega) >= sw.maxOmega;
    const lwOver = Math.abs(lw.omega) >= lw.maxOmega;
    const crit = gauge.pressure >= gauge.CRITICAL;

    // Rising edge accounting
    if (swOver && !this._wasOverSmall) this.redlineStrikes.small++;
    if (lwOver && !this._wasOverLarge) this.redlineStrikes.large++;
    if (crit && !this._wasCritical) this.criticalStrikes++;
    this._wasOverSmall = swOver;
    this._wasOverLarge = lwOver;
    this._wasCritical = crit;

    const healthy = !swOver && !lwOver && !crit;

    if (healthy) {
      this.holdTime += dt;
      if (this.holdTime >= this.HOLD_DURATION) {
        this.won = true;
        this.winTime = 0;
        this.winFlash = 1;
      }
    } else {
      // Reset the hold timer on any violation
      if (this.holdTime > 0.25) {
        // Only report a violation if we had meaningful progress
        if (swOver) {
          this.lastViolation = 'SMALL WHEEL REDLINE';
        } else if (lwOver) {
          this.lastViolation = 'LARGE WHEEL REDLINE';
        } else if (crit) {
          this.lastViolation = 'PRESSURE CRITICAL';
        }
        this.lastViolationTimer = 1.8;
      }
      this.holdTime = 0;
    }
  }

  get progress() {
    return Math.min(1, this.holdTime / this.HOLD_DURATION);
  }

  get remaining() {
    return Math.max(0, this.HOLD_DURATION - this.holdTime);
  }

  // ---------- Rendering ----------

  render(ctx, workshop, gauge) {
    this._renderObjective(ctx, workshop, gauge);
    if (this.won) {
      this._renderVictory(ctx, workshop, gauge);
    } else if (this.lastViolationTimer > 0) {
      this._renderViolation(ctx);
    }
  }

  _renderObjective(ctx, workshop, gauge) {
    ctx.save();
    const bw = 560;
    const bh = 96;
    const bx = 640 - bw / 2;
    const by = 130;

    // Panel
    ctx.fillStyle = 'rgba(28, 20, 12, 0.9)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 10);
    ctx.fill();
    ctx.strokeStyle = this.won ? PALETTE.cyanGlow : '#c9a05a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Title row
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.won ? PALETTE.cyanGlow : '#f3d485';
    ctx.font = '900 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this.won ? 'LEVEL 1 COMPLETE' : 'LEVEL 1 OBJECTIVE', bx + 18, by + 20);

    // Requirement row with live checkmarks
    const sw = workshop.smallWheel;
    const lw = workshop.largeWheel;
    const swOver = Math.abs(sw.omega) >= sw.maxOmega;
    const lwOver = Math.abs(lw.omega) >= lw.maxOmega;
    const crit = gauge.pressure >= gauge.CRITICAL;

    const reqs = [
      { ok: !swOver, label: 'Small wheel below redline', extra: `${Math.round((Math.abs(sw.omega) / sw.maxOmega) * 100)}%` },
      { ok: !lwOver, label: 'Large wheel below redline', extra: `${Math.round((Math.abs(lw.omega) / lw.maxOmega) * 100)}%` },
      { ok: !crit, label: 'Pressure below critical', extra: `${Math.round(gauge.pressure * 100)}%` },
    ];

    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    reqs.forEach((r, i) => {
      const ry = by + 42 + i * 18;
      // Check box
      ctx.fillStyle = r.ok ? 'rgba(62, 198, 216, 0.25)' : 'rgba(255, 99, 82, 0.25)';
      ctx.beginPath();
      ctx.roundRect(bx + 18, ry - 7, 14, 14, 3);
      ctx.fill();
      ctx.strokeStyle = r.ok ? PALETTE.cyanGlow : PALETTE.vermilionGlow;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Mark
      ctx.strokeStyle = r.ok ? PALETTE.cyanGlow : PALETTE.vermilionGlow;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (r.ok) {
        ctx.moveTo(bx + 21, ry);
        ctx.lineTo(bx + 24, ry + 3);
        ctx.lineTo(bx + 29, ry - 4);
      } else {
        ctx.moveTo(bx + 21, ry - 4);
        ctx.lineTo(bx + 29, ry + 4);
        ctx.moveTo(bx + 29, ry - 4);
        ctx.lineTo(bx + 21, ry + 4);
      }
      ctx.stroke();
      // Label
      ctx.fillStyle = r.ok ? 'rgba(246, 239, 226, 0.9)' : PALETTE.vermilionGlow;
      ctx.fillText(r.label, bx + 40, ry);
      // Value
      ctx.textAlign = 'right';
      ctx.fillStyle = r.ok ? PALETTE.cyanGlow : PALETTE.vermilionGlow;
      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(r.extra, bx + bw - 18, ry);
      ctx.textAlign = 'left';
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    });

    // Hold progress bar
    const barY = by + bh - 18;
    const barX = bx + 18;
    const barW = bw - 36;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(barX, barY, barW, 8);
    const healthy = !swOver && !lwOver && !crit;
    const barColor = healthy ? PALETTE.cyanGlow : PALETTE.vermilionGlow;
    ctx.fillStyle = barColor;
    ctx.fillRect(barX, barY, barW * this.progress, 8);

    // Duration label
    ctx.fillStyle = 'rgba(246, 239, 226, 0.7)';
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      this.won ? 'OBJECTIVE SECURED'
        : `HOLD ${this.remaining.toFixed(1)}s  ·  ${Math.round(this.progress * 100)}%`,
      barX,
      barY - 8
    );

    ctx.restore();
  }

  _renderViolation(ctx) {
    ctx.save();
    const alpha = Math.min(1, this.lastViolationTimer / 0.4);
    ctx.globalAlpha = alpha * 0.85;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this.lastViolation, 640, 244);
    ctx.fillStyle = 'rgba(255, 99, 82, 0.8)';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('HOLD PROGRESS RESET', 640, 268);
    ctx.restore();
  }

  _renderVictory(ctx, workshop, gauge) {
    ctx.save();
    const t = Math.min(1, this.winTime / 0.8);

    // Dim backdrop
    ctx.fillStyle = `rgba(10, 8, 14, ${0.55 * t})`;
    ctx.fillRect(0, 0, 1280, 720);

    // Flash
    if (this.winFlash > 0) {
      ctx.fillStyle = `rgba(62, 198, 216, ${0.25 * this.winFlash})`;
      ctx.fillRect(0, 0, 1280, 720);
    }

    // Card
    const cw = 600;
    const ch = 320;
    const cx = 640 - cw / 2;
    const cy = 360 - ch / 2 + (1 - t) * 30;

    const g = ctx.createLinearGradient(cx, cy, cx, cy + ch);
    g.addColorStop(0, 'rgba(42, 34, 48, 0.98)');
    g.addColorStop(1, 'rgba(22, 18, 30, 0.98)');
    ctx.fillStyle = g;
    ctx.globalAlpha = t;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyanGlow;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Confetti ribbons
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + this.winTime * 0.6;
      const rad = 40 + Math.sin(this.winTime * 3 + i) * 8;
      ctx.fillStyle = i % 2 === 0 ? PALETTE.cyanGlow : PALETTE.goldLight;
      ctx.globalAlpha = t * 0.8;
      ctx.beginPath();
      ctx.arc(640 + Math.cos(ang) * (cw / 2 + rad), cy + 30 + Math.sin(ang) * rad * 0.5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = t;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.font = '900 36px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('LEVEL 1 VICTORY', 640, cy + 62);

    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('APPRENTICE WORKSHOP SECURED', 640, cy + 96);

    // Stats
    ctx.fillStyle = 'rgba(246, 239, 226, 0.85)';
    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    const lines = [
      `Held healthy for ${this.HOLD_DURATION} seconds`,
      `Small-wheel redlines: ${this.redlineStrikes.small}`,
      `Large-wheel redlines: ${this.redlineStrikes.large}`,
      `Pressure criticals: ${this.criticalStrikes}`,
    ];
    lines.forEach((l, i) => ctx.fillText(l, 640, cy + 140 + i * 22));

    // Final reads
    const sw = workshop.smallWheel;
    const lw = workshop.largeWheel;
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `FINAL — small ${Math.round((Math.abs(sw.omega) / sw.maxOmega) * 100)}% · large ${Math.round((Math.abs(lw.omega) / lw.maxOmega) * 100)}% · pressure ${Math.round(gauge.pressure * 100)}%`,
      640,
      cy + 244
    );

    // Prompt
    const pulse = 0.7 + Math.sin(this.winTime * 4) * 0.3;
    ctx.globalAlpha = t * pulse;
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PRESS R TO TRY AGAIN  ·  ESC TO RETURN', 640, cy + ch - 32);

    ctx.restore();
  }
}