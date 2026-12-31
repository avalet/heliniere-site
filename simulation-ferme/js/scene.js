import * as THREE from 'three';
import { LAYOUT, FIELD_POLYGON, HAUL_ROUTE_POINTS, ROAD_POINTS, COLORS } from './config.js?v=4';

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

function makeShapeFromPoly(poly) {
  const shape = new THREE.Shape();
  poly.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}

// ==================== HIGH-DETAIL PROCEDURAL PBR TEXTURES ====================
function makeMeadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5d7443';
  ctx.fillRect(0, 0, 512, 512);

  // Soft organic patches
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 18 + Math.random() * 55;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const col = i % 3 === 0 ? 'rgba(122,142,82,0.18)' : (i % 3 === 1 ? 'rgba(65,86,44,0.22)' : 'rgba(148,136,88,0.14)');
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Fine grass grain
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(42,60,28,0.16)' : 'rgba(165,180,112,0.14)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlowedWheatTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b49e7c';
  ctx.fillRect(0, 0, 512, 512);

  // Warm harvest stubble & parallel combine/plow tracks matching satellite photo!
  for (let x = 0; x < 512; x += 10) {
    ctx.fillStyle = x % 40 === 0 ? 'rgba(130,104,74,0.28)' : 'rgba(160,136,102,0.15)';
    ctx.fillRect(x, 0, 3, 512);
  }
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 20 + Math.random() * 65;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 ? 'rgba(132,106,76,0.16)' : 'rgba(208,188,152,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(92,74,52,0.12)' : 'rgba(224,208,176,0.12)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGravelYardTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a49b8c';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 15 + Math.random() * 48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 ? 'rgba(128,118,104,0.22)' : 'rgba(196,188,174,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 9000; i++) {
    const v = 115 + Math.floor(Math.random() * 78);
    ctx.fillStyle = `rgba(${v},${v - 5},${v - 14},0.28)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2.2, 2.2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#474c52';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle worn wheel tracks along road
  ctx.fillStyle = 'rgba(32,36,40,0.28)';
  ctx.fillRect(0, 62, 256, 36);
  ctx.fillRect(0, 158, 256, 36);
  for (let i = 0; i < 4500; i++) {
    const v = 50 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgba(${v},${v},${v + 4},0.22)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Lush Virginia Tobacco Crop Row Texture (deep foliage ridges + subtle soil troughs + tractor tramlines!)
function makeTobaccoFieldTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3f632b';
  ctx.fillRect(0, 0, 512, 512);

  // Parallel tobacco rows with lush leafy ridges & dark furrow troughs
  for (let x = 0; x < 512; x += 16) {
    // Soil trough
    ctx.fillStyle = '#534733';
    ctx.fillRect(x, 0, 3, 512);
    // Lush green leaf row
    ctx.fillStyle = '#527e33';
    ctx.fillRect(x + 3, 0, 11, 512);
    // Sunlit crown of leaves
    ctx.fillStyle = '#6f9c3e';
    ctx.fillRect(x + 6, 0, 5, 512);
  }
  // Occasional tractor tramline pair (visible in Image 2 satellite photo!)
  ctx.fillStyle = 'rgba(138, 116, 86, 0.55)';
  ctx.fillRect(240, 0, 6, 512);
  ctx.fillRect(262, 0, 6, 512);

  // Fine leafy & pale-pink blossom speckle across rows
  for (let i = 0; i < 6500; i++) {
    const pick = Math.random();
    ctx.fillStyle = pick > 0.91
      ? 'rgba(242, 198, 212, 0.48)' // pale pink Virginia blossoms
      : (pick > 0.45 ? 'rgba(130, 168, 56, 0.25)' : 'rgba(38, 66, 24, 0.25)');
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStoneWallTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c4b89f';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 28) {
      const ox = (y / 16) % 2 ? 14 : 0;
      const shade = 165 + Math.floor(Math.random() * 42);
      ctx.fillStyle = `rgb(${shade},${shade - 8},${shade - 22})`;
      ctx.fillRect((x + ox) % 256, y + 1, 25, 13);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDome() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#366fb5');
  grad.addColorStop(0.36, '#6ea5db');
  grad.addColorStop(0.62, '#b9d6ea');
  grad.addColorStop(0.78, '#e8e5d8');
  grad.addColorStop(1.0, '#9ba88c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft summer cumulus/cirrus clouds
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * 512;
    const y = 35 + Math.random() * 90;
    const rx = 20 + Math.random() * 55;
    const ry = 6 + Math.random() * 14;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, 'rgba(255,255,255,0.42)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(520, 28, 18),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  return dome;
}

export function createRibbon(points, width, y, color, opacity = 0.85, texture = null) {
  const curvePts = points.map(([x, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.25);
  const segs = Math.max(28, points.length * 12);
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
    uvs.push(u * 26, 0, u * 26, 1);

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

  const mat = texture
    ? new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, metalness: 0.04, side: THREE.DoubleSide })
    : new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide, depthWrite: false });
  return { mesh: new THREE.Mesh(geo, mat), curve };
}

function createArrowHead(pos, dir, color, scale = 1.6) {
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
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isCompactDevice || window.devicePixelRatio < 2,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCompactDevice ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ec4e2);
  scene.fog = new THREE.FogExp2(0xcbdbe6, 0.0014);

  const camera = new THREE.PerspectiveCamera(isCompactDevice ? 52 : 45, window.innerWidth / window.innerHeight, 0.4, 1200);

  // Atmospheric Sky Dome
  const skyDome = createSkyDome();
  scene.add(skyDome);

  // Lights
  const hemi = new THREE.HemisphereLight(0xdfefff, 0x676f4e, 0.78);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4da, 2.15);
  sun.position.set(85, 118, 66);
  sun.castShadow = true;
  const shadowRes = isCompactDevice ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowRes, shadowRes);
  sun.shadow.camera.left = -140;
  sun.shadow.camera.right = 140;
  sun.shadow.camera.top = 150;
  sun.shadow.camera.bottom = -130;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 420;
  sun.shadow.bias = -0.00045;
  scene.add(sun);

  const fillLight = new THREE.DirectionalLight(0xb5d3f8, 0.36);
  fillLight.position.set(-70, 48, -60);
  scene.add(fillLight);

  function setSunHour(hour) {
    const t = (hour - 6) / 14;
    const elev = Math.sin(Math.max(0.08, Math.min(0.92, t)) * Math.PI);
    const azim = (t - 0.5) * Math.PI * 1.1;
    const dist = 165;
    sun.position.set(Math.sin(azim) * dist, Math.max(22, elev * dist), Math.cos(azim) * dist * 0.72);
    const warm = 1 - elev;
    const fogCol = new THREE.Color().setHSL(0.56 - warm * 0.07, 0.34 + warm * 0.14, 0.80 - warm * 0.2);
    scene.fog.color.copy(fogCol);
    sun.color.setHSL(0.11 - warm * 0.04, 0.48 + warm * 0.38, 0.96 - warm * 0.12);
    sun.intensity = 1.45 + elev * 0.9;
    hemi.intensity = 0.55 + elev * 0.3;
  }

  // ==================== REAL-SATELLITE TERRAIN & PARCELS ====================
  const meadowTex = makeMeadowTexture();
  meadowTex.repeat.set(34, 34);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(950, 950),
    new THREE.MeshStandardMaterial({ map: meadowTex, roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 1. North Plowed / Harvested Wheat Field (exact diagonal boundary sloping NNW from satellite view!)
  const wheatTex = makePlowedWheatTexture();
  wheatTex.repeat.set(0.025, 0.025);
  const northWheatPoly = [
    [-260, -260],
    [45, -260],
    [88, -110],
    [168, -135],
    [240, -25],
    [60, -18],
    [46, -24],
    [-36, -26],
    [-50, -10],
    [-260, 80]
  ];
  const northWheat = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(northWheatPoly)),
    new THREE.MeshStandardMaterial({ map: wheatTex, roughness: 0.95 })
  );
  northWheat.rotation.x = -Math.PI / 2;
  northWheat.position.y = 0.025;
  northWheat.receiveShadow = true;
  scene.add(northWheat);

  // 2. Northeast Bocage Green Pasture (exact rectangular green field top-right in satellite photo!)
  const pastureTex = makeMeadowTexture();
  pastureTex.repeat.set(0.04, 0.04);
  const nePasturePoly = [
    [45, -260],
    [250, -260],
    [250, -135],
    [88, -110]
  ];
  const nePasture = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(nePasturePoly)),
    new THREE.MeshStandardMaterial({ map: pastureTex, color: 0x9ab07e, roughness: 0.96 })
  );
  nePasture.rotation.x = -Math.PI / 2;
  nePasture.position.y = 0.032;
  nePasture.receiveShadow = true;
  scene.add(nePasture);

  // 3. Sculpted Farm Gravel Courtyard (matches exact footprint around A & north of Hangar B!)
  const gravelTex = makeGravelYardTexture();
  gravelTex.repeat.set(0.055, 0.055);
  const yardPoly = [
    [-36, -26],
    [48, -24],
    [57, -10],
    [58, 22],
    [48, 27],
    [-19, 27],
    [-25, 16],
    [-37, 12]
  ];
  const yardMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(yardPoly)),
    new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.92 })
  );
  yardMesh.rotation.x = -Math.PI / 2;
  yardMesh.position.y = 0.045;
  yardMesh.receiveShadow = true;
  scene.add(yardMesh);

  // 4. Route de La Hélinière (tarmac road with worn verges — matches exact blue line in satellite photo!)
  const asphaltTex = makeAsphaltTexture();
  const roadVerge = createRibbon(ROAD_POINTS, 7.6, 0.055, 0x867d6a, 1.0);
  const roadRibbon = createRibbon(ROAD_POINTS, 5.8, 0.072, 0x45494e, 1.0, asphaltTex);
  roadRibbon.mesh.receiveShadow = true;
  scene.add(roadVerge.mesh, roadRibbon.mesh);

  // Curved gravel farm lane sweeping from Route de La Hélinière up past the west side of Hangar B & A (exact satellite curve!)
  const westLane = createRibbon([[-6, 58], [-15, 36], [-23, 21], [-30, 12], [-22, 4]], 3.8, 0.062, 0x9f9685, 1.0, gravelTex);
  westLane.mesh.receiveShadow = true;
  scene.add(westLane.mesh);

  // East farm ramp connecting Route de La Hélinière north past east end of Hangar B into courtyard
  const eastLane = createRibbon([[54, 29], [56, 20], [53, 2], [44, -8]], 4.2, 0.062, 0x9f9685, 1.0, gravelTex);
  eastLane.mesh.receiveShadow = true;
  scene.add(eastLane.mesh);

  // ==================== TRUE-SCALE 10-HECTARE VIRGINIA TOBACCO FIELD ====================
  const fieldGroup = new THREE.Group();
  fieldGroup.userData.inspectId = 'FIELD';
  scene.add(fieldGroup);

  const fieldShape = makeShapeFromPoly(FIELD_POLYGON);
  const tobaccoGroundTex = makeTobaccoFieldTexture();
  tobaccoGroundTex.repeat.set(0.032, 0.032);
  tobaccoGroundTex.rotation = 0.19; // Align crop rows NNE–SSW just like the satellite tramlines!

  const soilGeo = new THREE.ShapeGeometry(fieldShape);
  const soilMesh = new THREE.Mesh(
    soilGeo,
    new THREE.MeshStandardMaterial({ map: tobaccoGroundTex, roughness: 0.94 })
  );
  soilMesh.rotation.x = -Math.PI / 2;
  soilMesh.position.y = 0.055;
  soilMesh.receiveShadow = true;
  soilMesh.userData.inspectId = 'FIELD';
  fieldGroup.add(soilMesh);

  // Generate lush instanced Virginia tobacco plants + pink blossoms across the full 10 ha field
  const rowAngle = -0.19;
  const cosA = Math.cos(rowAngle);
  const sinA = Math.sin(rowAngle);

  const plantPositions = [];
  const rowSpacing = 4.4;
  const plantSpacing = 3.8;

  for (let u = -185; u <= 95; u += rowSpacing) {
    for (let v = 45; v <= 390; v += plantSpacing) {
      const wx = u * cosA - v * sinA;
      const wz = u * sinA + v * cosA;
      if (pointInPolygon(wx, wz, FIELD_POLYGON)) {
        if (Math.hypot(wx + 6, wz - 68) < 8) continue; // Keep NE gate headland clear
        plantPositions.push({ x: wx, z: wz, u, v });
      }
    }
  }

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
    if (rIdx % 2 === 0 && row.length >= 6) {
      const step = Math.max(1, Math.floor(row.length / 8));
      for (let i = 0; i < row.length; i += step) {
        harvesterWaypoints.push(new THREE.Vector3(row[i].x, 0, row[i].z));
      }
      harvesterWaypoints.push(new THREE.Vector3(row[row.length - 1].x, 0, row[row.length - 1].z));
    }
  });

  // Broad leafy tobacco bush cluster geometry (looks lush from close-up & aerial!)
  const leafGeo = new THREE.DodecahedronGeometry(1.15, 0);
  leafGeo.scale(1.18, 0.72, 1.18);
  leafGeo.translate(0, 0.68, 0);
  const plantMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.02 });
  const plantInst = new THREE.InstancedMesh(leafGeo, plantMat, orderedPlants.length);
  plantInst.receiveShadow = true;

  // Delicate pale-pink Virginia tobacco blossoms crowning unharvested plants (Photo 1!)
  const flowerGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf5cad7, roughness: 0.84 });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, orderedPlants.length);

  const dummy = new THREE.Object3D();
  const cFresh1 = new THREE.Color(0x4a7f31);
  const cFresh2 = new THREE.Color(0x639438);
  const cRipe = new THREE.Color(0x8dad3a);
  const cHarvested = new THREE.Color(0x4e5c36);

  const plantMeta = orderedPlants.map((p, idx) => {
    const s = 0.82 + ((idx * 17) % 10) * 0.036;
    const rot = ((idx * 37) % 100) * 0.0628;
    const baseCol = idx % 3 === 0 ? cRipe : (idx % 2 === 0 ? cFresh2 : cFresh1);
    dummy.position.set(p.x, 0.06, p.z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    plantInst.setMatrixAt(idx, dummy.matrix);
    plantInst.setColorAt(idx, baseCol);

    dummy.position.set(p.x, 0.06 + 1.48 * s, p.z);
    dummy.scale.set(s * 0.95, s * 0.52, s * 0.95);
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
      dummy.position.set(m.x, 0.06, m.z);
      dummy.rotation.set(0, m.rot, 0);
      dummy.scale.set(isHarv ? m.s * 0.42 : m.s, isHarv ? m.s * 0.45 : m.s, isHarv ? m.s * 0.42 : m.s);
      dummy.updateMatrix();
      plantInst.setMatrixAt(i, dummy.matrix);
      plantInst.setColorAt(i, isHarv ? cHarvested : m.baseCol);

      dummy.position.set(m.x, isHarv ? -6 : 0.06 + 1.48 * m.s, m.z);
      dummy.scale.set(isHarv ? 0.001 : m.s * 0.95, isHarv ? 0.001 : m.s * 0.52, isHarv ? 0.001 : m.s * 0.95);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(i, dummy.matrix);
    }
    plantInst.instanceMatrix.needsUpdate = true;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (plantInst.instanceColor) plantInst.instanceColor.needsUpdate = true;
    lastHarvestIdx = targetIdx;
  }

  function updateFieldScale(areaHa) {
    const f = Math.sqrt(areaHa / 10);
    const ax = -6, az = 65; // Anchor right at NE field gate onto Route de La Hélinière
    fieldGroup.position.set(ax * (1 - f), 0, az * (1 - f));
    fieldGroup.scale.set(f, 1, f);
  }

  // ==================== GÎTE DE LA HÉLINIÈRE & POLYTUNNEL GREENHOUSE ====================
  const estateGroup = new THREE.Group();
  scene.add(estateGroup);

  const stoneTex = makeStoneWallTexture();
  stoneTex.repeat.set(3, 1.5);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.88 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x39414b, roughness: 0.68, metalness: 0.12 });
  const tileRoofMat = new THREE.MeshStandardMaterial({ color: 0x8b4a36, roughness: 0.78 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x263547, roughness: 0.2, metalness: 0.35 });

  function addFarmhouse(x, z, w, d, h, rotY, roofMat) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
    walls.position.y = h * 0.5;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    // Pitched gable roof prism (extruded triangle)
    const roofH = Math.min(3.6, d * 0.42);
    const rShape = new THREE.Shape();
    rShape.moveTo(-d / 2 - 0.35, 0);
    rShape.lineTo(0, roofH);
    rShape.lineTo(d / 2 + 0.35, 0);
    rShape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: w + 0.6, bevelEnabled: false });
    rGeo.rotateY(Math.PI / 2);
    rGeo.translate(-(w + 0.6) / 2, h, 0);
    const roof = new THREE.Mesh(rGeo, roofMat);
    roof.castShadow = true;
    g.add(roof);

    // Chimney
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.8), stoneMat);
    chim.position.set(w * 0.28, h + roofH * 0.85, 0);
    g.add(chim);

    // Windows along front wall
    const winCount = Math.max(2, Math.floor(w / 4));
    for (let i = 0; i < winCount; i++) {
      const wx = -w * 0.36 + (i / Math.max(1, winCount - 1)) * w * 0.72;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.45), winMat);
      win.position.set(wx, h * 0.58, d / 2 + 0.03);
      g.add(win);
    }
    estateGroup.add(g);
  }

  // Gîte de la Hélinière farmhouse cluster (West-Southwest of courtyard, North of road)
  addFarmhouse(-94, 42, 20, 9.5, 5.4, -0.45, tileRoofMat);
  addFarmhouse(-66, 56, 15, 8.0, 4.8, -0.45, slateMat);
  addFarmhouse(-50, 64, 12, 6.5, 4.2, -0.45, slateMat);

  // Polytunnel Tobacco Seedling Greenhouse (exact satellite position East of Hangar B & parallel to road!)
  const gh = LAYOUT.greenhouse;
  const ghGroup = new THREE.Group();
  ghGroup.position.set(gh.x, 0.05, gh.z);
  ghGroup.rotation.y = gh.rotY;

  const tunnelGeo = new THREE.CylinderGeometry(gh.width / 2, gh.width / 2, gh.length, 16, 1, false, 0, Math.PI);
  tunnelGeo.rotateZ(Math.PI / 2);
  const tunnelMat = new THREE.MeshStandardMaterial({
    color: 0xeaf0ed, roughness: 0.36, metalness: 0.05, transparent: true, opacity: 0.74, side: THREE.DoubleSide
  });
  const tunnelMesh = new THREE.Mesh(tunnelGeo, tunnelMat);
  tunnelMesh.castShadow = true;
  ghGroup.add(tunnelMesh);

  // Galvanized steel hoop ribs along the polytunnel (authentic detail!)
  const hoopMat = new THREE.MeshStandardMaterial({ color: 0xaab4bc, roughness: 0.4, metalness: 0.6 });
  for (let hx = -gh.length / 2 + 2; hx <= gh.length / 2 - 2; hx += 4.0) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(gh.width / 2 + 0.03, 0.06, 6, 16, Math.PI), hoopMat);
    hoop.rotation.y = Math.PI / 2;
    hoop.position.x = hx;
    ghGroup.add(hoop);
  }
  estateGroup.add(ghGroup);

  // ==================== LUSH MAYENNE BOCAGE HEDGEROWS & TREES (EXACT SATELLITE BELTS!) ====================
  const treeCoords = [];
  // Helper: ensure no hedgerow tree/bush ever lands INSIDE the tobacco field (strict outer delimitation!)
  function isClearOfField(x, z, margin = 3.2) {
    if (pointInPolygon(x, z, FIELD_POLYGON)) return false;
    // Check 4 cardinal offsets around the point to guarantee trunk & canopy stay cleanly outside the crop edge
    if (pointInPolygon(x - margin, z, FIELD_POLYGON)) return false;
    if (pointInPolygon(x + margin, z, FIELD_POLYGON)) return false;
    if (pointInPolygon(x, z - margin, FIELD_POLYGON)) return false;
    if (pointInPolygon(x, z + margin, FIELD_POLYGON)) return false;
    return true;
  }

  function addHedgeLine(x1, z1, x2, z2, spacing, jitter = 1.8, scaleMin = 0.85, scaleMax = 1.35) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(2, Math.floor(dist / spacing));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const seed = Math.sin((x1 + i * 31.7) * 12.9898) * 43758.5453;
      const r1 = seed - Math.floor(seed);
      const r2 = ((seed * 1.7) - Math.floor(seed * 1.7));
      const x = x1 + (x2 - x1) * t + (r1 - 0.5) * jitter * 2;
      const z = z1 + (z2 - z1) * t + (r2 - 0.5) * jitter * 2;
      if (!isClearOfField(x, z, 3.2)) continue;
      const s = scaleMin + r1 * (scaleMax - scaleMin);
      treeCoords.push([x, z, s, i % 3]);
    }
  }

  // 1. Thick dark-green hedgerow strictly delimiting the EASTERN outer edge of the tobacco field!
  // Follows FIELD_POLYGON east segments ([-6,65]->[18,92]->[40,146]) offset cleanly +4.5m OUTSIDE to the East!
  addHedgeLine(0, 66, 23, 91, 5.2, 1.4, 1.0, 1.45);
  addHedgeLine(23, 91, 45, 146, 5.2, 1.4, 1.0, 1.5);
  addHedgeLine(5, 68, 28, 92, 6.2, 1.4, 0.9, 1.3);
  addHedgeLine(28, 92, 49, 144, 6.2, 1.4, 0.9, 1.35);

  // 2. L-shaped hedgerows framing the NE green pasture (top-right of satellite image!)
  addHedgeLine(46, -255, 86, -112, 6.5, 2.2, 0.95, 1.45);
  addHedgeLine(88, -110, 245, -135, 6.5, 2.0, 0.95, 1.45);

  // 3. Hedgerow along north-east corner of farmyard & beside greenhouse
  addHedgeLine(44, -28, 66, -20, 5.5, 1.8, 0.85, 1.25);
  addHedgeLine(-38, -28, -38, 12, 7.0, 1.5, 0.8, 1.2);

  // 4. Woodlot copse strictly outside the eastern indentation of the tobacco field
  for (let i = 0; i < 42; i++) {
    const a = i * 2.399;
    const rad = Math.sqrt(i / 42) * 26;
    const tx = 48 + Math.cos(a) * rad;
    const tz = 196 + Math.sin(a) * rad * 1.15;
    if (isClearOfField(tx, tz, 4.0)) {
      treeCoords.push([tx, tz, 1.05 + (i % 4) * 0.24, i % 3]);
    }
  }

  // 5. Trees & hedgerows around Gîte de la Hélinière & strictly OUTSIDE field south/west borders
  addHedgeLine(-110, 32, -45, 42, 7.5, 2.4, 0.9, 1.35);
  addHedgeLine(-128, 56, -54, 72, 9.0, 2.5, 0.85, 1.3);
  addHedgeLine(54, 306, 42, 360, 12.0, 2.0, 1.0, 1.4);
  addHedgeLine(-162, 142, -180, 290, 16.0, 2.5, 1.0, 1.45);

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 3.0, 6);
  const crownGeo = new THREE.DodecahedronGeometry(2.55, 1);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x563f2a, roughness: 0.95 });
  const crownMat = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0.02 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length * 2);
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;

  const treeShades = [
    new THREE.Color(0x284b22), // Deep bocage oak green
    new THREE.Color(0x355e2a), // Mid woodland green
    new THREE.Color(0x456e30)  // Sunlit foliage green
  ];

  treeCoords.forEach(([x, z, s, shadeIdx], i) => {
    dummy.position.set(x, 1.45 * s, z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    // Lower broader canopy lobe
    dummy.position.set(x, 3.7 * s, z);
    dummy.scale.set(s * 1.22, s * 0.92, s * 1.18);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i * 2, dummy.matrix);
    crownInst.setColorAt(i * 2, treeShades[shadeIdx]);

    // Upper offset sunlit crown lobe for organic silhouette!
    dummy.position.set(x + Math.cos(i) * 0.7 * s, 5.1 * s, z + Math.sin(i) * 0.7 * s);
    dummy.scale.set(s * 0.88, s * 0.82, s * 0.88);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i * 2 + 1, dummy.matrix);
    crownInst.setColorAt(i * 2 + 1, treeShades[(shadeIdx + 1) % 3]);
  });
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  scene.add(trunkInst, crownInst);

  // ==================== SUBTLE RED TOBACCO-ZONE FLOOR BORDER + TOGGLEABLE SATELLITE OVERLAY ====================
  function makeRectOutline(cx, cz, w, d, color, y = 0.16) {
    const pts = [
      new THREE.Vector3(cx - w / 2, y, cz - d / 2),
      new THREE.Vector3(cx + w / 2, y, cz - d / 2),
      new THREE.Vector3(cx + w / 2, y, cz + d / 2),
      new THREE.Vector3(cx - w / 2, y, cz + d / 2),
      new THREE.Vector3(cx - w / 2, y, cz - d / 2)
    ];
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color }));
  }

  // Always-visible crisp red floor stripe marking the western tobacco zone inside Hangar B!
  const tz = LAYOUT.tobaccoZone;
  const redZoneStripe = makeRectOutline(tz.centerX, tz.centerZ, tz.width - 0.3, tz.depth - 0.3, COLORS.zoneB, 0.17);
  scene.add(redZoneStripe);

  // Full color-coded satellite overlay group (OFF by default for clean photorealism; toggleable!)
  const overlayGroup = new THREE.Group();
  scene.add(overlayGroup);

  const arrowsGroup = new THREE.Group();
  scene.add(arrowsGroup);

  const routeGroup = new THREE.Group();
  scene.add(routeGroup);

  const fieldBorderPts = [...FIELD_POLYGON, FIELD_POLYGON[0]].map(([x, z]) => new THREE.Vector3(x, 0.3, z));
  const fieldBorder = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(fieldBorderPts),
    new THREE.LineBasicMaterial({ color: COLORS.zoneA })
  );
  fieldGroup.add(fieldBorder);

  const fieldTint = new THREE.Mesh(
    soilGeo,
    new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.16, depthWrite: false })
  );
  fieldTint.rotation.x = -Math.PI / 2;
  fieldTint.position.y = 0.14;
  fieldGroup.add(fieldTint);

  const outlineA = makeRectOutline(LAYOUT.ovens.baseX, LAYOUT.ovens.centerZ, 14.4, 28.5, COLORS.zoneA, 0.18);
  const ringC = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.75, 32),
    new THREE.MeshBasicMaterial({ color: COLORS.zoneC, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  ringC.rotation.x = -Math.PI / 2;
  ringC.position.set(LAYOUT.stationC.x, 0.17, LAYOUT.stationC.z);

  const outlineD = makeRectOutline(LAYOUT.stationD.x, LAYOUT.stationD.z, 10.6, 3.4, COLORS.zoneD, 0.18);
  const outlineE = makeRectOutline(LAYOUT.stationE.x, LAYOUT.stationE.z, 3.6, 4.8, COLORS.zoneE, 0.18);
  const outlineF = makeRectOutline(LAYOUT.stationF.x, LAYOUT.stationF.z, 18.0, 3.6, COLORS.zoneF, 0.18);
  const outlineG = makeRectOutline(LAYOUT.stationG.x, LAYOUT.stationG.z, 5.4, 5.6, COLORS.zoneG, 0.18);

  overlayGroup.add(outlineA, ringC, outlineD, outlineE, outlineF, outlineG);

  // Yellow Haul Route (subtle clean golden-yellow guide line from field to Hangar B)
  const yellowRoute = createRibbon(HAUL_ROUTE_POINTS, 1.35, 0.15, COLORS.routeYellow, 0.72);
  routeGroup.add(yellowRoute.mesh);

  // Satellite Flow Arrows (toggleable in Affichage)
  const blackArrowPts = [[12, -5], [8.5, -2], [7.2, 2.0], [6.6, 5.8]];
  const blackArrow = createRibbon(blackArrowPts, 0.55, 0.22, COLORS.arrowBlack, 0.9);
  arrowsGroup.add(blackArrow.mesh);
  arrowsGroup.add(createArrowHead(new THREE.Vector3(6.6, 0.25, 6.0), new THREE.Vector3(-0.1, 0, 1).normalize(), COLORS.arrowBlack, 1.2));

  const blueArrow1Pts = [[-6.2, 13.0], [-10, 9], [-12, 1], [-16, -4], [-20.5, -5]];
  const blueArrow1 = createRibbon(blueArrow1Pts, 0.55, 0.24, COLORS.arrowDarkBlue, 0.9);
  arrowsGroup.add(blueArrow1.mesh);
  arrowsGroup.add(createArrowHead(new THREE.Vector3(-21.0, 0.28, -5), new THREE.Vector3(-1, 0, -0.1).normalize(), COLORS.arrowDarkBlue, 1.25));

  const blueArrow2Pts = [[-20.5, -12], [-14, -10], [-11, -2], [-13, 7], [-14.6, 14.5]];
  const blueArrow2 = createRibbon(blueArrow2Pts, 0.55, 0.24, COLORS.arrowDarkBlue, 0.9);
  arrowsGroup.add(blueArrow2.mesh);
  arrowsGroup.add(createArrowHead(new THREE.Vector3(-14.6, 0.28, 15.0), new THREE.Vector3(-0.15, 0, 1).normalize(), COLORS.arrowDarkBlue, 1.25));

  const flowBeads = [];
  const beadGeo = new THREE.SphereGeometry(0.28, 8, 8);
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
    if (!arrowsGroup.visible) return;
    for (const b of flowBeads) {
      b.t = (b.t + dt * b.speed) % 1;
      const p = b.curve.getPoint(b.t);
      b.mesh.position.set(p.x, 0.45, p.z);
    }
  }

  function updateOverlayLayout(params) {
    outlineA.position.x = params.posA;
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

  setSunHour(11.0);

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
    harvesterWaypoints,
    fieldGroup
  };
}
