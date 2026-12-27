// Battlefield-Style First-Person Weapons, Dedicated Viewmodel Scene, Ballistics & Impact FX
import * as THREE from 'three';

export const BF_WEAPONS = {
  m416: {
    id: 'm416',
    name: 'M416',
    fullName: 'M416 CARBINE',
    modeLabel: 'AUTO',
    auto: true,
    noAmmo: false,
    canAim: true,
    dmgBody: 34,
    dmgHead: 100,
    magSize: 30,
    reserveMax: 120,
    rpm: 750,
    reloadTime: 2.05,
    hipSpread: 0.011,
    moveSpread: 0.036,
    adsSpread: 0.0022,
    recoilPitch: 0.0085,
    recoilYaw: 0.0045,
    recoilKick: 0.038,
    adsFov: 48,
    hasScope: false,
    hipPos: [0.22, -0.20, -0.38],
    adsPos: [0.0, -0.098, -0.26],
    muzzleZ: -0.66,
    muzzleY: 0.018,
    range: 280,
  },
  mk14: {
    id: 'mk14',
    name: 'MK14',
    fullName: 'MK14 EBR DMR',
    modeLabel: 'SEMI',
    auto: false,
    noAmmo: false,
    canAim: true,
    dmgBody: 85,
    dmgHead: 220,
    magSize: 10,
    reserveMax: 40,
    rpm: 230,
    reloadTime: 2.45,
    hipSpread: 0.022,
    moveSpread: 0.052,
    adsSpread: 0.0005,
    recoilPitch: 0.024,
    recoilYaw: 0.006,
    recoilKick: 0.068,
    adsFov: 24,
    hasScope: true,
    hipPos: [0.23, -0.21, -0.40],
    adsPos: [0.0, -0.105, -0.24],
    muzzleZ: -0.78,
    muzzleY: 0.016,
    range: 420,
  },
  m9: {
    id: 'm9',
    name: 'M9',
    fullName: 'M9 TACTICAL',
    modeLabel: 'SEMI',
    auto: false,
    noAmmo: false,
    canAim: true,
    dmgBody: 40,
    dmgHead: 110,
    magSize: 15,
    reserveMax: 60,
    rpm: 380,
    reloadTime: 1.45,
    hipSpread: 0.014,
    moveSpread: 0.028,
    adsSpread: 0.004,
    recoilPitch: 0.013,
    recoilYaw: 0.005,
    recoilKick: 0.044,
    adsFov: 56,
    hasScope: false,
    hipPos: [0.18, -0.18, -0.34],
    adsPos: [0.0, -0.072, -0.25],
    muzzleZ: -0.30,
    muzzleY: 0.022,
    range: 160,
  },
  knife: {
    id: 'knife',
    name: 'KNIFE',
    fullName: 'KARAMBIT',
    modeLabel: 'MELEE',
    auto: false,
    noAmmo: true,
    canAim: false,
    dmgBody: 75,
    dmgHead: 140,
    magSize: 0,
    reserveMax: 0,
    rpm: 150,
    reloadTime: 0,
    hipSpread: 0,
    moveSpread: 0,
    adsSpread: 0,
    recoilPitch: 0.008,
    recoilYaw: 0,
    recoilKick: 0.02,
    adsFov: 68,
    hasScope: false,
    hipPos: [0.22, -0.20, -0.34],
    adsPos: [0.22, -0.20, -0.34],
    muzzleZ: -0.24,
    muzzleY: 0,
    range: 3.6,
  },
};

export const WEAPON_ORDER = ['m416', 'm9', 'mk14', 'knife'];

export const WEAPON_DIR_MAP = {
  up: 'm416',
  left: 'm9',
  right: 'mk14',
  down: 'knife',
};

function makeBrushedMetalBump() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 114 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  ctx.strokeStyle = 'rgba(235,240,248,0.22)';
  for (let i = 0; i < 64; i++) {
    ctx.beginPath();
    const x = Math.random() * 256, y = Math.random() * 256;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 44, y + (Math.random() - 0.5) * 4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

const _METAL_BUMP = makeBrushedMetalBump();

function pbrMat(color, roughness = 0.38, metalness = 0.72, bumpScale = 0.004) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    bumpMap: _METAL_BUMP,
    bumpScale,
    envMapIntensity: metalness > 0.3 ? 1.55 : 0.72,
  });
}

function makeMuzzleFlashTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.translate(64, 64);
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i / 6) * Math.PI * 2 + 0.12);
    const g = ctx.createLinearGradient(0, 0, 56, 0);
    g.addColorStop(0.0, 'rgba(255,255,240,1.0)');
    g.addColorStop(0.35, 'rgba(255,200,90,0.92)');
    g.addColorStop(0.75, 'rgba(255,115,24,0.45)');
    g.addColorStop(1.0, 'rgba(255,80,10,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(54 + (i % 2) * 10, 0);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const core = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(0.5, 'rgba(255,225,130,0.85)');
  core.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
  return new THREE.CanvasTexture(c);
}

