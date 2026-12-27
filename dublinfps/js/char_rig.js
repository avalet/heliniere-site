// Skinned Full-Body Articulated Humanoid Loader & Animator for Dublin FPS (v16)
// Reuses the user's OWN imported rigged GLBs hosted in ../henrystreet/assets/ (0 MB added to repo!):
//   - Soldier.glb       (49-joint Mixamo Vanguard tactical soldier, clips: Idle, Walk, Run, TPose)
//   - player_dublin.glb (53-joint MPFB2 realistic Dublin male, clips: Idle, Walk, Run, Duck, Jump, Punch)
//   - tracksuit_lad.glb (53-joint MPFB2 street enforcer, clips: Walk, Idle)
//
// Full-body articulation combines:
//   1. Native AnimationMixer bone-clip cross-fading (Idle -> Walk -> Run -> Duck)
//   2. Layered procedural joints on hips, spine, knees, elbows, shoulders, neck & head:
//      - Combat crouch/kneel (hip drop + bent thighs/knees + leaning spine)
//      - Two-handed tactical rifle carry with bent elbows (RightForeArm + LeftForeArm)
//      - World-space aligned weaponAnchor mounted directly on RightHand/hand_r bone
//      - Forward sprint torso lean, sideways strafe banking, chest breathing heave
//      - Recoil kick on fire, upper-body stagger flinch on hit, knee-buckle collapse on death
import * as THREE from 'three';

const SOLDIER_URL = '../henrystreet/assets/characters/Soldier.glb';
const BOSS_URL = '../henrystreet/assets/humans/player_dublin.glb';
const ENFORCER_URL = '../henrystreet/assets/humans/tracksuit_lad.glb';

const ROLE_TINTS = {
  breacher:  { body: 0x565e54, visor: 0xef4444, em: 0.72 }, // Dark Olive-Slate, crimson visor (rush/flank)
  rifleman:  { body: 0x768290, visor: 0xf59e0b, em: 0.65 }, // Urban Tactical Grey-Blue, amber visor
  recon:     { body: 0x3b444b, visor: 0x34d399, em: 0.75 }, // Charcoal Obsidian, emerald-jade optic visor
  bodyguard: { body: 0x455066, visor: 0x38bdf8, em: 0.72 }, // Aviva Navy Security, cyan visor
};

let _cache = null;
let _loadPromise = null;

/** Zero-dependency SkeletonUtils.clone() equivalent for Three.js SkinnedMesh hierarchies. */
function cloneSkinned(source) {
  const sourceLookup = new Map();
  const cloneLookup = new Map();
  const clone = source.clone(true);

  function parallelTraverse(a, b, cb) {
    cb(a, b);
    for (let i = 0; i < a.children.length; i++) {
      parallelTraverse(a.children[i], b.children[i], cb);
    }
  }
  parallelTraverse(source, clone, (srcNode, clNode) => {
    sourceLookup.set(clNode, srcNode);
    cloneLookup.set(srcNode, clNode);
  });

  clone.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    const srcMesh = sourceLookup.get(node);
    const srcSkel = srcMesh.skeleton;
    node.skeleton = srcSkel.clone();
    node.bindMatrix.copy(srcMesh.bindMatrix);
    node.skeleton.bones = srcSkel.bones.map((b) => cloneLookup.get(b));
    node.bind(node.skeleton, node.bindMatrix);
  });
  return clone;
}

