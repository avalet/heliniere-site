// Henry Street Dash — Photoreal 3D Engine
// Three.js r170 + Poly Haven CC0 HDRI/PBR + photoreal facade textures + custom Blender Dublin cast
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const Audio = window.HSD.Audio;
const params = new URLSearchParams(location.search);
const LOW = params.has('low') || window.matchMedia('(pointer: coarse)').matches;
const ULTRA_LITE = params.has('lite') || localStorage.getItem('hsd_ultra_lite') === '1';
window.HSD = window.HSD || {};
window.HSD.ULTRA_LITE = ULTRA_LITE;
const DEBUG_PUNCH = params.get('debug') === 'punch';

// ---------------------------------------------------------------------------
// DOM
// ---------------------------------------------------------------------------
const container = document.getElementById('viewport3d');
const fxCanvas = document.getElementById('fxCanvas');
const fxCtx = fxCanvas.getContext('2d');
const scoreEl = document.getElementById('scoreVal');
const bestEl = document.getElementById('bestVal');
const comboEl = document.getElementById('comboVal');
const comboWell = document.getElementById('comboWell');
const modeBadge = document.getElementById('modeBadge');
const modeBadgeVal = document.getElementById('modeBadgeVal');
const liteBadge = document.getElementById('liteBadge');
const pintMeterWell = document.getElementById('pintMeterWell');
const pintMeterVal = document.getElementById('pintMeterVal');
const jumpStreakPill = document.getElementById('jumpStreakPill');
const jumpStreakVal = document.getElementById('jumpStreakVal');
const duckStreakPill = document.getElementById('duckStreakPill');
const duckStreakVal = document.getElementById('duckStreakVal');
const heartsEl = document.getElementById('heartsVal');
const levelHud = document.getElementById('levelHud');
const levelLabel = document.getElementById('levelLabel');
const levelRemain = document.getElementById('levelRemain');
const levelFill = document.getElementById('levelFill');
const challengeHud = document.getElementById('challengeHud');
const challengeVs = document.getElementById('challengeVs');
const challengeDelta = document.getElementById('challengeDelta');
const challengeFill = document.getElementById('challengeFill');
const menuChallengePill = document.getElementById('menuChallengePill');
const menuModePill = document.getElementById('menuModePill');
const rushWrap = document.getElementById('rushWrap');
const rushFill = document.getElementById('rushFill');
const magnetWrap = document.getElementById('magnetWrap');
const magnetFill = document.getElementById('magnetFill');
const superWrap = document.getElementById('superWrap');
const superFill = document.getElementById('superFill');
const superBtn = document.getElementById('superBtn');
const encBanner = document.getElementById('encounterBanner');
const encName = document.getElementById('encName');
const encAction = document.getElementById('encAction');
const encDesc = document.getElementById('encDesc');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const goStats = document.getElementById('goStats');
const startBtn = document.getElementById('startBtn');
const openingSlideshow = document.getElementById('openingSlideshow');
const openingSub = document.getElementById('openingSub');
const openingProgressWrap = document.getElementById('openingProgressWrap');
const openingProgressLabel = document.getElementById('openingProgressLabel');
const openingProgressFill = document.getElementById('openingProgressFill');
const openingSlides = Array.from(document.querySelectorAll('#openingSlideshow .opening-slide'));
const nextLevelBtn = document.getElementById('nextLevelBtn');
const shareBtn = document.getElementById('shareBtn');
const shareStatus = document.getElementById('shareStatus');
const menuBtn = document.getElementById('menuBtn');
const menuModal = document.getElementById('menuModal');
const menuXBtn = document.getElementById('menuXBtn');
const menuCloseBtn = document.getElementById('menuCloseBtn');
const sfxToggle = document.getElementById('sfxToggle');
const musicToggle = document.getElementById('musicToggle');
const vibeToggle = document.getElementById('vibeToggle');
const ctrlMobileBtn = document.getElementById('ctrlMobileBtn');
const ctrlPcBtn = document.getElementById('ctrlPcBtn');
const gfxLiteBtn = document.getElementById('gfxLiteBtn');
const gfxNormalBtn = document.getElementById('gfxNormalBtn');
const styleCalibratedBtn = document.getElementById('styleCalibratedBtn');
const styleRetro95Btn = document.getElementById('styleRetro95Btn');
const styleComicBtn = document.getElementById('styleComicBtn');
const styleDescText = document.getElementById('styleDescText');
const customCastToggle = document.getElementById('customCastToggle');
const modeEndlessBtn = document.getElementById('modeEndlessBtn');
const modeLevelsBtn = document.getElementById('modeLevelsBtn');
const levelSelectWrap = document.getElementById('levelSelectWrap');
const levelGrid = document.getElementById('levelGrid');
const levelPreviewText = document.getElementById('levelPreviewText');
const menuShareBtn = document.getElementById('menuShareBtn');
const menuBestShare = document.getElementById('menuBestShare');
const menuShareStatus = document.getElementById('menuShareStatus');
const punchBtn = document.getElementById('punchBtn');
const pintRack = document.getElementById('pintRack');
const hapticLabel = document.getElementById('hapticLabel');
if (ULTRA_LITE && liteBadge) liteBadge.classList.remove('hidden');

// Challenge link support (?beat=420 or ?challenge=420)
const rawBeat = params.get('beat') ?? params.get('challenge');
const parsedBeat = rawBeat !== null ? Math.floor(Number(rawBeat)) : NaN;
const challengeTarget = Number.isFinite(parsedBeat) && parsedBeat > 0 ? Math.min(999999, parsedBeat) : null;
let challengeBeaten = false;
let lastRunScore = 0;

if (challengeTarget !== null) {
  if (challengeHud) challengeHud.classList.remove('hidden');
  if (overlay) overlay.classList.add('has-challenge');
  if (encBanner) encBanner.classList.add('has-challenge');
  if (menuChallengePill) {
    menuChallengePill.textContent = `Try to beat ${challengeTarget} m`;
    menuChallengePill.classList.remove('hidden');
  }
}

// Keyboard-like haptic vibration + crisp button press feedback
const isTouchLike = window.matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window);
const supportsVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
let vibeMuted = localStorage.getItem('hsd_vibe_muted') === '1';
let controlMode = localStorage.getItem('hsd_control_mode') || (isTouchLike ? 'mobile' : 'pc');

function applyControlMode(mode) {
  controlMode = mode === 'pc' ? 'pc' : 'mobile';
  try { localStorage.setItem('hsd_control_mode', controlMode); } catch {}
  document.body.classList.toggle('pc-mode', controlMode === 'pc');
  if (ctrlMobileBtn) ctrlMobileBtn.classList.toggle('active', controlMode === 'mobile');
  if (ctrlPcBtn) ctrlPcBtn.classList.toggle('active', controlMode === 'pc');
}

// ---------------------------------------------------------------------------
// Visual Style Unification Toggle (Retro '95 Default / Unified / Comic Ink)
// + Custom Cast Only toggle (retire generic filler pedestrians)
// ---------------------------------------------------------------------------
const VISUAL_STYLES = ['retro95', 'calibrated', 'comic'];
const VISUAL_STYLE_INFO = {
  retro95: "Retro '95 (Default) — crisp playable PS1/Dreamcast aesthetic, retro skins & subtle scanlines.",
  calibrated: 'Unified — de-lit model textures, PBR balance, ground AO & street rim lighting.',
  comic: 'Comic Ink — 3D black ink outline shells, inked cel textures, cross-hatch shading & 14fps animation.'
};
const rawStyleParam = params.get('style');
const savedStyle = localStorage.getItem('hsd_visual_style');
let visualStyle = VISUAL_STYLES.includes(rawStyleParam)
  ? rawStyleParam
  : (VISUAL_STYLES.includes(savedStyle) ? savedStyle : 'retro95');
let customCastOnly = params.get('cast') === 'custom' || localStorage.getItem('hsd_custom_cast') === '1';
const GENERIC_FILLER_TYPES = new Set(['pedestrian_elder', 'pedestrian_diverse', 'dublin_shopper']);

let _toonGradTex = null;
function getToonGradientMap() {
  if (_toonGradTex) return _toonGradTex;
  const data = new Uint8Array([
    95, 95, 95, 255,
    178, 178, 178, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _toonGradTex = tex;
  return tex;
}

const _styleHsl = { h: 0, s: 0, l: 0 };
const _tintCol = new THREE.Color();
const _fogTintCol = new THREE.Color();

function getThemeActorTint(th) {
  if (th.isChristmas) {
    return { color: _tintCol.setHex(0xffe0b5), strength: 0.25 };
  }
  _fogTintCol.setHex(th.bgHex).getHSL(_styleHsl);
  if (th.exposure < 1.12 || _styleHsl.l < 0.14) {
    return { color: _tintCol.setHex(0x7c96c4), strength: 0.36 };
  }
  if (activeThemeId === 'golden_hour' || activeThemeId === 'evening_dusk') {
    return { color: _tintCol.setHex(0xffc78e), strength: 0.26 };
  }
  if (th.exposure >= 1.28) {
    return { color: _tintCol.setHex(0xfffdf6), strength: 0.08 };
  }
  return { color: _tintCol.setHex(0xc2d5ec), strength: 0.22 };
}

function resolveStyleRole(obj, forcedRole) {
  let cur = obj;
  while (cur) {
    if (cur.userData && cur.userData._styleRole) return cur.userData._styleRole;
    cur = cur.parent;
  }
  return forcedRole || (obj.isSkinnedMesh ? 'actor' : 'env');
}

function snapshotOriginalMat(m) {
  if (m.userData._orig) return m.userData._orig;
  m.userData._orig = {
    color: m.color ? m.color.clone() : null,
    roughness: typeof m.roughness === 'number' ? m.roughness : null,
    metalness: typeof m.metalness === 'number' ? m.metalness : null,
    envMapIntensity: typeof m.envMapIntensity === 'number' ? m.envMapIntensity : null,
    emissiveIntensity: typeof m.emissiveIntensity === 'number' ? m.emissiveIntensity : null,
    mapMinFilter: m.map ? m.map.minFilter : null,
    mapMagFilter: m.map ? m.map.magFilter : null,
    mapAnisotropy: m.map ? m.map.anisotropy : null
  };
  return m.userData._orig;
}

const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5
];

function getStyleTexture(origTex, style, role) {
  if (!origTex || !origTex.image || origTex.isDataTexture) return origTex;
  origTex.userData = origTex.userData || {};
  origTex.userData._styleTex = origTex.userData._styleTex || {};
  const cacheKey = `${style}_${role}`;
  if (origTex.userData._styleTex[cacheKey]) return origTex.userData._styleTex[cacheKey];

  const img = origTex.image;
  const iw = img.naturalWidth || img.width || 0;
  const ih = img.naturalHeight || img.height || 0;
  if (iw <= 0 || ih <= 0) return origTex;

  const maxDim = style === 'retro95'
    ? (role === 'actor' ? 160 : 224)
    : style === 'comic'
      ? (ULTRA_LITE || LOW ? 144 : 240)
      : (ULTRA_LITE || LOW ? 160 : 320);

  const sc = Math.min(1, maxDim / Math.max(iw, ih));
  const w = Math.max(16, Math.round(iw * sc));
  const h = Math.max(16, Math.round(ih * sc));

  let tex = origTex;
  try {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    const imgData = g.getImageData(0, 0, w, h);
    const d = imgData.data;

    if (style === 'retro95') {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const bias = (BAYER4[(y & 3) * 4 + (x & 3)] / 15 - 0.5) * 5;
          for (let ch = 0; ch < 3; ch++) {
            const v = d[i + ch] + bias;
            d[i + ch] = Math.max(0, Math.min(255, Math.round(v / 5) * 5));
          }
        }
      }
    } else if (style === 'comic') {
      const luma = new Float32Array(w * h);
      for (let p = 0; p < w * h; p++) {
        const i = p * 4;
        luma[p] = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      }
      const satBoost = role === 'actor' ? 1.28 : 1.12;
      const edgeThresh = role === 'actor' ? 46 : 58;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = y * w + x;
          const i = p * 4;
          const avg = (d[i] + d[i + 1] + d[i + 2]) / 3;
          let r = (avg + (d[i] - avg) * satBoost - 128) * 1.18 + 128;
          let gr = (avg + (d[i + 1] - avg) * satBoost - 128) * 1.18 + 128;
          let b = (avg + (d[i + 2] - avg) * satBoost - 128) * 1.18 + 128;
          r = Math.max(0, Math.min(255, (Math.round(r / 36) * 36) * 0.70 + r * 0.30));
          gr = Math.max(0, Math.min(255, (Math.round(gr / 36) * 36) * 0.70 + gr * 0.30));
          b = Math.max(0, Math.min(255, (Math.round(b / 36) * 36) * 0.70 + b * 0.30));
          const rx = x + 1 < w ? p + 1 : p;
          const dy = y + 1 < h ? p + w : p;
          const grad = Math.abs(luma[p] - luma[rx]) + Math.abs(luma[p] - luma[dy]);
          if (grad > edgeThresh) {
            r = r * 0.22 + 18 * 0.78;
            gr = gr * 0.22 + 14 * 0.78;
            b = b * 0.22 + 28 * 0.78;
          }
          d[i] = r;
          d[i + 1] = gr;
          d[i + 2] = b;
        }
      }
    } else if (style === 'calibrated') {
      const satScale = role === 'actor' ? 0.94 : 0.78;
      for (let i = 0; i < d.length; i += 4) {
        let r = d[i] / 255;
        let gr = d[i + 1] / 255;
        let b = d[i + 2] / 255;
        r = 0.055 + r * 0.91;
        gr = 0.055 + gr * 0.91;
        b = 0.055 + b * 0.91;
        if (r > 0.80) r = 0.80 + (r - 0.80) * 0.52;
        if (gr > 0.80) gr = 0.80 + (gr - 0.80) * 0.52;
        if (b > 0.80) b = 0.80 + (b - 0.80) * 0.52;
        const avg = (r + gr + b) / 3;
        d[i] = Math.max(0, Math.min(255, Math.round((avg + (r - avg) * satScale) * 255)));
        d[i + 1] = Math.max(0, Math.min(255, Math.round((avg + (gr - avg) * satScale) * 255)));
        d[i + 2] = Math.max(0, Math.min(255, Math.round((avg + (b - avg) * satScale) * 255)));
      }
    }

    g.putImageData(imgData, 0, 0);
    tex = new THREE.CanvasTexture(c);
    tex.flipY = origTex.flipY;
    tex.wrapS = origTex.wrapS;
    tex.wrapT = origTex.wrapT;
    tex.repeat.copy(origTex.repeat);
    tex.offset.copy(origTex.offset);
    tex.rotation = origTex.rotation;
    tex.center.copy(origTex.center);
    tex.colorSpace = origTex.colorSpace;
    if (style === 'retro95') {
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = 1;
    } else {
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
    }
    tex.needsUpdate = true;
  } catch {
    return origTex;
  }

  origTex.userData._styleTex[cacheKey] = tex;
  return tex;
}

let _comicOutlineMat = null;
function getComicOutlineMat() {
  if (_comicOutlineMat) return _comicOutlineMat;
  const mat = new THREE.MeshLambertMaterial({
    color: 0x000000,
    emissive: 0x0b0914,
    emissiveIntensity: 1.0,
    side: THREE.BackSide,
    fog: true
  });
  mat.customProgramCacheKey = () => 'hsd_comic_outline_hull_v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      float _nLen = length(transformedNormal);
      if (_nLen > 0.0001) {
        vec3 _viewN = transformedNormal / _nLen;
        vec2 _clipN = (projectionMatrix * vec4(_viewN, 0.0)).xy;
        float _cLen = length(_clipN);
        if (_cLen > 0.0001) {
          float _wScale = min(max(gl_Position.w, 1.5), 11.0);
          gl_Position.xy += (_clipN / _cLen) * (0.0034 * _wScale);
          gl_Position.z += 0.0006 * gl_Position.w;
        }
      }`
    );
  };
  _comicOutlineMat = mat;
  return mat;
}

function getOrCreateUnifiedMat(m, orig, role) {
  if (m.userData._keepWet) return m;
  m.userData._unifiedMatByRole = m.userData._unifiedMatByRole || {};
  if (m.userData._unifiedMatByRole[role]) return m.userData._unifiedMatByRole[role];

  const uMat = m.clone();
  if (m.map) uMat.map = getStyleTexture(m.map, 'calibrated', role);

  if (role === 'actor') {
    if (m.userData._isNightout) {
      if (orig.roughness !== null) uMat.roughness = Math.max(0.82, orig.roughness);
      if (orig.metalness !== null) uMat.metalness = 0.0;
      if (orig.envMapIntensity !== null) uMat.envMapIntensity = 0.18;
      if (orig.emissiveIntensity !== null) uMat.emissiveIntensity = 0;
    } else {
      if (orig.roughness !== null) uMat.roughness = Math.min(0.88, Math.max(0.58, orig.roughness));
      if (orig.metalness !== null) uMat.metalness = Math.min(orig.metalness, 0.18);
      if (orig.envMapIntensity !== null) uMat.envMapIntensity = 0.36;
    }
    const isMatte = !!m.userData._isNightout;
    uMat.customProgramCacheKey = () => (isMatte ? 'hsd_unified_actor_matte_v1' : 'hsd_unified_actor_v1');
    uMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(/void\s+main\s*\(\s*\)\s*\{/, 'varying float vUnifiedY;\nvoid main() {')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vUnifiedY = (modelMatrix * vec4(transformed, 1.0)).y;`
        );
      const fragSnippet = isMatte
        ? `float _gAO = mix(0.76, 1.0, smoothstep(0.0, 0.42, vUnifiedY));
          outgoingLight *= _gAO;`
        : `float _gAO = mix(0.76, 1.0, smoothstep(0.0, 0.42, vUnifiedY));
          float _uRim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
          outgoingLight = outgoingLight * _gAO + vec3(0.14, 0.16, 0.20) * _uRim * 0.28;`;
      shader.fragmentShader = shader.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, 'varying float vUnifiedY;\nvoid main() {');
      if (shader.fragmentShader.includes('#include <opaque_fragment>')) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `${fragSnippet}\n#include <opaque_fragment>`);
      } else if (shader.fragmentShader.includes('#include <output_fragment>')) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>', `${fragSnippet}\n#include <output_fragment>`);
      }
    };
  } else {
    if (orig.roughness !== null) uMat.roughness = Math.max(0.68, orig.roughness);
    if (orig.metalness !== null) uMat.metalness = Math.min(orig.metalness, 0.12);
    if (orig.envMapIntensity !== null) uMat.envMapIntensity = 0.32;
  }

  m.userData._unifiedMatByRole[role] = uMat;
  return uMat;
}

function getOrCreateRetroMat(m, orig, role) {
  m.userData._retroMatByRole = m.userData._retroMatByRole || {};
  if (m.userData._retroMatByRole[role]) return m.userData._retroMatByRole[role];

  const isActor = role === 'actor';
  const rMat = new THREE.MeshLambertMaterial({
    color: orig.color ? orig.color.clone() : new THREE.Color(0xffffff),
    map: m.map ? getStyleTexture(m.map, 'retro95', role) : null,
    alphaMap: m.alphaMap || null,
    transparent: !!m.transparent,
    opacity: typeof m.opacity === 'number' ? m.opacity : 1,
    alphaTest: m.alphaTest || 0,
    side: m.side,
    vertexColors: !!m.vertexColors,
    emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
    emissiveMap: m.emissiveMap || null,
    emissiveIntensity: m.userData._isNightout ? 0 : Math.min(orig.emissiveIntensity || 0, 0.5),
    flatShading: false
  });
  rMat.customProgramCacheKey = () => (isActor ? 'hsd_retro95_actor_v3' : 'hsd_retro95_env_v3');
  rMat.onBeforeCompile = (shader) => {
    if (isActor) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        if (gl_Position.w > 0.25) {
          vec2 _ps1Grid = vec2(320.0, 240.0);
          vec2 _ndc = gl_Position.xy / gl_Position.w;
          gl_Position.xy = (floor(_ndc * _ps1Grid + 0.5) / _ps1Grid) * gl_Position.w;
        }`
      );
    }
    const quantSnippet = `
      outgoingLight = outgoingLight * 1.18 + vec3(0.035);
      outgoingLight = floor(outgoingLight * 42.0 + 0.5) / 42.0;
    `;
    if (shader.fragmentShader.includes('#include <opaque_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `${quantSnippet}\n#include <opaque_fragment>`);
    } else if (shader.fragmentShader.includes('#include <output_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>', `${quantSnippet}\n#include <output_fragment>`);
    }
  };

  m.userData._retroMatByRole[role] = rMat;
  return rMat;
}

function getOrCreateToonMat(m, orig, role) {
  m.userData._toonMatByRole = m.userData._toonMatByRole || {};
  if (m.userData._toonMatByRole[role]) return m.userData._toonMatByRole[role];

  const isActor = role === 'actor';
  const toonMat = new THREE.MeshToonMaterial({
    color: orig.color ? orig.color.clone() : new THREE.Color(0xffffff),
    map: m.map ? getStyleTexture(m.map, 'comic', role) : null,
    alphaMap: m.alphaMap || null,
    transparent: !!m.transparent,
    opacity: typeof m.opacity === 'number' ? m.opacity : 1,
    alphaTest: m.alphaTest || 0,
    side: m.side,
    vertexColors: !!m.vertexColors,
    emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
    emissiveMap: m.emissiveMap || null,
    emissiveIntensity: m.userData._isNightout ? 0 : Math.min(orig.emissiveIntensity || 0, 0.45),
    gradientMap: getToonGradientMap()
  });
  toonMat.customProgramCacheKey = () => (isActor ? 'hsd_toon_actor_v2' : 'hsd_toon_env_v2');
  const edgeLow = isActor ? '0.22' : '0.10';
  const edgeHigh = isActor ? '0.38' : '0.22';
  const inkStr = isActor ? '0.94' : '0.42';
  const boost = isActor ? '1.08' : '0.96';
  const hatchStr = isActor ? '0.55' : '0.32';
  toonMat.onBeforeCompile = (shader) => {
    const snippet = `
      float _inkN = abs(dot(normalize(normal), normalize(vViewPosition)));
      float _inkM = smoothstep(${edgeLow}, ${edgeHigh}, _inkN);
      float _cLum = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
      float _hatch = step(0.72, fract((gl_FragCoord.x + gl_FragCoord.y) * 0.15));
      float _hatchMask = (1.0 - smoothstep(0.12, 0.34, _cLum)) * _hatch * ${hatchStr};
      vec3 _inkCol = vec3(0.05, 0.04, 0.08);
      vec3 _shaded = mix(outgoingLight * ${boost}, _inkCol, _hatchMask);
      outgoingLight = mix(_inkCol, _shaded, mix(1.0, _inkM, ${inkStr}));
    `;
    if (shader.fragmentShader.includes('#include <opaque_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `${snippet}\n#include <opaque_fragment>`);
    } else if (shader.fragmentShader.includes('#include <output_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>', `${snippet}\n#include <output_fragment>`);
    }
  };
  m.userData._toonMatByRole[role] = toonMat;
  return toonMat;
}

function updateMixerStyled(mixer, delta) {
  if (!mixer) return;
  if (visualStyle === 'comic') {
    mixer._comicAcc = (mixer._comicAcc || 0) + delta;
    const step = 1 / 14;
    if (mixer._comicAcc >= step) {
      const advance = Math.floor(mixer._comicAcc / step) * step;
      mixer._comicAcc -= advance;
      mixer.update(advance);
    }
    return;
  }
  if (mixer._comicAcc) {
    mixer.update(delta + mixer._comicAcc);
    mixer._comicAcc = 0;
  } else {
    mixer.update(delta);
  }
}

function applyVisualStyleToObject(root, forcedRole = null) {
  if (!root) return;
  const th = STREET_THEMES[activeThemeId] || STREET_THEMES.default;
  const tint = getThemeActorTint(th);
  _fogTintCol.setHex(th.fogHex);
  const outlineTargets = [];

  root.traverse((o) => {
    if (o.userData && o.userData._proportionRoot) {
      if (!o.userData._baseScale) o.userData._baseScale = o.scale.clone();
      const bs = o.userData._baseScale;
      if (visualStyle === 'retro95') {
        o.scale.set(bs.x * 1.07, bs.y * 0.96, bs.z * 1.07);
      } else {
        o.scale.copy(bs);
      }
    }

    if (!o.isMesh || !o.material || (o.userData && o.userData._isComicOutline)) return;
    const role = resolveStyleRole(o, forcedRole);
    if (role === 'skip') return;

    if (!o.userData._origMat) o.userData._origMat = o.material;
    const isArr = Array.isArray(o.userData._origMat);
    const origMats = isArr ? o.userData._origMat : [o.userData._origMat];

    const nextMats = origMats.map((m) => {
      if (
        !m ||
        m.userData._skipStyle ||
        m.isSpriteMaterial ||
        m.isPointsMaterial ||
        m.isLineBasicMaterial ||
        m.blending === THREE.AdditiveBlending ||
        (m.isMeshBasicMaterial && m.transparent && m.opacity < 0.85)
      ) {
        return m;
      }

      const orig = snapshotOriginalMat(m);

      if (visualStyle === 'normal') {
        if (m.color && orig.color) m.color.copy(orig.color);
        if (orig.roughness !== null) m.roughness = orig.roughness;
        if (orig.metalness !== null) m.metalness = orig.metalness;
        if (orig.envMapIntensity !== null) m.envMapIntensity = orig.envMapIntensity;
        if (orig.emissiveIntensity !== null) m.emissiveIntensity = orig.emissiveIntensity;
        return m;
      }

      if (visualStyle === 'calibrated') {
        const uMat = getOrCreateUnifiedMat(m, orig, role);
        if (!m.userData._keepWet && uMat.color && orig.color) {
          if (role === 'actor') {
            uMat.color.copy(orig.color).lerp(tint.color, tint.strength);
          } else {
            uMat.color.copy(orig.color).getHSL(_styleHsl);
            uMat.color.setHSL(_styleHsl.h, _styleHsl.s * 0.72, _styleHsl.l * 0.86);
            uMat.color.lerp(_fogTintCol, 0.12);
          }
        }
        return uMat;
      }

      if (visualStyle === 'retro95') {
        const rMat = getOrCreateRetroMat(m, orig, role);
        if (rMat.color && orig.color) {
          rMat.color.copy(orig.color);
          if (role === 'actor') rMat.color.lerp(tint.color, tint.strength * 0.4);
        }
        return rMat;
      }

      // 'comic' — 3-step toon ramp + inked cel texture + cross-hatch shading
      const toonMat = getOrCreateToonMat(m, orig, role);
      if (toonMat.color && orig.color) {
        if (role === 'actor') {
          toonMat.color.copy(orig.color).lerp(tint.color, tint.strength * 0.4);
        } else {
          toonMat.color.copy(orig.color).getHSL(_styleHsl);
          toonMat.color.setHSL(_styleHsl.h, _styleHsl.s * 0.85, _styleHsl.l * 0.92);
        }
      }
      return toonMat;
    });

    o.material = isArr ? nextMats : nextMats[0];

    if (visualStyle === 'comic' && role === 'actor') {
      outlineTargets.push(o);
    } else if (o.userData._comicOutline) {
      o.userData._comicOutline.visible = false;
    }
  });

  // Attach / toggle real 3D inverted-hull black ink outline shells on actor meshes
  for (const o of outlineTargets) {
    if (o.userData._comicOutline) {
      o.userData._comicOutline.visible = true;
      continue;
    }
    const g = o.geometry;
    if (!g || !g.attributes || !g.attributes.normal) continue;
    const gType = g.type || '';
    if (gType === 'PlaneGeometry' || gType === 'RingGeometry' || gType === 'CircleGeometry') continue;
    const firstMat = Array.isArray(o.userData._origMat) ? o.userData._origMat[0] : o.userData._origMat;
    if (firstMat && firstMat.transparent && firstMat.opacity < 0.92) continue;

    let outline;
    if (o.isSkinnedMesh && o.skeleton) {
      outline = new THREE.SkinnedMesh(g, getComicOutlineMat());
      outline.bind(o.skeleton, o.bindMatrix);
    } else {
      outline = new THREE.Mesh(g, getComicOutlineMat());
    }
    outline.frustumCulled = false;
    outline.castShadow = false;
    outline.receiveShadow = false;
    outline.userData._styleRole = 'skip';
    outline.userData._isComicOutline = true;
    o.add(outline);
    o.userData._comicOutline = outline;
  }
}

function applyVisualStyle(styleId) {
  visualStyle = VISUAL_STYLES.includes(styleId) ? styleId : 'retro95';
  try { localStorage.setItem('hsd_visual_style', visualStyle); } catch {}
  document.body.classList.remove('style-normal');
  for (const s of VISUAL_STYLES) {
    document.body.classList.toggle(`style-${s}`, visualStyle === s);
  }
  resize();
  applyStreetTheme(activeThemeId);
  syncMenuUI();
}

function applyCustomCast(enabled) {
  customCastOnly = !!enabled;
  try { localStorage.setItem('hsd_custom_cast', customCastOnly ? '1' : '0'); } catch {}
  for (const c of crowd) {
    if (c.isGeneric && c.root) c.root.visible = !customCastOnly;
  }
  syncMenuUI();
}

function triggerHaptic(kind = 'tap') {
  if (vibeMuted) return;
  try {
    if (supportsVibrate) {
      if (kind === 'punch') navigator.vibrate(22);
      else if (kind === 'hit') navigator.vibrate([24, 30, 36]);
      else if (kind === 'celebrate') navigator.vibrate([16, 28, 22, 28, 30]);
      else navigator.vibrate(12);
      return;
    }
    if (isTouchLike && hapticLabel) {
      hapticLabel.click();
    }
  } catch {
    // Ignore unsupported haptic APIs
  }
}

function pressFeedback(btn, kind = 'tap', playSound = true) {
  if (playSound) Audio.sfxButton();
  triggerHaptic(kind);
  if (btn) {
    btn.classList.add('is-pressed');
    clearTimeout(btn._pressTimer);
    btn._pressTimer = setTimeout(() => btn.classList.remove('is-pressed'), 95);
  }
}

// ---------------------------------------------------------------------------
// Renderer, camera, post-processing
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x4a5568, 0.0068);
scene.background = new THREE.Color(0x4a5568);

