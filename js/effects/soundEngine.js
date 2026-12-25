/**
 * Procedural Web Audio sound engine. No asset files — everything is
 * synthesized so the game stays a single self-contained bundle.
 *
 * The AudioContext is created lazily on the first user gesture (browsers
 * block audio before interaction). All public methods are safe to call
 * before unlock — they simply no-op until unlocked.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.unlocked = false;

    this.humOsc = null;
    this.humGain = null;
    this.humFilter = null;
    this.gearOsc = null;
    this.gearGain = null;
    this.whineOsc = null;
    this.whineGain = null;
  }

  /** Call from any user gesture (pointerdown/keydown). Safe to call repeatedly. */
  unlock() {
    if (this.unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this._buildPersistentNodes();
      this.unlocked = true;
    } catch (e) {
      this.enabled = false;
    }
  }

  _buildPersistentNodes() {
    const ctx = this.ctx;

    // Low machine hum (sawtooth through a lowpass) — volume scales with RPM
    this.humOsc = ctx.createOscillator();
    this.humOsc.type = 'sawtooth';
    this.humOsc.frequency.value = 45;
    this.humFilter = ctx.createBiquadFilter();
    this.humFilter.type = 'lowpass';
    this.humFilter.frequency.value = 220;
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0;
    this.humOsc.connect(this.humFilter);
    this.humFilter.connect(this.humGain);
    this.humGain.connect(this.master);
    this.humOsc.start();

    // Gear whine (higher sawtooth, RPM-driven)
    this.gearOsc = ctx.createOscillator();
    this.gearOsc.type = 'square';
    this.gearOsc.frequency.value = 180;
    this.gearGain = ctx.createGain();
    this.gearGain.gain.value = 0;
    this.gearOsc.connect(this.gearGain);
    this.gearGain.connect(this.master);
    this.gearOsc.start();

    // Warning whine (only audible in critical band)
    this.whineOsc = ctx.createOscillator();
    this.whineOsc.type = 'triangle';
    this.whineOsc.frequency.value = 880;
    this.whineGain = ctx.createGain();
    this.whineGain.gain.value = 0;
    this.whineOsc.connect(this.whineGain);
    this.whineGain.connect(this.master);
    this.whineOsc.start();
  }

  /** Continuous update: drive the persistent hum from rig state. */
  update(dt, { rpm = 0, pressure = 0, failed = false, stress = 0 }) {
    if (!this.unlocked || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const humFreq = 40 + rpm * 90;
    this.humOsc.frequency.setTargetAtTime(humFreq, t, 0.1);
    this.humGain.gain.setTargetAtTime(failed ? 0 : 0.05 + rpm * 0.14, t, 0.15);
    this.humFilter.frequency.setTargetAtTime(180 + rpm * 500, t, 0.15);

    this.gearOsc.frequency.setTargetAtTime(140 + rpm * 320, t, 0.08);
    this.gearGain.gain.setTargetAtTime(failed ? 0 : rpm * 0.035, t, 0.15);

    const crit = pressure >= 0.85;
    const whineVol = crit ? Math.min(0.12, (pressure - 0.85) * 0.4 + 0.04) : 0;
    this.whineGain.gain.setTargetAtTime(failed ? 0 : whineVol, t, 0.05);
    this.whineOsc.frequency.setTargetAtTime(760 + pressure * 320, t, 0.05);
  }

  // ---------- One-shot sounds ----------

  _beep(freq, duration, type = 'square', volume = 0.15, slideTo = null) {
    if (!this.unlocked || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + duration);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  _noise(duration, volume = 0.2, filterFreq = 1200, filterType = 'bandpass') {
    if (!this.unlocked || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  playThrottleUp() { this._beep(260, 0.09, 'square', 0.12, 380); }
  playThrottleDown() { this._beep(380, 0.09, 'square', 0.12, 240); }
  playTrimTick() { this._beep(900, 0.035, 'square', 0.06); }
  playTrimAligned() { this._beep(660, 0.07, 'sine', 0.12); this._beep(990, 0.12, 'sine', 0.1); }
  playSyncSuccess() { this._beep(520, 0.08, 'triangle', 0.13); this._beep(780, 0.14, 'triangle', 0.11); this._noise(0.12, 0.1, 2400); }
  playSyncPartial() { this._beep(440, 0.12, 'triangle', 0.1, 360); }
  playSyncFail() { this._beep(180, 0.22, 'sawtooth', 0.14, 90); }
  playBleed() { this._noise(0.35, 0.18, 900, 'highpass'); }
  playEmergencyStop() { this._beep(220, 0.5, 'sawtooth', 0.2, 60); this._noise(0.5, 0.15, 600, 'lowpass'); }
  playWarning() { this._beep(1040, 0.1, 'square', 0.1); this._beep(880, 0.1, 'square', 0.09); }
  playCritical() { this._beep(1320, 0.07, 'square', 0.12); this._beep(1320, 0.07, 'square', 0.12); }

  playFailure() {
    if (!this.unlocked || !this.enabled) return;
    this._beep(300, 0.9, 'sawtooth', 0.28, 40);
    this._noise(0.9, 0.35, 500, 'lowpass');
    this._noise(0.5, 0.2, 3000, 'highpass');
  }

  playImpulse() { this._beep(200, 0.06, 'triangle', 0.1, 120); this._noise(0.08, 0.1, 1500); }
  playStroke() { this._noise(0.05, 0.05, 2600, 'highpass'); }
  playClick() { this._beep(720, 0.04, 'square', 0.08); }

  setEnabled(v) {
    this.enabled = v;
    if (this.master) this.master.gain.value = v ? 0.5 : 0;
  }
}