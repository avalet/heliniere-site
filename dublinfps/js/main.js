import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BattlefieldAudio } from './audio.js';
import { BattlefieldWeaponSystem, BF_WEAPONS, WEAPON_ORDER } from './fps_weapons.js';
import { BattlefieldFPSPlayer, STANCES } from './fps_player.js';
import {
  FULL_D4_TILES,
  BORDER_VISTA_TILES,
  DUBLIN4_LANDMARK_IDS,
  DUBLIN4_POLYGON,
  isInsideDublin4,
  Dublin4PerimeterBuilder,
} from './dublin4_lock.js';
import { DublinCrowdManager } from './npcs.js';
import { CityStreamingManager } from './streaming.js';
import { DublinPhysicsWorld } from './physics.js';
import { BreakableTreeManager } from './trees.js';
import { DublinCityDetails } from './details.js';
import { DublinRoadDetails } from './roads.js';
import { DublinWaterManager } from './water.js';
import { DublinCloudManager } from './clouds.js';
import { DublinAtmosphere } from './atmosphere.js';
import { DublinPostFX } from './postfx.js';
import { enhanceCityMaterial } from './materials.js';
import { DublinSemanticMap } from './semantic_map.js';
import { DublinGrassField } from './grass.js';
import { DublinParksManager } from './parks.js';
import { DublinOcclusionCuller } from './occlusion.js';
import { Dublin4StreetRealism } from './street_realism.js';

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------
const canvas = document.getElementById('game-canvas');
const loadingScreen = document.getElementById('loading-screen');
const loadBar = document.getElementById('load-bar');
const loadPct = document.getElementById('load-pct');
const loadStatus = document.getElementById('load-status');
const titleScreen = document.getElementById('title-screen');
const btnDeploy = document.getElementById('btn-deploy');
const btnMenuSpawn = document.getElementById('btn-menu-spawn');
const menuSpawnLabel = document.getElementById('menu-spawn-label');
const btnMenuList = document.getElementById('btn-menu-list');
const btnMenuWeapon = document.getElementById('btn-menu-weapon');
const menuWeaponLabel = document.getElementById('menu-weapon-label');
const btnMenuSky = document.getElementById('btn-menu-sky');
const menuSkyLabel = document.getElementById('menu-sky-label');
const btnMenuWeather = document.getElementById('btn-menu-weather');
const menuWeatherLabel = document.getElementById('menu-weather-label');
const btnMenuAudio = document.getElementById('btn-menu-audio');
const menuAudioLabel = document.getElementById('menu-audio-label');

const hud = document.getElementById('hud');
const boundaryVignette = document.getElementById('boundary-vignette');
const boundaryWarning = document.getElementById('boundary-warning');
const scopeOverlay = document.getElementById('scope-overlay');
const crosshair = document.getElementById('crosshair');
const compassStrip = document.getElementById('compass-strip');
const sectorLabel = document.getElementById('sector-label');
const streamChip = document.getElementById('stream-chip');
const toastEl = document.getElementById('toast');
const toastTitle = document.getElementById('toast-title');
const toastSub = document.getElementById('toast-sub');

const btnHudSky = document.getElementById('btn-hud-sky');
const btnHudWeather = document.getElementById('btn-hud-weather');
const btnHudMap = document.getElementById('btn-hud-map');
const btnHudMenu = document.getElementById('btn-hud-menu');

const pcControls = document.getElementById('pc-controls');
const btnToggleCtrl = document.getElementById('btn-toggle-ctrl');
const hudStance = document.getElementById('hud-stance');
const hudFireMode = document.getElementById('hud-fire-mode');
const hudReloadFlag = document.getElementById('hud-reload-flag');
const hudMag = document.getElementById('hud-mag');
const hudReserve = document.getElementById('hud-reserve');
const hudWeaponName = document.getElementById('hud-weapon-name');
const loadoutBtns = [...document.querySelectorAll('.bf-slot')];

const touchUi = document.getElementById('touch-ui');
const joyZone = document.getElementById('joy-zone');
const joyKnob = document.getElementById('joy-knob');
const mobWeaponCode = document.getElementById('mob-weapon-code');
const mobMag = document.getElementById('mob-mag');
const mobReserve = document.getElementById('mob-reserve');
const tStance = document.getElementById('t-stance');
const tAim = document.getElementById('t-aim');
const tJump = document.getElementById('t-jump');
const tReload = document.getElementById('t-reload');
const tFire = document.getElementById('t-fire');
const tWeapon = document.getElementById('t-weapon');

const minimapWrap = document.getElementById('minimap-wrap');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const spawnDrawer = document.getElementById('spawn-drawer');
const spawnList = document.getElementById('spawn-list');
const btnCloseSpawn = document.getElementById('btn-close-spawn');
const bigmapModal = document.getElementById('bigmap-modal');
const bigmapCanvas = document.getElementById('bigmap-canvas');
const bigmapCtx = bigmapCanvas.getContext('2d');
const btnBigmapStyle = document.getElementById('btn-bigmap-style');
const btnCloseBigmap = document.getElementById('btn-close-bigmap');
const bigmapHint = document.getElementById('bigmap-hint');

// ---------------------------------------------------------------------------
// Presets (Default: Crisp Photorealistic Daylight + Cloudy Irish Sky)
// ---------------------------------------------------------------------------
const TIME_PRESETS = [
  {
    id: 'morning', label: 'Daylight', short: 'SUN',
    sky: 0x569ce0, fog: 0x8cb8dc, fogDensity: 0.00032,
    sunColor: 0xfff0d4, sunIntensity: 3.15, sunPos: [210, 145, -135],
    hemiSky: 0xa3b8d0, hemiGround: 0x5e554a, hemiIntensity: 0.68,
    exposure: 0.98, emissiveBoost: 0.45, stalkBoost: 1.15, windowGlow: 0.04, nightSkyOpacity: 0.0, waterColor: 0x0a3246,
  },
  {
    id: 'bluehour', label: 'Blue Hour', short: 'BLU',
    sky: 0x16386b, fog: 0x1f3f6b, fogDensity: 0.00044,
    sunColor: 0x6ea4e8, sunIntensity: 1.25, sunPos: [-190, 62, 120],
    hemiSky: 0x4f78b8, hemiGround: 0x24201c, hemiIntensity: 0.68,
    exposure: 1.12, emissiveBoost: 1.85, stalkBoost: 1.55, windowGlow: 0.88, nightSkyOpacity: 0.62, waterColor: 0x061628,
  },
  {
    id: 'overcast', label: 'Overcast', short: 'OVC',
    sky: 0x90a0b0, fog: 0x92a0ae, fogDensity: 0.00050,
    sunColor: 0xdce6f0, sunIntensity: 1.25, sunPos: [110, 210, 90],
    hemiSky: 0xbac7d4, hemiGround: 0x4c5055, hemiIntensity: 1.05,
    exposure: 0.98, emissiveBoost: 0.95, stalkBoost: 1.4, windowGlow: 0.24, nightSkyOpacity: 0.0, waterColor: 0x182b34,
  },
  {
    id: 'golden', label: 'Golden Hour', short: 'GLD',
    sky: 0xd98045, fog: 0xc27c54, fogDensity: 0.00040,
    sunColor: 0xff9b48, sunIntensity: 3.45, sunPos: [-260, 58, 130],
    hemiSky: 0x8a86a0, hemiGround: 0x3a2c24, hemiIntensity: 0.56,
    exposure: 1.02, emissiveBoost: 1.25, stalkBoost: 1.4, windowGlow: 0.44, nightSkyOpacity: 0.0, waterColor: 0x0a1c26,
  },
  {
    id: 'night', label: 'Night', short: 'NGT',
    sky: 0x051029, fog: 0x0f1f3d, fogDensity: 0.00046,
    sunColor: 0x8fb8f0, sunIntensity: 1.05, sunPos: [-120, 175, 110],
    hemiSky: 0x4b70a8, hemiGround: 0x1a1716, hemiIntensity: 0.62,
    exposure: 1.15, emissiveBoost: 2.1, stalkBoost: 1.45, windowGlow: 1.05, nightSkyOpacity: 1.0, waterColor: 0x030b14,
  },
];

