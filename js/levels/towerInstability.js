import { PALETTE } from '../config.js';

/**
 * Dynamic instability for the Clockwork Scroll Tower.
 *
 * Four interacting systems that force continuous tachometer readjustment:
 *
 * 1. SHAFT DRIFT — each wheel has a slow sinusoidal "breathing" offset
 *    added to its angular velocity. The drift is out of phase per wheel,
 *    so the belt chain fights itself and the player must keep trimming
 *    the drive.
 *
 * 2. SYNCHRONIZED EVENTS — a metronome pulses every ~7 s. On each beat
 *    the rig enters a SURGE (drive is amplified 1.5× for 1.8 s) then a
 *    CALM (drive is damped 0.5× for 1.4 s). The player must pre-empt
 *    both — over-drive during SURGE causes redline, under-drive during
 *    CALM lets the chain stall.
 *
 * 3. FAST HAZARDS — the gyroscope and orbiting armatures run on a
 *    hazard clock that speeds up over time and periodically reverses.
 *
 * 4. PRESSURE FLUCTUATIONS — a global "pressure ripple" adds a
 *    time-varying bias to every stage's pressure, so the gauges never
 *    settle and the player must watch the needle, not the number.
 */
export class TowerInstability {
    constructor() {
        this.time = 0;

        // ---------- 1. Shaft drift ----------
        this.drift = {
            amplitude: 0.14,      // fraction of maxOmega (breathes ±14%)
            frequency: 0.55,      // cycles per second
            phasePerWheel: [0, Math.PI * 0.6, Math.PI * 1.2, Math.PI * 1.8],
            surgeBonus: 0.08,     // extra amplitude during SURGE
        };

        // ---------- 2. Synchronized events ----------
        this.eventCycle = 7.0;  // seconds between events
        this.eventTimer = 3.5;  // first event after 3.5 s
        this.eventPhase = 'idle';  // idle | surge | calm
        this.eventDuration = 0;
        this.SURGE_TIME = 1.8;
        this.CALM_TIME = 1.4;
        this.surgeDriveMult = 1.5;
        this.calmDriveMult = 0.5;
        this.eventCount = 0;

        // ---------- 3. Fast hazards ----------
        this.hazardClock = 1.0;
        this.hazardSpeed = 1.0;      // multiplier for gyro + armature speeds
        this.hazardFlipTimer = 4.0;  // reverses direction every 4 s
        this.hazardDirection = 1;

        // ---------- 4. Pressure ripple ----------
        this.ripple = {
            amplitude: 0.12,
            frequency: 0.42,
            phases: [0, Math.PI * 0.7, Math.PI * 1.4, Math.PI * 2.1],
            slowDrift: 0,          // slow bias drifting in/out
        };

        // Telemetry for the HUD
        this.lastEventBeat = 0;
    }

    /** Current drift multiplier for a wheel index (additive to ω). */
    driftFor(wheelIndex, maxOmega, currentPhase = 'idle') {
        const phase = this.drift.phasePerWheel[wheelIndex] || 0;
        const amp = this.drift.amplitude +
            (currentPhase === 'surge' ? this.drift.surgeBonus : 0);
        const wave = Math.sin((this.time * this.drift.frequency) + phase);
        return wave * amp * maxOmega;
    }

    /** Drive multiplier for the current event phase. */
    get driveMultiplier() {
        if (this.eventPhase === 'surge') return this.surgeDriveMult;
        if (this.eventPhase === 'calm') return this.calmDriveMult;
        return 1.0;
    }

    /** Hazard speed multiplier (gyro, armatures). */
    get hazardMultiplier() {
        return this.hazardSpeed * this.hazardDirection;
    }

    /** Pressure ripple value for a stage index (added to its pressure). */
    rippleFor(stageIndex) {
        const phase = this.ripple.phases[stageIndex] || 0;
        const wave = Math.sin((this.time * this.ripple.frequency) + phase);
        return wave * this.ripple.amplitude + this.ripple.slowDrift;
    }

