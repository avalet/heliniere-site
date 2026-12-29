// Dublin 4 Street Realism System — Inspired by Creative Bloq's "17 Top Tips for Modelling a Complex 3D City Scene"
// Implements:
//   Tip 05: Human-scale architectural street proportions
//   Tip 07: Arrayed modular 3D beveled granite kerbstones, storm gullies & tactile crossing pads
//   Tip 09: Dense street-level clutter (ESB cabinets, bike hoops, grit bins, cones, gutter leaves)
//   Tip 10: Emissive digital street totems (map + emissiveMap) + warm shopfront lightboxes + dynamic warm/cool PointLight pool
//   Tip 12: Distance-gated cell culling strictly inside Dublin 4 envelope
//   Tip 17: Soft radial manhole/vent steam wisps rising from key grates
import * as THREE from 'three';
import { isInD4Envelope } from './dublin4_lock.js?v=22';

const CELL = 140.0;
const _DUMMY = new THREE.Object3D();
const _COL = new THREE.Color();

function polyLen(pts) {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) s += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  return s;
}

function sampleDist(pts, dist) {
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1];
    const sl = Math.hypot(dx, dz);
    if (acc + sl >= dist || i === pts.length - 2) {
      const f = sl > 1e-4 ? Math.max(0, Math.min(1, (dist - acc) / sl)) : 0;
      const inv = sl > 1e-4 ? 1 / sl : 1;
      return { x: pts[i][0] + dx * f, z: pts[i][1] + dz * f, tx: dx * inv, tz: dz * inv };
    }
    acc += sl;
  }
  return null;
}

