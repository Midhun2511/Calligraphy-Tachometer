import { PALETTE } from '../config.js';

/**
 * Feet-anchored animated Akiro.
 *
 * Local design space: (0,0) = feet, y negative = up.
 * Total visual height ≈ 178 units; with scale 0.76 ≈ 135px,
 * matching the 120px physics box (hair overflows slightly, which is fine).
 *
 * anim = {
 *   time, facing, state,   // state: idle | walk | run | jump | fall
 *   lookX, lookY,          // -1..1 look direction (world space)
 *   waveTimer,             // >0 while waving after a click
 *   landSquash,            // 0..1, 1 = max land squash
 *   highlighted,           // aura
 * }
 */
export function drawAkiroAnimated(ctx, feetX, feetY, scale, anim = {}) {
    const {
        time = 0,
        facing = 1,
        state = 'idle',
        lookX = 0,
        lookY = 0,
        waveTimer = 0,
        landSquash = 0,
        highlighted = false,
    } = anim;

    const isMoving = state === 'walk' || state === 'run';
    const cycle = time * (state === 'run' ? 15 : 10);
    const bob = isMoving ? Math.abs(Math.sin(cycle)) * (state === 'run' ? 5 : 3) : 0;
    const breathe = state === 'idle' ? Math.sin(time * 2.2) * 2 : 0;
    const squash = 1 - landSquash * 0.16;
    const stretch = state === 'jump' ? 1.05 : state === 'fall' ? 0.97 : 1;

    // Blink
    const blinkPhase = (time * 0.55) % 1;
    const blink = blinkPhase > 0.965 ? 0.12 : 1;

    // Leg swing (radians around the hip)
    let swingL = 0;
    let swingR = 0;
    if (state === 'walk') {
        swingL = Math.sin(cycle) * 0.5;
        swingR = Math.sin(cycle + Math.PI) * 0.5;
    } else if (state === 'run') {
        swingL = Math.sin(cycle) * 0.9;
        swingR = Math.sin(cycle + Math.PI) * 0.9;
    } else if (state === 'jump') {
        swingL = 0.35;
        swingR = 0.15;
    } else if (state === 'fall') {
        swingL = -0.2;
        swingR = 0.25;
    }

    const armSwing = isMoving ? Math.sin(cycle + Math.PI) * (state === 'run' ? 0.55 : 0.3) : 0;
    const waveSwing = waveTimer > 0 ? Math.sin(waveTimer * 22) * 0.4 : 0;

    // Forward lean (applied as a local offset — avoids transform-order headaches)
    const leanX = isMoving ? (state === 'run' ? 10 : 4) : 0;

    // Look direction in facing-local space (so eyes track the cursor correctly
    // even when Akiro is flipped).
    const localLookX = lookX * facing;
    const localLookY = lookY;

    ctx.save();
    ctx.translate(feetX, feetY - bob);
    ctx.scale(facing * scale * stretch, scale * squash);

    // ---------- Aura ----------
    if (highlighted) {
        const aura = ctx.createRadialGradient(0, -90, 20, 0, -90, 150);
        aura.addColorStop(0, 'rgba(255, 99, 82, 0.4)');
        aura.addColorStop(1, 'rgba(255, 99, 82, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -90, 150, 0, Math.PI * 2);
        ctx.fill();
    }

    // ---------- Free arm (back) ----------
    ctx.save();
    ctx.translate(-28 + leanX * 0.3, -96);
    ctx.rotate(0.25 + armSwing);
    ctx.fillStyle = '#232538';
    ctx.beginPath();
    ctx.roundRect(-6, 0, 12, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#f4d3b8';
    ctx.beginPath();
    ctx.arc(0, 42, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ---------- Scarf (flows behind) ----------
    const scarfSway = Math.sin(time * 3.4) * 8;
    const scarfLen = 68 + (isMoving ? 34 : 0);
    ctx.save();
    ctx.translate(-30, -98 + breathe * 0.5);
    ctx.fillStyle = PALETTE.vermilion;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(-scarfLen * 0.5, -4 + scarfSway * 0.4, -scarfLen, 14 + scarfSway);
    ctx.lineTo(-scarfLen * 0.9, 36 + scarfSway * 1.2);
    ctx.quadraticCurveTo(-scarfLen * 0.4, 10 + scarfSway * 0.5, 4, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.quadraticCurveTo(-scarfLen * 0.5, 8 + scarfSway * 0.4, -scarfLen * 0.88, 24 + scarfSway);
    ctx.lineTo(-scarfLen * 0.9, 36 + scarfSway * 1.2);
    ctx.quadraticCurveTo(-scarfLen * 0.4, 12 + scarfSway * 0.5, 4, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ---------- Legs (peeking below the robe hem) ----------
    const hipY = -38;
    const legLen = 38;
    const drawLeg = (hipX, swing, legColor, footColor) => {
        ctx.save();
        ctx.translate(hipX, hipY);
        ctx.rotate(swing);
        ctx.fillStyle = legColor;
        ctx.beginPath();
        ctx.roundRect(-7, 0, 14, legLen, 6);
        ctx.fill();
        ctx.fillStyle = footColor;
        ctx.beginPath();
        ctx.roundRect(-8, legLen - 3, 22, 10, 5);
        ctx.fill();
        ctx.restore();
    };
    drawLeg(-9, swingL, '#1b1d2b', '#3b2c20');
    drawLeg(9, swingR, '#232538', '#4a3828');

    // ---------- Robe ----------
    ctx.save();
    ctx.translate(leanX * 0.4, 0);
    const hemSway = isMoving ? Math.sin(cycle) * 3 : 0;
    ctx.fillStyle = '#1b1d2b';
    ctx.beginPath();
    ctx.moveTo(-40 + hemSway, -30);
    ctx.lineTo(-34, -100 + breathe * 0.4);
    ctx.lineTo(34, -100 + breathe * 0.4);
    ctx.lineTo(44 - hemSway, -30);
    ctx.quadraticCurveTo(0, -22, -40 + hemSway, -30);
    ctx.closePath();
    ctx.fill();
    // Shading
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.moveTo(-40 + hemSway, -30);
    ctx.lineTo(-34, -100 + breathe * 0.4);
    ctx.lineTo(-10, -100 + breathe * 0.4);
    ctx.lineTo(-14 + hemSway, -30);
    ctx.closePath();
    ctx.fill();
    // Gold trim
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-34, -100 + breathe * 0.4);
    ctx.lineTo(-14 + hemSway, -30);
    ctx.moveTo(34, -100 + breathe * 0.4);
    ctx.lineTo(18 - hemSway, -30);
    ctx.stroke();
    // Belt
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(-36, -62, 74, 7);
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(-7, -63, 16, 9);
    ctx.restore();

    // ---------- Neck ----------
    ctx.fillStyle = '#e8c4a4';
    ctx.fillRect(-9, -112 + breathe * 0.4, 18, 16);

    // ---------- Head ----------
    ctx.save();
    ctx.translate(leanX + localLookX * 2.5, -132 + breathe * 0.5);
    // Face
    ctx.fillStyle = '#f4d3b8';
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    // Cheek shading
    ctx.fillStyle = 'rgba(200,150,120,0.35)';
    ctx.beginPath();
    ctx.arc(-17, 5, 7, 0, Math.PI * 2);
    ctx.fill();
    // Spiky hair
    ctx.fillStyle = '#1e223d';
    ctx.beginPath();
    ctx.moveTo(-30, 4);
    ctx.lineTo(-40, -20);
    ctx.lineTo(-18, -16);
    ctx.lineTo(-22, -40);
    ctx.lineTo(-2, -24);
    ctx.lineTo(14, -46);
    ctx.lineTo(22, -22);
    ctx.lineTo(42, -18);
    ctx.lineTo(30, 8);
    ctx.lineTo(24, -10);
    ctx.lineTo(6, -4);
    ctx.lineTo(-8, -12);
    ctx.lineTo(-22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(90, 120, 200, 0.35)';
    ctx.beginPath();
    ctx.moveTo(-2, -24);
    ctx.lineTo(14, -46);
    ctx.lineTo(10, -30);
    ctx.closePath();
    ctx.fill();

    // Eyes (track the cursor)
    const eyeX = localLookX * 5;
    const eyeY = localLookY * 4;
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.save();
    ctx.translate(-10 + eyeX, -2 + eyeY);
    ctx.scale(1, blink);
    ctx.beginPath();
    ctx.roundRect(-5, -5, 10, 8, 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(10 + eyeX, -2 + eyeY);
    ctx.scale(1, blink);
    ctx.beginPath();
    ctx.roundRect(-5, -5, 10, 8, 2);
    ctx.fill();
    ctx.restore();
    if (blink > 0.5) {
        ctx.fillStyle = PALETTE.goldLight;
        ctx.beginPath();
        ctx.arc(-10 + eyeX - 1.5, -3 + eyeY, 2, 0, Math.PI * 2);
        ctx.arc(10 + eyeX - 1.5, -3 + eyeY, 2, 0, Math.PI * 2);
        ctx.fill();
    }
    // Mouth (smiles while running / waving)
    ctx.strokeStyle = '#6e4234';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const smile = waveTimer > 0 || state === 'run' ? 4 : 2;
    ctx.moveTo(-6 + eyeX * 0.4, 12);
    ctx.quadraticCurveTo(0 + eyeX * 0.3, 12 + smile, 8 + eyeX * 0.4, 12);
    ctx.stroke();
    ctx.restore();

    // ---------- Brush arm (front) ----------
    ctx.save();
    ctx.translate(30 + leanX * 0.4, -96);
    let armAngle;
    if (waveTimer > 0) {
        armAngle = -2.1 + waveSwing; // raised and waving
    } else if (isMoving) {
        armAngle = -0.3 + armSwing * 0.8;
    } else {
        armAngle = -0.3;
    }
    ctx.rotate(armAngle);
    // Arm
    ctx.fillStyle = '#232538';
    ctx.beginPath();
    ctx.roundRect(-6, 0, 12, 36, 6);
    ctx.fill();
    // Hand
    ctx.fillStyle = '#f4d3b8';
    ctx.beginPath();
    ctx.arc(0, 38, 7, 0, Math.PI * 2);
    ctx.fill();
    // Brush
    ctx.save();
    ctx.translate(0, 38);
    ctx.rotate(0.55);
    ctx.fillStyle = '#3b2c20';
    ctx.fillRect(-3, 0, 6, 58);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(-5, 4, 10, 7);
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.beginPath();
    ctx.moveTo(-4, 58);
    ctx.quadraticCurveTo(0, 84, 5, 58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.beginPath();
    ctx.arc(0, 70, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    ctx.restore(); // end main transform
}