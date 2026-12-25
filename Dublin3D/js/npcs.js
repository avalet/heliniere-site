// GPU-Instanced Lively Dublin Crowds (540 Pedestrians), 34 TFI Green & Classic Double-Decker Buses,
// 108 Cars & Taxis, 60 Seagulls, 3 Coastal DART Trains, 2 Luas Trams, Liffey Boat & 6 Bay Sailboats!
// Slashes ~5,670 individual scene objects down to ~25 InstancedMesh draw calls with 100% identical visuals!
import * as THREE from 'three';

const COAT_COLORS = [
  0x223344, 0x7b2d26, 0x1f5e43, 0x4b5563, 0x2c4c7e,
  0xc68b2e, 0x5d3d5a, 0x3b4958, 0x8d4a32, 0x1e293b,
];
const SKIN_COLORS = [0xf2cbb2, 0xe4b393, 0xc9916d, 0x9b6b4f, 0xf6d8c3];
const LEG_COLORS = [0x1e293b, 0x334155];
const LAN_COLORS = [0x4285f4, 0xea4335, 0xfbbc05, 0x34a853];
const CAR_PAINTS = [0xd4dce6, 0x1e3a5f, 0x8c1d24, 0xf1f5f9, 0x242d3a, 0x14532d, 0x475569, 0x111827];

function makeBusRouteTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c0f14';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#ffbf24';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('15 CLONTARF', 16, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build a beveled side-profile extruded vehicle shell centered on X, facing -Z! */
function extrudeSideProfile(pts2D, width, bevelSize = 0.08) {
  // pts2D are [z, y] points along the side silhouette (front at negative z, rear at positive z)
  const shape = new THREE.Shape();
  shape.moveTo(pts2D[0][0], pts2D[0][1]);
  for (let i = 1; i < pts2D.length; i++) shape.lineTo(pts2D[i][0], pts2D[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.1, width - bevelSize * 2),
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 6,
  });
  // Extrude is along +Z in shape space (X=z_profile, Y=y_profile, Z=width); rotateY(-PI/2) puts profile X->+Z, depth Z->-X!
  geo.translate(0, 0, -(width - bevelSize * 2) * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

const _ZERO_MAT = new THREE.Matrix4().makeScale(0, 0, 0);
const _TMP_M1 = new THREE.Matrix4();
const _TMP_M2 = new THREE.Matrix4();
const _TMP_POS = new THREE.Vector3();
const _TMP_QUAT = new THREE.Quaternion();
const _TMP_SCALE = new THREE.Vector3(1, 1, 1);
const _TMP_EULER = new THREE.Euler(0, 0, 0, 'YXZ');
const _TMP_COL = new THREE.Color();

function samplePolyline(pts, t, out) {
  if (!pts || pts.length < 2) {
    out.x = 0; out.z = 0; out.tx = 0; out.tz = -1;
    return out;
  }
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  }
  const target = Math.max(0, Math.min(total, t * total));
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const x0 = pts[i][0], z0 = pts[i][1];
    const x1 = pts[i + 1][0], z1 = pts[i + 1][1];
    const dx = x1 - x0, dz = z1 - z0;
    const sl = Math.hypot(dx, dz);
    if (acc + sl >= target || i === pts.length - 2) {
      const f = sl > 1e-4 ? (target - acc) / sl : 0;
      const inv = sl > 1e-4 ? 1 / sl : 1;
      out.x = x0 + dx * f;
      out.z = z0 + dz * f;
      out.tx = dx * inv;
      out.tz = dz * inv;
      return out;
    }
    acc += sl;
  }
  out.x = pts[0][0]; out.z = pts[0][1]; out.tx = 0; out.tz = -1;
  return out;
}

function polylineLength(pts) {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    s += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  }
  return Math.max(1, s);
}

/** Merge several positioned non-indexed Box/Cylinder geometries into a single lean BufferGeometry. */
function combinePartGeos(parts) {
  const positions = [];
  const normals = [];
  for (const { geo, x = 0, y = 0, z = 0 } of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (x || y || z) g.translate(x, y, z);
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) {
      positions.push(p[i]);
      normals.push(n[i]);
    }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.computeBoundingSphere();
  return out;
}

function makeInstMesh(geo, mat, count) {
  const m = new THREE.InstancedMesh(geo, mat, count);
  m.castShadow = false;
  m.receiveShadow = true;
  m.frustumCulled = false; // Spatial culling handled per-instance cleanly!
  for (let i = 0; i < count; i++) m.setMatrixAt(i, _ZERO_MAT);
  m.instanceMatrix.needsUpdate = true;
  return m;
}

function setPartMat(mesh, idx, wx, wy, wz, yaw, lx, ly, lz, rotX = 0, rotZ = 0) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  // Rotate local offset (lx, ly, lz) around Y by yaw
  const rx = lx * cy + lz * sy;
  const rz = -lx * sy + lz * cy;
  _TMP_POS.set(wx + rx, wy + ly, wz + rz);
  _TMP_EULER.set(rotX, yaw, rotZ, 'YXZ');
  _TMP_QUAT.setFromEuler(_TMP_EULER);
  _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE);
  mesh.setMatrixAt(idx, _TMP_M1);
}

// ---------------------------------------------------------------------------
// Hero Articulated Trains, Trams & Liffey Boat (only 6 unique vehicles total!)
// ---------------------------------------------------------------------------
function createDartTrain() {
  const g = new THREE.Group();
  const green = new THREE.MeshStandardMaterial({ color: 0x167847, roughness: 0.32, metalness: 0.22 });
  const lime = new THREE.MeshStandardMaterial({ color: 0x8cc63f, roughness: 0.35 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf4c618, roughness: 0.38 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e252c, roughness: 0.18, metalness: 0.45 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x626a73, roughness: 0.65 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff5c0, emissive: 0xffe896, emissiveIntensity: 2.0 });

  const carLen = 19.2;
  const gap = 0.8;
  for (let i = 0; i < 3; i++) {
    const cz = (i - 1) * (carLen + gap);
    const car = new THREE.Group();
    car.position.z = cz;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.85, 3.1, carLen), green);
    body.position.y = 2.0;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.45, carLen + 0.04), lime);
    stripe.position.y = 1.25;
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.90, 1.05, carLen - 1.2), dark);
    win.position.y = 2.38;
    const r = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.42, carLen - 0.3), roof);
    r.position.y = 3.72;
    const bog1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 2.8), dark);
    bog1.position.set(0, 0.38, -6.2);
    const bog2 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 2.8), dark);
    bog2.position.set(0, 0.38, 6.2);
    car.add(body, stripe, win, r, bog1, bog2);
    if (i === 0 || i === 2) {
      const endZ = i === 0 ? -carLen / 2 - 0.06 : carLen / 2 + 0.06;
      const frontY = new THREE.Mesh(new THREE.BoxGeometry(2.88, 2.95, 0.14), yellow);
      frontY.position.set(0, 1.98, endZ);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.0, 0.18), dark);
      cab.position.set(0, 2.48, endZ);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.2), lamp);
      hl.position.set(0, 1.25, endZ);
      car.add(frontY, cab, hl);
    }
    g.add(car);
  }
  return g;
}

