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

  let lastKey = '';
  const update = (hpRatio, color, shieldRatio = 0, label = '') => {
    const pct = Math.max(0, Math.min(1, hpRatio));
    const spct = Math.max(0, Math.min(1, shieldRatio));
    const hpW = Math.round((isHero ? 142 : 146) * pct);
    const shW = isHero ? Math.round(142 * spct) : 0;
    const key = `${hpW}|${shW}|${color}|${label}`;
    if (key === lastKey) return;
    lastKey = key;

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
      ctx.fillStyle = color;
      ctx.fillRect(9, 19, hpW, 9);
      if (shW > 0) {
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
      ctx.fillRect(7, 6, hpW, 8);
    }
    tex.needsUpdate = true;
  };

  return { sprite, update };
}

function buildSectorMesh(radius, arcRad, fillOpacity, rimOpacity, colorHex, withEdges = true) {
  const g = new THREE.Group();
  const startAng = Math.PI / 2 - arcRad / 2;

  const fillMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: fillOpacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 28, startAng, arcRad), fillMat);
  fill.rotation.x = -Math.PI / 2;
  g.add(fill);

  const rimMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: rimOpacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rim = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.1, radius - 0.35), radius, 28, 1, startAng, arcRad), rimMat);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.01;
  g.add(rim);

  const edgeMats = [];
  if (withEdges && arcRad < Math.PI * 1.9) {
    [-arcRad / 2, arcRad / 2].forEach((a) => {
      const eMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: rimOpacity * 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.18, radius), eMat);
      edge.rotation.x = -Math.PI / 2;
      edge.rotation.z = -a;
      edge.position.set(Math.sin(a) * (radius * 0.5), 0.015, -Math.cos(a) * (radius * 0.5));
      g.add(edge);
      edgeMats.push(eMat);
    });
  }

  return { group: g, fillMat, rimMat, edgeMats };
}

