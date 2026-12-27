// Mission 01 — Aviva Stadium: Full Crowd, Live Rugby Match & Top VIP Box Boss Fight
// Aligned strictly to measured Aviva pitch in tile_ringsend_aviva_3arena.glb:
//   center = (529.30, 4.90, 568.90), size = 114.0m x 76.0m, yaw = +0.1920 rad (+11.0 deg)
// STRICT DESIGN: NO GPS arrow, NO distance readout, NO minimap waypoint marker!
import * as THREE from 'three';
import { createImportedCharacter, updateImportedCharacter, updateCharacterDeathPose } from './char_rig.js?v=16';

export const AVIVA_CENTER = { x: 529.30, y: 4.90, z: 568.90 };
export const AVIVA_YAW = 0.1920; // Pitch long axis rotated +11 deg around +Y
const PITCH_L = 104.0; // Local Z length (-52..+52)
const PITCH_W = 64.0;  // Local X width (-32..+32)
const VIP_LOCAL = { x: -39.5, y: 17.5, z: 0.0 }; // West stand upper VIP terrace clearly inside Aviva bowl!
const COS_Y = Math.cos(AVIVA_YAW);
const SIN_Y = Math.sin(AVIVA_YAW);

function localToWorld(lx, ly, lz) {
  return new THREE.Vector3(
    AVIVA_CENTER.x + lx * COS_Y + lz * SIN_Y,
    AVIVA_CENTER.y + ly,
    AVIVA_CENTER.z - lx * SIN_Y + lz * COS_Y
  );
}

function worldToLocal(wx, wz) {
  const dx = wx - AVIVA_CENTER.x;
  const dz = wz - AVIVA_CENTER.z;
  return {
    x: dx * COS_Y - dz * SIN_Y,
    z: dx * SIN_Y + dz * COS_Y,
  };
}

export class AvivaMissionManager {
  constructor(scene, physics, audio) {
    this.scene = scene;
    this.physics = physics;
    this.audio = audio;

    this.group = new THREE.Group();
    this.group.name = 'Mission01_AvivaStadium';
    this.group.position.set(AVIVA_CENTER.x, AVIVA_CENTER.y, AVIVA_CENTER.z);
    this.group.rotation.y = AVIVA_YAW;
    this.scene.add(this.group);

    this.active = true;
    this.completed = false;
    this.enemies = []; // { role, name, rig, pos, localX, localY, localZ, yaw, hp, maxHp, alive, ... }
    this.rugbyPlayers = [];
    this.rugbyBall = null;
    this.ballT = 0;
    this.crowdInst = null;
    this.crowdBase = [];
    this._dummy = new THREE.Object3D();

    this._buildPitchMarkingsAndPosts();
    this._buildTieredStandsAndCrowd();
    this._buildVIPBoxAndRamp();
    this._buildRugbyMatch();
    this._buildBossAndEscort();
  }

