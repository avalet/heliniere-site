import * as THREE from 'three';
import { LAYOUT, COLORS } from './config.js?v=7';

// ==================== PROCEDURAL TEXTURES FOR REAL MACHINE DETAILS ====================
function makeTextDecal(bgHex, text, textHex = '#ffffff', w = 256, h = 64, subText = null, accentBar = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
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
  for (let i = 0; i < 650; i++) {
    ctx.save();
    ctx.translate(Math.random() * 256, Math.random() * 256);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.fillStyle = palette[i % palette.length];
    ctx.globalAlpha = 0.55 + Math.random() * 0.35;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12 + Math.random() * 22, 4 + Math.random() * 8, 0, 0, Math.PI * 2);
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
  ctx.strokeStyle = 'rgba(210, 218, 222, 0.85)';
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

function makeExhaustPerfTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cfd5db';
  ctx.fillRect(0, 0, 64, 256);
  ctx.fillStyle = '#2a2e33';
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
  ctx.fillStyle = '#b98c57';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle kraft fiber grain
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(95,62,30,0.08)' : 'rgba(225,190,140,0.09)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 18, 2);
  }
  // White shipping / tobacco lot label sticker (exact detail from Photo 7!)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(92, 42, 72, 62);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(102, 54, 52, 6);
  ctx.fillRect(102, 68, 38, 4);
  ctx.fillRect(102, 78, 48, 4);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(102, 88, 26, 8);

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
    ctx.globalAlpha = 0.22;
    ctx.fillRect(x, 0, 3, 512);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(40,38,34,0.22)';
  for (let y = 0; y < 512; y += 128) ctx.fillRect(0, y, 512, 3);
  for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 2, 512);
  if (skylight) {
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    for (let x = 16; x < 512; x += 64) {
      for (let y = 24; y < 512; y += 128) {
        ctx.fillRect(x, y, 24, 72);
      }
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
  // Subtle concrete wear, farm dust & tire smudges (like Scene 5!)
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 18 + Math.random() * 62;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 ? 'rgba(130,122,108,0.22)' : 'rgba(202,198,186,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Expansion joint grid lines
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

function makeMetalPanelTexture(baseHex, seamHex) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 24) {
    ctx.fillStyle = seamHex;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x, 0, 2, 256);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.14;
    ctx.fillRect(x + 2, 0, 2, 256);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const TEX = {
  greenLeaves: makeTobaccoLeafTexture('#467a31', '#5d943c', '#2e5520', '#8bb03e'),
  goldLeaves: makeTobaccoLeafTexture('#c8993c', '#dfba59', '#8f6324', '#ebd27f'),
  wireMesh: makeWireMeshTexture(),
  exhaustPerf: makeExhaustPerfTexture(),
  cardboardLabel: makeCardboardBoxTexture(),
  concreteSlab: makeConcreteSlabTexture(),
  ovenPanel: makeMetalPanelTexture('#bcc3c8', '#5c666e'),
  hangarRoof: makeCorrugatedRoofTexture('#e4e0d3', '#9d9786', true),
  ovenRoofTex: makeCorrugatedRoofTexture('#874939', '#4a2319', false),
  case7230: makeTextDecal('#18191c', '7230', '#111827', 256, 64,
    { text: 'CASE INTERNATIONAL', color: '#e5e7eb', x: 10, y: 34, font: 'bold 13px Arial, sans-serif' },
    { color: '#e2e6ea', x: 162, y: 0, w: 94, h: 64 }),
  case7220: makeTextDecal('#18191c', '7220', '#111827', 256, 64,
    { text: 'CASE INTERNATIONAL', color: '#e5e7eb', x: 10, y: 34, font: 'bold 13px Arial, sans-serif' },
    { color: '#e2e6ea', x: 162, y: 0, w: 94, h: 64 }),
  godiotLogo: makeTextDecal('#ffffff', 'GODIOT', '#c93822', 192, 56),
  jcbLogo: makeTextDecal('#18181b', 'JCB', '#facc15', 192, 64)
};
TEX.hangarRoof.repeat.set(6, 2);
TEX.ovenRoofTex.repeat.set(2, 4);

function tagInspectable(obj, id) {
  obj.traverse(child => { child.userData.inspectId = id; });
  obj.userData.inspectId = id;
}

// Shared materials calibrated directly to the 7 real machine reference photos
const MATS = {
  steelDark: new THREE.MeshStandardMaterial({ color: 0x2a2f35, roughness: 0.48, metalness: 0.62 }),
  steelGalv: new THREE.MeshStandardMaterial({ color: 0xb6bec6, roughness: 0.34, metalness: 0.78 }),
  steelLight: new THREE.MeshStandardMaterial({ color: 0xd6dde3, roughness: 0.28, metalness: 0.74 }),
  grappleGrey: new THREE.MeshStandardMaterial({ color: 0x8d99a4, roughness: 0.5, metalness: 0.42 }),
  grappleCream: new THREE.MeshStandardMaterial({ color: 0xe6dec5, roughness: 0.68, metalness: 0.14 }),
  hoseOrange: new THREE.MeshStandardMaterial({ color: 0xe86128, roughness: 0.62, metalness: 0.05 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.9, metalness: 0.05 }),
  belt: new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.86 }),
  concrete: new THREE.MeshStandardMaterial({ map: TEX.concreteSlab, bumpMap: TEX.concreteSlab, bumpScale: 0.06, roughness: 0.92 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x9c7244, roughness: 0.84 }),
  cardboard: new THREE.MeshStandardMaterial({ color: 0xbe915b, roughness: 0.88 }),
  cardboardLabeled: new THREE.MeshStandardMaterial({ map: TEX.cardboardLabel, roughness: 0.86 }),
  strapWhite: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.48 }),
  jcbYellow: new THREE.MeshStandardMaterial({ color: 0xeeb211, roughness: 0.32, metalness: 0.28 }),
  yellowShaft: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.3 }),
  harvRed: new THREE.MeshStandardMaterial({ color: 0xc82320, roughness: 0.36, metalness: 0.26 }),
  caseRed: new THREE.MeshStandardMaterial({ color: 0xb81f22, roughness: 0.32, metalness: 0.3 }),
  caseSilver: new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.3, metalness: 0.65 }),
  exhaustChrome: new THREE.MeshStandardMaterial({ map: TEX.exhaustPerf, roughness: 0.22, metalness: 0.85 }),
  godiotBlue: new THREE.MeshStandardMaterial({ color: 0x16789c, roughness: 0.4, metalness: 0.28 }),
  godiotRed: new THREE.MeshStandardMaterial({ color: 0xc93a24, roughness: 0.42, metalness: 0.24 }),
  cyanMach: new THREE.MeshStandardMaterial({ color: 0x8ea4b5, roughness: 0.42, metalness: 0.52 }),
  blueMach: new THREE.MeshStandardMaterial({ color: 0x25589c, roughness: 0.42, metalness: 0.36 }),
  pinkMach: new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.42, metalness: 0.28 }),
  ovenRoof: new THREE.MeshStandardMaterial({ map: TEX.ovenRoofTex, bumpMap: TEX.ovenRoofTex, bumpScale: 0.08, roughness: 0.58, metalness: 0.32 }),
  ovenWall: new THREE.MeshStandardMaterial({ map: TEX.ovenPanel, roughness: 0.46, metalness: 0.48 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x7cb6e8, roughness: 0.08, metalness: 0.45, transparent: true, opacity: 0.48 }),
  whiteTank: new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.26, metalness: 0.24 }),
  beaconAmber: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.25 }),
  greenLeaf: new THREE.MeshStandardMaterial({ map: TEX.greenLeaves, bumpMap: TEX.greenLeaves, bumpScale: 0.14, roughness: 0.86 }),
  goldLeaf: new THREE.MeshStandardMaterial({ map: TEX.goldLeaves, bumpMap: TEX.goldLeaves, bumpScale: 0.16, roughness: 0.84 }),
  amberLeaf: new THREE.MeshStandardMaterial({ color: COLORS.tobaccoAmber, roughness: 0.85 }),
  trashLeaf: new THREE.MeshStandardMaterial({ color: COLORS.tobaccoTrash, roughness: 0.92 }),
  wireMesh: new THREE.MeshStandardMaterial({ map: TEX.wireMesh, transparent: true, side: THREE.DoubleSide, alphaTest: 0.15, roughness: 0.5, metalness: 0.6 })
};