function makeHoloReticleTex() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(255, 56, 56, 0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(64, 64, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ff3838';
  ctx.beginPath(); ctx.arc(64, 64, 4, 0, Math.PI * 2); ctx.fill();
  // outer ticks
  ctx.beginPath();
  ctx.moveTo(64, 28); ctx.lineTo(64, 40);
  ctx.moveTo(64, 88); ctx.lineTo(64, 100);
  ctx.moveTo(28, 64); ctx.lineTo(40, 64);
  ctx.moveTo(88, 64); ctx.lineTo(100, 64);
  ctx.stroke();
  return new THREE.CanvasTexture(c);
}

function makeBulletHoleTex() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  g.addColorStop(0.0, 'rgba(12,12,14,0.95)');
  g.addColorStop(0.32, 'rgba(28,28,30,0.82)');
  g.addColorStop(0.68, 'rgba(85,84,80,0.35)');
  g.addColorStop(1.0, 'rgba(90,90,88,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(32, 32, 28, 0, Math.PI * 2); ctx.fill();
  return new THREE.CanvasTexture(c);
}

function buildGlovedArm(side, gripX, gripY, gripZ) {
  const g = new THREE.Group();
  const glove = pbrMat(0x212420, 0.86, 0.08, 0.002);
  const knuckle = pbrMat(0x161816, 0.65, 0.14, 0.002);
  const sleeve = pbrMat(0x3a4236, 0.94, 0.04, 0.0025);
  const wristBand = pbrMat(0x1e2024, 0.72, 0.15, 0.001);

  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.056, 0.088), glove);
  const knk = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.016, 0.028), knuckle);
  knk.position.set(0, 0.026, -0.015);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.058, 0.025), wristBand);
  strap.position.set(0, 0, 0.05);
  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.28, 10), sleeve);
  forearm.rotation.x = Math.PI * 0.5 - 0.18;
  forearm.rotation.z = side * 0.22;
  forearm.position.set(side * 0.032, -0.035, 0.185);
  g.add(hand, knk, strap, forearm);
  g.position.set(gripX, gripY, gripZ);
  return g;
}

