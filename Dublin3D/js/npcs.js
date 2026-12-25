// Lively Dublin Pedestrians (with T-Rex panic & Dublin speech bubbles),
// Yellow/Blue Dublin Double-Decker Buses, and Animated 3-Car DART Train!
import * as THREE from 'three';

const COAT_COLORS = [
  0x223344, 0x7b2d26, 0x1f5e43, 0x4b5563, 0x2c4c7e,
  0xc68b2e, 0x5d3d5a, 0x3b4958, 0x8d4a32, 0x1e293b,
];
const SKIN_COLORS = [0xf2cbb2, 0xe4b393, 0xc9916d, 0x9b6b4f, 0xf6d8c3];
const DUBLIN_QUIPS = [
  'Ah jaysus, a T-Rex!',
  'Mind the Skybridge!',
  'Late for standup!',
  'Me chicken fillet roll!',
  'Call the Gardaí!',
  'Is this a Google perk?!',
  'Post it on Slack!',
  'Grand Canal is NOT safe!',
  'Run for the DART!',
  'State of Barrow Street!',
  'Only in Dublin 4!',
  'Get a selfie with it!',
  'Meet ya at the Spire!',
  'Pint in Temple Bar!',
  'Meet ya at Fusiliers’ Arch!',
  'Coffee in Bewley’s!',
  'Pint at The Bleeding Horse!',
  'Stroll down Portobello Canal!',
];
const SANTA_QUIPS = [
  'Look up, it’s Santa!',
  'Happy Christmas Dublin!',
  'Drop one on Barrow St!',
  'Rudolph’s over Bolands!',
  'Leave a mince pie out!',
  'Nollaig Shona!',
  'Best Christmas Eve ever!',
  'Is that a flying sleigh?!',
  'Wave at Santa!',
  'Santa loves Dublin!',
  'Santa’s over Ha’penny Bridge!',
  'Grafton St lights are class!',
  'Live gig at Whelan’s tonight!',
  'Portobello looks magical!',
];

function makeBubbleTexture(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.strokeStyle = '#14202b';
  ctx.lineWidth = 6;

  // Rounded pill bubble
  const x = 18, y = 12, w = 476, h = 72, r = 24;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Speech tail
  ctx.beginPath();
  ctx.moveTo(240, 84);
  ctx.lineTo(256, 106);
  ctx.lineTo(272, 84);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f1720';
  ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 48);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function samplePolyline(pts, t) {
  if (!pts || pts.length < 2) return { x: 0, z: 0, tx: 0, tz: -1 };
  let total = 0;
  const segLens = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLens.push(l);
    total += l;
  }
  const target = Math.max(0, Math.min(total, t * total));
  let acc = 0;
  for (let i = 0; i < segLens.length; i++) {
    const sl = segLens[i];
    if (acc + sl >= target || i === segLens.length - 1) {
      const f = sl > 1e-4 ? (target - acc) / sl : 0;
      const x0 = pts[i][0], z0 = pts[i][1];
      const x1 = pts[i + 1][0], z1 = pts[i + 1][1];
      const dx = x1 - x0, dz = z1 - z0;
      const ln = Math.hypot(dx, dz) || 1;
      return {
        x: x0 + dx * f,
        z: z0 + dz * f,
        tx: dx / ln,
        tz: dz / ln,
      };
    }
    acc += sl;
  }
  return { x: pts[0][0], z: pts[0][1], tx: 0, tz: -1 };
}

function polylineLength(pts) {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    s += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  }
  return Math.max(1, s);
}

// ---------------------------------------------------------------------------
// Shared Vehicle Geometries & Materials + Dublin Double-Decker Bus (TFI Green & Classic)
// ---------------------------------------------------------------------------
let _vehAssets = null;
function getVehAssets() {
  if (_vehAssets) return _vehAssets;
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const carWheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 8);
  carWheelGeo.rotateZ(Math.PI / 2);
  _vehAssets = {
    busLowGeo: new THREE.BoxGeometry(2.55, 2.05, 10.6),
    busBandGeo: new THREE.BoxGeometry(2.58, 0.56, 10.64),
    busHiGeo: new THREE.BoxGeometry(2.55, 1.85, 10.5),
    busStripeGeo: new THREE.BoxGeometry(2.60, 0.24, 10.66),
    busWinLowGeo: new THREE.BoxGeometry(2.60, 0.92, 9.6),
    busWinHiGeo: new THREE.BoxGeometry(2.60, 0.95, 9.6),
    busFrontGeo: new THREE.BoxGeometry(2.28, 2.8, 0.12),
    busHlGeo: new THREE.BoxGeometry(0.38, 0.22, 0.10),
    busTlGeo: new THREE.BoxGeometry(0.34, 0.28, 0.10),
    busSignGeo: new THREE.PlaneGeometry(1.75, 0.34),
    busWheelGeo: wheelGeo,
    carBodyGeo: new THREE.BoxGeometry(1.82, 0.78, 4.35),
    carCabGeo: new THREE.BoxGeometry(1.56, 0.58, 2.25),
    carHlGeo: new THREE.BoxGeometry(0.30, 0.16, 0.08),
    carTlGeo: new THREE.BoxGeometry(0.28, 0.16, 0.08),
    carTaxiGeo: new THREE.BoxGeometry(0.68, 0.20, 0.28),
    carWheelGeo,
    yellow: new THREE.MeshStandardMaterial({ color: 0xf4c41c, roughness: 0.34, metalness: 0.15 }),
    tfiGreen: new THREE.MeshStandardMaterial({ color: 0x008b45, roughness: 0.32, metalness: 0.18 }),
    tfiLime: new THREE.MeshStandardMaterial({ color: 0x76c828, roughness: 0.32, metalness: 0.14 }),
    navy: new THREE.MeshStandardMaterial({ color: 0x0b3a66, roughness: 0.38, metalness: 0.18 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x162633, roughness: 0.08, metalness: 0.45 }),
    tyre: new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.88 }),
    head: new THREE.MeshStandardMaterial({ color: 0xfff5cc, emissive: 0xffe9a0, emissiveIntensity: 1.5 }),
    tail: new THREE.MeshStandardMaterial({ color: 0xd92626, emissive: 0xc21e1e, emissiveIntensity: 1.3 }),
    taxiSign: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1.8 }),
    carPaints: [0xcbd5e1, 0x1e3a5f, 0x7f1d1d, 0xf1f5f9, 0x1f2937, 0x14532d, 0x374151, 0x0f172a].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.52 })
    ),
  };
  return _vehAssets;
}

