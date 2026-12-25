import { PALETTE } from '../config.js';

/**
 * Anime-style bust portraits for the dialogue system.
 * Each draw function renders inside a 220x260 local box, feet-anchored
 * at (0, 0) = bottom-center. `mouth` drives lip flap (0..1).
 */

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
}

export function drawPortraitAkiro(ctx, x, y, t, mood = 'neutral', mouth = 0) {
    const breathe = Math.sin(t * 2.4) * 3;
    const blink = ((t * 0.5) % 1) > 0.95 ? 0.15 : 1;
    ctx.save();
    ctx.translate(x, y + breathe);

    const aura = ctx.createRadialGradient(0, -130, 10, 0, -130, 180);
    aura.addColorStop(0, 'rgba(255,99,82,0.35)');
    aura.addColorStop(1, 'rgba(255,99,82,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -130, 180, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b1d2b';
    ctx.beginPath();
    ctx.moveTo(-95, 0);
    ctx.quadraticCurveTo(-90, -80, -55, -105);
    ctx.lineTo(-28, -95);
    ctx.lineTo(0, -118);
    ctx.lineTo(28, -95);
    ctx.lineTo(55, -105);
    ctx.quadraticCurveTo(90, -80, 95, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-55, -105);
    ctx.lineTo(-30, -30);
    ctx.moveTo(55, -105);
    ctx.lineTo(30, -30);
    ctx.stroke();

    ctx.fillStyle = PALETTE.vermilion;
    ctx.beginPath();
    ctx.moveTo(-42, -98);
    ctx.quadraticCurveTo(-95, -70, -110, -10);
    ctx.lineTo(-78, 0);
    ctx.quadraticCurveTo(-55, -55, -22, -92);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e8c4a4';
    roundRect(ctx, -16, -128, 32, 34, 8);
    ctx.fill();

    ctx.fillStyle = '#f4d3b8';
    ctx.beginPath();
    ctx.ellipse(0, -168, 54, 60, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(200,150,120,0.3)';
    ctx.beginPath();
    ctx.arc(-34, -150, 12, 0, Math.PI * 2);
    ctx.arc(34, -150, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e223d';
    ctx.beginPath();
    ctx.moveTo(-58, -160);
    ctx.lineTo(-78, -205);
    ctx.lineTo(-44, -198);
    ctx.lineTo(-52, -238);
    ctx.lineTo(-14, -212);
    ctx.lineTo(6, -250);
    ctx.lineTo(30, -214);
    ctx.lineTo(70, -206);
    ctx.lineTo(58, -158);
    ctx.lineTo(46, -186);
    ctx.lineTo(16, -172);
    ctx.lineTo(-6, -184);
    ctx.lineTo(-32, -170);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(110,140,220,0.35)';
    ctx.beginPath();
    ctx.moveTo(-14, -212);
    ctx.lineTo(6, -250);
    ctx.lineTo(18, -216);
    ctx.closePath();
    ctx.fill();

    const eyeBlink = blink;
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.save();
    ctx.translate(-20, -166);
    ctx.scale(1, eyeBlink);
    roundRect(ctx, -12, -12, 24, 20, 6);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(20, -166);
    ctx.scale(1, eyeBlink);
    roundRect(ctx, -12, -12, 24, 20, 6);
    ctx.fill();
    ctx.restore();
    if (eyeBlink > 0.5) {
        ctx.fillStyle = PALETTE.goldLight;
        ctx.beginPath();
        ctx.arc(-24, -170, 5, 0, Math.PI * 2);
        ctx.arc(16, -170, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(-22, -172, 2.5, 0, Math.PI * 2);
        ctx.arc(18, -172, 2.5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.strokeStyle = '#1e223d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (mood === 'determined') {
        ctx.moveTo(-34, -186);
        ctx.lineTo(-10, -180);
        ctx.moveTo(34, -186);
        ctx.lineTo(10, -180);
    } else if (mood === 'sad') {
        ctx.moveTo(-34, -180);
        ctx.lineTo(-10, -188);
        ctx.moveTo(34, -180);
        ctx.lineTo(10, -188);
    } else {
        ctx.moveTo(-34, -184);
        ctx.lineTo(-10, -184);
        ctx.moveTo(34, -184);
        ctx.lineTo(10, -184);
    }
    ctx.stroke();

    const open = 6 + mouth * 10;
    ctx.fillStyle = '#6e4234';
    ctx.beginPath();
    if (mood === 'determined') {
        ctx.moveTo(-16, -138);
        ctx.quadraticCurveTo(0, -134 - open * 0.3, 16, -138);
        ctx.quadraticCurveTo(0, -128 + open, -16, -138);
    } else {
        ctx.moveTo(-14, -140);
        ctx.quadraticCurveTo(0, -136 + open * 0.5, 14, -140);
        ctx.quadraticCurveTo(0, -130 + open, -14, -140);
    }
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

export function drawPortraitMira(ctx, x, y, t, mood = 'neutral', mouth = 0) {
    const breathe = Math.sin(t * 2.1 + 1) * 3;
    const blink = ((t * 0.45 + 0.3) % 1) > 0.95 ? 0.15 : 1;
    ctx.save();
    ctx.translate(x, y + breathe);

    const aura = ctx.createRadialGradient(0, -130, 10, 0, -130, 180);
    aura.addColorStop(0, 'rgba(62,198,216,0.35)');
    aura.addColorStop(1, 'rgba(62,198,216,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -130, 180, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7ad4df';
    ctx.beginPath();
    ctx.moveTo(-58, -190);
    ctx.quadraticCurveTo(-140, -140, -120, 10);
    ctx.quadraticCurveTo(-90, -40, -66, -120);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(58, -190);
    ctx.quadraticCurveTo(140, -140, 120, 10);
    ctx.quadraticCurveTo(90, -40, 66, -120);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#243442';
    ctx.beginPath();
    ctx.moveTo(-90, 0);
    ctx.quadraticCurveTo(-84, -80, -50, -104);
    ctx.lineTo(-24, -94);
    ctx.lineTo(0, -114);
    ctx.lineTo(24, -94);
    ctx.lineTo(50, -104);
    ctx.quadraticCurveTo(84, -80, 90, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.washiLight;
    ctx.beginPath();
    ctx.moveTo(-24, -94);
    ctx.lineTo(0, -70);
    ctx.lineTo(24, -94);
    ctx.lineTo(14, -104);
    ctx.lineTo(-14, -104);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8dcc4';
    roundRect(ctx, -14, -128, 28, 34, 8);
    ctx.fill();

    ctx.fillStyle = '#f8dcc4';
    ctx.beginPath();
    ctx.ellipse(0, -168, 50, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a4e3ec';
    ctx.beginPath();
    ctx.arc(0, -184, 54, Math.PI, Math.PI * 2);
    ctx.lineTo(52, -160);
    ctx.lineTo(24, -176);
    ctx.lineTo(0, -158);
    ctx.lineTo(-24, -176);
    ctx.lineTo(-52, -160);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3ec6d8';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-26, -236, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(26, -236, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.inkDeep;
    ctx.save();
    ctx.translate(-18, -168);
    ctx.scale(1, blink);
    roundRect(ctx, -11, -11, 22, 18, 5);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(18, -168);
    ctx.scale(1, blink);
    roundRect(ctx, -11, -11, 22, 18, 5);
    ctx.fill();
    ctx.restore();
    if (blink > 0.5) {
        ctx.fillStyle = PALETTE.cyanGlow;
        ctx.beginPath();
        ctx.arc(-21, -171, 4.5, 0, Math.PI * 2);
        ctx.arc(15, -171, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(-19, -173, 2, 0, Math.PI * 2);
        ctx.arc(17, -173, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.strokeStyle = '#5a9aa8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    if (mood === 'worried') {
        ctx.moveTo(-30, -186);
        ctx.lineTo(-8, -190);
        ctx.moveTo(30, -186);
        ctx.lineTo(8, -190);
    } else if (mood === 'happy') {
        ctx.moveTo(-30, -188);
        ctx.lineTo(-8, -194);
        ctx.moveTo(30, -188);
        ctx.lineTo(8, -194);
    } else {
        ctx.moveTo(-30, -188);
        ctx.lineTo(-8, -188);
        ctx.moveTo(30, -188);
        ctx.lineTo(8, -188);
    }
    ctx.stroke();

    const open = 5 + mouth * 9;
    ctx.fillStyle = '#a55a68';
    ctx.beginPath();
    ctx.moveTo(-12, -142);
    ctx.quadraticCurveTo(0, -138 + open * 0.4, 12, -142);
    ctx.quadraticCurveTo(0, -132 + open, -12, -142);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

export function drawPortraitObsidian(ctx, x, y, t, mood = 'neutral', mouth = 0) {
    const breathe = Math.sin(t * 1.8 + 2) * 3;
    ctx.save();
    ctx.translate(x, y + breathe);

    const aura = ctx.createRadialGradient(0, -150, 20, 0, -150, 220);
    aura.addColorStop(0, 'rgba(214,59,47,0.45)');
    aura.addColorStop(1, 'rgba(17,16,20,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -150, 220, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -200);
    ctx.rotate(t * 0.5);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 84, Math.sin(a) * 84);
        ctx.lineTo(Math.cos(a) * 108, Math.sin(a) * 108);
        ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#120f17';
    ctx.beginPath();
    ctx.moveTo(-115, 0);
    ctx.quadraticCurveTo(-105, -95, -60, -122);
    ctx.lineTo(-30, -108);
    ctx.lineTo(0, -130);
    ctx.lineTo(30, -108);
    ctx.lineTo(60, -122);
    ctx.quadraticCurveTo(105, -95, 115, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#241e2e';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-108, -100);
    ctx.lineTo(-52, -140);
    ctx.lineTo(-34, -66);
    ctx.lineTo(-98, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(108, -100);
    ctx.lineTo(52, -140);
    ctx.lineTo(34, -66);
    ctx.lineTo(98, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#181420';
    ctx.beginPath();
    ctx.moveTo(-64, -160);
    ctx.lineTo(-74, -222);
    ctx.lineTo(-112, -262);
    ctx.lineTo(-40, -238);
    ctx.lineTo(0, -272);
    ctx.lineTo(40, -238);
    ctx.lineTo(112, -262);
    ctx.lineTo(74, -222);
    ctx.lineTo(64, -160);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = PALETTE.vermilionGlow;
    ctx.shadowBlur = 24;
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.beginPath();
    ctx.moveTo(-44, -200);
    ctx.lineTo(-12, -190);
    ctx.lineTo(-42, -182);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(44, -200);
    ctx.lineTo(12, -190);
    ctx.lineTo(42, -182);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const open = 4 + mouth * 10;
    ctx.fillStyle = '#0a0910';
    ctx.beginPath();
    ctx.moveTo(-24, -152);
    ctx.quadraticCurveTo(0, -146 + open * 0.5, 24, -152);
    ctx.quadraticCurveTo(0, -138 + open, -24, -152);
    ctx.closePath();
    ctx.fill();
    if (mouth > 0.1) {
        ctx.fillStyle = 'rgba(255,99,82,0.6)';
        ctx.beginPath();
        ctx.ellipse(0, -144 + open * 0.4, 8, open * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    if (mood === 'enraged') {
        ctx.strokeStyle = PALETTE.vermilionGlow;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-30, -218);
        ctx.lineTo(-8, -208);
        ctx.moveTo(30, -218);
        ctx.lineTo(8, -208);
        ctx.stroke();
    }

    ctx.restore();
}

export function drawPortraitNarrator(ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    const pulse = 0.8 + Math.sin(t * 2) * 0.2;
    const grad = ctx.createRadialGradient(0, -140, 10, 0, -140, 140);
    grad.addColorStop(0, `rgba(243,212,133,${0.4 * pulse})`);
    grad.addColorStop(1, 'rgba(243,212,133,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -140, 140, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '700 150px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.85;
    ctx.fillText('墨', 0, -130);
    ctx.restore();
}

export const PORTRAIT_DRAWERS = {
    akiro: drawPortraitAkiro,
    mira: drawPortraitMira,
    obsidian: drawPortraitObsidian,
    narrator: drawPortraitNarrator,
};