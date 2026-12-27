// Ultrarealistic 20-Species Botanical Trees for Dublin 3D (v18):
// - Loads ONE shared packed GLB (dublin_trees_20species.glb, 4.8 MB) with ONLY 3 shared PBR atlas materials!
// - 20 authentic Dublin species (London Plane, Irish Oak, Golden Horse Chestnut, Autumn Sycamore,
//   Tall & Twin Silver Birch, Scots Pine, Monterey Cypress, Columnar Irish Yew, Copper Beech,
//   Scarlet Maple, Weeping Willow, Clontarf Cabbage Palm single & cluster, Flowering Cherry,
//   Irish Hawthorn, Georgian Linden, Lombardy Poplar, Irish Ash & Evergreen Holly).
// - Ecological placement across ALL 5,128 Dublin trees (waterside willows/poplars, coastal palms/pines,
//   park/Georgian square autumn tapestry, urban birch/cherry avenues).
// - 2-Tier GPU-Instanced LOD (Near 0-380m full 3D branched species, Far 380-1,850m atlas impostors!)
// - Zero-CPU GPU vertex-shader wind rustle + full breakable-tree momentum physics!

import * as THREE from 'three';

const TREE_CELL = 45.0;
const NEAR_LOD_RADIUS = 205.0;
const FAR_LOD_RADIUS = 1350.0;
const MENU_NEAR_LOD_RADIUS = 165.0;
const MENU_FAR_LOD_RADIUS = 850.0;
const MAX_NEAR_PER_SPECIES = 220;

// Species ID prefix -> { baseH, baseR, atlasIdx (0=A, 1=B), col, row, tints }
const SPECIES_META = [
  { id: 'sp00_london_plane',         baseR: 4.2, atlas: 0, col: 0, row: 0, tints: [0xffffff, 0xf2f7eb, 0xebf3e4] },
  { id: 'sp01_irish_oak',            baseR: 4.6, atlas: 0, col: 0, row: 0, tints: [0xf0f6e8, 0xe4efe0, 0xf6f6e6] },
  { id: 'sp02_horse_chestnut_gold',  baseR: 4.3, atlas: 0, col: 1, row: 1, tints: [0xffffff, 0xfff4d6, 0xfbecc2] },
  { id: 'sp03_sycamore_autumn',      baseR: 4.2, atlas: 0, col: 1, row: 1, tints: [0xf6f2dc, 0xefe9c4, 0xffffff] },
  { id: 'sp04_silver_birch_tall',    baseR: 3.4, atlas: 0, col: 1, row: 0, tints: [0xffffff, 0xf4f9e8, 0xfdf5da] },
  { id: 'sp05_silver_birch_twin',    baseR: 3.8, atlas: 0, col: 1, row: 0, tints: [0xffffff, 0xf0f8e4] },
  { id: 'sp06_scots_pine_coastal',   baseR: 3.6, atlas: 0, col: 0, row: 1, tints: [0xffffff, 0xeaf4ec] },
  { id: 'sp07_monterey_cypress',     baseR: 3.8, atlas: 0, col: 0, row: 1, tints: [0xe6f2e8, 0xdcece2] },
  { id: 'sp08_irish_yew_columnar',   baseR: 2.0, atlas: 0, col: 0, row: 1, tints: [0xd4e6d8, 0xcce0d0] },
  { id: 'sp09_copper_beech',         baseR: 4.4, atlas: 1, col: 0, row: 0, tints: [0xffffff, 0xf5e0e0, 0xefd6d8] },
  { id: 'sp10_scarlet_maple',        baseR: 3.7, atlas: 1, col: 0, row: 0, tints: [0xfff0e6, 0xffdfd2, 0xffffff] },
  { id: 'sp11_weeping_willow',       baseR: 4.8, atlas: 1, col: 1, row: 0, tints: [0xffffff, 0xf2fae6, 0xe9f6dc] },
  { id: 'sp12_cabbage_palm',         baseR: 2.6, atlas: 1, col: 0, row: 1, tints: [0xffffff, 0xf0f7e6] },
  { id: 'sp13_cabbage_palm_cluster', baseR: 3.2, atlas: 1, col: 0, row: 1, tints: [0xffffff, 0xeef5e4] },
  { id: 'sp14_flowering_cherry',     baseR: 3.8, atlas: 1, col: 1, row: 1, tints: [0xffffff, 0xfff0f5, 0xfff6f9] },
  { id: 'sp15_hawthorn_blossom',     baseR: 3.8, atlas: 1, col: 1, row: 1, tints: [0xfcfaf5, 0xf5f9f0] },
  { id: 'sp16_linden_avenue',        baseR: 3.5, atlas: 0, col: 0, row: 0, tints: [0xf8faeb, 0xffffff] },
  { id: 'sp17_lombardy_poplar',      baseR: 2.1, atlas: 0, col: 1, row: 0, tints: [0xf2f7e4, 0xffffff] },
  { id: 'sp18_irish_ash',            baseR: 3.8, atlas: 0, col: 1, row: 0, tints: [0xeef6e4, 0xf5f8e8] },
  { id: 'sp19_holly_evergreen',      baseR: 3.0, atlas: 0, col: 0, row: 1, tints: [0xdbece0, 0xe6f2e8] },
];

