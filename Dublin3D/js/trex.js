// Playable Articulated 3D Chrome T-Rex (~15.4m tall — exact 20x22 Chrome Offline Dino voxel silhouette!)
// Pure authentic Chrome Dino matte charcoal (#535353) with crisp white square pixel eyes — zero multi-color spikes!
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = 0.70; // 0.70m per voxel -> 22 rows = 15.4m tall, 20 cols = 14.0m nose-to-tail!
const COL_CENTER = 8.5;

// Convert 20x22 Chrome Dino sprite grid coords to local Three.js meters (facing -Z, feet at y = 0)
const gridZ = (col) => (COL_CENTER - col) * V;
const gridY = (row) => (21.5 - row) * V;

/** Create a voxel box spanning [c0..c1] (inclusive cols), [r0..r1] (inclusive rows), and width wVoxels centered at xCenter. */
function voxelBox(c0, c1, r0, r1, wVoxels, xCenter = 0, ox = 0, oy = 0, oz = 0) {
  const depth = (c1 - c0 + 1) * V;
  const height = (r1 - r0 + 1) * V;
  const width = wVoxels * V;
  const geo = new THREE.BoxGeometry(width, height, depth);
  const cx = xCenter * V - ox;
  const cy = gridY((r0 + r1) * 0.5) - oy;
  const cz = gridZ((c0 + c1) * 0.5) - oz;
  geo.translate(cx, cy, cz);
  return geo;
}

