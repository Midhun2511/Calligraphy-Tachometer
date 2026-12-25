import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { MagicInkEffects } from '../effects/magicInk.js';
import { ParticleSystem } from '../effects/particles.js';

/**
 * The Forbidden Ink Laboratory — advanced challenge stage featuring:
 * - Five mechanically coupled flywheels with reversing shaft directions
 * - Unpredictable pressure surges & redline tremor
 * - Fast-moving ink spills rushing across the catwalk
 * - Restricted adjustment charges with cooldown lockout
 * - Multi-phase synchronization objectives testing RPM control
 */
export class ForbiddenInkLaboratory {
  constructor(onBackToMenu) {
    this.onBackToMenu = onBackToMenu;
    this.magicInk = new MagicInkEffects();
    this.particles = new ParticleSystem();

    this.time = 0;
    this.driveAngle = 0;
    this.rpm = 0.42;
    this.targetRpm = 0.42;
    this.dangerFlash = 0;
    this.shake = 0;

    // 1. Reversing shaft direction state
    this.driveDir = 1; // +1 forward, -1 reverse
    this.reverseTimer = 8.5;
    this.reverseWarning = 0; // > 0 during telegraph countdown

    // 2. Unpredictable pressure surges
    this.surgeTimer = 5.0;
    this.surgeActive = 0;
    this.surgeBanner = '';

    // 3. Fast-moving ink spills across the catwalk
    this.spills = [];
    this.spillSpawnTimer = 2.6;

    // 4. Restricted adjustment opportunities
    this.maxCharges = 5;
    this.charges = 5;
    this.chargeRegenTimer = 0;
    this.adjustCooldown = 0;

    // 5. Synchronization objectives (3 escalating phases)
    this.phase = 1;
    this.maxPhases = 3;
    this.syncProgress = 0; // 0..1 per phase
    this.syncMin = 0.46;
    this.syncMax = 0.68;
    this.inSync = false;
    this.stability = 1.0; // 0..1
    this.completed = false;
    this.failed = false;

    // Five coupled flywheels linked by gear/belt ratios
    this.flywheels = [
      { id: 'α', x: 240, y: 265, r: 96, teeth: 18, ratio: 1.0, color: '#3b2b20', rim: '#c99b4f', core: '#ff6352' },
      { id: 'β', x: 430, y: 225, r: 70, teeth: 13, ratio: -1.38, color: '#2b2220', rim: '#a87d43', core: '#d9a441' },
      { id: 'γ', x: 640, y: 315, r: 126, teeth: 24, ratio: 0.76, color: '#22181c', rim: '#d63b2f', core: '#ff6352' },
      { id: 'δ', x: 855, y: 220, r: 74, teeth: 14, ratio: -1.3, color: '#2b2220', rim: '#a87d43', core: '#3ec6d8' },
      { id: 'ε', x: 1050, y: 270, r: 92, teeth: 17, ratio: 1.04, color: '#3b2b20', rim: '#c99b4f', core: '#ff6352' },
    ];

    this.reservoirs = [
      { x: 155, y: 470, w: 130, h: 205, level: 0.78, color: '#d63b2f', glow: 'rgba(214,59,47,0.45)', label: 'VAT-01' },
      { x: 350, y: 505, w: 105, h: 170, level: 0.64, color: '#1b1426', glow: 'rgba(62,198,216,0.32)', label: 'VAT-02' },
      { x: 825, y: 505, w: 105, h: 170, level: 0.72, color: '#1b1426', glow: 'rgba(62,198,216,0.32)', label: 'VAT-03' },
      { x: 995, y: 470, w: 130, h: 205, level: 0.86, color: '#d63b2f', glow: 'rgba(214,59,47,0.45)', label: 'VAT-04' },
    ];

    this.bubbles = [];
    for (let i = 0; i < 28; i++) {
      this.bubbles.push({
        vatIndex: i % this.reservoirs.length,
        rx: 0.16 + Math.random() * 0.68,
        ry: Math.random(),
        r: 3 + Math.random() * 6,
        speed: 0.22 + Math.random() * 0.4,
      });
    }

    this.pistons = [
      { x: 520, baseY: 505, w: 46, h: 170, phase: 0, amp: 58 },
      { x: 617, baseY: 485, w: 46, h: 190, phase: Math.PI * 0.65, amp: 70 },
      { x: 714, baseY: 505, w: 46, h: 170, phase: Math.PI * 1.3, amp: 58 },
    ];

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
    this.driveAngle = 0;
    this.rpm = 0.42;
    this.targetRpm = 0.42;
    this.driveDir = 1;
    this.reverseTimer = 8.0;
    this.reverseWarning = 0;
    this.surgeTimer = 4.8;
    this.surgeActive = 0;
    this.surgeBanner = '';
    this.spills = [];
    this.spillSpawnTimer = 2.4;
    this.charges = this.maxCharges;
    this.chargeRegenTimer = 0;
    this.adjustCooldown = 0;
    this.phase = 1;
    this.syncProgress = 0;
    this.stability = 1.0;
    this.completed = false;
    this.failed = false;
    this.strokes = [];
    this.currentStroke = null;
    this.shake = 0;
    this._configurePhase(1);
  }

