/* Domaine — Sculpted Photorealistic Procedural 3D Asset Factory (v8: LatheGeometry, ExtrudeGeometry, PBR Maps, Contact AO) */
import * as THREE from "three";
import {
  getStonePBR,
  getRoofPBR,
  getGroundPBR,
  getWindowTexture,
  getWaterBumpTexture,
  getFoliageBumpTexture,
  getContactShadowTexture,
} from "./textures.js?v=8";

const matPool = { ready: false };
const geoPool = {};

function ensureShared() {
  if (matPool.ready) return;
  matPool.ready = true;
  matPool.waterBump = getWaterBumpTexture();
  matPool.foliageBump = getFoliageBumpTexture();
  matPool.aoTex = getContactShadowTexture();
  matPool.aoMat = new THREE.MeshBasicMaterial({ map: matPool.aoTex, transparent: true, depthWrite: false, opacity: 0.72 });

  matPool.windowsDay = new THREE.MeshStandardMaterial({
    map: getWindowTexture(false),
    roughness: 0.14,
    metalness: 0.45,
    envMapIntensity: 1.4,
  });
  matPool.windowsNight = new THREE.MeshStandardMaterial({
    map: getWindowTexture(true),
    emissive: new THREE.Color("#f5b95d"),
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  matPool.iron = new THREE.MeshStandardMaterial({ color: "#23272b", roughness: 0.38, metalness: 0.78, envMapIntensity: 1.1 });
  matPool.zinc = new THREE.MeshStandardMaterial({ color: "#6e7780", roughness: 0.36, metalness: 0.65, envMapIntensity: 1.2 });
  matPool.gold = new THREE.MeshStandardMaterial({ color: "#d4a644", roughness: 0.22, metalness: 0.9, envMapIntensity: 1.4 });
  matPool.chrome = new THREE.MeshStandardMaterial({ color: "#dfe5ea", roughness: 0.14, metalness: 0.95 });
  matPool.wood = new THREE.MeshStandardMaterial({ color: "#7d5939", roughness: 0.84 });
  matPool.woodDark = new THREE.MeshStandardMaterial({ color: "#4a321e", roughness: 0.82 });
  matPool.terracotta = new THREE.MeshStandardMaterial({ color: "#b66442", roughness: 0.78 });
  matPool.trim = new THREE.MeshStandardMaterial({ color: "#efe6d2", roughness: 0.74 });
  matPool.plinth = new THREE.MeshStandardMaterial({ color: "#c9bea7", roughness: 0.86 });
  matPool.glass = new THREE.MeshPhysicalMaterial({
    color: "#d4ebf2",
    transparent: true,
    opacity: 0.44,
    roughness: 0.08,
    metalness: 0.12,
    reflectivity: 0.9,
    envMapIntensity: 1.55,
  });
  matPool.trunk = new THREE.MeshStandardMaterial({ color: "#59412e", roughness: 0.93 });
  matPool.birchTrunk = new THREE.MeshStandardMaterial({ color: "#e6dfd3", roughness: 0.84 });
  matPool.waterJet = new THREE.MeshBasicMaterial({ color: "#eef9ff", transparent: true, opacity: 0.68 });

  // Cached LatheGeometry profiles for classic French architectural silhouettes
  // 1. Flared bell-curve poivrière conical slate turret roof
  geoPool.bellCone = new THREE.LatheGeometry([
    new THREE.Vector2(1.26, 0.0),
    new THREE.Vector2(1.12, 0.28),
    new THREE.Vector2(0.86, 0.85),
    new THREE.Vector2(0.60, 1.85),
    new THREE.Vector2(0.36, 3.05),
    new THREE.Vector2(0.16, 4.35),
    new THREE.Vector2(0.02, 5.45),
  ], 24);

  // 2. Classic French Renaissance pear-shaped baluster
  geoPool.baluster = new THREE.LatheGeometry([
    new THREE.Vector2(0.13, 0.0),
    new THREE.Vector2(0.13, 0.1),
    new THREE.Vector2(0.075, 0.18),
    new THREE.Vector2(0.125, 0.36),
    new THREE.Vector2(0.065, 0.62),
    new THREE.Vector2(0.115, 0.78),
    new THREE.Vector2(0.13, 0.88),
  ], 10);

  // 3. Fluted Medici urn
  geoPool.urn = new THREE.LatheGeometry([
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.12),
    new THREE.Vector2(0.12, 0.24),
    new THREE.Vector2(0.17, 0.34),
    new THREE.Vector2(0.36, 0.56),
    new THREE.Vector2(0.41, 0.76),
    new THREE.Vector2(0.48, 0.86),
    new THREE.Vector2(0.44, 0.9),
  ], 18);

  // 4. Two-tier scalloped Medici fountain column
  geoPool.fountain = new THREE.LatheGeometry([
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.44, 0.25),
    new THREE.Vector2(0.32, 0.72),
    new THREE.Vector2(0.40, 0.98),
    new THREE.Vector2(1.22, 1.18),
    new THREE.Vector2(1.30, 1.32),
    new THREE.Vector2(1.16, 1.36),
    new THREE.Vector2(0.32, 1.24),
    new THREE.Vector2(0.24, 1.72),
    new THREE.Vector2(0.68, 1.96),
    new THREE.Vector2(0.74, 2.08),
    new THREE.Vector2(0.64, 2.12),
    new THREE.Vector2(0.18, 2.02),
    new THREE.Vector2(0.12, 2.38),
    new THREE.Vector2(0.22, 2.52),
    new THREE.Vector2(0.03, 2.75),
  ], 22);

  // 5. Tapered Mediterranean cypress flame silhouette
  geoPool.cypress = new THREE.LatheGeometry([
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.72, 0.6),
    new THREE.Vector2(0.95, 1.8),
    new THREE.Vector2(0.88, 3.6),
    new THREE.Vector2(0.64, 5.2),
    new THREE.Vector2(0.32, 6.4),
    new THREE.Vector2(0.04, 7.1),
  ], 14);

  // 6. Curved Belle Époque ogee gazebo cupola
  geoPool.ogee = new THREE.LatheGeometry([
    new THREE.Vector2(1.06, 0.0),
    new THREE.Vector2(0.96, 0.25),
    new THREE.Vector2(0.72, 0.72),
    new THREE.Vector2(0.56, 1.15),
    new THREE.Vector2(0.24, 1.65),
    new THREE.Vector2(0.04, 2.0),
  ], 16);

  geoPool.leafCluster = new THREE.DodecahedronGeometry(1, 1);
  geoPool.aoPlane = new THREE.PlaneGeometry(1, 1);
}

function addContactAO(group, radius) {
  const ao = new THREE.Mesh(geoPool.aoPlane, matPool.aoMat);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.035;
  ao.scale.set(radius * 2.2, radius * 2.2, 1);
  group.add(ao);
}

function getWallMat(params, rep = [2, 1]) {
  const stone = params.stone || "tuffeau";
  const pbr = getStonePBR(stone, params.stoneColor || "#ede2c8", params.mortar || "#cfc2a5", params.seed || 7, rep);
  return new THREE.MeshStandardMaterial({
    map: pbr.map,
    bumpMap: pbr.bumpMap,
    bumpScale: stone === "colombage" ? 0.1 : 0.14,
    roughnessMap: pbr.roughnessMap,
    roughness: 0.85,
    envMapIntensity: 0.45,
  });
}

function getRoofMat(params, rep = [3, 2]) {
  const kind = params.roof || "slate";
  const pbr = getRoofPBR(kind, params.roofColor || "#3d4654", params.seed || 31, rep);
  const mat = new THREE.MeshStandardMaterial({
    map: pbr.map,
    bumpMap: pbr.bumpMap,
    bumpScale: kind === "canal" ? 0.18 : 0.1,
    roughnessMap: pbr.roughnessMap,
    roughness: kind === "zinc" ? 0.36 : (kind === "burgundy" ? 0.32 : 0.62),
    metalness: kind === "zinc" ? 0.58 : 0.08,
    envMapIntensity: kind === "zinc" ? 1.2 : 0.85,
  });
  mat.userData.isRoof = true;
  mat.userData.baseColor = new THREE.Color("#ffffff");
  mat.userData.baseRoughness = mat.roughness;
  return mat;
}

function makeWaterMat(colorHex, lit = false, mosaic = false) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: lit ? "#68dcf5" : colorHex,
    map: mosaic ? getGroundPBR("mosaic", colorHex, "#227590", 77, [3, 2]).map : null,
    bumpMap: matPool.waterBump,
    bumpScale: 0.08,
    roughness: 0.09,
    metalness: 0.15,
    reflectivity: 1.0,
    envMapIntensity: 1.65,
    emissive: lit ? new THREE.Color("#29b6d4") : new THREE.Color("#000000"),
    emissiveIntensity: lit ? 0.52 : 0.0,
  });
  mat.userData.isWater = true;
  return mat;
}

