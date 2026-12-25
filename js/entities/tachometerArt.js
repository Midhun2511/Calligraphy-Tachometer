import { PALETTE, RIG } from '../config.js';

/* =========================================================================
 * Tachometer rig art.
 *
 * A rig is a self-contained instrument cluster:
 *   - a circular dial with tick marks + vermilion redline zone
 *   - a glowing "target band" (cyan) the player must align the needle to
 *   - a rotating needle (bezier, with a hub + shadow)
 *   - a rotating brushed-brass shaft coupler (visualizes actual shaft speed)
 *   - an adjustable valve wheel (mouse-driven) that feeds the shaft
 *   - an ink-spill blot overlay when a rig is jammed
 *   - a digital RPM readout
 *
 * The art module exposes:
 *   drawRig(ctx, rig, { time, selected, highContrast, hovered })
 *   drawShaftCoupler(ctx, rig, time)
 *   drawValveWheel(ctx, rig, { hovered, dragging })
 *   drawSpillBlot(ctx, rig)
 *   drawRigHitAreas(ctx, rig)  (debug)
 *   getDialGeometry(rig)       (hit-testing helpers)
 * ========================================================================= */

export function getDialGeometry(rig) {
  const { x, y, r } = rig;
  return {
    cx: x,
    cy: y,
    radius: r,
    // dial sweep
    start: RIG.startAngle,
    span: RIG.endAngle - RIG.startAngle,
    // valve wheel sits below the dial
    valve: { x, y: y + r + 58, r: 26 },
  };
}

/** Value (0..100) → angle on the dial. */
export function valueToAngle(value) {
  const t = Math.max(0, Math.min(1, value / RIG.maxRpm));
  return RIG.startAngle + (RIG.endAngle - RIG.startAngle) * t;
}

/** Angle → value (0..100) on the dial. */
export function angleToValue(angle) {
  const span = RIG.endAngle - RIG.startAngle;
  let a = angle;
  while (a < RIG.startAngle) a += Math.PI * 2;
  while (a > RIG.startAngle + Math.PI * 2) a -= Math.PI * 2;
  const t = (a - RIG.startAngle) / span;
  return Math.max(0, Math.min(1, t)) * RIG.maxRpm;
}

/* ------------------------------------------------------------------ *
 * Dial
 * ------------------------------------------------------------------ */

