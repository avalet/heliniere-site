import * as THREE from 'three';
import { LAYOUT, COLORS } from './config.js';

// Shared materials for crisp industrial farm look
const MATS = {
  steelDark: new THREE.MeshStandardMaterial({ color: 0x333a42, roughness: 0.55, metalness: 0.5 }),
  steelGalv: new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 0.45, metalness: 0.6 }),
  steelLight: new THREE.MeshStandardMaterial({ color: 0xc2cbd2, roughness: 0.4, metalness: 0.5 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.92, metalness: 0.05 }),
  belt: new THREE.MeshStandardMaterial({ color: 0x262b2f, roughness: 0.85 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xb6b2a6, roughness: 0.92 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x9c7244, roughness: 0.85 }),
  cardboard: new THREE.MeshStandardMaterial({ color: 0xc49a62, roughness: 0.88 }),
  yellowMach: new THREE.MeshStandardMaterial({ color: 0xf0b917, roughness: 0.42, metalness: 0.25 }),
  redMach: new THREE.MeshStandardMaterial({ color: 0xc92c2c, roughness: 0.45, metalness: 0.2 }),
  cyanMach: new THREE.MeshStandardMaterial({ color: 0x1ba6c4, roughness: 0.45, metalness: 0.3 }),
  blueMach: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45, metalness: 0.3 }),
  pinkMach: new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.45, metalness: 0.25 }),
  tractorGreen: new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.4, metalness: 0.2 }),
  ovenRoof: new THREE.MeshStandardMaterial({ color: 0x7c4a3c, roughness: 0.72, metalness: 0.2 }),
  ovenWall: new THREE.MeshStandardMaterial({ color: 0xb9b4a8, roughness: 0.7, metalness: 0.25 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.55 }),
  whiteTank: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.2 }),
  greenLeaf: new THREE.MeshStandardMaterial({ color: COLORS.tobaccoGreen, roughness: 0.88 }),
  goldLeaf: new THREE.MeshStandardMaterial({ color: COLORS.tobaccoGold, roughness: 0.84 }),
  amberLeaf: new THREE.MeshStandardMaterial({ color: COLORS.tobaccoAmber, roughness: 0.85 }),
  trashLeaf: new THREE.MeshStandardMaterial({ color: COLORS.tobaccoTrash, roughness: 0.92 }),
  wire: new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.3, metalness: 0.8 })
};

// ==================== WORKER MODEL ====================
export function createWorker(shirtColor = 0x2563eb, seated = false, hasHat = true) {
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2e3b4e, roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8b896, roughness: 0.75 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xd6b874, roughness: 0.85 });

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.11, 0.095, seated ? 0.55 : 0.82, 7);
  const legL = new THREE.Mesh(legGeo, pantsMat);
  const legR = new THREE.Mesh(legGeo, pantsMat);
  if (seated) {
    legL.rotation.x = Math.PI / 2.4;
    legR.rotation.x = Math.PI / 2.4;
    legL.position.set(-0.13, 0.38, 0.24);
    legR.position.set(0.13, 0.38, 0.24);
  } else {
    legL.position.set(-0.13, 0.41, 0);
    legR.position.set(0.13, 0.41, 0);
  }
  g.add(legL, legR);

  // Torso pivot
  const torso = new THREE.Group();
  torso.position.y = seated ? 0.48 : 0.82;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), shirtMat);
  body.position.y = 0.28;
  body.castShadow = true;
  torso.add(body);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 10), skinMat);
  head.position.y = 0.72;
  torso.add(head);

  if (hasHat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 10), hatMat);
    brim.position.y = 0.82;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.1, 10), hatMat);
    crown.position.y = 0.88;
    torso.add(brim, crown);
  }

  // Arms
  const armGeo = new THREE.CylinderGeometry(0.068, 0.058, 0.52, 6);
  armGeo.translate(0, -0.22, 0);
  const armL = new THREE.Mesh(armGeo, shirtMat);
  armL.position.set(-0.27, 0.5, 0);
  const armR = new THREE.Mesh(armGeo, shirtMat);
  armR.position.set(0.27, 0.5, 0);
  torso.add(armL, armR);

  g.add(torso);
  g.userData = { torso, armL, armR, legL, legR };
  return g;
}

// ==================== BULK CURING CONTAINER ("CONTENEUR / CAISSON") ====================
export function createTobaccoContainer(initialColor = COLORS.tobaccoGreen) {
  const g = new THREE.Group();
  // Upright dimensions: 2.3m wide (X), 2.5m tall (Y), 1.55m deep (Z)
  const W = 2.3, H = 2.5, D = 1.55;

  // Galvanized steel frame & solid side walls (open front/top for filling & airflow)
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.14, D), MATS.steelDark);
  base.position.y = 0.07;
  g.add(base);

  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.08, H, D), MATS.steelGalv);
  wallL.position.set(-W / 2 + 0.04, H / 2, 0);
  const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.08, H, D), MATS.steelGalv);
  wallR.position.set(W / 2 - 0.04, H / 2, 0);
  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.08), MATS.steelGalv);
  wallBack.position.set(0, H / 2, -D / 2 + 0.04);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, 0.1), MATS.steelDark);
  topBar.position.set(0, H - 0.05, D / 2 - 0.05);

  wallL.castShadow = wallR.castShadow = wallBack.castShadow = true;
  g.add(wallL, wallR, wallBack, topBar);

  // Forklift pockets at base
  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, D + 0.06), MATS.steelDark);
  pL.position.set(-0.62, 0.09, 0);
  const pR = pL.clone();
  pR.position.x = 0.62;
  g.add(pL, pR);

  // Packed tobacco mass inside
  const fillMat = new THREE.MeshStandardMaterial({ color: initialColor, roughness: 0.88 });
  const fillMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.22, H - 0.25, D - 0.22), fillMat);
  fillMesh.position.set(0, H / 2, 0);
  g.add(fillMesh);

  // Metal "fourches / peignes" bars inserted across the container to hold packed leaves!
  const fourchesGroup = new THREE.Group();
  const fourcheMeshes = [];
  for (let i = 0; i < 10; i++) {
    const bar = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.055, 0.055), MATS.yellowMach);
    bar.add(shaft);
    for (let t = -3; t <= 3; t++) {
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.01, D - 0.16, 5), MATS.steelLight);
      tine.rotation.x = Math.PI / 2;
      tine.position.set(t * 0.28, 0, 0);
      bar.add(tine);
    }
    bar.position.set(0, 0.28 + (i / 9) * (H - 0.5), D / 2 - 0.08);
    bar.visible = false;
    fourchesGroup.add(bar);
    fourcheMeshes.push(bar);
  }
  g.add(fourchesGroup);

  function setFill(ratio, fourcheCount = 6, colorHex = null) {
    const r = Math.max(0, Math.min(1, ratio));
    fillMesh.visible = r > 0.01;
    fillMesh.scale.y = Math.max(0.02, r);
    fillMesh.position.y = 0.14 + (r * (H - 0.25)) * 0.5;
    if (colorHex !== null) fillMat.color.setHex(colorHex);

    const activeFourches = Math.floor(r * fourcheCount);
    for (let i = 0; i < fourcheMeshes.length; i++) {
      const visible = i < activeFourches;
      fourcheMeshes[i].visible = visible;
      if (visible) {
        fourcheMeshes[i].position.y = 0.25 + ((i + 0.6) / Math.max(1, fourcheCount)) * (H - 0.4);
      }
    }
  }

  setFill(0, 6);
  g.userData = { fillMesh, fillMat, fourcheMeshes, setFill };
  return g;
}

