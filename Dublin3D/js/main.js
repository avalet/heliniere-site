import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DinoAudio } from './audio.js?v=32';
import { GoogleTRex } from './trex.js?v=32';
import { SantaSleigh } from './santa.js?v=36';
import { SantaDeliveryGame } from './santa_game.js?v=37';
import { TrexDiscoveryGame } from './trex_game.js?v=36';
import { DublinCrowdManager } from './npcs.js?v=38';
import { CityStreamingManager } from './streaming.js?v=37';
import { DublinPhysicsWorld } from './physics.js?v=37';
import { BreakableTreeManager } from './trees.js?v=38';
import { DublinCityDetails } from './details.js?v=38';
import { DublinRoadDetails } from './roads.js?v=36';
import { DublinWaterManager } from './water.js?v=36';
import { DublinCloudManager } from './clouds.js?v=36';
import { DublinAtmosphere } from './atmosphere.js?v=37';
import { DublinPostFX } from './postfx.js?v=37';
import { enhanceCityMaterial } from './materials.js?v=36';
import { DublinSemanticMap } from './semantic_map.js?v=26';
import { DublinGrassField } from './grass.js?v=36';
import { DublinParksManager } from './parks.js?v=38';
import { DublinOcclusionCuller } from './occlusion.js?v=36';
import { DublinDartRailway } from './dart_rail.js?v=37';
import { DublinBullIslandHero } from './bull_island.js?v=37';

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------
const canvas = document.getElementById('game-canvas');
const cloudVeil = document.getElementById('cloud-veil');
const viceBgDeck = document.getElementById('vice-bg-deck');
const loadingScreen = document.getElementById('loading-screen');
const loadBar = document.getElementById('load-bar');
const loadStatus = document.getElementById('load-status');
const titleScreen = document.getElementById('title-screen');
const btnPlay = document.getElementById('btn-play');
const titleSubtitle = document.getElementById('title-subtitle');
const titleHeroWrap = document.getElementById('title-hero-wrap');
const titleHeroImg = document.getElementById('title-hero-img');
const btnStartPlayer = document.getElementById('btn-start-player');
const startPlayerLabel = document.getElementById('start-player-label');
const btnStartPlaces = document.getElementById('btn-start-places');
const btnPlacesList = document.getElementById('btn-places-list');
const startPlaceLabel = document.getElementById('start-place-label');
const btnStartTime = document.getElementById('btn-start-time');
const startTimeLabel = document.getElementById('start-time-label');
const btnStartWeather = document.getElementById('btn-start-weather');
const startWeatherLabel = document.getElementById('start-weather-label');
const btnStartSfx = document.getElementById('btn-start-sfx');
const startSfxLabel = document.getElementById('start-sfx-label');
const btnTitleEnter = document.getElementById('btn-title-enter');
const btnTitleList = document.getElementById('btn-title-list');
const btnTitleScene = document.getElementById('btn-title-scene');
const btnTitleSynth = document.getElementById('btn-title-synth');
const btnLoadSynth = document.getElementById('btn-load-synth');
const btnLoadPrev = document.getElementById('btn-load-prev');
const viceLoadSlides = document.getElementById('vice-load-slides');
const viceLoadPips = document.getElementById('vice-load-pips');
const loadSceneTag = document.getElementById('load-scene-tag');
const btnBackTitle = document.getElementById('btn-back-title');
const hud = document.getElementById('hud');
const streamChip = document.getElementById('stream-chip');
const scorePill = document.getElementById('score-pill');
const trexQuestPill = document.getElementById('trex-quest-pill');
const trexRankBadge = document.getElementById('trex-rank-badge');
const trexChaosTag = document.getElementById('trex-chaos-tag');
const trexCompassArrow = document.getElementById('trex-compass-arrow');
const trexNextLabel = document.getElementById('trex-next-label');
const btnMouseLock = document.getElementById('btn-mouse-lock');
const btnTime = document.getElementById('btn-time');
const btnWeather = document.getElementById('btn-weather');
const pcControls = document.getElementById('pc-controls');
const pcControlsList = document.getElementById('pc-controls-list');
const btnToggleControls = document.getElementById('btn-toggle-controls');
const desktopHints = document.getElementById('desktop-hints');
const toastBanner = document.getElementById('toast-banner');
const toastTitle = document.getElementById('toast-title');
const toastSub = document.getElementById('toast-sub');
const minimapWrap = document.getElementById('minimap-wrap');
const minimapLocation = document.getElementById('minimap-location');
const minimapLocText = document.getElementById('minimap-loc-text');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const placesDrawer = document.getElementById('places-drawer');
const placesList = document.getElementById('places-list');
const btnClosePlaces = document.getElementById('btn-close-places');
const bigmapModal = document.getElementById('bigmap-modal');
const bigmapCanvas = document.getElementById('bigmap-canvas');
const bigmapCtx = bigmapCanvas ? bigmapCanvas.getContext('2d') : null;
const btnBigmapStyle = document.getElementById('btn-bigmap-style');
const btnCloseBigmap = document.getElementById('btn-close-bigmap');
const bigmapHint = document.getElementById('bigmap-hint');
const victoryModal = document.getElementById('victory-modal');
const victoryKicker = document.getElementById('victory-kicker');
const victoryTitle = document.getElementById('victory-title');
const victoryScore = document.getElementById('victory-score');
const btnReplaySanta = document.getElementById('btn-replay-santa');
const btnVictoryMenu = document.getElementById('btn-victory-menu');
const touchUi = document.getElementById('touch-ui');
const joyZone = document.getElementById('joy-zone');
const joyKnob = document.getElementById('joy-knob');
const btnTAction = document.getElementById('t-action');
const btnTUp = document.getElementById('t-up');
const btnTDown = document.getElementById('t-down');

// ---------------------------------------------------------------------------
// Time-of-Day Presets (Default = Magical Christmas Eve Night!)
// ---------------------------------------------------------------------------
const TIME_PRESETS = [
  {
    id: 'night', label: '🌙 NIGHT',
    sky: 0x051029, fog: 0x0f1f3d, fogDensity: 0.00046,
    sunColor: 0x8fb8f0, sunIntensity: 1.05, sunPos: [-120, 175, 110],
    hemiSky: 0x4b70a8, hemiGround: 0x1a1716, hemiIntensity: 0.62,
    exposure: 1.15, emissiveBoost: 2.1, stalkBoost: 1.45, windowGlow: 1.05, nightSkyOpacity: 1.0, waterColor: 0x030b14,
  },
  {
    id: 'morning', label: '☀ MORNING',
    sky: 0x569ce0, fog: 0x8cb8dc, fogDensity: 0.00032,
    sunColor: 0xfff0d4, sunIntensity: 3.25, sunPos: [210, 140, -135],
    hemiSky: 0xa3b8d0, hemiGround: 0x5e554a, hemiIntensity: 0.62,
    exposure: 0.98, emissiveBoost: 0.45, stalkBoost: 1.15, windowGlow: 0.02, nightSkyOpacity: 0.0, waterColor: 0x0a3246,
  },
  {
    id: 'golden', label: '🌇 GOLDEN',
    sky: 0xd98045, fog: 0xc27c54, fogDensity: 0.00042,
    sunColor: 0xff9b48, sunIntensity: 3.55, sunPos: [-260, 56, 130],
    hemiSky: 0x8a86a0, hemiGround: 0x3a2c24, hemiIntensity: 0.52,
    exposure: 1.02, emissiveBoost: 1.25, stalkBoost: 1.40, windowGlow: 0.42, nightSkyOpacity: 0.0, waterColor: 0x0a1c26,
  },
  {
    id: 'overcast', label: '☁ OVERCAST',
    sky: 0x90a0b0, fog: 0x92a0ae, fogDensity: 0.00056,
    sunColor: 0xdce6f0, sunIntensity: 1.15, sunPos: [110, 210, 90],
    hemiSky: 0xbac7d4, hemiGround: 0x4c5055, hemiIntensity: 1.05,
    exposure: 0.98, emissiveBoost: 1.0, stalkBoost: 1.45, windowGlow: 0.25, nightSkyOpacity: 0.0, waterColor: 0x182b34,
  },
];

// Weather Presets (selectable on Main Menu & in-game [B]!)
const WEATHER_PRESETS = [
  { id: 'snow',   label: '❄ SNOW',       short: 'Snow',       snow: true,  rain: false, cloudDensity: 0.78, cloudOpacity: 0.80, cloudYOffset: 0,   fogMul: 1.04, sunMul: 0.92, windSpeed: 3.4 },
  { id: 'clear',  label: '☀ CLEAR',      short: 'Clear',      snow: false, rain: false, cloudDensity: 0.42, cloudOpacity: 0.65, cloudYOffset: 16,  fogMul: 0.72, sunMul: 1.12, windSpeed: 2.2 },
  { id: 'cloudy', label: '☁ CLOUDY',     short: 'Cloudy',     snow: false, rain: false, cloudDensity: 1.0,  cloudOpacity: 0.94, cloudYOffset: -6,  fogMul: 1.05, sunMul: 0.80, windSpeed: 4.8 },
  { id: 'rain',   label: '🌧 IRISH RAIN', short: 'Irish Rain', snow: false, rain: true,  cloudDensity: 1.0,  cloudOpacity: 0.96, cloudYOffset: -12, fogMul: 1.42, sunMul: 0.62, windSpeed: 7.4 },
  { id: 'fog',    label: '🌫 MISTY FOG',  short: 'Misty Fog',  snow: false, rain: false, cloudDensity: 1.0,  cloudOpacity: 0.86, cloudYOffset: -24, fogMul: 2.40, sunMul: 0.72, windSpeed: 1.8 },
];

// ---------------------------------------------------------------------------
// Dublin Vice '86 — 8 Randomized 2.5D Parallax Loading Scenes & Start Zones
// ---------------------------------------------------------------------------
const VICE_SCENES = [
  {
    id: 'beckett_ccd',
    bg: './assets/opening/scene_beckett_ccd.jpg',
    fg: './assets/opening/fg_santa.webp',
    title: 'Samuel Beckett Bridge & CCD',
    pos: 'right', height: '93vh',
  },
  {
    id: 'temple_bar',
    bg: './assets/opening/scene_temple_bar.jpg',
    fg: './assets/opening/fg_sleigh.webp',
    title: "Temple Bar & Ha'penny Bridge",
    pos: 'center', height: '72vh',
  },
  {
    id: 'spire_gpo',
    bg: './assets/opening/scene_spire_gpo.jpg',
    fg: './assets/opening/fg_dublin_bus.webp',
    title: "O'Connell Street, The Spire & GPO",
    pos: 'right', height: '66vh',
  },
  {
    id: 'croke_park',
    bg: './assets/opening/scene_croke_park.jpg',
    fg: './assets/opening/fg_santa.webp',
    title: 'Croke Park Stadium & Royal Canal',
    pos: 'left', height: '92vh',
  },
  {
    id: 'grafton_green',
    bg: './assets/opening/scene_grafton_green.jpg',
    fg: './assets/opening/fg_dublin_bus.webp',
    title: "Grafton Street & St Stephen's Green",
    pos: 'left', height: '64vh',
  },
  {
    id: 'aviva_google',
    bg: './assets/opening/scene_aviva_google.jpg',
    fg: './assets/opening/fg_trex.webp',
    title: 'Aviva Stadium & Grand Canal Dock',
    pos: 'right', height: '90vh',
  },
  {
    id: 'poolbeg_bay',
    bg: './assets/opening/scene_poolbeg_bay.jpg',
    fg: './assets/opening/fg_sleigh.webp',
    title: 'Poolbeg Lighthouse & Dublin Bay',
    pos: 'center', height: '70vh',
  },
  {
    id: 'clontarf_castle',
    bg: './assets/opening/scene_clontarf_castle.jpg',
    fg: './assets/opening/fg_trex.webp',
    title: 'Clontarf Castle & Bull Island Bridge',
    pos: 'left', height: '88vh',
  },
];

const START_ZONES = [
  { id: 'barrow_skybridge', label: 'Barrow St / Google HQ' },
  { id: 'st_annes_castle_folly', label: "St. Anne's & Clontarf Castle" },
  { id: 'st_annes_rose_garden', label: "St. Anne's Rose Garden" },
  { id: 'casino_marino', label: 'Casino at Marino (1775)' },
  { id: 'tolka_park', label: 'Tolka Park & Drumcondra' },
  { id: 'mount_jerome_chapel', label: "Harold's Cross & Mount Jerome" },
  { id: 'sundrive_velodrome', label: 'Sundrive Velodrome' },
  { id: 'botanic_gardens', label: 'National Botanic Gardens' },
  { id: 'rds_arena', label: 'RDS Arena & Ballsbridge' },
  { id: 'rathmines_town_hall', label: 'Rathmines & Ranelagh' },
  { id: 'sandymount_strand', label: 'Sandymount Strand' },
  { id: 'glasnevin_round_tower', label: 'Glasnevin Round Tower' },
  { id: 'heuston_station', label: 'Heuston Station' },
  { id: 'dublin_zoo', label: 'Phoenix Park & Dublin Zoo' },
  { id: 'aras_an_uachtarain', label: 'Áras an Uachtaráin' },
  { id: 'kilmainham_gaol', label: 'Kilmainham Gaol & Fort' },
  { id: 'guinness_storehouse', label: 'Guinness Storehouse' },
  { id: 'temple_bar_pub', label: "Temple Bar & Ha'penny" },
  { id: 'spire_gpo', label: "O'Connell St & Spire" },
  { id: 'grafton_street', label: "Grafton St & Green" },
  { id: 'croke_park_stadium', label: 'Croke Park Stadium' },
  { id: 'aviva_stadium', label: 'Aviva Stadium (D4)' },
  { id: 'poolbeg_lighthouse', label: 'Poolbeg Lighthouse' },
  { id: 'clontarf_castle', label: 'Clontarf Seafront' },
];

let selectedPlayer = 'santa';
let selectedSpawnLm = null;
let sfxEnabled = true;
let weatherIdx = 0;
let shadowTick = 0;
let lastLmScan = 0;
let bigmapRect = null;
let shuffledScenes = [];
let viceSlideIdx = 0;
let viceSlideTimer = null;
const previewHash = window.location.hash || '';
const previewMode =
  previewHash.startsWith('#preview-loading') ? 'loading' :
  previewHash.startsWith('#preview-hud') ? 'hud' :
  previewHash.startsWith('#preview-title') ? 'title' : null;
const previewSlideParam = (() => {
  const m = previewHash.match(/slide=(\d+)/);
  return m ? Number(m[1]) : null;
})();
const urlParams = new URLSearchParams(window.location.search);
const qaMode = urlParams.get('qa') === '1';
const qaSky = urlParams.get('sky');
const qaWeather = urlParams.get('weather');
const qaLoc = urlParams.get('loc');
const qaPlayer = urlParams.get('mode');
const qaAlt = urlParams.get('alt') !== null ? Number(urlParams.get('alt')) : null;
const qaYaw = urlParams.get('yaw') !== null ? Number(urlParams.get('yaw')) : null;
const qaPitch = urlParams.get('pitch') !== null ? Number(urlParams.get('pitch')) : null;
const qaDist = urlParams.get('dist') !== null ? Number(urlParams.get('dist')) : null;
const qaHideUi = urlParams.get('noui') === '1';
const qaCamPos = (() => {
  const s = urlParams.get('pos');
  if (!s) return null;
  const parts = s.split(',').map(Number);
  return parts.length === 3 && parts.every(Number.isFinite) ? parts : null;
})();
const qaCamLook = (() => {
  const s = urlParams.get('look');
  if (!s) return null;
  const parts = s.split(',').map(Number);
  return parts.length === 3 && parts.every(Number.isFinite) ? parts : null;
})();

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildViceLoadingDeck(preserveOrder = false) {
  if (!viceLoadSlides || !viceLoadPips) return;
  shuffledScenes = preserveOrder ? VICE_SCENES.slice() : shuffleArray(VICE_SCENES);
  viceLoadSlides.innerHTML = '';
  viceLoadPips.innerHTML = '';

  shuffledScenes.forEach((sc, idx) => {
    const slideEl = document.createElement('div');
    const dirClass = idx % 2 === 0 ? 'dir-rtl' : 'dir-ltr';
    slideEl.className = `v-slide ${dirClass}${idx === 0 ? ' is-active' : ''}`;

    const bgEl = document.createElement('div');
    bgEl.className = 'v-bg';
    bgEl.style.backgroundImage = `url('${sc.bg}')`;

    const fgEl = document.createElement('div');
    const alignClass = sc.pos === 'center' ? 'is-center' : '';
    const justify = sc.pos === 'left' ? 'flex-start' : 'flex-end';
    fgEl.className = `v-fg ${alignClass}`;
    fgEl.style.setProperty('--vj', justify);
    fgEl.style.setProperty('--vp', sc.pos === 'center' ? '0%' : '8%');
    fgEl.style.setProperty('--vh', sc.height);
    fgEl.style.setProperty('--vw', sc.pos === 'center' ? '76vw' : '64vw');

    const img = document.createElement('img');
    img.src = sc.fg;
    img.alt = sc.title;
    img.decoding = 'async';
    img.loading = idx < 2 ? 'eager' : 'lazy';
    fgEl.appendChild(img);

    slideEl.appendChild(bgEl);
    slideEl.appendChild(fgEl);
    viceLoadSlides.appendChild(slideEl);

    const pip = document.createElement('button');
    pip.type = 'button';
    pip.className = `v-pip${idx === 0 ? ' is-active' : ''}`;
    pip.setAttribute('aria-label', `Scene ${idx + 1}: ${sc.title}`);
    pip.addEventListener('click', () => {
      audio.playUiTick();
      showViceSlide(idx);
      restartViceSlideTimer();
    });
    viceLoadPips.appendChild(pip);
  });

  const startIdx = (previewSlideParam !== null && previewSlideParam >= 0 && previewSlideParam < shuffledScenes.length)
    ? previewSlideParam : 0;
  showViceSlide(startIdx);
}

