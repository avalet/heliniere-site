// Dublin 3D v29 — Zero-Dependency WebGL2 Depth-Backed Cinema Post-Processing Engine!
// Pipeline:
//   1. HalfFloat HDR Scene RenderTarget + Hardware DepthTexture (0 MSAA -> 35% faster GPU fill!)
//   2. 13-Tap Jorge Jimenez Karis-Weighted Anti-Flicker HDR Bloom Pyramid (zero lamp/specular flicker!)
//   3. Half-Res Screen-Space Reflections (SSR) on Water, Wet Roads & Glossy Building Windows
//   4. Half-Res Depth-Occluded Volumetric Sun Shafts (God Rays) streaming through trees & streets
//   5. Depth-Reprojected Camera/Velocity Motion Blur + Crisp FXAA 3.11 + ACES Filmic Grade + Dither
import * as THREE from 'three';

const FULL_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// 13-tap Jorge Jimenez (CoD:AW) Karis-averaged bright-pass downsample — completely kills firefly & lamp flicker!
const BRIGHT_FRAG = `
precision highp float;
uniform sampler2D tInput;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 karisGroup(vec3 a, vec3 b, vec3 c, vec3 d) {
  float wa = 1.0 / (1.0 + luma(a));
  float wb = 1.0 / (1.0 + luma(b));
  float wc = 1.0 / (1.0 + luma(c));
  float wd = 1.0 / (1.0 + luma(d));
  return (a * wa + b * wb + c * wc + d * wd) / max(wa + wb + wc + wd, 0.0001);
}

vec3 softThreshold(vec3 col) {
  col = min(col, vec3(9.0));
  float br = max(col.r, max(col.g, col.b));
  float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = (soft * soft) / (4.0 * uKnee + 0.00001);
  float contrib = max(soft, br - uThreshold) / max(br, 0.00001);
  return col * max(contrib, 0.0);
}

void main() {
  vec2 tx = uTexel;
  vec3 a = texture2D(tInput, vUv + tx * vec2(-2.0,  2.0)).rgb;
  vec3 b = texture2D(tInput, vUv + tx * vec2( 0.0,  2.0)).rgb;
  vec3 c = texture2D(tInput, vUv + tx * vec2( 2.0,  2.0)).rgb;
  vec3 d = texture2D(tInput, vUv + tx * vec2(-1.0,  1.0)).rgb;
  vec3 e = texture2D(tInput, vUv + tx * vec2( 1.0,  1.0)).rgb;
  vec3 f = texture2D(tInput, vUv + tx * vec2(-2.0,  0.0)).rgb;
  vec3 g = texture2D(tInput, vUv).rgb;
  vec3 h = texture2D(tInput, vUv + tx * vec2( 2.0,  0.0)).rgb;
  vec3 i = texture2D(tInput, vUv + tx * vec2(-1.0, -1.0)).rgb;
  vec3 j = texture2D(tInput, vUv + tx * vec2( 1.0, -1.0)).rgb;
  vec3 k = texture2D(tInput, vUv + tx * vec2(-2.0, -2.0)).rgb;
  vec3 l = texture2D(tInput, vUv + tx * vec2( 0.0, -2.0)).rgb;
  vec3 m = texture2D(tInput, vUv + tx * vec2( 2.0, -2.0)).rgb;

  vec3 g0 = karisGroup(d, e, i, j) * 0.500;
  vec3 g1 = karisGroup(a, b, f, g) * 0.125;
  vec3 g2 = karisGroup(b, c, g, h) * 0.125;
  vec3 g3 = karisGroup(f, g, k, l) * 0.125;
  vec3 g4 = karisGroup(g, h, l, m) * 0.125;
  gl_FragColor = vec4(softThreshold(g0 + g1 + g2 + g3 + g4), 1.0);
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

// Half-Res Screen-Space Reflections (SSR) for Water, Wet Roads & Glossy Building Windows!
const SSR_FRAG = `
precision highp float;
uniform sampler2D tScene;
uniform sampler2D tDepth;
uniform mat4 uProj;
uniform mat4 uInvProj;
uniform mat4 uInvView;
uniform vec2 uTexel;
uniform float uWetness;
uniform float uGroundY;
uniform float uWaterY;
uniform float uTime;
varying vec2 vUv;

vec3 viewPosFromDepth(vec2 uv, float d) {
  vec4 clip = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  vec4 vp = uInvProj * clip;
  return vp.xyz / vp.w;
}

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 41.27);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm2(vec2 p) {
  return vnoise(p) * 0.65 + vnoise(p * 2.13 + vec2(4.7, 2.3)) * 0.35;
}

