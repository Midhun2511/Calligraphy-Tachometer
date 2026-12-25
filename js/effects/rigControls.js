import { PALETTE } from '../config.js';

/**
 * Manual operator controls for the flywheel rig, emitting rich
 * feedback (visual + audio) on every action.
 */
export class RigControls {
  constructor(flywheels, pressureGauge, feedback = null, sound = null) {
    this.flywheels = flywheels;
    this.gauge = pressureGauge;
    this.feedback = feedback;
    this.sound = sound;
    this.time = 0;

    this.trim = 0;
    this.trimVelocity = 0;
    this._trimWasAligned = true;

    this.syncCooldown = 0;
    this.SYNC_COOLDOWN_MAX = 1.4;
    this.syncFlash = 0;

    this.bleeding = false;
    this.bleedIntensity = 0;

    this.throttle = { driver: 0, left: 0, right: 0, bottom: 0 };
    this._prevThrottle = { driver: 0, left: 0, right: 0, bottom: 0 };

    this.bindings = {
      driverUp: ['KeyQ'], driverDown: ['KeyA'],
      leftUp: ['KeyW'], leftDown: ['KeyS'],
      rightUp: ['KeyE'], rightDown: ['KeyD'],
      bottomUp: ['KeyR'], bottomDown: ['KeyF'],
      trimLeft: ['KeyZ'], trimRight: ['KeyX'],
      sync: ['KeyC'], bleed: ['KeyV'], estop: ['KeyB'],
    };

    this._estopLatch = false;
    this._syncLatch = false;

    this.statusMessage = '';
    this.statusTimer = 0;
    this.lastSyncError = 0;
    this.syncCount = 0;

    this._wheelPos = {
      driver: { x: 640, y: 360 },
      left: { x: 360, y: 300 },
      right: { x: 1000, y: 300 },
      bottom: { x: 640, y: 560 },
    };
  }

  setWheelPositions(pos) {
    this._wheelPos = pos;
  }

  _anyDown(input, codes) {
    for (const c of codes) if (input.keys.has(c)) return true;
    return false;
  }

  _anyPressed(input, codes) {
    for (const c of codes) if (input.wasKeyJustPressed(c)) return true;
    return false;
  }

  _setStatus(msg, duration = 1.4) {
    this.statusMessage = msg;
    this.statusTimer = duration;
  }

