// Dublin 3D v26 — Photorealistic 2-Tier Multi-Blade GPU Park Grass & Wildflowers
//   with Zero-Cost Coarse Park-Proximity Skip (0 GPU tris when no park is nearby!)
//   - Tier A (Near): up to 52,000 5-blade diverging clumps (= 260,000 slender curved blades!) within 42m
//   - Tier B (Mid):  up to 28,000 3-blade slender meadow tufts (= 84,000 blades!) + wildflowers within 108m
//   - O(1) 32m coarse park-presence grid skips BOTH meshes completely in urban streets/water/Main Menu
//   - Altitude-adaptive blade count preserves 100% eye-level lushness while halving high-altitude overdraw
import * as THREE from 'three';

const PARK_CLASS = 5;
const COARSE_CELL_M = 32.0;

function buildCoarseParkGrid(rawMask, mw, mh, minX, minZ, sizeX, sizeZ) {
  const cw = Math.max(1, Math.ceil(sizeX / COARSE_CELL_M));
  const ch = Math.max(1, Math.ceil(sizeZ / COARSE_CELL_M));
  const grid = new Uint8Array(cw * ch);
  const pxPerCellX = mw / cw;
  const pxPerCellY = mh / ch;
  for (let cy = 0; cy < ch; cy++) {
    const y0 = Math.floor(cy * pxPerCellY);
    const y1 = Math.min(mh, Math.ceil((cy + 1) * pxPerCellY));
    for (let cx = 0; cx < cw; cx++) {
      const x0 = Math.floor(cx * pxPerCellX);
      const x1 = Math.min(mw, Math.ceil((cx + 1) * pxPerCellX));
      let hasPark = 0;
      for (let y = y0; y < y1 && !hasPark; y++) {
        const rowOff = y * mw;
        for (let x = x0; x < x1; x++) {
          if (rawMask[rowOff + x] > 80) { hasPark = 1; break; }
        }
      }
      grid[cy * cw + cx] = hasPark;
    }
  }
  return { grid, cw, ch, minX, minZ, cellM: COARSE_CELL_M };
}

function buildMaskFromSemantic(semanticMap) {
  const sw = semanticMap.w, sh = semanticMap.h;
  const mw = Math.ceil(sw / 2), mh = Math.ceil(sh / 2);
  const mask = new Uint8Array(mw * mh);
  const src = semanticMap.data;
  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      let all = 1;
      for (let dy = -1; dy <= 2 && all; dy++) {
        const sy = y * 2 + dy;
        if (sy < 0 || sy >= sh) { all = 0; break; }
        for (let dx = -1; dx <= 2; dx++) {
          const sx = x * 2 + dx;
          if (sx < 0 || sx >= sw || src[sy * sw + sx] !== PARK_CLASS) { all = 0; break; }
        }
      }
      mask[y * mw + x] = all ? 255 : 0;
    }
  }
  const tex = new THREE.DataTexture(mask, mw, mh, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.flipY = false;
  tex.needsUpdate = true;
  const sizeX = sw * semanticMap.res;
  const sizeZ = sh * semanticMap.res;
  return {
    tex,
    minX: semanticMap.xMin,
    minZ: semanticMap.zMin,
    sizeX,
    sizeZ,
    coarse: buildCoarseParkGrid(mask, mw, mh, semanticMap.xMin, semanticMap.zMin, sizeX, sizeZ),
  };
}

