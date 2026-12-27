// Ultrarealistic Interactive Multi-Region Dublin Water System (v18):
// 1. Custom WebGL2-safe GLSL physical water ShaderMaterial replacing Mat_Canal_Water across all 14 tiles:
//    - Distinct colors/optics for Dublin Bay & Clontarf Sea, flowing River Liffey/Dodder/Tolka,
//      glassy Grand/Royal Canals, and calm St Stephen's Green lake
//    - 4-octave directional capillary + swell waves, eastward Liffey current, sea whitecaps
//    - Physical Schlick Fresnel sky gradient + sun/moon specular glitter + golden quay-light night streaks
//    - Exact Three.js FogExp2 horizon fade + 16 live expanding GPU ripple rings (uRipples[16])!
// 2. 3D Open-Bay Gerstner Ocean Swell Mesh (Dublin Bay & Clontarf Bay, edge-masked cleanly off land/piers!)
// 3. 3D Interactive Splash Engine: 160 arcing water droplets + 24 expanding 3D splash crowns/wakes
// 4. Live Iveagh Gardens Twin Angel Fountain sparkling parabolic water jets
// 5. 10 Bobbing Dublin Port Channel Navigation Buoys with blinking red/green LED beacons!

import * as THREE from 'three';

const MAX_RIPPLES = 16;
const MAX_DROPLETS = 160;
const MAX_CROWNS = 24;
const _DUMMY = new THREE.Object3D();
const _ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

const WATER_VERT = `
uniform float uTime;
uniform vec4 uRipples[16];
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying float vFogDepth;

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 mvPos = viewMatrix * wp;
  vFogDepth = -mvPos.z;
  gl_Position = projectionMatrix * mvPos;
}
`;

