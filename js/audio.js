// 程序化空灵环境音景引擎（纯 Web Audio API，零外部音频依赖）
class AetherAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.rainGain = null;
    this.padOsc1 = null;
    this.padOsc2 = null;
    this.padFilter = null;
    this.lastChimeTime = 0;
    // D Lydian 五声空灵音阶频率 (Hz)
    this.scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    // 柔和深空共振底座 (Ambient Drone)
    this.padFilter = this.ctx.createBiquadFilter();
    this.padFilter.type = "lowpass";
    this.padFilter.frequency.value = 340;
    this.padFilter.connect(this.masterGain);

    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.08;
    padGain.connect(this.padFilter);

    this.padOsc1 = this.ctx.createOscillator();
    this.padOsc1.type = "sine";
    this.padOsc1.frequency.value = 146.83; // D3
    this.padOsc1.connect(padGain);
    this.padOsc1.start();

    this.padOsc2 = this.ctx.createOscillator();
    this.padOsc2.type = "triangle";
    this.padOsc2.frequency.value = 220.0; // A3
    this.padOsc2.connect(padGain);
    this.padOsc2.start();

    // 柔和灵雨白噪滤波通道
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.35;
    }

    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 950;
    rainFilter.Q.value = 0.8;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0001;

    noiseSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    noiseSrc.start();
  }

  toggle() {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.42 : 0.0001, now, 0.35);
    if (this.enabled) {
      this.playChime(587.33, 0.16, 2.2);
    }
    return this.enabled;
  }

  updateAtmosphere(daylight, rainIntensity) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    // 白昼明亮温暖，夜晚沉静清透
    const targetFreq = 260 + daylight * 220;
    this.padFilter.frequency.setTargetAtTime(targetFreq, now, 0.5);

    const targetRain = Math.min(0.26, rainIntensity * 0.24);
    this.rainGain.gain.setTargetAtTime(Math.max(0.0001, targetRain), now, 0.4);

    // 随世界脉动偶发空灵风铃
    if (now - this.lastChimeTime > 3.2 && Math.random() < 0.015) {
      const note = this.scale[Math.floor(Math.random() * this.scale.length)];
      this.playChime(note * (daylight > 0.45 ? 1 : 0.5), 0.06, 2.6);
      this.lastChimeTime = now;
    }
  }

  playChime(freq, volume = 0.12, duration = 1.8) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  playPulseChord() {
    if (!this.ctx || !this.enabled) return;
    [293.66, 440.0, 587.33, 739.99].forEach((f, idx) => {
      setTimeout(() => this.playChime(f, 0.09, 2.8), idx * 90);
    });
  }

  playSeedPluck() {
    if (!this.ctx || !this.enabled) return;
    const f = this.scale[Math.floor(Math.random() * this.scale.length)];
    this.playChime(f * 1.5, 0.07, 0.9);
  }
}

window.AetherAudio = AetherAudio;
