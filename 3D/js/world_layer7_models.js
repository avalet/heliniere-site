import * as THREE from 'three';

// Shared lightweight materials cache for 60 FPS mobile & desktop rendering
const matCache = new Map();
function getMat(hex, rough = 0.72, metal = 0.08, extra = null) {
  const key = `${hex}_${rough}_${metal}_${extra ? JSON.stringify(extra) : ''}`;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, ...(extra || {}) });
  matCache.set(key, m);
  return m;
}

const MAT_TIRE = getMat(0x1c1e22, 0.92, 0.04);
const MAT_RIM = getMat(0xc8ced4, 0.35, 0.65);
const MAT_GLASS = getMat(0x283c4c, 0.14, 0.45);
const MAT_DARK = getMat(0x24282e, 0.70, 0.25);
const MAT_CHROME = getMat(0xd8dee4, 0.24, 0.80);
const MAT_HEADLIGHT = getMat(0xfff4c8, 0.20, 0.10, { emissive: 0xffe8a0, emissiveIntensity: 0.45 });
const MAT_SKIN = getMat(0xe8be9e, 0.80, 0.0);
const MAT_BEACON_BLUE = getMat(0x1e6cff, 0.2, 0.1, { emissive: 0x1e6cff, emissiveIntensity: 0.95 });
const MAT_BEACON_AMBER = getMat(0xffa41b, 0.25, 0.1, { emissive: 0xff9400, emissiveIntensity: 0.85 });

const CAR_PAINTS = [
  0xd8dde2, 0x262c34, 0x9aa4b0, 0x1e4b8a, 0xc22828, 0xe8e4d8,
  0x2e5e3c, 0xd49a24, 0x6b2832, 0x426e8c, 0xb85828, 0x525862,
];

const PERSON_TOPS = [
  0xc83a34, 0x285a9c, 0x3b7a42, 0xe0a224, 0xe8e4da,
  0x78488c, 0xd86e34, 0x2c3e50, 0xd8e030, 0x9c4a58,
];
const PERSON_BOTS = [0x2a3b52, 0x3a3632, 0x585248, 0x22262c, 0x4c5844, 0x6e5c48];
const DOG_COLS = [0xb8864b, 0x2e2a26, 0xe2d6be, 0x7c4c2c, 0x9a948c];

