import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';

/**
 * Cycling ink spills for the Blotting Ink Factory.
 *
 * A spill has four phases:
 *   idle     — no spill, timer counts toward the next warning
 *   warning  — a telegraph (pulsing outline + rising ink) marks the route
 *   active   — the route is blocked by a thick ink tide; touching it
 *              damages the player and disrupts the flywheel rig
 *   receding — the ink drains away; the route becomes passable again
 *
 * Each spill has a "route" (a horizontal segment) plus a list of
 * machinery it disrupts while active (wheels + their belt). While a
 * spill is active on a wheel's route, that wheel gets a drag penalty
 * (it's being coated in ink) and its belt coupling slips more, making
 * the coupled system harder to control.
 *
 * Spills are offset in phase so the player constantly has to read the
 * factory floor and time crossings.
 */
export class InkSpillSystem {
    constructor() {
        this.time = 0;
        this.spills = [];
        this._buildSpills();
    }

    _buildSpills() {
        // Routes match walkways / platform tops in the factory. A spill
        // blocks the route segment while active.
        this.spills = [
            {
                id: 'spill-1',
                route: { x: 140, y: 470, w: 180, h: 22, label: 'MID-LEFT WALKWAY' },
                phase: 'idle',
                timer: 1.5,
                WARN_TIME: 1.2,
                ACTIVE_TIME: 3.2,
                RECEDE_TIME: 1.0,
                IDLE_MIN: 3.0,
                IDLE_MAX: 5.0,
                inkLevel: 0,           // 0..1 visual fill
                disrupts: ['small'],   // wheels this spill gums up while active
                wave: 0,
                particles: [],
            },
            {
                id: 'spill-2',
                route: { x: 500, y: 470, w: 220, h: 22, label: 'MID-CENTER WALKWAY' },
                phase: 'idle',
                timer: 4.2,
                WARN_TIME: 1.2,
                ACTIVE_TIME: 3.4,
                RECEDE_TIME: 1.0,
                IDLE_MIN: 3.2,
                IDLE_MAX: 5.4,
                inkLevel: 0,
                disrupts: ['medium'],
                wave: 0,
                particles: [],
            },
            {
                id: 'spill-3',
                route: { x: 880, y: 470, w: 260, h: 22, label: 'MID-RIGHT WALKWAY' },
                phase: 'idle',
                timer: 7.0,
                WARN_TIME: 1.2,
                ACTIVE_TIME: 3.2,
                RECEDE_TIME: 1.0,
                IDLE_MIN: 3.0,
                IDLE_MAX: 5.0,
                inkLevel: 0,
                disrupts: ['large'],
                wave: 0,
                particles: [],
            },
            {
                id: 'spill-4',
                route: { x: 440, y: 620, w: 300, h: 100, label: 'GROUND CENTER' },
                phase: 'idle',
                timer: 10.5,
                WARN_TIME: 1.4,
                ACTIVE_TIME: 3.6,
                RECEDE_TIME: 1.2,
                IDLE_MIN: 4.0,
                IDLE_MAX: 6.5,
                inkLevel: 0,
                disrupts: ['small', 'medium', 'large'],
                wave: 0,
                particles: [],
            },
            {
                id: 'spill-5',
                route: { x: 620, y: 350, w: 220, h: 22, label: 'UPPER-CENTER LEDGE' },
                phase: 'idle',
                timer: 13.0,
                WARN_TIME: 1.2,
                ACTIVE_TIME: 3.0,
                RECEDE_TIME: 1.0,
                IDLE_MIN: 3.5,
                IDLE_MAX: 5.5,
                inkLevel: 0,
                disrupts: ['medium', 'large'],
                wave: 0,
                particles: [],
            },
        ];
    }

    /** Which wheels are currently being disrupted (set of ids). */
    get disruptedWheels() {
        const set = new Set();
        for (const s of this.spills) {
            if (s.phase === 'active') {
                for (const id of s.disrupts) set.add(id);
            }
        }
        return set;
    }

    /** True if a point is currently inside an active spill. */
    hitsPoint(x, y) {
        for (const s of this.spills) {
            if (s.phase !== 'active') continue;
            const r = s.route;
            if (x >= r.x && x <= r.x + r.w && y >= r.y - 10 && y <= r.y + r.h + 26) {
                return true;
            }
        }
        return false;
    }

    /** True if the given route rect overlaps an active spill. */
    hitsRect(rx, ry, rw, rh) {
        for (const s of this.spills) {
            if (s.phase !== 'active') continue;
            const r = s.route;
            if (rx < r.x + r.w && rx + rw > r.x &&
                ry < r.y + r.h + 26 && ry + rh > r.y - 10) {
                return true;
            }
        }
        return false;
    }