// ==================== BUILDING A: 8 FLUE-CURING OVENS (PURPLE) ====================
export function createOvensBuilding() {
  const root = new THREE.Group();
  root.position.set(LAYOUT.ovens.baseX, 0, LAYOUT.ovens.centerZ);

  const bays = [];
  const roofMeshes = [];
  const { width, bayDepth, height, maxBays } = LAYOUT.ovens;

  for (let i = 0; i < maxBays; i++) {
    const bay = new THREE.Group();
    const localZ = (i - (8 - 1) / 2) * bayDepth;
    bay.position.set(0, 0, localZ);

    // Concrete floor pad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(width, 0.15, bayDepth - 0.1), MATS.concrete);
    pad.position.y = 0.075;
    pad.receiveShadow = true;
    bay.add(pad);

    // Side & Back Insulated Walls
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.22), MATS.ovenWall);
    wallN.position.set(0, height / 2, -bayDepth / 2 + 0.11);
    const wallS = wallN.clone();
    wallS.position.z = bayDepth / 2 - 0.11;
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.28, height, bayDepth), MATS.ovenWall);
    wallW.position.set(-width / 2 + 0.14, height / 2, 0);
    wallN.castShadow = wallS.castShadow = wallW.castShadow = true;
    bay.add(wallN, wallS, wallW);

    // Furnace burner box at West rear
    const burner = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, bayDepth - 0.8), MATS.steelDark);
    burner.position.set(-width / 2 - 0.75, 1.1, 0);
    bay.add(burner);

    // Roof panel (sloped reddish-brown matching Image 1 & 2, cutaway-able)
    const roofMat = MATS.ovenRoof.clone();
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.18, bayDepth - 0.04), roofMat);
    roof.position.set(0, height + 0.1, 0);
    roof.castShadow = true;
    bay.add(roof);
    roofMeshes.push(roof);

    // Exhaust chimney on roof
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.9, 8), MATS.steelGalv);
    chimney.position.set(-2.5, height + 0.55, 0);
    bay.add(chimney);

    // Animated double doors facing East (+X)
    const doorPivotN = new THREE.Group();
    doorPivotN.position.set(width / 2, 0, -bayDepth / 2 + 0.22);
    const doorN = new THREE.Mesh(new THREE.BoxGeometry(0.14, height - 0.3, (bayDepth - 0.5) / 2), MATS.steelGalv);
    doorN.position.set(0, (height - 0.3) / 2 + 0.15, (bayDepth - 0.5) / 4);
    doorPivotN.add(doorN);

    const doorPivotS = new THREE.Group();
    doorPivotS.position.set(width / 2, 0, bayDepth / 2 - 0.22);
    const doorS = new THREE.Mesh(new THREE.BoxGeometry(0.14, height - 0.3, (bayDepth - 0.5) / 2), MATS.steelGalv);
    doorS.position.set(0, (height - 0.3) / 2 + 0.15, -(bayDepth - 0.5) / 4);
    doorPivotS.add(doorS);
    bay.add(doorPivotN, doorPivotS);

    // Status LED bar above door
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 1.3), ledMat);
    led.position.set(width / 2 + 0.1, height - 0.2, 0);
    bay.add(led);

    // Warm internal heat glow (visible when curing)
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.0, depthWrite: false });
    const glow = new THREE.Mesh(new THREE.BoxGeometry(width - 1.2, height - 0.6, bayDepth - 0.6), glowMat);
    glow.position.set(0, height / 2, 0);
    bay.add(glow);

    // Container inside the oven (2 slots deep or 1 prominent visual container)
    const innerContainer = createTobaccoContainer(COLORS.tobaccoGreen);
    innerContainer.rotation.y = Math.PI / 2;
    innerContainer.position.set(1.2, 0.15, 0);
    innerContainer.visible = false;
    bay.add(innerContainer);

    // Steam/heat puff particles above chimney
    const steam = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0, depthWrite: false })
    );
    steam.position.set(-2.5, height + 1.4, 0);
    bay.add(steam);

    root.add(bay);
    bays.push({
      index: i,
      group: bay,
      localZ,
      doorPivotN,
      doorPivotS,
      ledMat,
      glowMat,
      innerContainer,
      steam,
      doorOpen: 0
    });
  }

  // Two white propane gas tanks on the South side of Building A (exact two white bars in Image 1!)
  const tankGroup = new THREE.Group();
  for (let t = 0; t < 2; t++) {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 3.6, 6, 12), MATS.whiteTank);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(-0.5, 1.15, 16.5 + t * 2.7);
    tank.castShadow = true;
    tankGroup.add(tank);
  }
  root.add(tankGroup);

  function setCutaway(cutaway) {
    roofMeshes.forEach(r => {
      r.material.transparent = cutaway;
      r.material.opacity = cutaway ? 0.24 : 1.0;
      r.material.depthWrite = !cutaway;
    });
  }

  function setActiveCount(count) {
    bays.forEach((b, idx) => {
      b.group.visible = idx < count;
    });
  }

  return { root, bays, setCutaway, setActiveCount };
}

// ==================== BUILDING B: MAIN PROCESSING HANGAR (RED) ====================
export function createHangarBuilding() {
  const root = new THREE.Group();
  const { centerX, centerZ, width, depth, height } = LAYOUT.hangar;
  root.position.set(centerX, 0, centerZ);

  // Concrete slab floor
  const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, depth), MATS.concrete);
  slab.position.y = 0.07;
  slab.receiveShadow = true;
  root.add(slab);

  // Steel perimeter posts (open North side facing courtyard, semi-enclosed E/S/W)
  const postGeo = new THREE.BoxGeometry(0.28, height, 0.28);
  const cols = 7;
  for (let i = 0; i < cols; i++) {
    const x = -width / 2 + (i / (cols - 1)) * width;
    const pN = new THREE.Mesh(postGeo, MATS.steelDark);
    pN.position.set(x, height / 2, -depth / 2 + 0.14);
    pN.castShadow = true;
    const pS = pN.clone();
    pS.position.z = depth / 2 - 0.14;
    root.add(pN, pS);

    // Roof truss beam N-S
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, depth), MATS.steelDark);
    truss.position.set(x, height - 0.17, 0);
    root.add(truss);
  }

  // Low back wall (South) & partial East/West gables (U-shape matching red outline in Image 1)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9d7ce, roughness: 0.78, transparent: true, opacity: 0.85 });
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.75, 0.18), wallMat);
  southWall.position.set(0, height * 0.375, depth / 2 - 0.1);
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, height * 0.75, depth * 0.72), wallMat);
  eastWall.position.set(width / 2 - 0.1, height * 0.375, depth * 0.14);
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, height * 0.75, depth * 0.55), wallMat);
  westWall.position.set(-width / 2 + 0.1, height * 0.375, depth * 0.22);
  root.add(southWall, eastWall, westWall);

  // Corrugated white/translucent roof (cutaway-able!)
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xf0eee4,
    roughness: 0.55,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, 0.14, depth + 0.8), roofMat);
  roof.position.y = height + 0.12;
  root.add(roof);

  function setCutaway(cutaway) {
    roofMat.transparent = cutaway;
    roofMat.opacity = cutaway ? 0.14 : 0.94;
    roofMat.depthWrite = !cutaway;
    wallMat.opacity = cutaway ? 0.38 : 0.95;
  }

  return { root, setCutaway };
}

