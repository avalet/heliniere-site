// Skinned Humanoid Loader & Animator for Dublin FPS
// Reuses the user's OWN imported rigged GLBs already hosted in ../henrystreet/assets/ (0 MB added!):
//   - Soldier.glb       (49-joint Mixamo Vanguard tactical soldier, clips: Idle, Walk, Run, TPose)
//   - player_dublin.glb (53-joint MPFB2 realistic Dublin male, clips: Idle, Walk, Run, Jump, Duck, Punch)
// Attaches real M416 / SMG meshes directly to RightHand / hand_r bone, drives AnimationMixer cross-fades
// (Idle / Walk / Run), and applies additive procedural neck/head look-around + combat aim raise.
import * as THREE from 'three';

const SOLDIER_URL = '../henrystreet/assets/characters/Soldier.glb';
const BOSS_URL = '../henrystreet/assets/humans/player_dublin.glb';

const SOLDIER_TINTS = [
  { body: 0xc8d0c4, visor: 0xdc2626 }, // Tactical Olive-Slate
  { body: 0xadb8c4, visor: 0xef4444 }, // Urban Grey-Blue
  { body: 0x9aa09a, visor: 0xf59e0b }, // Charcoal Recon
  { body: 0xcfc7b0, visor: 0xdc2626 }, // Ranger Khaki
];
const BODYGUARD_TINT = { body: 0x5c687c, visor: 0x38bdf8 };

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

function makeWeaponGeo(isSmg) {
  const g = new THREE.Group();
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.34, metalness: 0.84 });
  const accentMat = new THREE.MeshBasicMaterial({ color: isSmg ? 0xd4a438 : 0xef4444 });
  const s = isSmg ? 0.72 : 1.0;

  const recv = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.075, 0.36 * s), gunMat);
  recv.position.set(0, 0.04, -0.09 * s);
  recv.castShadow = true;

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.09, 0.22 * (isSmg ? 0.78 : 1.0)), gunMat);
  stock.position.set(0, 0.03, 0.17 * (isSmg ? 0.82 : 1.0));

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.30 * s, 6), gunMat);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, 0.05, -0.37 * s);
  barrel.castShadow = true;

  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.135, 0.06), gunMat);
  mag.rotation.x = isSmg ? -0.22 : 0.18;
  mag.position.set(0, -0.04, -0.10 * s);

  const optic = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.07), gunMat);
  optic.position.set(0, 0.098, -0.05 * s);

  const dot = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.02), accentMat);
  dot.position.set(0, 0.10, -0.018 * s);

  const mf = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  mf.position.set(0, 0.05, -0.54 * s);
  mf.visible = false;

  g.add(recv, stock, barrel, mag, optic, dot, mf);
  return { group: g, mf };
}

function findClip(clips, name) {
  if (!clips || !clips.length) return null;
  const lo = name.toLowerCase();
  return clips.find((c) => c.name.toLowerCase() === lo)
    || clips.find((c) => c.name.toLowerCase().includes(lo))
    || null;
}

/** Preload Soldier.glb and player_dublin.glb once in parallel. */
export function loadImportedHumanoids(loader) {
  if (_loadPromise) return _loadPromise;
  const loadOne = (url) => new Promise((res) => {
    loader.load(url, (gltf) => res(gltf), undefined, (err) => {
      console.warn('Humanoid GLB load warning:', url, err);
      res(null);
    });
  });
  _loadPromise = Promise.all([loadOne(SOLDIER_URL), loadOne(BOSS_URL)]).then(([soldierGltf, bossGltf]) => {
    _cache = { soldierGltf, bossGltf };
    return _cache;
  });
  return _loadPromise;
}

/**
 * Create a real rigged & animated humanoid character from imported GLBs.
 * @param {'soldier'|'bodyguard'|'boss'} role
 * @param {number} paletteIdx
 */
