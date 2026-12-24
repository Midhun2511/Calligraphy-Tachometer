import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { SteampunkEnvironment } from '../environment/steampunkBg.js';
import { ParticleSystem } from '../effects/particles.js';
import { MagicInkEffects } from '../effects/magicInk.js';
import { Player } from '../entities/player.js';
import { PlaygroundWorld } from '../game/world.js';

export class PlaygroundScreen {
    constructor(onBack) {
        this.onBack = onBack || null;
        this.env = new SteampunkEnvironment();
        this.particles = new ParticleSystem();
        this.magicInk = new MagicInkEffects();
        this.world = new PlaygroundWorld();
        this.player = new Player(360, this.world.groundY);

        this.mouseWorld = { x: 640, y: 360 };
        this.time = 0;
        this.trail = [];
        this.paused = false;
        this.showHelp = true;
        this._wasOnGround = true;

        // Pause menu buttons
        const cx = VIRTUAL_WIDTH / 2;
        this.pauseResumeBtn = { x: cx - 130, y: 442, w: 120, h: 44 };
        this.pauseResetBtn = { x: cx + 10, y: 442, w: 120, h: 44 };
        this.pauseMenuBtn = { x: cx - 60, y: 500, w: 120, h: 44 };
    }

    enter() {
        this.player.reset(360, this.world.groundY);
        this.time = 0;
        this.trail = [];
        this.paused = false;
        this.showHelp = true;
        this._wasOnGround = true;
    }

    _inside(p, r) {
        return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    }

    update(dt, input) {
        this.time += dt;
        const p = input.pointer;
        this.mouseWorld.x = p.x;
        this.mouseWorld.y = p.y;

        // Global keys
        if (input.wasKeyJustPressed('KeyR')) {
            this.player.reset(360, this.world.groundY);
            this._wasOnGround = true;
        }
        if (input.wasKeyJustPressed('KeyH')) this.showHelp = !this.showHelp;
        if (input.wasKeyJustPressed('Escape')) this.paused = !this.paused;

        // Pause menu
        if (this.paused) {
            if (p.justPressed) {
                if (this._inside(p, this.pauseResumeBtn)) this.paused = false;
                else if (this._inside(p, this.pauseResetBtn)) {
                    this.player.reset(360, this.world.groundY);
                    this._wasOnGround = true;
                    this.paused = false;
                } else if (this._inside(p, this.pauseMenuBtn)) {
                    this.paused = false;
                    if (this.onBack) this.onBack();
                }
            }
            return;
        }

        // Player
        this.player.update(dt, input, this.world, this.mouseWorld);

        // Landing dust burst
        if (!this._wasOnGround && this.player.onGround) {
            this.particles.emitInkBurst(this.player.x, this.player.y, 10, PALETTE.goldLight);
        }
        this._wasOnGround = this.player.onGround;

        // Cursor ink trail
        if (p.speed > 1.5) {
            this.trail.push({ x: p.x, y: p.y, life: 1 });
            if (this.trail.length > 30) this.trail.shift();
        }
        for (let i = this.trail.length - 1; i >= 0; i--) {
            this.trail[i].life -= dt * 2.6;
            if (this.trail[i].life <= 0) this.trail.splice(i, 1);
        }

        // Click burst
        if (p.justPressed) {
            this.magicInk.triggerBurst(p.x, p.y, PALETTE.goldLight);
            this.particles.emitInkBurst(p.x, p.y, 10, PALETTE.vermilion);
        }

        // Ambient effects
        this.env.update(dt, 0.25);
        this.magicInk.update(dt);
        this.particles.update(dt, 0.2);
    }

    render(ctx) {
        this.env.render(ctx, 'dark');
        this.world.render(ctx);

        // Rune ring behind the stage
        this.magicInk.renderRuneCircle(ctx, VIRTUAL_WIDTH * 0.5, 420, 240, PALETTE.goldLight, 0.1);

        this._renderShadow(ctx);
        this._renderTrail(ctx);

        this.player.render(ctx);

        this.magicInk.renderWisps(ctx);
        this.magicInk.renderBursts(ctx);
        this.particles.renderPetals(ctx);
        this.particles.renderSparks(ctx);

        this._renderHUD(ctx);
        if (this.paused) this._renderPaused(ctx);
    }

    /** Find the highest surface directly beneath the player (for the shadow). */
    _surfaceBelow() {
        const pl = this.player;
        let surfaceY = this.world.groundY;
        for (const plat of this.world.platforms) {
            if (
                pl.x + pl.width / 2 > plat.x &&
                pl.x - pl.width / 2 < plat.x + plat.w &&
                plat.y >= pl.y - 1 &&
                plat.y < surfaceY
            ) {
                surfaceY = plat.y;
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

        // Title pill
        ctx.fillStyle = 'rgba(16, 13, 21, 0.85)';
        ctx.beginPath();
        ctx.roundRect(64, 56, 400, 52, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = PALETTE.goldLight;
        ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('AKIRO — PLAYGROUND', 84, 83);

        // Help panel
        if (this.showHelp) {
            ctx.fillStyle = 'rgba(16, 13, 21, 0.82)';
            ctx.beginPath();
            ctx.roundRect(64, 120, 400, 128, 8);
            ctx.fill();
            ctx.fillStyle = 'rgba(246, 239, 226, 0.9)';
            ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
            const lines = [
                'A / D or ← / →  —  Move',
                'Shift  —  Run',
                'Space / W / ↑  —  Jump (hold for height)',
                'Click  —  Wave & face cursor',
                'Mouse  —  Akiro looks at cursor',
                'R reset  ·  Esc pause  ·  H help',
            ];
            lines.forEach((l, i) => ctx.fillText(l, 84, 144 + i * 18));
        }

        // Debug readout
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
}