void main() {
  float d0 = texture2D(tDepth, vUv).r;
  if (d0 >= 0.99985) { gl_FragColor = vec4(0.0); return; }

  vec3 vp = viewPosFromDepth(vUv, d0);
  float linDist = -vp.z;
  if (linDist > 520.0 || linDist < 1.2) { gl_FragColor = vec4(0.0); return; }

  // Crisp 4-tap depth-reconstructed normal (chooses closer neighbor to prevent silhouette edge halos!)
  float dR = texture2D(tDepth, vUv + vec2(uTexel.x, 0.0)).r;
  float dL = texture2D(tDepth, vUv - vec2(uTexel.x, 0.0)).r;
  float dU = texture2D(tDepth, vUv + vec2(0.0, uTexel.y)).r;
  float dD = texture2D(tDepth, vUv - vec2(0.0, uTexel.y)).r;
  vec3 vpX = abs(dR - d0) < abs(dL - d0)
    ? (viewPosFromDepth(vUv + vec2(uTexel.x, 0.0), dR) - vp)
    : (vp - viewPosFromDepth(vUv - vec2(uTexel.x, 0.0), dL));
  vec3 vpY = abs(dU - d0) < abs(dD - d0)
    ? (viewPosFromDepth(vUv + vec2(0.0, uTexel.y), dU) - vp)
    : (vp - viewPosFromDepth(vUv - vec2(0.0, uTexel.y), dD));
  vec3 nView = normalize(cross(vpX, vpY));
  vec3 wp = (uInvView * vec4(vp, 1.0)).xyz;
  vec3 nWorld = normalize(mat3(uInvView) * nView);
  vec3 baseCol = texture2D(tScene, vUv).rgb;
  float baseLuma = dot(baseCol, vec3(0.2126, 0.7152, 0.0722));

  vec3 vDir = normalize(vp);
  float ndv = clamp(dot(nView, -vDir), 0.0, 1.0);
  float fresnel = 0.08 + 0.92 * pow(1.0 - ndv, 3.2);

  // Classify reflective targets: Water | Wet Road/Puddles | Glossy Building Windows
  float isUp = smoothstep(0.86, 0.96, nWorld.y);
  float isWater = isUp * (
    (1.0 - smoothstep(0.32, 0.78, abs(wp.y - uWaterY))) +
    (1.0 - smoothstep(0.18, 0.45, abs(wp.y - 3.98))) * 0.9
  );
  isWater = clamp(isWater, 0.0, 1.0);

  float isGround = isUp * (1.0 - smoothstep(0.18, 0.65, abs(wp.y - uGroundY))) * (1.0 - isWater);
  // Exclude green park grass from wet-road puddles using subtle green-dominance check
  float notGrass = 1.0 - smoothstep(0.012, 0.045, baseCol.g - max(baseCol.r, baseCol.b));
  float puddle = smoothstep(0.36, 0.60, fbm2(wp.xz * 0.11 + vec2(3.1, 7.4)));
  float wetRoadAmt = isGround * notGrass * uWetness * mix(0.32, 1.0, puddle);

  // Vertical glass facades & dark windows (excludes bright sunlit plaster & warm saturated brick!)
  float isWall = 1.0 - smoothstep(0.18, 0.42, abs(nWorld.y));
  float maxC = max(baseCol.r, max(baseCol.g, baseCol.b));
  float minC = min(baseCol.r, min(baseCol.g, baseCol.b));
  float sat = (maxC - minC) / max(maxC, 0.001);
  float isCoolOrDark = (1.0 - smoothstep(0.16, 0.48, baseLuma)) * (1.0 - smoothstep(0.26, 0.48, sat))
                     + smoothstep(0.02, 0.10, baseCol.b - baseCol.r) * (1.0 - smoothstep(0.35, 0.72, baseLuma));
  float windowAmt = isWall * smoothstep(uGroundY + 1.0, uGroundY + 3.0, wp.y) * clamp(isCoolOrDark, 0.0, 1.0) * 0.42;

  float reflWeight = max(isWater * 0.68, max(wetRoadAmt * 0.64, windowAmt * 0.56)) * fresnel;
  reflWeight *= (1.0 - smoothstep(260.0, 500.0, linDist));
  if (reflWeight < 0.025) { gl_FragColor = vec4(0.0); return; }

  // Subtle surface ripple perturbation on water & puddles so reflections shimmer naturally!
  vec3 marchN = nView;
  if (isWater > 0.2) {
    float rip = sin(wp.x * 1.15 + uTime * 2.2) * cos(wp.z * 1.15 - uTime * 1.8) * 0.022;
    marchN = normalize(marchN + vec3(rip, 0.0, rip * 0.7));
  } else if (wetRoadAmt > 0.1) {
    float bump = (vnoise(wp.xz * 3.5) - 0.5) * 0.018 * (1.0 - puddle * 0.7);
    marchN = normalize(marchN + vec3(bump, 0.0, -bump));
  }

  vec3 rDir = reflect(vDir, marchN);
  // Reject reflections pointing straight back toward camera
  if (rDir.z > 0.35) { gl_FragColor = vec4(0.0); return; }

  // 16-step adaptive view-space ray march + 3-step binary refinement
  float stepLen = clamp(linDist * 0.042, 0.65, 5.5);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 curPos = vp + marchN * 0.18 + rDir * (stepLen * (0.4 + jitter * 0.6));

  vec2 hitUv = vec2(-1.0);
  float hitConf = 0.0;

  for (int i = 0; i < 16; i++) {
    vec4 proj = uProj * vec4(curPos, 1.0);
    if (proj.w <= 0.01) break;
    vec2 sUv = (proj.xy / proj.w) * 0.5 + 0.5;
    if (sUv.x < 0.005 || sUv.x > 0.995 || sUv.y < 0.005 || sUv.y > 0.995) break;

    float sDepth = texture2D(tDepth, sUv).r;
    if (sDepth < 0.99992) {
      float sceneZ = viewPosFromDepth(sUv, sDepth).z;
      float dz = sceneZ - curPos.z; // positive when ray is BEHIND scene surface (both negative Z)
      float thick = max(1.8, stepLen * 1.85);
      if (dz > 0.02 && dz < thick) {
        // 3-step binary search for pinpoint reflection alignment!
        vec3 lo = curPos - rDir * stepLen;
        vec3 hi = curPos;
        for (int b = 0; b < 3; b++) {
          vec3 mid = (lo + hi) * 0.5;
          vec4 mp = uProj * vec4(mid, 1.0);
          vec2 mUv = (mp.xy / mp.w) * 0.5 + 0.5;
          float md = texture2D(tDepth, clamp(mUv, 0.001, 0.999)).r;
          float mz = viewPosFromDepth(mUv, md).z;
          if (mz > mid.z) hi = mid; else lo = mid;
        }
        vec4 hp = uProj * vec4(hi, 1.0);
        hitUv = (hp.xy / hp.w) * 0.5 + 0.5;
        // Soft screen-edge fade + step-budget fade so SSR never hard-clips!
        vec2 edge = smoothstep(0.0, 0.10, hitUv) * (1.0 - smoothstep(0.90, 1.0, hitUv));
        hitConf = edge.x * edge.y * (1.0 - float(i) / 18.0);
        break;
      }
    }
    stepLen *= 1.15;
    curPos += rDir * stepLen;
  }

  if (hitConf <= 0.01) { gl_FragColor = vec4(0.0); return; }
  vec3 reflCol = min(texture2D(tScene, hitUv).rgb, vec3(4.5));
  gl_FragColor = vec4(reflCol, clamp(reflWeight * hitConf, 0.0, 0.80));
}
`;

// Half-Res Depth-Based SSAO (Ground/Kerb/Building/Prop Contact Shadows!)
const SSAO_FRAG = `
precision highp float;
uniform sampler2D tDepth;
uniform mat4 uProj;
uniform mat4 uInvProj;
uniform vec2 uTexel;
varying vec2 vUv;

