import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DinoAudio } from './audio.js?v=19';
import { GoogleTRex } from './trex.js?v=19';
import { SantaSleigh } from './santa.js?v=19';
import { SantaDeliveryGame } from './santa_game.js?v=19';
import { DublinCrowdManager } from './npcs.js?v=19';
import { CityStreamingManager } from './streaming.js?v=19';
import { DublinPhysicsWorld } from './physics.js?v=19';
import { BreakableTreeManager } from './trees.js?v=19';
import { DublinCityDetails } from './details.js?v=19';
import { DublinRoadDetails } from './roads.js?v=19';
import { DublinWaterManager } from './water.js?v=19';

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------
const canvas = document.getElementById('game-canvas');
const loadingScreen = document.getElementById('loading-screen');
const loadBar = document.getElementById('load-bar');
const loadStatus = document.getElementById('load-status');
const titleScreen = document.getElementById('title-screen');
const btnPlaySanta = document.getElementById('btn-play-santa');
const btnPlayTrex = document.getElementById('btn-play-trex');
const btnStartZone = document.getElementById('btn-start-zone');
const startZoneLabel = document.getElementById('start-zone-label');
const btnStartTime = document.getElementById('btn-start-time');
const startTimeLabel = document.getElementById('start-time-label');
const btnPreviewLoading = document.getElementById('btn-preview-loading');
const btnTitleEnter = document.getElementById('btn-title-enter');
const btnTitleSynth = document.getElementById('btn-title-synth');
const btnLoadSynth = document.getElementById('btn-load-synth');
const btnLoadPrev = document.getElementById('btn-load-prev');
const btnLoadBack = document.getElementById('btn-load-back');
const viceLoadSlides = document.getElementById('vice-load-slides');
const viceLoadPips = document.getElementById('vice-load-pips');
const loadSceneTag = document.getElementById('load-scene-tag');
const titleHeroWrap = document.getElementById('title-hero-wrap');
const titleHeroImg = document.getElementById('title-hero-img');
const btnHudSynth = document.getElementById('btn-hud-synth');
const btnBackTitle = document.getElementById('btn-back-title');
const hud = document.getElementById('hud');
const zoneLabel = document.getElementById('zone-label');
const statusChip = document.getElementById('status-chip');
const streamChip = document.getElementById('stream-chip');
const scorePill = document.getElementById('score-pill');
const btnAction = document.getElementById('btn-action');
const btnSwitchMode = document.getElementById('btn-switch-mode');
const btnSkin = document.getElementById('btn-skin');
const btnTour = document.getElementById('btn-tour');
const btnPhoto = document.getElementById('btn-photo');
const btnExitPhoto = document.getElementById('btn-exit-photo');
const btnTime = document.getElementById('btn-time');
const targetCompass = document.getElementById('target-compass');
const compassArrow = document.getElementById('compass-arrow');
const compassText = document.getElementById('compass-text');
const btnPlaces = document.getElementById('btn-places');
const btnMute = document.getElementById('btn-mute');
const desktopHints = document.getElementById('desktop-hints');
const toastBanner = document.getElementById('toast-banner');
const toastTitle = document.getElementById('toast-title');
const toastSub = document.getElementById('toast-sub');
const minimapWrap = document.getElementById('minimap-wrap');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const minimapTag = document.getElementById('minimap-tag');
const placesDrawer = document.getElementById('places-drawer');
const placesList = document.getElementById('places-list');
const btnClosePlaces = document.getElementById('btn-close-places');
const victoryModal = document.getElementById('victory-modal');
const victoryScore = document.getElementById('victory-score');
const btnReplaySanta = document.getElementById('btn-replay-santa');
const btnVictoryTrex = document.getElementById('btn-victory-trex');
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
    sky: 0x0d1b33, fog: 0x132440, fogDensity: 0.00062,
    sunColor: 0x99bef0, sunIntensity: 1.05, sunPos: [-120, 175, 110],
    hemiSky: 0x4b6e9e, hemiGround: 0x282423, hemiIntensity: 0.92,
    exposure: 1.24, emissiveBoost: 4.2, stalkBoost: 2.6, windowGlow: 2.3, nightSkyOpacity: 1.0, waterColor: 0x071321,
  },
  {
    id: 'morning', label: '☀ MORNING',
    sky: 0x7ab2e8, fog: 0xaacae8, fogDensity: 0.00052,
    sunColor: 0xfff3de, sunIntensity: 2.9, sunPos: [190, 175, -130],
    hemiSky: 0xa2d0ff, hemiGround: 0x5c574d, hemiIntensity: 1.08,
    exposure: 1.08, emissiveBoost: 0.8, stalkBoost: 1.6, windowGlow: 0.05, nightSkyOpacity: 0.0, waterColor: 0x0c3040,
  },
  {
    id: 'golden', label: '🌇 GOLDEN',
    sky: 0xe39b66, fog: 0xdca178, fogDensity: 0.00068,
    sunColor: 0xffb36c, sunIntensity: 3.15, sunPos: [-240, 82, 130],
    hemiSky: 0xffc69c, hemiGround: 0x45352d, hemiIntensity: 0.90,
    exposure: 1.05, emissiveBoost: 1.6, stalkBoost: 2.0, windowGlow: 0.85, nightSkyOpacity: 0.25, waterColor: 0x162e36,
  },
  {
    id: 'overcast', label: '☁ OVERCAST',
    sky: 0xb0bcc6, fog: 0xb7c2cb, fogDensity: 0.00088,
    sunColor: 0xe6edf5, sunIntensity: 1.2, sunPos: [110, 210, 90],
    hemiSky: 0xd6dfe8, hemiGround: 0x626669, hemiIntensity: 1.6,
    exposure: 1.02, emissiveBoost: 1.2, stalkBoost: 1.8, windowGlow: 0.22, nightSkyOpacity: 0.0, waterColor: 0x1e2f36,
  },
  {
    id: 'vice', label: '🌆 VICE DUSK',
    sky: 0x3b1852, fog: 0xb85b86, fogDensity: 0.00066,
    sunColor: 0xff8f6b, sunIntensity: 2.85, sunPos: [-240, 72, 130],
    hemiSky: 0xf49bc4, hemiGround: 0x2d1a3d, hemiIntensity: 1.08,
    exposure: 1.18, emissiveBoost: 3.4, stalkBoost: 2.5, windowGlow: 1.95, nightSkyOpacity: 0.45, waterColor: 0x1e1330,
  },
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
  { id: 'temple_bar_pub', label: "Temple Bar & Ha'penny" },
  { id: 'spire_gpo', label: "O'Connell St & Spire" },
  { id: 'croke_park_stadium', label: 'Croke Park Stadium' },
  { id: 'grafton_street', label: "Grafton St & Green" },
  { id: 'aviva_stadium', label: 'Aviva Stadium (D4)' },
  { id: 'poolbeg_lighthouse', label: 'Poolbeg Lighthouse' },
  { id: 'clontarf_castle', label: 'Clontarf Castle' },
];

let startZoneIdx = 0;
let shuffledScenes = [];
let viceSlideIdx = 0;
let viceSlideTimer = null;
let loadingShowcaseMode = false;
const previewHash = window.location.hash || '';
const previewMode =
  previewHash.startsWith('#preview-loading') ? 'loading' :
  previewHash.startsWith('#preview-hud') ? 'hud' :
  previewHash.startsWith('#preview-title') ? 'title' : null;