function buildM416() {
  const root = new THREE.Group();
  const steel = pbrMat(0x20242a, 0.36, 0.78);
  const upperMat = pbrMat(0x323840, 0.32, 0.84);
  const fde = pbrMat(0x7d6c52, 0.76, 0.10, 0.002);
  const polymer = pbrMat(0x1b1d21, 0.78, 0.12, 0.0015);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.062, 0.24), steel);
  lower.position.set(0, -0.006, -0.06);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.046, 0.27), upperMat);
  upper.position.set(0, 0.028, -0.075);
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.44), steel);
  topRail.position.set(0, 0.055, -0.18);
  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.056, 0.24), upperMat);
  handguard.position.set(0, 0.016, -0.32);
  // FDE rail cover panels
  const panelL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.026, 0.18), fde);
  panelL.position.set(-0.028, 0.014, -0.32);
  const panelR = panelL.clone(); panelR.position.x = 0.028;
  // Barrel + compensator
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.22, 12), steel);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, 0.018, -0.52);
  const comp = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.075, 10), steel);
  comp.rotation.x = Math.PI * 0.5;
  comp.position.set(0, 0.018, -0.64);
  // Curved STANAG magazine
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.135, 0.062), fde);
  mag.rotation.x = 0.18;
  mag.position.set(0, -0.088, -0.14);
  mag.name = 'mag';
  // Angled foregrip & pistol grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.095, 0.044), polymer);
  grip.rotation.x = 0.28;
  grip.position.set(0, -0.068, 0.02);
  const afg = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.055, 0.042), fde);
  afg.rotation.x = -0.22;
  afg.position.set(0, -0.032, -0.31);
  // Buttstock
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.086, 0.16), polymer);
  stock.position.set(0, 0.008, 0.16);
  // PEQ-15 tactical laser module
  const peq = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 0.075), fde);
  peq.position.set(0.034, 0.032, -0.39);
  // EOTech Holographic Sight housing + glowing reticle glass
  const eoBase = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.016, 0.092), polymer);
  eoBase.position.set(0, 0.066, -0.09);
  const eoL = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.044, 0.074), steel);
  eoL.position.set(-0.020, 0.094, -0.09);
  const eoR = eoL.clone(); eoR.position.x = 0.020;
  const eoTop = new THREE.Mesh(new THREE.BoxGeometry(0.047, 0.007, 0.074), steel);
  eoTop.position.set(0, 0.114, -0.09);
  const holoGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.032, 0.034),
    new THREE.MeshBasicMaterial({ map: makeHoloReticleTex(), transparent: true, opacity: 0.96, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  holoGlass.position.set(0, 0.094, -0.092);

  // Arms
  const handR = buildGlovedArm(1, 0.012, -0.065, 0.025);
  const handL = buildGlovedArm(-1, -0.028, -0.032, -0.28);

  root.add(lower, upper, topRail, handguard, panelL, panelR, barrel, comp, mag, grip, afg, stock, peq, eoBase, eoL, eoR, eoTop, holoGlass, handR, handL);
  return root;
}

function buildMK14() {
  const root = new THREE.Group();
  const steel = pbrMat(0x22262b, 0.34, 0.84);
  const chassis = pbrMat(0x4b5046, 0.72, 0.22, 0.0025);
  const polymer = pbrMat(0x1a1c20, 0.82, 0.10, 0.002);
  const brassLens = new THREE.MeshStandardMaterial({ color: 0x0b1c28, roughness: 0.08, metalness: 0.9, envMapIntensity: 1.8 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.068, 0.42), chassis);
  body.position.set(0, 0.002, -0.15);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.42, 12), steel);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, 0.022, -0.54);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.065, 10), steel);
  muzzle.rotation.x = Math.PI * 0.5;
  muzzle.position.set(0, 0.022, -0.76);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.11, 0.072), steel);
  mag.position.set(0, -0.075, -0.16);
  mag.name = 'mag';
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.082, 0.22), polymer);
  stock.position.set(0, 0.002, 0.16);
  const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.024, 0.12), polymer);
  cheek.position.set(0, 0.046, 0.12);
  // 4x Precision Scope
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.26), steel);
  rail.position.set(0, 0.042, -0.12);
  const ring1 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.042, 0.018), steel);
  ring1.position.set(0, 0.064, -0.06);
  const ring2 = ring1.clone(); ring2.position.z = -0.18;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.28, 16), steel);
  tube.rotation.x = Math.PI * 0.5;
  tube.position.set(0, 0.088, -0.12);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.020, 0.065, 16), steel);
  bell.rotation.x = Math.PI * 0.5;
  bell.position.set(0, 0.088, -0.28);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.024, 16), brassLens);
  lens.position.set(0, 0.088, -0.314);
  const lensBack = lens.clone(); lensBack.scale.setScalar(0.76); lensBack.position.z = 0.022;
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 10), steel);
  knob.position.set(0, 0.112, -0.12);

  const handR = buildGlovedArm(1, 0.014, -0.060, 0.02);
  const handL = buildGlovedArm(-1, -0.026, -0.032, -0.30);

  root.add(body, barrel, muzzle, mag, stock, cheek, rail, ring1, ring2, tube, bell, lens, lensBack, knob, handR, handL);
  return root;
}

function buildM9() {
  const root = new THREE.Group();
  const slideMat = pbrMat(0x282d34, 0.30, 0.88);
  const frameMat = pbrMat(0x1b1e23, 0.62, 0.32);
  const tritMat = new THREE.MeshBasicMaterial({ color: 0x39ff6a });

  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.036, 0.215), slideMat);
  slide.position.set(0, 0.032, -0.12);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 10), slideMat);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, 0.030, -0.16);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.19), frameMat);
  frame.position.set(0, 0.006, -0.11);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.105, 0.052), frameMat);
  grip.rotation.x = 0.22;
  grip.position.set(0, -0.052, -0.03);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.048), slideMat);
  mag.position.set(0, -0.102, -0.018);
  mag.name = 'mag';
  // Luminous green tritium iron sights
  const dotF = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 6, 6), tritMat);
  dotF.position.set(0, 0.055, -0.215);
  const dotBL = dotF.clone(); dotBL.position.set(-0.009, 0.055, -0.025);
  const dotBR = dotF.clone(); dotBR.position.set(0.009, 0.055, -0.025);

  const handR = buildGlovedArm(1, 0.008, -0.055, -0.01);
  const handL = buildGlovedArm(-1, -0.020, -0.062, -0.04);

  root.add(slide, barrel, frame, grip, mag, dotF, dotBL, dotBR, handR, handL);
  return root;
}

