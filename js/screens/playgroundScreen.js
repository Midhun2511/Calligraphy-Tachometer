import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE, RIG, HAZARD } from '../config.js';
import { SteampunkEnvironment } from '../environment/steampunkBg.js';
import { ParticleSystem } from '../effects/particles.js';
import { MagicInkEffects } from '../effects/magicInk.js';
import { Player } from '../entities/player.js';
import { PlaygroundWorld } from '../game/world.js';
import { RigCluster } from '../game/tachometer.js';
import { drawRig, getDialGeometry } from '../entities/tachometerArt.js';
import { buildLevelDialogue } from './dialogueOverlay.js';
import { settings, cleared, save } from '../core/settings.js';
import { HazardField, InkBlot, DripEmitter, InkPool } from '../game/inkHazards.js';
import * as splashArt from '../entities/inkPoolArt.js';

const RIG_CONFIG = {
    1: { count: 2, spill: false, shift: false },
    2: { count: 3, spill: true, shift: false },
    3: { count: 4, spill: true, shift: true },
};

export class PlaygroundScreen {
    constructor(onBack) {
        this.onBack = onBack || null;
        this.env = new SteampunkEnvironment();
        this.particles = new ParticleSystem();
        this.magicInk = new MagicInkEffects();

        this.levelId = 1;
        this.world = new PlaygroundWorld(this.levelId);
        this.player = new Player(this.world.spawnX, this.world.groundY);

        this.mouseWorld = { x: 640, y: 360 };
        this.time = 0;
        this.trail = [];
        this.paused = false;
        this.showHelp = true;
        this._wasOnGround = true;

        this.phase = 'intro';
        this.dialogue = null;

        this.cluster = null;
        this.hazards = null;

        const cx = VIRTUAL_WIDTH / 2;
        this.pauseResumeBtn = { x: cx - 130, y: 442, w: 120, h: 44 };
        this.pauseResetBtn = { x: cx + 10, y: 442, w: 120, h: 44 };
        this.pauseMenuBtn = { x: cx - 60, y: 500, w: 120, h: 44 };
    }

    setLevel(levelId) {
        this.levelId = levelId;
        this.world.applyLevel(levelId);
    }

    enter() {
        this.world.applyLevel(this.levelId);
        this.player.reset(this.world.spawnX, this.world.groundY);
        this.time = 0;
        this.trail = [];
        this.paused = false;
        this.showHelp = true;
        this._wasOnGround = true;

        this._buildCluster();
        this._buildHazards();

        this.phase = 'intro';
        this._startDialogue('intro');
    }

    _buildCluster() {
        const cfg = RIG_CONFIG[this.levelId] || RIG_CONFIG[1];
        const area =
            this.levelId === 2
                ? { x: 260, y: 120, w: 760, h: 210 }
                : { x: 150, y: 300, w: 980, h: 300 };

        this.cluster = new RigCluster({ count: cfg.count, area });
        this.cluster.rigs.forEach((r, i) => {
            r.label = `RIG ${String.fromCharCode(65 + i)}`;
        });
    }

    _buildHazards() {
        this.hazards = new HazardField();

        const l2 = this.world.level2;
        if (l2) {
            for (const p of l2.pools) {
                this.hazards.addPool(new InkPool({
                    x: p.x, y: p.y, w: p.w, h: p.h, phase: p.phase,
                }));
            }
        }

        if (this.levelId === 2) {
            this.hazards.addBlot(new InkBlot({
                x0: 180, x1: 520, y: 470, speed: 120, dir: 1,
            }));
            this.hazards.addBlot(new InkBlot({
                x0: 760, x1: 1120, y: 470, speed: 140, dir: -1,
            }));
            this.hazards.addBlot(new InkBlot({
                x0: 380, x1: 900, y: 380, speed: 160, dir: 1, r: 28,
            }));

            this.hazards.addEmitter(new DripEmitter({ x: 420, y: 230, interval: 1.9, floorY: 600 }));
            this.hazards.addEmitter(new DripEmitter({ x: 640, y: 200, interval: 2.3, floorY: 600 }));
            this.hazards.addEmitter(new DripEmitter({ x: 860, y: 230, interval: 2.1, floorY: 600 }));
        }
    }

