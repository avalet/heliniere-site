/* Domaine — Living World Simulation (Walking Animals, Contextual NPCs, Wedding Parties, Traveling Wind & Bird Flocks) */
import * as THREE from "three";

const LAND_ANIMALS = new Set(["horse", "cow", "deer", "sheep", "dog", "cat", "peacock"]);

function createHumanNPC(role = "guest", seed = 1) {
  const g = new THREE.Group();
  const palettes = {
    bride: { top: "#faf6ee", skirt: "#faf6ee", hair: "#4a3322", skin: "#f0cbb0", dress: true, veil: true },
    groom: { top: "#202733", skirt: "#202733", hair: "#2b2018", skin: "#e8bea2", dress: false },
    gardener: { top: "#4f6d48", skirt: "#6b5a42", hair: "#5c422c", skin: "#e2b28e", hat: "#d8be82" },
    stable: { top: "#7a4d32", skirt: "#3f4650", hair: "#3d2c20", skin: "#e6b898", hat: "#3b2c20" },
    kid: { top: seed % 2 ? "#c96f6b" : "#567ba6", skirt: "#d9d0bd", hair: "#543b24", skin: "#f2cfb4", scale: 0.68 },
    couple_a: { top: "#3d5e7a", skirt: "#4a4f57", hair: "#35261b", skin: "#ecc3a5" },
    couple_b: { top: "#c77d8a", skirt: "#e8dfc9", hair: "#6b482e", skin: "#f2cdb2", dress: true },
    guest: {
      top: ["#486581", "#b56576", "#3d7068", "#c99a45", "#6d597a", "#2b3a4a"][seed % 6],
      skirt: ["#ede5d4", "#2e3540", "#d4c3b2", "#4b5563"][seed % 4],
      hair: ["#2c1f16", "#5c4028", "#8f6b3e", "#3d2c24"][seed % 4],
      skin: ["#f2cfb4", "#e6b898", "#c9916d", "#f0c7a8"][seed % 4],
      dress: seed % 2 === 0,
    },
  };
  const pal = palettes[role] || palettes.guest;
  const sc = pal.scale || 1.0;

  const skinMat = new THREE.MeshStandardMaterial({ color: pal.skin, roughness: 0.72 });
  const topMat = new THREE.MeshStandardMaterial({ color: pal.top, roughness: 0.78 });
  const botMat = new THREE.MeshStandardMaterial({ color: pal.skirt, roughness: 0.82 });
  const hairMat = new THREE.MeshStandardMaterial({ color: pal.hair, roughness: 0.88 });

  // Articulated legs
  const legGeo = new THREE.CylinderGeometry(0.065, 0.055, 0.68, 6);
  const legL = new THREE.Mesh(legGeo, botMat);
  legL.position.set(-0.09, 0.34, 0);
  const legR = new THREE.Mesh(legGeo, botMat);
  legR.position.set(0.09, 0.34, 0);
  g.add(legL, legR);

  // Torso / dress skirt
  if (pal.dress) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 0.78, 8), botMat);
    skirt.position.y = 0.62;
    g.add(skirt);
  }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.56, 8), topMat);
  torso.position.y = 1.06;
  g.add(torso);

  // Arms
  const armGeo = new THREE.CylinderGeometry(0.045, 0.04, 0.5, 6);
  const armL = new THREE.Mesh(armGeo, topMat);
  armL.position.set(-0.22, 1.04, 0);
  const armR = new THREE.Mesh(armGeo, topMat);
  armR.position.set(0.22, 1.04, 0);
  g.add(armL, armR);

  // Head & hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skinMat);
  head.position.y = 1.5;
  g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.y = 1.52;
  g.add(hair);

  if (pal.hat) {
    const hatMat = new THREE.MeshStandardMaterial({ color: pal.hat, roughness: 0.86 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 12), hatMat);
    brim.position.y = 1.63;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.14, 10), hatMat);
    crown.position.y = 1.71;
    g.add(brim, crown);
  }
  if (pal.veil) {
    const veil = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.72),
      new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    veil.position.set(0, 1.24, -0.18);
    veil.rotation.x = 0.2;
    g.add(veil);
  }

  g.scale.setScalar(sc);
  g.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = false;
    }
  });
  g.userData.limbs = { legL, legR, armL, armR };
  g.userData.role = role;
  return g;
}

