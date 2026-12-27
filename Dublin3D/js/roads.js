// Dublin 3D v19 — Unified Google-Maps-SSOT Roads, Sidewalks, Markings, Void-Hole Fill & Cast-Iron Hardware!
// Loads:
//   - ./assets/models/dublin_roads_ssot.glb (Shapely boolean-unioned asphalt, clean corner sidewalks,
//     cobbles, double-yellow lines clipped out of intersections, dashed white centerlines on two-way roads,
//     red BUS LANEs, verified Google Maps Cycling Layer green lanes & zebra crossings!)
//   - ./assets/models/dublin_void_fill.glb (seals ALL 4 uncovered tile void holes with ground slab,
//     park lawns & real extruded OSM Dublin buildings!)
// Plus GPU-instanced DUBLIN cast-iron manhole covers & storm drain grates (zero overlapping painted lines!).
import * as THREE from 'three';

const _DUMMY = new THREE.Object3D();

function makeAtlasSubPlane(w, len, u0, v0, u1, v1) {
  const g = new THREE.PlaneGeometry(w, len, 1, 1);
  g.rotateX(-Math.PI * 0.5);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  }
  uv.needsUpdate = true;
  return g;
}

function polylineLen(pts) {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) s += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  return s;
}

function sampleAtDist(pts, dist) {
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

function makeInst(geo, mat, items, yOff = 0.095) {
  if (!items || items.length === 0) return null;
  const m = new THREE.InstancedMesh(geo, mat, items.length);
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.receiveShadow = true;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    _DUMMY.position.set(it.x, it.y + yOff, it.z);
    _DUMMY.rotation.set(0, it.yaw, 0);
    _DUMMY.scale.set(1, 1, 1);
    _DUMMY.updateMatrix();
    m.setMatrixAt(i, _DUMMY.matrix);
  }
  m.instanceMatrix.needsUpdate = true;
  return m;
}

export class DublinRoadDetails {
  constructor(scene, walkData, physics, maxAnisotropy = 8, roadNet = null) {
    this.scene = scene;
    this.walkData = walkData;
    this.physics = physics;
    this.roadNet = roadNet;
    this.group = new THREE.Group();
    this.group.name = 'DublinRoadsSSOT';
    this.scene.add(this.group);
    this._cullChunks = [];
    this._hardwareMeshes = [];
    this._lastCullTs = 0;

    this._buildHardware(maxAnisotropy);
  }

  _isDryRoad(x, z) {
    if (!this.physics) return true;
    if (this.physics.isOnWaterNotBridge(x, z)) return false;
    return true;
  }

