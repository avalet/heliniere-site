// Villiers-Charlemagne 3D — Main Engine (adapted cleanly from heliniere.fr/Dublin3D!)
// Default mode: Citroën 2CV driving on real IGN roads from Domaine de La Hélinière <-> Villiers-Charlemagne!
// Modes [V]: '2cv' | 'flight' (Heron/Drone View) | 'walk' (On Foot)
// QA hooks: ?qa=1&loc=la_heliniere&mode=flight&sky=morning&pos=x,y,z&look=x,y,z&noui=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VilliersPhysics } from './physics.js';
import { createTerrainSplatMaterial, tuneBuildingMaterial } from './materials.js';
import { VilliersWildlife } from './wildlife.js';

// ---------------------------------------------------------------------------
// DOM
// ---------------------------------------------------------------------------
const canvas = document.getElementById('game-canvas');
const bgDeck = document.getElementById('bg-deck');
const loadSlides = document.getElementById('load-slides');
const loadPips = document.getElementById('load-pips');
const loadingScreen = document.getElementById('loading-screen');
const loadSceneTag = document.getElementById('load-scene-tag');
const loadStatus = document.getElementById('load-status');
const loadBar = document.getElementById('load-bar');
const btnLoadNext = document.getElementById('btn-load-next');
const titleScreen = document.getElementById('title-screen');
const btnPlay = document.getElementById('btn-play');
const btnStartPlayer = document.getElementById('btn-start-player');
const startPlayerLabel = document.getElementById('start-player-label');
const btnStartPlaces = document.getElementById('btn-start-places');
const startPlaceLabel = document.getElementById('start-place-label');
const btnPlacesList = document.getElementById('btn-places-list');
const btnStartTime = document.getElementById('btn-start-time');
const startTimeLabel = document.getElementById('start-time-label');
const btnStartWeather = document.getElementById('btn-start-weather');
const startWeatherLabel = document.getElementById('start-weather-label');
const btnStartSfx = document.getElementById('btn-start-sfx');
const startSfxLabel = document.getElementById('start-sfx-label');
const btnTitleEnter = document.getElementById('btn-title-enter');
const btnTitleList = document.getElementById('btn-title-list');
const btnTitleOpt = document.getElementById('btn-title-opt');
const hud = document.getElementById('hud');
const scorePill = document.getElementById('score-pill');
const btnMode = document.getElementById('btn-mode');
const btnMouseLock = document.getElementById('btn-mouse-lock');
const btnTime = document.getElementById('btn-time');
const btnWeather = document.getElementById('btn-weather');
const btnBackTitle = document.getElementById('btn-back-title');
const toastBanner = document.getElementById('toast-banner');
const toastTitle = document.getElementById('toast-title');
const toastSub = document.getElementById('toast-sub');
const minimapWrap = document.getElementById('minimap-wrap');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const minimapLocText = document.getElementById('minimap-loc-text');
const pcControls = document.getElementById('pc-controls');
const pcControlsList = document.getElementById('pc-controls-list');
const btnToggleControls = document.getElementById('btn-toggle-controls');
const placesDrawer = document.getElementById('places-drawer');
const placesList = document.getElementById('places-list');
const btnClosePlaces = document.getElementById('btn-close-places');
const bigmapModal = document.getElementById('bigmap-modal');
const bigmapCanvas = document.getElementById('bigmap-canvas');
const bigmapCtx = bigmapCanvas.getContext('2d');
const btnBigmapStyle = document.getElementById('btn-bigmap-style');
const btnCloseBigmap = document.getElementById('btn-close-bigmap');

// ---------------------------------------------------------------------------
// Presets
// ---------------------------------------------------------------------------
const OPENING_SCENES = [
  { bg: './assets/opening/scene_heliniere.jpg', tag: 'Domaine de La Hélinière • Mayenne' },
  { bg: './assets/opening/scene_eglise.jpg',    tag: 'Église Saint-Martin • Villiers-Charlemagne' },
  { bg: './assets/opening/scene_etang.jpg',     tag: 'Étang du Bourg & Weeping Willows' },
  { bg: './assets/opening/scene_bocage.jpg',    tag: 'Bocage Mayennais Corridor' },
];

