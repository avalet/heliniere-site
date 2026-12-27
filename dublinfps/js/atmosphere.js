// Dublin 3D v29 — Physical Rayleigh/Mie Atmosphere, Sculpted Wicklow & Dublin Mountains (South),
//   Endless Irish Sea Horizon (East), Howth Head (NE), Cratered Moon & HDR PMREM IBL!
// Drives a single reactive sharedUniforms object consumed by sky, buildings, roads, bridges, trees, clouds & water.
import * as THREE from 'three';

const SKY_VERT = `
varying vec3 vLocalPos;
void main() {
  vLocalPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FRAG = `
precision highp float;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uSkyGround;
uniform float uNightFactor;
uniform float uGoldenFactor;
uniform float uOvercast;
uniform float uTime;
varying vec3 vLocalPos;

void main() {
  vec3 dir = normalize(vLocalPos);
  float h = dir.y;
  vec3 L = normalize(uSunDir);

  // Elevation-driven Rayleigh zenith-to-horizon scattering
  float zenithMix = pow(clamp(h, 0.0, 1.0), 0.46);
  vec3 skyCol = mix(uSkyHorizon, uSkyTop, zenithMix);
  if (h < 0.0) {
    skyCol = mix(uSkyHorizon, uSkyGround, pow(clamp(-h, 0.0, 1.0), 0.48));
  }

  // Horizon atmospheric glow band (richer during Golden Hour & Blue Hour/Night)
  float horBand = exp(-abs(h) * 7.5);
  float sunDot = dot(dir, L);
  float sunVis = (1.0 - uNightFactor * 0.92) * (1.0 - uOvercast * 0.82);

  // Directional Mie forward-scattering aureole & warm sunset belt
  float mieSoft = pow(max(sunDot, 0.0), 5.0);
  float mieTight = pow(max(sunDot, 0.0), 42.0);
  vec3 mieTint = mix(uSunColor, vec3(1.0, 0.54, 0.24), uGoldenFactor * 0.72);
  skyCol += mieTint * (mieSoft * (0.28 + 0.55 * uGoldenFactor) * (0.45 + 0.55 * horBand) + mieTight * 0.62) * sunVis;

  // Crisp HDR Sun Disc (intentionally > 1.0 so HalfFloat bloom & god rays get a luminous solar core!)
  float sunDisc = smoothstep(0.99920, 0.99970, sunDot);
  skyCol += vec3(5.4, 4.4, 3.1) * sunDisc * sunVis * smoothstep(-0.02, 0.06, h);

  // Nighttime warm amber Dublin city light-pollution bounce along low horizon
  if (uNightFactor > 0.01) {
    float cityGlow = horBand * (1.0 - smoothstep(-0.04, 0.22, h));
    skyCol += vec3(0.14, 0.078, 0.036) * cityGlow * uNightFactor * 0.82;
    float zDeep = smoothstep(0.2, 0.95, h);
    skyCol *= mix(1.0, 0.82, zDeep * uNightFactor);
  }

  gl_FragColor = vec4(skyCol, 1.0);
}
`;

// Sculpted Dublin & Wicklow Mountains + Howth Head Aerial Perspective Shader
const MOUNTAIN_VERT = `
varying vec3 vWPos;
varying vec3 vWNorm;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWPos = wp.xyz;
  vWNorm = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const MOUNTAIN_FRAG = `
precision highp float;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uFogColor;
uniform float uNightFactor;
uniform float uGoldenFactor;
uniform float uOvercast;
uniform float uSnowMix;
varying vec3 vWPos;
varying vec3 vWNorm;

float h21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 41.27);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
    mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  return vnoise(p) * 0.56 + vnoise(p * 2.13 + vec2(4.1, 2.9)) * 0.29 + vnoise(p * 4.55 + vec2(9.2, 7.3)) * 0.15;
}

void main() {
  vec3 N = normalize(vWNorm);
  vec3 L = normalize(uSunDir);
  vec3 toPt = vWPos - cameraPosition;
  float dist = length(toPt);
  vec3 Vdir = toPt / max(dist, 0.001);

  float alt = max(0.0, vWPos.y - 3.0);
  float slope = 1.0 - clamp(N.y, 0.0, 1.0);
  float nMacro = fbm(vWPos.xz * 0.0018);
  float nDetail = fbm(vWPos.xz * 0.011 + vec2(13.4, 6.2));

  // Authentic Wicklow vegetation & rock elevation strata:
  // 1. Foothill emerald Irish pastures & conifer plantations
  vec3 pastureCol = mix(vec3(0.065, 0.115, 0.048), vec3(0.115, 0.145, 0.062), nDetail);
  // 2. Mid-mountain purple-brown heather & Wicklow blanket bog
  vec3 heatherCol = mix(vec3(0.125, 0.095, 0.110), vec3(0.175, 0.130, 0.095), nMacro);
  // 3. Exposed Wicklow granite / Great Sugar Loaf quartzite scree
  vec3 rockCol = mix(vec3(0.24, 0.24, 0.25), vec3(0.38, 0.37, 0.35), nDetail);

  vec3 albedo = mix(pastureCol, heatherCol, smoothstep(75.0, 210.0, alt + (nMacro - 0.5) * 65.0));
  float rockMask = clamp(smoothstep(0.22, 0.46, slope) + smoothstep(320.0, 520.0, alt) * 0.55, 0.0, 1.0);
  albedo = mix(albedo, rockCol, rockMask);

  // Subtle winter frost / snow caps on highest Wicklow summits (Kippure, Djouce, Sugar Loaf)
  float frostMask = smoothstep(340.0 - uSnowMix * 160.0, 560.0 - uSnowMix * 120.0, alt + (nDetail - 0.5) * 85.0)
                  * (1.0 - smoothstep(0.32, 0.62, slope));
  albedo = mix(albedo, vec3(0.84, 0.88, 0.94), frostMask * (0.28 + 0.62 * uSnowMix));

  // Directional sun + hemispherical sky bounce (rich topographic relief!)
  float ndl = max(dot(N, L), 0.0);
  float sunVis = (1.0 - uNightFactor * 0.86) * (1.0 - uOvercast * 0.58);
  vec3 amb = mix(uSkyHorizon * 0.28, uSkyTop * 0.42, clamp(N.y * 0.5 + 0.5, 0.0, 1.0));
  amb *= mix(0.68, 0.18, uNightFactor);
  vec3 lit = albedo * (amb + uSunColor * ndl * (1.28 * sunVis));

  // Subtle scattered warm foothill village lights (Rathfarnham / Stepaside / Enniskerry / Bray) at night!
  if (uNightFactor > 0.15 && alt < 135.0) {
    float town = smoothstep(0.84, 0.96, vnoise(vWPos.xz * 0.025)) * (1.0 - smoothstep(35.0, 130.0, alt));
    lit += vec3(1.15, 0.72, 0.34) * town * uNightFactor * 0.55;
  }

  // Physical Rayleigh/Mie Aerial Perspective:
  // Distant Wicklow ridges fade smoothly into luminous atmospheric blue/silver/golden horizon air!
  float aerialDist = clamp((dist - 1500.0) / 5800.0, 0.0, 1.0);
  float rayleigh = 1.0 - exp(-aerialDist * (1.65 + uOvercast * 0.85));
  float altClear = exp(-alt * 0.0022); // Valley mist thicker near base, summits cut crisply!
  float hazeAmt = clamp(rayleigh * (0.58 + 0.42 * altClear), 0.12, 0.86);

  vec3 rayleighBlue = mix(uSkyHorizon, mix(uSkyHorizon, uSkyTop, 0.32), 0.48);
  float sunForward = pow(max(dot(Vdir, L), 0.0), 4.0);
  vec3 mieScatter = mix(uSunColor, vec3(1.0, 0.62, 0.32), uGoldenFactor * 0.72) * sunForward * 0.34 * (1.0 - uNightFactor * 0.85);
  vec3 aerialCol = mix(uFogColor, rayleighBlue, 0.65) + mieScatter;

  vec3 finalCol = mix(lit, aerialCol, hazeAmt);
  // Feather foot of terrain smoothly into horizon mist below y=4.6
  float baseAlpha = smoothstep(-2.0, 10.0, vWPos.y);
  gl_FragColor = vec4(finalCol, baseAlpha);
}
`;

