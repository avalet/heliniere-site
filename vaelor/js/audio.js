export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this._noiseBuf) {
      const len = Math.floor(this.ctx.sampleRate * 0.35);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this._noiseBuf = buf;
    }
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
  }

  _tone({ type = 'sine', f0 = 440, f1 = 220, dur = 0.12, gain = 0.08, delay = 0 }) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), t0);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    }
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noiseBurst({ dur = 0.06, gain = 0.08, filterType = 'bandpass', freq = 1800, q = 1.1, delay = 0 }) {
    if (this.muted || !this.ctx || !this._noiseBuf) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, t0);
    flt.Q.setValueAtTime(q, t0);
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(amp);
    amp.connect(this.ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  playAttack(classId, comboStep = 0) {
    if (classId === 'sword') {
      const f0 = comboStep === 2 ? 320 : 250;
      this._tone({ type: 'sawtooth', f0, f1: 90, dur: comboStep === 2 ? 0.18 : 0.12, gain: 0.065 });
      if (comboStep === 2) {
        this._tone({ type: 'triangle', f0: 540, f1: 220, dur: 0.22, gain: 0.055, delay: 0.03 });
      }
    } else if (classId === 'auto') {
      // Repeating crossbow crisp wooden bolt snap
      const p = 0.94 + Math.random() * 0.14;
      this._noiseBurst({ dur: 0.036, gain: 0.055, filterType: 'bandpass', freq: 2900 * p, q: 1.5 });
      this._tone({ type: 'triangle', f0: 420 * p, f1: 150, dur: 0.05, gain: 0.045 });
    } else if (classId === 'sniper') {
      // Sight-magic staff resonant arcane beam crack
      this._noiseBurst({ dur: 0.11, gain: 0.06, filterType: 'bandpass', freq: 3200, q: 1.8 });
      this._tone({ type: 'triangle', f0: 660, f1: 165, dur: 0.28, gain: 0.08 });
      this._tone({ type: 'sine', f0: 990, f1: 330, dur: 0.22, gain: 0.055, delay: 0.02 });
    } else {
      const charge = Math.max(0, Math.min(1, comboStep || 0));
      this._noiseBurst({ dur: 0.055 + charge * 0.06, gain: 0.045 + charge * 0.045, filterType: 'bandpass', freq: 1800 + charge * 900, q: 1.4 });
      this._tone({ type: 'triangle', f0: 520 + charge * 360, f1: 200 + charge * 90, dur: 0.08 + charge * 0.09, gain: 0.05 + charge * 0.035 });
    }
  }

  playBowReady() {
    this._tone({ type: 'sine', f0: 880, f1: 1175, dur: 0.075, gain: 0.038 });
  }

  playSpinReady() {
    this._tone({ type: 'triangle', f0: 784, f1: 1046, dur: 0.11, gain: 0.055 });
    this._tone({ type: 'sine', f0: 1175, f1: 1568, dur: 0.14, gain: 0.05, delay: 0.07 });
  }

  playSpinAttack() {
    this._noiseBurst({ dur: 0.28, gain: 0.12, filterType: 'bandpass', freq: 1400, q: 0.8 });
    this._tone({ type: 'sawtooth', f0: 520, f1: 190, dur: 0.34, gain: 0.085 });
    this._tone({ type: 'triangle', f0: 1046, f1: 523, dur: 0.24, gain: 0.055, delay: 0.04 });
  }

  playHit() {
    this._tone({ type: 'square', f0: 190, f1: 80, dur: 0.055, gain: 0.032 });
  }

  playSkill(slot) {
    if (slot === 'up') {
      this._tone({ type: 'sawtooth', f0: 420, f1: 860, dur: 0.14, gain: 0.06 });
    } else if (slot === 'right') {
      this._tone({ type: 'triangle', f0: 280, f1: 660, dur: 0.16, gain: 0.06 });
    } else if (slot === 'down') {
      this._tone({ type: 'sawtooth', f0: 220, f1: 65, dur: 0.25, gain: 0.075 });
    } else {
      this.playUltimate();
    }
  }

  playUltimate() {
    this._tone({ type: 'sawtooth', f0: 520, f1: 72, dur: 0.45, gain: 0.09 });
    this._tone({ type: 'triangle', f0: 260, f1: 580, dur: 0.28, gain: 0.07 });
  }

  playHeal() {
    this._tone({ type: 'sine', f0: 440, f1: 660, dur: 0.14, gain: 0.06 });
    this._tone({ type: 'sine', f0: 554, f1: 880, dur: 0.22, gain: 0.055, delay: 0.08 });
  }

  playShield() {
    this._tone({ type: 'triangle', f0: 320, f1: 520, dur: 0.2, gain: 0.065 });
  }

  playBlink() {
    this._tone({ type: 'sine', f0: 780, f1: 180, dur: 0.16, gain: 0.07 });
  }

  playRecall() {
    this._tone({ type: 'sine', f0: 330, f1: 520, dur: 0.22, gain: 0.045 });
  }

  playGold() {
    this._tone({ type: 'sine', f0: 980, f1: 1320, dur: 0.09, gain: 0.045 });
    this._tone({ type: 'sine', f0: 1320, f1: 1560, dur: 0.11, gain: 0.04, delay: 0.05 });
  }

  playLevelUp() {
    [440, 554, 659, 880].forEach((freq, i) => {
      this._tone({ type: 'triangle', f0: freq, f1: freq * 1.04, dur: 0.18, gain: 0.06, delay: i * 0.07 });
    });
  }

  playKill() {
    this._tone({ type: 'sawtooth', f0: 340, f1: 510, dur: 0.14, gain: 0.07 });
    this._tone({ type: 'triangle', f0: 510, f1: 760, dur: 0.24, gain: 0.07, delay: 0.08 });
  }

  playTowerShot() {
    this._tone({ type: 'square', f0: 160, f1: 75, dur: 0.09, gain: 0.03 });
  }

  playTowerDown() {
    this._tone({ type: 'sawtooth', f0: 140, f1: 40, dur: 0.52, gain: 0.1 });
  }

  playUiClick() {
    this._tone({ type: 'triangle', f0: 520, f1: 680, dur: 0.045, gain: 0.035 });
  }

  playScope() {
    this._tone({ type: 'sine', f0: 660, f1: 990, dur: 0.09, gain: 0.045 });
  }

  playShotgun() {
    this._noiseBurst({ dur: 0.22, gain: 0.14, filterType: 'bandpass', freq: 900, q: 0.65 });
    this._noiseBurst({ dur: 0.09, gain: 0.08, filterType: 'bandpass', freq: 2400, q: 1.0 });
    this._tone({ type: 'sawtooth', f0: 155, f1: 42, dur: 0.18, gain: 0.09 });
  }

  playCharge() {
    this._tone({ type: 'sawtooth', f0: 200, f1: 580, dur: 0.22, gain: 0.075 });
  }

  playFireballAura() {
    this._tone({ type: 'sawtooth', f0: 180, f1: 440, dur: 0.24, gain: 0.07 });
    this._tone({ type: 'sine', f0: 360, f1: 520, dur: 0.22, gain: 0.05, delay: 0.05 });
  }

  playCloudRide() {
    this._tone({ type: 'sine', f0: 420, f1: 880, dur: 0.28, gain: 0.065 });
    this._tone({ type: 'triangle', f0: 620, f1: 1120, dur: 0.26, gain: 0.045, delay: 0.06 });
  }

  playPickup() {
    this._tone({ type: 'sine', f0: 587, f1: 880, dur: 0.12, gain: 0.05 });
    this._tone({ type: 'sine', f0: 880, f1: 1175, dur: 0.14, gain: 0.045, delay: 0.06 });
  }

  playVictory() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this._tone({ type: 'triangle', f0: f, f1: f, dur: 0.34, gain: 0.075, delay: i * 0.12 });
    });
  }

  playDefeat() {
    [392, 349, 293, 220].forEach((f, i) => {
      this._tone({ type: 'sawtooth', f0: f, f1: f * 0.96, dur: 0.32, gain: 0.065, delay: i * 0.14 });
    });
  }
}
