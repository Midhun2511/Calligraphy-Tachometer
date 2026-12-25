import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { MagicInkEffects } from '../magicInk.js';
import { ParticleSystem } from '../particles.js';

/**
 * The Forbidden Ink Laboratory — playable atmospheric stage featuring:
 * - Dark weathered parchment environment with intimidating lighting & ink mist
 * - Five mechanically coupled flywheels linked by drive belts & torque ratios
 * - Bubbling dangerous ink reservoirs in pressurized glass vats
 * - Mechanical obstacles (oscillating pistons & sweeping press arms)
 * - Interactive tachometer surge: drag/hold to paint ink surges & test RPM load
 */
export class ForbiddenInkLaboratory {
  constructor(onBackToMenu) {
    this.onBackToMenu = onBackToMenu;
    this.magicInk = new MagicInkEffects();
    this.particles = new ParticleSystem();

    this.time = 0;
    this.driveAngle = 0;
    this.rpm = 0.35; // 0..1
    this.targetRpm = 0.35;
    this.dangerFlash = 0;
    this.shake = 0;

    // Five coupled flywheels linked by gear/belt ratios
    // Ratio is negative when counter-rotating
    this.flywheels = [
      { id: 'α', x: 240, y: 265, r: 96, teeth: 18, ratio: 1.0, color: '#3b2b20', rim: '#c99b4f', core: '#ff6352' },
      { id: 'β', x: 430, y: 225, r: 70, teeth: 13, ratio: -1.38, color: '#2b2220', rim: '#a87d43', core: '#d9a441' },
      { id: 'γ', x: 640, y: 315, r: 126, teeth: 24, ratio: 0.76, color: '#22181c', rim: '#d63b2f', core: '#ff6352' },
      { id: 'δ', x: 855, y: 220, r: 74, teeth: 14, ratio: -1.3, color: '#2b2220', rim: '#a87d43', core: '#3ec6d8' },
      { id: 'ε', x: 1050, y: 270, r: 92, teeth: 17, ratio: 1.04, color: '#3b2b20', rim: '#c99b4f', core: '#ff6352' },
    ];

    // Dangerous pressurized ink reservoirs along the lower chamber
    this.reservoirs = [
      { x: 155, y: 470, w: 130, h: 205, level: 0.78, color: '#d63b2f', glow: 'rgba(214,59,47,0.45)', label: 'VAT-01' },
      { x: 350, y: 505, w: 105, h: 170, level: 0.64, color: '#1b1426', glow: 'rgba(62,198,216,0.32)', label: 'VAT-02' },
      { x: 825, y: 505, w: 105, h: 170, level: 0.72, color: '#1b1426', glow: 'rgba(62,198,216,0.32)', label: 'VAT-03' },
      { x: 995, y: 470, w: 130, h: 205, level: 0.86, color: '#d63b2f', glow: 'rgba(214,59,47,0.45)', label: 'VAT-04' },
    ];

    // Bubbles inside the reservoirs
    this.bubbles = [];
    for (let i = 0; i < 28; i++) {
      const vat = this.reservoirs[i % this.reservoirs.length];
      this.bubbles.push({
        vatIndex: i % this.reservoirs.length,
        rx: 0.16 + Math.random() * 0.68,
        ry: Math.random(),
        r: 3 + Math.random() * 6,
        speed: 0.22 + Math.random() * 0.4,
      });
    }

    // Mechanical piston obstacles
    this.pistons = [
      { x: 520, baseY: 505, w: 46, h: 170, phase: 0, amp: 58 },
      { x: 617, baseY: 485, w: 46, h: 190, phase: Math.PI * 0.65, amp: 70 },
      { x: 714, baseY: 505, w: 46, h: 170, phase: Math.PI * 1.3, amp: 58 },
    ];

    // Dark parchment ink stains & cracks
    this.stains = [];
    for (let i = 0; i < 16; i++) {
      this.stains.push({
        x: Math.random() * VIRTUAL_WIDTH,
        y: Math.random() * VIRTUAL_HEIGHT,
        r: 30 + Math.random() * 95,
        alpha: 0.08 + Math.random() * 0.14,
      });
    }

    this.backBtn = { x: 28, y: 24, w: 120, h: 38 };
    this.strokes = [];
    this.currentStroke = null;
  }