async function loadDedicatedParkMask(meta) {
  if (!meta || !meta.url) return null;
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = meta.url;
    });
    const sw = meta.w || img.naturalWidth;
    const sh = meta.h || img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, sw, sh);
    const rgba = ctx.getImageData(0, 0, sw, sh).data;
    c.width = 0; c.height = 0;

    const mw = Math.ceil(sw / 2), mh = Math.ceil(sh / 2);
    const out = new Uint8Array(mw * mh);
    for (let y = 0; y < mh; y++) {
      const sy0 = Math.min(sh - 1, y * 2);
      const sy1 = Math.min(sh - 1, y * 2 + 1);
      for (let x = 0; x < mw; x++) {
        const sx0 = Math.min(sw - 1, x * 2);
        const sx1 = Math.min(sw - 1, x * 2 + 1);
        out[y * mw + x] = Math.min(
          rgba[(sy0 * sw + sx0) * 4],
          rgba[(sy0 * sw + sx1) * 4],
          rgba[(sy1 * sw + sx0) * 4],
          rgba[(sy1 * sw + sx1) * 4]
        );
      }
    }
    const tex = new THREE.DataTexture(out, mw, mh, THREE.RedFormat, THREE.UnsignedByteType);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.flipY = false;
    tex.needsUpdate = true;
    const res = meta.res || 2.0;
    const minX = meta.x_min ?? -2260;
    const minZ = meta.z_min ?? -3040;
    const sizeX = sw * res;
    const sizeZ = sh * res;
    return {
      tex,
      minX,
      minZ,
      sizeX,
      sizeZ,
      coarse: buildCoarseParkGrid(out, mw, mh, minX, minZ, sizeX, sizeZ),
    };
  } catch (err) {
    console.warn('park_grass_mask load fallback:', err);
    return null;
  }
}

/** Build a diverging multi-blade grass clump geometry (each blade is slender & gracefully arched!). */
function makeClumpGeometry(numBlades, halfWidth, spreadR, archOut) {
  const positions = [];
  const colors = [];
  const normals = [];
  const indices = [];

  // Root-to-tip linear colors matched smoothly to Dublin meadow lawn (no dark black roots!)
  const cBot = [0.056, 0.094, 0.032];
  const cMid = [0.096, 0.144, 0.046];
  const cTip = [0.168, 0.214, 0.074];

  for (let b = 0; b < numBlades; b++) {
    const baseV = b * 5;
    const ang = (b / numBlades) * Math.PI * 2 + (b % 2) * 0.37;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const tx = -sa, tz = ca;
    const ox = ca * spreadR * (0.45 + 0.55 * ((b * 0.618) % 1));
    const oz = sa * spreadR * (0.45 + 0.55 * ((b * 0.618) % 1));
    const hScale = 0.78 + 0.38 * ((b * 0.754 + 0.2) % 1);
    const lean = archOut * (0.65 + 0.55 * ((b * 0.382) % 1));
    const w0 = halfWidth;
    const w1 = halfWidth * 0.58;

    positions.push(
      ox - tx * w0, 0.0, oz - tz * w0,
      ox + tx * w0, 0.0, oz + tz * w0,
      ox + ca * lean * 0.35 - tx * w1, 0.52 * hScale, oz + sa * lean * 0.35 - tz * w1,
      ox + ca * lean * 0.35 + tx * w1, 0.52 * hScale, oz + sa * lean * 0.35 + tz * w1,
      ox + ca * lean, 1.0 * hScale, oz + sa * lean
    );
    colors.push(
      ...cBot, ...cBot,
      ...cMid, ...cMid,
      ...cTip
    );
    for (let k = 0; k < 5; k++) normals.push(0, 1, 0);
    indices.push(baseV, baseV + 1, baseV + 2, baseV + 2, baseV + 1, baseV + 3, baseV + 2, baseV + 3, baseV + 4);
  }

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normals), 3));
  geo.setIndex(indices);
  return geo;
}

const UPWARD_NORMAL_FIX = `
  #include <normal_fragment_begin>
  // Override DoubleSide backface normal flip: BOTH sides of every grass blade catch sunlit sky light!
  normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
`;

export class DublinGrassField {
  constructor(scene, semanticMap, groundY = 4.68, lowEnd = false) {
    this.scene = scene;
    this.groundY = groundY;
    this.lowEnd = lowEnd;
    this.ready = false;
    this.nearMesh = null;
    this.midMesh = null;
    this.nearMaxCount = 0;
    this.midMaxCount = 0;
    this.maskTex = null;
    this._coarse = null;
    this._semanticMap = semanticMap;
  }