  update(dt, input) {
    this.time += dt;
    if (this.statusTimer > 0) {
      this.statusTimer -= dt;
      if (this.statusTimer <= 0) this.statusMessage = '';
    }

    const locked = this.gauge.locked;

    // ---------- Per-shaft throttle ----------
    const throttleKeys = [
      ['driver', 'driverUp', 'driverDown'],
      ['left', 'leftUp', 'leftDown'],
      ['right', 'rightUp', 'rightDown'],
      ['bottom', 'bottomUp', 'bottomDown'],
    ];

    for (const [id, upKey, downKey] of throttleKeys) {
      let t = 0;
      if (!locked) {
        if (this._anyDown(input, this.bindings[upKey])) t += 1;
        if (this._anyDown(input, this.bindings[downKey])) t -= 1;
      }
      this._prevThrottle[id] = this.throttle[id];
      this.throttle[id] += (t - this.throttle[id]) * Math.min(1, dt * 10);
      if (Math.abs(this.throttle[id]) < 0.01) this.throttle[id] = 0;

      const prev = this._prevThrottle[id];
      const cur = this.throttle[id];
      if (Math.abs(prev) < 0.05 && Math.abs(cur) >= 0.05) {
        const pos = this._wheelPos[id];
        if (this.sound) {
          cur > 0 ? this.sound.playThrottleUp() : this.sound.playThrottleDown();
        }
        if (this.feedback && pos) {
          this.feedback.shudder(id, 0.6);
          this.feedback.beltWhip(0.4);
        }
      }
      if (Math.abs(cur) > 0.2 && Math.random() < dt * 8) {
        this.feedback && this.feedback.shudder(id, 0.25);
      }
    }

    if (!locked) {
      for (const w of this.flywheels.wheels) {
        const t = this.throttle[w.id] || 0;
        if (t !== 0) {
          const torque = t * 42;
          w.omega += torque * dt;
          const ceil = w.maxOmega * 1.45;
          if (w.omega > ceil) w.omega = ceil;
          if (w.omega < -ceil) w.omega = -ceil;
        }
      }
    }

    // ---------- Tachometer trim ----------
    let trimInput = 0;
    if (!locked) {
      if (this._anyDown(input, this.bindings.trimLeft)) trimInput -= 1;
      if (this._anyDown(input, this.bindings.trimRight)) trimInput += 1;
    }
    if (trimInput !== 0 && Math.random() < dt * 14) {
      this.sound && this.sound.playTrimTick();
    }
    this.trimVelocity += trimInput * 2.4 * dt;
    this.trimVelocity *= Math.max(0, 1 - dt * 6);
    this.trim += this.trimVelocity * dt;
    this.trim -= this.trim * dt * 0.4;
    this.trim = Math.max(-1, Math.min(1, this.trim));

    const aligned = Math.abs(this.trim) < 0.05;
    if (!aligned && this._trimWasAligned) {
      if (this.gauge.center && this.feedback) {
        this.feedback.floatText(
          this.gauge.center.x, this.gauge.center.y - 40,
          'TRIM MISALIGNED', PALETTE.vermilionGlow, 16, 1.2
        );
      }
    } else if (aligned && !this._trimWasAligned) {
      this.sound && this.sound.playTrimAligned();
      if (this.feedback && this.gauge.center) {
        this.feedback.ring(this.gauge.center.x, this.gauge.center.y, PALETTE.cyanGlow, 100, 0.5);
        this.feedback.floatText(
          this.gauge.center.x, this.gauge.center.y - 40,
          'ALIGNED', PALETTE.cyanGlow, 16, 1.0
        );
      }
    }
    this._trimWasAligned = aligned;

    if (this.gauge) this.gauge.displayTrim = this.trim;

    // ---------- Synchronize ----------
    this.syncCooldown = Math.max(0, this.syncCooldown - dt);
    if (this.syncFlash > 0) this.syncFlash = Math.max(0, this.syncFlash - dt * 3);

    const syncPressed = this._anyPressed(input, this.bindings.sync);
    if (syncPressed && !this._syncLatch) {
      this._syncLatch = true;
      if (!locked && this.syncCooldown <= 0) {
        this._synchronize();
      } else if (locked) {
        this._setStatus('SYNC LOCKED — VALVE FAILURE', 1.0);
        this.sound && this.sound.playSyncFail();
        this.feedback && this.feedback.edgeAlert(PALETTE.vermilionGlow, 0.5);
      } else {
        this.sound && this.sound.playSyncFail();
      }
    }
    if (!this._anyDown(input, this.bindings.sync)) this._syncLatch = false;

    // ---------- Bleed valve ----------
    const wasBleeding = this.bleeding;
    const bleedHeld = this._anyDown(input, this.bindings.bleed) && !locked;
    this.bleeding = bleedHeld;
    this.bleedIntensity += ((bleedHeld ? 1 : 0) - this.bleedIntensity) * Math.min(1, dt * 8);
    if (bleedHeld && this.gauge) {
      if (!wasBleeding) {
        this.sound && this.sound.playBleed();
        this.feedback && this.feedback.ring(
          this.gauge.center.x, this.gauge.center.y,
          PALETTE.washiLight, 120, 0.7
        );
        this.feedback && this.feedback.floatText(
          this.gauge.center.x, this.gauge.center.y - 130,
          'VENTING', PALETTE.washiLight, 15, 0.9
        );
      }
      this.gauge.pressure = Math.max(0, this.gauge.pressure - dt * 0.55);
      this.gauge.displayPressure = Math.max(0, this.gauge.displayPressure - dt * 0.55);
      for (const w of this.flywheels.wheels) {
        w.heat = Math.max(0, w.heat - dt * 0.9);
        w.omega *= Math.max(0, 1 - dt * 0.8);
      }
      if (Math.random() < dt * 18) this.gauge._emitVentParticle();
    }

    // ---------- Emergency stop ----------
    const estopPressed = this._anyPressed(input, this.bindings.estop);
    if (estopPressed && !this._estopLatch) {
      this._estopLatch = true;
      if (!locked) this._emergencyStop();
    }
    if (!this._anyDown(input, this.bindings.estop)) this._estopLatch = false;
  }