const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, ULTRA_LITE ? 280 : 400);
camera.position.set(0, 2.65, 5.4);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ULTRA_LITE ? 0.85 : 1.0));
renderer.shadowMap.enabled = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
container.appendChild(renderer.domElement);

const composerTarget = new THREE.WebGLRenderTarget(1280, 720, {
  type: THREE.HalfFloatType,
  samples: LOW ? 0 : 2
});
const composer = new EffectComposer(renderer, composerTarget);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(1280, 720), 0.24, 0.38, 0.96);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Cinematic grade: balanced filmic split-tone, subtle contrast, soft vignette, fine grain
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    rush: { value: 0 },
    damage: { value: 0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float rush;
    uniform float damage;
    varying vec2 vUv;
    float rand(vec2 co) { return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      float ca = 0.0008 + rush * 0.005 + damage * 0.009;
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + c * ca).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - c * ca).b;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col *= mix(vec3(0.94, 0.99, 1.08), vec3(1.07, 1.01, 0.92), smoothstep(0.15, 0.78, l));
      col = (col - 0.5) * 1.06 + 0.5;
      col = mix(vec3(l), col, 1.08);
      float v = smoothstep(0.98, 0.34, length(c * vec2(1.0, 0.85)));
      col *= mix(0.74, 1.0, v);
      col = mix(col, vec3(1.0, 0.15, 0.1), damage * 0.35 * (1.0 - v));
      col += (rand(vUv * vec2(1920.0, 1080.0) + fract(time)) - 0.5) * 0.016;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};
const gradePass = new ShaderPass(GradeShader);
composer.addPass(gradePass);

const roadUniforms = {
  uTime: { value: 0 },
  uScrollZ: { value: 0 }
};

// Aspect-adaptive chase camera so all 5 lanes & outer left/right player positions always stay framed
function getChaseCameraParams(rushActive = false, speed = 3.4) {
  const aspect = Math.max(0.35, camera.aspect || 1);
  const narrow = Math.max(0, Math.min(1, (1.15 - aspect) / 0.70));
  const rushBoost = rushActive ? 7 : 0;
  const speedBoost = Math.max(0, speed - 4.2) * 0.35;
  return {
    fov: Math.min(84, 56 + rushBoost + speedBoost + narrow * 22),
    camZ: 5.4 + narrow * 2.5,
    camY: 2.65 + narrow * 0.85,
    camXFactor: 0.58 + narrow * 0.34,
    lookXFactor: 0.32 + narrow * 0.42,
    narrow
  };
}

function resize() {
  const rect = container.getBoundingClientRect();
  const w = Math.max(300, Math.floor(rect.width));
  const h = Math.max(180, Math.floor(rect.height));
  if (visualStyle === 'retro95') {
    renderer.setPixelRatio(Math.max(0.68, Math.min(window.devicePixelRatio || 1, 1.0) * 0.78));
  } else {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ULTRA_LITE ? 0.85 : 1.0));
  }
  camera.aspect = w / h;
  camera.fov = getChaseCameraParams(false, 3.4).fov;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  fxCanvas.width = w;
  fxCanvas.height = h;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 60));
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------------------
// 3-Point Photoreal Dusk Lighting Rig (Cool Sky Key + Warm Rim + Cozy Lamps)
// ---------------------------------------------------------------------------
const hemi = new THREE.HemisphereLight(0xd8e8ff, 0x6b5648, 1.45);
scene.add(hemi);

const skyLight = new THREE.DirectionalLight(0xeef6ff, 1.85);
skyLight.position.set(6, 18, 6);
skyLight.castShadow = false;
skyLight.shadow.mapSize.set(LOW ? 512 : 1024, LOW ? 512 : 1024);
skyLight.shadow.camera.near = 1;
skyLight.shadow.camera.far = 55;
skyLight.shadow.camera.left = -10;
skyLight.shadow.camera.right = 10;
skyLight.shadow.camera.top = 14;
skyLight.shadow.camera.bottom = -16;
skyLight.shadow.bias = -0.0003;
skyLight.shadow.normalBias = 0.015;
scene.add(skyLight);
scene.add(skyLight.target);

const rimLight = new THREE.DirectionalLight(0xffcb96, 1.25);
rimLight.position.set(-7, 6.5, -14);
scene.add(rimLight);
scene.add(rimLight.target);

const lampLights = [];
const spillLights = [];
for (let i = 0; i < (ULTRA_LITE ? 1 : (LOW ? 1 : 2)); i++) {
  const l = new THREE.PointLight(0xffaa56, 14, 18, 2);
  scene.add(l);
  lampLights.push(l);
}

// ---------------------------------------------------------------------------
// Loaders
// ---------------------------------------------------------------------------
const manager = new THREE.LoadingManager();
const texLoader = new THREE.TextureLoader(manager);
const gltfLoader = new GLTFLoader(manager);
const rgbeLoader = new RGBELoader(manager);

function loadTex(path, srgb = true) {
  return new Promise((resolve) => {
    texLoader.load(path, (t) => {
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(2, renderer.capabilities.getMaxAnisotropy());
      resolve(t);
    }, undefined, () => resolve(null));
  });
}
function loadGLTF(path) {
  return new Promise((resolve) => gltfLoader.load(path, resolve, undefined, () => resolve(null)));
}
function loadHDR(path) {
  return new Promise((resolve) => rgbeLoader.load(path, resolve, undefined, () => resolve(null)));
}

function makeEmissiveMask(img) {
  const w = 1024;
  const h = Math.round((w * img.height) / img.width);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h);
  const p = d.data;
  const ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i] / 255;
    const gg = p[i + 1] / 255;
    const b = p[i + 2] / 255;
    const l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
    const k = Math.min(1, ss(0.78, 0.97, l) + ss(0.1, 0.28, r - b) * ss(0.5, 0.75, l));
    const kk = 0.16 + k * 1.5;
    p[i] *= kk;
    p[i + 1] *= kk;
    p[i + 2] *= kk;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function mirroredTex(tex) {
  const t = tex.clone();
  t.repeat.x = -1;
  t.offset.x = 1;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------
// World constants (5-Lane Tetris-style Henry Street!)
// ---------------------------------------------------------------------------
const LANE_W = 1.65;
const MIN_LANE = -2;
const MAX_LANE = 2;
const ALL_LANES = [-2, -1, 0, 1, 2];
const STREET_HALF = 7.0;
const SEG_LEN = 22;
const SEG_COUNT = ULTRA_LITE ? 5 : 6;
const SPAWN_Z = -54;

const FACADES = {
  arnotts: {
    file: 'assets/facades/facade_arnotts.jpg', light: 0xffc98a,
    signs: [{ u: 0.5, y: 0.3, w: 10, h: 0.72, bg: '#11352a', fg: '#f3d27a' }]
  },
  penneys: {
    file: 'assets/facades/facade_penneys.jpg', light: 0xdbe9ff,
    signs: [{ u: 0.5, y: 0.266, w: 11, h: 0.8, bg: '#16399a', fg: '#ffffff' }]
  },
  georgian: {
    file: 'assets/facades/facade_georgian.jpg', light: 0xffd29a,
    signs: [
      { u: 0.25, y: 0.275, w: 8.2, h: 0.6, bg: '#7a1418', fg: '#fbe7b0' },
      { u: 0.745, y: 0.275, w: 8.2, h: 0.6, bg: '#1b2127', fg: '#e9c46a' }
    ]
  },
  stone: {
    file: 'assets/facades/facade_stone.jpg', light: 0xffdcae,
    signs: [{ u: 0.69, y: 0.25, w: 10, h: 0.66, bg: '#0f1113', fg: '#e8c66a' }]
  }
};
const LEFT_SEQ = [
  { f: 'arnotts', signs: ['ARNOTTS'], flip: false },
  { f: 'georgian', signs: ['DELI & ROLLS', 'PHONE REPAIRS'], flip: false },
  { f: 'stone', signs: ['ILAC CENTRE'], flip: false },
  { f: 'georgian', signs: ['THE CHIPPER', 'BOOKMAKERS'], flip: true }
];
const RIGHT_SEQ = [
  { f: 'penneys', signs: ['PENNEYS'], flip: false },
  { f: 'stone', signs: ['JERVIS'], flip: true },
  { f: 'georgian', signs: ['BUTLERS', 'EASONS'], flip: true },
  { f: 'arnotts', signs: ['DUNNES STORES'], flip: true }
];

const assets = { facades: {}, facades3d: {}, cast: {}, humans: {} };
let luasMesh = null;
let crossStreetGroup = null;
let baseSkyTex = null;
let introTime = 0;
let introBell1 = false;
let introBell2 = false;
const streetSegments = [];
const themeArches = [];
let roadTextures = [];
let activeThemeId = 'default';
let weatherMode = 'rain';

// ---------------------------------------------------------------------------
// Street Themes (Christmas, Halloween, Match Day, Workday, Black Friday, Sunny, 2 AM...)
// ---------------------------------------------------------------------------
const xmasStreetDecor = [];

function isChristmasMode() {
  return !!(STREET_THEMES[activeThemeId] && STREET_THEMES[activeThemeId].isChristmas);
}

const STREET_THEMES = {
  default: {
    name: 'Dublin Dusk', emoji: '🌆', isChristmas: false,
    bgHex: 0x4a5568, fogHex: 0x4a5568, fogDensity: 0.0068,
    hemiSky: 0xd8e8ff, hemiGround: 0x6b5648, hemiInt: 1.45,
    keyColor: 0xeef6ff, keyInt: 1.85, rimColor: 0xffcb96, rimInt: 1.25,
    lampColor: 0xffaa56, lampInt: 14, exposure: 1.25,
    weather: 'rain', weatherColor: 0xc8dcff, weatherOpacity: 0.22,
    buntCols: [0x169b62, 0xffffff, 0xff883e], bulbColor: 0xffb84d, showSkyTex: true
  },
  early_morning: {
    name: '7:00 AM Early Morning', emoji: '🌅', isChristmas: false,
    bgHex: 0x9ac6ec, fogHex: 0xcde3f5, fogDensity: 0.0044,
    hemiSky: 0xfff5e6, hemiGround: 0x8f7e6c, hemiInt: 1.6,
    keyColor: 0xffeacc, keyInt: 2.2, rimColor: 0x93c5fd, rimInt: 0.95,
    lampColor: 0xffe4a8, lampInt: 4, exposure: 1.30,
    weather: 'none', weatherColor: 0xffffff, weatherOpacity: 0,
    buntCols: [0x38bdf8, 0xfef08a, 0xffffff], bulbColor: 0xfff3b0, showSkyTex: false
  },
  morning_commute: {
    name: '9:00 AM Commute', emoji: '🌤️', isChristmas: false,
    bgHex: 0x7db3df, fogHex: 0xa6c6e0, fogDensity: 0.0052,
    hemiSky: 0xebf4ff, hemiGround: 0x69707a, hemiInt: 1.5,
    keyColor: 0xf8fafc, keyInt: 2.0, rimColor: 0xcbd5e1, rimInt: 1.0,
    lampColor: 0xfde68a, lampInt: 5, exposure: 1.24,
    weather: 'none', weatherColor: 0xc8dcff, weatherOpacity: 0,
    buntCols: [0x334155, 0x94a3b8, 0x0ea5e9], bulbColor: 0xe2e8f0, showSkyTex: true
  },
  midday: {
    name: '12:00 PM Midday', emoji: '☀️', isChristmas: false,
    bgHex: 0x5caaf2, fogHex: 0x8ec9fa, fogDensity: 0.0040,
    hemiSky: 0xffffff, hemiGround: 0x8e8372, hemiInt: 1.7,
    keyColor: 0xfffbe8, keyInt: 2.4, rimColor: 0xbae6fd, rimInt: 0.85,
    lampColor: 0xffe4a8, lampInt: 2, exposure: 1.32,
    weather: 'none', weatherColor: 0xffffff, weatherOpacity: 0,
    buntCols: [0x0ea5e9, 0xfef08a, 0xffffff], bulbColor: 0xfff3b0, showSkyTex: false
  },
  afternoon: {
    name: '2:30 PM Afternoon', emoji: '⛅', isChristmas: false,
    bgHex: 0x8c9eb0, fogHex: 0xa2b0bf, fogDensity: 0.0055,
    hemiSky: 0xf1f5f9, hemiGround: 0x5c626d, hemiInt: 1.45,
    keyColor: 0xfef3c7, keyInt: 1.85, rimColor: 0x93c5fd, rimInt: 1.05,
    lampColor: 0xfde68a, lampInt: 7, exposure: 1.24,
    weather: 'none', weatherColor: 0xffffff, weatherOpacity: 0,
    buntCols: [0x169b62, 0xffffff, 0xff883e], bulbColor: 0xfde68a, showSkyTex: true
  },
  golden_hour: {
    name: '5:00 PM Golden Hour', emoji: '🌇', isChristmas: false,
    bgHex: 0xd97a4a, fogHex: 0xc26c48, fogDensity: 0.0055,
    hemiSky: 0xffedd5, hemiGround: 0x7c2d12, hemiInt: 1.55,
    keyColor: 0xffb36b, keyInt: 2.25, rimColor: 0xf43f5e, rimInt: 1.35,
    lampColor: 0xfb923c, lampInt: 14, exposure: 1.28,
    weather: 'none', weatherColor: 0xffedd5, weatherOpacity: 0,
    buntCols: [0xf59e0b, 0xfb7185, 0xfef08a], bulbColor: 0xf59e0b, showSkyTex: false
  },
  rainy_dusk: {
    name: '6:30 PM Rainy Dusk', emoji: '🌧️', isChristmas: false,
    bgHex: 0x2a3548, fogHex: 0x2c3a4f, fogDensity: 0.0085,
    hemiSky: 0x93c5fd, hemiGround: 0x334155, hemiInt: 1.25,
    keyColor: 0xbfdbfe, keyInt: 1.55, rimColor: 0xf59e0b, rimInt: 1.3,
    lampColor: 0xfbbf24, lampInt: 18, exposure: 1.22,
    weather: 'rain', weatherColor: 0xbfdbfe, weatherOpacity: 0.38,
    buntCols: [0x38bdf8, 0x1e3a8a, 0xe2e8f0], bulbColor: 0xfbbf24, showSkyTex: true
  },
  twilight: {
    name: '8:00 PM Twilight', emoji: '🌆', isChristmas: false,
    bgHex: 0x252048, fogHex: 0x312352, fogDensity: 0.0074,
    hemiSky: 0xa5b4fc, hemiGround: 0x3b243e, hemiInt: 1.22,
    keyColor: 0xe0e7ff, keyInt: 1.65, rimColor: 0xfb923c, rimInt: 1.45,
    lampColor: 0xffb347, lampInt: 19, exposure: 1.28,
    weather: 'none', weatherColor: 0xc7d2fe, weatherOpacity: 0,
    buntCols: [0xf59e0b, 0x6366f1, 0xfde047], bulbColor: 0xffb84d, showSkyTex: false
  },
  late_evening: {
    name: '10:00 PM Late Evening', emoji: '🌃', isChristmas: false,
    bgHex: 0x15182d, fogHex: 0x1e2038, fogDensity: 0.0078,
    hemiSky: 0x818cf8, hemiGround: 0x1f2937, hemiInt: 1.15,
    keyColor: 0xfef08a, keyInt: 1.7, rimColor: 0xec4899, rimInt: 1.5,
    lampColor: 0xfacc15, lampInt: 20, exposure: 1.30,
    weather: 'rain', weatherColor: 0x93c5fd, weatherOpacity: 0.24,
    buntCols: [0xfacc15, 0xec4899, 0x1e293b], bulbColor: 0xfacc15, showSkyTex: false
  },
  midnight: {
    name: '12:00 AM Midnight', emoji: '🌑', isChristmas: false,
    bgHex: 0x0e1022, fogHex: 0x16172d, fogDensity: 0.0082,
    hemiSky: 0x60a5fa, hemiGround: 0x1e1b4b, hemiInt: 1.08,
    keyColor: 0xcbd5e1, keyInt: 1.55, rimColor: 0xf472b6, rimInt: 1.7,
    lampColor: 0xf472b6, lampInt: 20, exposure: 1.32,
    weather: 'none', weatherColor: 0xe2e8f0, weatherOpacity: 0,
    buntCols: [0x6366f1, 0xf472b6, 0x0ea5e9], bulbColor: 0x38bdf8, showSkyTex: false
  },
  after_hours: {
    name: '2:00 AM After-Hours', emoji: '🌙', isChristmas: false,
    bgHex: 0x0b0e1f, fogHex: 0x14132e, fogDensity: 0.0086,
    hemiSky: 0x38bdf8, hemiGround: 0x831843, hemiInt: 1.1,
    keyColor: 0x67e8f9, keyInt: 1.55, rimColor: 0xf472b6, rimInt: 1.85,
    lampColor: 0xf472b6, lampInt: 20, exposure: 1.34,
    weather: 'rain', weatherColor: 0x67e8f9, weatherOpacity: 0.28,
    buntCols: [0xec4899, 0x06b6d4, 0xa855f7], bulbColor: 0x22d3ee, showSkyTex: false
  },
  // --- Festive Christmas Themes (Levels 11–20) ---
  xmas_day: {
    name: 'Christmas Morning', emoji: '🎅', isChristmas: true,
    bgHex: 0x3d5c8a, fogHex: 0x5c7da8, fogDensity: 0.0052,
    hemiSky: 0xf0f9ff, hemiGround: 0x7f1d1d, hemiInt: 1.5,
    keyColor: 0xfff7e6, keyInt: 2.1, rimColor: 0xf87171, rimInt: 1.25,
    lampColor: 0xffd27a, lampInt: 18, exposure: 1.30,
    weather: 'snow', weatherColor: 0xffffff, weatherOpacity: 0.72,
    buntCols: [0xdc2626, 0x16a34a, 0xfde047], bulbColor: 0xfde047, showSkyTex: false
  },
  xmas_eve: {
    name: 'Christmas Dusk', emoji: '🎄', isChristmas: true,
    bgHex: 0x192a4f, fogHex: 0x253860, fogDensity: 0.0062,
    hemiSky: 0xdbeafe, hemiGround: 0x7f1d1d, hemiInt: 1.35,
    keyColor: 0xfff1c9, keyInt: 1.95, rimColor: 0xef4444, rimInt: 1.45,
    lampColor: 0xffd27a, lampInt: 22, exposure: 1.34,
    weather: 'snow', weatherColor: 0xffffff, weatherOpacity: 0.78,
    buntCols: [0xdc2626, 0x16a34a, 0xfde047], bulbColor: 0xfde047, showSkyTex: false
  },
  xmas_lights: {
    name: 'Christmas Lights', emoji: '✨', isChristmas: true,
    bgHex: 0x121c38, fogHex: 0x1d2b50, fogDensity: 0.0064,
    hemiSky: 0xfef08a, hemiGround: 0x7f1d1d, hemiInt: 1.3,
    keyColor: 0xffe4b5, keyInt: 1.95, rimColor: 0x22c55e, rimInt: 1.4,
    lampColor: 0xffb84d, lampInt: 24, exposure: 1.36,
    weather: 'snow', weatherColor: 0xffffff, weatherOpacity: 0.74,
    buntCols: [0xdc2626, 0xfde047, 0x16a34a], bulbColor: 0xff5a5f, showSkyTex: false
  },
  xmas_snowstorm: {
    name: 'Snowstorm', emoji: '❄️', isChristmas: true,
    bgHex: 0x2d3f5e, fogHex: 0x647896, fogDensity: 0.0096,
    hemiSky: 0xe0f2fe, hemiGround: 0x475569, hemiInt: 1.45,
    keyColor: 0xe0f2fe, keyInt: 1.85, rimColor: 0xf87171, rimInt: 1.3,
    lampColor: 0xffd27a, lampInt: 24, exposure: 1.35,
    weather: 'snow', weatherColor: 0xffffff, weatherOpacity: 0.90,
    buntCols: [0xdc2626, 0xffffff, 0x16a34a], bulbColor: 0xfef08a, showSkyTex: false
  },
  xmas_midnight: {
    name: 'Christmas Midnight', emoji: '🌟', isChristmas: true,
    bgHex: 0x0b162e, fogHex: 0x162447, fogDensity: 0.0068,
    hemiSky: 0xfde047, hemiGround: 0x7f1d1d, hemiInt: 1.25,
    keyColor: 0xfff3c4, keyInt: 1.85, rimColor: 0x4ade80, rimInt: 1.55,
    lampColor: 0xfde047, lampInt: 25, exposure: 1.38,
    weather: 'snow', weatherColor: 0xfef9c3, weatherOpacity: 0.80,
    buntCols: [0xdc2626, 0x16a34a, 0xfde047], bulbColor: 0xfde047, showSkyTex: false
  }
};

// 20-Level Campaign:
//   Levels 1–10: Time of Day (1,400 m -> 4,800 m)
//   Levels 11–20: Christmas Edition — 2× Longer! (2,800 m -> 9,600 m, Santa, Christmas Jumpers, Party Dresses, Lights & Xmas DnB!)
const LEVELS = [
  { id: 1, name: '7:00 AM Early Morning', theme: 'early_morning', goal: 1400, baseSpeed: 3.4, maxSpeed: 5.0, fill: [2, 2], mover: 0.08,
    types: ['dublin_shopper', 'two_shoppers', 'pedestrian_elder', 'pedestrian_diverse', 'cafe_girl'] },
  { id: 2, name: '9:00 AM Commute', theme: 'morning_commute', goal: 1750, baseSpeed: 3.8, maxSpeed: 5.6, fill: [2, 3], mover: 0.16,
    types: ['dublin_shopper', 'two_shoppers', 'pedestrian_elder', 'pedestrian_diverse', 'cafe_girl', 'tracksuit_lad', 'street_sweeper'] },
  { id: 3, name: '12:00 PM Midday', theme: 'midday', goal: 2100, baseSpeed: 4.1, maxSpeed: 6.1, fill: [2, 3], mover: 0.22,
    types: ['dublin_shopper', 'cafe_girl', 'tracksuit_lad', 'gaa_pub_fan', 'seagull_eating'] },
  { id: 4, name: '2:30 PM Afternoon', theme: 'afternoon', goal: 2450, baseSpeed: 4.4, maxSpeed: 6.6, fill: [3, 3], mover: 0.28,
    types: ['dublin_shopper', 'two_shoppers', 'cafe_girl', 'busker_musician', 'tracksuit_lad', 'pedestrian_diverse'] },
  { id: 5, name: '5:00 PM Golden Hour', theme: 'golden_hour', goal: 2800, baseSpeed: 4.7, maxSpeed: 7.0, fill: [3, 4], mover: 0.34,
    types: ['dublin_shopper', 'cafe_girl', 'busker_musician', 'gaa_pub_fan', 'seagull_eating', 'seagull_fly'] },
  { id: 6, name: '6:30 PM Rainy Dusk', theme: 'rainy_dusk', goal: 3150, baseSpeed: 5.0, maxSpeed: 7.5, fill: [3, 4], mover: 0.40,
    types: ['dublin_shopper', 'cafe_girl', 'delivery_ebike', 'delivery_ebike', 'tracksuit_lad', 'seagull_fly', 'street_sweeper'] },
  { id: 7, name: '8:00 PM Twilight', theme: 'twilight', goal: 3500, baseSpeed: 5.3, maxSpeed: 8.0, fill: [3, 4], mover: 0.45,
    types: ['nightout_crew', 'nightout_crew', 'tracksuit_lad', 'delivery_ebike', 'seagull_fly', 'cafe_girl'] },
  { id: 8, name: '10:00 PM Late Evening', theme: 'late_evening', goal: 3850, baseSpeed: 5.6, maxSpeed: 8.4, fill: [3, 4], mover: 0.50,
    types: ['dublin_shopper', 'two_shoppers', 'cafe_girl', 'busker_musician', 'gaa_pub_fan', 'nightout_crew', 'street_sleeper', 'seagull_fly', 'street_sweeper'] },
  { id: 9, name: '12:00 AM Midnight', theme: 'midnight', goal: 4200, baseSpeed: 6.0, maxSpeed: 8.9, fill: [3, 4], mover: 0.56,
    types: ['nightout_crew', 'delivery_ebike', 'gaa_pub_fan', 'street_sleeper', 'horse_carriage', 'horse_poop', 'seagull_fly', 'street_sweeper'] },
  { id: 10, name: '2:00 AM After-Hours', theme: 'after_hours', goal: 4800, baseSpeed: 6.4, maxSpeed: 9.6, fill: [4, 4], mover: 0.65,
    types: ['dublin_shopper', 'two_shoppers', 'cafe_girl', 'tracksuit_lad', 'gaa_pub_fan', 'delivery_ebike', 'busker_musician', 'nightout_crew', 'street_sleeper', 'horse_carriage', 'horse_poop', 'seagull_eating', 'seagull_fly', 'street_sweeper'] },
  // --- Levels 11–20: Christmas on Henry Street (2× longer!) ---
  { id: 11, name: 'Christmas Morning', theme: 'xmas_day', goal: 2800, baseSpeed: 4.0, maxSpeed: 5.8, fill: [2, 3], mover: 0.22,
    types: ['dublin_shopper', 'two_shoppers', 'cafe_girl', 'tracksuit_lad', 'nightout_crew', 'santa_claus'] },
  { id: 12, name: 'Christmas Dusk', theme: 'xmas_eve', goal: 3500, baseSpeed: 4.4, maxSpeed: 6.4, fill: [3, 3], mover: 0.28,
    types: ['dublin_shopper', 'cafe_girl', 'tracksuit_lad', 'nightout_crew', 'santa_claus', 'busker_musician', 'horse_carriage'] },
  { id: 13, name: 'Henry St Lights', theme: 'xmas_lights', goal: 4200, baseSpeed: 4.8, maxSpeed: 6.9, fill: [3, 4], mover: 0.34,
    types: ['tracksuit_lad', 'tracksuit_lad', 'nightout_crew', 'nightout_crew', 'santa_claus', 'gaa_pub_fan'] },
  { id: 14, name: 'Arnotts Windows', theme: 'xmas_eve', goal: 4900, baseSpeed: 5.1, maxSpeed: 7.4, fill: [3, 4], mover: 0.38,
    types: ['dublin_shopper', 'two_shoppers', 'cafe_girl', 'tracksuit_lad', 'nightout_crew', 'santa_claus', 'seagull_eating', 'busker_musician', 'horse_carriage'] },
  { id: 15, name: 'Mulled Wine Dusk', theme: 'xmas_lights', goal: 5600, baseSpeed: 5.4, maxSpeed: 7.9, fill: [3, 4], mover: 0.44,
    types: ['nightout_crew', 'tracksuit_lad', 'cafe_girl', 'santa_claus', 'gaa_pub_fan', 'delivery_ebike', 'seagull_fly', 'street_sweeper'] },
  { id: 16, name: '12 Pubs of Xmas', theme: 'xmas_midnight', goal: 6300, baseSpeed: 5.7, maxSpeed: 8.3, fill: [3, 4], mover: 0.48,
    types: ['nightout_crew', 'nightout_crew', 'tracksuit_lad', 'gaa_pub_fan', 'santa_claus', 'delivery_ebike', 'street_sleeper', 'horse_carriage'] },
  { id: 17, name: 'Christmas Eve Rush', theme: 'xmas_snowstorm', goal: 7000, baseSpeed: 6.0, maxSpeed: 8.8, fill: [3, 4], mover: 0.54,
    types: ['dublin_shopper', 'two_shoppers', 'tracksuit_lad', 'nightout_crew', 'santa_claus', 'delivery_ebike', 'busker_musician', 'seagull_fly', 'street_sweeper'] },
  { id: 18, name: 'Dublin Snowstorm', theme: 'xmas_snowstorm', goal: 7700, baseSpeed: 6.3, maxSpeed: 9.2, fill: [4, 4], mover: 0.58,
    types: ['tracksuit_lad', 'nightout_crew', 'santa_claus', 'delivery_ebike', 'horse_carriage', 'horse_poop', 'seagull_fly'] },
  { id: 19, name: 'Sleigh Bell Chaos', theme: 'xmas_midnight', goal: 8400, baseSpeed: 6.6, maxSpeed: 9.6, fill: [4, 4], mover: 0.62,
    types: ['tracksuit_lad', 'nightout_crew', 'santa_claus', 'santa_claus', 'gaa_pub_fan', 'delivery_ebike', 'horse_carriage', 'horse_poop', 'busker_musician', 'street_sweeper'] },
  { id: 20, name: 'Christmas Miracle', theme: 'xmas_lights', goal: 9600, baseSpeed: 7.0, maxSpeed: 10.2, fill: [4, 4], mover: 0.68,
    types: ['dublin_shopper', 'two_shoppers', 'cafe_girl', 'tracksuit_lad', 'nightout_crew', 'santa_claus', 'gaa_pub_fan', 'delivery_ebike', 'busker_musician', 'street_sleeper', 'horse_carriage', 'horse_poop', 'seagull_eating', 'seagull_fly', 'street_sweeper'] }
];

function applyStreetTheme(themeId) {
  const th = STREET_THEMES[themeId] || STREET_THEMES.default;
  activeThemeId = themeId in STREET_THEMES ? themeId : 'default';
  weatherMode = th.weather;

  const bgCol = new THREE.Color(th.bgHex);
  scene.fog.color.setHex(th.fogHex);
  scene.fog.density = th.fogDensity;
  if (th.showSkyTex && baseSkyTex) {
    scene.background = baseSkyTex;
    scene.backgroundIntensity = 1.15;
  } else {
    scene.background = bgCol;
    scene.backgroundIntensity = 1.0;
  }

  hemi.color.setHex(th.hemiSky);
  hemi.groundColor.setHex(th.hemiGround);
  hemi.intensity = th.hemiInt;
  skyLight.color.setHex(th.keyColor);
  skyLight.intensity = th.keyInt;
  rimLight.color.setHex(th.rimColor);
  rimLight.intensity = th.rimInt;
  const styleExpMult = visualStyle === 'retro95' ? 1.12 : (visualStyle === 'comic' ? 1.04 : 1.0);
  renderer.toneMappingExposure = th.exposure * styleExpMult;
  lampLights.forEach((l) => {
    l.color.setHex(th.lampColor);
    l.intensity = th.lampInt;
  });

  if (typeof rainLines !== 'undefined' && rainLines) {
    rainLines.visible = RAIN_COUNT > 0 && th.weather !== 'none';
    rainLines.material.color.setHex(th.weatherColor);
    rainLines.material.opacity = th.weatherOpacity;
  }

  for (const arch of themeArches) {
    if (arch.bulbMat) {
      if (arch.bulbMat.emissive) arch.bulbMat.emissive.setHex(0xffd426);
      if (arch.bulbMat.color) arch.bulbMat.color.setHex(0xffd426);
    }
    arch.buntMats.forEach((bm, idx) => {
      bm.color.setHex(th.buntCols[idx % th.buntCols.length]);
    });
  }

  for (const xg of xmasStreetDecor) {
    xg.visible = !!th.isChristmas;
  }
  if (Audio && typeof Audio.setMusicTheme === 'function') {
    Audio.setMusicTheme(th.isChristmas ? 'christmas' : 'default');
  }
  if (visualStyle !== 'normal' && typeof scene !== 'undefined' && scene) {
    applyVisualStyleToObject(scene);
  }
}

// ---------------------------------------------------------------------------
// Ultra-Lite Procedural Textures & Low-Poly Models (ZERO downloads needed!)
// ---------------------------------------------------------------------------
function makeLiteCobbleTex(rx = 3, ry = 40) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#474e59';
  g.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 16;
    for (let col = -1; col < 5; col++) {
      const shade = 78 + ((row * 17 + col * 31) & 31);
      g.fillStyle = `rgb(${shade},${shade + 3},${shade + 9})`;
      g.fillRect(col * 32 + off + 2, row * 16 + 2, 28, 12);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const liteFacadeTexCache = {};
function makeLiteFacadeTex(key) {
  if (liteFacadeTexCache[key]) return liteFacadeTexCache[key];
  const palettes = {
    arnotts: { wall: '#8f3a2e', trim: '#e8d7bd', win: '#fde68a', aw: '#11352a' },
    penneys: { wall: '#d6dce5', trim: '#1e3a8a', win: '#bae6fd', aw: '#16399a' },
    georgian: { wall: '#9a4f3a', trim: '#f5efe6', win: '#fcd34d', aw: '#7a1418' },
    stone: { wall: '#78716c', trim: '#e7e5e4', win: '#fde68a', aw: '#1f2937' }
  };
  const pal = palettes[key] || palettes.georgian;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = pal.wall;
  g.fillRect(0, 0, 128, 128);
  // Cornice & ground fascia
  g.fillStyle = pal.trim;
  g.fillRect(0, 0, 128, 8);
  g.fillRect(0, 82, 128, 10);
  g.fillStyle = pal.aw;
  g.fillRect(0, 92, 128, 36);
  // Windows
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 4; col++) {
      const wx = 10 + col * 30;
      const wy = 18 + r * 30;
      g.fillStyle = pal.trim;
      g.fillRect(wx - 2, wy - 2, 18, 22);
      g.fillStyle = (r + col) % 3 === 0 ? '#1e293b' : pal.win;
      g.fillRect(wx, wy, 14, 18);
    }
  }
  // Shop windows
  for (let col = 0; col < 2; col++) {
    g.fillStyle = pal.win;
    g.fillRect(10 + col * 62, 100, 48, 24);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  liteFacadeTexCache[key] = t;
  return t;
}

const liteGeos = {
  box: new THREE.BoxGeometry(1, 1, 1),
  head: new THREE.SphereGeometry(0.145, 8, 6),
  wheel: new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 8)
};

