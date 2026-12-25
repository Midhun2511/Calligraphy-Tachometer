import { PALETTE } from '../config.js';

/**
 * Central pressure gauge coupled to the flywheel system.
 *
 * Pressure is derived from the aggregate kinetic energy of all wheels:
 *   E = Σ ½ · I_i · ω_i²
 * Zones:
 *   safe     : 0.00 → 0.55
 *   warning  : 0.55 → 0.85
 *   critical : 0.85 → 1.00+
 *
 * Failure: pressure >= FAIL_THRESHOLD (1.0) for a brief moment, OR
 * pressure > 1.15 instantaneously.
 *
 * Supports a manual tachometer TRIM (displayTrim) which offsets the
 * needle/readout WITHOUT changing real pressure.
 */
export class PressureGauge {
  constructor() {
    this.pressure = 0;
    this.displayPressure = 0;
    this.peak = 0;
    this.time = 0;
    this.displayTrim = 0;

    this.SAFE_END = 0.55;
    this.WARN_END = 0.85;
    this.FAIL_THRESHOLD = 1.0;
    this.HARD_FAIL = 1.15;

    this.failed = false;
    this.failTimer = 0;
    this.FAIL_COOLDOWN = 2.6;
    this.failFlash = 0;
    this._overTimer = 0;

    this.ventParticles = [];
    this.sparks = [];

    this.history = [];
    this.HISTORY_LEN = 120;

    this.center = { x: 640, y: 360 };
    this.radius = 150;

    // Optional spring-driven needle (set by FeedbackLayer)
    this.needleSpring = null;

    // Callbacks for failure / warning transitions (set by screen)
    this.onFailure = null;
    this.onWarningEnter = null;
    this._wasWarning = false;
    this._wasCritical = false;
  }

  _computePressure(flywheels) {
    let energy = 0;
    let maxRpm = 0;
    for (const w of flywheels.wheels) {
      const omega = w.omega;
      energy += 0.5 * w.inertia * omega * omega;
      maxRpm = Math.max(maxRpm, Math.abs(omega) / w.maxOmega);
    }
    const E_REF = 480;
    const energyNorm = energy / E_REF;

    const driver = flywheels.wheels.find(w => w.id === 'driver');
    const driverNorm = driver ? Math.abs(driver.omega) / driver.maxOmega : 0;

    const blended = energyNorm * 0.7 + maxRpm * 0.2 + driverNorm * 0.1;
    const stressBump = flywheels.stress * 0.35;

    return Math.max(0, blended + stressBump);
  }

  update(dt, flywheels) {
    this.time += dt;

    if (this.failed) {
      this.failTimer -= dt;
      this.failFlash = Math.max(0, this.failFlash - dt * 2.2);
      if (this.failTimer <= 0) {
        this.failed = false;
        this.failFlash = 0;
      }
    }

    let target = this._computePressure(flywheels);
    if (this.failed) target = 0;

    const rise = 4.0;
    const fall = 2.2;
    const rate = target > this.pressure ? rise : fall;
    this.pressure += (target - this.pressure) * Math.min(1, dt * rate);
    this.pressure = Math.max(0, this.pressure);

    this.displayPressure += (this.pressure - this.displayPressure) * Math.min(1, dt * 12);

    if (this.pressure > this.peak) this.peak = this.pressure;

    this.history.push(this.pressure);
    if (this.history.length > this.HISTORY_LEN) this.history.shift();

    // Warning / critical transition callbacks
    const warn = this.pressure >= this.WARN_END;
    const crit = this.pressure >= this.FAIL_THRESHOLD;
    if (warn && !this._wasWarning && this.onWarningEnter) this.onWarningEnter('warning');
    if (crit && !this._wasCritical && this.onWarningEnter) this.onWarningEnter('critical');
    this._wasWarning = warn;
    this._wasCritical = crit;

    if (!this.failed) {
      if (this.pressure >= this.HARD_FAIL) {
        this._triggerFailure(flywheels);
      } else if (this.pressure >= this.FAIL_THRESHOLD) {
        this._overTimer += dt;
        if (this._overTimer >= 0.18) {
          this._triggerFailure(flywheels);
        }
      } else {
        this._overTimer = 0;
      }
    }

    for (let i = this.ventParticles.length - 1; i >= 0; i--) {
      const v = this.ventParticles[i];
      v.life += dt;
      v.x += v.vx * dt;
      v.y += v.vy * dt;
      v.vy += 40 * dt;
      v.r += v.grow * dt;
      v.vx *= 0.97;
      if (v.life >= v.maxLife) this.ventParticles.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 300 * dt;
      s.vx *= 0.95;
      if (s.life >= s.maxLife) this.sparks.splice(i, 1);
    }

    if (this.failed && this.failTimer > 0.1 && Math.random() < dt * 30) {
      this._emitVentParticle();
    }
  }