function shadow(obj, cast = true, recv = true) {
  obj.traverse((c) => {
    if (c.isMesh && c.material !== matPool.aoMat) {
      c.castShadow = cast;
      c.receiveShadow = recv;
    }
  });
  return obj;
}

function addQuoins(group, w, d, h, baseY = 0.4) {
  // Alternating carved limestone corner quoins (chaînes d'angle)
  const qGeo = new THREE.BoxGeometry(0.46, 0.42, 0.46);
  const rows = Math.floor(h / 0.52);
  for (let r = 0; r < rows; r++) {
    const y = baseY + 0.25 + r * 0.52;
    const wide = r % 2 === 0;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const q = new THREE.Mesh(qGeo, matPool.trim);
        q.scale.set(wide ? 1.25 : 0.85, 0.92, wide ? 0.85 : 1.25);
        q.position.set(sx * (w / 2 - 0.06), y, sz * (d / 2 - 0.06));
        group.add(q);
      }
    }
  }
}

function addWindowGrid(group, w, d, h, cols, rows, lit = false, shutterHex = "#6c7f6e") {
  const winMat = lit ? matPool.windowsNight : matPool.windowsDay;
  const wg = new THREE.PlaneGeometry(0.92, 1.46);
  const surroundGeo = new THREE.BoxGeometry(1.12, 1.66, 0.1);
  const sillGeo = new THREE.BoxGeometry(1.24, 0.12, 0.24);
  const lintelGeo = new THREE.BoxGeometry(1.2, 0.18, 0.18);
  const keyGeo = new THREE.BoxGeometry(0.24, 0.28, 0.22);
  const shutterGeo = new THREE.BoxGeometry(0.32, 1.52, 0.055);
  const shutterMat = new THREE.MeshStandardMaterial({ color: shutterHex, roughness: 0.72 });

  const faces = [
    { z: d / 2 + 0.02, ry: 0, dir: 1 },
    { z: -d / 2 - 0.02, ry: Math.PI, dir: -1 },
  ];
  for (const face of faces) {
    for (let r = 0; r < rows; r++) {
      const y = rows === 1 ? h * 0.54 : 1.85 + r * ((h - 2.6) / Math.max(1, rows - 1));
      for (let c = 0; c < cols; c++) {
        const x = -w / 2 + (w / (cols + 1)) * (c + 1);
        const f = new THREE.Mesh(surroundGeo, matPool.trim);
        f.position.set(x, y, face.z);
        f.rotation.y = face.ry;
        group.add(f);

        const sill = new THREE.Mesh(sillGeo, matPool.trim);
        sill.position.set(x, y - 0.85, face.z + face.dir * 0.06);
        group.add(sill);

        const lintel = new THREE.Mesh(lintelGeo, matPool.trim);
        lintel.position.set(x, y + 0.87, face.z + face.dir * 0.04);
        group.add(lintel);

        const key = new THREE.Mesh(keyGeo, matPool.trim);
        key.position.set(x, y + 0.89, face.z + face.dir * 0.06);
        group.add(key);

        const pane = new THREE.Mesh(wg, winMat);
        pane.position.set(x, y, face.z + face.dir * 0.055);
        pane.rotation.y = face.ry;
        pane.userData.isWindow = true;
        group.add(pane);

        // Slightly angled French louvered shutters
        for (const sgn of [-1, 1]) {
          const sh = new THREE.Mesh(shutterGeo, shutterMat);
          sh.position.set(x + sgn * 0.72, y, face.z + face.dir * 0.05);
          sh.rotation.y = sgn * -face.dir * 0.14;
          group.add(sh);
        }
      }
    }
  }
}

function addEntrancePortal(group, d, isNight) {
  const z = d / 2 + 0.05;
  // Side pilasters
  for (const sx of [-0.95, 0.95]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.75, 0.24), matPool.trim);
    pil.position.set(sx, 1.8, z);
    group.add(pil);
  }
  // Carved double oak door
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.45, 0.12), matPool.woodDark);
  door.position.set(0, 1.65, z - 0.02);
  group.add(door);
  // Subtle recessed door panels
  for (const sx of [-0.36, 0.36]) {
    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.85, 0.16), matPool.wood);
    pan.position.set(sx, 2.1, z);
    group.add(pan);
    const pan2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.65, 0.16), matPool.wood);
    pan2.position.set(sx, 1.05, z);
    group.add(pan2);
  }
  // Molded pediment lintel
  const arch = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.26, 0.38), matPool.trim);
  arch.position.set(0, 3.12, z + 0.08);
  group.add(arch);
  const ped = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.55, 4), matPool.trim);
  ped.rotation.y = Math.PI / 4;
  ped.scale.set(1.35, 1, 0.32);
  ped.position.set(0, 3.45, z + 0.08);
  group.add(ped);
  // Brass flanking wall lanterns
  for (const sx of [-1.25, 1.25]) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({
        color: "#fff3cc",
        emissive: new THREE.Color("#ffbe5c"),
        emissiveIntensity: isNight ? 2.4 : 0.2,
      })
    );
    bulb.position.set(sx, 2.55, z + 0.14);
    bulb.userData.isLantern = true;
    group.add(bulb);
  }
}

function addChimney(group, x, y, z, wallMat) {
  const stack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.85, 1.18), wallMat);
  stack.position.set(x, y, z);
  group.add(stack);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.16, 1.32), matPool.trim);
  belt.position.set(x, y + 0.95, z);
  group.add(belt);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 1.42), matPool.trim);
  cap.position.set(x, y + 1.45, z);
  group.add(cap);
  // Terracotta chimney pots (mitrons)
  for (const ox of [-0.28, 0.28]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.42, 8), matPool.terracotta);
    pot.position.set(x + ox, y + 1.76, z);
    group.add(pot);
  }
}

function buildHippedRoof(w, d, h, roofMat) {
  const geo = new THREE.CylinderGeometry(0.01, 1, h, 4);
  geo.rotateY(Math.PI / 4);
  const m = new THREE.Mesh(geo, roofMat);
  m.scale.set(w * 0.78, 1, d * 0.78);
  return m;
}

function buildPitchedRoof(w, d, h, roofMat) {
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2 - 0.38, 0);
  shape.lineTo(0, h);
  shape.lineTo(d / 2 + 0.38, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w + 0.6, bevelEnabled: false });
  geo.translate(0, 0, -(w + 0.6) / 2);
  geo.rotateY(Math.PI / 2);
  return new THREE.Mesh(geo, roofMat);
}

function tagFoliage(mesh, leafHex, autumnHex, evergreen = false, bloomHex = null) {
  mesh.userData.isFoliage = true;
  mesh.userData.leafColor = new THREE.Color(leafHex);
  mesh.userData.autumnColor = new THREE.Color(autumnHex || leafHex);
  mesh.userData.evergreen = evergreen;
  mesh.userData.bloomColor = bloomHex ? new THREE.Color(bloomHex) : null;
  mesh.userData.baseScale = mesh.scale.clone();
}

function makeLeafMat(hex, rough = 0.84) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    bumpMap: matPool.foliageBump,
    bumpScale: 0.12,
    roughness: rough,
    envMapIntensity: 0.42,
  });
}