const WATER_FRAG = `
precision highp float;
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uHeightFogDensity;
uniform float uHeightFogFalloff;
uniform float uNightFactor;
uniform float uGoldenFactor;
uniform float uOvercast;
uniform vec3 uSeaColor;
uniform vec3 uRiverColor;
uniform vec3 uCanalColor;
uniform vec3 uLakeColor;
uniform vec4 uRipples[16];
uniform float uHasRipples;

varying vec3 vWorldPos;
varying vec3 vNormalW;
varying float vFogDepth;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

// Organic domain-warped FBM gradient normals (ZERO periodic plane-wave moiré stripes at grazing angles!)
// Gentle directional swells ONLY on open Dublin Bay (seaW > 0.25).
float waterHeightFBM(vec2 p, float t, float seaW) {
  vec2 q = p * 0.095 + vec2(t * 0.11, -t * 0.06);
  float w = vnoise(q * 0.55) * 0.55;
  mat2 r1 = mat2(0.80, -0.60, 0.60, 0.80);
  mat2 r2 = mat2(-0.54, -0.84, 0.84, -0.54);
  float h = vnoise(q + vec2(w * 0.45, -w * 0.35)) * 0.50;
  h += vnoise(r1 * q * 2.15 + vec2(-t * 0.24, t * 0.18)) * 0.32;
  h += vnoise(r2 * q * 4.45 + vec2(t * 0.36, t * 0.22)) * 0.18;
  if (seaW > 0.02) {
    float sw1 = sin(dot(p, vec2(0.085, 0.038)) - t * 1.15) * 0.45;
    float sw2 = sin(dot(p, vec2(-0.062, 0.105)) - t * 1.55) * 0.30;
    h += (sw1 + sw2) * seaW * 0.85;
  }
  return h;
}

// Fast 1-octave height for mid-far water (>240m) where high-frequency capillary waves are sub-pixel
float waterHeightFast(vec2 p, float t, float seaW) {
  vec2 q = p * 0.095 + vec2(t * 0.11, -t * 0.06);
  float h = vnoise(q) * 0.72;
  if (seaW > 0.02) {
    float sw1 = sin(dot(p, vec2(0.085, 0.038)) - t * 1.15) * 0.45;
    float sw2 = sin(dot(p, vec2(-0.062, 0.105)) - t * 1.55) * 0.30;
    h += (sw1 + sw2) * seaW * 0.85;
  }
  return h;
}

vec3 computeWaterNormal(vec2 xz, float seaW, float rivW, float canalW, float dist, out float foam, out float catPaw) {
  catPaw = dist < 680.0 ? smoothstep(0.30, 0.80, vnoise(xz * 0.015 + vec2(uTime * 0.04, -uTime * 0.03))) : 0.5;
  float distFade = 1.0 / (1.0 + max(0.0, dist) * 0.0085); // Eliminates far-field grazing moiré!
  float amp = mix(0.055, 0.24, seaW);
  amp = max(amp, rivW * 0.095);
  amp = max(amp, canalW * 0.042);
  amp *= (0.55 + 0.55 * catPaw) * distFade;

  float hdx = 0.0;
  float hdz = 0.0;
  foam = 0.0;

  if (dist < 260.0) {
    // Full 3-octave domain-warped FBM finite-difference capillary + swell normal near camera!
    vec2 flow = vec2(uTime * mix(0.10, 0.85, rivW) + uTime * 0.22 * seaW, uTime * 0.04 * seaW);
    vec2 p = xz - flow;
    float eps = 0.75;
    float h0 = waterHeightFBM(p, uTime, seaW);
    float hx = waterHeightFBM(p + vec2(eps, 0.0), uTime, seaW);
    float hz = waterHeightFBM(p + vec2(0.0, eps), uTime, seaW);
    hdx = (hx - h0) * (amp / eps) * 18.0;
    hdz = (hz - h0) * (amp / eps) * 18.0;
    foam = smoothstep(0.95, 1.38, h0) * seaW * 0.55 * distFade;
  } else if (dist < 720.0) {
    // Fast 1-octave normal for mid-distance water (4x fewer noise calls, identical appearance!)
    vec2 flow = vec2(uTime * mix(0.10, 0.85, rivW) + uTime * 0.22 * seaW, uTime * 0.04 * seaW);
    vec2 p = xz - flow;
    float eps = 1.1;
    float h0 = waterHeightFast(p, uTime, seaW);
    float hx = waterHeightFast(p + vec2(eps, 0.0), uTime, seaW);
    float hz = waterHeightFast(p + vec2(0.0, eps), uTime, seaW);
    hdx = (hx - h0) * (amp / eps) * 18.0;
    hdz = (hz - h0) * (amp / eps) * 18.0;
    foam = smoothstep(0.95, 1.38, h0) * seaW * 0.45 * distFade;
  } else if (seaW > 0.08) {
    // Horizon Dublin Bay analytical swell slope (0 noise calls!)
    float c1 = cos(dot(xz, vec2(0.085, 0.038)) - uTime * 1.15) * 0.45 * seaW * amp * 12.0;
    hdx = c1 * 0.085;
    hdz = c1 * 0.038;
  }

  if (uHasRipples > 0.5 && dist < 320.0) {
    for (int i = 0; i < 16; i++) {
      vec4 rp = uRipples[i];
      if (rp.w <= 0.001) continue;
      float age = uTime - rp.z;
      if (age < 0.0 || age > 4.2) continue;
      vec2 dv = xz - rp.xy;
      float rDist = length(dv);
      float radius = 1.6 + age * (11.5 + rp.w * 4.5);
      float band = rDist - radius;
      float env = exp(-band * band * 0.085) * exp(-age * 0.85) * rp.w;
      if (env > 0.002 && rDist > 0.05) {
        float wave = cos(band * 2.15) * env * 0.42;
        vec2 dir = dv / rDist;
        hdx += dir.x * wave;
        hdz += dir.y * wave;
        foam += smoothstep(0.18, 0.85, env) * abs(sin(band * 2.15)) * 0.45;
      }
    }
  }

  return normalize(vec3(-hdx, 1.0, -hdz));
}

void main() {
  vec2 xz = vWorldPos.xz;
  vec3 toPt = vWorldPos - cameraPosition;
  float dist = length(toPt);
  vec3 rDir = toPt / max(dist, 0.001);

  float seaEast = smoothstep(920.0, 1480.0, xz.x);
  float seaNorth = smoothstep(-1420.0, -1980.0, xz.y);
  float seaW = clamp(max(seaEast, seaNorth), 0.0, 1.0);
  float lakeW = (1.0 - smoothstep(140.0, 230.0, abs(xz.x + 1515.0))) *
                (1.0 - smoothstep(85.0, 155.0, abs(xz.y - 165.0)));
  float rivBand = (1.0 - smoothstep(115.0, 265.0, abs(xz.y + 760.0))) * (1.0 - seaEast);
  float dodderBand = (1.0 - smoothstep(140.0, 280.0, abs(xz.x - 530.0))) * (1.0 - seaEast) * smoothstep(-500.0, 100.0, xz.y);
  float rivW = clamp(max(rivBand, dodderBand), 0.0, 1.0);
  float canalW = clamp((1.0 - seaW) * (1.0 - rivW) * (1.0 - lakeW), 0.0, 1.0);

  float foam = 0.0;
  float catPaw = 0.5;
  vec3 N = computeWaterNormal(xz, seaW, rivW, canalW, dist, foam, catPaw);
  vec3 V = -rDir;
  vec3 L = normalize(uSunDir);

  // Rich dark-mirror Irish waters (deep navy/teal-slate — zero pink/white blowout!)
  vec3 baseCol = mix(uCanalColor, uRiverColor, rivW);
  baseCol = mix(baseCol, uLakeColor, lakeW);
  baseCol = mix(baseCol, uSeaColor, seaW);

  float depthVar = vnoise(xz * 0.0075);
  baseCol += vec3(0.008, 0.024, 0.032) * depthVar * (0.35 + 0.65 * seaW) * (1.0 - uNightFactor * 0.65);

  // Physical water Schlick Fresnel (F0 = 0.025) — deep dark bodies up close, mirror sky at grazing angles!
  float NdotV = max(dot(N, V), 0.0);
  float fresnel = clamp(0.025 + 0.975 * pow(1.0 - NdotV, 4.8), 0.0, 0.94);
  vec3 R = reflect(-V, N);
  float ry = clamp(R.y, 0.0, 1.0);
  vec3 skyRefl = mix(uSkyHorizon, uSkyTop, pow(ry, 0.55));
  // Keep night & golden reflections dark-grounded and silky (prevents pastel pink/white slab washout!)
  skyRefl *= mix(0.88, 0.36, uNightFactor);
  skyRefl *= mix(1.0, 0.62, uGoldenFactor);

  // Restrained directional Mie sun sheen mirrored in water
  float sunReflDot = max(dot(R, L), 0.0);
  float sunVis = (1.0 - uNightFactor * 0.88) * (1.0 - uOvercast * 0.82);
  skyRefl += mix(uSunColor, vec3(1.0, 0.54, 0.22), uGoldenFactor * 0.72) * pow(sunReflDot, 12.0) * 0.34 * sunVis;

  // Subsurface emerald/turquoise crest scatter (daylight only)
  float sss = pow(max(dot(V, -L + N * 0.55), 0.0), 3.0) * (1.0 - uNightFactor * 0.92);
  vec3 sssCol = vec3(0.04, 0.22, 0.22) * sss * (0.30 + 0.70 * seaW + 0.25 * canalW);

  // Tight crisp sun/moon specular glitter (no bloom blowout!)
  vec3 H = normalize(L + V);
  float specSharp = pow(max(dot(N, H), 0.0), 320.0) * mix(1.65, 0.42, uNightFactor) * (0.65 + 0.45 * catPaw);
  float specSoft = pow(max(dot(N, H), 0.0), 48.0) * 0.04;
  vec3 specular = uSunColor * (specSharp + specSoft) * (1.0 - uOvercast * 0.80);

  // Restrained dark-grounded warm golden shimmer near city quays (skip 2 noise calls during bright daylight!)
  float cityMask = (1.0 - smoothstep(900.0, 2400.0, xz.x));
  float reflStrength = max(uNightFactor * 0.85, uGoldenFactor * 0.25);
  vec3 nightStreaks = vec3(0.0);
  if (reflStrength > 0.02 && cityMask > 0.02 && dist < 850.0) {
    float shN1 = vnoise(xz * 0.032 + vec2(N.x * 2.2, -uTime * 0.06));
    float shN2 = vnoise(xz * 0.088 + vec2(-N.x * 1.6, N.z * 1.4));
    float qShimmer = smoothstep(0.54, 0.92, shN1 * 0.62 + shN2 * 0.38);
    nightStreaks = vec3(1.0, 0.68, 0.30) * qShimmer * (0.20 + fresnel * 0.80) * reflStrength * cityMask * 0.14;
  }

  float NdotL = max(dot(N, L), 0.0);
  vec3 waterBody = baseCol * (0.85 + 0.45 * NdotL) + sssCol;
  vec3 col = mix(waterBody, skyRefl, fresnel * 0.82) + specular + nightStreaks;

  // Sea whitecaps & ripple crest foam!
  vec3 foamCol = mix(vec3(0.84, 0.88, 0.94), vec3(0.32, 0.42, 0.56), uNightFactor * 0.78);
  col = mix(col, foamCol, clamp(foam, 0.0, 0.72));

  // Unified physical aerial perspective + valley height fog!
  float distFog = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
  float hMist = (1.0 - exp(-dist * uHeightFogDensity)) * exp(-max(0.0, vWorldPos.y - 2.4) * uHeightFogFalloff);
  float fogAmt = clamp(max(distFog, hMist * 0.68), 0.0, 0.96);
  float sunAmt = pow(max(dot(rDir, L), 0.0), 4.0);
  vec3 hazeCol = mix(uFogColor, mix(uSunColor, vec3(1.0, 0.68, 0.40), uGoldenFactor * 0.65), sunAmt * 0.34 * (1.0 - uNightFactor * 0.85));
  col = mix(col, hazeCol, fogAmt);

  gl_FragColor = vec4(col, 1.0);
}
`;

