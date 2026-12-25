import { RIG, PALETTE } from '../config.js';
import { getDialGeometry, valueToAngle } from '../entities/tachometerArt.js';

export class TachometerRig {
  constructor({ index = 0, x = 0, y = 0, r = 96, label = '' } = {}) {
    this.index = index;
    this.x = x;
    this.y = y;
    this.r = r;
    this.label = label || `RIG ${index + 1}`;

    this.valve = 50;
    this.target = 50;
    this.rpm = 50;
    this.angle = 0;
    this.dir = 1;
    this.spill = 0;

    this.inBand = false;
  }

  updateInBand() {
    this.inBand =
      this.spill <= 0 && Math.abs(this.rpm - this.target) <= RIG.targetBand;
  }

  hitTest(px, py) {
    const geo = getDialGeometry(this);
    const dialDist = Math.hypot(px - geo.cx, py - geo.cy);
    const valveDist = Math.hypot(px - geo.valve.x, py - geo.valve.y);
    if (valveDist <= geo.valve.r + 10) return 'valve';
    if (dialDist <= geo.radius + 18) return 'dial';
    return null;
  }
}

export class RigCluster {
  constructor({ count = 3, layout = 'row', area = null, random = Math.random } = {}) {
    this.count = count;
    this.layout = layout;
    this.area = area || { x: 160, y: 280, w: 960, h: 340 };
    this.random = random;

    this.rigs = [];
    this.pressure = 22;
    this.sync = 0;
    this.time = 0;
    this.status = 'playing';
    this.reason = '';
    this.events = [];

    this.selected = 0;
    this.hovered = -1;
    this.drag = null;
    this.wipeDrag = null;

    this.spillTimer = 1.6;
    this.shiftTimer = 0;
    this.spillPressure = 0;

    this._build();
  }

  _build() {
    this.rigs = [];
    const { x, y, w, h } = this.area;
    const gap = count > 1 ? w / count : 0;
    const radius = Math.min(104, gap * 0.34);

    for (let i = 0; i < this.count; i++) {
      const cx = this.count === 1 ? x + w / 2 : x + gap * (i + 0.5);
      const cy = y + h * 0.42;
      this.rigs.push(
        new TachometerRig({
          index: i,
          x: cx,
          y: cy,
          r: radius,
          label: `RIG ${i + 1}`,
        })
      );
    }

    this._solveTargets();
    this.rigs.forEach((r) => {
      r.rpm = 50;
      r.valve = 50;
    });
  }

  _solveTargets() {
    const solution = this.rigs.map((_, i) =>
      i % 2 === (this.random() < 0.5 ? 0 : 1)
        ? 22 + this.random() * 16
        : 56 + this.random() * 18
    );
    this.rigs.forEach((r, i) => {
      r.target = Math.max(
        18,
        Math.min(RIG.redline - RIG.targetBand - 2, this._coupled(solution, i))
      );
    });
  }

  _coupled(values, i) {
    const near = [values[i - 1], values[i + 1]].filter((v) => v !== undefined);
    const neighborOffset = near.reduce((s, v) => s + (v - 50), 0);
    return values[i] + RIG.coupling * neighborOffset;
  }

  handlePointer(input, dt) {
    const p = input.pointer;
    const px = p.x;
    const py = p.y;

    this.hovered = -1;
    for (let i = 0; i < this.rigs.length; i++) {
      if (this.rigs[i].hitTest(px, py)) {
        this.hovered = i;
        break;
      }
    }

    if (p.justPressed) {
      const spilled = this.rigs.findIndex(
        (r) => r.spill > 0 && r.hitTest(px, py) === 'dial'
      );
      if (spilled !== -1) {
        this.wipeDrag = { index: spilled };
        this.selected = spilled;
        return true;
      }

      for (let i = 0; i < this.rigs.length; i++) {
        const hit = this.rigs[i].hitTest(px, py);
        if (hit === 'valve') {
          this.selected = i;
          this.drag = { index: i, kind: 'valve', lastY: py, lastX: px };
          return true;
        }
        if (hit === 'dial') {
          this.selected = i;
          this.drag = { index: i, kind: 'dial', lastY: py, lastX: px };
          return true;
        }
      }
    }

    if (this.drag && p.down) {
      const rig = this.rigs[this.drag.index];
      if (!rig) {
        this.drag = null;
        return false;
      }
      const dy = this.drag.lastY - py;
      const dx = px - this.drag.lastX;
      this.drag.lastY = py;
      this.drag.lastX = px;

      if (this.drag.kind === 'valve') {
        this.adjustValve(rig, dy * 0.6);
      } else if (this.drag.kind === 'dial') {
        this.adjustValve(rig, dx * 0.35 + dy * 0.15);
      }
      return true;
    }

    if (!p.down) {
      this.drag = null;
    }

    if (this.wipeDrag && p.down) {
      const rig = this.rigs[this.wipeDrag.index];
      if (!rig || rig.spill <= 0) {
        this.wipeDrag = null;
      } else if (p.speed > 1.2) {
        rig.spill = Math.max(0, rig.spill - (p.speed / 320) * RIG.spillWipeRate);
        if (rig.spill === 0) {
          this.events.push('wipe');
          this.wipeDrag = null;
        }
      }
      return true;
    }

    if (input.wheel !== 0 && this.hovered !== -1) {
      const rig = this.rigs[this.hovered];
      const hit = rig.hitTest(px, py);
      if (hit === 'valve' || hit === 'dial') {
        this.selected = this.hovered;
        this.adjustValve(rig, input.wheel * RIG.valveWheelStep);
        this.events.push('tick');
        return true;
      }
    }

    return false;
  }