// ==================== WORKER MODEL ====================
export function createWorker(shirtColor = 0x2563eb, seated = false, hasHat = true) {
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2e3b4e, roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8b896, roughness: 0.75 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xd6b874, roughness: 0.85 });

  const legGeo = new THREE.CylinderGeometry(0.11, 0.095, seated ? 0.55 : 0.82, 7);
  const legL = new THREE.Mesh(legGeo, pantsMat);
  const legR = new THREE.Mesh(legGeo, pantsMat);
  if (seated) {
    legL.rotation.x = Math.PI / 2.4;
    legR.rotation.x = Math.PI / 2.4;
    legL.position.set(-0.13, 0.38, 0.24);
    legR.position.set(0.13, 0.38, 0.24);
  } else {
    legL.position.set(-0.13, 0.41, 0);
    legR.position.set(0.13, 0.41, 0);
  }
  g.add(legL, legR);

  const torso = new THREE.Group();
  torso.position.y = seated ? 0.48 : 0.82;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), shirtMat);
  body.position.y = 0.28;
  body.castShadow = true;
  torso.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 10), skinMat);
  head.position.y = 0.72;
  torso.add(head);

  if (hasHat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 10), hatMat);
    brim.position.y = 0.82;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.1, 10), hatMat);
    crown.position.y = 0.88;
    torso.add(brim, crown);
  }

  const armGeo = new THREE.CylinderGeometry(0.068, 0.058, 0.52, 6);
  armGeo.translate(0, -0.22, 0);
  const armL = new THREE.Mesh(armGeo, shirtMat);
  armL.position.set(-0.27, 0.5, 0);
  const armR = new THREE.Mesh(armGeo, shirtMat);
  armR.position.set(0.27, 0.5, 0);
  torso.add(armL, armR);

  g.add(torso);
  g.userData = { torso, armL, armR, legL, legR };
  return g;
}

// ==================== PHOTO 6: BULK CURING CONTAINER ("CONTENEUR / CAISSON") ====================
// Exact match to Photo 6: Galvanized silver-steel open-front frame, perforated airflow grate base,
// horizontal twin-channel galvanized steel fourches/peignes bars with steel pins, packed textured leaves!
export function createTobaccoContainer(initialColor = COLORS.tobaccoGreen) {
  const g = new THREE.Group();
  const W = 2.45, H = 2.35, D = 1.55;

  // Perforated dark airflow floor grate + galvanized perimeter skid frame
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.14, D), MATS.steelGalv);
  base.position.y = 0.07;
  const grate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, 0.04, D - 0.18), MATS.steelDark);
  grate.position.y = 0.15;
  g.add(base, grate);

  // Corner vertical galvanized C-channel posts + top crossbeam (exact silhouette from Photo 6!)
  const postGeo = new THREE.BoxGeometry(0.11, H, 0.11);
  for (const [px, pz] of [[-W / 2 + 0.06, -D / 2 + 0.06], [W / 2 - 0.06, -D / 2 + 0.06], [-W / 2 + 0.06, D / 2 - 0.06], [W / 2 - 0.06, D / 2 - 0.06]]) {
    const post = new THREE.Mesh(postGeo, MATS.steelGalv);
    post.position.set(px, H / 2, pz);
    post.castShadow = true;
    g.add(post);
  }

  // Galvanized side & back walls
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.06, H - 0.1, D - 0.1), MATS.steelGalv);
  wallL.position.set(-W / 2 + 0.04, H / 2, 0);
  const wallR = wallL.clone();
  wallR.position.x = W / 2 - 0.04;
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, H - 0.1, 0.06), MATS.steelGalv);
  wallBack.position.set(0, H / 2, -D / 2 + 0.04);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, 0.1), MATS.steelGalv);
  topBar.position.set(0, H - 0.05, D / 2 - 0.05);
  g.add(wallL, wallR, wallBack, topBar);

  // Forklift pockets & corner rollers at base
  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, D + 0.04), MATS.steelDark);
  pL.position.set(-0.66, 0.08, 0);
  const pR = pL.clone();
  pR.position.x = 0.66;
  g.add(pL, pR);

  // Textured packed tobacco mass (switches seamlessly between fresh green & dried crinkly golden leaves!)
  const fillMat = new THREE.MeshStandardMaterial({
    map: initialColor === COLORS.tobaccoGold ? TEX.goldLeaves : TEX.greenLeaves,
    color: 0xffffff,
    roughness: 0.9
  });
  const fillMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, H - 0.24, D - 0.14), fillMat);
  fillMesh.position.set(0, H / 2, 0.02);
  g.add(fillMesh);

  // Subtle protruding leafy tufts on open front face (like Photo 6's overflowing golden leaves!)
  const tuftGroup = new THREE.Group();
  const tuftPositions = [
    [-0.85, 0.55], [-0.25, 0.65], [0.42, 0.52], [0.92, 0.62],
    [-0.7, 1.25], [0.05, 1.32], [0.75, 1.22],
    [-0.55, 1.85], [0.22, 1.9], [0.82, 1.82]
  ];
  tuftPositions.forEach(([tx, ty], i) => {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), fillMat);
    tuft.scale.set(1.4, 0.85, 0.45);
    tuft.position.set(tx, ty, D / 2 - 0.03);
    tuft.rotation.set(i * 0.4, i * 0.7, i * 0.5);
    tuftGroup.add(tuft);
  });
  g.add(tuftGroup);

  // Horizontal Galvanized Steel "Fourches / Peignes" Bars with Steel Tine Pins (exact Photo 6 match!)
  const fourchesGroup = new THREE.Group();
  const fourcheMeshes = [];
  for (let i = 0; i < 10; i++) {
    const bar = new THREE.Group();
    // Galvanized twin-channel horizontal front rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.085, 0.06), MATS.steelLight);
    bar.add(rail);
    // Steel comb pins spiking straight through the tobacco leaves!
    for (let t = -4; t <= 4; t++) {
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.009, D - 0.14, 5), MATS.steelDark);
      tine.rotation.x = Math.PI / 2;
      tine.position.set(t * 0.25, 0, -D / 2 + 0.12);
      bar.add(tine);
    }
    bar.position.set(0, 0.3 + (i / 9) * (H - 0.55), D / 2 - 0.04);
    bar.visible = false;
    fourchesGroup.add(bar);
    fourcheMeshes.push(bar);
  }
  g.add(fourchesGroup);

  function setFill(ratio, fourcheCount = 6, colorHex = null) {
    const r = Math.max(0, Math.min(1, ratio));
    fillMesh.visible = r > 0.01;
    tuftGroup.visible = r > 0.25;
    fillMesh.scale.y = Math.max(0.02, r);
    fillMesh.position.y = 0.16 + (r * (H - 0.24)) * 0.5;
    tuftGroup.scale.y = r;
    tuftGroup.position.y = 0.14 * (1 - r);

    if (colorHex !== null) {
      // Blend cleanly from fresh green texture to golden dried Virginia texture!
      const c = new THREE.Color(colorHex);
      const isGolden = c.r > 0.65 && c.g > 0.55;
      if (isGolden) {
        if (fillMat.map !== TEX.goldLeaves) { fillMat.map = TEX.goldLeaves; fillMat.needsUpdate = true; }
        fillMat.color.setHex(0xffffff);
      } else {
        if (fillMat.map !== TEX.greenLeaves) { fillMat.map = TEX.greenLeaves; fillMat.needsUpdate = true; }
        // Tint green texture slightly yellow-lime during intermediate yellowing stage
        const yellowness = Math.max(0, Math.min(1, (c.r - 0.29) / 0.36));
        fillMat.color.setRGB(1 + yellowness * 0.35, 1 + yellowness * 0.18, 1 - yellowness * 0.25);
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

  setFill(0, 6);
  g.userData = { fillMesh, fillMat, fourcheMeshes, setFill };
  return g;
}

// ==================== BUILDING A: 8 FLUE-CURING OVENS (PURPLE) ====================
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

    const pad = new THREE.Mesh(new THREE.BoxGeometry(width, 0.15, bayDepth - 0.1), MATS.concrete);
    pad.position.y = 0.075;
    pad.receiveShadow = true;
    bay.add(pad);

    const wallN = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.22), MATS.ovenWall);
    wallN.position.set(0, height / 2, -bayDepth / 2 + 0.11);
    const wallS = wallN.clone();
    wallS.position.z = bayDepth / 2 - 0.11;
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.28, height, bayDepth), MATS.ovenWall);
    wallW.position.set(-width / 2 + 0.14, height / 2, 0);
    wallN.castShadow = wallS.castShadow = wallW.castShadow = true;
    bay.add(wallN, wallS, wallW);

    const burner = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, bayDepth - 0.8), MATS.steelDark);
    burner.position.set(-width / 2 - 0.75, 1.1, 0);
    bay.add(burner);

    // Pitched reddish-brown corrugated roof panel + stainless exhaust chimney with rain cap (exact Scene 7!)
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
    roof.add(rSlopeE, rSlopeW);
    bay.add(roof);
    roofMeshes.push(rSlopeE, rSlopeW);

    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.35, 10), MATS.steelLight);
    chimney.position.set(0, height + 1.85, 0);
    const chimCap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 10), MATS.steelLight);
    chimCap.position.set(0, height + 2.6, 0);
    bay.add(chimney, chimCap);

    const doorPivotN = new THREE.Group();
    doorPivotN.position.set(width / 2, 0, -bayDepth / 2 + 0.22);
    const doorN = new THREE.Mesh(new THREE.BoxGeometry(0.14, height - 0.3, (bayDepth - 0.5) / 2), MATS.steelGalv);
    doorN.position.set(0, (height - 0.3) / 2 + 0.15, (bayDepth - 0.5) / 4);
    doorPivotN.add(doorN);

    const doorPivotS = new THREE.Group();
    doorPivotS.position.set(width / 2, 0, bayDepth / 2 - 0.22);
    const doorS = new THREE.Mesh(new THREE.BoxGeometry(0.14, height - 0.3, (bayDepth - 0.5) / 2), MATS.steelGalv);
    doorS.position.set(0, (height - 0.3) / 2 + 0.15, -(bayDepth - 0.5) / 4);
    doorPivotS.add(doorS);
    bay.add(doorPivotN, doorPivotS);

    const ledMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 1.3), ledMat);
    led.position.set(width / 2 + 0.1, height - 0.2, 0);
    bay.add(led);

    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.0, depthWrite: false });
    const glow = new THREE.Mesh(new THREE.BoxGeometry(width - 1.2, height - 0.6, bayDepth - 0.6), glowMat);
    glow.position.set(0, height / 2, 0);
    bay.add(glow);

    const innerContainer = createTobaccoContainer(COLORS.tobaccoGreen);
    innerContainer.rotation.y = Math.PI / 2;
    innerContainer.position.set(1.2, 0.15, 0);
    innerContainer.visible = false;
    bay.add(innerContainer);

    const steam = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0, depthWrite: false })
    );
    steam.position.set(-2.5, height + 1.4, 0);
    bay.add(steam);

    root.add(bay);
    bays.push({
      index: i, group: bay, localZ, doorPivotN, doorPivotS, ledMat, glowMat, innerContainer, steam, doorOpen: 0
    });
  }

  // Two white propane gas tanks on concrete footings south of Building A (exact Scene 7!)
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
      r.material.opacity = cutaway ? 0.24 : 1.0;
      r.material.depthWrite = !cutaway;
    });
  }

  function setActiveCount(count) {
    bays.forEach((b, idx) => { b.group.visible = idx < count; });
  }

  tagInspectable(root, 'A');
  return { root, bays, setCutaway, setActiveCount };
}

