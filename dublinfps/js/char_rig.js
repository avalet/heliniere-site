// Articulated Hierarchical Character Rig for Dublin FPS (matches approved concept board!)
// Skeleton: pelvis -> spine -> chest -> neck -> head
//           chest  -> rShoulder/lShoulder -> upperArm -> elbow -> forearm -> hand (attached two-handed rifle/SMG!)
//           pelvis -> lHip/rHip -> thigh -> knee -> shin -> boot
// Supports:
//   - Realistic bent-knee WALK cycle vs forward-leaning dynamic RUN stride
//   - Natural two-handed weapon hold (low-ready patrol, tucked sprint carry, shouldered cheek-weld AIM/FIRE)
//   - Independent cervical NECK look-around (scans left/right on patrol, tracks player/threat smoothly)
//   - Variants: tactical soldier (4 dark urban/olive palettes), VIP bodyguard (dark navy-black), Gang Leader boss (charcoal trench coat + crimson armored vest + gold lapel + SMG)
import * as THREE from 'three';

const PALETTES = [
  { cloth: 0x3b4248, gear: 0x262b26, pants: 0x32383e, boot: 0x1d1c1a, helmet: 0x2b302a, accent: 0xdc2626 }, // Urban Slate
  { cloth: 0x3e4738, gear: 0x272d24, pants: 0x343b30, boot: 0x1e1d19, helmet: 0x2c3326, accent: 0xdc2626 }, // Tactical Olive
  { cloth: 0x30343a, gear: 0x1d2024, pants: 0x262a30, boot: 0x171718, helmet: 0x22262b, accent: 0xdc2626 }, // Dark Charcoal
  { cloth: 0x4b473b, gear: 0x2c2922, pants: 0x3d3a30, boot: 0x1e1c17, helmet: 0x353229, accent: 0xdc2626 }, // Ranger Khaki
];

const BODYGUARD_PALETTE = { cloth: 0x1c222c, gear: 0x12161d, pants: 0x181d25, boot: 0x101215, helmet: 0x181e26, accent: 0x38bdf8 };
const BOSS_PALETTE = { cloth: 0x25282e, gear: 0x7a161c, pants: 0x191b1f, boot: 0x0e0f11, helmet: 0x24262b, accent: 0xd4a438 };

// Shared low-poly tactical geometries (fast GPU memory, crisp silhouettes!)
let _GEO = null;
function getGeo() {
  if (_GEO) return _GEO;
  _GEO = {
    pelvis: new THREE.BoxGeometry(0.32, 0.16, 0.22),
    torso: new THREE.BoxGeometry(0.34, 0.30, 0.22),
    chest: new THREE.BoxGeometry(0.38, 0.30, 0.24),
    vest: new THREE.BoxGeometry(0.41, 0.34, 0.28),
    pouch: new THREE.BoxGeometry(0.085, 0.12, 0.06),
    backpack: new THREE.BoxGeometry(0.28, 0.34, 0.13),
    coatSkirt: new THREE.BoxGeometry(0.41, 0.48, 0.28),
    neck: new THREE.CylinderGeometry(0.058, 0.068, 0.11, 8),
    head: new THREE.SphereGeometry(0.118, 12, 10),
    mask: new THREE.SphereGeometry(0.121, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
    hair: new THREE.SphereGeometry(0.124, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    helmet: new THREE.SphereGeometry(0.138, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    headsetBand: new THREE.TorusGeometry(0.135, 0.011, 6, 12, Math.PI),
    earcup: new THREE.BoxGeometry(0.045, 0.082, 0.065),
    band: new THREE.TorusGeometry(0.136, 0.01, 6, 12),
    upperArm: new THREE.CylinderGeometry(0.056, 0.048, 0.30, 8),
    foreArm: new THREE.CylinderGeometry(0.046, 0.038, 0.28, 8),
    elbowPad: new THREE.SphereGeometry(0.048, 8, 6),
    hand: new THREE.BoxGeometry(0.068, 0.072, 0.082),
    thigh: new THREE.CylinderGeometry(0.082, 0.068, 0.42, 8),
    shin: new THREE.CylinderGeometry(0.065, 0.052, 0.40, 8),
    kneePad: new THREE.BoxGeometry(0.095, 0.11, 0.06),
    boot: new THREE.BoxGeometry(0.105, 0.11, 0.24),
    lapel: new THREE.BoxGeometry(0.05, 0.24, 0.03),
    // Weapons (origin at right-hand pistol grip, pointing -Z)
    receiver: new THREE.BoxGeometry(0.052, 0.078, 0.38),
    stock: new THREE.BoxGeometry(0.044, 0.095, 0.22),
    barrel: new THREE.CylinderGeometry(0.012, 0.014, 0.30, 6),
    mag: new THREE.BoxGeometry(0.028, 0.14, 0.065),
    optic: new THREE.BoxGeometry(0.042, 0.046, 0.075),
    foregrip: new THREE.CylinderGeometry(0.014, 0.013, 0.09, 6),
    muzzleFlash: new THREE.SphereGeometry(0.075, 8, 6),
  };
  _GEO.barrel.rotateX(Math.PI * 0.5);
  return _GEO;
}

function makeMat(hex, rough = 0.84, metal = 0.06) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal });
}