// ==================== 1. 22 DISTINCT PROCEDURAL CAR / TRUCK / BUS / MOTO MODELS ====================
export function createCarModel(modelId, colorIdx = 0) {
  const root = new THREE.Group();
  const paintHex = CAR_PAINTS[colorIdx % CAR_PAINTS.length];
  let bodyMat = getMat(paintHex, 0.36, 0.28);
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0x8a1414, roughness: 0.3, emissive: 0xff1818, emissiveIntensity: 0.22 });
  const wheels = [];
  let emergencyBeacon = null;

  const addWheel = (x, y, z, r = 0.34, w = 0.22) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 10), MAT_TIRE);
    tire.rotation.z = Math.PI * 0.5;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 8), MAT_RIM);
    rim.rotation.z = Math.PI * 0.5;
    wg.add(tire, rim);
    root.add(wg);
    wheels.push(wg);
  };

  const addLights = (halfW, frontZ, rearZ, y = 0.62) => {
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), MAT_HEADLIGHT);
      hl.position.set(sx * (halfW - 0.24), y, frontZ + 0.02);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, 0.06), brakeMat);
      tl.position.set(sx * (halfW - 0.24), y, rearZ - 0.02);
      root.add(hl, tl);
    }
  };

  const addBox = (w, h, l, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    root.add(m);
    return m;
  };

  if (modelId === 'motorcycle') {
    bodyMat = getMat(colorIdx % 2 === 0 ? 0xcc2424 : 0x1e4ea8, 0.3, 0.35);
    addWheel(0, 0.32, 0.72, 0.32, 0.14);
    addWheel(0, 0.32, -0.72, 0.32, 0.14);
    addBox(0.34, 0.44, 1.35, 0, 0.66, 0, bodyMat);
    addBox(0.56, 0.08, 0.12, 0, 1.02, 0.48, MAT_DARK);
    // Rider with helmet
    addBox(0.36, 0.56, 0.32, 0, 1.24, -0.15, getMat(0x22262c, 0.75, 0.05));
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), getMat(0xf0f2f4, 0.25, 0.1));
    helm.position.set(0, 1.66, -0.08);
    root.add(helm);
    addLights(0.24, 0.82, -0.82, 0.76);
    return { root, wheels, brakeMat, len: 2.3, emergencyBeacon };
  }

  if (modelId === 'semi_truck') {
    const cabCol = getMat(colorIdx % 2 === 0 ? 0xc62626 : 0x1e4c8e, 0.38, 0.22);
    const trlMat = getMat(colorIdx % 3 === 0 ? 0xf2f4f2 : (colorIdx % 3 === 1 ? 0xdce4ee : 0x264878), 0.52, 0.08);
    // Cab (front +Z)
    addBox(2.42, 2.35, 2.35, 0, 1.95, 4.45, cabCol);
    addBox(2.34, 0.76, 0.12, 0, 2.38, 5.62, MAT_GLASS);
    addBox(2.42, 0.48, 2.45, 0, 0.62, 4.40, MAT_DARK);
    // Long articulated freight trailer
    addBox(2.50, 2.85, 8.8, 0, 2.48, -1.55, trlMat);
    addBox(2.25, 0.45, 8.5, 0, 0.86, -1.55, MAT_DARK);
    for (const wz of [4.85, 3.25, -3.2, -4.4, -5.4]) {
      addWheel(-1.18, 0.52, wz, 0.52, 0.30);
      addWheel(1.18, 0.52, wz, 0.52, 0.30);
    }
    addLights(1.15, 5.64, -5.96, 0.82);
    return { root, wheels, brakeMat, len: 12.2, emergencyBeacon };
  }

  if (modelId === 'tanker_truck') {
    addBox(2.36, 2.15, 2.25, 0, 1.85, 3.65, getMat(0xeef0ec, 0.38, 0.18));
    addBox(2.28, 0.72, 0.12, 0, 2.24, 4.78, MAT_GLASS);
    addBox(2.20, 0.42, 6.2, 0, 0.86, -0.75, MAT_DARK);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.10, 1.10, 6.2, 12), MAT_CHROME);
    tank.rotation.x = Math.PI * 0.5;
    tank.position.set(0, 2.18, -0.75);
    tank.castShadow = true;
    root.add(tank);
    for (const wz of [3.95, 2.35, -2.0, -3.2]) {
      addWheel(-1.12, 0.48, wz, 0.48, 0.28);
      addWheel(1.12, 0.48, wz, 0.48, 0.28);
    }
    addLights(1.12, 4.80, -3.86, 0.82);
    return { root, wheels, brakeMat, len: 9.2, emergencyBeacon };
  }

  if (modelId === 'school_bus') {
    // Aléop / French regional coach (bright yellow-white with dark glass strip)
    addBox(2.45, 2.48, 9.6, 0, 1.82, 0, getMat(0xf0c224, 0.42, 0.12));
    addBox(2.48, 0.78, 9.1, 0, 2.24, 0.1, MAT_GLASS);
    addBox(2.32, 0.24, 9.4, 0, 3.12, 0, getMat(0xf4f4f0, 0.48, 0.05));
    for (const wz of [3.2, -2.8]) {
      addWheel(-1.16, 0.48, wz, 0.48, 0.28);
      addWheel(1.16, 0.48, wz, 0.48, 0.28);
    }
    addLights(1.14, 4.82, -4.82, 0.82);
    return { root, wheels, brakeMat, len: 10.2, emergencyBeacon };
  }

  if (modelId === 'box_truck' || modelId === 'flatbed_truck') {
    const isFlat = modelId === 'flatbed_truck';
    addBox(2.12, 1.75, 1.95, 0, 1.52, 2.25, getMat(isFlat ? 0xdc681c : 0xf2f4f2, 0.4, 0.15));
    addBox(2.04, 0.65, 0.12, 0, 1.88, 3.24, MAT_GLASS);
    if (isFlat) {
      addBox(2.18, 0.34, 4.3, 0, 0.96, -1.0, MAT_DARK);
      addBox(1.85, 0.85, 3.4, 0, 1.56, -0.9, getMat(0xb68a52, 0.88, 0.02)); // timber load
    } else {
      addBox(2.26, 2.25, 4.4, 0, 2.02, -1.05, getMat(0xf0f2ee, 0.52, 0.06));
    }
    for (const wz of [2.45, -1.85]) {
      addWheel(-1.02, 0.42, wz, 0.42, 0.25);
      addWheel(1.02, 0.42, wz, 0.42, 0.25);
    }
    addLights(0.98, 3.24, -3.26, 0.72);
    return { root, wheels, brakeMat, len: 7.0, emergencyBeacon };
  }

  if (modelId === 'camper_rv') {
    addBox(2.22, 2.28, 6.2, 0, 1.66, -0.25, getMat(0xf6f6f2, 0.45, 0.06));
    addBox(2.26, 0.26, 6.0, 0, 1.52, -0.25, getMat(0x2e6498, 0.4, 0.15));
    addBox(2.05, 0.92, 1.65, 0, 1.04, 2.7, getMat(0xf0f2ee, 0.42, 0.1));
    addBox(2.10, 0.68, 0.95, 0, 1.82, 2.28, MAT_GLASS);
    for (const wz of [2.25, -1.85]) {
      addWheel(-1.04, 0.40, wz, 0.40, 0.24);
      addWheel(1.04, 0.40, wz, 0.40, 0.24);
    }
    addLights(0.98, 3.54, -3.36, 0.70);
    return { root, wheels, brakeMat, len: 7.2, emergencyBeacon };
  }

  if (modelId === 'van_master' || modelId === 'van_laposte' || modelId === 'ambulance_vsav') {
    const isPoste = modelId === 'van_laposte';
    const isAmb = modelId === 'ambulance_vsav';
    const vCol = isPoste ? 0xf2c618 : (isAmb ? 0xf6f6f4 : 0xedf0ee);
    const L = isPoste ? 4.35 : 5.45;
    const H = isPoste ? 1.55 : 1.98;
    addBox(1.98, H, L, 0, 0.36 + H * 0.5, -0.1, getMat(vCol, 0.42, 0.12));
    addBox(1.88, 0.62, 1.25, 0, 0.36 + H - 0.38, L * 0.34, MAT_GLASS);
    if (isAmb) {
      addBox(2.02, 0.24, L * 0.94, 0, 0.98, -0.1, getMat(0xd62424, 0.35, 0.1));
      emergencyBeacon = addBox(0.92, 0.16, 0.22, 0, 0.36 + H + 0.08, L * 0.24, MAT_BEACON_BLUE);
    }
    for (const wz of [L * 0.33, -L * 0.33]) {
      addWheel(-0.96, 0.38, wz, 0.38, 0.23);
      addWheel(0.96, 0.38, wz, 0.38, 0.23);
    }
    addLights(0.92, L * 0.5 - 0.08, -L * 0.5 - 0.10, 0.68);
    return { root, wheels, brakeMat, len: L + 0.6, emergencyBeacon };
  }

  if (modelId === 'pickup_4x4') {
    addBox(1.94, 0.72, 5.15, 0, 0.80, 0, bodyMat);
    addBox(1.78, 0.74, 2.05, 0, 1.48, 0.48, bodyMat);
    addBox(1.82, 0.56, 1.75, 0, 1.50, 0.52, MAT_GLASS);
    // Open rear cargo bed interior
    addBox(1.66, 0.36, 1.85, 0, 0.98, -1.52, MAT_DARK);
    for (const wz of [1.62, -1.58]) {
      addWheel(-0.94, 0.42, wz, 0.42, 0.26);
      addWheel(0.94, 0.42, wz, 0.42, 0.26);
    }
    addLights(0.90, 2.58, -2.58, 0.76);
    return { root, wheels, brakeMat, len: 5.5, emergencyBeacon };
  }

  if (modelId === 'citroen_2cv') {
    // Classic French Citroën 2CV silhouette (narrow hood, arched roof, round headlights)
    bodyMat = getMat(colorIdx % 3 === 0 ? 0x628eb8 : (colorIdx % 3 === 1 ? 0xd44638 : 0xe4d4a2), 0.44, 0.14);
    addBox(1.48, 0.56, 3.85, 0, 0.62, 0, bodyMat);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.44, 10, 1, false, 0, Math.PI), getMat(0x3a3e42, 0.85, 0.04));
    roof.rotation.z = Math.PI * 0.5;
    roof.scale.set(1.0, 1.0, 1.45);
    roof.position.set(0, 0.88, -0.35);
    root.add(roof);
    addBox(1.46, 0.46, 1.45, 0, 1.12, -0.25, MAT_GLASS);
    for (const wz of [1.22, -1.18]) {
      addWheel(-0.74, 0.30, wz, 0.30, 0.16);
      addWheel(0.74, 0.30, wz, 0.30, 0.16);
    }
    addLights(0.68, 1.92, -1.92, 0.68);
    return { root, wheels, brakeMat, len: 4.2, emergencyBeacon };
  }

  // Remaining passenger car models (10 distinct silhouettes: hatchbacks, sedans, breaks, SUVs, MPV, coupe, Gendarmerie)
  const specs = {
    clio_hatch:   { w: 1.74, l: 4.05, bh: 0.62, ch: 0.56, cl: 2.15, cz: -0.25, wr: 0.33 },
    peugeot_208:  { w: 1.76, l: 4.08, bh: 0.60, ch: 0.54, cl: 2.10, cz: -0.22, wr: 0.33 },
    citroen_c3:   { w: 1.74, l: 3.96, bh: 0.66, ch: 0.60, cl: 2.25, cz: -0.18, wr: 0.34, roofCol: 0xf4f4f0 },
    sedan_508:    { w: 1.84, l: 4.72, bh: 0.60, ch: 0.52, cl: 2.35, cz: -0.10, wr: 0.35 },
    estate_break: { w: 1.84, l: 4.78, bh: 0.62, ch: 0.56, cl: 2.95, cz: -0.42, wr: 0.35 },
    suv_3008:     { w: 1.88, l: 4.52, bh: 0.74, ch: 0.62, cl: 2.55, cz: -0.24, wr: 0.38, roofCol: 0x1e2226 },
    suv_duster:   { w: 1.86, l: 4.42, bh: 0.76, ch: 0.64, cl: 2.50, cz: -0.26, wr: 0.39 },
    mpv_berlingo: { w: 1.86, l: 4.46, bh: 0.74, ch: 0.78, cl: 2.90, cz: -0.35, wr: 0.36 },
    sports_coupe: { w: 1.88, l: 4.48, bh: 0.52, ch: 0.42, cl: 1.95, cz: -0.28, wr: 0.34, forceCol: 0xd42228 },
    gendarmerie:  { w: 1.82, l: 4.46, bh: 0.66, ch: 0.58, cl: 2.52, cz: -0.22, wr: 0.36, forceCol: 0x14326e, roofCol: 0xf4f6fa, gend: true },
  };
  const sp = specs[modelId] || specs.clio_hatch;
  if (sp.forceCol) bodyMat = getMat(sp.forceCol, 0.32, 0.32);

  addBox(sp.w, sp.bh, sp.l, 0, sp.wr + sp.bh * 0.46, 0, bodyMat);
  const cabY = sp.wr + sp.bh * 0.92 + sp.ch * 0.46;
  addBox(sp.w * 0.88, sp.ch, sp.cl, 0, cabY, sp.cz, sp.roofCol ? getMat(sp.roofCol, 0.36, 0.16) : bodyMat);
  addBox(sp.w * 0.91, sp.ch * 0.76, sp.cl * 0.84, 0, cabY - 0.02, sp.cz, MAT_GLASS);
  if (sp.gend) {
    // White door stripe + flashing blue Gendarmerie lightbar!
    addBox(sp.w + 0.03, 0.16, sp.l * 0.72, 0, sp.wr + sp.bh * 0.52, 0, getMat(0xf4f6fa, 0.4, 0.05));
    emergencyBeacon = addBox(0.95, 0.16, 0.24, 0, cabY + sp.ch * 0.58, sp.cz + 0.2, MAT_BEACON_BLUE);
  }
  const wz = sp.l * 0.31;
  addWheel(-sp.w * 0.48, sp.wr, wz, sp.wr, 0.22);
  addWheel(sp.w * 0.48, sp.wr, wz, sp.wr, 0.22);
  addWheel(-sp.w * 0.48, sp.wr, -wz, sp.wr, 0.22);
  addWheel(sp.w * 0.48, sp.wr, -wz, sp.wr, 0.22);
  addLights(sp.w * 0.48, sp.l * 0.5, -sp.l * 0.5, sp.wr + sp.bh * 0.52);

  return { root, wheels, brakeMat, len: sp.l + 0.5, emergencyBeacon };
}

