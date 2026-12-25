import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';

/**
 * Reusable, polished anime-style HUD renderer for Calligraphy Tachometer.
 *
 * Expected `state` fields (all optional with sensible defaults):
 * - time: number (elapsed animation time in seconds)
 * - levelName: string
 * - objective: string
 * - syncProgress: number (0..1)
 * - pressure: number (0..1)
 * - timer: number (seconds)
 * - health: number (0..1)
 * - failed: boolean
 * - hazardText: string (empty when no active warning)
 * - flywheels: Array<{ id: string, rpm: number (0..1), redline?: number (0..1) }>
 * - instructions: string
 */
export function renderAnimeHUD(ctx, state = {}) {
  const {
    time = 0,
    levelName = 'FORBIDDEN INK LAB',
    objective = 'Synchronize flywheels inside target band',
    syncProgress = 0,
    pressure = 0.42,
    timer = 0,
    health = 1,
    failed = false,
    hazardText = '',
    flywheels = [
      { id: 'α', rpm: 0.45, redline: 0.8 },
      { id: 'β', rpm: 0.58, redline: 0.8 },
      { id: 'γ', rpm: 0.72, redline: 0.78 },
      { id: 'δ', rpm: 0.41, redline: 0.8 },
      { id: 'ε', rpm: 0.64, redline: 0.8 },
    ],
    instructions = 'TOP: +RPM  •  BOT: -RPM  •  DRAG: SEAL  •  R: RESTART  •  ESC: MENU',
  } = state;

  ctx.save();
  _renderCentralPressure(ctx, pressure, time);
  _renderFlywheelPanel(ctx, flywheels, time);
  _renderObjectiveCard(ctx, levelName, objective, syncProgress, timer);
  _renderHealthBar(ctx, health, failed, time);
  _renderInstructionsBar(ctx, instructions);
  if (hazardText) {
    _renderHazardBanner(ctx, hazardText, time);
  }
  ctx.restore();
}

function _formatTimer(sec) {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = Math.floor(s % 60);
  const tenths = Math.floor((s % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}.${tenths}`;
}

function _renderCentralPressure(ctx, pressure, time) {
  const p = Math.max(0, Math.min(1, pressure));
  const cx = VIRTUAL_WIDTH * 0.5;
  const cy = 54;
  const danger = p >= 0.8;
  const warn = p >= 0.6;
  const accent = danger ? PALETTE.vermilionGlow : warn ? PALETTE.goldLight : PALETTE.cyanGlow;
  const pulse = danger ? 0.65 + 0.35 * Math.sin(time * 14) : 1;

  // Angled top-center pressure housing
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(14, 10, 20, 0.88)';
  ctx.strokeStyle = accent;
  ctx.globalAlpha = pulse;
  ctx.lineWidth = danger ? 2.8 : 2;
  ctx.beginPath();
  ctx.moveTo(-118, -34);
  ctx.lineTo(118, -34);
  ctx.lineTo(100, 28);
  ctx.lineTo(-100, 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pressure percentage readout
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = '900 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${Math.round(p * 100)}%`, 0, -6);

  ctx.fillStyle = 'rgba(246, 239, 226, 0.72)';
  ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(danger ? 'CRITICAL PRESSURE' : 'CENTRAL PRESSURE', 0, 15);
  ctx.restore();
}