const WEATHER_PRESETS = [
  { id: 'cloudy', label: 'Cloudy', short: 'CLD', snow: false, rain: false, cloudDensity: 0.92, cloudOpacity: 0.88, cloudYOffset: -4, fogMul: 1.0, sunMul: 0.86, windSpeed: 4.4 },
  { id: 'clear', label: 'Clear', short: 'CLR', snow: false, rain: false, cloudDensity: 0.42, cloudOpacity: 0.62, cloudYOffset: 16, fogMul: 0.72, sunMul: 1.10, windSpeed: 2.2 },
  { id: 'rain', label: 'Irish Rain', short: 'RAN', snow: false, rain: true, cloudDensity: 1.0, cloudOpacity: 0.96, cloudYOffset: -12, fogMul: 1.38, sunMul: 0.64, windSpeed: 7.4 },
  { id: 'fog', label: 'Misty Fog', short: 'FOG', snow: false, rain: false, cloudDensity: 1.0, cloudOpacity: 0.86, cloudYOffset: -22, fogMul: 2.15, sunMul: 0.74, windSpeed: 1.8 },
  { id: 'snow', label: 'Snow', short: 'SNW', snow: true, rain: false, cloudDensity: 0.78, cloudOpacity: 0.80, cloudYOffset: 0, fogMul: 1.02, sunMul: 0.92, windSpeed: 3.4 },
];

const urlParams = new URLSearchParams(window.location.search);
const qaMode = urlParams.get('qa') === '1';
const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

// Build Compass Strip DOM once (0..360 repeated for seamless scrolling)
const COMPASS_LABELS = [
  { d: 0, t: 'N', c: true }, { d: 30, t: '30' }, { d: 60, t: '60' },
  { d: 90, t: 'E', c: true }, { d: 120, t: '120' }, { d: 150, t: '150' },
  { d: 180, t: 'S', c: true }, { d: 210, t: '210' }, { d: 240, t: '240' },
  { d: 270, t: 'W', c: true }, { d: 300, t: '300' }, { d: 330, t: '330' },
];
if (compassStrip) {
  let html = '';
  for (let rep = -1; rep <= 1; rep++) {
    for (const item of COMPASS_LABELS) {
      html += `<span class="${item.c ? 'card' : ''}">${item.t}</span>`;
    }
  }
  compassStrip.innerHTML = html;
}

// ---------------------------------------------------------------------------
// Three.js Engine
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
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

// Main world camera: near=0.35 for razor-sharp street Z precision, far=8500 for mountains & sea
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.35, 8500);
const hemiLight = new THREE.HemisphereLight(0xa3b8d0, 0x5e554a, 0.68);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff0d4, 3.15);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(isTouchDevice ? 1024 : 2048, isTouchDevice ? 1024 : 2048);
sunLight.shadow.camera.near = 14;
sunLight.shadow.camera.far = 360;
const shadowHalf = 68; // Tight FPS shadow frustum for ultra-crisp street-level shadows!
sunLight.shadow.camera.left = -shadowHalf;
sunLight.shadow.camera.right = shadowHalf;
sunLight.shadow.camera.top = shadowHalf;
sunLight.shadow.camera.bottom = -shadowHalf;
sunLight.shadow.bias = -0.00042;
sunLight.shadow.normalBias = 0.045;
scene.add(sunLight);
scene.add(sunLight.target);

const atmosphere = new DublinAtmosphere(scene, renderer);
const postfx = new DublinPostFX(renderer, scene, camera);
const audio = new BattlefieldAudio();
const weapons = new BattlefieldWeaponSystem(scene, camera, audio);
weapons.resize(window.innerWidth, window.innerHeight);
const semanticMap = new DublinSemanticMap();

let walkData = null;
let d4Landmarks = [];
let selectedSpawnLm = null;
let selectedSpawnIdx = 0;
let physics = null;
let occluder = null;
let streaming = null;
let perimeter = null;
let player = null;
let crowd = null;
let treeMgr = null;
let cityDetails = null;
let roadDetails = null;
let waterMgr = null;
let cloudMgr = null;
let grassField = null;
let parksMgr = null;
let streetRealism = null;

let loadedEmissives = [];
let facadeEmissives = [];
let floodlitEmissives = [];
let stalkEmissives = [];
let waterMaterials = [];

let state = 'loading';
let timeIdx = 0;
let weatherIdx = 0;
let audioOn = true;
let minimapMode = 'sat';
let minimapImgSat = null;
let minimapImgOsm = null;
let bigmapRect = null;
let titleAngle = 0.35;
let lastMinimapTs = 0;
let shadowTick = 0;
let _shadowDirty = true;
let toastTimer = null;
let baseFogDensity = TIME_PRESETS[0].fogDensity;
const _baseFogColor = new THREE.Color(TIME_PRESETS[0].fog);
const _cloudMistCol = new THREE.Color(0xdde8f2);
const _camFwd = new THREE.Vector3();
const _crowdEnvFx = { wetness: 0.28, sprayTint: new THREE.Color(0xc8d8e6) };
const _sprayPale = new THREE.Color(0xdce8f4);
const _shDir = new THREE.Vector3();
const _shRight = new THREE.Vector3();
const _shUp = new THREE.Vector3();
const _shWorldUp = new THREE.Vector3(0, 1, 0);
const _shTarget = new THREE.Vector3();
const _zeroVel = new THREE.Vector3();

// Input state
const keys = {};
let mouseLocked = false;
let isDraggingLook = false;
let lastPX = 0, lastPY = 0;
let joyActive = false, joyId = null, joyVec = { x: 0, y: 0 };
let touchLookId = null, touchLX = 0, touchLY = 0;
let fetchedTileUrls = new Set();