// ==================== 2. ARTICULATED PEOPLE (PROMENADES, DOG-WALKERS, FARM WORKERS, KIDS) ====================
export function createPersonModel(role, topIdx, botIdx, hasHat, dogIdx = -1) {
  const root = new THREE.Group();
  const isKid = role === 'kid';
  const sc = isKid ? 0.68 : 1.0;

  const body = new THREE.Group();
  body.scale.setScalar(sc);
  root.add(body);

  const topMat = getMat(PERSON_TOPS[topIdx % PERSON_TOPS.length], 0.85, 0.0);
  const botMat = getMat(PERSON_BOTS[botIdx % PERSON_BOTS.length], 0.88, 0.0);
  const hairMat = getMat((topIdx + botIdx) % 3 === 0 ? 0x3b2a1e : ((topIdx + botIdx) % 3 === 1 ? 0x7c5c34 : 0x222020), 0.9, 0.0);

  // Legs (articulated at hips)
  const legGeo = new THREE.BoxGeometry(0.14, 0.72, 0.16);
  legGeo.translate(0, -0.36, 0);
  const legL = new THREE.Mesh(legGeo, botMat); legL.position.set(-0.11, 0.76, 0); legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, botMat); legR.position.set(0.11, 0.76, 0); legR.castShadow = true;

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.22), topMat);
  torso.position.set(0, 1.06, 0); torso.castShadow = true;

  // Arms (articulated at shoulders)
  const armGeo = new THREE.BoxGeometry(0.11, 0.52, 0.12);
  armGeo.translate(0, -0.24, 0);
  const armL = new THREE.Mesh(armGeo, topMat); armL.position.set(-0.26, 1.28, 0);
  const armR = new THREE.Mesh(armGeo, topMat); armR.position.set(0.26, 1.28, 0);

  // Head + hair/hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 8), MAT_SKIN);
  head.position.set(0, 1.48, 0);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.set(0, 1.49, -0.01);

  body.add(legL, legR, torso, armL, armR, head, hair);

  if (hasHat) {
    const hatCol = role === 'farm_worker' ? 0xd4b668 : 0x3b4858;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 10), getMat(hatCol, 0.85, 0));
    brim.position.set(0, 1.59, 0.02);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.10, 8), getMat(hatCol, 0.85, 0));
    cap.position.set(0, 1.64, 0);
    body.add(brim, cap);
  }
  if (role === 'promenade') {
    // Hiker backpack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.16), getMat(0x465c42, 0.88, 0));
    pack.position.set(0, 1.08, -0.17);
    body.add(pack);
  }

  // Companion dog on leash!
  let dogGrp = null;
  if (dogIdx >= 0) {
    dogGrp = new THREE.Group();
    const dMat = getMat(DOG_COLS[dogIdx % DOG_COLS.length], 0.88, 0);
    const dBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.54), dMat);
    dBody.position.set(0, 0.34, 0);
    const dHead = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.22), dMat);
    dHead.position.set(0, 0.48, 0.30);
    const dTail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.22), dMat);
    dTail.position.set(0, 0.46, -0.32); dTail.rotation.x = 0.5;
    for (const [lx, lz] of [[-0.08, 0.18], [0.08, 0.18], [-0.08, -0.18], [0.08, -0.18]]) {
      const dl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), dMat);
      dl.position.set(lx, 0.12, lz);
      dogGrp.add(dl);
    }
    dogGrp.add(dBody, dHead, dTail);
    dogGrp.position.set(0.55, 0, 0.85);
    root.add(dogGrp);
    // Visible leash from person's right hand to dog collar
    const leashGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0.26, 0.92, 0.15),
      new THREE.Vector3(0.55, 0.46, 1.05),
    ]);
    root.add(new THREE.Line(leashGeo, new THREE.LineBasicMaterial({ color: 0x3b2a1a })));
  }

  return { root, body, legL, legR, armL, armR, dogGrp };
}