  _configurePhase(phaseNum) {
    this.phase = phaseNum;
    this.syncProgress = 0;
    this.charges = this.maxCharges;
    if (phaseNum === 1) {
      this.syncMin = 0.44;
      this.syncMax = 0.68;
    } else if (phaseNum === 2) {
      this.syncMin = 0.56;
      this.syncMax = 0.76;
    } else {
      this.syncMin = 0.64;
      this.syncMax = 0.80;
    }
  }

  update(dt, input) {
    this.time += dt;
    const p = input.pointer;

    if (input.wasKeyJustPressed('Escape')) {
      this.onBackToMenu();
      return;
    }

    if (
      p.justPressed &&
      p.x >= this.backBtn.x &&
      p.x <= this.backBtn.x + this.backBtn.w &&
      p.y >= this.backBtn.y &&
      p.y <= this.backBtn.y + this.backBtn.h
    ) {
      this.onBackToMenu();
      return;
    }

    // Retry shortcut on win/fail
    if ((this.completed || this.failed) && (input.wasKeyJustPressed('Enter') || input.wasKeyJustPressed('Space'))) {
      this.enter();
      return;
    }

    if (this.completed || this.failed) {
      this.magicInk.update(dt);
      this.particles.update(dt, 0.3);
      return;
    }

    // Restricted adjustment cooldown & slow charge regeneration
    if (this.adjustCooldown > 0) {
      this.adjustCooldown = Math.max(0, this.adjustCooldown - dt);
    }
    if (this.charges < this.maxCharges) {
      this.chargeRegenTimer += dt;
      if (this.chargeRegenTimer >= 4.2) {
        this.chargeRegenTimer = 0;
        this.charges++;
      }
    }

    // Paint input: brush over fast ink spills to seal them OR spend a charge to adjust RPM
    if (p.justPressed) {
      this.currentStroke = { points: [{ x: p.x, y: p.y, w: 10 }], alpha: 1 };
      this.strokes.push(this.currentStroke);

      const sealed = this._trySealSpill(p.x, p.y);
      if (!sealed && this.charges > 0 && this.adjustCooldown <= 0) {
        this.charges--;
        this.adjustCooldown = 0.55;
        const delta = p.y < VIRTUAL_HEIGHT * 0.5 ? 0.14 : -0.14;
        this.targetRpm = Math.max(0.18, Math.min(0.98, this.targetRpm + delta));
        const burstColor = delta > 0 ? PALETTE.vermilionGlow : PALETTE.cyanGlow;
        this.magicInk.triggerBurst(p.x, p.y, burstColor);
        this.particles.emitInkBurst(p.x, p.y, 12, burstColor);
      }
    }

    if (p.down && this.currentStroke) {
      if (p.speed > 1.2) {
        this.currentStroke.points.push({ x: p.x, y: p.y, w: Math.max(3, Math.min(18, 16 - p.speed * 0.15)) });
        if (this.currentStroke.points.length > 70) this.currentStroke.points.shift();
        this._trySealSpill(p.x, p.y);
      }
    }

    if (p.justReleased) {
      this.currentStroke = null;
    }

    // Fade old strokes
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      if (this.strokes[i] !== this.currentStroke) {
        this.strokes[i].alpha -= dt * 0.35;
        if (this.strokes[i].alpha <= 0) this.strokes.splice(i, 1);
      }
    }

