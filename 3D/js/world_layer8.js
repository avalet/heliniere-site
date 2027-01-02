import * as THREE from 'three';
import { createLayer8Textures, Layer8Batcher } from './world_layer8_assets.js?v=3d31';
import { createCarModel } from './world_layer7_models.js?v=3d30';

// Helper to build a flat ribbon mesh along a polyline at height getH(x,z) + yOff
function buildLineRibbon(pts, width, yOff, getH, mat) {
  if (!pts || pts.length < 2) return null;
  const positions = [];
  const uvs = [];
  const indices = [];
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    if (i > 0) acc += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let tx = next[0] - prev[0];
    let tz = next[1] - prev[1];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    const nx = -tz * (width * 0.5);
    const nz = tx * (width * 0.5);
    const lx = x - nx, lz = z - nz;
    const rx = x + nx, rz = z + nz;
    positions.push(lx, getH(lx, lz) + yOff, lz);
    positions.push(rx, getH(rx, rz) + yOff, rz);
    uvs.push(acc * 0.25, 0, acc * 0.25, 1);
    if (i < pts.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.userData.ribbonPts = pts;
  mesh.userData.ribbonW = width;
  mesh.userData.ribbonYOff = yOff;
  return mesh;
}

function updateRibbonHeights(mesh, getH) {
  const pts = mesh.userData.ribbonPts;
  const w = mesh.userData.ribbonW;
  const yOff = mesh.userData.ribbonYOff;
  if (!pts) return;
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let tx = next[0] - prev[0];
    let tz = next[1] - prev[1];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    const nx = -tz * (w * 0.5);
    const nz = tx * (w * 0.5);
    pos.setY(i * 2, getH(x - nx, z - nz) + yOff);
    pos.setY(i * 2 + 1, getH(x + nx, z + nz) + yOff);
  }
  pos.needsUpdate = true;
}