function makeLiteSpire() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2, emissive: 0x334155, emissiveIntensity: 0.35 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 120, 8), mat);
  cone.position.y = 60;
  g.add(cone);
  return g;
}

const LITE_HUMAN_COLORS = {
  player_dublin: { coat: 0x059669, pants: 0x1e3a8a, hat: 0xf59e0b, skin: 0xfde68a },
  cafe_girl: { coat: 0x1f2937, pants: 0x2563eb, hat: 0x7c2d12, skin: 0xfde68a },
  gaa_pub_fan: { coat: 0x16a34a, stripe: 0xdc2626, pants: 0x111827, hat: 0x15803d, skin: 0xfed7aa },
  tracksuit_lad: { coat: 0x64748b, pants: 0x334155, hat: 0x0f172a, skin: 0xfed7aa },
  yup_bro_mate: { coat: 0x475569, pants: 0x1e293b, hat: 0x0f172a, skin: 0xfed7aa },
  dublin_shopper: { coat: 0x0284c7, pants: 0x1e293b, hat: 0x78350f, skin: 0xfde68a },
  pedestrian_elder: { coat: 0x92400e, pants: 0x374151, hat: 0xd1d5db, skin: 0xfcd5b5 },
  pedestrian_diverse: { coat: 0xd97706, pants: 0x1f2937, hat: 0x111827, skin: 0x8d5524 },
  busker_musician: { coat: 0x0f766e, pants: 0x1f2937, hat: 0x451a03, skin: 0xfde68a },
  nightout_crew: { coat: 0xec4899, pants: 0x111827, hat: 0x1e1b4b, skin: 0xfde68a },
  delivery_ebike: { coat: 0x111827, pants: 0x0f172a, hat: 0x0f172a, skin: 0xfed7aa, bag: 0x14b8a6 }
};

function makeLiteHuman(key, scale = 1.0) {
  const pal = LITE_HUMAN_COLORS[key] || { coat: 0x64748b, pants: 0x1e293b, hat: 0x334155, skin: 0xfde68a };
  const g = new THREE.Group();
  const coatMat = new THREE.MeshLambertMaterial({ color: pal.coat });
  const pantsMat = new THREE.MeshLambertMaterial({ color: pal.pants });
  const skinMat = new THREE.MeshLambertMaterial({ color: pal.skin });
  const hatMat = new THREE.MeshLambertMaterial({ color: pal.hat });

  // Legs
  for (const sx of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(liteGeos.box, pantsMat);
    leg.scale.set(0.15, 0.68, 0.16);
    leg.position.set(sx, 0.34, 0);
    g.add(leg);
  }
  // Torso
  const torso = new THREE.Mesh(liteGeos.box, coatMat);
  torso.scale.set(0.42, 0.56, 0.24);
  torso.position.set(0, 0.96, 0);
  g.add(torso);
  if (pal.stripe) {
    const stripe = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: pal.stripe }));
    stripe.scale.set(0.43, 0.16, 0.25);
    stripe.position.set(0, 0.98, 0);
    g.add(stripe);
  }
  // Arms
  for (const sx of [-0.28, 0.28]) {
    const arm = new THREE.Mesh(liteGeos.box, coatMat);
    arm.scale.set(0.12, 0.48, 0.14);
    arm.position.set(sx, 0.96, 0);
    g.add(arm);
  }
  // Head + hair/beanie
  const head = new THREE.Mesh(liteGeos.head, skinMat);
  head.position.set(0, 1.42, 0);
  g.add(head);
  const hat = new THREE.Mesh(liteGeos.box, hatMat);
  hat.scale.set(0.29, 0.14, 0.29);
  hat.position.set(0, 1.52, -0.01);
  g.add(hat);

  // Special props for readability
  if (key === 'delivery_ebike') {
    const box = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: pal.bag || 0x14b8a6 }));
    box.scale.set(0.44, 0.42, 0.38);
    box.position.set(0, 1.12, -0.30);
    g.add(box);
    for (const wz of [-0.45, 0.45]) {
      const w = new THREE.Mesh(liteGeos.wheel, new THREE.MeshLambertMaterial({ color: 0x0f172a }));
      w.rotation.z = Math.PI / 2;
      w.position.set(0, 0.28, wz);
      g.add(w);
    }
  } else if (key === 'dublin_shopper') {
    const bag = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: 0x92400e }));
    bag.scale.set(0.22, 0.30, 0.14);
    bag.position.set(0.32, 0.62, 0.05);
    g.add(bag);
  } else if (key === 'busker_musician') {
    const gtr = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: 0xb45309 }));
    gtr.scale.set(0.18, 0.54, 0.12);
    gtr.rotation.z = 0.5;
    gtr.position.set(0.12, 0.92, 0.18);
    g.add(gtr);
  }

  g.scale.setScalar(scale);
  return g;
}

function makeLiteProp(key, scale = 1.0) {
  const g = new THREE.Group();
  if (key === 'horse_carriage') {
    const body = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: 0x78350f }));
    body.scale.set(1.75, 1.3, 2.2);
    body.position.set(0, 1.1, -0.6);
    g.add(body);
    const horse = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: 0x451a03 }));
    horse.scale.set(0.7, 1.1, 1.5);
    horse.position.set(0, 0.9, 1.2);
    g.add(horse);
  } else if (key === 'horse_poop') {
    const mound = new THREE.Mesh(liteGeos.head, new THREE.MeshLambertMaterial({ color: 0x5c3818 }));
    mound.scale.set(2.2, 1.1, 2.2);
    mound.position.set(0, 0.16, 0);
    g.add(mound);
  } else if (key === 'seagull_eating' || key === 'seagull_fly') {
    const body = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
    body.scale.set(0.32, 0.24, 0.42);
    body.position.y = key === 'seagull_fly' ? 0 : 0.22;
    g.add(body);
    const wings = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }));
    wings.scale.set(key === 'seagull_fly' ? 1.15 : 0.5, 0.06, 0.22);
    wings.position.y = key === 'seagull_fly' ? 0.06 : 0.26;
    g.add(wings);
    const beak = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: 0xf59e0b }));
    beak.scale.set(0.09, 0.09, 0.16);
    beak.position.set(0, key === 'seagull_fly' ? 0.02 : 0.26, 0.26);
    g.add(beak);
  } else if (key === 'street_sleeper') {
    const bag = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: 0x5b21b6 }));
    bag.scale.set(0.65, 0.34, 1.55);
    bag.position.y = 0.18;
    g.add(bag);
  }
  g.scale.setScalar(scale);
  return g;
}

function makeLiteCollectible(kind) {
  const g = new THREE.Group();
  if (kind === 'pint') {
    const glass = new THREE.Mesh(liteGeos.cyl, new THREE.MeshLambertMaterial({ color: 0x111111 }));
    glass.scale.set(0.18, 0.42, 0.18);
    g.add(glass);
    const foam = new THREE.Mesh(liteGeos.cyl, new THREE.MeshLambertMaterial({ color: 0xfef3c7 }));
    foam.scale.set(0.19, 0.12, 0.19);
    foam.position.y = 0.24;
    g.add(foam);
  } else if (kind === 'spicebag') {
    const bag = new THREE.Mesh(liteGeos.box, new THREE.MeshLambertMaterial({ color: 0xf97316 }));
    bag.scale.set(0.42, 0.52, 0.28);
    g.add(bag);
  } else if (kind === 'megabomb') {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xff3b30 })
    );
    g.add(orb);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.055, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    g.add(ring);
  } else if (kind === 'magnet') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.085, 8, 18, Math.PI * 1.4),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
    );
    ring.rotation.z = Math.PI * 0.8;
    g.add(ring);
    const cap = new THREE.Mesh(liteGeos.box, new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    cap.scale.set(0.18, 0.14, 0.14);
    cap.position.set(0.24, -0.18, 0);
    g.add(cap);
  }
  return g;
}

// ---------------------------------------------------------------------------
// Signs
// ---------------------------------------------------------------------------
function makeSign(text, bg, fg, w, h) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.max(48, Math.round((1024 * h) / w));
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg;
  g.font = `700 ${Math.round(c.height * 0.62)}px "Uncial Antiqua", "Georgia", serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = fg;
  g.shadowBlur = 14;
  g.fillText(text, c.width / 2, c.height / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const ce = document.createElement('canvas');
  ce.width = c.width;
  ce.height = c.height;
  const ge = ce.getContext('2d');
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, ce.width, ce.height);
  ge.fillStyle = fg;
  ge.font = g.font;
  ge.textAlign = 'center';
  ge.textBaseline = 'middle';
  ge.fillText(text, ce.width / 2, ce.height / 2 + 4);
  const etex = new THREE.CanvasTexture(ce);
  etex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: etex,
    emissive: 0xffffff,
    emissiveIntensity: 0.68,
    roughness: 0.36,
    metalness: 0.14
  });
  const signGrp = new THREE.Group();
  const face = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mat);
  signGrp.add(face);
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.45, metalness: 0.6 })
  );
  frame.position.z = -0.025;
  signGrp.add(frame);
  return signGrp;
}

function applyWetPuddleShader(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = roadUniforms.uTime;
    shader.uniforms.uScrollZ = roadUniforms.uScrollZ;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uTime;
        uniform float uScrollZ;
        varying vec3 vWorldPos;
        float h21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
            mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float rainRipple(vec2 p, float t) {
          vec2 cell = floor(p);
          vec2 f = fract(p) - 0.5;
          float rnd = h21(cell);
          float age = fract(t * (0.8 + rnd * 0.6) + rnd * 7.3);
          float d = length(f);
          float ring = smoothstep(0.04, 0.0, abs(d - age * 0.44));
          return ring * (1.0 - age) * step(0.35, rnd);
        }
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        vec2 pUV = vec2(vWorldPos.x * 0.24, (vWorldPos.z - uScrollZ) * 0.19);
        float pN = vnoise(pUV) * 0.62 + vnoise(pUV * 2.35 + 4.1) * 0.28 + vnoise(pUV * 5.2) * 0.10;
        float puddle = smoothstep(0.51, 0.64, pN);
        diffuseColor.rgb *= mix(0.86, 0.40, puddle);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        float rip = rainRipple(vec2(vWorldPos.x * 1.9, (vWorldPos.z - uScrollZ) * 1.9), uTime)
                  + rainRipple(vec2(vWorldPos.x * 2.7 + 3.1, (vWorldPos.z - uScrollZ) * 2.7), uTime * 1.15);
        roughnessFactor = mix(clamp(roughnessFactor * 0.92, 0.36, 0.85), 0.055, puddle);
        roughnessFactor = clamp(roughnessFactor - rip * 0.03 * puddle, 0.035, 0.9);
        `
      );
  };
}

// ---------------------------------------------------------------------------
// Street construction (Wet-Puddle Cobblestone Road + Raised Dublin Sidewalks!)
// ---------------------------------------------------------------------------
function buildRoad(diff, nor, rough) {
  const length = 340;
  const zCenter = -length / 2 + 32; // extends seamlessly from z = -308 to z = +32 (ZERO seam!)

  const cloneRep = (tex, rx, ry) => {
    if (!tex) return null;
    const t = tex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return t;
  };

  // Centre Henry St Granite Cobblestone Carriageway (x = -4.65..+4.65, width 9.3m)
  const cDiff = cloneRep(diff, 3.6, length / 2.6);
  const cNor = cloneRep(nor, 3.6, length / 2.6);
  const cRough = cloneRep(rough, 3.6, length / 2.6);
  roadTextures = [cDiff, cNor, cRough].filter(Boolean);

  const roadMat = new THREE.MeshPhysicalMaterial({
    map: cDiff || (ULTRA_LITE ? makeLiteCobbleTex(3.6, length / 2.6) : null),
    normalMap: ULTRA_LITE ? null : cNor,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: ULTRA_LITE ? null : cRough,
    roughness: ULTRA_LITE ? 0.85 : 0.72,
    metalness: 0.04,
    clearcoat: ULTRA_LITE ? 0 : 0.34,
    clearcoatRoughness: 0.22,
    color: ULTRA_LITE ? 0x6b7280 : 0x7a808a,
    envMapIntensity: ULTRA_LITE ? 0.2 : 0.85
  });
  if (!ULTRA_LITE) applyWetPuddleShader(roadMat);
  roadMat.userData._keepWet = true;

  const road = new THREE.Mesh(new THREE.PlaneGeometry(STREET_HALF * 2 + 8, length), roadMat);
  road.userData._styleRole = 'env';
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.004, zCenter);
  road.receiveShadow = true;
  scene.add(road);

  // Subtle wet lane guidance strips for readable 5-lane Tetris weaving
  const stripMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c8,
    transparent: true,
    opacity: 0.042,
    depthWrite: false
  });
  for (let i = -2; i <= 1; i++) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.04, length), stripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set((i + 0.5) * LANE_W, 0.009, zCenter);
    scene.add(strip);
  }

  // Shared Raised Dublin Flagstone Sidewalks, Kerbstones & Gutters
  // Attached per scrolling segment (+ O'Connell St corner) so sidewalks NEVER cut off on either end!
  const sDiff = cloneRep(diff, 1.4, SEG_LEN / 3.4);
  const sNor = cloneRep(nor, 1.4, SEG_LEN / 3.4);
  const sRough = cloneRep(rough, 1.4, SEG_LEN / 3.4);

  streetAssets.sidewalkMat = new THREE.MeshStandardMaterial({
    map: sDiff,
    normalMap: sNor,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: sRough,
    roughness: 0.72,
    metalness: 0.02,
    color: 0x9aa0aa,
    envMapIntensity: 0.55
  });
  streetAssets.kerbMat = new THREE.MeshStandardMaterial({ color: 0x5c626d, roughness: 0.48, metalness: 0.08 });
  streetAssets.gutterMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.25, metalness: 0.35 });
  streetAssets.grateMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.35, metalness: 0.75 });
  streetAssets.bollardMat = new THREE.MeshStandardMaterial({ color: 0x0c0e12, roughness: 0.35, metalness: 0.85 });
  streetAssets.goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a938, roughness: 0.25, metalness: 0.90 });

  // Perpendicular O'Connell St / An Post GPO Luas Cross-Street (z = +3.4)
  // Includes wide textured granite avenue floor along X (-120..+120) so Luas vista never shows open void!
  crossStreetGroup = new THREE.Group();
  crossStreetGroup.userData._styleRole = 'env';
  const oconDiff = cloneRep(diff, 36, 3.5);
  const oconNor = cloneRep(nor, 36, 3.5);
  const oconMat = new THREE.MeshStandardMaterial({
    map: oconDiff,
    normalMap: oconNor,
    roughness: 0.56,
    metalness: 0.08,
    color: 0x5c626e
  });
  const oconRoad = new THREE.Mesh(new THREE.PlaneGeometry(240, 26), oconMat);
  oconRoad.rotation.x = -Math.PI / 2;
  oconRoad.position.set(0, 0.002, 5.5);
  oconRoad.receiveShadow = true;
  crossStreetGroup.add(oconRoad);

  // Corner return sidewalks connecting Henry St (z = -10.8) cleanly to O'Connell St crossing (z = +1.0)!
  const cornerLen = 11.82;
  const cornerZ = -4.9;
  for (const side of [-1, 1]) {
    const cWalk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, cornerLen), streetAssets.sidewalkMat);
    cWalk.position.set(side * 5.85, 0.04, cornerZ);
    cWalk.receiveShadow = true;
    crossStreetGroup.add(cWalk);
    const cKerb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.095, cornerLen), streetAssets.kerbMat);
    cKerb.position.set(side * 4.62, 0.048, cornerZ);
    cKerb.receiveShadow = true;
    crossStreetGroup.add(cKerb);
    const cGutter = new THREE.Mesh(new THREE.PlaneGeometry(0.18, cornerLen), streetAssets.gutterMat);
    cGutter.rotation.x = -Math.PI / 2;
    cGutter.position.set(side * 4.46, 0.008, cornerZ);
    crossStreetGroup.add(cGutter);
  }

  if (assets.oconnell) {
    crossStreetGroup.add(assets.oconnell.clone(true));
    const gpoSign = makeSign('AN POST  •  GPO DUBLIN', '#064e26', '#fde047', 12.2, 1.05);
    gpoSign.position.set(19.3, 4.42, -2.92);
    crossStreetGroup.add(gpoSign);

    const luasSign = makeSign('LUAS RED LINE  •  O\'CONNELL ST', '#3b1578', '#fbbf24', 4.3, 0.42);
    luasSign.position.set(-9.8, 3.05, 1.52);
    crossStreetGroup.add(luasSign);

    const westSign = makeSign('O\'CONNELL STREET', '#0f3d38', '#fef08a', 11.5, 0.72);
    westSign.position.set(-19.3, 3.88, -2.92);
    crossStreetGroup.add(westSign);
  } else {
    const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.22 });
    for (const rz of [2.68, 4.12]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(140, 0.04, 0.09), railMat);
      rail.position.set(0, 0.025, rz);
      crossStreetGroup.add(rail);
    }
  }
  scene.add(crossStreetGroup);
}

const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: 0.8 });
const massMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.95 });
const streetAssets = {};

function buildDublinBin() {
  const grp = new THREE.Group();
  const mBody = new THREE.MeshStandardMaterial({ color: 0x0d3320, roughness: 0.42, metalness: 0.55 });
  const mGold = new THREE.MeshStandardMaterial({ color: 0xd4a938, roughness: 0.3, metalness: 0.85 });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.92, 12), mBody);
  cyl.position.y = 0.46;
  cyl.castShadow = true;
  grp.add(cyl);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), mBody);
  cap.position.y = 0.96;
  grp.add(cap);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.226, 0.226, 0.05, 12), mGold);
  band.position.y = 0.72;
  grp.add(band);
  return grp;
}

const festoonWireMat = new THREE.MeshBasicMaterial({ color: 0x181a20 });
const festoonBulbGeo = new THREE.SphereGeometry(0.068, 8, 6);
const festoonBulbMat = new THREE.MeshBasicMaterial({
  color: 0xffd426,
  toneMapped: false
});
festoonBulbMat.userData._skipStyle = true;

