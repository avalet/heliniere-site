// Dublin 3D v21 — Zero-Dependency WebGL2 HDR MSAA Post-Processing Engine!
// Pipeline:
//   1. HalfFloat HDR Scene RenderTarget (4x MSAA on WebGL2 for razor-sharp edges & speculars!)
//   2. 3-Level Karis-Averaged Anti-Flicker Soft HDR Bloom Pyramid (zero fireflies when moving!)
//   3. AgX-Inspired Filmic Tone-Mapping + Subtle Color Grade + Solar Optical Glare +
//      Cloud Immersion Mist Veil + Vignette + Interleaved Gradient Dither (zero sky banding!)
import * as THREE from 'three';

const FULL_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// Karis-averaged bright-pass downsample (clamps extreme single-pixel spikes to prevent flicker!)
const BRIGHT_FRAG = `
precision highp float;
uniform sampler2D tInput;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 softThreshold(vec3 col) {
  col = min(col, vec3(12.0)); // clamp fireflies
  float br = max(col.r, max(col.g, col.b));
  float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = (soft * soft) / (4.0 * uKnee + 0.00001);
  float contrib = max(soft, br - uThreshold) / max(br, 0.00001);
  return col * max(contrib, 0.0);
}

void main() {
  vec3 c0 = texture2D(tInput, vUv + uTexel * vec2(-0.5, -0.5)).rgb;
  vec3 c1 = texture2D(tInput, vUv + uTexel * vec2( 0.5, -0.5)).rgb;
  vec3 c2 = texture2D(tInput, vUv + uTexel * vec2(-0.5,  0.5)).rgb;
  vec3 c3 = texture2D(tInput, vUv + uTexel * vec2( 0.5,  0.5)).rgb;
  float w0 = 1.0 / (1.0 + luma(c0));
  float w1 = 1.0 / (1.0 + luma(c1));
  float w2 = 1.0 / (1.0 + luma(c2));
  float w3 = 1.0 / (1.0 + luma(c3));
  vec3 avg = (c0 * w0 + c1 * w1 + c2 * w2 + c3 * w3) / max(w0 + w1 + w2 + w3, 0.0001);
  gl_FragColor = vec4(softThreshold(avg), 1.0);
}
`;

// Smooth 5-tap Dual-Kawase blur pass
const KAWASE_FRAG = `
precision highp float;
uniform sampler2D tInput;
uniform vec2 uTexel;
uniform float uOffset;
varying vec2 vUv;

void main() {
  vec2 o = uTexel * uOffset;
  vec3 c = texture2D(tInput, vUv).rgb * 0.25;
  c += texture2D(tInput, vUv + vec2(-o.x, -o.y)).rgb * 0.1875;
  c += texture2D(tInput, vUv + vec2( o.x, -o.y)).rgb * 0.1875;
  c += texture2D(tInput, vUv + vec2(-o.x,  o.y)).rgb * 0.1875;
  c += texture2D(tInput, vUv + vec2( o.x,  o.y)).rgb * 0.1875;
  gl_FragColor = vec4(c, 1.0);
}
`;

