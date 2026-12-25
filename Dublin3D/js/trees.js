// Instanced Breakable Physics Trees for Dublin 3D (v13):
// - Renders ALL ~2,800 real Dublin street & park trees using ONLY 3 InstancedMesh draw calls!
// - When Giant T-Rex, low-flying Santa Sleigh, or sprinting Walker crashes through a tree:
//   * Tree snaps cleanly off its base, leaving a splintered wooden stump
//   * Topples & tumbles away along the actor's exact impact momentum vector with gravity + bounce
//   * Bursts into swirling foliage leaf & wood-chip particles + plays wood-crack SFX!

import * as THREE from 'three';

const TREE_CELL = 45.0;
const LEAF_PALETTE = [0x2b5e22, 0x3a7028, 0x4d7c2c, 0x6b5a24];

export class BreakableTreeManager {
  constructor(scene, treesData, groundY = 4.68) {
    this.scene = scene;
    this.groundY = groundY;
    this.trees = [];
    this.grid = new Map();
    this.falling = [];
    this.particles = [];
    this.brokenCount = 0;

    this.group = new THREE.Group();
    this.group.name = 'BreakableDublinTrees';
    this.scene.add(this.group);

    this._dummy = new THREE.Object3D();
    this._zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

    this._initInstancedTrees(treesData || []);
  }

  _initInstancedTrees(raw) {
    const n = raw.length;
    if (n === 0) return;

    this._trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.0, 7);
    this._trunkGeo.translate(0, 0.5, 0);
    this._crownGeo = new THREE.DodecahedronGeometry(1.0, 1);
    this._stumpGeo = new THREE.CylinderGeometry(0.19, 0.27, 0.72, 7);
    this._stumpGeo.translate(0, 0.36, 0);
    this._leafPartGeo = new THREE.BoxGeometry(0.32, 0.22, 0.08);