function buildKnife() {
  const root = new THREE.Group();
  const bladeMat = pbrMat(0xbcc6d0, 0.16, 0.96, 0.002);
  const handleMat = pbrMat(0x1f2428, 0.72, 0.25, 0.002);
  const ringMat = pbrMat(0x3a424a, 0.34, 0.85, 0.002);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.036, 0.115), handleMat);
  handle.rotation.x = 0.28;
  handle.position.set(0, -0.012, 0.01);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 14), ringMat);
  ring.rotation.y = Math.PI * 0.5;
  ring.position.set(0, -0.042, 0.075);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.028, 0.105), bladeMat);
  blade1.rotation.x = -0.32;
  blade1.position.set(0, 0.024, -0.075);
  const blade2 = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.095, 4), bladeMat);
  blade2.rotation.x = -Math.PI * 0.5 - 0.65;
  blade2.scale.set(0.32, 1, 1);
  blade2.position.set(0, 0.058, -0.145);

  const handR = buildGlovedArm(1, 0.010, -0.030, 0.035);
  root.add(handle, ring, blade1, blade2, handR);
  root.rotation.set(0.1, -0.25, -0.18);
  return root;
}

export class BattlefieldWeaponSystem {
  constructor(worldScene, worldCamera, audio) {
    this.worldScene = worldScene;
    this.worldCamera = worldCamera;
    this.audio = audio;

    // Dedicated Viewmodel Scene & Camera (renders on cleared depth buffer -> ZERO wall clipping!)
    this.vmScene = new THREE.Scene();
    this.vmCamera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.03, 12);
    this.vmHemi = new THREE.HemisphereLight(0xb9cce0, 0x3b352f, 0.95);
    this.vmSun = new THREE.DirectionalLight(0xfff1dc, 2.2);
    this.vmSun.position.set(4, 6, 3);
    this.vmFlashLight = new THREE.PointLight(0xffb855, 0, 3.2, 2);
    this.vmFlashLight.position.set(0.18, -0.08, -0.8);
    this.vmScene.add(this.vmHemi, this.vmSun, this.vmFlashLight);

    // Build all 3 weapon viewmodels
    this.weaponPivot = new THREE.Group();
    this.vmScene.add(this.weaponPivot);
    this.models = {
      m416: buildM416(),
      mk14: buildMK14(),
      m9: buildM9(),
      knife: buildKnife(),
    };
    this.slashTimer = 0;
    for (const id of WEAPON_ORDER) {
      this.models[id].visible = false;
      this.weaponPivot.add(this.models[id]);
    }

    // Muzzle flash star cards (HDR > 1.0 -> blooms in PostFX!)
    const mfTex = makeMuzzleFlashTexture();
    const mfMat = new THREE.MeshBasicMaterial({
      map: mfTex,
      color: new THREE.Color(2.8, 2.1, 1.3),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.muzzleFlash = new THREE.Group();
    const mf1 = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), mfMat);
    const mf2 = mf1.clone(); mf2.rotation.z = Math.PI * 0.25;
    this.muzzleFlash.add(mf1, mf2);
    this.muzzleFlash.visible = false;
    this.weaponPivot.add(this.muzzleFlash);

    // State
    this.currentId = 'm416';
    this.ammo = {};
    for (const id of WEAPON_ORDER) {
      this.ammo[id] = { mag: BF_WEAPONS[id].magSize, reserve: BF_WEAPONS[id].reserveMax };
    }
    this.fireCooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.adsAmount = 0;
    this.aiming = false;
    this.firing = false;
    this.flashTimer = 0;
    this.kickZ = 0;
    this.kickPitch = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.bobPhase = 0;
    this.sprintBlend = 0;
    this.combatRaiseTimer = 0;
    this.hitmarkerTimer = 0;