    _startDialogue(phase) {
        this.dialogue = buildLevelDialogue(this.levelId, phase, () => {
            if (phase === 'intro') {
                this.phase = 'play';
            } else {
                this.phase = 'done';
            }
            this.dialogue = null;
        });
        this.dialogue.start();
    }

    _inside(p, r) {
        return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    }

    update(dt, input) {
        this.time += dt;
        const p = input.pointer;
        this.mouseWorld.x = p.x;
        this.mouseWorld.y = p.y;

        if (this.dialogue && this.dialogue.active) {
            this.dialogue.update(dt, input);
            this.env.update(dt, 0.25);
            this.magicInk.update(dt);
            this.particles.update(dt, 0.2);
            return;
        }

        if (input.wasKeyJustPressed('KeyR')) {
            this.player.reset(this.world.spawnX, this.world.groundY);
            this._buildCluster();
            this._buildHazards();
            this._wasOnGround = true;
        }
        if (input.wasKeyJustPressed('KeyH')) this.showHelp = !this.showHelp;
        if (input.wasKeyJustPressed('Escape') && this.phase === 'play') {
            this.paused = !this.paused;
        }

        if (this.paused) {
            if (p.justPressed) {
                if (this._inside(p, this.pauseResumeBtn)) this.paused = false;
                else if (this._inside(p, this.pauseResetBtn)) {
                    this.player.reset(this.world.spawnX, this.world.groundY);
                    this._buildCluster();
                    this._buildHazards();
                    this._wasOnGround = true;
                    this.paused = false;
                } else if (this._inside(p, this.pauseMenuBtn)) {
                    this.paused = false;
                    if (this.onBack) this.onBack();
                }
            }
            return;
        }

        // ---- World update (level 2 machinery: lifts, bridges, props) ----
        if (this.world.update) this.world.update(dt);

        // ---- Player ----
        this.player.update(dt, input, this.world, this.mouseWorld);

        // Bridge fragility (level 2)
        if (this.world.damageBridges) {
            this.world.damageBridges(this.player, dt);
        }

        if (!this._wasOnGround && this.player.onGround) {
            this.particles.emitInkBurst(this.player.x, this.player.y, 10, PALETTE.goldLight);
        }
        this._wasOnGround = this.player.onGround;

        // ---- Rig cluster pointer interaction ----
        let pointerConsumed = false;
        if (this.cluster && this.phase === 'play') {
            pointerConsumed = this.cluster.handlePointer(input, dt);
        }

        if (!pointerConsumed && p.speed > 1.5) {
            this.trail.push({ x: p.x, y: p.y, life: 1 });
            if (this.trail.length > 30) this.trail.shift();
        }
        for (let i = this.trail.length - 1; i >= 0; i--) {
            this.trail[i].life -= dt * 2.6;
            if (this.trail[i].life <= 0) this.trail.splice(i, 1);
        }

        if (p.justPressed && !pointerConsumed) {
            this.magicInk.triggerBurst(p.x, p.y, PALETTE.goldLight);
            this.particles.emitInkBurst(p.x, p.y, 10, PALETTE.vermilion);
        }

        // ---- Hazards ----
        if (this.hazards && this.phase === 'play') {
            this.hazards.update(dt);

            const hit = this.hazards.checkPlayer(this.player, this.player.invuln);
            if (hit.hits > 0) {
                if (hit.pool) {
                    this.player.bounceOut();
                } else {
                    const dir = hit.blot
                        ? Math.sign(this.player.x - hit.blot.x) || 0
                        : 0;
                    this.player.takeHit(dir, 1);
                }

                if (this.cluster) {
                    this.cluster.pressure = Math.min(100, this.cluster.pressure + HAZARD.blotDamage);
                    this.cluster.sync = Math.max(0, this.cluster.sync - 0.12);
                }

                const hx = hit.blot ? hit.blot.x : this.player.x;
                const hy = hit.blot ? hit.blot.y : this.player.y - this.player.height * 0.5;
                this.magicInk.triggerBurst(hx, hy, PALETTE.vermilionGlow);
                this.particles.emitInkBurst(hx, hy, 16, PALETTE.inkDeep);

                if (this.cluster && this.cluster.pressure >= 100) {
                    this.cluster.status = 'lost';
                    this.cluster.reason = 'Ink flooded the pressure engine!';
                }
            }
        }

        // ---- Cluster simulation ----
        if (this.cluster && this.phase === 'play') {
            this.cluster.update(dt);

            if (this.cluster.events.includes('spill')) {
                this.particles.emitInkBurst(VIRTUAL_WIDTH * 0.5, 300, 12, PALETTE.inkDeep);
            }
            if (this.cluster.events.includes('shift')) {
                this.magicInk.triggerBurst(VIRTUAL_WIDTH * 0.5, 300, PALETTE.goldLight);
            }
            if (this.cluster.events.includes('win')) {
                cleared.add(this.levelId);
                save();
                this.magicInk.triggerBurst(VIRTUAL_WIDTH * 0.5, 420, PALETTE.goldLight);
                this._startOutro();
            }
            if (this.cluster.events.includes('lose') || this.cluster.status === 'lost') {
                this.phase = 'lost';
            }
        }

        this.env.update(dt, 0.25);
        this.magicInk.update(dt);
        this.particles.update(dt, 0.2);
    }