// 3D Gerstner ocean swell vertex shader for open Dublin Bay & Clontarf Bay!
const OCEAN_VERT = `
uniform float uTime;
varying vec3 vWorldPos;
varying float vFogDepth;
varying float vCrest;

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  // Smoothly taper 3D swell amplitude to 0 near walls, piers & land edges so water never clips walkways!
  float edgeX = smoothstep(1380.0, 1980.0, wp.x) * (1.0 - smoothstep(5450.0, 5880.0, wp.x));
  float edgeZ = smoothstep(-2320.0, -1950.0, wp.z) * (1.0 - smoothstep(820.0, 1220.0, wp.z));
  // Keep Great South Wall (z ~ -240..-180) and Poolbeg Peninsula (x < 3300, z ~ -450..300) gentle!
  float wallClear = smoothstep(25.0, 180.0, abs(wp.z + 212.0));
  float penClear = 1.0 - (1.0 - smoothstep(2950.0, 3450.0, wp.x)) * (1.0 - smoothstep(320.0, 560.0, abs(wp.z + 40.0)));
  float mask = edgeX * edgeZ * wallClear * penClear;

  float w1 = sin(wp.x * 0.018 + wp.z * 0.008 - uTime * 1.15);
  float w2 = sin(-wp.x * 0.012 + wp.z * 0.024 - uTime * 1.48);
  float h = (w1 * 0.30 + w2 * 0.18) * mask;
  wp.y += h;
  vCrest = max(0.0, h * 1.8);
  vWorldPos = wp.xyz;
  vec4 mvPos = viewMatrix * wp;
  vFogDepth = -mvPos.z;
  gl_Position = projectionMatrix * mvPos;
}
`;

