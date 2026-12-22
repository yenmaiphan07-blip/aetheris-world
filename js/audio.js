// 程序化空灵环境音景引擎（纯 Web Audio API，零外部音频依赖）
class AetherAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.lastChimeTime = 0;
    this.lastWhaleTime = 0;
    this.lastMeteorSoundTime = 0;
    this.scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25];
    this.seasonScales = [
      [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25], // 萌芽季：清朗 D 大调五声
      [329.63, 369.99, 415.3, 493.88, 554.37, 659.25],         // 炽光季：暖金 E 五声
      [392.0, 440.0, 523.25, 587.33, 659.25, 783.99],          // 霜晶季：高亢冰晶五声
      [220.0, 261.63, 293.66, 329.63, 392.0, 440.0]            // 星寂季：幽远 A 小调五声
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

  updateAtmosphere(daylight, rainIntensity = 0, season = 0, eclipseStrength = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const activeScale = this.seasonScales[season % 4] || this.scale;
    const chimeChance = 0.012 + rainIntensity * 0.01 + eclipseStrength * 0.014;
    if (now - this.lastChimeTime > 2.8 && Math.random() < chimeChance) {
      const freq = activeScale[Math.floor(Math.random() * activeScale.length)];
      const register = eclipseStrength > 0.3 ? 0.75 : (daylight > 0.45 ? 1 : 0.5);
      this.playNote(freq * register, 0.065 + eclipseStrength * 0.02, 2.3);
      this.lastChimeTime = now;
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

  playObeliskAwaken() {
    if (!this.ctx || !this.enabled) return;
    const arp = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
    arp.forEach((f, idx) => {
      this.playNote(f, 0.085 - idx * 0.006, 2.8 + idx * 0.15, idx % 2 === 0 ? "sine" : "triangle", idx * 0.11);
    });
    this.playNote(146.83, 0.09, 4.2, "sine", 0);
  }

  playMeteorChime() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (now - this.lastMeteorSoundTime < 0.18) return;
    this.lastMeteorSoundTime = now;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    const startFreq = 980 + Math.random() * 240;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.48, now + 0.75);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.85);
  }

  playEclipseTone() {
    if (!this.ctx || !this.enabled) return;
    this.playNote(110.0, 0.11, 5.2, "sine", 0);
    this.playNote(164.81, 0.08, 4.8, "sine", 0.25);
    this.playNote(246.94, 0.06, 4.5, "triangle", 0.6);
    this.playNote(329.63, 0.045, 4.0, "sine", 1.1);
  }

  playSeedPluck() {
    this.playNote(739.99, 0.06, 0.45);
  }
}

window.AetherAudio = AetherAudio;