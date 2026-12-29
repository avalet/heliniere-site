import * as THREE from 'three';
import { MAP_CONFIG } from './config.js';

function createGroundTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Map world (-80..80) to canvas (0..1024)
  const w2c = (v) => ((v + MAP_CONFIG.half) / MAP_CONFIG.size) * size;
  const scale = size / MAP_CONFIG.size;

  // Base emerald fantasy turf
  const bg = ctx.createLinearGradient(0, size, size, 0);
  bg.addColorStop(0, '#1f5438');
  bg.addColorStop(0.5, '#2b6b42');
  bg.addColorStop(1, '#3b5836');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle turf grain patches
  for (let i = 0; i < 650; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const rx = Math.abs(x) * size;
    const ry = Math.abs(y) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(134, 239, 172, 0.06)' : 'rgba(15, 45, 25, 0.09)';
    ctx.beginPath();
    ctx.arc(rx, ry, 10 + (i % 24), 0, Math.PI * 2);
    ctx.fill();
  }

  // Diagonal fantasy river bed (from NW -78,-78 to SE 78,78)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#c2a673';
  ctx.lineWidth = 17 * scale;
  ctx.beginPath();
  ctx.moveTo(w2c(-76), w2c(-76));
  ctx.lineTo(w2c(76), w2c(76));
  ctx.stroke();

  ctx.strokeStyle = '#1b6d8f';
  ctx.lineWidth = 12 * scale;
  ctx.beginPath();
  ctx.moveTo(w2c(-76), w2c(-76));
  ctx.lineTo(w2c(76), w2c(76));
  ctx.stroke();
  ctx.restore();

  // Helper to paint stone road lane
  const paintLane = (pts, width, borderColor, fillColor) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(w2c(p.x), w2c(p.z));
      else ctx.lineTo(w2c(p.x), w2c(p.z));
    });
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = (width + 2.4) * scale;
    ctx.stroke();
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = width * scale;
    ctx.stroke();
    ctx.restore();
  };

  // Three lanes
  paintLane(MAP_CONFIG.lanes.top, 11.5, '#7c6a4b', '#cbb589');
  paintLane(MAP_CONFIG.lanes.bot, 11.5, '#7c6a4b', '#cbb589');
  paintLane(MAP_CONFIG.lanes.mid, 12.2, '#7d6b4d', '#d6c299');

  // Center Mid Plaza ring
  ctx.save();
  ctx.translate(w2c(0), w2c(0));
  ctx.fillStyle = '#c9b48a';
  ctx.beginPath();
  ctx.arc(0, 0, 14 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 11 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 6.5 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Blue Dawn Base Plaza
  const paintBase = (cx, cz, inner, ring) => {
    ctx.save();
    ctx.translate(w2c(cx), w2c(cz));
    ctx.fillStyle = '#9aa8b8';
    ctx.beginPath();
    ctx.arc(0, 0, 26 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(0, 0, 22 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ring;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 16 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  paintBase(MAP_CONFIG.blueBase.x, MAP_CONFIG.blueBase.z, '#1f3b5c', '#38bdf8');
  paintBase(MAP_CONFIG.redBase.x, MAP_CONFIG.redBase.z, '#52252a', '#f87171');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeWorldBarSprite(width = 3.6, height = 0.52) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 24;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width, height, 1);
  sprite.renderOrder = 10;

  const update = (ratio, color, label = '') => {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'rgba(5, 10, 20, 0.85)';
    ctx.fillRect(2, 4, 156, 16);
    const pct = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = color;
    ctx.fillRect(5, 7, Math.round(150 * pct), 10);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 4, 156, 16);
    if (label) {
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 80, 12);
    }
    tex.needsUpdate = true;
  };

  return { sprite, update };
}

