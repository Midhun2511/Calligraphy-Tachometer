import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { BlottingInkFactory } from '../levels/blottingInkFactory.js';
import { FeedbackLayer } from '../effects/feedbackLayer.js';
import { SoundEngine } from '../effects/soundEngine.js';
import { ParticleSystem } from '../effects/particles.js';

export class BlottingInkFactoryScreen {
    constructor(onBack, onComplete = null) {
        this.onBack = onBack || null;
        this.onComplete = onComplete || null;
        this.factory = new BlottingInkFactory();
        this.feedback = new FeedbackLayer();
        this.sound = new SoundEngine();
        this.particles = new ParticleSystem();

        this.time = 0;
        this.player = {
            x: this.factory.spawn.x, y: this.factory.spawn.y,
            vx: 0, vy: 0, w: 34, h: 56,
            onGround: false, facing: 1, invuln: 0,
        };

        this.strokes = [];
        this.currentStroke = null;
        this.holdingDrive = false;

        this.backBtn = { x: VIRTUAL_WIDTH - 150, y: 36, w: 114, h: 40 };
        this.respawnTimer = 0;
        this.won = false;
        this.winTime = 0;
        this.deaths = 0;

        this.keys = { left: false, right: false, up: false, down: false };

        // Disruption tracking for feedback
        this._disruptedPrev = new Set();
        this._disruptFlash = 0;
    }

    enter() {
        this.time = 0;
        this.factory = new BlottingInkFactory();
        this.player = {
            x: this.factory.spawn.x, y: this.factory.spawn.y,
            vx: 0, vy: 0, w: 34, h: 56,
            onGround: false, facing: 1, invuln: 0,
        };
        this.strokes = [];
        this.currentStroke = null;
        this.holdingDrive = false;
        this.respawnTimer = 0;
        this.won = false;
        this.winTime = 0;
        this.deaths = 0;
        this._disruptedPrev = new Set();
        this._disruptFlash = 0;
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

        if (this.won) {
            this.winTime += dt;
            if (this.winTime > 2.2 && this.onComplete) {
                this.onComplete();
                return;
            }
        }

        if (this.respawnTimer > 0) {
            this.respawnTimer -= dt;
            this.factory.update(dt);
            this.feedback.update(dt);
            if (this.respawnTimer <= 0) this._respawn();
            return;
        }

        this.keys.left = input.keys.has('KeyA') || input.keys.has('ArrowLeft');
        this.keys.right = input.keys.has('KeyD') || input.keys.has('ArrowRight');
        this.keys.up = input.keys.has('KeyW') || input.keys.has('ArrowUp') || input.keys.has('Space');
        this.keys.down = input.keys.has('KeyS') || input.keys.has('ArrowDown');

        const keyDrive = input.keys.has('KeyQ');
        const mouseDrive = p.down;
        this.holdingDrive = keyDrive || mouseDrive;
        if (this.holdingDrive) {
            const boost = p.down ? Math.min(1, p.speed / 30) : 0.6;
            this.factory.setDrive(0.35 + boost * 0.65);
        } else {
            this.factory.setDrive(0);
        }

        if (p.justPressed && !this._inside(p, this.backBtn)) {
            const inkColor = this.strokes.length % 3 === 0
                ? PALETTE.vermilion
                : this.strokes.length % 3 === 1 ? PALETTE.cyan : PALETTE.inkDeep;
            this.currentStroke = {
                points: [{ x: p.x, y: p.y, w: 9 }],
                alpha: 1, hue: inkColor,
            };
            this.strokes.push(this.currentStroke);
            this.factory.impulseSmall(3.0);
            this.sound.playImpulse();
            this.feedback.splat(p.x, p.y, inkColor, 4, 34);
        }
        if (p.down && this.currentStroke && p.speed > 1.2) {
            const w = Math.max(3, Math.min(14, 12 - p.speed * 0.12));
            this.currentStroke.points.push({ x: p.x, y: p.y, w });
            if (this.currentStroke.points.length > 70) this.currentStroke.points.shift();
        }
        if (p.justReleased) {
            if (this.currentStroke && this.currentStroke.points.length > 2) {
                this.feedback.stroke(this.currentStroke.points, this.currentStroke.hue, 10, 1.0);
            }
            this.currentStroke = null;
        }

        this.factory.update(dt);
        this._updatePlayer(dt);
        this.feedback.update(dt);
        this.particles.update(dt, 0.2);

        // ----- Disruption feedback -----
        const disrupted = this.factory.spills.disruptedWheels;
        for (const id of disrupted) {
            if (!this._disruptedPrev.has(id)) {
                // A wheel just got coated
                this.sound.playWarning();
                const wx = id === 'small' ? 180 : id === 'medium' ? 420 : 700;
                const wy = 230;
                this.feedback.floatText(wx, wy - 60, `${id.toUpperCase()} COATED`, PALETTE.vermilionGlow, 14, 1.4);
                this.feedback.ring(wx, wy, PALETTE.vermilionGlow, 90, 0.6);
                this._disruptFlash = 0.9;
            }
        }
        if (disrupted.size > 0 && this._disruptFlash <= 0) {
            // Periodic subtle warning while disrupted
            if (Math.random() < dt * 2) {
                this.sound.playWarning();
            }
        }
        this._disruptFlash = Math.max(0, this._disruptFlash - dt * 1.6);
        this._disruptedPrev = disrupted;

        for (let i = this.strokes.length - 1; i >= 0; i--) {
            const s = this.strokes[i];
            if (s !== this.currentStroke) {
                s.alpha -= dt * 0.35;
                if (s.alpha <= 0) this.strokes.splice(i, 1);
            }
        }

        const sw = this.factory.smallWheel;
        this.sound.update(dt, {
            rpm: Math.min(1.2, Math.abs(sw.omega) / sw.maxOmega),
            pressure: sw.heat,
            failed: false,
            stress: sw.heat,
        });

        // Edge pulse while any spill is active
        for (const s of this.factory.spills.spills) {
            if (s.phase === 'active' && Math.random() < dt * 3) {
                this.feedback.edgeAlert(PALETTE.vermilionGlow, 0.25);
            }
        }
    }

