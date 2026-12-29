import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BattlefieldAudio } from './audio.js?v=16';
import { BattlefieldWeaponSystem, BF_WEAPONS, WEAPON_ORDER, WEAPON_DIR_MAP } from './fps_weapons.js?v=16';
import { BattlefieldFPSPlayer, STANCES } from './fps_player.js?v=22';
import { Dublin4SoldierManager } from './fps_soldiers.js?v=22';
import {
  FULL_D4_TILES,
  BORDER_VISTA_TILES,
  DUBLIN4_LANDMARK_IDS,
  DUBLIN4_POLYGON,
  isInsideDublin4,
  Dublin4PerimeterBuilder,
} from './dublin4_lock.js?v=22';
import { DublinCrowdManager } from './npcs.js?v=21';
import { CityStreamingManager } from './streaming.js?v=22';
import { DublinPhysicsWorld } from './physics.js?v=16';
import { BreakableTreeManager } from './trees.js?v=16';
import { DublinCityDetails } from './details.js?v=16';
import { DublinRoadDetails } from './roads.js?v=16';
import { DublinWaterManager } from './water.js?v=16';
import { DublinCloudManager } from './clouds.js?v=16';
import { DublinAtmosphere } from './atmosphere.js?v=16';
import { DublinPostFX } from './postfx.js?v=21';
import { enhanceCityMaterial } from './materials.js?v=21';
import { DublinSemanticMap } from './semantic_map.js?v=16';
import { DublinGrassField } from './grass.js?v=16';
import { DublinParksManager } from './parks.js?v=16';
import { DublinOcclusionCuller } from './occlusion.js?v=16';
import { Dublin4StreetRealism } from './street_realism.js?v=22';
import { Dublin4StreetLibrary } from './street_library.js?v=22';
import { initNightOpsMenu } from './nvg_menu.js?v=16';
import { AvivaMissionManager } from './mission_aviva.js?v=21';
import { RooftopStairManager } from './rooftop_stairs.js?v=19';
import { Dublin4ArmyCheckpoints } from './army_checkpoints.js?v=22';
import { Dublin4GTAUrbanOverhaul } from './gta_urban_overhaul.js?v=22';

const RELOAD_RING_CIRC = 201.06;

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

const damageFlash = document.getElementById('damage-flash');
const hud = document.getElementById('hud');
const boundaryVignette = document.getElementById('boundary-vignette');
const boundaryWarning = document.getElementById('boundary-warning');
const scopeOverlay = document.getElementById('scope-overlay');
const crosshair = document.getElementById('crosshair');
const hitmarker = document.getElementById('hitmarker');
const reloadBarWrap = document.getElementById('reload-bar-wrap');
const reloadBarFill = document.getElementById('reload-bar-fill');
const compassStrip = document.getElementById('compass-strip');
const sectorLabel = document.getElementById('sector-label');
const missionPill = document.getElementById('mission-pill');
const bossBarWrap = document.getElementById('boss-bar-wrap');
const bossHpFill = document.getElementById('boss-hp-fill');
const missionDoneModal = document.getElementById('mission-done-modal');
const mdKills = document.getElementById('md-kills');
const mdHs = document.getElementById('md-hs');
const btnMissionContinue = document.getElementById('btn-mission-continue');
const streamChip = document.getElementById('stream-chip');
const killFeedEl = document.getElementById('kill-feed');
const toastEl = document.getElementById('toast');
const toastTitle = document.getElementById('toast-title');
const toastSub = document.getElementById('toast-sub');

const btnTouchToggle = document.getElementById('btn-touch-toggle');
const btnHudSky = document.getElementById('btn-hud-sky');
const btnHudWeather = document.getElementById('btn-hud-weather');
const btnHudMap = document.getElementById('btn-hud-map');
const btnHudMenu = document.getElementById('btn-hud-menu');

const pcControls = document.getElementById('pc-controls');
const btnToggleCtrl = document.getElementById('btn-toggle-ctrl');
const hpVal = document.getElementById('hp-val');
const armorVal = document.getElementById('armor-val');
const killsVal = document.getElementById('kills-val');
const hudStance = document.getElementById('hud-stance');
const hudFireMode = document.getElementById('hud-fire-mode');
const hudReloadFlag = document.getElementById('hud-reload-flag');
const hudMag = document.getElementById('hud-mag');
const hudReserve = document.getElementById('hud-reserve');
const hudWeaponName = document.getElementById('hud-weapon-name');
const loadoutBtns = [...document.querySelectorAll('.bf-slot')];

// Touch UI (avalet.github.io/dublinfps exact controls)
const touchUi = document.getElementById('touch-ui');
const moveJoy = document.getElementById('move-joy');
const moveKnob = document.getElementById('move-knob');
const moveStateBadge = document.getElementById('move-state-badge');
const mobHp = document.getElementById('mob-hp');
const mobAr = document.getElementById('mob-ar');
const mobKills = document.getElementById('mob-kills');
const mobWeaponCode = document.getElementById('mob-weapon-code');
const mobMag = document.getElementById('mob-mag');
const mobReserve = document.getElementById('mob-reserve');
const btnReload = document.getElementById('btn-reload');
const reloadRingFg = document.getElementById('reload-ring-fg');
const reloadBtnTxt = document.getElementById('reload-btn-txt');
const btnAim = document.getElementById('btn-aim');
const btnFireLeft = document.getElementById('btn-fire-left');
const btnFireRight = document.getElementById('btn-fire-right');
const fireBtns = [btnFireLeft, btnFireRight].filter(Boolean);
const stanceJoy = document.getElementById('stance-joy');
const stanceKnob = document.getElementById('stance-knob');
const stanceLbl = document.getElementById('stance-lbl');
const stanceDots = document.getElementById('stance-dots');
const stUpOpt = document.getElementById('st-up-opt');
const stDownOpt = document.getElementById('st-down-opt');
const stUpLbl = document.getElementById('st-up-lbl');
const stDownLbl = document.getElementById('st-down-lbl');
const weaponJoy = document.getElementById('weapon-joy');
const weaponKnob = document.getElementById('weapon-knob');
const weaponKnobLbl = document.getElementById('weapon-knob-lbl');
const weaponKnobAmmo = document.getElementById('weapon-knob-ammo');
const weaponOverlay = document.getElementById('weapon-wheel-overlay');
const weaponOverlayHub = document.getElementById('weapon-overlay-hub');
const stanceOverlay = document.getElementById('stance-wheel-overlay');
const stanceOverlayHub = document.getElementById('stance-overlay-hub');
const wOpts = [...document.querySelectorAll('.w-opt')];

const kiaModal = document.getElementById('kia-modal');
const kiaTitle = document.getElementById('kia-title');
const kiaKills = document.getElementById('kia-kills');
const kiaHs = document.getElementById('kia-hs');
const btnRedeploy = document.getElementById('btn-redeploy');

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
// Presets (Default: Very Dark Cloudy Winter Morning + Wet Floor, NO rain!)
// ---------------------------------------------------------------------------
const TIME_PRESETS = [
  {
    id: 'winter', label: 'Winter Morning', short: 'WNT',
    sky: 0x3e3345, fog: 0x4a3e50, fogDensity: 0.00175,
    sunColor: 0xb0a0b8, sunIntensity: 0.96, sunPos: [140, 115, -110],
    hemiSky: 0x7a6c84, hemiGround: 0x1e2c26, hemiIntensity: 1.12,
    exposure: 1.22, emissiveBoost: 2.65, stalkBoost: 2.15, windowGlow: 0.96, nightSkyOpacity: 0.0, waterColor: 0x091110,
  },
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
  { id: 'wetovercast', label: 'Wet Overcast', short: 'WET', snow: false, rain: false, cloudDensity: 1.0, cloudOpacity: 0.98, cloudYOffset: -18, fogMul: 1.25, sunMul: 0.62, windSpeed: 3.2, wetness: 0.92 },
  { id: 'cloudy', label: 'Cloudy', short: 'CLD', snow: false, rain: false, cloudDensity: 0.92, cloudOpacity: 0.88, cloudYOffset: -4, fogMul: 1.0, sunMul: 0.86, windSpeed: 4.4 },
  { id: 'clear', label: 'Clear', short: 'CLR', snow: false, rain: false, cloudDensity: 0.42, cloudOpacity: 0.62, cloudYOffset: 16, fogMul: 0.72, sunMul: 1.10, windSpeed: 2.2 },
  { id: 'rain', label: 'Irish Rain', short: 'RAN', snow: false, rain: true, cloudDensity: 1.0, cloudOpacity: 0.96, cloudYOffset: -12, fogMul: 1.38, sunMul: 0.64, windSpeed: 7.4 },
  { id: 'fog', label: 'Misty Fog', short: 'FOG', snow: false, rain: false, cloudDensity: 1.0, cloudOpacity: 0.86, cloudYOffset: -22, fogMul: 2.15, sunMul: 0.74, windSpeed: 1.8 },
  { id: 'snow', label: 'Snow', short: 'SNW', snow: true, rain: false, cloudDensity: 0.78, cloudOpacity: 0.80, cloudYOffset: 0, fogMul: 1.02, sunMul: 0.92, windSpeed: 3.4 },
];

const urlParams = new URLSearchParams(window.location.search);
const qaMode = urlParams.get('qa') === '1';
let touchMode = window.matchMedia('(pointer: coarse)').matches;

const COMPASS_LABELS = [
  { d: 0, t: 'N', c: true }, { d: 30, t: '30' }, { d: 60, t: '60' },
  { d: 90, t: 'E', c: true }, { d: 120, t: '120' }, { d: 150, t: '150' },
  { d: 180, t: 'S', c: true }, { d: 210, t: '210' }, { d: 240, t: '240' },
  { d: 270, t: 'W', c: true }, { d: 300, t: '300' }, { d: 330, t: '330' },
];
if (compassStrip) {
  let html = '';
  for (let rep = -1; rep <= 1; rep++) {
    for (const item of COMPASS_LABELS) html += `<span class="${item.c ? 'card' : ''}">${item.t}</span>`;
  }
  compassStrip.innerHTML = html;
}

