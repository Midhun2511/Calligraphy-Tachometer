import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';

/**
 * Renders an animated washi parchment background layered with interlocking
 * steampunk mechanical gears, riveted brass pipes, and rising steam puffs.
 */
export class SteampunkEnvironment {
  constructor() {
    this.time = 0;

    // Interlocking brass & iron gear definitions
    this.gears = [
      { x: 110, y: 120, r: 95, teeth: 14, speed: 0.28, color: '#9c7238', rim: '#c99b4f', alpha: 0.32 },
      { x: 245, y: 215, r: 62, teeth: 10, speed: -0.42, color: '#6b4d2a', rim: '#b5843f', alpha: 0.36 },
      { x: 1170, y: 150, r: 110, teeth: 16, speed: -0.22, color: '#8a6230', rim: '#d9a441', alpha: 0.28 },
      { x: 1060, y: 295, r: 58, teeth: 9, speed: 0.45, color: '#594230', rim: '#b88642', alpha: 0.34 },
      { x: 140, y: 615, r: 125, teeth: 18, speed: 0.18, color: '#5e4328', rim: '#c29248', alpha: 0.25 },
      { x: 1165, y: 600, r: 135, teeth: 20, speed: -0.16, color: '#7a562d', rim: '#d9a441', alpha: 0.26 },
      { x: 640, y: 315, r: 235, teeth: 28, speed: 0.08, color: '#403229', rim: '#9a7138', alpha: 0.16 },
    ];

    // Drifting parchment dust & steam puffs
    this.steamPuffs = [];
    for (let i = 0; i < 16; i++) {
      this.steamPuffs.push({
        x: Math.random() < 0.5 ? Math.random() * 220 : VIRTUAL_WIDTH - Math.random() * 220,
        y: Math.random() * VIRTUAL_HEIGHT,
        r: 18 + Math.random() * 44,
        speedY: 16 + Math.random() * 26,
        speedX: (Math.random() - 0.5) * 18,
        alpha: 0.06 + Math.random() * 0.1,
      });
    }

    // Subtle animated parchment fiber lines
    this.fibers = [];
    for (let i = 0; i < 24; i++) {
      this.fibers.push({
        x: Math.random() * VIRTUAL_WIDTH,
        y: Math.random() * VIRTUAL_HEIGHT,
        len: 40 + Math.random() * 140,
        angle: (Math.random() - 0.5) * 0.5,
        alpha: 0.04 + Math.random() * 0.06,
      });
    }
  }

  update(dt, rpmBoost = 0) {
    this.time += dt * (1 + rpmBoost * 1.4);

    for (const s of this.steamPuffs) {
      s.y -= s.speedY * dt;
      s.x += (s.speedX + Math.sin(this.time * 0.8 + s.r) * 8) * dt;
      if (s.y + s.r < -20) {
        s.y = VIRTUAL_HEIGHT + s.r + 10;
        s.x = Math.random() < 0.5 ? Math.random() * 240 : VIRTUAL_WIDTH - Math.random() * 240;
      }
    }
  }

  render(ctx, theme = 'dark') {
    this._renderParchmentBase(ctx, theme);
    this._renderPipes(ctx, theme);
    this._renderGears(ctx, theme);
    this._renderSteam(ctx, theme);
    this._renderFrameRivets(ctx, theme);
  }