const previewSlideParam = (() => {
  const m = previewHash.match(/slide=(\d+)/);
  return m ? Number(m[1]) : null;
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
  if (btnHudSynth) {
    btnHudSynth.classList.toggle('active', on);
    btnHudSynth.textContent = on ? '♪ ON' : '♪';
  }
}

function toggleViceSynthUI() {
  audio.toggleViceSynth();
  if (btnMute) btnMute.textContent = audio.muted ? '🔇' : '🔊';
  syncSynthButtons();
}

function setTitleHero(who) {
  if (!titleHeroImg || !titleHeroWrap) return;
  if (who === 'trex') {
    if (!titleHeroImg.src.includes('fg_trex.webp')) titleHeroImg.src = './assets/opening/fg_trex.webp';
    titleHeroWrap.classList.add('is-trex');
  } else {
    if (!titleHeroImg.src.includes('fg_santa.webp')) titleHeroImg.src = './assets/opening/fg_santa.webp';
    titleHeroWrap.classList.remove('is-trex');
  }
}

function openLoadingShowcase() {
  loadingShowcaseMode = true;
  buildViceLoadingDeck(false);
  titleScreen.classList.add('hidden');
  loadingScreen.classList.remove('hidden');
  if (btnLoadBack) btnLoadBack.classList.remove('hidden');
  if (loadBar) loadBar.style.width = '100%';
  if (loadStatus) loadStatus.textContent = '2.5D Vice Showcase — All 8 Dublin Map Scenes';
  restartViceSlideTimer();
}

function closeLoadingShowcase() {
  loadingShowcaseMode = false;
  stopViceSlideTimer();
  loadingScreen.classList.add('hidden');
  if (btnLoadBack) btnLoadBack.classList.add('hidden');
  titleScreen.classList.remove('hidden');
}

// Kick off randomized 8-scene 2.5D parallax loading screen IMMEDIATELY on page boot!
buildViceLoadingDeck(previewMode === 'loading');
restartViceSlideTimer();

// ---------------------------------------------------------------------------
// Three.js Setup
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.background = new THREE.Color(TIME_PRESETS[0].sky);
scene.fog = new THREE.FogExp2(TIME_PRESETS[0].fog, TIME_PRESETS[0].fogDensity);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.3, 3500);
const hemiLight = new THREE.HemisphereLight(0x4b6e9e, 0x282423, 0.92);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0x99bef0, 1.05);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 480;
const shadowHalf = 125;
sunLight.shadow.camera.left = -shadowHalf; sunLight.shadow.camera.right = shadowHalf;
sunLight.shadow.camera.top = shadowHalf; sunLight.shadow.camera.bottom = -shadowHalf;
sunLight.shadow.bias = -0.0005; sunLight.shadow.normalBias = 0.05;
scene.add(sunLight); scene.add(sunLight.target);

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color(0x060e1f) },
    horizonColor: { value: new THREE.Color(0x162a48) },
    bottomColor: { value: new THREE.Color(0x0a1322) },
  },
  vertexShader: `varying vec3 vWP; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform vec3 topColor,horizonColor,bottomColor; varying vec3 vWP; void main(){ float h=normalize(vWP).y; vec3 c=h>=0.0?mix(horizonColor,topColor,pow(h,0.55)):mix(horizonColor,bottomColor,pow(-h,0.6)); gl_FragColor=vec4(c,1.0); }`,
});
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(2950, 24, 16), skyMat);
scene.add(skyDome);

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

// Procedural PMREM environment reflections cached per time-of-day preset
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
const envCache = new Map();
function getEnvMapForPreset(p) {
  if (envCache.has(p.id)) return envCache.get(p.id);
  const envScene = new THREE.Scene();
  const eSkyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(p.sky).multiplyScalar(p.id === 'night' ? 0.5 : 0.85) },
      horizonColor: { value: new THREE.Color(p.fog) },
      bottomColor: { value: new THREE.Color(p.hemiGround) },
    },
    vertexShader: `varying vec3 vWP; void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vWP=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform vec3 topColor,horizonColor,bottomColor; varying vec3 vWP; void main(){ float h=normalize(vWP).y; vec3 c=h>=0.0?mix(horizonColor,topColor,pow(h,0.55)):mix(horizonColor,bottomColor,pow(-h,0.55)); gl_FragColor=vec4(c,1.0); }`,
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 16, 12), eSkyMat));
  // Subtle warm amber city-horizon glow band for night/golden window & canal reflections
  if (p.id === 'night' || p.id === 'golden') {
    const bandMat = new THREE.MeshBasicMaterial({
      color: p.id === 'night' ? 0xffb35c : 0xffcc88,
      side: THREE.BackSide,
      transparent: true,
      opacity: p.id === 'night' ? 0.42 : 0.32,
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(88, 88, 18, 24, 1, true), bandMat);
    band.position.y = 4;
    envScene.add(band);
  }
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(8, 12, 10),
    new THREE.MeshBasicMaterial({ color: p.sunColor })
  );
  orb.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]).normalize().multiplyScalar(82);
  envScene.add(orb);
  const rt = pmremGenerator.fromScene(envScene, 0.035);
  envCache.set(p.id, rt.texture);
  return rt.texture;
}

// Dynamic local warm streetlamp bounce light following player near street level
const localCityLight = new THREE.PointLight(0xffb866, 0, 110, 1.4);
scene.add(localCityLight);

// Night sky starfield + luminous crescent/full moon halo attached to skyDome
const skyNightGroup = new THREE.Group();
const starCount = 650;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const u = Math.random();
  const v = Math.random();
  const theta = u * Math.PI * 2;
  const phi = Math.acos(0.12 + v * 0.88); // Upper hemisphere
  const r = 1080;
  starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPos[i * 3 + 1] = r * Math.cos(phi);
  starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xeaf2ff, size: 3.8, sizeAttenuation: true, transparent: true, opacity: 0.92, depthWrite: false,
});
skyNightGroup.add(new THREE.Points(starGeo, starMat));

// Glowing moon disc + subtle soft additive halo
const moonMat = new THREE.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 0.96, depthWrite: false, fog: false });
const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(28, 28), moonMat);
moonDisc.position.set(-420, 560, 480);
moonDisc.lookAt(0, 0, 0);
skyNightGroup.add(moonDisc);

const haloCanvas = document.createElement('canvas');
haloCanvas.width = 128; haloCanvas.height = 128;
const hctx = haloCanvas.getContext('2d');
const hgrad = hctx.createRadialGradient(64, 64, 8, 64, 64, 64);
hgrad.addColorStop(0.0, 'rgba(255, 240, 195, 0.55)');
hgrad.addColorStop(0.35, 'rgba(180, 210, 255, 0.18)');
hgrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
hctx.fillStyle = hgrad;
hctx.fillRect(0, 0, 128, 128);
const moonHaloMat = new THREE.SpriteMaterial({
  map: new THREE.CanvasTexture(haloCanvas),
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.9,
});
const moonHalo = new THREE.Sprite(moonHaloMat);
moonHalo.scale.set(220, 220, 1);
moonHalo.position.copy(moonDisc.position);
skyNightGroup.add(moonHalo);
skyDome.add(skyNightGroup);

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
let crowd = null;
let physics = null;
let treeMgr = null;
let cityDetails = null;
let roadDetails = null;
let waterMgr = null;
let walkData = null;
let loadedEmissives = [];
let facadeEmissives = [];
let floodlitEmissives = [];
let stalkEmissives = [];
let waterMaterials = [];
let shockwaves = [];

let state = 'loading';
let playMode = 'santa'; // 'santa' (DEFAULT!) | 'trex'
let timeIdx = 0;        // 0 = Christmas Eve Night!
let tourActive = false;
let tourTime = 0;
let photoMode = false;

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

// Input
const keys = {};
let isDragging = false, lastPX = 0, lastPY = 0;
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