const OCEAN_FRAG = `
precision highp float;
uniform vec3 uSeaColor;
uniform vec3 uSkyHorizon;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uNightFactor;
varying vec3 vWorldPos;
varying float vFogDepth;
varying float vCrest;

void main() {
  vec3 foam = mix(vec3(0.84, 0.90, 0.96), vec3(0.36, 0.48, 0.62), uNightFactor * 0.72);
  vec3 col = mix(uSeaColor * 1.08, uSkyHorizon * 0.55, 0.32);
  col = mix(col, foam, smoothstep(0.32, 0.72, vCrest) * 0.48);
  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
  col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
  gl_FragColor = vec4(col, 0.52);
}
`;

export class DublinWaterManager {
  constructor(scene, walkData) {
    this.scene = scene;
    this.walkData = walkData;
    this.waterY = walkData.water_y || 2.40;
    this.elapsed = 0;

    this.group = new THREE.Group();
    this.group.name = 'DublinWaterFX';
    this.scene.add(this.group);

    this._ripples = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
    this._rippleCursor = 0;

    this.uniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.45, 0.72, 0.50).normalize() },
      uSunColor: { value: new THREE.Color(0x99bef0) },
      uSkyTop: { value: new THREE.Color(0x0b1a36) },
      uSkyHorizon: { value: new THREE.Color(0x1f3554) },
      uFogColor: { value: new THREE.Color(0x132440) },
      uFogDensity: { value: 0.00062 },
      uHeightFogDensity: { value: 0.00078 },
      uHeightFogFalloff: { value: 0.055 },
      uNightFactor: { value: 1.0 },
      uGoldenFactor: { value: 0.0 },
      uOvercast: { value: 0.0 },
      uSeaColor: { value: new THREE.Color(0x071b2a) },
      uRiverColor: { value: new THREE.Color(0x091d22) },
      uCanalColor: { value: new THREE.Color(0x0a211f) },
      uLakeColor: { value: new THREE.Color(0x0e2a28) },
      uRipples: { value: this._ripples },
      uHasRipples: { value: 0.0 },
    };

    this.waterMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      side: THREE.DoubleSide,
    });

    this.droplets = [];
    this.crowns = [];
    this.fountainJets = [];
    this.buoys = [];
    this._wakeCooldown = 0;

    this._buildOpenBayOcean();
    this._initSplashPools();
    this._buildIveaghFountains();
    this._buildDublinPortBuoys();
  }

  getWaterMaterial() {
    return this.waterMat;
  }

  setTimePreset(p) {
    if (!p) return;
    const isNight = p.id === 'night';
    const isGolden = p.id === 'golden';
    const isOver = p.id === 'overcast';

    this.uniforms.uSunDir.value.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]).normalize();
    this.uniforms.uSunColor.value.setHex(p.sunColor);
    this.uniforms.uFogColor.value.setHex(p.fog);
    this.uniforms.uFogDensity.value = p.fogDensity;
    this.uniforms.uNightFactor.value = isNight ? 1.0 : (isGolden ? 0.45 : 0.0);
    this.uniforms.uGoldenFactor.value = isGolden ? 1.0 : 0.0;
    this.uniforms.uOvercast.value = isOver ? 1.0 : 0.0;

    if (isNight) {
      this.uniforms.uSkyTop.value.setHex(0x040d20);
      this.uniforms.uSkyHorizon.value.setHex(0x132648);
      this.uniforms.uSeaColor.value.setHex(0x041220);
      this.uniforms.uRiverColor.value.setHex(0x040e18);
      this.uniforms.uCanalColor.value.setHex(0x030b14);
      this.uniforms.uLakeColor.value.setHex(0x05131c);
    } else if (isGolden) {
      this.uniforms.uSkyTop.value.setHex(0x6d5d82);
      this.uniforms.uSkyHorizon.value.setHex(0xe8a472);
      this.uniforms.uSeaColor.value.setHex(0x0f3246);
      this.uniforms.uRiverColor.value.setHex(0x163438);
      this.uniforms.uCanalColor.value.setHex(0x183830);
      this.uniforms.uLakeColor.value.setHex(0x1d4034);
    } else if (isOver) {
      this.uniforms.uSkyTop.value.setHex(0x7d8c9a);
      this.uniforms.uSkyHorizon.value.setHex(0xb8c4ce);
      this.uniforms.uSeaColor.value.setHex(0x1a3340);
      this.uniforms.uRiverColor.value.setHex(0x1f3636);
      this.uniforms.uCanalColor.value.setHex(0x203a32);
      this.uniforms.uLakeColor.value.setHex(0x244236);
    } else {
      // Crisp Dublin Morning!
      this.uniforms.uSkyTop.value.setHex(0x3a7ec7);
      this.uniforms.uSkyHorizon.value.setHex(0xa8cef0);
      this.uniforms.uSeaColor.value.setHex(0x0b435e);
      this.uniforms.uRiverColor.value.setHex(0x134248);
      this.uniforms.uCanalColor.value.setHex(0x154b3e);
      this.uniforms.uLakeColor.value.setHex(0x1b5946);
    }
  }

  _buildOpenBayOcean() {
    // Subdivided 3D rolling swell overlay spanning open Dublin Bay & Clontarf Bay!
    const geo = new THREE.PlaneGeometry(4600, 3600, 64, 52);
    geo.rotateX(-Math.PI * 0.5);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: OCEAN_VERT,
      fragmentShader: OCEAN_FRAG,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(3550, this.waterY + 0.06, -550);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.renderOrder = 1;
    this.oceanMesh = mesh;
    this.group.add(mesh);
  }

  _initSplashPools() {
    const dropGeo = new THREE.SphereGeometry(0.28, 6, 5);
    const dropMat = new THREE.MeshBasicMaterial({
      color: 0xdff4ff, transparent: true, opacity: 0.85, depthWrite: false,
    });
    this.dropMesh = new THREE.InstancedMesh(dropGeo, dropMat, MAX_DROPLETS);
    this.dropMesh.frustumCulled = false;
    for (let i = 0; i < MAX_DROPLETS; i++) {
      this.dropMesh.setMatrixAt(i, _ZERO);
      this.droplets.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, life: 0, maxLife: 1, floorY: 2.4 });
    }
    this.dropMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.dropMesh);

    const crownGeo = new THREE.RingGeometry(0.85, 1.45, 24);
    crownGeo.rotateX(-Math.PI * 0.5);
    const crownMat = new THREE.MeshBasicMaterial({
      color: 0xcbeeff, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false,
    });
    this.crownMesh = new THREE.InstancedMesh(crownGeo, crownMat, MAX_CROWNS);
    this.crownMesh.frustumCulled = false;
    for (let i = 0; i < MAX_CROWNS; i++) {
      this.crownMesh.setMatrixAt(i, _ZERO);
      this.crowns.push({ active: false, x: 0, y: 0, z: 0, maxS: 10, life: 0, maxLife: 1 });
    }
    this.crownMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.crownMesh);
    this._dropCursor = 0;
    this._crownCursor = 0;
  }

  _buildIveaghFountains() {
    // Live sparkling parabolic water jets at Iveagh Gardens Twin Angel Fountains!
    const centers = [[-1618.8, 5.1, 537.4], [-1636.1, 5.1, 585.1]];
    const jetGeo = new THREE.SphereGeometry(0.18, 5, 4);
    const jetMat = new THREE.MeshBasicMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.78, depthWrite: false });
    const total = centers.length * 18;
    this.fountainMesh = new THREE.InstancedMesh(jetGeo, jetMat, total);
    this.fountainMesh.frustumCulled = false;
    this.group.add(this.fountainMesh);

    let idx = 0;
    for (const [cx, cy, cz] of centers) {
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2;
        this.fountainJets.push({ idx: idx++, cx, cy, cz, ang, phase: (i % 6) / 6.0 });
      }
    }
  }

  _buildDublinPortBuoys() {
    // 10 bobbing Dublin Port Shipping Channel Buoys (5 port red, 5 starboard green)
    const specs = [
      [1580, -760, 0xef4444], [1580, -610, 0x22c55e],
      [2350, -735, 0xef4444], [2350, -565, 0x22c55e],
      [3250, -700, 0xef4444], [3250, -515, 0x22c55e],
      [4220, -640, 0xef4444], [4220, -420, 0x22c55e],
      [5180, -560, 0xef4444], [5180, -340, 0x22c55e],
    ];
    const bodyGeo = new THREE.CylinderGeometry(0.75, 1.45, 2.2, 8);
    bodyGeo.translate(0, 0.7, 0);
    const mastGeo = new THREE.CylinderGeometry(0.14, 0.35, 2.6, 6);
    mastGeo.translate(0, 2.7, 0);
    const lampGeo = new THREE.SphereGeometry(0.32, 8, 6);
    lampGeo.translate(0, 4.1, 0);

    for (let i = 0; i < specs.length; i++) {
      const [bx, bz, col] = specs[i];
      const g = new THREE.Group();
      const bMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.42, metalness: 0.25 });
      const lMat = new THREE.MeshBasicMaterial({ color: col });
      const body = new THREE.Mesh(bodyGeo, bMat);
      const mast = new THREE.Mesh(mastGeo, bMat);
      const lamp = new THREE.Mesh(lampGeo, lMat);
      g.add(body, mast, lamp);
      g.position.set(bx, this.waterY, bz);
      this.group.add(g);
      this.buoys.push({ group: g, lamp, bx, bz, phase: i * 1.17 });
    }
  }

  injectRipple(x, z, strength = 1.0) {
    const r = this._ripples[this._rippleCursor];
    this._rippleCursor = (this._rippleCursor + 1) % MAX_RIPPLES;
    r.set(x, z, this.elapsed, Math.max(0.2, Math.min(2.5, strength)));
  }

  spawnSplash(x, y, z, strength = 1.0, isHuge = false) {
    this.injectRipple(x, z, strength * (isHuge ? 1.8 : 1.0));

    // Expanding 3D foam ring crown
    const cr = this.crowns[this._crownCursor];
    this._crownCursor = (this._crownCursor + 1) % MAX_CROWNS;
    cr.active = true; cr.x = x; cr.y = y + 0.14; cr.z = z;
    cr.maxS = (isHuge ? 18.0 : 8.5) * Math.max(0.6, strength);
    cr.life = 0; cr.maxLife = isHuge ? 1.15 : 0.72;

    // Arcing water spray droplets
    const n = Math.min(34, isHuge ? 28 : Math.max(8, Math.round(12 * strength)));
    for (let i = 0; i < n; i++) {
      const d = this.droplets[this._dropCursor];
      this._dropCursor = (this._dropCursor + 1) % MAX_DROPLETS;
      const ang = Math.random() * Math.PI * 2;
      const radSpd = (2.8 + Math.random() * 6.5) * strength;
      d.active = true;
      d.x = x + Math.cos(ang) * 0.6;
      d.y = y + 0.35;
      d.z = z + Math.sin(ang) * 0.6;
      d.vx = Math.cos(ang) * radSpd;
      d.vy = (6.5 + Math.random() * (isHuge ? 14.0 : 7.5)) * Math.max(0.65, Math.min(1.8, strength));
      d.vz = Math.sin(ang) * radSpd;
      d.s = (isHuge ? 1.35 : 0.85) + Math.random() * 0.7;
      d.life = 0; d.maxLife = 0.65 + Math.random() * 0.55;
      d.floorY = y;
    }
  }

  /** Twin sea-spray rooster-tails when Santa skims low over Dublin Bay or River Liffey! */
  spawnSkimSpray(x, y, z, vx, vz) {
    const spd = Math.hypot(vx, vz) || 1;
    const rx = -vz / spd, rz = vx / spd;
    this.injectRipple(x, z, 0.85);
    for (const sgn of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const d = this.droplets[this._dropCursor];
        this._dropCursor = (this._dropCursor + 1) % MAX_DROPLETS;
        d.active = true;
        d.x = x + rx * sgn * (1.2 + Math.random() * 0.6);
        d.y = y + 0.25;
        d.z = z + rz * sgn * (1.2 + Math.random() * 0.6);
        d.vx = rx * sgn * (3.2 + Math.random() * 2.8) + vx * 0.25;
        d.vy = 2.8 + Math.random() * 3.4;
        d.vz = rz * sgn * (3.2 + Math.random() * 2.8) + vz * 0.25;
        d.s = 0.9 + Math.random() * 0.65;
        d.life = 0; d.maxLife = 0.52 + Math.random() * 0.26;
        d.floorY = y;
      }
    }
  }

  update(dt, elapsed, actorPos, crowd = null) {
    this.elapsed = elapsed;
    this.uniforms.uTime.value = elapsed;
    let hasRip = false;
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const rp = this._ripples[i];
      if (rp.w > 0.001 && elapsed - rp.z <= 4.2) { hasRip = true; break; }
    }
    this.uniforms.uHasRipples.value = hasRip ? 1.0 : 0.0;

    // 1. Update gravity-arcing splash droplets (hide mesh completely when 0 active!)
    let dDirty = false;
    let dActive = 0;
    for (let i = 0; i < MAX_DROPLETS; i++) {
      const d = this.droplets[i];
      if (!d.active) continue;
      d.life += dt;
      if (d.life >= d.maxLife || (d.y < d.floorY && d.vy < 0)) {
        d.active = false;
        this.dropMesh.setMatrixAt(i, _ZERO);
        dDirty = true;
        continue;
      }
      dActive++;
      d.vy -= 21.0 * dt;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      const sc = d.s * (1.0 - (d.life / d.maxLife) * 0.65);
      _DUMMY.position.set(d.x, d.y, d.z);
      _DUMMY.rotation.set(0, 0, 0);
      _DUMMY.scale.setScalar(sc);
      _DUMMY.updateMatrix();
      this.dropMesh.setMatrixAt(i, _DUMMY.matrix);
      dDirty = true;
    }
    if (dDirty) this.dropMesh.instanceMatrix.needsUpdate = true;
    this.dropMesh.visible = dActive > 0;

    // 2. Update expanding 3D splash crown rings (hide mesh completely when 0 active!)
    let cDirty = false;
    let cActive = 0;
    for (let i = 0; i < MAX_CROWNS; i++) {
      const c = this.crowns[i];
      if (!c.active) continue;
      c.life += dt;
      const f = c.life / c.maxLife;
      if (f >= 1.0) {
        c.active = false;
        this.crownMesh.setMatrixAt(i, _ZERO);
        cDirty = true;
        continue;
      }
      cActive++;
      const sc = 0.7 + f * c.maxS;
      _DUMMY.position.set(c.x, c.y, c.z);
      _DUMMY.rotation.set(0, 0, 0);
      _DUMMY.scale.set(sc, 1.0, sc);
      _DUMMY.updateMatrix();
      this.crownMesh.setMatrixAt(i, _DUMMY.matrix);
      cDirty = true;
    }
    if (cDirty) this.crownMesh.instanceMatrix.needsUpdate = true;
    this.crownMesh.visible = cActive > 0;

    if (this.oceanMesh && actorPos) {
      this.oceanMesh.visible = actorPos.x > 350 || actorPos.z < -1200;
    }

    // 3. Emit live wakes behind the Liffey Tour Boat & Bay Sailboats!
    this._wakeCooldown -= dt;
    if (crowd && this._wakeCooldown <= 0) {
      this._wakeCooldown = 0.35;
      if (crowd.liffeyBoat && actorPos) {
        const bp = crowd.liffeyBoat.position;
        if ((bp.x - actorPos.x) ** 2 + (bp.z - actorPos.z) ** 2 < 420 * 420) {
          this.injectRipple(bp.x, bp.z, 0.55);
        }
      }
      for (const sb of (crowd.bayBoats || [])) {
        if (actorPos && (sb.mesh.position.x - actorPos.x) ** 2 + (sb.mesh.position.z - actorPos.z) ** 2 < 420 * 420) {
          this.injectRipple(sb.mesh.position.x, sb.mesh.position.z, 0.42);
        }
      }
    }

    // 4. Animate Iveagh Gardens Twin Angel Fountains jets (culled >380m!)
    const dIv = actorPos ? Math.hypot(actorPos.x + 1625, actorPos.z - 560) : 9999;
    this.fountainMesh.visible = dIv < 380;
    if (this.fountainMesh.visible) {
      for (let i = 0; i < this.fountainJets.length; i++) {
        const j = this.fountainJets[i];
        const f = (elapsed * 0.85 + j.phase) % 1.0;
        const rad = f * 2.7;
        const y = j.cy + (f * 3.8 - f * f * 4.4);
        _DUMMY.position.set(j.cx + Math.cos(j.ang) * rad, Math.max(4.3, y), j.cz + Math.sin(j.ang) * rad);
        _DUMMY.scale.setScalar(0.6 + (1.0 - f) * 0.9);
        _DUMMY.updateMatrix();
        this.fountainMesh.setMatrixAt(j.idx, _DUMMY.matrix);
      }
      this.fountainMesh.instanceMatrix.needsUpdate = true;
    }

    // 5. Bob & blink 10 Dublin Port channel buoys (distance-culled when inland!)
    const nearBay = !actorPos || actorPos.x > 400;
    for (let i = 0; i < this.buoys.length; i++) {
      const b = this.buoys[i];
      if (!nearBay) {
        b.group.visible = false;
        continue;
      }
      b.group.visible = true;
      const w = Math.sin(elapsed * 1.45 + b.phase);
      b.group.position.y = this.waterY + w * 0.24;
      b.group.rotation.z = Math.sin(elapsed * 1.1 + b.phase) * 0.14;
      b.group.rotation.x = Math.cos(elapsed * 0.95 + b.phase) * 0.10;
      const on = Math.sin(elapsed * 2.4 + b.phase) > 0.2;
      b.lamp.visible = on;
    }
  }
}
