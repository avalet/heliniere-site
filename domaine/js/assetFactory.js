/* Domaine — Museum-Grade Sculpted Procedural 3D Asset Factory (v13)
 * Architectural relief (mansard/pavilion roofs, avant-corps, machicolations, lucarnes, Belle Epoque glasshouses),
 * alpha-cutout botanical leaf-cluster trees & gardens, two-tier cascading fountains, curved ExtrudeGeometry vehicles,
 * and articulated anatomical estate animals.
 */
import * as THREE from "three";
import { attachBlenderUpgrade } from "./blenderModels.js?v=26";
import {
  getStonePBR,
  getRoofPBR,
  getGroundPBR,
  getWindowTexture,
  getWaterBumpTexture,
  getFoliageBumpTexture,
  getContactShadowTexture,
  getLeafClusterTexture,
  getBarkPBR,
  getShutterTexture,
  getOakWoodTexture,
  getParterreTexture,
} from "./textures.js?v=14";

const matPool = { ready: false };
const geoPool = {};
const shutterMatCache = new Map();

function mergePlaneTris(planes) {
  // Merge an array of { pos, norm, uv } plane transforms into 1 low-poly BufferGeometry
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vOff = 0;

  for (const cfg of planes) {
    const g = new THREE.PlaneGeometry(cfg.w || 1, cfg.h || 1);
    if (cfg.rx) g.rotateX(cfg.rx);
    if (cfg.ry) g.rotateY(cfg.ry);
    if (cfg.rz) g.rotateZ(cfg.rz);
    if (cfg.tx || cfg.ty || cfg.tz) g.translate(cfg.tx || 0, cfg.ty || 0, cfg.tz || 0);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      uvs.push(u.getX(i), u.getY(i));
    }
    const idx = g.index;
    for (let i = 0; i < idx.count; i++) indices.push(idx.getX(i) + vOff);
    vOff += p.count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  out.setIndex(indices);
  return out;
}

function ensureShared() {
  if (matPool.ready) return;
  matPool.ready = true;
  matPool.waterBump = getWaterBumpTexture();
  matPool.foliageBump = getFoliageBumpTexture();
  matPool.aoTex = getContactShadowTexture();
  matPool.aoMat = new THREE.MeshBasicMaterial({ map: matPool.aoTex, transparent: true, depthWrite: false, opacity: 0.72 });

  matPool.leafBroadTex = getLeafClusterTexture("broad");
  matPool.leafNeedleTex = getLeafClusterTexture("needle");
  matPool.leafWillowTex = getLeafClusterTexture("willow");

  const oakBark = getBarkPBR("oak");
  const birchBark = getBarkPBR("birch");
  matPool.trunk = new THREE.MeshStandardMaterial({
    map: oakBark.map,
    bumpMap: oakBark.bumpMap,
    bumpScale: 0.16,
    roughness: 0.94,
  });
  matPool.birchTrunk = new THREE.MeshStandardMaterial({
    map: birchBark.map,
    bumpMap: birchBark.bumpMap,
    bumpScale: 0.08,
    roughness: 0.84,
  });

  matPool.windowsDay = new THREE.MeshStandardMaterial({
    map: getWindowTexture(false),
    roughness: 0.12,
    metalness: 0.48,
    envMapIntensity: 1.45,
  });
  matPool.windowsNight = new THREE.MeshStandardMaterial({
    map: getWindowTexture(true),
    emissive: new THREE.Color("#f5b95d"),
    emissiveIntensity: 1.55,
    roughness: 0.24,
  });
  matPool.iron = new THREE.MeshStandardMaterial({ color: "#22262a", roughness: 0.36, metalness: 0.8, envMapIntensity: 1.15 });
  matPool.zinc = new THREE.MeshStandardMaterial({ color: "#6d7882", roughness: 0.34, metalness: 0.68, envMapIntensity: 1.25 });
  matPool.gold = new THREE.MeshStandardMaterial({ color: "#d8aa46", roughness: 0.2, metalness: 0.92, envMapIntensity: 1.45 });
  matPool.chrome = new THREE.MeshStandardMaterial({ color: "#e6ecf0", roughness: 0.12, metalness: 0.96, envMapIntensity: 1.5 });
  matPool.wood = new THREE.MeshStandardMaterial({ map: getOakWoodTexture("#7c5736"), roughness: 0.82 });
  matPool.woodDark = new THREE.MeshStandardMaterial({ map: getOakWoodTexture("#4c321d"), roughness: 0.8 });
  matPool.terracotta = new THREE.MeshStandardMaterial({ color: "#b8633f", roughness: 0.76 });
  matPool.trim = new THREE.MeshStandardMaterial({ color: "#f1e8d4", roughness: 0.72, envMapIntensity: 0.5 });
  matPool.trimWarm = new THREE.MeshStandardMaterial({ color: "#e5d8bc", roughness: 0.78 });
  matPool.plinth = new THREE.MeshStandardMaterial({ color: "#cbc0a8", roughness: 0.86 });
  matPool.darkRecess = new THREE.MeshStandardMaterial({ color: "#26231e", roughness: 0.95 });
  matPool.soil = new THREE.MeshStandardMaterial({ color: "#4d3826", roughness: 0.96 });
  matPool.glass = new THREE.MeshPhysicalMaterial({
    color: "#d8eef5",
    transparent: true,
    opacity: 0.38,
    roughness: 0.06,
    metalness: 0.12,
    reflectivity: 0.95,
    envMapIntensity: 1.75,
  });
  matPool.carGlass = new THREE.MeshPhysicalMaterial({
    color: "#2a3b47",
    transparent: true,
    opacity: 0.76,
    roughness: 0.08,
    metalness: 0.25,
    reflectivity: 0.95,
    envMapIntensity: 1.8,
  });
  matPool.waterJet = new THREE.MeshPhysicalMaterial({
    color: "#edf9ff",
    transparent: true,
    opacity: 0.72,
    roughness: 0.08,
    metalness: 0.05,
  });
  matPool.waterFoam = new THREE.MeshBasicMaterial({ color: "#f5fcff", transparent: true, opacity: 0.62 });
  matPool.snowCap = new THREE.MeshStandardMaterial({ color: "#f3f7fb", roughness: 0.90, metalness: 0.02, envMapIntensity: 0.55 });

  // 1. Flared bell-curve Poivrière conical slate turret roof
  geoPool.bellCone = new THREE.LatheGeometry([
    new THREE.Vector2(1.30, 0.0),
    new THREE.Vector2(1.14, 0.32),
    new THREE.Vector2(0.88, 0.95),
    new THREE.Vector2(0.62, 1.95),
    new THREE.Vector2(0.38, 3.15),
    new THREE.Vector2(0.17, 4.45),
    new THREE.Vector2(0.02, 5.55),
  ], 28);

  // 2. Classic French Renaissance pear-shaped baluster
  geoPool.baluster = new THREE.LatheGeometry([
    new THREE.Vector2(0.13, 0.0),
    new THREE.Vector2(0.13, 0.1),
    new THREE.Vector2(0.072, 0.18),
    new THREE.Vector2(0.128, 0.36),
    new THREE.Vector2(0.062, 0.62),
    new THREE.Vector2(0.115, 0.78),
    new THREE.Vector2(0.13, 0.88),
  ], 12);

  // 3. Fluted Medici urn
  geoPool.urn = new THREE.LatheGeometry([
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.12),
    new THREE.Vector2(0.11, 0.24),
    new THREE.Vector2(0.17, 0.35),
    new THREE.Vector2(0.37, 0.56),
    new THREE.Vector2(0.42, 0.76),
    new THREE.Vector2(0.49, 0.86),
    new THREE.Vector2(0.44, 0.91),
  ], 20);

  // 4. Sculpted two-tier scalloped Medici fountain column (matches fountain_0.webp!)
  geoPool.fountain = new THREE.LatheGeometry([
    new THREE.Vector2(0.72, 0.0),
    new THREE.Vector2(0.62, 0.18),
    new THREE.Vector2(0.44, 0.42),
    new THREE.Vector2(0.34, 0.82),
    new THREE.Vector2(0.46, 1.04),
    new THREE.Vector2(1.36, 1.24),
    new THREE.Vector2(1.48, 1.42),
    new THREE.Vector2(1.34, 1.46),
    new THREE.Vector2(1.16, 1.32),
    new THREE.Vector2(0.36, 1.28),
    new THREE.Vector2(0.28, 1.78),
    new THREE.Vector2(0.82, 2.04),
    new THREE.Vector2(0.90, 2.18),
    new THREE.Vector2(0.78, 2.22),
    new THREE.Vector2(0.64, 2.10),
    new THREE.Vector2(0.22, 2.08),
    new THREE.Vector2(0.16, 2.48),
    new THREE.Vector2(0.26, 2.66),
    new THREE.Vector2(0.12, 2.86),
    new THREE.Vector2(0.03, 3.04),
  ], 28);

  // 5. Curved Belle Époque ogee gazebo cupola
  geoPool.ogee = new THREE.LatheGeometry([
    new THREE.Vector2(1.08, 0.0),
    new THREE.Vector2(0.98, 0.28),
    new THREE.Vector2(0.74, 0.76),
    new THREE.Vector2(0.54, 1.18),
    new THREE.Vector2(0.24, 1.68),
    new THREE.Vector2(0.04, 2.05),
  ], 20);

  // 6. Sculpted noise-perturbed organic inner foliage volume
  const coreGeo = new THREE.IcosahedronGeometry(1, 2);
  const cp = coreGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
    const n = 1 + 0.14 * Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.9 - x * 2.3);
    cp.setXYZ(i, x * n, y * n, z * n);
  }
  coreGeo.computeVertexNormals();
  geoPool.leafCluster = coreGeo;

  // 7. Crossed 3-plane botanical leaf-cluster fan (1 draw call, rich layered silhouette from EVERY angle!)
  geoPool.leafFan = mergePlaneTris([
    { w: 1.55, h: 1.55, rx: 0.22, ry: 0 },
    { w: 1.55, h: 1.55, rx: -0.2, ry: Math.PI / 3 },
    { w: 1.55, h: 1.55, rx: 0.18, ry: (2 * Math.PI) / 3 },
    { w: 1.45, h: 1.45, rx: Math.PI / 2 - 0.18, ry: 0.4, ty: 0.12 },
  ]);

  // 8. Drooping weeping willow 2-plane curtain card
  geoPool.willowCurtain = mergePlaneTris([
    { w: 0.95, h: 2.2, ry: 0 },
    { w: 0.95, h: 2.2, ry: Math.PI / 2 },
  ]);

  // 9. Tapered cypress spire core
  geoPool.cypress = new THREE.LatheGeometry([
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.68, 0.7),
    new THREE.Vector2(0.92, 1.9),
    new THREE.Vector2(0.84, 3.6),
    new THREE.Vector2(0.62, 5.2),
    new THREE.Vector2(0.30, 6.4),
    new THREE.Vector2(0.05, 7.1),
  ], 16);

  geoPool.aoPlane = new THREE.PlaneGeometry(1, 1);
}

function getShutterMat(hex) {
  if (!shutterMatCache.has(hex)) {
    shutterMatCache.set(hex, new THREE.MeshStandardMaterial({
      map: getShutterTexture(hex),
      roughness: 0.68,
    }));
  }
  return shutterMatCache.get(hex);
}

function addContactAO(group, radius) {
  const ao = new THREE.Mesh(geoPool.aoPlane, matPool.aoMat);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.035;
  ao.scale.set(radius * 2.25, radius * 2.25, 1);
  group.add(ao);
}

function makeSnowMesh(geo) {
  const m = new THREE.Mesh(geo, matPool.snowCap);
  m.userData.isSnowOnly = true;
  m.visible = false;
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
}

function getWallMat(params, rep = [2, 1]) {
  const stone = params.stone || "tuffeau";
  const pbr = getStonePBR(stone, params.stoneColor || "#ede2c8", params.mortar || "#cfc2a5", params.seed || 7, rep);
  const mat = new THREE.MeshStandardMaterial({
    map: pbr.map,
    bumpMap: pbr.bumpMap,
    bumpScale: stone === "colombage" ? 0.1 : (stone === "schist" ? 0.2 : 0.14),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.85,
    envMapIntensity: 0.45,
  });
  mat.userData.isStone = true;
  mat.userData.baseColor = new THREE.Color("#ffffff");
  mat.userData.baseRoughness = mat.roughness;
  return mat;
}

function getRoofMat(params, rep = [3, 2]) {
  const kind = params.roof || "slate";
  const pbr = getRoofPBR(kind, params.roofColor || "#3d4654", params.seed || 31, rep);
  const mat = new THREE.MeshStandardMaterial({
    map: pbr.map,
    bumpMap: pbr.bumpMap,
    bumpScale: kind === "canal" ? 0.18 : 0.12,
    roughnessMap: pbr.roughnessMap,
    roughness: kind === "zinc" ? 0.34 : (kind === "burgundy" ? 0.3 : 0.58),
    metalness: kind === "zinc" ? 0.62 : 0.1,
    envMapIntensity: kind === "zinc" ? 1.25 : 0.9,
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
    roughness: 0.08,
    metalness: 0.16,
    reflectivity: 1.0,
    envMapIntensity: 1.7,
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

function tagFoliage(mesh, leafHex, autumnHex, evergreen = false, bloomHex = null) {
  mesh.userData.isFoliage = true;
  mesh.userData.leafColor = new THREE.Color(leafHex);
  mesh.userData.autumnColor = new THREE.Color(autumnHex || leafHex);
  mesh.userData.evergreen = evergreen;
  mesh.userData.bloomColor = bloomHex ? new THREE.Color(bloomHex) : null;
  mesh.userData.baseScale = mesh.scale.clone();
}

function makeLeafMat(hex, rough = 0.82) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    bumpMap: matPool.foliageBump,
    bumpScale: 0.14,
    roughness: rough,
    envMapIntensity: 0.42,
  });
}

function makeLeafCardMat(hex, variant = "broad") {
  const map = variant === "needle" ? matPool.leafNeedleTex : (variant === "willow" ? matPool.leafWillowTex : matPool.leafBroadTex);
  return new THREE.MeshStandardMaterial({
    color: hex,
    map,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.02,
    envMapIntensity: 0.45,
  });
}