export async function loadAndBuildLayer8(parentGroup, getTerrainHeightFn, onProgress = () => {}) {
  onProgress('Chargement Layer 8 : 100 micro-détails de rue (signalisation, voirie, mobilier, nature)…', 96);
  const res = await fetch('./data/layer8_1km.json?v=3d32');
  if (!res.ok) throw new Error(`layer8_1km.json HTTP ${res.status}`);
  const data = await res.json();
  const E = data.elements || {};

  let getH = getTerrainHeightFn;
  let layerVisible = true;
  let hiddenByOpaqueRef = false;

  // CRITICAL: parentGroup starts hidden in world_layer1.js — enable it here!
  parentGroup.visible = true;

  const rootGroup = new THREE.Group();
  rootGroup.name = 'Layer8_StreetRealism_Root';
  parentGroup.add(rootGroup);

  const gSign = new THREE.Group(); gSign.name = 'Layer8_SignageMarkings';
  const gUtil = new THREE.Group(); gUtil.name = 'Layer8_UtilitiesDrainage';
  const gFurn = new THREE.Group(); gFurn.name = 'Layer8_FurnitureFronts';
  const gRur = new THREE.Group(); gRur.name = 'Layer8_RuralNature';
  const gPark = new THREE.Group(); gPark.name = 'Layer8_ParkedLocal';
  rootGroup.add(gSign, gUtil, gFurn, gRur, gPark);

  const T = createLayer8Textures();
  const batch = new Layer8Batcher();

  // Shared geometries
  const geoBox = new THREE.BoxGeometry(1, 1, 1);
  const geoCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const geoCone = new THREE.ConeGeometry(0.5, 1, 8);
  const geoSph = new THREE.SphereGeometry(0.5, 8, 6);
  const geoPlane = new THREE.PlaneGeometry(1, 1);
  const geoGround = new THREE.PlaneGeometry(1, 1);
  geoGround.rotateX(-Math.PI / 2);

  // Shared materials
  const matCache = new Map();
  const M = (hex, rough = 0.72, metal = 0.12, extra = null) => {
    const k = `${hex}_${rough}_${metal}_${extra ? JSON.stringify(extra) : ''}`;
    if (!matCache.has(k)) {
      matCache.set(k, new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, ...(extra || {}) }));
    }
    return matCache.get(k);
  };
  const signMat = (tex, transparent = false) => new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.35, metalness: 0.15, side: THREE.DoubleSide,
    transparent, alphaTest: transparent ? 0.35 : 0,
  });
  const decalMat = (tex, opacity = 0.92, rough = 0.85, metal = 0.0) => new THREE.MeshStandardMaterial({
    map: tex, roughness: rough, metalness: metal, transparent: true, opacity,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });

  const mGalv = M(0xb8c0c8, 0.38, 0.68);
  const mDarkIron = M(0x282e34, 0.52, 0.58);
  const mRed = M(0xc82226, 0.38, 0.18);
  const mWhite = M(0xf0f2ee, 0.48, 0.08);
  const mYellow = M(0xe8bc1e, 0.42, 0.12);
  const mBlue = M(0x1852a4, 0.44, 0.14);
  const mGreen = M(0x265c34, 0.58, 0.12);
  const mBeige = M(0xd6d0c0, 0.72, 0.06);
  const mConcrete = M(0xa6a49c, 0.90, 0.02);
  const mWood = M(0x7c5836, 0.86, 0.02);
  const mDarkWood = M(0x4e3622, 0.88, 0.02);
  const mTarp = M(0x2a343c, 0.76, 0.08);
  const mGlass = M(0x98b4c4, 0.14, 0.32, { transparent: true, opacity: 0.55 });
  const mOrange = M(0xe85a1c, 0.40, 0.10);
  const mEarth = M(0x523c26, 0.95, 0.0);
  const mWeed = M(0x588234, 0.92, 0.0);
  const mFlower = M(0xd62e36, 0.78, 0.0);
  const mAmberGlow = M(0xffaa18, 0.2, 0.1, { emissive: 0xff9800, emissiveIntensity: 1.0 });
  const mMirror = M(0xe4eef4, 0.06, 0.95);

  // Sign textures materials
  const smSpeed = [signMat(T.speed30, true), signMat(T.speed50, true), signMat(T.speed70, true), signMat(T.speed80, true)];
  const smVillage = [signMat(T.villageIn), signMat(T.villageOut)];
  const smDanger = [signMat(T.dangerCurve, true), signMat(T.dangerDeer, true), signMat(T.dangerTractor, true), signMat(T.dangerBridge, true)];
  const smYield = signMat(T.yieldTri, true);
  const smPrio = signMat(T.priorityDiam, true);
  const smNoEntry = [signMat(T.sensInterdit, true), signMat(T.noOvertake, true)];
  const smParkP = signMat(T.parkingP);
  const smSchool = signMat(T.schoolWarn, true);
  const smHydPI = signMat(T.hydrantPI);
  const smStreet = signMat(T.streetPlaque);
  const smHouseNum = signMat(T.houseNum);
  const smDog = signMat(T.dogWarn);
  const smElec = signMat(T.elecTag);
  const smFarmSign = signMat(T.farmSign);
  const smFarmStand = signMat(T.farmStand);
  const smChevron = signMat(T.chevronJ4);
  const smKeepRight = signMat(T.keepRightB21, true);
  const smRoute = [signMat(T.routeD962), signMat(T.routeD109)];
  const smBridgeJ3 = signMat(T.bridgeJ3);
  const smTravaux = signMat(T.travaux, true);
  const smMichelin = signMat(T.michelin);
  const smTrailMap = signMat(T.trailMap);
  const smNotice = signMat(T.noticeBoard);

  // Ground decal materials
  const dmZebra = decalMat(T.zebra, 0.90);
  const dmYield = decalMat(T.yieldLine, 0.90);
  const dmArrow = decalMat(T.turnArrow, 0.88);
  const dmBus = decalMat(T.busBay, 0.88);
  const dmMud = decalMat(T.mudTrack, 0.85, 0.95);
  const dmPuddle = decalMat(T.puddle, 0.82, 0.08, 0.45);
  const dmGravel = decalMat(T.gravelSpill, 0.85, 0.95);
  const dmLeaves = decalMat(T.leavesDrift, 0.88, 0.92);
  const dmMoss = decalMat(T.mossPatch, 0.84, 0.94);
  const dmStraw = decalMat(T.strawWisp, 0.86, 0.92);

  // Helper: add a pole + double-sided sign panel
  const addPostSign = (grp, x, z, yaw, postH, panelW, panelH, mat) => {
    batch.add(grp, geoCyl, mGalv, x, z, postH * 0.5 + 0.18, 0, 0, 0, 0.06, postH, 0.06);
    batch.add(grp, geoPlane, mat, x, z, postH + 0.18, 0, yaw, 0, panelW, panelH, 1);
  };

  // Track ribbons, cables, parked cars & animated beacons for height refresh + animation
  const ribbons = [];
  const cables = [];
  const parkedCarEntries = [];
  const flashingBeacons = [];

  const addRibbonList = (grp, list, width, yOff, mat, isGround = true) => {
    for (const item of (list || [])) {
      const m = buildLineRibbon(item.p, width, yOff, getH, mat);
      if (m) {
        m.userData.isGroundDecal = isGround;
        grp.add(m);
        ribbons.push(m);
      }
    }
  };

  // ==================== CAT 1: FRENCH ROAD SIGNAGE (e001..e010) ====================
  for (const [x, z, yaw, v] of (E.e001 || [])) addPostSign(gSign, x, z, yaw, 2.25, 0.68, 0.68, smSpeed[v % 4]);
  for (const [x, z, yaw, v] of (E.e002 || [])) addPostSign(gSign, x, z, yaw, 2.1, 1.55, 0.52, smVillage[v % 2]);
  for (const [x, z, yaw, v] of (E.e003 || [])) addPostSign(gSign, x, z, yaw, 2.25, 0.78, 0.78, smDanger[v % 4]);
  for (const [x, z, yaw] of (E.e004 || [])) addPostSign(gSign, x, z, yaw, 2.15, 0.76, 0.76, smYield);
  for (const [x, z, yaw] of (E.e005 || [])) addPostSign(gSign, x, z, yaw, 2.25, 0.68, 0.68, smPrio);
  for (const [x, z, yaw, v] of (E.e006 || [])) addPostSign(gSign, x, z, yaw, 2.20, 0.68, 0.68, smNoEntry[v % 2]);
  for (const [x, z, yaw] of (E.e007 || [])) {
    // Convex roadside safety mirror
    batch.add(gSign, geoCyl, mGalv, x, z, 1.45, 0, 0, 0, 0.07, 2.6, 0.07);
    batch.add(gSign, geoBox, mWhite, x, z, 2.65, 0, yaw, 0, 0.86, 0.64, 0.08);
    batch.add(gSign, geoSph, mMirror, x, z, 2.65, 0, yaw, 0, 0.66, 0.46, 0.14);
  }
  for (const [x, z, yaw] of (E.e008 || [])) addPostSign(gSign, x, z, yaw, 2.15, 0.62, 0.62, smParkP);
  for (const [x, z, yaw] of (E.e009 || [])) addPostSign(gSign, x, z, yaw, 2.2, 0.74, 0.74, smSchool);
  for (const [x, z, yaw, v] of (E.e010 || [])) {
    // Yellow/blue PR/GR wooden trail blaze post
    batch.add(gSign, geoBox, mWood, x, z, 0.75, 0, yaw, 0, 0.10, 1.15, 0.10);
    batch.add(gSign, geoBox, v === 0 ? mYellow : mBlue, x, z, 1.12, 0, yaw, 0, 0.12, 0.14, 0.12);
  }

  // ==================== CAT 2: ROAD MARKINGS & SURFACE MICRO-DETAILS (e011..e020) ====================
  for (const [x, z, yaw, w] of (E.e011 || [])) {
    batch.add(gSign, geoGround, dmZebra, x, z, 0.30, 0, yaw, 0, Math.max(3.6, w || 4.8), 1, 2.6, null, true);
  }
  for (const [x, z, yaw] of (E.e012 || [])) {
    batch.add(gSign, geoGround, dmYield, x, z, 0.30, 0, yaw, 0, 3.2, 1, 0.7, null, true);
  }
  for (const [x, z, yaw] of (E.e013 || [])) {
    batch.add(gSign, geoGround, dmArrow, x, z, 0.30, 0, yaw, 0, 1.2, 1, 3.8, null, true);
  }
  addRibbonList(gSign, E.e014, 0.16, 0.30, M(0xe8c420, 0.85, 0.0, { polygonOffset: true, polygonOffsetFactor: -4 }), true);
  addRibbonList(gSign, E.e015, 0.09, 0.295, M(0x16181c, 0.28, 0.15, { polygonOffset: true, polygonOffsetFactor: -4 }), true);
  for (const [x, z, yaw] of (E.e016 || [])) {
    // Raised red-asphalt speed cushion (coussin berlinois)
    batch.add(gSign, geoBox, M(0x8e3a32, 0.78, 0.05), x, z, 0.31, 0, yaw, 0, 1.85, 0.10, 2.6, null, false);
    batch.add(gSign, geoBox, mWhite, x, z, 0.365, 0, yaw, 0, 1.35, 0.015, 0.35, null, false);
  }
  addRibbonList(gSign, E.e017, 0.58, 0.29, M(0x282c32, 0.55, 0.05, { transparent: true, opacity: 0.26, depthWrite: false }), true);
  addRibbonList(gSign, E.e018, 0.38, 0.292, M(0x827864, 0.94, 0.0, { transparent: true, opacity: 0.62, depthWrite: false }), true);
  for (const [x, z, yaw] of (E.e019 || [])) {
    batch.add(gSign, geoGround, dmBus, x, z, 0.30, 0, yaw, 0, 2.0, 1, 7.5, null, true);
  }
  const surveyCols = [0xff2896, 0xffee18, 0x18e0ff];
  for (const [x, z, yaw, v] of (E.e020 || [])) {
    batch.add(gSign, geoBox, M(surveyCols[v % 3], 0.6, 0.0), x, z, 0.295, 0, yaw, 0, 0.38, 0.015, 0.08, null, true);
    batch.add(gSign, geoBox, M(surveyCols[v % 3], 0.6, 0.0), x, z, 0.295, 0, yaw + Math.PI * 0.5, 0, 0.38, 0.015, 0.08, null, true);
  }

  // ==================== CAT 3: DRAINAGE, WATER & UNDERGROUND INFRA (e021..e030) ====================
  for (const [x, z, yaw] of (E.e021 || [])) {
    // Red French fire hydrant (poteau d'incendie)
    batch.add(gUtil, geoCyl, mRed, x, z, 0.62, 0, 0, 0, 0.28, 0.88, 0.28);
    batch.add(gUtil, geoSph, mRed, x, z, 1.06, 0, 0, 0, 0.30, 0.22, 0.30);
    batch.add(gUtil, geoBox, mGalv, x, z, 0.78, 0, yaw, 0, 0.40, 0.14, 0.14);
  }
  for (const [x, z, yaw] of (E.e022 || [])) addPostSign(gUtil, x, z, yaw, 1.35, 0.34, 0.26, smHydPI);
  for (const [x, z, yaw] of (E.e023 || [])) {
    batch.add(gUtil, geoCyl, mDarkIron, x, z, 0.27, 0, yaw, 0, 0.24, 0.04, 0.24, null, true);
  }
  for (const [x, z, yaw] of (E.e024 || [])) {
    batch.add(gUtil, geoBox, mConcrete, x, z, 0.26, 0, yaw, 0, 0.95, 0.07, 0.58, null, true);
    batch.add(gUtil, geoBox, mDarkIron, x, z, 0.30, 0, yaw, 0, 0.84, 0.02, 0.48, null, true);
  }
  for (const [x, z, yaw] of (E.e025 || [])) {
    batch.add(gUtil, geoBox, mGalv, x, z, 0.265, 0, yaw, 0, 3.2, 0.04, 0.48, null, true);
  }
  for (const [x, z, yaw] of (E.e026 || [])) {
    batch.add(gUtil, geoBox, mConcrete, x, z, 0.48, 0, yaw, 0, 1.35, 0.72, 0.24);
    batch.add(gUtil, geoBox, mDarkIron, x, z, 0.38, 0, yaw, 0, 0.65, 0.48, 0.28);
  }
  addRibbonList(gUtil, E.e027, 0.34, 0.275, M(0x9a9c98, 0.86, 0.04), true);
  for (const [x, z, yaw] of (E.e028 || [])) {
    batch.add(gUtil, geoBox, mConcrete, x, z, 0.25, 0, yaw, 0, 0.55, 0.14, 0.38);
  }
  for (const [x, z, yaw] of (E.e029 || [])) {
    batch.add(gUtil, geoCyl, mWhite, x, z, 0.68, 0, yaw, 0, 0.11, 0.96, 0.11);
    batch.add(gUtil, geoCyl, mYellow, x, z, 1.18, 0, yaw, 0, 0.13, 0.24, 0.13);
  }
  for (const [x, z, yaw] of (E.e030 || [])) {
    batch.add(gUtil, geoCyl, mGreen, x, z, 0.24, 0, yaw, 0, 0.42, 0.05, 0.42, null, true);
  }

  // ==================== CAT 4: ELECTRICITY, TELECOM & STREETLIGHT HARDWARE (e031..e040) ====================
  for (const [x, z, yaw] of (E.e031 || [])) {
    // Beige fiber-optic street cabinet (PMZ)
    batch.add(gUtil, geoBox, mConcrete, x, z, 0.28, 0, yaw, 0, 1.25, 0.24, 0.62);
    batch.add(gUtil, geoBox, mBeige, x, z, 1.05, 0, yaw, 0, 1.12, 1.38, 0.48);
  }
  for (const [x, z, yaw] of (E.e032 || [])) {
    // Enedis Linky meter coffret
    batch.add(gUtil, geoBox, mBeige, x, z, 0.72, 0, yaw, 0, 0.42, 0.58, 0.24);
  }
  for (const [x, z, yaw] of (E.e033 || [])) {
    // Steel guy-wire + yellow safety sleeve
    batch.add(gUtil, geoCyl, mGalv, x + Math.sin(yaw) * 1.4, z + Math.cos(yaw) * 1.4, 3.1, 0.36, yaw, 0, 0.03, 6.2, 0.03);
    batch.add(gUtil, geoCyl, mYellow, x + Math.sin(yaw) * 2.1, z + Math.cos(yaw) * 2.1, 1.05, 0.36, yaw, 0, 0.08, 1.6, 0.08);
  }
  for (const [x, z, yaw] of (E.e034 || [])) {
    // Fiber-optic slack coil on pole
    batch.add(gUtil, geoCyl, mDarkIron, x + Math.sin(yaw) * 0.25, z + Math.cos(yaw) * 0.25, 4.4, Math.PI * 0.5, yaw, 0, 0.55, 0.12, 0.55);
  }
  for (const [x, z, yaw] of (E.e035 || [])) {
    // Aluminum pole-ID tag + climbing pegs
    batch.add(gUtil, geoBox, mGalv, x + Math.sin(yaw) * 0.18, z + Math.cos(yaw) * 0.18, 2.2, 0, yaw, 0, 0.16, 0.22, 0.04);
    batch.add(gUtil, geoBox, mDarkIron, x, z, 3.6, 0, yaw, 0, 0.42, 0.04, 0.04);
  }
  // e036: Overhead insulated house drop cables (single merged LineSegments!)
  const cablePts = [];
  const cableMeta = [];
  for (const item of (E.e036 || [])) {
    const [p0, p1] = item.p;
    const hHouse = Math.max(3.6, Math.min(7.5, item.v || 5.2));
    cableMeta.push([p0[0], p0[1], 6.4, p1[0], p1[1], hHouse]);
    cablePts.push(p0[0], getH(p0[0], p0[1]) + 6.4, p0[1], p1[0], getH(p1[0], p1[1]) + hHouse, p1[1]);
  }
  if (cablePts.length) {
    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.Float32BufferAttribute(cablePts, 3));
    const cLines = new THREE.LineSegments(cGeo, new THREE.LineBasicMaterial({ color: 0x1e2226 }));
    gUtil.add(cLines);
    cables.push({ lines: cLines, meta: cableMeta });
  }
  for (const [x, z, yaw] of (E.e037 || [])) {
    batch.add(gUtil, geoBox, mDarkIron, x + Math.sin(yaw) * 0.22, z + Math.cos(yaw) * 0.22, 3.4, 0, yaw, 0, 0.24, 0.36, 0.18);
  }
  for (const [x, z, yaw] of (E.e038 || [])) {
    batch.add(gUtil, geoBox, mGalv, x + Math.sin(yaw) * 0.20, z + Math.cos(yaw) * 0.20, 2.2, 0, yaw, 0, 0.10, 4.0, 0.10);
  }
  for (const [x, z, yaw] of (E.e039 || [])) {
    // Decorative wrought-iron wall lantern bracket
    batch.add(gUtil, geoBox, mDarkIron, x, z, 3.6, 0, yaw, 0, 0.08, 0.08, 0.72);
    batch.add(gUtil, geoCone, mDarkIron, x + Math.sin(yaw) * 0.34, z + Math.cos(yaw) * 0.34, 3.45, 0, 0, 0, 0.36, 0.28, 0.36);
  }
  const basketCols = [0xd82848, 0xe89822, 0xa83298];
  for (const [x, z, yaw, v] of (E.e040 || [])) {
    // Hanging flower baskets on village lampposts
    const bx = x + Math.sin(yaw) * 0.35, bz = z + Math.cos(yaw) * 0.35;
    batch.add(gUtil, geoCone, mDarkIron, bx, bz, 3.15, Math.PI, 0, 0, 0.42, 0.24, 0.42);
    batch.add(gUtil, geoSph, M(basketCols[v % 3], 0.85, 0), bx, bz, 3.34, 0, 0, 0, 0.50, 0.32, 0.50);
  }

  // ==================== CAT 5: VILLAGE STREET FURNITURE & CIVIC AMENITIES (e041..e050) ====================
  for (const [x, z, yaw] of (E.e041 || [])) {
    // Aleop rural school-bus shelter (abribus)
    batch.add(gFurn, geoBox, mDarkIron, x, z, 2.38, 0, yaw, 0, 3.2, 0.14, 1.55);
    batch.add(gFurn, geoBox, mGlass, x - Math.sin(yaw) * 0.68, z - Math.cos(yaw) * 0.68, 1.32, 0, yaw, 0, 2.9, 1.95, 0.06);
    batch.add(gFurn, geoBox, mWood, x - Math.sin(yaw) * 0.32, z - Math.cos(yaw) * 0.32, 0.66, 0, yaw, 0, 2.2, 0.12, 0.42);
    for (const sx of [-1.45, 1.45]) {
      const px = x + Math.cos(yaw) * sx, pz = z - Math.sin(yaw) * sx;
      batch.add(gFurn, geoBox, mDarkIron, px, pz, 1.30, 0, yaw, 0, 0.10, 2.25, 0.10);
    }
  }
  for (const [x, z, yaw] of (E.e042 || [])) {
    // Communal wooden noticeboard
    batch.add(gFurn, geoBox, mWood, x, z, 1.35, 0, yaw, 0, 1.65, 1.15, 0.14);
    batch.add(gFurn, geoPlane, smNotice, x + Math.sin(yaw) * 0.08, z + Math.cos(yaw) * 0.08, 1.38, 0, yaw, 0, 1.45, 0.92, 1);
    for (const sx of [-0.75, 0.75]) {
      batch.add(gFurn, geoBox, mWood, x + Math.cos(yaw) * sx, z - Math.sin(yaw) * sx, 0.95, 0, yaw, 0, 0.11, 1.9, 0.11);
    }
  }
  const triMats = [mGreen, mYellow, mBlue];
  for (const [x, z, yaw, v] of (E.e043 || [])) {
    // Recycling drop-off bank (colonne de tri)
    batch.add(gFurn, geoBox, triMats[v % 3], x, z, 1.05, 0, yaw, 0, 1.35, 1.65, 1.35);
    batch.add(gFurn, geoBox, mDarkIron, x, z, 1.95, 0, yaw, 0, 0.42, 0.22, 0.42);
  }
  for (const [x, z, yaw] of (E.e044 || [])) {
    batch.add(gFurn, geoCyl, mGreen, x, z, 0.68, 0, yaw, 0, 0.44, 0.88, 0.44);
  }
  for (const [x, z, yaw, v] of (E.e045 || [])) {
    batch.add(gFurn, geoCyl, v === 0 ? mDarkIron : mWood, x, z, 0.62, 0, yaw, 0, 0.11, 0.84, 0.11);
  }
  for (const [x, z, yaw] of (E.e046 || [])) {
    // Public wooden bench
    batch.add(gFurn, geoBox, mWood, x, z, 0.62, 0, yaw, 0, 1.75, 0.09, 0.46);
    batch.add(gFurn, geoBox, mWood, x - Math.sin(yaw) * 0.20, z - Math.cos(yaw) * 0.20, 0.96, 0, yaw, 0, 1.75, 0.34, 0.08);
    batch.add(gFurn, geoBox, mDarkIron, x, z, 0.40, 0, yaw, 0, 1.55, 0.38, 0.36);
  }
  for (const [x, z, yaw] of (E.e047 || [])) {
    // Green metal pedestrian guardrail (Croix de Saint-Andre)
    batch.add(gFurn, geoBox, mGreen, x, z, 1.12, 0, yaw, 0, 2.2, 0.07, 0.07);
    batch.add(gFurn, geoBox, mGreen, x, z, 0.62, 0, yaw, 0, 2.2, 0.06, 0.06);
    batch.add(gFurn, geoBox, mGreen, x, z, 0.86, 0, yaw, 0.42, 1.4, 0.05, 0.05);
    batch.add(gFurn, geoBox, mGreen, x, z, 0.86, 0, yaw, -0.42, 1.4, 0.05, 0.05);
  }
  for (const [x, z, yaw] of (E.e048 || [])) addPostSign(gFurn, x, z, yaw, 2.2, 0.72, 0.32, smStreet);
  for (const [x, z, yaw] of (E.e049 || [])) {
    // Wooden trailhead hiking map kiosk
    batch.add(gFurn, geoBox, mWood, x, z, 1.45, 0, yaw, 0, 1.75, 1.15, 0.14);
    batch.add(gFurn, geoPlane, smTrailMap, x + Math.sin(yaw) * 0.08, z + Math.cos(yaw) * 0.08, 1.45, 0, yaw, 0, 1.55, 0.98, 1);
    batch.add(gFurn, geoBox, mDarkWood, x, z, 2.15, 0, yaw, 0, 2.0, 0.14, 0.75);
  }
  for (const [x, z, yaw] of (E.e050 || [])) {
    // Cemetery stone water basin + tap + green watering cans
    batch.add(gFurn, geoBox, mConcrete, x, z, 0.56, 0, yaw, 0, 1.15, 0.68, 0.72);
    batch.add(gFurn, geoCyl, mDarkIron, x, z, 1.05, 0, yaw, 0, 0.08, 0.55, 0.08);
    batch.add(gFurn, geoCyl, mGreen, x + 0.75, z, 0.42, 0, yaw, 0, 0.28, 0.36, 0.28);
  }

  // ==================== CAT 6: HOUSE-FRONT & DRIVEWAY-EDGE DETAILS (e051..e060) ====================
  for (const [x, z, yaw] of (E.e051 || [])) {
    batch.add(gFurn, geoPlane, smHouseNum, x, z, 1.42, 0, yaw, 0, 0.26, 0.18, 1);
  }
  for (const [x, z, yaw, v] of (E.e052 || [])) {
    // Wheeled household trash bin (grey or yellow recycling lid)
    batch.add(gFurn, geoBox, mDarkIron, x, z, 0.64, 0, yaw, 0, 0.48, 0.86, 0.54);
    batch.add(gFurn, geoBox, v === 1 ? mYellow : mConcrete, x, z, 1.10, 0, yaw, 0, 0.52, 0.08, 0.58);
  }
  for (const [x, z, yaw] of (E.e053 || [])) {
    batch.add(gFurn, geoBox, mGalv, x, z, 0.78, 0, yaw, 0, 0.16, 1.12, 0.14);
  }
  for (const [x, z, yaw] of (E.e054 || [])) {
    // Flashing gate automation lamp
    const lamp = new THREE.Mesh(geoCyl, mAmberGlow);
    lamp.scale.set(0.12, 0.18, 0.12);
    lamp.position.set(x, getH(x, z) + 1.65, z);
    lamp.userData = { x, z, yOff: 1.65, ph: x * 0.1 + z * 0.1 };
    gFurn.add(lamp);
    flashingBeacons.push(lamp);
  }
  for (const [x, z, yaw] of (E.e055 || [])) {
    // Stacked firewood cord + dark tarp
    batch.add(gFurn, geoBox, mWood, x, z, 0.72, 0, yaw, 0, 2.4, 1.05, 0.88);
    batch.add(gFurn, geoBox, mTarp, x, z, 1.28, 0, yaw, 0, 2.5, 0.10, 0.96);
  }
  for (const [x, z, yaw] of (E.e056 || [])) {
    // Stone wheel-guard (chasse-roues)
    batch.add(gFurn, geoCone, mConcrete, x, z, 0.46, 0, yaw, 0, 0.44, 0.56, 0.44);
  }
  for (const [x, z, yaw, v] of (E.e057 || [])) {
    // Wall-mounted flower box
    batch.add(gFurn, geoBox, mDarkIron, x, z, 1.24, 0, yaw, 0, 1.05, 0.24, 0.28);
    batch.add(gFurn, geoSph, M(basketCols[v % 3], 0.85, 0), x, z, 1.44, 0, yaw, 0, 0.92, 0.28, 0.34);
  }
  for (const [x, z, yaw] of (E.e058 || [])) {
    batch.add(gFurn, geoBox, mDarkIron, x, z, 1.72, 0, yaw, 0, 0.22, 0.32, 0.22);
    batch.add(gFurn, geoBox, mAmberGlow, x, z, 1.70, 0, yaw, 0, 0.14, 0.18, 0.14);
  }
  for (const [x, z, yaw] of (E.e059 || [])) {
    batch.add(gFurn, geoPlane, smDog, x, z, 1.18, 0, yaw, 0, 0.36, 0.24, 1);
  }
  for (const [x, z, yaw, v] of (E.e060 || [])) {
    // Rainwater collection butt
    batch.add(gFurn, geoCyl, v === 0 ? mGreen : mBeige, x, z, 0.72, 0, yaw, 0, 0.68, 1.05, 0.68);
  }

  // ==================== CAT 7: RURAL LANE & AGRICULTURAL TRACES (e061..e070) ====================
  for (const [x, z, yaw] of (E.e061 || [])) {
    batch.add(gRur, geoGround, dmMud, x, z, 0.295, 0, yaw, 0, 2.8, 1, 7.2, null, true);
  }
  addRibbonList(gRur, E.e062, 0.06, 0.96, M(0xf8f8f4, 0.5, 0.0), false);
  for (const [x, z, yaw] of (E.e063 || [])) {
    batch.add(gRur, geoPlane, smElec, x, z, 0.96, 0, yaw, 0, 0.28, 0.18, 1);
  }
  for (const [x, z, yaw] of (E.e064 || [])) {
    // Historic roadside milk-churn platform + silver churn
    batch.add(gRur, geoBox, mWood, x, z, 0.56, 0, yaw, 0, 1.1, 0.72, 0.85);
    batch.add(gRur, geoCyl, mGalv, x, z, 1.24, 0, yaw, 0, 0.34, 0.64, 0.34);
  }
  for (const [x, z, yaw] of (E.e065 || [])) {
    // Stacked spare fence posts & wooden pallets
    batch.add(gRur, geoBox, mWood, x, z, 0.45, 0, yaw, 0, 1.4, 0.48, 1.0);
    batch.add(gRur, geoBox, mDarkWood, x, z, 0.78, 0, yaw + 0.12, 0, 1.2, 0.22, 0.85);
  }
  for (const [x, z, yaw, v] of (E.e066 || [])) {
    // Silage bale wrap stacks & concrete ballast blocks
    batch.add(gRur, geoCyl, v === 0 ? mTarp : mWhite, x, z, 0.82, 0, yaw, 0, 1.35, 1.25, 1.35);
    batch.add(gRur, geoBox, mConcrete, x + 1.4, z, 0.55, 0, yaw, 0, 0.85, 0.65, 0.65);
  }
  for (const [x, z, yaw] of (E.e067 || [])) addPostSign(gRur, x, z, yaw, 1.35, 1.15, 0.34, smFarmSign);
  for (const [x, z, yaw] of (E.e068 || [])) {
    batch.add(gRur, geoGround, dmMud, x, z, 0.285, 0, yaw, 0, 2.2, 1, 3.2, null, true);
  }
  for (const [x, z, yaw] of (E.e069 || [])) {
    // Stone stepping slab bridge over fosse
    batch.add(gRur, geoBox, mConcrete, x, z, 0.24, 0, yaw, 0, 1.35, 0.18, 1.85);
  }
  for (const [x, z, yaw] of (E.e070 || [])) {
    // Timber log pile (grumes)
    for (let k = 0; k < 3; k++) {
      batch.add(gRur, geoCyl, mDarkWood, x + Math.cos(yaw) * (k - 1) * 0.45, z - Math.sin(yaw) * (k - 1) * 0.45, 0.46, Math.PI * 0.5, yaw, 0, 0.42, 4.4, 0.42);
    }
    batch.add(gRur, geoCyl, mWood, x, z, 0.84, Math.PI * 0.5, yaw, 0, 0.40, 4.3, 0.40);
  }

  // ==================== CAT 8: HIGHWAY D 962 & JUNCTION SAFETY (e071..e080) ====================
  for (const [x, z, yaw] of (E.e071 || [])) addPostSign(gSign, x, z, yaw, 1.85, 0.65, 0.65, smChevron);
  for (const [x, z, yaw] of (E.e072 || [])) {
    // Balise J1 white delineator w/ red reflector band
    batch.add(gSign, geoCyl, mWhite, x, z, 0.78, 0, yaw, 0, 0.14, 1.18, 0.14);
    batch.add(gSign, geoCyl, mRed, x, z, 1.16, 0, yaw, 0, 0.15, 0.20, 0.15);
  }
  for (const [x, z, yaw] of (E.e073 || [])) {
    // Flexible J11 island bollard
    batch.add(gSign, geoCyl, mWhite, x, z, 0.62, 0, yaw, 0, 0.13, 0.86, 0.13);
    batch.add(gSign, geoCyl, mYellow, x, z, 0.88, 0, yaw, 0, 0.14, 0.14, 0.14);
  }
  for (const [x, z, yaw] of (E.e074 || [])) addPostSign(gSign, x, z, yaw, 1.15, 0.56, 0.56, smKeepRight);
  for (const [x, z, yaw] of (E.e075 || [])) {
    batch.add(gSign, geoBox, mWhite, x, z, 0.295, 0, yaw, 0, 3.8, 0.015, 0.32, null, true);
  }
  for (const [x, z, yaw] of (E.e076 || [])) {
    batch.add(gSign, geoGround, dmGravel, x, z, 0.285, 0, yaw, 0, 3.2, 1, 9.5, null, true);
  }
  for (const [x, z, yaw, v] of (E.e077 || [])) {
    batch.add(gSign, geoPlane, smRoute[v % 2], x, z, 2.75, 0, yaw, 0, 0.68, 0.28, 1);
  }
  for (const [x, z, yaw] of (E.e078 || [])) {
    // Blue wildlife reflector post
    batch.add(gSign, geoBox, mDarkIron, x, z, 0.64, 0, yaw, 0, 0.07, 0.92, 0.07);
    batch.add(gSign, geoBox, mBlue, x, z, 0.98, 0, yaw, 0, 0.10, 0.16, 0.10);
  }
  for (const [x, z, yaw] of (E.e079 || [])) {
    batch.add(gSign, geoBox, smBridgeJ3, x, z, 0.78, 0, yaw, 0, 0.24, 1.12, 0.06);
  }
  for (const [x, z, yaw] of (E.e080 || [])) {
    // Solar flashing amber junction beacon
    batch.add(gSign, geoCyl, mGalv, x, z, 1.45, 0, yaw, 0, 0.08, 2.6, 0.08);
    batch.add(gSign, geoBox, mDarkIron, x, z, 2.90, 0.3, yaw, 0, 0.48, 0.06, 0.36);
    const bcn = new THREE.Mesh(geoSph, mAmberGlow);
    bcn.scale.set(0.28, 0.28, 0.28);
    bcn.position.set(x, getH(x, z) + 2.65, z);
    bcn.userData = { x, z, yOff: 2.65, ph: x * 0.05 };
    gSign.add(bcn);
    flashingBeacons.push(bcn);
  }

  // ==================== CAT 9: NATURAL ROADSIDE MICRO-WEAR (e081..e090) ====================
  for (const [x, z, yaw, v] of (E.e081 || [])) {
    batch.add(gRur, geoCone, v === 2 ? mYellow : mWeed, x, z, 0.36, 0, yaw, 0, 0.32, 0.34, 0.32);
  }
  for (const [x, z, yaw] of (E.e082 || [])) {
    batch.add(gRur, geoGround, dmLeaves, x, z, 0.285, 0, yaw, 0, 1.6, 1, 2.4, null, true);
  }
  for (const [x, z, yaw] of (E.e083 || [])) {
    batch.add(gRur, geoGround, dmMoss, x, z, 0.286, 0, yaw, 0, 1.5, 1, 2.0, null, true);
  }
  for (const [x, z, yaw] of (E.e084 || [])) {
    batch.add(gRur, geoGround, dmPuddle, x, z, 0.292, 0, yaw, 0, 2.1, 1, 2.8, null, true);
  }
  for (const [x, z, yaw] of (E.e085 || [])) {
    batch.add(gRur, geoGround, dmGravel, x, z, 0.290, 0, yaw, 0, 1.8, 1, 2.8, null, true);
  }
  for (const [x, z, yaw] of (E.e086 || [])) {
    batch.add(gRur, geoGround, dmStraw, x, z, 0.275, 0, yaw, 0, 2.2, 1, 2.2, null, true);
  }
  addRibbonList(gRur, E.e087, 0.85, 0.27, M(0x9a9c54, 0.94, 0.0, { transparent: true, opacity: 0.72, depthWrite: false }), true);
  for (const [x, z, yaw] of (E.e088 || [])) {
    batch.add(gRur, geoCyl, mDarkWood, x, z, 0.26, Math.PI * 0.45, yaw, 0.15, 0.14, 1.35, 0.14);
  }
  for (const [x, z, yaw] of (E.e089 || [])) {
    // Molehill (taupiniere)
    batch.add(gRur, geoCone, mEarth, x, z, 0.30, 0, yaw, 0, 0.48, 0.24, 0.48);
  }
  for (const [x, z, yaw, v] of (E.e090 || [])) {
    if (v === 0) batch.add(gRur, geoSph, mConcrete, x, z, 0.34, 0, yaw, 0, 0.75, 0.42, 0.62);
    else batch.add(gRur, geoCyl, mDarkWood, x, z, 0.30, Math.PI * 0.48, yaw, 0, 0.16, 1.85, 0.16);
  }

  // ==================== CAT 10: EVERYDAY PARKED PROPS & LOCAL CHARACTER (e091..e100) ====================
  const parkedModels = ['clio_hatch', 'peugeot_208', 'citroen_c3', 'estate_break', 'suv_3008', 'suv_duster', 'mpv_berlingo', 'citroen_2cv'];
  for (const [x, z, yaw, v] of (E.e091 || [])) {
    const car = createCarModel(parkedModels[v % parkedModels.length], v);
    car.root.position.set(x, getH(x, z) + 0.27, z);
    car.root.rotation.y = yaw;
    if (car.brakeMat) car.brakeMat.emissiveIntensity = 0.0;
    gPark.add(car.root);
    parkedCarEntries.push({ root: car.root, x, z, yOff: 0.27 });
  }
  for (const [x, z, yaw] of (E.e092 || [])) {
    // Domestic utility trailer (remorque bagagere)
    batch.add(gPark, geoBox, mGalv, x, z, 0.66, 0, yaw, 0, 1.35, 0.56, 2.05);
    batch.add(gPark, geoBox, mDarkIron, x + Math.sin(yaw) * 1.25, z + Math.cos(yaw) * 1.25, 0.44, 0, yaw, 0, 0.12, 0.10, 0.95);
    for (const sx of [-0.72, 0.72]) {
      batch.add(gPark, geoCyl, mDarkIron, x + Math.cos(yaw) * sx, z - Math.sin(yaw) * sx, 0.42, 0, yaw, Math.PI * 0.5, 0.44, 0.18, 0.44);
    }
  }
  const bikeCols = [0xc82626, 0x1e5ca8, 0x2c8248, 0xe8a822];
  for (const [x, z, yaw, v] of (E.e093 || [])) {
    // Parked bicycle
    const bx = Math.sin(yaw) * 0.52, bz = Math.cos(yaw) * 0.52;
    batch.add(gPark, geoCyl, mDarkIron, x + bx, z + bz, 0.48, 0, yaw, Math.PI * 0.5, 0.54, 0.07, 0.54);
    batch.add(gPark, geoCyl, mDarkIron, x - bx, z - bz, 0.48, 0, yaw, Math.PI * 0.5, 0.54, 0.07, 0.54);
    batch.add(gPark, geoBox, M(bikeCols[v % 4], 0.4, 0.3), x, z, 0.78, 0, yaw, 0, 0.10, 0.38, 1.05);
  }
  for (const [x, z, yaw] of (E.e094 || [])) {
    // Temporary TRAVAUX A-frame sign + 3 orange traffic cones
    batch.add(gPark, geoPlane, smTravaux, x, z, 0.85, 0, yaw, 0, 0.88, 0.88, 1);
    for (let k = -1; k <= 1; k++) {
      const cx = x + Math.sin(yaw) * (k * 2.4 + 2.4), cz = z + Math.cos(yaw) * (k * 2.4 + 2.4);
      batch.add(gPark, geoCone, mOrange, cx, cz, 0.52, 0, 0, 0, 0.36, 0.62, 0.36);
      batch.add(gPark, geoCyl, mWhite, cx, cz, 0.58, 0, 0, 0, 0.24, 0.14, 0.24);
    }
  }
  for (const [x, z, yaw] of (E.e095 || [])) addPostSign(gPark, x, z, yaw, 1.35, 1.05, 0.56, smFarmStand);
  for (const [x, z, yaw] of (E.e096 || [])) {
    // Historic Michelin-style concrete milestone
    batch.add(gPark, geoBox, smMichelin, x, z, 0.64, 0, yaw, 0, 0.46, 0.86, 0.26);
  }
  for (const [x, z, yaw, v] of (E.e097 || [])) {
    // Communal roadside planter with red geraniums
    batch.add(gPark, geoBox, v === 0 ? mConcrete : mWood, x, z, 0.52, 0, yaw, 0, 1.15, 0.56, 0.65);
    batch.add(gPark, geoSph, mWeed, x, z, 0.88, 0, yaw, 0, 0.96, 0.36, 0.58);
    batch.add(gPark, geoSph, mFlower, x, z, 0.98, 0, yaw, 0, 0.72, 0.26, 0.44);
  }
  for (const [x, z, yaw] of (E.e098 || [])) {
    // Decorative flower-bed border logs
    batch.add(gPark, geoBox, mWood, x, z, 0.32, 0, yaw, 0, 2.8, 0.22, 1.2);
    batch.add(gPark, geoSph, mFlower, x, z, 0.52, 0, yaw, 0, 2.2, 0.32, 0.88);
  }
  for (const [x, z, yaw, v] of (E.e099 || [])) {
    // Wooden birdhouse / insect hotel on post
    batch.add(gPark, geoCyl, mWood, x, z, 1.05, 0, yaw, 0, 0.08, 1.75, 0.08);
    batch.add(gPark, geoBox, v === 0 ? mWood : mBeige, x, z, 1.98, 0, yaw, 0, 0.38, 0.44, 0.32);
    batch.add(gPark, geoCone, mRed, x, z, 2.28, 0, yaw, 0, 0.52, 0.24, 0.52);
  }
  for (const [x, z, yaw, v] of (E.e100 || [])) {
    if (v === 0) {
      // Parked farm pickup
      const pk = createCarModel('pickup_4x4', 6);
      pk.root.position.set(x, getH(x, z) + 0.26, z);
      pk.root.rotation.y = yaw;
      if (pk.brakeMat) pk.brakeMat.emissiveIntensity = 0.0;
      gPark.add(pk.root);
      parkedCarEntries.push({ root: pk.root, x, z, yOff: 0.26 });
    } else {
      // Parked farm quad bike (ATV)
      batch.add(gPark, geoBox, mGreen, x, z, 0.72, 0, yaw, 0, 1.05, 0.48, 1.85);
      batch.add(gPark, geoBox, mDarkIron, x, z, 1.02, 0, yaw, 0, 0.72, 0.14, 0.14);
      for (const [sx, sz] of [[-0.55, 0.65], [0.55, 0.65], [-0.55, -0.65], [0.55, -0.65]]) {
        const wx = x + Math.cos(yaw) * sx + Math.sin(yaw) * sz;
        const wz = z - Math.sin(yaw) * sx + Math.cos(yaw) * sz;
        batch.add(gPark, geoCyl, mDarkIron, wx, wz, 0.44, 0, yaw, Math.PI * 0.5, 0.50, 0.24, 0.50);
      }
    }
  }

  // Finalize all GPU instanced batches!
  batch.finalize(getH);

  let clock = 0;
  function update(dt) {
    if (!layerVisible || !parentGroup.visible || !flashingBeacons.length) return;
    clock += Math.min(0.05, dt);
    for (let i = 0; i < flashingBeacons.length; i++) {
      const b = flashingBeacons[i];
      const on = Math.sin(clock * 6.5 + b.userData.ph) > 0.15;
      b.visible = on;
    }
  }

  function refreshHeights(newGetH) {
    getH = newGetH;
    batch.refreshHeights(getH);
    for (const r of ribbons) updateRibbonHeights(r, getH);
    for (const c of cables) {
      const pos = c.lines.geometry.attributes.position;
      for (let i = 0; i < c.meta.length; i++) {
        const [x0, z0, h0, x1, z1, h1] = c.meta[i];
        pos.setY(i * 2, getH(x0, z0) + h0);
        pos.setY(i * 2 + 1, getH(x1, z1) + h1);
      }
      pos.needsUpdate = true;
    }
    for (const pc of parkedCarEntries) pc.root.position.y = getH(pc.x, pc.z) + pc.yOff;
    for (const b of flashingBeacons) b.position.y = getH(b.userData.x, b.userData.z) + b.userData.yOff;
  }

  function setVisible(v) {
    layerVisible = Boolean(v);
    parentGroup.visible = layerVisible;
    rootGroup.visible = layerVisible;
  }

  function setSubLayerVisibility(key, v) {
    if (key === 'signage_markings') gSign.visible = v;
    else if (key === 'utilities_drainage') gUtil.visible = v;
    else if (key === 'furniture_fronts') gFurn.visible = v;
    else if (key === 'rural_nature') gRur.visible = v;
    else if (key === 'parked_local') gPark.visible = v;
  }

  function setHiddenByOpaqueRef(opaqueRef) {
    hiddenByOpaqueRef = Boolean(opaqueRef);
    batch.setGroundDecalsVisible(!hiddenByOpaqueRef);
    for (const r of ribbons) {
      if (r.userData.isGroundDecal) r.visible = !hiddenByOpaqueRef;
    }
  }

  onProgress('Layer 8 prêt !', 99);

  return {
    meta: data.meta,
    update,
    refreshHeights,
    setVisible,
    setSubLayerVisibility,
    setHiddenByOpaqueRef,
    groups: { rootGroup, gSign, gUtil, gFurn, gRur, gPark },
  };
}