function createDublinBus(routeText = '1  RINGSEND', isGreenTFI = true) {
  const g = new THREE.Group();
  const A = getVehAssets();

  // Iconic TFI Emerald-Green & Yellow Double-Decker Dublin Bus (or Classic Blue/Yellow!)
  const bodyLow = new THREE.Mesh(A.busLowGeo, isGreenTFI ? A.tfiGreen : A.yellow);
  bodyLow.position.set(0, 1.45, 0);
  bodyLow.castShadow = true;
  const band = new THREE.Mesh(A.busBandGeo, isGreenTFI ? A.yellow : A.navy);
  band.position.set(0, 2.48, 0);
  const bodyHi = new THREE.Mesh(A.busHiGeo, isGreenTFI ? A.tfiGreen : A.yellow);
  bodyHi.position.set(0, 3.65, 0);
  bodyHi.castShadow = true;
  if (isGreenTFI) {
    const limeAccent = new THREE.Mesh(A.busStripeGeo, A.tfiLime);
    limeAccent.position.set(0, 2.86, 0);
    const yellowRoof = new THREE.Mesh(A.busStripeGeo, A.yellow);
    yellowRoof.position.set(0, 4.52, 0);
    g.add(limeAccent, yellowRoof);
  }

  const winLow = new THREE.Mesh(A.busWinLowGeo, A.glass);
  winLow.position.set(0, 1.78, 0);
  const winHi = new THREE.Mesh(A.busWinHiGeo, A.glass);
  winHi.position.set(0, 3.62, 0);
  const frontW = new THREE.Mesh(A.busFrontGeo, A.glass);
  frontW.position.set(0, 2.65, -5.30);

  for (const wx of [-1.22, 1.22]) {
    for (const wz of [-3.3, 3.1]) {
      const w = new THREE.Mesh(A.busWheelGeo, A.tyre);
      w.position.set(wx, 0.52, wz);
      g.add(w);
    }
  }
  for (const hx of [-0.9, 0.9]) {
    const hl = new THREE.Mesh(A.busHlGeo, A.head);
    hl.position.set(hx, 0.95, -5.34);
    const tl = new THREE.Mesh(A.busTlGeo, A.tail);
    tl.position.set(hx, 1.05, 5.34);
    g.add(hl, tl);
  }
  g.add(bodyLow, band, bodyHi, winLow, winHi, frontW);

  const sc = document.createElement('canvas');
  sc.width = 256; sc.height = 48;
  const sctx = sc.getContext('2d');
  sctx.fillStyle = '#0d1117'; sctx.fillRect(0, 0, 256, 48);
  sctx.fillStyle = isGreenTFI ? '#fef08a' : '#facc15';
  sctx.font = 'bold 24px monospace'; sctx.textAlign = 'center';
  sctx.fillText(routeText, 128, 32);
  const stex = new THREE.CanvasTexture(sc);
  const sign = new THREE.Mesh(A.busSignGeo, new THREE.MeshBasicMaterial({ map: stex }));
  sign.position.set(0, 2.55, -5.36);
  sign.rotation.y = Math.PI;
  g.add(sign);

  return g;
}