    // 1. Reversing shaft direction logic
    this.reverseTimer -= dt;
    if (this.reverseTimer <= 1.8 && this.reverseTimer > 0) {
      this.reverseWarning = this.reverseTimer;
    } else if (this.reverseTimer <= 0) {
      this.driveDir *= -1;
      this.reverseWarning = 0;
      this.reverseTimer = Math.max(4.5, 8.8 - this.phase * 1.1) + Math.random() * 2.5;
      this.shake = Math.max(this.shake, 10);
      this.magicInk.triggerBurst(640, 315, PALETTE.goldLight);
    }

    // 2. Unpredictable pressure surges
    this.surgeTimer -= dt;
    if (this.surgeTimer <= 0) {
      const dir = Math.random() < 0.65 ? 1 : -1;
      const magnitude = 0.14 + Math.random() * 0.14;
      this.targetRpm = Math.max(0.16, Math.min(0.98, this.targetRpm + dir * magnitude));
      this.surgeActive = 1.6;
      this.surgeBanner = dir > 0 ? 'PRESSURE SURGE ▲' : 'PRESSURE DROP ▼';
      this.shake = Math.max(this.shake, 12);
      this.surgeTimer = Math.max(3.2, 6.2 - this.phase * 0.8) + Math.random() * 2.4;
      this.particles.emitInkBurst(640, 315, 18, dir > 0 ? PALETTE.vermilionGlow : PALETTE.cyanGlow);
    }
    if (this.surgeActive > 0) {
      this.surgeActive = Math.max(0, this.surgeActive - dt);
    }

    // 3. Fast-moving ink spills
    this.spillSpawnTimer -= dt;
    if (this.spillSpawnTimer <= 0) {
      const fromLeft = Math.random() < 0.5;
      this.spills.push({
        x: fromLeft ? -30 : VIRTUAL_WIDTH + 30,
        y: VIRTUAL_HEIGHT - 68,
        vx: (fromLeft ? 1 : -1) * (170 + this.phase * 65 + Math.random() * 80),
        r: 22,
        color: Math.random() < 0.5 ? PALETTE.vermilionGlow : PALETTE.cyanGlow,
      });
      this.spillSpawnTimer = Math.max(1.4, 3.2 - this.phase * 0.5) + Math.random() * 1.1;
    }

    for (let i = this.spills.length - 1; i >= 0; i--) {
      const s = this.spills[i];
      s.x += s.vx * dt;
      // If spill reaches center hazard pistons without being sealed
      if (Math.abs(s.x - 640) < 36) {
        this.stability = Math.max(0, this.stability - 0.16);
        this.shake = Math.max(this.shake, 14);
        this.particles.emitInkBurst(s.x, s.y, 16, PALETTE.vermilionGlow);
        this.spills.splice(i, 1);
        if (this.stability <= 0) {
          this.failed = true;
        }
      }
    }

    // 4. Synchronization check
    this.rpm += (this.targetRpm - this.rpm) * Math.min(1, dt * 4.2);
    this.driveAngle += dt * this.driveDir * (0.75 + this.rpm * 3.4);

