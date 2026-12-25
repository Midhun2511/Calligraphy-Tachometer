import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE, LOADING_TIPS } from '../config.js';
import { ParticleSystem } from '../effects/particles.js';
import { SteampunkEnvironment } from '../environment/steampunkBg.js';
import { MagicInkEffects } from '../effects/magicInk.js';
import { FlywheelSystem } from '../effects/flywheelSystem.js';
import { PressureGauge } from '../effects/pressureGauge.js';
import { RigControls } from '../effects/rigControls.js';
import { FeedbackLayer } from '../effects/feedbackLayer.js';
import { SoundEngine } from '../effects/soundEngine.js';

export class LoadingScreen {
  constructor(onReady) {
    this.onReady = onReady;
    this.particles = new ParticleSystem();
    this.env = new SteampunkEnvironment();
    this.magicInk = new MagicInkEffects();
    this.feedback = new FeedbackLayer();
    this.sound = new SoundEngine();
    this.flywheels = new FlywheelSystem();
    this.flywheels.setFeedback(this.feedback);
    this.pressureGauge = new PressureGauge();
    this.pressureGauge.needleSpring = this.feedback.needle;
    this._wireGaugeCallbacks();
    this.controls = new RigControls(this.flywheels, this.pressureGauge, this.feedback, this.sound);

    this.progress = 0;
    this.rpm = 0;
    this.targetRpm = 0.12;
    this.time = 0;
    this.tipIndex = 0;
    this.tipTimer = 0;
    this.ready = false;
    this.strokeCount = 0;
    this.strokes = [];
    this.currentStroke = null;
  }

  _wireGaugeCallbacks() {
    this.pressureGauge.onFailure = () => {
      this.sound.unlock();
      this.sound.playFailure();
      this.feedback.edgeAlert(PALETTE.vermilionGlow, 1.2);
      this.feedback.floatText(640, 300, 'VALVE FAILURE!', PALETTE.vermilionGlow, 40, 2.0);
      this.feedback.ring(640, 360, PALETTE.vermilionGlow, 300, 1.2);
    };
    this.pressureGauge.onWarningEnter = (kind) => {
      if (kind === 'warning') {
        this.sound.unlock();
        this.sound.playWarning();
        this.feedback.edgeAlert(PALETTE.gold, 0.5);
        this.feedback.floatText(640, 200, 'WARNING', PALETTE.goldLight, 24, 1.2);
      } else {
        this.sound.unlock();
        this.sound.playCritical();
        this.feedback.edgeAlert(PALETTE.vermilionGlow, 0.9);
        this.feedback.floatText(640, 200, 'CRITICAL!', PALETTE.vermilionGlow, 30, 1.4);
      }
    };
  }

  enter() {
    this.progress = 0; this.rpm = 0; this.targetRpm = 0.1;
    this.ready = false; this.strokes = []; this.currentStroke = null;
    this.strokeCount = 0;
    this.flywheels = new FlywheelSystem();
    this.flywheels.setFeedback(this.feedback);
    this.pressureGauge = new PressureGauge();
    this.pressureGauge.needleSpring = this.feedback.needle;
    this._wireGaugeCallbacks();
    this.controls = new RigControls(this.flywheels, this.pressureGauge, this.feedback, this.sound);
  }