function seededRand(seed) {
  let s = (Math.abs(Math.floor(seed)) || 1) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function createAssetObject(item, envState = null) {
  ensureShared();
  const g = new THREE.Group();
  const p = item.params || {};
  const isNight = envState?.lighting === "night";

  switch (item.kind) {
    case "chateau_wing":
    case "house": {
      const w = p.w || 12, d = p.d || 6.5, h = p.h || 7.2;
      const wallMat = getWallMat(p, [Math.max(1, Math.round(w / 5)), Math.max(1, Math.round(h / 4))]);
      const roofMat = getRoofMat(p, [Math.max(2, Math.round(w / 3.5)), 2]);

      // Stepped stone plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.56, d + 0.45), matPool.plinth);
      plinth.position.y = 0.28;
      g.add(plinth);
      const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.52, 0.12, d + 0.52), matPool.trim);
      plinthCap.position.y = 0.58;
      g.add(plinthCap);

      // Main masonry body
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      body.position.y = h / 2 + 0.5;
      g.add(body);

      // Raised corner limestone quoins & mid stringcourse belt
      if (p.stone !== "colombage") addQuoins(g, w, d, h, 0.52);
      if (h > 5.8) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.22, d + 0.26), matPool.trim);
        belt.position.y = h * 0.5 + 0.52;
        g.add(belt);
      }

      // Stepped corbelled cornice
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.18, d + 0.34), matPool.trim);
      c1.position.y = h + 0.46;
      g.add(c1);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.62, 0.22, d + 0.62), matPool.trim);
      c2.position.y = h + 0.64;
      g.add(c2);

      // Roof + zinc downspouts
      const rh = item.kind === "chateau_wing" ? 4.3 : 3.2;
      const roof = item.kind === "chateau_wing" ? buildHippedRoof(w + 0.72, d + 0.72, rh, roofMat) : buildPitchedRoof(w, d, rh, roofMat);
      roof.position.y = h + 0.68 + (item.kind === "chateau_wing" ? rh / 2 : 0);
      g.add(roof);

      for (const sx of [-1, 1]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h + 0.2, 6), matPool.zinc);
        pipe.position.set(sx * (w / 2 + 0.08), h / 2 + 0.5, d / 2 + 0.08);
        g.add(pipe);
      }

      // Ornate stone dormers (lucarnes)
      const dCols = Math.max(2, Math.floor(w / 3.4));
      for (let i = 0; i < dCols; i++) {
        const dx = -w / 2 + (w / (dCols + 1)) * (i + 1);
        for (const sgn of [-1, 1]) {
          const dm = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.5, 1.25), matPool.trim);
          dm.position.set(dx, h + 1.45, sgn * (d / 2 - 0.55));
          g.add(dm);
          const dCap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.0, 4), roofMat);
          dCap.rotation.y = Math.PI / 4;
          dCap.position.set(dx, h + 2.65, sgn * (d / 2 - 0.55));
          g.add(dCap);
          const dp = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.94), isNight ? matPool.windowsNight : matPool.windowsDay);
          dp.position.set(dx, h + 1.42, sgn * (d / 2 + 0.09));
          dp.rotation.y = sgn > 0 ? 0 : Math.PI;
          dp.userData.isWindow = true;
          g.add(dp);
        }
      }

      // Molded chimneys with terracotta mitrons
      for (const sgn of [-1, 1]) {
        addChimney(g, sgn * (w * 0.34), h + rh + 0.25, 0, wallMat);
      }

      // Windows + French louvered shutters
      const rows = h > 6 ? 2 : 1;
      const cols = Math.max(3, Math.floor(w / 2.6));
      const shutterCol = (p.stone === "provence" || p.stone === "ochre") ? "#7d9b85" : (p.stone === "schist" ? "#6c7680" : "#738690");
      addWindowGrid(g, w, d, h + 0.3, cols, rows, isNight, shutterCol);

      // Grand arched entrance portal
      addEntrancePortal(g, d, isNight);

      if (item.kind === "chateau_wing") {
        // Ornamental gilded apex finial right on the hipped roof peak (no floating bar!)
        const finialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.45, 8), matPool.gold);
        finialBase.position.y = h + rh + 0.78;
        g.add(finialBase);
        const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), matPool.gold);
        finialOrb.position.y = h + rh + 1.15;
        g.add(finialOrb);
        const finialTip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.06, 0.75, 6), matPool.gold);
        finialTip.position.y = h + rh + 1.55;
        g.add(finialTip);
      }
      break;
    }

    case "turret": {
      const rad = p.rad || 2.3, h = p.h || 9.2;
      const wallMat = getWallMat(p, [3, 2]);
      const roofMat = getRoofMat(p, [4, 2]);

      // Battered stone base skirt
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.16, 1.35, 24), matPool.plinth);
      skirt.position.y = 0.675;
      g.add(skirt);

      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.02, h - 0.8, 24), wallMat);
      cyl.position.y = 0.8 + (h - 0.8) / 2;
      g.add(cyl);

      // Mid stringcourse belt
      const mid = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.05, rad * 1.05, 0.2, 24), matPool.trim);
      mid.position.y = h * 0.52;
      g.add(mid);

      // Stepped corbelled cornice ring
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.12, rad * 1.02, 0.34, 24), matPool.trim);
      c1.position.y = h - 0.08;
      g.add(c1);
      const c2 = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.2, rad * 1.14, 0.26, 24), matPool.trim);
      c2.position.y = h + 0.18;
      g.add(c2);

      // Authentic flared bell-curve Poivrière slate roof (LatheGeometry)
      const bell = new THREE.Mesh(geoPool.bellCone, roofMat);
      bell.scale.set(rad * 1.02, 1.06, rad * 1.02);
      bell.position.y = h + 0.26;
      g.add(bell);

      // Ornate gilded spire & orb
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.085, 1.9, 8), matPool.gold);
      spire.position.y = h + 6.7;
      g.add(spire);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), matPool.gold);
      ball.position.y = h + 6.18;
      g.add(ball);
      const ringOrb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), matPool.gold);
      ringOrb.position.y = h + 6.95;
      g.add(ringOrb);

      // Stone-framed windows around turret
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2;
        const fx = Math.sin(ang) * (rad + 0.02);
        const fz = Math.cos(ang) * (rad + 0.02);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.45, 0.1), matPool.trim);
        fr.position.set(fx, h * 0.68, fz);
        fr.rotation.y = ang;
        g.add(fr);
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), isNight ? matPool.windowsNight : matPool.windowsDay);
        pane.position.set(Math.sin(ang) * (rad + 0.08), h * 0.68, Math.cos(ang) * (rad + 0.08));
        pane.rotation.y = ang;
        pane.userData.isWindow = true;
        g.add(pane);
      }
      break;
    }

    case "orangerie":
    case "greenhouse": {
      const w = p.w || 12, d = p.d || 5.5, h = p.h || 4.8;
      const frameMat = new THREE.MeshStandardMaterial({ color: p.frameColor || "#3b5241", roughness: 0.4, metalness: 0.52, envMapIntensity: 1.0 });
      const basePbr = getStonePBR("tuffeau", "#e8dfc8", "#c8bca3", 11, [3, 1]);
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.92, d + 0.45), new THREE.MeshStandardMaterial({ map: basePbr.map, bumpMap: basePbr.bumpMap, bumpScale: 0.1, roughness: 0.82 }));
      base.position.y = 0.46;
      g.add(base);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.14, d + 0.6), matPool.trim);
      sill.position.y = 0.94;
      g.add(sill);

      const glassBox = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.95, d), matPool.glass);
      glassBox.position.y = 0.95 + (h - 0.95) / 2;
      g.add(glassBox);

      const vault = new THREE.Mesh(new THREE.CylinderGeometry(d / 2, d / 2, w, 20, 1, false, 0, Math.PI), matPool.glass);
      vault.rotation.z = Math.PI / 2;
      vault.rotation.x = Math.PI / 2;
      vault.position.y = h;
      vault.scale.set(1, 1, 0.58);
      g.add(vault);

      // Horizontal cornice & ridge cresting
      for (const sgn of [-1, 1]) {
        const eaves = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.18, 0.18), frameMat);
        eaves.position.set(0, h, sgn * d / 2);
        g.add(eaves);
      }
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.24, 0.1), matPool.gold);
      ridge.position.y = h + d * 0.29 + 0.1;
      g.add(ridge);

      const ribCount = Math.max(4, Math.floor(w / 1.8));
      for (let i = 0; i <= ribCount; i++) {
        const x = -w / 2 + (w / ribCount) * i;
        for (const sgn of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, h - 0.85, 0.14), frameMat);
          post.position.set(x, 0.95 + (h - 0.85) / 2, sgn * d / 2);
          g.add(post);
        }
        const arch = new THREE.Mesh(new THREE.TorusGeometry(d / 2, 0.08, 8, 22, Math.PI), frameMat);
        arch.position.set(x, h, 0);
        arch.rotation.y = Math.PI / 2;
        arch.scale.set(1, 0.58, 1);
        g.add(arch);
      }

      // Lush interior citrus & palm greenery
      const palmMat = makeLeafMat("#346134", 0.72);
      for (let i = -Math.floor(w / 3.2); i <= Math.floor(w / 3.2); i++) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.55, 8), matPool.terracotta);
        pot.position.set(i * 1.8, 0.4, (i % 2) * 0.8 - 0.4);
        g.add(pot);
        const foliage = new THREE.Mesh(geoPool.leafCluster, palmMat);
        foliage.scale.set(0.75, 0.9, 0.75);
        foliage.position.set(i * 1.8, 1.65, pot.position.z);
        g.add(foliage);
      }

      const glow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.65, d * 0.75), new THREE.MeshBasicMaterial({ color: "#ffd88a", transparent: true, opacity: isNight ? 0.48 : 0.0 }));
      glow.position.y = 1.75;
      glow.userData.nightGlow = true;
      g.add(glow);
      break;
    }

    case "grange": {
      const w = p.w || 11, d = p.d || 6, h = p.h || 4.8;
      const wallMat = getWallMat(p, [2, 1]);
      const roofMat = getRoofMat(p, [3, 2]);
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      body.position.y = h / 2;
      g.add(body);
      if (p.stone !== "colombage") addQuoins(g, w, d, h, 0);
      const roof = buildPitchedRoof(w, d, 3.3, roofMat);
      roof.position.y = h;
      g.add(roof);
      // Framed carriage double barn door + iron strap hinges
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.65, 0.22), matPool.trim);
      frame.position.set(0, 1.82, d / 2 + 0.02);
      g.add(frame);
      const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 0.16), matPool.wood);
      door.position.set(0, 1.7, d / 2 + 0.08);
      g.add(door);
      for (const hy of [0.85, 2.55]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.09, 0.18), matPool.iron);
        strap.position.set(0, hy, d / 2 + 0.09);
        g.add(strap);
      }
      // Hayloft dormer
      const loft = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 1.2), wallMat);
      loft.position.set(0, h + 1.0, d / 2 - 0.5);
      g.add(loft);
      const lCap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.9, 4), roofMat);
      lCap.rotation.y = Math.PI / 4;
      lCap.position.set(0, h + 2.1, d / 2 - 0.5);
      g.add(lCap);
      break;
    }

    case "preau": {
      const w = p.w || 6.5, d = p.d || 4.6, h = p.h || 3.6;
      const roofMat = getRoofMat(p, [3, 2]);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const px = sx * (w / 2 - 0.35), pz = sz * (d / 2 - 0.35);
          // Stone pier base
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.45, 0.48), matPool.plinth);
          pier.position.set(px, 0.225, pz);
          g.add(pier);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, h - 0.3, 0.28), matPool.wood);
          post.position.set(px, 0.4 + (h - 0.3) / 2, pz);
          g.add(post);
          // Diagonal oak knee brace
          const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.14), matPool.woodDark);
          brace.position.set(px - sx * 0.36, h - 0.45, pz);
          brace.rotation.z = sx * 0.72;
          g.add(brace);
        }
      }
      // Tie beams
      for (const sz of [-1, 1]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, 0.22), matPool.woodDark);
        beam.position.set(0, h - 0.05, sz * (d / 2 - 0.35));
        g.add(beam);
      }
      const roof = buildPitchedRoof(w, d, 2.0, roofMat);
      roof.position.y = h;
      g.add(roof);
      break;
    }

    case "pigeonnier": {
      const rad = p.rad || 1.8, h = p.h || 6.5;
      const wallMat = getWallMat(p, [3, 2]);
      const roofMat = getRoofMat(p, [3, 2]);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.06, h, 20), wallMat);
      cyl.position.y = h / 2;
      g.add(cyl);
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.18, rad * 1.14, 0.28, 20), matPool.trim);
      belt.position.y = h * 0.6;
      g.add(belt);
      const bell = new THREE.Mesh(geoPool.bellCone, roofMat);
      bell.scale.set(rad * 0.96, 0.68, rad * 0.96);
      bell.position.y = h;
      g.add(bell);
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 1.1, 8), matPool.gold);
      finial.position.y = h + 4.1;
      g.add(finial);
      break;
    }

    case "chapel": {
      const wallPbr = getStonePBR("tuffeau", p.stoneColor || "#e6d8b5", "#c8bca3", 17, [2, 1]);
      const wallMat = new THREE.MeshStandardMaterial({ map: wallPbr.map, bumpMap: wallPbr.bumpMap, bumpScale: 0.12, roughness: 0.84 });
      const roofMat = getRoofMat({ roof: "slate", roofColor: p.roofColor || "#3d4654" });
      const nave = new THREE.Mesh(new THREE.BoxGeometry(6, 5.4, 9.8), wallMat);
      nave.position.y = 2.7;
      g.add(nave);
      // Buttresses
      for (const sx of [-3.18, 3.18]) {
        for (const sz of [-3.4, 0, 3.4]) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 0.65), matPool.trim);
          b.position.set(sx, 2.1, sz);
          g.add(b);
        }
      }
      const roof = buildPitchedRoof(9.8, 6, 3.5, roofMat);
      roof.rotation.y = Math.PI / 2;
      roof.position.y = 5.4;
      g.add(roof);
      const spire = new THREE.Mesh(geoPool.bellCone, roofMat);
      spire.scale.set(0.75, 0.9, 0.75);
      spire.position.set(0, 7.6, 2.6);
      g.add(spire);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.8, 0.2), matPool.woodDark);
      door.position.set(0, 1.4, 4.95);
      g.add(door);
      // Rose window
      const rose = new THREE.Mesh(new THREE.CircleGeometry(0.75, 16), isNight ? matPool.windowsNight : matPool.windowsDay);
      rose.position.set(0, 4.2, 4.96);
      rose.userData.isWindow = true;
      g.add(rose);
      break;
    }

    case "wall": {
      const w = p.w || 6, h = p.h || 1.9, d = p.d || 0.45;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), getWallMat(p, [2, 1]));
      wall.position.y = h / 2;
      g.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.22, d + 0.18), matPool.trim);
      cap.position.y = h + 0.08;
      g.add(cap);
      break;
    }

    case "balustrade": {
      const w = p.w || 5;
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#ede2c8", roughness: 0.76 });
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.34), stMat);
      railTop.position.y = 1.05;
      g.add(railTop);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, 0.36), stMat);
      railBot.position.y = 0.09;
      g.add(railBot);
      const cnt = Math.max(4, Math.floor(w / 0.5));
      for (let i = 0; i < cnt; i++) {
        const bx = -w / 2 + 0.3 + (i / (cnt - 1)) * (w - 0.6);
        const bal = new THREE.Mesh(geoPool.baluster, stMat);
        bal.position.set(bx, 0.16, 0);
        g.add(bal);
      }
      break;
    }

    case "gate": {
      const w = p.w || 7;
      for (const sgn of [-1, 1]) {
        const px = sgn * (w / 2 + 0.55);
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.55, 1.18), matPool.plinth);
        base.position.set(px, 0.275, 0);
        g.add(base);
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.96, 3.2, 0.96), matPool.trim);
        pillar.position.set(px, 2.1, 0);
        g.add(pillar);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.18), matPool.trim);
        cap.position.set(px, 3.78, 0);
        g.add(cap);
        const urn = new THREE.Mesh(geoPool.urn, matPool.trim);
        urn.scale.setScalar(0.85);
        urn.position.set(px, 3.88, 0);
        g.add(urn);
      }
      const bars = Math.floor(w / 0.36);
      for (let i = 0; i <= bars; i++) {
        const x = -w / 2 + (w / bars) * i;
        const archH = 2.8 + Math.cos((x / (w / 2)) * (Math.PI / 2)) * 0.65;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, archH, 6), matPool.iron);
        bar.position.set(x, archH / 2, 0);
        g.add(bar);
        if (p.gold) {
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.26, 6), matPool.gold);
          tip.position.set(x, archH + 0.12, 0);
          g.add(tip);
        }
      }
      const cross = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.08), matPool.iron);
      cross.position.y = 2.4;
      g.add(cross);
      const cross2 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.08), p.gold ? matPool.gold : matPool.iron);
      cross2.position.y = 0.65;
      g.add(cross2);
      break;
    }

    case "staircase": {
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#ede2c8", roughness: 0.78 });
      for (let i = 0; i < 6; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 3.4 - i * 0.44), stMat);
        step.position.set(0, 0.14 + i * 0.28, -i * 0.22);
        g.add(step);
      }
      // Side cheek walls with coping
      for (const sx of [-2.4, 2.4]) {
        const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.4, 3.2), stMat);
        cheek.position.set(sx, 0.7, -0.5);
        g.add(cheek);
      }
      break;
    }

    case "tree": {
      const shape = p.shape || "round";
      const h = p.h || 7.2, r = p.r || 3.0;
      const leafHex = p.leaf || "#4f773b";
      const autHex = p.autumn || "#c4842f";
      const isEG = ["cypress", "cedar", "spruce", "pine", "pine_umbrella", "evergreen_round", "olive", "blossom_eg", "citrus_pot", "topiary_pot"].includes(shape);
      const trunkMat = shape === "birch" ? matPool.birchTrunk : matPool.trunk;
      const rnd = seededRand(p.seed || 7);

      if (shape === "citrus_pot" || shape === "topiary_pot") {
        addContactAO(g, 0.75);
        const boxMat = new THREE.MeshStandardMaterial({ color: "#f3eee3", roughness: 0.68 });
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.9, 0.96), boxMat);
        box.position.y = 0.45;
        g.add(box);
        for (const sx of [-0.46, 0.46]) {
          for (const sz of [-0.46, 0.46]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.98, 0.11), boxMat);
            post.position.set(sx, 0.49, sz);
            g.add(post);
            const fin = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), boxMat);
            fin.position.set(sx, 1.02, sz);
            g.add(fin);
          }
        }
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 1.35, 8), trunkMat);
        trunk.position.y = 1.45;
        g.add(trunk);
        // Glossy evergreen citrus crown with leafy bump map (never turns orange!)
        const crownMat = makeLeafMat(leafHex, 0.66);
        for (let k = 0; k < 5; k++) {
          const puff = new THREE.Mesh(geoPool.leafCluster, crownMat);
          const sc = k === 0 ? r * 0.78 : r * 0.56;
          puff.scale.setScalar(sc);
          const a = (k / 4) * Math.PI * 2;
          puff.position.set(k === 0 ? 0 : Math.cos(a) * r * 0.42, 2.15 + (k === 0 ? 0.14 : (k % 2) * 0.1), k === 0 ? 0 : Math.sin(a) * r * 0.42);
          tagFoliage(puff, leafHex, autHex, true, null);
          g.add(puff);
        }
        if (shape === "citrus_pot" && p.bloom) {
          const fruitMat = new THREE.MeshStandardMaterial({ color: p.bloom, roughness: 0.34, envMapIntensity: 1.0 });
          for (let f = 0; f < 10; f++) {
            const ang = (f / 10) * Math.PI * 2;
            const fr = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), fruitMat);
            fr.position.set(Math.cos(ang) * r * 0.88, 1.9 + (f % 3) * 0.24, Math.sin(ang) * r * 0.88);
            g.add(fr);
          }
        }
        break;
      }

      addContactAO(g, r * 0.92);

      // Tapered trunk with root flare
      const trunkH = shape === "cypress" ? h * 0.22 : (shape === "pine_umbrella" ? h * 0.76 : h * 0.44);
      const flare = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.15, r * 0.26, 0.85, 9), trunkMat);
      flare.position.y = 0.42;
      g.add(flare);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.08, r * 0.15, trunkH, 10), trunkMat);
      trunk.position.y = trunkH / 2;
      g.add(trunk);

      if (shape === "cypress" || shape === "poplar") {
        const cMat = makeLeafMat(leafHex, 0.82);
        const flame = new THREE.Mesh(geoPool.cypress, cMat);
        flame.scale.set(r * 0.95, h / 7.1, r * 0.95);
        flame.position.y = 0.7;
        tagFoliage(flame, leafHex, autHex, isEG);
        g.add(flame);
      } else if (shape === "spruce") {
        const cMat = makeLeafMat(leafHex, 0.84);
        for (let t = 0; t < 5; t++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(r * (1 - t * 0.17), h * 0.28, 12), cMat);
          cone.position.y = h * (0.25 + t * 0.16);
          tagFoliage(cone, leafHex, autHex, isEG);
          g.add(cone);
        }
      } else if (shape === "cedar" || shape === "pine_umbrella" || shape === "umbrella") {
        const plates = [[0, 0.86, 1.0, 0.26], [0.38, 0.76, 0.65, 0.22], [-0.4, 0.72, 0.68, 0.2], [0.05, 0.94, 0.6, 0.22]];
        for (const [ox, hy, sc, flat] of plates) {
          const shade = new THREE.Color(leafHex).multiplyScalar(0.88 + hy * 0.2);
          const m = new THREE.Mesh(geoPool.leafCluster, makeLeafMat(`#${shade.getHexString()}`, 0.8));
          m.scale.set(r * sc * 1.15, r * flat, r * sc * 1.05);
          m.position.set(ox * r, h * hy, (rnd() - 0.5) * r * 0.35);
          tagFoliage(m, `#${shade.getHexString()}`, autHex, isEG);
          g.add(m);
        }
      } else if (shape === "willow") {
        // Arching boughs + 16 slender layered weeping frond curtains
        const wMat = makeLeafMat(leafHex, 0.82);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const puff = new THREE.Mesh(geoPool.leafCluster, wMat);
          puff.scale.set(r * 0.58, r * 0.44, r * 0.58);
          puff.position.set(Math.cos(a) * r * 0.36, h * 0.68, Math.sin(a) * r * 0.36);
          tagFoliage(puff, leafHex, autHex, false);
          g.add(puff);
        }
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 + rnd() * 0.18;
          const dist = r * (0.62 + rnd() * 0.22);
          const frond = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.04, h * (0.4 + rnd() * 0.12), 5), wMat);
          frond.position.set(Math.cos(a) * dist, h * 0.46, Math.sin(a) * dist);
          tagFoliage(frond, leafHex, autHex, false);
          g.add(frond);
        }
      } else {
        // Forked internal branches + 12 layered multi-tone leafy clusters
        for (let b = 0; b < 3; b++) {
          const a = (b / 3) * Math.PI * 2 + 0.3;
          const br = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.04, r * 0.08, r * 1.15, 6), trunkMat);
          br.position.set(Math.cos(a) * r * 0.24, h * 0.5, Math.sin(a) * r * 0.24);
          br.rotation.z = -Math.cos(a) * 0.48;
          br.rotation.x = Math.sin(a) * 0.48;
          g.add(br);
        }
        const layers = 12;
        for (let i = 0; i < layers; i++) {
          const ang = (i / layers) * Math.PI * 2 + rnd() * 0.4;
          const elev = i < 4 ? 0.58 : (i < 9 ? 0.7 : 0.82);
          const radOut = i < 9 ? r * (0.34 + rnd() * 0.32) : r * (rnd() * 0.22);
          const pScale = r * (0.36 + rnd() * 0.22);
          const shade = new THREE.Color(leafHex).multiplyScalar(0.82 + elev * 0.32);
          const puff = new THREE.Mesh(geoPool.leafCluster, makeLeafMat(`#${shade.getHexString()}`, 0.84));
          puff.scale.set(pScale * (1 + rnd() * 0.2), pScale * (0.82 + rnd() * 0.18), pScale);
          puff.position.set(Math.cos(ang) * radOut, h * elev + (rnd() - 0.5) * 0.5, Math.sin(ang) * radOut);
          tagFoliage(puff, `#${shade.getHexString()}`, autHex, isEG, p.bloom);
          g.add(puff);
        }
      }
      g.userData.sway = true;
      g.userData.swayPhase = Math.random() * Math.PI * 2;
      break;
    }

    case "plant": {
      const t = p.ptype || "flower_bush";
      const h = p.h || 1.0;
      const baseMat = makeLeafMat(p.base || "#466f38", 0.86);
      if (t === "box_ball") {
        const s = new THREE.Mesh(geoPool.leafCluster, baseMat);
        s.scale.setScalar(h * 0.62);
        s.position.y = h * 0.56;
        tagFoliage(s, p.base, p.base, true);
        g.add(s);
      } else if (t === "box_cone" || t === "box_spiral") {
        const c = new THREE.Mesh(new THREE.ConeGeometry(h * 0.36, h, 14), baseMat);
        c.position.y = h / 2;
        tagFoliage(c, p.base, p.base, true);
        g.add(c);
      } else if (t === "hedge") {
        const b = new THREE.Mesh(new THREE.BoxGeometry(4.0 * (p.scale || 1), h, 0.92), baseMat);
        b.position.y = h / 2;
        tagFoliage(b, p.base, p.flower, p.base === p.flower);
        g.add(b);
      } else if (t === "potager_bed") {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.36, 2.85), matPool.wood);
        frame.position.y = 0.18;
        g.add(frame);
        const soil = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.38, 2.52), new THREE.MeshStandardMaterial({ color: "#4e3927", roughness: 0.96 }));
        soil.position.y = 0.19;
        g.add(soil);
        for (let r = -0.8; r <= 0.8; r += 0.8) {
          for (let c = -0.8; c <= 0.8; c += 0.8) {
            const veg = new THREE.Mesh(geoPool.leafCluster, makeLeafMat(p.flower || "#6c9e47", 0.82));
            veg.scale.setScalar(0.28);
            veg.position.set(r, 0.45, c);
            g.add(veg);
          }
        }
      } else if (t === "lily_pad") {
        for (let i = 0; i < 5; i++) {
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 14), baseMat);
          pad.position.set((i - 2) * 0.58, 0.04, (i % 2 ? 0.35 : -0.35));
          g.add(pad);
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: p.flower || "#ee9cb6", roughness: 0.65 }));
          fl.position.set(pad.position.x, 0.11, pad.position.z);
          g.add(fl);
        }
      } else if (t === "pot_flower") {
        const pot = new THREE.Mesh(geoPool.urn, matPool.terracotta);
        pot.scale.setScalar(0.75);
        g.add(pot);
        const top = new THREE.Mesh(geoPool.leafCluster, makeLeafMat(p.flower || "#d4424c", 0.78));
        top.scale.setScalar(0.34);
        top.position.y = 0.78;
        g.add(top);
      } else if (t === "lavender" || t === "lavender_row") {
        const cnt = t === "lavender_row" ? 4 : 1;
        const flMat = makeLeafMat(p.flower || "#7d64b8", 0.82);
        for (let i = 0; i < cnt; i++) {
          const bx = cnt === 1 ? 0 : (i - 1.5) * 0.95;
          const tuft = new THREE.Mesh(geoPool.leafCluster, baseMat);
          tuft.scale.set(0.45 * (p.scale || 1), 0.28 * (p.scale || 1), 0.45 * (p.scale || 1));
          tuft.position.set(bx, 0.26, 0);
          g.add(tuft);
          for (let s = 0; s < 5; s++) {
            const sa = (s / 5) * Math.PI * 2;
            const spike = new THREE.Mesh(geoPool.leafCluster, flMat);
            spike.scale.set(0.18, 0.24, 0.18);
            spike.position.set(bx + Math.cos(sa) * 0.16, 0.56, Math.sin(sa) * 0.16);
            g.add(spike);
          }
        }
      } else {
        const bush = new THREE.Mesh(geoPool.leafCluster, baseMat);
        bush.scale.setScalar(0.55 * (p.scale || 1));
        bush.position.y = 0.45 * (p.scale || 1);
        tagFoliage(bush, p.base, "#a8823c", false);
        g.add(bush);
        const fMat = new THREE.MeshStandardMaterial({ color: p.flower || "#e88da4", roughness: 0.72 });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14 * (p.scale || 1), 8, 6), fMat);
          fl.position.set(Math.cos(a) * 0.36, 0.65 * (p.scale || 1) + (i % 2) * 0.08, Math.sin(a) * 0.36);
          g.add(fl);
        }
      }
      break;
    }

    case "ground_tile": {
      const w = p.w || 6, d = p.d || 6;
      const gp = getGroundPBR(p.gkind || "grass", p.c1, p.c2, p.seed || 1, [Math.max(1, w / 4), Math.max(1, d / 4)]);
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.08, d),
        new THREE.MeshStandardMaterial({
          map: gp.map,
          bumpMap: gp.bumpMap,
          bumpScale: p.gkind === "gravel" ? 0.12 : 0.08,
          roughness: p.gkind === "tiles" || p.gkind === "cobble" ? 0.66 : 0.92,
        })
      );
      tile.position.y = 0.04;
      tile.receiveShadow = true;
      g.add(tile);
      g.userData.isGroundTile = true;
      g.userData.groundKind = p.gkind || "grass";
      break;
    }

    case "pool": {
      const w = p.w || 10, d = p.d || 5;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 1.15, 0.24, d + 1.15), matPool.trim);
      rim.position.y = 0.12;
      g.add(rim);
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(w, d), makeWaterMat(p.water || "#38a0bd", Boolean(p.lit), true));
      surf.rotation.x = -Math.PI / 2;
      surf.position.y = 0.255;
      surf.userData.isWater = true;
      surf.userData.poolLit = Boolean(p.lit);
      g.add(surf);
      // Chrome pool ladder
      for (const sx of [-0.32, 0.32]) {
        const rail = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 12, Math.PI), matPool.chrome);
        rail.position.set(w / 2 - 0.15, 0.42, sx);
        rail.rotation.y = Math.PI / 2;
        g.add(rail);
      }
      break;
    }

    case "pond":
    case "fountain": {
      const rad = p.rad || 4.0;
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(rad + 0.5, rad + 0.58, 0.4, p.formal ? 28 : 20),
        matPool.trim
      );
      rim.position.y = 0.2;
      g.add(rim);
      const surf = new THREE.Mesh(new THREE.CircleGeometry(rad, 28), makeWaterMat(p.water || "#33697a", false, false));
      surf.rotation.x = -Math.PI / 2;
      surf.position.y = 0.41;
      surf.userData.isWater = true;
      g.add(surf);
      if (item.kind === "fountain") {
        // Sculpted two-tier LatheGeometry Medici fountain
        const fnt = new THREE.Mesh(geoPool.fountain, matPool.trim);
        fnt.position.y = 0.38;
        g.add(fnt);
        // Central jet + 4 arching water streams
        const jet = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.35, 10), matPool.waterJet);
        jet.position.y = 3.65;
        jet.userData.fountainJet = true;
        g.add(jet);
        for (let a = 0; a < 4; a++) {
          const ang = (a / 4) * Math.PI * 2;
          const arc = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.055, 6, 14, Math.PI * 0.72), matPool.waterJet);
          arc.position.set(Math.cos(ang) * 0.65, 1.1, Math.sin(ang) * 0.65);
          arc.rotation.y = -ang;
          arc.rotation.z = 0.45;
          g.add(arc);
        }
      }
      break;
    }

    case "bridge": {
      const shape = new THREE.Shape();
      shape.moveTo(-3.8, 0);
      shape.lineTo(-3.8, 0.9);
      shape.quadraticCurveTo(0, 2.25, 3.8, 0.9);
      shape.lineTo(3.8, 0);
      shape.lineTo(2.4, 0);
      shape.quadraticCurveTo(0, 1.55, -2.4, 0);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.8, bevelEnabled: false });
      geo.translate(0, 0, -1.4);
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#ede2c8", roughness: 0.8 });
      g.add(new THREE.Mesh(geo, stMat));
      for (const sgn of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.65, 0.24), stMat);
        rail.position.set(0, 1.65, sgn * 1.28);
        g.add(rail);
      }
      break;
    }

    case "well": {
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#ede2c8", roughness: 0.82 });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.04, 1.0, 18), stMat);
      ring.position.y = 0.5;
      g.add(ring);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.12, 8, 20), matPool.trim);
      lip.rotation.x = Math.PI / 2;
      lip.position.y = 1.0;
      g.add(lip);
      for (const sx of [-0.75, 0.75]) {
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.14), matPool.wood);
        p1.position.set(sx, 1.6, 0);
        g.add(p1);
      }
      const cap = new THREE.Mesh(geoPool.bellCone, getRoofMat({ roof: "slate", roofColor: "#3d4654" }));
      cap.scale.set(1.02, 0.26, 1.02);
      cap.position.y = 2.6;
      g.add(cap);
      break;
    }

    case "tennis": {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(16, 0.1, 24), new THREE.MeshStandardMaterial({ color: p.apron || "#49693d", roughness: 0.88 }));
      apron.position.y = 0.05;
      g.add(apron);
      const cp = getGroundPBR("gravel", p.court || "#b85c3b", "#96462a", 88, [4, 6]);
      const court = new THREE.Mesh(new THREE.BoxGeometry(11, 0.12, 20), new THREE.MeshStandardMaterial({ map: cp.map, bumpMap: cp.bumpMap, bumpScale: 0.08, roughness: 0.88 }));
      court.position.y = 0.06;
      g.add(court);
      const lineMat = new THREE.MeshBasicMaterial({ color: "#f6f5ef" });
      for (const z of [-9.4, -4.8, 4.8, 9.4]) {
        const l = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 0.16), lineMat);
        l.rotation.x = -Math.PI / 2;
        l.position.set(0, 0.13, z);
        g.add(l);
      }
      for (const x of [-5.1, -3.8, 3.8, 5.1]) {
        const l = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 18.8), lineMat);
        l.rotation.x = -Math.PI / 2;
        l.position.set(x, 0.13, 0);
        g.add(l);
      }
      const net = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.9, 0.06), new THREE.MeshStandardMaterial({ color: "#eae8e2", transparent: true, opacity: 0.72 }));
      net.position.y = 0.55;
      g.add(net);
      for (const sx of [-5.75, 5.75]) {
        const np = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 8), matPool.iron);
        np.position.set(sx, 0.58, 0);
        g.add(np);
      }
      break;
    }

    case "boulodrome": {
      const border = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.24, 4.4), matPool.woodDark);
      border.position.y = 0.12;
      g.add(border);
      const gp = getGroundPBR("gravel", p.sand || "#d9c293", "#b8a072", 99, [4, 1]);
      const sand = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.26, 3.8), new THREE.MeshStandardMaterial({ map: gp.map, bumpMap: gp.bumpMap, bumpScale: 0.1, roughness: 0.94 }));
      sand.position.y = 0.13;
      g.add(sand);
      break;
    }

    case "riding_arena": {
      const gp = getGroundPBR("gravel", "#e5decb", "#cec4ab", 12, [4, 2]);
      const sand = new THREE.Mesh(new THREE.BoxGeometry(18, 0.1, 10), new THREE.MeshStandardMaterial({ map: gp.map, bumpMap: gp.bumpMap, bumpScale: 0.09, roughness: 0.95 }));
      sand.position.y = 0.05;
      g.add(sand);
      const fenceMat = new THREE.MeshStandardMaterial({ color: "#f2efe6", roughness: 0.7 });
      for (const sz of [-5, 5]) {
        for (let x = -9; x <= 9; x += 3) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), fenceMat);
          post.position.set(x, 0.55, sz);
          g.add(post);
        }
        const rail = new THREE.Mesh(new THREE.BoxGeometry(18, 0.1, 0.1), fenceMat);
        rail.position.set(0, 0.95, sz);
        g.add(rail);
      }
      for (const sx of [-9, 9]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 10), fenceMat);
        rail.position.set(sx, 0.95, 0);
        g.add(rail);
      }
      break;
    }

    case "pergola": {
      const col = new THREE.MeshStandardMaterial({ color: p.color || "#3c5442", roughness: 0.45, metalness: 0.45 });
      for (const sx of [-2.4, 2.4]) {
        for (const sz of [-1.8, 1.8]) {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.42), matPool.trim);
          base.position.set(sx, 0.2, sz);
          g.add(base);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 0.18), col);
          post.position.set(sx, 1.7, sz);
          g.add(post);
        }
      }
      for (let i = -2.4; i <= 2.4; i += 0.65) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 4.1), col);
        beam.position.set(i, 3.16, 0);
        g.add(beam);
      }
      const vineMat = makeLeafMat("#4e7a3d", 0.85);
      const bloomHex = p.wisteria ? "#9c87cf" : "#e592a9";
      const bloomMat = makeLeafMat(bloomHex, 0.78);
      for (let i = -2.2; i <= 2.2; i += 0.88) {
        for (const sz of [-1.35, -0.45, 0.45, 1.35]) {
          const isBl = ((Math.round(i * 2) + Math.round(sz * 2)) & 1) === 0;
          const tuft = new THREE.Mesh(geoPool.leafCluster, isBl ? bloomMat : vineMat);
          tuft.scale.set(0.54, 0.28, 0.54);
          tuft.position.set(i, 3.3, sz);
          tagFoliage(tuft, "#4e7a3d", "#c79e34", false, isBl ? bloomHex : null);
          g.add(tuft);
          if (p.wisteria && isBl) {
            // Hanging wisteria raceme
            const rac = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.62, 6), bloomMat);
            rac.rotation.x = Math.PI;
            rac.position.set(i, 2.86, sz);
            g.add(rac);
          }
        }
      }
      break;
    }

    case "gazebo": {
      const rad = p.rad || 2.6, h = p.h || 4.0;
      const fMat = new THREE.MeshStandardMaterial({ color: p.frameColor || "#3c5442", roughness: 0.42, metalness: 0.45 });
      const step = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.42, rad + 0.48, 0.24, 8), matPool.trim);
      step.position.y = 0.12;
      g.add(step);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.18, rad + 0.24, 0.28, 8), matPool.trim);
      base.position.y = 0.34;
      g.add(base);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, h - 0.85, 10), fMat);
        post.position.set(Math.cos(a) * rad * 0.9, (h - 0.85) / 2 + 0.4, Math.sin(a) * rad * 0.9);
        g.add(post);
      }
      const cupola = new THREE.Mesh(geoPool.ogee, p.glass ? matPool.glass : fMat);
      cupola.scale.set(rad * 0.96, 1.15, rad * 0.96);
      cupola.position.y = h - 0.42;
      g.add(cupola);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), matPool.gold);
      finial.position.y = h + 1.98;
      g.add(finial);
      break;
    }

    case "bench": {
      const col = new THREE.MeshStandardMaterial({ color: p.color || "#3c5442", roughness: 0.58 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 0.54), col);
      seat.position.y = 0.48;
      g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.52, 0.07), col);
      back.position.set(0, 0.78, -0.24);
      back.rotation.x = -0.1;
      g.add(back);
      for (const sx of [-0.85, 0.85]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.5), matPool.iron);
        leg.position.set(sx, 0.24, 0);
        g.add(leg);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.46), matPool.iron);
        arm.position.set(sx, 0.68, -0.02);
        g.add(arm);
      }
      break;
    }

    case "lantern": {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.55, 10), matPool.iron);
      base.position.y = 0.275;
      g.add(base);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.1, 2.7, 10), matPool.iron);
      post.position.y = 1.8;
      g.add(post);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 10),
        new THREE.MeshStandardMaterial({
          color: "#fff3cc",
          emissive: new THREE.Color("#ffbe5c"),
          emissiveIntensity: isNight ? 2.6 : 0.2,
        })
      );
      lamp.position.y = 3.25;
      lamp.userData.isLantern = true;
      g.add(lamp);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 6), matPool.iron);
      hat.position.y = 3.55;
      g.add(hat);
      const light = new THREE.PointLight("#ffcb77", isNight ? 20 : 0, 15, 1.8);
      light.position.y = 3.25;
      light.userData.isLanternLight = true;
      g.add(light);
      break;
    }

    case "urn": {
      addContactAO(g, 0.55);
      const cMat = new THREE.MeshStandardMaterial({ color: p.color || "#ede2c8", roughness: 0.72 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), cMat);
      base.position.y = 0.38;
      g.add(base);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.84), cMat);
      cap.position.y = 0.79;
      g.add(cap);
      const cup = new THREE.Mesh(geoPool.urn, cMat);
      cup.position.y = 0.84;
      g.add(cup);
      const plant = new THREE.Mesh(geoPool.leafCluster, makeLeafMat(p.plantColor || "#4c7238", 0.82));
      plant.scale.setScalar(0.38);
      plant.position.y = 1.82;
      g.add(plant);
      break;
    }

    case "statue": {
      addContactAO(g, 0.7);
      const cMat = new THREE.MeshStandardMaterial({ color: p.color || "#ede2c8", roughness: 0.65 });
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.32, 0.96), cMat);
      ped.position.y = 0.66;
      g.add(ped);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 1.08), cMat);
      cap.position.y = 1.36;
      g.add(cap);
      const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 1.28, 12), cMat);
      robe.position.y = 2.02;
      g.add(robe);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), cMat);
      head.position.y = 2.86;
      g.add(head);
      break;
    }

    case "dining": {
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.25), new THREE.MeshStandardMaterial({ color: p.color || "#f5f1e6", roughness: 0.68 }));
      tbl.position.y = 0.8;
      g.add(tbl);
      for (const sx of [-1.4, 1.4]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.95), matPool.iron);
        leg.position.set(sx, 0.4, 0);
        g.add(leg);
      }
      for (const cx of [-1.1, 0, 1.1]) {
        for (const cz of [-0.9, 0.9]) {
          const ch = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.46, 0.45), new THREE.MeshStandardMaterial({ color: "#4d6650" }));
          ch.position.set(cx, 0.23, cz);
          g.add(ch);
        }
      }
      break;
    }

    case "parterre": {
      const gp = getGroundPBR("gravel", p.gravel || "#e6dac2", "#c8b899", 5, [2, 2]);
      const grav = new THREE.Mesh(new THREE.BoxGeometry(6, 0.08, 6), new THREE.MeshStandardMaterial({ map: gp.map, bumpMap: gp.bumpMap, bumpScale: 0.08, roughness: 0.92 }));
      grav.position.y = 0.04;
      g.add(grav);
      const bxMat = makeLeafMat("#345c34", 0.86);
      for (const sx of [-1.8, 1.8]) {
        for (const sz of [-1.8, 1.8]) {
          const sq = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.42, 2.12), bxMat);
          sq.position.set(sx, 0.25, sz);
          tagFoliage(sq, "#345c34", "#345c34", true);
          g.add(sq);
          const center = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.46, 1.48), makeLeafMat("#6d9449", 0.9));
          center.position.set(sx, 0.25, sz);
          g.add(center);
        }
      }
      const urn = new THREE.Mesh(geoPool.urn, matPool.trim);
      urn.scale.setScalar(0.8);
      urn.position.y = 0.06;
      g.add(urn);
      break;
    }

    case "vineyard": {
      for (let i = -2.5; i <= 2.5; i += 1.25) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.45, 6), matPool.wood);
        post.position.set(i, 0.72, 0);
        g.add(post);
      }
      const vMat = makeLeafMat("#527a37", 0.86);
      for (let i = -2.2; i <= 2.2; i += 0.74) {
        const leaf = new THREE.Mesh(geoPool.leafCluster, vMat);
        leaf.scale.set(0.45, 0.48, 0.28);
        leaf.position.set(i, 0.95, 0);
        tagFoliage(leaf, "#527a37", "#c4842f", false);
        g.add(leaf);
      }
      break;
    }

    case "beehive": {
      const hive = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.65), new THREE.MeshStandardMaterial({ color: p.accent || "#8fb0c4", roughness: 0.78 }));
      hive.position.y = 0.48;
      g.add(hive);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.75), matPool.zinc);
      roof.position.y = 0.9;
      g.add(roof);
      break;
    }

    case "firepit": {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.45, 0.35, 16), matPool.iron);
      bowl.position.y = 0.35;
      g.add(bowl);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff9b3d" }));
      ember.position.y = 0.52;
      g.add(ember);
      break;
    }

    case "marquee": {
      const tent = new THREE.Mesh(new THREE.BoxGeometry(9, 2.8, 6), new THREE.MeshStandardMaterial({ color: "#f6f2e8", transparent: true, opacity: 0.78, roughness: 0.58 }));
      tent.position.y = 1.4;
      g.add(tent);
      const roof = buildHippedRoof(9.5, 6.5, 2.2, new THREE.MeshStandardMaterial({ color: "#faf6ec", roughness: 0.6 }));
      roof.position.y = 3.9;
      g.add(roof);
      break;
    }

    case "parasol": {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 8), matPool.wood);
      pole.position.y = 1.3;
      g.add(pole);
      const top = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.65, 10), new THREE.MeshStandardMaterial({ color: "#f0e7d1", roughness: 0.8 }));
      top.position.y = 2.65;
      g.add(top);
      break;
    }

    // ---------- SCULPTED LIVING ANIMALS ----------
    case "horse":
    case "cow":
    case "deer": {
      addContactAO(g, 1.1);
      const sc = item.kind === "deer" ? 0.85 : 1.05;
      const bodyMat = new THREE.MeshStandardMaterial({ color: p.coat || "#7d4f2e", roughness: 0.76 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.5 * sc, 12, 10), bodyMat);
      body.scale.set(0.76, 0.72, 1.75);
      body.position.y = 1.24 * sc;
      g.add(body);
      for (const sx of [-0.24, 0.24]) {
        for (const sz of [-0.66, 0.66]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * sc, 0.055 * sc, 1.08 * sc, 8), bodyMat);
          leg.position.set(sx * sc, 0.54 * sc, sz * sc);
          g.add(leg);
          const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * sc, 0.07 * sc, 0.1 * sc, 8), matPool.iron);
          hoof.position.set(sx * sc, 0.05 * sc, sz * sc);
          g.add(hoof);
        }
      }
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * sc, 0.24 * sc, 0.88 * sc, 10), bodyMat);
      neck.position.set(0, 1.75 * sc, 0.82 * sc);
      neck.rotation.x = 0.52;
      g.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2 * sc, 10, 8), bodyMat);
      head.scale.set(0.78, 0.82, 1.48);
      head.position.set(0, 2.08 * sc, 1.24 * sc);
      g.add(head);
      if (item.kind === "horse") {
        const maneMat = new THREE.MeshStandardMaterial({ color: p.mane || "#2b1d14", roughness: 0.88 });
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12 * sc, 0.82 * sc, 8), maneMat);
        tail.rotation.x = 0.35;
        tail.position.set(0, 1.02 * sc, -1.04 * sc);
        g.add(tail);
      }
      break;
    }

    case "sheep":
    case "dog":
    case "cat": {
      addContactAO(g, 0.55);
      const sc = item.kind === "cat" ? 0.5 : (item.kind === "dog" ? 0.76 : 0.92);
      const mat = new THREE.MeshStandardMaterial({ color: p.coat || "#ebe6da", roughness: item.kind === "sheep" ? 0.95 : 0.78 });
      const body = new THREE.Mesh(item.kind === "sheep" ? geoPool.leafCluster : new THREE.SphereGeometry(0.42 * sc, 10, 8), mat);
      body.scale.set(item.kind === "sheep" ? 0.42 * sc : 0.82, item.kind === "sheep" ? 0.38 * sc : 0.76, item.kind === "sheep" ? 0.58 * sc : 1.32);
      body.position.y = 0.55 * sc;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.23 * sc, 10, 8), mat);
      head.position.set(0, 0.76 * sc, 0.52 * sc);
      g.add(head);
      break;
    }

    case "swan":
    case "peacock": {
      const mat = new THREE.MeshStandardMaterial({ color: p.coat || "#faf8f4", roughness: 0.5 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat);
      body.scale.set(0.84, 0.68, 1.42);
      body.position.y = 0.28;
      g.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.62, 10), mat);
      neck.position.set(0, 0.6, 0.38);
      neck.rotation.x = -0.18;
      g.add(neck);
      if (item.kind === "peacock") {
        const tail = new THREE.Mesh(new THREE.CircleGeometry(0.68, 14, 0, Math.PI), new THREE.MeshStandardMaterial({ color: "#1d7a72", side: THREE.DoubleSide }));
        tail.position.set(0, 0.5, -0.45);
        g.add(tail);
      } else {
        g.userData.glide = true;
      }
      break;
    }

    // ---------- SCULPTED VEHICLES (CURVED 2CV, SEDAN, TYPE H, TRACTOR) ----------
    case "car_vintage":
    case "car_sedan":
    case "truck": {
      addContactAO(g, item.kind === "truck" ? 2.2 : 1.9);
      const paint = new THREE.MeshPhysicalMaterial({
        color: p.color || "#b83c32",
        roughness: 0.26,
        metalness: 0.32,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.35,
      });
      const len = item.kind === "truck" ? 5.2 : (item.kind === "car_sedan" ? 4.4 : 3.75);
      const chH = item.kind === "truck" ? 1.85 : 0.72;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.74, chH, len), paint);
      body.position.y = chH / 2 + 0.38;
      g.add(body);
      if (item.kind !== "truck") {
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.68, len * 0.54), paint);
        cab.position.set(0, chH + 0.68, -0.12);
        g.add(cab);
        const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.54), matPool.glass);
        windshield.position.set(0, chH + 0.68, len * 0.27 + 0.02);
        g.add(windshield);
      }
      // Chrome headlights
      for (const sx of [-0.62, 0.62]) {
        const hl = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 8),
          new THREE.MeshStandardMaterial({ color: "#fff6d8", emissive: isNight ? "#ffe49e" : "#000000", emissiveIntensity: isNight ? 2.0 : 0 })
        );
        hl.position.set(sx, 0.72, len / 2 + 0.04);
        g.add(hl);
      }
      // Tires with silver hubcaps
      const tireMat = new THREE.MeshStandardMaterial({ color: "#1d1f22", roughness: 0.9 });
      for (const sx of [-0.88, 0.88]) {
        for (const sz of [-len * 0.32, len * 0.32]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16), tireMat);
          wh.rotation.z = Math.PI / 2;
          wh.position.set(sx, 0.36, sz);
          g.add(wh);
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 12), matPool.chrome);
          hub.rotation.z = Math.PI / 2;
          hub.position.set(sx, 0.36, sz);
          g.add(hub);
        }
      }
      break;
    }

    case "tractor": {
      addContactAO(g, 1.5);
      const col = new THREE.MeshStandardMaterial({ color: p.color || "#b8322a", roughness: 0.36, metalness: 0.35, envMapIntensity: 1.1 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.96, 2.55), col);
      body.position.y = 1.05;
      g.add(body);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.95, 8), matPool.iron);
      exhaust.position.set(0.35, 1.92, 0.8);
      g.add(exhaust);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.25, 0.55), matPool.iron);
      seat.position.set(0, 1.65, -0.68);
      g.add(seat);
      const tireMat = new THREE.MeshStandardMaterial({ color: "#1e2024", roughness: 0.9 });
      for (const sx of [-0.85, 0.85]) {
        const rear = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.38, 18), tireMat);
        rear.rotation.z = Math.PI / 2;
        rear.position.set(sx, 0.72, -0.65);
        g.add(rear);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.4, 12), matPool.trim);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(sx, 0.72, -0.65);
        g.add(rim);
        const front = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 14), tireMat);
        front.rotation.z = Math.PI / 2;
        front.position.set(sx * 0.85, 0.38, 1.0);
        g.add(front);
      }
      break;
    }

    case "wheelbarrow": {
      const tub = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 1.0), matPool.wood);
      tub.position.y = 0.55;
      g.add(tub);
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 12), matPool.iron);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(0, 0.24, 0.6);
      g.add(wh);
      break;
    }

    default: {
      const fallback = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshStandardMaterial({ color: item.swatch || "#c4b698" }));
      fallback.position.y = 0.75;
      g.add(fallback);
    }
  }

  g.userData.catalogId = item.id;
  g.userData.kind = item.kind;
  g.userData.name = item.name;
  return shadow(g, item.kind !== "ground_tile", true);
}