const TIME_PRESETS = [
  { id: 'morning',  label: '☀ MORNING',  short: 'Morning',  sky: 0x7fb4e8, fog: 0xb7d4ea, fogD: 0.00052, sunCol: 0xfff0d0, sunI: 3.1, sunPos: [260, 210, 140], hemiSky: 0xb8d4f0, hemiGnd: 0x5c6848, hemiI: 0.85, exp: 1.02 },
  { id: 'golden',   label: '🌇 GOLDEN',   short: 'Golden',   sky: 0xe39457, fog: 0xdca072, fogD: 0.00062, sunCol: 0xffa652, sunI: 3.4, sunPos: [-320, 82, 160], hemiSky: 0x9aa0b8, hemiGnd: 0x4b3828, hemiI: 0.65, exp: 1.05 },
  { id: 'overcast', label: '☁ OVERCAST', short: 'Overcast', sky: 0xa4b2be, fog: 0xaab6c2, fogD: 0.00080, sunCol: 0xe2eaf2, sunI: 1.25, sunPos: [100, 260, 90], hemiSky: 0xc2ccd6, hemiGnd: 0x565c52, hemiI: 1.15, exp: 0.96 },
  { id: 'night',    label: '🌙 NIGHT',    short: 'Night',    sky: 0x0b1730, fog: 0x10203a, fogD: 0.00072, sunCol: 0x8bb2e8, sunI: 0.78, sunPos: [-160, 190, 120], hemiSky: 0x3a5480, hemiGnd: 0x1b201c, hemiI: 0.55, exp: 1.12 },
];

const WEATHER_PRESETS = [
  { id: 'clear',  label: '☀ CLEAR',  short: 'Clear',  fogMul: 1.0, rain: false, snow: false },
  { id: 'cloudy', label: '☁ CLOUDY', short: 'Cloudy', fogMul: 1.28, rain: false, snow: false },
  { id: 'rain',   label: '🌧 RAIN',   short: 'Rain',   fogMul: 1.75, rain: true, snow: false },
  { id: 'mist',   label: '🌫 MIST',   short: 'Mist',   fogMul: 2.6, rain: false, snow: false },
];

const MODES = [
  { id: '2cv',    label: 'Citroën 2CV', btn: '🚗 2CV' },
  { id: 'flight', label: 'Heron Flight', btn: '🦅 FLIGHT' },
  { id: 'walk',   label: 'Walk',         btn: '🚶 WALK' },
];

// ---------------------------------------------------------------------------
// URL QA params
// ---------------------------------------------------------------------------
const params = new URLSearchParams(window.location.search);
const qaMode = params.get('qa') === '1';
const qaLoc = params.get('loc');
const qaPlayer = params.get('mode');
const qaSky = params.get('sky');
const qaNoUi = params.get('noui') === '1';
const qaPos = params.get('pos') ? params.get('pos').split(',').map(Number) : null;
const qaLook = params.get('look') ? params.get('look').split(',').map(Number) : null;

// ---------------------------------------------------------------------------
// Loading slide deck
// ---------------------------------------------------------------------------
let slideIdx = 0;
let slideTimer = null;
OPENING_SCENES.forEach((sc, i) => {
  const s = document.createElement('div');
  s.className = `v-slide${i === 0 ? ' is-active' : ''}`;
  const b = document.createElement('div');
  b.className = 'v-bg';
  b.style.backgroundImage = `url('${sc.bg}')`;
  s.appendChild(b);
  loadSlides.appendChild(s);
  const pip = document.createElement('button');
  pip.className = `v-pip${i === 0 ? ' is-active' : ''}`;
  pip.addEventListener('click', () => showSlide(i));
  loadPips.appendChild(pip);
});
function showSlide(i) {
  slideIdx = (i + OPENING_SCENES.length) % OPENING_SCENES.length;
  [...loadSlides.children].forEach((el, k) => el.classList.toggle('is-active', k === slideIdx));
  [...loadPips.children].forEach((el, k) => el.classList.toggle('is-active', k === slideIdx));
  loadSceneTag.textContent = OPENING_SCENES[slideIdx].tag;
}
btnLoadNext.addEventListener('click', () => showSlide(slideIdx + 1));
slideTimer = setInterval(() => showSlide(slideIdx + 1), 4600);

// ---------------------------------------------------------------------------
// Three.js Setup
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.background = new THREE.Color(TIME_PRESETS[0].sky);
scene.fog = new THREE.FogExp2(TIME_PRESETS[0].fog, TIME_PRESETS[0].fogD);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.5, 4500);
const hemi = new THREE.HemisphereLight(TIME_PRESETS[0].hemiSky, TIME_PRESETS[0].hemiGnd, TIME_PRESETS[0].hemiI);
scene.add(hemi);
const sun = new THREE.DirectionalLight(TIME_PRESETS[0].sunCol, TIME_PRESETS[0].sunI);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -220; sun.shadow.camera.right = 220;
sun.shadow.camera.top = 220; sun.shadow.camera.bottom = -220;
sun.shadow.camera.near = 20; sun.shadow.camera.far = 900;
sun.shadow.bias = -0.0005;
scene.add(sun);
scene.add(sun.target);

// Distant soft horizon skirt kept far below min IGN DEM (-4.0m) + outer ring so zero ponds are ever hidden!
const skirtGeo = new THREE.CircleGeometry(3600, 48);
skirtGeo.rotateX(-Math.PI * 0.5);
const skirtMat = new THREE.MeshStandardMaterial({ color: 0x5c7d48, roughness: 0.96 });
const skirt = new THREE.Mesh(skirtGeo, skirtMat);
skirt.position.y = -6.5;
skirt.receiveShadow = true;
scene.add(skirt);
const waterTimeU = { value: 0 };

