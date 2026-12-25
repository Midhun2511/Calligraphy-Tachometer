import { PALETTE } from '../config.js';

/**
 * Visual feedback layer: animated reactions, floating text, warning
 * indicators, ink-stroke effects, and screen-edge alerts.
 *
 * Owns no physics — it's fed events from RigControls and the screens.
 */
export class FeedbackLayer {
  constructor() {
    this.time = 0;
    this.rings = [];
    this.texts = [];
    this.inkSplats = [];
    this.inkStrokes = [];
    this.chevrons = [];
    this.edgePulse = 0;
    this.edgeColor = PALETTE.vermilionGlow;
    this.shudders = {};
    this.needle = { value: 0, velocity: 0 };
    this.beltWhip = 0;
  }

  // ---------- Event emitters ----------

  ring(x, y, color = PALETTE.cyanGlow, maxR = 120, duration = 0.6) {
    this.rings.push({ x, y, color, maxR, duration, life: 0 });
  }

  floatText(x, y, text, color = PALETTE.goldLight, size = 18, duration = 1.1) {
    this.texts.push({ x, y, text, color, size, duration, life: 0, vy: -38 });
  }

  splat(x, y, color = PALETTE.inkDeep, count = 8, spread = 60) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * spread;
      this.inkSplats.push({
        x: x + Math.cos(a) * d * 0.4,
        y: y + Math.sin(a) * d * 0.4,
        vx: Math.cos(a) * (40 + Math.random() * 120),
        vy: Math.sin(a) * (40 + Math.random() * 120),
        r: 3 + Math.random() * 8,
        color,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.5,
      });
    }
  }

  stroke(points, color = PALETTE.inkDeep, width = 8, duration = 0.9) {
    if (!points || points.length < 2) return;
    this.inkStrokes.push({
      points: points.map(p => ({ x: p.x, y: p.y })),
      color, width, duration, life: 0,
    });
  }

  chevron(x, y, dir = 1, color = PALETTE.vermilionGlow) {
    this.chevrons.push({ x, y, dir, color, life: 0, maxLife: 0.8 });
  }

  shudder(wheelId, strength = 1) {
    this.shudders[wheelId] = (this.shudders[wheelId] || 0) + strength;
  }

  edgeAlert(color = PALETTE.vermilionGlow, intensity = 1) {
    this.edgeColor = color;
    this.edgePulse = Math.min(1.2, this.edgePulse + intensity * 0.6);
  }

  needleKick(delta) {
    this.needle.velocity += delta;
  }

  beltWhip(amount = 1) {
    this.beltWhip = Math.min(1.5, this.beltWhip + amount);
  }

  // ---------- Update ----------

  update(dt) {
    this.time += dt;

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.duration) this.rings.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life += dt;
      t.y += t.vy * dt;
      t.vy *= 0.96;
      if (t.life >= t.duration) this.texts.splice(i, 1);
    }
    for (let i = this.inkSplats.length - 1; i >= 0; i--) {
      const s = this.inkSplats[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.vy += 120 * dt;
      if (s.life >= s.maxLife) this.inkSplats.splice(i, 1);
    }
    for (let i = this.inkStrokes.length - 1; i >= 0; i--) {
      const s = this.inkStrokes[i];
      s.life += dt;
      if (s.life >= s.duration) this.inkStrokes.splice(i, 1);
    }
    for (let i = this.chevrons.length - 1; i >= 0; i--) {
      const c = this.chevrons[i];
      c.life += dt;
      if (c.life >= c.maxLife) this.chevrons.splice(i, 1);
    }
    for (const id in this.shudders) {
      this.shudders[id] *= Math.max(0, 1 - dt * 6);
      if (this.shudders[id] < 0.01) delete this.shudders[id];
    }
    this.beltWhip *= Math.max(0, 1 - dt * 5);
    this.edgePulse = Math.max(0, this.edgePulse - dt * 1.6);

    // Needle spring (overshoot): stiffness 220, damping 16
    const k = 220, c = 16;
    const acc = -k * this.needle.value - c * this.needle.velocity;
    this.needle.velocity += acc * dt;
    this.needle.value += this.needle.velocity * dt;
  }

  // ---------- Render ----------

  render(ctx) {
    this._renderInkStrokes(ctx);
    this._renderInkSplats(ctx);
    this._renderRings(ctx);
    this._renderChevrons(ctx);
    this._renderTexts(ctx);
    this._renderEdgeAlert(ctx);
  }

  _renderInkStrokes(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of this.inkStrokes) {
      const t = 1 - s.life / s.duration;
      const alpha = Math.min(1, t * 1.6);
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width * (0.6 + t * 0.6);
      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        const p = s.points[i];
        const prev = s.points[i - 1];
        const midX = (prev.x + p.x) / 2;
        const midY = (prev.y + p.y) / 2;
        ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
      }
      const last = s.points[s.points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderInkSplats(ctx) {
    ctx.save();
    for (const s of this.inkSplats) {
      const t = 1 - s.life / s.maxLife;
      ctx.globalAlpha = t * 0.9;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.5 + t * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderRings(ctx) {
    ctx.save();
    for (const r of this.rings) {
      const t = r.life / r.duration;
      const radius = r.maxR * (1 - Math.pow(1 - t, 3));
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderChevrons(ctx) {
    ctx.save();
    for (const c of this.chevrons) {
      const t = 1 - c.life / c.maxLife;
      const alpha = Math.min(1, t * 2);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const bob = Math.sin(c.life * 18) * 4;
      const y = c.y + bob;
      for (let i = 0; i < 3; i++) {
        const xx = c.x + c.dir * i * 12;
        ctx.beginPath();
        ctx.moveTo(xx - 6 * c.dir, y - 8);
        ctx.lineTo(xx + 2 * c.dir, y);
        ctx.lineTo(xx - 6 * c.dir, y + 8);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _renderTexts(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const p = t.life / t.duration;
      const alpha = p < 0.15 ? p / 0.15 : (1 - p) / 0.85;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.font = `900 ${t.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10, 8, 14, 0.9)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }

  _renderEdgeAlert(ctx) {
    if (this.edgePulse <= 0.01) return;
    const pulse = this.edgePulse * (0.7 + Math.sin(this.time * 18) * 0.3);
    ctx.save();
    const grad = ctx.createRadialGradient(640, 360, 300, 640, 360, 760);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.7, 'rgba(0,0,0,0)');
    const rgb = this._hexToRgb(this.edgeColor);
    grad.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${pulse * 0.55})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 720);
    ctx.restore();
  }

  _hexToRgb(hex) {
    const h = hex.replace('#', '');
    return {
      r: parseInt(h.substring(0, 2), 16),
      g: parseInt(h.substring(2, 4), 16),
      b: parseInt(h.substring(4, 6), 16),
    };
  }
}