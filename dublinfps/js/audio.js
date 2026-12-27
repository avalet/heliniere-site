// Procedural Web Audio Battlefield FPS Soundscape & Spatial Dublin Water Ambience

export class BattlefieldAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._noiseBuf = null;
    this._ambSrc = null;
    this._ambFilter = null;
    this._ambGain = null;
    this._ambLfo = null;
    this._ambLfoGain = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this._buildNoiseBuffer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this._ambGain && this.ctx) {
      this._ambGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.08);
    }
  }

  _ready() {
    return !this.muted && this.ctx && this.ctx.state === 'running';
  }

  _buildNoiseBuffer() {
    const len = this.ctx.sampleRate * 1.2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
  }

  _ensureWaterAmbience() {
    if (this._ambSrc || !this.ctx) return;
    const len = this.ctx.sampleRate * 4;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.06) * 2.2));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.0;
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.16;
    lfoGain.gain.value = 0.0;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
    lfo.start();
    this._ambSrc = src;
    this._ambFilter = filter;
    this._ambGain = gain;
    this._ambLfo = lfo;
    this._ambLfoGain = lfoGain;
  }

  updateWaterAmbience(nearestWater, listenerAlt = 2.0) {
    if (!this._ready()) {
      if (this._ambGain && this.ctx) this._ambGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.15);
      return;
    }
    this._ensureWaterAmbience();
    if (!this._ambGain) return;
    const t = this.ctx.currentTime;
    if (!nearestWater || nearestWater.dist > 135 || listenerAlt > 65) {
      this._ambGain.gain.setTargetAtTime(0.0, t, 0.35);
      this._ambLfoGain.gain.setTargetAtTime(0.0, t, 0.35);
      return;
    }
    const dFac = Math.max(0, 1.0 - nearestWater.dist / 135.0);
    const prox = dFac * dFac;
    let baseVol = 0.028, cutoff = 380, swell = 0.006;
    if (nearestWater.type === 'sea') { baseVol = 0.078; cutoff = 500; swell = 0.032; }
    else if (nearestWater.type === 'river_liffey' || nearestWater.type === 'river_dodder') { baseVol = 0.045; cutoff = 580; swell = 0.01; }
    this._ambFilter.frequency.setTargetAtTime(cutoff, t, 0.25);
    this._ambGain.gain.setTargetAtTime(baseVol * prox, t, 0.25);
    this._ambLfoGain.gain.setTargetAtTime(swell * prox, t, 0.25);
  }

  playUiTick() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.035);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.045);
  }

  playUiConfirm() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.09);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.15);
  }

  playGunshot(weaponId = 'm416') {
    if (!this._ready() || !this._noiseBuf) return;
    const t = this.ctx.currentTime;

    // 1. Sharp ballistic crack (filtered noise transient)
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = this._noiseBuf;
    const nFilt = this.ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    const isDmr = weaponId === 'mk14';
    const isPistol = weaponId === 'm9';
    nFilt.frequency.setValueAtTime(isDmr ? 980 : (isPistol ? 1850 : 1420), t);
    nFilt.frequency.exponentialRampToValueAtTime(260, t + (isDmr ? 0.22 : 0.13));
    nFilt.Q.value = isDmr ? 0.65 : 0.85;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isDmr ? 0.36 : (isPistol ? 0.22 : 0.28), t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + (isDmr ? 0.24 : 0.14));
    nSrc.connect(nFilt); nFilt.connect(nGain); nGain.connect(this.ctx.destination);
    nSrc.start(t); nSrc.stop(t + 0.28);

    // 2. Sub-bass chest punch
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isDmr ? 145 : (isPistol ? 220 : 175), t);
    osc.frequency.exponentialRampToValueAtTime(38, t + (isDmr ? 0.14 : 0.08));
    oGain.gain.setValueAtTime(isDmr ? 0.42 : (isPistol ? 0.20 : 0.28), t);
    oGain.gain.exponentialRampToValueAtTime(0.001, t + (isDmr ? 0.16 : 0.095));
    osc.connect(oGain); oGain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.18);

    // 3. Urban Dublin street-canyon echo tail
    const echoSrc = this.ctx.createBufferSource();
    echoSrc.buffer = this._noiseBuf;
    const eFilt = this.ctx.createBiquadFilter();
    eFilt.type = 'lowpass';
    eFilt.frequency.value = isDmr ? 640 : 520;
    const eGain = this.ctx.createGain();
    eGain.gain.setValueAtTime(0.0001, t);
    eGain.gain.linearRampToValueAtTime(isDmr ? 0.09 : 0.055, t + 0.05);
    eGain.gain.exponentialRampToValueAtTime(0.001, t + (isDmr ? 0.56 : 0.34));
    echoSrc.connect(eFilt); eFilt.connect(eGain); eGain.connect(this.ctx.destination);
    echoSrc.start(t + 0.025); echoSrc.stop(t + 0.62);
  }

  playDryFire() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1600, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.018);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.025);
  }

  playReloadStart() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.linearRampToValueAtTime(210, t + 0.08);
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.12);
  }

  playReloadFinish() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    // Crisp metallic bolt-slap double click
    [0, 0.09].forEach((off, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? 780 : 1280, t + off);
      osc.frequency.exponentialRampToValueAtTime(i === 0 ? 320 : 520, t + off + 0.045);
      g.gain.setValueAtTime(0.11, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.055);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t + off); osc.stop(t + off + 0.06);
    });
  }

  playImpact(isMetal = false) {
    if (!this._ready() || !this._noiseBuf) return;
    const t = this.ctx.currentTime;
    if (isMetal) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2400 + Math.random() * 600, t);
      osc.frequency.exponentialRampToValueAtTime(1100, t + 0.09);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.11);
    } else {
      const s = this.ctx.createBufferSource();
      s.buffer = this._noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 680;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      s.connect(f); f.connect(g); g.connect(this.ctx.destination);
      s.start(t); s.stop(t + 0.075);
    }
  }

  playFootstep(sprinting = false, inWater = false) {
    if (!this._ready() || !this._noiseBuf) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this._noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = inWater ? 'bandpass' : 'lowpass';
    f.frequency.value = inWater ? 920 : (sprinting ? 440 : 280);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(sprinting ? 0.095 : 0.048, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (inWater ? 0.13 : 0.065));
    s.connect(f); f.connect(g); g.connect(this.ctx.destination);
    s.start(t); s.stop(t + 0.15);
  }

  playBoundaryBeep() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.setValueAtTime(360, t + 0.08);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.17);
  }

  playEquip() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.06);
    g.gain.setValueAtTime(0.075, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.08);
  }

  playKnifeSlash() {
    if (!this._ready() || !this._noiseBuf) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this._noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1800, t);
    f.frequency.exponentialRampToValueAtTime(600, t + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    s.connect(f); f.connect(g); g.connect(this.ctx.destination);
    s.start(t); s.stop(t + 0.16);
  }

  playHitmarker(isHeadshot = false) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isHeadshot ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isHeadshot ? 1950 : 1200, t);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 2600 : 720, t + 0.06);
    g.gain.setValueAtTime(isHeadshot ? 0.16 : 0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (isHeadshot ? 0.09 : 0.055));
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.10);
  }

  playPlayerHurt() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.14);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.17);
  }

  playEnemyShot(dist = 20) {
    if (!this._ready() || !this._noiseBuf) return;
    const vol = Math.max(0.04, Math.min(0.20, 0.22 - dist * 0.0022));
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this._noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.setValueAtTime(1180, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.11);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    s.connect(f); f.connect(g); g.connect(this.ctx.destination);
    s.start(t); s.stop(t + 0.13);
  }

  _ensureCrowdAudio() {
    if (this._crowdSrc || !this.ctx) return;
    const len = this.ctx.sampleRate * 4;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.992 * b0 + w * 0.05;
      b1 = 0.965 * b1 + w * 0.09;
      b2 = 0.900 * b2 + w * 0.14;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 1.4));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 640; f.Q.value = 0.55;
    const g = this.ctx.createGain();
    g.gain.value = 0.0;
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    lfo.type = 'sine'; lfo.frequency.value = 0.28; lfoG.gain.value = 0.0;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(this.ctx.destination);
    src.start(); lfo.start();
    this._crowdSrc = src; this._crowdFilter = f; this._crowdGain = g; this._crowdLfoGain = lfoG;
  }

  updateStadiumCrowd(distMeters) {
    if (!this._ready()) {
      if (this._crowdGain && this.ctx) this._crowdGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.2);
      return;
    }
    this._ensureCrowdAudio();
    if (!this._crowdGain) return;
    const t = this.ctx.currentTime;
    const maxD = 260.0;
    if (distMeters > maxD) {
      this._crowdGain.gain.setTargetAtTime(0.0, t, 0.35);
      this._crowdLfoGain.gain.setTargetAtTime(0.0, t, 0.35);
      return;
    }
    const prox = Math.pow(Math.max(0, 1 - distMeters / maxD), 1.6);
    this._crowdFilter.frequency.setTargetAtTime(420 + prox * 460, t, 0.25);
    this._crowdGain.gain.setTargetAtTime(0.11 * prox, t, 0.25);
    this._crowdLfoGain.gain.setTargetAtTime(0.042 * prox, t, 0.25);
  }

  playMissionComplete() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    [392.0, 523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.11);
      g.gain.setValueAtTime(0.11, t + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.52);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t + i * 0.11); osc.stop(t + i * 0.11 + 0.55);
    });
  }
}
