import { PALETTE } from '../config.js';

/**
 * Multi-stage pressure indicator for the Clockwork Scroll Tower.
 *
 * Four stages correspond to the four coupled flywheels:
 *   stage 0 — small    (drives the chain)
 *   stage 1 — medium   (belt-coupled to small)
 *   stage 2 — large    (belt-coupled to medium)
 *   stage 3 — colossal (belt-coupled to large)
 *
 * Each stage has its own pressure value derived from that wheel's
 * kinetic energy plus the belt-load from its upstream neighbour.
 *
 * Exposes:
 *   - stages[i].pressure / .zone / .displayPressure / .peak / .history
 *   - overallPressure   weighted blend of all stages
 *   - criticalStages    count of stages currently >= 0.85
 *   - warningStages     count of stages currently >= 0.55
 */
export class ScrollTowerPressure {
    constructor() {
        this.time = 0;

        this.SAFE_END = 0.55;
        this.WARN_END = 0.85;
        this.CRITICAL = 0.85;

        this.stages = [
            { id: 'S', wheel: null, pressure: 0, displayPressure: 0, peak: 0, zone: 'safe', history: [], HISTORY_LEN: 80 },
            { id: 'M', wheel: null, pressure: 0, displayPressure: 0, peak: 0, zone: 'safe', history: [], HISTORY_LEN: 80 },
            { id: 'L', wheel: null, pressure: 0, displayPressure: 0, peak: 0, zone: 'safe', history: [], HISTORY_LEN: 80 },
            { id: 'C', wheel: null, pressure: 0, displayPressure: 0, peak: 0, zone: 'safe', history: [], HISTORY_LEN: 80 },
        ];

        this.primary = { x: 640, y: 470, r: 118 };
        this.satellites = [
            { x: 220, y: 350, r: 56 },
            { x: 480, y: 250, r: 56 },
            { x: 800, y: 250, r: 56 },
            { x: 1060, y: 350, r: 56 },
        ];

        this.criticalFlash = 0;
    }

    bindWheels(wheels) {
        for (let i = 0; i < this.stages.length; i++) {
            this.stages[i].wheel = wheels[i] || null;
        }
    }

    _computeStagePressure(stage, prevStage) {
        const w = stage.wheel;
        if (!w) return 0;

        const rpm = Math.abs(w.omega) / w.maxOmega;
        const energy = 0.5 * w.inertia * w.omega * w.omega;
        const E_REF = 0.5 * w.inertia * (w.maxOmega * 0.8) * (w.maxOmega * 0.8);
        const energyNorm = E_REF > 0 ? energy / E_REF : 0;

        let load = 0;
        if (prevStage) {
            const prevW = prevStage.wheel;
            if (prevW) {
                const prevRpm = Math.abs(prevW.omega) / prevW.maxOmega;
                load = prevRpm * 0.25;
            }
        }

        const heatBump = w.heat * 0.3;
        return Math.max(0, energyNorm * 0.6 + rpm * 0.25 + load + heatBump);
    }

    update(dt) {
        this.time += dt;
        this.criticalFlash = Math.max(0, this.criticalFlash - dt * 1.5);

        for (let i = 0; i < this.stages.length; i++) {
            const stage = this.stages[i];
            const prev = i > 0 ? this.stages[i - 1] : null;
            const target = this._computeStagePressure(stage, prev);

            const rise = 4.2;
            const fall = 2.2;
            const rate = target > stage.pressure ? rise : fall;
            stage.pressure += (target - stage.pressure) * Math.min(1, dt * rate);
            stage.pressure = Math.max(0, stage.pressure);

            stage.displayPressure += (stage.pressure - stage.displayPressure) * Math.min(1, dt * 12);

            if (stage.pressure > stage.peak) stage.peak = stage.pressure;

            stage.history.push(stage.pressure);
            if (stage.history.length > stage.HISTORY_LEN) stage.history.shift();

            if (stage.pressure >= this.CRITICAL) {
                stage.zone = 'critical';
                this.criticalFlash = 1;
            } else if (stage.pressure >= this.SAFE_END) {
                stage.zone = 'warning';
            } else {
                stage.zone = 'safe';
            }
        }
    }

    get overallPressure() {
        let sum = 0;
        let weightSum = 0;
        const weights = [0.2, 0.25, 0.3, 0.4];
        for (let i = 0; i < this.stages.length; i++) {
            sum += this.stages[i].pressure * weights[i];
            weightSum += weights[i];
        }
        return weightSum > 0 ? sum / weightSum : 0;
    }

    get criticalStages() {
        let n = 0;
        for (const s of this.stages) if (s.zone === 'critical') n++;
        return n;
    }

    get warningStages() {
        let n = 0;
        for (const s of this.stages) if (s.zone === 'warning') n++;
        return n;
    }

    // ---------- Rendering ----------

    render(ctx) {
        this._renderPrimary(ctx);
        for (let i = 0; i < this.stages.length; i++) {
            this._renderSatellite(ctx, this.stages[i], this.satellites[i], i);
        }
    }

