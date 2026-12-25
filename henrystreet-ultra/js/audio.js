// Synthesized + MusyngKite SoundFont "Emerald Amen — Irish Reel & DnB" Audio Engine
window.HSD = window.HSD || {};

window.HSD.Audio = (function () {
  let ctx = null;
  let muted = localStorage.getItem('hsd_music_muted') === '1';
  let sfxMuted = localStorage.getItem('hsd_sfx_muted') === '1';
  let musicTheme = 'default';
  let musicTimer = null;
  let step = 0; // 16th-note step (16 steps per bar, 32 bars = 512 steps)
  let nextNoteTime = 0;

  // Lightweight local Irish voice clips (assets/sfx/*.mp3)
  const VOICE_CLIP_NAMES = [
    'girl_hit_1', 'girl_hit_2', 'girl_hit_3', 'girl_hit_4',
    'lad_hit_1', 'lad_hit_2', 'santa_hit'
  ];
  const voiceBuffers = new Map();
  const voicePromises = new Map();
  let voicesPreloaded = false;

  function loadVoiceClip(name) {
    if (window.HSD && window.HSD.ULTRA_LITE) return Promise.resolve(null);
    if (voiceBuffers.has(name)) return Promise.resolve(voiceBuffers.get(name));
    if (voicePromises.has(name)) return voicePromises.get(name);
    const c = ensureCtx();
    if (!c) return Promise.resolve(null);
    const p = fetch(`../henrystreet/assets/sfx/${name}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((arr) => (arr ? c.decodeAudioData(arr) : null))
      .then((buf) => {
        if (buf) voiceBuffers.set(name, buf);
        return buf;
      })
      .catch(() => null);
    voicePromises.set(name, p);
    return p;
  }

  function preloadVoiceClips() {
    if (window.HSD && window.HSD.ULTRA_LITE) return;
    if (voicesPreloaded) return;
    voicesPreloaded = true;
    VOICE_CLIP_NAMES.forEach((n) => loadVoiceClip(n));
  }

  function playVoiceClip(name, vol = 0.88) {
    if (sfxMuted) return false;
    if (window.HSD && window.HSD.ULTRA_LITE) return false;
    const c = ensureCtx();
    if (!c) return false;
    const buf = voiceBuffers.get(name);
    if (!buf) {
      loadVoiceClip(name);
      return false;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    src.connect(g);
    g.connect(c.destination);
    src.start(c.currentTime);
    return true;
  }

  // --- MusyngKite SoundFont Sample Engine (same CDN & anchor sampling as Daw) ---
  const SOUNDFONT_CDN = 'https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/MusyngKite/';
  const SF_NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const sampleBuffers = new Map();
  const samplePromises = new Map();
  let preloaded = false;

  function midiToSfNote(midi) {
    return SF_NOTES[midi % 12] + (Math.floor(midi / 12) - 1);
  }

  function anchorMidi(midi) {
    return Math.max(24, Math.min(108, Math.round(midi / 3) * 3));
  }

  function loadSample(sfName, anchor) {
    if (window.HSD && window.HSD.ULTRA_LITE) return Promise.resolve(null);
    const key = sfName + ':' + anchor;
    if (sampleBuffers.has(key)) return Promise.resolve(sampleBuffers.get(key));
    if (samplePromises.has(key)) return samplePromises.get(key);
    const c = ensureCtx();
    if (!c) return Promise.resolve(null);
    const url = SOUNDFONT_CDN + sfName + '-mp3/' + midiToSfNote(anchor) + '.mp3';
    const p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.arrayBuffer();
      })
      .then((arr) => c.decodeAudioData(arr))
      .then((buf) => {
        sampleBuffers.set(key, buf);
        return buf;
      })
      .catch(() => null);
    samplePromises.set(key, p);
    return p;
  }

  function getNearestSample(sfName, midi) {
    const anchor = anchorMidi(midi);
    const exact = sampleBuffers.get(sfName + ':' + anchor);
    if (exact) return { buffer: exact, rootMidi: anchor };
    const prefix = sfName + ':';
    let best = null;
    let bestDist = Infinity;
    for (const [k, buf] of sampleBuffers.entries()) {
      if (!k.startsWith(prefix)) continue;
      const m = Number(k.slice(prefix.length));
      const d = Math.abs(m - midi);
      if (d < bestDist) {
        bestDist = d;
        best = { buffer: buf, rootMidi: m };
      }
    }
    return best;
  }

  function playSoundfontNote(c, sfName, midi, t, dur, vol, isPlucked = false) {
    const sample = getNearestSample(sfName, midi);
    if (!sample || !sample.buffer) {
      loadSample(sfName, anchorMidi(midi));
      return false;
    }
    const src = c.createBufferSource();
    src.buffer = sample.buffer;
    src.playbackRate.setValueAtTime(Math.pow(2, (midi - sample.rootMidi) / 12), t);

    const g = c.createGain();
    const atk = isPlucked ? 0.006 : 0.025;
    const rel = isPlucked ? Math.min(0.65, Math.max(0.2, sample.buffer.duration - dur)) : 0.22;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.setValueAtTime(vol * (isPlucked ? 0.72 : 0.9), t + Math.max(atk + 0.015, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);

    src.connect(g);
    g.connect(c.destination);
    src.start(t);
    src.stop(t + dur + rel + 0.04);
    return true;
  }

  function preloadSoundfonts() {
    if (window.HSD && window.HSD.ULTRA_LITE) return;
    if (preloaded) return;
    preloaded = true;
    const plan = [
      ['fiddle', [60, 63, 66, 69, 72, 75, 78]],
      ['flute', [60, 63, 66, 69, 72, 75, 78, 81]],
      ['bagpipe', [51, 57]],
      ['orchestral_harp', [57, 60, 63, 66, 69, 72, 75, 78]],
      ['accordion', [48, 51, 54, 57, 60, 63, 66]],
      ['acoustic_guitar_steel', [42, 48, 51, 54, 57, 60, 63]],
      ['taiko_drum', [39, 45]]
    ];
    plan.forEach(([sfName, anchors]) => {
      anchors.forEach((a) => loadSample(sfName, a));
    });
  }

  // 172 BPM Drum & Bass tempo -> 16th-note duration in seconds
  const BPM = 172;
  const STEP_SEC = 60 / BPM / 4; // ~0.0872s per 16th note
  const TOTAL_BARS = 32;

  // D Dorian Traditional Irish Reel — A-Part (8 bars = 64 eighth-note slots, 0 = rest/hold)
  const REEL_A = [
    // Bar 1 (Dm)
    74, 69, 65, 67, 69, 74, 72, 69,
    // Bar 2 (C)
    67, 64, 60, 64, 67, 69, 67, 64,
    // Bar 3 (Dm)
    74, 69, 65, 67, 69, 71, 72, 74,
    // Bar 4 (C -> Am)
    76, 74, 72, 69, 67, 64, 62, 0,
    // Bar 5 (Dm)
    74, 77, 76, 74, 72, 69, 67, 69,
    // Bar 6 (G)
    71, 67, 62, 67, 71, 72, 71, 69,
    // Bar 7 (C)
    67, 69, 72, 76, 74, 72, 69, 67,
    // Bar 8 (Dm)
    65, 67, 69, 72, 74, 0, 0, 0
  ];

  // D Dorian Traditional Irish Reel — B-Part (soaring high-register 8 bars = 64 eighth-note slots)
  const REEL_B = [
    // Bar 1 (Dm)
    81, 0, 79, 77, 76, 74, 72, 74,
    // Bar 2 (C)
    76, 79, 77, 76, 74, 72, 69, 72,
    // Bar 3 (Dm)
    74, 77, 81, 79, 77, 76, 74, 72,
    // Bar 4 (G)
    71, 74, 79, 77, 76, 74, 71, 67,
    // Bar 5 (Dm)
    81, 0, 79, 77, 76, 77, 79, 81,
    // Bar 6 (C)
    79, 76, 72, 76, 79, 81, 79, 76,
    // Bar 7 (G -> C)
    77, 76, 74, 72, 69, 67, 65, 67,
    // Bar 8 (Dm)
    69, 72, 74, 76, 74, 0, 0, 0
  ];

  // Christmas D-Major Reel — A-Part (Jingle Bells chorus, 8 bars = 64 eighth-note slots)
  const XMAS_REEL_A = [
    // "Jingle bells, jingle bells"
    78, 0, 78, 0, 78, 0, 0, 0,
    78, 0, 78, 0, 78, 0, 0, 0,
    // "Jingle all the way"
    78, 0, 81, 0, 74, 0, 76, 0,
    78, 0, 0, 0, 0, 0, 0, 0,
    // "Oh what fun it is to ride"
    79, 0, 79, 0, 79, 0, 79, 0,
    79, 0, 78, 0, 78, 0, 78, 78,
    // "In a one-horse open sleigh"
    78, 0, 76, 0, 76, 0, 78, 0,
    76, 0, 0, 0, 81, 0, 0, 0
  ];
  // Christmas D-Major Reel — B-Part (We Wish You a Merry Christmas!)
  const XMAS_REEL_B = [
    74, 0, 79, 0, 79, 81, 79, 78,
    76, 0, 76, 0, 76, 0, 0, 0,
    76, 0, 81, 0, 81, 83, 81, 79,
    78, 0, 74, 0, 74, 0, 0, 0,
    74, 0, 83, 0, 83, 85, 83, 81,
    79, 0, 76, 0, 74, 74, 0, 0,
    76, 0, 81, 0, 78, 0, 0, 0,
    79, 0, 0, 0, 0, 0, 0, 0
  ];
  const XMAS_BASS_ROOTS = [38, 38, 38, 38, 31, 38, 33, 38]; // D, D, D, D, G, D, A, D
  const XMAS_CHORD_BARS = [
    [50, 54, 57, 62], // D
    [50, 54, 57, 62], // D
    [50, 54, 57, 62], // D
    [50, 54, 57, 62], // D
    [43, 47, 50, 55], // G
    [50, 54, 57, 62], // D
    [45, 49, 52, 57], // A
    [50, 54, 57, 62]  // D
  ];

  // 8-bar D Dorian chord progression: Dm, C, Dm, C, Dm, G, C, Dm
  const BASS_ROOTS = [38, 36, 38, 36, 38, 31, 36, 38]; // D2, C2, D2, C2, D2, G1, C2, D2
  const CHORD_BARS = [
    [50, 57, 62, 65], // Dm
    [48, 55, 60, 64], // C
    [50, 57, 62, 65], // Dm
    [48, 55, 60, 64], // C
    [50, 57, 62, 65], // Dm
    [43, 50, 55, 59], // G
    [48, 55, 60, 64], // C
    [50, 57, 62, 65]  // Dm
  ];

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function tone(freq, endFreq, dur, type = 'triangle', vol = 0.12, delay = 0) {
    if (sfxMuted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function noiseBurst(dur, vol = 0.14, delay = 0, hpFreq = 0) {
    if (sfxMuted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    if (hpFreq > 0) {
      const filt = c.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.setValueAtTime(hpFreq, now);
      src.connect(filt);
      filt.connect(gain);
    } else {
      src.connect(gain);
    }
    gain.connect(c.destination);
    src.start(now);
  }

  // --- Emerald Amen DnB + Celtic Instruments (scheduled at exact AudioContext time `t`) ---
  function playDnBKick(c, t, vel = 0.95) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.08);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel * 0.28, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.26);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  function playDnBSnare(c, t, vel = 0.9) {
    // Punchy body tone
    const body = c.createOscillator();
    const bg = c.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(200, t);
    body.frequency.exponentialRampToValueAtTime(118, t + 0.075);
    bg.gain.setValueAtTime(vel * 0.14, t);
    bg.gain.exponentialRampToValueAtTime(0.0008, t + 0.10);
    body.connect(bg);
    bg.connect(c.destination);
    body.start(t);
    body.stop(t + 0.12);

    // Crisp filtered snare wires
    const len = Math.max(1, Math.floor(c.sampleRate * 0.16));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    const src = c.createBufferSource();
    src.buffer = buf;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1200, t);
    const ng = c.createGain();
    ng.gain.setValueAtTime(vel * 0.17, t);
    ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(c.destination);
    src.start(t);
  }

  function playDnBHat(c, t, vel = 0.55) {
    const len = Math.max(1, Math.floor(c.sampleRate * 0.05));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    const src = c.createBufferSource();
    src.buffer = buf;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7400, t);
    const g = c.createGain();
    g.gain.setValueAtTime(vel * 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05);
    src.connect(hp);
    hp.connect(g);
    g.connect(c.destination);
    src.start(t);
  }

  function playSubBass(c, t, midi, dur, vel = 0.9) {
    const f = midiToFreq(midi);
    const osc = c.createOscillator();
    const lp = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, t);
    lp.frequency.exponentialRampToValueAtTime(110, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel * 0.16, t + 0.015);
    g.gain.setValueAtTime(vel * 0.14, t + Math.max(0.02, dur - 0.04));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function playLead(c, t, midi, isFiddle, vel = 0.85) {
    // Use real MusyngKite SoundFont samples (fiddle / flute) when loaded
    const sfName = isFiddle ? 'fiddle' : 'flute';
    if (playSoundfontNote(c, sfName, midi, t, STEP_SEC * 1.9, vel * (isFiddle ? 0.24 : 0.22), false)) {
      return;
    }
    // Fallback synth while samples finish downloading
    const f = midiToFreq(midi);
    const osc = c.createOscillator();
    const g = c.createGain();
    if (isFiddle) {
      osc.type = 'sawtooth';
      const bp = c.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(2800, t);
      osc.frequency.setValueAtTime(f * 1.005, t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.025);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel * 0.055, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0008, t + STEP_SEC * 1.9);
      osc.connect(bp);
      bp.connect(g);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi + 2), t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.018);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel * 0.062, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + STEP_SEC * 1.9);
      osc.connect(g);
    }
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + STEP_SEC * 2.05);
  }

  function playCelticChop(c, t, chord, isHarp) {
    if (isHarp) {
      const m = chord[0] + 12;
      if (playSoundfontNote(c, 'orchestral_harp', m, t, STEP_SEC * 3.2, 0.16, true)) return;
    } else {
      let playedAll = true;
      chord.forEach((n, idx) => {
        const okAcc = playSoundfontNote(c, 'accordion', n + 12, t + idx * 0.004, STEP_SEC * 1.6, 0.075, true);
        const okGtr = playSoundfontNote(c, 'acoustic_guitar_steel', n, t + idx * 0.006, STEP_SEC * 2.0, 0.07, true);
        if (!okAcc && !okGtr) playedAll = false;
      });
      if (playedAll) return;
    }
    chord.forEach((n, idx) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = isHarp ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(n + (isHarp ? 12 : 0)), t + idx * 0.006);
      const dur = isHarp ? 0.16 : 0.08;
      g.gain.setValueAtTime(isHarp ? 0.018 : 0.012, t + idx * 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, t + idx * 0.006 + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t + idx * 0.006);
      osc.stop(t + idx * 0.006 + dur + 0.01);
    });
  }

  function playPipeDrone(c, t, dur) {
    // Uilleann-style D3 + A3 bagpipe SoundFont drone
    const ok1 = playSoundfontNote(c, 'bagpipe', 50, t, dur, 0.11, false);
    const ok2 = playSoundfontNote(c, 'bagpipe', 57, t, dur, 0.085, false);
    if (ok1 || ok2) return;
    [50, 57].forEach((m, i) => {
      const osc = c.createOscillator();
      const lp = c.createBiquadFilter();
      const g = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(m), t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.024 : 0.018, t + 0.08);
      g.gain.setValueAtTime(i === 0 ? 0.022 : 0.016, t + Math.max(0.1, dur - 0.12));
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  function playSleighBells(c, t, vel = 0.42) {
    const len = Math.max(1, Math.floor(c.sampleRate * 0.085));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    const src = c.createBufferSource();
    src.buffer = buf;
    const hp = c.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(6200, t);
    hp.Q.setValueAtTime(2.6, t);
    const g = c.createGain();
    g.gain.setValueAtTime(vel * 0.14, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.085);
    src.connect(hp);
    hp.connect(g);
    g.connect(c.destination);
    src.start(t);
    // Tiny metallic shimmer ping
    const ping = c.createOscillator();
    const pg = c.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(2960 + Math.random() * 280, t);
    pg.gain.setValueAtTime(vel * 0.025, t);
    pg.gain.exponentialRampToValueAtTime(0.0008, t + 0.06);
    ping.connect(pg);
    pg.connect(c.destination);
    ping.start(t);
    ping.stop(t + 0.07);
  }

  function scheduleStep(c, s, t) {
    const isXmas = musicTheme === 'christmas';
    const bar = Math.floor(s / 16) % TOTAL_BARS; // 0..31
    const pos = s % 16;                          // 0..15 (16th-note in bar)
    const chordIdx = bar % 8;
    const isIntro = bar < 8;
    const isFirstDrop = bar >= 8 && bar < 16;
    const isBPart = bar >= 16 && bar < 24;
    const isFinalDrop = bar >= 24;
    const melA = isXmas ? XMAS_REEL_A : REEL_A;
    const melB = isXmas ? XMAS_REEL_B : REEL_B;
    const chords = isXmas ? XMAS_CHORD_BARS : CHORD_BARS;
    const bassRoots = isXmas ? XMAS_BASS_ROOTS : BASS_ROOTS;

    // 0. Festive Sleigh Bells on every 8th note in Christmas mode!
    if (isXmas && pos % 2 === 0) {
      playSleighBells(c, t, pos % 4 === 0 ? 0.55 : 0.34);
    }

    // 1. Uilleann Pipe Drone (every 2 bars during Intro, B-part, and Final Drop — skipped in pure XMAS mode for sparkle)
    if (!isXmas && pos === 0 && bar % 2 === 0 && (isIntro || isBPart || isFinalDrop)) {
      playPipeDrone(c, t, STEP_SEC * 32);
    }

    // 2. Traditional Irish Reel / Christmas Melody (on 8th notes: pos % 2 === 0)
    if (pos % 2 === 0) {
      const eighthIdx = (bar % 8) * 8 + (pos / 2);
      if (isIntro) {
        const n = melA[eighthIdx];
        if (n > 0) playLead(c, t, n, false, 0.78);
      } else if (isFirstDrop) {
        const n = melA[eighthIdx];
        if (n > 0) playLead(c, t, n, true, 0.92);
      } else if (isBPart) {
        const n = melB[eighthIdx];
        if (n > 0) playLead(c, t, n, false, 0.92);
      } else {
        // Final Drop: both Fiddle (A-part) and Whistle (B-part) soaring together!
        const nA = melA[eighthIdx];
        const nB = melB[eighthIdx];
        if (nA > 0) playLead(c, t, nA, true, 0.92);
        if (nB > 0) playLead(c, t, nB, false, 0.85);
      }
    }

    // 3. Celtic Harp (quarter notes) & Accordion/Steel Guitar offbeat chops
    if (pos % 4 === 0) {
      playCelticChop(c, t, [chords[chordIdx][(pos / 4) % 4]], true);
    }
    if (!isIntro && (pos === 4 || pos === 12)) {
      playCelticChop(c, t, chords[chordIdx], false);
    }

    // 4. Rolling DnB Moog Sub Bass & Bodhrán Taiko accents (bars 9-32)
    if (!isIntro) {
      const root = bassRoots[chordIdx];
      if (pos === 0) {
        playSubBass(c, t, root, STEP_SEC * 7, isFinalDrop ? 0.98 : 0.90);
        playSoundfontNote(c, 'taiko_drum', 38, t, STEP_SEC * 2, 0.16, true);
      }
      if (pos === 6) {
        playSoundfontNote(c, 'taiko_drum', 45, t, STEP_SEC * 1.5, 0.11, true);
      }
      if (pos === 10) {
        playSubBass(c, t, root, STEP_SEC * 5, isFinalDrop ? 0.92 : 0.84);
        playSoundfontNote(c, 'taiko_drum', 38, t, STEP_SEC * 2, 0.14, true);
      }
    }

    // 5. 172 BPM Drum & Bass Breakbeat
    if (isIntro) {
      // Bars 5-6: subtle 8th-note hi-hats
      if (bar >= 4 && bar < 6 && pos % 2 === 0) {
        playDnBHat(c, t, pos % 4 === 0 ? 0.48 : 0.32);
      }
      // Bars 7-8: classic DnB rising snare build-up
      if (bar === 6 && pos % 4 === 0) {
        playDnBSnare(c, t, 0.55 + (pos / 4) * 0.08);
      } else if (bar === 7 && pos % 2 === 0) {
        playDnBSnare(c, t, 0.68 + (pos / 2) * 0.04);
      }
    } else {
      // Main Two-Step / Amen-inspired DnB Breakbeat (bars 9-32)
      // Kick on 16th-steps 0 (beat 1) and 10 (beat 3.5 — classic DnB syncopation)
      if (pos === 0) playDnBKick(c, t, 0.98);
      if (pos === 10) playDnBKick(c, t, 0.90);

      // Main Snare on 16th-steps 4 (beat 2) and 12 (beat 4)
      if (pos === 4) playDnBSnare(c, t, 0.94);
      if (pos === 12) playDnBSnare(c, t, 0.96);

      // Amen ghost snares (steps 7, 9, 15)
      if (pos === 7) playDnBSnare(c, t, 0.36);
      if (pos === 9) playDnBSnare(c, t, 0.32);
      if (pos === 15) playDnBSnare(c, t, 0.42);

      // Driving 8th-note hi-hats
      if (pos % 2 === 0) {
        playDnBHat(c, t, pos % 4 === 0 ? 0.68 : 0.46);
      }

      // Transition Amen snare/kick fills on bars 16, 24, 31, 32
      if ((bar === 15 || bar === 23 || bar === 30 || bar === 31) && (pos === 13 || pos === 14)) {
        playDnBSnare(c, t, pos === 13 ? 0.74 : 0.84);
      }
    }
  }

  function startMusic() {
    stopMusic();
    const c = ensureCtx();
    if (!c) return;
    preloadSoundfonts();
    preloadVoiceClips();
    step = 0;
    nextNoteTime = c.currentTime + 0.05;
    musicTimer = setInterval(() => {
      if (muted || !ctx) return;
      while (nextNoteTime < ctx.currentTime + 0.12) {
        scheduleStep(ctx, step, nextNoteTime);
        nextNoteTime += STEP_SEC;
        step = (step + 1) % (TOTAL_BARS * 16);
      }
    }, 25);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    isMuted: () => muted,
    setMuted(val) {
      muted = !!val;
      try { localStorage.setItem('hsd_music_muted', muted ? '1' : '0'); } catch {}
      return muted;
    },
    isSfxMuted: () => sfxMuted,
    setSfxMuted(val) {
      sfxMuted = !!val;
      try { localStorage.setItem('hsd_sfx_muted', sfxMuted ? '1' : '0'); } catch {}
      return sfxMuted;
    },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem('hsd_music_muted', muted ? '1' : '0'); } catch {}
      return muted;
    },
    startMusic,
    stopMusic,
    setMusicTheme(theme) {
      musicTheme = theme === 'christmas' ? 'christmas' : 'default';
    },
    sfxHitByObstacle(typeId) {
      if (sfxMuted) return;
      if (typeId === 'horse_poop') {
        // Wet squishy splat / squelch!
        tone(125, 38, 0.28, 'sawtooth', 0.22);
        tone(92, 54, 0.16, 'square', 0.14, 0.06);
        noiseBurst(0.24, 0.24, 0, 260);
        tone(220, 420, 0.08, 'sine', 0.10, 0.14); // bubble pop!
      } else if (typeId === 'seagull_fly' || typeId === 'seagull_eating') {
        // Piercing seagull squawk + wing flap!
        tone(1240, 720, 0.18, 'sawtooth', 0.18);
        tone(980, 560, 0.22, 'sawtooth', 0.14, 0.10);
        noiseBurst(0.16, 0.16, 0.04, 1400);
        tone(150, 55, 0.18, 'triangle', 0.16);
      } else if (typeId === 'busker_musician') {
        // Dissonant snapped guitar chord crash!
        [146.8, 155.6, 233.1, 311.1].forEach((f, i) => {
          tone(f * (1 + (Math.random() - 0.5) * 0.08), f * 0.85, 0.34, 'sawtooth', 0.09, i * 0.012);
        });
        noiseBurst(0.15, 0.18);
      } else if (typeId === 'delivery_ebike') {
        // Metal rattle + double handlebar bell ding!
        tone(140, 45, 0.22, 'square', 0.18);
        noiseBurst(0.16, 0.18, 0, 800);
        tone(1820, 1790, 0.14, 'sine', 0.14, 0.02);
        tone(1820, 1790, 0.14, 'sine', 0.14, 0.13);
      } else if (typeId === 'street_sweeper') {
        // Heavy metallic crunch + Dublin sweeper reversing BEEP-BEEP!
        tone(95, 40, 0.28, 'sawtooth', 0.24);
        noiseBurst(0.18, 0.20, 0, 500);
        tone(880, 880, 0.14, 'square', 0.12, 0.02);
        tone(880, 880, 0.14, 'square', 0.12, 0.20);
      } else if (typeId === 'horse_carriage') {
        // Horse whinny + heavy wooden thud
        tone(540, 790, 0.13, 'sawtooth', 0.11);
        tone(790, 390, 0.24, 'sawtooth', 0.10, 0.11);
        tone(110, 38, 0.28, 'triangle', 0.24);
      } else if (typeId === 'santa_claus') {
        // Sleigh bell crash + Ho ho ho!
        const c = ensureCtx();
        if (c) {
          playSleighBells(c, c.currentTime, 0.9);
          playSleighBells(c, c.currentTime + 0.09, 0.7);
        }
        if (!playVoiceClip('santa_hit', 0.95)) {
          tone(160, 48, 0.25, 'sawtooth', 0.2);
        }
      } else if (typeId === 'cafe_girl') {
        tone(150, 52, 0.14, 'triangle', 0.12);
        if (!playVoiceClip('girl_hit_3', 0.95)) {
          playVoiceClip('girl_hit_1', 0.95);
        }
      } else if (typeId === 'nightout_crew' || typeId === 'dublin_shopper' || typeId === 'two_shoppers' || typeId === 'pedestrian_diverse') {
        tone(150, 52, 0.14, 'triangle', 0.12);
        const girls = ['girl_hit_1', 'girl_hit_2', 'girl_hit_4'];
        playVoiceClip(girls[Math.floor(Math.random() * girls.length)], 0.95);
      } else if (typeId === 'gaa_pub_fan') {
        tone(150, 50, 0.16, 'triangle', 0.14);
        playVoiceClip('lad_hit_2', 0.95);
      } else {
        tone(160, 48, 0.20, 'sawtooth', 0.16);
        noiseBurst(0.14, 0.16);
        playVoiceClip('lad_hit_1', 0.92);
      }
    },
    sfxLane: () => tone(280, 380, 0.055, 'sine', 0.07),
    sfxJump: () => tone(210, 560, 0.14, 'triangle', 0.13),
    sfxDuck: () => tone(300, 110, 0.11, 'sawtooth', 0.09),
    sfxPunchSwing: () => {
      tone(190, 75, 0.09, 'square', 0.1);
      noiseBurst(0.06, 0.08);
    },
    sfxPunchHit: () => {
      tone(140, 440, 0.13, 'sawtooth', 0.16);
      noiseBurst(0.11, 0.18);
    },
    sfxSeagull: () => {
      tone(980, 620, 0.12, 'sawtooth', 0.09);
      tone(840, 520, 0.1, 'sawtooth', 0.07, 0.09);
    },
    sfxGuitar: () => {
      tone(293.66, 293.66, 0.18, 'triangle', 0.085); // D
      tone(369.99, 369.99, 0.18, 'triangle', 0.075, 0.04); // F#
      tone(440.0, 440.0, 0.2, 'triangle', 0.075, 0.08); // A
    },
    sfxHorse: () => {
      tone(520, 740, 0.11, 'sawtooth', 0.055);
      tone(740, 420, 0.18, 'sawtooth', 0.05, 0.1);
    },
    sfxBikeBell: () => {
      tone(1820, 1800, 0.14, 'sine', 0.065);
      tone(1820, 1800, 0.14, 'sine', 0.065, 0.12);
    },
    sfxLuasBell: () => {
      // Classic Dublin Luas brass tram bell: DING - DING!
      tone(1180, 1170, 0.32, 'sine', 0.14);
      tone(2360, 2340, 0.22, 'triangle', 0.06);
      tone(1180, 1170, 0.36, 'sine', 0.14, 0.26);
      tone(2360, 2340, 0.24, 'triangle', 0.06, 0.26);
    },
    sfxPickup: () => {
      tone(523, 659, 0.09, 'sine', 0.12);
      tone(659, 1046, 0.12, 'sine', 0.12, 0.07);
    },
    sfxSpiceBag: () => {
      tone(440, 554, 0.1, 'square', 0.1);
      tone(554, 659, 0.1, 'square', 0.1, 0.08);
      tone(659, 880, 0.18, 'square', 0.12, 0.16);
    },
    sfxHit: () => {
      tone(160, 48, 0.25, 'sawtooth', 0.2);
      noiseBurst(0.18, 0.2);
    },
    sfxStart: () => {
      tone(293.66, 440, 0.09, 'triangle', 0.12);
      tone(440, 587.33, 0.16, 'triangle', 0.14, 0.08);
    },
    sfxButton: () => {
      noiseBurst(0.015, 0.085, 0, 1900);
      tone(520, 190, 0.028, 'triangle', 0.085);
    },
    sfxChallengeBeat: () => {
      tone(587.33, 587.33, 0.1, 'triangle', 0.14);
      tone(739.99, 739.99, 0.1, 'triangle', 0.14, 0.07);
      tone(880.0, 880.0, 0.12, 'triangle', 0.15, 0.14);
      tone(1174.66, 1174.66, 0.24, 'triangle', 0.16, 0.22);
    },
    sfxMegaBomb: () => {
      tone(140, 36, 0.36, 'sine', 0.28);
      noiseBurst(0.28, 0.24, 0, 120);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, f * 1.04, 0.16, 'triangle', 0.11, 0.05 + i * 0.045);
      });
    },
    sfxMagnet: () => {
      // Distinct electromagnetic hum + shimmering rising cyan chimes
      tone(260, 520, 0.22, 'sine', 0.14);
      tone(660, 880, 0.10, 'sine', 0.12, 0.04);
      tone(990, 1320, 0.14, 'triangle', 0.10, 0.10);
    },
    sfxMagnetPull: () => {
      tone(720, 1280, 0.07, 'sine', 0.09);
    },
    sfxMagnetEnd: () => {
      tone(620, 260, 0.14, 'sine', 0.08);
    },
    sfxStreak: (count = 2, kind = 'jump') => {
      const step = Math.min(Math.max(0, count - 1), 12);
      if (kind === 'duck') {
        const base = 330 * Math.pow(2, step / 12);
        tone(base, base * 1.35, 0.10, 'sine', 0.13);
        tone(base * 1.5, base * 1.5, 0.08, 'triangle', 0.09, 0.05);
      } else {
        const base = 440 * Math.pow(2, step / 12);
        tone(base, base * 1.25, 0.09, 'triangle', 0.13);
        tone(base * 2, base * 2, 0.08, 'sine', 0.08, 0.05);
      }
    },
    sfxGuinness: (count = 1) => {
      const semitones = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
      const idx = Math.max(0, Math.min(9, count - 1));
      const base = 392 * Math.pow(2, semitones[idx] / 12);
      tone(base, base * 1.25, 0.11, 'sine', 0.14);
      tone(base * 1.5, base * 1.5, 0.09, 'triangle', 0.10, 0.055);
      if (count >= 10) {
        // Ready chord: "SURE I'M GRAND!" charged!
        [783.99, 987.77, 1174.66].forEach((f, i) => {
          tone(f, f * 1.02, 0.24, 'triangle', 0.14, 0.12 + i * 0.05);
        });
      }
    },
    sfxSuperIrish: () => {
      tone(130, 42, 0.34, 'sine', 0.26);
      noiseBurst(0.20, 0.16, 0, 180);
      [587.33, 739.99, 880.0, 987.77, 1174.66].forEach((f, i) => {
        tone(f, f * 1.03, i === 4 ? 0.38 : 0.12, 'triangle', 0.16, 0.04 + i * 0.065);
      });
    },
    sfxLevelClear: () => {
      // Celebratory 5-note rising Irish D-major fanfare: D5 F#5 A5 B5 D6
      [587.33, 739.99, 880.0, 987.77, 1174.66].forEach((f, i) => {
        tone(f, f, i === 4 ? 0.36 : 0.12, 'triangle', 0.15 + (i === 4 ? 0.03 : 0), i * 0.095);
      });
    }
  };
})();
