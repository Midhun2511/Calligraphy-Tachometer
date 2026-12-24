import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { ParticleSystem } from '../effects/particles.js';
import { SteampunkEnvironment } from '../environment/steampunkBg.js';
import { MagicInkEffects } from '../effects/magicInk.js';
import { CHARACTER_ROSTER } from '../entities/characters.js';

const MENU_ITEMS = [
  { id: 'start', label: 'START GAME', glyph: '始', accent: PALETTE.vermilion },
  { id: 'levels', label: 'LEVEL SELECTION', glyph: '章', accent: PALETTE.gold },
  { id: 'settings', label: 'SETTINGS', glyph: '調', accent: PALETTE.cyan },
  { id: 'instructions', label: 'INSTRUCTIONS', glyph: '書', accent: PALETTE.goldLight },
  { id: 'exit', label: 'EXIT', glyph: '終', accent: '#7a687f' },
];

const LEVELS = [
  { id: 1, name: 'I. Ink Courtyard', desc: 'Master steady RPM & basic brush arcs', difficulty: 'EASY', color: PALETTE.cyanGlow },
  { id: 2, name: 'II. Clockwork Foundry', desc: 'Fast gear rhythms & vermilion bursts', difficulty: 'NORMAL', color: PALETTE.goldLight },
  { id: 3, name: 'III. Obsidian Citadel', desc: 'High-speed duel against Lord Obsidian', difficulty: 'HARD', color: PALETTE.vermilionGlow },
];

/**
 * Animated anime-style main menu with atmospheric steampunk background,
 * character showcase, and interactive buttons for Start Game, Level Selection,
 * Settings, Instructions, and Exit.
 */
export class TitleScreen {
  constructor(onExitToLoading) {
    this.onExitToLoading = onExitToLoading || null;
    this.particles = new ParticleSystem();
    this.env = new SteampunkEnvironment();
    this.magicInk = new MagicInkEffects();

    this.time = 0;
    this.activePanel = null; // null | 'levels' | 'settings' | 'instructions' | 'exit'
    this.hoveredIndex = -1;
    this.selectedIndex = 0;
    this.selectedLevel = 0;
    this.selectedCharIndex = 0;
    this.trail = [];

    this.settings = {
      music: true,
      sfx: true,
      particles: true,
      highContrast: false,
    };

    // Left-aligned anime menu button layout
    this.btnX = 96;
    this.btnStartY = 236;
    this.btnW = 290;
    this.btnH = 54;
    this.btnGap = 16;

    // Close button inside modal panels
    this.panelCloseBtn = { x: 896, y: 176, w: 38, h: 38 };
  }

  enter() {
    this.time = 0;
    this.activePanel = null;
    this.trail = [];
    this.hoveredIndex = -1;
  }

  _getButtonRect(i) {
    return {
      x: this.btnX,
      y: this.btnStartY + i * (this.btnH + this.btnGap),
      w: this.btnW,
      h: this.btnH,
    };
  }

  _hitRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  update(dt, input) {
    this.time += dt;
    const p = input.pointer;

    if (p.speed > 1.5) {
      this.trail.push({ x: p.x, y: p.y, life: 1 });
      if (this.trail.length > 26) this.trail.shift();
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt * 2.8;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }

    // Keyboard navigation
    if (input.wasKeyJustPressed('Escape') && this.activePanel) {
      this.activePanel = null;
      return;
    }

    if (this.activePanel) {
      this._updatePanelInput(input);
    } else {
      this._updateMenuInput(input);
    }

    this.env.update(dt, this.hoveredIndex !== -1 ? 0.55 : 0.2);
    this.magicInk.update(dt);
    if (this.settings.particles) {
      this.particles.update(dt, this.hoveredIndex !== -1 ? 0.65 : 0.28);
    }
  }