function _renderFlywheelPanel(ctx, flywheels, time) {
  const x = 22;
  const y = 96;
  const w = 186;
  const rowH = 30;
  const h = 34 + flywheels.length * rowH;

  ctx.save();
  ctx.fillStyle = 'rgba(14, 10, 20, 0.82)';
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.goldLight;
  ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FLYWHEEL SPEEDS', x + 12, y + 18);

  flywheels.forEach((fw, i) => {
    const ry = y + 32 + i * rowH;
    const redline = fw.redline ?? 0.8;
    const rpm = Math.max(0, Math.min(1, fw.rpm));
    const over = rpm >= redline;
    const barX = x + 36;
    const barW = 94;

    ctx.fillStyle = over ? PALETTE.vermilionGlow : PALETTE.washiLight;
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(fw.id, x + 12, ry + 11);

    // Track
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(barX, ry + 3, barW, 10);

    // Fill
    ctx.fillStyle = over
      ? Math.sin(time * 16) > 0
        ? PALETTE.vermilionGlow
        : PALETTE.vermilion
      : PALETTE.cyanGlow;
    ctx.fillRect(barX, ry + 3, barW * rpm, 10);

    // Redline tick mark
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.fillRect(barX + barW * redline - 1, ry, 2, 16);

    // Numeric %
    ctx.textAlign = 'right';
    ctx.fillStyle = over ? PALETTE.vermilionGlow : 'rgba(246, 239, 226, 0.85)';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${Math.round(rpm * 100)}%`, x + w - 10, ry + 11);
  });
  ctx.restore();
}

function _renderObjectiveCard(ctx, levelName, objective, syncProgress, timer) {
  const w = 286;
  const h = 92;
  const x = VIRTUAL_WIDTH - w - 22;
  const y = 20;

  ctx.save();
  ctx.fillStyle = 'rgba(14, 10, 20, 0.84)';
  ctx.strokeStyle = 'rgba(62, 198, 216, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  // Level name & timer
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.goldLight;
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(levelName, x + 14, y + 20);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.cyanGlow;
  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(_formatTimer(timer), x + w - 14, y + 20);

  // Objective line
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(246, 239, 226, 0.8)';
  ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(objective.slice(0, 44), x + 14, y + 44);

  // Sync progress bar
  const pbX = x + 14;
  const pbY = y + 60;
  const pbW = w - 28;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(pbX, pbY, pbW, 10);
  ctx.fillStyle = PALETTE.cyanGlow;
  ctx.fillRect(pbX, pbY, pbW * Math.max(0, Math.min(1, syncProgress)), 10);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.washiLight;
  ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`SYNC ${Math.round(syncProgress * 100)}%`, x + w - 14, y + 84);
  ctx.restore();
}

function _renderHealthBar(ctx, health, failed, time) {
  const hp = Math.max(0, Math.min(1, health));
  const x = 22;
  const y = VIRTUAL_HEIGHT - 56;
  const w = 230;

  const statusText = failed ? 'FAILED' : hp < 0.3 ? 'CRITICAL' : hp < 0.6 ? 'CAUTION' : 'STABLE';
  const color = failed || hp < 0.3 ? PALETTE.vermilionGlow : hp < 0.6 ? PALETTE.goldLight : PALETTE.cyanGlow;

  ctx.save();
  ctx.fillStyle = 'rgba(14, 10, 20, 0.86)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 38, 6);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`INTEGRITY • ${statusText}`, x + 12, y + 14);

  const segments = 10;
  const segW = (w - 24 - (segments - 1) * 3) / segments;
  for (let i = 0; i < segments; i++) {
    const filled = i / segments < hp && !failed;
    ctx.fillStyle = filled ? color : 'rgba(255, 255, 255, 0.12)';
    if (filled && hp < 0.3 && Math.sin(time * 14 + i) < 0) {
      ctx.fillStyle = PALETTE.vermilion;
    }
    ctx.fillRect(x + 12 + i * (segW + 3), y + 21, segW, 9);
  }
  ctx.restore();
}

function _renderInstructionsBar(ctx, text) {
  ctx.save();
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  const metrics = ctx.measureText(text);
  const w = Math.min(540, metrics.width + 28);
  const x = VIRTUAL_WIDTH - w - 22;
  const y = VIRTUAL_HEIGHT - 44;

  ctx.fillStyle = 'rgba(14, 10, 20, 0.78)';
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 26, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(246, 239, 226, 0.8)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w * 0.5, y + 13);
  ctx.restore();
}

function _renderHazardBanner(ctx, text, time) {
  const pulse = 0.72 + 0.28 * Math.sin(time * 14);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = 'rgba(214, 59, 47, 0.9)';
  ctx.beginPath();
  ctx.moveTo(VIRTUAL_WIDTH * 0.5 - 200, 96);
  ctx.lineTo(VIRTUAL_WIDTH * 0.5 + 210, 96);
  ctx.lineTo(VIRTUAL_WIDTH * 0.5 + 196, 128);
  ctx.lineTo(VIRTUAL_WIDTH * 0.5 - 214, 128);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.washiLight;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`⚠ ${text}`, VIRTUAL_WIDTH * 0.5 - 2, 112);
  ctx.restore();
}
