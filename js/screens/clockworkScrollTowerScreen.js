import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { ClockworkScrollTower } from '../levels/clockworkScrollTower.js';
import { FeedbackLayer } from '../effects/feedbackLayer.js';
import { SoundEngine } from '../effects/soundEngine.js';
import { ParticleSystem } from '../effects/particles.js';

export class ClockworkScrollTowerScreen {
    constructor(onBack) {
        this.onBack = onBack || null;
        this.tower = new ClockworkScrollTower();
        this.feedback = new FeedbackLayer();
        this.sound = new SoundEngine();
        this.particles = new ParticleSystem();

        this.time = 0;
        this.strokes = [];
        this.currentStroke = null;
        this.holdingDrive = false;

        this.backBtn = { x: VIRTUAL_WIDTH - 150, y: 36, w: 114, h: 40 };

        // Track event transitions for audio
        this._lastEventPhase = 'idle';
    }

    enter() {
        this.time = 0;
        this.tower = new ClockworkScrollTower();
        this.strokes = [];
        this.currentStroke = null;
        this.holdingDrive = false;
        this._lastEventPhase = 'idle';
    }

    _inside(p, r) {
        return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    }

    update(dt, input) {
        this.time += dt;
        const p = input.pointer;

        if (p.justPressed || input.wasKeyJustPressed('Space') ||
            input.wasKeyJustPressed('KeyQ') || input.wasKeyJustPressed('Escape')) {
            this.sound.unlock();
        }

        if (p.justPressed && this._inside(p, this.backBtn)) {
            this.sound.playClick();
            if (this.onBack) this.onBack();
            return;
        }
        if (input.wasKeyJustPressed('Escape')) {
            if (this.onBack) this.onBack();
            return;
        }

        const keyDrive = input.keys.has('KeyQ') || input.keys.has('Space');
        const mouseDrive = p.down;
        this.holdingDrive = keyDrive || mouseDrive;

        if (this.holdingDrive) {
            const boost = p.down ? Math.min(1, p.speed / 30) : 0.6;
            this.tower.setDrive(0.35 + boost * 0.65);
        } else {
            this.tower.setDrive(0);
        }

        if (p.justPressed && !this._inside(p, this.backBtn)) {
            const inkColor = this.strokes.length % 3 === 0
                ? PALETTE.vermilion
                : this.strokes.length % 3 === 1 ? PALETTE.cyan : PALETTE.inkDeep;
            this.currentStroke = {
                points: [{ x: p.x, y: p.y, w: 10 }],
                alpha: 1, hue: inkColor,
            };
            this.strokes.push(this.currentStroke);
            this.tower.impulseSmall(3.5);
            this.sound.playImpulse();
            this.feedback.splat(p.x, p.y, inkColor, 5, 40);
            this.feedback.ring(this.tower.smallWheel.x, this.tower.smallWheel.y,
                PALETTE.cyanGlow, 70, 0.5);
        }

        if (p.down && this.currentStroke && p.speed > 1.2) {
            const dynamicWidth = Math.max(3, Math.min(16, 14 - p.speed * 0.14));
            this.currentStroke.points.push({ x: p.x, y: p.y, w: dynamicWidth });
            if (this.currentStroke.points.length > 80) this.currentStroke.points.shift();
            if (Math.random() < dt * 10) this.sound.playStroke();
        }

        if (p.justReleased) {
            if (this.currentStroke && this.currentStroke.points.length > 2) {
                this.feedback.stroke(this.currentStroke.points, this.currentStroke.hue, 12, 1.1);
            }
            this.currentStroke = null;
        }

        this.tower.update(dt);
        this.feedback.update(dt);
        this.particles.update(dt, 0.15);

        for (let i = this.strokes.length - 1; i >= 0; i--) {
            const s = this.strokes[i];
            if (s !== this.currentStroke) {
                s.alpha -= dt * 0.3;
                if (s.alpha <= 0) this.strokes.splice(i, 1);
            }
        }

        const sw = this.tower.smallWheel;
        this.sound.update(dt, {
            rpm: Math.min(1.2, Math.abs(sw.omega) / sw.maxOmega),
            pressure: this.tower.pressure.overallPressure,
            failed: false,
            stress: sw.heat,
        });

        // ---------- Event transition audio + feedback ----------
        const phase = this.tower.instability.eventPhase;
        if (phase !== this._lastEventPhase) {
            if (phase === 'surge') {
                this.sound.playWarning();
                this.feedback.floatText(640, 170, 'SURGE!', PALETTE.vermilionGlow, 32, 1.4);
                this.feedback.ring(640, 470, PALETTE.vermilionGlow, 320, 0.8);
            } else if (phase === 'calm') {
                this.sound.playTrimAligned();
                this.feedback.floatText(640, 170, 'CALM', PALETTE.cyanGlow, 28, 1.3);
                this.feedback.ring(640, 470, PALETTE.cyanGlow, 280, 0.8);
            }
            this._lastEventPhase = phase;
        }

        // ---------- Hazard reversal audio ----------
        // (Instability flips direction every 4–6 s; play a subtle tick on each flip.)
        if (Math.abs(this.tower.instability.hazardFlipTimer - 4.0) < 0.05 && Math.random() < 0.5) {
            this.sound.playClick();
        }

        // ---------- Critical pressure feedback ----------
        if (this.tower.pressure.criticalStages > 0 && Math.random() < dt * 5) {
            this.sound.playCritical();
            this.feedback.edgeAlert(PALETTE.vermilionGlow, 0.5);
        } else if (this.tower.pressure.warningStages > 0 && Math.random() < dt * 2) {
            this.sound.playWarning();
        }
    }