// Soft procedural clouds
const cloudGroup = new THREE.Group();
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
for (let i = 0; i < 24; i++) {
  const cg = new THREE.Group();
  const puffs = 3 + (i % 3);
  for (let p = 0; p < puffs; p++) {
    const sm = new THREE.Mesh(new THREE.SphereGeometry(22 + (p % 2) * 14, 10, 8), cloudMat);
    sm.position.set((p - 1.5) * 28, (p % 2) * 8, (p % 3) * 6);
    sm.scale.set(1.6, 0.52, 1.15);
    cg.add(sm);
  }
  cg.position.set((Math.random() - 0.5) * 2200, 210 + Math.random() * 80, (Math.random() - 0.5) * 2800);
  cloudGroup.add(cg);
}
scene.add(cloudGroup);

// Rain particle layer
const rainGeo = new THREE.BufferGeometry();
const rainCnt = 900;
const rainPos = new Float32Array(rainCnt * 3);
for (let i = 0; i < rainCnt; i++) {
  rainPos[i * 3] = (Math.random() - 0.5) * 120;
  rainPos[i * 3 + 1] = Math.random() * 55;
  rainPos[i * 3 + 2] = (Math.random() - 0.5) * 120;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainPoints = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xd0e4f6, size: 0.25, transparent: true, opacity: 0.6 }));
rainPoints.visible = false;
scene.add(rainPoints);

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
let state = 'loading'; // 'loading' | 'title' | 'playing'
let walkData = null, roadNet = null, dem = null, physics = null, wildlife = null;
let modeIdx = 0, timeIdx = 0, weatherIdx = 0, sfxOn = true;
let selectedLm = null;
let discovered = new Set();
let mapStyle = 'ign';
let imgIgn = new Image(), imgAerial = new Image();
imgIgn.src = './assets/maps/minimap_ign.jpg';
imgAerial.src = './assets/maps/minimap_aerial_stylized.jpg';