function createLuasTram() {
  const g = new THREE.Group();
  const silver = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.25, metalness: 0.65 });
  const purple = new THREE.MeshStandardMaterial({ color: 0x5c2478, roughness: 0.34, metalness: 0.25 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x182534, roughness: 0.08, metalness: 0.45 });
  const glow = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe49e, emissiveIntensity: 2.2 });
  const tail = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.8 });

  for (let i = 0; i < 3; i++) {
    const cz = (i - 1) * 11.4;
    const car = new THREE.Group();
    car.position.z = cz;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.42, 2.85, 10.8), silver);
    body.position.y = 1.65;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.52, 10.84), purple);
    stripe.position.y = 0.72;
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.48, 1.15, 9.8), glass);
    win.position.y = 2.02;
    const intGlow = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.72, 9.2), glow);
    intGlow.position.y = 2.02;
    car.add(body, stripe, win, intGlow);
    if (i === 0 || i === 2) {
      const ez = i === 0 ? -5.45 : 5.45;
      const hl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.28, 0.14), i === 0 ? glow : tail);
      hl.position.set(0, 0.95, ez);
      car.add(hl);
    }
    g.add(car);
  }
  return g;
}

function createLiffeyBoat() {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f2a4a, roughness: 0.35, metalness: 0.2 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x16293d, roughness: 0.08, metalness: 0.4 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xfff0b8, emissive: 0xffdf85, emissiveIntensity: 2.2 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 14.5), hullMat);
  hull.position.y = 0.45;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(2.95, 3.8, 4), hullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.scale.set(1.0, 1.0, 0.38);
  bow.position.set(0, 0.55, -8.8);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.55, 9.6), deckMat);
  cabin.position.set(0, 1.65, 0.4);
  const win = new THREE.Mesh(new THREE.BoxGeometry(3.68, 0.85, 8.8), glassMat);
  win.position.set(0, 1.72, 0.4);
  const intL = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.48, 8.4), glowMat);
  intL.position.set(0, 1.72, 0.4);
  const mastL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), glowMat);
  mastL.position.set(0, 3.2, -3.6);
  g.add(hull, bow, cabin, win, intL, mastL);
  return g;
}

export class DublinCrowdManager {
  constructor(scene, walkData, physics = null) {
    this.scene = scene;
    this.walkData = walkData;
    this.physics = physics;
    this.groundY = walkData.ground_y || 4.68;
    this.waterY = walkData.water_y || 2.40;
    this.npcs = [];
    this.buses = [];
    this.cars = [];
    this.seagulls = [];
    this.bayBoats = [];
    this.frameCount = 0;
    this._sampleOut = { x: 0, z: 0, tx: 0, tz: -1 };

    this.dart = null; this.dartT = 0.15; this.dartDir = 1; this.dartPause = 0;
    this.dart2 = null; this.dart2T = 0.65; this.dart2Dir = -1; this.dart2Pause = 0;
    this.dart3 = null; this.dart3T = 0.25; this.dart3Dir = 1; this.dart3Pause = 0;
    this.luas = null; this.luasT = 0.2; this.luasDir = 1; this.luasPause = 0;
    this.luas2 = null; this.luas2T = 0.72; this.luas2Dir = -1; this.luas2Pause = 0;
    this.liffeyBoat = null; this.boatT = 0.35; this.boatDir = 1;

    this._initNPCsInstanced();
    this._initBusesInstanced();
    this._initCarsInstanced();
    this._initDart();
    this._initLuas();
    this._initLiffeyBoat();
    this._initSeagullsInstanced();
  }

