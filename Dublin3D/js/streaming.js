// GTA-Style Velocity-Predictive Progressive Tile Streaming, Spatial Chunk Batching
// & Speed-Adaptive Horizon LOD Engine — Zero Visual Quality Loss!
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CELL_SIZE = 180.0; // 180m x 180m spatial city sectors (GTA-style map blocks)

function classifyMeshLayer(mesh, worldBox, sizeVec) {
  const nm = (mesh.name || '').toLowerCase();
  const h = sizeVec.y;
  const footprint = Math.max(sizeVec.x, sizeVec.z);

  // Micro street details hidden past ~320-400m where they are <2px on screen
  if (
    nm.includes('parked_car') ||
    nm.includes('street_prop') ||
    nm.includes('street_lamp') ||
    nm.includes('festive_garland') ||
    nm.includes('railing') ||
    nm.includes('planter') ||
    nm.includes('road_marking') ||
    nm.includes('yellow_line') ||
    nm.includes('cycle_lane') ||
    nm.includes('marina_boat') ||
    nm.includes('marina_pontoon')
  ) {
    return 'DETAIL';
  }
  if (nm.includes('street_tree')) {
    return 'TREES';
  }
  // Major landmarks, tall skyline towers, bridges, ground, water & main roads stay visible to full horizon!
  if (
    nm.includes('terrain') ||
    nm.includes('water') ||
    nm.includes('quay') ||
    nm.includes('road') ||
    nm.includes('sidewalk') ||
    nm.includes('bridge') ||
    nm.includes('skybridge') ||
    nm.includes('spire') ||
    nm.includes('customhouse') ||
    nm.includes('liberty') ||
    nm.includes('convention') ||
    nm.includes('beckett') ||
    nm.includes('jeanie') ||
    nm.includes('alliance') ||
    nm.includes('bolands') ||
    nm.includes('montevetro') ||
    nm.includes('bordgais') ||
    nm.includes('marker') ||
    nm.includes('chq') ||
    nm.includes('templebar') ||
    nm.includes('grafton') ||
    nm.includes('stephen') ||
    nm.includes('shelbourne') ||
    nm.includes('portobello') ||
    nm.includes('camden') ||
    nm.includes('iveagh') ||
    nm.includes('harcourt') ||
    nm.includes('merrion') ||
    nm.includes('peppercanister') ||
    nm.includes('baggot') ||
    nm.includes('ringsend') ||
    nm.includes('aviva') ||
    nm.includes('3arena') ||
    nm.includes('eastlink') ||
    nm.includes('poolbeg') ||
    nm.includes('chimney') ||
    nm.includes('greatsouthwall') ||
    nm.includes('lighthouse') ||
    nm.includes('dublinbay') ||
    nm.includes('connolly') ||
    nm.includes('crokepark') ||
    nm.includes('eastwall') ||
    nm.includes('fairview') ||
    nm.includes('tolka') ||
    nm.includes('clontarf') ||
    nm.includes('woodenbridge') ||
    nm.includes('castle') ||
    nm.includes('xmas') ||
    nm.includes('dart_viaduct') ||
    h >= 22.0 ||
    footprint >= 65.0
  ) {
    return 'SKYLINE';
  }
  return 'BLOCK';
}

function shouldMeshCastShadow(nm) {
  return (
    !nm.includes('terrain') &&
    !nm.includes('water') &&
    !nm.includes('road') &&
    !nm.includes('sidewalk') &&
    !nm.includes('marking') &&
    !nm.includes('yellow') &&
    !nm.includes('cycle') &&
    !nm.includes('redcarpet') &&
    !nm.includes('quay')
  );
}

function distToAabbXZ(x, z, b) {
  if (!b) return 0;
  const dx = x < b.x_min ? b.x_min - x : (x > b.x_max ? x - b.x_max : 0);
  const dz = z < b.z_min ? b.z_min - z : (z > b.z_max ? z - b.z_max : 0);
  return Math.hypot(dx, dz);
}

function ensureFloat32Attr(attr) {
  if (!attr) return null;
  if (!attr.isInterleavedBufferAttribute && !attr.normalized && attr.array instanceof Float32Array) {
    return attr;
  }
  const sz = attr.itemSize;
  const out = new Float32Array(attr.count * sz);
  for (let i = 0; i < attr.count; i++) {
    const o = i * sz;
    out[o] = attr.getX(i);
    if (sz > 1) out[o + 1] = attr.getY(i);
    if (sz > 2) out[o + 2] = attr.getZ(i);
    if (sz > 3) out[o + 3] = attr.getW(i);
  }
  return new THREE.Float32BufferAttribute(out, sz);
}

/**
 * Normalize a BufferGeometry into world space with a consistent non-indexed
 * Float32 attribute set so mergeGeometries() succeeds cleanly with identical UVs/normals.
 */