function createTrafficCar(paintIdx = 0, isTaxi = false) {
  const g = new THREE.Group();
  const A = getVehAssets();
  const paint = isTaxi ? A.carPaints[paintIdx % 2 === 0 ? 3 : 7] : A.carPaints[paintIdx % A.carPaints.length];
  const body = new THREE.Mesh(A.carBodyGeo, paint);
  body.position.set(0, 0.66, 0);
  const cab = new THREE.Mesh(A.carCabGeo, A.glass);
  cab.position.set(0, 1.28, 0.22);
  g.add(body, cab);
  if (isTaxi) {
    const tSign = new THREE.Mesh(A.carTaxiGeo, A.taxiSign);
    tSign.position.set(0, 1.66, 0.15);
    g.add(tSign);
  }
  for (const wx of [-0.88, 0.88]) {
    for (const wz of [-1.32, 1.32]) {
      const w = new THREE.Mesh(A.carWheelGeo, A.tyre);
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }
  }
  for (const hx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(A.carHlGeo, A.head);
    hl.position.set(hx, 0.68, -2.20);
    const tl = new THREE.Mesh(A.carTlGeo, A.tail);
    tl.position.set(hx, 0.72, 2.20);
    g.add(hl, tl);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 3-Car Emerald & Yellow Irish Rail DART Train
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
    body.castShadow = true;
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

// ---------------------------------------------------------------------------
// Sleek Silver & Purple Dublin Luas Red Line Tram (3-car articulated)
// ---------------------------------------------------------------------------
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
    body.castShadow = true;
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

// ---------------------------------------------------------------------------
// Illuminated River Liffey Tour Boat ("Liffey Voyager")
// ---------------------------------------------------------------------------
function createLiffeyBoat() {
  const g = new THREE.Group();
  const navy = new THREE.MeshStandardMaterial({ color: 0x102845, roughness: 0.35, metalness: 0.2 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.3 });
  const glow = new THREE.MeshStandardMaterial({ color: 0xffdf96, emissive: 0xffc864, emissiveIntensity: 2.0 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 17.5), navy);
  hull.position.y = 0.65;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.85, 11.2), white);
  cab.position.set(0, 2.15, 0.5);
  const win = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.95, 9.8), glow);
  win.position.set(0, 2.22, 0.5);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.2, 4), navy);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.0, 1.0, 0.42);
  bow.position.set(0, 0.65, -10.5);
  g.add(hull, cab, win, bow);
  return g;
}

