// Killable Articulated Enemy Soldiers for Dublin 4 FPS (uses char_rig.js hierarchical skeleton!)
// Features:
//   - Full articulated pelvis -> spine -> chest -> neck -> head, upperArm -> elbow -> hand, hip -> knee -> ankle/boot
//   - Real bent-knee WALK vs forward-leaning RUN stride cycles
//   - Natural two-handed M416 rifle grip (low-ready patrol, tucked sprint carry, shouldered cheek-weld aim/fire)
//   - Independent cervical NECK look-around (scans left/right on patrol, tracks player threat!)
//   - Patrols strictly inside DUBLIN4_POLYGON along sidewalks & streets (zero clipping into water/buildings)
//   - Real headshot/bodyshot raycast hitboxes + building-occluded Line-of-Sight + combat strafe & bursts
import * as THREE from 'three';
import { isInsideDublin4 } from './dublin4_lock.js?v=22';
import {
  loadImportedHumanoids,
  createImportedCharacter,
  updateImportedCharacter,
  updateCharacterDeathPose,
  resetImportedCharacterPose,
} from './char_rig.js?v=16';

const ARCHETYPES = [
  { role: 'breacher', label: 'BREACHER', hp: 65, speedMul: 1.16, skill: 0.48, preferDist: 10 },
  { role: 'rifleman', label: 'RIFLEMAN', hp: 55, speedMul: 1.00, skill: 0.42, preferDist: 18 },
  { role: 'recon',    label: 'RECON',    hp: 50, speedMul: 0.96, skill: 0.56, preferDist: 28 },
  { role: 'enforcer', label: 'ENFORCER', hp: 60, speedMul: 1.12, skill: 0.45, preferDist: 12 },
];

const SOLDIER_CALLSIGNS = [
  'GHOST-1', 'GHOST-2', 'VIPER-4', 'ROOK-3', 'ATLAS-7', 'NOMAD-5', 'WRAITH',
  'APEX-2', 'JACKAL', 'SPECTRE', 'KESTREL', 'ECHO-6', 'FALCON', 'DELTA-9',
];

const MALE_ADULT_MODELS = [
  'd06_male_adult_01',
  'd07_male_adult_05',
  'd08_male_adult_10',
  'd09_male_adult_15',
  'd10_male_adult_20',
  'd14_business_male_03',
  'd16_construction_male',
  'd18_medical_male_02',
  'd19_pilot_male_01',
];

const MILITARY_PALETTES = [
  [0x3c4a35, 0x2c3626, 0x232820], // Olive Drab / Woodland
  [0x3a4046, 0x282d33, 0x1e2226], // Urban Tactical Charcoal
  [0x56503d, 0x3e3a2c, 0x28251c], // Desert / Ranger Khaki
  [0x2f3c33, 0x434d39, 0x1f2621], // Irish DPM Woodland
];

