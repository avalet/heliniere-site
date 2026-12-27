// Dublin 3D v25 — Living Dublin Parks Ecosystem Manager:
//   - 8 Photorealistic Botanical Bush, Hedge, Flowerbed & Fern Species (~4,850 GPU-instanced + wind sway + SSS!)
//   - Authentic Dublin Georgian Cast-Iron Spearhead Railings, Granite Gate Piers & Coastal Timber Fences (~1,900!)
//   - 4 Sculpted Animated Dog Breeds (Golden Retriever, Black Lab, Border Collie, Irish Setter) with GPU trot & tail wag!
//   - 3 Sculpted Animated Park Birds (Dublin Pigeon w/ interactive scatter-flight, Irish Hooded Crow, Mallard Duck!)
//   - 3 Animated Outdoor Park Exercise Groups (Jumping Jacks, Yoga Warrior, Push-Ups on mats)
//   - DCC Outdoor Calisthenics Gym Frames, Checkered Picnic Blankets, Heritage Park Benches & Bouncing Footballs!
import * as THREE from 'three';

const BUSH_NAMES = [
  'bush00_rhododendron', 'bush01_hydrangea', 'bush02_boxwood_hedge', 'bush03_holly_laurel',
  'bush04_gorse_coastal', 'bush05_woodland_fern', 'bush06_flowerbed', 'bush07_sedge_tuft',
];
const DOG_NAMES = [
  'dog00_golden_retriever', 'dog01_black_labrador', 'dog02_border_collie', 'dog03_irish_setter',
];
const BIRD_NAMES = ['bird00_pigeon', 'bird01_hooded_crow', 'bird02_mallard_duck'];
const EX_NAMES = ['ex00_jumping_jacks', 'ex01_yoga_warrior', 'ex02_pushup_athlete'];

const _DUMMY = new THREE.Object3D();
const _TMP_POS = new THREE.Vector3();
const _TMP_QUAT = new THREE.Quaternion();
const _TMP_SCALE = new THREE.Vector3(1, 1, 1);
const _TMP_EULER = new THREE.Euler(0, 0, 0, 'YXZ');
const _TMP_M = new THREE.Matrix4();
const PARK_CELL = 200.0;

function buildSpatialGrid(list, getX, getZ) {
  const map = new Map();
  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    const gx = Math.floor(getX(it) / PARK_CELL);
    const gz = Math.floor(getZ(it) / PARK_CELL);
    const k = `${gx},${gz}`;
    let arr = map.get(k);
    if (!arr) { arr = []; map.set(k, arr); }
    arr.push(it);
  }
  return map;
}

function queryGrid(grid, ax, az, radius, fn) {
  const gx0 = Math.floor((ax - radius) / PARK_CELL);
  const gx1 = Math.floor((ax + radius) / PARK_CELL);
  const gz0 = Math.floor((az - radius) / PARK_CELL);
  const gz1 = Math.floor((az + radius) / PARK_CELL);
  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gz = gz0; gz <= gz1; gz++) {
      const arr = grid.get(`${gx},${gz}`);
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) fn(arr[i]);
    }
  }
}

function extractSubMeshes(root, prefix) {
  const hits = [];
  root.traverse((ch) => {
    if (!ch.isMesh || !ch.geometry) return;
    const nm = ch.name || '';
    const pn = ch.parent ? (ch.parent.name || '') : '';
    if (nm === prefix || nm.startsWith(prefix + '_') || pn === prefix) {
      const geo = ch.geometry.clone();
      geo.applyMatrix4(ch.matrixWorld);
      const mat = Array.isArray(ch.material) ? ch.material[0] : ch.material;
      hits.push({ geo, mat });
    }
  });
  return hits;
}

