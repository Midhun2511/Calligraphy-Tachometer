import { PALETTE } from '../config.js';
import { INTRO_STORY, TUTORIALS } from './tutorialData.js';

/**
 * Runs the tutorial flow inside a screen.
 *
 * States:
 *   'intro'      — playing the story cards
 *   'step'       — running a tutorial step
 *   'complete'   — a tutorial is done (brief celebration)
 *   'done'       — all tutorials finished
 *
 * The manager renders its own overlay (story cards, objective banner,
 * highlight ring) on top of the screen. Screens call update() and
 * render() each frame.
 */
export class TutorialManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = 'intro';
    this.introIndex = 0;
    this.tutorialIndex = 0;
    this.stepIndex = 0;
    this.time = 0;
    this.ctx = {};           // runtime context passed to step predicates
    this.stepTimer = 0;      // frames in current step
    this.celebration = 0;
    this.done = false;
    this._stepJustEntered = false;
  }

  /** Wire the runtime context each frame. */
  setContext(ctx) {
    this.ctx = { ...this.ctx, ...ctx, time: this.time };
  }

  update(dt) {
    this.time += dt;
    this.stepTimer += dt;

    if (this.state === 'intro') {
      // Intro advances on click/space/enter, handled by screen via advanceIntro()
      return;
    }

    if (this.state === 'complete') {
      this.celebration -= dt;
      if (this.celebration <= 0) {
        this.tutorialIndex++;
        if (this.tutorialIndex >= TUTORIALS.length) {
          this.state = 'done';
          this.done = true;
        } else {
          this.state = 'step';
          this.stepIndex = 0;
          this._enterStep();
        }
      }
      return;
    }

    if (this.state === 'step') {
      const tutorial = TUTORIALS[this.tutorialIndex];
      const step = tutorial.steps[this.stepIndex];
      if (!step) return;

      if (this._stepJustEntered) {
        this._stepJustEntered = false;
        if (step.onEnter) step.onEnter(this.ctx);
      }

      if (step.complete && step.complete(this.ctx)) {
        this.stepIndex++;
        if (this.stepIndex >= tutorial.steps.length) {
          this.state = 'complete';
          this.celebration = 1.4;
        } else {
          this._enterStep();
        }
      }
    }
  }

  _enterStep() {
    this.stepTimer = 0;
    this._stepJustEntered = true;
  }

  advanceIntro() {
    if (this.state !== 'intro') return;
    this.introIndex++;
    if (this.introIndex >= INTRO_STORY.length) {
      this.state = 'step';
      this.stepIndex = 0;
      this._enterStep();
    }
  }

  /** Current tutorial + step (or null). */
  get current() {
    if (this.state !== 'step') return null;
    const tutorial = TUTORIALS[this.tutorialIndex];
    const step = tutorial.steps[this.stepIndex];
    return { tutorial, step };
  }

  /** True if the tutorial is blocking interaction (intro/celebration). */
  get blocking() {
    return this.state === 'intro' || this.state === 'complete';
  }

  // ---------- Rendering ----------

  render(ctx) {
    if (this.state === 'intro') {
      this._renderIntro(ctx);
    } else if (this.state === 'step') {
      this._renderObjective(ctx);
      this._renderStepRing(ctx);
    } else if (this.state === 'complete') {
      this._renderCelebration(ctx);
    } else if (this.state === 'done') {
      this._renderDone(ctx);
    }
  }

  _renderIntro(ctx) {
    const card = INTRO_STORY[this.introIndex];
    if (!card) return;

    ctx.save();
    // Dim backdrop
    ctx.fillStyle = 'rgba(10, 8, 14, 0.78)';
    ctx.fillRect(0, 0, 1280, 720);

    // Card
    const cw = 720;
    const ch = 340;
    const cx = 640 - cw / 2;
    const cy = 360 - ch / 2;

    const g = ctx.createLinearGradient(cx, cy, cx, cy + ch);
    g.addColorStop(0, 'rgba(42, 34, 48, 0.98)');
    g.addColorStop(1, 'rgba(22, 18, 30, 0.98)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Decorative top bar
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(cx + 40, cy + 36, 60, 22);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '700 12px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('序 章', cx + 70, cy + 48);

    // Title
    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(card.title, cx + 40, cy + 100);

    // Lines
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '600 17px "Segoe UI", system-ui, sans-serif';
    card.lines.forEach((line, i) => {
      ctx.fillText(line, cx + 40, cy + 150 + i * 30);
    });

    // Progress dots
    const total = INTRO_STORY.length;
    const dotY = cy + ch - 46;
    for (let i = 0; i < total; i++) {
      ctx.beginPath();
      ctx.arc(640 - (total - 1) * 12 + i * 24, dotY, i === this.introIndex ? 6 : 4, 0, Math.PI * 2);
      ctx.fillStyle = i === this.introIndex ? PALETTE.cyanGlow : 'rgba(246, 239, 226, 0.35)';
      ctx.fill();
    }

    // Prompt
    const pulse = 0.7 + Math.sin(this.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CLICK OR PRESS SPACE TO CONTINUE', 640, cy + ch - 16);
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  _renderObjective(ctx) {
    const cur = this.current;
    if (!cur) return;
    const { tutorial, step } = cur;

    ctx.save();
    // Top banner
    const bw = 640;
    const bx = 640 - bw / 2;
    const by = 36;

    ctx.fillStyle = 'rgba(16, 13, 21, 0.92)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 92, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyanGlow;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tutorial title strip
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.fillRect(bx, by, 6, 92);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${tutorial.title}  ·  STEP ${this.stepIndex + 1}/${tutorial.steps.length}`, bx + 22, by + 22);

    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(step.title, bx + 22, by + 46);

    ctx.fillStyle = 'rgba(246, 239, 226, 0.82)';
    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(step.objective, bx + 22, by + 68);

    // Hint below
    if (step.hint) {
      ctx.fillStyle = 'rgba(246, 239, 226, 0.65)';
      ctx.font = 'italic 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`Tip: ${step.hint}`, bx + 22, by + 108);
    }

    // Completion progress bar
    const stepT = this.stepIndex / tutorial.steps.length;
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(bx, by + 86, bw, 6);
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.fillRect(bx, by + 86, bw * stepT, 6);

    ctx.restore();
  }

  _renderStepRing(ctx) {
    const cur = this.current;
    if (!cur) return;
    const { step } = cur;
    if (!step.focusPos) return;

    const { x, y } = step.focusPos;
    const pulse = 0.5 + Math.sin(this.time * 4) * 0.5;

    ctx.save();
    ctx.strokeStyle = PALETTE.cyanGlow;
    ctx.globalAlpha = 0.4 + pulse * 0.5;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 70 + pulse * 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Arrow chevrons
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < 3; i++) {
      const yy = y - 110 - i * 14 - Math.sin(this.time * 6 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(x - 12, yy + 8);
      ctx.lineTo(x, yy);
      ctx.lineTo(x + 12, yy + 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _renderCelebration(ctx) {
    const tutorial = TUTORIALS[this.tutorialIndex];
    if (!tutorial) return;

    ctx.save();
    const t = 1 - this.celebration / 1.4;
    ctx.globalAlpha = Math.min(1, this.celebration * 2);

    // Flash
    ctx.fillStyle = `rgba(62, 198, 216, ${0.15 * (1 - t)})`;
    ctx.fillRect(0, 0, 1280, 720);

    // Banner
    const bw = 520;
    const bh = 120;
    const bx = 640 - bw / 2;
    const by = 300;
    ctx.fillStyle = 'rgba(16, 13, 21, 0.95)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyanGlow;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.font = '900 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('TUTORIAL COMPLETE', 640, by + 44);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(tutorial.title, 640, by + 80);

    ctx.restore();
  }

  _renderDone(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('ALL TUTORIALS COMPLETE', 640, 40);
    ctx.fillStyle = 'rgba(246, 239, 226, 0.7)';
    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('The rig is yours. Keep experimenting!', 640, 68);
    ctx.restore();
  }
}