  _buildPitchMarkingsAndPosts() {
    // Crisp white turf lines + H-shaped rugby goalposts
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const addLine = (w, l, x, z) => {
      const g = new THREE.PlaneGeometry(w, l);
      g.rotateX(-Math.PI * 0.5);
      const m = new THREE.Mesh(g, lineMat);
      m.position.set(x, 0.08, z);
      this.group.add(m);
    };
    addLine(PITCH_W, 0.36, 0, -PITCH_L * 0.5); // North try line
    addLine(PITCH_W, 0.36, 0, PITCH_L * 0.5);  // South try line
    addLine(PITCH_W, 0.32, 0, -48);            // Dead-ball north
    addLine(PITCH_W, 0.32, 0, 48);             // Try line inner
    addLine(PITCH_W, 0.32, 0, 0);              // Halfway line
    addLine(PITCH_W, 0.24, 0, -22);            // 22m line
    addLine(PITCH_W, 0.24, 0, 22);             // 22m line
    addLine(0.36, PITCH_L, -PITCH_W * 0.5, 0); // Touchline west
    addLine(0.36, PITCH_L, PITCH_W * 0.5, 0);  // Touchline east

    // Iconic tall white rugby H-posts
    const postMat = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.38, metalness: 0.22 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.72 });
    const uprightGeo = new THREE.CylinderGeometry(0.11, 0.13, 14.5, 8); uprightGeo.translate(0, 7.25, 0);
    const barGeo = new THREE.CylinderGeometry(0.085, 0.085, 5.6, 8); barGeo.rotateZ(Math.PI * 0.5);
    const padGeo = new THREE.CylinderGeometry(0.30, 0.30, 2.0, 8); padGeo.translate(0, 1.0, 0);
    for (const tz of [-48, 48]) {
      const hg = new THREE.Group(); hg.position.set(0, 0, tz);
      for (const sx of [-2.8, 2.8]) {
        const up = new THREE.Mesh(uprightGeo, postMat); up.position.x = sx;
        const pd = new THREE.Mesh(padGeo, padMat); pd.position.x = sx;
        hg.add(up, pd);
      }
      const bar = new THREE.Mesh(barGeo, postMat); bar.position.y = 3.0;
      hg.add(bar);
      this.group.add(hg);
    }

    // Bright stadium floodlight pools so night/winter rugby match shines brightly inside the bowl!
    const f1 = new THREE.PointLight(0xeef6ff, 120, 140, 1.1); f1.position.set(-22, 34, -22);
    const f2 = new THREE.PointLight(0xeef6ff, 120, 140, 1.1); f2.position.set(22, 34, 22);
    const f3 = new THREE.PointLight(0xfff0d4, 55, 65, 1.3);   f3.position.set(VIP_LOCAL.x + 2, VIP_LOCAL.y + 4.5, 0);
    this.group.add(f1, f2, f3);
  }

  _buildTieredStandsAndCrowd() {
    // 4 concrete stepped stands wrapping the pitch + ~2,200 Ireland green/white/navy cheering spectators!
    const tierMat = new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.88, metalness: 0.08 });
    const buildStand = (cx, cz, len, depth, rotY, tiers = 10, maxH = 19.0) => {
      const sg = new THREE.Group();
      sg.position.set(cx, 0, cz);
      sg.rotation.y = rotY;
      const stepD = depth / tiers;
      const stepH = maxH / tiers;
      for (let t = 0; t < tiers; t++) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(len, stepH * (t + 1), stepD), tierMat);
        box.position.set(0, stepH * (t + 1) * 0.5, -depth * 0.5 + stepD * (t + 0.5));
        box.receiveShadow = true;
        sg.add(box);
      }
      this.group.add(sg);
    };

    // East, West, North, South tiers tucked cleanly inside the glowing Aviva bowl shell
    buildStand(-41, 0, 100, 16, -Math.PI * 0.5, 9, 17.0);
    buildStand(41, 0, 100, 16, Math.PI * 0.5, 9, 17.0);
    buildStand(0, -58, 72, 14, Math.PI, 8, 14.0);
    buildStand(0, 58, 72, 12, 0, 6, 10.5); // Iconic lower Havelock/North-end terrace!

    // Packed GPU-Instanced spectators (body + head capsule silhouette!)
    const specGeo = new THREE.CapsuleGeometry(0.28, 0.72, 4, 6);
    specGeo.translate(0, 0.64, 0);
    const specMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.05 });

    const crowdColors = [0x15803d, 0x16a34a, 0x0f766e, 0xe2e8f0, 0x1e3a5f, 0x22c55e, 0xf8fafc, 0x14532d];
    const items = [];
    const addSpectators = (cx, cz, len, depth, rotY, tiers, maxH, rowStride = 1.65) => {
      const cos = Math.cos(rotY), sin = Math.sin(rotY);
      const stepD = depth / tiers;
      const stepH = maxH / tiers;
      for (let t = 0; t < tiers; t++) {
        const y = stepH * (t + 1);
        const lz = -depth * 0.5 + stepD * (t + 0.5);
        for (let lx = -len * 0.48; lx <= len * 0.48; lx += rowStride) {
          // Leave clean aisle around center VIP box entrance on West stand top tier
          if (cx < -40 && t >= tiers - 2 && Math.abs(lx) < 9.5) continue;
          const jit = (Math.sin(lx * 3.1 + t * 5.7) * 0.18);
          const x = cx + lx * cos + lz * sin + jit;
          const z = cz - lx * sin + lz * cos;
          items.push({
            x, y: y - 0.15, z,
            rotY: rotY + Math.PI,
            phase: Math.random() * Math.PI * 2,
            ci: Math.floor(Math.abs(Math.sin(x * 1.7 + z * 2.3)) * crowdColors.length) % crowdColors.length,
          });
        }
      }
    };

    addSpectators(-41, 0, 98, 16, -Math.PI * 0.5, 9, 17.0, 1.55);
    addSpectators(41, 0, 98, 16, Math.PI * 0.5, 9, 17.0, 1.55);
    addSpectators(0, -58, 70, 14, Math.PI, 8, 14.0, 1.65);
    addSpectators(0, 58, 70, 12, 0, 6, 10.5, 1.75);

    const inst = new THREE.InstancedMesh(specGeo, specMat, items.length);
    const col = new THREE.Color();
    items.forEach((it, i) => {
      this._dummy.position.set(it.x, it.y, it.z);
      this._dummy.rotation.set(0, it.rotY, 0);
      this._dummy.scale.set(1, 0.92 + (i % 5) * 0.05, 1);
      this._dummy.updateMatrix();
      inst.setMatrixAt(i, this._dummy.matrix);
      col.setHex(crowdColors[it.ci]);
      inst.setColorAt(i, col);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.group.add(inst);
    this.crowdInst = inst;
    this.crowdBase = items;
  }

  _buildVIPBoxAndRamp() {
    // Elevated West Stand Top VIP Seats + Glass Balustrade + Canopy + Tactical Cover
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.72, metalness: 0.14 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.36, metalness: 0.82 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.35, depthWrite: false });
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x2d323a, emissive: 0x10181a, emissiveIntensity: 0.45, roughness: 0.72, metalness: 0.25 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.65, 22.0), deckMat);
    deck.position.set(VIP_LOCAL.x - 1.5, VIP_LOCAL.y - 0.32, 0);
    deck.receiveShadow = true;
    this.group.add(deck);

    // Front glass railing & gold rail overlooking the pitch
    const railGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 22.0), glassMat);
    railGlass.position.set(VIP_LOCAL.x + 4.15, VIP_LOCAL.y + 0.58, 0);
    const goldTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 22.2), trimMat);
    goldTop.position.set(VIP_LOCAL.x + 4.15, VIP_LOCAL.y + 1.18, 0);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.45, 23.0), coverMat);
    canopy.position.set(VIP_LOCAL.x - 1.5, VIP_LOCAL.y + 4.6, 0);
    // Subtle emerald-jade architectural cove light strips under the VIP box canopy
    const coveMat = new THREE.MeshBasicMaterial({ color: 0x6be0a8 });
    const coveStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 20.5), coveMat);
    coveStrip.position.set(VIP_LOCAL.x + 2.8, VIP_LOCAL.y + 4.35, 0);
    this.group.add(railGlass, goldTop, canopy, coveStrip);

    // Tactical waist-high VIP sofas / cover planters
    for (const sz of [-6.0, 6.0]) {
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 3.6), new THREE.MeshStandardMaterial({ color: 0x5f1b20, roughness: 0.78 }));
      sofa.position.set(VIP_LOCAL.x + 1.4, VIP_LOCAL.y + 0.5, sz);
      sofa.castShadow = true; sofa.receiveShadow = true;
      this.group.add(sofa);
    }

    // Glowing red VIP sign bar
    const vipBanner = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.85, 9.5),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xdc2626, emissiveIntensity: 0.85 })
    );
    vipBanner.position.set(VIP_LOCAL.x + 4.2, VIP_LOCAL.y + 4.2, 0);
    this.group.add(vipBanner);

    // Walkable sloped access ramp rising smoothly from North-West pitch corner (z: -52 -> -11, x: -49..-43)
    const rampLen = 42.0;
    const rampRise = VIP_LOCAL.y;
    const rampGeo = new THREE.BoxGeometry(5.6, 0.55, rampLen);
    const ramp = new THREE.Mesh(rampGeo, new THREE.MeshStandardMaterial({ color: 0x3a424c, roughness: 0.82 }));
    const midZ = -11 - rampLen * 0.5;
    ramp.position.set(VIP_LOCAL.x + 1.5, rampRise * 0.5 - 0.1, midZ);
    ramp.rotation.x = Math.atan2(rampRise, rampLen);
    ramp.receiveShadow = true;
    this.group.add(ramp);
  }

  /** Keep player cleanly behind the VIP front glass balustrade and on the terrace. */
  clampVIPBounds(pos) {
    if (pos.y < AVIVA_CENTER.y + 12.0) return;
    const loc = worldToLocal(pos.x, pos.z);
    if (loc.x >= VIP_LOCAL.x - 8.5 && loc.x <= VIP_LOCAL.x + 5.2 && Math.abs(loc.z) <= 12.0) {
      let lx = loc.x;
      let lz = loc.z;
      let changed = false;
      if (lx > VIP_LOCAL.x + 3.15) { lx = VIP_LOCAL.x + 3.15; changed = true; }
      if (lx < VIP_LOCAL.x - 6.6) { lx = VIP_LOCAL.x - 6.6; changed = true; }
      if (lz > 10.2) { lz = 10.2; changed = true; }
      if (changed) {
        const w = localToWorld(lx, 0, lz);
        pos.x = w.x;
        pos.z = w.z;
      }
    }
  }

  /** Walkable surface height hook wired into player.extraSurfaceFn (lets player climb the ramp & stand in the VIP Box!). */
  getWalkableY(wx, wz) {
    const loc = worldToLocal(wx, wz);
    // VIP deck: x in [-56..-41], z in [-11..+11]
    if (loc.x >= VIP_LOCAL.x - 7.5 && loc.x <= VIP_LOCAL.x + 4.8 && Math.abs(loc.z) <= 11.4) {
      return AVIVA_CENTER.y + VIP_LOCAL.y;
    }
    // Sloped access ramp: x in [-50..-44], z in [-53..-11]
    if (loc.x >= VIP_LOCAL.x - 1.5 && loc.x <= VIP_LOCAL.x + 4.8 && loc.z >= -53.0 && loc.z < -11.0) {
      const t = (loc.z - (-53.0)) / 42.0; // 0 at pitch -> 1 at VIP deck
      return AVIVA_CENTER.y + Math.max(0.14, Math.min(1, t) * VIP_LOCAL.y);
    }
    return null;
  }

  _buildRugbyMatch() {
    // 15 Emerald Green (Ireland) vs 15 White/Red + 1 Referee running live plays on the pitch!
    const playerGeo = new THREE.CapsuleGeometry(0.28, 1.08, 4, 6);
    playerGeo.translate(0, 0.84, 0);
    const matGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
    const matRef = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });

    const addPlayer = (team, idx, bx, bz) => {
      const mat = team === 'green' ? matGreen : (team === 'white' ? matWhite : matRef);
      const m = new THREE.Mesh(playerGeo, mat);
      m.position.set(bx, 0.08, bz);
      m.castShadow = true;
      this.group.add(m);
      this.rugbyPlayers.push({ mesh: m, team, bx, bz, idx, phase: Math.random() * Math.PI * 2 });
    };

    for (let i = 0; i < 15; i++) {
      const row = Math.floor(i / 5);
      const col = (i % 5) - 2;
      addPlayer('green', i, col * 8.5 + (row % 2) * 2.2, -10 - row * 10);
      addPlayer('white', i, col * 8.5 - (row % 2) * 2.2, 10 + row * 10);
    }
    addPlayer('ref', 0, 5, 0);

    // Animated rugby ball
    const ballGeo = new THREE.SphereGeometry(0.22, 8, 8);
    ballGeo.scale(0.85, 0.85, 1.35);
    this.rugbyBall = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x334155, emissiveIntensity: 0.25 }));
    this.rugbyBall.position.set(0, 1.4, 0);
    this.group.add(this.rugbyBall);
  }

  _buildBossAndEscort() {
    // 1. THE GANG LEADER (Imported MPFB2 player_dublin.glb in crimson armored suit + gold collar + SMG, 320 HP!)
    const bossRig = createImportedCharacter('boss', 0);
    if (!bossRig) return;
    bossRig.root.position.set(VIP_LOCAL.x + 1.8, VIP_LOCAL.y, 0);
    bossRig.root.rotation.y = -Math.PI * 0.5; // Facing out over pitch / toward player!
    this.group.add(bossRig.root);
    const bossWp = localToWorld(VIP_LOCAL.x + 1.8, VIP_LOCAL.y, 0);
    this.enemies.push({
      id: 'boss_gang_leader',
      name: 'GANG LEADER (VIP)',
      role: 'boss',
      rig: bossRig,
      lx: VIP_LOCAL.x + 1.8, ly: VIP_LOCAL.y, lz: 0,
      pos: bossWp,
      worldPos: bossWp,
      yaw: AVIVA_YAW - Math.PI * 0.5,
      hp: 320, maxHp: 320,
      alive: true, hitFlash: 0, deathTimer: 0,
      fireTimer: 1.0, mfTimer: 0, phase: 0,
      aimBlend: 0.25, neckYaw: 0,
    });

    // 2. 3 VIP Bodyguards flanking the Gang Leader
    const guardSpots = [
      { lx: VIP_LOCAL.x + 2.4, lz: -5.2, name: 'VIP GUARD-1' },
      { lx: VIP_LOCAL.x + 2.4, lz: 5.2,  name: 'VIP GUARD-2' },
      { lx: VIP_LOCAL.x - 1.2, lz: -9.0, name: 'VIP GUARD-3' },
    ];
    guardSpots.forEach((gs, i) => {
      const rig = createImportedCharacter('bodyguard', i);
      if (!rig) return;
      rig.root.position.set(gs.lx, VIP_LOCAL.y, gs.lz);
      rig.root.rotation.y = -Math.PI * 0.5;
      this.group.add(rig.root);
      const gWp = localToWorld(gs.lx, VIP_LOCAL.y, gs.lz);
      this.enemies.push({
        id: `vip_guard_${i}`,
        name: gs.name,
        role: 'bodyguard',
        rig,
        lx: gs.lx, ly: VIP_LOCAL.y, lz: gs.lz,
        pos: gWp,
        worldPos: gWp,
        yaw: AVIVA_YAW - Math.PI * 0.5,
        hp: 130, maxHp: 130,
        alive: true, hitFlash: 0, deathTimer: 0,
        fireTimer: 0.8 + i * 0.25, mfTimer: 0, phase: i * 1.4,
        aimBlend: 0.2, neckYaw: 0,
      });
    });
  }

  getBoss() {
    return this.enemies.find((e) => e.role === 'boss') || null;
  }

  getAliveEnemies() {
    return this.enemies.filter((e) => e.alive);
  }

  /** Raycast weapon shots against Boss & VIP bodyguards (uses exact world-space positions!). */
  raycastMissionEnemies(origin, dir, maxDist = 280) {
    let best = null, bestDist = maxDist;
    const ox = origin.x, oy = origin.y, oz = origin.z;
    const dx = dir.x, dy = dir.y, dz = dir.z;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.worldPos.copy(localToWorld(e.lx, e.ly, e.lz));
      const p = e.worldPos;
      // Head sphere
      const hx = p.x - ox, hy = (p.y + 1.62) - oy, hz = p.z - oz;
      const tH = hx * dx + hy * dy + hz * dz;
      if (tH > 0.2 && tH < bestDist) {
        const rx = ox + dx * tH - p.x, ry = oy + dy * tH - (p.y + 1.62), rz = oz + dz * tH - p.z;
        if (rx * rx + ry * ry + rz * rz <= 0.28 * 0.28) {
          bestDist = tH;
          best = { soldier: e, isMissionEnemy: true, part: 'head', dist: tH, point: new THREE.Vector3(ox + dx * tH, oy + dy * tH, oz + dz * tH) };
          continue;
        }
      }
      // Body cylinder
      const bx = p.x - ox, bz = p.z - oz;
      const hl2 = dx * dx + dz * dz;
      if (hl2 > 1e-6) {
        const tC = (bx * dx + bz * dz) / hl2;
        if (tC > 0.2 && tC < bestDist) {
          const hitX = ox + dx * tC, hitY = oy + dy * tC, hitZ = oz + dz * tC;
          if ((hitX - p.x) ** 2 + (hitZ - p.z) ** 2 <= 0.44 * 0.44 && hitY >= p.y + 0.05 && hitY <= p.y + 1.56) {
            bestDist = tC;
            best = { soldier: e, isMissionEnemy: true, part: 'body', dist: tC, point: new THREE.Vector3(hitX, hitY, hitZ) };
          }
        }
      }
    }
    return best;
  }

  damageEnemy(e, dmg, part) {
    if (!e || !e.alive) return { killed: false };
    e.hp = Math.max(0, e.hp - dmg);
    e.hitFlash = 0.14;
    if (e.hp <= 0) {
      e.alive = false;
      e.deathTimer = 0.001;
      e.rig.mf.visible = false;
      if (e.role === 'boss' && !this.completed) {
        this.completed = true;
        if (this.audio) this.audio.playMissionComplete();
      }
      return { killed: true, headshot: part === 'head', bossKilled: e.role === 'boss' };
    }
    return { killed: false, headshot: part === 'head', bossKilled: false };
  }

  getPitchTeleportTarget() {
    // South 22m line looking straight North down the pitch across the live rugby match & cheering stands!
    const wp = localToWorld(4, 0.35, 30);
    return { x: wp.x, y: wp.y, z: wp.z, yaw: AVIVA_YAW };
  }

  getVIPTeleportTarget() {
    // Standing cleanly inside the open VIP Box looking straight across at The Gang Leader & escort + full bowl!
    const wp = localToWorld(VIP_LOCAL.x + 1.6, VIP_LOCAL.y, -8.8);
    return { x: wp.x, y: wp.y + 0.05, z: wp.z, yaw: AVIVA_YAW + Math.PI - 0.14 };
  }

  getMissionState() {
    const boss = this.getBoss();
    return {
      completed: this.completed,
      bossAlive: boss ? boss.alive : false,
      bossHp: boss ? boss.hp : 0,
      bossMaxHp: boss ? boss.maxHp : 320,
      crowdCount: this.crowdBase.length,
      rugbyPlayerCount: this.rugbyPlayers.length,
      aliveGuards: this.enemies.filter((e) => e.role === 'bodyguard' && e.alive).length,
    };
  }

  update(dt, elapsed, playerPos, playerEyeY, onEnemyShot) {
    // 1. Scale procedural stadium roar audio by distance from player
    const distToAviva = playerPos ? Math.hypot(playerPos.x - AVIVA_CENTER.x, playerPos.z - AVIVA_CENTER.z) : 999;
    if (this.audio && this.audio.updateStadiumCrowd) {
      this.audio.updateStadiumCrowd(distToAviva);
    }
    // Skip heavy per-instance matrix updates when player is far across Dublin 4
    if (distToAviva > 320) return;

    // 2. Animate packed stadium spectators bobbing & cheering in waves!
    if (this.crowdInst && distToAviva < 220) {
      const n = this.crowdBase.length;
      // Update every 2nd frame slice for super smooth mobile FPS
      for (let i = 0; i < n; i++) {
        const it = this.crowdBase[i];
        const wave = Math.sin(elapsed * 3.8 + it.phase + it.z * 0.08);
        const hop = wave > 0.35 ? (wave - 0.35) * 0.34 : 0;
        this._dummy.position.set(it.x, it.y + hop, it.z);
        this._dummy.rotation.set(0, it.rotY, wave * 0.05);
        this._dummy.scale.set(1, 0.92 + (i % 5) * 0.05, 1);
        this._dummy.updateMatrix();
        this.crowdInst.setMatrixAt(i, this._dummy.matrix);
      }
      this.crowdInst.instanceMatrix.needsUpdate = true;
    }

    // 3. Animate live rugby match (scrum surge, wing runs & arcing pass!)
    this.ballT += dt * 0.55;
    const playZ = Math.sin(elapsed * 0.28) * 26.0;
    const playX = Math.cos(elapsed * 0.42) * 16.0;
    for (let i = 0; i < this.rugbyPlayers.length; i++) {
      const rp = this.rugbyPlayers[i];
      const follow = rp.team === 'ref' ? 0.95 : (rp.idx < 5 ? 0.72 : 0.48);
      const tx = rp.bx * 0.6 + playX * follow + Math.sin(elapsed * 2.1 + rp.phase) * 3.2;
      const tz = rp.bz * 0.55 + playZ * follow + Math.cos(elapsed * 1.7 + rp.phase) * 2.5;
      rp.mesh.position.set(tx, 0.08 + Math.abs(Math.sin(elapsed * 6.5 + rp.phase)) * 0.14, tz);
    }
    if (this.rugbyBall) {
      const bt = this.ballT % 1.0;
      const pA = Math.sin(elapsed * 0.42 - 0.4) * 16.0;
      const pB = playX;
      this.rugbyBall.position.set(
        THREE.MathUtils.lerp(pA, pB, bt),
        1.45 + Math.sin(bt * Math.PI) * 5.8,
        playZ + Math.sin(elapsed * 1.1) * 4.5
      );
      this.rugbyBall.rotation.x += dt * 8.0;
      this.rugbyBall.rotation.z += dt * 5.0;
    }

    // 4. Update articulated Gang Leader & VIP Bodyguards (neck tracking, two-handed aim, bursts!)
    for (const e of this.enemies) {
      if (e.hitFlash > 0) {
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        for (let k = 0; k < e.rig.materials.length; k++) {
          e.rig.materials[k].color.setHex(e.hitFlash > 0 ? 0xff4444 : e.rig.baseColors[k]);
        }
      }
      if (!e.alive) {
        if (e.deathTimer < 1.0) {
          e.deathTimer = Math.min(1.0, e.deathTimer + dt * 2.4);
          if (e.rig.isImported) updateCharacterDeathPose(e.rig, e.deathTimer);
          else {
            e.rig.bodyGroup.rotation.x = e.deathTimer * Math.PI * 0.48;
            e.rig.bodyGroup.position.y = -e.deathTimer * 0.14;
          }
        }
        continue;
      }
      if (e.mfTimer > 0) {
        e.mfTimer -= dt;
        if (e.mfTimer <= 0) e.rig.mf.visible = false;
      }

      e.worldPos.copy(localToWorld(e.lx, e.ly, e.lz));
      const dToP = playerPos ? Math.hypot(playerPos.x - e.worldPos.x, playerPos.z - e.worldPos.z) : 999;
      const engaged = dToP < 58 && playerPos && Math.abs(playerPos.y - e.worldPos.y) < 12;

      if (engaged) {
        const dx = playerPos.x - e.worldPos.x;
        const dz = playerPos.z - e.worldPos.z;
        const worldAng = Math.atan2(-dx, -dz);
        const targetLocalYaw = worldAng - AVIVA_YAW;
        e.rig.root.rotation.y += Math.atan2(Math.sin(targetLocalYaw - e.rig.root.rotation.y), Math.cos(targetLocalYaw - e.rig.root.rotation.y)) * Math.min(1, dt * 6);
        e.aimBlend += (1.0 - e.aimBlend) * Math.min(1, dt * 7);
        e.neckYaw += (0 - e.neckYaw) * Math.min(1, dt * 8);

        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.role === 'boss' ? (0.48 + Math.random() * 0.35) : (0.85 + Math.random() * 0.55);
          e.rig.mf.visible = true;
          e.mfTimer = 0.055;
          if (onEnemyShot) {
            const start = new THREE.Vector3(e.worldPos.x, e.worldPos.y + 1.38, e.worldPos.z);
            const end = new THREE.Vector3(playerPos.x, playerPos.y + playerEyeY - 0.25, playerPos.z);
            const hitProb = e.role === 'boss' ? 0.36 : 0.26;
            const hit = Math.random() < hitProb;
            const dmg = hit ? (e.role === 'boss' ? 10 : 7) : 0;
            onEnemyShot(e, start, end, hit, dmg);
          }
        }
      } else {
        e.aimBlend += (0.15 - e.aimBlend) * Math.min(1, dt * 5);
        // Relaxed watch over the rugby pitch + natural neck scanning left/right!
        e.neckYaw = Math.sin(elapsed * 0.7 + e.phase) * 0.55;
      }

      e.phase += dt * 1.4;
      updateImportedCharacter(e.rig, dt, {
        speedNorm: 0,
        aimBlend: e.aimBlend,
        crouchBlend: 0,
        fireKick: e.mfTimer > 0 ? 0.85 : 0,
        hitFlinch: e.hitFlash > 0 ? 0.75 : 0,
        neckYaw: e.neckYaw,
        neckPitch: engaged ? 0 : -0.14,
        elapsed,
      });
    }
  }
}