  _updateMenuInput(input) {
    const p = input.pointer;

    if (input.wasKeyJustPressed('ArrowDown') || input.wasKeyJustPressed('KeyS')) {
      this.selectedIndex = (this.selectedIndex + 1) % MENU_ITEMS.length;
    }
    if (input.wasKeyJustPressed('ArrowUp') || input.wasKeyJustPressed('KeyW')) {
      this.selectedIndex = (this.selectedIndex - 1 + MENU_ITEMS.length) % MENU_ITEMS.length;
    }

    this.hoveredIndex = -1;
    for (let i = 0; i < MENU_ITEMS.length; i++) {
      if (this._hitRect(p.x, p.y, this._getButtonRect(i))) {
        this.hoveredIndex = i;
        this.selectedIndex = i;
        break;
      }
    }

    if (p.justPressed && this.hoveredIndex !== -1) {
      this._activateMenuItem(this.hoveredIndex);
    } else if (input.wasKeyJustPressed('Enter') || input.wasKeyJustPressed('Space')) {
      this._activateMenuItem(this.selectedIndex);
    }
  }

  _activateMenuItem(index) {
    const item = MENU_ITEMS[index];
    const r = this._getButtonRect(index);
    this.magicInk.triggerBurst(r.x + r.w * 0.5, r.y + r.h * 0.5, item.accent);
    this.particles.emitInkBurst(r.x + r.w * 0.5, r.y + r.h * 0.5, 16, item.accent);

    if (item.id === 'start') {
      // Visual confirmation burst; hook gameplay scene here next
      this.activePanel = 'start_confirm';
    } else {
      this.activePanel = item.id;
    }
  }

  _updatePanelInput(input) {
    const p = input.pointer;
    if (!p.justPressed) return;

    // Close button
    if (this._hitRect(p.x, p.y, this.panelCloseBtn)) {
      this.activePanel = null;
      return;
    }

    if (this.activePanel === 'levels') {
      for (let i = 0; i < LEVELS.length; i++) {
        const card = { x: 380, y: 248 + i * 96, w: 520, h: 78 };
        if (this._hitRect(p.x, p.y, card)) {
          this.selectedLevel = i;
          this.magicInk.triggerBurst(card.x + card.w * 0.5, card.y + card.h * 0.5, LEVELS[i].color);
        }
      }
    } else if (this.activePanel === 'settings') {
      const keys = ['music', 'sfx', 'particles', 'highContrast'];
      for (let i = 0; i < keys.length; i++) {
        const row = { x: 390, y: 256 + i * 70, w: 500, h: 52 };
        if (this._hitRect(p.x, p.y, row)) {
          this.settings[keys[i]] = !this.settings[keys[i]];
        }
      }
    } else if (this.activePanel === 'exit') {
      const confirmBtn = { x: 460, y: 390, w: 170, h: 50 };
      const cancelBtn = { x: 650, y: 390, w: 170, h: 50 };
      if (this._hitRect(p.x, p.y, confirmBtn)) {
        if (this.onExitToLoading) {
          this.onExitToLoading();
        }
      } else if (this._hitRect(p.x, p.y, cancelBtn)) {
        this.activePanel = null;
      }
    } else if (this.activePanel === 'start_confirm') {
      const okBtn = { x: 540, y: 390, w: 200, h: 50 };
      if (this._hitRect(p.x, p.y, okBtn)) {
        this.activePanel = null;
      }
    }
  }