function showToast(title, sub = '') {
  if (!toastEl) return;
  toastTitle.textContent = title;
  toastSub.textContent = sub;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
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

function applyTimeAndWeather(tIdx, wIdx) {
  timeIdx = (tIdx + TIME_PRESETS.length) % TIME_PRESETS.length;
  weatherIdx = (wIdx + WEATHER_PRESETS.length) % WEATHER_PRESETS.length;
  const p = TIME_PRESETS[timeIdx];
  const w = WEATHER_PRESETS[weatherIdx];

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
  const envMap = atmosphere.getEnvMap(p, w);
  scene.environment = envMap;
  if ('environmentIntensity' in scene) scene.environmentIntensity = p.id === 'night' ? 0.65 : 0.85;
  weapons.setEnvironment(envMap);
  weapons.syncLighting(p, w);

  for (const m of loadedEmissives) m.emissiveIntensity = p.emissiveBoost;
  for (const m of facadeEmissives) m.emissiveIntensity = p.windowGlow;
  for (const m of floodlitEmissives) m.emissiveIntensity = p.id === 'night' ? 0.85 : (p.id === 'golden' ? 0.38 : 0.05);
  for (const m of stalkEmissives) m.emissiveIntensity = p.stalkBoost;
  for (const wm of waterMaterials) wm.color.setHex(p.waterColor);
  if (cityDetails) cityDetails.setTimeOfDay(p.id);
  if (streetRealism) streetRealism.setTimeOfDay(p.id);
  if (waterMgr) waterMgr.setTimePreset(p);
  syncWaterToAtmosphere();
  if (cloudMgr) cloudMgr.setTimeAndWeather(p, w);

  if (menuSkyLabel) menuSkyLabel.textContent = p.label;
  if (menuWeatherLabel) menuWeatherLabel.textContent = w.label;
  if (btnHudSky) btnHudSky.textContent = p.short;
  if (btnHudWeather) btnHudWeather.textContent = w.short;
  _shadowDirty = true;
}

function syncShadows(tx, tz, force = false) {
  if (!force && !_shadowDirty) return;
  _shadowDirty = false;
  const p = TIME_PRESETS[timeIdx];
  _shDir.set(p.sunPos[0] * 0.85, p.sunPos[1], p.sunPos[2] * 0.85);
  const sunDist = _shDir.length();
  _shDir.divideScalar(Math.max(sunDist, 0.001));
  _shRight.crossVectors(_shWorldUp, _shDir);
  if (_shRight.lengthSq() < 1e-5) _shRight.set(1, 0, 0);
  else _shRight.normalize();
  _shUp.crossVectors(_shDir, _shRight).normalize();

  const mapSz = sunLight.shadow.mapSize.x || 2048;
  const texelWorld = ((shadowHalf * 2.0) / mapSz) * 4.0;
  _shTarget.set(tx, 6.0, tz);
  const u = Math.round(_shTarget.dot(_shRight) / texelWorld) * texelWorld;
  const v = Math.round(_shTarget.dot(_shUp) / texelWorld) * texelWorld;
  const w = _shTarget.dot(_shDir);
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

function getWorldRaycastTargets() {
  const list = [];
  if (perimeter) list.push(...perimeter.getRaycastTargets());
  if (streetRealism) list.push(...streetRealism.getRaycastTargets());
  if (streaming) {
    for (const ch of streaming.chunks) {
      if (ch.mesh && ch.mesh.visible) list.push(ch.mesh);
    }
  }
  if (roadDetails && roadDetails.group) list.push(roadDetails.group);
  return list;
}

function renderSpawnList() {
  if (!spawnList) return;
  spawnList.innerHTML = '';
  d4Landmarks.forEach((lm, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bf-spawn-item';
    b.innerHTML = `<div><strong>${lm.title}</strong><small>${lm.subtitle || 'Dublin 4 Sector'}</small></div><span class="bf-spawn-badge">${selectedSpawnLm && selectedSpawnLm.id === lm.id ? 'ACTIVE' : 'DEPLOY'}</span>`;
    b.addEventListener('click', () => {
      selectedSpawnIdx = idx;
      selectedSpawnLm = lm;
      if (menuSpawnLabel) menuSpawnLabel.textContent = lm.title.split('(')[0].trim();
      spawnDrawer.classList.add('hidden');
      if (player) player.teleport(lm.pos[0], lm.pos[2], lm.yaw || 0);
      renderSpawnList();
      audio.playUiTick();
    });
    spawnList.appendChild(b);
  });
}

function updateHud() {
  if (!player) return;
  const def = weapons.getDef();
  const am = weapons.getAmmo();
  if (hudMag) hudMag.textContent = String(am.mag);
  if (hudReserve) hudReserve.textContent = String(am.reserve);
  if (hudWeaponName) hudWeaponName.textContent = def.fullName;
  if (hudFireMode) hudFireMode.textContent = def.modeLabel;
  if (hudStance) hudStance.textContent = STANCES[player.stance].label;
  if (hudReloadFlag) hudReloadFlag.classList.toggle('hidden', !weapons.reloading);
  loadoutBtns.forEach((el) => el.classList.toggle('is-active', el.dataset.wid === weapons.currentId));

  if (mobWeaponCode) mobWeaponCode.textContent = def.name;
  if (mobMag) mobMag.textContent = String(am.mag);
  if (mobReserve) mobReserve.textContent = `/${am.reserve}`;
  if (tWeapon) tWeapon.textContent = def.name;
  if (tStance) tStance.textContent = STANCES[player.stance].label;
  if (tAim) tAim.classList.toggle('is-active', weapons.aiming);

  const scoped = weapons.isScoped();
  if (scopeOverlay) scopeOverlay.classList.toggle('hidden', !scoped);
  if (crosshair) {
    crosshair.classList.toggle('hidden', scoped || weapons.adsAmount > 0.65);
    const gap = Math.round(6 + player.speed * 1.4 + weapons.kickZ * 120);
    crosshair.style.setProperty('--ch-gap', `${gap}px`);
  }

  if (sectorLabel) sectorLabel.textContent = player.sectorName;

  // Battlefield compass scroll (yaw=0 faces -Z North)
  if (compassStrip) {
    let headingDeg = (-player.yaw * 180) / Math.PI;
    headingDeg = ((headingDeg % 360) + 360) % 360;
    const pxPerDeg = 44 / 30;
    const offset = -(headingDeg * pxPerDeg) - (12 * 44);
    compassStrip.style.transform = `translateX(${offset.toFixed(1)}px)`;
  }

  // Restricted sector warning when near or touching locked border
  const warnAmt = player.boundaryClamped ? 1.0 : Math.max(0, 1 - player.nearEdgeDist / 16.0);
  if (boundaryVignette) boundaryVignette.style.opacity = (warnAmt * 0.85).toFixed(2);
  if (boundaryWarning) boundaryWarning.classList.toggle('hidden', !player.boundaryClamped && player.nearEdgeDist > 8.0);
}

// ---------------------------------------------------------------------------
// Minimap & Big Tactical Map (Cyan = Dublin 4, Hatched Red = Locked Sectors)
// ---------------------------------------------------------------------------
function traceD4Poly(ctx, toPx) {
  ctx.beginPath();
  DUBLIN4_POLYGON.forEach(([x, z], i) => {
    const [px, py] = toPx(x, z);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}

function drawMinimap() {
  if (!walkData || !player) return;
  const now = performance.now();
  if (now - lastMinimapTs < 95) return;
  lastMinimapTs = now;
  const ctx = minimapCtx, w = minimapCanvas.width, h = minimapCanvas.height;
  ctx.clearRect(0, 0, w, h);
  const b = walkData.bounds;
  const worldW = Math.max(1, b.x_max - b.x_min);
  const worldH = Math.max(1, b.z_max - b.z_min);
  const spanM = 620.0;
  const vx0 = player.pos.x - spanM * 0.5;
  const vz0 = player.pos.z - spanM * 0.5;

  const img = minimapMode === 'sat' ? minimapImgSat : minimapImgOsm;
  if (img && img.complete && img.naturalWidth > 0) {
    const sx = ((vx0 - b.x_min) / worldW) * img.naturalWidth;
    const sy = ((vz0 - b.z_min) / worldH) * img.naturalHeight;
    const sw = (spanM / worldW) * img.naturalWidth;
    const sh = (spanM / worldH) * img.naturalHeight;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  } else {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
  }

  const toPx = (x, z) => [((x - vx0) / spanM) * w, ((z - vz0) / spanM) * h];

  // Shade outside locked zones subtle red
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  DUBLIN4_POLYGON.slice().reverse().forEach(([x, z], i) => {
    const [px, py] = toPx(x, z);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(185, 28, 28, 0.36)';
  ctx.fill('evenodd');
  ctx.restore();

  traceD4Poly(ctx, toPx);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#38bdf8';
  ctx.stroke();

  // Player arrow
  const [px, py] = toPx(player.pos.x, player.pos.z);
  const ang = Math.atan2(-Math.cos(player.yaw), -Math.sin(player.yaw));
  ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 20, ang - 0.5, ang + 0.5); ctx.closePath();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.32)'; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b'; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
}

function drawBigMap() {
  if (!walkData || !bigmapCtx) return;
  const wrap = bigmapCanvas.parentElement;
  const cw = Math.max(120, wrap.clientWidth);
  const ch = Math.max(120, wrap.clientHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (bigmapCanvas.width !== Math.round(cw * dpr) || bigmapCanvas.height !== Math.round(ch * dpr)) {
    bigmapCanvas.width = Math.round(cw * dpr);
    bigmapCanvas.height = Math.round(ch * dpr);
  }
  const ctx = bigmapCtx;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#08101a'; ctx.fillRect(0, 0, cw, ch);

  // Frame nicely around Dublin 4 + surrounding border vista districts
  const vb = { x0: -900, x1: 2800, z0: -1200, z1: 2450 };
  const vw = vb.x1 - vb.x0, vh = vb.z1 - vb.z0;
  const scale = Math.min(cw / vw, ch / vh);
  const rw = vw * scale, rh = vh * scale;
  const ox = (cw - rw) * 0.5, oy = (ch - rh) * 0.5;
  bigmapRect = { ox, oy, rw, rh, vb };

  const b = walkData.bounds;
  const worldW = Math.max(1, b.x_max - b.x_min);
  const worldH = Math.max(1, b.z_max - b.z_min);
  const img = minimapMode === 'sat' ? minimapImgSat : minimapImgOsm;
  if (img && img.complete && img.naturalWidth > 0) {
    const sx = ((vb.x0 - b.x_min) / worldW) * img.naturalWidth;
    const sy = ((vb.z0 - b.z_min) / worldH) * img.naturalHeight;
    const sw = (vw / worldW) * img.naturalWidth;
    const sh = (vh / worldH) * img.naturalHeight;
    ctx.drawImage(img, sx, sy, sw, sh, ox, oy, rw, rh);
  }

  const toPx = (x, z) => [ox + ((x - vb.x0) / vw) * rw, oy + ((z - vb.z0) / vh) * rh];

  // Hatch locked outer districts in dark red
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, rw, rh);
  DUBLIN4_POLYGON.slice().reverse().forEach(([x, z], i) => {
    const [px, py] = toPx(x, z);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(127, 29, 29, 0.56)';
  ctx.fill('evenodd');
  ctx.restore();

  traceD4Poly(ctx, toPx);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#38bdf8';
  ctx.stroke();

  // Locked sector label
  ctx.font = '800 13px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#fca5a5';
  const [lx1, ly1] = toPx(-520, -450);
  ctx.fillText('LOCKED SECTORS', lx1, ly1);
  const [lx2, ly2] = toPx(1650, -350);
  ctx.fillText('LOCKED VISTA', lx2, ly2);

  // Dublin 4 landmarks (clean non-overlapping curated labels)
  const MAP_LABEL_SPEC = {
    capital_dock: { text: 'Capital Dock', dx: 8, dy: 4 },
    ringsend_bridge: { text: 'Ringsend', dx: 8, dy: 4 },
    irishtown_ringsend_park: { text: 'Ringsend Park', dx: 8, dy: 4 },
    bolands_mills: { text: 'Bolands Mills', dx: 8, dy: -6 },
    barrow_skybridge: { text: 'Barrow St / Google HQ', dx: -116, dy: 18 },
    aviva_stadium: { text: 'Aviva Stadium', dx: 8, dy: 4 },
    ballsbridge_dodder: { text: 'Ballsbridge', dx: 8, dy: 4 },
    herbert_park: { text: 'Herbert Park', dx: 8, dy: 4 },
    rds_arena: { text: 'RDS Arena', dx: 8, dy: 12 },
    sandymount_green: { text: 'Sandymount Green', dx: -102, dy: -6 },
    sandymount_strand: { text: 'Sandymount Strand', dx: -106, dy: 16 },
  };
  ctx.font = '700 12px "Barlow Condensed", sans-serif';
  for (const lm of d4Landmarks) {
    const [mx, my] = toPx(lm.pos[0], lm.pos[2]);
    ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8'; ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = '#08101a'; ctx.stroke();
    const spec = MAP_LABEL_SPEC[lm.id];
    if (spec) {
      const tw = ctx.measureText(spec.text).width;
      const lx = mx + spec.dx, ly = my + spec.dy;
      ctx.fillStyle = 'rgba(6, 12, 20, 0.80)';
      ctx.fillRect(lx - 3, ly - 11, tw + 6, 15);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(spec.text, lx, ly);
    }
  }

  // Player dot
  if (player) {
    const [px, py] = toPx(player.pos.x, player.pos.z);
    ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
  }
}

function openBigMap() {
  if (document.pointerLockElement === canvas && document.exitPointerLock) document.exitPointerLock();
  mouseLocked = false;
  bigmapModal.classList.remove('hidden');
  audio.playUiTick();
  requestAnimationFrame(drawBigMap);
}

function closeBigMap() {
  bigmapModal.classList.add('hidden');
}

// ---------------------------------------------------------------------------
// Input Wiring
// ---------------------------------------------------------------------------
function requestLock() {
  if (isTouchDevice || state !== 'playing') return;
  if (canvas.requestPointerLock) {
    try {
      const res = canvas.requestPointerLock();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch (_) {}
  }
}

document.addEventListener('pointerlockchange', () => {
  mouseLocked = document.pointerLockElement === canvas;
});

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (state !== 'playing') {
    if (state === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      deployNow();
    }
    return;
  }
  if (e.code === 'Digit1') weapons.equip('m416');
  else if (e.code === 'Digit2') weapons.equip('mk14');
  else if (e.code === 'Digit3') weapons.equip('m9');
  else if (e.code === 'KeyR') weapons.startReload();
  else if (e.code === 'Space') { e.preventDefault(); if (player) player.jump(); }
  else if (e.code === 'KeyC' || e.code === 'ControlLeft') { if (player) player.toggleCrouch(); }
  else if (e.code === 'KeyZ') { if (player) player.toggleProne(); }
  else if (e.code === 'KeyM') {
    if (bigmapModal.classList.contains('hidden')) openBigMap(); else closeBigMap();
  } else if (e.code === 'KeyT') applyTimeAndWeather(timeIdx + 1, weatherIdx);
  else if (e.code === 'KeyB') applyTimeAndWeather(timeIdx, weatherIdx + 1);
  else if (e.code === 'KeyH' && pcControls) pcControls.classList.toggle('is-collapsed');
  else if (e.code === 'KeyF') requestLock();
  else if (e.code === 'Escape') { closeBigMap(); spawnDrawer.classList.add('hidden'); }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

canvas.addEventListener('mousedown', (e) => {
  if (state !== 'playing') return;
  audio.unlock();
  if (e.button === 0) {
    if (!mouseLocked && !isTouchDevice) requestLock();
    weapons.firing = true;
    weapons.tryFire(
      getWorldRaycastTargets(),
      player ? player.speed : 0,
      player ? player.pos : null,
      (ry, rp) => { if (player) player.applyLook(ry, -rp); },
      (pt) => { if (crowd) crowd.scareRadius(pt, 22); }
    );
    isDraggingLook = true;
    lastPX = e.clientX;
    lastPY = e.clientY;
  } else if (e.button === 2) {
    weapons.aiming = true;
  }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) { weapons.firing = false; isDraggingLook = false; }
  if (e.button === 2) weapons.aiming = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('mousemove', (e) => {
  if (state !== 'playing' || !player) return;
  const sens = weapons.aiming ? 0.0018 : 0.0032;
  if (mouseLocked) {
    const mx = THREE.MathUtils.clamp(e.movementX || 0, -120, 120);
    const my = THREE.MathUtils.clamp(e.movementY || 0, -120, 120);
    player.applyLook(mx * sens, my * sens);
    weapons.addTurnSway(mx, my);
  } else if (isDraggingLook) {
    const dx = e.clientX - lastPX, dy = e.clientY - lastPY;
    lastPX = e.clientX; lastPY = e.clientY;
    player.applyLook(dx * sens, dy * sens);
    weapons.addTurnSway(dx, dy);
  }
});
canvas.addEventListener('wheel', (e) => {
  if (state !== 'playing') return;
  weapons.cycleWeapon(e.deltaY > 0 ? 1 : -1);
}, { passive: true });

// Mobile Touch Look & Buttons (Pointer Events)
canvas.addEventListener('touchstart', (e) => {
  if (state !== 'playing') return;
  audio.unlock();
  for (const t of e.changedTouches) {
    if (touchLookId === null && t.clientX > window.innerWidth * 0.28) {
      touchLookId = t.identifier;
      touchLX = t.clientX; touchLY = t.clientY;
    }
  }
}, { passive: true });
canvas.addEventListener('touchmove', (e) => {
  if (state !== 'playing' || !player) return;
  const sens = weapons.aiming ? 0.0028 : 0.0052;
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId) {
      const dx = t.clientX - touchLX, dy = t.clientY - touchLY;
      touchLX = t.clientX; touchLY = t.clientY;
      player.applyLook(dx * sens, dy * sens);
      weapons.addTurnSway(dx, dy);
    }
  }
}, { passive: true });
const endTouchLook = (e) => {
  for (const t of e.changedTouches) if (t.identifier === touchLookId) touchLookId = null;
};
canvas.addEventListener('touchend', endTouchLook, { passive: true });
canvas.addEventListener('touchcancel', endTouchLook, { passive: true });

function updateJoy(cx, cy) {
  const r = joyZone.getBoundingClientRect();
  let dx = cx - (r.left + r.width / 2);
  let dy = cy - (r.top + r.height / 2);
  const maxR = 44;
  const d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  joyVec.x = dx / maxR;
  joyVec.y = dy / maxR;
}
joyZone.addEventListener('pointerdown', (e) => {
  e.stopPropagation(); audio.unlock();
  joyActive = true; joyId = e.pointerId;
  joyZone.setPointerCapture(e.pointerId);
  updateJoy(e.clientX, e.clientY);
});
joyZone.addEventListener('pointermove', (e) => {
  if (!joyActive || e.pointerId !== joyId) return;
  updateJoy(e.clientX, e.clientY);
});
const resetJoy = () => {
  joyActive = false; joyId = null; joyVec.x = 0; joyVec.y = 0;
  joyKnob.style.transform = 'translate(-50%, -50%)';
};
joyZone.addEventListener('pointerup', resetJoy);
joyZone.addEventListener('pointercancel', resetJoy);

tFire.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation(); audio.unlock();
  tFire.classList.add('is-active');
  weapons.firing = true;
  weapons.tryFire(
    getWorldRaycastTargets(),
    player ? player.speed : 0,
    player ? player.pos : null,
    (ry, rp) => { if (player) player.applyLook(ry, -rp); },
    null
  );
});
const endFire = () => { tFire.classList.remove('is-active'); weapons.firing = false; };
tFire.addEventListener('pointerup', endFire);
tFire.addEventListener('pointercancel', endFire);
tAim.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); weapons.aiming = !weapons.aiming; audio.playUiTick(); });
tJump.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (player) player.jump(); });
tReload.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); weapons.startReload(); });
tStance.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (player) player.cycleStance(); });
tWeapon.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); weapons.cycleWeapon(1); });

