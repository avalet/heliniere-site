import * as THREE from 'three';

function createOverheadBar(width = 2.6, height = 0.48, isHero = false) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = isHero ? 36 : 20;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width, height, 1);
  sprite.renderOrder = 11;

  const update = (hpRatio, color, shieldRatio = 0, label = '') => {
    ctx.clearRect(0, 0, c.width, c.height);
    if (isHero) {
      if (label) {
        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.fillText(label, 80, 12);
      }
      ctx.fillStyle = 'rgba(6, 12, 22, 0.88)';
      ctx.fillRect(6, 16, 148, 15);
      const hpW = Math.round(142 * Math.max(0, Math.min(1, hpRatio)));
      ctx.fillStyle = color;
      ctx.fillRect(9, 19, hpW, 9);
      if (shieldRatio > 0) {
        const shW = Math.round(142 * Math.min(1, shieldRatio));
        ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
        ctx.fillRect(9, 19, shW, 4);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(6, 16, 148, 15);
    } else {
      ctx.fillStyle = 'rgba(6, 12, 22, 0.82)';
      ctx.fillRect(4, 3, 152, 14);
      ctx.fillStyle = color;
      ctx.fillRect(7, 6, Math.round(146 * Math.max(0, Math.min(1, hpRatio))), 8);
    }
    tex.needsUpdate = true;
  };

  return { sprite, update };
}

export function createHeroMesh(team, classId, isPlayer = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isBlue = team === 'blue';
  const primaryHex = isBlue ? 0x2563eb : 0xdc2626;
  const trimHex = classId === 'paladin' ? 0xfbbf24 : classId === 'pyro' ? 0xf97316 : 0x38bdf8;
  const clothMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.45, metalness: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, emissive: trimHex, emissiveIntensity: 0.2, roughness: 0.35, metalness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });

  // Ground team halo ring
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.95, isPlayer ? 1.32 : 1.18, 28),
    new THREE.MeshBasicMaterial({
      color: isPlayer ? 0xfbbf24 : isBlue ? 0x38bdf8 : 0xf87171,
      transparent: true,
      opacity: isPlayer ? 0.82 : 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.08;
  root.add(halo);

  // Legs
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.9, 0.38), darkMat);
  leftLeg.position.set(-0.26, 0.45, 0);
  leftLeg.castShadow = true;
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.9, 0.38), darkMat);
  rightLeg.position.set(0.26, 0.45, 0);
  rightLeg.castShadow = true;
  body.add(rightLeg);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.56), clothMat);
  torso.position.y = 1.45;
  torso.castShadow = true;
  body.add(torso);

  // Pauldrons
  const pL = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), trimMat);
  pL.position.set(-0.62, 1.92, 0);
  body.add(pL);
  const pR = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), trimMat);
  pR.position.set(0.62, 1.92, 0);
  body.add(pR);

  // Cape
  const cape = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 1.05, 0.08),
    new THREE.MeshStandardMaterial({ color: isBlue ? 0x1e40af : 0x991b1b, roughness: 0.78 })
  );
  cape.position.set(0, 1.35, 0.34);
  cape.rotation.x = 0.18;
  body.add(cape);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), skinMat);
  head.position.y = 2.4;
  head.castShadow = true;
  body.add(head);

  // Class headgear
  if (classId === 'paladin') {
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.44, 0.42, 8), trimMat);
    helm.position.y = 2.52;
    body.add(helm);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 6), clothMat);
    plume.position.set(0, 2.95, 0.1);
    body.add(plume);
  } else if (classId === 'pyro') {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.95, 8), trimMat);
    hat.position.y = 2.95;
    body.add(hat);
  } else {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.65, 7), clothMat);
    hood.position.set(0, 2.66, 0.08);
    hood.rotation.x = -0.22;
    body.add(hood);
  }

  // Arms + Weapon pivots (face forward along -Z!)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.66, 1.82, 0);
  const lMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.28), clothMat);
  lMesh.position.y = -0.32;
  leftArm.add(lMesh);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.66, 1.82, 0);
  const rMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.28), clothMat);
  rMesh.position.y = -0.32;
  rightArm.add(rMesh);
  body.add(rightArm);

  if (classId === 'paladin') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 2.1), new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.4, metalness: 0.75, roughness: 0.2 }));
    blade.position.set(0, -0.5, -1.05);
    rightArm.add(blade);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.16), trimMat);
    shield.position.set(-0.22, -0.45, -0.28);
    leftArm.add(shield);
  } else if (classId === 'pyro') {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.3, 6), darkMat);
    staff.rotation.x = Math.PI / 2;
    staff.position.set(0, -0.45, -0.75);
    rightArm.add(staff);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    orb.position.set(0, -0.45, -1.95);
    rightArm.add(orb);
  } else {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 6, 14, Math.PI * 1.1), trimMat);
    bow.rotation.y = Math.PI / 2;
    bow.rotation.z = Math.PI * 0.45;
    bow.position.set(0, -0.4, -0.65);
    rightArm.add(bow);
  }

  // Buff / Shield / Recall visual meshes
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.26, wireframe: true })
  );
  shieldDome.position.y = 1.45;
  shieldDome.visible = false;
  root.add(shieldDome);

  const buffRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.2, 0.08, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  buffRing.rotation.x = Math.PI / 2;
  buffRing.position.y = 0.35;
  buffRing.visible = false;
  root.add(buffRing);

  const bar = createOverheadBar(2.7, 0.56, true);
  bar.sprite.position.y = 3.85;
  root.add(bar.sprite);

  return {
    root,
    body,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    cape,
    halo,
    shieldDome,
    buffRing,
    bar,
  };
}

