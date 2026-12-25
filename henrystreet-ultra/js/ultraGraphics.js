// Henry Street Dash — ULTRAREALISM Graphics & Shader Pipeline
// Real-time planar wet-puddle reflections, 2K HDRI PMREM, procedural volumetric sky dome,
// Sobel normal/roughness facade PBR synthesis, volumetric lamp shafts, sculpted Dublin street props,
// and multi-pass AAA cinema post-processing (HalfFloat MSAA + UnrealBloom + Anamorphic Lens & Rain FX).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const QUALITY_PRESETS = {
  ultra: {
    id: 'ultra',
    label: 'ULTRA',
    maxDpr: 2.0,
    msaaSamples: 4,
    shadowMapSize: 2048,
    shadows: true,
    reflections: true,
    reflectSize: 768,
    reflectEveryN: 1,
    bloom: true,
    bloomStrength: 0.34,
    bloomRadius: 0.52,
    bloomThreshold: 0.86,
    anamorphic: 1.0,
    lensRain: 1.0,
    volumetricCones: true,
    mistLayers: true,
    anisotropy: 16,
    lampLightCount: 4,
    spillLightCount: 4,
    rainCount: 420,
    splashCount: 46,
    crowdCount: 10,
    segCount: 7,
    farClip: 480
  },
  high: {
    id: 'high',
    label: 'HIGH',
    maxDpr: 1.5,
    msaaSamples: 2,
    shadowMapSize: 1024,
    shadows: true,
    reflections: true,
    reflectSize: 512,
    reflectEveryN: 2,
    bloom: true,
    bloomStrength: 0.28,
    bloomRadius: 0.45,
    bloomThreshold: 0.90,
    anamorphic: 0.75,
    lensRain: 0.75,
    volumetricCones: true,
    mistLayers: true,
    anisotropy: 8,
    lampLightCount: 3,
    spillLightCount: 2,
    rainCount: 240,
    splashCount: 26,
    crowdCount: 6,
    segCount: 6,
    farClip: 420
  },
  balanced: {
    id: 'balanced',
    label: 'BALANCED',
    maxDpr: 1.0,
    msaaSamples: 0,
    shadowMapSize: 1024,
    shadows: false,
    reflections: false,
    reflectSize: 256,
    reflectEveryN: 4,
    bloom: true,
    bloomStrength: 0.22,
    bloomRadius: 0.38,
    bloomThreshold: 0.95,
    anamorphic: 0.4,
    lensRain: 0.4,
    volumetricCones: true,
    mistLayers: false,
    anisotropy: 4,
    lampLightCount: 2,
    spillLightCount: 1,
    rainCount: 120,
    splashCount: 14,
    crowdCount: 4,
    segCount: 6,
    farClip: 360
  }
};

// ---------------------------------------------------------------------------
// 1. Real-Time Planar Wet-Puddle Reflection System
// ---------------------------------------------------------------------------
export function createPlanarReflector(renderer, preset) {
  const size = preset.reflectSize || 512;
  const target = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    depthBuffer: true,
    stencilBuffer: false
  });
  target.texture.generateMipmaps = false;

  const reflectCam = new THREE.PerspectiveCamera();
  const textureMatrix = new THREE.Matrix4();
  const biasMatrix = new THREE.Matrix4().set(
    0.5, 0.0, 0.0, 0.5,
    0.0, 0.5, 0.0, 0.5,
    0.0, 0.0, 0.5, 0.5,
    0.0, 0.0, 0.0, 1.0
  );
  const fwd = new THREE.Vector3();
  const lookPt = new THREE.Vector3();
  let frameCounter = 0;

  return {
    target,
    texture: target.texture,
    textureMatrix,
    enabled: !!preset.reflections,
    planeY: 0.004,
    update(scene, mainCamera, hiddenMeshes = []) {
      if (!this.enabled) return;
      frameCounter++;
      if (preset.reflectEveryN > 1 && (frameCounter % preset.reflectEveryN) !== 0) return;

      mainCamera.updateMatrixWorld();
      mainCamera.getWorldDirection(fwd);

      reflectCam.fov = mainCamera.fov;
      reflectCam.aspect = mainCamera.aspect;
      reflectCam.near = mainCamera.near;
      reflectCam.far = Math.min(mainCamera.far, 280);
      reflectCam.updateProjectionMatrix();

      const py = this.planeY;
      reflectCam.position.set(
        mainCamera.position.x,
        2 * py - mainCamera.position.y,
        mainCamera.position.z
      );
      lookPt.set(
        mainCamera.position.x + fwd.x,
        2 * py - (mainCamera.position.y + fwd.y),
        mainCamera.position.z + fwd.z
      );
      reflectCam.up.set(0, 1, 0);
      reflectCam.lookAt(lookPt);
      reflectCam.updateMatrixWorld();

      textureMatrix
        .copy(biasMatrix)
        .multiply(reflectCam.projectionMatrix)
        .multiply(reflectCam.matrixWorldInverse);

      const prevVis = hiddenMeshes.map((m) => {
        const v = m ? m.visible : false;
        if (m) m.visible = false;
        return v;
      });
      const prevShadowAuto = renderer.shadowMap.autoUpdate;
      const prevRenderTarget = renderer.getRenderTarget();

      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, reflectCam);

      renderer.setRenderTarget(prevRenderTarget);
      renderer.shadowMap.autoUpdate = prevShadowAuto;
      hiddenMeshes.forEach((m, i) => {
        if (m) m.visible = prevVis[i];
      });
    }
  };
}