loadoutBtns.forEach((btn) => btn.addEventListener('click', () => weapons.equip(btn.dataset.wid)));
btnToggleCtrl?.addEventListener('click', () => pcControls.classList.toggle('is-collapsed'));
btnHudSky?.addEventListener('click', () => applyTimeAndWeather(timeIdx + 1, weatherIdx));
btnHudWeather?.addEventListener('click', () => applyTimeAndWeather(timeIdx, weatherIdx + 1));
btnHudMap?.addEventListener('click', openBigMap);
minimapWrap?.addEventListener('click', openBigMap);
btnHudMenu?.addEventListener('click', () => {
  if (document.pointerLockElement === canvas && document.exitPointerLock) document.exitPointerLock();
  mouseLocked = false;
  hud.classList.add('hidden');
  titleScreen.classList.remove('hidden');
  state = 'title';
});

btnDeploy?.addEventListener('click', deployNow);
btnMenuSpawn?.addEventListener('click', () => {
  if (!d4Landmarks.length) return;
  selectedSpawnIdx = (selectedSpawnIdx + 1) % d4Landmarks.length;
  selectedSpawnLm = d4Landmarks[selectedSpawnIdx];
  menuSpawnLabel.textContent = selectedSpawnLm.title.split('(')[0].trim();
  if (player) player.teleport(selectedSpawnLm.pos[0], selectedSpawnLm.pos[2], selectedSpawnLm.yaw || 0);
  renderSpawnList();
  audio.playUiTick();
});
btnMenuList?.addEventListener('click', () => { spawnDrawer.classList.remove('hidden'); audio.playUiTick(); });
btnCloseSpawn?.addEventListener('click', () => spawnDrawer.classList.add('hidden'));
btnMenuWeapon?.addEventListener('click', () => {
  weapons.cycleWeapon(1);
  menuWeaponLabel.textContent = weapons.getDef().fullName;
});
btnMenuSky?.addEventListener('click', () => applyTimeAndWeather(timeIdx + 1, weatherIdx));
btnMenuWeather?.addEventListener('click', () => applyTimeAndWeather(timeIdx, weatherIdx + 1));
btnMenuAudio?.addEventListener('click', () => {
  audioOn = !audioOn;
  audio.setMuted(!audioOn);
  menuAudioLabel.textContent = audioOn ? 'On' : 'Off';
});
btnCloseBigmap?.addEventListener('click', closeBigMap);
btnBigmapStyle?.addEventListener('click', () => {
  minimapMode = minimapMode === 'sat' ? 'osm' : 'sat';
  btnBigmapStyle.textContent = minimapMode === 'sat' ? 'SAT' : 'MAP';
  drawBigMap();
});
bigmapCanvas?.addEventListener('click', (e) => {
  if (!bigmapRect || !player) return;
  const r = bigmapCanvas.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  const { ox, oy, rw, rh, vb } = bigmapRect;
  const wx = vb.x0 + ((px - ox) / rw) * (vb.x1 - vb.x0);
  const wz = vb.z0 + ((py - oy) / rh) * (vb.z1 - vb.z0);
  if (!isInsideDublin4(wx, wz)) {
    bigmapHint.textContent = 'SECTOR LOCKED — DUBLIN 4 ONLY!';
    audio.playBoundaryBeep();
    return;
  }
  player.teleport(wx, wz, player.yaw);
  closeBigMap();
  showToast('REDEPLOYED', player.sectorName);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  weapons.resize(window.innerWidth, window.innerHeight);
  renderer.setSize(window.innerWidth, window.innerHeight);
  postfx.resize(window.innerWidth, window.innerHeight, renderer.getPixelRatio());
});