    update(dt) {
        this.time += dt;

        for (const s of this.spills) {
            // Phase machine
            if (s.phase === 'idle') {
                s.timer -= dt;
                s.inkLevel = Math.max(0, s.inkLevel - dt * 1.2);
                if (s.timer <= 0) {
                    s.phase = 'warning';
                    s.timer = s.WARN_TIME;
                }
            } else if (s.phase === 'warning') {
                s.timer -= dt;
                // Ink rises gently during the warning
                s.inkLevel = Math.min(0.4, s.inkLevel + dt * 0.5);
                if (s.timer <= 0) {
                    s.phase = 'active';
                    s.timer = s.ACTIVE_TIME;
                    s.wave = 0;
                }
            } else if (s.phase === 'active') {
                s.timer -= dt;
                s.wave += dt * 3.0;
                s.inkLevel = Math.min(1, s.inkLevel + dt * 2.5);
                // Emit bubbles
                if (Math.random() < dt * 14) {
                    s.particles.push({
                        x: s.route.x + Math.random() * s.route.w,
                        y: s.route.y + 4,
                        vx: (Math.random() - 0.5) * 30,
                        vy: -20 - Math.random() * 30,
                        r: 3 + Math.random() * 5,
                        life: 0,
                        maxLife: 0.7 + Math.random() * 0.4,
                    });
                }
                if (s.timer <= 0) {
                    s.phase = 'receding';
                    s.timer = s.RECEDE_TIME;
                }
            } else if (s.phase === 'receding') {
                s.timer -= dt;
                s.inkLevel = Math.max(0, s.inkLevel - dt * 1.0);
                if (s.timer <= 0) {
                    s.phase = 'idle';
                    s.timer = s.IDLE_MIN + Math.random() * (s.IDLE_MAX - s.IDLE_MIN);
                    s.inkLevel = 0;
                }
            }

            // Update particles
            for (let i = s.particles.length - 1; i >= 0; i--) {
                const p = s.particles[i];
                p.life += dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += 40 * dt;
                if (p.life >= p.maxLife) s.particles.splice(i, 1);
            }
        }
    }

    render(ctx) {
        ctx.save();
        for (const s of this.spills) {
            this._renderSpill(ctx, s);
        }
        ctx.restore();
    }

    _renderSpill(ctx, s) {
        const r = s.route;
        if (s.phase === 'idle' && s.inkLevel <= 0.01) return;

        ctx.save();

        // ---------- Warning telegraph ----------
        if (s.phase === 'warning') {
            const pulse = 0.5 + Math.sin(this.time * 8) * 0.5;
            ctx.strokeStyle = `rgba(255, 99, 82, ${0.4 + pulse * 0.5})`;
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 8]);
            ctx.strokeRect(r.x, r.y - 6, r.w, r.h + 20);
            ctx.setLineDash([]);

            // Warning label
            ctx.fillStyle = `rgba(255, 99, 82, ${0.6 + pulse * 0.4})`;
            ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('INK SPILL INCOMING', r.x + r.w / 2, r.y - 18);
        }

        // ---------- Ink body ----------
        if (s.inkLevel > 0.01) {
            const level = s.inkLevel;
            const bodyH = (r.h + 24) * level;
            const bodyY = r.y + r.h + 4 - bodyH;

            const grad = ctx.createLinearGradient(r.x, bodyY, r.x, bodyY + bodyH);
            grad.addColorStop(0, 'rgba(42, 16, 56, 0.85)');
            grad.addColorStop(0.5, 'rgba(26, 12, 38, 0.95)');
            grad.addColorStop(1, 'rgba(10, 4, 18, 0.95)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            // Wavy top edge
            const waveAmp = s.phase === 'active' ? 5 : 2;
            ctx.moveTo(r.x, bodyY);
            for (let i = 0; i <= r.w; i += 8) {
                const y = bodyY + Math.sin((i * 0.08) + s.wave) * waveAmp;
                ctx.lineTo(r.x + i, y);
            }
            ctx.lineTo(r.x + r.w, bodyY + bodyH);
            ctx.lineTo(r.x, bodyY + bodyH);
            ctx.closePath();
            ctx.fill();

            // Highlight ripples
            ctx.strokeStyle = 'rgba(180, 120, 220, 0.4)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i <= r.w; i += 12) {
                const y = bodyY + Math.sin((i * 0.08) + s.wave) * waveAmp;
                if (i === 0) ctx.moveTo(r.x + i, y);
                else ctx.lineTo(r.x + i, y);
            }
            ctx.stroke();

            // Bubbles
            for (const p of s.particles) {
                const t = 1 - p.life / p.maxLife;
                ctx.globalAlpha = t * 0.8;
                ctx.fillStyle = 'rgba(160, 100, 220, 0.7)';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r * (0.6 + t * 0.4), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        }

        // ---------- Active hazard glow ----------
        if (s.phase === 'active') {
            const pulse = 0.6 + Math.sin(this.time * 10) * 0.4;
            const g = ctx.createRadialGradient(
                r.x + r.w / 2, r.y + r.h / 2, 10,
                r.x + r.w / 2, r.y + r.h / 2, r.w * 0.7
            );
            g.addColorStop(0, `rgba(255, 99, 82, ${0.18 * pulse})`);
            g.addColorStop(1, 'rgba(255, 99, 82, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(r.x - 30, r.y - 30, r.w + 60, r.h + 60);
        }

        ctx.restore();
    }
}