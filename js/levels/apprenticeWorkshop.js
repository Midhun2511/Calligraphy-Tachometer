import { PALETTE } from '../config.js';

/**
 * Simplified pressure gauge for the Apprentice Workshop.
 *
 * Derived from the two coupled wheels' rotational kinetic energy:
 *   E = ½·I_small·ω_small² + ½·I_large·ω_large²
 * normalized so a healthy spin sits in the safe band, pushing past
 * either wheel's redline heats the gauge into warning, and sustained
 * over-redline pushes it into critical.
 *
 * Zones:
 *   safe     : 0.00 → 0.60
 *   warning  : 0.60 → 0.85
 *   critical : 0.85 → 1.00
 *
 * Unlike the main rig's gauge, this one does NOT trigger a failure
 * state — it just reports, so the victory check can read `pressure`
 * and `critical` cleanly.
 */
export class WorkshopPressureGauge {
  constructor() {
    this.pressure = 0;
    this.displayPressure = 0;
    this.time = 0;

    this.SAFE_END = 0.60;
    this.WARN_END = 0.85;
    this.CRITICAL = 0.85;

    this.center = { x: 470, y: 420 };
    this.radius = 84;
  }

  /** Aggregate normalized pressure from both wheels. */
  computeFrom(wheels) {
    const { smallWheel: sw, largeWheel: lw } = wheels;
    let energy = 0;
    energy += 0.5 * sw.inertia * sw.omega * sw.omega;
    energy += 0.5 * lw.inertia * lw.omega * lw.omega;

    // Reference energy: both wheels at ~75% of redline.
    const swRef = 0.75 * sw.maxOmega;
    const lwRef = 0.75 * lw.maxOmega;
    const E_REF = 0.5 * sw.inertia * swRef * swRef
      + 0.5 * lw.inertia * lwRef * lwRef;

    const energyNorm = E_REF > 0 ? energy / E_REF : 0;

    // Blend with the single fastest wheel so one screaming wheel still
    // registers, plus a sharp bump from over-redline heat.
    const swRpm = Math.abs(sw.omega) / sw.maxOmega;
    const lwRpm = Math.abs(lw.omega) / lw.maxOmega;
    const maxRpm = Math.max(swRpm, lwRpm);
    const heatBump = (sw.heat + lw.heat) * 0.22;

    return Math.max(0, energyNorm * 0.7 + maxRpm * 0.2 + heatBump);
  }

  update(dt, wheels) {
    this.time += dt;
    const target = this.computeFrom(wheels);

    const rise = 4.5;
    const fall = 2.2;
    const rate = target > this.pressure ? rise : fall;
    this.pressure += (target - this.pressure) * Math.min(1, dt * rate);
    this.pressure = Math.max(0, this.pressure);

    this.displayPressure += (this.pressure - this.displayPressure) * Math.min(1, dt * 12);
  }

  get zone() {
    if (this.pressure >= this.CRITICAL) return 'critical';
    if (this.pressure >= this.WARN_END) return 'warning';
    if (this.pressure >= this.SAFE_END) return 'warning';
    return 'safe';
  }

  get critical() {
    return this.pressure >= this.CRITICAL;
  }

  // ---------- Rendering ----------

  render(ctx) {
    const { x: cx, y: cy } = this.center;
    const r = this.radius;
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    const span = endAngle - startAngle;

    ctx.save();
    ctx.translate(cx, cy);

    // Housing
    const hg = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.3);
    hg.addColorStop(0, 'rgba(58, 44, 28, 0.96)');
    hg.addColorStop(1, 'rgba(28, 20, 12, 0.96)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a05a';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Rivets
    ctx.fillStyle = '#e0b56a';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Zone bands
    const band = (fromT, toT, color, alpha) => {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 12;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(0, 0, r - 6, startAngle + span * fromT, startAngle + span * toT);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    band(0, this.SAFE_END, '#3ea85f', 0.75);
    band(this.SAFE_END, this.WARN_END, '#d9a441', 0.85);
    band(this.WARN_END, 1.0, '#ff6352', 0.9);

    // Ticks
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const a = startAngle + span * t;
      const isMajor = i % 4 === 0;
      const inner = r - (isMajor ? 26 : 18);
      const outer = r - 12;
      ctx.strokeStyle = t >= this.WARN_END ? '#ff6352'
        : t >= this.SAFE_END ? '#d9a441' : '#c9b890';
      ctx.lineWidth = isMajor ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }

    // Label
    ctx.fillStyle = '#e0b56a';
    ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labelAt = (t, text, color) => {
      const a = startAngle + span * t;
      const lx = Math.cos(a) * (r - 34);
      const ly = Math.sin(a) * (r - 34);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
      ctx.restore();
    };
    labelAt(0.30, 'SAFE', '#7ddc9a');
    labelAt(0.73, 'WARN', '#f3d485');
    labelAt(0.93, 'CRIT', '#ff8b7a');

    // Fill arc
    const clampedP = Math.min(1.02, this.displayPressure);
    const fillColor = clampedP >= this.CRITICAL ? '#ff6352'
      : clampedP >= this.WARN_END ? '#d9a441' : '#3ec6d8';
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r - 6, startAngle, startAngle + span * clampedP);
    ctx.stroke();

    // Critical pulse
    if (clampedP >= this.CRITICAL) {
      const pulse = 0.5 + Math.sin(this.time * 14) * 0.5;
      const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.1);
      g.addColorStop(0, `rgba(255, 99, 82, ${0.25 + pulse * 0.3})`);
      g.addColorStop(1, 'rgba(255, 99, 82, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Needle
    const needleAngle = startAngle + span * clampedP;
    ctx.save();
    ctx.rotate(needleAngle);
    ctx.fillStyle = '#ff6352';
    ctx.beginPath();
    ctx.moveTo(-18, -3.5);
    ctx.lineTo(r - 22, 0);
    ctx.lineTo(-18, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Hub
    ctx.fillStyle = '#3a2a18';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0b56a';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    // Digital readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fillColor;
    ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${Math.round(clampedP * 100)}%`, 0, r * 0.48);

    ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(246, 239, 226, 0.7)';
    ctx.fillText('PRESSURE', 0, r * 0.66);

    const zoneText = this.zone === 'critical' ? 'CRITICAL'
      : this.zone === 'warning' ? 'WARNING' : 'SAFE';
    ctx.fillStyle = this.zone === 'critical' ? '#ff6352'
      : this.zone === 'warning' ? '#f3d485' : '#7ddc9a';
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(zoneText, 0, r * 0.84);

    ctx.restore();
  }
}