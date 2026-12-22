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

  updateAtmosphere(daylight, rainIntensity = 0, season = 0, awakenedCount = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const resonanceBoost = Math.min(0.012, awakenedCount * 0.0022);
    if (now - this.lastChimeTime > 2.8 && Math.random() < 0.012 + rainIntensity * 0.01 + resonanceBoost) {
      const freq = this.scale[Math.floor(Math.random() * this.scale.length)];
      const seasonPitch = season === 2 ? 1.122 : (season === 3 ? 0.891 : 1.0);
      this.playNote(freq * (daylight > 0.45 ? 1 : 0.5) * seasonPitch, 0.065 + resonanceBoost * 0.8, 2.3);
      this.lastChimeTime = now;
    }
    if (now - this.lastWhaleTime > 12.0 && Math.random() < 0.004) {
      this.playWhaleSong();
      this.lastWhaleTime = now;
    }
  }

  playNote(freq, vol = 0.1, dur = 1.8, wave = "sine") {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  playDelayedNote(freq, delaySec, vol = 0.09, dur = 2.4, wave = "sine") {
    if (!this.ctx || !this.enabled) return;
    const start = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.09);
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

  playObeliskPing() {
    this.playNote(587.33, 0.08, 1.4, "triangle");
    this.playDelayedNote(880.0, 0.08, 0.05, 1.2, "sine");
  }

  playObeliskAwaken() {
    this.playNote(293.66, 0.13, 3.6, "triangle");
    this.playDelayedNote(440.0, 0.12, 0.1, 3.2, "sine");
    this.playDelayedNote(587.33, 0.28, 0.09, 3.0, "sine");
    this.playDelayedNote(739.99, 0.48, 0.08, 2.8, "triangle");
  }

  playGrandResonance() {
    const chord = [293.66, 369.99, 440.0, 587.33, 659.25, 880.0];
    chord.forEach((f, i) => {
      this.playDelayedNote(f, i * 0.22, 0.085, 4.0, i % 2 === 0 ? "triangle" : "sine");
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