function buildFestoonStrand(withBunting = false) {
  const g = new THREE.Group();
  const pts = [];
  const count = 13;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = (t - 0.5) * 13.6;
    const sag = 4 * t * (1 - t) * 0.85;
    pts.push(new THREE.Vector3(x, 6.45 - sag, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.015, 5, false), festoonWireMat);
  g.add(wire);
  const festoon = { group: g, buntMats: [], bulbMat: festoonBulbMat };
  const buntCols = [0x169b62, 0xffffff, 0xff883e]; // Irish tricolour festival pennants!
  for (let i = 1; i < count; i++) {
    const p = pts[i];
    const b = new THREE.Mesh(festoonBulbGeo, festoonBulbMat);
    b.position.set(p.x, p.y - 0.06, p.z);
    g.add(b);
    if (withBunting && i % 2 === 0) {
      const bm = new THREE.MeshStandardMaterial({ color: buntCols[(i / 2) % 3], roughness: 0.72 });
      festoon.buntMats.push(bm);
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 3), bm);
      flag.rotation.z = Math.PI;
      flag.position.set(p.x, p.y - 0.24, p.z);
      g.add(flag);
    }
  }
  themeArches.push(festoon);
  return g;
}

function buildFlowerBasket() {
  const grp = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.85 })
  );
  pot.rotation.x = Math.PI;
  grp.add(pot);
  const cols = [0xd9265e, 0xf59e0b, 0xa855f7, 0x22c55e];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 7, 6),
      new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.65 })
    );
    fl.position.set(Math.cos(a) * 0.14, 0.12 + (i % 2) * 0.05, Math.sin(a) * 0.14);
    grp.add(fl);
  }
  return grp;
}

function buildFacadeSide(seg, side, entry, segIdx) {
  const cfg = FACADES[entry.f];
  const width = SEG_LEN;
  const height = 12.4;
  const x = side * STREET_HALF;

  // Seamless segment-locked raised Dublin footpath + bevelled kerbstone + drainage gutter + storm grates + bollards!
  if (streetAssets.sidewalkMat) {
    const sWalk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, SEG_LEN + 0.04), streetAssets.sidewalkMat);
    sWalk.position.set(side * 5.85, 0.04, 0);
    sWalk.receiveShadow = true;
    seg.add(sWalk);

    const sKerb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.095, SEG_LEN + 0.04), streetAssets.kerbMat);
    sKerb.position.set(side * 4.62, 0.048, 0);
    sKerb.receiveShadow = true;
    seg.add(sKerb);

    const sGutter = new THREE.Mesh(new THREE.PlaneGeometry(0.18, SEG_LEN + 0.04), streetAssets.gutterMat);
    sGutter.rotation.x = -Math.PI / 2;
    sGutter.position.set(side * 4.46, 0.008, 0);
    seg.add(sGutter);

    for (const gz of [-7.0, 0.0, 7.0]) {
      const grate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.015, 0.42), streetAssets.grateMat);
      grate.position.set(side * 4.46, 0.011, gz);
      seg.add(grate);
    }

    for (const bz of [-8.0, 0.0, 8.0]) {
      const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.86, 10), streetAssets.bollardMat);
      bol.position.set(side * 4.78, 0.51, bz);
      bol.castShadow = true;
      seg.add(bol);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), streetAssets.goldMat);
      cap.position.set(side * 4.78, 0.94, bz);
      seg.add(cap);
    }
  }

  const model3d = assets.facades3d[entry.f];
  if (model3d) {
    // Real 3D Blender architectural building block (varied rooflines, pilasters, balconies, canopies!)
    const b = model3d.clone(true);
    b.position.set(x, 0.08, 0);
    b.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
    seg.add(b);
    if (entry.f === 'arnotts' && entry.signs[0] === 'ARNOTTS' && assets.arnottsXmasSign) {
      const xs = assets.arnottsXmasSign.clone(true);
      xs.position.set(x, 0.08, 0);
      xs.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      seg.add(xs);
    }
  } else {
    const fa = assets.facades[entry.f];
    const mat = fa
      ? new THREE.MeshStandardMaterial({
        map: entry.flip ? fa.mapFlip : fa.map,
        emissiveMap: entry.flip ? fa.emFlip : fa.em,
        emissive: 0xffffff,
        emissiveIntensity: 0.45,
        roughness: 0.78
      })
      : new THREE.MeshLambertMaterial({
        map: makeLiteFacadeTex(entry.f),
        color: 0xffffff
      });
    const facade = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    facade.position.set(x, height / 2, 0);
    facade.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    facade.receiveShadow = true;
    seg.add(facade);
  }

  // Crisp framed shop signs mounted cleanly along the projecting fascia
  cfg.signs.forEach((s, idx) => {
    const text = entry.signs[idx];
    if (!text) return;
    const sign = makeSign(text, s.bg, s.fg, s.w, s.h);
    const u = entry.flip ? 1 - s.u : s.u;
    const zLocal = (side < 0 ? -1 : 1) * (u - 0.5) * width;
    sign.position.set(x - side * 0.36, s.y * height + 0.08, zLocal);
    sign.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    seg.add(sign);
  });

  if (assets.lamp) {
    for (const lz of [-5.5, 5.5]) {
      const lamp = assets.lamp.clone();
      lamp.position.set(side * 4.95, 0.08, lz);
      seg.add(lamp);
      const basket = buildFlowerBasket();
      basket.position.set(side * 4.70, 4.18, lz);
      seg.add(basket);
      seg.userData.lights.push({ kind: 'lamp', local: new THREE.Vector3(side * 4.95, 5.05, lz), color: 0xffaa56 });
    }
  } else {
    seg.userData.lights.push({ kind: 'lamp', local: new THREE.Vector3(side * 4.95, 5.05, 0), color: 0xffaa56 });
  }

  // Iconic Henry St flower/wrapping-paper market stalls & green Dublin bins on the raised sidewalk
  if (assets.marketStall && (segIdx + (side > 0 ? 1 : 0)) % 2 === 0) {
    const stall = assets.marketStall.clone(true);
    stall.position.set(side * 5.85, 0.08, side > 0 ? -1.5 : 2.2);
    stall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    stall.scale.setScalar(0.92);
    seg.add(stall);
  }
  const bin = buildDublinBin();
  bin.position.set(side * 4.88, 0.08, side > 0 ? 3.8 : -3.4);
  seg.add(bin);

  seg.userData.lights.push(
    { kind: 'spill', local: new THREE.Vector3(side * 5.6, 3.2, -4), color: cfg.light },
    { kind: 'spill', local: new THREE.Vector3(side * 5.6, 3.2, 5), color: cfg.light }
  );
}

function buildXmasStreetDecor() {
  const g = new THREE.Group();
  const bulbCols = [0xffd426, 0xffbe0b, 0xffe047, 0xffaa00];
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffd426, toneMapped: false });
  starMat.userData._skipStyle = true;
  const pineMat = new THREE.MeshLambertMaterial({ color: 0x14532d });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x451a03 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x1f2937 });
  const bulbMats = bulbCols.map((col) => {
    const bm = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    bm.userData._skipStyle = true;
    return bm;
  });
  const bulbGeo = new THREE.SphereGeometry(0.11, 6, 6);

  // 3 Extra overhead Christmas fairy-light arches with glowing hanging star in the center!
  for (const az of [-8.0, 0.0, 8.0]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.05, 0.05), wireMat);
    bar.position.set(0, 6.2, az);
    g.add(bar);
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const bx = (t - 0.5) * 12.6;
      const sag = Math.sin(t * Math.PI) * 0.65;
      const b = new THREE.Mesh(bulbGeo, bulbMats[(i + Math.abs(Math.round(az))) % bulbMats.length]);
      b.position.set(bx, 6.1 - sag, az);
      g.add(b);
    }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), starMat);
    star.position.set(0, 5.15, az);
    g.add(star);
  }

  // Lit Christmas trees along both sidewalks
  for (const side of [-1, 1]) {
    for (const tz of [-6.0, 6.0]) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.55, 6), trunkMat);
      trunk.position.y = 0.28;
      tree.add(trunk);
      const tiers = [[0.72, 1.15, 1.05], [0.55, 0.95, 1.75], [0.36, 0.78, 2.35]];
      tiers.forEach(([r, h, y]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), pineMat);
        cone.position.y = y;
        tree.add(cone);
      });
      const topper = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), starMat);
      topper.position.y = 2.86;
      tree.add(topper);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const orn = new THREE.Mesh(bulbGeo, bulbMats[k % bulbMats.length]);
        orn.position.set(Math.cos(a) * 0.52, 1.1 + (k % 3) * 0.5, Math.sin(a) * 0.52);
        tree.add(orn);
      }
      tree.position.set(side * 5.85, 0.08, tz);
      g.add(tree);
    }
  }

  g.visible = false;
  return g;
}

function buildStreetWorld() {
  for (let i = 0; i < SEG_COUNT; i++) {
    const seg = new THREE.Group();
    seg.userData._styleRole = 'env';
    seg.userData.lights = [];
    // First building block begins at z = -10.8 (flush behind the O'Connell St / GPO corner buildings!)
    seg.position.z = -21.8 - i * SEG_LEN;
    buildFacadeSide(seg, -1, LEFT_SEQ[i % LEFT_SEQ.length], i);
    buildFacadeSide(seg, 1, RIGHT_SEQ[i % RIGHT_SEQ.length], i);
    // Warm festoon string lights + alternating Irish bunting draped overhead across Henry Street!
    for (const fz of [-5.5, 5.5]) {
      const strand = buildFestoonStrand(fz > 0 && i % 2 === 1);
      strand.position.z = fz;
      seg.add(strand);
    }
    const xDecor = buildXmasStreetDecor();
    seg.add(xDecor);
    xmasStreetDecor.push(xDecor);
    scene.add(seg);
    streetSegments.push(seg);
  }

  const spireObj = assets.spire ? assets.spire.clone() : makeLiteSpire();
  spireObj.userData._styleRole = 'env';
  spireObj.position.set(0, 0, -230);
  if (assets.spire) spireObj.scale.setScalar(1.9);
  scene.add(spireObj);
  // Circular Dublin granite plaza plinth & warm dusk uplight at The Spire base!
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.6, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.55 })
  );
  plaza.userData._styleRole = 'env';
  plaza.position.set(0, 0.11, -230);
  scene.add(plaza);
}

const _tmpV = new THREE.Vector3();
function updateLightPools() {
  const lamps = [];
  const spills = [];
  for (const seg of streetSegments) {
    for (const L of seg.userData.lights) {
      _tmpV.copy(L.local).add(seg.position);
      if (_tmpV.z < -45 || _tmpV.z > 10) continue;
      const entry = { pos: _tmpV.clone(), color: L.color, d: Math.abs(_tmpV.z + 8) };
      (L.kind === 'lamp' ? lamps : spills).push(entry);
    }
  }
  lamps.sort((a, b) => a.d - b.d);
  spills.sort((a, b) => a.d - b.d);
  lampLights.forEach((l, i) => {
    const e = lamps[i];
    l.visible = !!e;
    if (e) l.position.copy(e.pos);
  });
  spillLights.forEach((l, i) => {
    const e = spills[i];
    l.visible = !!e;
    if (e) {
      l.position.copy(e.pos);
      l.color.setHex(e.color);
    }
  });
}

// ---------------------------------------------------------------------------
// Weather streaks (rain / snow / embers / confetti depending on Street Theme)
const RAIN_COUNT = ULTRA_LITE ? 0 : (LOW ? 80 : 120);
const rainPositions = new Float32Array(Math.max(1, RAIN_COUNT) * 6);
for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = (Math.random() - 0.5) * 16;
  const ry = Math.random() * 10;
  const rz = 6 - Math.random() * 60;
  rainPositions.set([rx, ry, rz, rx - 0.03, ry - 0.42, rz + 0.12], i * 6);
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainLines = new THREE.LineSegments(
  rainGeo,
  new THREE.LineBasicMaterial({ color: 0xc8dcff, transparent: true, opacity: 0.22, fog: true })
);
rainLines.frustumCulled = false;
rainLines.userData._styleRole = 'skip';
rainLines.visible = RAIN_COUNT > 0;
scene.add(rainLines);

const SPLASH_COUNT = ULTRA_LITE ? 0 : (LOW ? 8 : 20);
const splashGeo = new THREE.RingGeometry(0.05, 0.095, 16);
const splashes = [];
for (let i = 0; i < SPLASH_COUNT; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xd8e4f5, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const m = new THREE.Mesh(splashGeo, mat);
  m.userData._styleRole = 'skip';
  m.rotation.x = -Math.PI / 2;
  m.position.set((Math.random() - 0.5) * 8.4, 0.015, 1.5 - Math.random() * 28);
  scene.add(m);
  splashes.push({ mesh: m, mat, life: Math.random(), speed: 1.5 + Math.random() * 1.2 });
}

// ---------------------------------------------------------------------------
// Cast helpers (MPFB2 skinned humans + Blender props, all Y-up facing +Z!)
// ---------------------------------------------------------------------------
let shadowTex = null;
function attachContactShadow(parent, rx = 0.44, rz = 0.44, opacity = 0.45, yOff = 0.014) {
  if (!shadowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, 'rgba(0,0,0,0.85)');
    grd.addColorStop(0.55, 'rgba(0,0,0,0.38)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(c);
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity, depthWrite: false })
  );
  mesh.userData._styleRole = 'skip';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = yOff;
  parent.add(mesh);
  return mesh;
}

function cloneCast(key, scale = 1.0) {
  const src = assets.cast[key];
  const g = new THREE.Group();
  if (!src) {
    g.add(makeLiteProp(key, scale));
    return g;
  }
  const model = src.clone(true);
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  model.scale.setScalar(scale);
  g.add(model);
  return g;
}

function cloneHuman(key, defaultClip = 'Walk', scale = 1.0, timeScale = 1.0) {
  const gltf = assets.humans[key];
  const g = new THREE.Group();
  if (!gltf) {
    const fb = makeLiteHuman(key, scale);
    g.add(fb);
    attachContactShadow(g, 0.4 * scale, 0.4 * scale, 0.4);
    return { root: g, mixer: null, actions: {}, play: () => {}, isSkinned: false };
  }
  const model = SkeletonUtils.clone(gltf.scene);
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (key === 'nightout_crew') {
            m.userData._isNightout = true;
            if (m.envMapIntensity !== undefined) m.envMapIntensity = 0.2;
            if (typeof m.roughness === 'number') m.roughness = Math.max(0.78, m.roughness);
            if (typeof m.metalness === 'number') m.metalness = 0.0;
            if (typeof m.emissiveIntensity === 'number') m.emissiveIntensity = 0;
          } else {
            if (m.envMapIntensity !== undefined) m.envMapIntensity = 0.55;
            if (typeof m.roughness === 'number') m.roughness = Math.max(0.45, m.roughness);
          }
        }
      }
    }
  });
  model.scale.setScalar(scale);
  g.add(model);
  attachContactShadow(g, 0.42 * scale, 0.42 * scale, 0.42);

  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const clip of (gltf.animations || [])) {
    actions[clip.name] = mixer.clipAction(clip);
  }
  let currentName = null;
  let currentAction = null;

  function play(name, fade = 0.14, rate = timeScale, loopOnce = false) {
    const next = actions[name] || actions.Walk || actions.Idle || Object.values(actions)[0];
    if (!next || name === currentName) {
      if (currentAction) currentAction.timeScale = rate;
      return;
    }
    next.reset();
    next.timeScale = rate;
    next.setLoop(loopOnce ? THREE.LoopOnce : THREE.LoopRepeat, loopOnce ? 1 : Infinity);
    next.clampWhenFinished = loopOnce;
    next.play();
    if (currentAction && currentAction !== next) {
      currentAction.crossFadeTo(next, fade, false);
    }
    currentName = name;
    currentAction = next;
  }

  const startClip = actions[defaultClip] ? defaultClip : (actions.Walk ? 'Walk' : Object.keys(actions)[0]);
  if (startClip) {
    play(startClip, 0, timeScale, false);
    if (currentAction && currentAction.getClip().duration > 0) {
      currentAction.time = Math.random() * currentAction.getClip().duration;
    }
  }
  return { root: g, mixer, actions, play, isSkinned: Object.keys(actions).length > 0 };
}

function makeFlyingSeagull() {
  const src = assets.stork;
  const g = new THREE.Group();
  if (!src) {
    g.add(makeLiteProp('seagull_fly', 1.0));
    return { root: g, mixer: null };
  }
  const bird = SkeletonUtils.clone(src.scene);
  bird.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.material = o.material.clone();
      o.material.color = new THREE.Color(0xf2f4f7);
      o.material.roughness = 0.55;
    }
  });
  bird.scale.setScalar(0.0082);
  bird.rotation.y = 0; // upright facing camera
  g.add(bird);
  const mixer = new THREE.AnimationMixer(bird);
  if (src.animations[0]) {
    const a = mixer.clipAction(src.animations[0]);
    a.play();
    a.timeScale = 1.35;
  }
  return { root: g, mixer };
}

let glowTex = null;
function makeGlowSprite(color, size) {
  if (!glowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  s.userData._styleRole = 'skip';
  s.scale.setScalar(size);
  return s;
}

// ---------------------------------------------------------------------------
// Player (Skinned MPFB2 human with Run / Jump / Duck / Punch / Idle clips)
// ---------------------------------------------------------------------------
let playerRig = null;
const playerGroup = new THREE.Group();
playerGroup.userData._styleRole = 'actor';
scene.add(playerGroup);

const punchRingMat = new THREE.MeshBasicMaterial({
  color: 0xffe27a, transparent: true, opacity: 0, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, depthWrite: false
});
const punchRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.65, 32), punchRingMat);
punchRing.userData._styleRole = 'skip';
punchRing.position.set(0.15, 1.25, -0.85);
playerGroup.add(punchRing);

const rushLight = new THREE.PointLight(0xff6a1a, 0, 10, 2);
rushLight.position.set(0, 1.4, 0.5);
playerGroup.add(rushLight);

// 3D Magnetic Aura (two perpendicular spinning cyan rings + pulsing glow sprite)
const magnetAuraGroup = new THREE.Group();
magnetAuraGroup.userData._styleRole = 'skip';
magnetAuraGroup.position.set(0, 0.95, 0);
const magRingMat = new THREE.MeshBasicMaterial({
  color: 0x22d3ee, transparent: true, opacity: 0.78, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, depthWrite: false
});
const magRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 28), magRingMat);
const magRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.038, 8, 28), magRingMat);
magRing2.rotation.x = Math.PI / 2;
magnetAuraGroup.add(magRing1, magRing2);
magnetAuraGroup.add(makeGlowSprite(0x22d3ee, 2.3));
magnetAuraGroup.visible = false;
playerGroup.add(magnetAuraGroup);

// 3D "SURE I'M GRAND!" 10-Guinness Superpower Aura (emerald & gold spinning halo)
const superAuraGroup = new THREE.Group();
superAuraGroup.userData._styleRole = 'skip';
superAuraGroup.position.set(0, 1.0, 0);
const superRingMat = new THREE.MeshBasicMaterial({
  color: 0x4ade80, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, depthWrite: false
});
const superGoldMat = new THREE.MeshBasicMaterial({
  color: 0xfde047, transparent: true, opacity: 0.85, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, depthWrite: false
});
const supRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 8, 32), superRingMat);
supRing1.rotation.x = Math.PI / 2;
const supRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 8, 28), superGoldMat);
superAuraGroup.add(supRing1, supRing2);
superAuraGroup.add(makeGlowSprite(0x4ade80, 2.8));
const superLight = new THREE.PointLight(0x4ade80, 0, 14, 2);
superLight.position.set(0, 0.6, 0.2);
superAuraGroup.add(superLight);
superAuraGroup.visible = false;
playerGroup.add(superAuraGroup);

// ---------------------------------------------------------------------------
// Background sidewalk crowd (realistic skinned MPFB2 Dubliners!)
// ---------------------------------------------------------------------------
const crowd = [];
const SIDEWALK_INITIAL = ['pedestrian_elder', 'pedestrian_diverse', 'dublin_shopper'];
const SIDEWALK_EXTRA = ['crowd_old_woman', 'crowd_asian_man', 'crowd_builder', 'crowd_jogger', 'crowd_asian_woman'];

function addCrowdMember(key) {
  const h = cloneHuman(key, 'Walk', 0.96 + Math.random() * 0.08, 0.85 + Math.random() * 0.25);
  const side = Math.random() < 0.5 ? -1 : 1;
  const dir = Math.random() < 0.5 ? 1 : -1;
  h.root.userData._styleRole = 'actor';
  h.root.userData._proportionRoot = true;
  h.root.position.set(side * (5.1 + Math.random() * 0.85), 0.08, -4 - Math.random() * 110);
  h.root.rotation.y = dir > 0 ? 0 : Math.PI;
  if (visualStyle !== 'normal') applyVisualStyleToObject(h.root, 'actor');
  h.root.visible = !customCastOnly;
  scene.add(h.root);
  crowd.push({ root: h.root, mixer: h.mixer, isSkinned: h.isSkinned, dir, walk: 0.9 + Math.random() * 0.4, phase: Math.random() * 6.28, isGeneric: true });
}

function spawnCrowd() {
  const n = LOW ? 2 : 4;
  for (let i = 0; i < n; i++) {
    addCrowdMember(SIDEWALK_INITIAL[i % SIDEWALK_INITIAL.length]);
  }
}

// ---------------------------------------------------------------------------
// Gameplay state (5-lane slower Tetris-style crowd weaving!)
// ---------------------------------------------------------------------------
const OBSTACLE_TYPES = {
  pedestrian_elder: { id: 'pedestrian_elder', quote: '"MIND YERSELF!"', kind: 'punchable', badgeColor: '#d6a56b', mover: false },
  pedestrian_diverse: { id: 'pedestrian_diverse', quote: '"OH EXCUSE ME!"', kind: 'punchable', badgeColor: '#f59e0b', mover: false },
  dublin_shopper: { id: 'dublin_shopper', quote: '"ONLY WENT IN FOR SOCKS!"', kind: 'punchable', badgeColor: '#0284c7', mover: false },
  two_shoppers: { id: 'two_shoppers', quote: '"BARGAIN IN PENNEYS!"', kind: 'punchable', badgeColor: '#0ea5e9', mover: false },
  cafe_girl: { id: 'cafe_girl', quote: '"MIND ME FLAT WHITE!"', kind: 'punchable', badgeColor: '#d97706', mover: true },
  tracksuit_lad: { id: 'tracksuit_lad', quote: '"YUP BRO!"', kind: 'punchable', badgeColor: '#94a3b8', mover: true },
  gaa_pub_fan: { id: 'gaa_pub_fan', quote: '"MAYO FOR SAM!"', kind: 'punchable', badgeColor: '#dc2626', mover: true },
  nightout_crew: { id: 'nightout_crew', quote: '"OUTTA ME WAY HUN!"', kind: 'punchable', badgeColor: '#ec4899', mover: true },
  delivery_ebike: { id: 'delivery_ebike', quote: '"DELIVEROO! COMING THROUGH!"', kind: 'punchable', badgeColor: '#14b8a6', mover: true, fast: true },
  santa_claus: { id: 'santa_claus', quote: '"HO HO HO! MIND THE PRESENTS!"', kind: 'punchable', badgeColor: '#dc2626', mover: true },
  busker_musician: { id: 'busker_musician', quote: '"♪ GALWAY GIRL ♪"', kind: 'punchable', badgeColor: '#38bdf8', mover: false },
  street_sleeper: { id: 'street_sleeper', quote: '"ANY SPARE CHANGE?"', kind: 'low', badgeColor: '#a78bfa', outerOnly: true, mover: false },
  horse_carriage: { id: 'horse_carriage', quote: '"HORSE OUTSIDE!"', kind: 'carriage', badgeColor: '#d97706', span: 2, mover: false },
  street_sweeper: { id: 'street_sweeper', quote: '"BEEP BEEP! MIND THE SWEEPER!"', kind: 'vehicle', badgeColor: '#f59e0b', span: 2, mover: false },
  horse_poop: { id: 'horse_poop', quote: '"MIND THE POOP!"', kind: 'low', badgeColor: '#92400e', mover: false },
  seagull_eating: { id: 'seagull_eating', quote: '"GIMME A CHIP!"', kind: 'low', badgeColor: '#f8fafc', mover: false },
  seagull_fly: { id: 'seagull_fly', quote: '"GIMME THAT ROLL!"', kind: 'high', badgeColor: '#e2e8f0', mover: false }
};

const PUNCH_QUIPS = ['EXCUSE ME!', "G'WAY!", 'NOT TODAY!', 'SOZ PAL!', 'MOVE IT!', 'FAIR PLAY!'];
const HIT_QUIPS = ['ME ROLL!!', 'WATCH IT PAL!', 'AWRIGHT?!', 'OI, CAREFUL!'];

// Progressive introduction schedule (so players have time to learn each character!)
const INTRO_SCHEDULE = [
  { at: 0, id: 'shoppers', types: ['dublin_shopper', 'two_shoppers', 'pedestrian_elder', 'pedestrian_diverse'], name: 'Henry St Shoppers', action: 'WEAVE / PUNCH (F)', desc: 'Loaded with Penneys bags — weave into open gaps or shove past (F).' },
  { at: 12, id: 'cafe_girl', types: ['cafe_girl'], name: 'Henry St Café Girl', action: 'MAY SIDESTEP • PUNCH (F)', desc: 'Dashing out for a flat white — weave past or shove (F)!' },
  { at: 22, id: 'tracksuit_lad', types: ['tracksuit_lad'], name: 'Irish Yup Bros Crew', action: 'MAY SIDESTEP • PUNCH (F)', desc: 'Grey Nike Tech Fleece tracksuits & fluffy fades — whole crew walking together!' },
  { at: 50, id: 'seagull_eating', types: ['seagull_eating'], name: 'Chip-Eating Seagull', action: 'JUMP (↑ / SPACE)', desc: 'Pecking chips on the pavement — leap right over.' },
  { at: 78, id: 'busker_musician', types: ['busker_musician'], name: 'Henry St Busker', action: 'WEAVE / PUNCH (F)', desc: 'Strumming guitar with amp & coin case — go around!' },
  { at: 110, id: 'gaa_pub_fan', types: ['gaa_pub_fan'], name: 'Mayo GAA Fan', action: 'WEAVE / PUNCH (F)', desc: 'Green & red on Henry Street — Mayo for Sam! May sway sideways.' },
  { at: 145, id: 'delivery_ebike', types: ['delivery_ebike'], name: 'Deliveroo E-Bike', action: 'DODGE / PUNCH (F)', desc: 'Black rain suit, hood & mask — fast & weaving!' },
  { at: 160, id: 'street_sweeper', types: ['street_sweeper'], name: 'Dublin Street Sweeper', action: 'WEAVE 2 LANES • NO PUNCH', desc: 'Blocks 2 lanes and is too heavy to punch — steer clear!' },
  { at: 180, id: 'seagull_fly', types: ['seagull_fly'], name: 'Dive-Bombing Seagull', action: 'DUCK (↓) / PUNCH (F)', desc: 'Swooping at head height after your pints!' },
  { at: 215, id: 'nightout_crew', types: ['nightout_crew'], name: 'Dublin Night-Out Crew', action: 'WEAVE / PUNCH (F)', desc: 'Unpredictable movers on Henry Street!' },
  { at: 255, id: 'street_sleeper', types: ['street_sleeper'], name: 'Street Sleeper', action: 'OUTER LANES • JUMP', desc: 'Resting along the kerb — keep left/right clear or hop.' },
  { at: 295, id: 'horse_carriage', types: ['horse_carriage', 'horse_poop'], name: 'Horse & Carriage', action: 'WEAVE 2 LANES • JUMP POOP', desc: 'Blocks two lanes and leaves droppings behind!' }
];