export function createImportedCharacter(role = 'soldier', paletteIdx = 0) {
  const isBoss = role === 'boss';
  const gltf = isBoss ? (_cache?.bossGltf || _cache?.soldierGltf) : (_cache?.soldierGltf || _cache?.bossGltf);
  if (!gltf) return null;

  const usingMixamo = gltf === _cache?.soldierGltf;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const model = cloneSkinned(gltf.scene);
  // Align forward to -Z: Mixamo Soldier.glb faces -Z natively; MPFB2 player_dublin.glb faces +Z so rotate PI!
  model.rotation.y = usingMixamo ? 0 : Math.PI;
  model.position.set(0, 0, 0);

  const materials = [];
  const baseColors = [];
  const tint = role === 'bodyguard' ? BODYGUARD_TINT : SOLDIER_TINTS[paletteIdx % SOLDIER_TINTS.length];

  model.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.frustumCulled = false; // Prevent skinned mesh disappearing when root is near edge
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const clonedMats = mats.map((src) => {
      if (!src) return src;
      const m = src.clone();
      const mn = (m.name || '').toLowerCase();
      if (isBoss) {
        if (mn.includes('casualsuit')) {
          m.color.setHex(0x8e1922); // Bold crimson Gang Leader armored suit!
          m.emissive = new THREE.Color(0x280609);
          m.emissiveIntensity = 0.35;
          m.roughness = 0.56;
          m.metalness = 0.16;
        } else if (mn.includes('shoes')) {
          m.color.setHex(0x141518);
        }
      } else if (usingMixamo) {
        if (mn.includes('visor')) {
          m.color.setHex(tint.visor);
          m.emissive = new THREE.Color(tint.visor);
          m.emissiveIntensity = role === 'bodyguard' ? 0.55 : 0.35;
          m.roughness = 0.18;
          m.metalness = 0.65;
        } else if (mn.includes('body')) {
          m.color.setHex(tint.body);
          m.roughness = 0.72;
          m.metalness = 0.24;
        }
      }
      materials.push(m);
      baseColors.push(m.color ? m.color.getHex() : 0xffffff);
      return m;
    });
    obj.material = Array.isArray(obj.material) ? clonedMats : clonedMats[0];
  });

  bodyGroup.add(model);

  // Locate key skeleton bones for weapon attachment + procedural neck look-around + combat aim!
  const findBone = (names) => {
    let found = null;
    model.traverse((o) => {
      if (found || !o.isBone) return;
      const on = (o.name || '').toLowerCase();
      if (names.some((nm) => on === nm || on.endsWith(nm))) found = o;
    });
    return found;
  };

  const boneNeck = findBone(usingMixamo ? ['mixamorig:neck', 'neck'] : ['neck_01', 'neck']);
  const boneHead = findBone(usingMixamo ? ['mixamorig:head', 'head'] : ['head']);
  const boneRightHand = findBone(usingMixamo ? ['mixamorig:righthand', 'righthand'] : ['hand_r']);
  const boneRightArm = findBone(usingMixamo ? ['mixamorig:rightarm', 'rightarm'] : ['upperarm_r']);
  const boneLeftArm = findBone(usingMixamo ? ['mixamorig:leftarm', 'leftarm'] : ['upperarm_l']);

  // Boss signature gold tactical collar badge so he's unmistakable in the Aviva VIP seats
  if (isBoss && boneNeck) {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.015, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xd4a438, emissive: 0x705010, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.28 })
    );
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(0, 0.02, 0);
    boneNeck.add(collar);
  }

  // Attach rifle / SMG via world-oriented weaponAnchor mounted on the REAL right hand bone!
  const wBuilt = makeWeaponGeo(isBoss);
  const weaponAnchor = new THREE.Group();
  weaponAnchor.add(wBuilt.group);
  if (boneRightHand) {
    // Compensate for Mixamo Character node scale (0.01) so rifle stays exact real-world meters!
    const wScale = new THREE.Vector3();
    boneRightHand.updateWorldMatrix(true, false);
    boneRightHand.getWorldScale(wScale);
    const invS = wScale.x > 0.0001 && wScale.x < 0.2 ? (1.0 / wScale.x) : 1.0;
    weaponAnchor.scale.setScalar(invS);
    weaponAnchor.position.set(0, (usingMixamo ? 0.04 : 0.06) * invS, 0);
    boneRightHand.add(weaponAnchor);
  } else {
    weaponAnchor.position.set(0.22, 1.18, -0.32);
    bodyGroup.add(weaponAnchor);
  }

  // Setup AnimationMixer with Idle / Walk / Run clips
  const mixer = new THREE.AnimationMixer(model);
  const clipIdle = findClip(gltf.animations, 'Idle');
  const clipWalk = findClip(gltf.animations, 'Walk');
  const clipRun = findClip(gltf.animations, 'Run');

  const actions = {};
  if (clipIdle) {
    actions.idle = mixer.clipAction(clipIdle);
    actions.idle.play();
    actions.idle.time = Math.random() * clipIdle.duration;
  }
  if (clipWalk) {
    actions.walk = mixer.clipAction(clipWalk);
    actions.walk.play();
    actions.walk.setEffectiveWeight(0);
    actions.walk.time = Math.random() * clipWalk.duration;
  }
  if (clipRun) {
    actions.run = mixer.clipAction(clipRun);
    actions.run.play();
    actions.run.setEffectiveWeight(0);
    actions.run.time = Math.random() * clipRun.duration;
  }

  return {
    root,
    bodyGroup,
    model,
    mixer,
    actions,
    bones: { neck: boneNeck, head: boneHead, rArm: boneRightArm, lArm: boneLeftArm, rHand: boneRightHand },
    usingMixamo,
    weaponAnchor,
    mf: wBuilt.mf,
    materials,
    baseColors,
    isImported: true,
    _wIdle: 1,
    _wWalk: 0,
    _wRun: 0,
  };
}