  /** Load unified Shapely boolean-clean SSOT road network + 4 void-hole fills in parallel! */
  loadSSOT(loader, maxAnisotropy = 8, enhanceFn = null) {
    const loadGLB = (url) => new Promise((res) => {
      loader.load(url, (g) => res(g), undefined, (err) => { console.warn('SSOT GLB warn:', url, err); res(null); });
    });
    return Promise.all([
      loadGLB('./assets/models/dublin_roads_ssot.glb?v=33'),
      loadGLB('./assets/models/dublin_void_fill.glb?v=33'),
      loadGLB('./assets/models/dublin_roads_v34_exp.glb?v=34'),
      loadGLB('./assets/models/dublin_roads_v35_exp.glb?v=35'),
    ]).then(([roadsG, voidsG, expRoadsG, expRoadsV35G]) => {

    const prepMesh = (root, castShadow) => {
      root.traverse((ch) => {
        if (!ch.isMesh) return;
        ch.castShadow = castShadow;
        ch.receiveShadow = true;
        ch.frustumCulled = true;
        ch.matrixAutoUpdate = false;
        ch.updateMatrix();
        const m = ch.material;
        if (m) {
          for (const tk of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) {
            if (m[tk]) {
              m[tk].anisotropy = maxAnisotropy;
              m[tk].wrapS = THREE.RepeatWrapping;
              m[tk].wrapT = THREE.RepeatWrapping;
            }
          }
          const mn = (m.name || '').toLowerCase();
          if (mn.includes('bridge_glass')) {
            m.transparent = true;
            m.opacity = 0.34;
            m.roughness = 0.06;
            m.metalness = 0.16;
            m.depthWrite = false;
            m.envMapIntensity = 1.65;
            m.side = THREE.DoubleSide;
          } else if (mn.includes('bridge_aludeck')) {
            m.metalness = 0.16;
            m.roughness = 0.42;
            m.color.setHex(0xeef2f6);
            m.envMapIntensity = 1.25;
            m.side = THREE.FrontSide;
          } else if (mn.includes('bridge_brushedalu')) {
            m.metalness = 0.24;
            m.roughness = 0.34;
            m.color.setHex(0xe6ecf0);
            m.envMapIntensity = 1.35;
            m.side = THREE.FrontSide;
          } else if (mn.includes('bridge_mural')) {
            m.roughness = 0.84;
            m.metalness = 0.0;
            m.emissive.setHex(0x202020);
            m.emissiveMap = m.map || null;
            m.emissiveIntensity = 0.28;
            m.side = THREE.FrontSide;
          } else if (mn.includes('yellow') || mn.includes('white') || mn.includes('buslane') || mn.includes('cycle') || mn.includes('r08') || mn.includes('r15')) {
            m.polygonOffset = true;
            m.polygonOffsetFactor = -2;
            m.polygonOffsetUnits = -2;
            m.side = THREE.FrontSide;
          } else if (mn.includes('ssot_ped_') || mn.includes('sidewalk') || mn.includes('cobble')) {
            m.polygonOffset = true;
            m.polygonOffsetFactor = -1;
            m.polygonOffsetUnits = -1;
            m.side = THREE.FrontSide;
          } else if (mn.includes('docklands') && !mn.includes('road') && !mn.includes('ped')) {
            m.roughness = 0.20;
            m.metalness = 0.55;
            m.side = THREE.FrontSide;
          } else {
            m.side = THREE.FrontSide;
          }
          if (enhanceFn) enhanceFn(m, ch.name || '');
        }
      });
    };

    if (roadsG) {
      prepMesh(roadsG.scene, false);
      roadsG.scene.updateMatrixWorld(true);
      const tmpBox = new THREE.Box3();
      const tmpC = new THREE.Vector3();
      const tmpS = new THREE.Vector3();
      roadsG.scene.traverse((ch) => {
        if (!ch.isMesh) return;
        const nm = (ch.name || '').toLowerCase();
        if (nm.includes('bridges3d_glass')) {
          ch.castShadow = false;
          ch.renderOrder = 2;
          return;
        }
        if (nm.includes('bridges3d')) {
          ch.castShadow = true;
          return;
        }
        if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox();
        tmpBox.copy(ch.geometry.boundingBox).applyMatrix4(ch.matrixWorld);
        tmpBox.getCenter(tmpC);
        tmpBox.getSize(tmpS);
        const rad = tmpS.length() * 0.5;
        let tier = 'road';
        if (nm.includes('yellow') || nm.includes('white')) tier = 'marking';
        else if (nm.includes('buslane') || nm.includes('cycle')) tier = 'lane';
        else if (nm.includes('ped_')) tier = 'ped';
        this._cullChunks.push({ mesh: ch, cx: tmpC.x, cz: tmpC.z, rad, tier });
      });
      this.group.add(roadsG.scene);
    }
    if (voidsG) {
      prepMesh(voidsG.scene, false);
      voidsG.scene.updateMatrixWorld(true);
      const tmpBox = new THREE.Box3();
      const tmpC = new THREE.Vector3();
      const tmpS = new THREE.Vector3();
      voidsG.scene.traverse((ch) => {
        if (!ch.isMesh) return;
        const nm = (ch.name || '').toLowerCase();
        if (nm.includes('buildings')) ch.castShadow = true;
        if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox();
        tmpBox.copy(ch.geometry.boundingBox).applyMatrix4(ch.matrixWorld);
        tmpBox.getCenter(tmpC);
        tmpBox.getSize(tmpS);
        this._cullChunks.push({ mesh: ch, cx: tmpC.x, cz: tmpC.z, rad: tmpS.length() * 0.5, tier: 'void' });
      });
      this.group.add(voidsG.scene);
    }
    for (const expG of [expRoadsG, expRoadsV35G]) {
      if (!expG) continue;
      prepMesh(expG.scene, false);
      expG.scene.updateMatrixWorld(true);
      const tmpBox = new THREE.Box3();
      const tmpC = new THREE.Vector3();
      const tmpS = new THREE.Vector3();
      expG.scene.traverse((ch) => {
        if (!ch.isMesh) return;
        const nm = (ch.name || '').toLowerCase();
        if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox();
        tmpBox.copy(ch.geometry.boundingBox).applyMatrix4(ch.matrixWorld);
        tmpBox.getCenter(tmpC);
        tmpBox.getSize(tmpS);
        const tier = nm.includes('ped') || nm.includes('p13') || nm.includes('p15') ? 'ped' : (nm.includes('cyc') ? 'lane' : 'road');
        this._cullChunks.push({ mesh: ch, cx: tmpC.x, cz: tmpC.z, rad: tmpS.length() * 0.5, tier });
      });
      this.group.add(expG.scene);
    }
    });
  }