function drawDial(ctx, rig, opts) {
  const { cx, cy, radius } = getDialGeometry(rig);
  const { highContrast = false } = opts;
  const start = RIG.startAngle;
  const end = RIG.endAngle;
  const span = end - start;

  ctx.save();
  ctx.translate(cx, cy);

  // Outer brass bezel
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = highContrast ? '#000' : '#1b1624';
  ctx.beginPath();
  ctx.arc(0, 0, radius + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Bezel ring (brushed brass)
  const bezel = ctx.createLinearGradient(0, -radius - 14, 0, radius + 14);
  bezel.addColorStop(0, '#d9a441');
  bezel.addColorStop(0.5, '#8a6432');
  bezel.addColorStop(1, '#3f2c18');
  ctx.strokeStyle = bezel;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 10, 0, Math.PI * 2);
  ctx.stroke();

  // Inner face
  const face = ctx.createRadialGradient(-radius * 0.3, -radius * 0.4, radius * 0.1, 0, 0, radius + 4);
  if (highContrast) {
    face.addColorStop(0, '#1a1a1a');
    face.addColorStop(1, '#000');
  } else {
    face.addColorStop(0, '#2a2233');
    face.addColorStop(0.7, '#16111e');
    face.addColorStop(1, '#0c0912');
  }
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 4, 0, Math.PI * 2);
  ctx.fill();

  // Inner rim highlight
  ctx.strokeStyle = 'rgba(243, 212, 133, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 2, 0, Math.PI * 2);
  ctx.stroke();

  // ---- Colored arcs ----
  // Base track
  ctx.lineCap = 'butt';
  ctx.strokeStyle = highContrast ? '#333' : '#2c2436';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 12, start, end);
  ctx.stroke();

  // Redline arc
  const redStart = start + span * (RIG.redline / RIG.maxRpm);
  ctx.strokeStyle = highContrast ? '#ff2020' : PALETTE.vermilion;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 12, redStart, end);
  ctx.stroke();

  // Target band (cyan)
  const bandLo = Math.max(0, rig.target - RIG.targetBand);
  const bandHi = Math.min(RIG.maxRpm, rig.target + RIG.targetBand);
  const bandStart = start + span * (bandLo / RIG.maxRpm);
  const bandEnd = start + span * (bandHi / RIG.maxRpm);
  ctx.save();
  ctx.shadowColor = PALETTE.cyanGlow;
  ctx.shadowBlur = rig.inBand ? 16 : 8;
  ctx.strokeStyle = highContrast ? '#00ff66' : PALETTE.cyanGlow;
  ctx.lineWidth = rig.inBand ? 10 : 8;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 12, bandStart, bandEnd);
  ctx.stroke();
  ctx.restore();

  // ---- Tick marks ----
  const ticks = 20;
  for (let i = 0; i <= ticks; i++) {
    const t = i / ticks;
    const a = start + span * t;
    const major = i % 5 === 0;
    const inner = radius - (major ? 30 : 20);
    const outer = radius - 6;
    const over = t * RIG.maxRpm > RIG.redline;
    ctx.strokeStyle = over
      ? (highContrast ? '#ff2020' : PALETTE.vermilion)
      : 'rgba(246, 239, 226, 0.75)';
    ctx.lineWidth = major ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.stroke();

    if (major) {
      const labelVal = Math.round(t * RIG.maxRpm);
      ctx.save();
      ctx.translate(Math.cos(a) * (inner - 18), Math.sin(a) * (inner - 18));
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = over
        ? (highContrast ? '#ff8080' : PALETTE.vermilionGlow)
        : 'rgba(246, 239, 226, 0.7)';
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(labelVal), 0, 0);
      ctx.restore();
    }
  }

  // ---- Center hub ----
  const hub = ctx.createRadialGradient(-6, -8, 2, 0, 0, 22);
  hub.addColorStop(0, '#f3d485');
  hub.addColorStop(0.55, '#a97c34');
  hub.addColorStop(1, '#3a2a14');
  ctx.fillStyle = hub;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.inkDeep;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();

  // ---- Digital readout (bottom of dial) ----
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.beginPath();
  ctx.roundRect(-52, radius * 0.42, 104, 34, 6);
  ctx.fill();
  ctx.strokeStyle = rig.inBand
    ? (highContrast ? '#00ff66' : PALETTE.cyanGlow)
    : 'rgba(217, 164, 65, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-52, radius * 0.42, 104, 34, 6);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = rig.rpm > RIG.redline
    ? (highContrast ? '#ff2020' : PALETTE.vermilionGlow)
    : rig.inBand
      ? (highContrast ? '#00ff66' : PALETTE.cyanGlow)
      : PALETTE.washiLight;
  ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(Math.round(rig.rpm)), 0, radius * 0.42 + 13);

  ctx.fillStyle = 'rgba(246, 239, 226, 0.55)';
  ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('RPM', 0, radius * 0.42 + 28);

  ctx.restore();
}

/* ------------------------------------------------------------------ *
 * Needle
 * ------------------------------------------------------------------ */