// ---------------------------------------------------------------------------
// Three.js Engine
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touchMode ? 1.5 : 1.75));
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

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.85, 16000);
const hemiLight = new THREE.HemisphereLight(0xa3b8d0, 0x5e554a, 0.68);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff0d4, 3.15);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(touchMode ? 1024 : 2048, touchMode ? 1024 : 2048);
sunLight.shadow.camera.near = 14;
sunLight.shadow.camera.far = 360;
const shadowHalf = 50;
sunLight.shadow.camera.left = -shadowHalf;
sunLight.shadow.camera.right = shadowHalf;
sunLight.shadow.camera.top = shadowHalf;
sunLight.shadow.camera.bottom = -shadowHalf;
sunLight.shadow.bias = -0.0014;
sunLight.shadow.normalBias = touchMode ? 0.22 : 0.12;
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
let soldiers = null;
let crowd = null;
let treeMgr = null;
let cityDetails = null;
let roadDetails = null;
let waterMgr = null;
let cloudMgr = null;
let grassField = null;
let parksMgr = null;
let streetRealism = null;
let streetLibrary = null;
let missionAviva = null;
let rooftopStairs = null;
let armyCheckpoints = null;
let gtaUrban = null;
let nvgMenu = null;

let loadedEmissives = [], facadeEmissives = [], floodlitEmissives = [], stalkEmissives = [], waterMaterials = [];
let state = 'loading';
let timeIdx = 0, weatherIdx = 0, audioOn = true;
let killsCount = 0, hsCount = 0;
let hitmarkerTimer = 0, damageFlashAlpha = 0;
let minimapMode = 'sat', minimapImgSat = null, minimapImgOsm = null, bigmapRect = null;
let titleAngle = 0.35, lastMinimapTs = 0, shadowTick = 0, _shadowDirty = true, _lastShadowX = 1e9, _lastShadowZ = 1e9, toastTimer = null;
let baseFogDensity = TIME_PRESETS[0].fogDensity;
const _baseFogColor = new THREE.Color(TIME_PRESETS[0].fog);
const _cloudMistCol = new THREE.Color(0xdde8f2);
const _camFwd = new THREE.Vector3();
const _crowdEnvFx = { wetness: 0.28, sprayTint: new THREE.Color(0xc8d8e6) };
const _sprayPale = new THREE.Color(0xdce8f4);
const _shDir = new THREE.Vector3(), _shRight = new THREE.Vector3(), _shUp = new THREE.Vector3();
const _shWorldUp = new THREE.Vector3(0, 1, 0), _shTarget = new THREE.Vector3(), _zeroVel = new THREE.Vector3();

// Input state (exact avalet.github.io/dublinfps model!)
const keys = {};
let mouseLocked = false;
let mouseDown = false, mouseMoved = 0, mouseStartT = 0, mouseLastX = 0, mouseLastY = 0;
const activeLookTouches = new Map();
let primaryLookId = null, lastTapTime = 0, lastTapX = 0, lastTapY = 0;
let moveJoyId = null, moveJoyMouse = false, moveVec = { x: 0, y: 0, mag: 0 }, prevJoyRunning = false;
let stanceJoyId = null, stanceJoyMouse = false, stanceJoyOpen = false, stanceJoyOriginY = 0, stanceSelectedDir = null;
let weaponJoyId = null, weaponJoyMouse = false, weaponJoyOpen = false, weaponJoyOrigin = { x: 0, y: 0 }, weaponSelectedDir = null;
const activeFirePointers = new Map();
let fetchedTileUrls = new Set();

