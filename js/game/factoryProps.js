import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';

/**
 * Blotting Ink Factory level definition.
 * - Complex parchment platforms (solids)
 * - Three connected flywheels (animated machinery)
 * - Moving ink hazards (dripping blobs + patrol blobs)
 * - Dangerous ink pools (kill zones / damage zones)
 * - Story trigger zones that fire cutscenes
 */

export class FactoryWorld {
    constructor() {
        this.time = 0;
        this.solids = [];
        this.platforms = [];
        this.flywheels = [];
        this.belts = [];
        this.drips = [];
        this.patrolBlobs = [];
        this.inkPools = [];
        this.pipes = [];
        this.valves = [];
        this.storyTriggers = [];
        this._build();
    }

    _build() {
        // ---------- Ground & multi-tier parchment pathways ----------
        this._platform(0, 690, 300, 30);
        this._platform(360, 690, 240, 30);
        this._platform(660, 690, 280, 30);
        this._platform(1000, 690, 280, 30);

        // Ink pools in the floor gaps
        this.inkPools.push({ x: 300, y: 700, w: 60, h: 20, phase: 0 });
        this.inkPools.push({ x: 600, y: 700, w: 60, h: 20, phase: 1.4 });
        this.inkPools.push({ x: 940, y: 700, w: 60, h: 20, phase: 2.8 });

        // Mid tier
        this._platform(120, 540, 180, 22);
        this._platform(430, 520, 160, 22);
        this._platform(760, 540, 170, 22);
        this._platform(1030, 560, 150, 22);

        // Upper tier
        this._platform(250, 400, 150, 20);
        this._platform(560, 380, 140, 20);
        this._platform(880, 420, 130, 20);

        // Top ledges
        this._platform(420, 270, 120, 18);
        this._platform(700, 280, 110, 18);

        // Vertical support columns
        this._solid(60, 460, 24, 230);
        this._solid(1196, 460, 24, 230);
        this._solid(560, 560, 20, 130);

        // ---------- Three connected flywheels ----------
        this.flywheels.push({
            id: 'flywheel-a', x: 320, y: 250, r: 70, teeth: 12,
            speed: 1.4, angle: 0, rim: PALETTE.gold, body: '#3a2f22', glow: PALETTE.vermilionGlow,
        });
        this.flywheels.push({
            id: 'flywheel-b', x: 640, y: 220, r: 90, teeth: 14,
            speed: -1.0, angle: 0, rim: PALETTE.goldLight, body: '#2d2519', glow: PALETTE.cyanGlow,
        });
        this.flywheels.push({
            id: 'flywheel-c', x: 960, y: 260, r: 74, teeth: 12,
            speed: 1.2, angle: 0, rim: PALETTE.gold, body: '#3a2f22', glow: PALETTE.vermilionGlow,
        });

        // Belts connecting flywheels
        this.belts.push({ from: 0, to: 1, speed: 0.6, phase: 0 });
        this.belts.push({ from: 1, to: 2, speed: -0.6, phase: 1.2 });

        // ---------- Moving ink hazards: dripping blobs ----------
        const dripDefs = [
            { x: 210, y: 360, topY: 360, bottomY: 520, period: 3.2, phase: 0.0, size: 16 },
            { x: 500, y: 300, topY: 300, bottomY: 480, period: 2.6, phase: 1.0, size: 14 },
            { x: 790, y: 320, topY: 320, bottomY: 500, period: 3.0, phase: 2.0, size: 15 },
            { x: 1080, y: 340, topY: 340, bottomY: 520, period: 2.8, phase: 0.6, size: 13 },
            { x: 420, y: 420, topY: 420, bottomY: 600, period: 3.4, phase: 1.8, size: 17 },
            { x: 700, y: 430, topY: 430, bottomY: 610, period: 3.1, phase: 2.4, size: 15 },
        ];
        for (const d of dripDefs) {
            this.drips.push({ ...d, y: d.topY, vy: 0, splat: 0 });
        }

        // ---------- Patrol blobs ----------
        this.patrolBlobs.push({
            x: 300, y: 505, minX: 200, maxX: 560, speed: 90, dir: 1, size: 18, phase: 0,
        });
        this.patrolBlobs.push({
            x: 900, y: 525, minX: 760, maxX: 1160, speed: 110, dir: -1, size: 16, phase: 1.5,
        });
        this.patrolBlobs.push({
            x: 640, y: 385, minX: 580, maxX: 850, speed: 70, dir: 1, size: 14, phase: 2.2,
        });

        // ---------- Decorative pipes & valves ----------
        this.pipes.push({ x: 0, y: 150, w: VIRTUAL_WIDTH, h: 12, color: 'rgba(138,98,48,0.4)' });
        this.pipes.push({ x: 0, y: 470, w: VIRTUAL_WIDTH, h: 10, color: 'rgba(138,98,48,0.3)' });
        this.valves.push({ x: 180, y: 150, r: 14, phase: 0 });
        this.valves.push({ x: 820, y: 150, r: 14, phase: 1.5 });
        this.valves.push({ x: 1150, y: 470, r: 12, phase: 2.7 });

        // ---------- Story trigger zones ----------
        this.storyTriggers.push({
            id: 'mid', script: 'mid', fired: false,
            x: 560, y: 330, w: 160, h: 140,
            label: 'ENGINE CONSOLE I',
        });
        this.storyTriggers.push({
            id: 'late', script: 'late', fired: false,
            x: 980, y: 380, w: 160, h: 140,
            label: 'ENGINE CONSOLE II',
        });
    }

