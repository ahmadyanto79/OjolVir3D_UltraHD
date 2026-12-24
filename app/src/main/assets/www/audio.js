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

      this.windFilter = null;
      this.windGain = null;

      this.hornOsc1 = null;
      this.hornOsc2 = null;
      this.hornGain = null;

      this.rainGain = null;

      // Real Audio File Backsound Player (NO AI / NO Robotic Synth Loops!)
      this.bgmAudio = null;
      this.bgmLoaded = false;
      this.bgmTrackName = 'Belum ada lagu (Pilih MP3)';
      this.bgmObjectUrl = null;
      this.bgmVolume = 0.45;
      this.onTrackChange = null;

      this.lastBellTime = 0;
      this.lastSemboyanTime = 0;
      this.lastThunderTime = 0;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        if (this.bgmAudio && this.bgmLoaded && this.musicEnabled && !this.muted) {
          this.bgmAudio.play().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.78;
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.82;
        this.sfxGain.connect(this.masterGain);

        this._setupEngine();
        this._setupNaturalRoadAmbience();
        this._setupRainNoise();
      }

      this._initRealBacksoundPlayer();
      this.initialized = true;
    }

    _initRealBacksoundPlayer() {
      if (!this.bgmAudio) {
        this.bgmAudio = new Audio();
        this.bgmAudio.loop = true;
        this.bgmAudio.preload = 'auto';
        this.bgmAudio.volume = this.bgmVolume;
      }

      // Automatically check bundled real audio files (user can drop backsound.mp3 in assets/www/audio/)
      const candidates = [
        './audio/backsound.mp3',
        './audio/backsound.ogg',
        './audio/backsound.wav'
      ];
      let idx = 0;
      const tryNext = () => {
        if (idx >= candidates.length) {
          this.bgmLoaded = false;
          this.bgmTrackName = 'Ambience Alami (Pilih MP3 sendiri)';
          if (this.onTrackChange) this.onTrackChange(this.bgmTrackName, false);
          return;
        }
        const url = candidates[idx++];
        const testAudio = new Audio();
        testAudio.preload = 'metadata';
        testAudio.oncanplaythrough = () => {
          testAudio.oncanplaythrough = null;
          testAudio.onerror = null;
          this.bgmAudio.src = url;
          this.bgmLoaded = true;
          this.bgmTrackName = url.split('/').pop();
          if (this.musicEnabled && !this.muted) {
            this.bgmAudio.play().catch(() => {});
          }
          if (this.onTrackChange) this.onTrackChange(this.bgmTrackName, true);
        };
        testAudio.onerror = () => {
          testAudio.oncanplaythrough = null;
          testAudio.onerror = null;
          tryNext();
        };
        testAudio.src = url;
      };
      tryNext();
    }

    loadCustomBacksoundFile(file) {
      if (!file) return false;
      if (!this.bgmAudio) {
        this.bgmAudio = new Audio();
        this.bgmAudio.loop = true;
      }
      if (this.bgmObjectUrl) {
        try { URL.revokeObjectURL(this.bgmObjectUrl); } catch (e) {}
      }
      this.bgmObjectUrl = URL.createObjectURL(file);
      this.bgmAudio.src = this.bgmObjectUrl;
      this.bgmAudio.volume = this.bgmVolume;
      this.bgmLoaded = true;
      this.musicEnabled = true;
      this.bgmTrackName = file.name || 'Lagu Pilihan Anda';
      this.bgmAudio.play().catch(() => {});
      if (this.onTrackChange) this.onTrackChange(this.bgmTrackName, true);
      return true;
    }

    clearCustomBacksound() {
      if (this.bgmAudio) {
        this.bgmAudio.pause();
        this.bgmAudio.removeAttribute('src');
        this.bgmAudio.load();
      }
      if (this.bgmObjectUrl) {
        try { URL.revokeObjectURL(this.bgmObjectUrl); } catch (e) {}
        this.bgmObjectUrl = null;
      }
      this.bgmLoaded = false;
      this.bgmTrackName = 'Ambience Alami (Pilih MP3 sendiri)';
      if (this.onTrackChange) this.onTrackChange(this.bgmTrackName, false);
    }

    _setupEngine() {
      // Honda BeAT 2026 110cc eSP CVT realistic mechanical hum
      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc2 = this.ctx.createOscillator();
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineGain = this.ctx.createGain();

      this.engineOsc1.type = 'sawtooth';
      this.engineOsc2.type = 'triangle';
      this.engineOsc1.frequency.value = 54;
      this.engineOsc2.frequency.value = 108;

      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 230;
      this.engineFilter.Q.value = 2.2;

      this.engineGain.gain.value = 0.05;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);

      this.engineOsc1.start();
      this.engineOsc2.start();
    }

    _setupNaturalRoadAmbience() {
      // Subtle natural wind & open-air street ambience (organic pink noise, zero AI melody)
      const bufferSize = this.ctx.sampleRate * 3;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        output[i] = (b0 + b1 + b2 + b3) * 0.09;
      }
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'lowpass';
      this.windFilter.frequency.value = 320;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.025;

      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.sfxGain);
      windSrc.start();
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

    updateEngine(speedKmh, throttle, isBraking) {
      if (!this.initialized || !this.ctx || !this.engineOsc1) return;
      const now = this.ctx.currentTime;
      const absSpeed = Math.min(130, Math.abs(speedKmh));
      const rpmNorm = absSpeed / 120;
      const baseFreq = 52 + rpmNorm * 118 + (throttle ? 14 : 0);

      this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.07);
      this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.07);
      this.engineFilter.frequency.setTargetAtTime(220 + rpmNorm * 850 + (throttle ? 180 : 0), now, 0.08);
      const targetVol = this.muted ? 0 : (0.048 + rpmNorm * 0.088 + (throttle ? 0.03 : 0) - (isBraking ? 0.015 : 0));
      this.engineGain.gain.setTargetAtTime(Math.max(0.02, targetVol), now, 0.08);

      // Realistic helmet wind rush grows naturally with speed
      if (this.windGain && this.windFilter) {
        const wGain = this.muted ? 0 : (0.018 + rpmNorm * 0.14);
        this.windGain.gain.setTargetAtTime(wGain, now, 0.12);
        this.windFilter.frequency.setTargetAtTime(280 + rpmNorm * 1250, now, 0.12);
      }
    }

    horn(active) {
      if (!this.initialized || !this.ctx || this.muted) return;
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
      if (!this.initialized || !this.ctx || this.muted) return;
      const notes = [587.33, 739.99, 880.0, 1174.66];
      const now = this.ctx.currentTime;
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        g.gain.setValueAtTime(0.13, now + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.27);
      });
    }

    playCash() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      [987.77, 1318.51].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        g.gain.setValueAtTime(0.16, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.36);
      });
    }

    playPickup() {
      if (!this.initialized || !this.ctx || this.muted) return;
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
      if (!this.initialized || !this.ctx || this.muted) return;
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
      if (!this.initialized || !this.ctx || this.muted) return;
      const nowMs = performance.now();
      if (nowMs - this.lastSemboyanTime < 9500) return;
      this.lastSemboyanTime = nowMs;

      const vol = Math.max(0.02, Math.min(0.22, (1 - distance / 340) * 0.24));
      if (vol <= 0.025) return;

      const now = this.ctx.currentTime;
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
      if (!this.initialized || !this.ctx || this.muted) return;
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
      if (!this.initialized || !this.ctx || !this.rainGain) return;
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
      if (!this.initialized || !this.ctx || this.muted) return;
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
      if (this.bgmAudio && this.bgmLoaded) {
        if (enabled && !this.muted) {
          this.bgmAudio.volume = this.bgmVolume;
          this.bgmAudio.play().catch(() => {});
        } else {
          this.bgmAudio.pause();
        }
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
      if (this.ctx) {
        if (paused) this.ctx.suspend().catch(() => {});
        else this.ctx.resume().catch(() => {});
      }
      if (this.bgmAudio && this.bgmLoaded) {
        if (paused) this.bgmAudio.pause();
        else if (this.musicEnabled && !this.muted) this.bgmAudio.play().catch(() => {});
      }
    }
  }

  window.OjolAudio = new OjolAudioEngine();
})();