function showViceSlide(idx) {
  if (!shuffledScenes.length || !viceLoadSlides) return;
  viceSlideIdx = (idx + shuffledScenes.length) % shuffledScenes.length;
  const slideEls = viceLoadSlides.querySelectorAll('.v-slide');
  const pipEls = viceLoadPips.querySelectorAll('.v-pip');
  slideEls.forEach((el, i) => el.classList.toggle('is-active', i === viceSlideIdx));
  pipEls.forEach((el, i) => el.classList.toggle('is-active', i === viceSlideIdx));
  if (loadSceneTag) {
    loadSceneTag.textContent = `${String(viceSlideIdx + 1).padStart(2, '0')} / ${shuffledScenes.length} • ${shuffledScenes[viceSlideIdx].title}`;
  }
}

function stopViceSlideTimer() {
  if (viceSlideTimer) {
    clearInterval(viceSlideTimer);
    viceSlideTimer = null;
  }
}

function restartViceSlideTimer() {
  stopViceSlideTimer();
  if (previewMode === 'loading') return; // Keep screenshot deterministic
  viceSlideTimer = setInterval(() => showViceSlide(viceSlideIdx + 1), 5200);
}

function syncSynthButtons() {
  const on = audio.synthOn && !audio.muted;
  const label = on ? '<span>[M]</span> Synth: On' : '<span>[M]</span> Synth';
  if (btnLoadSynth) { btnLoadSynth.innerHTML = label; btnLoadSynth.classList.toggle('is-on', on); }
  if (btnTitleSynth) { btnTitleSynth.innerHTML = label; btnTitleSynth.classList.toggle('is-on', on); }
  if (startSfxLabel) {
    startSfxLabel.textContent = sfxEnabled ? 'On' : 'Off';
    startSfxLabel.classList.toggle('v-aqua', sfxEnabled);
    startSfxLabel.classList.toggle('v-peach', !sfxEnabled);
  }
}

function toggleSfxSetting() {
  sfxEnabled = !sfxEnabled;
  audio.setMuted(!sfxEnabled);
  syncSynthButtons();
  if (sfxEnabled) audio.playUiTick();
}

function toggleViceSynthUI() {
  if (!sfxEnabled) sfxEnabled = true;
  audio.toggleViceSynth();
  syncSynthButtons();
}

const MENU_LOCATIONS = [
  'barrow_skybridge', 'bolands_twin_bridges', 'grand_canal_square', 'temple_bar_pub',
  'four_courts', 'st_patricks_cathedral', 'guinness_storehouse', 'phoenix_park_wellington',
  'grafton_street', 'spire_gpo', 'merrion_square', 'samuel_beckett',
  'aviva_stadium', 'croke_park_stadium', 'clontarf_castle', 'poolbeg_lighthouse',
];
let menuLocIdx = 0;

const SHORT_MENU_NAMES = {
  barrow_skybridge: 'Barrow St / Google HQ',
  bolands_twin_bridges: 'Bolands Twin Bridges',
  temple_bar_pub: "Temple Bar & Ha'penny",
  four_courts: 'The Four Courts',
  st_patricks_cathedral: "St. Patrick's Cathedral",
  guinness_storehouse: 'Guinness Storehouse',
  phoenix_park_wellington: 'Phoenix Park & Obelisk',
  grafton_street: 'Grafton St Lights',
  spire_gpo: "O'Connell St & Spire",
  merrion_square: 'Merrion Square',
  samuel_beckett: 'Samuel Beckett Bridge',
  aviva_stadium: 'Aviva Stadium (D4)',
  croke_park_stadium: 'Croke Park Stadium',
  grand_canal_square: 'Grand Canal Square',
  clontarf_castle: 'Clontarf Castle',
  poolbeg_lighthouse: 'Poolbeg Lighthouse',
};

function getShortMenuName(lm) {
  if (!lm) return '';
  if (SHORT_MENU_NAMES[lm.id]) return SHORT_MENU_NAMES[lm.id];
  const base = lm.title.split('&')[0].split('(')[0].trim();
  return base.length > 24 ? base.slice(0, 22).trim() + '…' : base;
}

function positionActorsAtLandmark(lm) {
  if (!lm || !walkData) return;
  const x = lm.pos[0], z = lm.pos[2];
  const groundY = physics ? physics.getSurfaceY(x, z, true) : ((walkData.ground_y || 4.68) + 0.14);
  santaPos.set(x, 46.0, z + 22.0);
  santa.root.position.copy(santaPos);
  rexPos.set(x, groundY, z);
  if (physics) physics.resolveBuildingCollision(rexPos, 2.5, rexPos.y, rexPos.y + 14.5);
  trex.root.position.copy(rexPos);
  const baseA = (lm.yaw || 0) + 0.55;
  let bestA = baseA;
  if (physics) {
    _titleFocus.set(rexPos.x, rexPos.y + 7.5, rexPos.z);
    let bestT = -1;
    for (let k = 0; k < 12; k++) {
      const a = baseA + k * ((Math.PI * 2) / 12);
      _desiredCam.set(
        _titleFocus.x + Math.cos(a) * 34,
        _titleFocus.y + 14.0,
        _titleFocus.z + Math.sin(a) * 34
      );
      const t = physics.resolveCameraPosition(_titleFocus, _desiredCam, _safeCam);
      if (t > bestT) { bestT = t; bestA = a; }
      if (t >= 0.92) break;
    }
  }
  titleAngle = bestA;
  rexYaw = Math.atan2(
    -(Math.cos(titleAngle) * 0.85 - Math.sin(titleAngle) * 0.5),
    -(Math.sin(titleAngle) * 0.85 + Math.cos(titleAngle) * 0.5)
  );
  trex.root.rotation.y = rexYaw;
  if (streaming) streaming.prioritizePos(x, z);
  if (santaGame) santaGame.cullForTitle(selectedPlayer === 'trex' ? rexPos : santaPos);
  santa.resetVapor();
  _shadowDirty = true;
}

function cycleMenuLocation(dir = 1) {
  if (!walkData || !walkData.landmarks || !walkData.landmarks.length) return;
  const list = MENU_LOCATIONS
    .map((id) => walkData.landmarks.find((l) => l.id === id))
    .filter(Boolean);
  if (!list.length) return;
  if (selectedSpawnLm) {
    const cur = list.findIndex((l) => l.id === selectedSpawnLm.id);
    if (cur >= 0) menuLocIdx = cur;
  }
  menuLocIdx = (menuLocIdx + dir + list.length) % list.length;
  const lm = list[menuLocIdx];
  selectedSpawnLm = lm;
  if (startPlaceLabel) startPlaceLabel.textContent = getShortMenuName(lm);
  positionActorsAtLandmark(lm);
  renderPlacesList();
  audio.playUiTick();
}

function setPlayerSelection(who) {
  selectedPlayer = who === 'trex' ? 'trex' : 'santa';
  const isTrex = selectedPlayer === 'trex';
  if (startPlayerLabel) {
    startPlayerLabel.textContent = isTrex ? 'Chrome T-Rex' : "Santa's Sleigh";
    startPlayerLabel.classList.toggle('v-aqua', !isTrex);
    startPlayerLabel.classList.toggle('v-peach', isTrex);
  }
  if (titleSubtitle) {
    titleSubtitle.textContent = isTrex
      ? 'Chrome T-Rex in Dublin • City Rampage'
      : 'Santa in Dublin • Christmas Eve';
  }
  if (titleHeroImg) {
    titleHeroImg.src = isTrex ? './assets/opening/fg_trex.webp' : './assets/opening/fg_santa.webp';
  }
  if (titleHeroWrap) {
    titleHeroWrap.classList.toggle('is-trex', isTrex);
  }
  if (state === 'title') {
    santa.root.visible = !isTrex;
    trex.root.visible = isTrex;
    if (santaGame) {
      santaGame.setVisible(!isTrex);
      if (!isTrex) santaGame.cullForTitle(santaPos);
    }
    if (isTrex && walkData) {
      const sy = physics ? physics.getSurfaceY(rexPos.x, rexPos.z, true) : ((walkData.ground_y || 4.68) + 0.14);
      rexPos.y = sy;
      if (physics) physics.resolveBuildingCollision(rexPos, 2.5, rexPos.y, rexPos.y + 14.5);
      trex.root.position.copy(rexPos);
    }
    renderer.shadowMap.needsUpdate = true;
  }
}

// Kick off randomized 8-scene 2.5D parallax loading screen IMMEDIATELY on page boot!
buildViceLoadingDeck(previewMode === 'loading');
restartViceSlideTimer();

// ---------------------------------------------------------------------------
// Three.js Setup
// ---------------------------------------------------------------------------
const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
// v36: PostFX renders into offscreen HDR sceneRT + runs crisp FXAA 3.11 -> disabling redundant hardware MSAA on canvas saves 10-18% GPU fill-rate & VRAM with 0% visual loss!
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.35 : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.background = new THREE.Color(TIME_PRESETS[0].sky);
scene.fog = new THREE.FogExp2(TIME_PRESETS[0].fog, TIME_PRESETS[0].fogDensity);

// v29: near=0.75 boosts 24-bit Z-buffer street precision 2.5x (zero road flicker!); far=8500 reveals Wicklow Mountains & Irish Sea!
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.75, 8500);
const hemiLight = new THREE.HemisphereLight(0x4b6e9e, 0x282423, 0.92);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0x99bef0, 1.05);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(isTouchDevice ? 1024 : 2048, isTouchDevice ? 1024 : 2048);
sunLight.shadow.camera.near = 22; sunLight.shadow.camera.far = 520;
const shadowHalf = 115;
sunLight.shadow.camera.left = -shadowHalf; sunLight.shadow.camera.right = shadowHalf;
sunLight.shadow.camera.top = shadowHalf; sunLight.shadow.camera.bottom = -shadowHalf;
sunLight.shadow.bias = -0.00048; sunLight.shadow.normalBias = 0.055;
scene.add(sunLight); scene.add(sunLight.target);
let _shadowDirty = true;
const _shDir = new THREE.Vector3();
const _shRight = new THREE.Vector3();
const _shUp = new THREE.Vector3();
const _shWorldUp = new THREE.Vector3(0, 1, 0);
const _shTarget = new THREE.Vector3();
const _localLightGoal = new THREE.Vector3();

// v29 Cinema Engine: Physical Rayleigh/Mie Atmosphere + Wicklow Mountains + Irish Sea + Depth-Backed SSR/GodRays/MotionBlur/FXAA!
const atmosphere = new DublinAtmosphere(scene, renderer);
const postfx = new DublinPostFX(renderer, scene, camera);

