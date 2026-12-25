import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { MagicInkEffects } from '../magicInk.js';
import { ParticleSystem } from '../particles.js';
import { drawLordObsidian } from '../entities/characters.js';

/**
 * The Grand Ink Tower — Final Boss Arena featuring:
 * - Five monumental interconnected flywheels linked by glowing energy conduits
 * - Enormous steampunk cathedral pillars, pendulum arches, and obsidian dais
 * - Swirling magical ink storms with occasional ink-lightning strikes
 * - Dramatic eclipse & spotlight volumetric lighting
 * - Interactive Lord Obsidian boss encounter
 */
export class GrandInkTower {
  constructor(onBackToMenu) {
    this.onBackToMenu = onBackToMenu;
    this.magicInk = new MagicInkEffects();
    this.particles = new ParticleSystem();

    this.time = 0;
    this.driveAngle = 0;
    this.driveDir = 1;
    this.rpm = 0.55;
    this.shake = 0;

    // Boss state
    this.bossMaxHp = 100;
    this.bossHp = 100;
    this.bossHitFlash = 0;
    this.playerHp = 100;
    this.phase = 1;
    this.victory = false;
    this.defeat = false;

    // Boss orb projectiles during ink storm
    this.orbs = [];
    this.orbTimer = 2.0;

    // Magical ink storm streaks
    this.stormDrops = [];
    for (let i = 0; i < 65; i++) {
      this.stormDrops.push({
        x: Math.random() * (VIRTUAL_WIDTH + 300),
        y: Math.random() * VIRTUAL_HEIGHT,
        len: 18 + Math.random() * 44,
        speed: 420 + Math.random() * 380,
        color: i % 4 === 0 ? PALETTE.vermilionGlow : i % 3 === 0 ? PALETTE.cyanGlow : '#2b2038',
        alpha: 0.25 + Math.random() * 0.45,
      });
    }

    // Ink-lightning state
    this.lightningAlpha = 0;
    this.lightningTimer = 4.2;
    this.lightningX = 640;

    // Five monumental interconnected flywheels arranged in a grand arc
    this.flywheels = [
      { id: 'I', x: 175, y: 290, r: 95, teeth: 18, ratio: 1.0, rim: '#d9a441', core: PALETTE.cyanGlow },
      { id: 'II', x: 375, y: 175, r: 80, teeth: 16, ratio: -1.18, rim: '#c99b4f', core: PALETTE.vermilionGlow },
      { id: 'III', x: 640, y: 150, r: 122, teeth: 24, ratio: 0.8, rim: PALETTE.vermilionGlow, core: PALETTE.goldLight },
      { id: 'IV', x: 905, y: 175, r: 80, teeth: 16, ratio: -1.18, rim: '#c99b4f', core: PALETTE.vermilionGlow },
      { id: 'V', x: 1105, y: 290, r: 95, teeth: 18, ratio: 1.0, rim: '#d9a441', core: PALETTE.cyanGlow },
    ];

    this.bossPos = { x: 640, y: 410 };
    this.backBtn = { x: 28, y: 24, w: 120, h: 38 };
    this.strokes = [];
    this.currentStroke = null;
  }

