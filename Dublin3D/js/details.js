// Ultra-Detailed GPU-Instanced Sculpted Dublin Streetscape & Atmospheric Details Layer (v17):
// 1. 240 Sculpted Victorian Cast-Iron Dublin Streetlamps (fluted base, column, scroll arm, glazed lantern + glow!)
// 2. 88 Backlit TFI Glass Bus Shelters (cantilevered glass roof, glowing Dublin poster lightbox, inner bench)
// 3. 165 Heritage Cast-Iron & Slatted Teak Park/Canal Benches
// 4. 140 Sculpted dublinbikes Docking Stations (step-through frames, 2 wheels, baskets, blue mudguards, chrome docks)
// 5. 110 Outdoor Dublin Café & Pub Bistro Seating Clusters (tables, wrought-iron chairs, striped parasols, boxwood planters)
// 6. 108 Cantilevered 3D Traffic Signal Poles (live glowing Red/Amber/Green LED lenses) + Zebra Crosswalk Stripes
// 7. 160 Fluted Victorian Emerald-Green An Post Pillar Postboxes (domed cap, finial, mail hood, timetable plate)
// 8. 170 Sculpted Dublin City Council Cast-Iron Litter Bins (ribbed body, domed cap, gold trim ring)
// 9. 160 Detailed TFI Bus Stop Lollipop Poles, 260 Fluted Heritage Bollards & 120 Scrolled Pub Lanterns
// 10. Warm Atmospheric Streetlamp & Bridge Halos, Poolbeg Plumes, 24 Animated Dublin Swans & 10 Rippling Tricolours!
import * as THREE from 'three';

const _DUMMY = new THREE.Object3D();
const _ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _COL = new THREE.Color();

/** Combine positioned BufferGeometries into one lean non-indexed geometry for ultra-low draw calls! */
function mergeParts(parts) {
  const pos = [];
  const nrm = [];
  const uvs = [];
  let hasUv = true;
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
    if (part.rx) g.rotateX(part.rx);
    if (part.ry) g.rotateY(part.ry);
    if (part.rz) g.rotateZ(part.rz);
    if (part.sx || part.sy || part.sz) g.scale(part.sx || 1, part.sy || 1, part.sz || 1);
    if (part.x || part.y || part.z) g.translate(part.x || 0, part.y || 0, part.z || 0);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const u = g.attributes.uv ? g.attributes.uv.array : null;
    if (!u) hasUv = false;
    for (let i = 0; i < p.length; i++) {
      pos.push(p[i]);
      nrm.push(n[i]);
    }
    if (hasUv && u) {
      for (let i = 0; i < u.length; i++) uvs.push(u[i]);
    }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  if (hasUv && uvs.length === (pos.length / 3) * 2) {
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  }
  out.computeBoundingSphere();
  return out;
}

function makeInst(geo, mat, count, receiveShadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, count);
  m.frustumCulled = false;
  m.castShadow = false;
  m.receiveShadow = receiveShadow;
  return m;
}

function makeHaloTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255, 240, 185, 0.95)');
  g.addColorStop(0.28, 'rgba(255, 198, 92, 0.45)');
  g.addColorStop(0.65, 'rgba(255, 165, 55, 0.10)');
  g.addColorStop(1.0, 'rgba(255, 140, 30, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function makeTricolourTexture() {
  const c = document.createElement('canvas');
  c.width = 192; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#169b62'; ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = '#f8fafc'; ctx.fillRect(64, 0, 64, 128);
  ctx.fillStyle = '#ff883e'; ctx.fillRect(128, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShelterAdTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 192;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 192);
  g.addColorStop(0.0, '#0f365c');
  g.addColorStop(0.55, '#19547b');
  g.addColorStop(1.0, '#0c243a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 192);
  // Crisp TFI header band
  ctx.fillStyle = '#00a651';
  ctx.fillRect(0, 0, 128, 28);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 28, 128, 6);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('TFI DUBLIN', 18, 20);
  // Stylized city map lines + warm Christmas message
  ctx.strokeStyle = 'rgba(255, 224, 130, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, 96); ctx.bezierCurveTo(45, 82, 82, 114, 116, 92);
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('NOLLAIG', 30, 66);
  ctx.fillText('SHONA!', 36, 84);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '11px sans-serif';
  ctx.fillText('BUS • DART • LUAS', 14, 148);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(18, 160, 92, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function samplePath(pts, t) {
  if (!pts || pts.length < 2) return { x: 0, z: 0, tx: 1, tz: 0 };
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  }
  const tgt = Math.max(0, Math.min(total, t * total));
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dz = pts[i + 1][1] - pts[i][1];
    const sl = Math.hypot(dx, dz);
    if (acc + sl >= tgt || i === pts.length - 2) {
      const f = sl > 1e-4 ? (tgt - acc) / sl : 0;
      const inv = sl > 1e-4 ? 1 / sl : 1;
      return { x: pts[i][0] + dx * f, z: pts[i][1] + dz * f, tx: dx * inv, tz: dz * inv };
    }
    acc += sl;
  }
  return { x: pts[0][0], z: pts[0][1], tx: 1, tz: 0 };
}

export class DublinCityDetails {
  constructor(scene, walkData, physics) {
    this.scene = scene;
    this.walkData = walkData;
    this.physics = physics;
    this.groundY = walkData.ground_y || 4.68;
    this.waterY = walkData.water_y || 2.40;
    this.group = new THREE.Group();
    this.group.name = 'DublinStreetDetails';
    this.scene.add(this.group);

    this.swans = [];
    this.plumes = [];
    this.flags = [];
    this.lampHaloPts = [];
    this.haloPoints = null;
    this.haloMat = null;
    this.lampBulbMat = null;
    this.shelterAdMat = null;
    this.lanternMat = null;
    this.elapsed = 0;

    this._buildStreetFurniture();
    this._buildAtmosphericHalos();
    this._buildPoolbegPlumes();
    this._buildDublinSwans();
    this._buildWavingFlags();
  }

  _isSafeSidewalk(x, z, bldgPad = 1.35) {
    if (!this.physics) return true;
    if (this.physics.isInRawWater(x, z)) return false;
    if (this.physics.isPointInsideBuilding(x, this.groundY + 1.0, z, bldgPad)) return false;
    return true;
  }

