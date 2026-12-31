import * as THREE from 'three';
import { LAYOUT, FIELD_POLYGON, HAUL_ROUTE_POINTS, ROAD_POINTS, COLORS } from './config.js';

// Point-in-polygon helper (2D x,z)
export function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function makeNoiseCanvas(baseHex, accentHex, speckleHex, size = 256, stripes = false) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (stripes) {
    ctx.fillStyle = accentHex;
    for (let i = 0; i < size; i += 14) {
      ctx.globalAlpha = 0.14;
      ctx.fillRect(i, 0, 5, size);
    }
    ctx.globalAlpha = 1;
  }

  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? accentHex : speckleHex;
    ctx.globalAlpha = 0.08 + Math.random() * 0.14;
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 3.5;
    ctx.fillRect(x, y, r, r);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Create a ribbon mesh along 2D [x,z] waypoints
export function createRibbon(points, width, y, color, opacity = 0.85) {
  const curvePts = points.map(([x, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.25);
  const segs = Math.max(24, points.length * 10);
  const sampled = curve.getPoints(segs);

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < sampled.length; i++) {
    const p = sampled[i];
    const prev = sampled[Math.max(0, i - 1)];
    const next = sampled[Math.min(sampled.length - 1, i + 1)];
    const tan = new THREE.Vector3().subVectors(next, prev).normalize();
    const side = new THREE.Vector3(-tan.z, 0, tan.x).multiplyScalar(width * 0.5);

    positions.push(p.x - side.x, y, p.z - side.z);
    positions.push(p.x + side.x, y, p.z + side.z);
    const u = i / (sampled.length - 1);
    uvs.push(u * 12, 0, u * 12, 1);

    if (i < sampled.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  return { mesh: new THREE.Mesh(geo, mat), curve };
}

function createArrowHead(pos, dir, color, scale = 1.8) {
  const geo = new THREE.ConeGeometry(scale * 0.55, scale * 1.4, 4);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color });
  const cone = new THREE.Mesh(geo, mat);
  cone.position.copy(pos);
  cone.lookAt(pos.clone().add(dir));
  return cone;
}

export function createEnvironment(canvas) {
  const isCompactDevice = window.innerWidth <= 960 || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isCompactDevice || window.devicePixelRatio < 2, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCompactDevice ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bc4df);
  scene.fog = new THREE.FogExp2(0xbfd5e4, 0.0022);

  const camera = new THREE.PerspectiveCamera(isCompactDevice ? 52 : 46, window.innerWidth / window.innerHeight, 0.4, 900);

  // Lights
  const hemi = new THREE.HemisphereLight(0xd9ecff, 0x5c6848, 0.72);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4d8, 1.95);
  sun.position.set(75, 105, 62);
  sun.castShadow = true;
  const shadowRes = isCompactDevice ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowRes, shadowRes);
  sun.shadow.camera.left = -120;
  sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 140;
  sun.shadow.camera.bottom = -120;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 360;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const fillLight = new THREE.DirectionalLight(0xbcd6ff, 0.32);
  fillLight.position.set(-60, 40, -50);
  scene.add(fillLight);

  function setSunHour(hour) {
    const t = (hour - 6) / 14; // 0..1 across daytime
    const elev = Math.sin(Math.max(0.08, Math.min(0.92, t)) * Math.PI);
    const azim = (t - 0.5) * Math.PI * 1.1;
    const dist = 140;
    sun.position.set(Math.sin(azim) * dist, Math.max(18, elev * dist), Math.cos(azim) * dist * 0.75);
    const warm = 1 - elev;
    const skyCol = new THREE.Color().setHSL(0.56 - warm * 0.06, 0.42 + warm * 0.12, 0.72 - warm * 0.18);
    scene.background = skyCol;
    scene.fog.color.copy(skyCol).lerp(new THREE.Color(0xefe2c6), warm * 0.35);
    sun.color.setHSL(0.11 - warm * 0.04, 0.55 + warm * 0.35, 0.94 - warm * 0.12);
    sun.intensity = 1.3 + elev * 0.85;
  }

  // ==================== GROUND & COUNTRYSIDE ====================
  const grassTex = makeNoiseCanvas('#627c44', '#506936', '#7a9456', 256);
  grassTex.repeat.set(36, 36);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(580, 580),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Neighboring harvested wheat field to the North (beige plot visible in Image 2)
  const wheatTex = makeNoiseCanvas('#b6a27b', '#a38e66', '#c9b791', 256, true);
  wheatTex.repeat.set(14, 14);
  const northField = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 140),
    new THREE.MeshStandardMaterial({ map: wheatTex, roughness: 0.95 })
  );
  northField.rotation.x = -Math.PI / 2;
  northField.position.set(-40, 0.02, -98);
  northField.receiveShadow = true;
  scene.add(northField);

  // Farm Gravel / Concrete Courtyard (Processing Yard around A & B)
  const gravelTex = makeNoiseCanvas('#9c9484', '#867e6f', '#b2aa9a', 256);
  gravelTex.repeat.set(10, 8);
  const yard = new THREE.Mesh(
    new THREE.PlaneGeometry(92, 62),
    new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.92 })
  );
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(2, 0.04, 0);
  yard.receiveShadow = true;
  scene.add(yard);

  // Route de La Hélinière (tarmac road SW -> NE)
  const roadRibbon = createRibbon(ROAD_POINTS, 6.2, 0.06, 0x45494e, 1.0);
  roadRibbon.mesh.receiveShadow = true;
  scene.add(roadRibbon.mesh);

  // Road verge / shoulders
  const roadBorder = createRibbon(ROAD_POINTS, 7.6, 0.045, 0x7b7565, 1.0);
  scene.add(roadBorder.mesh);

  // Driveway connecting farmhouse & yard to road
  const drivePts = [[-14, 46], [-18, 30], [-22, 16], [-16, 4]];
  scene.add(createRibbon(drivePts, 4.0, 0.055, 0x99907f, 1.0).mesh);

  // Farm access ramp east of Hangar B (where yellow haul route turns north!)
  const eastAccess = createRibbon([[37, 27], [40, 22], [37, 6], [30, -4]], 4.6, 0.055, 0x958c7c, 1.0);
  scene.add(eastAccess.mesh);

  // ==================== 10-HECTARE VIRGINIA TOBACCO FIELD ====================
  const fieldGroup = new THREE.Group();
  scene.add(fieldGroup);

  // Soil bed shape matching FIELD_POLYGON
  const shape = new THREE.Shape();
  FIELD_POLYGON.forEach(([x, z], idx) => {
    // Shape uses (x, -z) when rotated -PI/2 around X
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  const soilTex = makeNoiseCanvas('#6f563d', '#5d4630', '#82694d', 256, true);
  soilTex.repeat.set(0.08, 0.08);
  const soilGeo = new THREE.ShapeGeometry(shape);
  const soilMesh = new THREE.Mesh(
    soilGeo,
    new THREE.MeshStandardMaterial({ map: soilTex, roughness: 0.96 })
  );
  soilMesh.rotation.x = -Math.PI / 2;
  soilMesh.position.y = 0.05;
  soilMesh.receiveShadow = true;
  fieldGroup.add(soilMesh);

  // Generate tobacco plant rows aligned NNE–SSW (angle ~ -12 deg, matching satellite tramlines!)
  const rowAngle = -0.19; // radians
  const cosA = Math.cos(rowAngle);
  const sinA = Math.sin(rowAngle);

  const plantPositions = [];
  const rowSpacing = 2.6;
  const plantSpacing = 2.1;

  // Sweep in rotated grid coordinates and keep points inside FIELD_POLYGON
  for (let u = -92; u <= 60; u += rowSpacing) {
    for (let v = 35; v <= 210; v += plantSpacing) {
      const wx = u * cosA - v * sinA;
      const wz = u * sinA + v * cosA;
      if (pointInPolygon(wx, wz, FIELD_POLYGON)) {
        // Keep a 2.5m headland clear right at NE exit gate
        if (Math.hypot(wx - 2, wz - 48) < 5) continue;
        plantPositions.push({ x: wx, z: wz, u, v });
      }
    }
  }
  // Sort plants row-by-row (East to West, North to South serpentine) so harvesting progresses smoothly!
  const rowMap = new Map();
  for (const p of plantPositions) {
    const key = Math.round(p.u * 10);
    if (!rowMap.has(key)) rowMap.set(key, []);
    rowMap.get(key).push(p);
  }
  const sortedKeys = Array.from(rowMap.keys()).sort((a, b) => b - a);
  const orderedPlants = [];
  const harvesterWaypoints = [];
  sortedKeys.forEach((key, rIdx) => {
    const row = rowMap.get(key);
    row.sort((a, b) => (rIdx % 2 === 0 ? a.v - b.v : b.v - a.v));
    orderedPlants.push(...row);
    // Every 2nd row becomes a straddle pass for the 5-man Italian harvester
    if (rIdx % 2 === 0 && row.length >= 6) {
      const step = Math.max(1, Math.floor(row.length / 8));
      for (let i = 0; i < row.length; i += step) {
        harvesterWaypoints.push(new THREE.Vector3(row[i].x, 0, row[i].z));
      }
      harvesterWaypoints.push(new THREE.Vector3(row[row.length - 1].x, 0, row[row.length - 1].z));
    }
  });

  // Instanced Virginia Tobacco Plants (broad leafy bush geometry)
  // Build a nice merged multi-leaf tobacco plant geometry
  const leafGeo = new THREE.ConeGeometry(0.72, 1.45, 5);
  leafGeo.translate(0, 0.72, 0);
  const plantMat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.02 });
  const plantInst = new THREE.InstancedMesh(leafGeo, plantMat, orderedPlants.length);
  plantInst.castShadow = false;
  plantInst.receiveShadow = true;

  // Pale pink Virginia tobacco blossoms crowning unharvested plants (exact Photo 1 look!)
  const flowerGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf4c6d4, roughness: 0.85 });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, orderedPlants.length);

  const dummy = new THREE.Object3D();
  const cFresh1 = new THREE.Color(0x4c8234);
  const cFresh2 = new THREE.Color(0x6e9c38);
  const cRipe = new THREE.Color(0x9cb93c);     // Virginia yellowing lower leaves ready for priming
  const cHarvested = new THREE.Color(0x526338); // Stripped/primed stalk

  const plantMeta = orderedPlants.map((p, idx) => {
    const s = 0.86 + ((idx * 17) % 10) * 0.032;
    const rot = ((idx * 37) % 100) * 0.0628;
    const baseCol = idx % 3 === 0 ? cRipe : (idx % 2 === 0 ? cFresh2 : cFresh1);
    dummy.position.set(p.x, 0.04, p.z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    plantInst.setMatrixAt(idx, dummy.matrix);
    plantInst.setColorAt(idx, baseCol);

    dummy.position.set(p.x, 0.04 + 1.42 * s, p.z);
    dummy.scale.set(s * 0.9, s * 0.55, s * 0.9);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(idx, dummy.matrix);
    return { x: p.x, z: p.z, s, rot, baseCol, harvested: false };
  });
  plantInst.instanceMatrix.needsUpdate = true;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (plantInst.instanceColor) plantInst.instanceColor.needsUpdate = true;
  fieldGroup.add(plantInst, flowerInst);

  let lastHarvestIdx = 0;
  function updateFieldHarvest(fraction) {
    const targetIdx = Math.floor(Math.max(0, Math.min(1, fraction)) * plantMeta.length);
    if (targetIdx === lastHarvestIdx) return;
    const start = Math.min(lastHarvestIdx, targetIdx);
    const end = Math.max(lastHarvestIdx, targetIdx);
    for (let i = start; i < end; i++) {
      const m = plantMeta[i];
      const isHarv = i < targetIdx;
      m.harvested = isHarv;
      dummy.position.set(m.x, 0.04, m.z);
      dummy.rotation.set(0, m.rot, 0);
      dummy.scale.set(isHarv ? m.s * 0.45 : m.s, isHarv ? m.s * 0.55 : m.s, isHarv ? m.s * 0.45 : m.s);
      dummy.updateMatrix();
      plantInst.setMatrixAt(i, dummy.matrix);
      plantInst.setColorAt(i, isHarv ? cHarvested : m.baseCol);

      dummy.position.set(m.x, isHarv ? -5 : 0.04 + 1.42 * m.s, m.z);
      dummy.scale.set(isHarv ? 0.001 : m.s * 0.9, isHarv ? 0.001 : m.s * 0.55, isHarv ? 0.001 : m.s * 0.9);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(i, dummy.matrix);
    }
    plantInst.instanceMatrix.needsUpdate = true;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (plantInst.instanceColor) plantInst.instanceColor.needsUpdate = true;
    lastHarvestIdx = targetIdx;
  }

  function updateFieldScale(areaHa) {
    // Visual scale subtly reflects adjustable field area around 10 ha baseline
    const f = Math.sqrt(areaHa / 10);
    // Anchor near the NE exit gate (2, 48) so gate alignment stays crisp
    const ax = 2, az = 48;
    fieldGroup.position.set(ax * (1 - f), 0, az * (1 - f));
    fieldGroup.scale.set(f, 1, f);
  }

  // ==================== FARMHOUSE (GÎTE DE LA HÉLINIÈRE) & GREENHOUSE ====================
  const estateGroup = new THREE.Group();
  scene.add(estateGroup);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc9beaa, roughness: 0.9 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.72 });
  const tileRoofMat = new THREE.MeshStandardMaterial({ color: 0x874c3b, roughness: 0.8 });

  function addFarmhouse(x, z, w, d, h, rotY, roofMat) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
    walls.position.y = h * 0.5;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    // Pitched roof
    const roofGeo = new THREE.ConeGeometry(Math.hypot(w, d) * 0.54, h * 0.62, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = h + h * 0.31;
    roof.scale.set(w / Math.hypot(w, d) * 1.48, 1, d / Math.hypot(w, d) * 1.48);
    roof.castShadow = true;
    g.add(roof);
    estateGroup.add(g);
  }

  // Gîte de la Hélinière & outbuildings (West of yard, North of road, matching Image 2)
  addFarmhouse(-64, 24, 18, 9, 5.2, -0.35, tileRoofMat);
  addFarmhouse(-46, 33, 14, 7.5, 4.6, -0.35, slateMat);
  addFarmhouse(-36, 40, 11, 6, 4.2, -0.35, slateMat);

  // Polytunnel Tobacco Seedling Greenhouse East of Hangar B (visible in Image 2!)
  const tunnelGeo = new THREE.CylinderGeometry(4.2, 4.2, 34, 14, 1, false, 0, Math.PI);
  tunnelGeo.rotateZ(Math.PI / 2);
  tunnelGeo.rotateY(-0.18);
  const tunnelMat = new THREE.MeshStandardMaterial({
    color: 0xe6ece9,
    roughness: 0.4,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide
  });
  const greenhouse = new THREE.Mesh(tunnelGeo, tunnelMat);
  greenhouse.position.set(57, 0.05, 11);
  greenhouse.castShadow = true;
  estateGroup.add(greenhouse);

  // ==================== TREES & MAYENNE BOCAGE HEDGEROWS ====================
  const treeCoords = [];
  // Woodlot in the eastern indentation of the 10 ha field (exact dark green copse in Image 2!)
  for (let i = 0; i < 36; i++) {
    const tx = 16 + Math.cos(i * 1.7) * 12 + (i % 5) * 3.5;
    const tz = 104 + Math.sin(i * 2.1) * 14 + (i % 4) * 3.8;
    if (!pointInPolygon(tx, tz, FIELD_POLYGON)) {
      treeCoords.push([tx, tz, 1.0 + (i % 4) * 0.28]);
    }
  }
  // Trees around Gîte de la Hélinière
  [
    [-54, 16, 1.2], [-44, 18, 1.1], [-36, 23, 1.0], [-56, 36, 1.3], [-76, 38, 1.2],
    [-82, 52, 1.1], [-28, 34, 0.9], [-68, 48, 1.2], [-86, 112, 1.3], [-82, 130, 1.1],
    [35, 168, 1.2], [28, 194, 1.3], [-24, 206, 1.2], [-66, 196, 1.2], [44, 54, 1.1]
  ].forEach(t => treeCoords.push(t));

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 3.2, 6);
  const crownGeo = new THREE.DodecahedronGeometry(2.6, 1);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c432d, roughness: 0.95 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x355c2b, roughness: 0.88 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;

  treeCoords.forEach(([x, z, s], i) => {
    dummy.position.set(x, 1.6 * s, z);
    dummy.rotation.set(0, i, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 4.3 * s, z);
    dummy.scale.set(s * 1.15, s * 0.95, s * 1.15);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
  });
  scene.add(trunkInst, crownInst);

  // ==================== SATELLITE COLOR-CODED OVERLAYS & FLOW ARROWS ====================
  const overlayGroup = new THREE.Group();
  scene.add(overlayGroup);

  const arrowsGroup = new THREE.Group();
  scene.add(arrowsGroup);

  const routeGroup = new THREE.Group();
  scene.add(routeGroup);

  // Helper for rectangular floor frame outline
  function makeRectOutline(cx, cz, w, d, color, y = 0.12) {
    const pts = [
      new THREE.Vector3(cx - w / 2, y, cz - d / 2),
      new THREE.Vector3(cx + w / 2, y, cz - d / 2),
      new THREE.Vector3(cx + w / 2, y, cz + d / 2),
      new THREE.Vector3(cx - w / 2, y, cz + d / 2),
      new THREE.Vector3(cx - w / 2, y, cz - d / 2)
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.Line(geo, new THREE.LineBasicMaterial({ color, linewidth: 2 }));
  }

  // Purple field perimeter border (matching Image 2 purple highlight!)
  const fieldBorderPts = [...FIELD_POLYGON, FIELD_POLYGON[0]].map(([x, z]) => new THREE.Vector3(x, 0.25, z));
  const fieldBorder = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(fieldBorderPts),
    new THREE.LineBasicMaterial({ color: COLORS.zoneA })
  );
  fieldGroup.add(fieldBorder);
  overlayGroup.userData.fieldBorder = fieldBorder;

  // Translucent purple tint on field (subtle, toggleable with overlay)
  const fieldTint = new THREE.Mesh(
    soilGeo,
    new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.16, depthWrite: false })
  );
  fieldTint.rotation.x = -Math.PI / 2;
  fieldTint.position.y = 0.12;
  fieldGroup.add(fieldTint);
  overlayGroup.userData.fieldTint = fieldTint;

  // Zone outlines in Processing Area (updated dynamically if layout sliders move!)
  const outlineA = makeRectOutline(LAYOUT.ovens.baseX, LAYOUT.ovens.centerZ, 13.4, 28.5, COLORS.zoneA, 0.16);
  const outlineB = makeRectOutline(LAYOUT.hangar.centerX, LAYOUT.hangar.centerZ, LAYOUT.hangar.width + 1, LAYOUT.hangar.depth + 1, COLORS.zoneB, 0.16);
  const ringC = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.1, 32),
    new THREE.MeshBasicMaterial({ color: COLORS.zoneC, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  ringC.rotation.x = -Math.PI / 2;
  ringC.position.set(LAYOUT.stationC.x, 0.15, LAYOUT.stationC.z);

  const outlineD = makeRectOutline(LAYOUT.stationD.x, LAYOUT.stationD.z, 13.6, 3.8, COLORS.zoneD, 0.16);
  const outlineE = makeRectOutline(LAYOUT.stationE.x, LAYOUT.stationE.z, 3.8, 5.2, COLORS.zoneE, 0.16);
  const outlineF = makeRectOutline(LAYOUT.stationF.x, LAYOUT.stationF.z, 26.5, 4.0, COLORS.zoneF, 0.16);
  const outlineG = makeRectOutline(LAYOUT.stationG.x, LAYOUT.stationG.z, 6.2, 6.4, COLORS.zoneG, 0.16);

  overlayGroup.add(outlineA, outlineB, ringC, outlineD, outlineE, outlineF, outlineG);

  // Yellow Haul Route (Field -> Hangar B)
  const yellowRoute = createRibbon(HAUL_ROUTE_POINTS, 1.8, 0.18, COLORS.routeYellow, 0.82);
  routeGroup.add(yellowRoute.mesh);

  // Black Arrow (Courtyard NE -> Floor dump near C)
  const blackArrowPts = [[26, -5], [22, -2], [20.2, 2], [19.5, 5.6]];
  const blackArrow = createRibbon(blackArrowPts, 0.65, 0.22, COLORS.arrowBlack, 0.9);
  arrowsGroup.add(blackArrow.mesh);
  arrowsGroup.add(createArrowHead(new THREE.Vector3(19.5, 0.25, 5.8), new THREE.Vector3(-0.15, 0, 1).normalize(), COLORS.arrowBlack, 1.3));

  // Dark Blue Arrow 1: E (Container filled) -> A (Ovens)
  const blueArrow1Pts = [[2.2, 13.5], [-4, 11], [-8, 1], [-14, -4], [-20.5, -5]];
  const blueArrow1 = createRibbon(blueArrow1Pts, 0.65, 0.24, COLORS.arrowDarkBlue, 0.9);
  arrowsGroup.add(blueArrow1.mesh);
  arrowsGroup.add(createArrowHead(new THREE.Vector3(-21, 0.28, -5), new THREE.Vector3(-1, 0, -0.1).normalize(), COLORS.arrowDarkBlue, 1.35));

  // Dark Blue Arrow 2: A (Ovens cured) -> F (Sorting drop floor)
  const blueArrow2Pts = [[-20.5, -12], [-11, -10], [-7, -2], [-9, 7], [-11.5, 14.5]];
  const blueArrow2 = createRibbon(blueArrow2Pts, 0.65, 0.24, COLORS.arrowDarkBlue, 0.9);
  arrowsGroup.add(blueArrow2.mesh);
  arrowsGroup.add(createArrowHead(new THREE.Vector3(-11.5, 0.28, 15.0), new THREE.Vector3(-0.2, 0, 1).normalize(), COLORS.arrowDarkBlue, 1.35));

  // Animated flow chevron beads along the arrows
  const flowBeads = [];
  const beadGeo = new THREE.SphereGeometry(0.32, 8, 8);
  function addFlowBeads(curve, count, color, parent) {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(beadGeo, mat);
      parent.add(m);
      flowBeads.push({ mesh: m, curve, t: i / count, speed: 0.16 });
    }
  }
  addFlowBeads(blackArrow.curve, 3, 0x22c55e, arrowsGroup);
  addFlowBeads(blueArrow1.curve, 4, 0x60a5fa, arrowsGroup);
  addFlowBeads(blueArrow2.curve, 4, 0xfacc15, arrowsGroup);

  function updateFlowBeads(dt) {
    for (const b of flowBeads) {
      b.t = (b.t + dt * b.speed) % 1;
      const p = b.curve.getPoint(b.t);
      b.mesh.position.set(p.x, 0.48, p.z);
    }
  }

  function updateOverlayLayout(params) {
    outlineA.position.x = params.posA;
    outlineB.scale.x = params.hangarScale / 100;
    ringC.position.x = LAYOUT.stationC.x + params.posC;
    outlineD.position.x = params.posDE;
    outlineE.position.x = params.posDE;
    outlineF.position.z = params.posFG;
    outlineG.position.z = params.posFG;
  }

  function setVisibilityFlags(params) {
    overlayGroup.visible = params.showOverlay;
    fieldBorder.visible = params.showOverlay;
    fieldTint.visible = params.showOverlay;
    arrowsGroup.visible = params.showArrows;
    routeGroup.visible = params.showRoute;
  }

  setSunHour(10.5);

  return {
    renderer,
    scene,
    camera,
    setSunHour,
    updateFieldHarvest,
    updateFieldScale,
    updateFlowBeads,
    updateOverlayLayout,
    setVisibilityFlags,
    haulCurve: yellowRoute.curve,
    harvesterWaypoints
  };
}