    this.inSync = this.rpm >= this.syncMin && this.rpm <= this.syncMax;
    if (this.inSync) {
      this.syncProgress = Math.min(1, this.syncProgress + dt * (0.24 - this.phase * 0.03));
      this.stability = Math.min(1, this.stability + dt * 0.04);
      if (this.syncProgress >= 1) {
        if (this.phase < this.maxPhases) {
          this._configurePhase(this.phase + 1);
          this.magicInk.triggerBurst(640, 315, PALETTE.goldLight);
          this.particles.emitInkBurst(640, 315, 24, PALETTE.goldLight);
        } else {
          this.completed = true;
          this.magicInk.triggerBurst(640, 315, PALETTE.cyanGlow);
        }
      }
    } else if (this.rpm > 0.84 || this.rpm < 0.18) {
      this.stability = Math.max(0, this.stability - dt * 0.08);
      if (this.stability <= 0) this.failed = true;
    }

    // Redline visuals
    if (this.rpm > 0.78 || this.surgeActive > 0) {
      this.dangerFlash = 0.5 + 0.5 * Math.sin(this.time * 12);
      this.shake = Math.max(this.shake, (this.rpm > 0.78 ? (this.rpm - 0.78) * 18 : 6));
    } else {
      this.dangerFlash *= 0.9;
      this.shake *= 0.85;
    }

    for (const b of this.bubbles) {
      b.ry -= b.speed * (0.8 + this.rpm * 1.4) * dt;
      if (b.ry < 0) b.ry = 1;
    }