  // -------------------------------------------------------------------------
  // 1. 540 Water-Safe Dubliners -> ONLY 7 GPU InstancedMesh Draw Calls!
  // -------------------------------------------------------------------------
  _initNPCsInstanced() {
    const paths = this.walkData.npc_paths || [];
    if (paths.length === 0) return;

    const count = 540;
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    const lanMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Sculpted realistic Dublin commuter silhouettes (tapered coat, rounded shoulders, beanie/hair crown, shoes!)
    const torsoGeo = combinePartGeos([
      { geo: new THREE.CylinderGeometry(0.19, 0.25, 0.72, 8), y: 0.0 },
      { geo: new THREE.CylinderGeometry(0.14, 0.17, 0.14, 8), y: 0.36 }, // Winter scarf collar
    ]);
    const headGeo = combinePartGeos([
      { geo: new THREE.SphereGeometry(0.185, 10, 8), y: 0.0 },
      { geo: new THREE.SphereGeometry(0.195, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.54), y: 0.03 }, // Hair/beanie dome
    ]);
    // Pivot tapered arms & legs around top joint so rotation.x swings naturally!
    const armGeo = new THREE.CylinderGeometry(0.068, 0.055, 0.64, 7);
    armGeo.translate(0, -0.28, 0);
    const legGeo = combinePartGeos([
      { geo: new THREE.CylinderGeometry(0.08, 0.065, 0.66, 7), y: -0.33 },
      { geo: new THREE.BoxGeometry(0.13, 0.10, 0.24), y: -0.66, z: -0.05 }, // Shoes!
    ]);
    const lanGeo = combinePartGeos([
      { geo: new THREE.BoxGeometry(0.12, 0.20, 0.27), y: 0.0 },
      { geo: new THREE.BoxGeometry(0.30, 0.38, 0.16), y: -0.02, z: 0.20 }, // Commuter backpack!
    ]);

    this.npcMeshes = {
      torso: makeInstMesh(torsoGeo, whiteMat, count),
      head: makeInstMesh(headGeo, skinMat, count),
      lArm: makeInstMesh(armGeo, whiteMat, count),
      rArm: makeInstMesh(armGeo, whiteMat, count),
      lLeg: makeInstMesh(legGeo, legMat, count),
      rLeg: makeInstMesh(legGeo, legMat, count),
      lanyard: makeInstMesh(lanGeo, lanMat, count),
    };
    this.scene.add(
      this.npcMeshes.torso, this.npcMeshes.head,
      this.npcMeshes.lArm, this.npcMeshes.rArm,
      this.npcMeshes.lLeg, this.npcMeshes.rLeg,
      this.npcMeshes.lanyard
    );

    const s = this._sampleOut;
    for (let i = 0; i < count; i++) {
      const pts = paths[i % paths.length];
      const len = polylineLength(pts);
      let t = Math.random();
      samplePolyline(pts, t, s);
      let offSide = (Math.random() - 0.5) * 3.0;
      let sx = s.x + s.tz * offSide;
      let sz = s.z - s.tx * offSide;
      if (this.physics && this.physics.isOnWaterNotBridge(sx, sz)) {
        offSide = 0;
        sx = s.x; sz = s.z;
        for (let tries = 0; tries < 8 && this.physics.isOnWaterNotBridge(sx, sz); tries++) {
          t = (t + 0.12) % 1.0;
          samplePolyline(pts, t, s);
          sx = s.x; sz = s.z;
        }
      }
      const sy = this.physics ? this.physics.getSurfaceY(sx, sz, false) : (this.groundY + 0.08);

      _TMP_COL.setHex(COAT_COLORS[i % COAT_COLORS.length]);
      this.npcMeshes.torso.setColorAt(i, _TMP_COL);
      this.npcMeshes.lArm.setColorAt(i, _TMP_COL);
      this.npcMeshes.rArm.setColorAt(i, _TMP_COL);
      _TMP_COL.setHex(SKIN_COLORS[i % SKIN_COLORS.length]);
      this.npcMeshes.head.setColorAt(i, _TMP_COL);
      _TMP_COL.setHex(LEG_COLORS[i % 3 === 0 ? 0 : 1]);
      this.npcMeshes.lLeg.setColorAt(i, _TMP_COL);
      this.npcMeshes.rLeg.setColorAt(i, _TMP_COL);
      _TMP_COL.setHex(LAN_COLORS[i % 4]);
      this.npcMeshes.lanyard.setColorAt(i, _TMP_COL);

      const posObj = { x: sx, y: sy, z: sz };
      this.npcs.push({
        idx: i,
        group: { position: posObj }, // Keeps minimap compatibility cleanly!
        pos: posObj,
        yaw: 0,
        hasLanyard: i % 3 === 0,
        pathPts: pts,
        pathLen: len,
        t,
        dir: Math.random() > 0.5 ? 1 : -1,
        sideOff: offSide,
        baseSpeed: 1.35 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        panicTimer: 0,
        cheerTimer: 0,
        fleeX: 0,
        fleeZ: 0,
        wasVisible: false,
      });
    }
    for (const m of Object.values(this.npcMeshes)) {
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  // -------------------------------------------------------------------------
  // 2. 34 Double-Decker Dublin Buses -> ONLY 7 GPU InstancedMesh Draw Calls!
  // -------------------------------------------------------------------------
  _initBusesInstanced() {
    const bPaths = this.walkData.bus_paths || [];
    if (bPaths.length === 0) return;

    const totalBuses = Math.min(34, Math.max(bPaths.length, 32));
    // Sculpted Wrightbus / Alexander Dennis Enviro400 Dublin Double-Decker profile (curved brow & sloped upper screen!)
    const busShell = extrudeSideProfile([
      [-5.35, 0.44], [-5.42, 1.35], [-5.28, 2.48], [-5.15, 2.68],
      [-5.02, 4.28], [-4.72, 4.62], [4.95, 4.62], [5.28, 4.35],
      [5.35, 0.48],
    ], 2.52, 0.10);
    const bodyGeo = combinePartGeos([
      { geo: busShell, y: 0.0 },
      // Wing mirrors & front bumper lip
      { geo: new THREE.BoxGeometry(0.14, 0.34, 0.18), x: -1.42, y: 2.05, z: -5.25 },
      { geo: new THREE.BoxGeometry(0.14, 0.34, 0.18), x: 1.42, y: 2.05, z: -5.25 },
    ]);
    const bandGeo = combinePartGeos([
      { geo: new THREE.BoxGeometry(2.58, 0.54, 10.48), y: 2.48, z: 0.02 },
      { geo: new THREE.BoxGeometry(2.56, 0.22, 9.85), y: 4.50, z: 0.14 },
    ]);
    const limeGeo = new THREE.BoxGeometry(2.60, 0.22, 10.32);
    limeGeo.translate(0, 2.86, 0.05);
    const glassGeo = combinePartGeos([
      { geo: new THREE.BoxGeometry(2.60, 0.94, 9.45), y: 1.76, z: 0.12 },
      { geo: new THREE.BoxGeometry(2.58, 0.98, 9.25), y: 3.64, z: 0.15 },
      { geo: new THREE.BoxGeometry(2.24, 1.32, 0.14), y: 1.66, z: -5.36 },
      { geo: new THREE.BoxGeometry(2.18, 1.18, 0.14), y: 3.68, z: -5.12 },
    ]);
    const wheelUnit = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 12);
    wheelUnit.rotateZ(Math.PI / 2);
    const rimUnit = new THREE.CylinderGeometry(0.30, 0.30, 0.37, 10);
    rimUnit.rotateZ(Math.PI / 2);
    const wheelsGeo = combinePartGeos([
      { geo: wheelUnit, x: -1.20, y: 0.52, z: -3.25 },
      { geo: wheelUnit, x: 1.20, y: 0.52, z: -3.25 },
      { geo: wheelUnit, x: -1.20, y: 0.52, z: 3.10 },
      { geo: wheelUnit, x: 1.20, y: 0.52, z: 3.10 },
    ]);
    const hlGeo = combinePartGeos([
      { geo: new THREE.BoxGeometry(0.42, 0.20, 0.12), x: -0.92, y: 0.92, z: -5.40 },
      { geo: new THREE.BoxGeometry(0.42, 0.20, 0.12), x: 0.92, y: 0.92, z: -5.40 },
      { geo: rimUnit, x: -1.21, y: 0.52, z: -3.25 },
      { geo: rimUnit, x: 1.21, y: 0.52, z: -3.25 },
      { geo: rimUnit, x: -1.21, y: 0.52, z: 3.10 },
      { geo: rimUnit, x: 1.21, y: 0.52, z: 3.10 },
    ]);
    const destGeo = new THREE.PlaneGeometry(1.82, 0.36);
    destGeo.rotateY(Math.PI);
    destGeo.translate(0, 2.55, -5.36);
    const tlGeo = combinePartGeos([
      { geo: new THREE.BoxGeometry(0.38, 0.28, 0.10), x: -0.92, y: 1.05, z: 5.36 },
      { geo: new THREE.BoxGeometry(0.38, 0.28, 0.10), x: 0.92, y: 1.05, z: 5.36 },
      { geo: new THREE.BoxGeometry(0.18, 0.20, 0.10), x: -1.06, y: 4.18, z: 5.30 },
      { geo: new THREE.BoxGeometry(0.18, 0.20, 0.10), x: 1.06, y: 4.18, z: 5.30 },
    ]);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.26, metalness: 0.22 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.30, metalness: 0.18 });
    const limeMat = new THREE.MeshStandardMaterial({ color: 0x76c828, roughness: 0.28, metalness: 0.16 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x162633, emissive: 0x45351a, emissiveIntensity: 0.55, roughness: 0.08, metalness: 0.55,
    });
    const tyreMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.90 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xfff5cc, emissive: 0xffd268, emissiveIntensity: 1.85, roughness: 0.25, metalness: 0.4 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xe62929, emissive: 0xd11e1e, emissiveIntensity: 1.7 });
    const routeTex = makeBusRouteTexture();
    const destMat = new THREE.MeshBasicMaterial({ map: routeTex });

    this.busMeshes = {
      body: makeInstMesh(bodyGeo, bodyMat, totalBuses),
      band: makeInstMesh(bandGeo, bandMat, totalBuses),
      lime: makeInstMesh(limeGeo, limeMat, totalBuses),
      glass: makeInstMesh(glassGeo, glassMat, totalBuses),
      wheels: makeInstMesh(wheelsGeo, tyreMat, totalBuses),
      hl: makeInstMesh(hlGeo, headMat, totalBuses),
      tl: makeInstMesh(tlGeo, tailMat, totalBuses),
      dest: makeInstMesh(destGeo, destMat, totalBuses),
    };
    this.scene.add(
      this.busMeshes.body, this.busMeshes.band, this.busMeshes.lime,
      this.busMeshes.glass, this.busMeshes.wheels, this.busMeshes.hl,
      this.busMeshes.tl, this.busMeshes.dest
    );

    const s = this._sampleOut;
    for (let i = 0; i < totalBuses; i++) {
      const pts = bPaths[i % bPaths.length];
      if (!pts || pts.length < 2) continue;
      const isGreenTFI = (i % 3 !== 2);
      const t0 = ((i * 0.37) + (Math.floor(i / bPaths.length) * 0.48)) % 0.92 + 0.04;
      const dir = i % 2 === 0 ? 1 : -1;
      const laneOff = -1.75 * dir;
      samplePolyline(pts, t0, s);
      const bx = s.x + s.tz * laneOff;
      const bz = s.z - s.tx * laneOff;
      const by = this.physics ? this.physics.getSurfaceY(bx, bz, false) + 0.04 : this.groundY + 0.04;

      _TMP_COL.setHex(isGreenTFI ? 0x008b45 : 0xf4c41c);
      this.busMeshes.body.setColorAt(i, _TMP_COL);
      _TMP_COL.setHex(isGreenTFI ? 0xf4c41c : 0x0b3a66);
      this.busMeshes.band.setColorAt(i, _TMP_COL);

      const posObj = { x: bx, y: by, z: bz };
      this.buses.push({
        idx: i,
        mesh: { position: posObj }, // Minimap compatibility
        pos: posObj,
        pts, len: polylineLength(pts), t: t0, dir, laneOff,
        speed: 8.8 + (i % 6) * 1.1,
        isGreen: isGreenTFI,
        wasVisible: false,
      });
    }
    this.busMeshes.body.instanceColor.needsUpdate = true;
    this.busMeshes.band.instanceColor.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // 3. 108 Live Cars & Taxis -> ONLY 6 GPU InstancedMesh Draw Calls!
  // -------------------------------------------------------------------------
  _initCarsInstanced() {
    const cPaths = this.walkData.car_paths || this.walkData.bus_paths || [];
    if (cPaths.length === 0) return;
    const totalCars = 108;

    // Sculpted aerodynamic European sedan / hatchback silhouette (beveled hood, raked windshield, curved roof & fastback!)
    const carShell = extrudeSideProfile([
      [-2.20, 0.34], [-2.18, 0.72], [-1.92, 0.92], [-1.05, 1.02],
      [-0.45, 1.52], [0.92, 1.54], [1.62, 1.06], [2.16, 0.94],
      [2.20, 0.36],
    ], 1.84, 0.08);
    const bodyGeo = combinePartGeos([
      { geo: carShell, y: 0.0 },
      // Sculpted side wing mirrors!
      { geo: new THREE.BoxGeometry(0.18, 0.11, 0.14), x: -0.98, y: 1.06, z: -0.62 },
      { geo: new THREE.BoxGeometry(0.18, 0.11, 0.14), x: 0.98, y: 1.06, z: -0.62 },
    ]);
    // Sculpted cabin glass band matching the raked greenhouse + dark front grille!
    const cabGlass = extrudeSideProfile([
      [-0.98, 1.00], [-0.42, 1.48], [0.88, 1.50], [1.54, 1.04],
    ], 1.66, 0.04);
    const cabGeo = combinePartGeos([
      { geo: cabGlass, y: 0.0 },
      { geo: new THREE.BoxGeometry(1.12, 0.24, 0.08), x: 0, y: 0.56, z: -2.21 }, // Front grille
    ]);
    const wheelU = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12);
    wheelU.rotateZ(Math.PI / 2);
    const wheelsGeo = combinePartGeos([
      { geo: wheelU, x: -0.88, y: 0.33, z: -1.34 },
      { geo: wheelU, x: 0.88, y: 0.33, z: -1.34 },
      { geo: wheelU, x: -0.88, y: 0.33, z: 1.32 },
      { geo: wheelU, x: 0.88, y: 0.33, z: 1.32 },
    ]);
    const alloyU = new THREE.CylinderGeometry(0.20, 0.20, 0.26, 8);
    alloyU.rotateZ(Math.PI / 2);
    const hlGeo = combinePartGeos([
      { geo: new THREE.BoxGeometry(0.36, 0.14, 0.09), x: -0.64, y: 0.72, z: -2.20 },
      { geo: new THREE.BoxGeometry(0.36, 0.14, 0.09), x: 0.64, y: 0.72, z: -2.20 },
      // Metallic silver alloy wheel hubs!
      { geo: alloyU, x: -0.89, y: 0.33, z: -1.34 },
      { geo: alloyU, x: 0.89, y: 0.33, z: -1.34 },
      { geo: alloyU, x: -0.89, y: 0.33, z: 1.32 },
      { geo: alloyU, x: 0.89, y: 0.33, z: 1.32 },
    ]);
    const tlGeo = combinePartGeos([
      { geo: new THREE.BoxGeometry(0.42, 0.13, 0.09), x: -0.62, y: 0.82, z: 2.20 },
      { geo: new THREE.BoxGeometry(0.42, 0.13, 0.09), x: 0.62, y: 0.82, z: 2.20 },
    ]);
    const taxiGeo = new THREE.BoxGeometry(0.76, 0.22, 0.26);
    taxiGeo.translate(0, 1.65, 0.16);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.58 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x101c28, roughness: 0.06, metalness: 0.62 });
    const tyreMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.90 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, emissive: 0xffe9a8, emissiveIntensity: 1.55, roughness: 0.22, metalness: 0.55 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xe62929, emissive: 0xd11e1e, emissiveIntensity: 1.65 });
    const taxiMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1.9 });

    this.carMeshes = {
      body: makeInstMesh(bodyGeo, bodyMat, totalCars),
      cab: makeInstMesh(cabGeo, glassMat, totalCars),
      wheels: makeInstMesh(wheelsGeo, tyreMat, totalCars),
      hl: makeInstMesh(hlGeo, headMat, totalCars),
      tl: makeInstMesh(tlGeo, tailMat, totalCars),
      taxi: makeInstMesh(taxiGeo, taxiMat, totalCars),
    };
    this.scene.add(
      this.carMeshes.body, this.carMeshes.cab, this.carMeshes.wheels,
      this.carMeshes.hl, this.carMeshes.tl, this.carMeshes.taxi
    );

    const s = this._sampleOut;
    for (let i = 0; i < totalCars; i++) {
      const pts = cPaths[i % cPaths.length];
      if (!pts || pts.length < 2) continue;
      const isTaxi = (i % 5 === 0);
      const t0 = ((i * 0.193) + Math.random() * 0.08) % 0.92 + 0.04;
      const dir = i % 2 === 0 ? 1 : -1;
      const laneOff = -1.85 * dir;
      samplePolyline(pts, t0, s);
      const cx = s.x + s.tz * laneOff;
      const cz = s.z - s.tx * laneOff;
      const cy = this.physics ? this.physics.getSurfaceY(cx, cz, false) + 0.04 : this.groundY + 0.04;

      _TMP_COL.setHex(isTaxi ? CAR_PAINTS[i % 2 === 0 ? 3 : 7] : CAR_PAINTS[i % CAR_PAINTS.length]);
      this.carMeshes.body.setColorAt(i, _TMP_COL);

      const posObj = { x: cx, y: cy, z: cz };
      this.cars.push({
        idx: i,
        mesh: { position: posObj }, // Minimap compatibility
        pos: posObj,
        pts, len: polylineLength(pts), t: t0, dir, laneOff,
        speed: 10.5 + (i % 7) * 1.35,
        isTaxi,
        wasVisible: false,
      });
    }
    this.carMeshes.body.instanceColor.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // 4. 60 Soaring Seagulls -> ONLY 3 GPU InstancedMesh Draw Calls!
  // -------------------------------------------------------------------------
  _initSeagullsInstanced() {
    const count = 60;
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.7 });
    const bodyGeo = new THREE.ConeGeometry(0.18, 0.92, 6);
    bodyGeo.rotateX(Math.PI / 2);
    const lWingGeo = new THREE.BoxGeometry(1.38, 0.05, 0.27);
    lWingGeo.translate(-0.68, 0, 0);
    const rWingGeo = new THREE.BoxGeometry(1.38, 0.05, 0.27);
    rWingGeo.translate(0.68, 0, 0);

    this.gullMeshes = {
      body: makeInstMesh(bodyGeo, bodyMat, count),
      lWing: makeInstMesh(lWingGeo, bodyMat, count),
      rWing: makeInstMesh(rWingGeo, bodyMat, count),
    };
    this.scene.add(this.gullMeshes.body, this.gullMeshes.lWing, this.gullMeshes.rWing);

    const centers = [
      { x: -115, z: -80, rx: 48, rz: 62 },
      { x: -165, z: -390, rx: 52, rz: 44 },
      { x: -340, z: -755, rx: 115, rz: 48 },
      { x: -1080, z: -855, rx: 145, rz: 55 },
      { x: -1720, z: -720, rx: 165, rz: 95 },
      { x: -1520, z: 165, rx: 145, rz: 105 },
      { x: 580, z: -680, rx: 160, rz: 95 },
      { x: 3160, z: -15, rx: 220, rz: 130 },
      { x: 5620, z: -195, rx: 240, rz: 150 },
      { x: -1000, z: -2278, rx: 145, rz: 120 },
      { x: 250, z: -2420, rx: 185, rz: 115 },
      { x: 2060, z: -2160, rx: 210, rz: 125 },
      { x: 3780, z: -2140, rx: 240, rz: 150 },
    ];
    for (let i = 0; i < count; i++) {
      const c = centers[i % centers.length];
      this.seagulls.push({
        idx: i,
        cx: c.x, cz: c.z,
        rx: c.rx * (0.72 + Math.random() * 0.45),
        rz: c.rz * (0.72 + Math.random() * 0.45),
        baseY: 26 + Math.random() * 26,
        angle: Math.random() * Math.PI * 2,
        speed: (0.20 + Math.random() * 0.14) * (i % 2 === 0 ? 1 : -1),
        flapPhase: Math.random() * Math.PI * 2,
        wasVisible: false,
      });
    }
  }

  _initLuas() {
    const lPts = this.walkData.luas_path;
    if (lPts && lPts.length >= 2) {
      this.luas = createLuasTram();
      this.luasPts = lPts;
      this.luasLen = polylineLength(lPts);
      this.scene.add(this.luas);
    }
    const l2Pts = this.walkData.luas_green_path;
    if (l2Pts && l2Pts.length >= 2) {
      this.luas2 = createLuasTram();
      this.luas2Pts = l2Pts;
      this.luas2Len = polylineLength(l2Pts);
      this.scene.add(this.luas2);
    }
  }

  _initLiffeyBoat() {
    const bPts = this.walkData.liffey_boat_path;
    if (bPts && bPts.length >= 2) {
      this.liffeyBoat = createLiffeyBoat();
      this.boatPts = bPts;
      this.boatLen = polylineLength(bPts);
      this.scene.add(this.liffeyBoat);
    }
    this.bayBoats = [];
    const sailPaths = this.walkData.bay_sailboat_paths || [];
    if (sailPaths.length > 0) {
      const hullGeo = new THREE.BoxGeometry(2.6, 1.1, 8.8);
      const stripeGeo = new THREE.BoxGeometry(2.68, 0.24, 8.9);
      const mastGeo = new THREE.CylinderGeometry(0.06, 0.09, 10.8, 6);
      const mainSailGeo = new THREE.BufferGeometry();
      mainSailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        0, 1.8, -0.2,  0, 1.8, 4.2,  0, 11.4, -0.2,
      ]), 3));
      mainSailGeo.computeVertexNormals();
      const jibGeo = new THREE.BufferGeometry();
      jibGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        0, 1.9, -4.3,  0, 1.9, -0.4,  0, 10.6, -0.4,
      ]), 3));
      jibGeo.computeVertexNormals();
      const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });
      const stripeMats = [0x0f3d6e, 0xb91c1c, 0x047857, 0x1d4ed8, 0xd97706, 0x0f766e].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })
      );
      const mastMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.3, metalness: 0.7 });
      const sailMat = new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.65, side: THREE.DoubleSide });
      sailPaths.forEach((pts, idx) => {
        if (!pts || pts.length < 2) return;
        const g = new THREE.Group();
        const hull = new THREE.Mesh(hullGeo, hullMat); hull.position.y = 0.55;
        const stripe = new THREE.Mesh(stripeGeo, stripeMats[idx % stripeMats.length]); stripe.position.y = 0.96;
        const mast = new THREE.Mesh(mastGeo, mastMat); mast.position.set(0, 6.2, -0.3);
        const sail = new THREE.Mesh(mainSailGeo, sailMat);
        const jib = new THREE.Mesh(jibGeo, sailMat);
        g.add(hull, stripe, mast, sail, jib);
        this.scene.add(g);
        this.bayBoats.push({
          mesh: g, pts, len: polylineLength(pts),
          t: (idx * 0.17) % 1.0,
          speed: 4.8 + (idx % 3) * 1.4,
          bobPhase: idx * 1.3,
        });
      });
    }
  }

  _initDart() {
    const dPts = this.walkData.dart_path;
    if (dPts && dPts.length >= 2) {
      this.dart = createDartTrain();
      this.dartPts = dPts;
      this.dartLen = polylineLength(dPts);
      this.dartY = this.walkData.dart_y || 10.48;
      this.scene.add(this.dart);
    }
    const d2Pts = this.walkData.loopline_dart_path;
    if (d2Pts && d2Pts.length >= 2) {
      this.dart2 = createDartTrain();
      this.dart2Pts = d2Pts;
      this.dart2Len = polylineLength(d2Pts);
      this.dart2Y = this.walkData.loopline_dart_y || 10.72;
      this.scene.add(this.dart2);
    }
    const d3Pts = this.walkData.clontarf_dart_path;
    if (d3Pts && d3Pts.length >= 2) {
      this.dart3 = createDartTrain();
      this.dart3Pts = d3Pts;
      this.dart3Len = polylineLength(d3Pts);
      this.dart3Y = this.walkData.clontarf_dart_y || 9.85;
      this.scene.add(this.dart3);
    }
  }

  scareRadius(originPos, radius = 62.0) {
    let scared = 0;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const dx = n.pos.x - originPos.x;
      const dz = n.pos.z - originPos.z;
      const d = Math.hypot(dx, dz);
      if (d < radius) {
        n.panicTimer = 4.2 + Math.random() * 2.5;
        const inv = d > 0.1 ? 1 / d : 1;
        n.fleeX = dx * inv;
        n.fleeZ = dz * inv;
        scared += 1;
      }
    }
    return scared;
  }

  cheerNear(originPos, radius = 75.0) {
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const d = Math.hypot(n.pos.x - originPos.x, n.pos.z - originPos.z);
      if (d < radius) n.cheerTimer = 3.5;
    }
  }

  update(dt, actorPos, roarActive, isSantaMode = false) {
    this.frameCount = (this.frameCount + 1) | 0;
    const fMod10 = this.frameCount % 10;
    const fMod6 = this.frameCount % 6;
    let reactedCount = 0;
    const s = this._sampleOut;

    // 1. 540 GPU-Instanced Pedestrians (only active matrix updates within 235m; staggered 10-frame path tick beyond!)
    if (this.npcMeshes) {
      let npcDirty = false;
      const M = this.npcMeshes;
      const bnd = this.walkData.bounds;
      for (let i = 0; i < this.npcs.length; i++) {
        const n = this.npcs[i];
        const dx = n.pos.x - actorPos.x;
        const dz = n.pos.z - actorPos.z;
        const dSq = dx * dx + dz * dz;

        if (dSq > 235.0 * 235.0) {
          if (n.wasVisible) {
            n.wasVisible = false;
            M.torso.setMatrixAt(i, _ZERO_MAT);
            M.head.setMatrixAt(i, _ZERO_MAT);
            M.lArm.setMatrixAt(i, _ZERO_MAT);
            M.rArm.setMatrixAt(i, _ZERO_MAT);
            M.lLeg.setMatrixAt(i, _ZERO_MAT);
            M.rLeg.setMatrixAt(i, _ZERO_MAT);
            M.lanyard.setMatrixAt(i, _ZERO_MAT);
            npcDirty = true;
          }
          // Cheap staggered path update every 10th frame -> saves 90% CPU off-screen!
          if ((i % 10) === fMod10) {
            n.t += (n.baseSpeed / n.pathLen) * n.dir * (dt * 10.0);
            if (n.t > 1) { n.t = 1; n.dir = -1; }
            else if (n.t < 0) { n.t = 0; n.dir = 1; }
            samplePolyline(n.pathPts, n.t, s);
            n.pos.x = s.x + s.tz * n.sideOff;
            n.pos.z = s.z - s.tx * n.sideOff;
          }
          continue;
        }

        const d = Math.sqrt(dSq);
        let lArmX = 0, rArmX = 0, lLegX = 0, rLegX = 0;

        if (isSantaMode) {
          if (d < 55) n.cheerTimer = Math.max(n.cheerTimer || 0, 2.0);
          if ((n.cheerTimer || 0) > 0) {
            n.cheerTimer -= dt;
            reactedCount += 1;
            n.yaw = Math.atan2(-dx, -dz);
            n.phase += dt * 10.0;
            lArmX = -2.8 + Math.sin(n.phase) * 0.32;
            rArmX = -2.8 - Math.sin(n.phase) * 0.32;
          } else {
            n.t += (n.baseSpeed / n.pathLen) * n.dir * dt;
            if (n.t > 1) { n.t = 1; n.dir = -1; }
            else if (n.t < 0) { n.t = 0; n.dir = 1; }
            samplePolyline(n.pathPts, n.t, s);
            let tx = s.x + s.tz * n.sideOff;
            let tz = s.z - s.tx * n.sideOff;
            if (this.physics && this.physics.isOnWaterNotBridge(tx, tz)) { tx = s.x; tz = s.z; }
            const kLerp = Math.min(1, dt * 2.2);
            const nx = n.pos.x + (tx - n.pos.x) * kLerp;
            const nz = n.pos.z + (tz - n.pos.z) * kLerp;
            if (!this.physics || !this.physics.isOnWaterNotBridge(nx, nz)) {
              n.pos.x = nx; n.pos.z = nz;
            }
            n.pos.y = this.physics ? this.physics.getSurfaceY(n.pos.x, n.pos.z, false) : this.groundY;
            n.yaw = Math.atan2(-s.tx * n.dir, -s.tz * n.dir);
            n.phase += dt * 6.5;
            lLegX = Math.sin(n.phase) * 0.45;
            rLegX = -lLegX;
            lArmX = -Math.sin(n.phase) * 0.35;
            rArmX = -lArmX;
          }
        } else {
          const triggerDist = roarActive ? 62 : 28;
          if (d < triggerDist) {
            n.panicTimer = Math.max(n.panicTimer, 2.8);
            const inv = d > 0.1 ? 1 / d : 1;
            n.fleeX = dx * inv; n.fleeZ = dz * inv;
          }
          if (n.panicTimer > 0) {
            n.panicTimer -= dt;
            reactedCount += 1;
            const spd = 6.2;
            const candX = Math.max(bnd.x_min + 6, Math.min(bnd.x_max - 6, n.pos.x + n.fleeX * spd * dt));
            const candZ = Math.max(bnd.z_min + 6, Math.min(bnd.z_max - 6, n.pos.z + n.fleeZ * spd * dt));
            const blocked = this.physics && (
              this.physics.isOnWaterNotBridge(candX, candZ) ||
              this.physics.isPointInsideBuilding(candX, this.groundY + 1.0, candZ, 0.45)
            );
            if (!blocked) {
              n.pos.x = candX; n.pos.z = candZ;
            } else {
              const tx = -n.fleeZ, tz = n.fleeX;
              const altX = n.pos.x + tx * spd * dt;
              const altZ = n.pos.z + tz * spd * dt;
              if (!this.physics || !this.physics.isOnWaterNotBridge(altX, altZ)) {
                n.fleeX = tx; n.fleeZ = tz; n.pos.x = altX; n.pos.z = altZ;
              } else {
                n.fleeX = -n.fleeX; n.fleeZ = -n.fleeZ;
              }
            }
            n.pos.y = this.physics ? this.physics.getSurfaceY(n.pos.x, n.pos.z, false) : this.groundY;
            n.yaw = Math.atan2(-n.fleeX, -n.fleeZ);
            n.phase += dt * 16.5;
            lLegX = Math.sin(n.phase) * 0.85;
            rLegX = -lLegX;
            lArmX = -2.6 + Math.sin(n.phase * 1.3) * 0.35;
            rArmX = -2.6 - Math.sin(n.phase * 1.3) * 0.35;
          } else {
            n.t += (n.baseSpeed / n.pathLen) * n.dir * dt;
            if (n.t > 1) { n.t = 1; n.dir = -1; }
            else if (n.t < 0) { n.t = 0; n.dir = 1; }
            samplePolyline(n.pathPts, n.t, s);
            let tx = s.x + s.tz * n.sideOff;
            let tz = s.z - s.tx * n.sideOff;
            if (this.physics && this.physics.isOnWaterNotBridge(tx, tz)) { tx = s.x; tz = s.z; }
            const kLerp = Math.min(1, dt * 2.2);
            const nx = n.pos.x + (tx - n.pos.x) * kLerp;
            const nz = n.pos.z + (tz - n.pos.z) * kLerp;
            if (!this.physics || !this.physics.isOnWaterNotBridge(nx, nz)) {
              n.pos.x = nx; n.pos.z = nz;
            }
            n.pos.y = this.physics ? this.physics.getSurfaceY(n.pos.x, n.pos.z, false) : this.groundY;
            n.yaw = Math.atan2(-s.tx * n.dir, -s.tz * n.dir);
            n.phase += dt * 6.5;
            lLegX = Math.sin(n.phase) * 0.45;
            rLegX = -lLegX;
            lArmX = -Math.sin(n.phase) * 0.35;
            rArmX = -lArmX;
          }
        }

        const x = n.pos.x, y = n.pos.y, z = n.pos.z, yaw = n.yaw;
        setPartMat(M.torso, i, x, y, z, yaw, 0, 1.05, 0);
        setPartMat(M.head, i, x, y, z, yaw, 0, 1.62, 0);
        setPartMat(M.lArm, i, x, y, z, yaw, -0.30, 1.33, 0, lArmX);
        setPartMat(M.rArm, i, x, y, z, yaw, 0.30, 1.33, 0, rArmX);
        setPartMat(M.lLeg, i, x, y, z, yaw, -0.12, 0.70, 0, lLegX);
        setPartMat(M.rLeg, i, x, y, z, yaw, 0.12, 0.70, 0, rLegX);
        if (n.hasLanyard) setPartMat(M.lanyard, i, x, y, z, yaw, 0, 1.12, 0);
        else if (!n.wasVisible) M.lanyard.setMatrixAt(i, _ZERO_MAT);
        n.wasVisible = true;
        npcDirty = true;
      }
      if (npcDirty) {
        M.torso.instanceMatrix.needsUpdate = true;
        M.head.instanceMatrix.needsUpdate = true;
        M.lArm.instanceMatrix.needsUpdate = true;
        M.rArm.instanceMatrix.needsUpdate = true;
        M.lLeg.instanceMatrix.needsUpdate = true;
        M.rLeg.instanceMatrix.needsUpdate = true;
        M.lanyard.instanceMatrix.needsUpdate = true;
      }
    }

    // 2. 34 GPU-Instanced Double-Decker Dublin Buses
    if (this.busMeshes) {
      let busDirty = false;
      const B = this.busMeshes;
      for (let i = 0; i < this.buses.length; i++) {
        const b = this.buses[i];
        const dSq = (b.pos.x - actorPos.x) ** 2 + (b.pos.z - actorPos.z) ** 2;
        if (dSq > 540.0 * 540.0) {
          if (b.wasVisible) {
            b.wasVisible = false;
            B.body.setMatrixAt(i, _ZERO_MAT);
            B.band.setMatrixAt(i, _ZERO_MAT);
            B.lime.setMatrixAt(i, _ZERO_MAT);
            B.glass.setMatrixAt(i, _ZERO_MAT);
            B.wheels.setMatrixAt(i, _ZERO_MAT);
            B.hl.setMatrixAt(i, _ZERO_MAT);
            B.tl.setMatrixAt(i, _ZERO_MAT);
            B.dest.setMatrixAt(i, _ZERO_MAT);
            busDirty = true;
          }
          if ((i % 6) === fMod6) {
            b.t += (b.speed / b.len) * b.dir * (dt * 6.0);
            if (b.t > 1) { b.t = 1; b.dir = -1; b.laneOff = -1.75 * b.dir; }
            else if (b.t < 0) { b.t = 0; b.dir = 1; b.laneOff = -1.75 * b.dir; }
            samplePolyline(b.pts, b.t, s);
            b.pos.x = s.x + s.tz * b.laneOff;
            b.pos.z = s.z - s.tx * b.laneOff;
          }
          continue;
        }
        if (isSantaMode || dSq > 400.0) {
          b.t += (b.speed / b.len) * b.dir * dt;
          if (b.t > 1) { b.t = 1; b.dir = -1; b.laneOff = -1.75 * b.dir; }
          else if (b.t < 0) { b.t = 0; b.dir = 1; b.laneOff = -1.75 * b.dir; }
        }
        samplePolyline(b.pts, b.t, s);
        let bx = s.x + s.tz * b.laneOff;
        let bz = s.z - s.tx * b.laneOff;
        if (this.physics && this.physics.isOnWaterNotBridge(bx, bz)) { bx = s.x; bz = s.z; }
        const by = this.physics ? this.physics.getSurfaceY(bx, bz, false) + 0.04 : this.groundY + 0.04;
        b.pos.x = bx; b.pos.y = by; b.pos.z = bz;
        const yaw = Math.atan2(-s.tx * b.dir, -s.tz * b.dir);
        _TMP_POS.set(bx, by, bz);
        _TMP_EULER.set(0, yaw, 0, 'YXZ');
        _TMP_QUAT.setFromEuler(_TMP_EULER);
        _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE);
        B.body.setMatrixAt(i, _TMP_M1);
        B.band.setMatrixAt(i, _TMP_M1);
        B.lime.setMatrixAt(i, b.isGreen ? _TMP_M1 : _ZERO_MAT);
        B.glass.setMatrixAt(i, _TMP_M1);
        B.wheels.setMatrixAt(i, _TMP_M1);
        B.hl.setMatrixAt(i, _TMP_M1);
        B.tl.setMatrixAt(i, _TMP_M1);
        B.dest.setMatrixAt(i, _TMP_M1);
        b.wasVisible = true;
        busDirty = true;
      }
      if (busDirty) {
        B.body.instanceMatrix.needsUpdate = true;
        B.band.instanceMatrix.needsUpdate = true;
        B.lime.instanceMatrix.needsUpdate = true;
        B.glass.instanceMatrix.needsUpdate = true;
        B.wheels.instanceMatrix.needsUpdate = true;
        B.hl.instanceMatrix.needsUpdate = true;
        B.tl.instanceMatrix.needsUpdate = true;
        B.dest.instanceMatrix.needsUpdate = true;
      }
    }

    // 3. 108 GPU-Instanced Live City Cars & Dublin Taxis
    if (this.carMeshes) {
      let carDirty = false;
      const C = this.carMeshes;
      for (let i = 0; i < this.cars.length; i++) {
        const c = this.cars[i];
        const dSq = (c.pos.x - actorPos.x) ** 2 + (c.pos.z - actorPos.z) ** 2;
        if (dSq > 370.0 * 370.0) {
          if (c.wasVisible) {
            c.wasVisible = false;
            C.body.setMatrixAt(i, _ZERO_MAT);
            C.cab.setMatrixAt(i, _ZERO_MAT);
            C.wheels.setMatrixAt(i, _ZERO_MAT);
            C.hl.setMatrixAt(i, _ZERO_MAT);
            C.tl.setMatrixAt(i, _ZERO_MAT);
            C.taxi.setMatrixAt(i, _ZERO_MAT);
            carDirty = true;
          }
          if ((i % 6) === fMod6) {
            c.t += (c.speed / c.len) * c.dir * (dt * 6.0);
            if (c.t > 1) { c.t = 1; c.dir = -1; c.laneOff = -1.85 * c.dir; }
            else if (c.t < 0) { c.t = 0; c.dir = 1; c.laneOff = -1.85 * c.dir; }
            samplePolyline(c.pts, c.t, s);
            c.pos.x = s.x + s.tz * c.laneOff;
            c.pos.z = s.z - s.tx * c.laneOff;
          }
          continue;
        }
        if (isSantaMode || dSq > 256.0) {
          c.t += (c.speed / c.len) * c.dir * dt;
          if (c.t > 1) { c.t = 1; c.dir = -1; c.laneOff = -1.85 * c.dir; }
          else if (c.t < 0) { c.t = 0; c.dir = 1; c.laneOff = -1.85 * c.dir; }
        }
        samplePolyline(c.pts, c.t, s);
        let cx = s.x + s.tz * c.laneOff;
        let cz = s.z - s.tx * c.laneOff;
        if (this.physics && this.physics.isOnWaterNotBridge(cx, cz)) { cx = s.x; cz = s.z; }
        const cy = this.physics ? this.physics.getSurfaceY(cx, cz, false) + 0.04 : this.groundY + 0.04;
        c.pos.x = cx; c.pos.y = cy; c.pos.z = cz;
        const yaw = Math.atan2(-s.tx * c.dir, -s.tz * c.dir);
        _TMP_POS.set(cx, cy, cz);
        _TMP_EULER.set(0, yaw, 0, 'YXZ');
        _TMP_QUAT.setFromEuler(_TMP_EULER);
        _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE);
        C.body.setMatrixAt(i, _TMP_M1);
        C.cab.setMatrixAt(i, _TMP_M1);
        C.wheels.setMatrixAt(i, _TMP_M1);
        C.hl.setMatrixAt(i, _TMP_M1);
        C.tl.setMatrixAt(i, _TMP_M1);
        C.taxi.setMatrixAt(i, c.isTaxi ? _TMP_M1 : _ZERO_MAT);
        c.wasVisible = true;
        carDirty = true;
      }
      if (carDirty) {
        C.body.instanceMatrix.needsUpdate = true;
        C.cab.instanceMatrix.needsUpdate = true;
        C.wheels.instanceMatrix.needsUpdate = true;
        C.hl.instanceMatrix.needsUpdate = true;
        C.tl.instanceMatrix.needsUpdate = true;
        C.taxi.instanceMatrix.needsUpdate = true;
      }
    }

    // 4. Three Elevated DART Trains (Barrow St, Loopline Bridge, Connolly -> Fairview -> Clontarf!)
    if (this.dart) {
      if (this.dartPause > 0) this.dartPause -= dt;
      else {
        this.dartT += (18.5 / this.dartLen) * this.dartDir * dt;
        if (this.dartT >= 0.96) { this.dartT = 0.96; this.dartDir = -1; this.dartPause = 2.4; }
        else if (this.dartT <= 0.04) { this.dartT = 0.04; this.dartDir = 1; this.dartPause = 2.4; }
      }
      samplePolyline(this.dartPts, this.dartT, s);
      this.dart.position.set(s.x, this.dartY, s.z);
      this.dart.rotation.y = Math.atan2(-s.tx, -s.tz);
    }
    if (this.dart2) {
      if (this.dart2Pause > 0) this.dart2Pause -= dt;
      else {
        this.dart2T += (19.5 / this.dart2Len) * this.dart2Dir * dt;
        if (this.dart2T >= 0.96) { this.dart2T = 0.96; this.dart2Dir = -1; this.dart2Pause = 2.2; }
        else if (this.dart2T <= 0.04) { this.dart2T = 0.04; this.dart2Dir = 1; this.dart2Pause = 2.2; }
      }
      samplePolyline(this.dart2Pts, this.dart2T, s);
      this.dart2.position.set(s.x, this.dart2Y, s.z);
      this.dart2.rotation.y = Math.atan2(-s.tx, -s.tz);
    }
    if (this.dart3) {
      if (this.dart3Pause > 0) this.dart3Pause -= dt;
      else {
        this.dart3T += (24.0 / this.dart3Len) * this.dart3Dir * dt;
        if (this.dart3T >= 0.97) { this.dart3T = 0.97; this.dart3Dir = -1; this.dart3Pause = 2.0; }
        else if (this.dart3T <= 0.03) { this.dart3T = 0.03; this.dart3Dir = 1; this.dart3Pause = 2.0; }
      }
      samplePolyline(this.dart3Pts, this.dart3T, s);
      this.dart3.position.set(s.x, this.dart3Y, s.z);
      this.dart3.rotation.y = Math.atan2(-s.tx, -s.tz);
    }

    // 5. Two Animated Luas Trams (Red & Green Lines)
    if (this.luas) {
      if (this.luasPause > 0) this.luasPause -= dt;
      else {
        this.luasT += (14.5 / this.luasLen) * this.luasDir * dt;
        if (this.luasT >= 0.97) { this.luasT = 0.97; this.luasDir = -1; this.luasPause = 2.0; }
        else if (this.luasT <= 0.03) { this.luasT = 0.03; this.luasDir = 1; this.luasPause = 2.0; }
      }
      samplePolyline(this.luasPts, this.luasT, s);
      this.luas.position.set(s.x, this.groundY + 0.10, s.z);
      this.luas.rotation.y = Math.atan2(-s.tx * this.luasDir, -s.tz * this.luasDir);
    }
    if (this.luas2) {
      if (this.luas2Pause > 0) this.luas2Pause -= dt;
      else {
        this.luas2T += (13.5 / this.luas2Len) * this.luas2Dir * dt;
        if (this.luas2T >= 0.97) { this.luas2T = 0.97; this.luas2Dir = -1; this.luas2Pause = 2.2; }
        else if (this.luas2T <= 0.03) { this.luas2T = 0.03; this.luas2Dir = 1; this.luas2Pause = 2.2; }
      }
      samplePolyline(this.luas2Pts, this.luas2T, s);
      this.luas2.position.set(s.x, this.groundY + 0.10, s.z);
      this.luas2.rotation.y = Math.atan2(-s.tx * this.luas2Dir, -s.tz * this.luas2Dir);
    }

    // 6. River Liffey Tour Boat & 6 Live Animated Dublin Bay / Clontarf Sailboats
    if (this.liffeyBoat) {
      this.boatT += (7.5 / this.boatLen) * this.boatDir * dt;
      if (this.boatT >= 0.97) { this.boatT = 0.97; this.boatDir = -1; }
      else if (this.boatT <= 0.03) { this.boatT = 0.03; this.boatDir = 1; }
      samplePolyline(this.boatPts, this.boatT, s);
      this.liffeyBoat.position.set(s.x, this.waterY + 0.06, s.z);
      this.liffeyBoat.rotation.y = Math.atan2(-s.tx * this.boatDir, -s.tz * this.boatDir);
    }
    for (let i = 0; i < this.bayBoats.length; i++) {
      const sb = this.bayBoats[i];
      sb.t = (sb.t + (sb.speed / sb.len) * dt) % 1.0;
      sb.bobPhase += dt * 2.1;
      samplePolyline(sb.pts, sb.t, s);
      sb.mesh.position.set(s.x, this.waterY + 0.08 + Math.sin(sb.bobPhase) * 0.14, s.z);
      sb.mesh.rotation.y = Math.atan2(-s.tx, -s.tz);
      sb.mesh.rotation.z = Math.sin(sb.bobPhase * 0.7) * 0.08;
    }

    // 7. 60 GPU-Instanced Soaring Dublin Bay Seagulls
    if (this.gullMeshes) {
      let gullDirty = false;
      const G = this.gullMeshes;
      for (let i = 0; i < this.seagulls.length; i++) {
        const sg = this.seagulls[i];
        sg.angle += sg.speed * dt;
        const nx = sg.cx + Math.cos(sg.angle) * sg.rx;
        const nz = sg.cz + Math.sin(sg.angle) * sg.rz;
        const dSq = (nx - actorPos.x) ** 2 + (nz - actorPos.z) ** 2;
        if (dSq > 520.0 * 520.0) {
          if (sg.wasVisible) {
            sg.wasVisible = false;
            G.body.setMatrixAt(i, _ZERO_MAT);
            G.lWing.setMatrixAt(i, _ZERO_MAT);
            G.rWing.setMatrixAt(i, _ZERO_MAT);
            gullDirty = true;
          }
          continue;
        }
        sg.flapPhase += dt * 4.8;
        const ny = sg.baseY + Math.sin(sg.angle * 2.0) * 2.8;
        const vx = -Math.sin(sg.angle) * sg.rx * sg.speed;
        const vz = Math.cos(sg.angle) * sg.rz * sg.speed;
        const yaw = Math.atan2(vx, vz);
        const flap = Math.sin(sg.flapPhase) * 0.48;
        setPartMat(G.body, i, nx, ny, nz, yaw, 0, 0, 0);
        setPartMat(G.lWing, i, nx, ny, nz, yaw, 0, 0, 0, 0, flap);
        setPartMat(G.rWing, i, nx, ny, nz, yaw, 0, 0, 0, 0, -flap);
        sg.wasVisible = true;
        gullDirty = true;
      }
      if (gullDirty) {
        G.body.instanceMatrix.needsUpdate = true;
        G.lWing.instanceMatrix.needsUpdate = true;
        G.rWing.instanceMatrix.needsUpdate = true;
      }
    }

    return reactedCount;
  }
}
