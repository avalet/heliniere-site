// Night Ops Helmet (NVG-04) — 2.5D Parallax Loader + Live-3D Dublin 4 Tactical Menu
// Styled directly after avalet.github.io/dublinfps, upgraded with Dublin 4 weapon operators & landmarks.
const SLIDES = [
  {
    bg: './assets/menu/bg_barrow_rain.webp',
    caption: 'SECTOR 01 // BARROW STREET & SKYBRIDGE',
    sub: 'GRAND CANAL DOCK • GOOGLE GORDON HOUSE PERIMETER',
    kb: 'nvg-kb-zl',
  },
  {
    bg: './assets/menu/bg_liffey_noir.webp',
    caption: 'SECTOR 02 // SAMUEL BECKETT BRIDGE',
    sub: 'RIVER LIFFEY SOUTH QUAYS • LOCKED PERIMETER ACTIVE',
    kb: 'nvg-kb-pr',
  },
  {
    bg: './assets/menu/bg_aviva_night.webp',
    caption: 'SECTOR 03 // AVIVA STADIUM APPROACH',
    sub: 'LANSDOWNE ROAD • 102 CC0 STREET ASSETS MOUNTED',
    kb: 'nvg-kb-zr',
  },
  {
    bg: './assets/menu/bg_bolands_alley.webp',
    caption: 'SECTOR 04 // BOLANDS MILLS ALLEYWAY',
    sub: 'RINGSEND QUAY • HOSTILE SQUAD PATROLS ACTIVE',
    kb: 'nvg-kb-zl',
  },
];

export const NVG_OPERATORS = [
  { id: 'assault', name: 'BREACHER', weapon: 'm416', role: 'M416 CARBINE • FULL-AUTO 5.56mm', img: './assets/menu/hero_m416.webp' },
  { id: 'sidearm', name: 'INFILTRATOR', weapon: 'm9', role: 'M9 TACTICAL • SEMI-AUTO 9mm', img: './assets/menu/hero_m9.webp' },
  { id: 'recon', name: 'MARKSMAN', weapon: 'mk14', role: 'MK14 EBR • 4X SCOPED 7.62mm', img: './assets/menu/hero_mk14.webp' },
  { id: 'cqb', name: 'CQB RECON', weapon: 'knife', role: 'KARAMBIT • SILENT CLOSE QUARTERS', img: './assets/menu/hero_knife.webp' },
];

class NvgSynth {
  constructor() {
    this.ctx = null;
    this.musicOn = false;
    this.drone = null;
  }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  tick(freq = 640, dur = 0.032, vol = 0.05) {
    this.ensure();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }
  confirm() {
    this.tick(520, 0.05, 0.07);
    setTimeout(() => this.tick(880, 0.09, 0.08), 55);
  }
  toggleMusic() {
    this.ensure();
    this.musicOn = !this.musicOn;
    if (this.musicOn && this.ctx) {
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o1.type = 'sawtooth';
      o1.frequency.value = 55;
      o2.type = 'sine';
      o2.frequency.value = 82.41;
      flt.type = 'lowpass';
      flt.frequency.value = 185;
      g.gain.value = 0.045;
      o1.connect(flt);
      o2.connect(flt);
      flt.connect(g).connect(this.ctx.destination);
      o1.start();
      o2.start();
      this.drone = { o1, o2 };
    } else if (this.drone) {
      try { this.drone.o1.stop(); this.drone.o2.stop(); } catch (_) {}
      this.drone = null;
    }
    return this.musicOn;
  }
}