function drawNeedle(ctx, rig, opts) {
  const { cx, cy, radius } = getDialGeometry(rig);
  const { time = 0 } = opts;
  const angle = valueToAngle(rig.rpm);

  // Tiny wobble at high rpm so the needle feels alive.
  const wobble = rig.rpm > RIG.redline
    ? Math.sin(time * 40) * 0.012
    : Math.sin(time * 12 + rig.x) * 0.004;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle + wobble);

  // Needle shadow
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.moveTo(-6, 6);
  ctx.lineTo(radius - 22, 4);
  ctx.lineTo(radius - 14, 0);
  ctx.lineTo(radius - 22, -4);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Needle body (vermilion taper with counterweight tail)
  const g = ctx.createLinearGradient(-24, 0, radius - 16, 0);
  g.addColorStop(0, '#5a1a14');
  g.addColorStop(0.35, PALETTE.vermilion);
  g.addColorStop(1, PALETTE.vermilionGlow);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-26, -5);
  ctx.lineTo(-6, -8);
  ctx.lineTo(radius - 18, -3);
  ctx.lineTo(radius - 10, 0);
  ctx.lineTo(radius - 18, 3);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-26, 5);
  ctx.closePath();
  ctx.fill();

  // Needle highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  ctx.lineTo(radius - 22, -1.5);
  ctx.stroke();

  // Counterweight disc
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(-22, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.arc(-22, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/* ------------------------------------------------------------------ *
 * Shaft-speed coupler (brushed brass rotating disc below the dial)
 * ------------------------------------------------------------------ */

export function drawShaftCoupler(ctx, rig, time = 0) {
  const { cx, cy, radius } = getDialGeometry(rig);
  const shaftY = cy + radius + 22;

  ctx.save();
  ctx.translate(cx, shaftY);

  // Mounting bracket
  ctx.fillStyle = '#2a1f14';
  ctx.beginPath();
  ctx.roundRect(-30, -10, 60, 20, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-30, -10, 60, 20, 6);
  ctx.stroke();

  // Rotation from actual shaft speed (rig.angle is accumulated in update)
  ctx.save();
  ctx.rotate(rig.angle);

  // Brushed brass disc
  const disc = ctx.createLinearGradient(-18, -18, 18, 18);
  disc.addColorStop(0, '#e8c377');
  disc.addColorStop(0.5, '#a97c34');
  disc.addColorStop(1, '#4a3418');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.stroke();

  // 4 cross-drilled holes + one painted marker so spin is readable
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.vermilion;
  ctx.beginPath();
  ctx.arc(13, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Center cap
  ctx.fillStyle = '#0d0b12';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Speed marks around the coupler
  ctx.strokeStyle = 'rgba(243, 212, 133, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24);
    ctx.lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
    ctx.stroke();
  }

  ctx.restore();
}

/* ------------------------------------------------------------------ *
 * Valve wheel (mouse-driven control mechanism)
 * ------------------------------------------------------------------ */

export function drawValveWheel(ctx, rig, opts = {}) {
  const { cx, valve, radius: dialR } = getDialGeometry(rig);
  const { hovered = false, dragging = false, highContrast = false } = opts;
  const { x, y, r } = valve;
  const vr = r + 6;

  ctx.save();
  ctx.translate(x, y);

  // Mounting post from dial to valve
  ctx.strokeStyle = '#2a1f14';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, -dialR + 30);
  ctx.lineTo(0, -vr + 6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-3, -dialR + 30);
  ctx.lineTo(-3, -vr + 6);
  ctx.stroke();

  // Wheel rotation follows the valve value (0..100 → 0..~2.5 turns)
  const wheelAngle = (rig.valve / 100) * Math.PI * 5;
  ctx.save();
  ctx.rotate(wheelAngle);

  // Wheel rim
  const rim = ctx.createRadialGradient(-6, -8, 4, 0, 0, vr);
  rim.addColorStop(0, hovered ? '#f3d485' : '#c99b4f');
  rim.addColorStop(0.7, '#6b4d2a');
  rim.addColorStop(1, '#2a1f14');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(0, 0, vr, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = dragging
    ? PALETTE.cyanGlow
    : hovered
      ? PALETTE.goldLight
      : PALETTE.gold;
  ctx.lineWidth = dragging ? 3.5 : 2;
  ctx.beginPath();
  ctx.arc(0, 0, vr, 0, Math.PI * 2);
  ctx.stroke();

  // 6 spokes
  ctx.strokeStyle = 'rgba(20, 14, 8, 0.75)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (vr - 4), Math.sin(a) * (vr - 4));
    ctx.stroke();
  }
  // Spoke highlight
  ctx.strokeStyle = 'rgba(243, 212, 133, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
    ctx.lineTo(Math.cos(a) * (vr - 6), Math.sin(a) * (vr - 6));
    ctx.stroke();
  }
  // Hub
  ctx.fillStyle = '#0d0b12';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.goldLight;
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Valve percentage label
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.roundRect(-24, vr + 8, 48, 20, 4);
  ctx.fill();
  ctx.fillStyle = highContrast ? '#fff' : PALETTE.washiLight;
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.round(rig.valve)}%`, 0, vr + 19);

  ctx.restore();
}

/* ------------------------------------------------------------------ *
 * Ink spill overlay
 * ------------------------------------------------------------------ */

export function drawSpillBlot(ctx, rig, time = 0) {
  if (rig.spill <= 0) return;
  const { cx, cy, radius } = getDialGeometry(rig);
  const s = rig.spill;

  ctx.save();
  ctx.translate(cx, cy);

  // Organic blot made from overlapping circles
  const blobs = [
    [0, 0, 0.72],
    [-0.5, -0.3, 0.34],
    [0.52, 0.22, 0.4],
    [0.1, 0.55, 0.3],
    [0.3, -0.55, 0.22],
    [-0.42, 0.34, 0.26],
  ];
  const pulse = 1 + Math.sin(time * 3.2) * 0.02;

  ctx.globalAlpha = 0.55 + s * 0.4;
  for (const [dx, dy, size] of blobs) {
    const jitter = Math.sin(time * 2 + dx * 9) * 3;
    ctx.fillStyle = '#07060a';
    ctx.beginPath();
    ctx.arc(
      dx * radius * pulse + jitter,
      dy * radius * pulse,
      size * radius * (0.9 + s * 0.2),
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Wet sheen
  ctx.globalAlpha = 0.35 * s;
  ctx.fillStyle = PALETTE.cyanGlow;
  ctx.beginPath();
  ctx.arc(-radius * 0.18, -radius * 0.22, radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.22 * s;
  ctx.beginPath();
  ctx.arc(radius * 0.2, radius * 0.14, radius * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // "WIPE!" prompt
  const pulseA = 0.6 + 0.4 * Math.sin(time * 6);
  ctx.globalAlpha = pulseA;
  ctx.fillStyle = PALETTE.cyanGlow;
  ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WIPE!', 0, 0);

  // Drip
  ctx.globalAlpha = 0.45 * s;
  ctx.fillStyle = '#07060a';
  ctx.beginPath();
  ctx.ellipse(radius * 0.28, radius * 0.82 + Math.sin(time * 4) * 4, 7, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/* ------------------------------------------------------------------ *
 * Composite draw
 * ------------------------------------------------------------------ */

export function drawRig(ctx, rig, opts = {}) {
  const { time = 0, selected = false, highContrast = false, hovered = false, dragging = false } = opts;
  const { cx, cy, radius } = getDialGeometry(rig);

  // Selection ring
  if (selected) {
    ctx.save();
    ctx.strokeStyle = PALETTE.goldLight;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -time * 30;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Hover ring
  if (hovered && !selected) {
    ctx.save();
    ctx.strokeStyle = 'rgba(243, 212, 133, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawDial(ctx, rig, { highContrast });
  drawNeedle(ctx, rig, { time });
  drawShaftCoupler(ctx, rig, time);
  drawValveWheel(ctx, rig, { hovered, dragging, highContrast });
  drawSpillBlot(ctx, rig, time);

  // Name label
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.washiLight;
  ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(rig.label || `RIG ${rig.index + 1}`, cx, cy - radius - 22);
  ctx.restore();
}

export function drawRigHitAreas(ctx, rig) {
  const { cx, cy, radius, valve } = getDialGeometry(rig);
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 0, 255, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.arc(valve.x, valve.y, valve.r + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}