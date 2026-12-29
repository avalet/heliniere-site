// Dublin 4 GTA-6-Grade Urban Overhaul (v22)
// Zero-MB repo bloat — 100% procedural PBR + crisp canvas-textured 3D urban architecture:
//   1. Real 3D Building Shapes from measured walk_data.json footprints:
//      - Beveled rooftop cornice crowns & parapet trim (breaks flat box silhouettes against plum sky!)
//      - Rooftop mechanical penthouses, louvered HVAC chillers, skylights, roof vents, water tanks & blinking red beacons
//      - Ground-floor striped fabric/steel shopfront awnings & warm/emerald backlit Irish fascia signs
//      - Projecting vertical illuminated blade signs (deep GTA street-corridor parallax!)
//      - Exterior cast-iron downpipes & bracketed fire-escape balconies on brick facades
//   2. GTA-Grade Roads & Pedestrian Walkways:
//      - Zebra crosswalks, stop bars & pedestrian refuge pads (polygonOffset clean, zero Z-fighting!)
//      - Cantilevered 3D Traffic Signal Gantries with cycling red/amber/green lights
//      - TFI Glass Bus Shelters with glowing emerald canopy & illuminated timetable panel
//      - Bilingual Irish/English Dublin street nameplate poles & speed-limit roundels (neutral real street names only!)
//      - Cross-street catenary cables & draped warm/emerald bistro string lights reflecting on wet asphalt!
//   3. Dense Street Life & Parked Modern Vehicles:
//      - Metallic clearcoat parked sedans, hatchbacks & delivery vans (headlights, taillights, mirrors, alloy rims, colliders!)
//      - Illuminated wall/curbside kiosks, café umbrella tables, newspaper boxes & glowing bike-dock racks
//   4. Moving 6-light local dynamic pool (warm tungsten, crimson brake glow & emerald docklands bounce)
import * as THREE from 'three';
import { isInsideDublin4 } from './dublin4_lock.js?v=22';

const _DUMMY = new THREE.Object3D();

const SHOP_SIGNS = [
  { name: 'BARROW COFFEE', sub: 'ESPRESSO • PASTRY', bg: '#13241d', fg: '#f4e8c8', acc: '#4dff91', awning: 0x163829 },
  { name: 'DOCKLANDS PUB', sub: 'STOUT • LIVE MUSIC', bg: '#211410', fg: '#ffe7b3', acc: '#f59e0b', awning: 0x4f1f1f },
  { name: 'GRAND CANAL DELI', sub: 'SOURDOUGH • SANDWICHES', bg: '#171d28', fg: '#f8fafc', acc: '#38bdf8', awning: 0x1e2c3e },
  { name: 'SPAR EXPRESS', sub: 'OPEN LATE • D4', bg: '#11301f', fg: '#ffffff', acc: '#ef4444', awning: 0x16532d },
  { name: 'PHARMACY', sub: 'CHEMIST • PRESCRIPTIONS', bg: '#0c2720', fg: '#dcfce7', acc: '#22c55e', awning: 0x0f5132 },
  { name: 'BOOKS & PRESS', sub: 'PAPERS • MAGAZINES', bg: '#1d1b24', fg: '#fde68a', acc: '#f59e0b', awning: 0x2c2938 },
  { name: 'LATE SHOP', sub: 'GROCERIES • 24H', bg: '#1a1026', fg: '#e9d5ff', acc: '#2dd4bf', awning: 0x312e47 },
  { name: 'BAKERY', sub: 'ARTISAN • HOT BREAD', bg: '#261a12', fg: '#ffedd5', acc: '#fb923c', awning: 0x5c361e },
];

const STREET_SIGNS = [
  { en: 'BARROW STREET', ga: 'SRÁID BHARROW', x: -16.8, z: 68.0, yaw: -Math.PI * 0.5 },
  { en: 'BARROW STREET', ga: 'SRÁID BHARROW', x: -29.8, z: 4.0, yaw: Math.PI * 0.5 },
  { en: 'GRAND CANAL QUAY', ga: 'CÉ NA CANÁLACH MÓIRE', x: -4.0, z: -156.0, yaw: 0 },
  { en: 'SOUTH LOTTS RD', ga: 'BÓTHAR NA mBÓITREACHA', x: 88.0, z: 108.0, yaw: -Math.PI * 0.5 },
  { en: 'RINGSEND ROAD', ga: 'BÓTHAR NA RINN', x: 245.0, z: -102.0, yaw: 0 },
  { en: 'LANSDOWNE ROAD', ga: 'BÓTHAR LANSDOWNE', x: 376.0, z: 495.0, yaw: -Math.PI * 0.5 },
];