const shownIntros = new Set();
let unlockedTypes = new Set(['dublin_shopper', 'two_shoppers', 'pedestrian_elder', 'pedestrian_diverse']);
let pendingShowcase = null;
let bannerTimer = 0;

function showEncounterBanner(entry) {
  if (!encBanner) return;
  encName.textContent = entry.name;
  encAction.textContent = `[${entry.action}]`;
  encDesc.textContent = entry.desc;
  encBanner.classList.add('visible');
  bannerTimer = 4.6;
}

function checkProgressiveUnlocks() {
  for (const entry of INTRO_SCHEDULE) {
    if (distance >= entry.at && !shownIntros.has(entry.id)) {
      shownIntros.add(entry.id);
      entry.types.forEach((t) => unlockedTypes.add(t));
      showEncounterBanner(entry);
      if (entry.at > 0) pendingShowcase = entry.types[0];
      break;
    }
  }
}

let bestScore = Number(localStorage.getItem('hsd_best_v5') || 0);
bestEl.textContent = `${bestScore} m`;

let ready = false;
let state = 'menu';
let distance = 0;
let worldSpeed = 3.4; // Slower, more crowded Tetris-like pace
const MAX_SPEED = 9.2;
let waveCount = 1;
let spawnTimer = 0.85;
let shakeTime = 0;
let hitStop = 0;
let flashRed = 0;
let combo = 1;
let maxCombo = 1;
let comboTimer = 0;
let rushTimer = 0;
let magnetTimer = 0;
let wasMagnetActive = false;
let magnetSparkTimer = 0;
let guinnessCount = 0;
let superTimer = 0;
let jumpStreak = 0;
let duckStreak = 0;
let lastJumpPillVal = 0;
let lastDuckPillVal = 0;
let blastRingTimer = 0;
let punchesLanded = 0;
let rollsGrabbed = 0;
let punchAmmo = 0; // 2 punches per Guinness pint drunk (1st splits the G, 2nd finishes it!)

const SUPER_QUIPS = ["SURE I'M GRAND!", 'OUTTA ME WAY!', 'PURE SCHTEAK!', 'MIND THE PINT!', 'AWRIGHT LADS!', "G'WAN YA BOY!"];

// Mode & 10-Level Campaign State
let gameMode = localStorage.getItem('hsd_game_mode') === 'levels' ? 'levels' : 'endless';
let unlockedLevel = Math.max(1, Math.min(LEVELS.length, Number(localStorage.getItem('hsd_unlocked_level') || 1)));
let levelStars = {};
try { levelStars = JSON.parse(localStorage.getItem('hsd_level_stars') || '{}') || {}; } catch { levelStars = {}; }
let selectedLevel = Math.min(unlockedLevel, LEVELS.length);
let currentLevel = LEVELS[selectedLevel - 1];
let finishArch = null;
let finishArchSpawned = false;
let levelCleared = false;
let pausedForMenu = false;
let menuInitialMode = gameMode;
let menuInitialLevel = selectedLevel;

// 3D Shockwave Blast Ring (for Mega Craic Bomb!)
const blastRingMat = new THREE.MeshBasicMaterial({
  color: 0xfde047, transparent: true, opacity: 0, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, depthWrite: false
});
const blastRing = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.35, 36), blastRingMat);
blastRing.userData._styleRole = 'skip';
blastRing.rotation.x = -Math.PI / 2;
blastRing.position.set(0, 0.35, 0);
blastRing.visible = false;
scene.add(blastRing);

function makePintSVG(isSplitG) {
  // Tulip Guinness pint icon: full stout + creamy head, OR "Split the G" half-drunk right across the middle of the G!
  if (!isSplitG) {
    return `<svg class="pint-svg" viewBox="0 0 24 36" aria-hidden="true">
      <path d="M4,3 L20,3 L18,19 L17,33 L7,33 L6,19 Z" fill="#0d0907" stroke="#c8a858" stroke-width="1.4"/>
      <path d="M4.4,3.5 L19.6,3.5 L19.1,9.5 L4.9,9.5 Z" fill="#f5ecd7"/>
      <text x="12" y="21.5" text-anchor="middle" fill="#f5d061" font-size="11" font-weight="900" font-family="Georgia,serif">G</text>
    </svg>`;
  }
  return `<svg class="pint-svg split-g" viewBox="0 0 24 36" aria-hidden="true">
    <path d="M4,3 L20,3 L18,19 L17,33 L7,33 L6,19 Z" fill="rgba(255,255,255,0.14)" stroke="#fde047" stroke-width="1.5"/>
    <path d="M6.1,18.5 L17.9,18.5 L17,33 L7,33 Z" fill="#0d0907"/>
    <rect x="6.0" y="16.4" width="12.0" height="2.6" rx="0.8" fill="#f5ecd7"/>
    <text x="12" y="21.5" text-anchor="middle" fill="#fde047" font-size="11" font-weight="900" font-family="Georgia,serif">G</text>
  </svg>`;
}

function renderPunchButton() {
  if (!punchBtn || !pintRack) return;
  if (punchAmmo <= 0) {
    punchBtn.classList.add('hidden');
    pintRack.innerHTML = '';
    return;
  }
  punchBtn.classList.remove('hidden');
  const fullPints = Math.floor(punchAmmo / 2);
  const hasSplitG = (punchAmmo % 2) === 1;
  const maxFullIcons = 5;
  let html = '';
  const shownFull = Math.min(fullPints, maxFullIcons);
  for (let i = 0; i < shownFull; i++) html += makePintSVG(false);
  if (fullPints > maxFullIcons) html += `<span class="pint-more">+${fullPints - maxFullIcons}</span>`;
  if (hasSplitG) html += makePintSVG(true);
  pintRack.innerHTML = html;
}

const player = {
  lane: 0, targetLane: 0, x: 0, y: 0, vy: 0,
  duckTimer: 0, punchTimer: 0, invulnTimer: 0, hp: 3, walkPhase: 0
};

let obstacles = [];
let collectibles = [];
let popups = [];
let particles3D = [];

const particleGeo = new THREE.BoxGeometry(0.065, 0.065, 0.065);
function spawn3DParticles(pos, count, colorHex) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(particleGeo, mat);
    m.position.copy(pos);
    scene.add(m);
    particles3D.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 6,
      vy: 1.5 + Math.random() * 4,
      vz: (Math.random() - 0.5) * 6,
      life: 0.6
    });
  }
}

function worldToScreen(vec3) {
  const v = vec3.clone().project(camera);
  return { x: (v.x * 0.5 + 0.5) * fxCanvas.width, y: (-v.y * 0.5 + 0.5) * fxCanvas.height, visible: v.z < 1 };
}
function addPopup(text, worldPos, color = '#fde047', big = false) {
  const sc = worldToScreen(worldPos);
  popups.push({ text, x: sc.x, y: sc.y, vy: -70, life: 0.95, maxLife: 0.95, color, big });
}
function bumpCombo() {
  combo = Math.min(8, combo + 1);
  if (combo > maxCombo) maxCombo = combo;
  comboTimer = 4.2;
}
function updateHUD() {
  const curDist = Math.floor(distance);
  scoreEl.textContent = `${curDist} m`;
  bestEl.textContent = `${bestScore} m`;
  comboEl.textContent = `x${combo}`;
  if (comboWell) comboWell.classList.toggle('active', combo > 1);
  heartsEl.textContent = '❤️'.repeat(Math.max(0, player.hp)) + '🖤'.repeat(Math.max(0, 3 - player.hp));

  if (pintMeterWell && pintMeterVal) {
    pintMeterVal.textContent = guinnessCount >= 10 ? '🍺 10/10!' : `🍺 ${guinnessCount}/10`;
    pintMeterWell.classList.toggle('full', guinnessCount >= 10);
  }
  if (superBtn) {
    const showSuper = guinnessCount >= 10 && superTimer <= 0 && state === 'playing';
    superBtn.classList.toggle('hidden', !showSuper);
  }
  if (menuBestShare) menuBestShare.textContent = `${bestScore} m`;
  if (menuModePill) {
    if (gameMode === 'levels' && currentLevel) {
      const th = STREET_THEMES[currentLevel.theme] || STREET_THEMES.default;
      menuModePill.textContent = `🎯 Level ${currentLevel.id}: ${th.emoji} ${currentLevel.name} (${currentLevel.goal} m)`;
    } else {
      menuModePill.textContent = '♾️ Infinite Mode';
    }
  }

  if (jumpStreakPill && jumpStreakVal) {
    if (jumpStreak >= 2) {
      jumpStreakVal.textContent = `🦘 JUMP x${Math.min(8, jumpStreak)}`;
      jumpStreakPill.classList.remove('hidden');
      if (jumpStreak !== lastJumpPillVal) {
        lastJumpPillVal = jumpStreak;
        jumpStreakPill.classList.remove('pop');
        void jumpStreakPill.offsetWidth;
        jumpStreakPill.classList.add('pop');
      }
    } else {
      lastJumpPillVal = 0;
      jumpStreakPill.classList.add('hidden');
    }
  }
  if (duckStreakPill && duckStreakVal) {
    if (duckStreak >= 2) {
      duckStreakVal.textContent = `🦆 DUCK x${Math.min(8, duckStreak)}`;
      duckStreakPill.classList.remove('hidden');
      if (duckStreak !== lastDuckPillVal) {
        lastDuckPillVal = duckStreak;
        duckStreakPill.classList.remove('pop');
        void duckStreakPill.offsetWidth;
        duckStreakPill.classList.add('pop');
      }
    } else {
      lastDuckPillVal = 0;
      duckStreakPill.classList.add('hidden');
    }
  }

  if (modeBadge && modeBadgeVal) {
    if (gameMode === 'levels' && currentLevel) {
      modeBadge.classList.remove('hidden');
      modeBadgeVal.textContent = `L${currentLevel.id}`;
    } else {
      modeBadge.classList.add('hidden');
    }
  }

  if (levelHud) {
    if (gameMode === 'levels' && currentLevel) {
      levelHud.classList.remove('hidden');
      const th = STREET_THEMES[currentLevel.theme] || STREET_THEMES.default;
      if (levelLabel) levelLabel.textContent = `L${currentLevel.id} ${th.emoji} ${currentLevel.name}`;
      const rem = Math.max(0, Math.ceil(currentLevel.goal - distance));
      if (levelRemain) levelRemain.textContent = rem > 0 ? `${rem} m left` : 'FINISH!';
      if (levelFill) levelFill.style.width = `${Math.min(100, (distance / currentLevel.goal) * 100).toFixed(1)}%`;
    } else {
      levelHud.classList.add('hidden');
    }
  }

  if (challengeTarget !== null && challengeHud && gameMode === 'endless') {
    const pct = Math.min(100, (distance / challengeTarget) * 100);
    if (challengeFill) challengeFill.style.width = `${pct.toFixed(1)}%`;
    if (curDist > challengeTarget) {
      challengeHud.classList.add('beaten');
      if (challengeVs) challengeVs.textContent = `🏆 Beat ${challengeTarget} m`;
      if (challengeDelta) challengeDelta.textContent = `+${curDist - challengeTarget} m`;
      if (!challengeBeaten && state === 'playing') {
        challengeBeaten = true;
        Audio.sfxChallengeBeat();
        triggerHaptic('celebrate');
        addPopup(`🏆 BEAT ${challengeTarget}m!`, new THREE.Vector3(player.x, 2.5, -0.5), '#4ade80', true);
      }
    } else if (curDist === challengeTarget && state === 'playing') {
      challengeHud.classList.remove('beaten');
      if (challengeVs) challengeVs.textContent = `vs ${challengeTarget} m`;
      if (challengeDelta) challengeDelta.textContent = 'Tied!';
    } else {
      challengeHud.classList.remove('beaten');
      if (challengeVs) challengeVs.textContent = `vs ${challengeTarget} m`;
      if (challengeDelta) challengeDelta.textContent = `${challengeTarget - curDist} m left`;
    }
  }

  if (rushTimer > 0) {
    rushWrap.classList.add('active');
    rushFill.style.width = `${Math.max(0, (rushTimer / 4.5) * 100)}%`;
  } else {
    rushWrap.classList.remove('active');
  }

  if (magnetWrap && magnetFill) {
    if (magnetTimer > 0) {
      magnetWrap.classList.add('active');
      magnetFill.style.width = `${Math.max(0, (magnetTimer / 8.0) * 100)}%`;
    } else {
      magnetWrap.classList.remove('active');
    }
  }

  if (superWrap && superFill) {
    if (superTimer > 0) {
      superWrap.classList.add('active');
      superFill.style.width = `${Math.max(0, (superTimer / 6.5) * 100)}%`;
    } else {
      superWrap.classList.remove('active');
    }
  }
}

function renderLevelGrid() {
  if (!levelGrid) return;
  levelGrid.innerHTML = '';
  LEVELS.forEach((lvl) => {
    const locked = lvl.id > unlockedLevel;
    const stars = levelStars[String(lvl.id)] || 0;
    const th = STREET_THEMES[lvl.theme] || STREET_THEMES.default;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'level-cell' + (lvl.id >= 11 ? ' xmas' : '') + (lvl.id === selectedLevel ? ' selected' : '') + (locked ? ' locked' : '');
    btn.disabled = locked;
    const starText = locked ? '🔒' : ('★'.repeat(stars) + '☆'.repeat(3 - stars));
    btn.innerHTML = `<span class="lc-num">${lvl.id} ${th.emoji}</span><span class="lc-stars">${starText}</span>`;
    btn.title = `Level ${lvl.id}: ${lvl.name} (${lvl.goal}m)`;
    btn.addEventListener('click', () => {
      if (locked) return;
      pressFeedback(btn, 'tap', true);
      selectedLevel = lvl.id;
      currentLevel = lvl;
      applyStreetTheme(lvl.theme);
      renderLevelGrid();
      updateHUD();
    });
    levelGrid.appendChild(btn);
  });
  const sel = LEVELS[selectedLevel - 1] || LEVELS[0];
  const th = STREET_THEMES[sel.theme] || STREET_THEMES.default;
  if (levelPreviewText) {
    levelPreviewText.textContent = `L${sel.id}: ${th.emoji} ${sel.name} — ${sel.goal} m`;
  }
}

function setGameMode(mode) {
  gameMode = mode === 'levels' ? 'levels' : 'endless';
  try { localStorage.setItem('hsd_game_mode', gameMode); } catch {}
  if (modeEndlessBtn) modeEndlessBtn.classList.toggle('active', gameMode === 'endless');
  if (modeLevelsBtn) modeLevelsBtn.classList.toggle('active', gameMode === 'levels');
  if (levelSelectWrap) levelSelectWrap.classList.toggle('hidden', gameMode !== 'levels');
  if (challengeHud) challengeHud.classList.toggle('hidden', gameMode !== 'endless' || challengeTarget === null);
  if (menuChallengePill) menuChallengePill.classList.toggle('hidden', gameMode !== 'endless' || challengeTarget === null);
  if (gameMode === 'levels') {
    currentLevel = LEVELS[selectedLevel - 1] || LEVELS[0];
    applyStreetTheme(currentLevel.theme);
    renderLevelGrid();
  } else {
    applyStreetTheme('default');
  }
  updateHUD();
}

let shareStatusTimer = null;
let lastShareMsg = '';

function clearShareStatus() {
  clearTimeout(shareStatusTimer);
  if (!shareStatus) return;
  shareStatus.textContent = '';
  shareStatus.classList.remove('visible', 'error');
}

function reportShare(msg, ok = true, targetEl = shareStatus) {
  if (!targetEl) return;
  clearTimeout(shareStatusTimer);
  let out = msg;
  if (out === lastShareMsg) out += '\u00A0';
  lastShareMsg = out;
  targetEl.textContent = '';
  targetEl.classList.toggle('error', !ok);
  targetEl.classList.add('visible');
  requestAnimationFrame(() => {
    targetEl.textContent = out;
  });
  shareStatusTimer = setTimeout(() => {
    targetEl.classList.remove('visible', 'error');
    targetEl.textContent = '';
  }, 2600);
}

function legacyCopy(text) {
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}

async function shareScore(scoreOverride = null, targetEl = shareStatus) {
  const raw = scoreOverride !== null ? scoreOverride : lastRunScore;
  const score = Math.max(0, Math.floor(raw));
  const shareUrlObj = new URL(window.location.href);
  shareUrlObj.search = '';
  shareUrlObj.hash = '';
  shareUrlObj.searchParams.set('beat', String(score));
  const shareUrl = shareUrlObj.toString();
  const shareText = `I got ${score}m on Henry Street Dash! Try to beat me:`;

  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Henry Street Dash',
        text: shareText,
        url: shareUrl
      });
      reportShare('Shared!', true, targetEl);
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  const clipText = `${shareText} ${shareUrl}`;
  try {
    await navigator.clipboard.writeText(clipText);
    reportShare('Challenge link copied!', true, targetEl);
  } catch {
    if (legacyCopy(clipText)) {
      reportShare('Challenge link copied!', true, targetEl);
    } else {
      reportShare('Could not copy link', false, targetEl);
    }
  }
}

function clearEntities() {
  for (const ob of obstacles) scene.remove(ob.group);
  for (const c of collectibles) scene.remove(c.mesh);
  for (const p of particles3D) scene.remove(p.mesh);
  if (finishArch) {
    scene.remove(finishArch);
    finishArch = null;
  }
  finishArchSpawned = false;
  blastRing.visible = false;
  blastRingTimer = 0;
  obstacles = [];
  collectibles = [];
  particles3D = [];
  popups = [];
}

function prepopulateInitialCrowd() {
  // Pack Henry Street right from second 0 so there's zero empty waiting time!
  // Wave 1 (z = -22) guarantees an early Guinness pint so the player can unlock Punch right away!
  const zRows = [-14, -22, -30, -39, -48];
  zRows.forEach((zPos, i) => {
    spawnWave(zPos, i === 0 ? 0 : null, i === 1);
  });
}

function resetGame() {
  if (!ready) return;
  clearEntities();
  clearShareStatus();
  distance = 0;
  challengeBeaten = false;
  levelCleared = false;
  currentLevel = LEVELS[selectedLevel - 1] || LEVELS[0];
  if (gameMode === 'levels') {
    worldSpeed = currentLevel.baseSpeed;
    applyStreetTheme(currentLevel.theme);
  } else {
    worldSpeed = 3.4;
    applyStreetTheme('default');
  }
  waveCount = 1;
  spawnTimer = 1.2;
  shownIntros.clear();
  unlockedTypes = gameMode === 'levels'
    ? new Set(currentLevel.types)
    : new Set(['dublin_shopper', 'two_shoppers', 'pedestrian_elder', 'pedestrian_diverse']);
  pendingShowcase = null;
  bannerTimer = 0;
  if (encBanner) encBanner.classList.remove('visible');
  shakeTime = 0;
  hitStop = 0;
  flashRed = 0;
  combo = 1;
  maxCombo = 1;
  comboTimer = 0;
  rushTimer = 0;
  magnetTimer = 0;
  wasMagnetActive = false;
  magnetSparkTimer = 0;
  guinnessCount = 0;
  superTimer = 0;
  jumpStreak = 0;
  duckStreak = 0;
  lastJumpPillVal = 0;
  lastDuckPillVal = 0;
  magnetAuraGroup.visible = false;
  superAuraGroup.visible = false;
  superLight.intensity = 0;
  if (superBtn) superBtn.classList.add('hidden');
  punchesLanded = 0;
  rollsGrabbed = 0;
  punchAmmo = 0;
  renderPunchButton();
  Object.assign(player, { lane: 0, targetLane: 0, x: 0, y: 0, vy: 0, duckTimer: 0, punchTimer: 0, invulnTimer: 0, hp: 3, walkPhase: 0 });
  playerGroup.position.set(0, 0, 0);
  playerGroup.rotation.set(0, 0, 0);

  // Reset street buildings & perpendicular Luas cross-street back to the intersection!
  streetSegments.forEach((seg, i) => {
    seg.position.z = -21.8 - i * SEG_LEN;
  });
  if (crossStreetGroup) {
    crossStreetGroup.visible = true;
    crossStreetGroup.position.z = 0;
  }

  prepopulateInitialCrowd();

  overlay.classList.remove('is-menu', 'is-paused', 'is-gameover', 'is-levelclear');
  overlay.classList.add('hidden');
  document.body.classList.remove('is-title', 'is-loading');
  if (openingSlideshow) openingSlideshow.classList.add('is-hidden');
  stopOpeningSlideshow();
  updateHUD();

  // Start with the iconic Dublin Luas drop-off intro cutscene only when full GLB Luas is loaded (and Endless / L1)
  if (luasMesh && !ULTRA_LITE && (gameMode === 'endless' || currentLevel.id === 1)) {
    state = 'intro';
    introTime = 0;
    introBell1 = false;
    introBell2 = false;
    playerGroup.visible = false;
    luasMesh.visible = true;
    // Luas runs on the perpendicular tracks at z = +3.4 (between camera and player at z = 0!)
    luasMesh.position.set(46, 0, 3.4);
  } else {
    state = 'playing';
    playerGroup.visible = true;
    if (gameMode === 'endless') checkProgressiveUnlocks();
    Audio.sfxStart();
    Audio.startMusic();
  }
}

function makeFinishArch(zPos) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 });
  for (const sx of [-4.6, 4.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 0.35), postMat);
    post.position.set(sx, 2.6, 0);
    g.add(post);
  }
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const ctx = c.getContext('2d');
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 3; y++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#111827' : '#ffffff';
      ctx.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(116, 18, 280, 60);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏁 FINISH', 256, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 1.35, 0.25),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  banner.position.set(0, 4.6, 0);
  g.add(banner);
  g.position.set(0, 0, zPos);
  return g;
}

function triggerLevelClear() {
  if (levelCleared) return;
  levelCleared = true;
  state = 'levelclear';
  Audio.stopMusic();
  Audio.sfxLevelClear();
  triggerHaptic('celebrate');

  const stars = Math.max(1, Math.min(3, player.hp));
  const key = String(currentLevel.id);
  const prev = levelStars[key] || 0;
  if (stars > prev) {
    levelStars[key] = stars;
    try { localStorage.setItem('hsd_level_stars', JSON.stringify(levelStars)); } catch {}
  }
  if (currentLevel.id >= unlockedLevel && currentLevel.id < LEVELS.length) {
    unlockedLevel = currentLevel.id + 1;
    try { localStorage.setItem('hsd_unlocked_level', String(unlockedLevel)); } catch {}
  }

  for (let i = 0; i < 3; i++) {
    spawn3DParticles(new THREE.Vector3((i - 1) * 1.6, 2.2, -1), 16, [0xfde047, 0x22c55e, 0x38bdf8][i]);
  }

  const th = STREET_THEMES[currentLevel.theme] || STREET_THEMES.default;
  const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  overlayTitle.textContent = `LEVEL ${currentLevel.id} CLEAR!`;
  goStats.innerHTML = `
    <div class="go-pill"><strong>${starStr}</strong><span>Stars</span></div>
    <div class="go-pill"><strong>x${maxCombo}</strong><span>Max Combo</span></div>
    <div class="go-pill go-verdict won">${th.emoji} ${currentLevel.name} Complete!</div>`;

  const hasNext = currentLevel.id < LEVELS.length;
  if (nextLevelBtn) {
    nextLevelBtn.style.display = hasNext ? 'inline-flex' : 'none';
    nextLevelBtn.textContent = hasNext ? `Level ${currentLevel.id + 1} →` : 'All Clear!';
  }
  startBtn.textContent = 'Replay';
  overlay.classList.remove('is-menu', 'is-paused', 'is-gameover', 'hidden');
  overlay.classList.add('is-levelclear');
  renderLevelGrid();
}

function triggerGameOver() {
  state = 'gameover';
  Audio.stopMusic();
  lastRunScore = Math.floor(distance);
  clearShareStatus();

  if (gameMode === 'levels' && currentLevel) {
    const th = STREET_THEMES[currentLevel.theme] || STREET_THEMES.default;
    const rem = Math.max(0, Math.ceil(currentLevel.goal - distance));
    goStats.innerHTML = `
      <div class="go-pill"><strong>L${currentLevel.id}</strong><span>${th.emoji} ${currentLevel.name}</span></div>
      <div class="go-pill"><strong>${rem} m</strong><span>To Finish</span></div>
      <div class="go-pill go-verdict">So close! Give it another dash!</div>`;
  } else if (challengeTarget !== null) {
    const diff = lastRunScore - challengeTarget;
    const won = diff > 0;
    const verdict = won
      ? `🏆 Beat ${challengeTarget} m by +${diff} m!`
      : diff === 0
        ? `🤝 Tied at ${challengeTarget} m!`
        : `${challengeTarget - lastRunScore} m away from ${challengeTarget} m`;
    goStats.innerHTML = `
      <div class="go-pill"><strong>${lastRunScore} m</strong><span>You</span></div>
      <div class="go-pill"><strong>${challengeTarget} m</strong><span>Target</span></div>
      <div class="go-pill go-verdict${won ? ' won' : ''}">${verdict}</div>`;
  } else {
    goStats.innerHTML = `
      <div class="go-pill"><strong>${lastRunScore} m</strong><span>Distance</span></div>
      <div class="go-pill"><strong>${bestScore} m</strong><span>Best</span></div>`;
  }

  startBtn.textContent = 'Play Again';
  overlay.classList.remove('is-menu', 'is-paused', 'is-levelclear', 'hidden');
  overlay.classList.add('is-gameover');
}

function triggerAction(action) {
  if (state === 'menu' || state === 'gameover') {
    if (action === 'jump' || action === 'punch') resetGame();
    return;
  }
  if (state !== 'playing') return;
  if (action === 'left') {
    player.targetLane = Math.max(MIN_LANE, player.targetLane - 1);
    Audio.sfxLane();
  } else if (action === 'right') {
    player.targetLane = Math.min(MAX_LANE, player.targetLane + 1);
    Audio.sfxLane();
  } else if (action === 'jump') {
    if (player.y <= 0.04) {
      player.vy = 8.8;
      player.duckTimer = 0;
      Audio.sfxJump();
    }
  } else if (action === 'duck') {
    player.duckTimer = 0.6;
    if (player.y > 0) player.vy = -12;
    Audio.sfxDuck();
  } else if (action === 'punch') {
    if (punchAmmo <= 0) {
      addPopup('🍺 DRINK A GUINNESS TO PUNCH!', new THREE.Vector3(player.x, 2.0, 0), '#f5ecd7', false);
      return;
    }
    if (player.punchTimer <= 0.05) {
      const wasFullPint = (punchAmmo % 2) === 0;
      punchAmmo = Math.max(0, punchAmmo - 1);
      renderPunchButton();
      player.punchTimer = 0.32;
      Audio.sfxPunchSwing();
      const wp = new THREE.Vector3(player.x, 2.15, -0.4);
      addPopup(wasFullPint ? '🍺 SPLIT THE G!' : '🍺 PINT FINISHED!', wp, wasFullPint ? '#fde047' : '#f5ecd7', false);
      checkPunchHits(false);
    }
  }
}
window.HSD.triggerAction = triggerAction;