// ==================== BUILDING B: FULL 64m WHITE CORRUGATED HANGAR (RED TOBACCO ZONE ON WEST 28m!) ====================
export function createHangarBuilding() {
  const root = new THREE.Group();
  const { centerX, centerZ, width, depth, height } = LAYOUT.hangar;
  root.position.set(centerX, 0, centerZ);

  // Full 64m × 20m concrete floor slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, depth), MATS.concrete);
  slab.position.y = 0.07;
  slab.receiveShadow = true;
  root.add(slab);

  // Red-primer steel portal columns & pitched roof trusses across all 64m (11 frames)
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x7a342c, roughness: 0.58, metalness: 0.42 });
  const postGeo = new THREE.BoxGeometry(0.28, height, 0.28);
  const cols = 11;
  const ridgeH = 2.1;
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
  }

  // Corrugated metal perimeter walls (open North side on the West tobacco section, enclosed South & East/West ends)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd8d5cb, roughness: 0.76, transparent: true, opacity: 0.85 });
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.82, 0.2), wallMat);
  southWall.position.set(0, height * 0.41, depth / 2 - 0.1);
  southWall.castShadow = true;
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, height * 0.88, depth), wallMat);
  eastWall.position.set(width / 2 - 0.1, height * 0.44, 0);
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, height * 0.78, depth * 0.58), wallMat);
  westWall.position.set(-width / 2 + 0.1, height * 0.39, depth * 0.2);
  // Internal light partition separating western 28m tobacco zone from eastern 36m farm storage bays!
  const dividerWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, height * 0.72, depth * 0.7), wallMat);
  dividerWall.position.set(-width / 2 + 28.2, height * 0.36, 2.2);
  root.add(southWall, eastWall, westWall, dividerWall);

  // Authentic farm storage contents in the EASTERN 36m non-tobacco half (round hay/straw bales & timber pallets!)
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

  // Pitched Corrugated White/Skylight Roof — split into WEST (tobacco zone, cutaway-able!) and EAST (solid farm roof!)
  const slopeLen = Math.hypot(depth / 2 + 0.5, ridgeH);
  const slopeAng = Math.atan2(ridgeH, depth / 2);
  const westW = 28.4;
  const eastW = width - westW + 0.8;

  const westRoofMat = new THREE.MeshStandardMaterial({
    map: TEX.hangarRoof, roughness: 0.52, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide
  });
  const eastRoofMat = new THREE.MeshStandardMaterial({
    map: TEX.hangarRoof, roughness: 0.52, side: THREE.DoubleSide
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
    return g;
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

// ==================== FLOOR TOBACCO PILES ====================
export function createTobaccoPile(x, z, colorHex, maxRadius = 2.6) {
  const g = new THREE.Group();
  g.position.set(x, 0.14, z);

  const mat = colorHex === COLORS.tobaccoGold ? MATS.goldLeaf : MATS.greenLeaf;
  const mainMound = new THREE.Mesh(new THREE.DodecahedronGeometry(maxRadius, 1), mat);
  mainMound.scale.set(1.15, 0.48, 1.0);
  mainMound.castShadow = true;
  mainMound.receiveShadow = true;
  g.add(mainMound);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(maxRadius * 0.34, 0), mat);
    clump.position.set(Math.cos(a) * maxRadius * 0.72, 0.12, Math.sin(a) * maxRadius * 0.65);
    clump.scale.set(1, 0.45, 1);
    g.add(clump);
  }

  function setAmount(ratio) {
    const r = Math.max(0.05, Math.min(1.25, ratio));
    g.visible = ratio > 0.01;
    g.scale.set(0.45 + r * 0.65, 0.22 + r * 0.85, 0.45 + r * 0.65);
  }
  setAmount(0.4);
  g.userData = { setAmount };
  return g;
}