function seededRand(seed) {
  let s = (Math.abs(Math.floor(seed)) || 1) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/* ---------- ARCHITECTURAL HELPERS ---------- */

function addQuoins(group, w, d, h, baseY = 0.4, skip = null) {
  const qGeo = new THREE.BoxGeometry(0.48, 0.42, 0.48);
  const rows = Math.floor(h / 0.52);
  const skipLeft = Boolean(skip?.left);
  const skipRight = Boolean(skip?.right);
  const skipCorners = new Set(skip?.skipCorners || []);
  for (let r = 0; r < rows; r++) {
    const y = baseY + 0.25 + r * 0.52;
    const wide = r % 2 === 0;
    for (const sx of [-1, 1]) {
      if (sx === -1 && skipLeft) continue;
      if (sx === 1 && skipRight) continue;
      for (const sz of [-1, 1]) {
        const cKey = (sx < 0 ? "L" : "R") + (sz > 0 ? "F" : "B");
        if (skipCorners.has(cKey)) continue;
        const q = new THREE.Mesh(qGeo, matPool.trim);
        q.scale.set(wide ? 1.28 : 0.86, 0.92, wide ? 0.86 : 1.28);
        q.position.set(sx * (w / 2 - 0.05), y, sz * (d / 2 - 0.05));
        group.add(q);
      }
    }
  }
}

function addWindowGrid(group, w, d, h, cols, rows, lit = false, shutterHex = "#6e828f", skipCenterGround = false, avantCorpsW = 0) {
  const winMat = lit ? matPool.windowsNight : matPool.windowsDay;
  const wg = new THREE.PlaneGeometry(0.94, 1.54);
  const surroundGeo = new THREE.BoxGeometry(1.18, 1.74, 0.14);
  const sillGeo = new THREE.BoxGeometry(1.32, 0.13, 0.26);
  const corbelGeo = new THREE.BoxGeometry(0.14, 0.18, 0.22);
  const lintelGeo = new THREE.BoxGeometry(1.26, 0.2, 0.2);
  const keyGeo = new THREE.BoxGeometry(0.24, 0.3, 0.24);
  const shutterGeo = new THREE.BoxGeometry(0.35, 1.54, 0.055);
  const shutterMat = getShutterMat(shutterHex);
  const railGeo = new THREE.BoxGeometry(1.06, 0.04, 0.05);
  const railPostGeo = new THREE.BoxGeometry(0.035, 0.42, 0.04);

  const faces = [
    { z: d / 2 + 0.02, ry: 0, dir: 1 },
    { z: -d / 2 - 0.02, ry: Math.PI, dir: -1 },
  ];
  for (const face of faces) {
    for (let r = 0; r < rows; r++) {
      const y = rows === 1 ? h * 0.52 : 1.95 + r * ((h - 2.75) / Math.max(1, rows - 1));
      for (let c = 0; c < cols; c++) {
        const x = -w / 2 + (w / (cols + 1)) * (c + 1);
        const isCenter = Math.abs(x) < 1.1;
        if (skipCenterGround && face.dir > 0 && r === 0 && isCenter) continue;

        const zExtra = (avantCorpsW > 0 && face.dir > 0 && Math.abs(x) < avantCorpsW * 0.5) ? 0.38 : 0;
        const fz = face.z + face.dir * zExtra;

        const f = new THREE.Mesh(surroundGeo, matPool.trim);
        f.position.set(x, y, fz);
        f.rotation.y = face.ry;
        group.add(f);

        const sill = new THREE.Mesh(sillGeo, matPool.trim);
        sill.position.set(x, y - 0.89, fz + face.dir * 0.07);
        group.add(sill);

        const sillSnow = makeSnowMesh(new THREE.BoxGeometry(1.26, 0.09, 0.22));
        sillSnow.position.set(x, y - 0.80, fz + face.dir * 0.10);
        group.add(sillSnow);

        // Paired stone sill corbel brackets
        for (const bx of [-0.46, 0.46]) {
          const cb = new THREE.Mesh(corbelGeo, matPool.trimWarm);
          cb.position.set(x + bx, y - 1.0, fz + face.dir * 0.05);
          group.add(cb);
        }

        const lintel = new THREE.Mesh(lintelGeo, matPool.trim);
        lintel.position.set(x, y + 0.91, fz + face.dir * 0.05);
        group.add(lintel);

        const key = new THREE.Mesh(keyGeo, matPool.trim);
        key.position.set(x, y + 0.93, fz + face.dir * 0.08);
        group.add(key);

        const pane = new THREE.Mesh(wg, winMat);
        pane.position.set(x, y, fz + face.dir * 0.078);
        pane.rotation.y = face.ry;
        pane.userData.isWindow = true;
        group.add(pane);

        // Upper-floor French wrought-iron Juliet garde-corps railing
        if (r > 0) {
          const topR = new THREE.Mesh(railGeo, matPool.iron);
          topR.position.set(x, y - 0.38, fz + face.dir * 0.14);
          group.add(topR);
          const botR = new THREE.Mesh(railGeo, matPool.iron);
          botR.position.set(x, y - 0.78, fz + face.dir * 0.14);
          group.add(botR);
          for (let px = -0.45; px <= 0.46; px += 0.18) {
            const rp = new THREE.Mesh(railPostGeo, matPool.iron);
            rp.position.set(x + px, y - 0.58, fz + face.dir * 0.14);
            group.add(rp);
          }
        }

        // Louvered French persiennes shutters
        for (const sgn of [-1, 1]) {
          const sh = new THREE.Mesh(shutterGeo, shutterMat);
          sh.position.set(x + sgn * 0.74, y, fz + face.dir * 0.065);
          sh.rotation.y = sgn * -face.dir * 0.15;
          group.add(sh);
        }
      }
    }
  }
}

function addEntrancePortal(group, d, isNight, zOffset = 0) {
  const z = d / 2 + 0.05 + zOffset;
  // 3 stepped limestone entry stoop stairs
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.85 - s * 0.18, 0.18, 1.05 - s * 0.28), matPool.trim);
    st.position.set(0, 0.09 + s * 0.18, z + 0.45 - s * 0.14);
    group.add(st);
  }
  // Fluted side pilasters with plinths & capitals
  for (const sx of [-1.02, 1.02]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.7, 0.28), matPool.trim);
    pil.position.set(sx, 1.88, z);
    group.add(pil);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.36), matPool.trim);
    cap.position.set(sx, 3.24, z + 0.03);
    group.add(cap);
  }
  // Recessed oak double door with molded panels & brass handles
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.48, 0.14), matPool.woodDark);
  door.position.set(0, 1.78, z - 0.04);
  group.add(door);
  for (const sx of [-0.38, 0.38]) {
    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 0.18), matPool.wood);
    pan.position.set(sx, 2.24, z - 0.01);
    group.add(pan);
    const pan2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.18), matPool.wood);
    pan2.position.set(sx, 1.18, z - 0.01);
    group.add(pan2);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), matPool.gold);
    knob.position.set(sx * 0.32, 1.65, z + 0.1);
    group.add(knob);
  }
  // Carved triangular pediment over entablature
  const arch = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.28, 0.42), matPool.trim);
  arch.position.set(0, 3.4, z + 0.08);
  group.add(arch);
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-1.38, 0);
  pedShape.lineTo(0, 0.68);
  pedShape.lineTo(1.38, 0);
  pedShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  const ped = new THREE.Mesh(pedGeo, matPool.trim);
  ped.position.set(0, 3.52, z - 0.1);
  group.add(ped);

  // Pediment slope snow drift strips
  const pedSlopeLen = Math.hypot(1.38, 0.68);
  const pedSlopeAng = Math.atan2(0.68, 1.38);
  for (const sgn of [-1, 1]) {
    const pSnow = makeSnowMesh(new THREE.BoxGeometry(pedSlopeLen + 0.08, 0.10, 0.42));
    pSnow.position.set(sgn * 0.69, 3.52 + 0.34 + 0.07, z + 0.08);
    pSnow.rotation.z = -sgn * pedSlopeAng;
    group.add(pSnow);
  }

  // Flanking brass wall lanterns
  for (const sx of [-1.34, 1.34]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.22), matPool.iron);
    br.position.set(sx, 2.65, z + 0.08);
    group.add(br);
    const bulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.08, 0.26, 6),
      new THREE.MeshStandardMaterial({
        color: "#fff3cc",
        emissive: new THREE.Color("#ffbe5c"),
        emissiveIntensity: isNight ? 2.5 : 0.2,
      })
    );
    bulb.position.set(sx, 2.78, z + 0.16);
    bulb.userData.isLantern = true;
    group.add(bulb);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.12, 6), matPool.iron);
    cap.position.set(sx, 2.96, z + 0.16);
    group.add(cap);
  }
}

function addChimney(group, x, y, z, wallMat) {
  const stack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.95, 1.16), wallMat);
  stack.position.set(x, y, z);
  group.add(stack);
  // Subtle recessed Renaissance stone side panel trim
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.55, 0.72), matPool.trimWarm);
  panel.position.set(x, y + 0.15, z);
  group.add(panel);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.16, 1.32), matPool.trim);
  belt.position.set(x, y + 1.05, z);
  group.add(belt);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 1.48), matPool.trim);
  cap.position.set(x, y + 1.52, z);
  group.add(cap);
  const chSnow = makeSnowMesh(new THREE.BoxGeometry(1.44, 0.13, 1.44));
  chSnow.position.set(x, y + 1.69, z);
  group.add(chSnow);
  // Twin flared terracotta chimney pots (mitrons)
  for (const ox of [-0.28, 0.28]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.48, 10), matPool.terracotta);
    pot.position.set(x + ox, y + 1.84, z);
    group.add(pot);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 6, 10), matPool.terracotta);
    lip.rotation.x = Math.PI / 2;
    lip.position.set(x + ox, y + 2.08, z);
    group.add(lip);
  }
}

function buildFrenchPavilionRoof(w, d, h, roofMat, mergeFlags = null) {
  // Authentic French Château truncated pavilion / mansard roof — extends flush on merged ends with zero hip seams!
  const grp = new THREE.Group();
  const mf = mergeFlags || {};
  const topW = Math.max(1.8, w * 0.56);
  const topD = Math.max(1.0, d * 0.26);
  const hw = w / 2, hd = d / 2, tw = topW / 2, td = topD / 2;
  const leftBotX = mf.left ? (-hw - 0.08) : -hw;
  const rightBotX = mf.right ? (hw + 0.08) : hw;
  const leftTopX = mf.left ? (-hw - 0.08) : -tw;
  const rightTopX = mf.right ? (hw + 0.08) : tw;

  const verts = [
    // Front slope
    leftBotX, 0, hd,   rightBotX, 0, hd,   rightTopX, h, td,
    leftBotX, 0, hd,   rightTopX, h, td,   leftTopX, h, td,
    // Back slope
    rightBotX, 0, -hd, leftBotX, 0, -hd,   leftTopX, h, -td,
    rightBotX, 0, -hd, leftTopX, h, -td,   rightTopX, h, -td,
  ];
  const uvs = [
    0, 0, 2, 0, 1.5, 1.5,  0, 0, 1.5, 1.5, 0.5, 1.5,
    0, 0, 2, 0, 1.5, 1.5,  0, 0, 1.5, 1.5, 0.5, 1.5,
  ];
  if (!mf.left) {
    verts.push(
      leftBotX, 0, -hd, leftBotX, 0, hd, leftTopX, h, td,
      leftBotX, 0, -hd, leftTopX, h, td, leftTopX, h, -td,
    );
    uvs.push(0, 0, 1.2, 0, 1, 1.5,  0, 0, 1, 1.5, 0.2, 1.5);
  }
  if (!mf.right) {
    verts.push(
      rightBotX, 0, hd, rightBotX, 0, -hd, rightTopX, h, -td,
      rightBotX, 0, hd, rightTopX, h, -td, rightTopX, h, td,
    );
    uvs.push(0, 0, 1.2, 0, 1, 1.5,  0, 0, 1, 1.5, 0.2, 1.5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(verts), 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.computeVertexNormals();
  grp.add(new THREE.Mesh(geo, roofMat));

  // Zinc flat crest cap deck + raised lead ridge beam spanning continuously across merged wings
  const deckSpan = rightTopX - leftTopX;
  const deckCenterX = (leftTopX + rightTopX) * 0.5;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(deckSpan + 0.14, 0.16, topD + 0.14), matPool.zinc);
  deck.position.set(deckCenterX, h + 0.06, 0);
  grp.add(deck);
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, deckSpan + 0.16, 8), matPool.zinc);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(deckCenterX, h + 0.18, 0);
  grp.add(ridge);

  // Sculpted Snow_Cap blankets hugging front/back/side pavilion slopes + crest deck pillow (matches manoir_tuffeau snow!)
  const slopeF = new THREE.Vector3(0, (hd - td), h).normalize();
  const sOff = 0.065;
  const fBotL = [leftBotX, 0, hd], fBotR = [rightBotX, 0, hd];
  const fTopL = [leftTopX, h, td], fTopR = [rightTopX, h, td];
  const snowQuad = (a0, a1, b1, b0, nrm) => {
    const o = (p, d = sOff) => [p[0] + nrm.x * d, p[1] + nrm.y * d, p[2] + nrm.z * d];
    const p0 = o(a0), p1 = o(a1), p2 = o(b1), p3 = o(b0);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array([
      ...p0, ...p1, ...p2, ...p0, ...p2, ...p3,
    ]), 3));
    sg.computeVertexNormals();
    return makeSnowMesh(sg);
  };
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // Lower eaves drift + upper slope blanket (front & back)
  grp.add(snowQuad(fBotL, fBotR, lerp3(fBotR, fTopR, 0.34), lerp3(fBotL, fTopL, 0.34), slopeF));
  grp.add(snowQuad(lerp3(fBotL, fTopL, 0.72), lerp3(fBotR, fTopR, 0.72), fTopR, fTopL, slopeF));
  const slopeB = new THREE.Vector3(0, (hd - td), -h).normalize();
  const bBotL = [rightBotX, 0, -hd], bBotR = [leftBotX, 0, -hd];
  const bTopL = [rightTopX, h, -td], bTopR = [leftTopX, h, -td];
  grp.add(snowQuad(bBotL, bBotR, lerp3(bBotR, bTopR, 0.34), lerp3(bBotL, bTopL, 0.34), slopeB));
  grp.add(snowQuad(lerp3(bBotL, bTopL, 0.72), lerp3(bBotR, bTopR, 0.72), bTopR, bTopL, slopeB));
  if (!mf.left) {
    const slopeL = new THREE.Vector3(-h, (hw - tw), 0).normalize();
    const lBotL = [leftBotX, 0, -hd], lBotR = [leftBotX, 0, hd];
    const lTopL = [leftTopX, h, -td], lTopR = [leftTopX, h, td];
    grp.add(snowQuad(lBotL, lBotR, lerp3(lBotR, lTopR, 0.34), lerp3(lBotL, lTopL, 0.34), slopeL));
    grp.add(snowQuad(lerp3(lBotL, lTopL, 0.72), lerp3(lBotR, lTopR, 0.72), lTopR, lTopL, slopeL));
  }
  if (!mf.right) {
    const slopeR = new THREE.Vector3(h, (hw - tw), 0).normalize();
    const rBotL = [rightBotX, 0, hd], rBotR = [rightBotX, 0, -hd];
    const rTopL = [rightTopX, h, td], rTopR = [rightTopX, h, -td];
    grp.add(snowQuad(rBotL, rBotR, lerp3(rBotR, rTopR, 0.34), lerp3(rBotL, rTopL, 0.34), slopeR));
    grp.add(snowQuad(lerp3(rBotL, rTopL, 0.72), lerp3(rBotR, rTopR, 0.72), rTopR, rTopL, slopeR));
  }
  const crestSnow = makeSnowMesh(new THREE.BoxGeometry(deckSpan + 0.12, 0.15, topD + 0.18));
  crestSnow.position.set(deckCenterX, h + 0.21, 0);
  grp.add(crestSnow);

  // Lead hip roll seams only on unmerged exposed corners
  const corners = [];
  if (!mf.left) corners.push([[leftBotX, 0, hd], [leftTopX, h, td]], [[leftBotX, 0, -hd], [leftTopX, h, -td]]);
  if (!mf.right) corners.push([[rightBotX, 0, hd], [rightTopX, h, td]], [[rightBotX, 0, -hd], [rightTopX, h, -td]]);
  for (const [p0, p1] of corners) {
    const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1);
    const len = a.distanceTo(b);
    const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, len, 6), matPool.zinc);
    hip.position.copy(a).add(b).multiplyScalar(0.5);
    hip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    grp.add(hip);
  }

  // Twin gilded end finials only on exposed ends
  for (const sgn of [-1, 1]) {
    if (sgn === -1 && mf.left) continue;
    if (sgn === 1 && mf.right) continue;
    const fx = sgn === -1 ? leftTopX + 0.05 : rightTopX - 0.05;
    const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.35, 8), matPool.gold);
    fb.position.set(fx, h + 0.34, 0);
    grp.add(fb);
    const fo = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), matPool.gold);
    fo.position.set(fx, h + 0.6, 0);
    grp.add(fo);
    const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.045, 0.72, 6), matPool.gold);
    ft.position.set(fx, h + 0.98, 0);
    grp.add(ft);
  }
  return grp;
}

function buildHippedRoof(w, d, h, roofMat) {
  const grp = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.01, 1, h, 4);
  geo.rotateY(Math.PI / 4);
  const m = new THREE.Mesh(geo, roofMat);
  m.scale.set(w * 0.78, 1, d * 0.78);
  grp.add(m);
  const sCap = makeSnowMesh(geo.clone());
  sCap.scale.set(w * 0.792, 1.015, d * 0.792);
  sCap.position.y = 0.055;
  grp.add(sCap);
  return grp;
}

function buildPitchedRoof(w, d, h, roofMat, addStoneVerges = false, mergeFlags = null) {
  const mf = mergeFlags || {};
  const grp = new THREE.Group();
  const extL = mf.left ? 0.38 : 0.31;
  const extR = mf.right ? 0.38 : 0.31;
  const totalLen = w + extL + extR;
  const centerShiftX = (extR - extL) * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2 - 0.38, 0);
  shape.lineTo(0, h);
  shape.lineTo(d / 2 + 0.38, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: totalLen, bevelEnabled: false });
  geo.translate(0, 0, -totalLen / 2);
  geo.rotateY(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, roofMat);
  mesh.position.x = centerShiftX;
  grp.add(mesh);

  // Zinc ridge roll
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, totalLen + 0.06, 8), matPool.zinc);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(centerShiftX, h + 0.04, 0);
  grp.add(ridge);

  // Sculpted Snow_Cap slope blankets (eaves drift + upper ridge blanket, continuous across merged wings!)
  const hdE = d / 2 + 0.38;
  const slopeLen = Math.hypot(hdE, h);
  const slopeAng = Math.atan2(h, hdE);
  for (const sz of [-1, 1]) {
    // Lower eaves snow drift
    const lowLen = slopeLen * 0.34;
    const lowS = makeSnowMesh(new THREE.BoxGeometry(totalLen + 0.02, 0.09, lowLen));
    const tL = 0.17;
    lowS.position.set(centerShiftX, h * tL + 0.065, sz * hdE * (1 - tL) + sz * 0.03);
    lowS.rotation.x = sz * slopeAng;
    grp.add(lowS);
    // Upper ridge snow blanket
    const topLen = slopeLen * 0.32;
    const topS = makeSnowMesh(new THREE.BoxGeometry(totalLen + 0.02, 0.085, topLen));
    const tH = 0.84;
    topS.position.set(centerShiftX, h * tH + 0.06, sz * hdE * (1 - tH) + sz * 0.025);
    topS.rotation.x = sz * slopeAng;
    grp.add(topS);
  }
  const ridgeSnow = makeSnowMesh(new THREE.CylinderGeometry(0.14, 0.16, totalLen + 0.04, 8));
  ridgeSnow.rotation.z = Math.PI / 2;
  ridgeSnow.position.set(centerShiftX, h + 0.08, 0);
  grp.add(ridgeSnow);

  // Contrasting pale limestone gable verges (rampants) — omit on merged sides!
  if (addStoneVerges) {
    const slopeLen = Math.hypot(d / 2 + 0.42, h);
    const slopeAng = Math.atan2(h, d / 2 + 0.42);
    for (const sx of [-1, 1]) {
      if (sx === -1 && mf.left) continue;
      if (sx === 1 && mf.right) continue;
      for (const sz of [-1, 1]) {
        const verge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, slopeLen), matPool.trim);
        verge.position.set(sx * (w / 2 + 0.22), h * 0.5 + 0.06, sz * (d / 4 + 0.2));
        verge.rotation.x = sz * slopeAng;
        grp.add(verge);
      }
    }
  }
  return grp;
}