  _synchronize() {
    const fw = this.flywheels;
    const driver = fw.wheels.find(w => w.id === 'driver');
    if (!driver) return;

    let maxError = 0;
    let snapped = 0;
    for (const link of fw.links) {
      const a = fw.wheels.find(w => w.id === link.a);
      const b = fw.wheels.find(w => w.id === link.b);
      if (!a || !b) continue;
      const targetB = a.omega * link.ratio * link.sign;
      const error = Math.abs(targetB - b.omega);
      maxError = Math.max(maxError, error);
      const tolerance = Math.max(2.5, Math.abs(targetB) * 0.6);
      if (error <= tolerance) {
        b.omega = targetB;
        b.heat = Math.max(0, b.heat - 0.3);
        snapped++;
        const pos = this._wheelPos[b.id];
        if (this.feedback && pos) {
          this.feedback.ring(pos.x, pos.y, PALETTE.cyanGlow, 70, 0.5);
          this.feedback.shudder(b.id, 0.5);
        }
      }
    }
    this.lastSyncError = maxError;
    this.syncCount++;
    this.syncCooldown = this.SYNC_COOLDOWN_MAX;
    this.syncFlash = 1;

    for (const w of fw.wheels) w.omega *= 0.94;

    const success = maxError < 3 && snapped > 0;
    if (success) {
      this._setStatus('SYNCHRONIZED', 1.2);
      this.sound && this.sound.playSyncSuccess();
      this.feedback && this.feedback.ring(
        this._wheelPos.driver.x, this._wheelPos.driver.y,
        PALETTE.cyanGlow, 180, 0.8
      );
      this.feedback && this.feedback.floatText(
        this._wheelPos.driver.x, this._wheelPos.driver.y - 100,
        'SYNC', PALETTE.cyanGlow, 22, 1.1
      );
      this.feedback && this.feedback.beltWhip(0.9);
    } else if (snapped > 0) {
      this._setStatus('PARTIAL SYNC', 1.2);
      this.sound && this.sound.playSyncPartial();
      this.feedback && this.feedback.floatText(
        this._wheelPos.driver.x, this._wheelPos.driver.y - 100,
        'PARTIAL', PALETTE.goldLight, 18, 1.0
      );
    } else {
      this._setStatus('SYNC FAILED', 1.2);
      this.sound && this.sound.playSyncFail();
      this.feedback && this.feedback.edgeAlert(PALETTE.vermilionGlow, 0.6);
      this.feedback && this.feedback.floatText(
        this._wheelPos.driver.x, this._wheelPos.driver.y - 100,
        'NO SYNC', PALETTE.vermilionGlow, 18, 1.0
      );
    }
  }

  _emergencyStop() {
    for (const w of this.flywheels.wheels) {
      w.omega = 0; w.drive = 0; w.heat = 0; w.overheated = false;
    }
    this.flywheels.stress = 0;
    if (this.gauge) {
      this.gauge.pressure = 0;
      this.gauge.displayPressure = 0;
      this.gauge._overTimer = 0;
    }
    for (const id in this.throttle) this.throttle[id] = 0;
    this._setStatus('EMERGENCY STOP', 1.6);
    this.sound && this.sound.playEmergencyStop();
    if (this.feedback) {
      for (const id of ['driver', 'left', 'right', 'bottom']) {
        const pos = this._wheelPos[id];
        if (pos) this.feedback.shudder(id, 1.2);
      }
      this.feedback.edgeAlert(PALETTE.vermilionGlow, 0.8);
      this.feedback.floatText(640, 260, 'E-STOP', PALETTE.vermilionGlow, 34, 1.6);
    }
  }

