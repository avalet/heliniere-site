// Articulated 3D Santa Claus, Crimson & Gold Sleigh, and 4 Galloping Reindeer (with glowing Rudolph!)
import * as THREE from 'three';

export class SantaSleigh {
  constructor(scene = null) {
    this.root = new THREE.Group();
    this.root.name = 'SantaSleigh';
    this.model = new THREE.Group();
    this.root.add(this.model);

    this.reindeer = [];
    this.waveTimer = 0;
    this.gallopPhase = 0;
    this.scene = scene;
    this.trailCount = 90;
    this.trailHead = 0;
    this.trailTimer = 0;
    this.trailAges = new Float32Array(this.trailCount);
    this._build();
    if (this.scene) this._buildTrail();
  }

  _buildTrail() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255, 245, 190, 1.0)');
    g.addColorStop(0.35, 'rgba(250, 204, 21, 0.72)');
    g.addColorStop(1.0, 'rgba(250, 204, 21, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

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
      size: 2.8,
      map: new THREE.CanvasTexture(c),
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.trailPoints = new THREE.Points(geo, mat);
    this.trailPoints.frustumCulled = false;
    this.scene.add(this.trailPoints);
  }

  _box(w, h, d, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    return m;
  }

  _build() {
    const red = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.34, metalness: 0.18 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.25, metalness: 0.85, emissive: 0x3b2a00, emissiveIntensity: 0.35 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xf5c7a9, roughness: 0.65 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.72 });
    const brown = new THREE.MeshStandardMaterial({ color: 0x7c4a2b, roughness: 0.78 });
    const lightBrown = new THREE.MeshStandardMaterial({ color: 0xa46c43, roughness: 0.82 });
    const sackMat = new THREE.MeshStandardMaterial({ color: 0x9c7248, roughness: 0.90 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd6c3a5, roughness: 0.72 });
    const rudolphNose = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1111, emissiveIntensity: 4.5, roughness: 0.15 });
    const giftMats = [
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.4 }),
    ];

    // Sleigh faces -Z local forward!
    const sleigh = new THREE.Group();
    this.model.add(sleigh);

    // Golden curved runners
    for (const sx of [-1.42, 1.42]) {
      sleigh.add(this._box(0.22, 0.22, 6.2, gold, sx, 0.15, 0.3));
      const frontCurl = this._box(0.22, 0.22, 1.65, gold, sx, 0.62, -3.25);
      frontCurl.rotation.x = 0.62;
      sleigh.add(frontCurl);
      for (const sz of [-1.7, 0.3, 2.2]) {
        sleigh.add(this._box(0.18, 0.82, 0.20, gold, sx, 0.62, sz));
      }
    }

    // Crimson & gold sleigh body
    sleigh.add(this._box(2.9, 1.05, 5.2, red, 0, 1.28, 0.2));
    sleigh.add(this._box(2.96, 0.18, 5.28, gold, 0, 1.85, 0.2));
    // High curved backrest & front dashboard
    const back = this._box(2.95, 1.85, 0.42, red, 0, 2.38, 2.65);
    back.rotation.x = -0.22;
    sleigh.add(back);
    sleigh.add(this._box(3.02, 0.24, 0.46, gold, 0, 3.30, 2.86));
    const dash = this._box(2.95, 1.35, 0.38, red, 0, 2.1, -2.25);
    dash.rotation.x = 0.28;
    sleigh.add(dash);
    sleigh.add(this._box(3.02, 0.22, 0.42, gold, 0, 2.75, -2.42));
    // Side walls
    for (const sx of [-1.35, 1.35]) {
      sleigh.add(this._box(0.22, 0.88, 4.9, red, sx, 2.15, 0.25));
      sleigh.add(this._box(0.26, 0.18, 5.0, gold, sx, 2.62, 0.25));
    }

    // Overflowing canvas toy sack & colorful gift boxes in rear
    const sack = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), sackMat);
    sack.position.set(-0.35, 2.35, 1.65);
    sack.scale.set(1.15, 1.0, 0.95);
    sack.castShadow = true;
    sleigh.add(sack);
    for (let i = 0; i < 4; i++) {
      const box = this._box(0.62, 0.56, 0.62, giftMats[i], -0.85 + i * 0.48, 3.05 + (i % 2) * 0.35, 1.5 + (i % 2) * 0.35);
      box.rotation.set(0.2 * i, 0.4 * i, 0.15);
      sleigh.add(box);
    }

    // Warm golden sleigh lantern light
    const sleighLight = new THREE.PointLight(0xffd27a, 18, 32, 1.5);
    sleighLight.position.set(0, 3.6, -1.2);
    sleigh.add(sleighLight);

    // Santa Claus
    const santa = new THREE.Group();
    santa.position.set(0.25, 1.85, -0.45);
    sleigh.add(santa);

    santa.add(this._box(1.42, 1.45, 1.15, red, 0, 0.85, 0));
    santa.add(this._box(1.48, 0.24, 1.20, dark, 0, 0.68, 0));
    santa.add(this._box(0.36, 0.32, 0.14, gold, 0, 0.68, -0.60));
    santa.add(this._box(1.46, 0.26, 1.18, white, 0, 1.48, 0));

    // Head, fluffy beard & red bobble hat
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), skin);
    head.position.set(0, 2.02, -0.05);
    santa.add(head);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 6), white);
    beard.position.set(0, 1.72, -0.34);
    beard.scale.set(1.05, 0.85, 0.72);
    santa.add(beard);
    // Hat
    santa.add(this._box(1.18, 0.26, 1.18, white, 0, 2.42, -0.05));
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.05, 10), red);
    hatCone.position.set(0, 2.92, 0.22);
    hatCone.rotation.x = 0.58;
    santa.add(hatCone);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 6), white);
    pom.position.set(0, 3.28, 0.68);
    santa.add(pom);

    // Santa's waving arm (cheers when dropping presents!)
    this.santaArm = new THREE.Group();
    this.santaArm.position.set(0.86, 1.32, 0);
    this.santaArm.add(this._box(0.42, 0.95, 0.42, red, 0.16, 0.32, 0));
    this.santaArm.add(this._box(0.46, 0.22, 0.46, white, 0.16, 0.76, 0));
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), dark);
    mitten.position.set(0.16, 0.92, 0);
    this.santaArm.add(mitten);
    santa.add(this.santaArm);

    // 4 Galloping Reindeer in 2x2 Formation
    const teamSpecs = [
      { x: -1.35, z: -6.8, isRudolph: false },
      { x:  1.35, z: -6.8, isRudolph: false },
      { x: -1.35, z: -11.4, isRudolph: false },
      { x:  1.35, z: -11.4, isRudolph: true }, // Front-right RUDOLPH!
    ];
    for (let i = 0; i < teamSpecs.length; i++) {
      const sp = teamSpecs[i];
      const deer = new THREE.Group();
      deer.position.set(sp.x, 1.25, sp.z);
      this.model.add(deer);

      deer.add(this._box(0.95, 0.95, 2.35, brown, 0, 0.55, 0));
      deer.add(this._box(0.75, 0.28, 1.95, lightBrown, 0, 0.08, 0));
      deer.add(this._box(0.55, 1.15, 0.65, brown, 0, 1.32, -1.05));
      deer.add(this._box(0.58, 0.58, 1.05, brown, 0, 1.85, -1.32));
      // Glowing collar harness
      deer.add(this._box(0.72, 0.24, 0.24, gold, 0, 1.18, -0.82));
      // Tail tuft
      deer.add(this._box(0.26, 0.34, 0.32, white, 0, 0.85, 1.22));
      // Antlers
      for (const sgn of [-1, 1]) {
        const ant = this._box(0.10, 0.85, 0.10, antlerMat, sgn * 0.28, 2.42, -1.10);
        ant.rotation.z = sgn * -0.45;
        deer.add(ant);
        const tine = this._box(0.08, 0.42, 0.08, antlerMat, sgn * 0.52, 2.65, -1.25);
        tine.rotation.x = -0.5;
        deer.add(tine);
      }
      // Rudolph's famous glowing red nose!
      if (sp.isRudolph) {
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), rudolphNose);
        nose.position.set(0, 1.86, -1.92);
        deer.add(nose);
        const nLight = new THREE.PointLight(0xff3333, 24, 34, 1.5);
        nLight.position.set(0, 1.9, -2.2);
        deer.add(nLight);
      } else {
        deer.add(this._box(0.20, 0.18, 0.16, dark, 0, 1.86, -1.88));
      }

      // 4 articulated galloping legs
      const legs = [];
      for (const [lx, lz] of [[-0.32, -0.8], [0.32, -0.8], [-0.32, 0.8], [0.32, 0.8]]) {
        const leg = new THREE.Group();
        leg.position.set(lx, 0.15, lz);
        leg.add(this._box(0.22, 1.15, 0.24, brown, 0, -0.52, 0));
        leg.add(this._box(0.24, 0.20, 0.28, dark, 0, -1.08, -0.04));
        deer.add(leg);
        legs.push(leg);
      }
      this.reindeer.push({ group: deer, legs, baseX: sp.x, baseY: 1.25, phaseOffset: i * 0.9 });
    }

    // Golden reins linking Santa sleigh to reindeer team
    const reinMat = new THREE.MeshBasicMaterial({ color: 0xf4c430 });
    for (const sx of [-1.25, 1.25]) {
      const len = 9.2;
      const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, len, 6), reinMat);
      rein.rotation.x = Math.PI / 2;
      rein.position.set(sx, 2.35, -7.0);
      this.model.add(rein);
    }
  }

  waveCheer() {
    this.waveTimer = 1.2;
  }

  update(dt, speed, bankAngle = 0, pitchAngle = 0) {
    this.gallopPhase += dt * (6.2 + speed * 0.14);

    // Smooth bank & pitch on sleigh + reindeer team
    this.model.rotation.z += (bankAngle - this.model.rotation.z) * Math.min(1, dt * 6.0);
    this.model.rotation.x += (pitchAngle - this.model.rotation.x) * Math.min(1, dt * 5.0);

    // Gentle magical floating bob
    this.model.position.y = Math.sin(this.gallopPhase * 0.45) * 0.35;

    // Reindeer galloping legs
    for (const d of this.reindeer) {
      const p = this.gallopPhase + d.phaseOffset;
      d.group.position.y = d.baseY + Math.sin(p) * 0.28;
      d.group.rotation.x = Math.cos(p) * 0.12;
      d.legs[0].rotation.x = Math.sin(p) * 0.72;
      d.legs[1].rotation.x = Math.sin(p + 0.35) * 0.72;
      d.legs[2].rotation.x = -Math.sin(p) * 0.72;
      d.legs[3].rotation.x = -Math.sin(p + 0.35) * 0.72;
    }

    // Santa cheerful arm wave
    if (this.waveTimer > 0) {
      this.waveTimer = Math.max(0, this.waveTimer - dt);
      this.santaArm.rotation.z = -0.35 + Math.sin(this.waveTimer * 18.0) * 0.45;
      this.santaArm.rotation.x = -0.25;
    } else {
      this.santaArm.rotation.z = Math.sin(this.gallopPhase * 0.4) * 0.12;
      this.santaArm.rotation.x = 0.25;
    }

    // Magical golden stardust sleigh trail behind left & right runners
    if (this.trailPoints) {
      this.trailPoints.visible = this.root.visible;
      if (this.root.visible) {
        this.root.updateMatrixWorld(true);
        this.trailTimer += dt;
        if (this.trailTimer >= 0.025) {
          this.trailTimer = 0;
          for (const sx of [-1.42, 1.42]) {
            const wp = new THREE.Vector3(sx, 0.22, 3.2).applyMatrix4(this.model.matrixWorld);
            const idx = this.trailHead;
            this.trailPos[idx * 3] = wp.x + (Math.random() - 0.5) * 0.35;
            this.trailPos[idx * 3 + 1] = wp.y + (Math.random() - 0.5) * 0.25;
            this.trailPos[idx * 3 + 2] = wp.z + (Math.random() - 0.5) * 0.35;
            this.trailAges[idx] = 0;
            this.trailHead = (this.trailHead + 1) % this.trailCount;
          }
        }
        for (let i = 0; i < this.trailCount; i++) {
          this.trailAges[i] += dt;
          const f = Math.max(0, 1.0 - this.trailAges[i] / 1.4);
          if (f > 0) this.trailPos[i * 3 + 1] -= dt * 0.85;
          this.trailCol[i * 3] = 1.0 * f;
          this.trailCol[i * 3 + 1] = (0.78 + 0.2 * f) * f;
          this.trailCol[i * 3 + 2] = 0.22 * f;
        }
        this.trailPoints.geometry.attributes.position.needsUpdate = true;
        this.trailPoints.geometry.attributes.color.needsUpdate = true;
      }
    }
  }
}