  enter() {
    this.time = 0;
    this.bossHp = this.bossMaxHp;
    this.playerHp = 100;
    this.phase = 1;
    this.victory = false;
    this.defeat = false;
    this.orbs = [];
    this.orbTimer = 1.8;
    this.strokes = [];
    this.currentStroke = null;
    this.shake = 0;
    this.lightningAlpha = 0;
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

    if ((this.victory || this.defeat) && (input.wasKeyJustPressed('Enter') || input.wasKeyJustPressed('Space'))) {
      this.enter();
      return;
    }

    // Update phase from boss HP
    const newPhase = this.bossHp > 60 ? 1 : this.bossHp > 28 ? 2 : 3;
    if (newPhase !== this.phase) {
      this.phase = newPhase;
      this.driveDir *= -1;
      this.shake = 18;
      this.lightningAlpha = 0.85;
      this.magicInk.triggerBurst(this.bossPos.x, this.bossPos.y - 30, PALETTE.vermilionGlow);
    }

    // Brush/strike input to damage Lord Obsidian or deflect ink storm orbs
    if (!this.victory && !this.defeat) {
      if (p.justPressed) {
        this.currentStroke = { points: [{ x: p.x, y: p.y, w: 12 }], alpha: 1 };
        this.strokes.push(this.currentStroke);
        this._handleStrike(p.x, p.y, 4);
      }

      if (p.down && this.currentStroke && p.speed > 1.5) {
        this.currentStroke.points.push({ x: p.x, y: p.y, w: Math.max(3, Math.min(18, 16 - p.speed * 0.14)) });
        if (this.currentStroke.points.length > 65) this.currentStroke.points.shift();
        this._handleStrike(p.x, p.y, dt * 16);
      }

      if (p.justReleased) {
        this.currentStroke = null;
      }

      // Spawn boss ink storm orbs
      this.orbTimer -= dt;
      if (this.orbTimer <= 0) {
        const angle = (Math.random() - 0.5) * Math.PI * 0.9 + Math.PI * 0.5;
        const speed = 155 + this.phase * 48;
        this.orbs.push({
          x: this.bossPos.x + (Math.random() - 0.5) * 90,
          y: this.bossPos.y - 40,
          vx: Math.cos(angle) * speed * (Math.random() < 0.5 ? -0.9 : 0.9),
          vy: 110 + this.phase * 30,
          r: 18,
          color: this.phase === 3 ? PALETTE.vermilionGlow : PALETTE.cyanGlow,
        });
        this.orbTimer = Math.max(0.85, 2.2 - this.phase * 0.42);
      }

      for (let i = this.orbs.length - 1; i >= 0; i--) {
        const o = this.orbs[i];
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        if (o.y > VIRTUAL_HEIGHT - 30) {
          this.playerHp = Math.max(0, this.playerHp - 12);
          this.shake = Math.max(this.shake, 12);
          this.particles.emitInkBurst(o.x, VIRTUAL_HEIGHT - 40, 14, o.color);
          this.orbs.splice(i, 1);
          if (this.playerHp <= 0) this.defeat = true;
        }
      }
    }

    // Fade old strokes
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      if (this.strokes[i] !== this.currentStroke) {
        this.strokes[i].alpha -= dt * 0.4;
        if (this.strokes[i].alpha <= 0) this.strokes.splice(i, 1);
      }
    }

    // Rotate monumental flywheels
    this.rpm = 0.42 + this.phase * 0.16;
    this.driveAngle += dt * this.driveDir * (0.65 + this.rpm * 2.2);

    // Ink storm rain update
    for (const d of this.stormDrops) {
      d.x -= d.speed * 0.35 * dt;
      d.y += d.speed * dt;
      if (d.y > VIRTUAL_HEIGHT + 40 || d.x < -60) {
        d.x = Math.random() * (VIRTUAL_WIDTH + 320);
        d.y = -40 - Math.random() * 80;
      }
    }