function makeWeaponGeo(variant = 'rifle') {
  const g = new THREE.Group();
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.32, metalness: 0.82 });
  const tanMat = new THREE.MeshStandardMaterial({ color: 0x3c3a32, roughness: 0.56, metalness: 0.30 });
  const accentColor = variant === 'smg' ? 0xf59e0b : (variant === 'dmr' ? 0x34d399 : 0xef4444);
  const accentMat = new THREE.MeshBasicMaterial({ color: accentColor });

  const s = variant === 'smg' ? 0.72 : (variant === 'dmr' ? 1.18 : 1.0);

  const recv = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.078, 0.36 * s), gunMat);
  recv.position.set(0, 0.04, -0.09 * s);
  recv.castShadow = true;

  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.036, 0.24 * s), tanMat);
  rail.position.set(0, 0.045, -0.27 * s);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.095, 0.22 * (variant === 'smg' ? 0.72 : 1.0)), gunMat);
  stock.position.set(0, 0.032, 0.17 * (variant === 'smg' ? 0.78 : 1.0));

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.32 * s, 6), gunMat);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, 0.05, -0.39 * s);
  barrel.castShadow = true;

  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.14, 0.06), gunMat);
  mag.rotation.x = variant === 'smg' ? -0.22 : 0.18;
  mag.position.set(0, -0.042, -0.10 * s);

  const optic = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.048, variant === 'dmr' ? 0.13 : 0.072), gunMat);
  optic.position.set(0, 0.098, -0.05 * s);

  const dot = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.02), accentMat);
  dot.position.set(0, 0.10, -0.012 * s);

  const mf = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  mf.position.set(0, 0.05, -0.57 * s);
  mf.visible = false;

  g.add(recv, rail, stock, barrel, mag, optic, dot, mf);
  return { group: g, mf };
}

function findClip(clips, name) {
  if (!clips || !clips.length) return null;
  const lo = name.toLowerCase();
  return clips.find((c) => c.name.toLowerCase() === lo)
    || clips.find((c) => c.name.toLowerCase().includes(lo))
    || null;
}

/** Preload Soldier.glb, player_dublin.glb, and tracksuit_lad.glb once in parallel. */
export function loadImportedHumanoids(loader) {
  if (_loadPromise) return _loadPromise;
  const loadOne = (url) => new Promise((res) => {
    loader.load(url, (gltf) => res(gltf), undefined, (err) => {
      console.warn('Humanoid GLB load warning:', url, err);
      res(null);
    });
  });
  _loadPromise = Promise.all([loadOne(SOLDIER_URL), loadOne(BOSS_URL), loadOne(ENFORCER_URL)]).then(([soldierGltf, bossGltf, enforcerGltf]) => {
    _cache = { soldierGltf, bossGltf, enforcerGltf };
    return _cache;
  });
  return _loadPromise;
}

/**
 * Create a real rigged, full-body articulated humanoid character from imported GLBs.
 * @param {'soldier'|'breacher'|'rifleman'|'recon'|'enforcer'|'bodyguard'|'boss'} role
 * @param {number} paletteIdx
 */
