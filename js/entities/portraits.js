import { PALETTE } from '../config.js';

/* =========================================================================
 * Large anime-style bust portraits with swappable expressions.
 *
 * Anchor: (0,0) = chest center. Head sits around y = -200.
 * Scale so the whole bust (~ 520px tall) fits a 720p frame when scaled ~0.9.
 *
 * Expressions: 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised'
 *              | 'determined' | 'smug' | 'worried'
 * ========================================================================= */

export const PORTRAIT_EXPRESSIONS = [
  'neutral', 'happy', 'sad', 'angry', 'surprised', 'determined', 'smug', 'worried',
];

/* ------------------------------------------------------------------ *
 * Shared facial feature helpers
 * ------------------------------------------------------------------ */

function drawEye(ctx, cx, cy, w, h, opts = {}) {
  const {
    open = 1,
    lookX = 0,
    lookY = 0,
    iris = '#3b4f8a',
    irisLight = '#9fc0ff',
    glow = null,
    lidColor = '#20182a',
    pupilColor = '#0a0810',
  } = opts;

  ctx.save();
  ctx.translate(cx, cy);

  // Eye white
  ctx.save();
  ctx.scale(1, Math.max(0.08, open));
  ctx.fillStyle = '#fdf6ea';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.quadraticCurveTo(0, -h * 1.15, w * 0.5, 0);
  ctx.quadraticCurveTo(0, h * 0.95, -w * 0.5, 0);
  ctx.closePath();
  ctx.fill();

  // Iris
  ctx.save();
  ctx.translate(lookX * w * 0.16, lookY * h * 0.16);
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.24, h * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Iris light
  const g = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
  g.addColorStop(0, irisLight);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, h * 0.12, w * 0.18, h * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Pupil
  ctx.fillStyle = pupilColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.09, h * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Specular
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-w * 0.1, -h * 0.24, Math.max(1.5, w * 0.07), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Upper lash
  ctx.strokeStyle = lidColor;
  ctx.lineWidth = Math.max(2.5, w * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.55, -h * 0.08);
  ctx.quadraticCurveTo(0, -h * 1.05, w * 0.58, -h * 0.12);
  ctx.stroke();

  // Lower lash
  ctx.lineWidth = Math.max(1.2, w * 0.04);
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, h * 0.28);
  ctx.quadraticCurveTo(0, h * 0.55, w * 0.42, h * 0.24);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.restore();
}

function drawBrow(ctx, cx, cy, w, opts = {}) {
  const {
    tilt = 0,
    lift = 0,
    side = 1,
    color = '#1e223d',
    thickness = 4,
  } = opts;
  ctx.save();
  ctx.translate(cx, cy + lift);
  ctx.rotate(tilt * side);
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5 * side, 0);
  ctx.quadraticCurveTo(0, -w * 0.18, w * 0.5 * side, w * 0.04);
  ctx.stroke();
  ctx.restore();
}

function drawMouth(ctx, cx, cy, w, expression) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#6e4234';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  const openMouth = (open, wide) => {
    ctx.fillStyle = '#5a2a2a';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * wide, open, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d67a7a';
    ctx.beginPath();
    ctx.ellipse(0, open * 0.35, w * wide * 0.55, open * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  switch (expression) {
    case 'happy':
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, -w * 0.05);
      ctx.quadraticCurveTo(0, w * 0.55, w * 0.5, -w * 0.05);
      ctx.stroke();
      break;
    case 'sad':
      ctx.beginPath();
      ctx.moveTo(-w * 0.45, w * 0.15);
      ctx.quadraticCurveTo(0, -w * 0.3, w * 0.45, w * 0.15);
      ctx.stroke();
      break;
    case 'angry':
      openMouth(w * 0.28, 0.85);
      ctx.strokeStyle = '#fdf6ea';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, -w * 0.05);
      ctx.lineTo(w * 0.5, -w * 0.05);
      ctx.stroke();
      break;
    case 'surprised':
      openMouth(w * 0.42, 0.55);
      break;
    case 'smug':
      ctx.beginPath();
      ctx.moveTo(-w * 0.45, w * 0.05);
      ctx.quadraticCurveTo(-w * 0.05, w * 0.4, w * 0.45, -w * 0.12);
      ctx.stroke();
      break;
    case 'worried':
      ctx.beginPath();
      ctx.moveTo(-w * 0.4, w * 0.08);
      ctx.quadraticCurveTo(-w * 0.05, w * 0.28, w * 0.4, w * 0.02);
      ctx.stroke();
      break;
    case 'determined':
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, 0);
      ctx.lineTo(w * 0.5, 0);
      ctx.stroke();
      break;
    default:
      ctx.beginPath();
      ctx.moveTo(-w * 0.32, 0);
      ctx.quadraticCurveTo(0, w * 0.14, w * 0.32, 0);
      ctx.stroke();
  }
  ctx.restore();
}