// Live Rotating 3D Volumetric Golden Beacon Beam at Poolbeg Lighthouse (5640, 24.8, -212.3)!
const lighthouseBeamGroup = new THREE.Group();
lighthouseBeamGroup.position.set(5640.0, 24.8, -212.3);
const lhConeGeo = new THREE.ConeGeometry(28.0, 260.0, 18, 1, true);
lhConeGeo.translate(0, -130.0, 0);
lhConeGeo.rotateX(Math.PI / 2);
const lhBeamMat = new THREE.MeshBasicMaterial({
  color: 0xffeb99,
  transparent: true,
  opacity: 0.22,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const lhBeam1 = new THREE.Mesh(lhConeGeo, lhBeamMat);
const lhBeam2 = new THREE.Mesh(lhConeGeo, lhBeamMat);
lhBeam2.rotation.y = Math.PI;
lighthouseBeamGroup.add(lhBeam1, lhBeam2);
scene.add(lighthouseBeamGroup);

// Dynamic local warm streetlamp bounce light (soft, wide, smoothly damped — NEVER swings into facades!)
const localCityLight = new THREE.PointLight(0xffb866, 0, 155, 1.05);
scene.add(localCityLight);

// Procedural tileable 128x128 normal map for gentle Grand Canal Dock water shimmer
function createWaterNormalTexture() {
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(sz, sz);
  const d = img.data;
  const hFn = (x, y) => {
    const u = (x / sz) * Math.PI * 2;
    const v = (y / sz) * Math.PI * 2;
    return (
      Math.sin(u * 2 + v * 1) * 0.45 +
      Math.sin(u * 3 - v * 4) * 0.28 +
      Math.cos(u * 5 + v * 2) * 0.18 +
      Math.sin(u * 1 - v * 6) * 0.15
    );
  };
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const dx = (hFn((x + 1) % sz, y) - hFn((x - 1 + sz) % sz, y)) * 1.4;
      const dy = (hFn(x, (y + 1) % sz) - hFn(x, (y - 1 + sz) % sz)) * 1.4;
      const inv = 1 / Math.hypot(dx, dy, 1.0);
      const idx = (y * sz + x) * 4;
      d[idx] = Math.round(((-dx * inv) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((-dy * inv) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  return tex;
}
const waterNormalTex = createWaterNormalTexture();

// ---------------------------------------------------------------------------
// Actors & State (DEFAULT = SANTA!)
// ---------------------------------------------------------------------------
const audio = new DinoAudio();
const santa = new SantaSleigh(scene);
const trex = new GoogleTRex();
scene.add(santa.root);
scene.add(trex.root);
trex.root.visible = false;

let santaGame = null;
let trexGame = null;
let lastQuestUiTs = 0;
let crowd = null;
let physics = null;
let occluder = null;
const semanticMap = new DublinSemanticMap();
let treeMgr = null;
let cityDetails = null;
let grassField = null;
let parksMgr = null;
let roadDetails = null;
let waterMgr = null;
let cloudMgr = null;
let dartRail = null;
let bullIsland = null;
let walkData = null;
let _lastMinimapLabel = '';
let _lastSantaMaxSpd = 28.0;
const _crowdEnvFx = { wetness: 0.25, sprayTint: new THREE.Color(0xc8d8e6) };
const _sprayPale = new THREE.Color(0xdce8f4);
const _crowdCallbacks = {
  onCrash: (isBus) => {
    audio.playCarCrash(isBus ? 1.35 : 1.0);
    shakeAmount = Math.max(shakeAmount, isBus ? 0.72 : 0.44);
    if (playMode === 'trex' && trexGame) {
      trexGame.recordSmash(isBus ? 'bus' : 'car');
      syncTrexHudUI(true);
    }
  },
  onHorn: () => audio.playCarHorn(),
};
const _trexCallbacks = {
  onRelicClaim: (relic, done, total, rankedUp) => {
    if (rankedUp) {
      audio.playRankUp();
      trex.setCrownVisible(!!rankedUp.crown);
      showToast(`${rankedUp.badge} RANK UP: ${rankedUp.title.toUpperCase()}!`, `${relic.title} (${done}/${total}) • ${rankedUp.perk}`);
    } else {
      audio.playRelicClaim();
      showToast(`🦖 RELIC ${done} / ${total} CLAIMED!`, `${relic.title} (+500 Chaos)`);
    }
    if (crowd) crowd.scareRadius(rexPos, trexGame ? trexGame.getRoarRadius() : 75.0);
    syncTrexHudUI(true);
  },
  onCactusCollect: (pts, count, total) => {
    audio.playDinoBlip();
    showToast(`🌵 TURBO CACTUS! (+${pts})`, `3.5s Sprint Dash • ${count} / ${total} Pixel Cacti`);
    syncTrexHudUI(true);
  },
  onVictory: (game) => {
    audio.playVictoryFanfare();
    if (victoryKicker) victoryKicker.textContent = 'DUBLIN IS BACK ONLINE • CHROME T-REX LEGEND';
    if (victoryTitle) victoryTitle.textContent = `ALL ${game.relics.length} DUBLIN RELICS CLAIMED!`;
    victoryScore.textContent = `Chaos Score: ${game.chaosScore.toLocaleString()} • Cars Smashed: ${game.stats.cars} • Trees: ${game.stats.trees} • Cacti: ${game.stats.cacti}`;
    if (btnReplaySanta) btnReplaySanta.textContent = '🦖 RAMPAGE AGAIN';
    victoryModal.classList.remove('hidden');
  },
};
const _postFxOpts = { speedNorm: 0.0, isTitleMenu: false };
let baseFogDensity = TIME_PRESETS[0].fogDensity;
const _baseFogColor = new THREE.Color(TIME_PRESETS[0].fog);
let loadedEmissives = [];
let facadeEmissives = [];
let floodlitEmissives = [];
let stalkEmissives = [];
let waterMaterials = [];
let shockwaves = [];

let state = 'loading';
let playMode = 'santa'; // 'santa' (DEFAULT!) | 'trex'
let timeIdx = 0;        // 0 = Christmas Eve Night!
let tourTime = 0;
let photoMode = false;
let _cloudImm = 0;
const _cloudMistCol = new THREE.Color(0xdde8f2);

// Santa flight state
let santaPos = new THREE.Vector3(-25.0, 42.0, 96.0);
let santaYaw = -0.15;
let santaVel = new THREE.Vector3();
let dropCooldown = 0;

// T-Rex state
let rexPos = new THREE.Vector3(-25.5, 4.82, 88.0);
let rexYaw = -0.10;
let rexVelY = 0;
let grounded = true;
let rexSpeed = 0;

// Camera
let camYaw = -0.15;
let camPitch = 0.30;
let camDist = 36.0;
let shakeAmount = 0;
let titleAngle = 0.45;
let visited = new Set();
let minimapMode = 'sat';
let minimapImgSat = null, minimapImgOsm = null;
let toastTimer = null;
let streaming = null;
let lastMinimapTs = 0;
const _tmpVel = new THREE.Vector3();
const _zeroVel = new THREE.Vector3();
const _prevPos = new THREE.Vector3();
const _desiredCam = new THREE.Vector3();
const _safeCam = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _tourCp = new THREE.Vector3();
const _tourLp = new THREE.Vector3();
const _titleFocus = new THREE.Vector3();
const _cheerPos = new THREE.Vector3();
const _camFwd = new THREE.Vector3();

// Input
const keys = {};
let isDragging = false, lastPX = 0, lastPY = 0;
let mouseLookLocked = false;
let lastFreeX = null, lastFreeY = null;
let controlsCollapsed = false;
let joyActive = false, joyId = null, joyVec = { x: 0, y: 0 };
let touchUp = false, touchDown = false;
let touchLookId = null, touchLX = 0, touchLY = 0;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function spawnRing(x, y, z, color = 0xddd4c2, maxScale = 22.0, dur = 0.65) {
  const geo = new THREE.RingGeometry(0.9, 1.5, 28);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y + 0.15, z);
  scene.add(m);
  shockwaves.push({ mesh: m, mat, t: 0, dur, maxScale });
}
function updateShockwaves(dt) {
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i]; sw.t += dt; const f = sw.t / sw.dur;
    if (f >= 1) { scene.remove(sw.mesh); sw.mesh.geometry.dispose(); sw.mat.dispose(); shockwaves.splice(i, 1); continue; }
    const sc = 1 + f * sw.maxScale; sw.mesh.scale.set(sc, 1, sc); sw.mat.opacity = 0.72 * (1 - f);
  }
}

function isInWater(x, z) {
  if (physics) return physics.isOnWaterNotBridge(x, z);
  return false;
}

function syncWaterToAtmosphere() {
  if (!waterMgr) return;
  const su = atmosphere.sharedUniforms;
  const wu = waterMgr.uniforms;
  wu.uSunDir.value.copy(su.uSunDir.value);
  wu.uSunColor.value.copy(su.uSunColor.value);
  wu.uSkyTop.value.copy(su.uSkyTop.value);
  wu.uSkyHorizon.value.copy(su.uSkyHorizon.value);
  wu.uFogColor.value.copy(su.uFogColor.value);
  wu.uFogDensity.value = su.uFogDensity.value;
  if (wu.uHeightFogDensity) wu.uHeightFogDensity.value = su.uHeightFogDensity.value;
  if (wu.uHeightFogFalloff) wu.uHeightFogFalloff.value = su.uHeightFogFalloff.value;
  wu.uNightFactor.value = su.uNightFactor.value;
  if (wu.uGoldenFactor) wu.uGoldenFactor.value = su.uGoldenFactor.value;
  if (wu.uOvercast) wu.uOvercast.value = su.uOvercast.value;
}

function applyWeatherPreset(idx) {
  weatherIdx = (idx + WEATHER_PRESETS.length) % WEATHER_PRESETS.length;
  const w = WEATHER_PRESETS[weatherIdx];
  const p = TIME_PRESETS[timeIdx];
  if (btnWeather) btnWeather.textContent = w.label;
  if (startWeatherLabel) startWeatherLabel.textContent = w.short;
  atmosphere.applyTimeAndWeather(p, w);
  _baseFogColor.copy(atmosphere.sharedUniforms.uFogColor.value);
  scene.fog.color.copy(_baseFogColor);
  baseFogDensity = atmosphere.sharedUniforms.uFogDensity.value;
  scene.fog.density = baseFogDensity;
  scene.background.copy(atmosphere.sharedUniforms.uSkyHorizon.value);
  scene.environment = atmosphere.getEnvMap(p, w);
  sunLight.intensity = p.sunIntensity * w.sunMul;
  syncWaterToAtmosphere();
  santa.syncAtmosphere(atmosphere.sharedUniforms);
  if (santaGame) santaGame.setSnowVisible(w.snow);
  if (cloudMgr) cloudMgr.setTimeAndWeather(p, w);
  _shadowDirty = true;
}

function applyTimePreset(idx) {
  timeIdx = (idx + TIME_PRESETS.length) % TIME_PRESETS.length;
  const p = TIME_PRESETS[timeIdx];
  const w = WEATHER_PRESETS[weatherIdx];
  btnTime.textContent = p.label;
  if (startTimeLabel) startTimeLabel.textContent = p.label.replace(/^[^\w]+/, '').trim();
  atmosphere.applyTimeAndWeather(p, w);
  scene.background.copy(atmosphere.sharedUniforms.uSkyHorizon.value);
  _baseFogColor.copy(atmosphere.sharedUniforms.uFogColor.value);
  scene.fog.color.copy(_baseFogColor);
  baseFogDensity = atmosphere.sharedUniforms.uFogDensity.value;
  scene.fog.density = baseFogDensity;
  sunLight.color.setHex(p.sunColor);
  sunLight.intensity = p.sunIntensity * w.sunMul;
  hemiLight.color.setHex(p.hemiSky);
  hemiLight.groundColor.setHex(p.hemiGround);
  hemiLight.intensity = p.hemiIntensity;
  renderer.toneMappingExposure = p.exposure;
  scene.environment = atmosphere.getEnvMap(p, w);
  if ('environmentIntensity' in scene) scene.environmentIntensity = (p.id === 'night' ? 0.65 : (p.id === 'golden' ? 0.82 : 0.80));
  localCityLight.intensity = p.id === 'night' ? 14 : (p.id === 'golden' ? 6 : 0);
  for (const m of loadedEmissives) m.emissiveIntensity = p.emissiveBoost;
  for (const m of facadeEmissives) m.emissiveIntensity = p.windowGlow;
  for (const m of floodlitEmissives) m.emissiveIntensity = p.id === 'night' ? 0.56 : (p.id === 'golden' ? 0.28 : 0.03);
  for (const m of stalkEmissives) m.emissiveIntensity = p.stalkBoost;
  for (const wm of waterMaterials) wm.color.setHex(p.waterColor);
  if (santaGame) santaGame.setSnowVisible(w.snow);
  if (cityDetails) cityDetails.setTimeOfDay(p.id);
  if (dartRail) dartRail.setTimeOfDay(p.id);
  if (bullIsland) bullIsland.setTimeOfDay(p.id);
  if (waterMgr) waterMgr.setTimePreset(p);
  syncWaterToAtmosphere();
  santa.syncAtmosphere(atmosphere.sharedUniforms);
  if (cloudMgr) cloudMgr.setTimeAndWeather(p, w);
  _shadowDirty = true;
}

function showToast(title, sub) {
  toastTitle.textContent = title;
  toastSub.textContent = sub;
  toastBanner.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBanner.classList.add('hidden'), 3200);
}

function cyclePlayMode() {
  setPlayMode(playMode === 'santa' ? 'trex' : 'santa');
}

function syncTrexHudUI(force = false) {
  if (playMode !== 'trex' || !trexGame) return;
  const now = performance.now();
  if (!force && now - lastQuestUiTs < 120) return;
  lastQuestUiTs = now;
  const rank = trexGame.getRank();
  scorePill.textContent = `🦖 ${trexGame.claimedCount} / ${trexGame.relics.length} RELICS`;
  if (trexRankBadge) trexRankBadge.textContent = `${rank.badge} ${rank.title}`;
  if (trexChaosTag) {
    const comboStr = trexGame.combo > 1 ? ` · x${trexGame.combo}` : '';
    const dashStr = trexGame.dashTimer > 0 ? ' · 🌵DASH!' : '';
    trexChaosTag.textContent = `${trexGame.chaosScore.toLocaleString()} CHAOS${comboStr}${dashStr}`;
  }
  if (trexQuestPill) trexQuestPill.classList.toggle('is-turbo', trexGame.dashTimer > 0);
  const nearest = trexGame.getNearestUnclaimed(rexPos, camYaw);
  if (nearest && trexCompassArrow && trexNextLabel) {
    trexCompassArrow.textContent = nearest.arrow;
    const distStr = nearest.dist >= 1000 ? `${(nearest.dist / 1000).toFixed(1)}km` : `${Math.round(nearest.dist)}m`;
    const shortTitle = nearest.relic.title.split('(')[0].split('&')[0].split('/')[0].trim();
    trexNextLabel.textContent = `NEXT: ${shortTitle} · ${distStr}`;
  } else if (trexCompassArrow && trexNextLabel) {
    trexCompassArrow.textContent = '🏆';
    trexNextLabel.textContent = 'ALL DUBLIN RELICS CLAIMED!';
  }
}

function updatePcControlsUI() {
  if (!pcControlsList) return;
  const isSanta = playMode === 'santa';
  const rows = isSanta
    ? [
        { keys: ['W A S D'], desc: 'Fly & Steer' },
        { keys: ['Space', 'Q'], desc: 'Fly Higher (Faster!)' },
        { keys: ['C', 'Ctrl'], desc: 'Dive Lower' },
        { keys: ['Shift'], desc: 'Turbo Boost' },
        { keys: ['R'], desc: 'Drop Present' },
        { keys: ['F'], desc: mouseLookLocked ? 'Free Look: ON (Esc)' : 'Lock Mouse Look', active: mouseLookLocked },
        { keys: ['Scroll'], desc: 'Zoom Camera' },
        { keys: ['T', 'B'], desc: 'Sky / Weather' },
        { keys: ['Map'], desc: 'Click to Fast-Travel' },
      ]
    : [
        { keys: ['W A S D'], desc: 'Stomp & Explore' },
        { keys: ['Shift'], desc: 'Charge & Smash' },
        { keys: ['Space'], desc: 'Super Leap / Slam' },
        { keys: ['R'], desc: 'Roar / Claim Relic' },
        { keys: ['F'], desc: mouseLookLocked ? 'Free Look: ON (Esc)' : 'Lock Mouse Look', active: mouseLookLocked },
        { keys: ['Scroll'], desc: 'Zoom Camera' },
        { keys: ['T', 'B'], desc: 'Sky / Weather' },
        { keys: ['Map'], desc: 'Relic Map & Jump' },
      ];
  pcControlsList.innerHTML = rows
    .map((r) => `
      <div class="pc-ctrl-row${r.active ? ' is-active' : ''}">
        <span class="pc-ctrl-keys">${r.keys.map((k) => `<kbd>${k}</kbd>`).join('')}</span>
        <span class="pc-ctrl-desc">${r.desc}</span>
      </div>
    `)
    .join('');
}

function syncMouseLockUI() {
  const locked = mouseLookLocked || document.pointerLockElement === canvas;
  document.body.classList.toggle('mouse-locked', locked);
  if (btnMouseLock) {
    btnMouseLock.classList.toggle('active', locked);
    btnMouseLock.textContent = locked ? '🔒 LOCKED [ESC]' : '🔓 FREE LOOK';
  }
  updatePcControlsUI();
}

function setMouseLookLock(enable, quiet = false) {
  if (isTouchDevice) return;
  const want = !!enable && state === 'playing';
  if (want) {
    mouseLookLocked = true;
    lastFreeX = null;
    lastFreeY = null;
    if (canvas && canvas.requestPointerLock) {
      try {
        const res = canvas.requestPointerLock();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch (_) {}
    }
    syncMouseLockUI();
    if (!quiet) showToast('MOUSE LOOK LOCKED', 'Move mouse freely to pan • Press [F] or [Esc] to unlock');
  } else {
    mouseLookLocked = false;
    lastFreeX = null;
    lastFreeY = null;
    if (document.pointerLockElement === canvas && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (_) {}
    }
    syncMouseLockUI();
  }
}

function togglePcControlsPanel() {
  if (!pcControls) return;
  controlsCollapsed = !controlsCollapsed;
  pcControls.classList.toggle('is-collapsed', controlsCollapsed);
  if (btnToggleControls) {
    btnToggleControls.textContent = controlsCollapsed ? '+ [H]' : '− [H]';
  }
  if (desktopHints) desktopHints.classList.toggle('hidden', !controlsCollapsed);
}

function setPlayMode(nextMode) {
  const prevMode = playMode;
  playMode = nextMode === 'trex' ? 'trex' : 'santa';
  victoryModal.classList.add('hidden');
  const isSanta = playMode === 'santa';
  const isTrex = playMode === 'trex';

  // Keep player at current Dublin location when switching between Santa & Giant T-Rex!
  if (walkData && prevMode !== playMode) {
    const srcPos = prevMode === 'santa' ? santaPos : rexPos;
    if (isTrex) {
      const sy = physics ? physics.getSurfaceY(srcPos.x, srcPos.z, true) : walkData.ground_y + 0.14;
      rexPos.set(srcPos.x, sy, srcPos.z);
      if (physics) physics.resolveBuildingCollision(rexPos, 2.5, rexPos.y, rexPos.y + 14.5);
      rexYaw = camYaw; rexVelY = 0; grounded = true;
    } else if (isSanta) {
      const minY = physics ? physics.getLandingSurfaceY(srcPos.x, srcPos.z, 2.2, Math.max(40, srcPos.y + 20)) + 1.5 : 14.0;
      santaPos.set(srcPos.x, Math.max(minY, srcPos.y + 16.0), srcPos.z);
      santaYaw = camYaw;
    }
  }

  santa.root.visible = isSanta;
  trex.root.visible = isTrex;
  if (santaGame) {
    santaGame.setVisible(isSanta);
    santaGame.setSnowVisible(WEATHER_PRESETS[weatherIdx].snow);
  }
  if (trexGame) {
    trexGame.setVisible(isTrex);
    trex.setCrownVisible(isTrex && !!trexGame.getRank().crown);
  }
  if (trexQuestPill) trexQuestPill.classList.toggle('hidden', !isTrex);
  btnTAction.textContent = isSanta ? '🎁' : '🦖';
  btnTDown.classList.toggle('hidden', !isSanta);

  if (isSanta) {
    camDist = 28.0; camPitch = 0.26;
    desktopHints.textContent = 'WASD Fly • Space/Q Up • C/Ctrl Down • Shift Turbo • R Drop • F Free Look • H Controls';
    if (santaGame) {
      scorePill.textContent = `🎁 ${santaGame.deliveredCount} / ${santaGame.targets.length}`;
    }
    audio.playJingleBell();
  } else {
    camDist = 40.0; camPitch = 0.28;
    desktopHints.textContent = 'WASD Stomp • Shift Charge • Space Leap • R Roar/Claim • F Free Look • H Controls';
    if (trexGame) syncTrexHudUI(true);
    else scorePill.textContent = `🦖 ${visited.size} / ${walkData ? walkData.landmarks.length : 84}`;
    audio.playRoar();
  }
  updatePcControlsUI();
}

function doPrimaryAction() {
  audio.unlock();
  if (playMode === 'santa') {
    if (!santaGame || dropCooldown > 0) return;
    dropCooldown = 0.28;
    santa.waveCheer();
    santaGame.dropPresent(santaPos, santaVel);
    audio.playPresentDrop();
  } else {
    audio.playRoar();
    trex.triggerRoar();
    const roarR = trexGame ? trexGame.getRoarRadius() : 68.0;
    const isMega = roarR >= 100;
    // Match visual shockwave circle 1:1 with the radial destruction radius!
    const blastR = Math.min(82.0, Math.max(48.0, roarR * 0.72));
    const ringScale = Math.max(24.0, (blastR / 1.5) - 1.0);
    shakeAmount = Math.max(shakeAmount, isMega ? 1.35 : 1.05);
    spawnRing(rexPos.x, rexPos.y + 1.0, rexPos.z, isMega ? 0xffd166 : 0xea4335, ringScale, 0.90);
    if (trexGame) trexGame.checkActionClaim(rexPos, Math.max(38.0, blastR * 0.72), _trexCallbacks);

    // Blast EVERY destroyable object inside the roar circle radially outward (cars, buses, trees, street & park props — NEVER people!)
    let bCars = 0, bBuses = 0, bTrees = 0, bProps = 0, scaredN = 0;
    if (crowd) {
      scaredN = crowd.scareRadius(rexPos, roarR);
      if (typeof crowd.roarDestroyRadius === 'function') {
        const res = crowd.roarDestroyRadius(rexPos, blastR);
        bCars = res.cars || 0;
        bBuses = res.buses || 0;
      }
    }
    if (treeMgr && typeof treeMgr.breakInRadius === 'function') {
      bTrees = treeMgr.breakInRadius(rexPos, blastR);
    }
    if (cityDetails && typeof cityDetails.smashInRadius === 'function') {
      bProps += cityDetails.smashInRadius(rexPos, blastR);
    }
    if (parksMgr && typeof parksMgr.smashInRadius === 'function') {
      bProps += parksMgr.smashInRadius(rexPos, blastR);
    }

    // Play crisp layered destruction SFX (throttled to 1 per category so audio never clips!)
    if (bBuses > 0 || bCars > 0) audio.playCarCrash(bBuses > 0 ? 1.4 : 1.15);
    if (bTrees > 0) audio.playTreeCrack();
    if (bProps > 0) audio.playPropSmash(true);

    let totalPts = 0;
    if (trexGame) {
      for (let i = 0; i < bCars; i++) totalPts += trexGame.recordSmash('car');
      for (let i = 0; i < bBuses; i++) totalPts += trexGame.recordSmash('bus');
      for (let i = 0; i < bTrees; i++) totalPts += trexGame.recordSmash('tree');
      for (let i = 0; i < bProps; i++) totalPts += trexGame.recordSmash('prop');
      if (scaredN > 0) totalPts += trexGame.recordRoar(scaredN);
      syncTrexHudUI(true);
    }
    const parts = [];
    if (bCars > 0) parts.push(`${bCars} car${bCars > 1 ? 's' : ''}`);
    if (bBuses > 0) parts.push(`${bBuses} bus${bBuses > 1 ? 'es' : ''}`);
    if (bTrees > 0) parts.push(`${bTrees} tree${bTrees > 1 ? 's' : ''}`);
    if (bProps > 0) parts.push(`${bProps} prop${bProps > 1 ? 's' : ''}`);
    if (parts.length > 0) {
      const summary = parts.join(', ');
      showToast('ROOOOAAR!', totalPts > 0 ? `Smashed ${summary} (+${totalPts} Chaos!)` : `Smashed ${summary}!`);
    } else if (scaredN > 0) {
      showToast('ROOOOAAR!', totalPts > 0 ? `Startled ${scaredN} Dubliners (+${totalPts} Chaos!)` : `Startled ${scaredN} Dubliners across Dublin!`);
    }
  }
}

function doJump() {
  if (playMode !== 'trex' || !grounded) return;
  audio.unlock();
  const jMul = trexGame ? trexGame.getJumpMultiplier() : 1.0;
  // Heroic high-flying Kaiju leap (~21m base -> ~43m at Legend rank, vaults right over townhouses & buses!)
  rexVelY = 34.0 * jMul;
  grounded = false;
}

function markVisited(lm) {
  if (!lm || !lm.discoverable || visited.has(lm.id)) return;
  visited.add(lm.id);
  if (playMode !== 'santa' && !trexGame) {
    scorePill.textContent = `🦖 ${visited.size} / ${walkData.landmarks.length}`;
  }
  renderPlacesList();
}

function teleportToCoords(wx, wz, label = null) {
  if (!walkData) return;
  const b = walkData.bounds;
  const x = THREE.MathUtils.clamp(wx, b.x_min + 2, b.x_max - 2);
  const z = THREE.MathUtils.clamp(wz, b.z_min + 2, b.z_max - 2);
  if (streaming) {
    streaming.prioritizePos(x, z);
  }
  if (playMode === 'santa') {
    const baseY = physics ? physics.getLandingSurfaceY(x, z, 2.2, 60.0) : (walkData.ground_y || 4.68);
    santaPos.set(x, Math.max(42.0, baseY + 26.0), z + 18.0);
    santaVel.set(0, 0, 0);
    santa.resetVapor();
    audio.playJingleBell();
  } else {
    const sy = physics ? physics.getSurfaceY(x, z, true) : (walkData.ground_y || 4.68) + 0.14;
    rexPos.set(x, sy, z);
    if (physics) physics.resolveBuildingCollision(rexPos, 2.5, rexPos.y, rexPos.y + 14.5);
    rexVelY = 0; grounded = true;
  }
  _shadowDirty = true;
  if (label && state === 'playing') showToast('JUMPED!', label);
}

function teleportTo(lm) {
  if (!lm) return;
  teleportToCoords(lm.pos[0], lm.pos[2], null);
  if (playMode === 'santa') { santaYaw = lm.yaw || 0; camYaw = lm.yaw || 0; }
  else { rexYaw = lm.yaw || 0; camYaw = lm.yaw || 0; }
  markVisited(lm);
  placesDrawer.classList.add('hidden');
}

function renderPlacesList() {
  if (!walkData) return;
  placesList.innerHTML = '';
  for (const lm of walkData.landmarks) {
    const btn = document.createElement('button');
    btn.className = 'place-item';
    const isSel = selectedSpawnLm && selectedSpawnLm.id === lm.id;
    btn.innerHTML = `
      <div><div class="place-name">${lm.title}</div><div class="place-sub">${lm.subtitle}</div></div>
      <span class="place-badge ${isSel ? 'visited' : ''}">${isSel ? 'SELECTED' : 'PICK'}</span>
    `;
    btn.addEventListener('click', () => {
      selectedSpawnLm = lm;
      if (startPlaceLabel) startPlaceLabel.textContent = getShortMenuName(lm);
      audio.playUiTick();
      placesDrawer.classList.add('hidden');
      renderPlacesList();
      if (state === 'playing') {
        teleportTo(lm);
      } else if (state === 'title') {
        positionActorsAtLandmark(lm);
      }
    });
    placesList.appendChild(btn);
  }
}

// ---------------------------------------------------------------------------
// Live Area / Famous Dublin Landmark Label (Displayed Directly Under Minimap!)
// ---------------------------------------------------------------------------
const MINIMAP_LANDMARK_NAMES = {
  barrow_skybridge: 'GOOGLE HQ',
  bolands_mills: 'BOLANDS MILLS',
  bolands_twin_bridges: 'GOOGLE BOLANDS',
  grand_canal_square: 'GRAND CANAL DOCK',
  grand_canal_dock_stn: 'GRAND CANAL DOCK',
  spire_gpo: 'THE SPIRE',
  temple_bar_pub: 'TEMPLE BAR',
  hapenny_bridge: "HA'PENNY BRIDGE",
  oconnell_bridge: "O'CONNELL BRIDGE",
  trinity_campanile: 'TRINITY COLLEGE',
  bank_of_ireland: 'COLLEGE GREEN',
  custom_house: 'CUSTOM HOUSE',
  liberty_hall: 'LIBERTY HALL',
  chq_building: 'CHQ · IFSC',
  sean_ocasey: "SEÁN O'CASEY BR",
  famine_memorial: 'CUSTOM HOUSE QUAY',
  samuel_beckett: 'BECKETT BRIDGE',
  convention_centre: 'CONVENTION CENTRE',
  three_arena: '3ARENA',
  east_link_bridge: 'EAST-LINK BRIDGE',
  capital_dock: 'CAPITAL DOCK',
  ringsend_bridge: 'RINGSEND',
  irishtown_ringsend_park: 'RINGSEND PARK',
  aviva_stadium: 'AVIVA STADIUM',
  poolbeg_chimneys: 'POOLBEG CHIMNEYS',
  poolbeg_lighthouse: 'POOLBEG LIGHTHOUSE',
  half_moon_club: 'GREAT SOUTH WALL',
  dublin_port_cranes: 'DUBLIN PORT',
  grafton_street: 'GRAFTON STREET',
  stephens_green_sc: "ST STEPHEN'S GREEN",
  fusiliers_arch: "ST STEPHEN'S GREEN",
  st_stephens_green: "ST STEPHEN'S GREEN",
  shelbourne_hotel: 'THE SHELBOURNE',
  molly_malone: 'GRAFTON QUARTER',
  leinster_house: 'LEINSTER HOUSE',
  merrion_square: 'MERRION SQUARE',
  government_buildings: 'MERRION SQUARE',
  pepper_canister: 'PEPPER CANISTER',
  doheny_nesbitt: 'BAGGOT STREET',
  huband_bridge: 'GRAND CANAL',
  pearse_station: 'PEARSE STN',
  portobello_harbour: 'PORTOBELLO',
  camden_street_walk: 'CAMDEN STREET',
  whelans_camden: "WHELAN'S · CAMDEN",
  harcourt_luas: 'HARCOURT STREET',
  iveagh_gardens: 'IVEAGH GARDENS',
  national_concert_hall: 'CONCERT HALL',
  four_courts: 'FOUR COURTS',
  st_patricks_cathedral: "ST PATRICK'S",
  christ_church: 'CHRIST CHURCH',
  dublin_castle: 'DUBLIN CASTLE',
  guinness_storehouse: 'GUINNESS STOREHOUSE',
  smithfield_square: 'SMITHFIELD',
  collins_barracks: 'COLLINS BARRACKS',
  heuston_station: 'HEUSTON STN',
  imma_kilmainham: 'IMMA · KILMAINHAM',
  kilmainham_gaol: 'KILMAINHAM GAOL',
  war_memorial_gardens: 'WAR MEMORIAL',
  phoenix_park_wellington: 'PHOENIX PARK',
  dublin_zoo: 'DUBLIN ZOO',
  phoenix_monument: 'PHOENIX PARK',
  aras_an_uachtarain: 'ÁRAS AN UACHTARÁIN',
  papal_cross: 'PAPAL CROSS',
  ashtown_castle: 'ASHTOWN CASTLE',
  magazine_fort: 'MAGAZINE FORT',
  croke_park_stadium: 'CROKE PARK',
  connolly_station: 'CONNOLLY STN',
  fairview_park: 'FAIRVIEW PARK',
  marino_crescent: 'MARINO',
  casino_marino: 'CASINO AT MARINO',
  tolka_park: 'TOLKA PARK',
  st_patricks_drumcondra: 'DRUMCONDRA',
  clontarf_castle: 'CLONTARF CASTLE',
  clontarf_baths: 'CLONTARF BATHS',
  clontarf_yacht: 'CLONTARF SEAFRONT',
  wooden_bridge_bull: 'BULL ISLAND BRIDGE',
  dollymount_strand: 'BULL ISLAND',
  st_annes_castle_folly: "ST ANNE'S PARK",
  st_annes_rose_garden: "ST ANNE'S PARK",
  st_annes_red_stables: "ST ANNE'S PARK",
  st_annes_roman_temple: "ST ANNE'S PARK",
  botanic_gardens: 'BOTANIC GARDENS',
  glasnevin_round_tower: 'GLASNEVIN',
  dalymount_park: 'DALYMOUNT PARK',
  broadstone_station: 'BROADSTONE',
  kings_inns: "KING'S INNS",
  parnell_garden_remembrance: 'PARNELL SQUARE',
  blessington_basin: 'PHIBSBOROUGH',
  rds_arena: 'RDS ARENA',
  herbert_park: 'HERBERT PARK',
  ballsbridge_dodder: 'BALLSBRIDGE',
  sandymount_green: 'SANDYMOUNT',
  sandymount_strand: 'SANDYMOUNT STRAND',
  rathmines_town_hall: 'RATHMINES',
  ranelagh_village: 'RANELAGH',
  harolds_cross_park: "HAROLD'S CROSS",
  harolds_cross_bridge: "HAROLD'S CROSS",
  mount_jerome_chapel: 'MOUNT JEROME',
  sundrive_velodrome: 'SUNDRIVE PARK',
  ucd_belfield: 'UCD BELFIELD',
  energia_donnybrook: 'DONNYBROOK',
  rte_montrose: 'RTÉ MONTROSE',
  merrion_strand: 'MERRION STRAND',
  milltown_viaduct: 'MILLTOWN VIADUCT',
  dodder_orwell_weir: 'RIVER DODDER',
  rathgar_village: 'RATHGAR',
  clonskeagh_dodder: 'CLONSKEAGH',
  dunsink_observatory: 'DUNSINK OBSERVATORY',
  royal_canal_ashtown: 'ROYAL CANAL',
  tolka_valley_park: 'TOLKA VALLEY',
  cabra_gaa_park: 'CABRA',
};

function getAreaOrLandmarkLabel(x, z) {
  // 1. Exact hero zone checks (Aviva Stadium bowl, Bull Island / Dollymount Strand / North Bull Lighthouse)
  if (Math.hypot(x - 529.3, z - 568.9) < 165.0) return 'AVIVA STADIUM';
  if (Math.hypot(x - 5748.0, z - (-521.0)) < 240.0) return 'NORTH BULL LIGHTHOUSE';
  if (x > 3820.0 && z < -950.0) {
    const rx = x - 4250.0, rz = z + 1738.0;
    const u = rx * 0.639 - rz * 0.769;
    const v = rx * 0.769 + rz * 0.639;
    if (u >= -40 && u <= 2520 && v >= -530 && v <= 660) {
      return v > 340 ? 'DOLLYMOUNT STRAND' : 'BULL ISLAND';
    }
  }
  // 2. Nearest famous landmark within weighted detection radius
  if (walkData && walkData.landmarks) {
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < walkData.landmarks.length; i++) {
      const lm = walkData.landmarks[i];
      const d = Math.hypot(x - lm.pos[0], z - lm.pos[2]);
      const reach = Math.max(175.0, (lm.radius || 42.0) * 3.8);
      if (d <= reach) {
        const score = d / reach;
        if (score < bestScore) { bestScore = score; best = lm; }
      }
    }
    if (best) {
      if (MINIMAP_LANDMARK_NAMES[best.id]) return MINIMAP_LANDMARK_NAMES[best.id];
      return best.title.split('&')[0].split('(')[0].trim().toUpperCase();
    }
  }
  // 3. Major Phoenix Park expanse
  if (x < -3650 && z < -420 && z > -2950) return 'PHOENIX PARK';
  // 4. Open water / Dublin Bay / Rivers
  if (physics && physics.getWaterInfo) {
    const wi = physics.getWaterInfo(x, z);
    if (wi && wi.inWater && wi.label) return wi.label;
  }
  // 5. Geographic Dublin District fallback (covers all 12.5 x 7.3 km cleanly!)
  if (x > 3300 && z > -1450) return 'DUBLIN BAY';
  if (x > 1350 && z < -1800) return 'CLONTARF';
  if (x > 1350 && z >= -1800 && z < 450) return 'DUBLIN PORT';
  if (x > 900 && z >= 450 && z < 1950) return 'SANDYMOUNT';
  if (x > 1400 && z >= 1950) return 'MERRION STRAND';
  if (x > -200 && z >= 2100) return 'DONNYBROOK · UCD';
  if (x > -200 && z >= 1050) return 'BALLSBRIDGE';
  if (x > 250 && z >= -450 && z < 1050) return 'RINGSEND';
  if (x > -850 && x <= 450 && z >= -1050 && z < 450) return 'DOCKLANDS';
  if (x > -850 && x <= 1350 && z < -1050 && z > -2450) return 'EAST WALL · FAIRVIEW';
  if (x > -1700 && x <= 1350 && z <= -2450) return 'DRUMCONDRA · MARINO';
  if (x <= -1700 && x > -3400 && z < -2000) return 'GLASNEVIN · PHIBSBORO';
  if (x <= -3400 && z < -2800) return 'CABRA · ASHTOWN';
  if (x <= -2200 && z >= -2000 && z < -600) return 'SMITHFIELD · STONEYBATTER';
  if (x <= -3400 && z >= -600 && z < 800) return 'KILMAINHAM · INCHICORE';
  if (x <= -2300 && z >= 800) return "HAROLD'S CROSS";
  if (x <= -1350 && x > -2300 && z >= 1000 && z < 2300) return 'RATHMINES';
  if (x <= -1350 && x > -2300 && z >= 2300) return 'RATHGAR';
  if (x > -1350 && x <= -200 && z >= 1150 && z < 2350) return 'RANELAGH';
  if (x > -1350 && x <= -200 && z >= 2350) return 'MILLTOWN · CLONSKEAGH';
  if (x <= -1450 && x > -2250 && z >= 550 && z < 1250) return 'PORTOBELLO';
  if (x <= -2150 && x > -3400 && z >= -600 && z < 850) return 'THE LIBERTIES';
  if (x <= -850 && x > -2150 && z >= -1350 && z < 550) return 'CITY CENTRE';
  return 'DUBLIN CITY';
}

// ---------------------------------------------------------------------------
// Minimap (10 Hz, off-screen culled) + Full-Size Interactive Click-to-Jump Map
// ---------------------------------------------------------------------------
function drawMinimap() {
  if (!walkData) return;
  const nowTs = performance.now();
  if (nowTs - lastMinimapTs < 100) return; // Smooth 10 Hz minimap redraw
  lastMinimapTs = nowTs;
  const ctx = minimapCtx, w = minimapCanvas.width, h = minimapCanvas.height;
  ctx.clearRect(0, 0, w, h);
  const b = walkData.bounds;
  const worldW = Math.max(1, b.x_max - b.x_min);
  const worldH = Math.max(1, b.z_max - b.z_min);
  const pos = playMode === 'santa' ? santaPos : rexPos;
  const yaw = playMode === 'santa' ? santaYaw : rexYaw;
  if (minimapLocText) {
    const locLabel = getAreaOrLandmarkLabel(pos.x, pos.z);
    if (locLabel !== _lastMinimapLabel) {
      _lastMinimapLabel = locLabel;
      minimapLocText.textContent = locLabel;
    }
  }

  const spanM = Math.min(2200.0, worldH);
  const vx0 = THREE.MathUtils.clamp(pos.x - spanM * 0.5, b.x_min, Math.max(b.x_min, b.x_max - spanM));
  const vz0 = THREE.MathUtils.clamp(pos.z - spanM * 0.5, b.z_min, Math.max(b.z_min, b.z_max - spanM));

  const img = minimapMode === 'sat' ? minimapImgSat : minimapImgOsm;
  if (img && img.complete && img.naturalWidth > 0) {
    const sx = ((vx0 - b.x_min) / worldW) * img.naturalWidth;
    const sy = ((vz0 - b.z_min) / worldH) * img.naturalHeight;
    const sw = (spanM / worldW) * img.naturalWidth;
    const sh = (spanM / worldH) * img.naturalHeight;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  } else {
    ctx.fillStyle = '#142030'; ctx.fillRect(0, 0, w, h);
  }

  const toPx = (x, z) => [((x - vx0) / spanM) * w, ((z - vz0) / spanM) * h];

  if (crowd) {
    // v35: Spatial-grid queried minimap (5x less CPU than iterating all 11,800 city-wide agents!)
    const gCell = 250.0;
    const gx0 = Math.floor(vx0 / gCell), gx1 = Math.floor((vx0 + spanM) / gCell);
    const gz0 = Math.floor(vz0 / gCell), gz1 = Math.floor((vz0 + spanM) / gCell);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = `${gx},${gz}`;
        const pArr = crowd._peopleGrid && crowd._peopleGrid.get(k);
        if (pArr) {
          for (let i = 0; i < pArr.length; i++) {
            const n = pArr[i];
            const [nx, ny] = toPx(n.pos.x, n.pos.z);
            if (nx < 0 || nx > w || ny < 0 || ny > h) continue;
            ctx.fillStyle = (playMode === 'trex' && n.panicTimer > 0) ? '#ff4444' : 'rgba(255,255,255,0.7)';
            ctx.fillRect(nx - 1, ny - 1, 2, 2);
          }
        }
        const cArr = crowd._carGrid && crowd._carGrid.get(k);
        if (cArr) {
          for (let i = 0; i < cArr.length; i++) {
            const car = cArr[i];
            const [cx, cy] = toPx(car.pos.x, car.pos.z);
            if (cx < 0 || cx > w || cy < 0 || cy > h) continue;
            ctx.fillStyle = car.isTaxi ? '#fde047' : 'rgba(251, 146, 60, 0.85)';
            ctx.fillRect(cx - 1.2, cy - 1.2, 2.4, 2.4);
          }
        }
        const bArr = crowd._busGrid && crowd._busGrid.get(k);
        if (bArr) {
          for (let i = 0; i < bArr.length; i++) {
            const bus = bArr[i];
            const [bx, by] = toPx(bus.pos.x, bus.pos.z);
            if (bx < 0 || bx > w || by < 0 || by > h) continue;
            ctx.fillStyle = bus.isGreen ? '#22c55e' : '#facc15';
            ctx.fillRect(bx - 2.2, by - 2.2, 4.4, 4.4);
          }
        }
      }
    }
    for (const tr of [crowd.dart, crowd.dart2, crowd.dart3]) {
      if (!tr) continue;
      const [dx, dy] = toPx(tr.position.x, tr.position.z);
      if (dx < -4 || dx > w + 4 || dy < -4 || dy > h + 4) continue;
      ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(dx, dy, 3.6, 0, Math.PI * 2); ctx.fill();
    }
    for (const sb of (crowd.bayBoats || [])) {
      const [sx, sy] = toPx(sb.mesh.position.x, sb.mesh.position.z);
      if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
      ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(sx, sy, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    if (crowd.liffeyBoat) {
      const [bx, by] = toPx(crowd.liffeyBoat.position.x, crowd.liffeyBoat.position.z);
      if (bx >= -4 && bx <= w + 4 && by >= -4 && by <= h + 4) {
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  if (playMode === 'santa' && santaGame) {
    for (const t of santaGame.targets) {
      const [tx, ty] = toPx(t.pos[0], t.pos[2]);
      if (tx < -5 || tx > w + 5 || ty < -5 || ty > h + 5) continue;
      ctx.beginPath();
      ctx.arc(tx, ty, t.is_landmark ? 4.2 : 2.8, 0, Math.PI * 2);
      ctx.fillStyle = t.delivered ? '#22c55e' : (t.is_landmark ? '#facc15' : '#ef4444');
      ctx.fill();
      if (!t.delivered) { ctx.lineWidth = 1; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    }
  } else if (playMode === 'trex' && trexGame) {
    for (const c of trexGame.cacti) {
      if (c.collected) continue;
      const [cx, cy] = toPx(c.pos[0], c.pos[2]);
      if (cx < -3 || cx > w + 3 || cy < -3 || cy > h + 3) continue;
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
    }
    for (const r of trexGame.relics) {
      const [rx, ry] = toPx(r.pos[0], r.pos[2]);
      if (rx < -6 || rx > w + 6 || ry < -6 || ry > h + 6) continue;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(Math.PI * 0.25);
      const sz = r.claimed ? 3.0 : 4.2;
      ctx.fillStyle = r.claimed ? '#22c55e' : '#00f5d4';
      ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
      if (!r.claimed) { ctx.lineWidth = 1.2; ctx.strokeStyle = '#ffd166'; ctx.strokeRect(-sz, -sz, sz * 2, sz * 2); }
      ctx.restore();
    }
    // Dashed aqua compass vector pointing toward nearest unclaimed Relic!
    const nr = trexGame.getNearestUnclaimed(pos, camYaw);
    if (nr) {
      const [px0, py0] = toPx(pos.x, pos.z);
      const [nx0, ny0] = toPx(nr.relic.pos[0], nr.relic.pos[2]);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(nx0, ny0); ctx.stroke();
      ctx.restore();
    }
  }

  const [px, py] = toPx(pos.x, pos.z);
  const ang = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
  ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 18, ang - 0.55, ang + 0.55); ctx.closePath();
  ctx.fillStyle = playMode === 'santa' ? 'rgba(250, 204, 21, 0.35)' : 'rgba(234, 67, 53, 0.35)'; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, 5.2, 0, Math.PI * 2);
  ctx.fillStyle = playMode === 'santa' ? '#dc2626' : '#ea4335'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
}

const BIGMAP_FEATURED_IDS = new Set([
  'barrow_skybridge', 'bolands_mills', 'grand_canal_square', 'temple_bar_pub',
  'spire_gpo', 'grafton_street', 'st_stephens_green', 'merrion_square',
  'aviva_stadium', 'crokepark', 'croke_park_stadium', 'clontarf_castle',
  'poolbeg_lighthouse', 'poolbeg_chimneys', 'portobello_harbour', 'pearse_station',
  '3arena', 'custom_house', 'wooden_bridge_bull',
  'four_courts', 'st_patricks_cathedral', 'guinness_storehouse', 'heuston_station',
  'phoenix_park_wellington', 'imma_kilmainham',
  'dublin_zoo', 'aras_an_uachtarain', 'papal_cross', 'magazine_fort',
  'war_memorial_gardens', 'kilmainham_gaol', 'ashtown_castle',
  'botanic_gardens', 'glasnevin_round_tower', 'dalymount_park', 'broadstone_station',
  'parnell_garden_remembrance', 'rds_arena', 'herbert_park', 'sandymount_strand',
  'rathmines_town_hall', 'ranelagh_village',
  'casino_marino', 'tolka_park', 'st_annes_castle_folly', 'st_annes_rose_garden',
  'harolds_cross_park', 'mount_jerome_chapel', 'sundrive_velodrome',
  'ucd_belfield', 'energia_donnybrook', 'rte_montrose', 'merrion_strand',
  'milltown_viaduct', 'rathgar_village', 'dunsink_observatory', 'royal_canal_ashtown', 'tolka_valley_park', 'cabra_gaa_park',
]);

function openBigMap() {
  if (!bigmapModal || !walkData) return;
  setMouseLookLock(false, true);
  audio.playUiTick();
  bigmapModal.classList.remove('hidden');
  if (btnBigmapStyle) btnBigmapStyle.textContent = minimapMode === 'sat' ? 'SAT' : 'MAP';
  requestAnimationFrame(() => drawBigMap(null));
}

function closeBigMap() {
  if (!bigmapModal) return;
  bigmapModal.classList.add('hidden');
}

function getBigMapCoords(clientX, clientY) {
  if (!bigmapCanvas || !bigmapRect || !walkData) return null;
  const rect = bigmapCanvas.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  const b = walkData.bounds;
  const worldW = Math.max(1, b.x_max - b.x_min);
  const worldH = Math.max(1, b.z_max - b.z_min);
  const fx = (px - bigmapRect.ox) / bigmapRect.rw;
  const fy = (py - bigmapRect.oy) / bigmapRect.rh;
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return null;
  return { px, py, wx: b.x_min + fx * worldW, wz: b.z_min + fy * worldH };
}

function findNearestBigMapLandmark(px, py, maxPx = 18) {
  if (!bigmapRect || !walkData) return null;
  const b = walkData.bounds;
  const worldW = Math.max(1, b.x_max - b.x_min);
  const worldH = Math.max(1, b.z_max - b.z_min);
  let best = null, bestD = maxPx;
  for (const lm of walkData.landmarks) {
    const lx = bigmapRect.ox + ((lm.pos[0] - b.x_min) / worldW) * bigmapRect.rw;
    const ly = bigmapRect.oy + ((lm.pos[2] - b.z_min) / worldH) * bigmapRect.rh;
    const d = Math.hypot(lx - px, ly - py);
    if (d < bestD) { bestD = d; best = lm; }
  }
  return best;
}

function drawBigMap(hoverPx = null) {
  if (!bigmapCanvas || !bigmapCtx || !walkData) return;
  const wrap = bigmapCanvas.parentElement;
  const cw = Math.max(100, wrap.clientWidth);
  const ch = Math.max(100, wrap.clientHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (bigmapCanvas.width !== Math.round(cw * dpr) || bigmapCanvas.height !== Math.round(ch * dpr)) {
    bigmapCanvas.width = Math.round(cw * dpr);
    bigmapCanvas.height = Math.round(ch * dpr);
  }
  const ctx = bigmapCtx;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0c1420';
  ctx.fillRect(0, 0, cw, ch);

  const b = walkData.bounds;
  const worldW = Math.max(1, b.x_max - b.x_min);
  const worldH = Math.max(1, b.z_max - b.z_min);
  const scale = Math.min(cw / worldW, ch / worldH);
  const rw = worldW * scale, rh = worldH * scale;
  const ox = (cw - rw) * 0.5, oy = (ch - rh) * 0.5;
  bigmapRect = { ox, oy, rw, rh };

  const img = minimapMode === 'sat' ? minimapImgSat : minimapImgOsm;
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, ox, oy, rw, rh);
  }
  const toPx = (wx, wz) => [ox + ((wx - b.x_min) / worldW) * rw, oy + ((wz - b.z_min) / worldH) * rh];

  // Delivery beacons in Santa mode / Chrome Relics in T-Rex mode
  if (playMode === 'santa' && santaGame) {
    for (const t of santaGame.targets) {
      const [tx, ty] = toPx(t.pos[0], t.pos[2]);
      ctx.beginPath();
      ctx.arc(tx, ty, t.is_landmark ? 4.2 : 2.6, 0, Math.PI * 2);
      ctx.fillStyle = t.delivered ? '#22c55e' : (t.is_landmark ? '#facc15' : '#ef4444');
      ctx.fill();
    }
  } else if (playMode === 'trex' && trexGame) {
    for (const r of trexGame.relics) {
      const [rx, ry] = toPx(r.pos[0], r.pos[2]);
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(Math.PI * 0.25);
      const sz = r.claimed ? 3.5 : 5.2;
      ctx.fillStyle = r.claimed ? '#22c55e' : '#00f5d4';
      ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
      if (!r.claimed) { ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffd166'; ctx.strokeRect(-sz, -sz, sz * 2, sz * 2); }
      ctx.restore();
    }
  }

  // Key landmark pins + crisp de-overlapped labels
  const BIGMAP_SHORT_LABELS = {
    barrow_skybridge: 'Barrow St',
    bolands_mills: 'Bolands Mills',
    grand_canal_square: 'Grand Canal Sq',
    temple_bar_pub: 'Temple Bar',
    spire_gpo: 'The Spire',
    grafton_street: 'Grafton St',
    st_stephens_green: "Stephen's Green",
    merrion_square: 'Merrion Sq',
    aviva_stadium: 'Aviva Stadium',
    crokepark: 'Croke Park',
    croke_park_stadium: 'Croke Park',
    clontarf_castle: 'Clontarf Castle',
    poolbeg_lighthouse: 'Poolbeg Light',
    poolbeg_chimneys: 'Poolbeg',
    portobello_harbour: 'Portobello',
    pearse_station: 'Pearse Stn',
    '3arena': '3Arena',
    custom_house: 'Custom House',
    wooden_bridge_bull: 'Wooden Bridge',
    four_courts: 'Four Courts',
    st_patricks_cathedral: "St Patrick's",
    guinness_storehouse: 'Guinness',
    heuston_station: 'Heuston Stn',
    phoenix_park_wellington: 'Wellington',
    imma_kilmainham: 'IMMA',
    dublin_zoo: 'Dublin Zoo',
    aras_an_uachtarain: 'Áras an Uachtaráin',
    papal_cross: 'Papal Cross',
    magazine_fort: 'Magazine Fort',
    war_memorial_gardens: 'War Memorial',
    kilmainham_gaol: 'Kilmainham Gaol',
    ashtown_castle: 'Ashtown Castle',
    botanic_gardens: 'Botanic Gardens',
    glasnevin_round_tower: 'Glasnevin',
    dalymount_park: 'Dalymount Park',
    broadstone_station: 'Broadstone',
    parnell_garden_remembrance: 'Parnell Sq',
    rds_arena: 'RDS Arena',
    herbert_park: 'Herbert Park',
    sandymount_strand: 'Sandymount',
    rathmines_town_hall: 'Rathmines',
    ranelagh_village: 'Ranelagh',
    casino_marino: 'Casino Marino',
    tolka_park: 'Tolka Park',
    st_annes_castle_folly: 'Clontarf Castle',
    st_annes_rose_garden: "St Anne's Park",
    harolds_cross_park: "Harold's Cross",
    mount_jerome_chapel: 'Mount Jerome',
    sundrive_velodrome: 'Sundrive Velo',
  };
  ctx.font = 'bold 11px Outfit, sans-serif';
  ctx.textBaseline = 'middle';
  for (const lm of walkData.landmarks) {
    const featured = BIGMAP_FEATURED_IDS.has(lm.id);
    if (!featured && !lm.discoverable) continue;
    const [lx, ly] = toPx(lm.pos[0], lm.pos[2]);
    ctx.beginPath();
    ctx.arc(lx, ly, featured ? 4.5 : 2.4, 0, Math.PI * 2);
    ctx.fillStyle = featured ? '#00f5d4' : 'rgba(255,255,255,0.55)';
    ctx.fill();
    if (featured) {
      ctx.lineWidth = 1.2; ctx.strokeStyle = '#12061e'; ctx.stroke();
      const short = BIGMAP_SHORT_LABELS[lm.id] || lm.title.split('&')[0].split('(')[0].trim();
      const tw = ctx.measureText(short).width;
      // Flip near right edge and place tight city-centre labels on distinct quadrants so zero overlap!
      let bx = lx + 6, by = ly;
      if (lx + tw + 18 > cw) bx = lx - tw - 14;
      if (lm.id === 'grafton_street') { bx = lx - tw - 10; by = ly + 2; }
      else if (lm.id === 'merrion_square') { bx = lx - tw - 10; by = ly + 17; }
      else if (lm.id === 'pearse_station') { bx = lx - tw - 10; by = ly - 10; }
      else if (lm.id === 'grand_canal_square') { bx = lx + 7; by = ly - 8; }
      else if (lm.id === 'bolands_mills') { bx = lx + 8; by = ly + 2; }
      else if (lm.id === 'barrow_skybridge') { bx = lx + 9; by = ly + 14; }
      else if (lm.id === 'poolbeg_chimneys') { bx = lx + 7; by = ly + 12; }
      bx = Math.max(8, Math.min(cw - tw - 16, bx));
      ctx.fillStyle = 'rgba(12, 6, 22, 0.86)';
      ctx.fillRect(bx, by - 8, tw + 8, 16);
      ctx.fillStyle = '#fff8fc';
      ctx.fillText(short, bx + 4, by);
    }
  }

  // Player live dot + heading cone
  const pos = playMode === 'santa' ? santaPos : rexPos;
  const yaw = playMode === 'santa' ? santaYaw : rexYaw;
  const [px, py] = toPx(pos.x, pos.z);
  const ang = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
  ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 20, ang - 0.55, ang + 0.55); ctx.closePath();
  ctx.fillStyle = 'rgba(255, 79, 163, 0.42)'; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ff4fa3'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();

  // Hover crosshair
  if (hoverPx) {
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hoverPx.px - 12, hoverPx.py); ctx.lineTo(hoverPx.px + 12, hoverPx.py); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hoverPx.px, hoverPx.py - 12); ctx.lineTo(hoverPx.px, hoverPx.py + 12); ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// Input Handlers
// ---------------------------------------------------------------------------
window.addEventListener('keydown', (e) => {
  const code = e.code; keys[code] = true;
  if (code === 'KeyM' && state !== 'playing') { toggleViceSynthUI(); return; }

  // Loading screen slide navigation
  if (!loadingScreen.classList.contains('hidden')) {
    if (code === 'ArrowRight') { audio.playUiTick(); showViceSlide(viceSlideIdx + 1); restartViceSlideTimer(); }
    else if (code === 'ArrowLeft') { audio.playUiTick(); showViceSlide(viceSlideIdx - 1); restartViceSlideTimer(); }
    return;
  }

  if (state === 'title') {
    if (!placesDrawer.classList.contains('hidden')) {
      if (code === 'Escape') placesDrawer.classList.add('hidden');
      return;
    }
    const menuItems = [...titleScreen.querySelectorAll('.vice-item')];
    const curIdx = Math.max(0, menuItems.findIndex((el) => el.classList.contains('is-selected')));
    if (code === 'ArrowDown' || code === 'KeyS') {
      e.preventDefault();
      const next = (curIdx + 1) % menuItems.length;
      menuItems.forEach((el, i) => el.classList.toggle('is-selected', i === next));
      audio.playUiTick();
    } else if (code === 'ArrowUp' || code === 'KeyW') {
      e.preventDefault();
      const prev = (curIdx - 1 + menuItems.length) % menuItems.length;
      menuItems.forEach((el, i) => el.classList.toggle('is-selected', i === prev));
      audio.playUiTick();
    } else if (code === 'ArrowRight' || code === 'ArrowLeft') {
      e.preventDefault();
      const dir = code === 'ArrowRight' ? 1 : -1;
      const curId = menuItems[curIdx].id;
      if (curId === 'btn-start-player') { setPlayerSelection(selectedPlayer === 'santa' ? 'trex' : 'santa'); audio.playUiTick(); }
      else if (curId === 'btn-start-places') { cycleMenuLocation(dir); }
      else if (curId === 'btn-start-time') { applyTimePreset(timeIdx + dir); audio.playUiTick(); }
      else if (curId === 'btn-start-weather') { applyWeatherPreset(weatherIdx + dir); audio.playUiTick(); }
      else if (curId === 'btn-start-sfx') { toggleSfxSetting(); }
    } else if (code === 'KeyL') {
      e.preventDefault();
      audio.playUiTick();
      placesDrawer.classList.remove('hidden');
    } else if (code === 'Space' || code === 'Enter') {
      e.preventDefault();
      menuItems[curIdx].click();
    }
    return;
  }
  if (state !== 'playing') return;

  if (code === 'KeyR') doPrimaryAction();
  else if (code === 'Space') {
    e.preventDefault();
    if (playMode === 'trex') doJump();
  }
  else if (code === 'KeyF' && !isTouchDevice) {
    e.preventDefault();
    audio.playUiTick();
    setMouseLookLock(!mouseLookLocked);
  }
  else if (code === 'KeyH' && !isTouchDevice) {
    e.preventDefault();
    audio.playUiTick();
    togglePcControlsPanel();
  }
  else if (code === 'KeyT') applyTimePreset(timeIdx + 1);
  else if (code === 'KeyB') applyWeatherPreset(weatherIdx + 1);
  else if (code === 'Escape') {
    if (mouseLookLocked) setMouseLookLock(false, true);
    closeBigMap();
    placesDrawer.classList.add('hidden');
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) {
    mouseLookLocked = true;
  } else if (mouseLookLocked) {
    mouseLookLocked = false;
    lastFreeX = null;
    lastFreeY = null;
  }
  syncMouseLockUI();
});

canvas.addEventListener('mousedown', (e) => {
  if (state !== 'playing' || e.button !== 0) return;
  audio.unlock();
  if (mouseLookLocked && document.pointerLockElement !== canvas && canvas.requestPointerLock) {
    try {
      const res = canvas.requestPointerLock();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch (_) {}
  }
  isDragging = true; lastPX = e.clientX; lastPY = e.clientY;
});
window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mousemove', (e) => {
  if (state !== 'playing') return;
  // 1. Native Pointer Lock (infinite 360-degree mouse pan without holding click!)
  if (document.pointerLockElement === canvas) {
    const mx = THREE.MathUtils.clamp(e.movementX || 0, -140, 140);
    const my = THREE.MathUtils.clamp(e.movementY || 0, -140, 140);
    camYaw -= mx * 0.0038;
    camPitch = THREE.MathUtils.clamp(camPitch + my * 0.0032, 0.05, 1.22);
    return;
  }
  // 2. Fallback Free-Mouse Look when locked without browser pointer lock (pan without holding click!)
  if (mouseLookLocked) {
    if (e.target && e.target !== canvas) { lastFreeX = null; lastFreeY = null; return; }
    if (lastFreeX !== null && lastFreeY !== null) {
      const dx = THREE.MathUtils.clamp(e.clientX - lastFreeX, -140, 140);
      const dy = THREE.MathUtils.clamp(e.clientY - lastFreeY, -140, 140);
      camYaw -= dx * 0.0052;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0042, 0.05, 1.22);
    }
    lastFreeX = e.clientX;
    lastFreeY = e.clientY;
    return;
  }
  // 3. Standard click-and-drag pan
  if (!isDragging) return;
  camYaw -= (e.clientX - lastPX) * 0.0055;
  camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - lastPY) * 0.0045, 0.05, 1.22);
  lastPX = e.clientX; lastPY = e.clientY;
});
canvas.addEventListener('wheel', (e) => { camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.04, 8.5, 125.0); }, { passive: true });