function buildWeaponMesh(isSmg, matGun, matAccent) {
  const G = getGeo();
  const wg = new THREE.Group();
  const lenScale = isSmg ? 0.72 : 1.0;

  const recv = new THREE.Mesh(G.receiver, matGun);
  recv.scale.z = lenScale;
  recv.position.set(0, 0.045, -0.09 * lenScale);
  recv.castShadow = true;

  const stock = new THREE.Mesh(G.stock, matGun);
  stock.scale.z = isSmg ? 0.76 : 1.0;
  stock.position.set(0, 0.032, 0.19 * (isSmg ? 0.82 : 1.0));
  stock.castShadow = true;

  const barrel = new THREE.Mesh(G.barrel, matGun);
  barrel.scale.y = lenScale;
  barrel.position.set(0, 0.052, -0.39 * lenScale);
  barrel.castShadow = true;

  const mag = new THREE.Mesh(G.mag, matGun);
  mag.rotation.x = isSmg ? -0.22 : 0.18;
  mag.position.set(0, -0.045, -0.10 * lenScale);

  const optic = new THREE.Mesh(G.optic, matGun);
  optic.position.set(0, 0.105, -0.05 * lenScale);

  const fg = new THREE.Mesh(G.foregrip, matGun);
  fg.position.set(0, -0.012, -0.24 * lenScale);

  const dot = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.022), new THREE.MeshBasicMaterial({ color: matAccent }));
  dot.position.set(0, 0.108, -0.015 * lenScale);

  const mf = new THREE.Mesh(G.muzzleFlash, new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  mf.position.set(0, 0.052, -0.56 * lenScale);
  mf.visible = false;

  wg.add(recv, stock, barrel, mag, optic, fg, dot, mf);
  return { group: wg, mf };
}

/**
 * Create a fully articulated hierarchical character rig.
 * @param {'soldier'|'bodyguard'|'boss'} role
 * @param {number} paletteIdx
 */