  update(dt, input) {
    this.time += dt;
    this.tipTimer += dt;
    if (this.tipTimer > 3.2) {
      this.tipTimer = 0;
      this.tipIndex = (this.tipIndex + 1) % LOADING_TIPS.length;
    }

    // Unlock audio on first input
    if (input.pointer.justPressed ||
      input.wasKeyJustPressed('Space') || input.wasKeyJustPressed('Enter') ||
      input.wasKeyJustPressed('KeyQ') || input.wasKeyJustPressed('KeyC') ||
      input.wasKeyJustPressed('KeyV') || input.wasKeyJustPressed('KeyB')) {
      this.sound.unlock();
    }

    const p = input.pointer;

    if (p.justPressed) {
      if (this.ready) { this.onReady(); return; }
      if (this.pressureGauge.locked) return;

      const inkColor = this.strokeCount % 3 === 0
        ? PALETTE.vermilion
        : this.strokeCount % 3 === 1 ? PALETTE.cyan : PALETTE.inkDeep;

      this.currentStroke = { points: [{ x: p.x, y: p.y, w: 12 }], alpha: 1, hue: inkColor };
      this.strokes.push(this.currentStroke);
      this.strokeCount++;
      this.particles.emitInkBurst(p.x, p.y, 8, inkColor);
      this.magicInk.triggerBurst(p.x, p.y,
        inkColor === PALETTE.inkDeep ? PALETTE.goldLight : inkColor);
      this.flywheels.impulse('driver', 4.5);
      this.sound.playImpulse();
      this.feedback.splat(p.x, p.y, inkColor, 6, 50);
      this.feedback.needleKick(2.5);
      this.feedback.shudder('driver', 0.7);
    }

    if (p.down && this.currentStroke) {
      const speed = p.speed;
      if (speed > 1.2) {
        const dynamicWidth = Math.max(3, Math.min(20, 18 - speed * 0.18));
        this.currentStroke.points.push({ x: p.x, y: p.y, w: dynamicWidth });
        if (this.currentStroke.points.length > 90) this.currentStroke.points.shift();
        const boost = Math.min(1, speed / 34);
        this.flywheels.setDrive(this.pressureGauge.locked ? 0 : 0.35 + boost * 0.65);
        this.progress = Math.min(1, this.progress + dt * (0.14 + boost * 0.26));
        if (speed > 14 && Math.random() < 0.45) {
          this.particles.emitInkBurst(p.x, p.y, 2, this.currentStroke.hue);
        }
        if (Math.random() < dt * 12) this.sound.playStroke();
        if (Math.random() < dt * 8) {
          this.feedback.splat(p.x, p.y, this.currentStroke.hue, 2, 20);
        }
      }
    } else {
      this.flywheels.setDrive(0);
    }

    if (p.justReleased) {
      if (this.currentStroke && this.currentStroke.points.length > 2) {
        this.feedback.stroke(this.currentStroke.points, this.currentStroke.hue, 14, 1.2);
      }
      this.currentStroke = null;
      this.flywheels.setDrive(0);
      this.sound.playClick();
    }

    if (this.ready && (input.wasKeyJustPressed('Space') || input.wasKeyJustPressed('Enter'))) {
      this.onReady();
      return;
    }

    if (!this.ready) this.progress = Math.min(1, this.progress + dt * 0.11);

    this.controls.setWheelPositions({
      driver: { x: 640, y: 360 },
      left: { x: 360, y: 300 },
      right: { x: 1000, y: 300 },
      bottom: { x: 640, y: 560 },
    });
    this.controls.update(dt, input);
    this.flywheels.update(dt);
    this.pressureGauge.update(dt, this.flywheels);
    this.feedback.update(dt);

    this.targetRpm = Math.max(this.ready ? 0.65 : 0.12, Math.min(1.2, this.flywheels.rpm));
    this.rpm += (this.targetRpm - this.rpm) * Math.min(1, dt * 8);

    this.sound.update(dt, {
      rpm: this.rpm,
      pressure: this.pressureGauge.pressure,
      failed: this.pressureGauge.failed,
      stress: this.flywheels.stress,
    });

    for (let i = this.strokes.length - 1; i >= 0; i--) {
      const s = this.strokes[i];
      if (s !== this.currentStroke) {
        s.alpha -= dt * 0.22;
        if (s.alpha <= 0) this.strokes.splice(i, 1);
      }
    }

    if (this.progress >= 1 && !this.ready) {
      this.ready = true;
      this.particles.emitInkBurst(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.48, 26, PALETTE.vermilion);
      this.magicInk.triggerBurst(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.48, PALETTE.goldLight);
      this.sound.playTrimAligned();
      this.feedback.ring(640, 360, PALETTE.goldLight, 220, 1.0);
    }

    this.env.update(dt, this.rpm);
    this.magicInk.update(dt);
    this.particles.update(dt, this.rpm * 1.4);
  }