// Touch look
canvas.addEventListener('touchstart', (e) => {
  if (state !== 'playing') return; audio.unlock();
  for (const t of e.changedTouches) if (touchLookId === null) { touchLookId = t.identifier; touchLX = t.clientX; touchLY = t.clientY; }
}, { passive: true });
canvas.addEventListener('touchmove', (e) => {
  if (state !== 'playing') return;
  for (const t of e.changedTouches) if (t.identifier === touchLookId) {
    camYaw -= (t.clientX - touchLX) * 0.006;
    camPitch = THREE.MathUtils.clamp(camPitch + (t.clientY - touchLY) * 0.005, 0.05, 1.22);
    touchLX = t.clientX; touchLY = t.clientY;
  }
}, { passive: true });
const endTL = (e) => { for (const t of e.changedTouches) if (t.identifier === touchLookId) touchLookId = null; };
canvas.addEventListener('touchend', endTL, { passive: true });
canvas.addEventListener('touchcancel', endTL, { passive: true });

function updateJoy(cx0, cy0) {
  const rect = joyZone.getBoundingClientRect();
  let dx = cx0 - (rect.left + rect.width / 2), dy = cy0 - (rect.top + rect.height / 2);
  const maxR = 42, d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  joyVec.x = dx / maxR; joyVec.y = dy / maxR;
}
joyZone.addEventListener('touchstart', (e) => { e.stopPropagation(); audio.unlock(); const t = e.changedTouches[0]; joyActive = true; joyId = t.identifier; updateJoy(t.clientX, t.clientY); }, { passive: false });
joyZone.addEventListener('touchmove', (e) => { e.preventDefault(); e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === joyId) updateJoy(t.clientX, t.clientY); }, { passive: false });
const resetJoy = () => { joyActive = false; joyId = null; joyVec.x = 0; joyVec.y = 0; joyKnob.style.transform = 'translate(-50%, -50%)'; };
joyZone.addEventListener('touchend', resetJoy); joyZone.addEventListener('touchcancel', resetJoy);