export function createImportedCharacter(role = 'rifleman', paletteIdx = 0) {
  const isBoss = role === 'boss';
  const isEnforcer = role === 'enforcer';
  let gltf = null;
  if (isBoss) gltf = _cache?.bossGltf || _cache?.soldierGltf;
  else if (isEnforcer) gltf = _cache?.enforcerGltf || _cache?.soldierGltf;
  else gltf = _cache?.soldierGltf || _cache?.bossGltf;
  if (!gltf) return null;

  const usingMixamo = gltf === _cache?.soldierGltf;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const model = cloneSkinned(gltf.scene);
  // Align forward to -Z: Mixamo Soldier.glb faces -Z; MPFB2 humanoids face +Z -> rotate PI!
  model.rotation.y = usingMixamo ? 0 : Math.PI;
  model.position.set(0, 0, 0);

  const materials = [];
  const baseColors = [];
  const fallbackRoles = ['breacher', 'rifleman', 'recon'];
  const tintKey = role === 'bodyguard' ? 'bodyguard' : (ROLE_TINTS[role] ? role : fallbackRoles[paletteIdx % 3]);
  const tint = ROLE_TINTS[tintKey] || ROLE_TINTS.rifleman;

  model.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.frustumCulled = false;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const clonedMats = mats.map((src) => {
      if (!src) return src;
      const m = src.clone();
      const mn = (m.name || '').toLowerCase();
      if (isBoss) {
        if (mn.includes('casualsuit')) {
          m.color.setHex(0x8e1922);
          m.emissive = new THREE.Color(0x2e080c);
          m.emissiveIntensity = 0.42;
          m.roughness = 0.54;
          m.metalness = 0.16;
        } else if (mn.includes('shoes')) {
          m.color.setHex(0x141518);
        }
      } else if (isEnforcer) {
        if (mn.includes('tracksuit') || mn.includes('suit') || mn.includes('top') || mn.includes('jacket')) {
          m.color.setHex(paletteIdx % 2 === 0 ? 0x2c333b : 0x3b2328);
          m.roughness = 0.72;
        }
      } else if (usingMixamo) {
        if (mn.includes('visor')) {
          m.color.setHex(tint.visor);
          m.emissive = new THREE.Color(tint.visor);
          m.emissiveIntensity = tint.em;
          m.roughness = 0.16;
          m.metalness = 0.65;
        } else if (mn.includes('body')) {
          m.color.setHex(tint.body);
          m.roughness = 0.68;
          m.metalness = 0.28;
        }
      }
      materials.push(m);
      baseColors.push(m.color ? m.color.getHex() : 0xffffff);
      return m;
    });
    obj.material = Array.isArray(obj.material) ? clonedMats : clonedMats[0];
  });

  bodyGroup.add(model);

  const findBone = (names) => {
    let found = null;
    model.traverse((o) => {
      if (found || !o.isBone) return;
      const on = (o.name || '').toLowerCase();
      if (names.some((nm) => on === nm || on.endsWith(nm))) found = o;
    });
    return found;
  };

  const bones = usingMixamo ? {
    hips: findBone(['mixamorig:hips']),
    spine: findBone(['mixamorig:spine']),
    spine1: findBone(['mixamorig:spine1', 'mixamorig:spine2']),
    neck: findBone(['mixamorig:neck']),
    head: findBone(['mixamorig:head']),
    rArm: findBone(['mixamorig:rightarm']),
    rForeArm: findBone(['mixamorig:rightforearm']),
    rHand: findBone(['mixamorig:righthand']),
    lArm: findBone(['mixamorig:leftarm']),
    lForeArm: findBone(['mixamorig:leftforearm']),
    rUpLeg: findBone(['mixamorig:rightupleg']),
    rLeg: findBone(['mixamorig:rightleg']),
    lUpLeg: findBone(['mixamorig:leftupleg']),
    lLeg: findBone(['mixamorig:leftleg']),
  } : {
    hips: findBone(['pelvis']),
    spine: findBone(['spine_01']),
    spine1: findBone(['spine_03', 'spine_02']),
    neck: findBone(['neck_01', 'neck']),
    head: findBone(['head']),
    rArm: findBone(['upperarm_r']),
    rForeArm: findBone(['lowerarm_r']),
    rHand: findBone(['hand_r']),
    lArm: findBone(['upperarm_l']),
    lForeArm: findBone(['lowerarm_l']),
    rUpLeg: findBone(['thigh_r']),
    rLeg: findBone(['calf_r']),
    lUpLeg: findBone(['thigh_l']),
    lLeg: findBone(['calf_l']),
  };

  // Boss signature gold tactical collar badge so he's unmistakable in Aviva VIP seats
  if (isBoss && bones.neck) {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.015, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xd4a438, emissive: 0x705010, emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.25 })
    );
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(0, 0.02, 0);
    bones.neck.add(collar);
  }

  // Distinct glowing shoulder IFF pip on tactical soldiers so roles read immediately at range!
  if (!isBoss && !isEnforcer && bones.spine1) {
    const wScale = new THREE.Vector3();
    bones.spine1.updateWorldMatrix(true, false);
    bones.spine1.getWorldScale(wScale);
    const invS = wScale.x > 0.0001 && wScale.x < 0.2 ? (1.0 / wScale.x) : 1.0;
    const pip = new THREE.Mesh(
      new THREE.BoxGeometry(0.055 * invS, 0.028 * invS, 0.08 * invS),
      new THREE.MeshBasicMaterial({ color: tint.visor })
    );
    pip.position.set(0.24 * invS, 0.14 * invS, 0);
    bones.spine1.add(pip);
  }

  const wVariant = isBoss ? 'smg' : (role === 'recon' ? 'dmr' : 'rifle');
  const wBuilt = makeWeaponGeo(wVariant);
  const weaponAnchor = new THREE.Group();
  weaponAnchor.add(wBuilt.group);
  if (bones.rHand) {
    const wScale = new THREE.Vector3();
    bones.rHand.updateWorldMatrix(true, false);
    bones.rHand.getWorldScale(wScale);
    const invS = wScale.x > 0.0001 && wScale.x < 0.2 ? (1.0 / wScale.x) : 1.0;
    weaponAnchor.scale.setScalar(invS);
    weaponAnchor.position.set(0, (usingMixamo ? 0.04 : 0.06) * invS, 0);
    bones.rHand.add(weaponAnchor);
  } else {
    weaponAnchor.position.set(0.22, 1.18, -0.32);
    bodyGroup.add(weaponAnchor);
  }

  // Setup AnimationMixer with Idle / Walk / Run / Duck clips
  const mixer = new THREE.AnimationMixer(model);
  const clipIdle = findClip(gltf.animations, 'Idle');
  const clipWalk = findClip(gltf.animations, 'Walk');
  const clipRun = findClip(gltf.animations, 'Run');
  const clipDuck = findClip(gltf.animations, 'Duck');

  const actions = {};
  const mkAction = (clip, weight) => {
    if (!clip) return null;
    const a = mixer.clipAction(clip);
    a.play();
    a.setEffectiveWeight(weight);
    a.time = Math.random() * clip.duration;
    return a;
  };
  actions.idle = mkAction(clipIdle, 1);
  actions.walk = mkAction(clipWalk, 0);
  actions.run = mkAction(clipRun, 0);
  actions.duck = mkAction(clipDuck, 0);

  return {
    root,
    bodyGroup,
    model,
    mixer,
    actions,
    bones,
    usingMixamo,
    weaponAnchor,
    mf: wBuilt.mf,
    materials,
    baseColors,
    isImported: true,
    _wIdle: 1,
    _wWalk: 0,
    _wRun: 0,
    _wDuck: 0,
    _breathSeed: Math.random() * Math.PI * 2,
    _hipsBaseY: bones.hips ? bones.hips.position.y : 0,
    _hipsScaleInv: bones.hips ? (() => {
      const s = new THREE.Vector3();
      bones.hips.updateWorldMatrix(true, false);
      bones.hips.getWorldScale(s);
      return s.x > 0.0001 && s.x < 0.2 ? (1.0 / s.x) : 1.0;
    })() : 1.0,
  };
}