function buildTowerEntity(def, isNexus, shadowOn) {
  const group = new THREE.Group();
  group.position.set(def.x, 0, def.z);
  const isBlue = def.team === 'blue';
  const teamColor = isBlue ? 0x38bdf8 : 0xf87171;
  const accentColor = isBlue ? 0x0284c7 : 0xdc2626;
  const stoneMat = new THREE.MeshStandardMaterial({
    color: isBlue ? 0xdbeafe : 0xfee2e2,
    roughness: 0.72,
    metalness: 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isBlue ? 0x1d4ed8 : 0xb91c1c,
    roughness: 0.45,
    metalness: 0.35,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    emissive: accentColor,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.45,
  });

  if (isNexus) {
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.4, 1.1, 8), stoneMat);
    base1.position.y = 0.55;
    base1.castShadow = shadowOn;
    base1.receiveShadow = true;
    group.add(base1);

    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.6, 1.2, 8), trimMat);
    base2.position.y = 1.65;
    base2.castShadow = shadowOn;
    group.add(base2);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 0), crystalMat);
    crystal.position.y = 5.4;
    crystal.castShadow = shadowOn;
    group.add(crystal);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.6, 0.22, 8, 28),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.35, metalness: 0.7, roughness: 0.25 })
    );
    ring.position.y = 5.4;
    ring.rotation.x = Math.PI * 0.42;
    group.add(ring);

    const rangeRingMat = new THREE.MeshBasicMaterial({
      color: teamColor,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rangeRing = new THREE.Mesh(new THREE.RingGeometry(def.range - 0.35, def.range, 48), rangeRingMat);
    rangeRing.rotation.x = -Math.PI / 2;
    rangeRing.position.y = 0.08;
    group.add(rangeRing);

    const bar = makeWorldBarSprite(5.2, 0.65);
    bar.sprite.position.y = 9.5;
    bar.update(1, isBlue ? '#38bdf8' : '#f87171', isBlue ? 'DAWN NEXUS' : 'DUSK NEXUS');
    group.add(bar.sprite);

    return {
      ...def,
      isNexus: true,
      hp: def.maxHp,
      alive: true,
      cooldown: 0,
      target: null,
      group,
      crystal,
      ring,
      rangeRingMat,
      defaultColor: teamColor,
      bar,
      barColor: isBlue ? '#38bdf8' : '#f87171',
      label: isBlue ? 'DAWN NEXUS' : 'DUSK NEXUS',
      turretOrigin: new THREE.Vector3(def.x, 5.4, def.z),
      radius: 4.5,
      bodyHeight: 5.0,
    };
  }

  // Standard lane turret
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 1.0, 8), stoneMat);
  plinth.position.y = 0.5;
  plinth.castShadow = shadowOn;
  plinth.receiveShadow = true;
  group.add(plinth);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.0, 5.6, 8), stoneMat);
  shaft.position.y = 3.6;
  shaft.castShadow = shadowOn;
  shaft.receiveShadow = true;
  group.add(shaft);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.65, 1.1, 8), trimMat);
  crown.position.y = 6.5;
  crown.castShadow = shadowOn;
  group.add(crown);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), crystalMat);
  crystal.position.y = 8.4;
  crystal.castShadow = shadowOn;
  group.add(crystal);

  const rangeRingMat = new THREE.MeshBasicMaterial({
    color: teamColor,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rangeRing = new THREE.Mesh(new THREE.RingGeometry(def.range - 0.3, def.range, 48), rangeRingMat);
  rangeRing.rotation.x = -Math.PI / 2;
  rangeRing.position.y = 0.08;
  group.add(rangeRing);

  const bar = makeWorldBarSprite(3.6, 0.48);
  bar.sprite.position.y = 10.6;
  bar.update(1, isBlue ? '#38bdf8' : '#f87171', 'TOWER');
  group.add(bar.sprite);

  return {
    ...def,
    isNexus: false,
    hp: def.maxHp,
    alive: true,
    cooldown: 0,
    target: null,
    group,
    crystal,
    ring: null,
    rangeRingMat,
    defaultColor: teamColor,
    bar,
    barColor: isBlue ? '#38bdf8' : '#f87171',
    label: `${def.lane.toUpperCase()} TOWER`,
    turretOrigin: new THREE.Vector3(def.x, 8.4, def.z),
    radius: 2.8,
    bodyHeight: 6.5,
  };
}

export function createWorld(scene, quality = 'high') {
  const shadowOn = quality === 'high';
  const colliders = [];

  // Ground plane
  const groundTex = createGroundTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(MAP_CONFIG.size, MAP_CONFIG.size),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92, metalness: 0.02 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Subtle translucent shimmering river plane along the diagonal
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.42,
    roughness: 0.15,
    metalness: 0.35,
  });
  const riverLen = Math.hypot(152, 152);
  const riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, riverLen), riverMat);
  riverMesh.rotation.x = -Math.PI / 2;
  riverMesh.rotation.z = Math.PI / 4;
  riverMesh.position.y = 0.04;
  scene.add(riverMesh);

  // Outer perimeter cliffs & decorative fantasy obelisks
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x36475a, roughness: 0.9 });
  const trimWallMat = new THREE.MeshStandardMaterial({ color: 0x56697e, roughness: 0.8 });
  const half = MAP_CONFIG.half;
  const wallSegments = [
    { x: 0, z: -half - 3, w: MAP_CONFIG.size + 12, d: 6 },
    { x: 0, z: half + 3, w: MAP_CONFIG.size + 12, d: 6 },
    { x: -half - 3, z: 0, w: 6, d: MAP_CONFIG.size + 12 },
    { x: half + 3, z: 0, w: 6, d: MAP_CONFIG.size + 12 },
  ];
  wallSegments.forEach((s) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s.w, 8.5, s.d), wallMat);
    m.position.set(s.x, 4.25, s.z);
    m.receiveShadow = true;
    scene.add(m);
  });

  // Perimeter obelisk accents
  const obGeo = new THREE.ConeGeometry(1.8, 12, 4);
  for (let i = -3; i <= 3; i += 2) {
    const p = i * 22;
    [
      [p, -half - 1],
      [p, half + 1],
      [-half - 1, p],
      [half + 1, p],
    ].forEach(([ox, oz]) => {
      const ob = new THREE.Mesh(obGeo, trimWallMat);
      ob.position.set(ox, 9.5, oz);
      scene.add(ob);
    });
  }

  // Symmetrical jungle rock dividers (with colliders)
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x58646e, roughness: 0.88, metalness: 0.06 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x3b7a4a, roughness: 0.92 });
  MAP_CONFIG.obstacles.forEach((o) => {
    const rock = new THREE.Mesh(new THREE.BoxGeometry(o.w, 4.4, o.d), rockMat);
    rock.position.set(o.x, 2.2, o.z);
    rock.castShadow = shadowOn;
    rock.receiveShadow = true;
    scene.add(rock);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(o.w * 0.96, 0.8, o.d * 0.96), mossMat);
    cap.position.set(o.x, 4.65, o.z);
    cap.receiveShadow = true;
    scene.add(cap);

    // Subtle glowing tree silhouette on jungle rocks
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.65, 2.4, 6),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95 })
    );
    trunk.position.set(o.x, 6.1, o.z);
    scene.add(trunk);

    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.3, 0),
      new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.8 })
    );
    crown.position.set(o.x, 8.2, o.z);
    crown.castShadow = shadowOn;
    scene.add(crown);

    colliders.push({ type: 'box', minX: o.x - o.w / 2, maxX: o.x + o.w / 2, minZ: o.z - o.d / 2, maxZ: o.z + o.d / 2 });
  });

  // Stealth Brush patches (layered emerald foliage)
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88 });
  const bushTipMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85, transparent: true, opacity: 0.88 });
  const bushGroups = [];
  MAP_CONFIG.brushes.forEach((b) => {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    const pad = new THREE.Mesh(
      new THREE.CircleGeometry(b.r, 16),
      new THREE.MeshBasicMaterial({ color: 0x14532d, transparent: true, opacity: 0.52 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.06;
    g.add(pad);

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const dist = i === 0 ? 0 : b.r * 0.55;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.1 + (i % 2) * 0.5, 5), i % 2 === 0 ? bushMat : bushTipMat);
      tuft.position.set(Math.cos(ang) * dist, 1.0, Math.sin(ang) * dist);
      tuft.rotation.y = ang;
      g.add(tuft);
    }
    scene.add(g);
    bushGroups.push(g);
  });

  // Glowing healing fountains at Blue & Red bases
  const makeFountain = (pos, color) => {
    const g = new THREE.Group();
    g.position.set(pos.x, 0.12, pos.z);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(MAP_CONFIG.fountainRadius * 0.65, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    g.add(disc);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(MAP_CONFIG.fountainRadius * 0.65, 0.22, 8, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    scene.add(g);
    return { x: pos.x, z: pos.z, radius: MAP_CONFIG.fountainRadius, ring };
  };

  const fountains = {
    blue: makeFountain({ x: -70, z: 70 }, 0x38bdf8),
    red: makeFountain({ x: 70, z: -70 }, 0xf87171),
  };

  // Towers & Nexuses
  const towers = MAP_CONFIG.towers.map((def) => {
    const t = buildTowerEntity(def, false, shadowOn);
    scene.add(t.group);
    colliders.push({ type: 'circle', x: def.x, z: def.z, r: 2.55 });
    return t;
  });

  const nexuses = {
    blue: buildTowerEntity({ id: 'b-nexus', team: 'blue', lane: 'base', x: MAP_CONFIG.blueBase.x, z: MAP_CONFIG.blueBase.z, ...MAP_CONFIG.nexusStats }, true, shadowOn),
    red: buildTowerEntity({ id: 'r-nexus', team: 'red', lane: 'base', x: MAP_CONFIG.redBase.x, z: MAP_CONFIG.redBase.z, ...MAP_CONFIG.nexusStats }, true, shadowOn),
  };
  scene.add(nexuses.blue.group);
  scene.add(nexuses.red.group);
  colliders.push({ type: 'circle', x: nexuses.blue.x, z: nexuses.blue.z, r: 4.4 });
  colliders.push({ type: 'circle', x: nexuses.red.x, z: nexuses.red.z, r: 4.4 });

  // Mid arena floating crystal landmark
  const midSign = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.2, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })
  );
  midSign.rotation.x = -Math.PI / 2;
  midSign.position.y = 0.07;
  scene.add(midSign);

  const resolveCollision = (pos, radius = 0.85) => {
    const limit = MAP_CONFIG.half - 2.0 - radius;
    if (pos.x < -limit) pos.x = -limit;
    if (pos.x > limit) pos.x = limit;
    if (pos.z < -limit) pos.z = -limit;
    if (pos.z > limit) pos.z = limit;

    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (col.type === 'circle') {
        const dx = pos.x - col.x;
        const dz = pos.z - col.z;
        const dist = Math.hypot(dx, dz);
        const minD = col.r + radius;
        if (dist < minD && dist > 0.0001) {
          const push = minD - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        }
      } else {
        const cx = Math.max(col.minX, Math.min(col.maxX, pos.x));
        const cz = Math.max(col.minZ, Math.min(col.maxZ, pos.z));
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            pos.x = cx + (dx / dist) * radius;
            pos.z = cz + (dz / dist) * radius;
          } else {
            // Inside box fallback: push to nearest edge
            const dL = pos.x - col.minX;
            const dR = col.maxX - pos.x;
            const dT = pos.z - col.minZ;
            const dB = col.maxZ - pos.z;
            const m = Math.min(dL, dR, dT, dB);
            if (m === dL) pos.x = col.minX - radius;
            else if (m === dR) pos.x = col.maxX + radius;
            else if (m === dT) pos.z = col.minZ - radius;
            else pos.z = col.maxZ + radius;
          }
        }
      }
    }
  };

  const isInBrush = (pos) => {
    for (let i = 0; i < MAP_CONFIG.brushes.length; i++) {
      const b = MAP_CONFIG.brushes[i];
      if (Math.hypot(pos.x - b.x, pos.z - b.z) <= b.r) return true;
    }
    return false;
  };

  const updateWorld = (dt, time) => {
    // Animate river shimmer
    riverMat.opacity = 0.36 + Math.sin(time * 1.8) * 0.07;

    // Spin tower & nexus crystals
    towers.forEach((t, idx) => {
      if (!t.alive) return;
      t.crystal.rotation.y += dt * 1.3;
      t.crystal.position.y = 8.4 + Math.sin(time * 2.4 + idx) * 0.25;
    });

    ['blue', 'red'].forEach((k) => {
      const nx = nexuses[k];
      if (!nx.alive) return;
      nx.crystal.rotation.y += dt * 0.9;
      nx.crystal.position.y = 5.4 + Math.sin(time * 2.0) * 0.32;
      if (nx.ring) nx.ring.rotation.z += dt * 0.65;
      fountains[k].ring.scale.setScalar(1 + Math.sin(time * 2.8) * 0.04);
    });

    // Subtle brush sway
    bushGroups.forEach((bg, idx) => {
      bg.rotation.y = Math.sin(time * 0.9 + idx) * 0.03;
    });

    midSign.rotation.z += dt * 0.25;
  };

  const resetStructures = () => {
    [...towers, nexuses.blue, nexuses.red].forEach((s) => {
      s.hp = s.maxHp;
      s.alive = true;
      s.cooldown = 0;
      s.target = null;
      s.crystal.visible = true;
      s.rangeRingMat.color.setHex(s.defaultColor);
      s.rangeRingMat.opacity = s.isNexus ? 0.22 : 0.2;
      s.bar.sprite.visible = true;
      s.bar.update(1, s.barColor, s.label);
    });
  };

  return {
    colliders,
    brushes: MAP_CONFIG.brushes,
    towers,
    nexuses,
    fountains,
    updateWorld,
    resolveCollision,
    isInBrush,
    resetStructures,
  };
}