function showToast(title, sub = '') {
  if (!toastEl) return;
  toastTitle.textContent = title;
  toastSub.textContent = sub;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

function pushKillFeed(killer, weaponName, victim, isHeadshot = false, killerIsPlayer = true) {
  if (!killFeedEl) return;
  const el = document.createElement('div');
  el.className = 'kill-item' + (isHeadshot ? ' hs' : '');
  const hs = isHeadshot ? ' ⌖HS' : '';
  el.innerHTML = killerIsPlayer
    ? `<span class="k-ct">${killer}</span><span class="k-w">[${weaponName}${hs}]</span><span class="k-t">${victim}</span>`
    : `<span class="k-t">${killer}</span><span class="k-w">[${weaponName}]</span><span class="k-ct">${victim}</span>`;
  killFeedEl.prepend(el);
  while (killFeedEl.children.length > 4) killFeedEl.removeChild(killFeedEl.lastChild);
  setTimeout(() => el.remove(), 5500);
}

function syncWaterToAtmosphere() {
  if (!waterMgr) return;
  const su = atmosphere.sharedUniforms, wu = waterMgr.uniforms;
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
  const p = TIME_PRESETS[timeIdx], w = WEATHER_PRESETS[weatherIdx];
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
  if (gtaUrban) gtaUrban.setTimeOfDay(p.id);
  if (waterMgr) waterMgr.setTimePreset(p);
  syncWaterToAtmosphere();
  if (cloudMgr) cloudMgr.setTimeAndWeather(p, w);

  if (menuSkyLabel) menuSkyLabel.textContent = p.label;
  if (menuWeatherLabel) menuWeatherLabel.textContent = w.label;
  if (btnHudSky) btnHudSky.textContent = p.short;
  if (btnHudWeather) btnHudWeather.textContent = w.short;
  if (nvgMenu) nvgMenu.syncTimeIdx(timeIdx);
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
  if (_shRight.lengthSq() < 1e-5) _shRight.set(1, 0, 0); else _shRight.normalize();
  _shUp.crossVectors(_shDir, _shRight).normalize();
  const mapSz = sunLight.shadow.mapSize.x || 2048;
  const texelWorld = (shadowHalf * 2.0) / mapSz;
  _lastShadowX = tx;
  _lastShadowZ = tz;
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
  if (streetLibrary) list.push(...streetLibrary.getRaycastTargets());
  if (armyCheckpoints) list.push(...armyCheckpoints.getRaycastTargets());
  if (gtaUrban) list.push(...gtaUrban.getRaycastTargets());
  if (streaming) for (const ch of streaming.chunks) if (ch.mesh && ch.mesh.visible) list.push(ch.mesh);
  if (roadDetails && roadDetails.group) list.push(roadDetails.group);
  return list;
}

// ---------------------------------------------------------------------------
// Combat Callbacks
// ---------------------------------------------------------------------------
function onSoldierHit(soldier, part, dmg, _pt, def) {
  let res;
  if (soldier && soldier.role && missionAviva) {
    res = missionAviva.damageEnemy(soldier, dmg, part);
  } else if (soldiers) {
    res = soldiers.damageSoldier(soldier, dmg, part);
  } else {
    return;
  }
  const isHs = part === 'head';
  audio.playHitmarker(isHs);
  hitmarkerTimer = 0.18;
  if (hitmarker) {
    hitmarker.classList.toggle('hs', isHs);
    hitmarker.style.opacity = '1';
  }
  if (res.killed) {
    killsCount += 1;
    if (res.headshot) hsCount += 1;
    if (player && player.rewardKill) player.rewardKill(res.headshot);
    const activeW = weapons.currentId;
    const wDef = BF_WEAPONS[activeW];
    if (wDef && wDef.magSize && weapons.ammo && weapons.ammo[activeW]) {
      const addRes = Math.max(4, Math.round(wDef.magSize * 0.35));
      weapons.ammo[activeW].reserve = Math.min(wDef.reserveMax, weapons.ammo[activeW].reserve + addRes);
    }
    pushKillFeed('YOU', def.name, soldier.name, res.headshot, true);
    showToast(res.headshot ? 'HEADSHOT REWARD' : 'KILL REWARD', res.headshot ? '+30 HP • +28 AR • +AMMO' : '+22 HP • +20 AR • +AMMO');
    if (res.bossKilled) {
      if (missionPill) {
        missionPill.textContent = 'MISSION 01 COMPLETE: GANG LEADER ELIMINATED';
        missionPill.classList.add('done');
      }
      if (bossBarWrap) bossBarWrap.classList.add('hidden');
      if (mdKills) mdKills.textContent = String(killsCount);
      if (mdHs) mdHs.textContent = String(hsCount);
      if (missionDoneModal) missionDoneModal.classList.remove('hidden');
    }
    updateHud();
  }
}

function onSoldierShot(soldier, start, end, hitsPlayer, dmg) {
  weapons.spawnEnemyTracer(start, end);
  const sp = soldier.pos || soldier.worldPos;
  if (player && sp) audio.playEnemyShot(Math.hypot(sp.x - player.pos.x, sp.z - player.pos.z));
  if (hitsPlayer && player && state === 'playing') {
    damageFlashAlpha = 0.72;
    audio.playPlayerHurt();
    const dead = player.takeDamage(dmg);
    if (dead) {
      pushKillFeed(soldier.name, 'RIFLE', 'YOU', false, false);
      state = 'kia';
      activeFirePointers.clear();
      for (const fb of fireBtns) fb.classList.remove('firing');
      weapons.firing = false;
      if (document.pointerLockElement === canvas && document.exitPointerLock) document.exitPointerLock();
      mouseLocked = false;
      if (kiaTitle) kiaTitle.textContent = `ELIMINATED BY ${soldier.name}`;
      if (kiaKills) kiaKills.textContent = String(killsCount);
      if (kiaHs) kiaHs.textContent = String(hsCount);
      if (kiaModal) kiaModal.classList.remove('hidden');
    }
  }
}

function fireCurrentWeapon() {
  if (state !== 'playing' || !player) return;
  audio.unlock();
  weapons.tryFire(
    getWorldRaycastTargets(),
    player.speed,
    player.pos,
    (ry, rp) => player.applyLook(ry, -rp),
    (pt) => { if (soldiers) soldiers.alertAt(pt, 62); },
    soldiers,
    onSoldierHit
  );
  updateHud();
}

function selectWeapon(id) {
  if (!BF_WEAPONS[id]) return;
  weapons.equip(id);
  if (menuWeaponLabel) menuWeaponLabel.textContent = weapons.getDef().fullName;
  updateHud();
}

function updateStanceUI() {
  if (!player || !stanceLbl || !stanceDots) return;
  stanceLbl.textContent = STANCES[player.stance].label;
  if (stanceOverlayHub) stanceOverlayHub.textContent = STANCES[player.stance].label;
  stanceDots.dataset.stance = player.stance;
  if (player.stance === 'stand') { stUpLbl.textContent = 'JUMP'; stDownLbl.textContent = 'CROUCH'; stDownOpt.classList.remove('disabled'); }
  else if (player.stance === 'crouch') { stUpLbl.textContent = 'STAND'; stDownLbl.textContent = 'KNEEL'; stDownOpt.classList.remove('disabled'); }
  else { stUpLbl.textContent = 'CROUCH'; stDownLbl.textContent = 'LOW'; stDownOpt.classList.add('disabled'); }
}

function setTouchMode(on) {
  touchMode = !!on;
  touchUi.classList.toggle('hidden', !touchMode);
  document.body.classList.toggle('is-touch-mode', touchMode);
  if (btnTouchToggle) btnTouchToggle.classList.toggle('active', touchMode);
}

// ---------------------------------------------------------------------------
// HUD & Minimap (Red Dots for Live Soldiers!)
// ---------------------------------------------------------------------------
function updateHud() {
  if (!player) return;
  const def = weapons.getDef();
  const am = weapons.getAmmo();
  const magTxt = def.noAmmo ? '∞' : String(am.mag);
  const resTxt = def.noAmmo ? '' : String(am.reserve);

  if (hpVal) {
    hpVal.textContent = String(Math.ceil(player.hp));
    hpVal.parentElement.classList.toggle('low', player.hp <= 30);
  }
  if (armorVal) armorVal.textContent = String(Math.ceil(player.armor));
  if (killsVal) killsVal.textContent = String(killsCount);
  if (hudMag) hudMag.textContent = magTxt;
  if (hudReserve) hudReserve.textContent = def.noAmmo ? '—' : resTxt;
  if (hudWeaponName) hudWeaponName.textContent = def.fullName;
  if (hudFireMode) hudFireMode.textContent = def.modeLabel;
  if (hudStance) hudStance.textContent = STANCES[player.stance].label;
  if (hudReloadFlag) hudReloadFlag.classList.toggle('hidden', !weapons.reloading);
  loadoutBtns.forEach((el) => el.classList.toggle('is-active', el.dataset.wid === weapons.currentId));

  if (mobHp) mobHp.textContent = String(Math.ceil(player.hp));
  if (mobAr) mobAr.textContent = String(Math.ceil(player.armor));
  if (mobKills) mobKills.textContent = String(killsCount);
  if (mobWeaponCode) mobWeaponCode.textContent = def.name;
  if (mobMag) mobMag.textContent = magTxt;
  if (mobReserve) mobReserve.textContent = def.noAmmo ? '' : `/${resTxt}`;
  if (weaponKnobLbl) weaponKnobLbl.textContent = def.name;
  if (weaponKnobAmmo) weaponKnobAmmo.textContent = def.noAmmo ? '∞' : `${am.mag}/${am.reserve}`;
  for (const el of wOpts) el.classList.toggle('current', el.dataset.weapon === def.id);

  // Reload button stays docked in its 2x2 emerald glass slot (dimmed when full, pulsing urgent when low!)
  const showReload = weapons.needsReload || weapons.reloading;
  if (btnReload) {
    btnReload.classList.remove('hidden');
    btnReload.classList.toggle('is-full', !showReload);
    const urgent = showReload && !def.noAmmo && am.mag <= Math.max(1, Math.floor(def.magSize * 0.25));
    btnReload.classList.toggle('urgent', urgent && !weapons.reloading);
    if (weapons.reloading) {
      const p = weapons.reloadProgress;
      reloadRingFg.style.strokeDashoffset = String(248 * (1 - p));
      reloadBtnTxt.innerHTML = `${Math.round(p * 100)}%`;
      reloadBarWrap.classList.remove('hidden');
      reloadBarFill.style.width = `${Math.round(p * 100)}%`;
    } else {
      reloadRingFg.style.strokeDashoffset = '248';
      reloadBtnTxt.innerHTML = am.mag === 0 ? '!<small>RLD</small>' : '↻<small>RLD</small>';
      if (reloadBarWrap) reloadBarWrap.classList.add('hidden');
    }
  }

  // Left & Right Fire buttons switch to RELOAD mode when out of ammo
  const outOfAmmo = !def.noAmmo && am.mag === 0;
  for (const fb of fireBtns) {
    fb.classList.toggle('reload-mode', outOfAmmo || weapons.reloading);
    const lbl = fb.querySelector('.fire-btn-lbl');
    if (lbl) {
      if (weapons.reloading) lbl.innerHTML = `${Math.round(weapons.reloadProgress * 100)}%<small>RLD</small>`;
      else if (outOfAmmo) lbl.innerHTML = '↻<small>RELOAD</small>';
      else lbl.innerHTML = def.noAmmo ? '⚔<small>SLASH</small>' : '◎<small>FIRE</small>';
    }
  }

  if (btnAim) {
    btnAim.classList.toggle('hidden', !def.canAim);
    btnAim.classList.toggle('active', weapons.aiming);
  }
  const scoped = weapons.isScoped();
  if (scopeOverlay) scopeOverlay.classList.toggle('hidden', !scoped);
  if (crosshair) {
    crosshair.classList.toggle('hidden', scoped || weapons.adsAmount > 0.65);
    const gap = Math.round(6 + player.speed * 1.4 + weapons.kickZ * 120);
    crosshair.style.setProperty('--ch-gap', `${gap}px`);
  }
  if (sectorLabel) sectorLabel.textContent = player.sectorName;
  if (compassStrip) {
    let headingDeg = (-player.yaw * 180) / Math.PI;
    headingDeg = ((headingDeg % 360) + 360) % 360;
    compassStrip.style.transform = `translateX(${(-(headingDeg * (44 / 30)) - 12 * 44).toFixed(1)}px)`;
  }
  const warnAmt = player.boundaryClamped ? 1.0 : Math.max(0, 1 - player.nearEdgeDist / 16.0);
  if (boundaryVignette) boundaryVignette.style.opacity = (warnAmt * 0.85).toFixed(2);
  if (boundaryWarning) boundaryWarning.classList.toggle('hidden', !player.boundaryClamped && player.nearEdgeDist > 8.0);
}

function traceD4Poly(ctx, toPx) {
  ctx.beginPath();
  DUBLIN4_POLYGON.forEach(([x, z], i) => {
    const [px, py] = toPx(x, z);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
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
  const worldW = Math.max(1, b.x_max - b.x_min), worldH = Math.max(1, b.z_max - b.z_min);
  const spanM = 340.0, vx0 = player.pos.x - spanM * 0.5, vz0 = player.pos.z - spanM * 0.5;
  const img = minimapMode === 'sat' ? minimapImgSat : minimapImgOsm;
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, ((vx0 - b.x_min) / worldW) * img.naturalWidth, ((vz0 - b.z_min) / worldH) * img.naturalHeight, (spanM / worldW) * img.naturalWidth, (spanM / worldH) * img.naturalHeight, 0, 0, w, h);
  } else { ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h); }

  const toPx = (x, z) => [((x - vx0) / spanM) * w, ((z - vz0) / spanM) * h];
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, w, h);
  DUBLIN4_POLYGON.slice().reverse().forEach(([x, z], i) => { const [px, py] = toPx(x, z); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
  ctx.closePath(); ctx.fillStyle = 'rgba(185, 28, 28, 0.36)'; ctx.fill('evenodd'); ctx.restore();
  traceD4Poly(ctx, toPx); ctx.lineWidth = 2; ctx.strokeStyle = '#38bdf8'; ctx.stroke();

  // Live red enemy soldier markers!
  if (soldiers) {
    for (const s of soldiers.getAliveSoldiers()) {
      const [sx, sy] = toPx(s.pos.x, s.pos.z);
      if (sx < 0 || sx > w || sy < 0 || sy > h) continue;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(sx, sy, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
    }
  }

  const [px, py] = toPx(player.pos.x, player.pos.z);
  const ang = Math.atan2(-Math.cos(player.yaw), -Math.sin(player.yaw));
  ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 20, ang - 0.5, ang + 0.5); ctx.closePath();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.32)'; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
}

