import * as THREE from 'three';
import {
  GAME_META,
  MAP_CONFIG,
  HERO_CLASSES,
  ROLE_ORDER,
  WHEEL_E_SPELLS,
  WHEEL_G_ACTIONS,
  MODE_TEAM_SIZE,
  AI_DIFFICULTIES,
  getUpgradeCost,
} from './config.js?v=22';
import { AudioEngine } from './audio.js?v=15';
import { createWorld } from './world.js?v=26';
import { createHeroMesh, animateHeroMesh, createGolemMesh, VfxManager } from './entities.js?v=18';
import { ControlsManager } from './controls.js?v=7';
import { getActiveLanes, spawnMinionWave, updateMinions, updateAiHero, updateJungleGolems } from './ai.js?v=25';
import { BalanceStatsTracker } from './stats.js?v=21';

const AI_NAMES = {
  blue: ['Aurelia', 'Soren', 'Lyra', 'Kael'],
  red: ['Vexia', 'Darius', 'Nyx', 'Malakor', 'Riven'],
};

class VaelorGame {
  constructor(customMap = null) {
    this.canvas = document.getElementById('game-canvas');
    this.customMap = customMap;
    this.audio = new AudioEngine();
    this.stats = new BalanceStatsTracker();
    this.selectedHero = 'sword';
    this.cloudsAnnounced = false;
    this.mode = '3v3';
    this.aiDifficulty = (() => {
      try {
        const saved = localStorage.getItem('vaelor_ai_diff');
        return AI_DIFFICULTIES[saved] ? saved : 'easy';
      } catch {
        return 'easy';
      }
    })();
    this.quality = 'medium';
    this.aimAssist = true;
    this.focusLock = false;
    this.showMinimap = true;
    this.playerTrail = [];
    this._trailTimer = 0;
    this._projGeo = new THREE.SphereGeometry(1, 6, 6);
    this._tracerGeo = new THREE.CylinderGeometry(0.032, 0.052, 1.0, 5);
    this._arrowShaftGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.38, 5);
    this._arrowHeadGeo = new THREE.ConeGeometry(0.115, 0.36, 5);
    this._arrowHeadGeo.translate(0, 0.78, 0);
    this._arrowFletchGeo = new THREE.PlaneGeometry(0.24, 0.34);
    this._arrowFletchGeo.translate(0, -0.56, 0);
    this._arrowTipMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    this._arrowTipGoldMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    this._arrowFletchMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide });
    this._projMats = new Map();
    this._velVec = new THREE.Vector3();
    this._upVec = new THREE.Vector3(0, 1, 0);
    this._floatVec = new THREE.Vector3();
    this._aimStart = new THREE.Vector3();
    this._aimEnd = new THREE.Vector3();
    this._aimRaycaster = new THREE.Raycaster();
    this._aimNdc = new THREE.Vector2(0, 0.12); // exact NDC of fixed crosshair at left:50%, top:44%
    this._hudCache = {};
    this._mmTimer = 0;

    this.state = 'title'; // 'title' | 'playing' | 'paused' | 'gameover'
    this.time = 0;
    this.matchTime = 0;
    this.waveTimer = 24.0;
    this.nextId = 1;
    this.kills = { blue: 0, red: 0 };
    this.firstBloodDone = false;
    this.playerTrail = [];
    this._trailTimer = 0;

    this.camYaw = Math.PI * 0.25; // face diagonally across Mid lane from Blue Base toward Red Base!
    this.camPitch = 0.24;
    this.currentFov = 60;
    this.recoilPitch = 0;
    this.fireKickTimer = 0;
    this.hitFlash = 0;
    this.damageFlash = 0;
    this.announcerTimer = 0;

    this.heroes = [];
    this.minions = [];
    this.golems = [];
    this.projectiles = [];
    this.floatingTexts = [];
    this.player = null;
    this.currentAimTarget = null;
    this.previewWheel = null;

    this._initRenderer();
    this._initScene();
    this._initDomRefs();
    this._initControls();
    this._bindUi();
    this._setupMatch(); // live 3D arena background behind title card
    this._startLoop();
    this._exposeDebug();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: this.quality === 'high', powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this._getPixelRatioForQuality(this.quality));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = this.quality === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    const camFar = this.customMap ? 1200 : MAP_CONFIG.cameraFar;
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.25, camFar);

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => {
      handleResize();
      setTimeout(handleResize, 120);
      setTimeout(handleResize, 320);
    });
  }

  _getPixelRatioForQuality(q) {
    const dpr = window.devicePixelRatio || 1;
    if (q === 'low') return Math.min(dpr, 1.0);
    if (q === 'high') return Math.min(dpr, 1.5);
    return Math.min(dpr, 1.25);
  }

  _initScene() {
    this.scene = new THREE.Scene();

    if (!this.customMap) {
      this.scene.background = new THREE.Color(0x8bc8f4);
      this.scene.fog = new THREE.Fog(0x8bc8f4, MAP_CONFIG.fogNear, MAP_CONFIG.fogFar);

      const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x2d5a3b, 0.95);
      this.scene.add(hemi);

      const sun = new THREE.DirectionalLight(0xfff4d6, 1.45);
      sun.position.set(110, 165, 70);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -220;
      sun.shadow.camera.right = 220;
      sun.shadow.camera.top = 220;
      sun.shadow.camera.bottom = -220;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 480;
      sun.shadow.bias = -0.0005;
      this.scene.add(sun);
      this.sunLight = sun;

      const rim = new THREE.DirectionalLight(0x7dd3fc, 0.38);
      rim.position.set(-50, 35, -60);
      this.scene.add(rim);
    }

    this.world = createWorld(this.scene, this.renderer, this.quality, this.customMap);
    if (this.customMap && this.world.sunLight) {
      this.sunLight = this.world.sunLight;
    }
    this.vfx = new VfxManager(this.scene, (x, z) => this.world.getGroundY(x, z));

    // Semi-transparent 3D aiming arrow for Swift Archer (points forward or locks onto auto-targeted enemy)
    this.archerAimGuide = this._createArcherAimGuide();
    this.scene.add(this.archerAimGuide.group);
  }

  _createArcherAimGuide() {
    const group = new THREE.Group();
    group.visible = false;
    group.renderOrder = 10;

    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.48,
      depthTest: false,
      depthWrite: false,
    });
    const headMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
      depthTest: false,
      depthWrite: false,
    });
    const fletchMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });

    const shaftGeo = new THREE.CylinderGeometry(0.065, 0.08, 1.15, 6);
    shaftGeo.rotateX(Math.PI / 2);
    shaftGeo.translate(0, 0, -1.08);
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    group.add(shaft);

    // Compact sleek 3D arrowhead pointing forward along +Z (tip at z = 0, no tether line to Archer!)
    const headGeo = new THREE.ConeGeometry(0.32, 0.88, 5);
    headGeo.rotateX(Math.PI / 2);
    headGeo.translate(0, 0, -0.44);
    const head = new THREE.Mesh(headGeo, headMat);
    group.add(head);

    // Crossed semi-transparent fletching feathers at arrow tail
    const fletchGeo = new THREE.PlaneGeometry(0.46, 0.62);
    fletchGeo.rotateX(Math.PI / 2);
    const fletch1 = new THREE.Mesh(fletchGeo, fletchMat);
    fletch1.position.z = -1.52;
    group.add(fletch1);
    const fletch2 = new THREE.Mesh(fletchGeo, fletchMat);
    fletch2.rotation.z = Math.PI / 2;
    fletch2.position.z = -1.52;
    group.add(fletch2);

    // Target lock impact ring right at the arrow tip when auto-targeted
    const tipRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.64, 20), ringMat);
    tipRing.position.z = 0.08;
    tipRing.visible = false;
    group.add(tipRing);

    // Render floating 3D arrow cleanly in front of characters & enemies
    group.traverse((c) => {
      if (c.isMesh) c.renderOrder = 25;
    });

    return { group, shaft, head, tipRing, shaftMat, headMat, fletchMat, ringMat };
  }

  _initDomRefs() {
    this.dom = {
      title: document.getElementById('game-title'),
      startScreen: document.getElementById('start-screen'),
      hud: document.getElementById('hud'),
      menuModal: document.getElementById('menu-modal'),
      extrasModal: document.getElementById('extras-modal'),
      gameoverModal: document.getElementById('gameover-modal'),
      scoreBlue: document.getElementById('score-blue'),
      scoreRed: document.getElementById('score-red'),
      timer: document.getElementById('match-timer'),
      level: document.getElementById('hud-level'),
      gold: document.getElementById('hud-gold'),
      kda: document.getElementById('hud-kda'),
      btnBDot: document.getElementById('btn-b-dot'),
      hpFill: document.getElementById('hud-hp-fill'),
      hpText: document.getElementById('hud-hp-text'),
      mpFill: document.getElementById('hud-mp-fill'),
      mpText: document.getElementById('hud-mp-text'),
      xpFill: document.getElementById('hud-xp-fill'),
      targetBar: document.getElementById('target-bar'),
      targetName: document.getElementById('target-name'),
      targetHpFill: document.getElementById('target-hp-fill'),
      crosshair: document.getElementById('crosshair'),
      bowChargeWrap: document.getElementById('bow-charge-wrap'),
      bowChargeFill: document.getElementById('bow-charge-fill'),
      announcer: document.getElementById('announcer'),
      towerWarn: document.getElementById('tower-warn'),
      respawnOverlay: document.getElementById('respawn-overlay'),
      respawnSec: document.getElementById('respawn-sec'),
      recallBanner: document.getElementById('recall-banner'),
      recallFill: document.getElementById('recall-fill'),
      damageVignette: document.getElementById('damage-vignette'),
      floatLayer: document.getElementById('float-layer'),
      minimapWrap: document.getElementById('minimap-wrap'),
      minimap: document.getElementById('minimap'),
      shopGold: document.getElementById('shop-gold'),
      shopList: document.getElementById('shop-list'),
      scoreWrap: document.getElementById('scoreboard-table-wrap'),
      balanceNote: document.getElementById('balance-note'),
      balanceLiveWrap: document.getElementById('balance-live-wrap'),
      balanceRoleWrap: document.getElementById('balance-role-wrap'),
      scopeOverlay: document.getElementById('scope-overlay'),
      boussoleNeedle: document.getElementById('boussole-needle'),
      compassBearing: document.getElementById('compass-bearing'),
      compassDist: document.getElementById('compass-dist'),
      compassPipEnemy: document.getElementById('compass-pip-enemy'),
      compassPipMid: document.getElementById('compass-pip-mid'),
      btnFIcon: document.getElementById('btn-f-icon'),
      btnFName: document.getElementById('btn-f-name'),
      btnFCdFill: document.getElementById('btn-f-cd-fill'),
      btnFCdText: document.getElementById('btn-f-cd-text'),
      btnF: document.getElementById('btn-f'),
      skillCdStrip: document.getElementById('skill-cd-strip'),
      goKicker: document.getElementById('go-kicker'),
      goTitle: document.getElementById('go-title'),
      goStats: document.getElementById('go-stats'),
      goBalanceWrap: document.getElementById('go-balance-wrap'),
      btnSound: document.getElementById('btn-toggle-sound'),
    };
    this.mmCtx = this.dom.minimap.getContext('2d');
    this.dom.title.textContent = GAME_META.title;
  }

  _initControls() {
    this.controls = new ControlsManager({
      canvas: this.canvas,
      onFirstGesture: () => this.audio.unlock(),
      onCameraDelta: (dyaw, dpitch) => {
        // Right drag looks right (decreases yaw), down drag looks down (increases pitch up to steep downhill aim)
        this.camYaw -= dyaw;
        this.camPitch = Math.max(-0.35, Math.min(1.15, this.camPitch + dpitch));
      },
      onFirePulse: () => {
        if (this.player && this.player.alive && this.state === 'playing') {
          if (this.player.classId === 'ranger' || this.player.classId === 'sword') {
            this.controls.autoFireTimer = Math.max(this.controls.autoFireTimer, 0.08);
            return; // hold-to-charge, release-to-fire (instant attack on quick tap)
          }
          this.tryBasicAttack(this.player, this.currentAimTarget);
        }
      },
      onWheelExecute: (wheelId, slot) => this._executeWheelAction(wheelId, slot),
      onWheelCenter: (wheelId) => {
        if (!this.player || !this.player.alive || this.state !== 'playing') return;
        if (wheelId === 'F') this.castCenterSkill(this.player);
      },
      onWheelQuickTap: (wheelId) => {
        if (wheelId === 'F') this.castCenterSkill(this.player);
      },
      onWheelPreview: (wheelId, slot) => {
        this.previewWheel = wheelId && slot ? { wheelId, slot } : null;
        if (!this.previewWheel) this.vfx.hideAimPreview();
      },
      getWheelItems: (wheelId) => this._getWheelItems(wheelId),
      onMenuToggle: () => {
        if (this.state === 'playing') this.openModal('menu');
        else if (this.state === 'paused') this.closeModals();
      },
      onExtrasToggle: () => {
        if (this.state === 'playing') this.openModal('extras');
        else if (this.state === 'paused') this.closeModals();
      },
      onKeyAction: (wheelId, slot) => this._executeWheelAction(wheelId, slot),
    });
  }

  _bindUi() {
    const syncHeroCards = () => {
      document.querySelectorAll('[data-hero]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.hero === this.selectedHero);
      });
    };
    const syncModePills = () => {
      document.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mode === this.mode);
      });
    };
    const syncDiffPills = () => {
      document.querySelectorAll('[data-diff]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.diff === this.aiDifficulty);
      });
    };
    syncDiffPills();

    document.querySelectorAll('#hero-selector [data-hero]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.selectedHero = btn.dataset.hero;
        syncHeroCards();
      });
    });
    document.querySelectorAll('#mode-selector [data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.mode = btn.dataset.mode;
        syncModePills();
      });
    });
    document.querySelectorAll('#difficulty-selector [data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.aiDifficulty = btn.dataset.diff;
        try { localStorage.setItem('vaelor_ai_diff', this.aiDifficulty); } catch {}
        syncDiffPills();
      });
    });

    document.getElementById('btn-rotate-lock')?.addEventListener('click', () => {
      this.audio.unlock();
      this._tryLockLandscape(true);
    });
    document.getElementById('btn-allow-portrait')?.addEventListener('click', () => {
      document.body.classList.add('allow-portrait');
    });

    document.getElementById('btn-play').addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this._tryLockLandscape(true);
      this.startMatch();
    });

    document.getElementById('btn-a').addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.playUiClick();
      this.openModal('menu');
    });
    document.getElementById('btn-b').addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.playUiClick();
      this.openModal('extras');
    });

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playUiClick();
        this.closeModals();
      });
    });
    document.getElementById('btn-resume').addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeModals();
    });
    document.getElementById('btn-restart').addEventListener('click', () => {
      this.audio.playUiClick();
      this.startMatch();
    });
    document.getElementById('btn-play-again').addEventListener('click', () => {
      this.audio.playUiClick();
      this.startMatch();
    });

    document.querySelectorAll('#menu-hero-selector [data-hero]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedHero = btn.dataset.hero;
        syncHeroCards();
        this.startMatch();
      });
    });
    document.querySelectorAll('#menu-mode-selector [data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mode = btn.dataset.mode;
        syncModePills();
        this.startMatch();
      });
    });
    document.querySelectorAll('#menu-difficulty-selector [data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.aiDifficulty = btn.dataset.diff;
        try { localStorage.setItem('vaelor_ai_diff', this.aiDifficulty); } catch {}
        syncDiffPills();
        this.startMatch();
      });
    });

    this.dom.btnSound.addEventListener('click', () => {
      this.audio.setMuted(!this.audio.muted);
      this.dom.btnSound.textContent = `Sound: ${this.audio.muted ? 'OFF' : 'ON'}`;
    });

    // Extras Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playUiClick();
        const tab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('tab-shop').classList.toggle('hidden', tab !== 'shop');
        document.getElementById('tab-scores').classList.toggle('hidden', tab !== 'scores');
        document.getElementById('tab-balance').classList.toggle('hidden', tab !== 'balance');
        document.getElementById('tab-settings').classList.toggle('hidden', tab !== 'settings');
        if (tab === 'shop') this._renderShop();
        if (tab === 'scores') this._renderScoreboard();
        if (tab === 'balance') this._renderBalanceTab();
      });
    });

    // Balance export / snapshot buttons
    document.getElementById('btn-bal-snapshot').addEventListener('click', () => {
      this.audio.playUiClick();
      this.stats.recordMatch(this, null, true);
      this._renderBalanceTab();
      this.showAnnouncer('BALANCE SNAPSHOT SAVED');
    });
    document.getElementById('btn-bal-copy').addEventListener('click', () => {
      this.audio.playUiClick();
      const json = this.stats.exportJson(this);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(json).catch(() => {});
      }
      this.dom.balanceNote.textContent = `Copied JSON (${json.length} chars) · Matches: ${this.stats.getMatchCount()}`;
    });
    document.getElementById('btn-bal-csv').addEventListener('click', () => {
      this.audio.playUiClick();
      const csv = this.stats.exportCsv(this);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vaelor-balance-stats-${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
    document.getElementById('btn-bal-reset').addEventListener('click', () => {
      this.audio.playUiClick();
      this.stats.resetSaved();
      this._renderBalanceTab();
    });

    // Fine-tunable camera settings (persisted in localStorage + −/+ micro-nudge buttons)
    const optCamMode = document.getElementById('opt-cam-mode');
    const sliderBindings = [
      { id: 'opt-sens', valId: 'opt-sens-val', key: 'vaelor_cam_sens', def: 1.0, apply: (v) => this.controls.setSensitivity(v) },
      { id: 'opt-pan-min', valId: 'opt-pan-min-val', key: 'vaelor_cam_min', def: 0.42, apply: (v) => this.controls.setPanMin(v) },
      { id: 'opt-pan-boost', valId: 'opt-pan-boost-val', key: 'vaelor_cam_boost', def: 1.0, apply: (v) => this.controls.setPanBoost(v) },
      { id: 'opt-pitch-scale', valId: 'opt-pitch-scale-val', key: 'vaelor_cam_pitch', def: 0.76, apply: (v) => this.controls.setPitchScale(v) },
    ];
    const sliderSyncFns = [];

    sliderBindings.forEach((b) => {
      const el = document.getElementById(b.id);
      const valEl = document.getElementById(b.valId);
      if (!el || !valEl) return;
      try {
        const saved = localStorage.getItem(b.key);
        if (saved !== null) el.value = saved;
      } catch {}
      const sync = (persist = false) => {
        const min = Number(el.min);
        const max = Number(el.max);
        const v = Math.max(min, Math.min(max, Number(el.value) || b.def));
        el.value = v.toFixed(2);
        valEl.textContent = `${v.toFixed(2)}×`;
        b.apply(v);
        if (persist) {
          try { localStorage.setItem(b.key, v.toFixed(2)); } catch {}
        }
      };
      sync(false);
      el.addEventListener('input', () => sync(true));
      sliderSyncFns.push({ el, def: b.def, sync });
    });

    document.querySelectorAll('[data-nudge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.nudge;
        const delta = Number(btn.dataset.delta) || 0;
        const el = document.getElementById(targetId);
        if (!el) return;
        const min = Number(el.min);
        const max = Number(el.max);
        const next = Math.max(min, Math.min(max, (Number(el.value) || 0) + delta));
        el.value = next.toFixed(2);
        el.dispatchEvent(new Event('input'));
      });
    });

    try {
      const savedMode = localStorage.getItem('vaelor_cam_mode');
      if (savedMode && optCamMode) optCamMode.value = savedMode;
    } catch {}
    if (optCamMode) {
      this.controls.setPanMode(optCamMode.value);
      optCamMode.addEventListener('change', () => {
        this.controls.setPanMode(optCamMode.value);
        try { localStorage.setItem('vaelor_cam_mode', optCamMode.value); } catch {}
      });
    }

    document.getElementById('btn-cam-reset')?.addEventListener('click', () => {
      if (optCamMode) {
        optCamMode.value = 'hybrid';
        this.controls.setPanMode('hybrid');
        try { localStorage.setItem('vaelor_cam_mode', 'hybrid'); } catch {}
      }
      sliderSyncFns.forEach(({ el, def, sync }) => {
        el.value = def.toFixed(2);
        sync(true);
      });
      this.audio.playUiClick();
    });
    document.getElementById('opt-aim').addEventListener('change', (e) => {
      this.aimAssist = e.target.checked;
    });
    document.getElementById('opt-labels').addEventListener('change', (e) => {
      document.body.classList.toggle('show-labels', e.target.checked);
    });
    document.getElementById('opt-minimap').addEventListener('change', (e) => {
      this.showMinimap = e.target.checked;
      this.dom.minimapWrap.classList.toggle('hidden', !this.showMinimap);
    });
    this.dom.minimapWrap.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.playUiClick();
      this.dom.minimapWrap.classList.toggle('expanded');
    });
    document.getElementById('opt-quality').addEventListener('change', (e) => {
      this.quality = e.target.value;
      const high = this.quality === 'high';
      this.renderer.shadowMap.enabled = high;
      if (this.sunLight) this.sunLight.castShadow = high;
      if (this.world?.setQuality) this.world.setQuality(this.quality);
      this.renderer.setPixelRatio(this._getPixelRatioForQuality(this.quality));
    });
  }

  _tryLockLandscape(requestFs = false) {
    const isTouch = window.matchMedia?.('(pointer: coarse)')?.matches || 'ontouchstart' in window;
    if (!isTouch) return;
    const doLock = () => {
      try {
        if (window.screen?.orientation?.lock) {
          window.screen.orientation.lock('landscape').catch(() => {});
        }
      } catch {
        // Unsupported on iOS Safari; rotate overlay guides the user
      }
    };
    if (requestFs && !document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(doLock).catch(doLock);
    } else {
      doLock();
    }
  }

  startMatch() {
    this.dom.startScreen.classList.add('hidden');
    this.dom.menuModal.classList.add('hidden');
    this.dom.extrasModal.classList.add('hidden');
    this.dom.gameoverModal.classList.add('hidden');
    this.dom.hud.classList.remove('hidden');
    this._setupMatch();
    this.state = 'playing';
    this.controls.setEnabled(true);
    this.showAnnouncer('BATTLE BEGINS!');
  }

  openModal(which) {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.controls.setEnabled(false);
    document.querySelectorAll('[data-hero]').forEach((b) => b.classList.toggle('active', b.dataset.hero === this.selectedHero));
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === this.mode));
    document.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('active', b.dataset.diff === this.aiDifficulty));
    if (which === 'menu') {
      this.dom.menuModal.classList.remove('hidden');
    } else {
      this.dom.extrasModal.classList.remove('hidden');
      this._renderShop();
      this._renderScoreboard();
      this._renderBalanceTab();
    }
  }

  closeModals() {
    this.dom.menuModal.classList.add('hidden');
    this.dom.extrasModal.classList.add('hidden');
    if (this.state === 'paused') {
      this.state = 'playing';
      this.controls.setEnabled(true);
    }
  }

  _clearEntities() {
    this.heroes.forEach((h) => this.scene.remove(h.visual.root));
    this.minions.forEach((m) => this.scene.remove(m.visual.root));
    this.golems.forEach((g) => this.scene.remove(g.visual.root));
    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.floatingTexts.forEach((f) => f.el.remove());
    this.heroes = [];
    this.minions = [];
    this.golems = [];
    this.projectiles = [];
    this.floatingTexts = [];
    this.vfx.clear();
    if (this.archerAimGuide) this.archerAimGuide.group.visible = false;
  }

  _createHero(opts) {
    const cls = HERO_CLASSES[opts.classId];
    // Apply AI skill level equally to BOTH teams' AI champions — identical stats to the player (strategy/tactics only!)
    const aiDiff = !opts.isPlayer
      ? (AI_DIFFICULTIES[this.aiDifficulty] || AI_DIFFICULTIES.easy)
      : null;
    const visual = createHeroMesh(opts.team, opts.classId, opts.isPlayer);
    const spawnY = this.world.getGroundY(opts.x, opts.z);
    visual.root.position.set(opts.x, spawnY, opts.z);
    this.scene.add(visual.root);

    const hero = {
      id: `h-${this.nextId++}`,
      kind: 'hero',
      name: opts.name,
      team: opts.team,
      classId: opts.classId,
      cls,
      aiDiff,
      isPlayer: Boolean(opts.isPlayer),
      lane: opts.lane || 'mid',
      wpIndex: 1,
      x: opts.x,
      y: spawnY,
      z: opts.z,
      yaw: opts.team === 'blue' ? -Math.PI * 0.25 : Math.PI * 0.75,
      radius: 0.9,
      bodyHeight: 2.3,
      level: 1,
      xp: 0,
      xpNext: 120,
      gold: 160,
      totalGold: 160,
      hp: cls.maxHp,
      maxHp: cls.maxHp,
      mana: cls.maxMana,
      maxMana: cls.maxMana,
      attackDamage: cls.attackDamage,
      attackRange: cls.attackRange,
      attackInterval: cls.attackInterval,
      walkSpeed: cls.walkSpeed,
      runSpeed: cls.runSpeed,
      cdr: 0,
      hpRegen: 6,
      manaRegen: 14,
      shield: 0,
      shieldTimer: 0,
      hasteTimer: 0,
      homeguardTimer: 4.0,
      overdriveTimer: 0,
      centerCooldown: 0,
      scopeTimer: 0,
      fireballTimer: 0,
      fireballTick: 0,
      chargeState: null,
      cloudCooldown: 0,
      cloudRide: null,
      comboStep: 0,
      slowTimer: 0,
      buffTimer: 0,
      recallTimer: 0,
      attackCooldown: 0,
      attackAnim: 0,
      handCannonAnim: 0,
      bowTwang: 0,
      bowCharging: false,
      bowCharge: 0,
      bowFullNotified: false,
      swordCharging: false,
      swordCharge: 0,
      swordFullNotified: false,
      spinAnimTimer: 0,
      magicCharging: false,
      magicCharge: 0,
      magicFullNotified: false,
      magicWaveTimer: 0,
      skillCooldowns: { up: 0, right: 0, down: 0, left: 0 },
      spellCooldowns: { up: 0, right: 0, down: 0, left: 0 },
      upgrades: { blade: 0, boots: 0, armor: 0 },
      alive: true,
      respawnTimer: 0,
      inBrush: false,
      isMoving: false,
      moveDirX: 0,
      moveDirZ: 0,
      moveRelDot: 1,
      aimYaw: opts.team === 'blue' ? -Math.PI * 0.25 : Math.PI * 0.75,
      fireAimTimer: 0,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeTimer: 1.8 + Math.random(),
      animSpeed: 0,
      animMode: 'idle',
      stridePhase: 0,
      seed: Math.random() * 6,
      kills: 0,
      deaths: 0,
      assists: 0,
      minionKills: 0,
      towersDestroyed: 0,
      visual,
    };
    this.stats.initHeroStats(hero);
    this._refreshHeroBar(hero);
    return hero;
  }

  _setupMatch() {
    this._clearEntities();
    this.world.resetStructures();
    this.matchTime = 0;
    this.cloudsAnnounced = false;
    this.waveTimer = 28.0;
    this.kills = { blue: 0, red: 0 };
    this.firstBloodDone = false;
    this.playerTrail = [];
    this._trailTimer = 0;
    this.currentAimTarget = null;
    this.focusLock = false;
    this.camYaw = -Math.PI * 0.25; // look toward (+x, -z) across Dawn Citadel out toward Mid lane
    this.camPitch = 0.22;

    const teamSize = MODE_TEAM_SIZE[this.mode] || 3;
    const laneAssign = ['mid', 'top', 'bot', 'mid', 'bot'];

    // Diverse medieval team rosters (4 champions: Sword Knight, Repeating Crossbowman, Magician, Swift Archer)
    const blueRoles = [];
    blueRoles.push(this.selectedHero);
    const others = ROLE_ORDER.filter((r) => r !== this.selectedHero);
    while (blueRoles.length < teamSize) {
      blueRoles.push(others[(blueRoles.length - 1) % others.length]);
    }
    let redRoles;
    if (teamSize === 1) {
      const counter = this.selectedHero === 'sword' ? 'auto' : this.selectedHero === 'auto' ? 'sword' : this.selectedHero === 'sniper' ? 'sword' : 'sniper';
      redRoles = [counter];
    } else if (teamSize === 3) {
      redRoles = ['sword', 'auto', 'sniper'];
    } else {
      redRoles = ['sword', 'auto', 'sniper', 'ranger', 'sword'];
    }

    // Player hero spawns inside Blue Citadel courtyard facing the Mid gate
    this.player = this._createHero({
      name: `You (${HERO_CLASSES[this.selectedHero].short})`,
      team: 'blue',
      classId: this.selectedHero,
      isPlayer: true,
      lane: 'mid',
      x: MAP_CONFIG.blueSpawn.x,
      z: MAP_CONFIG.blueSpawn.z,
    });
    this.heroes.push(this.player);

    for (let i = 1; i < teamSize; i++) {
      const side = i % 2 === 1 ? -1 : 1;
      const spread = 6.5 + Math.floor((i - 1) / 2) * 3.5;
      this.heroes.push(
        this._createHero({
          name: `${AI_NAMES.blue[i - 1]} (${HERO_CLASSES[blueRoles[i]].short})`,
          team: 'blue',
          classId: blueRoles[i],
          isPlayer: false,
          lane: laneAssign[i],
          x: MAP_CONFIG.blueSpawn.x + side * spread,
          z: MAP_CONFIG.blueSpawn.z + side * spread,
        })
      );
    }

    for (let i = 0; i < teamSize; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = 6.5 + Math.floor(i / 2) * 3.5;
      this.heroes.push(
        this._createHero({
          name: `${AI_NAMES.red[i]} (${HERO_CLASSES[redRoles[i]].short})`,
          team: 'red',
          classId: redRoles[i],
          isPlayer: false,
          lane: laneAssign[i],
          x: MAP_CONFIG.redSpawn.x + side * spread,
          z: MAP_CONFIG.redSpawn.z + side * spread,
        })
      );
    }

    // Spawn Cavern Cyclops Boss, Jungle Buff Ogres, Epic River Ogres & Woodland Wolves
    MAP_CONFIG.golemCamps.forEach((c) => {
      const visual = createGolemMesh(c.color, Boolean(c.isMinor), Boolean(c.isCyclops));
      // Towering scale: Cavern Cyclops 1.95×, Epic river Ogres 1.85×, buff Ogres 1.5×, wolves 1.0×
      const monsterScale = c.isCyclops ? 1.95 : c.isMinor ? 1.0 : c.isEpic ? 1.85 : 1.5;
      visual.root.scale.setScalar(monsterScale);
      visual.root.position.set(c.x, this.world.getGroundY(c.x, c.z), c.z);
      this.scene.add(visual.root);
      this.golems.push({
        id: c.id,
        kind: 'golem',
        name: c.name,
        team: 'neutral',
        isEpic: Boolean(c.isEpic),
        isMinor: Boolean(c.isMinor),
        isCyclops: Boolean(c.isCyclops),
        x: c.x,
        z: c.z,
        homeX: c.x,
        homeZ: c.z,
        radius: c.isCyclops ? 2.35 : c.isMinor ? 1.15 : c.isEpic ? 2.1 : 1.75,
        bodyHeight: c.isCyclops ? 5.6 : c.isMinor ? 1.6 : c.isEpic ? 5.0 : 4.0,
        hp: c.maxHp,
        maxHp: c.maxHp,
        damage: c.damage,
        gold: c.gold,
        xp: c.xp,
        cooldown: 0,
        target: null,
        alive: true,
        respawnTimer: 0,
        visual,
      });
    });

    spawnMinionWave(this);
    this._updateCamera(1);
    this._updateHud();
  }

  _getWheelItems(wheelId) {
    const p = this.player;
    if (!p || wheelId !== 'F') return {};
    const out = {};
    ['up', 'left'].forEach((slot) => {
      const s = p.cls.skills[slot];
      if (!s) return;
      const cd = p.skillCooldowns[slot];
      const maxCd = Math.max(0.1, s.cd * (1 - p.cdr));
      out[slot] = {
        icon: s.icon,
        short: s.short,
        desc: s.desc,
        meta: cd > 0 ? `${cd.toFixed(1)}s` : `${s.mana} MP`,
        cdPct: cd > 0 ? Math.min(1, cd / maxCd) : 0,
        cdText: cd > 0 ? `${cd.toFixed(1)}s` : '',
        disabled: cd > 0 || p.mana < s.mana || !p.alive,
      };
    });
    ['right', 'down'].forEach((slot) => {
      const sp = WHEEL_E_SPELLS[slot];
      if (!sp) return;
      const cd = p.spellCooldowns[slot];
      out[slot] = {
        icon: sp.icon,
        short: sp.short,
        desc: sp.desc,
        meta: cd > 0 ? `${cd.toFixed(1)}s` : 'READY',
        cdPct: cd > 0 ? Math.min(1, cd / sp.cd) : 0,
        cdText: cd > 0 ? `${cd.toFixed(1)}s` : '',
        disabled: cd > 0 || !p.alive,
      };
    });
    const cs = p.cls.centerSkill;
    const cCd = p.centerCooldown;
    const cActive = cs.id === 'scope' && p.scopeTimer > 0;
    out.center = {
      icon: cs.icon,
      short: cs.short,
      desc: cActive
        ? (cs.duration > 0 ? `ACTIVE (${p.scopeTimer.toFixed(1)}s)` : 'SIGHT ACTIVE (Tap to exit)')
        : cs.desc,
      cdPct: cCd > 0 && cs.cd > 0 ? Math.min(1, cCd / cs.cd) : 0,
      cdText: cCd > 0 ? `${cCd.toFixed(1)}s` : '',
      active: cActive,
    };
    return out;
  }

  _executeWheelAction(wheelId, slot) {
    if (!this.player || this.state !== 'playing') return;
    if (wheelId === 'F') {
      if (slot === 'up' || slot === 'left') {
        this.castSkill(this.player, slot, this.currentAimTarget);
      } else if (slot === 'right' || slot === 'down') {
        this.castSpell(this.player, slot);
      }
    }
  }

  buyUpgrade(hero, key, silent = false) {
    const tier = hero.upgrades[key];
    const cost = getUpgradeCost(key, tier);
    if (!Number.isFinite(cost) || hero.gold < cost) {
      if (!silent && hero.isPlayer) {
        this._spawnFloat(hero.x, 3.2, hero.z, 'Need more gold', 'info');
      }
      return false;
    }
    hero.gold -= cost;
    hero.upgrades[key] += 1;
    if (key === 'blade') {
      hero.attackDamage += hero.cls.attackDamage * 0.18;
    } else if (key === 'boots') {
      hero.walkSpeed *= 1.05;
      hero.runSpeed *= 1.05;
      hero.cdr = Math.min(0.4, hero.cdr + 0.08);
    } else if (key === 'armor') {
      hero.maxHp += 130;
      hero.hp += 130;
      hero.hpRegen += 4;
    }
    if (hero.isPlayer && !silent) {
      this.audio.playGold();
      this.vfx.spawnRingBurst(hero.x, hero.z, 3.2, 0xfbbf24, 0.4);
      this._spawnFloat(hero.x, 3.5, hero.z, `${key.toUpperCase()} T${hero.upgrades[key]}!`, 'gold');
      this._renderShop();
    }
    this._refreshHeroBar(hero);
    return true;
  }

  _getForwardVector(yaw) {
    return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
  }

  _getAimPoint(hero, maxRange) {
    const fwd = hero.isPlayer ? this._getForwardVector(this.camYaw) : this._getForwardVector(hero.yaw);
    if (this.currentAimTarget && hero.isPlayer && this.currentAimTarget.alive) {
      const d = Math.hypot(this.currentAimTarget.x - hero.x, this.currentAimTarget.z - hero.z);
      if (d <= maxRange + 2) return { x: this.currentAimTarget.x, z: this.currentAimTarget.z };
    }
    const r = Math.min(maxRange * 0.72, 16);
    return { x: hero.x + fwd.x * r, z: hero.z + fwd.z * r };
  }

  _getCombatTargets(team) {
    const opp = team === 'blue' ? 'red' : 'blue';
    const out = [
      ...this.heroes.filter((h) => h.alive && h.team === opp),
      ...this.minions.filter((m) => m.alive && m.team === opp),
      ...this.golems.filter((g) => g.alive),
      ...this.world.towers.filter((t) => t.alive && t.team === opp),
    ];
    if (this.world.nexuses[opp].alive) out.push(this.world.nexuses[opp]);
    return out;
  }

  _computeShootMoveSpeed(hero, isRun, nx, nz, aimDirX, aimDirZ, isShooting) {
    if (!isShooting || !isRun) {
      return { baseSpeed: isRun ? hero.runSpeed : hero.walkSpeed, effectiveMode: isRun ? 'run' : 'walk', dot: 1 };
    }
    const dot = Math.max(-1, Math.min(1, nx * aimDirX + nz * aimDirZ));
    const sideSpeed = hero.runSpeed * 0.82;
    const baseSpeed = dot >= 0
      ? hero.runSpeed * (0.82 + 0.18 * dot)
      : hero.walkSpeed + (sideSpeed - hero.walkSpeed) * (1 + dot);
    const effectiveMode = dot < -0.35 ? 'walk' : 'run';
    return { baseSpeed, effectiveMode, dot };
  }

  _getGunMuzzlePos(hero, dirX, dirZ) {
    const rx = -dirZ;
    const rz = dirX;
    const hy = this.world.getGroundY(hero.x, hero.z);
    return {
      x: hero.x + dirX * 1.82 + rx * 0.58,
      y: hy + 1.44,
      z: hero.z + dirZ * 1.82 + rz * 0.58,
      rx,
      rz,
    };
  }

  _getPlayerAimPoint3D(hero, maxRange = 40) {
    // True 3D ray straight through the fixed screen crosshair (left: 50%, top: 44% -> NDC y = +0.12)
    this._aimRaycaster.setFromCamera(this._aimNdc, this.camera);
    const camPos = this._aimRaycaster.ray.origin;
    const camDir = this._aimRaycaster.ray.direction;
    const isScoped = hero.classId === 'sniper' && hero.scopeTimer > 0;
    const startT = isScoped ? 1.0 : Math.max(4.5, Math.hypot(hero.x - camPos.x, hero.z - camPos.z) + 1.2);
    const maxT = startT + maxRange + 8;

    // 1) Check if exact crosshair ray intersects any visible combat target first (pixel-exact 3D aim!)
    let bestTargetT = Infinity;
    let bestTargetPt = null;
    for (const c of this._getCombatTargets(hero.team)) {
      const cgy = this.world.getGroundY(c.x, c.z);
      const bodyH = c.bodyHeight || (c.kind === 'hero' ? 2.6 : c.kind === 'minion' ? 1.8 : 2.8);
      const cyCenter = cgy + bodyH * 0.52;
      const ox = c.x - camPos.x;
      const oy = cyCenter - camPos.y;
      const oz = c.z - camPos.z;
      const proj = ox * camDir.x + oy * camDir.y + oz * camDir.z;
      if (proj < startT || proj > maxT || proj >= bestTargetT) continue;
      const rx = camPos.x + camDir.x * proj;
      const ry = camPos.y + camDir.y * proj;
      const rz = camPos.z + camDir.z * proj;
      const hPerp = Math.hypot(rx - c.x, rz - c.z);
      if (ry >= cgy - 0.15 && ry <= cgy + bodyH + 0.3 && hPerp <= (c.radius || 0.78) + 0.18) {
        bestTargetT = proj;
        bestTargetPt = { x: rx, y: ry, z: rz };
      }
    }

    // 2) Ray-march terrain so aiming downward lands accurately on ground/slopes
    let hitT = maxT;
    let px = camPos.x + camDir.x * maxT;
    let py = camPos.y + camDir.y * maxT;
    let pz = camPos.z + camDir.z * maxT;

    const step = 1.2;
    for (let t = startT; t <= maxT; t += step) {
      if (t >= bestTargetT) break;
      const rx = camPos.x + camDir.x * t;
      const ry = camPos.y + camDir.y * t;
      const rz = camPos.z + camDir.z * t;
      const gy = this.world.getGroundY(rx, rz);
      if (ry <= gy + 0.08) {
        let lo = Math.max(startT, t - step);
        let hi = t;
        for (let k = 0; k < 4; k++) {
          const mid = (lo + hi) * 0.5;
          const mx = camPos.x + camDir.x * mid;
          const my = camPos.y + camDir.y * mid;
          const mz = camPos.z + camDir.z * mid;
          if (my <= this.world.getGroundY(mx, mz) + 0.08) hi = mid;
          else lo = mid;
        }
        hitT = hi;
        px = camPos.x + camDir.x * hitT;
        py = this.world.getGroundY(px, camPos.z + camDir.z * hitT) + 0.1;
        pz = camPos.z + camDir.z * hitT;
        break;
      }
    }

    if (bestTargetPt && bestTargetT < hitT) {
      px = bestTargetPt.x;
      py = bestTargetPt.y;
      pz = bestTargetPt.z;
      hitT = bestTargetT;
    }

    // Clamp to hero maxRange from hero position
    const hx = px - hero.x;
    const hy = py - (this.world.getGroundY(hero.x, hero.z) + 1.5);
    const hz = pz - hero.z;
    const hDist = Math.hypot(hx, hy, hz);
    if (hDist > maxRange) {
      const s = maxRange / Math.max(0.001, hDist);
      px = hero.x + hx * s;
      py = (this.world.getGroundY(hero.x, hero.z) + 1.5) + hy * s;
      pz = hero.z + hz * s;
    }
    return { x: px, y: py, z: pz, hitGround: hitT < maxT && !bestTargetPt };
  }

  _fireLineBeam(hero, dirX, dirZ, maxRange, hitRadius, damage, colorHex, pierce = true, isSkill = false, aimPoint3D = null) {
    const mz = this._getGunMuzzlePos(hero, dirX, dirZ);
    const start = new THREE.Vector3(mz.x, mz.y, mz.z);

    // True 3D ray direction (supports shooting up and down!)
    let dx3 = dirX;
    let dy3 = 0;
    let dz3 = dirZ;
    let rayMaxLen = maxRange;
    if (aimPoint3D) {
      const rx = aimPoint3D.x - start.x;
      const ry = aimPoint3D.y - start.y;
      const rz = aimPoint3D.z - start.z;
      const len3 = Math.max(0.001, Math.hypot(rx, ry, rz));
      dx3 = rx / len3;
      dy3 = ry / len3;
      dz3 = rz / len3;
      if (aimPoint3D.hitGround) rayMaxLen = Math.min(maxRange, len3);
    }
    const horizLen = Math.max(0.001, Math.hypot(dx3, dz3));
    const hDirX = dx3 / horizLen;
    const hDirZ = dz3 / horizLen;

    const cover = this.world.raycastCover
      ? this.world.raycastCover(hero.x, hero.z, hero.x + hDirX * (rayMaxLen * horizLen), hero.z + hDirZ * (rayMaxLen * horizLen))
      : { hit: false, t: 1.0, kind: null };
    const coverDist3D = cover.hit ? cover.t * rayMaxLen : rayMaxLen;

    const hits = [];
    for (const c of this._getCombatTargets(hero.team)) {
      const cgy = this.world.getGroundY(c.x, c.z);
      const bodyH = c.bodyHeight || (c.kind === 'hero' ? 2.6 : c.kind === 'minion' ? 1.8 : 2.8);
      const cyCenter = cgy + bodyH * 0.52;
      const ox = c.x - start.x;
      const oy = cyCenter - start.y;
      const oz = c.z - start.z;
      const proj = ox * dx3 + oy * dy3 + oz * dz3;
      if (proj < 0 || proj > rayMaxLen || proj > coverDist3D) continue;

      // Point on 3D ray closest to target center
      const rx = start.x + dx3 * proj;
      const ry = start.y + dy3 * proj;
      const rz = start.z + dz3 * proj;
      const hPerp = Math.hypot(rx - c.x, rz - c.z);
      const inVerticalBounds = ry >= cgy - 0.18 && ry <= cgy + bodyH + 0.32;
      if (inVerticalBounds && hPerp <= hitRadius + (c.radius || 0.78)) {
        hits.push({ t: c, dist: proj, hitY: ry });
      }
    }
    hits.sort((a, b) => a.dist - b.dist);

    let beamLen = coverDist3D;
    let didHit = false;
    if (pierce) {
      for (const h of hits) {
        didHit = true;
        this.vfx.spawnBulletImpact(h.t.x, h.hitY, h.t.z, false);
        this.applyDamage(h.t, damage, hero, isSkill);
      }
    } else if (hits.length > 0) {
      didHit = true;
      const first = hits[0];
      beamLen = first.dist;
      const isClose = hero.cls.closeRangeDist && first.dist < hero.cls.closeRangeDist;
      const farStart = hero.cls.farFalloffStart || 0;
      const farEnd = hero.cls.farFalloffEnd || 120;
      const minFar = hero.cls.minFarMult ?? 0.30;
      const isFarFalloff = farStart > 0 && first.dist > farStart;
      let finalDmg = damage;
      let farMult = 1.0;
      if (isClose) {
        finalDmg *= hero.cls.closeRangeMult;
      } else if (isFarFalloff) {
        const t = Math.min(1, (first.dist - farStart) / Math.max(1, farEnd - farStart));
        farMult = 1.0 - t * (1.0 - minFar);
        finalDmg *= farMult;
      }
      // Keep out-of-range structure sniping bounded so towers/King cannot be cheesed from across the map
      if (first.t.turretOrigin && first.dist > 34) {
        finalDmg *= 0.45;
      }
      this.vfx.spawnBulletImpact(first.t.x, first.hitY, first.t.z, false);
      this.applyDamage(first.t, finalDmg, hero, isSkill && !isFarFalloff);
      if (hero.isPlayer && isFarFalloff && first.dist >= farStart + 6) {
        this._spawnFloat(first.t.x, (first.t.bodyHeight || 2.0) + 1.6, first.t.z, `${Math.round(first.dist)}m · ${Math.round(farMult * 100)}%`, 'info');
      } else if (hero.isPlayer && isClose) {
        this._spawnFloat(first.t.x, (first.t.bodyHeight || 2.0) + 1.6, first.t.z, `CLOSE -${Math.round((1 - hero.cls.closeRangeMult) * 100)}%`, 'info');
      }
    } else if (cover.hit) {
      const cx = start.x + dx3 * coverDist3D;
      const cy = start.y + dy3 * coverDist3D;
      const cz = start.z + dz3 * coverDist3D;
      this.vfx.spawnBulletImpact(cx, cy, cz, true);
      if (hero.isPlayer && cover.kind) {
        this._spawnFloat(cx, cy + 0.7, cz, 'BLOCKED', 'info');
      }
    }

    const end = new THREE.Vector3(
      start.x + dx3 * beamLen,
      start.y + dy3 * beamLen,
      start.z + dz3 * beamLen
    );
    // Battlefield rifle tracer: crisp hot-white core + thin fading vapor trail
    this.vfx.spawnBeam(start, end, 0xfffbeb, isSkill ? 0.16 : 0.11, isSkill ? 0.07 : 0.055);
    this.vfx.spawnBeam(start, end, colorHex, isSkill ? 0.42 : 0.28, isSkill ? 0.16 : 0.095);
    const isSelfScoped = hero.isPlayer && hero.scopeTimer > 0;
    if (hero.classId === 'sniper') {
      this.vfx.spawnRingBurst(mz.x, mz.z, isSelfScoped ? 0.8 : 1.5, colorHex, 0.22);
    } else {
      this.vfx.spawnGunMuzzleFlash(mz.x, mz.y, mz.z, hDirX, hDirZ, isSelfScoped ? 0.55 : 1.4, this.quality !== 'low' && !isSelfScoped);
    }
    if (hero.isPlayer) {
      this.recoilPitch = Math.min(0.045, this.recoilPitch + 0.032);
      this.fireKickTimer = 0.14;
    }
    return didHit;
  }

  tryBasicAttack(hero, target = null, chargeAmount = 0) {
    if (!hero.alive || hero.attackCooldown > 0) return false;
    const style = hero.cls.attackStyle || 'projectile';
    const isRanger = hero.classId === 'ranger';
    const charge = isRanger ? Math.max(0, Math.min(1, chargeAmount || 0)) : 0;
    const isFullDraw = isRanger && charge >= 0.98;
    const isOverdrive = style === 'auto' && hero.overdriveTimer > 0;
    const scoped = style === 'sniper' && hero.scopeTimer > 0;
    const rangerRange = isRanger
      ? hero.attackRange + ((hero.cls.chargeMaxRange || 34) - hero.attackRange) * charge
      : hero.attackRange;
    const effRange = rangerRange + (scoped ? hero.cls.centerSkill.rangeBonus : 0);

    let tx;
    let tz;
    let ty = 1.25;
    if (target && target.alive && Math.hypot(target.x - hero.x, target.z - hero.z) <= effRange + (target.radius || 0.9) + 2.6) {
      tx = target.x;
      tz = target.z;
      ty = target.bodyHeight ? target.bodyHeight * 0.55 : 1.2;
    } else {
      const fwd = hero.isPlayer ? this._getForwardVector(this.camYaw) : this._getForwardVector(hero.yaw);
      tx = hero.x + fwd.x * effRange;
      tz = hero.z + fwd.z * effRange;
    }

    const dx = tx - hero.x;
    const dz = tz - hero.z;
    const dLen = Math.max(0.001, Math.hypot(dx, dz));
    const dirX = dx / dLen;
    const dirZ = dz / dLen;

    if (hero.cloudRide) hero.cloudRide = null;
    if (hero.stats) hero.stats.basicFired += 1;
    hero.attackCooldown = isOverdrive ? hero.attackInterval * 0.72 : hero.attackInterval;
    hero.attackAnim = 1.0;
    hero.recallTimer = 0;
    hero.homeguardTimer = 0;

    const buffMult = (hero.buffTimer > 0 ? 1.22 : 1.0) * (scoped ? hero.cls.centerSkill.dmgMult : 1.0);
    const shotYaw = Math.atan2(-dirX, -dirZ);
    hero.aimYaw = shotYaw;
    hero.yaw = shotYaw;
    hero.fireAimTimer = style === 'sniper' ? 0.45 : 0.30;

    // 1) SWORD: melee 3-hit cleave combo + glowing 3D attack field visualization
    if (style === 'melee') {
      const step = hero.comboStep;
      const isFinisher = step === 2;
      hero.comboStep = (step + 1) % 3;
      const arcDeg = isFinisher ? hero.cls.combo3ArcDeg : hero.cls.meleeArcDeg;
      const arcRad = (arcDeg * Math.PI) / 180;
      const dmg = hero.attackDamage * (isFinisher ? hero.cls.combo3Mult : 1.0) * buffMult;

      // Subtle forward melee lunge
      const lunge = { x: hero.x + dirX * 0.85, z: hero.z + dirZ * 0.85 };
      this.world.resolveCollision(lunge, hero.radius);
      hero.x = lunge.x;
      hero.z = lunge.z;

      if (hero.isPlayer) this.audio.playAttack('sword', step);
      const fieldColor = isFinisher ? 0xf97316 : hero.team === 'blue' ? 0xfbbf24 : 0xf87171;
      this.vfx.spawnSwordSlashField(hero.x, hero.z, hero.yaw, hero.attackRange, arcRad, fieldColor, step === 1, isFinisher ? 0.38 : 0.3);

      const cosHalf = Math.cos(arcRad * 0.5);
      let swordConnected = false;
      for (const c of this._getCombatTargets(hero.team)) {
        const cx = c.x - hero.x;
        const cz = c.z - hero.z;
        const dist = Math.hypot(cx, cz);
        if (dist > hero.attackRange + (c.radius || 0.85)) continue;
        const dot = dist > 0.01 ? (cx * dirX + cz * dirZ) / dist : 1;
        if (dot >= cosHalf || dist < 2.2) {
          swordConnected = true;
          this.vfx.spawnHitSparks(c.x, this.world.getGroundY(c.x, c.z) + 1.4, c.z, fieldColor, 5);
          this.applyDamage(c, dmg, hero, isFinisher);
        }
      }
      if (swordConnected && hero.stats) hero.stats.basicHit += 1;
      return true;
    }

    // 2) SORCERER (Sniper): zero auto-target, pure 3D crosshair-precision Sight Magic beam!
    if (style === 'sniper') {
      if (hero.isPlayer) this.audio.playAttack('sniper');
      const aimPt3D = hero.isPlayer ? this._getPlayerAimPoint3D(hero, effRange) : null;
      const tightRad = hero.isPlayer ? (scoped ? 0.12 : 0.16) : (scoped ? 0.55 : 0.45);
      const hit = this._fireLineBeam(hero, dirX, dirZ, effRange, tightRad, hero.attackDamage * buffMult, scoped ? 0xf5d0fe : 0xd8b4fe, false, scoped, aimPt3D);
      if (hit && hero.stats) hero.stats.basicHit += 1;
      return true;
    }

    // 3) REPEATING CROSSBOWMAN (Arbalétrier): rapid bolts with wider spread, 3D up/down aim & close-range-only auto-target
    if (style === 'auto') {
      if (hero.isPlayer) this.audio.playAttack('auto');
      const closeTarget = target && target.alive && Math.hypot(target.x - hero.x, target.z - hero.z) <= 11.5 ? target : null;
      const aimPt3D = (!closeTarget && hero.isPlayer) ? this._getPlayerAimPoint3D(hero, hero.attackRange) : null;
      const baseSpreadH = hero.animMode === 'run' && hero.isMoving ? 0.078 : 0.052;
      const baseSpreadV = hero.animMode === 'run' && hero.isMoving ? 0.044 : 0.028;
      const ang = Math.atan2(dirZ, dirX) + (Math.random() - 0.5) * baseSpreadH * 2;
      const sx = Math.cos(ang);
      const sz = Math.sin(ang);
      const mz = this._getGunMuzzlePos(hero, sx, sz);
      const ex = hero.x + sx * hero.attackRange;
      const ez = hero.z + sz * hero.attackRange;
      const baseTy = closeTarget
        ? this.world.getGroundY(closeTarget.x, closeTarget.z) + (closeTarget.bodyHeight ? closeTarget.bodyHeight * 0.55 : 1.25)
        : aimPt3D
          ? aimPt3D.y
          : this.world.getGroundY(tx, tz) + ty;
      const spreadY = (Math.random() - 0.5) * baseSpreadV * 2 * hero.attackRange;
      const cover = this.world.raycastCover
        ? this.world.raycastCover(hero.x, hero.z, ex, ez)
        : { hit: false, t: 1.0, kind: null };
      const coverDist = cover.hit ? cover.t * hero.attackRange : hero.attackRange + 2.0;
      const targetDist = closeTarget ? Math.hypot(closeTarget.x - hero.x, closeTarget.z - hero.z) - (closeTarget.radius || 0.8) : Infinity;
      const blockedBeforeTarget = cover.hit && coverDist < targetDist;

      if (hero.isPlayer) {
        this.recoilPitch = Math.min(0.032, this.recoilPitch + 0.004);
        this.fireKickTimer = 0.075;
      }

      this.spawnProjectile({
        owner: hero,
        team: hero.team,
        x: mz.x,
        y: mz.y,
        z: mz.z,
        tx: closeTarget ? closeTarget.x + (Math.random() - 0.5) * 0.9 : ex,
        ty: baseTy + spreadY,
        tz: closeTarget ? closeTarget.z + (Math.random() - 0.5) * 0.9 : ez,
        speed: 175,
        damage: hero.attackDamage * buffMult,
        color: 0xbae6fd,
        radius: 0.06,
        isTracer: true,
        tracerLen: 2.3,
        maxDist: cover.hit ? coverDist + 0.4 : hero.attackRange + 2.0,
        hitCover: cover.hit,
        homing: (!blockedBeforeTarget && closeTarget) ? closeTarget : null,
      });
      return true;
    }

    // 4) RANGER (Swift Archer): fast arrow with hold-to-draw charge + true 3D up/down aiming!
    if (isRanger) {
      hero.bowTwang = 1.0;
      const dmgMult = 1 + ((hero.cls.chargeMaxDmgMult || 2.35) - 1) * charge;
      const dmg = hero.attackDamage * buffMult * dmgMult;
      const spd = hero.cls.projectileSpeed + ((hero.cls.chargeMaxSpeed || 145) - hero.cls.projectileSpeed) * charge;
      const hy = this.world.getGroundY(hero.x, hero.z);
      const aimPt3D = (!target && hero.isPlayer) ? this._getPlayerAimPoint3D(hero, effRange) : null;
      const ex = aimPt3D ? aimPt3D.x : hero.x + dirX * effRange;
      const ez = aimPt3D ? aimPt3D.z : hero.z + dirZ * effRange;
      const ey = target && target.alive
        ? this.world.getGroundY(tx, tz) + ty
        : aimPt3D
          ? aimPt3D.y
          : this.world.getGroundY(ex, ez) + ty;
      if (hero.isPlayer) {
        this.audio.playAttack('ranger', charge);
        if (charge > 0.25) {
          this.recoilPitch = Math.min(0.036, this.recoilPitch + 0.012 * charge);
          this.fireKickTimer = 0.09;
        }
      }
      this.spawnProjectile({
        owner: hero,
        team: hero.team,
        x: hero.x + dirX * 1.15,
        y: hy + 1.5,
        z: hero.z + dirZ * 1.15,
        tx: target && target.alive ? tx : ex,
        ty: ey,
        tz: target && target.alive ? tz : ez,
        speed: spd,
        damage: dmg,
        color: isFullDraw ? 0xfde047 : 0x38bdf8,
        radius: 0.24 + charge * 0.12,
        isArrow: true,
        arrowScale: 1.0 + charge * 0.35,
        isFullDraw,
        maxDist: effRange + 2.5,
        homing: target && target.alive ? target : null,
      });
      return true;
    }

    const dmg = hero.attackDamage * buffMult;
    if (hero.isPlayer) this.audio.playAttack(hero.classId);
    const hy = this.world.getGroundY(hero.x, hero.z);
    this.spawnProjectile({
      owner: hero,
      team: hero.team,
      x: hero.x,
      y: hy + 1.55,
      z: hero.z,
      tx,
      ty: this.world.getGroundY(tx, tz) + ty,
      tz,
      speed: hero.cls.projectileSpeed,
      damage: dmg,
      color: hero.cls.accent,
      radius: style === 'splash' ? 0.48 : 0.34,
      splashRadius: hero.cls.splashRadius || 0,
      homing: target && target.alive ? target : null,
    });
    return true;
  }

  castCenterSkill(hero) {
    if (!hero || !hero.alive) return false;
    const cs = hero.cls.centerSkill;
    if (!cs) return false;
    hero.cloudRide = null;
    hero.recallTimer = 0;

    // Sniper Lens Scope toggles cleanly (instant on/off when cd === 0 & duration === 0)
    if (cs.id === 'scope') {
      if (hero.scopeTimer > 0) {
        hero.scopeTimer = 0;
        hero.centerCooldown = cs.cd > 0 ? cs.cd * (1 - hero.cdr) : 0;
        if (hero.isPlayer) this.audio.playScope();
        return true;
      }
      if (hero.centerCooldown > 0 || hero.mana < (cs.mana || 0)) return false;
      hero.mana -= cs.mana || 0;
      hero.scopeTimer = cs.duration > 0 ? cs.duration : 1;
      if (hero.stats) hero.stats.centerUses += 1;
      if (hero.isPlayer) {
        this.audio.playScope();
        this._spawnFloat(hero.x, 3.2, hero.z, 'SIGHT EYE ON', 'info');
      }
      return true;
    }

    if (hero.centerCooldown > 0 || hero.mana < (cs.mana || 0)) return false;
    const fwd = hero.isPlayer ? this._getForwardVector(this.camYaw) : this._getForwardVector(hero.yaw);
    hero.mana -= cs.mana || 0;
    hero.centerCooldown = cs.cd * (1 - hero.cdr);
    hero.homeguardTimer = 0;
    hero.attackAnim = 1.0;
    if (hero.stats) hero.stats.centerUses += 1;

    const dmgScale = 1 + (hero.level - 1) * 0.14 + hero.upgrades.blade * 0.16;

    if (cs.id === 'charge') {
      // Sword Knight: blazing forward charge along facing direction
      hero.chargeState = {
        dirX: fwd.x,
        dirZ: fwd.z,
        speed: cs.range / cs.duration,
        timeLeft: cs.duration,
        hitIds: new Set(),
        damage: cs.damage * dmgScale,
      };
      hero.shield += cs.shield + hero.level * 12;
      hero.shieldTimer = Math.max(hero.shieldTimer, 2.5);
      hero.yaw = Math.atan2(-fwd.x, -fwd.z);
      if (hero.isPlayer) this.audio.playCharge();
      this.vfx.spawnRingBurst(hero.x, hero.z, 3.0, 0xfbbf24, 0.38);
    } else if (cs.id === 'shotgun') {
      // Repeating Crossbowman: wide 7-shot medieval Hand Cannon blast (flash + black-powder smoke)
      hero.handCannonAnim = 1.0;
      const aimYaw = hero.isPlayer ? this.camYaw : hero.yaw;
      hero.aimYaw = aimYaw;
      hero.yaw = aimYaw;
      hero.fireAimTimer = 0.34;
      if (hero.isPlayer) {
        this.audio.playShotgun();
        this.recoilPitch = Math.min(0.05, this.recoilPitch + 0.036);
        this.fireKickTimer = 0.16;
      }
      const arcRad = (cs.arcDeg * Math.PI) / 180;
      const mz = this._getGunMuzzlePos(hero, fwd.x, fwd.z);
      this.vfx.spawnGunMuzzleFlash(mz.x, mz.y, mz.z, fwd.x, fwd.z, 1.6, this.quality !== 'low');
      this.vfx.spawnSwordSlashField(hero.x, hero.z, aimYaw, cs.range, arcRad, 0xff9d2e, false, 0.24);
      const baseAng = Math.atan2(fwd.z, fwd.x);
      for (let p = 0; p < cs.pellets; p++) {
        const a = baseAng + ((p / (cs.pellets - 1)) - 0.5) * arcRad;
        const sx = Math.cos(a);
        const sz = Math.sin(a);
        const tx = hero.x + sx * cs.range;
        const tz = hero.z + sz * cs.range;
        const cov = this.world.raycastCover ? this.world.raycastCover(hero.x, hero.z, tx, tz) : { hit: false, t: 1.0 };
        this.spawnProjectile({
          owner: hero,
          team: hero.team,
          x: mz.x,
          y: mz.y,
          z: mz.z,
          tx,
          ty: this.world.getGroundY(tx, tz) + 1.25,
          tz,
          speed: 165,
          damage: cs.damage * dmgScale,
          color: 0xffb74d,
          radius: 0.06,
          isTracer: true,
          tracerLen: 2.1,
          maxDist: cov.hit ? cov.t * cs.range + 0.35 : cs.range + 1.5,
          hitCover: cov.hit,
          isBasic: false,
        });
      }
    } else if (cs.id === 'fireball') {
      // Pyromancer: living fireball form (+22% speed + touch burn aura!)
      hero.fireballTimer = cs.duration;
      hero.fireballTick = 0.05;
      if (hero.isPlayer) {
        this.audio.playFireballAura();
        this._spawnFloat(hero.x, 3.4, hero.z, 'FIREBALL FORM!', 'crit');
      }
      this.vfx.spawnRingBurst(hero.x, hero.z, cs.radius, 0xf97316, 0.5);
    } else if (cs.id === 'volley') {
      // Ranger: crisp 3-arrow rapid fan volley (real fast arrows)
      if (hero.isPlayer) this.audio.playAttack('ranger', 0.4);
      const baseAng = Math.atan2(fwd.z, fwd.x);
      const hy = this.world.getGroundY(hero.x, hero.z);
      [-0.14, 0, 0.14].forEach((off) => {
        const a = baseAng + off;
        const tx = hero.x + Math.cos(a) * cs.range;
        const tz = hero.z + Math.sin(a) * cs.range;
        this.spawnProjectile({
          owner: hero,
          team: hero.team,
          x: hero.x + Math.cos(a) * 1.0,
          y: hy + 1.5,
          z: hero.z + Math.sin(a) * 1.0,
          tx,
          ty: this.world.getGroundY(tx, tz) + 1.25,
          tz,
          speed: 112,
          damage: cs.damage * dmgScale,
          color: 0x38bdf8,
          radius: 0.24,
          isArrow: true,
          arrowScale: 1.05,
          maxDist: cs.range + 2.5,
        });
      });
    }
    this._refreshHeroBar(hero);
    return true;
  }

  castSkill(hero, slot, explicitTarget = null) {
    if (!hero.alive) return false;
    const s = hero.cls.skills[slot];
    if (!s || hero.skillCooldowns[slot] > 0 || hero.mana < s.mana) return false;

    const fwd = hero.isPlayer ? this._getForwardVector(this.camYaw) : this._getForwardVector(hero.yaw);
    const dmgScale = 1 + (hero.level - 1) * 0.14 + hero.upgrades.blade * 0.16;
    const dmg = s.damage * dmgScale * (hero.buffTimer > 0 ? 1.2 : 1);

    if (slot === 'up') {
      const tgt = explicitTarget || (hero.isPlayer ? this.currentAimTarget : null);
      const tx = tgt && tgt.alive ? tgt.x : hero.x + fwd.x * s.range;
      const tz = tgt && tgt.alive ? tgt.z : hero.z + fwd.z * s.range;
      const dx = tx - hero.x;
      const dz = tz - hero.z;
      const dl = Math.max(0.001, Math.hypot(dx, dz));
      const dirX = dx / dl;
      const dirZ = dz / dl;

      hero.mana -= s.mana;
      hero.skillCooldowns[slot] = s.cd * (1 - hero.cdr);
      hero.recallTimer = 0;
      hero.homeguardTimer = 0;
      hero.cloudRide = null;
      hero.attackAnim = 1.0;
      if (hero.stats) hero.stats.skillsUsed += 1;
      if (hero.isPlayer) this.audio.playSkill(slot);

      if (hero.classId === 'auto' || hero.classId === 'sniper') {
        const sYaw = Math.atan2(-dirX, -dirZ);
        hero.aimYaw = sYaw;
        hero.yaw = sYaw;
        hero.fireAimTimer = 0.34;
      }

      if (s.isBeam) {
        // Sniper piercing Railshot beam
        this._fireLineBeam(hero, dirX, dirZ, s.range, s.radius, dmg, 0xe879f9, true, true);
      } else if (hero.classId === 'auto') {
        // Bolt Barrage: tight 5-bolt repeating crossbow salvo
        const mz = this._getGunMuzzlePos(hero, dirX, dirZ);
        if (hero.isPlayer) {
          this.recoilPitch = Math.min(0.04, this.recoilPitch + 0.014);
          this.fireKickTimer = 0.11;
        }
        const baseAng = Math.atan2(dirZ, dirX);
        [-0.08, -0.04, 0, 0.04, 0.08].forEach((off) => {
          const a = baseAng + off;
          const bx = hero.x + Math.cos(a) * s.range;
          const bz = hero.z + Math.sin(a) * s.range;
          const cov = this.world.raycastCover ? this.world.raycastCover(hero.x, hero.z, bx, bz) : { hit: false, t: 1.0 };
          this.spawnProjectile({
            owner: hero,
            team: hero.team,
            x: mz.x,
            y: mz.y,
            z: mz.z,
            tx: bx,
            ty: this.world.getGroundY(bx, bz) + 1.2,
            tz: bz,
            speed: 185,
            damage: dmg,
            color: 0xbae6fd,
            radius: 0.065,
            isTracer: true,
            tracerLen: 2.5,
            maxDist: cov.hit ? cov.t * s.range + 0.35 : s.range + 1.5,
            hitCover: cov.hit,
            isBasic: false,
          });
        });
      } else {
        const hy = this.world.getGroundY(hero.x, hero.z);
        const isRangerLance = hero.classId === 'ranger';
        this.spawnProjectile({
          owner: hero,
          team: hero.team,
          x: hero.x,
          y: hy + 1.6,
          z: hero.z,
          tx,
          ty: this.world.getGroundY(tx, tz) + 1.2,
          tz,
          speed: isRangerLance ? 128 : 48,
          damage: dmg,
          color: s.id === 'fireball' ? 0xf97316 : hero.classId === 'sword' ? 0xfbbf24 : 0x38bdf8,
          radius: hero.classId === 'sword' ? 1.15 : isRangerLance ? 0.32 : 0.72,
          isArrow: isRangerLance,
          arrowScale: isRangerLance ? 1.5 : 1.0,
          isFullDraw: isRangerLance,
          splashRadius: s.radius > 1.8 ? s.radius : 0,
        });
      }
      this._refreshHeroBar(hero);
      return true;
    }

    if (slot === 'left' && hero.classId === 'auto') {
      const pt = explicitTarget && explicitTarget.alive
        ? { x: explicitTarget.x, z: explicitTarget.z }
        : this._getAimPoint(hero, s.range);
      const bdx = pt.x - hero.x;
      const bdz = pt.z - hero.z;
      const bl = Math.max(0.001, Math.hypot(bdx, bdz));
      const bnx = bdx / bl;
      const bnz = bdz / bl;
      hero.mana -= s.mana;
      hero.skillCooldowns[slot] = s.cd * (1 - hero.cdr);
      hero.recallTimer = 0;
      hero.homeguardTimer = 0;
      hero.cloudRide = null;
      hero.attackAnim = 1.0;
      if (hero.stats) hero.stats.skillsUsed += 1;
      if (hero.isPlayer) {
        this.audio.playSkill(slot);
        this.recoilPitch = Math.min(0.05, this.recoilPitch + 0.028);
        this.fireKickTimer = 0.16;
      }
      const sYaw = Math.atan2(-bnx, -bnz);
      hero.aimYaw = sYaw;
      hero.yaw = sYaw;
      hero.fireAimTimer = 0.42;
      // Quarrel Storm: tight 10-bolt repeating crossbow barrage
      const mz = this._getGunMuzzlePos(hero, bnx, bnz);
      const baseAng = Math.atan2(bnz, bnx);
      for (let b = 0; b < 10; b++) {
        const a = baseAng + (b - 4.5) * 0.055;
        const bx = hero.x + Math.cos(a) * s.range;
        const bz = hero.z + Math.sin(a) * s.range;
        const cov = this.world.raycastCover ? this.world.raycastCover(hero.x, hero.z, bx, bz) : { hit: false, t: 1.0 };
        this.spawnProjectile({
          owner: hero,
          team: hero.team,
          x: mz.x,
          y: mz.y,
          z: mz.z,
          tx: bx,
          ty: this.world.getGroundY(bx, bz) + 1.2,
          tz: bz,
          speed: 185,
          damage: dmg,
          color: 0x7dd3fc,
          radius: 0.07,
          isTracer: true,
          tracerLen: 2.5,
          maxDist: cov.hit ? cov.t * s.range + 0.35 : s.range + 1.5,
          hitCover: cov.hit,
          isBasic: false,
        });
      }
      this._dealAreaDamage(hero, pt.x, pt.z, s.radius * 0.7, dmg * 2.2, 0xffb74d, true);
      if (hero.isPlayer) this.showAnnouncer(`${s.name.toUpperCase()}!`);
      this._refreshHeroBar(hero);
      return true;
    }

    hero.mana -= s.mana;
    hero.skillCooldowns[slot] = s.cd * (1 - hero.cdr);
    hero.recallTimer = 0;
    hero.homeguardTimer = 0;
    hero.cloudRide = null;
    hero.attackAnim = 1.0;
    if (hero.stats) hero.stats.skillsUsed += 1;
    if (hero.isPlayer) this.audio.playSkill(slot);

    if (slot === 'right') {
      // Role dash / slide / vault
      const ox = hero.x;
      const oz = hero.z;
      this.vfx.spawnRingBurst(ox, oz, 2.4, hero.cls.accent, 0.35);
      const pos = { x: ox + fwd.x * s.range, z: oz + fwd.z * s.range };
      this.world.resolveCollision(pos, hero.radius);
      hero.x = pos.x;
      hero.z = pos.z;
      hero.hasteTimer = 2.4;

      if (hero.classId === 'sword') {
        hero.shield += 170 + hero.level * 18;
        hero.shieldTimer = 3.5;
        this.vfx.spawnSwordSlashField(hero.x, hero.z, hero.yaw, 6.8, (150 * Math.PI) / 180, 0xfbbf24, false, 0.36);
        this._dealAreaDamage(hero, hero.x, hero.z, s.radius, dmg, 0xfbbf24);
      } else if (s.overdrive) {
        hero.overdriveTimer = 3.2;
        if (hero.isPlayer) this._spawnFloat(hero.x, 3.2, hero.z, 'OVERDRIVE!', 'info');
      } else if (hero.classId === 'pyro') {
        this._dealAreaDamage(hero, hero.x, hero.z, 5.2, 85 * dmgScale, 0xf97316);
      }
      this.vfx.spawnRingBurst(hero.x, hero.z, 3.0, hero.cls.accent, 0.4);
    } else if (slot === 'down') {
      if (s.isWhirlwind) {
        this.vfx.spawnSwordSlashField(hero.x, hero.z, hero.yaw, s.radius, Math.PI * 2, 0xfbbf24, false, 0.48);
        this._dealAreaDamage(hero, hero.x, hero.z, s.radius, dmg, 0xfbbf24, true);
      } else if (s.range > 0) {
        const pt = explicitTarget && explicitTarget.alive ? { x: explicitTarget.x, z: explicitTarget.z } : this._getAimPoint(hero, s.range);
        this._dealAreaDamage(hero, pt.x, pt.z, s.radius, dmg, hero.cls.accent, true);
      } else {
        this._dealAreaDamage(hero, hero.x, hero.z, s.radius, dmg, hero.cls.accent, true);
      }
    } else if (slot === 'left') {
      const pt = explicitTarget && explicitTarget.alive
        ? { x: explicitTarget.x, z: explicitTarget.z }
        : this._getAimPoint(hero, s.range);
      if (hero.classId === 'sword') {
        // Sovereign Verdict: leap slam onto target point with huge golden cleave field
        const land = { x: pt.x, z: pt.z };
        this.world.resolveCollision(land, hero.radius);
        hero.x = land.x;
        hero.z = land.z;
        this.vfx.spawnSwordSlashField(land.x, land.z, hero.yaw, s.radius, Math.PI * 2, 0xfbbf24, false, 0.6);
        this.vfx.spawnPillar(land.x, land.z, s.radius * 0.35, 0xfde047, 0.75);
        this._dealAreaDamage(hero, land.x, land.z, s.radius, dmg, 0xfbbf24, true);
      } else if (hero.classId === 'auto') {
        // Bullet Storm: tight 10-round rapid cone barrage + zone splash
        const baseAng = Math.atan2(pt.z - hero.z, pt.x - hero.x);
        const hy = this.world.getGroundY(hero.x, hero.z);
        for (let b = 0; b < 10; b++) {
          const a = baseAng + (b - 4.5) * 0.055;
          const bx = hero.x + Math.cos(a) * s.range;
          const bz = hero.z + Math.sin(a) * s.range;
          this.spawnProjectile({
            owner: hero,
            team: hero.team,
            x: hero.x,
            y: hy + 1.5,
            z: hero.z,
            tx: bx,
            ty: this.world.getGroundY(bx, bz) + 1.2,
            tz: bz,
            speed: 78,
            damage: dmg,
            color: 0x22d3ee,
            radius: 0.34,
          });
        }
        this._dealAreaDamage(hero, pt.x, pt.z, s.radius * 0.7, dmg * 2.2, 0x22d3ee, true);
      } else {
        this.vfx.spawnPillar(pt.x, pt.z, s.radius * 0.42, hero.cls.accent, 0.85);
        this._dealAreaDamage(hero, pt.x, pt.z, s.radius, dmg, hero.cls.accent, true);
      }
      if (hero.isPlayer) this.showAnnouncer(`${s.name.toUpperCase()}!`);
    }
    this._refreshHeroBar(hero);
    return true;
  }

  castSpell(hero, slot) {
    if (!hero.alive) return false;
    const sp = WHEEL_E_SPELLS[slot];
    if (!sp || hero.spellCooldowns[slot] > 0) return false;
    hero.spellCooldowns[slot] = sp.cd;

    if (sp.id === 'recall') {
      hero.recallTimer = 3.5;
      if (hero.isPlayer) this.audio.playRecall();
      this.vfx.spawnRingBurst(hero.x, hero.z, 2.8, 0x38bdf8, 0.7);
    } else if (sp.id === 'regen') {
      const heal = hero.maxHp * 0.35;
      hero.hp = Math.min(hero.maxHp, hero.hp + heal);
      hero.mana = Math.min(hero.maxMana, hero.mana + hero.maxMana * 0.3);
      if (hero.stats) hero.stats.healingDone += heal;
      if (hero.isPlayer) {
        this.audio.playHeal();
        this._spawnFloat(hero.x, 3.2, hero.z, `+${Math.round(heal)}`, 'heal');
      }
      this.vfx.spawnRingBurst(hero.x, hero.z, 3.4, 0x34d399, 0.55);
    }
    this._refreshHeroBar(hero);
    return true;
  }

  _dealAreaDamage(attacker, x, z, radius, damage, colorHex, applySlow = false) {
    this.vfx.spawnRingBurst(x, z, radius, colorHex, 0.5);
    const targets = [
      ...this.heroes.filter((h) => h.alive && h.team !== attacker.team),
      ...this.minions.filter((m) => m.alive && m.team !== attacker.team),
      ...this.golems.filter((g) => g.alive),
      ...this.world.towers.filter((t) => t.alive && t.team !== attacker.team),
    ];
    const opp = attacker.team === 'blue' ? 'red' : 'blue';
    if (this.world.nexuses[opp].alive) targets.push(this.world.nexuses[opp]);

    targets.forEach((t) => {
      if (Math.hypot(t.x - x, t.z - z) <= radius + (t.radius || 0.9)) {
        this.applyDamage(t, damage, attacker, true);
        if (applySlow && t.kind === 'hero') t.slowTimer = 2.0;
      }
    });
  }

  _buildArrowMesh(colorHex, isGold = false) {
    let shaftMat = this._projMats.get(colorHex);
    if (!shaftMat) {
      shaftMat = new THREE.MeshBasicMaterial({ color: colorHex });
      this._projMats.set(colorHex, shaftMat);
    }
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(this._arrowShaftGeo, shaftMat);
    g.add(shaft);
    const head = new THREE.Mesh(this._arrowHeadGeo, isGold ? this._arrowTipGoldMat : this._arrowTipMat);
    g.add(head);
    const f1 = new THREE.Mesh(this._arrowFletchGeo, isGold ? this._arrowTipGoldMat : this._arrowFletchMat);
    g.add(f1);
    const f2 = new THREE.Mesh(this._arrowFletchGeo, isGold ? this._arrowTipGoldMat : this._arrowFletchMat);
    f2.rotation.y = Math.PI / 2;
    g.add(f2);
    return g;
  }

  spawnProjectile(cfg) {
    const dx = cfg.tx - cfg.x;
    const dy = cfg.ty - cfg.y;
    const dz = cfg.tz - cfg.z;
    const len = Math.max(0.001, Math.hypot(dx, dy, dz));
    const vx = (dx / len) * cfg.speed;
    const vy = (dy / len) * cfg.speed;
    const vz = (dz / len) * cfg.speed;
    let mat = this._projMats.get(cfg.color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: cfg.color });
      this._projMats.set(cfg.color, mat);
    }
    const isTracer = Boolean(cfg.isTracer);
    const isArrow = Boolean(cfg.isArrow);
    const mesh = isArrow
      ? this._buildArrowMesh(cfg.color, Boolean(cfg.isFullDraw))
      : new THREE.Mesh(isTracer ? this._tracerGeo : this._projGeo, mat);
    if (isTracer) {
      this._velVec.set(vx, vy, vz).normalize();
      mesh.quaternion.setFromUnitVectors(this._upVec, this._velVec);
      mesh.scale.set(cfg.radius || 0.055, Math.min(cfg.tracerLen || 2.6, 0.7), cfg.radius || 0.055);
    } else if (isArrow) {
      this._velVec.set(vx, vy, vz).normalize();
      mesh.quaternion.setFromUnitVectors(this._upVec, this._velVec);
      mesh.scale.setScalar(cfg.arrowScale || 1.0);
    } else {
      mesh.scale.setScalar(cfg.radius);
    }
    mesh.position.set(cfg.x, cfg.y, cfg.z);
    this.scene.add(mesh);

    this.projectiles.push({
      ...cfg,
      isTracer,
      isArrow,
      vx,
      vy,
      vz,
      traveled: 0,
      life: 1.05,
      mesh,
    });
  }

  _updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.homing && p.homing.alive) {
        const dx = p.homing.x - p.x;
        const hy = this.world.getGroundY(p.homing.x, p.homing.z);
        const dy = (hy + (p.homing.bodyHeight ? p.homing.bodyHeight * 0.55 : 1.2)) - p.y;
        const dz = p.homing.z - p.z;
        const l = Math.max(0.001, Math.hypot(dx, dy, dz));
        p.vx = (dx / l) * p.speed;
        p.vy = (dy / l) * p.speed;
        p.vz = (dz / l) * p.speed;
        if (p.isTracer || p.isArrow) {
          this._velVec.set(p.vx, p.vy, p.vz).normalize();
          p.mesh.quaternion.setFromUnitVectors(this._upVec, this._velVec);
        }
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.traveled += p.speed * dt;
      if (p.isTracer) {
        p.mesh.scale.y = Math.min(p.tracerLen || 2.6, p.traveled + 0.5);
      }
      p.mesh.position.set(p.x, p.y, p.z);

      let hit = null;
      const opp = p.team === 'blue' ? 'red' : 'blue';
      const candidates = [
        ...this.heroes.filter((h) => h.alive && h.team === opp),
        ...this.minions.filter((m) => m.alive && m.team === opp),
        ...this.golems.filter((g) => g.alive),
        ...this.world.towers.filter((t) => t.alive && t.team === opp),
      ];
      if (this.world.nexuses[opp].alive) candidates.push(this.world.nexuses[opp]);

      for (const c of candidates) {
        const rad = (c.radius || 1.0) + p.radius + 0.35;
        if (Math.hypot(c.x - p.x, c.z - p.z) <= rad) {
          const cy = this.world.getGroundY(c.x, c.z);
          const bodyH = c.bodyHeight || (c.kind === 'hero' ? 2.6 : c.kind === 'minion' ? 1.8 : 2.8);
          if (p.homing === c || (p.y >= cy - 0.55 && p.y <= cy + bodyH + 0.65)) {
            hit = c;
            break;
          }
        }
      }

      const hitGround = !hit && !p.homing && p.vy < -0.05 && p.y <= this.world.getGroundY(p.x, p.z) + 0.08;
      const stoppedByMax = Boolean((p.maxDist && p.traveled >= p.maxDist) || hitGround);
      if (hit || stoppedByMax || p.life <= 0) {
        if (hit) {
          if (p.owner && p.owner.stats && p.owner.kind === 'hero' && p.isBasic !== false && Math.abs(p.damage - p.owner.attackDamage) <= p.owner.attackDamage * 0.45) {
            p.owner.stats.basicHit += 1;
          }
          if (p.isTracer) {
            this.vfx.spawnBulletImpact(p.x, p.y, p.z, false);
          } else {
            this.vfx.spawnHitSparks(p.x, p.y, p.z, p.color, 5);
          }
          if (p.splashRadius > 0) {
            this._dealAreaDamage(p.owner, p.x, p.z, p.splashRadius, p.damage, p.color);
          } else {
            this.applyDamage(hit, p.damage, p.owner, Boolean(p.isFullDraw));
            if (p.isFullDraw && p.owner?.isPlayer) {
              this._spawnFloat(hit.x, (hit.bodyHeight || 2.0) + 1.5, hit.z, 'FULL DRAW!', 'crit');
            }
          }
        } else if (stoppedByMax && p.hitCover) {
          this.vfx.spawnBulletImpact(p.x, p.y, p.z, true);
        }
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  isKingVulnerable(kingTeam) {
    const activeLanes = getActiveLanes(this.mode);
    for (const lane of activeLanes) {
      const laneCastles = this.world.towers.filter((t) => t.lane === lane && t.initialTeam === kingTeam);
      if (laneCastles.length === 0) continue;
      // Lane is breached when zero of that team's castles in this lane remain standing under their control
      const standing = laneCastles.some((t) => t.alive && t.team === kingTeam);
      if (!standing) return true;
    }
    return false;
  }

  applyDamage(target, rawDmg, attacker, isSkill = false) {
    if (!target || !target.alive) return;
    let dmg = Math.max(1, Math.round(rawDmg));

    // Anti-backdoor & lane-progression rules (Mobile Legends / LoL style)
    if (target.isNexus) {
      if (!this.isKingVulnerable(target.team)) {
        if (attacker && attacker.isPlayer && (this.time - (target._wardMsgT || 0) > 0.95)) {
          target._wardMsgT = this.time;
          this._spawnFloat(target.x, 7.6, target.z, 'SHIELDED — BREAK A LANE!', 'info');
        }
        return;
      }
      if (attacker && Math.hypot(attacker.x - target.x, attacker.z - target.z) > target.range + 1.0) {
        if (attacker.isPlayer && (this.time - (target._rangeMsgT || 0) > 0.95)) {
          target._rangeMsgT = this.time;
          this._spawnFloat(target.x, 7.6, target.z, 'TOO FAR — ENTER COURTYARD!', 'info');
        }
        return;
      }
    }

    // Backdoor armor: -75% hero damage to Kings & Castles when no friendly minions are nearby
    if ((target.isNexus || target.turretOrigin) && attacker && attacker.kind === 'hero') {
      const hasMinions = this.minions.some(
        (m) => m.alive && m.team === attacker.team && Math.hypot(m.x - target.x, m.z - target.z) <= target.range + 4.0
      );
      if (!hasMinions) {
        dmg = Math.max(1, Math.round(dmg * 0.25));
        if (attacker.isPlayer && (this.time - (target._bdMsgT || 0) > 1.15)) {
          target._bdMsgT = this.time;
          this._spawnFloat(target.x, target.isNexus ? 7.6 : 10.5, target.z, 'ARMORED -75% (NEED MINIONS)', 'info');
        }
      }
    }

    if (target.kind === 'golem' && attacker && (attacker.kind === 'hero' || attacker.kind === 'minion')) {
      target.target = attacker;
    }

    // Tower aggro switch when a hero attacks an enemy hero inside tower range
    if (target.kind === 'hero' && attacker && attacker.kind === 'hero') {
      const protectorTowers = [...this.world.towers, this.world.nexuses[target.team]];
      protectorTowers.forEach((tw) => {
        if (tw.alive && Math.hypot(attacker.x - tw.x, attacker.z - tw.z) <= tw.range) {
          tw.target = attacker;
        }
      });
    }

    if (target.kind === 'hero') {
      target.recallTimer = 0; // taking damage interrupts Recall
      target.homeguardTimer = 0;
      if (attacker && attacker.kind === 'hero') target.cloudRide = null;
      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, dmg);
        target.shield -= absorbed;
        if (target.stats) target.stats.shieldAbsorbed += absorbed;
        dmg -= absorbed;
      }
      if (target.stats) target.stats.damageTaken += dmg;
      if (target.isPlayer && dmg > 0) {
        this.damageFlash = 0.28;
      }
    }

    if (attacker && attacker.kind === 'hero' && attacker.stats) {
      attacker.stats.totalDamage += dmg;
      if (target.kind === 'hero') attacker.stats.heroDamage += dmg;
      if (target.turretOrigin) attacker.stats.towerDamage += dmg;
    }

    target.hp -= dmg;

    if (attacker && attacker.isPlayer) {
      this.hitFlash = 0.14;
      this.audio.playHit();
      this._spawnFloat(
        target.x,
        (target.bodyHeight || 2.0) + 0.9,
        target.z,
        `${dmg}`,
        isSkill ? 'crit' : 'dmg'
      );
    } else if (target.isPlayer && dmg > 0) {
      this._spawnFloat(target.x, 2.9, target.z, `-${dmg}`, 'dmg-player');
    }

    // Structure HP bar sync
    if (target.turretOrigin) {
      target.bar.update(target.hp / target.maxHp, target.barColor, target.label);
    } else if (target.kind === 'hero') {
      this._refreshHeroBar(target);
    }

    if (target.hp <= 0) {
      target.hp = 0;
      this._handleDeath(target, attacker);
    }
  }

  _handleDeath(target, killer) {
    target.alive = false;
    const killerHero = killer && killer.kind === 'hero' ? killer : null;

    if (target.kind === 'minion') {
      const rewardGold = target.minionType === 'ranged' ? 34 : 28;
      if (killerHero) {
        this._grantReward(killerHero, rewardGold, 38);
        killerHero.minionKills += 1;
      }
      return;
    }

    if (target.kind === 'golem') {
      target.visual.root.visible = false;
      target.respawnTimer = target.isCyclops ? 90 : target.isMinor ? 40 : 55;
      if (killerHero) {
        if (killerHero.stats) killerHero.stats.jungleKills += 1;
        if (target.isCyclops) {
          // Cavern Cyclops blessing: permanent +220 Max HP, instant +45% HP & +40% Mana heal,
          // permanent +18% + 6 Strength (Attack Damage), plus 60s battle-might aura!
          killerHero.maxHp += 220;
          killerHero.hp = Math.min(killerHero.maxHp, killerHero.hp + Math.round(killerHero.maxHp * 0.45));
          killerHero.mana = Math.min(killerHero.maxMana, killerHero.mana + Math.round(killerHero.maxMana * 0.4));
          killerHero.attackDamage = Math.round(killerHero.attackDamage * 1.18 + 6);
          killerHero.buffTimer = Math.max(killerHero.buffTimer, 60);
          this._refreshHeroBar(killerHero);
          this._grantReward(killerHero, target.gold, target.xp);
          if (killerHero.isPlayer) {
            this.audio.playLevelUp();
            this._spawnFloat(killerHero.x, 3.6, killerHero.z, '+220 HP · +STRENGTH!', 'gold');
            this.showAnnouncer('CYCLOPS SLAIN! +HEALTH & STRENGTH!');
          } else {
            this.showAnnouncer(`${killerHero.name.split(' ')[0].toUpperCase()} SLEW THE CYCLOPS!`);
          }
        } else {
          if (!target.isMinor) killerHero.buffTimer = 45;
          this._grantReward(killerHero, target.gold, target.xp);
          if (killerHero.isPlayer) {
            this.showAnnouncer(target.isMinor ? `${target.name.toUpperCase()} SLAIN!` : `${target.name.toUpperCase()} SLAIN! +BUFF`);
          }
        }
      }
      this.vfx.spawnRingBurst(target.x, target.z, target.isCyclops ? 9.0 : target.isMinor ? 3.5 : 5.0, target.isCyclops ? 0xf43f5e : 0xfbbf24, target.isCyclops ? 1.05 : 0.7);
      return;
    }

    if (target.kind === 'hero') {
      target.deaths += 1;
      target.respawnTimer = 5 + target.level * 1.4;
      const oppTeam = target.team === 'blue' ? 'red' : 'blue';
      this.kills[oppTeam] += 1;
      if (killerHero) {
        killerHero.kills += 1;
        this._grantReward(killerHero, 180, 150);
        if (!this.firstBloodDone) {
          this.firstBloodDone = true;
          this.showAnnouncer(`FIRST BLOOD — ${killerHero.name.toUpperCase()}!`);
        } else {
          this.showAnnouncer(`${killerHero.name} SLAIN ${target.name}`);
        }
        if (killerHero.isPlayer) this.audio.playKill();
      } else {
        this.showAnnouncer(`${target.name} EXECUTED`);
      }
      this.vfx.spawnRingBurst(target.x, target.z, 4.0, target.team === 'blue' ? 0x38bdf8 : 0xf87171, 0.65);
      return;
    }

    if (target.isNexus) {
      target.crystal.visible = false;
      if (target.ring) target.ring.visible = false;
      if (target.wardDome) target.wardDome.visible = false;
      if (target.kingGroup) target.kingGroup.visible = false;
      if (target.guardsGroup) target.guardsGroup.visible = false;
      target.bar.sprite.visible = false;
      this.vfx.spawnRingBurst(target.x, target.z, 12, 0xfbbf24, 1.1);
      this.audio.playTowerDown();
      this._finishMatch(target.team === 'red');
      return;
    }

    // Lane castle demolished — begins collapsing, then rebuilds for the conquering camp!
    target.crystal.visible = false;
    if (target.archersGroup) target.archersGroup.visible = false;
    if (target.flagsGroup) target.flagsGroup.visible = false;
    target.rangeRingMat.opacity = 0;
    target.state = 'falling';
    target.stateTimer = 0;
    target.pendingTeam = target.team === 'blue' ? 'red' : 'blue';
    target.bar.sprite.visible = true;
    target.bar.update(0, target.pendingTeam === 'blue' ? '#38bdf8' : '#f87171', 'FALLING…');
    if (target.rubbleGroup) target.rubbleGroup.visible = true;
    this.vfx.spawnRingBurst(target.x, target.z, 8.5, 0xf97316, 0.95);
    this.audio.playTowerDown();
    if (killerHero) killerHero.towersDestroyed += 1;
    this.showAnnouncer(`${target.team === 'red' ? 'ENEMY' : 'ALLY'} CASTLE FALLING!`);
    this.heroes
      .filter((h) => h.team !== target.team)
      .forEach((h) => this._grantReward(h, 110, 90));
  }

  _grantReward(hero, gold, xp) {
    hero.gold += gold;
    hero.totalGold += gold;
    hero.xp += xp;
    if (hero.isPlayer) {
      this._spawnFloat(hero.x, 3.0, hero.z, `+${gold}g`, 'gold');
    }
    while (hero.xp >= hero.xpNext && hero.level < 15) {
      hero.xp -= hero.xpNext;
      hero.level += 1;
      hero.xpNext = Math.round(hero.xpNext * 1.28);
      hero.maxHp += hero.cls.hpPerLvl;
      hero.hp = Math.min(hero.maxHp, hero.hp + hero.cls.hpPerLvl + 40);
      hero.maxMana += hero.cls.manaPerLvl;
      hero.mana = Math.min(hero.maxMana, hero.mana + hero.cls.manaPerLvl);
      hero.attackDamage += hero.cls.atkPerLvl;
      if (hero.isPlayer) {
        this.audio.playLevelUp();
        this.vfx.spawnPillar(hero.x, hero.z, 1.8, 0xfde047, 0.75);
        this._spawnFloat(hero.x, 3.8, hero.z, `LEVEL ${hero.level}!`, 'info');
      }
    }
    this._refreshHeroBar(hero);
  }

  _refreshHeroBar(hero) {
    const color = hero.isPlayer ? '#34d399' : hero.team === 'blue' ? '#38bdf8' : '#f87171';
    hero.visual.bar.update(
      hero.hp / hero.maxHp,
      color,
      hero.shield / hero.maxHp,
      `L${hero.level} ${hero.name.split(' ')[0]}`
    );
  }

  _updateTowers(dt) {
    let playerTargeted = false;
    const all = [...this.world.towers, this.world.nexuses.blue, this.world.nexuses.red];
    for (const tw of all) {
      // Handle castle demolish -> rebuild -> capture animation lifecycle
      if (!tw.isNexus && tw.state === 'falling') {
        tw.stateTimer += dt;
        const p = Math.min(1, tw.stateTimer / 1.6);
        if (tw.castleRoot) {
          const shake = (1 - p) * 0.22 * Math.sin(tw.stateTimer * 48);
          tw.castleRoot.rotation.z = p * 0.42 + shake;
          tw.castleRoot.rotation.x = p * 0.16;
          tw.castleRoot.position.y = -p * 4.8;
          tw.castleRoot.scale.set(1 + p * 0.04, Math.max(0.18, 1 - p * 0.82), 1 + p * 0.04);
        }
        if (p >= 1) {
          tw.state = 'building';
          tw.stateTimer = 0;
          tw.team = tw.pendingTeam;
          if (tw.setTeamVisual) tw.setTeamVisual(tw.team);
          if (tw.castleRoot) {
            tw.castleRoot.rotation.set(0, 0, 0);
            tw.castleRoot.position.y = -4.2;
            tw.castleRoot.scale.set(0.88, 0.18, 0.88);
          }
          if (tw.scaffoldGroup) tw.scaffoldGroup.visible = true;
          this.vfx.spawnRingBurst(tw.x, tw.z, 6.0, tw.team === 'blue' ? 0x38bdf8 : 0xf87171, 0.7);
        }
        continue;
      }

      if (!tw.isNexus && tw.state === 'building') {
        tw.stateTimer += dt;
        const p = Math.min(1, tw.stateTimer / 6.5);
        const ease = 1 - Math.pow(1 - p, 2);
        if (tw.castleRoot) {
          tw.castleRoot.position.y = -4.2 * (1 - ease);
          tw.castleRoot.scale.set(0.88 + 0.12 * ease, 0.18 + 0.82 * ease, 0.88 + 0.12 * ease);
        }
        tw.hp = Math.round(tw.maxHp * p);
        tw.bar.update(p, tw.barColor, `BUILDING ${Math.round(p * 100)}%`);
        if (p >= 1) {
          tw.state = 'active';
          tw.alive = true;
          tw.hp = tw.maxHp;
          tw.cooldown = 0.45;
          tw.target = null;
          if (tw.castleRoot) {
            tw.castleRoot.position.set(0, 0, 0);
            tw.castleRoot.rotation.set(0, 0, 0);
            tw.castleRoot.scale.setScalar(1);
          }
          if (tw.scaffoldGroup) tw.scaffoldGroup.visible = false;
          if (tw.rubbleGroup) tw.rubbleGroup.visible = false;
          tw.crystal.visible = true;
          if (tw.archersGroup) tw.archersGroup.visible = true;
          if (tw.flagsGroup) tw.flagsGroup.visible = true;
          tw.rangeRingMat.color.setHex(tw.defaultColor);
          tw.rangeRingMat.opacity = 0.2;
          tw.bar.update(1, tw.barColor, tw.label);
          this.vfx.spawnRingBurst(tw.x, tw.z, 7.2, tw.team === 'blue' ? 0x38bdf8 : 0xf87171, 0.85);
          this.showAnnouncer(tw.team === 'blue' ? 'CASTLE CAPTURED & REBUILT!' : 'ENEMY REBUILT CASTLE!');
        }
        continue;
      }

      if (!tw.alive) continue;
      tw.cooldown = Math.max(0, tw.cooldown - dt);
      const opp = tw.team === 'blue' ? 'red' : 'blue';

      // Sync each King's Royal Ward dome & backdoor HP regeneration
      if (tw.isNexus) {
        const vulnerable = this.isKingVulnerable(tw.team);
        const wardOn = !vulnerable;
        if (tw.wardDome) tw.wardDome.visible = wardOn;
        if (tw.wardActive !== wardOn) {
          tw.wardActive = wardOn;
          if (!wardOn) {
            this.vfx.spawnRingBurst(tw.x, tw.z, 10.5, 0xfbbf24, 0.95);
            this.showAnnouncer(tw.team === 'red' ? 'ENEMY KING WARD BROKEN!' : 'YOUR KING WARD BROKEN!');
          } else {
            this.showAnnouncer(tw.team === 'red' ? 'ENEMY KING WARD RESTORED!' : 'YOUR KING WARD RESTORED!');
          }
        }
        // Unshielded King regenerates slowly if no enemy minions are pressing the courtyard
        if (vulnerable && tw.hp < tw.maxHp) {
          const oppMinionsNear = this.minions.some(
            (m) => m.alive && m.team === opp && Math.hypot(m.x - tw.x, m.z - tw.z) <= tw.range + 4.0
          );
          if (!oppMinionsNear) {
            tw.hp = Math.min(tw.maxHp, tw.hp + 18 * dt);
          }
        }
        tw.bar.update(
          tw.hp / tw.maxHp,
          wardOn ? '#fbbf24' : tw.barColor,
          wardOn ? `${tw.label} · WARDED` : tw.label
        );
      }

      // Clear target if dead or out of range
      if (tw.target && (!tw.target.alive || Math.hypot(tw.target.x - tw.x, tw.target.z - tw.z) > tw.range)) {
        tw.target = null;
      }

      // Priority: enemy minions first, then enemy heroes
      if (!tw.target) {
        let best = null;
        let bestD = tw.range;
        for (const m of this.minions) {
          if (!m.alive || m.team !== opp) continue;
          const d = Math.hypot(m.x - tw.x, m.z - tw.z);
          if (d <= bestD) {
            bestD = d;
            best = m;
          }
        }
        if (!best) {
          for (const h of this.heroes) {
            if (!h.alive || h.team !== opp) continue;
            const d = Math.hypot(h.x - tw.x, h.z - tw.z);
            if (d <= bestD) {
              bestD = d;
              best = h;
            }
          }
        }
        tw.target = best;
      }

      // Reset escalating heat stacks whenever target switches or drops
      if (!tw.target || tw.target !== tw.heatTarget || tw.target.kind !== 'hero') {
        tw.heatTarget = tw.target && tw.target.kind === 'hero' ? tw.target : null;
        tw.heatStacks = 0;
      }

      if (tw.target === this.player) {
        playerTargeted = true;
        tw.rangeRingMat.color.setHex(0xef4444);
        tw.rangeRingMat.opacity = 0.5;
      } else {
        tw.rangeRingMat.color.setHex(tw.defaultColor);
        tw.rangeRingMat.opacity = tw.isNexus ? 0.22 : 0.2;
      }

      if (tw.target && tw.cooldown <= 0) {
        tw.cooldown = tw.fireInterval;
        const tgtPos = new THREE.Vector3(tw.target.x, this.world.getGroundY(tw.target.x, tw.target.z) + 1.3, tw.target.z);
        let shotOrigin = tw.turretOrigin;
        if (!tw.isNexus && tw.archerOrigins && tw.archerOrigins.length) {
          shotOrigin = tw.archerOrigins[tw.archerShotIdx % tw.archerOrigins.length];
          tw.archerShotIdx = (tw.archerShotIdx + 1) % tw.archerOrigins.length;
        }
        // Escalating defense damage against champions (+40% per consecutive hit, up to 2.6×)
        let shotDmg = tw.damage;
        let beamRad = tw.isNexus ? 0.22 : 0.14;
        if (tw.target.kind === 'hero') {
          const mult = 1 + Math.min(4, tw.heatStacks || 0) * 0.4;
          shotDmg = Math.round(tw.damage * mult);
          beamRad += Math.min(4, tw.heatStacks || 0) * 0.035;
          tw.heatStacks = Math.min(4, (tw.heatStacks || 0) + 1);
        }
        const beamCol = (tw.target.kind === 'hero' && (tw.heatStacks || 0) >= 2)
          ? 0xf97316
          : (tw.team === 'blue' ? 0x38bdf8 : 0xf87171);
        this.vfx.spawnBeam(shotOrigin, tgtPos, beamCol, 0.16, beamRad);
        this.applyDamage(tw.target, shotDmg, tw, false);
        if (Math.hypot(this.player.x - tw.x, this.player.z - tw.z) < 22) {
          this.audio.playTowerShot();
        }
      }
    }
    this.dom.towerWarn.classList.toggle('hidden', !playerTargeted);
  }

  _isVisibleToBlue(entity) {
    if (!entity || !entity.alive) return false;
    if (entity.team === 'blue' || entity.isNexus || entity.turretOrigin) return true;

    const inBrush = entity.kind === 'hero' && entity.inBrush;
    for (const h of this.heroes) {
      if (!h.alive || h.team !== 'blue') continue;
      const d = Math.hypot(entity.x - h.x, entity.z - h.z);
      if (inBrush) {
        if (d <= 9.0) return true;
      } else if (d <= 46.0) {
        return true;
      }
    }
    for (const m of this.minions) {
      if (!m.alive || m.team !== 'blue') continue;
      const d = Math.hypot(entity.x - m.x, entity.z - m.z);
      if (inBrush) {
        if (d <= 9.0) return true;
      } else if (d <= 24.0) {
        return true;
      }
    }
    if (!inBrush) {
      for (const t of [...this.world.towers, this.world.nexuses.blue]) {
        if (!t.alive || t.team !== 'blue') continue;
        if (Math.hypot(entity.x - t.x, entity.z - t.z) <= 32.0) return true;
      }
    }
    return false;
  }

  _updateFogOfWar() {
    for (const h of this.heroes) {
      if (h.team !== 'blue') {
        h.visual.root.visible = h.alive && this._isVisibleToBlue(h);
      }
    }
    for (const m of this.minions) {
      if (m.team !== 'blue') {
        m.visual.root.visible = m.alive && this._isVisibleToBlue(m);
      }
    }
    for (const g of this.golems) {
      g.visual.root.visible = g.alive && this._isVisibleToBlue(g);
    }
  }

  performSwordSpinAttack(hero) {
    if (!hero || !hero.alive) return false;
    const rad = hero.cls.spinRadius || 9.2;
    const dmgMult = hero.cls.spinDmgMult || 2.8;
    const buffMult = hero.buffTimer > 0 ? 1.22 : 1.0;
    const dmg = hero.attackDamage * dmgMult * buffMult;
    hero.attackCooldown = Math.max(0.55, hero.attackInterval * 0.9);
    hero.spinAnimTimer = hero.cls.spinDuration || 0.48;
    hero.recallTimer = 0;
    hero.homeguardTimer = 0;
    hero.cloudRide = null;
    if (hero.stats) hero.stats.basicFired += 1;
    if (hero.isPlayer) {
      this.audio.playSpinAttack();
      this.fireKickTimer = 0.14;
      this.recoilPitch = Math.min(0.036, this.recoilPitch + 0.02);
      this._spawnFloat(hero.x, 3.6, hero.z, 'SPIN ATTACK!', 'crit');
    }
    this.vfx.spawnSwordSlashField(hero.x, hero.z, hero.yaw, rad, Math.PI * 2, 0xfde047, false, hero.spinAnimTimer);
    this.vfx.spawnRingBurst(hero.x, hero.z, rad * 1.05, 0xfbbf24, 0.45);
    this.vfx.spawnRingBurst(hero.x, hero.z, rad * 0.72, 0xfef08a, 0.35);

    let hitAny = false;
    for (const c of this._getCombatTargets(hero.team)) {
      const dist = Math.hypot(c.x - hero.x, c.z - hero.z);
      if (dist <= rad + (c.radius || 0.85)) {
        hitAny = true;
        this.vfx.spawnHitSparks(c.x, this.world.getGroundY(c.x, c.z) + 1.45, c.z, 0xfde047, 8);
        this.applyDamage(c, dmg, hero, true);
        if (c.kind === 'hero') c.slowTimer = Math.max(c.slowTimer, 1.2);
      }
    }
    if (hitAny && hero.stats) hero.stats.basicHit += 1;
    return true;
  }

  performSorcererMagicWaves(hero) {
    if (!hero || !hero.alive) return false;
    const rad = hero.cls.waveRadius || 11.5;
    const dmgMult = hero.cls.waveDmgMult || 1.85;
    const buffMult = hero.buffTimer > 0 ? 1.22 : 1.0;
    const dmg = hero.attackDamage * dmgMult * buffMult;
    hero.attackCooldown = Math.max(0.75, hero.attackInterval * 0.9);
    hero.magicWaveTimer = 0.65;
    hero.attackAnim = 1.0;
    hero.recallTimer = 0;
    hero.homeguardTimer = 0;
    hero.cloudRide = null;
    if (hero.stats) hero.stats.basicFired += 1;
    if (hero.isPlayer) {
      this.audio.playSpinAttack();
      this.fireKickTimer = 0.16;
      this.recoilPitch = Math.min(0.036, this.recoilPitch + 0.02);
      this._spawnFloat(hero.x, 3.8, hero.z, 'ARCANE WAVES!', 'crit');
    }
    // 3 concentric expanding violet-gold Arcane Magic Waves around the Sorcerer
    this.vfx.spawnRingBurst(hero.x, hero.z, rad * 1.08, 0xc084fc, 0.58);
    this.vfx.spawnRingBurst(hero.x, hero.z, rad * 0.76, 0xfde047, 0.44);
    this.vfx.spawnRingBurst(hero.x, hero.z, rad * 0.45, 0xf5d0fe, 0.30);
    this.vfx.spawnPillar(hero.x, hero.z, 2.2, 0xc084fc, 0.42);

    let hitAny = false;
    for (const c of this._getCombatTargets(hero.team)) {
      const dx = c.x - hero.x;
      const dz = c.z - hero.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= rad + (c.radius || 0.85)) {
        hitAny = true;
        this.vfx.spawnHitSparks(c.x, this.world.getGroundY(c.x, c.z) + 1.5, c.z, 0xe879f9, 7);
        this.applyDamage(c, dmg, hero, true);
        if (c.kind === 'hero' || c.kind === 'minion') {
          c.slowTimer = Math.max(c.slowTimer || 0, 1.4);
          // Gentle arcane wave knockback outward
          if (dist > 0.05) {
            const push = { x: c.x + (dx / dist) * 2.6, z: c.z + (dz / dist) * 2.6 };
            this.world.resolveCollision(push, c.radius || 0.8);
            c.x = push.x;
            c.z = push.z;
          }
        }
      }
    }
    if (hitAny && hero.stats) hero.stats.basicHit += 1;
    return true;
  }

  _getSwordAimYaw(hero) {
    const t = this.currentAimTarget;
    if (t && t.alive && Math.hypot(t.x - hero.x, t.z - hero.z) <= hero.attackRange + (t.radius || 0.9) + 2.6) {
      return { yaw: Math.atan2(-(t.x - hero.x), -(t.z - hero.z)), hasTarget: true };
    }
    return { yaw: this.camYaw, hasTarget: false };
  }

  _updateAimTarget() {
    const p = this.player;
    if (!p || !p.alive) {
      this.currentAimTarget = null;
      if (this.archerAimGuide) this.archerAimGuide.group.visible = false;
      return;
    }

    // Sorcerer (sniper): auto-target completely disabled — pure precision crosshair weapon!
    if (p.classId === 'sniper') {
      this.currentAimTarget = null;
      if (this.archerAimGuide) this.archerAimGuide.group.visible = false;
      return;
    }

    const fwd = this._getForwardVector(this.camYaw);
    const candidates = [
      ...this.heroes.filter((h) => h.alive && h.team === 'red' && this._isVisibleToBlue(h)),
      ...this.minions.filter((m) => m.alive && m.team === 'red' && this._isVisibleToBlue(m)),
      ...this.golems.filter((g) => g.alive && this._isVisibleToBlue(g)),
      ...this.world.towers.filter((t) => t.alive && t.team === 'red'),
    ];
    if (this.world.nexuses.red.alive) candidates.push(this.world.nexuses.red);

    let best = null;
    let bestScore = Infinity;

    for (const c of candidates) {
      const dx = c.x - p.x;
      const dz = c.z - p.z;
      const dist = Math.hypot(dx, dz);

      if (p.classId === 'auto') {
        // Arbalétrier: disable auto-target unless in VERY close combat (<= 11.5m)
        if (dist > 11.5) continue;
        const dot = (dx * fwd.x + dz * fwd.z) / Math.max(dist, 0.001);
        if (dot < 0.55) continue;
        const priorityBias = c.kind === 'hero' ? -4 : 0;
        const score = dist * (1.4 - dot) + priorityBias;
        if (score < bestScore) {
          bestScore = score;
          best = c;
        }
        continue;
      }

      if (p.classId === 'sword') {
        // Knight: 360° close-combat auto-target (turns to face enemies even behind you when attacking!)
        const meleeSnapRange = p.attackRange + (c.radius || 0.9) + 2.6;
        if (dist > meleeSnapRange) continue;
        const dot = (dx * fwd.x + dz * fwd.z) / Math.max(dist, 0.001);
        const frontBonus = dot > 0.25 ? -2.2 : 0;
        const priorityBias = (this.focusLock && c.kind === 'hero') ? -10 : (c.kind === 'hero' ? -3 : 0);
        const score = dist + frontBonus + priorityBias;
        if (score < bestScore) {
          bestScore = score;
          best = c;
        }
        continue;
      }

      const maxRange = this.focusLock ? p.attackRange + 8 : p.attackRange + 4;
      if (dist > maxRange) continue;

      const dot = (dx * fwd.x + dz * fwd.z) / Math.max(dist, 0.001);
      if (!this.focusLock && dot < (this.aimAssist ? 0.58 : 0.88)) continue;

      const priorityBias = this.focusLock && c.kind === 'hero' ? -18 : c.kind === 'hero' ? -4 : 0;
      const score = dist * (1.5 - dot) + priorityBias;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    this.currentAimTarget = best;

    // Keep Dawnblade's floor indicator locked onto the exact sword hit direction (zero 1-frame lag)
    if (p.classId === 'sword') {
      const sw = this._getSwordAimYaw(p);
      p.aimYaw = sw.yaw;
      p.swordHasTarget = sw.hasTarget;
      const mg = p.visual?.meleeGuide;
      if (mg) {
        let diff = p.aimYaw - p.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        mg.group.rotation.y = diff;
      }
    }

    // Floating semi-transparent 3D aiming arrow for Swift Archer (no tether line — floats at target or ahead!)
    if (this.archerAimGuide) {
      const ag = this.archerAimGuide;
      const showArrow = this.state === 'playing' && p.alive && p.classId === 'ranger' && !p.cloudRide;
      ag.group.visible = showArrow;
      if (showArrow) {
        const py = this.world.getGroundY(p.x, p.z);
        const tgt = this.currentAimTarget && this.currentAimTarget.alive ? this.currentAimTarget : null;
        const charge = p.bowCharging ? (p.bowCharge || 0) : 0;
        const fullCharge = p.bowCharging && charge >= 0.98;

        this._aimStart.set(p.x, py + 1.65, p.z);
        if (tgt) {
          const ty = this.world.getGroundY(tgt.x, tgt.z) + (tgt.bodyHeight ? tgt.bodyHeight * 0.58 : 1.35);
          const dx = tgt.x - p.x;
          const dy = ty - this._aimStart.y;
          const dz = tgt.z - p.z;
          const dist = Math.hypot(dx, dy, dz) || 1;
          // Tip hovers right in front of the auto-targeted enemy pointing straight into them
          const pad = Math.min(dist * 0.45, (tgt.radius || 0.9) + 0.55);
          const tipDist = Math.max(2.2, dist - pad);
          ag.group.position.set(
            this._aimStart.x + (dx / dist) * tipDist,
            this._aimStart.y + (dy / dist) * tipDist,
            this._aimStart.z + (dz / dist) * tipDist
          );
          this._aimEnd.set(tgt.x, ty, tgt.z);
          ag.group.lookAt(this._aimEnd);
        } else {
          // Hover smoothly further ahead (~14.5m) along true 3D camera aim (supports up/down pitch!)
          const hoverDist = 14.5 + charge * 4.5;
          const pt3d = this._getPlayerAimPoint3D(p, hoverDist);
          const next3d = this._getPlayerAimPoint3D(p, hoverDist + 4.5);
          ag.group.position.set(pt3d.x, Math.max(this.world.getGroundY(pt3d.x, pt3d.z) + 0.85, pt3d.y), pt3d.z);
          this._aimEnd.set(next3d.x, Math.max(this.world.getGroundY(next3d.x, next3d.z) + 0.85, next3d.y), next3d.z);
          ag.group.lookAt(this._aimEnd);
        }

        const scalePulse = fullCharge ? 1.18 : tgt ? 1.05 + Math.sin(this.time * 8) * 0.06 : 0.95;
        ag.group.scale.setScalar(scalePulse);
        ag.tipRing.visible = Boolean(tgt);

        // Color & opacity shift: cyan free-aim -> warm orange auto-locked -> bright gold at full bow draw
        const col = fullCharge ? 0xfde047 : tgt ? 0xfb923c : p.bowCharging ? 0x38bdf8 : 0x7dd3fc;
        const headCol = fullCharge ? 0xfef08a : tgt ? 0xfdba74 : 0xe0f2fe;
        ag.shaftMat.color.setHex(col);
        ag.fletchMat.color.setHex(col);
        ag.headMat.color.setHex(headCol);
        ag.ringMat.color.setHex(fullCharge ? 0xfde047 : 0xfb923c);
        ag.shaftMat.opacity = fullCharge ? 0.68 : tgt ? 0.58 : 0.42;
        ag.headMat.opacity = fullCharge ? 0.88 : tgt ? 0.8 : 0.62;
      }
    }

    // Show 3D aiming ring when dragging F wheel
    if (this.previewWheel && this.previewWheel.wheelId === 'F') {
      const s = p.cls.skills[this.previewWheel.slot];
      if (s && s.radius > 0) {
        const pt = s.range > 0 ? this._getAimPoint(p, s.range) : { x: p.x, z: p.z };
        this.vfx.showAimPreview(pt.x, pt.z, s.radius, 0xff8c1a);
      } else {
        this.vfx.hideAimPreview();
      }
    } else {
      this.vfx.hideAimPreview();
    }
  }

  _updatePlayer(dt) {
    const p = this.player;
    if (!p.alive) return;

    // Camera-relative movement: UP (-moveY) goes along camera forward
    const fwd = this._getForwardVector(this.camYaw);
    const right = { x: Math.cos(this.camYaw), z: -Math.sin(this.camYaw) };
    const mx = this.controls.moveX;
    const my = this.controls.moveY;

    // Compute live aim direction (toward target if in range, else camera forward)
    let aimDirX = fwd.x;
    let aimDirZ = fwd.z;
    let aimYaw = this.camYaw;
    const effRange = p.attackRange + (p.classId === 'sniper' && p.scopeTimer > 0 ? p.cls.centerSkill.rangeBonus : 0);
    const t = this.currentAimTarget;
    if (t && t.alive && Math.hypot(t.x - p.x, t.z - p.z) <= effRange + (t.radius || 0.9) + 1.8) {
      const dl = Math.max(0.001, Math.hypot(t.x - p.x, t.z - p.z));
      aimDirX = (t.x - p.x) / dl;
      aimDirZ = (t.z - p.z) / dl;
      aimYaw = Math.atan2(-aimDirX, -aimDirZ);
    }
    const isShooting = this.controls.isFiring() || p.bowCharging || p.fireAimTimer > 0;

    if (this.controls.moveMode !== 'idle') {
      p.recallTimer = 0; // moving cancels Recall
      if (p.cloudRide && this.controls.moveY > 0.7) p.cloudRide = null; // pull back hard to dismount
      if (!p.cloudRide && !p.chargeState) {
        const dirX = right.x * mx + fwd.x * -my;
        const dirZ = right.z * mx + fwd.z * -my;
        const dLen = Math.hypot(dirX, dirZ) || 1;
        const nx = dirX / dLen;
        const nz = dirZ / dLen;
        const isRun = this.controls.moveMode === 'run';
        const mv = this._computeShootMoveSpeed(p, isRun, nx, nz, aimDirX, aimDirZ, isShooting);
        const scale = isRun ? 1.0 : Math.min(1, this.controls.moveMagnitude / 0.56) * 0.85 + 0.15;
        const fbMult = p.fireballTimer > 0 ? p.cls.centerSkill.speedMult : 1;
        const scopeMult = (p.classId === 'sniper' && p.scopeTimer > 0) ? (p.cls.centerSkill.moveMult || 0.72) : 1;
        const spd = mv.baseSpeed * scale * fbMult * scopeMult * (p.homeguardTimer > 0 ? 1.24 : 1) * (p.hasteTimer > 0 ? 1.25 : 1) * (p.slowTimer > 0 ? 0.65 : 1);

        p.x += nx * spd * dt;
        p.z += nz * spd * dt;
        p.yaw = isShooting ? aimYaw : Math.atan2(-nx, -nz);
        p.isMoving = true;
        p.moveDirX = nx;
        p.moveDirZ = nz;
        p.moveRelDot = isShooting ? mv.dot : 1;
        p.animSpeed = spd;
        p.animMode = mv.effectiveMode;
      } else {
        p.isMoving = false;
        p.moveDirX = 0;
        p.moveDirZ = 0;
        p.moveRelDot = 1;
      }
    } else {
      if (isShooting) p.yaw = aimYaw;
      p.isMoving = false;
      p.moveDirX = 0;
      p.moveDirZ = 0;
      p.moveRelDot = 1;
      p.animSpeed = 0;
      p.animMode = 'idle';
    }

    if (p.classId === 'sword') {
      const sw = this._getSwordAimYaw(p);
      p.aimYaw = sw.yaw;
      p.swordHasTarget = sw.hasTarget;
    }

    if (p.classId === 'ranger') {
      const holdActive = this.controls.fireHeld || this.controls.keys.has('Space');
      if (holdActive && p.attackCooldown <= 0 && !p.cloudRide) {
        p.bowCharging = true;
        const prev = p.bowCharge;
        p.bowCharge = Math.min(1, p.bowCharge + dt / (p.cls.chargeTime || 0.85));
        if (prev < 1 && p.bowCharge >= 1 && !p.bowFullNotified) {
          p.bowFullNotified = true;
          this.audio.playBowReady();
        }
        p.aimYaw = aimYaw;
        p.yaw = aimYaw;
      } else if (p.bowCharging) {
        const releasedCharge = p.bowCharge;
        p.bowCharging = false;
        p.bowCharge = 0;
        p.bowFullNotified = false;
        this.controls.autoFireTimer = 0;
        this.tryBasicAttack(p, this.currentAimTarget, releasedCharge);
      } else if (this.controls.autoFireTimer > 0 && p.attackCooldown <= 0 && !p.cloudRide) {
        this.controls.autoFireTimer = 0;
        this.tryBasicAttack(p, this.currentAimTarget, 0);
      }
    } else if (p.classId === 'sword') {
      const holdActive = this.controls.fireHeld || this.controls.keys.has('Space');
      const chargeDur = p.cls.spinChargeTime || 3.0;
      if (holdActive && p.attackCooldown <= 0 && !p.cloudRide && !p.chargeState && p.spinAnimTimer <= 0) {
        p.swordCharging = true;
        const prev = p.swordCharge;
        p.swordCharge = Math.min(1, p.swordCharge + dt / chargeDur);
        if (prev < 1 && p.swordCharge >= 1 && !p.swordFullNotified) {
          p.swordFullNotified = true;
          this.audio.playSpinReady();
          this._spawnFloat(p.x, 3.4, p.z, 'SPIN READY!', 'info');
        }
      } else if (p.swordCharging) {
        const releasedCharge = p.swordCharge;
        p.swordCharging = false;
        p.swordCharge = 0;
        p.swordFullNotified = false;
        this.controls.autoFireTimer = 0;
        if (releasedCharge >= 1) {
          this.performSwordSpinAttack(p);
        } else if (releasedCharge < 0.4 / chargeDur) {
          // Quick tap performs a normal sword swing; holding stops attacking to charge
          this.tryBasicAttack(p, this.currentAimTarget);
        }
      } else if (this.controls.autoFireTimer > 0 && p.attackCooldown <= 0 && !p.cloudRide && p.spinAnimTimer <= 0) {
        this.controls.autoFireTimer = 0;
        this.tryBasicAttack(p, this.currentAimTarget);
      }
    } else if (p.classId === 'sniper') {
      const holdActive = this.controls.fireHeld || this.controls.keys.has('Space');
      const chargeDur = p.cls.waveChargeTime || 2.0;
      if (holdActive && p.attackCooldown <= 0 && !p.cloudRide && p.scopeTimer <= 0 && (p.magicWaveTimer || 0) <= 0) {
        p.magicCharging = true;
        const prev = p.magicCharge;
        p.magicCharge = Math.min(1, p.magicCharge + dt / chargeDur);
        if (prev < 1 && p.magicCharge >= 1 && !p.magicFullNotified) {
          p.magicFullNotified = true;
          this.audio.playSpinReady();
          this._spawnFloat(p.x, 3.6, p.z, 'ARCANE WAVE READY!', 'info');
        }
      } else if (p.magicCharging) {
        const releasedCharge = p.magicCharge;
        p.magicCharging = false;
        p.magicCharge = 0;
        p.magicFullNotified = false;
        this.controls.autoFireTimer = 0;
        if (releasedCharge >= 1) {
          this.performSorcererMagicWaves(p);
        } else if (releasedCharge < 0.45 / chargeDur) {
          // Quick tap fires the precise Sight Magic beam through the crosshair
          this.tryBasicAttack(p, null);
        }
      } else if (this.controls.isFiring()) {
        // Scoped shots or double-tap fire immediately
        this.tryBasicAttack(p, null);
      }
    } else if (this.controls.isFiring()) {
      this.tryBasicAttack(p, this.currentAimTarget);
    }
  }

  _updateHeroCommon(hero, dt) {
    hero.attackCooldown = Math.max(0, hero.attackCooldown - dt);
    hero.fireAimTimer = Math.max(0, hero.fireAimTimer - dt);
    hero.hasteTimer = Math.max(0, hero.hasteTimer - dt);
    hero.homeguardTimer = Math.max(0, hero.homeguardTimer - dt);
    hero.overdriveTimer = Math.max(0, hero.overdriveTimer - dt);
    hero.centerCooldown = Math.max(0, hero.centerCooldown - dt);
    hero.cloudCooldown = Math.max(0, hero.cloudCooldown - dt);
    hero.slowTimer = Math.max(0, hero.slowTimer - dt);
    hero.buffTimer = Math.max(0, hero.buffTimer - dt);

    // Reset bow/sword charge if hero dies or mounts a cloud
    if (hero.bowCharging && (!hero.alive || hero.cloudRide)) {
      hero.bowCharging = false;
      hero.bowCharge = 0;
      hero.bowFullNotified = false;
    }
    if (hero.swordCharging && (!hero.alive || hero.cloudRide || hero.chargeState)) {
      hero.swordCharging = false;
      hero.swordCharge = 0;
      hero.swordFullNotified = false;
    }
    if (hero.magicCharging && (!hero.alive || hero.cloudRide || hero.scopeTimer > 0)) {
      hero.magicCharging = false;
      hero.magicCharge = 0;
      hero.magicFullNotified = false;
    }
    if (hero.spinAnimTimer > 0) {
      hero.spinAnimTimer = Math.max(0, hero.spinAnimTimer - dt);
    }

    // Sniper Lens Scope duration expiration (only if finite duration configured)
    if (hero.scopeTimer > 0) {
      if (!hero.alive || hero.cloudRide) {
        hero.scopeTimer = 0;
      } else if (hero.cls.centerSkill.duration > 0) {
        hero.scopeTimer -= dt;
        if (hero.scopeTimer <= 0) {
          hero.scopeTimer = 0;
          hero.centerCooldown = hero.cls.centerSkill.cd > 0 ? hero.cls.centerSkill.cd * (1 - hero.cdr) : 0;
        }
      }
    }

    // Pyromancer Fireball Form touch-burn aura
    if (hero.alive && hero.fireballTimer > 0) {
      hero.fireballTimer -= dt;
      hero.fireballTick -= dt;
      if (hero.fireballTick <= 0) {
        const cs = hero.cls.centerSkill;
        hero.fireballTick = cs.tickInterval;
        const burnDmg = (cs.tickDmg + hero.level * 3) * (1 + hero.upgrades.blade * 0.14);
        for (const c of this._getCombatTargets(hero.team)) {
          if (Math.hypot(c.x - hero.x, c.z - hero.z) <= cs.radius + (c.radius || 0.85)) {
            this.vfx.spawnHitSparks(c.x, this.world.getGroundY(c.x, c.z) + 1.3, c.z, 0xf97316, 4);
            this.applyDamage(c, burnDmg, hero, true);
          }
        }
      }
      if (hero.fireballTimer <= 0) hero.fireballTimer = 0;
    }

    // Sword Knight active Charge motion
    if (hero.alive && hero.chargeState) {
      const ch = hero.chargeState;
      ch.timeLeft -= dt;
      hero.x += ch.dirX * ch.speed * dt;
      hero.z += ch.dirZ * ch.speed * dt;
      hero.yaw = Math.atan2(-ch.dirX, -ch.dirZ);
      for (const c of this._getCombatTargets(hero.team)) {
        if (ch.hitIds.has(c.id)) continue;
        if (Math.hypot(c.x - hero.x, c.z - hero.z) <= 3.6 + (c.radius || 0.85)) {
          ch.hitIds.add(c.id);
          this.vfx.spawnHitSparks(c.x, this.world.getGroundY(c.x, c.z) + 1.5, c.z, 0xfbbf24, 7);
          this.applyDamage(c, ch.damage, hero, true);
          if (c.kind === 'hero') c.slowTimer = Math.max(c.slowTimer, 1.4);
        }
      }
      if (ch.timeLeft <= 0) {
        this.vfx.spawnSwordSlashField(hero.x, hero.z, hero.yaw, 6.8, (150 * Math.PI) / 180, 0xfbbf24, false, 0.34);
        hero.chargeState = null;
      }
    }

    // Mid-game Aether Cloud glide
    if (hero.alive && hero.cloudRide) {
      const cr = hero.cloudRide;
      const wp = cr.path[cr.wpIndex];
      const dx = wp.x - hero.x;
      const dz = wp.z - hero.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4.5) {
        cr.wpIndex += 1;
        if (cr.wpIndex >= cr.path.length) {
          hero.cloudRide = null;
          this.vfx.spawnRingBurst(hero.x, hero.z, 3.8, 0x7dd3fc, 0.5);
        }
      } else {
        const spd = MAP_CONFIG.cloudSpeed;
        hero.x += (dx / dist) * spd * dt;
        hero.z += (dz / dist) * spd * dt;
        hero.yaw = Math.atan2(-dx, -dz);
      }
    }

    ['up', 'right', 'down', 'left'].forEach((k) => {
      hero.skillCooldowns[k] = Math.max(0, hero.skillCooldowns[k] - dt);
      hero.spellCooldowns[k] = Math.max(0, hero.spellCooldowns[k] - dt);
    });

    if (hero.shieldTimer > 0) {
      hero.shieldTimer -= dt;
      if (hero.shieldTimer <= 0) hero.shield = 0;
    }

    if (!hero.alive) {
      hero.respawnTimer -= dt;
      if (hero.respawnTimer <= 0) {
        const f = this.world.fountains[hero.team];
        const side = (hero.seed || 0) > 3 ? 1 : -1;
        hero.alive = true;
        hero.hp = hero.maxHp;
        hero.mana = hero.maxMana;
        hero.x = f.x + side * 6.0 + (Math.random() - 0.5) * 2.5;
        hero.z = f.z + side * 6.0 + (Math.random() - 0.5) * 2.5;
        hero.wpIndex = 1;
        hero._avoidNexusId = null;
        hero._unstuckTimer = 0;
        hero._stuckX = undefined;
        hero._stuckZ = undefined;
        this._refreshHeroBar(hero);
      }
      animateHeroMesh(hero, dt, this.time);
      return;
    }

    // Recall channeling
    if (hero.recallTimer > 0) {
      hero.recallTimer -= dt;
      if (hero.recallTimer <= 0) {
        const f = this.world.fountains[hero.team];
        hero.x = f.x;
        hero.z = f.z;
        this.vfx.spawnRingBurst(hero.x, hero.z, 3.8, 0x38bdf8, 0.7);
        if (hero.isPlayer) this.audio.playHeal();
      }
    }

    // Passive regen + fountain super regen + Homeguard exit haste
    const f = this.world.fountains[hero.team];
    const distF = Math.hypot(hero.x - f.x, hero.z - f.z);
    const inFountain = distF <= f.radius;
    if (distF <= 30) hero.homeguardTimer = 4.0;
    hero.hp = Math.min(hero.maxHp, hero.hp + (inFountain ? hero.maxHp * 0.24 : hero.hpRegen) * dt);
    hero.mana = Math.min(hero.maxMana, hero.mana + (inFountain ? hero.maxMana * 0.3 : hero.manaRegen) * dt);

    // Collisions & brush check
    const pos = { x: hero.x, z: hero.z };
    this.world.resolveCollision(pos, hero.radius);
    hero.x = pos.x;
    hero.z = pos.z;
    hero.inBrush = this.world.isInBrush(hero);

    // Update transform (grounded onto sculpted terrain & arched bridges)
    const gy = this.world.getGroundY(hero.x, hero.z);
    hero.y = gy;
    hero.visual.root.position.set(hero.x, gy, hero.z);
    hero.visual.root.rotation.y = hero.yaw;
    animateHeroMesh(hero, dt, this.time);
    this._refreshHeroBar(hero);
  }

  _updateCamera(dt) {
    if (!this.player) return;
    if (this.state === 'title') {
      // Orbit around the central plaza with golden-hour elevation panorama
      const ang = this.time * 0.14;
      const centerY = Math.max(0, this.world.getGroundY(0, 0)) + 2.0;
      const camY = this.customMap ? 32 : 28;
      this.camera.position.set(Math.cos(ang) * 58, camY, Math.sin(ang) * 58);
      this.camera.lookAt(0, centerY, 0);
      return;
    }

    const fwd = this._getForwardVector(this.camYaw);
    const right = { x: Math.cos(this.camYaw), z: -Math.sin(this.camYaw) };
    const isScoped = this.player.classId === 'sniper' && this.player.scopeTimer > 0 && this.player.alive;
    this.controls.setScopeSensMult(isScoped ? 0.38 : 1.0);
    const py = this.world.getGroundY(this.player.x, this.player.z);

    let targetPos;
    let lookAt;
    if (isScoped) {
      // First-person sniper optic view (player mesh hidden in entities.js)
      targetPos = new THREE.Vector3(
        this.player.x + fwd.x * 0.45,
        py + 2.2,
        this.player.z + fwd.z * 0.45
      );
      lookAt = new THREE.Vector3(
        this.player.x + fwd.x * 30,
        py + 2.2 - Math.sin(this.camPitch - 0.16) * 34 + Math.sin(this.recoilPitch) * 14,
        this.player.z + fwd.z * 30
      );
    } else {
      const isPortrait = window.innerHeight > window.innerWidth;
      const baseDist = isPortrait ? 8.6 : 7.4;
      const downExtra = Math.max(0, this.camPitch - 0.25);
      const dist = baseDist * (1 - downExtra * 0.34);
      const height = isPortrait ? 4.2 : 3.6;
      const shoulder = isPortrait ? 1.72 : 1.92;
      const lookFwd = Math.max(11.5, 16.5 - downExtra * 3.5);
      targetPos = new THREE.Vector3(
        this.player.x - fwd.x * dist + right.x * shoulder,
        py + height + Math.sin(this.camPitch) * 6.8,
        this.player.z - fwd.z * dist + right.z * shoulder
      );
      this.world.clampCameraPosition({ x: this.player.x, z: this.player.z }, targetPos);
      lookAt = new THREE.Vector3(
        this.player.x + fwd.x * lookFwd + right.x * (shoulder * 1.48),
        py + 2.75 - Math.sin(this.camPitch) * 12.2 + Math.sin(this.recoilPitch) * 6.0,
        this.player.z + fwd.z * lookFwd + right.z * (shoulder * 1.48)
      );
    }

    const smooth = dt >= 1 ? 1 : 1 - Math.exp(-(isScoped ? 24 : 12) * dt);
    this.camera.position.lerp(targetPos, smooth);
    this.camera.lookAt(lookAt);

    // Dynamic FOV boost for cloud ride, sniper scope, or sprinting on outer ring C
    const targetFov = isScoped
      ? this.player.cls.centerSkill.zoomFov
      : this.player.cloudRide
        ? 72
        : this.player.animMode === 'run'
          ? 66
          : 60;
    if (Math.abs(targetFov - this.currentFov) > 0.05) {
      this.currentFov += (targetFov - this.currentFov) * Math.min(1, dt * (isScoped ? 16 : 8));
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  _updateCloudPads(dt) {
    const unlocked = this.matchTime >= MAP_CONFIG.cloudUnlockTime;
    if (unlocked && !this.cloudsAnnounced) {
      this.cloudsAnnounced = true;
      this.showAnnouncer('✨ MAGIC PORTALS OPEN!');
      this.audio.playCloudRide();
    }

    this.world.cloudPads.forEach((cp) => {
      if (!unlocked) {
        const rem = Math.max(0, Math.ceil(MAP_CONFIG.cloudUnlockTime - this.matchTime));
        this.world.updateCloudPadLabel(cp, `PORTAL IN ${rem}s`, false);
        return;
      }
      if (cp.team === 'blue' && this.player && this.player.cloudCooldown > 0) {
        this.world.updateCloudPadLabel(cp, `PORTAL ${Math.ceil(this.player.cloudCooldown)}s`, false);
      } else {
        this.world.updateCloudPadLabel(cp, '✨ PORTAL READY', true);
      }

      for (const h of this.heroes) {
        if (!h.alive || h.team !== cp.team || h.cloudCooldown > 0) continue;
        if (Math.hypot(h.x - cp.x, h.z - cp.z) <= 4.4) {
          const dest = cp.path[cp.path.length - 1];
          const pColor = cp.team === 'blue' ? 0x60a5fa : 0xfb7185;
          this.vfx.spawnRingBurst(cp.x, cp.z, 4.5, pColor, 0.55);
          this.vfx.spawnPillar(cp.x, cp.z, 2.2, pColor, 0.55);
          h.x = dest.x;
          h.z = dest.z;
          h.cloudRide = null;
          h.hasteTimer = Math.max(h.hasteTimer, 2.2);
          h.cloudCooldown = MAP_CONFIG.cloudCooldown;
          this.vfx.spawnRingBurst(dest.x, dest.z, 4.8, pColor, 0.65);
          this.vfx.spawnPillar(dest.x, dest.z, 2.4, pColor, 0.65);
          if (h.isPlayer) {
            this.audio.playCloudRide();
            this._spawnFloat(h.x, 3.6, h.z, 'PORTAL WARP!', 'info');
          }
        }
      }
    });
  }

  _updateJunglePickups(dt) {
    this.world.healingShrines.forEach((sh) => {
      if (!sh.active) {
        sh.timer -= dt;
        if (sh.timer <= 0) sh.active = true;
        return;
      }
      for (const h of this.heroes) {
        if (!h.alive || h.hp >= h.maxHp * 0.99 && h.mana >= h.maxMana * 0.99) continue;
        if (Math.hypot(h.x - sh.x, h.z - sh.z) <= 4.2) {
          sh.active = false;
          sh.timer = 45;
          const heal = h.maxHp * 0.22;
          h.hp = Math.min(h.maxHp, h.hp + heal);
          h.mana = Math.min(h.maxMana, h.mana + h.maxMana * 0.25);
          if (h.stats) h.stats.healingDone += heal;
          this.vfx.spawnRingBurst(sh.x, sh.z, 4.2, 0x34d399, 0.5);
          if (h.isPlayer) {
            this.audio.playPickup();
            this._spawnFloat(h.x, 3.2, h.z, `+${Math.round(heal)} HP`, 'heal');
          }
          break;
        }
      }
    });

    this.world.speedPads.forEach((sp) => {
      if (!sp.active) {
        sp.timer -= dt;
        if (sp.timer <= 0) sp.active = true;
        return;
      }
      for (const h of this.heroes) {
        if (!h.alive) continue;
        if (Math.hypot(h.x - sp.x, h.z - sp.z) <= 4.5) {
          sp.active = false;
          sp.timer = 10;
          h.hasteTimer = Math.max(h.hasteTimer, 3.5);
          this.vfx.spawnRingBurst(sp.x, sp.z, 4.4, 0x22d3ee, 0.48);
          if (h.isPlayer) {
            this.audio.playPickup();
            this._spawnFloat(h.x, 3.2, h.z, 'WIND BOOST!', 'info');
          }
          break;
        }
      }
    });
  }

  _updateCompass() {
    const p = this.player;
    if (!p) return;
    const fwd = this._getForwardVector(this.camYaw);
    const right = { x: Math.cos(this.camYaw), z: -Math.sin(this.camYaw) };
    const tx = MAP_CONFIG.redBase.x - p.x;
    const tz = MAP_CONFIG.redBase.z - p.z;
    const dist = Math.round(Math.hypot(tx, tz));
    const localFwd = tx * fwd.x + tz * fwd.z;
    const localRight = tx * right.x + tz * right.z;
    const relRad = Math.atan2(localRight, localFwd);

    // Rotate Boussole dial needle toward Enemy Base (top-right / NE corner)
    this.dom.boussoleNeedle.style.transform = `rotate(${((relRad * 180) / Math.PI).toFixed(1)}deg)`;

    // World bearing label (N=0°, NE=45° toward +x,-z, E=90°)
    const deg = ((Math.atan2(fwd.x, -fwd.z) * 180) / Math.PI + 360) % 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const card = dirs[Math.round(deg / 45) % 8];
    this.dom.compassBearing.textContent = card;
    this.dom.compassDist.textContent = `NE · ${dist}m`;

    // Position Enemy Base & Mid pips smoothly along the horizontal ribbon
    const enemyOffset = Math.max(-44, Math.min(44, (relRad / (Math.PI * 0.7)) * 44));
    this.dom.compassPipEnemy.style.left = `${50 + enemyOffset}%`;
    const mx = 0 - p.x;
    const mz = 0 - p.z;
    const midRel = Math.atan2(mx * right.x + mz * right.z, mx * fwd.x + mz * fwd.z);
    const midOffset = Math.max(-44, Math.min(44, (midRel / (Math.PI * 0.7)) * 44));
    this.dom.compassPipMid.style.left = `${50 + midOffset}%`;
  }

  _spawnFloat(x, yOffset, z, text, kind = 'dmg') {
    const el = document.createElement('div');
    el.className = `float-num ${kind}`;
    el.textContent = text;
    this.dom.floatLayer.appendChild(el);
    this.floatingTexts.push({ x, y: this.world.getGroundY(x, z) + yOffset, z, vy: 2.2, age: 0, duration: 0.95, el });
  }

  _updateFloatingTexts(dt) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const v = this._floatVec;
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.age += dt;
      if (f.age >= f.duration) {
        f.el.remove();
        this.floatingTexts.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
      v.set(f.x, f.y, f.z).project(this.camera);
      if (v.z > 1) {
        f.el.style.opacity = '0';
        continue;
      }
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      f.el.style.transform = `translate(${sx.toFixed(0)}px, ${sy.toFixed(0)}px) translate(-50%, -50%)`;
      f.el.style.opacity = String(1 - f.age / f.duration);
    }
  }

  showAnnouncer(text) {
    this.dom.announcer.textContent = text;
    this.dom.announcer.classList.remove('hidden');
    this.announcerTimer = 2.6;
  }

  _setHudText(key, el, val) {
    if (!el || this._hudCache[key] === val) return;
    this._hudCache[key] = val;
    el.textContent = val;
  }

  _setHudWidth(key, el, val) {
    if (!el || this._hudCache[key] === val) return;
    this._hudCache[key] = val;
    el.style.width = val;
  }

  _setHudHeight(key, el, val) {
    if (!el || this._hudCache[key] === val) return;
    this._hudCache[key] = val;
    el.style.height = val;
  }

  _updateHud(dt = 0.016) {
    const p = this.player;
    if (!p) return;

    this._setHudText('sb', this.dom.scoreBlue, String(this.kills.blue));
    this._setHudText('sr', this.dom.scoreRed, String(this.kills.red));
    const mins = String(Math.floor(this.matchTime / 60)).padStart(2, '0');
    const secs = String(Math.floor(this.matchTime % 60)).padStart(2, '0');
    this._setHudText('tm', this.dom.timer, `${mins}:${secs}`);

    this._setHudText('lv', this.dom.level, `Lv ${p.level}`);
    this._setHudText('gd', this.dom.gold, `${Math.floor(p.gold)}g`);
    this._setHudText('kda', this.dom.kda, `${p.kills}/${p.deaths}/${p.assists}`);
    this._setHudWidth('hpf', this.dom.hpFill, `${((p.hp / p.maxHp) * 100).toFixed(1)}%`);
    this._setHudText('hpt', this.dom.hpText, `${Math.round(p.hp)}/${Math.round(p.maxHp)}`);
    this._setHudWidth('mpf', this.dom.mpFill, `${((p.mana / p.maxMana) * 100).toFixed(1)}%`);
    this._setHudText('mpt', this.dom.mpText, `${Math.round(p.mana)}/${Math.round(p.maxMana)}`);
    this._setHudWidth('xpf', this.dom.xpFill, `${((p.xp / p.xpNext) * 100).toFixed(1)}%`);

    // Pulse Armory gold dot on B button whenever an upgrade is affordable
    const canAfford = ['blade', 'boots', 'armor'].some((k) => p.gold >= getUpgradeCost(k, p.upgrades[k]));
    if (this._hudCache.bdot !== canAfford) {
      this._hudCache.bdot = canAfford;
      this.dom.btnBDot?.classList.toggle('hidden', !canAfford);
    }

    // Crosshair (class-specific; hidden for Sword Knight & Swift Archer who use 3D world aim guides)
    const chClass = p.classId;
    if (this._hudCache.chClass !== chClass) {
      this._hudCache.chClass = chClass;
      this.dom.crosshair.classList.toggle('ch-hidden', chClass === 'sword' || chClass === 'ranger');
      this.dom.crosshair.classList.toggle('ch-sniper', chClass === 'sniper');
      this.dom.crosshair.classList.toggle('ch-auto', chClass === 'auto');
      this.dom.crosshair.classList.toggle('ch-ranger', false);
    }
    const isScoped = p.classId === 'sniper' && p.scopeTimer > 0;
    if (this._hudCache.scoped !== isScoped) {
      this._hudCache.scoped = isScoped;
      this.dom.scopeOverlay.classList.toggle('hidden', !isScoped);
    }
    // Keep crosshair rock-steady at screen center (50%, 44%); over-the-shoulder framing keeps the character cleanly in the lower-left!
    if (this.dom.crosshair.style.left) {
      this.dom.crosshair.style.left = '';
      this.dom.crosshair.style.top = '';
    }
    const locked = Boolean(this.currentAimTarget);
    if (this._hudCache.chLock !== locked) {
      this._hudCache.chLock = locked;
      this.dom.crosshair.classList.toggle('locked', locked);
    }
    const hit = this.hitFlash > 0;
    if (this._hudCache.chHit !== hit) {
      this._hudCache.chHit = hit;
      this.dom.crosshair.classList.toggle('hit', hit);
    }
    const firingKick = this.fireKickTimer > 0;
    if (this._hudCache.chFire !== firingKick) {
      this._hudCache.chFire = firingKick;
      this.dom.crosshair.classList.toggle('firing', firingKick);
    }
    const bowCharging = Boolean(p.classId === 'ranger' && p.bowCharging);
    const swordCharging = Boolean(p.classId === 'sword' && p.swordCharging);
    const magicCharging = Boolean(p.classId === 'sniper' && p.magicCharging);
    const anyCharging = bowCharging || swordCharging || magicCharging;
    const chargeVal = bowCharging ? p.bowCharge : swordCharging ? p.swordCharge : magicCharging ? p.magicCharge : 0;
    const chargeFull = anyCharging && chargeVal >= (swordCharging || magicCharging ? 1.0 : 0.98);
    if (this._hudCache.bowCh !== anyCharging) {
      this._hudCache.bowCh = anyCharging;
      this.dom.crosshair.classList.toggle('charging', anyCharging);
      this.dom.bowChargeWrap?.classList.toggle('hidden', !anyCharging);
    }
    if (this._hudCache.bowFull !== chargeFull) {
      this._hudCache.bowFull = chargeFull;
      this.dom.crosshair.classList.toggle('charge-full', chargeFull);
      this.dom.bowChargeWrap?.classList.toggle('full', chargeFull);
    }
    if (anyCharging) {
      this._setHudWidth('bcf', this.dom.bowChargeFill, `${(chargeVal * 100).toFixed(0)}%`);
    }
    const dmgV = this.damageFlash > 0;
    if (this._hudCache.dmgV !== dmgV) {
      this._hudCache.dmgV = dmgV;
      this.dom.damageVignette.classList.toggle('active', dmgV);
    }

    // Center Signature Skill button (F) icon, label & live cooldown timer
    const cs = p.cls.centerSkill;
    const cCd = p.centerCooldown;
    const cActive = cs.id === 'scope' && p.scopeTimer > 0;
    this._setHudText('fi', this.dom.btnFIcon, cs.icon);
    this._setHudText('fn', this.dom.btnFName, cs.short);
    if (this._hudCache.fAct !== cActive) {
      this._hudCache.fAct = cActive;
      this.dom.btnF.classList.toggle('is-active-glow', cActive);
    }
    this._setHudHeight('fcf', this.dom.btnFCdFill, cCd > 0 && cs.cd > 0 ? `${Math.min(100, (cCd / cs.cd) * 100).toFixed(0)}%` : '0%');
    const cCdStr = cCd > 0 ? `${cCd.toFixed(1)}s` : '';
    this._setHudText('fct', this.dom.btnFCdText, cCdStr);
    if (this._hudCache.fch !== (cCd <= 0)) {
      this._hudCache.fch = cCd <= 0;
      this.dom.btnFCdText.classList.toggle('hidden', cCd <= 0);
    }

    // Always-visible 2-skill cooldown strip (up = Primary, left = Ultimate)
    ['up', 'left'].forEach((slot) => {
      const pill = this.dom.skillCdStrip.querySelector(`[data-cd="${slot}"]`);
      if (!pill) return;
      const s = p.cls.skills[slot];
      if (!s) return;
      const cd = p.skillCooldowns[slot];
      const maxCd = Math.max(0.1, s.cd * (1 - p.cdr));
      this._setHudText(`si-${slot}`, pill.querySelector('.scd-ico'), s.icon);
      this._setHudText(`st-${slot}`, pill.querySelector('.scd-txt'), cd > 0 ? `${cd.toFixed(1)}s` : 'RDY');
      this._setHudHeight(`sf-${slot}`, pill.querySelector('.scd-fill'), cd > 0 ? `${Math.min(100, (cd / maxCd) * 100).toFixed(0)}%` : '0%');
      pill.classList.toggle('on-cd', cd > 0);
      pill.classList.toggle('no-mana', cd <= 0 && p.mana < s.mana);
    });

    this._updateCompass();

    // Target bar
    const tgt = this.currentAimTarget;
    if (tgt && tgt.alive) {
      if (this._hudCache.tgtVis !== true) {
        this._hudCache.tgtVis = true;
        this.dom.targetBar.classList.remove('hidden');
      }
      this._setHudText('tn', this.dom.targetName, tgt.name || tgt.label || (tgt.kind === 'minion' ? 'Enemy Vassal' : 'Objective'));
      this._setHudWidth('thp', this.dom.targetHpFill, `${Math.max(0, (tgt.hp / tgt.maxHp) * 100).toFixed(1)}%`);
    } else if (this._hudCache.tgtVis !== false) {
      this._hudCache.tgtVis = false;
      this.dom.targetBar.classList.add('hidden');
    }

    // Respawn / Recall UI
    if (this._hudCache.dead !== !p.alive) {
      this._hudCache.dead = !p.alive;
      this.dom.respawnOverlay.classList.toggle('hidden', p.alive);
    }
    if (!p.alive) this._setHudText('rs', this.dom.respawnSec, String(Math.max(1, Math.ceil(p.respawnTimer))));

    const recalling = p.recallTimer > 0;
    if (this._hudCache.rec !== recalling) {
      this._hudCache.rec = recalling;
      this.dom.recallBanner.classList.toggle('hidden', !recalling);
    }
    if (recalling) {
      this._setHudWidth('rcf', this.dom.recallFill, `${(((3.5 - p.recallTimer) / 3.5) * 100).toFixed(0)}%`);
    }

    // Record player breadcrumb trail for the minimap (clears on teleports/respawns)
    if (p.alive) {
      this._trailTimer -= dt;
      if (this._trailTimer <= 0) {
        this._trailTimer = 0.45;
        const last = this.playerTrail[this.playerTrail.length - 1];
        if (!last) {
          this.playerTrail.push({ x: p.x, z: p.z });
        } else {
          const moved = Math.hypot(p.x - last.x, p.z - last.z);
          if (moved > 32) {
            // Reset trail cleanly after recall/portal warp/respawn
            this.playerTrail = [{ x: p.x, z: p.z }];
          } else if (moved >= 3.0) {
            this.playerTrail.push({ x: p.x, z: p.z });
            if (this.playerTrail.length > 56) this.playerTrail.shift();
          }
        }
      }
    }

    // Throttle minimap canvas redraw to 10 Hz
    if (this.showMinimap) {
      this._mmTimer -= dt;
      if (this._mmTimer <= 0) {
        this._mmTimer = 0.1;
        this._renderMinimap();
      }
    }
  }

  _renderMinimap() {
    const ctx = this.mmCtx;
    const S = this.dom.minimap.width;
    const u = S / 160; // scale factor relative to legacy 160px canvas
    const w2m = (v) => ((v + MAP_CONFIG.half) / MAP_CONFIG.size) * S;

    if (this.world.minimapBg) {
      ctx.drawImage(this.world.minimapBg, 0, 0, S, S);
    } else {
      ctx.fillStyle = '#0f2d1f';
      ctx.fillRect(0, 0, S, S);

      // River
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 7 * u;
      ctx.beginPath();
      ctx.moveTo(w2m(-232), w2m(-232));
      ctx.lineTo(w2m(232), w2m(232));
      ctx.stroke();

      // Lanes
      ctx.strokeStyle = '#b9a377';
      ctx.lineWidth = 6.5 * u;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      Object.values(MAP_CONFIG.lanes).forEach((pts) => {
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(w2m(pt.x), w2m(pt.z));
          else ctx.lineTo(w2m(pt.x), w2m(pt.z));
        });
        ctx.stroke();
      });

      // Jungle cliff blocks & citadel walls in dark relief
      ctx.fillStyle = 'rgba(15, 23, 32, 0.88)';
      MAP_CONFIG.obstacles.forEach((o) => {
        const rw = (o.w / MAP_CONFIG.size) * S;
        const rd = (o.d / MAP_CONFIG.size) * S;
        ctx.fillRect(w2m(o.x - o.w / 2), w2m(o.z - o.d / 2), rw, rd);
      });
      ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
      MAP_CONFIG.citadelWalls.forEach((w) => {
        const rw = Math.max(2 * u, (w.w / MAP_CONFIG.size) * S);
        const rd = Math.max(2 * u, (w.d / MAP_CONFIG.size) * S);
        ctx.fillRect(w2m(w.x - w.w / 2), w2m(w.z - w.d / 2), rw, rd);
      });
    }

    // Subtle dark vignette for crisp icon contrast
    ctx.fillStyle = 'rgba(4, 10, 18, 0.14)';
    ctx.fillRect(0, 0, S, S);

    // Subtle friendly hero vision circles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    this.heroes.forEach((h) => {
      if (!h.alive || h.team !== 'blue') return;
      ctx.beginPath();
      ctx.arc(w2m(h.x), w2m(h.z), (46 / MAP_CONFIG.size) * S, 0, Math.PI * 2);
      ctx.fill();
    });

    // Stealth hiding bushes (subtle emerald pips so ambush routes read clearly)
    ctx.fillStyle = 'rgba(34, 197, 94, 0.42)';
    for (const b of MAP_CONFIG.brushes) {
      ctx.beginPath();
      ctx.arc(w2m(b.x), w2m(b.z), Math.max(1.8 * u, (b.r / MAP_CONFIG.size) * S * 0.9), 0, Math.PI * 2);
      ctx.fill();
    }

    // Player movement path trace (fading glowing trail)
    if (this.playerTrail.length >= 2) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const n = this.playerTrail.length;
      for (let i = 1; i < n; i++) {
        const a = this.playerTrail[i - 1];
        const b = this.playerTrail[i];
        const frac = i / n;
        ctx.strokeStyle = `rgba(253, 224, 71, ${(0.18 + frac * 0.65).toFixed(2)})`;
        ctx.lineWidth = (1.1 + frac * 1.6) * u;
        ctx.beginPath();
        ctx.moveTo(w2m(a.x), w2m(a.z));
        ctx.lineTo(w2m(b.x), w2m(b.z));
        ctx.stroke();
      }
      if (this.player && this.player.alive) {
        const last = this.playerTrail[n - 1];
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 2.6 * u;
        ctx.beginPath();
        ctx.moveTo(w2m(last.x), w2m(last.z));
        ctx.lineTo(w2m(this.player.x), w2m(this.player.z));
        ctx.stroke();
      }
    }

    const drawDot = (x, z, r, fill, stroke = '', lw = 1.4) => {
      ctx.beginPath();
      ctx.arc(w2m(x), w2m(z), r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw * u;
        ctx.stroke();
      }
    };

    const drawDiamond = (x, z, r, fill, stroke = '', lw = 1.4) => {
      const mx = w2m(x);
      const mz = w2m(z);
      ctx.beginPath();
      ctx.moveTo(mx, mz - r);
      ctx.lineTo(mx + r, mz);
      ctx.lineTo(mx, mz + r);
      ctx.lineTo(mx - r, mz);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw * u;
        ctx.stroke();
      }
    };

    // Lane Castles (tourelles) — bold camp-colored square keep icons
    const pulse = 0.5 + 0.5 * Math.sin(this.matchTime * 6.5);
    this.world.towers.forEach((t) => {
      const mx = w2m(t.x);
      const mz = w2m(t.z);
      const isBlue = t.team === 'blue';
      const fill = isBlue ? '#0ea5e9' : '#ef4444';
      const hs = 3.9 * u;
      if (t.alive) {
        ctx.fillStyle = '#090f1a';
        ctx.fillRect(mx - hs - 1.0 * u, mz - hs - 1.0 * u, (hs + 1.0 * u) * 2, (hs + 1.0 * u) * 2);
        ctx.fillStyle = fill;
        ctx.fillRect(mx - hs, mz - hs, hs * 2, hs * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx - hs * 0.36, mz - hs * 0.36, hs * 0.72, hs * 0.72);
      } else if (t.state === 'building' || t.state === 'falling') {
        const ringR = (5.0 + pulse * 1.8) * u;
        ctx.strokeStyle = t.state === 'building' ? '#fbbf24' : '#f97316';
        ctx.lineWidth = 1.8 * u;
        ctx.beginPath();
        ctx.arc(mx, mz, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = fill;
        ctx.fillRect(mx - hs * 0.75, mz - hs * 0.75, hs * 1.5, hs * 1.5);
      }
    });

    // Base Kings (large bold diamond beacons)
    if (this.world.nexuses.blue.alive) drawDiamond(MAP_CONFIG.blueBase.x, MAP_CONFIG.blueBase.z, 7.2 * u, '#0284c7', '#fef08a', 1.8);
    if (this.world.nexuses.red.alive) drawDiamond(MAP_CONFIG.redBase.x, MAP_CONFIG.redBase.z, 7.2 * u, '#dc2626', '#fef08a', 1.8);

    // Big Jungle Monsters / Ogres & Cavern Cyclops (always marked on minimap so the cave is easy to find!)
    if (MAP_CONFIG.cyclopsCave) {
      const cv = MAP_CONFIG.cyclopsCave;
      const cx = w2m(cv.x);
      const cz = w2m(cv.z);
      const cyc = this.golems.find((g) => g.isCyclops);
      ctx.beginPath();
      ctx.arc(cx, cz, 6.2 * u, Math.PI, 0);
      ctx.lineTo(cx + 6.2 * u, cz + 3.8 * u);
      ctx.lineTo(cx - 6.2 * u, cz + 3.8 * u);
      ctx.closePath();
      ctx.fillStyle = cyc && cyc.alive ? '#4c0519' : 'rgba(30, 41, 59, 0.8)';
      ctx.fill();
      ctx.strokeStyle = cyc && cyc.alive ? '#fb7185' : '#94a3b8';
      ctx.lineWidth = 1.4 * u;
      ctx.stroke();
      if (cyc && cyc.alive) {
        // Glowing single Cyclops eye inside the cave arch!
        ctx.beginPath();
        ctx.arc(cx, cz + 0.2 * u, 2.7 * u, 0, Math.PI * 2);
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cz + 0.2 * u, 1.3 * u, 0, Math.PI * 2);
        ctx.fillStyle = '#e11d48';
        ctx.fill();
      }
    }
    this.golems.forEach((g) => {
      if (!g.alive || g.isCyclops) return;
      if (g.isEpic) {
        drawDiamond(g.x, g.z, 4.8 * u, '#fde047', '#0f172a', 1.5);
      } else if (this._isVisibleToBlue(g)) {
        drawDiamond(g.x, g.z, (g.isMinor ? 2.5 : 3.7) * u, '#fb923c', '#0f172a', 1.2);
      }
    });

    // Minions (friendly or currently spotted enemies)
    this.minions.forEach((m) => {
      if (!m.alive) return;
      if (m.team === 'blue' || this._isVisibleToBlue(m)) {
        drawDot(m.x, m.z, 1.45 * u, m.team === 'blue' ? '#93c5fd' : '#fca5a5');
      }
    });

    // Heroes (spotted big enemies get pulsing ring + role initial!)
    const roleChar = { sword: 'K', auto: 'C', sniper: 'M', ranger: 'A' };
    ctx.font = `900 ${Math.round(5.6 * u)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    this.heroes.forEach((h) => {
      if (!h.alive || h.isPlayer) return;
      if (h.team === 'red' && !this._isVisibleToBlue(h)) return;
      const mx = w2m(h.x);
      const mz = w2m(h.z);
      if (h.team === 'red') {
        ctx.strokeStyle = `rgba(248, 113, 113, ${(0.45 + pulse * 0.5).toFixed(2)})`;
        ctx.lineWidth = 1.8 * u;
        ctx.beginPath();
        ctx.arc(mx, mz, (6.2 + pulse * 2.2) * u, 0, Math.PI * 2);
        ctx.stroke();
        drawDot(h.x, h.z, 4.7 * u, '#dc2626', '#ffffff', 1.4);
      } else {
        drawDot(h.x, h.z, 4.0 * u, '#38bdf8', '#090f1a', 1.2);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillText(roleChar[h.classId] || '?', mx, mz + 0.3 * u);
    });

    // Player camera FOV cone + crisp directional arrow showing exact facing & position
    if (this.player) {
      const px = w2m(this.player.x);
      const pz = w2m(this.player.z);
      const fwd = this._getForwardVector(this.camYaw);
      const ang = Math.atan2(fwd.z, fwd.x);
      const coneR = 27 * u;
      const grad = ctx.createRadialGradient(px, pz, 2 * u, px, pz, coneR);
      grad.addColorStop(0, 'rgba(253, 224, 71, 0.52)');
      grad.addColorStop(1, 'rgba(253, 224, 71, 0.04)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(px, pz);
      ctx.arc(px, pz, coneR, ang - 0.52, ang + 0.52);
      ctx.closePath();
      ctx.fill();

      // Crisp player chevron pointing along camera look direction
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(6.6 * u, 0);
      ctx.lineTo(-4.6 * u, -4.6 * u);
      ctx.lineTo(-2.4 * u, 0);
      ctx.lineTo(-4.6 * u, 4.6 * u);
      ctx.closePath();
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.strokeStyle = '#090f1a';
      ctx.lineWidth = 1.6 * u;
      ctx.stroke();
      ctx.restore();
    }
  }

  _renderShop() {
    if (!this.player) return;
    this.dom.shopGold.textContent = `${Math.floor(this.player.gold)}g`;
    this.dom.shopList.innerHTML = '';
    ['up', 'right', 'down'].forEach((slot) => {
      const a = WHEEL_G_ACTIONS[slot];
      const tier = this.player.upgrades[a.id];
      const cost = getUpgradeCost(a.id, tier);
      const maxed = tier >= a.maxTier;
      const row = document.createElement('div');
      row.className = 'shop-item';
      row.innerHTML = `
        <span class="shop-icon">${a.icon}</span>
        <div class="shop-info">
          <strong>${a.name} (Tier ${tier}/${a.maxTier})</strong>
          <small>${a.bonus}</small>
        </div>
        <button class="shop-buy" ${maxed || this.player.gold < cost ? 'disabled' : ''}>${maxed ? 'MAX' : `${cost}g`}</button>
      `;
      row.querySelector('button').addEventListener('click', () => this.buyUpgrade(this.player, a.id, false));
      this.dom.shopList.appendChild(row);
    });
  }

  _renderScoreboard() {
    const rows = this.heroes
      .map(
        (h) => `
      <tr class="team-${h.team} ${h.isPlayer ? 'is-player' : ''}">
        <td>${h.cls.icon} ${h.name}</td>
        <td>${h.level}</td>
        <td>${h.kills}/${h.deaths}/${h.assists}</td>
        <td>${h.minionKills}</td>
        <td>${Math.floor(h.totalGold)}g</td>
      </tr>`
      )
      .join('');
    this.dom.scoreWrap.innerHTML = `
      <table class="score-table">
        <thead><tr><th>Hero</th><th>Lv</th><th>K/D/A</th><th>CS</th><th>Gold</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  _renderBalanceTab() {
    const liveRows = this.stats.buildMatchRows(this, null);
    const roleRows = this.stats.getRoleSummary();
    this.dom.balanceNote.textContent = `Matches recorded: ${this.stats.getMatchCount()} · Flags roles > ±18% vs mean DPM`;

    this.dom.balanceLiveWrap.innerHTML = `
      <table class="score-table">
        <thead><tr><th>Hero</th><th>Dmg</th><th>DPM</th><th>Taken</th><th>Acc%</th><th>Ctr</th></tr></thead>
        <tbody>${liveRows.map((r) => `
          <tr class="team-${r.team} ${r.isPlayer ? 'is-player' : ''}">
            <td>${r.role.toUpperCase()}</td>
            <td>${r.heroDamage}</td>
            <td>${r.dpm}</td>
            <td>${r.damageTaken}</td>
            <td>${r.accuracyPct}%</td>
            <td>${r.centerUses}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    `;

    const badge = (flag) => {
      const cls = flag === 'STRONG' ? 'bal-strong' : flag === 'WEAK' ? 'bal-weak' : flag === 'BALANCED' ? 'bal-ok' : 'bal-none';
      return `<span class="bal-badge ${cls}">${flag}</span>`;
    };
    this.dom.balanceRoleWrap.innerHTML = `
      <table class="score-table">
        <thead><tr><th>Role</th><th>G</th><th>WR%</th><th>AvgDPM</th><th>Δ%</th><th>Status</th></tr></thead>
        <tbody>${roleRows.map((s) => `
          <tr>
            <td><strong>${s.role.toUpperCase()}</strong></td>
            <td>${s.games}</td>
            <td>${s.winRate}%</td>
            <td>${s.avgDpm}</td>
            <td>${s.deltaPct > 0 ? '+' : ''}${s.deltaPct}%</td>
            <td>${badge(s.flag)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  _finishMatch(playerWon) {
    this.state = 'gameover';
    this.controls.setEnabled(false);
    const winner = playerWon ? 'blue' : 'red';
    const matchRows = this.stats.recordMatch(this, winner, false);
    if (playerWon) this.audio.playVictory();
    else this.audio.playDefeat();
    this.dom.goTitle.textContent = playerWon ? 'VICTORY' : 'DEFEAT';
    this.dom.goTitle.className = `go-title ${playerWon ? 'victory' : 'defeat'}`;
    const p = this.player;
    const mins = String(Math.floor(this.matchTime / 60)).padStart(2, '0');
    const secs = String(Math.floor(this.matchTime % 60)).padStart(2, '0');
    this.dom.goStats.innerHTML = `
      <div class="go-stat"><span>K / D / A</span><strong>${p.kills} / ${p.deaths} / ${p.assists}</strong></div>
      <div class="go-stat"><span>Hero Damage</span><strong>${Math.round(p.stats?.heroDamage || 0)}</strong></div>
      <div class="go-stat"><span>Towers Destroyed</span><strong>${p.towersDestroyed}</strong></div>
      <div class="go-stat"><span>Duration</span><strong>${mins}:${secs}</strong></div>
    `;
    this.dom.goBalanceWrap.innerHTML = `
      <table class="score-table">
        <thead><tr><th>Role</th><th>K/D</th><th>Dmg</th><th>DPM</th><th>Acc%</th></tr></thead>
        <tbody>${matchRows.map((r) => `
          <tr class="team-${r.team} ${r.isPlayer ? 'is-player' : ''}">
            <td>${r.role.toUpperCase()}</td>
            <td>${r.kills}/${r.deaths}</td>
            <td>${r.heroDamage}</td>
            <td>${r.dpm}</td>
            <td>${r.accuracyPct}%</td>
          </tr>`).join('')}
        </tbody>
      </table>
    `;
    this.dom.gameoverModal.classList.remove('hidden');
  }

  _tick(dt) {
    this.time += dt;
    this.world.updateWorld(dt, this.time, this.player);

    if (this.state === 'playing') {
      this.matchTime += dt;
      this.hitFlash = Math.max(0, this.hitFlash - dt);
      this.damageFlash = Math.max(0, this.damageFlash - dt);
      this.fireKickTimer = Math.max(0, this.fireKickTimer - dt);
      this.recoilPitch *= Math.exp(-14 * dt);
      if (this.recoilPitch < 0.0002) this.recoilPitch = 0;

      if (this.announcerTimer > 0) {
        this.announcerTimer -= dt;
        if (this.announcerTimer <= 0) this.dom.announcer.classList.add('hidden');
      }

      this.controls.update(dt);
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.waveTimer = 28.0;
        spawnMinionWave(this);
      }

      this._updatePlayer(dt);
      for (const h of this.heroes) {
        if (!h.isPlayer) updateAiHero(this, h, dt);
        this._updateHeroCommon(h, dt);
      }
      updateMinions(this, dt);
      updateJungleGolems(this, dt, this.time);
      this._updateCloudPads(dt);
      this._updateJunglePickups(dt);
      this._updateTowers(dt);
      this._updateProjectiles(dt);
      this._updateFogOfWar();
      this._updateAimTarget();
      this.vfx.update(dt);
      this._updateFloatingTexts(dt);
      this._updateHud(dt);
    }

    this._updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }

  _startLoop() {
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      this._tick(dt);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  _exposeDebug() {
    window.__VAELOR__ = {
      getState: () => ({
        state: this.state,
        mode: this.mode,
        hero: this.selectedHero,
        matchTime: this.matchTime,
        mapSize: MAP_CONFIG.size,
        kills: { ...this.kills },
        moveMode: this.controls.moveMode,
        playerPos: this.player ? { x: +this.player.x.toFixed(2), z: +this.player.z.toFixed(2) } : null,
        playerHp: this.player ? Math.round(this.player.hp) : 0,
        projectiles: this.projectiles.length,
        minions: this.minions.length,
        towersAlive: this.world.towers.filter((t) => t.alive).length,
      }),
      openWheel: (id, slot) => this.controls.simulateWheelOpen(id, slot),
      closeWheel: () => this.controls.simulateWheelClose(),
      startMatch: () => this.startMatch(),
      getBalanceReport: () => ({
        live: this.stats.buildMatchRows(this, null),
        roles: this.stats.getRoleSummary(),
      }),
    };
  }
}

async function boot() {
  let customMap = null;
  try {
    const res = await fetch('/vaelor/data/custom-map.json?v=8');
    if (res.ok) {
      const parsed = await res.json();
      if (parsed && parsed.format === 'vaelor-map-v1') customMap = parsed;
    }
  } catch {
    customMap = null;
  }
  window.__VAELOR_GAME__ = new VaelorGame(customMap);
}

boot();