// ==================== FLOOR TOBACCO PILES ====================
export function createTobaccoPile(x, z, colorHex, maxRadius = 2.6) {
  const g = new THREE.Group();
  g.position.set(x, 0.14, z);

  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 });
  const mainMound = new THREE.Mesh(new THREE.DodecahedronGeometry(maxRadius, 1), mat);
  mainMound.scale.set(1.15, 0.48, 1.0);
  mainMound.castShadow = true;
  mainMound.receiveShadow = true;
  g.add(mainMound);

  // Scatter clumps around base
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(maxRadius * 0.34, 0), mat);
    clump.position.set(Math.cos(a) * maxRadius * 0.72, 0.12, Math.sin(a) * maxRadius * 0.65);
    clump.scale.set(1, 0.45, 1);
    g.add(clump);
  }

  function setAmount(ratio) {
    const r = Math.max(0.05, Math.min(1.25, ratio));
    g.visible = ratio > 0.01;
    g.scale.set(0.45 + r * 0.65, 0.22 + r * 0.85, 0.45 + r * 0.65);
  }
  setAmount(0.4);
  g.userData = { setAmount };
  return g;
}

// ==================== STATION C: GROUND-FIXED HYDRAULIC GRAPPLE (YELLOW) ====================
export function createGrappleStation() {
  const root = new THREE.Group();
  root.position.set(LAYOUT.stationC.x, 0.14, LAYOUT.stationC.z);

  // Bolted pedestal base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 0.9, 10), MATS.steelDark);
  base.position.y = 0.45;
  base.castShadow = true;
  root.add(base);

  // Rotating turret
  const turret = new THREE.Group();
  turret.position.y = 0.9;
  root.add(turret);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 1.5), MATS.yellowMach);
  housing.position.y = 0.42;
  housing.castShadow = true;
  turret.add(housing);

  // Operator seat & worker at controls
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.5), MATS.steelDark);
  seat.position.set(0.55, 1.15, 0.25);
  turret.add(seat);
  const operator = createWorker(0x1d4ed8, true, true);
  operator.position.set(0.55, 0.9, 0.25);
  operator.rotation.y = Math.PI;
  turret.add(operator);

  // Control joysticks
  const stickL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 5), MATS.steelDark);
  stickL.position.set(0.38, 1.4, -0.25);
  const stickR = stickL.clone();
  stickR.position.x = 0.72;
  turret.add(stickL, stickR);

  // Boom 1 (main lifting arm)
  const boom1Pivot = new THREE.Group();
  boom1Pivot.position.set(-0.2, 0.75, -0.35);
  const boom1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 4.1), MATS.yellowMach);
  boom1.position.set(0, 0, -2.05);
  boom1.castShadow = true;
  boom1Pivot.add(boom1);
  turret.add(boom1Pivot);

  // Boom 2 (stick arm)
  const boom2Pivot = new THREE.Group();
  boom2Pivot.position.set(0, 0, -4.0);
  const boom2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 3.2), MATS.yellowMach);
  boom2.position.set(0, 0, -1.6);
  boom2.castShadow = true;
  boom2Pivot.add(boom2);
  boom1Pivot.add(boom2Pivot);

  // Grapple claw head
  const clawPivot = new THREE.Group();
  clawPivot.position.set(0, 0, -3.15);
  boom2Pivot.add(clawPivot);

  const clawHub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.32, 8), MATS.steelDark);
  clawPivot.add(clawHub);

  const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.55), MATS.yellowMach);
  jawL.position.set(-0.35, -0.5, 0);
  const jawR = jawL.clone();
  jawR.position.x = 0.35;
  clawPivot.add(jawL, jawR);

  // Carried green tobacco clump inside claw
  const grabBundle = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), MATS.greenLeaf);
  grabBundle.position.y = -0.68;
  grabBundle.visible = false;
  clawPivot.add(grabBundle);

  function setPose(yaw, pitch1, pitch2, jawOpen, hasLoad) {
    turret.rotation.y = yaw;
    boom1Pivot.rotation.x = pitch1;
    boom2Pivot.rotation.x = pitch2;
    // Keep claw hanging vertically
    clawPivot.rotation.x = -(pitch1 + pitch2);
    jawL.rotation.z = -jawOpen * 0.55;
    jawR.rotation.z = jawOpen * 0.55;
    grabBundle.visible = hasLoad;
  }

  return { root, setPose, operator };
}