    // Pooled World FX: tracers, impact sparks, concrete dust puffs, bullet hole decals & brass shells
    this.tracers = [];
    this.sparks = [];
    this.dustPuffs = [];
    this.decals = [];
    this.shells = [];
    this.raycaster = new THREE.Raycaster();
    this._sparkGeo = new THREE.BoxGeometry(0.032, 0.032, 0.14);
    this._sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd268 });
    this._dustGeo = new THREE.SphereGeometry(0.14, 6, 5);
    this._dustMat = new THREE.MeshBasicMaterial({ color: 0xc2beb5, transparent: true, opacity: 0.62, depthWrite: false });
    this._decalGeo = new THREE.PlaneGeometry(0.11, 0.11);
    this._decalMat = new THREE.MeshBasicMaterial({
      map: makeBulletHoleTex(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    this._shellGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.022, 6);
    this._shellGeo.rotateZ(Math.PI * 0.5);
    this._shellMat = new THREE.MeshStandardMaterial({ color: 0xd4a644, roughness: 0.25, metalness: 0.92 });
    this._tmpV = new THREE.Vector3();
    this._tmpDir = new THREE.Vector3();
    this._tmpUp = new THREE.Vector3(0, 1, 0);

    // Dynamic world muzzle flash light
    this.worldFlashLight = new THREE.PointLight(0xffb44c, 0, 18, 2);
    this.worldScene.add(this.worldFlashLight);

    this.equip('m416', true);
  }

  setEnvironment(envMap) {
    this.vmScene.environment = envMap;
  }

  syncLighting(timePreset, weatherPreset) {
    const sunMul = weatherPreset ? weatherPreset.sunMul : 1.0;
    this.vmSun.color.setHex(timePreset.sunColor);
    this.vmSun.intensity = Math.min(2.6, timePreset.sunIntensity * sunMul * 0.72 + 0.35);
    this.vmSun.position.set(timePreset.sunPos[0], timePreset.sunPos[1], timePreset.sunPos[2]).normalize().multiplyScalar(8);
    this.vmHemi.color.setHex(timePreset.hemiSky);
    this.vmHemi.groundColor.setHex(timePreset.hemiGround);
    this.vmHemi.intensity = timePreset.id === 'night' ? 0.65 : Math.max(0.72, timePreset.hemiIntensity * 0.9);
  }

  resize(w, h) {
    const aspect = w / Math.max(1, h);
    this.vmCamera.aspect = aspect;
    this.vmCamera.fov = aspect < 0.85 ? 88 : (aspect < 1.1 ? 74 : 62);
    this.vmCamera.updateProjectionMatrix();
  }

  getDef() {
    return BF_WEAPONS[this.currentId];
  }

  getAmmo() {
    return this.ammo[this.currentId];
  }

  get reloadProgress() {
    if (!this.reloading) return 0;
    const def = this.getDef();
    if (!def.reloadTime) return 1;
    return Math.max(0, Math.min(1, 1 - this.reloadTimer / def.reloadTime));
  }

  get needsReload() {
    const def = this.getDef();
    const am = this.getAmmo();
    return !def.noAmmo && am.mag < def.magSize && am.reserve > 0;
  }

  setAim(on) {
    if (!this.getDef().canAim) { this.aiming = false; return; }
    this.aiming = !!on;
  }

  toggleAim() {
    if (!this.getDef().canAim) { this.aiming = false; return false; }
    this.aiming = !this.aiming;
    return this.aiming;
  }

  isScoped() {
    return this.getDef().hasScope && this.adsAmount > 0.72;
  }

  equip(id, silent = false) {
    if (!BF_WEAPONS[id]) return false;
    if (this.currentId === id && !silent) return false;
    this.currentId = id;
    this.reloading = false;
    this.reloadTimer = 0;
    this.aiming = false;
    this.fireCooldown = silent ? 0 : 0.22;
    for (const wid of WEAPON_ORDER) {
      this.models[wid].visible = wid === id;
    }
    const def = this.getDef();
    this.muzzleFlash.position.set(0, def.muzzleY, def.muzzleZ);
    if (!silent && this.audio) this.audio.playEquip();
    return true;
  }

  startReload() {
    const def = this.getDef();
    if (def.noAmmo) return false;
    const am = this.getAmmo();
    if (this.reloading || am.mag >= def.magSize || am.reserve <= 0) return false;
    this.reloading = true;
    this.reloadTimer = def.reloadTime;
    this.aiming = false;
    if (this.audio) this.audio.playReloadStart();
    return true;
  }

  addTurnSway(dx, dy) {
    this.swayX = THREE.MathUtils.clamp(this.swayX - dx * 0.00045, -0.045, 0.045);
    this.swayY = THREE.MathUtils.clamp(this.swayY + dy * 0.00038, -0.032, 0.032);
  }

  tryFire(rayTargets, playerSpeed, playerPos, onRecoil, onImpactCallbacks, soldiers = null, onSoldierHit = null) {
    if (this.reloading || this.fireCooldown > 0) return false;
    const def = this.getDef();
    const am = this.getAmmo();

    // Melee Knife Slash
    if (def.noAmmo) {
      this.combatRaiseTimer = 0.55;
      this.sprintBlend = 0;
      this.fireCooldown = 60.0 / def.rpm;
      this.slashTimer = 0.24;
      this.kickZ = 0.08;
      if (this.audio) this.audio.playKnifeSlash();
      this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.worldCamera);
      if (soldiers) {
        const sHit = soldiers.raycastSoldiers(this.raycaster.ray.origin, this.raycaster.ray.direction, def.range);
        if (sHit) {
          const dmg = sHit.part === 'head' ? def.dmgHead : def.dmgBody;
          this._spawnBlood(sHit.point, sHit.part === 'head');
          if (onSoldierHit) onSoldierHit(sHit.soldier, sHit.part, dmg, sHit.point, def);
        }
      }
      return true;
    }

    if (am.mag <= 0) {
      this.fireCooldown = 0.24;
      if (am.reserve > 0) this.startReload();
      else if (this.audio) this.audio.playDryFire();
      return false;
    }

    am.mag -= 1;
    this.combatRaiseTimer = 0.55;
    this.sprintBlend = 0;
    this.fireCooldown = 60.0 / def.rpm;
    this.flashTimer = 0.048;
    this.kickZ = def.recoilKick;
    this.kickPitch = def.recoilPitch * (this.aiming ? 0.68 : 1.0);
    this.muzzleFlash.visible = true;
    this.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
    const s = 0.85 + Math.random() * 0.45;
    this.muzzleFlash.scale.setScalar(s);
    this.vmFlashLight.intensity = 5.5;
    this.worldFlashLight.position.copy(this.worldCamera.position);
    this.worldFlashLight.intensity = 4.2;

    if (this.audio) this.audio.playGunshot(def.id);
    if (onRecoil) {
      const rYaw = (Math.random() - 0.5) * 2 * def.recoilYaw * (this.aiming ? 0.55 : 1.0);
      const rPitch = def.recoilPitch * (this.aiming ? 0.62 : 1.0);
      onRecoil(rYaw, rPitch);
    }

    this._spawnShell();

    // Real 3D ballistics raycast with spread
    const baseSp = THREE.MathUtils.lerp(
      def.hipSpread + Math.min(1, playerSpeed / 7.5) * (def.moveSpread - def.hipSpread),
      def.adsSpread,
      this.adsAmount
    );
    const sx = (Math.random() - 0.5) * 2 * baseSp;
    const sy = (Math.random() - 0.5) * 2 * baseSp;
    this.raycaster.setFromCamera(new THREE.Vector2(sx, sy), this.worldCamera);
    this.raycaster.far = def.range;

    const hits = rayTargets && rayTargets.length ? this.raycaster.intersectObjects(rayTargets, true) : [];
    const worldDist = hits.length > 0 ? hits[0].distance : def.range;
    const sHit = soldiers ? soldiers.raycastSoldiers(this.raycaster.ray.origin, this.raycaster.ray.direction, worldDist) : null;

    let endPt = this.worldCamera.position.clone().addScaledVector(this.raycaster.ray.direction, Math.min(120, def.range));
    if (sHit) {
      endPt.copy(sHit.point);
      const isHead = sHit.part === 'head';
      const dmg = isHead ? def.dmgHead : def.dmgBody;
      this._spawnBlood(sHit.point, isHead);
      if (onSoldierHit) onSoldierHit(sHit.soldier, sHit.part, dmg, sHit.point, def);
    } else if (hits.length > 0) {
      const h = hits[0];
      endPt.copy(h.point);
      const nm = ((h.object && h.object.name) || '').toLowerCase();
      const isMetal = nm.includes('lamp') || nm.includes('bollard') || nm.includes('bridge') || nm.includes('sign') || nm.includes('steel');
      if (h.face) {
        const normal = h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize();
        this._spawnImpact(h.point, normal, isMetal);
      }
      if (this.audio) this.audio.playImpact(isMetal);
      if (onImpactCallbacks) onImpactCallbacks(h.point, playerPos);
    }

    const startPt = this.worldCamera.position.clone();
    this._tmpDir.set(this.aiming ? 0 : 0.14, this.aiming ? -0.05 : -0.11, -0.45).applyQuaternion(this.worldCamera.quaternion);
    startPt.add(this._tmpDir);
    this._spawnTracer(startPt, endPt, sHit && sHit.part === 'head' ? 0xfbbf24 : 0xffdf8c);

    if (onImpactCallbacks) onImpactCallbacks(endPt, playerPos);
    return true;
  }

  spawnEnemyTracer(start, end) {
    this._spawnTracer(start, end, 0xff8a3d);
  }

  _spawnBlood(point, isHead) {
    const col = isHead ? 0xfbbf24 : 0xdc2626;
    for (let i = 0; i < (isHead ? 7 : 5); i++) {
      const m = new THREE.Mesh(this._dustGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false }));
      m.position.copy(point);
      m.scale.setScalar(0.35 + Math.random() * 0.45);
      this.worldScene.add(m);
      this.dustPuffs.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 3.8,
        vy: 0.8 + Math.random() * 2.8,
        vz: (Math.random() - 0.5) * 3.8,
        age: 0,
        life: 0.28 + Math.random() * 0.16,
      });
    }
  }

  _spawnTracer(start, end, color = 0xffdf8c) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending });
    const line = new THREE.Line(geo, mat);
    this.worldScene.add(line);
    this.tracers.push({ line, geo, mat, age: 0, life: 0.08 });
  }

  _spawnShell() {
    const m = new THREE.Mesh(this._shellGeo, this._shellMat);
    m.position.set(this.weaponPivot.position.x + 0.04, this.weaponPivot.position.y + 0.03, this.weaponPivot.position.z - 0.10);
    this.vmScene.add(m);
    this.shells.push({
      mesh: m,
      vx: 0.9 + Math.random() * 0.6,
      vy: 1.1 + Math.random() * 0.5,
      vz: 0.35 + Math.random() * 0.3,
      rvx: 16 + Math.random() * 14,
      rvy: 12 + Math.random() * 12,
      age: 0,
      life: 0.55,
    });
  }

  _spawnImpact(point, normal, isMetal) {
    // Concrete/stone dust puff
    for (let i = 0; i < (isMetal ? 1 : 3); i++) {
      const dm = new THREE.Mesh(this._dustGeo, this._dustMat.clone());
      dm.position.copy(point).addScaledVector(normal, 0.08);
      const scale = 0.55 + Math.random() * 0.7;
      dm.scale.setScalar(scale);
      this.worldScene.add(dm);
      this.dustPuffs.push({
        mesh: dm,
        vx: normal.x * (0.8 + Math.random() * 1.4) + (Math.random() - 0.5) * 1.1,
        vy: normal.y * (0.9 + Math.random() * 1.4) + 0.3,
        vz: normal.z * (0.8 + Math.random() * 1.4) + (Math.random() - 0.5) * 1.1,
        age: 0,
        life: 0.42 + Math.random() * 0.25,
      });
    }
    // Golden impact sparks
    const sparkCount = isMetal ? 7 : 3;
    for (let i = 0; i < sparkCount; i++) {
      const sm = new THREE.Mesh(this._sparkGeo, this._sparkMat);
      sm.position.copy(point).addScaledVector(normal, 0.05);
      this.worldScene.add(sm);
      this.sparks.push({
        mesh: sm,
        vx: normal.x * (2.5 + Math.random() * 3.5) + (Math.random() - 0.5) * 4.5,
        vy: normal.y * (2.0 + Math.random() * 3.0) + 1.2,
        vz: normal.z * (2.5 + Math.random() * 3.5) + (Math.random() - 0.5) * 4.5,
        age: 0,
        life: 0.16 + Math.random() * 0.16,
      });
    }
    // Persistent bullet-hole decal (max 60 pooled)
    if (this.decals.length >= 60) {
      const old = this.decals.shift();
      this.worldScene.remove(old);
    }
    const decal = new THREE.Mesh(this._decalGeo, this._decalMat);
    decal.position.copy(point).addScaledVector(normal, 0.025);
    decal.lookAt(this._tmpV.copy(point).add(normal));
    decal.rotation.z = Math.random() * Math.PI * 2;
    this.worldScene.add(decal);
    this.decals.push(decal);
  }

  update(dt, playerSpeed, isSprinting, grounded, baseFov = 68, rayTargets, playerPos, onRecoil, onImpactCallbacks, soldiers = null, onSoldierHit = null) {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - dt);
    this.slashTimer = Math.max(0, this.slashTimer - dt);
    this.combatRaiseTimer = Math.max(0, this.combatRaiseTimer - dt);

    // Reload timer
    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const def = this.getDef();
        const am = this.getAmmo();
        const take = Math.min(def.magSize - am.mag, am.reserve);
        am.mag += take;
        am.reserve -= take;
        this.reloading = false;
        if (this.audio) this.audio.playReloadFinish();
      }
    }

    // Continuous fire for full-auto M416
    if (this.firing && this.getDef().auto) {
      this.tryFire(rayTargets, playerSpeed, playerPos, onRecoil, onImpactCallbacks, soldiers, onSoldierHit);
    }

    // Smooth ADS + FOV zoom (allow aiming & shooting cleanly while running!)
    const wantAds = this.aiming && !this.reloading;
    const inCombatStance = this.firing || this.combatRaiseTimer > 0 || this.aiming;
    const wantSprintPose = isSprinting && !inCombatStance && !this.reloading;
    this.adsAmount += ((wantAds ? 1 : 0) - this.adsAmount) * Math.min(1, dt * 14);
    const def = this.getDef();
    const sprintFovBoost = wantSprintPose ? 4.5 : 0;
    const targetFov = THREE.MathUtils.lerp(baseFov + sprintFovBoost, def.adsFov, this.adsAmount);
    if (Math.abs(this.worldCamera.fov - targetFov) > 0.04) {
      this.worldCamera.fov += (targetFov - this.worldCamera.fov) * Math.min(1, dt * 14);
      this.worldCamera.updateProjectionMatrix();
    }
    this.models[this.currentId].visible = !(def.hasScope && this.adsAmount > 0.72);

    // Muzzle flash decay
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) this.muzzleFlash.visible = false;
    }
    this.vmFlashLight.intensity = Math.max(0, this.vmFlashLight.intensity - dt * 65);
    this.worldFlashLight.intensity = Math.max(0, this.worldFlashLight.intensity - dt * 52);

    // Stride bob + inertia sway + sprint cant
    const moveNorm = Math.min(1, playerSpeed / 5.2);
    if (grounded && moveNorm > 0.08) {
      this.bobPhase += dt * (isSprinting ? 12.2 : 8.4) * moveNorm;
    }
    const bobAmp = (1 - this.adsAmount * 0.85) * moveNorm;
    const bobX = Math.cos(this.bobPhase * 0.5) * 0.011 * bobAmp;
    const bobY = Math.abs(Math.sin(this.bobPhase)) * 0.013 * bobAmp;

    this.swayX += (0 - this.swayX) * Math.min(1, dt * 10);
    this.swayY += (0 - this.swayY) * Math.min(1, dt * 10);
    this.kickZ += (0 - this.kickZ) * Math.min(1, dt * 16);
    this.kickPitch += (0 - this.kickPitch) * Math.min(1, dt * 14);
    const sprintRate = wantSprintPose ? 8 : 24;
    this.sprintBlend += ((wantSprintPose ? 1 : 0) - this.sprintBlend) * Math.min(1, dt * sprintRate);

    // Reload dip & cant
    let relDip = 0, relRoll = 0, relPitch = 0;
    if (this.reloading) {
      const f = 1 - Math.max(0, this.reloadTimer / def.reloadTime);
      const curve = Math.sin(f * Math.PI);
      relDip = -0.14 * curve;
      relRoll = 0.42 * curve;
      relPitch = -0.35 * curve;
    }

    const slashAmt = this.slashTimer > 0 ? Math.sin((this.slashTimer / 0.24) * Math.PI) : 0;
    const isPortrait = this.vmCamera.aspect < 0.85;
    const hipOffX = isPortrait ? -0.10 : 0.0;
    const hipOffZ = isPortrait ? -0.06 : 0.0;
    const px = THREE.MathUtils.lerp(def.hipPos[0] + hipOffX, def.adsPos[0], this.adsAmount) + bobX + this.swayX * (1 - this.adsAmount * 0.65) - this.sprintBlend * 0.06 - slashAmt * 0.16;
    const py = THREE.MathUtils.lerp(def.hipPos[1], def.adsPos[1], this.adsAmount) - bobY + this.swayY * (1 - this.adsAmount * 0.65) - this.sprintBlend * 0.03 + relDip + slashAmt * 0.04;
    const pz = THREE.MathUtils.lerp(def.hipPos[2] + hipOffZ, def.adsPos[2], this.adsAmount) + this.kickZ - slashAmt * 0.08;

    this.weaponPivot.position.set(px, py, pz);
    this.weaponPivot.rotation.set(
      this.kickPitch * 1.8 + relPitch - this.sprintBlend * 0.10 - slashAmt * 0.45,
      this.sprintBlend * 0.36 + this.swayX * 0.6 + slashAmt * 0.72,
      this.sprintBlend * 0.20 + relRoll - this.swayX * 0.4 + slashAmt * 0.52
    );

    // Update FX pools
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.age += dt;
      if (t.age >= t.life) {
        this.worldScene.remove(t.line); t.geo.dispose(); t.mat.dispose();
        this.tracers.splice(i, 1);
      } else {
        t.mat.opacity = 0.85 * (1 - t.age / t.life);
      }
    }
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const p = this.dustPuffs[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.worldScene.remove(p.mesh); p.mesh.material.dispose();
        this.dustPuffs.splice(i, 1);
      } else {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.addScalar(dt * 1.4);
        p.mesh.material.opacity = 0.56 * (1 - p.age / p.life);
      }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        this.worldScene.remove(sp.mesh);
        this.sparks.splice(i, 1);
      } else {
        sp.vy -= 18 * dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
      }
    }
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const sh = this.shells[i];
      sh.age += dt;
      if (sh.age >= sh.life) {
        this.vmScene.remove(sh.mesh);
        this.shells.splice(i, 1);
      } else {
        sh.vy -= 9.5 * dt;
        sh.mesh.position.x += sh.vx * dt;
        sh.mesh.position.y += sh.vy * dt;
        sh.mesh.position.z += sh.vz * dt;
        sh.mesh.rotation.x += sh.rvx * dt;
        sh.mesh.rotation.y += sh.rvy * dt;
      }
    }
  }

  renderViewmodel(renderer) {
    renderer.render(this.vmScene, this.vmCamera);
  }
}