btnTAction.addEventListener('touchstart', (e) => { e.preventDefault(); doPrimaryAction(); });
btnTUp.addEventListener('touchstart', (e) => { e.preventDefault(); if (playMode === 'trex') doJump(); else touchUp = true; });
btnTUp.addEventListener('touchend', () => { touchUp = false; });
btnTDown.addEventListener('touchstart', (e) => { e.preventDefault(); touchDown = true; });
btnTDown.addEventListener('touchend', () => { touchDown = false; });

function returnToMainMenu() {
  setMouseLookLock(false, true);
  audio.playUiTick();
  closeBigMap();
  hud.classList.add('hidden');
  placesDrawer.classList.add('hidden');
  victoryModal.classList.add('hidden');
  if (cloudVeil) cloudVeil.style.opacity = '0';
  stopViceSlideTimer();
  if (viceBgDeck) viceBgDeck.classList.add('hidden');
  if (viceLoadPips) viceLoadPips.classList.remove('on-title');
  titleScreen.classList.remove('hidden');
  state = 'title';
  setPlayerSelection(playMode);
}

if (btnPlay) btnPlay.addEventListener('click', () => { audio.playUiConfirm(); startGame(selectedPlayer); });
if (btnStartPlayer) {
  btnStartPlayer.addEventListener('click', () => {
    setPlayerSelection(selectedPlayer === 'santa' ? 'trex' : 'santa');
    audio.playUiTick();
  });
}
if (btnStartPlaces) {
  btnStartPlaces.addEventListener('click', () => {
    cycleMenuLocation(1);
  });
}
if (btnPlacesList) {
  btnPlacesList.addEventListener('click', () => {
    audio.playUiTick();
    placesDrawer.classList.remove('hidden');
  });
}
if (btnTitleList) {
  btnTitleList.addEventListener('click', () => {
    audio.playUiTick();
    placesDrawer.classList.remove('hidden');
  });
}
if (btnStartTime) {
  btnStartTime.addEventListener('click', () => {
    applyTimePreset(timeIdx + 1);
    audio.playUiTick();
  });
}
if (btnStartWeather) {
  btnStartWeather.addEventListener('click', () => {
    applyWeatherPreset(weatherIdx + 1);
    audio.playUiTick();
  });
}
if (btnStartSfx) btnStartSfx.addEventListener('click', toggleSfxSetting);
if (btnTitleEnter) btnTitleEnter.addEventListener('click', () => startGame(selectedPlayer));
if (btnTitleScene) btnTitleScene.addEventListener('click', () => { audio.playUiTick(); });
if (btnLoadSynth) btnLoadSynth.addEventListener('click', toggleViceSynthUI);
if (btnTitleSynth) btnTitleSynth.addEventListener('click', toggleViceSynthUI);
if (btnLoadPrev) btnLoadPrev.addEventListener('click', () => { audio.playUiTick(); showViceSlide(viceSlideIdx + 1); restartViceSlideTimer(); });
if (btnBackTitle) btnBackTitle.addEventListener('click', returnToMainMenu);
if (btnVictoryMenu) btnVictoryMenu.addEventListener('click', returnToMainMenu);