function drawBigMap() {
  if (!walkData || !bigmapCtx) return;
  const wrap = bigmapCanvas.parentElement;
  const cw = Math.max(120, wrap.clientWidth), ch = Math.max(120, wrap.clientHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (bigmapCanvas.width !== Math.round(cw * dpr) || bigmapCanvas.height !== Math.round(ch * dpr)) {
    bigmapCanvas.width = Math.round(cw * dpr); bigmapCanvas.height = Math.round(ch * dpr);
  }
  const ctx = bigmapCtx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#08101a'; ctx.fillRect(0, 0, cw, ch);
  const vb = { x0: -340, x1: 900, z0: -380, z1: 920 };
  const vw = vb.x1 - vb.x0, vh = vb.z1 - vb.z0;
  const scale = Math.min(cw / vw, ch / vh);
  const rw = vw * scale, rh = vh * scale, ox = (cw - rw) * 0.5, oy = (ch - rh) * 0.5;
  bigmapRect = { ox, oy, rw, rh, vb };
  const b = walkData.bounds, worldW = Math.max(1, b.x_max - b.x_min), worldH = Math.max(1, b.z_max - b.z_min);
  const img = minimapMode === 'sat' ? minimapImgSat : minimapImgOsm;
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, ((vb.x0 - b.x_min) / worldW) * img.naturalWidth, ((vb.z0 - b.z_min) / worldH) * img.naturalHeight, (vw / worldW) * img.naturalWidth, (vh / worldH) * img.naturalHeight, ox, oy, rw, rh);
  }
  const toPx = (x, z) => [ox + ((x - vb.x0) / vw) * rw, oy + ((z - vb.z0) / vh) * rh];
  ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, rw, rh);
  DUBLIN4_POLYGON.slice().reverse().forEach(([x, z], i) => { const [px, py] = toPx(x, z); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
  ctx.closePath(); ctx.fillStyle = 'rgba(127, 29, 29, 0.56)'; ctx.fill('evenodd'); ctx.restore();
  traceD4Poly(ctx, toPx); ctx.lineWidth = 3; ctx.strokeStyle = '#38bdf8'; ctx.stroke();

  if (soldiers) {
    for (const s of soldiers.getAliveSoldiers()) {
      const [sx, sy] = toPx(s.pos.x, s.pos.z);
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(sx, sy, 3.6, 0, Math.PI * 2); ctx.fill();
    }
  }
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
    ctx.fillStyle = '#38bdf8'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#08101a'; ctx.stroke();
    const spec = MAP_LABEL_SPEC[lm.id];
    if (spec) {
      const tw = ctx.measureText(spec.text).width;
      const lx = mx + spec.dx, ly = my + spec.dy;
      ctx.fillStyle = 'rgba(6, 12, 20, 0.80)'; ctx.fillRect(lx - 3, ly - 11, tw + 6, 15);
      ctx.fillStyle = '#f8fafc'; ctx.fillText(spec.text, lx, ly);
    }
  }
  if (player) {
    const [px, py] = toPx(player.pos.x, player.pos.z);
    ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
  }
}

function renderSpawnList() {
  if (!spawnList) return;
  spawnList.innerHTML = '';
  d4Landmarks.forEach((lm, idx) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'bf-spawn-item';
    b.innerHTML = `<div><strong>${lm.title}</strong><small>${lm.subtitle || 'Dublin 4 Sector'}</small></div><span class="bf-spawn-badge">${selectedSpawnLm && selectedSpawnLm.id === lm.id ? 'ACTIVE' : 'DEPLOY'}</span>`;
    b.addEventListener('click', () => {
      selectedSpawnIdx = idx; selectedSpawnLm = lm;
      if (menuSpawnLabel) menuSpawnLabel.textContent = lm.title.split('(')[0].trim();
      spawnDrawer.classList.add('hidden');
      if (player) player.teleport(lm.pos[0], lm.pos[2], lm.yaw || 0);
      renderSpawnList(); audio.playUiTick();
    });
    spawnList.appendChild(b);
  });
}

// ---------------------------------------------------------------------------
// Input Handlers — EXACT avalet.github.io/dublinfps Controls Port
// ---------------------------------------------------------------------------
function getLookSens() {
  if (weapons.isScoped()) return 0.0018;
  if (weapons.aiming) return 0.0028;
  return 0.0046;
}

function requestLock() {
  if (touchMode || state !== 'playing') return;
  if (canvas.requestPointerLock) {
    try { const r = canvas.requestPointerLock(); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch (_) {}
  }
}
document.addEventListener('pointerlockchange', () => { mouseLocked = document.pointerLockElement === canvas; });

// Multi-touch look + quick double-tap to fire
canvas.addEventListener('touchstart', (e) => {
  if (state !== 'playing') return;
  audio.unlock();
  for (const t of e.changedTouches) {
    activeLookTouches.set(t.identifier, { startX: t.clientX, startY: t.clientY, lastX: t.clientX, lastY: t.clientY, startT: performance.now(), moved: 0 });
    if (primaryLookId === null) primaryLookId = t.identifier;
  }
}, { passive: true });
canvas.addEventListener('touchmove', (e) => {
  if (state !== 'playing' || !player) return;
  const sens = getLookSens();
  for (const t of e.changedTouches) {
    const info = activeLookTouches.get(t.identifier);
    if (!info) continue;
    const dx = t.clientX - info.lastX, dy = t.clientY - info.lastY;
    info.moved += Math.hypot(dx, dy); info.lastX = t.clientX; info.lastY = t.clientY;
    if (t.identifier === primaryLookId) {
      player.applyLook(dx * sens, dy * sens);
      weapons.addTurnSway(dx, dy);
    }
  }
}, { passive: true });
function endLookTouch(e) {
  for (const t of e.changedTouches) {
    const info = activeLookTouches.get(t.identifier);
    if (info) {
      const now = performance.now();
      if (state === 'playing' && info.moved < 16 && now - info.startT < 260) {
        if (now - lastTapTime <= 350 && Math.hypot(info.lastX - lastTapX, info.lastY - lastTapY) < 95) {
          lastTapTime = 0; fireCurrentWeapon();
        } else { lastTapTime = now; lastTapX = info.lastX; lastTapY = info.lastY; }
      }
      activeLookTouches.delete(t.identifier);
    }
    if (t.identifier === primaryLookId) primaryLookId = activeLookTouches.size > 0 ? activeLookTouches.keys().next().value : null;
  }
}
canvas.addEventListener('touchend', endLookTouch, { passive: true });
canvas.addEventListener('touchcancel', endLookTouch, { passive: true });

// Desktop Mouse: drag to look, quick click to fire, RMB toggles ADS (+ optional [F] pointer lock)
canvas.addEventListener('mousedown', (e) => {
  if (state !== 'playing') return;
  audio.unlock();
  if (e.button === 2) { weapons.toggleAim(); updateHud(); return; }
  if (e.button !== 0) return;
  if (mouseLocked) { weapons.firing = true; fireCurrentWeapon(); return; }
  mouseDown = true; mouseMoved = 0; mouseStartT = performance.now(); mouseLastX = e.clientX; mouseLastY = e.clientY;
});
window.addEventListener('mousemove', (e) => {
  if (state !== 'playing' || !player) return;
  const sens = getLookSens() * 0.9;
  if (mouseLocked) {
    const mx = THREE.MathUtils.clamp(e.movementX || 0, -120, 120);
    const my = THREE.MathUtils.clamp(e.movementY || 0, -120, 120);
    player.applyLook(mx * sens, my * sens); weapons.addTurnSway(mx, my);
    return;
  }
  if (!mouseDown) return;
  const dx = e.clientX - mouseLastX, dy = e.clientY - mouseLastY;
  mouseMoved += Math.hypot(dx, dy); mouseLastX = e.clientX; mouseLastY = e.clientY;
  player.applyLook(dx * sens, dy * sens); weapons.addTurnSway(dx, dy);
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    weapons.firing = false;
    if (mouseDown && !mouseLocked && state === 'playing' && mouseMoved < 10 && performance.now() - mouseStartT < 280) {
      fireCurrentWeapon();
    }
    mouseDown = false;
  }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Keyboard (Run by default, hold Shift to Walk — exact avalet.github.io/dublinfps!)
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (state !== 'playing') {
    return;
  }
  if (e.code === 'KeyR') { weapons.startReload(); updateHud(); }
  else if (e.code === 'Digit1') selectWeapon('m416');
  else if (e.code === 'Digit2') selectWeapon('m9');
  else if (e.code === 'Digit3') selectWeapon('mk14');
  else if (e.code === 'Digit4') selectWeapon('knife');
  else if (e.code === 'Space') { e.preventDefault(); if (player) { player.stepStanceUpOrJump(); updateStanceUI(); } }
  else if (e.code === 'KeyX') { if (player) { player.stepStanceUpOrJump(); updateStanceUI(); } }
  else if (e.code === 'KeyC' || e.code === 'ControlLeft') { if (player) { player.stepStanceDown(); updateStanceUI(); } }
  else if (e.code === 'KeyM') { if (bigmapModal.classList.contains('hidden')) openBigMap(); else closeBigMap(); }
  else if (e.code === 'KeyT') applyTimeAndWeather(timeIdx + 1, weatherIdx);
  else if (e.code === 'KeyB') applyTimeAndWeather(timeIdx, weatherIdx + 1);
  else if (e.code === 'KeyH' && pcControls) pcControls.classList.toggle('is-collapsed');
  else if (e.code === 'KeyF') requestLock();
  else if (e.code === 'Escape') { closeBigMap(); spawnDrawer.classList.add('hidden'); }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// Left Dual-Ring Movement Joystick (touch + mouse)
function updateMoveJoy(cx, cy) {
  const rect = moveJoy.getBoundingClientRect();
  let dx = cx - (rect.left + rect.width / 2), dy = cy - (rect.top + rect.height / 2);
  const maxR = rect.width * 0.44, dist = Math.hypot(dx, dy);
  if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
  moveKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  const mag = Math.min(1, dist / maxR);
  moveVec.x = dist > 4 ? dx / maxR : 0; moveVec.y = dist > 4 ? dy / maxR : 0; moveVec.mag = mag;
  const runNow = mag > 0.56, walkNow = mag > 0.10 && !runNow;
  moveJoy.classList.toggle('is-running', runNow);
  moveJoy.classList.toggle('is-walking', walkNow);
  moveStateBadge.textContent = runNow ? 'RUN' : walkNow ? 'WALK' : 'IDLE';
  if (runNow !== prevJoyRunning && (runNow || walkNow) && navigator.vibrate) navigator.vibrate(8);
  prevJoyRunning = runNow;
}
function resetMoveJoy() {
  moveJoyId = null; moveVec.x = 0; moveVec.y = 0; moveVec.mag = 0; prevJoyRunning = false;
  moveKnob.style.transform = 'translate(-50%, -50%)';
  moveJoy.classList.remove('is-running', 'is-walking'); moveStateBadge.textContent = 'IDLE';
}
moveJoy.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); audio.unlock(); if (moveJoyId === null) { const t = e.changedTouches[0]; moveJoyId = t.identifier; updateMoveJoy(t.clientX, t.clientY); } }, { passive: false });
moveJoy.addEventListener('touchmove', (e) => { e.preventDefault(); e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === moveJoyId) updateMoveJoy(t.clientX, t.clientY); }, { passive: false });
moveJoy.addEventListener('touchend', (e) => { e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === moveJoyId) resetMoveJoy(); });
moveJoy.addEventListener('touchcancel', (e) => { e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === moveJoyId) resetMoveJoy(); });
moveJoy.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); audio.unlock(); moveJoyMouse = true; updateMoveJoy(e.clientX, e.clientY); });
window.addEventListener('mousemove', (e) => { if (moveJoyMouse) updateMoveJoy(e.clientX, e.clientY); });
window.addEventListener('mouseup', () => { if (moveJoyMouse) { moveJoyMouse = false; resetMoveJoy(); } });

