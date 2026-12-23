// 程序化空灵环境音景引擎（纯 Web Audio API，零外部音频依赖）
// 第 2 纪元：新增四季五声音阶变奏、星陨流火、古碑觉醒、双星日食与万碑共鸣音景
class AetherAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.lastChimeTime = 0;
    this.lastWhaleTime = 0;
    this.scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25];
    this.seasonScales = [
      [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25], // 萌芽季：明朗 D 五声
      [329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 739.99],  // 炽光季：暖金 E 羽调
      [261.63, 293.66, 349.23, 392.0, 466.16, 523.25, 622.25], // 霜晶季：晶透清冷
      [246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33]  // 星寂季：幽远空灵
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

  updateAtmosphere(daylight, rainIntensity = 0, season = 0, eclipseIntensity = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const activeScale = this.seasonScales[season % this.seasonScales.length] || this.scale;
    const chimeChance = 0.012 + rainIntensity * 0.01 + eclipseIntensity * 0.014;
    if (now - this.lastChimeTime > 2.8 && Math.random() < chimeChance) {
      const freq = activeScale[Math.floor(Math.random() * activeScale.length)];
      this.playNote(freq * (daylight > 0.45 ? 1 : 0.5), 0.068, 2.3);
      this.lastChimeTime = now;
    }
    if (now - this.lastWhaleTime > 12.0 && Math.random() < (0.004 + eclipseIntensity * 0.006)) {
      this.playWhaleSong();
      this.lastWhaleTime = now;
    }
  }

  playNote(freq, vol = 0.1, dur = 1.8, type = "sine", delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const start = this.ctx.currentTime + delay;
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

  playPulseChord() {
    this.playNote(293.66, 0.14, 2.8);
    this.playNote(440.0, 0.1, 2.8);
    this.playNote(587.33, 0.07, 2.4);
  }

  playSeedPluck() {
    this.playNote(739.99, 0.06, 0.45);
  }

  playMeteorWhoosh() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.55);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.66);
  }

  playStarImpact() {
    if (!this.ctx || !this.enabled) return;
    this.playNote(196.0, 0.09, 1.3, "sine", 0);
    this.playNote(587.33, 0.065, 1.6, "triangle", 0.02);
    this.playNote(880.0, 0.045, 1.8, "sine", 0.06);
  }

  playObeliskAwaken() {
    if (!this.ctx || !this.enabled) return;
    this.playNote(220.0, 0.12, 3.2, "sine", 0);
    this.playNote(329.63, 0.1, 3.0, "sine", 0.16);
    this.playNote(440.0, 0.085, 2.9, "triangle", 0.34);
    this.playNote(659.25, 0.07, 2.8, "sine", 0.54);
  }

  playEclipseTone() {
    if (!this.ctx || !this.enabled) return;
    this.playNote(130.81, 0.11, 4.4, "sine", 0);
    this.playNote(132.4, 0.07, 4.2, "sine", 0);
    this.playNote(261.63, 0.06, 3.8, "triangle", 0.4);
    this.playNote(392.0, 0.055, 3.6, "sine", 0.85);
  }

  playConvergenceChord() {
    if (!this.ctx || !this.enabled) return;
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
    notes.forEach((f, idx) => {
      this.playNote(f, 0.08, 3.2, idx % 2 === 0 ? "sine" : "triangle", idx * 0.16);
    });
  }
}

window.AetherAudio = AetherAudio;