    _startOutro() {
        this.phase = 'outro';
        this._startDialogue('outro');
    }

    render(ctx) {
        this.env.render(ctx, 'dark');

        // World render (level 2 draws factory scenery, ground, platforms, lifts, bridges)
        this.world.render(ctx, this.time);

        // Ink pools above the ground, below the player
        if (this.hazards) {
            for (const pool of this.hazards.pools) pool.render(ctx, this.time);
        }

        this.magicInk.renderRuneCircle(ctx, VIRTUAL_WIDTH * 0.5, 420, 240, PALETTE.goldLight, 0.08);

        this._renderShadow(ctx);
        this._renderTrail(ctx);

        if (this.cluster && (this.phase === 'play' || this.phase === 'intro' || this.phase === 'outro')) {
            this._renderCluster(ctx);
        }

        this.player.render(ctx);

        // Blots, drips, splashes on top
        if (this.hazards) {
            for (const em of this.hazards.emitters) em.render(ctx, this.time);
            for (const b of this.hazards.blots) b.render(ctx, this.time);
            for (const s of this.hazards.splashes) splashArt.drawInkSplash(ctx, s);
        }

        this.magicInk.renderWisps(ctx);
        this.magicInk.renderBursts(ctx);
        this.particles.renderPetals(ctx);
        this.particles.renderSparks(ctx);

        if (!this.dialogue || !this.dialogue.active) {
            this._renderHUD(ctx);
        }
        if (this.paused) this._renderPaused(ctx);

        if (this.dialogue && this.dialogue.active) {
            this.dialogue.render(ctx);
        }

        if (this.phase === 'lost') this._renderLost(ctx);
        if (this.phase === 'done') this._renderDone(ctx);
    }

    _renderCluster(ctx) {
        const c = this.cluster;
        const highContrast = settings.highContrast;

        this._renderRigBars(ctx);

        for (let i = 0; i < c.rigs.length; i++) {
            const rig = c.rigs[i];
            const geo = getDialGeometry(rig);
            const hovered = this._pointInRig(rig, this.mouseWorld);
            const dragging =
                c.drag && c.drag.index === i && this.mouseWorld &&
                (c.drag.kind === 'valve' || c.drag.kind === 'dial');

            drawRig(ctx, rig, {
                time: this.time,
                selected: i === c.selected,
                hovered,
                dragging: !!dragging,
                highContrast,
            });

            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = 'rgba(246, 239, 226, 0.55)';
            ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
            ctx.fillText(
                `shaft ${rig.dir > 0 ? '↻' : '↺'} ${Math.round(rig.rpm)}`,
                geo.valve.x,
                geo.valve.y + geo.valve.r + 26
            );
            ctx.restore();
        }
    }

