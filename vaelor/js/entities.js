import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const CHAMPION_GLB_URLS = {
  sword: '/vaelor/assets/models/knight.glb?v=1',
  auto: '/vaelor/assets/models/crossbowman.glb?v=1',
  sniper: '/vaelor/assets/models/sorcerer.glb?v=1',
  ranger: '/vaelor/assets/models/archer.glb?v=1',
};

const _gltfLoader = new GLTFLoader();
const _championTemplates = new Map();
const _championPromises = new Map();

function loadChampionTemplate(classId) {
  const url = CHAMPION_GLB_URLS[classId];
  if (!url) return Promise.resolve(null);
  if (_championTemplates.has(classId)) return Promise.resolve(_championTemplates.get(classId));
  if (_championPromises.has(classId)) return _championPromises.get(classId);
  const p = new Promise((resolve) => {
    _gltfLoader.load(
      url,
      (gltf) => {
        _championTemplates.set(classId, gltf.scene);
        resolve(gltf.scene);
      },
      undefined,
      () => resolve(null)
    );
  });
  _championPromises.set(classId, p);
  return p;
}

// Kick off background preload immediately so all 4 rigged models are hot before Play is clicked
Object.keys(CHAMPION_GLB_URLS).forEach((cid) => loadChampionTemplate(cid));

// Reusable scratch math objects (zero per-frame GC allocation)
const _qDelta = new THREE.Quaternion();
const _eDelta = new THREE.Euler(0, 0, 0, 'XYZ');
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _invMat = new THREE.Matrix4();

function setBoneDeltaRot(bone, rx = 0, ry = 0, rz = 0) {
  if (!bone || !bone.userData.restQuat) return;
  _eDelta.set(rx, ry, rz, 'XYZ');
  _qDelta.setFromEuler(_eDelta);
  bone.quaternion.copy(_qDelta).multiply(bone.userData.restQuat);
}

function setBoneLocalRot(bone, rx = 0, ry = 0, rz = 0) {
  if (!bone || !bone.userData.restQuat) return;
  _eDelta.set(rx, ry, rz, 'XYZ');
  _qDelta.setFromEuler(_eDelta);
  bone.quaternion.copy(bone.userData.restQuat).multiply(_qDelta);
}

function setBoneDeltaPos(bone, dx = 0, dy = 0, dz = 0) {
  if (!bone || !bone.userData.restPos) return;
  const rp = bone.userData.restPos;
  bone.position.set(rp.x + dx, rp.y + dy, rp.z + dz);
}

function orientCylinderBetween(mesh, p1, p2) {
  _vMid.addVectors(p1, p2).multiplyScalar(0.5);
  _vDir.subVectors(p2, p1);
  const len = _vDir.length();
  mesh.position.copy(_vMid);
  if (len > 0.0005) {
    _vDir.multiplyScalar(1 / len);
    mesh.quaternion.setFromUnitVectors(_vUp, _vDir);
    mesh.scale.set(1, len, 1);
  }
}