  render(ctx) {
    this.env.render(ctx, 'dark');

    // Atmospheric radial crimson glow behind characters
    const glow = ctx.createRadialGradient(840, 380, 60, 840, 380, 420);
    glow.addColorStop(0, 'rgba(214, 59, 47, 0.28)');
    glow.addColorStop(0.55, 'rgba(62, 198, 216, 0.08)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Rotating rune ring behind showcase
    this.magicInk.renderRuneCircle(ctx, 840, 360, 235, PALETTE.goldLight, 0.2);

    // Character trio showcase on the right side
    CHARACTER_ROSTER[0].draw(ctx, 645, 430, 0.96, this.time, this.hoveredIndex === 0);
    CHARACTER_ROSTER[2].draw(ctx, 1020, 420, 1.0, this.time, this.hoveredIndex === 1);
    CHARACTER_ROSTER[1].draw(ctx, 835, 445, 1.02, this.time, this.hoveredIndex === 2);

    // Game Title header (left-aligned anime poster style)
    this._renderTitle(ctx);

    // Menu buttons
    this._renderMenuButtons(ctx);

    // Subtle pointer ink trail
    if (this.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        ctx.strokeStyle = `rgba(243, 212, 133, ${b.life * 0.5})`;
        ctx.lineWidth = b.life * 7;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    this.magicInk.renderWisps(ctx);
    this.magicInk.renderBursts(ctx);
    if (this.settings.particles) {
      this.particles.renderPetals(ctx);
      this.particles.renderSparks(ctx);
    }

    // Active modal overlay
    if (this.activePanel) {
      this._renderPanel(ctx);
    }
  }

  _renderTitle(ctx) {
    ctx.save();
    ctx.textAlign = 'left';

    // Vermilion seal tag
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(this.btnX, 74, 88, 26);
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '700 14px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    ctx.fillText('墨 速 計', this.btnX + 16, 92);

    ctx.fillStyle = PALETTE.washiLight;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 14;
    ctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CALLIGRAPHY', this.btnX, 148);

    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '900 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('TACHOMETER', this.btnX, 192);
    ctx.restore();
  }

  _renderMenuButtons(ctx) {
    ctx.save();
    for (let i = 0; i < MENU_ITEMS.length; i++) {
      const item = MENU_ITEMS[i];
      const r = this._getButtonRect(i);
      const active = i === this.hoveredIndex || i === this.selectedIndex;
      const offsetX = active ? 10 : 0;

      ctx.save();
      ctx.translate(r.x + offsetX, r.y);

      // Slanted anime-style button body
      ctx.fillStyle = active ? 'rgba(28, 22, 36, 0.96)' : 'rgba(18, 15, 24, 0.78)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r.w, 0);
      ctx.lineTo(r.w - 14, r.h);
      ctx.lineTo(0, r.h);
      ctx.closePath();
      ctx.fill();

      // Left accent bar
      ctx.fillStyle = active ? item.accent : 'rgba(217, 164, 65, 0.45)';
      ctx.fillRect(0, 0, active ? 7 : 4, r.h);

      // Subtle border
      ctx.strokeStyle = active ? item.accent : 'rgba(243, 212, 133, 0.28)';
      ctx.lineWidth = active ? 2 : 1.2;
      ctx.stroke();

      // Kanji badge
      ctx.fillStyle = active ? item.accent : 'rgba(246, 239, 226, 0.5)';
      ctx.font = '700 20px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.glyph, 32, r.h * 0.5 + 1);

      // Label
      ctx.fillStyle = active ? PALETTE.washiLight : 'rgba(246, 239, 226, 0.8)';
      ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.label, 60, r.h * 0.5 + 1);

      ctx.restore();
    }
    ctx.restore();
  }

  _renderPanel(ctx) {
    // Dim backdrop
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 14, 0.72)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Panel container
    ctx.fillStyle = '#1b1624';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(340, 160, 600, 410, 12);
    ctx.fill();
    ctx.stroke();

    // Close button
    ctx.fillStyle = PALETTE.vermilion;
    ctx.beginPath();
    ctx.roundRect(this.panelCloseBtn.x, this.panelCloseBtn.y, this.panelCloseBtn.w, this.panelCloseBtn.h, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.washiLight;
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', this.panelCloseBtn.x + 19, this.panelCloseBtn.y + 19);

    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';

    if (this.activePanel === 'levels') {
      ctx.fillText('LEVEL SELECTION', 380, 206);
      for (let i = 0; i < LEVELS.length; i++) {
        const lv = LEVELS[i];
        const y = 248 + i * 96;
        const selected = i === this.selectedLevel;
        ctx.fillStyle = selected ? 'rgba(217, 164, 65, 0.16)' : 'rgba(255, 255, 255, 0.04)';
        ctx.strokeStyle = selected ? lv.color : 'rgba(217, 164, 65, 0.3)';
        ctx.lineWidth = selected ? 2.5 : 1.2;
        ctx.beginPath();
        ctx.roundRect(380, y, 520, 78, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = PALETTE.washiLight;
        ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(lv.name, 404, y + 30);
        ctx.fillStyle = 'rgba(246, 239, 226, 0.72)';
        ctx.font = '500 14px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(lv.desc, 404, y + 54);
        ctx.textAlign = 'right';
        ctx.fillStyle = lv.color;
        ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(lv.difficulty, 876, y + 30);
        ctx.textAlign = 'left';
      }
    } else if (this.activePanel === 'settings') {
      ctx.fillText('SETTINGS', 380, 206);
      const rows = [
        ['music', 'Background Music'],
        ['sfx', 'Brush & Gear SFX'],
        ['particles', 'Sakura & Ink Particles'],
        ['highContrast', 'High Contrast Gauges'],
      ];
      for (let i = 0; i < rows.length; i++) {
        const [key, label] = rows[i];
        const y = 256 + i * 70;
        const on = this.settings[key];
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.beginPath();
        ctx.roundRect(390, y, 500, 52, 8);
        ctx.fill();
        ctx.fillStyle = PALETTE.washiLight;
        ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(label, 412, y + 27);
        ctx.textAlign = 'right';
        ctx.fillStyle = on ? PALETTE.cyanGlow : '#8c7d91';
        ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(on ? 'ON' : 'OFF', 868, y + 27);
        ctx.textAlign = 'left';
      }
    } else if (this.activePanel === 'instructions') {
      ctx.fillText('INSTRUCTIONS', 380, 206);
      const lines = [
        '• Drag mouse or touch across the canvas to paint ink strokes.',
        '• Faster strokes rev the Calligraphy Tachometer RPM needle.',
        '• Keep your rhythm in the Vermilion Zone for spirit bursts.',
        '• Use Arrow Keys / W-S and Enter to navigate menus.',
        '• Press ESC at any time to close an active panel.',
      ];
      ctx.fillStyle = PALETTE.washiLight;
      ctx.font = '600 17px "Segoe UI", system-ui, sans-serif';
      lines.forEach((line, idx) => {
        ctx.fillText(line, 386, 270 + idx * 50);
      });
    } else if (this.activePanel === 'exit') {
      ctx.textAlign = 'center';
      ctx.fillText('RETURN TO LOADING SCREEN?', 640, 290);
      ctx.fillStyle = 'rgba(246, 239, 226, 0.72)';
      ctx.font = '500 16px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('You can recharge your ink tachometer and re-enter anytime.', 640, 336);

      ctx.fillStyle = PALETTE.vermilion;
      ctx.beginPath();
      ctx.roundRect(460, 390, 170, 50, 8);
      ctx.fill();
      ctx.fillStyle = '#332c3d';
      ctx.beginPath();
      ctx.roundRect(650, 390, 170, 50, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.washiLight;
      ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('EXIT', 545, 416);
      ctx.fillText('CANCEL', 735, 416);
    } else if (this.activePanel === 'start_confirm') {
      ctx.textAlign = 'center';
      ctx.fillText('READY TO BEGIN', 640, 276);
      ctx.fillStyle = PALETTE.cyanGlow;
      ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`Selected: ${LEVELS[this.selectedLevel].name}`, 640, 328);
      ctx.fillStyle = 'rgba(246, 239, 226, 0.75)';
      ctx.font = '500 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('Core gameplay stage can be wired directly to this button.', 640, 360);
      ctx.fillStyle = PALETTE.vermilion;
      ctx.beginPath();
      ctx.roundRect(540, 390, 200, 50, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.washiLight;
      ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('BACK TO MENU', 640, 416);
    }

    ctx.restore();
  }
}
