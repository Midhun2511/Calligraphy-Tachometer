import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { MagicInkEffects } from '../effects/magicInk.js';
import { ParticleSystem } from '../effects/particles.js';

const STORAGE_KEY = 'calligraphy_tachometer_campaign_v1';

export const CAMPAIGN_LEVELS = [
  {
    id: 1,
    name: 'I. Ink Courtyard',
    difficulty: 'EASY',
    objective: 'Sync 2 flywheels inside the golden band before time expires.',
    flywheelCount: 2,
    speedMult: 0.75,
    pressureSensitivity: 0.6,
    timeLimit: 60,
    syncMin: 0.36,
    syncMax: 0.72,
    fillRate: 0.24,
    surgeInterval: 99,
    reverseInterval: 99,
    spillInterval: 99,
    spillSpeed: 0,
    maxCharges: 8,
    accent: PALETTE.cyanGlow,
    bgTop: '#1d2430',
    bgBot: '#10141c',
  },
  {
    id: 2,
    name: 'II. Brass Workshop',
    difficulty: 'NORMAL',
    objective: 'Balance 3 flywheels through pressure shifts & seal ink spills.',
    flywheelCount: 3,
    speedMult: 1.0,
    pressureSensitivity: 0.9,
    timeLimit: 70,
    syncMin: 0.42,
    syncMax: 0.69,
    fillRate: 0.21,
    surgeInterval: 6.2,
    reverseInterval: 99,
    spillInterval: 4.0,
    spillSpeed: 145,
    maxCharges: 7,
    accent: PALETTE.goldLight,
    bgTop: '#292118',
    bgBot: '#14100d',
  },
  {
    id: 3,
    name: 'III. Clockwork Factory',
    difficulty: 'HARD',
    objective: 'Sync 4 reversing flywheels while sealing faster ink spills.',
    flywheelCount: 4,
    speedMult: 1.3,
    pressureSensitivity: 1.2,
    timeLimit: 75,
    syncMin: 0.48,
    syncMax: 0.70,
    fillRate: 0.19,
    surgeInterval: 5.0,
    reverseInterval: 7.5,
    spillInterval: 3.1,
    spillSpeed: 190,
    maxCharges: 6,
    accent: PALETTE.gold,
    bgTop: '#261e24',
    bgBot: '#120d13',
  },
  {
    id: 4,
    name: 'IV. Forbidden Ink Lab',
    difficulty: 'VERY HARD',
    objective: 'Master 5 flywheels under frequent surges & limited charges.',
    flywheelCount: 5,
    speedMult: 1.65,
    pressureSensitivity: 1.55,
    timeLimit: 80,
    syncMin: 0.54,
    syncMax: 0.72,
    fillRate: 0.17,
    surgeInterval: 3.9,
    reverseInterval: 5.8,
    spillInterval: 2.3,
    spillSpeed: 235,
    maxCharges: 5,
    accent: PALETTE.vermilionGlow,
    bgTop: '#29151a',
    bgBot: '#110a0f',
  },
  {
    id: 5,
    name: 'V. Grand Ink Tower',
    difficulty: 'BOSS',
    objective: 'Stabilize all 5 overdrive flywheels against Lord Obsidian.',
    flywheelCount: 5,
    speedMult: 2.0,
    pressureSensitivity: 1.9,
    timeLimit: 90,
    syncMin: 0.60,
    syncMax: 0.75,
    fillRate: 0.15,
    surgeInterval: 3.0,
    reverseInterval: 4.6,
    spillInterval: 1.85,
    spillSpeed: 275,
    maxCharges: 5,
    accent: PALETTE.vermilionGlow,
    bgTop: '#1d0d24',
    bgBot: '#09060c',
  },
];

/**
 * Five-level playable campaign with unlocking, difficulty progression,
 * objectives, localStorage completion tracking, restart, and automatic
 * progression to the next level after victory.
 */