// ---------------------------------------------------------------------------
// Obstacles & 5-Lane Tetris Wave Spawner
// ---------------------------------------------------------------------------
const HUMAN_OBSTACLE_CLIPS = {
  pedestrian_elder: 'Walk',
  pedestrian_diverse: 'Walk',
  dublin_shopper: 'Walk',
  two_shoppers: 'Walk',
  cafe_girl: 'Walk',
  tracksuit_lad: 'Walk',
  yup_bro_mate: 'Walk',
  gaa_pub_fan: 'Walk',
  nightout_crew: 'Walk',
  delivery_ebike: 'Ride',
  santa_claus: 'Walk',
  busker_musician: 'Strum'
};

// ---------------------------------------------------------------------------
// Christmas Outfits (Fair Isle Jumpers, Sparkling Sequin Dresses & Santa Claus!)
// ---------------------------------------------------------------------------
let xmasJumperTex = null;
function makeXmasJumperTex() {
  if (xmasJumperTex) return xmasJumperTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#b91c1c';
  g.fillRect(0, 0, 128, 128);
  // Emerald & gold Fair Isle stripes
  g.fillStyle = '#15803d';
  g.fillRect(0, 20, 128, 22);
  g.fillRect(0, 82, 128, 22);
  g.fillStyle = '#fef08a';
  for (let x = 0; x < 128; x += 16) {
    g.fillRect(x, 12, 8, 5);
    g.fillRect(x + 4, 46, 8, 5);
    g.fillRect(x, 74, 8, 5);
    g.fillRect(x + 4, 108, 8, 5);
  }
  // White snowflakes & little trees
  g.fillStyle = '#ffffff';
  for (let x = 8; x < 128; x += 32) {
    g.fillRect(x, 58, 6, 6);
    g.fillRect(x + 2, 54, 2, 14);
    g.fillRect(x - 4, 60, 14, 2);
  }
  g.fillStyle = '#fde047';
  for (let x = 14; x < 128; x += 32) {
    g.beginPath();
    g.moveTo(x, 22);
    g.lineTo(x + 8, 38);
    g.lineTo(x - 8, 38);
    g.closePath();
    g.fill();
  }
  xmasJumperTex = new THREE.CanvasTexture(c);
  xmasJumperTex.colorSpace = THREE.SRGBColorSpace;
  xmasJumperTex.wrapS = xmasJumperTex.wrapT = THREE.RepeatWrapping;
  return xmasJumperTex;
}

let sequinDressTex = null;
function makeSequinDressTex() {
  if (sequinDressTex) return sequinDressTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#be123c';
  g.fillRect(0, 0, 128, 128);
  const cols = ['#ff2a6d', '#fde047', '#f472b6', '#ffffff', '#fb7185', '#fef08a'];
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      g.fillStyle = cols[(x * 7 + y * 13) % cols.length];
      g.beginPath();
      g.arc(x + 4 + ((y / 8) % 2) * 3, y + 4, 3.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  sequinDressTex = new THREE.CanvasTexture(c);
  sequinDressTex.colorSpace = THREE.SRGBColorSpace;
  sequinDressTex.wrapS = sequinDressTex.wrapT = THREE.RepeatWrapping;
  return sequinDressTex;
}

function makeSantaHat(scale = 1.0) {
  const g = new THREE.Group();
  const brim = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.045, 8, 16),
    new THREE.MeshLambertMaterial({ color: 0xffffff })
  );
  brim.rotation.x = Math.PI / 2;
  g.add(brim);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.34, 12),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  cone.position.set(0, 0.16, -0.02);
  cone.rotation.x = -0.22;
  g.add(cone);
  const pom = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 8, 6),
    new THREE.MeshLambertMaterial({ color: 0xffffff })
  );
  pom.position.set(0, 0.31, -0.09);
  g.add(pom);
  g.scale.setScalar(scale);
  return g;
}

function dressYupBroChristmas(root) {
  const mat = new THREE.MeshStandardMaterial({
    map: makeXmasJumperTex(),
    roughness: 0.78,
    metalness: 0.05
  });
  let isLite = true;
  root.traverse((o) => {
    if (o.isMesh && o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const names = mats.map((m) => (m && m.name) || '').join(' ');
      if (/casualsuit|TechFleeceHood/i.test(names)) {
        o.material = mat;
        isLite = false;
      }
    }
  });
  if (isLite) {
    root.traverse((o) => {
      if (o.isMesh && o.position.y > 0.78 && o.position.y < 1.15) {
        o.material = mat;
      }
    });
  }
  const hat = makeSantaHat(1.0);
  hat.position.set(0, 1.66, 0);
  root.add(hat);
}

function dressNightoutChristmas(root) {
  const dressMat = new THREE.MeshStandardMaterial({
    map: makeSequinDressTex(),
    color: 0xffd1e0,
    metalness: 0.05,
    roughness: 0.78,
    emissive: 0x000000,
    emissiveIntensity: 0
  });
  let isLite = true;
  root.traverse((o) => {
    if (o.isMesh && o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const names = mats.map((m) => (m && m.name) || '').join(' ');
      if (/sportsuit|casualsuit|dress/i.test(names)) {
        o.material = dressMat;
        isLite = false;
      }
    }
  });
  if (isLite) {
    root.traverse((o) => {
      if (o.isMesh && o.position.y > 0.78 && o.position.y < 1.15) {
        o.material = dressMat;
      }
    });
  }
}

function makeSantaClaus() {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbd3b5, roughness: 0.6 });
  const sackMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });

  // Boots & Legs
  for (const sx of [-0.14, 0.14]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.66, 8), redMat);
    leg.position.set(sx, 0.42, 0);
    g.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, 0.28), blackMat);
    boot.position.set(sx, 0.08, 0.05);
    g.add(boot);
  }
  // Big jolly red belly + fur trim + belt + buckle
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.68, 12), redMat);
  body.position.y = 1.0;
  g.add(body);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.055, 8, 16), whiteMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.68;
  g.add(hem);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.33, 0.10, 14), blackMat);
  belt.position.y = 0.94;
  g.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.05), goldMat);
  buckle.position.set(0, 0.94, 0.33);
  g.add(buckle);

  // Arms
  for (const sx of [-0.36, 0.36]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.54, 8), redMat);
    arm.position.set(sx, 1.05, 0.04);
    arm.rotation.z = sx > 0 ? -0.22 : 0.22;
    g.add(arm);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.032, 6, 12), whiteMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(sx * 1.12, 0.80, 0.05);
    g.add(cuff);
  }

  // Head + fluffy beard + Santa Hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skinMat);
  head.position.y = 1.50;
  g.add(head);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.30, 10), whiteMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 1.36, 0.12);
  g.add(beard);
  const hat = makeSantaHat(1.32);
  hat.position.set(0, 1.65, 0);
  g.add(hat);

  // Brown sack of presents on his back
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), sackMat);
  sack.scale.set(1.0, 1.25, 0.85);
  sack.position.set(0.18, 1.16, -0.34);
  g.add(sack);

  attachContactShadow(g, 0.48, 0.48, 0.45);
  return g;
}

function cloneSantaSleigh(scale = 1.05) {
  const g = new THREE.Group();
  const gltf = assets.santaSleigh;
  if (!gltf) {
    // Lightweight red-and-gold procedural sleigh fallback for Ultra-Lite mode
    const redMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const brownMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.9), redMat);
    body.position.set(0, 0.85, -0.7);
    g.add(body);
    for (const sx of [-0.65, 0.65]) {
      const runner = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 2.2), goldMat);
      runner.position.set(sx, 0.14, -0.7);
      g.add(runner);
    }
    const deer = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.95, 1.45), brownMat);
    deer.position.set(0, 0.9, 1.25);
    g.add(deer);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
    nose.position.set(0, 1.38, 2.02);
    g.add(nose);
    g.scale.setScalar(scale);
    return { root: g, mixer: null };
  }
  const model = SkeletonUtils.clone(gltf.scene);
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
    }
  });
  model.scale.setScalar(scale);
  g.add(model);
  const mixer = new THREE.AnimationMixer(model);
  for (const clip of (gltf.animations || [])) {
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.play();
  }
  return { root: g, mixer };
}

function cloneStreetSweeper(scale = 1.28) {
  const g = new THREE.Group();
  const gltf = assets.streetSweeper;
  if (!gltf) {
    // Low-poly yellow/white Dublin City Council sweeper fallback for Ultra-Lite mode
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const cabMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const brushMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.35, 2.2), bodyMat);
    body.position.set(0, 0.95, -0.55);
    g.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.15, 1.05), cabMat);
    cab.position.set(0, 1.1, 0.95);
    g.add(cab);
    for (const bx of [-0.58, 0.58]) {
      const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 12), brushMat);
      brush.position.set(bx, 0.14, 1.55);
      g.add(brush);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8800 }));
    beacon.position.set(0, 1.82, 0.95);
    g.add(beacon);
    g.scale.setScalar(scale);
    return g;
  }
  const model = SkeletonUtils.clone(gltf.scene);
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
    }
  });
  model.scale.setScalar(scale);
  g.add(model);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8800 }));
  beacon.position.set(0, 2.02 * scale, 0.72 * scale);
  g.add(beacon);
  return g;
}

function cloneHorseCarriage(scale = 0.96) {
  const gltf = assets.horseCarriage;
  if (!gltf) return cloneCast('horse_carriage', scale);
  const g = new THREE.Group();
  const model = SkeletonUtils.clone(gltf.scene);
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
    }
  });
  model.scale.setScalar(scale);
  g.add(model);
  return g;
}

function cloneThreeYupBros(scale = 1.0, key = 'three_yup_bros') {
  const gltf = assets.humans[key];
  const g = new THREE.Group();
  const model = SkeletonUtils.clone(gltf.scene);
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (m.envMapIntensity !== undefined) m.envMapIntensity = 0.55;
          if (typeof m.roughness === 'number') m.roughness = Math.max(0.55, m.roughness);
        }
      }
    }
  });
  model.scale.setScalar(scale);
  g.add(model);
  // Contact shadows under each of the 3 bros in wedge formation
  for (const [sx, sz] of [[0, 0], [-0.56, -0.44], [0.56, -0.54]]) {
    const sh = attachContactShadow(g, 0.42 * scale, 0.42 * scale, 0.42);
    sh.position.x = sx * scale;
    sh.position.z = sz * scale;
  }
  const mixer = new THREE.AnimationMixer(model);
  for (const clip of (gltf.animations || [])) {
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.play();
  }
  return { root: g, mixer, isSkinned: (gltf.animations || []).length > 0 };
}

function cloneDeliveryBike(scale = 1.12) {
  const g = new THREE.Group();
  const src = assets.deliveryBikeMesh;
  if (!src) {
    g.add(makeLiteHuman('delivery_ebike', 1.0));
    attachContactShadow(g, 0.42, 0.85, 0.42);
    return g;
  }
  const m = src.clone(true);
  m.position.set(0, 0, 0);
  m.rotation.set(0, Math.PI, 0); // Native GLB faces -Z; rotate to face +Z toward player
  m.scale.setScalar(scale);
  m.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const mat of mats) {
          if (mat.envMapIntensity !== undefined) mat.envMapIntensity = 0.45;
          if (typeof mat.roughness === 'number') mat.roughness = Math.max(0.55, mat.roughness);
        }
      }
    }
  });
  g.add(m);
  attachContactShadow(g, 0.46 * scale, 1.02 * scale, 0.48);
  return g;
}

function buildObstacleGroup(typeId) {
  const mixers = [];
  let g;
  let isSkinned = false;
  const xmas = isChristmasMode();
  if (typeId === 'santa_claus') {
    if (assets.humans.santa_claus) {
      const h = cloneHuman('santa_claus', 'Walk', 1.0, 1.0);
      g = h.root;
      isSkinned = h.isSkinned;
      if (h.mixer) mixers.push(h.mixer);
    } else {
      g = makeSantaClaus();
    }
  } else if (typeId === 'seagull_fly') {
    const s = makeFlyingSeagull();
    s.root.position.y = 1.58;
    g = new THREE.Group();
    g.add(s.root);
    if (s.mixer) mixers.push(s.mixer);
  } else if (typeId === 'tracksuit_lad') {
    // New Three Irish Yup Bros trio (Cian, Darragh & Tadhg) — dedicated Christmas Jumpers GLB on Christmas levels!
    if (xmas && assets.humans.three_yup_bros_xmas) {
      const trio = cloneThreeYupBros(1.0, 'three_yup_bros_xmas');
      g = trio.root;
      isSkinned = trio.isSkinned;
      if (trio.mixer) mixers.push(trio.mixer);
    } else if (assets.humans.three_yup_bros) {
      const trio = cloneThreeYupBros(1.0, 'three_yup_bros');
      g = trio.root;
      isSkinned = trio.isSkinned;
      if (trio.mixer) mixers.push(trio.mixer);
      if (xmas) {
        for (const [hx, hy, hz] of [[0, 1.80, 0], [-0.56, 1.76, -0.44], [0.56, 1.74, -0.54]]) {
          const hat = makeSantaHat(0.95);
          hat.position.set(hx, hy, hz);
          g.add(hat);
        }
      }
    } else {
      // Lightweight procedural fallback for Ultra-Lite mode
      g = new THREE.Group();
      const lead = cloneHuman('tracksuit_lad', 'Walk', 1.0, 1.0);
      if (xmas) dressYupBroChristmas(lead.root);
      g.add(lead.root);
      isSkinned = lead.isSkinned;
      if (lead.mixer) mixers.push(lead.mixer);
      const mateKey = assets.humans.yup_bro_mate ? 'yup_bro_mate' : 'tracksuit_lad';
      const mateOffsets = [
        { x: -0.58, z: -0.48, sc: 0.96, spd: 0.94 },
        { x: 0.58, z: -0.60, sc: 0.98, spd: 1.06 }
      ];
      for (const mo of mateOffsets) {
        const m = cloneHuman(mateKey, 'Walk', mo.sc, mo.spd);
        if (xmas) dressYupBroChristmas(m.root);
        m.root.position.set(mo.x, 0, mo.z);
        g.add(m.root);
        if (m.mixer) mixers.push(m.mixer);
      }
    }
  } else if (typeId === 'delivery_ebike') {
    g = cloneDeliveryBike(1.12);
    isSkinned = false;
  } else if (HUMAN_OBSTACLE_CLIPS[typeId]) {
    const clip = HUMAN_OBSTACLE_CLIPS[typeId];
    const h = cloneHuman(typeId, clip, 1.0, typeId === 'delivery_ebike' ? 1.3 : 1.0);
    if (xmas && typeId === 'nightout_crew') dressNightoutChristmas(h.root);
    g = h.root;
    isSkinned = h.isSkinned;
    if (h.mixer) mixers.push(h.mixer);
  } else if (typeId === 'street_sweeper') {
    g = cloneStreetSweeper(1.28);
    attachContactShadow(g, 1.1, 2.2, 0.5);
  } else if (typeId === 'horse_carriage') {
    if (xmas) {
      const sl = cloneSantaSleigh(1.05);
      g = sl.root;
      if (sl.mixer) {
        mixers.push(sl.mixer);
        isSkinned = true;
      }
      attachContactShadow(g, 1.1, 2.2, 0.45);
    } else {
      g = cloneHorseCarriage(0.96);
      attachContactShadow(g, 1.1, 2.2, 0.5);
    }
  } else if (typeId === 'horse_poop') {
    g = cloneCast('horse_poop', 1.15);
    attachContactShadow(g, 0.48, 0.48, 0.35, 0.012);
  } else if (typeId === 'seagull_eating') {
    g = cloneCast('seagull_eating', 1.15);
    attachContactShadow(g, 0.46, 0.52, 0.35, 0.012);
  } else if (typeId === 'street_sleeper') {
    g = cloneCast('street_sleeper', 0.74);
    attachContactShadow(g, 0.72, 0.36, 0.45, 0.012);
  } else {
    g = cloneCast(typeId, 1.0);
  }
  return { group: g, mixers, isSkinned };
}

function addObstacleAt(typeId, laneVal, zPos, occupiedLanes = null, canShift = false) {
  const type = OBSTACLE_TYPES[typeId];
  const { group, mixers, isSkinned } = buildObstacleGroup(typeId);
  group.userData._styleRole = 'actor';
  group.userData._proportionRoot = true;
  if (visualStyle !== 'normal') applyVisualStyleToObject(group, 'actor');
  group.position.set(laneVal * LANE_W, 0, zPos);
  scene.add(group);

  const shiftDir = canShift && type.mover
    ? (laneVal <= MIN_LANE ? 1 : laneVal >= MAX_LANE ? -1 : (Math.random() < 0.5 ? -1 : 1))
    : 0;

  obstacles.push({
    type,
    group,
    mixers,
    isSkinned,
    lane: laneVal,
    lanes: occupiedLanes || [Math.round(laneVal)],
    z: zPos,
    knocked: false,
    vx: 0,
    vy: 0,
    vz: 0,
    hit: false,
    clearedByJump: false,
    clearedByDuck: false,
    soundPlayed: false,
    shiftDir,
    shifted: false,
    phase: Math.random() * 6.28
  });
}

function triggerMegaBlast() {
  let cleared = 0;
  for (const ob of obstacles) {
    if (ob.knocked || ob.z < -52 || ob.z > 4) continue;
    ob.knocked = true;
    ob.hit = true;
    const side = ob.lane >= player.lane ? 1 : -1;
    ob.vx = side * (7 + Math.random() * 4);
    ob.vy = 8.5 + Math.random() * 4;
    ob.vz = -10 - Math.random() * 4;
    spawn3DParticles(new THREE.Vector3(ob.group.position.x, 1.1, ob.z), 8, 0xfde047);
    cleared++;
  }
  if (cleared > 0) {
    combo = Math.min(8, combo + Math.min(4, cleared));
    if (combo > maxCombo) maxCombo = combo;
    comboTimer = 5.0;
    punchesLanded += cleared;
    distance += cleared * 12;
  }
  hitStop = 0.11;
  shakeTime = 0.42;
  blastRing.visible = true;
  blastRing.position.set(player.x, 0.35, 0);
  blastRing.scale.setScalar(0.5);
  blastRingMat.color.setHex(0xfde047);
  blastRingMat.opacity = 1.0;
  blastRingTimer = 0.55;
  Audio.sfxMegaBomb();
  triggerHaptic('celebrate');
  addPopup(cleared > 0 ? `💥 MEGA CRAIC BLAST! x${cleared}` : '💥 BOOM!', new THREE.Vector3(player.x, 2.2, -0.5), '#fde047', true);
}

function spawnWave(zOverride = SPAWN_Z, forcedOpenLane = null, forcePint = false) {
  // Crowded slower Tetris density (scaled by Level Campaign when active!)
  waveCount = gameMode === 'levels' && currentLevel ? currentLevel.id : (1 + Math.floor(distance / 75));
  let targetFill = 2;
  let moverChance = Math.min(0.62, 0.08 + distance / 750);
  if (gameMode === 'levels' && currentLevel) {
    const [fMin, fMax] = currentLevel.fill;
    targetFill = fMin + Math.floor(Math.random() * (fMax - fMin + 1));
    moverChance = currentLevel.mover;
  } else {
    if (distance < 70) targetFill = Math.random() < 0.45 ? 2 : 3;
    else if (distance < 180) targetFill = Math.random() < 0.35 ? 3 : 4;
    else targetFill = 4;
  }

  // Always reserve at least 1 completely open gap lane
  const openLane = forcedOpenLane !== null ? forcedOpenLane : ALL_LANES[Math.floor(Math.random() * ALL_LANES.length)];
  const freeLanes = ALL_LANES.filter((l) => l !== openLane);

  const used = new Set();

  // If a brand-new encounter just unlocked, showcase it first in this wave!
  if (pendingShowcase) {
    const scType = pendingShowcase;
    pendingShowcase = null;
    if (!(customCastOnly && GENERIC_FILLER_TYPES.has(scType))) {
      if (scType === 'horse_carriage') {
        const pairs = [[-2, -1], [-1, 0], [0, 1], [1, 2]].filter(([a, b]) => freeLanes.includes(a) && freeLanes.includes(b));
        if (pairs.length > 0) {
          const [a, b] = pairs[Math.floor(Math.random() * pairs.length)];
          addObstacleAt('horse_carriage', (a + b) / 2, zOverride, [a, b], false);
          used.add(a);
          used.add(b);
          addObstacleAt('horse_poop', Math.random() < 0.5 ? a : b, zOverride + 5.8, null, false);
        }
      } else if (scType === 'street_sweeper') {
        const pairs = [[-2, -1], [-1, 0], [0, 1], [1, 2]].filter(([a, b]) => freeLanes.includes(a) && freeLanes.includes(b));
        if (pairs.length > 0) {
          const [a, b] = pairs[Math.floor(Math.random() * pairs.length)];
          addObstacleAt('street_sweeper', (a + b) / 2, zOverride, [a, b], false);
          used.add(a);
          used.add(b);
        }
      } else if (scType === 'street_sleeper') {
        const outer = [-2, 2].filter((l) => freeLanes.includes(l));
        if (outer.length > 0) {
          const ol = outer[Math.floor(Math.random() * outer.length)];
          addObstacleAt('street_sleeper', ol, zOverride, [ol], false);
          used.add(ol);
        }
      } else {
        const l = freeLanes[Math.floor(Math.random() * freeLanes.length)];
        addObstacleAt(scType, l, zOverride, [l], OBSTACLE_TYPES[scType].mover);
        used.add(l);
      }
    }
  }

  // Rare 2-lane Dublin Street Sweeper (un-punchable!)
  if (unlockedTypes.has('street_sweeper') && used.size === 0) {
    const sweeperPairs = [
      [-2, -1], [-1, 0], [0, 1], [1, 2]
    ].filter(([a, b]) => freeLanes.includes(a) && freeLanes.includes(b));
    if (sweeperPairs.length > 0 && Math.random() < 0.09 && targetFill >= 2) {
      const [a, b] = sweeperPairs[Math.floor(Math.random() * sweeperPairs.length)];
      addObstacleAt('street_sweeper', (a + b) / 2, zOverride, [a, b], false);
      used.add(a);
      used.add(b);
    }
  }

  // Chance to spawn Dublin Horse & Carriage once unlocked (295m+)
  if (unlockedTypes.has('horse_carriage') && used.size === 0) {
    const carriagePairs = [
      [-2, -1], [-1, 0], [0, 1], [1, 2]
    ].filter(([a, b]) => freeLanes.includes(a) && freeLanes.includes(b));

    if (carriagePairs.length > 0 && Math.random() < 0.24 && targetFill >= 2) {
      const [a, b] = carriagePairs[Math.floor(Math.random() * carriagePairs.length)];
      addObstacleAt('horse_carriage', (a + b) / 2, zOverride, [a, b], false);
      used.add(a);
      used.add(b);
      addObstacleAt('horse_poop', Math.random() < 0.5 ? a : b, zOverride + 5.8, null, false);
    }
  }

  // Street sleeper respectfully on outer kerb lanes once unlocked (255m+)
  if (unlockedTypes.has('street_sleeper')) {
    const outerFree = [-2, 2].filter((l) => freeLanes.includes(l) && !used.has(l));
    if (outerFree.length > 0 && used.size < targetFill && Math.random() < 0.28) {
      const ol = outerFree[Math.floor(Math.random() * outerFree.length)];
      addObstacleAt('street_sleeper', ol, zOverride, [ol], false);
      used.add(ol);
    }
  }

  let normalPool = Array.from(unlockedTypes).filter(
    (t) => t !== 'horse_carriage' && t !== 'street_sweeper' && t !== 'street_sleeper'
      && !(customCastOnly && GENERIC_FILLER_TYPES.has(t))
  );
  if (normalPool.length === 0) normalPool = ['two_shoppers'];

  // Fill remaining Tetris slots from unlocked cast only
  const candidates = freeLanes.filter((l) => !used.has(l)).sort(() => Math.random() - 0.5);
  for (const lane of candidates) {
    if (used.size >= targetFill) break;
    const pick = normalPool[Math.floor(Math.random() * normalPool.length)];
    const zJitter = (Math.random() - 0.5) * 1.4;
    const canShift = Math.random() < moverChance;
    addObstacleAt(pick, lane, zOverride + zJitter, [lane], canShift);
    used.add(lane);
  }

  // Spawn a Pint of Guinness, Spice Bag, or RARE Shockwave Bomb / Pint Magnet inside the open gap!
  const dropChance = gameMode === 'levels' ? 0.32 : 0.26;
  if (forcePint || Math.random() < dropChance) {
    let kind = 'pint';
    if (!forcePint) {
      const r = Math.random();
      if (gameMode === 'levels') {
        if (r < 0.04) kind = 'megabomb';
        else if (r < 0.09) kind = 'magnet';
        else if (r < 0.17) kind = 'spicebag';
      } else {
        if (r < 0.025) kind = 'megabomb';
        else if (r < 0.06) kind = 'magnet';
        else if (r < 0.13) kind = 'spicebag';
      }
    }
    const holder = new THREE.Group();
    if (kind === 'megabomb' || kind === 'magnet') {
      holder.add(makeLiteCollectible(kind));
      holder.add(makeGlowSprite(kind === 'megabomb' ? 0xff453a : 0x22d3ee, 1.65));
    } else {
      const src = kind === 'spicebag' ? assets.spiceBag : assets.guinnessPint;
      if (src) {
        const m = src.clone();
        m.scale.setScalar(kind === 'spicebag' ? 0.9 : 1.35);
        holder.add(m);
      } else {
        holder.add(makeLiteCollectible(kind));
      }
      holder.add(makeGlowSprite(kind === 'spicebag' ? 0xff7a1a : 0xfbbf24, 1.35));
    }
    holder.userData._styleRole = 'actor';
    if (visualStyle !== 'normal') applyVisualStyleToObject(holder, 'actor');
    holder.position.set(openLane * LANE_W, 0.95, zOverride);
    scene.add(holder);
    collectibles.push({ mesh: holder, lane: openLane, z: zOverride, kind, collected: false });
  }
}

function knock(target, side) {
  target.vx = side * (5 + Math.random() * 2);
  target.vy = 6.2;
  target.vz = -7;
}

function checkPunchHits(fromRush) {
  for (const ob of obstacles) {
    if (ob.knocked || ob.type.id === 'horse_carriage' || ob.type.id === 'street_sweeper' || ob.type.id === 'horse_poop') continue;
    const laneDist = Math.abs(ob.lane - player.lane);
    if (laneDist < 0.72 && ob.z > -4.2 && ob.z < 1.2) {
      if (fromRush || ob.type.kind === 'punchable' || ob.type.id === 'seagull_fly' || ob.type.id === 'seagull_eating') {
        ob.knocked = true;
        knock(ob, ob.lane >= player.lane ? 1 : -1);
        onPunchLanded(15, fromRush, ob.type.id.startsWith('seagull') ? 0xffffff : 0xffe27a);
      }
    }
  }
}