function deployNow() {
  audio.unlock();
  audio.playUiConfirm();
  titleScreen.classList.add('hidden');
  spawnDrawer.classList.add('hidden');
  hud.classList.remove('hidden');
  if (isTouchDevice) touchUi.classList.remove('hidden');
  state = 'playing';
  if (selectedSpawnLm && player) {
    player.teleport(selectedSpawnLm.pos[0], selectedSpawnLm.pos[2], selectedSpawnLm.yaw || 0);
  }
  _shadowDirty = true;
}

// ---------------------------------------------------------------------------
// Init (Strictly Loads ONLY Dublin 4 Core + First-Row Border Vista Shells!)
// ---------------------------------------------------------------------------
async function init() {
  try {
    const [resp, rnResp, pkResp] = await Promise.all([
      fetch('../Dublin3D/data/walk_data.json?v=33'),
      fetch('../Dublin3D/data/road_network_ssot.json?v=33').catch(() => null),
      fetch('../Dublin3D/data/parks_living.json?v=33').catch(() => null),
    ]);
    if (!resp.ok) throw new Error(`walk_data.json HTTP ${resp.status}`);
    walkData = await resp.json();
    const roadNet = (rnResp && rnResp.ok) ? await rnResp.json() : null;
    const parksData = (pkResp && pkResp.ok) ? await pkResp.json() : null;

    if (roadNet && roadNet.semantic_meta) {
      const meta = {
        ...roadNet.semantic_meta,
        url: roadNet.semantic_meta.url.replace(/^\.\//, '../Dublin3D/'),
      };
      await semanticMap.load(meta).catch((err) => console.warn('semanticMap warn:', err));
    }
    if (roadNet && roadNet.void_colliders) walkData.void_colliders = roadNet.void_colliders;
    if (roadNet && roadNet.extra_bridges) walkData.bridges = [...(walkData.bridges || []), ...roadNet.extra_bridges];

    d4Landmarks = (walkData.landmarks || []).filter((l) => DUBLIN4_LANDMARK_IDS.has(l.id));
    selectedSpawnLm = d4Landmarks.find((l) => l.id === 'barrow_skybridge') || d4Landmarks[0];
    selectedSpawnIdx = Math.max(0, d4Landmarks.indexOf(selectedSpawnLm));
    if (menuSpawnLabel && selectedSpawnLm) menuSpawnLabel.textContent = selectedSpawnLm.title.split('(')[0].trim();
    renderSpawnList();

    minimapImgSat = new Image(); minimapImgSat.src = '../Dublin3D/assets/maps/minimap_sat.jpg?v=33';
    minimapImgOsm = new Image(); minimapImgOsm.src = '../Dublin3D/assets/maps/minimap_osm.jpg?v=33';

    const loader = new GLTFLoader();
    waterMgr = new DublinWaterManager(scene, walkData);
    waterMgr.setTimePreset(TIME_PRESETS[timeIdx]);

    const seenMatUuids = new Set();
    function setupCityMaterial(m) {
      if (!m || seenMatUuids.has(m.uuid)) return null;
      seenMatUuids.add(m.uuid);
      for (const tk of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
        if (m[tk]) m[tk].anisotropy = maxAniso;
      }
      const p = TIME_PRESETS[timeIdx];
      const mn = (m.name || '').toLowerCase();
      if (mn.includes('water') && !mn.includes('waterways') && !mn.includes('poolwater')) {
        return waterMgr.getWaterMaterial();
      }
      if (mn.includes('mat_facade_') && m.emissiveMap) {
        m.emissive.setHex(0xffffff); m.emissiveIntensity = p.windowGlow; facadeEmissives.push(m);
      } else if (mn.includes('bolands_sign') || mn.includes('bolands_mural') || mn.includes('aviva_sign') || mn.includes('rds_sign')) {
        m.emissiveIntensity = p.stalkBoost; stalkEmissives.push(m);
      } else if (mn.includes('portland_floodlit') || mn.includes('boardwalk_led') || mn.includes('bolands_cafe_indigo') || mn.includes('dart_gcd_sign')) {
        m.emissiveIntensity = p.id === 'night' ? 0.85 : 0.05; floodlitEmissives.push(m);
      } else if (mn.includes('lamp_bulb') || mn.includes('skybridge_yellowglow') || mn.includes('warm_window_glow')) {
        m.emissiveIntensity = p.emissiveBoost; loadedEmissives.push(m);
      } else if (mn.includes('skybridge_tealglass') || mn.includes('aviva_polycarb')) {
        m.transparent = true; m.opacity = mn.includes('aviva_polycarb') ? 0.78 : 0.62; m.depthWrite = false;
      }
      enhanceCityMaterial(m, atmosphere.sharedUniforms, m.name || '');
    }

    // Track fetched tile URLs for QA assertion
    const origLoad = loader.load.bind(loader);
    loader.load = (url, onLoad, onProgress, onError) => {
      if (typeof url === 'string' && url.includes('/tiles/')) fetchedTileUrls.add(url);
      return origLoad(url, onLoad, onProgress, onError);
    };

    streaming = new CityStreamingManager(scene, loader, walkData.tiles || [], setupCityMaterial, (_done, _total, activeTile) => {
      if (!streamChip) return;
      if (activeTile) {
        streamChip.classList.remove('hidden');
        streamChip.textContent = `STREAMING ${activeTile.tier === 'border_vista' ? 'VISTA: ' : ''}${activeTile.name.split(',')[0].toUpperCase()}`;
      } else {
        streamChip.classList.add('hidden');
      }
    });

    // Load initial D4 core tile (Google HQ) + immediate Ringsend tile in parallel
    const initialTiles = streaming.tiles.filter((t) => t.id === 'tile_google_hq' || t.id === 'tile_ringsend_aviva_3arena');
    const loadedBytes = new Array(initialTiles.length).fill(0);
    const totalBytes = initialTiles.map((t) => t.size_bytes || 24 * 1048576);
    const loadInitial = (tile, idx) => new Promise((resolve, reject) => {
      loader.load(
        tile.url,
        (gltf) => { streaming.mountTile(gltf, tile, true); resolve(gltf); },
        (xhr) => {
          loadedBytes[idx] = xhr.loaded;
          if (xhr.lengthComputable && xhr.total > 0) totalBytes[idx] = xhr.total;
          const pct = Math.min(99, Math.round((loadedBytes.reduce((a, b) => a + b, 0) / Math.max(1, totalBytes.reduce((a, b) => a + b, 0))) * 100));
          loadBar.style.width = `${pct}%`;
          loadPct.textContent = `${pct}%`;
          loadStatus.textContent = `Loading Dublin 4 core (${tile.name.split(',')[0]})…`;
        },
        reject
      );
    });

    physics = new DublinPhysicsWorld(walkData);
    occluder = new DublinOcclusionCuller(physics);
    perimeter = new Dublin4PerimeterBuilder(scene, physics, walkData.ground_y || 4.68, maxAniso);
    player = new BattlefieldFPSPlayer(physics, perimeter, audio, walkData.ground_y || 4.68);
    if (selectedSpawnLm) player.teleport(selectedSpawnLm.pos[0], selectedSpawnLm.pos[2], selectedSpawnLm.yaw || 0);

    cloudMgr = new DublinCloudManager(scene, walkData.bounds);
    crowd = new DublinCrowdManager(scene, walkData, physics, roadNet, semanticMap, parksData);
    roadDetails = new DublinRoadDetails(scene, walkData, physics, maxAniso, roadNet);
    const allTrees = [...(walkData.trees || []), ...((parksData && parksData.extra_trees) || [])];
    treeMgr = new BreakableTreeManager(scene, allTrees, walkData.ground_y || 4.68);
    grassField = new DublinGrassField(scene, semanticMap, walkData.ground_y || 4.68, isTouchDevice);
    parksMgr = new DublinParksManager(scene, parksData, physics, walkData.ground_y || 4.68, walkData.water_y || 2.4);

    const grassMeta = parksData && parksData.grass_mask_meta
      ? { ...parksData.grass_mask_meta, url: parksData.grass_mask_meta.url.replace(/^\.\//, '../Dublin3D/') }
      : null;

    await Promise.all([
      treeMgr.loadSpecies(loader, maxAniso, atmosphere.sharedUniforms),
      crowd.loadModels(loader, maxAniso),
      roadDetails.loadSSOT(loader, maxAniso, (m, nm) => enhanceCityMaterial(m, atmosphere.sharedUniforms, nm)),
      grassField.init(grassMeta),
      parksMgr.loadAssets(loader, maxAniso, atmosphere.sharedUniforms),
      ...initialTiles.map((t, i) => loadInitial(t, i)),
    ]);

    cityDetails = new DublinCityDetails(scene, walkData, physics, maxAniso, roadNet);
    streetRealism = new Dublin4StreetRealism(scene, walkData, roadNet, physics, maxAniso);
    applyTimeAndWeather(0, 0);

    loadBar.style.width = '100%';
    loadPct.textContent = '100%';
    loadStatus.textContent = 'Dublin 4 Ready — Deploying…';

    // Expose deterministic QA hook
    window.__DUBLIN_FPS_QA__ = {
      deploy: () => deployNow(),
      teleport: (x, z, yaw = 0) => { if (player) { player.teleport(x, z, yaw); _shadowDirty = true; } },
      setAim: (on) => { weapons.aiming = !!on; if (on) weapons.adsAmount = 1; },
      equip: (id) => weapons.equip(id),
      fireOne: () => weapons.tryFire(getWorldRaycastTargets(), 0, player.pos, null, null),
      openMap: () => openBigMap(),
      closeMap: () => closeBigMap(),
      setSkyWeather: (si, wi) => applyTimeAndWeather(si, wi),
      getStats: () => ({
        state,
        pos: player ? [player.pos.x, player.pos.y, player.pos.z] : null,
        sector: player ? player.sectorName : '',
        clamped: player ? player.boundaryClamped : false,
        nearEdge: player ? Math.round(player.nearEdgeDist) : 0,
        weapon: weapons.currentId,
        ammo: weapons.getAmmo(),
        loadedTiles: streaming ? Array.from(streaming.loadedTileIds) : [],
        fetchedTiles: Array.from(fetchedTileUrls),
        allowedFullTiles: Array.from(FULL_D4_TILES),
        allowedBorderTiles: Array.from(BORDER_VISTA_TILES),
        fps: streaming ? Math.round(streaming.rollingFps) : 0,
        calls: postfx ? postfx.lastSceneCalls : 0,
        streetLayers: streetRealism ? streetRealism._layers.map((l) => l.cap) : [],
        lightAnchors: streetRealism ? streetRealism.lightAnchors.length : 0,
      }),
    };

    if (qaMode) {
      loadingScreen.classList.add('hidden');
      deployNow();
      return;
    }

    setTimeout(() => {
      loadingScreen.classList.add('hidden');
      titleScreen.classList.remove('hidden');
      state = 'title';
    }, 240);
  } catch (err) {
    console.error(err);
    loadStatus.textContent = `Load error: ${err.message}`;
  }
}

// ---------------------------------------------------------------------------
// Main Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
const _fxOpts = { speedNorm: 0, isTitleMenu: false, isAds: false, viewmodelPass: null };

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  if (state === 'title' && walkData && player) {
    titleAngle += dt * 0.14;
    const focusX = player.pos.x;
    const focusZ = player.pos.z;
    camera.position.set(focusX + Math.cos(titleAngle) * 32, (walkData.ground_y || 4.68) + 14.5, focusZ + Math.sin(titleAngle) * 32);
    camera.lookAt(focusX, (walkData.ground_y || 4.68) + 5.2, focusZ);
    camera.getWorldDirection(_camFwd);
    if (occluder) occluder.beginFrame(camera);
    _crowdEnvFx.wetness = atmosphere.sharedUniforms.uWetness.value;
    _crowdEnvFx.sprayTint.copy(atmosphere.sharedUniforms.uFogColor.value).lerp(_sprayPale, 0.55);
    if (crowd) crowd.update(dt, player.pos, false, false, _camFwd, true, _zeroVel, _crowdEnvFx, null);
    if (cityDetails) cityDetails.update(dt, player.pos, camera.position.y, true);
    if (streetRealism) streetRealism.update(dt, elapsed, player.pos);
    if (treeMgr) treeMgr.update(dt, player.pos, camera.position.y, true);
    if (grassField) grassField.update(elapsed, player.pos, camera.position);
    if (parksMgr) parksMgr.update(dt, elapsed, player.pos, camera.position.y);
    if (roadDetails) roadDetails.update(player.pos, camera.position.y, true, occluder);
    if (waterMgr) waterMgr.update(dt, elapsed, player.pos, crowd);
    if (perimeter) perimeter.update(elapsed, player.pos, atmosphere.sharedUniforms.uNightFactor.value);
    if (cloudMgr) {
      const cRes = cloudMgr.update(dt, camera.position, player.pos);
      scene.fog.density = baseFogDensity + cRes.immersion * 0.004;
      scene.fog.color.copy(_baseFogColor).lerp(cRes.mistColor, cRes.immersion * 0.7);
    }
    if (streaming) streaming.update(dt, player.pos, _zeroVel, 0, camera.position.y, renderer, true, occluder);
    atmosphere.update(elapsed, camera.position);
    if ((shadowTick++ % 16) === 0 || _shadowDirty) syncShadows(focusX, focusZ, true);
    _fxOpts.speedNorm = 0; _fxOpts.isTitleMenu = true; _fxOpts.isAds = false; _fxOpts.viewmodelPass = null;
    postfx.render(atmosphere.sharedUniforms, atmosphere.bloomStrength, atmosphere.baseExposure, 0, _cloudMistCol, 0, _fxOpts);
    return;
  }

  if (state === 'playing' && walkData && player) {
    let inF = 0, inR = 0;
    if (keys.KeyW || keys.ArrowUp) inF += 1;
    if (keys.KeyS || keys.ArrowDown) inF -= 1;
    if (keys.KeyD || keys.ArrowRight) inR += 1;
    if (keys.KeyA || keys.ArrowLeft) inR -= 1;
    if (joyActive) { inF -= joyVec.y; inR += joyVec.x; }
    const wantSprint = Boolean(keys.ShiftLeft || keys.ShiftRight || (joyActive && Math.hypot(joyVec.x, joyVec.y) > 0.78));

    player.update(dt, { forward: inF, right: inR, sprint: wantSprint }, weapons.aiming, camera);
    weapons.update(
      dt,
      player.speed,
      player.sprinting,
      player.grounded,
      68,
      getWorldRaycastTargets(),
      player.pos,
      (ry, rp) => player.applyLook(ry, -rp),
      (pt) => { if (crowd) crowd.scareRadius(pt, 22); }
    );

    if (physics && physics.getNearestWaterInfo) {
      audio.updateWaterAmbience(physics.getNearestWaterInfo(player.pos.x, player.pos.z, 135), 2.0);
    }

    camera.getWorldDirection(_camFwd);
    if (occluder) occluder.beginFrame(camera);
    _crowdEnvFx.wetness = atmosphere.sharedUniforms.uWetness.value;
    _crowdEnvFx.sprayTint.copy(atmosphere.sharedUniforms.uFogColor.value).lerp(_sprayPale, 0.55);
    if (crowd) crowd.update(dt, player.pos, false, false, _camFwd, false, player.vel, _crowdEnvFx, null);
    if (cityDetails) cityDetails.update(dt, player.pos, camera.position.y, false);
    if (streetRealism) streetRealism.update(dt, elapsed, player.pos);
    if (treeMgr) treeMgr.update(dt, player.pos, camera.position.y, false);
    if (grassField) grassField.update(elapsed, player.pos, camera.position);
    if (parksMgr) parksMgr.update(dt, elapsed, player.pos, camera.position.y);
    if (roadDetails) roadDetails.update(player.pos, camera.position.y, false, occluder);
    if (waterMgr) waterMgr.update(dt, elapsed, player.pos, crowd);
    if (perimeter) perimeter.update(elapsed, player.pos, atmosphere.sharedUniforms.uNightFactor.value);
    if (cloudMgr) {
      const cRes = cloudMgr.update(dt, camera.position, player.pos);
      scene.fog.density = baseFogDensity + cRes.immersion * 0.004;
      scene.fog.color.copy(_baseFogColor).lerp(cRes.mistColor, cRes.immersion * 0.7);
    }
    if (streaming) streaming.update(dt, player.pos, player.vel, Math.max(8, player.speed), camera.position.y, renderer, false, occluder);
    atmosphere.update(elapsed, camera.position);

    const isMoving = player.speed > 0.3;
    if ((shadowTick++ % (isMoving ? 3 : 14)) === 0 || _shadowDirty) syncShadows(player.pos.x, player.pos.z, true);

    updateHud();
    drawMinimap();

    _fxOpts.speedNorm = Math.min(1, player.speed / 8.0);
    _fxOpts.isTitleMenu = false;
    _fxOpts.isAds = weapons.adsAmount > 0.35;
    _fxOpts.viewmodelPass = () => weapons.renderViewmodel(renderer);
    postfx.render(atmosphere.sharedUniforms, atmosphere.bloomStrength, atmosphere.baseExposure, 0, _cloudMistCol, 0, _fxOpts);
    return;
  }

  renderer.render(scene, camera);
}

init();
animate();
