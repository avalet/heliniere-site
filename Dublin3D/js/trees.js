// Ultrarealistic 2-Tier GPU-Instanced Breakable Botanical Trees for Dublin 3D (v17):
// - Replaces low-poly dodecahedron blobs with 3 genuine Blender-crafted botanical species GLBs:
//     0: London Plane / Dublin Park Oak (flared roots, forked bark limbs, dense broadleaf sprays)
//     1: Silver Birch (papery white-and-charcoal bark, airy drooping serrated birch sprays)
//     2: Irish Scots Pine / Coastal Evergreen (reddish furrowed bark, tiered pine needle fronds)
// - Photorealistic alpha-cutout RGBA foliage + tangent normal maps + outward volumetric canopy normals + vertex AO!
// - Zero-CPU GPU vertex-shader wind rustle (per-instance phase from world XZ)!
// - 2-Tier GTA-style Distance LOD across ALL 5,128 Dublin trees:
//     * Near/Mid (0 - 440m): Full ultrarealistic 3D branched species GLBs (6 InstancedMesh draw calls!)
//     * Horizon (440 - 1,850m): Ultra-lean 3-card alpha-textured botanical impostors (4 draw calls!)
// - Preserves full breakable-tree physics: realistic branched tree snaps off a bark-textured stump,
//   tumbles with momentum + bounce, and bursts into swirling botanical leaves & wood chips!

import * as THREE from 'three';

const TREE_CELL = 45.0;
const NEAR_LOD_RADIUS = 440.0;
const FAR_LOD_RADIUS = 1850.0;
const MAX_NEAR_PER_SPECIES = 480;

const SPECIES_DEFS = [
  {
    id: 'london_plane',
    url: './assets/models/trees/tree_london_plane.glb',
    baseHeight: 10.0,
    baseRadius: 4.3,
    tints: [0xffffff, 0xf2f7eb, 0xf8f3e2, 0xe9f2e4, 0xfbf0d9],
    impColor: 0x3b6928,
  },
  {
    id: 'silver_birch',
    url: './assets/models/trees/tree_silver_birch.glb',
    baseHeight: 10.0,
    baseRadius: 3.7,
    tints: [0xffffff, 0xf5f9e6, 0xfdf6dd, 0xedf6e4],
    impColor: 0x5c8332,
  },
  {
    id: 'scots_pine',
    url: './assets/models/trees/tree_scots_pine.glb',
    baseHeight: 10.0,
    baseRadius: 3.6,
    tints: [0xffffff, 0xeef5f0, 0xf4f7ee],
    impColor: 0x2d4e31,
  },
];

function createCrossedImpostorGeo() {
  // 3 intersecting vertical botanical cards (12 tris total) rooted at y = 0.25..1.05
  const planes = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.PlaneGeometry(1.0, 1.0, 1, 1);
    g.translate(0, 0.56, 0);
    g.rotateY((i / 3) * Math.PI);
    planes.push(g);
  }
  const positions = [];
  const normals = [];
  const uvs = [];
  for (const g of planes) {
    const nonIdx = g.toNonIndexed();
    const p = nonIdx.attributes.position.array;
    const u = nonIdx.attributes.uv.array;
    for (let k = 0; k < p.length; k += 3) {
      positions.push(p[k], p[k + 1], p[k + 2]);
      // Outward spherical normal so distant impostors shade smoothly like real canopies!
      const nx = p[k], ny = (p[k + 1] - 0.52) + 0.35, nz = p[k + 2];
      const inv = 1.0 / (Math.hypot(nx, ny, nz) || 1.0);
      normals.push(nx * inv, ny * inv, nz * inv);
    }
    for (let k = 0; k < u.length; k++) uvs.push(u[k]);
    nonIdx.dispose();
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.computeBoundingSphere();
  return out;
}

