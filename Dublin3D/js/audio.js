// Procedural Web Audio SFX for BOTH Santa's Flying Sleigh AND Giant Google T-Rex!

export class DinoAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._ambSrc = null;
    this._ambFilter = null;
    this._ambGain = null;
    this._ambLfo = null;
    this._ambLfoGain = null;
    this._lastSkimTs = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.muted) this.stopViceSynth();
    if (this._ambGain && this.ctx) {
      this._ambGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.08);
    }
  }
  _ready() { return !this.muted && this.ctx && this.ctx.state === 'running'; }

  _ensureWaterAmbience() {
    if (this._ambSrc || !this.ctx) return;
    const len = this.ctx.sampleRate * 4;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Warm pink-ish surf/river noise (much smoother & more realistic than harsh white noise!)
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

    // Gentle ocean surf wave-swell LFO (~0.16 Hz = 6.25s Irish Sea wave period!)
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

  /** Continuous spatial water ambience: rolling Dublin Bay surf, flowing Liffey murmur, gentle canal lap. */
  updateWaterAmbience(nearestWater, listenerAlt = 10.0) {
    if (!this._ready()) {
      if (this._ambGain && this.ctx) this._ambGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.15);
      return;
    }
    this._ensureWaterAmbience();
    if (!this._ambGain) return;
    const t = this.ctx.currentTime;
    if (!nearestWater || nearestWater.dist > 135 || listenerAlt > 75) {
      this._ambGain.gain.setTargetAtTime(0.0, t, 0.35);
      this._ambLfoGain.gain.setTargetAtTime(0.0, t, 0.35);
      return;
    }
    const dFac = Math.max(0, 1.0 - nearestWater.dist / 135.0);
    const aFac = Math.max(0, 1.0 - Math.max(0, listenerAlt - 6.0) / 68.0);
    const prox = dFac * dFac * aFac;

    let baseVol = 0.032, cutoff = 420, swell = 0.008;
    if (nearestWater.type === 'sea') {
      baseVol = 0.085; cutoff = 520; swell = 0.036;
      this._ambLfo.frequency.setTargetAtTime(0.16, t, 0.4);
    } else if (nearestWater.type === 'river_liffey' || nearestWater.type === 'river_dodder' || nearestWater.type === 'river_tolka') {
      baseVol = 0.048; cutoff = 620; swell = 0.011;
      this._ambLfo.frequency.setTargetAtTime(0.28, t, 0.4);
    } else {
      baseVol = 0.024; cutoff = 320; swell = 0.005;
      this._ambLfo.frequency.setTargetAtTime(0.21, t, 0.4);
    }
    this._ambFilter.frequency.setTargetAtTime(cutoff, t, 0.25);
    this._ambGain.gain.setTargetAtTime(baseVol * prox, t, 0.25);
    this._ambLfoGain.gain.setTargetAtTime(swell * prox, t, 0.25);
  }

  _noiseBuffer(duration = 0.5) {
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  // ---------------- SANTA CHRISTMAS SFX ----------------
  playJingleBell() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const freqs = [2637, 3136, 3951, 4186];
    freqs.forEach((f, idx) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f + (Math.random() - 0.5) * 40, t + idx * 0.045);
      g.gain.setValueAtTime(0.001, t + idx * 0.045);
      g.gain.linearRampToValueAtTime(0.06, t + idx * 0.045 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, t + idx * 0.045 + 0.28);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t + idx * 0.045); o.stop(t + idx * 0.045 + 0.30);
    });
  }

  playPresentDrop() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(680, t);
    o.frequency.exponentialRampToValueAtTime(210, t + 0.24);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + 0.28);
  }

  playDeliveryChime(combo = 1) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const shift = Math.pow(1.05946, Math.min(6, Math.max(0, combo - 1)));
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6 glockenspiel
    notes.forEach((n, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      const ts = t + i * 0.07;
      o.frequency.setValueAtTime(n * shift, ts);
      g.gain.setValueAtTime(0.001, ts);
      g.gain.linearRampToValueAtTime(0.16, ts + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, ts + 0.55);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(ts); o.stop(ts + 0.58);
    });
    this.playJingleBell();
  }

  playVictoryFanfare() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const melody = [
      [523.25, 0.00, 0.18], [659.25, 0.16, 0.18], [783.99, 0.32, 0.18],
      [1046.5, 0.48, 0.55], [783.99, 0.48, 0.55], [659.25, 0.48, 0.55],
    ];
    for (const [f, off, dur] of melody) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t + off);
      g.gain.setValueAtTime(0.001, t + off);
      g.gain.linearRampToValueAtTime(0.14, t + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t + off); o.stop(t + off + dur + 0.04);
    }
    this.playJingleBell();
  }

  // ---------------- GIANT GOOGLE T-REX SFX ----------------
  playStep(intensity = 0.7) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(78, t);
    osc.frequency.exponentialRampToValueAtTime(24, t + 0.24);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.32 * intensity, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.30);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(0.18);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.setValueAtTime(340, t);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.12 * intensity, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    noise.connect(filter); filter.connect(nGain); nGain.connect(this.ctx.destination);
    noise.start(t);
  }

  /** 4-Layer Ultrarealistic Water Splash (plunge thump + bandpass slosh + high spray hiss + bubble pop). */
  playSplash(intensity = 1.0) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const k = Math.max(0.35, Math.min(2.0, intensity));

    // Layer 1: Deep cavity plunge thump
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140 * (0.85 + 0.15 * k), t);
    sub.frequency.exponentialRampToValueAtTime(42, t + 0.22);
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.26 * k, t + 0.015);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    sub.connect(sg); sg.connect(this.ctx.destination);
    sub.start(t); sub.stop(t + 0.28);

    // Layer 2: Mid bandpass slosh roar
    const slosh = this.ctx.createBufferSource();
    slosh.buffer = this._noiseBuffer(0.65);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(880, t);
    bp.frequency.exponentialRampToValueAtTime(240, t + 0.55);
    bp.Q.value = 0.8;
    const slg = this.ctx.createGain();
    slg.gain.setValueAtTime(0.001, t);
    slg.gain.linearRampToValueAtTime(0.24 * k, t + 0.03);
    slg.gain.exponentialRampToValueAtTime(0.001, t + 0.60);
    slosh.connect(bp); bp.connect(slg); slg.connect(this.ctx.destination);
    slosh.start(t);

    // Layer 3: Crisp sparkling spray hiss
    const spray = this.ctx.createBufferSource();
    spray.buffer = this._noiseBuffer(0.45);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1850, t);
    const spg = this.ctx.createGain();
    spg.gain.setValueAtTime(0.001, t);
    spg.gain.linearRampToValueAtTime(0.095 * k, t + 0.025);
    spg.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    spray.connect(hp); hp.connect(spg); spg.connect(this.ctx.destination);
    spray.start(t);

    // Layer 4: Resonant bubble glug/drop pop
    const bub = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    bub.type = 'sine';
    bub.frequency.setValueAtTime(320 + Math.random() * 140, t + 0.08);
    bub.frequency.exponentialRampToValueAtTime(840 + Math.random() * 200, t + 0.19);
    bg.gain.setValueAtTime(0.001, t + 0.08);
    bg.gain.linearRampToValueAtTime(0.065 * k, t + 0.10);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
    bub.connect(bg); bg.connect(this.ctx.destination);
    bub.start(t + 0.08); bub.stop(t + 0.22);
  }

  playWaterWadeStep(sprinting = false) {
    this.playSplash(sprinting ? 0.92 : 0.52);
    this.playStep(sprinting ? 0.55 : 0.35);
  }

  playWaterSkimWhoosh(intensity = 0.7) {
    if (!this._ready()) return;
    const now = performance.now();
    if (now - this._lastSkimTs < 220) return;
    this._lastSkimTs = now;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.28);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100 + intensity * 650, t);
    bp.frequency.exponentialRampToValueAtTime(520, t + 0.24);
    bp.Q.value = 0.75;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.095 * Math.min(1.3, intensity), t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    src.connect(bp); bp.connect(g); g.connect(this.ctx.destination);
    src.start(t);
  }

  playPresentSplash() {
    this.playSplash(0.65);
  }

  playSlam() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(20, t + 0.48);
    gain.gain.setValueAtTime(0.52, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.55);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(0.45);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(520, t);
    f.frequency.exponentialRampToValueAtTime(90, t + 0.42);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.32, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    noise.connect(f); f.connect(ng); ng.connect(this.ctx.destination);
    noise.start(t);
  }

  playRoar() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'square';
    o1.frequency.setValueAtTime(155, t);
    o1.frequency.linearRampToValueAtTime(215, t + 0.22);
    o1.frequency.exponentialRampToValueAtTime(58, t + 1.25);
    o2.frequency.setValueAtTime(77, t);
    o2.frequency.linearRampToValueAtTime(108, t + 0.25);
    o2.frequency.exponentialRampToValueAtTime(34, t + 1.25);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.setValueAtTime(420, t);
    bp.frequency.linearRampToValueAtTime(860, t + 0.28);
    bp.frequency.exponentialRampToValueAtTime(210, t + 1.25);
    bp.Q.value = 1.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.30, t + 0.08);
    g.gain.setValueAtTime(0.28, t + 0.55);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.28);

    o1.connect(bp); o2.connect(bp); bp.connect(g); g.connect(this.ctx.destination);
    o1.start(t); o2.start(t); o1.stop(t + 1.32); o2.stop(t + 1.32);

    const n = this.ctx.createBufferSource();
    n.buffer = this._noiseBuffer(1.25);
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'bandpass'; nf.frequency.setValueAtTime(700, t);
    nf.frequency.exponentialRampToValueAtTime(240, t + 1.2); nf.Q.value = 0.9;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.22, t + 0.12);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 1.22);
    n.connect(nf); nf.connect(ng); ng.connect(this.ctx.destination);
    n.start(t);
  }

  playTreeCrack() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    // Crisp wood snap + leafy rustle + low timber thud
    const snap = this.ctx.createBufferSource();
    snap.buffer = this._noiseBuffer(0.16);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.setValueAtTime(1150, t);
    bp.frequency.exponentialRampToValueAtTime(320, t + 0.14); bp.Q.value = 1.4;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.28, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    snap.connect(bp); bp.connect(sg); sg.connect(this.ctx.destination);
    snap.start(t);

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.22);
    og.gain.setValueAtTime(0.22, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(og); og.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.26);
  }

  // ---------------- DUBLIN VICE '86 SYNTHWAVE & UI SFX ----------------
  playUiTick() {
    this.unlock();
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(640, t);
    o.frequency.exponentialRampToValueAtTime(420, t + 0.045);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.055);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + 0.06);
  }

  playUiConfirm() {
    this.unlock();
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    [329.63, 493.88, 659.25].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const fl = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t + i * 0.025);
      fl.type = 'lowpass';
      fl.frequency.setValueAtTime(1400, t);
      fl.frequency.exponentialRampToValueAtTime(420, t + 0.36);
      g.gain.setValueAtTime(0.001, t + i * 0.025);
      g.gain.linearRampToValueAtTime(0.036, t + i * 0.025 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.42);
      o.connect(fl); fl.connect(g); g.connect(this.ctx.destination);
      o.start(t + i * 0.025); o.stop(t + 0.45);
    });
  }

  startViceSynth() {
    this.unlock();
    if (this.synthOn) return true;
    this.synthOn = true;
    this._synthStep = this._synthStep || 0;
    const chords = [
      [196.00, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.00, 246.94, 329.63], // Em7
      [130.81, 196.00, 246.94, 293.66], // Cmaj9
      [146.83, 220.00, 293.66, 369.99], // D6/add9
    ];
    const playStep = () => {
      if (!this.synthOn || !this._ready()) return;
      const now = this.ctx.currentTime;
      const chord = chords[Math.floor(this._synthStep / 4) % chords.length];
      if (this._synthStep % 4 === 0) {
        for (const f of chord) {
          const pad = this.ctx.createOscillator();
          const flt = this.ctx.createBiquadFilter();
          const g = this.ctx.createGain();
          pad.type = 'sawtooth';
          pad.frequency.setValueAtTime(f * 0.5, now);
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(520, now);
          flt.frequency.linearRampToValueAtTime(780, now + 1.0);
          flt.frequency.linearRampToValueAtTime(420, now + 2.3);
          g.gain.setValueAtTime(0.0005, now);
          g.gain.linearRampToValueAtTime(0.017, now + 0.35);
          g.gain.exponentialRampToValueAtTime(0.0005, now + 2.35);
          pad.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
          pad.start(now); pad.stop(now + 2.4);
        }
      }
      // Shimmering retro arpeggio note
      const arpNote = chord[this._synthStep % chord.length] * 2;
      const arp = this.ctx.createOscillator();
      const ag = this.ctx.createGain();
      arp.type = 'triangle';
      arp.frequency.setValueAtTime(arpNote, now);
      ag.gain.setValueAtTime(0.0005, now);
      ag.gain.linearRampToValueAtTime(0.018, now + 0.02);
      ag.gain.exponentialRampToValueAtTime(0.0004, now + 0.48);
      arp.connect(ag); ag.connect(this.ctx.destination);
      arp.start(now); arp.stop(now + 0.5);

      // Soft warm pulse bass on beats 0 & 2
      if (this._synthStep % 2 === 0) {
        const bass = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(chord[0] * 0.5, now);
        bg.gain.setValueAtTime(0.032, now);
        bg.gain.exponentialRampToValueAtTime(0.0006, now + 0.38);
        bass.connect(bg); bg.connect(this.ctx.destination);
        bass.start(now); bass.stop(now + 0.4);
      }
      this._synthStep += 1;
    };
    playStep();
    this._synthTimer = setInterval(playStep, 560);
    return true;
  }

  stopViceSynth() {
    this.synthOn = false;
    if (this._synthTimer) {
      clearInterval(this._synthTimer);
      this._synthTimer = null;
    }
  }

  playCarCrash(intensity = 1.0) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const gainScale = Math.min(1.3, Math.max(0.45, intensity));
    // Heavy metallic body impact crunch
    const ns = this.ctx.createBufferSource();
    ns.buffer = this._noiseBuffer(0.45);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.setValueAtTime(520, t); bp.frequency.exponentialRampToValueAtTime(140, t + 0.36); bp.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24 * gainScale, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    ns.connect(bp); bp.connect(g); g.connect(this.ctx.destination);
    ns.start(t); ns.stop(t + 0.44);
    // Low chassis thud
    const o = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(125, t);
    o.frequency.exponentialRampToValueAtTime(34, t + 0.28);
    og.gain.setValueAtTime(0.26 * gainScale, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
    o.connect(og); og.connect(this.ctx.destination);
    o.start(t); o.stop(t + 0.32);
    // Brief shattered windscreen glass sparkle
    [2450, 3180, 4120].forEach((f, idx) => {
      const go = this.ctx.createOscillator();
      const gg = this.ctx.createGain();
      go.type = 'sine';
      go.frequency.setValueAtTime(f + Math.random() * 280, t + 0.03 + idx * 0.025);
      gg.gain.setValueAtTime(0.022 * gainScale, t + 0.03 + idx * 0.025);
      gg.gain.exponentialRampToValueAtTime(0.0005, t + 0.16 + idx * 0.03);
      go.connect(gg); gg.connect(this.ctx.destination);
      go.start(t + 0.03 + idx * 0.025); go.stop(t + 0.20 + idx * 0.03);
    });
  }

  playCarHorn() {
    if (!this._ready()) return;
    const nowMs = performance.now();
    if (this._lastHornMs && nowMs - this._lastHornMs < 650) return;
    this._lastHornMs = nowMs;
    const t = this.ctx.currentTime;
    const dur = 0.22 + Math.random() * 0.18;
    // Classic European dual-tone car horn (400 Hz + 500 Hz)
    const base = 375 + Math.random() * 55;
    [base, base * 1.25].forEach((f) => {
      const o = this.ctx.createOscillator();
      const fl = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t);
      fl.type = 'bandpass'; fl.frequency.value = 1100; fl.Q.value = 1.6;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.035, t + 0.02);
      g.gain.setValueAtTime(0.032, t + dur - 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(fl); fl.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    });
  }

  playPropSmash(isMetal = true) {
    if (!this._ready()) return;
    const nowMs = performance.now();
    if (this._lastPropMs && nowMs - this._lastPropMs < 95) return;
    this._lastPropMs = nowMs;
    const t = this.ctx.currentTime;
    const ns = this.ctx.createBufferSource();
    ns.buffer = this._noiseBuffer(0.24);
    const fl = this.ctx.createBiquadFilter();
    fl.type = 'bandpass';
    fl.frequency.value = isMetal ? 1450 : 620;
    fl.Q.value = isMetal ? 3.2 : 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    ns.connect(fl); fl.connect(g); g.connect(this.ctx.destination);
    ns.start(t); ns.stop(t + 0.24);
    if (isMetal) {
      const o = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(420 + Math.random() * 180, t);
      o.frequency.exponentialRampToValueAtTime(140, t + 0.18);
      og.gain.setValueAtTime(0.055, t);
      og.gain.exponentialRampToValueAtTime(0.0008, t + 0.20);
      o.connect(og); og.connect(this.ctx.destination);
      o.start(t); o.stop(t + 0.22);
    }
  }

  playDinoBlip() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    // Iconic crisp 8-bit Chrome Offline Dino jump/score blip!
    const notes = [587.33, 880.0];
    notes.forEach((f, idx) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(f, t + idx * 0.055);
      g.gain.setValueAtTime(0.055, t + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.0008, t + idx * 0.055 + 0.09);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t + idx * 0.055); o.stop(t + idx * 0.055 + 0.10);
    });
  }

  playRelicClaim() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = idx % 2 === 0 ? 'square' : 'triangle';
      o.frequency.setValueAtTime(f, t + idx * 0.065);
      g.gain.setValueAtTime(0.06, t + idx * 0.065);
      g.gain.exponentialRampToValueAtTime(0.0008, t + idx * 0.065 + 0.22);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t + idx * 0.065); o.stop(t + idx * 0.065 + 0.24);
    });
  }

  playRankUp() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5, 1567.98];
    notes.forEach((f, idx) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      const fl = this.ctx.createBiquadFilter();
      fl.type = 'lowpass'; fl.frequency.value = 2600;
      o.frequency.setValueAtTime(f, t + idx * 0.075);
      g.gain.setValueAtTime(0.065, t + idx * 0.075);
      g.gain.exponentialRampToValueAtTime(0.0008, t + idx * 0.075 + 0.34);
      o.connect(fl); fl.connect(g); g.connect(this.ctx.destination);
      o.start(t + idx * 0.075); o.stop(t + idx * 0.075 + 0.36);
    });
  }

  toggleViceSynth() {
    if (this.muted) this.setMuted(false);
    if (this.synthOn) {
      this.stopViceSynth();
      return false;
    }
    return this.startViceSynth();
  }
}