function buildRiggedChampionInstance(template, team, classId) {
  const isBlue = team === 'blue';
  const clone = template.clone(true);
  // Blender exports +Z front (from -Y) and 1.0m human height; Vaelor uses -Z forward and ~1.48x hero scale
  clone.rotation.y = Math.PI;
  clone.scale.setScalar(1.48);

  const primaryColor = isBlue ? 0x1d4ed8 : 0xb91c1c;
  const darkColor = isBlue ? 0x0f2557 : 0x5c1018;

  const bones = {};
  const fxMats = {
    swordBlade: null,
    orb: null,
    eye: null,
    orbitRing: null,
    arrowGlow: null,
  };

  clone.traverse((node) => {
    if (!node.isMesh && node.name) {
      bones[node.name] = node;
      node.userData.restPos = node.position.clone();
      node.userData.restQuat = node.quaternion.clone();
    }
    if (node.isMesh) {
      node.castShadow = true;
      node.receiveShadow = false;
      if (node.material) {
        const srcMat = node.material;
        const mName = srcMat.name || '';
        const needsClone =
          mName.startsWith('TEAM_PRIMARY_') ||
          mName.startsWith('TEAM_DARK_') ||
          mName === 'K1_Dawnblade' ||
          mName === 'S1_ArcaneOrb' ||
          mName === 'S1_EyeGold' ||
          mName === 'S1_OrbitRing' ||
          mName === 'A1_FrostArrow';
        if (needsClone) {
          const mat = srcMat.clone();
          if (mName.startsWith('TEAM_PRIMARY_')) {
            mat.color.setHex(primaryColor);
          } else if (mName.startsWith('TEAM_DARK_')) {
            mat.color.setHex(darkColor);
          } else if (mName === 'K1_Dawnblade') {
            fxMats.swordBlade = mat;
          } else if (mName === 'S1_ArcaneOrb') {
            fxMats.orb = mat;
          } else if (mName === 'S1_EyeGold') {
            fxMats.eye = mat;
          } else if (mName === 'S1_OrbitRing') {
            fxMats.orbitRing = mat;
          } else if (mName === 'A1_FrostArrow') {
            fxMats.arrowGlow = mat;
          }
          node.material = mat;
        }
      }
    }
  });

  // Class-specific rigged 3D FX attachments
  const fx = {};

  if (classId === 'sword') {
    // Sweeping 3D golden blade slash ribbon attached to Chest/Hips for dramatic sword swings
    const slashMat = new THREE.MeshBasicMaterial({
      color: isBlue ? 0xfde047 : 0xfb7185,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const slashArc = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 1.52, 24, 1, -1.15, 2.3),
      slashMat
    );
    slashArc.rotation.x = -Math.PI / 2;
    slashArc.position.set(0.05, 1.08, 0.25);
    slashArc.visible = false;
    clone.add(slashArc);

    const spinMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const spinRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.72, 32), spinMat);
    spinRing.rotation.x = -Math.PI / 2;
    spinRing.position.set(0, 1.05, 0);
    spinRing.visible = false;
    clone.add(spinRing);

    fx.slashArc = slashArc;
    fx.slashMat = slashMat;
    fx.spinRing = spinRing;
    fx.spinMat = spinMat;
  } else if (classId === 'sniper') {
    // Sorcerer floating arcane rune motes & expanding cast halo around Staff_Orb + free-hand arcane sigil
    const orbBone = bones.Staff_Orb || bones.Weapon_Staff;
    const moteGroup = new THREE.Group();
    const moteGeo = new THREE.OctahedronGeometry(0.026, 0);
    const moteMatA = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 });
    const moteMatB = new THREE.MeshBasicMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.85 });
    const motes = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(moteGeo, i % 2 === 0 ? moteMatA : moteMatB);
      const ang = (i / 6) * Math.PI * 2;
      m.userData = { ang, rad: 0.19 + (i % 3) * 0.055, yOff: (i % 2 === 0 ? 1 : -1) * 0.06, speed: 1.6 + i * 0.25 };
      moteGroup.add(m);
      motes.push(m);
    }
    const castHaloMat = new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const castHalo = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.26, 24), castHaloMat);
    castHalo.visible = false;
    moteGroup.add(castHalo);
    if (orbBone) orbBone.add(moteGroup);
    else clone.add(moteGroup);

    // Subtle glowing casting sigil near Sorcerer's left hand
    const handSigilMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const handSigil = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.14, 16), handSigilMat);
    handSigil.position.set(0.52, 1.12, 0.24);
    handSigil.visible = false;
    clone.add(handSigil);

    fx.moteGroup = moteGroup;
    fx.motes = motes;
    fx.castHalo = castHalo;
    fx.castHaloMat = castHaloMat;
    fx.handSigil = handSigil;
    fx.handSigilMat = handSigilMat;
  } else if (classId === 'ranger') {
    // Live dynamic 2-segment taut bowstring + arrowhead energy charge ring
    const strMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const strGeo = new THREE.CylinderGeometry(0.006, 0.006, 1.0, 5);
    const strTop = new THREE.Mesh(strGeo, strMat);
    const strBot = new THREE.Mesh(strGeo, strMat);
    clone.add(strTop);
    clone.add(strBot);

    const tipRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const tipRing = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.11, 18), tipRingMat);
    tipRing.visible = false;
    clone.add(tipRing);

    fx.strTop = strTop;
    fx.strBot = strBot;
    fx.strMat = strMat;
    fx.tipRing = tipRing;
    fx.tipRingMat = tipRingMat;
  } else if (classId === 'auto') {
    // Crisp crossbow bolt flash + brass Hand Cannon fiery muzzle cone & black-powder smoke puff
    const xbFlashMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const xbFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), xbFlashMat);
    xbFlash.visible = false;
    if (bones.Weapon_XBow) {
      xbFlash.position.set(0, 0.56, 0);
      bones.Weapon_XBow.add(xbFlash);
    }

    const hcFlashMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const hcFlash = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 8), hcFlashMat);
    hcFlash.visible = false;

    const hcSmokeMat = new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const hcSmoke = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), hcSmokeMat);
    hcSmoke.visible = false;

    if (bones.Weapon_Cannon) {
      hcFlash.position.set(0, 0.50, 0);
      hcSmoke.position.set(0, 0.44, 0);
      bones.Weapon_Cannon.add(hcFlash);
      bones.Weapon_Cannon.add(hcSmoke);
    }

    fx.xbFlash = xbFlash;
    fx.xbFlashMat = xbFlashMat;
    fx.hcFlash = hcFlash;
    fx.hcFlashMat = hcFlashMat;
    fx.hcSmoke = hcSmoke;
    fx.hcSmokeMat = hcSmokeMat;
  }

  return { root: clone, bones, fxMats, fx };
}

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
  let magicChargeRing = null;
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
    if (isPlayer) {
      magicChargeRing = new THREE.Mesh(
        new THREE.RingGeometry(10.6, 11.5, 44),
        new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
      );
      magicChargeRing.rotation.x = -Math.PI / 2;
      magicChargeRing.position.y = 0.22;
      magicChargeRing.visible = false;
      root.add(magicChargeRing);
    }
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

  const visual = {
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
    magicChargeRing,
    shieldDome,
    buffRing,
    fireballAura,
    cloudMount,
    bar,
    rig: null,
  };

  // Attach rigged Blender champion GLB as soon as preloaded (instant when cached, seamless swap otherwise)
  const attachRig = (tpl) => {
    if (!tpl || visual.rig) return;
    const rig = buildRiggedChampionInstance(tpl, team, classId);
    // Hide primitive fallback body parts cleanly while preserving root/halo/guides/FX/bar
    leftLeg.visible = false;
    rightLeg.visible = false;
    upperBody.visible = false;
    body.add(rig.root);
    visual.rig = rig;
  };
  const cachedTpl = _championTemplates.get(classId);
  if (cachedTpl) {
    attachRig(cachedTpl);
  } else {
    loadChampionTemplate(classId).then(attachRig);
  }

  return visual;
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
  const backpedaling = (hero.moveRelDot ?? 1) < -0.25;
  const isMoving = !hero.cloudRide && hero.animSpeed > 0.25;
  const isRun = isMoving && hero.animMode === 'run' && !backpedaling;

  // =========================================================================
  // RIGGED BLENDER CHAMPION ANIMATION & SIGNATURE WEAPON / MAGIC EFFECTS
  // =========================================================================
  if (m.rig) {
    const { root: rigRoot, bones, fxMats, fx } = m.rig;
    const sFreq = isRun ? 12.5 : 7.5;
    const sAmp = isRun ? 0.68 : 0.36;

    if (isMoving) {
      hero.stridePhase += (backpedaling ? -1 : 1) * dt * sFreq;
    } else {
      hero.stridePhase *= 0.82;
    }
    const stride = isMoving ? Math.sin(hero.stridePhase) : 0;
    const strideCos = isMoving ? Math.cos(hero.stridePhase) : 0;
    const breath = Math.sin(time * 2.7 + (hero.seed || 0));

    // Base root bob & lean
    if (hero.cloudRide) {
      m.body.rotation.x = -0.12;
      m.body.position.y = baseY;
    } else if (isMoving) {
      m.body.rotation.x = backpedaling ? 0.06 : isRun ? -0.14 : -0.05;
      m.body.position.y = baseY + Math.abs(stride) * (isRun ? 0.14 : 0.06);
    } else {
      m.body.rotation.x *= 0.84;
      m.body.position.y = baseY + breath * 0.03;
    }

    // Leg locomotion (in glTF bone parent space, +Z is forward, so -X swings leg forward)
    if (bones.Leg_L && bones.Leg_R) {
      const legSwing = hero.cloudRide ? 0.15 : stride * sAmp;
      setBoneDeltaRot(bones.Leg_L, -legSwing, 0, 0);
      setBoneDeltaRot(bones.Leg_R, legSwing, 0, 0);
      if (bones.Shin_L) setBoneDeltaRot(bones.Shin_L, Math.max(0, legSwing) * 0.72, 0, 0);
      if (bones.Shin_R) setBoneDeltaRot(bones.Shin_R, Math.max(0, -legSwing) * 0.72, 0, 0);
    }
    if (bones.Skirt) {
      setBoneDeltaRot(bones.Skirt, isMoving ? 0.08 + Math.abs(stride) * 0.08 : 0.02 * breath, 0, stride * 0.06);
    }
    // Dynamic flowing Cape & Helmet Plume
    if (bones.Cape) {
      const capeLift = hero.cloudRide ? 0.55 : isRun ? 0.42 + Math.sin(time * 11) * 0.08 : isMoving ? 0.22 + Math.sin(time * 6) * 0.05 : 0.05 + Math.sin(time * 2.4) * 0.04;
      setBoneDeltaRot(bones.Cape, capeLift, Math.sin(time * 3.8) * 0.06, 0);
    }
    if (bones.Plume) {
      const plumeFlow = isRun ? 0.35 + Math.sin(time * 14) * 0.12 : 0.06 + Math.sin(time * 3.2) * 0.05;
      setBoneDeltaRot(bones.Plume, plumeFlow, 0, Math.sin(time * 5.0) * 0.05);
    }
    if (bones.Head) {
      setBoneDeltaRot(bones.Head, breath * 0.02, 0, 0);
    }

    // Decay secondary animation timers
    if (hero.handCannonAnim > 0) hero.handCannonAnim = Math.max(0, hero.handCannonAnim - dt * 2.2);
    if (hero.bowTwang > 0) hero.bowTwang = Math.max(0, hero.bowTwang - dt * 3.8);

    // -----------------------------------------------------------------------
    // 1) SWORD KNIGHT — Dynamic 3-Hit Sword Swings, Glowing Trail & Whirlwind
    // -----------------------------------------------------------------------
    if (hero.classId === 'sword') {
      const ch = hero.swordCharging ? Math.max(0, Math.min(1, hero.swordCharge || 0)) : 0;
      const spinActive = hero.spinAnimTimer > 0;
      const chargingDash = Boolean(hero.chargeState);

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
      if (fxMats.swordBlade) {
        if (spinActive) {
          fxMats.swordBlade.emissive.setHex(0xfef08a);
          fxMats.swordBlade.emissiveIntensity = 5.5;
        } else if (hero.swordCharging) {
          const ready = ch >= 1;
          fxMats.swordBlade.emissive.setHex(ready ? 0xfef08a : 0x38bdf8);
          fxMats.swordBlade.emissiveIntensity = ready ? (4.0 + Math.sin(time * 22) * 1.4) : (2.2 + ch * 2.4);
        } else if (hero.attackAnim > 0) {
          fxMats.swordBlade.emissive.setHex(hero.comboStep === 0 ? 0xf97316 : 0xfde047);
          fxMats.swordBlade.emissiveIntensity = 4.6;
        } else {
          fxMats.swordBlade.emissive.setHex(0xffd050);
          fxMats.swordBlade.emissiveIntensity = 2.6;
        }
      }

      if (spinActive) {
        const p = 1 - Math.max(0, hero.spinAnimTimer) / (hero.cls.spinDuration || 0.48);
        m.body.rotation.y = p * Math.PI * 4;
        setBoneDeltaRot(bones.Chest, 0.14, 0.35, 0);
        setBoneDeltaRot(bones.Arm_L, -0.85, 0.55, -0.85);
        setBoneDeltaRot(bones.Weapon_Sword, 0.35, 0.25, -0.4);
        setBoneDeltaRot(bones.Arm_R, -0.35, -0.4, 0.2);
        if (fx.spinRing) {
          fx.spinRing.visible = true;
          fx.spinRing.rotation.z = time * 18;
          fx.spinMat.opacity = Math.sin(p * Math.PI) * 0.78;
        }
        if (fx.slashArc) fx.slashArc.visible = false;
      } else {
        m.body.rotation.y = 0;
        if (fx.spinRing) fx.spinRing.visible = false;

        if (hero.swordCharging) {
          const tremor = Math.sin(time * 26) * (ch >= 1 ? 0.07 : 0.02);
          setBoneDeltaRot(bones.Chest, 0.08, -0.52 + tremor, 0);
          setBoneDeltaRot(bones.Arm_L, -0.75, -0.72 + tremor, -0.45);
          setBoneDeltaRot(bones.Weapon_Sword, 0.25, -0.3, -0.2);
          setBoneDeltaRot(bones.Arm_R, -0.48, 0.52, 0.1);
          if (fx.slashArc) fx.slashArc.visible = false;
        } else if (hero.attackAnim > 0) {
          hero.attackAnim = Math.max(0, hero.attackAnim - dt * 4.4);
          const p = 1 - hero.attackAnim; // 0 -> 1
          // Smooth fast-whip ease curve for snappy blade cleave
          const ease = p < 0.22 ? (p / 0.22) * -0.35 : -0.35 + Math.pow((p - 0.22) / 0.78, 0.65) * 1.35;
          const isBackhand = hero.comboStep === 2;
          const isFinisher = hero.comboStep === 0;
          const dir = isBackhand ? -1 : 1;
          const sweep = dir * (-1.05 + ease * 2.35);

          setBoneDeltaRot(bones.Chest, 0.12 * Math.sin(p * Math.PI), sweep * 0.36, 0);
          setBoneDeltaRot(
            bones.Arm_L,
            isFinisher ? (-1.35 + ease * 1.65) : (-0.92 + Math.sin(p * Math.PI) * 0.22),
            sweep * 0.75,
            isFinisher ? -0.25 : -0.65
          );
          setBoneDeltaRot(bones.Weapon_Sword, 0.28 * Math.sin(p * Math.PI), sweep * 0.32, -0.28);
          setBoneDeltaRot(bones.Arm_R, -0.38, -sweep * 0.22, 0.18);

          if (fx.slashArc) {
            const arcOp = p > 0.16 && p < 0.88 ? Math.sin(((p - 0.16) / 0.72) * Math.PI) * (isFinisher ? 0.88 : 0.68) : 0;
            fx.slashArc.visible = arcOp > 0.02;
            fx.slashMat.opacity = arcOp;
            fx.slashMat.color.setHex(isFinisher ? 0xf97316 : hero.team === 'blue' ? 0xfde047 : 0xfb7185);
            fx.slashArc.rotation.z = dir * (0.9 - ease * 1.9);
            fx.slashArc.rotation.y = isFinisher ? 0.35 : (isBackhand ? -0.18 : 0.18);
            const sc = isFinisher ? 1.25 : 1.0;
            fx.slashArc.scale.setScalar(sc);
          }
        } else {
          // Idle / Run / Shield Charge stance
          const sway = isMoving ? stride * 0.28 : breath * 0.04;
          setBoneDeltaRot(bones.Chest, chargingDash ? 0.26 : 0, sway * 0.25, 0);
          setBoneDeltaRot(bones.Arm_L, chargingDash ? 0.35 : sway * 0.55, 0, 0);
          setBoneDeltaRot(bones.Weapon_Sword, 0, 0, 0);
          setBoneDeltaRot(bones.Arm_R, chargingDash ? -0.78 : -sway * 0.45, chargingDash ? 0.55 : 0, 0);
          if (fx.slashArc) fx.slashArc.visible = false;
        }
      }
    }

    // -----------------------------------------------------------------------
    // 2) THE SORCERER — Spinning Arcane Rings, Floating Sparks, Charge & Waves
    // -----------------------------------------------------------------------
    else if (hero.classId === 'sniper') {
      const mCh = hero.magicCharging ? Math.max(0, Math.min(1, hero.magicCharge || 0)) : 0;
      const waveActive = (hero.magicWaveTimer || 0) > 0;
      if (waveActive) hero.magicWaveTimer = Math.max(0, hero.magicWaveTimer - dt);

      if (m.magicChargeRing) {
        m.magicChargeRing.visible = Boolean(hero.magicCharging);
        if (hero.magicCharging) {
          const ready = mCh >= 1;
          const pulse = ready ? (1 + Math.sin(time * 20) * 0.045) : (0.16 + mCh * 0.84);
          m.magicChargeRing.scale.setScalar(pulse);
          m.magicChargeRing.material.color.setHex(ready ? 0xfde047 : 0xc084fc);
          m.magicChargeRing.material.opacity = ready ? 0.88 : 0.32 + mCh * 0.42;
        }
      }

      const casting = hero.attackAnim > 0;
      if (casting) {
        hero.attackAnim = Math.max(0, hero.attackAnim - dt * 2.8);
      }
      const castP = casting ? 1 - hero.attackAnim : 0;
      const castPulse = waveActive
        ? Math.sin(Math.min(1, hero.magicWaveTimer / 0.65) * Math.PI) * 1.4
        : hero.magicCharging
          ? 0.35 + mCh * 0.9
          : casting
            ? Math.sin(castP * Math.PI)
            : 0;
      const ringBoost = waveActive ? 6.5 : hero.magicCharging ? (2.2 + mCh * 4.5) : casting ? 4.2 : (hero.scopeTimer > 0 ? 2.8 : 1.0);

      // Continuous 3D orbital magic rings spinning around the All-Seeing Eye!
      if (bones.Staff_Ring1) setBoneLocalRot(bones.Staff_Ring1, time * 2.1 * ringBoost, time * 1.3 * ringBoost, 0);
      if (bones.Staff_Ring2) setBoneLocalRot(bones.Staff_Ring2, -time * 1.7 * ringBoost, 0, time * 2.6 * ringBoost);
      if (bones.Staff_Ring3) setBoneLocalRot(bones.Staff_Ring3, 0, -time * 2.4 * ringBoost, time * 1.5 * ringBoost);

      // Pulsing Eye orb + orbiting arcane motes
      if (bones.Staff_Orb) {
        const orbScale = 1.0 + Math.sin(time * 5.0) * 0.06 + castPulse * 0.34;
        bones.Staff_Orb.scale.setScalar(orbScale);
      }
      if (fxMats.orb) fxMats.orb.emissiveIntensity = 3.2 + Math.sin(time * 4.5) * 0.7 + castPulse * 4.5;
      if (fxMats.eye) fxMats.eye.emissiveIntensity = 4.5 + castPulse * 5.5;
      if (fxMats.orbitRing) fxMats.orbitRing.emissiveIntensity = 2.0 + castPulse * 3.8;

      if (fx.motes) {
        for (let i = 0; i < fx.motes.length; i++) {
          const mt = fx.motes[i];
          const ud = mt.userData;
          const a = ud.ang + time * ud.speed * (waveActive || hero.magicCharging ? 4.2 : casting ? 3.2 : 1.0);
          const r = ud.rad + castPulse * 0.14;
          mt.position.set(Math.cos(a) * r, ud.yOff + Math.sin(time * 3.5 + i) * 0.04, Math.sin(a) * r);
          mt.rotation.y = a * 2;
          mt.scale.setScalar(0.85 + castPulse * 0.75);
        }
      }
      if (fx.castHalo) {
        fx.castHalo.visible = castPulse > 0.04;
        if (castPulse > 0.04) {
          fx.castHalo.scale.setScalar(waveActive ? (1.6 + castPulse * 2.2) : (0.85 + (hero.magicCharging ? mCh * 1.6 : castP * 2.4)));
          fx.castHalo.rotation.z = time * 10;
          fx.castHaloMat.opacity = Math.min(0.95, castPulse * 0.85);
        }
      }
      if (fx.handSigil) {
        fx.handSigil.visible = castPulse > 0.04;
        if (castPulse > 0.04) {
          fx.handSigil.scale.setScalar(0.6 + castPulse * 1.5);
          fx.handSigil.rotation.z = -time * 12;
          fx.handSigilMat.opacity = Math.min(0.92, castPulse * 0.78);
        }
      }

      // Staff raise during charge, dramatic slam on magic waves, or thrust on precise beam
      const armWalk = isMoving ? stride * 0.22 : breath * 0.03;
      if (hero.magicCharging) {
        const lift = 0.25 + mCh * 0.65;
        const tremor = Math.sin(time * 24) * (mCh >= 1 ? 0.06 : 0.02);
        setBoneDeltaRot(bones.Chest, -0.14 * lift, tremor, 0);
        setBoneDeltaRot(bones.Arm_R, -0.65 * lift, tremor, 0);
        setBoneDeltaPos(bones.Arm_R, 0, 0.16 * lift, 0.08 * lift);
        setBoneDeltaRot(bones.Arm_L, -1.05 * lift, 0.35 * lift, 0.25 * lift);
      } else if (waveActive) {
        const wp = Math.sin(Math.min(1, hero.magicWaveTimer / 0.65) * Math.PI);
        setBoneDeltaRot(bones.Chest, 0.22 * wp, 0, 0);
        setBoneDeltaRot(bones.Arm_R, 0.45 * wp, -0.35 * wp, 0);
        setBoneDeltaPos(bones.Arm_R, 0, -0.12 * wp, 0.24 * wp);
        setBoneDeltaRot(bones.Arm_L, -0.45 * wp, -0.55 * wp, -0.35 * wp);
      } else {
        setBoneDeltaRot(bones.Chest, -castPulse * 0.14, castPulse * 0.22, 0);
        setBoneDeltaRot(bones.Arm_R, -castPulse * 0.55 + armWalk * 0.35, -castPulse * 0.18, 0);
        setBoneDeltaPos(bones.Arm_R, 0, castPulse * 0.08, castPulse * 0.18);
        setBoneDeltaRot(bones.Arm_L, -castPulse * 0.85 - armWalk * 0.65, castPulse * 0.32, castPulse * 0.22);
      }
    }

    // -----------------------------------------------------------------------
    // 3) SWIFT ARCHER — Live Bow Stringing, Flexing Limbs & Release Twang
    // -----------------------------------------------------------------------
    else if (hero.classId === 'ranger') {
      const drawing = Boolean(hero.bowCharging);
      const ch = drawing ? Math.max(0, Math.min(1, hero.bowCharge || 0)) : 0;
      const fullDraw = drawing && ch >= 0.98;
      if (!drawing && hero.attackAnim > 0) {
        hero.attackAnim = Math.max(0, hero.attackAnim - dt * 5.0);
      }
      // Spring twang oscillation right after releasing an arrow
      const twang = !drawing && hero.bowTwang > 0
        ? Math.sin((1 - hero.bowTwang) * 44) * hero.bowTwang * 0.14
        : 0;

      // Side-angled archer stance twist when stringing the bow
      const drawAmt = drawing ? (0.28 + ch * 0.72) : 0;
      const limbFlex = drawAmt * 0.26 + twang * 0.9;

      setBoneDeltaRot(bones.Chest, 0, -drawAmt * 0.22, 0);
      // Bow arm steady forward, slight recoil kick on release
      const releaseKick = !drawing && hero.attackAnim > 0 ? Math.sin(hero.attackAnim * Math.PI) * 0.14 : 0;
      setBoneDeltaRot(bones.Arm_L, -releaseKick, 0, 0);
      // Draw hand pulls back cleanly along the arrow shaft as you charge!
      const pullBack = drawing ? (0.04 + ch * 0.24) : 0;
      setBoneDeltaPos(bones.Arm_R, -pullBack * 0.28, 0, -pullBack);
      setBoneDeltaRot(bones.Arm_R, drawing ? -0.06 * ch : (isMoving ? stride * 0.18 : 0), drawAmt * 0.15, 0);

      // Flex top & bottom recurve bow limbs inward under string tension (and twang on release!)
      if (bones.Bow_Top) setBoneDeltaRot(bones.Bow_Top, limbFlex, 0, 0);
      if (bones.Bow_Bot) setBoneDeltaRot(bones.Bow_Bot, -limbFlex, 0, 0);

      // Show glowing nocked arrow when drawing or ready; hide briefly right after release
      const hideLaunchedArrow = !drawing && hero.attackAnim > 0.45;
      if (bones.Bow_Arrow) {
        bones.Bow_Arrow.visible = !hideLaunchedArrow;
        const arrScale = fullDraw ? (1.12 + Math.sin(time * 24) * 0.06) : (1.0 + ch * 0.08);
        bones.Bow_Arrow.scale.set(arrScale, 1.0, arrScale);
      }
      if (fxMats.arrowGlow) {
        fxMats.arrowGlow.color.setHex(fullDraw ? 0xfef08a : 0x73ebff);
        fxMats.arrowGlow.emissive.setHex(fullDraw ? 0xfde047 : 0x38bdf8);
        fxMats.arrowGlow.emissiveIntensity = fullDraw ? (6.5 + Math.sin(time * 24) * 1.5) : (2.6 + ch * 3.0);
      }

      // Compute exact live 2-segment taut bowstring between top nock -> draw hand -> bottom nock!
      if (fx.strTop && fx.strBot && bones.Bow_Top && bones.Bow_Bot) {
        rigRoot.updateMatrixWorld(true);
        _invMat.copy(rigRoot.matrixWorld).invert();

        // Top & bottom nock tips in rigRoot local space (along each bow limb bone's +Y axis, length 0.627m)
        _vA.set(0, 0.62, 0).applyMatrix4(bones.Bow_Top.matrixWorld).applyMatrix4(_invMat);
        _vC.set(0, 0.62, 0).applyMatrix4(bones.Bow_Bot.matrixWorld).applyMatrix4(_invMat);

        if (drawing) {
          // Pull center of string back cleanly to the drawing hand / arrow nock!
          _vB.set(0, 0.24, 0).applyMatrix4(bones.Arm_R.matrixWorld).applyMatrix4(_invMat);
          // Blend toward exact arrow nock position so string never detaches from hand
          _vB.lerp(_vMid.addVectors(_vA, _vC).multiplyScalar(0.5), 0.14);
        } else {
          // Resting straight string between top & bottom nocks + high-frequency twang vibration on release!
          _vB.addVectors(_vA, _vC).multiplyScalar(0.5);
          _vB.z += twang * 0.65;
        }
        orientCylinderBetween(fx.strTop, _vA, _vB);
        orientCylinderBetween(fx.strBot, _vB, _vC);
        fx.strMat.color.setHex(fullDraw ? 0xfef08a : drawing ? 0xbae6fd : 0xe2e8f0);

        if (fx.tipRing) {
          fx.tipRing.visible = drawing && ch > 0.15;
          if (fx.tipRing.visible && bones.Weapon_Bow) {
            _vMid.set(0, 0.16, 0).applyMatrix4(bones.Weapon_Bow.matrixWorld).applyMatrix4(_invMat);
            fx.tipRing.position.copy(_vMid);
            fx.tipRing.scale.setScalar(0.65 + ch * 1.15 + (fullDraw ? Math.sin(time * 24) * 0.14 : 0));
            fx.tipRing.rotation.z = time * (fullDraw ? 14 : 6);
            fx.tipRingMat.color.setHex(fullDraw ? 0xfde047 : 0x38bdf8);
            fx.tipRingMat.opacity = 0.25 + ch * 0.65;
          }
        }
      }
    }

    // -----------------------------------------------------------------------
    // 4) REPEATING CROSSBOWMAN — Arbalette & Hand Cannon Spring Rebounce!
    // -----------------------------------------------------------------------
    else if (hero.classId === 'auto') {
      const cannonActive = hero.handCannonAnim > 0;
      const xbowActive = !cannonActive && hero.attackAnim > 0;
      if (hero.attackAnim > 0) {
        hero.attackAnim = Math.max(0, hero.attackAnim - dt * 7.2);
      }

      if (cannonActive) {
        // Heavy Brass Hand Cannon swing-up, blast & two-bounce kickback!
        const p = 1 - hero.handCannonAnim; // 0 -> 1
        // Raise rapidly in first 15%, hold & kick back hard on blast, ease down cleanly
        const raise = p < 0.14 ? p / 0.14 : p < 0.72 ? 1.0 : Math.max(0, (1 - p) / 0.28);
        const blastT = Math.max(0, p - 0.10);
        const bounce = Math.sin(blastT * Math.PI * 3.0) * Math.exp(-blastT * 4.2);
        const kick = Math.max(0, Math.sin(Math.min(1, blastT * 3.5) * Math.PI)) * 0.35 + bounce * 0.16;

        // Torso absorbs heavy Hand Cannon kickback
        setBoneDeltaRot(bones.Chest, -kick * 0.85, -raise * 0.22, 0);
        // Swing brass Hand Cannon up from hip toward front firing line & rebounce!
        setBoneDeltaPos(bones.Weapon_Cannon, 0.06 * raise, 0.34 * raise, 0.28 * raise - kick * 0.45);
        setBoneDeltaRot(bones.Weapon_Cannon, -0.55 * raise - kick * 1.15, 0.32 * raise, 0);
        // Slightly lower crossbow arm while blasting Hand Cannon
        setBoneDeltaRot(bones.Weapon_XBow, 0.22 * raise, 0, 0);
        setBoneDeltaPos(bones.Weapon_XBow, 0, -0.05 * raise, 0);

        if (fx.hcFlash) {
          const fl = p > 0.06 && p < 0.36 ? Math.sin(((p - 0.06) / 0.30) * Math.PI) : 0;
          fx.hcFlash.visible = fl > 0.03;
          fx.hcFlashMat.opacity = fl * 0.95;
          fx.hcFlash.scale.set(0.8 + fl * 1.1, 0.7 + fl * 1.4, 0.8 + fl * 1.1);
        }
        if (fx.hcSmoke) {
          const sm = p > 0.12 && p < 0.85 ? Math.sin(((p - 0.12) / 0.73) * Math.PI) : 0;
          fx.hcSmoke.visible = sm > 0.03;
          fx.hcSmokeMat.opacity = sm * 0.55;
          const ss = 0.7 + p * 2.1;
          fx.hcSmoke.scale.setScalar(ss);
        }
        if (fx.xbFlash) fx.xbFlash.visible = false;
      } else if (xbowActive) {
        // Crisp Arbalette (Repeating Crossbow) damped spring rebounce + bow-prod snap + crank cycle!
        const p = 1 - hero.attackAnim; // 0 -> 1
        const spring = Math.sin(p * Math.PI * 2.6) * Math.exp(-p * 3.4);
        const kickBack = Math.sin(Math.min(1, p * 2.2) * Math.PI) * 0.16 + spring * 0.07;
        const muzzleUp = -Math.sin(Math.min(1, p * 2.4) * Math.PI) * 0.24 - spring * 0.11;

        setBoneDeltaRot(bones.Chest, muzzleUp * 0.35, 0, 0);
        setBoneDeltaPos(bones.Weapon_XBow, 0, Math.abs(muzzleUp) * 0.05, -kickBack);
        setBoneDeltaRot(bones.Weapon_XBow, muzzleUp, 0, 0);
        setBoneDeltaPos(bones.Arm_R, 0, 0, -kickBack * 0.75);
        setBoneDeltaPos(bones.Arm_L, 0, 0, -kickBack * 0.75);

        // Snap horizontal steel bow prods forward & oscillate back!
        const prodSnap = Math.sin(p * Math.PI * 3.2) * Math.exp(-p * 3.2) * 0.36;
        if (bones.XBow_Prod_L) setBoneDeltaRot(bones.XBow_Prod_L, 0, prodSnap, 0);
        if (bones.XBow_Prod_R) setBoneDeltaRot(bones.XBow_Prod_R, 0, -prodSnap, 0);
        // Cycle repeating crank lever
        if (bones.XBow_Crank) setBoneDeltaRot(bones.XBow_Crank, p * Math.PI * 2, 0, 0);

        if (fx.xbFlash) {
          const fl = p < 0.35 ? Math.sin((p / 0.35) * Math.PI) : 0;
          fx.xbFlash.visible = fl > 0.04;
          fx.xbFlashMat.opacity = fl * 0.92;
          fx.xbFlash.scale.setScalar(0.6 + fl * 1.1);
        }
        // Keep Hand Cannon holstered cleanly at hip
        setBoneDeltaPos(bones.Weapon_Cannon, 0, 0, 0);
        setBoneDeltaRot(bones.Weapon_Cannon, 0, 0, 0);
        if (fx.hcFlash) fx.hcFlash.visible = false;
        if (fx.hcSmoke) fx.hcSmoke.visible = false;
      } else {
        // Steady ready aim pose with subtle breathing / walk bob
        const bob = isMoving ? strideCos * 0.03 : breath * 0.015;
        setBoneDeltaRot(bones.Chest, bob, 0, 0);
        setBoneDeltaPos(bones.Weapon_XBow, 0, bob, 0);
        setBoneDeltaRot(bones.Weapon_XBow, 0, 0, 0);
        setBoneDeltaPos(bones.Arm_R, 0, 0, 0);
        setBoneDeltaPos(bones.Arm_L, 0, 0, 0);
        if (bones.XBow_Prod_L) setBoneDeltaRot(bones.XBow_Prod_L, 0, 0, 0);
        if (bones.XBow_Prod_R) setBoneDeltaRot(bones.XBow_Prod_R, 0, 0, 0);
        if (bones.XBow_Crank) setBoneDeltaRot(bones.XBow_Crank, 0, 0, 0);
        setBoneDeltaPos(bones.Weapon_Cannon, 0, 0, 0);
        setBoneDeltaRot(bones.Weapon_Cannon, isMoving ? stride * 0.14 : 0, 0, 0);
        if (fx.xbFlash) fx.xbFlash.visible = false;
        if (fx.hcFlash) fx.hcFlash.visible = false;
        if (fx.hcSmoke) fx.hcSmoke.visible = false;
      }
    }

    // Subtle stealth fade when inside brush
    const targetScale = hero.inBrush ? 0.94 : 1.0;
    m.halo.material.opacity = hero.isPlayer
      ? hero.inBrush ? 0.35 : 0.82
      : hero.inBrush ? 0.18 : 0.48;
    m.body.scale.setScalar(targetScale);
    return;
  }

  // Fallback animation (while GLB is still loading on initial frame)
  if (hero.cloudRide) {
    m.leftLeg.rotation.x *= 0.8;
    m.rightLeg.rotation.x *= 0.8;
    m.body.rotation.x = -0.14;
    m.cape.rotation.x = 0.72;
    m.body.position.y = baseY;
  } else if (hero.animSpeed > 0.25) {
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