// ---------------------------------------------------------------------------
// 2. Ultra Wet Cobblestone & Mirror-Puddle Shader (Fresnel + Rain Ripples!)
// ---------------------------------------------------------------------------
export function applyUltraWetRoadShader(mat, roadUniforms) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = roadUniforms.uTime;
    shader.uniforms.uScrollZ = roadUniforms.uScrollZ;
    shader.uniforms.uWetness = roadUniforms.uWetness;
    shader.uniforms.uRainStrength = roadUniforms.uRainStrength;
    shader.uniforms.uReflectionTex = roadUniforms.uReflectionTex;
    shader.uniforms.uReflectMatrix = roadUniforms.uReflectMatrix;
    shader.uniforms.uReflectEnabled = roadUniforms.uReflectEnabled;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform mat4 uReflectMatrix;
        varying vec3 vWorldPos;
        varying vec4 vReflectCoord;
        `
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        #include <project_vertex>
        vec4 ultraWorldPos = modelMatrix * vec4(transformed, 1.0);
        vWorldPos = ultraWorldPos.xyz;
        vReflectCoord = uReflectMatrix * ultraWorldPos;
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uTime;
        uniform float uScrollZ;
        uniform float uWetness;
        uniform float uRainStrength;
        uniform sampler2D uReflectionTex;
        uniform float uReflectEnabled;
        varying vec3 vWorldPos;
        varying vec4 vReflectCoord;

        float h21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
            mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        vec2 rainRippleGrad(vec2 p, float t) {
          vec2 cell = floor(p);
          vec2 f = fract(p) - 0.5;
          float rnd = h21(cell);
          float age = fract(t * (0.85 + rnd * 0.65) + rnd * 13.7);
          float d = length(f) + 0.0001;
          float r = age * 0.45;
          float wave = sin((d - r) * 42.0) * exp(-abs(d - r) * 14.0) * (1.0 - age) * step(0.28, rnd);
          return (f / d) * wave;
        }
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        vec2 pUV = vec2(vWorldPos.x * 0.22, (vWorldPos.z - uScrollZ) * 0.17);
        float pN = vnoise(pUV) * 0.58 + vnoise(pUV * 2.3 + 4.1) * 0.28 + vnoise(pUV * 5.4 - 1.7) * 0.14;
        // Encourage natural water pooling along gutter channels and gentle carriageway dips
        float gutterBoost = smoothstep(2.6, 4.4, abs(vWorldPos.x)) * 0.14;
        float puddleRaw = smoothstep(0.47, 0.60, pN + gutterBoost);
        float puddle = puddleRaw * clamp(uWetness * 1.15, 0.0, 1.0);
        float dampMask = smoothstep(0.30, 0.55, pN) * uWetness;
        // Wet stone porosity darkening (water fills micro-cavities and lowers diffuse albedo)
        diffuseColor.rgb *= mix(1.0, 0.66, dampMask);
        diffuseColor.rgb *= mix(1.0, 0.36, puddle);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        vec2 rPos = vec2(vWorldPos.x, vWorldPos.z - uScrollZ);
        vec2 ripGrad = (rainRippleGrad(rPos * 1.85, uTime) + rainRippleGrad(rPos * 2.85 + 3.7, uTime * 1.18)) * uRainStrength;
        float ripMag = length(ripGrad);
        float baseRough = mix(clamp(roughnessFactor * 0.92, 0.42, 0.88), 0.24, dampMask);
        roughnessFactor = mix(baseRough, 0.032, puddle);
        roughnessFactor = clamp(roughnessFactor + ripMag * 0.06 * puddle, 0.025, 0.90);
        `
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        #include <opaque_fragment>
        if (uReflectEnabled > 0.5 && uWetness > 0.04) {
          vec3 viewDirW = normalize(cameraPosition - vWorldPos);
          vec2 wind = vec2(
            sin(rPos.x * 3.1 + uTime * 2.2) * cos(rPos.y * 2.7 - uTime * 1.6),
            cos(rPos.x * 2.6 - uTime * 1.8) * sin(rPos.y * 3.3 + uTime * 2.1)
          ) * 0.04;
          vec3 puddleN = normalize(vec3((ripGrad.x * 0.32 + wind.x) * puddle, 1.0, (ripGrad.y * 0.32 + wind.y) * puddle));
          float ndotv = clamp(dot(puddleN, viewDirW), 0.0, 1.0);
          float fresnel = 0.05 + 0.95 * pow(1.0 - ndotv, 3.8);

          vec2 reflUv = vReflectCoord.xy / max(0.0001, vReflectCoord.w);
          vec2 cobbleJitter = vec2(vnoise(rPos * 6.5) - 0.5, vnoise(rPos * 6.5 + 11.3) - 0.5) * 0.016;
          vec2 puddleUv = clamp(reflUv + (ripGrad * 0.016 + wind * 0.008), 0.003, 0.997);
          vec2 dampUv = clamp(reflUv + cobbleJitter, 0.003, 0.997);

          vec3 reflSharp = texture2D(uReflectionTex, puddleUv).rgb;
          vec3 reflSoft = (
            texture2D(uReflectionTex, clamp(dampUv + vec2(0.005, 0.004), 0.003, 0.997)).rgb +
            texture2D(uReflectionTex, clamp(dampUv - vec2(0.005, 0.004), 0.003, 0.997)).rgb +
            texture2D(uReflectionTex, clamp(dampUv + vec2(-0.004, 0.006), 0.003, 0.997)).rgb +
            texture2D(uReflectionTex, clamp(dampUv + vec2(0.004, -0.006), 0.003, 0.997)).rgb
          ) * 0.25;

          reflSharp = min(reflSharp, vec3(3.2));
          reflSoft = min(reflSoft, vec3(2.2));

          float puddleReflAmt = puddle * clamp(0.32 + fresnel * 0.78, 0.0, 0.92);
          float dampReflAmt = (1.0 - puddle) * dampMask * fresnel * 0.36;

          gl_FragColor.rgb = mix(gl_FragColor.rgb, reflSharp, puddleReflAmt);
          gl_FragColor.rgb += reflSoft * dampReflAmt;
          // Crisp rain-ripple specular rim glints inside puddles
          gl_FragColor.rgb += vec3(0.75, 0.85, 1.0) * ripMag * puddle * 0.16;
        }
        `
      );
  };
  mat.customProgramCacheKey = () => 'ultra_wet_road_v2';
}

// ---------------------------------------------------------------------------
// 3. Procedural Volumetric Atmospheric Sky Dome (Rayleigh + Layered Clouds + City Glow)
// ---------------------------------------------------------------------------
export function createUltraSkyDome() {
  const uniforms = {
    uTime: { value: 0 },
    uZenithColor: { value: new THREE.Color(0x162238) },
    uHorizonColor: { value: new THREE.Color(0x4b5c78) },
    uGroundGlowColor: { value: new THREE.Color(0x3a2419) },
    uCloudLightColor: { value: new THREE.Color(0x9fb3cc) },
    uCloudDarkColor: { value: new THREE.Color(0x1c2536) },
    uSunColor: { value: new THREE.Color(0xffcfa0) },
    uSunDir: { value: new THREE.Vector3(-0.22, 0.18, -0.96).normalize() },
    uCloudCover: { value: 0.68 },
    uStarIntensity: { value: 0.25 },
    uSunIntensity: { value: 0.55 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundGlowColor;
      uniform vec3 uCloudLightColor;
      uniform vec3 uCloudDarkColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uCloudCover;
      uniform float uStarIntensity;
      uniform float uSunIntensity;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 5; i++) {
          v += a * noise2(p);
          p = rot * p * 2.04 + vec2(13.1, 7.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Rayleigh atmospheric horizon-to-zenith scatter
        vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.52));

        // Warm Dublin sodium/LED city light pollution bouncing up near the horizon
        float cityBand = exp(-max(0.0, d.y) * 7.5);
        sky += uGroundGlowColor * cityBand * 0.45;

        // Mie forward scattering solar/lunar halo + crisp disc
        float sunCos = max(0.0, dot(d, normalize(uSunDir)));
        float mieHalo = pow(sunCos, 9.0) * 0.42 + pow(sunCos, 64.0) * 0.75;
        float sunDisc = smoothstep(0.9985, 0.9996, sunCos) * 2.4;
        sky += uSunColor * (mieHalo + sunDisc) * uSunIntensity;

        // Subtle crisp stars peeking through gaps at night
        if (uStarIntensity > 0.02 && d.y > 0.04) {
          vec2 starUv = d.xz / (d.y + 0.15) * 95.0;
          float s = hash21(floor(starUv));
          float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + s * 62.0);
          float star = smoothstep(0.994, 0.9995, s) * twinkle * smoothstep(0.04, 0.32, d.y);
          sky += vec3(0.88, 0.93, 1.0) * star * uStarIntensity * 1.4;
        }

        // Layered 3D perspective cloud deck with self-shadowing & city underglow
        if (d.y > 0.01) {
          vec2 cUv = d.xz / (d.y + 0.14);
          vec2 drift1 = vec2(uTime * 0.011, uTime * 0.016);
          vec2 drift2 = vec2(-uTime * 0.006, uTime * 0.022);
          float c1 = fbm(cUv * 0.85 + drift1);
          float c2 = fbm(cUv * 1.95 + drift2 + c1 * 0.45);
          float density = smoothstep(1.0 - uCloudCover, 1.0 - uCloudCover * 0.32, c1 * 0.68 + c2 * 0.32);

          // Sample slightly toward sun for realistic lit cloud silver-lining vs dark raincloud belly
          vec2 sunOff = normalize(uSunDir.xz + vec2(0.001)) * 0.16;
          float cSun = fbm((cUv + sunOff) * 0.85 + drift1);
          float lit = clamp((c1 - cSun) * 2.8 + 0.52, 0.0, 1.0);
          vec3 cloudCol = mix(uCloudDarkColor, uCloudLightColor, lit);
          // Warm city glow reflecting on low cloud undersides
          cloudCol += uGroundGlowColor * (1.0 - lit) * 0.38 * exp(-d.y * 2.4);
          // Solar rim scatter on cloud edges
          cloudCol += uSunColor * pow(sunCos, 6.0) * (1.0 - density * 0.4) * uSunIntensity * 0.65;

          float horizonFade = smoothstep(0.01, 0.16, d.y);
          sky = mix(sky, cloudCol, density * horizonFade * 0.92);
        }

        // Below horizon blends cleanly into fog/ground glow
        if (d.y < 0.0) {
          sky = mix(uHorizonColor, uGroundGlowColor * 0.6, clamp(-d.y * 4.0, 0.0, 1.0));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(310, 48, 32), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return { mesh, uniforms };
}

// Theme sky palette mapping for all 16 Dublin & Christmas themes
export const SKY_PALETTES = {
  default: {
    zenith: 0x162236, horizon: 0x4b5c74, glow: 0x6a3c22, cloudLit: 0xa0b4cc, cloudDark: 0x222c3d,
    sun: 0xffc690, sunDir: [-0.25, 0.14, -0.95], cover: 0.78, stars: 0.15, sunInt: 0.55, wetness: 0.95
  },
  early_morning: {
    zenith: 0x3b72b5, horizon: 0xf4cfa8, glow: 0xf5b982, cloudLit: 0xfff0dd, cloudDark: 0x7b8ea8,
    sun: 0xffd39a, sunDir: [0.35, 0.22, -0.90], cover: 0.45, stars: 0.0, sunInt: 1.05, wetness: 0.42
  },
  morning_commute: {
    zenith: 0x3f78b8, horizon: 0xbcd4eb, glow: 0x8ea4b8, cloudLit: 0xeef4fa, cloudDark: 0x687b92,
    sun: 0xfff2dc, sunDir: [0.28, 0.38, -0.88], cover: 0.58, stars: 0.0, sunInt: 0.95, wetness: 0.35
  },
  midday: {
    zenith: 0x1e66c4, horizon: 0x99caf5, glow: 0x8bb9e6, cloudLit: 0xffffff, cloudDark: 0x8aa2be,
    sun: 0xfffce8, sunDir: [0.18, 0.68, -0.70], cover: 0.42, stars: 0.0, sunInt: 1.15, wetness: 0.18
  },
  afternoon: {
    zenith: 0x4c6787, horizon: 0xb6c3d1, glow: 0x7a8594, cloudLit: 0xe8edf2, cloudDark: 0x647182,
    sun: 0xffe8b8, sunDir: [-0.30, 0.44, -0.84], cover: 0.72, stars: 0.0, sunInt: 0.75, wetness: 0.45
  },
  golden_hour: {
    zenith: 0x2c3c6e, horizon: 0xf28b4c, glow: 0xd65d28, cloudLit: 0xffc688, cloudDark: 0x5c3648,
    sun: 0xff9a44, sunDir: [-0.22, 0.12, -0.96], cover: 0.55, stars: 0.05, sunInt: 1.35, wetness: 0.58
  },
  rainy_dusk: {
    zenith: 0x10192b, horizon: 0x33445c, glow: 0x6b3f1e, cloudLit: 0x6c829e, cloudDark: 0x151e2e,
    sun: 0xa8c4e0, sunDir: [-0.15, 0.16, -0.97], cover: 0.88, stars: 0.0, sunInt: 0.35, wetness: 1.0
  },
  twilight: {
    zenith: 0x121036, horizon: 0x4a2f63, glow: 0x7a3d24, cloudLit: 0x9a78a8, cloudDark: 0x1c1836,
    sun: 0xffa064, sunDir: [-0.28, 0.09, -0.95], cover: 0.60, stars: 0.45, sunInt: 0.55, wetness: 0.72
  },
  late_evening: {
    zenith: 0x090d1f, horizon: 0x212945, glow: 0x78441e, cloudLit: 0x5a6380, cloudDark: 0x101424,
    sun: 0xdce6ff, sunDir: [0.18, 0.35, -0.91], cover: 0.74, stars: 0.55, sunInt: 0.38, wetness: 0.92
  },
  midnight: {
    zenith: 0x050816, horizon: 0x161b36, glow: 0x59264a, cloudLit: 0x4c5878, cloudDark: 0x0a0d1c,
    sun: 0xd8e8ff, sunDir: [0.22, 0.42, -0.88], cover: 0.45, stars: 0.95, sunInt: 0.48, wetness: 0.80
  },
  after_hours: {
    zenith: 0x040714, horizon: 0x181438, glow: 0x7a1c54, cloudLit: 0x3c6482, cloudDark: 0x0a0c1e,
    sun: 0x7dd3fc, sunDir: [-0.16, 0.32, -0.93], cover: 0.68, stars: 0.65, sunInt: 0.35, wetness: 1.0
  },
  xmas_day: {
    zenith: 0x2a4878, horizon: 0x8ea9cc, glow: 0x6b3a2c, cloudLit: 0xf4f7fc, cloudDark: 0x4b6182,
    sun: 0xfff0cc, sunDir: [0.24, 0.24, -0.94], cover: 0.72, stars: 0.0, sunInt: 0.85, wetness: 0.74
  },
  xmas_eve: {
    zenith: 0x0c1a38, horizon: 0x293e6b, glow: 0x8a4220, cloudLit: 0x8ea4c9, cloudDark: 0x15223e,
    sun: 0xffe4aa, sunDir: [-0.20, 0.16, -0.96], cover: 0.68, stars: 0.55, sunInt: 0.45, wetness: 0.85
  },
  xmas_lights: {
    zenith: 0x081128, horizon: 0x1f2f54, glow: 0x9c4c1c, cloudLit: 0x998468, cloudDark: 0x111a32,
    sun: 0xffe296, sunDir: [0.12, 0.32, -0.93], cover: 0.62, stars: 0.72, sunInt: 0.42, wetness: 0.88
  },
  xmas_snowstorm: {
    zenith: 0x24344d, horizon: 0x6c7f99, glow: 0x6e4a2e, cloudLit: 0xbccad9, cloudDark: 0x35465e,
    sun: 0xdbeafe, sunDir: [0.0, 0.35, -0.93], cover: 0.95, stars: 0.0, sunInt: 0.25, wetness: 0.82
  },
  xmas_midnight: {
    zenith: 0x050d22, horizon: 0x18284d, glow: 0x914c1e, cloudLit: 0x7c8aa6, cloudDark: 0x0b152b,
    sun: 0xfef08a, sunDir: [0.16, 0.40, -0.90], cover: 0.50, stars: 1.0, sunInt: 0.52, wetness: 0.88
  }
};

export function updateSkyForTheme(skyDome, themeId) {
  if (!skyDome) return 0.85;
  const pal = SKY_PALETTES[themeId] || SKY_PALETTES.default;
  const u = skyDome.uniforms;
  u.uZenithColor.value.setHex(pal.zenith);
  u.uHorizonColor.value.setHex(pal.horizon);
  u.uGroundGlowColor.value.setHex(pal.glow);
  u.uCloudLightColor.value.setHex(pal.cloudLit);
  u.uCloudDarkColor.value.setHex(pal.cloudDark);
  u.uSunColor.value.setHex(pal.sun);
  u.uSunDir.value.set(pal.sunDir[0], pal.sunDir[1], pal.sunDir[2]).normalize();
  u.uCloudCover.value = pal.cover;
  u.uStarIntensity.value = pal.stars;
  u.uSunIntensity.value = pal.sunInt;
  return pal.wetness;
}

// ---------------------------------------------------------------------------
// 4. Runtime PBR Normal + Roughness/Glass + Emissive Map Synthesis for Facades
// ---------------------------------------------------------------------------
export function synthesizeFacadePBRMaps(img, maxAnisotropy = 8) {
  const w = 512;
  const h = Math.max(256, Math.round((w * img.height) / img.width));
  const srcC = document.createElement('canvas');
  srcC.width = w;
  srcC.height = h;
  const srcG = srcC.getContext('2d');
  srcG.drawImage(img, 0, 0, w, h);
  const srcData = srcG.getImageData(0, 0, w, h).data;

  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    lum[i] = (0.2126 * srcData[p] + 0.7152 * srcData[p + 1] + 0.0722 * srcData[p + 2]) / 255;
  }

  // Sobel tangent-space Normal Map + Roughness (glassy windows vs matte brick/stone) + Warm Emissive
  const norC = document.createElement('canvas');
  norC.width = w; norC.height = h;
  const norG = norC.getContext('2d');
  const norImg = norG.createImageData(w, h);
  const nd = norImg.data;

  const roughC = document.createElement('canvas');
  roughC.width = w; roughC.height = h;
  const roughG = roughC.getContext('2d');
  const roughImg = roughG.createImageData(w, h);
  const rd = roughImg.data;

  const emC = document.createElement('canvas');
  emC.width = w; emC.height = h;
  const emG = emC.getContext('2d');
  const emImg = emG.createImageData(w, h);
  const ed = emImg.data;

  const ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(h - 1, y + 1);
    const groundRow = y / h; // 1.0 = bottom street level
    const wetGround = ss(0.76, 0.99, groundRow);

    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(w - 1, x + 1);
      const idx = y * w + x;
      const p = idx * 4;

      const tl = lum[y0 * w + x0], t = lum[y0 * w + x], tr = lum[y0 * w + x1];
      const l = lum[y * w + x0], r = lum[y * w + x1];
      const bl = lum[y1 * w + x0], b = lum[y1 * w + x], br = lum[y1 * w + x1];

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      const strength = 2.6;
      const nx = -dx * strength;
      const ny = -dy * strength;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);

      nd[p] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      nd[p + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      nd[p + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      nd[p + 3] = 255;

      // Detect glowing shopfronts & dark reflective upper glass panes vs rough brick/stone
      const cr = srcData[p] / 255;
      const cg = srcData[p + 1] / 255;
      const cb = srcData[p + 2] / 255;
      const L = lum[idx];
      const warmWindow = ss(0.58, 0.90, L) * (0.45 + 0.55 * ss(0.04, 0.24, cr - cb));
      const darkGlass = (1.0 - ss(0.08, 0.22, L)) * ss(0.18, 0.92, groundRow);
      const glassMask = Math.min(1, warmWindow + darkGlass * 0.7);

      let rough = 0.84 - glassMask * 0.72 - wetGround * 0.34;
      rough = Math.max(0.09, Math.min(0.92, rough));
      const rv = Math.round(rough * 255);
      rd[p] = rd[p + 1] = rd[p + 2] = rv;
      rd[p + 3] = 255;

      // Rich warm interior window glow (shopfronts at ground floor + select upper rooms)
      const shopBoost = 0.65 + 0.85 * ss(0.62, 0.82, groundRow);
      const glow = Math.min(1.4, warmWindow * 1.35 * shopBoost);
      ed[p] = Math.min(255, Math.round(srcData[p] * glow * 1.1));
      ed[p + 1] = Math.min(255, Math.round(srcData[p + 1] * glow * 1.02));
      ed[p + 2] = Math.min(255, Math.round(srcData[p + 2] * glow * 0.88));
      ed[p + 3] = 255;
    }
  }

  norG.putImageData(norImg, 0, 0);
  roughG.putImageData(roughImg, 0, 0);
  emG.putImageData(emImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(norC);
  normalMap.anisotropy = maxAnisotropy;
  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.anisotropy = maxAnisotropy;
  const emissiveMap = new THREE.CanvasTexture(emC);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  return { normalMap, roughnessMap, emissiveMap };
}

// Inject rain-darkened wet plinth & subtle stone grain into 3D facade meshes
export function enhanceFacade3DModel(sceneRoot, pbrMaps, roadUniforms, maxAnisotropy = 8) {
  sceneRoot.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.castShadow = true;
    o.receiveShadow = true;

    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (m.map) m.map.anisotropy = maxAnisotropy;
      const isMainFacade = /FacMat/i.test(m.name || '') || /FacadePlane/i.test(o.name || '');

      if (isMainFacade && pbrMaps) {
        m.normalMap = pbrMaps.normalMap;
        m.normalScale = new THREE.Vector2(1.15, 1.15);
        m.roughnessMap = pbrMaps.roughnessMap;
        m.roughness = 0.92;
        m.metalness = 0.08;
        m.emissiveMap = pbrMaps.emissiveMap;
        m.emissive = new THREE.Color(0xffffff);
        m.emissiveIntensity = 1.05;
        m.envMapIntensity = 1.15;
      } else if (/CanopyGlass|Glass/i.test(m.name || '') || /CanopyGlass/i.test(o.name || '')) {
        m.roughness = 0.08;
        m.metalness = 0.45;
        m.envMapIntensity = 1.8;
      } else if (/Iron|Copper/i.test(m.name || '')) {
        m.roughness = Math.min(m.roughness ?? 0.32, 0.28);
        m.metalness = Math.max(m.metalness ?? 0.7, 0.78);
        m.envMapIntensity = 1.5;
      } else {
        m.envMapIntensity = 0.9;
        if (typeof m.roughness === 'number') m.roughness = Math.max(0.32, m.roughness * 0.92);
      }

      // World-height wet rain-splash darkening & subtle architectural patina on ground level
      if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
        m.onBeforeCompile = (shader) => {
          shader.uniforms.uWetness = roadUniforms.uWetness;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vArchWorld;')
            .replace('#include <project_vertex>', '#include <project_vertex>\nvArchWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float uWetness;\nvarying vec3 vArchWorld;')
            .replace(
              '#include <color_fragment>',
              /* glsl */ `
              #include <color_fragment>
              float wetBase = (1.0 - smoothstep(0.05, 1.85, vArchWorld.y)) * uWetness;
              float microGrime = fract(sin(dot(floor(vArchWorld.xz * 7.0), vec2(12.9898, 78.233))) * 43758.5453);
              diffuseColor.rgb *= mix(1.0, 0.58 + microGrime * 0.08, wetBase);
              `
            )
            .replace(
              '#include <roughnessmap_fragment>',
              /* glsl */ `
              #include <roughnessmap_fragment>
              float wetBaseR = (1.0 - smoothstep(0.05, 1.95, vArchWorld.y)) * uWetness;
              roughnessFactor = mix(roughnessFactor, 0.16, wetBaseR * 0.78);
              `
            );
        };
        m.customProgramCacheKey = () => `ultra_arch_wet_${isMainFacade ? 'fac' : 'trim'}`;
      }
      m.needsUpdate = true;
    });
  });
}

// ---------------------------------------------------------------------------
// 5. Volumetric Streetlamp Light Cones & Drifting Ground Mist
// ---------------------------------------------------------------------------
let sharedVolConeGeo = null;
export function createLampVolumetricCone(colorHex = 0xffb35c) {
  if (!sharedVolConeGeo) {
    sharedVolConeGeo = new THREE.CylinderGeometry(0.18, 2.25, 4.9, 20, 1, true);
    sharedVolConeGeo.translate(0, -2.45, 0);
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: 0.24 },
      uTime: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 N = normalize(vNormalV);
        vec3 V = normalize(vViewPos);
        // Soft edge fade (center brightest, grazing edge fades cleanly to 0!)
        float edge = pow(abs(dot(N, V)), 1.75);
        // Vertical attenuation from lamp globe (vUv.y = 1) down to wet street (vUv.y = 0)
        float vert = pow(vUv.y, 1.45) * smoothstep(0.0, 0.22, vUv.y);
        float mist = 0.85 + 0.15 * sin(vUv.y * 14.0 - uTime * 1.4 + vUv.x * 6.28);
        float alpha = edge * vert * mist * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });
  const cone = new THREE.Mesh(sharedVolConeGeo, mat);
  cone.frustumCulled = false;
  return cone;
}

export function createGroundMistField(scene, count = 16) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  grd.addColorStop(0, 'rgba(200,218,240,0.22)');
  grd.addColorStop(0.5, 'rgba(175,195,220,0.08)');
  grd.addColorStop(1, 'rgba(150,170,200,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);

  const items = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: 0xb8cbe0,
      transparent: true,
      opacity: 0.18,
      depthWrite: false
    });
    const sp = new THREE.Sprite(mat);
    const s = 5.5 + Math.random() * 5.5;
    sp.scale.set(s * 1.6, s * 0.55, 1);
    sp.position.set((Math.random() - 0.5) * 11, 0.55 + Math.random() * 0.7, -4 - Math.random() * 68);
    scene.add(sp);
    items.push({ sprite: sp, mat, drift: (Math.random() - 0.5) * 0.45, baseOpacity: 0.12 + Math.random() * 0.12 });
  }
  return items;
}

// ---------------------------------------------------------------------------
// 6. Sculpted High-Detail PBR Street Furniture (No Simple Shapes!)
// ---------------------------------------------------------------------------
let bollardGeo = null;
let bollardFinialGeo = null;
let bollardCollarGeo = null;
let binBodyGeo = null;
let binHoodGeo = null;

export function buildUltraBollard(castIronMat, brassMat) {
  if (!bollardGeo) {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.115, 0.09),
      new THREE.Vector2(0.092, 0.13),
      new THREE.Vector2(0.084, 0.22),
      new THREE.Vector2(0.072, 0.62),
      new THREE.Vector2(0.088, 0.67),
      new THREE.Vector2(0.068, 0.72),
      new THREE.Vector2(0.074, 0.84),
      new THREE.Vector2(0.052, 0.89),
      new THREE.Vector2(0.0, 0.89)
    ];
    bollardGeo = new THREE.LatheGeometry(pts, 16);
    bollardFinialGeo = new THREE.SphereGeometry(0.068, 14, 12);
    bollardCollarGeo = new THREE.TorusGeometry(0.078, 0.014, 8, 16);
    bollardCollarGeo.rotateX(Math.PI / 2);
  }
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(bollardGeo, castIronMat);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  const collar = new THREE.Mesh(bollardCollarGeo, brassMat);
  collar.position.y = 0.67;
  g.add(collar);

  const finial = new THREE.Mesh(bollardFinialGeo, brassMat);
  finial.position.y = 0.93;
  finial.scale.set(1, 1.15, 1);
  finial.castShadow = true;
  g.add(finial);
  return g;
}

export function buildUltraDublinBin() {
  if (!binBodyGeo) {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.24, 0.08),
      new THREE.Vector2(0.21, 0.12),
      new THREE.Vector2(0.225, 0.55),
      new THREE.Vector2(0.24, 0.82),
      new THREE.Vector2(0.22, 0.86),
      new THREE.Vector2(0.19, 0.86)
    ];
    binBodyGeo = new THREE.LatheGeometry(pts, 18);
    const hoodPts = [
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.25, 0.05),
      new THREE.Vector2(0.22, 0.16),
      new THREE.Vector2(0.12, 0.24),
      new THREE.Vector2(0.0, 0.26)
    ];
    binHoodGeo = new THREE.LatheGeometry(hoodPts, 18);
  }
  const g = new THREE.Group();
  const mEnamel = new THREE.MeshPhysicalMaterial({
    color: 0x0b3522,
    roughness: 0.34,
    metalness: 0.62,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.3
  });
  const mBrass = new THREE.MeshStandardMaterial({
    color: 0xd9ad3c,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.5
  });
  const mDark = new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.5, metalness: 0.5 });

  const body = new THREE.Mesh(binBodyGeo, mEnamel);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Hood supported by 3 slim cast-iron pillars around the recessed bin opening
  const hood = new THREE.Mesh(binHoodGeo, mEnamel);
  hood.position.y = 0.96;
  hood.castShadow = true;
  g.add(hood);

  const innerVoid = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.12, 14), mDark);
  innerVoid.position.y = 0.88;
  g.add(innerVoid);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6), mEnamel);
    post.position.set(Math.cos(a) * 0.21, 0.91, Math.sin(a) * 0.21);
    g.add(post);
  }

  for (const ry of [0.28, 0.72]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.014, 8, 20), mBrass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    g.add(ring);
  }
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.02, 12), mBrass);
  crest.rotation.x = Math.PI / 2;
  crest.position.set(0, 0.52, 0.225);
  g.add(crest);
  return g;
}

export function buildUltraFlowerBasket() {
  const g = new THREE.Group();
  const mIron = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.32, metalness: 0.88 });
  const mCoir = new THREE.MeshStandardMaterial({ color: 0x4b321e, roughness: 0.94 });
  const mLeaf = new THREE.MeshStandardMaterial({ color: 0x1c5c2b, roughness: 0.58 });

  // Wrought-iron hanging basket bowl + rim
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), mCoir);
  bowl.castShadow = true;
  g.add(bowl);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.014, 8, 18), mIron);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);

  // 3 suspension chains up to bracket hook
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const curve = new THREE.LineCurve3(
      new THREE.Vector3(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24),
      new THREE.Vector3(0, 0.42, 0)
    );
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 2, 0.008, 5, false), mIron));
  }

  // Lush foliage cushion + trailing ivy + multi-color Dublin geraniums/petunias
  const flowerCols = [0xe11d48, 0xf43f5e, 0xf59e0b, 0xa855f7, 0xfef08a, 0xec4899];
  const leafGeo = new THREE.DodecahedronGeometry(0.085, 0);
  const bloomGeo = new THREE.DodecahedronGeometry(0.052, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + (i % 2) * 0.25;
    const rad = 0.08 + (i % 3) * 0.085;
    const leaf = new THREE.Mesh(leafGeo, mLeaf);
    leaf.position.set(Math.cos(a) * rad, 0.05 + (1 - rad) * 0.14, Math.sin(a) * rad);
    leaf.scale.set(1.2, 0.65, 1.0);
    g.add(leaf);
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2.399;
    const rad = Math.sqrt(i / 14) * 0.23;
    const bloom = new THREE.Mesh(
      bloomGeo,
      new THREE.MeshStandardMaterial({ color: flowerCols[i % flowerCols.length], roughness: 0.55 })
    );
    bloom.position.set(Math.cos(a) * rad, 0.09 + (0.24 - rad) * 0.48, Math.sin(a) * rad);
    g.add(bloom);
  }
  return g;
}

export function buildUltraXmasTree() {
  const g = new THREE.Group();
  const mPlanter = new THREE.MeshStandardMaterial({ color: 0x3b1f12, roughness: 0.78, metalness: 0.12 });
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x3b2312, roughness: 0.9 });
  const mPine = new THREE.MeshStandardMaterial({ color: 0x103d22, roughness: 0.72, metalness: 0.04 });
  const mSnow = new THREE.MeshStandardMaterial({ color: 0xeaf3ff, roughness: 0.48, metalness: 0.05 });
  const mGoldBauble = new THREE.MeshStandardMaterial({ color: 0xf5c438, roughness: 0.14, metalness: 0.94, envMapIntensity: 1.7 });
  const mRedBauble = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.16, metalness: 0.86, envMapIntensity: 1.6 });
  const mFairyWarm = new THREE.MeshStandardMaterial({ color: 0xfff5d6, emissive: 0xffc857, emissiveIntensity: 3.4, roughness: 0.1 });
  const mStar = new THREE.MeshStandardMaterial({ color: 0xfff7b8, emissive: 0xffd24c, emissiveIntensity: 4.0, roughness: 0.15, metalness: 0.7 });

  // Octagonal timber planter box
  const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.46, 8), mPlanter);
  planter.position.y = 0.23;
  planter.castShadow = true;
  planter.receiveShadow = true;
  g.add(planter);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.65, 8), mTrunk);
  trunk.position.y = 0.65;
  g.add(trunk);

  // 7 organic sculpted pine tiers with irregular branch notches + snow frosting
  const tierCount = 7;
  for (let i = 0; i < tierCount; i++) {
    const t = i / (tierCount - 1);
    const radius = 0.95 * (1 - t * 0.74);
    const height = 0.74 * (1 - t * 0.32);
    const y = 0.92 + i * 0.36;
    const segs = 12;
    const coneGeo = new THREE.ConeGeometry(radius, height, segs, 2);
    const pos = coneGeo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const vy = pos.getY(v);
      if (vy < 0) {
        const ang = Math.atan2(pos.getZ(v), pos.getX(v));
        const boughWave = 0.86 + 0.22 * Math.sin(ang * 6.0 + i * 1.7);
        pos.setX(v, pos.getX(v) * boughWave);
        pos.setZ(v, pos.getZ(v) * boughWave);
        pos.setY(v, vy - 0.04 * Math.cos(ang * 6.0 + i));
      }
    }
    coneGeo.computeVertexNormals();
    const tier = new THREE.Mesh(coneGeo, mPine);
    tier.position.y = y;
    tier.rotation.y = i * 0.47;
    tier.castShadow = true;
    tier.receiveShadow = true;
    g.add(tier);

    // Subtle snow dusting cap
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.76, height * 0.35, 10), mSnow);
    snowCap.position.y = y + height * 0.24;
    g.add(snowCap);
  }

  // Spiral warm fairy light micro-bulbs & metallic baubles
  const bulbGeo = new THREE.SphereGeometry(0.036, 6, 5);
  const baubleGeo = new THREE.SphereGeometry(0.062, 10, 8);
  for (let k = 0; k < 28; k++) {
    const t = k / 27;
    const ang = t * Math.PI * 10.5;
    const rad = (0.90 * (1 - t * 0.78)) + 0.02;
    const y = 0.85 + t * 2.38;
    const bulb = new THREE.Mesh(bulbGeo, mFairyWarm);
    bulb.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    g.add(bulb);
    if (k % 3 === 0) {
      const bauble = new THREE.Mesh(baubleGeo, k % 6 === 0 ? mGoldBauble : mRedBauble);
      bauble.position.set(Math.cos(ang + 0.5) * (rad + 0.02), y - 0.04, Math.sin(ang + 0.5) * (rad + 0.02));
      g.add(bauble);
    }
  }

  // Multi-point glowing star topper
  const star1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mStar);
  const star2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mStar);
  star2.rotation.set(Math.PI / 4, Math.PI / 4, 0);
  const starGroup = new THREE.Group();
  starGroup.add(star1, star2);
  starGroup.position.y = 3.55;
  g.add(starGroup);

  return g;
}

export function buildUltraSign(text, bg, fg, w, h) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.max(64, Math.round((1024 * h) / w));
  const g = c.getContext('2d');

  // Subtle brushed metal / painted timber fascia gradient
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, bg);
  grad.addColorStop(0.55, bg);
  grad.addColorStop(1, '#090b0f');
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);

  // Subtle gold inner border molding
  g.strokeStyle = fg;
  g.globalAlpha = 0.45;
  g.lineWidth = 4;
  g.strokeRect(10, 10, c.width - 20, c.height - 20);
  g.globalAlpha = 1;

  g.fillStyle = fg;
  g.font = `700 ${Math.round(c.height * 0.58)}px "Uncial Antiqua", "Georgia", serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,0.65)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 3;
  g.fillText(text, c.width / 2, c.height / 2 + 3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const ce = document.createElement('canvas');
  ce.width = c.width; ce.height = c.height;
  const ge = ce.getContext('2d');
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, ce.width, ce.height);
  ge.fillStyle = fg;
  ge.font = g.font;
  ge.textAlign = 'center';
  ge.textBaseline = 'middle';
  ge.shadowColor = fg;
  ge.shadowBlur = 18;
  ge.fillText(text, ce.width / 2, ce.height / 2 + 3);
  const etex = new THREE.CanvasTexture(ce);
  etex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    emissiveMap: etex,
    emissive: 0xffffff,
    emissiveIntensity: 1.05,
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.65,
    clearcoatRoughness: 0.15,
    envMapIntensity: 1.25
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.34,
    metalness: 0.78,
    envMapIntensity: 1.2
  });
  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: 0xffebc2,
    emissive: 0xffb85c,
    emissiveIntensity: 2.6,
    roughness: 0.1
  });

  const signGrp = new THREE.Group();
  const face = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.10), mat);
  face.castShadow = true;
  signGrp.add(face);

  // Recessed 3D bronze/iron molding frame around the lightbox
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.08), frameMat);
  frame.position.z = -0.03;
  signGrp.add(frame);

  // Classic Dublin gooseneck downlight brackets mounted along the top edge of the shopfront sign
  const lampCount = w > 9 ? 3 : 2;
  for (let i = 0; i < lampCount; i++) {
    const lx = ((i + 0.5) / lampCount - 0.5) * (w * 0.76);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 6), frameMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(lx, h * 0.5 + 0.12, 0.20);
    signGrp.add(arm);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.12, 10), frameMat);
    shade.position.set(lx, h * 0.5 + 0.08, 0.40);
    signGrp.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), lampHeadMat);
    bulb.position.set(lx, h * 0.5 + 0.02, 0.40);
    signGrp.add(bulb);
  }
  return signGrp;
}

