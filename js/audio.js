// 程序化空灵环境音景引擎（纯 Web Audio API，零外部音频依赖）
class AetherAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.lastChimeTime = 0;
    this.lastWhaleTime = 0;
    this.scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25];
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);
  }

  toggle() {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.32 : 0.0001, now, 0.25);
    if (this.enabled) {
      this.playNote(587.33, 0.12, 2.0);
    }
    return this.enabled;
  }

  updateAtmosphere(daylight, rainIntensity = 0, eclipseStrength = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const chimeRate = 0.012 + rainIntensity * 0.01 + eclipseStrength * 0.014;
    const minGap = eclipseStrength > 0.35 ? 2.1 : 3.0;
    if (now - this.lastChimeTime > minGap && Math.random() < chimeRate) {
      const freq = this.scale[Math.floor(Math.random() * this.scale.length)];
      const oct = eclipseStrength > 0.35 ? (Math.random() < 0.5 ? 1.5 : 0.5) : (daylight > 0.45 ? 1 : 0.5);
      this.playNote(freq * oct, 0.065 + eclipseStrength * 0.02, 2.2 + eclipseStrength * 1.1);
      this.lastChimeTime = now;
    }
    if (now - this.lastWhaleTime > 12.0 && Math.random() < 0.004 + eclipseStrength * 0.004) {
      this.playWhaleSong();
      this.lastWhaleTime = now;
    }
  }

  playNote(freq, vol = 0.1, dur = 1.8) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  playDelayedNote(freq, delay, vol = 0.08, dur = 1.8, type = "sine") {
    if (!this.ctx || !this.enabled) return;
    const start = this.ctx.currentTime + Math.max(0, delay);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + dur + 0.06);
  }

  playChime(freq, vol = 0.1, dur = 1.6) {
    this.playNote(freq, vol, dur);
  }

  playWhaleSong() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(146.83, now + 1.6);
    osc.frequency.exponentialRampToValueAtTime(98, now + 3.8);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 4.0);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 4.1);
  }

  playMeteorWhoosh() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1046.5, now);
    osc.frequency.exponentialRampToValueAtTime(329.63, now + 0.72);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.9);
    this.playDelayedNote(587.33, 0.28, 0.045, 1.1);
  }

  playObeliskAwaken() {
    if (!this.ctx || !this.enabled) return;
    const notes = [293.66, 369.99, 440.0, 587.33, 659.25];
    notes.forEach((f, idx) => {
      this.playDelayedNote(f, idx * 0.14, 0.085 - idx * 0.006, 2.6, idx % 2 === 0 ? "sine" : "triangle");
    });
  }

  playEclipseChord() {
    if (!this.ctx || !this.enabled) return;
    this.playDelayedNote(146.83, 0, 0.11, 5.2, "sine");
    this.playDelayedNote(220.0, 0.12, 0.085, 4.8, "sine");
    this.playDelayedNote(293.66, 0.25, 0.075, 4.4, "triangle");
    this.playDelayedNote(440.0, 0.45, 0.055, 4.2, "sine");
    this.playDelayedNote(659.25, 0.8, 0.045, 3.8, "sine");
  }

  playResonanceChord() {
    if (!this.ctx || !this.enabled) return;
    const notes = [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66];
    notes.forEach((f, idx) => {
      this.playDelayedNote(f, idx * 0.11, 0.075, 3.8, "sine");
    });
  }

  playPulseChord() {
    this.playNote(293.66, 0.14, 2.8);
    this.playNote(440.0, 0.1, 2.8);
    this.playNote(587.33, 0.07, 2.4);
  }

  playSeedPluck() {
    this.playNote(739.99, 0.06, 0.45);
  }
}

window.AetherAudio = AetherAudio;