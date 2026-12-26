// Dublin 3D v29 — Rigged 3D Photorealistic Santa Claus, Carved Gold Sleigh & Animated Reindeer
//   + Ray-Marched 3D Volumetric Vapor Contrail System (Beer-Lambert transmittance, 3D curl FBM
//     density eddies, directional solar scattering & warm sleigh-lantern core glow, scaling with
//     speed and altitude!)
import * as THREE from 'three';

const SLEIGH_SCALE = 2.65; // ~12.3m nose-to-runner hero presence over 10.5km Dublin!
const VAPOR_SEGMENTS = 26;
const VAPOR_RADIAL = 10;

const VAPOR_VERT = `
attribute vec3 aSpine;
attribute vec3 aMeta; // x: tAlong (0=runner, 1=tail), y: radius, z: sideSign
varying vec3 vWorldPos;
varying vec3 vSpine;
varying vec3 vMeta;

void main() {
  vSpine = aSpine;
  vMeta = aMeta;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const VAPOR_FRAG = `
precision highp float;
uniform float uTime;
uniform float uIntensity;
uniform float uAltBoost;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyHorizon;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uNightFactor;
varying vec3 vWorldPos;
varying vec3 vSpine;
varying vec3 vMeta;

float hash31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float vnoise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
      mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x),
      f.y
    ),
    mix(
      mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
      mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x),
      f.y
    ),
    f.z
  );
}

float fbm3(vec3 p) {
  float a = 0.56, sum = 0.0;
  for (int i = 0; i < 3; i++) {
    sum += a * vnoise3(p);
    p = p * 2.07 + vec3(11.3, 5.7, 17.1);
    a *= 0.48;
  }
  return sum;
}

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

float sampleVaporDensity(vec3 p, vec3 spine, float rad, float tAlong) {
  vec3 rel = p - spine;
  float rNorm = length(rel) / max(rad, 0.15);
  if (rNorm >= 1.0) return 0.0;
  float coreFalloff = pow(1.0 - rNorm * rNorm, 1.45);

  // Swirling wingtip-vortex advection along the wake
  float swirlAng = tAlong * 5.0 - uTime * 2.4 * vMeta.z;
  float cs = cos(swirlAng), sn = sin(swirlAng);
  vec3 sp = vec3(p.x * 0.28 + cs * 0.42, p.y * 0.30 - uTime * 0.55, p.z * 0.28 + sn * 0.42);
  float n1 = fbm3(sp);
  float n2 = vnoise3(sp * 2.3 + vec3(n1 * 1.4));
  float billow = smoothstep(0.24, 0.80, n1 * 0.72 + n2 * 0.34);

  // Smooth fade-in right behind bronze runners & graceful dissipation at tail
  float headFade = smoothstep(0.0, 0.08, tAlong);
  float tailFade = pow(1.0 - smoothstep(0.18, 1.0, tAlong), 1.35);
  return coreFalloff * billow * headFade * tailFade * uIntensity * (0.78 + 0.55 * uAltBoost);
}

