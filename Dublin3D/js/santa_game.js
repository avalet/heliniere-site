// Santa Present Delivery Game Logic: 3D Snow, Sky Beacons, Drop Reticle, Physics Presents & Confetti!
import * as THREE from 'three';

const GIFT_COLORS = [0xea4335, 0x22c55e, 0x3b82f6, 0xfacc15, 0xec4899];
const RIBBON_COLORS = [0xfef08a, 0xffffff, 0xf4c430];

export class SantaDeliveryGame {
  constructor(scene, targets) {
    this.scene = scene;
    this.targets = (targets || []).map((t) => ({ ...t, delivered: false }));
    this.group = new THREE.Group();
    this.group.name = 'SantaGameObjects';
    this.scene.add(this.group);

    this.beacons = [];
    this.fallingPresents = [];
    this.confetti = [];
    this.smokePuffs = [];
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.deliveredCount = 0;
    this.active = false;
    this.victoryFired = false;
    this._tmpVec = new THREE.Vector3();

    this._initSharedPresentAssets();
    this._buildSnow();
    this._buildReticle();
    this._buildBeacons();
    this._buildChimneySmoke();
  }

  _initSharedPresentAssets() {
    this._boxMats = GIFT_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 }));
    this._ribMats = RIBBON_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.55 }));
    this._unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    this._unitRib1Geo = new THREE.BoxGeometry(1.04, 1.04, 0.22);
    this._unitRib2Geo = new THREE.BoxGeometry(0.22, 1.04, 1.04);
    this._unitBowGeo = new THREE.TorusKnotGeometry(0.22, 0.06, 16, 5);
    this._confettiGeo = new THREE.BoxGeometry(0.95, 0.95, 0.2);
    this._confettiMats = GIFT_COLORS.map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  }

  _buildChimneySmoke() {
    const houses = this.targets.filter((t) => !t.is_landmark);
    if (houses.length === 0) return;
    // Soft radial-gradient Sprite puffs (zero faceted low-poly smoke spheres!)
    const sc = document.createElement('canvas');
    sc.width = 64; sc.height = 64;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    sg.addColorStop(0.0, 'rgba(240, 245, 252, 0.85)');
    sg.addColorStop(0.45, 'rgba(220, 228, 240, 0.38)');
    sg.addColorStop(1.0, 'rgba(220, 228, 240, 0.0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const puffTex = new THREE.CanvasTexture(sc);
    const total = Math.min(45, houses.length * 3);
    for (let i = 0; i < total; i++) {
      const target = houses[i % houses.length];
      const mat = new THREE.SpriteMaterial({
        map: puffTex,
        color: 0xe6ecf5,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      });
      const mesh = new THREE.Sprite(mat);
      const age = (i / total) * 4.5;
      const life = 4.2 + (i % 3) * 0.6;
      mesh.position.set(target.pos[0], target.pos[1] + age * 2.8, target.pos[2]);
      mesh.scale.set(2.1, 1.8, 1);
      this.group.add(mesh);
      this.smokePuffs.push({
        mesh, mat, target, age, life,
        vy: 2.6 + Math.random() * 1.2,
        vx: 0.7 + Math.random() * 0.35,
      });
    }
  }

  _buildSnow() {
    const count = 950;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 260;
      pos[i * 3 + 1] = Math.random() * 140;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 260;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sc = document.createElement('canvas');
    sc.width = 64; sc.height = 64;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 2, 32, 32, 28);
    sg.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
    sg.addColorStop(0.45, 'rgba(238, 245, 255, 0.55)');
    sg.addColorStop(1.0, 'rgba(235, 244, 255, 0.0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      map: new THREE.CanvasTexture(sc),
      size: 1.45,
      transparent: true,
      opacity: 0.88,
      alphaTest: 0.02,
      depthWrite: false,
    });
    this.snow = new THREE.Points(geo, mat);
    this.snow.frustumCulled = false;
    this.scene.add(this.snow);
  }

  _buildReticle() {
    const outer = new THREE.RingGeometry(4.2, 5.4, 32);
    outer.rotateX(-Math.PI / 2);
    this.reticleMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.reticle = new THREE.Mesh(outer, this.reticleMat);
    this.reticle.visible = false;
    this.group.add(this.reticle);
  }

  _makePresentMesh(size = 2.0, colIdx = 0) {
    const g = new THREE.Group();
    const boxMat = this._boxMats[colIdx % this._boxMats.length];
    const ribMat = this._ribMats[colIdx % this._ribMats.length];
    const body = new THREE.Mesh(this._unitBoxGeo, boxMat);
    const r1 = new THREE.Mesh(this._unitRib1Geo, ribMat);
    const r2 = new THREE.Mesh(this._unitRib2Geo, ribMat);
    const bow = new THREE.Mesh(this._unitBowGeo, ribMat);
    bow.position.y = 0.56;
    g.add(body, r1, r2, bow);
    g.scale.setScalar(size);
    return g;
  }

  _makeVolumetricBeamMat(hexColor, baseOpacity) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(hexColor) },
        uOpacity: { value: baseOpacity },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          // Soft bottom/top feather + Fresnel edge rolloff + clean distance fade so skyline stays photographic!
          float vFade = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.24, 1.0, vUv.y));
          vec3 V = normalize(cameraPosition - vWorldPos);
          float edge = pow(abs(dot(normalize(vNormalW), V)), 2.4);
          float dist = length(cameraPosition - vWorldPos);
          float dFade = smoothstep(16.0, 38.0, dist) * (1.0 - smoothstep(110.0, 290.0, dist));
          float alpha = vFade * edge * dFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(uColor * (1.0 + vFade * 0.25), alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  _buildBeacons() {
    const lmBeamGeo = new THREE.CylinderGeometry(0.45, 1.45, 42, 16, 1, true);
    const hsBeamGeo = new THREE.CylinderGeometry(0.32, 1.05, 28, 14, 1, true);
    const lmRingGeo = new THREE.RingGeometry(5.0, 5.55, 28); lmRingGeo.rotateX(-Math.PI / 2);
    const hsRingGeo = new THREE.RingGeometry(3.8, 4.25, 24); hsRingGeo.rotateX(-Math.PI / 2);
    const lmBeamMat = this._makeVolumetricBeamMat(0xffd260, 0.16);
    const hsBeamMat = this._makeVolumetricBeamMat(0x2ee6a6, 0.11);
    const lmRingMat = new THREE.MeshBasicMaterial({ color: 0xffd260, side: THREE.DoubleSide, transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending });
    const hsRingMat = new THREE.MeshBasicMaterial({ color: 0x2ee6a6, side: THREE.DoubleSide, transparent: true, opacity: 0.30, depthWrite: false, blending: THREE.AdditiveBlending });

    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      const g = new THREE.Group();
      g.position.set(t.pos[0], t.pos[1], t.pos[2]);

      const beam = new THREE.Mesh(t.is_landmark ? lmBeamGeo : hsBeamGeo, t.is_landmark ? lmBeamMat : hsBeamMat);
      beam.position.y = (t.is_landmark ? 42 : 28) * 0.5;
      g.add(beam);

      const ring = new THREE.Mesh(t.is_landmark ? lmRingGeo : hsRingGeo, t.is_landmark ? lmRingMat : hsRingMat);
      ring.position.y = 1.6;
      g.add(ring);

      const gift = this._makePresentMesh(t.is_landmark ? 3.2 : 2.3, i);
      gift.position.y = 7.5;
      g.add(gift);

      const deliveredBox = this._makePresentMesh(t.is_landmark ? 3.8 : 2.6, i + 2);
      deliveredBox.position.y = 1.4;
      deliveredBox.visible = false;
      g.add(deliveredBox);

      this.group.add(g);
      this.beacons.push({ group: g, beam, ring, gift, deliveredBox, target: t, phase: i * 0.8 });
    }
  }

  setVisible(vis) {
    this.active = vis;
    this.group.visible = vis;
    this.reticle.visible = vis;
  }

  setSnowVisible(vis) {
    this.snow.visible = vis;
  }

  /** Hide faraway beacons & chimney smoke on the Main Menu (~500 fewer wasted draw calls!). */
  cullForTitle(focusPos) {
    if (!this.active || !focusPos) return;
    const fx = focusPos.x, fz = focusPos.z;
    this.reticle.visible = false;
    for (let i = 0; i < this.beacons.length; i++) {
      const b = this.beacons[i];
      const d = Math.hypot(fx - b.target.pos[0], fz - b.target.pos[2]);
      if (b.target.delivered) {
        b.deliveredBox.visible = d < 320.0;
        b.beam.visible = false; b.ring.visible = false; b.gift.visible = false;
      } else {
        b.beam.visible = d < 560.0;
        const near = d < 320.0;
        b.gift.visible = near;
        b.ring.visible = near;
      }
    }
    for (let i = 0; i < this.smokePuffs.length; i++) {
      const s = this.smokePuffs[i];
      const d = Math.hypot(fx - s.target.pos[0], fz - s.target.pos[2]);
      s.mesh.visible = !s.target.delivered && d < 240.0;
    }
  }

  reset() {
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.deliveredCount = 0;
    this.victoryFired = false;
    for (const p of this.fallingPresents) this.group.remove(p.mesh);
    this.fallingPresents = [];
    for (const b of this.beacons) {
      b.target.delivered = false;
      b.beam.visible = true;
      b.ring.visible = true;
      b.gift.visible = true;
      b.deliveredBox.visible = false;
    }
  }

  dropPresent(originPos, santaVel) {
    // True Galilean momentum conservation: present inherits 100% of Santa's velocity!
    const mesh = this._makePresentMesh(2.2, Math.floor(Math.random() * GIFT_COLORS.length));
    mesh.position.set(originPos.x, originPos.y - 1.35, originPos.z);
    this.group.add(mesh);
    this.fallingPresents.push({
      mesh,
      vx: santaVel.x,
      vy: santaVel.y - 1.4,
      vz: santaVel.z,
      rotSpeed: new THREE.Vector3(3 + Math.random() * 3, 2 + Math.random() * 3, 2),
      bounces: 0,
      life: 7.5,
    });
  }

  _spawnConfetti(pos, count = 24) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this._confettiGeo, this._confettiMats[i % this._confettiMats.length]);
      m.position.set(pos.x, pos.y + 3.0, pos.z);
      this.group.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 14;
      this.confetti.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 10 + Math.random() * 16,
        vz: Math.sin(ang) * spd,
        life: 1.6 + Math.random() * 0.8,
      });
    }
  }

  updateSnow(dt, centerPos) {
    if (!this.snow.visible) return;
    const arr = this.snow.geometry.attributes.position.array;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] -= (7.5 + (i % 5)) * dt;
      arr[i] += Math.sin(arr[i + 1] * 0.08 + i) * 1.4 * dt;
      if (arr[i + 1] < 0) {
        arr[i + 1] = 135;
        arr[i] = centerPos.x + (Math.random() - 0.5) * 260;
        arr[i + 2] = centerPos.z + (Math.random() - 0.5) * 260;
      } else {
        // Wrap horizontally around player/camera
        if (arr[i] - centerPos.x > 130) arr[i] -= 260;
        else if (arr[i] - centerPos.x < -130) arr[i] += 260;
        if (arr[i + 2] - centerPos.z > 130) arr[i + 2] -= 260;
        else if (arr[i + 2] - centerPos.z < -130) arr[i + 2] += 260;
      }
    }
    this.snow.geometry.attributes.position.needsUpdate = true;
  }

  update(dt, santaPos, santaVel, physics, onDelivered, onVictory, waterMgr = null, onWaterSplash = null) {
    if (!this.active) return;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    const GRAV = 19.5;
    const DRAG = 0.08;
    const vx0 = santaVel ? santaVel.x : 0;
    const vy0 = (santaVel ? santaVel.y : 0) - 1.4;
    const vz0 = santaVel ? santaVel.z : 0;
    const startY = santaPos.y - 1.35;

    // Predict true ballistic landing point (accounting for sleigh velocity + gentle air drag!)
    const estFloorY = physics ? physics.getSurfaceY(santaPos.x, santaPos.z, false) + 0.5 : 5.1;
    let tFlight = (vy0 + Math.sqrt(Math.max(0.01, vy0 * vy0 + 2 * GRAV * Math.max(0.4, startY - estFloorY)))) / GRAV;
    const effT = (1.0 - Math.exp(-DRAG * tFlight)) / DRAG;
    let predX = santaPos.x + vx0 * effT;
    let predZ = santaPos.z + vz0 * effT;
    let predY = physics ? physics.getLandingSurfaceY(predX, predZ, 0.8, startY) + 0.65 : 5.1;
    // Refine once with landing roof/bridge elevation!
    tFlight = (vy0 + Math.sqrt(Math.max(0.01, vy0 * vy0 + 2 * GRAV * Math.max(0.2, startY - predY)))) / GRAV;
    const effT2 = (1.0 - Math.exp(-DRAG * tFlight)) / DRAG;
    predX = santaPos.x + vx0 * effT2;
    predZ = santaPos.z + vz0 * effT2;

    // Animate target beacons & check lock against predicted ballistic landing spot!
    let lockedTarget = null;
    let bestD = Infinity;
    for (const b of this.beacons) {
      const d = Math.hypot(santaPos.x - b.target.pos[0], santaPos.z - b.target.pos[2]);
      if (b.target.delivered) {
        b.deliveredBox.visible = d < 420.0;
        continue;
      }
      b.beam.visible = d < 1300.0;
      const near = d < 520.0;
      b.gift.visible = near;
      b.ring.visible = near;
      if (near) {
        b.phase += dt * 2.5;
        b.gift.position.y = 7.5 + Math.sin(b.phase) * 1.4;
        b.gift.rotation.y += dt * 1.4;
        b.ring.rotation.z += dt * 0.8;
        const pulse = 1.0 + Math.sin(b.phase * 1.5) * 0.09;
        b.ring.scale.set(pulse, pulse, 1);
      }
      // Only compute ballistic target lock for nearby chimneys (<620m) to save per-frame CPU!
      if (d < 620.0) {
        const tTgt = (vy0 + Math.sqrt(Math.max(0.01, vy0 * vy0 + 2 * GRAV * Math.max(0.2, startY - b.target.pos[1])))) / GRAV;
        const eTgt = (1.0 - Math.exp(-DRAG * tTgt)) / DRAG;
        const dPred = Math.hypot((santaPos.x + vx0 * eTgt) - b.target.pos[0], (santaPos.z + vz0 * eTgt) - b.target.pos[2]);
        if (dPred < bestD) { bestD = dPred; lockedTarget = b.target; }
      }
    }

    // Position ballistic landing reticle on predicted rooftop/ground landing spot
    this.reticle.visible = true;
    const isLocked = lockedTarget && bestD <= 16.5;
    if (isLocked) {
      const tL = (vy0 + Math.sqrt(Math.max(0.01, vy0 * vy0 + 2 * GRAV * Math.max(0.2, startY - lockedTarget.pos[1])))) / GRAV;
      const eL = (1.0 - Math.exp(-DRAG * tL)) / DRAG;
      predX = santaPos.x + vx0 * eL;
      predZ = santaPos.z + vz0 * eL;
      predY = lockedTarget.pos[1] + 0.8;
    }
    this.reticle.position.set(predX, predY, predZ);
    const col = isLocked ? 0x22c55e : 0xfacc15;
    this.reticleMat.color.setHex(col);

    // Physics wrapped presents (full forward momentum, gravity, drag & rooftop/ground bounce!)
    const dragFac = Math.exp(-DRAG * dt);
    for (let i = this.fallingPresents.length - 1; i >= 0; i--) {
      const p = this.fallingPresents[i];
      p.life -= dt;
      p.vx *= dragFac;
      p.vz *= dragFac;
      p.vy -= GRAV * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rotSpeed.x * dt;
      p.mesh.rotation.y += p.rotSpeed.y * dt;

      let hit = false;
      for (const b of this.beacons) {
        if (b.target.delivered) continue;
        const dh = Math.hypot(p.mesh.position.x - b.target.pos[0], p.mesh.position.z - b.target.pos[2]);
        if (dh <= (b.target.is_landmark ? 18.5 : 15.0) && p.mesh.position.y <= b.target.pos[1] + 6.5) {
          hit = true;
          b.target.delivered = true;
          b.beam.visible = false;
          b.ring.visible = false;
          b.gift.visible = false;
          b.deliveredBox.visible = true;
          this.deliveredCount += 1;
          this.combo += 1;
          this.comboTimer = 14.0;
          const pts = (b.target.is_landmark ? 250 : 100) * Math.min(4, this.combo);
          this.score += pts;
          this._tmpVec.set(b.target.pos[0], b.target.pos[1], b.target.pos[2]);
          this._spawnConfetti(this._tmpVec, b.target.is_landmark ? 36 : 22);
          if (onDelivered) onDelivered(b.target, pts, this.combo, this.deliveredCount, this.targets.length);
          if (this.deliveredCount >= this.targets.length && !this.victoryFired) {
            this.victoryFired = true;
            if (onVictory) onVictory(this.score);
          }
          break;
        }
      }

      // Bounce realistically off rooftops, bridges & sidewalks — or SPLASH & FLOAT bobbing on Dublin water!
      if (!hit && physics) {
        const wInfo = physics.getWaterInfo ? physics.getWaterInfo(p.mesh.position.x, p.mesh.position.z) : { inWater: false };
        if (wInfo.inWater && p.mesh.position.y <= wInfo.waterY + 1.0) {
          if (!p.inWater) {
            p.inWater = true;
            p.waterY = wInfo.waterY;
            p.flowX = wInfo.flowX || 0;
            p.flowZ = wInfo.flowZ || 0;
            p.life = Math.min(p.life, 3.6);
            p.vy = 0;
            p.vx *= 0.22;
            p.vz *= 0.22;
            p.rotSpeed.multiplyScalar(0.18);
            if (waterMgr) waterMgr.spawnSplash(p.mesh.position.x, wInfo.waterY, p.mesh.position.z, 0.95, false);
            if (onWaterSplash) onWaterSplash(wInfo);
          }
          p.mesh.position.y = p.waterY + 0.55 + Math.sin(p.life * 4.5 + p.mesh.position.x * 0.2) * 0.22;
          p.mesh.position.x += p.flowX * dt;
          p.mesh.position.z += p.flowZ * dt;
        } else {
          const surfY = physics.getLandingSurfaceY(p.mesh.position.x, p.mesh.position.z, 0.9, p.mesh.position.y + 1.2) + 1.1;
          if (p.mesh.position.y <= surfY) {
            p.mesh.position.y = surfY;
            if (p.bounces < 2 && p.vy < -3.0) {
              p.vy = -p.vy * 0.34;
              p.vx *= 0.62;
              p.vz *= 0.62;
              p.rotSpeed.multiplyScalar(0.6);
              p.bounces += 1;
            } else {
              p.vy = 0;
              p.vx *= Math.exp(-5.0 * dt);
              p.vz *= Math.exp(-5.0 * dt);
              p.rotSpeed.multiplyScalar(Math.exp(-5.0 * dt));
              p.life = Math.min(p.life, 1.8);
            }
          }
        }
      }

      if (hit || p.life <= 0 || p.mesh.position.y <= 1.0) {
        this.group.remove(p.mesh);
        this.fallingPresents.splice(i, 1);
      }
    }

    // Confetti particles
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      c.vy -= 22.0 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += dt * 7;
      c.mesh.rotation.y += dt * 9;
      if (c.life <= 0) {
        this.group.remove(c.mesh);
        this.confetti.splice(i, 1);
      }
    }

    // Cozy rising chimney smoke puffs from undelivered Dublin terraced houses (distance-culled >340m!)
    for (const s of this.smokePuffs) {
      const dSm = Math.hypot(santaPos.x - s.target.pos[0], santaPos.z - s.target.pos[2]);
      if (s.target.delivered || dSm > 340.0) {
        s.mesh.visible = false;
        continue;
      }
      s.mesh.visible = true;
      s.age += dt;
      if (s.age >= s.life) {
        s.age = 0;
        s.mesh.position.set(s.target.pos[0], s.target.pos[1] + 0.6, s.target.pos[2]);
      } else {
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += Math.sin(s.age * 1.6) * 0.45 * dt;
      }
      const f = s.age / s.life;
      const sc = 0.75 + f * 2.15;
      s.mesh.scale.set(sc * 2.1, sc * 1.8, 1);
      s.mat.opacity = 0.38 * (1.0 - f);
    }
  }
}