// ==================== PHOTO 4: STATION C — GROUND-FIXED HYDRAULIC GRAPPIN ====================
// Exact match to Photo 4: Light grey-blue A-frame turntable crane on stabilizer base with single rear
// red-rim wheel, huge cream counterweight drum, curved pan seat, 4 chrome levers, bright ORANGE
// arched hydraulic hoses, curved multi-tine hay-grapple claw, and little red hydraulic pump unit!
export function createGrappleStation() {
  const root = new THREE.Group();
  root.position.set(LAYOUT.stationC.x, 0.14, LAYOUT.stationC.z);

  // Grey rectangular stabilizer frame + front anchor legs + single rear wheel with red rim!
  const frameBarL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 3.2), MATS.grappleGrey);
  frameBarL.position.set(-0.75, 0.65, 0.1);
  const frameBarR = frameBarL.clone();
  frameBarR.position.x = 0.75;
  const frontCross = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.18), MATS.grappleGrey);
  frontCross.position.set(0, 0.65, -1.45);
  root.add(frameBarL, frameBarR, frontCross);

  for (const sx of [-0.75, 0.75]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 0.16), MATS.grappleGrey);
    leg.position.set(sx, 0.32, -1.45);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), MATS.grappleGrey);
    foot.position.set(sx, 0.03, -1.45);
    root.add(leg, foot);
  }

  // Rear wheels with red rims (exact Photo 4 detail!)
  for (const wx of [-0.88, 0.88]) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 14), MATS.rubber);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.42, 1.35);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 10), MATS.godiotRed);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.42, 1.35);
    root.add(tire, rim);
  }

  // Little red wheeled hydraulic power pack on the floor next to grapple (visible left side of Photo 4!)
  const powerPack = new THREE.Group();
  powerPack.position.set(1.85, 0, -1.1);
  const ppBody = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.55), MATS.harvRed);
  ppBody.position.y = 0.34;
  powerPack.add(ppBody);
  root.add(powerPack);

  // Slew ring bearing
  const slewRing = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.26, 16), MATS.steelDark);
  slewRing.position.y = 0.85;
  root.add(slewRing);

  // Rotating Turret Assembly
  const turret = new THREE.Group();
  turret.position.y = 0.98;
  root.add(turret);

  // Twin sloped grey A-frame tower cheeks
  for (const ax of [-0.28, 0.28]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.55, 0.68), MATS.grappleGrey);
    tower.position.set(ax, 0.78, -0.15);
    tower.castShadow = true;
    turret.add(tower);
  }

  // Operator platform + step
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 1.45), MATS.grappleGrey);
  deck.position.set(0, 0.25, 0.62);
  turret.add(deck);

  // Huge Cream/Off-White Cylindrical Counterweight Drum behind operator (iconic Photo 4 feature!)
  const cwDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.15, 18), MATS.grappleCream);
  cwDrum.position.set(0, 0.82, 1.48);
  cwDrum.castShadow = true;
  turret.add(cwDrum);

  // Curved cream pan seat mounted on top-front of counterweight drum
  const seatPan = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52), MATS.grappleCream);
  seatPan.position.set(0, 1.48, 1.18);
  turret.add(seatPan);

  const operator = createWorker(0x1d4ed8, true, true);
  operator.position.set(0, 1.12, 1.02);
  operator.rotation.y = Math.PI;
  turret.add(operator);

  // Bank of 4 chrome hydraulic control levers in front of operator
  for (let l = 0; l < 4; l++) {
    const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.48, 5), MATS.steelLight);
    lever.position.set(-0.2 + l * 0.13, 1.48, 0.35);
    lever.rotation.x = 0.22;
    turret.add(lever);
  }

  // Bright ORANGE arched hydraulic hoses looping over top of A-frame (signature Photo 4 visual!)
  for (const hx of [-0.14, 0, 0.14]) {
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.042, 6, 12, Math.PI), MATS.hoseOrange);
    hose.rotation.y = Math.PI / 2;
    hose.position.set(hx, 1.55, -0.05);
    turret.add(hose);
  }

  // Main Articulated Grey Boom 1
  const boom1Pivot = new THREE.Group();
  boom1Pivot.position.set(0, 1.48, -0.25);
  const boom1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 4.1), MATS.grappleGrey);
  boom1.position.set(0, 0, -2.05);
  boom1.castShadow = true;
  // Orange hydraulic line running along boom1
  const hoseB1 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.8, 6), MATS.hoseOrange);
  hoseB1.rotation.x = Math.PI / 2;
  hoseB1.position.set(0.16, 0.14, -2.0);
  boom1Pivot.add(boom1, hoseB1);
  turret.add(boom1Pivot);

  // Boom 2 (stick arm)
  const boom2Pivot = new THREE.Group();
  boom2Pivot.position.set(0, 0, -4.0);
  const boom2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 3.1), MATS.grappleGrey);
  boom2.position.set(0, 0, -1.55);
  boom2.castShadow = true;
  boom2Pivot.add(boom2);
  boom1Pivot.add(boom2Pivot);

  // Hanging Curved Multi-Tine Tobacco Grapple Claw (like Photo 4 left!)
  const clawPivot = new THREE.Group();
  clawPivot.position.set(0, 0, -3.08);
  boom2Pivot.add(clawPivot);

  const linkRod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), MATS.steelDark);
  linkRod.position.y = -0.28;
  clawPivot.add(linkRod);

  const jawL = new THREE.Group();
  jawL.position.set(-0.22, -0.55, 0);
  const jawR = new THREE.Group();
  jawR.position.set(0.22, -0.55, 0);

  // 4 curved black steel tines per jaw side!
  for (let t = -1.5; t <= 1.5; t += 1) {
    const tineL = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 5, 10, Math.PI * 0.65), MATS.steelDark);
    tineL.position.set(-0.25, -0.28, t * 0.24);
    tineL.rotation.z = Math.PI * 0.3;
    jawL.add(tineL);

    const tineR = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 5, 10, Math.PI * 0.65), MATS.steelDark);
    tineR.position.set(0.25, -0.28, t * 0.24);
    tineR.rotation.y = Math.PI;
    tineR.rotation.z = Math.PI * 0.3;
    jawR.add(tineR);
  }
  clawPivot.add(jawL, jawR);

  const grabBundle = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), MATS.greenLeaf);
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

  root.scale.setScalar(0.84);
  tagInspectable(root, 'C');
  return { root, setPose, operator };
}

// ==================== STATION D & E: HOPPER, RECIPROCATING BELT, CONTAINER & OIL PUMP ====================
export function createFillingStation() {
  const root = new THREE.Group();

  // --- D1: Big Hopper + East-West Conveyor Belt (8.8m long, fits cleanly inside western 28m red zone!) ---
  const d1 = new THREE.Group();
  d1.position.set(LAYOUT.stationD.x, 0.14, LAYOUT.stationD.z);
  root.add(d1);

  const hopperFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.85, 2.4), MATS.cyanMach);
  hopperFrame.position.set(2.9, 1.25, 0);
  hopperFrame.castShadow = true;
  d1.add(hopperFrame);
  const hopperFill = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.5, 2.0), MATS.greenLeaf);
  hopperFill.position.set(2.9, 2.1, 0);
  d1.add(hopperFill);

  const belt1Frame = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.28, 1.45), MATS.cyanMach);
  belt1Frame.position.set(-0.6, 1.65, 0);
  belt1Frame.castShadow = true;
  d1.add(belt1Frame);

  const belt1Surf = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.08, 1.22), MATS.belt);
  belt1Surf.position.set(-0.6, 1.82, 0);
  d1.add(belt1Surf);

  for (let lx = -4.6; lx <= 3.8; lx += 2.8) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 1.38), MATS.steelDark);
    leg.position.set(lx, 0.825, 0);
    d1.add(leg);
  }

  const d1Leaves = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), MATS.greenLeaf);
    m.scale.set(1.2, 0.45, 1.1);
    m.position.set(3.4 - (i / 12) * 8.2, 1.96, (i % 3 - 1) * 0.28);
    d1.add(m);
    d1Leaves.push({ mesh: m, t: i / 12 });
  }

  // --- D2: Perpendicular North-South Reciprocating Shuttle Conveyor ---
  const d2RailGroup = new THREE.Group();
  d2RailGroup.position.set(LAYOUT.stationD2.x, 0.14, LAYOUT.stationD2.z);
  root.add(d2RailGroup);

  for (const sx of [-1.35, 1.35]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 6.2), MATS.steelDark);
    rail.position.set(sx, 2.4, 0.8);
    d2RailGroup.add(rail);
    for (const sz of [-2.0, 3.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.45, 0.16), MATS.steelDark);
      post.position.set(sx, 1.22, sz);
      d2RailGroup.add(post);
    }
  }

  const shuttleBelt = new THREE.Group();
  shuttleBelt.position.set(0, 2.1, 0);
  d2RailGroup.add(shuttleBelt);

  const belt2Frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.28, 4.6), MATS.cyanMach);
  belt2Frame.castShadow = true;
  const belt2Surf = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 4.45), MATS.belt);
  belt2Surf.position.y = 0.16;
  shuttleBelt.add(belt2Frame, belt2Surf);

  const d2Leaves = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), MATS.greenLeaf);
    m.scale.set(1.1, 0.45, 1.2);
    m.position.set((i % 2 ? 0.22 : -0.22), 0.3, -2.0 + (i / 8) * 4.2);
    shuttleBelt.add(m);
    d2Leaves.push({ mesh: m, t: i / 8 });
  }

  const fallStream = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.25, 6), MATS.greenLeaf);
  fallStream.position.set(0, -0.55, 2.3);
  shuttleBelt.add(fallStream);

  // --- E: Laid-Down Container + Hydraulic Oil-Pump Tilting Cradle ("Pompe à Huile") ---
  const eRoot = new THREE.Group();
  eRoot.position.set(LAYOUT.stationE.x, 0.14, LAYOUT.stationE.z);
  root.add(eRoot);

  const tilterBase = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.2, 3.2), MATS.blueMach);
  tilterBase.position.y = 0.1;
  eRoot.add(tilterBase);

  // Hydraulic Oil Pump Unit ("Pompe à huile")
  const pumpUnit = new THREE.Group();
  pumpUnit.position.set(-2.15, 0, 0.2);
  const oilTank = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.95), MATS.blueMach);
  oilTank.position.y = 0.36;
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 10), MATS.steelDark);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(0, 0.92, 0);
  const valveBlock = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.4), MATS.jcbYellow);
  valveBlock.position.set(0.32, 0.85, 0.25);
  pumpUnit.add(oilTank, motor, valveBlock);
  eRoot.add(pumpUnit);

  const ramCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.4, 8), MATS.steelDark);
  ramCyl.position.set(-1.38, 0.75, -0.35);
  ramCyl.rotation.x = 0.45;
  eRoot.add(ramCyl);

  const tilterPivot = new THREE.Group();
  tilterPivot.position.set(0, 0.24, 1.25);
  eRoot.add(tilterPivot);

  const cradlePlate = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.14, 2.7), MATS.blueMach);
  cradlePlate.position.set(0, 0.07, -1.25);
  tilterPivot.add(cradlePlate);

  const activeContainer = createTobaccoContainer(COLORS.tobaccoGreen);
  activeContainer.rotation.x = -Math.PI / 2;
  activeContainer.position.set(0, 0.85, 0.0);
  tilterPivot.add(activeContainer);

  const operatorE = createWorker(0x0284c7, false, true);
  operatorE.position.set(2.15, 0, 0.4);
  operatorE.rotation.y = -Math.PI / 2;
  eRoot.add(operatorE);

  const spareFourches = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 1.5), MATS.steelLight);
  spareFourches.position.set(2.95, 0.55, 1.2);
  eRoot.add(spareFourches);

  function updateVisuals(t, beltFlowActive, shuttlePos, fillRatio, fourchesCount, tiltProgress, hasContainer) {
    shuttleBelt.position.z = -1.1 + shuttlePos * 2.1;
    fallStream.visible = beltFlowActive && hasContainer && tiltProgress < 0.05;

    if (beltFlowActive) {
      d1Leaves.forEach(item => {
        item.t = (item.t + t) % 1;
        item.mesh.position.x = 3.4 - item.t * 8.2;
        item.mesh.visible = true;
      });
      d2Leaves.forEach(item => {
        item.t = (item.t + t * 1.4) % 1;
        item.mesh.position.z = -2.1 + item.t * 4.3;
        item.mesh.visible = true;
      });
    } else {
      d1Leaves.forEach(item => { item.mesh.visible = false; });
      d2Leaves.forEach(item => { item.mesh.visible = false; });
    }

    activeContainer.visible = hasContainer;
    if (hasContainer) {
      activeContainer.userData.setFill(fillRatio, fourchesCount, COLORS.tobaccoGreen);
    }
    tilterPivot.rotation.x = tiltProgress * (Math.PI / 2);
    ramCyl.scale.y = 0.85 + tiltProgress * 0.75;
  }

  tagInspectable(d1, 'D');
  tagInspectable(d2RailGroup, 'D');
  tagInspectable(eRoot, 'E');
  return { root, d1, d2RailGroup, eRoot, activeContainer, operatorE, updateVisuals };
}