export function createHeroMesh(team, classId, isPlayer = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isBlue = team === 'blue';
  const primaryHex = isBlue ? 0x2563eb : 0xdc2626;
  const trimMap = {
    sword: 0xfbbf24,
    auto: 0x38bdf8,
    sniper: 0xc084fc,
    ranger: 0x38bdf8,
  };
  const trimHex = trimMap[classId] || 0x38bdf8;
  const clothMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.45, metalness: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, emissive: trimHex, emissiveIntensity: 0.22, roughness: 0.35, metalness: 0.55 });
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

  // Subtle always-ready attack field preview for the player's Sword hero
  let meleeGuide = null;
  if (isPlayer && classId === 'sword') {
    meleeGuide = buildSectorMesh(6.6, (125 * Math.PI) / 180, 0.08, 0.32, 0xfbbf24, true);
    meleeGuide.group.position.y = 0.14;
    root.add(meleeGuide.group);
  }

  // Legs
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.9, 0.38), darkMat);
  leftLeg.position.set(-0.26, 0.45, 0);
  leftLeg.castShadow = true;
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.9, 0.38), darkMat);
  rightLeg.position.set(0.26, 0.45, 0);
  rightLeg.castShadow = true;
  body.add(rightLeg);

  // Torso (upperBody twists independently so legs run sideways while aiming)
  const upperBody = new THREE.Group();
  body.add(upperBody);

  const torsoW = classId === 'sword' ? 1.08 : 0.92;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, 1.15, 0.56), clothMat);
  torso.position.y = 1.45;
  torso.castShadow = true;
  upperBody.add(torso);

  // Pauldrons
  const pRad = classId === 'sword' ? 0.38 : 0.3;
  const pL = new THREE.Mesh(new THREE.SphereGeometry(pRad, 8, 8), trimMat);
  pL.position.set(-torsoW * 0.65, 1.92, 0);
  upperBody.add(pL);
  const pR = new THREE.Mesh(new THREE.SphereGeometry(pRad, 8, 8), trimMat);
  pR.position.set(torsoW * 0.65, 1.92, 0);
  upperBody.add(pR);

  // Cape
  const cape = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 1.05, 0.08),
    new THREE.MeshStandardMaterial({ color: isBlue ? 0x1e40af : 0x991b1b, roughness: 0.78 })
  );
  cape.position.set(0, 1.35, 0.34);
  cape.rotation.x = 0.18;
  upperBody.add(cape);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), skinMat);
  head.position.y = 2.4;
  head.castShadow = true;
  upperBody.add(head);

  // Distinct role headgear
  if (classId === 'sword') {
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.45, 0.44, 8), trimMat);
    helm.position.y = 2.52;
    upperBody.add(helm);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.72), clothMat);
    crest.position.set(0, 2.86, 0.04);
    upperBody.add(crest);
  } else if (classId === 'auto') {
    // Medieval iron sallet helm + leather brow
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.35 }));
    helm.position.set(0, 2.6, 0.04);
    upperBody.add(helm);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.14, 8), darkMat);
    brim.position.set(0, 2.46, 0.06);
    upperBody.add(brim);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.16), trimMat);
    visor.position.set(0, 2.46, -0.38);
    upperBody.add(visor);
  } else if (classId === 'sniper') {
    // Gandalf-inspired Magician: pointed wide-brimmed wizard hat + silver-white beard + Sight Eye brow sigil
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.92, 0.07, 12), clothMat);
    brim.position.set(0, 2.66, 0);
    upperBody.add(brim);
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.12, 10), trimMat);
    hatBand.position.set(0, 2.74, 0);
    upperBody.add(hatBand);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.05, 10), clothMat);
    cone.position.set(0, 3.24, 0.06);
    cone.rotation.x = -0.14;
    upperBody.add(cone);
    const beard = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.92, 7),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 })
    );
    beard.rotation.x = Math.PI - 0.18;
    beard.position.set(0, 1.94, -0.36);
    upperBody.add(beard);
  } else {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.65, 7), clothMat);
    hood.position.set(0, 2.66, 0.08);
    hood.rotation.x = -0.22;
    upperBody.add(hood);
  }

  // Arms + Role Weapon (local forward = -Z)
  const leftArm = new THREE.Group();
  leftArm.position.set(-torsoW * 0.69, 1.82, 0);
  const lMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.28), clothMat);
  lMesh.position.y = -0.32;
  leftArm.add(lMesh);
  upperBody.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(torsoW * 0.69, 1.82, 0);
  const rMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.28), clothMat);
  rMesh.position.y = -0.32;
  rightArm.add(rMesh);
  upperBody.add(rightArm);

  let nockedArrow = null;
  let bowString = null;
  let bowTipMat = null;
  let swordBladeMat = null;
  let swordChargeRing = null;
  if (classId === 'sword') {
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.18), trimMat);
    guard.position.set(0, -0.5, -0.45);
    rightArm.add(guard);
    swordBladeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.45, metalness: 0.82, roughness: 0.16 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 2.75), swordBladeMat);
    blade.position.set(0, -0.5, -1.85);
    rightArm.add(blade);
    const buckler = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.0, 0.15), trimMat);
    buckler.position.set(-0.22, -0.45, -0.28);
    leftArm.add(buckler);
    if (isPlayer) {
      swordChargeRing = new THREE.Mesh(
        new THREE.RingGeometry(8.55, 9.2, 40),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
      );
      swordChargeRing.rotation.x = -Math.PI / 2;
      swordChargeRing.position.y = 0.2;
      swordChargeRing.visible = false;
      root.add(swordChargeRing);
    }
  } else if (classId === 'auto') {
    // Medieval wooden & brass Repeating Crossbow (magazine box + bow limbs) + hip Hand Cannon
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x784421, roughness: 0.8 });
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 1.35), woodMat);
    stock.position.set(0, -0.45, -0.68);
    rightArm.add(stock);
    const magBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.56), woodMat);
    magBox.position.set(0, -0.2, -0.62);
    rightArm.add(magBox);
    const bowProd = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 0.14), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 }));
    bowProd.position.set(0, -0.42, -1.28);
    rightArm.add(bowProd);
    const tipBolt = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 5), new THREE.MeshBasicMaterial({ color: 0xbae6fd }));
    tipBolt.rotation.x = -Math.PI / 2;
    tipBolt.position.set(0, -0.42, -1.52);
    rightArm.add(tipBolt);
    // Compact bronze Hand Cannon mounted on left arm
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.82, 8), new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.65, roughness: 0.32 }));
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(-0.2, -0.42, -0.45);
    leftArm.add(cannon);
  } else if (classId === 'sniper') {
    // Gandalf-inspired Staff of Sight Magic with floating violet-gold All-Seeing Eye orb
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82 });
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 3.3, 7), woodMat);
    staff.rotation.x = Math.PI / 2;
    staff.position.set(0, -0.35, -1.15);
    rightArm.add(staff);
    const crownRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.055, 7, 16),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.2 })
    );
    crownRing.position.set(0, -0.35, -2.95);
    rightArm.add(crownRing);
    const eyeOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xf5d0fe })
    );
    eyeOrb.position.set(0, -0.35, -2.95);
    rightArm.add(eyeOrb);
    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x9333ea })
    );
    iris.position.set(0, -0.35, -3.14);
    rightArm.add(iris);
  } else {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 6, 14, Math.PI * 1.1), trimMat);
    bow.rotation.y = Math.PI / 2;
    bow.rotation.z = Math.PI * 0.45;
    bow.position.set(0, -0.4, -0.65);
    rightArm.add(bow);

    bowString = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 1.18, 4),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    bowString.position.set(0, -0.4, -0.52);
    rightArm.add(bowString);

    nockedArrow = new THREE.Group();
    const naShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 1.25, 5),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    naShaft.rotation.x = Math.PI / 2;
    nockedArrow.add(naShaft);
    bowTipMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const naTip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.3, 5), bowTipMat);
    naTip.rotation.x = -Math.PI / 2;
    naTip.position.z = -0.72;
    nockedArrow.add(naTip);
    nockedArrow.position.set(0, -0.4, -0.75);
    nockedArrow.visible = false;
    rightArm.add(nockedArrow);
  }

  // Buff / Shield visual meshes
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

  // Pyromancer Fireball Form living aura (visible when fireballTimer > 0)
  const fireballAura = new THREE.Group();
  const fbCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.32, depthWrite: false })
  );
  fbCore.position.y = 1.6;
  fireballAura.add(fbCore);
  const fbRing = new THREE.Mesh(
    new THREE.RingGeometry(3.4, 4.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
  );
  fbRing.rotation.x = -Math.PI / 2;
  fbRing.position.y = 0.25;
  fireballAura.add(fbRing);
  fireballAura.visible = false;
  root.add(fireballAura);

  // Aether Cloud mount shown beneath hero when riding mid-game cloud
  const cloudMount = new THREE.Group();
  const cMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbae6fd, emissiveIntensity: 0.45, roughness: 0.4 });
  [
    [0, 1.0, 0, 1.05],
    [-0.95, 0.9, 0.25, 0.78],
    [0.95, 0.9, -0.25, 0.8],
    [0.2, 0.85, 0.8, 0.7],
    [-0.2, 0.85, -0.8, 0.7],
  ].forEach(([cx, cy, cz, cr]) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(cr, 8, 8), cMat);
    p.position.set(cx, cy, cz);
    cloudMount.add(p);
  });
  cloudMount.visible = false;
  root.add(cloudMount);

  const bar = createOverheadBar(2.7, 0.56, true);
  bar.sprite.position.y = 3.95;
  root.add(bar.sprite);

  return {
    root,
    body,
    upperBody,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    cape,
    halo,
    meleeGuide,
    nockedArrow,
    bowString,
    bowTipMat,
    swordBladeMat,
    swordChargeRing,
    shieldDome,
    buffRing,
    fireballAura,
    cloudMount,
    bar,
  };
}

function wrapAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function animateHeroMesh(hero, dt, time) {
  const m = hero.visual;
  if (!m) return;

  if (!hero.alive) {
    m.body.visible = false;
    m.halo.visible = false;
    m.shieldDome.visible = false;
    m.buffRing.visible = false;
    m.fireballAura.visible = false;
    m.cloudMount.visible = false;
    m.bar.sprite.visible = false;
    if (m.meleeGuide) m.meleeGuide.group.visible = false;
    return;
  }

  const hideSelfScoped = Boolean(hero.isPlayer && hero.classId === 'sniper' && hero.scopeTimer > 0);
  if (hideSelfScoped) {
    m.body.visible = false;
    m.halo.visible = false;
    m.shieldDome.visible = false;
    m.buffRing.visible = false;
    m.fireballAura.visible = false;
    m.cloudMount.visible = false;
    m.bar.sprite.visible = false;
    return;
  }

  m.body.visible = true;
  m.halo.visible = true;
  m.bar.sprite.visible = true;
  m.shieldDome.visible = hero.shield > 0;
  m.buffRing.visible = hero.buffTimer > 0;
  m.fireballAura.visible = hero.fireballTimer > 0;
  m.cloudMount.visible = Boolean(hero.cloudRide);
  if (m.meleeGuide) {
    m.meleeGuide.group.visible = !hero.cloudRide;
    m.meleeGuide.group.rotation.y = wrapAngle((hero.aimYaw ?? hero.yaw) - hero.yaw);
    const guideColor = hero.comboStep === 2 ? 0xf97316 : 0xfbbf24;
    const fillOp = hero.swordHasTarget ? 0.16 : 0.08;
    const rimOp = hero.swordHasTarget ? 0.65 : 0.34;
    m.meleeGuide.fillMat.color.setHex(guideColor);
    m.meleeGuide.fillMat.opacity = fillOp;
    m.meleeGuide.rimMat.color.setHex(guideColor);
    m.meleeGuide.rimMat.opacity = rimOp;
    for (let i = 0; i < m.meleeGuide.edgeMats.length; i++) {
      m.meleeGuide.edgeMats[i].color.setHex(guideColor);
      m.meleeGuide.edgeMats[i].opacity = rimOp * 0.9;
    }
  }

  if (hero.fireballTimer > 0) {
    m.fireballAura.rotation.y += dt * 4.5;
    const pulse = 1 + Math.sin(time * 12) * 0.08;
    m.fireballAura.scale.setScalar(pulse);
  }
  if (hero.buffTimer > 0) {
    m.buffRing.rotation.z += dt * 3.0;
    m.buffRing.position.y = 0.4 + Math.sin(time * 5) * 0.14;
  }
  if (hero.shield > 0) {
    m.shieldDome.rotation.y += dt * 1.4;
  }

  // Locomotion animation: distinct Idle vs Walk (D) vs Run (C) vs Cloud Ride
  const baseY = hero.cloudRide ? 1.85 + Math.sin(time * 4) * 0.18 : 0;
  if (hero.cloudRide) {
    m.leftLeg.rotation.x *= 0.8;
    m.rightLeg.rotation.x *= 0.8;
    m.body.rotation.x = -0.14;
    m.cape.rotation.x = 0.72;
    m.body.position.y = baseY;
  } else if (hero.animSpeed > 0.25) {
    const backpedaling = (hero.moveRelDot ?? 1) < -0.25;
    const isRun = hero.animMode === 'run' && !backpedaling;
    const freq = isRun ? 13.0 : 7.5;
    const amp = isRun ? 0.85 : 0.42;
    hero.stridePhase += (backpedaling ? -1 : 1) * dt * freq;
    const s = Math.sin(hero.stridePhase);
    m.leftLeg.rotation.x = s * amp;
    m.rightLeg.rotation.x = -s * amp;
    m.leftArm.rotation.x = -s * amp * 0.6;
    m.cape.rotation.x = backpedaling ? 0.05 : isRun ? 0.62 : 0.32;
    m.body.rotation.x = backpedaling ? 0.06 : isRun ? -0.18 : -0.05;
    m.body.position.y = baseY + Math.abs(s) * (isRun ? 0.18 : 0.08);
  } else {
    hero.stridePhase = 0;
    m.leftLeg.rotation.x *= 0.8;
    m.rightLeg.rotation.x *= 0.8;
    m.leftArm.rotation.x *= 0.8;
    m.cape.rotation.x = 0.16 + Math.sin(time * 2.2) * 0.04;
    m.body.rotation.x *= 0.82;
    m.body.position.y = baseY + Math.sin(time * 2.6 + hero.seed) * 0.04;
  }

  // Keep upperBody aligned smoothly with body facing (hero.yaw faces the shot while firing)
  if (m.upperBody) {
    const twistLerp = Math.min(1, 1 - Math.exp(-18 * dt));
    m.upperBody.rotation.y += (0 - m.upperBody.rotation.y) * twistLerp;
  }

  // Role-specific attack animation + bow draw / gun recoil kickback
  if (hero.classId === 'ranger' && m.nockedArrow) {
    const drawing = Boolean(hero.bowCharging);
    const ch = drawing ? Math.max(0, Math.min(1, hero.bowCharge || 0)) : 0;
    m.nockedArrow.visible = drawing;
    if (drawing) {
      m.rightArm.rotation.x = 0.08;
      m.rightArm.rotation.y = 0;
      m.rightArm.position.z = -0.05;
      m.nockedArrow.position.z = -0.78 + ch * 0.52;
      if (m.bowString) m.bowString.position.z = -0.52 + ch * 0.48;
      if (m.bowTipMat) m.bowTipMat.color.setHex(ch >= 0.98 ? 0xfde047 : 0x38bdf8);
      m.leftArm.rotation.x = 0.62 + ch * 0.25;
    } else if (m.bowString) {
      m.bowString.position.z = -0.52;
    }
  }

  // Minish Cap sword spin charge stance, glowing blade & 360° spin revolution
  if (hero.classId === 'sword') {
    const ch = hero.swordCharging ? Math.max(0, Math.min(1, hero.swordCharge || 0)) : 0;
    const spinActive = hero.spinAnimTimer > 0;
    if (m.swordChargeRing) {
      m.swordChargeRing.visible = Boolean(hero.swordCharging);
      if (hero.swordCharging) {
        const ready = ch >= 1;
        const pulse = ready ? (1 + Math.sin(time * 18) * 0.04) : (0.18 + ch * 0.82);
        m.swordChargeRing.scale.setScalar(pulse);
        m.swordChargeRing.material.color.setHex(ready ? 0xfde047 : 0x38bdf8);
        m.swordChargeRing.material.opacity = ready ? 0.85 : 0.35 + ch * 0.35;
      }
    }
    if (m.swordBladeMat) {
      if (spinActive) {
        m.swordBladeMat.emissive.setHex(0xfde047);
        m.swordBladeMat.emissiveIntensity = 1.8;
      } else if (hero.swordCharging) {
        const ready = ch >= 1;
        m.swordBladeMat.emissive.setHex(ready ? 0xfef08a : 0x38bdf8);
        m.swordBladeMat.emissiveIntensity = ready ? (1.3 + Math.sin(time * 22) * 0.5) : (0.55 + ch * 0.9);
      } else {
        m.swordBladeMat.emissive.setHex(0xfbbf24);
        m.swordBladeMat.emissiveIntensity = 0.45;
      }
    }
    if (spinActive) {
      const p = 1 - Math.max(0, hero.spinAnimTimer) / (hero.cls.spinDuration || 0.48);
      m.body.rotation.y = p * Math.PI * 4;
      m.rightArm.rotation.x = -0.05;
      m.rightArm.rotation.y = -1.45;
    } else {
      m.body.rotation.y = 0;
      if (hero.swordCharging) {
        m.rightArm.rotation.x = 0.05;
        m.rightArm.rotation.y = -1.18 + Math.sin(time * 20) * (ch >= 1 ? 0.06 : 0.015);
        m.rightArm.position.z *= 0.7;
      }
    }
  }

  if (hero.classId === 'ranger' && hero.bowCharging) {
    // Hold draw pose cleanly until release
  } else if (hero.classId === 'sword' && (hero.swordCharging || hero.spinAnimTimer > 0)) {
    // Hold sword charge / spin attack pose cleanly
  } else if (hero.attackAnim > 0) {
    hero.attackAnim = Math.max(0, hero.attackAnim - dt * (hero.classId === 'auto' ? 11.0 : hero.classId === 'sniper' ? 3.2 : 4.8));
    if (hero.classId === 'sword') {
      const p = 1 - hero.attackAnim;
      const dir = (hero.comboStep % 2 === 1) ? -1 : 1;
      m.rightArm.rotation.x = -0.35;
      m.rightArm.rotation.y = dir * (-1.25 + p * 2.5);
      m.rightArm.position.z *= 0.7;
    } else if (hero.classId === 'sniper') {
      const kick = Math.sin(hero.attackAnim * Math.PI);
      m.rightArm.rotation.x = kick * 0.45;
      m.rightArm.rotation.y *= 0.7;
      m.rightArm.position.z = kick * 0.28;
    } else if (hero.classId === 'auto') {
      const kick = Math.sin(hero.attackAnim * Math.PI);
      m.rightArm.rotation.x = kick * 0.16;
      m.rightArm.rotation.y *= 0.7;
      m.rightArm.position.z = kick * 0.14;
    } else {
      m.rightArm.rotation.x = -Math.sin(hero.attackAnim * Math.PI) * 1.1;
      m.rightArm.rotation.y *= 0.7;
      m.rightArm.position.z *= 0.7;
    }
  } else {
    m.rightArm.rotation.x *= 0.8;
    m.rightArm.rotation.y *= 0.8;
    m.rightArm.position.z *= 0.72;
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
    roughness: 0.6,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.55, roughness: 0.4 });
  const body = new THREE.Mesh(
    kind === 'ranged' ? new THREE.ConeGeometry(0.55, 1.38, 6) : new THREE.BoxGeometry(0.86, 1.12, 0.68),
    mat
  );
  body.position.y = kind === 'ranged' ? 0.72 : 0.62;
  body.castShadow = true;
  root.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.7 })
  );
  head.position.y = kind === 'ranged' ? 1.48 : 1.36;
  root.add(head);

  if (kind === 'melee') {
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.22, 7), ironMat);
    helm.position.y = 1.56;
    root.add(helm);
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.9, 5), ironMat);
    spear.position.set(0.52, 1.15, -0.2);
    spear.rotation.x = 0.25;
    root.add(spear);
  } else {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 5, 10, Math.PI), new THREE.MeshStandardMaterial({ color: 0x784421, roughness: 0.8 }));
    bow.rotation.y = Math.PI / 2;
    bow.position.set(0.42, 0.96, -0.35);
    root.add(bow);
  }

  const bar = createOverheadBar(1.8, 0.24, false);
  bar.sprite.position.y = 2.3;
  root.add(bar.sprite);

  return { root, bar };
}