// ==================== 3. 52 DISTINCT WILD & DOMESTIC ANIMAL SPECIES ====================
const ANIMAL_CATALOG = {
  // Livestock (10)
  vache_normande:     { g: 'quad', s: 1.00, c1: 0xf0ece2, c2: 0x6e4424, spots: true, horns: true, loco: 'graze' },
  vache_charolaise:   { g: 'quad', s: 1.02, c1: 0xf4eee0, c2: 0xe6dec8, horns: true, loco: 'graze' },
  vache_primholstein: { g: 'quad', s: 1.00, c1: 0xf6f6f4, c2: 0x1e2024, spots: true, horns: true, loco: 'graze' },
  veau:               { g: 'quad', s: 0.62, c1: 0xc89a64, c2: 0xf2ece0, spots: true, loco: 'graze' },
  cheval_selle:       { g: 'equine', s: 1.05, c1: 0x7c4824, c2: 0x261a12, loco: 'trot' },
  poney_shetland:     { g: 'equine', s: 0.66, c1: 0x9c6234, c2: 0x422a18, loco: 'graze' },
  ane_mayenne:        { g: 'equine', s: 0.78, c1: 0x86847e, c2: 0x4a4844, longEars: true, loco: 'graze' },
  mouton_vendeen:     { g: 'wool', s: 0.54, c1: 0xf0ede2, c2: 0x36322c, loco: 'graze' },
  chevre_alpine:      { g: 'quad', s: 0.52, c1: 0x8a5c38, c2: 0x22201e, horns: true, loco: 'graze' },
  cochon_fermier:     { g: 'pig', s: 0.56, c1: 0xe8a8a2, c2: 0xd08882, loco: 'wander' },
  // Poultry & Domestic (10)
  poule_rousse:       { g: 'fowl', s: 0.34, c1: 0xb85828, c2: 0xd62424, loco: 'peck' },
  coq_gaulois:        { g: 'fowl', s: 0.42, c1: 0xc84422, c2: 0x244634, crest: true, loco: 'peck' },
  canard_colvert:     { g: 'duck', s: 0.38, c1: 0x7c6a52, c2: 0x1c5c34, loco: 'swim' },
  oie_fermiere:       { g: 'swan', s: 0.56, c1: 0xf4f4ee, c2: 0xe68422, loco: 'wander' },
  dindon:             { g: 'fowl', s: 0.54, c1: 0x423834, c2: 0xc63228, crest: true, loco: 'peck' },
  pintade:            { g: 'fowl', s: 0.36, c1: 0x525864, c2: 0xdce2e8, loco: 'peck' },
  lapin_clapier:      { g: 'rabbit', s: 0.32, c1: 0xeae4d6, c2: 0x8c6844, loco: 'hop' },
  chien_berger:       { g: 'canid', s: 0.52, c1: 0x242428, c2: 0xf0f0ec, loco: 'trot' },
  chien_promenade:    { g: 'canid', s: 0.48, c1: 0xc89a56, c2: 0x9c7238, loco: 'trot' },
  chat_domestique:    { g: 'canid', s: 0.32, c1: 0xd4843c, c2: 0xf4eee4, loco: 'wander' },
  // Wild Mammals (10)
  chevreuil:          { g: 'deer', s: 0.72, c1: 0xa67444, c2: 0xf0ece0, loco: 'trot' },
  cerf_elaphe:        { g: 'deer', s: 1.04, c1: 0x845430, c2: 0x5e4a36, antlers: true, loco: 'trot' },
  sanglier:           { g: 'pig', s: 0.64, c1: 0x3e322a, c2: 0x261e1a, loco: 'wander' },
  renard_roux:        { g: 'canid', s: 0.46, c1: 0xc85822, c2: 0xf2eee6, bushyTail: true, loco: 'trot' },
  lievre_europe:      { g: 'rabbit', s: 0.38, c1: 0x9a7852, c2: 0x5e4830, loco: 'hop' },
  lapin_garenne:      { g: 'rabbit', s: 0.28, c1: 0x8a7862, c2: 0xf2f0ea, loco: 'hop' },
  blaireau:           { g: 'pig', s: 0.44, c1: 0x62666a, c2: 0xf0f2f2, loco: 'wander' },
  ecureuil_roux:      { g: 'rabbit', s: 0.24, c1: 0xb64a1e, c2: 0x8c3614, bushyTail: true, loco: 'hop' },
  herisson:           { g: 'small', s: 0.22, c1: 0x5c4c3c, c2: 0x8c7a64, loco: 'wander' },
  ragondin:           { g: 'pig', s: 0.36, c1: 0x5a4430, c2: 0x3c2c1e, loco: 'swim' },
  // Water & Wetland Wildlife (10)
  cygne_tubercule:    { g: 'swan', s: 0.78, c1: 0xfafaf6, c2: 0xe67c1e, loco: 'swim' },
  heron_cendre:       { g: 'wader', s: 0.88, c1: 0x949ea6, c2: 0x2e343c, loco: 'wade' },
  aigrette_garzette:  { g: 'wader', s: 0.68, c1: 0xf8f8f6, c2: 0x242628, loco: 'wade' },
  foulque_macroule:   { g: 'duck', s: 0.34, c1: 0x222428, c2: 0xf4f4f0, loco: 'swim' },
  poule_deau:         { g: 'duck', s: 0.32, c1: 0x323438, c2: 0xd62824, loco: 'swim' },
  martin_pecheur:     { g: 'bird', s: 0.34, c1: 0x1688d6, c2: 0xe6681e, loco: 'fly_fast' },
  grenouille_verte:   { g: 'small', s: 0.20, c1: 0x4ca634, c2: 0x2e6e22, loco: 'hop' },
  crapaud_commun:     { g: 'small', s: 0.20, c1: 0x6c5a3c, c2: 0x4c3e2a, loco: 'hop' },
  carpe_etang:        { g: 'fish', s: 0.44, c1: 0xd48c32, c2: 0x8a6434, loco: 'swim_sub' },
  libellule_bleue:    { g: 'insect', s: 0.26, c1: 0x2496e8, c2: 0xcceeff, loco: 'flutter' },
  // Birds, Raptors & Pollinators (12)
  buse_variable:      { g: 'bird', s: 1.05, c1: 0x6c4c30, c2: 0x3c2a1a, loco: 'soar' },
  faucon_crecerelle:  { g: 'bird', s: 0.66, c1: 0xa65c34, c2: 0x46484c, loco: 'soar' },
  corneille_noire:    { g: 'bird', s: 0.46, c1: 0x1e2024, c2: 0x2e3238, loco: 'peck' },
  pie_bavarde:        { g: 'bird', s: 0.44, c1: 0x1e2228, c2: 0xf4f4f2, loco: 'peck' },
  pigeon_ramier:      { g: 'bird', s: 0.48, c1: 0x828c96, c2: 0xdfe4e8, loco: 'fly' },
  faisan_colchide:    { g: 'fowl', s: 0.52, c1: 0xa65224, c2: 0x1c6438, crest: true, loco: 'wander' },
  perdrix_grise:      { g: 'fowl', s: 0.34, c1: 0x8c7c66, c2: 0x6a5a48, loco: 'peck' },
  hirondelle_rustique:{ g: 'bird', s: 0.36, c1: 0x20345c, c2: 0xe6e0d4, loco: 'fly_fast' },
  rouge_gorge:        { g: 'bird', s: 0.24, c1: 0x7c6852, c2: 0xdc5824, loco: 'peck' },
  mesange_bleue:      { g: 'bird', s: 0.22, c1: 0x2c72b8, c2: 0xe8c828, loco: 'fly' },
  papillon_paon:      { g: 'insect', s: 0.28, c1: 0xc83824, c2: 0xf0c228, loco: 'flutter' },
  abeille_bourdon:    { g: 'insect', s: 0.22, c1: 0xe8b818, c2: 0x1e1c1a, loco: 'flutter' },
};