  render(ctx) {
    this.env.render(ctx, 'parchment');

    this.flywheels.renderBelts(ctx);
    this.flywheels.renderWheels(ctx);
    this.flywheels.renderSparks(ctx);

    this.pressureGauge.center = { x: VIRTUAL_WIDTH * 0.5, y: VIRTUAL_HEIGHT * 0.48 };
    this.pressureGauge.radius = 150;
    this.pressureGauge.render(ctx, this.flywheels);

    this.magicInk.renderRuneCircle(ctx, VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.48, 210, PALETTE.vermilion, 0.22);
    this._renderSpeedLines(ctx);
    this._renderBrushStrokes(ctx);
    this._renderTachometer(ctx);
    this._renderHeaderAndFooter(ctx);
    this.magicInk.renderWisps(ctx);
    this.magicInk.renderBursts(ctx);
    this.particles.renderPetals(ctx);
    this.particles.renderSparks(ctx);

    this.feedback.render(ctx);

    this.controls.renderHUD(ctx, 36, VIRTUAL_HEIGHT - 260, 236);
    const wheelPositions = {
      driver: { x: 640 - 104, y: 360 },
      left: { x: 360 - 70, y: 300 },
      right: { x: 1000 + 70, y: 300 },
      bottom: { x: 640 - 84, y: 560 },
    };
    this.controls.renderThrottleBars(ctx, wheelPositions);

    if (this.controls.statusMessage) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const alpha = Math.min(1, this.controls.statusTimer / 0.4);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.goldLight;
      ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(this.controls.statusMessage, VIRTUAL_WIDTH / 2, 170);
      ctx.restore();
    }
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
      ctx.globalAlpha = s.alpha * 0.84;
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

    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 16, startAngle, endAngle);
    ctx.stroke();

    const progAngle = startAngle + span * this.progress;
    ctx.strokeStyle = this.ready ? PALETTE.vermilion : PALETTE.gold;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, radius - 4, startAngle, progAngle);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(214, 59, 47, 0.5)';
    ctx.lineWidth = 12;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, 0, radius - 22, startAngle + span * 0.76, endAngle);
    ctx.stroke();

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

    const needleAngle = startAngle + span * Math.min(1, this.flywheels.rpm);
    ctx.save();
    ctx.rotate(needleAngle);
    ctx.fillStyle = this.flywheels.stress > 0.05 ? PALETTE.vermilionGlow : PALETTE.vermilion;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(radius - 26, 0);
    ctx.lineTo(-22, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = PALETTE.inkDeep;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.goldLight;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this.ready ? '100%' : `${Math.floor(this.progress * 100)}%`, 0, 82);

    ctx.fillStyle = this.ready ? PALETTE.vermilion : PALETTE.inkSoft;
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this.ready ? 'TAP OR PRESS ENTER' : 'INK RPM', 0, 114);

    ctx.restore();

    this._renderWheelGauges(ctx, cx, cy);
  }

  _renderWheelGauges(ctx, cx, cy) {
    const speeds = this.flywheels.speeds;
    const positions = {
      driver: { x: cx - 230, y: cy - 180 },
      left: { x: cx + 230, y: cy - 180 },
      right: { x: cx - 230, y: cy + 180 },
      bottom: { x: cx + 230, y: cy + 180 },
    };

    ctx.save();
    for (const s of speeds) {
      const pos = positions[s.id];
      if (!pos) continue;
      const r = 34;

      ctx.strokeStyle = 'rgba(18, 16, 22, 0.55)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, Math.PI * 0.75, Math.PI * 2.25);
      ctx.stroke();

      const span = Math.PI * 2.25 - Math.PI * 0.75;
      const end = Math.PI * 0.75 + span * Math.min(1, s.rpm);
      ctx.strokeStyle = s.redline ? PALETTE.vermilionGlow : PALETTE.cyanGlow;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, Math.PI * 0.75, end);
      ctx.stroke();

      ctx.fillStyle = s.redline ? PALETTE.vermilionGlow : PALETTE.goldLight;
      ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.id.toUpperCase(), pos.x, pos.y - 6);
      ctx.fillStyle = 'rgba(246, 239, 226, 0.75)';
      ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${Math.round(s.rpm * 100)}%`, pos.x, pos.y + 8);
    }
    ctx.restore();
  }

  _renderHeaderAndFooter(ctx) {
    ctx.save();
    ctx.textAlign = 'center';

    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(VIRTUAL_WIDTH * 0.5 - 32, 54, 64, 24);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '700 13px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText('墨速計', VIRTUAL_WIDTH * 0.5, 71);

    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = '900 38px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CALLIGRAPHY TACHOMETER', VIRTUAL_WIDTH * 0.5, 122);

    const pulse = 0.72 + Math.sin(this.time * 4) * 0.28;
    ctx.globalAlpha = this.ready ? pulse : 0.8;
    ctx.fillStyle = this.ready ? PALETTE.vermilion : PALETTE.inkMid;
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    let message = this.ready
      ? 'INK CHARGED — CLICK OR PRESS SPACE TO ENTER'
      : LOADING_TIPS[this.tipIndex];
    if (this.pressureGauge.failed) {
      message = 'VALVE FAILURE — VENTING PRESSURE…';
      ctx.fillStyle = PALETTE.vermilionGlow;
    }
    ctx.fillText(message, VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT - 64);

    ctx.restore();
  }
}