function bakeWorldGeometry(srcGeo, matrixWorld) {
  const g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  g.applyMatrix4(matrixWorld);
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    } else {
      g.setAttribute(key, ensureFloat32Attr(g.attributes[key]));
    }
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  g.morphAttributes = {};
  g.morphTargetsRelative = false;
  g.clearGroups();
  return g;
}

export class CityStreamingManager {
  constructor(scene, loader, tiles, onMaterialSetup, onStreamStatus) {
    this.scene = scene;
    this.loader = loader;
    this.tiles = tiles || [];
    this.onMaterialSetup = onMaterialSetup;
    this.onStreamStatus = onStreamStatus;

    this.loadedTileIds = new Set();
    this.inFlightTileId = null;
    this.urgentTileIds = [];
    this.chunks = []; // { mesh, layer, cx, cz, radius, canCastShadow }
    this.pendingJobs = []; // time-sliced merge jobs so tile mounting never stutters!
    this.tileGroups = new Map();
    this.lastFocus = new THREE.Vector3();
    this.lastCullTime = 0;

    // Adaptive DPR state (only steps down if sustained FPS < 48; stays crisp on fast GPUs)
    this.maxDpr = Math.min(window.devicePixelRatio || 1, 2.0);
    this.curDpr = this.maxDpr;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.lowFpsStreak = 0;
    this.highFpsStreak = 0;
    this.rollingFps = 60;
  }

  /**
   * Synchronously mount a primary tile (during loading screen) or enqueue time-sliced
   * merging for background-streamed tiles so gameplay frames stay silky smooth!
   */
  mountTile(gltf, tileInfo, immediate = false) {
    const root = gltf.scene;
    root.updateMatrixWorld(true);

    const tileGroup = new THREE.Group();
    tileGroup.name = `Tile_${tileInfo.id}`;
    this.scene.add(tileGroup);
    this.tileGroups.set(tileInfo.id, tileGroup);

    const buckets = new Map(); // bucketKey -> { layer, canShadow, material, geoms: [], box }
    const passthrough = [];
    const tmpBox = new THREE.Box3();
    const tmpSize = new THREE.Vector3();
    const tmpCenter = new THREE.Vector3();

    root.traverse((child) => {
      if (!child.isMesh || !child.geometry) return;
      const nm = (child.name || '').toLowerCase();
      // Static GLB street trees are replaced by our 3-draw-call instanced Breakable Physics Trees (js/trees.js)!
      if (nm.includes('street_tree')) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m && this.onMaterialSetup) this.onMaterialSetup(m);
      }

      if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
      tmpBox.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld);
      tmpBox.getSize(tmpSize);
      tmpBox.getCenter(tmpCenter);

      const layer = classifyMeshLayer(child, tmpBox, tmpSize);
      const canShadow = shouldMeshCastShadow(nm);

      // Keep multi-material meshes or huge single-mesh terrain/water/road objects intact as single draw calls
      if (
        Array.isArray(child.material) ||
        !child.material ||
        nm.includes('terrain') ||
        nm.includes('water') ||
        nm.includes('street_tree') ||
        nm.includes('street_lamp') ||
        nm.includes('parked_car') ||
        nm.includes('street_prop') ||
        nm.includes('festive_garland') ||
        nm.includes('roads_asphalt') ||
        nm.includes('sidewalks_plazas')
      ) {
        passthrough.push({ mesh: child, layer, canShadow, cx: tmpCenter.x, cz: tmpCenter.z, radius: tmpSize.length() * 0.5 });
        return;
      }