    update(dt) {
        this.time += dt;

        // ---------- Event metronome ----------
        if (this.eventPhase === 'idle') {
            this.eventTimer -= dt;
            if (this.eventTimer <= 0) {
                // Start a SURGE, then CALM
                this.eventPhase = 'surge';
                this.eventDuration = this.SURGE_TIME;
                this.eventCount++;
                this.lastEventBeat = this.time;
            }
        } else if (this.eventPhase === 'surge') {
            this.eventDuration -= dt;
            if (this.eventDuration <= 0) {
                this.eventPhase = 'calm';
                this.eventDuration = this.CALM_TIME;
            }
        } else if (this.eventPhase === 'calm') {
            this.eventDuration -= dt;
            if (this.eventDuration <= 0) {
                this.eventPhase = 'idle';
                this.eventTimer = this.eventCycle - this.SURGE_TIME - this.CALM_TIME;
            }
        }

        // ---------- Fast hazards ----------
        // Hazard clock speeds up over time (up to 1.8×)
        this.hazardClock += dt;
        const ramp = Math.min(1, this.hazardClock / 30);
        this.hazardSpeed = 1.0 + ramp * 0.8;

        this.hazardFlipTimer -= dt;
        if (this.hazardFlipTimer <= 0) {
            this.hazardFlipTimer = 4.0 + Math.random() * 2.0;
            this.hazardDirection *= -1;
            this.lastEventBeat = this.time;
        }

        // ---------- Pressure slow drift ----------
        // A slow bias that wanders in and out of the ripple
        this.ripple.slowDrift = Math.sin(this.time * 0.17) * 0.06;
    }

    /** True on the frame a new event starts (for sound/visual). */
    get eventActive() {
        return this.eventPhase !== 'idle';
    }

    /** Short label for the HUD. */
    get eventLabel() {
        if (this.eventPhase === 'surge') return 'SURGE';
        if (this.eventPhase === 'calm') return 'CALM';
        return 'IDLE';
    }

    // ---------- Rendering ----------

    /** Draw an event banner when surge/calm is active. */
    renderEventBanner(ctx) {
        if (this.eventPhase === 'idle') return;

        const isSurge = this.eventPhase === 'surge';
        const total = isSurge ? this.SURGE_TIME : this.CALM_TIME;
        const t = Math.max(0, this.eventDuration / total);
        const alpha = Math.min(1, t * 3);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isSurge ? PALETTE.vermilionGlow : PALETTE.cyanGlow;
        ctx.font = '900 30px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(isSurge ? '⚡ SURGE ⚡' : '☁ CALM ☁', 640, 96);
        ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = 'rgba(246, 239, 226, 0.85)';
        ctx.fillText(
            isSurge ? 'DRIVE AMPLIFIED ×1.5' : 'DRIVE DAMPED ×0.5',
            640, 124
        );
        ctx.restore();
    }

    /** Draw the event metronome strip near the HUD. */
    renderMetronome(ctx, x, y) {
        ctx.save();
        // Progress bar
        const w = 220;
        const h = 8;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(x, y, w, h);

        let pct;
        if (this.eventPhase === 'idle') {
            const total = this.eventCycle - this.SURGE_TIME - this.CALM_TIME;
            pct = 1 - Math.max(0, this.eventTimer) / total;
        } else if (this.eventPhase === 'surge') {
            pct = 0.5 + (1 - this.eventDuration / this.SURGE_TIME) * 0.25;
        } else {
            pct = 0.75 + (1 - this.eventDuration / this.CALM_TIME) * 0.25;
        }

        ctx.fillStyle = this.eventPhase === 'surge' ? PALETTE.vermilionGlow
            : this.eventPhase === 'calm' ? PALETTE.cyanGlow : PALETTE.goldLight;
        ctx.fillRect(x, y, w * Math.min(1, Math.max(0, pct)), h);

        // Tick marks for surge / calm zones
        ctx.fillStyle = 'rgba(246, 239, 226, 0.4)';
        ctx.fillRect(x + w * 0.5, y - 2, 1, h + 4);
        ctx.fillRect(x + w * 0.75, y - 2, 1, h + 4);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(246, 239, 226, 0.7)';
        ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('EVENT CYCLE', x, y - 10);
        ctx.textAlign = 'right';
        ctx.fillStyle = this.eventPhase === 'surge' ? PALETTE.vermilionGlow
            : this.eventPhase === 'calm' ? PALETTE.cyanGlow : PALETTE.goldLight;
        ctx.fillText(this.eventLabel, x + w, y - 10);
        ctx.restore();
    }
}