/* Domaine — Audio Engine (MuseScore Pastoral Soundtrack + Web Audio Countryside Ambience & SFX) */
export class DomaineAudio {
  constructor() {
    this.ctx = null;
    this.musicEl = null;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.unlocked = false;
    this.musicUsingFallback = false;
    this.synthTimer = null;
    this.birdTimer = null;
    this.rainGain = null;
    this.breezeGain = null;
    this.weather = "none";
    this.lighting = "goldenHour";
    this.treeCount = 4;
    this.masterGain = null;
  }

  setTreeCount(n) {
    this.treeCount = Math.max(0, Number(n) || 0);
  }

  playCoin() {
    if (!this.ctx || !this.sfxEnabled || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      this._setupAmbience();
    } catch {
      this.ctx = null;
    }

    if (!this.musicEl) {
      this.musicEl = new Audio("./assets/audio/domaine_pastoral.mp3");
      this.musicEl.loop = true;
      this.musicEl.volume = 0.34;
      this.musicEl.addEventListener("error", () => {
        this.musicUsingFallback = true;
        if (this.musicEnabled) this._startFallbackMusic();
      });
    }

    if (this.musicEnabled) {
      this.playMusic();
    }
    this._scheduleBirds();
  }

  playMusic() {
    this.musicEnabled = true;
    if (!this.unlocked) return;
    if (this.musicEl && !this.musicUsingFallback) {
      this.musicEl.play().catch(() => {
        this.musicUsingFallback = true;
        this._startFallbackMusic();
      });
    } else {
      this._startFallbackMusic();
    }
  }

  pauseMusic() {
    this.musicEnabled = false;
    if (this.musicEl) this.musicEl.pause();
    if (this.synthTimer) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  toggleMusic() {
    if (!this.unlocked) {
      this.unlock();
      return this.musicEnabled;
    }
    if (this.musicEnabled) this.pauseMusic();
    else this.playMusic();
    return this.musicEnabled;
  }

  setWeather(weather) {
    this.weather = weather;
    if (!this.ctx || !this.rainGain || !this.breezeGain) return;
    const now = this.ctx.currentTime;
    this.rainGain.gain.setTargetAtTime(weather === "rain" ? 0.08 : 0.0, now, 0.35);
    this.breezeGain.gain.setTargetAtTime(weather === "rain" ? 0.032 : (weather === "snow" ? 0.012 : 0.02), now, 0.4);
  }

  setLighting(lighting) {
    this.lighting = lighting;
  }

  _setupAmbience() {
    if (!this.ctx || !this.masterGain) return;
    // Soft pink/white noise buffer for countryside breeze & rain
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.018) * 1.4;
    }

    const breezeSrc = this.ctx.createBufferSource();
    breezeSrc.buffer = buf;
    breezeSrc.loop = true;
    const breezeFilter = this.ctx.createBiquadFilter();
    breezeFilter.type = "bandpass";
    breezeFilter.frequency.value = 420;
    breezeFilter.Q.value = 0.7;
    this.breezeGain = this.ctx.createGain();
    this.breezeGain.gain.value = 0.018;
    breezeSrc.connect(breezeFilter).connect(this.breezeGain).connect(this.masterGain);
    breezeSrc.start();

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = "highpass";
    rainFilter.frequency.value = 1100;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.masterGain);
    rainSrc.start();
  }

  _scheduleBirds() {
    if (this.birdTimer) clearInterval(this.birdTimer);
    this.birdTimer = setInterval(() => {
      if (!this.ctx || !this.sfxEnabled || this.ctx.state !== "running") return;
      if (this.weather === "rain" || this.weather === "snow" || this.lighting === "night") return;
      const prob = Math.min(0.85, 0.25 + this.treeCount * 0.045);
      if (Math.random() > prob) return;
      this._chirp();
    }, 3000);
  }

  _chirp() {
    const now = this.ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2);
    const base = 1800 + Math.random() * 1400;
    for (let i = 0; i < notes; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      const t = now + i * 0.14;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * (1.18 + Math.random() * 0.18), t + 0.05);
      osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.11);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.016, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
    }
  }

  _startFallbackMusic() {
    if (this.synthTimer || !this.ctx) return;
    // Gentle Satie/Debussy-inspired Gymnopédie arpeggio fallback
    const chords = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [116.54, 174.61, 220.0, 293.66], // Bbmaj7
      [146.83, 174.61, 220.0, 261.63], // Dm7
    ];
    let step = 0;
    const playChord = () => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== "running") return;
      const ch = chords[step % chords.length];
      step++;
      const now = this.ctx.currentTime;
      ch.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.value = freq * (i >= 2 ? 2 : 1);
        const t = now + i * 0.22;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(i === 0 ? 0.045 : 0.022, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
        osc.connect(g).connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 3.3);
      });
    };
    playChord();
    this.synthTimer = setInterval(playChord, 3400);
  }

  playTick() {
    if (!this.ctx || !this.sfxEnabled || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.04);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.032, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playConfirm() {
    if (!this.ctx || !this.sfxEnabled || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.042, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  playPlace(kind = "stone") {
    if (!this.ctx || !this.sfxEnabled || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = kind === "foliage" ? "sine" : "triangle";
    const f = kind === "water" ? 360 : (kind === "foliage" ? 290 : 190);
    osc.frequency.setValueAtTime(f * 1.25, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.09);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.075, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playDelete() {
    if (!this.ctx || !this.sfxEnabled || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.11);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }
}
