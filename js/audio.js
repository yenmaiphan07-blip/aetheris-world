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

  updateAtmosphere(daylight, rainIntensity = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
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

  playObeliskAwaken() {
    if (!this.ctx || !this.enabled) return;
    const notes = [293.66, 440.0, 587.33, 739.99, 880.0];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playNote(freq, 0.11 - idx * 0.012, 3.2);
      }, idx * 140);
    });
    this.playNote(146.83, 0.12, 4.2);
  }

  playMeteorWhoosh() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    const startFreq = 980 + Math.random() * 260;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.42);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  playEclipseChime() {
    if (!this.ctx || !this.enabled) return;
    this.playNote(146.83, 0.14, 5.2);
    this.playNote(220.0, 0.1, 4.8);
    this.playNote(329.63, 0.07, 4.2);
    this.playNote(440.0, 0.055, 3.8);
  }

  playTradeBell() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (this.lastTradeBellTime && now - this.lastTradeBellTime < 1.2) return;
    this.lastTradeBellTime = now;
    this.playNote(659.25, 0.06, 1.4);
    setTimeout(() => this.playNote(880.0, 0.045, 1.6), 120);
  }

  playShipLaunch() {
    if (!this.ctx || !this.enabled) return;
    const notes = [369.99, 440.0, 587.33];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playNote(freq, 0.075 - idx * 0.01, 1.9), idx * 100);
    });
  }

  playFestivalStart() {
    if (!this.ctx || !this.enabled) return;
    const notes = [293.66, 369.99, 440.0, 493.88, 587.33, 659.25];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playNote(freq, 0.085 - idx * 0.008, 2.8), idx * 125);
    });
    this.playNote(146.83, 0.095, 3.8);
  }

  playDiplomacyChime() {
    if (!this.ctx || !this.enabled) return;
    const notes = [587.33, 739.99, 880.0];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playNote(freq, 0.075 - idx * 0.01, 2.1), idx * 95);
    });
  }

  playStarChartChime() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (this.lastStarChartTime && now - this.lastStarChartTime < 0.6) return;
    this.lastStarChartTime = now;
    this.playNote(587.33, 0.065, 2.2);
    setTimeout(() => this.playNote(880.0, 0.05, 2.4), 90);
    setTimeout(() => this.playNote(1174.66, 0.032, 2.6), 190);
  }

  playBridgeIgnite() {
    if (!this.ctx || !this.enabled) return;
    const notes = [329.63, 493.88, 659.25, 987.77];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playNote(freq, 0.085 - idx * 0.012, 2.8), idx * 120);
    });
  }

  playConstellationComplete() {
    if (!this.ctx || !this.enabled) return;
    this.playNote(146.83, 0.14, 6.0);
    this.playNote(220.0, 0.09, 5.4);
    const notes = [293.66, 369.99, 440.0, 587.33, 659.25, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playNote(freq, 0.095 - idx * 0.008, 3.6), idx * 145);
    });
  }

  playMutationChime() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (this.lastMutationTime && now - this.lastMutationTime < 1.1) return;
    this.lastMutationTime = now;
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playNote(freq, 0.055 - idx * 0.008, 1.4), idx * 75);
    });
  }

  playEvolutionWave() {
    if (!this.ctx || !this.enabled) return;
    this.playNote(293.66, 0.11, 3.4);
    this.playNote(440.0, 0.085, 3.0);
    setTimeout(() => this.playNote(587.33, 0.075, 2.8), 90);
    setTimeout(() => this.playNote(739.99, 0.06, 2.6), 190);
    setTimeout(() => this.playNote(880.0, 0.048, 2.4), 300);
  }
}

window.AetherAudio = AetherAudio;