export class CampaignScreen {
  constructor(onBackToMenu, onAllComplete = null) {
    this.onBackToMenu = onBackToMenu;
    this.onAllComplete = onAllComplete;
    this.magicInk = new MagicInkEffects();
    this.particles = new ParticleSystem();

    this.mode = 'select'; // 'select' | 'playing' | 'victory' | 'defeat'
    this.time = 0;
    this.driveAngle = 0;
    this.driveDir = 1;

    // Persistent progress
    this.progress = this._loadProgress();

    // Active level state
    this.levelIndex = 0;
    this.rpm = 0.5;
    this.targetRpm = 0.5;
    this.sync = 0;
    this.stability = 1;
    this.charges = 8;
    this.regenTimer = 0;
    this.surgeTimer = 5;
    this.reverseTimer = 8;
    this.spillTimer = 3;
    this.spills = [];
    this.bannerText = '';
    this.bannerTimer = 0;
    this.autoNextTimer = 0;
    this.levelElapsed = 0;
    this.shake = 0;

    this.backBtn = { x: 28, y: 24, w: 120, h: 36 };
    this.restartBtn = { x: 162, y: 24, w: 112, h: 36 };
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.unlocked === 'number') {
          return {
            unlocked: Math.max(1, Math.min(5, parsed.unlocked)),
            completed: parsed.completed || {},
            bestTimes: parsed.bestTimes || {},
          };
        }
      }
    } catch {
      // Fallback to default in-memory state
    }
    return { unlocked: 1, completed: {}, bestTimes: {} };
  }

  _saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    } catch {
      // Ignore storage errors
    }
  }

  enter(startIndex = null) {
    this.time = 0;
    if (startIndex !== null && startIndex >= 0 && startIndex < CAMPAIGN_LEVELS.length) {
      this.startLevel(startIndex);
    } else {
      this.mode = 'select';
    }
  }

  startLevel(index) {
    if (index >= this.progress.unlocked) return;
    const lv = CAMPAIGN_LEVELS[index];
    this.levelIndex = index;
    this.mode = 'playing';
    this.rpm = 0.5;
    this.targetRpm = 0.5;
    this.driveDir = 1;
    this.sync = 0;
    this.stability = 1;
    this.charges = lv.maxCharges;
    this.regenTimer = 0;
    this.surgeTimer = lv.surgeInterval;
    this.reverseTimer = lv.reverseInterval;
    this.spillTimer = lv.spillInterval;
    this.spills = [];
    this.bannerText = lv.name;
    this.bannerTimer = 2.0;
    this.autoNextTimer = 0;
    this.levelElapsed = 0;
    this.shake = 0;
  }

  _hitRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  update(dt, input) {
    this.time += dt;
    const p = input.pointer;

    if (input.wasKeyJustPressed('Escape')) {
      if (this.mode === 'select') {
        if (this.onBackToMenu) this.onBackToMenu();
      } else {
        this.mode = 'select';
      }
      return;
    }

    if (this.mode === 'select') {
      if (p.justPressed) {
        if (this._hitRect(p.x, p.y, this.backBtn)) {
          if (this.onBackToMenu) this.onBackToMenu();
          return;
        }
        for (let i = 0; i < CAMPAIGN_LEVELS.length; i++) {
          const card = { x: 240, y: 126 + i * 106, w: 800, h: 88 };
          if (this._hitRect(p.x, p.y, card) && i < this.progress.unlocked) {
            this.magicInk.triggerBurst(card.x + card.w * 0.5, card.y + card.h * 0.5, CAMPAIGN_LEVELS[i].accent);
            this.startLevel(i);
            return;
          }
        }
      }
      this.magicInk.update(dt);
      this.particles.update(dt, 0.35);
      return;
    }

    if (this.mode === 'victory') {
      this.autoNextTimer -= dt;
      if (
        this.autoNextTimer <= 0 ||
        input.wasKeyJustPressed('Enter') ||
        input.wasKeyJustPressed('Space')
      ) {
        if (this.levelIndex < CAMPAIGN_LEVELS.length - 1) {
          this.startLevel(this.levelIndex + 1);
        } else if (this.onAllComplete) {
          this.onAllComplete();
        } else {
          this.mode = 'select';
        }
      }
      this.magicInk.update(dt);
      this.particles.update(dt, 0.6);
      return;
    }

    if (this.mode === 'defeat') {
      if (input.wasKeyJustPressed('Enter') || input.wasKeyJustPressed('Space') || input.wasKeyJustPressed('KeyR')) {
        this.startLevel(this.levelIndex);
      } else if (p.justPressed && this._hitRect(p.x, p.y, this.restartBtn)) {
        this.startLevel(this.levelIndex);
      } else if (p.justPressed && this._hitRect(p.x, p.y, this.backBtn)) {
        this.mode = 'select';
      }
      this.magicInk.update(dt);
      return;
    }

    // Active gameplay update
    const lv = CAMPAIGN_LEVELS[this.levelIndex];
    this.levelElapsed += dt;
    if (this.levelElapsed >= lv.timeLimit) {
      this.mode = 'defeat';
      return;
    }
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);

    if (input.wasKeyJustPressed('KeyR') || (p.justPressed && this._hitRect(p.x, p.y, this.restartBtn))) {
      this.startLevel(this.levelIndex);
      return;
    }
    if (p.justPressed && this._hitRect(p.x, p.y, this.backBtn)) {
      this.mode = 'select';
      return;
    }

    // Charge regeneration
    if (this.charges < lv.maxCharges) {
      this.regenTimer += dt;
      if (this.regenTimer >= 3.2) {
        this.regenTimer = 0;
        this.charges++;
      }
    }

    // Seal spills or adjust RPM
    if (p.justPressed) {
      const sealed = this._trySealSpill(p.x, p.y);
      if (!sealed && this.charges > 0) {
        this.charges--;
        const delta = p.y < VIRTUAL_HEIGHT * 0.5 ? 0.12 : -0.12;
        this.targetRpm = Math.max(0.14, Math.min(0.96, this.targetRpm + delta));
        this.magicInk.triggerBurst(p.x, p.y, delta > 0 ? PALETTE.vermilionGlow : PALETTE.cyanGlow);
      }
    }
    if (p.down) this._trySealSpill(p.x, p.y);

    // Pressure surges
    this.surgeTimer -= dt;
    if (this.surgeTimer <= 0) {
      const dir = Math.random() < 0.6 ? 1 : -1;
      this.targetRpm = Math.max(0.15, Math.min(0.96, this.targetRpm + dir * (0.12 + this.levelIndex * 0.025)));
      this.bannerText = dir > 0 ? 'PRESSURE SURGE ▲' : 'PRESSURE DROP ▼';
      this.bannerTimer = 1.4;
      this.shake = 10;
      this.surgeTimer = lv.surgeInterval;
    }

    // Shaft reversal
    this.reverseTimer -= dt;
    if (this.reverseTimer <= 0) {
      this.driveDir *= -1;
      this.bannerText = this.driveDir > 0 ? 'SHAFT CW ↻' : 'SHAFT CCW ↺';
      this.bannerTimer = 1.4;
      this.shake = 10;
      this.reverseTimer = lv.reverseInterval;
    }

    // Ink spills
    if (lv.spillSpeed > 0) {
      this.spillTimer -= dt;
      if (this.spillTimer <= 0) {
        const fromLeft = Math.random() < 0.5;
        this.spills.push({
          x: fromLeft ? -25 : VIRTUAL_WIDTH + 25,
          y: VIRTUAL_HEIGHT - 84,
          vx: (fromLeft ? 1 : -1) * lv.spillSpeed,
          r: 22,
          color: lv.accent,
        });
        this.spillTimer = lv.spillInterval;
      }
    }

    for (let i = this.spills.length - 1; i >= 0; i--) {
      const s = this.spills[i];
      s.x += s.vx * dt;
      if (Math.abs(s.x - 640) < 38) {
        this.stability = Math.max(0, this.stability - 0.18);
        this.shake = 14;
        this.particles.emitInkBurst(s.x, s.y, 14, PALETTE.vermilionGlow);
        this.spills.splice(i, 1);
        if (this.stability <= 0) {
          this.mode = 'defeat';
          return;
        }
      }
    }

    this.rpm += (this.targetRpm - this.rpm) * Math.min(1, dt * 4.5);
    this.driveAngle += dt * this.driveDir * (0.65 + this.rpm * 2.8) * lv.speedMult;
    this.shake *= 0.88;

    const inSync = this.rpm >= lv.syncMin && this.rpm <= lv.syncMax;
    if (inSync) {
      this.sync = Math.min(1, this.sync + dt * lv.fillRate);
      if (this.sync >= 1) {
        this._handleVictory();
      }
    } else if (this.rpm > 0.85 || this.rpm < 0.16) {
      this.stability = Math.max(0, this.stability - dt * 0.09 * lv.pressureSensitivity);
      if (this.stability <= 0) this.mode = 'defeat';
    }

    this.magicInk.update(dt);
    this.particles.update(dt, this.rpm * 1.4);
  }

  _trySealSpill(px, py) {
    for (let i = this.spills.length - 1; i >= 0; i--) {
      const s = this.spills[i];
      if (Math.hypot(px - s.x, py - s.y) < s.r + 28) {
        this.particles.emitInkBurst(s.x, s.y, 12, s.color);
        this.spills.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  _handleVictory() {
    const lv = CAMPAIGN_LEVELS[this.levelIndex];
    this.progress.completed[lv.id] = true;
    const prevBest = this.progress.bestTimes[lv.id];
    if (!prevBest || this.levelElapsed < prevBest) {
      this.progress.bestTimes[lv.id] = Number(this.levelElapsed.toFixed(1));
    }
    if (this.progress.unlocked < lv.id + 1 && lv.id < CAMPAIGN_LEVELS.length) {
      this.progress.unlocked = lv.id + 1;
    }
    this._saveProgress();

    this.mode = 'victory';
    this.autoNextTimer = 2.6;
    this.magicInk.triggerBurst(640, 360, PALETTE.goldLight);
    this.particles.emitInkBurst(640, 360, 26, lv.accent);
  }

  render(ctx) {
    if (this.mode === 'select') {
      this._renderLevelSelect(ctx);
      return;
    }

    const lv = CAMPAIGN_LEVELS[this.levelIndex];
    ctx.save();
    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    const bg = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    bg.addColorStop(0, lv.bgTop);
    bg.addColorStop(1, lv.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Central flywheel visualizer
    ctx.save();
    ctx.translate(640, 370);
    ctx.rotate(this.driveAngle);
    ctx.strokeStyle = lv.accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 128, Math.sin(a) * 128);
      ctx.stroke();
    }
    ctx.restore();

    // Catwalk & spills
    ctx.fillStyle = '#120d16';
    ctx.fillRect(0, VIRTUAL_HEIGHT - 56, VIRTUAL_WIDTH, 56);
    for (const s of this.spills) {
      ctx.fillStyle = '#140e1a';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    this.magicInk.renderWisps(ctx);
    this.magicInk.renderBursts(ctx);
    this.particles.renderSparks(ctx);
    this._renderPlayHUD(ctx, lv);

    if (this.mode === 'victory') {
      this._renderVictoryOverlay(ctx, lv);
    } else if (this.mode === 'defeat') {
      this._renderDefeatOverlay(ctx);
    }
    ctx.restore();
  }

  _renderLevelSelect(ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    bg.addColorStop(0, '#181421');
    bg.addColorStop(1, '#0c0910');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Back button
    ctx.fillStyle = 'rgba(20, 15, 24, 0.9)';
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
    ctx.fillText('← MENU', this.backBtn.x + this.backBtn.w * 0.5, this.backBtn.y + this.backBtn.h * 0.5);

    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CAMPAIGN LEVELS', VIRTUAL_WIDTH * 0.5, 62);

    const completedCount = Object.keys(this.progress.completed).length;
    ctx.fillStyle = 'rgba(246, 239, 226, 0.72)';
    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Completed: ${completedCount}/5  •  Unlocked: ${this.progress.unlocked}/5`, VIRTUAL_WIDTH * 0.5, 96);

    for (let i = 0; i < CAMPAIGN_LEVELS.length; i++) {
      const lv = CAMPAIGN_LEVELS[i];
      const unlocked = i < this.progress.unlocked;
      const done = Boolean(this.progress.completed[lv.id]);
      const y = 126 + i * 106;

      ctx.fillStyle = unlocked ? 'rgba(28, 22, 36, 0.92)' : 'rgba(18, 15, 22, 0.55)';
      ctx.strokeStyle = done ? PALETTE.cyanGlow : unlocked ? lv.accent : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = done ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(240, y, 800, 88, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = unlocked ? PALETTE.washiLight : 'rgba(255,255,255,0.35)';
      ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(unlocked ? lv.name : `🔒 ${lv.name}`, 270, y + 32);

      ctx.fillStyle = unlocked ? 'rgba(246, 239, 226, 0.72)' : 'rgba(255,255,255,0.28)';
      ctx.font = '500 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(lv.objective, 270, y + 60);

      ctx.textAlign = 'right';
      ctx.fillStyle = done ? PALETTE.cyanGlow : unlocked ? lv.accent : 'rgba(255,255,255,0.3)';
      ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
      const status = done
        ? `✓ CLEARED (${this.progress.bestTimes[lv.id] || '--'}s)`
        : unlocked
        ? lv.difficulty
        : 'LOCKED';
      ctx.fillText(status, 1012, y + 44);
    }
  }

  _renderPlayHUD(ctx, lv) {
    ctx.save();
    // Back & Restart buttons
    for (const [btn, label] of [[this.backBtn, '← LEVELS'], [this.restartBtn, '↻ RESTART']]) {
      ctx.fillStyle = 'rgba(20, 15, 24, 0.88)';
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.washiLight;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(label, btn.x + btn.w * 0.5, btn.y + btn.h * 0.5);
    }

    // RPM Sync bar
    const bx = 410;
    const by = 64;
    const bw = 460;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(bx, by, bw, 18);
    ctx.fillStyle = lv.accent;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(bx + bw * lv.syncMin, by, bw * (lv.syncMax - lv.syncMin), 18);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.washiLight;
    ctx.fillRect(bx + bw * this.rpm - 4, by - 4, 8, 26);

    // Sync Progress
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(bx, by + 26, bw, 8);
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.fillRect(bx, by + 26, bw * this.sync, 8);

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
    const timeLeft = Math.max(0, lv.timeLimit - this.levelElapsed).toFixed(1);
    ctx.fillText(`${lv.name}  •  ${lv.flywheelCount} FLYWHEELS  •  ${timeLeft}s`, VIRTUAL_WIDTH * 0.5, 36);

    if (this.bannerTimer > 0) {
      ctx.fillStyle = PALETTE.goldLight;
      ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(this.bannerText, VIRTUAL_WIDTH * 0.5, 134);
    }

    // Charges & stability
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`CHARGES: ${this.charges}/${lv.maxCharges}`, VIRTUAL_WIDTH - 28, 36);
    ctx.fillStyle = 'rgba(246, 239, 226, 0.72)';
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('TOP=+RPM  •  BOTTOM=-RPM  •  R=RESTART', VIRTUAL_WIDTH - 28, 56);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(490, VIRTUAL_HEIGHT - 32, 300, 12);
    ctx.fillStyle = this.stability > 0.35 ? PALETTE.goldLight : PALETTE.vermilionGlow;
    ctx.fillRect(490, VIRTUAL_HEIGHT - 32, 300 * this.stability, 12);
    ctx.restore();
  }

  _renderVictoryOverlay(ctx, lv) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 14, 0.78)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${lv.name} CLEARED!`, VIRTUAL_WIDTH * 0.5, 310);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
    const nextLabel =
      this.levelIndex < CAMPAIGN_LEVELS.length - 1
        ? `Advancing to next level in ${Math.max(0, this.autoNextTimer).toFixed(1)}s...`
        : 'All 5 levels complete! Advancing to Finale...';
    ctx.fillText(nextLabel, VIRTUAL_WIDTH * 0.5, 366);
    ctx.restore();
  }

  _renderDefeatOverlay(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 14, 0.8)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SYNCHRONIZATION LOST', VIRTUAL_WIDTH * 0.5, 310);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press R / ENTER to Restart  •  ESC for Level Select', VIRTUAL_WIDTH * 0.5, 366);
    ctx.restore();
  }
}
