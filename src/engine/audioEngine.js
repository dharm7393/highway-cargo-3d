import { HORN_PRESETS } from '../config/gameConfig.js';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.osc1 = null;
    this.osc2 = null;
    this.engineGain = null;
    this.hornNodes = null;
    this.sfxVolume = 0.8;
    this.musicVolume = 0.4;
    this.hornId = 'desi_air';
    this.muted = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 210;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.osc1 = this.ctx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc1.frequency.value = 48;

      this.osc2 = this.ctx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.value = 24;

      this.osc1.connect(filter);
      this.osc2.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.osc1.start();
      this.osc2.start();
    } catch {}
  }

  applySettings(settings) {
    if (!settings) return;
    this.sfxVolume = Number(settings.sfxVolume ?? 0.8);
    this.musicVolume = Number(settings.musicVolume ?? 0.4);
    this.hornId = settings.hornId || 'desi_air';
  }

  updateEngine(active, speed, gasPressed, isNitro) {
    if (!this.ctx || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (active && !this.muted && this.sfxVolume > 0.01) {
      const freq = 46 + Math.abs(speed) * 2.3 + (isNitro ? 34 : 0);
      this.osc1.frequency.setTargetAtTime(freq, now, 0.06);
      this.osc2.frequency.setTargetAtTime(freq * 0.5, now, 0.06);
      const base = (0.05 + (gasPressed || isNitro ? 0.05 : 0.01)) * this.sfxVolume;
      this.engineGain.gain.setTargetAtTime(base, now, 0.08);
    } else {
      this.engineGain.gain.setTargetAtTime(0, now, 0.1);
    }
  }

  startHorn(overrideHornId) {
    if (this.muted || this.sfxVolume <= 0.01) return;
    this.init();
    if (!this.ctx || this.hornNodes) return;
    const preset = HORN_PRESETS.find(h => h.id === (overrideHornId || this.hornId)) || HORN_PRESETS[0];
    const now = this.ctx.currentTime;
    const master = this.ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.11 * this.sfxVolume, now + 0.04);
    master.connect(this.ctx.destination);

    const oscs = preset.freqs.map(fr => {
      const o = this.ctx.createOscillator();
      o.type = preset.type;
      o.frequency.value = fr;
      o.connect(master);
      o.start(now);
      return o;
    });
    this.hornNodes = { oscs, master };
  }

  stopHorn() {
    if (!this.hornNodes || !this.ctx) return;
    const { oscs, master } = this.hornNodes;
    this.hornNodes = null;
    const now = this.ctx.currentTime;
    try {
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.0001, now, 0.03);
      oscs.forEach(o => o.stop(now + 0.12));
    } catch {}
  }

  playTone(freqs, dur = 0.25, vol = 0.09) {
    if (this.muted || this.sfxVolume <= 0.01) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    freqs.forEach(fr => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.value = fr;
      g.gain.setValueAtTime(vol * this.sfxVolume, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    });
  }

  stopAll() {
    this.stopHorn();
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }
}