export function animateHeroMesh(hero, dt, time) {
  const m = hero.visual;
  if (!m) return;

  if (!hero.alive) {
    m.body.visible = false;
    m.halo.visible = false;
    m.shieldDome.visible = false;
    m.buffRing.visible = false;
    m.bar.sprite.visible = false;
    return;
  }

  m.body.visible = true;
  m.halo.visible = true;
  m.bar.sprite.visible = true;
  m.shieldDome.visible = hero.shield > 0;
  m.buffRing.visible = hero.buffTimer > 0;

  if (hero.buffTimer > 0) {
    m.buffRing.rotation.z += dt * 3.0;
    m.buffRing.position.y = 0.4 + Math.sin(time * 5) * 0.14;
  }

  if (hero.shield > 0) {
    m.shieldDome.rotation.y += dt * 1.4;
  }

  // Locomotion animation: distinct Idle vs Walk (D) vs Run (C)
  if (hero.animSpeed > 0.25) {
    const isRun = hero.animMode === 'run';
    const freq = isRun ? 13.5 : 7.5;
    const amp = isRun ? 0.85 : 0.42;
    hero.stridePhase += dt * freq;
    const s = Math.sin(hero.stridePhase);
    m.leftLeg.rotation.x = s * amp;
    m.rightLeg.rotation.x = -s * amp;
    m.leftArm.rotation.x = -s * amp * 0.6;
    m.cape.rotation.x = isRun ? 0.62 : 0.32;
    m.body.rotation.x = isRun ? -0.18 : -0.05;
    m.body.position.y = Math.abs(s) * (isRun ? 0.18 : 0.08);
  } else {
    hero.stridePhase = 0;
    m.leftLeg.rotation.x *= 0.8;
    m.rightLeg.rotation.x *= 0.8;
    m.leftArm.rotation.x *= 0.8;
    m.cape.rotation.x = 0.16 + Math.sin(time * 2.2) * 0.04;
    m.body.rotation.x *= 0.82;
    m.body.position.y = Math.sin(time * 2.6 + hero.seed) * 0.04;
  }

  // Attack swing recoil
  if (hero.attackAnim > 0) {
    hero.attackAnim = Math.max(0, hero.attackAnim - dt * 5.0);
    m.rightArm.rotation.x = -Math.sin(hero.attackAnim * Math.PI) * 1.15;
  } else {
    m.rightArm.rotation.x *= 0.8;
  }

  // Subtle stealth fade when inside brush
  const targetScale = hero.inBrush ? 0.94 : 1.0;
  m.halo.material.opacity = hero.isPlayer
    ? hero.inBrush ? 0.35 : 0.82
    : hero.inBrush ? 0.18 : 0.48;
  m.body.scale.setScalar(targetScale);
}

export function createMinionMesh(team, kind = 'melee') {
  const root = new THREE.Group();
  const isBlue = team === 'blue';
  const mat = new THREE.MeshStandardMaterial({
    color: isBlue ? (kind === 'ranged' ? 0x0ea5e9 : 0x2563eb) : kind === 'ranged' ? 0xfb7185 : 0xdc2626,
    roughness: 0.55,
  });
  const body = new THREE.Mesh(
    kind === 'ranged' ? new THREE.ConeGeometry(0.55, 1.35, 6) : new THREE.BoxGeometry(0.9, 1.1, 0.9),
    mat
  );
  body.position.y = kind === 'ranged' ? 0.72 : 0.6;
  body.castShadow = true;
  root.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 8),
    new THREE.MeshStandardMaterial({ color: isBlue ? 0xe0f2fe : 0xfee2e2, roughness: 0.5 })
  );
  head.position.y = kind === 'ranged' ? 1.48 : 1.35;
  root.add(head);

  const bar = createOverheadBar(1.8, 0.24, false);
  bar.sprite.position.y = 2.25;
  root.add(bar.sprite);

  return { root, bar };
}