titleScreen.querySelectorAll('.vice-item').forEach((item) => {
  item.addEventListener('mouseenter', () => {
    titleScreen.querySelectorAll('.vice-item').forEach((el) => el.classList.remove('is-selected'));
    item.classList.add('is-selected');
    audio.playUiTick();
  });
});

if (btnMouseLock) {
  btnMouseLock.addEventListener('click', () => {
    audio.unlock();
    audio.playUiTick();
    setMouseLookLock(!mouseLookLocked);
  });
}
if (btnToggleControls) {
  btnToggleControls.addEventListener('click', () => {
    audio.playUiTick();
    togglePcControlsPanel();
  });
}
btnTime.addEventListener('click', () => applyTimePreset(timeIdx + 1));
if (btnWeather) btnWeather.addEventListener('click', () => applyWeatherPreset(weatherIdx + 1));
btnClosePlaces.addEventListener('click', () => placesDrawer.classList.add('hidden'));
btnReplaySanta.addEventListener('click', () => {
  victoryModal.classList.add('hidden');
  if (playMode === 'trex' && trexGame) {
    trexGame.reset();
    trex.setCrownVisible(false);
    syncTrexHudUI(true);
    audio.playRoar();
  } else if (santaGame) {
    santaGame.reset();
    scorePill.textContent = `🎁 0 / ${santaGame.targets.length}`;
    audio.playJingleBell();
  }
});
if (trexQuestPill) trexQuestPill.addEventListener('click', openBigMap);
minimapWrap.addEventListener('click', openBigMap);
if (minimapLocation) minimapLocation.addEventListener('click', openBigMap);
if (btnCloseBigmap) btnCloseBigmap.addEventListener('click', closeBigMap);
if (btnBigmapStyle) {
  btnBigmapStyle.addEventListener('click', () => {
    minimapMode = minimapMode === 'sat' ? 'osm' : 'sat';
    btnBigmapStyle.textContent = minimapMode === 'sat' ? 'SAT' : 'MAP';
    drawBigMap(null);
  });
}
if (bigmapModal) {
  bigmapModal.addEventListener('click', (e) => { if (e.target === bigmapModal) closeBigMap(); });
}
if (bigmapCanvas) {
  bigmapCanvas.addEventListener('mousemove', (e) => {
    const c = getBigMapCoords(e.clientX, e.clientY);
    if (!c) return;
    const lm = findNearestBigMapLandmark(c.px, c.py, 18);
    if (bigmapHint) bigmapHint.textContent = lm ? `Click to jump to: ${lm.title}` : 'Click or tap anywhere on Dublin to jump straight there!';
    drawBigMap(c);
  });
  bigmapCanvas.addEventListener('click', (e) => {
    const c = getBigMapCoords(e.clientX, e.clientY);
    if (!c) return;
    const lm = findNearestBigMapLandmark(c.px, c.py, 18);
    if (lm) { teleportTo(lm); closeBigMap(); }
    else { teleportToCoords(c.wx, c.wz, 'Selected Map Location'); closeBigMap(); }
  });
}
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  postfx.resize(window.innerWidth, window.innerHeight, renderer.getPixelRatio(), streaming ? streaming.targetMsaa : 4);
  if (bigmapModal && !bigmapModal.classList.contains('hidden')) drawBigMap(null);
});