  async init(grassMaskMeta = null) {
    let info = await loadDedicatedParkMask(grassMaskMeta);
    if (!info && this._semanticMap && this._semanticMap.ready && this._semanticMap.data) {
      info = buildMaskFromSemantic(this._semanticMap);
    }
    if (!info) return;
    this.maskTex = info.tex;
    this._coarse = info.coarse;

    this._shared = {
      uGrassFocus: { value: new THREE.Vector3() },
      uGrassGroundY: { value: this.groundY + 0.012 },
      uGrassTime: { value: 0 },
      uGrassMask: { value: info.tex },
      uGrassMaskMin: { value: new THREE.Vector2(info.minX, info.minZ) },
      uGrassMaskSize: { value: new THREE.Vector2(info.sizeX, info.sizeZ) },
    };

    this._buildNearBlades();
    this._buildMidTuftsAndWildflowers();
    this.ready = true;
  }

  _hasParkWithin(wx, wz, radiusM) {
    const cg = this._coarse;
    if (!cg) return true;
    const c0x = Math.max(0, Math.floor((wx - radiusM - cg.minX) / cg.cellM));
    const c1x = Math.min(cg.cw - 1, Math.floor((wx + radiusM - cg.minX) / cg.cellM));
    const c0z = Math.max(0, Math.floor((wz - radiusM - cg.minZ) / cg.cellM));
    const c1z = Math.min(cg.ch - 1, Math.floor((wz + radiusM - cg.minZ) / cg.cellM));
    if (c0x > c1x || c0z > c1z) return false;
    const g = cg.grid;
    const cw = cg.cw;
    for (let z = c0z; z <= c1z; z++) {
      const off = z * cw;
      for (let x = c0x; x <= c1x; x++) {
        if (g[off + x]) return true;
      }
    }
    return false;
  }