// ==================== STATION D & E: HOPPER, RECIPROCATING BELT, CONTAINER & OIL PUMP ====================
export function createFillingStation() {
  const root = new THREE.Group();

  // --- D1: Big Cyan Hopper + East-West Conveyor Belt ---
  const d1 = new THREE.Group();
  d1.position.set(LAYOUT.stationD.x, 0.14, LAYOUT.stationD.z);
  root.add(d1);

  // Hopper funnel at East end (receives from grapple C)
  const hopperFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.0, 2.8), MATS.cyanMach);
  hopperFrame.position.set(3.8, 1.35, 0);
  hopperFrame.castShadow = true;
  d1.add(hopperFrame);
  const hopperFill = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.55, 2.4), MATS.greenLeaf);
  hopperFill.position.set(3.8, 2.25, 0);
  d1.add(hopperFill);

  // Main E-W conveyor frame (length ~12m running westward from hopper to D2)
  const belt1Frame = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.32, 1.65), MATS.cyanMach);
  belt1Frame.position.set(-0.5, 1.75, 0);
  belt1Frame.castShadow = true;
  d1.add(belt1Frame);

  const belt1Surf = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.08, 1.38), MATS.belt);
  belt1Surf.position.set(-0.5, 1.94, 0);
  d1.add(belt1Surf);

  // Support legs
  for (let lx = -5.5; lx <= 5.5; lx += 3.6) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.75, 1.55), MATS.steelDark);
    leg.position.set(lx, 0.875, 0);
    d1.add(leg);
  }

  // Animated green leaf clumps flowing westward along D1
  const d1Leaves = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), MATS.greenLeaf);
    m.scale.set(1.2, 0.45, 1.1);
    m.position.set(4.5 - (i / 14) * 10.5, 2.08, (i % 3 - 1) * 0.32);
    d1.add(m);
    d1Leaves.push({ mesh: m, t: i / 14 });
  }

  // --- D2: Perpendicular North-South Reciprocating Shuttle Conveyor ---
  const d2RailGroup = new THREE.Group();
  d2RailGroup.position.set(LAYOUT.stationD2.x, 0.14, LAYOUT.stationD2.z);
  root.add(d2RailGroup);

  // Overhead support gantry rails so belt slides forward & backwards over container E!
  for (const sx of [-1.25, 1.25]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 6.2), MATS.steelDark);
    rail.position.set(sx, 2.4, 0.8);
    d2RailGroup.add(rail);
    for (const sz of [-2.0, 3.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.45, 0.16), MATS.steelDark);
      post.position.set(sx, 1.22, sz);
      d2RailGroup.add(post);
    }
  }

  // Moving shuttle conveyor carriage
  const shuttleBelt = new THREE.Group();
  shuttleBelt.position.set(0, 2.1, 0);
  d2RailGroup.add(shuttleBelt);

  const belt2Frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.28, 4.6), MATS.cyanMach);
  belt2Frame.castShadow = true;
  const belt2Surf = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 4.45), MATS.belt);
  belt2Surf.position.y = 0.16;
  shuttleBelt.add(belt2Frame, belt2Surf);

  const d2Leaves = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), MATS.greenLeaf);
    m.scale.set(1.1, 0.45, 1.2);
    m.position.set((i % 2 ? 0.22 : -0.22), 0.3, -2.0 + (i / 8) * 4.2);
    shuttleBelt.add(m);
    d2Leaves.push({ mesh: m, t: i / 8 });
  }

  // Falling green tobacco stream at discharge tip of shuttle belt
  const fallStream = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.25, 6), MATS.greenLeaf);
  fallStream.position.set(0, -0.55, 2.3);
  shuttleBelt.add(fallStream);

  // --- E: Laid-Down Container + Hydraulic Oil-Pump Tilting Cradle ("Pompe à Huile") ---
  const eRoot = new THREE.Group();
  eRoot.position.set(LAYOUT.stationE.x, 0.14, LAYOUT.stationE.z);
  root.add(eRoot);

  // Fixed floor frame for hydraulic tilter
  const tilterBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.2, 3.2), MATS.blueMach);
  tilterBase.position.y = 0.1;
  eRoot.add(tilterBase);

  // Hydraulic Oil Pump Unit ("Pompe à huile") next to E
  const pumpUnit = new THREE.Group();
  pumpUnit.position.set(-2.1, 0, 0.2);
  const oilTank = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.95), MATS.blueMach);
  oilTank.position.y = 0.36;
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 10), MATS.steelDark);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(0, 0.92, 0);
  const valveBlock = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.4), MATS.yellowMach);
  valveBlock.position.set(0.32, 0.85, 0.25);
  pumpUnit.add(oilTank, motor, valveBlock);
  eRoot.add(pumpUnit);

  // Hydraulic lifting cylinder (visual piston)
  const ramCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.4, 8), MATS.steelDark);
  ramCyl.position.set(-1.32, 0.75, -0.35);
  ramCyl.rotation.x = 0.45;
  eRoot.add(ramCyl);

  // Tilting cradle pivot (at south hinge so laid-down container extends north under D2, open side UP!)
  const tilterPivot = new THREE.Group();
  tilterPivot.position.set(0, 0.24, 1.25);
  eRoot.add(tilterPivot);

  const cradlePlate = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 2.7), MATS.blueMach);
  cradlePlate.position.set(0, 0.07, -1.25);
  tilterPivot.add(cradlePlate);

  // The active container being filled!
  // Laid down (tilt=0): open face (+Z) faces UP (+Y) toward belt D2; solid back wall rests on cradle!
  // Stood up (tilt=1): tilterPivot rotates +PI/2 around X so container stands perfectly upright!
  const activeContainer = createTobaccoContainer(COLORS.tobaccoGreen);
  activeContainer.rotation.x = -Math.PI / 2;
  activeContainer.position.set(0, 0.85, 0.0);
  tilterPivot.add(activeContainer);

  // Operator controlling reciprocating belt & inserting "fourches" into E
  const operatorE = createWorker(0x0284c7, false, true);
  operatorE.position.set(2.1, 0, 0.4);
  operatorE.rotation.y = -Math.PI / 2;
  eRoot.add(operatorE);

  // Rack of spare metal fourches next to operator E
  const spareFourches = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 1.5), MATS.yellowMach);
  spareFourches.position.set(2.9, 0.55, 1.2);
  eRoot.add(spareFourches);

  function updateVisuals(t, beltFlowActive, shuttlePos, fillRatio, fourchesCount, tiltProgress, hasContainer) {
    // Shuttle moves smoothly forward & backward over the laid-down container
    shuttleBelt.position.z = -1.1 + shuttlePos * 2.1;
    fallStream.visible = beltFlowActive && hasContainer && tiltProgress < 0.05;

    // Move green tobacco along D1 & D2
    if (beltFlowActive) {
      d1Leaves.forEach(item => {
        item.t = (item.t + t) % 1;
        item.mesh.position.x = 4.6 - item.t * 10.6;
        item.mesh.visible = true;
      });
      d2Leaves.forEach(item => {
        item.t = (item.t + t * 1.4) % 1;
        item.mesh.position.z = -2.1 + item.t * 4.3;
        item.mesh.visible = true;
      });
    } else {
      d1Leaves.forEach(item => { item.mesh.visible = false; });
      d2Leaves.forEach(item => { item.mesh.visible = false; });
    }

    // Tilter hydraulic stand-up (0 = laid down horizontally, 1 = standing upright!)
    activeContainer.visible = hasContainer;
    if (hasContainer) {
      activeContainer.userData.setFill(fillRatio, fourchesCount, COLORS.tobaccoGreen);
    }
    tilterPivot.rotation.x = tiltProgress * (Math.PI / 2);
    ramCyl.scale.y = 0.85 + tiltProgress * 0.75;
  }

  return { root, d1, d2RailGroup, eRoot, activeContainer, operatorE, updateVisuals };
}

