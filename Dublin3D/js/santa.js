// Rigged 3D Photorealistic Santa Claus, Carved Gold Sleigh & Animated Holly-Wreathed Reindeer
// Loads the existing rigged GLB (santa_claus_sleigh_3d.glb) directly with full AnimationMixer playback!
import * as THREE from 'three';

const SLEIGH_SCALE = 2.65; // ~12.3m nose-to-runner hero presence over 8.2km Dublin!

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

    // Golden stardust magic wake trail behind bronze sleigh runners
    this.trailCount = 96;
    this.trailHead = 0;
    this.trailTimer = 0;
    this.trailAges = new Float32Array(this.trailCount);

    this._buildLights();
    if (this.scene) this._buildTrail();
  }

  _buildLights() {
    // Warm golden sleigh lantern casting festive glow onto Santa's face, gold sleigh & Dublin rooftops below!
    this.sleighLight = new THREE.PointLight(0xffd685, 24, 38, 1.4);
    this.sleighLight.position.set(0, 4.2, 1.2);
    this.model.add(this.sleighLight);

    // Subtle warm crimson Rudolph nose beacon & soft front beam ahead of the reindeer!
    const noseGlowGeo = new THREE.SphereGeometry(0.18, 10, 8);
    const noseGlowMat = new THREE.MeshBasicMaterial({
      color: 0xff3b30,
      transparent: true,
      opacity: 0.92,
    });
    this.noseMesh = new THREE.Mesh(noseGlowGeo, noseGlowMat);
    // In GLB: reindeer snout tip is at local (0, 1.46, +2.68) -> rotated Math.PI around Y & scaled 2.65x -> (0, 3.87, -7.10)
    this.noseMesh.position.set(0, 3.82, -7.06);
    this.model.add(this.noseMesh);

    this.noseLight = new THREE.PointLight(0xff4238, 18, 28, 1.5);
    this.noseLight.position.set(0, 3.85, -7.45);
    this.model.add(this.noseLight);
  }

  /**
   * Load the existing rigged 3D Santa Claus & Reindeer Sleigh GLB directly!
   */
  loadModel(loader, url = './assets/models/santa_claus_sleigh_3d.glb', maxAnisotropy = 8) {
    return new Promise((resolve) => {
      loader.load(
        url,
        (gltf) => {
          const rig = gltf.scene;
          // In GLB, reindeer faces +Z and sleigh rear is at -Z; Dublin flight forward is -Z -> rotate PI around Y!
          rig.rotation.y = Math.PI;
          rig.scale.setScalar(SLEIGH_SCALE);
          rig.position.set(0, 0.0, 0.8);

          rig.traverse((child) => {
            if (!child.isMesh) return;
            child.castShadow = true;
            child.receiveShadow = true;
            // SkinnedMesh bounds stay at rest pose in Three.js -> disable frustum culling so Santa/reindeer never flicker!
            child.frustumCulled = false;
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const m of mats) {
              if (!m) continue;
              if ('envMapIntensity' in m) m.envMapIntensity = 1.25;
              // Enhance PBR texture clarity on Santa's face, gold brocade sleigh & reindeer fur
              for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
                if (m[k]) m[k].anisotropy = maxAnisotropy;
              }
              // Keep Santa's sculpted face & suit clearly legible even on Christmas Eve Night!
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

          // Play BOTH built-in skeletal animations: Reindeer_ArmatureAction + SantaClaus_ArmatureAction!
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
    // Delicate 4-point star-glint sprite (replaces clumped yellow headlight blobs!)
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 22);
    g.addColorStop(0.0, 'rgba(255, 248, 220, 0.95)');
    g.addColorStop(0.28, 'rgba(250, 212, 92, 0.45)');
    g.addColorStop(1.0, 'rgba(250, 190, 40, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    // Crisp soft diamond cross flare
    ctx.fillStyle = 'rgba(255, 252, 232, 0.55)';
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
      size: 1.08,
      map: new THREE.CanvasTexture(c),
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.trailPoints = new THREE.Points(geo, mat);
    this.trailPoints.frustumCulled = false;
    this.scene.add(this.trailPoints);
  }

  waveCheer() {
    this.waveTimer = 1.25;
  }

  update(dt, speed, bankAngle = 0, pitchAngle = 0) {
    this.bobPhase += dt * (4.2 + speed * 0.10);

    // Advance rigged Santa & Reindeer skeletal animations smoothly scaled by flight speed!
    if (this.mixer) {
      const animRate = this.waveTimer > 0
        ? 1.65
        : Math.min(2.1, 0.58 + speed * 0.032);
      this.mixer.update(dt * animRate);
    }

    // Smooth banking, pitching & festive cheer hop!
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

    // Gentle Rudolph nose pulse
    if (this.noseLight) {
      this.noseLight.intensity = 15 + Math.sin(this.bobPhase * 2.2) * 4.5;
    }

    // Delicate golden stardust wake (gated on movement so hovering never stacks blobs!)
    if (this.trailPoints) {
      this.trailPoints.visible = this.root.visible;
      if (this.root.visible) {
        this.root.updateMatrixWorld(true);
        this.trailTimer += dt;
        const spawnEvery = speed > 4.0 ? 0.038 : 0.19;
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
          const f = Math.max(0, 1.0 - this.trailAges[i] / 1.15);
          const br = f * f * 0.62;
          const o = i * 3;
          if (f > 0) this.trailPos[o + 1] -= dt * 0.55;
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