const playerPos = new THREE.Vector3(48, 12, 622);
let playerYaw = -0.65;
let playerSpeed = 0;
let walkVelY = 0;
let camYaw = -0.65, camPitch = 0.28, camDist = 16;
let mouseLock = false, isDrag = false, lx = 0, ly = 0;
const keys = {};
let car2cv = null;
let audioCtx = null;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function setProgress(pct, msg) {
  loadBar.style.width = `${Math.round(pct)}%`;
  loadStatus.textContent = msg;
}
function showToast(t, s) {
  toastTitle.textContent = t; toastSub.textContent = s;
  toastBanner.classList.remove('hidden');
  clearTimeout(showToast._tm);
  showToast._tm = setTimeout(() => toastBanner.classList.add('hidden'), 3200);
}
function applyTime(idx) {
  timeIdx = (idx + TIME_PRESETS.length) % TIME_PRESETS.length;
  const p = TIME_PRESETS[timeIdx], w = WEATHER_PRESETS[weatherIdx];
  scene.background.setHex(p.sky);
  scene.fog.color.setHex(p.fog);
  scene.fog.density = p.fogD * w.fogMul;
  sun.color.setHex(p.sunCol); sun.intensity = p.sunI;
  hemi.color.setHex(p.hemiSky); hemi.groundColor.setHex(p.hemiGnd); hemi.intensity = p.hemiI;
  renderer.toneMappingExposure = p.exp;
  cloudMat.opacity = p.id === 'night' ? 0.16 : 0.78;
  btnTime.textContent = p.label;
  startTimeLabel.textContent = p.short;
}
function applyWeather(idx) {
  weatherIdx = (idx + WEATHER_PRESETS.length) % WEATHER_PRESETS.length;
  const w = WEATHER_PRESETS[weatherIdx], p = TIME_PRESETS[timeIdx];
  scene.fog.density = p.fogD * w.fogMul;
  rainPoints.visible = !!w.rain;
  btnWeather.textContent = w.label;
  startWeatherLabel.textContent = w.short;
}
function applyMode(idx) {
  modeIdx = (idx + MODES.length) % MODES.length;
  const m = MODES[modeIdx];
  btnMode.textContent = m.btn;
  startPlayerLabel.textContent = m.label;
  if (car2cv) car2cv.visible = (m.id === '2cv');
  if (m.id === 'flight') {
    camDist = 24; camPitch = 0.35;
    playerPos.y = Math.max(playerPos.y, physics.getSurfaceY(playerPos.x, playerPos.z, true) + 28);
  } else if (m.id === 'walk') {
    camDist = 5.5; camPitch = 0.14;
    playerPos.y = physics.getSurfaceY(playerPos.x, playerPos.z, true);
  } else {
    camDist = 11.5; camPitch = 0.24;
    playerPos.y = physics.getSurfaceY(playerPos.x, playerPos.z, true) + 0.12;
  }
  updateControlsUI();
}
function updateControlsUI() {
  const m = MODES[modeIdx].id;
  const rows = m === 'flight'
    ? [['WASD', 'Fly'], ['Space / Q', 'Up'], ['C / Ctrl', 'Down'], ['Shift', 'Turbo'], ['V', 'Switch Mode'], ['T / B', 'Sky / Weather'], ['F', 'Free Look']]
    : m === 'walk'
    ? [['WASD', 'Walk'], ['Shift', 'Sprint'], ['Space', 'Jump'], ['V', 'Switch Mode'], ['T / B', 'Sky / Weather'], ['F', 'Free Look']]
    : [['W / S', 'Drive / Reverse'], ['A / D', 'Steer'], ['Shift', 'Cruise Boost'], ['R', '2CV Horn'], ['V', 'Switch Mode'], ['T / B', 'Sky / Weather'], ['F', 'Free Look']];
  pcControlsList.innerHTML = rows.map(([k, d]) =>
    `<div class="pc-ctrl-row"><span class="pc-ctrl-keys"><kbd>${k}</kbd></span><span class="pc-ctrl-desc">${d}</span></div>`
  ).join('');
}
function playHorn() {
  if (!sfxOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const o1 = audioCtx.createOscillator(), o2 = audioCtx.createOscillator(), g = audioCtx.createGain();
    o1.type = 'sawtooth'; o2.type = 'triangle';
    o1.frequency.value = 392; o2.frequency.value = 493;
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.36);
    o1.connect(g); o2.connect(g); g.connect(audioCtx.destination);
    o1.start(); o2.start(); o1.stop(audioCtx.currentTime + 0.37); o2.stop(audioCtx.currentTime + 0.37);
  } catch (_) {}
}
function jumpToLandmark(lm) {
  if (!lm || !physics) return;
  selectedLm = lm;
  const x = lm.pos[0], z = lm.pos[2];
  const y = physics.getSurfaceY(x, z, true);
  playerPos.set(x, MODES[modeIdx].id === 'flight' ? y + 32 : y + 0.14, z);
  playerYaw = lm.yaw || 0;
  camYaw = playerYaw;
  startPlaceLabel.textContent = lm.title.split('&')[0].trim();
  if (!discovered.has(lm.id)) {
    discovered.add(lm.id);
    scorePill.textContent = `📍 ${discovered.size} / ${walkData.landmarks.length} Landmarks`;
    if (state === 'playing') showToast('LANDMARK DISCOVERED', lm.title);
  }
}

// ---------------------------------------------------------------------------
// Minimaps
// ---------------------------------------------------------------------------
function drawMinimap() {
  if (!walkData) return;
  const b = walkData.bounds;
  const img = mapStyle === 'ign' ? imgIgn : imgAerial;
  const cw = minimapCanvas.width, ch = minimapCanvas.height;
  minimapCtx.fillStyle = '#1b2c1d';
  minimapCtx.fillRect(0, 0, cw, ch);
  if (img.complete && img.naturalWidth > 0) {
    const ww = b.x_max - b.x_min, hh = b.z_max - b.z_min;
    const fx = (playerPos.x - b.x_min) / ww;
    const fy = (playerPos.z - b.z_min) / hh;
    const sw = img.naturalWidth * 0.42, sh = sw * (ch / cw);
    const sx = Math.max(0, Math.min(img.naturalWidth - sw, fx * img.naturalWidth - sw * 0.5));
    const sy = Math.max(0, Math.min(img.naturalHeight - sh, fy * img.naturalHeight - sh * 0.5));
    minimapCtx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    const px = ((fx * img.naturalWidth - sx) / sw) * cw;
    const py = ((fy * img.naturalHeight - sy) / sh) * ch;
    minimapCtx.fillStyle = '#e04f3e';
    minimapCtx.beginPath(); minimapCtx.arc(px, py, 5, 0, Math.PI * 2); minimapCtx.fill();
    minimapCtx.strokeStyle = '#fff'; minimapCtx.lineWidth = 2; minimapCtx.stroke();
  }
  // Nearest landmark label
  let best = null, bd = 1e9;
  for (const lm of walkData.landmarks) {
    const d = Math.hypot(playerPos.x - lm.pos[0], playerPos.z - lm.pos[2]);
    if (d < bd) { bd = d; best = lm; }
  }
  if (best) {
    minimapLocText.textContent = best.title.toUpperCase().slice(0, 22);
    if (state === 'playing' && bd < best.radius && !discovered.has(best.id)) {
      discovered.add(best.id);
      scorePill.textContent = `📍 ${discovered.size} / ${walkData.landmarks.length} Landmarks`;
      showToast('DISCOVERED!', best.title);
    }
  }
}

