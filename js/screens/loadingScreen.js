import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE, LOADING_TIPS } from '../config.js';
import { ParticleSystem } from '../effects/particles.js';

/**
 * Playable anime-inspired loading screen.
 * Players can drag across the washi canvas to paint calligraphy strokes,
 * rev the tachometer needle, and charge the loading gauge faster.
 */
export class LoadingScreen {
  constructor(onReady) {
    this.onReady = onReady;
    this.particles = new ParticleSystem();

    this.progress = 0; // 0..1
    this.rpm = 0; // 0..1
    this.targetRpm = 0.12;
    this.time = 0;
    this.tipIndex = 0;
    this.tipTimer = 0;
    this.ready = false;
    this.strokeCount = 0;

    // Persistent fading brushstroke segments
    this.strokes = [];
    this.currentStroke = null;
  }

  enter() {
    this.progress = 0;
    this.rpm = 0;
    this.targetRpm = 0.1;
    this.ready = false;
    this.strokes = [];
    this.currentStroke = null;
    this.strokeCount = 0;
  }

  update(dt, input) {
    this.time += dt;
    this.tipTimer += dt;
    if (this.tipTimer > 3.2) {
      this.tipTimer = 0;
      this.tipIndex = (this.tipIndex + 1) % LOADING_TIPS.length;
    }

    const p = input.pointer;

    // Start new brush stroke
    if (p.justPressed) {
      if (this.ready) {
        this.onReady();
        return;
      }
      this.currentStroke = {
        points: [{ x: p.x, y: p.y, w: 12 }],
        alpha: 1,
        hue: this.strokeCount % 3 === 0 ? PALETTE.vermilion : PALETTE.inkDeep,
      };
      this.strokes.push(this.currentStroke);
      this.strokeCount++;
      this.particles.emitInkBurst(p.x, p.y, 7, this.currentStroke.hue);
    }

    // Continue stroke & rev up tachometer
    if (p.down && this.currentStroke) {
      const speed = p.speed;
      if (speed > 1.2) {
        const dynamicWidth = Math.max(3, Math.min(20, 18 - speed * 0.18));
        this.currentStroke.points.push({ x: p.x, y: p.y, w: dynamicWidth });
        if (this.currentStroke.points.length > 90) {
          this.currentStroke.points.shift();
        }
        const boost = Math.min(1, speed / 34);
        this.targetRpm = Math.min(1, Math.max(this.targetRpm, 0.25 + boost * 0.75));
        this.progress = Math.min(1, this.progress + dt * (0.14 + boost * 0.26));

        if (speed > 14 && Math.random() < 0.45) {
          this.particles.emitInkBurst(p.x, p.y, 2, this.currentStroke.hue);
        }
      }
    }

    if (p.justReleased) {
      this.currentStroke = null;
    }

    // Keyboard shortcut to advance once loaded
    if (this.ready && (input.wasKeyJustPressed('Space') || input.wasKeyJustPressed('Enter'))) {
      this.onReady();
      return;
    }

    // Gentle passive loading & RPM decay
    if (!this.ready) {
      this.progress = Math.min(1, this.progress + dt * 0.11);
    }
    this.targetRpm = Math.max(this.ready ? 0.65 : 0.12, this.targetRpm - dt * 0.55);
    this.rpm += (this.targetRpm - this.rpm) * Math.min(1, dt * 8);

    // Fade old strokes slowly
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      const s = this.strokes[i];
      if (s !== this.currentStroke) {
        s.alpha -= dt * 0.22;
        if (s.alpha <= 0) {
          this.strokes.splice(i, 1);
        }
      }
    }

    if (this.progress >= 1 && !this.ready) {
      this.ready = true;
      this.particles.emitInkBurst(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.52, 22, PALETTE.vermilion);
    }

