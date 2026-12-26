// GPU-Instanced Authentic Dublin Road Markings, Bus/Cycle Lanes, Crosswalks & Cast-Iron Hardware (v18):
// Uses dublin_road_decals.png (2x2 RGBA atlas) with polygonOffset to prevent z-fighting (<10 draw calls total!)
import * as THREE from 'three';

const _DUMMY = new THREE.Object3D();

function makeAtlasSubPlane(w, len, u0, v0, u1, v1) {
  const g = new THREE.PlaneGeometry(w, len, 1, 1);
  g.rotateX(-Math.PI * 0.5);
  const uv = g.attributes.uv;
  // PlaneGeometry default UVs: [0,1],[1,1],[0,0],[1,0]
  for (let i = 0; i < uv.count; i++) {
    const ux = uv.getX(i);
    const uy = uv.getY(i);
    uv.setXY(i, u0 + ux * (u1 - u0), v0 + uy * (v1 - v0));
  }
  uv.needsUpdate = true;
  return g;
}

function polylineLen(pts) {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    s += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  }
  return s;
}

function sampleAtDist(pts, dist) {
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dz = pts[i + 1][1] - pts[i][1];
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

function makeInst(geo, mat, items, yOff = 0.035) {
  if (!items || items.length === 0) return null;
  const m = new THREE.InstancedMesh(geo, mat, items.length);
  m.frustumCulled = false;
  m.receiveShadow = true;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    _DUMMY.position.set(it.x, it.y + yOff, it.z);
    _DUMMY.rotation.set(0, it.yaw, 0);
    _DUMMY.scale.set(it.sx || 1, 1, it.sz || 1);
    _DUMMY.updateMatrix();
    m.setMatrixAt(i, _DUMMY.matrix);
  }
  m.instanceMatrix.needsUpdate = true;
  return m;
}

export class DublinRoadDetails {
  constructor(scene, walkData, physics, maxAnisotropy = 8) {
    this.scene = scene;
    this.walkData = walkData;
    this.physics = physics;
    this.group = new THREE.Group();
    this.group.name = 'DublinRoadMarkings';
    this.scene.add(this.group);

    this._build(maxAnisotropy);
  }

  _isDryRoad(x, z) {
    if (!this.physics) return true;
    if (this.physics.isOnWaterNotBridge(x, z)) return false;
    if (this.physics.isPointInsideBuilding(x, (this.walkData.ground_y || 4.68) + 0.8, z, 0.4)) return false;
    return true;
  }