const _qParentW = new THREE.Quaternion();
const _qRootW = new THREE.Quaternion();
const _qOffset = new THREE.Quaternion();
const _eulerOffset = new THREE.Euler(0, 0, 0, 'YXZ');

/**
 * Full-body articulated update combining native AnimationMixer clip blending + procedural
 * crouch knees, bent-elbow two-handed rifle hold, sprint lean, strafe bank, recoil kick,
 * hit flinch, breathing chest heave, and independent neck/head/spine look-around!
 */
export function updateImportedCharacter(rig, dt, opts) {
  if (!rig || !rig.mixer) return;
  const speedNorm = Math.max(0, Math.min(1, opts.speedNorm || 0));
  const aim = Math.max(0, Math.min(1, opts.aimBlend || 0));
  const crouch = Math.max(0, Math.min(1, opts.crouchBlend || 0));
  const strafeTilt = Math.max(-1, Math.min(1, opts.strafeTilt || 0));
  const fireKick = Math.max(0, Math.min(1, opts.fireKick || 0));
  const hitFlinch = Math.max(0, Math.min(1, opts.hitFlinch || 0));
  const neckYaw = Math.max(-0.9, Math.min(0.9, opts.neckYaw || 0));
  const neckPitch = Math.max(-0.42, Math.min(0.42, opts.neckPitch || 0));
  const elapsed = opts.elapsed || (performance.now() * 0.001);

  // Crisp locomotion clip weights — NO mushy half-idle gliding while walking/running!
  let tIdle = 0, tWalk = 0, tRun = 0, tDuck = 0;
  if (crouch > 0.35 && rig.actions.duck) {
    tDuck = crouch;
    tIdle = 1.0 - crouch;
  } else if (speedNorm < 0.07) {
    tIdle = 1.0;
  } else if (speedNorm < 0.56 || !rig.actions.run) {
    tWalk = Math.min(1.0, (speedNorm - 0.03) / 0.14);
    tIdle = 1.0 - tWalk;
  } else {
    tRun = Math.min(1.0, (speedNorm - 0.54) / 0.20);
    tWalk = 1.0 - tRun;
  }

  const blendRate = Math.min(1, dt * 11.0);
  rig._wIdle += (tIdle - rig._wIdle) * blendRate;
  rig._wWalk += (tWalk - rig._wWalk) * blendRate;
  rig._wRun += (tRun - rig._wRun) * blendRate;
  rig._wDuck += (tDuck - rig._wDuck) * blendRate;

  if (rig.actions.idle) rig.actions.idle.setEffectiveWeight(rig._wIdle);
  if (rig.actions.walk) {
    rig.actions.walk.setEffectiveWeight(rig._wWalk);
    rig.actions.walk.timeScale = 0.92 + speedNorm * 0.72;
  }
  if (rig.actions.run) {
    rig.actions.run.setEffectiveWeight(rig._wRun);
    rig.actions.run.timeScale = 0.96 + speedNorm * 0.38;
  }
  if (rig.actions.duck) {
    rig.actions.duck.setEffectiveWeight(rig._wDuck);
  }

  rig.mixer.update(dt);

  const b = rig.bones;
  const breath = Math.sin(elapsed * 2.2 + rig._breathSeed);
  const sprintF = Math.max(0, (speedNorm - 0.55) / 0.45);

  // 1. Hips crouch drop + articulated thigh/knee bend (works even on Soldier.glb which has no Duck clip!)
  if (crouch > 0.02 && (!rig.actions.duck || rig.usingMixamo)) {
    const dropM = 0.34 * crouch;
    rig.bodyGroup.position.y = -dropM;
    if (b.rUpLeg) b.rUpLeg.rotation.x += (rig.usingMixamo ? 0.68 : -0.68) * crouch;
    if (b.rLeg)   b.rLeg.rotation.x   += (rig.usingMixamo ? -1.05 : 1.05) * crouch;
    if (b.lUpLeg) b.lUpLeg.rotation.x += (rig.usingMixamo ? 0.52 : -0.52) * crouch;
    if (b.lLeg)   b.lLeg.rotation.x   += (rig.usingMixamo ? -0.92 : 0.92) * crouch;
  } else {
    rig.bodyGroup.position.y = 0;
  }

  // 2. Spine breathing, forward sprint lean, strafe bank, recoil kick & hit flinch!
  if (b.spine) {
    b.spine.rotation.x += (sprintF * 0.22 + crouch * 0.24 - fireKick * 0.14 - hitFlinch * 0.36 + breath * 0.022);
    b.spine.rotation.z += strafeTilt * 0.12 + hitFlinch * 0.14;
  }
  if (b.spine1) {
    b.spine1.rotation.y += neckYaw * 0.22;
    b.spine1.rotation.x += (-fireKick * 0.12 - hitFlinch * 0.24 + breath * 0.018);
  }

  // 3. Independent cervical NECK + HEAD look-around
  if (b.neck) {
    b.neck.rotation.y += neckYaw * 0.38;
    b.neck.rotation.x += neckPitch * 0.38 - hitFlinch * 0.22;
  }
  if (b.head) {
    b.head.rotation.y += neckYaw * 0.48;
    b.head.rotation.x += neckPitch * 0.44 - fireKick * 0.08 - hitFlinch * 0.28;
  }

  // 4. Natural two-handed rifle hold with BENT ELBOWS (layered cleanly over clips!)
  const carry = 0.60 + aim * 0.40;
  if (b.rArm) {
    b.rArm.rotation.x += (rig.usingMixamo ? -0.82 : -0.70) * carry - fireKick * 0.22;
    b.rArm.rotation.z += (rig.usingMixamo ? 0.18 : 0.12) * carry;
  }
  if (b.rForeArm) {
    b.rForeArm.rotation.x += (rig.usingMixamo ? -0.52 : -0.45) * carry;
    b.rForeArm.rotation.z += (rig.usingMixamo ? -0.35 : 0.25) * carry;
  }
  if (b.lArm) {
    b.lArm.rotation.x += (rig.usingMixamo ? -0.78 : -0.68) * carry;
    b.lArm.rotation.y += (rig.usingMixamo ? -0.46 : 0.42) * carry;
  }
  if (b.lForeArm) {
    b.lForeArm.rotation.x += (rig.usingMixamo ? -0.64 : -0.55) * carry;
  }

  // 5. World-space aligned weaponAnchor (immune to Mixamo/MPFB2 bone roll!)
  if (rig.weaponAnchor && b.rHand) {
    rig.root.updateMatrixWorld(true);
    rig.root.getWorldQuaternion(_qRootW);
    b.rHand.getWorldQuaternion(_qParentW);
    const pitchDown = (1.0 - aim) * -0.18 + fireKick * 0.18;
    const acrossChest = (1.0 - aim) * 0.20;
    _eulerOffset.set(pitchDown, acrossChest, 0, 'YXZ');
    _qOffset.setFromEuler(_eulerOffset);
    rig.weaponAnchor.quaternion.copy(_qParentW).invert().multiply(_qRootW).multiply(_qOffset);
  }
}