  _triggerFailure(flywheels) {
    this.failed = true;
    this.failTimer = this.FAIL_COOLDOWN;
    this.failFlash = 1;
    this.pressure = 1.2;
    this.displayPressure = 1.2;
    this._overTimer = 0;

    for (const w of flywheels.wheels) {
      w.omega = 0;
      w.drive = 0;
      w.heat = 1;
      w.overheated = true;
    }
    flywheels.stress = 0;

    for (let i = 0; i < 40; i++) {
      const ang = Math.random() * Math.PI * 2;
      const speed = 120 + Math.random() * 380;
      this.sparks.push({
        x: this.center.x,
        y: this.center.y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 80,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.5,
        color: Math.random() < 0.5 ? PALETTE.vermilionGlow : PALETTE.goldLight,
      });
    }
    for (let i = 0; i < 24; i++) {
      this._emitVentParticle();
    }
    if (this.onFailure) this.onFailure();
  }

  _emitVentParticle() {
    const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.9;
    const speed = 80 + Math.random() * 180;
    this.ventParticles.push({
      x: this.center.x + (Math.random() - 0.5) * 20,
      y: this.center.y - this.radius * 0.55,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      r: 6 + Math.random() * 10,
      grow: 30 + Math.random() * 40,
      life: 0,
      maxLife: 0.6 + Math.random() * 0.6,
      alpha: 0.35 + Math.random() * 0.3,
    });
  }

  get locked() {
    return this.failed;
  }

  get zone() {
    if (this.failed) return 'failure';
    if (this.pressure >= this.FAIL_THRESHOLD) return 'critical';
    if (this.pressure >= this.WARN_END) return 'warning';
    if (this.pressure >= this.SAFE_END) return 'warning';
    return 'safe';
  }

  get shownPressure() {
    return Math.max(0, this.displayPressure + this.displayTrim * 0.12);
  }

  // ---------- Rendering ----------

  render(ctx, flywheels) {
    this._renderDial(ctx, flywheels);
    this._renderVentParticles(ctx);
    this._renderSparks(ctx);
    this._renderHistory(ctx);
  }

  _renderDial(ctx, flywheels) {
    const { x: cx, y: cy } = this.center;
    const r = this.radius;

    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    const span = endAngle - startAngle;

    ctx.save();
    ctx.translate(cx, cy);

    const housingGrad = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.35);
    housingGrad.addColorStop(0, 'rgba(42, 34, 48, 0.96)');
    housingGrad.addColorStop(1, 'rgba(16, 13, 21, 0.96)');
    ctx.fillStyle = housingGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = PALETTE.goldLight;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 1.22, Math.sin(a) * r * 1.22, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    const drawBand = (fromT, toT, color, alpha = 0.85) => {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 16;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(0, 0, r - 10, startAngle + span * fromT, startAngle + span * toT);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    drawBand(0, this.SAFE_END, '#3ea85f', 0.75);
    drawBand(this.SAFE_END, this.WARN_END, PALETTE.gold, 0.85);
    drawBand(this.WARN_END, 1.0, PALETTE.vermilionGlow, 0.9);

    const ticks = 30;
    for (let i = 0; i <= ticks; i++) {
      const t = i / ticks;
      const a = startAngle + span * t;
      const isMajor = i % 5 === 0;
      const inner = r - (isMajor ? 34 : 24);
      const outer = r - 18;
      let tickColor = PALETTE.inkSoft;
      if (t >= this.WARN_END) tickColor = PALETTE.vermilion;
      else if (t >= this.SAFE_END) tickColor = PALETTE.gold;
      else tickColor = PALETTE.washiEdge;
      ctx.strokeStyle = tickColor;
      ctx.lineWidth = isMajor ? 3.5 : 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }

    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labelAt = (t, text, color) => {
      const a = startAngle + span * t;
      const lx = Math.cos(a) * (r - 44);
      const ly = Math.sin(a) * (r - 44);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
      ctx.restore();
    };
    labelAt(0.28, 'SAFE', '#7ddc9a');
    labelAt(0.70, 'WARN', PALETTE.goldLight);
    labelAt(0.93, 'CRIT', PALETTE.vermilionGlow);

    const clampedP = Math.min(1.02, this.shownPressure);
    const fillEnd = startAngle + span * clampedP;
    const fillColor = this.failed
      ? PALETTE.inkSoft
      : clampedP >= this.FAIL_THRESHOLD
        ? PALETTE.vermilionGlow
        : clampedP >= this.WARN_END
          ? PALETTE.gold
          : PALETTE.cyanGlow;
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r - 10, startAngle, fillEnd);
    ctx.stroke();

