// 程序化空灵环境音景引擎（纯 Web Audio API，零外部音频依赖）
class AetherAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.lastChimeTime = 0;
    this.lastWhaleTime = 0;
    this.lastMeteorTime = 0;
    this.lastImpactTime = 0;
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

  updateAtmosphere(daylight, rainIntensity = 0, eclipseIntensity = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const chimeChance = 0.012 + rainIntensity * 0.01 + eclipseIntensity * 0.018;
    if (now - this.lastChimeTime > (eclipseIntensity > 0.3 ? 2.2 : 3.0) && Math.random() < chimeChance) {
      const freq = this.scale[Math.floor(Math.random() * this.scale.length)];
      const octave = eclipseIntensity > 0.35 ? 0.75 : (daylight > 0.45 ? 1 : 0.5);
      this.playNote(freq * octave, 0.07 + eclipseIntensity * 0.025, 2.2 + eclipseIntensity * 1.1);
      this.lastChimeTime = now;
    }
    if (now - this.lastWhaleTime > (eclipseIntensity > 0.3 ? 8.0 : 12.0) && Math.random() < 0.004 + eclipseIntensity * 0.006) {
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

  playMeteorWhoosh() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (now - this.lastMeteorTime < 0.28) return;
    this.lastMeteorTime = now;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    const startFreq = 980 + Math.random() * 420;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(240 + Math.random() * 90, now + 0.65);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.75);
  }

  playStarfallImpact(isLand = true) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (now - this.lastImpactTime < 0.16) return;
    this.lastImpactTime = now;
    const base = this.scale[Math.floor(Math.random() * this.scale.length)];
    this.playNote(isLand ? base * 1.5 : base * 0.75, isLand ? 0.085 : 0.055, isLand ? 1.8 : 1.1);
    if (isLand) {
      this.playNote(base * 2.0, 0.04, 1.3);
    }
  }

  playEclipseChord() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const freqs = [146.83, 220.0, 293.66, 369.99, 587.33];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx < 2 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * (idx === 4 ? 1.008 : 0.996), now + 4.4);
      const peak = idx < 2 ? 0.085 : 0.045;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.65 + idx * 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 4.6);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 4.7);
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