export function createGolemMesh(colorHex = 0xfbbf24, isMinor = false, isCyclops = false) {
  const root = new THREE.Group();
  const glowMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.65 });

  let torso;
  let core;
  if (isCyclops) {
    // Legendary One-Eyed Cavern Cyclops Boss (weathered titan skin, iron pauldron, single glowing crimson eye & boulder war-club)
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x8b6b52, roughness: 0.86 });
    const darkSkinMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.9 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.38 });
    const hideMat = new THREE.MeshStandardMaterial({ color: 0x452818, roughness: 0.92 });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });
    const eyeGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });

    // Heavy titan legs
    [-0.65, 0.65].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 1.35, 7), darkSkinMat);
      leg.position.set(lx, 0.68, 0);
      leg.castShadow = true;
      root.add(leg);
    });

    // Massive muscular torso + beast-hide belt
    torso = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.35, 1.75), skinMat);
    torso.position.y = 2.1;
    torso.castShadow = true;
    root.add(torso);

    const loin = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.95, 1.85), hideMat);
    loin.position.y = 1.15;
    root.add(loin);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.52, 0.25), ironMat);
    buckle.position.set(0, 1.35, -0.92);
    root.add(buckle);

    // Huge shoulders (left armored spiked iron pauldron, right bare titan muscle)
    const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(1.02, 8, 7), ironMat);
    shoulderL.position.set(-1.65, 2.95, 0);
    root.add(shoulderL);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.85, 5), ironMat);
    spike.position.set(-1.85, 3.85, 0);
    spike.rotation.z = 0.35;
    root.add(spike);

    const shoulderR = new THREE.Mesh(new THREE.SphereGeometry(0.98, 8, 7), skinMat);
    shoulderR.position.set(1.65, 2.95, 0);
    root.add(shoulderR);

    // Cyclops head + heavy brow ridge + SINGLE HUGE GLOWING EYE!
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 1), skinMat);
    head.scale.set(1.0, 1.08, 0.96);
    head.position.set(0, 3.82, -0.1);
    head.castShadow = true;
    root.add(head);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.24, 0.52), darkSkinMat);
    brow.position.set(0, 4.18, -0.78);
    root.add(brow);

    // Single centered Cyclops eye (white sclera, glowing crimson-gold iris, vertical slit pupil)
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), boneMat);
    sclera.scale.set(1.15, 0.82, 0.55);
    sclera.position.set(0, 3.88, -0.84);
    root.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.24, 9, 7), eyeGlowMat);
    iris.scale.set(1.0, 0.9, 0.5);
    iris.position.set(0, 3.88, -0.98);
    root.add(iris);

    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.1), pupilMat);
    pupil.position.set(0, 3.88, -1.07);
    root.add(pupil);

    // Twin lower jaw tusks
    [-0.35, 0.35].forEach((tx) => {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 5), boneMat);
      tusk.position.set(tx, 3.35, -0.85);
      tusk.rotation.x = -0.35;
      root.add(tusk);
    });

    // Colossal boulder-headed iron-banded war-club (right hand)
    const clubShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 3.0, 6), hideMat);
    clubShaft.position.set(1.92, 2.05, -0.68);
    clubShaft.rotation.x = 0.48;
    clubShaft.rotation.z = -0.22;
    root.add(clubShaft);
    const clubBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), ironMat);
    clubBoulder.position.set(2.15, 3.15, -1.35);
    root.add(clubBoulder);

    // Glowing heart-rune core on chest strap (spins gently in updateJungleGolems)
    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), glowMat);
    core.position.set(0, 2.45, -0.98);
    root.add(core);
  } else if (isMinor) {
    // Woodland Dire Wolf silhouette for minor camps
    const furMat = new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.92 });
    torso = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.88, 2.05), furMat);
    torso.position.y = 0.92;
    torso.castShadow = true;
    root.add(torso);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.92, 5), furMat);
    snout.rotation.x = -Math.PI / 2;
    snout.position.set(0, 1.25, -1.32);
    root.add(snout);
    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), glowMat);
    core.position.set(0, 1.55, -0.82);
    root.add(core);
  } else {
    // Towering Medieval-Fantasy Giant Ogre silhouette (moss/hide body, huge shoulders, horned head, wooden club & rune core)
    const skinHex = colorHex === 0x38bdf8 ? 0x5b7a6b : colorHex === 0x60a5fa ? 0x556b7d : 0x6b6f4e;
    const ogreSkin = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.88 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });
    const clubMat = new THREE.MeshStandardMaterial({ color: 0x4a3118, roughness: 0.9 });

    torso = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 1.7), ogreSkin);
    torso.position.y = 2.05;
    torso.castShadow = true;
    root.add(torso);

    const loin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.8), leatherMat);
    loin.position.y = 1.0;
    root.add(loin);

    const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), ogreSkin);
    shoulderL.position.set(-1.55, 2.85, 0);
    root.add(shoulderL);
    const shoulderR = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), ogreSkin);
    shoulderR.position.set(1.55, 2.85, 0);
    root.add(shoulderR);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.76, 9, 8), ogreSkin);
    head.position.set(0, 3.65, -0.15);
    root.add(head);

    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 5), new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.7 }));
    hornL.position.set(-0.55, 4.2, -0.1);
    hornL.rotation.z = 0.45;
    root.add(hornL);
    const hornR = hornL.clone();
    hornR.position.x = 0.55;
    hornR.rotation.z = -0.45;
    root.add(hornR);

    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.2, 3.1, 7), clubMat);
    club.position.set(1.85, 2.0, -0.65);
    club.rotation.x = 0.45;
    club.rotation.z = -0.25;
    root.add(club);

    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), glowMat);
    core.position.set(0, 2.35, -0.95);
    root.add(core);
  }

  const bar = createOverheadBar(isMinor ? 2.1 : 3.0, isMinor ? 0.28 : 0.38, false);
  bar.sprite.position.y = isMinor ? 2.6 : 5.0;
  root.add(bar.sprite);

  return { root, torso, core, bar };
}