    _updatePlayer(dt) {
        const pl = this.player;
        const f = this.factory;

        if (pl.invuln > 0) pl.invuln -= dt;

        const speed = 260;
        const jumpV = -560;
        const gravity = 1700;

        let ax = 0;
        if (this.keys.left) ax -= 1;
        if (this.keys.right) ax += 1;
        pl.vx = ax * speed;
        if (ax !== 0) pl.facing = ax;

        if (this.keys.up && pl.onGround) {
            pl.vy = jumpV;
            pl.onGround = false;
        }

        pl.vy += gravity * dt;
        if (pl.vy > 1200) pl.vy = 1200;

        // Horizontal move — block if the spill occupies the target position
        const nextX = pl.x + pl.vx * dt;
        if (!f.spills.hitsPoint(nextX, pl.y - pl.h / 2) &&
            !f.spills.hitsPoint(nextX, pl.y - 8)) {
            pl.x = nextX;
        }
        if (pl.x < 20) pl.x = 20;
        if (pl.x > VIRTUAL_WIDTH - 20) pl.x = VIRTUAL_WIDTH - 20;

        // Vertical move
        const prevY = pl.y;
        pl.y += pl.vy * dt;

        pl.onGround = false;
        if (pl.vy >= 0) {
            for (const plat of f.platforms) {
                const crossedTop = prevY <= plat.y + 2 && pl.y >= plat.y;
                const overlapX = pl.x + pl.w / 2 > plat.x && pl.x - pl.w / 2 < plat.x + plat.w;
                if (crossedTop && overlapX) {
                    // Spill blocking this platform? If so, don't land — you fall through.
                    if (f.spills.hitsPoint(pl.x, plat.y)) {
                        // Allow falling past, but take damage if spill is active
                        if (pl.invuln <= 0) {
                            this._killPlayer('INK TIDE SWEPT YOU');
                            return;
                        }
                    } else {
                        pl.y = plat.y;
                        pl.vy = 0;
                        pl.onGround = true;
                        break;
                    }
                }
            }
        }

        if (pl.y > VIRTUAL_HEIGHT + 60) {
            this._killPlayer('FELL INTO THE ABYSS');
            return;
        }

        if (pl.invuln <= 0) {
            const cx = pl.x;
            const cy = pl.y - pl.h / 2;
            if (f.inPool(cx, pl.y + 6)) { this._killPlayer('DISSOLVED IN INK'); return; }
            if (f.hitByDrop(cx, cy)) { this._killPlayer('SPLASHED BY INK'); return; }
            if (f.hitByBlob(cx, cy)) { this._killPlayer('CRUSHED BY INK BLOB'); return; }
            if (f.hitBySweep(cx, cy)) { this._killPlayer('SWEPT BY THE INK ARM'); return; }
            if (f.spills.hitsPoint(cx, pl.y - 4)) { this._killPlayer('CAUGHT IN A SPILL'); return; }
        }

        const g = f.goal;
        if (pl.x + pl.w / 2 > g.x && pl.x - pl.w / 2 < g.x + g.w &&
            pl.y > g.y && pl.y < g.y + g.h + 30) {
            if (!this.won) {
                this.won = true;
                this.winTime = 0;
                this.sound.playSyncSuccess();
                this.sound.playTrimAligned();
                this.feedback.ring(640, 360, PALETTE.cyanGlow, 400, 1.5);
                this.feedback.floatText(640, 200, 'LEVEL 2 COMPLETE!', PALETTE.cyanGlow, 36, 2.5);
            }
        }
    }