    this._barkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 });
    this._stumpMat = new THREE.MeshStandardMaterial({ color: 0x8a643d, roughness: 0.88 });
    this._crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });
    this._leafPartMats = LEAF_PALETTE.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.80, side: THREE.DoubleSide }));

    this.trunkMesh = new THREE.InstancedMesh(this._trunkGeo, this._barkMat, n);
    this.crown1Mesh = new THREE.InstancedMesh(this._crownGeo, this._crownMat, n);
    this.crown2Mesh = new THREE.InstancedMesh(this._crownGeo, this._crownMat, n);
    this.trunkMesh.castShadow = false;
    this.trunkMesh.receiveShadow = true;
    this.crown1Mesh.castShadow = false;
    this.crown1Mesh.receiveShadow = true;
    this.crown2Mesh.castShadow = false;
    this.crown2Mesh.receiveShadow = true;

    const cTmp = new THREE.Color();
    for (let i = 0; i < n; i++) {
      // [x, z, height, crownRadius, colorIdx]
      const [x, z, h, cr, ci] = raw[i];
      const baseY = this.groundY;
      const trunkH = h * 0.56;
      const colHex = LEAF_PALETTE[(ci || 0) % LEAF_PALETTE.length];
      const ang = (i * 1.618) % (Math.PI * 2);

      // Trunk instance
      this._dummy.position.set(x, baseY, z);
      this._dummy.rotation.set(0, ang, 0);
      this._dummy.scale.set(h * 0.13, trunkH, h * 0.13);
      this._dummy.updateMatrix();
      this.trunkMesh.setMatrixAt(i, this._dummy.matrix);

      // Primary crown instance
      this._dummy.position.set(x, baseY + h * 0.68, z);
      this._dummy.rotation.set(0.2, ang, 0.15);
      this._dummy.scale.set(cr, cr * 0.92, cr);
      this._dummy.updateMatrix();
      this.crown1Mesh.setMatrixAt(i, this._dummy.matrix);
      cTmp.setHex(colHex);
      this.crown1Mesh.setColorAt(i, cTmp);

      // Secondary offset foliage tuft
      this._dummy.position.set(x + Math.cos(ang) * cr * 0.36, baseY + h * 0.58, z + Math.sin(ang) * cr * 0.36);
      this._dummy.rotation.set(-0.2, ang + 1.1, 0.25);
      this._dummy.scale.set(cr * 0.72, cr * 0.68, cr * 0.72);
      this._dummy.updateMatrix();
      this.crown2Mesh.setMatrixAt(i, this._dummy.matrix);
      cTmp.setHex(colHex).offsetHSL(0.01, 0.02, 0.04);
      this.crown2Mesh.setColorAt(i, cTmp);

      const rec = { idx: i, x, z, h, cr, colIdx: (ci || 0) % LEAF_PALETTE.length, broken: false };
      this.trees.push(rec);

      const gx = Math.floor(x / TREE_CELL);
      const gz = Math.floor(z / TREE_CELL);
      const key = `${gx},${gz}`;
      let list = this.grid.get(key);
      if (!list) { list = []; this.grid.set(key, list); }
      list.push(rec);
    }

    this.trunkMesh.instanceMatrix.needsUpdate = true;
    this.crown1Mesh.instanceMatrix.needsUpdate = true;
    this.crown2Mesh.instanceMatrix.needsUpdate = true;
    if (this.crown1Mesh.instanceColor) this.crown1Mesh.instanceColor.needsUpdate = true;
    if (this.crown2Mesh.instanceColor) this.crown2Mesh.instanceColor.needsUpdate = true;

    this.group.add(this.trunkMesh, this.crown1Mesh, this.crown2Mesh);
  }

  _spawnFallingTree(rec, dirX, dirZ, impactSpeed) {
    // 1. Leave a crisp broken wooden stump on the sidewalk
    const stump = new THREE.Mesh(this._stumpGeo, this._stumpMat);
    stump.position.set(rec.x, this.groundY, rec.z);
    stump.scale.set(rec.h * 0.14, 1.0, rec.h * 0.14);
    this.group.add(stump);

    // 2. Active tumbling physics tree pivoted at snap point!
    const pivot = new THREE.Group();
    pivot.position.set(rec.x, this.groundY + 0.65, rec.z);

    const tr = new THREE.Mesh(this._trunkGeo, this._barkMat);
    tr.scale.set(rec.h * 0.13, rec.h * 0.48, rec.h * 0.13);
    pivot.add(tr);

    const cMat = this._leafPartMats[rec.colIdx];
    const c1 = new THREE.Mesh(this._crownGeo, cMat);
    c1.position.y = rec.h * 0.56;
    c1.scale.set(rec.cr, rec.cr * 0.90, rec.cr);
    pivot.add(c1);

    const c2 = new THREE.Mesh(this._crownGeo, cMat);
    c2.position.set(rec.cr * 0.34, rec.h * 0.46, 0.1);
    c2.scale.set(rec.cr * 0.70, rec.cr * 0.66, rec.cr * 0.70);
    pivot.add(c2);

    this.group.add(pivot);

    // Compute horizontal fall axis perpendicular to impact direction (dirX, dirZ)
    const ln = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / ln, uz = dirZ / ln;
    const fallAxis = new THREE.Vector3(-uz, 0, ux).normalize();
    const kick = Math.max(4.5, Math.min(22.0, impactSpeed * 0.75 + 4.5));

    this.falling.push({
      pivot,
      stump,
      fallAxis,
      angle: 0.05,
      angVel: 1.4 + Math.min(3.5, impactSpeed * 0.12),
      vx: ux * kick,
      vy: 1.8 + Math.min(4.5, impactSpeed * 0.12),
      vz: uz * kick,
      bounced: false,
      life: 16.0,
    });

    // Limit active dynamic falling trees to 32 for constant 60fps
    if (this.falling.length > 32) {
      const old = this.falling.shift();
      this.group.remove(old.pivot);
      this.group.remove(old.stump);
    }

    // 3. Burst of swirling leaves & wood splinters!
    const pCount = 16;
    for (let i = 0; i < pCount; i++) {
      const isChip = i < 4;
      const m = new THREE.Mesh(this._leafPartGeo, isChip ? this._stumpMat : cMat);
      m.position.set(
        rec.x + (Math.random() - 0.5) * rec.cr * 1.1,
        this.groundY + (isChip ? 0.9 : rec.h * (0.45 + Math.random() * 0.35)),
        rec.z + (Math.random() - 0.5) * rec.cr * 1.1
      );
      const ang = Math.random() * Math.PI * 2;
      const spd = 3.0 + Math.random() * 8.5;
      this.group.add(m);
      this.particles.push({
        mesh: m,
        vx: ux * kick * 0.45 + Math.cos(ang) * spd,
        vy: 3.5 + Math.random() * 6.5,
        vz: uz * kick * 0.45 + Math.sin(ang) * spd,
        life: 1.4 + Math.random() * 1.1,
      });
    }
  }

  /** Check collision against nearby trees & smash any contacted trees with physics! */
  checkBreak(actorPos, actorVel, actorRadius, actorBottomY, actorTopY, onBreak) {
    if (this.trees.length === 0) return 0;
    const gx0 = Math.floor((actorPos.x - actorRadius - 2.0) / TREE_CELL);
    const gx1 = Math.floor((actorPos.x + actorRadius + 2.0) / TREE_CELL);
    const gz0 = Math.floor((actorPos.z - actorRadius - 2.0) / TREE_CELL);
    const gz1 = Math.floor((actorPos.z + actorRadius + 2.0) / TREE_CELL);

    let brokeNow = 0;
    let dirty = false;
    const spd = Math.hypot(actorVel.x || 0, actorVel.z || 0);

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const list = this.grid.get(`${gx},${gz}`);
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const rec = list[i];
          if (rec.broken) continue;
          const treeTop = this.groundY + rec.h + rec.cr * 0.7;
          if (actorBottomY > treeTop || actorTopY < this.groundY + 0.3) continue;
          const dx = rec.x - actorPos.x;
          const dz = rec.z - actorPos.z;
          // At higher altitude (Santa clipping crowns), use crown radius; at street level, use trunk+canopy reach
          const hitR = actorBottomY > this.groundY + rec.h * 0.42
            ? actorRadius + rec.cr * 0.85
            : actorRadius + 0.95;
          if (dx * dx + dz * dz <= hitR * hitR) {
            rec.broken = true;
            this.trunkMesh.setMatrixAt(rec.idx, this._zeroMat);
            this.crown1Mesh.setMatrixAt(rec.idx, this._zeroMat);
            this.crown2Mesh.setMatrixAt(rec.idx, this._zeroMat);
            dirty = true;
            brokeNow += 1;
            this.brokenCount += 1;

            const pushX = spd > 1.2 ? actorVel.x : dx;
            const pushZ = spd > 1.2 ? actorVel.z : dz;
            this._spawnFallingTree(rec, pushX, pushZ, spd);
            if (onBreak) onBreak(rec, this.brokenCount);
          }
        }
      }
    }

    if (dirty) {
      this.trunkMesh.instanceMatrix.needsUpdate = true;
      this.crown1Mesh.instanceMatrix.needsUpdate = true;
      this.crown2Mesh.instanceMatrix.needsUpdate = true;
    }
    return brokeNow;
  }

  update(dt) {
    // Animate falling physics trees (gravity + torque topple + bounce + settle!)
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i];
      f.life -= dt;
      if (f.angle < Math.PI * 0.5) {
        f.angVel += 5.8 * dt; // Gravity torque accelerates the fall!
        f.angle = Math.min(Math.PI * 0.5, f.angle + f.angVel * dt);
        f.pivot.quaternion.setFromAxisAngle(f.fallAxis, f.angle);
      }
      f.vy -= 18.0 * dt;
      f.pivot.position.x += f.vx * dt;
      f.pivot.position.y += f.vy * dt;
      f.pivot.position.z += f.vz * dt;
      f.vx *= Math.exp(-2.8 * dt);
      f.vz *= Math.exp(-2.8 * dt);

      const floorY = this.groundY + 0.55;
      if (f.pivot.position.y <= floorY) {
        f.pivot.position.y = floorY;
        if (!f.bounced && f.vy < -2.2) {
          f.vy = -f.vy * 0.28;
          f.bounced = true;
        } else {
          f.vy = 0;
        }
      }

      if (f.life < 2.0) {
        const s = Math.max(0.01, f.life / 2.0);
        f.pivot.scale.setScalar(s);
        f.stump.scale.set(f.stump.scale.x, s, f.stump.scale.z);
      }
      if (f.life <= 0) {
        this.group.remove(f.pivot);
        this.group.remove(f.stump);
        this.falling.splice(i, 1);
      }
    }

    // Animate swirling leaves & wood splinters
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= 11.5 * dt;
      p.vx *= Math.exp(-1.5 * dt);
      p.vz *= Math.exp(-1.5 * dt);
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(this.groundY + 0.08, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7.5;
      p.mesh.rotation.z += dt * 6.0;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }
}