  enter() {
    this.time = 0;
    this.rpm = 0.35;
    this.targetRpm = 0.35;
    this.strokes = [];
    this.currentStroke = null;
    this.shake = 0;
  }

  update(dt, input) {
    this.time += dt;
    const p = input.pointer;

    if (input.wasKeyJustPressed('Escape')) {
      this.onBackToMenu();
      return;
    }

    if (p.justPressed && p.x >= this.backBtn.x && p.x <= this.backBtn.x + this.backBtn.w && p.y >= this.backBtn.y && p.y <= this.backBtn.y + this.backBtn.h) {
      this.onBackToMenu();
      return;
    }

    // Dragging across the lab injects energy into the coupled flywheels
    if (p.justPressed) {
      this.currentStroke = { points: [{ x: p.x, y: p.y, w: 10 }], alpha: 1 };
      this.strokes.push(this.currentStroke);
      this.magicInk.triggerBurst(p.x, p.y, PALETTE.vermilionGlow);
      this.particles.emitInkBurst(p.x, p.y, 10, PALETTE.vermilion);
    }

    if (p.down && this.currentStroke) {
      if (p.speed > 1.2) {
        this.currentStroke.points.push({ x: p.x, y: p.y, w: Math.max(3, Math.min(18, 16 - p.speed * 0.15)) });
        if (this.currentStroke.points.length > 70) this.currentStroke.points.shift();
        const boost = Math.min(1, p.speed / 30);
        this.targetRpm = Math.min(1, Math.max(this.targetRpm, 0.35 + boost * 0.65));
      }
    }

    if (p.justReleased) {
      this.currentStroke = null;
    }

    // Fade old strokes
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      if (this.strokes[i] !== this.currentStroke) {
        this.strokes[i].alpha -= dt * 0.3;
        if (this.strokes[i].alpha <= 0) this.strokes.splice(i, 1);
      }
    }

    // Smooth RPM decay & flywheel drive
    this.targetRpm = Math.max(0.28, this.targetRpm - dt * 0.18);
    this.rpm += (this.targetRpm - this.rpm) * Math.min(1, dt * 4.5);
    this.driveAngle += dt * (0.65 + this.rpm * 3.1);

    // Intimidating danger pulse when RPM enters redline
    if (this.rpm > 0.72) {
      this.dangerFlash = 0.5 + 0.5 * Math.sin(this.time * 12);
      this.shake = (this.rpm - 0.72) * 14;
    } else {
      this.dangerFlash *= 0.9;
      this.shake *= 0.85;
    }

    // Update reservoir bubbles
    for (const b of this.bubbles) {
      b.ry -= b.speed * (0.8 + this.rpm * 1.4) * dt;
      if (b.ry < 0) b.ry = 1;
    }