function startGame(chosenMode = 'santa') {
  audio.unlock();
  stopViceSlideTimer();
  state = 'playing';
  if (viceBgDeck) viceBgDeck.classList.add('hidden');
  titleScreen.classList.add('hidden');
  placesDrawer.classList.add('hidden');
  hud.classList.remove('hidden');
  if (isTouchDevice) touchUi.classList.remove('hidden');
  setPlayMode(chosenMode);
  if (selectedSpawnLm) teleportTo(selectedSpawnLm);
  renderer.shadowMap.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
async function init() {
  try {
    const [resp, rnResp, pkResp] = await Promise.all([
      fetch('./data/walk_data.json?v=35'),
      fetch('./data/road_network_ssot.json?v=35').catch(() => null),
      fetch('./data/parks_living.json?v=35').catch(() => null),
    ]);
    if (!resp.ok) throw new Error(`walk_data.json HTTP ${resp.status}`);
    walkData = await resp.json();
    const roadNet = (rnResp && rnResp.ok) ? await rnResp.json() : null;
    const parksData = (pkResp && pkResp.ok) ? await pkResp.json() : null;
    if (roadNet && roadNet.semantic_meta) {
      await semanticMap.load(roadNet.semantic_meta).catch((err) => console.warn('semanticMap load skipped:', err));
    }
    if (roadNet && roadNet.void_colliders) walkData.void_colliders = roadNet.void_colliders;
    if (roadNet && roadNet.extra_bridges && roadNet.extra_bridges.length) {
      walkData.bridges = [...(walkData.bridges || []), ...roadNet.extra_bridges];
    }
    renderPlacesList();
    minimapImgSat = new Image(); minimapImgSat.src = './assets/maps/minimap_sat.jpg?v=35';
    minimapImgOsm = new Image(); minimapImgOsm.src = './assets/maps/minimap_osm.jpg?v=35';

    const loader = new GLTFLoader();
    const tiles = walkData.tiles || [];
    const primaryTiles = tiles.filter((t) => (t.priority || 1) === 1);
    if (qaMode) {
      const qaTarget = qaCamLook
        ? [qaCamLook[0], qaCamLook[2]]
        : (qaLoc ? (() => {
            const lm = walkData.landmarks.find((l) => l.id === qaLoc);
            return lm ? [lm.pos[0], lm.pos[2]] : null;
          })() : null);
      if (qaTarget) {
        const [tx, tz] = qaTarget;
        for (const t of tiles) {
          if (primaryTiles.includes(t) || !t.bounds) continue;
          const b = t.bounds;
          const dx = tx < b.x_min ? b.x_min - tx : (tx > b.x_max ? tx - b.x_max : 0);
          const dz = tz < b.z_min ? b.z_min - tz : (tz > b.z_max ? tz - b.z_max : 0);
          if (Math.hypot(dx, dz) < 550) primaryTiles.push(t);
        }
      }
    }
    const seenMatUuids = new Set();

    // Initialize ultrarealistic multi-region GLSL water system BEFORE mounting tiles so Mat_Canal_Water swaps seamlessly!
    waterMgr = new DublinWaterManager(scene, walkData);
    waterMgr.setTimePreset(TIME_PRESETS[timeIdx]);

    function setupCityMaterial(m) {
      if (!m || seenMatUuids.has(m.uuid)) return null;
      seenMatUuids.add(m.uuid);
      // Apply 8x anisotropic filtering to every PBR texture for razor-sharp street-level brickwork & signage!
      for (const tk of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
        if (m[tk]) m[tk].anisotropy = maxAniso;
      }
      const p = TIME_PRESETS[timeIdx];
      const mn = (m.name || '').toLowerCase();
      if (mn.includes('baths_poolwater')) {
        m.metalness = 0.25; m.roughness = 0.05;
        m.envMapIntensity = 1.65;
        m.normalMap = waterNormalTex;
        m.normalScale = new THREE.Vector2(0.18, 0.18);
        m.emissive.setHex(0x0ca4b4);
        m.emissiveIntensity = 0.42;
      } else if (mn.includes('water') && !mn.includes('waterways')) {
        return waterMgr.getWaterMaterial();
      } else if (mn.includes('mat_facade_') && m.emissiveMap) {
        m.emissive.setHex(0xffffff);
        m.emissiveIntensity = p.windowGlow;
        facadeEmissives.push(m);
      } else if (
        mn.includes('red_light_stalk') || mn.includes('stalk_amber') ||
        mn.includes('bolands_sign_gold') || mn.includes('bolands_mural') ||
        mn.includes('chq_sign') || mn.includes('theatre_crimson') ||
        mn.includes('templebar_sign') || mn.includes('grafton_nollaig') ||
        mn.includes('bewleys_sign') || mn.includes('shelbourne_sign') ||
        mn.includes('whelans_sign') || mn.includes('bleedinghorse_sign') ||
        mn.includes('doheny_nesbitt_sign') || mn.includes('3arena_sign') || mn.includes('aviva_sign') ||
        mn.includes('crokepark_sign') || mn.includes('crokepark_screen') ||
        mn.includes('clontarfcastle_sign') || mn.includes('clontarfbaths_sign') ||
        mn.includes('yachtclontarf_sign') || mn.includes('hero_guinnesssign') ||
        mn.includes('heuston_sign') || mn.includes('heuston_clock') ||
        mn.includes('dublinzoo_sign') || mn.includes('kilmainham_sign') ||
        mn.includes('botanic_sign') || mn.includes('rds_sign') ||
        mn.includes('dalymount_sign') || mn.includes('rathmines_sign') ||
        mn.includes('broadstone_sign') || mn.includes('clock_gold') ||
        mn.includes('sign_marino') || mn.includes('sign_tolka') ||
        mn.includes('sign_castle') || mn.includes('sign_stannes') ||
        mn.includes('sign_mountjerome') || mn.includes('sign_sundrive') ||
        mn.includes('sign_ucd') || mn.includes('sign_donnybrook') ||
        mn.includes('sign_rte') || mn.includes('sign_milltown') ||
        mn.includes('sign_rathgar') || mn.includes('sign_dunsink') ||
        mn.includes('sign_ashtown') ||
        mn.includes('nch_banner') || mn.includes('dublinbus_ad')
      ) {
        m.emissiveIntensity = p.stalkBoost;
        stalkEmissives.push(m);
      } else if (mn.includes('portland_floodlit') || mn.includes('boardwalk_led') || mn.includes('bolands_cafe_indigo') || mn.includes('dart_gcd_sign') || mn.includes('dart_tara_sign') || mn.includes('dart_connolly_sign') || mn.includes('dart_clontarf_sign')) {
        m.emissiveIntensity = p.id === 'night' ? 0.85 : (p.id === 'golden' ? 0.38 : 0.05);
        floodlitEmissives.push(m);
      } else if (
        mn.includes('skybridge_yellowglow') || mn.includes('lamp_bulb') ||
        mn.includes('warm_window_glow') || mn.includes('festive_bulb') ||
        mn.includes('theatre_green_led') ||
        mn.includes('theatre_white_rim') ||
        mn.includes('ccd_cyan_glow') || mn.includes('ccd_magenta_glow') ||
        mn.includes('spire_tip') || mn.includes('connolly_clockglow') ||
        mn.includes('signal_red') || mn.includes('signal_amber') || mn.includes('signal_green') ||
        mn.includes('lighthouse_lanternglow') || mn.includes('northbull_lanternglow') ||
        mn.includes('hero_gravityglass') || mn.includes('hero_smithfieldflame') ||
        mn.includes('bridge_lampglow') || mn.includes('floodlight') ||
        mn.includes('xmas_')
      ) {
        m.emissiveIntensity = p.emissiveBoost; loadedEmissives.push(m);
      } else if (mn.includes('red_carpet')) {
        m.emissiveIntensity = 0.65;
      } else if (mn.includes('skybridge_tealglass') || mn.includes('chq_blueglass') || mn.includes('aviva_polycarb')) {
        m.transparent = true; m.opacity = mn.includes('aviva_polycarb') ? 0.78 : (mn.includes('chq_blueglass') ? 0.72 : 0.62); m.depthWrite = false;
      }
      enhanceCityMaterial(m, atmosphere.sharedUniforms, m.name || '');
    }

    if (streamChip) streamChip.classList.add('hidden');
    streaming = new CityStreamingManager(scene, loader, tiles, setupCityMaterial, null);

    // Phase 1: Load rigged 3D Santa Claus Sleigh + core start tiles in parallel!
    const loadedBytes = new Array(primaryTiles.length).fill(0);
    const totalBytes = primaryTiles.map((t) => t.size_bytes || 22 * 1048576);
    const loadPrimary = (tile, idx) => new Promise((resolve, reject) => {
      loader.load(
        tile.url,
        (gltf) => { streaming.mountTile(gltf, tile, true); resolve(gltf); },
        (xhr) => {
          loadedBytes[idx] = xhr.loaded;
          if (xhr.lengthComputable && xhr.total > 0) totalBytes[idx] = xhr.total;
          const sumL = loadedBytes.reduce((a, b) => a + b, 0);
          const sumT = totalBytes.reduce((a, b) => a + b, 0);
          const pct = Math.min(99, Math.round((sumL / Math.max(1, sumT)) * 100));
          loadBar.style.width = `${pct}%`;
          loadStatus.textContent = `Loading Dublin 3D… ${pct}%`;
        },
        reject
      );
    });
    physics = new DublinPhysicsWorld(walkData);
    occluder = new DublinOcclusionCuller(physics);
    santaGame = new SantaDeliveryGame(scene, walkData.delivery_targets || [], physics);
    santaGame.setVisible(true);
    trexGame = new TrexDiscoveryGame(scene, walkData, physics);
    trexGame.setVisible(false);
    cloudMgr = new DublinCloudManager(scene, walkData.bounds);
    crowd = new DublinCrowdManager(scene, walkData, physics, roadNet, semanticMap, parksData);
    dartRail = new DublinDartRailway(scene, crowd.dartRoutes || [], physics, semanticMap, atmosphere.sharedUniforms, maxAniso);
    bullIsland = new DublinBullIslandHero(scene, waterMgr, atmosphere.sharedUniforms, maxAniso);
    roadDetails = new DublinRoadDetails(scene, walkData, physics, maxAniso, roadNet);
    const santaLoad = santa.loadModel(loader, './assets/models/santa_claus_sleigh_3d.glb', maxAniso);
    const allTrees = [...(walkData.trees || []), ...((parksData && parksData.extra_trees) || [])];
    treeMgr = new BreakableTreeManager(scene, allTrees, walkData.ground_y || 4.68);
    const treesLoad = treeMgr.loadSpecies(loader, maxAniso, atmosphere.sharedUniforms);
    const castLoad = crowd.loadModels(loader, maxAniso);
    const ssotRoadLoad = roadDetails.loadSSOT(loader, maxAniso, (m, nm) => enhanceCityMaterial(m, atmosphere.sharedUniforms, nm));
    grassField = new DublinGrassField(scene, semanticMap, walkData.ground_y || 4.68, isTouchDevice);
    const grassLoad = grassField.init(parksData && parksData.grass_mask_meta);
    parksMgr = new DublinParksManager(scene, parksData, physics, walkData.ground_y || 4.68, walkData.water_y || 2.4);
    const parksLoad = parksMgr.loadAssets(loader, maxAniso, atmosphere.sharedUniforms);
    cityDetails = new DublinCityDetails(scene, walkData, physics, maxAniso, roadNet);
    const onlinePropsLoad = cityDetails.loadOnlineProps(loader, maxAniso);
    await Promise.all([santaLoad, treesLoad, castLoad, ssotRoadLoad, grassLoad, parksLoad, onlinePropsLoad, ...primaryTiles.map((t, i) => loadPrimary(t, i))]);

    // Start Santa over Barrow St / Google HQ while outer districts stream via GTA velocity-predictive engine!
    const startLm = walkData.landmarks.find((l) => l.id === 'barrow_skybridge') || walkData.landmarks[0];
    selectedSpawnLm = startLm;
    if (startPlaceLabel) startPlaceLabel.textContent = getShortMenuName(startLm);
    renderPlacesList();
    positionActorsAtLandmark(startLm);
    santa.root.rotation.y = santaYaw;
    treeMgr.update(0.016, santaPos);

    applyTimePreset(0); // Magical Christmas Eve Night by default!
    applyWeatherPreset(0); // Snow default!
    loadBar.style.width = '100%';
    loadStatus.textContent = 'Ho Ho Ho — Ready!';

    // Deterministic automated QA hook (?qa=1&sky=...&weather=...&loc=...&mode=...&alt=...&yaw=...&pitch=...&dist=...)
    if (qaMode) {
      loadingScreen.classList.add('hidden');
      stopViceSlideTimer();
      if (viceBgDeck) viceBgDeck.classList.add('hidden');
      const sIdx = qaSky ? TIME_PRESETS.findIndex((x) => x.id === qaSky) : 0;
      const wIdx = qaWeather ? WEATHER_PRESETS.findIndex((x) => x.id === qaWeather) : 1;
      applyTimePreset(sIdx >= 0 ? sIdx : 0);
      applyWeatherPreset(wIdx >= 0 ? wIdx : 1);
      startGame(qaPlayer === 'trex' ? 'trex' : 'santa');
      if (qaHideUi) hud.classList.add('hidden');
      if (qaLoc) {
        const lm = walkData.landmarks.find((l) => l.id === qaLoc);
        if (lm) {
          teleportTo(lm);
          if (playMode === 'santa' && qaAlt !== null && Number.isFinite(qaAlt)) santaPos.y = qaAlt;
        }
      }
      if (qaYaw !== null && Number.isFinite(qaYaw)) { camYaw = qaYaw; santaYaw = qaYaw; }
      if (qaPitch !== null && Number.isFinite(qaPitch)) camPitch = qaPitch;
      if (qaDist !== null && Number.isFinite(qaDist)) camDist = qaDist;
      const focusP = qaCamLook ? new THREE.Vector3(qaCamLook[0], qaCamLook[1], qaCamLook[2]) : (playMode === 'santa' ? santaPos : rexPos);
      if (streaming) streaming.prioritizePos(focusP.x, focusP.z);
      if (qaCamPos && qaCamLook) {
        camera.position.set(qaCamPos[0], qaCamPos[1], qaCamPos[2]);
        camera.lookAt(qaCamLook[0], qaCamLook[1], qaCamLook[2]);
        santa.root.visible = false;
        trex.root.visible = false;
        if (santaGame) santaGame.setVisible(false);
        syncShadows(qaCamLook[0], qaCamLook[2], true);
      } else {
        syncShadows(focusP.x, focusP.z, true);
      }
      window.__DUBLIN_QA__ = {
        getStats: () => ({
          calls: postfx && postfx.lastSceneCalls ? postfx.lastSceneCalls : renderer.info.render.calls,
          tris: postfx && postfx.lastSceneTris ? postfx.lastSceneTris : renderer.info.render.triangles,
          geoms: renderer.info.memory.geometries,
          texs: renderer.info.memory.textures,
          cam: camera.position.toArray(),
          sky: TIME_PRESETS[timeIdx].id,
          weather: WEATHER_PRESETS[weatherIdx].id,
          loadedTiles: streaming ? streaming.loadedCount : 0,
          activeChunks: streaming ? streaming.chunks.length : 0,
          visibleChunks: streaming ? streaming.chunks.filter((c) => c.mesh.visible).length : 0,
          fps: streaming ? Math.round(streaming.rollingFps) : 0,
          dpr: renderer.getPixelRatio(),
          hasDepthFX: !!(postfx && postfx.hasDepth),
          occActive: !!(occluder && occluder.active),
          occCulled: occluder ? occluder.lastCulled : 0,
          occTested: occluder ? occluder.lastTested : 0,
          crashedVehicles: crowd ? crowd.crashedCount : 0,
          wetness: atmosphere.sharedUniforms.uWetness.value,
          santaMaxSpd: Math.round(_lastSantaMaxSpd),
          grassNear: grassField && grassField.nearMesh ? grassField.nearMesh.visible : false,
          grassMid: grassField && grassField.midMesh ? grassField.midMesh.visible : false,
          grassFoliage: grassField && grassField.foliageMesh ? grassField.foliageMesh.visible : false,
          trexRelics: trexGame ? `${trexGame.claimedCount}/${trexGame.relics.length}` : '0/0',
          trexChaos: trexGame ? trexGame.chaosScore : 0,
          trexRank: trexGame ? trexGame.getRank().title : '',
          deerCount: parksMgr && parksMgr.deer ? parksMgr.deer.length : 0,
        }),
        setPreset: (skyId, weatherId) => {
          const si = TIME_PRESETS.findIndex((x) => x.id === skyId);
          const wi = WEATHER_PRESETS.findIndex((x) => x.id === weatherId);
          if (si >= 0) applyTimePreset(si);
          if (wi >= 0) applyWeatherPreset(wi);
        },
        setCam: (pos, look) => {
          camera.position.set(pos[0], pos[1], pos[2]);
          camera.lookAt(look[0], look[1], look[2]);
        },
        showSanta: (x, y, z, yaw = 0, spd = 34) => {
          santa.root.visible = true;
          santaPos.set(x, y, z);
          santaYaw = yaw;
          santa.root.position.copy(santaPos);
          santa.root.rotation.y = santaYaw;
          santa.resetVapor();
          for (let k = 0; k < 20; k++) santa.update(0.05, spd, 0.08, 0.0, y);
        },
      };
      renderer.shadowMap.needsUpdate = true;
      if (qaMode) {
        setInterval(() => {
          if (window.__DUBLIN_QA__) {
            document.body.dataset.qaStats = JSON.stringify(window.__DUBLIN_QA__.getStats());
          }
        }, 650);
      }
      return;
    }

    setTimeout(() => {
      if (previewMode === 'loading') {
        loadStatus.textContent = 'Loading Dublin 3D… 72%';
        loadBar.style.width = '72%';
        return;
      }
      loadingScreen.classList.add('hidden');
      if (previewMode === 'hud') {
        stopViceSlideTimer();
        if (viceBgDeck) viceBgDeck.classList.add('hidden');
        startGame('santa');
      } else {
        // Show live orbiting 3D Dublin behind the Main Menu (slides strictly for loading!)
        stopViceSlideTimer();
        if (viceLoadPips) viceLoadPips.classList.remove('on-title');
        if (viceBgDeck) viceBgDeck.classList.add('hidden');
        titleScreen.classList.remove('hidden');
        state = 'title';
        setPlayerSelection(selectedPlayer);
      }
    }, 260);
  } catch (err) {
    console.error(err);
    loadStatus.textContent = `Load error: ${err.message}`;
  }
}

// ---------------------------------------------------------------------------
// Main Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();

// v35 Zero-Redundant-Render Texel-Snapped Shadow Mapping!
// Computes snapped light-space lattice first; if target hasn't shifted AND !forceNow, skips the full 2048x2048 shadow pass!
let _lastShadowU = 1e9, _lastShadowV = 1e9, _lastShadowTimeIdx = -1;
function syncShadows(tx, tz, forceNow = false) {
  const p = TIME_PRESETS[timeIdx];
  _shDir.set(p.sunPos[0] * 0.85, p.sunPos[1], p.sunPos[2] * 0.85);
  const sunDist = _shDir.length();
  const invD = 1.0 / Math.max(sunDist, 0.001);
  _shDir.multiplyScalar(invD);

  _shRight.crossVectors(_shWorldUp, _shDir);
  if (_shRight.lengthSq() < 1e-5) _shRight.set(1, 0, 0);
  else _shRight.normalize();
  _shUp.crossVectors(_shDir, _shRight).normalize();

  const mapSz = sunLight.shadow.mapSize.x || 2048;
  const texelWorld = ((shadowHalf * 2.0) / mapSz) * 4.0;
  _shTarget.set(tx, 10.0, tz);
  const u = Math.round(_shTarget.dot(_shRight) / texelWorld) * texelWorld;
  const v = Math.round(_shTarget.dot(_shUp) / texelWorld) * texelWorld;
  const w = _shTarget.dot(_shDir);

  if (!forceNow && !_shadowDirty && timeIdx === _lastShadowTimeIdx && Math.abs(u - _lastShadowU) < 0.01 && Math.abs(v - _lastShadowV) < 0.01) {
    return;
  }
  _shadowDirty = false;
  _lastShadowU = u; _lastShadowV = v; _lastShadowTimeIdx = timeIdx;

  sunLight.target.position.set(
    _shRight.x * u + _shUp.x * v + _shDir.x * w,
    _shRight.y * u + _shUp.y * v + _shDir.y * w,
    _shRight.z * u + _shUp.z * v + _shDir.z * w
  );
  sunLight.position.copy(sunLight.target.position).addScaledVector(_shDir, sunDist);
  sunLight.target.updateMatrixWorld();
  sunLight.updateMatrixWorld();
  renderer.shadowMap.needsUpdate = true;
}

function syncCrowdEnvFx() {
  _crowdEnvFx.wetness = atmosphere.sharedUniforms.uWetness.value;
  _crowdEnvFx.sprayTint.copy(atmosphere.sharedUniforms.uFogColor.value).lerp(_sprayPale, 0.55);
}

function updateLocalCityLightSmooth(dt, tx, ty, tz) {
  _localLightGoal.set(tx, ty, tz);
  if (localCityLight.position.distanceToSquared(_localLightGoal) > 2500.0) {
    localCityLight.position.copy(_localLightGoal);
  } else {
    localCityLight.position.lerp(_localLightGoal, Math.min(1.0, dt * 3.8));
  }
}

function updateSanta(dt) {
  dropCooldown = Math.max(0, dropCooldown - dt);

  const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
  const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
  let inF = 0, inR = 0;
  if (keys.KeyW || keys.ArrowUp) inF += 1;
  if (keys.KeyS || keys.ArrowDown) inF -= 1;
  if (keys.KeyD || keys.ArrowRight) inR += 1;
  if (keys.KeyA || keys.ArrowLeft) inR -= 1;
  if (joyActive) { inF -= joyVec.y; inR += joyVec.x; }

  const mLen = Math.hypot(inF, inR);
  if (mLen > 1) { inF /= mLen; inR /= mLen; }
  const turbo = keys.ShiftLeft || keys.ShiftRight;

  // v29: Altitude-scaled Santa sleigh speed — the higher Santa climbs into the jetstream, the faster the sleigh flies!
  const altAboveGround = Math.max(0, santaPos.y - (walkData.ground_y || 4.68));
  const altNorm = THREE.MathUtils.clamp((altAboveGround - 14.0) / 185.0, 0.0, 1.0);
  const cruiseSpd = 28.0 + altNorm * 58.0; // 28 m/s street-skimming -> 86 m/s high-altitude jetstream!
  const turboSpd  = 48.0 + altNorm * 78.0; // 48 m/s low turbo -> 126 m/s supersonic high altitude!
  const maxSpd = turbo ? turboSpd : cruiseSpd;
  _lastSantaMaxSpd = maxSpd;

  let tVx = (fwdX * inF + rightX * inR) * maxSpd;
  let tVz = (fwdZ * inF + rightZ * inR) * maxSpd;
  let tVy = 0;
  const climbSpd = (turbo ? 28.0 : 17.0) + altNorm * 12.0;
  if (keys.Space || keys.KeyQ || touchUp) tVy = climbSpd;
  if (keys.KeyC || keys.ControlLeft || keys.ControlRight || touchDown) tVy = -climbSpd;

  // Smooth magical sleigh momentum
  santaVel.x += (tVx - santaVel.x) * Math.min(1, dt * 4.2);
  santaVel.z += (tVz - santaVel.z) * Math.min(1, dt * 4.2);
  santaVel.y += (tVy - santaVel.y) * Math.min(1, dt * 4.8);

  const b = walkData.bounds;
  santaPos.x = THREE.MathUtils.clamp(santaPos.x + santaVel.x * dt, b.x_min - 50, b.x_max + 50);
  santaPos.z = THREE.MathUtils.clamp(santaPos.z + santaVel.z * dt, b.z_min - 50, b.z_max + 50);
  const minSurfaceY = physics
    ? Math.max(physics.waterY + 1.45, physics.getLandingSurfaceY(santaPos.x, santaPos.z, 2.2, santaPos.y) + 1.45)
    : 6.2;
  santaPos.y = THREE.MathUtils.clamp(santaPos.y + santaVel.y * dt, minSurfaceY, 325.0);
  if (santaPos.y <= minSurfaceY + 0.05 && santaVel.y < 0) santaVel.y = 0;

  if (physics && physics.resolveBuildingCollision(santaPos, 2.5, santaPos.y - 1.2, santaPos.y + 3.0)) {
    santaVel.x *= 0.55;
    santaVel.z *= 0.55;
  }

  // Smash through street & park trees + inanimate street & park props when skimming low (NEVER people!)
  if (treeMgr) {
    treeMgr.checkBreak(santaPos, santaVel, 2.8, santaPos.y - 1.4, santaPos.y + 2.6, () => {
      audio.playTreeCrack();
      shakeAmount = Math.max(shakeAmount, 0.25);
    });
  }
  if (cityDetails) {
    cityDetails.checkPropSmash(santaPos, santaVel, 3.1, santaPos.y - 1.4, santaPos.y + 2.6, (isMetal) => {
      audio.playPropSmash(isMetal);
      shakeAmount = Math.max(shakeAmount, 0.18);
    });
  }
  if (parksMgr) {
    parksMgr.checkParkPropSmash(santaPos, santaVel, 3.1, santaPos.y - 1.4, santaPos.y + 2.6, (isMetal) => {
      audio.playPropSmash(isMetal);
      shakeAmount = Math.max(shakeAmount, 0.16);
    });
  }

  const hSpd = Math.hypot(santaVel.x, santaVel.z);
  // Subtle dynamic FOV boost at high altitude / high flight speed!
  const targetFov = 58.0 + THREE.MathUtils.clamp((hSpd - 22.0) / 95.0, 0.0, 1.0) * 9.0;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 4.5);
    camera.updateProjectionMatrix();
  }

  const santaWater = physics && physics.getWaterInfo ? physics.getWaterInfo(santaPos.x, santaPos.z) : { inWater: false };
  const isSkimmingWater = santaWater.inWater && (santaPos.y - santaWater.waterY) < 5.5 && hSpd > 5.0;
  if (isSkimmingWater && waterMgr) {
    waterMgr.spawnSkimSpray(santaPos.x, santaWater.waterY, santaPos.z, santaVel.x, santaVel.z);
    audio.playWaterSkimWhoosh(Math.min(1.25, hSpd / 28.0));
  }
  if (physics && physics.getNearestWaterInfo) {
    audio.updateWaterAmbience(physics.getNearestWaterInfo(santaPos.x, santaPos.z, 135), santaPos.y - (walkData.water_y || 2.4));
  }
  let bank = 0;
  if (hSpd > 2.0) {
    const ty = Math.atan2(-santaVel.x, -santaVel.z);
    let diff = ty - santaYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    santaYaw += diff * Math.min(1, dt * 5.2);
    bank = THREE.MathUtils.clamp(diff * 0.75, -0.42, 0.42);
  }
  const pitchTilt = THREE.MathUtils.clamp(santaVel.y * 0.014, -0.25, 0.25);

  santa.root.position.copy(santaPos);
  santa.root.rotation.y = santaYaw;
  santa.update(dt, hSpd, bank, pitchTilt, santaPos.y);

  if (santaGame) {
    santaGame.updateSnow(dt, santaPos);
    santaGame.update(
      dt, santaPos, santaVel, physics,
      (target, _pts, combo, done, total) => {
        audio.playDeliveryChime(combo);
        scorePill.textContent = `🎁 ${done} / ${total}`;
        showToast(`🎁 ${done} / ${total} DELIVERED!`, target.label);
        if (crowd) crowd.cheerNear(_cheerPos.set(target.pos[0], target.pos[1], target.pos[2]), 85.0);
      },
      () => {
        audio.playVictoryFanfare();
        if (victoryKicker) victoryKicker.textContent = 'NOLLAIG SHONA • MISSION PASSED';
        if (victoryTitle) victoryTitle.textContent = `ALL ${santaGame.targets.length} PRESENTS DELIVERED!`;
        victoryScore.textContent = `All ${santaGame.targets.length} / ${santaGame.targets.length} presents delivered — Nollaig Shona, Dublin!`;
        if (btnReplaySanta) btnReplaySanta.textContent = '🎅 DELIVER AGAIN';
        victoryModal.classList.remove('hidden');
      },
      waterMgr,
      () => audio.playPresentSplash()
    );
  }

  // Smooth third-person sleigh camera with building & ground anti-clipping!
  shakeAmount = Math.max(0, shakeAmount - dt * 2.4);
  _lookTarget.set(santaPos.x, santaPos.y + 2.6, santaPos.z);
  _desiredCam.set(
    _lookTarget.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    Math.max((walkData.ground_y || 4.68) + 1.2, _lookTarget.y + Math.sin(camPitch) * camDist),
    _lookTarget.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  let camT = 1.0;
  if (physics) {
    camT = physics.resolveCameraPosition(_lookTarget, _desiredCam, _safeCam);
  } else {
    _safeCam.copy(_desiredCam);
  }
  _safeCam.x += (Math.random() - 0.5) * shakeAmount * 0.9;
  _safeCam.y += (Math.random() - 0.5) * shakeAmount * 0.9;
  const camLerp = camT < 0.99 ? Math.min(1, dt * 22.0) : Math.min(1, dt * 9.0);
  if (qaMode && qaCamPos && qaCamLook) {
    camera.position.set(qaCamPos[0], qaCamPos[1], qaCamPos[2]);
    camera.lookAt(qaCamLook[0], qaCamLook[1], qaCamLook[2]);
  } else {
    camera.position.lerp(_safeCam, camLerp);
    camera.lookAt(_lookTarget);
  }

  // Build Hi-Z occlusion & frustum AFTER camera settles, BEFORE culling city & roads!
  if (occluder) occluder.beginFrame(camera);
  syncCrowdEnvFx();
  camera.getWorldDirection(_camFwd);
  if (crowd) {
    crowd.update(dt, santaPos, false, true, _camFwd, false, santaVel, _crowdEnvFx, _crowdCallbacks);
  }
  if (cityDetails) cityDetails.update(dt, santaPos, camera.position.y, false, _camFwd);
  if (streaming) streaming.update(dt, santaPos, santaVel, maxSpd, camera.position.y, renderer, false, occluder);
  updateLocalCityLightSmooth(dt, santaPos.x, Math.max(14.0, santaPos.y + 5.0), santaPos.z);
  drawMinimap();
}