    this.particles.update(dt, this.rpm * 1.4);
  }

  render(ctx) {
    this._renderBackground(ctx);
    this._renderSpeedLines(ctx);
    this._renderBrushStrokes(ctx);
    this._renderTachometer(ctx);
    this._renderHeaderAndFooter(ctx);
    this.particles.renderPetals(ctx);
    this.particles.renderSparks(ctx);
  }

  _renderBackground(ctx) {
    // Warm anime washi parchment base
    const grad = ctx.createRadialGradient(
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.45,
      80,
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.5,
      820
    );
    grad.addColorStop(0, PALETTE.washiLight);
    grad.addColorStop(0.68, PALETTE.washiWarm);
    grad.addColorStop(1, PALETTE.washiEdge);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Subtle rising sun motif behind tachometer
    ctx.save();
    ctx.translate(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.48);
    const pulse = 1 + Math.sin(this.time * 2.2) * 0.015;
    ctx.fillStyle = 'rgba(214, 59, 47, 0.11)';
    ctx.beginPath();
    ctx.arc(0, 0, 215 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Decorative ink frame corners
    ctx.save();
    ctx.strokeStyle = 'rgba(18, 16, 22, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, VIRTUAL_WIDTH - 56, VIRTUAL_HEIGHT - 56);
    ctx.strokeStyle = 'rgba(214, 59, 47, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, VIRTUAL_WIDTH - 72, VIRTUAL_HEIGHT - 72);
    ctx.restore();
  }

  _renderSpeedLines(ctx) {
    if (this.rpm < 0.22) return;
    ctx.save();
    ctx.translate(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.48);
    ctx.strokeStyle = `rgba(18, 16, 22, ${(this.rpm - 0.2) * 0.16})`;
    ctx.lineWidth = 2;
    const count = 20;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + this.time * (0.4 + this.rpm * 0.8);
      const inner = 250 + Math.sin(this.time * 6 + i) * 20;
      const outer = 680;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderBrushStrokes(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of this.strokes) {
      if (s.points.length < 2) continue;
      ctx.globalAlpha = s.alpha * 0.82;
      ctx.strokeStyle = s.hue;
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

  _renderTachometer(ctx) {
    const cx = VIRTUAL_WIDTH * 0.5;
    const cy = VIRTUAL_HEIGHT * 0.48;
    const radius = 165;
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    const span = endAngle - startAngle;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer ink ring
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 16, startAngle, endAngle);
    ctx.stroke();

    // Progress arc (gold -> vermilion)
    const progAngle = startAngle + span * this.progress;
    ctx.strokeStyle = this.ready ? PALETTE.vermilion : PALETTE.gold;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, radius - 4, startAngle, progAngle);
    ctx.stroke();

    // Redline zone
    ctx.strokeStyle = 'rgba(214, 59, 47, 0.5)';
    ctx.lineWidth = 12;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, 0, radius - 22, startAngle + span * 0.76, endAngle);
    ctx.stroke();

    // Tick marks
    const ticks = 24;
    for (let i = 0; i <= ticks; i++) {
      const t = i / ticks;
      const a = startAngle + span * t;
      const isMajor = i % 4 === 0;
      const inner = radius - (isMajor ? 34 : 26);
      const outer = radius - 14;
      ctx.strokeStyle = t > 0.76 ? PALETTE.vermilion : PALETTE.inkDeep;
      ctx.lineWidth = isMajor ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }

    // Needle
    const needleAngle = startAngle + span * this.rpm;
    ctx.save();
    ctx.rotate(needleAngle);
    ctx.fillStyle = PALETTE.vermilion;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(radius - 26, 0);
    ctx.lineTo(-22, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Center cap
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.goldLight;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    // Percentage / Ready readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this.ready ? '100%' : `${Math.floor(this.progress * 100)}%`, 0, 82);

    ctx.fillStyle = this.ready ? PALETTE.vermilion : PALETTE.inkSoft;
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this.ready ? 'TAP OR PRESS ENTER' : 'INK RPM', 0, 114);

    ctx.restore();
  }

  _renderHeaderAndFooter(ctx) {
    ctx.save();
    ctx.textAlign = 'center';

    // Japanese seal badge
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(VIRTUAL_WIDTH * 0.5 - 32, 54, 64, 24);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '700 13px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText('墨速計', VIRTUAL_WIDTH * 0.5, 71);

    // Title
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = '900 38px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CALLIGRAPHY TACHOMETER', VIRTUAL_WIDTH * 0.5, 122);

    // Tip / prompt
    const pulse = 0.72 + Math.sin(this.time * 4) * 0.28;
    ctx.globalAlpha = this.ready ? pulse : 0.8;
    ctx.fillStyle = this.ready ? PALETTE.vermilion : PALETTE.inkMid;
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    const message = this.ready
      ? 'INK CHARGED — CLICK OR PRESS SPACE TO ENTER'
      : LOADING_TIPS[this.tipIndex];
    ctx.fillText(message, VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT - 64);

    ctx.restore();
  }
}