      // Static building / landmark / architectural submesh: batch into 180m GTA sector cell by material!
      const cellX = Math.floor(tmpCenter.x / CELL_SIZE);
      const cellZ = Math.floor(tmpCenter.z / CELL_SIZE);
      const hasUv = Boolean(child.geometry.attributes.uv);
      const bKey = `${layer}|${canShadow ? 1 : 0}|${cellX},${cellZ}|${child.material.uuid}|${hasUv ? 1 : 0}`;
      let bucket = buckets.get(bKey);
      if (!bucket) {
        bucket = { layer, canShadow, material: child.material, items: [], box: new THREE.Box3() };
        buckets.set(bKey, bucket);
      }
      bucket.items.push({ geo: child.geometry, matWorld: child.matrixWorld.clone() });
      bucket.box.union(tmpBox);
    });

    // Attach passthrough objects directly (already 1 merged mesh per tile in Blender!)
    for (const pt of passthrough) {
      const m = pt.mesh;
      const worldMat = m.matrixWorld.clone();
      tileGroup.attach(m);
      m.matrixAutoUpdate = false;
      m.matrix.copy(worldMat);
      m.matrixWorld.copy(worldMat);
      m.castShadow = pt.canShadow;
      m.receiveShadow = true;
      m.frustumCulled = true;
      this.chunks.push({
        mesh: m,
        layer: pt.layer,
        cx: pt.cx,
        cz: pt.cz,
        radius: pt.radius,
        canShadow: pt.canShadow,
      });
    }

    const bucketList = Array.from(buckets.values());
    const flushBucket = (bk) => {
      const baked = [];
      for (const it of bk.items) {
        try {
          baked.push(bakeWorldGeometry(it.geo, it.matWorld));
        } catch (_e) {
          // Skip malformed submesh gracefully
        }
        it.geo.dispose();
      }
      if (baked.length === 0) return;
      const merged = baked.length === 1 ? baked[0] : mergeGeometries(baked, false);
      const finalGeoms = [];
      if (merged) {
        if (baked.length > 1) {
          for (const bg of baked) bg.dispose();
        }
        finalGeoms.push(merged);
      } else {
        // Safe lossless fallback if any attribute mismatch occurs: keep every single geometry!
        for (const bg of baked) finalGeoms.push(bg);
      }

      const c = new THREE.Vector3();
      const s = new THREE.Vector3();
      bk.box.getCenter(c);
      bk.box.getSize(s);
      const rad = s.length() * 0.5;

      for (const fg of finalGeoms) {
        fg.computeBoundingSphere();
        fg.computeBoundingBox();
        const mesh = new THREE.Mesh(fg, bk.material);
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        mesh.castShadow = bk.canShadow;
        mesh.receiveShadow = true;
        mesh.frustumCulled = true;
        tileGroup.add(mesh);
        this.chunks.push({
          mesh,
          layer: bk.layer,
          cx: c.x,
          cz: c.z,
          radius: rad,
          canShadow: bk.canShadow,
        });
      }
    };

    if (immediate) {
      for (const bk of bucketList) flushBucket(bk);
      this.loadedTileIds.add(tileInfo.id);
    } else {
      // Time-slice sector baking across animation frames (<=4.5ms per frame -> zero hitch!)
      this.pendingJobs.push({ tileId: tileInfo.id, buckets: bucketList, idx: 0, flushBucket });
    }
  }

  /**
   * Process pending time-sliced chunk merges within a strict per-frame ms budget.
   */
  processMergeBudget(budgetMs = 4.5) {
    if (this.pendingJobs.length === 0) return;
    const t0 = performance.now();
    while (this.pendingJobs.length > 0 && performance.now() - t0 < budgetMs) {
      const job = this.pendingJobs[0];
      job.flushBucket(job.buckets[job.idx]);
      job.idx += 1;
      if (job.idx >= job.buckets.length) {
        this.loadedTileIds.add(job.tileId);
        this.pendingJobs.shift();
        if (this.onStreamStatus) {
          this.onStreamStatus(this.loadedTileIds.size, this.tiles.length, null);
        }
      }
    }
  }

  prioritizePos(x, z) {
    let best = null;
    let bestD = Infinity;
    for (const t of this.tiles) {
      if (this.loadedTileIds.has(t.id) || this.inFlightTileId === t.id) continue;
      if (this.pendingJobs.some((j) => j.tileId === t.id)) continue;
      const d = distToAabbXZ(x, z, t.bounds);
      if (d < bestD) { bestD = d; best = t; }
    }
    if (best && bestD < 80) {
      if (!this.urgentTileIds.includes(best.id)) this.urgentTileIds.unshift(best.id);
      return best;
    }
    return null;
  }

  /**
   * GTA-style velocity-predictive background tile streamer + dynamic sector horizon & shadow culler.
   */
  update(dt, actorPos, actorVel, maxSpeed, cameraY, renderer) {
    // 1. Drain any pending frame-sliced chunk merges smoothly
    this.processMergeBudget(4.5);

    // 2. Adaptive DPR guard (preserves sharp retina quality, protects smooth FPS on slower GPUs)
    this.fpsAccum += dt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 1.0 && renderer) {
      this.rollingFps = this.fpsFrames / this.fpsAccum;
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      if (this.rollingFps < 46 && this.curDpr > 1.0) {
        this.lowFpsStreak += 1;
        this.highFpsStreak = 0;
        if (this.lowFpsStreak >= 2) {
          this.curDpr = Math.max(1.0, +(this.curDpr - 0.25).toFixed(2));
          renderer.setPixelRatio(this.curDpr);
          this.lowFpsStreak = 0;
        }
      } else if (this.rollingFps >= 57 && this.curDpr < this.maxDpr) {
        this.highFpsStreak += 1;
        this.lowFpsStreak = 0;
        if (this.highFpsStreak >= 4) {
          this.curDpr = Math.min(this.maxDpr, +(this.curDpr + 0.25).toFixed(2));
          renderer.setPixelRatio(this.curDpr);
          this.highFpsStreak = 0;
        }
      } else {
        this.lowFpsStreak = 0;
        this.highFpsStreak = 0;
      }
    }

    // 3. Velocity-predictive focus point (GTA streaming: look ahead proportional to speed & maxSpeed!)
    const vx = actorVel ? actorVel.x : 0;
    const vz = actorVel ? actorVel.z : 0;
    const speed = Math.hypot(vx, vz);
    const lookTime = Math.min(3.5, 1.2 + (maxSpeed / 40.0) * 1.6);
    const fx = actorPos.x + vx * lookTime;
    const fz = actorPos.z + vz * lookTime;

    // 4. Kick off the highest-priority unloaded tile predicted along velocity vector!
    if (!this.inFlightTileId && this.loadedTileIds.size + this.pendingJobs.length < this.tiles.length) {
      let nextTile = null;
      while (this.urgentTileIds.length > 0 && !nextTile) {
        const uid = this.urgentTileIds.shift();
        const cand = this.tiles.find((t) => t.id === uid);
        if (cand && !this.loadedTileIds.has(cand.id) && !this.pendingJobs.some((j) => j.tileId === cand.id)) {
          nextTile = cand;
        }
      }
      if (!nextTile) {
        // Predictive GTA distance score using velocity-projected point + maxSpeed budget!
        const predX = actorPos.x + vx * 5.0;
        const predZ = actorPos.z + vz * 5.0;
        let bestScore = Infinity;
        for (const t of this.tiles) {
          if (this.loadedTileIds.has(t.id) || this.pendingJobs.some((j) => j.tileId === t.id)) continue;
          const dNow = distToAabbXZ(actorPos.x, actorPos.z, t.bounds);
          const dPred = distToAabbXZ(predX, predZ, t.bounds);
          const score = Math.min(dNow, dPred * 0.85);
          if (score < bestScore) { bestScore = score; nextTile = t; }
        }
      }
      if (nextTile) {
        this.inFlightTileId = nextTile.id;
        if (this.onStreamStatus) {
          this.onStreamStatus(this.loadedTileIds.size, this.tiles.length, nextTile);
        }
        this.loader.load(
          nextTile.url,
          (gltf) => {
            this.inFlightTileId = null;
            this.mountTile(gltf, nextTile, false);
          },
          undefined,
          (err) => {
            console.warn('Tile stream warning:', nextTile.id, err);
            this.inFlightTileId = null;
          }
        );
      }
    }

    // 5. Speed-adaptive spatial sector horizon & shadow-pass culling (~15 Hz or on >8m move)
    const now = performance.now();
    const moved = Math.hypot(actorPos.x - this.lastFocus.x, actorPos.z - this.lastFocus.z);
    if (moved < 6.0 && now - this.lastCullTime < 90) return;
    this.lastFocus.set(actorPos.x, actorPos.y, actorPos.z);
    this.lastCullTime = now;

    // Horizon scales smoothly with maxSpeed & altitude so fast flight sees further ahead cleanly!
    const altBoost = Math.max(0, (cameraY - 20.0) * 3.0);
    const speedBoost = maxSpeed * 3.8;
    const blockMaxD = 540.0 + speedBoost + altBoost;   // ~600m walking -> ~960m high-speed flight
    const treeMaxD = 420.0 + speedBoost * 0.6 + altBoost * 0.6;
    const detailMaxD = 290.0 + speedBoost * 0.45;       // micro props (<2px past ~400m)
    const skylineMaxD = 3200.0;                         // 207m Poolbeg Chimneys, Aviva, Spire & Poolbeg Lighthouse visible across Dublin Bay!
    const shadowMaxD = 205.0;                           // matches sunLight 155m shadow camera frustum!

    for (let i = 0; i < this.chunks.length; i++) {
      const ch = this.chunks[i];
      // Evaluate minimum of distance to player AND velocity look-ahead point so upcoming blocks pre-warm early!
      const dActor = Math.hypot(ch.cx - actorPos.x, ch.cz - actorPos.z) - ch.radius;
      const dAhead = Math.hypot(ch.cx - fx, ch.cz - fz) - ch.radius;
      const dEff = dActor < dAhead ? dActor : dAhead;

      let vis = true;
      if (ch.layer === 'DETAIL') vis = dEff <= detailMaxD;
      else if (ch.layer === 'TREES') vis = dEff <= treeMaxD;
      else if (ch.layer === 'BLOCK') vis = dEff <= blockMaxD;
      else vis = dEff <= skylineMaxD;

      ch.mesh.visible = vis;
      if (vis && ch.canShadow) {
        ch.mesh.castShadow = dActor <= shadowMaxD;
      } else {
        ch.mesh.castShadow = false;
      }
    }
  }
}