  _build(maxAnisotropy) {
    const texLoader = new THREE.TextureLoader();
    const atlasTex = texLoader.load('./assets/textures/street/dublin_road_decals.png');
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.anisotropy = maxAnisotropy;

    const decalMat = new THREE.MeshStandardMaterial({
      map: atlasTex,
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.84,
      metalness: 0.05,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const whitePaintMat = new THREE.MeshStandardMaterial({
      color: 0xe6e8eb, roughness: 0.82,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const yellowPaintMat = new THREE.MeshStandardMaterial({
      color: 0xf2c21a, roughness: 0.78,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const drainMat = new THREE.MeshStandardMaterial({
      color: 0x2a2f36, roughness: 0.55, metalness: 0.78,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });

    const busLanes = [];
    const cycleLanes = [];
    const slowArrows = [];
    const manholes = [];
    const drains = [];
    const dashes = [];
    const yellowLines = [];
    const zebras = [];

    const busPaths = this.walkData.bus_paths || [];
    const carPaths = this.walkData.car_paths || [];
    const npcPaths = this.walkData.npc_paths || [];

    const seenCell = new Set();
    const claim = (x, z, cell) => {
      const k = `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
      if (seenCell.has(k)) return false;
      if (!this._isDryRoad(x, z)) return false;
      seenCell.add(k);
      return true;
    };

    // 1. All 27 Bus Routes: Red-tinted BUS LANE patches, Zebra Crosswalks & Cycle Lanes
    for (let i = 0; i < busPaths.length; i++) {
      const pts = busPaths[i];
      const len = polylineLen(pts);
      if (len < 25) continue;
      for (let d = 18; d < len - 18 && busLanes.length < 220; d += 58) {
        const s = sampleAtDist(pts, d);
        if (!s) continue;
        const bx = s.x - s.tz * 2.1;
        const bz = s.z + s.tx * 2.1;
        if (claim(bx, bz, 18)) {
          busLanes.push({ x: bx, y: this.physics.getSurfaceY(bx, bz, false), z: bz, yaw: Math.atan2(-s.tx, -s.tz) });
        }
      }
      // Emerald cycle lane strip opposite bus lane
      for (let d = 28; d < len - 20 && cycleLanes.length < 240; d += 50) {
        const s = sampleAtDist(pts, d);
        if (!s) continue;
        const cx = s.x + s.tz * 3.05;
        const cz = s.z - s.tx * 3.05;
        if (claim(cx, cz, 16)) {
          cycleLanes.push({ x: cx, y: this.physics.getSurfaceY(cx, cz, false), z: cz, yaw: Math.atan2(-s.tx, -s.tz) });
        }
      }
      // Zebra crosswalks near route segments
      for (const f of [0.18, 0.52, 0.84]) {
        if (zebras.length >= 96) break;
        const s = sampleAtDist(pts, len * f);
        if (s && this._isDryRoad(s.x, s.z)) {
          zebras.push({ x: s.x, y: this.physics.getSurfaceY(s.x, s.z, false), z: s.z, yaw: Math.atan2(-s.tx, -s.tz) });
        }
      }
    }

    // 2. All 34 Car Paths: Dashed White Centerlines, Double-Yellow Kerb Lines, SLOW Arrows, Manholes & Drains!
    for (let i = 0; i < carPaths.length; i++) {
      const pts = carPaths[i];
      const len = polylineLen(pts);
      if (len < 16) continue;
      const yawStep = 14.0;
      for (let d = 8; d < len - 8; d += yawStep) {
        const s = sampleAtDist(pts, d);
        if (!s) continue;
        const yaw = Math.atan2(-s.tx, -s.tz);
        if (dashes.length < 1100 && this._isDryRoad(s.x, s.z)) {
          dashes.push({ x: s.x, y: this.physics.getSurfaceY(s.x, s.z, false), z: s.z, yaw });
        }
        // Solid double-yellow kerbside parking restrictions on both sides!
        if (yellowLines.length < 950 && Math.floor(d / yawStep) % 2 === 0) {
          for (const sgn of [-1, 1]) {
            const yx = s.x + s.tz * (sgn * 3.45);
            const yz = s.z - s.tx * (sgn * 3.45);
            if (this._isDryRoad(yx, yz)) {
              yellowLines.push({ x: yx, y: this.physics.getSurfaceY(yx, yz, false), z: yz, yaw });
            }
          }
        }
        // SLOW + forward arrow markings
        if (slowArrows.length < 180 && Math.floor(d / yawStep) % 5 === 2) {
          const ax = s.x + s.tz * 1.45;
          const az = s.z - s.tx * 1.45;
          if (claim(ax, az, 26)) {
            slowArrows.push({ x: ax, y: this.physics.getSurfaceY(ax, az, false), z: az, yaw });
          }
        }
        // Cast-iron Dublin manhole covers & kerbside storm drain grates
        if (manholes.length < 280 && Math.floor(d / yawStep) % 3 === 0) {
          const mx = s.x + s.tz * ((i % 2 === 0 ? 1 : -1) * 0.9);
          const mz = s.z - s.tx * ((i % 2 === 0 ? 1 : -1) * 0.9);
          if (this._isDryRoad(mx, mz)) {
            manholes.push({ x: mx, y: this.physics.getSurfaceY(mx, mz, false), z: mz, yaw: d * 0.3 });
          }
        }
        if (drains.length < 280 && Math.floor(d / yawStep) % 3 === 1) {
          const sgn = (i % 2 === 0 ? 1 : -1);
          const gx = s.x + s.tz * (sgn * 3.15);
          const gz = s.z - s.tx * (sgn * 3.15);
          if (this._isDryRoad(gx, gz)) {
            drains.push({ x: gx, y: this.physics.getSurfaceY(gx, gz, false), z: gz, yaw });
          }
        }
      }
    }

    // 3. Coastal & Canal Walkways: extra emerald Cycle Lanes & manholes along npc_paths near quays/Clontarf!
    for (let i = 0; i < npcPaths.length && cycleLanes.length < 320; i++) {
      const pts = npcPaths[i];
      const len = polylineLen(pts);
      if (len < 30) continue;
      for (let d = 20; d < len - 18 && manholes.length < 340; d += 55) {
        const s = sampleAtDist(pts, d);
        if (s && this._isDryRoad(s.x, s.z)) {
          manholes.push({ x: s.x, y: this.physics.getSurfaceY(s.x, s.z, false), z: s.z, yaw: i * 0.7 });
        }
      }
    }

    // Build GPU-Instanced Decal Meshes (exact PIL row->UV mapping: row0 top v=0.5..1.0, row1 bot v=0.0..0.5)
    const busGeo = makeAtlasSubPlane(2.75, 6.4, 0.015, 0.515, 0.485, 0.985);
    const cycGeo = makeAtlasSubPlane(1.70, 5.0, 0.515, 0.515, 0.985, 0.985);
    const slowGeo = makeAtlasSubPlane(1.90, 4.6, 0.015, 0.015, 0.485, 0.485);
    const mhGeo = makeAtlasSubPlane(0.92, 0.92, 0.515, 0.015, 0.985, 0.485);

    const dashGeo = new THREE.PlaneGeometry(0.16, 3.2);
    dashGeo.rotateX(-Math.PI * 0.5);

    // Sleek double-yellow line geometry (2 parallel 9cm bands!)
    const yelPos = [];
    const yelNrm = [];
    for (const ox of [-0.11, 0.11]) {
      const g = new THREE.PlaneGeometry(0.09, 13.8).toNonIndexed();
      g.rotateX(-Math.PI * 0.5);
      g.translate(ox, 0, 0);
      for (const v of g.attributes.position.array) yelPos.push(v);
      for (const v of g.attributes.normal.array) yelNrm.push(v);
      g.dispose();
    }
    const yelGeo = new THREE.BufferGeometry();
    yelGeo.setAttribute('position', new THREE.Float32BufferAttribute(yelPos, 3));
    yelGeo.setAttribute('normal', new THREE.Float32BufferAttribute(yelNrm, 3));

    // Zebra crosswalk geometry (6 crisp painted bars!)
    const zbPos = [];
    const zbNrm = [];
    for (let k = 0; k < 6; k++) {
      const g = new THREE.PlaneGeometry(0.54, 2.9).toNonIndexed();
      g.rotateX(-Math.PI * 0.5);
      g.translate((k - 2.5) * 1.08, 0, 0);
      for (const v of g.attributes.position.array) zbPos.push(v);
      for (const v of g.attributes.normal.array) zbNrm.push(v);
      g.dispose();
    }
    const zbGeo = new THREE.BufferGeometry();
    zbGeo.setAttribute('position', new THREE.Float32BufferAttribute(zbPos, 3));
    zbGeo.setAttribute('normal', new THREE.Float32BufferAttribute(zbNrm, 3));

    const drainGeo = new THREE.PlaneGeometry(0.46, 0.72);
    drainGeo.rotateX(-Math.PI * 0.5);

    const added = [
      makeInst(busGeo, decalMat, busLanes, 0.045),
      makeInst(cycGeo, decalMat, cycleLanes, 0.042),
      makeInst(slowGeo, decalMat, slowArrows, 0.040),
      makeInst(mhGeo, decalMat, manholes, 0.036),
      makeInst(dashGeo, whitePaintMat, dashes, 0.038),
      makeInst(yelGeo, yellowPaintMat, yellowLines, 0.038),
      makeInst(zbGeo, whitePaintMat, zebras, 0.044),
      makeInst(drainGeo, drainMat, drains, 0.035),
    ];
    for (const m of added) if (m) this.group.add(m);
  }
}