// Vertical Up/Down Stance & Jump Joystick (shows labels in CENTER screen while dragging!)
function openStanceJoy(y) {
  const rect = stanceJoy.getBoundingClientRect();
  stanceJoyOriginY = rect.top + rect.height / 2; stanceJoyOpen = true; stanceSelectedDir = null;
  updateStanceUI(); stanceJoy.classList.add('open');
  if (stanceOverlay) stanceOverlay.classList.add('is-open');
  updateStanceJoy(y);
}
function updateStanceJoy(y) {
  if (!stanceJoyOpen) return;
  const dy = y - stanceJoyOriginY;
  stanceKnob.style.transform = `translate(0, ${Math.max(-22, Math.min(22, dy))}px)`;
  const dir = Math.abs(dy) >= 16 ? (dy < 0 ? 'up' : 'down') : null;
  if (dir !== stanceSelectedDir) {
    stanceSelectedDir = dir;
    if (dir && navigator.vibrate) navigator.vibrate(6);
    stUpOpt.classList.toggle('selected', dir === 'up');
    stDownOpt.classList.toggle('selected', dir === 'down' && player && player.stance !== 'kneel');
    if (stanceOverlayHub && player) {
      if (dir === 'up') stanceOverlayHub.textContent = stUpLbl.textContent;
      else if (dir === 'down' && player.stance !== 'kneel') stanceOverlayHub.textContent = stDownLbl.textContent;
      else stanceOverlayHub.textContent = STANCES[player.stance].label;
    }
  }
}
function closeStanceJoy() {
  if (!stanceJoyOpen) return;
  if (player) {
    if (stanceSelectedDir === 'up') player.stepStanceUpOrJump();
    else if (stanceSelectedDir === 'down') player.stepStanceDown();
    updateStanceUI();
  }
  stanceJoyOpen = false; stanceJoyId = null; stanceJoyMouse = false; stanceSelectedDir = null;
  stanceJoy.classList.remove('open'); stanceKnob.style.transform = 'translate(0, 0)';
  if (stanceOverlay) stanceOverlay.classList.remove('is-open');
  stUpOpt.classList.remove('selected'); stDownOpt.classList.remove('selected');
}
stanceJoy.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); audio.unlock(); if (stanceJoyId === null) { const t = e.changedTouches[0]; stanceJoyId = t.identifier; openStanceJoy(t.clientY); } }, { passive: false });
stanceJoy.addEventListener('touchmove', (e) => { e.preventDefault(); e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === stanceJoyId) updateStanceJoy(t.clientY); }, { passive: false });
stanceJoy.addEventListener('touchend', (e) => { e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === stanceJoyId) closeStanceJoy(); });
stanceJoy.addEventListener('touchcancel', (e) => { e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === stanceJoyId) closeStanceJoy(); });
stanceJoy.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); audio.unlock(); stanceJoyMouse = true; openStanceJoy(e.clientY); });
window.addEventListener('mousemove', (e) => { if (stanceJoyMouse) updateStanceJoy(e.clientY); });
window.addEventListener('mouseup', () => { if (stanceJoyMouse) closeStanceJoy(); });

// Right 4-Way Weapon Selector Joystick (shows + cross in CENTER screen ONLY while dragging!)
function openWeaponJoy(x, y) {
  const rect = weaponJoy.getBoundingClientRect();
  weaponJoyOrigin.x = rect.left + rect.width / 2; weaponJoyOrigin.y = rect.top + rect.height / 2;
  weaponJoyOpen = true; weaponSelectedDir = null; weaponJoy.classList.add('open');
  if (weaponOverlay) weaponOverlay.classList.add('is-open');
  if (weaponOverlayHub) weaponOverlayHub.textContent = weapons.getDef().name;
  updateWeaponJoy(x, y);
}
function updateWeaponJoy(x, y) {
  if (!weaponJoyOpen) return;
  const dx = x - weaponJoyOrigin.x, dy = y - weaponJoyOrigin.y, d = Math.hypot(dx, dy);
  const maxR = 24;
  weaponKnob.style.transform = `translate(${d > maxR ? (dx / d) * maxR : dx}px, ${d > maxR ? (dy / d) * maxR : dy}px)`;
  const dir = d >= 16 ? (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down')) : null;
  if (dir !== weaponSelectedDir) {
    weaponSelectedDir = dir;
    if (dir && navigator.vibrate) navigator.vibrate(6);
    for (const el of wOpts) el.classList.toggle('selected', el.dataset.dir === dir);
    if (weaponOverlayHub) {
      const targetId = dir ? WEAPON_DIR_MAP[dir] : weapons.currentId;
      weaponOverlayHub.textContent = (BF_WEAPONS[targetId] && BF_WEAPONS[targetId].name) || weapons.getDef().name;
    }
  }
}
function closeWeaponJoy() {
  if (!weaponJoyOpen) return;
  if (weaponSelectedDir && WEAPON_DIR_MAP[weaponSelectedDir]) selectWeapon(WEAPON_DIR_MAP[weaponSelectedDir]);
  weaponJoyOpen = false; weaponJoyId = null; weaponJoyMouse = false; weaponSelectedDir = null;
  weaponJoy.classList.remove('open'); weaponKnob.style.transform = 'translate(0, 0)';
  if (weaponOverlay) weaponOverlay.classList.remove('is-open');
  for (const el of wOpts) el.classList.remove('selected');
}
weaponJoy.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); audio.unlock(); if (weaponJoyId === null) { const t = e.changedTouches[0]; weaponJoyId = t.identifier; openWeaponJoy(t.clientX, t.clientY); } }, { passive: false });
weaponJoy.addEventListener('touchmove', (e) => { e.preventDefault(); e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === weaponJoyId) updateWeaponJoy(t.clientX, t.clientY); }, { passive: false });
weaponJoy.addEventListener('touchend', (e) => { e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === weaponJoyId) closeWeaponJoy(); });
weaponJoy.addEventListener('touchcancel', (e) => { e.stopPropagation(); for (const t of e.changedTouches) if (t.identifier === weaponJoyId) closeWeaponJoy(); });
weaponJoy.addEventListener('mousedown', (e) => { e.stopPropagation(); e.preventDefault(); audio.unlock(); weaponJoyMouse = true; openWeaponJoy(e.clientX, e.clientY); });
window.addEventListener('mousemove', (e) => { if (weaponJoyMouse) updateWeaponJoy(e.clientX, e.clientY); });
window.addEventListener('mouseup', () => { if (weaponJoyMouse) closeWeaponJoy(); });

// Reload & Aim Listeners (JUMP button removed — flick Stance Joystick UP to Jump!)
const trigReload = (e) => { e.preventDefault(); e.stopPropagation(); audio.unlock(); weapons.startReload(); updateHud(); };
btnReload.addEventListener('touchstart', trigReload, { passive: false });
btnReload.addEventListener('click', trigReload);
const trigAim = (e) => { e.preventDefault(); e.stopPropagation(); audio.unlock(); weapons.toggleAim(); updateHud(); };
btnAim.addEventListener('touchstart', trigAim, { passive: false });
btnAim.addEventListener('click', trigAim);

function pressFireBtn(btn, e) {
  e.preventDefault(); e.stopPropagation(); audio.unlock();
  if (state !== 'playing') return;
  const def = weapons.getDef(), am = weapons.getAmmo();
  if (!def.noAmmo && am.mag === 0) { weapons.startReload(); updateHud(); return; }
  if (btn.setPointerCapture) { try { btn.setPointerCapture(e.pointerId); } catch (_) {} }
  activeFirePointers.set(e.pointerId, btn);
  btn.classList.add('firing');
  fireCurrentWeapon();
}
function releaseFireBtn(e) {
  if (e && e.stopPropagation) e.stopPropagation();
  if (e && activeFirePointers.has(e.pointerId)) {
    const b = activeFirePointers.get(e.pointerId);
    activeFirePointers.delete(e.pointerId);
    if (b) b.classList.remove('firing');
  }
}
for (const fb of fireBtns) {
  fb.addEventListener('pointerdown', (e) => pressFireBtn(fb, e));
  fb.addEventListener('pointerup', releaseFireBtn);
  fb.addEventListener('pointercancel', releaseFireBtn);
  fb.addEventListener('lostpointercapture', releaseFireBtn);
}
window.addEventListener('blur', () => { activeFirePointers.clear(); for (const fb of fireBtns) fb.classList.remove('firing'); });

