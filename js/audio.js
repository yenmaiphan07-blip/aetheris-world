// 程序化空灵环境音景引擎（纯 Web Audio API，零外部音频依赖）
class AetherAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.lastChimeTime = 0;
    this.lastWhaleTime = 0;
    this.lastRainDropTime = 0;
    this.scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25];
    this.seasonScales = [
      [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25], // 萌芽季：清朗 D 大调五声
      [261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 783.99],  // 炽光季：暖金 C 大调五声
      [329.63, 392.0, 493.88, 587.33, 659.25, 783.99, 987.77], // 霜晶季：剔透 E 晶音阶
      [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25]    // 星寂季：幽远 A 小调五声
    ];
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

  updateAtmosphere(daylight, rainIntensity = 0, season = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const activeScale = this.seasonScales[season] || this.scale;
    if (now - this.lastChimeTime > 3.0 && Math.random() < 0.012 + rainIntensity * 0.01) {
      const freq = activeScale[Math.floor(Math.random() * activeScale.length)];
      this.playNote(freq * (daylight > 0.45 ? 1 : 0.5), 0.07, 2.2);
      this.lastChimeTime = now;
    }
    if (rainIntensity > 0.1 && now - this.lastRainDropTime > 0.45 && Math.random() < 0.08 * rainIntensity) {
      const highFreq = activeScale[Math.floor(Math.random() * activeScale.length)] * 2;
      this.playNote(highFreq, 0.024, 0.38, "triangle");
      this.lastRainDropTime = now;
    }
    if (now - this.lastWhaleTime > 12.0 && Math.random() < 0.004) {
      this.playWhaleSong();
      this.lastWhaleTime = now;
    }
  }

  playNote(freq, vol = 0.1, dur = 1.8, wave = "sine", delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.08);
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

  playPulseChord() {
    this.playNote(293.66, 0.14, 2.8);
    this.playNote(440.0, 0.1, 2.8);
    this.playNote(587.33, 0.07, 2.4);
  }

  playRelicAwaken() {
    if (!this.ctx || !this.enabled) return;
    const arp = [293.66, 440.0, 587.33, 739.99, 880.0];
    arp.forEach((f, idx) => {
      this.playNote(f, 0.085 - idx * 0.008, 2.6, idx % 2 === 0 ? "sine" : "triangle", idx * 0.13);
    });
  }

  playConstellationChord() {
    if (!this.ctx || !this.enabled) return;
    const notes = [146.83, 293.66, 369.99, 440.0, 587.33, 739.99, 1174.66];
    notes.forEach((f, idx) => {
      this.playNote(f, 0.068, 4.2, "sine", idx * 0.08);
    });
  }

  playSeedPluck() {
    this.playNote(739.99, 0.06, 0.45);
  }
}

window.AetherAudio = AetherAudio;