  _renderParchmentBase(ctx, theme) {
    const grad = ctx.createRadialGradient(
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.42,
      60,
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.5,
      860
    );

    if (theme === 'parchment') {
      grad.addColorStop(0, PALETTE.washiLight);
      grad.addColorStop(0.65, PALETTE.washiWarm);
      grad.addColorStop(1, '#cbb692');
    } else {
      grad.addColorStop(0, '#2a2230');
      grad.addColorStop(0.55, '#1d1724');
      grad.addColorStop(1, '#100d15');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Subtle animated parchment grain lines
    ctx.save();
    for (const f of this.fibers) {
      const shimmer = 0.75 + 0.25 * Math.sin(this.time * 0.9 + f.x * 0.01);
      ctx.strokeStyle =
        theme === 'parchment'
          ? `rgba(110, 82, 48, ${f.alpha * shimmer})`
          : `rgba(217, 164, 65, ${f.alpha * shimmer})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(f.x + Math.cos(f.angle) * f.len, f.y + Math.sin(f.angle) * f.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderPipes(ctx, theme) {
    ctx.save();
    const pipeColor = theme === 'parchment' ? 'rgba(92, 66, 38, 0.28)' : 'rgba(138, 98, 48, 0.35)';
    const highlight = theme === 'parchment' ? 'rgba(217, 164, 65, 0.28)' : 'rgba(243, 212, 133, 0.2)';

    // Left vertical brass pipe
    ctx.fillStyle = pipeColor;
    ctx.fillRect(46, 0, 22, VIRTUAL_HEIGHT);
    ctx.fillStyle = highlight;
    ctx.fillRect(51, 0, 5, VIRTUAL_HEIGHT);

    // Right vertical brass pipe
    ctx.fillStyle = pipeColor;
    ctx.fillRect(VIRTUAL_WIDTH - 68, 0, 22, VIRTUAL_HEIGHT);
    ctx.fillStyle = highlight;
    ctx.fillRect(VIRTUAL_WIDTH - 63, 0, 5, VIRTUAL_HEIGHT);

    // Horizontal top pipe beam
    ctx.fillStyle = pipeColor;
    ctx.fillRect(0, 44, VIRTUAL_WIDTH, 14);
    ctx.fillStyle = highlight;
    ctx.fillRect(0, 47, VIRTUAL_WIDTH, 3);

    // Pipe flange joints
    ctx.fillStyle = theme === 'parchment' ? 'rgba(72, 50, 28, 0.42)' : 'rgba(217, 164, 65, 0.4)';
    for (let y = 110; y < VIRTUAL_HEIGHT; y += 160) {
      ctx.fillRect(38, y, 38, 10);
      ctx.fillRect(VIRTUAL_WIDTH - 76, y, 38, 10);
    }
    ctx.restore();
  }

  _renderGears(ctx, theme) {
    ctx.save();
    for (const g of this.gears) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(this.time * g.speed);
      ctx.globalAlpha = theme === 'parchment' ? g.alpha * 0.85 : g.alpha;

      // Gear teeth path
      const outer = g.r + 12;
      const inner = g.r - 4;
      ctx.fillStyle = g.color;
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < g.teeth; i++) {
        const a0 = (i / g.teeth) * Math.PI * 2;
        const step = (Math.PI * 2) / g.teeth;
        ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
        ctx.lineTo(Math.cos(a0 + step * 0.16) * outer, Math.sin(a0 + step * 0.16) * outer);
        ctx.lineTo(Math.cos(a0 + step * 0.46) * outer, Math.sin(a0 + step * 0.46) * outer);
        ctx.lineTo(Math.cos(a0 + step * 0.62) * inner, Math.sin(a0 + step * 0.62) * inner);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner cutout ring
      ctx.beginPath();
      ctx.arc(0, 0, g.r * 0.68, 0, Math.PI * 2);
      ctx.stroke();

      // Spokes
      ctx.lineWidth = Math.max(4, g.r * 0.09);
      for (let i = 0; i < 4; i++) {
        const sa = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(sa) * g.r * 0.2, Math.sin(sa) * g.r * 0.2);
        ctx.lineTo(Math.cos(sa) * g.r * 0.68, Math.sin(sa) * g.r * 0.68);
        ctx.stroke();
      }

      // Hub
      ctx.fillStyle = g.rim;
      ctx.beginPath();
      ctx.arc(0, 0, g.r * 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  _renderSteam(ctx, theme) {
    ctx.save();
    for (const s of this.steamPuffs) {
      const sg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      if (theme === 'parchment') {
        sg.addColorStop(0, `rgba(255, 250, 240, ${s.alpha * 1.3})`);
        sg.addColorStop(1, 'rgba(255, 250, 240, 0)');
      } else {
        sg.addColorStop(0, `rgba(243, 212, 133, ${s.alpha * 0.9})`);
        sg.addColorStop(1, 'rgba(243, 212, 133, 0)');
      }
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderFrameRivets(ctx, theme) {
    ctx.save();
    ctx.strokeStyle = theme === 'parchment' ? 'rgba(90, 62, 34, 0.35)' : 'rgba(217, 164, 65, 0.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, VIRTUAL_WIDTH - 48, VIRTUAL_HEIGHT - 48);

    // Corner brass rivets
    const corners = [
      [34, 34],
      [VIRTUAL_WIDTH - 34, 34],
      [34, VIRTUAL_HEIGHT - 34],
      [VIRTUAL_WIDTH - 34, VIRTUAL_HEIGHT - 34],
    ];
    ctx.fillStyle = theme === 'parchment' ? '#8c6230' : PALETTE.goldLight;
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