// ==================== STATION F & G: SORTING LINE, SINGULATOR, 3 SORTERS & DUAL PRESSES ====================
export function createSortingStation() {
  const root = new THREE.Group();
  root.position.set(LAYOUT.stationF.x, 0.14, LAYOUT.stationF.z);

  // --- West Infeed Hopper (at x = -11.5 relative to stationF center 2.5 -> world -9.0) ---
  const infeed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.45, 2.2), MATS.steelDark);
  infeed.position.set(-11.5, 0.75, 0);
  infeed.castShadow = true;
  root.add(infeed);
  const infeedLeaves = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 1.8), MATS.goldLeaf);
  infeedLeaves.position.set(-11.5, 1.45, 0);
  root.add(infeedLeaves);

  // Pitchfork worker ("homme avec fourche") moving cured golden tobacco from floor pile into F hopper
  const forkWorker = createWorker(0xb45309, false, true);
  forkWorker.position.set(-13.4, 0, -2.0);
  forkWorker.rotation.y = 0.7;
  // Pitchfork prop in worker's right hand
  const forkProp = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.55, 6), MATS.wood);
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.4;
  const forkHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.48), MATS.steelGalv);
  forkHead.position.z = 1.25;
  const forkClump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), MATS.goldLeaf);
  forkClump.position.set(0, 0.15, 1.25);
  forkProp.add(handle, forkHead, forkClump);
  forkProp.position.set(0, -0.35, 0.15);
  forkWorker.userData.armR.add(forkProp);
  root.add(forkWorker);

  // --- Big Spinning Singulator & Deduster Machine ("Démêleur / Dépoussiéreur") ---
  const singFrame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.75, 2.75), MATS.steelLight);
  singFrame.position.set(-7.4, 1.38, 0);
  singFrame.material = new THREE.MeshStandardMaterial({ color: 0x7a8590, roughness: 0.55, metalness: 0.4, transparent: true, opacity: 0.42 });
  root.add(singFrame);

  // Spinning cylindrical cage drum inside singulator
  const drumGroup = new THREE.Group();
  drumGroup.position.set(-7.4, 1.55, 0);
  const drumCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 4.7, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, wireframe: true })
  );
  drumCyl.rotation.z = Math.PI / 2;
  drumGroup.add(drumCyl);
  // Internal tumbling golden tobacco paddles
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 0.25), MATS.steelGalv);
    bar.position.set(0, Math.sin(a) * 0.85, Math.cos(a) * 0.85);
    drumGroup.add(bar);
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), MATS.goldLeaf);
    leaf.position.set((p - 2.5) * 0.75, Math.sin(a) * 0.45, Math.cos(a) * 0.45);
    drumGroup.add(leaf);
  }
  root.add(drumGroup);

  // Dust collector bin underneath singulator + drifting dust motes
  const dustBin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 1.8), MATS.steelDark);
  dustBin.position.set(-7.4, 0.28, 0);
  root.add(dustBin);

  const dustMotes = [];
  for (let i = 0; i < 10; i++) {
    const dm = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 5, 5),
      new THREE.MeshBasicMaterial({ color: 0xd6c39c, transparent: true, opacity: 0.65 })
    );
    dm.position.set(-9 + (i % 5) * 0.8, 0.6 + (i % 3) * 0.35, (i % 2 ? 0.5 : -0.5));
    root.add(dm);
    dustMotes.push(dm);
  }

  // --- Long Sorting Conveyor Belt ("Tapis de Triage", W -> E) ---
  const beltLen = 18.2;
  const beltX = 4.2;
  const sortFrame = new THREE.Mesh(new THREE.BoxGeometry(beltLen, 0.24, 1.45), MATS.steelGalv);
  sortFrame.position.set(beltX, 1.0, 0);
  sortFrame.castShadow = true;
  root.add(sortFrame);
  const sortSurf = new THREE.Mesh(new THREE.BoxGeometry(beltLen - 0.2, 0.06, 1.2), MATS.belt);
  sortSurf.position.set(beltX, 1.15, 0);
  root.add(sortSurf);

  for (let lx = -4.2; lx <= 12.6; lx += 3.36) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 1.3), MATS.steelDark);
    leg.position.set(lx, 0.5, 0);
    root.add(leg);
  }

  // Moving sorted tobacco leaves along F belt (mix of bright gold Lot 1, amber Lot 2, dark Trash)
  const beltLeaves = [];
  for (let i = 0; i < 24; i++) {
    const type = i % 9 === 0 ? 'trash' : (i % 4 === 0 ? 'lot2' : 'lot1');
    const mat = type === 'lot1' ? MATS.goldLeaf : (type === 'lot2' ? MATS.amberLeaf : MATS.trashLeaf);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mat);
    m.scale.set(1.3, 0.35, 1.0);
    m.position.set(-4.6 + (i / 24) * 17.6, 1.26, ((i * 7) % 5 - 2) * 0.18);
    root.add(m);
    beltLeaves.push({ mesh: m, t: i / 24, type });
  }

  // --- Dynamic Standing Sorters (2 to 5 men, default 3) + Lot 2 Boxes + Floor Trash ---
  const sorters = [];
  const lot2Boxes = [];
  const shirtColors = [0x2563eb, 0x059669, 0xd97706, 0x7c3aed, 0x0891b2];
  for (let i = 0; i < 5; i++) {
    const sx = -1.8 + i * 3.1;
    const side = i % 2 === 0 ? -1 : 1; // Stand along North & South sides of belt
    const w = createWorker(shirtColors[i % shirtColors.length], false, false);
    w.position.set(sx, 0, side * 1.18);
    w.rotation.y = side < 0 ? 0 : Math.PI;
    w.userData.homePos = w.position.clone();
    w.userData.homeRot = w.rotation.y;
    root.add(w);
    sorters.push(w);

    // Lot 2 box next to each sorter
    const box2 = new THREE.Group();
    box2.position.set(sx + 0.85, 0, side * 1.38);
    const ctn = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.75), MATS.cardboard);
    ctn.position.y = 0.36;
    const fill2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.62, 0.65), MATS.amberLeaf);
    fill2.position.y = 0.36;
    box2.add(ctn, fill2);
    box2.userData = { fill2 };
    root.add(box2);
    lot2Boxes.push(box2);
  }

  // Floor trash scatter near sorters + Trash Box ("Caisse déchets")
  const floorTrash = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), MATS.trashLeaf);
  floorTrash.scale.set(1.6, 0.25, 1.1);
  floorTrash.position.set(3.2, 0.1, -1.65);
  root.add(floorTrash);

  const trashBox = new THREE.Group();
  trashBox.position.set(6.8, 0, -2.55);
  const tWalls = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.0), MATS.steelDark);
  tWalls.position.y = 0.45;
  const tFill = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.85), MATS.trashLeaf);
  tFill.position.y = 0.45;
  trashBox.add(tWalls, tFill);
  root.add(trashBox);

  // --- STATION G: INCLINED ELEVATOR + Y-SEPARATOR + TWO BOXES & TWO PRESSES (PINK) ---
  const gStation = new THREE.Group();
  gStation.position.set(13.2, 0, 0); // Starts right at east end of sorting belt F!
  root.add(gStation);

  // Inclined upward conveyor lifting Lot 1 leaves up to height 2.95m
  const elevPivot = new THREE.Group();
  elevPivot.position.set(0, 1.15, 0);
  elevPivot.rotation.z = 0.42; // climbs upward to the East (+X)
  const elevFrame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 1.15), MATS.steelGalv);
  elevFrame.position.set(2.3, 0, 0);
  const elevBelt = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.06, 0.92), MATS.belt);
  elevBelt.position.set(2.3, 0.14, 0);
  elevPivot.add(elevFrame, elevBelt);

  const elevLeaves = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), MATS.goldLeaf);
    m.scale.set(1.2, 0.4, 1.0);
    m.position.set(0.3 + (i / 8) * 4.1, 0.24, (i % 2 ? 0.16 : -0.16));
    elevPivot.add(m);
    elevLeaves.push({ mesh: m, t: i / 8 });
  }
  gStation.add(elevPivot);

  // Y-Separator / Diverter Chute splitting flow into Box 1 (North) and Box 2 (South)
  const chute = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 2.5), MATS.pinkMach);
  chute.position.set(5.1, 2.75, 0);
  gStation.add(chute);

  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.9), MATS.yellowMach);
  flap.position.set(5.1, 2.4, 0);
  gStation.add(flap);

  // Two Baling Boxes with Two Hydraulic Presses (G1 North, G2 South)
  const presses = [];
  for (let b = 0; b < 2; b++) {
    const bz = b === 0 ? -1.45 : 1.45;
    const pGroup = new THREE.Group();
    pGroup.position.set(5.6, 0, bz);

    // Pink press gantry frame
    const col1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.6, 0.16), MATS.pinkMach);
    col1.position.set(-0.78, 1.8, -0.72);
    const col2 = col1.clone(); col2.position.set(0.78, 1.8, -0.72);
    const col3 = col1.clone(); col3.position.set(-0.78, 1.8, 0.72);
    const col4 = col1.clone(); col4.position.set(0.78, 1.8, 0.72);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 1.65), MATS.pinkMach);
    topBeam.position.y = 3.6;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 10), MATS.steelDark);
    cyl.position.y = 4.15;
    pGroup.add(col1, col2, col3, col4, topBeam, cyl);

    // Descending press ram & platen
    const platenGroup = new THREE.Group();
    platenGroup.position.y = 2.95;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 8), MATS.steelLight);
    rod.position.y = 0.75;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.12), MATS.yellowMach);
    platenGroup.add(rod, plate);
    pGroup.add(platenGroup);

    // Cardboard Bale Box inside press
    const boxOuter = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.22, 1.22), MATS.cardboard);
    boxOuter.position.y = 0.61;
    boxOuter.castShadow = true;
    const boxFill = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.15, 1.1), MATS.goldLeaf);
    boxFill.position.y = 0.6;
    pGroup.add(boxOuter, boxFill);

    gStation.add(pGroup);
    presses.push({ group: pGroup, platenGroup, boxFill, boxOuter });
  }

  // Pallet of Finished Wired Lot 1 Bales stacked right beside G!
  const balePallet = new THREE.Group();
  balePallet.position.set(8.2, 0, -0.3);
  const finishedBales = [];
  for (let i = 0; i < 12; i++) {
    const bale = new THREE.Group();
    const ctn = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.05), MATS.cardboard);
    // Metallic wire straps around the wired bale!
    const wire1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.98, 0.04), MATS.wire);
    wire1.position.z = -0.3;
    const wire2 = wire1.clone();
    wire2.position.z = 0.3;
    const goldTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.06, 0.96), MATS.goldLeaf);
    goldTop.position.y = 0.48;
    bale.add(ctn, wire1, wire2, goldTop);

    const col = i % 2;
    const row = Math.floor(i / 2) % 3;
    const layer = Math.floor(i / 6);
    bale.position.set(col * 1.3, 0.48 + layer * 0.98, (row - 1) * 1.18);
    bale.visible = false;
    balePallet.add(bale);
    finishedBales.push(bale);
  }
  gStation.add(balePallet);

  function setSorterCount(count) {
    sorters.forEach((s, i) => {
      s.visible = i < count;
      lot2Boxes[i].visible = i < count;
    });
  }

  function updateVisuals(dt, active, beltSpeed, activeBoxIdx, gFill0, gFill1, pressPos0, pressPos1, lot2Ratio, floorTrashAmt, finishedCount, presserWorkerIdx, pressAction) {
    // Rotate singulator drum & animate dust
    if (active) {
      drumGroup.rotation.x += dt * 3.8 * beltSpeed;
      dustMotes.forEach((m, i) => {
        m.visible = true;
        m.position.y = 0.45 + ((m.position.y - 0.45 - dt * 0.55 + 1.1) % 1.1);
      });
    } else {
      dustMotes.forEach(m => { m.visible = false; });
    }

    // Move belt leaves
    beltLeaves.forEach(item => {
      if (active) {
        item.t = (item.t + dt * 0.16 * beltSpeed) % 1;
        // Lot 2 & trash disappear past halfway (picked off by sorters!)
        const picked = (item.type !== 'lot1' && item.t > 0.58);
        item.mesh.visible = !picked;
        item.mesh.position.x = -4.6 + item.t * 17.6;
      } else {
        item.mesh.visible = false;
      }
    });

    // Move Lot 1 leaves up inclined elevator
    elevLeaves.forEach(item => {
      if (active) {
        item.t = (item.t + dt * 0.36 * beltSpeed) % 1;
        item.mesh.position.x = 0.3 + item.t * 4.1;
        item.mesh.visible = true;
      } else {
        item.mesh.visible = false;
      }
    });

    // Diverter flap aims toward active box (0 = North, 1 = South)
    flap.rotation.x = activeBoxIdx === 0 ? -0.45 : 0.45;

    // Press box fills & descending press platens
    const fills = [gFill0, gFill1];
    const pPos = [pressPos0, pressPos1];
    presses.forEach((pr, idx) => {
      const f = Math.max(0.03, Math.min(1.22, fills[idx]));
      pr.boxFill.visible = fills[idx] > 0.02;
      pr.boxFill.scale.y = f;
      pr.boxFill.position.y = 0.08 + f * 0.58;
      // Platen descends from y=2.95 down to y=0.95 when pressing!
      pr.platenGroup.position.y = 2.95 - pPos[idx] * 1.95;
    });

    // Lot 2 boxes fill
    lot2Boxes.forEach(b => {
      const s = 0.15 + Math.min(1, lot2Ratio) * 0.85;
      b.userData.fill2.scale.y = s;
      b.userData.fill2.position.y = 0.08 + s * 0.3;
    });

    // Floor trash & trash bin
    floorTrash.visible = floorTrashAmt > 0.05;
    floorTrash.scale.set(0.7 + floorTrashAmt * 1.2, 0.15 + floorTrashAmt * 0.2, 0.7 + floorTrashAmt * 0.9);

    // Finished wired bales stack
    const visBales = Math.min(finishedBales.length, finishedCount);
    finishedBales.forEach((b, i) => { b.visible = i < visBales; });

    // Pitchfork worker rhythmic pitching animation
    const tNow = performance.now() * 0.004;
    if (active) {
      forkWorker.userData.torso.rotation.y = Math.sin(tNow) * 0.48;
      forkWorker.userData.armR.rotation.x = -0.6 + Math.sin(tNow) * 0.55;
      forkWorker.userData.armL.rotation.x = -0.45 + Math.sin(tNow) * 0.4;
      forkClump.visible = Math.sin(tNow) > -0.2;
    }

    // Sorters animation (plus 1 worker stepping over to operate Press G when needed!)
    sorters.forEach((s, i) => {
      if (!s.visible) return;
      if (i === presserWorkerIdx && pressAction > 0) {
        // Walk over beside Press G!
        const targetPos = new THREE.Vector3(17.1, 0, activeBoxIdx === 0 ? -1.4 : 1.4);
        s.position.lerp(targetPos, Math.min(1, dt * 5));
        s.rotation.y = Math.PI / 2;
        s.userData.armR.rotation.x = -1.1 + Math.sin(tNow * 2.5) * 0.35;
        s.userData.armL.rotation.x = -0.8;
      } else {
        s.position.lerp(s.userData.homePos, Math.min(1, dt * 5));
        s.rotation.y = s.userData.homeRot;
        if (active) {
          s.userData.armL.rotation.x = -0.85 + Math.sin(tNow * 1.6 + i * 1.4) * 0.35;
          s.userData.armR.rotation.x = -0.85 + Math.cos(tNow * 1.6 + i * 1.4) * 0.35;
          s.userData.torso.rotation.y = Math.sin(tNow * 0.9 + i) * 0.25;
        }
      }
    });
  }

  return { root, setSorterCount, updateVisuals };
}