function onPunchLanded(base, fromRush, color) {
  punchesLanded++;
  bumpCombo();
  const pts = base * combo;
  distance += pts;
  shakeTime = 0.16;
  if (!fromRush) hitStop = 0.045;
  const wp = new THREE.Vector3(player.x, 1.4, -1.0);
  spawn3DParticles(wp, 14, color);
  addPopup(`${PUNCH_QUIPS[Math.floor(Math.random() * PUNCH_QUIPS.length)]} +${pts}m`, wp, '#ffb347', true);
  Audio.sfxPunchHit();
}

function activateIrishSuperpower() {
  if (state !== 'playing' || guinnessCount < 10 || superTimer > 0) return;
  guinnessCount = 0;
  superTimer = 6.5;
  hitStop = 0.08;
  shakeTime = 0.35;
  blastRing.visible = true;
  blastRing.position.set(player.x, 0.35, 0);
  blastRing.scale.setScalar(0.5);
  blastRingMat.color.setHex(0x4ade80);
  blastRingMat.opacity = 1.0;
  blastRingTimer = 0.55;
  if (superBtn) superBtn.classList.add('hidden');
  Audio.sfxSuperIrish();
  triggerHaptic('celebrate');
  addPopup('🍺 "SURE I\'M GRAND!!" ☘️', new THREE.Vector3(player.x, 2.35, -0.5), '#4ade80', true);
  updateHUD();
}

function damagePlayer(obstacleId = null) {
  if (player.invulnTimer > 0 || rushTimer > 0 || superTimer > 0 || DEBUG_PUNCH) return;
  player.hp -= 1;
  player.invulnTimer = 1.2;
  combo = 1;
  jumpStreak = 0;
  duckStreak = 0;
  shakeTime = 0.28;
  flashRed = 0.7;
  const isXmasSleigh = isChristmasMode() && obstacleId === 'horse_carriage';
  const hitType = obstacleId ? OBSTACLE_TYPES[obstacleId] : null;
  const quip = isXmasSleigh
    ? '"🛷 HO HO HO! MIND THE SLEIGH!"'
    : ((hitType && hitType.quote) ? hitType.quote : HIT_QUIPS[Math.floor(Math.random() * HIT_QUIPS.length)]);
  addPopup(quip, new THREE.Vector3(player.x, 2.0, 0), '#ff6b6b', true);
  if (obstacleId && typeof Audio.sfxHitByObstacle === 'function') {
    Audio.sfxHitByObstacle(isXmasSleigh ? 'santa_claus' : obstacleId);
  } else {
    Audio.sfxHit();
  }
  triggerHaptic('hit');
  updateHUD();
  if (player.hp <= 0) triggerGameOver();
}

// ---------------------------------------------------------------------------
// Update loop
// ---------------------------------------------------------------------------
function updateCrowd(dt, dz) {
  const t = performance.now() * 0.001;
  for (const c of crowd) {
    c.root.position.z += dz + c.dir * c.walk * dt;
    if (c.mixer) {
      updateMixerStyled(c.mixer, dt);
    } else {
      c.root.position.y = Math.abs(Math.sin(t * 5 + c.phase)) * 0.045;
      c.root.rotation.z = Math.sin(t * 5 + c.phase) * 0.03;
    }
    if (c.root.position.z > 12) c.root.position.z -= 135 + Math.random() * 20;
    if (c.root.position.z < -140) c.root.position.z += 140;
  }
}

function update(dt) {
  const time = performance.now() * 0.001;
  gradePass.uniforms.time.value = time;
  roadUniforms.uTime.value = time;

  const runDz = state === 'playing' ? worldSpeed * (rushTimer > 0 ? 1.45 : 1) * dt : 0;
  if (RAIN_COUNT > 0 && rainLines.visible) {
    const rp = rainGeo.attributes.position.array;
    const isSnow = weatherMode === 'snow';
    const isFloat = weatherMode === 'sparks' || weatherMode === 'confetti';
    const fallRate = isSnow ? 2.1 : (isFloat ? 1.8 : 13.0);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const o = i * 6;
      const sway = isSnow ? Math.sin(time * 2.0 + i) * 0.9 * dt : (isFloat ? Math.cos(time * 3.0 + i) * 1.4 * dt : 0);
      rp[o] += sway;
      rp[o + 3] += sway;
      rp[o + 1] -= fallRate * dt;
      rp[o + 4] -= fallRate * dt;
      rp[o + 2] += runDz;
      rp[o + 5] += runDz;
      if (rp[o + 1] < 0 || rp[o + 2] > 6) {
        const nx = player.x + (Math.random() - 0.5) * 16;
        const ny = 7 + Math.random() * 4;
        const nz = rp[o + 2] > 6 ? rp[o + 2] - 60 : rp[o + 2];
        const lenY = isSnow || isFloat ? 0.14 : 0.42;
        const lenZ = isSnow || isFloat ? 0.04 : 0.12;
        rp.set([nx, ny, nz, nx - (isSnow || isFloat ? 0.04 : 0.03), ny - lenY, nz + lenZ], o);
      }
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  for (const sp of splashes) {
    sp.life += dt * sp.speed;
    if (sp.life >= 1) {
      sp.life = 0;
      sp.mesh.position.set((Math.random() - 0.5) * 8.4, 0.015, 1.5 - Math.random() * 28);
    } else {
      sp.mesh.position.z += runDz;
    }
    sp.mesh.scale.setScalar(0.5 + sp.life * 2.4);
    sp.mat.opacity = (1 - sp.life) * 0.32;
  }

  if (!ready) return;

  // --- DUBLIN LUAS RED LINE DROP-OFF INTRO CUTSCENE (Perpendicular Cross-Street!) ---
  if (state === 'intro') {
    introTime += dt;
    for (const ob of obstacles) for (const m of ob.mixers) updateMixerStyled(m, dt * 0.5);
    updateCrowd(dt, 0);
    updateLightPools();
    const rig = getChaseCameraParams(false, worldSpeed);

    // Phase 1 (0 -> 2.1s): Cinematic pan from An Post GPO portico following the Luas gliding in from RIGHT (+34) to x = 0!
    if (introTime < 2.1) {
      const t = introTime / 2.1;
      const easeOut = 1 - Math.pow(1 - t, 3);
      luasMesh.position.x = 46 * (1 - easeOut);
      const panEase = t * t * (3 - 2 * t);
      camera.fov += (rig.fov - camera.fov) * Math.min(1, dt * 4);
      camera.updateProjectionMatrix();
      camera.position.set(
        -5.4 + (1.4 - -5.4) * panEase,
        3.2 + (2.75 - 3.2) * panEase,
        11.2 + (11.8 - 11.2) * panEase
      );
      camera.lookAt(
        13.5 + (0.0 - 13.5) * panEase,
        4.4 + (1.7 - 4.4) * panEase,
        -2.0 + (1.2 - -2.0) * panEase
      );
    } else if (introTime < 3.0) {
      // Phase 2 (2.1 -> 3.0s): Luas stops at O'Connell St / Henry St crossing! Player steps off on the OTHER (far) side (z = 0)!
      luasMesh.position.x = 0;
      if (!introBell1 && introTime > 2.18) {
        introBell1 = true;
      }
      if (introTime > 2.4) {
        playerGroup.visible = true;
        if (playerRig && playerRig.mixer) {
          playerRig.play('Idle', 0.1, 1.0, false);
          updateMixerStyled(playerRig.mixer, dt);
        }
      }
      camera.position.set(1.4, 2.75, 11.8);
      camera.lookAt(0, 1.7, 1.2);
    } else if (introTime < 4.9) {
      // Phase 3 (3.0 -> 4.9s): Luas pulls away to the LEFT (-38) past the Luas shelter & Georgian corner,
      // REVEALING the player on the far side while the camera smoothly zooms into Henry Street chase view!
      if (!introBell2) {
        introBell2 = true;
      }
      const t = (introTime - 3.0) / 1.9;
      const easeIn = t * t * t;
      luasMesh.position.x = -52 * easeIn;

      const camEase = t * t * (3 - 2 * t);
      camera.fov += (rig.fov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
      camera.position.set(
        1.4 * (1 - camEase),
        2.75 + (rig.camY - 2.75) * camEase,
        11.8 + (rig.camZ - 11.8) * camEase
      );
      camera.lookAt(0, 1.7 + (1.3 - 1.7) * camEase, 1.2 + (-16 - 1.2) * camEase);

      if (playerRig && playerRig.mixer) {
        playerRig.play(t > 0.55 ? 'Walk' : 'Idle', 0.2, 1.15, false);
        updateMixerStyled(playerRig.mixer, dt);
      }
    } else {
      luasMesh.visible = false;
      playerGroup.visible = true;
      state = 'playing';
      checkProgressiveUnlocks();
      Audio.sfxStart();
      Audio.startMusic();
    }
    return;
  }

  if (state === 'paused' || state === 'gameover' || state === 'levelclear') return;

  if (state !== 'playing') {
    if (crossStreetGroup) {
      crossStreetGroup.visible = true;
      crossStreetGroup.position.z = 0;
    }
    updateCrowd(dt, 0);
    if (playerRig && playerRig.mixer) {
      playerRig.play('Idle', 0.2, 0.9, false);
      updateMixerStyled(playerRig.mixer, dt);
    }
    const rig = getChaseCameraParams(false, 3.4);
    camera.fov += (rig.fov - camera.fov) * Math.min(1, dt * 5);
    camera.updateProjectionMatrix();
    camera.position.set(
      Math.sin(time * 0.32) * (1.6 - rig.narrow * 0.7),
      rig.camY + Math.sin(time * 0.45) * 0.08,
      rig.camZ + 0.8
    );
    camera.lookAt(Math.sin(time * 0.22) * (2.2 - rig.narrow * 1.1), 1.6, -16);
    updateLightPools();
    return;
  }

  if (hitStop > 0) {
    hitStop -= dt;
    return;
  }

  const rushMult = superTimer > 0 ? 1.55 : (rushTimer > 0 ? 1.42 : 1.0);
  const maxSpd = gameMode === 'levels' && currentLevel ? currentLevel.maxSpeed : MAX_SPEED;
  worldSpeed = Math.min(maxSpd, worldSpeed + dt * 0.032); // Slower, crowded street pace
  const activeSpeed = worldSpeed * rushMult;
  const dz = activeSpeed * dt;
  distance += dz;

  // Level Finish Arch & Level Clear check
  if (gameMode === 'levels' && currentLevel && !levelCleared) {
    if (!finishArchSpawned && distance >= currentLevel.goal - 32) {
      finishArchSpawned = true;
      finishArch = makeFinishArch(-32);
      scene.add(finishArch);
    }
    if (finishArch) {
      finishArch.position.z = distance - currentLevel.goal;
    }
    if (distance >= currentLevel.goal) {
      triggerLevelClear();
      return;
    }
  }

  // Progressive discovery banner timer & unlocks (Endless mode)
  if (bannerTimer > 0) {
    bannerTimer -= dt;
    if (bannerTimer <= 0 && encBanner) encBanner.classList.remove('visible');
  }
  if (gameMode === 'endless') checkProgressiveUnlocks();

  if (gameMode === 'endless' && Math.floor(distance) > bestScore) {
    bestScore = Math.floor(distance);
    localStorage.setItem('hsd_best_v5', String(bestScore));
  }

  roadUniforms.uScrollZ.value += dz;
  for (const t of roadTextures) t.offset.y += dz / 2.6;
  for (const seg of streetSegments) {
    seg.position.z += dz;
    if (seg.position.z > SEG_LEN + 12) seg.position.z -= SEG_COUNT * SEG_LEN;
  }
  if (crossStreetGroup && crossStreetGroup.visible) {
    crossStreetGroup.position.z += dz;
    if (crossStreetGroup.position.z > 36) crossStreetGroup.visible = false;
  }
  updateCrowd(dt, dz);
  updateLightPools();

  // Player motion across 5 Tetris lanes
  player.lane += (player.targetLane - player.lane) * Math.min(1, dt * 13);
  player.x = player.lane * LANE_W;
  if (player.y > 0 || player.vy !== 0) {
    player.y += player.vy * dt;
    player.vy -= 24 * dt;
    if (player.y <= 0) {
      player.y = 0;
      player.vy = 0;
    }
  }
  if (DEBUG_PUNCH) player.punchTimer = 0.2;
  player.duckTimer = Math.max(0, player.duckTimer - dt);
  player.punchTimer = Math.max(0, player.punchTimer - dt);
  player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  shakeTime = Math.max(0, shakeTime - dt);
  flashRed = Math.max(0, flashRed - dt * 2.2);
  rushTimer = Math.max(0, rushTimer - dt);
  superTimer = Math.max(0, superTimer - dt);
  const magActive = magnetTimer > 0;
  magnetTimer = Math.max(0, magnetTimer - dt);
  if (wasMagnetActive && magnetTimer <= 0) {
    Audio.sfxMagnetEnd();
  }
  wasMagnetActive = magnetTimer > 0;

  // Update 3D Magnet Aura rings & cyan sparkles
  magnetAuraGroup.visible = magnetTimer > 0;
  if (magnetTimer > 0) {
    magRing1.rotation.z += dt * 4.2;
    magRing1.rotation.x += dt * 2.1;
    magRing2.rotation.y -= dt * 3.8;
    const mp = 1 + Math.sin(time * 9) * 0.08;
    magnetAuraGroup.scale.setScalar(mp);
    magnetSparkTimer -= dt;
    if (magnetSparkTimer <= 0) {
      magnetSparkTimer = 0.14;
      const a = Math.random() * Math.PI * 2;
      spawn3DParticles(new THREE.Vector3(player.x + Math.cos(a) * 0.9, 0.9 + Math.random() * 0.8, Math.sin(a) * 0.5), 1, 0x22d3ee);
    }
  } else if (magActive) {
    magnetAuraGroup.visible = false;
  }

  // Update 3D "SURE I'M GRAND!" 10-Guinness Superpower Aura
  superAuraGroup.visible = superTimer > 0;
  superLight.intensity = superTimer > 0 ? 55 + Math.sin(time * 28) * 18 : 0;
  if (superTimer > 0) {
    supRing1.rotation.z += dt * 6.5;
    supRing2.rotation.y -= dt * 5.2;
    supRing2.rotation.x += dt * 3.0;
    superAuraGroup.scale.setScalar(1 + Math.sin(time * 12) * 0.12);
  }
  if (blastRingTimer > 0) {
    blastRingTimer -= dt;
    const p = 1 - Math.max(0, blastRingTimer / 0.55);
    blastRing.scale.setScalar(0.5 + p * 22);
    blastRingMat.opacity = Math.max(0, (1 - p) * 0.9);
    if (blastRingTimer <= 0) blastRing.visible = false;
  }
  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
  }

  // Real skeletal animation state machine for skinned MPFB2 player_dublin.glb!
  player.walkPhase += dt * (6.5 + activeSpeed * 0.55);
  if (playerRig) {
    const ducking = player.duckTimer > 0;
    const punching = player.punchTimer > 0;
    const jumping = player.y > 0.08;
    const lean = (player.lane - player.targetLane) * 0.24;
    if (playerRig.mixer) {
      if (punching) playerRig.play('Punch', 0.06, 1.8, false);
      else if (ducking) playerRig.play('Duck', 0.08, 1.2, false);
      else if (jumping) playerRig.play('Jump', 0.08, 1.0, false);
      else if (rushTimer > 0) playerRig.play('Run', 0.12, 1.15, false);
      else playerRig.play('Walk', 0.14, 1.15 + Math.max(0, activeSpeed - 3.4) * 0.14, false);
      updateMixerStyled(playerRig.mixer, dt);
      playerGroup.position.set(player.x, player.y, 0);
      playerGroup.rotation.set(0, 0, lean);
      playerGroup.scale.set(1, 1, 1);
      playerRig.root.position.z = punching ? -Math.sin((player.punchTimer / 0.32) * Math.PI) * 0.28 : 0;
    } else {
      const bob = jumping ? 0 : Math.abs(Math.sin(player.walkPhase)) * 0.07;
      playerGroup.position.set(player.x, player.y + bob, 0);
      playerGroup.rotation.set(ducking ? -0.55 : 0, 0, lean);
      playerGroup.scale.set(1, ducking ? 0.62 : 1, 1);
    }
    playerGroup.visible = !(player.invulnTimer > 0 && Math.floor(performance.now() / 80) % 2 === 0);
  }

  punchRingMat.opacity = player.punchTimer > 0 ? Math.min(0.9, player.punchTimer * 3) : 0;
  punchRing.scale.setScalar(1 + (0.32 - player.punchTimer) * 2.8);
  rushLight.intensity = rushTimer > 0 ? 45 + Math.sin(time * 30) * 12 : 0;
  gradePass.uniforms.rush.value += ((rushTimer > 0 ? 1 : 0) - gradePass.uniforms.rush.value) * Math.min(1, dt * 5);
  gradePass.uniforms.damage.value = flashRed;

  // Aspect-adaptive chase camera so player & all 5 lanes stay clearly visible on both mobile portrait and desktop!
  const rig = getChaseCameraParams(rushTimer > 0, worldSpeed);
  camera.fov += (rig.fov - camera.fov) * Math.min(1, dt * 5);
  camera.updateProjectionMatrix();
  const cbob = player.y > 0.1 ? 0 : Math.abs(Math.sin(player.walkPhase)) * 0.035;
  const sx = shakeTime > 0 ? (Math.random() - 0.5) * shakeTime * 0.85 : 0;
  const sy = shakeTime > 0 ? (Math.random() - 0.5) * shakeTime * 0.85 : 0;
  camera.position.set(player.x * rig.camXFactor + sx, rig.camY + player.y * 0.4 + cbob + sy, rig.camZ);
  camera.lookAt(player.x * rig.lookXFactor, 1.3 + player.y * 0.2, -16);

  skyLight.position.set(player.x + 6, 18, 2);
  skyLight.target.position.set(player.x, 0, -8);
  rimLight.position.set(player.x - 7, 6.5, -14);
  rimLight.target.position.set(player.x, 1.0, 0);

  // Denser crowd waves (more people on Henry Street at a slower pace!)
  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnWave();
    spawnTimer = Math.max(1.15, 1.92 - (worldSpeed - 3.4) * 0.12) + Math.random() * 0.28;
  }
  if (rushTimer > 0) checkPunchHits(true);

  // Obstacles
  for (const ob of obstacles) {
    for (const m of ob.mixers) updateMixerStyled(m, dt);

    if (ob.knocked) {
      ob.group.position.x += ob.vx * dt;
      ob.group.position.y += ob.vy * dt;
      ob.group.position.z += ob.vz * dt + dz;
      ob.vy -= 20 * dt;
      ob.group.rotation.x -= 6 * dt;
      ob.group.rotation.z += 5 * dt * Math.sign(ob.vx);
      continue;
    }

    const extraSpeed = ob.type.id === 'seagull_fly' ? 3.5
      : ob.type.id === 'delivery_ebike' ? 2.4
      : ob.type.id === 'street_sweeper' ? 0.8
      : ob.type.id === 'horse_carriage' ? 0.6
      : (ob.type.kind === 'low' ? 0 : 0.7);
    ob.z += dz + extraSpeed * dt;
    ob.group.position.z = ob.z;

    // Smooth motion: skinned MPFB2 humans use real skeletal animation; props use subtle procedural motion
    if (ob.type.id === 'seagull_fly') {
      ob.group.position.y = Math.sin(time * 5 + ob.phase) * 0.12;
      ob.group.rotation.z = Math.sin(time * 3 + ob.phase) * 0.14;
    } else if (ob.type.id === 'seagull_eating') {
      ob.group.rotation.x = Math.max(0, Math.sin(time * 8 + ob.phase)) * 0.16;
    } else if (ob.type.id === 'delivery_ebike') {
      ob.group.position.y = Math.abs(Math.sin(time * 18 + ob.phase)) * 0.018;
      ob.group.rotation.z = Math.sin(time * 9 + ob.phase) * 0.048;
    } else if (ob.type.id === 'street_sweeper') {
      ob.group.position.y = Math.abs(Math.sin(time * 24 + ob.phase)) * 0.015;
    } else if (ob.type.id === 'horse_carriage') {
      ob.group.position.y = Math.abs(Math.sin(time * 6 + ob.phase)) * 0.04;
    } else if (ob.isSkinned || ob.type.id === 'street_sleeper' || ob.type.id === 'horse_poop') {
      ob.group.position.y = 0;
      ob.group.rotation.z = 0;
    } else {
      ob.group.position.y = Math.abs(Math.sin(time * 5.5 + ob.phase)) * 0.055;
      ob.group.rotation.z = Math.sin(time * 5.5 + ob.phase) * 0.035;
    }

    // Unexpected lateral movers (sidestep smoothly into an adjacent lane!)
    if (ob.shiftDir !== 0 && !ob.shifted && ob.z > -28 && ob.z < -11) {
      const targetLane = ob.lane + ob.shiftDir;
      if (targetLane >= MIN_LANE && targetLane <= MAX_LANE) {
        ob.lane += ob.shiftDir * dt * (ob.type.fast ? 1.8 : 1.0);
        ob.group.position.x = ob.lane * LANE_W;
        if (Math.abs(ob.lane - Math.round(ob.lane)) < 0.06 && Math.round(ob.lane) !== Math.round(ob.lanes[0])) {
          ob.lane = Math.round(ob.lane);
          ob.lanes = [ob.lane];
          ob.shifted = true;
        }
      }
    }

    // "SURE I'M GRAND!!" 10-Guinness Superpower: KO EVERY obstacle passing in ALL lanes!
    if (superTimer > 0 && !ob.knocked && ob.z > -4.8 && ob.z < 1.6) {
      ob.knocked = true;
      ob.hit = true;
      const side = ob.lane >= player.lane ? 1 : -1;
      ob.vx = side * (8 + Math.random() * 4);
      ob.vy = 8.5 + Math.random() * 4;
      ob.vz = -10 - Math.random() * 4;
      bumpCombo();
      punchesLanded++;
      const pts = 20 * combo;
      distance += pts;
      shakeTime = 0.14;
      spawn3DParticles(new THREE.Vector3(ob.group.position.x, 1.2, ob.z), 10, 0x4ade80);
      addPopup(`${SUPER_QUIPS[Math.floor(Math.random() * SUPER_QUIPS.length)]} +${pts}m`, new THREE.Vector3(ob.group.position.x, 1.9, ob.z), '#fde047', true);
      Audio.sfxPunchHit();
      continue;
    }

    // Jump & Duck Streak Multipliers (with pitch-escalating SFX!)
    if (!ob.hit && !ob.knocked && Math.abs(ob.lane - player.lane) < 0.78 && ob.z > 0.25 && ob.z < 1.35) {
      if (ob.type.kind === 'low' && player.y > 0.42 && !ob.clearedByJump) {
        ob.clearedByJump = true;
        jumpStreak++;
        if (jumpStreak >= 2) {
          const mult = Math.min(8, jumpStreak);
          const bonus = 12 * mult;
          distance += bonus;
          bumpCombo();
          Audio.sfxStreak(jumpStreak, 'jump');
          spawn3DParticles(new THREE.Vector3(player.x, 1.1, 0), 8, 0x4ade80);
          addPopup(`🦘 JUMP STREAK x${mult}! +${bonus}m`, new THREE.Vector3(player.x, 2.15, 0), '#86efac', mult >= 3);
        }
      } else if (ob.type.kind === 'high' && player.duckTimer > 0 && !ob.clearedByDuck) {
        ob.clearedByDuck = true;
        duckStreak++;
        if (duckStreak >= 2) {
          const mult = Math.min(8, duckStreak);
          const bonus = 15 * mult;
          distance += bonus;
          bumpCombo();
          Audio.sfxStreak(duckStreak, 'duck');
          spawn3DParticles(new THREE.Vector3(player.x, 1.0, 0), 8, 0x38bdf8);
          addPopup(`🦆 DUCK STREAK x${mult}! +${bonus}m`, new THREE.Vector3(player.x, 2.15, 0), '#7dd3fc', mult >= 3);
        }
      }
    }

    if (player.punchTimer > 0.08 && Math.abs(ob.lane - player.lane) < 0.68 && ob.z > -4.2 && ob.z < 1.0) {
      if (ob.type.kind === 'punchable' || ob.type.id === 'seagull_fly' || ob.type.id === 'seagull_eating') {
        checkPunchHits(false);
        continue;
      }
    }

    // Collision check (carriage & street sweeper block 2 lanes cleanly)
    const isTwoLane = ob.type.id === 'horse_carriage' || ob.type.id === 'street_sweeper';
    const halfWidth = isTwoLane ? 1.05 : 0.48;
    const zMin = isTwoLane ? -2.2 : -0.85;
    const zMax = isTwoLane ? 2.1 : 0.75;
    if (!ob.hit && ob.z > zMin && ob.z < zMax && Math.abs(ob.lane - player.lane) < halfWidth) {
      const avoidedHigh = ob.type.kind === 'high' && player.duckTimer > 0;
      const avoidedLow = ob.type.kind === 'low' && player.y > 0.65;
      if (!avoidedHigh && !avoidedLow) {
        ob.hit = true;
        if (ob.type.id === 'horse_poop') spawn3DParticles(new THREE.Vector3(player.x, 0.25, 0), 16, 0x5c3818);
        damagePlayer(ob.type.id);
      }
    }
  }
  obstacles = obstacles.filter((o) => {
    if (o.z > 10 || o.group.position.y < -6) {
      scene.remove(o.group);
      return false;
    }
    return true;
  });

  // Collectibles (with Pint Magnet pull & Guinness pitch escalation!)
  for (const c of collectibles) {
    c.z += dz;
    if (!c.collected && magnetTimer > 0 && c.z > -22 && c.z < 1.8) {
      c.magnetPulled = true;
      c.lane += (player.lane - c.lane) * Math.min(1, dt * 8.5);
      c.mesh.position.x = c.lane * LANE_W;
    }
    c.mesh.position.z = c.z;
    c.mesh.rotation.y += dt * 2.5;
    c.mesh.position.y = 1.05 + Math.sin(time * 4 + c.z) * 0.12;
    if (!c.collected && c.z > -1.0 && c.z < 1.0 && Math.abs(c.lane - player.lane) < (magnetTimer > 0 ? 0.95 : 0.62)) {
      c.collected = true;
      scene.remove(c.mesh);
      bumpCombo();
      const wp = new THREE.Vector3(player.x, 1.9, 0);
      if (c.magnetPulled && c.kind !== 'magnet') Audio.sfxMagnetPull();
      if (c.kind === 'megabomb') {
        triggerMegaBlast();
      } else if (c.kind === 'magnet') {
        magnetTimer = 8.0;
        distance += 20 * combo;
        spawn3DParticles(wp, 16, 0x22d3ee);
        addPopup('🧲 MAGNETISED!', wp, '#67e8f9', true);
        Audio.sfxMagnet();
      } else if (c.kind === 'spicebag') {
        rushTimer = 4.5;
        distance += 40 * combo;
        spawn3DParticles(wp, 18, 0xff7a1a);
        addPopup('SPICE BAG RUSH!!', wp, '#ffd34d', true);
        Audio.sfxSpiceBag();
      } else {
        rollsGrabbed++;
        punchAmmo += 2;
        guinnessCount = Math.min(10, guinnessCount + 1);
        renderPunchButton();
        const pts = 25 * combo;
        distance += pts;
        spawn3DParticles(wp, 10, guinnessCount >= 10 ? 0x4ade80 : 0xfbbf24);
        Audio.sfxGuinness(guinnessCount);
        if (guinnessCount === 10) {
          addPopup('🍺 10 PINTS! "SURE I\'M GRAND!" READY! ⚡', wp, '#4ade80', true);
        } else {
          addPopup(`🍺 GUINNESS (${guinnessCount}/10)!`, wp, '#fde047', false);
        }
      }
    }
  }
  collectibles = collectibles.filter((c) => {
    if (c.collected) return false;
    if (c.z > 10) {
      scene.remove(c.mesh);
      return false;
    }
    return true;
  });

  particles3D = particles3D.filter((p) => {
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.vy -= 14 * dt;
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      return false;
    }
    return true;
  });

  for (const p of popups) {
    p.y += p.vy * dt;
    p.life -= dt;
  }
  popups = popups.filter((p) => p.life > 0);
  updateHUD();
}

