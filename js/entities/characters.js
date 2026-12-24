import { PALETTE } from '../config.js';

/**
 * Draws stylized, animated anime-inspired character sprites directly on Canvas
 * for Akiro, Mira, and Lord Obsidian.
 */
export function drawAkiro(ctx, x, y, scale, time, highlighted = false) {
  const breathe = Math.sin(time * 2.8) * 3;
  const sway = Math.sin(time * 3.4) * 8;

  ctx.save();
  ctx.translate(x, y + breathe);
  ctx.scale(scale, scale);

  // Aura glow when highlighted
  if (highlighted) {
    const aura = ctx.createRadialGradient(0, -10, 15, 0, -10, 125);
    aura.addColorStop(0, 'rgba(255, 99, 82, 0.45)');
    aura.addColorStop(1, 'rgba(255, 99, 82, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -10, 125, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flowing crimson scarf
  ctx.fillStyle = PALETTE.vermilion;
  ctx.beginPath();
  ctx.moveTo(-22, -20);
  ctx.quadraticCurveTo(-75, -18 + sway, -105, 16 + sway * 1.4);
  ctx.lineTo(-92, 34 + sway * 1.2);
  ctx.quadraticCurveTo(-55, 4 + sway, -16, -2);
  ctx.closePath();
  ctx.fill();

  // Giant calligraphy brush-blade behind shoulder
  ctx.save();
  ctx.rotate(-0.42);
  ctx.fillStyle = '#3b2c20';
  ctx.fillRect(28, -110, 10, 175);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(25, -52, 16, 12);
  ctx.fillStyle = PALETTE.inkDeep;
  ctx.beginPath();
  ctx.moveTo(26, -110);
  ctx.quadraticCurveTo(33, -148, 42, -110);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.vermilionGlow;
  ctx.beginPath();
  ctx.arc(33, -130, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dark haori coat & brass tachometer shoulder pad
  ctx.fillStyle = '#1b1d2b';
  ctx.beginPath();
  ctx.moveTo(-48, 86);
  ctx.lineTo(-34, -18);
  ctx.lineTo(34, -18);
  ctx.lineTo(50, 86);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-34, -18);
  ctx.lineTo(-10, 86);
  ctx.moveTo(34, -18);
  ctx.lineTo(10, 86);
  ctx.stroke();

  // Neck & head
  ctx.fillStyle = '#f4d3b8';
  ctx.fillRect(-10, -34, 20, 20);

  ctx.beginPath();
  ctx.arc(0, -56, 30, 0, Math.PI * 2);
  ctx.fill();

  // Anime eyes (amber-gold)
  ctx.fillStyle = PALETTE.inkDeep;
  ctx.fillRect(-16, -60, 10, 7);
  ctx.fillRect(6, -60, 10, 7);
  ctx.fillStyle = PALETTE.goldLight;
  ctx.fillRect(-14, -58, 6, 4);
  ctx.fillRect(8, -58, 6, 4);

  // Confident smirk
  ctx.strokeStyle = '#6e4234';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -42);
  ctx.quadraticCurveTo(3, -38, 10, -44);
  ctx.stroke();

  // Spiky dark-indigo anime hair
  ctx.fillStyle = '#1e223d';
  ctx.beginPath();
  ctx.moveTo(-32, -52);
  ctx.lineTo(-42, -78);
  ctx.lineTo(-18, -74);
  ctx.lineTo(-22, -98);
  ctx.lineTo(-2, -82);
  ctx.lineTo(14, -104);
  ctx.lineTo(22, -80);
  ctx.lineTo(44, -76);
  ctx.lineTo(31, -50);
  ctx.lineTo(24, -68);
  ctx.lineTo(6, -62);
  ctx.lineTo(-8, -70);
  ctx.lineTo(-22, -62);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawMira(ctx, x, y, scale, time, highlighted = false) {
  const breathe = Math.sin(time * 2.5 + 1.2) * 3;
  const sway = Math.sin(time * 3.1 + 1) * 7;

  ctx.save();
  ctx.translate(x, y + breathe);
  ctx.scale(scale, scale);

  if (highlighted) {
    const aura = ctx.createRadialGradient(0, -10, 15, 0, -10, 125);
    aura.addColorStop(0, 'rgba(62, 198, 216, 0.45)');
    aura.addColorStop(1, 'rgba(62, 198, 216, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -10, 125, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flowing silver-teal twin-tails
  ctx.fillStyle = '#7ad4df';
  ctx.beginPath();
  ctx.moveTo(-26, -64);
  ctx.quadraticCurveTo(-70, -40, -64 + sway, 32);
  ctx.quadraticCurveTo(-48, 8, -32, -28);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(26, -64);
  ctx.quadraticCurveTo(70, -40, 64 + sway, 32);
  ctx.quadraticCurveTo(48, 8, 32, -28);
  ctx.closePath();
  ctx.fill();

  // Floating spirit-ink scroll ribbon
  ctx.strokeStyle = PALETTE.cyanGlow;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-68, 24 + sway * 0.5);
  ctx.bezierCurveTo(-30, -10 - sway, 35, 36 + sway, 72, -16 - sway * 0.5);
  ctx.stroke();

  // Steampunk scholar cloak
  ctx.fillStyle = '#243442';
  ctx.beginPath();
  ctx.moveTo(-44, 86);
  ctx.lineTo(-28, -16);
  ctx.lineTo(28, -16);
  ctx.lineTo(44, 86);
  ctx.closePath();
  ctx.fill();

  // Cream scarf trim
  ctx.fillStyle = PALETTE.washiLight;
  ctx.beginPath();
  ctx.moveTo(-28, -16);
  ctx.lineTo(0, 6);
  ctx.lineTo(28, -16);
  ctx.lineTo(20, -24);
  ctx.lineTo(-20, -24);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = '#f8dcc4';
  ctx.fillRect(-9, -34, 18, 20);
  ctx.beginPath();
  ctx.arc(0, -56, 28, 0, Math.PI * 2);
  ctx.fill();

  // Anime eyes (cyan spirit)
  ctx.fillStyle = PALETTE.inkDeep;
  ctx.fillRect(-15, -58, 9, 8);
  ctx.fillRect(6, -58, 9, 8);
  ctx.fillStyle = PALETTE.cyanGlow;
  ctx.fillRect(-13, -55, 5, 4);
  ctx.fillRect(8, -55, 5, 4);

  // Hair bangs
  ctx.fillStyle = '#a4e3ec';
  ctx.beginPath();
  ctx.arc(0, -62, 30, Math.PI, Math.PI * 2);
  ctx.lineTo(28, -52);
  ctx.lineTo(12, -62);
  ctx.lineTo(0, -48);
  ctx.lineTo(-12, -62);
  ctx.lineTo(-28, -52);
  ctx.closePath();
  ctx.fill();

  // Brass steampunk goggles on forehead
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.fillStyle = '#3ec6d8';
  ctx.beginPath();
  ctx.arc(-13, -82, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(13, -82, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawLordObsidian(ctx, x, y, scale, time, highlighted = false) {
  const breathe = Math.sin(time * 2.1 + 2.4) * 3.5;

  ctx.save();
  ctx.translate(x, y + breathe);
  ctx.scale(scale, scale);

  if (highlighted) {
    const aura = ctx.createRadialGradient(0, -14, 15, 0, -14, 140);
    aura.addColorStop(0, 'rgba(214, 59, 47, 0.48)');
    aura.addColorStop(1, 'rgba(18, 16, 22, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -14, 140, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spinning obsidian gear halo behind head
  ctx.save();
  ctx.translate(0, -56);
  ctx.rotate(time * 0.6);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 48, Math.sin(a) * 48);
    ctx.lineTo(Math.cos(a) * 66, Math.sin(a) * 66);
    ctx.stroke();
  }
  ctx.restore();

  // Imposing shadow cloak
  ctx.fillStyle = '#120f17';
  ctx.beginPath();
  ctx.moveTo(-64, 92);
  ctx.lineTo(-48, -24);
  ctx.lineTo(48, -24);
  ctx.lineTo(64, 92);
  ctx.closePath();
  ctx.fill();

  // Gold-trimmed armor pauldrons
  ctx.fillStyle = '#241e2e';
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-58, -14);
  ctx.lineTo(-28, -32);
  ctx.lineTo(-16, 6);
  ctx.lineTo(-52, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(58, -14);
  ctx.lineTo(28, -32);
  ctx.lineTo(16, 6);
  ctx.lineTo(52, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Obsidian helmet & horns
  ctx.fillStyle = '#181420';
  ctx.beginPath();
  ctx.moveTo(-26, -40);
  ctx.lineTo(-30, -82);
  ctx.lineTo(-48, -108);
  ctx.lineTo(-14, -90);
  ctx.lineTo(0, -104);
  ctx.lineTo(14, -90);
  ctx.lineTo(48, -108);
  ctx.lineTo(30, -82);
  ctx.lineTo(26, -40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glowing vermilion visor eyes
  ctx.fillStyle = PALETTE.vermilionGlow;
  ctx.shadowColor = PALETTE.vermilionGlow;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(-18, -62);
  ctx.lineTo(-4, -56);
  ctx.lineTo(-16, -54);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(18, -62);
  ctx.lineTo(4, -56);
  ctx.lineTo(16, -54);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.restore();
}

export const CHARACTER_ROSTER = [
  { id: 'akiro', name: 'AKIRO', title: 'Brush Vanguard', color: PALETTE.vermilionGlow, draw: drawAkiro },
  { id: 'mira', name: 'MIRA', title: 'Chrono Scribe', color: PALETTE.cyanGlow, draw: drawMira },
  { id: 'obsidian', name: 'LORD OBSIDIAN', title: 'Iron Sovereign', color: PALETTE.goldLight, draw: drawLordObsidian },
];