// ==================== VEHICLE 1: ITALIAN SELF-PROPELLED MANUAL TOBACCO HARVESTER ====================
// Authentic Oliver Agro Combinet / Spapperi Agevolatrice (high-clearance straddle frame, 5 manual pickers, conveyors, rear bin!)
export function createItalianHarvester() {
  const root = new THREE.Group();

  // High-clearance straddle portal frame (Italian red + galvanized steel)
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 6.2), MATS.redMach);
  frameTop.position.set(0, 2.35, 0);
  frameTop.castShadow = true;
  root.add(frameTop);

  // Sunshade canopy roof over the 5-man crew (classic Italian Virginia harvester!)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.1, 6.6), MATS.whiteTank);
  canopy.position.set(0, 3.65, -0.2);
  canopy.castShadow = true;
  root.add(canopy);
  for (const [cx, cz] of [[-2.35, -3.0], [2.35, -3.0], [-2.35, 2.6], [2.35, 2.6]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.35, 6), MATS.steelDark);
    p.position.set(cx, 3.0, cz);
    root.add(p);
  }

  // 4 High-clearance portal legs & oversized agricultural tires
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.42, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.44, 10);
  rimGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-2.2, -2.3], [2.2, -2.3], [-2.2, 2.2], [2.2, 2.2]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.75, 0.32), MATS.redMach);
    leg.position.set(wx, 1.5, wz);
    root.add(leg);

    const wGroup = new THREE.Group();
    wGroup.position.set(wx, 0.68, wz);
    const tire = new THREE.Mesh(wheelGeo, MATS.rubber);
    const rim = new THREE.Mesh(rimGeo, MATS.yellowMach);
    tire.castShadow = true;
    wGroup.add(tire, rim);
    root.add(wGroup);
    wheels.push(wGroup);
  }

  // Upper Diesel Engine & Self-Propelled Driver Control Station (front-top)
  const engine = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.95, 1.55), MATS.yellowMach);
  engine.position.set(0.85, 2.9, -2.1);
  root.add(engine);
  const driverConsole = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.5), MATS.steelDark);
  driverConsole.position.set(-0.75, 2.85, -2.3);
  root.add(driverConsole);

  // Two longitudinal onboard conveyor belts carrying hand-picked leaves to the rear bin!
  for (const bx of [-1.05, 1.05]) {
    const conv = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 4.8), MATS.belt);
    conv.position.set(bx, 1.35, 0.15);
    conv.rotation.x = -0.18; // rises toward rear (+Z)
    root.add(conv);
  }

  // Dynamic 3-7 Manual Harvesters seated low among the rows (default 5 men!)
  const pickerSlots = [
    [-1.8, 0.6, -1.6], [1.8, 0.6, -1.6],
    [-1.8, 0.6, -0.2], [1.8, 0.6, -0.2],
    [0.0,  0.6, -1.0],
    [-1.8, 0.6,  1.1], [1.8, 0.6,  1.1]
  ];
  const pickers = [];
  const pickerColors = [0x16a34a, 0x2563eb, 0xea580c, 0x0284c7, 0xd97706, 0x7c3aed, 0x059669];
  pickerSlots.forEach(([px, py, pz], idx) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), MATS.steelDark);
    seat.position.set(px, py + 0.15, pz);
    const w = createWorker(pickerColors[idx % pickerColors.length], true, true);
    w.position.set(px, py, pz);
    w.rotation.y = px < 0 ? Math.PI / 2 : (px > 0 ? -Math.PI / 2 : 0);
    const holder = new THREE.Group();
    holder.add(seat, w);
    holder.userData = { worker: w };
    root.add(holder);
    pickers.push(holder);
  });

  // Large Rear Collecting Hopper/Bin (tilts to empty into Tractor+Benne!)
  const binPivot = new THREE.Group();
  binPivot.position.set(0, 2.0, 2.8);
  root.add(binPivot);

  const binBox = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.75, 2.35), MATS.steelGalv);
  binBox.position.set(0, 0.85, 0.9);
  binBox.castShadow = true;
  binPivot.add(binBox);

  const binFill = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.65, 2.1), MATS.greenLeaf);
  binFill.position.set(0, 0.85, 0.9);
  binPivot.add(binFill);

  function setPickerCount(count) {
    pickers.forEach((p, i) => { p.visible = i < count; });
  }

  function updateVisuals(dt, movingSpeed, fillRatio, dumpAngle) {
    wheels.forEach(w => { w.rotation.x -= dt * movingSpeed * 1.4; });
    const t = performance.now() * 0.005;
    pickers.forEach((p, i) => {
      if (!p.visible) return;
      const u = p.userData.worker.userData;
      if (movingSpeed > 0.05) {
        u.armL.rotation.x = -0.7 + Math.sin(t + i * 1.2) * 0.45;
        u.armR.rotation.x = -0.7 + Math.cos(t + i * 1.2) * 0.45;
      }
    });
    const r = Math.max(0.02, Math.min(1, fillRatio));
    binFill.visible = fillRatio > 0.01;
    binFill.scale.y = r;
    binFill.position.y = 0.08 + r * 0.82;
    binPivot.rotation.x = dumpAngle; // tilts backward to dump into benne
  }

  setPickerCount(5);
  return { root, setPickerCount, updateVisuals };
}