function injectShrubShader(mat, windUniform, sharedUniforms, key) {
  mat.side = THREE.DoubleSide;
  mat.alphaTest = 0.40;
  mat.transparent = false;
  mat.depthWrite = true;
  mat.roughness = 0.80;
  mat.metalness = 0.0;
  if ('envMapIntensity' in mat) mat.envMapIntensity = 0.65;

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
      'uniform float uWindTime;\nvarying vec3 vParkWPos;\n' +
      shader.vertexShader
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          float swMask = smoothstep(0.18, 1.25, transformed.y);
          #ifdef USE_INSTANCING
            vec2 swSeed = vec2(instanceMatrix[3][0], instanceMatrix[3][2]) * 0.25;
          #else
            vec2 swSeed = vec2(0.0);
          #endif
          float swP = uWindTime * 1.85 + swSeed.x + swSeed.y + transformed.x * 0.9;
          transformed.x += sin(swP) * 0.055 * swMask;
          transformed.z += cos(swP * 0.85) * 0.040 * swMask;
        `)
        .replace('#include <worldpos_vertex>', `
          #include <worldpos_vertex>
          vec4 pwp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            pwp = instanceMatrix * pwp;
          #endif
          vParkWPos = (modelMatrix * pwp).xyz;
        `);
    if (sharedUniforms) {
      shader.fragmentShader = `
        uniform vec3 uDubSunDir;
        uniform vec3 uDubSunColor;
        uniform vec3 uDubFogColor;
        uniform float uDubFogDensity;
        uniform float uDubHeightFogDensity;
        uniform float uDubHeightFogFalloff;
        uniform float uDubNightFactor;
        uniform float uDubGoldenFactor;
        varying vec3 vParkWPos;\n` +
        shader.fragmentShader
          .replace('#include <emissivemap_fragment>', `
            #include <emissivemap_fragment>
            vec3 pV = normalize(cameraPosition - vParkWPos);
            float pSSS = pow(max(dot(pV, -normalize(uDubSunDir)), 0.0), 3.0) * (1.0 - uDubNightFactor * 0.88);
            totalEmissiveRadiance += diffuseColor.rgb * uDubSunColor * pSSS * (0.42 + 0.30 * uDubGoldenFactor);
          `)
          .replace('#include <fog_fragment>', `
            {
              vec3 dtp = vParkWPos - cameraPosition;
              float dd = length(dtp);
              float df = 1.0 - exp(-uDubFogDensity * uDubFogDensity * dd * dd);
              float hm = (1.0 - exp(-dd * uDubHeightFogDensity)) * exp(-max(0.0, vParkWPos.y - 2.4) * uDubHeightFogFalloff);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, uDubFogColor, clamp(max(df, hm * 0.72), 0.0, 0.96));
            }
          `);
    }
  };
  mat.customProgramCacheKey = () => `dub25_shrub_${key}`;
  mat.needsUpdate = true;
}

function makeAnimatedVColMat(baseMat, mode, key, sharedUniforms) {
  const mat = baseMat.clone();
  mat.vertexColors = true;
  mat.roughness = 0.72;
  mat.metalness = 0.04;
  if ('envMapIntensity' in mat) mat.envMapIntensity = 0.72;

  let animGLSL = '';
  if (mode === 'dog') {
    // Blender +Y -> Three.js -Z (front); Blender -Y -> Three.js +Z (hind & tail)
    animGLSL = `
      float ph = aAnim.x;
      float amp = aAnim.y;
      float frontLeg = step(transformed.z, -0.08) * (1.0 - smoothstep(0.30, 0.42, transformed.y));
      float hindLeg  = step(0.08, transformed.z)  * (1.0 - smoothstep(0.30, 0.42, transformed.y));
      float legSwing = sin(ph) * max(0.0, 0.38 - transformed.y) * 0.55 * amp;
      transformed.z += (frontLeg - hindLeg) * legSwing;
      transformed.y += abs(sin(ph)) * 0.045 * amp;
      // Happy wagging tail behind +Z > 0.32!
      float tailM = smoothstep(0.32, 0.58, transformed.z) * smoothstep(0.30, 0.46, transformed.y);
      transformed.x += sin(ph * 2.5) * 0.16 * tailM;
    `;
  } else if (mode === 'bird') {
    // aAnim.x = phase, aAnim.y = flightAmt (0=pecking on ground, 1=flapping in flight!)
    animGLSL = `
      float ph = aAnim.x;
      float fl = aAnim.y;
      float wingM = smoothstep(0.065, 0.14, abs(transformed.x));
      transformed.y += sin(ph * 3.8) * (abs(transformed.x) - 0.055) * 2.6 * wingM * fl;
      // Gentle ground pecking / walking bob when fl < 0.2
      float peck = max(0.0, sin(ph * 0.75)) * (1.0 - fl);
      float headM = smoothstep(-0.04, -0.14, transformed.z) * smoothstep(0.14, 0.26, transformed.y);
      transformed.y -= peck * 0.085 * headM;
    `;
  } else if (mode === 'ex_jacks') {
    animGLSL = `
      float ph = aAnim.x;
      float bodyM = smoothstep(0.025, 0.06, transformed.y);
      float armM = smoothstep(0.18, 0.32, abs(transformed.x)) * smoothstep(1.20, 1.38, transformed.y);
      float wave = sin(ph);
      transformed.y += wave * (abs(transformed.x) - 0.16) * 0.65 * armM;
      transformed.y += abs(wave) * 0.09 * bodyM;
    `;
  } else if (mode === 'ex_yoga') {
    animGLSL = `
      float ph = aAnim.x;
      float upM = smoothstep(0.75, 1.35, transformed.y);
      transformed.z += sin(ph) * 0.09 * upM;
      transformed.y += sin(ph * 2.0) * 0.035 * upM;
    `;
  } else if (mode === 'ex_pushup') {
    animGLSL = `
      float ph = aAnim.x;
      float bodyM = smoothstep(0.03, 0.09, transformed.y);
      float torsoM = smoothstep(-0.70, 0.35, -transformed.z);
      float dip = (0.5 + 0.5 * sin(ph)) * 0.16;
      transformed.y -= dip * bodyM * torsoM;
    `;
  }

  mat.onBeforeCompile = (shader) => {
    if (sharedUniforms) {
      shader.uniforms.uDubFogColor = sharedUniforms.uFogColor;
      shader.uniforms.uDubFogDensity = sharedUniforms.uFogDensity;
      shader.uniforms.uDubHeightFogDensity = sharedUniforms.uHeightFogDensity;
      shader.uniforms.uDubHeightFogFalloff = sharedUniforms.uHeightFogFalloff;
    }
    shader.vertexShader =
      'attribute vec2 aAnim;\nvarying vec3 vPAnimWPos;\n' +
      shader.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${animGLSL}`)
        .replace('#include <worldpos_vertex>', `
          #include <worldpos_vertex>
          vec4 pawp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            pawp = instanceMatrix * pawp;
          #endif
          vPAnimWPos = (modelMatrix * pawp).xyz;
        `);
    if (sharedUniforms) {
      shader.fragmentShader = `
        uniform vec3 uDubFogColor;
        uniform float uDubFogDensity;
        uniform float uDubHeightFogDensity;
        uniform float uDubHeightFogFalloff;
        varying vec3 vPAnimWPos;\n` +
        shader.fragmentShader.replace('#include <fog_fragment>', `
          {
            float dd = length(vPAnimWPos - cameraPosition);
            float df = 1.0 - exp(-uDubFogDensity * uDubFogDensity * dd * dd);
            float hm = (1.0 - exp(-dd * uDubHeightFogDensity)) * exp(-max(0.0, vPAnimWPos.y - 2.4) * uDubHeightFogFalloff);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uDubFogColor, clamp(max(df, hm * 0.72), 0.0, 0.96));
          }
        `);
    }
  };
  mat.customProgramCacheKey = () => `dub25_anim_${key}`;
  mat.needsUpdate = true;
  return mat;
}

function makePool(parts, cap, castShadow = false, withAnim = false) {
  const meshes = [];
  let animArr = null;
  let animAttr = null;
  if (withAnim) {
    animArr = new Float32Array(cap * 2);
    animAttr = new THREE.InstancedBufferAttribute(animArr, 2);
    animAttr.setUsage(THREE.DynamicDrawUsage);
  }
  for (const p of parts) {
    const geo = p.geo.clone();
    if (withAnim) geo.setAttribute('aAnim', animAttr);
    const im = new THREE.InstancedMesh(geo, p.mat, cap);
    im.frustumCulled = false;
    im.castShadow = castShadow;
    im.receiveShadow = true;
    im.count = 0;
    meshes.push(im);
  }
  return { meshes, cap, animArr, animAttr };
}

