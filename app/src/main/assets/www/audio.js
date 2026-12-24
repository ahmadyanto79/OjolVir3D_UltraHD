(function () {
  class OjolAudioEngine {
    constructor() {
      this.ctx = null;
      this.initialized = false;
      this.muted = false;
      this.musicEnabled = true;
      this.ttsEnabled = true;

      this.engineOsc1 = null;
      this.engineOsc2 = null;
      this.engineFilter = null;
      this.engineGain = null;

      this.hornOsc1 = null;
      this.hornOsc2 = null;
      this.hornGain = null;

      this.rainGain = null;
      this.bgmTimer = null;
      this.bgmStep = 0;

      this.lastBellTime = 0;
      this.lastSemboyanTime = 0;
      this.lastThunderTime = 0;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.75;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.8;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.24 : 0.0;
      this.musicGain.connect(this.masterGain);

      this._setupEngine();
      this._setupRainNoise();
      this._startBacksound();

      this.initialized = true;
    }

    _setupEngine() {
      // Honda BeAT 2026 110cc eSP CVT smooth engine hum
      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc2 = this.ctx.createOscillator();
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineGain = this.ctx.createGain();

      this.engineOsc1.type = 'sawtooth';
      this.engineOsc2.type = 'triangle';
      this.engineOsc1.frequency.value = 54;
      this.engineOsc2.frequency.value = 108;

      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 240;
      this.engineFilter.Q.value = 2.4;

      this.engineGain.gain.value = 0.055;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);

      this.engineOsc1.start();
      this.engineOsc2.start();
    }

    _setupRainNoise() {
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2 + white * 0.08) * 0.45;
      }
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;

      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1100;
      rainFilter.Q.value = 0.65;

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.0;

      rainSrc.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.sfxGain);
      rainSrc.start();
    }

    _startBacksound() {
      // Upbeat Indonesian City Lo-Fi / Chill Groove (104 BPM)
      const chords = [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [293.66, 349.23, 440.0, 523.25], // Dm7
        [196.0, 246.94, 293.66, 349.23], // G7
        [261.63, 329.63, 392.0, 493.88]  // Cmaj7
      ];
      const bass = [110.0, 146.83, 98.0, 130.81];
      const melody = [
        523.25, 0, 587.33, 659.25, 587.33, 0, 523.25, 440.0,
        587.33, 0, 659.25, 783.99, 659.25, 587.33, 523.25, 0
      ];

      this.bgmTimer = setInterval(() => {
        if (!this.initialized || !this.musicEnabled || this.muted || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const step = this.bgmStep % 16;
        const bar = Math.floor(step / 4);

        // Warm electric piano chord on beat 0 & 2 of bar
        if (step % 4 === 0) {
          const notes = chords[bar];
          notes.forEach((freq) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.06, now + 0.04);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
            osc.connect(g);
            g.connect(this.musicGain);
            osc.start(now);
            osc.stop(now + 1.0);
          });
        }

        // Soft groovy bassline
        if (step % 2 === 0) {
          const bOsc = this.ctx.createOscillator();
          const bGain = this.ctx.createGain();
          bOsc.type = 'sine';
          bOsc.frequency.setValueAtTime(bass[bar] * (step % 4 === 2 ? 1.5 : 1.0), now);
          bGain.gain.setValueAtTime(0.14, now);
          bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          bOsc.connect(bGain);
          bGain.connect(this.musicGain);
          bOsc.start(now);
          bOsc.stop(now + 0.3);
        }

        // Kick on 0, 4, 8, 12
        if (step % 4 === 0) {
          const kOsc = this.ctx.createOscillator();
          const kGain = this.ctx.createGain();
          kOsc.type = 'sine';
          kOsc.frequency.setValueAtTime(125, now);
          kOsc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
          kGain.gain.setValueAtTime(0.24, now);
          kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          kOsc.connect(kGain);
          kGain.connect(this.musicGain);
          kOsc.start(now);
          kOsc.stop(now + 0.17);
        }

        // Soft pentatonic Nusantara lead pluck
        const mFreq = melody[step];
        if (mFreq > 0) {
          const mOsc = this.ctx.createOscillator();
          const mGain = this.ctx.createGain();
          mOsc.type = 'sine';
          mOsc.frequency.setValueAtTime(mFreq, now);
          mGain.gain.setValueAtTime(0.001, now);
          mGain.gain.linearRampToValueAtTime(0.055, now + 0.02);
          mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          mOsc.connect(mGain);
          mGain.connect(this.musicGain);
          mOsc.start(now);
          mOsc.stop(now + 0.34);
        }

        this.bgmStep++;
      }, 288);
    }

    updateEngine(speedKmh, throttle, isBraking) {
      if (!this.initialized || !this.engineOsc1) return;
      const now = this.ctx.currentTime;
      const absSpeed = Math.min(130, Math.abs(speedKmh));
      const rpmNorm = absSpeed / 120;
      const baseFreq = 52 + rpmNorm * 118 + (throttle ? 14 : 0);

      this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.07);
      this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.07);
      this.engineFilter.frequency.setTargetAtTime(220 + rpmNorm * 850 + (throttle ? 180 : 0), now, 0.08);
      const targetVol = this.muted ? 0 : (0.05 + rpmNorm * 0.09 + (throttle ? 0.03 : 0) - (isBraking ? 0.015 : 0));
      this.engineGain.gain.setTargetAtTime(Math.max(0.02, targetVol), now, 0.08);
    }

    horn(active) {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      if (active && !this.hornOsc1) {
        this.hornOsc1 = this.ctx.createOscillator();
        this.hornOsc2 = this.ctx.createOscillator();
        this.hornGain = this.ctx.createGain();
        this.hornOsc1.type = 'sawtooth';
        this.hornOsc2.type = 'square';
        this.hornOsc1.frequency.value = 440;
        this.hornOsc2.frequency.value = 554.37;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1200;

        this.hornGain.gain.setValueAtTime(0.001, now);
        this.hornGain.gain.linearRampToValueAtTime(0.13, now + 0.02);

        this.hornOsc1.connect(filter);
        this.hornOsc2.connect(filter);
        filter.connect(this.hornGain);
        this.hornGain.connect(this.sfxGain);
        this.hornOsc1.start(now);
        this.hornOsc2.start(now);
      } else if (!active && this.hornOsc1) {
        try {
          this.hornGain.gain.setTargetAtTime(0.0001, now, 0.02);
          this.hornOsc1.stop(now + 0.06);
          this.hornOsc2.stop(now + 0.06);
        } catch (e) {}
        this.hornOsc1 = null;
        this.hornOsc2 = null;
      }
    }

    playOrderPing() {
      if (!this.initialized || this.muted) return;
      const notes = [587.33, 739.99, 880.0, 1174.66];
      const now = this.ctx.currentTime;
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        g.gain.setValueAtTime(0.14, now + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.27);
      });
    }

    playCash() {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      [987.77, 1318.51].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        g.gain.setValueAtTime(0.18, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.36);
      });
    }

    playPickup() {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.16);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    playCrash() {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.18);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.22);
    }

    playSemboyan35(distance) {
      if (!this.initialized || this.muted) return;
      const nowMs = performance.now();
      if (nowMs - this.lastSemboyanTime < 9500) return;
      this.lastSemboyanTime = nowMs;

      const vol = Math.max(0.02, Math.min(0.22, (1 - distance / 340) * 0.24));
      if (vol <= 0.025) return;

      const now = this.ctx.currentTime;
      // Classic PT KAI CC201 dual-tone locomotive air horn
      [311.13, 392.0, 466.16].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.value = 950;

        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(vol * 0.45, now + 0.12);
        g.gain.setValueAtTime(vol * 0.42, now + 1.15);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.65);

        osc.connect(filter);
        filter.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 1.7);
      });
    }

    playCrossingBell(distance) {
      if (!this.initialized || this.muted) return;
      const nowMs = performance.now();
      if (nowMs - this.lastBellTime < 680) return;
      this.lastBellTime = nowMs;

      const vol = Math.max(0, Math.min(0.14, (1 - distance / 130) * 0.16));
      if (vol <= 0.01) return;

      const now = this.ctx.currentTime;
      [1320, 2640].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(vol * (idx === 0 ? 1 : 0.4), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.38);
      });
    }

    updateWeatherAudio(rainLevel) {
      if (!this.initialized || !this.rainGain) return;
      const now = this.ctx.currentTime;
      this.rainGain.gain.setTargetAtTime(this.muted ? 0 : rainLevel * 0.38, now, 0.4);

      if (rainLevel > 0.75 && performance.now() - this.lastThunderTime > 12000 && Math.random() < 0.012) {
        this.lastThunderTime = performance.now();
        this._playThunder();
        const flash = document.getElementById('lightning-flash');
        if (flash) {
          flash.style.opacity = '0.55';
          setTimeout(() => { flash.style.opacity = '0'; }, 90);
          setTimeout(() => { flash.style.opacity = '0.32'; }, 170);
          setTimeout(() => { flash.style.opacity = '0'; }, 270);
        }
      }
    }

    _playThunder() {
      if (!this.initialized || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(65, now);
      osc.frequency.exponentialRampToValueAtTime(24, now + 1.5);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 160;
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.7);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.75);
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = enabled;
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(enabled && !this.muted ? 0.24 : 0, this.ctx.currentTime, 0.15);
      }
    }

    setTtsEnabled(enabled) {
      this.ttsEnabled = enabled;
      if (window.AndroidBridge && window.AndroidBridge.setVoiceEnabled) {
        window.AndroidBridge.setVoiceEnabled(enabled);
      }
    }

    announce(text) {
      if (!this.ttsEnabled) return;
      if (window.AndroidBridge && window.AndroidBridge.speakIndonesian) {
        window.AndroidBridge.speakIndonesian(text);
      }
    }

    setPaused(paused) {
      if (!this.ctx) return;
      if (paused) this.ctx.suspend().catch(() => {});
      else this.ctx.resume().catch(() => {});
    }
  }

  window.OjolAudio = new OjolAudioEngine();
})();