  _buildHardware(maxAnisotropy) {
    // Only crisp cast-iron DUBLIN manhole covers & storm drain grates (no duplicate painted lines!)
    const texLoader = new THREE.TextureLoader();
    const atlasTex = texLoader.load('./assets/textures/street/dublin_road_decals.png');
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.anisotropy = maxAnisotropy;

    const decalMat = new THREE.MeshStandardMaterial({
      map: atlasTex, transparent: true, alphaTest: 0.10, roughness: 0.65, metalness: 0.45,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    });
    const drainMat = new THREE.MeshStandardMaterial({
      color: 0x262b32, roughness: 0.55, metalness: 0.78,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    });

    const carList = this.roadNet && this.roadNet.car_paths
      ? this.roadNet.car_paths.map((c) => c.pts)
      : (this.walkData.car_paths || []);

    const manholes = [];
    const drains = [];
    const gY = this.walkData.ground_y || 4.68;

    for (let i = 0; i < carList.length; i++) {
      const pts = carList[i];
      if (!pts || pts.length < 2) continue;
      const len = polylineLen(pts);
      if (len < 22) continue;
      for (let d = 14; d < len - 14; d += 34) {
        const s = sampleAtDist(pts, d);
        if (!s) continue;
        const yaw = Math.atan2(-s.tx, -s.tz);
        if (manholes.length < 420 && this._isDryRoad(s.x, s.z)) {
          manholes.push({ x: s.x + s.tz * 0.8, y: gY, z: s.z - s.tx * 0.8, yaw: d * 0.3 });
        }
        if (drains.length < 420) {
          const sgn = i % 2 === 0 ? 1 : -1;
          const gx = s.x + s.tz * (sgn * 3.1), gz = s.z - s.tx * (sgn * 3.1);
          if (this._isDryRoad(gx, gz)) drains.push({ x: gx, y: gY, z: gz, yaw });
        }
      }
    }

    const mhGeo = makeAtlasSubPlane(0.92, 0.92, 0.515, 0.015, 0.985, 0.485);
    const drainGeo = new THREE.PlaneGeometry(0.46, 0.72);
    drainGeo.rotateX(-Math.PI * 0.5);

    const m1 = makeInst(mhGeo, decalMat, manholes, 0.112);
    const m2 = makeInst(drainGeo, drainMat, drains, 0.110);
    if (m1) { this.group.add(m1); this._hardwareMeshes.push(m1); }
    if (m2) { this.group.add(m2); this._hardwareMeshes.push(m2); }
  }

  /** Fog-horizon + Frustum + Hi-Z Occlusion culling for all 40 road/footpath/marking/void chunks. */
  update(actorPos, cameraY = 20.0, isTitleMenu = false, occluder = null) {
    const now = performance.now();
    if (!occluder && this._lastMenuMode === isTitleMenu && now - this._lastCullTs < 140) return;
    if (occluder && this._lastMenuMode === isTitleMenu && now - this._lastCullTs < 60) return;
    this._lastCullTs = now;
    this._lastMenuMode = isTitleMenu;

    const showHw = cameraY <= 68.0;
    for (let i = 0; i < this._hardwareMeshes.length; i++) this._hardwareMeshes[i].visible = showHw;

    const markD = isTitleMenu ? 360.0 : (580.0 + cameraY * 2.2);
    const laneD = isTitleMenu ? 450.0 : (820.0 + cameraY * 3.0);
    const pedD  = isTitleMenu ? 480.0 : (760.0 + cameraY * 4.5);
    const roadD = isTitleMenu ? 680.0 : (1150.0 + cameraY * 6.0);
    const voidD = isTitleMenu ? 720.0 : (1250.0 + cameraY * 6.0);
    const ax = actorPos.x, az = actorPos.z;
    for (let i = 0; i < this._cullChunks.length; i++) {
      const ch = this._cullChunks[i];
      const d = Math.hypot(ch.cx - ax, ch.cz - az) - ch.rad;
      let lim = roadD;
      if (ch.tier === 'marking') lim = markD;
      else if (ch.tier === 'lane') lim = laneD;
      else if (ch.tier === 'ped') lim = pedD;
      else if (ch.tier === 'void') lim = voidD;
      let vis = d <= lim;
      if (vis && occluder && d > 35.0) {
        vis = occluder.isSphereVisible(ch.cx, 5.2, ch.cz, ch.rad);
      }
      ch.mesh.visible = vis;
    }
  }
}