// ==================== PHOTO 7 HELPER: REAL-SIZE TOBACCO CARTON BOX (1.28m × 0.86m × 0.80m) ====================
function createTobaccoCartonBox(wired = false) {
  const g = new THREE.Group();
  // Exact real-world waist-high tobacco carton proportions from Photo 7!
  const L = 1.28, H = 0.88, W = 0.80;
  const matArray = [
    MATS.cardboard,
    MATS.cardboard,
    MATS.cardboard,
    MATS.cardboard,
    MATS.cardboardLabeled, // Front face with white tobacco lot label sticker!
    MATS.cardboardLabeled
  ];
  const box = new THREE.Mesh(new THREE.BoxGeometry(L, H, W), matArray);
  box.position.y = H / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  if (wired) {
    // White strapping cords / wires wrapping the packed carton (exact detail from Photo 7!)
    for (const sx of [-0.34, 0.34]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.035, H + 0.03, W + 0.03), MATS.strapWhite);
      strap.position.set(sx, H / 2, 0);
      g.add(strap);
    }
    const crossStrap = new THREE.Mesh(new THREE.BoxGeometry(L + 0.03, H + 0.03, 0.035), MATS.strapWhite);
    crossStrap.position.y = H / 2;
    g.add(crossStrap);
  }
  return g;
}