    this.magicInk.update(dt);
    this.particles.update(dt, this.rpm * 1.6);
  }

  render(ctx) {
    ctx.save();
    if (this.shake > 0.3) {
      ctx.translate(
        (Math.random() - 0.5) * this.shake,
        (Math.random() - 0.5) * this.shake
      );
    }

    this._renderDarkParchment(ctx);
    this._renderDriveBelts(ctx);
    this._renderFlywheels(ctx);
    this._renderCatwalkAndPistons(ctx);
    this._renderReservoirs(ctx);
    this._renderBrushStrokes(ctx);
    this._renderAtmosphereOverlay(ctx);
    this._renderHUD(ctx);

    this.magicInk.renderWisps(ctx);
    this.magicInk.renderBursts(ctx);
    this.particles.renderSparks(ctx);
    ctx.restore();
  }

  _renderDarkParchment(ctx) {
    // Weathered dark parchment base
    const grad = ctx.createRadialGradient(
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.36,
      70,
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.5,
      820
    );
    grad.addColorStop(0, '#302521');
    grad.addColorStop(0.52, '#1d161a');
    grad.addColorStop(1, '#0d0a0f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Aged ink blotches & parchment texture
    ctx.save();
    for (const s of this.stains) {
      const sg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      sg.addColorStop(0, `rgba(8, 6, 10, ${s.alpha})`);
      sg.addColorStop(1, 'rgba(8, 6, 10, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Arcane laboratory blueprint grid
    ctx.save();
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < VIRTUAL_WIDTH; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIRTUAL_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y < VIRTUAL_HEIGHT; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIRTUAL_WIDTH, y);
      ctx.stroke();
    }
    ctx.restore();

    // Giant central rune warning circle behind main flywheel
    this.magicInk.renderRuneCircle(ctx, 640, 315, 195, PALETTE.vermilionGlow, 0.16 + this.rpm * 0.16);
  }

  _renderDriveBelts(ctx) {
    ctx.save();
    ctx.strokeStyle = '#3d2c22';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    for (let i = 0; i < this.flywheels.length - 1; i++) {
      const a = this.flywheels[i];
      const b = this.flywheels[i + 1];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Animated dashed brass chain highlight
      ctx.save();
      ctx.strokeStyle = '#b5843f';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 12]);
      ctx.lineDashOffset = -this.driveAngle * 38;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  _renderFlywheels(ctx) {
    for (const fw of this.flywheels) {
      ctx.save();
      ctx.translate(fw.x, fw.y);
      ctx.rotate(this.driveAngle * fw.ratio);

      // Outer teeth
      const outer = fw.r + 13;
      const inner = fw.r - 4;
      ctx.fillStyle = fw.color;
      ctx.strokeStyle = fw.rim;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < fw.teeth; i++) {
        const a0 = (i / fw.teeth) * Math.PI * 2;
        const step = (Math.PI * 2) / fw.teeth;
        ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
        ctx.lineTo(Math.cos(a0 + step * 0.18) * outer, Math.sin(a0 + step * 0.18) * outer);
        ctx.lineTo(Math.cos(a0 + step * 0.48) * outer, Math.sin(a0 + step * 0.48) * outer);
        ctx.lineTo(Math.cos(a0 + step * 0.64) * inner, Math.sin(a0 + step * 0.64) * inner);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner structural ring
      ctx.beginPath();
      ctx.arc(0, 0, fw.r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      // Heavy spokes
      ctx.lineWidth = Math.max(6, fw.r * 0.1);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * fw.r * 0.22, Math.sin(a) * fw.r * 0.22);
        ctx.lineTo(Math.cos(a) * fw.r * 0.72, Math.sin(a) * fw.r * 0.72);
        ctx.stroke();
      }

      // Glowing core hub
      ctx.fillStyle = '#181216';
      ctx.beginPath();
      ctx.arc(0, 0, fw.r * 0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = fw.core;
      ctx.shadowColor = fw.core;
      ctx.shadowBlur = 12 + this.rpm * 14;
      ctx.beginPath();
      ctx.arc(0, 0, fw.r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.restore();

      // Static Greek label badge underneath flywheel
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(243, 212, 133, 0.75)';
      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`FLYWHEEL ${fw.id}`, fw.x, fw.y + fw.r + 30);
      ctx.restore();
    }
  }

  _renderCatwalkAndPistons(ctx) {
    // Oscillating mechanical press pistons in center hazard zone
    for (const ps of this.pistons) {
      const offset = Math.sin(this.driveAngle * 1.4 + ps.phase) * ps.amp;
      const topY = ps.baseY - offset;

      // Piston shaft
      ctx.fillStyle = '#473934';
      ctx.fillRect(ps.x + 12, topY + 26, ps.w - 24, VIRTUAL_HEIGHT - topY);

      // Heavy iron hammer head
      ctx.fillStyle = '#251e22';
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.fillRect(ps.x, topY, ps.w, 34);
      ctx.strokeRect(ps.x, topY, ps.w, 34);

      // Caution stripe band
      ctx.fillStyle = PALETTE.vermilion;
      ctx.fillRect(ps.x + 4, topY + 22, ps.w - 8, 7);
    }

    // Iron floor catwalk across bottom
    ctx.fillStyle = '#141016';
    ctx.fillRect(0, VIRTUAL_HEIGHT - 44, VIRTUAL_WIDTH, 44);
    ctx.fillStyle = 'rgba(217, 164, 65, 0.35)';
    ctx.fillRect(0, VIRTUAL_HEIGHT - 44, VIRTUAL_WIDTH, 3);
  }

  _renderReservoirs(ctx) {
    for (let i = 0; i < this.reservoirs.length; i++) {
      const vat = this.reservoirs[i];

      // Ambient danger glow behind vat
      const glow = ctx.createRadialGradient(
        vat.x + vat.w * 0.5,
        vat.y + vat.h * 0.5,
        20,
        vat.x + vat.w * 0.5,
        vat.y + vat.h * 0.5,
        vat.w * 1.25
      );
      glow.addColorStop(0, vat.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(vat.x - 40, vat.y - 40, vat.w + 80, vat.h + 80);

      // Glass chamber back
      ctx.fillStyle = 'rgba(18, 14, 22, 0.85)';
      ctx.beginPath();
      ctx.roundRect(vat.x, vat.y, vat.w, vat.h, 12);
      ctx.fill();

      // Liquid ink level with wave motion
      const liquidHeight = vat.h * vat.level;
      const surfaceY = vat.y + vat.h - liquidHeight;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(vat.x + 4, vat.y + 4, vat.w - 8, vat.h - 8, 9);
      ctx.clip();

      ctx.fillStyle = vat.color;
      ctx.beginPath();
      ctx.moveTo(vat.x, vat.y + vat.h);
      for (let sx = 0; sx <= vat.w; sx += 12) {
        const wave = Math.sin(this.time * 4.5 + sx * 0.08 + i) * (4 + this.rpm * 6);
        ctx.lineTo(vat.x + sx, surfaceY + wave);
      }
      ctx.lineTo(vat.x + vat.w, vat.y + vat.h);
      ctx.closePath();
      ctx.fill();

      // Rising ink bubbles
      ctx.fillStyle = 'rgba(255, 225, 210, 0.45)';
      for (const b of this.bubbles) {
        if (b.vatIndex !== i) continue;
        const bx = vat.x + b.rx * vat.w;
        const by = surfaceY + b.ry * (liquidHeight - 10);
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Brass end-caps & frame
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(vat.x, vat.y, vat.w, vat.h, 12);
      ctx.stroke();

      ctx.fillStyle = '#5c4125';
      ctx.fillRect(vat.x - 6, vat.y - 10, vat.w + 12, 16);
      ctx.fillRect(vat.x - 6, vat.y + vat.h - 8, vat.w + 12, 16);

      // Label
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.washiLight;
      ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(vat.label, vat.x + vat.w * 0.5, vat.y + vat.h + 24);
    }
  }

  _renderBrushStrokes(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of this.strokes) {
      if (s.points.length < 2) continue;
      ctx.globalAlpha = s.alpha * 0.85;
      ctx.strokeStyle = PALETTE.vermilionGlow;
      for (let i = 1; i < s.points.length; i++) {
        const a = s.points[i - 1];
        const b = s.points[i];
        ctx.lineWidth = b.w;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _renderAtmosphereOverlay(ctx) {
    // Threatening redline vignette pulse
    if (this.dangerFlash > 0.02) {
      ctx.save();
      ctx.strokeStyle = `rgba(214, 59, 47, ${this.dangerFlash * 0.48})`;
      ctx.lineWidth = 34;
      ctx.strokeRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      ctx.restore();
    }

    // Subtle dark corner vignette
    const vig = ctx.createRadialGradient(
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.45,
      260,
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.5,
      780
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }

  _renderHUD(ctx) {
    // Back button
    ctx.save();
    ctx.fillStyle = 'rgba(20, 15, 24, 0.86)';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(this.backBtn.x, this.backBtn.y, this.backBtn.w, this.backBtn.h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.washiLight;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('← MENU (ESC)', this.backBtn.x + this.backBtn.w * 0.5, this.backBtn.y + this.backBtn.h * 0.5);

    // Location header
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('RESTRICTED SECTOR // 禁墨研究所', VIRTUAL_WIDTH * 0.5, 36);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '900 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('FORBIDDEN INK LABORATORY', VIRTUAL_WIDTH * 0.5, 66);

    // RPM Pressure readout (top right)
    ctx.textAlign = 'right';
    ctx.fillStyle = this.rpm > 0.72 ? PALETTE.vermilionGlow : PALETTE.goldLight;
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${Math.floor(this.rpm * 10000)} RPM`, VIRTUAL_WIDTH - 32, 46);
    ctx.fillStyle = 'rgba(246, 239, 226, 0.68)';
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('DRAG TO SURGE FLYWHEELS', VIRTUAL_WIDTH - 32, 66);
    ctx.restore();
  }
}