export function createAnimalModel(species) {
  const spec = ANIMAL_CATALOG[species] || ANIMAL_CATALOG.vache_normande;
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(spec.s);
  root.add(body);

  const m1 = getMat(spec.c1, 0.86, 0.02);
  const m2 = getMat(spec.c2, 0.86, 0.02);
  let wingL = null, wingR = null, headGrp = null;

  const box = (w, h, l, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    m.position.set(x, y, z);
    m.castShadow = spec.s >= 0.48;
    body.add(m);
    return m;
  };

  if (spec.g === 'quad' || spec.g === 'equine' || spec.g === 'deer' || spec.g === 'wool' || spec.g === 'pig' || spec.g === 'canid') {
    const isTall = spec.g === 'equine' || spec.g === 'deer';
    const isLow = spec.g === 'pig';
    const bw = spec.g === 'wool' ? 0.92 : (isTall ? 0.62 : 0.78);
    const bh = spec.g === 'wool' ? 0.84 : (isLow ? 0.62 : 0.74);
    const bl = isTall ? 1.85 : (spec.g === 'canid' ? 1.15 : 1.72);
    const legH = isTall ? 1.05 : (isLow ? 0.36 : 0.74);
    const by = legH + bh * 0.45;

    box(bw, bh, bl, 0, by, 0, m1);
    if (spec.spots) {
      box(bw + 0.04, bh * 0.45, bl * 0.36, 0, by + 0.06, 0.25, m2);
      box(bw + 0.04, bh * 0.38, bl * 0.28, 0, by - 0.04, -0.35, m2);
    }
    for (const [lx, lz] of [[-bw * 0.34, bl * 0.34], [bw * 0.34, bl * 0.34], [-bw * 0.34, -bl * 0.34], [bw * 0.34, -bl * 0.34]]) {
      box(0.14, legH, 0.14, lx, legH * 0.5, lz, spec.g === 'wool' ? m2 : m1);
    }

    headGrp = new THREE.Group();
    headGrp.position.set(0, by + bh * 0.25, bl * 0.46);
    const neckH = isTall ? 0.68 : 0.32;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.42, neckH, 0.34), m1);
    neck.position.set(0, neckH * 0.35, 0.14); neck.rotation.x = 0.35;
    const hd = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.46, 0.36, 0.48), spec.g === 'wool' ? m2 : m1);
    hd.position.set(0, neckH * 0.72, 0.32);
    headGrp.add(neck, hd);
    if (spec.horns) {
      for (const sx of [-1, 1]) {
        const hn = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), m2);
        hn.position.set(sx * 0.24, neckH * 0.88, 0.26);
        headGrp.add(hn);
      }
    }
    if (spec.antlers) {
      for (const sx of [-1, 1]) {
        const a1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.06), m2);
        a1.position.set(sx * 0.18, neckH * 0.95 + 0.24, 0.24); a1.rotation.z = -sx * 0.35;
        const a2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.05), m2);
        a2.position.set(sx * 0.32, neckH * 0.95 + 0.36, 0.28);
        headGrp.add(a1, a2);
      }
    }
    if (spec.longEars) {
      for (const sx of [-1, 1]) {
        const er = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), m2);
        er.position.set(sx * 0.14, neckH * 0.95 + 0.12, 0.22);
        headGrp.add(er);
      }
    }
    body.add(headGrp);
    // Tail
    const tLen = spec.bushyTail ? 0.65 : 0.45;
    box(spec.bushyTail ? 0.16 : 0.07, 0.08, tLen, 0, by + 0.06, -bl * 0.5 - tLen * 0.4, m2);
  } else if (spec.g === 'fowl' || spec.g === 'duck' || spec.g === 'swan' || spec.g === 'wader') {
    const isWader = spec.g === 'wader';
    const isSwan = spec.g === 'swan';
    const legH = isWader ? 0.85 : (spec.g === 'duck' ? 0.12 : 0.34);
    const by = legH + 0.26;
    box(0.46, 0.40, 0.72, 0, by, 0, m1);
    if (legH > 0.15) {
      box(0.06, legH, 0.06, -0.10, legH * 0.5, 0, m2);
      box(0.06, legH, 0.06, 0.10, legH * 0.5, 0, m2);
    }
    headGrp = new THREE.Group();
    headGrp.position.set(0, by + 0.14, 0.30);
    const nH = (isSwan || isWader) ? 0.64 : 0.26;
    const nk = new THREE.Mesh(new THREE.BoxGeometry(0.14, nH, 0.14), isSwan ? m1 : m2);
    nk.position.set(0, nH * 0.45, 0.06);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), spec.g === 'duck' ? m2 : m1);
    hd.position.set(0, nH * 0.92, 0.10);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 5), m2);
    beak.rotation.x = Math.PI * 0.5; beak.position.set(0, nH * 0.88, 0.26);
    headGrp.add(nk, hd, beak);
    if (spec.crest) {
      const cr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.14), m2);
      cr.position.set(0, nH + 0.10, 0.08);
      headGrp.add(cr);
    }
    body.add(headGrp);
  } else if (spec.g === 'bird' || spec.g === 'insect') {
    const isIns = spec.g === 'insect';
    box(isIns ? 0.14 : 0.26, isIns ? 0.14 : 0.24, isIns ? 0.52 : 0.68, 0, 0.18, 0, m1);
    const wGeoL = new THREE.BoxGeometry(isIns ? 0.58 : 0.95, 0.04, isIns ? 0.44 : 0.34);
    wGeoL.translate(isIns ? -0.29 : -0.47, 0, 0);
    const wGeoR = new THREE.BoxGeometry(isIns ? 0.58 : 0.95, 0.04, isIns ? 0.44 : 0.34);
    wGeoR.translate(isIns ? 0.29 : 0.47, 0, 0);
    wingL = new THREE.Mesh(wGeoL, m2); wingL.position.set(-0.08, 0.24, 0.02);
    wingR = new THREE.Mesh(wGeoR, m2); wingR.position.set(0.08, 0.24, 0.02);
    body.add(wingL, wingR);
  } else if (spec.g === 'rabbit' || spec.g === 'small') {
    box(0.42, 0.34, 0.62, 0, 0.20, 0, m1);
    box(0.28, 0.26, 0.30, 0, 0.36, 0.30, m1);
    if (spec.g === 'rabbit') {
      box(0.07, 0.34, 0.07, -0.08, 0.58, 0.26, m2);
      box(0.07, 0.34, 0.07, 0.08, 0.58, 0.26, m2);
    }
    if (spec.bushyTail) box(0.14, 0.34, 0.22, 0, 0.42, -0.34, m1);
  } else if (spec.g === 'fish') {
    const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), m1);
    fBody.scale.set(0.55, 0.65, 1.85); fBody.position.set(0, 0, 0);
    const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 4), m2);
    fTail.rotation.x = Math.PI * 0.5; fTail.position.set(0, 0, -0.62);
    body.add(fBody, fTail);
  }

  return { root, body, wingL, wingR, headGrp, loco: spec.loco };
}