    render(ctx) {
        this.tower.render(ctx);

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const s of this.strokes) {
            if (s.points.length < 2) continue;
            ctx.globalAlpha = s.alpha * 0.8;
            ctx.strokeStyle = s.hue;
            for (let i = 1; i < s.points.length; i++) {
                const a = s.points[i - 1];
                const b = s.points[i];
                ctx.lineWidth = b.w;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
            }
        }
        ctx.restore();

        this.feedback.render(ctx);

        // Event banner + metronome from the instability system
        this.tower.instability.renderEventBanner(ctx);
        this.tower.instability.renderMetronome(ctx, VIRTUAL_WIDTH - 256, 150);

        this._renderHUD(ctx);
    }

    _renderHUD(ctx) {
        ctx.save();

        // Back button
        ctx.fillStyle = 'rgba(20, 24, 48, 0.85)';
        ctx.beginPath();
        ctx.roundRect(this.backBtn.x, this.backBtn.y, this.backBtn.w, this.backBtn.h, 6);
        ctx.fill();
        ctx.strokeStyle = '#9ab0d0';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = PALETTE.washiLight;
        ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('← BACK', this.backBtn.x + this.backBtn.w / 2, this.backBtn.y + this.backBtn.h / 2 + 1);

        // Title panel
        ctx.fillStyle = 'rgba(20, 24, 48, 0.85)';
        ctx.beginPath();
        ctx.roundRect(36, 36, 360, 116, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(154, 176, 208, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#f3d485';
        ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('CLOCKWORK SCROLL TOWER', 52, 60);
        ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = 'rgba(246, 239, 226, 0.75)';
        ctx.fillText('Four coupled wheels · multi-stage pressure', 52, 84);
        ctx.fillText('Watch for SURGE / CALM events', 52, 102);
        ctx.fillText('Hazards speed up & reverse', 52, 120);
        ctx.fillText('Hold mouse or Q to drive · re-adjust often', 52, 138);

        // Bottom status strip
        const stripY = VIRTUAL_HEIGHT - 60;
        ctx.fillStyle = 'rgba(20, 24, 48, 0.85)';
        ctx.beginPath();
        ctx.roundRect(VIRTUAL_WIDTH / 2 - 340, stripY, 680, 44, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(154, 176, 208, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const stages = this.tower.pressure.stages;
        const wheelNames = ['S', 'M', 'L', 'C'];
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        stages.forEach((stage, i) => {
            const x = VIRTUAL_WIDTH / 2 - 320 + i * 160;
            const rpm = Math.min(1.2, Math.abs(this.tower.wheelChain[i].omega) / this.tower.wheelChain[i].maxOmega);
            const over = rpm >= 1;
            ctx.fillStyle = 'rgba(246, 239, 226, 0.65)';
            ctx.fillText(`${wheelNames[i]} ${Math.round(rpm * 100)}%`, x, stripY + 14);
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(x, stripY + 24, 138, 8);
            const p = Math.min(1.2, stage.pressure);
            ctx.fillStyle = stage.zone === 'critical' ? '#ff6352'
                : stage.zone === 'warning' ? '#d9a441' : '#3ec6d8';
            ctx.fillRect(x, stripY + 24, 138 * Math.min(1, p), 8);
            if (over) {
                ctx.fillStyle = '#ff6352';
                ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
                ctx.fillText('REDLINE', x, stripY + 38);
                ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
            }
        });

        // Instability readout (small panel on the right)
        const ix = VIRTUAL_WIDTH - 256;
        const iy = 180;
        ctx.fillStyle = 'rgba(20, 24, 48, 0.85)';
        ctx.beginPath();
        ctx.roundRect(ix, iy, 220, 84, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(154, 176, 208, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#f3d485';
        ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('INSTABILITY', ix + 12, iy + 18);

        const inst = this.tower.instability;
        ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = 'rgba(246, 239, 226, 0.8)';
        ctx.fillText(`EVENT: ${inst.eventLabel}`, ix + 12, iy + 38);
        ctx.fillText(`HAZARD ×${inst.hazardSpeed.toFixed(2)}`, ix + 12, iy + 54);
        ctx.fillText(
            `DIR: ${inst.hazardDirection > 0 ? '→' : '←'}`,
            ix + 12, iy + 70
        );

        ctx.restore();
    }
}