function applyTimePreset(idx) {
  timeIdx = (idx + TIME_PRESETS.length) % TIME_PRESETS.length;
  const p = TIME_PRESETS[timeIdx];
  btnTime.textContent = p.label;
  if (startTimeLabel) startTimeLabel.textContent = p.label.replace(/^[^\w]+/, '').trim();
  scene.background.setHex(p.sky);
  scene.fog.color.setHex(p.fog);
  scene.fog.density = p.fogDensity;
  sunLight.color.setHex(p.sunColor);
  sunLight.intensity = p.sunIntensity;
  hemiLight.color.setHex(p.hemiSky);
  hemiLight.groundColor.setHex(p.hemiGround);
  hemiLight.intensity = p.hemiIntensity;
  renderer.toneMappingExposure = p.exposure;
  skyMat.uniforms.horizonColor.value.setHex(p.fog);
  skyMat.uniforms.topColor.value.setHex(p.sky).multiplyScalar(p.id === 'night' ? 0.45 : 0.72);
  skyMat.uniforms.bottomColor.value.setHex(p.fog).multiplyScalar(0.5);
  scene.environment = getEnvMapForPreset(p);
  if ('environmentIntensity' in scene) scene.environmentIntensity = (p.id === 'night' ? 0.65 : 1.05);
  localCityLight.intensity = p.id === 'night' ? 22 : (p.id === 'golden' ? 10 : 0);
  for (const m of loadedEmissives) m.emissiveIntensity = p.emissiveBoost;
  for (const m of facadeEmissives) m.emissiveIntensity = p.windowGlow;
  for (const m of floodlitEmissives) m.emissiveIntensity = p.id === 'night' ? 0.48 : (p.id === 'golden' ? 0.24 : 0.03);
  for (const m of stalkEmissives) m.emissiveIntensity = p.stalkBoost;
  for (const wm of waterMaterials) wm.color.setHex(p.waterColor);
  skyNightGroup.visible = p.nightSkyOpacity > 0.01;
  moonMat.opacity = p.nightSkyOpacity;
  moonHaloMat.opacity = p.nightSkyOpacity * 0.9;
  starMat.opacity = p.nightSkyOpacity * 0.92;
  if (santaGame) santaGame.setSnowVisible(playMode === 'santa' || p.id === 'night');
  if (cityDetails) cityDetails.setTimeOfDay(p.id);
  if (waterMgr) waterMgr.setTimePreset(p);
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
    santaGame.setSnowVisible(isSanta || TIME_PRESETS[timeIdx].id === 'night');
  }
  btnAction.textContent = isSanta ? '🎁 DROP' : '🦖 ROAR';
  btnTAction.textContent = isSanta ? '🎁' : '🦖';
  btnSwitchMode.textContent = isSanta ? '🦖 T-REX' : '🎅 SANTA';
  btnSkin.classList.toggle('hidden', !isTrex);
  btnTDown.classList.toggle('hidden', !isSanta);
  targetCompass.classList.toggle('hidden', !isSanta);

  if (isSanta) {
    camDist = 28.0; camPitch = 0.26;
    desktopHints.textContent = 'WASD Fly • Space/Q Up • C/Ctrl Low Skim • Shift Turbo • R Drop (Momentum!) • Drag Orbit • V Giant T-Rex • O Tour • H Photo • T Time';
    if (santaGame) {
      scorePill.textContent = `🎁 ${santaGame.deliveredCount} / ${santaGame.targets.length} • ${santaGame.score} PTS`;
    }
    audio.playJingleBell();
  } else {
    camDist = 40.0; camPitch = 0.28;
    desktopHints.textContent = 'WASD Stomp • Shift Charge • Space Leap • Smash Trees & Cross Bridges • R Roar • G Chrome Dino • V Santa • O Tour • T Time';
    scorePill.textContent = `VISITED ${visited.size} / ${walkData ? walkData.landmarks.length : 55}`;
    audio.playRoar();
  }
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
    shakeAmount = Math.max(shakeAmount, 0.85);
    spawnRing(rexPos.x, rexPos.y + 1.0, rexPos.z, 0xea4335, 36.0, 0.85);
    if (crowd) {
      const n = crowd.scareRadius(rexPos, 68.0);
      if (n > 0) showToast('ROOOOAAR!', `Startled ${n} Dubliners across Dublin!`);
    }
  }
}

function doJump() {
  if (playMode !== 'trex' || !grounded) return;
  audio.unlock();
  rexVelY = 14.2;
  grounded = false;
}

function markVisited(lm) {
  if (!lm || !lm.discoverable || visited.has(lm.id)) return;
  visited.add(lm.id);
  if (playMode !== 'santa') {
    scorePill.textContent = `VISITED ${visited.size} / ${walkData.landmarks.length}`;
    showToast(`DISCOVERED: ${lm.title.toUpperCase()}`, lm.subtitle);
  }
  renderPlacesList();
}

function teleportTo(lm) {
  if (streaming) {
    const urgent = streaming.prioritizePos(lm.pos[0], lm.pos[2]);
    if (urgent && state === 'playing') showToast('STREAMING DISTRICT…', `Prioritizing ${urgent.name}`);
  }
  if (playMode === 'santa') {
    const targetAlt = (lm.id === 'spire_gpo' || lm.id === 'poolbeg_chimneys') ? 68.0 : 40.0;
    santaPos.set(lm.pos[0], targetAlt, lm.pos[2] + 22.0);
    santaYaw = lm.yaw; camYaw = lm.yaw;
    audio.playJingleBell();
  } else {
    const sy = physics ? physics.getSurfaceY(lm.pos[0], lm.pos[2], true) : walkData.ground_y + 0.14;
    rexPos.set(lm.pos[0], sy, lm.pos[2]);
    if (physics) physics.resolveBuildingCollision(rexPos, 2.5, rexPos.y, rexPos.y + 14.5);
    rexYaw = lm.yaw; camYaw = lm.yaw; rexVelY = 0; grounded = true;
  }
  zoneLabel.textContent = lm.title.toUpperCase();
  markVisited(lm);
  placesDrawer.classList.add('hidden');
}

function renderPlacesList() {
  if (!walkData) return;
  placesList.innerHTML = '';
  for (const lm of walkData.landmarks) {
    const btn = document.createElement('button');
    btn.className = 'place-item';
    const isVis = visited.has(lm.id);
    btn.innerHTML = `
      <div><div class="place-name">${lm.title}</div><div class="place-sub">${lm.subtitle}</div></div>
      <span class="place-badge ${isVis ? 'visited' : ''}">${isVis ? '✓ VISITED' : 'GO'}</span>
    `;
    btn.addEventListener('click', () => teleportTo(lm));
    placesList.appendChild(btn);
  }
}

