import { VIRTUAL_WIDTH, HAZARD, PALETTE } from '../config.js';
import * as art from '../entities/inkPoolArt.js';

/* =========================================================================
 * Moving ink blot — patrols a horizontal segment and kills on contact.
 * ========================================================================= */
export class InkBlot {
    constructor({ x0, x1, y, speed = 110, dir = 1, r = HAZARD.blotRadius } = {}) {
        this.x0 = x0;
        this.x1 = x1;
        this.y = y;
        this.x = x0 + Math.random() * (x1 - x0);
        this.speed = speed;
        this.dir = dir;
        this.r = r;
        this.phase = Math.random() * Math.PI * 2;
        this.alive = true;
    }

    update(dt) {
        if (!this.alive) return;
        this.x += this.dir * this.speed * dt;
        if (this.x >= this.x1) {
            this.x = this.x1;
            this.dir = -1;
        } else if (this.x <= this.x0) {
            this.x = this.x0;
            this.dir = 1;
        }
    }

    hitsPlayer(player) {
        if (!this.alive) return false;
        const px = player.x;
        const py = player.y - player.height * 0.5;
        const dx = px - this.x;
        const dy = py - this.y;
        return Math.hypot(dx, dy) < this.r + 26;
    }

    render(ctx, time) {
        if (!this.alive) return;
        art.drawInkBlot(ctx, this, time);
    }
}

/* =========================================================================
 * Drip emitter — periodically drops ink from a ceiling fixture.
 * ========================================================================= */
export class DripEmitter {
    constructor({ x, y, interval = HAZARD.dripInterval, floorY = 600 } = {}) {
        this.x = x;
        this.y = y;
        this.interval = interval;
        this.floorY = floorY;
        this.timer = Math.random() * interval;
        this.drips = [];
    }

    update(dt) {
        this.timer -= dt;
        if (this.timer <= 0) {
            this.timer = this.interval;
            this.drips.push({
                x: this.x,
                y: this.y,
                vy: 60,
                r: HAZARD.dripRadius,
                alive: true,
            });
        }
        for (let i = this.drips.length - 1; i >= 0; i--) {
            const d = this.drips[i];
            d.vy = Math.min(HAZARD.dripFallSpeed, d.vy + 1400 * dt);
            d.y += d.vy * dt;
            if (d.y >= this.floorY) {
                this.drips.splice(i, 1);
            }
        }
    }

    hitsPlayer(player) {
        const px = player.x;
        const py = player.y - player.height * 0.5;
        for (const d of this.drips) {
            const dx = px - d.x;
            const dy = py - d.y;
            if (Math.hypot(dx, dy) < d.r + 26) return true;
        }
        return false;
    }

    render(ctx, time) {
        // Fixture
        ctx.save();
        ctx.fillStyle = '#1b1624';
        ctx.beginPath();
        ctx.roundRect(this.x - 16, this.y - 22, 32, 26, 6);
        ctx.fill();
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(this.x - 16, this.y - 22, 32, 26, 6);
        ctx.stroke();
        ctx.fillStyle = '#07060a';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + 2, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (const d of this.drips) {
            art.drawInkDrip(ctx, d, time);
        }
    }
}

/* =========================================================================
 * Ink pool — a wide, deadly floor.
 * ========================================================================= */
export class InkPool {
    constructor({ x, y, w, h = 40, phase = 0 } = {}) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.phase = phase;
    }

    contains(player) {
        const feetX = player.x;
        const feetY = player.y;
        return (
            feetX > this.x &&
            feetX < this.x + this.w &&
            feetY > this.y + 4
        );
    }

    render(ctx, time) {
        art.drawInkPool(ctx, this, time);
    }
}

/* =========================================================================
 * HazardField — owns all blots, drips, pools, and splashes for a level.
 * ========================================================================= */
export class HazardField {
    constructor() {
        this.blots = [];
        this.emitters = [];
        this.pools = [];
        this.splashes = [];
    }

    addBlot(blot) { this.blots.push(blot); return this; }
    addEmitter(em) { this.emitters.push(em); return this; }
    addPool(pool) { this.pools.push(pool); return this; }

    spawnSplash(x, y) {
        this.splashes.push({ x, y, life: 0.45, maxLife: 0.45, r: 24 });
    }

    update(dt) {
        for (const b of this.blots) b.update(dt);
        for (const e of this.emitters) e.update(dt);
        for (let i = this.splashes.length - 1; i >= 0; i--) {
            const s = this.splashes[i];
            s.life -= dt;
            if (s.life <= 0) this.splashes.splice(i, 1);
        }
    }

    checkPlayer(player, invuln) {
        const result = { hits: 0, pool: false, bounce: false };

        if (invuln > 0) return result;

        // Pools — continuous damage on entry; bounce the player upward.
        for (const pool of this.pools) {
            if (pool.contains(player)) {
                result.pool = true;
                result.hits += 1;
                result.bounce = true;
                this.spawnSplash(player.x, pool.y + 4);
                break;
            }
        }

        // Blots — kill on touch
        for (const blot of this.blots) {
            if (blot.hitsPlayer(player)) {
                result.hits += 1;
                result.blot = blot;
                this.spawnSplash(blot.x, blot.y);
                break;
            }
        }

        // Drips — kill on touch
        for (const em of this.emitters) {
            if (em.hitsPlayer(player)) {
                result.hits += 1;
                this.spawnSplash(player.x, player.y - player.height * 0.6);
                break;
            }
        }

        return result;
    }

    render(ctx, time) {
        for (const pool of this.pools) pool.render(ctx, time);
        for (const em of this.emitters) em.render(ctx, time);
        for (const blot of this.blots) blot.render(ctx, time);
        for (const s of this.splashes) art.drawInkSplash(ctx, s);
    }
}