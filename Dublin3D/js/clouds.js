// Dublin 3D v29 — Multi-Contrast Volumetric Fly-Through 3D Clouds & Irish Rain System!
// - 220 multi-puff billowing cloud clusters (1,540 GPU-instanced billboards) in ONE single draw call
// - Per-cluster storm/cumulus contrast: dramatic VERY DARK charcoal storm clouds juxtaposed with
//   BRIGHT sunlit white cumulus clouds in Cloudy & Irish Rain skies (authentic Irish Atlantic weather!)
// - Smooth camera-proximity fade so flying right through cloud cores never pops or clips
// - Dynamic cloudImmersion (0..1) drives fog density boost + soft mist veil
// - Lightweight 3D diagonal Irish Rain streak box (~1,200 LineSegments) toggled in Rain weather
import * as THREE from 'three';

function createCloudPuffTexture() {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(sz, sz);
  const d = img.data;

  const hash2 = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  const vnoise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy), b = hash2(ix + 1, iy), cc = hash2(ix, iy + 1), dd = hash2(ix + 1, iy + 1);
    return (a + (b - a) * fx) + ((cc - a) + (a - b - cc + dd) * fx) * fy;
  };
  const fbm = (x, y) => {
    let sum = 0, amp = 0.52, freq = 1.0;
    for (let i = 0; i < 5; i++) {
      sum += amp * vnoise(x * freq, y * freq);
      freq *= 2.08;
      amp *= 0.49;
      x += 3.1; y += 1.7;
    }
    return sum;
  };

  for (let py = 0; py < sz; py++) {
    const ny = (py / (sz - 1)) * 2 - 1;
    for (let px = 0; px < sz; px++) {
      const nx = (px / (sz - 1)) * 2 - 1;
      const ry = ny > 0.08 ? ny * 1.28 : ny * 1.02;
      const dist = Math.hypot(nx * 0.96, ry);
      const radial = Math.max(0, 1.0 - Math.pow(dist, 1.65));
      const n1 = fbm(nx * 2.4 + 4.2, ny * 2.4 + 8.6);
      const n2 = fbm(nx * 5.2 + 12.1 + n1 * 1.1, ny * 5.2 + 3.4 - n1 * 0.8);
      const density = radial * (0.62 + n1 * 0.55) + (n2 - 0.5) * 0.24 * radial;
      const alphaRaw = Math.max(0, Math.min(1, (density - 0.20) * 2.45));
      const edgeMask = Math.max(0, Math.min(1, (0.95 - Math.hypot(nx, ny)) / 0.26));
      const alpha = alphaRaw * edgeMask;
      const billow = Math.max(0, Math.min(1, 0.32 + (0.56 - ny * 0.50) * 0.68 + (n1 - 0.45) * 0.52));
      const v = Math.round(billow * 255);
      const idx = (py * sz + px) * 4;
      d[idx] = v; d[idx + 1] = v; d[idx + 2] = v;
      d[idx + 3] = Math.round(Math.pow(alpha, 1.32) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const CLOUD_TIME_COLORS = {
  night:    { top: 0x304a72, bottom: 0x101c30, stormTop: 0x101828, stormBot: 0x050912, mist: 0x13223b },
  morning:  { top: 0xffffff, bottom: 0xa4bdd8, stormTop: 0x45505e, stormBot: 0x161d26, mist: 0xd0e2f2 },
  golden:   { top: 0xffd2a4, bottom: 0x765568, stormTop: 0x463a4c, stormBot: 0x181522, mist: 0xd99e7a },
  overcast: { top: 0xdce4ec, bottom: 0x7a8592, stormTop: 0x3b444f, stormBot: 0x141920, mist: 0xaab5c0 },
};

export class DublinCloudManager {
  constructor(scene, bounds = null) {
    this.scene = scene;
    // Span full 10.5km West-to-East Dublin + Wicklow foothills & Dublin Bay!
    const b = bounds || { x_min: -4800, x_max: 6100, z_min: -3100, z_max: 1600 };
    this.bounds = {
      x_min: Math.min(b.x_min, -4800) - 500,
      x_max: Math.max(b.x_max, 6100) + 900,
      z_min: Math.min(b.z_min, -3100) - 500,
      z_max: Math.max(b.z_max, 1600) + 1200,
    };
    this.immersion = 0.0;
    this.windSpeed = 3.4;
    this.cloudDensity = 0.92;
    this.cloudYOffset = 0.0;
    this.mistColor = new THREE.Color(CLOUD_TIME_COLORS.night.mist);
    this.rainVisible = false;

    this._initClouds();
    this._initRain();
  }

  _initClouds() {
    let seed = 202612;
    const rnd = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };

    // 360 multi-puff cloud clusters (2,520 billowing puffs!) in ONE instanced draw call!
    const CLUSTER_COUNT = 360;
    const PUFFS_PER_CLUSTER = 7;
    const TOTAL = CLUSTER_COUNT * PUFFS_PER_CLUSTER;

    this.clusters = [];
    const posArr = new Float32Array(TOTAL * 3);
    const scaleArr = new Float32Array(TOTAL * 2);
    const metaArr = new Float32Array(TOTAL * 3); // rot, shadeTop, alphaWeight
    const clusterIdxArr = new Float32Array(TOTAL);
    const driftArr = new Float32Array(TOTAL);
    const stormArr = new Float32Array(TOTAL); // 0 = bright white cumulus, 1 = very dark rain-heavy storm cloud!

    const xSpan = this.bounds.x_max - this.bounds.x_min;
    const zSpan = this.bounds.z_max - this.bounds.z_min;
    const x0 = this.bounds.x_min;
    const z0 = this.bounds.z_min;

    let pi = 0;
    for (let ci = 0; ci < CLUSTER_COUNT; ci++) {
      // Three lush dramatic altitude decks visible from ground, flight AND looking toward Wicklow!
      //   - Deck 0: Low fly-through cumulus/scud (62..135m)
      //   - Deck 1: Mid dramatic storm & bright white cumulus deck (135..245m)
      //   - Deck 2: High sweeping Atlantic cloud bank over Wicklow & Dublin Bay (245..410m)
      const deck = ci < 155 ? 0 : (ci < 275 ? 1 : 2);
      let cx, cz;
      if (ci < 150) {
        // Dense hero cloud canopy right over central Dublin, Docklands, Temple Bar & South Wicklow vista!
        cx = -2800 + rnd() * 5200;
        cz = -1800 + rnd() * 4400;
      } else {
        cx = x0 + rnd() * xSpan;
        cz = z0 + rnd() * zSpan;
      }

      // Dramatic bimodal storm vs bright white cumulus contrast!
      // ~48% very dark brooding storm clouds (0.80..1.0), ~42% bright sunlit pure white (0.0..0.12), ~10% mid
      const stormRoll = rnd();
      const stormW = stormRoll < 0.42 ? (rnd() * 0.12)
        : (stormRoll < 0.52 ? (0.35 + rnd() * 0.30) : (0.82 + rnd() * 0.18));

      const cy = deck === 0
        ? (64 + rnd() * 72)
        : (deck === 1 ? (138 + rnd() * 108) : (248 + rnd() * 165));
      const sizeBoost = (stormW > 0.65 ? 1.34 : 1.12) * (deck === 2 ? 1.38 : 1.0);
      const rx = (deck === 0 ? (68 + rnd() * 64) : (108 + rnd() * 88)) * sizeBoost;
      const ry = (deck === 0 ? (24 + rnd() * 19) : (36 + rnd() * 28)) * sizeBoost;
      const rz = (deck === 0 ? (58 + rnd() * 52) : (88 + rnd() * 72)) * sizeBoost;
      const driftMul = 0.62 + rnd() * 0.78;

      const puffOffsets = [];
      for (let k = 0; k < PUFFS_PER_CLUSTER; k++) {
        const ang = (k / PUFFS_PER_CLUSTER) * Math.PI * 2 + rnd() * 0.6;
        const radF = k === 0 ? 0.0 : (0.34 + rnd() * 0.58);
        const ox = Math.cos(ang) * rx * radF * 0.70;
        const oz = Math.sin(ang) * rz * radF * 0.70;
        const oy = (k === 0 ? 0.35 : (rnd() * 0.88 - 0.36)) * ry;
        const sx = rx * (k === 0 ? 1.48 : (0.86 + rnd() * 0.58));
        const sy = ry * (k === 0 ? 2.18 : (1.56 + rnd() * 0.78));
        const shadeTop = Math.max(0.0, Math.min(1.0, 0.5 + oy / (ry * 1.4)));
        const rot = (rnd() - 0.5) * 0.24;
        const alphaW = (k === 0 ? 0.92 : (0.56 + rnd() * 0.28));

        posArr[pi * 3] = cx + ox;
        posArr[pi * 3 + 1] = cy + oy;
        posArr[pi * 3 + 2] = cz + oz;
        scaleArr[pi * 2] = sx;
        scaleArr[pi * 2 + 1] = sy;
        metaArr[pi * 3] = rot;
        metaArr[pi * 3 + 1] = shadeTop;
        metaArr[pi * 3 + 2] = alphaW;
        // Interleave cluster visibility smoothly so both dark & white clouds appear at every density!
        clusterIdxArr[pi] = ((ci * 37) % CLUSTER_COUNT) / CLUSTER_COUNT;
        driftArr[pi] = driftMul;
        stormArr[pi] = stormW;
        puffOffsets.push({ ox, oy, oz });
        pi++;
      }

      this.clusters.push({
        baseX: cx, baseY: cy, baseZ: cz,
        x: cx, y: cy, z: cz,
        rx, ry, rz,
        driftMul,
        stormW,
        visibleNorm: ((ci * 37) % CLUSTER_COUNT) / CLUSTER_COUNT,
        puffOffsets,
      });
    }

    this._x0 = x0;
    this._xSpan = xSpan;
    this._windOffset = 0.0;

    const geo = new THREE.PlaneGeometry(1, 1);
    geo.setAttribute('aCloudPos', new THREE.InstancedBufferAttribute(posArr, 3));
    geo.setAttribute('aCloudScale', new THREE.InstancedBufferAttribute(scaleArr, 2));
    geo.setAttribute('aCloudMeta', new THREE.InstancedBufferAttribute(metaArr, 3));
    geo.setAttribute('aClusterNorm', new THREE.InstancedBufferAttribute(clusterIdxArr, 1));
    geo.setAttribute('aDriftMul', new THREE.InstancedBufferAttribute(driftArr, 1));
    geo.setAttribute('aStormWeight', new THREE.InstancedBufferAttribute(stormArr, 1));

    const tex = createCloudPuffTexture();
    this.cloudMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uTopColor: { value: new THREE.Color(CLOUD_TIME_COLORS.night.top) },
        uBotColor: { value: new THREE.Color(CLOUD_TIME_COLORS.night.bottom) },
        uStormTopColor: { value: new THREE.Color(CLOUD_TIME_COLORS.night.stormTop) },
        uStormBotColor: { value: new THREE.Color(CLOUD_TIME_COLORS.night.stormBot) },
        uStormContrast: { value: 0.42 },
        uFogColor: { value: new THREE.Color(0x132440) },
        uFogDensity: { value: 0.00046 },
        uOpacity: { value: 0.78 },
        uDensity: { value: 0.92 },
        uYOffset: { value: 0.0 },
        uWindOffset: { value: 0.0 },
        uX0: { value: x0 },
        uXSpan: { value: xSpan },
        uSunDir: { value: new THREE.Vector3(0.5, 0.5, -0.5).normalize() },
        uSunColor: { value: new THREE.Color(0xfff1dc) },
      },
      vertexShader: `
        attribute vec3 aCloudPos;
        attribute vec2 aCloudScale;
        attribute vec3 aCloudMeta;
        attribute float aClusterNorm;
        attribute float aDriftMul;
        attribute float aStormWeight;
        uniform float uDensity;
        uniform float uYOffset;
        uniform float uWindOffset;
        uniform float uX0;
        uniform float uXSpan;
        varying vec2 vUv;
        varying float vShade;
        varying float vAlpha;
        varying float vStorm;
        varying float vFogDepth;
        varying vec3 vCloudWDir;

        void main() {
          vUv = uv;
          vStorm = aStormWeight;
          if (aClusterNorm > uDensity) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            vAlpha = 0.0; vShade = 0.5; vFogDepth = 0.0; vCloudWDir = vec3(0.0, 1.0, 0.0);
            return;
          }
          float wx = mod(aCloudPos.x + uWindOffset * aDriftMul - uX0, uXSpan) + uX0;
          vec3 center = vec3(wx, max(36.0, aCloudPos.y + uYOffset), aCloudPos.z);
          vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
          float viewDepth = -mvCenter.z;
          float camDist = length(mvCenter.xyz);
          if (viewDepth < 18.0 || camDist > 5200.0) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            vAlpha = 0.0; vShade = 0.5; vFogDepth = 0.0; vCloudWDir = vec3(0.0, 1.0, 0.0);
            return;
          }
          vCloudWDir = normalize(center - cameraPosition);
          vFogDepth = viewDepth;

          float ca = cos(aCloudMeta.x);
          float sa = sin(aCloudMeta.x);
          vec2 local = position.xy * aCloudScale;
          vec2 rotLocal = vec2(local.x * ca - local.y * sa, local.x * sa + local.y * ca);
          mvCenter.xy += rotLocal;
          gl_Position = projectionMatrix * mvCenter;

          vShade = clamp(aCloudMeta.y + position.y * 0.45, 0.0, 1.0);
          float nearFade = smoothstep(5.0, 34.0, camDist);
          float depthFade = smoothstep(22.0, 72.0, viewDepth);
          float farFade = 1.0 - smoothstep(2800.0, 5200.0, camDist);
          vAlpha = aCloudMeta.z * nearFade * depthFade * farFade;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uTopColor;
        uniform vec3 uBotColor;
        uniform vec3 uStormTopColor;
        uniform vec3 uStormBotColor;
        uniform float uStormContrast;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uOpacity;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec2 vUv;
        varying float vShade;
        varying float vAlpha;
        varying float vStorm;
        varying float vFogDepth;
        varying vec3 vCloudWDir;

        void main() {
          vec4 tex = texture2D(uMap, vUv);
          float stormAmt = clamp(vStorm * uStormContrast, 0.0, 1.0);
          // Storm clouds have heavier opaque cores; bright cumulus remain fluffy
          float alpha = tex.a * vAlpha * uOpacity * mix(1.0, 1.18, stormAmt);
          if (alpha < 0.018) discard;

          float billow = clamp(tex.r * 0.65 + vShade * 0.45, 0.0, 1.0);
          vec3 whiteCol = mix(uBotColor, uTopColor, smoothstep(0.16, 0.86, billow));
          vec3 darkCol  = mix(uStormBotColor, uStormTopColor, smoothstep(0.24, 0.92, billow));
          vec3 col = mix(whiteCol, darkCol, stormAmt);

          // Dramatic Henyey-Greenstein silver-lining rims on sunlit edges (uSunDir pre-normalized!)
          float cosT = max(dot(normalize(vCloudWDir), uSunDir), 0.0);
          float rimMask = 1.0 - tex.a * 0.62;
          float hg = pow(cosT, 5.5) * rimMask;
          col += uSunColor * hg * mix(0.46, 0.68, stormAmt);

          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth * 0.34);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.72));
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.97));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    this.cloudMesh = new THREE.InstancedMesh(geo, this.cloudMat, TOTAL);
    this.cloudMesh.matrixAutoUpdate = false;
    this.cloudMesh.frustumCulled = false;
    this.cloudMesh.renderOrder = 4;
    const idMat = new THREE.Matrix4();
    for (let i = 0; i < TOTAL; i++) this.cloudMesh.setMatrixAt(i, idMat);
    this.cloudMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.cloudMesh);
  }

  _initRain() {
    const COUNT = 1150;
    const positions = new Float32Array(COUNT * 2 * 3);
    this._rainBase = new Float32Array(COUNT * 3);
    this._rainSpeed = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      this._rainBase[i * 3] = (Math.random() - 0.5) * 180;
      this._rainBase[i * 3 + 1] = Math.random() * 95;
      this._rainBase[i * 3 + 2] = (Math.random() - 0.5) * 180;
      this._rainSpeed[i] = 44 + Math.random() * 18;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xc8def4,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(geo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);
    this._rainCount = COUNT;
  }

  setTimeAndWeather(timePreset, weatherPreset) {
    const tc = CLOUD_TIME_COLORS[timePreset.id] || CLOUD_TIME_COLORS.morning;
    const wId = weatherPreset ? weatherPreset.id : 'snow';

    const topCol = new THREE.Color(tc.top);
    const botCol = new THREE.Color(tc.bottom);
    const sTopCol = new THREE.Color(tc.stormTop);
    const sBotCol = new THREE.Color(tc.stormBot);

    let stormContrast = 0.36;
    if (wId === 'cloudy') {
      // Dramatic mixed Irish sky: crisp luminous white cumulus right beside VERY dark slate-charcoal storm clouds!
      topCol.multiplyScalar(1.12);
      botCol.multiplyScalar(1.04);
      sTopCol.multiplyScalar(0.68);
      sBotCol.multiplyScalar(0.55);
      stormContrast = 1.0;
    } else if (wId === 'rain') {
      topCol.multiplyScalar(0.76);
      botCol.multiplyScalar(0.62);
      sTopCol.multiplyScalar(0.58);
      sBotCol.multiplyScalar(0.46);
      stormContrast = 1.0;
    } else if (wId === 'clear') {
      stormContrast = 0.14;
    } else if (wId === 'fog') {
      stormContrast = 0.45;
    }

    const u = this.cloudMat.uniforms;
    u.uTopColor.value.copy(topCol);
    u.uBotColor.value.copy(botCol);
    u.uStormTopColor.value.copy(sTopCol);
    u.uStormBotColor.value.copy(sBotCol);
    u.uStormContrast.value = stormContrast;
    u.uFogColor.value.setHex(timePreset.fog);
    u.uFogDensity.value = timePreset.fogDensity;
    u.uSunDir.value.set(timePreset.sunPos[0], timePreset.sunPos[1], timePreset.sunPos[2]).normalize();
    u.uSunColor.value.setHex(timePreset.sunColor).multiplyScalar(timePreset.id === 'night' ? 0.28 : 0.96);

    if (weatherPreset) {
      this.cloudDensity = weatherPreset.cloudDensity;
      this.cloudYOffset = weatherPreset.cloudYOffset;
      this.windSpeed = weatherPreset.windSpeed;
      u.uDensity.value = weatherPreset.cloudDensity;
      u.uOpacity.value = weatherPreset.cloudOpacity;
      u.uYOffset.value = weatherPreset.cloudYOffset;
      this.rainVisible = !!weatherPreset.rain;
      this.rainLines.visible = this.rainVisible;
      this.rainMat.color.setHex(timePreset.id === 'night' ? 0x8fb4de : 0xd0e3f4);
      this.rainMat.opacity = timePreset.id === 'night' ? 0.22 : 0.30;
    }

    this.mistColor.setHex(tc.mist);
  }

  update(dt, cameraPos, focusPos) {
    this._windOffset += this.windSpeed * dt;
    this.cloudMat.uniforms.uWindOffset.value = this._windOffset;

    let targetImm = 0.0;
    const x0 = this._x0, span = this._xSpan, wOff = this._windOffset;
    for (let ci = 0; ci < this.clusters.length; ci++) {
      const c = this.clusters[ci];
      if (c.visibleNorm > this.cloudDensity) continue;
      let cx = (c.baseX + wOff * c.driftMul - x0) % span;
      if (cx < 0) cx += span;
      cx += x0;
      const cy = Math.max(36.0, c.y + this.cloudYOffset);

      const dx = (cameraPos.x - cx) / (c.rx * 0.92);
      const dy = (cameraPos.y - cy) / (c.ry * 1.15);
      const dz = (cameraPos.z - c.z) / (c.rz * 0.92);
      const q = dx * dx + dy * dy + dz * dz;
      if (q < 1.35) {
        const strength = Math.max(0.0, 1.0 - Math.sqrt(q) / 1.16);
        if (strength > targetImm) targetImm = strength;
      }
    }
    this.immersion += (targetImm - this.immersion) * Math.min(1, dt * 3.8);

    if (this.rainVisible && focusPos) {
      const arr = this.rainLines.geometry.attributes.position.array;
      const fx = focusPos.x, fy = Math.max(focusPos.y, 12), fz = focusPos.z;
      const windX = 3.2;
      for (let i = 0; i < this._rainCount; i++) {
        const spd = this._rainSpeed[i];
        this._rainBase[i * 3] += windX * dt;
        this._rainBase[i * 3 + 1] -= spd * dt;
        if (this._rainBase[i * 3 + 1] < -20) {
          this._rainBase[i * 3 + 1] = 75;
          this._rainBase[i * 3] = (Math.random() - 0.5) * 180;
          this._rainBase[i * 3 + 2] = (Math.random() - 0.5) * 180;
        }
        if (this._rainBase[i * 3] > 90) this._rainBase[i * 3] -= 180;
        const x = fx + this._rainBase[i * 3];
        const y = fy + this._rainBase[i * 3 + 1];
        const z = fz + this._rainBase[i * 3 + 2];
        const o = i * 6;
        arr[o] = x;
        arr[o + 1] = y;
        arr[o + 2] = z;
        arr[o + 3] = x - 0.28;
        arr[o + 4] = y + 1.85;
        arr[o + 5] = z + 0.06;
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
    }

    return { immersion: this.immersion, mistColor: this.mistColor };
  }
}