    _killPlayer(reason) {
        this.deaths++;
        this.respawnTimer = 1.4;
        this.sound.playFailure();
        this.feedback.edgeAlert(PALETTE.vermilionGlow, 1.2);
        this.feedback.floatText(this.player.x, this.player.y - 60, reason, PALETTE.vermilionGlow, 18, 1.4);
        this.feedback.ring(this.player.x, this.player.y - 30, PALETTE.vermilionGlow, 120, 0.8);
        this.factory.setDrive(0);
        this.factory.smallWheel.omega = 0;
        this.factory.mediumWheel.omega = 0;
        this.factory.largeWheel.omega = 0;
    }

    _respawn() {
        const pl = this.player;
        pl.x = this.factory.spawn.x;
        pl.y = this.factory.spawn.y;
        pl.vx = 0; pl.vy = 0;
        pl.invuln = 1.2;
        pl.onGround = false;
    }

    render(ctx) {
        this.factory.render(ctx);

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const s of this.strokes) {
            if (s.points.length < 2) continue;
            ctx.globalAlpha = s.alpha * 0.75;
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

        this._renderPlayer(ctx);
        this.feedback.render(ctx);
        this._renderHUD(ctx);
        if (this.won) this._renderVictory(ctx);
    }

    _renderPlayer(ctx) {
        const pl = this.player;
        if (this.respawnTimer > 0) return;
        ctx.save();
        ctx.translate(pl.x, pl.y);
        ctx.scale(pl.facing, 1);
        if (pl.invuln > 0 && Math.floor(this.time * 14) % 2 === 0) ctx.globalAlpha = 0.4;

        ctx.fillStyle = '#1b1d2b';
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(-12, -40);
        ctx.lineTo(12, -40);
        ctx.lineTo(16, 0);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, -40);
        ctx.lineTo(-6, 0);
        ctx.moveTo(12, -40);
        ctx.lineTo(6, 0);
        ctx.stroke();

