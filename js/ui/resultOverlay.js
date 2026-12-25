import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';

const STATE_CONFIG = {
  VICTORY: {
    kanji: '勝',
    title: 'ENGINE STABILIZED',
    subtitle: 'All flywheels locked in perfect calligraphy harmony.',
    accent: PALETTE.cyanGlow,
    glow: 'rgba(62, 198, 216, 0.28)',
  },
  PRESSURE_FAILURE: {
    kanji: '危',
    title: 'PRESSURE-CRITICAL FAILURE',
    subtitle: 'Central ink pressure breached safe containment limits.',
    accent: PALETTE.vermilionGlow,
    glow: 'rgba(214, 59, 47, 0.34)',
  },
  OVERSPEED_FAILURE: {
    kanji: '過',
    title: 'FLYWHEEL OVERSPEED FAILURE',
    subtitle: 'Rotational velocity exceeded mechanical redline tolerance.',
    accent: PALETTE.goldLight,
    glow: 'rgba(217, 164, 65, 0.32)',
  },
  STABILITY_FAILURE: {
    kanji: '敗',
    title: 'CONTAINMENT LOST',
    subtitle: 'Ink hazards overwhelmed the laboratory stabilizers.',
    accent: PALETTE.vermilionGlow,
    glow: 'rgba(214, 59, 47, 0.3)',
  },
};

/**
 * Animated anime-style Victory & Defeat result overlay with instant
 * Restart, Next Level (on victory), and Menu buttons.
 */
export class ResultOverlay {
  constructor() {
    this.active = false;
    this.type = 'VICTORY';
    this.time = 0;
    this.stats = { timeSec: 0, peakRpm: 0, pressure: 0 };
    this.showNext = false;

    this.buttons = {
      restart: { x: 430, y: 455, w: 195, h: 52, label: '↻ INSTANT RESTART' },
      next: { x: 655, y: 455, w: 195, h: 52, label: 'NEXT LEVEL ▶' },
      menu: { x: 540, y: 524, w: 200, h: 42, label: '← MAIN MENU' },
    };
  }

  show(type, stats = {}, showNext = false) {
    this.active = true;
    this.type = STATE_CONFIG[type] ? type : 'STABILITY_FAILURE';
    this.time = 0;
    this.stats = {
      timeSec: stats.timeSec ?? 0,
      peakRpm: stats.peakRpm ?? 0,
      pressure: stats.pressure ?? 0,
    };
    this.showNext = Boolean(showNext && this.type === 'VICTORY');
  }

  hide() {
    this.active = false;
  }

  update(dt) {
    if (!this.active) return;
    this.time += dt;
  }

  /**
   * Returns 'restart' | 'next' | 'menu' | null when clicked.
   */
  handleClick(px, py) {
    if (!this.active) return null;

    if (this._hit(px, py, this.buttons.restart)) return 'restart';
    if (this.showNext && this._hit(px, py, this.buttons.next)) return 'next';
    if (this._hit(px, py, this.buttons.menu)) return 'menu';
    return null;
  }

  _hit(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  render(ctx) {
    if (!this.active) return;

    const cfg = STATE_CONFIG[this.type];
    const ease = Math.min(1, this.time * 3.5);
    const scale = 0.88 + 0.12 * (1 - Math.pow(1 - ease, 3));

    ctx.save();
    // Backdrop fade
    ctx.fillStyle = `rgba(8, 6, 12, ${0.8 * ease})`;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Radial impact glow
    const grad = ctx.createRadialGradient(640, 340, 40, 640, 340, 380);
    grad.addColorStop(0, cfg.glow);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Animated result card
    ctx.translate(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.5);
    ctx.scale(scale, scale);
    ctx.translate(-VIRTUAL_WIDTH * 0.5, -VIRTUAL_HEIGHT * 0.5);

    ctx.fillStyle = 'rgba(20, 15, 26, 0.94)';
    ctx.strokeStyle = cfg.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(300, 145, 680, 445, 14);
    ctx.fill();
    ctx.stroke();

    // Kanji seal badge
    ctx.fillStyle = cfg.accent;
    ctx.beginPath();
    ctx.arc(640, 218, 40, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0d0912';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 40px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText(cfg.kanji, 640, 220);

    // Title & subtitle
    ctx.fillStyle = cfg.accent;
    ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(cfg.title, 640, 294);

    ctx.fillStyle = 'rgba(246, 239, 226, 0.78)';
    ctx.font = '500 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(cfg.subtitle, 640, 332);

    // Telemetry summary strip
    const statItems = [
      ['TIME', `${this.stats.timeSec.toFixed(1)}s`],
      ['PEAK RPM', `${Math.round(this.stats.peakRpm * 10000)}`],
      ['PRESSURE', `${Math.round(this.stats.pressure * 100)}%`],
    ];
    for (let i = 0; i < statItems.length; i++) {
      const sx = 430 + i * 210;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.roundRect(sx - 80, 368, 160, 62, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(246, 239, 226, 0.55)';
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(statItems[i][0], sx, 386);
      ctx.fillStyle = PALETTE.washiLight;
      ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(statItems[i][1], sx, 412);
    }

    // Buttons
    const restartRect = this.showNext
      ? this.buttons.restart
      : { x: 525, y: 455, w: 230, h: 52, label: this.buttons.restart.label };
    this._drawButton(ctx, restartRect, cfg.accent, '#0d0912');

    if (this.showNext) {
      this._drawButton(ctx, this.buttons.next, PALETTE.goldLight, '#0d0912');
    }

    this._drawButton(ctx, this.buttons.menu, 'rgba(255,255,255,0.1)', PALETTE.washiLight);
    ctx.restore();
  }

  _drawButton(ctx, r, bg, fg) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(r.label, r.x + r.w * 0.5, r.y + r.h * 0.5);
  }
}