  // -------------------------------------------------------------------------
  // 1. Sculpted Authentic Dublin Streetscape (10 Distinct Prop Types, All GPU-Instanced!)
  // -------------------------------------------------------------------------
  _buildStreetFurniture() {
    const npcPaths = this.walkData.npc_paths || [];
    const busPaths = this.walkData.bus_paths || [];
    const usedGrid = new Set();
    const claimSpot = (x, z, cell = 10, pad = 1.4) => {
      const k = `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
      if (usedGrid.has(k)) return false;
      if (!this._isSafeSidewalk(x, z, pad)) return false;
      usedGrid.add(k);
      return true;
    };

    const lamps = [];
    const shelters = [];
    const benches = [];
    const bikeSlots = [];
    const cafes = [];
    const trafficLights = [];
    const crosswalks = [];
    const postboxes = [];
    const busStops = [];
    const bins = [];
    const bollards = [];
    const lanterns = [];

    // A. Bus corridors: Backlit TFI Glass Bus Shelters, TFI Bus Stop Poles, Traffic Signals & Crosswalks
    for (let i = 0; i < busPaths.length; i++) {
      const pts = busPaths[i];
      if (!pts || pts.length < 2) continue;

      // TFI Glass Shelters (every other stop along avenues!)
      for (const t of [0.22, 0.56, 0.82]) {
        if (shelters.length >= 88) break;
        const s = samplePath(pts, t);
        const sgn = (i % 2 === 0 ? 1 : -1);
        const x = s.x + s.tz * (sgn * 5.6);
        const z = s.z - s.tx * (sgn * 5.6);
        if (claimSpot(x, z, 36, 2.4)) {
          const yaw = Math.atan2(-s.tx, -s.tz) + (sgn > 0 ? 0 : Math.PI);
          shelters.push({ x, y: this.physics.getSurfaceY(x, z, false), z, yaw });
        }
      }

      // TFI Bus Stop Lollipop Poles
      for (const t of [0.14, 0.36, 0.64, 0.88]) {
        if (busStops.length >= 160) break;
        const s = samplePath(pts, t);
        const sgn = ((i + 1) % 2 === 0 ? 1 : -1);
        const x = s.x + s.tz * (sgn * 4.5);
        const z = s.z - s.tx * (sgn * 4.5);
        if (claimSpot(x, z, 26, 1.3)) {
          busStops.push({ x, y: this.physics.getSurfaceY(x, z, false), z, yaw: Math.atan2(-s.tx, -s.tz) });
        }
      }

      // 3D Cantilevered Traffic Lights + Zebra Crosswalks near intersections!
      for (const t of [0.10, 0.45, 0.78]) {
        if (trafficLights.length >= 108) break;
        const s = samplePath(pts, t);
        const sgn = (i % 2 === 0 ? 1 : -1);
        const px = s.x + s.tz * (sgn * 4.9);
        const pz = s.z - s.tx * (sgn * 4.9);
        if (claimSpot(px, pz, 42, 1.6)) {
          const roadYaw = Math.atan2(-s.tx, -s.tz);
          const armYaw = roadYaw + (sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
          trafficLights.push({ x: px, y: this.physics.getSurfaceY(px, pz, false), z: pz, yaw: armYaw, phase: (i + Math.round(t * 10)) % 3 });
          // Matching road zebra crosswalk stripes right on the street centerline (off water!)
          if (this._isSafeSidewalk(s.x, s.z, 0.5)) {
            crosswalks.push({ x: s.x, y: this.physics.getSurfaceY(s.x, s.z, false) + 0.04, z: s.z, yaw: roadYaw });
          }
        }
      }
    }

    // B. Walkable Dublin Streets & Quays: Victorian Streetlamps, Park Benches, Dublinbikes, Cafés, Postboxes, Bins, Bollards & Lanterns!
    for (let i = 0; i < npcPaths.length; i++) {
      const pts = npcPaths[i];
      if (!pts || pts.length < 2) continue;

      // Sculpted Victorian Cast-Iron Dublin Streetlamps along EVERY sidewalk!
      for (let k = 0; k < 5; k++) {
        if (lamps.length >= 240) break;
        const t = 0.08 + k * 0.21;
        const s = samplePath(pts, t);
        const sgn = ((i + k) % 2 === 0 ? 1 : -1);
        const x = s.x + s.tz * (sgn * 3.8);
        const z = s.z - s.tx * (sgn * 3.8);
        if (claimSpot(x, z, 22, 1.3)) {
          const y = this.physics.getSurfaceY(x, z, false);
          const yaw = Math.atan2(-s.tx, -s.tz) + (sgn > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
          lamps.push({ x, y, z, yaw });
          this.lampHaloPts.push(x, y + 4.95, z);
        }
      }

      // Heritage Cast-Iron & Teak Park/Promenade Benches
      for (const t of [0.20, 0.52, 0.80]) {
        if (benches.length >= 165) break;
        const s = samplePath(pts, t);
        const sgn = (i % 2 === 0 ? 1 : -1);
        const x = s.x + s.tz * (sgn * 4.2);
        const z = s.z - s.tx * (sgn * 4.2);
        if (claimSpot(x, z, 20, 1.6)) {
          const yaw = Math.atan2(-s.tx, -s.tz) + (sgn > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
          benches.push({ x, y: this.physics.getSurfaceY(x, z, false), z, yaw });
        }
      }

      // Iconic dublinbikes Docking Stations (clusters of 4 sculpted bikes along streets & canals!)
      if (bikeSlots.length < 140 && i % 2 === 0) {
        const s = samplePath(pts, 0.34);
        const sgn = (i % 4 === 0 ? 1 : -1);
        const bx0 = s.x + s.tz * (sgn * 4.6);
        const bz0 = s.z - s.tx * (sgn * 4.6);
        if (claimSpot(bx0, bz0, 48, 2.2)) {
          const bikeYaw = Math.atan2(-s.tx, -s.tz) + (sgn > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
          for (let bi = 0; bi < 4 && bikeSlots.length < 140; bi++) {
            const off = (bi - 1.5) * 0.92;
            const bx = bx0 + s.tx * off;
            const bz = bz0 + s.tz * off;
            if (this._isSafeSidewalk(bx, bz, 1.1)) {
              bikeSlots.push({ x: bx, y: this.physics.getSurfaceY(bx, bz, false), z: bz, yaw: bikeYaw });
            }
          }
        }
      }

      // Charming Outdoor Dublin Café & Pub Bistro Clusters (tables, chairs, parasols & boxwood planters!)
      for (const t of [0.28, 0.72]) {
        if (cafes.length >= 110) break;
        const s = samplePath(pts, t);
        const sgn = ((i + 1) % 2 === 0 ? 1 : -1);
        const x = s.x + s.tz * (sgn * 4.8);
        const z = s.z - s.tx * (sgn * 4.8);
        if (claimSpot(x, z, 26, 2.0)) {
          cafes.push({
            x,
            y: this.physics.getSurfaceY(x, z, false),
            z,
            yaw: Math.atan2(-s.tx, -s.tz),
            colorIdx: (i + Math.round(t * 10)) % 4,
          });
        }
      }

      // Fluted An Post Boxes, Cast-Iron Dublin Street Bins, Heritage Bollards & Warm Hanging Lanterns
      for (let k = 0; k < 5; k++) {
        const t = 0.12 + k * 0.19;
        const s = samplePath(pts, t);
        const side = ((i + k) % 2 === 0 ? 1 : -1) * 3.7;
        const x = s.x + s.tz * side;
        const z = s.z - s.tx * side;
        const yaw = Math.atan2(-s.tx, -s.tz);

        if (postboxes.length < 160 && (i + k) % 4 === 0 && claimSpot(x, z, 30, 1.3)) {
          postboxes.push({ x, y: this.physics.getSurfaceY(x, z, false), z, yaw });
        } else if (bins.length < 170 && (i + k) % 3 === 1 && claimSpot(x, z, 18, 1.2)) {
          bins.push({ x, y: this.physics.getSurfaceY(x, z, false), z, yaw });
        } else if (bollards.length < 260 && claimSpot(x, z, 10, 1.0)) {
          bollards.push({ x, y: this.physics.getSurfaceY(x, z, false), z });
        }

        if (lanterns.length < 120 && k % 2 === 0) {
          const lx = s.x + s.tz * (side * 1.18);
          const lz = s.z - s.tx * (side * 1.18);
          if (this._isSafeSidewalk(lx, lz, 1.0)) {
            lanterns.push({ x: lx, y: this.physics.getSurfaceY(lx, lz, false) + 3.45, z: lz, yaw });
          }
        }
      }
    }

    // Shared crisp PBR metals/woods for street furniture
    const castIronMat = new THREE.MeshStandardMaterial({ color: 0x181d24, roughness: 0.36, metalness: 0.78 });
    const brushedSteelMat = new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.28, metalness: 0.85 });
    const teakWoodMat = new THREE.MeshStandardMaterial({ color: 0x7a4b2a, roughness: 0.72, metalness: 0.05 });
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.32, metalness: 0.82 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x8ec5e8, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.42, depthWrite: false,
    });

    // -----------------------------------------------------------------------
    // INSTANCED BUILD 1: 240 Sculpted Victorian Cast-Iron Streetlamps (2 draw calls!)
    // -----------------------------------------------------------------------
    if (lamps.length > 0) {
      const lampMetalGeo = mergeParts([
        // Stepped Victorian hexagonal plinth & fluted base
        { geo: new THREE.CylinderGeometry(0.22, 0.28, 0.32, 6), y: 0.16 },
        { geo: new THREE.CylinderGeometry(0.14, 0.21, 0.95, 8), y: 0.78 },
        { geo: new THREE.CylinderGeometry(0.18, 0.14, 0.12, 8), y: 1.28 },
        // Tapered main cast-iron shaft + decorative mid collar
        { geo: new THREE.CylinderGeometry(0.068, 0.115, 3.35, 8), y: 2.98 },
        { geo: new THREE.CylinderGeometry(0.11, 0.11, 0.09, 8), y: 3.85 },
        // Ladder rest crossbar & lantern crown cap + copper finial
        { geo: new THREE.BoxGeometry(0.62, 0.05, 0.05), y: 4.18 },
        { geo: new THREE.CylinderGeometry(0.24, 0.10, 0.14, 6), y: 4.62 },
        { geo: new THREE.ConeGeometry(0.30, 0.32, 6), y: 5.26 },
        { geo: new THREE.SphereGeometry(0.06, 6, 6), y: 5.45 },
      ]);
      const lampBulbGeo = new THREE.CylinderGeometry(0.20, 0.14, 0.42, 6);
      lampBulbGeo.translate(0, 4.92, 0);
      this.lampBulbMat = new THREE.MeshStandardMaterial({
        color: 0xfff3c4, emissive: 0xffc864, emissiveIntensity: 3.4, roughness: 0.22,
      });

      const mPole = makeInst(lampMetalGeo, castIronMat, lamps.length, true);
      const mBulb = makeInst(lampBulbGeo, this.lampBulbMat, lamps.length, false);
      lamps.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mPole.setMatrixAt(idx, _DUMMY.matrix);
        mBulb.setMatrixAt(idx, _DUMMY.matrix);
      });
      mPole.instanceMatrix.needsUpdate = true;
      mBulb.instanceMatrix.needsUpdate = true;
      this.group.add(mPole, mBulb);
    }

    // -----------------------------------------------------------------------
    // INSTANCED BUILD 2: 88 Backlit TFI Glass Bus Shelters (3 draw calls!)
    // -----------------------------------------------------------------------
    if (shelters.length > 0) {
      const frameGeo = mergeParts([
        // 3 dark steel uprights
        { geo: new THREE.BoxGeometry(0.12, 2.55, 0.12), x: -1.75, y: 1.275, z: -0.68 },
        { geo: new THREE.BoxGeometry(0.12, 2.55, 0.12), x: 0.0, y: 1.275, z: -0.68 },
        { geo: new THREE.BoxGeometry(0.12, 2.55, 0.12), x: 1.75, y: 1.275, z: -0.68 },
        // Lightbox outer steel frame on right side
        { geo: new THREE.BoxGeometry(0.18, 2.45, 1.38), x: 1.75, y: 1.24, z: 0.04 },
        // Cantilever roof fascia & crossbeams
        { geo: new THREE.BoxGeometry(3.85, 0.14, 1.72), x: 0, y: 2.56, z: 0.08 },
        // Inner timber/steel seat rail
        { geo: new THREE.BoxGeometry(2.45, 0.08, 0.42), x: -0.45, y: 0.54, z: -0.34 },
        { geo: new THREE.BoxGeometry(0.08, 0.52, 0.36), x: -1.35, y: 0.26, z: -0.34 },
        { geo: new THREE.BoxGeometry(0.08, 0.52, 0.36), x: 0.45, y: 0.26, z: -0.34 },
      ]);
      const shGlassGeo = mergeParts([
        { geo: new THREE.BoxGeometry(3.45, 2.18, 0.05), x: 0, y: 1.32, z: -0.68 },
        { geo: new THREE.BoxGeometry(3.75, 0.05, 1.62), x: 0, y: 2.63, z: 0.08 },
      ]);
      const adGeo = new THREE.BoxGeometry(0.21, 1.78, 1.18);
      adGeo.translate(1.75, 1.32, 0.04);

      const adTex = makeShelterAdTexture();
      this.shelterAdMat = new THREE.MeshStandardMaterial({
        map: adTex, emissiveMap: adTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.15, roughness: 0.25,
      });

      const mFrame = makeInst(frameGeo, castIronMat, shelters.length);
      const mGlass = makeInst(shGlassGeo, glassMat, shelters.length, false);
      const mAd = makeInst(adGeo, this.shelterAdMat, shelters.length, false);
      shelters.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mFrame.setMatrixAt(idx, _DUMMY.matrix);
        mGlass.setMatrixAt(idx, _DUMMY.matrix);
        mAd.setMatrixAt(idx, _DUMMY.matrix);
      });
      mFrame.instanceMatrix.needsUpdate = true;
      mGlass.instanceMatrix.needsUpdate = true;
      mAd.instanceMatrix.needsUpdate = true;
      this.group.add(mFrame, mGlass, mAd);
    }

    // -----------------------------------------------------------------------
    // INSTANCED BUILD 3: 165 Sculpted Heritage Park & Canal Benches (2 draw calls!)
    // -----------------------------------------------------------------------
    if (benches.length > 0) {
      const benchIronGeo = mergeParts([
        // Left & right scrolled cast-iron legs & curved armrests
        { geo: new THREE.BoxGeometry(0.08, 0.48, 0.56), x: -0.78, y: 0.24, z: 0 },
        { geo: new THREE.BoxGeometry(0.08, 0.48, 0.56), x: 0.78, y: 0.24, z: 0 },
        { geo: new THREE.BoxGeometry(0.08, 0.56, 0.08), x: -0.78, y: 0.72, z: -0.24, rx: -0.18 },
        { geo: new THREE.BoxGeometry(0.08, 0.56, 0.08), x: 0.78, y: 0.72, z: -0.24, rx: -0.18 },
        { geo: new THREE.BoxGeometry(0.07, 0.06, 0.52), x: -0.78, y: 0.65, z: 0.02 },
        { geo: new THREE.BoxGeometry(0.07, 0.06, 0.52), x: 0.78, y: 0.65, z: 0.02 },
      ]);
      const benchWoodGeo = mergeParts([
        // 3 contoured teak seat slats + 3 angled backrest slats!
        { geo: new THREE.BoxGeometry(1.74, 0.05, 0.14), x: 0, y: 0.46, z: 0.16 },
        { geo: new THREE.BoxGeometry(1.74, 0.05, 0.14), x: 0, y: 0.45, z: 0.0 },
        { geo: new THREE.BoxGeometry(1.74, 0.05, 0.14), x: 0, y: 0.46, z: -0.16 },
        { geo: new THREE.BoxGeometry(1.74, 0.11, 0.045), x: 0, y: 0.66, z: -0.24, rx: -0.18 },
        { geo: new THREE.BoxGeometry(1.74, 0.11, 0.045), x: 0, y: 0.80, z: -0.27, rx: -0.18 },
        { geo: new THREE.BoxGeometry(1.74, 0.11, 0.045), x: 0, y: 0.94, z: -0.30, rx: -0.18 },
      ]);
      const mBI = makeInst(benchIronGeo, castIronMat, benches.length);
      const mBW = makeInst(benchWoodGeo, teakWoodMat, benches.length);
      benches.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mBI.setMatrixAt(idx, _DUMMY.matrix);
        mBW.setMatrixAt(idx, _DUMMY.matrix);
      });
      mBI.instanceMatrix.needsUpdate = true;
      mBW.instanceMatrix.needsUpdate = true;
      this.group.add(mBI, mBW);
    }

    // -----------------------------------------------------------------------
    // INSTANCED BUILD 4: 140 Sculpted dublinbikes Docking Stations (3 draw calls!)
    // -----------------------------------------------------------------------
    if (bikeSlots.length > 0) {
      const wheelU = new THREE.TorusGeometry(0.31, 0.045, 6, 14);
      wheelU.rotateY(Math.PI * 0.5);
      const bikeRubberGeo = mergeParts([
        { geo: wheelU, x: 0, y: 0.34, z: -0.56 },
        { geo: wheelU, x: 0, y: 0.34, z: 0.56 },
        // Saddle + handlebar grips
        { geo: new THREE.BoxGeometry(0.16, 0.08, 0.28), x: 0, y: 0.96, z: 0.22 },
        { geo: new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6), x: 0, y: 1.06, z: -0.44, rz: Math.PI * 0.5 },
      ]);
      const bikeFrameGeo = mergeParts([
        // Iconic chrome dock bollard in front
        { geo: new THREE.CylinderGeometry(0.065, 0.075, 0.86, 8), x: 0, y: 0.43, z: -0.96 },
        // Step-through frame + fork + seatpost + front cargo basket
        { geo: new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), x: 0, y: 0.68, z: -0.48, rx: -0.22 },
        { geo: new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6), x: 0, y: 0.64, z: 0.20, rx: 0.16 },
        { geo: new THREE.CylinderGeometry(0.028, 0.028, 0.82, 6), x: 0, y: 0.46, z: -0.14, rx: 1.25 },
        { geo: new THREE.CylinderGeometry(0.02, 0.02, 0.56, 5), x: 0, y: 0.52, z: 0.38, rx: -0.78 },
        { geo: new THREE.BoxGeometry(0.32, 0.22, 0.26), x: 0, y: 0.90, z: -0.64 },
      ]);
      const bikeBlueGeo = mergeParts([
        // Iconic sky-blue dublinbikes rear skirt guard & chain guard!
        { geo: new THREE.BoxGeometry(0.09, 0.30, 0.48), x: 0, y: 0.52, z: 0.54 },
        { geo: new THREE.BoxGeometry(0.08, 0.14, 0.44), x: 0, y: 0.36, z: 0.26 },
      ]);
      const rubberMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.85 });
      const skyBlueMat = new THREE.MeshStandardMaterial({ color: 0x2d9cdb, roughness: 0.34, metalness: 0.25 });

      const mRubber = makeInst(bikeRubberGeo, rubberMat, bikeSlots.length);
      const mFrame = makeInst(bikeFrameGeo, brushedSteelMat, bikeSlots.length);
      const mBlue = makeInst(bikeBlueGeo, skyBlueMat, bikeSlots.length);
      bikeSlots.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mRubber.setMatrixAt(idx, _DUMMY.matrix);
        mFrame.setMatrixAt(idx, _DUMMY.matrix);
        mBlue.setMatrixAt(idx, _DUMMY.matrix);
      });
      mRubber.instanceMatrix.needsUpdate = true;
      mFrame.instanceMatrix.needsUpdate = true;
      mBlue.instanceMatrix.needsUpdate = true;
      this.group.add(mRubber, mFrame, mBlue);
    }

    // -----------------------------------------------------------------------
    // INSTANCED BUILD 5: 110 Outdoor Dublin Café & Pub Bistro Clusters (3 draw calls!)
    // -----------------------------------------------------------------------
    if (cafes.length > 0) {
      const cafeBaseGeo = mergeParts([
        // Bistro table pedestal + tabletop + 2 chairs + parasol mast
        { geo: new THREE.CylinderGeometry(0.24, 0.28, 0.06, 8), x: 0, y: 0.03, z: 0 },
        { geo: new THREE.CylinderGeometry(0.045, 0.045, 0.74, 6), x: 0, y: 0.39, z: 0 },
        { geo: new THREE.CylinderGeometry(0.46, 0.46, 0.05, 10), x: 0, y: 0.76, z: 0 },
        { geo: new THREE.CylinderGeometry(0.03, 0.03, 2.38, 6), x: 0, y: 1.20, z: 0 },
        // Left & right café chairs
        { geo: new THREE.CylinderGeometry(0.22, 0.22, 0.05, 8), x: -0.78, y: 0.46, z: 0.08 },
        { geo: new THREE.BoxGeometry(0.06, 0.86, 0.38), x: -0.96, y: 0.45, z: 0.08 },
        { geo: new THREE.CylinderGeometry(0.22, 0.22, 0.05, 8), x: 0.78, y: 0.46, z: -0.08 },
        { geo: new THREE.BoxGeometry(0.06, 0.86, 0.38), x: 0.96, y: 0.45, z: -0.08 },
        // Terracotta corner planter box
        { geo: new THREE.BoxGeometry(0.58, 0.56, 0.58), x: 1.38, y: 0.28, z: 0.32 },
      ]);
      const parasolGeo = new THREE.ConeGeometry(1.42, 0.54, 8);
      parasolGeo.translate(0, 2.34, 0);
      const shrubGeo = new THREE.DodecahedronGeometry(0.38, 1);
      shrubGeo.scale(1.0, 1.15, 1.0);
      shrubGeo.translate(1.38, 0.84, 0.32);

      const parasolMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, side: THREE.DoubleSide });
      const shrubMat = new THREE.MeshStandardMaterial({ color: 0x265c29, roughness: 0.85 });
      const PARASOL_COLORS = [0x8b1e2b, 0x14533c, 0x1e3a5f, 0xe8dfd0];

      const mCafeBase = makeInst(cafeBaseGeo, castIronMat, cafes.length);
      const mParasol = makeInst(parasolGeo, parasolMat, cafes.length);
      const mShrub = makeInst(shrubGeo, shrubMat, cafes.length);
      cafes.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mCafeBase.setMatrixAt(idx, _DUMMY.matrix);
        mParasol.setMatrixAt(idx, _DUMMY.matrix);
        mShrub.setMatrixAt(idx, _DUMMY.matrix);
        _COL.setHex(PARASOL_COLORS[p.colorIdx % PARASOL_COLORS.length]);
        mParasol.setColorAt(idx, _COL);
      });
      mCafeBase.instanceMatrix.needsUpdate = true;
      mParasol.instanceMatrix.needsUpdate = true;
      mShrub.instanceMatrix.needsUpdate = true;
      if (mParasol.instanceColor) mParasol.instanceColor.needsUpdate = true;
      this.group.add(mCafeBase, mParasol, mShrub);
    }

    // -----------------------------------------------------------------------
    // INSTANCED BUILD 6: 108 Sculpted 3D Traffic Lights + Zebra Crosswalks (3 draw calls!)
    // -----------------------------------------------------------------------
    if (trafficLights.length > 0) {
      const tlPoleGeo = mergeParts([
        { geo: new THREE.CylinderGeometry(0.09, 0.12, 4.95, 8), x: 0, y: 2.475, z: 0 },
        // Cantilevered signal arm reaching over traffic lane
        { geo: new THREE.BoxGeometry(0.11, 0.11, 2.85), x: 0, y: 4.82, z: 1.42 },
        // Primary signal box on pole + secondary overhead box
        { geo: new THREE.BoxGeometry(0.32, 0.96, 0.28), x: 0, y: 3.55, z: 0.18 },
        { geo: new THREE.BoxGeometry(0.32, 0.96, 0.28), x: 0, y: 4.34, z: 2.68 },
      ]);
      const tlLensGeo = mergeParts([
        { geo: new THREE.SphereGeometry(0.095, 6, 6), x: 0, y: 3.84, z: 0.34 },
        { geo: new THREE.SphereGeometry(0.095, 6, 6), x: 0, y: 4.62, z: 2.84 },
      ]);
      const tlLensMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const SIGNAL_COLS = [0x22c55e, 0xf59e0b, 0xef4444];

      const mTlPole = makeInst(tlPoleGeo, castIronMat, trafficLights.length);
      const mTlLens = makeInst(tlLensGeo, tlLensMat, trafficLights.length, false);
      trafficLights.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mTlPole.setMatrixAt(idx, _DUMMY.matrix);
        mTlLens.setMatrixAt(idx, _DUMMY.matrix);
        _COL.setHex(SIGNAL_COLS[p.phase % 3]);
        mTlLens.setColorAt(idx, _COL);
      });
      mTlPole.instanceMatrix.needsUpdate = true;
      mTlLens.instanceMatrix.needsUpdate = true;
      if (mTlLens.instanceColor) mTlLens.instanceColor.needsUpdate = true;
      this.group.add(mTlPole, mTlLens);
    }

    if (crosswalks.length > 0) {
      const zebraGeo = mergeParts([
        { geo: new THREE.BoxGeometry(0.55, 0.02, 2.85), x: -2.4, y: 0, z: 0 },
        { geo: new THREE.BoxGeometry(0.55, 0.02, 2.85), x: -1.2, y: 0, z: 0 },
        { geo: new THREE.BoxGeometry(0.55, 0.02, 2.85), x: 0.0, y: 0, z: 0 },
        { geo: new THREE.BoxGeometry(0.55, 0.02, 2.85), x: 1.2, y: 0, z: 0 },
        { geo: new THREE.BoxGeometry(0.55, 0.02, 2.85), x: 2.4, y: 0, z: 0 },
      ]);
      const zebraMat = new THREE.MeshStandardMaterial({ color: 0xe6e9ee, roughness: 0.82 });
      const mZebra = makeInst(zebraGeo, zebraMat, crosswalks.length);
      crosswalks.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mZebra.setMatrixAt(idx, _DUMMY.matrix);
      });
      mZebra.instanceMatrix.needsUpdate = true;
      this.group.add(mZebra);
    }

    // -----------------------------------------------------------------------
    // INSTANCED BUILD 7: 160 Sculpted Fluted Emerald-Green An Post Pillar Boxes (2 draw calls!)
    // -----------------------------------------------------------------------
    if (postboxes.length > 0) {
      const pbBodyGeo = mergeParts([
        { geo: new THREE.CylinderGeometry(0.28, 0.30, 0.14, 12), y: 0.07 },
        { geo: new THREE.CylinderGeometry(0.24, 0.25, 1.18, 12), y: 0.72 },
        { geo: new THREE.CylinderGeometry(0.28, 0.27, 0.09, 12), y: 1.33 },
        { geo: new THREE.SphereGeometry(0.26, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), y: 1.36 },
        { geo: new THREE.SphereGeometry(0.055, 6, 6), y: 1.64 },
        // Projecting Victorian mail-slot hood
        { geo: new THREE.BoxGeometry(0.26, 0.09, 0.12), y: 1.16, z: 0.24 },
      ]);
      const pbPlateGeo = new THREE.BoxGeometry(0.24, 0.32, 0.05);
      pbPlateGeo.translate(0, 0.88, 0.24);
      const pbGreenMat = new THREE.MeshStandardMaterial({ color: 0x097336, roughness: 0.30, metalness: 0.28 });
      const pbWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });

      const mBody = makeInst(pbBodyGeo, pbGreenMat, postboxes.length);
      const mPlate = makeInst(pbPlateGeo, pbWhiteMat, postboxes.length);
      postboxes.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mBody.setMatrixAt(idx, _DUMMY.matrix);
        mPlate.setMatrixAt(idx, _DUMMY.matrix);
      });
      mBody.instanceMatrix.needsUpdate = true;
      mPlate.instanceMatrix.needsUpdate = true;
      this.group.add(mBody, mPlate);
    }

    // -----------------------------------------------------------------------
    // INSTANCED BUILD 8: 170 Sculpted Dublin City Council Litter Bins (2 draw calls!)
    // -----------------------------------------------------------------------
    if (bins.length > 0) {
      const binBodyGeo = mergeParts([
        { geo: new THREE.CylinderGeometry(0.27, 0.24, 0.78, 10), y: 0.39 },
        { geo: new THREE.CylinderGeometry(0.29, 0.28, 0.14, 10), y: 0.94 },
        { geo: new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), y: 0.98 },
      ]);
      const binTrimGeo = new THREE.TorusGeometry(0.275, 0.022, 6, 12);
      binTrimGeo.rotateX(Math.PI * 0.5);
      binTrimGeo.translate(0, 0.76, 0);

      const mBin = makeInst(binBodyGeo, castIronMat, bins.length);
      const mBinTrim = makeInst(binTrimGeo, goldTrimMat, bins.length);
      bins.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mBin.setMatrixAt(idx, _DUMMY.matrix);
        mBinTrim.setMatrixAt(idx, _DUMMY.matrix);
      });
      mBin.instanceMatrix.needsUpdate = true;
      mBinTrim.instanceMatrix.needsUpdate = true;
      this.group.add(mBin, mBinTrim);
    }

    // -----------------------------------------------------------------------
    // INSTANCED BUILD 9: 160 TFI Bus Stop Poles, 260 Fluted Bollards & 120 Scrolled Pub Lanterns
    // -----------------------------------------------------------------------
    if (busStops.length > 0) {
      const poleGeo = mergeParts([
        { geo: new THREE.CylinderGeometry(0.05, 0.065, 2.85, 8), y: 1.425 },
        { geo: new THREE.BoxGeometry(0.28, 0.46, 0.08), y: 1.55, z: 0.06 },
      ]);
      const headGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.08, 12);
      headGeo.rotateX(Math.PI / 2);
      headGeo.translate(0, 2.95, 0);
      const headMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x5c4700, emissiveIntensity: 0.55, roughness: 0.30 });
      const mPole = makeInst(poleGeo, castIronMat, busStops.length);
      const mHead = makeInst(headGeo, headMat, busStops.length);
      busStops.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mPole.setMatrixAt(idx, _DUMMY.matrix);
        mHead.setMatrixAt(idx, _DUMMY.matrix);
      });
      mPole.instanceMatrix.needsUpdate = true;
      mHead.instanceMatrix.needsUpdate = true;
      this.group.add(mPole, mHead);
    }

    if (bollards.length > 0) {
      const bolGeo = mergeParts([
        { geo: new THREE.CylinderGeometry(0.088, 0.125, 0.88, 8), y: 0.44 },
        { geo: new THREE.SphereGeometry(0.09, 8, 6), y: 0.90 },
      ]);
      const bolRingGeo = new THREE.TorusGeometry(0.094, 0.015, 5, 10);
      bolRingGeo.rotateX(Math.PI * 0.5);
      bolRingGeo.translate(0, 0.76, 0);
      const mBol = makeInst(bolGeo, castIronMat, bollards.length);
      const mBolR = makeInst(bolRingGeo, brushedSteelMat, bollards.length);
      bollards.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, 0, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mBol.setMatrixAt(idx, _DUMMY.matrix);
        mBolR.setMatrixAt(idx, _DUMMY.matrix);
      });
      mBol.instanceMatrix.needsUpdate = true;
      mBolR.instanceMatrix.needsUpdate = true;
      this.group.add(mBol, mBolR);
    }

    if (lanterns.length > 0) {
      const bracketGeo = mergeParts([
        { geo: new THREE.BoxGeometry(0.06, 0.06, 0.58), y: 0.28, z: -0.22 },
        { geo: new THREE.ConeGeometry(0.26, 0.20, 6), y: 0.22, z: 0 },
      ]);
      const lanGeo = new THREE.CylinderGeometry(0.18, 0.13, 0.34, 6);
      this.lanternMat = new THREE.MeshBasicMaterial({ color: 0xffdf8e });
      const mBr = makeInst(bracketGeo, castIronMat, lanterns.length);
      const mLan = makeInst(lanGeo, this.lanternMat, lanterns.length, false);
      lanterns.forEach((p, idx) => {
        _DUMMY.position.set(p.x, p.y, p.z);
        _DUMMY.rotation.set(0, p.yaw, 0);
        _DUMMY.scale.set(1, 1, 1);
        _DUMMY.updateMatrix();
        mBr.setMatrixAt(idx, _DUMMY.matrix);
        mLan.setMatrixAt(idx, _DUMMY.matrix);
      });
      mBr.instanceMatrix.needsUpdate = true;
      mLan.instanceMatrix.needsUpdate = true;
      this.group.add(mBr, mLan);
    }
  }

  // -------------------------------------------------------------------------
  // 2. Warm Atmospheric Streetlamp & Bridge Glow Halos (1 Points Draw Call!)
  // -------------------------------------------------------------------------
  _buildAtmosphericHalos() {
    const pts = [...this.lampHaloPts];
    for (const br of (this.walkData.bridges || [])) {
      const steps = br.id.includes('great_south') ? 8 : (br.id === 'wooden_bridge' ? 6 : 3);
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const x = br.p0[0] + (br.p1[0] - br.p0[0]) * f;
        const z = br.p0[1] + (br.p1[1] - br.p0[1]) * f;
        const arch = 4 * f * (1 - f);
        const y = br.y0 + arch * (br.yCrest - br.y0) + 4.4;
        pts.push(x, y, z);
      }
    }
    for (const lm of (this.walkData.landmarks || [])) {
      pts.push(lm.pos[0], lm.pos[1] + 6.2, lm.pos[2]);
    }
    pts.push(
      -1598.8, 125.0, -1069.0,
      3074.5, 212.5, -3.6,
      3155.4, 212.8, -4.5,
      5640.0, 24.8, -212.3,
      5747.7, 23.0, -520.7
    );

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.haloMat = new THREE.PointsMaterial({
      size: 9.8,
      map: makeHaloTexture(),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.haloPoints = new THREE.Points(geo, this.haloMat);
    this.haloPoints.frustumCulled = false;
    this.group.add(this.haloPoints);
  }

  // -------------------------------------------------------------------------
  // 3. Twin 207.8m Poolbeg Chimneys Coastal Plumes (1 InstancedMesh Draw Call!)
  // -------------------------------------------------------------------------
  _buildPoolbegPlumes() {
    const stacks = [
      { x: 3074.5, y: 213.2, z: -3.6 },
      { x: 3155.4, y: 213.5, z: -4.5 },
    ];
    const perStack = 14;
    const total = stacks.length * perStack;
    const puffGeo = new THREE.IcosahedronGeometry(1.0, 1);
    this.plumeMat = new THREE.MeshBasicMaterial({
      color: 0xeaf0f8,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.plumeMesh = makeInst(puffGeo, this.plumeMat, total, false);
    this.group.add(this.plumeMesh);

    for (let si = 0; si < stacks.length; si++) {
      for (let pi = 0; pi < perStack; pi++) {
        this.plumes.push({
          idx: si * perStack + pi,
          stack: stacks[si],
          age: (pi / perStack) * 16.0,
          life: 16.0,
          wobble: pi * 0.9 + si * 2.1,
        });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 4. 24 Sculpted Animated White Dublin Swans (Grand Canal & St Stephen's Green!)
  // -------------------------------------------------------------------------
  _buildDublinSwans() {
    const swanPools = [
      { x: -1878, z: 1126, rx: 14, rz: 4.5, count: 6 },
      { x: -1580, z: 1085, rx: 16, rz: 5.0, count: 4 },
      { x: -412, z: 438, rx: 14, rz: 4.5, count: 4 },
      { x: -118, z: 68, rx: 22, rz: 36, count: 5 },
      { x: -1495, z: 192, rx: 24, rz: 16, count: 5 },
    ];
    const count = swanPools.reduce((a, p) => a + p.count, 0);
    const bodyGeo = new THREE.SphereGeometry(0.42, 8, 6);
    bodyGeo.scale(0.85, 0.62, 1.45);
    bodyGeo.translate(0, 0.22, 0);
    const neckGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.65, 6);
    neckGeo.translate(0, 0.56, -0.42);
    const beakGeo = new THREE.ConeGeometry(0.06, 0.22, 5);
    beakGeo.rotateX(-Math.PI / 2);
    beakGeo.translate(0, 0.86, -0.58);

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfdfdfd, roughness: 0.45 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    this.swanBody = makeInst(bodyGeo, whiteMat, count);
    this.swanNeck = makeInst(neckGeo, whiteMat, count);
    this.swanBeak = makeInst(beakGeo, beakMat, count);
    this.group.add(this.swanBody, this.swanNeck, this.swanBeak);

    let idx = 0;
    for (const pool of swanPools) {
      for (let i = 0; i < pool.count; i++) {
        this.swans.push({
          idx: idx++,
          cx: pool.x, cz: pool.z,
          rx: pool.rx * (0.45 + Math.random() * 0.55),
          rz: pool.rz * (0.45 + Math.random() * 0.55),
          angle: Math.random() * Math.PI * 2,
          speed: (0.14 + Math.random() * 0.12) * (i % 2 === 0 ? 1 : -1),
          bob: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 5. 10 Live Animated Waving Irish Tricolour Flags atop Iconic Landmarks!
  // -------------------------------------------------------------------------
  _buildWavingFlags() {
    const tex = makeTricolourTexture();
    const flagMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const specs = [
      { x: -1604.5, y: 27.5, z: -1025.0, s: 1.5 },
      { x: -1324.0, y: 28.5, z: 146.0, s: 1.2 },
      { x: -1129.0, y: 49.0, z: -926.5, s: 1.3 },
      { x: -1028.0, y: 31.8, z: -2382.0, s: 1.4 },
      { x: -1010.0, y: 31.8, z: -2386.0, s: 1.4 },
      { x: -992.0,  y: 31.8, z: -2390.0, s: 1.4 },
      { x: -974.0,  y: 31.8, z: -2394.0, s: 1.4 },
      { x: 1957.0,  y: 16.8, z: -2727.5, s: 1.1 },
      { x: 1958.8,  y: 16.8, z: -2727.1, s: 1.1 },
      { x: 1960.6,  y: 16.8, z: -2726.7, s: 1.1 },
    ];
    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const geo = new THREE.PlaneGeometry(3.2 * sp.s, 1.9 * sp.s, 8, 2);
      geo.translate(1.6 * sp.s, 0, 0);
      const mesh = new THREE.Mesh(geo, flagMat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.rotation.y = 0.35;
      this.group.add(mesh);
      this.flags.push({ mesh, geo, basePos: Float32Array.from(geo.attributes.position.array), phase: i * 0.85, scale: sp.s });
    }
  }

  setTimeOfDay(presetId) {
    if (this.haloMat) {
      this.haloMat.opacity = presetId === 'night' ? 0.72 : (presetId === 'golden' ? 0.38 : 0.0);
      if (this.haloPoints) this.haloPoints.visible = this.haloMat.opacity > 0.02;
    }
    if (this.lampBulbMat) {
      this.lampBulbMat.emissiveIntensity = presetId === 'night' ? 3.8 : (presetId === 'golden' ? 2.0 : 0.25);
    }
    if (this.shelterAdMat) {
      this.shelterAdMat.emissiveIntensity = presetId === 'night' ? 1.35 : (presetId === 'golden' ? 0.85 : 0.32);
    }
    if (this.plumeMat) {
      this.plumeMat.color.setHex(presetId === 'night' ? 0x9cb4d6 : (presetId === 'golden' ? 0xffdfc4 : 0xeef4fa));
      this.plumeMat.opacity = presetId === 'night' ? 0.16 : 0.24;
    }
  }

  update(dt, actorPos) {
    this.elapsed += dt;

    // 1. Twin 207.8m Poolbeg Chimneys gentle coastal vapour plumes
    const dPoolbeg = Math.hypot(actorPos.x - 3115, actorPos.z + 4);
    if (this.plumeMesh) {
      this.plumeMesh.visible = dPoolbeg < 3400.0;
      if (this.plumeMesh.visible) {
        for (let i = 0; i < this.plumes.length; i++) {
          const p = this.plumes[i];
          p.age = (p.age + dt) % p.life;
          const f = p.age / p.life;
          const x = p.stack.x + f * 78.0 + Math.sin(this.elapsed * 0.7 + p.wobble) * 3.5;
          const y = p.stack.y + f * 36.0;
          const z = p.stack.z - f * 22.0 + Math.cos(this.elapsed * 0.6 + p.wobble) * 3.0;
          const sc = (2.8 + f * 12.5) * Math.sin(Math.min(1, f * 4.5) * Math.PI * 0.5) * (1.0 - f * 0.45);
          _DUMMY.position.set(x, y, z);
          _DUMMY.rotation.set(f * 1.4, f * 2.1, 0);
          _DUMMY.scale.set(sc * 1.2, sc * 0.78, sc);
          _DUMMY.updateMatrix();
          this.plumeMesh.setMatrixAt(p.idx, _DUMMY.matrix);
        }
        this.plumeMesh.instanceMatrix.needsUpdate = true;
      }
    }

    // 2. 24 Animated Dublin Swans
    let swanDirty = false;
    for (let i = 0; i < this.swans.length; i++) {
      const sw = this.swans[i];
      sw.angle += sw.speed * dt;
      sw.bob += dt * 2.4;
      const sx = sw.cx + Math.cos(sw.angle) * sw.rx;
      const sz = sw.cz + Math.sin(sw.angle) * sw.rz;
      if ((sx - actorPos.x) ** 2 + (sz - actorPos.z) ** 2 > 340.0 * 340.0) {
        this.swanBody.setMatrixAt(sw.idx, _ZERO);
        this.swanNeck.setMatrixAt(sw.idx, _ZERO);
        this.swanBeak.setMatrixAt(sw.idx, _ZERO);
        swanDirty = true;
        continue;
      }
      const vx = -Math.sin(sw.angle) * sw.rx * sw.speed;
      const vz = Math.cos(sw.angle) * sw.rz * sw.speed;
      _DUMMY.position.set(sx, this.waterY + 0.04 + Math.sin(sw.bob) * 0.04, sz);
      _DUMMY.rotation.set(0, Math.atan2(-vx, -vz), 0);
      _DUMMY.scale.set(1, 1, 1);
      _DUMMY.updateMatrix();
      this.swanBody.setMatrixAt(sw.idx, _DUMMY.matrix);
      this.swanNeck.setMatrixAt(sw.idx, _DUMMY.matrix);
      this.swanBeak.setMatrixAt(sw.idx, _DUMMY.matrix);
      swanDirty = true;
    }
    if (swanDirty) {
      this.swanBody.instanceMatrix.needsUpdate = true;
      this.swanNeck.instanceMatrix.needsUpdate = true;
      this.swanBeak.instanceMatrix.needsUpdate = true;
    }

    // 3. Live Rippling Irish Tricolour Flags
    for (let i = 0; i < this.flags.length; i++) {
      const fl = this.flags[i];
      const dSq = (fl.mesh.position.x - actorPos.x) ** 2 + (fl.mesh.position.z - actorPos.z) ** 2;
      fl.mesh.visible = dSq < 650.0 * 650.0;
      if (!fl.mesh.visible || dSq > 480.0 * 480.0) continue;
      const pos = fl.geo.attributes.position;
      const base = fl.basePos;
      for (let v = 0; v < pos.count; v++) {
        const bx = base[v * 3];
        const by = base[v * 3 + 1];
        const frac = bx / (3.2 * fl.scale);
        const wave = Math.sin(frac * 5.2 - this.elapsed * 5.6 + fl.phase) * 0.34 * frac;
        pos.setXYZ(v, bx, by + wave * 0.12, wave);
      }
      pos.needsUpdate = true;
    }
  }
}
