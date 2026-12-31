import * as THREE from 'three';
import { LAYOUT, COLORS } from './config.js?v=3d1';

const texLoader = new THREE.TextureLoader();
function loadCutoutTex(url) {
  const t = texLoader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeSpriteGlow(stops, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const GLOW_TEX = {
  amber: makeSpriteGlow([[0, 'rgba(255,215,90,0.95)'], [0.35, 'rgba(255,155,20,0.45)'], [1, 'rgba(255,120,0,0)']]),
  headlight: makeSpriteGlow([[0, 'rgba(255,252,235,0.95)'], [0.4, 'rgba(255,240,190,0.35)'], [1, 'rgba(255,220,150,0)']]),
  shadow: makeSpriteGlow([[0, 'rgba(10,12,8,0.62)'], [0.55, 'rgba(10,12,8,0.28)'], [1, 'rgba(10,12,8,0)']])
};

function addVehicleGroundShadow(parent, w, d, zOffset = 0) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: GLOW_TEX.shadow, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.04, zOffset);
  parent.add(m);
}

function makeGlowHalo(tex, scale) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false
  }));
  sp.scale.set(scale, scale, 1);
  return sp;
}

// ==================== PROCEDURAL + EXTRACTED REAL STUDIO TEXTURES ====================
function makeTextDecal(bgHex, text, textHex = '#ffffff', w = 256, h = 64, subText = null, accentBar = null) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);
  if (accentBar) {
    ctx.fillStyle = accentBar.color;
    ctx.fillRect(accentBar.x, accentBar.y, accentBar.w, accentBar.h);
  }
  if (subText) {
    ctx.fillStyle = subText.color;
    ctx.font = subText.font || 'bold 14px Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(subText.text, subText.x, subText.y);
  }
  ctx.fillStyle = textHex;
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.textAlign = subText ? 'right' : 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, subText ? w - 14 : w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTobaccoLeafTexture(baseHex, midHex, darkHex, highlightHex) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  const palette = [midHex, darkHex, highlightHex, baseHex];
  for (let i = 0; i < 720; i++) {
    ctx.save();
    ctx.translate(Math.random() * 256, Math.random() * 256);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.fillStyle = palette[i % palette.length];
    ctx.globalAlpha = 0.58 + Math.random() * 0.35;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12 + Math.random() * 24, 5 + Math.random() * 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWireMeshTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(216, 224, 230, 0.9)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePerforatedDrumTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9aa4ad';
  ctx.fillRect(0, 0, 128, 128);
  ctx.globalCompositeOperation = 'destination-out';
  for (let y = 6; y < 128; y += 12) {
    for (let x = 6; x < 128; x += 12) {
      ctx.beginPath();
      ctx.arc(x + ((y / 12) % 2 ? 5 : 0), y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeExhaustPerfTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d4dae0';
  ctx.fillRect(0, 0, 64, 256);
  ctx.fillStyle = '#25292e';
  for (let y = 8; y < 256; y += 10) {
    for (let x = 6; x < 64; x += 10) {
      ctx.beginPath();
      ctx.arc(x + ((y / 10) % 2 ? 4 : 0), y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCardboardBoxTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b98d58';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(90,58,28,0.09)' : 'rgba(228,195,145,0.09)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 20, 2);
  }
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(92, 42, 72, 58);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(102, 54, 52, 6);
  ctx.fillRect(102, 68, 38, 4);
  ctx.fillRect(102, 78, 48, 4);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(102, 86, 26, 7);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCorrugatedRoofTexture(baseHex, ribDarkHex, skylight = false) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 8) {
    ctx.fillStyle = ribDarkHex;
    ctx.globalAlpha = 0.24;
    ctx.fillRect(x, 0, 3, 512);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(40,38,34,0.22)';
  for (let y = 0; y < 512; y += 128) ctx.fillRect(0, y, 512, 3);
  for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 2, 512);
  if (skylight) {
    ctx.fillStyle = 'rgba(255,255,255,0.46)';
    for (let x = 16; x < 512; x += 64) {
      for (let y = 24; y < 512; y += 128) ctx.fillRect(x, y, 24, 72);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeConcreteSlabTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#aba69a';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 18 + Math.random() * 62;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 ? 'rgba(130,122,108,0.22)' : 'rgba(202,198,186,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.strokeStyle = 'rgba(72,68,62,0.32)';
  ctx.lineWidth = 2;
  for (let p = 0; p < 512; p += 128) {
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
  }
  for (let i = 0; i < 7000; i++) {
    const v = 132 + Math.floor(Math.random() * 62);
    ctx.fillStyle = `rgba(${v},${v - 3},${v - 8},0.22)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMetalPanelTexture(baseHex, seamHex, spacing = 24) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += spacing) {
    ctx.fillStyle = seamHex;
    ctx.globalAlpha = 0.3;
    ctx.fillRect(x, 0, 3, 256);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.16;
    ctx.fillRect(x + 3, 0, 2, 256);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const concreteRealTex = texLoader.load('./assets/textures/concrete_slab.jpg?v=11');
concreteRealTex.wrapS = concreteRealTex.wrapT = THREE.RepeatWrapping;
concreteRealTex.repeat.set(8, 3);
concreteRealTex.colorSpace = THREE.SRGBColorSpace;
concreteRealTex.anisotropy = 8;

const TEX = {
  greenLeaves: makeTobaccoLeafTexture('#457a2e', '#5d963a', '#2c541d', '#8db33c'),
  yellowLeaves: makeTobaccoLeafTexture('#d9ab38', '#f0ca56', '#9e701f', '#f8df7c'),
  leafGreenCutout: loadCutoutTex('./assets/leaf_green.png?v=10'),
  leafGoldCutout: loadCutoutTex('./assets/leaf_gold.png?v=10'),
  wireMesh: makeWireMeshTexture(),
  perfDrum: makePerforatedDrumTexture(),
  exhaustPerf: makeExhaustPerfTexture(),
  cardboardLabel: makeCardboardBoxTexture(),
  concreteSlab: concreteRealTex,
  ovenPanel: makeMetalPanelTexture('#bec6cc', '#57626a', 26),
  contWall: makeMetalPanelTexture('#b6c0c8', '#525d66', 18),
  hangarRoof: makeCorrugatedRoofTexture('#e4e0d3', '#9d9786', true),
  ovenRoofTex: makeCorrugatedRoofTexture('#8a4536', '#4a2018', false),
  case7230: makeTextDecal('#18191c', '7230', '#111827', 256, 64,
    { text: 'CASE INTERNATIONAL', color: '#e5e7eb', x: 10, y: 34, font: 'bold 13px Arial, sans-serif' },
    { color: '#e2e6ea', x: 162, y: 0, w: 94, h: 64 }),
  case7220: makeTextDecal('#18191c', '7220', '#111827', 256, 64,
    { text: 'CASE INTERNATIONAL', color: '#e5e7eb', x: 10, y: 34, font: 'bold 13px Arial, sans-serif' },
    { color: '#e2e6ea', x: 162, y: 0, w: 94, h: 64 }),
  godiotLogo: makeTextDecal('#ffffff', 'GODIOT', '#c93822', 192, 56),
  jcbLogo: makeTextDecal('#18181b', 'JCB', '#facc15', 192, 64),
  jcb540: makeTextDecal('#18181b', '540', '#ffffff', 128, 48)
};
TEX.hangarRoof.repeat.set(6, 2);
TEX.ovenRoofTex.repeat.set(2, 4);

function tagInspectable(obj, id) {
  obj.traverse(child => { child.userData.inspectId = id; });
  obj.userData.inspectId = id;
}

const MATS = {
  steelDark: new THREE.MeshStandardMaterial({ color: 0x292f36, roughness: 0.46, metalness: 0.64 }),
  steelGalv: new THREE.MeshStandardMaterial({ color: 0xbac3cc, roughness: 0.28, metalness: 0.82 }),
  steelContWall: new THREE.MeshStandardMaterial({ map: TEX.contWall, roughness: 0.3, metalness: 0.78 }),
  steelLight: new THREE.MeshStandardMaterial({ color: 0xdfe6ed, roughness: 0.2, metalness: 0.84 }),
  steelBlueFrame: new THREE.MeshStandardMaterial({ color: 0x3b6796, roughness: 0.44, metalness: 0.42 }),
  pressGrey: new THREE.MeshStandardMaterial({ color: 0x5c6873, roughness: 0.48, metalness: 0.52 }),
  grappleGrey: new THREE.MeshStandardMaterial({ color: 0x8999a8, roughness: 0.48, metalness: 0.44 }),
  grappleCream: new THREE.MeshStandardMaterial({ color: 0xe7dfc4, roughness: 0.66, metalness: 0.14 }),
  hoseOrange: new THREE.MeshStandardMaterial({ color: 0xeb5e24, roughness: 0.58, metalness: 0.06 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.9, metalness: 0.05 }),
  belt: new THREE.MeshStandardMaterial({ color: 0x202428, roughness: 0.86 }),
  concrete: new THREE.MeshStandardMaterial({ map: TEX.concreteSlab, bumpMap: TEX.concreteSlab, bumpScale: 0.06, roughness: 0.92 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x9c7244, roughness: 0.84 }),
  cardboard: new THREE.MeshStandardMaterial({ color: 0xbe915b, roughness: 0.88, side: THREE.DoubleSide }),
  cardboardDark: new THREE.MeshStandardMaterial({ color: 0x6b4d2e, roughness: 0.94 }),
  cardboardLabeled: new THREE.MeshStandardMaterial({ map: TEX.cardboardLabel, roughness: 0.86 }),
  strapWhite: new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.45 }),
  jcbYellow: new THREE.MeshStandardMaterial({ color: 0xf2b714, roughness: 0.22, metalness: 0.34 }),
  yellowShaft: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.36 }),
  harvRed: new THREE.MeshStandardMaterial({ color: 0xcf2420, roughness: 0.26, metalness: 0.32 }),
  caseRed: new THREE.MeshStandardMaterial({ color: 0xbd2023, roughness: 0.22, metalness: 0.36 }),
  caseSilver: new THREE.MeshStandardMaterial({ color: 0xd6dce2, roughness: 0.22, metalness: 0.74 }),
  exhaustChrome: new THREE.MeshStandardMaterial({ map: TEX.exhaustPerf, roughness: 0.14, metalness: 0.92 }),
  godiotBlue: new THREE.MeshStandardMaterial({ color: 0x15779c, roughness: 0.32, metalness: 0.32 }),
  godiotRed: new THREE.MeshStandardMaterial({ color: 0xcb3922, roughness: 0.34, metalness: 0.28 }),
  blueMach: new THREE.MeshStandardMaterial({ color: 0x25589c, roughness: 0.36, metalness: 0.4 }),
  ovenRoof: new THREE.MeshStandardMaterial({ map: TEX.ovenRoofTex, bumpMap: TEX.ovenRoofTex, bumpScale: 0.08, roughness: 0.5, metalness: 0.36 }),
  ovenWall: new THREE.MeshStandardMaterial({ map: TEX.ovenPanel, roughness: 0.38, metalness: 0.56 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x8cc4f4, roughness: 0.04, metalness: 0.55, transparent: true, opacity: 0.44 }),
  whiteTank: new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.2, metalness: 0.28 }),
  beaconAmber: new THREE.MeshStandardMaterial({ color: 0xffa61a, emissive: 0xff8c00, emissiveIntensity: 1.4, roughness: 0.18 }),
  greenLeaf: new THREE.MeshStandardMaterial({ map: TEX.greenLeaves, bumpMap: TEX.greenLeaves, bumpScale: 0.16, roughness: 0.86 }),
  goldLeaf: new THREE.MeshStandardMaterial({ map: TEX.yellowLeaves, bumpMap: TEX.yellowLeaves, bumpScale: 0.16, roughness: 0.84 }),
  leafCardGreen: new THREE.MeshStandardMaterial({ map: TEX.leafGreenCutout, alphaTest: 0.55, side: THREE.DoubleSide, roughness: 0.84 }),
  leafCardGold: new THREE.MeshStandardMaterial({ map: TEX.leafGoldCutout, alphaTest: 0.55, side: THREE.DoubleSide, roughness: 0.82 }),
  amberLeaf: new THREE.MeshStandardMaterial({ color: COLORS.tobaccoAmber, roughness: 0.85 }),
  trashLeaf: new THREE.MeshStandardMaterial({ color: COLORS.tobaccoTrash, roughness: 0.92 }),
  wireMesh: new THREE.MeshStandardMaterial({ map: TEX.wireMesh, transparent: true, side: THREE.DoubleSide, alphaTest: 0.15, roughness: 0.46, metalness: 0.65 }),
  perfDrumMat: new THREE.MeshStandardMaterial({ map: TEX.perfDrum, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.38, metalness: 0.72 })
};

// Reusable Lugged Agricultural Tire Helper (matches Assets 1, 4, 6!)
function createLuggedWheel(r, w, rimMat, hubMat, lugCount = 14) {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), MATS.rubber);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wg.add(tire);
  // Real chunky tread lugs around tire perimeter!
  const lugGeo = new THREE.BoxGeometry(w * 0.92, r * 0.12, r * 0.14);
  for (let i = 0; i < lugCount; i++) {
    const a = (i / lugCount) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, MATS.rubber);
    lug.position.set(0, Math.sin(a) * r, Math.cos(a) * r);
    lug.rotation.x = -a;
    wg.add(lug);
  }
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 14), rimMat);
  rim.rotation.z = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, w + 0.08, 10), hubMat);
  hub.rotation.z = Math.PI / 2;
  wg.add(rim, hub);
  return wg;
}

// ==================== ASSET 9: WORKER (TWO-TONE GREY/SAGE COVERALLS + CAP + LEATHER BOOTS) ====================
export function createWorker(accentTint = 0x5c6b5f, seated = false, hasHat = true) {
  const g = new THREE.Group();
  const coverallLower = new THREE.MeshStandardMaterial({ color: 0x5e6664, roughness: 0.86 });
  const coverallUpper = new THREE.MeshStandardMaterial({ color: accentTint, roughness: 0.84 });
  const navyTrim = new THREE.MeshStandardMaterial({ color: 0x263447, roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.82 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b593, roughness: 0.74 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x4b534c, roughness: 0.86 });

  // Legs + worn brown leather farm work boots
  const legGeo = new THREE.CylinderGeometry(0.115, 0.095, seated ? 0.52 : 0.76, 8);
  const legL = new THREE.Mesh(legGeo, coverallLower);
  const legR = new THREE.Mesh(legGeo, coverallLower);
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.28), bootMat);
  const bootR = bootL.clone();
  if (seated) {
    legL.rotation.x = Math.PI / 2.3;
    legR.rotation.x = Math.PI / 2.3;
    legL.position.set(-0.13, 0.38, 0.24);
    legR.position.set(0.13, 0.38, 0.24);
    bootL.position.set(-0.13, 0.15, 0.46);
    bootR.position.set(0.13, 0.15, 0.46);
  } else {
    legL.position.set(-0.13, 0.46, 0);
    legR.position.set(0.13, 0.46, 0);
    bootL.position.set(-0.13, 0.07, 0.05);
    bootR.position.set(0.13, 0.07, 0.05);
  }
  g.add(legL, legR, bootL, bootR);

  // Two-tone agricultural coveralls torso (sage lower chest + dark grey yoke + navy collar!)
  const torso = new THREE.Group();
  torso.position.y = seated ? 0.48 : 0.84;
  const lowerTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.24), coverallUpper);
  lowerTorso.position.y = 0.2;
  lowerTorso.castShadow = true;
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.25), coverallLower);
  yoke.position.y = 0.46;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.09, 10), navyTrim);
  collar.position.y = 0.58;
  torso.add(lowerTorso, yoke, collar);

  // Head + baseball cap with front visor (matches Asset 9!)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), skinMat);
  head.position.y = 0.72;
  torso.add(head);

  if (hasHat) {
    const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
    capCrown.position.y = 0.74;
    const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.16), capMat);
    capBrim.position.set(0, 0.76, 0.16);
    capBrim.rotation.x = 0.12;
    torso.add(capCrown, capBrim);
  }

  // Arms with navy cuffs & hands
  const makeArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.28, 0.49, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.058, 0.46, 7), coverallUpper);
    sleeve.position.y = -0.21;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.056, 0.06, 7), navyTrim);
    cuff.position.y = -0.44;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 7, 7), skinMat);
    hand.position.y = -0.5;
    arm.add(sleeve, cuff, hand);
    return arm;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  torso.add(armL, armR);

  g.add(torso);
  g.userData = { torso, armL, armR, legL, legR };
  return g;
}

// ==================== ASSET 12: BULK CURING CONTAINER (RIBBED GALV WALLS + 4 FOURCHES + GREEN->YELLOW SHIFT) ====================
export function createTobaccoContainer(initialColor = COLORS.tobaccoGreen) {
  const g = new THREE.Group();
  const W = 2.45, H = 2.35, D = 1.55;

  // Heavy galvanized forklift channel pallet base + dark perforated airflow grate floor!
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.16, D), MATS.steelGalv);
  base.position.y = 0.08;
  const grate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, 0.04, D - 0.18), MATS.steelDark);
  grate.position.y = 0.17;
  g.add(base, grate);

  // Corner vertical galvanized C-channel posts + top crossbeams (Asset 12!)
  const postGeo = new THREE.BoxGeometry(0.11, H, 0.11);
  for (const [px, pz] of [[-W / 2 + 0.06, -D / 2 + 0.06], [W / 2 - 0.06, -D / 2 + 0.06], [-W / 2 + 0.06, D / 2 - 0.06], [W / 2 - 0.06, D / 2 - 0.06]]) {
    const post = new THREE.Mesh(postGeo, MATS.steelGalv);
    post.position.set(px, H / 2, pz);
    post.castShadow = true;
    g.add(post);
  }

  // Vertically corrugated galvanized steel side & back panels (matches Asset 12 ribs!)
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.06, H - 0.12, D - 0.1), MATS.steelContWall);
  wallL.position.set(-W / 2 + 0.04, H / 2, 0);
  const wallR = wallL.clone();
  wallR.position.x = W / 2 - 0.04;
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, H - 0.12, 0.06), MATS.steelContWall);
  wallBack.position.set(0, H / 2, -D / 2 + 0.04);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, 0.1), MATS.steelGalv);
  topBar.position.set(0, H - 0.05, D / 2 - 0.05);
  g.add(wallL, wallR, wallBack, topBar);

  // Forklift entry channels
  for (const fx of [-0.66, 0.66]) {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, D + 0.04), MATS.steelDark);
    pocket.position.set(fx, 0.08, 0);
    g.add(pocket);
  }

  // Packed tobacco mass transitioning smoothly from bright green -> yellowing -> bright yellow dried!
  const fillMat = new THREE.MeshStandardMaterial({
    map: initialColor === COLORS.tobaccoGold ? TEX.yellowLeaves : TEX.greenLeaves,
    bumpMap: initialColor === COLORS.tobaccoGold ? TEX.yellowLeaves : TEX.greenLeaves,
    bumpScale: 0.14,
    color: 0xffffff,
    roughness: 0.88
  });
  const fillMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, H - 0.24, D - 0.14), fillMat);
  fillMesh.position.set(0, H / 2, 0.02);
  g.add(fillMesh);

  // Front protruding leafy tufts matching Asset 12!
  const tuftGroup = new THREE.Group();
  const tuftPositions = [
    [-0.85, 0.52], [-0.25, 0.62], [0.42, 0.5], [0.9, 0.6],
    [-0.7, 1.2], [0.05, 1.28], [0.75, 1.18],
    [-0.55, 1.82], [0.22, 1.88], [0.82, 1.78]
  ];
  tuftPositions.forEach(([tx, ty], i) => {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), fillMat);
    tuft.scale.set(1.45, 0.85, 0.45);
    tuft.position.set(tx, ty, D / 2 - 0.03);
    tuft.rotation.set(i * 0.4, i * 0.7, i * 0.5);
    tuftGroup.add(tuft);
  });
  g.add(tuftGroup);

  // Horizontal Galvanized "Fourches / Peignes" Bars with Curved Side Locking Latch Handles (Asset 12!)
  const fourchesGroup = new THREE.Group();
  const fourcheMeshes = [];
  for (let i = 0; i < 10; i++) {
    const bar = new THREE.Group();
    const rail = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.08, 0.065), MATS.steelLight);
    bar.add(rail);
    // Curved side latch handles extending left & right of posts!
    for (const side of [-1, 1]) {
      const latch = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 5, 8, Math.PI), MATS.steelGalv);
      latch.position.set(side * (W / 2 + 0.02), 0, 0);
      latch.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      bar.add(latch);
    }
    for (let t = -4; t <= 4; t++) {
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.009, D - 0.14, 5), MATS.steelDark);
      tine.rotation.x = Math.PI / 2;
      tine.position.set(t * 0.25, 0, -D / 2 + 0.12);
      bar.add(tine);
    }
    bar.position.set(0, 0.3 + (i / 9) * (H - 0.55), D / 2 - 0.03);
    bar.visible = false;
    fourchesGroup.add(bar);
    fourcheMeshes.push(bar);
  }
  g.add(fourchesGroup);

  // Support smooth curingFactor (0 = green, 0.5 = yellowing lime, 1 = bright yellow cured!) OR legacy colorHex
  function setFill(ratio, fourcheCount = 4, colorOrDryFactor = null) {
    const r = Math.max(0, Math.min(1, ratio));
    fillMesh.visible = r > 0.01;
    tuftGroup.visible = r > 0.2;
    fillMesh.scale.y = Math.max(0.02, r);
    fillMesh.position.y = 0.18 + (r * (H - 0.26)) * 0.5;
    tuftGroup.scale.y = r;
    tuftGroup.position.y = 0.14 * (1 - r);

    if (typeof colorOrDryFactor === 'number') {
      let dryT = 0;
      if (colorOrDryFactor <= 1.05 && colorOrDryFactor >= 0) {
        dryT = colorOrDryFactor;
      } else {
        const c = new THREE.Color(colorOrDryFactor);
        dryT = Math.max(0, Math.min(1, (c.r - 0.30) / 0.55));
      }
      if (dryT >= 0.58) {
        if (fillMat.map !== TEX.yellowLeaves) {
          fillMat.map = TEX.yellowLeaves;
          fillMat.bumpMap = TEX.yellowLeaves;
          fillMat.needsUpdate = true;
        }
        // Transition from slightly greenish-gold to bright vibrant yellow dried Virginia!
        const k = (dryT - 0.58) / 0.42;
        fillMat.color.setRGB(0.92 + k * 0.14, 0.96 + k * 0.06, 0.78 + k * 0.12);
      } else {
        if (fillMat.map !== TEX.greenLeaves) {
          fillMat.map = TEX.greenLeaves;
          fillMat.bumpMap = TEX.greenLeaves;
          fillMat.needsUpdate = true;
        }
        // Transition from lush green to warm yellowing Virginia priming tint!
        const k = dryT / 0.58;
        fillMat.color.setRGB(1.0 + k * 0.55, 1.0 + k * 0.32, 1.0 - k * 0.35);
      }
    }

    const activeFourches = Math.floor(r * fourcheCount);
    for (let i = 0; i < fourcheMeshes.length; i++) {
      const visible = i < activeFourches;
      fourcheMeshes[i].visible = visible;
      if (visible) {
        fourcheMeshes[i].position.y = 0.28 + ((i + 0.65) / Math.max(1, fourcheCount)) * (H - 0.42);
      }
    }
  }

  setFill(0, 4, 0);
  g.userData = { fillMesh, fillMat, fourcheMeshes, setFill };
  return g;
}

// ==================== ASSET 5: BUILDING A — 8 FLUE-CURING OVENS (EACH HOLDS UP TO 8 CONTAINERS!) ====================
export function createOvensBuilding() {
  const root = new THREE.Group();
  root.position.set(LAYOUT.ovens.baseX, 0, LAYOUT.ovens.centerZ);

  const bays = [];
  const roofMeshes = [];
  const { width, bayDepth, height, maxBays } = LAYOUT.ovens;

  for (let i = 0; i < maxBays; i++) {
    const bay = new THREE.Group();
    const localZ = (i - (8 - 1) / 2) * bayDepth;
    bay.position.set(0, 0, localZ);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(width, 0.15, bayDepth - 0.08), MATS.concrete);
    pad.position.y = 0.075;
    pad.receiveShadow = true;
    bay.add(pad);

    // Galvanized insulated vertical-seam walls + interior horizontal airflow guide rails (Asset 5!)
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.2), MATS.ovenWall);
    wallN.position.set(0, height / 2, -bayDepth / 2 + 0.1);
    const wallS = wallN.clone();
    wallS.position.z = bayDepth / 2 - 0.1;
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.24, height, bayDepth), MATS.ovenWall);
    wallW.position.set(-width / 2 + 0.12, height / 2, 0);
    wallN.castShadow = wallS.castShadow = wallW.castShadow = true;
    bay.add(wallN, wallS, wallW);

    // Rear exterior furnace / burner unit with curved hot-air duct pipes (exact Asset 5 back detail!)
    const burner = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.35, bayDepth - 1.0), MATS.steelDark);
    burner.position.set(-width / 2 - 0.78, 1.2, 0);
    const ductTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.85, 8), MATS.steelGalv);
    ductTop.rotation.z = Math.PI / 2;
    ductTop.position.set(-width / 2 - 0.3, 2.2, 0);
    bay.add(burner, ductTop);

    // Pitched reddish-brown corrugated gable roof + ridge flashing + stainless chimney with rain cap
    const roofMat = MATS.ovenRoof.clone();
    const roof = new THREE.Group();
    roof.position.set(0, height, 0);
    const rSlopeE = new THREE.Mesh(new THREE.BoxGeometry(width / 2 + 0.55, 0.14, bayDepth - 0.04), roofMat);
    rSlopeE.position.set(width / 4, 0.68, 0);
    rSlopeE.rotation.z = -0.2;
    rSlopeE.castShadow = true;
    const rSlopeW = new THREE.Mesh(new THREE.BoxGeometry(width / 2 + 0.55, 0.14, bayDepth - 0.04), roofMat);
    rSlopeW.position.set(-width / 4, 0.68, 0);
    rSlopeW.rotation.z = 0.2;
    rSlopeW.castShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, bayDepth), roofMat);
    ridge.position.set(0, 1.38, 0);
    roof.add(rSlopeE, rSlopeW, ridge);
    bay.add(roof);
    roofMeshes.push(rSlopeE, rSlopeW, ridge);

    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.35, 10), MATS.steelLight);
    chimney.position.set(0, height + 1.9, 0);
    const chimCap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.22, 10), MATS.steelLight);
    chimCap.position.set(0, height + 2.66, 0);
    bay.add(chimney, chimCap);

    // Heavy Galvanized Double Front Doors with horizontal stiffening bars & handles (Asset 5!)
    const makeDoorLeaf = (sign) => {
      const piv = new THREE.Group();
      piv.position.set(width / 2, 0, sign * (bayDepth / 2 - 0.2));
      const leafW = (bayDepth - 0.46) / 2;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.12, height - 0.3, leafW), MATS.ovenWall);
      panel.position.set(0, (height - 0.3) / 2 + 0.15, -sign * leafW / 2);
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, leafW - 0.08), MATS.steelGalv);
      midBar.position.set(0.02, height * 0.5, -sign * leafW / 2);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.06), MATS.steelDark);
      handle.position.set(0.08, height * 0.46, -sign * (leafW - 0.14));
      piv.add(panel, midBar, handle);
      return piv;
    };
    const doorPivotN = makeDoorLeaf(-1);
    const doorPivotS = makeDoorLeaf(1);
    bay.add(doorPivotN, doorPivotS);

    // LED Floodlight & Status Indicator Bar above door (Asset 5!)
    const floodHousing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.55), MATS.steelDark);
    floodHousing.position.set(width / 2 + 0.12, height - 0.14, 0);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 1.3), ledMat);
    led.position.set(width / 2 + 0.08, height - 0.16, 0);
    bay.add(floodHousing, led);

    // Warm internal curing glow
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff9a1f, transparent: true, opacity: 0.0, depthWrite: false });
    const glow = new THREE.Mesh(new THREE.BoxGeometry(width - 1.0, height - 0.5, bayDepth - 0.5), glowMat);
    glow.position.set(0, height / 2, 0);
    bay.add(glow);

    // 8 Visual Container Slots inside each oven bay (4 deep East-West × 2 tiers / rows so you literally watch 1..8 fill up & turn yellow!)
    const innerContainers = [];
    for (let s = 0; s < 8; s++) {
      const col = s % 4;         // 0 (back/west) .. 3 (front/east)
      const tier = Math.floor(s / 4); // 0 = bottom tier, 1 = upper rack tier (or side-by-side compact)
      const ic = createTobaccoContainer(COLORS.tobaccoGreen);
      ic.scale.set(0.76, 0.72, 0.82); // 4 deep × 2 stacked fits cleanly inside 13.5m × 4.3m bay!
      ic.rotation.y = Math.PI / 2;
      ic.position.set(-4.6 + col * 2.95, 0.16 + tier * 1.78, 0);
      ic.visible = false;
      bay.add(ic);
      innerContainers.push(ic);
    }

    const steam = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0, depthWrite: false })
    );
    steam.position.set(0, height + 3.0, 0);
    bay.add(steam);

    root.add(bay);
    bays.push({
      index: i, group: bay, localZ, doorPivotN, doorPivotS, ledMat, glowMat, innerContainers, steam, doorOpen: 0
    });
  }

  // Two white propane gas tanks on concrete footings south of Building A
  const tankGroup = new THREE.Group();
  const tankPad = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 6.2), MATS.concrete);
  tankPad.position.set(-0.5, 0.08, 17.8);
  tankGroup.add(tankPad);
  for (let t = 0; t < 2; t++) {
    const tz = 16.5 + t * 2.7;
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.82, 3.4, 8, 14), MATS.whiteTank);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(-0.5, 1.15, tz);
    tank.castShadow = true;
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.26, 10), MATS.steelLight);
    dome.position.set(-0.5, 2.02, tz);
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 1.1), MATS.concrete);
    leg1.position.set(-1.6, 0.32, tz);
    const leg2 = leg1.clone();
    leg2.position.x = 0.6;
    tankGroup.add(tank, dome, leg1, leg2);
  }
  root.add(tankGroup);

  function setCutaway(cutaway) {
    roofMeshes.forEach(r => {
      r.material.transparent = cutaway;
      r.material.opacity = cutaway ? 0.2 : 1.0;
      r.material.depthWrite = !cutaway;
    });
  }

  function setActiveCount(count) {
    bays.forEach((b, idx) => { b.group.visible = idx < count; });
  }

  tagInspectable(root, 'A');
  return { root, bays, setCutaway, setActiveCount };
}

// ==================== ASSET 11: THE BARN (FULL 64m HANGAR WITH DWARF WALL, X-BRACING & SKYLIGHT ROOF) ====================
export function createHangarBuilding() {
  const root = new THREE.Group();
  const { centerX, centerZ, width, depth, height } = LAYOUT.hangar;
  root.position.set(centerX, 0, centerZ);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, depth), MATS.concrete);
  slab.position.y = 0.07;
  slab.receiveShadow = true;
  root.add(slab);

  // Red-brown primer steel I-beam columns, roof trusses & diagonal knee braces (exact Asset 11!)
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x7b3329, roughness: 0.54, metalness: 0.45 });
  const postGeo = new THREE.BoxGeometry(0.28, height, 0.28);
  const cols = 11;
  const ridgeH = 2.15;
  for (let i = 0; i < cols; i++) {
    const x = -width / 2 + (i / (cols - 1)) * width;
    const pN = new THREE.Mesh(postGeo, trussMat);
    pN.position.set(x, height / 2, -depth / 2 + 0.14);
    pN.castShadow = true;
    const pS = pN.clone();
    pS.position.z = depth / 2 - 0.14;
    root.add(pN, pS);

    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, depth), trussMat);
    tie.position.set(x, height - 0.14, 0);
    root.add(tie);

    // Diagonal steel knee braces at column tops (Asset 11!)
    const braceN = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.8), trussMat);
    braceN.position.set(x, height - 0.8, -depth / 2 + 0.85);
    braceN.rotation.x = Math.PI / 4;
    const braceS = braceN.clone();
    braceS.position.z = depth / 2 - 0.85;
    braceS.rotation.x = -Math.PI / 4;
    root.add(braceN, braceS);
  }

  // Concrete 1.25m dwarf wall + upper corrugated fascia apron along the EASTERN 36m non-tobacco half (exact Asset 11!)
  const eastSpan = width - 28.4;
  const eastCenterX = -width / 2 + 28.4 + eastSpan / 2;
  const dwarfWall = new THREE.Mesh(new THREE.BoxGeometry(eastSpan, 1.25, 0.24), MATS.concrete);
  dwarfWall.position.set(eastCenterX, 0.7, -depth / 2 + 0.12);
  dwarfWall.castShadow = true;
  const upperFascia = new THREE.Mesh(new THREE.BoxGeometry(eastSpan, 1.45, 0.16), MATS.ovenWall);
  upperFascia.position.set(eastCenterX, height - 0.72, -depth / 2 + 0.1);
  // Diagonal X-brace on east storage bay
  const xBrace1 = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.1, 0.1), trussMat);
  xBrace1.position.set(eastCenterX - 6, 3.0, -depth / 2 + 0.16);
  xBrace1.rotation.z = 0.55;
  const xBrace2 = xBrace1.clone();
  xBrace2.rotation.z = -0.55;
  root.add(dwarfWall, upperFascia, xBrace1, xBrace2);

  // Corrugated metal perimeter walls
  const wallMat = new THREE.MeshStandardMaterial({ map: TEX.ovenPanel, roughness: 0.65, metalness: 0.35, transparent: true, opacity: 0.88 });
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.86, 0.2), wallMat);
  southWall.position.set(0, height * 0.43, depth / 2 - 0.1);
  southWall.castShadow = true;
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, height * 0.92, depth), wallMat);
  eastWall.position.set(width / 2 - 0.1, height * 0.46, 0);
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, height * 0.8, depth * 0.58), wallMat);
  westWall.position.set(-width / 2 + 0.1, height * 0.4, depth * 0.2);
  const dividerWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, height * 0.74, depth * 0.7), wallMat);
  dividerWall.position.set(-width / 2 + 28.2, height * 0.37, 2.2);
  root.add(southWall, eastWall, westWall, dividerWall);

  // Authentic farm storage contents in the EASTERN 36m non-tobacco half
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xc9ab66, roughness: 0.94 });
  const baleGeo = new THREE.CylinderGeometry(0.82, 0.82, 1.25, 14);
  baleGeo.rotateZ(Math.PI / 2);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const bale = new THREE.Mesh(baleGeo, hayMat);
      bale.position.set(6 + col * 2.1, 0.95, 5.5 - row * 2.2);
      bale.castShadow = true;
      root.add(bale);
      if (row < 3 && col < 4) {
        const topBale = bale.clone();
        topBale.position.set(7 + col * 2.1, 2.45, 4.4 - row * 2.2);
        root.add(topBale);
      }
    }
  }
  for (let p = 0; p < 5; p++) {
    const pal = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 2.2), MATS.wood);
    pal.position.set(22 + (p % 2) * 3.4, 0.7, -4.5 + Math.floor(p / 2) * 3.8);
    pal.castShadow = true;
    root.add(pal);
  }

  // Pitched Corrugated Skylight Roof
  const slopeLen = Math.hypot(depth / 2 + 0.5, ridgeH);
  const slopeAng = Math.atan2(ridgeH, depth / 2);
  const westW = 28.4;
  const eastW = width - westW + 0.8;

  const westRoofMat = new THREE.MeshStandardMaterial({
    map: TEX.hangarRoof, roughness: 0.48, metalness: 0.25, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide
  });
  const eastRoofMat = new THREE.MeshStandardMaterial({
    map: TEX.hangarRoof, roughness: 0.48, metalness: 0.25, side: THREE.DoubleSide
  });

  function addPitchedRoofSection(w, localX, mat, castShad) {
    const g = new THREE.Group();
    g.position.set(localX, height, 0);
    const northSlope = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, slopeLen), mat);
    northSlope.position.set(0, ridgeH / 2, -depth / 4);
    northSlope.rotation.x = -slopeAng;
    northSlope.castShadow = castShad;
    const southSlope = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, slopeLen), mat);
    southSlope.position.set(0, ridgeH / 2, depth / 4);
    southSlope.rotation.x = slopeAng;
    southSlope.castShadow = castShad;
    g.add(northSlope, southSlope);
    root.add(g);
  }

  addPitchedRoofSection(westW, -width / 2 + westW / 2 - 0.2, westRoofMat, false);
  addPitchedRoofSection(eastW, -width / 2 + westW + eastW / 2 - 0.2, eastRoofMat, true);

  function setCutaway(cutaway) {
    westRoofMat.transparent = cutaway;
    westRoofMat.opacity = cutaway ? 0.14 : 0.96;
    westRoofMat.depthWrite = !cutaway;
    wallMat.opacity = cutaway ? 0.38 : 0.96;
  }

  tagInspectable(root, 'B');
  return { root, setCutaway };
}

// ==================== ASSET 13 & 17: LEAFY TOBACCO MOUNTAINS (OVERLAPPING REAL LEAF CARDS!) ====================
export function createTobaccoPile(x, z, colorHex, maxRadius = 2.5) {
  const g = new THREE.Group();
  g.position.set(x, 0.14, z);

  const isGold = colorHex === COLORS.tobaccoGold;
  const mat = isGold ? MATS.goldLeaf : MATS.greenLeaf;
  const leafCardMat = isGold ? MATS.leafCardGold : MATS.leafCardGreen;

  // Sculpted organic core mound
  const mainMound = new THREE.Mesh(new THREE.DodecahedronGeometry(maxRadius * 0.88, 1), mat);
  mainMound.scale.set(1.18, 0.48, 1.04);
  mainMound.position.y = maxRadius * 0.22;
  mainMound.castShadow = true;
  mainMound.receiveShadow = true;
  g.add(mainMound);

  // Overlapping photorealistic broad Virginia tobacco leaf cards draped all over the mound (Asset 13 & 17!)
  const leafGeo = new THREE.PlaneGeometry(maxRadius * 0.52, maxRadius * 0.78);
  for (let i = 0; i < 28; i++) {
    const ring = i < 14 ? 0.78 : (i < 23 ? 0.46 : 0.16);
    const a = i * 2.399;
    const r = maxRadius * ring;
    const h = maxRadius * (0.14 + (1 - ring) * 0.56);
    const card = new THREE.Mesh(leafGeo, leafCardMat);
    card.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
    card.rotation.set(-Math.PI * 0.36 + (i % 3) * 0.12, -a + Math.PI / 2, (i % 5 - 2) * 0.15);
    g.add(card);
  }

  function setAmount(ratio) {
    const r = Math.max(0.05, Math.min(1.25, ratio));
    g.visible = ratio > 0.01;
    g.scale.set(0.45 + r * 0.65, 0.24 + r * 0.82, 0.45 + r * 0.65);
  }
  setAmount(0.45);
  g.userData = { setAmount };
  return g;
}

// ==================== ASSET 8: STATION C — GRAPPIN FIXE (EXACT H-FRAME, CREAM TANK, ORANGE HOSES, 8-TINE CLAW) ====================
export function createGrappleStation() {
  const root = new THREE.Group();
  root.position.set(LAYOUT.stationC.x, 0.14, LAYOUT.stationC.z);

  // Light blue-grey welded H-frame base + 2 front telescopic square stabilizer jacks with wide footpads!
  const frameBarL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 3.2), MATS.grappleGrey);
  frameBarL.position.set(-0.78, 0.65, 0.1);
  const frameBarR = frameBarL.clone();
  frameBarR.position.x = 0.78;
  const frontCross = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.18, 0.18), MATS.grappleGrey);
  frontCross.position.set(0, 0.65, -1.45);
  const midCross = frontCross.clone();
  midCross.position.z = 0.15;
  root.add(frameBarL, frameBarR, frontCross, midCross);

  for (const sx of [-0.78, 0.78]) {
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.22), MATS.grappleGrey);
    sleeve.position.set(sx, 0.68, -1.45);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.14), MATS.steelDark);
    leg.position.set(sx, 0.28, -1.45);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.36), MATS.steelDark);
    foot.position.set(sx, 0.03, -1.45);
    root.add(sleeve, leg, foot);
  }

  // Rear wheels with red painted rims (Asset 8!)
  for (const wx of [-0.92, 0.92]) {
    const w = createLuggedWheel(0.44, 0.24, MATS.godiotRed, MATS.steelDark, 10);
    w.position.set(wx, 0.44, 1.35);
    root.add(w);
  }

  // Red wheeled electric-hydraulic power unit beside base (tank + vertical red electric motor!)
  const powerPack = new THREE.Group();
  powerPack.position.set(1.75, 0, -0.85);
  const ppTank = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 0.48), MATS.harvRed);
  ppTank.position.y = 0.32;
  const ppMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.38, 10), MATS.harvRed);
  ppMotor.position.set(0.16, 0.74, 0);
  const ppPump = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.22), MATS.steelGalv);
  ppPump.position.set(-0.16, 0.65, 0);
  powerPack.add(ppTank, ppMotor, ppPump);
  root.add(powerPack);

  const slewRing = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.7, 0.26, 16), MATS.steelDark);
  slewRing.position.y = 0.85;
  root.add(slewRing);

  const turret = new THREE.Group();
  turret.position.y = 0.98;
  root.add(turret);

  // Turret steel platform deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 2.55), MATS.grappleGrey);
  deck.position.set(0, 0.12, 0.48);
  turret.add(deck);

  // Open triangular blue-grey A-frame tower struts (Asset 8!)
  for (const ax of [-0.3, 0.3]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.8, 0.18), MATS.grappleGrey);
    legF.position.set(ax, 0.95, -0.45);
    legF.rotation.x = -0.18;
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.85, 0.18), MATS.grappleGrey);
    legB.position.set(ax, 0.95, 0.22);
    legB.rotation.x = 0.22;
    turret.add(legF, legB);
  }

  // Horizontal weathered cream cylindrical counterweight tank with dark steel straps (Asset 8!)
  const cwDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 1.18, 18), MATS.grappleCream);
  cwDrum.rotation.z = Math.PI / 2;
  cwDrum.position.set(0, 0.72, 1.28);
  cwDrum.castShadow = true;
  for (const bx of [-0.36, 0.36]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.555, 0.555, 0.05, 18), MATS.steelDark);
    band.rotation.z = Math.PI / 2;
    band.position.set(bx, 0.72, 1.28);
    turret.add(band);
  }
  turret.add(cwDrum);

  // Curved cream steel pan tractor seat + operator
  const seatPan = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52), MATS.grappleCream);
  seatPan.position.set(0, 0.92, 0.52);
  turret.add(seatPan);

  const operator = createWorker(0x3b5978, true, true);
  operator.position.set(0, 0.65, 0.46);
  operator.rotation.y = Math.PI;
  turret.add(operator);

  // Sloped console with 4 black-knobbed chrome levers
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.34), MATS.grappleGrey);
  consoleBox.position.set(0, 0.85, -0.05);
  turret.add(consoleBox);
  for (let l = 0; l < 4; l++) {
    const lx = -0.2 + l * 0.13;
    const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.48, 5), MATS.steelLight);
    lever.position.set(lx, 1.22, -0.05);
    lever.rotation.x = 0.22;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), MATS.steelDark);
    knob.position.set(lx, 1.45, 0.0);
    turret.add(lever, knob);
  }

  // Bright ORANGE arched hydraulic hoses looping cleanly over top of A-frame!
  for (const hx of [-0.15, 0, 0.15]) {
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.038, 6, 14, Math.PI), MATS.hoseOrange);
    hose.rotation.y = Math.PI / 2;
    hose.position.set(hx, 1.82, -0.15);
    turret.add(hose);
  }

  // Articulated Boom 1 + hydraulic lift piston
  const boom1Pivot = new THREE.Group();
  boom1Pivot.position.set(0, 1.78, -0.15);
  const boom1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 4.1), MATS.grappleGrey);
  boom1.position.set(0, 0, -2.05);
  boom1.castShadow = true;
  const hoseB1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.85, 6), MATS.hoseOrange);
  hoseB1.rotation.x = Math.PI / 2;
  hoseB1.position.set(0.16, 0.16, -2.0);
  const cyl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.4, 8), MATS.steelLight);
  cyl1.position.set(0, -0.45, -1.1);
  cyl1.rotation.x = 0.85;
  boom1Pivot.add(boom1, hoseB1, cyl1);
  turret.add(boom1Pivot);

  const boom2Pivot = new THREE.Group();
  boom2Pivot.position.set(0, 0, -4.0);
  const boom2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 3.1), MATS.grappleGrey);
  boom2.position.set(0, 0, -1.55);
  boom2.castShadow = true;
  const cyl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8), MATS.steelLight);
  cyl2.rotation.x = Math.PI / 2;
  cyl2.position.set(0, 0.22, -0.95);
  boom2Pivot.add(boom2, cyl2);
  boom1Pivot.add(boom2Pivot);

  // Iconic Black 8-Tine Curved Double-Jaw Grapple Fork (Asset 8!)
  const clawPivot = new THREE.Group();
  clawPivot.position.set(0, 0, -3.08);
  boom2Pivot.add(clawPivot);

  const linkRod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.55, 8), MATS.steelDark);
  linkRod.position.y = -0.28;
  clawPivot.add(linkRod);

  const jawL = new THREE.Group();
  jawL.position.set(-0.22, -0.55, 0);
  const jawR = new THREE.Group();
  jawR.position.set(0.22, -0.55, 0);

  for (let t = -1.5; t <= 1.5; t += 1) {
    const tineL = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.032, 6, 12, Math.PI * 0.68), MATS.steelDark);
    tineL.position.set(-0.26, -0.3, t * 0.24);
    tineL.rotation.z = Math.PI * 0.3;
    jawL.add(tineL);

    const tineR = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.032, 6, 12, Math.PI * 0.68), MATS.steelDark);
    tineR.position.set(0.26, -0.3, t * 0.24);
    tineR.rotation.y = Math.PI;
    tineR.rotation.z = Math.PI * 0.3;
    jawR.add(tineR);
  }
  clawPivot.add(jawL, jawR);

  const grabBundle = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 0), MATS.greenLeaf);
  grabBundle.position.y = -0.82;
  grabBundle.visible = false;
  clawPivot.add(grabBundle);

  function setPose(yaw, pitch1, pitch2, jawOpen, hasLoad) {
    turret.rotation.y = yaw;
    boom1Pivot.rotation.x = pitch1;
    boom2Pivot.rotation.x = pitch2;
    clawPivot.rotation.x = -(pitch1 + pitch2);
    jawL.rotation.z = -jawOpen * 0.55;
    jawR.rotation.z = jawOpen * 0.55;
    grabBundle.visible = hasLoad;
  }

  function setOperatorVisible(v) {
    operator.visible = v;
  }

  root.scale.setScalar(0.84);
  tagInspectable(root, 'C');
  return { root, setPose, operator, setOperatorVisible };
}

// ==================== ASSET 10: STATION D & E — PYRAMID HOPPER + INCLINED BLUE CONVEYOR + GANTRY SHUTTLE + PUMP ====================
export function createFillingStation() {
  const root = new THREE.Group();

  // --- D1: Tapered Galvanized Pyramid Hopper + Inclined Blue-Framed Cleated Belt (exact Asset 10!) ---
  const d1 = new THREE.Group();
  d1.position.set(LAYOUT.stationD.x, 0.14, LAYOUT.stationD.z);
  root.add(d1);

  // Tapered galvanized pyramid intake hopper on galvanized legs (East end)
  const hopperGeo = new THREE.CylinderGeometry(1.95, 1.05, 1.35, 4);
  hopperGeo.rotateY(Math.PI / 4);
  const hopperBin = new THREE.Mesh(hopperGeo, MATS.steelGalv);
  hopperBin.position.set(3.2, 1.72, 0);
  hopperBin.castShadow = true;
  d1.add(hopperBin);
  const hopperFill = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.36, 2.3), MATS.greenLeaf);
  hopperFill.position.set(3.2, 2.32, 0);
  d1.add(hopperFill);
  for (const [lx, lz] of [[2.1, -0.95], [4.3, -0.95], [2.1, 0.95], [4.3, 0.95]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 0.14), MATS.steelGalv);
    leg.position.set(lx, 0.82, lz);
    d1.add(leg);
  }

  // Inclined blue-framed cleated conveyor rising Westward toward D2!
  const belt1Pivot = new THREE.Group();
  belt1Pivot.position.set(3.1, 1.0, 0);
  belt1Pivot.rotation.z = -0.17; // rises upward going toward -X (West)!
  const belt1Frame = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.3, 1.48), MATS.steelBlueFrame);
  belt1Frame.position.set(-4.3, 0, 0);
  belt1Frame.castShadow = true;
  const belt1Surf = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.08, 1.24), MATS.belt);
  belt1Surf.position.set(-4.3, 0.18, 0);
  // Electric drive gearbox motor at west top end
  const d1Motor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 10), MATS.steelBlueFrame);
  d1Motor.rotation.x = Math.PI / 2;
  d1Motor.position.set(-8.4, 0.12, -0.95);
  belt1Pivot.add(belt1Frame, belt1Surf, d1Motor);
  d1.add(belt1Pivot);

  // Blue steel A-frame support legs beneath inclined belt
  const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 1.42), MATS.steelBlueFrame);
  bLeg.position.set(-4.3, 1.18, 0);
  d1.add(bLeg);

  // Real leaf cards riding up the inclined belt!
  const leafCardGeo = new THREE.PlaneGeometry(0.55, 0.82);
  const d1Leaves = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(leafCardGeo, MATS.leafCardGreen);
    m.rotation.set(-Math.PI / 2, (i * 1.1) % Math.PI, 0);
    m.position.set(-0.4 - (i / 14) * 7.8, 0.26, (i % 3 - 1) * 0.28);
    belt1Pivot.add(m);
    d1Leaves.push({ mesh: m, t: i / 14 });
  }

  // --- D2: Overhead Galvanized Steel Gantry Rail Frame + Suspended Rolling Shuttle Conveyor (exact Asset 10!) ---
  const d2RailGroup = new THREE.Group();
  d2RailGroup.position.set(LAYOUT.stationD2.x, 0.14, LAYOUT.stationD2.z);
  root.add(d2RailGroup);

  for (const sx of [-1.42, 1.42]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 6.4), MATS.steelGalv);
    rail.position.set(sx, 3.15, 0.85);
    d2RailGroup.add(rail);
    for (const sz of [-2.1, 3.8]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), MATS.steelGalv);
      post.position.set(sx, 1.6, sz);
      d2RailGroup.add(post);
    }
  }
  for (const sz of [-2.1, 3.8]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.2, 0.18), MATS.steelGalv);
    cross.position.set(0, 3.15, sz);
    d2RailGroup.add(cross);
  }

  const shuttleBelt = new THREE.Group();
  shuttleBelt.position.set(0, 2.05, 0);
  d2RailGroup.add(shuttleBelt);

  // Rolling overhead trolley carriage + suspension hangers
  const trolley = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.18, 0.85), MATS.steelGalv);
  trolley.position.set(0, 1.18, 0);
  const hangerL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.12), MATS.steelDark);
  hangerL.position.set(-0.78, 0.6, 0);
  const hangerR = hangerL.clone();
  hangerR.position.x = 0.78;
  shuttleBelt.add(trolley, hangerL, hangerR);

  const belt2Frame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 4.5), MATS.steelBlueFrame);
  belt2Frame.castShadow = true;
  const belt2Surf = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 4.35), MATS.belt);
  belt2Surf.position.y = 0.16;
  shuttleBelt.add(belt2Frame, belt2Surf);

  const d2Leaves = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(leafCardGeo, MATS.leafCardGreen);
    m.rotation.set(-Math.PI / 2, i * 0.9, 0);
    m.position.set((i % 2 ? 0.22 : -0.22), 0.24, -2.0 + (i / 9) * 4.1);
    shuttleBelt.add(m);
    d2Leaves.push({ mesh: m, t: i / 9 });
  }

  const fallStream = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.2, 6), MATS.greenLeaf);
  fallStream.position.set(0, -0.55, 2.25);
  shuttleBelt.add(fallStream);

  // --- E: Laid-Down Container + Hydraulic Oil-Pump Tilting Cradle (stands up to the WEST / LEFT along cyan axis!) ---
  const eRoot = new THREE.Group();
  eRoot.position.set(LAYOUT.stationE.x, 0.14, LAYOUT.stationE.z);
  root.add(eRoot);

  const tilterBase = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.2, 2.9), MATS.blueMach);
  tilterBase.position.y = 0.1;
  eRoot.add(tilterBase);

  // Hydraulic Oil Pump Unit ("Pompe à huile") on the SOUTH side so WEST side is clear for stand-up & rail transfer!
  const pumpUnit = new THREE.Group();
  pumpUnit.position.set(0.1, 0, 2.05);
  const oilTank = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.82), MATS.blueMach);
  oilTank.position.y = 0.36;
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 10), MATS.steelDark);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(0, 0.92, 0);
  const valveBlock = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.4), MATS.jcbYellow);
  valveBlock.position.set(0.32, 0.85, -0.2);
  pumpUnit.add(oilTank, motor, valveBlock);
  eRoot.add(pumpUnit);

  // Hydraulic lifting cylinder pushing the EAST side of cradle UP so container stands up to the WEST (left)!
  const ramCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.45, 8), MATS.steelLight);
  ramCyl.position.set(0.85, 0.78, -1.25);
  ramCyl.rotation.z = 0.48;
  eRoot.add(ramCyl);

  // Hinge pivot on the WEST (-X) edge running North–South (exact CYAN axis from user diagram!)
  // When tiltProgress goes 0 -> 1, tilterPivot rotates +PI/2 around Z, swinging the container UP & WEST (left)!
  const tilterPivot = new THREE.Group();
  tilterPivot.position.set(-1.32, 0.24, 0);
  eRoot.add(tilterPivot);

  const cradlePlate = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.14, 2.65), MATS.blueMach);
  cradlePlate.position.set(1.32, 0.07, 0);
  tilterPivot.add(cradlePlate);

  // Exact basis orientation:
  // Laid down (tilt=0): local +Y (height) points +X (East), local +Z (open face) points +Y (UP under D2!), local +X (width) points +Z (N-S)
  // Stood up  (tilt=1, Rz=+90°): local +Y points +Y (UPRIGHT!), local +Z faces -X (West toward Ovens A!), resting on floor at WEST side!
  const activeContainer = createTobaccoContainer(COLORS.tobaccoGreen);
  const laidBasis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, 1), // container local X (width) -> +Z (North-South)
    new THREE.Vector3(1, 0, 0), // container local Y (height) -> +X (East)
    new THREE.Vector3(0, 1, 0)  // container local Z (open face) -> +Y (UP)
  );
  activeContainer.quaternion.setFromRotationMatrix(laidBasis);
  activeContainer.position.set(0.08, 0.86, 0);
  tilterPivot.add(activeContainer);

  const operatorE = createWorker(0x526b5c, false, true);
  operatorE.position.set(2.15, 0, 0.4);
  operatorE.rotation.y = -Math.PI / 2;
  eRoot.add(operatorE);

  const spareFourches = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 1.5), MATS.steelLight);
  spareFourches.position.set(2.95, 0.55, 1.2);
  eRoot.add(spareFourches);

  // --- YELLOW EMPTY-CONTAINER ROLLER RAIL TRACK (snug immediately WEST of D2 & E, extending North into courtyard!) ---
  const railGroup = new THREE.Group();
  const railX = LAYOUT.stationE.x - 2.65; // world x = -8.85 (snug right beside Conveyor D2!)
  railGroup.position.set(railX, 0.14, 3.7);
  root.add(railGroup);

  const railLen = 17.0; // spans world z = -4.8 (courtyard) down to z = +12.2 (just north of upright Container E!)
  const railMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.38, metalness: 0.45 });
  for (const rx of [-0.78, 0.78]) {
    const railBeam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, railLen), railMat);
    railBeam.position.set(rx, 0.14, 0);
    railBeam.castShadow = true;
    railGroup.add(railBeam);
  }
  // Cross sleepers & roller bars along the rail
  for (let rz = -railLen / 2 + 0.6; rz <= railLen / 2 - 0.6; rz += 1.65) {
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 0.12), MATS.steelDark);
    sleeper.position.set(0, 0.06, rz);
    railGroup.add(sleeper);
  }

  // Up to 8 empty galvanized containers lined up neatly along the twin yellow rails (slot 0 = south end, slot 7 = north courtyard end!)
  const MAX_RAIL_CONTAINERS = 8;
  const railContainers = [];
  for (let i = 0; i < MAX_RAIL_CONTAINERS; i++) {
    const rc = createTobaccoContainer(COLORS.tobaccoGreen);
    rc.userData.setFill(0, 0, 0);
    rc.scale.set(0.78, 0.78, 0.78);
    rc.position.set(0, 0.22, 7.4 - i * 2.05); // world z = +11.1 down to -3.25
    railGroup.add(rc);
    railContainers.push(rc);
  }

  // Sliding transfer container animated when worker pushes an empty container off the south end of the rail onto Station E!
  const slidingContainer = createTobaccoContainer(COLORS.tobaccoGreen);
  slidingContainer.userData.setFill(0, 0, 0);
  slidingContainer.scale.set(0.84, 0.84, 0.84);
  slidingContainer.visible = false;
  root.add(slidingContainer);

  function updateVisuals(t, beltFlowActive, shuttlePos, fillRatio, fourchesCount, tiltProgress, hasContainer, railCount = 6, slideProgress = -1) {
    shuttleBelt.position.z = -1.1 + shuttlePos * 2.1;
    fallStream.visible = beltFlowActive && hasContainer && tiltProgress < 0.05;

    if (beltFlowActive) {
      d1Leaves.forEach(item => {
        item.t = (item.t + t) % 1;
        item.mesh.position.x = -0.3 - item.t * 7.9;
        item.mesh.visible = true;
      });
      d2Leaves.forEach(item => {
        item.t = (item.t + t * 1.4) % 1;
        item.mesh.position.z = -2.0 + item.t * 4.1;
        item.mesh.visible = true;
      });
    } else {
      d1Leaves.forEach(item => { item.mesh.visible = false; });
      d2Leaves.forEach(item => { item.mesh.visible = false; });
    }

    activeContainer.visible = hasContainer;
    if (hasContainer) {
      activeContainer.userData.setFill(fillRatio, fourchesCount, 0);
    }
    // Pivot UP & LEFT (West, +PI/2 around Z — exact cyan arrows in user's image!)
    tilterPivot.rotation.z = tiltProgress * (Math.PI / 2);
    ramCyl.scale.y = 0.85 + tiltProgress * 0.78;

    // Show exact queued empty containers sitting on the yellow rail (worker pushes them forward during Phase 1!)
    const p1 = slideProgress >= 0 ? Math.min(1, slideProgress / 0.35) : 0;
    const shiftBack = slideProgress >= 0 ? (slideProgress < 0.35 ? (1 - p1) * 2.05 : 0) : 0;
    railContainers.forEach((rc, idx) => {
      rc.visible = idx < railCount;
      rc.position.z = 7.4 - idx * 2.05 - shiftBack;
    });

    // Two-phase worker-pushed container transfer:
    // Phase 1 (0..0.35): worker walks along yellow rail pushing front container & queue south to z = 12.6
    // Phase 2 (0.35..1.0): worker pushes container east from rail onto Station E cradle while laying it down!
    const op = operatorE.userData;
    if (slideProgress >= 0 && slideProgress <= 1) {
      slidingContainer.visible = true;
      const walkT = performance.now() * 0.009;
      if (slideProgress < 0.35) {
        const sz = 11.1 + p1 * 1.5;
        slidingContainer.position.set(railX, 0.36, sz);
        slidingContainer.rotation.set(0, 0, 0);
        // OperatorE behind container on rail pushing south (eRoot local coords!)
        operatorE.position.set(-2.65, 0, -3.7 + p1 * 1.5);
        operatorE.rotation.y = 0;
      } else {
        const p2 = (slideProgress - 0.35) / 0.65;
        const sx = railX + p2 * (LAYOUT.stationE.x - railX);
        const sz = 12.6 + p2 * (LAYOUT.stationE.z - 12.6);
        slidingContainer.position.set(sx, 0.36, sz);
        const layT = Math.max(0, (p2 - 0.25) / 0.75);
        slidingContainer.rotation.set(0, Math.PI / 2, -layT * (Math.PI / 2));
        // OperatorE pushes container east onto Station E cradle
        operatorE.position.set(-3.45 + p2 * 2.2, 0, -1.6 + p2 * 1.5);
        operatorE.rotation.y = 1.15;
      }
      op.armL.rotation.x = -1.3;
      op.armR.rotation.x = -1.3;
      op.torso.rotation.x = 0.24;
      if (op.legL) {
        op.legL.rotation.x = Math.sin(walkT) * 0.55;
        op.legR.rotation.x = -Math.sin(walkT) * 0.55;
      }
    } else {
      slidingContainer.visible = false;
      // Smoothly return operatorE to home side of Station E
      operatorE.position.lerp(new THREE.Vector3(2.15, 0, 0.4), 0.14);
      operatorE.rotation.y = -Math.PI / 2;
      op.torso.rotation.x = 0;
      if (op.legL) {
        op.legL.rotation.x = 0;
        op.legR.rotation.x = 0;
      }
    }
  }

  function setOperatorVisible(v) {
    operatorE.visible = v;
  }

  function setDirectFeedMode(isDirect) {
    d1.visible = !isDirect;
    d2RailGroup.visible = !isDirect;
  }

  tagInspectable(d1, 'D');
  tagInspectable(d2RailGroup, 'D');
  tagInspectable(eRoot, 'E');
  tagInspectable(railGroup, 'RAIL');
  return { root, d1, d2RailGroup, eRoot, railGroup, activeContainer, operatorE, updateVisuals, setOperatorVisible, setDirectFeedMode };
}

// ==================== ASSET 16: CARTON (OPEN WITH 4 OUTWARD FLAPS vs CLOSED WITH WHITE STRAPS & LABEL!) ====================
function createTobaccoCartonBox(closedWired = false) {
  const g = new THREE.Group();
  const L = 1.28, H = 0.88, W = 0.80;

  if (closedWired) {
    // Closed & Strapped Finished Carton (Asset 16 right!)
    const matArray = [
      MATS.cardboard, MATS.cardboard, MATS.cardboard, MATS.cardboard,
      MATS.cardboardLabeled, MATS.cardboardLabeled
    ];
    const box = new THREE.Mesh(new THREE.BoxGeometry(L, H, W), matArray);
    box.position.y = H / 2;
    box.castShadow = true;
    box.receiveShadow = true;
    g.add(box);

    // Crisp white polypropylene strapping cords + metal crimp buckles!
    for (const sx of [-0.34, 0.34]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.036, H + 0.03, W + 0.03), MATS.strapWhite);
      strap.position.set(sx, H / 2, 0);
      g.add(strap);
    }
    const crossStrap = new THREE.Mesh(new THREE.BoxGeometry(L + 0.03, H + 0.03, 0.036), MATS.strapWhite);
    crossStrap.position.y = H / 2;
    g.add(crossStrap);
  } else {
    // Open-Top Carton with Hollow Interior & 4 Outward-Folded Cardboard Flaps (Asset 16 left & middle!)
    const wallT = 0.035;
    const base = new THREE.Mesh(new THREE.BoxGeometry(L, wallT, W), MATS.cardboardDark);
    base.position.y = wallT / 2;
    const wallF = new THREE.Mesh(new THREE.BoxGeometry(L, H, wallT), MATS.cardboard);
    wallF.position.set(0, H / 2, W / 2 - wallT / 2);
    const wallB = wallF.clone();
    wallB.position.z = -W / 2 + wallT / 2;
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), MATS.cardboard);
    wallL.position.set(-L / 2 + wallT / 2, H / 2, 0);
    const wallR = wallL.clone();
    wallR.position.x = L / 2 - wallT / 2;
    wallF.castShadow = wallB.castShadow = wallL.castShadow = wallR.castShadow = true;
    g.add(base, wallF, wallB, wallL, wallR);

    // 4 Realistic Outward-Folded Cardboard Flaps at top rim!
    const flapF = new THREE.Mesh(new THREE.BoxGeometry(L - 0.02, 0.025, W * 0.45), MATS.cardboard);
    flapF.position.set(0, H + 0.08, W / 2 + W * 0.19);
    flapF.rotation.x = 0.45;
    const flapB = flapF.clone();
    flapB.position.z = -(W / 2 + W * 0.19);
    flapB.rotation.x = -0.45;
    const flapL = new THREE.Mesh(new THREE.BoxGeometry(W * 0.42, 0.025, W - 0.04), MATS.cardboard);
    flapL.position.set(-(L / 2 + W * 0.18), H + 0.08, 0);
    flapL.rotation.z = 0.45;
    const flapR = flapL.clone();
    flapR.position.x = L / 2 + W * 0.18;
    flapR.rotation.z = -0.45;
    g.add(flapF, flapB, flapL, flapR);
  }
  return g;
}

// ==================== ASSET 14 & 15: STATION F (DÉMÊLEUR & TRIAGE) + STATION G (DIVISEUR & DOUBLE PRESSE) ====================
export function createSortingStation() {
  const root = new THREE.Group();
  root.position.set(LAYOUT.stationF.x, 0.14, LAYOUT.stationF.z);

  // --- Asset 14: Tapered Pyramid Intake Hopper + Short Inclined Feeder into Singulator Drum ---
  const hopGeo = new THREE.CylinderGeometry(1.55, 0.65, 1.15, 4);
  hopGeo.rotateY(Math.PI / 4);
  const infeed = new THREE.Mesh(hopGeo, MATS.pressGrey);
  infeed.position.set(-12.2, 1.18, 0);
  infeed.castShadow = true;
  root.add(infeed);
  const infeedLeaves = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 1.6), MATS.goldLeaf);
  infeedLeaves.position.set(-12.2, 1.78, 0);
  root.add(infeedLeaves);
  for (const [lx, lz] of [[-12.9, -0.7], [-11.5, -0.7], [-12.9, 0.7], [-11.5, 0.7]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), MATS.steelDark);
    leg.position.set(lx, 0.57, lz);
    root.add(leg);
  }
  // Short inclined feeder chute from hopper into singulator drum
  const feeder = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 1.1), MATS.pressGrey);
  feeder.position.set(-10.4, 1.18, 0);
  feeder.rotation.z = 0.24;
  root.add(feeder);

  // Pitchfork worker
  const forkWorker = createWorker(0x526458, false, true);
  forkWorker.position.set(-13.8, 0, -2.0);
  forkWorker.rotation.y = 0.7;
  const forkProp = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.55, 6), MATS.wood);
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.4;
  const forkHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.48), MATS.steelGalv);
  forkHead.position.z = 1.25;
  const forkClump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), MATS.goldLeaf);
  forkClump.position.set(0, 0.15, 1.25);
  forkProp.add(handle, forkHead, forkClump);
  forkProp.position.set(0, -0.35, 0.15);
  forkWorker.userData.armR.add(forkProp);
  root.add(forkWorker);

  // Open Steel Box Frame Housing the Horizontal Perforated Singulator Drum (exact Asset 14!)
  const manualDrumFrame = new THREE.Group();
  root.add(manualDrumFrame);
  for (const [fx, fz] of [[-9.7, -1.2], [-5.1, -1.2], [-9.7, 1.2], [-5.1, 1.2]]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, 0.14), MATS.pressGrey);
    col.position.set(fx, 1.38, fz);
    manualDrumFrame.add(col);
  }
  for (const fz of [-1.2, 1.2]) {
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.14, 0.14), MATS.pressGrey);
    topRail.position.set(-7.4, 2.72, fz);
    manualDrumFrame.add(topRail);
  }

  // Spinning Perforated Cylindrical Metal Singulator Drum (Asset 14!)
  const drumGroup = new THREE.Group();
  drumGroup.position.set(-7.4, 1.72, 0);
  const drumCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 4.3, 20, 1, true), MATS.perfDrumMat);
  drumCyl.rotation.z = Math.PI / 2;
  drumGroup.add(drumCyl);
  for (const rx of [-2.05, 0, 2.05]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.045, 8, 20), MATS.steelLight);
    hoop.rotation.y = Math.PI / 2;
    hoop.position.x = rx;
    drumGroup.add(hoop);
  }
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.1, 0.22), MATS.steelGalv);
    bar.position.set(0, Math.sin(a) * 0.82, Math.cos(a) * 0.82);
    drumGroup.add(bar);
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), MATS.goldLeaf);
    leaf.position.set((p - 2.5) * 0.72, Math.sin(a) * 0.42, Math.cos(a) * 0.42);
    drumGroup.add(leaf);
  }
  manualDrumFrame.add(drumGroup);

  // Under-drum square dust bin & electric drive motor (Asset 14!)
  const dustBin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 1.45), MATS.pressGrey);
  dustBin.position.set(-7.4, 0.46, 0);
  const drumMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.52, 10), MATS.steelDark);
  drumMotor.rotation.z = Math.PI / 2;
  drumMotor.position.set(-8.6, 0.72, 0.92);
  manualDrumFrame.add(dustBin, drumMotor);

  const dustMotes = [];
  for (let i = 0; i < 10; i++) {
    const dm = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 5, 5),
      new THREE.MeshBasicMaterial({ color: 0xdcc79c, transparent: true, opacity: 0.6 })
    );
    dm.position.set(-8.8 + (i % 5) * 0.7, 0.7 + (i % 3) * 0.3, (i % 2 ? 0.45 : -0.45));
    manualDrumFrame.add(dm);
    dustMotes.push(dm);
  }

  // --- AUTOMATED AI SORTER MODULE: LeafSort Vision (https://avalet.github.io/leaf-sorter-web/) ---
  const leafSortGroup = new THREE.Group();
  leafSortGroup.visible = false;
  root.add(leafSortGroup);

  // Cleated slow singulator belt with silicone retard flap feeding the inspection belt
  const aiSingBase = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.38, 1.25), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.46, metalness: 0.55 }));
  aiSingBase.position.set(-7.2, 1.18, 0);
  const aiRetardFlap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.18), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.3, transparent: true, opacity: 0.78 }));
  aiRetardFlap.position.set(-5.05, 1.56, 0);
  leafSortGroup.add(aiSingBase, aiRetardFlap);

  // IR Break-Beam Sensor Pillars + Glowing Red Laser Beam (GPIO 17)
  const irMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  for (const lz of [-0.72, 0.72]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), MATS.steelDark);
    post.position.set(-2.9, 1.38, lz);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), irMat);
    eye.position.set(-2.9, 1.48, lz * 0.85);
    leafSortGroup.add(post, eye);
  }
  const irBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.24, 6), new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0.75 }));
  irBeam.rotation.x = Math.PI / 2;
  irBeam.position.set(-2.9, 1.48, 0);
  leafSortGroup.add(irBeam);

  // 5500K CRI-95+ COB LED Vision Lightbox Hood + Pi Camera Module 3 + White Flash Interior!
  const hoodMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.15 });
  const hoodDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.55 });
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 1.92), hoodDark);
  hoodTop.position.set(-1.1, 3.02, 0);
  const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.75, 0.16), hoodMat);
  hoodBack.position.set(-1.1, 2.1, -0.9);
  const hoodFrontArch = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.36, 0.14), hoodMat);
  hoodFrontArch.position.set(-1.1, 2.8, 0.9);
  for (const hx of [-2.44, 0.24]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.98, 1.92), hoodDark);
    leg.position.set(hx, 2.02, 0);
    leafSortGroup.add(leg);
  }
  const ledStripMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const ledStrip1 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 0.22), ledStripMat);
  ledStrip1.position.set(-1.1, 2.86, -0.46);
  const ledStrip2 = ledStrip1.clone();
  ledStrip2.position.z = 0.46;
  const flashPlaneMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.18, depthWrite: false });
  const flashPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.32), flashPlaneMat);
  flashPlane.rotation.x = -Math.PI / 2;
  flashPlane.position.set(-1.1, 1.24, 0);
  // Overhead Pi Camera Module 3 lens housing
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.42), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.38 }));
  camBody.position.set(-1.1, 2.74, 0);
  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 12), MATS.steelDark);
  camLens.position.set(-1.1, 2.58, 0);
  leafSortGroup.add(hoodTop, hoodBack, hoodFrontArch, ledStrip1, ledStrip2, flashPlane, camBody, camLens);

  // Raspberry Pi 5 controller box + blinking green/cyan status LEDs mounted on back of lightbox
  const piBox = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 0.26), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 }));
  piBox.position.set(-1.1, 2.42, 1.06);
  const piLed1Mat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const piLed2Mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const piLed1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), piLed1Mat);
  piLed1.position.set(-1.32, 2.56, 1.2);
  const piLed2 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), piLed2Mat);
  piLed2.position.set(-0.88, 2.56, 1.2);
  leafSortGroup.add(piBox, piLed1, piLed2);

  // 3 Animated MG996R Servo Diverter Gates + Side Chutes + Color-Coded Collection Crates (Lot 1 emerald, Lot 2 amber, Lot 3/Rejet slate-red)
  const servoGates = [];
  const gateSpecs = [
    { x: 2.2, color: 0x10b981, side: 1 },   // Lot 1 check/guide gate
    { x: 5.8, color: 0xf59e0b, side: 1 },   // Lot 2 diverter -> amber crate
    { x: 9.4, color: 0xef4444, side: -1 }   // Lot 3 / Trash diverter -> reject crate
  ];
  gateSpecs.forEach((gs, gi) => {
    const servoHousing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.38), MATS.steelDark);
    servoHousing.position.set(gs.x, 1.48, -gs.side * 0.88);
    leafSortGroup.add(servoHousing);

    const pivot = new THREE.Group();
    pivot.position.set(gs.x, 1.42, -gs.side * 0.68);
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.44, 0.1), new THREE.MeshStandardMaterial({ color: gs.color, roughness: 0.32, metalness: 0.22 }));
    paddle.position.set(0.75, 0, gs.side * 0.08);
    pivot.add(paddle);
    leafSortGroup.add(pivot);
    servoGates.push({ pivot, side: gs.side, phaseOffset: gi * 2.1 });

    // Side chute + color-coded bin for diverted leaves (Lot 2 & Reject)
    if (gi > 0) {
      const chute = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 1.25), MATS.steelGalv);
      chute.position.set(gs.x + 0.65, 0.86, gs.side * 1.15);
      chute.rotation.x = gs.side * 0.42;
      const crateMat = new THREE.MeshStandardMaterial({ color: gs.color, roughness: 0.52, metalness: 0.18 });
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.82, 1.02), crateMat);
      crate.position.set(gs.x + 0.65, 0.41, gs.side * 1.98);
      const crateFill = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.82), gi === 1 ? MATS.amberLeaf : MATS.trashLeaf);
      crateFill.position.set(gs.x + 0.65, 0.72, gs.side * 1.98);
      leafSortGroup.add(chute, crate, crateFill);
    }
  });

  // Long Waist-High Grey Steel Sorting Belt with Side Guide Rails & End Drive Motor (Asset 14!)
  const beltLen = 18.2;
  const beltX = 4.2;
  const sortFrame = new THREE.Mesh(new THREE.BoxGeometry(beltLen, 0.24, 1.45), MATS.pressGrey);
  sortFrame.position.set(beltX, 1.0, 0);
  sortFrame.castShadow = true;
  root.add(sortFrame);
  const sortSurf = new THREE.Mesh(new THREE.BoxGeometry(beltLen - 0.2, 0.06, 1.22), MATS.belt);
  sortSurf.position.set(beltX, 1.15, 0);
  const beltMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 10), MATS.steelGalv);
  beltMotor.rotation.x = Math.PI / 2;
  beltMotor.position.set(12.9, 0.98, 0.92);
  root.add(sortSurf, beltMotor);

  for (let lx = -4.2; lx <= 12.6; lx += 3.36) {
    for (const lz of [-0.62, 0.62]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), MATS.pressGrey);
      leg.position.set(lx, 0.5, lz);
      root.add(leg);
    }
  }

  // Real photorealistic golden tobacco leaves flowing along sorting belt F!
  const sortLeafGeo = new THREE.PlaneGeometry(0.48, 0.72);
  const beltLeaves = [];
  for (let i = 0; i < 26; i++) {
    const type = i % 9 === 0 ? 'trash' : (i % 4 === 0 ? 'lot2' : 'lot1');
    const mat = type === 'lot1' ? MATS.leafCardGold : (type === 'lot2' ? MATS.amberLeaf : MATS.trashLeaf);
    const m = type === 'lot1'
      ? new THREE.Mesh(sortLeafGeo, mat)
      : new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), mat);
    if (type === 'lot1') m.rotation.set(-Math.PI / 2, i * 0.85, 0);
    else m.scale.set(1.2, 0.32, 0.9);
    m.position.set(-4.6 + (i / 26) * 17.6, 1.21, ((i * 7) % 5 - 2) * 0.19);
    root.add(m);
    beltLeaves.push({ mesh: m, t: i / 26, type });
  }

  // Standing Sorters in Asset 9 coveralls + Open-Flap Asset 16 Lot 2 Cartons!
  const sorters = [];
  const lot2Boxes = [];
  const shirtColors = [0x586b5c, 0x4f6069, 0x5c6858, 0x53626d, 0x5e695a];
  for (let i = 0; i < 5; i++) {
    const sx = -1.8 + i * 3.1;
    const side = i % 2 === 0 ? -1 : 1;
    const w = createWorker(shirtColors[i % shirtColors.length], false, true);
    w.position.set(sx, 0, side * 1.18);
    w.rotation.y = side < 0 ? 0 : Math.PI;
    w.userData.homePos = w.position.clone();
    w.userData.homeRot = w.rotation.y;
    root.add(w);
    sorters.push(w);

    const box2 = new THREE.Group();
    box2.position.set(sx + 1.05, 0, side * 1.62);
    const ctn = createTobaccoCartonBox(false);
    ctn.scale.set(0.92, 0.92, 0.92);
    const fill2 = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.72, 0.64), MATS.amberLeaf);
    fill2.position.y = 0.38;
    box2.add(ctn, fill2);
    box2.userData = { fill2 };
    root.add(box2);
    lot2Boxes.push(box2);
  }

  const floorTrash = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), MATS.trashLeaf);
  floorTrash.scale.set(1.6, 0.25, 1.1);
  floorTrash.position.set(3.2, 0.1, -1.65);
  root.add(floorTrash);

  const trashBox = new THREE.Group();
  trashBox.position.set(6.8, 0, -2.75);
  const tWalls = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.86, 0.85), MATS.steelDark);
  tWalls.position.y = 0.43;
  const tFill = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.72, 0.72), MATS.trashLeaf);
  tFill.position.y = 0.44;
  trashBox.add(tWalls, tFill);
  root.add(trashBox);

  // --- ASSET 15: STATION G — INCLINED ELEVATOR + GALVANIZED Y-CHUTE + DUAL H-FRAME HYDRAULIC PRESSES ---
  const gStation = new THREE.Group();
  gStation.position.set(13.2, 0, 0);
  root.add(gStation);

  const elevPivot = new THREE.Group();
  elevPivot.position.set(0, 1.15, 0);
  elevPivot.rotation.z = 0.44;
  const elevFrame = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.24, 1.15), MATS.pressGrey);
  elevFrame.position.set(2.35, 0, 0);
  const elevBelt = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.06, 0.92), MATS.belt);
  elevBelt.position.set(2.35, 0.15, 0);
  elevPivot.add(elevFrame, elevBelt);

  const elevLeaves = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(sortLeafGeo, MATS.leafCardGold);
    m.rotation.set(-Math.PI / 2, i * 0.7, 0);
    m.position.set(0.3 + (i / 9) * 4.2, 0.21, (i % 2 ? 0.16 : -0.16));
    elevPivot.add(m);
    elevLeaves.push({ mesh: m, t: i / 9 });
  }
  gStation.add(elevPivot);

  // Galvanized Y-Shaped Diverter Chute with Exterior Lever (exact Asset 15!)
  const chuteTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 1.05), MATS.steelGalv);
  chuteTop.position.set(5.15, 3.25, 0);
  const legN = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 0.65), MATS.steelGalv);
  legN.position.set(5.35, 2.55, -0.78);
  legN.rotation.x = 0.55;
  const legS = legN.clone();
  legS.position.z = 0.78;
  legS.rotation.x = -0.55;
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.08), MATS.jcbYellow);
  flap.position.set(4.6, 2.95, 0);
  gStation.add(chuteTop, legN, legS, flap);

  // Dual Heavy Grey-Steel H-Frame Hydraulic Carton Presses (exact Asset 15!)
  const presses = [];
  for (let b = 0; b < 2; b++) {
    const bz = b === 0 ? -1.62 : 1.62;
    const pGroup = new THREE.Group();
    pGroup.position.set(5.65, 0, bz);

    // Base plinth + twin H-frame side columns + top crosshead + vertical hydraulic cylinder
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.25), MATS.pressGrey);
    plinth.position.y = 0.07;
    for (const [cx, cz] of [[-0.8, -0.52], [0.8, -0.52], [-0.8, 0.52], [0.8, 0.52]]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.35, 0.16), MATS.pressGrey);
      col.position.set(cx, 1.74, cz);
      pGroup.add(col);
    }
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.34, 1.26), MATS.pressGrey);
    topBeam.position.y = 3.45;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.15, 12), MATS.steelGalv);
    cyl.position.y = 4.05;
    // Side electrical control panel box with red/green pushbuttons (Asset 15!)
    const ctrlBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.34), MATS.steelLight);
    ctrlBox.position.set(0.98, 1.65, 0);
    // Side hydraulic power pack
    const hydUnit = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 0.52), MATS.steelDark);
    hydUnit.position.set(-1.18, 0.35, 0);
    pGroup.add(plinth, topBeam, cyl, ctrlBox, hydUnit);

    // Descending Chrome Piston Rod + Thick Bright-Yellow Flat Pressing Platen!
    const platenGroup = new THREE.Group();
    platenGroup.position.y = 2.75;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.55, 10), MATS.steelLight);
    rod.position.y = 0.78;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.18, 0.74), MATS.jcbYellow);
    platenGroup.add(rod, plate);
    pGroup.add(platenGroup);

    // Open-flap Asset 16 carton inside press!
    const boxOuter = createTobaccoCartonBox(false);
    boxOuter.position.y = 0.14;
    const boxFill = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.86, 0.72), MATS.goldLeaf);
    boxFill.position.y = 0.56;
    pGroup.add(boxOuter, boxFill);

    gStation.add(pGroup);
    presses.push({ group: pGroup, platenGroup, boxFill, boxOuter });
  }

  // Stack of Closed, White-Strapped & Labeled Lot 1 Cartons (exact Asset 16 right!)
  const balePallet = new THREE.Group();
  balePallet.position.set(8.2, 0, -0.35);
  const finishedBales = [];
  for (let i = 0; i < 16; i++) {
    const bale = createTobaccoCartonBox(true);
    const col = i % 2;
    const row = Math.floor(i / 2) % 4;
    const layer = Math.floor(i / 8);
    bale.position.set(col * 1.38, layer * 0.90, (row - 1.5) * 0.88);
    bale.visible = false;
    balePallet.add(bale);
    finishedBales.push(bale);
  }
  gStation.add(balePallet);

  let currentSortingMode = 'manual';
  let feederAllowed = true;

  function setSorterCount(count) {
    const isManual = currentSortingMode !== 'leafsort_ai';
    sorters.forEach((s, i) => {
      s.visible = i < count;
      lot2Boxes[i].visible = isManual && i < count;
    });
  }

  function setFeederVisible(v) {
    feederAllowed = v;
    forkWorker.visible = v;
  }

  function setSortingMode(mode) {
    currentSortingMode = mode || 'manual';
    const isAI = currentSortingMode === 'leafsort_ai';
    manualDrumFrame.visible = !isAI;
    leafSortGroup.visible = isAI;
    lot2Boxes.forEach(b => { if (isAI) b.visible = false; });
    floorTrash.visible = !isAI;
    trashBox.visible = !isAI;
  }

  function updateVisuals(dt, active, beltSpeed, activeBoxIdx, gFill0, gFill1, pressPos0, pressPos1, lot2Ratio, floorTrashAmt, finishedCount, presserWorkerIdx, pressAction, sortingMode = currentSortingMode) {
    const isAI = sortingMode === 'leafsort_ai';
    if (isAI) {
      const tAi = performance.now() * 0.004;
      const strobe = active && Math.sin(tAi * 3.1) > 0.72;
      flashPlaneMat.opacity = strobe ? 0.62 : 0.14;
      piLed1Mat.color.setHex(Math.sin(tAi * 5.0) > 0 ? 0x22c55e : 0x15803d);
      piLed2Mat.color.setHex(active ? (strobe ? 0xe0f2fe : 0x38bdf8) : 0x64748b);
      servoGates.forEach((g, idx) => {
        if (!active || idx === 0) {
          g.pivot.rotation.y = 0;
          return;
        }
        const wave = Math.sin(tAi * (1.25 + idx * 0.35) + g.phaseOffset);
        const openAmt = wave > 0.35 ? Math.min(1, (wave - 0.35) / 0.25) : 0;
        // Sweep ACROSS the belt toward +g.side chute (negative rotation.y swings +X paddle toward +Z!)
        g.pivot.rotation.y = -g.side * openAmt * 0.85;
      });
    }
    if (active && !isAI) {
      drumGroup.rotation.x += dt * 3.8 * beltSpeed;
      dustMotes.forEach(m => {
        m.visible = true;
        m.position.y = 0.55 + ((m.position.y - 0.55 - dt * 0.55 + 1.1) % 1.1);
      });
    } else {
      dustMotes.forEach(m => { m.visible = false; });
    }

    beltLeaves.forEach(item => {
      if (active) {
        item.t = (item.t + dt * 0.16 * beltSpeed) % 1;
        const picked = (item.type !== 'lot1' && item.t > 0.58);
        item.mesh.visible = !picked;
        item.mesh.position.x = -4.6 + item.t * 17.6;
      } else {
        item.mesh.visible = false;
      }
    });

    elevLeaves.forEach(item => {
      if (active) {
        item.t = (item.t + dt * 0.36 * beltSpeed) % 1;
        item.mesh.position.x = 0.3 + item.t * 4.2;
        item.mesh.visible = true;
      } else {
        item.mesh.visible = false;
      }
    });

    flap.rotation.x = activeBoxIdx === 0 ? -0.45 : 0.45;

    const fills = [gFill0, gFill1];
    const pPos = [pressPos0, pressPos1];
    presses.forEach((pr, idx) => {
      const f = Math.max(0.03, Math.min(1.22, fills[idx]));
      pr.boxFill.visible = fills[idx] > 0.02;
      pr.boxFill.scale.y = f;
      pr.boxFill.position.y = 0.18 + f * 0.44;
      pr.platenGroup.position.y = 2.75 - pPos[idx] * 1.92;
    });

    lot2Boxes.forEach(b => {
      const s = 0.15 + Math.min(1, lot2Ratio) * 0.85;
      b.userData.fill2.scale.y = s;
      b.userData.fill2.position.y = 0.08 + s * 0.36;
    });

    floorTrash.visible = floorTrashAmt > 0.05;
    floorTrash.scale.set(0.7 + floorTrashAmt * 1.2, 0.15 + floorTrashAmt * 0.2, 0.7 + floorTrashAmt * 0.9);

    const visBales = Math.min(finishedBales.length, finishedCount);
    finishedBales.forEach((b, i) => { b.visible = i < visBales; });

    const tNow = performance.now() * 0.004;
    if (active) {
      forkWorker.userData.torso.rotation.y = Math.sin(tNow) * 0.48;
      forkWorker.userData.armR.rotation.x = -0.6 + Math.sin(tNow) * 0.55;
      forkWorker.userData.armL.rotation.x = -0.45 + Math.sin(tNow) * 0.4;
      forkClump.visible = Math.sin(tNow) > -0.2;
    }

    sorters.forEach((s, i) => {
      if (!s.visible) return;
      if (i === presserWorkerIdx && pressAction > 0) {
        const targetPos = new THREE.Vector3(17.1, 0, activeBoxIdx === 0 ? -1.55 : 1.55);
        s.position.lerp(targetPos, Math.min(1, dt * 5));
        s.rotation.y = Math.PI / 2;
        s.userData.armR.rotation.x = -1.1 + Math.sin(tNow * 2.5) * 0.35;
        s.userData.armL.rotation.x = -0.8;
      } else {
        s.position.lerp(s.userData.homePos, Math.min(1, dt * 5));
        s.rotation.y = s.userData.homeRot;
        if (active) {
          s.userData.armL.rotation.x = -0.85 + Math.sin(tNow * 1.6 + i * 1.4) * 0.35;
          s.userData.armR.rotation.x = -0.85 + Math.cos(tNow * 1.6 + i * 1.4) * 0.35;
          s.userData.torso.rotation.y = Math.sin(tNow * 0.9 + i) * 0.25;
        }
      }
    });
  }

  root.scale.set(0.72, 0.88, 0.84);
  tagInspectable(root, 'F');
  tagInspectable(gStation, 'G');
  return { root, setSorterCount, setFeederVisible, setSortingMode, updateVisuals };
}

// ==================== ASSET 1: HARVESTER (RED RIMS, A-FRAME TRUSSES, 3 DRUMS, TAPERED HOPPER, WIRE CAGE) ====================
export function createItalianHarvester() {
  const root = new THREE.Group();

  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 5.8), MATS.harvRed);
  deck.position.set(0, 1.48, -0.25);
  deck.castShadow = true;
  root.add(deck);

  // Front operator platform + steering wheel + amber beacon + tubular red safety railing (Asset 1!)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.26, 1.45), MATS.harvRed);
  nose.position.set(-0.9, 1.65, -2.55);
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.85, 8), MATS.steelDark);
  steerCol.position.set(-1.35, 2.08, -2.45);
  steerCol.rotation.x = 0.25;
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 6, 14), MATS.steelDark);
  steerWheel.position.set(-1.35, 2.52, -2.35);
  steerWheel.rotation.x = Math.PI / 2.4;
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 10), MATS.beaconAmber);
  beacon.position.set(-1.95, 1.9, -2.65);
  const harvBeaconGlow = makeGlowHalo(GLOW_TEX.amber, 1.35);
  harvBeaconGlow.position.set(-1.95, 1.98, -2.65);
  addVehicleGroundShadow(root, 6.2, 8.2, 0.2);
  root.add(nose, steerCol, steerWheel, beacon, harvBeaconGlow);

  // Front red engine cowling with black radiator grille + round black air cleaner + vertical silver exhaust!
  const engineHood = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.96, 1.55), MATS.harvRed);
  engineHood.position.set(-0.25, 2.05, -1.55);
  engineHood.castShadow = true;
  const radGrille = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 0.08), MATS.steelDark);
  radGrille.position.set(-0.25, 2.02, -2.32);
  const airFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.5, 10), MATS.steelDark);
  airFilter.rotation.z = Math.PI / 2;
  airFilter.position.set(-0.25, 2.66, -1.45);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 1.65, 10), MATS.steelLight);
  exhaust.position.set(-0.98, 3.08, -1.75);
  const exhaustTip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.3, 8), MATS.steelDark);
  exhaustTip.position.set(-0.98, 3.98, -1.68);
  exhaustTip.rotation.x = 0.35;
  root.add(engineHood, radGrille, airFilter, exhaust, exhaustTip);

  // Front tubular red safety rail
  for (const [rx, ry, rz, rw, rh, rd] of [
    [-1.1, 2.55, -2.95, 2.4, 0.06, 0.06],
    [-1.1, 2.05, -2.95, 2.4, 0.06, 0.06],
    [-2.28, 2.08, -2.95, 0.06, 0.98, 0.06],
    [0.08, 2.08, -2.95, 0.06, 0.98, 0.06]
  ]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), MATS.harvRed);
    r.position.set(rx, ry, rz);
    root.add(r);
  }

  // 3 Vertical Black Cleated Belts + 3 Huge Red Cylindrical Top Drum Housings + Yellow PTO Shafts + Diagonal Red A-Frame Struts!
  const drumXs = [-1.55, 0.0, 1.55];
  drumXs.forEach(dx => {
    for (const sx of [-0.44, 0.44]) {
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, 0.32), MATS.harvRed);
      upright.position.set(dx + sx, 2.55, -0.25);
      upright.castShadow = true;
      root.add(upright);
    }
    // Diagonal structural A-frame strut (exact Asset 1 look!)
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 0.14), MATS.harvRed);
    strut.position.set(dx, 2.48, -0.82);
    strut.rotation.x = 0.35;
    root.add(strut);

    const vBelt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.55, 0.16), MATS.belt);
    vBelt.position.set(dx, 2.45, -0.25);
    vBelt.rotation.x = 0.08;
    root.add(vBelt);
    // Horizontal belt cleats
    for (let cy = 1.35; cy <= 3.45; cy += 0.35) {
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.04, 0.22), MATS.steelDark);
      cleat.position.set(dx, cy, -0.25);
      root.add(cleat);
    }

    const drumHood = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.86, 16), MATS.harvRed);
    drumHood.rotation.z = Math.PI / 2;
    drumHood.position.set(dx, 3.78, -0.15);
    drumHood.castShadow = true;
    root.add(drumHood);
  });

  // Two bright YELLOW horizontal PTO drive shafts connecting all 3 red cylindrical drums!
  for (const sy of [3.78, 3.15]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 3.75, 10), MATS.yellowShaft);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0, sy, -0.15);
    root.add(shaft);
  }

  // 4 Big Lugged Agricultural Wheels with RED RIMS (exact Asset 1!)
  const wheels = [];
  for (const [wx, wz, r] of [[-2.15, -2.05, 0.66], [2.15, -2.05, 0.66], [-2.15, 2.0, 0.78], [2.15, 2.0, 0.78]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.3, 0.28), MATS.harvRed);
    leg.position.set(wx, 1.05, wz);
    root.add(leg);

    const wGroup = createLuggedWheel(r, 0.42, MATS.harvRed, MATS.steelDark, 14);
    wGroup.position.set(wx, r, wz);
    root.add(wGroup);
    wheels.push(wGroup);
  }

  // Dynamic 3–7 Seated Manual Pickers on Hanging Galvanized Footrest Platforms (exact Asset 1!)
  const pickerSlots = [
    [-1.85, 0.52, -1.55], [1.85, 0.52, -1.55],
    [-1.85, 0.52, -0.15], [1.85, 0.52, -0.15],
    [0.0,   0.52, -1.15],
    [-1.85, 0.52,  1.1],  [1.85, 0.52,  1.1]
  ];
  const pickers = [];
  const pickerColors = [0x586b5c, 0x4f6069, 0x62705d, 0x526573, 0x5d6a5a, 0x4b5c66, 0x596b5e];
  pickerSlots.forEach(([px, py, pz], idx) => {
    const holder = new THREE.Group();
    const footrest = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.9), MATS.steelGalv);
    footrest.position.set(px, py - 0.05, pz);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.46), MATS.steelDark);
    seat.position.set(px, py + 0.22, pz);
    const w = createWorker(pickerColors[idx % pickerColors.length], true, true);
    w.position.set(px, py, pz);
    w.rotation.y = px < 0 ? Math.PI / 2 : (px > 0 ? -Math.PI / 2 : 0);
    holder.add(footrest, seat, w);
    holder.userData = { worker: w };
    root.add(holder);
    pickers.push(holder);
  });

  // Rear Galvanized Wire-Mesh Collecting Cage + Tapered Red Trapezoid Lower Hopper (exact Asset 1!)
  const binPivot = new THREE.Group();
  binPivot.position.set(0, 1.5, 0.5);
  root.add(binPivot);

  const cageW = 4.3, cageH = 2.6, cageD = 3.1;
  const hopperGeo = new THREE.CylinderGeometry(2.65, 1.75, 0.85, 4);
  hopperGeo.rotateY(Math.PI / 4);
  const lowerBin = new THREE.Mesh(hopperGeo, MATS.harvRed);
  lowerBin.scale.set(1.12, 1.0, 0.82);
  lowerBin.position.set(0, 0.42, cageD / 2);
  lowerBin.castShadow = true;
  binPivot.add(lowerBin);

  const upperCage = new THREE.Mesh(new THREE.BoxGeometry(cageW, cageH - 0.75, cageD), MATS.wireMesh);
  upperCage.position.set(0, 0.85 + (cageH - 0.75) / 2, cageD / 2);
  binPivot.add(upperCage);

  for (const [fx, fy, fz, fw, fh, fd] of [
    [0, cageH + 0.08, 0.04, cageW, 0.09, 0.09],
    [0, cageH + 0.08, cageD - 0.04, cageW, 0.09, 0.09],
    [-cageW / 2, cageH + 0.08, cageD / 2, 0.09, 0.09, cageD],
    [cageW / 2, cageH + 0.08, cageD / 2, 0.09, 0.09, cageD],
    [-cageW / 2, cageH / 2 + 0.35, cageD - 0.04, 0.09, cageH - 0.5, 0.09],
    [cageW / 2, cageH / 2 + 0.35, cageD - 0.04, 0.09, cageH - 0.5, 0.09]
  ]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fd), MATS.steelLight);
    bar.position.set(fx, fy, fz);
    binPivot.add(bar);
  }

  const binFill = new THREE.Mesh(new THREE.BoxGeometry(cageW - 0.24, cageH - 0.25, cageD - 0.24), MATS.greenLeaf);
  binFill.position.set(0, 1.35, cageD / 2);
  binPivot.add(binFill);

  function setPickerCount(count) {
    pickers.forEach((p, i) => { p.visible = i < count; });
  }

  function updateVisuals(dt, movingSpeed, fillRatio, dumpAngle) {
    wheels.forEach(w => { w.rotation.x -= dt * movingSpeed * 1.4; });
    const t = performance.now() * 0.005;
    harvBeaconGlow.material.opacity = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.4), 2);
    pickers.forEach((p, i) => {
      if (!p.visible) return;
      const u = p.userData.worker.userData;
      if (movingSpeed > 0.05) {
        u.armL.rotation.x = -0.7 + Math.sin(t + i * 1.2) * 0.45;
        u.armR.rotation.x = -0.7 + Math.cos(t + i * 1.2) * 0.45;
      }
    });
    const r = Math.max(0.02, Math.min(1, fillRatio));
    binFill.visible = fillRatio > 0.01;
    binFill.scale.y = r;
    binFill.position.y = 0.22 + r * (cageH - 0.28) * 0.5;
    binPivot.rotation.x = dumpAngle;
  }

  root.scale.setScalar(0.76);
  setPickerCount(5);
  tagInspectable(root, 'HARVESTER');
  return { root, setPickerCount, updateVisuals };
}

// ==================== ASSET 4: CASE IH 7230 TRACTOR + BENNE GODIOT (LUGGED TIRES, SUITCASE WEIGHTS, CORRUGATED RÉHAUSSES) ====================
export function createTractorBenne(modelCode = '7230') {
  const root = new THREE.Group();

  const tractor = new THREE.Group();
  tractor.position.set(0, 0, 3.15);
  root.add(tractor);

  const lowerChassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 3.6), MATS.steelDark);
  lowerChassis.position.set(0, 1.05, 0.55);
  tractor.add(lowerChassis);

  // Front suitcase weight rack stack (Asset 4!)
  for (let w = -3; w <= 3; w++) {
    const wt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.52), MATS.steelDark);
    wt.position.set(w * 0.17, 1.06, 2.65);
    tractor.add(wt);
  }

  const hoodRed = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 2.55), MATS.caseRed);
  hoodRed.position.set(0, 2.02, 1.15);
  hoodRed.castShadow = true;
  tractor.add(hoodRed);

  const decalMat = new THREE.MeshStandardMaterial({
    map: modelCode === '7220' ? TEX.case7220 : TEX.case7230,
    roughness: 0.36
  });
  const sideDecalL = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.36), decalMat);
  sideDecalL.rotation.y = -Math.PI / 2;
  sideDecalL.position.set(-0.7, 1.62, 1.15);
  const sideDecalR = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.36), decalMat);
  sideDecalR.rotation.y = Math.PI / 2;
  sideDecalR.position.set(0.7, 1.62, 1.15);
  const hoodLower = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.58, 2.48), MATS.steelDark);
  hoodLower.position.set(0, 1.54, 1.15);
  tractor.add(hoodLower, sideDecalL, sideDecalR);

  const noseSilver = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.96, 0.24), MATS.caseSilver);
  noseSilver.position.set(0, 1.62, 2.42);
  noseSilver.rotation.x = 0.14;
  const grilleDark = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.26), MATS.steelDark);
  grilleDark.position.set(0, 1.48, 2.45);
  grilleDark.rotation.x = 0.14;
  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.26), MATS.whiteTank);
  lightBar.position.set(0, 1.94, 2.44);
  tractor.add(noseSilver, grilleDark, lightBar);

  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.64, 1.48, 1.68), MATS.glass);
  cabGlass.position.set(0, 2.42, -0.78);
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.18, 1.88), MATS.caseRed);
  cabRoof.position.set(0, 3.24, -0.78);
  cabRoof.castShadow = true;
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.22, 8), MATS.beaconAmber);
  beacon.position.set(-0.85, 3.45, -1.62);
  const trBeaconGlow = makeGlowHalo(GLOW_TEX.amber, 1.15);
  trBeaconGlow.position.set(-0.85, 3.52, -1.62);
  const hlL = makeGlowHalo(GLOW_TEX.headlight, 0.85);
  hlL.position.set(-0.48, 1.94, 2.62);
  const hlR = makeGlowHalo(GLOW_TEX.headlight, 0.85);
  hlR.position.set(0.48, 1.94, 2.62);
  addVehicleGroundShadow(tractor, 3.4, 5.2, 0.4);
  tractor.add(cabGlass, cabRoof, beacon, trBeaconGlow, hlL, hlR);

  for (const [cx, cz] of [[-0.81, -1.6], [0.81, -1.6], [-0.81, 0.04], [0.81, 0.04]]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.52, 0.09), MATS.steelDark);
    pillar.position.set(cx, 2.42, cz);
    tractor.add(pillar);
  }
  // Cab side mirrors on arms
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.04), MATS.steelDark);
    arm.position.set(sx * 1.02, 2.88, -0.05);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.16), MATS.steelDark);
    mir.position.set(sx * 1.24, 2.78, -0.05);
    tractor.add(arm, mir);
  }

  // Iconic Vertical Chrome Perforated Exhaust Muffler Stack
  const exhaustStack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.72, 12), MATS.exhaustChrome);
  exhaustStack.position.set(-0.86, 2.48, 0.12);
  const exhaustTop = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.36, 10), MATS.steelDark);
  exhaustTop.position.set(-0.86, 3.48, 0.12);
  tractor.add(exhaustStack, exhaustTop);

  for (const fx of [-1.18, 1.18]) {
    const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 1.45), MATS.caseRed);
    rearFender.position.set(fx, 2.02, -0.92);
    const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 1.05), MATS.steelDark);
    frontFender.position.set(fx * 0.9, 1.48, 1.68);
    tractor.add(rearFender, frontFender);
  }

  const driver = createWorker(0x3b5978, true, true);
  driver.position.set(0, 1.68, -0.82);
  tractor.add(driver);

  // Chunky Lugged Case IH Tires with SILVER Rims (Asset 4!)
  const wheels = [];
  const addW = (r, w, x, y, z, parent, rimMat, hubMat) => {
    const wg = createLuggedWheel(r, w, rimMat, hubMat, 14);
    wg.position.set(x, y, z);
    parent.add(wg);
    wheels.push(wg);
  };
  addW(0.96, 0.56, -1.16, 0.96, -0.85, tractor, MATS.caseSilver, MATS.steelDark);
  addW(0.96, 0.56,  1.16, 0.96, -0.85, tractor, MATS.caseSilver, MATS.steelDark);
  addW(0.68, 0.44, -1.04, 0.68,  1.68, tractor, MATS.caseSilver, MATS.steelDark);
  addW(0.68, 0.44,  1.04, 0.68,  1.68, tractor, MATS.caseSilver, MATS.steelDark);

  // Articulated Drawbar Clevis & Vertical Steel Hitch Pin behind rear axle (z = +1.35)
  const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.36), MATS.steelDark);
  clevis.position.set(0, 0.78, 1.48);
  root.add(clevis);

  const hitchPivot = new THREE.Group();
  hitchPivot.position.set(0, 0, 1.35);
  root.add(hitchPivot);

  const hitchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 10), MATS.steelLight);
  hitchPin.position.set(0, 0.82, 0);
  const hitchRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), MATS.godiotRed);
  hitchRing.rotation.x = Math.PI / 2;
  hitchRing.position.set(0, 0.78, -0.02);
  const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 2.05), MATS.godiotRed);
  hitch.position.set(0, 0.78, -0.98);
  // Hydraulic brake/tipping hose loop over the articulated hitch
  const hoseLoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 12, Math.PI), MATS.steelDark);
  hoseLoop.rotation.y = Math.PI / 2;
  hoseLoop.position.set(0.14, 0.92, -0.35);
  hitchPivot.add(hitchPin, hitchRing, hitch, hoseLoop);

  // --- BENNE GODIOT (EXACT ASSET 4 DETAILS — articulated around hitchPivot!) ---
  const trailer = new THREE.Group();
  trailer.position.set(0, 0, -4.1); // 1.35 - 4.10 = -2.75 in root space when straight!
  hitchPivot.add(trailer);

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.3, 5.2), MATS.godiotRed);
  chassis.position.y = 0.88;
  addVehicleGroundShadow(trailer, 3.5, 6.4, 0);
  trailer.add(chassis);

  for (const tz of [-1.25, 0.35]) {
    addW(0.62, 0.44, -1.12, 0.62, tz, trailer, MATS.caseSilver, MATS.godiotRed);
    addW(0.62, 0.44,  1.12, 0.62, tz, trailer, MATS.caseSilver, MATS.godiotRed);
  }

  const bedPivot = new THREE.Group();
  bedPivot.position.set(0, 1.04, -2.55);
  trailer.add(bedPivot);

  const bedL = 5.35, bedW = 2.38, wallT = 0.08, redT = 0.07;
  // Open-top hollow Benne Godiot bed floor (dark weathered steel interior visible when empty!)
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(bedW, 0.12, bedL), MATS.steelDark);
  bedFloor.position.set(0, 0.06, bedL / 2);
  bedFloor.receiveShadow = true;
  bedPivot.add(bedFloor);

  // Lower Teal-Blue Hollow Side Walls + Front Headboard (open top!)
  for (const side of [-1, 1]) {
    const blueSide = new THREE.Mesh(new THREE.BoxGeometry(wallT, 1.02, bedL), MATS.godiotBlue);
    blueSide.position.set(side * (bedW / 2 - wallT / 2), 0.51, bedL / 2);
    blueSide.castShadow = true;
    blueSide.receiveShadow = true;
    bedPivot.add(blueSide);
  }
  const blueFront = new THREE.Mesh(new THREE.BoxGeometry(bedW, 1.02, wallT), MATS.godiotBlue);
  blueFront.position.set(0, 0.51, bedL - wallT / 2);
  blueFront.castShadow = true;
  bedPivot.add(blueFront);

  // Vertical structural ribs on teal-blue lower body
  for (let rz = 0.55; rz < bedL - 0.3; rz += 0.82) {
    for (const sx of [-bedW / 2 - 0.03, bedW / 2 + 0.03]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.02, 0.09), MATS.godiotBlue);
      rib.position.set(sx, 0.51, rz);
      bedPivot.add(rib);
    }
  }

  const godiotMat = new THREE.MeshStandardMaterial({ map: TEX.godiotLogo, roughness: 0.38 });
  for (const side of [-1, 1]) {
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.28), godiotMat);
    badge.position.set(side * (bedW / 2 + 0.045), 0.62, 3.6);
    badge.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    bedPivot.add(badge);
  }

  // Upper Bright Red-Orange Hollow Corrugated Réhausses (open top so green tobacco is clearly visible!)
  for (const side of [-1, 1]) {
    const redSide = new THREE.Mesh(new THREE.BoxGeometry(redT, 0.94, bedL - 0.02), MATS.godiotRed);
    redSide.position.set(side * (bedW / 2 - redT / 2 - 0.01), 1.02 + 0.47, bedL / 2);
    redSide.castShadow = true;
    redSide.receiveShadow = true;
    bedPivot.add(redSide);

    // Top folded steel rim lip
    const rimSide = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, bedL), MATS.godiotRed);
    rimSide.position.set(side * (bedW / 2 - 0.04), 1.96, bedL / 2);
    bedPivot.add(rimSide);
  }
  const redFront = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.02, 0.94, redT), MATS.godiotRed);
  redFront.position.set(0, 1.02 + 0.47, bedL - redT / 2 - 0.01);
  redFront.castShadow = true;
  const rimFront = new THREE.Mesh(new THREE.BoxGeometry(bedW, 0.06, 0.11), MATS.godiotRed);
  rimFront.position.set(0, 1.96, bedL - 0.04);
  bedPivot.add(redFront, rimFront);

  // Hinged Rear Hydraulic Tailgate (lower teal-blue + upper red réhausse — swings open when dumping!)
  const tailgatePivot = new THREE.Group();
  tailgatePivot.position.set(0, 1.96, 0.04);
  bedPivot.add(tailgatePivot);
  const blueRear = new THREE.Mesh(new THREE.BoxGeometry(bedW, 1.02, wallT), MATS.godiotBlue);
  blueRear.position.set(0, -1.45, 0);
  blueRear.castShadow = true;
  const redRear = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.02, 0.94, redT), MATS.godiotRed);
  redRear.position.set(0, -0.47, 0);
  redRear.castShadow = true;
  tailgatePivot.add(blueRear, redRear);

  for (const ry of [1.22, 1.5, 1.78]) {
    for (const side of [-1, 1]) {
      const hRib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, bedL), MATS.godiotRed);
      hRib.position.set(side * (bedW / 2 + 0.01), ry, bedL / 2);
      bedPivot.add(hRib);
    }
  }

  // Rear diagonal red hydraulic tailgate arm + angled hydraulic piston cylinder (Asset 4!)
  for (const side of [-1, 1]) {
    const tailArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 2.2), MATS.godiotRed);
    tailArm.position.set(side * (bedW / 2 + 0.04), 0.72, 1.1);
    tailArm.rotation.x = -0.15;
    const tailCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 7), MATS.steelLight);
    tailCyl.position.set(side * (bedW / 2 + 0.06), 0.48, 1.65);
    tailCyl.rotation.x = 0.55;
    bedPivot.add(tailArm, tailCyl);
  }

  // Lush Green Virginia Tobacco Load inside Benne (packed base + heaped leaf mound + cutout leaves!)
  const loadGroup = new THREE.Group();
  bedPivot.add(loadGroup);

  const loadBase = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.20, 1.78, bedL - 0.24), MATS.greenLeaf);
  loadBase.position.set(0, 0.89, bedL / 2);
  loadBase.castShadow = true;
  loadBase.receiveShadow = true;
  loadGroup.add(loadBase);

  const loadCrown = new THREE.Group();
  loadGroup.add(loadCrown);

  // Main heaped dome crest
  const mainMound = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), MATS.greenLeaf);
  mainMound.scale.set((bedW - 0.26) * 0.52, 0.46, (bedL - 0.34) * 0.50);
  mainMound.position.set(0, 0, bedL / 2);
  mainMound.castShadow = true;
  loadCrown.add(mainMound);

  // Secondary organic heaped leaf billows along the trailer bed
  const lumpSpecs = [
    [-0.42, 0.06, 1.15, 0.62, 0.30, 0.88],
    [ 0.38, 0.05, 1.45, 0.60, 0.28, 0.84],
    [-0.28, 0.12, 2.45, 0.72, 0.38, 0.98],
    [ 0.36, 0.10, 2.85, 0.68, 0.36, 0.94],
    [-0.35, 0.07, 3.85, 0.64, 0.32, 0.88],
    [ 0.34, 0.06, 4.15, 0.58, 0.28, 0.82]
  ];
  const lumpGeo = new THREE.DodecahedronGeometry(1.0, 1);
  lumpSpecs.forEach(([lx, ly, lz, sx, sy, sz], i) => {
    const lump = new THREE.Mesh(lumpGeo, MATS.greenLeaf);
    lump.position.set(lx, ly, lz);
    lump.scale.set(sx, sy, sz);
    lump.rotation.set(i * 0.4, i * 1.1, i * 0.3);
    loadCrown.add(lump);
  });

  // Photorealistic fresh green tobacco leaf cards draped naturally over the crest
  const benneLeafGeo = new THREE.PlaneGeometry(0.68, 0.96);
  for (let i = 0; i < 18; i++) {
    const row = Math.floor(i / 3);
    const col = (i % 3) - 1;
    const lx = col * 0.58 + Math.sin(i * 2.1) * 0.14;
    const lz = 0.75 + row * 0.74 + Math.cos(i * 1.7) * 0.16;
    const centerFactor = 1 - Math.abs((lz - bedL / 2) / (bedL * 0.55));
    const ly = 0.18 + Math.max(0, centerFactor) * 0.26 - Math.abs(col) * 0.08;
    const leaf = new THREE.Mesh(benneLeafGeo, MATS.leafCardGreen);
    leaf.position.set(lx, ly, lz);
    leaf.rotation.set(-Math.PI / 2 + Math.sin(i * 1.3) * 0.28, i * 1.15, Math.cos(i * 0.9) * 0.24);
    loadCrown.add(leaf);
  }

  function updateVisuals(dt, speed, fillRatio, tipAmount, hitchAngle = 0) {
    wheels.forEach(w => { w.rotation.x += dt * speed * 1.4; });
    trBeaconGlow.material.opacity = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(performance.now() * 0.011), 2);
    // Boost visual fill slightly so a 72%-100% haul load crowns richly over the red réhausses rim!
    const visFill = Math.max(0, Math.min(1.06, fillRatio / 0.78));
    loadGroup.visible = fillRatio > 0.015;
    if (loadGroup.visible) {
      const hFrac = Math.max(0.08, visFill);
      loadBase.scale.y = hFrac;
      loadBase.position.y = 0.12 + hFrac * 0.89;
      const topY = 0.12 + hFrac * 1.78;
      loadCrown.position.y = topY - 0.04;
      loadCrown.scale.set(1, 0.35 + Math.min(1, visFill) * 0.78, 1);
    }
    tailgatePivot.rotation.x = tipAmount * 0.62;
    bedPivot.rotation.x = -tipAmount * 0.76;
    hitchPivot.rotation.y = hitchAngle;
  }

  function setDriverVisible(v) {
    driver.visible = v;
  }

  root.scale.setScalar(0.84);
  tagInspectable(root, 'TRACTOR');
  return { root, updateVisuals, setDriverVisible };
}

// ==================== ASSET 6: JCB 540 LOADALL (LUGGED YELLOW-RIM WHEELS, LOUVERED HOOD, STABILIZERS, 3-STAGE BOOM) ====================
export function createManitou() {
  const root = new THREE.Group();

  const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 3.85), MATS.steelDark);
  lowerSkirt.position.set(0, 0.92, -0.2);
  root.add(lowerSkirt);
  // Metallic side entry step treads
  const stepPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.4, 0.45), MATS.steelLight);
  stepPlate.position.set(1.06, 0.88, -0.05);
  root.add(stepPlate);

  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.05, 1.55), MATS.jcbYellow);
  rearBody.position.set(0, 1.38, -1.52);
  rearBody.castShadow = true;
  root.add(rearBody);

  const enginePod = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.85, 2.05), MATS.jcbYellow);
  enginePod.position.set(0.56, 1.42, 0.15);
  enginePod.castShadow = true;
  // Black side cooling vent louver grille on right hood (Asset 6!)
  const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.42), MATS.steelDark);
  vent.position.set(1.07, 1.42, -0.58);
  root.add(enginePod, vent);

  const jcbDecalMat = new THREE.MeshStandardMaterial({ map: TEX.jcbLogo, roughness: 0.34 });
  const jcbBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.34), jcbDecalMat);
  jcbBadge.rotation.y = Math.PI / 2;
  jcbBadge.position.set(1.08, 1.5, 0.22);
  const badge540 = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.22), new THREE.MeshStandardMaterial({ map: TEX.jcb540, roughness: 0.38 }));
  badge540.rotation.y = Math.PI / 2;
  badge540.position.set(1.08, 1.56, -1.5);
  root.add(jcbBadge, badge540);

  // Left-side black-framed curved panoramic glass cab + amber roof beacon + mirrors
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.36, 1.92), MATS.glass);
  cab.position.set(-0.56, 2.1, 0.08);
  const cabTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 2.02), MATS.steelDark);
  cabTop.position.set(-0.56, 2.82, 0.08);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.2, 8), MATS.beaconAmber);
  beacon.position.set(-0.56, 2.98, -0.65);
  const jcbBeaconGlow = makeGlowHalo(GLOW_TEX.amber, 1.15);
  jcbBeaconGlow.position.set(-0.56, 3.04, -0.65);
  addVehicleGroundShadow(root, 3.4, 5.4, 0);
  for (const [px, pz] of [[-1.08, -0.86], [-0.04, -0.86], [-1.08, 1.0], [-0.04, 1.0]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 0.08), MATS.steelDark);
    post.position.set(px, 2.1, pz);
    root.add(post);
  }
  root.add(cab, cabTop, beacon, jcbBeaconGlow);

  // Twin Front Yellow Stabilizer Outrigger Legs with Black Hydraulic Rams & Footpads (Asset 6!)
  for (const sx of [-0.86, 0.86]) {
    const stab = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 0.24), MATS.jcbYellow);
    stab.position.set(sx, 0.96, 2.12);
    stab.rotation.x = -0.14;
    const ram = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 8), MATS.steelDark);
    ram.position.set(sx, 1.05, 1.92);
    ram.rotation.x = -0.14;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.42), MATS.jcbYellow);
    pad.position.set(sx, 0.34, 2.22);
    root.add(stab, ram, pad);
  }

  for (const [fx, fz] of [[-1.16, 1.15], [1.16, 1.15], [-1.16, -1.35], [1.16, -1.35]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 1.08), MATS.steelDark);
    f.position.set(fx, 1.46, fz);
    root.add(f);
  }

  const operator = createWorker(0x4b5c55, true, false);
  operator.position.set(-0.56, 1.48, 0.05);
  root.add(operator);

  // 4 Equal Lugged Rough-Terrain Wheels with Bright JCB YELLOW Rims (Asset 6!)
  const wheels = [];
  for (const [wx, wz] of [[-1.18, 1.15], [1.18, 1.15], [-1.18, -1.35], [1.18, -1.35]]) {
    const wg = createLuggedWheel(0.68, 0.44, MATS.jcbYellow, MATS.steelDark, 14);
    wg.position.set(wx, 0.68, wz);
    root.add(wg);
    wheels.push(wg);
  }

  // Heavy 3-Stage JCB Yellow Boom + External Black Hydraulic Lift Cylinder
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.35, 1.82, -1.65);
  root.add(boomPivot);

  const boomOuter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 3.8), MATS.jcbYellow);
  boomOuter.position.set(0, 0, 1.9);
  boomOuter.castShadow = true;
  const boomCap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 0.25), MATS.steelDark);
  boomCap.position.set(0, 0, 3.72);
  const hoseTrack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 3.5), MATS.steelDark);
  hoseTrack.position.set(0, 0.34, 1.85);
  boomPivot.add(boomOuter, boomCap, hoseTrack);

  const boomInner = new THREE.Group();
  boomInner.position.set(0, 0, 3.4);
  boomPivot.add(boomInner);

  const boomExt = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 1.8), MATS.jcbYellow);
  boomExt.position.set(0, 0, 0.45);
  const boomHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.65), MATS.jcbYellow);
  boomHead.position.set(0, -0.18, 1.42);
  boomHead.rotation.x = 0.55;
  boomInner.add(boomExt, boomHead);

  const forkPivot = new THREE.Group();
  forkPivot.position.set(-0.35, -0.45, 1.65);
  boomInner.add(forkPivot);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.15, 0.14), MATS.steelDark);
  backrest.position.y = 0.55;
  forkPivot.add(backrest);

  for (const fx of [-0.66, 0.66]) {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.7), MATS.steelDark);
    fork.position.set(fx, 0.04, 0.85);
    forkPivot.add(fork);
  }

  // Carried Galvanized Container (passes exact dryFactor: 0 = fresh green, 1 = bright yellow dried!)
  const carriedContainer = createTobaccoContainer(COLORS.tobaccoGreen);
  carriedContainer.position.set(0, 0.08, 0.94);
  carriedContainer.visible = false;
  forkPivot.add(carriedContainer);

  function updateVisuals(dt, speed, boomPitch, boomReach, forkTilt, carryState) {
    wheels.forEach(w => { w.rotation.x += dt * speed * 1.6; });
    jcbBeaconGlow.material.opacity = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(performance.now() * 0.013), 2);
    boomPivot.rotation.x = -boomPitch;
    boomInner.position.z = 3.1 + boomReach * 1.4;
    forkPivot.rotation.x = boomPitch + forkTilt;

    if (carryState && carryState.active) {
      carriedContainer.visible = true;
      carriedContainer.userData.setFill(carryState.fill, carryState.fourches, carryState.dryFactor ?? carryState.color);
    } else {
      carriedContainer.visible = false;
    }
  }

  function setDriverVisible(v) {
    operator.visible = v;
  }

  root.scale.setScalar(0.84);
  tagInspectable(root, 'MANITOU');
  return { root, updateVisuals, setDriverVisible };
}

// ==================== V. MARIOTTI MINI 6 AC ELECTRIC FORKLIFT (Setup 2 — Exact Image 1!) ====================
export function createMariottiForklift() {
  const root = new THREE.Group();
  const mariottiOrange = new THREE.MeshStandardMaterial({ color: 0xe8381c, roughness: 0.28, metalness: 0.26 });
  const batteryBlack = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.52, metalness: 0.35 });
  const badgeMat = new THREE.MeshStandardMaterial({ map: makeTextDecal('#e8381c', 'V.MARIOTTI', '#181a1d', 192, 48), roughness: 0.36 });
  const mini6Mat = new THREE.MeshStandardMaterial({ map: makeTextDecal('#181a1d', 'mini 6', '#f97316', 128, 44), roughness: 0.4 });

  // Compact 3-wheel counterbalanced red-orange chassis + black AC battery enclosure
  const baseBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.58, 1.95), mariottiOrange);
  baseBody.position.set(0, 0.54, -0.15);
  baseBody.castShadow = true;
  const batteryBox = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.78, 0.96), batteryBlack);
  batteryBox.position.set(0, 1.02, -0.62);
  batteryBox.castShadow = true;
  for (const side of [-1, 1]) {
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.22), badgeMat);
    logo.position.set(side * 0.60, 0.48, -0.25);
    logo.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    const m6 = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.2), mini6Mat);
    m6.position.set(side * 0.54, 0.98, -0.78);
    m6.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(logo, m6);
  }
  addVehicleGroundShadow(root, 2.2, 3.2, 0.1);
  root.add(baseBody, batteryBox);

  // Slanted 4-post tubular red-orange overhead canopy with slotted roof guard
  for (const [px, pz, tilt] of [[-0.5, 0.56, -0.18], [0.5, 0.56, -0.18], [-0.48, -0.95, 0.04], [0.48, -0.95, 0.04]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.95, 0.09), mariottiOrange);
    post.position.set(px, 1.72, pz);
    post.rotation.x = tilt;
    root.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.09, 1.48), mariottiOrange);
  roof.position.set(0, 2.66, -0.26);
  roof.castShadow = true;
  for (let gz = -0.72; gz <= 0.2; gz += 0.22) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.05), mariottiOrange);
    slat.position.set(0, 2.67, gz);
    root.add(slat);
  }
  root.add(roof);

  // Contoured black seat + steering column + driver
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.5), batteryBlack);
  seat.position.set(0, 1.48, -0.6);
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.14), batteryBlack);
  seatBack.position.set(0, 1.78, -0.82);
  seatBack.rotation.x = -0.12;
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 8), batteryBlack);
  steerCol.position.set(0, 1.45, 0.32);
  steerCol.rotation.x = -0.35;
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 6, 14), batteryBlack);
  steerWheel.position.set(0, 1.76, 0.2);
  steerWheel.rotation.x = 1.1;
  const driver = createWorker(0x3f4e5c, true, false);
  driver.position.set(0, 1.24, -0.52);
  root.add(seat, seatBack, steerCol, steerWheel, driver);

  // Solid-rubber red-rimmed front drive wheels + compact rear steer wheel
  const wheels = [];
  for (const wx of [-0.62, 0.62]) {
    const fw = createLuggedWheel(0.32, 0.24, mariottiOrange, batteryBlack, 8);
    fw.position.set(wx, 0.32, 0.56);
    root.add(fw);
    wheels.push(fw);
  }
  const rw = createLuggedWheel(0.24, 0.22, mariottiOrange, batteryBlack, 6);
  rw.position.set(0, 0.24, -0.92);
  root.add(rw);
  wheels.push(rw);

  // Slim tall black dual-stage vertical mast
  const mastPivot = new THREE.Group();
  mastPivot.position.set(0, 0.12, 0.92);
  root.add(mastPivot);
  for (const mx of [-0.32, 0.32]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.95, 0.18), batteryBlack);
    rail.position.set(mx, 1.48, 0);
    rail.castShadow = true;
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.85, 0.12), MATS.steelDark);
    inner.position.set(mx * 0.78, 1.56, 0.12);
    mastPivot.add(rail, inner);
  }
  const mastTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.2), batteryBlack);
  mastTop.position.set(0, 2.95, 0);
  mastPivot.add(mastTop);

  // Sliding fork carriage + long black forks + carried galvanized container
  const carriage = new THREE.Group();
  carriage.position.set(0, 0.22, 0.22);
  mastPivot.add(carriage);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.88, 0.08), batteryBlack);
  backrest.position.y = 0.44;
  carriage.add(backrest);
  for (const fx of [-0.42, 0.42]) {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 1.48), batteryBlack);
    fork.position.set(fx, 0.03, 0.74);
    carriage.add(fork);
  }
  const carriedContainer = createTobaccoContainer(COLORS.tobaccoGreen);
  carriedContainer.position.set(0, 0.06, 0.92);
  carriedContainer.scale.set(0.86, 0.86, 0.86);
  carriedContainer.visible = false;
  carriage.add(carriedContainer);

  function setDriverVisible(v) {
    driver.visible = v;
  }

  function updateVisuals(dt, speed, boomPitch, boomReach, forkTilt, carryState) {
    wheels.forEach(w => { w.rotation.x += dt * speed * 2.4; });
    const liftH = Math.max(0.08, Math.min(2.15, (boomPitch - 0.08) * 3.8));
    carriage.position.y = 0.18 + liftH;
    mastPivot.rotation.x = forkTilt * 0.68;
    if (carryState && carryState.active) {
      carriedContainer.visible = true;
      carriedContainer.userData.setFill(carryState.fill, carryState.fourches, carryState.dryFactor ?? carryState.color);
    } else {
      carriedContainer.visible = false;
    }
  }

  root.scale.setScalar(1.06);
  tagInspectable(root, 'MANITOU');
  return { root, updateVisuals, setDriverVisible };
}

// ==================== MANUAL RAIL TRANSFER NETWORK + PUSHED BOGIE CART (Setup 1!) ====================
export function createManualRailTransport() {
  const trackGroup = new THREE.Group();
  trackGroup.visible = false;
  const railSteel = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35, metalness: 0.55 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.6 });

  function addTrackSegment(x1, z1, x2, z2, y = 0.15) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const seg = new THREE.Group();
    seg.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    seg.rotation.y = angle;
    for (const sx of [-0.72, 0.72]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, len), railSteel);
      bar.position.set(sx, 0.04, 0);
      seg.add(bar);
    }
    for (let rz = -len / 2 + 0.6; rz <= len / 2 - 0.6; rz += 1.4) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.04, 0.12), MATS.steelDark);
      tie.position.set(0, 0.01, rz);
      seg.add(tie);
    }
    trackGroup.add(seg);
  }

  function addTurntable(x, z) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.28, 0.06, 20), plateMat);
    disc.position.set(x, 0.16, z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.05, 6, 24), railSteel);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0.19, z);
    trackGroup.add(disc, ring);
  }

  // Main North–South rail aisle from Sorting F to all Ovens A
  addTrackSegment(-14.2, -23.0, -14.2, 16.0);
  // Spurs connecting Station E -> main aisle, and empty-container yellow rail -> main aisle
  addTrackSegment(-8.4, 13.8, -14.2, 13.8);
  addTrackSegment(-8.4, 13.8, -8.4, 2.2);
  addTrackSegment(-8.4, 2.2, -14.2, 2.2);
  addTrackSegment(-8.85, -5.8, -14.2, -5.8);
  addTurntable(-14.2, 13.8);
  addTurntable(-14.2, 2.2);
  addTurntable(-14.2, -5.8);
  addTurntable(-8.4, 2.2);

  // Horizontal spurs directly into all 8 oven bays (A1..A8)
  const bayDepth = LAYOUT.ovens.bayDepth;
  const startZ = LAYOUT.ovens.centerZ - (8 * bayDepth) / 2 + bayDepth / 2;
  for (let i = 0; i < 8; i++) {
    const bz = startZ + i * bayDepth;
    addTrackSegment(-22.2, bz, -14.2, bz);
    addTurntable(-14.2, bz);
  }

  // Low-profile steel rail bogie cart + animated worker pushing container manually
  const root = new THREE.Group();
  root.visible = false;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.16, 2.25), MATS.steelGalv);
  deck.position.set(0, 0.34, 0);
  deck.castShadow = true;
  root.add(deck);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.12, 0.12), railSteel);
  bumper.position.set(0, 0.34, -1.12);
  const bumperF = bumper.clone();
  bumperF.position.z = 1.12;
  root.add(bumper, bumperF);

  const wheels = [];
  for (const [wx, wz] of [[-0.72, -0.78], [0.72, -0.78], [-0.72, 0.78], [0.72, 0.78]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), MATS.steelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.22, wz);
    root.add(w);
    wheels.push(w);
  }

  // Push handlebar frame at rear
  for (const hx of [-0.62, 0.62]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.96, 0.06), railSteel);
    post.position.set(hx, 0.8, -1.08);
    root.add(post);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 0.06), MATS.steelDark);
  bar.position.set(0, 1.24, -1.08);
  root.add(bar);

  const carriedContainer = createTobaccoContainer(COLORS.tobaccoGreen);
  carriedContainer.position.set(0, 0.42, 0);
  carriedContainer.scale.set(0.84, 0.84, 0.84);
  carriedContainer.visible = false;
  root.add(carriedContainer);

  const pusherWorker = createWorker(0x4f685a, false, true);
  pusherWorker.position.set(0, 0, -1.68);
  root.add(pusherWorker);

  function setDriverVisible(v) {
    pusherWorker.visible = v;
  }

  function updateVisuals(dt, speed, boomPitch, boomReach, forkTilt, carryState) {
    wheels.forEach(w => { w.rotation.x += dt * speed * 3.0; });
    const t = performance.now() * 0.006;
    if (pusherWorker.visible) {
      pusherWorker.userData.armL.rotation.x = -1.25;
      pusherWorker.userData.armR.rotation.x = -1.25;
      pusherWorker.userData.torso.rotation.x = speed > 0.1 ? 0.22 : 0.06;
      if (pusherWorker.userData.legL) {
        pusherWorker.userData.legL.rotation.x = speed > 0.1 ? Math.sin(t) * 0.55 : 0;
        pusherWorker.userData.legR.rotation.x = speed > 0.1 ? -Math.sin(t) * 0.55 : 0;
      }
    }
    if (carryState && carryState.active) {
      carriedContainer.visible = true;
      carriedContainer.userData.setFill(carryState.fill, carryState.fourches, carryState.dryFactor ?? carryState.color);
    } else {
      carriedContainer.visible = false;
    }
  }

  tagInspectable(root, 'MANITOU');
  return { root, trackGroup, updateVisuals, setDriverVisible };
}

// ==================== DIRECT BENNE -> BIG BUNKER -> CONVEYOR FILLER (Setup 5 — Exact Image 3!) ====================
export function createDirectFeederSystem() {
  const root = new THREE.Group();
  root.visible = false;
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x2f6f36, roughness: 0.42, metalness: 0.34 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xede6cf, roughness: 0.55, metalness: 0.14 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.32, metalness: 0.36 });

  // 1. Wide Flared Green Receiving Bunker / Walking-Floor Conveyor (Benne Godiot dumps directly into this at NE entry!)
  const bunkerGroup = new THREE.Group();
  bunkerGroup.position.set(5.2, 0.14, 8.2);
  root.add(bunkerGroup);

  const bFloor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 3.35), greenMat);
  bFloor.position.set(0.6, 0.72, 0);
  bFloor.rotation.z = -0.14;
  bFloor.castShadow = true;
  const bWallN = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.55, 0.18), greenMat);
  bWallN.position.set(0.6, 1.48, -1.68);
  bWallN.rotation.z = -0.14;
  const bWallS = bWallN.clone();
  bWallS.position.z = 1.68;
  const bBackRamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 3.3), yellowMat);
  bBackRamp.position.set(3.65, 0.22, 0);
  bBackRamp.rotation.z = 0.25;
  const bFill = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.95, 2.95), MATS.greenLeaf);
  bFill.position.set(0.6, 1.3, 0);
  bFill.rotation.z = -0.14;
  bunkerGroup.add(bFloor, bWallN, bWallS, bBackRamp, bFill);

  // Legs under bunker
  for (const [lx, lz] of [[-1.9, -1.52], [2.4, -1.52], [-1.9, 1.52], [2.4, 1.52]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.16), greenMat);
    leg.position.set(lx, 0.42, lz);
    bunkerGroup.add(leg);
  }

  // 2. Enclosed Green/Cream/Yellow Elevating Transfer Conveyor running straight West into Station E!
  const convBridge = new THREE.Group();
  convBridge.position.set(-1.3, 0.14, 10.6);
  convBridge.rotation.y = 0.36;
  root.add(convBridge);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.75, 2.15), creamMat);
  housing.position.set(0, 1.72, 0);
  housing.castShadow = true;
  const greenCap = new THREE.Mesh(new THREE.BoxGeometry(8.95, 0.24, 2.28), greenMat);
  greenCap.position.set(0, 2.66, 0);
  const yellowTrim = new THREE.Mesh(new THREE.BoxGeometry(8.95, 0.38, 0.12), yellowMat);
  yellowTrim.position.set(0, 2.22, 1.1);
  const yellowTrimBack = yellowTrim.clone();
  yellowTrimBack.position.z = -1.1;
  convBridge.add(housing, greenCap, yellowTrim, yellowTrimBack);
  for (let fx = -3.8; fx <= 3.8; fx += 2.5) {
    for (const fz of [-1.05, 1.05]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.72, 0.16), greenMat);
      post.position.set(fx, 0.86, fz);
      convBridge.add(post);
    }
  }

  // 3. Yellow Reciprocating Box-Filler Distributor Head extending cleanly over Station E!
  const headPivot = new THREE.Group();
  headPivot.position.set(LAYOUT.stationE.x, 3.05, LAYOUT.stationE.z - 0.6);
  root.add(headPivot);

  const headArm = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 4.4), yellowMat);
  headArm.position.set(0, 0, -0.4);
  headArm.castShadow = true;
  const headBelt = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 4.1), MATS.belt);
  headBelt.position.set(0, -0.32, -0.4);
  const dropChute = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.1, 6), MATS.greenLeaf);
  dropChute.position.set(0, -0.95, 0.9);
  headPivot.add(headArm, headBelt, dropChute);

  const leafGeo = new THREE.PlaneGeometry(0.56, 0.82);
  const bunkerLeaves = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(leafGeo, MATS.leafCardGreen);
    m.rotation.set(-Math.PI / 2, i * 0.9, 0);
    m.position.set(2.4 - (i / 12) * 4.6, 1.88, ((i % 3) - 1) * 0.72);
    bunkerGroup.add(m);
    bunkerLeaves.push({ mesh: m, t: i / 12 });
  }

  function updateVisuals(dt, active, bunkerFillRatio, shuttlePos) {
    const f = Math.max(0.06, Math.min(1.1, bunkerFillRatio));
    bFill.visible = bunkerFillRatio > 0.02;
    bFill.scale.y = f;
    bFill.position.y = 0.86 + f * 0.48;
    headPivot.position.z = LAYOUT.stationE.z - 1.2 + shuttlePos * 1.8;
    dropChute.visible = active;
    bunkerLeaves.forEach(item => {
      item.mesh.visible = bunkerFillRatio > 0.04;
      if (active) {
        item.t = (item.t + dt * 0.25) % 1;
        item.mesh.position.x = 2.6 - item.t * 4.8;
      }
    });
  }

  tagInspectable(root, 'DIRECT_FEED');
  return { root, updateVisuals };
}

// ==================== SECOND LARGE HANGAR (Setup 4 — Image 2 Blue Rectangle!) ====================
export function createSecondHangar() {
  const cfg = LAYOUT.secondHangar;
  const root = new THREE.Group();
  root.position.set(cfg.centerX, 0, cfg.centerZ);
  root.rotation.y = cfg.rotY;
  root.visible = false;

  // Extended beige gravel/concrete yard apron around the 2nd hangar
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(cfg.width + 16, cfg.depth + 14),
    new THREE.MeshStandardMaterial({ color: 0xbfb5a1, roughness: 0.94 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = 0.035;
  apron.receiveShadow = true;
  root.add(apron);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(cfg.width, 0.14, cfg.depth), MATS.concrete);
  slab.position.y = 0.07;
  slab.receiveShadow = true;
  root.add(slab);

  const trussMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48, metalness: 0.48 });
  const cols = 13;
  const ridgeH = 2.35;
  for (let i = 0; i < cols; i++) {
    const x = -cfg.width / 2 + (i / (cols - 1)) * cfg.width;
    const pN = new THREE.Mesh(new THREE.BoxGeometry(0.32, cfg.height, 0.32), trussMat);
    pN.position.set(x, cfg.height / 2, -cfg.depth / 2 + 0.16);
    pN.castShadow = true;
    const pS = pN.clone();
    pS.position.z = cfg.depth / 2 - 0.16;
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, cfg.depth), trussMat);
    tie.position.set(x, cfg.height - 0.15, 0);
    root.add(pN, pS, tie);
  }

  const wallMat = new THREE.MeshStandardMaterial({ map: TEX.ovenPanel, roughness: 0.62, metalness: 0.36, transparent: true, opacity: 0.62 });
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(cfg.width, cfg.height * 0.85, 0.22), wallMat);
  southWall.position.set(0, cfg.height * 0.44, cfg.depth / 2 - 0.11);
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, cfg.height * 0.85, cfg.depth), wallMat);
  eastWall.position.set(cfg.width / 2 - 0.11, cfg.height * 0.44, 0);
  root.add(southWall, eastWall);

  // Stacked storage pallets on east side (West/North stays wide open for Sorting F + Presses G!)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      const bale = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 1.6), MATS.cardboardLabeled);
      bale.position.set(16 + c * 2.9, 0.82, 4.8 - r * 3.1);
      bale.castShadow = true;
      root.add(bale);
    }
  }

  const roofMat = new THREE.MeshStandardMaterial({
    map: TEX.hangarRoof, roughness: 0.44, metalness: 0.25, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide
  });
  const slopeLen = Math.hypot(cfg.depth / 2 + 0.6, ridgeH);
  const slopeAng = Math.atan2(ridgeH, cfg.depth / 2);
  const northSlope = new THREE.Mesh(new THREE.BoxGeometry(cfg.width + 0.6, 0.12, slopeLen), roofMat);
  northSlope.position.set(0, cfg.height + ridgeH / 2, -cfg.depth / 4);
  northSlope.rotation.x = -slopeAng;
  const southSlope = new THREE.Mesh(new THREE.BoxGeometry(cfg.width + 0.6, 0.12, slopeLen), roofMat);
  southSlope.position.set(0, cfg.height + ridgeH / 2, cfg.depth / 4);
  southSlope.rotation.x = slopeAng;
  root.add(northSlope, southSlope);

  function setCutaway(cutaway) {
    roofMat.transparent = cutaway;
    roofMat.opacity = cutaway ? 0.18 : 0.96;
    roofMat.depthWrite = !cutaway;
    wallMat.opacity = cutaway ? 0.34 : 0.92;
  }

  tagInspectable(root, 'B2');
  return { root, setCutaway };
}

// ==================== STANDBY / WAITING WORKERS POOL (Workforce > Required!) ====================
export function createStandbyWorkersPool(maxCount = 10) {
  const root = new THREE.Group();
  root.position.set(13.5, 0.08, 1.2);
  const workers = [];
  const palette = [0x4b6355, 0x3b5978, 0x6b5b4e, 0x51606b, 0x5e6a56];

  for (let i = 0; i < maxCount; i++) {
    const w = createWorker(palette[i % palette.length], false, true);
    const col = i % 5;
    const row = Math.floor(i / 5);
    w.position.set(col * 1.15 - 2.3, 0, row * 1.25);
    w.rotation.y = (i % 2 === 0 ? -0.6 : 0.5) + (col - 2) * 0.18;
    w.visible = false;
    root.add(w);
    workers.push(w);
  }

  function update(dt, idleCount) {
    const t = performance.now() * 0.002;
    const shown = Math.max(0, Math.min(maxCount, idleCount));
    root.visible = shown > 0;
    workers.forEach((w, i) => {
      w.visible = i < shown;
      if (!w.visible) return;
      w.userData.torso.rotation.y = Math.sin(t + i * 1.7) * 0.24;
      w.userData.armL.rotation.x = -0.15 + Math.sin(t * 0.8 + i) * 0.08;
      w.userData.armR.rotation.x = -0.15 + Math.cos(t * 0.8 + i) * 0.08;
    });
  }

  tagInspectable(root, 'CREW');
  return { root, update };
}

export function createYardContainers() {
  const g = new THREE.Group();
  for (const pos of LAYOUT.yardContainers) {
    const c = createTobaccoContainer(COLORS.tobaccoGreen);
    c.userData.setFill(0, 0, 0);
    c.position.set(pos.x, 0.05, pos.z);
    g.add(c);
  }
  return g;
}