// ==================== STATION F & G: SORTING LINE, SINGULATOR, 3 SORTERS & DUAL PRESSES ====================
export function createSortingStation() {
  const root = new THREE.Group();
  root.position.set(LAYOUT.stationF.x, 0.14, LAYOUT.stationF.z);

  const infeed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.45, 2.2), MATS.steelDark);
  infeed.position.set(-11.5, 0.75, 0);
  infeed.castShadow = true;
  root.add(infeed);
  const infeedLeaves = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 1.8), MATS.goldLeaf);
  infeedLeaves.position.set(-11.5, 1.45, 0);
  root.add(infeedLeaves);

  // Pitchfork worker ("homme avec fourche")
  const forkWorker = createWorker(0x475569, false, false);
  forkWorker.position.set(-13.4, 0, -2.0);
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

  // Big Spinning Singulator & Deduster Machine
  const singFrame = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.75, 2.75),
    new THREE.MeshStandardMaterial({ color: 0x7a8590, roughness: 0.55, metalness: 0.4, transparent: true, opacity: 0.42 })
  );
  singFrame.position.set(-7.4, 1.38, 0);
  root.add(singFrame);

  const drumGroup = new THREE.Group();
  drumGroup.position.set(-7.4, 1.55, 0);
  const drumCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 4.7, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, wireframe: true })
  );
  drumCyl.rotation.z = Math.PI / 2;
  drumGroup.add(drumCyl);
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 0.25), MATS.steelGalv);
    bar.position.set(0, Math.sin(a) * 0.85, Math.cos(a) * 0.85);
    drumGroup.add(bar);
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), MATS.goldLeaf);
    leaf.position.set((p - 2.5) * 0.75, Math.sin(a) * 0.45, Math.cos(a) * 0.45);
    drumGroup.add(leaf);
  }
  root.add(drumGroup);

  const dustBin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 1.8), MATS.steelDark);
  dustBin.position.set(-7.4, 0.28, 0);
  root.add(dustBin);

  const dustMotes = [];
  for (let i = 0; i < 10; i++) {
    const dm = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 5, 5),
      new THREE.MeshBasicMaterial({ color: 0xd6c39c, transparent: true, opacity: 0.65 })
    );
    dm.position.set(-9 + (i % 5) * 0.8, 0.6 + (i % 3) * 0.35, (i % 2 ? 0.5 : -0.5));
    root.add(dm);
    dustMotes.push(dm);
  }

  // Long Sorting Conveyor Belt
  const beltLen = 18.2;
  const beltX = 4.2;
  const sortFrame = new THREE.Mesh(new THREE.BoxGeometry(beltLen, 0.24, 1.45), MATS.steelGalv);
  sortFrame.position.set(beltX, 1.0, 0);
  sortFrame.castShadow = true;
  root.add(sortFrame);
  const sortSurf = new THREE.Mesh(new THREE.BoxGeometry(beltLen - 0.2, 0.06, 1.2), MATS.belt);
  sortSurf.position.set(beltX, 1.15, 0);
  root.add(sortSurf);

  for (let lx = -4.2; lx <= 12.6; lx += 3.36) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 1.3), MATS.steelDark);
    leg.position.set(lx, 0.5, 0);
    root.add(leg);
  }

  const beltLeaves = [];
  for (let i = 0; i < 24; i++) {
    const type = i % 9 === 0 ? 'trash' : (i % 4 === 0 ? 'lot2' : 'lot1');
    const mat = type === 'lot1' ? MATS.goldLeaf : (type === 'lot2' ? MATS.amberLeaf : MATS.trashLeaf);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mat);
    m.scale.set(1.3, 0.35, 1.0);
    m.position.set(-4.6 + (i / 24) * 17.6, 1.26, ((i * 7) % 5 - 2) * 0.18);
    root.add(m);
    beltLeaves.push({ mesh: m, t: i / 24, type });
  }

  // Standing Sorters + Real-Size Photo 7 Lot 2 Cartons beside them!
  const sorters = [];
  const lot2Boxes = [];
  const shirtColors = [0x475569, 0x3b6e52, 0x334155, 0x52657a, 0x4b5563]; // Authentic French farm coveralls from Photo 7!
  for (let i = 0; i < 5; i++) {
    const sx = -1.8 + i * 3.1;
    const side = i % 2 === 0 ? -1 : 1;
    const w = createWorker(shirtColors[i % shirtColors.length], false, false);
    w.position.set(sx, 0, side * 1.18);
    w.rotation.y = side < 0 ? 0 : Math.PI;
    w.userData.homePos = w.position.clone();
    w.userData.homeRot = w.rotation.y;
    root.add(w);
    sorters.push(w);

    // Big waist-high cardboard Lot 2 box next to each sorter (scaled to Photo 7!)
    const box2 = new THREE.Group();
    box2.position.set(sx + 1.05, 0, side * 1.55);
    const ctn = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.84, 0.78), MATS.cardboardLabeled);
    ctn.position.y = 0.42;
    ctn.castShadow = true;
    const fill2 = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.74, 0.68), MATS.amberLeaf);
    fill2.position.y = 0.44;
    box2.add(ctn, fill2);
    box2.userData = { fill2 };
    root.add(box2);
    lot2Boxes.push(box2);
  }

  // Floor trash & trash box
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

  // --- STATION G: INCLINED ELEVATOR + Y-SEPARATOR + TWO REAL-SIZE BOXES & TWO PRESSES (PINK) ---
  const gStation = new THREE.Group();
  gStation.position.set(13.2, 0, 0);
  root.add(gStation);

  const elevPivot = new THREE.Group();
  elevPivot.position.set(0, 1.15, 0);
  elevPivot.rotation.z = 0.42;
  const elevFrame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 1.15), MATS.steelGalv);
  elevFrame.position.set(2.3, 0, 0);
  const elevBelt = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.06, 0.92), MATS.belt);
  elevBelt.position.set(2.3, 0.14, 0);
  elevPivot.add(elevFrame, elevBelt);

  const elevLeaves = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), MATS.goldLeaf);
    m.scale.set(1.2, 0.4, 1.0);
    m.position.set(0.3 + (i / 8) * 4.1, 0.24, (i % 2 ? 0.16 : -0.16));
    elevPivot.add(m);
    elevLeaves.push({ mesh: m, t: i / 8 });
  }
  gStation.add(elevPivot);

  const chute = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 2.7), MATS.pinkMach);
  chute.position.set(5.1, 2.75, 0);
  gStation.add(chute);

  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.9), MATS.jcbYellow);
  flap.position.set(5.1, 2.4, 0);
  gStation.add(flap);

  // Two Hydraulic Presses over Two Large Photo-7-Sized Tobacco Cartons (1.28m × 0.88m × 0.80m!)
  const presses = [];
  for (let b = 0; b < 2; b++) {
    const bz = b === 0 ? -1.55 : 1.55;
    const pGroup = new THREE.Group();
    pGroup.position.set(5.6, 0, bz);

    const col1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.6, 0.16), MATS.pinkMach);
    col1.position.set(-0.82, 1.8, -0.58);
    const col2 = col1.clone(); col2.position.set(0.82, 1.8, -0.58);
    const col3 = col1.clone(); col3.position.set(-0.82, 1.8, 0.58);
    const col4 = col1.clone(); col4.position.set(0.82, 1.8, 0.58);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.28, 1.35), MATS.pinkMach);
    topBeam.position.y = 3.6;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 10), MATS.steelDark);
    cyl.position.y = 4.15;
    pGroup.add(col1, col2, col3, col4, topBeam, cyl);

    const platenGroup = new THREE.Group();
    platenGroup.position.y = 2.95;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 8), MATS.steelLight);
    rod.position.y = 0.75;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 0.76), MATS.jcbYellow);
    platenGroup.add(rod, plate);
    pGroup.add(platenGroup);

    // Real-scale cardboard carton inside press (Photo 7 proportions!)
    const boxOuter = createTobaccoCartonBox(false);
    const boxFill = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.86, 0.72), MATS.goldLeaf);
    boxFill.position.y = 0.45;
    pGroup.add(boxOuter, boxFill);

    gStation.add(pGroup);
    presses.push({ group: pGroup, platenGroup, boxFill, boxOuter });
  }

  // Stack of Finished Wired & Labeled Lot 1 Tobacco Cartons (exact background stack from Photo 7!)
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

  function setSorterCount(count) {
    sorters.forEach((s, i) => {
      s.visible = i < count;
      lot2Boxes[i].visible = i < count;
    });
  }

  function updateVisuals(dt, active, beltSpeed, activeBoxIdx, gFill0, gFill1, pressPos0, pressPos1, lot2Ratio, floorTrashAmt, finishedCount, presserWorkerIdx, pressAction) {
    if (active) {
      drumGroup.rotation.x += dt * 3.8 * beltSpeed;
      dustMotes.forEach(m => {
        m.visible = true;
        m.position.y = 0.45 + ((m.position.y - 0.45 - dt * 0.55 + 1.1) % 1.1);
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
        item.mesh.position.x = 0.3 + item.t * 4.1;
        item.mesh.visible = true;
      } else {
        item.mesh.visible = false;
      }
    });

    flap.rotation.x = activeBoxIdx === 0 ? -0.45 : 0.45;

    const fills = [gFill0, gFill1];
    const pPos = [pressPos0, pressPos1];
    presses.forEach((pr, idx) => {
      const f = Math.max(0.03, Math.min(1.25, fills[idx]));
      pr.boxFill.visible = fills[idx] > 0.02;
      pr.boxFill.scale.y = f;
      pr.boxFill.position.y = 0.06 + f * 0.44;
      pr.platenGroup.position.y = 2.95 - pPos[idx] * 2.15;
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
        const targetPos = new THREE.Vector3(17.1, 0, activeBoxIdx === 0 ? -1.5 : 1.5);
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
  return { root, setSorterCount, updateVisuals };
}

// ==================== PHOTO 1: RECOLTEUSE DE TABAC (ITALIAN SELF-PROPELLED HARVESTER) ====================
// Exact match to Photo 1: Vibrant RED body, 3 parallel vertical black cleated elevator belts crowned by
// 3 big RED cylindrical top drum housings linked by YELLOW horizontal PTO drive shafts, front red engine
// hood + black air filter + tall silver exhaust + red safety rails + amber beacon, huge GALVANIZED WIRE-MESH
// rear collecting cage filled with green tobacco, and 5 seated manual pickers down in the rows!
export function createItalianHarvester() {
  const root = new THREE.Group();

  // Main Red Chassis Deck (front = -Z, rear wire-mesh cage = +Z)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 5.8), MATS.harvRed);
  deck.position.set(0, 1.35, -0.3);
  deck.castShadow = true;
  root.add(deck);

  // Front nose bumper & amber rotating beacon (exact left side of Photo 1!)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 1.35), MATS.harvRed);
  nose.position.set(-1.1, 1.62, -2.55);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 10), MATS.beaconAmber);
  beacon.position.set(-1.45, 1.9, -2.55);
  root.add(nose, beacon);

  // Front-center Red Engine Cowling + Black Air Cleaner + Tall Vertical Silver Exhaust + Red Safety Rails!
  const engineHood = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 1.45), MATS.harvRed);
  engineHood.position.set(-0.55, 1.95, -1.65);
  engineHood.castShadow = true;
  const airFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.45, 10), MATS.steelDark);
  airFilter.rotation.x = Math.PI / 2;
  airFilter.position.set(-0.65, 2.52, -1.65);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 1.55, 10), MATS.steelGalv);
  exhaust.position.set(-0.35, 3.02, -1.55);
  const exhaustTip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.28, 8), MATS.steelDark);
  exhaustTip.position.set(-0.35, 3.85, -1.48);
  exhaustTip.rotation.x = 0.35;
  root.add(engineHood, airFilter, exhaust, exhaustTip);

  // Red tubular safety guardrail frame in front of belts (distinctive Photo 1 detail!)
  const railMat = MATS.harvRed;
  for (const [rx, ry, rz, rw, rh, rd] of [
    [0.55, 2.45, -1.75, 1.1, 0.06, 0.06],
    [0.55, 1.95, -1.75, 1.1, 0.06, 0.06],
    [0.02, 1.95, -1.75, 0.06, 1.05, 0.06],
    [1.08, 1.95, -1.75, 0.06, 1.05, 0.06]
  ]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), railMat);
    r.position.set(rx, ry, rz);
    root.add(r);
  }

  // 3 Iconic Vertical Black Cleated Belts + 3 Huge RED Cylindrical Top Drum Housings + YELLOW Horizontal Drive Shafts!
  const drumXs = [-1.65, 0.0, 1.65];
  const drums = [];
  drumXs.forEach(dx => {
    // Red upright twin side frames
    for (const sx of [-0.46, 0.46]) {
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.65, 0.34), MATS.harvRed);
      upright.position.set(dx + sx, 2.45, -0.35);
      upright.castShadow = true;
      root.add(upright);
    }
    // Wide vertical black cleated conveyor belt
    const vBelt = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.45, 0.16), MATS.belt);
    vBelt.position.set(dx, 2.35, -0.35);
    vBelt.rotation.x = 0.08;
    root.add(vBelt);

    // Big cylindrical RED drum hood crowning each elevator belt!
    const drumHood = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.88, 16), MATS.harvRed);
    drumHood.rotation.z = Math.PI / 2;
    drumHood.position.set(dx, 3.65, -0.25);
    drumHood.castShadow = true;
    root.add(drumHood);
    drums.push(drumHood);
  });

  // Two bright YELLOW horizontal PTO drive shafts connecting all 3 red cylindrical drums!
  for (const sy of [3.65, 3.05]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.9, 10), MATS.yellowShaft);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0, sy, -0.25);
    root.add(shaft);
  }

  // 4 High-clearance agricultural wheels
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.66, 0.66, 0.4, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.42, 10);
  rimGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-2.15, -2.0], [2.15, -2.0], [-2.15, 2.0], [2.15, 2.0]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 0.28), MATS.harvRed);
    leg.position.set(wx, 1.0, wz);
    root.add(leg);

    const wGroup = new THREE.Group();
    wGroup.position.set(wx, 0.66, wz);
    const tire = new THREE.Mesh(wheelGeo, MATS.rubber);
    const rim = new THREE.Mesh(rimGeo, MATS.steelLight);
    tire.castShadow = true;
    wGroup.add(tire, rim);
    root.add(wGroup);
    wheels.push(wGroup);
  }

  // Dynamic 3–7 Seated Manual Pickers down among the tobacco rows (default 5 men!)
  const pickerSlots = [
    [-1.9, 0.45, -1.65], [1.9, 0.45, -1.65],
    [-1.9, 0.45, -0.25], [1.9, 0.45, -0.25],
    [0.0,  0.45, -1.25],
    [-1.9, 0.45,  1.05], [1.9, 0.45,  1.05]
  ];
  const pickers = [];
  const pickerColors = [0x16a34a, 0x2563eb, 0xea580c, 0x0284c7, 0xd97706, 0x7c3aed, 0x059669];
  pickerSlots.forEach(([px, py, pz], idx) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), MATS.steelDark);
    seat.position.set(px, py + 0.15, pz);
    const w = createWorker(pickerColors[idx % pickerColors.length], true, true);
    w.position.set(px, py, pz);
    w.rotation.y = px < 0 ? Math.PI / 2 : (px > 0 ? -Math.PI / 2 : 0);
    const holder = new THREE.Group();
    holder.add(seat, w);
    holder.userData = { worker: w };
    root.add(holder);
    pickers.push(holder);
  });

  // Huge Rear Galvanized WIRE-MESH Collecting Cage + Red Tapered Lower Hopper (exact Photo 1!)
  const binPivot = new THREE.Group();
  binPivot.position.set(0, 1.45, 0.45);
  root.add(binPivot);

  const cageW = 4.35, cageH = 2.6, cageD = 3.15;
  // Red tapered steel lower trough
  const lowerBin = new THREE.Mesh(new THREE.BoxGeometry(cageW - 0.1, 0.85, cageD - 0.1), MATS.harvRed);
  lowerBin.position.set(0, 0.42, cageD / 2);
  lowerBin.castShadow = true;
  binPivot.add(lowerBin);

  // Upper galvanized wire-mesh translucent cage (you see the green leaves inside!)
  const upperCage = new THREE.Mesh(new THREE.BoxGeometry(cageW, cageH - 0.75, cageD), MATS.wireMesh);
  upperCage.position.set(0, 0.85 + (cageH - 0.75) / 2, cageD / 2);
  binPivot.add(upperCage);

  // Galvanized top perimeter angle-iron frame on the wire cage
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

  // Green tobacco mass visible through the wire-mesh rear cage!
  const binFill = new THREE.Mesh(new THREE.BoxGeometry(cageW - 0.24, cageH - 0.25, cageD - 0.24), MATS.greenLeaf);
  binFill.position.set(0, 1.35, cageD / 2);
  binPivot.add(binFill);

  function setPickerCount(count) {
    pickers.forEach((p, i) => { p.visible = i < count; });
  }

  function updateVisuals(dt, movingSpeed, fillRatio, dumpAngle) {
    wheels.forEach(w => { w.rotation.x -= dt * movingSpeed * 1.4; });
    const t = performance.now() * 0.005;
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

// ==================== PHOTO 2 & 3: CASE INTERNATIONAL 7230 TRACTOR + BENNE GODIOT ====================
// Photo 2: Case IH 7230 (Red squared hood, black side stripe + silver 7230 badge, slanted silver grille,
// vertical perforated chrome exhaust stack at right cab A-pillar, red cab roof + amber beacon, silver rims!)
// Photo 3: Benne Godiot (Teal-blue vertical-ribbed lower body + GODIOT badge, bright red-orange upper
// réhausses extensions, rear diagonal red tailgate arm, red chassis, tandem axles with silver rims & red hubs!)
export function createTractorBenne(modelCode = '7230') {
  const root = new THREE.Group();

  // --- TRACTOR: CASE INTERNATIONAL 7230 / 7220 (faces +Z forward) ---
  const tractor = new THREE.Group();
  tractor.position.set(0, 0, 3.15);
  root.add(tractor);

  // Lower black chassis & front weight bumper
  const lowerChassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 3.6), MATS.steelDark);
  lowerChassis.position.set(0, 1.05, 0.55);
  tractor.add(lowerChassis);
  const frontWeights = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.45, 0.48), MATS.steelDark);
  frontWeights.position.set(0, 1.05, 2.55);
  tractor.add(frontWeights);

  // Long squared-off Case IH Red Hood (upper section)
  const hoodRed = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 2.55), MATS.caseRed);
  hoodRed.position.set(0, 2.02, 1.15);
  hoodRed.castShadow = true;
  tractor.add(hoodRed);

  // Iconic Case International 7230 Black & Silver Side Stripe Decal Panels!
  const decalMat = new THREE.MeshStandardMaterial({
    map: modelCode === '7220' ? TEX.case7220 : TEX.case7230,
    roughness: 0.4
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

  // Slanted Silver Nose Grille & Twin Headlights (exact Photo 2 Case Magnum face!)
  const noseSilver = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.96, 0.24), MATS.caseSilver);
  noseSilver.position.set(0, 1.62, 2.42);
  noseSilver.rotation.x = 0.14;
  const grilleDark = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.26), MATS.steelDark);
  grilleDark.position.set(0, 1.48, 2.45);
  grilleDark.rotation.x = 0.14;
  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.26), MATS.whiteTank);
  lightBar.position.set(0, 1.94, 2.44);
  tractor.add(noseSilver, grilleDark, lightBar);

  // Black-framed Glass Cab + Red Roof Cap + Rear Amber Beacon + Mirrors
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.64, 1.48, 1.68), MATS.glass);
  cabGlass.position.set(0, 2.42, -0.78);
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.18, 1.88), MATS.caseRed);
  cabRoof.position.set(0, 3.24, -0.78);
  cabRoof.castShadow = true;
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.22, 8), MATS.beaconAmber);
  beacon.position.set(-0.85, 3.45, -1.62);
  tractor.add(cabGlass, cabRoof, beacon);

  // Cab corner black pillars
  for (const [cx, cz] of [[-0.81, -1.6], [0.81, -1.6], [-0.81, 0.04], [0.81, 0.04]]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.52, 0.09), MATS.steelDark);
    pillar.position.set(cx, 2.42, cz);
    tractor.add(pillar);
  }

  // Iconic Vertical Chrome Perforated Exhaust Muffler Stack (exact Photo 2 right-front A-pillar!)
  const exhaustStack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.72, 12), MATS.exhaustChrome);
  exhaustStack.position.set(-0.86, 2.48, 0.12);
  const exhaustTop = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.36, 10), MATS.steelDark);
  exhaustTop.position.set(-0.86, 3.48, 0.12);
  tractor.add(exhaustStack, exhaustTop);

  // Red rear fenders & black front mudguards
  for (const fx of [-1.18, 1.18]) {
    const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 1.45), MATS.caseRed);
    rearFender.position.set(fx, 2.02, -0.92);
    const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 1.05), MATS.steelDark);
    frontFender.position.set(fx * 0.9, 1.48, 1.68);
    tractor.add(rearFender, frontFender);
  }

  const driver = createWorker(0x1e3a8a, true, false);
  driver.position.set(0, 1.68, -0.82);
  tractor.add(driver);

  // Chunky Case IH Tires with SILVER Rims (Photo 2!)
  const wheels = [];
  const makeWheel = (r, w, x, y, z, parent, rimMat = MATS.caseSilver, hubMat = MATS.steelDark) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), MATS.rubber);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, w + 0.06, 8), hubMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, rim, hub);
    parent.add(wg);
    wheels.push(wg);
  };
  makeWheel(0.96, 0.56, -1.16, 0.96, -0.85, tractor, MATS.caseSilver, MATS.steelDark);
  makeWheel(0.96, 0.56,  1.16, 0.96, -0.85, tractor, MATS.caseSilver, MATS.steelDark);
  makeWheel(0.68, 0.44, -1.04, 0.68,  1.68, tractor, MATS.caseSilver, MATS.steelDark);
  makeWheel(0.68, 0.44,  1.04, 0.68,  1.68, tractor, MATS.caseSilver, MATS.steelDark);

  // Red Drawbar Hitch
  const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 2.0), MATS.godiotRed);
  hitch.position.set(0, 0.78, 0.72);
  root.add(hitch);

  // --- TRAILER: BENNE GODIOT (Photo 3 Exact Two-Tone Teal-Blue + Red-Orange Réhausses!) ---
  const trailer = new THREE.Group();
  trailer.position.set(0, 0, -2.75);
  root.add(trailer);

  // Red-orange chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.3, 5.2), MATS.godiotRed);
  chassis.position.y = 0.88;
  trailer.add(chassis);

  // Twin Tandem Axles with Silver Rims & RED Hubs (exact Photo 3 match!)
  for (const tz of [-1.25, 0.35]) {
    makeWheel(0.62, 0.44, -1.12, 0.62, tz, trailer, MATS.caseSilver, MATS.godiotRed);
    makeWheel(0.62, 0.44,  1.12, 0.62, tz, trailer, MATS.caseSilver, MATS.godiotRed);
  }

  // Tipping Dump Bed Pivot (rear hinge)
  const bedPivot = new THREE.Group();
  bedPivot.position.set(0, 1.04, -2.55);
  trailer.add(bedPivot);

  const bedL = 5.35, bedW = 2.38;
  // Lower Teal-Blue Body (height 1.02m)
  const blueBody = new THREE.Mesh(new THREE.BoxGeometry(bedW, 1.02, bedL), MATS.godiotBlue);
  blueBody.position.set(0, 0.51, bedL / 2);
  blueBody.castShadow = true;
  bedPivot.add(blueBody);

  // Vertical structural ribs along the teal-blue sides (exact Photo 3!)
  for (let rz = 0.55; rz < bedL - 0.3; rz += 0.85) {
    for (const sx of [-bedW / 2 - 0.03, bedW / 2 + 0.03]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.02, 0.09), MATS.godiotBlue);
      rib.position.set(sx, 0.51, rz);
      bedPivot.add(rib);
    }
  }

  // GODIOT white/red logo decal on both teal-blue sides!
  const godiotMat = new THREE.MeshStandardMaterial({ map: TEX.godiotLogo, roughness: 0.4 });
  for (const side of [-1, 1]) {
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.28), godiotMat);
    badge.position.set(side * (bedW / 2 + 0.04), 0.62, 3.6);
    badge.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    bedPivot.add(badge);
  }

  // Upper Bright Red-Orange High-Volume Extensions ("Réhausses", height 0.92m on top of blue body!)
  const redExt = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.02, 0.92, bedL - 0.02), MATS.godiotRed);
  redExt.position.set(0, 1.02 + 0.46, bedL / 2);
  redExt.castShadow = true;
  bedPivot.add(redExt);

  // Rear diagonal red-orange hydraulic tailgate cheek & arm (iconic Photo 3 left-side feature!)
  for (const side of [-1, 1]) {
    const tailArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 2.2), MATS.godiotRed);
    tailArm.position.set(side * (bedW / 2 + 0.04), 0.72, 1.1);
    tailArm.rotation.x = -0.15;
    bedPivot.add(tailArm);
  }

  // Green tobacco load inside the tall Godiot benne
  const loadMesh = new THREE.Mesh(new THREE.BoxGeometry(bedW - 0.22, 1.85, bedL - 0.25), MATS.greenLeaf);
  loadMesh.position.set(0, 1.05, bedL / 2);
  bedPivot.add(loadMesh);

  function updateVisuals(dt, speed, fillRatio, tipAmount) {
    wheels.forEach(w => { w.rotation.x += dt * speed * 1.4; });
    const r = Math.max(0.02, Math.min(1.12, fillRatio));
    loadMesh.visible = fillRatio > 0.01;
    loadMesh.scale.y = r;
    loadMesh.position.y = 0.14 + r * 0.95;
    bedPivot.rotation.x = -tipAmount * 0.76;
  }

  root.scale.setScalar(0.84);
  tagInspectable(root, 'TRACTOR');
  return { root, updateVisuals };
}