function updateTrex(dt) {
  if (keys.KeyQ) camYaw += 1.9 * dt;
  if (keys.KeyE) camYaw -= 1.9 * dt;
  if (Math.abs(camera.fov - 58.0) > 0.05) {
    camera.fov += (58.0 - camera.fov) * Math.min(1, dt * 5.0);
    camera.updateProjectionMatrix();
  }

  const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
  const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
  let inF = 0, inR = 0;
  if (keys.KeyW || keys.ArrowUp) inF += 1;
  if (keys.KeyS || keys.ArrowDown) inF -= 1;
  if (keys.KeyD || keys.ArrowRight) inR += 1;
  if (keys.KeyA || keys.ArrowLeft) inR -= 1;
  if (joyActive) { inF -= joyVec.y; inR += joyVec.x; }

  const mLen = Math.hypot(inF, inR);
  if (mLen > 1) { inF /= mLen; inR /= mLen; }
  const sprinting = keys.ShiftLeft || keys.ShiftRight;
  const rexWater = physics && physics.getWaterInfo ? physics.getWaterInfo(rexPos.x, rexPos.z) : { inWater: false };
  const inWat = rexWater.inWater;
  const speedMul = trexGame ? trexGame.getSpeedMultiplier() : 1.0;
  const maxSpd = (sprinting ? 23.0 : 12.5) * speedMul * (inWat ? 0.78 : 1.0);
  rexSpeed = mLen * maxSpd;
  if (physics && physics.getNearestWaterInfo) {
    audio.updateWaterAmbience(physics.getNearestWaterInfo(rexPos.x, rexPos.z, 135), rexPos.y - (walkData.water_y || 2.4));
  }

  const b = walkData.bounds;
  let vx = 0, vz = 0;
  if (mLen > 0.05) {
    const mx = fwdX * inF + rightX * inR, mz = fwdZ * inF + rightZ * inR;
    vx = mx * maxSpd; vz = mz * maxSpd;
    rexPos.x = THREE.MathUtils.clamp(rexPos.x + vx * dt, b.x_min + 6, b.x_max - 6);
    rexPos.z = THREE.MathUtils.clamp(rexPos.z + vz * dt, b.z_min + 6, b.z_max - 6);
    if (physics) physics.resolveBuildingCollision(rexPos, 2.4, rexPos.y, rexPos.y + 14.5);
    let diff = Math.atan2(-mx, -mz) - rexYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    rexYaw += diff * Math.min(1, dt * 8.5);
  }
  _tmpVel.set(vx, 0, vz);

  // Smash through trees + ALL inanimate street & park elements (lamps, signs, bollards, bins, benches, shelters, bikes, railings — NEVER people!)
  if (treeMgr) {
    treeMgr.checkBreak(rexPos, _tmpVel, 3.2, rexPos.y, rexPos.y + 14.5, () => {
      audio.playTreeCrack();
      shakeAmount = Math.max(shakeAmount, 0.35);
      if (trexGame) trexGame.recordSmash('tree');
    });
  }
  if (cityDetails) {
    cityDetails.checkPropSmash(rexPos, _tmpVel, 3.6, rexPos.y, rexPos.y + 14.5, (isMetal) => {
      audio.playPropSmash(isMetal);
      shakeAmount = Math.max(shakeAmount, 0.28);
      if (trexGame) trexGame.recordSmash('prop');
    });
  }
  if (parksMgr) {
    parksMgr.checkParkPropSmash(rexPos, _tmpVel, 3.6, rexPos.y, rexPos.y + 14.5, (isMetal) => {
      audio.playPropSmash(isMetal);
      shakeAmount = Math.max(shakeAmount, 0.24);
      if (trexGame) trexGame.recordSmash('prop');
    });
  }

  const targetGY = physics
    ? (inWat ? rexWater.waterY - 0.35 : physics.getLandingSurfaceY(rexPos.x, rexPos.z, 1.4, rexPos.y))
    : (walkData.ground_y + 0.14);
  if (grounded && targetGY < rexPos.y) {
    if (rexPos.y - targetGY < 0.85) rexPos.y = targetGY;
    else grounded = false;
  }
  rexVelY -= 28.0 * dt; rexPos.y += rexVelY * dt;
  if (rexPos.y <= targetGY) {
    if (!grounded && rexVelY < -6.5) {
      trex.triggerSlam(); shakeAmount = Math.max(shakeAmount, 0.95);
      if (inWat) {
        audio.playSplash(1.65);
        if (waterMgr) waterMgr.spawnSplash(rexPos.x, rexWater.waterY, rexPos.z, 2.4, true);
        spawnRing(rexPos.x, rexWater.waterY + 0.1, rexPos.z, 0x8ae0ff, 28.0, 0.85);
      } else {
        audio.playSlam(); spawnRing(rexPos.x, targetGY, rexPos.z, 0xe8d9be, 26.0, 0.72);
      }
      if (trexGame) trexGame.checkActionClaim(rexPos, 32.0, _trexCallbacks);
      if (crowd) crowd.scareRadius(rexPos, 56.0);
    }
    rexPos.y = targetGY; rexVelY = 0; grounded = true;
  }

  const stepped = trex.update(dt, rexSpeed, sprinting, grounded);
  if (stepped) {
    shakeAmount = Math.max(shakeAmount, sprinting ? 0.42 : 0.22);
    if (inWat) {
      audio.playWaterWadeStep(sprinting);
      if (waterMgr) waterMgr.spawnSplash(rexPos.x, rexWater.waterY, rexPos.z, sprinting ? 1.35 : 0.85, false);
    } else {
      audio.playStep(sprinting ? 0.95 : 0.65);
    }
  }
  trex.root.position.copy(rexPos); trex.root.rotation.y = rexYaw;

  // Anti-clipping spring-arm camera for Giant T-Rex!
  _lookTarget.set(rexPos.x, rexPos.y + 10.5, rexPos.z);
  _desiredCam.set(
    _lookTarget.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    Math.max(targetGY + 2.2, _lookTarget.y + Math.sin(camPitch) * camDist),
    _lookTarget.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  let camT = 1.0;
  if (physics) camT = physics.resolveCameraPosition(_lookTarget, _desiredCam, _safeCam);
  else _safeCam.copy(_desiredCam);
  shakeAmount = Math.max(0, shakeAmount - dt * 2.4);
  _safeCam.x += (Math.random() - 0.5) * shakeAmount * 1.4;
  _safeCam.y += (Math.random() - 0.5) * shakeAmount * 1.4;
  const camLerp = camT < 0.99 ? Math.min(1, dt * 22.0) : Math.min(1, dt * 11.0);
  camera.position.lerp(_safeCam, camLerp);
  camera.lookAt(_lookTarget);

  if (occluder) occluder.beginFrame(camera);
  syncCrowdEnvFx();
  camera.getWorldDirection(_camFwd);
  if (crowd) {
    crowd.update(dt, rexPos, trex.roarTimer > 0, false, _camFwd, false, _tmpVel, _crowdEnvFx, _crowdCallbacks);
  }
  if (cityDetails) cityDetails.update(dt, rexPos, camera.position.y, false, _camFwd);

  if (santaGame) santaGame.updateSnow(dt, rexPos);
  if (trexGame) {
    trexGame.update(dt, rexPos, _trexCallbacks);
    syncTrexHudUI(false);
  }
  if (streaming) streaming.update(dt, rexPos, _tmpVel, maxSpd, camera.position.y, renderer, false, occluder);
  updateLocalCityLightSmooth(dt, rexPos.x, rexPos.y + 14.0, rexPos.z);
  updateShockwaves(dt);
  drawMinimap();

  const nowLm = performance.now();
  if (nowLm - lastLmScan > 250) {
    lastLmScan = nowLm;
    for (const lm of walkData.landmarks) {
      const d = Math.hypot(rexPos.x - lm.pos[0], rexPos.z - lm.pos[2]);
      if (d <= lm.radius) markVisited(lm);
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;
  waterNormalTex.offset.x = (waterNormalTex.offset.x + dt * 0.032) % 1;
  waterNormalTex.offset.y = (waterNormalTex.offset.y + dt * 0.018) % 1;
  lighthouseBeamGroup.rotation.y = elapsed * 0.95;
  lhBeamMat.opacity = TIME_PRESETS[timeIdx].id === 'night' ? 0.24 : (TIME_PRESETS[timeIdx].id === 'golden' ? 0.14 : 0.04);
  if (state === 'title' && walkData) {
    const isTrexTitle = selectedPlayer === 'trex';
    const focusP = isTrexTitle ? rexPos : santaPos;
    titleAngle += dt * 0.20;
    if (isTrexTitle) {
      trex.root.visible = true;
      santa.root.visible = false;
      trex.update(dt, 0, false, true);
      _titleFocus.set(focusP.x, focusP.y + 7.5, focusP.z);
      _desiredCam.set(
        _titleFocus.x + Math.cos(titleAngle) * 34,
        _titleFocus.y + 14.0,
        _titleFocus.z + Math.sin(titleAngle) * 34
      );
    } else {
      santa.root.visible = true;
      trex.root.visible = false;
      santa.update(dt, 24, 0.12, 0, focusP.y);
      _titleFocus.set(focusP.x, focusP.y + 2.2, focusP.z);
      _desiredCam.set(
        _titleFocus.x + Math.cos(titleAngle) * 28,
        _titleFocus.y + 9.5,
        _titleFocus.z + Math.sin(titleAngle) * 28
      );
    }
    if (physics) {
      physics.resolveCameraPosition(_titleFocus, _desiredCam, _safeCam);
      camera.position.copy(_safeCam);
    } else {
      camera.position.copy(_desiredCam);
    }
    camera.lookAt(_titleFocus);
    camera.getWorldDirection(_camFwd);
    if (occluder) occluder.beginFrame(camera);
    syncCrowdEnvFx();
    if (santaGame) {
      santaGame.updateSnow(dt, focusP);
      if ((shadowTick & 15) === 0) santaGame.cullForTitle(focusP);
    }
    if (crowd) crowd.update(dt, focusP, false, !isTrexTitle, _camFwd, true, _zeroVel, _crowdEnvFx, null);
    if (cityDetails) cityDetails.update(dt, focusP, camera.position.y, true, _camFwd);
    if (treeMgr) treeMgr.update(dt, focusP, camera.position.y, true, _camFwd);
    if (grassField) grassField.update(elapsed, focusP, camera.position, _camFwd);
    if (parksMgr) parksMgr.update(dt, elapsed, focusP, camera.position.y, _camFwd);
    if (roadDetails) roadDetails.update(focusP, camera.position.y, true, occluder);
    if (dartRail) dartRail.update(focusP);
    if (bullIsland) bullIsland.update(dt, elapsed, focusP);
    if (waterMgr) waterMgr.update(dt, elapsed, focusP, crowd);
    if (cloudMgr) {
      const cRes = cloudMgr.update(dt, camera.position, focusP);
      _cloudImm = cRes.immersion;
      _cloudMistCol.copy(cRes.mistColor);
      scene.fog.density = baseFogDensity + _cloudImm * 0.0046;
      scene.fog.color.copy(_baseFogColor).lerp(_cloudMistCol, _cloudImm * 0.75);
      if (cloudVeil) cloudVeil.style.opacity = '0';
    }
    if (streaming) streaming.update(dt, focusP, _zeroVel, 0.0, camera.position.y, renderer, true, occluder);
    updateLocalCityLightSmooth(dt, _titleFocus.x, _titleFocus.y + 11.0, _titleFocus.z);
    atmosphere.update(elapsed, camera.position);
    // Smart shadow refresh: only re-render 2048x2048 shadow map when focus/preset actually shifted!
    if ((shadowTick++ & 15) === 0 || _shadowDirty) syncShadows(focusP.x, focusP.z, false);
    _postFxOpts.speedNorm = 0.0;
    _postFxOpts.isTitleMenu = true;
    postfx.render(atmosphere.sharedUniforms, atmosphere.bloomStrength, atmosphere.baseExposure, _cloudImm, _cloudMistCol, 0, _postFxOpts);
    return;
  } else if (state === 'playing' && walkData) {
    const focusP = qaMode && qaCamLook ? new THREE.Vector3(qaCamLook[0], qaCamLook[1], qaCamLook[2]) : (playMode === 'santa' ? santaPos : rexPos);
    if (qaMode && qaCamPos && qaCamLook) {
      camera.position.set(qaCamPos[0], qaCamPos[1], qaCamPos[2]);
      camera.lookAt(qaCamLook[0], qaCamLook[1], qaCamLook[2]);
      if (occluder) occluder.beginFrame(camera);
      syncCrowdEnvFx();
      camera.getWorldDirection(_camFwd);
      if (crowd) {
        crowd.update(dt, focusP, false, playMode === 'santa', _camFwd, false, _zeroVel, _crowdEnvFx, _crowdCallbacks);
      }
      if (cityDetails) cityDetails.update(dt, focusP, camera.position.y, false, _camFwd);
      if (santaGame && WEATHER_PRESETS[weatherIdx].snow) santaGame.updateSnow(dt, focusP);
      if (streaming) streaming.update(dt, focusP, _zeroVel, 28, camera.position.y, renderer, false, occluder);
    } else if (playMode === 'santa') {
      updateSanta(dt);
    } else {
      updateTrex(dt);
    }
    if (treeMgr) treeMgr.update(dt, focusP, camera.position.y, false, _camFwd);
    if (grassField) grassField.update(elapsed, focusP, camera.position, _camFwd);
    if (parksMgr) parksMgr.update(dt, elapsed, focusP, camera.position.y, _camFwd);
    if (roadDetails) roadDetails.update(focusP, camera.position.y, false, occluder);
    if (dartRail) dartRail.update(focusP);
    if (bullIsland) bullIsland.update(dt, elapsed, focusP);
    if (waterMgr) waterMgr.update(dt, elapsed, focusP, crowd);
    if (cloudMgr) {
      const cRes = cloudMgr.update(dt, camera.position, focusP);
      _cloudImm = cRes.immersion;
      _cloudMistCol.copy(cRes.mistColor);
      scene.fog.density = baseFogDensity + _cloudImm * 0.0046;
      scene.fog.color.copy(_baseFogColor).lerp(_cloudMistCol, _cloudImm * 0.75);
      if (cloudVeil) cloudVeil.style.opacity = '0';
    }
    atmosphere.update(elapsed, camera.position);
    const isMoving = playMode === 'santa'
      ? (Math.hypot(santaVel.x, santaVel.y, santaVel.z) > 1.2)
      : (rexSpeed > 0.8 || !grounded);
    // Smart altitude-gated texel-snapped shadow update: skips forced full shadow passes when soaring high in clouds!
    const shadowStep = isMoving ? 4 : 20;
    const forceSh = isMoving && focusP.y < 58.0 && (shadowTick % 8 === 0);
    if ((shadowTick++ % shadowStep) === 0 || _shadowDirty) syncShadows(focusP.x, focusP.z, forceSh);
    _postFxOpts.speedNorm = playMode === 'santa'
      ? Math.min(1.0, santaVel.length() / 75.0)
      : Math.min(1.0, rexSpeed / 23.0);
    _postFxOpts.isTitleMenu = false;
    postfx.render(atmosphere.sharedUniforms, atmosphere.bloomStrength, atmosphere.baseExposure, _cloudImm, _cloudMistCol, 0, _postFxOpts);
    return;
  }
  atmosphere.update(elapsed, camera.position);
  renderer.render(scene, camera);
}

init();
animate();