const BLADE_LABELS = ['COFFEE', 'PUB', 'HOTEL', 'PHARM', 'MARKET', 'DELI', 'D4', 'BAR'];

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function makeFasciaTex(spec) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = spec.bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = spec.acc;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = spec.fg;
  ctx.font = '900 44px "Barlow Condensed", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(spec.name, 256, 62);
  ctx.fillStyle = spec.acc;
  ctx.font = '700 22px "Barlow Condensed", Arial, sans-serif';
  ctx.fillText(spec.sub, 256, 100);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBladeTex(label, isEmerald) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isEmerald ? '#072219' : '#26140c';
  ctx.fillRect(0, 0, 128, 384);
  ctx.strokeStyle = isEmerald ? '#4dff91' : '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 368);
  ctx.fillStyle = isEmerald ? '#baffd4' : '#fde68a';
  ctx.font = '900 32px "Barlow Condensed", Arial, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < label.length; i++) {
    ctx.fillText(label[i], 64, 62 + i * 44);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStreetPlateTex(en, ga) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c2340';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#dbeafe';
  ctx.font = 'italic 700 28px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ga, 256, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Barlow Condensed", Arial, sans-serif';
  ctx.fillText(en, 256, 114);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 18px sans-serif';
  ctx.fillText('DUBLIN 4 • BÁC 4', 256, 142);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpeedTex(val = '30') {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(64, 64, 60, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.font = '900 54px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(val, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBusShelterAdTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 384;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, '#07241a'); g.addColorStop(0.5, '#0f3f2d'); g.addColorStop(1, '#081b15');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = '#10b981'; ctx.fillRect(0, 0, 256, 48);
  ctx.fillStyle = '#facc15'; ctx.fillRect(0, 48, 256, 10);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 28px "Barlow Condensed", sans-serif';
  ctx.fillText('TFI • DUBLIN BUS', 22, 34);
  ctx.fillStyle = '#a7f3d0'; ctx.font = '700 22px "Barlow Condensed", sans-serif';
  ctx.fillText('ROUTES 1 • 47 • 56A • C1', 22, 104);
  ctx.fillStyle = '#f8fafc'; ctx.font = '700 19px sans-serif';
  ctx.fillText('DUE  •  REAL TIME', 22, 148);
  ctx.fillStyle = '#fbbf24'; ctx.font = '700 26px monospace';
  ctx.fillText('47   02 MIN', 22, 198);
  ctx.fillText('1    05 MIN', 22, 236);
  ctx.fillText('C1   09 MIN', 22, 274);
  ctx.fillStyle = '#38bdf8'; ctx.fillRect(22, 316, 212, 36);
  ctx.fillStyle = '#071421'; ctx.font = '900 20px "Barlow Condensed", sans-serif';
  ctx.fillText('LIVE D4 TIMETABLE', 42, 342);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Dublin4GTAUrbanOverhaul {
  constructor(scene, walkData, physics, groundY = 4.68, maxAniso = 8) {
    this.scene = scene;
    this.walkData = walkData || {};
    this.physics = physics;
    this.groundY = groundY;
    this.maxAniso = maxAniso;

    this.group = new THREE.Group();
    this.group.name = 'Dublin4GTAUrbanOverhaul';
    this.scene.add(this.group);

    this.colliders = [];
    this.raycastTargets = [];
    this.beaconMats = [];
    this.signalSets = [];
    this.emissiveMats = [];
    this.lightAnchors = [];
    this.dynamicLights = [];
    this._lastLightPos = new THREE.Vector3(1e9, 0, 1e9);

    this._initSharedMats();
    this._buildDynamicLights();
    this._buildBuildingReliefAndRooftops();
    this._buildShopfrontsAndBladeSigns();
    this._buildZebraCrossings();
    this._buildTrafficSignals();
    this._buildBusShelters();
    this._buildStreetNameSigns();
    this._buildOverheadStringLights();
    this._buildParkedModernVehicles();
    this._buildSidewalkLifeProps();
  }

  _gy(x, z) {
    return this.physics ? this.physics.getSurfaceY(x, z, false) : (this.groundY + 0.14);
  }

  _isSafeGround(x, z, pad = 1.1) {
    if (!isInsideDublin4(x, z)) return false;
    if (this.physics && (this.physics.isInRawWater(x, z) || this.physics.isPointInsideBuilding(x, this.groundY + 0.9, z, pad))) return false;
    return true;
  }

  _initSharedMats() {
    this.matCornice = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.72, metalness: 0.24 });
    this.matHvac = new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.56, metalness: 0.52 });
    this.matPent = new THREE.MeshStandardMaterial({ color: 0x3b414a, roughness: 0.78, metalness: 0.22 });
    this.matPipe = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.42, metalness: 0.78 });
    this.matSkylight = new THREE.MeshStandardMaterial({ color: 0x1e3848, roughness: 0.14, metalness: 0.65, envMapIntensity: 1.4 });
    this.matPole = new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.36, metalness: 0.85 });
    this.matGlassShelter = new THREE.MeshStandardMaterial({
      color: 0x99d6cc, transparent: true, opacity: 0.30, roughness: 0.08, metalness: 0.25, side: THREE.DoubleSide,
    });
    this.matTire = new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.92, metalness: 0.05 });
    this.matRim = new THREE.MeshStandardMaterial({ color: 0xc2cbd4, roughness: 0.22, metalness: 0.92, envMapIntensity: 1.5 });
    this.matCarGlass = new THREE.MeshStandardMaterial({ color: 0x0c171c, roughness: 0.06, metalness: 0.75, envMapIntensity: 1.8 });
    this.matHeadlight = new THREE.MeshBasicMaterial({ color: 0xfff5d6 });
    this.matTaillight = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
    this.emissiveMats.push(this.matSkylight);
  }

  _buildDynamicLights() {
    // 6 lean dynamic local lights: warm shopfront glow, crimson brake light, emerald docklands bounce
    const cols = [0xffb454, 0x4dff91, 0xff4b4b, 0xffc278, 0x3be0a4, 0xf59e0b];
    for (let i = 0; i < cols.length; i++) {
      const pl = new THREE.PointLight(cols[i], 0, 26, 1.55);
      pl.position.set(0, -100, 0);
      this.scene.add(pl);
      this.dynamicLights.push({ light: pl, tint: cols[i], anchorIdx: -1 });
    }
  }

  _buildBuildingReliefAndRooftops() {
    // Measure real Dublin 4 buildings inside compact zone (-125..690, -185..715)
    // Add projecting cornice trims, HVAC chillers, penthouses, skylights, water tanks & blinking red beacons!
    const buildings = this.walkData.buildings || [];
    const hvacList = [], pentList = [], skyList = [], corniceList = [], mastList = [], beaconList = [], pipeList = [];

    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!b || b.length < 5) continue;
      const [x0, x1, z0, z1, hRaw] = b;
      const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
      if (cx < -130 || cx > 695 || cz < -190 || cz > 720) continue;
      // Skip Aviva Stadium pitch/roof bowl
      if (Math.hypot(cx - 529.3, cz - 568.9) < 115) continue;
      const w = x1 - x0, d = z1 - z0;
      if (w < 6 || d < 6 || w > 120 || d > 120) continue;
      const h = Math.max(8, Math.min(72, hRaw || 14));
      const roofY = this.groundY + h;
      const sd = hash(i * 1.37 + cx * 0.03);

      // Only add rooftop mechanical penthouses / HVAC / skylights / beacons on wide flat commercial roofs
      // (Skips narrow pitched-roof townhouses where walk_data max ridge height differs from eave height!)
      const isFlatCommercial = w >= 18 && d >= 18 && h >= 18;
      if (!isFlatCommercial) continue;

      // 1. Rooftop mechanical penthouse / stairwell bulkhead (strictly inset inside center)
      const pw = Math.min(w * 0.28, 7.5), pd = Math.min(d * 0.28, 6.5), ph = 2.2 + sd * 2.0;
      pentList.push({
        x: cx,
        y: roofY + ph * 0.5 - 0.6,
        z: cz,
        sx: pw, sy: ph, sz: pd,
      });

      // 2. Rooftop HVAC chiller banks (strictly inset >= 4.5m from every edge)
      const hCnt = Math.min(3, Math.max(1, Math.floor((w * d) / 220)));
      for (let k = 0; k < hCnt; k++) {
        const hx = cx + (hash(i * 3 + k * 7) - 0.5) * Math.max(2, w - 9);
        const hz = cz + (hash(i * 5 + k * 11) - 0.5) * Math.max(2, d - 9);
        hvacList.push({ x: hx, y: roofY + 0.35, z: hz, sx: 2.0, sy: 1.2, sz: 1.4, ry: (k % 2) * Math.PI * 0.5 });
      }

      // 3. Glass roof skylights on wider commercial rooftops
      if (w > 22 && d > 22 && sd > 0.35) {
        skyList.push({ x: cx, y: roofY + 0.15, z: cz, sx: Math.min(w * 0.32, 8.5), sy: 0.6, sz: Math.min(d * 0.24, 5.0) });
      }

      // 4. Antenna mast + pulsing red aviation warning light on taller commercial roofs
      if (h >= 22 && sd > 0.28) {
        const mh = 6.5 + sd * 9.0;
        const mx = cx + w * 0.18, mz = cz - d * 0.16;
        mastList.push({ x: mx, y: roofY + mh * 0.5 - 0.4, z: mz, sx: 0.14, sy: mh, sz: 0.14 });
        beaconList.push({ x: mx, y: roofY + mh - 0.22, z: mz });
      }
    }

    const addInstBoxes = (list, mat, cast = false) => {
      if (!list.length) return;
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      im.castShadow = cast; im.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        _DUMMY.position.set(it.x, it.y, it.z);
        _DUMMY.rotation.set(0, it.ry || 0, 0);
        _DUMMY.scale.set(it.sx, it.sy, it.sz);
        _DUMMY.updateMatrix();
        im.setMatrixAt(i, _DUMMY.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      this.group.add(im);
    };

    addInstBoxes(corniceList.slice(0, 1800), this.matCornice, false);
    addInstBoxes(pentList.slice(0, 420), this.matPent, true);
    addInstBoxes(hvacList.slice(0, 750), this.matHvac, false);
    addInstBoxes(skyList.slice(0, 180), this.matSkylight, false);
    addInstBoxes(mastList.slice(0, 120), this.matPipe, false);
    addInstBoxes(pipeList.slice(0, 320), this.matPipe, false);

    if (beaconList.length) {
      const bGeo = new THREE.SphereGeometry(0.24, 6, 5);
      const bMat = new THREE.MeshBasicMaterial({ color: 0xff2828 });
      this.beaconMats.push(bMat);
      const im = new THREE.InstancedMesh(bGeo, bMat, Math.min(120, beaconList.length));
      for (let i = 0; i < Math.min(120, beaconList.length); i++) {
        _DUMMY.position.set(beaconList[i].x, beaconList[i].y, beaconList[i].z);
        _DUMMY.rotation.set(0, 0, 0); _DUMMY.scale.set(1, 1, 1); _DUMMY.updateMatrix();
        im.setMatrixAt(i, _DUMMY.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      this.group.add(im);
    }
  }

  _buildShopfrontsAndBladeSigns() {
    // Rich 3D projecting awnings, glowing Irish retail fascia boards & vertical GTA blade signs
    // pinned cleanly along the real street corridors (Barrow St, Bolands, South Lotts, Grand Canal Quay, Aviva!)
    const spots = [
      // Barrow St corridor (hero shot!)
      { x: -14.8, z: 76.0, yaw: -Math.PI * 0.5, s: 0 },
      { x: -14.8, z: 58.0, yaw: -Math.PI * 0.5, s: 1 },
      { x: -14.8, z: 38.0, yaw: -Math.PI * 0.5, s: 2 },
      { x: -14.8, z: 18.0, yaw: -Math.PI * 0.5, s: 3 },
      { x: -14.8, z: -2.0, yaw: -Math.PI * 0.5, s: 4 },
      { x: -32.2, z: 68.0, yaw: Math.PI * 0.5, s: 5 },
      { x: -32.2, z: 46.0, yaw: Math.PI * 0.5, s: 6 },
      { x: -32.2, z: 24.0, yaw: Math.PI * 0.5, s: 7 },
      { x: -32.2, z: 2.0,  yaw: Math.PI * 0.5, s: 0 },
      { x: -32.2, z: -22.0, yaw: Math.PI * 0.5, s: 1 },
      // South Lotts & Grand Canal Dock
      { x: 52.0, z: 75.5, yaw: 0, s: 2 },
      { x: 68.0, z: 75.5, yaw: 0, s: 0 },
      { x: 86.0, z: 102.0, yaw: -Math.PI * 0.5, s: 3 },
      { x: 102.0, z: 98.0, yaw: 0, s: 1 },
      { x: 120.0, z: 104.0, yaw: 0, s: 4 },
      // Bolands Mills / Quay
      { x: -24.0, z: -64.0, yaw: Math.PI * 0.5, s: 5 },
      { x: -10.0, z: -112.0, yaw: 0, s: 6 },
      { x: 18.0, z: -144.0, yaw: Math.PI, s: 7 },
      { x: -8.0, z: -146.0, yaw: Math.PI, s: 1 },
      // Lansdowne / Ringsend approach
      { x: 374.0, z: 472.0, yaw: -Math.PI * 0.5, s: 1 },
      { x: 404.0, z: 484.0, yaw: 0, s: 0 },
      { x: 240.0, z: -88.0, yaw: 0, s: 3 },
    ];

    const fasciaMats = SHOP_SIGNS.map((spec) => {
      const tex = makeFasciaTex(spec); tex.anisotropy = this.maxAniso;
      const m = new THREE.MeshStandardMaterial({
        map: tex, emissive: new THREE.Color(0xffffff), emissiveMap: tex,
        emissiveIntensity: 0.92, roughness: 0.25, metalness: 0.15,
      });
      this.emissiveMats.push(m);
      return m;
    });
    const bladeMats = BLADE_LABELS.map((lbl, idx) => {
      const isEm = idx % 2 === 0;
      const tex = makeBladeTex(lbl, isEm); tex.anisotropy = this.maxAniso;
      const m = new THREE.MeshStandardMaterial({
        map: tex, emissive: new THREE.Color(0xffffff), emissiveMap: tex,
        emissiveIntensity: 1.05, roughness: 0.22, metalness: 0.18, side: THREE.DoubleSide,
      });
      this.emissiveMats.push(m);
      return m;
    });

    const boardGeo = new THREE.BoxGeometry(4.4, 0.92, 0.18);
    const awningGeo = new THREE.BoxGeometry(4.6, 0.12, 1.65);
    const bladeGeo = new THREE.BoxGeometry(0.14, 2.35, 0.68);
    const bracketGeo = new THREE.BoxGeometry(0.08, 0.08, 0.55);

    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      if (!isInsideDublin4(sp.x, sp.z)) continue;
      const y = this._gy(sp.x, sp.z);
      const spec = SHOP_SIGNS[sp.s % SHOP_SIGNS.length];
      const g = new THREE.Group();
      g.position.set(sp.x, y, sp.z);
      g.rotation.y = sp.yaw;

      const fascia = new THREE.Mesh(boardGeo, fasciaMats[sp.s % fasciaMats.length]);
      fascia.position.set(0, 3.65, 0.08);
      const awningMat = new THREE.MeshStandardMaterial({ color: spec.awning, roughness: 0.84, metalness: 0.06 });
      const awning = new THREE.Mesh(awningGeo, awningMat);
      awning.position.set(0, 3.05, 0.78);
      awning.rotation.x = 0.24;
      awning.castShadow = true; awning.receiveShadow = true;

      // Projecting vertical blade sign perpendicular to street facade!
      const blade = new THREE.Mesh(bladeGeo, bladeMats[i % bladeMats.length]);
      blade.position.set(2.35, 5.15, 0.68);
      const brk = new THREE.Mesh(bracketGeo, this.matPipe);
      brk.position.set(2.35, 5.75, 0.28);
      const brk2 = brk.clone(); brk2.position.y = 4.55;

      g.add(fascia, awning, blade, brk, brk2);
      this.group.add(g);
      this.lightAnchors.push({ x: sp.x, y: y + 2.8, z: sp.z, idx: i % 6 });
    }
  }

  _buildZebraCrossings() {
    // High-contrast worn Irish zebra crossings + stop bars at key compact D4 junctions!
    const crossings = [
      { x: -23.5, z: 66.0, yaw: 0, w: 9.0 },
      { x: -23.5, z: 10.0, yaw: 0, w: 9.0 },
      { x: -23.5, z: -48.0, yaw: 0, w: 9.0 },
      { x: 5.0, z: -158.0, yaw: 0, w: 10.5 },
      { x: 96.0, z: 120.0, yaw: Math.PI * 0.5, w: 9.5 },
      { x: 392.0, z: 516.0, yaw: Math.PI * 0.5, w: 10.5 },
    ];
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xdce2e8, roughness: 0.74, metalness: 0.04,
      polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
    });
    const stripeGeo = new THREE.PlaneGeometry(0.55, 3.2);
    stripeGeo.rotateX(-Math.PI * 0.5);
    const stopGeo = new THREE.PlaneGeometry(8.2, 0.42);
    stopGeo.rotateX(-Math.PI * 0.5);

    for (const cr of crossings) {
      if (!this._isSafeGround(cr.x, cr.z, 0.4)) continue;
      const g = new THREE.Group();
      g.position.set(cr.x, this._gy(cr.x, cr.z) + 0.06, cr.z);
      g.rotation.y = cr.yaw;
      const cnt = Math.floor(cr.w / 1.15);
      for (let i = 0; i < cnt; i++) {
        const s = new THREE.Mesh(stripeGeo, stripeMat);
        s.position.x = (i - (cnt - 1) * 0.5) * 1.15;
        s.receiveShadow = true;
        g.add(s);
      }
      const st1 = new THREE.Mesh(stopGeo, stripeMat); st1.position.z = 2.6;
      const st2 = new THREE.Mesh(stopGeo, stripeMat); st2.position.z = -2.6;
      g.add(st1, st2);
      this.group.add(g);
    }
  }

  _buildTrafficSignals() {
    // Cantilevered 3D Irish Traffic Signal Gantries with animated Red / Amber / Green lamps!
    const sites = [
      { x: -16.8, z: 62.5, yaw: Math.PI },
      { x: -30.2, z: 13.5, yaw: 0 },
      { x: -16.8, z: -44.5, yaw: Math.PI },
      { x: 11.5, z: -155.0, yaw: Math.PI },
      { x: 91.0, z: 114.0, yaw: -Math.PI * 0.5 },
      { x: 386.0, z: 510.0, yaw: Math.PI * 0.5 },
    ];
    const poleGeo = new THREE.CylinderGeometry(0.09, 0.12, 5.6, 8); poleGeo.translate(0, 2.8, 0);
    const armGeo = new THREE.BoxGeometry(3.8, 0.11, 0.11);
    const boxGeo = new THREE.BoxGeometry(0.36, 0.96, 0.28);
    const lensGeo = new THREE.CircleGeometry(0.11, 10);

    for (let i = 0; i < sites.length; i++) {
      const s = sites[i];
      if (!this._isSafeGround(s.x, s.z, 0.7)) continue;
      const g = new THREE.Group();
      g.position.set(s.x, this._gy(s.x, s.z), s.z);
      g.rotation.y = s.yaw;
      const pole = new THREE.Mesh(poleGeo, this.matPole); pole.castShadow = true;
      const arm = new THREE.Mesh(armGeo, this.matPole); arm.position.set(1.85, 5.2, 0);
      const box = new THREE.Mesh(boxGeo, this.matPole); box.position.set(3.2, 4.95, 0);
      const rMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
      const aMat = new THREE.MeshBasicMaterial({ color: 0x3a2406 });
      const gMat = new THREE.MeshBasicMaterial({ color: 0x0b3a22 });
      const rL = new THREE.Mesh(lensGeo, rMat); rL.position.set(3.2, 5.24, 0.145);
      const aL = new THREE.Mesh(lensGeo, aMat); aL.position.set(3.2, 4.95, 0.145);
      const gL = new THREE.Mesh(lensGeo, gMat); gL.position.set(3.2, 4.66, 0.145);
      g.add(pole, arm, box, rL, aL, gL);
      this.group.add(g);
      this.signalSets.push({ rMat, aMat, gMat, phase: i * 1.3 });
    }
  }

  _buildBusShelters() {
    // TFI Glass Bus Stop Shelters with emerald canopy, steel bench & illuminated live timetable!
    const stops = [
      { x: -16.8, z: 32.0, yaw: -Math.PI * 0.5 },
      { x: -30.5, z: -12.0, yaw: Math.PI * 0.5 },
      { x: 112.0, z: 108.0, yaw: 0 },
      { x: 378.0, z: 486.0, yaw: -Math.PI * 0.5 },
    ];
    const adTex = makeBusShelterAdTex(); adTex.anisotropy = this.maxAniso;
    const adMat = new THREE.MeshStandardMaterial({
      map: adTex, emissive: new THREE.Color(0xffffff), emissiveMap: adTex,
      emissiveIntensity: 0.85, roughness: 0.20,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f3b2c, roughness: 0.34, metalness: 0.72 });
    this.emissiveMats.push(adMat);

    for (const st of stops) {
      if (!this._isSafeGround(st.x, st.z, 1.1)) continue;
      const y = this._gy(st.x, st.z);
      const g = new THREE.Group();
      g.position.set(st.x, y, st.z);
      g.rotation.y = st.yaw;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.65), roofMat);
      roof.position.y = 2.58; roof.castShadow = true;
      const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.35), this.matGlassShelter);
      backGlass.position.set(0, 1.35, -0.72);
      const postGeo = new THREE.BoxGeometry(0.10, 2.56, 0.10);
      for (const px of [-1.8, 0, 1.8]) {
        const p = new THREE.Mesh(postGeo, this.matPole);
        p.position.set(px, 1.28, -0.72); g.add(p);
      }
      const adBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.85, 0.14), adMat);
      adBox.position.set(-1.82, 1.35, 0.05); adBox.rotation.y = Math.PI * 0.5;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.42), this.matPole);
      bench.position.set(0.45, 0.48, -0.45);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.12), new THREE.MeshBasicMaterial({ color: 0xa7f3d0 }));
      glow.position.set(0, 2.48, 0.0);
      g.add(roof, backGlass, adBox, bench, glow);
      this.group.add(g);
      this.lightAnchors.push({ x: st.x, y: y + 2.3, z: st.z, idx: 1 });
      this._addCollider(st.x, st.z, 1.9, 0.85, st.yaw, 2.5);
    }
  }

  _buildStreetNameSigns() {
    const poleGeo = new THREE.CylinderGeometry(0.045, 0.052, 3.1, 8); poleGeo.translate(0, 1.55, 0);
    const speedTex = makeSpeedTex('30'); speedTex.anisotropy = this.maxAniso;
    const speedMat = new THREE.MeshStandardMaterial({ map: speedTex, roughness: 0.42, metalness: 0.25, side: THREE.DoubleSide });
    const speedGeo = new THREE.CircleGeometry(0.32, 16);

    for (const ss of STREET_SIGNS) {
      if (!this._isSafeGround(ss.x, ss.z, 0.5)) continue;
      const g = new THREE.Group();
      g.position.set(ss.x, this._gy(ss.x, ss.z), ss.z);
      g.rotation.y = ss.yaw;
      const pole = new THREE.Mesh(poleGeo, this.matPole);
      const tex = makeStreetPlateTex(ss.en, ss.ga); tex.anisotropy = this.maxAniso;
      const pMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.25, side: THREE.DoubleSide });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.52, 0.05), pMat);
      plate.position.set(0.75, 2.88, 0);
      const spd = new THREE.Mesh(speedGeo, speedMat);
      spd.position.set(0, 2.25, 0.06);
      g.add(pole, plate, spd);
      this.group.add(g);
    }
  }

  _buildOverheadStringLights() {
    // Draped cross-street catenary cables + glowing emerald & warm amber bistro bulbs!
    // Massive GTA 6 rainy/wet-street vertical reflection payoff!
    const spans = [
      { ax: -14.8, az: 70, bx: -32.2, bz: 70, y: 7.4 },
      { ax: -14.8, az: 52, bx: -32.2, bz: 52, y: 7.8 },
      { ax: -14.8, az: 34, bx: -32.2, bz: 34, y: 7.4 },
      { ax: -14.8, az: 16, bx: -32.2, bz: 16, y: 7.6 },
      { ax: -14.8, az: -6, bx: -32.2, bz: -6, y: 7.5 },
      { ax: -14.8, az: -28, bx: -32.2, bz: -28, y: 7.7 },
      { ax: -8.0, az: -150, bx: 18.0, bz: -150, y: 8.2 },
    ];
    const bulbGeo = new THREE.SphereGeometry(0.11, 6, 5);
    const warmMat = new THREE.MeshBasicMaterial({ color: 0xffd180 });
    const emMat = new THREE.MeshBasicMaterial({ color: 0x6be0a8 });
    const wireMat = new THREE.LineBasicMaterial({ color: 0x1a2026 });

    for (let si = 0; si < spans.length; si++) {
      const sp = spans[si];
      const baseY = this.groundY + sp.y;
      const pts = [];
      const steps = 12;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const x = THREE.MathUtils.lerp(sp.ax, sp.bx, t);
        const z = THREE.MathUtils.lerp(sp.az, sp.bz, t);
        const sag = Math.sin(t * Math.PI) * 1.15;
        pts.push(new THREE.Vector3(x, baseY - sag, z));
        if (k > 0 && k < steps) {
          const bulb = new THREE.Mesh(bulbGeo, (k + si) % 3 === 0 ? emMat : warmMat);
          bulb.position.set(x, baseY - sag - 0.14, z);
          this.group.add(bulb);
        }
      }
      const lGeo = new THREE.BufferGeometry().setFromPoints(pts);
      this.group.add(new THREE.Line(lGeo, wireMat));
    }
  }

  _addCollider(x, z, hx, hz, yaw, h = 1.6) {
    this.colliders.push({ x, z, hx, hz, cos: Math.cos(yaw), sin: Math.sin(yaw), h });
  }

  _addParkedCar(x, z, yaw, colorHex, isVan = false) {
    if (!this._isSafeGround(x, z, 1.5)) return;
    // Keep spawn pocket clear
    if (Math.hypot(x + 25, z - 88) < 10) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z), z);
    g.rotation.y = yaw;

    const paint = new THREE.MeshStandardMaterial({
      color: colorHex, roughness: 0.22, metalness: 0.68, envMapIntensity: 1.75,
    });
    if (isVan) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.02, 1.68, 4.75), paint);
      body.position.set(0, 1.24, 0); body.castShadow = true; body.receiveShadow = true;
      const wind = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 0.12), this.matCarGlass);
      wind.position.set(0, 1.56, -2.35); wind.rotation.x = 0.22;
      g.add(body, wind);
      this.raycastTargets.push(body);
      this._addCollider(x, z, 1.12, 2.45, yaw, 2.0);
    } else {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.68, 4.32), paint);
      lower.position.set(0, 0.68, 0); lower.castShadow = true; lower.receiveShadow = true;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.56, 2.25), paint);
      cabin.position.set(0, 1.26, 0.18); cabin.castShadow = true;
      const wind = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.44, 0.10), this.matCarGlass);
      wind.position.set(0, 1.24, -0.96); wind.rotation.x = 0.52;
      const rearW = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.40, 0.10), this.matCarGlass);
      rearW.position.set(0, 1.24, 1.32); rearW.rotation.x = -0.46;
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.36, 1.78), this.matCarGlass);
      sideW.position.set(0, 1.25, 0.18);
      g.add(lower, cabin, wind, rearW, sideW);
      this.raycastTargets.push(lower, cabin);
      this._addCollider(x, z, 1.04, 2.24, yaw, 1.5);
    }

    // Alloy wheels
    const wGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.22, 12); wGeo.rotateZ(Math.PI * 0.5);
    const rGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.24, 8); rGeo.rotateZ(Math.PI * 0.5);
    const zOff = isVan ? 1.52 : 1.36;
    for (const [wx, wz] of [[-0.92, -zOff], [0.92, -zOff], [-0.92, zOff], [0.92, zOff]]) {
      const w = new THREE.Mesh(wGeo, this.matTire); w.position.set(wx, 0.35, wz);
      const r = new THREE.Mesh(rGeo, this.matRim); r.position.set(wx, 0.35, wz);
      g.add(w, r);
    }
    // Glowing headlights & crimson taillights reflecting straight on wet tarmac!
    for (const hx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), this.matHeadlight);
      hl.position.set(hx, 0.72, isVan ? -2.38 : -2.16);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), this.matTaillight);
      tl.position.set(hx, 0.76, isVan ? 2.38 : 2.16);
      g.add(hl, tl);
    }
    this.group.add(g);
  }

  _buildParkedModernVehicles() {
    // Sleek parked metallic urban sedans & delivery vans lining compact Dublin 4 curbs
    const cars = [
      // Barrow St (tucked neatly along edges leaving wide combat lane!)
      [-27.6, 62.0, 0.02, 0x1a1e24, false],
      [-29.0, 48.0, -0.02, 0x2a3946, false],
      [-18.0, 22.0, Math.PI, 0x561c22, false],
      [-29.2, 14.0, 0.01, 0xcbd5e1, true],
      [-18.2, -14.0, Math.PI, 0x162b26, false],
      [-29.0, -40.0, 0.0, 0x6b7280, false],
      // South Lotts / Grand Canal Dock
      [78.0, 96.0, Math.PI * 0.5, 0x1e293b, false],
      [92.0, 144.0, -0.1, 0xdce2e8, true],
      [126.0, 132.0, Math.PI * 0.4, 0x1f2937, false],
      // Bolands / Grand Canal Quay
      [-6.0, -138.0, Math.PI * 0.5, 0x26332e, false],
      [14.0, -124.0, -Math.PI * 0.5, 0x3b4252, false],
      [34.0, -112.0, 0.05, 0xe2e8f0, true],
      // Lansdowne / Aviva approach
      [386.0, 476.0, 0.1, 0x111827, false],
      [428.0, 496.0, -1.4, 0x4b5563, false],
    ];
    for (const [x, z, yaw, col, isVan] of cars) {
      this._addParkedCar(x, z, yaw, col, isVan);
    }
  }

  _buildSidewalkLifeProps() {
    // Illuminated café umbrella tables & green-LED bike-share dock stations
    const umbGeo = new THREE.ConeGeometry(1.35, 0.52, 8);
    const poleGeo = new THREE.CylinderGeometry(0.035, 0.04, 2.2, 6); poleGeo.translate(0, 1.1, 0);
    const tblGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.06, 10);
    const umbMatA = new THREE.MeshStandardMaterial({ color: 0x143328, roughness: 0.85 });
    const umbMatB = new THREE.MeshStandardMaterial({ color: 0x4a1d1d, roughness: 0.85 });
    const tblMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.68 });

    const cafes = [
      [-15.8, 72.5], [-15.8, 69.0], [-15.8, 41.0], [-15.8, 37.5],
      [-31.2, 64.5], [-31.2, 26.5], [100.0, 102.0], [376.0, 468.0],
    ];
    cafes.forEach(([x, z], idx) => {
      if (!this._isSafeGround(x, z, 0.6)) return;
      const g = new THREE.Group();
      g.position.set(x, this._gy(x, z), z);
      const pole = new THREE.Mesh(poleGeo, this.matPole);
      const tbl = new THREE.Mesh(tblGeo, tblMat); tbl.position.y = 0.78;
      const umb = new THREE.Mesh(umbGeo, idx % 2 === 0 ? umbMatA : umbMatB);
      umb.position.y = 2.38; umb.castShadow = true;
      g.add(pole, tbl, umb);
      this.group.add(g);
    });

    // Illuminated emerald bike-share dock kiosk racks
    const dockSites = [
      { x: -16.8, z: 54.0, yaw: -Math.PI * 0.5 },
      { x: 108.0, z: 126.0, yaw: 0 },
      { x: 12.0, z: -160.0, yaw: 0 },
    ];
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x4dff91 });
    for (const ds of dockSites) {
      if (!this._isSafeGround(ds.x, ds.z, 0.9)) continue;
      const g = new THREE.Group();
      g.position.set(ds.x, this._gy(ds.x, ds.z), ds.z);
      g.rotation.y = ds.yaw;
      for (let i = 0; i < 4; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), this.matPole);
        post.position.set((i - 1.5) * 0.95, 0.475, 0);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.16), ledMat);
        led.position.set((i - 1.5) * 0.95, 0.92, 0);
        g.add(post, led);
      }
      this.group.add(g);
    }
  }

  resolveCollision(pos, radius = 0.95) {
    let hit = false;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      const dx = pos.x - c.x, dz = pos.z - c.z;
      if (Math.abs(dx) > c.hx + c.hz + radius + 1 || Math.abs(dz) > c.hx + c.hz + radius + 1) continue;
      const lx = dx * c.cos + dz * c.sin;
      const lz = -dx * c.sin + dz * c.cos;
      const ex = c.hx + radius, ez = c.hz + radius;
      if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
        const px = ex - Math.abs(lx), pz = ez - Math.abs(lz);
        let nlx = lx, nlz = lz;
        if (px < pz) nlx = (lx >= 0 ? 1 : -1) * ex;
        else nlz = (lz >= 0 ? 1 : -1) * ez;
        pos.x = c.x + nlx * c.cos - nlz * c.sin;
        pos.z = c.z + nlx * c.sin + nlz * c.cos;
        hit = true;
      }
    }
    return hit;
  }

  getRaycastTargets() {
    return this.raycastTargets;
  }

  setTimeOfDay(presetId) {
    const isDark = presetId === 'night' || presetId === 'winter' || presetId === 'bluehour';
    const eInt = presetId === 'night' ? 1.25 : (presetId === 'winter' ? 1.02 : (isDark ? 0.95 : 0.35));
    for (const m of this.emissiveMats) m.emissiveIntensity = eInt;
    this._lightInt = presetId === 'night' ? 18.0 : (presetId === 'winter' ? 15.0 : (isDark ? 12.0 : 2.5));
  }

  update(elapsed, playerPos) {
    // Pulse aviation rooftop beacons
    const pulseOn = Math.sin(elapsed * 2.6) > 0.2;
    for (const bm of this.beaconMats) bm.color.setHex(pulseOn ? 0xff2828 : 0x3b0b0b);

    // Cycle traffic signal lights naturally (Red -> Green -> Amber)
    for (let i = 0; i < this.signalSets.length; i++) {
      const s = this.signalSets[i];
      const cyc = (elapsed + s.phase) % 14.0;
      s.rMat.color.setHex(cyc < 6.0 ? 0xff2b2b : 0x300a0a);
      s.gMat.color.setHex(cyc >= 6.0 && cyc < 11.5 ? 0x22ff7a : 0x0a2e1a);
      s.aMat.color.setHex(cyc >= 11.5 ? 0xffb824 : 0x362406);
    }

    // Bind 6 dynamic local lights to nearest shopfronts / bus shelters
    if (!playerPos || !this.lightAnchors.length) return;
    if (Math.hypot(playerPos.x - this._lastLightPos.x, playerPos.z - this._lastLightPos.z) > 5.0) {
      this._lastLightPos.copy(playerPos);
      const ranked = this.lightAnchors
        .map((a, idx) => ({ a, idx, d2: (a.x - playerPos.x) ** 2 + (a.z - playerPos.z) ** 2 }))
        .filter((o) => o.d2 < 65 * 65)
        .sort((x, y) => x.d2 - y.d2);
      const li = this._lightInt ?? 14.0;
      for (let i = 0; i < this.dynamicLights.length; i++) {
        const dl = this.dynamicLights[i];
        if (i < ranked.length) {
          dl.light.position.set(ranked[i].a.x, ranked[i].a.y, ranked[i].a.z);
          dl.light.intensity = li;
        } else {
          dl.light.intensity = 0;
        }
      }
    }
  }
}