// UI buttons
loadoutBtns.forEach((btn) => btn.addEventListener('click', () => selectWeapon(btn.dataset.wid)));
btnToggleCtrl?.addEventListener('click', () => pcControls.classList.toggle('is-collapsed'));
btnTouchToggle?.addEventListener('click', () => setTouchMode(!touchMode));
btnHudSky?.addEventListener('click', () => applyTimeAndWeather(timeIdx + 1, weatherIdx));
btnHudWeather?.addEventListener('click', () => applyTimeAndWeather(timeIdx, weatherIdx + 1));
btnHudMap?.addEventListener('click', openBigMap);
minimapWrap?.addEventListener('click', openBigMap);
btnHudMenu?.addEventListener('click', () => {
  if (document.pointerLockElement === canvas && document.exitPointerLock) document.exitPointerLock();
  mouseLocked = false;
  hud.classList.add('hidden'); titleScreen.classList.remove('hidden'); state = 'title';
});
btnRedeploy?.addEventListener('click', () => {
  kiaModal.classList.add('hidden');
  if (player) { player.resetVitals(); if (selectedSpawnLm) player.teleport(selectedSpawnLm.pos[0], selectedSpawnLm.pos[2], selectedSpawnLm.yaw || 0); }
  if (soldiers && player) soldiers.spawnSquad(player.pos.x, player.pos.z, 10);
  state = 'playing'; updateStanceUI(); updateHud();
});
btnMenuSpawn?.addEventListener('click', () => {
  if (!d4Landmarks.length) return;
  selectedSpawnIdx = (selectedSpawnIdx + 1) % d4Landmarks.length;
  selectedSpawnLm = d4Landmarks[selectedSpawnIdx];
  menuSpawnLabel.textContent = selectedSpawnLm.title.split('(')[0].trim();
  if (player) player.teleport(selectedSpawnLm.pos[0], selectedSpawnLm.pos[2], selectedSpawnLm.yaw || 0);
  renderSpawnList(); audio.playUiTick();
});
btnMenuList?.addEventListener('click', () => { spawnDrawer.classList.remove('hidden'); audio.playUiTick(); });
btnCloseSpawn?.addEventListener('click', () => spawnDrawer.classList.add('hidden'));
btnMenuWeapon?.addEventListener('click', () => {
  const idx = WEAPON_ORDER.indexOf(weapons.currentId);
  selectWeapon(WEAPON_ORDER[(idx + 1) % WEAPON_ORDER.length]);
});
btnMenuSky?.addEventListener('click', () => applyTimeAndWeather(timeIdx + 1, weatherIdx));
btnMenuWeather?.addEventListener('click', () => applyTimeAndWeather(timeIdx, weatherIdx + 1));
btnMenuAudio?.addEventListener('click', () => { audioOn = !audioOn; audio.setMuted(!audioOn); menuAudioLabel.textContent = audioOn ? 'On' : 'Off'; });
btnMissionContinue?.addEventListener('click', () => { if (missionDoneModal) missionDoneModal.classList.add('hidden'); });
btnCloseBigmap?.addEventListener('click', closeBigMap);
btnBigmapStyle?.addEventListener('click', () => { minimapMode = minimapMode === 'sat' ? 'osm' : 'sat'; btnBigmapStyle.textContent = minimapMode === 'sat' ? 'SAT' : 'MAP'; drawBigMap(); });
bigmapCanvas?.addEventListener('click', (e) => {
  if (!bigmapRect || !player) return;
  const r = bigmapCanvas.getBoundingClientRect();
  const wx = bigmapRect.vb.x0 + ((e.clientX - r.left - bigmapRect.ox) / bigmapRect.rw) * (bigmapRect.vb.x1 - bigmapRect.vb.x0);
  const wz = bigmapRect.vb.z0 + ((e.clientY - r.top - bigmapRect.oy) / bigmapRect.rh) * (bigmapRect.vb.z1 - bigmapRect.vb.z0);
  if (!isInsideDublin4(wx, wz)) { bigmapHint.textContent = 'SECTOR LOCKED — DUBLIN 4 ONLY!'; audio.playBoundaryBeep(); return; }
  player.teleport(wx, wz, player.yaw); closeBigMap(); showToast('REDEPLOYED', player.sectorName);
});

function openBigMap() {
  if (document.pointerLockElement === canvas && document.exitPointerLock) document.exitPointerLock();
  mouseLocked = false; bigmapModal.classList.remove('hidden'); audio.playUiTick(); requestAnimationFrame(drawBigMap);
}
function closeBigMap() { bigmapModal.classList.add('hidden'); }

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  weapons.resize(window.innerWidth, window.innerHeight);
  renderer.setSize(window.innerWidth, window.innerHeight);
  postfx.resize(window.innerWidth, window.innerHeight, renderer.getPixelRatio());
});

function deployNow() {
  audio.unlock(); audio.playUiConfirm();
  titleScreen.classList.add('hidden'); spawnDrawer.classList.add('hidden'); kiaModal.classList.add('hidden');
  hud.classList.remove('hidden'); setTouchMode(touchMode);
  state = 'playing';
  if (player) {
    player.resetVitals();
    if (selectedSpawnLm) player.teleport(selectedSpawnLm.pos[0], selectedSpawnLm.pos[2], selectedSpawnLm.yaw || 0);
    if (soldiers && soldiers.soldiers.length === 0) soldiers.spawnSquad(player.pos.x, player.pos.z, 10);
  }
  updateStanceUI(); updateHud(); _shadowDirty = true;
}