const _qParentW = new THREE.Quaternion();
const _qRootW = new THREE.Quaternion();
const _qOffset = new THREE.Quaternion();
const _eulerOffset = new THREE.Euler(0, 0, 0, 'YXZ');

/**
 * Update AnimationMixer blend weights (Idle / Walk / Run) + additive neck look-around & aim pose.
 */
export function updateImportedCharacter(rig, dt, opts) {
  if (!rig || !rig.mixer) return;
  const speedNorm = Math.max(0, Math.min(1, opts.speedNorm || 0));
  const aim = Math.max(0, Math.min(1, opts.aimBlend || 0));
  const neckYaw = Math.max(-0.85, Math.min(0.85, opts.neckYaw || 0));
  const neckPitch = Math.max(-0.38, Math.min(0.38, opts.neckPitch || 0));

  // Smooth target clip weights: Idle (<0.12) -> Walk (~0.48) -> Run (>0.78)
  let tIdle = 0, tWalk = 0, tRun = 0;
  if (speedNorm < 0.12) {
    tIdle = 1.0;
  } else if (speedNorm < 0.72) {
    const f = Math.min(1, (speedNorm - 0.12) / 0.36);
    tWalk = f;
    tIdle = 1.0 - f;
  } else if (rig.actions.run) {
    const f = Math.min(1, (speedNorm - 0.72) / 0.25);
    tRun = f;
    tWalk = 1.0 - f;
  } else {
    tWalk = 1.0;
  }

  const blendRate = Math.min(1, dt * 8.0);
  rig._wIdle += (tIdle - rig._wIdle) * blendRate;
  rig._wWalk += (tWalk - rig._wWalk) * blendRate;
  rig._wRun += (tRun - rig._wRun) * blendRate;

  if (rig.actions.idle) rig.actions.idle.setEffectiveWeight(rig._wIdle);
  if (rig.actions.walk) {
    rig.actions.walk.setEffectiveWeight(rig._wWalk);
    rig.actions.walk.timeScale = 0.85 + speedNorm * 0.65;
  }
  if (rig.actions.run) {
    rig.actions.run.setEffectiveWeight(rig._wRun);
    rig.actions.run.timeScale = 0.95 + speedNorm * 0.35;
  }

  rig.mixer.update(dt);

  // Additive procedural neck & head look-around (layered cleanly ON TOP of the clip pose!)
  if (rig.bones.neck) {
    rig.bones.neck.rotation.y += neckYaw * 0.45;
    rig.bones.neck.rotation.x += neckPitch * 0.40;
  }
  if (rig.bones.head) {
    rig.bones.head.rotation.y += neckYaw * 0.55;
    rig.bones.head.rotation.x += neckPitch * 0.45;
  }

  // Natural tactical weapon carry pose layered cleanly over Idle/Walk/Run (never dangles at hip!)
  const carry = 0.56 + aim * 0.44;
  if (rig.bones.rArm) {
    rig.bones.rArm.rotation.x += (rig.usingMixamo ? -0.96 : -0.82) * carry;
    rig.bones.rArm.rotation.z += (rig.usingMixamo ? 0.22 : 0.14) * carry;
  }
  if (rig.bones.lArm) {
    rig.bones.lArm.rotation.x += (rig.usingMixamo ? -0.88 : -0.76) * carry;
    rig.bones.lArm.rotation.y += (rig.usingMixamo ? -0.38 : 0.34) * carry;
  }

  // World-space aligned rifle grip inside RightHand bone (100% immune to Mixamo/MPFB2 bone roll!)
  if (rig.weaponAnchor && rig.bones.rHand) {
    rig.root.updateMatrixWorld(true);
    rig.root.getWorldQuaternion(_qRootW);
    rig.bones.rHand.getWorldQuaternion(_qParentW);
    // Low-ready patrol tilts barrel slightly down (-0.22) and across chest (+0.24); aiming snaps dead-level!
    const pitchDown = (1.0 - aim) * -0.22;
    const acrossChest = (1.0 - aim) * 0.24;
    _eulerOffset.set(pitchDown, acrossChest, 0, 'YXZ');
    _qOffset.setFromEuler(_eulerOffset);
    rig.weaponAnchor.quaternion.copy(_qParentW).invert().multiply(_qRootW).multiply(_qOffset);
  }
}

export function resetImportedCharacterPose(rig) {
  if (!rig) return;
  rig.bodyGroup.rotation.set(0, 0, 0);
  rig.bodyGroup.position.set(0, 0, 0);
}