    _pointInRig(rig, pt) {
        const geo = getDialGeometry(rig);
        const dDial = Math.hypot(pt.x - geo.cx, pt.y - geo.cy);
        const dValve = Math.hypot(pt.x - geo.valve.x, pt.y - geo.valve.y);
        return dDial <= geo.radius + 18 || dValve <= geo.valve.r + 10;
    }

    _renderRigBars(ctx) {
        const c = this.cluster;
        if (!c) return;
        const x = 150;
        const w = 980;
        const y = this.levelId === 2 ? 60 : 250;

        ctx.save();
        this._bar(ctx, x, y, w * 0.48, c.pressure / 100,
            c.pressure > 75 ? PALETTE.vermilionGlow : PALETTE.gold,
            `PRESSURE ${Math.round(c.pressure)}%`, 'left');
        this._bar(ctx, x + w * 0.52, y, w * 0.48, c.sync,
            PALETTE.cyan,
            `SYNC ${Math.round(c.sync * 100)}%  ·  ${c.inBandCount}/${c.rigs.length} aligned`,
            'left');
        ctx.restore();
    }

    _bar(ctx, x, y, w, value, color, label, align = 'left') {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 8, 14, 0.85)';
        ctx.beginPath();
        ctx.roundRect(x, y, w, 18, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(243, 212, 133, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, w, 18, 6);
        ctx.stroke();

        const fw = Math.max(0, (w - 6) * Math.max(0, Math.min(1, value)));
        if (fw > 0) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(x + 3, y + 3, fw, 12, 4);
            ctx.fill();
        }