// ---------------------------------------------------------------------------
// Crowd, Bus, Luas Tram, Liffey Boat & DART Manager
// ---------------------------------------------------------------------------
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
    this.dart = null;
    this.dartT = 0.25;
    this.dartDir = 1;
    this.dartPause = 0;
    this.dart2 = null;
    this.dart2T = 0.52;
    this.dart2Dir = -1;
    this.dart2Pause = 0;
    this.luas = null;
    this.luasT = 0.15;
    this.luasDir = 1;
    this.luasPause = 0;
    this.luas2 = null;
    this.luas2T = 0.42;
    this.luas2Dir = 1;
    this.luas2Pause = 0;
    this.liffeyBoat = null;
    this.boatT = 0.35;
    this.boatDir = 1;
    this.activeBubbles = 0;
    this.bubbleTextures = DUBLIN_QUIPS.map((q) => makeBubbleTexture(q));
    this.santaBubbleTextures = SANTA_QUIPS.map((q) => makeBubbleTexture(q));

    this._initNPCs();
    this._initBuses();
    this._initTrafficCars();
    this._initDart();
    this._initLuas();
    this._initLiffeyBoat();
    this._initSeagulls();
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
    if (!bPts || bPts.length < 2) return;
    this.liffeyBoat = createLiffeyBoat();
    this.boatPts = bPts;
    this.boatLen = polylineLength(bPts);
    this.scene.add(this.liffeyBoat);
  }

  _initSeagulls() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.7 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
    const bodyGeo = new THREE.ConeGeometry(0.18, 0.92, 6);
    bodyGeo.rotateX(Math.PI / 2);
    const wingGeo = new THREE.BoxGeometry(1.15, 0.05, 0.28);
    const centers = [
      { x: -115, z: -80, rx: 48, rz: 62 },    // Grand Canal Dock Basin
      { x: -165, z: -390, rx: 52, rz: 44 },   // Grand Canal Square
      { x: -340, z: -755, rx: 115, rz: 48 },  // River Liffey & Samuel Beckett Bridge
      { x: -1080, z: -855, rx: 145, rz: 55 }, // The Custom House, CHQ & Loopline Bridge!
      { x: -1720, z: -720, rx: 165, rz: 95 }, // Ha'penny Bridge, O'Connell Bridge, Temple Bar & The Spire!
      { x: -1520, z: 165, rx: 145, rz: 105 }, // St Stephen's Green Lake, Fusiliers' Arch & Grafton Street!
    ];
    for (let i = 0; i < 36; i++) {
      const c = centers[Math.floor(i / 6) % centers.length];
      const g = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      const lPivot = new THREE.Group();
      const rPivot = new THREE.Group();
      const lw = new THREE.Mesh(wingGeo, bodyMat);
      lw.position.x = -0.56;
      const lTip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.22), tipMat);
      lTip.position.x = -1.16;
      lPivot.add(lw, lTip);
      const rw = new THREE.Mesh(wingGeo, bodyMat);
      rw.position.x = 0.56;
      const rTip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.22), tipMat);
      rTip.position.x = 1.16;
      rPivot.add(rw, rTip);
      g.add(body, lPivot, rPivot);
      this.scene.add(g);
      this.seagulls.push({
        group: g, lPivot, rPivot,
        cx: c.x, cz: c.z,
        rx: c.rx * (0.72 + Math.random() * 0.45),
        rz: c.rz * (0.72 + Math.random() * 0.45),
        baseY: 26 + Math.random() * 26,
        angle: Math.random() * Math.PI * 2,
        speed: (0.20 + Math.random() * 0.14) * (i % 2 === 0 ? 1 : -1),
        flapPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  _initNPCs() {
    const paths = this.walkData.npc_paths || [];
    if (paths.length === 0) return;

    const headGeo = new THREE.SphereGeometry(0.21, 8, 6);
    const torsoGeo = new THREE.BoxGeometry(0.44, 0.68, 0.24);
    const limbGeo = new THREE.BoxGeometry(0.14, 0.68, 0.14);
    const lanGeo = new THREE.BoxGeometry(0.14, 0.22, 0.27);

    // Shared PBR material pools (saves 500+ duplicate shader/material allocations with zero visual change!)
    const coatMats = COAT_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 }));
    const skinMats = SKIN_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }));
    const legMats = [
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }),
    ];
    const lanMats = [0x4285f4, 0xea4335, 0xfbbc05, 0x34a853].map((c) => new THREE.MeshBasicMaterial({ color: c }));

    const count = 420;
    for (let i = 0; i < count; i++) {
      const pIdx = i % paths.length;
      const pts = paths[pIdx];
      const len = polylineLength(pts);
      let t = Math.random();
      let pos = samplePolyline(pts, t);
      let offSide = (Math.random() - 0.5) * 3.0;
      if (this.physics) {
        let sx = pos.x + pos.tz * offSide;
        let sz = pos.z - pos.tx * offSide;
        if (this.physics.isOnWaterNotBridge(sx, sz)) {
          offSide = 0;
          sx = pos.x; sz = pos.z;
          for (let tries = 0; tries < 8 && this.physics.isOnWaterNotBridge(sx, sz); tries++) {
            t = (t + 0.12) % 1.0;
            pos = samplePolyline(pts, t);
            sx = pos.x; sz = pos.z;
          }
        }
      }

      const g = new THREE.Group();
      const coatMat = coatMats[i % coatMats.length];
      const skinMat = skinMats[i % skinMats.length];
      const legMat = legMats[i % 3 === 0 ? 0 : 1];

      const torso = new THREE.Mesh(torsoGeo, coatMat);
      torso.position.y = 1.05;
      torso.castShadow = true;
      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.y = 1.62;
      head.castShadow = true;
      const lArm = new THREE.Mesh(limbGeo, coatMat);
      lArm.position.set(-0.30, 1.05, 0);
      const rArm = new THREE.Mesh(limbGeo, coatMat);
      rArm.position.set(0.30, 1.05, 0);
      const lLeg = new THREE.Mesh(limbGeo, legMat);
      lLeg.position.set(-0.12, 0.36, 0);
      const rLeg = new THREE.Mesh(limbGeo, legMat);
      rLeg.position.set(0.12, 0.36, 0);

      // Tiny Google lanyard badge on ~35% of Dubliners!
      if (i % 3 === 0) {
        const lan = new THREE.Mesh(lanGeo, lanMats[i % 4]);
        lan.position.set(0, 1.12, 0);
        g.add(lan);
      }

      g.add(torso, head, lArm, rArm, lLeg, rLeg);
      const spawnX = pos.x + pos.tz * offSide;
      const spawnZ = pos.z - pos.tx * offSide;
      const spawnY = this.physics ? this.physics.getSurfaceY(spawnX, spawnZ, false) : (this.groundY + 0.08);
      g.position.set(spawnX, spawnY, spawnZ);
      this.scene.add(g);

      // Lazy speech bubble sprite
      const bMat = new THREE.SpriteMaterial({
        map: this.bubbleTextures[i % this.bubbleTextures.length],
        transparent: true,
        depthTest: false,
      });
      const bubble = new THREE.Sprite(bMat);
      bubble.scale.set(4.6, 1.0, 1);
      bubble.position.set(0, 2.75, 0);
      bubble.visible = false;
      g.add(bubble);

      this.npcs.push({
        group: g,
        lArm, rArm, lLeg, rLeg, bubble,
        pathPts: pts,
        pathLen: len,
        t,
        dir: Math.random() > 0.5 ? 1 : -1,
        sideOff: offSide,
        baseSpeed: 1.35 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        panicTimer: 0,
        bubbleTimer: 0,
        fleeX: 0,
        fleeZ: 0,
      });
    }
  }

  _initBuses() {
    const bPaths = this.walkData.bus_paths || [];
    const routes = [
      'G1  RED COW', 'G2  LIFFEY QUAYS', '39A  BAGGOT ST', '46A  MERRION SQ',
      '15  RATHMINES', '14  DUNDRUM', '16  CAMDEN ST', '11  STEPHEN\'S GREEN',
      'C3  CUSTOM HOUSE', '27  COLLEGE GREEN', '145  DAWSON ST', '1  RINGSEND',
      '47  POOLBEG', '15A  GRAND CANAL', '151  DOCKLANDS', '7  MOUNT STREET',
      '4  O\'CONNELL ST', '38  MERRION ROW', '15B  PORTOBELLO', 'C2  PEARSE ST',
      '65  BLESSINGTON', 'E1  BAGGOT BRIDGE', '37  DAME ST', '13  QUAYS',
    ];
    if (bPaths.length === 0) return;
    // Spawn 24 Double-Decker Dublin Buses (16 iconic TFI Emerald-Green + 8 classic yellow/navy!)
    const totalBuses = Math.min(24, Math.max(bPaths.length, 22));
    for (let i = 0; i < totalBuses; i++) {
      const pts = bPaths[i % bPaths.length];
      if (!pts || pts.length < 2) continue;
      const isGreenTFI = (i % 3 !== 2);
      const mesh = createDublinBus(routes[i % routes.length], isGreenTFI);
      this.scene.add(mesh);
      const t0 = ((i * 0.37) + (Math.floor(i / bPaths.length) * 0.48)) % 0.92 + 0.04;
      const dir = i % 2 === 0 ? 1 : -1;
      const laneOff = -1.75 * dir;
      const s = samplePolyline(pts, t0);
      const bx = s.x + s.tz * laneOff;
      const bz = s.z - s.tx * laneOff;
      const by = this.physics ? this.physics.getSurfaceY(bx, bz, false) + 0.04 : this.groundY + 0.04;
      mesh.position.set(bx, by, bz);
      this.buses.push({
        mesh, pts, len: polylineLength(pts), t: t0, dir, laneOff,
        speed: 8.8 + (i % 6) * 1.1,
      });
    }
  }

  _initTrafficCars() {
    const cPaths = this.walkData.car_paths || this.walkData.bus_paths || [];
    if (cPaths.length === 0) return;
    const totalCars = 76;
    for (let i = 0; i < totalCars; i++) {
      const pts = cPaths[i % cPaths.length];
      if (!pts || pts.length < 2) continue;
      const isTaxi = (i % 5 === 0);
      const mesh = createTrafficCar(i, isTaxi);
      this.scene.add(mesh);
      const t0 = ((i * 0.193) + Math.random() * 0.08) % 0.92 + 0.04;
      const dir = i % 2 === 0 ? 1 : -1;
      const laneOff = -1.85 * dir;
      const s = samplePolyline(pts, t0);
      const cx = s.x + s.tz * laneOff;
      const cz = s.z - s.tx * laneOff;
      const cy = this.physics ? this.physics.getSurfaceY(cx, cz, false) + 0.04 : this.groundY + 0.04;
      mesh.position.set(cx, cy, cz);
      this.cars.push({
        mesh, pts, len: polylineLength(pts), t: t0, dir, laneOff,
        speed: 10.5 + (i % 7) * 1.35,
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
  }

  scareRadius(originPos, radius = 62.0) {
    let scared = 0;
    for (const n of this.npcs) {
      const dx = n.group.position.x - originPos.x;
      const dz = n.group.position.z - originPos.z;
      const d = Math.hypot(dx, dz);
      if (d < radius) {
        n.panicTimer = 4.2 + Math.random() * 2.5;
        const inv = d > 0.1 ? 1 / d : 1;
        n.fleeX = dx * inv;
        n.fleeZ = dz * inv;
        if (n.bubbleTimer <= 0 && this.activeBubbles < 5) {
          n.bubble.visible = true;
          n.bubbleTimer = 3.2;
          this.activeBubbles += 1;
        }
        scared += 1;
      }
    }
    return scared;
  }

  cheerNear(originPos, radius = 75.0) {
    for (const n of this.npcs) {
      const d = Math.hypot(n.group.position.x - originPos.x, n.group.position.z - originPos.z);
      if (d < radius) {
        n.cheerTimer = 3.5;
        if (n.bubbleTimer <= 0 && this.activeBubbles < 5) {
          n.bubble.material.map = this.santaBubbleTextures[Math.floor(Math.random() * this.santaBubbleTextures.length)];
          n.bubble.material.needsUpdate = true;
          n.bubble.visible = true;
          n.bubbleTimer = 3.2;
          this.activeBubbles += 1;
        }
      }
    }
  }

  update(dt, actorPos, roarActive, isSantaMode = false) {
    let reactedCount = 0;

    // 1. Pedestrians (420 water-safe Dubliners, bridge-elevated & distance-culled beyond 240m!)
    for (const n of this.npcs) {
      const dx = n.group.position.x - actorPos.x;
      const dz = n.group.position.z - actorPos.z;
      const d = Math.hypot(dx, dz);

      if (d > 240.0) {
        n.group.visible = false;
        n.t += (n.baseSpeed / n.pathLen) * n.dir * dt;
        if (n.t > 1) { n.t = 1; n.dir = -1; }
        else if (n.t < 0) { n.t = 0; n.dir = 1; }
        const sFar = samplePolyline(n.pathPts, n.t);
        let fx = sFar.x + sFar.tz * n.sideOff;
        let fz = sFar.z - sFar.tx * n.sideOff;
        if (this.physics && this.physics.isOnWaterNotBridge(fx, fz)) { fx = sFar.x; fz = sFar.z; }
        n.group.position.x = fx;
        n.group.position.z = fz;
        n.group.position.y = this.physics ? this.physics.getSurfaceY(fx, fz, false) : this.groundY;
        if (n.bubbleTimer > 0) {
          n.bubbleTimer -= dt;
          if (n.bubbleTimer <= 0) { n.bubble.visible = false; this.activeBubbles = Math.max(0, this.activeBubbles - 1); }
        }
        continue;
      }
      n.group.visible = true;

      if (isSantaMode) {
        if (d < 55) n.cheerTimer = Math.max(n.cheerTimer || 0, 2.0);
        if ((n.cheerTimer || 0) > 0) {
          n.cheerTimer -= dt;
          reactedCount += 1;
          if (n.bubbleTimer <= 0 && this.activeBubbles < 5 && Math.random() < dt * 0.9) {
            n.bubble.material.map = this.santaBubbleTextures[Math.floor(Math.random() * this.santaBubbleTextures.length)];
            n.bubble.material.needsUpdate = true;
            n.bubble.visible = true;
            n.bubbleTimer = 2.8;
            this.activeBubbles += 1;
          }
          n.group.rotation.y = Math.atan2(-dx, -dz);
          n.phase += dt * 10.0;
          n.lArm.rotation.x = -2.8 + Math.sin(n.phase) * 0.32;
          n.rArm.rotation.x = -2.8 - Math.sin(n.phase) * 0.32;
          n.lLeg.rotation.x = 0; n.rLeg.rotation.x = 0;
        } else {
          n.t += (n.baseSpeed / n.pathLen) * n.dir * dt;
          if (n.t > 1) { n.t = 1; n.dir = -1; }
          else if (n.t < 0) { n.t = 0; n.dir = 1; }
          const s = samplePolyline(n.pathPts, n.t);
          let tx = s.x + s.tz * n.sideOff;
          let tz = s.z - s.tx * n.sideOff;
          if (this.physics && this.physics.isOnWaterNotBridge(tx, tz)) { tx = s.x; tz = s.z; }
          const nx = n.group.position.x + (tx - n.group.position.x) * Math.min(1, dt * 2.2);
          const nz = n.group.position.z + (tz - n.group.position.z) * Math.min(1, dt * 2.2);
          if (!this.physics || !this.physics.isOnWaterNotBridge(nx, nz)) {
            n.group.position.x = nx;
            n.group.position.z = nz;
          }
          n.group.position.y = this.physics ? this.physics.getSurfaceY(n.group.position.x, n.group.position.z, false) : this.groundY;
          n.group.rotation.y = Math.atan2(-s.tx * n.dir, -s.tz * n.dir);
          n.phase += dt * 6.5;
          n.lLeg.rotation.x = Math.sin(n.phase) * 0.45;
          n.rLeg.rotation.x = -Math.sin(n.phase) * 0.45;
          n.lArm.rotation.x = -Math.sin(n.phase) * 0.35;
          n.rArm.rotation.x = Math.sin(n.phase) * 0.35;
        }
        if (n.bubbleTimer > 0) {
          n.bubbleTimer -= dt;
          if (n.bubbleTimer <= 0) { n.bubble.visible = false; this.activeBubbles = Math.max(0, this.activeBubbles - 1); }
        }
        continue;
      }

      const triggerDist = roarActive ? 62 : 28;
      if (d < triggerDist) {
        n.panicTimer = Math.max(n.panicTimer, 2.8);
        const inv = d > 0.1 ? 1 / d : 1;
        n.fleeX = dx * inv;
        n.fleeZ = dz * inv;
        if (n.bubbleTimer <= 0 && this.activeBubbles < 5 && Math.random() < dt * 2.0) {
          n.bubble.material.map = this.bubbleTextures[Math.floor(Math.random() * this.bubbleTextures.length)];
          n.bubble.material.needsUpdate = true;
          n.bubble.visible = true;
          n.bubbleTimer = 2.8 + Math.random();
          this.activeBubbles += 1;
        }
      }

      if (n.bubbleTimer > 0) {
        n.bubbleTimer -= dt;
        if (n.bubbleTimer <= 0) {
          n.bubble.visible = false;
          this.activeBubbles = Math.max(0, this.activeBubbles - 1);
        }
      }

      if (n.panicTimer > 0) {
        n.panicTimer -= dt;
        reactedCount += 1;
        const spd = 6.2;
        const b = this.walkData.bounds;
        const candX = Math.max(b.x_min + 6, Math.min(b.x_max - 6, n.group.position.x + n.fleeX * spd * dt));
        const candZ = Math.max(b.z_min + 6, Math.min(b.z_max - 6, n.group.position.z + n.fleeZ * spd * dt));
        const blocked = this.physics && (
          this.physics.isOnWaterNotBridge(candX, candZ) ||
          this.physics.isPointInsideBuilding(candX, this.groundY + 1.0, candZ, 0.45)
        );
        if (!blocked) {
          n.group.position.x = candX;
          n.group.position.z = candZ;
        } else {
          const tx = -n.fleeZ, tz = n.fleeX;
          const altX = n.group.position.x + tx * spd * dt;
          const altZ = n.group.position.z + tz * spd * dt;
          if (!this.physics || !this.physics.isOnWaterNotBridge(altX, altZ)) {
            n.fleeX = tx; n.fleeZ = tz;
            n.group.position.x = altX; n.group.position.z = altZ;
          } else {
            n.fleeX = -n.fleeX; n.fleeZ = -n.fleeZ;
          }
        }
        n.group.position.y = this.physics ? this.physics.getSurfaceY(n.group.position.x, n.group.position.z, false) : this.groundY;
        n.group.rotation.y = Math.atan2(-n.fleeX, -n.fleeZ);
        n.phase += dt * 16.5;
        n.lLeg.rotation.x = Math.sin(n.phase) * 0.85;
        n.rLeg.rotation.x = -Math.sin(n.phase) * 0.85;
        n.lArm.rotation.x = -2.6 + Math.sin(n.phase * 1.3) * 0.35;
        n.rArm.rotation.x = -2.6 - Math.sin(n.phase * 1.3) * 0.35;
      } else {
        n.t += (n.baseSpeed / n.pathLen) * n.dir * dt;
        if (n.t > 1) { n.t = 1; n.dir = -1; }
        else if (n.t < 0) { n.t = 0; n.dir = 1; }
        const s = samplePolyline(n.pathPts, n.t);
        let tx = s.x + s.tz * n.sideOff;
        let tz = s.z - s.tx * n.sideOff;
        if (this.physics && this.physics.isOnWaterNotBridge(tx, tz)) { tx = s.x; tz = s.z; }
        const nx = n.group.position.x + (tx - n.group.position.x) * Math.min(1, dt * 2.2);
        const nz = n.group.position.z + (tz - n.group.position.z) * Math.min(1, dt * 2.2);
        if (!this.physics || !this.physics.isOnWaterNotBridge(nx, nz)) {
          n.group.position.x = nx;
          n.group.position.z = nz;
        }
        n.group.position.y = this.physics ? this.physics.getSurfaceY(n.group.position.x, n.group.position.z, false) : this.groundY;
        n.group.rotation.y = Math.atan2(-s.tx * n.dir, -s.tz * n.dir);
        n.phase += dt * 6.5;
        n.lLeg.rotation.x = Math.sin(n.phase) * 0.45;
        n.rLeg.rotation.x = -Math.sin(n.phase) * 0.45;
        n.lArm.rotation.x = -Math.sin(n.phase) * 0.35;
        n.rArm.rotation.x = Math.sin(n.phase) * 0.35;
      }
    }

    // 2. 24 Double-Decker Dublin Buses (16 TFI Green + 8 Classic, riding true bridge decks!)
    for (const b of this.buses) {
      const distActor = Math.hypot(b.mesh.position.x - actorPos.x, b.mesh.position.z - actorPos.z);
      if (isSantaMode || distActor > 20.0) {
        b.t += (b.speed / b.len) * b.dir * dt;
        if (b.t > 1) { b.t = 1; b.dir = -1; b.laneOff = -1.75 * b.dir; }
        else if (b.t < 0) { b.t = 0; b.dir = 1; b.laneOff = -1.75 * b.dir; }
      }
      const s = samplePolyline(b.pts, b.t);
      let bx = s.x + s.tz * b.laneOff;
      let bz = s.z - s.tx * b.laneOff;
      if (this.physics && this.physics.isOnWaterNotBridge(bx, bz)) { bx = s.x; bz = s.z; }
      const by = this.physics ? this.physics.getSurfaceY(bx, bz, false) + 0.04 : this.groundY + 0.04;
      b.mesh.position.set(bx, by, bz);
      b.mesh.rotation.y = Math.atan2(-s.tx * b.dir, -s.tz * b.dir);
      b.mesh.visible = distActor < 540.0;
    }

    // 2b. ~76 Live Moving City Cars & Dublin Taxis (left-hand lanes, riding true bridge decks, culled >360m!)
    for (const c of this.cars) {
      const distActor = Math.hypot(c.mesh.position.x - actorPos.x, c.mesh.position.z - actorPos.z);
      if (isSantaMode || distActor > 16.0) {
        c.t += (c.speed / c.len) * c.dir * dt;
        if (c.t > 1) { c.t = 1; c.dir = -1; c.laneOff = -1.85 * c.dir; }
        else if (c.t < 0) { c.t = 0; c.dir = 1; c.laneOff = -1.85 * c.dir; }
      }
      const s = samplePolyline(c.pts, c.t);
      let cx = s.x + s.tz * c.laneOff;
      let cz = s.z - s.tx * c.laneOff;
      if (this.physics && this.physics.isOnWaterNotBridge(cx, cz)) { cx = s.x; cz = s.z; }
      const cy = this.physics ? this.physics.getSurfaceY(cx, cz, false) + 0.04 : this.groundY + 0.04;
      c.mesh.position.set(cx, cy, cz);
      c.mesh.rotation.y = Math.atan2(-s.tx * c.dir, -s.tz * c.dir);
      c.mesh.visible = distActor < 360.0;
    }

    // 3. Elevated DART Train crossing Barrow Street viaduct
    if (this.dart) {
      if (this.dartPause > 0) {
        this.dartPause -= dt;
      } else {
        this.dartT += (18.5 / this.dartLen) * this.dartDir * dt;
        if (this.dartT >= 0.96) {
          this.dartT = 0.96;
          this.dartDir = -1;
          this.dartPause = 2.4;
        } else if (this.dartT <= 0.04) {
          this.dartT = 0.04;
          this.dartDir = 1;
          this.dartPause = 2.4;
        }
      }
      const s = samplePolyline(this.dartPts, this.dartT);
      this.dart.position.set(s.x, this.dartY, s.z);
      this.dart.rotation.y = Math.atan2(-s.tx, -s.tz);
    }

    // 3a2. Second Elevated DART Train crossing the 1891 Victorian Loopline Bridge & Tara St Station!
    if (this.dart2) {
      if (this.dart2Pause > 0) {
        this.dart2Pause -= dt;
      } else {
        this.dart2T += (19.5 / this.dart2Len) * this.dart2Dir * dt;
        if (this.dart2T >= 0.96) { this.dart2T = 0.96; this.dart2Dir = -1; this.dart2Pause = 2.2; }
        else if (this.dart2T <= 0.04) { this.dart2T = 0.04; this.dart2Dir = 1; this.dart2Pause = 2.2; }
      }
      const s2 = samplePolyline(this.dart2Pts, this.dart2T);
      this.dart2.position.set(s2.x, this.dart2Y, s2.z);
      this.dart2.rotation.y = Math.atan2(-s2.tx, -s2.tz);
    }

    // 3b. Silver-and-Purple Luas Red Line Tram gliding from Spencer Dock to Abbey St & Jervis
    if (this.luas) {
      if (this.luasPause > 0) {
        this.luasPause -= dt;
      } else {
        this.luasT += (14.5 / this.luasLen) * this.luasDir * dt;
        if (this.luasT >= 0.97) { this.luasT = 0.97; this.luasDir = -1; this.luasPause = 2.0; }
        else if (this.luasT <= 0.03) { this.luasT = 0.03; this.luasDir = 1; this.luasPause = 2.0; }
      }
      const ls = samplePolyline(this.luasPts, this.luasT);
      this.luas.position.set(ls.x, this.groundY + 0.10, ls.z);
      this.luas.rotation.y = Math.atan2(-ls.tx * this.luasDir, -ls.tz * this.luasDir);
    }

    // 3b2. Second Animated Luas Tram (Green Line Cross-City: College Green -> Rosie Hackett Bridge -> O'Connell St!)
    if (this.luas2) {
      if (this.luas2Pause > 0) {
        this.luas2Pause -= dt;
      } else {
        this.luas2T += (13.5 / this.luas2Len) * this.luas2Dir * dt;
        if (this.luas2T >= 0.97) { this.luas2T = 0.97; this.luas2Dir = -1; this.luas2Pause = 2.2; }
        else if (this.luas2T <= 0.03) { this.luas2T = 0.03; this.luas2Dir = 1; this.luas2Pause = 2.2; }
      }
      const ls2 = samplePolyline(this.luas2Pts, this.luas2T);
      this.luas2.position.set(ls2.x, this.groundY + 0.10, ls2.z);
      this.luas2.rotation.y = Math.atan2(-ls2.tx * this.luas2Dir, -ls2.tz * this.luas2Dir);
    }

    // 3c. Illuminated River Liffey Tour Boat cruising smoothly under Samuel Beckett Bridge
    if (this.liffeyBoat) {
      this.boatT += (7.5 / this.boatLen) * this.boatDir * dt;
      if (this.boatT >= 0.97) { this.boatT = 0.97; this.boatDir = -1; }
      else if (this.boatT <= 0.03) { this.boatT = 0.03; this.boatDir = 1; }
      const bs = samplePolyline(this.boatPts, this.boatT);
      this.liffeyBoat.position.set(bs.x, this.waterY + 0.06, bs.z);
      this.liffeyBoat.rotation.y = Math.atan2(-bs.tx * this.boatDir, -bs.tz * this.boatDir);
    }

    // 4. Gliding Dublin Seagulls soaring over Grand Canal Dock, River Liffey & St Stephen's Green
    for (const sg of this.seagulls) {
      sg.angle += sg.speed * dt;
      const nx = sg.cx + Math.cos(sg.angle) * sg.rx;
      const nz = sg.cz + Math.sin(sg.angle) * sg.rz;
      const dSg = Math.hypot(nx - actorPos.x, nz - actorPos.z);
      sg.group.visible = dSg < 520.0;
      if (!sg.group.visible) continue;
      sg.flapPhase += dt * 4.8;
      const ny = sg.baseY + Math.sin(sg.angle * 2.0) * 2.8;
      const vx = -Math.sin(sg.angle) * sg.rx * sg.speed;
      const vz = Math.cos(sg.angle) * sg.rz * sg.speed;
      sg.group.position.set(nx, ny, nz);
      sg.group.rotation.y = Math.atan2(vx, vz);
      const flap = Math.sin(sg.flapPhase) * 0.48;
      sg.lPivot.rotation.z = flap;
      sg.rPivot.rotation.z = -flap;
    }

    return reactedCount;
  }
}
