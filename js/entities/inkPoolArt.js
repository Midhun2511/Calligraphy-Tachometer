import { PALETTE } from '../config.js';

/* =========================================================================
 * Ink pool rendering.
 * ========================================================================= */

export function drawInkPool(ctx, pool, time) {
    const { x, y, w, h, phase = 0 } = pool;
    const t = time * 1.6 + phase;

    ctx.save();

    // Body
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, '#161018');
    grad.addColorStop(0.35, '#0b0710');
    grad.addColorStop(1, '#040308');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Animated surface
    const surfaceAmp = 6;
    const surfaceFreq = 0.018;
    const steps = Math.max(8, Math.ceil(w / 12));

    ctx.beginPath();
    ctx.moveTo(x, y + 4);
    for (let i = 0; i <= steps; i++) {
        const px = x + (i / steps) * w;
        const wave =
            Math.sin(px * surfaceFreq + t) * surfaceAmp +
            Math.sin(px * surfaceFreq * 2.3 + t * 1.3) * surfaceAmp * 0.45;
        ctx.lineTo(px, y + 4 + wave);
    }
    ctx.lineTo(x + w, y + 14);
    ctx.lineTo(x, y + 14);
    ctx.closePath();
    ctx.fillStyle = '#0a0610';
    ctx.fill();

    // Surface highlight rim
    ctx.strokeStyle = 'rgba(143, 240, 252, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 4);
    for (let i = 0; i <= steps; i++) {
        const px = x + (i / steps) * w;
        const wave =
            Math.sin(px * surfaceFreq + t) * surfaceAmp +
            Math.sin(px * surfaceFreq * 2.3 + t * 1.3) * surfaceAmp * 0.45;
        ctx.lineTo(px, y + 4 + wave);
    }
    ctx.stroke();

    // Bubbles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let i = 0; i < 6; i++) {
        const seed = (pool.phase || 0) * 13 + i * 7.1;
        const bx = x + 16 + ((seed * 53) % Math.max(1, w - 32));
        const life = (time * 0.6 + i * 0.37) % 1;
        const by = y + h - life * (h - 10);
        const r = 2 + (1 - life) * 4;
        ctx.globalAlpha = (1 - life) * 0.4;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Meniscus rim
    ctx.strokeStyle = 'rgba(214, 59, 47, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 1);
    ctx.lineTo(x + w, y + 1);
    ctx.stroke();

    ctx.restore();
}

/* =========================================================================
 * Moving ink blot
 * ========================================================================= */
export function drawInkBlot(ctx, blot, time) {
    const { x, y, r = 34 } = blot;
    const wobble = 1 + Math.sin(time * 5 + (blot.phase || 0)) * 0.06;

    ctx.save();
    ctx.translate(x, y);

    // Outer glow
    const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.9);
    glow.addColorStop(0, 'rgba(7, 6, 10, 0.55)');
    glow.addColorStop(1, 'rgba(7, 6, 10, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Blob body
    ctx.fillStyle = '#07060a';
    ctx.beginPath();
    const lobes = 7;
    for (let i = 0; i < lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const rr = r * (0.86 + Math.sin(a * 2 + time * 4 + (blot.phase || 0)) * 0.14) * wobble;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Wet sheen
    ctx.fillStyle = 'rgba(143, 240, 252, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.3, r * 0.22, r * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Drip tail
    ctx.fillStyle = '#07060a';
    ctx.beginPath();
    ctx.ellipse(r * 0.15, r * 0.85 + Math.sin(time * 6 + (blot.phase || 0)) * 4, r * 0.24, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

/* =========================================================================
 * Falling ink drip
 * ========================================================================= */
export function drawInkDrip(ctx, drip, time) {
    const { x, y, r = 14 } = drip;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#07060a';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.3);
    ctx.quadraticCurveTo(r * 0.9, 0, 0, r);
    ctx.quadraticCurveTo(-r * 0.9, 0, 0, -r * 1.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(143, 240, 252, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.2, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

/* =========================================================================
 * Splash burst
 * ========================================================================= */
export function drawInkSplash(ctx, splash) {
    const t = 1 - splash.life / splash.maxLife;
    ctx.save();
    ctx.translate(splash.x, splash.y);
    ctx.globalAlpha = t * 0.9;
    ctx.strokeStyle = '#07060a';
    ctx.lineWidth = 4 * t;
    ctx.beginPath();
    ctx.arc(0, 0, splash.r * (1 - t) + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = t * 0.5;
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 4 + t * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

/* =========================================================================
 * Paper bridge (fragile parchment pathway)
 * ========================================================================= */
export function drawPaperBridge(ctx, bridge, time) {
    const { x, y, w, h, hp, maxHp, broken, respawnTimer } = bridge;
    const crumble = 1 - hp / maxHp;

    ctx.save();

    if (broken) {
        // Dashed respawn ghost
        const fade = Math.max(0, 1 - respawnTimer);
        ctx.globalAlpha = 0.2 + fade * 0.3;
        ctx.strokeStyle = 'rgba(243, 212, 133, 0.4)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        return;
    }

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 6, w, h, 6);
    ctx.fill();

    // Paper body
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, '#f5ecd6');
    grad.addColorStop(0.5, '#e5d8c0');
    grad.addColorStop(1, '#c8b590');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();

    // Fibers
    ctx.strokeStyle = 'rgba(110, 82, 48, 0.35)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 5; i++) {
        const ly = y + (h * i) / 5;
        ctx.beginPath();
        ctx.moveTo(x + 6, ly);
        ctx.lineTo(x + w - 6, ly + Math.sin(time * 2 + i) * 1.5);
        ctx.stroke();
    }

    // Gold binding strips
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x, y, 8, h);
    ctx.fillRect(x + w - 8, y, 8, h);

    // Cracks
    if (crumble > 0.25) {
        ctx.strokeStyle = `rgba(20, 14, 8, ${0.35 + crumble * 0.5})`;
        ctx.lineWidth = 2;
        const cracks = Math.floor(crumble * 5);
        for (let i = 0; i < cracks; i++) {
            const cx = x + ((i + 0.5) / cracks) * w;
            ctx.beginPath();
            ctx.moveTo(cx, y + 2);
            ctx.lineTo(cx + 6, y + h * 0.5);
            ctx.lineTo(cx - 4, y + h - 2);
            ctx.stroke();
        }
    }

    // Red warning outline when about to break
    if (crumble > 0.6) {
        ctx.strokeStyle = `rgba(214, 59, 47, ${0.4 + 0.5 * Math.sin(time * 10)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 6);
        ctx.stroke();
    }

    ctx.restore();
}