    if (clampedP >= this.FAIL_THRESHOLD || this.failed) {
      const pulse = 0.5 + Math.sin(this.time * 14) * 0.5;
      const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.1);
      g.addColorStop(0, `rgba(255, 99, 82, ${0.25 + pulse * 0.3})`);
      g.addColorStop(1, 'rgba(255, 99, 82, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Needle with spring overshoot
    let shown = clampedP;
    if (this.needleSpring) shown = Math.min(1.05, clampedP + this.needleSpring.value);
    const needleAngle = startAngle + span * shown;
    ctx.save();
    ctx.rotate(needleAngle);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.moveTo(-26, -5);
    ctx.lineTo(r - 28, 0);
    ctx.lineTo(-26, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = this.failed ? '#8c7d91' : PALETTE.vermilion;
    ctx.beginPath();
    ctx.moveTo(-26, -4);
    ctx.lineTo(r - 30, 0);
    ctx.lineTo(-26, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.washiLight;
    ctx.beginPath();
    ctx.arc(r - 34, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = PALETTE.inkDeep;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.goldLight;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const pct = Math.round(clampedP * 100);
    ctx.fillStyle = this.failed
      ? PALETTE.vermilionGlow
      : clampedP >= this.FAIL_THRESHOLD
        ? PALETTE.vermilionGlow
        : clampedP >= this.WARN_END
          ? PALETTE.goldLight
          : PALETTE.cyanGlow;
    ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${pct}%`, 0, r * 0.46);

    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(246, 239, 226, 0.7)';
    ctx.fillText('PRESSURE', 0, r * 0.62);

    const zone = this.zone;
    const statusColor =
      zone === 'failure' ? PALETTE.vermilionGlow :
        zone === 'critical' ? PALETTE.vermilionGlow :
          zone === 'warning' ? PALETTE.goldLight :
            PALETTE.cyanGlow;
    ctx.fillStyle = statusColor;
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    let statusText =
      zone === 'failure' ? 'VALVE FAILURE' :
        zone === 'critical' ? 'CRITICAL!' :
          zone === 'warning' ? 'WARNING' :
            'SAFE';
    if (this.failed) {
      statusText = `FAILURE — ${Math.max(0, this.failTimer).toFixed(1)}s`;
    }
    ctx.fillText(statusText, 0, r * 0.86);

    if (Math.abs(this.displayTrim) > 0.05) {
      ctx.fillStyle = PALETTE.vermilionGlow;
      ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('TRIM MISALIGNED', 0, r * 0.98);
    }

    if (this.failFlash > 0) {
      ctx.globalAlpha = this.failFlash * 0.5;
      ctx.fillStyle = PALETTE.vermilionGlow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    if (this.failed) {
      this._renderFailureSmoke(ctx, cx, cy - r * 1.15);
    }

    if (this.peak > 0.02) {
      const peakT = Math.min(1, this.peak);
      const pa = startAngle + span * peakT;
      ctx.save();
      ctx.translate(cx + Math.cos(pa) * (r + 6), cy + Math.sin(pa) * (r + 6));
      ctx.rotate(pa + Math.PI / 2);
      ctx.fillStyle = PALETTE.goldLight;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 4);
      ctx.lineTo(-6, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  _renderFailureSmoke(ctx, x, y) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const t = (this.time * 0.8 + i * 0.25) % 1;
      const yy = y - t * 80;
      const rad = 16 + t * 40;
      const alpha = (1 - t) * 0.4;
      const g = ctx.createRadialGradient(x + Math.sin(this.time * 2 + i) * 12, yy, 0, x, yy, rad);
      g.addColorStop(0, `rgba(60, 50, 60, ${alpha})`);
      g.addColorStop(1, 'rgba(60, 50, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + Math.sin(this.time * 2 + i) * 12, yy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderVentParticles(ctx) {
    ctx.save();
    for (const v of this.ventParticles) {
      const t = 1 - v.life / v.maxLife;
      const g = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.r);
      g.addColorStop(0, `rgba(255, 245, 230, ${v.alpha * t})`);
      g.addColorStop(1, 'rgba(255, 245, 230, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderSparks(ctx) {
    ctx.save();
    for (const s of this.sparks) {
      const t = 1 - s.life / s.maxLife;
      ctx.globalAlpha = t;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.5 + t * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.025, s.y - s.vy * 0.025);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderHistory(ctx) {
    const graphW = 200;
    const graphH = 42;
    const gx = this.center.x - graphW / 2;
    const gy = this.center.y + this.radius * 1.42;

    ctx.save();
    ctx.fillStyle = 'rgba(16, 13, 21, 0.8)';
    ctx.beginPath();
    ctx.roundRect(gx - 8, gy - 8, graphW + 16, graphH + 20, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const drawThreshold = (p, color) => {
      const y = gy + graphH - p * graphH;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + graphW, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    };
    drawThreshold(this.SAFE_END, '#3ea85f');
    drawThreshold(this.WARN_END, PALETTE.gold);
    drawThreshold(this.FAIL_THRESHOLD, PALETTE.vermilionGlow);

    if (this.history.length > 1) {
      ctx.strokeStyle = this.zone === 'critical' || this.failed
        ? PALETTE.vermilionGlow
        : this.zone === 'warning'
          ? PALETTE.gold
          : PALETTE.cyanGlow;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < this.history.length; i++) {
        const p = Math.min(1.15, this.history[i]);
        const px = gx + (i / (this.HISTORY_LEN - 1)) * graphW;
        const py = gy + graphH - Math.min(1, p) * graphH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(246, 239, 226, 0.55)';
    ctx.font = '600 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PRESSURE TRACE', gx, gy - 14);
    ctx.restore();
  }
}