// Endless Sparkling Irish Sea Horizon Shader (East of Poolbeg / Dublin Bay / Clontarf -> Horizon)
const IRISH_SEA_VERT = `
varying vec3 vWPos;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const IRISH_SEA_FRAG = `
precision highp float;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uFogColor;
uniform float uNightFactor;
uniform float uGoldenFactor;
uniform float uOvercast;
uniform float uTime;
varying vec3 vWPos;

float waveH(vec2 p, float t) {
  float w = sin(p.x * 0.042 + p.y * 0.018 + t * 1.15) * 0.42;
  w += sin(p.x * 0.095 - p.y * 0.072 + t * 1.65) * 0.26;
  w += cos(p.x * 0.19 + p.y * 0.22 - t * 2.15) * 0.14;
  w += sin(p.x * 0.41 - p.y * 0.34 + t * 2.85) * 0.07;
  return w;
}

void main() {
  // Cleanly mask out inner mapped Dublin city & bay so there is ZERO Z-fighting with detailed local water or land!
  // Detailed Dublin tiles occupy x in [-4850..5720], z in [-2680..1280].
  float eastEdge = smoothstep(5680.0, 6080.0, vWPos.x);
  float southBay = smoothstep(1320.0, 1780.0, vWPos.z) * smoothstep(2600.0, 3300.0, vWPos.x);
  float northSea = smoothstep(-2720.0, -3150.0, vWPos.z) * smoothstep(4650.0, 5250.0, vWPos.x);
  float seaMask = clamp(max(eastEdge, max(southBay, northSea)), 0.0, 1.0);
  if (seaMask < 0.01) discard;

  vec3 toPt = vWPos - cameraPosition;
  float dist = length(toPt);
  vec3 V = -toPt / max(dist, 0.001);
  vec3 L = normalize(uSunDir);

  // Analytic ocean swell normals (attenuated gently with distance to prevent moire shimmer!)
  float detailFade = 1.0 - smoothstep(1400.0, 6800.0, dist);
  float eps = 1.4;
  float h0 = waveH(vWPos.xz, uTime);
  float hx = waveH(vWPos.xz + vec2(eps, 0.0), uTime);
  float hz = waveH(vWPos.xz + vec2(0.0, eps), uTime);
  vec3 N = normalize(vec3((h0 - hx) * 0.28 * detailFade, 1.0, (h0 - hz) * 0.28 * detailFade));

  float ndv = max(dot(N, V), 0.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndv, 4.2);

  // Authentic deep Irish Sea teal-slate body + sky reflection
  vec3 deepWater = mix(vec3(0.024, 0.088, 0.118), vec3(0.012, 0.028, 0.052), uNightFactor);
  deepWater = mix(deepWater, vec3(0.055, 0.085, 0.102), uOvercast * 0.65);

  vec3 R = reflect(-V, N);
  vec3 skyRef = mix(uSkyHorizon, uSkyTop, pow(clamp(R.y, 0.0, 1.0), 0.55));
  vec3 col = mix(deepWater, skyRef, clamp(fresnel * 0.92, 0.08, 0.92));

  // Sun / moonlight sparkling glitter track across the Irish Sea!
  vec3 H = normalize(L + V);
  float specBroad = pow(max(dot(N, H), 0.0), 36.0) * 0.42;
  float specSharp = pow(max(dot(N, H), 0.0), 210.0) * 1.45;
  float sunVis = (1.0 - uOvercast * 0.80) * mix(1.0, 0.32, uNightFactor);
  col += uSunColor * (specBroad + specSharp) * sunVis;

  // Seamless aerial perspective blend into the distant East horizon sky!
  float horFog = clamp(1.0 - exp(-pow(dist * 0.00024, 1.8)), 0.0, 0.96);
  float farEdge = smoothstep(5400.0, 7900.0, dist);
  vec3 horCol = mix(uFogColor, uSkyHorizon, 0.72);
  col = mix(col, horCol, max(horFog, farEdge));

  gl_FragColor = vec4(col, seaMask);
}
`;

export const ATMOS_PRESET_TUNING = {
  winter: {
    // NVG-04 Reference Palette: luminous smoky plum-mauve overcast sky, obsidian-jade wet reflections, crisp visibility!
    skyTop: 0x3a3040, skyHorizon: 0x63536b, skyGround: 0x111715,
    fog: 0x4a3e50, fogDensity: 0.00155, heightFogDensity: 0.00185, heightFogFalloff: 0.056,
    nightFactor: 0.48, goldenFactor: 0.0, overcast: 1.0,
    bloomStrength: 0.28, exposure: 1.20,
  },
  bluehour: {
    skyTop: 0x0a1e44, skyHorizon: 0x244c80, skyGround: 0x0d1522,
    fog: 0x1b365a, fogDensity: 0.00044, heightFogDensity: 0.00054, heightFogFalloff: 0.068,
    nightFactor: 0.72, goldenFactor: 0.14, overcast: 0.12,
    bloomStrength: 0.34, exposure: 1.12,
  },
  night: {
    skyTop: 0x051029, skyHorizon: 0x162d57, skyGround: 0x050a14,
    fog: 0x0f1f3d, fogDensity: 0.00046, heightFogDensity: 0.00058, heightFogFalloff: 0.068,
    nightFactor: 1.0, goldenFactor: 0.0, overcast: 0.0,
    bloomStrength: 0.36, exposure: 1.14,
  },
  morning: {
    skyTop: 0x114ca0, skyHorizon: 0x86b9e8, skyGround: 0x3b444e,
    fog: 0x8cb8dc, fogDensity: 0.00030, heightFogDensity: 0.00034, heightFogFalloff: 0.075,
    nightFactor: 0.0, goldenFactor: 0.04, overcast: 0.0,
    bloomStrength: 0.16, exposure: 0.98,
  },
  golden: {
    skyTop: 0x1a3b72, skyHorizon: 0xe68445, skyGround: 0x2c1f19,
    fog: 0xc27c54, fogDensity: 0.00040, heightFogDensity: 0.00050, heightFogFalloff: 0.068,
    nightFactor: 0.0, goldenFactor: 1.0, overcast: 0.0,
    bloomStrength: 0.32, exposure: 1.02,
  },
  overcast: {
    skyTop: 0x526478, skyHorizon: 0x9aa8b6, skyGround: 0x3b4148,
    fog: 0x92a0ae, fogDensity: 0.00054, heightFogDensity: 0.00058, heightFogFalloff: 0.065,
    nightFactor: 0.0, goldenFactor: 0.0, overcast: 1.0,
    bloomStrength: 0.12, exposure: 0.98,
  },
};

export class DublinAtmosphere {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
    this._envCache = new Map();

    // Shared reactive uniforms referenced across ALL shaders in Dublin 3D!
    this.sharedUniforms = {
      uSunDir: { value: new THREE.Vector3(-0.45, 0.72, 0.50).normalize() },
      uSunColor: { value: new THREE.Color(0x99bef0) },
      uSkyTop: { value: new THREE.Color(ATMOS_PRESET_TUNING.night.skyTop) },
      uSkyHorizon: { value: new THREE.Color(ATMOS_PRESET_TUNING.night.skyHorizon) },
      uSkyGround: { value: new THREE.Color(ATMOS_PRESET_TUNING.night.skyGround) },
      uFogColor: { value: new THREE.Color(ATMOS_PRESET_TUNING.night.fog) },
      uFogDensity: { value: ATMOS_PRESET_TUNING.night.fogDensity },
      uHeightFogDensity: { value: ATMOS_PRESET_TUNING.night.heightFogDensity },
      uHeightFogFalloff: { value: ATMOS_PRESET_TUNING.night.heightFogFalloff },
      uWetness: { value: 0.25 },
      uNightFactor: { value: 1.0 },
      uGoldenFactor: { value: 0.0 },
      uOvercast: { value: 0.0 },
      uTime: { value: 0.0 },
      uSnowMix: { value: 0.65 },
    };

    this.bloomStrength = ATMOS_PRESET_TUNING.night.bloomStrength;
    this.baseExposure = ATMOS_PRESET_TUNING.night.exposure;
    this._buildSkyDome();
    this._buildNightCelestials();
    this._buildWicklowMountainsAndHeadlands();
    this._buildDublinCountyLandBase();
    this._buildIrishSeaHorizon();
  }

  _buildSkyDome() {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: this.sharedUniforms,
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
    });
    // 5200m sky dome stays strictly inside camera.far (16000) from EVERY pitch angle -> zero sky clipping hole!
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(5200, 64, 48), this.skyMat);
    this.skyDome.renderOrder = -100;
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);
  }

  _buildNightCelestials() {
    this.nightGroup = new THREE.Group();

    const N = 850;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    let seed = 4207;
    const rnd = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };
    const palette = [
      new THREE.Color(0xdbeafe),
      new THREE.Color(0xffffff),
      new THREE.Color(0xfef3c7),
      new THREE.Color(0xbfdbfe),
    ];
    for (let i = 0; i < N; i++) {
      const theta = rnd() * Math.PI * 2;
      const phi = Math.acos(0.08 + rnd() * 0.92);
      const r = 4900;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const c = palette[Math.floor(rnd() * palette.length)];
      const br = 0.55 + rnd() * 0.45;
      col[i * 3] = c.r * br;
      col[i * 3 + 1] = c.g * br;
      col[i * 3 + 2] = c.b * br;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.starMat = new THREE.PointsMaterial({
      size: 16.0,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      fog: false,
    });
    this.nightGroup.add(new THREE.Points(sGeo, this.starMat));

    const mc = document.createElement('canvas');
    mc.width = 128; mc.height = 128;
    const mctx = mc.getContext('2d');
    const mg = mctx.createRadialGradient(54, 52, 8, 64, 64, 62);
    mg.addColorStop(0.0, '#fff9e6');
    mg.addColorStop(0.75, '#f1ebd4');
    mg.addColorStop(0.96, '#d6ceb6');
    mg.addColorStop(1.0, 'rgba(214,206,182,0)');
    mctx.fillStyle = mg;
    mctx.beginPath(); mctx.arc(64, 64, 62, 0, Math.PI * 2); mctx.fill();
    const maria = [[48, 52, 16, 0.14], [76, 46, 12, 0.11], [62, 74, 18, 0.12], [44, 72, 9, 0.10], [82, 68, 10, 0.09]];
    for (const [cx, cy, r, a] of maria) {
      const g2 = mctx.createRadialGradient(cx, cy, 1, cx, cy, r);
      g2.addColorStop(0, `rgba(120,128,145,${a})`);
      g2.addColorStop(1, 'rgba(120,128,145,0)');
      mctx.fillStyle = g2;
      mctx.beginPath(); mctx.arc(cx, cy, r, 0, Math.PI * 2); mctx.fill();
    }
    this.moonMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(mc),
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      fog: false,
    });
    this.moonDisc = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), this.moonMat);
    this.moonDisc.position.set(-1650, 2180, 1800);
    this.moonDisc.lookAt(0, 0, 0);
    this.nightGroup.add(this.moonDisc);

    const hc = document.createElement('canvas');
    hc.width = 128; hc.height = 128;
    const hctx = hc.getContext('2d');
    const hg = hctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    hg.addColorStop(0.0, 'rgba(255, 245, 210, 0.58)');
    hg.addColorStop(0.28, 'rgba(182, 210, 255, 0.24)');
    hg.addColorStop(0.60, 'rgba(120, 160, 225, 0.07)');
    hg.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    hctx.fillStyle = hg;
    hctx.fillRect(0, 0, 128, 128);
    this.moonHaloMat = new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(hc),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      opacity: 0.9,
    });
    this.moonHalo = new THREE.Sprite(this.moonHaloMat);
    this.moonHalo.scale.set(1120, 1120, 1);
    this.moonHalo.position.copy(this.moonDisc.position);
    this.nightGroup.add(this.moonHalo);

    this.skyDome.add(this.nightGroup);
  }

  _buildWicklowMountainsAndHeadlands() {
    this.mountainMat = new THREE.ShaderMaterial({
      uniforms: this.sharedUniforms,
      vertexShader: MOUNTAIN_VERT,
      fragmentShader: MOUNTAIN_FRAG,
      transparent: true,
      depthWrite: true,
      fog: false,
    });

    // Authentic Dublin & Wicklow Mountain Range peaks along the South (+Z) horizon!
    // Ordered West (-X) to East (+X) matching real geographic bearings from Dublin city centre:
    const peaks = [
      // Saggart / Tallaght hills (SW)
      { x: -5600, z: 3850, h: 355, rx: 1450, rz: 980, sharp: 1.5 },
      // Montpelier Hill / Hell Fire Club (SSW)
      { x: -3450, z: 4100, h: 415, rx: 1250, rz: 950, sharp: 1.6 },
      // Tibradden & Cruagh Ridge
      { x: -2150, z: 3900, h: 455, rx: 1180, rz: 880, sharp: 1.55 },
      // Kippure (Majestic tall distant back peak — 757m Wicklow summit!)
      { x: -1850, z: 5750, h: 760, rx: 1750, rz: 1350, sharp: 1.45 },
      // Two Rock Mountain (536m — classic south Dublin skyline dome)
      { x: -820, z: 3950, h: 525, rx: 1120, rz: 860, sharp: 1.55 },
      // Three Rock Mountain (448m — iconic landmark overlooking Sandyford/Dundrum)
      { x: 420, z: 3850, h: 460, rx: 1150, rz: 840, sharp: 1.6 },
      // Glendoo & Prince William's Seat
      { x: 1150, z: 5150, h: 610, rx: 1450, rz: 1080, sharp: 1.5 },
      // Djouce Mountain (725m — towering SSE Wicklow massif)
      { x: 2250, z: 5900, h: 735, rx: 1680, rz: 1250, sharp: 1.48 },
      // Carrickgollogan foothills
      { x: 2450, z: 4200, h: 310, rx: 1050, rz: 780, sharp: 1.5 },
      // Great Sugar Loaf (501m — unmistakable sharp steep quartzite cone!)
      { x: 3550, z: 5050, h: 580, rx: 690, rz: 660, sharp: 2.35 },
      // Little Sugar Loaf
      { x: 4520, z: 4750, h: 365, rx: 720, rz: 640, sharp: 2.0 },
      // Bray Head (dramatic SE headland dropping right into the Irish Sea!)
      { x: 5450, z: 4500, h: 275, rx: 780, rz: 680, sharp: 1.8 },
    ];

    // Deterministic multi-octave mountain ridge crag generator
    const ridgeNoise = (x, z) => (
      Math.sin(x * 0.0029 + z * 0.0017) * 0.42 +
      Math.cos(x * 0.0067 - z * 0.0051) * 0.26 +
      Math.sin(x * 0.0145 + z * 0.0112) * 0.14 +
      Math.cos(x * 0.031 - z * 0.024) * 0.06
    );

    // 1. South Wicklow & Dublin Mountains mesh + seamless South Dublin suburban foothills (x: -7800..+6800, z: +1050..+7200)
    const wSegX = 148, wSegZ = 48;
    const x0 = -7800, x1 = 6800, z0 = 1050, z1 = 7200;
    const wGeo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, wSegX, wSegZ);
    wGeo.rotateX(-Math.PI / 2);
    wGeo.translate((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    const wPos = wGeo.attributes.position;

    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      // Seamless rising foothill apron starting right at South Dublin city edge (z=1150..2500 -> gentle rolling pastures 4.4..38m)
      // transitioning smoothly up into the towering Dublin & Wicklow Mountain summits (z=2500..7000)!
      const envN = Math.min(1.0, Math.max(0.0, (wz - 2150) / 1150));
      const envS = Math.min(1.0, Math.max(0.0, (7150 - wz) / 900));
      const envW = Math.min(1.0, Math.max(0.0, (wx - (-7700)) / 1100));
      const envE = Math.min(1.0, Math.max(0.0, (6450 - wx) / 1150));
      const env = envN * envS * envW * envE;

      // Rolling South Dublin suburban hills (Rathmines/Dundrum/Rathfarnham/Foxrock) closing the horizon cleanly!
      const apronZ = Math.min(1.0, Math.max(0.0, (wz - 1180) / 280));
      const apronE = Math.min(1.0, Math.max(0.0, (3150 - wx) / 650)); // Keep Dublin Bay SE open to the Irish Sea!
      const foothill = (4.4 + apronZ * 18.0 + Math.max(0, ridgeNoise(wx * 1.4, wz * 1.4)) * 12.0) * apronZ * Math.max(apronE, envN);

      let h = 0;
      for (let p = 0; p < peaks.length; p++) {
        const pk = peaks[p];
        const dx = (wx - pk.x) / pk.rx;
        const dz = (wz - pk.z) / pk.rz;
        const r2 = dx * dx + dz * dz;
        if (r2 < 5.5) {
          const val = pk.h * Math.exp(-Math.pow(r2, pk.sharp * 0.5));
          h = Math.max(h, val) + Math.min(h, val) * 0.24;
        }
      }
      if (h > 4.0) {
        const crag = ridgeNoise(wx, wz) * Math.min(82.0, h * 0.16);
        h = Math.max(0, h + crag);
      }
      const totalH = Math.max(foothill, h * env);
      wPos.setY(i, totalH > 0.1 ? totalH : -4.0);
    }
    wGeo.computeVertexNormals();
    this.wicklowMesh = new THREE.Mesh(wGeo, this.mountainMat);
    this.wicklowMesh.frustumCulled = false;
    this.wicklowMesh.renderOrder = -12;
    this.scene.add(this.wicklowMesh);

    // 2. Iconic Howth Head Peninsula framing NE Dublin Bay (x: 5600..8500, z: -5000..-2200)
    const hGeo = new THREE.PlaneGeometry(2900, 2800, 44, 36);
    hGeo.rotateX(-Math.PI / 2);
    hGeo.translate(7100, 0, -3550);
    const hPos = hGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const wx = hPos.getX(i);
      const wz = hPos.getZ(i);
      const dx1 = (wx - 6950) / 980, dz1 = (wz - (-3420)) / 720;
      const dx2 = (wx - 7650) / 680, dz2 = (wz - (-3020)) / 560;
      let h = 195 * Math.exp(-(dx1 * dx1 + dz1 * dz1) * 1.15)
            + 135 * Math.exp(-(dx2 * dx2 + dz2 * dz2) * 1.35);
      h += ridgeNoise(wx * 1.6, wz * 1.6) * Math.min(26.0, h * 0.15);
      const eMask = Math.min(1, Math.max(0, (wx - 5750) / 550)) * Math.min(1, Math.max(0, ((-2350) - wz) / 480));
      hPos.setY(i, -4.0 + Math.max(0, h) * eMask);
    }
    hGeo.computeVertexNormals();
    this.howthMesh = new THREE.Mesh(hGeo, this.mountainMat);
    this.howthMesh.frustumCulled = false;
    this.howthMesh.renderOrder = -12;
    this.scene.add(this.howthMesh);
  }

  /** Seamless low-lying County Dublin land apron (y=1.75) closing unloaded outer-tile gaps & flowing smoothly into Wicklow foothills! */
  _buildDublinCountyLandBase() {
    this.countyBaseMat = new THREE.ShaderMaterial({
      uniforms: this.sharedUniforms,
      vertexShader: MOUNTAIN_VERT,
      fragmentShader: `
        precision highp float;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyHorizon;
        uniform vec3 uFogColor;
        uniform float uNightFactor;
        uniform float uGoldenFactor;
        uniform float uOvercast;
        varying vec3 vWPos;
        varying vec3 vWNorm;

        float h21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 41.27);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
            mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        void main() {
          // Keep Dublin Bay / Irish Sea strictly open to the East (curved coastline Sandymount -> Clontarf!)
          float coastX = vWPos.z > 400.0 ? (2650.0 + (vWPos.z - 400.0) * 0.45)
                       : (vWPos.z < -2300.0 ? 4500.0 : 420.0);
          float landMask = 1.0 - smoothstep(coastX - 380.0, coastX + 260.0, vWPos.x);
          if (landMask < 0.01) discard;

          float dist = length(vWPos - cameraPosition);
          float n1 = vnoise(vWPos.xz * 0.0045);
          float n2 = vnoise(vWPos.xz * 0.022);
          // Soft suburban Dublin slate/green patchwork that blends naturally into South Dublin & Wicklow foothills
          vec3 suburb = mix(vec3(0.11, 0.13, 0.11), vec3(0.16, 0.17, 0.14), n1);
          vec3 pasture = mix(vec3(0.075, 0.125, 0.055), vec3(0.115, 0.150, 0.068), n2);
          float ruralMix = smoothstep(950.0, 2200.0, vWPos.z) + smoothstep(-3600.0, -5200.0, vWPos.x);
          vec3 albedo = mix(suburb, pasture, clamp(ruralMix, 0.0, 1.0));

          float sunVis = (1.0 - uNightFactor * 0.86) * (1.0 - uOvercast * 0.55);
          float ndl = max(normalize(uSunDir).y, 0.12);
          vec3 lit = albedo * (uSkyHorizon * mix(0.42, 0.14, uNightFactor) + uSunColor * ndl * sunVis * 0.95);

          float aerial = clamp(1.0 - exp(-pow(dist * 0.00034, 1.55)), 0.0, 0.90);
          vec3 hazeCol = mix(uFogColor, uSkyHorizon, 0.55);
          gl_FragColor = vec4(mix(lit, hazeCol, aerial), landMask);
        }
      `,
      transparent: true,
      depthWrite: true,
      fog: false,
    });
    // Placed cleanly at y=1.75 (strictly underneath water=2.4 & city ground=4.68 -> ZERO Z-fighting!)
    const baseGeo = new THREE.PlaneGeometry(14200, 10800, 1, 1);
    baseGeo.rotateX(-Math.PI / 2);
    baseGeo.translate(-1400, 1.75, -400);
    this.countyBaseMesh = new THREE.Mesh(baseGeo, this.countyBaseMat);
    this.countyBaseMesh.frustumCulled = false;
    this.countyBaseMesh.renderOrder = -18;
    this.scene.add(this.countyBaseMesh);
  }

  _buildIrishSeaHorizon() {
    this.irishSeaMat = new THREE.ShaderMaterial({
      uniforms: this.sharedUniforms,
      vertexShader: IRISH_SEA_VERT,
      fragmentShader: IRISH_SEA_FRAG,
      transparent: true,
      depthWrite: true,
      fog: false,
    });
    // Vast East Irish Sea plane stretching from Dublin Bay out to the 12.5 km East horizon!
    const seaGeo = new THREE.PlaneGeometry(10800, 15200, 1, 1);
    seaGeo.rotateX(-Math.PI / 2);
    seaGeo.translate(7800, 2.24, -400);
    this.irishSeaMesh = new THREE.Mesh(seaGeo, this.irishSeaMat);
    this.irishSeaMesh.frustumCulled = false;
    this.irishSeaMesh.renderOrder = -15;
    this.scene.add(this.irishSeaMesh);
  }

  applyTimeAndWeather(timePreset, weatherPreset) {
    const t = ATMOS_PRESET_TUNING[timePreset.id] || ATMOS_PRESET_TUNING.morning;
    const u = this.sharedUniforms;
    const wId = weatherPreset ? weatherPreset.id : 'clear';
    const isRain = wId === 'rain';
    const isFog = wId === 'fog';
    const isCloudy = wId === 'cloudy';
    const overMix = Math.max(t.overcast, isRain ? 0.78 : (isFog ? 0.55 : (isCloudy ? 0.36 : 0.0)));

    u.uSunDir.value.set(timePreset.sunPos[0], timePreset.sunPos[1], timePreset.sunPos[2]).normalize();
    u.uSunColor.value.setHex(timePreset.sunColor);
    const isWinterMood = timePreset.id === 'winter';
    const ovTopCol = isWinterMood ? 0x3e3345 : 0x6d7d8c;
    const ovHorCol = isWinterMood ? 0x67576f : 0xaec0cc;
    const ovFogCol = isWinterMood ? 0x4f4256 : 0xa8b5c0;
    const ovBlend = isWinterMood ? 0.35 : (overMix * (1.0 - t.nightFactor) * 0.65);
    u.uSkyTop.value.setHex(t.skyTop).lerp(new THREE.Color(ovTopCol), ovBlend);
    u.uSkyHorizon.value.setHex(t.skyHorizon).lerp(new THREE.Color(ovHorCol), isWinterMood ? 0.28 : (overMix * (1.0 - t.nightFactor) * 0.55));
    u.uSkyGround.value.setHex(t.skyGround);
    u.uFogColor.value.setHex(t.fog).lerp(new THREE.Color(ovFogCol), isWinterMood ? 0.25 : (overMix * (1.0 - t.nightFactor) * 0.45));
    u.uFogDensity.value = t.fogDensity * (weatherPreset ? weatherPreset.fogMul : 1.0);
    u.uHeightFogDensity.value = t.heightFogDensity * (isFog ? 2.2 : (isRain ? 1.55 : 1.0));
    u.uHeightFogFalloff.value = t.heightFogFalloff;
    u.uNightFactor.value = t.nightFactor;
    u.uGoldenFactor.value = t.goldenFactor * (1.0 - overMix * 0.5);
    u.uOvercast.value = overMix;
    u.uSnowMix.value = wId === 'snow' ? 0.92 : (timePreset.id === 'night' ? 0.52 : 0.25);

    // Realistic Dublin wetness (honors explicit weatherPreset.wetness for dry-air wet winter mornings!)
    let wet = 0.28;
    if (weatherPreset && typeof weatherPreset.wetness === 'number') wet = weatherPreset.wetness;
    else if (isRain) wet = 0.98;
    else if (isFog) wet = 0.56;
    else if (timePreset.id === 'winter') wet = 0.88;
    else if (timePreset.id === 'bluehour') wet = 0.68;
    else if (timePreset.id === 'overcast') wet = 0.52;
    else if (timePreset.id === 'night') wet = 0.46;
    else if (wId === 'snow') wet = 0.34;
    else if (isCloudy) wet = 0.42;
    u.uWetness.value = wet;

    this.bloomStrength = t.bloomStrength * (isRain ? 1.12 : 1.0);
    this.baseExposure = t.exposure;

    const nightVis = timePreset.nightSkyOpacity * (1.0 - (isRain ? 0.55 : (isFog ? 0.45 : 0.0)));
    this.nightGroup.visible = nightVis > 0.02;
    this.moonMat.opacity = nightVis;
    this.moonHaloMat.opacity = nightVis * 0.92;
    this.starMat.opacity = nightVis * 0.92;
    this._baseStarOp = nightVis * 0.92;
  }

  /** Cache real physical Rayleigh/Mie HDR PMREM environment map per (timeId, weatherId). */
  getEnvMap(timePreset, weatherPreset) {
    const key = `${timePreset.id}_${weatherPreset ? weatherPreset.id : 'default'}`;
    if (this._envCache.has(key)) return this._envCache.get(key);

    const envScene = new THREE.Scene();
    const eMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      fog: false,
      uniforms: {
        uSunDir: { value: this.sharedUniforms.uSunDir.value.clone() },
        uSunColor: { value: this.sharedUniforms.uSunColor.value.clone() },
        uSkyTop: { value: this.sharedUniforms.uSkyTop.value.clone() },
        uSkyHorizon: { value: this.sharedUniforms.uSkyHorizon.value.clone() },
        uSkyGround: { value: this.sharedUniforms.uSkyGround.value.clone() },
        uNightFactor: { value: this.sharedUniforms.uNightFactor.value },
        uGoldenFactor: { value: this.sharedUniforms.uGoldenFactor.value },
        uOvercast: { value: this.sharedUniforms.uOvercast.value },
        uTime: { value: 0.0 },
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
    });
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 24, 14), eMat));
    if (this.sharedUniforms.uNightFactor.value > 0.2 || this.sharedUniforms.uGoldenFactor.value > 0.3) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(86, 86, 20, 24, 1, true),
        new THREE.MeshBasicMaterial({
          color: this.sharedUniforms.uNightFactor.value > 0.2 ? 0xffae55 : 0xffcc88,
          side: THREE.BackSide,
          transparent: true,
          opacity: this.sharedUniforms.uNightFactor.value > 0.2 ? 0.36 : 0.28,
        })
      );
      band.position.y = 2;
      envScene.add(band);
    }

    const rt = this.pmrem.fromScene(envScene, 0.025);
    eMat.dispose();
    this._envCache.set(key, rt.texture);
    return rt.texture;
  }

  update(elapsed, cameraPos) {
    this.sharedUniforms.uTime.value = elapsed;
    this.skyDome.position.copy(cameraPos);
    if (this.nightGroup.visible && this._baseStarOp) {
      this.starMat.opacity = this._baseStarOp * (0.88 + Math.sin(elapsed * 1.7) * 0.12);
    }
  }
}