void main() {
  if (uIntensity < 0.03) discard;
  vec3 ro = cameraPosition;
  vec3 toExit = vWorldPos - ro;
  float exitDist = length(toExit);
  if (exitDist < 0.25) discard;
  vec3 rd = toExit / exitDist;

  // Analytic ray-sphere intersection around local tube cross-section (works cleanly even INSIDE volume!)
  float rad = max(0.35, vMeta.y);
  vec3 oc = ro - vSpine;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - rad * rad;
  float disc = b * b - c;
  if (disc <= 0.0) discard;
  float sq = sqrt(disc);
  float tNear = max(0.2, -b - sq);
  float tFar = min(exitDist, -b + sq);
  if (tFar <= tNear) discard;

  // True 8-step jittered ray-march with Beer-Lambert transmittance & directional sun/lantern scattering
  const int STEPS = 8;
  float marchLen = tFar - tNear;
  float stepLen = marchLen / float(STEPS);
  float jitter = ign(gl_FragCoord.xy + fract(uTime * 17.3));

  vec3 L = normalize(uSunDir);
  float cosTheta = dot(rd, L);
  // Henyey-Greenstein forward scattering silver-lining phase function
  float g = 0.52;
  float hg = (1.0 - g * g) / (4.0 * 3.14159 * pow(max(0.15, 1.0 + g * g - 2.0 * g * cosTheta), 1.5));

  vec3 vaporLightCol = mix(
    mix(vec3(0.86, 0.92, 0.98), uSunColor * 1.15, 0.45),
    vec3(0.45, 0.62, 0.88),
    uNightFactor * 0.65
  );
  vec3 vaporShadowCol = mix(uSkyHorizon * 0.68, vec3(0.14, 0.22, 0.36), uNightFactor * 0.72);
  vec3 lanternCol = vec3(1.18, 0.82, 0.36);

  vec3 accumLight = vec3(0.0);
  float transmittance = 1.0;

  for (int i = 0; i < STEPS; i++) {
    float t = tNear + (float(i) + jitter) * stepLen;
    vec3 p = ro + rd * t;
    float dens = sampleVaporDensity(p, vSpine, rad, vMeta.x);
    if (dens > 0.004) {
      // 1-step directional optical depth toward sun for realistic self-shadowed cloud volume!
      float sunDens = sampleVaporDensity(p + L * (rad * 0.48), vSpine, rad, vMeta.x);
      float selfShadow = exp(-sunDens * 1.85);
      // Warm festive sleigh lantern scatter right behind the sleigh runners
      float lanternGlow = exp(-vMeta.x * 6.5) * (0.48 + 0.52 * uNightFactor);

      vec3 scatter = mix(vaporShadowCol, vaporLightCol, clamp(selfShadow + hg * 0.55, 0.0, 1.0));
      scatter += lanternCol * lanternGlow * 0.85;

      float sigma = dens * 0.95;
      float alphaStep = 1.0 - exp(-sigma * stepLen);
      accumLight += transmittance * scatter * alphaStep;
      transmittance *= (1.0 - alphaStep);
      if (transmittance < 0.04) break;
    }
  }

  float finalAlpha = clamp(1.0 - transmittance, 0.0, 0.88);
  if (finalAlpha < 0.012) discard;

  // Match Dublin aerial fog
  float fogAmt = 1.0 - exp(-uFogDensity * uFogDensity * exitDist * exitDist * 0.65);
  vec3 col = mix(accumLight / max(finalAlpha, 0.001), uFogColor, clamp(fogAmt, 0.0, 0.75));
  gl_FragColor = vec4(col, finalAlpha);
}
`;

export class SantaSleigh {
  constructor(scene = null) {
    this.root = new THREE.Group();
    this.root.name = 'SantaSleigh';
    this.model = new THREE.Group();
    this.root.add(this.model);

    this.scene = scene;
    this.mixer = null;
    this.actions = [];
    this.loadedRig = null;
    this.waveTimer = 0;
    this.bobPhase = 0;
    this._tmpVec = new THREE.Vector3();
    this._tmpRight = new THREE.Vector3();
    this._tmpUp = new THREE.Vector3();
    this._tmpTan = new THREE.Vector3();

    // Subtle golden stardust magic sparks accenting the volumetric vapor contrail
    this.trailCount = 72;
    this.trailHead = 0;
    this.trailTimer = 0;
    this.trailAges = new Float32Array(this.trailCount);

    // Ray-marched 3D volumetric vapor contrail tubes (left & right sleigh runners!)
    this._vaporTubes = [];
    this._vaporTime = 0;
    this._vaporSampleAccum = 0;
    this._vaporSeeded = false;

    this._buildLights();
    if (this.scene) {
      this._buildTrail();
      this._buildRayMarchedVapor();
    }
  }

  _buildLights() {
    this.sleighLight = new THREE.PointLight(0xffd685, 22, 38, 1.4);
    this.sleighLight.position.set(0, 4.2, 1.2);
    this.model.add(this.sleighLight);
  }

  loadModel(loader, url = './assets/models/santa_claus_sleigh_3d.glb', maxAnisotropy = 8) {
    return new Promise((resolve) => {
      loader.load(
        url,
        (gltf) => {
          const rig = gltf.scene;
          rig.rotation.y = Math.PI;
          rig.scale.setScalar(SLEIGH_SCALE);
          rig.position.set(0, 0.0, 0.8);

          rig.traverse((child) => {
            if (!child.isMesh) return;
            child.castShadow = true;
            child.receiveShadow = true;
            child.frustumCulled = false;
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const m of mats) {
              if (!m) continue;
              if ('envMapIntensity' in m) m.envMapIntensity = 1.25;
              for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
                if (m[k]) m[k].anisotropy = maxAnisotropy;
              }
              const mn = (m.name || '').toLowerCase();
              if (mn.includes('santaclaus') || mn.includes('sleigh_') || mn.includes('reindeer_') || mn.includes('holly_')) {
                if (m.map && !m.emissiveMap) {
                  m.emissive = new THREE.Color(0x282018);
                  m.emissiveMap = m.map;
                  m.emissiveIntensity = 0.28;
                }
              }
              m.needsUpdate = true;
            }
          });

          this.loadedRig = rig;
          this.model.add(rig);

          if (gltf.animations && gltf.animations.length > 0) {
            this.mixer = new THREE.AnimationMixer(rig);
            this.actions = [];
            for (const clip of gltf.animations) {
              const act = this.mixer.clipAction(clip);
              act.setLoop(THREE.LoopRepeat, Infinity);
              act.play();
              this.actions.push(act);
            }
          }
          resolve(rig);
        },
        undefined,
        (err) => {
          console.warn('Santa rigged GLB load fallback:', err);
          resolve(null);
        }
      );
    });
  }

  _buildTrail() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 22);
    g.addColorStop(0.0, 'rgba(255, 248, 220, 0.92)');
    g.addColorStop(0.28, 'rgba(250, 212, 92, 0.40)');
    g.addColorStop(1.0, 'rgba(250, 190, 40, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = 'rgba(255, 252, 232, 0.50)';
    ctx.beginPath();
    ctx.moveTo(32, 6); ctx.lineTo(35, 29); ctx.lineTo(58, 32); ctx.lineTo(35, 35);
    ctx.lineTo(32, 58); ctx.lineTo(29, 35); ctx.lineTo(6, 32); ctx.lineTo(29, 29);
    ctx.closePath();
    ctx.fill();

    this.trailPos = new Float32Array(this.trailCount * 3);
    this.trailCol = new Float32Array(this.trailCount * 3);
    for (let i = 0; i < this.trailCount; i++) {
      this.trailPos[i * 3 + 1] = -999;
      this.trailAges[i] = 99;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.trailCol, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.92,
      map: new THREE.CanvasTexture(c),
      vertexColors: true,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.trailPoints = new THREE.Points(geo, mat);
    this.trailPoints.frustumCulled = false;
    this.scene.add(this.trailPoints);
  }

  _buildRayMarchedVapor() {
    this.vaporMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.85 },
        uAltBoost: { value: 0.25 },
        uSunDir: { value: new THREE.Vector3(0.4, 0.7, -0.5).normalize() },
        uSunColor: { value: new THREE.Color(0xfff1dc) },
        uSkyHorizon: { value: new THREE.Color(0x88b4e2) },
        uFogColor: { value: new THREE.Color(0x132440) },
        uFogDensity: { value: 0.00046 },
        uNightFactor: { value: 1.0 },
      },
      vertexShader: VAPOR_VERT,
      fragmentShader: VAPOR_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
    });

    const ringVerts = VAPOR_RADIAL + 1;
    const totalVerts = VAPOR_SEGMENTS * ringVerts;
    const indices = [];
    for (let s = 0; s < VAPOR_SEGMENTS - 1; s++) {
      const r0 = s * ringVerts;
      const r1 = (s + 1) * ringVerts;
      for (let k = 0; k < VAPOR_RADIAL; k++) {
        indices.push(r0 + k, r1 + k, r0 + k + 1);
        indices.push(r0 + k + 1, r1 + k, r1 + k + 1);
      }
    }

    for (const side of [-1, 1]) {
      const posArr = new Float32Array(totalVerts * 3);
      const spineArr = new Float32Array(totalVerts * 3);
      const metaArr = new Float32Array(totalVerts * 3);
      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(posArr, 3);
      const spineAttr = new THREE.BufferAttribute(spineArr, 3);
      const metaAttr = new THREE.BufferAttribute(metaArr, 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      spineAttr.setUsage(THREE.DynamicDrawUsage);
      metaAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('aSpine', spineAttr);
      geo.setAttribute('aMeta', metaAttr);
      geo.setIndex(indices);

      const mesh = new THREE.Mesh(geo, this.vaporMat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      this.scene.add(mesh);

      const pts = [];
      for (let i = 0; i < VAPOR_SEGMENTS; i++) pts.push(new THREE.Vector3(0, -999, 0));
      this._vaporTubes.push({ side, mesh, pts, posArr, spineArr, metaArr, posAttr, spineAttr, metaAttr });
    }
  }

  syncAtmosphere(sharedUniforms) {
    if (!this.vaporMat || !sharedUniforms) return;
    const u = this.vaporMat.uniforms;
    u.uSunDir.value.copy(sharedUniforms.uSunDir.value);
    u.uSunColor.value.copy(sharedUniforms.uSunColor.value);
    u.uSkyHorizon.value.copy(sharedUniforms.uSkyHorizon.value);
    u.uFogColor.value.copy(sharedUniforms.uFogColor.value);
    u.uFogDensity.value = sharedUniforms.uFogDensity.value;
    u.uNightFactor.value = sharedUniforms.uNightFactor.value;
  }

  resetVapor() {
    this._vaporSeeded = false;
  }

  waveCheer() {
    this.waveTimer = 1.25;
  }

  _updateVaporTubes(dt, speed, altitude) {
    if (!this._vaporTubes.length) return;
    const vis = this.root.visible;
    for (const tube of this._vaporTubes) tube.mesh.visible = vis;
    if (!vis) return;

    this._vaporTime += dt;
    const altNorm = Math.max(0, Math.min(1.0, (altitude - 18.0) / 150.0));
    const spdNorm = Math.max(0.28, Math.min(1.55, speed / 26.0));
    this.vaporMat.uniforms.uTime.value = this._vaporTime;
    this.vaporMat.uniforms.uIntensity.value = 0.52 + spdNorm * 0.58;
    this.vaporMat.uniforms.uAltBoost.value = altNorm;

    this.root.updateMatrixWorld(true);
    // World backward direction of sleigh (+Z in sleigh model space)
    const backDir = this._tmpTan.set(0, 0, 1).applyQuaternion(this.root.quaternion).normalize();
    const segSpacing = 1.45 + Math.min(3.2, speed * 0.042) + altNorm * 1.1;

    // Seed tubes cleanly on first frame or after teleport (> 60m jump)
    const testTip = this._tmpVec.set(1.26, 0.35, 5.65).applyMatrix4(this.model.matrixWorld);
    if (!this._vaporSeeded || this._vaporTubes[0].pts[0].distanceToSquared(testTip) > 3600.0) {
      for (const tube of this._vaporTubes) {
        this._tmpVec.set(tube.side * 1.26, 0.35, 5.65).applyMatrix4(this.model.matrixWorld);
        for (let i = 0; i < VAPOR_SEGMENTS; i++) {
          tube.pts[i].copy(this._tmpVec).addScaledVector(backDir, i * segSpacing);
        }
      }
      this._vaporSeeded = true;
    }

    // Smoothly pull spine points behind the runners (keeps ribbon crisp even during hover & sharp turns!)
    const followK = Math.min(1.0, dt * (7.0 + speed * 0.22));
    for (const tube of this._vaporTubes) {
      const tip = this._tmpVec.set(tube.side * 1.26, 0.35, 5.65).applyMatrix4(this.model.matrixWorld);
      tube.pts[0].copy(tip);

      for (let i = 1; i < VAPOR_SEGMENTS; i++) {
        const prev = tube.pts[i - 1];
        const cur = tube.pts[i];
        // Drift gently back along sleigh wake + slight buoyant vortex lift
        cur.addScaledVector(backDir, (speed < 4.0 ? 8.5 : 1.6) * dt);
        cur.y += (0.35 + altNorm * 0.45) * dt;

        // Distance-constrained spring to maintain smooth even volumetric spacing
        const dx = cur.x - prev.x, dy = cur.y - prev.y, dz = cur.z - prev.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 0.001) {
          const targetX = prev.x + (dx / dist) * segSpacing;
          const targetY = prev.y + (dy / dist) * segSpacing;
          const targetZ = prev.z + (dz / dist) * segSpacing;
          cur.x += (targetX - cur.x) * followK;
          cur.y += (targetY - cur.y) * followK;
          cur.z += (targetZ - cur.z) * followK;
        }
      }

      // Rebuild volumetric cylindrical shell around spine
      const ringVerts = VAPOR_RADIAL + 1;
      const { posArr, spineArr, metaArr } = tube;
      for (let s = 0; s < VAPOR_SEGMENTS; s++) {
        const tAlong = s / (VAPOR_SEGMENTS - 1);
        const p = tube.pts[s];
        const pNext = tube.pts[Math.min(VAPOR_SEGMENTS - 1, s + 1)];
        const pPrev = tube.pts[Math.max(0, s - 1)];
        this._tmpTan.subVectors(pNext, pPrev);
        if (this._tmpTan.lengthSq() < 1e-5) this._tmpTan.copy(backDir);
        else this._tmpTan.normalize();

        // Build stable orthonormal frame around spine tangent
        const refY = Math.abs(this._tmpTan.y) > 0.92 ? 0 : 1;
        this._tmpRight.set(refY ? 0 : 1, refY, 0).cross(this._tmpTan).normalize();
        this._tmpUp.crossVectors(this._tmpTan, this._tmpRight).normalize();

        // Expanding aerodynamic wingtip vortex radius (0.62m at runner -> 3.4..4.8m swirling wake!)
        const rad = (0.62 + Math.pow(tAlong, 0.78) * (2.85 + altNorm * 1.55)) * (0.85 + Math.min(0.45, speed * 0.008));

        for (let k = 0; k <= VAPOR_RADIAL; k++) {
          const ang = (k / VAPOR_RADIAL) * Math.PI * 2;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const vIdx = (s * ringVerts + k) * 3;
          posArr[vIdx]     = p.x + (this._tmpRight.x * ca + this._tmpUp.x * sa) * rad;
          posArr[vIdx + 1] = p.y + (this._tmpRight.y * ca + this._tmpUp.y * sa) * rad;
          posArr[vIdx + 2] = p.z + (this._tmpRight.z * ca + this._tmpUp.z * sa) * rad;
          spineArr[vIdx]     = p.x;
          spineArr[vIdx + 1] = p.y;
          spineArr[vIdx + 2] = p.z;
          metaArr[vIdx]     = tAlong;
          metaArr[vIdx + 1] = rad;
          metaArr[vIdx + 2] = tube.side;
        }
      }
      tube.posAttr.needsUpdate = true;
      tube.spineAttr.needsUpdate = true;
      tube.metaAttr.needsUpdate = true;
    }
  }

  update(dt, speed, bankAngle = 0, pitchAngle = 0, altitude = 42.0) {
    this.bobPhase += dt * (4.2 + speed * 0.085);

    if (this.mixer) {
      const animRate = this.waveTimer > 0
        ? 1.65
        : Math.min(2.35, 0.58 + speed * 0.028);
      this.mixer.update(dt * animRate);
    }

    let cheerPitch = 0;
    let cheerLift = 0;
    if (this.waveTimer > 0) {
      this.waveTimer = Math.max(0, this.waveTimer - dt);
      const wSin = Math.sin(this.waveTimer * Math.PI * 2.4);
      cheerPitch = wSin * 0.08;
      cheerLift = Math.abs(wSin) * 0.45;
    }
    this.model.rotation.z += (bankAngle - this.model.rotation.z) * Math.min(1, dt * 6.0);
    this.model.rotation.x += ((pitchAngle + cheerPitch) - this.model.rotation.x) * Math.min(1, dt * 5.0);
    this.model.position.y = Math.sin(this.bobPhase * 0.65) * 0.32 + cheerLift;

    // Update Ray-Marched 3D Volumetric Vapor Contrail!
    this._updateVaporTubes(dt, speed, altitude);

    // Subtle golden magic sparkle accent inside the vapor wake
    if (this.trailPoints) {
      this.trailPoints.visible = this.root.visible;
      if (this.root.visible) {
        this.trailTimer += dt;
        const spawnEvery = speed > 4.0 ? 0.048 : 0.22;
        if (this.trailTimer >= spawnEvery) {
          this.trailTimer = 0;
          for (let side = -1; side <= 1; side += 2) {
            this._tmpVec.set(side * 1.24, 0.28, 5.95 + Math.random() * 0.65).applyMatrix4(this.model.matrixWorld);
            const idx = this.trailHead;
            const o = idx * 3;
            this.trailPos[o] = this._tmpVec.x + (Math.random() - 0.5) * 0.72;
            this.trailPos[o + 1] = this._tmpVec.y + (Math.random() - 0.5) * 0.42;
            this.trailPos[o + 2] = this._tmpVec.z + (Math.random() - 0.5) * 0.72;
            this.trailAges[idx] = 0;
            this.trailHead = (this.trailHead + 1) % this.trailCount;
          }
        }
        for (let i = 0; i < this.trailCount; i++) {
          this.trailAges[i] += dt;
          const f = Math.max(0, 1.0 - this.trailAges[i] / 1.1);
          const br = f * f * 0.52;
          const o = i * 3;
          if (f > 0) this.trailPos[o + 1] -= dt * 0.45;
          this.trailCol[o] = 1.0 * br;
          this.trailCol[o + 1] = (0.76 + 0.18 * f) * br;
          this.trailCol[o + 2] = 0.28 * br;
        }
        this.trailPoints.geometry.attributes.position.needsUpdate = true;
        this.trailPoints.geometry.attributes.color.needsUpdate = true;
      }
    }
  }
}