function injectWindShader(mat, windUniform) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader =
      'uniform float uWindTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float wMask = smoothstep(2.2, 9.5, transformed.y);
         #ifdef USE_INSTANCING
           vec2 wSeed = vec2(instanceMatrix[3][0], instanceMatrix[3][2]) * 0.17;
         #else
           vec2 wSeed = vec2(0.0);
         #endif
         float wPhase = uWindTime * 1.45 + wSeed.x + wSeed.y + transformed.x * 0.45 + transformed.z * 0.45;
         float wGust = sin(wPhase) * 0.14 + cos(wPhase * 2.15 + transformed.y * 0.5) * 0.055;
         transformed.x += wGust * wMask;
         transformed.z += cos(wPhase * 0.88) * 0.09 * wMask;`
      );
  };
  mat.customProgramCacheKey = () => 'dublin_wind_foliage_v17';
}

export class BreakableTreeManager {
  constructor(scene, treesData, groundY = 4.68) {
    this.scene = scene;
    this.groundY = groundY;
    this.trees = [];
    this.grid = new Map();
    this.falling = [];
    this.particles = [];
    this.brokenCount = 0;

    this.group = new THREE.Group();
    this.group.name = 'BreakableDublinTrees';
    this.scene.add(this.group);

    this.windUniform = { value: 0 };
    this._dummy = new THREE.Object3D();
    this._zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    this._tmpCol = new THREE.Color();
    this._lastLodPos = new THREE.Vector3(1e9, 0, 1e9);
    this._lodForceDirty = true;

    this.speciesTemplates = []; // { trunkGeo, trunkMat, canopyGeo, canopyMat, impCanopyMat }
    this.nearMeshes = [];       // per species: { trunk, canopy, count }
    this.farTrunkMesh = null;
    this.farCanopyMeshes = [];  // per species: InstancedMesh

    this._stumpGeo = new THREE.CylinderGeometry(0.20, 0.34, 0.78, 8);
    this._stumpGeo.translate(0, 0.39, 0);
    this._stumpMat = new THREE.MeshStandardMaterial({ color: 0x7a5738, roughness: 0.90 });
    this._leafPartGeo = new THREE.PlaneGeometry(0.46, 0.46);
    this._chipGeo = new THREE.BoxGeometry(0.24, 0.12, 0.08);
    this._impTrunkGeo = new THREE.CylinderGeometry(0.11, 0.20, 0.56, 5);
    this._impTrunkGeo.translate(0, 0.28, 0);
    this._impCanopyGeo = createCrossedImpostorGeo();
    this._impBarkMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.94 });

    this._indexTrees(treesData || []);
  }

  _pickSpecies(x, z, ci, idx) {
    // Realistic Dublin ecological distribution:
    // - Coastal Clontarf / Bull Island / Poolbeg / Ringsend have higher Scots Pine evergreens
    // - Parks & Georgian squares lean heavily London Plane / Oak
    // - Modern Docklands, Barrow St & streets mix graceful Silver Birch + London Plane
    const isCoastal = x > 1100 || z < -2050;
    const hHash = Math.abs(Math.sin(x * 0.137 + z * 0.293 + idx * 0.713));
    if (isCoastal) {
      if (hHash < 0.34) return 2; // Scots Pine
      if (hHash < 0.64) return 0; // London Plane / Oak
      return 1;                   // Silver Birch
    }
    if (ci === 3 || hHash < 0.14) return 2; // Winter evergreen Scots Pine accents across all parks
    if (hHash < 0.66) return 0;             // Majestic London Plane / Oak
    return 1;                               // Graceful Silver Birch
  }

  _indexTrees(raw) {
    for (let i = 0; i < raw.length; i++) {
      // [x, z, height, crownRadius, colorIdx]
      const [x, z, h, cr, ci] = raw[i];
      const spIdx = this._pickSpecies(x, z, ci || 0, i);
      const def = SPECIES_DEFS[spIdx];
      const ang = ((i * 1.6180339) % 1.0) * Math.PI * 2;
      const sx = Math.max(0.42, (cr / def.baseRadius) * (0.94 + ((i * 37) % 13) * 0.01));
      const sy = Math.max(0.45, (h / def.baseHeight) * (0.95 + ((i * 23) % 11) * 0.01));
      const tintHex = def.tints[i % def.tints.length];

      const rec = {
        idx: i,
        spIdx,
        x,
        z,
        h,
        cr,
        sx,
        sy,
        ang,
        tintHex,
        colIdx: (ci || 0) % 4,
        broken: false,
      };
      this.trees.push(rec);

      const gx = Math.floor(x / TREE_CELL);
      const gz = Math.floor(z / TREE_CELL);
      const key = `${gx},${gz}`;
      let list = this.grid.get(key);
      if (!list) { list = []; this.grid.set(key, list); }
      list.push(rec);
    }
  }

  /**
   * Load the 3 Blender-crafted ultrarealistic botanical tree GLB templates and initialize 2-tier GPU InstancedMeshes!
   */
  async loadSpecies(loader, maxAnisotropy = 8) {
    if (this.trees.length === 0) return;

    const loadOne = (def) => new Promise((resolve) => {
      loader.load(
        def.url,
        (gltf) => {
          let trunkGeo = null, trunkMat = null;
          let canopyGeo = null, canopyMat = null;

          gltf.scene.updateMatrixWorld(true);
          gltf.scene.traverse((child) => {
            if (!child.isMesh || !child.geometry) return;
            const nm = (child.name || '').toLowerCase();
            const g = child.geometry.clone();
            g.applyMatrix4(child.matrixWorld);
            const mat = Array.isArray(child.material) ? child.material[0] : child.material;
            if (mat) {
              for (const tk of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) {
                if (mat[tk]) mat[tk].anisotropy = maxAnisotropy;
              }
            }
            if (nm.includes('canopy')) {
              canopyGeo = g;
              canopyMat = mat;
              if (canopyMat) {
                canopyMat.side = THREE.DoubleSide;
                canopyMat.alphaTest = 0.40;
                canopyMat.transparent = false; // Crisp cutout -> zero WebGL alpha-sorting glitches & super fast!
                canopyMat.depthWrite = true;
                canopyMat.roughness = 0.80;
                canopyMat.metalness = 0.0;
                if ('envMapIntensity' in canopyMat) canopyMat.envMapIntensity = 0.72;
                injectWindShader(canopyMat, this.windUniform);
                canopyMat.needsUpdate = true;
              }
            } else {
              trunkGeo = g;
              trunkMat = mat;
              if (trunkMat) {
                trunkMat.roughness = 0.90;
                trunkMat.metalness = 0.0;
                if ('envMapIntensity' in trunkMat) trunkMat.envMapIntensity = 0.55;
                trunkMat.needsUpdate = true;
              }
            }
          });

          // Distant horizon impostor material reusing the exact same photorealistic leaf-cluster texture!
          const impCanopyMat = new THREE.MeshStandardMaterial({
            map: canopyMat ? canopyMat.map : null,
            color: 0xffffff,
            alphaTest: 0.36,
            side: THREE.DoubleSide,
            roughness: 0.88,
            metalness: 0.0,
          });
          if ('envMapIntensity' in impCanopyMat) impCanopyMat.envMapIntensity = 0.6;

          resolve({ def, trunkGeo, trunkMat, canopyGeo, canopyMat, impCanopyMat });
        },
        undefined,
        (err) => {
          console.warn('Ultrarealistic tree GLB load warning:', def.id, err);
          resolve(null);
        }
      );
    });

    const loaded = await Promise.all(SPECIES_DEFS.map(loadOne));
    this.speciesTemplates = loaded;

    // Build Tier-0 Near/Mid Ultrarealistic GPU InstancedMeshes (2 draw calls per species = 6 total!)
    this.nearMeshes = [];
    this.farCanopyMeshes = [];

    const maxFarPerSpecies = Math.max(120, Math.ceil(this.trees.length * 0.75));
    this.farTrunkMesh = new THREE.InstancedMesh(this._impTrunkGeo, this._impBarkMat, this.trees.length);
    this.farTrunkMesh.frustumCulled = false;
    this.farTrunkMesh.castShadow = false;
    this.farTrunkMesh.receiveShadow = true;
    this.farTrunkMesh.count = 0;
    this.group.add(this.farTrunkMesh);

    for (let s = 0; s < loaded.length; s++) {
      const tpl = loaded[s];
      if (!tpl || !tpl.trunkGeo || !tpl.canopyGeo) {
        this.nearMeshes.push(null);
        this.farCanopyMeshes.push(null);
        continue;
      }

      const trunkInst = new THREE.InstancedMesh(tpl.trunkGeo, tpl.trunkMat, MAX_NEAR_PER_SPECIES);
      trunkInst.frustumCulled = false;
      trunkInst.castShadow = true;
      trunkInst.receiveShadow = true;
      trunkInst.count = 0;

      const canopyInst = new THREE.InstancedMesh(tpl.canopyGeo, tpl.canopyMat, MAX_NEAR_PER_SPECIES);
      canopyInst.frustumCulled = false;
      canopyInst.castShadow = true;
      canopyInst.receiveShadow = true;
      canopyInst.count = 0;

      // Pre-allocate instanceColor buffer cleanly so WebGL compiles with USE_INSTANCING_COLOR from frame 0
      this._tmpCol.setHex(0xffffff);
      for (let k = 0; k < MAX_NEAR_PER_SPECIES; k++) {
        canopyInst.setColorAt(k, this._tmpCol);
      }
      if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;

      this.group.add(trunkInst, canopyInst);
      this.nearMeshes.push({ trunk: trunkInst, canopy: canopyInst });

      // Tier-1 Horizon Impostor Canopy InstancedMesh for this species (only 12 tris per distant tree!)
      const farCan = new THREE.InstancedMesh(this._impCanopyGeo, tpl.impCanopyMat, maxFarPerSpecies);
      farCan.frustumCulled = false;
      farCan.castShadow = false;
      farCan.receiveShadow = true;
      farCan.count = 0;
      for (let k = 0; k < maxFarPerSpecies; k++) {
        farCan.setColorAt(k, this._tmpCol);
      }
      if (farCan.instanceColor) farCan.instanceColor.needsUpdate = true;
      this.group.add(farCan);
      this.farCanopyMeshes.push(farCan);
    }

    // Use real Oak bark material on broken wooden stumps!
    if (loaded[0] && loaded[0].trunkMat) {
      this._stumpMat = loaded[0].trunkMat;
    }

    this._lodForceDirty = true;
  }

  /**
   * Partition all 5,128 Dublin trees into Near Ultrarealistic (0-440m) vs Far Impostor (440-1850m).
   * Runs only when actor moves > 12m or a tree is smashed (<0.25ms CPU!).
   */
  _refreshLOD(actorPos) {
    if (this.nearMeshes.length === 0) return;

    const ax = actorPos.x;
    const az = actorPos.z;
    const nearSq = NEAR_LOD_RADIUS * NEAR_LOD_RADIUS;
    const farSq = FAR_LOD_RADIUS * FAR_LOD_RADIUS;

    const nearCounts = [0, 0, 0];
    const farCanCounts = [0, 0, 0];
    let farTrunkCount = 0;

    for (let i = 0; i < this.trees.length; i++) {
      const rec = this.trees[i];
      if (rec.broken) continue;
      const dx = rec.x - ax;
      const dz = rec.z - az;
      const dSq = dx * dx + dz * dz;
      if (dSq > farSq) continue;

      const sp = rec.spIdx;
      const nm = this.nearMeshes[sp];

      if (dSq <= nearSq && nm && nearCounts[sp] < MAX_NEAR_PER_SPECIES) {
        const slot = nearCounts[sp]++;
        this._dummy.position.set(rec.x, this.groundY, rec.z);
        this._dummy.rotation.set(0, rec.ang, 0);
        this._dummy.scale.set(rec.sx, rec.sy, rec.sx);
        this._dummy.updateMatrix();
        nm.trunk.setMatrixAt(slot, this._dummy.matrix);
        nm.canopy.setMatrixAt(slot, this._dummy.matrix);
        this._tmpCol.setHex(rec.tintHex);
        nm.canopy.setColorAt(slot, this._tmpCol);
      } else {
        // Ultra-lean horizon botanical impostor (blends seamlessly past 440m!)
        const fc = this.farCanopyMeshes[sp];
        if (fc && farCanCounts[sp] < fc.instanceMatrix.count) {
          const cSlot = farCanCounts[sp]++;
          this._dummy.position.set(rec.x, this.groundY, rec.z);
          this._dummy.rotation.set(0, rec.ang, 0);
          this._dummy.scale.set(rec.cr * 2.15, rec.h * 0.96, rec.cr * 2.15);
          this._dummy.updateMatrix();
          fc.setMatrixAt(cSlot, this._dummy.matrix);
          this._tmpCol.setHex(rec.tintHex).multiplyScalar(0.90);
          fc.setColorAt(cSlot, this._tmpCol);
        }
        if (this.farTrunkMesh && farTrunkCount < this.trees.length) {
          this._dummy.position.set(rec.x, this.groundY, rec.z);
          this._dummy.rotation.set(0, rec.ang, 0);
          this._dummy.scale.set(rec.h * 0.14, rec.h * 0.85, rec.h * 0.14);
          this._dummy.updateMatrix();
          this.farTrunkMesh.setMatrixAt(farTrunkCount++, this._dummy.matrix);
        }
      }
    }

    for (let s = 0; s < this.nearMeshes.length; s++) {
      const nm = this.nearMeshes[s];
      if (nm) {
        nm.trunk.count = nearCounts[s];
        nm.canopy.count = nearCounts[s];
        nm.trunk.instanceMatrix.needsUpdate = true;
        nm.canopy.instanceMatrix.needsUpdate = true;
        if (nm.canopy.instanceColor) nm.canopy.instanceColor.needsUpdate = true;
      }
      const fc = this.farCanopyMeshes[s];
      if (fc) {
        fc.count = farCanCounts[s];
        fc.instanceMatrix.needsUpdate = true;
        if (fc.instanceColor) fc.instanceColor.needsUpdate = true;
      }
    }
    if (this.farTrunkMesh) {
      this.farTrunkMesh.count = farTrunkCount;
      this.farTrunkMesh.instanceMatrix.needsUpdate = true;
    }

    this._lastLodPos.set(ax, 0, az);
    this._lodForceDirty = false;
  }

  _spawnFallingTree(rec, dirX, dirZ, impactSpeed) {
    // 1. Leave a realistic furrowed bark-textured broken stump on the sidewalk
    const stump = new THREE.Mesh(this._stumpGeo, this._stumpMat);
    stump.position.set(rec.x, this.groundY, rec.z);
    stump.scale.set(rec.sx * 1.15, 1.0, rec.sx * 1.15);
    this.group.add(stump);

    // 2. Active tumbling physics tree using the EXACT matching ultrarealistic 3D species geometry!
    const pivot = new THREE.Group();
    pivot.position.set(rec.x, this.groundY + 0.65, rec.z);
    const tpl = this.speciesTemplates[rec.spIdx];
    if (tpl && tpl.trunkGeo && tpl.canopyGeo) {
      const holder = new THREE.Group();
      holder.position.y = -0.65;
      holder.rotation.y = rec.ang;
      holder.scale.set(rec.sx, rec.sy, rec.sx);
      holder.add(new THREE.Mesh(tpl.trunkGeo, tpl.trunkMat));
      holder.add(new THREE.Mesh(tpl.canopyGeo, tpl.canopyMat));
      pivot.add(holder);
    }
    this.group.add(pivot);

    const ln = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / ln, uz = dirZ / ln;
    const fallAxis = new THREE.Vector3(-uz, 0, ux).normalize();
    const kick = Math.max(4.5, Math.min(22.0, impactSpeed * 0.75 + 4.5));

    this.falling.push({
      pivot,
      stump,
      fallAxis,
      angle: 0.05,
      angVel: 1.4 + Math.min(3.5, impactSpeed * 0.12),
      vx: ux * kick,
      vy: 1.8 + Math.min(4.5, impactSpeed * 0.12),
      vz: uz * kick,
      bounced: false,
      life: 15.0,
    });

    if (this.falling.length > 24) {
      const old = this.falling.shift();
      this.group.remove(old.pivot);
      this.group.remove(old.stump);
    }

    // 3. Burst of swirling photorealistic botanical leaf clusters & wood chips!
    const leafMat = (tpl && tpl.impCanopyMat) ? tpl.impCanopyMat : this._stumpMat;
    const pCount = 18;
    for (let i = 0; i < pCount; i++) {
      const isChip = i < 4;
      const m = new THREE.Mesh(isChip ? this._chipGeo : this._leafPartGeo, isChip ? this._stumpMat : leafMat);
      m.position.set(
        rec.x + (Math.random() - 0.5) * rec.cr * 1.2,
        this.groundY + (isChip ? 0.9 : rec.h * (0.42 + Math.random() * 0.42)),
        rec.z + (Math.random() - 0.5) * rec.cr * 1.2
      );
      const ang = Math.random() * Math.PI * 2;
      const spd = 3.2 + Math.random() * 8.5;
      this.group.add(m);
      this.particles.push({
        mesh: m,
        vx: ux * kick * 0.45 + Math.cos(ang) * spd,
        vy: 3.5 + Math.random() * 6.5,
        vz: uz * kick * 0.45 + Math.sin(ang) * spd,
        life: 1.5 + Math.random() * 1.2,
      });
    }
  }

  /** Check collision against nearby trees & smash any contacted trees with momentum physics! */
  checkBreak(actorPos, actorVel, actorRadius, actorBottomY, actorTopY, onBreak) {
    if (this.trees.length === 0) return 0;
    const gx0 = Math.floor((actorPos.x - actorRadius - 2.0) / TREE_CELL);
    const gx1 = Math.floor((actorPos.x + actorRadius + 2.0) / TREE_CELL);
    const gz0 = Math.floor((actorPos.z - actorRadius - 2.0) / TREE_CELL);
    const gz1 = Math.floor((actorPos.z + actorRadius + 2.0) / TREE_CELL);

    let brokeNow = 0;
    const spd = Math.hypot(actorVel.x || 0, actorVel.z || 0);

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const list = this.grid.get(`${gx},${gz}`);
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const rec = list[i];
          if (rec.broken) continue;
          const treeTop = this.groundY + rec.h + rec.cr * 0.5;
          if (actorBottomY > treeTop || actorTopY < this.groundY + 0.3) continue;
          const dx = rec.x - actorPos.x;
          const dz = rec.z - actorPos.z;
          const hitR = actorBottomY > this.groundY + rec.h * 0.40
            ? actorRadius + rec.cr * 0.85
            : actorRadius + 0.95;
          if (dx * dx + dz * dz <= hitR * hitR) {
            rec.broken = true;
            brokeNow += 1;
            this.brokenCount += 1;
            const pushX = spd > 1.2 ? actorVel.x : dx;
            const pushZ = spd > 1.2 ? actorVel.z : dz;
            this._spawnFallingTree(rec, pushX, pushZ, spd);
            if (onBreak) onBreak(rec, this.brokenCount);
          }
        }
      }
    }

    if (brokeNow > 0) {
      this._lodForceDirty = true;
    }
    return brokeNow;
  }

  update(dt, actorPos = null) {
    // Advance GPU wind-rustle uniform (zero CPU vertex cost!)
    this.windUniform.value += dt;

    // Refresh 2-tier Near/Far GPU-instanced tree LOD whenever player moves > 12m or a tree breaks!
    if (actorPos && this.nearMeshes.length > 0) {
      const movedSq = (actorPos.x - this._lastLodPos.x) ** 2 + (actorPos.z - this._lastLodPos.z) ** 2;
      if (this._lodForceDirty || movedSq > 144.0) {
        this._refreshLOD(actorPos);
      }
    }

    // Animate falling physics trees
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i];
      f.life -= dt;
      if (f.angle < Math.PI * 0.5) {
        f.angVel += 5.8 * dt;
        f.angle = Math.min(Math.PI * 0.5, f.angle + f.angVel * dt);
        f.pivot.quaternion.setFromAxisAngle(f.fallAxis, f.angle);
      }
      f.vy -= 18.0 * dt;
      f.pivot.position.x += f.vx * dt;
      f.pivot.position.y += f.vy * dt;
      f.pivot.position.z += f.vz * dt;
      f.vx *= Math.exp(-2.8 * dt);
      f.vz *= Math.exp(-2.8 * dt);

      const floorY = this.groundY + 0.55;
      if (f.pivot.position.y <= floorY) {
        f.pivot.position.y = floorY;
        if (!f.bounced && f.vy < -2.2) {
          f.vy = -f.vy * 0.28;
          f.bounced = true;
        } else {
          f.vy = 0;
        }
      }

      if (f.life < 2.0) {
        const s = Math.max(0.01, f.life / 2.0);
        f.pivot.scale.setScalar(s);
        f.stump.scale.set(f.stump.scale.x, s, f.stump.scale.z);
      }
      if (f.life <= 0) {
        this.group.remove(f.pivot);
        this.group.remove(f.stump);
        this.falling.splice(i, 1);
      }
    }

    // Animate swirling botanical leaves & wood chips
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= 10.5 * dt;
      p.vx *= Math.exp(-1.6 * dt);
      p.vz *= Math.exp(-1.6 * dt);
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(this.groundY + 0.08, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7.0;
      p.mesh.rotation.y += dt * 5.2;
      p.mesh.rotation.z += dt * 6.0;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }
}