function createBird() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: "#2d3538", side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 4), mat);
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const wGeo = new THREE.PlaneGeometry(0.55, 0.2);
  const wingL = new THREE.Mesh(wGeo, mat);
  wingL.position.set(-0.26, 0, 0);
  const wingR = new THREE.Mesh(wGeo, mat);
  wingR.position.set(0.26, 0, 0);
  g.add(wingL, wingR);
  g.userData.wingL = wingL;
  g.userData.wingR = wingR;
  return g;
}

export class DomaineSimulation {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;
    this.liteMode = false;

    this.npcGroup = new THREE.Group();
    this.birdGroup = new THREE.Group();
    scene.add(this.npcGroup);
    scene.add(this.birdGroup);

    this.animalStates = new Map(); // uid -> { homeX, homeZ, tx, tz, state, timer, speed, phase, roamRad }
    this.npcs = [];
    this.birds = [];
    this.weddingBurstUntil = 0;
    this.lastNpcSignature = "";
    this.landmarks = [{ x: 0, z: 0 }];
  }

  setTerrain(terrain) {
    this.terrain = terrain;
  }

  setLiteMode(on) {
    this.liteMode = Boolean(on);
    this.lastNpcSignature = "";
  }

  triggerWeddingCelebration() {
    this.weddingBurstUntil = performance.now() + 90000;
    this.lastNpcSignature = "";
  }

  syncWorld(placed, getDef) {
    const alive = new Set();
    let houseCount = 0;
    let chateauCount = 0;
    let weddingCount = 0;
    let gardenCount = 0;
    let stableCount = 0;
    let sportCount = 0;
    let treeCount = 0;
    const landmarks = [];

    for (const p of placed) {
      alive.add(p.uid);
      const def = getDef(p.id);
      const k = def.kind;

      if (k === "house") { houseCount++; landmarks.push({ x: p.x, z: p.z, type: "house" }); }
      if (k === "chateau_wing" || k === "turret") { chateauCount++; landmarks.push({ x: p.x, z: p.z, type: "chateau" }); }
      if (k === "marquee" || k === "chapel") { weddingCount++; landmarks.push({ x: p.x, z: p.z, type: "wedding" }); }
      if (k === "parterre" || k === "orangerie" || k === "greenhouse" || k === "dining" || k === "pergola" || k === "gazebo" || k === "fountain") {
        gardenCount++;
        landmarks.push({ x: p.x, z: p.z, type: "garden" });
      }
      if (k === "horse" || k === "riding_arena") { stableCount++; landmarks.push({ x: p.x, z: p.z, type: "stable" }); }
      if (k === "tennis" || k === "boulodrome" || k === "pool") { sportCount++; landmarks.push({ x: p.x, z: p.z, type: "sport" }); }
      if (k === "tree") treeCount++;

      // Register walking animals & gliding swans
      if ((LAND_ANIMALS.has(k) || k === "swan") && !this.animalStates.has(p.uid)) {
        const roamRad = k === "dog" ? 12 : (k === "horse" || k === "deer" ? 11 : (k === "swan" ? 2.4 : 7.5));
        this.animalStates.set(p.uid, {
          kind: k,
          homeX: p.x,
          homeZ: p.z,
          tx: p.x,
          tz: p.z,
          state: "idle",
          timer: 1.5 + Math.random() * 4,
          speed: k === "horse" ? 1.85 : (k === "dog" ? 2.1 : (k === "cat" ? 1.3 : 1.05)),
          phase: Math.random() * Math.PI * 2,
          roamRad,
        });
      }
    }

    // Drop deleted animals
    for (const uid of [...this.animalStates.keys()]) {
      if (!alive.has(uid)) this.animalStates.delete(uid);
    }

    this.landmarks = landmarks.length ? landmarks : [{ x: 0, z: 0, type: "center" }];

    // Build contextual NPC roster (couple -> family -> estate staff -> wedding party!)
    const weddingActive = weddingCount > 0 || performance.now() < this.weddingBurstUntil;
    const sig = `${houseCount}:${chateauCount}:${weddingActive ? 1 : 0}:${gardenCount > 0 ? 1 : 0}:${stableCount > 0 ? 1 : 0}:${sportCount > 0 ? 1 : 0}:${this.liteMode ? 1 : 0}`;
    if (sig !== this.lastNpcSignature) {
      this.lastNpcSignature = sig;
      this._rebuildNPCs({ houseCount, chateauCount, weddingActive, gardenCount, stableCount, sportCount });
    }

    // Dynamic birds scale with placed trees!
    const targetBirds = Math.max(4, Math.min(this.liteMode ? 12 : 34, 4 + Math.floor(treeCount * 0.72)));
    this._syncBirds(targetBirds);

    return { treeCount };
  }

  _rebuildNPCs({ houseCount, chateauCount, weddingActive, gardenCount, stableCount, sportCount }) {
    while (this.npcGroup.children.length > 0) {
      this.npcGroup.remove(this.npcGroup.children.pop());
    }
    this.npcs = [];

    const roles = [];
    if (houseCount === 1 && chateauCount === 0) {
      // Small house -> couple!
      roles.push("couple_a", "couple_b");
    } else if (houseCount >= 2 || chateauCount === 1) {
      // Bigger house -> family!
      roles.push("couple_a", "couple_b", "kid", "kid");
    } else if (chateauCount >= 2) {
      // Grand château -> larger family + guests!
      roles.push("couple_a", "couple_b", "kid", "kid", "guest", "guest", "guest");
    }
    if (gardenCount > 0) roles.push("gardener");
    if (stableCount > 0) roles.push("stable");
    if (sportCount > 0) roles.push("guest", "guest");
    if (weddingActive) {
      roles.push("bride", "groom", "guest", "guest", "guest", "guest", "guest");
    }

    const cap = this.liteMode ? 8 : 22;
    const finalRoles = roles.slice(0, cap);

    finalRoles.forEach((role, i) => {
      const lm = this.landmarks[i % this.landmarks.length];
      const ang = (i / Math.max(1, finalRoles.length)) * Math.PI * 2;
      const sx = lm.x + Math.cos(ang) * (4.5 + (i % 3) * 1.4);
      const sz = lm.z + Math.sin(ang) * (4.5 + (i % 3) * 1.4);
      const mesh = createHumanNPC(role, i + 1);
      const y = this.terrain ? this.terrain.getHeight(sx, sz) : 0;
      mesh.position.set(sx, Math.max(0, y), sz);
      this.npcGroup.add(mesh);

      this.npcs.push({
        mesh,
        role,
        tx: sx,
        tz: sz,
        state: "idle",
        timer: 1 + Math.random() * 4,
        speed: role === "kid" ? 2.0 : (role === "bride" ? 1.05 : 1.35),
        phase: Math.random() * Math.PI * 2,
      });
    });
  }

  _syncBirds(targetCount) {
    while (this.birds.length > targetCount) {
      const b = this.birds.pop();
      this.birdGroup.remove(b.mesh);
    }
    const span = this.terrain ? this.terrain.bounds * 0.85 : 55;
    while (this.birds.length < targetCount) {
      const mesh = createBird();
      const b = {
        mesh,
        cx: (Math.random() - 0.5) * span * 0.8,
        cz: (Math.random() - 0.5) * span * 0.8,
        radius: 10 + Math.random() * 24,
        alt: 13 + Math.random() * 14,
        ang: Math.random() * Math.PI * 2,
        speed: 0.25 + Math.random() * 0.35,
        flapSpeed: 8 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
      };
      this.birdGroup.add(mesh);
      this.birds.push(b);
    }
  }

  update(dt, elapsed, placed, weather = "none", selectedUid = null) {
    const windMult = weather === "rain" ? 1.9 : (weather === "drought" ? 1.35 : (weather === "snow" ? 0.65 : 1.0));
    const bounds = this.terrain ? this.terrain.bounds - 3 : 64;

    // 1. Coherent traveling wind on trees & autonomous walking animals
    for (const entry of placed) {
      const obj = entry.obj;
      if (obj.userData.sway) {
        const gust = Math.sin(elapsed * 1.1 + obj.position.x * 0.065 + obj.position.z * 0.045)
          + 0.42 * Math.sin(elapsed * 2.4 + (obj.userData.swayPhase || 0));
        obj.rotation.z = gust * 0.018 * windMult;
        obj.rotation.x = Math.cos(elapsed * 0.85 + obj.position.z * 0.05) * 0.01 * windMult;
      }

      const st = this.animalStates.get(entry.uid);
      if (!st || entry.uid === selectedUid) continue;

      if (st.kind === "swan") {
        // Gentle figure-8 water glide
        const t = elapsed * 0.32 + st.phase;
        const nx = st.homeX + Math.sin(t) * st.roamRad;
        const nz = st.homeZ + Math.sin(t * 2) * (st.roamRad * 0.45);
        const dx = nx - obj.position.x;
        const dz = nz - obj.position.z;
        obj.position.x = nx;
        obj.position.z = nz;
        obj.position.y = Math.sin(elapsed * 1.6 + st.phase) * 0.04;
        if (dx * dx + dz * dz > 1e-6) obj.rotation.y = Math.atan2(dx, dz);
        entry.x = nx; entry.z = nz;
        continue;
      }

      st.timer -= dt;
      if (st.state === "idle") {
        // Subtle idle graze bob
        obj.rotation.x = Math.sin(elapsed * 1.1 + st.phase) * 0.02;
        if (st.timer <= 0) {
          for (let tries = 0; tries < 6; tries++) {
            const ang = Math.random() * Math.PI * 2;
            const d = 1.8 + Math.random() * st.roamRad;
            const tx = THREE.MathUtils.clamp(st.homeX + Math.cos(ang) * d, -bounds, bounds);
            const tz = THREE.MathUtils.clamp(st.homeZ + Math.sin(ang) * d, -bounds, bounds);
            const ty = this.terrain ? this.terrain.getHeight(tx, tz) : 0;
            if (ty > -0.22) {
              st.tx = tx; st.tz = tz;
              st.state = "walk";
              st.timer = 4 + Math.random() * 5;
              break;
            }
          }
          if (st.state === "idle") st.timer = 2.5;
        }
      } else {
        const dx = st.tx - obj.position.x;
        const dz = st.tz - obj.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.4 || st.timer <= 0) {
          st.state = "idle";
          st.timer = 2.5 + Math.random() * 5.0;
          obj.rotation.x = 0;
        } else {
          const step = Math.min(dist, st.speed * dt);
          const nx = obj.position.x + (dx / dist) * step;
          const nz = obj.position.z + (dz / dist) * step;
          const ny = this.terrain ? this.terrain.getHeight(nx, nz) : 0;
          if (ny < -0.22) {
            st.state = "idle";
            st.timer = 1.5;
          } else {
            obj.position.set(nx, ny + Math.abs(Math.sin(elapsed * 6.5 + st.phase)) * 0.045, nz);
            const targetRot = Math.atan2(dx, dz);
            const diff = Math.atan2(Math.sin(targetRot - obj.rotation.y), Math.cos(targetRot - obj.rotation.y));
            obj.rotation.y += diff * Math.min(1, dt * 4.2);
            obj.rotation.x = 0;
            entry.x = nx; entry.z = nz;
          }
        }
      }
    }

    // 2. Contextual Estate NPCs strolling between landmarks
    for (const n of this.npcs) {
      n.timer -= dt;
      const { legL, legR, armL, armR } = n.mesh.userData.limbs;
      if (n.state === "idle") {
        legL.rotation.x *= 0.85; legR.rotation.x *= 0.85;
        armL.rotation.x *= 0.85; armR.rotation.x *= 0.85;
        if (n.timer <= 0 && this.landmarks.length > 0) {
          const lm = this.landmarks[Math.floor(Math.random() * this.landmarks.length)];
          const ang = Math.random() * Math.PI * 2;
          const tx = THREE.MathUtils.clamp(lm.x + Math.cos(ang) * (3.5 + Math.random() * 6.5), -bounds, bounds);
          const tz = THREE.MathUtils.clamp(lm.z + Math.sin(ang) * (3.5 + Math.random() * 6.5), -bounds, bounds);
          const ty = this.terrain ? this.terrain.getHeight(tx, tz) : 0;
          if (ty > -0.18) {
            n.tx = tx; n.tz = tz; n.state = "walk"; n.timer = 8 + Math.random() * 8;
          } else {
            n.timer = 1.8;
          }
        }
      } else {
        const dx = n.tx - n.mesh.position.x;
        const dz = n.tz - n.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.45 || n.timer <= 0) {
          n.state = "idle";
          n.timer = 3 + Math.random() * 5;
        } else {
          const step = Math.min(dist, n.speed * dt);
          const nx = n.mesh.position.x + (dx / dist) * step;
          const nz = n.mesh.position.z + (dz / dist) * step;
          const ny = this.terrain ? this.terrain.getHeight(nx, nz) : 0;
          if (ny < -0.2) {
            n.state = "idle"; n.timer = 1.2;
          } else {
            n.mesh.position.set(nx, ny, nz);
            const targetRot = Math.atan2(dx, dz);
            const diff = Math.atan2(Math.sin(targetRot - n.mesh.rotation.y), Math.cos(targetRot - n.mesh.rotation.y));
            n.mesh.rotation.y += diff * Math.min(1, dt * 5);
            const sw = Math.sin(elapsed * 6.8 + n.phase) * 0.42;
            legL.rotation.x = sw; legR.rotation.x = -sw;
            armL.rotation.x = -sw * 0.7; armR.rotation.x = sw * 0.7;
          }
        }
      }
    }

    // 3. Flapping Bird Flocks circling estate skies
    for (const b of this.birds) {
      b.ang += b.speed * dt;
      const nx = b.cx + Math.cos(b.ang) * b.radius;
      const nz = b.cz + Math.sin(b.ang * 0.8) * b.radius;
      const ny = b.alt + Math.sin(elapsed * 1.1 + b.phase) * 1.8;
      const dx = nx - b.mesh.position.x;
      const dz = nz - b.mesh.position.z;
      b.mesh.position.set(nx, ny, nz);
      if (dx * dx + dz * dz > 1e-6) b.mesh.rotation.y = Math.atan2(dx, dz);
      const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * 0.65;
      b.mesh.userData.wingL.rotation.z = flap;
      b.mesh.userData.wingR.rotation.z = -flap;
    }
  }

  reseatAnimalHome(uid, x, z) {
    const st = this.animalStates.get(uid);
    if (st) { st.homeX = x; st.homeZ = z; st.tx = x; st.tz = z; st.state = "idle"; }
  }

  getCounts() {
    return { npcs: this.npcs.length, animals: this.animalStates.size, birds: this.birds.length };
  }
}