export class VfxManager {
  constructor(scene, getGroundY = () => 0) {
    this.scene = scene;
    this.getGroundY = getGroundY;
    this.effects = [];

    // Pre-allocated shared geometries & scratch vectors to cut GC and GPU buffer churn
    this._sphereGeo = new THREE.SphereGeometry(1, 6, 6);
    this._sparkGeo = new THREE.SphereGeometry(0.18, 5, 5);
    this._ringGeo = new THREE.RingGeometry(0.65, 1.0, 28);
    this._cylGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
    this._pillarGeo = new THREE.CylinderGeometry(0.8, 1.15, 22, 14, 1, true);
    this._flashPlaneGeo = new THREE.PlaneGeometry(0.85, 0.28);
    this._flashCoreGeo = new THREE.ConeGeometry(0.16, 0.72, 5);
    this._flashCoreGeo.rotateX(Math.PI / 2);
    this._casingGeo = new THREE.BoxGeometry(0.055, 0.045, 0.15);
    this._casingMats = new Map();
    this._tmpDir = new THREE.Vector3();
    this._tmpVec = new THREE.Vector3();
    this._upVec = new THREE.Vector3(0, 1, 0);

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
    this.aimRing.position.set(x, this.getGroundY(x, z) + 0.22, z);
    this.aimRing.scale.set(radius, radius, 1);
    this.aimRing.material.color.setHex(colorHex);
  }