        ctx.fillStyle = PALETTE.washiLight;
        ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';
        ctx.fillText(label, align === 'left' ? x : x + w, y - 14);
        ctx.restore();
    }

    _surfaceBelow() {
        const pl = this.player;
        let surfaceY = this.world.groundY;
        const plats = this.world.platforms || [];
        for (const plat of plats) {
            if (
                pl.x + pl.width / 2 > plat.x &&
                pl.x - pl.width / 2 < plat.x + plat.w &&
                plat.y >= pl.y - 1 &&
                plat.y < surfaceY
            ) {
                surfaceY = plat.y;
            }
        }
        const l2 = this.world.level2;
        if (l2) {
            for (const lift of l2.lifts) {
                if (
                    pl.x + pl.width / 2 > lift.x &&
                    pl.x - pl.width / 2 < lift.x + lift.w &&
                    lift.y >= pl.y - 1 &&
                    lift.y < surfaceY
                ) {
                    surfaceY = lift.y;
                }
            }
        }
        return surfaceY;
    }

    _renderShadow(ctx) {
        const pl = this.player;
        const surfaceY = this._surfaceBelow();
        const heightAbove = Math.max(0, surfaceY - pl.y);
        const alpha = Math.max(0.06, 0.36 - heightAbove * 0.0022);
        const scaleX = Math.max(0.35, 1 - heightAbove * 0.003);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(pl.x, surfaceY + 2, 30 * scaleX, 7 * scaleX, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _renderTrail(ctx) {
        if (this.trail.length < 2) return;
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 1; i < this.trail.length; i++) {
            const a = this.trail[i - 1];
            const b = this.trail[i];
            ctx.strokeStyle = `rgba(243, 212, 133, ${b.life * 0.5})`;
            ctx.lineWidth = b.life * 6;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        }
        ctx.restore();
    }

    _renderHUD(ctx) {
        ctx.save();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = 'rgba(16, 13, 21, 0.85)';
        ctx.beginPath();
        ctx.roundRect(64, 56, 420, 52, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = PALETTE.goldLight;
        ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
        const title =
            this.levelId === 2
                ? 'II. BLOTTING INK FACTORY'
                : 'AKIRO — TACHOMETER RIGS';
        ctx.fillText(title, 84, 83);

        if (this.showHelp) {
            ctx.fillStyle = 'rgba(16, 13, 21, 0.82)';
            ctx.beginPath();
            ctx.roundRect(64, 120, 440, 168, 8);
            ctx.fill();
            ctx.fillStyle = 'rgba(246, 239, 226, 0.9)';
            ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
            const lines = [
                'Drag a valve wheel ↑/↓ to turn the shaft.',
                'Drag the dial, or use the mouse wheel.',
                'Align every needle in its cyan band.',
                'Drag across an ink spill to wipe it.',
                'Avoid moving blots, drips & ink pools!',
                'Bridges crumble — keep moving.',
                'A / D move · Shift run · Space jump',
                'R reset rigs · Esc pause · H help',
            ];
            lines.forEach((l, i) => ctx.fillText(l, 84, 144 + i * 18));
        }

        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(246, 239, 226, 0.45)';
        ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`state: ${this.player.state}`, VIRTUAL_WIDTH - 70, 72);
        ctx.fillText(
            `vx: ${this.player.vx.toFixed(0)}  vy: ${this.player.vy.toFixed(0)}`,
            VIRTUAL_WIDTH - 70,
            90
        );
        ctx.fillText(
            this.player.onGround ? 'grounded' : 'airborne',
            VIRTUAL_WIDTH - 70,
            108
        );
        if (this.player.invuln > 0) {
            ctx.fillStyle = PALETTE.vermilionGlow;
            ctx.fillText(`INVULN ${this.player.invuln.toFixed(1)}s`, VIRTUAL_WIDTH - 70, 126);
        }

        ctx.restore();
    }

    _renderPaused(ctx) {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 8, 14, 0.72)';
        ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = PALETTE.goldLight;
        ctx.font = '900 48px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('PAUSED', VIRTUAL_WIDTH / 2, 350);

        const drawBtn = (r, label, fill) => {
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.roundRect(r.x, r.y, r.w, r.h, 8);
            ctx.fill();
            ctx.fillStyle = PALETTE.washiLight;
            ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
            ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
        };
        drawBtn(this.pauseResumeBtn, 'RESUME', PALETTE.vermilion);
        drawBtn(this.pauseResetBtn, 'RESET', '#332c3d');
        drawBtn(this.pauseMenuBtn, 'MENU', '#332c3d');

        ctx.fillStyle = 'rgba(246, 239, 226, 0.7)';
        ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('Esc resumes too', VIRTUAL_WIDTH / 2, 580);
        ctx.restore();
    }

    _renderLost(ctx) {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 8, 14, 0.78)';
        ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = PALETTE.vermilionGlow;
        ctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('ENGINE FAILURE', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 - 40);

        ctx.fillStyle = PALETTE.washiLight;
        ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(
            this.cluster?.reason || 'The pressure engine burst past its redline!',
            VIRTUAL_WIDTH / 2,
            VIRTUAL_HEIGHT / 2 + 10
        );

        ctx.fillStyle = 'rgba(246, 239, 226, 0.75)';
        ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('Press R to retry  ·  Esc for the menu', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 + 60);
        ctx.restore();
    }

    _renderDone(ctx) {
        ctx.save();
        ctx.fillStyle = 'rgba(6, 5, 9, 0.78)';
        ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = PALETTE.goldLight;
        ctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('CHAPTER COMPLETE', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 - 40);

        ctx.fillStyle = PALETTE.washiLight;
        ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('Press Esc to return to the menu — or R to replay.', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 + 20);

        ctx.fillStyle = 'rgba(246, 239, 226, 0.6)';
        ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('The story continues in the next chapter...', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2 + 60);
        ctx.restore();
    }
}