// ---------------------------------------------------------------------------
// 7. Character & Vehicle Photoreal PBR Tuning
// ---------------------------------------------------------------------------
export function enhanceUltraHumanMaterial(m, key) {
  if (!m) return;
  const name = (m.name || '').toLowerCase();
  const isSkin = /skin|body|face|head/i.test(name);
  const isEye = /eye/i.test(name);
  const isHair = /hair|brow|lash/i.test(name);
  const isShoe = /shoe|boot|leather/i.test(name);

  if (key === 'nightout_crew') {
    if (m.envMapIntensity !== undefined) m.envMapIntensity = 0.65;
    if (typeof m.roughness === 'number') m.roughness = isShoe ? 0.28 : 0.68;
    if (typeof m.metalness === 'number') m.metalness = 0.02;
    if (typeof m.emissiveIntensity === 'number') m.emissiveIntensity = 0;
  } else if (isEye) {
    if (typeof m.roughness === 'number') m.roughness = 0.08;
    if (m.envMapIntensity !== undefined) m.envMapIntensity = 1.6;
  } else if (isSkin) {
    if (typeof m.roughness === 'number') m.roughness = 0.52;
    if (typeof m.metalness === 'number') m.metalness = 0.0;
    if (m.envMapIntensity !== undefined) m.envMapIntensity = 0.72;
  } else if (isShoe) {
    if (typeof m.roughness === 'number') m.roughness = 0.26;
    if (m.envMapIntensity !== undefined) m.envMapIntensity = 1.35;
  } else if (isHair) {
    if (typeof m.roughness === 'number') m.roughness = 0.58;
    if (m.envMapIntensity !== undefined) m.envMapIntensity = 0.85;
  } else {
    // Fabric / jackets / coats: crisp micro-sheen under wet Dublin lights
    if (typeof m.roughness === 'number') m.roughness = Math.max(0.38, Math.min(0.76, m.roughness));
    if (m.envMapIntensity !== undefined) m.envMapIntensity = 0.95;
  }
}