        ctx.fillStyle = '#f4d3b8';
        ctx.beginPath();
        ctx.arc(0, -50, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1e223d';
        ctx.beginPath();
        ctx.moveTo(-13, -50);
        ctx.lineTo(-17, -62);
        ctx.lineTo(-6, -58);
        ctx.lineTo(-8, -70);
        ctx.lineTo(2, -60);
        ctx.lineTo(8, -72);
        ctx.lineTo(11, -58);
        ctx.lineTo(19, -56);
        ctx.lineTo(13, -48);
        ctx.lineTo(10, -58);
        ctx.lineTo(2, -54);
        ctx.lineTo(-4, -58);
        ctx.lineTo(-10, -54);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#121016';
        ctx.fillRect(-6, -52, 4, 3);
        ctx.fillRect(2, -52, 4, 3);

        const sway = Math.sin(this.time * 5) * 4;
        ctx.fillStyle = PALETTE.vermilion;
        ctx.beginPath();
        ctx.moveTo(-10, -40);
        ctx.quadraticCurveTo(-30, -38 + sway, -40, -24 + sway);
        ctx.lineTo(-34, -18 + sway * 1.2);
        ctx.quadraticCurveTo(-22, -28 + sway, -8, -32);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    _renderHUD(ctx) {
        ctx.save();

        ctx.fillStyle = 'rgba(40, 28, 16, 0.85)';
        ctx.beginPath();
        ctx.roundRect(this.backBtn.x, this.backBtn.y, this.backBtn.w, this.backBtn.h, 6);
        ctx.fill();
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = PALETTE.washiLight;
        ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('← BACK', this.backBtn.x + this.backBtn.w / 2, this.backBtn.y + this.backBtn.h / 2 + 1);

        ctx.fillStyle = 'rgba(28, 20, 12, 0.85)';
        ctx.beginPath();
        ctx.roundRect(20, 20, 320, 100, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(217, 164, 65, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = PALETTE.goldLight;
        ctx.font = '900 16px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('BLOTTING INK FACTORY', 36, 42);

        ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = 'rgba(246, 239, 226, 0.85)';
        ctx.fillText('A/D or ←/→  move   ·   Space / W  jump', 36, 64);
        ctx.fillText('Hold Q or mouse  —  drive the flywheels', 36, 80);
        ctx.fillText('Avoid ink pools, drips, blobs, arm, SPILLS', 36, 96);

        const f = this.factory;
        const statuses = [
            { id: 'S', w: f.smallWheel },
            { id: 'M', w: f.mediumWheel },
            { id: 'L', w: f.largeWheel },
        ];
        ctx.fillStyle = 'rgba(28, 20, 12, 0.85)';
        ctx.beginPath();
        ctx.roundRect(20, 128, 320, 44, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(217, 164, 65, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const disrupted = f.spills.disruptedWheels;
        statuses.forEach((s, i) => {
            const x = 36 + i * 104;
            const rpm = Math.abs(s.w.omega) / s.w.maxOmega;
            const over = rpm >= 1;
            const coated = disrupted.has(s.w.id);
            ctx.fillStyle = coated ? PALETTE.vermilionGlow : 'rgba(246, 239, 226, 0.6)';
            ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
            ctx.fillText(`${s.id} ${Math.round(rpm * 100)}%${coated ? ' COATED' : ''}`, x, 148);
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(x, 156, 90, 8);
            ctx.fillStyle = over ? PALETTE.vermilionGlow : coated ? PALETTE.gold : PALETTE.cyanGlow;
            ctx.fillRect(x, 156, 90 * Math.min(1, rpm), 8);
        });

        if (this.deaths > 0) {
            ctx.textAlign = 'right';
            ctx.fillStyle = 'rgba(246, 239, 226, 0.6)';
            ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
            ctx.fillText(`INK SPLASHES: ${this.deaths}`, VIRTUAL_WIDTH - 36, 130);
        }

        // Spill status panel (top-right, under back button)
        ctx.fillStyle = 'rgba(28, 20, 12, 0.85)';
        ctx.beginPath();
        ctx.roundRect(VIRTUAL_WIDTH - 260, 86, 240, 124, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 99, 82, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = PALETTE.vermilionGlow;
        ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('INK SPILL STATUS', VIRTUAL_WIDTH - 246, 104);

        ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
        f.spills.spills.forEach((s, i) => {
            const y = 122 + i * 18;
            const color = s.phase === 'active' ? PALETTE.vermilionGlow
                : s.phase === 'warning' ? PALETTE.goldLight
                    : s.phase === 'receding' ? PALETTE.washiEdge
                        : 'rgba(246, 239, 226, 0.4)';
            ctx.fillStyle = color;
            ctx.fillText(s.id.toUpperCase(), VIRTUAL_WIDTH - 246, y);
            ctx.fillStyle = color;
            ctx.fillText(s.phase.toUpperCase(), VIRTUAL_WIDTH - 160, y);
            // Ink level bar
            const barX = VIRTUAL_WIDTH - 90;
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(barX, y - 4, 60, 6);
            ctx.fillStyle = color;
            ctx.fillRect(barX, y - 4, 60 * s.inkLevel, 6);
        });

        ctx.restore();
    }

    _renderVictory(ctx) {
        ctx.save();
        const t = Math.min(1, this.winTime / 0.6);
        ctx.fillStyle = `rgba(10, 8, 14, ${0.6 * t})`;
        ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

        const cw = 560;
        const ch = 240;
        const cx = 640 - cw / 2;
        const cy = 360 - ch / 2 + (1 - t) * 30;

        const g = ctx.createLinearGradient(cx, cy, cx, cy + ch);
        g.addColorStop(0, 'rgba(42, 34, 48, 0.98)');
        g.addColorStop(1, 'rgba(22, 18, 30, 0.98)');
        ctx.globalAlpha = t;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(cx, cy, cw, ch, 14);
        ctx.fill();
        ctx.strokeStyle = PALETTE.cyanGlow;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = PALETTE.cyanGlow;
        ctx.font = '900 32px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('FACTORY CLEARED', 640, cy + 56);

        ctx.fillStyle = PALETTE.goldLight;
        ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('BLOTTING INK FACTORY — LEVEL 2', 640, cy + 92);

        ctx.fillStyle = 'rgba(246, 239, 226, 0.85)';
        ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`Ink splashes survived: ${this.deaths}`, 640, cy + 132);
        ctx.fillText('The factory falls silent behind you.', 640, cy + 156);

        ctx.fillStyle = PALETTE.cyanGlow;
        ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('RETURNING TO TITLE…', 640, cy + ch - 30);

        ctx.restore();
    }
}