export function createArticulatedCharacter(role = 'soldier', paletteIdx = 0) {
  const G = getGeo();
  const pal = role === 'boss'
    ? BOSS_PALETTE
    : (role === 'bodyguard' ? BODYGUARD_PALETTE : PALETTES[paletteIdx % PALETTES.length]);

  const clothMat = makeMat(pal.cloth, role === 'boss' ? 0.88 : 0.82, 0.06);
  const gearMat = makeMat(pal.gear, role === 'boss' ? 0.52 : 0.72, role === 'boss' ? 0.22 : 0.16);
  const pantsMat = makeMat(pal.pants, 0.86, 0.04);
  const bootMat = makeMat(pal.boot, 0.72, 0.12);
  const skinMat = makeMat(role === 'boss' ? 0xcfa082 : 0xcfa384, 0.74, 0.02);
  const maskMat = makeMat(0x1b1f22, 0.90, 0.04);
  const helmetMat = makeMat(pal.helmet, 0.62, 0.24);
  const gunMat = makeMat(0x191d22, 0.34, 0.82);
  const goldMat = makeMat(0xd4a438, 0.32, 0.85);
  const accentMat = new THREE.MeshBasicMaterial({ color: pal.accent });

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group(); // Used for death fall / tilt
  root.add(bodyGroup);

  // Pelvis pivot (hip height ~0.94m)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.94, 0);
  bodyGroup.add(pelvis);

  const pelvisMesh = new THREE.Mesh(G.pelvis, pantsMat);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Spine -> Chest
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  pelvis.add(spine);

  const abdomen = new THREE.Mesh(G.torso, clothMat);
  abdomen.position.y = 0.15;
  abdomen.castShadow = true;
  spine.add(abdomen);

  const chest = new THREE.Group();
  chest.position.set(0, 0.28, 0);
  spine.add(chest);

  const chestMesh = new THREE.Mesh(G.chest, clothMat);
  chestMesh.position.y = 0.14;
  chestMesh.castShadow = true;
  chest.add(chestMesh);

  // Plate carrier vest / Boss crimson armored waistcoat
  const vest = new THREE.Mesh(G.vest, gearMat);
  vest.position.set(0, 0.12, 0);
  vest.castShadow = true;
  chest.add(vest);

  if (role === 'boss') {
    // Charcoal wool trench coat tails + matte gold lapel accents
    const skirt = new THREE.Mesh(G.coatSkirt, clothMat);
    skirt.position.set(0, -0.22, 0.03);
    skirt.castShadow = true;
    pelvis.add(skirt);
    const lapL = new THREE.Mesh(G.lapel, goldMat); lapL.position.set(-0.11, 0.18, -0.13); lapL.rotation.z = 0.18;
    const lapR = new THREE.Mesh(G.lapel, goldMat); lapR.position.set(0.11, 0.18, -0.13); lapR.rotation.z = -0.18;
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.015), goldMat);
    badge.position.set(-0.15, 0.21, -0.15);
    chest.add(lapL, lapR, badge);
  } else {
    // Magazine pouches across plate carrier + rear pack
    for (let k = -1; k <= 1; k++) {
      const pouch = new THREE.Mesh(G.pouch, clothMat);
      pouch.position.set(k * 0.10, 0.05, -0.14);
      chest.add(pouch);
    }
    const pack = new THREE.Mesh(G.backpack, gearMat);
    pack.position.set(0, 0.12, 0.18);
    pack.castShadow = true;
    chest.add(pack);
  }

  // Independent Neck -> Head assembly
  const neck = new THREE.Group();
  neck.position.set(0, 0.29, 0);
  chest.add(neck);

  const neckCyl = new THREE.Mesh(G.neck, role === 'boss' ? skinMat : maskMat);
  neckCyl.position.y = 0.05;
  neck.add(neckCyl);

  const head = new THREE.Group();
  head.position.set(0, 0.12, 0);
  neck.add(head);

  const headMesh = new THREE.Mesh(G.head, skinMat);
  headMesh.position.y = 0.07;
  headMesh.castShadow = true;
  head.add(headMesh);

  if (role === 'boss') {
    // Swept dark grey/charcoal hair + sharp jawline silhouette
    const hair = new THREE.Mesh(G.hair, makeMat(0x28292c, 0.85, 0.08));
    hair.position.set(0, 0.088, 0.012);
    head.add(hair);
    const goldCollar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 12), accentMat);
    goldCollar.rotation.x = Math.PI * 0.5;
    goldCollar.position.set(0, -0.02, 0);
    neck.add(goldCollar);
  } else {
    // Balaclava lower face mask (soldiers) or tactical bare jaw + comms headset (bodyguards)
    if (role === 'soldier') {
      const mask = new THREE.Mesh(G.mask, maskMat);
      mask.position.y = 0.066;
      head.add(mask);
      const helmet = new THREE.Mesh(G.helmet, helmetMat);
      helmet.position.set(0, 0.095, 0.008);
      helmet.castShadow = true;
      head.add(helmet);
      const rim = new THREE.Mesh(G.band, accentMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(0, 0.112, 0.008);
      head.add(rim);
    } else {
      const hair = new THREE.Mesh(G.hair, makeMat(0x23201e, 0.85, 0.04));
      hair.position.set(0, 0.085, 0.01);
      head.add(hair);
    }
    const hBand = new THREE.Mesh(G.headsetBand, gearMat);
    hBand.position.set(0, 0.10, 0);
    const earL = new THREE.Mesh(G.earcup, gearMat); earL.position.set(-0.125, 0.068, 0.005);
    const earR = new THREE.Mesh(G.earcup, gearMat); earR.position.set(0.125, 0.068, 0.005);
    head.add(hBand, earL, earR);
  }

  // Arms (hierarchical upperArm -> elbow -> forearm -> hand)
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.24, 0.24, 0);
    chest.add(shoulder);

    const upper = new THREE.Mesh(G.upperArm, clothMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.30, 0);
    shoulder.add(elbow);

    const ePad = new THREE.Mesh(G.elbowPad, gearMat);
    elbow.add(ePad);

    const fore = new THREE.Mesh(G.foreArm, clothMat);
    fore.position.y = -0.14;
    fore.castShadow = true;
    elbow.add(fore);

    const hand = new THREE.Mesh(G.hand, role === 'boss' ? makeMat(0x161414, 0.55, 0.15) : gearMat);
    hand.position.set(0, -0.28, 0);
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }
  const armR = makeArm(1);
  const armL = makeArm(-1);

  // Weapon Rig anchored directly to Chest (natural two-handed grip locked firmly into shoulder!)
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.14, -0.02, -0.26);
  chest.add(weaponPivot);
  const wBuilt = buildWeaponMesh(role === 'boss', gunMat, pal.accent);
  weaponPivot.add(wBuilt.group);

  // Legs (hierarchical hip -> thigh -> knee -> shin -> boot)
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.112, -0.05, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(G.thigh, pantsMat);
    thigh.scale.set(1.16, 1.0, 1.16);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    if (role !== 'boss') {
      const kPad = new THREE.Mesh(G.kneePad, gearMat);
      kPad.position.set(0, 0.0, -0.072);
      knee.add(kPad);
    }

    const shin = new THREE.Mesh(G.shin, pantsMat);
    shin.scale.set(1.14, 1.0, 1.14);
    shin.position.y = -0.20;
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.40, 0);
    knee.add(ankle);

    const boot = new THREE.Mesh(G.boot, bootMat);
    boot.scale.set(1.08, 1.0, 1.08);
    boot.position.set(0, -0.02, -0.05);
    boot.castShadow = true;
    ankle.add(boot);

    return { hip, knee, ankle };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  const materials = [clothMat, gearMat, pantsMat, bootMat, helmetMat];
  const baseColors = materials.map((m) => m.color.getHex());

  return {
    root,
    bodyGroup,
    pelvis,
    spine,
    chest,
    neck,
    head,
    armL,
    armR,
    weaponPivot,
    mf: wBuilt.mf,
    legL,
    legR,
    materials,
    baseColors,
  };
}