    // Periodic ink-lightning strikes
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningAlpha = 0.72;
      this.lightningX = 160 + Math.random() * (VIRTUAL_WIDTH - 320);
      this.lightningTimer = Math.max(2.0, 5.2 - this.phase * 0.9) + Math.random() * 2;
      this.shake = Math.max(this.shake, 8);
    }
    this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 2.6);
    this.bossHitFlash = Math.max(0, this.bossHitFlash - dt * 4);
    this.shake *= 0.88;

    this.magicInk.update(dt);
    this.particles.update(dt, 1.0 + this.phase * 0.4);
  }

  _handleStrike(px, py, dmg) {
    // Check orb deflection first
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      if (Math.hypot(px - o.x, py - o.y) < o.r + 30) {
        this.particles.emitInkBurst(o.x, o.y, 12, o.color);
        this.magicInk.triggerBurst(o.x, o.y, o.color);
        this.orbs.splice(i, 1);
        this.bossHp = Math.max(0, this.bossHp - 3);
        this.bossHitFlash = 0.8;
        if (this.bossHp <= 0) this.victory = true;
        return;
      }
    }

    // Direct strike on Lord Obsidian
    if (Math.hypot(px - this.bossPos.x, py - (this.bossPos.y - 24)) < 98) {
      this.bossHp = Math.max(0, this.bossHp - dmg);
      this.bossHitFlash = 1;
      if (Math.random() < 0.45) {
        this.particles.emitInkBurst(px, py, 4, PALETTE.vermilionGlow);
      }
      if (this.bossHp <= 0) {
        this.victory = true;
        this.magicInk.triggerBurst(this.bossPos.x, this.bossPos.y - 30, PALETTE.goldLight);
      }
    }
  }

  render(ctx) {
    ctx.save();
    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    this._renderTowerSkyAndEclipse(ctx);
    this._renderMechanicalStructures(ctx);
    this._renderEnergyConduitsAndFlywheels(ctx);
    this._renderVolumetricLighting(ctx);
    this._renderBossArenaDais(ctx);
    this._renderLordObsidianBoss(ctx);
    this._renderOrbs(ctx);
    this._renderInkStorm(ctx);
    this._renderBrushStrokes(ctx);
    this._renderLightning(ctx);
    this._renderHUD(ctx);

    this.magicInk.renderWisps(ctx);
    this.magicInk.renderBursts(ctx);
    this.particles.renderSparks(ctx);

    if (this.victory || this.defeat) {
      this._renderEndOverlay(ctx);
    }
    ctx.restore();
  }

  _renderTowerSkyAndEclipse(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    sky.addColorStop(0, '#0a0712');
    sky.addColorStop(0.5, '#1d1226');
    sky.addColorStop(1, '#120b14');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Massive crimson eclipse halo behind central flywheel
    const glow = ctx.createRadialGradient(640, 210, 40, 640, 210, 460);
    glow.addColorStop(0, 'rgba(214, 59, 47, 0.5)');
    glow.addColorStop(0.45, 'rgba(214, 59, 47, 0.16)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    this.magicInk.renderRuneCircle(ctx, 640, 150, 185, PALETTE.goldLight, 0.25);
  }

  _renderMechanicalStructures(ctx) {
    ctx.save();
    // Towering cathedral iron pillars left & right
    const pillars = [65, 290, 990, 1215];
    for (const px of pillars) {
      ctx.fillStyle = '#18121f';
      ctx.fillRect(px - 28, 0, 56, VIRTUAL_HEIGHT);
      ctx.fillStyle = 'rgba(217, 164, 65, 0.18)';
      ctx.fillRect(px - 6, 0, 12, VIRTUAL_HEIGHT);

      // Horizontal rivet ribs
      ctx.fillStyle = '#2d2236';
      for (let ry = 40; ry < VIRTUAL_HEIGHT; ry += 88) {
        ctx.fillRect(px - 34, ry, 68, 12);
      }
    }

    // Sweeping overhead gothic-steampunk arch
    ctx.strokeStyle = '#33263d';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(640, 460, 580, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(217, 164, 65, 0.32)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, 460, 570, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }

  _renderEnergyConduitsAndFlywheels(ctx) {
    // Glowing conduits interconnecting all five flywheels
    ctx.save();
    for (let i = 0; i < this.flywheels.length - 1; i++) {
      const a = this.flywheels[i];
      const b = this.flywheels[i + 1];
      ctx.strokeStyle = '#332535';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.save();
      ctx.strokeStyle = this.phase >= 2 ? PALETTE.vermilionGlow : PALETTE.cyanGlow;
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 14]);
      ctx.lineDashOffset = -this.driveAngle * 42;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Draw the five flywheels
    for (const fw of this.flywheels) {
      ctx.save();
      ctx.translate(fw.x, fw.y);
      ctx.rotate(this.driveAngle * fw.ratio);

      const outer = fw.r + 12;
      const inner = fw.r - 4;
      ctx.fillStyle = '#1a1321';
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

      ctx.lineWidth = Math.max(5, fw.r * 0.08);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * fw.r * 0.2, Math.sin(a) * fw.r * 0.2);
        ctx.lineTo(Math.cos(a) * fw.r * 0.72, Math.sin(a) * fw.r * 0.72);
        ctx.stroke();
      }

      ctx.fillStyle = fw.core;
      ctx.shadowColor = fw.core;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, 0, fw.r * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    }
  }

  _renderVolumetricLighting(ctx) {
    // Dramatic diagonal spotlight beams converging on the arena
    ctx.save();
    const beams = [
      { topX: 260, botX: 640, color: 'rgba(243, 212, 133, 0.07)' },
      { topX: 1020, botX: 640, color: 'rgba(243, 212, 133, 0.07)' },
      { topX: 640, botX: 640, color: 'rgba(214, 59, 47, 0.09)' },
    ];
    for (const b of beams) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.moveTo(b.topX - 60, 0);
      ctx.lineTo(b.topX + 60, 0);
      ctx.lineTo(b.botX + 180, VIRTUAL_HEIGHT);
      ctx.lineTo(b.botX - 180, VIRTUAL_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _renderBossArenaDais(ctx) {
    // Grand obsidian battle platform
    ctx.save();
    ctx.fillStyle = '#140e1c';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(220, VIRTUAL_HEIGHT - 12);
    ctx.lineTo(310, 520);
    ctx.lineTo(970, 520);
    ctx.lineTo(1060, VIRTUAL_HEIGHT - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing arena rune ring on floor
    ctx.strokeStyle = this.phase === 3 ? PALETTE.vermilionGlow : PALETTE.cyanGlow;
    ctx.globalAlpha = 0.45 + Math.sin(this.time * 4) * 0.15;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(640, 560, 260, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _renderLordObsidianBoss(ctx) {
    ctx.save();
    if (this.bossHitFlash > 0.1) {
      ctx.shadowColor = PALETTE.vermilionGlow;
      ctx.shadowBlur = 28 * this.bossHitFlash;
    }
    const hoverY = Math.sin(this.time * 2.2) * 8;
    drawLordObsidian(ctx, this.bossPos.x, this.bossPos.y + hoverY, 1.42, this.time, true);
    ctx.restore();
  }

  _renderOrbs(ctx) {
    ctx.save();
    for (const o of this.orbs) {
      const g = ctx.createRadialGradient(o.x, o.y, 2, o.x, o.y, o.r * 1.9);
      g.addColorStop(0, o.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f0a14';
      ctx.strokeStyle = o.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderInkStorm(ctx) {
    ctx.save();
    ctx.lineWidth = 2;
    for (const d of this.stormDrops) {
      ctx.strokeStyle = d.color;
      ctx.globalAlpha = d.alpha * (0.65 + this.phase * 0.14);
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.35, d.y + d.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderBrushStrokes(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const s of this.strokes) {
      if (s.points.length < 2) continue;
      ctx.globalAlpha = s.alpha * 0.9;
      ctx.strokeStyle = PALETTE.goldLight;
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

  _renderLightning(ctx) {
    if (this.lightningAlpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = this.lightningAlpha;
    ctx.strokeStyle = '#ffffff';
    ctx.shadowColor = PALETTE.cyanGlow;
    ctx.shadowBlur = 22;
    ctx.lineWidth = 4;
    ctx.beginPath();
    let x = this.lightningX;
    ctx.moveTo(x, 0);
    for (let y = 60; y <= VIRTUAL_HEIGHT; y += 70) {
      x += (Math.random() - 0.5) * 48;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 255, 255, ${this.lightningAlpha * 0.18})`;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.restore();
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

    // Boss HP Bar
    const bw = 460;
    const bx = VIRTUAL_WIDTH * 0.5 - bw * 0.5;
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`GRAND INK TOWER  •  LORD OBSIDIAN (PHASE ${this.phase})`, VIRTUAL_WIDTH * 0.5, 24);
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(bx, 38, bw, 16);
    ctx.fillStyle = PALETTE.vermilionGlow;
    ctx.fillRect(bx, 38, bw * (this.bossHp / this.bossMaxHp), 16);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, 38, bw, 16);

    // Player Stability Bar (bottom center)
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(VIRTUAL_WIDTH * 0.5 - 150, VIRTUAL_HEIGHT - 28, 300, 12);
    ctx.fillStyle = PALETTE.cyanGlow;
    ctx.fillRect(VIRTUAL_WIDTH * 0.5 - 150, VIRTUAL_HEIGHT - 28, 300 * (this.playerHp / 100), 12);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('STRIKE BOSS & DEFLECT STORM ORBS', VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT - 38);
    ctx.restore();
  }

  _renderEndOverlay(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 14, 0.8)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = this.victory ? PALETTE.goldLight : PALETTE.vermilionGlow;
    ctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this.victory ? 'LORD OBSIDIAN DEFEATED' : 'CONSUMED BY THE INK STORM', VIRTUAL_WIDTH * 0.5, 320);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press ENTER or SPACE to retry  •  ESC for Menu', VIRTUAL_WIDTH * 0.5, 376);
    ctx.restore();
  }
}