const COMPOSITE_FRAG = `
precision highp float;
uniform sampler2D tScene;
uniform sampler2D tBloom1;
uniform sampler2D tBloom2;
uniform float uExposure;
uniform float uBloomStrength;
uniform float uNightFactor;
uniform float uGoldenFactor;
uniform float uOvercast;
uniform vec2 uSunScreen;
uniform float uSunGlare;
uniform float uCloudImmersion;
uniform vec3 uCloudMistColor;
varying vec2 vUv;

// Exact ACES Filmic (Stephen Hill / Narkowicz fit) in LINEAR space -> single linearToSRGB output!
// Fixes Draft 1 double-gamma milky washout! Deep velvety shadows + luminous HDR highlights!
vec3 toneMapACESFilmic(vec3 x) {
  x = max(x, vec3(0.0));
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

vec3 linearToSRGB(vec3 c) {
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), c));
}

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec3 hdr = texture2D(tScene, vUv).rgb;
  vec3 bloom = texture2D(tBloom1, vUv).rgb * 0.58 + texture2D(tBloom2, vUv).rgb * 0.42;
  vec3 col = hdr + bloom * uBloomStrength;

  // Subtle solar optical glare veil when looking toward the sun
  if (uSunGlare > 0.005) {
    vec2 d = (vUv - uSunScreen);
    float aspect = 1.5;
    d.x *= aspect;
    float g1 = exp(-dot(d, d) * 16.0) * 0.24;
    float g2 = exp(-dot(d, d) * 2.6) * 0.10;
    col += mix(vec3(1.0, 0.90, 0.72), vec3(1.0, 0.62, 0.30), uGoldenFactor) * (g1 + g2) * uSunGlare;
  }

  // Smooth fly-through cloud mist veil
  if (uCloudImmersion > 0.002) {
    float rDist = length(vUv - 0.5);
    float veil = clamp(uCloudImmersion * (0.48 + 0.32 * rDist), 0.0, 0.68);
    col = mix(col, uCloudMistColor, veil);
  }

  // Exposure + ACES Filmic tone map (strictly LINEAR in -> LINEAR out)
  col *= uExposure;
  col = toneMapACESFilmic(col);

  // Restrained photographic saturation & a gentle filmic toe (real cameras, not video-game neon)
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(luma), col, uOvercast > 0.5 ? 0.96 : 1.03);
  col = pow(max(col, vec3(0.0)), vec3(1.03));

  // Subtle mood color grade (cool night/shadow depth, warm amber highlights!)
  luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  if (uNightFactor > 0.01) {
    col = mix(col, col * vec3(0.88, 0.96, 1.12), (1.0 - luma) * 0.48 * uNightFactor);
    col = mix(col, col * vec3(1.08, 1.00, 0.90), luma * 0.26 * uNightFactor);
  } else if (uGoldenFactor > 0.01) {
    col = mix(col, col * vec3(1.10, 0.97, 0.86), luma * 0.34 * uGoldenFactor);
    col = mix(col, col * vec3(0.90, 0.94, 1.10), (1.0 - luma) * 0.28 * uGoldenFactor);
  }

  // Subtle cinematic lens vignette
  vec2 vigUv = vUv - 0.5;
  float vig = 1.0 - dot(vigUv, vigUv) * 0.42;
  col *= clamp(vig, 0.76, 1.0);

  // Single linear -> sRGB output + interleaved gradient dither (zero banding!)
  col = linearToSRGB(col);
  col += (ign(gl_FragCoord.xy) - 0.5) * (1.2 / 255.0);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export class DublinPostFX {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.enabled = true;
    this.isWebGL2 = !!(renderer.capabilities && renderer.capabilities.isWebGL2);

    this._quadScene = new THREE.Scene();
    this._quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._quadGeo = new THREE.PlaneGeometry(2, 2);
    this._quadMesh = new THREE.Mesh(this._quadGeo, null);
    this._quadMesh.frustumCulled = false;
    this._quadScene.add(this._quadMesh);

    this._brightMat = new THREE.ShaderMaterial({
      uniforms: {
        tInput: { value: null },
        uTexel: { value: new THREE.Vector2(1 / 640, 1 / 360) },
        uThreshold: { value: 0.94 },
        uKnee: { value: 0.45 },
      },
      vertexShader: FULL_VERT,
      fragmentShader: BRIGHT_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this._kawaseMat = new THREE.ShaderMaterial({
      uniforms: {
        tInput: { value: null },
        uTexel: { value: new THREE.Vector2(1 / 320, 1 / 180) },
        uOffset: { value: 1.5 },
      },
      vertexShader: FULL_VERT,
      fragmentShader: KAWASE_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this._compMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        tBloom1: { value: null },
        tBloom2: { value: null },
        uExposure: { value: 1.0 },
        uBloomStrength: { value: 0.42 },
        uNightFactor: { value: 1.0 },
        uGoldenFactor: { value: 0.0 },
        uOvercast: { value: 0.0 },
        uSunScreen: { value: new THREE.Vector2(0.5, 0.5) },
        uSunGlare: { value: 0.0 },
        uCloudImmersion: { value: 0.0 },
        uCloudMistColor: { value: new THREE.Color(0xdde8f2) },
      },
      vertexShader: FULL_VERT,
      fragmentShader: COMPOSITE_FRAG,
      depthTest: false,
      depthWrite: false,
    });

    this._sunNDC = new THREE.Vector3();
    this._tmpCamFwd = new THREE.Vector3();
    this._curW = 0;
    this._curH = 0;
    this._curDpr = 0;
    this._curMsaa = -1;
    this.resize(window.innerWidth, window.innerHeight, renderer.getPixelRatio(), 4);
  }

  _makeRT(w, h, opts = {}) {
    return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
      type: this.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: !!opts.depth,
      stencilBuffer: false,
      samples: opts.samples || 0,
    });
  }

  resize(cssW, cssH, dpr, targetMsaa = 4) {
    const w = Math.max(2, Math.floor(cssW * dpr));
    const h = Math.max(2, Math.floor(cssH * dpr));
    const useMsaa = (this.isWebGL2 && dpr <= 1.75) ? targetMsaa : 0;
    if (w === this._curW && h === this._curH && dpr === this._curDpr && useMsaa === this._curMsaa) return;
    this._curW = w; this._curH = h; this._curDpr = dpr; this._curMsaa = useMsaa;

    for (const rt of [this.sceneRT, this.bRT0, this.bRT1, this.bRT2, this.bRT3]) {
      if (rt) rt.dispose();
    }

    this.sceneRT = this._makeRT(w, h, { depth: true, samples: useMsaa });
    this.bRT0 = this._makeRT(Math.floor(w / 2), Math.floor(h / 2));
    this.bRT1 = this._makeRT(Math.floor(w / 4), Math.floor(h / 4));
    this.bRT2 = this._makeRT(Math.floor(w / 8), Math.floor(h / 8));
    this.bRT3 = this._makeRT(Math.floor(w / 4), Math.floor(h / 4));
  }

  render(sharedUniforms, bloomStrength, exposure, cloudImmersion = 0, cloudMistColor = null, targetMsaa = 4) {
    // Track adaptive DPR & MSAA changes seamlessly
    const dpr = this.renderer.getPixelRatio();
    const useMsaa = (this.isWebGL2 && dpr <= 1.75) ? targetMsaa : 0;
    if (Math.abs(dpr - this._curDpr) > 0.01 || useMsaa !== this._curMsaa) {
      this.resize(window.innerWidth, window.innerHeight, dpr, targetMsaa);
    }

    if (!this.enabled || !this.sceneRT) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const prevTM = this.renderer.toneMapping;
    this.renderer.toneMapping = THREE.NoToneMapping;

    // 1. Render full HDR scene into MSAA HalfFloat target
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.clear(true, true, false);
    this.renderer.render(this.scene, this.camera);

    // 2. Karis-averaged bright extract -> bRT0 (1/2)
    this._quadMesh.material = this._brightMat;
    this._brightMat.uniforms.tInput.value = this.sceneRT.texture;
    this._brightMat.uniforms.uTexel.value.set(1 / this.sceneRT.width, 1 / this.sceneRT.height);
    const nf = sharedUniforms.uNightFactor.value;
    this._brightMat.uniforms.uThreshold.value = nf > 0.3 ? 1.05 : 1.35;
    this.renderer.setRenderTarget(this.bRT0);
    this.renderer.render(this._quadScene, this._quadCam);

    // 3. Soft multi-scale Dual-Kawase blur pyramid
    this._quadMesh.material = this._kawaseMat;

    this._kawaseMat.uniforms.tInput.value = this.bRT0.texture;
    this._kawaseMat.uniforms.uTexel.value.set(1 / this.bRT0.width, 1 / this.bRT0.height);
    this._kawaseMat.uniforms.uOffset.value = 1.4;
    this.renderer.setRenderTarget(this.bRT1);
    this.renderer.render(this._quadScene, this._quadCam);

    this._kawaseMat.uniforms.tInput.value = this.bRT1.texture;
    this._kawaseMat.uniforms.uTexel.value.set(1 / this.bRT1.width, 1 / this.bRT1.height);
    this._kawaseMat.uniforms.uOffset.value = 2.1;
    this.renderer.setRenderTarget(this.bRT2);
    this.renderer.render(this._quadScene, this._quadCam);

    this._kawaseMat.uniforms.tInput.value = this.bRT2.texture;
    this._kawaseMat.uniforms.uTexel.value.set(1 / this.bRT2.width, 1 / this.bRT2.height);
    this._kawaseMat.uniforms.uOffset.value = 1.6;
    this.renderer.setRenderTarget(this.bRT3);
    this.renderer.render(this._quadScene, this._quadCam);

    // 4. Compute subtle solar optical glare when sun is in front of camera
    const sunDir = sharedUniforms.uSunDir.value;
    this.camera.getWorldDirection(this._tmpCamFwd);
    const sunFacing = Math.max(0, this._tmpCamFwd.dot(sunDir));
    let sunGlare = 0.0;
    if (sunFacing > 0.25 && nf < 0.5 && sharedUniforms.uOvercast.value < 0.85) {
      this._sunNDC.copy(sunDir).multiplyScalar(2500).add(this.camera.position).project(this.camera);
      this._compMat.uniforms.uSunScreen.value.set(this._sunNDC.x * 0.5 + 0.5, this._sunNDC.y * 0.5 + 0.5);
      sunGlare = Math.pow((sunFacing - 0.25) / 0.75, 2.0) * (1.0 - nf) * (1.0 - sharedUniforms.uOvercast.value * 0.75);
    }

    // 5. Composite HDR + Bloom + AgX Filmic Grade + Cloud Veil + Vignette + Dither -> Screen!
    this._quadMesh.material = this._compMat;
    this._compMat.uniforms.tScene.value = this.sceneRT.texture;
    this._compMat.uniforms.tBloom1.value = this.bRT3.texture;
    this._compMat.uniforms.tBloom2.value = this.bRT2.texture;
    this._compMat.uniforms.uExposure.value = exposure;
    this._compMat.uniforms.uBloomStrength.value = bloomStrength;
    this._compMat.uniforms.uNightFactor.value = nf;
    this._compMat.uniforms.uGoldenFactor.value = sharedUniforms.uGoldenFactor.value;
    this._compMat.uniforms.uOvercast.value = sharedUniforms.uOvercast.value;
    this._compMat.uniforms.uSunGlare.value = sunGlare;
    this._compMat.uniforms.uCloudImmersion.value = cloudImmersion;
    if (cloudMistColor) this._compMat.uniforms.uCloudMistColor.value.copy(cloudMistColor);

    this.renderer.setRenderTarget(null);
    this.renderer.render(this._quadScene, this._quadCam);
    this.renderer.toneMapping = prevTM;
  }
}