    _platform(x, y, w, h) {
        const solid = { x, y, w, h, kind: 'parchment' };
        this.solids.push(solid);
        this.platforms.push(solid);
    }

    _solid(x, y, w, h) {
        this.solids.push({ x, y, w, h, kind: 'metal' });
    }

    checkStoryTriggers(player) {
        for (const trig of this.storyTriggers) {
            if (trig.fired) continue;
            const px = player.x;
            const py = player.y - player.height * 0.5;
            if (px > trig.x && px < trig.x + trig.w && py > trig.y && py < trig.y + trig.h) {
                trig.fired = true;
                return trig;
            }
        }
        return null;
    }

    update(dt) {
        this.time += dt;
        for (const fw of this.flywheels) fw.angle += fw.speed * dt;

        for (const d of this.drips) {
            d.y += d.vy * dt;
            d.vy += 900 * dt;
            if (d.y >= d.bottomY) { d.y = d.bottomY; d.vy = 0; d.splat = 0.4; }
            if (d.splat > 0) d.splat -= dt;
            const cycle = (this.time + d.phase) % d.period;
            if (cycle < dt && d.y >= d.bottomY) { d.y = d.topY; d.vy = 0; }
        }

        for (const b of this.patrolBlobs) {
            b.x += b.dir * b.speed * dt;
            if (b.x >= b.maxX) { b.x = b.maxX; b.dir = -1; }
            if (b.x <= b.minX) { b.x = b.minX; b.dir = 1; }
        }
    }

    getHazards() {
        const hazards = [];
        for (const d of this.drips) hazards.push({ x: d.x, y: d.y, r: d.size, type: 'drip' });
        for (const b of this.patrolBlobs) hazards.push({ x: b.x, y: b.y, r: b.size, type: 'patrol' });
        return hazards;
    }

    getInkPools() {
        return this.inkPools;
    }

    render(ctx) {
        this._renderPipes(ctx);
        this._renderFlywheels(ctx);
        this._renderBelts(ctx);
        this._renderPlatforms(ctx);
        this._renderStoryTriggers(ctx);
        this._renderInkPools(ctx);
        this._renderDrips(ctx);
        this._renderPatrolBlobs(ctx);
        this._renderValves(ctx);
    }

    _renderStoryTriggers(ctx) {
        ctx.save();
        for (const trig of this.storyTriggers) {
            if (trig.fired) continue;
            const cx = trig.x + trig.w / 2;
            const cy = trig.y + trig.h / 2;
            const pulse = 0.5 + Math.sin(this.time * 3) * 0.5;

            const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 70);
            glow.addColorStop(0, `rgba(62,198,216,${0.4 + pulse * 0.3})`);
            glow.addColorStop(1, 'rgba(62,198,216,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(cx, cy, 70, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = PALETTE.gold;
            ctx.font = '700 28px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.globalAlpha = 0.7 + pulse * 0.3;
            ctx.fillText('機', cx, cy);
            ctx.globalAlpha = 1;

            ctx.fillStyle = 'rgba(246,239,226,0.6)';
            ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
            ctx.fillText(trig.label, cx, cy + 34);
        }
        ctx.restore();
    }