  hideAimPreview() {
    this.aimRing.visible = false;
  }

  // Vivid 3D attack-field visualization for Sword basic swings, Whirlwind, and Slam
  spawnSwordSlashField(x, z, yaw, radius, arcRad, colorHex = 0xfbbf24, reverseDir = false, duration = 0.32) {
    const group = new THREE.Group();
    group.position.set(x, this.getGroundY(x, z) + 0.18, z);
    group.rotation.y = yaw;

    const sector = buildSectorMesh(radius, arcRad, 0.34, 0.94, colorHex, true);
    group.add(sector.group);

    // Chest-height 3D sweeping crescent blade wave
    const sweepPivot = new THREE.Group();
    sweepPivot.position.y = 1.0;
    const sweepMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wave = new THREE.Mesh(new THREE.RingGeometry(radius * 0.56, radius * 1.03, 18, 1, Math.PI / 2 - 0.45, 0.9), sweepMat);
    wave.rotation.x = -Math.PI / 2;
    sweepPivot.add(wave);

    const glowMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(new THREE.RingGeometry(radius * 0.35, radius * 1.08, 18, 1, Math.PI / 2 - 0.65, 1.3), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.05;
    sweepPivot.add(glow);

    group.add(sweepPivot);
    this.scene.add(group);

    const halfArc = arcRad >= Math.PI * 1.9 ? Math.PI : arcRad * 0.5;
    this.effects.push({
      mesh: group,
      age: 0,
      duration,
      type: 'slashField',
      sector,
      sweepPivot,
      sweepMat,
      glowMat,
      startYaw: reverseDir ? -halfArc : halfArc,
      endYaw: reverseDir ? halfArc : -halfArc,
    });
  }

  spawnMuzzleFlash(x, y, z, colorHex = 0x22d3ee) {
    const mesh = new THREE.Mesh(
      this._sphereGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 })
    );
    mesh.scale.setScalar(0.42);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, duration: 0.08, type: 'fade', sharedGeo: true });
  }

  // Battlefield-style directional crossed-star muzzle flash + optional smoke wisp
  spawnGunMuzzleFlash(x, y, z, dirX, dirZ, scale = 1.0, withSmoke = true) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = Math.atan2(dirX, dirZ);
    const roll = new THREE.Group();
    roll.rotation.z = Math.random() * Math.PI;
    group.add(roll);

    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xff9d2e,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const p1 = new THREE.Mesh(this._flashPlaneGeo, flameMat);
    p1.scale.setScalar(scale);
    roll.add(p1);

    const p2 = new THREE.Mesh(this._flashPlaneGeo, flameMat);
    p2.rotation.z = Math.PI / 2;
    p2.scale.setScalar(scale);
    roll.add(p2);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(this._flashCoreGeo, coreMat);
    cone.position.z = 0.24 * scale;
    cone.scale.setScalar(scale);
    roll.add(cone);

    const hotCore = new THREE.Mesh(this._sphereGeo, coreMat);
    hotCore.scale.set(0.14 * scale, 0.14 * scale, 0.36 * scale);
    roll.add(hotCore);

    this.scene.add(group);
    this.effects.push({
      mesh: group,
      age: 0,
      duration: 0.055,
      type: 'muzzle',
      flameMat,
      coreMat,
    });

    if (withSmoke && this.effects.length < 70) {
      const sMat = new THREE.MeshBasicMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      });
      const smoke = new THREE.Mesh(this._sphereGeo, sMat);
      smoke.position.set(x + dirX * 0.25, y + 0.06, z + dirZ * 0.25);
      smoke.scale.setScalar(0.16 * scale);
      this.scene.add(smoke);
      this.effects.push({
        mesh: smoke,
        age: 0,
        duration: 0.24,
        type: 'smoke',
        sharedGeo: true,
        baseScale: 0.16 * scale,
        grow: 0.52 * scale,
        vx: dirX * 0.9 + (Math.random() - 0.5) * 0.3,
        vy: 1.0 + Math.random() * 0.4,
        vz: dirZ * 0.9 + (Math.random() - 0.5) * 0.3,
      });
    }
  }

  // Spinning ejected brass / shotgun shell casing
  spawnShellCasing(x, y, z, rightX, rightZ, colorHex = 0xfbbf24) {
    if (this.effects.length >= 70) return;
    let mat = this._casingMats.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: colorHex });
      this._casingMats.set(colorHex, mat);
    }
    const mesh = new THREE.Mesh(this._casingGeo, mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    const outSpd = 2.6 + Math.random() * 1.4;
    this.effects.push({
      mesh,
      age: 0,
      duration: 0.42,
      type: 'casing',
      sharedGeo: true,
      sharedMat: true,
      vx: rightX * outSpd + (Math.random() - 0.5) * 0.6,
      vy: 2.8 + Math.random() * 1.2,
      vz: rightZ * outSpd + (Math.random() - 0.5) * 0.6,
      rx: 14 + Math.random() * 12,
      ry: 10 + Math.random() * 10,
      rz: 12 + Math.random() * 10,
    });
  }

  // Battlefield ballistic impact sparks + optional stone/concrete dust puff on cover
  spawnBulletImpact(x, y, z, isCover = false) {
    if (isCover) {
      this.spawnHitSparks(x, y, z, 0xffe4b5, 4);
      if (this.effects.length < 70) {
        const dMat = new THREE.MeshBasicMaterial({
          color: 0xd6cfc2,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        });
        const dust = new THREE.Mesh(this._sphereGeo, dMat);
        dust.position.set(x, y, z);
        dust.scale.setScalar(0.22);
        this.scene.add(dust);
        this.effects.push({
          mesh: dust,
          age: 0,
          duration: 0.26,
          type: 'smoke',
          sharedGeo: true,
          baseScale: 0.22,
          grow: 0.62,
          vx: (Math.random() - 0.5) * 0.6,
          vy: 0.9,
          vz: (Math.random() - 0.5) * 0.6,
        });
      }
    } else {
      this.spawnHitSparks(x, y, z, 0xffc857, 3);
      this.spawnHitSparks(x, y, z, 0xffffff, 2);
    }
  }

  spawnRingBurst(x, z, maxRadius, colorHex = 0xfbbf24, duration = 0.45) {
    const mesh = new THREE.Mesh(
      this._ringGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, this.getGroundY(x, z) + 0.24, z);
    mesh.scale.setScalar(0.5);
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, duration, type: 'ring', maxRadius, sharedGeo: true });
  }

  spawnBeam(from, to, colorHex = 0xf87171, duration = 0.22, radius = 0.16) {
    const dir = this._tmpDir.subVectors(to, from);
    const len = dir.length();
    if (len < 0.05) return;
    const mesh = new THREE.Mesh(
      this._cylGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
    );
    mesh.scale.set(radius, len, radius);
    mesh.position.copy(from).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(this._upVec, dir.normalize());
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, duration, type: 'fade', sharedGeo: true });
  }

  spawnPillar(x, z, radius = 2.0, colorHex = 0xfde047, duration = 0.7) {
    const mesh = new THREE.Mesh(
      this._pillarGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.position.set(x, this.getGroundY(x, z) + 11, z);
    mesh.scale.set(radius, 1, radius);
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, duration, type: 'pillar', baseRadius: radius, sharedGeo: true });
  }

  spawnHitSparks(x, y, z, colorHex = 0xfde047, count = 6) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
      const mesh = new THREE.Mesh(this._sparkGeo, mat);
      mesh.position.set(x, y, z);
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 4 + Math.random() * 5;
      this.scene.add(mesh);
      this.effects.push({
        mesh,
        age: 0,
        duration: 0.28 + Math.random() * 0.14,
        type: 'spark',
        sharedGeo: true,
        vx: Math.cos(ang) * spd,
        vy: 3 + Math.random() * 4,
        vz: Math.sin(ang) * spd,
      });
    }
  }

  _disposeObject(obj) {
    obj.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
  }

  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.age += dt;
      const t = fx.age / fx.duration;
      if (t >= 1) {
        this.scene.remove(fx.mesh);
        if (fx.type === 'slashField') {
          this._disposeObject(fx.mesh);
        } else if (fx.type === 'muzzle') {
          fx.flameMat?.dispose();
          fx.coreMat?.dispose();
        } else {
          if (!fx.sharedMat && fx.mesh.material) fx.mesh.material.dispose();
          if (!fx.sharedGeo && fx.mesh.geometry) fx.mesh.geometry.dispose();
        }
        this.effects.splice(i, 1);
        continue;
      }

      if (fx.type === 'slashField') {
        const ease = 1 - Math.pow(1 - t, 2);
        fx.sweepPivot.rotation.y = fx.startYaw + (fx.endYaw - fx.startYaw) * ease;
        const fade = 1 - t;
        fx.sector.fillMat.opacity = 0.34 * fade;
        fx.sector.rimMat.opacity = 0.94 * fade;
        fx.sector.edgeMats.forEach((m) => { m.opacity = 0.85 * fade; });
        fx.sweepMat.opacity = 0.92 * fade;
        fx.glowMat.opacity = 0.72 * fade;
      } else if (fx.type === 'muzzle') {
        const fade = 1 - t;
        fx.flameMat.opacity = 0.95 * fade;
        fx.coreMat.opacity = 0.98 * fade;
      } else if (fx.type === 'smoke') {
        fx.mesh.position.x += fx.vx * dt;
        fx.mesh.position.y += fx.vy * dt;
        fx.mesh.position.z += fx.vz * dt;
        fx.mesh.scale.setScalar(fx.baseScale + fx.grow * t);
        fx.mesh.material.opacity = 0.38 * (1 - t);
      } else if (fx.type === 'casing') {
        fx.vy -= 15 * dt;
        fx.mesh.position.x += fx.vx * dt;
        fx.mesh.position.y += fx.vy * dt;
        fx.mesh.position.z += fx.vz * dt;
        fx.mesh.rotation.x += fx.rx * dt;
        fx.mesh.rotation.y += fx.ry * dt;
        fx.mesh.rotation.z += fx.rz * dt;
      } else if (fx.type === 'ring') {
        const s = 0.5 + fx.maxRadius * (1 - Math.pow(1 - t, 2));
        fx.mesh.scale.setScalar(s);
        fx.mesh.material.opacity = (1 - t) * 0.85;
      } else if (fx.type === 'fade') {
        fx.mesh.material.opacity = (1 - t) * 0.9;
      } else if (fx.type === 'pillar') {
        const r = (fx.baseRadius || 1) * (1 + t * 0.35);
        fx.mesh.scale.set(r, 1, r);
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
      if (fx.type === 'slashField') this._disposeObject(fx.mesh);
      else if (fx.type === 'muzzle') {
        fx.flameMat?.dispose();
        fx.coreMat?.dispose();
      } else {
        if (!fx.sharedMat && fx.mesh.material) fx.mesh.material.dispose();
        if (!fx.sharedGeo && fx.mesh.geometry) fx.mesh.geometry.dispose();
      }
    }
    this.effects = [];
    this.hideAimPreview();
  }
}