    _renderPrimary(ctx) {
        const p = this.primary;
        const r = p.r;
        const startAngle = Math.PI * 0.75;
        const endAngle = Math.PI * 2.25;
        const span = endAngle - startAngle;

        ctx.save();
        ctx.translate(p.x, p.y);

        const hg = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.3);
        hg.addColorStop(0, 'rgba(30, 38, 58, 0.96)');
        hg.addColorStop(1, 'rgba(12, 16, 28, 0.96)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c9a05a';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#e0b56a';
        for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        const bands = [
            { from: 0, to: this.SAFE_END, color: '#3ea85f', alpha: 0.7 },
            { from: this.SAFE_END, to: this.WARN_END, color: '#d9a441', alpha: 0.85 },
            { from: this.WARN_END, to: 1.0, color: '#ff6352', alpha: 0.9 },
        ];
        for (const b of bands) {
            ctx.strokeStyle = b.color;
            ctx.globalAlpha = b.alpha;
            ctx.lineWidth = 16;
            ctx.lineCap = 'butt';
            ctx.beginPath();
            ctx.arc(0, 0, r - 8, startAngle + span * b.from, startAngle + span * b.to);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;

        for (let i = 0; i <= 32; i++) {
            const t = i / 32;
            const a = startAngle + span * t;
            const isMajor = i % 4 === 0;
            const inner = r - (isMajor ? 32 : 22);
            const outer = r - 16;
            ctx.strokeStyle = t >= this.WARN_END ? '#ff6352'
                : t >= this.SAFE_END ? '#d9a441' : '#c9b890';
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
        labelAt(0.30, 'SAFE', '#7ddc9a');
        labelAt(0.73, 'WARN', '#f3d485');
        labelAt(0.93, 'CRIT', '#ff8b7a');

        const overall = Math.min(1.02, this.overallPressure);
        const needleAngle = startAngle + span * overall;
        ctx.save();
        ctx.rotate(needleAngle);
        ctx.fillStyle = '#ff6352';
        ctx.beginPath();
        ctx.moveTo(-20, -4);
        ctx.lineTo(r - 24, 0);
        ctx.lineTo(-20, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#1a1420';
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0b56a';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = overall >= this.CRITICAL ? '#ff6352'
            : overall >= this.WARN_END ? '#f3d485' : '#3ec6d8';
        ctx.font = '900 28px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`${Math.round(overall * 100)}%`, 0, r * 0.46);

        ctx.fillStyle = 'rgba(246, 239, 226, 0.75)';
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('TOWER PRESSURE', 0, r * 0.64);

        if (this.criticalFlash > 0) {
            ctx.globalAlpha = this.criticalFlash * 0.35;
            ctx.fillStyle = '#ff6352';
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }

        ctx.restore();
    }

    _renderSatellite(ctx, stage, pos, index) {
        const r = pos.r;
        const startAngle = Math.PI * 0.75;
        const endAngle = Math.PI * 2.25;
        const span = endAngle - startAngle;

        ctx.save();
        ctx.translate(pos.x, pos.y);

        const hg = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.25);
        hg.addColorStop(0, 'rgba(38, 44, 62, 0.95)');
        hg.addColorStop(1, 'rgba(16, 20, 34, 0.95)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.16, 0, Math.PI * 2);
        ctx.fill();
        const zoneColor = stage.zone === 'critical' ? '#ff6352'
            : stage.zone === 'warning' ? '#d9a441' : '#c9a05a';
        ctx.strokeStyle = zoneColor;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const band = (fromT, toT, color, alpha) => {
            ctx.strokeStyle = color;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 9;
            ctx.lineCap = 'butt';
            ctx.beginPath();
            ctx.arc(0, 0, r - 6, startAngle + span * fromT, startAngle + span * toT);
            ctx.stroke();
            ctx.globalAlpha = 1;
        };
        band(0, this.SAFE_END, '#3ea85f', 0.75);
        band(this.SAFE_END, this.WARN_END, '#d9a441', 0.85);
        band(this.WARN_END, 1.0, '#ff6352', 0.9);

        for (let i = 0; i <= 18; i++) {
            const t = i / 18;
            const a = startAngle + span * t;
            const isMajor = i % 3 === 0;
            const inner = r - (isMajor ? 18 : 12);
            const outer = r - 8;
            ctx.strokeStyle = t >= this.WARN_END ? '#ff6352'
                : t >= this.SAFE_END ? '#d9a441' : '#c9b890';
            ctx.lineWidth = isMajor ? 2.5 : 1.2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
            ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
            ctx.stroke();
        }

        const clamped = Math.min(1.02, stage.displayPressure);
        const needleAngle = startAngle + span * clamped;
        ctx.save();
        ctx.rotate(needleAngle);
        ctx.fillStyle = '#ff6352';
        ctx.beginPath();
        ctx.moveTo(-12, -3);
        ctx.lineTo(r - 16, 0);
        ctx.lineTo(-12, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#1a1420';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0b56a';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = zoneColor;
        ctx.font = '900 14px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(stage.id, 0, -r * 0.32);
        ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`${Math.round(clamped * 100)}%`, 0, r * 0.38);

        if (stage.zone === 'critical') {
            const pulse = 0.5 + Math.sin(this.time * 14) * 0.5;
            const g = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.3);
            g.addColorStop(0, `rgba(255, 99, 82, ${0.2 + pulse * 0.25})`);
            g.addColorStop(1, 'rgba(255, 99, 82, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.3, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}