function makeMergedMesh(geos, mat) {
  const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
  if (geos.length > 1) for (const g of geos) g.dispose();
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export class GoogleTRex {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'ChromeTRex';
    this.skinMode = 'chrome';

    // Exact official Chrome offline T-Rex matte charcoal (#535353) + pure white square pixel eye (#ffffff)
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0x535353,
      roughness: 0.84,
      metalness: 0.04,
      flatShading: true,
    });
    // Slightly darker charcoal for recessed jaw underside / inner mouth shadow depth
    this.recessMat = new THREE.MeshStandardMaterial({
      color: 0x3b3b3b,
      roughness: 0.90,
      metalness: 0.02,
      flatShading: true,
    });
    this.eyeWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.22, // Crisp white square pixel readable day & night!
      roughness: 0.25,
      metalness: 0.0,
    });
    this.crownGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffa600,
      emissiveIntensity: 0.38,
      roughness: 0.22,
      metalness: 0.82,
      flatShading: true,
    });

    this._buildModel();

    // Animation state
    this.walkPhase = 0;
    this.prevStepSign = 1;
    this.idlePhase = 0;
    this.roarTimer = 0;
    this.slamBounce = 0;
  }

  _buildModel() {
    // Master upper body pivot (bobs cleanly during run cycle & landing squash)
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    // -----------------------------------------------------------------------
    // 1. TORSO, NECK & PELVIS (Exact 20x22 Chrome Dino rows 6..17, sculpted 3D width!)
    // -----------------------------------------------------------------------
    const torsoGeos = [
      // Neck (rows 6..8, cols 9..14) — 4.4V wide so head overhangs slightly in 3D!
      voxelBox(10, 14, 6, 7, 4.4),
      voxelBox(9, 13, 8, 8, 4.6),
      voxelBox(8, 13, 9, 9, 5.2),
      // Main stepped torso & hips (rows 10..17) — crisp volumetric 6V core + beveled outer steps!
      voxelBox(6, 13, 10, 10, 5.8),
      voxelBox(5, 13, 11, 11, 6.0),
      voxelBox(4, 13, 12, 13, 6.2),
      voxelBox(4, 12, 14, 15, 6.0),
      voxelBox(4, 11, 16, 16, 5.6),
      voxelBox(5, 10, 17, 17, 5.2),
      // Subtle stepped 3D side rib bevel so rear/3-4 silhouette feels richly voxel-sculpted!
      voxelBox(6, 12, 11, 15, 6.6),
    ];
    this.torsoMesh = makeMergedMesh(torsoGeos, this.bodyMat);
    this.bodyGroup.add(this.torsoMesh);

    // -----------------------------------------------------------------------
    // 2. ICONIC CHROME DINO BLOCKY HEAD + PURE WHITE SQUARE PIXEL EYES (rows 0..5, cols 10..19)
    // -----------------------------------------------------------------------
    const headPivotY = gridY(6.0);
    const headPivotZ = gridZ(12.2);
    this.head = new THREE.Group();
    this.head.position.set(0, headPivotY, headPivotZ);
    this.bodyGroup.add(this.head);

    const headGeos = [
      // Top stepped skull crown (row 0, cols 11..18) — slightly narrower 5.0V for crisp 3D bevel
      voxelBox(11, 18, 0, 0, 5.0, 0, 0, headPivotY, headPivotZ),
      // Main blocky head & snout (rows 1..5, cols 10..19) — clean flat 6.0V Chrome Dino sides
      voxelBox(10, 19, 1, 5, 6.0, 0, 0, headPivotY, headPivotZ),
    ];
    this.head.add(makeMergedMesh(headGeos, this.bodyMat));

    // EXACT 1x1 pure-white square Chrome Dino pixel eyes at (col 12, row 2) on BOTH sides of head!
    const eyeGeos = [
      voxelBox(12, 12, 2, 2, 0.14, -3.02, 0, headPivotY, headPivotZ),
      voxelBox(12, 12, 2, 2, 0.14, +3.02, 0, headPivotY, headPivotZ),
    ];
    const eyeMesh = makeMergedMesh(eyeGeos, this.eyeWhiteMat);
    eyeMesh.castShadow = false;
    this.head.add(eyeMesh);

    // Unlockable Golden Voxel Crown (awarded at Rank 5: King of Phoenix Park!)
    const crownGeos = [
      voxelBox(11.5, 16.5, -1, -1, 4.6, 0, 0, headPivotY, headPivotZ),
      voxelBox(11.5, 12.2, -2, -2, 4.6, 0, 0, headPivotY, headPivotZ),
      voxelBox(13.6, 14.4, -2.4, -2, 4.6, 0, 0, headPivotY, headPivotZ),
      voxelBox(15.8, 16.5, -2, -2, 4.6, 0, 0, headPivotY, headPivotZ),
    ];
    this.crownMesh = makeMergedMesh(crownGeos, this.crownGoldMat);
    this.crownMesh.visible = false;
    this.head.add(this.crownMesh);

    // -----------------------------------------------------------------------
    // 3. ARTICULATED PIXEL LOWER JAW (row 7, cols 14..17 — snaps open on Roar!)
    // -----------------------------------------------------------------------
    const jawPivotY = gridY(7.0);
    const jawPivotZ = gridZ(14.0);
    this.jaw = new THREE.Group();
    this.jaw.position.set(0, jawPivotY - headPivotY, jawPivotZ - headPivotZ);
    this.head.add(this.jaw);

    const jawGeos = [
      voxelBox(13.8, 17, 7, 7, 4.8, 0, 0, jawPivotY, jawPivotZ),
    ];
    this.jaw.add(makeMergedMesh(jawGeos, this.bodyMat));

    // -----------------------------------------------------------------------
    // 4. TINY ICONIC L-SHAPED CHROME DINO ARMS (rows 10..11, cols 14..15)
    // -----------------------------------------------------------------------
    const armPivotY = gridY(10.0);
    const armPivotZ = gridZ(13.6);
    const makeArm = (sgn) => {
      const arm = new THREE.Group();
      arm.position.set(sgn * 2.55 * V, armPivotY, armPivotZ);
      const aGeos = [
        // Horizontal forearm (row 10, cols 13.8..15)
        voxelBox(13.8, 15, 10, 10, 1.05, 0, 0, armPivotY, armPivotZ),
        // Iconic 1-pixel downward pixel hand hook (row 11, col 15)
        voxelBox(15, 15, 11, 11, 1.05, 0, 0, armPivotY, armPivotZ),
      ];
      arm.add(makeMergedMesh(aGeos, this.bodyMat));
      this.bodyGroup.add(arm);
      return arm;
    };
    this.leftArm = makeArm(-1);
    this.rightArm = makeArm(1);

    // -----------------------------------------------------------------------
    // 5. SCULPTED STEPPED UPTURNED PIXEL TAIL (cols 0..3, rows 8..16 — tapers 4.6V -> 2.0V!)
    // -----------------------------------------------------------------------
    const tailBaseY = gridY(13.5);
    const tailBaseZ = gridZ(4.0);
    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, tailBaseY, tailBaseZ);
    this.bodyGroup.add(this.tailBase);

    const tailBaseGeos = [
      voxelBox(3, 3.8, 12, 16, 4.6, 0, 0, tailBaseY, tailBaseZ),
      voxelBox(2, 2, 11, 15, 3.8, 0, 0, tailBaseY, tailBaseZ),
    ];
    this.tailBase.add(makeMergedMesh(tailBaseGeos, this.bodyMat));

    const tailTipY = gridY(12.0);
    const tailTipZ = gridZ(2.0);
    this.tailTip = new THREE.Group();
    this.tailTip.position.set(0, tailTipY - tailBaseY, tailTipZ - tailBaseZ);
    this.tailBase.add(this.tailTip);

    const tailTipGeos = [
      voxelBox(1, 1.8, 10, 14, 3.0, 0, 0, tailTipY, tailTipZ),
      // Iconic sharp upturned 1-column tail tip rising up to row 8!
      voxelBox(0, 0, 8, 13, 2.0, 0, 0, tailTipY, tailTipZ),
    ];
    this.tailTip.add(makeMergedMesh(tailTipGeos, this.bodyMat));
    this.tailSegs = [this.tailBase, this.tailTip];

    // -----------------------------------------------------------------------
    // 6. TWO ARTICULATED 3D CHROME DINO PIXEL LEGS & FLAT L-FEET (rows 17..21)
    //    Side-by-side at x = ±1.75V; exact stepped thigh -> 1V ankle -> 2V L-foot!
    // -----------------------------------------------------------------------
    const hipY = gridY(17.5);
    const hipZ = gridZ(7.5);
    const makeLeg = (sgn, idleColShift) => {
      const leg = new THREE.Group();
      leg.position.set(sgn * 1.75 * V, hipY, hipZ);
      // Build exact Chrome Dino stepped leg centered around col = 7.5 (bottom of foot rests cleanly at y = 0!)
      const legGeos = [
        // Upper stepped thigh (row 18: 3 cols wide -> 2.1m deep)
        voxelBox(6.5, 8.5, 17.5, 18, 2.1, 0, 0, hipY, hipZ),
        // Mid thigh/knee (row 19: 2 cols wide)
        voxelBox(6.5, 7.5, 19, 19, 1.9, 0, 0, hipY, hipZ),
        // Iconic slender 1-pixel ankle (row 20: 1 col wide)
        voxelBox(6.5, 6.5, 20, 20, 1.75, 0, 0, hipY, hipZ),
        // Iconic flat 2-pixel L-foot pointing forward -Z (row 21: 2 cols wide, bottom strictly at y = 0!)
        voxelBox(6.5, 7.8, 21, 21, 1.95, 0, 0, hipY, hipZ),
      ];
      leg.add(makeMergedMesh(legGeos, this.bodyMat));
      leg.userData.baseY = hipY;
      leg.userData.baseZ = hipZ;
      leg.userData.idleZ = hipZ + idleColShift * V;
      this.root.add(leg);
      return leg;
    };
    // Subtle idle stagger (+1.4V back -> col ~5, -2.3V forward -> col ~9.5) reproduces the exact 2-leg Chrome Dino side silhouette!
    this.leftLeg = makeLeg(-1, +1.4);
    this.rightLeg = makeLeg(1, -2.3);
  }

  triggerRoar() {
    this.roarTimer = 1.25;
  }

  triggerSlam() {
    this.slamBounce = 1.0;
  }

  setCrownVisible(vis) {
    if (this.crownMesh) this.crownMesh.visible = !!vis;
  }

  /**
   * Update crisp Chrome Dino pixel animation. Returns true when a foot stomps the ground.
   */
  update(dt, speed, sprinting, grounded) {
    this.idlePhase += dt;
    let stepped = false;

    const moving = grounded && speed > 0.8;
    const freq = sprinting ? 11.0 : 6.8;

    if (moving) {
      this.walkPhase += dt * freq;
      const s = Math.sin(this.walkPhase);
      if ((s >= 0 && this.prevStepSign < 0) || (s < 0 && this.prevStepSign >= 0)) {
        stepped = true;
      }
      this.prevStepSign = s;

      // Iconic snappy Chrome Dino alternating leg pump + crisp vertical foot lift!
      const stride = sprinting ? 0.56 : 0.38;
      const liftH = sprinting ? 1.55 : 0.95;
      this.leftLeg.position.z = this.leftLeg.userData.baseZ - s * 1.15;
      this.leftLeg.position.y = this.leftLeg.userData.baseY + Math.max(0, s) * liftH;
      this.leftLeg.rotation.x = s * stride;

      this.rightLeg.position.z = this.rightLeg.userData.baseZ + s * 1.15;
      this.rightLeg.position.y = this.rightLeg.userData.baseY + Math.max(0, -s) * liftH;
      this.rightLeg.rotation.x = -s * stride;

      this.bodyGroup.position.y = Math.abs(Math.cos(this.walkPhase)) * (sprinting ? 0.62 : 0.34);
      this.bodyGroup.rotation.x = sprinting ? 0.12 : 0.05;
      this.leftArm.rotation.x = Math.sin(this.walkPhase + 0.4) * 0.28;
      this.rightArm.rotation.x = -Math.sin(this.walkPhase + 0.4) * 0.28;
    } else if (!grounded) {
      // Classic Chrome Dino cactus-jump tuck!
      this.leftLeg.position.z = this.leftLeg.userData.idleZ;
      this.rightLeg.position.z = this.rightLeg.userData.idleZ;
      this.leftLeg.position.y = this.leftLeg.userData.baseY + 0.65;
      this.rightLeg.position.y = this.rightLeg.userData.baseY + 0.65;
      this.leftLeg.rotation.x = -0.18;
      this.rightLeg.rotation.x = 0.14;
      this.bodyGroup.position.y = 0.25;
      this.bodyGroup.rotation.x = 0.06;
    } else {
      // Iconic Chrome Dino standing pose (matches the reference PNG silhouette!)
      const lerpK = Math.min(1, dt * 10.0);
      this.leftLeg.position.z += (this.leftLeg.userData.idleZ - this.leftLeg.position.z) * lerpK;
      this.rightLeg.position.z += (this.rightLeg.userData.idleZ - this.rightLeg.position.z) * lerpK;
      this.leftLeg.position.y += (this.leftLeg.userData.baseY - this.leftLeg.position.y) * lerpK;
      this.rightLeg.position.y += (this.rightLeg.userData.baseY - this.rightLeg.position.y) * lerpK;
      this.leftLeg.rotation.x *= 0.84;
      this.rightLeg.rotation.x *= 0.84;
      this.bodyGroup.position.y = Math.sin(this.idlePhase * 2.1) * 0.12;
      this.bodyGroup.rotation.x = Math.sin(this.idlePhase * 2.1) * 0.015;
      this.leftArm.rotation.x = Math.sin(this.idlePhase * 2.4) * 0.08;
      this.rightArm.rotation.x = -Math.sin(this.idlePhase * 2.4) * 0.08;
    }

    // Landing squash-bounce
    if (this.slamBounce > 0) {
      this.slamBounce = Math.max(0, this.slamBounce - dt * 3.4);
      this.bodyGroup.position.y -= Math.sin(this.slamBounce * Math.PI) * 1.05;
    }

    // Crisp wagging voxel tail
    const tailAmp = moving ? (sprinting ? 0.20 : 0.13) : 0.05;
    const tailFreq = moving ? this.walkPhase : this.idlePhase * 1.5;
    this.tailBase.rotation.y = Math.sin(tailFreq) * tailAmp;
    this.tailTip.rotation.y = Math.sin(tailFreq - 0.65) * tailAmp * 1.25;

    // Mighty roar & articulating Chrome Dino pixel jaw
    if (this.roarTimer > 0) {
      this.roarTimer = Math.max(0, this.roarTimer - dt);
      const rEnv = Math.sin(Math.min(1, this.roarTimer / 1.25) * Math.PI);
      this.head.rotation.x = -0.24 * rEnv + Math.sin(this.roarTimer * 28.0) * 0.04;
      this.head.rotation.y = Math.sin(this.roarTimer * 18.0) * 0.10 * rEnv;
      this.jaw.rotation.x = 0.44 * rEnv;
    } else {
      this.head.rotation.x *= 0.85;
      this.head.rotation.y = Math.sin(this.idlePhase * 0.8) * 0.05;
      this.jaw.rotation.x = Math.abs(Math.sin(this.idlePhase * 1.3)) * 0.03;
    }

    return stepped;
  }
}