  adjustValve(rig, amount) {
    if (!rig || this.status !== 'playing' || rig.spill > 0) return false;
    rig.valve = Math.max(0, Math.min(100, rig.valve + amount));
    return true;
  }

  spawnSpill(index) {
    const rig = this.rigs[index];
    if (rig && rig.spill <= 0) {
      rig.spill = 1;
      this.events.push('spill');
    }
  }

  setSpillPressure(level) {
    this.spillPressure = level;
  }

  update(dt) {
    this.events = [];
    if (this.status !== 'playing') {
      this._updateRigVisuals(dt);
      return;
    }

    this.time += dt;

    // Timed random spills (base + pressure-weighted)
    this.spillTimer -= dt * (1 + (this.spillPressure || 0));
    if (this.spillTimer <= 0) {
      this.spillTimer = 6 + this.random() * 6;
      const healthy = this.rigs.filter((r) => r.spill <= 0);
      if (healthy.length > 1) {
        const victim = healthy[Math.floor(this.random() * healthy.length)];
        victim.spill = 1;
        this.events.push('spill');
      }
    }

    if (this.shiftTimer > 0) {
      this.shiftTimer -= dt;
      if (this.shiftTimer <= 0) {
        this.shiftTimer = 0;
        this._solveTargets();
        this.events.push('shift');
      }
    }

    const valves = this.rigs.map((r) => r.valve);
    const k = Math.min(1, dt * RIG.responseTime);

    this.rigs.forEach((rig, i) => {
      const surge = Math.sin(this.time * 1.7 + i * 2.1) * 1.2;
      const goal = Math.max(0, Math.min(100, this._coupled(valves, i) + surge));
      rig.rpm += (goal - rig.rpm) * k;

      rig.angle += rig.dir * rig.rpm * RIG.shaftRpmToSpin * dt;

      rig.updateInBand();
    });

    const total = this.rigs.length;
    const inBand = this.rigs.filter((r) => r.inBand).length;
    const over = this.rigs.filter((r) => r.rpm > RIG.redline).length;
    const spilled = this.rigs.filter((r) => r.spill > 0).length;

    if (inBand === total) {
      this.pressure = Math.max(0, this.pressure - RIG.pressureBleed * dt);
      this.sync = Math.min(1, this.sync + RIG.syncFillRate * dt);
    } else {
      const penalty = over * 2.4 + spilled * 0.8 + (total - inBand) * 0.6;
      this.pressure = Math.min(100, this.pressure + RIG.pressureRise * penalty * dt);
      this.sync = Math.max(0, this.sync - RIG.syncDrainRate * dt);
    }

    if (this.sync >= 1) {
      this.status = 'won';
      this.events.push('win');
    } else if (this.pressure >= 100) {
      this.status = 'lost';
      this.reason = 'The pressure engine burst past its redline!';
      this.events.push('lose');
    }
  }

  _updateRigVisuals(dt) {
    this.rigs.forEach((rig) => {
      rig.angle += rig.dir * rig.rpm * RIG.shaftRpmToSpin * dt;
      rig.updateInBand();
    });
  }

  get inBandCount() {
    return this.rigs.filter((r) => r.inBand).length;
  }

  get maxRpmSeen() {
    return this.rigs.reduce((m, r) => Math.max(m, r.rpm), 0);
  }
}