  get trimOffset() { return this.trim * 0.12; }
  get throttleSnapshot() { return { ...this.throttle }; }

  renderHUD(ctx, x, y, width) {
    ctx.save();
    ctx.fillStyle = 'rgba(16, 13, 21, 0.86)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, 196, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.goldLight;
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('RIG CONTROLS', x + 14, y + 18);

    const rows = [
      ['Q / A', 'Driver shaft  ±'],
      ['W / S', 'Left shaft  ±'],
      ['E / D', 'Right shaft  ±'],
      ['R / F', 'Bottom shaft  ±'],
      ['Z / X', 'Tachometer trim  ← →'],
      ['C', 'Synchronize flywheels'],
      ['V', 'Hold: bleed pressure'],
      ['B', 'Emergency stop'],
    ];
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    rows.forEach((r, i) => {
      const ry = y + 40 + i * 18;
      ctx.fillStyle = PALETTE.cyanGlow;
      ctx.fillText(r[0], x + 14, ry);
      ctx.fillStyle = 'rgba(246, 239, 226, 0.82)';
      ctx.fillText(r[1], x + 76, ry);
    });

    const trimBarY = y + 40 + rows.length * 18 + 6;
    ctx.fillStyle = 'rgba(246, 239, 226, 0.5)';
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('TRIM', x + 14, trimBarY);
    const barX = x + 56;
    const barW = width - 74;
    const barH = 8;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(barX, trimBarY - barH / 2, barW, barH);
    ctx.strokeStyle = 'rgba(246, 239, 226, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(barX + barW / 2, trimBarY - barH / 2 - 2);
    ctx.lineTo(barX + barW / 2, trimBarY + barH / 2 + 2);
    ctx.stroke();
    const fillW = Math.abs(this.trim) * barW * 0.5;
    ctx.fillStyle = Math.abs(this.trim) > 0.05 ? PALETTE.vermilionGlow : PALETTE.cyanGlow;
    ctx.fillRect(
      this.trim >= 0 ? barX + barW / 2 : barX + barW / 2 - fillW,
      trimBarY - barH / 2,
      fillW, barH
    );

    const syncY = trimBarY + 16;
    ctx.fillStyle = 'rgba(246, 239, 226, 0.55)';
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SYNC', x + 14, syncY);
    const syncReady = this.syncCooldown <= 0;
    ctx.fillStyle = syncReady ? PALETTE.cyanGlow : PALETTE.inkSoft;
    ctx.fillText(syncReady ? 'READY' : `COOLDOWN ${this.syncCooldown.toFixed(1)}s`, x + 56, syncY);

    ctx.restore();
  }

  renderThrottleBars(ctx, positions) {
    ctx.save();
    for (const w of this.flywheels.wheels) {
      const pos = positions[w.id];
      if (!pos) continue;
      const t = this.throttle[w.id] || 0;
      const barW = 6;
      const barH = 36;
      const bx = pos.x;
      const by = pos.y;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(bx, by - barH / 2, barW, barH);
      const h = (barH / 2) * Math.abs(t);
      ctx.fillStyle = t > 0 ? PALETTE.cyanGlow : PALETTE.vermilionGlow;
      ctx.fillRect(bx, t >= 0 ? by - h : by, barW, h);
      ctx.strokeStyle = 'rgba(246, 239, 226, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx - 1, by);
      ctx.lineTo(bx + barW + 1, by);
      ctx.stroke();
    }
    ctx.restore();
  }
}