export function createGolemMesh(colorHex = 0xfbbf24) {
  const root = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.15 });
  const glowMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.65 });

  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), stoneMat);
  torso.position.y = 1.9;
  torso.castShadow = true;
  root.add(torso);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), glowMat);
  core.position.set(0, 2.0, -0.95);
  root.add(core);

  const bar = createOverheadBar(2.6, 0.34, false);
  bar.sprite.position.y = 4.1;
  root.add(bar.sprite);

  return { root, torso, core, bar };
}

export class VfxManager {
  constructor(scene) {
    this.scene = scene;
    this.effects = [];

    // Ground preview ring used when holding the F skill wheel
    this.aimRing = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 1.0, 36),
      new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false })
    );
    this.aimRing.rotation.x = -Math.PI / 2;
    this.aimRing.position.y = 0.18;
    this.aimRing.visible = false;
    this.scene.add(this.aimRing);
  }

  showAimPreview(x, z, radius, colorHex = 0xff8c1a) {
    if (radius <= 0.1) {
      this.aimRing.visible = false;
      return;
    }
    this.aimRing.visible = true;
    this.aimRing.position.set(x, 0.2, z);
    this.aimRing.scale.set(radius, radius, 1);
    this.aimRing.material.color.setHex(colorHex);
  }

  hideAimPreview() {
    this.aimRing.visible = false;
  }

  spawnRingBurst(x, z, maxRadius, colorHex = 0xfbbf24, duration = 0.45) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.0, 32),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.22, z);
    mesh.scale.setScalar(0.5);
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, duration, type: 'ring', maxRadius });
  }

  spawnBeam(from, to, colorHex = 0xf87171, duration = 0.22, radius = 0.16) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    if (len < 0.05) return;
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, len, 6),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
    );
    mesh.position.copy(from).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, duration, type: 'fade' });
  }

  spawnPillar(x, z, radius = 2.0, colorHex = 0xfde047, duration = 0.7) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.8, radius * 1.15, 18, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.position.set(x, 9, z);
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, duration, type: 'pillar' });
  }

  spawnHitSparks(x, y, z, colorHex = 0xfde047, count = 6) {
    const geo = new THREE.SphereGeometry(0.18, 5, 5);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 4 + Math.random() * 5;
      this.scene.add(mesh);
      this.effects.push({
        mesh,
        age: 0,
        duration: 0.28 + Math.random() * 0.14,
        type: 'spark',
        vx: Math.cos(ang) * spd,
        vy: 3 + Math.random() * 4,
        vz: Math.sin(ang) * spd,
      });
    }
  }

  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.age += dt;
      const t = fx.age / fx.duration;
      if (t >= 1) {
        this.scene.remove(fx.mesh);
        if (fx.mesh.material) fx.mesh.material.dispose();
        if (fx.type !== 'spark' && fx.mesh.geometry) fx.mesh.geometry.dispose();
        this.effects.splice(i, 1);
        continue;
      }
      if (fx.type === 'ring') {
        const s = 0.5 + fx.maxRadius * (1 - Math.pow(1 - t, 2));
        fx.mesh.scale.setScalar(s);
        fx.mesh.material.opacity = (1 - t) * 0.85;
      } else if (fx.type === 'fade') {
        fx.mesh.material.opacity = (1 - t) * 0.9;
      } else if (fx.type === 'pillar') {
        fx.mesh.scale.set(1 + t * 0.35, 1, 1 + t * 0.35);
        fx.mesh.material.opacity = (1 - t) * 0.55;
      } else if (fx.type === 'spark') {
        fx.vy -= 14 * dt;
        fx.mesh.position.x += fx.vx * dt;
        fx.mesh.position.y += fx.vy * dt;
        fx.mesh.position.z += fx.vz * dt;
        fx.mesh.material.opacity = 1 - t;
      }
    }
  }

  clear() {
    for (const fx of this.effects) {
      this.scene.remove(fx.mesh);
      if (fx.mesh.material) fx.mesh.material.dispose();
    }
    this.effects = [];
    this.hideAimPreview();
  }
}