    _renderPipes(ctx) {
        ctx.save();
        for (const p of this.pipes) {
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, p.w, p.h);
            ctx.fillStyle = 'rgba(243,212,133,0.18)';
            ctx.fillRect(p.x, p.y + 2, p.w, 3);
        }
        ctx.restore();
    }

    _renderFlywheels(ctx) {
        ctx.save();
        for (const fw of this.flywheels) {
            ctx.save();
            ctx.translate(fw.x, fw.y);
            const glow = ctx.createRadialGradient(0, 0, fw.r * 0.4, 0, 0, fw.r * 1.8);
            glow.addColorStop(0, fw.glow + '55');
            glow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, fw.r * 1.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.rotate(fw.angle);
            ctx.fillStyle = fw.body;
            ctx.strokeStyle = fw.rim;
            ctx.lineWidth = 3;
            ctx.beginPath();
            const outer = fw.r + 10;
            const inner = fw.r - 4;
            for (let i = 0; i < fw.teeth; i++) {
                const a0 = (i / fw.teeth) * Math.PI * 2;
                const step = (Math.PI * 2) / fw.teeth;
                ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
                ctx.lineTo(Math.cos(a0 + step * 0.18) * outer, Math.sin(a0 + step * 0.18) * outer);
                ctx.lineTo(Math.cos(a0 + step * 0.48) * outer, Math.sin(a0 + step * 0.48) * outer);
                ctx.lineTo(Math.cos(a0 + step * 0.66) * inner, Math.sin(a0 + step * 0.66) * inner);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(0, 0, fw.r * 0.66, 0, Math.PI * 2);
            ctx.strokeStyle = fw.rim;
            ctx.lineWidth = 4;
            ctx.stroke();

            ctx.lineWidth = Math.max(5, fw.r * 0.08);
            for (let i = 0; i < 6; i++) {
                const sa = (i / 6) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(sa) * fw.r * 0.18, Math.sin(sa) * fw.r * 0.18);
                ctx.lineTo(Math.cos(sa) * fw.r * 0.64, Math.sin(sa) * fw.r * 0.64);
                ctx.stroke();
            }

            ctx.fillStyle = fw.rim;
            ctx.beginPath();
            ctx.arc(0, 0, fw.r * 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = fw.body;
            ctx.beginPath();
            ctx.arc(0, 0, fw.r * 0.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    _renderBelts(ctx) {
        ctx.save();
        for (const belt of this.belts) {
            const a = this.flywheels[belt.from];
            const b = this.flywheels[belt.to];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy);
            const angle = Math.atan2(dy, dx);

            ctx.save();
            ctx.translate(a.x, a.y);
            ctx.rotate(angle);

            ctx.strokeStyle = '#2a2118';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(0, -a.r * 0.4);
            ctx.lineTo(len, -b.r * 0.4);
            ctx.moveTo(0, a.r * 0.4);
            ctx.lineTo(len, b.r * 0.4);
            ctx.stroke();

            ctx.strokeStyle = PALETTE.gold;
            ctx.lineWidth = 2;
            const notchCount = Math.floor(len / 18);
            const offset = (this.time * belt.speed * 40) % 18;
            for (let i = 0; i < notchCount; i++) {
                const x = i * 18 + offset;
                if (x < 0 || x > len) continue;
                const t = x / len;
                const yTop = -a.r * 0.4 + (b.r * 0.4 - a.r * 0.4) * t;
                const yBot = a.r * 0.4 + (b.r * 0.4 - a.r * 0.4) * t;
                ctx.beginPath();
                ctx.moveTo(x, yTop);
                ctx.lineTo(x, yBot);
                ctx.stroke();
            }

            ctx.fillStyle = '#3a2f22';
            ctx.beginPath();
            ctx.arc(0, 0, a.r * 0.38, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(len, 0, b.r * 0.38, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
        ctx.restore();
    }

    _renderPlatforms(ctx) {
        ctx.save();
        for (const p of this.platforms) {
            const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
            grad.addColorStop(0, PALETTE.washiLight);
            grad.addColorStop(1, PALETTE.washiWarm);
            ctx.fillStyle = grad;
            ctx.fillRect(p.x, p.y, p.w, p.h);

            ctx.strokeStyle = 'rgba(17,16,20,0.55)';
            ctx.lineWidth = 2;
            ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);

            ctx.strokeStyle = 'rgba(110,82,48,0.18)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 3; i++) {
                const ly = p.y + 4 + i * 5;
                ctx.beginPath();
                ctx.moveTo(p.x + 6, ly);
                ctx.lineTo(p.x + p.w - 6, ly);
                ctx.stroke();
            }

            ctx.strokeStyle = PALETTE.gold;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y + 1);
            ctx.lineTo(p.x + p.w, p.y + 1);
            ctx.stroke();
        }

        for (const s of this.solids) {
            if (s.kind !== 'metal') continue;
            const grad = ctx.createLinearGradient(s.x, s.y, s.x + s.w, s.y);
            grad.addColorStop(0, '#1b1822');
            grad.addColorStop(0.5, '#3a3340');
            grad.addColorStop(1, '#1b1822');
            ctx.fillStyle = grad;
            ctx.fillRect(s.x, s.y, s.w, s.h);
            ctx.strokeStyle = PALETTE.gold;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(s.x, s.y, s.w, s.h);
            ctx.fillStyle = PALETTE.goldLight;
            for (let ry = s.y + 12; ry < s.y + s.h - 6; ry += 28) {
                ctx.beginPath();
                ctx.arc(s.x + s.w / 2, ry, 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    _renderInkPools(ctx) {
        ctx.save();
        for (const pool of this.inkPools) {
            const wobble = Math.sin(this.time * 3 + pool.phase) * 3;
            const grad = ctx.createLinearGradient(pool.x, pool.y, pool.x, pool.y + pool.h);
            grad.addColorStop(0, '#2a1e3a');
            grad.addColorStop(1, '#0b0a0f');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(pool.x, pool.y + pool.h);
            ctx.lineTo(pool.x, pool.y + 4 + wobble);
            for (let i = 0; i <= pool.w; i += 8) {
                const wave = Math.sin(this.time * 4 + i * 0.15 + pool.phase) * 2.5;
                ctx.lineTo(pool.x + i, pool.y + 4 + wave + wobble);
            }
            ctx.lineTo(pool.x + pool.w, pool.y + pool.h);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = 'rgba(62,198,216,0.5)';
            for (let i = 0; i < 3; i++) {
                const bx = pool.x + 10 + i * 14;
                const by = pool.y + 8 + Math.sin(this.time * 5 + i * 2 + pool.phase) * 3;
                const br = 2 + Math.abs(Math.sin(this.time * 3 + i)) * 2;
                ctx.beginPath();
                ctx.arc(bx, by, br, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.strokeStyle = 'rgba(214,59,47,0.5)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(pool.x, pool.y + 4 + wobble);
            for (let i = 0; i <= pool.w; i += 8) {
                const wave = Math.sin(this.time * 4 + i * 0.15 + pool.phase) * 2.5;
                ctx.lineTo(pool.x + i, pool.y + 4 + wave + wobble);
            }
            ctx.stroke();
        }
        ctx.restore();
    }

    _renderDrips(ctx) {
        ctx.save();
        for (const d of this.drips) {
            const trail = ctx.createLinearGradient(d.x, d.topY, d.x, d.y);
            trail.addColorStop(0, 'rgba(62,198,216,0)');
            trail.addColorStop(1, 'rgba(62,198,216,0.35)');
            ctx.strokeStyle = trail;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(d.x, d.topY);
            ctx.lineTo(d.x, d.y);
            ctx.stroke();

            const glow = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.size * 2);
            glow.addColorStop(0, 'rgba(62,198,216,0.7)');
            glow.addColorStop(1, 'rgba(62,198,216,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.size * 2, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#1b1822';
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(62,198,216,0.9)';
            ctx.beginPath();
            ctx.arc(d.x - d.size * 0.3, d.y - d.size * 0.3, d.size * 0.35, 0, Math.PI * 2);
            ctx.fill();

            if (d.splat > 0) {
                ctx.globalAlpha = d.splat * 2;
                ctx.fillStyle = '#1b1822';
                ctx.beginPath();
                ctx.ellipse(d.x, d.bottomY + 4, d.size * 1.8, d.size * 0.5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
            }
        }
        ctx.restore();
    }

    _renderPatrolBlobs(ctx) {
        ctx.save();
        for (const b of this.patrolBlobs) {
            const wob = Math.sin(this.time * 6 + b.phase) * 2;
            const glow = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.size * 2.5);
            glow.addColorStop(0, 'rgba(214,59,47,0.6)');
            glow.addColorStop(1, 'rgba(214,59,47,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.size * 2.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#1b1822';
            ctx.beginPath();
            ctx.ellipse(b.x, b.y + wob * 0.2, b.size + wob, b.size * 0.85 - wob * 0.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(214,59,47,0.85)';
            ctx.beginPath();
            ctx.arc(b.x - b.size * 0.3, b.y - b.size * 0.25, b.size * 0.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(27,24,34,0.6)';
            ctx.beginPath();
            ctx.ellipse(b.x - b.dir * b.size * 0.8, b.y + 6, b.size * 0.5, b.size * 0.2, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    _renderValves(ctx) {
        ctx.save();
        for (const v of this.valves) {
            ctx.save();
            ctx.translate(v.x, v.y);
            ctx.rotate(Math.sin(this.time * 1.5 + v.phase) * 0.3);
            ctx.fillStyle = '#3a2f22';
            ctx.beginPath();
            ctx.arc(0, 0, v.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = PALETTE.gold;
            ctx.lineWidth = 2;
            ctx.stroke();
            for (let i = 0; i < 4; i++) {
                const a = (i / 4) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(a) * v.r * 0.9, Math.sin(a) * v.r * 0.9);
                ctx.stroke();
            }
            ctx.fillStyle = PALETTE.vermilion;
            ctx.beginPath();
            ctx.arc(0, 0, v.r * 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }
}