let bigRect = null;
function drawBigMap() {
  if (!walkData) return;
  const wrap = bigmapCanvas.parentElement;
  const cw = wrap.clientWidth, ch = wrap.clientHeight;
  bigmapCanvas.width = cw; bigmapCanvas.height = ch;
  bigmapCtx.fillStyle = '#0e1710'; bigmapCtx.fillRect(0, 0, cw, ch);
  const b = walkData.bounds;
  const ww = b.x_max - b.x_min, hh = b.z_max - b.z_min;
  const sc = Math.min(cw / ww, ch / hh);
  const rw = ww * sc, rh = hh * sc;
  const ox = (cw - rw) * 0.5, oy = (ch - rh) * 0.5;
  bigRect = { ox, oy, rw, rh };
  const img = mapStyle === 'ign' ? imgIgn : imgAerial;
  if (img.complete && img.naturalWidth > 0) bigmapCtx.drawImage(img, ox, oy, rw, rh);
  for (const lm of walkData.landmarks) {
    const lx = ox + ((lm.pos[0] - b.x_min) / ww) * rw;
    const ly = oy + ((lm.pos[2] - b.z_min) / hh) * rh;
    bigmapCtx.fillStyle = discovered.has(lm.id) ? '#4ade80' : '#f2be5c';
    bigmapCtx.beginPath(); bigmapCtx.arc(lx, ly, 5, 0, Math.PI * 2); bigmapCtx.fill();
    bigmapCtx.strokeStyle = '#142016'; bigmapCtx.lineWidth = 1.5; bigmapCtx.stroke();
    bigmapCtx.font = 'bold 11px Outfit, sans-serif';
    const tw = bigmapCtx.measureText(lm.title).width;
    const tx = Math.min(cw - tw - 10, lx + 8);
    bigmapCtx.fillStyle = 'rgba(14,22,15,0.82)'; bigmapCtx.fillRect(tx - 3, ly - 8, tw + 6, 16);
    bigmapCtx.fillStyle = '#fff'; bigmapCtx.fillText(lm.title, tx, ly + 4);
  }
  const px = ox + ((playerPos.x - b.x_min) / ww) * rw;
  const py = oy + ((playerPos.z - b.z_min) / hh) * rh;
  bigmapCtx.fillStyle = '#ef4444'; bigmapCtx.beginPath(); bigmapCtx.arc(px, py, 6, 0, Math.PI * 2); bigmapCtx.fill();
  bigmapCtx.strokeStyle = '#fff'; bigmapCtx.lineWidth = 2; bigmapCtx.stroke();
}