    this.magicInk.update(dt);
    this.particles.update(dt, this.rpm * 1.7);
  }

  _trySealSpill(px, py) {
    for (let i = this.spills.length - 1; i >= 0; i--) {
      const s = this.spills[i];
      if (Math.hypot(px - s.x, py - s.y) < s.r + 28) {
        this.particles.emitInkBurst(s.x, s.y, 14, s.color);
        this.magicInk.triggerBurst(s.x, s.y, s.color);
        this.spills.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  render(ctx) {
    ctx.save();
    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    this._renderDarkParchment(ctx);
    this._renderDriveBelts(ctx);
    this._renderFlywheels(ctx);
    this._renderCatwalkAndPistons(ctx);
    this._renderReservoirs(ctx);
    this._renderSpills(ctx);
    this._renderBrushStrokes(ctx);
    this._renderAtmosphereOverlay(ctx);
    this._renderHUD(ctx);

    this.magicInk.renderWisps(ctx);
    this.magicInk.renderBursts(ctx);
    this.particles.renderSparks(ctx);

    if (this.completed || this.failed) {
      this._renderEndOverlay(ctx);
    }
    ctx.restore();
  }

  _renderDarkParchment(ctx) {
    const grad = ctx.createRadialGradient(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.36, 70, VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.5, 820);
    grad.addColorStop(0, '#302521');
    grad.addColorStop(0.52, '#1d161a');
    grad.addColorStop(1, '#0d0a0f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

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

    this.magicInk.renderRuneCircle(ctx, 640, 315, 195, this.inSync ? PALETTE.cyanGlow : PALETTE.vermilionGlow, 0.16 + this.rpm * 0.16);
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

      ctx.save();
      ctx.strokeStyle = this.reverseWarning > 0 ? PALETTE.vermilionGlow : '#b5843f';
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

      ctx.beginPath();
      ctx.arc(0, 0, fw.r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = Math.max(6, fw.r * 0.1);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * fw.r * 0.22, Math.sin(a) * fw.r * 0.22);
        ctx.lineTo(Math.cos(a) * fw.r * 0.72, Math.sin(a) * fw.r * 0.72);
        ctx.stroke();
      }

      ctx.fillStyle = '#181216';
      ctx.beginPath();
      ctx.arc(0, 0, fw.r * 0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.inSync ? PALETTE.cyanGlow : fw.core;
      ctx.shadowColor = this.inSync ? PALETTE.cyanGlow : fw.core;
      ctx.shadowBlur = 12 + this.rpm * 14;
      ctx.beginPath();
      ctx.arc(0, 0, fw.r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();

      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(243, 212, 133, 0.75)';
      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`FLYWHEEL ${fw.id}`, fw.x, fw.y + fw.r + 30);
      ctx.restore();
    }
  }

  _renderCatwalkAndPistons(ctx) {
    for (const ps of this.pistons) {
      const offset = Math.sin(this.driveAngle * 1.4 + ps.phase) * ps.amp;
      const topY = ps.baseY - offset;

      ctx.fillStyle = '#473934';
      ctx.fillRect(ps.x + 12, topY + 26, ps.w - 24, VIRTUAL_HEIGHT - topY);

      ctx.fillStyle = '#251e22';
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.fillRect(ps.x, topY, ps.w, 34);
      ctx.strokeRect(ps.x, topY, ps.w, 34);

      ctx.fillStyle = PALETTE.vermilion;
      ctx.fillRect(ps.x + 4, topY + 22, ps.w - 8, 7);
    }

    ctx.fillStyle = '#141016';
    ctx.fillRect(0, VIRTUAL_HEIGHT - 44, VIRTUAL_WIDTH, 44);
    ctx.fillStyle = 'rgba(217, 164, 65, 0.35)';
    ctx.fillRect(0, VIRTUAL_HEIGHT - 44, VIRTUAL_WIDTH, 3);
  }

  _renderReservoirs(ctx) {
    for (let i = 0; i < this.reservoirs.length; i++) {
      const vat = this.reservoirs[i];
      const glow = ctx.createRadialGradient(vat.x + vat.w * 0.5, vat.y + vat.h * 0.5, 20, vat.x + vat.w * 0.5, vat.y + vat.h * 0.5, vat.w * 1.25);
      glow.addColorStop(0, vat.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(vat.x - 40, vat.y - 40, vat.w + 80, vat.h + 80);

      ctx.fillStyle = 'rgba(18, 14, 22, 0.85)';
      ctx.beginPath();
      ctx.roundRect(vat.x, vat.y, vat.w, vat.h, 12);
      ctx.fill();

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

      ctx.fillStyle = 'rgba(255, 225, 210, 0.45)';
      for (const b of this.bubbles) {
        if (b.vatIndex !== i) continue;
        ctx.beginPath();
        ctx.arc(vat.x + b.rx * vat.w, surfaceY + b.ry * (liquidHeight - 10), b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(vat.x, vat.y, vat.w, vat.h, 12);
      ctx.stroke();

      ctx.fillStyle = '#5c4125';
      ctx.fillRect(vat.x - 6, vat.y - 10, vat.w + 12, 16);
      ctx.fillRect(vat.x - 6, vat.y + vat.h - 8, vat.w + 12, 16);

      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.washiLight;
      ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(vat.label, vat.x + vat.w * 0.5, vat.y + vat.h + 24);
    }
  }

  _renderSpills(ctx) {
    ctx.save();
    for (const s of this.spills) {
      const glow = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.r * 1.9);
      glow.addColorStop(0, s.color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#120d16';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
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
      ctx.globalAlpha = s.alpha * 0.85;
      ctx.strokeStyle = PALETTE.vermilionGlow;
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineWidth = s.points[i].w;
        ctx.beginPath();
        ctx.moveTo(s.points[i - 1].x, s.points[i - 1].y);
        ctx.lineTo(s.points[i].x, s.points[i].y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _renderAtmosphereOverlay(ctx) {
    if (this.dangerFlash > 0.02) {
      ctx.save();
      ctx.strokeStyle = `rgba(214, 59, 47, ${this.dangerFlash * 0.48})`;
      ctx.lineWidth = 34;
      ctx.strokeRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      ctx.restore();
    }

    const vig = ctx.createRadialGradient(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.45, 260, VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.5, 780);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }

  _renderHUD(ctx) {
    ctx.save();
    // Back button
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

    // Phase & title
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`PHASE ${this.phase}/${this.maxPhases}  //  SHAFT ${this.driveDir > 0 ? 'CW ↻' : 'CCW ↺'}`, VIRTUAL_WIDTH * 0.5, 28);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('FORBIDDEN INK LABORATORY', VIRTUAL_WIDTH * 0.5, 54);

    // Synchronization RPM Target Bar
    const barX = 410;
    const barY = 78;
    const barW = 460;
    const barH = 18;
    ctx.fillStyle = 'rgba(18, 14, 22, 0.9)';
    ctx.fillRect(barX, barY, barW, barH);

    // Target sync zone
    ctx.fillStyle = this.inSync ? 'rgba(62, 198, 216, 0.65)' : 'rgba(217, 164, 65, 0.45)';
    ctx.fillRect(barX + barW * this.syncMin, barY, barW * (this.syncMax - this.syncMin), barH);

    // Current RPM marker
    const markerX = barX + barW * this.rpm;
    ctx.fillStyle = this.inSync ? PALETTE.cyanGlow : PALETTE.vermilionGlow;
    ctx.fillRect(markerX - 4, barY - 4, 8, barH + 8);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barW, barH);

    // Sync progress bar underneath
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(barX, barY + 24, barW, 6);
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.fillRect(barX, barY + 24, barW * this.syncProgress, 6);

    // Top-right RPM & restricted charges
    ctx.textAlign = 'right';
    ctx.fillStyle = this.rpm > 0.78 ? PALETTE.vermilionGlow : PALETTE.goldLight;
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${Math.floor(this.rpm * 10000)} RPM`, VIRTUAL_WIDTH - 28, 36);

    // Adjustment charges pips
    for (let i = 0; i < this.maxCharges; i++) {
      ctx.fillStyle = i < this.charges ? PALETTE.cyanGlow : 'rgba(255,255,255,0.16)';
      ctx.fillRect(VIRTUAL_WIDTH - 28 - (this.maxCharges - i) * 20, 48, 14, 10);
    }
    ctx.fillStyle = 'rgba(246, 239, 226, 0.65)';
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('ADJUST CHARGES • TOP=+RPM BOT=-RPM', VIRTUAL_WIDTH - 28, 72);

    // Warnings (reverse shaft / pressure surge)
    ctx.textAlign = 'center';
    if (this.reverseWarning > 0) {
      ctx.fillStyle = PALETTE.goldLight;
      ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`⚠ SHAFT REVERSING IN ${this.reverseWarning.toFixed(1)}s`, VIRTUAL_WIDTH * 0.5, 134);
    } else if (this.surgeActive > 0) {
      ctx.fillStyle = PALETTE.vermilionGlow;
      ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`⚠ ${this.surgeBanner}`, VIRTUAL_WIDTH * 0.5, 134);
    }

    // Stability bar bottom center
    const stabW = 240;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(VIRTUAL_WIDTH * 0.5 - stabW * 0.5, VIRTUAL_HEIGHT - 28, stabW, 12);
    ctx.fillStyle = this.stability > 0.35 ? PALETTE.goldLight : PALETTE.vermilionGlow;
    ctx.fillRect(VIRTUAL_WIDTH * 0.5 - stabW * 0.5, VIRTUAL_HEIGHT - 28, stabW * this.stability, 12);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CHAMBER STABILITY', VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT - 34);
    ctx.restore();
  }

  _renderEndOverlay(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 14, 0.78)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = this.completed ? PALETTE.cyanGlow : PALETTE.vermilionGlow;
    ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this.completed ? 'LABORATORY SYNCHRONIZED' : 'CONTAINMENT BREACHED', VIRTUAL_WIDTH * 0.5, 320);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press ENTER or SPACE to retry  •  ESC for Menu', VIRTUAL_WIDTH * 0.5, 376);
    ctx.restore();
  }
}