// ---------------------------------------------------------------------------
// 2D overlay: non-blocking brief punch/pickup popups only (NO blocking labels!)
// ---------------------------------------------------------------------------
function drawFXOverlay() {
  const w = fxCanvas.width;
  const h = fxCanvas.height;
  fxCtx.clearRect(0, 0, w, h);

  // Comic Ink crisp outer panel border
  if (visualStyle === 'comic') {
    fxCtx.save();
    fxCtx.strokeStyle = 'rgba(15, 12, 24, 0.85)';
    fxCtx.lineWidth = 8;
    fxCtx.strokeRect(4, 4, w - 8, h - 8);
    fxCtx.strokeStyle = 'rgba(255, 250, 230, 0.28)';
    fxCtx.lineWidth = 2;
    fxCtx.strokeRect(10, 10, w - 20, h - 20);
    fxCtx.restore();
  }

  // Pulsing cyan electric border when Magnetised!
  if (magnetTimer > 0 && state === 'playing') {
    const pulse = 0.25 + 0.18 * Math.sin(performance.now() * 0.015);
    fxCtx.save();
    fxCtx.strokeStyle = `rgba(34, 211, 238, ${pulse.toFixed(2)})`;
    fxCtx.lineWidth = 10;
    fxCtx.strokeRect(5, 5, w - 10, h - 10);
    fxCtx.restore();
  }

  // Emerald & gold radial speed lines + banner during "SURE I'M GRAND!!"
  if (superTimer > 0 && state === 'playing') {
    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.hypot(cx, cy);
    const t = performance.now() * 0.008;
    fxCtx.save();
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + (t % 0.4);
      const r0 = maxR * (0.45 + ((i * 37) % 10) * 0.02);
      fxCtx.strokeStyle = i % 2 === 0 ? 'rgba(74, 222, 128, 0.36)' : 'rgba(253, 224, 71, 0.38)';
      fxCtx.lineWidth = 3.5;
      fxCtx.beginPath();
      fxCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      fxCtx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
      fxCtx.stroke();
    }
    fxCtx.font = '800 20px "Uncial Antiqua", Georgia, serif';
    fxCtx.textAlign = 'center';
    fxCtx.lineWidth = 5;
    fxCtx.strokeStyle = '#064e3b';
    fxCtx.strokeText("☘️ SURE I'M GRAND!! — ALL LANES KO! 🍺", cx, Math.max(156, h * 0.24));
    fxCtx.fillStyle = '#fde047';
    fxCtx.fillText("☘️ SURE I'M GRAND!! — ALL LANES KO! 🍺", cx, Math.max(156, h * 0.24));
    fxCtx.restore();
  }

  for (const p of popups) {
    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, Math.min(1, (p.life / p.maxLife) * 1.4));
    fxCtx.font = `700 ${p.big ? 24 : 18}px "Uncial Antiqua", Georgia, serif`;
    fxCtx.textAlign = 'center';
    fxCtx.lineWidth = 5;
    fxCtx.strokeStyle = '#000000';
    fxCtx.strokeText(p.text, p.x, p.y);
    fxCtx.fillStyle = p.color;
    fxCtx.fillText(p.text, p.x, p.y);
    fxCtx.restore();
  }
}

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (menuModal && !menuModal.classList.contains('hidden')) closeMenu();
    else openMenu();
    return;
  }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') triggerAction('left');
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') triggerAction('right');
  else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') triggerAction('jump');
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') triggerAction('duck');
  else if (e.code === 'KeyF' || e.code === 'KeyX' || e.code === 'Enter') triggerAction('punch');
  else if (e.code === 'KeyG' || e.code === 'KeyE') activateIrishSuperpower();
});

let touchStartX = 0;
let touchStartY = 0;
container.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });
container.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.hypot(dx, dy) < 24) {
    triggerHaptic('punch');
    triggerAction('punch');
  } else if (Math.abs(dx) > Math.abs(dy)) {
    triggerHaptic('tap');
    triggerAction(dx > 0 ? 'right' : 'left');
  } else {
    triggerHaptic('tap');
    triggerAction(dy < 0 ? 'jump' : 'duck');
  }
}, { passive: true });

// On-screen control buttons: instant response + button sound + keyboard-like haptic vibration
document.querySelectorAll('.control-dock [data-action]').forEach((btn) => {
  const action = btn.dataset.action;
  const hapticKind = action === 'punch' ? 'punch' : 'tap';
  let lastPointerDown = 0;

  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    lastPointerDown = performance.now();
    pressFeedback(btn, hapticKind, true);
    triggerAction(action);
  });

  btn.addEventListener('click', (e) => {
    // Allow keyboard activation (Space/Enter on focused button) without double-firing pointer taps
    if (e.detail === 0 || performance.now() - lastPointerDown > 400) {
      pressFeedback(btn, hapticKind, true);
      triggerAction(action);
    }
  });
});

function togglePause() {
  if (state === 'playing') {
    state = 'paused';
    Audio.stopMusic();
    overlayTitle.textContent = 'PAUSED';
    startBtn.textContent = 'Resume';
    overlay.classList.remove('is-menu', 'is-gameover', 'is-levelclear', 'hidden');
    overlay.classList.add('is-paused');
  } else if (state === 'paused') {
    state = 'playing';
    overlay.classList.remove('is-paused');
    overlay.classList.add('hidden');
    Audio.startMusic();
  }
}

startBtn.addEventListener('click', () => {
  pressFeedback(startBtn, 'tap', true);
  if (state === 'paused') togglePause();
  else resetGame();
});
if (nextLevelBtn) {
  nextLevelBtn.addEventListener('click', () => {
    pressFeedback(nextLevelBtn, 'tap', true);
    if (selectedLevel < LEVELS.length) {
      selectedLevel = Math.min(LEVELS.length, currentLevel.id + 1);
      currentLevel = LEVELS[selectedLevel - 1];
    }
    resetGame();
  });
}
// Secret Easter egg: tap "Infinite" 10 times to unlock all 20 levels!
let infinityTapCount = 0;
let infinityTapResetTimer = null;
function registerInfinityTap() {
  infinityTapCount++;
  clearTimeout(infinityTapResetTimer);
  infinityTapResetTimer = setTimeout(() => { infinityTapCount = 0; }, 5000);
  if (infinityTapCount >= 10) {
    infinityTapCount = 0;
    clearTimeout(infinityTapResetTimer);
    unlockedLevel = LEVELS.length;
    try { localStorage.setItem('hsd_unlocked_level', String(unlockedLevel)); } catch {}
    triggerHaptic('celebrate');
    if (Audio && typeof Audio.sfxLevelClear === 'function') Audio.sfxLevelClear();
    else if (Audio && typeof Audio.sfxSuper === 'function') Audio.sfxSuper();
    renderLevelGrid();
    syncMenuUI();
    if (levelPreviewText) levelPreviewText.textContent = `🔓 ALL ${LEVELS.length} LEVELS UNLOCKED!`;
    if (menuShareStatus) {
      menuShareStatus.textContent = `🔓 Secret unlocked: all ${LEVELS.length} levels open!`;
      menuShareStatus.classList.remove('error');
      menuShareStatus.classList.add('visible');
    }
    if (menuModePill && gameMode === 'endless') {
      menuModePill.textContent = `🔓 All ${LEVELS.length} Levels Unlocked!`;
      setTimeout(() => updateHUD(), 2600);
    }
  }
}

if (modeEndlessBtn) {
  modeEndlessBtn.addEventListener('click', () => {
    pressFeedback(modeEndlessBtn, 'tap', true);
    setGameMode('endless');
    registerInfinityTap();
  });
}
if (menuModePill) {
  menuModePill.addEventListener('click', () => {
    pressFeedback(menuModePill, 'tap', true);
    registerInfinityTap();
  });
}
if (modeLevelsBtn) {
  modeLevelsBtn.addEventListener('click', () => {
    pressFeedback(modeLevelsBtn, 'tap', true);
    setGameMode('levels');
  });
}
if (shareBtn) {
  shareBtn.addEventListener('click', () => {
    pressFeedback(shareBtn, 'tap', true);
    shareScore();
  });
}

if (superBtn) {
  superBtn.addEventListener('click', () => {
    pressFeedback(superBtn, 'celebrate', false);
    activateIrishSuperpower();
  });
}

function syncMenuUI() {
  if (sfxToggle) sfxToggle.checked = !Audio.isSfxMuted();
  if (musicToggle) musicToggle.checked = !Audio.isMuted();
  if (vibeToggle) vibeToggle.checked = !vibeMuted;
  if (ctrlMobileBtn) ctrlMobileBtn.classList.toggle('active', controlMode === 'mobile');
  if (ctrlPcBtn) ctrlPcBtn.classList.toggle('active', controlMode === 'pc');
  if (gfxLiteBtn) gfxLiteBtn.classList.toggle('active', ULTRA_LITE);
  if (gfxNormalBtn) gfxNormalBtn.classList.toggle('active', !ULTRA_LITE);
  if (styleCalibratedBtn) styleCalibratedBtn.classList.toggle('active', visualStyle === 'calibrated');
  if (styleRetro95Btn) styleRetro95Btn.classList.toggle('active', visualStyle === 'retro95');
  if (styleComicBtn) styleComicBtn.classList.toggle('active', visualStyle === 'comic');
  if (styleDescText) styleDescText.textContent = VISUAL_STYLE_INFO[visualStyle] || VISUAL_STYLE_INFO.retro95;
  if (customCastToggle) customCastToggle.checked = customCastOnly;
  if (modeEndlessBtn) modeEndlessBtn.classList.toggle('active', gameMode === 'endless');
  if (modeLevelsBtn) modeLevelsBtn.classList.toggle('active', gameMode === 'levels');
  if (levelSelectWrap) levelSelectWrap.classList.toggle('hidden', gameMode !== 'levels');
  if (menuBestShare) menuBestShare.textContent = `${bestScore} m`;
  if (gameMode === 'levels') renderLevelGrid();
}

function openMenu() {
  if (!menuModal) return;
  menuInitialMode = gameMode;
  menuInitialLevel = selectedLevel;
  syncMenuUI();
  if (state === 'playing') {
    pausedForMenu = true;
    state = 'paused';
    Audio.stopMusic();
  }
  menuModal.classList.remove('hidden');
}

function closeMenu() {
  if (!menuModal) return;
  menuModal.classList.add('hidden');
  const modeChanged = gameMode !== menuInitialMode || (gameMode === 'levels' && selectedLevel !== menuInitialLevel);
  if (modeChanged && (state === 'paused' || pausedForMenu)) {
    pausedForMenu = false;
    resetGame();
    return;
  }
  if (pausedForMenu && state === 'paused') {
    pausedForMenu = false;
    state = 'playing';
    Audio.startMusic();
  }
}

if (menuBtn) {
  menuBtn.addEventListener('click', () => {
    pressFeedback(menuBtn, 'tap', true);
    if (menuModal && !menuModal.classList.contains('hidden')) closeMenu();
    else openMenu();
  });
}
if (menuXBtn) {
  menuXBtn.addEventListener('click', () => {
    pressFeedback(menuXBtn, 'tap', true);
    closeMenu();
  });
}
if (menuCloseBtn) {
  menuCloseBtn.addEventListener('click', () => {
    pressFeedback(menuCloseBtn, 'tap', true);
    closeMenu();
  });
}
if (sfxToggle) {
  sfxToggle.addEventListener('change', () => {
    Audio.setSfxMuted(!sfxToggle.checked);
    if (sfxToggle.checked) Audio.sfxButton();
  });
}
if (musicToggle) {
  musicToggle.addEventListener('change', () => {
    Audio.setMuted(!musicToggle.checked);
    pressFeedback(null, 'tap', true);
  });
}
if (vibeToggle) {
  vibeToggle.addEventListener('change', () => {
    vibeMuted = !vibeToggle.checked;
    try { localStorage.setItem('hsd_vibe_muted', vibeMuted ? '1' : '0'); } catch {}
    if (!vibeMuted) triggerHaptic('tap');
  });
}
if (ctrlMobileBtn) {
  ctrlMobileBtn.addEventListener('click', () => {
    pressFeedback(ctrlMobileBtn, 'tap', true);
    applyControlMode('mobile');
  });
}
if (ctrlPcBtn) {
  ctrlPcBtn.addEventListener('click', () => {
    pressFeedback(ctrlPcBtn, 'tap', true);
    applyControlMode('pc');
  });
}
function switchGraphicsMode(wantLite) {
  if (wantLite === ULTRA_LITE) return;
  try { localStorage.setItem('hsd_ultra_lite', wantLite ? '1' : '0'); } catch {}
  const u = new URL(location.href);
  if (wantLite) u.searchParams.set('lite', '1');
  else u.searchParams.delete('lite');
  location.href = u.toString();
}
if (gfxLiteBtn) {
  gfxLiteBtn.addEventListener('click', () => {
    pressFeedback(gfxLiteBtn, 'tap', true);
    switchGraphicsMode(true);
  });
}
if (gfxNormalBtn) {
  gfxNormalBtn.addEventListener('click', () => {
    pressFeedback(gfxNormalBtn, 'tap', true);
    switchGraphicsMode(false);
  });
}
[
  [styleRetro95Btn, 'retro95'],
  [styleCalibratedBtn, 'calibrated'],
  [styleComicBtn, 'comic']
].forEach(([btn, sid]) => {
  if (!btn) return;
  btn.addEventListener('click', () => {
    pressFeedback(btn, 'tap', true);
    applyVisualStyle(sid);
  });
});
if (customCastToggle) {
  customCastToggle.addEventListener('change', () => {
    pressFeedback(null, 'tap', true);
    applyCustomCast(customCastToggle.checked);
  });
}
if (menuShareBtn) {
  menuShareBtn.addEventListener('click', () => {
    pressFeedback(menuShareBtn, 'tap', true);
    shareScore(bestScore, menuShareStatus);
  });
}

// ---------------------------------------------------------------------------
// Retro Cross-Fading "how Henry Street must feel like..." Opening Slideshow
// ---------------------------------------------------------------------------
const OPENING_CAPTIONS = [
  'Warming up the chicken fillet roll…',
  'Waiting on the Red Line Luas…',
  'Only popped into Penneys for socks…',
  'Arnotts clock hitting 5pm…',
  'Galway Girl echoing under The Spire…',
  'Seagulls eyeing your spice bag…'
];
let openingSlideIdx = 0;
let openingFirstTimeout = null;
let openingFadeTimeout = null;
let openingSlideTimer = null;
let lastLoadPct = 0;

function updateOpeningLoadingText(pct) {
  lastLoadPct = Math.max(0, Math.min(100, Math.round(pct)));
  const cap = OPENING_CAPTIONS[openingSlideIdx % OPENING_CAPTIONS.length];
  if (openingProgressFill) openingProgressFill.style.width = `${lastLoadPct}%`;
  if (openingProgressLabel) openingProgressLabel.textContent = `${cap} ${lastLoadPct}%`;
  if (!ready && startBtn) startBtn.textContent = `Loading… ${lastLoadPct}%`;
}

function setOpeningSlide(idx) {
  if (!openingSlides.length) return;
  openingSlideIdx = ((idx % openingSlides.length) + openingSlides.length) % openingSlides.length;
  openingSlides.forEach((el, i) => el.classList.toggle('active', i === openingSlideIdx));
  const cap = OPENING_CAPTIONS[openingSlideIdx % OPENING_CAPTIONS.length];
  if (openingSub) openingSub.textContent = cap;
  if (!ready) updateOpeningLoadingText(lastLoadPct);
}

function transitionOpeningSlide(nextIdx) {
  if (!openingSlides.length) return;
  if (openingFadeTimeout) {
    clearTimeout(openingFadeTimeout);
    openingFadeTimeout = null;
  }
  openingSlides.forEach((el) => el.classList.remove('active'));
  openingFadeTimeout = setTimeout(() => {
    openingFadeTimeout = null;
    if (state === 'menu') setOpeningSlide(nextIdx);
  }, 520);
}

function startOpeningSlideshow() {
  if (openingFirstTimeout || openingSlideTimer || openingSlides.length < 2) return;
  setOpeningSlide(openingSlideIdx);
  openingFirstTimeout = setTimeout(() => {
    openingFirstTimeout = null;
    if (state === 'menu') transitionOpeningSlide(openingSlideIdx + 1);
    openingSlideTimer = setInterval(() => {
      if (state === 'menu') transitionOpeningSlide(openingSlideIdx + 1);
    }, 3200);
  }, 2000);
}

function stopOpeningSlideshow() {
  if (openingFirstTimeout) {
    clearTimeout(openingFirstTimeout);
    openingFirstTimeout = null;
  }
  if (openingFadeTimeout) {
    clearTimeout(openingFadeTimeout);
    openingFadeTimeout = null;
  }
  if (openingSlideTimer) {
    clearInterval(openingSlideTimer);
    openingSlideTimer = null;
  }
}
startOpeningSlideshow();

// ---------------------------------------------------------------------------
// Boot — Fast initial load (core humans + props), then stream remaining MPFB2 cast
// ---------------------------------------------------------------------------
startBtn.disabled = true;
startBtn.textContent = 'Loading…';
manager.onProgress = (_url, loaded, total) => {
  if (!ready) updateOpeningLoadingText((loaded / Math.max(1, total)) * 100);
};

const PROP_CAST_KEYS = [
  'street_sleeper',
  'horse_poop',
  'seagull_eating'
];

const INITIAL_HUMAN_KEYS = [
  'player_dublin',
  'dublin_shopper',
  'two_shoppers',
  'cafe_girl',
  'pedestrian_elder',
  'pedestrian_diverse',
  'three_yup_bros'
];

const LAZY_HUMAN_KEYS = [
  'busker_musician',
  'gaa_pub_fan',
  'nightout_crew',
  'santa_claus',
  'three_yup_bros_xmas'
];

async function preloadRemainingHumans() {
  for (let i = 0; i < LAZY_HUMAN_KEYS.length; i += 3) {
    const batch = LAZY_HUMAN_KEYS.slice(i, i + 3);
    await Promise.all(batch.map(async (key) => {
      const gltf = await loadGLTF(`assets/humans/${key}.glb?v=xmas3`);
      if (gltf) {
        assets.humans[key] = gltf;
        if (key.startsWith('crowd_') && (!LOW || crowd.length < 7)) {
          addCrowdMember(key);
        }
      }
    }));
  }
  const sleighGltf = await loadGLTF('assets/cast/santa_sleigh.glb?v=xmas1');
  if (sleighGltf) assets.santaSleigh = sleighGltf;
  const sweeperGltf = await loadGLTF('assets/cast/street_sweeper.glb?v=swp1');
  if (sweeperGltf) assets.streetSweeper = sweeperGltf;
  const carriageGltf = await loadGLTF('assets/cast/horse_carriage.glb?v=jarvey1');
  if (carriageGltf) assets.horseCarriage = carriageGltf;
  const cyclistsGltf = await loadGLTF('assets/cast/dublin_cyclists_3types.glb?v=cyc1');
  if (cyclistsGltf && cyclistsGltf.scene) {
    let bikeNode = null;
    cyclistsGltf.scene.traverse((o) => {
      if (!bikeNode && o.name === 'cy01_delivery_ebike') bikeNode = o;
    });
    if (!bikeNode) {
      cyclistsGltf.scene.traverse((o) => {
        if (!bikeNode && o.isMesh) bikeNode = o;
      });
    }
    if (bikeNode) assets.deliveryBikeMesh = bikeNode;
  }
}

async function boot() {
  const facadeKeys = Object.keys(FACADES);
  const skip = () => Promise.resolve(null);
  const baseResults = ULTRA_LITE
    ? await Promise.all([
      skip(), skip(), skip(), skip(), skip(),
      skip(), skip(), skip(), skip(), skip(), skip(), skip(), skip(), skip(),
      ...facadeKeys.map(skip),
      ...facadeKeys.map(skip),
      ...PROP_CAST_KEYS.map(skip),
      ...INITIAL_HUMAN_KEYS.map(skip)
    ])
    : await Promise.all([
      Promise.resolve(null), // Lightweight mode: skip 6MB HDRI, use sky + directional/hemi lights
      loadTex('assets/textures/dublin_cloudy_sky.jpg'),
      loadTex('assets/textures/paving/diff.jpg'),
      loadTex('assets/textures/paving/nor.jpg', false),
      loadTex('assets/textures/paving/rough.jpg', false),
      loadGLTF('assets/characters/Stork.glb'),
      loadGLTF('assets/models/dublin_lamp.glb'),
      loadGLTF('assets/models/spire.glb'),
      loadGLTF('assets/models/guinness_pint.glb'),
      loadGLTF('assets/models/spice_bag.glb'),
      loadGLTF('assets/models/luas_tram.glb?v=luas5003'),
      loadGLTF('assets/models/oconnell_intersection.glb'),
      loadGLTF('assets/models/market_stall.glb'),
      loadGLTF('assets/models/arnotts_xmas_sign.glb'),
      ...facadeKeys.map((k) => loadTex(FACADES[k].file)),
      ...facadeKeys.map((k) => loadGLTF(`assets/models/facade_3d_${k}.glb`)),
      ...PROP_CAST_KEYS.map((k) => loadGLTF(`assets/cast/${k}.glb?v=sleep2`)),
      ...INITIAL_HUMAN_KEYS.map((k) => loadGLTF(`assets/humans/${k}.glb?v=walk4`))
    ]);

  let idx = 0;
  const hdr = baseResults[idx++];
  const cloudySky = baseResults[idx++];
  const diff = baseResults[idx++];
  const nor = baseResults[idx++];
  const rough = baseResults[idx++];
  const stork = baseResults[idx++];
  const lamp = baseResults[idx++];
  const spire = baseResults[idx++];
  const chickenRoll = baseResults[idx++];
  const spiceBag = baseResults[idx++];
  const luasGltf = baseResults[idx++];
  const oconnellGltf = baseResults[idx++];
  const stallGltf = baseResults[idx++];
  const arnottsXmasGltf = baseResults[idx++];
  if (arnottsXmasGltf) assets.arnottsXmasSign = arnottsXmasGltf.scene;
  const facadeTexs = baseResults.slice(idx, idx + facadeKeys.length);
  idx += facadeKeys.length;
  const facade3dGltfs = baseResults.slice(idx, idx + facadeKeys.length);
  idx += facadeKeys.length;
  const propGltfs = baseResults.slice(idx, idx + PROP_CAST_KEYS.length);
  idx += PROP_CAST_KEYS.length;
  const humanGltfs = baseResults.slice(idx, idx + INITIAL_HUMAN_KEYS.length);

  if (hdr) {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = hdr;
    scene.environmentIntensity = 0.72;
  }
  if (cloudySky) {
    cloudySky.mapping = THREE.EquirectangularReflectionMapping;
    baseSkyTex = cloudySky;
    scene.background = cloudySky;
    scene.backgroundBlurriness = 0.0;
    scene.backgroundIntensity = 1.15;
    if (!hdr) {
      scene.environment = cloudySky;
      scene.environmentIntensity = 1.05;
    }
  } else if (hdr) {
    scene.background = hdr;
    scene.backgroundBlurriness = 0.45;
    scene.backgroundIntensity = 0.52;
  }

  facadeKeys.forEach((k, i) => {
    const t = facadeTexs[i];
    if (t) {
      const em = makeEmissiveMask(t.image);
      assets.facades[k] = {
        map: t,
        mapFlip: mirroredTex(t),
        em,
        emFlip: mirroredTex(em),
        aspectInv: t.image.height / t.image.width
      };
    }
    if (facade3dGltfs[i]) {
      facade3dGltfs[i].scene.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material && typeof o.material.emissiveIntensity === 'number') {
            o.material.emissiveIntensity = Math.min(o.material.emissiveIntensity, 0.55);
          }
        }
      });
      assets.facades3d[k] = facade3dGltfs[i].scene;
    }
  });

  const prep = (gltf, maxEm = 2.4) => {
    if (!gltf) return null;
    gltf.scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.material && typeof o.material.emissiveIntensity === 'number') {
          o.material.emissiveIntensity = Math.min(o.material.emissiveIntensity, maxEm);
        }
      }
    });
    return gltf.scene;
  };
  assets.lamp = prep(lamp, 1.8);
  assets.spire = prep(spire, 3.2);
  assets.guinnessPint = prep(chickenRoll, 1.5);
  assets.spiceBag = prep(spiceBag, 1.5);
  assets.oconnell = prep(oconnellGltf, 1.4);
  assets.marketStall = prep(stallGltf, 1.0);
  assets.stork = stork;

  if (luasGltf) {
    const rawLuas = prep(luasGltf);
    const luasBox = new THREE.Box3().setFromObject(rawLuas);
    const luasPivot = new THREE.Group();
    if (isFinite(luasBox.min.y)) rawLuas.position.y -= luasBox.min.y;
    luasPivot.add(rawLuas);
    luasMesh = luasPivot;
    luasMesh.userData._styleRole = 'actor';
    luasMesh.visible = false;
    scene.add(luasMesh);
  }

  PROP_CAST_KEYS.forEach((k, i) => {
    assets.cast[k] = prep(propGltfs[i]);
  });
  INITIAL_HUMAN_KEYS.forEach((k, i) => {
    if (humanGltfs[i]) assets.humans[k] = humanGltfs[i];
  });

  buildRoad(diff, nor, rough);
  buildStreetWorld();
  if (!ULTRA_LITE) spawnCrowd();

  // Player faces DOWN Henry Street (away from camera) with skeletal Run/Jump/Duck/Punch/Idle!
  playerRig = cloneHuman('player_dublin', 'Idle', 1.0, 1.0);
  playerRig.root.userData._proportionRoot = true;
  playerRig.root.rotation.y = Math.PI;
  playerGroup.add(playerRig.root);

  applyControlMode(controlMode);
  setGameMode(gameMode);
  applyVisualStyle(visualStyle);
  applyCustomCast(customCastOnly);
  ready = true;
  updateOpeningLoadingText(100);
  document.body.classList.remove('is-loading');
  if (openingProgressWrap) openingProgressWrap.classList.add('hidden');
  startBtn.disabled = false;
  startBtn.textContent = 'Play';
  updateHUD();
  if (!ULTRA_LITE) preloadRemainingHumans();
  if (params.has('autostart')) resetGame();
}
boot();

let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  renderer.render(scene, camera);
  drawFXOverlay();
}
requestAnimationFrame(animate);
