// Procedural Web Audio SFX for BOTH Santa's Flying Sleigh AND Giant Google T-Rex!

export class DinoAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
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

  setMuted(m) { this.muted = !!m; }
  _ready() { return !this.muted && this.ctx && this.ctx.state === 'running'; }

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

  playSplash() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(0.55);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(260, t + 0.45);
    filter.Q.value = 0.85;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    noise.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    noise.start(t);
    this.playStep(0.55);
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
}
