// 程序化空灵环境音景引擎
class AetherAudio {
  constructor() {
    this.ctx = null; this.enabled = false; this.masterGain = null;
    this.scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33];
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001; this.masterGain.connect(this.ctx.destination);
  }

  toggle() {
    this.init(); if (this.ctx.state === "suspended") this.ctx.resume();
    this.enabled = !this.enabled;
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.3 : 0.0001, this.ctx.currentTime, 0.2);
    return this.enabled;
  }

  updateAtmosphere(daylight, rainIntensity) {
    if (!this.ctx || !this.enabled) return;
    if (Math.random() < 0.005) {
      const freq = this.scale[Math.floor(Math.random()*this.scale.length)];
      this.playNote(freq, 0.1, 2.0);
    }
  }

  playNote(freq, vol, dur) {
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = "sine"; osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    g.gain.setValueAtTime(0, this.ctx.currentTime); g.gain.linearRampToValueAtTime(vol, this.ctx.currentTime + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    osc.connect(g); g.connect(this.masterGain); osc.start(); osc.stop(this.ctx.currentTime + dur);
  }

  playPulseChord() { this.playNote(293.66, 0.15, 3); this.playNote(440, 0.1, 3); }
  playSeedPluck() { this.playNote(880, 0.05, 0.5); }
}
window.AetherAudio = AetherAudio;