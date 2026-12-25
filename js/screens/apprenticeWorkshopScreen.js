import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { ApprenticeWorkshop } from '../levels/apprenticeWorkshop.js';
import { FeedbackLayer } from '../effects/feedbackLayer.js';
import { SoundEngine } from '../effects/soundEngine.js';
import { ParticleSystem } from '../effects/particles.js';
import { TutorialManager } from '../tutorials/tutorialManager.js';
import { VictoryController } from '../game/victoryController.js';

export class ApprenticeWorkshopScreen {
  constructor(onBack) {
    this.onBack = onBack || null;
    this.workshop = new ApprenticeWorkshop();
    this.feedback = new FeedbackLayer();
    this.sound = new SoundEngine();
    this.particles = new ParticleSystem();
    this.tutorial = new TutorialManager();
    this.victory = new VictoryController();

    this.time = 0;
    this.strokes = [];
    this.currentStroke = null;
    this.holdingDrive = false;

    this.backBtn = { x: VIRTUAL_WIDTH - 150, y: 36, w: 114, h: 40 };
    this.skipBtn = { x: VIRTUAL_WIDTH - 150, y: 86, w: 114, h: 36 };
    this.tutorialOn = true;
    this.victoryEnabled = true;
  }

  enter() {
    this.time = 0;
    this.workshop = new ApprenticeWorkshop();
    this.strokes = [];
    this.currentStroke = null;
    this.holdingDrive = false;
    this.tutorial.reset();
    this.tutorialOn = true;
    this.victory.reset();
    this.victoryEnabled = true;
  }