function addDormer(group, dx, y, z, sgn, roofMat, isNight, ornate = true) {
  const dg = new THREE.Group();
  dg.position.set(dx, y, z);
  if (sgn < 0) dg.rotation.y = Math.PI;

  // Slate cheek housing
  const cheek = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.38, 1.38), roofMat);
  cheek.position.set(0, 0, -0.38);
  dg.add(cheek);

  // Carved stone front surround & pilasters
  const front = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.46, 0.22), matPool.trim);
  front.position.set(0, 0, 0.26);
  dg.add(front);

  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.34), matPool.trim);
  sill.position.set(0, -0.74, 0.32);
  dg.add(sill);

  const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.04), isNight ? matPool.windowsNight : matPool.windowsDay);
  pane.position.set(0, -0.04, 0.385);
  pane.userData.isWindow = true;
  dg.add(pane);

  // Molded triangular stone pediment & pitched mini-roof
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-0.74, 0);
  pedShape.lineTo(0, 0.62);
  pedShape.lineTo(0.74, 0);
  pedShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.24, bevelEnabled: false });
  const ped = new THREE.Mesh(pedGeo, matPool.trim);
  ped.position.set(0, 0.72, 0.18);
  dg.add(ped);

  const capGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 1.48, bevelEnabled: false });
  const cap = new THREE.Mesh(capGeo, roofMat);
  cap.position.set(0, 0.68, -1.28);
  dg.add(cap);

  // Dormer mini-roof snow cap + sill snow pad
  const dCapSnow = makeSnowMesh(capGeo.clone());
  dCapSnow.scale.set(1.03, 1.02, 1.01);
  dCapSnow.position.set(0, 0.74, -1.28);
  dg.add(dCapSnow);
  const dSillSnow = makeSnowMesh(new THREE.BoxGeometry(1.30, 0.08, 0.28));
  dSillSnow.position.set(0, -0.66, 0.34);
  dg.add(dSillSnow);

  if (ornate) {
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), matPool.trim);
    fin.position.set(0, 1.42, 0.3);
    dg.add(fin);
  }
  group.add(dg);
}

/* ---------- BOTANICAL TREE BUILDER HELPER ---------- */
function addBranchingTrunk(g, trunkMat, h, r, rnd, boughCount = 5) {
  const trunkH = h * 0.42;
  // Mossy soil mound + 4 exposed root buttresses
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.36, r * 0.56, 0.22, 12), matPool.soil);
  mound.position.y = 0.08;
  g.add(mound);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rnd() * 0.5;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.06, r * 0.13, r * 0.52, 6), trunkMat);
    root.position.set(Math.cos(a) * r * 0.2, 0.22, Math.sin(a) * r * 0.2);
    root.rotation.z = -Math.cos(a) * 0.95;
    root.rotation.x = Math.sin(a) * 0.95;
    g.add(root);
  }
  // Tapered main bole with slight natural lean
  const leanX = (rnd() - 0.5) * 0.08;
  const leanZ = (rnd() - 0.5) * 0.08;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.095, r * 0.19, trunkH, 10), trunkMat);
  trunk.position.set(leanX * trunkH * 0.5, trunkH * 0.5 + 0.08, leanZ * trunkH * 0.5);
  trunk.rotation.set(leanZ, 0, -leanX);
  g.add(trunk);

  // Forked primary & secondary limbs spreading into the crown
  const tips = [];
  for (let b = 0; b < boughCount; b++) {
    const a = (b / boughCount) * Math.PI * 2 + (rnd() - 0.5) * 0.45;
    const len = r * (0.78 + rnd() * 0.42);
    const tilt = 0.48 + rnd() * 0.32;
    const startY = trunkH * (0.76 + rnd() * 0.22);
    const br = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.038, r * 0.088, len, 7), trunkMat);
    const mx = Math.cos(a) * Math.sin(tilt) * (len * 0.5);
    const my = startY + Math.cos(tilt) * (len * 0.5);
    const mz = Math.sin(a) * Math.sin(tilt) * (len * 0.5);
    br.position.set(mx, my, mz);
    br.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).normalize()
    );
    g.add(br);
    tips.push(new THREE.Vector3(mx * 1.9, startY + Math.cos(tilt) * len, mz * 1.9));
  }
  return tips;
}

/* ---------- MAIN EXPORTED FACTORY ---------- */
export function createCornerSolderObject(desc, envState = null) {
  ensureShared();
  const g = new THREE.Group();
  const { w, d, h, roofH, isChateau, wallParams, roofParams } = desc;
  const wallMat = getWallMat(wallParams, [2, 2]);
  const roofMat = getRoofMat(roofParams, [2, 2]);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.56, d + 0.35), matPool.plinth);
  plinth.position.y = 0.28;
  g.add(plinth);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2 + 0.5;
  g.add(body);
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.46, 0.24, d + 0.46), matPool.trim);
  c2.position.y = h + 0.65;
  g.add(c2);
  const roof = isChateau
    ? buildFrenchPavilionRoof(w + 0.6, d + 0.6, roofH, roofMat, null)
    : buildHippedRoof(w + 0.85, d + 0.85, roofH, roofMat);
  roof.position.y = h + (isChateau ? 0.74 : 0.74 + roofH * 0.5);
  g.add(roof);
  g.position.set(desc.x, 0, desc.z);
  g.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return g;
}

