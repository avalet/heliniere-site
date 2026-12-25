// Playable Articulated Giant Google T-Rex (~15.5m tall Chrome Dino / Stan T-Rex)
import * as THREE from 'three';

const GOOGLE_COLORS = [0x4285f4, 0xea4335, 0xfbbc05, 0x34a853]; // Blue, Red, Yellow, Green

export class GoogleTRex {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'GoogleTRex';
    this.skinMode = 'google'; // 'google' | 'chrome'

    // Materials (mutated dynamically on theme toggle)
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0x3f4e4a,
      roughness: 0.62,
      metalness: 0.08,
      flatShading: true,
    });
    this.bellyMat = new THREE.MeshStandardMaterial({
      color: 0x8ea094,
      roughness: 0.72,
      flatShading: true,
    });
    this.clawMat = new THREE.MeshStandardMaterial({
      color: 0xe6e2d3,
      roughness: 0.35,
      flatShading: true,
    });
    this.eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    this.pupilMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.15 });
    this.mouthMat = new THREE.MeshStandardMaterial({ color: 0x8e2f32, roughness: 0.7 });
    this.spikeMats = GOOGLE_COLORS.map((c) => new THREE.MeshStandardMaterial({
      color: c,
      roughness: 0.32,
      metalness: 0.15,
      flatShading: true,
    }));

    this.gTagMats = [];
    this._buildModel();

    // Animation state
    this.walkPhase = 0;
    this.prevStepSign = 1;
    this.idlePhase = 0;
    this.roarTimer = 0;
    this.slamBounce = 0;
  }

  _box(w, h, d, mat, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  _buildModel() {
    // Pelvis sits ~7.2m above feet (T-Rex faces -Z local forward!)
    this.pelvis = new THREE.Group();
    this.pelvis.position.set(0, 7.2, 0);
    this.root.add(this.pelvis);

    this.pelvis.add(this._box(3.8, 3.2, 4.4, this.bodyMat, 0, 0.2, 0));
    this.pelvis.add(this._box(2.8, 1.0, 3.8, this.bellyMat, 0, -1.0, -0.1));

    // Torso (tilted forward slightly like classic running Chrome Dino)
    this.torso = new THREE.Group();
    this.torso.position.set(0, 1.2, -1.6);
    this.pelvis.add(this.torso);

    this.torso.add(this._box(3.6, 3.8, 5.0, this.bodyMat, 0, 1.6, -1.9));
    this.torso.add(this._box(2.8, 2.2, 4.2, this.bellyMat, 0, 0.4, -2.0));

    // Google-colored dorsal ridge spikes along torso
    const torsoSpikes = [
      { z: -0.2, y: 3.7, h: 1.05, c: 0 },
      { z: -1.4, y: 3.85, h: 1.2, c: 1 },
      { z: -2.6, y: 3.85, h: 1.15, c: 2 },
      { z: -3.7, y: 3.7, h: 0.95, c: 3 },
    ];
    for (const s of torsoSpikes) {
      const sp = this._box(0.72, s.h, 0.72, this.spikeMats[s.c], 0, s.y, s.z);
      sp.rotation.x = 0.22;
      this.torso.add(sp);
    }

    // Neck + Iconic Google Chrome Dino Boxy-Sculpted Head
    this.neck = new THREE.Group();
    this.neck.position.set(0, 2.8, -3.7);
    this.torso.add(this.neck);

    this.neck.add(this._box(2.5, 3.4, 2.6, this.bodyMat, 0, 1.6, -0.6));
    this.neck.add(this._box(1.9, 2.8, 1.4, this.bellyMat, 0, 1.5, -1.4));

    // Sleek 4-color Google collar band around neck
    const collarBar = new THREE.Group();
    collarBar.position.set(0, 1.4, -0.6);
    for (let i = 0; i < 4; i++) {
      const seg = this._box(0.68, 0.34, 2.82, this.spikeMats[i], -1.02 + i * 0.68, 0, 0);
      this.gTagMats.push(seg);
      collarBar.add(seg);
    }
    this.neck.add(collarBar);

    this.head = new THREE.Group();
    this.head.position.set(0, 3.2, -0.9);
    this.neck.add(this.head);

    // Upper skull & Chrome-Dino boxy snout
    this.head.add(this._box(3.3, 2.7, 3.8, this.bodyMat, 0, 0.9, -1.0));
    this.head.add(this._box(2.7, 1.7, 3.4, this.bodyMat, 0, 0.5, -3.8));
    // Brow ridges
    this.head.add(this._box(0.75, 0.6, 2.0, this.bodyMat, -1.35, 2.15, -1.8));
    this.head.add(this._box(0.75, 0.6, 2.0, this.bodyMat, 1.35, 2.15, -1.8));
    // Nostril bumps
    this.head.add(this._box(0.42, 0.32, 0.42, this.pupilMat, -0.78, 1.25, -4.9));
    this.head.add(this._box(0.42, 0.32, 0.42, this.pupilMat, 0.78, 1.25, -4.9));
    // Head crown spikes
    this.head.add(this._box(0.62, 0.75, 0.72, this.spikeMats[0], 0, 2.45, 0.1));
    this.head.add(this._box(0.54, 0.62, 0.62, this.spikeMats[1], 0, 2.38, -0.8));

    // Expressive eyes
    for (const sgn of [-1, 1]) {
      const eye = this._box(0.28, 0.72, 0.72, this.eyeWhiteMat, sgn * 1.62, 1.35, -1.85);
      const pupil = this._box(0.32, 0.44, 0.42, this.pupilMat, sgn * 1.66, 1.35, -2.02);
      this.head.add(eye, pupil);
    }

    // Mouth interior + upper gleaming teeth
    this.head.add(this._box(2.1, 0.25, 3.2, this.mouthMat, 0, -0.35, -3.5));
    for (let i = 0; i < 4; i++) {
      const tz = -2.4 - i * 0.85;
      this.head.add(this._box(0.26, 0.56, 0.32, this.clawMat, -1.05, -0.52, tz));
      this.head.add(this._box(0.26, 0.56, 0.32, this.clawMat, 1.05, -0.52, tz));
    }

    // Articulated lower jaw
    this.jaw = new THREE.Group();
    this.jaw.position.set(0, -0.3, -1.2);
    this.head.add(this.jaw);
    this.jaw.add(this._box(2.5, 0.95, 4.1, this.bellyMat, 0, -0.45, -2.0));
    this.jaw.add(this._box(1.9, 0.24, 3.2, this.mouthMat, 0, 0.02, -2.1));
    for (let i = 0; i < 4; i++) {
      const tz = -1.2 - i * 0.82;
      this.jaw.add(this._box(0.24, 0.48, 0.28, this.clawMat, -0.92, 0.22, tz));
      this.jaw.add(this._box(0.24, 0.48, 0.28, this.clawMat, 0.92, 0.22, tz));
    }

    // Classic tiny T-Rex arms
    const makeArm = (sgn) => {
      const arm = new THREE.Group();
      arm.position.set(sgn * 1.95, 0.6, -3.3);
      arm.add(this._box(0.75, 1.4, 0.75, this.bodyMat, 0, -0.5, -0.25));
      arm.add(this._box(0.65, 0.65, 1.35, this.bodyMat, 0, -1.0, -0.95));
      arm.add(this._box(0.22, 0.38, 0.55, this.clawMat, -0.18, -1.12, -1.75));
      arm.add(this._box(0.22, 0.38, 0.55, this.clawMat, 0.18, -1.12, -1.75));
      this.torso.add(arm);
      return arm;
    };
    this.leftArm = makeArm(-1);
    this.rightArm = makeArm(1);

    // Articulated 4-segment counter-balance tail (+Z backward)
    this.tailSegs = [];
    let parent = this.pelvis;
    const specs = [
      { w: 3.0, h: 2.6, d: 3.6, oz: 2.0, oy: 0.2, spike: 2 },
      { w: 2.3, h: 2.0, d: 3.4, oz: 3.3, oy: 0.15, spike: 3 },
      { w: 1.6, h: 1.45, d: 3.2, oz: 3.0, oy: 0.1, spike: 0 },
      { w: 1.0, h: 0.95, d: 2.8, oz: 2.8, oy: 0.05, spike: 1 },
    ];
    for (const s of specs) {
      const seg = new THREE.Group();
      seg.position.set(0, s.oy, s.oz);
      parent.add(seg);
      seg.add(this._box(s.w, s.h, s.d, this.bodyMat, 0, 0, s.d * 0.42));
      seg.add(this._box(s.w * 0.72, s.h * 0.32, s.d * 0.85, this.bellyMat, 0, -s.h * 0.42, s.d * 0.42));
      seg.add(this._box(0.45, 0.72, 0.55, this.spikeMats[s.spike], 0, s.h * 0.62, s.d * 0.42));
      this.tailSegs.push(seg);
      parent = seg;
    }

    // Articulated powerful hind legs
    const makeLeg = (sgn) => {
      const hip = new THREE.Group();
      hip.position.set(sgn * 1.95, -0.3, 0.15);
      this.pelvis.add(hip);

      // Muscular thigh
      hip.add(this._box(1.55, 3.6, 2.5, this.bodyMat, 0, -1.6, 0.2));

      const shin = new THREE.Group();
      shin.position.set(0, -3.2, 0.4);
      hip.add(shin);
      shin.add(this._box(1.15, 3.4, 1.45, this.bodyMat, 0, -1.55, 0.1));

      // Big 3-clawed stomping foot
      const foot = new THREE.Group();
      foot.position.set(0, -3.45, -0.15);
      shin.add(foot);
      foot.add(this._box(1.85, 0.75, 2.6, this.bodyMat, 0, 0.22, -0.45));
      for (const tx of [-0.62, 0.0, 0.62]) {
        foot.add(this._box(0.42, 0.45, 0.95, this.clawMat, tx, 0.14, -2.0));
      }
      return { hip, shin, foot };
    };
    this.leftLeg = makeLeg(-1);
    this.rightLeg = makeLeg(1);
  }

  toggleSkin() {
    this.skinMode = this.skinMode === 'google' ? 'chrome' : 'google';
    if (this.skinMode === 'chrome') {
      // Classic Google Chrome Dino monochrome slate charcoal!
      this.bodyMat.color.setHex(0x535353);
      this.bellyMat.color.setHex(0x6e6e6e);
      this.spikeMats.forEach((m) => m.color.setHex(0x3a3a3a));
      this.gTagMats.forEach((mesh) => { mesh.visible = false; });
    } else {
      // Vibrant Google T-Rex!
      this.bodyMat.color.setHex(0x3f4e4a);
      this.bellyMat.color.setHex(0x8ea094);
      this.spikeMats.forEach((m, i) => m.color.setHex(GOOGLE_COLORS[i]));
      this.gTagMats.forEach((mesh) => { mesh.visible = true; });
    }
    return this.skinMode;
  }

  triggerRoar() {
    this.roarTimer = 1.25;
  }

  triggerSlam() {
    this.slamBounce = 1.0;
  }

  /**
   * Update articulated animation. Returns true when a foot impacts the ground.
   */
  update(dt, speed, sprinting, grounded) {
    this.idlePhase += dt;
    let stepped = false;

    const moving = grounded && speed > 0.8;
    const freq = sprinting ? 9.2 : 5.6;

    if (moving) {
      this.walkPhase += dt * freq;
      const s = Math.sin(this.walkPhase);
      if ((s >= 0 && this.prevStepSign < 0) || (s < 0 && this.prevStepSign >= 0)) {
        stepped = true;
      }
      this.prevStepSign = s;

      const stride = sprinting ? 0.62 : 0.44;
      this.leftLeg.hip.rotation.x = s * stride;
      this.leftLeg.shin.rotation.x = Math.max(0, -s) * 0.45;
      this.rightLeg.hip.rotation.x = -s * stride;
      this.rightLeg.shin.rotation.x = Math.max(0, s) * 0.45;

      this.pelvis.position.y = 7.2 + Math.abs(Math.cos(this.walkPhase)) * (sprinting ? 0.65 : 0.35);
      this.torso.rotation.x = sprinting ? 0.24 : 0.12;
      this.leftArm.rotation.x = Math.sin(this.walkPhase + 0.5) * 0.25;
      this.rightArm.rotation.x = -Math.sin(this.walkPhase + 0.5) * 0.25;
    } else if (!grounded) {
      // Airborne leap pose
      this.leftLeg.hip.rotation.x = -0.35;
      this.leftLeg.shin.rotation.x = 0.55;
      this.rightLeg.hip.rotation.x = 0.25;
      this.rightLeg.shin.rotation.x = 0.35;
      this.torso.rotation.x = 0.18;
    } else {
      // Subtle breathing idle
      this.leftLeg.hip.rotation.x *= 0.85;
      this.leftLeg.shin.rotation.x *= 0.85;
      this.rightLeg.hip.rotation.x *= 0.85;
      this.rightLeg.shin.rotation.x *= 0.85;
      this.pelvis.position.y = 7.2 + Math.sin(this.idlePhase * 1.9) * 0.14;
      this.torso.rotation.x = 0.04 + Math.sin(this.idlePhase * 1.9) * 0.03;
      this.leftArm.rotation.x = Math.sin(this.idlePhase * 2.2) * 0.08;
      this.rightArm.rotation.x = -Math.sin(this.idlePhase * 2.2) * 0.08;
    }

    // Landing squash-bounce
    if (this.slamBounce > 0) {
      this.slamBounce = Math.max(0, this.slamBounce - dt * 3.2);
      this.pelvis.position.y -= Math.sin(this.slamBounce * Math.PI) * 1.1;
    }

    // Swishing tail counter-balance
    const tailAmp = moving ? (sprinting ? 0.24 : 0.16) : 0.08;
    const tailFreq = moving ? this.walkPhase : this.idlePhase * 1.4;
    for (let i = 0; i < this.tailSegs.length; i++) {
      this.tailSegs[i].rotation.y = Math.sin(tailFreq - i * 0.55) * tailAmp * (1 + i * 0.22);
      this.tailSegs[i].rotation.x = Math.cos(tailFreq * 0.5 - i * 0.4) * 0.03;
    }

    // Mighty roar & snapping jaw
    if (this.roarTimer > 0) {
      this.roarTimer = Math.max(0, this.roarTimer - dt);
      const rEnv = Math.sin(Math.min(1, this.roarTimer / 1.25) * Math.PI);
      this.neck.rotation.x = -0.32 * rEnv;
      this.head.rotation.x = -0.22 * rEnv + Math.sin(this.roarTimer * 28.0) * 0.045;
      this.head.rotation.y = Math.sin(this.roarTimer * 18.0) * 0.12 * rEnv;
      this.jaw.rotation.x = 0.52 * rEnv;
    } else {
      this.neck.rotation.x *= 0.86;
      this.head.rotation.x *= 0.86;
      this.head.rotation.y = Math.sin(this.idlePhase * 0.7) * 0.06;
      this.jaw.rotation.x = 0.06 + Math.abs(Math.sin(this.idlePhase * 1.2)) * 0.05;
    }

    return stepped;
  }
}