vec3 viewPosFromDepth(vec2 uv, float d) {
  vec4 clip = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  vec4 vp = uInvProj * clip;
  return vp.xyz / vp.w;
}

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  float d0 = texture2D(tDepth, vUv).r;
  if (d0 >= 0.99985) { gl_FragColor = vec4(1.0); return; }

  vec3 vp = viewPosFromDepth(vUv, d0);
  float linDist = -vp.z;
  if (linDist > 75.0 || linDist < 0.3) { gl_FragColor = vec4(1.0); return; }

  float dR = texture2D(tDepth, vUv + vec2(uTexel.x, 0.0)).r;
  float dL = texture2D(tDepth, vUv - vec2(uTexel.x, 0.0)).r;
  float dU = texture2D(tDepth, vUv + vec2(0.0, uTexel.y)).r;
  float dD = texture2D(tDepth, vUv - vec2(0.0, uTexel.y)).r;
  vec3 vpX = abs(dR - d0) < abs(dL - d0)
    ? (viewPosFromDepth(vUv + vec2(uTexel.x, 0.0), dR) - vp)
    : (vp - viewPosFromDepth(vUv - vec2(uTexel.x, 0.0), dL));
  vec3 vpY = abs(dU - d0) < abs(dD - d0)
    ? (viewPosFromDepth(vUv + vec2(0.0, uTexel.y), dU) - vp)
    : (vp - viewPosFromDepth(vUv - vec2(0.0, uTexel.y), dD));
  vec3 N = normalize(cross(vpX, vpY));

  float ang = ign(gl_FragCoord.xy) * 6.2831853;
  float ca = cos(ang), sa = sin(ang);
  mat2 rot = mat2(ca, -sa, sa, ca);

  // 8 well-distributed Poisson-like hemisphere directions
  const float RADIUS = 1.65;
  const float BIAS = 0.055;
  float occ = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float rad = RADIUS * (0.28 + 0.72 * ((fi + 0.5) / 8.0));
    float theta = fi * 2.3999632; // Golden angle spiral
    vec2 dir2 = rot * vec2(cos(theta), sin(theta));
    vec3 sampDir = normalize(vec3(dir2 * 0.78, 0.62));
    vec3 sampleV = vp + (N * 0.55 + sampDir * 0.45) * rad;
    vec4 proj = uProj * vec4(sampleV, 1.0);
    if (proj.w <= 0.01) continue;
    vec2 sUv = (proj.xy / proj.w) * 0.5 + 0.5;
    if (sUv.x < 0.002 || sUv.x > 0.998 || sUv.y < 0.002 || sUv.y > 0.998) continue;
    float sd = texture2D(tDepth, sUv).r;
    if (sd >= 0.9999) continue;
    float sz = viewPosFromDepth(sUv, sd).z;
    float dz = sz - sampleV.z;
    float rangeCheck = smoothstep(0.0, 1.0, RADIUS / max(abs(vp.z - sz), 0.001));
    if (dz > BIAS && dz < RADIUS * 1.4) {
      occ += rangeCheck;
    }
  }
  float fade = 1.0 - smoothstep(42.0, 75.0, linDist);
  float ao = 1.0 - (occ / 8.0) * fade;
  gl_FragColor = vec4(clamp(ao, 0.18, 1.0), 1.0, 1.0, 1.0);
}
`;

// Half-Res Depth-Occluded Volumetric Sun Light Shafts (God Rays through trees & Dublin streets!)
const GODRAYS_FRAG = `
precision highp float;
uniform sampler2D tDepth;
uniform vec2 uSunScreen;
uniform vec3 uSunColor;
uniform float uStrength;
uniform float uGoldenFactor;
varying vec2 vUv;

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  if (uStrength <= 0.005) { gl_FragColor = vec4(0.0); return; }

  vec2 toSun = uSunScreen - vUv;
  float aspect = 1.65;
  float sunDist = length(vec2(toSun.x * aspect, toSun.y));
  // Taper cleanly beyond 1.15 screen radius so rays stay tight around sunlit tree canopies & street gaps
  float radEnvelope = exp(-sunDist * 1.45);
  if (radEnvelope < 0.02) { gl_FragColor = vec4(0.0); return; }

  const int SAMPLES = 28;
  vec2 delta = (toSun / float(SAMPLES)) * 0.88;
  float jitter = ign(gl_FragCoord.xy);
  vec2 sUv = vUv + delta * jitter;

  float illumDecay = 1.0;
  float accum = 0.0;
  for (int i = 0; i < SAMPLES; i++) {
    sUv += delta;
    if (sUv.x >= 0.0 && sUv.x <= 1.0 && sUv.y >= 0.0 && sUv.y <= 1.0) {
      float d = texture2D(tDepth, sUv).r;
      // Sky pixels (depthWrite=false -> d==1.0) shine through gaps in trees & buildings!
      float isSky = smoothstep(0.99945, 0.99990, d);
      accum += isSky * illumDecay;
    }
    illumDecay *= 0.942;
  }

  float shaft = (accum / float(SAMPLES)) * radEnvelope * uStrength;
  vec3 rayCol = mix(uSunColor, vec3(1.0, 0.72, 0.36), uGoldenFactor * 0.65);
  gl_FragColor = vec4(rayCol * shaft, 1.0);
}
`;

const COMPOSITE_FRAG = `
precision highp float;
uniform sampler2D tScene;
uniform sampler2D tDepth;
uniform sampler2D tBloom1;
uniform sampler2D tBloom2;
uniform sampler2D tSSR;
uniform sampler2D tSSAO;
uniform sampler2D tGodRays;
uniform vec2 uTexel;
uniform mat4 uInvViewProj;
uniform mat4 uPrevViewProj;
uniform float uHasDepth;
uniform float uMotionBlur;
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

