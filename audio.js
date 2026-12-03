(function (global) {
  'use strict';

  const TerraceSluice = (global.TerraceSluice = global.TerraceSluice || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.ambienceGain = null;
      this.ambienceStarted = false;
      this.muted = false;
      this.lastWarnTime = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.startMonsoonAmbience();
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
      }
    }

    isMuted() {
      return this.muted;
    }

    startMonsoonAmbience() {
      if (!this.ctx || this.ambienceStarted) return;
      this.ambienceStarted = true;

      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.09) * 0.45;
      }

      const rainSource = this.ctx.createBufferSource();
      rainSource.buffer = buffer;
      rainSource.loop = true;

      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 980;
      rainFilter.Q.value = 0.6;

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = 0.12;

      rainSource.connect(rainFilter);
      rainFilter.connect(this.ambienceGain);
      this.ambienceGain.connect(this.masterGain);
      rainSource.start();

      // Flowing terrace channel bed
      const flowSource = this.ctx.createBufferSource();
      flowSource.buffer = buffer;
      flowSource.loop = true;
      flowSource.playbackRate.value = 0.62;

      const flowFilter = this.ctx.createBiquadFilter();
      flowFilter.type = 'lowpass';
      flowFilter.frequency.value = 320;

      const flowGain = this.ctx.createGain();
      flowGain.gain.value = 0.11;

      flowSource.connect(flowFilter);
      flowFilter.connect(flowGain);
      flowGain.connect(this.masterGain);
      flowSource.start();
    }

    setAmbienceIntensity(intensity) {
      if (!this.ambienceGain || !this.ctx) return;
      const target = 0.09 + Math.min(1, Math.max(0, intensity)) * 0.19;
      this.ambienceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }

    _tone(freqStart, freqEnd, duration, type = 'sine', volume = 0.22, delay = 0) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _noiseBurst(duration, filterFreq, volume = 0.2, filterType = 'bandpass') {
      if (!this.ctx || this.muted) return;
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = filterFreq;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();
    }

    playJump() {
      this.init();
      this._tone(220, 460, 0.13, 'triangle', 0.17);
    }

    playLand() {
      this.init();
      this._tone(125, 62, 0.08, 'sine', 0.13);
    }

    playPulse() {
      this.init();
      this._tone(520, 920, 0.11, 'sine', 0.2);
      this._tone(260, 450, 0.12, 'triangle', 0.13);
    }

    playPinLock(pinIndex = 1) {
      this.init();
      const base = 440 * Math.pow(1.16, Math.min(6, pinIndex));
      this._tone(185, 92, 0.07, 'square', 0.14);
      this._tone(base, base * 1.02, 0.19, 'triangle', 0.24, 0.03);
      this._tone(base * 1.5, base * 1.5, 0.22, 'sine', 0.16, 0.06);
    }

    playPulseFail() {
      this.init();
      this._tone(195, 108, 0.22, 'sawtooth', 0.17);
      this._tone(145, 88, 0.22, 'square', 0.11, 0.04);
    }

    playConveyorReverse() {
      this.init();
      this._tone(145, 340, 0.18, 'sawtooth', 0.16);
      this._tone(360, 175, 0.22, 'triangle', 0.2, 0.13);
      this._noiseBurst(0.14, 720, 0.15, 'bandpass');
    }

    playPlatformCollapse() {
      this.init();
      this._noiseBurst(0.18, 420, 0.18, 'lowpass');
      this._tone(160, 72, 0.16, 'triangle', 0.14);
    }

    playSplash() {
      this.init();
      this._noiseBurst(0.36, 1100, 0.28, 'lowpass');
      this._tone(280, 95, 0.25, 'sine', 0.18);
    }

    playWaterWarning() {
      this.init();
      const now = performance.now();
      if (now - this.lastWarnTime < 2000) return;
      this.lastWarnTime = now;
      this._tone(660, 660, 0.11, 'square', 0.1);
      this._tone(520, 520, 0.13, 'square', 0.1, 0.14);
    }

    playGateOpen() {
      this.init();
      this._tone(293.66, 293.66, 0.18, 'triangle', 0.21, 0.0);
      this._tone(440, 440, 0.18, 'triangle', 0.21, 0.11);
      this._tone(587.33, 587.33, 0.36, 'sine', 0.25, 0.22);
    }

    playLevelComplete() {
      this.init();
      const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((f, idx) => {
        this._tone(f, f, 0.28, 'triangle', 0.21, idx * 0.09);
        this._tone(f * 0.5, f * 0.5, 0.3, 'sine', 0.12, idx * 0.09);
      });
    }

    playFinalVictory() {
      this.init();
      const notes = [392.0, 493.88, 587.33, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((f, idx) => {
        this._tone(f, f, 0.4, 'triangle', 0.22, idx * 0.09);
        this._tone(f * 0.5, f * 0.5, 0.44, 'sine', 0.15, idx * 0.09);
      });
    }
  }

  TerraceSluice.sound = new SoundEngine();
})(window);