function applyMilitaryUniform(mesh, palIdx, animUniforms) {
  if (!mesh.isMesh || !mesh.material) return;
  const pal = MILITARY_PALETTES[palIdx % MILITARY_PALETTES.length];
  const mat = mesh.material.clone();
  mat.roughness = 0.86;
  mat.metalness = 0.06;
  const c1 = new THREE.Color(pal[0]);
  const c2 = new THREE.Color(pal[1]);
  const c3 = new THREE.Color(pal[2]);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMilC1 = { value: c1 };
    shader.uniforms.uMilC2 = { value: c2 };
    shader.uniforms.uMilC3 = { value: c3 };
    shader.uniforms.uWalkPhase = animUniforms.uWalkPhase;
    shader.uniforms.uWalkAmp = animUniforms.uWalkAmp;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWalkPhase;\nuniform float uWalkAmp;\nvarying vec3 vMilPos;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vMilPos = position;
        float legMask = (1.0 - smoothstep(0.10, 0.88, transformed.y)) * smoothstep(0.012, 0.048, abs(transformed.x));
        float armMask = smoothstep(0.68, 1.32, transformed.y) * smoothstep(0.142, 0.225, abs(transformed.x));
        float side = transformed.x >= 0.0 ? 1.0 : -1.0;
        transformed.z += sin(uWalkPhase) * 0.16 * uWalkAmp * legMask * side;
        transformed.z -= sin(uWalkPhase) * 0.11 * uWalkAmp * armMask * side;
        transformed.y += abs(sin(uWalkPhase)) * 0.042 * uWalkAmp;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uMilC1;\nuniform vec3 uMilC2;\nuniform vec3 uMilC3;\nvarying vec3 vMilPos;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float milMask = 1.0 - smoothstep(1.38, 1.48, vMilPos.y);
        float p1 = sin(vMilPos.x * 16.0 + vMilPos.z * 11.0) * cos(vMilPos.y * 14.0 - vMilPos.x * 8.0);
        float p2 = sin(vMilPos.z * 23.0 - vMilPos.y * 19.0);
        vec3 camo = mix(uMilC1, uMilC2, smoothstep(-0.25, 0.35, p1));
        camo = mix(camo, uMilC3, smoothstep(0.35, 0.75, p2));
        float vestMask = smoothstep(0.92, 0.98, vMilPos.y) * (1.0 - smoothstep(1.32, 1.38, vMilPos.y));
        camo = mix(camo, uMilC3 * 0.80, vestMask * 0.58);
        float bootMask = 1.0 - smoothstep(0.18, 0.24, vMilPos.y);
        camo = mix(camo, vec3(0.08, 0.08, 0.09), bootMask);
        diffuseColor.rgb = mix(diffuseColor.rgb, camo * (0.72 + 0.35 * dot(diffuseColor.rgb, vec3(0.333))), milMask);`
      );
  };
  mat.customProgramCacheKey = () => `d4_mil_soldier_${palIdx % MILITARY_PALETTES.length}`;
  mat.needsUpdate = true;
  mesh.material = mat;
}

function buildHumanSoldierVisual(template, idx) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const animUniforms = {
    uWalkPhase: { value: Math.random() * Math.PI * 2 },
    uWalkAmp: { value: 0.0 },
  };

  const clone = template.clone(true);
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, Math.PI, 0);
  const materials = [];
  const baseColors = [];
  clone.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
      applyMilitaryUniform(c, idx, animUniforms);
      materials.push(c.material);
      baseColors.push(c.material.color ? c.material.color.getHex() : 0xffffff);
    }
  });
  bodyGroup.add(clone);

  // Matte ballistic Kevlar combat helmet + red tactical marker rim
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0x262c24, roughness: 0.72, metalness: 0.22 });
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), helmetMat);
  helmet.position.set(0, 1.56, 0.01);
  helmet.castShadow = true;
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.012, 6, 12), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
  strap.rotation.x = Math.PI * 0.5;
  strap.position.set(0, 1.58, 0.01);

  // Tactical assault rifle + muzzle flash
  const rifleMat = new THREE.MeshStandardMaterial({ color: 0x1a1e23, roughness: 0.34, metalness: 0.80 });
  const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, 0.74), rifleMat);
  rifle.position.set(0.22, 1.18, -0.34);
  const mf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  mf.position.set(0.22, 1.19, -0.75);
  mf.visible = false;

  bodyGroup.add(helmet, strap, rifle, mf);
  return { root, bodyGroup, mf, materials, baseColors, animUniforms, legL: null, legR: null };
}

function buildFallbackSoldierVisual() {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x3b4836, roughness: 0.85 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd6a988, roughness: 0.72 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0x283024, roughness: 0.72 });
  const bandMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.74, 0.20), jacketMat); legL.position.set(-0.13, 0.37, 0);
  const legR = legL.clone(); legR.position.x = 0.13;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), jacketMat); torso.position.set(0, 1.04, 0);
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.44, 0.30), vestMat); vest.position.set(0, 1.06, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skinMat); head.position.set(0, 1.56, 0);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), helmetMat); helmet.position.set(0, 1.58, 0);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.012, 6, 12), bandMat); band.rotation.x = Math.PI * 0.5; band.position.set(0, 1.60, 0);
  const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, 0.72), vestMat); rifle.position.set(0.20, 1.15, -0.35);
  const mf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffd166 })); mf.position.set(0.20, 1.16, -0.75); mf.visible = false;

  bodyGroup.add(legL, legR, torso, vest, head, helmet, band, rifle, mf);
  return { root, bodyGroup, mf, materials: [jacketMat, vestMat], baseColors: [0x3b4836, 0x22262a], animUniforms: null, legL, legR };
}

export class Dublin4SoldierManager {
  constructor(scene, walkData, roadNet, physics, groundY = 4.68) {
    this.scene = scene;
    this.walkData = walkData || {};
    this.roadNet = roadNet || {};
    this.physics = physics;
    this.groundY = groundY;

    this.group = new THREE.Group();
    this.group.name = 'Dublin4EnemySoldiers';
    this.scene.add(this.group);

    this.humanTemplates = [];
    this.waypoints = [];
    this.soldiers = [];
    this._losOut = new THREE.Vector3();
    this._losFrom = new THREE.Vector3();
    this._losTo = new THREE.Vector3();

    this._buildDublin4Waypoints();
  }

  _buildDublin4Waypoints() {
    const rawPaths = [
      ...(this.roadNet.npc_paths || []),
      ...(this.walkData.npc_paths || []),
      ...(this.walkData.bus_paths || []),
    ];
    const pts = [];
    const seen = new Set();
    for (let i = 0; i < rawPaths.length; i++) {
      const path = rawPaths[i];
      if (!path || path.length < 2) continue;
      for (let k = 0; k < path.length; k += Math.max(1, Math.floor(path.length / 5))) {
        const x = path[k][0], z = path[k][1];
        if (!isInsideDublin4(x, z)) continue;
        // Keep away from edges
        const key = `${Math.round(x / 10)},${Math.round(z / 10)}`;
        if (seen.has(key)) continue;
        if (this.physics) {
          if (this.physics.isInRawWater(x, z)) continue;
          if (this.physics.isPointInsideBuilding(x, this.groundY + 1.0, z, 1.3)) continue;
        }
        seen.add(key);
        pts.push([x, z]);
      }
    }
    // Curated Barrow St / Gordon House / Bolands guaranteed waypoints
    const curated = [
      [-23.5, 56], [-21.0, 26], [-25.0, -4], [-18.0, -44], [2.0, -108],
      [6.0, -160], [32.0, -64], [108.0, 118], [385.0, 502], [472.0, -142],
    ];
    for (const [x, z] of curated) {
      if (isInsideDublin4(x, z) && (!this.physics || !this.physics.isPointInsideBuilding(x, this.groundY + 1.0, z, 1.0))) {
        pts.push([x, z]);
      }
    }
    this.waypoints = pts;
  }

  async loadModels(loader) {
    // Load the user's real imported rigged humanoids (Soldier.glb + player_dublin.glb) from ../henrystreet/assets/!
    await loadImportedHumanoids(loader);
  }

  _pickWaypointNear(x, z, minD = 32, maxD = 125) {
    if (!this.waypoints.length) return [x + 30, z - 40];
    const cands = [];
    for (let i = 0; i < this.waypoints.length; i++) {
      const [wx, wz] = this.waypoints[i];
      const d = Math.hypot(wx - x, wz - z);
      if (d >= minD && d <= maxD) cands.push(this.waypoints[i]);
    }
    if (cands.length) return cands[Math.floor(Math.random() * cands.length)];
    return this.waypoints[Math.floor(Math.random() * this.waypoints.length)];
  }

  _spawnSoldier(idx, x, z) {
    const arch = ARCHETYPES[idx % ARCHETYPES.length];
    const visual = createImportedCharacter(arch.role, idx) || buildFallbackSoldierVisual();
    const y = this.physics ? this.physics.getSurfaceY(x, z, false) : this.groundY;
    visual.root.position.set(x, y, z);
    this.group.add(visual.root);

    const target = this._pickWaypointNear(x, z, 16, 48);
    return {
      id: idx,
      name: `${SOLDIER_CALLSIGNS[idx % SOLDIER_CALLSIGNS.length]}`,
      role: arch.role,
      maxHp: arch.hp,
      visual,
      pos: new THREE.Vector3(x, y, z),
      yaw: 0,
      hp: arch.hp,
      alive: true,
      deathTimer: 0,
      respawnCooldown: 0,
      hitFlash: 0,
      hitFlinch: 0,
      fireKick: 0,
      state: 'patrol',
      stateTimer: 2.0 + Math.random() * 2.5,
      pauseTimer: 0,
      targetX: target[0],
      targetZ: target[1],
      losTimer: Math.random() * 0.25,
      hasLos: false,
      reactionTimer: 0.55,
      fireTimer: 0.65 + Math.random() * 0.7,
      burstLeft: 0,
      flankSide: idx % 2 === 0 ? 1 : -1,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeTimer: 1.5,
      spottedTimer: 0,
      mfTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      speedNorm: 0,
      aimBlend: 0,
      crouchBlend: 0,
      strafeTilt: 0,
      neckYaw: 0,
      scanSeed: idx * 1.9 + 0.4,
      speedMul: arch.speedMul,
      preferDist: arch.preferDist,
      skill: arch.skill,
    };
  }

  spawnSquad(spawnX, spawnZ, count = 10) {
    for (const s of this.soldiers) this.group.remove(s.visual.root);
    this.soldiers = [];

    // Place 3 immediate hostiles further down Barrow St so player gets clean first-shot initiative!
    const guaranteed = [
      [-21.2, 18.0],
      [-26.2, -4.0],
      [-18.8, -28.0],
    ];
    for (let i = 0; i < count; i++) {
      let px, pz;
      if (i < guaranteed.length) {
        [px, pz] = guaranteed[i];
        if (this.physics && this.physics.isPointInsideBuilding(px, this.groundY + 1.0, pz, 0.8)) {
          [px, pz] = this._pickWaypointNear(spawnX, spawnZ, 28, 72);
        }
      } else {
        [px, pz] = this._pickWaypointNear(spawnX, spawnZ, 42, 165);
      }
      this.soldiers.push(this._spawnSoldier(i, px, pz));
    }
  }

  getAliveSoldiers() {
    return this.soldiers.filter((s) => s.alive);
  }

  alertAt(origin, radius = 62) {
    for (const s of this.soldiers) {
      if (!s.alive) continue;
      if (Math.hypot(s.pos.x - origin.x, s.pos.z - origin.z) <= radius) {
        if (s.state !== 'combat') {
          s.state = 'investigate';
          s.targetX = origin.x;
          s.targetZ = origin.z;
        }
        s.spottedTimer = Math.max(s.spottedTimer, 3.0);
      }
    }
  }

  // Exact ray vs head-sphere / body-cylinder test (zero false misses!)
  raycastSoldiers(origin, dir, maxDist = 280) {
    let best = null;
    let bestDist = maxDist;
    const ox = origin.x, oy = origin.y, oz = origin.z;
    const dx = dir.x, dy = dir.y, dz = dir.z;

    for (let i = 0; i < this.soldiers.length; i++) {
      const s = this.soldiers[i];
      if (!s.alive) continue;

      // 1. Head sphere (y + 1.56, r = 0.25)
      const hx = s.pos.x - ox, hy = (s.pos.y + 1.56) - oy, hz = s.pos.z - oz;
      const tHead = hx * dx + hy * dy + hz * dz;
      if (tHead > 0.2 && tHead < bestDist) {
        const px = ox + dx * tHead - s.pos.x;
        const py = oy + dy * tHead - (s.pos.y + 1.56);
        const pz = oz + dz * tHead - s.pos.z;
        if (px * px + py * py + pz * pz <= 0.25 * 0.25) {
          bestDist = tHead;
          best = { soldier: s, part: 'head', dist: tHead, point: new THREE.Vector3(ox + dx * tHead, oy + dy * tHead, oz + dz * tHead) };
          continue;
        }
      }

      // 2. Body cylinder (y + 0.05..1.48, r = 0.38)
      const bx = s.pos.x - ox, bz = s.pos.z - oz;
      const horizLenSq = dx * dx + dz * dz;
      if (horizLenSq > 1e-6) {
        const tCyl = (bx * dx + bz * dz) / horizLenSq;
        if (tCyl > 0.2 && tCyl < bestDist) {
          const hitX = ox + dx * tCyl;
          const hitY = oy + dy * tCyl;
          const hitZ = oz + dz * tCyl;
          const radSq = (hitX - s.pos.x) ** 2 + (hitZ - s.pos.z) ** 2;
          if (radSq <= 0.38 * 0.38 && hitY >= s.pos.y + 0.05 && hitY <= s.pos.y + 1.48) {
            bestDist = tCyl;
            best = { soldier: s, part: 'body', dist: tCyl, point: new THREE.Vector3(hitX, hitY, hitZ) };
          }
        }
      }
    }
    // Check extra mission enemies (Aviva Stadium Gang Leader & VIP Bodyguards!)
    if (this.extraRaycastFn) {
      const mHit = this.extraRaycastFn(origin, dir, bestDist);
      if (mHit && mHit.dist < bestDist) return mHit;
    }
    return best;
  }

  damageSoldier(soldier, amount, part) {
    if (!soldier.alive) return { killed: false };
    soldier.hp -= amount;
    soldier.hitFlash = 0.14;
    soldier.hitFlinch = 1.0;
    soldier.spottedTimer = 5.5;
    if (soldier.hp > 0 && soldier.hp < soldier.maxHp * 0.42 && Math.random() < 0.65) {
      soldier.state = 'retreat';
      soldier.stateTimer = 1.9 + Math.random() * 1.1;
    } else if (soldier.state !== 'flank' && soldier.state !== 'retreat') {
      soldier.state = Math.random() < 0.48 ? 'flank' : 'cover_crouch';
      soldier.stateTimer = 1.8 + Math.random() * 1.4;
    }

    if (soldier.hp <= 0) {
      soldier.hp = 0;
      soldier.alive = false;
      soldier.deathTimer = 0.001;
      soldier.respawnCooldown = 6.5;
      soldier.visual.mf.visible = false;
      return { killed: true, headshot: part === 'head' };
    }
    return { killed: false, headshot: part === 'head' };
  }

  _hasLOS(s, playerPos) {
    if (!this.physics || !this.physics.resolveCameraPosition) return true;
    this._losFrom.set(s.pos.x, s.pos.y + 1.56, s.pos.z);
    this._losTo.set(playerPos.x, playerPos.y + 1.45, playerPos.z);
    const t = this.physics.resolveCameraPosition(this._losFrom, this._losTo, this._losOut);
    return t >= 0.96;
  }

  _pickFlankPoint(s, playerPos) {
    const dx = s.pos.x - playerPos.x;
    const dz = s.pos.z - playerPos.z;
    const curAng = Math.atan2(dz, dx);
    const sweep = (0.72 + Math.random() * 0.65) * s.flankSide;
    const r = Math.max(9.0, Math.min(26.0, s.preferDist * (0.75 + Math.random() * 0.45)));
    let tx = playerPos.x + Math.cos(curAng + sweep) * r;
    let tz = playerPos.z + Math.sin(curAng + sweep) * r;
    if (!isInsideDublin4(tx, tz) || (this.physics && this.physics.isPointInsideBuilding(tx, this.groundY + 1.0, tz, 1.0))) {
      s.flankSide = -s.flankSide;
      tx = playerPos.x + Math.cos(curAng - sweep) * r;
      tz = playerPos.z + Math.sin(curAng - sweep) * r;
    }
    s.targetX = tx;
    s.targetZ = tz;
  }

  _respawnNear(s, playerPos) {
    const [nx, nz] = this._pickWaypointNear(playerPos.x, playerPos.z, 48, 128);
    const ny = this.physics ? this.physics.getSurfaceY(nx, nz, false) : this.groundY;
    s.pos.set(nx, ny, nz);
    s.hp = s.maxHp || 100;
    s.alive = true;
    s.deathTimer = 0;
    s.respawnCooldown = 0;
    s.hitFlinch = 0;
    s.fireKick = 0;
    s.crouchBlend = 0;
    s.state = 'patrol';
    s.stateTimer = 2.5;
    s.pauseTimer = 0;
    s.hasLos = false;
    s.spottedTimer = 0;
    const t = this._pickWaypointNear(nx, nz, 18, 48);
    s.targetX = t[0]; s.targetZ = t[1];
    s.visual.mf.visible = false;
    resetImportedCharacterPose(s.visual);
    s.visual.root.visible = true;
    s.visual.root.position.copy(s.pos);
  }

  update(dt, playerPos, playerEyeY, playerSpeed, playerIsRunning, onSoldierShot, elapsed = 0) {
    const nowT = elapsed || (performance.now() * 0.001);
    for (let i = 0; i < this.soldiers.length; i++) {
      const s = this.soldiers[i];

      if (s.hitFlash > 0) {
        s.hitFlash = Math.max(0, s.hitFlash - dt);
        for (let k = 0; k < s.visual.materials.length; k++) {
          s.visual.materials[k].color.setHex(s.hitFlash > 0 ? 0xff4444 : s.visual.baseColors[k]);
        }
      }
      s.hitFlinch = Math.max(0, s.hitFlinch - dt * 4.2);
      s.fireKick = Math.max(0, s.fireKick - dt * 6.5);

      if (!s.alive) {
        if (s.deathTimer > 0 && s.deathTimer < 1.0) {
          s.deathTimer = Math.min(1.0, s.deathTimer + dt * 2.4);
          if (s.visual.isImported) updateCharacterDeathPose(s.visual, s.deathTimer);
          else {
            s.visual.bodyGroup.rotation.x = s.deathTimer * (Math.PI * 0.48);
            s.visual.bodyGroup.position.y = -s.deathTimer * 0.14;
          }
        }
        s.respawnCooldown -= dt;
        if (s.respawnCooldown <= 0) this._respawnNear(s, playerPos);
        continue;
      }

      const dxP = playerPos.x - s.pos.x;
      const dzP = playerPos.z - s.pos.z;
      const distP = Math.hypot(dxP, dzP);
      const invP = distP > 0.01 ? 1 / distP : 1;

      if (distP > 210) {
        this._respawnNear(s, playerPos);
        continue;
      }

      s.visual.root.visible = distP <= 175;
      if (s.spottedTimer > 0) s.spottedTimer = Math.max(0, s.spottedTimer - dt);
      if (s.mfTimer > 0) {
        s.mfTimer -= dt;
        if (s.mfTimer <= 0) s.visual.mf.visible = false;
      }

      // Hearing awareness
      if (playerSpeed > 0.5 && s.state === 'patrol') {
        const hearDist = playerIsRunning ? 42.0 : 8.5;
        if (distP <= hearDist) {
          s.state = 'investigate';
          s.stateTimer = 4.0;
          s.targetX = playerPos.x;
          s.targetZ = playerPos.z;
          s.spottedTimer = Math.max(s.spottedTimer, 2.5);
        }
      }

      // Line of Sight check
      s.losTimer -= dt;
      if (s.losTimer <= 0) {
        s.losTimer = 0.24;
        s.hasLos = distP <= 74.0 ? this._hasLOS(s, playerPos) : false;
        if (s.hasLos) {
          s.spottedTimer = Math.max(s.spottedTimer, 6.5);
          if (s.state === 'patrol' || s.state === 'investigate') {
            // Fair reaction window so player always gets first-shot initiative!
            s.reactionTimer = Math.max(0.85, 1.38 - s.skill * 0.45);
            s.state = (s.role === 'breacher' || s.role === 'enforcer') ? 'flank' : 'cover_crouch';
            s.stateTimer = 1.8 + Math.random() * 1.4;
            if (s.state === 'flank') this._pickFlankPoint(s, playerPos);
          }
        } else if (s.state === 'cover_crouch' || s.state === 'retreat') {
          s.state = 'advance';
          s.stateTimer = 3.2;
          s.targetX = playerPos.x;
          s.targetZ = playerPos.z;
        }
      }

      // Tactical AI State Transitions (flank -> crouch burst -> advance -> retreat — NEVER just left/right!)
      s.stateTimer -= dt;
      if (s.stateTimer <= 0 && s.state !== 'patrol') {
        if (!s.hasLos) {
          s.state = s.spottedTimer > 0.5 ? 'investigate' : 'patrol';
          s.stateTimer = 3.0;
          if (s.state === 'patrol') {
            const next = this._pickWaypointNear(s.pos.x, s.pos.z, 18, 52);
            s.targetX = next[0]; s.targetZ = next[1];
          }
        } else if (s.hp < s.maxHp * 0.38) {
          s.state = 'retreat';
          s.stateTimer = 1.8 + Math.random() * 1.0;
          s.flankSide = -s.flankSide;
        } else {
          const r = Math.random();
          if (s.role === 'recon') {
            s.state = r < 0.55 ? 'cover_crouch' : (r < 0.85 ? 'flank' : 'retreat');
          } else if (s.role === 'breacher' || s.role === 'enforcer') {
            s.state = r < 0.48 ? 'flank' : (r < 0.82 ? 'advance' : 'cover_crouch');
          } else {
            s.state = r < 0.40 ? 'cover_crouch' : (r < 0.72 ? 'flank' : 'advance');
          }
          s.stateTimer = s.state === 'cover_crouch' ? (1.5 + Math.random() * 1.2) : (1.9 + Math.random() * 1.4);
          if (s.state === 'flank') {
            if (Math.random() < 0.45) s.flankSide = -s.flankSide;
            this._pickFlankPoint(s, playerPos);
          }
        }
      }

      let moveX = 0, moveZ = 0, moveSpeed = 0;
      let tgtSpeedNorm = 0;
      let tgtAim = 0;
      let tgtCrouch = 0;
      let tgtStrafeTilt = 0;
      let tgtNeckYaw = 0;
      const toPlayerYaw = Math.atan2(-dxP, -dzP);

      if (s.state === 'cover_crouch') {
        s.yaw = toPlayerYaw;
        tgtAim = 1.0;
        tgtCrouch = 1.0;
        tgtSpeedNorm = 0.0;
      } else if (s.state === 'flank') {
        const fx = s.targetX - s.pos.x, fz = s.targetZ - s.pos.z;
        const fd = Math.hypot(fx, fz);
        if (fd < 2.4) {
          s.state = 'cover_crouch';
          s.stateTimer = 1.6 + Math.random() * 1.0;
        } else {
          moveX = fx / fd; moveZ = fz / fd;
          moveSpeed = 4.65 * s.speedMul;
          s.yaw = Math.atan2(-moveX, -moveZ);
          tgtSpeedNorm = 0.96;
          tgtAim = 0.45;
          tgtStrafeTilt = Math.sin(Math.atan2(moveX, moveZ) - toPlayerYaw) * 0.65;
          const relYaw = Math.atan2(Math.sin(toPlayerYaw - s.yaw), Math.cos(toPlayerYaw - s.yaw));
          tgtNeckYaw = Math.max(-0.85, Math.min(0.85, relYaw));
        }
      } else if (s.state === 'advance') {
        // Diagonal bounding rush toward preferred engagement range
        const tx = dxP * invP + (-dzP * invP) * 0.45 * s.flankSide;
        const tz = dzP * invP + (dxP * invP) * 0.45 * s.flankSide;
        const tl = Math.hypot(tx, tz) || 1;
        if (distP <= s.preferDist * 0.85) {
          s.state = 'cover_crouch';
          s.stateTimer = 1.5;
        } else {
          moveX = tx / tl; moveZ = tz / tl;
          moveSpeed = 4.05 * s.speedMul;
          s.yaw = toPlayerYaw;
          tgtSpeedNorm = 0.82;
          tgtAim = 0.85;
          tgtStrafeTilt = s.flankSide * 0.55;
        }
      } else if (s.state === 'retreat') {
        // Tactical diagonal pullback while keeping eyes on player
        const tx = -dxP * invP + (-dzP * invP) * 0.62 * s.flankSide;
        const tz = -dzP * invP + (dxP * invP) * 0.62 * s.flankSide;
        const tl = Math.hypot(tx, tz) || 1;
        moveX = tx / tl; moveZ = tz / tl;
        moveSpeed = 3.55 * s.speedMul;
        s.yaw = toPlayerYaw;
        tgtSpeedNorm = 0.72;
        tgtAim = 0.78;
        tgtStrafeTilt = -s.flankSide * 0.6;
      } else if (s.state === 'investigate') {
        const tdx = s.targetX - s.pos.x, tdz = s.targetZ - s.pos.z;
        const td = Math.hypot(tdx, tdz);
        if (td < 2.6) {
          s.pauseTimer = 1.6;
          s.state = 'patrol';
        } else {
          moveX = tdx / td; moveZ = tdz / td;
          moveSpeed = 5.05 * s.speedMul; // Active pursuit when player tries to flee!
          s.yaw = Math.atan2(-moveX, -moveZ);
          tgtSpeedNorm = 0.90;
          tgtAim = 0.58;
          tgtNeckYaw = Math.sin(nowT * 1.8 + s.scanSeed) * 0.52;
        }
      } else {
        // Patrol with realistic periodic intersection stops & look-around scanning!
        if (s.pauseTimer > 0) {
          s.pauseTimer -= dt;
          tgtSpeedNorm = 0.0;
          tgtAim = 0.15;
          tgtNeckYaw = Math.sin(nowT * 1.05 + s.scanSeed) * 0.78;
          tgtCrouch = s.role === 'recon' ? 0.65 : 0.0;
        } else {
          const tdx = s.targetX - s.pos.x, tdz = s.targetZ - s.pos.z;
          const td = Math.hypot(tdx, tdz);
          if (td < 2.4) {
            const next = this._pickWaypointNear(s.pos.x, s.pos.z, 18, 52);
            s.targetX = next[0]; s.targetZ = next[1];
            s.pauseTimer = 1.2 + Math.random() * 1.8;
          } else {
            moveX = tdx / td; moveZ = tdz / td;
            moveSpeed = 2.45 * s.speedMul;
            s.yaw = Math.atan2(-moveX, -moveZ);
            tgtSpeedNorm = 0.45;
            tgtAim = 0.18;
            tgtNeckYaw = Math.sin(nowT * 0.7 + s.scanSeed) * 0.56;
          }
        }
      }

      // Soldier-vs-soldier personal-space separation (eliminates stacked enemies!)
      let sepX = 0, sepZ = 0;
      for (let j = 0; j < this.soldiers.length; j++) {
        if (i === j) continue;
        const o = this.soldiers[j];
        if (!o.alive) continue;
        const sx = s.pos.x - o.pos.x;
        const sz = s.pos.z - o.pos.z;
        const sd = Math.hypot(sx, sz);
        if (sd > 0.01 && sd < 2.1) {
          const push = (2.1 - sd) * 1.4;
          sepX += (sx / sd) * push;
          sepZ += (sz / sd) * push;
        }
      }

      if (moveSpeed > 0.1 || Math.hypot(sepX, sepZ) > 0.05) {
        const prevX = s.pos.x, prevZ = s.pos.z;
        const nextX = prevX + (moveX * moveSpeed + sepX) * dt;
        const nextZ = prevZ + (moveZ * moveSpeed + sepZ) * dt;
        if (isInsideDublin4(nextX, nextZ) && (!this.physics || !this.physics.isInRawWater(nextX, nextZ))) {
          s.pos.x = nextX;
          s.pos.z = nextZ;
          if (this.physics) {
            this.physics.resolveBuildingCollision(s.pos, 0.52, s.pos.y, s.pos.y + 1.8);
            this.physics.resolveMeshWallCollision(s.pos, 0.52, s.pos.y, s.pos.y + 1.8);
          }
          s.pos.y = this.physics ? this.physics.getSurfaceY(s.pos.x, s.pos.z, false) : this.groundY;
        } else {
          const next = this._pickWaypointNear(s.pos.x, s.pos.z, 16, 44);
          s.targetX = next[0]; s.targetZ = next[1];
          s.flankSide = -s.flankSide;
        }
        const moved = Math.hypot(s.pos.x - prevX, s.pos.z - prevZ);
        if (moved < 0.004 && moveSpeed > 0.1 && s.state !== 'cover_crouch') {
          if (s.state === 'flank') { s.flankSide = -s.flankSide; this._pickFlankPoint(s, playerPos); }
          else {
            const next = this._pickWaypointNear(s.pos.x, s.pos.z, 16, 44);
            s.targetX = next[0]; s.targetZ = next[1];
          }
        }
      }

      // Controlled, fair bursts when holding Line of Sight (with visible recoil kick!)
      if (s.hasLos && s.state !== 'patrol') {
        s.reactionTimer -= dt;
        s.fireTimer -= dt;
        if (s.reactionTimer <= 0 && s.fireTimer <= 0) {
          s.fireTimer = s.role === 'recon'
            ? (1.85 + Math.random() * 0.70)
            : (1.28 + Math.random() * 0.78 - s.skill * 0.14);
          s.visual.mf.visible = true;
          s.mfTimer = 0.055;
          s.fireKick = 1.0;
          s.spottedTimer = 6.5;

          const start = new THREE.Vector3(s.pos.x, s.pos.y + (s.crouchBlend > 0.5 ? 0.92 : 1.24), s.pos.z);
          const spread = (0.14 - s.skill * 0.025) * (1 + distP / 70);
          const end = new THREE.Vector3(
            playerPos.x + (Math.random() - 0.5) * spread * distP,
            playerPos.y + playerEyeY - 0.25 + (Math.random() - 0.5) * spread * distP * 0.5,
            playerPos.z + (Math.random() - 0.5) * spread * distP
          );
          const crouchAccBonus = s.crouchBlend > 0.5 ? 1.12 : 1.0;
          const hitProb = Math.max(0.05, Math.min(0.22, 0.26 * s.skill * crouchAccBonus - distP * 0.0028));
          const hitsPlayer = Math.random() < hitProb;
          const dmg = hitsPlayer ? Math.round((s.role === 'recon' ? 5 : 3) + Math.random() * 3) : 0;
          if (onSoldierShot) onSoldierShot(s, start, end, hitsPlayer, dmg);
        }
      }

      s.speedNorm += (tgtSpeedNorm - s.speedNorm) * Math.min(1, dt * 9.0);
      s.aimBlend += (tgtAim - s.aimBlend) * Math.min(1, dt * 8.0);
      s.crouchBlend += (tgtCrouch - s.crouchBlend) * Math.min(1, dt * 7.5);
      s.strafeTilt += (tgtStrafeTilt - s.strafeTilt) * Math.min(1, dt * 7.0);
      s.neckYaw += (tgtNeckYaw - s.neckYaw) * Math.min(1, dt * 7.0);

      if (s.visual.isImported) {
        updateImportedCharacter(s.visual, dt, {
          speedNorm: s.speedNorm,
          aimBlend: s.aimBlend,
          crouchBlend: s.crouchBlend,
          strafeTilt: s.strafeTilt,
          fireKick: s.fireKick,
          hitFlinch: s.hitFlinch,
          neckYaw: s.neckYaw,
          neckPitch: s.hasLos ? 0 : Math.sin(nowT * 0.45 + s.scanSeed) * 0.08,
          elapsed: nowT,
        });
      }

      s.visual.root.position.copy(s.pos);
      s.visual.root.rotation.y = s.yaw;
    }
  }
}