// ==================== 4. 4-COLOR TRACTORS + IMPLEMENTS & COMBINE HARVESTERS ====================
export function createColoredTractorWithImplement(bodyHex, rimHex, implType) {
  const root = new THREE.Group();
  const bodyMat = getMat(bodyHex, 0.36, 0.26);
  const rimMat = getMat(rimHex, 0.42, 0.32);
  const wheels = [];
  const spinParts = [];

  const addTrWheel = (x, y, z, r, w) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 12), MAT_TIRE);
    t.rotation.z = Math.PI * 0.5;
    const rm = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.03, 10), rimMat);
    rm.rotation.z = Math.PI * 0.5;
    wg.add(t, rm);
    root.add(wg);
    wheels.push(wg);
  };

  // Tractor chassis, hood, glass cab, driver, amber beacon & luggage weights (+Z forward)
  const tr = new THREE.Group();
  tr.position.set(0, 0, 2.2);
  root.add(tr);

  const box = (parent, w, h, l, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  box(tr, 1.20, 0.68, 3.4, 0, 0.98, 0.35, MAT_DARK);
  box(tr, 1.32, 0.88, 2.25, 0, 1.72, 1.05, bodyMat);
  box(tr, 1.28, 0.66, 0.14, 0, 1.56, 2.20, MAT_DARK); // front grille
  box(tr, 1.58, 1.42, 1.60, 0, 2.28, -0.78, MAT_GLASS);
  box(tr, 1.76, 0.18, 1.80, 0, 3.06, -0.78, bodyMat);
  // Exhaust pipe & flashing amber beacon
  box(tr, 0.10, 1.45, 0.10, 0.72, 2.38, 0.35, MAT_DARK);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.22, 8), MAT_BEACON_AMBER);
  beacon.position.set(-0.76, 3.24, -1.45);
  tr.add(beacon);

  addTrWheel(-1.05, 0.92, 1.15, 0.92, 0.54);
  addTrWheel(1.05, 0.92, 1.15, 0.92, 0.54);
  addTrWheel(-0.98, 0.64, 3.85, 0.64, 0.38);
  addTrWheel(0.98, 0.64, 3.85, 0.64, 0.38);

  // Rear towed agricultural implement (-Z behind tractor)
  const imp = new THREE.Group();
  imp.position.set(0, 0, -2.4);
  root.add(imp);

  if (implType === 'slurry_tanker') {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 5.0, 12), MAT_CHROME);
    tank.rotation.x = Math.PI * 0.5; tank.position.set(0, 1.82, -0.5); tank.castShadow = true;
    imp.add(tank);
    box(imp, 1.65, 0.32, 5.4, 0, 0.84, -0.2, MAT_DARK);
    addTrWheel(-1.12, 0.68, -2.4, 0.68, 0.44);
    addTrWheel(1.12, 0.68, -2.4, 0.68, 0.44);
    addTrWheel(-1.12, 0.68, -3.9, 0.68, 0.44);
    addTrWheel(1.12, 0.68, -3.9, 0.68, 0.44);
  } else if (implType === 'round_baler') {
    box(imp, 2.25, 2.15, 2.85, 0, 1.65, -0.2, bodyMat);
    box(imp, 2.45, 0.42, 0.65, 0, 0.52, 1.35, MAT_DARK); // pickup tine bar
    addTrWheel(-1.15, 0.58, -2.55, 0.58, 0.38);
    addTrWheel(1.15, 0.58, -2.55, 0.58, 0.38);
  } else if (implType === 'crop_sprayer') {
    box(imp, 1.75, 1.55, 2.45, 0, 1.62, 0.1, getMat(0xf0f2ec, 0.42, 0.06));
    // Wide 12 m folding steel sprayer boom!
    box(imp, 12.0, 0.24, 0.22, 0, 1.38, -1.2, bodyMat);
    addTrWheel(-1.05, 0.72, -2.4, 0.72, 0.30);
    addTrWheel(1.05, 0.72, -2.4, 0.72, 0.30);
  } else if (implType === 'hay_tedder') {
    box(imp, 6.2, 0.18, 0.24, 0, 0.85, 0.2, bodyMat);
    for (const rx of [-2.2, -0.75, 0.75, 2.2]) {
      const rot = new THREE.Group();
      rot.position.set(rx, 0.42, -0.1);
      for (let a = 0; a < 4; a++) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.06), rimMat);
        arm.rotation.y = (a * Math.PI) / 4;
        rot.add(arm);
      }
      imp.add(rot);
      spinParts.push(rot);
    }
  } else if (implType === 'plough') {
    const beam = box(imp, 0.22, 0.22, 4.2, 0, 0.92, -0.6, bodyMat);
    beam.rotation.y = 0.26;
    for (let s = 0; s < 5; s++) {
      box(imp, 0.56, 0.62, 0.18, -0.55 + s * 0.28, 0.44, 0.9 - s * 0.82, MAT_DARK);
    }
  } else {
    // seed_drill
    box(imp, 3.6, 1.15, 1.25, 0, 1.32, 0.1, bodyMat);
    box(imp, 3.8, 0.36, 0.65, 0, 0.44, -0.65, MAT_DARK);
    addTrWheel(-1.65, 0.46, -2.35, 0.46, 0.26);
    addTrWheel(1.65, 0.46, -2.35, 0.46, 0.26);
  }

  root.scale.setScalar(0.84);
  return { root, wheels, spinParts, beacon };
}

