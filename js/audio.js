// 程序化空灵环境音景引擎（纯 Web Audio API，零外部音频依赖）
class AetherAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.rainGain = null;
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
    this.initRainBed();
  }

  initRainBed() {
    if (!this.ctx || !this.masterGain || this.rainGain) return;
    try {
      const length = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.4;
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 880;

      const g = this.ctx.createGain();
      g.gain.value = 0.0001;

      source.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      source.start();
      this.rainGain = g;
    } catch {
      this.rainGain = null;
    }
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

  updateAtmosphere(daylight, rainIntensity = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (this.rainGain) {
      const targetRain = Math.max(0.0001, Math.min(0.14, rainIntensity * 0.11));
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.4);
    }
    if (now - this.lastChimeTime > 3.0 && Math.random() < 0.012 + rainIntensity * 0.01) {
      const freq = this.scale[Math.floor(Math.random() * this.scale.length)];
      this.playNote(freq * (daylight > 0.45 ? 1 : 0.5), 0.07, 2.2);
      this.lastChimeTime = now;
    }
    if (now - this.lastWhaleTime > 12.0 && Math.random() < 0.004) {
      this.playWhaleSong();
      this.lastWhaleTime = now;
    }
  }

  playNote(freq, vol = 0.1, dur = 1.8, delay = 0, wave = "sine") {
    if (!this.ctx || !this.enabled) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + dur + 0.08);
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

  playPulseChord() {
    this.playNote(293.66, 0.14, 2.8);
    this.playNote(440.0, 0.1, 2.8);
    this.playNote(587.33, 0.07, 2.4);
  }

  playSeedPluck() {
    this.playNote(739.99, 0.06, 0.45);
  }

  playMeteorWhoosh(manual = false) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(manual ? 1174.66 : 987.77, now);
    osc.frequency.exponentialRampToValueAtTime(293.66, now + 0.85);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(manual ? 0.075 : 0.045, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.96);
  }

  playObeliskAwaken() {
    if (!this.ctx || !this.enabled) return;
    const notes = [293.66, 440.0, 587.33, 739.99, 880.0];
    notes.forEach((f, idx) => {
      this.playNote(f, 0.085 - idx * 0.006, 2.4, idx * 0.12, idx % 2 === 0 ? "sine" : "triangle");
    });
  }

  playStarResonance() {
    if (!this.ctx || !this.enabled) return;
    const chord = [293.66, 369.99, 440.0, 554.37, 659.25, 880.0];
    chord.forEach((f, idx) => {
      this.playNote(f, 0.08, 4.2, idx * 0.09, "sine");
    });
  }
}

window.AetherAudio = AetherAudio;