export class DublinParksManager {
  constructor(scene, parksData, physics, groundY = 4.68, waterY = 2.4) {
    this.scene = scene;
    this.data = parksData || {};
    this.physics = physics;
    this.groundY = groundY;
    this.waterY = waterY;
    this.ready = false;

    this.group = new THREE.Group();
    this.group.name = 'DublinLivingParks';
    this.scene.add(this.group);

    this.windUniform = { value: 0 };
    this._lastStaticPos = new THREE.Vector3(1e9, 0, 1e9);
    this._staticDirty = true;
    // v29: Smashable inanimate park props (fences, gate piers, benches, gym frames, picnics, bushes — NEVER people/dogs/birds!)
    this._smashState = new Map();
    this._activeSmashed = [];

    // Data arrays
    this.bushes = this.data.bushes || [];
    this.fences = this.data.fences || [];
    this.gatePiers = this.data.gate_piers || [];
    this.benches = this.data.benches || [];
    this.gyms = this.data.gyms || [];
    this.picnics = this.data.picnics || [];

    this.exercisers = (this.data.exercisers || []).map((e) => ({
      x: e[0], z: e[1], yaw: e[2], pose: e[3], phase: e[4],
    }));

    this.dogs = (this.data.dogs || []).map((d) => ({
      cx: d.cx, cz: d.cz, rx: d.rx, rz: d.rz,
      breed: d.breed, speed: d.speed, angle: d.phase,
      stride: d.phase * 3.0, mode: d.mode,
      x: d.cx, z: d.cz, yaw: 0,
    }));

    this.birds = (this.data.birds || []).map((b) => ({
      hx: b.x, hz: b.z, x: b.x, y: b.isWater ? (b.z > 900 ? 3.98 : (b.x < -1300 && b.z < 260 ? 4.20 : waterY)) : groundY,
      z: b.z, yaw: b.yaw, sp: b.sp, phase: b.phase, isWater: !!b.isWater,
      flight: 0, flyTimer: 0, flyYaw: b.yaw, flyH: 0,
    }));

    this.kickabouts = (this.data.kickabouts || []).map((k, i) => ({
      ...k, phase: i * 1.1, ballT: 0, fromIdx: 0, toIdx: 1,
    }));

    // Spatial hash grids (200m cells) -> <0.02ms CPU outside parks, identical 100% density inside parks!
    this._bushGrid = buildSpatialGrid(this.bushes, (b) => b[0], (b) => b[1]);
    this._fenceGrid = buildSpatialGrid(this.fences, (f) => f[0], (f) => f[1]);
    this._pierGrid = buildSpatialGrid(this.gatePiers, (p) => p[0], (p) => p[1]);
    this._benchGrid = buildSpatialGrid(this.benches, (p) => p[0], (p) => p[1]);
    this._gymGrid = buildSpatialGrid(this.gyms, (p) => p[0], (p) => p[1]);
    this._picnicGrid = buildSpatialGrid(this.picnics, (p) => p[0], (p) => p[1]);
    this._dogGrid = buildSpatialGrid(this.dogs, (d) => d.cx, (d) => d.cz);
    this._birdGrid = buildSpatialGrid(this.birds, (b) => b.hx, (b) => b.hz);
    this._exGrid = buildSpatialGrid(this.exercisers, (e) => e.x, (e) => e.z);
    this._kickGrid = buildSpatialGrid(this.kickabouts, (k) => k.cx, (k) => k.cz);
    this._hadDogs = true;
    this._hadBirds = true;
    this._hadEx = true;
    this._hadBalls = true;

    // v32: Iconic Phoenix Park Fallow Deer Herds (48 graceful grazing/bounding fallow deer!)
    this.deer = [];
    this._buildPhoenixDeerHerds();

    // Pools
    this.bushPools = [];
    this.fenceIronPool = null;
    this.fencePierPool = null;
    this.fenceTimberPool = null;
    this.gymPool = null;
    this.picnicPool = null;
    this.benchPool = null;
    this.ballPool = null;
    this.dogPools = [];
    this.birdPools = [];
    this.exPools = [];
  }

  async loadAssets(loader, maxAniso = 8, sharedUniforms = null) {
    const gltf = await new Promise((resolve) => {
      loader.load(
        './assets/models/dublin_park_assets.glb?v=25',
        (g) => resolve(g),
        undefined,
        (err) => { console.warn('dublin_park_assets load warning:', err); resolve(null); }
      );
    });
    if (!gltf) return;

    gltf.scene.updateMatrixWorld(true);
    const seenShrubs = new Set();
    let vcolMat = null;

    gltf.scene.traverse((ch) => {
      if (!ch.isMesh) return;
      const m = Array.isArray(ch.material) ? ch.material[0] : ch.material;
      if (!m) return;
      for (const tk of ['map', 'normalMap', 'roughnessMap']) {
        if (m[tk]) m[tk].anisotropy = maxAniso;
      }
      const mn = (m.name || '').toLowerCase();
      if (mn.includes('park_shrubs') && !seenShrubs.has(m.uuid)) {
        seenShrubs.add(m.uuid);
        injectShrubShader(m, this.windUniform, sharedUniforms, mn);
      } else if (mn.includes('park_vcol')) {
        m.vertexColors = true;
        m.roughness = 0.72;
        m.metalness = 0.04;
        if ('envMapIntensity' in m) m.envMapIntensity = 0.72;
        vcolMat = m;
      }
    });

    const addPool = (pool) => {
      for (const im of pool.meshes) this.group.add(im);
      return pool;
    };

    // 1. 8 Botanical Bush/Hedge/Flowerbed/Fern Pools
    for (let i = 0; i < BUSH_NAMES.length; i++) {
      const parts = extractSubMeshes(gltf.scene, BUSH_NAMES[i]);
      this.bushPools.push(parts.length ? addPool(makePool(parts, 920, false, false)) : null);
    }

    // 2. Fences, Gate Piers, Gyms, Picnics, Benches & Footballs
    const fIron = extractSubMeshes(gltf.scene, 'fence00_georgian_iron');
    const fPier = extractSubMeshes(gltf.scene, 'fence01_gate_pier');
    const fTimb = extractSubMeshes(gltf.scene, 'fence02_timber_post');
    const gFrm  = extractSubMeshes(gltf.scene, 'prop00_gym_frame');
    const pBlk  = extractSubMeshes(gltf.scene, 'prop01_picnic_blanket');
    const pBnc  = extractSubMeshes(gltf.scene, 'prop02_park_bench');
    const pBal  = extractSubMeshes(gltf.scene, 'prop03_football');

    if (fIron.length) this.fenceIronPool = addPool(makePool(fIron, 750, false, false));
    if (fPier.length) this.fencePierPool = addPool(makePool(fPier, 140, false, false));
    if (fTimb.length) this.fenceTimberPool = addPool(makePool(fTimb, 420, false, false));
    if (gFrm.length)  this.gymPool = addPool(makePool(gFrm, 18, true, false));
    if (pBlk.length)  this.picnicPool = addPool(makePool(pBlk, 48, false, false));
    if (pBnc.length)  this.benchPool = addPool(makePool(pBnc, 180, false, false));
    if (pBal.length)  this.ballPool = addPool(makePool(pBal, 24, false, false));

    // 3. 4 Animated Dog Breeds (skip tiny 3px shadow-pass draw calls for smooth FPS!)
    const dogMat = vcolMat ? makeAnimatedVColMat(vcolMat, 'dog', 'dog', sharedUniforms) : null;
    for (let i = 0; i < DOG_NAMES.length; i++) {
      const parts = extractSubMeshes(gltf.scene, DOG_NAMES[i]).map((p) => ({ geo: p.geo, mat: dogMat || p.mat }));
      this.dogPools.push(parts.length ? addPool(makePool(parts, 64, false, true)) : null);
    }

    // 4. 3 Animated Park Birds
    const birdMat = vcolMat ? makeAnimatedVColMat(vcolMat, 'bird', 'bird', sharedUniforms) : null;
    for (let i = 0; i < BIRD_NAMES.length; i++) {
      const parts = extractSubMeshes(gltf.scene, BIRD_NAMES[i]).map((p) => ({ geo: p.geo, mat: birdMat || p.mat }));
      this.birdPools.push(parts.length ? addPool(makePool(parts, 220, false, true)) : null);
    }

    // 5. 3 Animated Park Exercisers
    const exModes = ['ex_jacks', 'ex_yoga', 'ex_pushup'];
    for (let i = 0; i < EX_NAMES.length; i++) {
      const exMat = vcolMat ? makeAnimatedVColMat(vcolMat, exModes[i], exModes[i], sharedUniforms) : null;
      const parts = extractSubMeshes(gltf.scene, EX_NAMES[i]).map((p) => ({ geo: p.geo, mat: exMat || p.mat }));
      this.exPools.push(parts.length ? addPool(makePool(parts, 72, false, true)) : null);
    }

    this.ready = true;
    this._staticDirty = true;
  }

