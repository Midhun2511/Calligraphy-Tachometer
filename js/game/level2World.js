import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE, HAZARD } from '../config.js';
import { MovingLift, FactoryProps } from './factoryProps.js';
import { drawPaperBridge } from '../entities/inkPoolArt.js';

/* =========================================================================
 * Level 2 — The Blotting Ink Factory.
 * ========================================================================= */
export class Level2World {
    constructor() {
        this.levelId = 2;
        this.groundY = 620;
        this.spawnX = 140;
        this.bounds = { width: VIRTUAL_WIDTH, height: VIRTUAL_HEIGHT };

        this.theme = {
            groundTop: '#4a3424',
            groundMid: '#33261a',
            groundDeep: '#1c130d',
            groundHighlight: 'rgba(255, 140, 60, 0.4)',
            platformTop: '#6a4a2a',
            platformMid: '#4a3520',
            platformDeep: '#2c1d10',
        };

        // Staggered one-way platforms
        this.platforms = [
            { x: 100, y: 540, w: 180, h: 20 },
            { x: 320, y: 500, w: 150, h: 20 },
            { x: 520, y: 540, w: 180, h: 20 },
            { x: 740, y: 500, w: 150, h: 20 },
            { x: 940, y: 540, w: 180, h: 20 },
            { x: 240, y: 420, w: 200, h: 20 },
            { x: 620, y: 420, w: 220, h: 20 },
            { x: 900, y: 400, w: 180, h: 20 },
            { x: 430, y: 330, w: 200, h: 20 },
            { x: 760, y: 320, w: 180, h: 20 },
            { x: 180, y: 300, w: 160, h: 20 },
            { x: 560, y: 250, w: 200, h: 20 },
        ];

        this.walls = [
            { x: 0, y: 0, w: 36, h: VIRTUAL_HEIGHT },
            { x: VIRTUAL_WIDTH - 36, y: 0, w: 36, h: VIRTUAL_HEIGHT },
        ];

        // Moving lifts
        this.lifts = [
            new MovingLift({ x: 280, y: 560, w: 120, h: 20, range: 40, speed: 0.9, phase: 0 }),
            new MovingLift({ x: 660, y: 560, w: 120, h: 20, range: 40, speed: 0.9, phase: Math.PI }),
            new MovingLift({ x: 1000, y: 560, w: 120, h: 20, range: 40, speed: 0.9, phase: Math.PI / 2 }),
        ];

        // Paper bridges (fragile, break under weight)
        this.bridges = [
            { x: 420, y: 470, w: 100, h: 16, hp: 2, maxHp: 2, broken: false, respawnTimer: 0 },
            { x: 820, y: 470, w: 100, h: 16, hp: 2, maxHp: 2, broken: false, respawnTimer: 0 },
            { x: 360, y: 360, w: 90, h: 16, hp: 2, maxHp: 2, broken: false, respawnTimer: 0 },
            { x: 700, y: 360, w: 90, h: 16, hp: 2, maxHp: 2, broken: false, respawnTimer: 0 },
        ];

        // Ink pools along the floor
        this.pools = [
            { x: 220, y: 616, w: 180, h: 40, phase: 0 },
            { x: 520, y: 616, w: 200, h: 40, phase: 2 },
            { x: 860, y: 616, w: 220, h: 40, phase: 4 },
        ];

        this.props = new FactoryProps();
    }

    update(dt) {
        this.props.update(dt);
        for (const lift of this.lifts) lift.update(dt);

        for (const b of this.bridges) {
            if (b.broken) {
                b.respawnTimer -= dt;
                if (b.respawnTimer <= 0) {
                    b.broken = false;
                    b.hp = b.maxHp;
                    b.respawnTimer = 0;
                }
            }
        }
    }

    applyLiftMotion(player) {
        for (const lift of this.lifts) {
            const onLift =
                player.x + player.width / 2 > lift.x &&
                player.x - player.width / 2 < lift.x + lift.w &&
                player.onGround &&
                Math.abs(player.y - lift.y) < 8;
            if (onLift) {
                player.y += lift.dy;
            }
        }
    }

    damageBridges(player, dt) {
        for (const b of this.bridges) {
            if (b.broken) continue;
            const onBridge =
                player.onGround &&
                player.x + player.width / 2 > b.x &&
                player.x - player.width / 2 < b.x + b.w &&
                Math.abs(player.y - b.y) < 6;
            if (onBridge) {
                b.hp -= dt * 1.4;
                if (b.hp <= 0) {
                    b.hp = 0;
                    b.broken = true;
                    b.respawnTimer = HAZARD.bridgeRespawn;
                    player.onGround = false;
                }
            }
        }
    }

    /** All platforms including intact bridges. */
    getPlatforms() {
        const extra = [];
        for (const b of this.bridges) {
            if (!b.broken) extra.push({ x: b.x, y: b.y, w: b.w, h: b.h });
        }
        return this.platforms.concat(extra);
    }

    render(ctx, time) {
        const th = this.theme;
        ctx.save();

        // Factory scenery behind everything
        this.props.render(ctx);

        // Ground
        const g = ctx.createLinearGradient(0, this.groundY, 0, VIRTUAL_HEIGHT);
        g.addColorStop(0, th.groundTop);
        g.addColorStop(0.16, th.groundMid);
        g.addColorStop(1, th.groundDeep);
        ctx.fillStyle = g;
        ctx.fillRect(0, this.groundY, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - this.groundY);
        ctx.fillStyle = th.groundHighlight;
        ctx.fillRect(0, this.groundY, VIRTUAL_WIDTH, 3);

        // Plank lines
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = 2;
        for (let x = 40; x < VIRTUAL_WIDTH; x += 80) {
            ctx.beginPath();
            ctx.moveTo(x, this.groundY + 6);
            ctx.lineTo(x - 8, VIRTUAL_HEIGHT);
            ctx.stroke();
        }

        // Platforms
        for (const p of this.platforms) this._renderPlatform(ctx, p);

        // Moving lifts
        for (const lift of this.lifts) lift.render(ctx);

        // Paper bridges
        for (const b of this.bridges) drawPaperBridge(ctx, b, time);

        // Side walls
        for (const w of this.walls) {
            const isLeft = w.x < 10;
            const wg = ctx.createLinearGradient(w.x, 0, w.x + w.w, 0);
            if (isLeft) {
                wg.addColorStop(0, th.groundDeep);
                wg.addColorStop(1, th.groundTop);
            } else {
                wg.addColorStop(0, th.groundTop);
                wg.addColorStop(1, th.groundDeep);
            }
            ctx.fillStyle = wg;
            ctx.fillRect(w.x, w.y, w.w, w.h);
            ctx.fillStyle = th.groundHighlight;
            if (isLeft) ctx.fillRect(w.x + w.w - 3, 0, 3, w.h);
            else ctx.fillRect(w.x, 0, 3, w.h);
        }

        ctx.restore();
    }

    _renderPlatform(ctx, p) {
        const th = this.theme;
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.roundRect(p.x + 4, p.y + 6, p.w, p.h, 6);
        ctx.fill();

        const pg = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
        pg.addColorStop(0, th.platformTop);
        pg.addColorStop(0.5, th.platformMid);
        pg.addColorStop(1, th.platformDeep);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 6);
        ctx.fill();

        ctx.fillStyle = th.groundHighlight;
        ctx.fillRect(p.x + 6, p.y, p.w - 12, 3);

        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.roundRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2, 5);
        ctx.stroke();
        ctx.restore();
    }
}