export function initNightOpsMenu({ timeLabels = [], onDeploy, onTimeChange, onWeaponChange, onSectorChange }) {
  const synth = new NvgSynth();
  const state = {
    focusIdx: 0,
    opIdx: 0,
    sectorIdx: 0,
    timeIdx: 0,
    drawerOpen: false,
    slideIdx: 0,
    sectors: [{ id: 'barrow_skybridge', name: 'Barrow St / Google HQ', dist: '0m • Start', lm: null }],
  };

  const slideImg = document.getElementById('load-slide-img');
  const slideCap = document.getElementById('load-caption');
  const slideSub = document.getElementById('load-sub');
  const slidePips = document.getElementById('load-pips');
  const titleScreen = document.getElementById('title-screen');
  const heroImg = document.getElementById('nvg-hero-img');
  const heroRole = document.getElementById('nvg-hero-role');
  const drawer = document.getElementById('sector-drawer');
  const drawerList = document.getElementById('drawer-list');
  const rows = Array.from(document.querySelectorAll('[data-nvg-row]'));

  function showSlide(idx) {
    state.slideIdx = ((idx % SLIDES.length) + SLIDES.length) % SLIDES.length;
    const s = SLIDES[state.slideIdx];
    if (slideImg) {
      slideImg.className = 'nvg-slide-img';
      void slideImg.offsetWidth;
      slideImg.src = s.bg;
      slideImg.classList.add(s.kb);
    }
    if (slideCap) slideCap.textContent = s.caption;
    if (slideSub) slideSub.textContent = s.sub;
    if (slidePips) {
      slidePips.innerHTML = SLIDES.map(
        (_, i) => `<span class="nvg-pip ${i === state.slideIdx ? 'active' : ''}"></span>`
      ).join('');
    }
  }
  showSlide(0);
  const slideTimer = setInterval(() => {
    const ls = document.getElementById('loading-screen');
    if (ls && ls.classList.contains('hidden')) {
      clearInterval(slideTimer);
      return;
    }
    showSlide(state.slideIdx + 1);
  }, 2400);

  function renderDrawer() {
    if (!drawerList) return;
    drawerList.innerHTML = state.sectors
      .map(
        (s, i) => `<button type="button" class="nvg-drawer-item ${i === state.sectorIdx ? 'selected' : ''}" data-sec="${i}">
          <span>${s.name}</span><span class="nvg-di-dist">${s.dist}</span>
        </button>`
      )
      .join('');
  }

  function updateUI() {
    const op = NVG_OPERATORS[state.opIdx];
    const sec = state.sectors[state.sectorIdx] || state.sectors[0];
    if (heroImg && heroImg.dataset.op !== op.id) {
      heroImg.dataset.op = op.id;
      heroImg.classList.remove('nvg-hero-enter');
      void heroImg.offsetWidth;
      heroImg.src = op.img;
      heroImg.classList.add('nvg-hero-enter');
    }
    if (heroRole) heroRole.textContent = op.role;
    const tLabel = (timeLabels[state.timeIdx % Math.max(1, timeLabels.length)] || 'WINTER MORNING').toUpperCase();
    const vals = {
      class: op.name,
      sector: sec.name,
      time: tLabel,
      audio: synth.musicOn ? 'SYNTH ON [M]' : 'SYNTH OFF [M]',
    };
    Object.entries(vals).forEach(([k, v]) => {
      const el = document.querySelector(`[data-nvg-val="${k}"]`);
      if (el) el.textContent = v;
    });
    rows.forEach((r, i) => r.classList.toggle('active', i === state.focusIdx));
    if (drawerList) {
      drawerList.querySelectorAll('.nvg-drawer-item').forEach((el, i) => {
        el.classList.toggle('selected', i === state.sectorIdx);
      });
    }
  }

  function setDrawer(open) {
    state.drawerOpen = open;
    if (drawer) drawer.classList.toggle('open', open);
    synth.tick(open ? 820 : 480);
  }

  function cycleRow(row, dir) {
    const key = row.dataset.key;
    synth.tick(dir > 0 ? 740 : 560);
    if (key === 'class') {
      state.opIdx = (state.opIdx + dir + NVG_OPERATORS.length) % NVG_OPERATORS.length;
      if (onWeaponChange) onWeaponChange(NVG_OPERATORS[state.opIdx].weapon);
    } else if (key === 'sector') {
      state.sectorIdx = (state.sectorIdx + dir + state.sectors.length) % state.sectors.length;
      const sec = state.sectors[state.sectorIdx];
      if (onSectorChange && sec && sec.lm) onSectorChange(sec.lm);
    } else if (key === 'time') {
      state.timeIdx = (state.timeIdx + dir + Math.max(1, timeLabels.length)) % Math.max(1, timeLabels.length);
      if (onTimeChange) onTimeChange(state.timeIdx);
    } else if (key === 'audio') {
      synth.toggleMusic();
    }
    updateUI();
  }

  function activateRow(row) {
    const key = row.dataset.key;
    if (key === 'deploy') {
      synth.confirm();
      setDrawer(false);
      const op = NVG_OPERATORS[state.opIdx];
      const sec = state.sectors[state.sectorIdx] || state.sectors[0];
      if (onDeploy) onDeploy({ weaponId: op.weapon, lm: sec.lm });
    } else if (key === 'audio') {
      synth.toggleMusic();
      synth.tick(680);
      updateUI();
    } else {
      cycleRow(row, 1);
    }
  }

  rows.forEach((row, idx) => {
    row.addEventListener('mouseenter', () => {
      if (state.focusIdx !== idx) {
        state.focusIdx = idx;
        synth.tick(520, 0.02, 0.03);
        updateUI();
      }
    });
    row.addEventListener('click', (e) => {
      state.focusIdx = idx;
      if (e.target.closest('[data-prev]')) return cycleRow(row, -1);
      if (e.target.closest('[data-next]')) return cycleRow(row, 1);
      if (e.target.closest('[data-list]')) return setDrawer(!state.drawerOpen);
      activateRow(row);
    });
  });

  if (drawerList) {
    drawerList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sec]');
      if (!btn) return;
      state.sectorIdx = Number(btn.dataset.sec);
      synth.confirm();
      const sec = state.sectors[state.sectorIdx];
      if (onSectorChange && sec && sec.lm) onSectorChange(sec.lm);
      updateUI();
      setDrawer(false);
    });
  }
  document.getElementById('btn-close-drawer')?.addEventListener('click', () => setDrawer(false));

  window.addEventListener('keydown', (e) => {
    if (!titleScreen || titleScreen.classList.contains('hidden')) return;
    if (e.key === 'Escape' && state.drawerOpen) return setDrawer(false);
    if (e.key.toLowerCase() === 'l') return setDrawer(!state.drawerOpen);
    if (e.key.toLowerCase() === 'm') {
      synth.toggleMusic();
      updateUI();
      return;
    }
    if (state.drawerOpen) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      state.focusIdx = (state.focusIdx + 1) % rows.length;
      synth.tick(560, 0.02, 0.035);
      updateUI();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      state.focusIdx = (state.focusIdx - 1 + rows.length) % rows.length;
      synth.tick(520, 0.02, 0.035);
      updateUI();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activateRow(rows[state.focusIdx]);
    }
  });

  updateUI();

  return {
    setLandmarks(landmarks, originPos) {
      const list = [];
      for (const lm of (landmarks || [])) {
        const dx = lm.pos[0] - (originPos ? originPos[0] : -23.5);
        const dz = lm.pos[2] - (originPos ? originPos[2] : 56);
        const d = Math.round(Math.hypot(dx, dz));
        const short = lm.title.split('(')[0].trim();
        list.push({ id: lm.id, name: short, dist: d < 25 ? '0m • Start' : `${d}m`, lm });
      }
      if (list.length) {
        const bi = Math.max(0, list.findIndex((x) => x.id === 'barrow_skybridge'));
        state.sectors = list;
        state.sectorIdx = bi;
      }
      renderDrawer();
      updateUI();
    },
    syncTimeIdx(idx) {
      state.timeIdx = idx;
      updateUI();
    },
    setDrawer,
    getSelection() {
      const op = NVG_OPERATORS[state.opIdx];
      const sec = state.sectors[state.sectorIdx] || state.sectors[0];
      return { weaponId: op.weapon, lm: sec.lm };
    },
  };
}