export function createCombineHarvester(bodyHex, accentHex) {
  const root = new THREE.Group();
  const bodyMat = getMat(bodyHex, 0.36, 0.22);
  const accMat = getMat(accentHex, 0.42, 0.18);
  const wheels = [];

  const addW = (x, y, z, r, w) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 12), MAT_TIRE);
    t.rotation.z = Math.PI * 0.5;
    const rm = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.03, 10), accMat);
    rm.rotation.z = Math.PI * 0.5;
    wg.add(t, rm);
    root.add(wg);
    wheels.push(wg);
  };

  const box = (w, h, l, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    m.position.set(x, y, z); m.castShadow = true;
    root.add(m); return m;
  };

  // Main harvester hull + high panoramic cab + grain tank + unloading auger pipe
  box(3.15, 2.35, 6.4, 0, 2.32, -0.4, bodyMat);
  box(3.22, 0.62, 6.5, 0, 2.65, -0.4, accMat);
  box(2.15, 1.55, 1.85, 0, 3.05, 2.95, MAT_GLASS);
  box(2.30, 0.18, 2.05, 0, 3.88, 2.95, bodyMat);
  // Folded unloading auger tube
  const auger = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.8, 8), getMat(0xf0f2ee, 0.42, 0.15));
  auger.rotation.x = Math.PI * 0.5; auger.position.set(-1.72, 3.25, -1.2);
  root.add(auger);
  // Wide front cutting header + spinning reel!
  box(6.4, 0.72, 1.45, 0, 0.86, 4.55, accMat);
  const reel = new THREE.Group();
  reel.position.set(0, 1.38, 4.95);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.08, 0.08), getMat(0xf2c21e, 0.45, 0.2));
    bar.position.set(0, Math.sin(a) * 0.52, Math.cos(a) * 0.52);
    reel.add(bar);
  }
  root.add(reel);

  addW(-1.62, 0.96, 1.65, 0.96, 0.62);
  addW(1.62, 0.96, 1.65, 0.96, 0.62);
  addW(-1.42, 0.64, -2.55, 0.64, 0.40);
  addW(1.42, 0.64, -2.55, 0.64, 0.40);

  root.scale.setScalar(0.82);
  return { root, wheels, reel };
}