// ==================== PHOTO 5: JCB 540 TELEHANDLER ("JCB MANITOU") ====================
// Exact match to Photo 5: Signature JCB Construction Yellow sloped right-side engine hood with JCB decal,
// black lower skirt & mudguards, left panoramic black-framed glass cab, heavy 3-stage JCB yellow boom
// with black headstock & tapered forks, front vertical yellow stabilizer legs, 4 equal yellow-rimmed wheels!
export function createManitou() {
  const root = new THREE.Group();

  // Lower black frame & skirt
  const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 3.85), MATS.steelDark);
  lowerSkirt.position.set(0, 0.92, -0.2);
  root.add(lowerSkirt);

  // JCB Yellow rear chassis & sloped right-side engine hood (Photo 5!)
  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.05, 1.55), MATS.jcbYellow);
  rearBody.position.set(0, 1.38, -1.52);
  rearBody.castShadow = true;
  root.add(rearBody);

  const enginePod = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.85, 2.05), MATS.jcbYellow);
  enginePod.position.set(0.56, 1.42, 0.15);
  enginePod.castShadow = true;
  root.add(enginePod);

  // JCB Logo Decal on right engine hood
  const jcbDecalMat = new THREE.MeshStandardMaterial({ map: TEX.jcbLogo, roughness: 0.38 });
  const jcbBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.34), jcbDecalMat);
  jcbBadge.rotation.y = Math.PI / 2;
  jcbBadge.position.set(1.08, 1.5, 0.15);
  root.add(jcbBadge);

  // Left-side black-framed panoramic glass cab (curved front windscreen feel)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.36, 1.92), MATS.glass);
  cab.position.set(-0.56, 2.1, 0.08);
  const cabTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 2.02), MATS.steelDark);
  cabTop.position.set(-0.56, 2.82, 0.08);
  for (const [px, pz] of [[-1.08, -0.86], [-0.04, -0.86], [-1.08, 1.0], [-0.04, 1.0]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 0.08), MATS.steelDark);
    post.position.set(px, 2.1, pz);
    root.add(post);
  }
  root.add(cab, cabTop);

  // Front vertical JCB yellow stabilizer outrigger legs ahead of front axle (distinctive Photo 5 detail!)
  for (const sx of [-0.88, 0.88]) {
    const stab = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.22, 0.24), MATS.jcbYellow);
    stab.position.set(sx, 0.92, 2.08);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.38), MATS.steelDark);
    pad.position.set(sx, 0.3, 2.08);
    root.add(stab, pad);
  }

  // Black wheel arch fenders
  for (const [fx, fz] of [[-1.16, 1.15], [1.16, 1.15], [-1.16, -1.35], [1.16, -1.35]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 1.08), MATS.steelDark);
    f.position.set(fx, 1.46, fz);
    root.add(f);
  }

  const operator = createWorker(0x1e293b, true, false);
  operator.position.set(-0.56, 1.48, 0.05);
  root.add(operator);

  // 4 Equal-sized Rough-Terrain Tires with BRIGHT JCB YELLOW Rims & Black Hubs (exact Photo 5!)
  const wheels = [];
  for (const [wx, wz] of [[-1.18, 1.15], [1.18, 1.15], [-1.18, -1.35], [1.18, -1.35]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.68, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.44, 16), MATS.rubber);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.46, 12), MATS.jcbYellow);
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 8), MATS.steelDark);
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, rim, hub);
    root.add(wg);
    wheels.push(wg);
  }

  // Heavy JCB YELLOW 3-Stage Telescopic Boom (Photo 5!)
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.35, 1.82, -1.65);
  root.add(boomPivot);

  const boomOuter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 3.8), MATS.jcbYellow);
  boomOuter.position.set(0, 0, 1.9);
  boomOuter.castShadow = true;
  const boomCap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 0.25), MATS.steelDark);
  boomCap.position.set(0, 0, 3.72);
  boomPivot.add(boomOuter, boomCap);

  const boomInner = new THREE.Group();
  boomInner.position.set(0, 0, 3.4);
  boomPivot.add(boomInner);

  const boomExt = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 1.8), MATS.jcbYellow);
  boomExt.position.set(0, 0, 0.45);
  // Downward-angled JCB boom nose head
  const boomHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.65), MATS.jcbYellow);
  boomHead.position.set(0, -0.18, 1.42);
  boomHead.rotation.x = 0.55;
  boomInner.add(boomExt, boomHead);

  // Black Quick-Hitch Carriage & Tapered Pallet Forks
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

  // Carried Galvanized Tobacco Container on forks
  const carriedContainer = createTobaccoContainer(COLORS.tobaccoGreen);
  carriedContainer.position.set(0, 0.08, 0.94);
  carriedContainer.visible = false;
  forkPivot.add(carriedContainer);

  function updateVisuals(dt, speed, boomPitch, boomReach, forkTilt, carryState) {
    wheels.forEach(w => { w.rotation.x += dt * speed * 1.6; });
    boomPivot.rotation.x = -boomPitch;
    boomInner.position.z = 3.1 + boomReach * 1.4;
    forkPivot.rotation.x = boomPitch + forkTilt;

    if (carryState && carryState.active) {
      carriedContainer.visible = true;
      carriedContainer.userData.setFill(carryState.fill, carryState.fourches, carryState.color);
    } else {
      carriedContainer.visible = false;
    }
  }

  root.scale.setScalar(0.84);
  tagInspectable(root, 'MANITOU');
  return { root, updateVisuals };
}

// ==================== COURTYARD STORED CONTAINERS ====================
export function createYardContainers() {
  const g = new THREE.Group();
  for (const pos of LAYOUT.yardContainers) {
    const c = createTobaccoContainer(COLORS.tobaccoGreen);
    c.userData.setFill(0, 0);
    c.position.set(pos.x, 0.05, pos.z);
    g.add(c);
  }
  return g;
}