  _buildPhoenixDeerHerds() {
    // 6 famous Phoenix Park grazing pastures (Fifteen Acres, Papal Cross, Aras South Lawn, Magazine Fort Slope, Wellington Meadow)
    const herds = [
      { cx: -6060, cz: -1620, r: 95, count: 10 },
      { cx: -5740, cz: -1780, r: 85, count: 9 },
      { cx: -6240, cz: -1860, r: 90, count: 8 },
      { cx: -5480, cz: -1990, r: 70, count: 7 },
      { cx: -5180, cz: -1090, r: 75, count: 7 },
      { cx: -4540, cz: -1160, r: 65, count: 7 },
    ];
    const coatMat = new THREE.MeshStandardMaterial({ color: 0xb68652, roughness: 0.84, metalness: 0.02 });
    const darkCoatMat = new THREE.MeshStandardMaterial({ color: 0x7c5a38, roughness: 0.86, metalness: 0.02 });
    const rumpMat = new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.88 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb4, roughness: 0.72 });

    const bodyGeo = new THREE.BoxGeometry(0.46, 0.50, 1.18);
    const rumpGeo = new THREE.BoxGeometry(0.40, 0.36, 0.22);
    const neckGeo = new THREE.BoxGeometry(0.24, 0.56, 0.28);
    const headGeo = new THREE.BoxGeometry(0.24, 0.24, 0.42);
    const legGeo  = new THREE.BoxGeometry(0.11, 0.72, 0.11);
    const antGeo  = new THREE.BoxGeometry(0.05, 0.48, 0.05);

    this.deerGroup = new THREE.Group();
    this.deerGroup.name = 'PhoenixParkFallowDeer';
    this.group.add(this.deerGroup);

    let seed = 3209;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    for (const h of herds) {
      for (let i = 0; i < h.count; i++) {
        const ang = rnd() * Math.PI * 2;
        const rad = Math.sqrt(rnd()) * h.r;
        const hx = h.cx + Math.cos(ang) * rad;
        const hz = h.cz + Math.sin(ang) * rad;
        const isBuck = (i % 3 === 0);
        const mat = (i % 4 === 0) ? darkCoatMat : coatMat;

        const g = new THREE.Group();
        const body = new THREE.Mesh(bodyGeo, mat); body.position.set(0, 0.88, 0); g.add(body);
        const rump = new THREE.Mesh(rumpGeo, rumpMat); rump.position.set(0, 0.90, 0.58); g.add(rump);

        const neckPivot = new THREE.Group();
        neckPivot.position.set(0, 1.04, -0.46);
        const neck = new THREE.Mesh(neckGeo, mat); neck.position.set(0, 0.24, -0.06); neck.rotation.x = 0.26; neckPivot.add(neck);
        const head = new THREE.Mesh(headGeo, mat); head.position.set(0, 0.50, -0.22); neckPivot.add(head);
        if (isBuck) {
          const al = new THREE.Mesh(antGeo, antlerMat); al.position.set(-0.14, 0.76, -0.14); al.rotation.z = 0.38; neckPivot.add(al);
          const ar = new THREE.Mesh(antGeo, antlerMat); ar.position.set( 0.14, 0.76, -0.14); ar.rotation.z = -0.38; neckPivot.add(ar);
        }
        g.add(neckPivot);

        const legs = [];
        const legOffsets = [[-0.16, -0.42], [0.16, -0.42], [-0.16, 0.42], [0.16, 0.42]];
        for (const [lx, lz] of legOffsets) {
          const lm = new THREE.Mesh(legGeo, mat);
          lm.position.set(lx, 0.36, lz);
          g.add(lm);
          legs.push(lm);
        }

        const sc = isBuck ? 1.08 : 0.94;
        g.scale.setScalar(sc);
        g.position.set(hx, this.groundY, hz);
        g.visible = false;
        this.deerGroup.add(g);

        this.deer.push({
          group: g, neckPivot, legs,
          hx, hz, x: hx, z: hz,
          yaw: rnd() * Math.PI * 2,
          phase: rnd() * 20,
          fleeTimer: 0, fleeYaw: 0,
        });
      }
    }
  }

  _placeWithSmash(item, x, z, yaw, baseScale = 1.0) {
    const sm = this._smashState.get(item);
    if (sm) {
      const fade = sm.age > (sm.maxAge - 1.2) ? Math.max(0.01, (sm.maxAge - sm.age) / 1.2) : 1.0;
      _DUMMY.position.set(sm.x, sm.y, sm.z);
      _DUMMY.rotation.set(sm.rx, sm.ry, sm.rz);
      _DUMMY.scale.setScalar(baseScale * fade);
    } else {
      _DUMMY.position.set(x, this.groundY, z);
      _DUMMY.rotation.set(0, yaw, 0);
      _DUMMY.scale.setScalar(baseScale);
    }
    _DUMMY.updateMatrix();
  }

  /**
   * v29: Smash inanimate park elements (benches, railings, fences, gate piers, gym frames, picnic props, bushes).
   * Strictly NEVER touches people (exercisers/kickabouts), dogs, or birds!
   */
  checkParkPropSmash(actorPos, actorVel, hitRadius = 3.1, minY = 0, maxY = 16, onSmash = null) {
    if (!this.ready || !actorPos) return 0;
    if (minY > this.groundY + 3.4 || maxY < this.groundY - 0.8) return 0;

    const ax = actorPos.x, az = actorPos.z;
    const avx = actorVel ? actorVel.x : 0;
    const avz = actorVel ? actorVel.z : 0;
    const aSpd = Math.hypot(avx, avz);
    let hits = 0;

    const trySmash = (item, ix, iz, iyaw, itemR, isMetal, heavy = 1.0) => {
      if (this._smashState.has(item)) return;
      const dx = ix - ax, dz = iz - az;
      const rr = hitRadius + itemR;
      const dSq = dx * dx + dz * dz;
      if (dSq > rr * rr) return;

      const d = Math.max(0.15, Math.sqrt(dSq));
      let dirX = dx / d, dirZ = dz / d;
      if (aSpd > 2.0) {
        dirX = dirX * 0.55 + (avx / aSpd) * 0.45;
        dirZ = dirZ * 0.55 + (avz / aSpd) * 0.45;
        const n = Math.max(0.01, Math.hypot(dirX, dirZ));
        dirX /= n; dirZ /= n;
      }
      const sideX = -dirZ, sideZ = dirX;
      const sideBias = (Math.random() - 0.5) * 7.5;
      const burst = (13.0 + Math.min(18.0, aSpd * 0.55) + Math.random() * 5.0) / heavy;

      const st = {
        item,
        x: ix, y: this.groundY + 0.12, z: iz,
        vx: dirX * burst + sideX * sideBias,
        vy: (8.0 + Math.random() * 6.5) / Math.sqrt(heavy),
        vz: dirZ * burst + sideZ * sideBias,
        rx: 0, ry: iyaw, rz: 0,
        avx: (Math.random() - 0.5) * 10.5,
        avy: (Math.random() - 0.5) * 9.0,
        avz: (Math.random() - 0.5) * 10.5,
        age: 0,
        maxAge: 24.0,
        resting: false,
      };
      this._smashState.set(item, st);
      this._activeSmashed.push(st);
      this._staticDirty = true;
      hits++;
      if (onSmash) onSmash(isMetal);
    };

    const qR = hitRadius + 3.0;
    queryGrid(this._fenceGrid, ax, az, qR, (f) => trySmash(f, f[0], f[1], f[2], 1.15, f[3] !== 2, 1.0));
    queryGrid(this._pierGrid, ax, az, qR, (p) => trySmash(p, p[0], p[1], p[2], 0.95, false, 1.35));
    queryGrid(this._benchGrid, ax, az, qR, (p) => trySmash(p, p[0], p[1], p[2], 1.10, false, 0.95));
    queryGrid(this._gymGrid, ax, az, qR, (p) => trySmash(p, p[0], p[1], p[2], 1.65, true, 1.25));
    queryGrid(this._picnicGrid, ax, az, qR, (p) => trySmash(p, p[0], p[1], p[2], 1.25, false, 0.72));
    queryGrid(this._bushGrid, ax, az, qR, (b) => trySmash(b, b[0], b[1], b[2], 0.85 * b[3], false, 0.80));
    return hits;
  }

  /** Radial T-Rex Roar shockwave: blasts ALL inanimate park furniture, fences & bushes within `radius` (NEVER dogs/birds/deer/people!). */
  smashInRadius(originPos, radius) {
    if (!this.ready || !originPos || radius <= 0) return 0;
    const ax = originPos.x, az = originPos.z;
    const r2 = radius * radius;
    let hits = 0;

    const tryBlast = (item, ix, iz, iyaw, mass) => {
      if (this._smashState.has(item)) return;
      const dx = ix - ax, dz = iz - az;
      const dSq = dx * dx + dz * dz;
      if (dSq > r2) return;
      const d = Math.sqrt(dSq) || 0.1;
      const nx = dx / d, nz = dz / d;
      const falloff = 1.0 - (d / radius) * 0.45;
      const kick = ((14.5 + falloff * 14.0) / mass) + Math.random() * 3.5;
      const st = {
        item,
        x: ix, y: this.groundY, z: iz,
        vx: nx * kick + (Math.random() - 0.5) * 4.0,
        vy: ((7.5 + falloff * 7.0) / Math.sqrt(mass)) + Math.random() * 4.5,
        vz: nz * kick + (Math.random() - 0.5) * 4.0,
        rx: 0, ry: iyaw || 0, rz: 0,
        avx: (Math.random() - 0.5) * 10.0,
        avy: (Math.random() - 0.5) * 8.0,
        avz: (Math.random() > 0.5 ? 1 : -1) * (5.5 + Math.random() * 5.0),
        age: 0,
        maxAge: 24.0,
        resting: false,
      };
      this._smashState.set(item, st);
      this._activeSmashed.push(st);
      this._staticDirty = true;
      hits++;
    };

    const qR = radius + 3.0;
    queryGrid(this._fenceGrid, ax, az, qR, (f) => tryBlast(f, f[0], f[1], f[2], 1.0));
    queryGrid(this._pierGrid, ax, az, qR, (p) => tryBlast(p, p[0], p[1], p[2], 1.35));
    queryGrid(this._benchGrid, ax, az, qR, (p) => tryBlast(p, p[0], p[1], p[2], 0.95));
    queryGrid(this._gymGrid, ax, az, qR, (p) => tryBlast(p, p[0], p[1], p[2], 1.25));
    queryGrid(this._picnicGrid, ax, az, qR, (p) => tryBlast(p, p[0], p[1], p[2], 0.72));
    queryGrid(this._bushGrid, ax, az, qR, (b) => tryBlast(b, b[0], b[1], b[2], 0.80));
    return hits;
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

  _refreshStatic(actorPos, camFwd = null) {
    const ax = actorPos.x, az = actorPos.z;
    const hasCone = !!camFwd;
    const cfx = camFwd ? camFwd.x : 0;
    const cfz = camFwd ? camFwd.z : 0;

    // 1. Bushes & Flowerbeds (radius 340m via spatial grid + behind-camera cone cull!)
    const bMaxR = 340.0, bMax2 = bMaxR * bMaxR;
    const bCounts = new Array(8).fill(0);
    queryGrid(this._bushGrid, ax, az, bMaxR, (b) => {
      const dx = b[0] - ax, dz = b[1] - az;
      const dSq = dx * dx + dz * dz;
      if (dSq > bMax2) return;
      if (hasCone && dSq > 3025.0 && (dx * cfx + dz * cfz) < -0.25 * Math.sqrt(dSq)) return;
      const ti = b[4];
      const pool = this.bushPools[ti];
      if (!pool || bCounts[ti] >= pool.cap) return;
      const slot = bCounts[ti]++;
      this._placeWithSmash(b, b[0], b[1], b[2], b[3] * 1.16);
      for (const im of pool.meshes) im.setMatrixAt(slot, _DUMMY.matrix);
    });
    for (let ti = 0; ti < this.bushPools.length; ti++) {
      const pool = this.bushPools[ti];
      if (!pool) continue;
      const cnt = bCounts[ti];
      for (const im of pool.meshes) {
        im.count = cnt;
        im.visible = cnt > 0;
        if (cnt > 0) this._markRange(im.instanceMatrix, cnt * 16);
      }
    }

    // 2. Georgian Iron Railings & Coastal Timber Fences (radius 360m via spatial grid + cone cull!)
    const fMaxR = 360.0, fMax2 = fMaxR * fMaxR;
    let ironC = 0, timbC = 0;
    queryGrid(this._fenceGrid, ax, az, fMaxR, (f) => {
      const dx = f[0] - ax, dz = f[1] - az;
      const dSq = dx * dx + dz * dz;
      if (dSq > fMax2) return;
      if (hasCone && dSq > 3025.0 && (dx * cfx + dz * cfz) < -0.25 * Math.sqrt(dSq)) return;
      const pool = f[3] === 2 ? this.fenceTimberPool : this.fenceIronPool;
      if (!pool) return;
      const slot = f[3] === 2 ? timbC : ironC;
      if (slot >= pool.cap) return;
      if (f[3] === 2) timbC++; else ironC++;
      this._placeWithSmash(f, f[0], f[1], f[2], 1.0);
      for (const im of pool.meshes) im.setMatrixAt(slot, _DUMMY.matrix);
    });
    const flushPool = (pool, cnt) => {
      if (!pool) return;
      for (const im of pool.meshes) {
        im.count = cnt;
        im.visible = cnt > 0;
        if (cnt > 0) this._markRange(im.instanceMatrix, cnt * 16);
      }
    };
    flushPool(this.fenceIronPool, ironC);
    flushPool(this.fenceTimberPool, timbC);

    // 3. Granite Gate Piers, Benches, Gyms & Picnic Blankets
    const placeSimple = (grid, pool, maxR) => {
      if (!pool) return;
      const m2 = maxR * maxR;
      let cnt = 0;
      queryGrid(grid, ax, az, maxR, (p) => {
        if (cnt >= pool.cap) return;
        const dx = p[0] - ax, dz = p[1] - az;
        const dSq = dx * dx + dz * dz;
        if (dSq > m2) return;
        if (hasCone && dSq > 3025.0 && (dx * cfx + dz * cfz) < -0.25 * Math.sqrt(dSq)) return;
        this._placeWithSmash(p, p[0], p[1], p[2], 1.0);
        for (const im of pool.meshes) im.setMatrixAt(cnt, _DUMMY.matrix);
        cnt++;
      });
      flushPool(pool, cnt);
    };
    placeSimple(this._pierGrid, this.fencePierPool, 360.0);
    placeSimple(this._benchGrid, this.benchPool, 290.0);
    placeSimple(this._gymGrid, this.gymPool, 340.0);
    placeSimple(this._picnicGrid, this.picnicPool, 260.0);

    this._lastStaticPos.set(ax, 0, az);
    if (camFwd) {
      if (!this._lastStaticFwd) this._lastStaticFwd = new THREE.Vector3();
      this._lastStaticFwd.copy(camFwd);
    }
    this._staticDirty = false;
  }

  update(dt, elapsed, actorPos, camY = 20.0, camFwd = null) {
    if (!this.ready || !actorPos) return;
    this.windUniform.value = elapsed;

    // v29: Step smashed park prop flying/bouncing rigid bodies & auto-respawn
    if (this._activeSmashed.length > 0) {
      let anyMoving = false;
      for (let i = this._activeSmashed.length - 1; i >= 0; i--) {
        const st = this._activeSmashed[i];
        st.age += dt;
        if (st.age >= st.maxAge) {
          this._smashState.delete(st.item);
          this._activeSmashed.splice(i, 1);
          this._staticDirty = true;
          continue;
        }
        if (st.age > st.maxAge - 1.25) anyMoving = true;
        if (!st.resting) {
          st.vy -= 26.0 * dt;
          st.x += st.vx * dt;
          st.y += st.vy * dt;
          st.z += st.vz * dt;
          st.rx += st.avx * dt;
          st.ry += st.avy * dt;
          st.rz += st.avz * dt;
          if (st.y <= this.groundY + 0.14) {
            st.y = this.groundY + 0.14;
            if (Math.abs(st.vy) > 1.8) {
              st.vy = -st.vy * 0.36;
              st.vx *= 0.68;
              st.vz *= 0.68;
              st.avx *= 0.62;
              st.avy *= 0.62;
              st.avz *= 0.62;
            } else {
              st.vy = 0;
              st.vx *= Math.max(0, 1.0 - dt * 5.5);
              st.vz *= Math.max(0, 1.0 - dt * 5.5);
              st.avx *= Math.max(0, 1.0 - dt * 6.0);
              st.avy *= Math.max(0, 1.0 - dt * 6.0);
              st.avz *= Math.max(0, 1.0 - dt * 6.0);
              if (Math.hypot(st.vx, st.vz) < 0.25) st.resting = true;
            }
          }
          anyMoving = true;
        }
      }
      if (anyMoving) this._staticDirty = true;
    }

    const ax = actorPos.x, az = actorPos.z;
    const rotChanged = camFwd && this._lastStaticFwd && (camFwd.x * this._lastStaticFwd.x + camFwd.z * this._lastStaticFwd.z) < 0.90;
    if (this._staticDirty || rotChanged || (ax - this._lastStaticPos.x) ** 2 + (az - this._lastStaticPos.z) ** 2 > 324.0) {
      this._refreshStatic(actorPos, camFwd);
    }

    // 1. Animated Dogs running & trotting across park lawns (spatial-grid culled!)
    const dogMaxR = 220.0, dogMax2 = dogMaxR * dogMaxR;
    const dogCounts = [0, 0, 0, 0];
    let totalDogs = 0;
    queryGrid(this._dogGrid, ax, az, dogMaxR, (d) => {
      const dx0 = d.cx - ax, dz0 = d.cz - az;
      if (dx0 * dx0 + dz0 * dz0 > dogMax2) return;
      const pool = this.dogPools[d.breed];
      if (!pool || dogCounts[d.breed] >= pool.cap) return;
      d.angle += d.speed * dt;
      d.stride += dt * (d.mode === 0 ? 11.5 : 8.0);
      const nx = d.cx + Math.cos(d.angle) * d.rx;
      const nz = d.cz + (d.mode === 0 ? Math.sin(d.angle * 2.0) * 0.5 : Math.sin(d.angle)) * d.rz;
      const vx = nx - d.x, vz = nz - d.z;
      if (Math.hypot(vx, vz) > 1e-4) d.yaw = Math.atan2(-vx, -vz);
      d.x = nx; d.z = nz;

      const slot = dogCounts[d.breed]++;
      totalDogs++;
      _TMP_POS.set(d.x, this.groundY, d.z);
      _TMP_EULER.set(0, d.yaw, 0, 'YXZ');
      _TMP_QUAT.setFromEuler(_TMP_EULER);
      _TMP_M.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE);
      for (const im of pool.meshes) im.setMatrixAt(slot, _TMP_M);
      pool.animArr[slot * 2] = d.stride;
      pool.animArr[slot * 2 + 1] = d.mode === 0 ? 1.15 : 0.78;
    });
    if (totalDogs > 0 || this._hadDogs) {
      this._hadDogs = totalDogs > 0;
      for (let bi = 0; bi < this.dogPools.length; bi++) {
        const pool = this.dogPools[bi];
        if (!pool) continue;
        const cnt = dogCounts[bi];
        for (const im of pool.meshes) {
          im.count = cnt;
          im.visible = cnt > 0;
          if (cnt > 0) this._markRange(im.instanceMatrix, cnt * 16);
        }
        if (cnt > 0 && pool.animAttr) this._markRange(pool.animAttr, cnt * 2);
      }
    }

    // 2. Animated Park Birds (Pigeons w/ interactive scatter-flight, Irish Hooded Crows, Mallard Ducks!)
    const birdMaxR = 180.0, birdMax2 = birdMaxR * birdMaxR;
    const birdCounts = [0, 0, 0];
    let totalBirds = 0;
    const actorLow = actorPos.y < this.groundY + 20.0;
    queryGrid(this._birdGrid, ax, az, birdMaxR, (b) => {
      const dx = b.x - ax, dz = b.z - az;
      const dSq = dx * dx + dz * dz;
      if (dSq > birdMax2) return;
      const pool = this.birdPools[b.sp];
      if (!pool || birdCounts[b.sp] >= pool.cap) return;

      b.phase += dt * (b.flight > 0.1 ? 6.5 : 3.2);
      if (b.isWater) {
        const ang = b.phase * 0.12;
        const nx = b.hx + Math.cos(ang) * 4.2;
        const nz = b.hz + Math.sin(ang * 0.8) * 3.0;
        b.yaw = Math.atan2(-(nx - b.x), -(nz - b.z));
        b.x = nx; b.z = nz;
        b.y = (b.hz > 900 ? 3.98 : (b.hx < -1300 && b.hz < 260 ? 4.20 : this.waterY)) + Math.sin(b.phase) * 0.03;
      } else {
        if (actorLow && dSq < 22.0 * 22.0 && b.flyTimer <= 0 && b.sp < 2) {
          b.flyTimer = 5.5 + (b.phase * 10 | 0) % 5 * 0.6;
          b.flyYaw = Math.atan2(-dx, -dz) + (((b.phase * 13 | 0) % 7) - 3) * 0.25;
        }
        if (b.flyTimer > 0) {
          b.flyTimer -= dt;
          const fFrac = Math.sin(Math.min(1.0, b.flyTimer / 5.5) * Math.PI);
          b.flight = Math.min(1.0, b.flight + dt * 5.0);
          b.flyYaw += dt * (b.hx > 0 ? 0.55 : -0.55);
          b.x += -Math.sin(b.flyYaw) * 7.5 * dt;
          b.z += -Math.cos(b.flyYaw) * 7.5 * dt;
          b.y = this.groundY + fFrac * (7.5 + (Math.abs(b.hx | 0) % 4) * 1.8);
          b.yaw = b.flyYaw;
          if (b.flyTimer <= 0) {
            b.x = b.hx; b.z = b.hz; b.y = this.groundY; b.flight = 0;
          }
        } else {
          b.flight = Math.max(0, b.flight - dt * 3.0);
          const ang = b.phase * 0.18;
          const nx = b.hx + Math.cos(ang) * 1.4;
          const nz = b.hz + Math.sin(ang * 1.3) * 1.4;
          if (Math.hypot(nx - b.x, nz - b.z) > 1e-4) b.yaw = Math.atan2(-(nx - b.x), -(nz - b.z));
          b.x = nx; b.z = nz; b.y = this.groundY;
        }
      }

      const slot = birdCounts[b.sp]++;
      totalBirds++;
      _TMP_POS.set(b.x, b.y, b.z);
      _TMP_EULER.set(0, b.yaw, 0, 'YXZ');
      _TMP_QUAT.setFromEuler(_TMP_EULER);
      _TMP_M.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE);
      for (const im of pool.meshes) im.setMatrixAt(slot, _TMP_M);
      pool.animArr[slot * 2] = b.phase;
      pool.animArr[slot * 2 + 1] = b.flight;
    });
    if (totalBirds > 0 || this._hadBirds) {
      this._hadBirds = totalBirds > 0;
      for (let si = 0; si < this.birdPools.length; si++) {
        const pool = this.birdPools[si];
        if (!pool) continue;
        const cnt = birdCounts[si];
        for (const im of pool.meshes) {
          im.count = cnt;
          im.visible = cnt > 0;
          if (cnt > 0) this._markRange(im.instanceMatrix, cnt * 16);
        }
        if (cnt > 0 && pool.animAttr) this._markRange(pool.animAttr, cnt * 2);
      }
    }

    // 3. Animated Outdoor Park Exercisers (Jumping Jacks, Yoga Warrior, Push-Ups!)
    const exMaxR = 215.0, exMax2 = exMaxR * exMaxR;
    const exCounts = [0, 0, 0];
    let totalEx = 0;
    const exSpeeds = [5.2, 1.45, 2.8];
    queryGrid(this._exGrid, ax, az, exMaxR, (e) => {
      const dx = e.x - ax, dz = e.z - az;
      if (dx * dx + dz * dz > exMax2) return;
      const pool = this.exPools[e.pose];
      if (!pool || exCounts[e.pose] >= pool.cap) return;
      e.phase += dt * exSpeeds[e.pose];
      const slot = exCounts[e.pose]++;
      totalEx++;
      _TMP_POS.set(e.x, this.groundY, e.z);
      _TMP_EULER.set(0, e.yaw, 0, 'YXZ');
      _TMP_QUAT.setFromEuler(_TMP_EULER);
      _TMP_M.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE);
      for (const im of pool.meshes) im.setMatrixAt(slot, _TMP_M);
      pool.animArr[slot * 2] = e.phase;
      pool.animArr[slot * 2 + 1] = 1.0;
    });
    if (totalEx > 0 || this._hadEx) {
      this._hadEx = totalEx > 0;
      for (let pi = 0; pi < this.exPools.length; pi++) {
        const pool = this.exPools[pi];
        if (!pool) continue;
        const cnt = exCounts[pi];
        for (const im of pool.meshes) {
          im.count = cnt;
          im.visible = cnt > 0;
          if (cnt > 0) this._markRange(im.instanceMatrix, cnt * 16);
        }
        if (cnt > 0 && pool.animAttr) this._markRange(pool.animAttr, cnt * 2);
      }
    }

    // 4. Live Bouncing Footballs in Park Kickabouts!
    if (this.ballPool && this.kickabouts.length) {
      let bCnt = 0;
      const kMaxR = 240.0, kMax2 = kMaxR * kMaxR;
      queryGrid(this._kickGrid, ax, az, kMaxR, (k) => {
        if ((k.cx - ax) ** 2 + (k.cz - az) ** 2 > kMax2 || bCnt >= this.ballPool.cap) return;
        k.ballT += dt * 0.65;
        if (k.ballT >= 1.0) {
          k.ballT -= 1.0;
          k.fromIdx = k.toIdx;
          k.toIdx = (k.toIdx + 1 + ((k.phase | 0) % 2)) % k.players.length;
        }
        const p0 = k.players[k.fromIdx];
        const p1 = k.players[k.toIdx];
        const bx = k.cx + p0[0] + (p1[0] - p0[0]) * k.ballT;
        const bz = k.cz + p0[1] + (p1[1] - p0[1]) * k.ballT;
        const arcY = Math.sin(k.ballT * Math.PI) * 2.1;
        _DUMMY.position.set(bx, this.groundY + arcY, bz);
        _DUMMY.rotation.set(elapsed * 4.0, elapsed * 3.0, 0);
        _DUMMY.scale.set(1.25, 1.25, 1.25);
        _DUMMY.updateMatrix();
        for (const im of this.ballPool.meshes) im.setMatrixAt(bCnt, _DUMMY.matrix);
        bCnt++;
      });
      if (bCnt > 0 || this._hadBalls) {
        this._hadBalls = bCnt > 0;
        for (const im of this.ballPool.meshes) {
          im.count = bCnt;
          im.visible = bCnt > 0;
          if (bCnt > 0) im.instanceMatrix.needsUpdate = true;
        }
      }
    }

    // 5. v32: Iconic Phoenix Park Fallow Deer Herds (graze peacefully, bound away gracefully if T-Rex approaches!)
    if (this.deer && this.deer.length) {
      const deerR2 = 290.0 * 290.0;
      for (let i = 0; i < this.deer.length; i++) {
        const d = this.deer[i];
        const dx = d.x - ax, dz = d.z - az;
        const dSq = dx * dx + dz * dz;
        if (dSq > deerR2) {
          d.group.visible = false;
          continue;
        }
        d.group.visible = true;
        d.phase += dt * (d.fleeTimer > 0 ? 10.5 : 2.1);

        if (actorLow && dSq < 44.0 * 44.0 && d.fleeTimer <= 0) {
          d.fleeTimer = 4.2;
          d.fleeYaw = Math.atan2(-dx, -dz) + (((i * 7) % 5) - 2) * 0.18;
        }
        if (d.fleeTimer > 0) {
          d.fleeTimer -= dt;
          const spd = 8.4;
          d.x += -Math.sin(d.fleeYaw) * spd * dt;
          d.z += -Math.cos(d.fleeYaw) * spd * dt;
          // Gently keep within pasture radius so herds stay in Phoenix Park
          const hdx = d.x - d.hx, hdz = d.z - d.hz;
          if (Math.hypot(hdx, hdz) > 125.0) {
            d.fleeYaw = Math.atan2(hdx, hdz);
          }
          d.yaw = d.fleeYaw;
          const hop = Math.abs(Math.sin(d.phase)) * 0.42;
          d.group.position.set(d.x, this.groundY + hop, d.z);
          d.neckPivot.rotation.x = -0.12;
          const sw = Math.sin(d.phase) * 0.65;
          d.legs[0].rotation.x = sw; d.legs[1].rotation.x = sw;
          d.legs[2].rotation.x = -sw; d.legs[3].rotation.x = -sw;
        } else {
          // Gentle slow stroll or head-down grass grazing
          const grazing = Math.sin(d.phase * 0.25 + i) > -0.25;
          if (!grazing) {
            const tx = d.hx + Math.cos(d.phase * 0.12 + i) * 18.0;
            const tz = d.hz + Math.sin(d.phase * 0.10 + i) * 18.0;
            const mx = tx - d.x, mz = tz - d.z;
            const md = Math.hypot(mx, mz);
            if (md > 0.3) {
              d.x += (mx / md) * 1.45 * dt;
              d.z += (mz / md) * 1.45 * dt;
              d.yaw = Math.atan2(-mx, -mz);
            }
            const sw = Math.sin(d.phase * 1.8) * 0.32;
            d.legs[0].rotation.x = sw; d.legs[1].rotation.x = -sw;
            d.legs[2].rotation.x = -sw; d.legs[3].rotation.x = sw;
            d.neckPivot.rotation.x = 0.08;
          } else {
            d.neckPivot.rotation.x = 0.85 + Math.sin(d.phase * 1.4) * 0.12;
            for (let li = 0; li < 4; li++) d.legs[li].rotation.x *= 0.85;
          }
          d.group.position.set(d.x, this.groundY, d.z);
        }
        d.group.rotation.y = d.yaw;
      }
    }
  }
}