// ---------------------------------------------------------------------------
// Load World
// ---------------------------------------------------------------------------
async function boot() {
  setProgress(8, 'Loading IGN BD TOPO V3 vectors & DEM…');
  const [wd, rn, dm] = await Promise.all([
    fetch('./data/walk_data.json').then((r) => r.json()),
    fetch('./data/road_network_ssot.json').then((r) => r.json()),
    fetch('./data/terrain_height.json').then((r) => r.json()),
  ]);
  walkData = wd; roadNet = rn; dem = dm;
  physics = new VilliersPhysics(walkData, dem);

  // Build Landmark drawer cards
  placesList.innerHTML = walkData.landmarks.map((lm) =>
    `<button class="place-card" data-id="${lm.id}"><strong>${lm.title}</strong><span>${lm.subtitle}</span></button>`
  ).join('');
  placesList.querySelectorAll('.place-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lm = walkData.landmarks.find((l) => l.id === btn.dataset.id);
      if (lm) { jumpToLandmark(lm); placesDrawer.classList.add('hidden'); }
    });
  });

  setProgress(22, 'Generating AI-textured terrain splatmap shader…');
  const splatMat = await createTerrainSplatMaterial(maxAniso);
  const loader = new GLTFLoader();

  // Load all 6 Blender GLB tiles
  for (let i = 0; i < walkData.tiles.length; i++) {
    const t = walkData.tiles[i];
    setProgress(26 + (i / walkData.tiles.length) * 44, `Loading ${t.name}…`);
    const gltf = await new Promise((res) => loader.load(t.url, res, undefined, (err) => { console.warn('Tile error', t.id, err); res(null); }));
    if (!gltf) continue;
    gltf.scene.traverse((ch) => {
      if (!ch.isMesh) return;
      const nm = (ch.name || '').toLowerCase();
      if (nm.includes('terrain')) {
        ch.material = splatMat;
        ch.receiveShadow = true;
        ch.castShadow = false;
      } else if (nm.includes('water')) {
        const wMat = new THREE.MeshPhysicalMaterial({
          color: 0x2a6c82, roughness: 0.08, metalness: 0.16, clearcoat: 0.9, reflectivity: 0.92,
        });
        wMat.onBeforeCompile = (sh) => {
          sh.uniforms.uWaterT = waterTimeU;
          sh.vertexShader = 'uniform float uWaterT;\nvarying vec3 vWPWat;\n' + sh.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvWPWat = (modelMatrix * vec4(transformed, 1.0)).xyz;\ntransformed.y += sin(vWPWat.x * 0.25 + uWaterT * 1.4) * 0.025 + cos(vWPWat.z * 0.31 - uWaterT * 1.1) * 0.02;'
          );
          sh.fragmentShader = 'uniform float uWaterT;\nvarying vec3 vWPWat;\n' + sh.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             float rip = 0.5 + 0.5 * sin(vWPWat.x * 0.72 + uWaterT * 1.8) * cos(vWPWat.z * 0.65 - uWaterT * 1.3);
             float rip2 = 0.5 + 0.5 * sin((vWPWat.x + vWPWat.z) * 1.15 - uWaterT * 2.1);
             diffuseColor.rgb = mix(diffuseColor.rgb * 0.86, vec3(0.28, 0.56, 0.68), 0.18 * rip + 0.10 * rip2);`
          );
        };
        wMat.customProgramCacheKey = () => 'villiers_water_shimmer_v1';
        ch.material = wMat;
        ch.receiveShadow = true;
      } else {
        ch.castShadow = !nm.includes('road') && !nm.includes('sidewalk') && !nm.includes('marking');
        ch.receiveShadow = true;
        tuneBuildingMaterial(ch.material, maxAniso);
      }
    });
    scene.add(gltf.scene);
  }

  // Load player Citroën 2CV (shared from /domaine/)
  setProgress(74, 'Warming up the cream Citroën 2CV…');
  const twoCvGltf = await new Promise((res) => loader.load('../domaine/assets/models/car_2cv.glb', res, undefined, () => res(null)));
  if (twoCvGltf) {
    car2cv = twoCvGltf.scene;
    car2cv.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    scene.add(car2cv);
  }

  // Load living ecosystem (trees, props, cars, tractors, people, cyclists, animals, birds, grass!)
  wildlife = new VilliersWildlife(scene, loader, walkData, roadNet, physics);
  await wildlife.loadAll((msg) => setProgress(82, msg));

  // Initial location
  const startLm = (qaLoc && walkData.landmarks.find((l) => l.id === qaLoc)) || walkData.landmarks[0];
  jumpToLandmark(startLm);
  if (qaSky) {
    const ti = TIME_PRESETS.findIndex((p) => p.id === qaSky);
    if (ti >= 0) applyTime(ti);
  }
  if (qaPlayer) {
    const mi = MODES.findIndex((m) => m.id === qaPlayer);
    if (mi >= 0) applyMode(mi);
  } else {
    applyMode(0);
  }
  updateControlsUI();

  setProgress(100, 'Ready!');
  clearInterval(slideTimer);

  if (qaMode) {
    bgDeck.classList.add('hidden');
    loadingScreen.classList.add('hidden');
    titleScreen.classList.add('hidden');
    state = 'playing';
    if (!qaNoUi) hud.classList.remove('hidden');
  } else {
    setTimeout(() => {
      bgDeck.classList.add('hidden');
      loadingScreen.classList.add('hidden');
      titleScreen.classList.remove('hidden');
      state = 'title';
    }, 350);
  }

  // Start render loop
  const clock = new THREE.Clock();
  let lastMapTs = 0;
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.elapsedTime;

    if (wildlife) wildlife.update(dt, elapsed);
    waterTimeU.value = elapsed;

    // Subtle cloud drift
    cloudGroup.children.forEach((c, idx) => {
      c.position.x += dt * (2.0 + (idx % 3) * 0.8);
      if (c.position.x > 1300) c.position.x = -1300;
    });

    if (rainPoints.visible) {
      rainPoints.position.set(playerPos.x, playerPos.y, playerPos.z);
      const arr = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCnt; i++) {
        arr[i * 3 + 1] -= dt * 36;
        if (arr[i * 3 + 1] < -4) arr[i * 3 + 1] = 50;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    if (qaMode && qaPos && qaPos.length === 3) {
      camera.position.set(qaPos[0], qaPos[1], qaPos[2]);
      if (qaLook && qaLook.length === 3) camera.lookAt(qaLook[0], qaLook[1], qaLook[2]);
      sun.position.set(qaPos[0] + 180, qaPos[1] + 180, qaPos[2] + 110);
      sun.target.position.set(qaPos[0], 10, qaPos[2]);
      drawMinimap();
      renderer.render(scene, camera);
      return;
    }

    if (state === 'title') {
      const a = elapsed * 0.10 + 2.15;
      const fx = 50.0, fy = physics.getSurfaceY(50.0, 610.0, true) + 4.5, fz = 606.0;
      camera.position.set(fx + Math.cos(a) * 56, fy + 22, fz + Math.sin(a) * 56);
      camera.lookAt(fx, fy, fz);
      sun.position.set(fx + 180, fy + 160, fz + 110);
      sun.target.position.set(fx, fy, fz);
      if (car2cv) { car2cv.position.set(playerPos.x, physics.getTerrainY(playerPos.x, playerPos.z) + 0.14, playerPos.z); car2cv.rotation.y = playerYaw; }
    } else if (state === 'playing') {
      const m = MODES[modeIdx].id;
      const shift = keys.ShiftLeft || keys.ShiftRight;
      if (m === '2cv') {
        const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
        const turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
        const maxSpd = shift ? 24.0 : 14.5;
        playerSpeed += (fwd * maxSpd - playerSpeed) * Math.min(1, dt * 3.5);
        if (Math.abs(playerSpeed) > 0.4) {
          playerYaw += turn * dt * 1.9 * Math.sign(playerSpeed);
          camYaw += turn * dt * 1.2 * Math.sign(playerSpeed);
        }
        playerPos.x -= Math.sin(playerYaw) * playerSpeed * dt;
        playerPos.z -= Math.cos(playerYaw) * playerSpeed * dt;
        physics.resolveBuildingCollision(playerPos, 1.8);
        playerPos.y = physics.getSurfaceY(playerPos.x, playerPos.z, false) + 0.14;
        if (car2cv) {
          car2cv.position.copy(playerPos);
          car2cv.rotation.y = playerYaw;
          car2cv.rotation.z = -turn * Math.min(0.08, Math.abs(playerSpeed) * 0.005);
        }
      } else if (m === 'flight') {
        const spd = shift ? 75.0 : 32.0;
        const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
        const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
        if (keys.KeyW || keys.ArrowUp) { playerPos.x += fx * spd * dt; playerPos.z += fz * spd * dt; }
        if (keys.KeyS || keys.ArrowDown) { playerPos.x -= fx * spd * dt; playerPos.z -= fz * spd * dt; }
        if (keys.KeyD || keys.ArrowRight) { playerPos.x += rx * spd * dt; playerPos.z += rz * spd * dt; }
        if (keys.KeyA || keys.ArrowLeft) { playerPos.x -= rx * spd * dt; playerPos.z -= rz * spd * dt; }
        if (keys.Space || keys.KeyQ) playerPos.y += spd * 0.7 * dt;
        if (keys.KeyC || keys.ControlLeft) playerPos.y -= spd * 0.7 * dt;
        playerPos.y = Math.max(physics.getSurfaceY(playerPos.x, playerPos.z, true) + 3.0, Math.min(340, playerPos.y));
      } else {
        const spd = shift ? 9.5 : 4.8;
        const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
        const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
        if (keys.KeyW || keys.ArrowUp) { playerPos.x += fx * spd * dt; playerPos.z += fz * spd * dt; }
        if (keys.KeyS || keys.ArrowDown) { playerPos.x -= fx * spd * dt; playerPos.z -= fz * spd * dt; }
        if (keys.KeyD || keys.ArrowRight) { playerPos.x += rx * spd * dt; playerPos.z += rz * spd * dt; }
        if (keys.KeyA || keys.ArrowLeft) { playerPos.x -= rx * spd * dt; playerPos.z -= rz * spd * dt; }
        physics.resolveBuildingCollision(playerPos, 0.8);
        const gY = physics.getSurfaceY(playerPos.x, playerPos.z, false) + 0.14;
        if (keys.Space && playerPos.y <= gY + 0.05) walkVelY = 6.2;
        walkVelY -= 16.0 * dt;
        playerPos.y += walkVelY * dt;
        if (playerPos.y < gY) { playerPos.y = gY; walkVelY = 0; }
      }

      // Clamp to corridor bounds + margin
      const b = walkData.bounds;
      playerPos.x = Math.max(b.x_min - 35, Math.min(b.x_max + 35, playerPos.x));
      playerPos.z = Math.max(b.z_min - 35, Math.min(b.z_max + 35, playerPos.z));

      const targetY = playerPos.y + (m === 'walk' ? 1.65 : (m === '2cv' ? 1.7 : 0));
      const cx = playerPos.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
      const cy = targetY + Math.sin(camPitch) * camDist;
      const cz = playerPos.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
      camera.position.set(cx, Math.max(physics.getSurfaceY(cx, cz, true) + 1.2, cy), cz);
      camera.lookAt(playerPos.x, targetY, playerPos.z);

      sun.position.set(playerPos.x + 170, playerPos.y + 180, playerPos.z + 110);
      sun.target.position.copy(playerPos);

      const now = performance.now();
      if (now - lastMapTs > 120) { lastMapTs = now; drawMinimap(); }
    }

    renderer.render(scene, camera);
  }
  animate();
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
btnPlay.addEventListener('click', () => {
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  state = 'playing';
  showToast('BIENVENUE À VILLIERS-CHARLEMAGNE', 'Drive [WASD], Horn [R], Switch Mode [V], Map bottom-left');
});
btnStartPlayer.addEventListener('click', () => applyMode(modeIdx + 1));
btnStartPlaces.addEventListener('click', () => {
  const i = Math.max(0, walkData.landmarks.findIndex((l) => selectedLm && l.id === selectedLm.id));
  jumpToLandmark(walkData.landmarks[(i + 1) % walkData.landmarks.length]);
});
btnPlacesList.addEventListener('click', () => placesDrawer.classList.remove('hidden'));
btnTitleList.addEventListener('click', () => placesDrawer.classList.remove('hidden'));
btnClosePlaces.addEventListener('click', () => placesDrawer.classList.add('hidden'));
btnStartTime.addEventListener('click', () => applyTime(timeIdx + 1));
btnStartWeather.addEventListener('click', () => applyWeather(weatherIdx + 1));
btnStartSfx.addEventListener('click', () => { sfxOn = !sfxOn; startSfxLabel.textContent = sfxOn ? 'On' : 'Off'; });
btnTitleEnter.addEventListener('click', () => btnPlay.click());
btnTitleOpt.addEventListener('click', () => btnStartPlaces.click());

btnMode.addEventListener('click', () => applyMode(modeIdx + 1));
btnTime.addEventListener('click', () => applyTime(timeIdx + 1));
btnWeather.addEventListener('click', () => applyWeather(weatherIdx + 1));
btnBackTitle.addEventListener('click', () => { hud.classList.add('hidden'); titleScreen.classList.remove('hidden'); state = 'title'; });
btnToggleControls.addEventListener('click', () => pcControls.classList.toggle('collapsed'));
btnMouseLock.addEventListener('click', () => {
  mouseLock = !mouseLock;
  btnMouseLock.classList.toggle('active', mouseLock);
  btnMouseLock.textContent = mouseLock ? '🔒 LOCKED' : '🔓 FREE LOOK';
  document.body.classList.toggle('mouse-locked', mouseLock);
});

minimapWrap.addEventListener('click', () => { bigmapModal.classList.remove('hidden'); drawBigMap(); });
btnCloseBigmap.addEventListener('click', () => bigmapModal.classList.add('hidden'));
btnBigmapStyle.addEventListener('click', () => {
  mapStyle = mapStyle === 'ign' ? 'aerial' : 'ign';
  btnBigmapStyle.textContent = mapStyle.toUpperCase();
  drawBigMap(); drawMinimap();
});
bigmapCanvas.addEventListener('click', (e) => {
  if (!bigRect || !walkData) return;
  const r = bigmapCanvas.getBoundingClientRect();
  const fx = (e.clientX - r.left - bigRect.ox) / bigRect.rw;
  const fy = (e.clientY - r.top - bigRect.oy) / bigRect.rh;
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return;
  const b = walkData.bounds;
  playerPos.x = b.x_min + fx * (b.x_max - b.x_min);
  playerPos.z = b.z_min + fy * (b.z_max - b.z_min);
  playerPos.y = physics.getSurfaceY(playerPos.x, playerPos.z, true) + (MODES[modeIdx].id === 'flight' ? 30 : 0.14);
  bigmapModal.classList.add('hidden');
});

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (state === 'playing') {
    if (e.code === 'KeyV') applyMode(modeIdx + 1);
    else if (e.code === 'KeyT') applyTime(timeIdx + 1);
    else if (e.code === 'KeyB') applyWeather(weatherIdx + 1);
    else if (e.code === 'KeyR') playHorn();
    else if (e.code === 'KeyH') pcControls.classList.toggle('collapsed');
    else if (e.code === 'KeyL') placesDrawer.classList.toggle('hidden');
    else if (e.code === 'KeyF') btnMouseLock.click();
    else if (e.code === 'Escape') { placesDrawer.classList.add('hidden'); bigmapModal.classList.add('hidden'); }
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

canvas.addEventListener('mousedown', (e) => { isDrag = true; lx = e.clientX; ly = e.clientY; });
window.addEventListener('mouseup', () => { isDrag = false; });
window.addEventListener('mousemove', (e) => {
  if (state !== 'playing') return;
  if (!isDrag && !mouseLock) return;
  const dx = e.clientX - lx, dy = e.clientY - ly;
  lx = e.clientX; ly = e.clientY;
  camYaw -= dx * 0.005;
  camPitch = Math.max(0.05, Math.min(1.25, camPitch + dy * 0.004));
});
canvas.addEventListener('wheel', (e) => {
  camDist = Math.max(3.5, Math.min(180, camDist + e.deltaY * 0.04));
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

boot();
