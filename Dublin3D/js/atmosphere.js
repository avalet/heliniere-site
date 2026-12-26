// Dublin 3D v21 — Physical Rayleigh/Mie Atmosphere, Procedural Cirrus Sky, Cratered Moon & HDR PMREM IBL!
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

  // Crisp HDR Sun Disc (intentionally > 1.0 so HalfFloat bloom gives a natural solar halo!)
  float sunDisc = smoothstep(0.99925, 0.99972, sunDot);
  skyCol += vec3(5.2, 4.3, 3.0) * sunDisc * sunVis * smoothstep(-0.02, 0.06, h);

  // Nighttime warm amber Dublin city light-pollution bounce along low horizon (pure smooth analytical)
  if (uNightFactor > 0.01) {
    float cityGlow = horBand * (1.0 - smoothstep(-0.04, 0.22, h));
    skyCol += vec3(0.14, 0.078, 0.036) * cityGlow * uNightFactor * 0.82;
    float zDeep = smoothstep(0.2, 0.95, h);
    skyCol *= mix(1.0, 0.82, zDeep * uNightFactor);
  }

  gl_FragColor = vec4(skyCol, 1.0);
}
`;

export const ATMOS_PRESET_TUNING = {
  night: {
    skyTop: 0x051029, skyHorizon: 0x162d57, skyGround: 0x050a14,
    fog: 0x0f1f3d, fogDensity: 0.00046, heightFogDensity: 0.00058, heightFogFalloff: 0.068,
    nightFactor: 1.0, goldenFactor: 0.0, overcast: 0.0,
    bloomStrength: 0.38, exposure: 1.15,
  },
  morning: {
    skyTop: 0x114ca0, skyHorizon: 0x86b9e8, skyGround: 0x3b444e,
    fog: 0x8cb8dc, fogDensity: 0.00032, heightFogDensity: 0.00036, heightFogFalloff: 0.075,
    nightFactor: 0.0, goldenFactor: 0.04, overcast: 0.0,
    bloomStrength: 0.16, exposure: 0.98,
  },
  golden: {
    skyTop: 0x1a3b72, skyHorizon: 0xe68445, skyGround: 0x2c1f19,
    fog: 0xc27c54, fogDensity: 0.00042, heightFogDensity: 0.00052, heightFogFalloff: 0.068,
    nightFactor: 0.0, goldenFactor: 1.0, overcast: 0.0,
    bloomStrength: 0.34, exposure: 1.02,
  },
  overcast: {
    skyTop: 0x526478, skyHorizon: 0x9aa8b6, skyGround: 0x3b4148,
    fog: 0x92a0ae, fogDensity: 0.00056, heightFogDensity: 0.00060, heightFogFalloff: 0.065,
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
    };

    this.bloomStrength = ATMOS_PRESET_TUNING.night.bloomStrength;
    this.baseExposure = ATMOS_PRESET_TUNING.night.exposure;
    this._buildSkyDome();
    this._buildNightCelestials();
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
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(2400, 64, 48), this.skyMat);
    this.skyDome.renderOrder = -100;
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);
  }

  _buildNightCelestials() {
    this.nightGroup = new THREE.Group();

    // Multi-hue subtle starfield (cool blue-white, warm amber, pale white stars!)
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
      const r = 1350;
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
      size: 4.2,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      fog: false,
    });
    this.nightGroup.add(new THREE.Points(sGeo, this.starMat));

    // Cratered procedural lunar disc texture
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
    this.moonDisc = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), this.moonMat);
    this.moonDisc.position.set(-480, 620, 520);
    this.moonDisc.lookAt(0, 0, 0);
    this.nightGroup.add(this.moonDisc);

    // Multi-ring soft atmospheric moon halo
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
    this.moonHalo.scale.set(340, 340, 1);
    this.moonHalo.position.copy(this.moonDisc.position);
    this.nightGroup.add(this.moonHalo);

    this.skyDome.add(this.nightGroup);
  }

  applyTimeAndWeather(timePreset, weatherPreset) {
    const t = ATMOS_PRESET_TUNING[timePreset.id] || ATMOS_PRESET_TUNING.morning;
    const u = this.sharedUniforms;
    const wId = weatherPreset ? weatherPreset.id : 'clear';
    const isRain = wId === 'rain';
    const isFog = wId === 'fog';
    const isCloudy = wId === 'cloudy';
    const overMix = Math.max(t.overcast, isRain ? 0.78 : (isFog ? 0.55 : (isCloudy ? 0.34 : 0.0)));

    u.uSunDir.value.set(timePreset.sunPos[0], timePreset.sunPos[1], timePreset.sunPos[2]).normalize();
    u.uSunColor.value.setHex(timePreset.sunColor);
    u.uSkyTop.value.setHex(t.skyTop).lerp(new THREE.Color(0x6d7d8c), overMix * (1.0 - t.nightFactor) * 0.65);
    u.uSkyHorizon.value.setHex(t.skyHorizon).lerp(new THREE.Color(0xaec0cc), overMix * (1.0 - t.nightFactor) * 0.55);
    u.uSkyGround.value.setHex(t.skyGround);
    u.uFogColor.value.setHex(t.fog).lerp(new THREE.Color(0xa8b5c0), overMix * (1.0 - t.nightFactor) * 0.45);
    u.uFogDensity.value = t.fogDensity * (weatherPreset ? weatherPreset.fogMul : 1.0);
    u.uHeightFogDensity.value = t.heightFogDensity * (isFog ? 2.2 : (isRain ? 1.55 : 1.0));
    u.uHeightFogFalloff.value = t.heightFogFalloff;
    u.uNightFactor.value = t.nightFactor;
    u.uGoldenFactor.value = t.goldenFactor * (1.0 - overMix * 0.5);
    u.uOvercast.value = overMix;

    // Realistic Dublin wetness (drives specular puddles & dark damp asphalt/cobbles!)
    let wet = 0.06;
    if (isRain) wet = 0.98;
    else if (isFog) wet = 0.42;
    else if (timePreset.id === 'overcast') wet = 0.38;
    else if (timePreset.id === 'night') wet = 0.30;
    else if (wId === 'snow') wet = 0.24;
    else if (isCloudy) wet = 0.14;
    u.uWetness.value = wet;

    this.bloomStrength = t.bloomStrength * (isRain ? 1.15 : 1.0);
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
    // Warm amber city-window bounce band so docklands glass & cars pick up Dublin city light at night/golden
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