/**
 * Drive natural hierarchical character animation for one frame.
 * @param {object} rig - returned by createArticulatedCharacter
 * @param {object} opts
 *   phase: continuous walk/run stride radians
 *   speedNorm: 0 (idle) -> 0.5 (walk) -> 1.0 (run/sprint)
 *   aimBlend: 0 (low-ready) -> 1 (raised shouldered aim/fire)
 *   neckYaw: independent head/neck turn (radians, clamped +-0.92)
 *   neckPitch: independent head/neck tilt (radians, clamped +-0.45)
 *   elapsed: clock time for breathing/idle sway
 */
export function updateArticulatedRig(rig, opts) {
  const phase = opts.phase || 0;
  const speedNorm = Math.max(0, Math.min(1, opts.speedNorm || 0));
  const aim = Math.max(0, Math.min(1, opts.aimBlend || 0));
  const neckYaw = Math.max(-0.92, Math.min(0.92, opts.neckYaw || 0));
  const neckPitch = Math.max(-0.45, Math.min(0.45, opts.neckPitch || 0));
  const elapsed = opts.elapsed || 0;

  // 1. Leg Locomotion Cycle (distinct bent-knee Walk vs dynamic Run stride!)
  const runAmt = Math.max(0, (speedNorm - 0.45) / 0.55);
  const strideAmp = speedNorm * (0.58 + runAmt * 0.34);
  const sL = Math.sin(phase);
  const sR = Math.sin(phase + Math.PI);
  const cL = Math.cos(phase);
  const cR = Math.cos(phase + Math.PI);

  // Hip swings forward (+X rotation lifts thigh forward toward -Z facing!)
  rig.legL.hip.rotation.x = sL * strideAmp;
  rig.legR.hip.rotation.x = sR * strideAmp;

  // Knee bends backward (negative X rotation!) strongly on recovery / rear push-off
  const kneeIdle = 0.08 + aim * 0.22; // Athletic slightly bent ready knees!
  rig.legL.knee.rotation.x = -(kneeIdle + Math.max(0, -cL) * (0.52 + runAmt * 0.55) * speedNorm + Math.max(0, -sL) * 0.20 * speedNorm);
  rig.legR.knee.rotation.x = -(kneeIdle + Math.max(0, -cR) * (0.52 + runAmt * 0.55) * speedNorm + Math.max(0, -sR) * 0.20 * speedNorm);

  // Ankle pitch counter-levels boot heel-strike & toe-off
  rig.legL.ankle.rotation.x = (sL > 0 ? -sL * 0.22 : -sL * 0.35) * speedNorm + kneeIdle * 0.4;
  rig.legR.ankle.rotation.x = (sR > 0 ? -sR * 0.22 : -sR * 0.35) * speedNorm + kneeIdle * 0.4;

  // Pelvis vertical bounce + crouch drop on Aim/Fire
  const bounce = Math.abs(Math.sin(phase)) * (0.032 + runAmt * 0.048) * speedNorm;
  const breath = Math.sin(elapsed * 1.9) * 0.008;
  rig.pelvis.position.y = 0.94 + bounce - aim * 0.065 + breath;
  rig.pelvis.rotation.y = Math.sin(phase) * 0.06 * speedNorm;
  rig.pelvis.rotation.z = Math.cos(phase) * 0.025 * speedNorm;

  // 2. Spine & Chest lean (forward lean when sprinting, subtle counter-twist!)
  rig.spine.rotation.x = (0.06 + runAmt * 0.24 + aim * 0.09);
  rig.spine.rotation.y = -Math.sin(phase) * 0.07 * speedNorm;
  rig.chest.rotation.x = breath * 1.8;

  // 3. Independent Neck & Head Look-Around (clearly rotates independently from shoulders!)
  rig.neck.rotation.y = neckYaw * 0.45;
  rig.neck.rotation.x = neckPitch * 0.45 - rig.spine.rotation.x * 0.45;
  rig.head.rotation.y = neckYaw * 0.55;
  rig.head.rotation.x = neckPitch * 0.55;

  // 4. Natural Two-Handed Rifle / SMG Pose (anatomically verified right-handed Three.js elbow bends!)
  // Right-handed +X rotates downward vector (0,-1,0) FORWARD toward -Z; keep (shoulder.x + elbow.x) <= 1.57 rad!
  const runTuck = runAmt * (1 - aim);
  const wBobY = Math.sin(phase * 2) * 0.014 * speedNorm;
  const wBobX = Math.cos(phase) * 0.010 * speedNorm;

  // Low-ready patrol -> tucked diagonal sprint carry -> raised cheek-weld shouldered Aim/Fire
  rig.weaponPivot.position.set(
    0.14 - aim * 0.02 - runTuck * 0.06 + wBobX,
    -0.02 + aim * 0.15 + runTuck * 0.04 + wBobY,
    -0.26 + aim * 0.02 + runTuck * 0.02
  );
  rig.weaponPivot.rotation.set(
    -0.20 + aim * 0.21 - runTuck * 0.10,
    0.18 - aim * 0.16 + runTuck * 0.30,
    aim * 0.02 - runTuck * 0.14
  );

  // Right arm: upper arm hangs gently forward/down, forearm sweeps forward cleanly onto pistol grip!
  rig.armR.shoulder.rotation.set(
    0.26 + aim * 0.34 - runTuck * 0.10,
    -0.22 - aim * 0.02 - runTuck * 0.12,
    -0.20 - aim * 0.06
  );
  rig.armR.elbow.rotation.set(
    1.16 - aim * 0.18 + runTuck * 0.08,
    0,
    0
  );

  // Left arm: reaches across chest with bent elbow naturally cradling forward handguard!
  rig.armL.shoulder.rotation.set(
    0.58 + aim * 0.38 - runTuck * 0.12,
    0.56 + aim * 0.06 + runTuck * 0.14,
    0.22 + aim * 0.04
  );
  rig.armL.elbow.rotation.set(
    0.86 - aim * 0.26 + runTuck * 0.12,
    0,
    0
  );
}