  _inside(p, r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  update(dt, input) {
    this.time += dt;
    const p = input.pointer;

    if (p.justPressed || input.wasKeyJustPressed('Space') ||
      input.wasKeyJustPressed('KeyQ') || input.wasKeyJustPressed('Escape')) {
      this.sound.unlock();
    }

    // Reset via R (also clears the victory)
    if (input.wasKeyJustPressed('KeyR')) {
      this.enter();
      this.sound.playClick();
      return;
    }

    if (this.tutorialOn && p.justPressed && this._inside(p, this.skipBtn)) {
      this.sound.playClick();
      this.tutorialOn = false;
      return;
    }

    if (p.justPressed && this._inside(p, this.backBtn)) {
      this.sound.playClick();
      if (this.onBack) this.onBack();
      return;
    }

    if (input.wasKeyJustPressed('Escape')) {
      if (this.onBack) this.onBack();
      return;
    }

    // ---------- Tutorial ----------
    if (this.tutorialOn) {
      if (this.tutorial.state === 'intro' &&
        (p.justPressed || input.wasKeyJustPressed('Space') || input.wasKeyJustPressed('Enter'))) {
        this.sound.playClick();
        this.tutorial.advanceIntro();
        this.workshop.update(dt);
        this.feedback.update(dt);
        return;
      }

      this.tutorial.setContext({
        workshop: this.workshop,
        flywheels: null,
        gauge: this.workshop.pressureGauge,
        controls: null,
        input,
      });
      this.tutorial.update(dt);

      if (this.tutorial.blocking) {
        this.workshop.update(dt);
        this.feedback.update(dt);
        return;
      }
    }

    // ---------- Workshop input ----------
    const keyDrive = input.keys.has('KeyQ') || input.keys.has('Space');
    const mouseDrive = p.down;
    this.holdingDrive = keyDrive || mouseDrive;

    if (this.holdingDrive) {
      const boost = p.down ? Math.min(1, p.speed / 30) : 0.6;
      this.workshop.setDrive(0.4 + boost * 0.6);
    } else {
      this.workshop.setDrive(0);
    }

    if (p.justPressed && !this._inside(p, this.backBtn) && !this._inside(p, this.skipBtn)) {
      const inkColor = this.strokes.length % 3 === 0
        ? PALETTE.vermilion
        : this.strokes.length % 3 === 1 ? PALETTE.cyan : PALETTE.inkDeep;
      this.currentStroke = {
        points: [{ x: p.x, y: p.y, w: 10 }],
        alpha: 1,
        hue: inkColor,
      };
      this.strokes.push(this.currentStroke);
      this.workshop.impulseSmall(3.5);
      this.sound.playImpulse();
      this.feedback.splat(p.x, p.y, inkColor, 5, 40);
      this.feedback.ring(this.workshop.smallWheel.x, this.workshop.smallWheel.y,
        PALETTE.cyanGlow, 70, 0.5);
    }

    if (p.down && this.currentStroke && p.speed > 1.2) {
      const dynamicWidth = Math.max(3, Math.min(16, 14 - p.speed * 0.14));
      this.currentStroke.points.push({ x: p.x, y: p.y, w: dynamicWidth });
      if (this.currentStroke.points.length > 80) this.currentStroke.points.shift();
      if (Math.random() < dt * 10) this.sound.playStroke();
    }

    if (p.justReleased) {
      if (this.currentStroke && this.currentStroke.points.length > 2) {
        this.feedback.stroke(this.currentStroke.points, this.currentStroke.hue, 12, 1.1);
      }
      this.currentStroke = null;
    }

    this.workshop.update(dt);
    this.feedback.update(dt);
    this.particles.update(dt, 0.15);

    for (let i = this.strokes.length - 1; i >= 0; i--) {
      const s = this.strokes[i];
      if (s !== this.currentStroke) {
        s.alpha -= dt * 0.3;
        if (s.alpha <= 0) this.strokes.splice(i, 1);
      }
    }

    const sw = this.workshop.smallWheel;
    this.sound.update(dt, {
      rpm: Math.min(1.2, Math.abs(sw.omega) / sw.maxOmega),
      pressure: this.workshop.pressureGauge.pressure,
      failed: false,
      stress: sw.heat,
    });

    if (sw.heat > 0.75 && Math.random() < dt * 4) {
      this.sound.playWarning();
      this.feedback.edgeAlert(PALETTE.vermilionGlow, 0.4);
    }

    // ---------- Victory conditions ----------
    if (this.victoryEnabled) {
      const wasWon = this.victory.won;
      this.victory.update(dt, this.workshop, this.workshop.pressureGauge);
      if (!wasWon && this.victory.won) {
        this.sound.unlock();
        this.sound.playTrimAligned();
        this.sound.playSyncSuccess();
        this.feedback.ring(640, 360, PALETTE.cyanGlow, 400, 1.5);
        this.feedback.ring(640, 360, PALETTE.goldLight, 300, 1.2);
        this.feedback.edgeAlert(PALETTE.cyanGlow, 1.0);
        this.feedback.floatText(640, 200, 'LEVEL 1 COMPLETE!', PALETTE.cyanGlow, 36, 2.5);
      }
    }
  }

  render(ctx) {
    this.workshop.render(ctx);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of this.strokes) {
      if (s.points.length < 2) continue;
      ctx.globalAlpha = s.alpha * 0.8;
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

    this.feedback.render(ctx);
    this._renderHUD(ctx);

    // Victory overlay (objective panel + victory card)
    if (this.victoryEnabled) {
      this.victory.render(ctx, this.workshop, this.workshop.pressureGauge);
    }

    // Tutorial overlay
    if (this.tutorialOn && !this.victory.won) {
      this.tutorial.render(ctx);
      this._renderSkipButton(ctx);
    }
  }

  _renderSkipButton(ctx) {
    if (this.tutorial.state === 'done' || this.victory.won) return;
    ctx.save();
    ctx.fillStyle = 'rgba(40, 28, 16, 0.85)';
    ctx.beginPath();
    ctx.roundRect(this.skipBtn.x, this.skipBtn.y, this.skipBtn.w, this.skipBtn.h, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(246, 239, 226, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SKIP TUTORIAL', this.skipBtn.x + this.skipBtn.w / 2, this.skipBtn.y + this.skipBtn.h / 2 + 1);
    ctx.restore();
  }

  _renderHUD(ctx) {
    ctx.save();

    ctx.fillStyle = 'rgba(40, 28, 16, 0.85)';
    ctx.beginPath();
    ctx.roundRect(this.backBtn.x, this.backBtn.y, this.backBtn.w, this.backBtn.h, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← BACK', this.backBtn.x + this.backBtn.w / 2, this.backBtn.y + this.backBtn.h / 2 + 1);

    const sw = this.workshop.smallWheel;
    const lw = this.workshop.largeWheel;
    const gauge = this.workshop.pressureGauge;
    const swRpm = Math.min(1.2, Math.abs(sw.omega) / sw.maxOmega);
    const lwRpm = Math.min(1.2, Math.abs(lw.omega) / lw.maxOmega);

    ctx.fillStyle = 'rgba(40, 28, 16, 0.82)';
    ctx.beginPath();
    ctx.roundRect(VIRTUAL_WIDTH / 2 - 320, VIRTUAL_HEIGHT - 56, 640, 40, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillText('SMALL', VIRTUAL_WIDTH / 2 - 300, VIRTUAL_HEIGHT - 36);
    ctx.fillStyle = swRpm >= 1 ? PALETTE.vermilionGlow : PALETTE.cyanGlow;
    ctx.fillText(`${Math.round(swRpm * 100)}%`, VIRTUAL_WIDTH / 2 - 246, VIRTUAL_HEIGHT - 36);

    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillText('LARGE', VIRTUAL_WIDTH / 2 - 180, VIRTUAL_HEIGHT - 36);
    ctx.fillStyle = lwRpm >= 1 ? PALETTE.vermilionGlow : PALETTE.cyanGlow;
    ctx.fillText(`${Math.round(lwRpm * 100)}%`, VIRTUAL_WIDTH / 2 - 126, VIRTUAL_HEIGHT - 36);

    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillText('PRESS', VIRTUAL_WIDTH / 2 - 60, VIRTUAL_HEIGHT - 36);
    const pPct = Math.round(gauge.pressure * 100);
    ctx.fillStyle = gauge.critical ? PALETTE.vermilionGlow
      : gauge.zone === 'warning' ? PALETTE.goldLight : PALETTE.cyanGlow;
    ctx.fillText(`${pPct}%`, VIRTUAL_WIDTH / 2 + 14, VIRTUAL_HEIGHT - 36);

    // Heat bar (small wheel)
    ctx.fillStyle = 'rgba(246, 239, 226, 0.7)';
    ctx.fillText('HEAT', VIRTUAL_WIDTH / 2 + 72, VIRTUAL_HEIGHT - 36);
    const barX = VIRTUAL_WIDTH / 2 + 118;
    const barW = 74;
    const barH = 12;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(barX, VIRTUAL_HEIGHT - 42, barW, barH);
    ctx.fillStyle = sw.heat > 0.75 ? PALETTE.vermilionGlow
      : sw.heat > 0.4 ? PALETTE.gold : PALETTE.cyanGlow;
    ctx.fillRect(barX, VIRTUAL_HEIGHT - 42, barW * Math.min(1, sw.heat), barH);

    // Hold timer readout
    ctx.fillStyle = 'rgba(246, 239, 226, 0.85)';
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    const holdLabel = this.victory.won
      ? 'SECURED'
      : `HOLD ${this.victory.remaining.toFixed(1)}s`;
    ctx.fillStyle = this.victory.won ? PALETTE.cyanGlow
      : (Math.abs(sw.omega) >= sw.maxOmega || Math.abs(lw.omega) >= lw.maxOmega || gauge.critical)
        ? PALETTE.vermilionGlow
        : PALETTE.cyanGlow;
    ctx.fillText(holdLabel, VIRTUAL_WIDTH / 2 + 300, VIRTUAL_HEIGHT - 36);

    if (!this.tutorialOn) {
      const hint = this.holdingDrive
        ? 'KEEP BOTH WHEELS BELOW REDLINE'
        : 'HOLD MOUSE OR Q TO SPIN — STAY BELOW REDLINE';
      const pulse = 0.75 + Math.sin(this.time * 3) * 0.25;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#3a2a18';
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(hint, 36, VIRTUAL_HEIGHT - 36);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}