  _buildNearBlades() {
    // 52,000 5-blade clumps (= 260,000 slender curved blades!) right around viewer!
    const radius = this.lowEnd ? 24.0 : 42.0;
    const count = this.lowEnd ? 16000 : 52000;
    this.nearMaxCount = count;
    const tile = radius * 2.0;

    const base = makeClumpGeometry(5, 0.022, 0.14, 0.16);
    const blade = new Float32Array(count * 4);
    let seed = 1337;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < count; i++) {
      blade[i * 4] = (rnd() - 0.5) * tile;
      blade[i * 4 + 1] = (rnd() - 0.5) * tile;
      blade[i * 4 + 2] = rnd();
      blade[i * 4 + 3] = rnd();
    }
    base.setAttribute('aBlade', new THREE.InstancedBufferAttribute(blade, 4));
    base.instanceCount = count;
    base.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this._shared, {
        uGrassTile: { value: tile },
        uGrassR: { value: radius },
      });
      shader.vertexShader = `
        attribute vec4 aBlade;
        uniform vec3 uGrassFocus;
        uniform float uGrassTile;
        uniform float uGrassR;
        uniform float uGrassGroundY;
        uniform float uGrassTime;
        uniform sampler2D uGrassMask;
        uniform vec2 uGrassMaskMin;
        uniform vec2 uGrassMaskSize;
      ` + shader.vertexShader
        .replace('#include <color_vertex>', `#include <color_vertex>
          vec2 gWxz = aBlade.xy + floor((uGrassFocus.xz - aBlade.xy) / uGrassTile + 0.5) * uGrassTile;
          vec2 gUv = (gWxz - uGrassMaskMin) / uGrassMaskSize;
          float gPark = texture2D(uGrassMask, gUv).r;
          float gTone = fract(sin(dot(floor(gWxz * 0.18), vec2(37.2, 91.7))) * 43758.5453);
          vec3 gTint = mix(vec3(0.88, 0.96, 0.86), vec3(1.14, 1.10, 0.84), gTone);
          float gFlw = step(0.962, aBlade.w) * step(0.76, position.y) * smoothstep(0.72, 0.92, gPark);
          vec3 gFlwCol = aBlade.z > 0.45 ? vec3(0.92, 0.91, 0.84) : vec3(0.94, 0.78, 0.18);
          vColor = mix(vColor * mix(0.84, 1.22, aBlade.z) * gTint, gFlwCol, gFlw * 0.82);
        `)
        .replace('#include <begin_vertex>', `
          float gEdgeJit = (fract(sin(dot(floor(gWxz * 0.14), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 8.0;
          float gDist = length(gWxz - uGrassFocus.xz) + gEdgeJit;
          float gFade = 1.0 - smoothstep(uGrassR * 0.52, uGrassR * 0.98, gDist);
          float gClump = fract(sin(dot(floor(gWxz * 0.48), vec2(12.9898, 78.233))) * 43758.5453);
          float gIsLush = smoothstep(0.62, 0.88, gPark);
          float gH = mix(0.11, mix(0.17, 0.38, aBlade.z) * mix(0.78, 1.32, gClump), gIsLush);
          gH *= smoothstep(0.32, 0.52, gPark) * gFade;
          float gAng = aBlade.w * 6.2831853;
          float gc = cos(gAng), gs = sin(gAng);
          float gScXZ = gH > 0.006 ? mix(0.85, 1.25, aBlade.z) : 0.0;
          vec2 localXZ = vec2(position.x * gc - position.z * gs, position.x * gs + position.z * gc) * gScXZ;
          float gGust = sin(uGrassTime * 1.7 + gWxz.x * 0.19 + gWxz.y * 0.13) * 0.55
                      + sin(uGrassTime * 3.5 + gWxz.x * 0.65 - gWxz.y * 0.42) * 0.22;
          float gBend = gGust * 0.14 * position.y * position.y * (gH / 0.30);
          vec3 transformed = vec3(
            gWxz.x + localXZ.x + gBend,
            uGrassGroundY + position.y * gH,
            gWxz.y + localXZ.y + gBend * 0.42
          );
        `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', UPWARD_NORMAL_FIX);
    };
    mat.customProgramCacheKey = () => 'dub25_grass_near_v2';

    this.nearMesh = new THREE.Mesh(base, mat);
    this.nearMesh.frustumCulled = false;
    this.nearMesh.receiveShadow = true;
    this.nearMesh.castShadow = false;
    this.nearMesh.visible = false;
    this.nearMesh.renderOrder = 1;
    this.scene.add(this.nearMesh);
  }

  _buildMidTuftsAndWildflowers() {
    // 28,000 slender 3-blade mid-meadow tufts (= 84,000 blades!) spanning 108m
    const radius = this.lowEnd ? 64.0 : 108.0;
    const count = this.lowEnd ? 10000 : 28000;
    this.midMaxCount = count;
    const tile = radius * 2.0;

    const base = makeClumpGeometry(3, 0.045, 0.22, 0.22);
    const tuft = new Float32Array(count * 4);
    let seed = 88421;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < count; i++) {
      tuft[i * 4] = (rnd() - 0.5) * tile;
      tuft[i * 4 + 1] = (rnd() - 0.5) * tile;
      tuft[i * 4 + 2] = rnd();
      tuft[i * 4 + 3] = rnd();
    }
    base.setAttribute('aTuft', new THREE.InstancedBufferAttribute(tuft, 4));
    base.instanceCount = count;
    base.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this._shared, {
        uTuftTile: { value: tile },
        uTuftR: { value: radius },
      });
      shader.vertexShader = `
        attribute vec4 aTuft;
        uniform vec3 uGrassFocus;
        uniform float uTuftTile;
        uniform float uTuftR;
        uniform float uGrassGroundY;
        uniform float uGrassTime;
        uniform sampler2D uGrassMask;
        uniform vec2 uGrassMaskMin;
        uniform vec2 uGrassMaskSize;
      ` + shader.vertexShader
        .replace('#include <color_vertex>', `#include <color_vertex>
          vec2 tWxz = aTuft.xy + floor((uGrassFocus.xz - aTuft.xy) / uTuftTile + 0.5) * uTuftTile;
          vec2 tUv = (tWxz - uGrassMaskMin) / uGrassMaskSize;
          float tPark = texture2D(uGrassMask, tUv).r;
          float tPatch = fract(sin(dot(floor(tWxz * 0.12), vec2(17.1, 63.7))) * 43758.5453);
          vec3 tTint = mix(vec3(0.88, 0.96, 0.84), vec3(1.16, 1.12, 0.80), tPatch);
          float isFlw = step(0.92, aTuft.w) * step(0.75, position.y);
          vec3 flwCol = aTuft.z < 0.50 ? vec3(0.92, 0.91, 0.84) : (aTuft.z < 0.84 ? vec3(0.94, 0.78, 0.18) : vec3(0.84, 0.56, 0.74));
          vColor = mix(vColor * mix(0.86, 1.18, aTuft.z) * tTint, flwCol, isFlw * 0.75);
        `)
        .replace('#include <begin_vertex>', `
          float tLush = smoothstep(0.66, 0.90, tPark);
          float tDist = length(tWxz - uGrassFocus.xz);
          float tInner = smoothstep(14.0, 28.0, tDist);
          float tOuter = 1.0 - smoothstep(uTuftR * 0.55, uTuftR * 0.98, tDist);
          float tH = mix(0.22, 0.44, aTuft.z) * tLush * tInner * tOuter;
          float tScXZ = tH > 0.008 ? mix(0.9, 1.35, aTuft.w) : 0.0;
          float tAng = aTuft.w * 6.2831853;
          float tc = cos(tAng), ts = sin(tAng);
          vec2 localXZ = vec2(position.x * tc - position.z * ts, position.x * ts + position.z * tc) * tScXZ;
          float tWind = sin(uGrassTime * 1.45 + tWxz.x * 0.14 + tWxz.y * 0.11) * 0.12 * position.y;
          vec3 transformed = vec3(
            tWxz.x + localXZ.x + tWind,
            uGrassGroundY + position.y * tH,
            tWxz.y + localXZ.y + tWind * 0.45
          );
        `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', UPWARD_NORMAL_FIX);
    };
    mat.customProgramCacheKey = () => 'dub25_grass_mid_v2';

    this.midMesh = new THREE.Mesh(base, mat);
    this.midMesh.frustumCulled = false;
    this.midMesh.receiveShadow = true;
    this.midMesh.castShadow = false;
    this.midMesh.visible = false;
    this.midMesh.renderOrder = 1;
    this.scene.add(this.midMesh);
  }

  update(elapsed, focus, camPos) {
    if (!this.ready) return;
    this._shared.uGrassTime.value = elapsed;
    const camY = camPos ? camPos.y : 20.0;
    let fx = focus ? focus.x : 0;
    let fz = focus ? focus.z : 0;
    // Center dense near grass cleanly between camera & focus (within 18m of camera XZ!) so foreground lawns are ALWAYS lush!
    if (camPos && focus) {
      const dx = focus.x - camPos.x, dz = focus.z - camPos.z;
      const d = Math.hypot(dx, dz);
      const step = Math.min(18.0, d * 0.55);
      fx = d > 0.1 ? camPos.x + (dx / d) * step : camPos.x;
      fz = d > 0.1 ? camPos.z + (dz / d) * step : camPos.z;
    }
    this._shared.uGrassFocus.value.set(fx, 0, fz);

    // Zero-cost skip: 0 GPU triangles whenever NO park lawn is within 48m / 114m!
    const nearVis = camY < 85.0 && this._hasParkWithin(fx, fz, 48.0);
    const midVis = camY < 145.0 && this._hasParkWithin(fx, fz, 114.0);
    if (this.nearMesh) {
      this.nearMesh.visible = nearVis;
      if (nearVis) {
        // Full 100% density at street/eye level; smooth sub-pixel density taper above 26m altitude
        const frac = camY <= 26.0 ? 1.0 : Math.max(0.45, 1.0 - (camY - 26.0) / 95.0);
        this.nearMesh.geometry.instanceCount = Math.round(this.nearMaxCount * frac);
      }
    }
    if (this.midMesh) {
      this.midMesh.visible = midVis;
      if (midVis) {
        const frac = camY <= 40.0 ? 1.0 : Math.max(0.50, 1.0 - (camY - 40.0) / 170.0);
        this.midMesh.geometry.instanceCount = Math.round(this.midMaxCount * frac);
      }
    }
  }
}
