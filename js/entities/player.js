import { PLAYER_PHYSICS } from '../config.js';
import { drawAkiroAnimated } from './akiro.js';
import { resolveHorizontal, resolveVertical } from '../game/collision.js';

const LAND_DURATION = 0.18;

export class Player {
    constructor(x, y) {
        this.width = PLAYER_PHYSICS.width;
        this.height = PLAYER_PHYSICS.height;
        this.scale = 0.76;
        this.reset(x, y);
    }

    /** Collision box: y is the feet position; box extends upward. */
    get aabb() {
        return {
            x: this.x - this.width / 2,
            y: this.y - this.height,
            w: this.width,
            h: this.height,
        };
    }

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.facing = 1;
        this.onGround = true; // spawn assumption; collision corrects on frame 1
        this.coyote = PLAYER_PHYSICS.coyoteTime;
        this.jumpBuffer = 0;
        this.state = 'idle';
        this.animTime = 0;
        this.landTimer = 0;
        this.waveTimer = 0;
        this.lookX = 0;
        this.lookY = 0;
    }

    update(dt, input, world, mouse) {
        const P = PLAYER_PHYSICS;
        const keys = input.keys;

        // ---------- Read input ----------
        const left = keys.has('ArrowLeft') || keys.has('KeyA');
        const right = keys.has('ArrowRight') || keys.has('KeyD');
        const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
        const jumpHeld =
            keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW');
        const jumpPressed =
            input.wasKeyJustPressed('Space') ||
            input.wasKeyJustPressed('ArrowUp') ||
            input.wasKeyJustPressed('KeyW');

        // Jump buffer (early press tolerance)
        if (jumpPressed) this.jumpBuffer = P.jumpBufferTime;
        else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

        // ---------- Horizontal movement ----------
        const dir = (right ? 1 : 0) - (left ? 1 : 0);
        const maxSpeed = run ? P.runSpeed : P.walkSpeed;
        const accel = this.onGround ? P.accel : P.airAccel;

        if (dir !== 0) {
            this.facing = dir;
            const target = dir * maxSpeed;
            const delta = target - this.vx;
            const maxDelta = accel * dt;
            if (Math.abs(delta) <= maxDelta) this.vx = target;
            else this.vx += Math.sign(delta) * maxDelta;
        } else {
            // Friction / deceleration (much weaker in the air)
            const decel = (this.onGround ? P.decel : P.decel * 0.25) * dt;
            if (Math.abs(this.vx) <= decel) this.vx = 0;
            else this.vx -= Math.sign(this.vx) * decel;
        }

        // ---------- Jump ----------
        if (this.jumpBuffer > 0 && (this.onGround || this.coyote > 0)) {
            this.vy = P.jumpVelocity;
            this.onGround = false;
            this.coyote = 0;
            this.jumpBuffer = 0;
        }
        // Variable jump height: releasing early cuts upward velocity
        if (!jumpHeld && this.vy < P.jumpVelocity * 0.45) {
            this.vy = P.jumpVelocity * 0.45;
        }

        // ---------- Gravity ----------
        this.vy += P.gravity * dt;
        if (this.vy > P.maxFallSpeed) this.vy = P.maxFallSpeed;

        // ---------- Collision & movement ----------
        const wasOnGround = this.onGround;
        resolveHorizontal(this, world, this.vx * dt);
        resolveVertical(this, world, this.vy * dt);

        // Coyote timer (grace period after walking off a ledge)
        if (this.onGround) this.coyote = P.coyoteTime;
        else this.coyote = Math.max(0, this.coyote - dt);

        // Landing squash trigger
        if (!wasOnGround && this.onGround) this.landTimer = LAND_DURATION;
        if (this.landTimer > 0) this.landTimer = Math.max(0, this.landTimer - dt);

        // ---------- Mouse look ----------
        let lx = 0;
        let ly = 0;
        if (mouse) {
            const headY = this.y - this.height * 0.62;
            const dx = mouse.x - this.x;
            const dy = mouse.y - headY;
            const dist = Math.hypot(dx, dy) || 1;
            const influence = Math.min(1, dist / 110); // fade out when far away
            lx = (dx / dist) * influence;
            ly = (dy / dist) * influence;
        }
        this.lookX += (lx - this.lookX) * Math.min(1, dt * 10);
        this.lookY += (ly - this.lookY) * Math.min(1, dt * 10);

        // ---------- Mouse click → wave + face cursor ----------
        if (input.pointer.justPressed) {
            const dx = input.pointer.x - this.x;
            if (Math.abs(dx) > 24) this.facing = dx > 0 ? 1 : -1;
            this.waveTimer = 0.9;
        }
        if (this.waveTimer > 0) this.waveTimer = Math.max(0, this.waveTimer - dt);

        // ---------- State machine ----------
        const speed = Math.abs(this.vx);
        if (!this.onGround) {
            this.state = this.vy < 0 ? 'jump' : 'fall';
        } else if (speed < 8) {
            this.state = 'idle';
        } else if (speed > P.walkSpeed * 1.15) {
            this.state = 'run';
        } else {
            this.state = 'walk';
        }

        this.animTime += dt;
    }

    render(ctx) {
        drawAkiroAnimated(ctx, this.x, this.y, this.scale, {
            time: this.animTime,
            facing: this.facing,
            state: this.state,
            lookX: this.lookX,
            lookY: this.lookY,
            waveTimer: this.waveTimer,
            landSquash: Math.max(0, this.landTimer / LAND_DURATION),
            highlighted: false,
        });
    }
}