// ==================== VEHICLE 2: TRACTOR + BENNE ("GODIOT") ====================
export function createTractorBenne(accentColor = 0x2f7d32) {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.42, metalness: 0.22 });

  // Tractor front section (faces +Z forward)
  const tractor = new THREE.Group();
  tractor.position.set(0, 0, 2.6);
  root.add(tractor);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.25, 2.4), bodyMat);
  hood.position.set(0, 1.45, 1.05);
  hood.castShadow = true;
  tractor.add(hood);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.65, 1.65), MATS.glass);
  cab.position.set(0, 2.25, -0.55);
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.78), bodyMat);
  cabRoof.position.set(0, 3.12, -0.55);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6), MATS.steelDark);
  exhaust.position.set(0.82, 2.4, 0.35);
  tractor.add(cab, cabRoof, exhaust);

  const driver = createWorker(0x1e3a8a, true, false);
  driver.position.set(0, 1.55, -0.55);
  tractor.add(driver);

  // Tractor wheels (big rear, medium front)
  const wheels = [];
  const makeWheel = (r, w, x, y, z, parent) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), MATS.rubber);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.54, r * 0.54, w + 0.02, 10), MATS.yellowMach);
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    parent.add(wg);
    wheels.push(wg);
  };
  makeWheel(0.86, 0.48, -1.05, 0.86, -0.65, tractor);
  makeWheel(0.86, 0.48, 1.05, 0.86, -0.65, tractor);
  makeWheel(0.58, 0.36, -0.95, 0.58, 1.65, tractor);
  makeWheel(0.58, 0.36, 0.95, 0.58, 1.65, tractor);

  // Drawbar hitch
  const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 1.9), MATS.steelDark);
  hitch.position.set(0, 0.75, 0.65);
  root.add(hitch);

  // Benne / Godiot Trailer (behind tractor at z = -2.4)
  const trailer = new THREE.Group();
  trailer.position.set(0, 0, -2.5);
  root.add(trailer);

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.25, 4.6), MATS.steelDark);
  chassis.position.y = 0.85;
  trailer.add(chassis);

  // Twin trailer axles
  for (const tz of [-0.9, 0.65]) {
    makeWheel(0.58, 0.38, -1.1, 0.58, tz, trailer);
    makeWheel(0.58, 0.38, 1.1, 0.58, tz, trailer);
  }

  // Tipping dump bed pivot (rear hinge at z = -2.2)
  const bedPivot = new THREE.Group();
  bedPivot.position.set(0, 1.0, -2.2);
  trailer.add(bedPivot);

  const bedMat = new THREE.MeshStandardMaterial({ color: 0xb93829, roughness: 0.5, metalness: 0.25 });
  const bedBox = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.65, 4.7), bedMat);
  bedBox.position.set(0, 0.88, 2.35);
  bedBox.castShadow = true;
  bedPivot.add(bedBox);

  // Green tobacco load inside the benne
  const loadMesh = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.55, 4.45), MATS.greenLeaf);
  loadMesh.position.set(0, 0.92, 2.35);
  bedPivot.add(loadMesh);

  function updateVisuals(dt, speed, fillRatio, tipAmount) {
    wheels.forEach(w => { w.rotation.x += dt * speed * 1.4; });
    const r = Math.max(0.02, Math.min(1.12, fillRatio));
    loadMesh.visible = fillRatio > 0.01;
    loadMesh.scale.y = r;
    loadMesh.position.y = 0.14 + r * 0.82;
    bedPivot.rotation.x = -tipAmount * 0.78; // tips backward!
  }

  return { root, updateVisuals };
}