// ---------------------------------------------------------------------------
// Init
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
      await semanticMap.load({ ...roadNet.semantic_meta, url: roadNet.semantic_meta.url.replace(/^\.\//, '../Dublin3D/') }).catch(() => {});
    }
    if (roadNet && roadNet.void_colliders) walkData.void_colliders = roadNet.void_colliders;
    if (roadNet && roadNet.extra_bridges) walkData.bridges = [...(walkData.bridges || []), ...roadNet.extra_bridges];

    d4Landmarks = (walkData.landmarks || []).filter((l) => DUBLIN4_LANDMARK_IDS.has(l.id));
    selectedSpawnLm = d4Landmarks.find((l) => l.id === 'barrow_skybridge') || d4Landmarks[0];
    selectedSpawnIdx = Math.max(0, d4Landmarks.indexOf(selectedSpawnLm));
    if (menuSpawnLabel && selectedSpawnLm) menuSpawnLabel.textContent = selectedSpawnLm.title.split('(')[0].trim();
    renderSpawnList();

    nvgMenu = initNightOpsMenu({
      timeLabels: TIME_PRESETS.map((t) => t.label),
      onWeaponChange: (wid) => selectWeapon(wid),
      onTimeChange: (idx) => applyTimeAndWeather(idx, weatherIdx),
      onSectorChange: (lm) => {
        selectedSpawnLm = lm;
        selectedSpawnIdx = Math.max(0, d4Landmarks.indexOf(lm));
        if (player) player.teleport(lm.pos[0], lm.pos[2], lm.yaw || 0);
      },
      onDeploy: ({ weaponId, lm }) => {
        if (weaponId) selectWeapon(weaponId);
        if (lm) { selectedSpawnLm = lm; }
        deployNow();
      },
    });
    nvgMenu.setLandmarks(d4Landmarks, selectedSpawnLm ? selectedSpawnLm.pos : [-23.5, 4.68, 56]);

    minimapImgSat = new Image(); minimapImgSat.src = '../Dublin3D/assets/maps/minimap_sat.jpg?v=33';
    minimapImgOsm = new Image(); minimapImgOsm.src = '../Dublin3D/assets/maps/minimap_osm.jpg?v=33';

    const loader = new GLTFLoader();
    waterMgr = new DublinWaterManager(scene, walkData);
    waterMgr.setTimePreset(TIME_PRESETS[timeIdx]);

    const seenMatUuids = new Set();
    function setupCityMaterial(m) {
      if (!m || seenMatUuids.has(m.uuid)) return null;
      seenMatUuids.add(m.uuid);
      for (const tk of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[tk]) m[tk].anisotropy = maxAniso;
      const p = TIME_PRESETS[timeIdx], mn = (m.name || '').toLowerCase();
      if (mn.includes('water') && !mn.includes('waterways') && !mn.includes('poolwater')) return waterMgr.getWaterMaterial();
      if (mn.includes('mat_facade_') && m.emissiveMap) { m.emissive.setHex(0xffffff); m.emissiveIntensity = p.windowGlow; facadeEmissives.push(m); }
      else if (mn.includes('bolands_sign') || mn.includes('bolands_mural') || mn.includes('aviva_sign') || mn.includes('rds_sign')) { m.emissiveIntensity = p.stalkBoost; stalkEmissives.push(m); }
      else if (mn.includes('portland_floodlit') || mn.includes('boardwalk_led') || mn.includes('bolands_cafe_indigo') || mn.includes('dart_gcd_sign')) { m.emissiveIntensity = p.id === 'night' ? 0.85 : 0.05; floodlitEmissives.push(m); }
      else if (mn.includes('lamp_bulb') || mn.includes('skybridge_yellowglow') || mn.includes('warm_window_glow')) { m.emissiveIntensity = p.emissiveBoost; loadedEmissives.push(m); }
      else if (mn.includes('skybridge_tealglass') || mn.includes('aviva_polycarb')) { m.transparent = true; m.opacity = mn.includes('aviva_polycarb') ? 0.78 : 0.62; m.depthWrite = false; }
      else if (mn.includes('mat_facade_') || mn.includes('docklands') || mn.includes('bolands') || mn.includes('quay_granite') || mn.includes('viaduct')) {
        // Prevent double-sided back-face Z-fighting and stippled shadow acne on solid building walls
        m.transparent = false;
        m.depthWrite = true;
        m.shadowSide = THREE.FrontSide;
      }
      enhanceCityMaterial(m, atmosphere.sharedUniforms, m.name || '');
    }

    const origLoad = loader.load.bind(loader);
    loader.load = (url, onLoad, onProgress, onError) => {
      if (typeof url === 'string' && url.includes('/tiles/')) fetchedTileUrls.add(url);
      return origLoad(url, onLoad, onProgress, onError);
    };

    streaming = new CityStreamingManager(scene, loader, walkData.tiles || [], setupCityMaterial, (_d, _t, activeTile) => {
      if (!streamChip) return;
      if (activeTile) {
        streamChip.classList.remove('hidden');
        streamChip.textContent = `STREAMING ${activeTile.tier === 'border_vista' ? 'VISTA: ' : ''}${activeTile.name.split(',')[0].toUpperCase()}`;
      } else streamChip.classList.add('hidden');
    });

    const initialTiles = streaming.tiles.filter((t) => t.id === 'tile_google_hq' || t.id === 'tile_ringsend_aviva_3arena');
    const loadedBytes = new Array(initialTiles.length).fill(0);
    const totalBytes = initialTiles.map((t) => t.size_bytes || 24 * 1048576);
    const loadInitial = (tile, idx) => new Promise((resolve, reject) => {
      loader.load(tile.url, (gltf) => { streaming.mountTile(gltf, tile, true); resolve(gltf); }, (xhr) => {
        loadedBytes[idx] = xhr.loaded;
        if (xhr.lengthComputable && xhr.total > 0) totalBytes[idx] = xhr.total;
        const pct = Math.min(99, Math.round((loadedBytes.reduce((a, b) => a + b, 0) / Math.max(1, totalBytes.reduce((a, b) => a + b, 0))) * 100));
        loadBar.style.width = `${pct}%`; loadPct.textContent = `${pct}%`;
        loadStatus.textContent = `Loading Dublin 4 (${tile.name.split(',')[0]})…`;
      }, reject);
    });

    physics = new DublinPhysicsWorld(walkData);
    streaming.onIndexWallMesh = (tid, geo, matW, isAviva) => physics.addMeshWalls(tid, geo, matW, isAviva);
    streaming.onRemoveWallTile = (tid) => physics.removeTileWalls(tid);
    occluder = new DublinOcclusionCuller(physics);
    perimeter = new Dublin4PerimeterBuilder(scene, physics, walkData.ground_y || 4.68, maxAniso);
    player = new BattlefieldFPSPlayer(physics, perimeter, audio, walkData.ground_y || 4.68);
    if (selectedSpawnLm) player.teleport(selectedSpawnLm.pos[0], selectedSpawnLm.pos[2], selectedSpawnLm.yaw || 0);
    soldiers = new Dublin4SoldierManager(scene, walkData, roadNet, physics, walkData.ground_y || 4.68);
    // Load imported rigged humanoids FIRST before instantiating Aviva boss & escort!
    await soldiers.loadModels(loader);
    missionAviva = new AvivaMissionManager(scene, physics, audio);
    rooftopStairs = new RooftopStairManager(scene, walkData.ground_y || 4.68);
    player.extraSurfaceFn = (wx, wz, curY) => {
      const a = missionAviva ? missionAviva.getWalkableY(wx, wz) : null;
      const b = rooftopStairs ? rooftopStairs.getWalkableY(wx, wz, curY !== undefined ? curY : player.pos.y) : null;
      if (a !== null && b !== null) return Math.max(a, b);
      return a !== null ? a : b;
    };
    player.extraClampFn = (pos) => {
      if (missionAviva) missionAviva.clampVIPBounds(pos);
      if (armyCheckpoints && pos.y < (walkData.ground_y || 4.68) + 2.2) armyCheckpoints.resolveCollision(pos, 0.95);
    if (gtaUrban && pos.y < (walkData.ground_y || 4.68) + 2.2) gtaUrban.resolveCollision(pos, 0.95);
    };
    soldiers.extraRaycastFn = (orig, dir, maxD) => (missionAviva ? missionAviva.raycastMissionEnemies(orig, dir, maxD) : null);

    cloudMgr = new DublinCloudManager(scene, walkData.bounds);
    crowd = new DublinCrowdManager(scene, walkData, physics, roadNet, semanticMap, parksData);
    roadDetails = new DublinRoadDetails(scene, walkData, physics, maxAniso, roadNet);
    const allTrees = [...(walkData.trees || []), ...((parksData && parksData.extra_trees) || [])];
    treeMgr = new BreakableTreeManager(scene, allTrees, walkData.ground_y || 4.68);
    grassField = new DublinGrassField(scene, semanticMap, walkData.ground_y || 4.68, touchMode);
    parksMgr = new DublinParksManager(scene, parksData, physics, walkData.ground_y || 4.68, walkData.water_y || 2.4);
    const grassMeta = parksData && parksData.grass_mask_meta ? { ...parksData.grass_mask_meta, url: parksData.grass_mask_meta.url.replace(/^\.\//, '../Dublin3D/') } : null;

    await Promise.all([
      treeMgr.loadSpecies(loader, maxAniso, atmosphere.sharedUniforms),
      crowd.loadModels(loader, maxAniso),
      roadDetails.loadSSOT(loader, maxAniso, (m, nm) => enhanceCityMaterial(m, atmosphere.sharedUniforms, nm)),
      grassField.init(grassMeta),
      parksMgr.loadAssets(loader, maxAniso, atmosphere.sharedUniforms),
      ...initialTiles.map((t, i) => loadInitial(t, i)),
    ]);

    soldiers.spawnSquad(player.pos.x, player.pos.z, 10);
    cityDetails = new DublinCityDetails(scene, walkData, physics, maxAniso, roadNet);
    streetRealism = new Dublin4StreetRealism(scene, walkData, roadNet, physics, maxAniso);
    streetLibrary = new Dublin4StreetLibrary(scene, walkData, roadNet, physics, maxAniso);
    armyCheckpoints = new Dublin4ArmyCheckpoints(scene, physics, walkData.ground_y || 4.68, maxAniso);
    gtaUrban = new Dublin4GTAUrbanOverhaul(scene, walkData, physics, walkData.ground_y || 4.68, maxAniso);
    gtaUrban.setTimeOfDay(TIME_PRESETS[timeIdx].id);
    await Promise.all([
      streetLibrary.init(loader, player.pos),
      armyCheckpoints.init(loader, player.pos),
    ]);
    applyTimeAndWeather(0, 0);

    loadBar.style.width = '100%'; loadPct.textContent = '100%'; loadStatus.textContent = 'Dublin 4 Combat Zone Ready!';

    window.__DUBLIN_FPS_QA__ = {
      deploy: () => deployNow(),
      teleport: (x, z, yaw = 0, exactY = null) => { if (player) { player.teleport(x, z, yaw, exactY); _shadowDirty = true; } },
      setPitch: (p) => { if (player) player.pitch = THREE.MathUtils.clamp(p, -1.28, 1.28); },
      checkBuildingWall: (x, z, margin = 0.85) => (physics ? physics.isPointInsideBuilding(x, (physics.groundY || 4.68) + 1.0, z, margin) : false),
      equip: (id) => selectWeapon(id),
      setTouchMode: (on) => setTouchMode(on),
      setSkyWeather: (si, wi) => applyTimeAndWeather(si, wi),
      fireOne: () => fireCurrentWeapon(),
      drainAmmoToZero: () => { const am = weapons.getAmmo(); am.mag = 0; updateHud(); },
      getMissionState: () => (missionAviva ? missionAviva.getMissionState() : null),
      teleportToAvivaPitch: () => {
        if (!missionAviva || !player) return null;
        const t = missionAviva.getPitchTeleportTarget();
        player.teleport(t.x, t.z, t.yaw, t.y);
        _shadowDirty = true;
        return t;
      },
      teleportToAvivaVIP: () => {
        if (!missionAviva || !player) return null;
        const t = missionAviva.getVIPTeleportTarget();
        player.teleport(t.x, t.z, t.yaw, t.y);
        _shadowDirty = true;
        return t;
      },
      teleportToStair: (idx = 0) => {
        if (!rooftopStairs || !player) return null;
        const t = rooftopStairs.getStairEntryTarget(idx);
        player.teleport(t.x, t.z, t.yaw, t.y);
        _shadowDirty = true;
        return t;
      },
      teleportToRoof: (idx = 0) => {
        if (!rooftopStairs || !player) return null;
        const t = rooftopStairs.getRoofTeleportTarget(idx);
        player.teleport(t.x, t.z, t.yaw, t.y);
        _shadowDirty = true;
        return t;
      },
      killGangLeader: () => {
        const b = missionAviva && missionAviva.getBoss();
        if (b && b.alive) {
          onSoldierHit(b, 'head', b.hp + 50, b.worldPos, weapons.getDef());
          return missionAviva.getMissionState();
        }
        return null;
      },
      killFirstSoldier: () => {
        const s = soldiers && soldiers.getAliveSoldiers()[0];
        if (s) { onSoldierHit(s, 'head', 200, s.pos, weapons.getDef()); return { killed: s.name, killsCount }; }
        return null;
      },
      getStats: () => ({
        state,
        pos: player ? { x: +player.pos.x.toFixed(2), y: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(2) } : null,
        dedupedCount: streaming ? streaming.dedupedCount : 0,
        wallSegments: physics ? physics.wallSegmentCount : 0,
        civilianCount: crowd ? crowd.npcs.length : 0,
        cyclistCount: crowd ? crowd.cyclists.length : 0,
        soldierCount: soldiers ? soldiers.soldiers.length : 0,
        aliveSoldiers: soldiers ? soldiers.getAliveSoldiers().length : 0,
        kills: killsCount,
        headshots: hsCount,
        weapon: weapons.currentId,
        ammo: weapons.getAmmo(),
        stance: player ? player.stance : '',
        sprintBlend: weapons ? weapons.sprintBlend : 0,
        streetLibManifest: streetLibrary && streetLibrary.manifest ? streetLibrary.manifest.totalCount : 0,
        streetLibLoaded: streetLibrary ? streetLibrary.loadedIds.size : 0,
        streetLibResident: streetLibrary ? streetLibrary.templates.size : 0,
        streetLibInstances: streetLibrary ? streetLibrary.instances.length : 0,
        armyPackStats: armyCheckpoints ? armyCheckpoints.getStats() : null,
        leakedCheck: Array.from(fetchedTileUrls),
        allowedFullTiles: Array.from(FULL_D4_TILES),
        allowedBorderTiles: Array.from(BORDER_VISTA_TILES),
        calls: postfx ? postfx.lastSceneCalls : 0,
      }),
    };

    if (qaMode) { loadingScreen.classList.add('hidden'); deployNow(); return; }
    setTimeout(() => { loadingScreen.classList.add('hidden'); titleScreen.classList.remove('hidden'); state = 'title'; }, 240);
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
    const fx = player.pos.x, fz = player.pos.z;
    camera.position.set(fx + Math.cos(titleAngle) * 32, (walkData.ground_y || 4.68) + 14.5, fz + Math.sin(titleAngle) * 32);
    camera.lookAt(fx, (walkData.ground_y || 4.68) + 5.2, fz);
    camera.getWorldDirection(_camFwd);
    if (occluder) occluder.beginFrame(camera);
    _crowdEnvFx.wetness = atmosphere.sharedUniforms.uWetness.value;
    _crowdEnvFx.sprayTint.copy(atmosphere.sharedUniforms.uFogColor.value).lerp(_sprayPale, 0.55);
    if (crowd) crowd.update(dt, player.pos, false, false, _camFwd, true, _zeroVel, _crowdEnvFx, null);
    if (cityDetails) cityDetails.update(dt, player.pos, camera.position.y, true);
    if (streetRealism) streetRealism.update(dt, elapsed, player.pos);
    if (streetLibrary) streetLibrary.update(player.pos);
    if (armyCheckpoints) armyCheckpoints.update(elapsed, player.pos);
    if (gtaUrban) gtaUrban.update(elapsed, player.pos);
    if (treeMgr) treeMgr.update(dt, player.pos, camera.position.y, true);
    if (grassField) grassField.update(elapsed, player.pos, camera.position);
    if (parksMgr) parksMgr.update(dt, elapsed, player.pos, camera.position.y);
    if (roadDetails) roadDetails.update(player.pos, camera.position.y, true, occluder);
    if (waterMgr) waterMgr.update(dt, elapsed, player.pos, crowd);
    if (perimeter) perimeter.update(elapsed, player.pos, atmosphere.sharedUniforms.uNightFactor.value);
    if (cloudMgr) { const cRes = cloudMgr.update(dt, camera.position, player.pos); scene.fog.density = baseFogDensity + cRes.immersion * 0.004; scene.fog.color.copy(_baseFogColor).lerp(cRes.mistColor, cRes.immersion * 0.7); }
    if (streaming) streaming.update(dt, player.pos, _zeroVel, 0, camera.position.y, renderer, true, occluder);
    atmosphere.update(elapsed, camera.position);
    if ((shadowTick++ % 16) === 0 || _shadowDirty) syncShadows(fx, fz, true);
    _fxOpts.speedNorm = 0; _fxOpts.isTitleMenu = true; _fxOpts.isAds = false; _fxOpts.viewmodelPass = null;
    postfx.render(atmosphere.sharedUniforms, atmosphere.bloomStrength, atmosphere.baseExposure, 0, _cloudMistCol, 0, _fxOpts);
    return;
  }

  if (state === 'playing' && walkData && player) {
    let inF = 0, inR = 0, wantRun = false, analogMag;
    if (moveJoyId !== null || moveJoyMouse) {
      if (moveVec.mag > 0.10) { inR = moveVec.x; inF = -moveVec.y; wantRun = moveVec.mag > 0.56; analogMag = moveVec.mag; }
    } else {
      if (keys.KeyW || keys.ArrowUp) inF += 1;
      if (keys.KeyS || keys.ArrowDown) inF -= 1;
      if (keys.KeyD || keys.ArrowRight) inR += 1;
      if (keys.KeyA || keys.ArrowLeft) inR -= 1;
      const len = Math.hypot(inF, inR);
      if (len > 0.05) { wantRun = !(keys.ShiftLeft || keys.ShiftRight); analogMag = Math.min(1, len); }
    }

    player.update(dt, { forward: inF, right: inR, run: wantRun, analogMag }, weapons.aiming, camera);

    // Continuous hold-to-fire from left/right fire buttons
    if (activeFirePointers.size > 0) {
      const def = weapons.getDef(), am = weapons.getAmmo();
      if (!def.noAmmo && am.mag === 0) {
        activeFirePointers.clear();
        for (const fb of fireBtns) fb.classList.remove('firing');
      } else {
        fireCurrentWeapon();
      }
    }

    weapons.update(
      dt, player.speed, player.sprinting, player.grounded, 68,
      getWorldRaycastTargets(), player.pos,
      (ry, rp) => player.applyLook(ry, -rp),
      (pt) => { if (soldiers) soldiers.alertAt(pt, 62); },
      soldiers, onSoldierHit
    );

    if (soldiers) soldiers.update(dt, player.pos, player.eyeHeight, player.speed, player.sprinting, onSoldierShot, elapsed);
    if (missionAviva) {
      missionAviva.update(dt, elapsed, player.pos, player.eyeHeight, onSoldierShot);
      const boss = missionAviva.getBoss();
      if (bossBarWrap && boss && boss.alive) {
        const dBoss = Math.hypot(player.pos.x - boss.worldPos.x, player.pos.z - boss.worldPos.z);
        const showBoss = dBoss < 58 && Math.abs(player.pos.y - boss.worldPos.y) < 14;
        bossBarWrap.classList.toggle('hidden', !showBoss);
        if (showBoss && bossHpFill) bossHpFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100).toFixed(1)}%`;
      } else if (bossBarWrap) {
        bossBarWrap.classList.add('hidden');
      }
    }
    if (physics && physics.getNearestWaterInfo) audio.updateWaterAmbience(physics.getNearestWaterInfo(player.pos.x, player.pos.z, 135), 2.0);

    camera.getWorldDirection(_camFwd);
    if (occluder) occluder.beginFrame(camera);
    _crowdEnvFx.wetness = atmosphere.sharedUniforms.uWetness.value;
    _crowdEnvFx.sprayTint.copy(atmosphere.sharedUniforms.uFogColor.value).lerp(_sprayPale, 0.55);
    if (crowd) crowd.update(dt, player.pos, false, false, _camFwd, false, player.vel, _crowdEnvFx, null);
    if (cityDetails) cityDetails.update(dt, player.pos, camera.position.y, false);
    if (streetRealism) streetRealism.update(dt, elapsed, player.pos);
    if (streetLibrary) streetLibrary.update(player.pos);
    if (armyCheckpoints) armyCheckpoints.update(elapsed, player.pos);
    if (gtaUrban) gtaUrban.update(elapsed, player.pos);
    if (treeMgr) treeMgr.update(dt, player.pos, camera.position.y, false);
    if (grassField) grassField.update(elapsed, player.pos, camera.position);
    if (parksMgr) parksMgr.update(dt, elapsed, player.pos, camera.position.y);
    if (roadDetails) roadDetails.update(player.pos, camera.position.y, false, occluder);
    if (waterMgr) waterMgr.update(dt, elapsed, player.pos, crowd);
    if (perimeter) perimeter.update(elapsed, player.pos, atmosphere.sharedUniforms.uNightFactor.value);
    if (cloudMgr) { const cRes = cloudMgr.update(dt, camera.position, player.pos); scene.fog.density = baseFogDensity + cRes.immersion * 0.004; scene.fog.color.copy(_baseFogColor).lerp(cRes.mistColor, cRes.immersion * 0.7); }
    if (streaming) streaming.update(dt, player.pos, player.vel, Math.max(8, player.speed), camera.position.y, renderer, false, occluder);
    atmosphere.update(elapsed, camera.position);

    if (hitmarkerTimer > 0) { hitmarkerTimer -= dt; if (hitmarkerTimer <= 0 && hitmarker) hitmarker.style.opacity = '0'; }
    damageFlashAlpha = Math.max(0, damageFlashAlpha - dt * 2.2);
    if (damageFlash) damageFlash.style.opacity = damageFlashAlpha.toFixed(2);

    if (_shadowDirty || Math.hypot(player.pos.x - _lastShadowX, player.pos.z - _lastShadowZ) >= 12.0) syncShadows(player.pos.x, player.pos.z, true);
    updateHud(); drawMinimap();

    _fxOpts.speedNorm = Math.min(1, player.speed / 8.8);
    _fxOpts.isTitleMenu = false; _fxOpts.isAds = weapons.adsAmount > 0.35;
    _fxOpts.viewmodelPass = () => weapons.renderViewmodel(renderer);
    postfx.render(atmosphere.sharedUniforms, atmosphere.bloomStrength, atmosphere.baseExposure, 0, _cloudMistCol, 0, _fxOpts);
    return;
  }

  renderer.render(scene, camera);
}

init();
animate();