/** Expression → facial feature parameters. */
function exprParams(expression) {
  switch (expression) {
    case 'happy':
      return { eyeOpen: 0.55, browTilt: -0.12, browLift: -4, mouth: 'happy', blush: 1 };
    case 'sad':
      return { eyeOpen: 0.72, browTilt: -0.22, browLift: 2, mouth: 'sad', blush: 0.4 };
    case 'angry':
      return { eyeOpen: 0.68, browTilt: 0.34, browLift: 4, mouth: 'angry', blush: 0 };
    case 'surprised':
      return { eyeOpen: 1.35, browTilt: -0.1, browLift: -10, mouth: 'surprised', blush: 0.5 };
    case 'determined':
      return { eyeOpen: 0.8, browTilt: 0.26, browLift: 3, mouth: 'determined', blush: 0.2 };
    case 'smug':
      return { eyeOpen: 0.5, browTilt: 0.12, browLift: -2, mouth: 'smug', blush: 0.3 };
    case 'worried':
      return { eyeOpen: 0.85, browTilt: -0.16, browLift: 3, mouth: 'worried', blush: 0.6 };
    default:
      return { eyeOpen: 0.9, browTilt: 0, browLift: 0, mouth: 'neutral', blush: 0.35 };
  }
}

/* =========================================================================
 * AKIRO — Brush Vanguard
 * ========================================================================= */