/** Articulated knee-buckle collapse death pose (no stiff plank tipping!) */
export function updateCharacterDeathPose(rig, deathT) {
  if (!rig) return;
  const t = Math.max(0, Math.min(1, deathT));
  const ease = 1.0 - Math.pow(1.0 - t, 3);
  rig.bodyGroup.position.y = -ease * 0.88;
  rig.bodyGroup.rotation.x = ease * (Math.PI * 0.46);
  const b = rig.bones;
  if (b) {
    if (b.rUpLeg) b.rUpLeg.rotation.x = (rig.usingMixamo ? 0.85 : -0.85) * ease;
    if (b.rLeg) b.rLeg.rotation.x = (rig.usingMixamo ? -1.2 : 1.2) * ease;
    if (b.lUpLeg) b.lUpLeg.rotation.x = (rig.usingMixamo ? 0.65 : -0.65) * ease;
    if (b.lLeg) b.lLeg.rotation.x = (rig.usingMixamo ? -1.0 : 1.0) * ease;
    if (b.spine) b.spine.rotation.x = -0.35 * ease;
    if (b.head) b.head.rotation.x = -0.25 * ease;
  }
}

export function resetImportedCharacterPose(rig) {
  if (!rig) return;
  rig.bodyGroup.rotation.set(0, 0, 0);
  rig.bodyGroup.position.set(0, 0, 0);
}