// ---------------------------------------------------------------------------
// Minimap (Delivery Beacons, Sleigh/T-Rex, NPCs, Buses, DART!)
// ---------------------------------------------------------------------------
function drawMinimap() {
  if (!walkData) return;
  const nowTs = performance.now();
  if (nowTs - lastMinimapTs < 66) return; // Smooth 15 Hz minimap redraw (saves CPU every frame!)
  lastMinimapTs = nowTs;
  const ctx = minimapCtx, w = minimapCanvas.width, h = minimapCanvas.height;
  ctx.clearRect(0, 0, w, h);
  const b = walkData.bounds;
  const worldW = Math.max(1, b.x_max - b.x_min);
  const worldH = Math.max(1, b.z_max - b.z_min);
  const pos = playMode === 'santa' ? santaPos : rexPos;
  const yaw = playMode === 'santa' ? santaYaw : rexYaw;

  // True 1:1 scale GTA-style player-centered radar window (2.2km x 2.2km across the 8.2km Dublin Bay map!)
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
    for (const n of crowd.npcs) {
      const [nx, ny] = toPx(n.group.position.x, n.group.position.z);
      ctx.fillStyle = (playMode === 'trex' && n.panicTimer > 0) ? '#ff4444' : 'rgba(255,255,255,0.7)';
      ctx.fillRect(nx - 1, ny - 1, 2, 2);
    }
    if (crowd.dart) {
      const [dx, dy] = toPx(crowd.dart.position.x, crowd.dart.position.z);
      ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(dx, dy, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    if (crowd.dart2) {
      const [dx2, dy2] = toPx(crowd.dart2.position.x, crowd.dart2.position.z);
      ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(dx2, dy2, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    if (crowd.dart3) {
      const [dx3, dy3] = toPx(crowd.dart3.position.x, crowd.dart3.position.z);
      ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(dx3, dy3, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    for (const sb of (crowd.bayBoats || [])) {
      const [sx, sy] = toPx(sb.mesh.position.x, sb.mesh.position.z);
      ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(sx, sy, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    if (crowd.luas) {
      const [lx, ly] = toPx(crowd.luas.position.x, crowd.luas.position.z);
      ctx.fillStyle = '#c084fc'; ctx.beginPath(); ctx.arc(lx, ly, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    if (crowd.luas2) {
      const [l2x, l2y] = toPx(crowd.luas2.position.x, crowd.luas2.position.z);
      ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.arc(l2x, l2y, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    if (crowd.liffeyBoat) {
      const [bx, by] = toPx(crowd.liffeyBoat.position.x, crowd.liffeyBoat.position.z);
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(bx, by, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    for (const car of (crowd.cars || [])) {
      const [cx, cy] = toPx(car.mesh.position.x, car.mesh.position.z);
      ctx.fillStyle = car.isTaxi ? '#fde047' : 'rgba(251, 146, 60, 0.85)';
      ctx.fillRect(cx - 1.2, cy - 1.2, 2.4, 2.4);
    }
    for (const cyc of (crowd.cyclists || [])) {
      const [cx, cy] = toPx(cyc.pos.x, cyc.pos.z);
      ctx.fillStyle = cyc.typeIdx === 1 ? '#2dd4bf' : (cyc.typeIdx === 0 ? '#38bdf8' : '#a3e635');
      ctx.fillRect(cx - 1.0, cy - 1.0, 2.0, 2.0);
    }
    for (const hc of (crowd.carriages || [])) {
      const [hx, hy] = toPx(hc.mesh.position.x, hc.mesh.position.z);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.moveTo(hx, hy - 4.2); ctx.lineTo(hx + 3.6, hy); ctx.lineTo(hx, hy + 4.2); ctx.lineTo(hx - 3.6, hy); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; ctx.stroke();
    }
    if (crowd.luas3) {
      const [l3x, l3y] = toPx(crowd.luas3.position.x, crowd.luas3.position.z);
      ctx.fillStyle = '#8b5cf6'; ctx.beginPath(); ctx.arc(l3x, l3y, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    for (const bus of crowd.buses) {
      const [bx, by] = toPx(bus.mesh.position.x, bus.mesh.position.z);
      ctx.fillStyle = bus.isGreen ? '#22c55e' : '#facc15';
      ctx.fillRect(bx - 2.3, by - 2.3, 4.6, 4.6);
    }
  }

  // Delivery targets in Santa Mode!
  if (playMode === 'santa' && santaGame) {
    for (const t of santaGame.targets) {
      const [tx, ty] = toPx(t.pos[0], t.pos[2]);
      ctx.beginPath();
      ctx.arc(tx, ty, t.is_landmark ? 4.4 : 3.0, 0, Math.PI * 2);
      ctx.fillStyle = t.delivered ? '#22c55e' : (t.is_landmark ? '#facc15' : '#ef4444');
      ctx.fill();
      if (!t.delivered) { ctx.lineWidth = 1; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    }
  }

  // Player icon + cone
  const [px, py] = toPx(pos.x, pos.z);
  const ang = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
  ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 18, ang - 0.55, ang + 0.55); ctx.closePath();
  ctx.fillStyle = playMode === 'santa' ? 'rgba(250, 204, 21, 0.35)' : 'rgba(234, 67, 53, 0.35)'; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, 5.2, 0, Math.PI * 2);
  ctx.fillStyle = playMode === 'santa' ? '#dc2626' : '#ea4335'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
}

// ---------------------------------------------------------------------------
// Input Handlers
// ---------------------------------------------------------------------------
window.addEventListener('keydown', (e) => {
  const code = e.code; keys[code] = true;
  if (code === 'KeyM') { toggleViceSynthUI(); return; }

  // Loading screen / 2.5D showcase navigation
  if (!loadingScreen.classList.contains('hidden')) {
    if (code === 'ArrowRight') { audio.playUiTick(); showViceSlide(viceSlideIdx + 1); restartViceSlideTimer(); }
    else if (code === 'ArrowLeft') { audio.playUiTick(); showViceSlide(viceSlideIdx - 1); restartViceSlideTimer(); }
    else if (code === 'Escape' && loadingShowcaseMode) closeLoadingShowcase();
    return;
  }

  if (state === 'title') {
    const menuItems = [...titleScreen.querySelectorAll('.vice-item')];
    const curIdx = Math.max(0, menuItems.findIndex((el) => el.classList.contains('is-selected')));
    if (code === 'ArrowDown' || code === 'KeyS') {
      e.preventDefault();
      const next = (curIdx + 1) % menuItems.length;
      menuItems.forEach((el, i) => el.classList.toggle('is-selected', i === next));
      if (menuItems[next].dataset.hero) setTitleHero(menuItems[next].dataset.hero);
      audio.playUiTick();
    } else if (code === 'ArrowUp' || code === 'KeyW') {
      e.preventDefault();
      const prev = (curIdx - 1 + menuItems.length) % menuItems.length;
      menuItems.forEach((el, i) => el.classList.toggle('is-selected', i === prev));
      if (menuItems[prev].dataset.hero) setTitleHero(menuItems[prev].dataset.hero);
      audio.playUiTick();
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
  else if (code === 'KeyV') cyclePlayMode();
  else if (code === 'KeyG' && playMode === 'trex') {
    const sk = trex.toggleSkin();
    btnSkin.textContent = sk === 'google' ? '🎨 GOOGLE' : '🎨 CHROME';
  }
  else if (code === 'KeyT') applyTimePreset(timeIdx + 1);
  else if (code === 'KeyO') toggleTour();
  else if (code === 'KeyH') togglePhotoMode();
  else if (code === 'KeyF') {
    if (playMode === 'santa') doPrimaryAction();
    else placesDrawer.classList.toggle('hidden');
  }
  else if (code === 'KeyP') placesDrawer.classList.toggle('hidden');
  else if (code === 'KeyN') toggleMute();
  else if (code === 'Escape') placesDrawer.classList.add('hidden');
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

canvas.addEventListener('mousedown', (e) => {
  if (state !== 'playing' || e.button !== 0) return;
  audio.unlock(); isDragging = true; lastPX = e.clientX; lastPY = e.clientY;
});
window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mousemove', (e) => {
  if (state !== 'playing' || !isDragging) return;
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

function toggleMute() {
  audio.setMuted(!audio.muted);
  btnMute.textContent = audio.muted ? '🔇' : '🔊';
  syncSynthButtons();
}

function toggleTour(forceVal = null) {
  tourActive = forceVal !== null ? forceVal : !tourActive;
  btnTour.classList.toggle('active', tourActive);
  btnTour.textContent = tourActive ? '⏹ STOP' : '🎬 TOUR';
  if (tourActive) showToast('CINEMATIC DUBLIN TOUR', 'Press O or any movement key to take back control');
}

function togglePhotoMode(forceVal = null) {
  photoMode = forceVal !== null ? forceVal : !photoMode;
  hud.classList.toggle('hidden', photoMode);
  btnExitPhoto.classList.toggle('hidden', !photoMode);
}

const TOUR_WAYPOINTS = [
  { pos: [-825, 84, -2445], look: [-1000, 18, -2270] }, // Croke Park 82,300-Seat GAA Stadium & Hill 16 Scoreboard!
  { pos: [-932, 16, -1288], look: [-868, 18, -1244] },  // Dublin Connolly Station (1844) Italianate Campanile & Clock!
  { pos: [625, 56, -2165], look: [355, 14, -2445] },    // Fairview Park, Coastal DART Viaduct & Marino Crescent!
  { pos: [1968, 18, -2678], look: [1955, 16, -2742] },  // Clontarf Castle (1172) Ivy-Draped Norman Keep & Flagpoles!
  { pos: [1935, 28, -2135], look: [2068, 8, -2180] },   // Clontarf Promenade, Turquoise Shelter & Clontarf Baths Pool!
  { pos: [3520, 32, -2325], look: [3765, 8, -2135] },   // 1819 Wooden Bridge (Bull Island) & Dollymount Strand!
  { pos: [5735, 29, -138], look: [5635, 16, -212] },    // Poolbeg Lighthouse (1820) & Great South Wall in Dublin Bay!
  { pos: [2520, 56, -420], look: [3115, 84, -4] },      // Iconic Twin 207.8m Poolbeg Chimneys & Dublin Port Cruise Ferry!
  { pos: [345, 58, 415], look: [529, 20, 569] },        // Aviva Stadium Translucent Wave Bowl & Illuminated Rugby Pitch!
  { pos: [745, 34, -565], look: [545, 24, -775] },      // 3Arena, Exo Building (73m), Capital Dock (79m) & East-Link Bridge!
  { pos: [-622, 10, 296], look: [-497, 20, 380] },      // Upper Mount St Georgian Vista to St Stephen's 'Pepper Canister' Church!
  { pos: [-912, 14, -48], look: [-1118, 21, 106] },     // Merrion Square Park, Oscar Wilde Monument & Government Buildings Clock Dome!
  { pos: [-1125, 7.5, 241], look: [-1106, 9.5, 241] },  // Lower Baggot Street Walk & Doheny & Nesbitt (1867)!
  { pos: [-1918, 9, 1148], look: [-1888, 13, 1096] },   // Portobello House (1807), Copper Cupola, Lock 6 & Chained Bollards!
  { pos: [-1926, 7.2, 708], look: [-1906, 8.5, 752] },  // Eye-Level Camden Street Walk & The Bleeding Horse (1649)!
  { pos: [-1655, 14, 618], look: [-1605, 10, 545] },    // Iveagh Gardens Twin Angel Fountains & National Concert Hall!
  { pos: [-1631, 10, -4], look: [-1605, 13, -145] },    // Grafton Street 'NOLLAIG SHONA DUIT' Lights & Bewley's!
  { pos: [-1624, 14, 44], look: [-1660, 18, 24] },      // St Stephen's Green Shopping Centre Conservatory & Fusiliers' Arch!
  { pos: [-1462, 22, 218], look: [-1322, 18, 146] },    // St Stephen's Green Lake, Formal Garden & The Shelbourne Hotel!
  { pos: [-1736, 15, -682], look: [-1792, 11, -682] },  // Ha'penny Bridge Pure-White Arch & Reflections!
  { pos: [-1564, 22, -978], look: [-1606, 26, -1034] }, // GPO 6-Column Ionic Portico, Irish Tricolour & 120m Spire!
  { pos: [-1882, 10, -589], look: [-1856, 10, -590] },  // The Temple Bar Pub Backlit Crimson Corner & Cobblestones!
  { pos: [-1128, 22, -792], look: [-1129, 24, -928] },  // The Custom House Neoclassical Palace & Copper Dome!
  { pos: [-1336, 28, -818], look: [-1232, 26, -886] },  // Liberty Hall Zigzag Crown, Butt Bridge & Loopline DART!
  { pos: [-846, 20, -762], look: [-776, 14, -882] },    // Seán O'Casey Swing Bridge & CHQ 4-Gable Glass Front!
  { pos: [-475, 22, -742], look: [-295, 24, -788] },    // Samuel Beckett Harp Bridge & Convention Centre Dublin!
  { pos: [-518, 22, -748], look: [-565, 16, -818] },    // Jeanie Johnston Famine Tall Ship!
  { pos: [-116, 18, -208], look: [-46, 26, -154] },     // Bolands 1 & 2 Twin Bridges
  { pos: [-18, 42, 130], look: [-21, 14, 48] },         // Barrow St Skybridge & Google Docks
  { pos: [-102, 48, -338], look: [-202, 16, -446] },    // Grand Canal Square, Bord Gáis Theatre & Marker Hotel
];

function updateTour(dt) {
  tourTime += dt * 0.14;
  const n = TOUR_WAYPOINTS.length;
  const f = (tourTime % n);
  const i0 = Math.floor(f);
  const i1 = (i0 + 1) % n;
  const t = f - i0;
  const sm = t * t * (3 - 2 * t);
  const p0 = TOUR_WAYPOINTS[i0], p1 = TOUR_WAYPOINTS[i1];
  _tourCp.set(
    THREE.MathUtils.lerp(p0.pos[0], p1.pos[0], sm),
    THREE.MathUtils.lerp(p0.pos[1], p1.pos[1], sm),
    THREE.MathUtils.lerp(p0.pos[2], p1.pos[2], sm)
  );
  _tourLp.set(
    THREE.MathUtils.lerp(p0.look[0], p1.look[0], sm),
    THREE.MathUtils.lerp(p0.look[1], p1.look[1], sm),
    THREE.MathUtils.lerp(p0.look[2], p1.look[2], sm)
  );
  camera.position.lerp(_tourCp, Math.min(1, dt * 3.0));
  camera.lookAt(_tourLp);
  if (streaming) {
    streaming.prioritizePos(_tourLp.x, _tourLp.z);
    _tmpVel.set(p1.look[0] - p0.look[0], 0, p1.look[2] - p0.look[2]).normalize().multiplyScalar(32.0);
    streaming.update(dt, _tourLp, _tmpVel, 38.0, camera.position.y, renderer);
  }
  skyDome.position.copy(camera.position);
  updateShadowFollow(_tourLp.x, _tourLp.z);
  localCityLight.position.set(_tourLp.x, 14, _tourLp.z);
  if (santaGame) santaGame.updateSnow(dt, camera.position);
  if (crowd) crowd.update(dt, _tourLp, false, playMode === 'santa');
  if (cityDetails) cityDetails.update(dt, _tourLp);
  if (waterMgr) waterMgr.update(dt, clock.elapsedTime, _tourLp, crowd);
}

function updateCompass() {
  if (playMode !== 'santa' || !santaGame) return;
  let best = null, bestD = Infinity;
  for (const t of santaGame.targets) {
    if (t.delivered) continue;
    const d = Math.hypot(t.pos[0] - santaPos.x, t.pos[2] - santaPos.z);
    if (d < bestD) { bestD = d; best = t; }
  }
  if (!best) {
    compassArrow.textContent = '★';
    compassArrow.style.transform = 'rotate(0deg)';
    compassText.textContent = 'ALL DELIVERED! 🎉';
    return;
  }
  const worldBearing = Math.atan2(-(best.pos[0] - santaPos.x), -(best.pos[2] - santaPos.z));
  const relDeg = ((camYaw - worldBearing) * 180) / Math.PI;
  compassArrow.textContent = '▲';
  compassArrow.style.transform = `rotate(${relDeg.toFixed(1)}deg)`;
  const shortName = best.label.length > 22 ? best.label.slice(0, 21) + '…' : best.label;
  compassText.textContent = `${shortName} • ${Math.round(bestD)}m`;
}

btnPlaySanta.addEventListener('click', () => { audio.playUiConfirm(); startGame('santa'); });
btnPlayTrex.addEventListener('click', () => { audio.playUiConfirm(); startGame('trex'); });
if (btnStartZone) {
  btnStartZone.addEventListener('click', () => {
    startZoneIdx = (startZoneIdx + 1) % START_ZONES.length;
    if (startZoneLabel) startZoneLabel.textContent = START_ZONES[startZoneIdx].label;
    audio.playUiTick();
  });
}
if (btnStartTime) {
  btnStartTime.addEventListener('click', () => {
    applyTimePreset(timeIdx + 1);
    audio.playUiTick();
  });
}
if (btnPreviewLoading) btnPreviewLoading.addEventListener('click', () => { audio.playUiConfirm(); openLoadingShowcase(); });
if (btnTitleEnter) {
  btnTitleEnter.addEventListener('click', () => {
    const active = titleScreen.querySelector('.vice-item.is-selected');
    if (active) active.click();
    else startGame('santa');
  });
}
if (btnLoadSynth) btnLoadSynth.addEventListener('click', toggleViceSynthUI);
if (btnTitleSynth) btnTitleSynth.addEventListener('click', toggleViceSynthUI);
if (btnHudSynth) btnHudSynth.addEventListener('click', toggleViceSynthUI);
if (btnLoadPrev) btnLoadPrev.addEventListener('click', () => { audio.playUiTick(); showViceSlide(viceSlideIdx + 1); restartViceSlideTimer(); });
if (btnLoadBack) btnLoadBack.addEventListener('click', closeLoadingShowcase);
if (btnBackTitle) {
  btnBackTitle.addEventListener('click', () => {
    audio.playUiTick();
    toggleTour(false);
    hud.classList.add('hidden');
    placesDrawer.classList.add('hidden');
    victoryModal.classList.add('hidden');
    titleScreen.classList.remove('hidden');
    state = 'title';
  });
}
// Title screen hover highlight & live Santa <-> T-Rex hero cutout swap
titleScreen.querySelectorAll('.vice-item').forEach((item) => {
  item.addEventListener('mouseenter', () => {
    titleScreen.querySelectorAll('.vice-item').forEach((el) => el.classList.remove('is-selected'));
    item.classList.add('is-selected');
    if (item.dataset.hero) setTitleHero(item.dataset.hero);
    audio.playUiTick();
  });
});

btnAction.addEventListener('click', doPrimaryAction);
btnSwitchMode.addEventListener('click', cyclePlayMode);
btnSkin.addEventListener('click', () => { const sk = trex.toggleSkin(); btnSkin.textContent = sk === 'google' ? '🎨 GOOGLE' : '🎨 CHROME'; });
btnTour.addEventListener('click', () => toggleTour());
btnPhoto.addEventListener('click', () => togglePhotoMode(true));
btnExitPhoto.addEventListener('click', () => togglePhotoMode(false));
btnTime.addEventListener('click', () => applyTimePreset(timeIdx + 1));
btnPlaces.addEventListener('click', () => placesDrawer.classList.toggle('hidden'));
btnClosePlaces.addEventListener('click', () => placesDrawer.classList.add('hidden'));
btnMute.addEventListener('click', toggleMute);
btnReplaySanta.addEventListener('click', () => { santaGame.reset(); victoryModal.classList.add('hidden'); scorePill.textContent = `🎁 0 / ${santaGame.targets.length} • 0 PTS`; audio.playJingleBell(); });
btnVictoryTrex.addEventListener('click', () => setPlayMode('trex'));
minimapWrap.addEventListener('click', () => { minimapMode = minimapMode === 'sat' ? 'osm' : 'sat'; minimapTag.textContent = minimapMode === 'sat' ? 'SAT' : 'MAP'; });
window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

function startGame(chosenMode = 'santa') {
  audio.unlock();
  stopViceSlideTimer();
  state = 'playing';
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  if (window.matchMedia('(pointer: coarse)').matches) touchUi.classList.remove('hidden');
  setPlayMode(chosenMode);
  const chosenZone = START_ZONES[startZoneIdx];
  if (chosenZone && chosenZone.id !== 'barrow_skybridge' && walkData) {
    const lm = walkData.landmarks.find((l) => l.id === chosenZone.id);
    if (lm) teleportTo(lm);
  }
  if (chosenMode === 'santa') {
    showToast('HO HO HO! FLY OVER DUBLIN BAY!', 'Deliver presents from Temple Bar & Google HQ all the way out to Poolbeg Lighthouse!');
  } else {
    showToast('ROOOOAAR!', 'Stomp Dublin streets, cross bridges, smash trees & roar across Dublin Bay!');
  }
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
async function init() {
  try {
    const [resp, rnResp] = await Promise.all([
      fetch('./data/walk_data.json'),
      fetch('./data/road_network_ssot.json?v=19').catch(() => null),
    ]);
    if (!resp.ok) throw new Error(`walk_data.json HTTP ${resp.status}`);
    walkData = await resp.json();
    const roadNet = (rnResp && rnResp.ok) ? await rnResp.json() : null;
    if (roadNet && roadNet.void_colliders) walkData.void_colliders = roadNet.void_colliders;
    renderPlacesList();
    minimapImgSat = new Image(); minimapImgSat.src = './assets/maps/minimap_sat.jpg';
    minimapImgOsm = new Image(); minimapImgOsm.src = './assets/maps/minimap_osm.jpg';

    const loader = new GLTFLoader();
    const tiles = walkData.tiles || [];
    const primaryTiles = tiles.filter((t) => (t.priority || 1) === 1);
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
        mn.includes('yachtclontarf_sign') ||
        mn.includes('nch_banner') || mn.includes('dublinbus_ad')
      ) {
        m.emissiveIntensity = p.stalkBoost;
        stalkEmissives.push(m);
      } else if (mn.includes('portland_floodlit') || mn.includes('dart_gcd_sign') || mn.includes('dart_tara_sign') || mn.includes('dart_connolly_sign') || mn.includes('dart_clontarf_sign')) {
        m.emissiveIntensity = p.id === 'night' ? 0.48 : (p.id === 'golden' ? 0.24 : 0.03);
        floodlitEmissives.push(m);
      } else if (
        mn.includes('skybridge_yellowglow') || mn.includes('lamp_bulb') ||
        mn.includes('warm_window_glow') || mn.includes('festive_bulb') ||
        mn.includes('boardwalk_led') || mn.includes('theatre_green_led') ||
        mn.includes('theatre_white_rim') || mn.includes('bolands_cafe_indigo') ||
        mn.includes('ccd_cyan_glow') || mn.includes('ccd_magenta_glow') ||
        mn.includes('spire_tip') || mn.includes('connolly_clockglow') ||
        mn.includes('signal_red') || mn.includes('signal_amber') || mn.includes('signal_green') ||
        mn.includes('lighthouse_lanternglow') || mn.includes('northbull_lanternglow') ||
        mn.includes('xmas_')
      ) {
        m.emissiveIntensity = p.emissiveBoost; loadedEmissives.push(m);
      } else if (mn.includes('red_carpet')) {
        m.emissiveIntensity = 0.65;
      } else if (mn.includes('skybridge_tealglass') || mn.includes('chq_blueglass') || mn.includes('aviva_polycarb')) {
        m.transparent = true; m.opacity = mn.includes('aviva_polycarb') ? 0.78 : (mn.includes('chq_blueglass') ? 0.72 : 0.62); m.depthWrite = false;
      }
    }

    let announcedAllReady = false;
    streaming = new CityStreamingManager(scene, loader, tiles, setupCityMaterial, (doneCount, totalCount, activeTile) => {
      if (doneCount >= totalCount) {
        if (streamChip) streamChip.classList.add('hidden');
        if (!announcedAllReady && state === 'playing') {
          announcedAllReady = true;
          showToast(`ALL ${totalCount} DUBLIN DISTRICTS READY!`, 'Fly from Clontarf & Croke Park across Temple Bar, Google HQ & Aviva out to Poolbeg Lighthouse!');
        }
      } else if (streamChip) {
        if (activeTile) {
          streamChip.classList.remove('hidden');
          const nm = activeTile.name.split(',')[0].toUpperCase();
          streamChip.textContent = `📡 STREAMING ${nm} (${doneCount}/${totalCount})`;
        } else {
          streamChip.classList.add('hidden');
        }
      }
    });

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
          loadStatus.textContent = `Loading Rigged Santa & Core Dublin 3D (${primaryTiles.length}/${tiles.length} districts)… ${pct}% (${(sumL/1048576).toFixed(1)} MB)`;
        },
        reject
      );
    });
    physics = new DublinPhysicsWorld(walkData);
    santaGame = new SantaDeliveryGame(scene, walkData.delivery_targets || []);
    santaGame.setVisible(true);
    crowd = new DublinCrowdManager(scene, walkData, physics, roadNet);
    roadDetails = new DublinRoadDetails(scene, walkData, physics, maxAniso, roadNet);
    const santaLoad = santa.loadModel(loader, './assets/models/santa_claus_sleigh_3d.glb', maxAniso);
    treeMgr = new BreakableTreeManager(scene, walkData.trees || [], walkData.ground_y || 4.68);
    const treesLoad = treeMgr.loadSpecies(loader, maxAniso);
    const castLoad = crowd.loadModels(loader, maxAniso);
    const ssotRoadLoad = roadDetails.loadSSOT(loader, maxAniso);
    await Promise.all([santaLoad, treesLoad, castLoad, ssotRoadLoad, ...primaryTiles.map((t, i) => loadPrimary(t, i))]);
    cityDetails = new DublinCityDetails(scene, walkData, physics, maxAniso);

    // Start Santa over Barrow St / Google HQ while outer districts stream via GTA velocity-predictive engine!
    const startLm = walkData.landmarks.find((l) => l.id === 'barrow_skybridge') || walkData.landmarks[0];
    santaPos.set(startLm.pos[0], 46.0, startLm.pos[2] + 22.0);
    santa.root.position.copy(santaPos);
    santa.root.rotation.y = santaYaw;
    rexPos.set(startLm.pos[0], walkData.ground_y + 0.14, startLm.pos[2]);
    trex.root.position.copy(rexPos);
    treeMgr.update(0.016, santaPos);

    applyTimePreset(0); // Magical Christmas Eve Night by default!
    loadBar.style.width = '100%';
    loadStatus.textContent = 'Ho Ho Ho — Ready!';
    setTimeout(() => {
      if (previewMode === 'loading') {
        loadStatus.textContent = 'Streaming Core Dublin 3D (2/14 districts)… 72%';
        loadBar.style.width = '72%';
        return;
      }
      stopViceSlideTimer();
      loadingScreen.classList.add('hidden');
      if (previewMode === 'hud') {
        startGame('santa');
      } else {
        titleScreen.classList.remove('hidden');
        state = 'title';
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

function updateShadowFollow(tx, tz) {
  const p = TIME_PRESETS[timeIdx];
  sunLight.target.position.set(tx, 10, tz);
  sunLight.position.set(tx + p.sunPos[0] * 0.85, p.sunPos[1], tz + p.sunPos[2] * 0.85);
}

function updateSanta(dt) {
  dropCooldown = Math.max(0, dropCooldown - dt);
  if (keys.KeyQ && !keys.Space) { /* Q can also lift gently below */ }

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
  const maxSpd = turbo ? 52.0 : 28.0;

  let tVx = (fwdX * inF + rightX * inR) * maxSpd;
  let tVz = (fwdZ * inF + rightZ * inR) * maxSpd;
  let tVy = 0;
  if (keys.Space || keys.KeyQ || touchUp) tVy = turbo ? 26.0 : 16.0;
  if (keys.KeyC || keys.ControlLeft || keys.ControlRight || touchDown) tVy = -(turbo ? 26.0 : 16.0);

  // Smooth magical sleigh momentum
  santaVel.x += (tVx - santaVel.x) * Math.min(1, dt * 4.5);
  santaVel.z += (tVz - santaVel.z) * Math.min(1, dt * 4.5);
  santaVel.y += (tVy - santaVel.y) * Math.min(1, dt * 5.0);

  const b = walkData.bounds;
  santaPos.x = THREE.MathUtils.clamp(santaPos.x + santaVel.x * dt, b.x_min - 50, b.x_max + 50);
  santaPos.z = THREE.MathUtils.clamp(santaPos.z + santaVel.z * dt, b.z_min - 50, b.z_max + 50);
  // Allow low street-skimming, bridge-skimming & rooftop landings (down to ~1.45m above surfaces!)
  const minSurfaceY = physics
    ? Math.max(physics.waterY + 1.45, physics.getLandingSurfaceY(santaPos.x, santaPos.z, 2.2, santaPos.y) + 1.45)
    : 6.2;
  santaPos.y = THREE.MathUtils.clamp(santaPos.y + santaVel.y * dt, minSurfaceY, 245.0);
  if (santaPos.y <= minSurfaceY + 0.05 && santaVel.y < 0) santaVel.y = 0;

  // Solid building wall collision when flying low between Dublin's streets & terraces!
  if (physics && physics.resolveBuildingCollision(santaPos, 2.5, santaPos.y - 1.2, santaPos.y + 3.0)) {
    santaVel.x *= 0.55;
    santaVel.z *= 0.55;
  }

  // Smash through street & park trees when skimming low!
  if (treeMgr) {
    treeMgr.checkBreak(santaPos, santaVel, 2.8, santaPos.y - 1.4, santaPos.y + 2.6, () => {
      audio.playTreeCrack();
      shakeAmount = Math.max(shakeAmount, 0.25);
    });
  }

  const hSpd = Math.hypot(santaVel.x, santaVel.z);
  // Low-altitude Santa sleigh water-skim spray plumes + ripples + whoosh SFX!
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
  const pitchTilt = THREE.MathUtils.clamp(santaVel.y * 0.015, -0.25, 0.25);

  santa.root.position.copy(santaPos);
  santa.root.rotation.y = santaYaw;
  santa.update(dt, hSpd, bank, pitchTilt);

  if (santaGame) {
    santaGame.updateSnow(dt, santaPos);
    santaGame.update(
      dt, santaPos, santaVel, physics,
      (target, pts, combo, done, total) => {
        audio.playDeliveryChime(combo);
        scorePill.textContent = `🎁 ${done} / ${total} • ${santaGame.score} PTS`;
        showToast(`+${pts} PTS (${target.label})`, combo > 1 ? `🔥 ${combo}× Christmas Streak! (${done}/${total})` : `Present delivered! (${done}/${total})`);
        if (crowd) crowd.cheerNear(_cheerPos.set(target.pos[0], target.pos[1], target.pos[2]), 85.0);
      },
      (finalScore) => {
        audio.playVictoryFanfare();
        victoryScore.textContent = `Final Score: ${finalScore} PTS — Nollaig Shona, Dublin!`;
        victoryModal.classList.remove('hidden');
      },
      waterMgr,
      () => audio.playPresentSplash()
    );
    const agl = Math.max(1, Math.round(santaPos.y - (walkData.ground_y || 4.68)));
    if (isSkimmingWater) {
      statusChip.textContent = `🌊 SKIMMING ${santaWater.label} • ALT ${agl}m`;
    } else {
      statusChip.textContent = santaGame.combo > 1
        ? `🎅 SANTA • STREAK ${santaGame.combo}× • ALT ${agl}m`
        : `🎅 SANTA SLEIGH • ALT ${agl}m`;
    }
  }

  if (crowd) crowd.update(dt, santaPos, false, true);
  if (cityDetails) cityDetails.update(dt, santaPos);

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
  camera.position.lerp(_safeCam, camLerp);
  camera.lookAt(_lookTarget);

  skyDome.position.copy(camera.position);
  if (streaming) streaming.update(dt, santaPos, santaVel, maxSpd, camera.position.y, renderer);
  localCityLight.position.set(santaPos.x - Math.sin(camYaw) * 14, Math.max(10.0, santaPos.y + 4.0), santaPos.z - Math.cos(camYaw) * 14);
  updateShadowFollow(santaPos.x, santaPos.z);
  updateCompass();
  drawMinimap();

  let nearest = null, bestD = Infinity;
  for (const lm of walkData.landmarks) {
    const d = Math.hypot(santaPos.x - lm.pos[0], santaPos.z - lm.pos[2]);
    if (d < bestD) { bestD = d; nearest = lm; }
  }
  zoneLabel.textContent = (nearest && bestD < 120) ? nearest.title.toUpperCase() : 'DUBLIN 3D • CLONTARF & CROKE PARK TO POOLBEG LIGHTHOUSE';
}

function updateTrex(dt) {
  if (keys.KeyQ) camYaw += 1.9 * dt;
  if (keys.KeyE) camYaw -= 1.9 * dt;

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
  const maxSpd = (sprinting ? 23.0 : 12.5) * (inWat ? 0.78 : 1.0); // Realistic water wading drag!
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

  // Smash through Dublin's street & park trees!
  if (treeMgr) {
    treeMgr.checkBreak(rexPos, _tmpVel, 3.2, rexPos.y, rexPos.y + 14.5, () => {
      audio.playTreeCrack();
      shakeAmount = Math.max(shakeAmount, 0.35);
    });
  }

  // True 3D arched bridge decks + water wading (never falls through bridges!)
  const targetGY = physics
    ? (inWat ? rexWater.waterY - 0.35 : physics.getSurfaceY(rexPos.x, rexPos.z, false))
    : (walkData.ground_y + 0.14);
  if (grounded && targetGY < rexPos.y && rexPos.y - targetGY < 0.85) {
    rexPos.y = targetGY; // Smooth descent down bridge arch slopes
  }
  rexVelY -= 32.0 * dt; rexPos.y += rexVelY * dt;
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
      spawnRing(rexPos.x, rexWater.waterY + 0.1, rexPos.z, 0x8ae0ff, 14.0, 0.55);
    } else {
      audio.playStep(sprinting ? 0.95 : 0.65); spawnRing(rexPos.x, targetGY, rexPos.z, 0xd8cbb4, sprinting ? 12.0 : 8.0, 0.45);
    }
  }
  trex.root.position.copy(rexPos); trex.root.rotation.y = rexYaw;

  let startled = 0;
  if (crowd) startled = crowd.update(dt, rexPos, trex.roarTimer > 0, false);
  if (cityDetails) cityDetails.update(dt, rexPos);
  const skinLabel = trex.skinMode === 'google' ? 'GOOGLE T-REX' : 'CHROME DINO';
  const brokenTxt = treeMgr && treeMgr.brokenCount > 0 ? ` • 🌳 ${treeMgr.brokenCount}` : '';
  statusChip.textContent = inWat
    ? `🌊 WADING IN ${rexWater.label}${brokenTxt}`
    : `🦖 ${skinLabel} • ${startled} STARTLED${brokenTxt}`;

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

  if (santaGame) santaGame.updateSnow(dt, rexPos);
  skyDome.position.copy(camera.position);
  if (streaming) streaming.update(dt, rexPos, _tmpVel, maxSpd, camera.position.y, renderer);
  localCityLight.position.set(rexPos.x - Math.sin(camYaw) * 14, rexPos.y + 11.0, rexPos.z - Math.cos(camYaw) * 14);
  updateShadowFollow(rexPos.x, rexPos.z);
  updateShockwaves(dt);
  drawMinimap();

  let nearest = null, bestD = Infinity;
  for (const lm of walkData.landmarks) {
    const d = Math.hypot(rexPos.x - lm.pos[0], rexPos.z - lm.pos[2]);
    if (d < bestD) { bestD = d; nearest = lm; }
    if (d <= lm.radius) markVisited(lm);
  }
  zoneLabel.textContent = (nearest && bestD < 85) ? nearest.title.toUpperCase() : 'DUBLIN 3D • 14 DISTRICTS';
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;
  waterNormalTex.offset.x = (waterNormalTex.offset.x + dt * 0.032) % 1;
  waterNormalTex.offset.y = (waterNormalTex.offset.y + dt * 0.018) % 1;
  if (skyNightGroup.visible) {
    const baseOp = TIME_PRESETS[timeIdx].nightSkyOpacity * 0.92;
    starMat.opacity = baseOp * (0.86 + Math.sin(elapsed * 1.9) * 0.14);
  }
  lighthouseBeamGroup.rotation.y = elapsed * 0.95;
  lhBeamMat.opacity = TIME_PRESETS[timeIdx].id === 'night' ? 0.24 : (TIME_PRESETS[timeIdx].id === 'golden' ? 0.14 : 0.04);
  if (state === 'title' && walkData) {
    titleAngle += dt * 0.20;
    santa.update(dt, 24, 0.12, 0);
    if (santaGame) santaGame.updateSnow(dt, santaPos);
    if (crowd) crowd.update(dt, santaPos, false, true);
    if (cityDetails) cityDetails.update(dt, santaPos);
    if (treeMgr) treeMgr.update(dt, santaPos);
    if (waterMgr) waterMgr.update(dt, elapsed, santaPos, crowd);
    _titleFocus.set(santaPos.x, santaPos.y + 2.2, santaPos.z);
    camera.position.set(_titleFocus.x + Math.cos(titleAngle) * 28, _titleFocus.y + 9.5, _titleFocus.z + Math.sin(titleAngle) * 28);
    camera.lookAt(_titleFocus);
    skyDome.position.copy(camera.position);
    if (streaming) streaming.update(dt, santaPos, _zeroVel, 28.0, camera.position.y, renderer);
    updateShadowFollow(santaPos.x, santaPos.z);
  } else if (state === 'playing' && walkData) {
    if (tourActive && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || joyActive)) {
      toggleTour(false);
    }
    const focusP = tourActive ? _tourLp : (playMode === 'santa' ? santaPos : rexPos);
    if (tourActive) updateTour(dt);
    else if (playMode === 'santa') updateSanta(dt);
    else updateTrex(dt);
    if (treeMgr) treeMgr.update(dt, focusP);
    if (waterMgr) waterMgr.update(dt, elapsed, focusP, crowd);
  }
  renderer.render(scene, camera);
}

init();
animate();