export function drawAkiroPortrait(ctx, expression = 'neutral', time = 0) {
  const p = exprParams(expression);
  const breathe = Math.sin(time * 1.8) * 3;
  const hairSway = Math.sin(time * 2.2) * 4;

  ctx.save();
  ctx.translate(0, breathe);

  // ---- Back hair ----
  ctx.fillStyle = '#1e223d';
  ctx.beginPath();
  ctx.moveTo(-118, -30);
  ctx.lineTo(-150, -120 + hairSway);
  ctx.lineTo(-96, -108);
  ctx.lineTo(-118, -190 + hairSway);
  ctx.lineTo(-52, -150);
  ctx.lineTo(-8, -230 - hairSway);
  ctx.lineTo(40, -168);
  ctx.lineTo(108, -196 + hairSway);
  ctx.lineTo(86, -108);
  ctx.lineTo(148, -96 + hairSway);
  ctx.lineTo(118, -18);
  ctx.lineTo(84, -70);
  ctx.lineTo(-84, -70);
  ctx.closePath();
  ctx.fill();

  // ---- Shoulders / robe ----
  ctx.fillStyle = '#1b1d2b';
  ctx.beginPath();
  ctx.moveTo(-190, 260);
  ctx.lineTo(-120, 40);
  ctx.lineTo(-70, -10);
  ctx.lineTo(70, -10);
  ctx.lineTo(120, 40);
  ctx.lineTo(190, 260);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.moveTo(-190, 260);
  ctx.lineTo(-120, 40);
  ctx.lineTo(-70, -10);
  ctx.lineTo(-24, -10);
  ctx.lineTo(-64, 44);
  ctx.lineTo(-128, 260);
  ctx.closePath();
  ctx.fill();

  // Gold collar
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-70, -10);
  ctx.lineTo(0, 46);
  ctx.lineTo(70, -10);
  ctx.stroke();

  // Vermilion inner collar
  ctx.fillStyle = PALETTE.vermilion;
  ctx.beginPath();
  ctx.moveTo(-46, -8);
  ctx.lineTo(0, 30);
  ctx.lineTo(46, -8);
  ctx.lineTo(28, -22);
  ctx.lineTo(-28, -22);
  ctx.closePath();
  ctx.fill();

  // Scarf
  ctx.fillStyle = PALETTE.vermilion;
  ctx.beginPath();
  ctx.moveTo(-84, 24);
  ctx.quadraticCurveTo(-150, 30, -196, 86);
  ctx.lineTo(-180, 116);
  ctx.quadraticCurveTo(-120, 64, -70, 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.moveTo(-84, 40);
  ctx.quadraticCurveTo(-140, 52, -186, 100);
  ctx.lineTo(-180, 116);
  ctx.quadraticCurveTo(-120, 64, -70, 58);
  ctx.closePath();
  ctx.fill();

  // ---- Neck ----
  ctx.fillStyle = '#e8c4a4';
  ctx.fillRect(-24, -70, 48, 66);
  ctx.fillStyle = 'rgba(160,110,80,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, -30, 30, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---- Ears ----
  ctx.fillStyle = '#f4d3b8';
  ctx.beginPath();
  ctx.ellipse(-84, -196, 16, 26, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(84, -196, 16, 26, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // ---- Face ----
  ctx.fillStyle = '#f4d3b8';
  ctx.beginPath();
  ctx.moveTo(-82, -232);
  ctx.quadraticCurveTo(-96, -150, -70, -104);
  ctx.quadraticCurveTo(-40, -66, 0, -60);
  ctx.quadraticCurveTo(40, -66, 70, -104);
  ctx.quadraticCurveTo(96, -150, 82, -232);
  ctx.quadraticCurveTo(40, -262, 0, -262);
  ctx.quadraticCurveTo(-40, -262, -82, -232);
  ctx.closePath();
  ctx.fill();

  // Jaw shading
  ctx.fillStyle = 'rgba(200,150,120,0.28)';
  ctx.beginPath();
  ctx.moveTo(-82, -150);
  ctx.quadraticCurveTo(-70, -100, -30, -72);
  ctx.quadraticCurveTo(-60, -100, -74, -150);
  ctx.closePath();
  ctx.fill();

  // Blush
  if (p.blush > 0) {
    ctx.globalAlpha = 0.35 * p.blush;
    ctx.fillStyle = '#ff9aa8';
    ctx.beginPath();
    ctx.ellipse(-56, -128, 22, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(56, -128, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Brows
  drawBrow(ctx, -48, -214, 54, { tilt: p.browTilt, lift: p.browLift, side: -1, thickness: 5 });
  drawBrow(ctx, 48, -214, 54, { tilt: p.browTilt, lift: p.browLift, side: 1, thickness: 5 });

  // Eyes
  drawEye(ctx, -46, -178, 46, 40, { open: p.eyeOpen, iris: '#3b4f8a', irisLight: '#9fc0ff' });
  drawEye(ctx, 46, -178, 46, 40, { open: p.eyeOpen, iris: '#3b4f8a', irisLight: '#9fc0ff' });

  // Nose
  ctx.strokeStyle = 'rgba(150,100,80,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(2, -150);
  ctx.lineTo(-4, -136);
  ctx.lineTo(6, -134);
  ctx.stroke();

  // Mouth
  drawMouth(ctx, 0, -108, 34, p.mouth);

  // ---- Front hair ----
  ctx.fillStyle = '#1e223d';
  ctx.beginPath();
  ctx.moveTo(-84, -232);
  ctx.quadraticCurveTo(-92, -280, -52, -300);
  ctx.lineTo(-58, -232);
  ctx.lineTo(-30, -268);
  ctx.lineTo(-16, -216);
  ctx.lineTo(4, -280);
  ctx.lineTo(22, -226);
  ctx.lineTo(48, -276);
  ctx.lineTo(60, -232);
  ctx.lineTo(88, -282);
  ctx.quadraticCurveTo(96, -240, 84, -220);
  ctx.quadraticCurveTo(50, -252, 0, -252);
  ctx.quadraticCurveTo(-50, -252, -84, -232);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(110, 140, 220, 0.35)';
  ctx.beginPath();
  ctx.moveTo(-30, -268);
  ctx.lineTo(-16, -216);
  ctx.lineTo(-4, -248);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, -226);
  ctx.lineTo(48, -276);
  ctx.lineTo(34, -240);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/* =========================================================================
 * MIRA — Chrono Scribe
 * ========================================================================= */
export function drawMiraPortrait(ctx, expression = 'neutral', time = 0) {
  const p = exprParams(expression);
  const breathe = Math.sin(time * 1.6 + 0.6) * 3;
  const tailSway = Math.sin(time * 1.9 + 0.4) * 8;

  ctx.save();
  ctx.translate(0, breathe);

  // ---- Twin tails ----
  ctx.fillStyle = '#7ad4df';
  ctx.beginPath();
  ctx.moveTo(-96, -206);
  ctx.quadraticCurveTo(-190, -140, -176 + tailSway, 40);
  ctx.quadraticCurveTo(-140, -40, -106, -120);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(96, -206);
  ctx.quadraticCurveTo(190, -140, 176 + tailSway, 40);
  ctx.quadraticCurveTo(140, -40, 106, -120);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath();
  ctx.moveTo(-100, -160);
  ctx.quadraticCurveTo(-170, -110, -166 + tailSway, 20);
  ctx.quadraticCurveTo(-140, -40, -110, -120);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(100, -160);
  ctx.quadraticCurveTo(170, -110, 166 + tailSway, 20);
  ctx.quadraticCurveTo(140, -40, 110, -120);
  ctx.closePath();
  ctx.fill();

  // Ribbon
  ctx.strokeStyle = PALETTE.cyanGlow;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-150, -70);
  ctx.bezierCurveTo(-80, -150, 60, -30, 150, -110);
  ctx.stroke();

  // ---- Shoulders / robe ----
  ctx.fillStyle = '#243442';
  ctx.beginPath();
  ctx.moveTo(-176, 260);
  ctx.lineTo(-112, 44);
  ctx.lineTo(-64, -8);
  ctx.lineTo(64, -8);
  ctx.lineTo(112, 44);
  ctx.lineTo(176, 260);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.moveTo(-176, 260);
  ctx.lineTo(-112, 44);
  ctx.lineTo(-64, -8);
  ctx.lineTo(-22, -8);
  ctx.lineTo(-58, 48);
  ctx.lineTo(-116, 260);
  ctx.closePath();
  ctx.fill();

  // White collar
  ctx.fillStyle = PALETTE.washiLight;
  ctx.beginPath();
  ctx.moveTo(-64, -8);
  ctx.lineTo(0, 48);
  ctx.lineTo(64, -8);
  ctx.lineTo(44, -26);
  ctx.lineTo(-44, -26);
  ctx.closePath();
  ctx.fill();

  // Cyan trim
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-60, -6);
  ctx.lineTo(0, 44);
  ctx.lineTo(60, -6);
  ctx.stroke();

  // ---- Neck ----
  ctx.fillStyle = '#f8dcc4';
  ctx.fillRect(-20, -68, 40, 62);
  ctx.fillStyle = 'rgba(180,130,100,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, -30, 26, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---- Ears ----
  ctx.fillStyle = '#f8dcc4';
  ctx.beginPath();
  ctx.ellipse(-74, -190, 14, 24, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(74, -190, 14, 24, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // ---- Face ----
  ctx.fillStyle = '#f8dcc4';
  ctx.beginPath();
  ctx.moveTo(-74, -226);
  ctx.quadraticCurveTo(-88, -150, -62, -100);
  ctx.quadraticCurveTo(-36, -62, 0, -58);
  ctx.quadraticCurveTo(36, -62, 62, -100);
  ctx.quadraticCurveTo(88, -150, 74, -226);
  ctx.quadraticCurveTo(36, -258, 0, -258);
  ctx.quadraticCurveTo(-36, -258, -74, -226);
  ctx.closePath();
  ctx.fill();

  // Jaw shading
  ctx.fillStyle = 'rgba(200,150,120,0.26)';
  ctx.beginPath();
  ctx.moveTo(-74, -150);
  ctx.quadraticCurveTo(-62, -100, -26, -70);
  ctx.quadraticCurveTo(-54, -100, -66, -150);
  ctx.closePath();
  ctx.fill();

  // Blush
  if (p.blush > 0) {
    ctx.globalAlpha = 0.35 * p.blush;
    ctx.fillStyle = '#ff9aa8';
    ctx.beginPath();
    ctx.ellipse(-48, -126, 20, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(48, -126, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Brows
  drawBrow(ctx, -42, -212, 48, { tilt: p.browTilt, lift: p.browLift, side: -1, thickness: 4, color: '#2a2a44' });
  drawBrow(ctx, 42, -212, 48, { tilt: p.browTilt, lift: p.browLift, side: 1, thickness: 4, color: '#2a2a44' });

  // Eyes
  drawEye(ctx, -40, -178, 42, 36, { open: p.eyeOpen, iris: '#2aa9bb', irisLight: '#c6f6fb' });
  drawEye(ctx, 40, -178, 42, 36, { open: p.eyeOpen, iris: '#2aa9bb', irisLight: '#c6f6fb' });

  // Nose
  ctx.strokeStyle = 'rgba(150,100,80,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1, -150);
  ctx.lineTo(-3, -138);
  ctx.lineTo(5, -136);
  ctx.stroke();

  // Mouth
  drawMouth(ctx, 0, -110, 30, p.mouth);

  // ---- Top hair ----
  ctx.fillStyle = '#a4e3ec';
  ctx.beginPath();
  ctx.moveTo(-78, -220);
  ctx.quadraticCurveTo(-84, -282, -30, -300);
  ctx.quadraticCurveTo(0, -318, 30, -300);
  ctx.quadraticCurveTo(84, -282, 78, -220);
  ctx.lineTo(62, -212);
  ctx.quadraticCurveTo(50, -250, 24, -262);
  ctx.lineTo(14, -216);
  ctx.lineTo(-2, -266);
  ctx.lineTo(-18, -216);
  ctx.lineTo(-40, -262);
  ctx.quadraticCurveTo(-58, -250, -62, -212);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.moveTo(-30, -300);
  ctx.quadraticCurveTo(0, -318, 30, -300);
  ctx.quadraticCurveTo(10, -290, -10, -292);
  ctx.closePath();
  ctx.fill();

  // Buns with gold rings
  const drawBun = (bx) => {
    ctx.save();
    ctx.translate(bx, -292);
    ctx.fillStyle = '#3ec6d8';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(-8, -8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawBun(-64);
  drawBun(64);

  ctx.restore();
}

/* =========================================================================
 * LORD OBSIDIAN — Iron Sovereign
 * ========================================================================= */
export function drawObsidianPortrait(ctx, expression = 'neutral', time = 0) {
  const p = exprParams(expression);
  const breathe = Math.sin(time * 1.4 + 1.2) * 3;
  const haloSpin = time * 0.7;

  ctx.save();
  ctx.translate(0, breathe);

  // ---- Dark aura ----
  const aura = ctx.createRadialGradient(0, -180, 40, 0, -140, 320);
  aura.addColorStop(0, 'rgba(214, 59, 47, 0.30)');
  aura.addColorStop(1, 'rgba(214, 59, 47, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -140, 320, 0, Math.PI * 2);
  ctx.fill();

  // ---- Rotating rune halo ----
  ctx.save();
  ctx.translate(0, -190);
  ctx.rotate(haloSpin);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(0, 0, 148, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, 124, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 148, Math.sin(a) * 148);
    ctx.lineTo(Math.cos(a) * 172, Math.sin(a) * 172);
    ctx.stroke();
  }
  ctx.restore();

  // ---- Massive armored shoulders ----
  ctx.fillStyle = '#120f17';
  ctx.beginPath();
  ctx.moveTo(-230, 260);
  ctx.lineTo(-150, 40);
  ctx.lineTo(-96, -20);
  ctx.lineTo(96, -20);
  ctx.lineTo(150, 40);
  ctx.lineTo(230, 260);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.moveTo(-230, 260);
  ctx.lineTo(-150, 40);
  ctx.lineTo(-96, -20);
  ctx.lineTo(-50, -20);
  ctx.lineTo(-96, 44);
  ctx.lineTo(-168, 260);
  ctx.closePath();
  ctx.fill();

  // ---- Pauldrons ----
  const drawPauldron = (side) => {
    ctx.save();
    ctx.translate(side * 138, -4);
    ctx.fillStyle = '#241e2e';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-70, -50);
    ctx.lineTo(40, -80);
    ctx.lineTo(96, -8);
    ctx.lineTo(28, 40);
    ctx.lineTo(-72, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.goldLight;
    ctx.beginPath();
    ctx.arc(0, -14, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawPauldron(-1);
  drawPauldron(1);

  // ---- Gold collar / gorget ----
  ctx.fillStyle = '#241e2e';
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-88, -18);
  ctx.lineTo(-56, -74);
  ctx.lineTo(0, -50);
  ctx.lineTo(56, -74);
  ctx.lineTo(88, -18);
  ctx.quadraticCurveTo(0, 24, -88, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ---- Hood / helm framing the face ----
  ctx.fillStyle = '#181420';
  ctx.beginPath();
  ctx.moveTo(-92, -220);
  ctx.lineTo(-118, -330);
  ctx.lineTo(-52, -306);
  ctx.lineTo(-34, -360);
  ctx.lineTo(0, -330);
  ctx.lineTo(34, -360);
  ctx.lineTo(52, -306);
  ctx.lineTo(118, -330);
  ctx.lineTo(92, -220);
  ctx.quadraticCurveTo(60, -180, 40, -120);
  ctx.lineTo(-40, -120);
  ctx.quadraticCurveTo(-60, -180, -92, -220);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();

  // ---- Face (deep in the hood) ----
  ctx.fillStyle = '#2a2233';
  ctx.beginPath();
  ctx.moveTo(-60, -230);
  ctx.quadraticCurveTo(-70, -150, -48, -104);
  ctx.quadraticCurveTo(-24, -74, 0, -72);
  ctx.quadraticCurveTo(24, -74, 48, -104);
  ctx.quadraticCurveTo(70, -150, 60, -230);
  ctx.quadraticCurveTo(30, -252, 0, -252);
  ctx.quadraticCurveTo(-30, -252, -60, -230);
  ctx.closePath();
  ctx.fill();

  // ---- Glowing eyes ----
  const eyeGlow = PALETTE.vermilionGlow;
  drawEye(ctx, -32, -186, 40, 26, {
    open: Math.max(0.4, p.eyeOpen * 0.85),
    iris: '#ff5040',
    irisLight: '#ffd0c0',
    glow: eyeGlow,
    lidColor: '#0a0810',
    pupilColor: '#2a0000',
  });
  drawEye(ctx, 32, -186, 40, 26, {
    open: Math.max(0.4, p.eyeOpen * 0.85),
    iris: '#ff5040',
    irisLight: '#ffd0c0',
    glow: eyeGlow,
    lidColor: '#0a0810',
    pupilColor: '#2a0000',
  });

  // Brows (heavy, angular)
  drawBrow(ctx, -34, -214, 46, {
    tilt: p.browTilt + 0.2, lift: p.browLift, side: -1, thickness: 5, color: '#0a0810',
  });
  drawBrow(ctx, 34, -214, 46, {
    tilt: p.browTilt + 0.2, lift: p.browLift, side: 1, thickness: 5, color: '#0a0810',
  });

  // Nose (angular)
  ctx.strokeStyle = 'rgba(200,160,150,0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(2, -150);
  ctx.lineTo(-4, -132);
  ctx.lineTo(6, -130);
  ctx.stroke();

  // ---- Mouth ----
  ctx.save();
  ctx.translate(0, -108);
  ctx.strokeStyle = '#c08070';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  switch (p.mouth) {
    case 'smug':
      ctx.beginPath();
      ctx.moveTo(-26, 2);
      ctx.quadraticCurveTo(-2, 18, 28, -6);
      ctx.stroke();
      break;
    case 'angry':
      ctx.beginPath();
      ctx.moveTo(-26, -2);
      ctx.quadraticCurveTo(0, 8, 26, -2);
      ctx.stroke();
      ctx.strokeStyle = '#fdf6ea';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();
      break;
    case 'happy':
      ctx.beginPath();
      ctx.moveTo(-26, -4);
      ctx.quadraticCurveTo(0, 24, 26, -4);
      ctx.stroke();
      break;
    default:
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.quadraticCurveTo(0, 8, 22, 0);
      ctx.stroke();
  }
  ctx.restore();

  // ---- Horns ----
  ctx.fillStyle = '#0a0810';
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-96, -300);
  ctx.quadraticCurveTo(-140, -350, -116, -400);
  ctx.quadraticCurveTo(-96, -360, -76, -344);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(96, -300);
  ctx.quadraticCurveTo(140, -350, 116, -400);
  ctx.quadraticCurveTo(96, -360, 76, -344);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ---- Ember particles rising around the helm ----
  for (let i = 0; i < 8; i++) {
    const phase = (time * 0.6 + i * 0.37) % 1;
    const px = Math.sin(i * 2.3 + time * 0.4) * 90;
    const py = -120 - phase * 240;
    ctx.globalAlpha = (1 - phase) * 0.7;
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.beginPath();
    ctx.arc(px, py, 3 + (1 - phase) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

/* ------------------------------------------------------------------ *
 * Dispatcher
 * ------------------------------------------------------------------ */
export function drawPortrait(ctx, who, expression, time) {
  switch (who) {
    case 'akiro':
      return drawAkiroPortrait(ctx, expression, time);
    case 'mira':
      return drawMiraPortrait(ctx, expression, time);
    case 'obsidian':
      return drawObsidianPortrait(ctx, expression, time);
    default:
      return null;
  }
}

export const PORTRAIT_ANCHOR = {
  akiro: { x: 0, y: 20, scale: 0.92 },
  mira: { x: 0, y: 20, scale: 0.92 },
  obsidian: { x: 0, y: 10, scale: 0.86 },
};