export function createAssetObject(item, envState = null, mergeFlags = null) {
  ensureShared();
  const g = new THREE.Group();
  const p = item.params || {};
  const mf = mergeFlags || {};
  const isNight = envState?.lighting === "night";

  switch (item.kind) {
    case "chateau_wing":
    case "house": {
      const w = p.w || 12, d = p.d || 6.5, h = p.h || 7.2;
      const isChateau = item.kind === "chateau_wing";
      const wallMat = getWallMat(p, [Math.max(1, Math.round(w / 5)), Math.max(1, Math.round(h / 4))]);
      const roofMat = getRoofMat(p, [Math.max(2, Math.round(w / 3.5)), 2]);
      const extL = mf.left ? 0.08 : 0;
      const extR = mf.right ? 0.08 : 0;
      const bodyW = w + extL + extR;
      const bodyShiftX = (extR - extL) * 0.5;

      // Stepped limestone plinth base
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(bodyW + (mf.left && mf.right ? 0.02 : 0.36), 0.56, d + 0.45), matPool.plinth);
      plinth.position.set(bodyShiftX, 0.28, 0);
      g.add(plinth);
      const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(bodyW + (mf.left && mf.right ? 0.04 : 0.44), 0.14, d + 0.54), matPool.trim);
      plinthCap.position.set(bodyShiftX, 0.58, 0);
      g.add(plinthCap);

      // Main masonry body
      const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, h, d), wallMat);
      body.position.set(bodyShiftX, h / 2 + 0.5, 0);
      g.add(body);

      // Projecting central Avant-Corps bay on Château Wings
      const avantW = (isChateau && !mf.front) ? Math.min(4.2, w * 0.34) : 0;
      if (avantW > 0) {
        const avant = new THREE.Mesh(new THREE.BoxGeometry(avantW, h + 0.12, 0.42), wallMat);
        avant.position.set(0, h / 2 + 0.56, d / 2 + 0.18);
        g.add(avant);
        for (let r = 0; r < Math.floor(h / 0.52); r++) {
          for (const sx of [-1, 1]) {
            const q = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.46), matPool.trim);
            q.position.set(sx * (avantW / 2 - 0.04), 0.78 + r * 0.52, d / 2 + 0.2);
            g.add(q);
          }
        }
      }

      // Alternating corner quoins (omitted automatically on merged ends & turret sockets!) & floor belt
      if (p.stone !== "colombage") addQuoins(g, w, d, h, 0.52, mf);
      if (h > 5.6) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.14, 0.24, d + 0.28), matPool.trim);
        belt.position.set(bodyShiftX, h * 0.5 + 0.56, 0);
        g.add(belt);
      }

      // Molded corbelled cornice under eaves
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.2, 0.18, d + 0.36), matPool.trim);
      c1.position.set(bodyShiftX, h + 0.46, 0);
      g.add(c1);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.34, 0.24, d + 0.68), matPool.trim);
      c2.position.set(bodyShiftX, h + 0.65, 0);
      g.add(c2);

      // Authentic French Pavilion/Mansard Roof or Pitched Roof — seamless across merged wings!
      const rh = isChateau ? 4.35 : 3.35;
      const roof = isChateau
        ? buildFrenchPavilionRoof(w + (mf.left && mf.right ? 0.16 : 0.62), d + 0.78, rh, roofMat, mf)
        : buildPitchedRoof(w, d, rh, roofMat, p.stone === "schist" || p.stone === "granit_gris" || p.stone === "granit_rose", mf);
      roof.position.y = h + 0.74;
      g.add(roof);

      // Zinc gutters & downspouts only on unmerged exposed ends
      for (const sx of [-1, 1]) {
        if (sx === -1 && mf.left) continue;
        if (sx === 1 && mf.right) continue;
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, h + 0.2, 6), matPool.zinc);
        pipe.position.set(sx * (w / 2 + 0.12), h / 2 + 0.5, d / 2 + 0.12);
        g.add(pipe);
      }

      // Sculpted Renaissance Stone Dormers (Lucarnes)
      const dCols = Math.max(2, Math.floor(w / 3.5));
      for (let i = 0; i < dCols; i++) {
        const dx = -w / 2 + (w / (dCols + 1)) * (i + 1);
        for (const sgn of [-1, 1]) {
          addDormer(g, dx, h + 1.56, sgn * (d / 2 - 0.45), sgn, roofMat, isNight, isChateau);
        }
      }

      // Tall sculpted chimneys only on unmerged exposed sides
      const chX = isChateau ? w * 0.33 : w * 0.46;
      for (const sgn of [-1, 1]) {
        if (sgn === -1 && mf.left) continue;
        if (sgn === 1 && mf.right) continue;
        addChimney(g, sgn * chX, h + rh - 0.15, 0, wallMat);
      }

      // Recessed casement windows + louvered French shutters + Juliet balconies
      const rows = h > 5.8 ? 2 : 1;
      const cols = Math.max(3, Math.floor(w / 2.65));
      const shutterCol = (p.stone === "provence" || p.stone === "ochre") ? "#799b82" : (p.stone === "schist" ? "#6d7b85" : "#788fa0");
      addWindowGrid(g, w, d, h + 0.3, cols, rows, isNight, shutterCol, true, avantW);

      // Grand carved pediment entrance portal with stone steps (skip if blocked on front)
      if (!mf.front && mf.keepDoor !== false) {
        addEntrancePortal(g, d, isNight, avantW > 0 ? 0.38 : 0);
      }
      break;
    }

    case "turret": {
      const rad = p.rad || 2.3, h = p.h || 9.2;
      const wallMat = getWallMat(p, [3, 2]);
      const roofMat = getRoofMat(p, [4, 2]);

      // Battered stone skirt + molded plinth ring
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.02, rad * 1.16, 1.35, 28), matPool.plinth);
      skirt.position.y = 0.675;
      g.add(skirt);
      const skirtRing = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.06, rad * 1.06, 0.16, 28), matPool.trim);
      skirtRing.position.y = 1.36;
      g.add(skirtRing);

      // Cylindrical ashlar tower shaft
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.02, h - 1.1, 28), wallMat);
      cyl.position.y = 1.1 + (h - 1.1) / 2;
      g.add(cyl);

      // Horizontal carved stringcourse belt
      const mid = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.06, rad * 1.06, 0.22, 28), matPool.trim);
      mid.position.y = h * 0.5;
      g.add(mid);

      // Authentic Corbeled Machicolation Ring (16 stone brackets + recessed dark embrasure slots — matches turret_tuffeau_slate.webp!)
      const machBand = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.15, rad * 1.14, 0.72, 28), wallMat);
      machBand.position.y = h - 0.05;
      g.add(machBand);
      const corbelCount = 16;
      const corbGeo = new THREE.BoxGeometry(0.24, 0.55, 0.38);
      const slotGeo = new THREE.BoxGeometry(0.24, 0.28, 0.14);
      for (let i = 0; i < corbelCount; i++) {
        const ang = (i / corbelCount) * Math.PI * 2;
        const crb = new THREE.Mesh(corbGeo, matPool.trim);
        crb.position.set(Math.sin(ang) * (rad * 1.05), h - 0.54, Math.cos(ang) * (rad * 1.05));
        crb.rotation.y = ang;
        g.add(crb);
        const slot = new THREE.Mesh(slotGeo, matPool.darkRecess);
        slot.position.set(Math.sin(ang + Math.PI / corbelCount) * (rad * 1.15), h + 0.06, Math.cos(ang + Math.PI / corbelCount) * (rad * 1.15));
        slot.rotation.y = ang + Math.PI / corbelCount;
        g.add(slot);
      }
      const topCornice = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.24, rad * 1.16, 0.24, 28), matPool.trim);
      topCornice.position.y = h + 0.36;
      g.add(topCornice);

      // Flared bell-curve Poivrière conical slate roof + zinc ribs
      const bell = new THREE.Mesh(geoPool.bellCone, roofMat);
      bell.scale.set(rad * 1.06, 1.08, rad * 1.06);
      bell.position.y = h + 0.42;
      g.add(bell);

      // Tall gilded weathervane spire & fleur-de-lis finial
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.085, 2.2, 8), matPool.gold);
      spire.position.y = h + 7.05;
      g.add(spire);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), matPool.gold);
      ball.position.y = h + 6.45;
      g.add(ball);
      const vane = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.03), matPool.gold);
      vane.position.set(0.26, h + 7.55, 0);
      g.add(vane);
      const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), matPool.gold);
      crossArm.position.y = h + 7.18;
      g.add(crossArm);

      // Mullioned stone Renaissance windows + ground arched oak tower door
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2;
        const fx = Math.sin(ang) * (rad + 0.03);
        const fz = Math.cos(ang) * (rad + 0.03);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.62, 0.14), matPool.trim);
        fr.position.set(fx, h * 0.66, fz);
        fr.rotation.y = ang;
        g.add(fr);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 0.24), matPool.trim);
        sill.position.set(Math.sin(ang) * (rad + 0.08), h * 0.66 - 0.85, Math.cos(ang) * (rad + 0.08));
        sill.rotation.y = ang;
        g.add(sill);
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.3), isNight ? matPool.windowsNight : matPool.windowsDay);
        pane.position.set(Math.sin(ang) * (rad + 0.11), h * 0.66, Math.cos(ang) * (rad + 0.11));
        pane.rotation.y = ang;
        pane.userData.isWindow = true;
        g.add(pane);
        // Stone central mullion cross
        const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.32, 0.06), matPool.trim);
        mulV.position.set(Math.sin(ang) * (rad + 0.13), h * 0.66, Math.cos(ang) * (rad + 0.13));
        mulV.rotation.y = ang;
        g.add(mulV);
        const mulH = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.09, 0.06), matPool.trim);
        mulH.position.set(Math.sin(ang) * (rad + 0.13), h * 0.66 + 0.18, Math.cos(ang) * (rad + 0.13));
        mulH.rotation.y = ang;
        g.add(mulH);
      }
      // Small arched wooden entrance doorway at base
      const dFr = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.05, 0.22), matPool.trim);
      dFr.position.set(0, 1.12, rad + 0.02);
      g.add(dFr);
      const dDoor = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.82, 0.18), matPool.woodDark);
      dDoor.position.set(0, 1.0, rad + 0.09);
      g.add(dDoor);
      break;
    }

    case "orangerie":
    case "greenhouse": {
      // Belle Époque Sage-Green Cast-Iron & Limestone Conservatory (matches orangerie_sage.webp!)
      const w = p.w || 12, d = p.d || 5.5, h = p.h || 4.8;
      const frameMat = new THREE.MeshStandardMaterial({ color: p.frameColor || "#3c5442", roughness: 0.38, metalness: 0.56, envMapIntensity: 1.15 });
      const basePbr = getStonePBR("tuffeau", "#ebe2cc", "#cabfa6", 11, [3, 1]);
      const baseMat = new THREE.MeshStandardMaterial({ map: basePbr.map, bumpMap: basePbr.bumpMap, bumpScale: 0.12, roughness: 0.82 });

      // Molded cream limestone dado plinth wall + corner pilasters + 2 entry steps
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.42, 0.88, d + 0.42), baseMat);
      base.position.y = 0.44;
      g.add(base);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.14, d + 0.6), matPool.trim);
      sill.position.y = 0.92;
      g.add(sill);
      for (let s = 0; s < 2; s++) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(2.4 - s * 0.2, 0.18, 0.78 - s * 0.28), matPool.trim);
        st.position.set(0, 0.09 + s * 0.18, d / 2 + 0.52 - s * 0.14);
        g.add(st);
      }

      // Main glass walls
      const wallH = h - 0.98;
      const glassBox = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), matPool.glass);
      glassBox.position.y = 0.98 + wallH / 2;
      g.add(glassBox);

      // Gracefully curved Belle Époque Mansard-Domed Glass Roof (ExtrudeGeometry arch curve!)
      const roofH = d * 0.34;
      const archShape = new THREE.Shape();
      archShape.moveTo(-d / 2, 0);
      archShape.bezierCurveTo(-d / 2, roofH * 0.85, -d * 0.22, roofH, 0, roofH);
      archShape.bezierCurveTo(d * 0.22, roofH, d / 2, roofH * 0.85, d / 2, 0);
      archShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(archShape, { depth: w, bevelEnabled: false, curveSegments: 18 });
      roofGeo.translate(0, 0, -w / 2);
      roofGeo.rotateY(Math.PI / 2);
      const roofMesh = new THREE.Mesh(roofGeo, matPool.glass);
      roofMesh.position.y = h;
      g.add(roofMesh);

      // Ornate eaves cornice frame + purlin glazing bars
      for (const sgn of [-1, 1]) {
        const eaves = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.22, 0.22), frameMat);
        eaves.position.set(0, h, sgn * d / 2);
        g.add(eaves);
        const midBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.06), frameMat);
        midBar.position.set(0, 0.98 + wallH * 0.52, sgn * (d / 2 + 0.02));
        g.add(midBar);
        const roofPurlin = new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, 0.065), frameMat);
        roofPurlin.position.set(0, h + roofH * 0.68, sgn * d * 0.34);
        g.add(roofPurlin);
      }

      // Ornate filigree cast-iron roof cresting + spiked corner & ridge finials!
      const crestLen = w * 0.86;
      const ridgeBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.1, 0.09), frameMat);
      ridgeBar.position.y = h + roofH + 0.04;
      g.add(ridgeBar);
      const crestCount = Math.max(6, Math.floor(crestLen / 0.55));
      for (let i = 0; i <= crestCount; i++) {
        const cx = -crestLen / 2 + (crestLen / crestCount) * i;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.36, 6), frameMat);
        spike.position.set(cx, h + roofH + 0.24, 0);
        g.add(spike);
      }
      for (const sx of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.065, 0.85, 6), frameMat);
        fin.position.set(sx * (crestLen / 2 + 0.2), h + roofH + 0.42, 0);
        g.add(fin);
      }

      // Cast-iron vertical pilasters, arched fanlight transoms & curved roof ribs
      const ribCount = Math.max(5, Math.floor(w / 1.85));
      const bayW = w / ribCount;
      for (let i = 0; i <= ribCount; i++) {
        const x = -w / 2 + bayW * i;
        for (const sgn of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallH + 0.08, 0.14), frameMat);
          post.position.set(x, 0.98 + wallH / 2, sgn * d / 2);
          g.add(post);
          // Delicate arched fanlight transom inside every bay!
          if (i < ribCount) {
            const fan = new THREE.Mesh(new THREE.TorusGeometry(bayW * 0.44, 0.036, 6, 14, Math.PI), frameMat);
            fan.position.set(x + bayW * 0.5, h - bayW * 0.44 - 0.12, sgn * (d / 2 + 0.02));
            g.add(fan);
            const mull = new THREE.Mesh(new THREE.BoxGeometry(0.045, wallH, 0.05), frameMat);
            mull.position.set(x + bayW * 0.5, 0.98 + wallH / 2, sgn * (d / 2 + 0.01));
            g.add(mull);
          }
        }
        // Curved roof rib matching the mansard arch
        const rib = new THREE.Mesh(new THREE.TorusGeometry(d / 2, 0.065, 8, 22, Math.PI), frameMat);
        rib.position.set(x, h, 0);
        rib.rotation.y = Math.PI / 2;
        rib.scale.set(1, roofH / (d / 2), 1);
        g.add(rib);
      }
      // End-wall glasshouse pilasters
      for (const sx of [-1, 1]) {
        for (const sz of [-d * 0.25, 0, d * 0.25]) {
          const ep = new THREE.Mesh(new THREE.BoxGeometry(0.1, wallH, 0.1), frameMat);
          ep.position.set(sx * w / 2, 0.98 + wallH / 2, sz);
          g.add(ep);
        }
      }

      // Central green double French entry doors
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, wallH * 0.82, 0.16), frameMat);
      doorFrame.position.set(0, 0.98 + wallH * 0.41, d / 2 + 0.04);
      g.add(doorFrame);
      const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, wallH * 0.62, 0.18), matPool.glass);
      doorGlass.position.set(0, 0.98 + wallH * 0.46, d / 2 + 0.05);
      g.add(doorGlass);

      // Rich interior terracotta-potted orange trees & palms visible through the glass!
      const innerLeafMat = makeLeafCardMat("#3a6a38", "broad");
      const orangeMat = new THREE.MeshStandardMaterial({ color: "#e88a25", roughness: 0.36 });
      const nPots = Math.max(3, Math.floor(w / 2.2));
      for (let i = 0; i < nPots; i++) {
        const px = -w * 0.36 + (i / Math.max(1, nPots - 1)) * (w * 0.72);
        const pz = (i % 2 === 0 ? -1 : 1) * (d * 0.22);
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.56, 10), matPool.terracotta);
        pot.position.set(px, 0.52, pz);
        g.add(pot);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.15, 6), matPool.trunk);
        stem.position.set(px, 1.25, pz);
        g.add(stem);
        const cr = new THREE.Mesh(geoPool.leafFan, innerLeafMat);
        cr.scale.setScalar(0.88);
        cr.position.set(px, 2.05, pz);
        g.add(cr);
        for (let o = 0; o < 3; o++) {
          const oa = o * 2.1 + i;
          const fr = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), orangeMat);
          fr.position.set(px + Math.cos(oa) * 0.38, 1.95 + (o % 2) * 0.2, pz + Math.sin(oa) * 0.38);
          g.add(fr);
        }
      }

      const glow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.65, d * 0.75), new THREE.MeshBasicMaterial({ color: "#ffd88a", transparent: true, opacity: isNight ? 0.5 : 0.0 }));
      glow.position.y = 1.75;
      glow.userData.nightGlow = true;
      g.add(glow);
      break;
    }

    case "grange": {
      const w = p.w || 11, d = p.d || 6, h = p.h || 4.8;
      const wallMat = getWallMat(p, [2, 1]);
      const roofMat = getRoofMat(p, [3, 2]);
      const extL = mf.left ? 0.08 : 0;
      const extR = mf.right ? 0.08 : 0;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w + extL + extR, h, d), wallMat);
      body.position.set((extR - extL) * 0.5, h / 2, 0);
      g.add(body);
      if (p.stone !== "colombage") addQuoins(g, w, d, h, 0, mf);
      const roof = buildPitchedRoof(w, d, 3.4, roofMat, true, mf);
      roof.position.y = h;
      g.add(roof);
      // Arched stone carriage portal + oak double barn doors + iron strap hinges
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.75, 0.24), matPool.trim);
      frame.position.set(0, 1.88, d / 2 + 0.03);
      g.add(frame);
      const door = new THREE.Mesh(new THREE.BoxGeometry(3.35, 3.45, 0.16), matPool.wood);
      door.position.set(0, 1.72, d / 2 + 0.09);
      g.add(door);
      // Center seam + diagonal cross-braces + iron hinges
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.45, 0.18), matPool.woodDark);
      seam.position.set(0, 1.72, d / 2 + 0.1);
      g.add(seam);
      for (const hy of [0.85, 2.55]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.09, 0.2), matPool.iron);
        strap.position.set(0, hy, d / 2 + 0.1);
        g.add(strap);
      }
      // Hayloft dormer with hoist beam
      addDormer(g, 0, h + 1.15, d / 2 - 0.35, 1, roofMat, isNight, false);
      const hoist = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.95), matPool.woodDark);
      hoist.position.set(0, h + 2.05, d / 2 + 0.25);
      g.add(hoist);
      break;
    }

    case "preau": {
      const w = p.w || 6.5, d = p.d || 4.6, h = p.h || 3.6;
      const roofMat = getRoofMat(p, [3, 2]);
      const cols = w > 7.5 ? [-w / 2 + 0.35, 0, w / 2 - 0.35] : [-w / 2 + 0.35, w / 2 - 0.35];
      for (const px of cols) {
        for (const sz of [-1, 1]) {
          const pz = sz * (d / 2 - 0.35);
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), matPool.plinth);
          pier.position.set(px, 0.26, pz);
          g.add(pier);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.58), matPool.trim);
          cap.position.set(px, 0.54, pz);
          g.add(cap);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, h - 0.42, 0.28), matPool.wood);
          post.position.set(px, 0.55 + (h - 0.42) / 2, pz);
          g.add(post);
          // Paired diagonal oak knee braces
          for (const dir of [-1, 1]) {
            if (Math.abs(px + dir * 0.5) > w / 2 - 0.1) continue;
            const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.08, 0.14), matPool.woodDark);
            brace.position.set(px + dir * 0.36, h - 0.46, pz);
            brace.rotation.z = -dir * 0.72;
            g.add(brace);
          }
        }
      }
      for (const sz of [-1, 1]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.24, 0.24), matPool.woodDark);
        beam.position.set(0, h - 0.06, sz * (d / 2 - 0.35));
        g.add(beam);
      }
      const roof = buildPitchedRoof(w, d, 2.1, roofMat, false);
      roof.position.y = h;
      g.add(roof);
      break;
    }

    case "pigeonnier": {
      const rad = p.rad || 1.8, h = p.h || 6.5;
      const wallMat = getWallMat(p, [3, 2]);
      const roofMat = getRoofMat(p, [3, 2]);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.02, rad * 1.12, 0.85, 22), matPool.plinth);
      skirt.position.y = 0.425;
      g.add(skirt);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.04, h - 0.6, 22), wallMat);
      cyl.position.y = 0.6 + (h - 0.6) / 2;
      g.add(cyl);
      // Iconic projecting stone rat-ledge (randière)
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.24, rad * 1.16, 0.28, 22), matPool.trim);
      belt.position.y = h * 0.62;
      g.add(belt);
      const cornice = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.16, rad * 1.05, 0.28, 22), matPool.trim);
      cornice.position.y = h - 0.06;
      g.add(cornice);
      const bell = new THREE.Mesh(geoPool.bellCone, roofMat);
      bell.scale.set(rad * 0.98, 0.72, rad * 0.98);
      bell.position.y = h + 0.05;
      g.add(bell);
      // Pigeon flight-hole dormer + landing perch
      const luc = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.82, 0.85), matPool.trim);
      luc.position.set(0, h + 1.0, rad * 0.75);
      g.add(luc);
      const hole = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.1), matPool.darkRecess);
      hole.position.set(0, h + 0.98, rad * 0.75 + 0.4);
      g.add(hole);
      const perch = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.35), matPool.wood);
      perch.position.set(0, h + 0.68, rad * 0.75 + 0.5);
      g.add(perch);
      // Ground oak door
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.72, 0.16), matPool.woodDark);
      door.position.set(0, 0.88, rad + 0.04);
      g.add(door);
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.075, 1.25, 8), matPool.gold);
      finial.position.y = h + 4.35;
      g.add(finial);
      break;
    }

    case "chapel": {
      const wallPbr = getStonePBR("tuffeau", p.stoneColor || "#e8dbb8", "#c8bca3", 17, [2, 1]);
      const wallMat = new THREE.MeshStandardMaterial({ map: wallPbr.map, bumpMap: wallPbr.bumpMap, bumpScale: 0.13, roughness: 0.84 });
      const roofMat = getRoofMat({ roof: "slate", roofColor: p.roofColor || "#3d4654" });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.5, 10.2), matPool.plinth);
      plinth.position.y = 0.25;
      g.add(plinth);
      const nave = new THREE.Mesh(new THREE.BoxGeometry(6, 5.4, 9.8), wallMat);
      nave.position.y = 3.1;
      g.add(nave);
      // Stepped Gothic stone buttresses
      for (const sx of [-3.22, 3.22]) {
        for (const sz of [-3.6, -1.2, 1.2, 3.6]) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.4, 0.65), matPool.trim);
          b.position.set(sx, 2.2, sz);
          g.add(b);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.72), matPool.trim);
          cap.position.set(sx, 4.45, sz);
          cap.rotation.z = sx > 0 ? -0.35 : 0.35;
          g.add(cap);
        }
      }
      const roof = buildPitchedRoof(9.8, 6, 3.6, roofMat, true);
      roof.rotation.y = Math.PI / 2;
      roof.position.y = 5.8;
      g.add(roof);
      // Slender Gothic flèche bell-tower & gilded cross
      const flBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 1.4, 8), matPool.trim);
      flBase.position.set(0, 8.8, 2.6);
      g.add(flBase);
      const spire = new THREE.Mesh(geoPool.bellCone, roofMat);
      spire.scale.set(0.62, 0.88, 0.62);
      spire.position.set(0, 9.35, 2.6);
      g.add(spire);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.08), matPool.gold);
      crossV.position.set(0, 14.5, 2.6);
      g.add(crossV);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), matPool.gold);
      crossH.position.set(0, 14.75, 2.6);
      g.add(crossH);

      // Pointed portal surround + oak double door + stone rose window with wheel tracery
      const pFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 0.32), matPool.trim);
      pFrame.position.set(0, 1.8, 4.92);
      g.add(pFrame);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.85, 0.22), matPool.woodDark);
      door.position.set(0, 1.65, 5.02);
      g.add(door);
      const roseRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.12, 8, 20), matPool.trim);
      roseRing.position.set(0, 4.55, 4.96);
      g.add(roseRing);
      const rose = new THREE.Mesh(new THREE.CircleGeometry(0.78, 20), isNight ? matPool.windowsNight : matPool.windowsDay);
      rose.position.set(0, 4.55, 4.98);
      rose.userData.isWindow = true;
      g.add(rose);
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.07, 0.06), matPool.trim);
        sp.position.set(0, 4.55, 5.02);
        sp.rotation.z = (i * Math.PI) / 4;
        g.add(sp);
      }
      break;
    }

    case "wall": {
      const w = p.w || 6, h = p.h || 1.9, d = p.d || 0.45;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), getWallMat(p, [2, 1]));
      wall.position.y = h / 2;
      g.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.22, d + 0.2), matPool.trim);
      cap.position.y = h + 0.09;
      g.add(cap);
      const wallSnow = makeSnowMesh(new THREE.BoxGeometry(w + 0.14, 0.10, d + 0.18));
      wallSnow.position.y = h + 0.24;
      g.add(wallSnow);
      // End stone pilasters
      for (const sx of [-w / 2, w / 2]) {
        const end = new THREE.Mesh(new THREE.BoxGeometry(0.56, h + 0.34, d + 0.22), matPool.trim);
        end.position.set(sx, (h + 0.34) / 2, 0);
        g.add(end);
      }
      break;
    }

    case "balustrade": {
      const w = p.w || 5;
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#ede2c8", roughness: 0.74 });
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.36), stMat);
      railTop.position.y = 1.06;
      g.add(railTop);
      const balSnow = makeSnowMesh(new THREE.BoxGeometry(w - 0.04, 0.09, 0.32));
      balSnow.position.y = 1.18;
      g.add(balSnow);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, 0.38), stMat);
      railBot.position.y = 0.09;
      g.add(railBot);
      for (const sx of [-w / 2 + 0.22, w / 2 - 0.22]) {
        const newel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.18, 0.42), stMat);
        newel.position.set(sx, 0.59, 0);
        g.add(newel);
      }
      const cnt = Math.max(4, Math.floor((w - 0.9) / 0.46));
      for (let i = 0; i < cnt; i++) {
        const bx = -(w - 1.1) / 2 + (i / Math.max(1, cnt - 1)) * (w - 1.1);
        const bal = new THREE.Mesh(geoPool.baluster, stMat);
        bal.position.set(bx, 0.16, 0);
        g.add(bal);
      }
      break;
    }

    case "gate": {
      const w = p.w || 7;
      for (const sgn of [-1, 1]) {
        const px = sgn * (w / 2 + 0.6);
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.62, 1.28), matPool.plinth);
        base.position.set(px, 0.31, 0);
        g.add(base);
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.02, 3.3, 1.02), matPool.trim);
        pillar.position.set(px, 2.25, 0);
        g.add(pillar);
        // Rusticated stone bands on piers
        for (let b = 0; b < 4; b++) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.12), matPool.trimWarm);
          band.position.set(px, 1.0 + b * 0.72, 0);
          g.add(band);
        }
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 1.28), matPool.trim);
        cap.position.set(px, 3.98, 0);
        g.add(cap);
        const urn = new THREE.Mesh(geoPool.urn, matPool.trim);
        urn.scale.setScalar(0.92);
        urn.position.set(px, 4.1, 0);
        g.add(urn);
      }
      // Solid lower wrought-iron kick panel
      const kick = new THREE.Mesh(new THREE.BoxGeometry(w, 0.62, 0.06), matPool.iron);
      kick.position.y = 0.36;
      g.add(kick);
      const bars = Math.floor(w / 0.34);
      for (let i = 0; i <= bars; i++) {
        const x = -w / 2 + (w / bars) * i;
        const archH = 2.85 + Math.cos((x / (w / 2)) * (Math.PI / 2)) * 0.85;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, archH, 6), matPool.iron);
        bar.position.set(x, archH / 2, 0);
        g.add(bar);
        if (p.gold) {
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.3, 6), matPool.gold);
          tip.position.set(x, archH + 0.14, 0);
          g.add(tip);
        }
      }
      // Curved top iron arch & decorative scroll rings + royal gilded crest medallion
      const archRing = new THREE.Mesh(new THREE.TorusGeometry(w * 0.5, 0.055, 6, 26, Math.PI), p.gold ? matPool.gold : matPool.iron);
      archRing.scale.set(1, 0.26, 1);
      archRing.position.y = 2.75;
      g.add(archRing);
      for (let rx = -w / 2 + 0.45; rx <= w / 2 - 0.45; rx += 0.65) {
        const sc = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 6, 10), p.gold ? matPool.gold : matPool.iron);
        sc.position.set(rx, 0.86, 0);
        g.add(sc);
      }
      if (p.gold) {
        const crest = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.065, 8, 16), matPool.gold);
        crest.position.set(0, 3.88, 0);
        g.add(crest);
        const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), matPool.gold);
        sunOrb.position.set(0, 3.88, 0);
        g.add(sunOrb);
      }
      const cross = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.08), matPool.iron);
      cross.position.y = 2.45;
      g.add(cross);
      const cross2 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.08), p.gold ? matPool.gold : matPool.iron);
      cross2.position.y = 0.68;
      g.add(cross2);
      break;
    }

    case "staircase": {
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#efe5ce", roughness: 0.76 });
      // Grand stone steps with bullnose treads
      for (let i = 0; i < 6; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 3.6 - i * 0.46), stMat);
        step.position.set(0, 0.14 + i * 0.28, -i * 0.23);
        g.add(step);
      }
      // Sculpted ramped balustrade cheek walls with pear-shaped balusters & urn newels!
      for (const sx of [-2.52, 2.52]) {
        const baseWall = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.9, 3.5), stMat);
        baseWall.position.set(sx, 0.45, -0.42);
        g.add(baseWall);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 3.7), stMat);
        rail.position.set(sx, 1.56, -0.45);
        rail.rotation.x = 0.34;
        g.add(rail);
        for (let b = 0; b < 5; b++) {
          const bal = new THREE.Mesh(geoPool.baluster, stMat);
          bal.position.set(sx, 0.48 + b * 0.22, 1.05 - b * 0.68);
          g.add(bal);
        }
        // Bottom newel pedestal + Medici urn
        const newel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.18, 0.62), stMat);
        newel.position.set(sx, 0.59, 1.65);
        g.add(newel);
        const urn = new THREE.Mesh(geoPool.urn, stMat);
        urn.scale.setScalar(0.68);
        urn.position.set(sx, 1.18, 1.65);
        g.add(urn);
      }
      break;
    }

    /* ---------- BOTANICAL TREES (GNARLED BRANCHING TRUNKS + LAYERED ALPHA-CUTOUT LEAF FANS!) ---------- */
    case "tree": {
      const shape = p.shape || "round";
      const h = p.h || 7.2, r = p.r || 3.0;
      const leafHex = p.leaf || "#4f773b";
      const autHex = p.autumn || "#c4842f";
      const isEG = ["cypress", "cedar", "spruce", "pine", "pine_umbrella", "evergreen_round", "olive", "blossom_eg", "citrus_pot", "topiary_pot"].includes(shape);
      const trunkMat = shape === "birch" ? matPool.birchTrunk : matPool.trunk;
      const rnd = seededRand(p.seed || 7);

      if (shape === "citrus_pot" || shape === "topiary_pot") {
        addContactAO(g, 0.8);
        const boxMat = new THREE.MeshStandardMaterial({ color: "#f4efe4", roughness: 0.62 });
        const trimBoxMat = new THREE.MeshStandardMaterial({ color: "#e5decb", roughness: 0.7 });
        // Paneled Versailles Caisse wooden planter box
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.88, 0.96), boxMat);
        box.position.y = 0.48;
        g.add(box);
        const rimBot = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.1, 1.04), trimBoxMat);
        rimBot.position.y = 0.08;
        g.add(rimBot);
        const rimTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 1.06), boxMat);
        rimTop.position.y = 0.92;
        g.add(rimTop);
        const soil = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.84), matPool.soil);
        soil.position.y = 0.93;
        g.add(soil);
        for (const sx of [-0.47, 0.47]) {
          for (const sz of [-0.47, 0.47]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.02, 0.11), boxMat);
            post.position.set(sx, 0.51, sz);
            g.add(post);
            const fin = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), boxMat);
            fin.position.set(sx, 1.06, sz);
            g.add(fin);
          }
        }
        // Woody stem + forked twigs
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.25, 8), trunkMat);
        trunk.position.y = 1.48;
        g.add(trunk);

        // Deep shaded inner core + 10 layered botanical leaf-cluster fans (ZERO blobby smooth spheres!)
        const coreCol = new THREE.Color(leafHex).multiplyScalar(0.82);
        const core = new THREE.Mesh(geoPool.leafCluster, makeLeafMat(`#${coreCol.getHexString()}`, 0.72));
        core.scale.setScalar(r * 0.52);
        core.position.y = 2.18;
        tagFoliage(core, `#${coreCol.getHexString()}`, autHex, true, null);
        g.add(core);

        const cardMat = makeLeafCardMat(leafHex, "broad");
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 + rnd() * 0.3;
          const elev = k < 4 ? 1.98 : (k < 8 ? 2.28 : 2.48);
          const dist = k < 8 ? r * 0.45 : r * 0.18;
          const lf = new THREE.Mesh(geoPool.leafFan, cardMat);
          lf.scale.setScalar(r * (0.48 + rnd() * 0.14));
          lf.position.set(Math.cos(a) * dist, elev, Math.sin(a) * dist);
          lf.rotation.set(rnd() * 0.5, a, rnd() * 0.4);
          tagFoliage(lf, leafHex, autHex, true, null);
          g.add(lf);
        }
        if (shape === "citrus_pot" && p.bloom) {
          const fruitMat = new THREE.MeshStandardMaterial({ color: p.bloom, roughness: 0.32, envMapIntensity: 1.0 });
          for (let f = 0; f < 12; f++) {
            const ang = (f / 12) * Math.PI * 2 + 0.2;
            const fr = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 8), fruitMat);
            fr.position.set(Math.cos(ang) * r * 0.76, 1.92 + (f % 3) * 0.22, Math.sin(ang) * r * 0.76);
            g.add(fr);
          }
        }
        break;
      }

      addContactAO(g, r * 0.95);

      if (shape === "cypress" || shape === "poplar") {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.08, r * 0.16, h * 0.3, 8), trunkMat);
        trunk.position.y = h * 0.15;
        g.add(trunk);
        // Sculpted inner spire + 14 layered vertical conifer needle-tuft whorls!
        const innerCol = new THREE.Color(leafHex).multiplyScalar(0.84);
        const core = new THREE.Mesh(geoPool.cypress, makeLeafMat(`#${innerCol.getHexString()}`, 0.84));
        core.scale.set(r * 0.68, h / 7.3, r * 0.68);
        core.position.y = 0.68;
        tagFoliage(core, `#${innerCol.getHexString()}`, autHex, isEG);
        g.add(core);
        const needleMat = makeLeafCardMat(leafHex, shape === "cypress" ? "needle" : "broad");
        for (let t = 0; t < 12; t++) {
          const ty = 0.14 + (t / 11) * 0.78;
          const profile = Math.sin(ty * Math.PI) * (1 - ty * 0.32);
          const sc = Math.max(0.28, r * profile * 0.95);
          const lf = new THREE.Mesh(geoPool.leafFan, needleMat);
          lf.scale.set(sc, sc * 1.15, sc);
          lf.position.set((rnd() - 0.5) * r * 0.18, h * ty + 0.5, (rnd() - 0.5) * r * 0.18);
          lf.rotation.y = t * 1.1;
          tagFoliage(lf, leafHex, autHex, isEG);
          g.add(lf);
        }
      } else if (shape === "spruce") {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.06, r * 0.18, h * 0.85, 9), trunkMat);
        trunk.position.y = h * 0.42;
        g.add(trunk);
        const needleMat = makeLeafCardMat(leafHex, "needle");
        const darkMat = makeLeafCardMat(`#${new THREE.Color(leafHex).multiplyScalar(0.82).getHexString()}`, "needle");
        for (let tier = 0; tier < 6; tier++) {
          const frac = tier / 5;
          const y = h * (0.22 + frac * 0.7);
          const tr = r * (1.02 - frac * 0.72);
          const fans = Math.max(3, 7 - tier);
          for (let f = 0; f < fans; f++) {
            const a = (f / fans) * Math.PI * 2 + tier * 0.65;
            const lf = new THREE.Mesh(geoPool.leafFan, tier % 2 === 0 ? needleMat : darkMat);
            lf.scale.set(tr * 0.65, tr * 0.36, tr * 0.65);
            lf.position.set(Math.cos(a) * tr * 0.42, y, Math.sin(a) * tr * 0.42);
            lf.rotation.y = a;
            tagFoliage(lf, leafHex, autHex, isEG);
            g.add(lf);
          }
        }
      } else if (shape === "cedar" || shape === "pine_umbrella" || shape === "umbrella") {
        const trunkH = shape === "pine_umbrella" ? h * 0.72 : h * 0.56;
        const flare = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.24, 0.9, 9), trunkMat);
        flare.position.y = 0.45;
        g.add(flare);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.075, r * 0.14, trunkH, 10), trunkMat);
        trunk.position.y = trunkH / 2 + 0.1;
        g.add(trunk);
        // Forked upper boughs supporting wide flat botanical needle plates
        const plateDefs = [
          [0, 0.88, 1.0, 0.3],
          [0.44, 0.76, 0.72, 0.24],
          [-0.44, 0.74, 0.72, 0.24],
          [0.12, 0.78, 0.68, 0.24],
          [-0.18, 0.82, 0.65, 0.24],
        ];
        const needleMat = makeLeafCardMat(leafHex, "needle");
        const sunCol = new THREE.Color(leafHex).multiplyScalar(1.12);
        const sunMat = makeLeafCardMat(`#${sunCol.getHexString()}`, "needle");
        for (let i = 0; i < plateDefs.length; i++) {
          const [ox, hy, sc, flat] = plateDefs[i];
          const oz = (i === 3 ? 0.38 : (i === 4 ? -0.38 : (rnd() - 0.5) * 0.25));
          const bough = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.032, r * 0.065, r * 0.75, 6), trunkMat);
          bough.position.set(ox * r * 0.55, h * hy - 0.55, oz * r * 0.55);
          bough.rotation.set(oz * 0.75, 0, -ox * 0.75);
          g.add(bough);
          for (let sub = 0; sub < 3; sub++) {
            const sa = sub * 2.1 + i;
            const lf = new THREE.Mesh(geoPool.leafFan, sub === 0 ? sunMat : needleMat);
            lf.scale.set(r * sc * 0.72, r * flat * 1.15, r * sc * 0.72);
            lf.position.set(ox * r + Math.cos(sa) * r * 0.25, h * hy + (sub === 0 ? 0.18 : 0), oz * r + Math.sin(sa) * r * 0.25);
            lf.rotation.y = sa;
            tagFoliage(lf, sub === 0 ? `#${sunCol.getHexString()}` : leafHex, autHex, isEG);
            g.add(lf);
          }
        }
      } else if (shape === "willow") {
        // Gnarled trunk + arching boughs + 18 cascading alpha-cutout weeping willow leaf curtains!
        addBranchingTrunk(g, trunkMat, h * 0.92, r, rnd, 5);
        const crownMat = makeLeafCardMat(leafHex, "broad");
        const curtainMat = makeLeafCardMat(leafHex, "willow");
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const lf = new THREE.Mesh(geoPool.leafFan, crownMat);
          lf.scale.set(r * 0.62, r * 0.44, r * 0.62);
          lf.position.set(Math.cos(a) * r * 0.42, h * 0.72 + (k % 2) * 0.25, Math.sin(a) * r * 0.42);
          tagFoliage(lf, leafHex, autHex, false);
          g.add(lf);
        }
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2 + rnd() * 0.16;
          const dist = r * (0.64 + rnd() * 0.26);
          const curt = new THREE.Mesh(geoPool.willowCurtain, curtainMat);
          const ch = h * (0.22 + rnd() * 0.08);
          curt.scale.set(r * 0.36, ch, r * 0.36);
          curt.position.set(Math.cos(a) * dist, h * 0.45, Math.sin(a) * dist);
          curt.rotation.y = a;
          tagFoliage(curt, leafHex, autHex, false);
          g.add(curt);
        }
      } else {
        // Signature French Estate Broadleaf Tree (matches tree_52.webp & sheet_32!):
        // Gnarled roots + branching limbs + subtle deep inner shadow core + 24 layered alpha-cutout botanical leaf fans!
        const tips = addBranchingTrunk(g, trunkMat, h, r, rnd, 5);
        const shadeCol = new THREE.Color(leafHex).multiplyScalar(0.76);
        const midCol = new THREE.Color(leafHex);
        const sunCol = new THREE.Color(leafHex).multiplyScalar(1.16);

        // Subtle inner core for solid silhouette & rich ambient occlusion inside the crown
        const coreMat = makeLeafMat(`#${shadeCol.getHexString()}`, 0.9);
        for (let c = 0; c < 3; c++) {
          const ca = (c / 3) * Math.PI * 2;
          const core = new THREE.Mesh(geoPool.leafCluster, coreMat);
          core.scale.set(r * 0.44, r * 0.34, r * 0.44);
          core.position.set(Math.cos(ca) * r * 0.24, h * 0.66 + c * 0.14, Math.sin(ca) * r * 0.24);
          tagFoliage(core, `#${shadeCol.getHexString()}`, autHex, isEG, p.bloom);
          g.add(core);
        }

        const shadeCardMat = makeLeafCardMat(`#${shadeCol.getHexString()}`, "broad");
        const midCardMat = makeLeafCardMat(`#${midCol.getHexString()}`, "broad");
        const sunCardMat = makeLeafCardMat(`#${sunCol.getHexString()}`, "broad");

        // Place leaf clusters around each bough tip + upper crown dome
        const clusterCount = 24;
        for (let i = 0; i < clusterCount; i++) {
          const tip = tips[i % tips.length];
          const isTop = i >= 16;
          const ang = (i / clusterCount) * Math.PI * 2 + rnd() * 0.55;
          const spread = isTop ? r * (0.14 + rnd() * 0.28) : r * (0.28 + rnd() * 0.44);
          const cx = (isTop ? 0 : tip.x * 0.45) + Math.cos(ang) * spread;
          const cy = isTop ? h * (0.8 + rnd() * 0.14) : h * (0.56 + rnd() * 0.22);
          const cz = (isTop ? 0 : tip.z * 0.45) + Math.sin(ang) * spread;
          const sc = r * (0.42 + rnd() * 0.22);

          const mat = isTop ? sunCardMat : (i % 3 === 0 ? shadeCardMat : midCardMat);
          const colHex = isTop ? `#${sunCol.getHexString()}` : (i % 3 === 0 ? `#${shadeCol.getHexString()}` : `#${midCol.getHexString()}`);

          const lf = new THREE.Mesh(geoPool.leafFan, mat);
          lf.scale.set(sc * (1 + rnd() * 0.18), sc * (0.84 + rnd() * 0.16), sc);
          lf.position.set(cx, cy, cz);
          lf.rotation.set((rnd() - 0.5) * 0.45, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.45);
          tagFoliage(lf, colHex, autHex, isEG, p.bloom);
          g.add(lf);
        }

        // Delicate scattered blossoms for flowering trees (Magnolia, Cherry, Horse Chestnut, Judas tree, Paulownia)
        if (p.bloom) {
          const blMat = makeLeafCardMat(p.bloom, "broad");
          for (let b = 0; b < 9; b++) {
            const ba = (b / 9) * Math.PI * 2 + rnd() * 0.3;
            const br = r * (0.42 + rnd() * 0.32);
            const bl = new THREE.Mesh(geoPool.leafFan, blMat);
            bl.scale.setScalar(r * 0.26);
            bl.position.set(Math.cos(ba) * br, h * (0.64 + rnd() * 0.24), Math.sin(ba) * br);
            bl.rotation.set(rnd() * 0.6, ba, rnd() * 0.6);
            g.add(bl);
          }
        }
      }
      g.userData.sway = true;
      g.userData.swayPhase = Math.random() * Math.PI * 2;
      break;
    }

    /* ---------- BOTANICAL PLANTS, TOPIARIES, HEDGES & POTAGER ---------- */
    case "plant": {
      const t = p.ptype || "flower_bush";
      const h = p.h || 1.0;
      const sc = p.scale || 1;
      const baseMat = makeLeafMat(p.base || "#3b6637", 0.84);
      const cardMat = makeLeafCardMat(p.base || "#3b6637", "broad");

      if (t === "box_ball") {
        const s = new THREE.Mesh(geoPool.leafCluster, baseMat);
        s.scale.setScalar(h * 0.54);
        s.position.y = h * 0.52;
        tagFoliage(s, p.base, p.base, true);
        g.add(s);
        for (let k = 0; k < 4; k++) {
          const lf = new THREE.Mesh(geoPool.leafFan, cardMat);
          lf.scale.setScalar(h * 0.44);
          const a = (k / 4) * Math.PI * 2;
          lf.position.set(Math.cos(a) * h * 0.22, h * 0.54, Math.sin(a) * h * 0.22);
          lf.rotation.y = a;
          tagFoliage(lf, p.base, p.base, true);
          g.add(lf);
        }
      } else if (t === "box_spiral") {
        // Authentic carved helical spiral topiary!
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, h * 0.9, 6), matPool.trunk);
        stem.position.y = h * 0.45;
        g.add(stem);
        for (let k = 0; k < 14; k++) {
          const frac = k / 13;
          const ang = frac * Math.PI * 5.2;
          const rad = (1 - frac * 0.72) * h * 0.28;
          const puff = new THREE.Mesh(geoPool.leafCluster, baseMat);
          puff.scale.setScalar(h * (0.14 - frac * 0.06));
          puff.position.set(Math.cos(ang) * rad, 0.18 + frac * (h - 0.24), Math.sin(ang) * rad);
          tagFoliage(puff, p.base, p.base, true);
          g.add(puff);
        }
      } else if (t === "box_cone") {
        const c = new THREE.Mesh(new THREE.ConeGeometry(h * 0.34, h, 14), baseMat);
        c.position.y = h / 2;
        tagFoliage(c, p.base, p.base, true);
        g.add(c);
        for (let k = 0; k < 5; k++) {
          const frac = k / 5;
          const lf = new THREE.Mesh(geoPool.leafFan, cardMat);
          lf.scale.setScalar(h * (0.34 - frac * 0.2));
          lf.position.y = h * (0.18 + frac * 0.65);
          lf.rotation.y = k * 1.2;
          tagFoliage(lf, p.base, p.base, true);
          g.add(lf);
        }
      } else if (t === "hedge") {
        const len = 4.0 * sc;
        const b = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.88), baseMat);
        b.position.y = h / 2;
        tagFoliage(b, p.base, p.flower, p.base === p.flower);
        g.add(b);
        // Protruding botanical leaf tufts along hedge crest for organic silhouette
        const tufts = Math.max(4, Math.round(len * 1.4));
        for (let i = 0; i < tufts; i++) {
          const tx = -len * 0.44 + (i / (tufts - 1)) * (len * 0.88);
          const lf = new THREE.Mesh(geoPool.leafFan, cardMat);
          lf.scale.set(0.55, Math.min(0.65, h * 0.45), 0.55);
          lf.position.set(tx, h * 0.72, (i % 2 ? 0.14 : -0.14));
          lf.rotation.y = i * 0.9;
          tagFoliage(lf, p.base, p.flower, p.base === p.flower);
          g.add(lf);
        }
      } else if (t === "potager_bed") {
        // Raised French oak potager square with corner posts, furrowed soil & leafy crops
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.38, 2.9), matPool.wood);
        frame.position.y = 0.19;
        g.add(frame);
        for (const sx of [-1.42, 1.42]) {
          for (const sz of [-1.42, 1.42]) {
            const corner = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.16), matPool.woodDark);
            corner.position.set(sx, 0.23, sz);
            g.add(corner);
          }
        }
        const soil = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.4, 2.58), matPool.soil);
        soil.position.y = 0.2;
        g.add(soil);
        const vegMat = makeLeafCardMat(p.flower || "#6c9e47", "broad");
        const isTomato = (p.flower || "").toLowerCase().includes("c93f");
        const isSquash = (p.flower || "").toLowerCase().includes("db7a");
        const fruitMat = new THREE.MeshStandardMaterial({ color: p.flower || "#c93f32", roughness: 0.42 });
        const leafGreenMat = makeLeafCardMat("#4e7c38", "broad");
        for (let r = -0.82; r <= 0.82; r += 0.82) {
          for (let c = -0.82; c <= 0.82; c += 0.82) {
            const veg = new THREE.Mesh(geoPool.leafFan, (isTomato || isSquash) ? leafGreenMat : vegMat);
            veg.scale.setScalar(0.32);
            veg.position.set(r, 0.54, c);
            veg.rotation.y = r + c;
            g.add(veg);
            if (isTomato) {
              const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.95, 5), matPool.woodDark);
              stake.position.set(r, 0.78, c);
              g.add(stake);
              const tom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), fruitMat);
              tom.position.set(r + 0.12, 0.65, c + 0.08);
              g.add(tom);
            } else if (isSquash) {
              const sq = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), fruitMat);
              sq.scale.set(1.15, 0.78, 1.15);
              sq.position.set(r + 0.14, 0.46, c + 0.1);
              g.add(sq);
            }
          }
        }
      } else if (t === "lily_pad") {
        const flMat = new THREE.MeshStandardMaterial({ color: p.flower || "#ee9cb6", roughness: 0.55 });
        for (let i = 0; i < 6; i++) {
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.035, 16, 1, false, 0, Math.PI * 1.85), baseMat);
          pad.position.set((i - 2.5) * 0.54, 0.04, (i % 2 ? 0.36 : -0.36));
          pad.rotation.y = i * 1.2;
          g.add(pad);
          if (i % 2 === 0) {
            for (let pet = 0; pet < 5; pet++) {
              const pa = (pet / 5) * Math.PI * 2;
              const petal = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 5), flMat);
              petal.position.set(pad.position.x + Math.cos(pa) * 0.07, 0.11, pad.position.z + Math.sin(pa) * 0.07);
              petal.rotation.z = -Math.cos(pa) * 0.55;
              petal.rotation.x = Math.sin(pa) * 0.55;
              g.add(petal);
            }
          }
        }
      } else if (t === "pot_flower") {
        const pot = new THREE.Mesh(geoPool.urn, matPool.terracotta);
        pot.scale.setScalar(0.78);
        g.add(pot);
        const fol = new THREE.Mesh(geoPool.leafFan, cardMat);
        fol.scale.setScalar(0.45);
        fol.position.y = 0.85;
        g.add(fol);
        const flMat = new THREE.MeshStandardMaterial({ color: p.flower || "#d4424c", roughness: 0.65 });
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          const bl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), flMat);
          bl.position.set(Math.cos(a) * 0.22, 0.96 + (k % 2) * 0.08, Math.sin(a) * 0.22);
          g.add(bl);
        }
      } else if (t === "lavender" || t === "lavender_row") {
        const cnt = t === "lavender_row" ? 4 : 1;
        const flMat = new THREE.MeshStandardMaterial({ color: p.flower || "#7d64b8", roughness: 0.78 });
        for (let i = 0; i < cnt; i++) {
          const bx = cnt === 1 ? 0 : (i - 1.5) * 0.96;
          const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * sc, 0.48 * sc, 0.12, 10), matPool.soil);
          mound.position.set(bx, 0.06, 0);
          g.add(mound);
          const tuft = new THREE.Mesh(geoPool.leafFan, cardMat);
          tuft.scale.set(0.54 * sc, 0.38 * sc, 0.54 * sc);
          tuft.position.set(bx, 0.28 * sc, 0);
          g.add(tuft);
          for (let s = 0; s < 9; s++) {
            const sa = (s / 9) * Math.PI * 2;
            const sd = (0.1 + (s % 3) * 0.11) * sc;
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055 * sc, 0.34 * sc, 6), flMat);
            spike.position.set(bx + Math.cos(sa) * sd, 0.58 * sc, Math.sin(sa) * sd);
            spike.rotation.z = -Math.cos(sa) * 0.22;
            spike.rotation.x = Math.sin(sa) * 0.22;
            g.add(spike);
          }
        }
      } else {
        // Lush multi-layered flowering garden bed (Roses, Hydrangeas, Peonies, Iris, Delphinium)
        const soilMound = new THREE.Mesh(new THREE.CylinderGeometry(0.62 * sc, 0.72 * sc, 0.12, 12), matPool.soil);
        soilMound.position.y = 0.06;
        g.add(soilMound);
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          const lf = new THREE.Mesh(geoPool.leafFan, cardMat);
          lf.scale.set(0.58 * sc, 0.48 * sc, 0.58 * sc);
          lf.position.set(Math.cos(a) * 0.2 * sc, 0.42 * sc, Math.sin(a) * 0.2 * sc);
          lf.rotation.y = a;
          tagFoliage(lf, p.base, "#a8823c", false);
          g.add(lf);
        }
        const fMat = new THREE.MeshStandardMaterial({ color: p.flower || "#e88da4", roughness: 0.65 });
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          const rad = (i < 6 ? 0.38 : 0.16) * sc;
          const fl = new THREE.Mesh(geoPool.leafCluster, fMat);
          fl.scale.setScalar((0.12 + (i % 2) * 0.035) * sc);
          fl.position.set(Math.cos(a) * rad, (i < 6 ? 0.58 : 0.74) * sc, Math.sin(a) * rad);
          g.add(fl);
        }
      }
      break;
    }

    case "rock": {
      const rnd = seededRand(p.seed || 7);
      const baseColor = new THREE.Color(p.color || "#8a8f96");
      const accentColor = new THREE.Color(p.accent || "#5e6268");
      const rockMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: p.rough ?? 0.88,
        metalness: 0.04,
        flatShading: true,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        roughness: 0.94,
        metalness: 0.02,
        flatShading: true,
      });

      const makeMineralMesh = (rx, ry, rz, detail = 1, mat = rockMat, flatTop = false) => {
        const geo = new THREE.IcosahedronGeometry(1, detail);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
          const n = 0.82 + 0.34 * (0.5 + 0.5 * Math.sin(vx * 3.1 + vz * 2.7 + (p.seed || 3)) * Math.cos(vy * 2.9 - vx * 1.9));
          let ny = vy * ry * n;
          if (flatTop && vy > 0.35) ny = ry * (0.48 + (vy - 0.35) * 0.22);
          if (vy < -0.55) ny *= 0.65;
          pos.setXYZ(i, vx * rx * n, ny, vz * rz * n);
        }
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = true;
        m.receiveShadow = true;
        return m;
      };

      const sh = p.shape || "boulder";
      if (sh === "boulder") {
        const main = makeMineralMesh(1.15, 0.92, 1.0, 1, rockMat);
        main.position.y = 0.42;
        g.add(main);
        if (p.mossy) {
          const cap = makeMineralMesh(0.88, 0.26, 0.78, 1, accentMat, true);
          cap.position.y = 0.96;
          g.add(cap);
        }
      } else if (sh === "flat_slab") {
        const slab = makeMineralMesh(1.75, 0.42, 1.25, 1, rockMat, true);
        slab.position.y = 0.16;
        g.add(slab);
        const slab2 = makeMineralMesh(0.92, 0.28, 0.75, 1, p.mossy ? accentMat : rockMat, true);
        slab2.position.set(0.75, 0.2, 0.55);
        slab2.rotation.y = 0.6;
        g.add(slab2);
      } else if (sh === "standing") {
        const spire = makeMineralMesh(0.72, 1.95, 0.62, 1, rockMat);
        spire.position.y = 1.25;
        spire.rotation.z = (rnd() - 0.5) * 0.14;
        g.add(spire);
        const foot = makeMineralMesh(0.65, 0.48, 0.58, 0, p.mossy ? accentMat : rockMat);
        foot.position.set(0.52, 0.25, 0.22);
        g.add(foot);
      } else if (sh === "cluster") {
        const specs = [
          [0, 0.52, 0, 1.15, 0.95, 0.92],
          [0.95, 0.34, 0.52, 0.78, 0.62, 0.68],
          [-0.82, 0.28, 0.45, 0.68, 0.54, 0.62],
          [0.25, 0.22, -0.78, 0.62, 0.42, 0.55],
        ];
        specs.forEach(([sx, sy, sz, rx, ry, rz], idx) => {
          const m = makeMineralMesh(rx, ry, rz, 1, idx === 0 || !p.mossy ? rockMat : accentMat);
          m.position.set(sx, sy, sz);
          m.rotation.y = rnd() * Math.PI * 2;
          g.add(m);
        });
      } else if (sh === "rockery") {
        const base = makeMineralMesh(1.85, 0.34, 1.45, 1, accentMat, true);
        base.position.y = 0.08;
        g.add(base);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + rnd() * 0.4;
          const dist = 0.35 + rnd() * 1.05;
          const s = 0.28 + rnd() * 0.42;
          const rMesh = makeMineralMesh(s * 1.2, s * 0.75, s, 0, i % 3 === 0 && p.mossy ? accentMat : rockMat);
          rMesh.position.set(Math.cos(ang) * dist, s * 0.42 + 0.14, Math.sin(ang) * dist);
          rMesh.rotation.y = rnd() * Math.PI;
          g.add(rMesh);
        }
      } else {
        // bank (shoreline/lakeside rock pile)
        const specs = [
          [-0.95, 0.36, 0.15, 0.95, 0.68, 0.78],
          [0.05, 0.5, -0.1, 1.25, 0.85, 0.92],
          [1.1, 0.28, 0.25, 0.85, 0.55, 0.72],
          [-0.35, 0.18, 0.72, 0.65, 0.36, 0.58],
          [0.58, 0.22, 0.65, 0.55, 0.38, 0.52],
        ];
        specs.forEach(([sx, sy, sz, rx, ry, rz], idx) => {
          const m = makeMineralMesh(rx, ry, rz, 1, p.mossy && idx % 2 === 1 ? accentMat : rockMat);
          m.position.set(sx, sy, sz);
          m.rotation.y = rnd() * Math.PI * 2;
          g.add(m);
        });
      }
      g.userData.isRock = true;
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
          roughness: p.gkind === "tiles" || p.gkind === "cobble" ? 0.64 : 0.92,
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
      // Stepped limestone coping surround + inner turquoise mosaic basin
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 1.35, 0.24, d + 1.35), matPool.trim);
      rim.position.y = 0.12;
      g.add(rim);
      const innerRim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.28, d + 0.55), matPool.trimWarm);
      innerRim.position.y = 0.14;
      g.add(innerRim);
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(w, d), makeWaterMat(p.water || "#38a0bd", Boolean(p.lit), true));
      surf.rotation.x = -Math.PI / 2;
      surf.position.y = 0.295;
      surf.userData.isWater = true;
      surf.userData.poolLit = Boolean(p.lit);
      g.add(surf);
      for (const sx of [-0.34, 0.34]) {
        const rail = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 14, Math.PI), matPool.chrome);
        rail.position.set(w / 2 - 0.1, 0.46, sx);
        rail.rotation.y = Math.PI / 2;
        g.add(rail);
      }
      break;
    }

    case "pond":
    case "fountain": {
      // Matches fountain_0.webp: stepped molded limestone rim + two-tier scalloped bowls + cascading parabolic water streams + splash rings!
      const rad = p.rad || 4.0;
      const segs = p.formal ? 32 : 22;
      const rimOuter = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.68, rad + 0.78, 0.26, segs), matPool.trimWarm);
      rimOuter.position.y = 0.13;
      g.add(rimOuter);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.48, rad + 0.56, 0.44, segs), matPool.trim);
      rim.position.y = 0.22;
      g.add(rim);
      const coping = new THREE.Mesh(new THREE.TorusGeometry(rad + 0.22, 0.16, 10, segs), matPool.trim);
      coping.rotation.x = Math.PI / 2;
      coping.position.y = 0.44;
      g.add(coping);

      const waterMat = makeWaterMat(p.water || "#4399a8", false, false);
      const surf = new THREE.Mesh(new THREE.CircleGeometry(rad + 0.08, segs), waterMat);
      surf.rotation.x = -Math.PI / 2;
      surf.position.y = 0.42;
      surf.userData.isWater = true;
      g.add(surf);

      if (item.kind === "fountain") {
        const fnt = new THREE.Mesh(geoPool.fountain, matPool.trim);
        fnt.position.y = 0.4;
        g.add(fnt);
        // Translucent turquoise water discs inside BOTH upper bowls!
        const bowlW1 = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), waterMat);
        bowlW1.rotation.x = -Math.PI / 2;
        bowlW1.position.y = 1.8;
        g.add(bowlW1);
        const bowlW2 = new THREE.Mesh(new THREE.CircleGeometry(0.78, 20), waterMat);
        bowlW2.rotation.x = -Math.PI / 2;
        bowlW2.position.y = 2.57;
        g.add(bowlW2);

        // Sparkling central crown plume
        const jet = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.05, 10), matPool.waterJet);
        jet.position.y = 3.78;
        jet.userData.fountainJet = true;
        g.add(jet);

        // Graceful parabolic TubeGeometry water arcs from finial -> top bowl -> lower bowl -> main basin!
        for (let a = 0; a < 6; a++) {
          const ang = (a / 6) * Math.PI * 2;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          // Upper cascade (top finial -> top bowl)
          const cTop = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(ca * 0.12, 3.42, sa * 0.12),
            new THREE.Vector3(ca * 0.56, 3.35, sa * 0.56),
            new THREE.Vector3(ca * 0.64, 2.57, sa * 0.64)
          );
          g.add(new THREE.Mesh(new THREE.TubeGeometry(cTop, 10, 0.028, 5, false), matPool.waterJet));
          // Lower cascade (lower bowl rim -> main pool)
          const cLow = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(ca * 1.4, 1.82, sa * 1.4),
            new THREE.Vector3(ca * 1.72, 1.56, sa * 1.72),
            new THREE.Vector3(ca * 1.85, 0.42, sa * 1.85)
          );
          g.add(new THREE.Mesh(new THREE.TubeGeometry(cLow, 10, 0.032, 5, false), matPool.waterJet));
          // White splash ring on pool surface
          const splash = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.24, 12), matPool.waterFoam);
          splash.rotation.x = -Math.PI / 2;
          splash.position.set(ca * 1.85, 0.435, sa * 1.85);
          g.add(splash);
        }
      }
      break;
    }

    case "bridge": {
      const shape = new THREE.Shape();
      shape.moveTo(-4.0, 0);
      shape.lineTo(-4.0, 0.95);
      shape.quadraticCurveTo(0, 2.35, 4.0, 0.95);
      shape.lineTo(4.0, 0);
      shape.lineTo(2.5, 0);
      shape.quadraticCurveTo(0, 1.62, -2.5, 0);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 3.0, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
      geo.translate(0, 0, -1.5);
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#ede2c8", roughness: 0.78 });
      g.add(new THREE.Mesh(geo, stMat));
      // Curved stone balustrades along both sides of arch
      for (const sgn of [-1, 1]) {
        const z = sgn * 1.38;
        for (let i = -5; i <= 5; i++) {
          const bx = i * 0.68;
          const archY = 0.95 + (1 - (bx / 4) * (bx / 4)) * 0.78;
          const bal = new THREE.Mesh(geoPool.baluster, stMat);
          bal.scale.setScalar(0.82);
          bal.position.set(bx, archY, z);
          g.add(bal);
        }
        const railCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-3.9, 1.68, z),
          new THREE.Vector3(0, 2.52, z),
          new THREE.Vector3(3.9, 1.68, z)
        );
        g.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 18, 0.11, 6, false), stMat));
      }
      break;
    }

    case "well": {
      const stPbr = getStonePBR("tuffeau", p.stoneColor || "#ede2c8", "#c5b99f", 29, [2, 1]);
      const stMat = new THREE.MeshStandardMaterial({ map: stPbr.map, bumpMap: stPbr.bumpMap, bumpScale: 0.14, roughness: 0.84 });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.08, 1.04, 20), stMat);
      ring.position.y = 0.52;
      g.add(ring);
      const wellDark = new THREE.Mesh(new THREE.CircleGeometry(0.84, 18), matPool.darkRecess);
      wellDark.rotation.x = -Math.PI / 2;
      wellDark.position.y = 1.03;
      g.add(wellDark);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.13, 8, 22), matPool.trim);
      lip.rotation.x = Math.PI / 2;
      lip.position.y = 1.04;
      g.add(lip);
      for (const sx of [-0.78, 0.78]) {
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.15, 0.15), matPool.wood);
        p1.position.set(sx, 1.65, 0);
        g.add(p1);
      }
      // Windlass roller + rope + hanging wooden bucket!
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.56, 8), matPool.woodDark);
      roller.rotation.z = Math.PI / 2;
      roller.position.y = 2.05;
      g.add(roller);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 5), matPool.trimWarm);
      rope.position.y = 1.68;
      g.add(rope);
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.28, 10), matPool.wood);
      bucket.position.y = 1.28;
      g.add(bucket);
      const cap = new THREE.Mesh(geoPool.bellCone, getRoofMat({ roof: "slate", roofColor: "#3d4654" }));
      cap.scale.set(1.08, 0.28, 1.08);
      cap.position.y = 2.66;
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
      const centerL = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 9.6), lineMat);
      centerL.rotation.x = -Math.PI / 2;
      centerL.position.set(0, 0.13, 0);
      g.add(centerL);
      const net = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.92, 0.06), new THREE.MeshStandardMaterial({ color: "#eceae4", transparent: true, opacity: 0.72 }));
      net.position.y = 0.56;
      g.add(net);
      const tape = new THREE.Mesh(new THREE.BoxGeometry(11.45, 0.09, 0.08), lineMat);
      tape.position.y = 1.02;
      g.add(tape);
      for (const sx of [-5.75, 5.75]) {
        const np = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.18, 8), matPool.iron);
        np.position.set(sx, 0.59, 0);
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
      // Chrome pétanque boules + cochonnet!
      for (const [bx, bz] of [[-2.2, 0.3], [-1.7, -0.25], [2.4, 0.18]]) {
        const boule = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), matPool.chrome);
        boule.position.set(bx, 0.32, bz);
        g.add(boule);
      }
      const coch = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), new THREE.MeshStandardMaterial({ color: "#e5c644" }));
      coch.position.set(-1.95, 0.29, 0.04);
      g.add(coch);
      break;
    }

    case "riding_arena": {
      const gp = getGroundPBR("gravel", "#e5decb", "#cec4ab", 12, [4, 2]);
      const sand = new THREE.Mesh(new THREE.BoxGeometry(18, 0.1, 10), new THREE.MeshStandardMaterial({ map: gp.map, bumpMap: gp.bumpMap, bumpScale: 0.09, roughness: 0.95 }));
      sand.position.y = 0.05;
      g.add(sand);
      const fenceMat = new THREE.MeshStandardMaterial({ color: "#f3f0e6", roughness: 0.68 });
      for (const sz of [-5, 5]) {
        for (let x = -9; x <= 9; x += 3) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), fenceMat);
          post.position.set(x, 0.58, sz);
          g.add(post);
        }
        for (const ry of [0.55, 0.98]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(18, 0.09, 0.09), fenceMat);
          rail.position.set(0, ry, sz);
          g.add(rail);
        }
      }
      for (const sx of [-9, 9]) {
        for (const ry of [0.55, 0.98]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 10), fenceMat);
          rail.position.set(sx, ry, 0);
          g.add(rail);
        }
      }
      break;
    }

    case "pergola": {
      const col = new THREE.MeshStandardMaterial({ color: p.color || "#3c5442", roughness: 0.42, metalness: 0.48 });
      for (const sx of [-2.4, 2.4]) {
        for (const sz of [-1.8, 1.8]) {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.46), matPool.trim);
          base.position.set(sx, 0.22, sz);
          g.add(base);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 3.05, 10), col);
          post.position.set(sx, 1.72, sz);
          g.add(post);
        }
      }
      for (const sz of [-1.8, 1.8]) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 0.16), col);
        tie.position.set(0, 3.16, sz);
        g.add(tie);
      }
      for (let i = -2.4; i <= 2.4; i += 0.6) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 4.2), col);
        beam.position.set(i, 3.26, 0);
        g.add(beam);
      }
      const vineMat = makeLeafCardMat("#4a773a", "broad");
      const bloomHex = p.wisteria ? "#9c85d4" : "#e890a8";
      const bloomMat = makeLeafCardMat(bloomHex, "broad");
      const racMat = new THREE.MeshStandardMaterial({ color: bloomHex, roughness: 0.72 });
      for (let i = -2.2; i <= 2.2; i += 0.78) {
        for (const sz of [-1.3, -0.42, 0.42, 1.3]) {
          const isBl = ((Math.round(i * 2) + Math.round(sz * 2)) & 1) === 0;
          const tuft = new THREE.Mesh(geoPool.leafFan, isBl ? bloomMat : vineMat);
          tuft.scale.set(0.62, 0.36, 0.62);
          tuft.position.set(i, 3.42, sz);
          tuft.rotation.y = i + sz;
          tagFoliage(tuft, "#4a773a", "#c79e34", false, isBl ? bloomHex : null);
          g.add(tuft);
          if (p.wisteria && isBl) {
            const rac = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.68, 6), racMat);
            rac.rotation.x = Math.PI;
            rac.position.set(i, 2.88, sz);
            g.add(rac);
          }
        }
      }
      break;
    }

    case "gazebo": {
      const rad = p.rad || 2.6, h = p.h || 4.0;
      const fMat = new THREE.MeshStandardMaterial({ color: p.frameColor || "#3c5442", roughness: 0.38, metalness: 0.52 });
      const step = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.45, rad + 0.52, 0.24, 8), matPool.trim);
      step.position.y = 0.12;
      g.add(step);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.18, rad + 0.24, 0.28, 8), matPool.trim);
      base.position.y = 0.36;
      g.add(base);
      const topRing = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.9, 0.08, 8, 8), fMat);
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = h - 0.44;
      g.add(topRing);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, h - 0.85, 10), fMat);
        post.position.set(Math.cos(a) * rad * 0.9, (h - 0.85) / 2 + 0.42, Math.sin(a) * rad * 0.9);
        g.add(post);
      }
      const cupola = new THREE.Mesh(geoPool.ogee, p.glass ? matPool.glass : fMat);
      cupola.scale.set(rad * 0.96, 1.18, rad * 0.96);
      cupola.position.y = h - 0.42;
      g.add(cupola);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), matPool.gold);
      finial.position.y = h + 2.02;
      g.add(finial);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.55, 6), matPool.gold);
      spike.position.y = h + 2.38;
      g.add(spike);
      break;
    }

    case "bench": {
      const col = new THREE.MeshStandardMaterial({ color: p.color || "#3c5442", roughness: 0.56 });
      for (let s = 0; s < 3; s++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.05, 0.14), col);
        slat.position.set(0, 0.48, -0.18 + s * 0.18);
        g.add(slat);
      }
      for (let s = 0; s < 3; s++) {
        const back = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.12, 0.05), col);
        back.position.set(0, 0.66 + s * 0.16, -0.26 - s * 0.02);
        back.rotation.x = -0.14;
        g.add(back);
      }
      for (const sx of [-0.86, 0.86]) {
        const legF = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.07), matPool.iron);
        legF.position.set(sx, 0.24, 0.2);
        g.add(legF);
        const legB = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.07), matPool.iron);
        legB.position.set(sx, 0.5, -0.24);
        g.add(legB);
        const arm = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 6, 10, Math.PI), matPool.iron);
        arm.rotation.y = Math.PI / 2;
        arm.position.set(sx, 0.56, 0);
        g.add(arm);
      }
      break;
    }

    case "lantern": {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 0.62, 10), matPool.iron);
      base.position.y = 0.31;
      g.add(base);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 2.75, 10), matPool.iron);
      post.position.y = 1.85;
      g.add(post);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 10), matPool.iron);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 2.98;
      g.add(collar);
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.15, 0.46, 6),
        new THREE.MeshStandardMaterial({
          color: "#fff4cf",
          emissive: new THREE.Color("#ffbe5c"),
          emissiveIntensity: isNight ? 2.6 : 0.22,
        })
      );
      lamp.position.y = 3.28;
      lamp.userData.isLantern = true;
      g.add(lamp);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.32, 6), matPool.iron);
      hat.position.y = 3.66;
      g.add(hat);
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), matPool.gold);
      fin.position.y = 3.84;
      g.add(fin);
      const light = new THREE.PointLight("#ffcb77", isNight ? 20 : 0, 15, 1.8);
      light.position.y = 3.28;
      light.userData.isLanternLight = true;
      g.add(light);
      break;
    }

    case "urn": {
      addContactAO(g, 0.58);
      const cMat = new THREE.MeshStandardMaterial({ color: p.color || "#ede2c8", roughness: 0.7 });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), cMat);
      plinth.position.y = 0.07;
      g.add(plinth);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), cMat);
      base.position.y = 0.48;
      g.add(base);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.86), cMat);
      cap.position.y = 0.88;
      g.add(cap);
      const cup = new THREE.Mesh(geoPool.urn, cMat);
      cup.position.y = 0.94;
      g.add(cup);
      const plant = new THREE.Mesh(geoPool.leafFan, makeLeafCardMat(p.plantColor || "#487038", "broad"));
      plant.scale.setScalar(0.5);
      plant.position.y = 1.92;
      g.add(plant);
      break;
    }

    case "statue": {
      addContactAO(g, 0.72);
      const cMat = new THREE.MeshStandardMaterial({ color: p.color || "#efe7d6", roughness: 0.58 });
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.34, 0.98), cMat);
      ped.position.y = 0.67;
      g.add(ped);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.12), cMat);
      cap.position.y = 1.38;
      g.add(cap);
      const robe = new THREE.Mesh(new THREE.LatheGeometry([
        new THREE.Vector2(0.36, 0), new THREE.Vector2(0.32, 0.5),
        new THREE.Vector2(0.22, 0.95), new THREE.Vector2(0.28, 1.25),
        new THREE.Vector2(0.14, 1.44),
      ], 16), cMat);
      robe.position.y = 1.44;
      g.add(robe);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), cMat);
      head.position.y = 3.02;
      g.add(head);
      break;
    }

    case "dining": {
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.25), new THREE.MeshStandardMaterial({ color: p.color || "#f5f1e6", roughness: 0.65 }));
      tbl.position.y = 0.8;
      g.add(tbl);
      for (const sx of [-1.38, 1.38]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.95), matPool.iron);
        leg.position.set(sx, 0.4, 0);
        g.add(leg);
      }
      const chMat = new THREE.MeshStandardMaterial({ color: "#4d6650", roughness: 0.62 });
      for (const cx of [-1.1, 0, 1.1]) {
        for (const cz of [-0.88, 0.88]) {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), chMat);
          seat.position.set(cx, 0.45, cz);
          g.add(seat);
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.05), chMat);
          back.position.set(cx, 0.7, cz + Math.sign(cz) * 0.2);
          g.add(back);
          const legs = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.38), matPool.iron);
          legs.position.set(cx, 0.22, cz);
          g.add(legs);
        }
      }
      break;
    }

    case "parterre": {
      // Authentic Jardin à la Française Broderie Parterre with scrolled texture, clipped boxwood curbs, 4 corner cones & central Medici urn!
      const pTex = getParterreTexture(p.gravel || "#e8dcc4", "#5c8542");
      const base = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.1, 6.2), new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.88 }));
      base.position.y = 0.05;
      g.add(base);
      const bxMat = makeLeafMat("#2f5831", 0.84);
      const bxCard = makeLeafCardMat("#346136", "broad");
      // Low clipped boxwood perimeter edges + corner topiary cones
      for (const sgn of [-1, 1]) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.34, 0.28), bxMat);
        hBar.position.set(0, 0.24, sgn * 2.66);
        tagFoliage(hBar, "#2f5831", "#2f5831", true);
        g.add(hBar);
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 5.6), bxMat);
        vBar.position.set(sgn * 2.66, 0.24, 0);
        tagFoliage(vBar, "#2f5831", "#2f5831", true);
        g.add(vBar);
      }
      for (const sx of [-2.4, 2.4]) {
        for (const sz of [-2.4, 2.4]) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 12), bxMat);
          cone.position.set(sx, 0.58, sz);
          tagFoliage(cone, "#2f5831", "#2f5831", true);
          g.add(cone);
          const lf = new THREE.Mesh(geoPool.leafFan, bxCard);
          lf.scale.setScalar(0.42);
          lf.position.set(sx, 0.42, sz);
          tagFoliage(lf, "#346136", "#346136", true);
          g.add(lf);
        }
      }
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.5, 0.76), matPool.trim);
      ped.position.y = 0.3;
      g.add(ped);
      const urn = new THREE.Mesh(geoPool.urn, matPool.trim);
      urn.scale.setScalar(0.84);
      urn.position.y = 0.55;
      g.add(urn);
      break;
    }

    case "vineyard": {
      for (let i = -2.5; i <= 2.5; i += 1.25) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.48, 6), matPool.wood);
        post.position.set(i, 0.74, 0);
        g.add(post);
      }
      for (const wy of [0.65, 1.15]) {
        const wire = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.02, 0.02), matPool.iron);
        wire.position.y = wy;
        g.add(wire);
      }
      const vMat = makeLeafCardMat("#4f7936", "broad");
      for (let i = -2.2; i <= 2.2; i += 0.68) {
        const leaf = new THREE.Mesh(geoPool.leafFan, vMat);
        leaf.scale.set(0.48, 0.54, 0.34);
        leaf.position.set(i, 0.96, 0);
        leaf.rotation.y = i;
        tagFoliage(leaf, "#4f7936", "#c9852e", false);
        g.add(leaf);
      }
      break;
    }

    case "beehive": {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.72), matPool.wood);
      stand.position.y = 0.09;
      g.add(stand);
      const hive = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.76, 0.65), new THREE.MeshStandardMaterial({ color: p.accent || "#8fb0c4", roughness: 0.76 }));
      hive.position.y = 0.56;
      g.add(hive);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.76), matPool.zinc);
      roof.position.y = 0.98;
      g.add(roof);
      break;
    }

    case "firepit": {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.42, 0.38, 18), matPool.iron);
      bowl.position.y = 0.36;
      g.add(bowl);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff9b3d" }));
      ember.position.y = 0.54;
      g.add(ember);
      break;
    }

    case "marquee": {
      const tent = new THREE.Mesh(new THREE.BoxGeometry(9, 2.8, 6), new THREE.MeshStandardMaterial({ color: "#f6f2e8", transparent: true, opacity: 0.76, roughness: 0.58 }));
      tent.position.y = 1.4;
      g.add(tent);
      const roof = buildHippedRoof(9.5, 6.5, 2.2, new THREE.MeshStandardMaterial({ color: "#faf6ec", roughness: 0.6 }));
      roof.position.y = 3.9;
      g.add(roof);
      break;
    }

    case "parasol": {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 12), matPool.trim);
      base.position.y = 0.07;
      g.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.65, 8), matPool.wood);
      pole.position.y = 1.35;
      g.add(pole);
      const top = new THREE.Mesh(new THREE.ConeGeometry(2.15, 0.65, 12), new THREE.MeshStandardMaterial({ color: "#f2ead6", roughness: 0.78 }));
      top.position.y = 2.7;
      g.add(top);
      break;
    }

    /* ---------- ANATOMICAL SCULPTED LIVING ANIMALS (MATCHES horse_0.webp!) ---------- */
    case "horse":
    case "cow":
    case "deer": {
      addContactAO(g, 1.15);
      const sc = item.kind === "deer" ? 0.84 : (item.kind === "cow" ? 1.06 : 1.08);
      const coatHex = p.coat || "#7d4a28";
      const bodyMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: item.kind === "horse" ? 0.54 : 0.78, envMapIntensity: 0.65 });
      const darkLegMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(coatHex).multiplyScalar(0.38), roughness: 0.72 });
      const maneMat = new THREE.MeshStandardMaterial({ color: p.mane || "#231710", roughness: 0.85 });

      // Sculpted anatomical torso: muscular chest + barrel + rounded croup
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.42 * sc, 14, 12), bodyMat);
      chest.scale.set(0.84, 0.96, 1.05);
      chest.position.set(0, 1.24 * sc, 0.44 * sc);
      g.add(chest);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * sc, 0.38 * sc, 0.94 * sc, 14), bodyMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.scale.set(0.92, 1.0, 0.95);
      barrel.position.set(0, 1.25 * sc, 0);
      g.add(barrel);
      const croup = new THREE.Mesh(new THREE.SphereGeometry(0.43 * sc, 14, 12), bodyMat);
      croup.scale.set(0.86, 0.94, 1.08);
      croup.position.set(0, 1.28 * sc, -0.46 * sc);
      g.add(croup);

      // Articulated legs: upper thigh/shoulder + knee + slender cannon + dark hoof
      const legs = [
        [-0.22, 0.52, true], [0.22, 0.52, true],
        [-0.23, -0.54, false], [0.23, -0.54, false],
      ];
      for (const [lx, lz, isFront] of legs) {
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * sc, 0.145 * sc, 0.54 * sc, 10), bodyMat);
        upper.position.set(lx * sc, 0.88 * sc, lz * sc);
        upper.rotation.x = isFront ? -0.06 : 0.14;
        g.add(upper);
        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.052 * sc, 0.068 * sc, 0.58 * sc, 9), item.kind === "horse" ? darkLegMat : bodyMat);
        lower.position.set(lx * sc, 0.36 * sc, (lz + (isFront ? 0.03 : -0.06)) * sc);
        g.add(lower);
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.056 * sc, 0.072 * sc, 0.11 * sc, 10), matPool.iron);
        hoof.position.set(lx * sc, 0.055 * sc, (lz + (isFront ? 0.04 : -0.05)) * sc);
        g.add(hoof);
      }

      // Arched crested neck + sculpted tapered head + muzzle + alert ears
      const neckCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 1.32 * sc, 0.56 * sc),
        new THREE.Vector3(0, 1.72 * sc, 0.78 * sc),
        new THREE.Vector3(0, 2.02 * sc, 0.98 * sc)
      );
      const neckTube = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.165 * sc, 10, false), bodyMat);
      g.add(neckTube);

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.18 * sc, 12, 10), bodyMat);
      cranium.scale.set(0.76, 0.86, 1.15);
      cranium.position.set(0, 2.06 * sc, 1.08 * sc);
      g.add(cranium);
      const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * sc, 0.135 * sc, 0.42 * sc, 10), bodyMat);
      muzzle.position.set(0, 1.92 * sc, 1.28 * sc);
      muzzle.rotation.x = 1.18;
      g.add(muzzle);
      for (const ex of [-0.085, 0.085]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042 * sc, 0.17 * sc, 6), bodyMat);
        ear.position.set(ex * sc, 2.24 * sc, 1.04 * sc);
        ear.rotation.z = -ex * 1.4;
        g.add(ear);
      }

      if (item.kind === "horse") {
        // Sculpted crest mane + graceful curved flowing tail!
        for (let m = 0; m < 6; m++) {
          const t = m / 5;
          const pt = neckCurve.getPoint(t);
          const lock = new THREE.Mesh(new THREE.BoxGeometry(0.07 * sc, 0.18 * sc, 0.16 * sc), maneMat);
          lock.position.set(0.04 * sc, pt.y + 0.11 * sc, pt.z - 0.1 * sc);
          lock.rotation.x = 0.5;
          g.add(lock);
        }
        const tailCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, 1.32 * sc, -0.82 * sc),
          new THREE.Vector3(0, 1.05 * sc, -1.04 * sc),
          new THREE.Vector3(0, 0.56 * sc, -0.98 * sc)
        );
        g.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.085 * sc, 8, false), maneMat));
      } else if (item.kind === "deer") {
        // Sculpted stag antlers
        for (const sx of [-1, 1]) {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.48, 5), matPool.trimWarm);
          ant.position.set(sx * 0.12 * sc, 2.38 * sc, 1.02 * sc);
          ant.rotation.z = -sx * 0.45;
          g.add(ant);
        }
      }
      break;
    }

    case "sheep":
    case "dog":
    case "cat": {
      addContactAO(g, 0.55);
      const sc = item.kind === "cat" ? 0.52 : (item.kind === "dog" ? 0.78 : 0.94);
      const mat = new THREE.MeshStandardMaterial({ color: p.coat || "#ebe6da", roughness: item.kind === "sheep" ? 0.95 : 0.74 });
      const darkMat = new THREE.MeshStandardMaterial({ color: "#2b241e", roughness: 0.84 });
      const body = new THREE.Mesh(item.kind === "sheep" ? geoPool.leafCluster : new THREE.SphereGeometry(0.42 * sc, 12, 10), mat);
      body.scale.set(item.kind === "sheep" ? 0.44 * sc : 0.82, item.kind === "sheep" ? 0.4 * sc : 0.74, item.kind === "sheep" ? 0.62 * sc : 1.38);
      body.position.y = 0.56 * sc;
      g.add(body);
      for (const lx of [-0.18, 0.18]) {
        for (const lz of [-0.32, 0.32]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * sc, 0.045 * sc, 0.42 * sc, 7), item.kind === "sheep" ? darkMat : mat);
          leg.position.set(lx * sc, 0.21 * sc, lz * sc);
          g.add(leg);
        }
      }
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22 * sc, 10, 8), item.kind === "sheep" ? darkMat : mat);
      head.position.set(0, 0.78 * sc, 0.54 * sc);
      g.add(head);
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.14 * sc, 0.12 * sc, 0.2 * sc), item.kind === "sheep" ? darkMat : mat);
      muzzle.position.set(0, 0.72 * sc, 0.72 * sc);
      g.add(muzzle);
      for (const ex of [-0.11, 0.11]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055 * sc, 0.16 * sc, 5), item.kind === "sheep" ? darkMat : mat);
        ear.position.set(ex * sc, 0.96 * sc, 0.52 * sc);
        g.add(ear);
      }
      if (item.kind !== "sheep") {
        const tailCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, 0.62 * sc, -0.5 * sc),
          new THREE.Vector3(0, 0.82 * sc, -0.74 * sc),
          new THREE.Vector3(0, 1.04 * sc, -0.66 * sc)
        );
        g.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.036 * sc, 6, false), mat));
      }
      break;
    }

    case "swan":
    case "peacock": {
      const mat = new THREE.MeshStandardMaterial({ color: p.coat || "#faf8f4", roughness: 0.46 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), mat);
      body.scale.set(0.86, 0.68, 1.46);
      body.position.y = 0.28;
      g.add(body);
      // Graceful S-curved swan neck!
      const neckCurve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(0, 0.36, 0.36),
        new THREE.Vector3(0, 0.66, 0.56),
        new THREE.Vector3(0, 0.96, 0.22),
        new THREE.Vector3(0, 0.94, 0.52)
      );
      g.add(new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 14, 0.058, 8, false), mat));
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 6), new THREE.MeshStandardMaterial({ color: "#e88424", roughness: 0.4 }));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.92, 0.64);
      g.add(beak);
      if (item.kind === "peacock") {
        const tail = new THREE.Mesh(new THREE.CircleGeometry(0.76, 16, 0, Math.PI), new THREE.MeshStandardMaterial({ color: "#157a72", side: THREE.DoubleSide, roughness: 0.42 }));
        tail.position.set(0, 0.48, -0.46);
        g.add(tail);
        for (let i = 0; i < 7; i++) {
          const a = 0.25 + (i / 6) * (Math.PI - 0.5);
          const eye = new THREE.Mesh(new THREE.CircleGeometry(0.065, 8), matPool.gold);
          eye.position.set(Math.cos(a) * 0.56, 0.48 + Math.sin(a) * 0.56, -0.44);
          g.add(eye);
        }
      } else {
        g.userData.glide = true;
      }
      break;
    }

    /* ---------- SCULPTED FRENCH VEHICLES (EXTRUDED CURVED PROFILES — MATCHES veh_4.webp!) ---------- */
    case "car_vintage":
    case "car_sedan":
    case "truck": {
      addContactAO(g, item.kind === "truck" ? 2.3 : 2.0);
      const paint = new THREE.MeshPhysicalMaterial({
        color: p.color || "#2d5239",
        roughness: 0.22,
        metalness: 0.36,
        clearcoat: 0.92,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.45,
      });
      const len = item.kind === "truck" ? 5.1 : (item.kind === "car_sedan" ? 4.45 : 3.8);
      const w = item.kind === "truck" ? 1.88 : 1.66;

      // Sculpted beveled side silhouette via ExtrudeGeometry!
      const side = new THREE.Shape();
      if (item.kind === "truck") {
        // Iconic French Citroën Type H corrugated van silhouette
        side.moveTo(-len / 2, 0.36);
        side.lineTo(len / 2 - 0.15, 0.36);
        side.lineTo(len / 2, 0.52);
        side.lineTo(len / 2, 1.25);
        side.lineTo(len / 2 - 0.42, 1.38);
        side.lineTo(len / 2 - 0.65, 2.28);
        side.quadraticCurveTo(len / 2 - 0.72, 2.42, len / 2 - 0.95, 2.42);
        side.lineTo(-len / 2 + 0.15, 2.42);
        side.quadraticCurveTo(-len / 2, 2.42, -len / 2, 2.22);
        side.closePath();
      } else if (item.kind === "car_vintage") {
        // Classic arched French 2CV / vintage coupe profile
        side.moveTo(-len / 2, 0.36);
        side.lineTo(len / 2, 0.36);
        side.lineTo(len / 2, 0.74);
        side.quadraticCurveTo(len * 0.34, 0.98, len * 0.18, 1.0);
        side.lineTo(len * 0.04, 1.56);
        side.quadraticCurveTo(-len * 0.14, 1.72, -len * 0.34, 1.48);
        side.quadraticCurveTo(-len * 0.48, 1.15, -len / 2, 0.78);
        side.closePath();
      } else {
        // Classic 1960s French Berline (Peugeot 404 / Citroën DS — matches veh_4.webp!)
        side.moveTo(-len / 2, 0.36);
        side.lineTo(len / 2, 0.36);
        side.lineTo(len / 2, 0.84);
        side.lineTo(len * 0.14, 0.98);
        side.lineTo(-len * 0.04, 1.54);
        side.quadraticCurveTo(-len * 0.22, 1.6, -len * 0.34, 1.5);
        side.lineTo(-len * 0.44, 1.02);
        side.lineTo(-len / 2, 0.96);
        side.closePath();
      }

      const bodyGeo = new THREE.ExtrudeGeometry(side, {
        depth: w - 0.16,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.07,
        bevelSegments: 3,
      });
      bodyGeo.translate(0, 0, -(w - 0.16) / 2);
      bodyGeo.rotateY(-Math.PI / 2);
      g.add(new THREE.Mesh(bodyGeo, paint));

      // Recessed cabin glass wrap (windshield, side & rear windows)
      if (item.kind !== "truck") {
        const glassWrap = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.46, len * 0.44), matPool.carGlass);
        glassWrap.position.set(0, 1.24, -len * 0.1);
        g.add(glassWrap);
      } else {
        const cabWind = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.22, 0.68), matPool.carGlass);
        cabWind.position.set(0, 1.84, len / 2 - 0.52);
        cabWind.rotation.x = -0.26;
        g.add(cabWind);
      }

      // Chrome slatted front grille, front/rear bumpers & side chrome belt trim!
      const grille = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.28, 0.08), matPool.chrome);
      grille.position.set(0, 0.64, len / 2 + 0.04);
      g.add(grille);
      for (const sz of [-1, 1]) {
        const bumper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.11, 0.14), matPool.chrome);
        bumper.position.set(0, 0.4, sz * (len / 2 + 0.07));
        g.add(bumper);
      }
      for (const sx of [-1, 1]) {
        const trimStrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, len * 0.88), matPool.chrome);
        trimStrip.position.set(sx * (w / 2 + 0.02), 0.76, 0);
        g.add(trimStrip);
      }

      // Bezeled round chrome headlights & red taillights
      const tlMat = new THREE.MeshStandardMaterial({ color: "#c92a2a", emissive: isNight ? "#ff2222" : "#000000", emissiveIntensity: isNight ? 1.5 : 0 });
      for (const sx of [-w * 0.36, w * 0.36]) {
        const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 14), matPool.chrome);
        bezel.position.set(sx, 0.72, len / 2 + 0.04);
        g.add(bezel);
        const hl = new THREE.Mesh(
          new THREE.CircleGeometry(0.12, 12),
          new THREE.MeshStandardMaterial({ color: "#fff8de", emissive: isNight ? "#ffe49e" : "#000000", emissiveIntensity: isNight ? 2.2 : 0 })
        );
        hl.position.set(sx, 0.72, len / 2 + 0.055);
        g.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.06), tlMat);
        tl.position.set(sx, 0.74, -len / 2 - 0.05);
        g.add(tl);
      }

      // Detailed rubber tires with chrome hubcaps & silver rims
      const tireMat = new THREE.MeshStandardMaterial({ color: "#1c1e22", roughness: 0.9 });
      for (const sx of [-(w / 2 + 0.02), w / 2 + 0.02]) {
        for (const sz of [-len * 0.31, len * 0.31]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 18), tireMat);
          wh.rotation.z = Math.PI / 2;
          wh.position.set(sx, 0.35, sz);
          g.add(wh);
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.255, 14), matPool.trim);
          rim.rotation.z = Math.PI / 2;
          rim.position.set(sx, 0.35, sz);
          g.add(rim);
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 12), matPool.chrome);
          hub.rotation.z = Math.PI / 2;
          hub.position.set(sx, 0.35, sz);
          g.add(hub);
        }
      }
      break;
    }

    case "tractor": {
      addContactAO(g, 1.55);
      const col = new THREE.MeshPhysicalMaterial({ color: p.color || "#b8322a", roughness: 0.32, metalness: 0.35, clearcoat: 0.5, envMapIntensity: 1.15 });
      // Rounded engine hood + chassis + front grille
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 2.5), matPool.iron);
      chassis.position.set(0, 0.78, 0.1);
      g.add(chassis);
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.85, 14, 1, false, 0, Math.PI), col);
      hood.rotation.x = Math.PI / 2;
      hood.rotation.z = Math.PI / 2;
      hood.position.set(0, 1.24, 0.42);
      g.add(hood);
      const hoodSide = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.56, 1.85), col);
      hoodSide.position.set(0, 1.0, 0.42);
      g.add(hoodSide);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.08), matPool.chrome);
      grille.position.set(0, 1.08, 1.36);
      g.add(grille);
      // Curved upright exhaust stack
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 1.08, 8), matPool.iron);
      exhaust.position.set(0.32, 1.98, 0.85);
      g.add(exhaust);
      // Steering column + steering wheel + metal seat
      const colPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.65, 6), matPool.iron);
      colPost.position.set(0, 1.62, -0.35);
      colPost.rotation.x = -0.45;
      g.add(colPost);
      const steer = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 6, 14), matPool.iron);
      steer.position.set(0, 1.88, -0.5);
      steer.rotation.x = 1.1;
      g.add(steer);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.14, 10), matPool.iron);
      seat.position.set(0, 1.56, -0.82);
      g.add(seat);
      // Arched mudguard fenders + oversized rear wheels
      const tireMat = new THREE.MeshStandardMaterial({ color: "#1d1f22", roughness: 0.9 });
      for (const sx of [-0.84, 0.84]) {
        const fender = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.08, 6, 14, Math.PI * 0.72), col);
        fender.rotation.y = Math.PI / 2;
        fender.rotation.z = 0.45;
        fender.position.set(sx * 0.92, 0.74, -0.65);
        g.add(fender);
        const rear = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.4, 20), tireMat);
        rear.rotation.z = Math.PI / 2;
        rear.position.set(sx, 0.74, -0.65);
        g.add(rear);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.42, 14), matPool.trim);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(sx, 0.74, -0.65);
        g.add(rim);
        const front = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 16), tireMat);
        front.rotation.z = Math.PI / 2;
        front.position.set(sx * 0.82, 0.38, 1.05);
        g.add(front);
        const fRim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12), matPool.trim);
        fRim.rotation.z = Math.PI / 2;
        fRim.position.set(sx * 0.82, 0.38, 1.05);
        g.add(fRim);
      }
      break;
    }

    case "wheelbarrow": {
      const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.38, 0.42, 4), matPool.wood);
      tub.rotation.y = Math.PI / 4;
      tub.scale.set(1.0, 1.0, 1.32);
      tub.position.set(0, 0.56, 0.04);
      g.add(tub);
      for (const sx of [-0.26, 0.26]) {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.75, 6), matPool.woodDark);
        handle.rotation.x = Math.PI / 2 - 0.14;
        handle.position.set(sx, 0.42, -0.18);
        g.add(handle);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.05), matPool.woodDark);
        leg.position.set(sx, 0.18, -0.42);
        g.add(leg);
      }
      const wh = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 14), matPool.iron);
      wh.rotation.y = Math.PI / 2;
      wh.position.set(0, 0.26, 0.68);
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
  shadow(g, item.kind !== "ground_tile", true);
  // Upgrade matching archetypes seamlessly with Blender-refined GLB models (keep procedural roof when grange/preau is merged!)
  const isMergedSide = (item.kind === "grange" || item.kind === "preau") && (mf.left || mf.right || mf.front || mf.back);
  if (!isMergedSide) {
    attachBlenderUpgrade(g, item);
  }
  return g;
}