function hash(x, z, i) {
  const s = Math.sin(x * 0.137 + z * 0.293 + i * 1.173) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------------------------------------------------------------------
// Procedural High-Res PBR & Emissive Canvas Textures
// ---------------------------------------------------------------------------
function makeGraniteKerbTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b8d8f';
  ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 2400; i++) {
    const v = 96 + Math.floor(Math.random() * 88);
    ctx.fillStyle = `rgba(${v},${v + 1},${v + 2},0.45)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 128, 2, 2);
  }
  // Damp gutter soot along bottom edge
  const g = ctx.createLinearGradient(0, 68, 0, 128);
  g.addColorStop(0, 'rgba(30,36,28,0)');
  g.addColorStop(1, 'rgba(24,30,22,0.72)');
  ctx.fillStyle = g; ctx.fillRect(0, 68, 256, 60);
  // Subtle joint ends
  ctx.fillStyle = 'rgba(28,30,32,0.55)';
  ctx.fillRect(0, 0, 4, 128);
  ctx.fillRect(252, 0, 4, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTotemAdTex(variant) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');

  if (variant === 0) {
    // Cool Cyan Docklands Tech / Transit Totem
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#051a2e'); g.addColorStop(0.55, '#0b3a5c'); g.addColorStop(1, '#062033');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, 232, 488);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(28, 36, 200, 10);
    ctx.fillStyle = '#e0f2fe'; ctx.font = 'bold 34px "Barlow Condensed", sans-serif';
    ctx.fillText('DUBLIN 4', 28, 92);
    ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 20px "Barlow Condensed", sans-serif';
    ctx.fillText('DART  •  BUS  •  BIKES', 28, 124);
    // Stylized Liffey wave graphic
    ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(28, 250); ctx.bezierCurveTo(95, 195, 160, 305, 228, 240); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(28, 276); ctx.bezierCurveTo(95, 221, 160, 331, 228, 266); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(28, 378, 160, 44);
    ctx.fillStyle = '#061421'; ctx.font = 'bold 24px "Barlow Condensed", sans-serif';
    ctx.fillText('LIVE TRANSIT', 44, 408);
    ctx.fillStyle = '#bae6fd'; ctx.font = '16px sans-serif';
    ctx.fillText('GRAND CANAL DOCK', 28, 456);
  } else {
    // Warm Amber Dublin Coffee / Theatre / Bistro Totem
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#2a1206'); g.addColorStop(0.55, '#6b2c0c'); g.addColorStop(1, '#1d0b04');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, 232, 488);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 42px "Barlow Condensed", sans-serif';
    ctx.fillText('BARROW', 28, 86);
    ctx.fillText('ROASTERY', 28, 128);
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(128, 252, 68, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7c2d12'; ctx.beginPath(); ctx.arc(128, 252, 54, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 26px "Barlow Condensed", sans-serif';
    ctx.fillText('OPEN LATE', 76, 260);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(28, 378, 200, 44);
    ctx.fillStyle = '#1c0c04'; ctx.font = 'bold 24px "Barlow Condensed", sans-serif';
    ctx.fillText('ESPRESSO • BISTRO', 38, 408);
    ctx.fillStyle = '#fed7aa'; ctx.font = '16px sans-serif';
    ctx.fillText('SHELBOURNE • D4', 28, 456);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTactileTex() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b48a5b';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 12; y < 128; y += 22) {
    for (let x = 12; x < 128; x += 22) {
      ctx.fillStyle = '#8b663f';
      ctx.beginPath(); ctx.arc(x + 1, y + 1, 6.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d3a974';
      ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSteamTex() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(232, 240, 248, 0.48)');
  g.addColorStop(0.45, 'rgba(210, 224, 238, 0.20)');
  g.addColorStop(1.0, 'rgba(195, 212, 228, 0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function makeKerbGeo() {
  // Continuous beveled 3.56m x 0.13m x 0.24m granite kerbstone block (matches kerbStep 3.6m with 4cm mortar joint!)
  const s = new THREE.Shape();
  s.moveTo(-0.12, 0);
  s.lineTo(0.12, 0);
  s.lineTo(0.12, 0.10);
  s.lineTo(0.085, 0.13);
  s.lineTo(-0.085, 0.13);
  s.lineTo(-0.12, 0.10);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 3.56, bevelEnabled: false });
  geo.translate(0, 0, -1.78);
  geo.computeVertexNormals();
  return geo;
}

function makeTrafficConeGeo() {
  // Simple multi-part cone + square base
  const g1 = new THREE.BoxGeometry(0.36, 0.04, 0.36); g1.translate(0, 0.02, 0);
  const g2 = new THREE.CylinderGeometry(0.035, 0.13, 0.56, 8); g2.translate(0, 0.32, 0);
  const p1 = g1.toNonIndexed(), p2 = g2.toNonIndexed();
  const pos = [...p1.attributes.position.array, ...p2.attributes.position.array];
  const nrm = [...p1.attributes.normal.array, ...p2.attributes.normal.array];
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g1.dispose(); g2.dispose(); p1.dispose(); p2.dispose();
  return out;
}

export class Dublin4StreetRealism {
  constructor(scene, walkData, roadNet, physics, maxAniso = 8) {
    this.scene = scene;
    this.walkData = walkData;
    this.roadNet = roadNet || {};
    this.physics = physics;
    this.maxAniso = maxAniso;
    this.groundY = walkData.ground_y || 4.68;

    this.group = new THREE.Group();
    this.group.name = 'Dublin4StreetRealism';
    this.scene.add(this.group);

    this.raycastTargets = [];
    this._layers = [];
    this._lastPos = new THREE.Vector3(1e9, 0, 1e9);
    this._lastCullTs = 0;

    // Warm vs Cold Dynamic Light Anchor List (Tip 10)
    this.lightAnchors = []; // { x, y, z, isWarm }
    this.dynamicLights = [];
    this._buildDynamicLightPool();

    // Emissive material refs for time-of-day scaling
    this.totemEmissiveMats = [];
    this.shopStripMat = null;

    // Soft rising steam wisps (Tip 17)
    this.steamSprites = [];
    this._steamData = [];

    this._populateCorridors();
    this._buildSteamVents();
  }

  _buildDynamicLightPool() {
    // 10 dynamic alternating Emerald-Jade / Soft Sodium-Amber street lights matching NVG-04 reference cinema grade!
    const colors = [0x6be0a8, 0xd8a060, 0x52cf9c, 0xc89050, 0x74eab4, 0xd4a468, 0x4cc490, 0xbf8848, 0x62d8a2, 0xe0aa68];
    for (let i = 0; i < colors.length; i++) {
      const pl = new THREE.PointLight(colors[i], 0, 34, 1.45);
      pl.position.set(0, -100, 0);
      this.scene.add(pl);
      this.dynamicLights.push({ light: pl, isWarm: i % 2 === 1 });
    }
  }

  _registerLayer(items, meshes, maxRadius, palette = null) {
    if (!items.length) return;
    const grid = new Map();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const k = `${Math.floor(it.x / CELL)},${Math.floor(it.z / CELL)}`;
      let arr = grid.get(k);
      if (!arr) { arr = []; grid.set(k, arr); }
      arr.push(it);
    }
    for (const m of meshes) {
      m.count = 0;
      m.visible = false;
      m.frustumCulled = false;
      this.group.add(m);
    }
    this._layers.push({ items, grid, meshes, cap: items.length, maxRadius, palette });
  }

  _isDryAndClear(x, z, bldgPad = 1.1) {
    if (!isInD4Envelope(x, z, 110)) return false;
    if (!this.physics) return true;
    if (this.physics.isInRawWater(x, z)) return false;
    if (this.physics.isPointInsideBuilding(x, this.groundY + 0.8, z, bldgPad)) return false;
    return true;
  }

  _populateCorridors() {
    const busPaths = [...(this.walkData.bus_paths || []), ...(this.roadNet.bus_paths || [])];
    const rnCars = (this.roadNet.car_paths || []).map((c) => (Array.isArray(c) ? c : c.pts)).filter(Boolean);
    const allRoads = [...busPaths, ...rnCars];

    const kerbs = [];
    const gullies = [];
    const tactile = [];
    const totemsCyan = [];
    const totemsWarm = [];
    const shopStrips = [];
    const esbCabs = [];
    const bikeHoops = [];
    const gritBins = [];
    const cones = [];
    const leaves = [];

    const used = new Set();
    const claim = (x, z, cell = 4.0) => {
      const k = `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
      if (used.has(k)) return false;
      used.add(k);
      return true;
    };

    for (let ri = 0; ri < allRoads.length; ri++) {
      const pts = allRoads[ri];
      if (!pts || pts.length < 2) continue;
      // Quick envelope reject
      if (!pts.some((p) => isInD4Envelope(p[0], p[1], 140))) continue;

      const len = polyLen(pts);
      if (len < 16) continue;
      const isMain = ri < busPaths.length;

      // 1. Arrayed 3D Beveled Granite Kerbstones along road edges (Tip 07)
      const kerbStep = 3.6; // 1.8m block with slight visual spacing to stay lightweight & crisp
      for (let d = 5; d < len - 5; d += kerbStep) {
        const s = sampleDist(pts, d);
        if (!s || !isInD4Envelope(s.x, s.z, 95)) continue;
        const yaw = Math.atan2(s.tx, s.tz);
        for (const sgn of [-1, 1]) {
          const kx = s.x + s.tz * (sgn * 3.85);
          const kz = s.z - s.tx * (sgn * 3.85);
          if (kerbs.length < 2400 && this._isDryAndClear(kx, kz, 0.7)) {
            const ky = this.physics.getSurfaceY(kx, kz, false) + 0.04;
            kerbs.push({ x: kx, y: ky, z: kz, yaw });

            // Roadside storm gullies every ~22m nestled against kerb
            if (Math.floor(d) % 22 < 4 && gullies.length < 320) {
              gullies.push({
                x: s.x + s.tz * (sgn * 3.55),
                y: ky + 0.075,
                z: s.z - s.tx * (sgn * 3.55),
                yaw,
              });
            }

            // Scattered damp autumn/city kerb leaves (Tip 14 micro-imperfections)
            const h = hash(kx, kz, ri);
            if (leaves.length < 1800 && h > 0.38) {
              leaves.push({
                x: s.x + s.tz * (sgn * (3.35 + h * 0.45)),
                y: ky + 0.088,
                z: s.z - s.tx * (sgn * (3.35 + h * 0.45)),
                yaw: h * Math.PI * 2,
                sc: 0.65 + h * 0.9,
                ci: Math.floor(h * 100) % 4,
              });
            }
          }
        }
      }

      // 2. Tactile crossing blister pads near path ends
      for (const td of [6.5, Math.max(8, len - 6.5)]) {
        const s = sampleDist(pts, td);
        if (!s || !isInD4Envelope(s.x, s.z, 90)) continue;
        const yaw = Math.atan2(s.tx, s.tz);
        for (const sgn of [-1, 1]) {
          const px = s.x + s.tz * (sgn * 4.55);
          const pz = s.z - s.tx * (sgn * 4.55);
          if (tactile.length < 280 && this._isDryAndClear(px, pz, 0.9) && claim(px, pz, 6)) {
            tactile.push({ x: px, y: this.physics.getSurfaceY(px, pz, false) + 0.145, z: pz, yaw });
          }
        }
      }

      // 3. Emissive Digital Street Totems + Warm Shopfront Lightboxes + Street Clutter (Tips 09 & 10)
      for (let d = 14; d < len - 12; d += (isMain ? 28 : 42)) {
        const s = sampleDist(pts, d);
        if (!s || !isInD4Envelope(s.x, s.z, 85)) continue;
        const sgn = ((ri + Math.floor(d)) % 2 === 0) ? 1 : -1;
        const fx = s.x + s.tz * (sgn * 4.95);
        const fz = s.z - s.tx * (sgn * 4.95);
        if (!this._isDryAndClear(fx, fz, 1.35) || !claim(fx, fz, 14)) continue;
        const fy = this.physics.getSurfaceY(fx, fz, false) + 0.10;
        const yaw = Math.atan2(-s.tx, -s.tz) + (sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        const h = hash(fx, fz, ri + d);

        if (h < 0.24 && (totemsCyan.length + totemsWarm.length) < 88) {
          const isWarm = h < 0.11;
          (isWarm ? totemsWarm : totemsCyan).push({ x: fx, y: fy, z: fz, yaw });
          this.lightAnchors.push({ x: fx - s.tz * sgn * 1.4, y: fy + 2.4, z: fz + s.tx * sgn * 1.4, isWarm });
        } else if (h < 0.42 && esbCabs.length < 95) {
          esbCabs.push({ x: fx, y: fy, z: fz, yaw });
        } else if (h < 0.62 && bikeHoops.length < 180) {
          bikeHoops.push({ x: fx, y: fy, z: fz, yaw: yaw + Math.PI * 0.5 });
        } else if (h < 0.72 && gritBins.length < 48) {
          gritBins.push({ x: fx, y: fy, z: fz, yaw });
        } else if (h < 0.84 && cones.length < 90) {
          cones.push({ x: s.x + s.tz * (sgn * 3.15), y: fy, z: s.z - s.tx * (sgn * 3.15), yaw: h * 6.28 });
        }

        // Warm backlit shopfront strip tucked against building line
        if (isMain && shopStrips.length < 110 && h > 0.45) {
          const bx = s.x + s.tz * (sgn * 6.1);
          const bz = s.z - s.tx * (sgn * 6.1);
          if (this._isDryAndClear(bx, bz, 0.45)) {
            shopStrips.push({ x: bx, y: fy + 3.05, z: bz, yaw });
            this.lightAnchors.push({ x: bx - s.tz * sgn * 1.1, y: fy + 2.8, z: bz + s.tx * sgn * 1.1, isWarm: true });
          }
        }
      }
    }

    // Guarantee curated Barrow St / Google Gordon House / Bolands hero totems, clutter & warm/cool lighting!
    const heroTotems = [
      { x: -16.8, z: 30.0, yaw: -Math.PI * 0.5, warm: false },
      { x: -30.5, z: 22.0, yaw: Math.PI * 0.5, warm: true },
      { x: -16.5, z: 7.0,  yaw: -Math.PI * 0.5, warm: true },
      { x: -31.0, z: -28.0, yaw: Math.PI * 0.5, warm: false },
      { x: 1.5,   z: -162.0, yaw: Math.PI, warm: false },
      { x: 11.0,  z: -176.0, yaw: Math.PI, warm: true },
    ];
    for (const ht of heroTotems) {
      if (!this._isDryAndClear(ht.x, ht.z, 0.7)) continue;
      const hy = this.physics.getSurfaceY(ht.x, ht.z, false) + 0.10;
      (ht.warm ? totemsWarm : totemsCyan).push({ x: ht.x, y: hy, z: ht.z, yaw: ht.yaw });
      this.lightAnchors.push({ x: ht.x, y: hy + 2.6, z: ht.z, isWarm: ht.warm });
    }

    // -----------------------------------------------------------------------
    // Build GPU-Instanced Meshes
    // -----------------------------------------------------------------------
    // 1. 3D Beveled Granite Kerbstones
    const kerbTex = makeGraniteKerbTex();
    kerbTex.anisotropy = this.maxAniso;
    const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.78, metalness: 0.06, envMapIntensity: 0.85 });
    const kerbGeo = makeKerbGeo();
    const kerbMesh = new THREE.InstancedMesh(kerbGeo, kerbMat, Math.max(1, kerbs.length));
    kerbMesh.castShadow = true; kerbMesh.receiveShadow = true;
    this._registerLayer(kerbs, [kerbMesh], 125.0);

    // 2. Cast-iron gutter gullies
    const gullyGeo = new THREE.PlaneGeometry(0.42, 0.68); gullyGeo.rotateX(-Math.PI * 0.5);
    const gullyMat = new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.52, metalness: 0.82 });
    const gullyMesh = new THREE.InstancedMesh(gullyGeo, gullyMat, Math.max(1, gullies.length));
    gullyMesh.receiveShadow = true;
    this._registerLayer(gullies, [gullyMesh], 95.0);

    // 3. Tactile blister crossing pads
    const tacTex = makeTactileTex(); tacTex.anisotropy = this.maxAniso;
    const tacGeo = new THREE.PlaneGeometry(1.15, 0.72); tacGeo.rotateX(-Math.PI * 0.5);
    const tacMat = new THREE.MeshStandardMaterial({ map: tacTex, roughness: 0.84, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const tacMesh = new THREE.InstancedMesh(tacGeo, tacMat, Math.max(1, tactile.length));
    tacMesh.receiveShadow = true;
    this._registerLayer(tactile, [tacMesh], 110.0);

    // 4. Emissive Digital Street Totems (Tip 10: map + emissiveMap!)
    const frameGeo = new THREE.BoxGeometry(1.06, 2.38, 0.16); frameGeo.translate(0, 1.19, 0);
    const screenGeo = new THREE.PlaneGeometry(0.94, 1.92); screenGeo.translate(0, 1.24, 0.088);
    const screenBackGeo = screenGeo.clone(); screenBackGeo.rotateY(Math.PI);
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1d232b, roughness: 0.34, metalness: 0.86, envMapIntensity: 1.4 });
    const cyanTex = makeTotemAdTex(0); cyanTex.anisotropy = this.maxAniso;
    const warmTex = makeTotemAdTex(1); warmTex.anisotropy = this.maxAniso;
    const cyanScreenMat = new THREE.MeshStandardMaterial({ map: cyanTex, emissive: new THREE.Color(0xffffff), emissiveMap: cyanTex, emissiveIntensity: 0.55, roughness: 0.14, metalness: 0.1 });
    const warmScreenMat = new THREE.MeshStandardMaterial({ map: warmTex, emissive: new THREE.Color(0xffffff), emissiveMap: warmTex, emissiveIntensity: 0.62, roughness: 0.14, metalness: 0.1 });
    this.totemEmissiveMats.push(cyanScreenMat, warmScreenMat);

    if (totemsCyan.length) {
      const mF = new THREE.InstancedMesh(frameGeo, steelMat, totemsCyan.length);
      const mS1 = new THREE.InstancedMesh(screenGeo, cyanScreenMat, totemsCyan.length);
      const mS2 = new THREE.InstancedMesh(screenBackGeo, cyanScreenMat, totemsCyan.length);
      mF.castShadow = true; mF.receiveShadow = true;
      this._registerLayer(totemsCyan, [mF, mS1, mS2], 175.0);
      this.raycastTargets.push(mF);
    }
    if (totemsWarm.length) {
      const mF = new THREE.InstancedMesh(frameGeo, steelMat, totemsWarm.length);
      const mS1 = new THREE.InstancedMesh(screenGeo, warmScreenMat, totemsWarm.length);
      const mS2 = new THREE.InstancedMesh(screenBackGeo, warmScreenMat, totemsWarm.length);
      mF.castShadow = true; mF.receiveShadow = true;
      this._registerLayer(totemsWarm, [mF, mS1, mS2], 175.0);
      this.raycastTargets.push(mF);
    }

    // 5. Warm Backlit Shopfront Light Strips (Tip 10 warm tungsten vs cold street)
    if (shopStrips.length) {
      const stGeo = new THREE.BoxGeometry(3.2, 0.28, 0.14);
      this.shopStripMat = new THREE.MeshStandardMaterial({
        color: 0xffd088, emissive: new THREE.Color(0xff9f38), emissiveIntensity: 0.72, roughness: 0.2,
      });
      const mSt = new THREE.InstancedMesh(stGeo, this.shopStripMat, shopStrips.length);
      this._registerLayer(shopStrips, [mSt], 165.0);
    }

    // 6. ESB / Telecom Green Utility Cabinets
    if (esbCabs.length) {
      const cGeo = new THREE.BoxGeometry(0.92, 1.24, 0.48); cGeo.translate(0, 0.62, 0);
      const cMat = new THREE.MeshStandardMaterial({ color: 0x264b36, roughness: 0.56, metalness: 0.42, envMapIntensity: 0.9 });
      const mC = new THREE.InstancedMesh(cGeo, cMat, esbCabs.length);
      mC.castShadow = true; mC.receiveShadow = true;
      this._registerLayer(esbCabs, [mC], 145.0);
      this.raycastTargets.push(mC);
    }

    // 7. Brushed Stainless Dublin Bike Hoops
    if (bikeHoops.length) {
      const hGeo = new THREE.TorusGeometry(0.36, 0.032, 8, 16, Math.PI); hGeo.translate(0, 0.44, 0);
      const hMat = new THREE.MeshStandardMaterial({ color: 0xc2cad2, roughness: 0.24, metalness: 0.9, envMapIntensity: 1.5 });
      const mH = new THREE.InstancedMesh(hGeo, hMat, bikeHoops.length);
      mH.castShadow = true; mH.receiveShadow = true;
      this._registerLayer(bikeHoops, [mH], 115.0);
    }

    // 8. Yellow Irish Winter Grit Bins
    if (gritBins.length) {
      const gGeo = new THREE.BoxGeometry(1.18, 0.82, 0.72); gGeo.translate(0, 0.41, 0);
      const gMat = new THREE.MeshStandardMaterial({ color: 0xd9a11b, roughness: 0.68, metalness: 0.08 });
      const mG = new THREE.InstancedMesh(gGeo, gMat, gritBins.length);
      mG.castShadow = true; mG.receiveShadow = true;
      this._registerLayer(gritBins, [mG], 130.0);
      this.raycastTargets.push(mG);
    }

    // 9. Orange Reflective Roadworks Cones
    if (cones.length) {
      const cnGeo = makeTrafficConeGeo();
      const cnMat = new THREE.MeshStandardMaterial({ color: 0xe65100, emissive: new THREE.Color(0x3a1000), emissiveIntensity: 0.22, roughness: 0.45 });
      const mCn = new THREE.InstancedMesh(cnGeo, cnMat, cones.length);
      mCn.castShadow = true; mCn.receiveShadow = true;
      this._registerLayer(cones, [mCn], 125.0);
    }

    // 10. Damp Scattered Kerb-Gutter Leaves (Tip 14 micro-imperfections)
    if (leaves.length) {
      const lvGeo = new THREE.PlaneGeometry(0.16, 0.12); lvGeo.rotateX(-Math.PI * 0.5);
      const lvMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      const mLv = new THREE.InstancedMesh(lvGeo, lvMat, leaves.length);
      this._registerLayer(leaves, [mLv], 48.0, [0x7a4e24, 0x5c3d1e, 0x91672c, 0x4b5226]);
    }
  }

  _buildSteamVents() {
    const tex = makeSteamTex();
    const spots = [
      [-23, 38], [-19, 12], [-26, -18], [-14, -64], [5, -158], [6, -172],
      [-82, -168], [-22, 68], [-20, 82], [44, 52], [96, 118], [476, -148],
      [386, 520], [418, 538], [658, 245], [418, 688],
    ];
    for (let i = 0; i < spots.length; i++) {
      const [sx, sz] = spots[i];
      if (!this._isDryAndClear(sx, sz, 0.4)) continue;
      const baseY = this.physics ? this.physics.getSurfaceY(sx, sz, false) : this.groundY;
      for (let p = 0; p < 3; p++) {
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.0, depthWrite: false });
        const sp = new THREE.Sprite(mat);
        sp.position.set(sx, baseY + 0.3, sz);
        this.group.add(sp);
        this.steamSprites.push(sp);
        this._steamData.push({ sp, mat, sx, baseY, sz, phase: i * 1.1 + p * 0.333, speed: 0.22 + (p % 2) * 0.05 });
      }
    }
  }

  setTimeOfDay(presetId) {
    const isWinter = presetId === 'winter';
    const totemI = presetId === 'night' ? 1.35 : (isWinter ? 1.18 : (presetId === 'bluehour' ? 1.15 : (presetId === 'golden' ? 0.95 : 0.45)));
    for (const m of this.totemEmissiveMats) m.emissiveIntensity = totemI;
    if (this.shopStripMat) {
      this.shopStripMat.emissiveIntensity = presetId === 'night' ? 1.85 : (isWinter ? 1.65 : (presetId === 'bluehour' ? 1.55 : (presetId === 'golden' ? 1.05 : 0.38)));
    }
    this._lightScale = presetId === 'night' ? 24.0 : (isWinter ? 28.0 : (presetId === 'bluehour' ? 18.0 : (presetId === 'golden' ? 7.5 : (presetId === 'overcast' ? 5.2 : 2.0))));
  }

  getRaycastTargets() {
    return this.raycastTargets;
  }

  update(dt, elapsed, playerPos) {
    if (!playerPos) return;
    const ax = playerPos.x, az = playerPos.z;
    const now = performance.now();

    // Refresh instanced street layers when player moves > 4m
    if (Math.hypot(ax - this._lastPos.x, az - this._lastPos.z) > 4.0 && now - this._lastCullTs > 120) {
      this._lastPos.set(ax, 0, az);
      this._lastCullTs = now;
      for (let li = 0; li < this._layers.length; li++) {
        const L = this._layers[li];
        const r = L.maxRadius;
        const r2 = r * r;
        const gx0 = Math.floor((ax - r) / CELL), gx1 = Math.floor((ax + r) / CELL);
        const gz0 = Math.floor((az - r) / CELL), gz1 = Math.floor((az + r) / CELL);
        let cnt = 0;
        for (let gx = gx0; gx <= gx1 && cnt < L.cap; gx++) {
          for (let gz = gz0; gz <= gz1 && cnt < L.cap; gz++) {
            const arr = L.grid.get(`${gx},${gz}`);
            if (!arr) continue;
            for (let i = 0; i < arr.length && cnt < L.cap; i++) {
              const it = arr[i];
              const dx = it.x - ax, dz = it.z - az;
              if (dx * dx + dz * dz > r2) continue;
              _DUMMY.position.set(it.x, it.y, it.z);
              _DUMMY.rotation.set(0, it.yaw || 0, 0);
              const sc = it.sc || 1;
              _DUMMY.scale.set(sc, sc, sc);
              _DUMMY.updateMatrix();
              for (const m of L.meshes) m.setMatrixAt(cnt, _DUMMY.matrix);
              if (L.palette) {
                _COL.setHex(L.palette[it.ci || 0]);
                L.meshes[0].setColorAt(cnt, _COL);
              }
              cnt++;
            }
          }
        }
        for (const m of L.meshes) {
          m.count = cnt;
          m.visible = cnt > 0;
          if (cnt > 0) m.instanceMatrix.needsUpdate = true;
        }
        if (L.palette && cnt > 0 && L.meshes[0].instanceColor) L.meshes[0].instanceColor.needsUpdate = true;
      }

      // Bind dynamic warm/cool PointLight pool to nearest matching street anchors (Tip 10!)
      const intensity = this._lightScale ?? 2.0;
      for (const dl of this.dynamicLights) {
        let best = null, bestD = 1850; // 43m max radius^2 for rich overlapping street pools
        for (let i = 0; i < this.lightAnchors.length; i++) {
          const a = this.lightAnchors[i];
          if (a.isWarm !== dl.isWarm) continue;
          const d2 = (a.x - ax) * (a.x - ax) + (a.z - az) * (a.z - az);
          if (d2 < bestD && !this.dynamicLights.some((o) => o !== dl && o.light.position.x === a.x && o.light.position.z === a.z)) {
            bestD = d2; best = a;
          }
        }
        if (best) {
          dl.light.position.set(best.x, best.y, best.z);
          dl.light.intensity = intensity;
        } else {
          dl.light.intensity = 0;
        }
      }
    }

    // Animate soft rising street steam wisps (Tip 17)
    for (let i = 0; i < this._steamData.length; i++) {
      const s = this._steamData[i];
      const d2 = (s.sx - ax) * (s.sx - ax) + (s.sz - az) * (s.sz - az);
      if (d2 > 95 * 95) { s.sp.visible = false; continue; }
      s.sp.visible = true;
      const t = (elapsed * s.speed + s.phase) % 1.0;
      s.sp.position.set(s.sx + Math.sin(elapsed * 0.9 + s.phase * 4) * 0.25 * t, s.baseY + 0.18 + t * 2.2, s.sz + Math.cos(elapsed * 0.7 + s.phase * 3) * 0.18 * t);
      const sz = 0.75 + t * 2.1;
      s.sp.scale.set(sz, sz * 1.15, 1);
      s.mat.opacity = Math.sin(t * Math.PI) * 0.18 * (1 - d2 / (95 * 95));
    }
    void dt;
  }
}