// 8 unique quadrant impostor geometries (2 per foliage atlas quadrant = exact golden/crimson/willow/palm/cherry horizon colors!)
const IMPOSTOR_QUAD_GROUPS = [
  { atlas: 0, col: 0, row: 0 }, // 0: Oak/Plane/Linden
  { atlas: 0, col: 1, row: 0 }, // 1: Birch/Poplar/Ash
  { atlas: 0, col: 0, row: 1 }, // 2: Pine/Cypress/Yew/Holly
  { atlas: 0, col: 1, row: 1 }, // 3: Golden Chestnut/Sycamore
  { atlas: 1, col: 0, row: 0 }, // 4: Copper Beech/Scarlet Maple
  { atlas: 1, col: 1, row: 0 }, // 5: Weeping Willow
  { atlas: 1, col: 0, row: 1 }, // 6: Clontarf Cabbage Palm
  { atlas: 1, col: 1, row: 1 }, // 7: Flowering Cherry/Hawthorn
];

function getImpGroupIdx(sp) {
  return sp.atlas * 4 + sp.row * 2 + sp.col;
}

function createSubTileImpostorGeo(col, row) {
  const pad = 0.015;
  const u0 = col * 0.5 + pad;
  const u1 = (col + 1) * 0.5 - pad;
  const vBot = (1 - row) * 0.5;
  const v0 = vBot + pad;
  const v1 = vBot + 0.5 - pad;

  const positions = [];
  const normals = [];
  const uvs = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.PlaneGeometry(1.0, 1.0, 1, 1);
    g.translate(0, 0.56, 0);
    g.rotateY((i / 3) * Math.PI);
    const nonIdx = g.toNonIndexed();
    const p = nonIdx.attributes.position.array;
    const u = nonIdx.attributes.uv.array;
    for (let k = 0; k < p.length; k += 3) {
      positions.push(p[k], p[k + 1], p[k + 2]);
      const nx = p[k], ny = (p[k + 1] - 0.52) + 0.35, nz = p[k + 2];
      const inv = 1.0 / (Math.hypot(nx, ny, nz) || 1.0);
      normals.push(nx * inv, ny * inv, nz * inv);
    }
    for (let k = 0; k < u.length; k += 2) {
      uvs.push(u0 + u[k] * (u1 - u0), v0 + u[k + 1] * (v1 - v0));
    }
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

function injectWindShader(mat, windUniform, key, sharedUniforms = null) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    if (sharedUniforms) {
      shader.uniforms.uDubSunDir = sharedUniforms.uSunDir;
      shader.uniforms.uDubSunColor = sharedUniforms.uSunColor;
      shader.uniforms.uDubFogColor = sharedUniforms.uFogColor;
      shader.uniforms.uDubFogDensity = sharedUniforms.uFogDensity;
      shader.uniforms.uDubHeightFogDensity = sharedUniforms.uHeightFogDensity;
      shader.uniforms.uDubHeightFogFalloff = sharedUniforms.uHeightFogFalloff;
      shader.uniforms.uDubNightFactor = sharedUniforms.uNightFactor;
      shader.uniforms.uDubGoldenFactor = sharedUniforms.uGoldenFactor;
    }
    shader.vertexShader =
      'uniform float uWindTime;\nvarying vec3 vTreeWPos;\n' +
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
         float wGust = sin(wPhase) * 0.13 + cos(wPhase * 2.15 + transformed.y * 0.5) * 0.05;
         transformed.x += wGust * wMask;
         transformed.z += cos(wPhase * 0.88) * 0.085 * wMask;`
      ).replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 twp = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           twp = instanceMatrix * twp;
         #endif
         vTreeWPos = (modelMatrix * twp).xyz;`
      );
    if (sharedUniforms) {
      shader.fragmentShader =
        `uniform vec3 uDubSunDir;
         uniform vec3 uDubSunColor;
         uniform vec3 uDubFogColor;
         uniform float uDubFogDensity;
         uniform float uDubHeightFogDensity;
         uniform float uDubHeightFogFalloff;
         uniform float uDubNightFactor;
         uniform float uDubGoldenFactor;
         varying vec3 vTreeWPos;\n` +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           // Warm backlit foliage subsurface translucency (SSS)!
           vec3 tV = normalize(cameraPosition - vTreeWPos);
           float tSSS = pow(max(dot(tV, -normalize(uDubSunDir)), 0.0), 3.0) * (1.0 - uDubNightFactor * 0.88);
           totalEmissiveRadiance += diffuseColor.rgb * uDubSunColor * tSSS * (0.48 + 0.35 * uDubGoldenFactor);`
        ).replace(
          '#include <fog_fragment>',
          `{
             vec3 dtp = vTreeWPos - cameraPosition;
             float dd = length(dtp);
             float df = 1.0 - exp(-uDubFogDensity * uDubFogDensity * dd * dd);
             float hm = (1.0 - exp(-dd * uDubHeightFogDensity)) * exp(-max(0.0, vTreeWPos.y - 2.4) * uDubHeightFogFalloff);
             gl_FragColor.rgb = mix(gl_FragColor.rgb, uDubFogColor, clamp(max(df, hm * 0.72), 0.0, 0.96));
           }`
        );
    }
  };
  mat.customProgramCacheKey = () => `dublin_wind21_${key}_${sharedUniforms ? 'at' : 'b'}`;
}

function makeTreeContactAOTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(8, 12, 8, 0.48)');
  g.addColorStop(0.55, 'rgba(10, 14, 10, 0.22)');
  g.addColorStop(1.0, 'rgba(10, 14, 10, 0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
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
    this._tmpCol = new THREE.Color();
    this._lastLodPos = new THREE.Vector3(1e9, 0, 1e9);
    this._lastLodFwd = new THREE.Vector3(0, 0, -1);
    this._lastLodMenu = null;
    this._lodForceDirty = true;

    this.templates = new Array(SPECIES_META.length).fill(null);
    this.nearMeshes = new Array(SPECIES_META.length).fill(null);
    this._nearCounts = new Int32Array(SPECIES_META.length);
    this._farCounts = new Int32Array(8);
    this.farCanopyMeshes = [];
    this.farTrunkMesh = null;

    this._stumpGeo = new THREE.CylinderGeometry(0.20, 0.34, 0.78, 8);
    this._stumpGeo.translate(0, 0.39, 0);
    this._stumpMat = new THREE.MeshStandardMaterial({ color: 0x7a5738, roughness: 0.90 });
    this._leafPartGeo = new THREE.PlaneGeometry(0.46, 0.46);
    this._chipGeo = new THREE.BoxGeometry(0.24, 0.12, 0.08);
    this._impTrunkGeo = new THREE.CylinderGeometry(0.11, 0.20, 0.56, 5);
    this._impTrunkGeo.translate(0, 0.28, 0);
    this._impBarkMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.94 });

    this._indexTrees(treesData || []);
  }

  _hash(x, z, i) {
    const s = Math.sin(x * 0.137 + z * 0.293 + i * 0.713) * 43758.5453;
    return s - Math.floor(s);
  }

  _pickSpecies(x, z, ci, idx) {
    const h = this._hash(x, z, idx);
    // 1. Coastal Clontarf, Bull Island, Fairview & Poolbeg -> iconic Irish Palms, Scots Pines & Cypress!
    const isCoastal = x > 1100 || z < -2050;
    if (isCoastal) {
      if (h < 0.14) return 12; // Cabbage Palm single
      if (h < 0.24) return 13; // Cabbage Palm cluster
      if (h < 0.44) return 6;  // Scots Pine
      if (h < 0.58) return 7;  // Monterey Cypress
      if (h < 0.68) return 15; // Irish Hawthorn blossom
      if (h < 0.78) return 4;  // Silver Birch tall
      if (h < 0.88) return 18; // Irish Ash
      return 1;                // Irish Oak
    }
    // 2. Waterside bands (Grand Canal z~400..1160, St Stephen's Green lake, River Dodder x~320..620)
    const isGrandCanal = (z > 980 && z < 1185 && x > -2100 && x < -1100) || (z > 290 && z < 730 && x > -760 && x < -260);
    const isStephensLake = x > -1670 && x < -1360 && z > 85 && z < 260;
    const isDodder = x > 310 && x < 740 && z > -200 && z < 1050;
    if (isGrandCanal || isStephensLake || isDodder) {
      if (h < 0.30) return 11; // Weeping Willow!
      if (h < 0.48) return 17; // Lombardy Poplar
      if (h < 0.66) return 0;  // London Plane
      if (h < 0.80) return 2;  // Golden Horse Chestnut
      if (h < 0.90) return 9;  // Copper Beech
      return 14;               // Flowering Cherry
    }
    // 3. Georgian Parks & Squares (St Stephen's Green, Merrion, Iveagh, Trinity, Mountjoy, Ringsend)
    const isPark =
      (x > -1680 && x < -1290 && z > 40 && z < 365) ||
      (x > -1040 && x < -840 && z > -180 && z < 50) ||
      (x > -1760 && x < -1540 && z > 450 && z < 690) ||
      (x > -1470 && x < -1240 && z > -560 && z < -300) ||
      (x > -1420 && x < -1230 && z > -1860 && z < -1660) ||
      (x > 860 && x < 1260 && z > -320 && z < 60);
    if (isPark) {
      const pPool = [0, 1, 2, 3, 9, 10, 8, 16, 18, 2, 9, 14, 15, 0, 1];
      return pPool[Math.floor(h * pPool.length)];
    }
    // 4. Urban Streets, Temple Bar, Camden, Baggot, Barrow St, Docklands
    if (ci === 3 && h < 0.5) return h < 0.25 ? 19 : 8; // Evergreen accents
    const uPool = [4, 5, 14, 16, 10, 19, 0, 2, 4, 14, 16, 3, 18, 9, 5, 15];
    return uPool[Math.floor(h * uPool.length)];
  }

  _indexTrees(raw) {
    this._speciesTotals = new Array(SPECIES_META.length).fill(0);
    for (let i = 0; i < raw.length; i++) {
      const [x, z, h, cr, ci] = raw[i];
      const spIdx = this._pickSpecies(x, z, ci || 0, i);
      const def = SPECIES_META[spIdx];
      this._speciesTotals[spIdx] += 1;
      const ang = ((i * 1.6180339) % 1.0) * Math.PI * 2;
      const sx = Math.max(0.42, (cr / def.baseR) * (0.94 + ((i * 37) % 13) * 0.01));
      const sy = Math.max(0.46, (h / 10.0) * (0.95 + ((i * 23) % 11) * 0.01));
      const tintHex = def.tints[i % def.tints.length];

      const rec = { idx: i, spIdx, x, z, h, cr, sx, sy, ang, tintHex, broken: false };
      this.trees.push(rec);

      const gx = Math.floor(x / TREE_CELL);
      const gz = Math.floor(z / TREE_CELL);
      const key = `${gx},${gz}`;
      let list = this.grid.get(key);
      if (!list) { list = []; this.grid.set(key, list); }
      list.push(rec);
    }
  }

  async loadSpecies(loader, maxAnisotropy = 8, sharedUniforms = null) {
    if (this.trees.length === 0) return;

    const gltf = await new Promise((resolve) => {
      loader.load(
        './assets/models/trees/dublin_trees_20species.glb',
        (g) => resolve(g),
        undefined,
        (err) => { console.warn('20-species tree GLB warning:', err); resolve(null); }
      );
    });
    if (!gltf) return;

    let barkMat = null;
    const folMats = [null, null];

    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((child) => {
      if (!child.isMesh || !child.geometry) return;
      const nm = child.name || '';
      const spIdx = SPECIES_META.findIndex((m) => nm.startsWith(m.id));
      if (spIdx < 0) return;

      const geo = child.geometry.clone();
      geo.applyMatrix4(child.matrixWorld);
      const mat = Array.isArray(child.material) ? child.material[0] : child.material;
      if (mat) {
        for (const tk of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) {
          if (mat[tk]) mat[tk].anisotropy = maxAnisotropy;
        }
      }
      if (!this.templates[spIdx]) {
        this.templates[spIdx] = {
          meta: SPECIES_META[spIdx],
          trunkGeo: null,
          canopyGeo: null,
          barkMat: null,
          folMat: null,
        };
      }
      if (nm.toLowerCase().includes('canopy')) {
        this.templates[spIdx].canopyGeo = geo;
        const aIdx = SPECIES_META[spIdx].atlas;
        if (!folMats[aIdx] && mat) {
          mat.side = THREE.DoubleSide;
          mat.alphaTest = 0.40;
          mat.transparent = false;
          mat.depthWrite = true;
          mat.roughness = 0.80;
          mat.metalness = 0.0;
          if ('envMapIntensity' in mat) mat.envMapIntensity = 0.72;
          injectWindShader(mat, this.windUniform, `atlas${aIdx}`, sharedUniforms);
          mat.needsUpdate = true;
          folMats[aIdx] = mat;
        }
        this.templates[spIdx].folMat = folMats[aIdx] || mat;
      } else {
        this.templates[spIdx].trunkGeo = geo;
        if (!barkMat && mat) {
          mat.roughness = 0.90;
          mat.metalness = 0.0;
          if ('envMapIntensity' in mat) mat.envMapIntensity = 0.55;
          mat.needsUpdate = true;
          barkMat = mat;
        }
        this.templates[spIdx].barkMat = barkMat || mat;
      }
    });

    if (barkMat) this._stumpMat = barkMat;

    // 1. Tier-0 Near/Mid Ultrarealistic GPU InstancedMeshes (all 20 species, dynamically capped!)
    this._tmpCol.setHex(0xffffff);
    for (let s = 0; s < SPECIES_META.length; s++) {
      const tpl = this.templates[s];
      if (!tpl || !tpl.trunkGeo || !tpl.canopyGeo) continue;
      const cap = Math.max(8, Math.min(MAX_NEAR_PER_SPECIES, this._speciesTotals[s]));

      const trunkInst = new THREE.InstancedMesh(tpl.trunkGeo, tpl.barkMat, cap);
      trunkInst.frustumCulled = false;
      trunkInst.matrixAutoUpdate = false;
      trunkInst.castShadow = true;
      trunkInst.receiveShadow = true;
      trunkInst.count = 0;

      const canopyInst = new THREE.InstancedMesh(tpl.canopyGeo, tpl.folMat, cap);
      canopyInst.frustumCulled = false;
      canopyInst.matrixAutoUpdate = false;
      canopyInst.castShadow = true;
      canopyInst.receiveShadow = true;
      canopyInst.count = 0;
      for (let k = 0; k < cap; k++) canopyInst.setColorAt(k, this._tmpCol);
      if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;

      this.group.add(trunkInst, canopyInst);
      this.nearMeshes[s] = { trunk: trunkInst, canopy: canopyInst, cap };
    }

    // 2. Tier-1 Far Horizon Impostors (1 trunk + 8 atlas sub-tile impostors = ONLY 9 draw calls for 5,128 trees!)
    this.farTrunkMesh = new THREE.InstancedMesh(this._impTrunkGeo, this._impBarkMat, this.trees.length);
    this.farTrunkMesh.frustumCulled = false;
    this.farTrunkMesh.matrixAutoUpdate = false;
    this.farTrunkMesh.castShadow = false;
    this.farTrunkMesh.receiveShadow = true;
    this.farTrunkMesh.count = 0;
    this.group.add(this.farTrunkMesh);

    // Soft radial ground-contact AO discs beneath near trees (1 single draw call!)
    const aoGeo = new THREE.PlaneGeometry(1, 1);
    aoGeo.rotateX(-Math.PI * 0.5);
    const aoMat = new THREE.MeshBasicMaterial({
      map: makeTreeContactAOTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.nearAoMesh = new THREE.InstancedMesh(aoGeo, aoMat, Math.min(this.trees.length, 2600));
    this.nearAoMesh.frustumCulled = false;
    this.nearAoMesh.matrixAutoUpdate = false;
    this.nearAoMesh.count = 0;
    this.group.add(this.nearAoMesh);

    const impMats = folMats.map((fm) => {
      const im = new THREE.MeshStandardMaterial({
        map: fm ? fm.map : null,
        color: 0xffffff,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        roughness: 0.88,
        metalness: 0.0,
      });
      if ('envMapIntensity' in im) im.envMapIntensity = 0.6;
      return im;
    });
    this._impMats = impMats;

    const grpTotals = new Array(8).fill(0);
    for (let s = 0; s < SPECIES_META.length; s++) {
      grpTotals[getImpGroupIdx(SPECIES_META[s])] += this._speciesTotals[s];
    }
    this.farCanopyMeshes = IMPOSTOR_QUAD_GROUPS.map((g, gi) => {
      const geo = createSubTileImpostorGeo(g.col, g.row);
      const cap = Math.max(12, grpTotals[gi]);
      const mesh = new THREE.InstancedMesh(geo, impMats[g.atlas], cap);
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.count = 0;
      for (let k = 0; k < cap; k++) mesh.setColorAt(k, this._tmpCol);
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      this.group.add(mesh);
      return mesh;
    });

    this._lodForceDirty = true;
  }

  _markRange(attr, elemCount) {
    if (!attr || elemCount <= 0) return;
    if (typeof attr.clearUpdateRanges === 'function') {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, elemCount);
    } else if (attr.updateRange) {
      attr.updateRange.offset = 0;
      attr.updateRange.count = elemCount;
    }
    attr.needsUpdate = true;
  }

  _refreshLOD(actorPos, isTitleMenu = false, camFwd = null) {
    if (!this.farTrunkMesh) return;
    const ax = actorPos.x, az = actorPos.z;
    const nearR = isTitleMenu ? MENU_NEAR_LOD_RADIUS : NEAR_LOD_RADIUS;
    const farR = isTitleMenu ? MENU_FAR_LOD_RADIUS : FAR_LOD_RADIUS;
    const nearSq = nearR * nearR;
    const farSq = farR * farR;
    const hasCone = !!camFwd;
    const cfx = camFwd ? camFwd.x : 0;
    const cfz = camFwd ? camFwd.z : 0;

    const nearCounts = this._nearCounts;
    const farCounts = this._farCounts;
    nearCounts.fill(0);
    farCounts.fill(0);
    let farTrunkCount = 0;
    let aoCount = 0;

    // v35: Spatial-grid lookup + behind-camera cone culling (10x faster CPU than scanning 14,500+ trees!)
    const gx0 = Math.floor((ax - farR) / TREE_CELL);
    const gx1 = Math.floor((ax + farR) / TREE_CELL);
    const gz0 = Math.floor((az - farR) / TREE_CELL);
    const gz1 = Math.floor((az + farR) / TREE_CELL);

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const list = this.grid.get(`${gx},${gz}`);
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const rec = list[i];
          if (rec.broken) continue;
          const dx = rec.x - ax, dz = rec.z - az;
          const dSq = dx * dx + dz * dz;
          if (dSq > farSq) continue;
          if (hasCone && dSq > 7225.0 && (dx * cfx + dz * cfz) < -0.25 * Math.sqrt(dSq)) continue;

          const sp = rec.spIdx;
          const nm = this.nearMeshes[sp];
          if (dSq <= nearSq && nm && nearCounts[sp] < nm.cap) {
            const slot = nearCounts[sp]++;
            this._dummy.position.set(rec.x, this.groundY, rec.z);
            this._dummy.rotation.set(0, rec.ang, 0);
            this._dummy.scale.set(rec.sx, rec.sy, rec.sx);
            this._dummy.updateMatrix();
            nm.trunk.setMatrixAt(slot, this._dummy.matrix);
            nm.canopy.setMatrixAt(slot, this._dummy.matrix);
            this._tmpCol.setHex(rec.tintHex);
            nm.canopy.setColorAt(slot, this._tmpCol);
            if (this.nearAoMesh && aoCount < this.nearAoMesh.instanceMatrix.count) {
              this._dummy.position.set(rec.x, this.groundY + 0.14, rec.z);
              this._dummy.rotation.set(0, 0, 0);
              const ar = Math.max(2.6, rec.cr * 1.9);
              this._dummy.scale.set(ar, 1.0, ar);
              this._dummy.updateMatrix();
              this.nearAoMesh.setMatrixAt(aoCount++, this._dummy.matrix);
            }
          } else {
            const gi = getImpGroupIdx(SPECIES_META[sp]);
            const fc = this.farCanopyMeshes[gi];
            if (fc && farCounts[gi] < fc.instanceMatrix.count) {
              const cSlot = farCounts[gi]++;
              this._dummy.position.set(rec.x, this.groundY, rec.z);
              this._dummy.rotation.set(0, rec.ang, 0);
              this._dummy.scale.set(rec.cr * 2.15, rec.h * 0.96, rec.cr * 2.15);
              this._dummy.updateMatrix();
              fc.setMatrixAt(cSlot, this._dummy.matrix);
              this._tmpCol.setHex(rec.tintHex).multiplyScalar(0.90);
              fc.setColorAt(cSlot, this._tmpCol);
            }
            if (farTrunkCount < this.trees.length) {
              this._dummy.position.set(rec.x, this.groundY, rec.z);
              this._dummy.rotation.set(0, rec.ang, 0);
              this._dummy.scale.set(rec.h * 0.13, rec.h * 0.85, rec.h * 0.13);
              this._dummy.updateMatrix();
              this.farTrunkMesh.setMatrixAt(farTrunkCount++, this._dummy.matrix);
            }
          }
        }
      }
    }

    for (let s = 0; s < this.nearMeshes.length; s++) {
      const nm = this.nearMeshes[s];
      if (!nm) continue;
      const c = nearCounts[s];
      nm.trunk.count = c;
      nm.canopy.count = c;
      nm.trunk.visible = c > 0;
      nm.canopy.visible = c > 0;
      if (c > 0) {
        this._markRange(nm.trunk.instanceMatrix, c * 16);
        this._markRange(nm.canopy.instanceMatrix, c * 16);
        if (nm.canopy.instanceColor) this._markRange(nm.canopy.instanceColor, c * 3);
      }
    }
    for (let g = 0; g < this.farCanopyMeshes.length; g++) {
      const fc = this.farCanopyMeshes[g];
      const c = farCounts[g];
      fc.count = c;
      fc.visible = c > 0;
      if (c > 0) {
        this._markRange(fc.instanceMatrix, c * 16);
        if (fc.instanceColor) this._markRange(fc.instanceColor, c * 3);
      }
    }
    this.farTrunkMesh.count = farTrunkCount;
    this.farTrunkMesh.visible = farTrunkCount > 0;
    if (farTrunkCount > 0) this._markRange(this.farTrunkMesh.instanceMatrix, farTrunkCount * 16);
    if (this.nearAoMesh) {
      this.nearAoMesh.count = aoCount;
      this.nearAoMesh.visible = aoCount > 0;
      if (aoCount > 0) this._markRange(this.nearAoMesh.instanceMatrix, aoCount * 16);
    }
    this._lastLodPos.set(ax, 0, az);
    if (camFwd) this._lastLodFwd.copy(camFwd);
    this._lastLodMenu = isTitleMenu;
    this._lodForceDirty = false;
  }

  _spawnFallingTree(rec, dirX, dirZ, impactSpeed) {
    const stump = new THREE.Mesh(this._stumpGeo, this._stumpMat);
    stump.position.set(rec.x, this.groundY, rec.z);
    stump.scale.set(rec.sx * 1.15, 1.0, rec.sx * 1.15);
    this.group.add(stump);

    const pivot = new THREE.Group();
    pivot.position.set(rec.x, this.groundY + 0.65, rec.z);
    const tpl = this.templates[rec.spIdx];
    if (tpl && tpl.trunkGeo && tpl.canopyGeo) {
      const holder = new THREE.Group();
      holder.position.y = -0.65;
      holder.rotation.y = rec.ang;
      holder.scale.set(rec.sx, rec.sy, rec.sx);
      holder.add(new THREE.Mesh(tpl.trunkGeo, tpl.barkMat));
      holder.add(new THREE.Mesh(tpl.canopyGeo, tpl.folMat));
      pivot.add(holder);
    }
    this.group.add(pivot);

    const ln = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / ln, uz = dirZ / ln;
    const fallAxis = new THREE.Vector3(-uz, 0, ux).normalize();
    const kick = Math.max(4.5, Math.min(22.0, impactSpeed * 0.75 + 4.5));

    this.falling.push({
      pivot, stump, fallAxis, angle: 0.05,
      angVel: 1.4 + Math.min(3.5, impactSpeed * 0.12),
      vx: ux * kick, vy: 1.8 + Math.min(4.5, impactSpeed * 0.12), vz: uz * kick,
      bounced: false, life: 15.0,
    });
    if (this.falling.length > 24) {
      const old = this.falling.shift();
      this.group.remove(old.pivot);
      this.group.remove(old.stump);
    }

    const leafMat = (this._impMats && tpl) ? this._impMats[tpl.meta.atlas] : this._stumpMat;
    if (this.particles.length < 180) {
      const pCount = this.particles.length < 96 ? 14 : 6;
      for (let i = 0; i < pCount; i++) {
        const isChip = i < 3;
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
  }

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
          const dx = rec.x - actorPos.x, dz = rec.z - actorPos.z;
          const hitR = actorBottomY > this.groundY + rec.h * 0.40
            ? actorRadius + rec.cr * 0.85
            : actorRadius + 0.95;
          if (dx * dx + dz * dz <= hitR * hitR) {
            rec.broken = true;
            brokeNow += 1;
            this.brokenCount += 1;
            this._spawnFallingTree(rec, spd > 1.2 ? actorVel.x : dx, spd > 1.2 ? actorVel.z : dz, spd);
            if (onBreak) onBreak(rec, this.brokenCount);
          }
        }
      }
    }
    if (brokeNow > 0) this._lodForceDirty = true;
    return brokeNow;
  }

  /** Radial T-Rex Roar shockwave: uproots & flings ALL trees within `radius` outward! */
  breakInRadius(originPos, radius) {
    if (this.trees.length === 0 || radius <= 0) return 0;
    const ax = originPos.x, az = originPos.z;
    const r2 = radius * radius;
    const gx0 = Math.floor((ax - radius) / TREE_CELL);
    const gx1 = Math.floor((ax + radius) / TREE_CELL);
    const gz0 = Math.floor((az - radius) / TREE_CELL);
    const gz1 = Math.floor((az + radius) / TREE_CELL);
    let brokeNow = 0;
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const list = this.grid.get(`${gx},${gz}`);
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const rec = list[i];
          if (rec.broken) continue;
          const dx = rec.x - ax, dz = rec.z - az;
          const dSq = dx * dx + dz * dz;
          if (dSq > r2) continue;
          const d = Math.sqrt(dSq) || 0.1;
          const falloff = 1.0 - Math.min(1.0, d / radius) * 0.45;
          rec.broken = true;
          brokeNow += 1;
          this.brokenCount += 1;
          this._spawnFallingTree(rec, dx / d, dz / d, 14.0 + falloff * 14.0);
        }
      }
    }
    if (brokeNow > 0) this._lodForceDirty = true;
    return brokeNow;
  }

  update(dt, actorPos = null, cameraY = 20.0, isTitleMenu = false, camFwd = null) {
    this.windUniform.value += dt;
    if (actorPos && this.farTrunkMesh) {
      const movedSq = (actorPos.x - this._lastLodPos.x) ** 2 + (actorPos.z - this._lastLodPos.z) ** 2;
      const rotChanged = camFwd && (camFwd.x * this._lastLodFwd.x + camFwd.z * this._lastLodFwd.z) < 0.90;
      if (this._lodForceDirty || this._lastLodMenu !== isTitleMenu || movedSq > 400.0 || rotChanged) {
        this._refreshLOD(actorPos, isTitleMenu, camFwd);
      }
    }
    const castTreeShadows = cameraY <= 68.0;
    if (this._lastCastShadows !== castTreeShadows) {
      this._lastCastShadows = castTreeShadows;
      for (let s = 0; s < this.nearMeshes.length; s++) {
        const nm = this.nearMeshes[s];
        if (!nm) continue;
        nm.trunk.castShadow = castTreeShadows;
        nm.canopy.castShadow = castTreeShadows;
      }
    }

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
        if (!f.bounced && f.vy < -2.2) { f.vy = -f.vy * 0.28; f.bounced = true; }
        else f.vy = 0;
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