// ==================== VEHICLE 3: JCB / MANITOU TELEHANDLER ====================
export function createManitou() {
  const root = new THREE.Group();

  // Heavy yellow/black telehandler body (faces +Z)
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.15, 3.8), MATS.yellowMach);
  body.position.set(0, 1.15, -0.3);
  body.castShadow = true;
  root.add(body);

  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 0.9), MATS.steelDark);
  counterweight.position.set(0, 1.1, -2.0);
  root.add(counterweight);

  // Left-side glass cab (classic JCB/Manitou layout!)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.35, 1.85), MATS.glass);
  cab.position.set(-0.55, 2.15, 0.1);
  const cabTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 1.95), MATS.steelDark);
  cabTop.position.set(-0.55, 2.86, 0.1);
  root.add(cab, cabTop);

  const operator = createWorker(0xf97316, true, false);
  operator.position.set(-0.55, 1.55, 0.05);
  root.add(operator);

  // 4 Big rough-terrain wheels
  const wheels = [];
  for (const [wx, wz] of [[-1.18, 1.15], [1.18, 1.15], [-1.18, -1.35], [1.18, -1.35]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.65, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.42, 14), MATS.rubber);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.44, 8), MATS.steelDark);
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    root.add(wg);
    wheels.push(wg);
  }

  // Telescopic Boom Pivot (mounted on right-rear, extending forward +Z)
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.45, 1.75, -1.6);
  root.add(boomPivot);

  const boomOuter = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 3.6), MATS.steelDark);
  boomOuter.position.set(0, 0, 1.8);
  boomOuter.castShadow = true;
  boomPivot.add(boomOuter);

  const boomInner = new THREE.Group();
  boomInner.position.set(0, 0, 3.4);
  boomPivot.add(boomInner);

  const boomExt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 1.6), MATS.yellowMach);
  boomExt.position.set(0, 0, 0.4);
  boomInner.add(boomExt);

  // Front Fork Carriage
  const forkPivot = new THREE.Group();
  forkPivot.position.set(-0.45, -0.25, 1.25);
  boomInner.add(forkPivot);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 0.14), MATS.steelDark);
  backrest.position.y = 0.55;
  forkPivot.add(backrest);

  for (const fx of [-0.62, 0.62]) {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.65), MATS.steelDark);
    fork.position.set(fx, 0.04, 0.82);
    forkPivot.add(fork);
  }

  // Container carried on forks!
  const carriedContainer = createTobaccoContainer(COLORS.tobaccoGreen);
  carriedContainer.position.set(0, 0.08, 0.92);
  carriedContainer.visible = false;
  forkPivot.add(carriedContainer);

  function updateVisuals(dt, speed, boomPitch, boomReach, forkTilt, carryState) {
    wheels.forEach(w => { w.rotation.x += dt * speed * 1.6; });
    boomPivot.rotation.x = -boomPitch;
    boomInner.position.z = 3.1 + boomReach * 1.4;
    // Keep forks level plus optional dump tilt
    forkPivot.rotation.x = boomPitch + forkTilt;

    if (carryState && carryState.active) {
      carriedContainer.visible = true;
      carriedContainer.userData.setFill(carryState.fill, carryState.fourches, carryState.color);
    } else {
      carriedContainer.visible = false;
    }
  }

  return { root, updateVisuals };
}

// ==================== COURTYARD STORED CONTAINERS ====================
export function createYardContainers() {
  const g = new THREE.Group();
  for (const pos of LAYOUT.yardContainers) {
    const c = createTobaccoContainer(COLORS.tobaccoGreen);
    c.userData.setFill(0, 0);
    c.position.set(pos.x, 0.05, pos.z);
    g.add(c);
  }
  return g;
}