// ---------------------------------------------------------------------------
// 8. AAA Cinema Post-Processing Composer (MSAA + Bloom + Anamorphic + Rain Lens)
// ---------------------------------------------------------------------------
const UltraCinemaShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0 },
    uRush: { value: 0 },
    uDamage: { value: 0 },
    uAnamorphic: { value: 1.0 },
    uLensRain: { value: 0.85 },
    uWarmth: { value: 0.0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uRush;
    uniform float uDamage;
    uniform float uAnamorphic;
    uniform float uLensRain;
    uniform float uWarmth;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    // Subtle raindrop refraction droplets beading near the edges of the camera lens
    vec2 lensDropletOffset(vec2 uv, float t) {
      vec2 grid = vec2(12.0, 7.0);
      vec2 aspectUv = uv * grid;
      float colRnd = rand(vec2(floor(aspectUv.x), 3.1));
      aspectUv.y += t * (0.28 + colRnd * 0.22) + colRnd * 10.0;
      vec2 cell = floor(aspectUv);
      vec2 f = fract(aspectUv) - 0.5;
      float dropRnd = rand(cell + 7.13);
      if (dropRnd < 0.74) return vec2(0.0);
      float r = length(f * vec2(1.0, 1.45));
      float mask = smoothstep(0.24, 0.06, r);
      return f * mask * 0.014;
    }

    void main() {
      vec2 uv = vUv;
      vec2 centered = uv - 0.5;
      float edgeMask = smoothstep(0.24, 0.72, length(centered));

      // Raindrop beads on outer lens during rainy themes
      if (uLensRain > 0.05) {
        vec2 dropOff = lensDropletOffset(uv, uTime) * uLensRain * edgeMask;
        uv = clamp(uv + dropOff, 0.001, 0.999);
      }

      // Subtle optical chromatic aberration (amplified during Spice Bag Rush or impact)
      float ca = 0.0009 + uRush * 0.0045 + uDamage * 0.0085;
      vec3 col;
      col.r = texture2D(tDiffuse, uv + centered * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - centered * ca).b;

      // Local micro-contrast clarity (crisp brick/cobblestone/fabric detail)
      vec2 px = 1.0 / max(uResolution, vec2(1.0));
      vec3 blur = (
        texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb +
        texture2D(tDiffuse, uv - vec2(px.x, 0.0)).rgb +
        texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb +
        texture2D(tDiffuse, uv - vec2(0.0, px.y)).rgb
      ) * 0.25;
      col += (col - blur) * 0.20;

      // Subtle cinema anamorphic horizontal streak flare off bright lamps & headlights
      if (uAnamorphic > 0.05) {
        vec3 streak = vec3(0.0);
        for (int i = -4; i <= 4; i++) {
          float fi = float(i);
          float w = 1.0 - abs(fi) / 5.0;
          vec3 s = texture2D(tDiffuse, clamp(uv + vec2(fi * px.x * 9.0, 0.0), 0.001, 0.999)).rgb;
          float lumS = dot(s, vec3(0.2126, 0.7152, 0.0722));
          streak += s * smoothstep(0.84, 1.0, lumS) * w;
        }
        streak *= 0.042 * uAnamorphic;
        // Cool cinema cyan-gold tint on horizontal streak
        col += streak * vec3(0.92, 0.96, 1.12);
      }

      // Balanced Hollywood split-tone color grade (cool shadows, warm golden highlights)
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = mix(vec3(0.92, 0.97, 1.07), vec3(1.04, 0.97, 0.90), clamp(uWarmth, 0.0, 1.0));
      vec3 hiTint = vec3(1.06, 1.01, 0.93);
      col *= mix(shadowTint, hiTint, smoothstep(0.14, 0.80, l));

      // Gentle S-curve contrast & saturation lift
      col = (col - 0.5) * 1.07 + 0.5;
      float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l2), col, 1.10);

      // Soft cinema vignette
      float vig = smoothstep(1.02, 0.30, length(centered * vec2(1.0, 0.86)));
      col *= mix(0.68, 1.0, vig);

      // Damage crimson edge flash
      col = mix(col, vec3(0.95, 0.12, 0.10), uDamage * 0.38 * (1.0 - vig));

      // Fine organic 35mm film grain
      col += (rand(uv * uResolution + fract(uTime * 13.7)) - 0.5) * 0.013;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};

export function createUltraComposer(renderer, scene, camera, preset) {
  const size = new THREE.Vector2();
  renderer.getSize(size);
  const w = Math.max(300, Math.floor(size.x));
  const h = Math.max(180, Math.floor(size.y));

  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    samples: preset.msaaSamples || 0
  });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.maxDpr));
  composer.setSize(w, h);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(w, h),
    preset.bloom ? preset.bloomStrength : 0,
    preset.bloomRadius,
    preset.bloomThreshold
  );
  bloomPass.enabled = !!preset.bloom;
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const cinemaPass = new ShaderPass(UltraCinemaShader);
  cinemaPass.uniforms.uResolution.value.set(w, h);
  cinemaPass.uniforms.uAnamorphic.value = preset.anamorphic;
  cinemaPass.uniforms.uLensRain.value = preset.lensRain;
  composer.addPass(cinemaPass);

  return {
    composer,
    bloomPass,
    cinemaPass,
    resize(newW, newH, dpr) {
      composer.setPixelRatio(dpr);
      composer.setSize(newW, newH);
      bloomPass.resolution.set(newW, newH);
      cinemaPass.uniforms.uResolution.value.set(newW * dpr, newH * dpr);
    }
  };
}