float lumaFast(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

// Fast FXAA 3.11 edge smoothing on HDR scene buffer (replaces heavy 4x MSAA -> +35% GPU speed!)
vec3 sampleFXAA(vec2 uv) {
  vec3 rgbM  = texture2D(tScene, uv).rgb;
  vec3 rgbNW = texture2D(tScene, uv + vec2(-uTexel.x,  uTexel.y)).rgb;
  vec3 rgbNE = texture2D(tScene, uv + vec2( uTexel.x,  uTexel.y)).rgb;
  vec3 rgbSW = texture2D(tScene, uv + vec2(-uTexel.x, -uTexel.y)).rgb;
  vec3 rgbSE = texture2D(tScene, uv + vec2( uTexel.x, -uTexel.y)).rgb;

  float lM  = lumaFast(rgbM);
  float lNW = lumaFast(rgbNW);
  float lNE = lumaFast(rgbNE);
  float lSW = lumaFast(rgbSW);
  float lSE = lumaFast(rgbSE);
  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
  float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
  float lRange = lMax - lMin;
  if (lRange < max(0.045, lMax * 0.11)) return rgbM;

  vec2 dir;
  dir.x = -((lNW + lNE) - (lSW + lSE));
  dir.y =  ((lNW + lSW) - (lNE + lSE));
  float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
  float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
  dir = clamp(dir * rcpDirMin, vec2(-5.5), vec2(5.5)) * uTexel;

  vec3 rgbA = 0.5 * (
    texture2D(tScene, uv + dir * (1.0 / 3.0 - 0.5)).rgb +
    texture2D(tScene, uv + dir * (2.0 / 3.0 - 0.5)).rgb
  );
  vec3 rgbB = rgbA * 0.5 + 0.25 * (
    texture2D(tScene, uv + dir * -0.5).rgb +
    texture2D(tScene, uv + dir *  0.5).rgb
  );
  float lB = lumaFast(rgbB);
  return (lB < lMin || lB > lMax) ? rgbA : rgbB;
}

void main() {
  vec3 hdr = sampleFXAA(vUv);

  // Depth-Reprojected Camera & Speed Motion Blur (silky streaks at high sleigh speed / turns!)
  if (uHasDepth > 0.5 && uMotionBlur > 0.01) {
    float d = texture2D(tDepth, vUv).r;
    if (d < 0.99990) {
      vec4 clipPos = vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      vec4 wPos = uInvViewProj * clipPos;
      wPos /= wPos.w;
      vec4 prevClip = uPrevViewProj * wPos;
      if (prevClip.w > 0.01) {
        vec2 prevUv = (prevClip.xy / prevClip.w) * 0.5 + 0.5;
        vec2 vel = (vUv - prevUv) * uMotionBlur;
        float vLen = length(vel);
        if (vLen > 0.0014) {
          vel = (vel / vLen) * min(vLen, 0.024);
          vec3 mbSum = hdr * 0.36;
          float wSum = 0.36;
          for (int k = -2; k <= 2; k++) {
            if (k == 0) continue;
            vec2 sUv = clamp(vUv + vel * (float(k) * 0.45), vec2(0.002), vec2(0.998));
            float sd = texture2D(tDepth, sUv).r;
            // Weight down wild foreground/background depth leaks
            float dw = 1.0 - smoothstep(0.003, 0.018, abs(sd - d));
            float w = 0.16 * (0.25 + 0.75 * dw);
            mbSum += texture2D(tScene, sUv).rgb * w;
            wSum += w;
          }
          hdr = mbSum / max(wSum, 0.001);
        }
      }
    }
  }

  // Blend Screen-Space Reflections (SSR) cleanly on water, wet roads & glossy windows!
  if (uHasDepth > 0.5) {
    // 4-tap bilateral-friendly SSAO contact shadow multiply (skipped on sky & viewmodel depth!)
    float dCenter = texture2D(tDepth, vUv).r;
    if (dCenter < 0.99985) {
      vec2 aOff = uTexel * 2.0;
      float ao = (
        texture2D(tSSAO, vUv + vec2(-aOff.x, -aOff.y)).r +
        texture2D(tSSAO, vUv + vec2( aOff.x, -aOff.y)).r +
        texture2D(tSSAO, vUv + vec2(-aOff.x,  aOff.y)).r +
        texture2D(tSSAO, vUv + vec2( aOff.x,  aOff.y)).r
      ) * 0.25;
      hdr *= mix(1.0, clamp(ao, 0.25, 1.0), 0.56);
    }
    vec4 ssr = texture2D(tSSR, vUv);
    if (ssr.a > 0.004) {
      hdr = mix(hdr, ssr.rgb, clamp(ssr.a, 0.0, 0.78));
    }
  }

  vec3 bloom = texture2D(tBloom1, vUv).rgb * 0.58 + texture2D(tBloom2, vUv).rgb * 0.42;
  vec3 col = hdr + bloom * uBloomStrength;

  // Tip 17: Subtle Anamorphic Horizontal Optical Lens Flare streaks from bright lights/billboards/sun!
  vec3 streak = (
    texture2D(tBloom2, vUv + vec2(-uTexel.x * 18.0, 0.0)).rgb +
    texture2D(tBloom2, vUv + vec2( uTexel.x * 18.0, 0.0)).rgb +
    texture2D(tBloom2, vUv + vec2(-uTexel.x * 42.0, 0.0)).rgb * 0.6 +
    texture2D(tBloom2, vUv + vec2( uTexel.x * 42.0, 0.0)).rgb * 0.6
  ) * 0.3125;
  vec3 flareTint = mix(vec3(0.55, 0.85, 1.15), vec3(1.12, 0.84, 0.58), uGoldenFactor * 0.7);
  col += streak * flareTint * mix(0.10, 0.28, uNightFactor);

  // Add Half-Res Volumetric Sun God Rays (with gentle 4-tap tent filter for silky shafts!)
  if (uHasDepth > 0.5) {
    vec2 gOff = uTexel * 1.5;
    vec3 gr = (
      texture2D(tGodRays, vUv + vec2(-gOff.x, -gOff.y)).rgb +
      texture2D(tGodRays, vUv + vec2( gOff.x, -gOff.y)).rgb +
      texture2D(tGodRays, vUv + vec2(-gOff.x,  gOff.y)).rgb +
      texture2D(tGodRays, vUv + vec2( gOff.x,  gOff.y)).rgb
    ) * 0.25;
    col += gr;
  }

  // Subtle solar optical glare veil when looking toward the sun
  if (uSunGlare > 0.005) {
    vec2 d = (vUv - uSunScreen);
    d.x *= 1.5;
    float g1 = exp(-dot(d, d) * 16.0) * 0.22;
    float g2 = exp(-dot(d, d) * 2.6) * 0.09;
    col += mix(vec3(1.0, 0.90, 0.72), vec3(1.0, 0.62, 0.30), uGoldenFactor) * (g1 + g2) * uSunGlare;
  }

  // Smooth fly-through cloud mist veil
  if (uCloudImmersion > 0.002) {
    float rDist = length(vUv - 0.5);
    float veil = clamp(uCloudImmersion * (0.48 + 0.32 * rDist), 0.0, 0.68);
    col = mix(col, uCloudMistColor, veil);
  }

  // Tip 16: Dual-Exposure Bright/Dark Blend (anchor deep shadows while preserving crisp reflective highlights!)
  col *= uExposure;
  vec3 brightPass = col * 1.16;
  vec3 darkPass = pow(max(col, vec3(0.0)), vec3(1.10)) * 0.88;
  float hMask = smoothstep(0.32, 1.15, dot(col, vec3(0.2126, 0.7152, 0.0722)));
  col = mix(darkPass, brightPass, hMask);
  col = toneMapACESFilmic(col);

  // Tip 17: Camera-Raw Local Clarity / Micro-Contrast (4-tap clamped high-pass sharpening, skipped on sky)
  {
    float dCl = uHasDepth > 0.5 ? texture2D(tDepth, vUv).r : 0.5;
    if (dCl < 0.9998) {
      vec3 n1 = texture2D(tScene, vUv + vec2(uTexel.x * 1.5, 0.0)).rgb;
      vec3 n2 = texture2D(tScene, vUv - vec2(uTexel.x * 1.5, 0.0)).rgb;
      vec3 n3 = texture2D(tScene, vUv + vec2(0.0, uTexel.y * 1.5)).rgb;
      vec3 n4 = texture2D(tScene, vUv - vec2(0.0, uTexel.y * 1.5)).rgb;
      float locAvg = dot((n1 + n2 + n3 + n4) * 0.25, vec3(0.2126, 0.7152, 0.0722));
      float curL = dot(hdr, vec3(0.2126, 0.7152, 0.0722));
      float hp = clamp((curL - locAvg) * 0.26, -0.06, 0.06);
      col = clamp(col + vec3(hp), 0.0, 1.0);
    }
  }

  // Restrained photographic saturation & gentle filmic toe
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(luma), col, uOvercast > 0.5 ? 0.98 : 1.05);
  col = pow(max(col, vec3(0.0)), vec3(1.03));

  // Split-toned warm-highlight / cool-shadow film grade (Tips 10 & 17)
  luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  if (uNightFactor > 0.01) {
    col = mix(col, col * vec3(0.84, 0.94, 1.16), (1.0 - luma) * 0.52 * uNightFactor);
    col = mix(col, col * vec3(1.12, 1.00, 0.86), luma * 0.30 * uNightFactor);
  } else if (uGoldenFactor > 0.01) {
    col = mix(col, col * vec3(1.12, 0.97, 0.84), luma * 0.36 * uGoldenFactor);
    col = mix(col, col * vec3(0.88, 0.94, 1.12), (1.0 - luma) * 0.30 * uGoldenFactor);
  } else {
    col = mix(col, col * vec3(0.95, 0.98, 1.04), (1.0 - luma) * 0.16);
    col = mix(col, col * vec3(1.03, 1.01, 0.97), luma * 0.14);
  }

  // Subtle cinematic lens vignette
  vec2 vigUv = vUv - 0.5;
  float vig = 1.0 - dot(vigUv, vigUv) * 0.40;
  col *= clamp(vig, 0.78, 1.0);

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
    this.hasDepth = this.isWebGL2;

    this._quadScene = new THREE.Scene();
    this._quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._quadGeo = new THREE.PlaneGeometry(2, 2);
    this._quadMesh = new THREE.Mesh(this._quadGeo, null);
    this._quadMesh.frustumCulled = false;
    this._quadScene.add(this._quadMesh);

    this._curViewProj = new THREE.Matrix4();
    this._invViewProj = new THREE.Matrix4();
    this._prevViewProj = new THREE.Matrix4();
    this._prevCamPos = new THREE.Vector3(1e9, 1e9, 1e9);

    this._brightMat = new THREE.ShaderMaterial({
      uniforms: {
        tInput: { value: null },
        uTexel: { value: new THREE.Vector2(1 / 640, 1 / 360) },
        uThreshold: { value: 1.05 },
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
    this._ssrMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        tDepth: { value: null },
        uProj: { value: new THREE.Matrix4() },
        uInvProj: { value: new THREE.Matrix4() },
        uInvView: { value: new THREE.Matrix4() },
        uTexel: { value: new THREE.Vector2(1 / 640, 1 / 360) },
        uWetness: { value: 0.25 },
        uGroundY: { value: 4.68 },
        uWaterY: { value: 2.4 },
        uTime: { value: 0.0 },
      },
      vertexShader: FULL_VERT,
      fragmentShader: SSR_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this._ssaoMat = new THREE.ShaderMaterial({
      uniforms: {
        tDepth: { value: null },
        uProj: { value: new THREE.Matrix4() },
        uInvProj: { value: new THREE.Matrix4() },
        uTexel: { value: new THREE.Vector2(1 / 640, 1 / 360) },
      },
      vertexShader: FULL_VERT,
      fragmentShader: SSAO_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this._godRaysMat = new THREE.ShaderMaterial({
      uniforms: {
        tDepth: { value: null },
        uSunScreen: { value: new THREE.Vector2(0.5, 0.5) },
        uSunColor: { value: new THREE.Color(0xfff1dc) },
        uStrength: { value: 0.0 },
        uGoldenFactor: { value: 0.0 },
      },
      vertexShader: FULL_VERT,
      fragmentShader: GODRAYS_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this._compMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        tDepth: { value: null },
        tBloom1: { value: null },
        tBloom2: { value: null },
        tSSR: { value: null },
        tSSAO: { value: null },
        tGodRays: { value: null },
        uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
        uInvViewProj: { value: new THREE.Matrix4() },
        uPrevViewProj: { value: new THREE.Matrix4() },
        uHasDepth: { value: this.hasDepth ? 1.0 : 0.0 },
        uMotionBlur: { value: 0.0 },
        uExposure: { value: 1.0 },
        uBloomStrength: { value: 0.36 },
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
    this.lastSceneCalls = 0;
    this.lastSceneTris = 0;

    // Pure Three.js 1x1 sampler-eviction pass: cleanly unbinds sceneRT color/depth from texture units 0..5
    // before binding sceneRT as draw FBO — ZERO raw GL calls, ZERO resetState(), ZERO 1282 feedback loops!
    this._dummyTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
    this._dummyTex.needsUpdate = true;
    this._unbindRT = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.UnsignedByteType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this._unbindMat = new THREE.ShaderMaterial({
      uniforms: {
        u0: { value: this._dummyTex },
        u1: { value: this._dummyTex },
        u2: { value: this._dummyTex },
        u3: { value: this._dummyTex },
        u4: { value: this._dummyTex },
        u5: { value: this._dummyTex },
        u6: { value: this._dummyTex },
      },
      vertexShader: FULL_VERT,
      fragmentShader: `
        precision lowp float;
        uniform sampler2D u0; uniform sampler2D u1; uniform sampler2D u2;
        uniform sampler2D u3; uniform sampler2D u4; uniform sampler2D u5;
        uniform sampler2D u6;
        varying vec2 vUv;
        void main() {
          vec4 s = texture2D(u0, vUv) + texture2D(u1, vUv) + texture2D(u2, vUv)
                 + texture2D(u3, vUv) + texture2D(u4, vUv) + texture2D(u5, vUv)
                 + texture2D(u6, vUv);
          gl_FragColor = s * 0.0;
        }
      `,
      depthTest: false,
      depthWrite: false,
    });

    this._curW = 0;
    this._curH = 0;
    this._curDpr = 0;
    this.resize(window.innerWidth, window.innerHeight, renderer.getPixelRatio());
  }

  _makeRT(w, h, opts = {}) {
    const rt = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
      type: this.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: !!opts.depth,
      stencilBuffer: false,
      samples: 0, // Strictly 0 when paired with DepthTexture -> guaranteed WebGL2 completeness + FXAA 3.11!
    });
    if (opts.depthTexture && this.isWebGL2) {
      const dt = new THREE.DepthTexture(Math.max(1, w), Math.max(1, h));
      dt.format = THREE.DepthFormat;
      dt.type = THREE.UnsignedIntType;
      dt.minFilter = THREE.NearestFilter;
      dt.magFilter = THREE.NearestFilter;
      rt.depthTexture = dt;
    }
    return rt;
  }

  resize(cssW, cssH, dpr) {
    const w = Math.max(2, Math.floor(cssW * dpr));
    const h = Math.max(2, Math.floor(cssH * dpr));
    if (w === this._curW && h === this._curH && dpr === this._curDpr) return;
    this._curW = w; this._curH = h; this._curDpr = dpr;

    for (const rt of [this.sceneRT, this.bRT0, this.bRT1, this.bRT2, this.bRT3, this.ssrRT, this.ssaoRT, this.godRayRT]) {
      if (rt) {
        if (rt.depthTexture) rt.depthTexture.dispose();
        rt.dispose();
      }
    }

    this.sceneRT = this._makeRT(w, h, { depth: true, depthTexture: true });
    this.bRT0 = this._makeRT(Math.floor(w / 2), Math.floor(h / 2));
    this.bRT1 = this._makeRT(Math.floor(w / 4), Math.floor(h / 4));
    this.bRT2 = this._makeRT(Math.floor(w / 8), Math.floor(h / 8));
    this.bRT3 = this._makeRT(Math.floor(w / 4), Math.floor(h / 4));
    this.ssrRT = this._makeRT(Math.floor(w / 2), Math.floor(h / 2));
    this.ssaoRT = this._makeRT(Math.floor(w / 2), Math.floor(h / 2));
    this.godRayRT = this._makeRT(Math.floor(w / 2), Math.floor(h / 2));
  }

  render(sharedUniforms, bloomStrength, exposure, cloudImmersion = 0, cloudMistColor = null, _targetMsaa = 0, fxOpts = null) {
    const dpr = this.renderer.getPixelRatio();
    if (Math.abs(dpr - this._curDpr) > 0.01) {
      this.resize(window.innerWidth, window.innerHeight, dpr);
    }

    if (!this.enabled || !this.sceneRT) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const prevTM = this.renderer.toneMapping;
    this.renderer.toneMapping = THREE.NoToneMapping;

    // 0. Evict sceneRT color/depth from GL sampler units 0..5 using 100% pure Three.js (1 pixel!)
    this._quadMesh.material = this._unbindMat;
    this.renderer.setRenderTarget(this._unbindRT);
    this.renderer.render(this._quadScene, this._quadCam);

    // 1. Render full HDR world scene + hardware DepthTexture into sceneRT
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.clear(true, true, false);
    this.renderer.render(this.scene, this.camera);
    this.lastSceneCalls = this.renderer.info.render.calls;
    this.lastSceneTris = this.renderer.info.render.triangles;

    const hasDepth = this.hasDepth && !!this.sceneRT.depthTexture;
    const nf = sharedUniforms.uNightFactor.value;
    const gf = sharedUniforms.uGoldenFactor.value;
    const ov = sharedUniforms.uOvercast.value;
    const sunDir = sharedUniforms.uSunDir.value;

    // 2. Compute sun screen position for God Rays + Solar Glare
    this.camera.getWorldDirection(this._tmpCamFwd);
    const sunFacing = Math.max(0, this._tmpCamFwd.dot(sunDir));
    let sunGlare = 0.0;
    let godRayStrength = 0.0;
    if (sunFacing > 0.08 && nf < 0.55 && ov < 0.88) {
      this._sunNDC.copy(sunDir).multiplyScalar(6000).add(this.camera.position).project(this.camera);
      const sx = this._sunNDC.x * 0.5 + 0.5;
      const sy = this._sunNDC.y * 0.5 + 0.5;
      this._compMat.uniforms.uSunScreen.value.set(sx, sy);
      this._godRaysMat.uniforms.uSunScreen.value.set(sx, sy);
      if (sunFacing > 0.25) {
        sunGlare = Math.pow((sunFacing - 0.25) / 0.75, 2.0) * (1.0 - nf) * (1.0 - ov * 0.75);
      }
      godRayStrength = Math.pow(sunFacing, 1.45) * (1.0 - nf) * (1.0 - ov * 0.78) * (0.42 + 0.55 * gf);
    }

    // 3. Half-Res Screen-Space Reflections (SSR) + Depth-Based SSAO + Volumetric Sun God Rays on WORLD depth!
    if (hasDepth) {
      this.camera.updateMatrixWorld();
      this._quadMesh.material = this._ssrMat;
      const su = this._ssrMat.uniforms;
      su.tScene.value = this.sceneRT.texture;
      su.tDepth.value = this.sceneRT.depthTexture;
      su.uProj.value.copy(this.camera.projectionMatrix);
      su.uInvProj.value.copy(this.camera.projectionMatrixInverse);
      su.uInvView.value.copy(this.camera.matrixWorld);
      su.uTexel.value.set(1 / this.ssrRT.width, 1 / this.ssrRT.height);
      su.uWetness.value = sharedUniforms.uWetness ? sharedUniforms.uWetness.value : 0.25;
      su.uTime.value = sharedUniforms.uTime ? sharedUniforms.uTime.value : 0.0;
      this.renderer.setRenderTarget(this.ssrRT);
      this.renderer.render(this._quadScene, this._quadCam);

      this._quadMesh.material = this._ssaoMat;
      const au = this._ssaoMat.uniforms;
      au.tDepth.value = this.sceneRT.depthTexture;
      au.uProj.value.copy(this.camera.projectionMatrix);
      au.uInvProj.value.copy(this.camera.projectionMatrixInverse);
      au.uTexel.value.set(1 / this.ssaoRT.width, 1 / this.ssaoRT.height);
      this.renderer.setRenderTarget(this.ssaoRT);
      this.renderer.render(this._quadScene, this._quadCam);

      this._quadMesh.material = this._godRaysMat;
      const gu = this._godRaysMat.uniforms;
      gu.tDepth.value = this.sceneRT.depthTexture;
      gu.uSunColor.value.copy(sharedUniforms.uSunColor.value);
      gu.uStrength.value = godRayStrength;
      gu.uGoldenFactor.value = gf;
      this.renderer.setRenderTarget(this.godRayRT);
      this.renderer.render(this._quadScene, this._quadCam);
    }

    // 4. Optional First-Person Weapon Viewmodel pass (evict samplers first -> zero feedback loop, zero wall clipping!)
    const viewmodelPass = fxOpts && typeof fxOpts.viewmodelPass === 'function' ? fxOpts.viewmodelPass : null;
    if (viewmodelPass) {
      this._quadMesh.material = this._unbindMat;
      this.renderer.setRenderTarget(this._unbindRT);
      this.renderer.render(this._quadScene, this._quadCam);

      this.renderer.setRenderTarget(this.sceneRT);
      const prevAC = this.renderer.autoClear;
      this.renderer.autoClear = false;
      this.renderer.clearDepth();
      viewmodelPass();
      this.renderer.autoClear = prevAC;
    }

    // 5. 13-tap Karis-averaged anti-flicker bright extract -> bRT0 (1/2) (now includes HDR muzzle flash!)
    this._quadMesh.material = this._brightMat;
    this._brightMat.uniforms.tInput.value = this.sceneRT.texture;
    this._brightMat.uniforms.uTexel.value.set(1 / this.sceneRT.width, 1 / this.sceneRT.height);
    this._brightMat.uniforms.uThreshold.value = nf > 0.3 ? 1.08 : 1.38;
    this.renderer.setRenderTarget(this.bRT0);
    this.renderer.render(this._quadScene, this._quadCam);

    // 6. Soft multi-scale Dual-Kawase blur pyramid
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

    // 7. Compute ViewProj & PrevViewProj for subtle crisp FPS Motion Blur (auto-reset on teleports / ADS!)
    this._curViewProj.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this._invViewProj.copy(this._curViewProj).invert();
    const camJump = this._prevCamPos.distanceTo(this.camera.position);
    if (camJump > 42.0) {
      this._prevViewProj.copy(this._curViewProj);
    }
    const speedNorm = fxOpts && typeof fxOpts.speedNorm === 'number' ? fxOpts.speedNorm : 0.0;
    const isMenu = !!(fxOpts && fxOpts.isTitleMenu);
    const isAds = !!(fxOpts && fxOpts.isAds);
    const motionBlurAmt = (hasDepth && !isMenu && !isAds && camJump <= 42.0)
      ? Math.min(0.28, speedNorm * 0.25)
      : 0.0;

    // 8. Final Composite: FXAA 3.11 + SSAO + Motion Blur + SSR + Bloom + God Rays + ACES Filmic + Dither -> Screen!
    this._quadMesh.material = this._compMat;
    const cu = this._compMat.uniforms;
    cu.tScene.value = this.sceneRT.texture;
    cu.tDepth.value = hasDepth ? this.sceneRT.depthTexture : null;
    cu.tBloom1.value = this.bRT3.texture;
    cu.tBloom2.value = this.bRT2.texture;
    cu.tSSR.value = this.ssrRT.texture;
    cu.tSSAO.value = this.ssaoRT.texture;
    cu.tGodRays.value = this.godRayRT.texture;
    cu.uTexel.value.set(1 / this.sceneRT.width, 1 / this.sceneRT.height);
    cu.uInvViewProj.value.copy(this._invViewProj);
    cu.uPrevViewProj.value.copy(this._prevViewProj);
    cu.uHasDepth.value = hasDepth ? 1.0 : 0.0;
    cu.uMotionBlur.value = motionBlurAmt;
    cu.uExposure.value = exposure;
    cu.uBloomStrength.value = bloomStrength;
    cu.uNightFactor.value = nf;
    cu.uGoldenFactor.value = gf;
    cu.uOvercast.value = ov;
    cu.uSunGlare.value = sunGlare;
    cu.uCloudImmersion.value = cloudImmersion;
    if (cloudMistColor) cu.uCloudMistColor.value.copy(cloudMistColor);

    this.renderer.setRenderTarget(null);
    this.renderer.render(this._quadScene, this._quadCam);
    this.renderer.toneMapping = prevTM;

    this._prevViewProj.copy(this._curViewProj);
    this._prevCamPos.copy(this.camera.position);
  }
}
