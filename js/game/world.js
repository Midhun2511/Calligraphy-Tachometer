import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { Level2World } from './level2World.js';

const LEVEL_LAYOUTS = {
    1: {
        groundY: 612,
        spawnX: 360,
        theme: {
            groundTop: '#3a2c22',
            groundMid: '#2a2018',
            groundDeep: '#15100c',
            groundHighlight: 'rgba(217, 164, 65, 0.35)',
            platformTop: '#5a4630',
            platformMid: '#3f3222',
            platformDeep: '#2a2018',
        },
        platforms: [
            { x: 170, y: 486, w: 210, h: 22 },
            { x: 900, y: 486, w: 210, h: 22 },
            { x: 535, y: 396, w: 210, h: 22 },
            { x: 340, y: 316, w: 170, h: 22 },
            { x: 770, y: 316, w: 170, h: 22 },
            { x: 590, y: 236, w: 100, h: 22 },
        ],
    },
    3: {
        groundY: 620,
        spawnX: 640,
        theme: {
            groundTop: '#2a2030',
            groundMid: '#1e1626',
            groundDeep: '#100b16',
            groundHighlight: 'rgba(214, 59, 47, 0.42)',
            platformTop: '#3a2a44',
            platformMid: '#271b30',
            platformDeep: '#150e1c',
        },
        platforms: [
            { x: 200, y: 520, w: 200, h: 22 },
            { x: 880, y: 520, w: 200, h: 22 },
            { x: 520, y: 440, w: 240, h: 22 },
            { x: 340, y: 340, w: 180, h: 22 },
            { x: 760, y: 340, w: 180, h: 22 },
            { x: 580, y: 240, w: 120, h: 22 },
            { x: 590, y: 150, w: 100, h: 22 },
        ],
    },
};

const DEFAULT_LAYOUT = LEVEL_LAYOUTS[1];

export class PlaygroundWorld {
    constructor(levelId = 1) {
        this.levelId = levelId;
        this._delegate = null;
        this.platforms = [];
        this.applyLevel(levelId);
    }

    applyLevel(levelId) {
        this.levelId = levelId;

        if (levelId === 2) {
            this._delegate = new Level2World();
            this._syncDelegateFields();
            return;
        }

        this._delegate = null;
        const layout = LEVEL_LAYOUTS[levelId] || DEFAULT_LAYOUT;
        this.groundY = layout.groundY;
        this.spawnX = layout.spawnX;
        this.theme = layout.theme;
        this.bounds = { width: VIRTUAL_WIDTH, height: VIRTUAL_HEIGHT };
        this.platforms = layout.platforms.map((p) => ({ ...p }));
        this.walls = [
            { x: 0, y: 0, w: 36, h: VIRTUAL_HEIGHT },
            { x: VIRTUAL_WIDTH - 36, y: 0, w: 36, h: VIRTUAL_HEIGHT },
        ];
    }

    _syncDelegateFields() {
        const d = this._delegate;
        if (!d) return;
        this.groundY = d.groundY;
        this.spawnX = d.spawnX;
        this.theme = d.theme;
        this.bounds = d.bounds;
        this.walls = d.walls;

        // Define `platforms` as a live getter so bridges break/respawn correctly.
        Object.defineProperty(this, 'platforms', {
            configurable: true,
            get: () => d.getPlatforms(),
        });
    }

    update(dt) {
        if (this._delegate) this._delegate.update(dt);
    }

    applyLiftMotion(player) {
        if (this._delegate && this._delegate.applyLiftMotion) {
            this._delegate.applyLiftMotion(player);
        }
    }

    damageBridges(player, dt) {
        if (this._delegate && this._delegate.damageBridges) {
            this._delegate.damageBridges(player, dt);
        }
    }

    get level2() {
        return this._delegate;
    }

    render(ctx, time = 0) {
        if (this._delegate) {
            this._delegate.render(ctx, time);
            return;
        }

        const th = this.theme;
        ctx.save();

        const g = ctx.createLinearGradient(0, this.groundY, 0, VIRTUAL_HEIGHT);
        g.addColorStop(0, th.groundTop);
        g.addColorStop(0.16, th.groundMid);
        g.addColorStop(1, th.groundDeep);
        ctx.fillStyle = g;
        ctx.fillRect(0, this.groundY, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - this.groundY);
        ctx.fillStyle = th.groundHighlight;
        ctx.fillRect(0, this.groundY, VIRTUAL_WIDTH, 3);

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = 2;
        for (let x = 40; x < VIRTUAL_WIDTH; x += 80) {
            ctx.beginPath();
            ctx.moveTo(x, this.groundY + 6);
            ctx.lineTo(x - 8, VIRTUAL_HEIGHT);
            ctx.stroke();
        }

        for (const p of this.platforms) this._renderPlatform(ctx, p, th);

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

    _renderPlatform(ctx, p, th) {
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