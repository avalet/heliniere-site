import * as THREE from 'three';

const RADIUS_M = 1000;
const WORLD_SIZE = RADIUS_M * 2; // 2000 m square [-1000, +1000]

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    const intersect = ((zi > z) !== (zj > z)) &&
      (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInRings(x, z, rings) {
  if (!rings || !rings.length || !pointInRing(x, z, rings[0])) return false;
  for (let h = 1; h < rings.length; h++) {
    if (pointInRing(x, z, rings[h])) return false;
  }
  return true;
}

function ringBounds(ring) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ };
}

function makeShapeFromRings(rings) {
  const shape = new THREE.Shape();
  const ext = rings[0];
  for (let i = 0; i < ext.length; i++) {
    const [x, z] = ext[i];
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  shape.closePath();

  for (let h = 1; h < rings.length; h++) {
    const hole = rings[h];
    if (!hole || hole.length < 4) continue;
    const path = new THREE.Path();
    for (let i = 0; i < hole.length; i++) {
      const [x, z] = hole[i];
      if (i === 0) path.moveTo(x, -z);
      else path.lineTo(x, -z);
    }
    path.closePath();
    shape.holes.push(path);
  }
  return shape;
}

function mergeSimpleGeometries(geoms) {
  if (!geoms.length) return null;
  let totalVerts = 0;
  let hasUv = true;
  let hasNormal = true;
  for (const g of geoms) {
    const nonIdx = g.index ? g.toNonIndexed() : g;
    totalVerts += nonIdx.attributes.position.count;
    if (!nonIdx.attributes.uv) hasUv = false;
    if (!nonIdx.attributes.normal) hasNormal = false;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = hasNormal ? new Float32Array(totalVerts * 3) : null;
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;

  let offset = 0;
  for (const g of geoms) {
    const ng = g.index ? g.toNonIndexed() : g;
    const pos = ng.attributes.position.array;
    positions.set(pos, offset * 3);
    if (normals) normals.set(ng.attributes.normal.array, offset * 3);
    if (uvs) uvs.set(ng.attributes.uv.array, offset * 2);
    offset += ng.attributes.position.count;
    if (ng !== g) ng.dispose();
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (normals) merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  else merged.computeVertexNormals();
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return merged;
}

function resamplePolyline(pts, maxStep = 6.0) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(len / maxStep));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  if (pts.length) out.push(pts[pts.length - 1]);
  return out;
}

function buildTerrainDiskGeometry(segments, yFn) {
  // Build a crisp circular disk inside R = RADIUS_M from a polar-clamped grid
  const positions = [];
  const uvs = [];
  const indices = [];
  const step = WORLD_SIZE / segments;

  // Grid vertices (snapped onto exact circle R=1000 if outside)
  for (let j = 0; j <= segments; j++) {
    const gz = -RADIUS_M + j * step;
    for (let i = 0; i <= segments; i++) {
      const gx = -RADIUS_M + i * step;
      const dist = Math.hypot(gx, gz);
      let x = gx, z = gz;
      if (dist > RADIUS_M) {
        const s = RADIUS_M / dist;
        x = gx * s;
        z = gz * s;
      }
      const y = yFn(x, z);
      positions.push(x, y, z);
      // North (z = -1000) -> v = 1 (image row 0 with flipY=true), South (z = +1000) -> v = 0
      uvs.push((x + RADIUS_M) / WORLD_SIZE, (RADIUS_M - z) / WORLD_SIZE);
    }
  }

  const row = segments + 1;
  for (let j = 0; j < segments; j++) {
    for (let i = 0; i < segments; i++) {
      const a = j * row + i;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      // Check triangle centroid isn't degenerate on the circle edge
      const cx0 = (positions[a * 3] + positions[c * 3] + positions[b * 3]) / 3;
      const cz0 = (positions[a * 3 + 2] + positions[c * 3 + 2] + positions[b * 3 + 2]) / 3;
      if (Math.hypot(cx0, cz0) < RADIUS_M - 0.1) {
        // CCW upward-facing winding (+Y normal)
        indices.push(a, c, b);
      }
      const cx1 = (positions[b * 3] + positions[c * 3] + positions[d * 3]) / 3;
      const cz1 = (positions[b * 3 + 2] + positions[c * 3 + 2] + positions[d * 3 + 2]) / 3;
      if (Math.hypot(cx1, cz1) < RADIUS_M - 0.1) {
        indices.push(b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildDioramaSkirtGeometry(ringSegs, bottomY, yFn) {
  const positions = [];
  const indices = [];
  for (let i = 0; i <= ringSegs; i++) {
    const a = (i / ringSegs) * Math.PI * 2;
    const x = Math.cos(a) * RADIUS_M;
    const z = Math.sin(a) * RADIUS_M;
    const topY = yFn(x, z);
    positions.push(x, topY, z);
    positions.push(x, bottomY, z);
    if (i < ringSegs) {
      const idx = i * 2;
      indices.push(idx, idx + 2, idx + 1, idx + 1, idx + 2, idx + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildRibbonGeometry(pts, width, yFn, uvScale = 0.08) {
  const dense = resamplePolyline(pts, 6.0);
  if (dense.length < 2) return null;
  const positions = [];
  const uvs = [];
  const indices = [];
  let accumLen = 0;

  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) {
      accumLen += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    }
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let tx = next[0] - prev[0];
    let tz = next[1] - prev[1];
    const tlen = Math.hypot(tx, tz) || 1;
    tx /= tlen;
    tz /= tlen;
    const nx = -tz * (width * 0.5);
    const nz = tx * (width * 0.5);

    const lx = x - nx, lz = z - nz;
    const rx = x + nx, rz = z + nz;
    positions.push(lx, yFn(lx, lz), lz);
    positions.push(rx, yFn(rx, rz), rz);
    uvs.push(accumLen * uvScale, 0, accumLen * uvScale, 1);

    if (i < dense.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      // Upward-facing (+Y normal) winding!
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const CAT_PALETTE = {
  residential: { wall: 0xe6dfd3, roof: 0x4b5c6d, label: 'Résidentiel' },
  agricultural: { wall: 0xd0d4d6, roof: 0x6c655e, label: 'Agricole / Hangar' },
  greenhouse: { wall: 0xdbeaf2, roof: 0xcfe4ee, label: 'Serre', transparent: true, opacity: 0.78 },
  annex: { wall: 0xdad3c7, roof: 0x676f78, label: 'Annexe / Dépendance' },
  public: { wall: 0xe8dcc4, roof: 0x3b4d5f, label: 'Public / Patrimoine' },
};

function makeCardSprite(text, bg = 'rgba(14,22,18,0.88)', border = 'rgba(234,179,56,0.65)') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(12, 10, 232, 44, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff8e2';
  ctx.font = 'bold 26px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set(95, 24, 1);
  return sp;
}

export async function loadAndBuildLayer1(scene, onProgress = () => {}) {
  onProgress('Chargement des données IGN (rayon 1 km)…', 20);
  const [terrainData, worldData] = await Promise.all([
    fetch('./data/terrain_1km.json?v=3d8').then(r => { if (!r.ok) throw new Error('terrain_1km.json ' + r.status); return r.json(); }),
    fetch('./data/world_1km.json?v=3d1').then(r => { if (!r.ok) throw new Error('world_1km.json ' + r.status); return r.json(); }),
  ]);

  onProgress('Chargement des textures procédurales…', 45);
  const texLoader = new THREE.TextureLoader();
  const loadTex = (url, linear = false, wrap = true) => new Promise((resolve) => {
    texLoader.load(url, (t) => {
      if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      else t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      t.anisotropy = 8;
      resolve(t);
    }, undefined, () => resolve(null));
  });

  const [pastureTex, cropTex, woodlandTex, gravelTex, roadTex, splatTex, occTex] = await Promise.all([
    loadTex('./assets/textures/pasture_meadow.jpg?v=11', false, true),
    loadTex('./assets/textures/wheat_stubble.jpg?v=11', false, true),
    loadTex('./assets/textures/woodland_floor.jpg?v=3d1', false, true),
    loadTex('./assets/textures/gravel_yard.jpg?v=11', false, true),
    loadTex('./assets/textures/rural_road.jpg?v=11', false, true),
    loadTex('./data/landcover_1km.png?v=3d1', true, false),
    loadTex('./data/surface_occluders_1km.png?v=3d19', true, false),
  ]);
  if (occTex) {
    occTex.minFilter = THREE.NearestFilter;
    occTex.magFilter = THREE.NearestFilter;
    occTex.generateMipmaps = false;
  }

  // Lazy-load high-res reference maps only when user toggles them ON
  const REF_ORDER = ['fields', 'elev', 'bldtypes', 'sursol', 'lidar', 'osm', 'sat', 'ign'];
  const refTexCache = { ign: null, sat: null, osm: null, lidar: null, sursol: null, bldtypes: null, elev: null, fields: null };
  const refUserVisible = { ign: false, sat: false, osm: false, lidar: false, sursol: false, bldtypes: false, elev: false, fields: false };
  let refOpacity = { ign: 0.90, sat: 0.90, osm: 0.90, lidar: 0.90, sursol: 0.90, bldtypes: 0.90, elev: 0.90, fields: 0.90 };
  let opaqueRefCoveringGround = false;
  let terrainHiddenByOpaqueRef = false;
  let terrainMeshRef = null;
  let reliefScale = 1.0;
  let layer3Active = false;
  let l1BuildingsUserVisible = true;
  let layer5RoadsActive = false;
  let l1RoadsUserVisible = true;
  const occFlagsUniform = { value: new THREE.Vector3(0, 0, 0) };

  const { grid_min, grid_max, nx, nz, heights_y } = terrainData;
  const gridSpan = grid_max - grid_min;

  function sampleRawElev(x, z) {
    const u = Math.max(0, Math.min(1, (x - grid_min) / gridSpan)) * (nx - 1);
    const v = Math.max(0, Math.min(1, (z - grid_min) / gridSpan)) * (nz - 1);
    const i0 = Math.floor(u), j0 = Math.floor(v);
    const i1 = Math.min(nx - 1, i0 + 1), j1 = Math.min(nz - 1, j0 + 1);
    const fu = u - i0, fv = v - j0;
    const h00 = heights_y[j0][i0];
    const h10 = heights_y[j0][i1];
    const h01 = heights_y[j1][i0];
    const h11 = heights_y[j1][i1];
    return (h00 * (1 - fu) + h10 * fu) * (1 - fv) + (h01 * (1 - fu) + h11 * fu) * fv;
  }

  function getTerrainHeight(x, z) {
    return sampleRawElev(x, z) * reliefScale;
  }

  // Precompute water polygon bounds & constant perimeter elevation for smooth zero-z-fight ponds
  const waterInfos = (worldData.water_surfaces || []).map((w) => {
    const ext = w.rings[0];
    const b = ringBounds(ext);
    const elevs = ext.map(([px, pz]) => sampleRawElev(px, pz)).sort((a, b) => a - b);
    const medianY = elevs[Math.floor(elevs.length / 2)] || 0;
    return { ...w, bounds: b, levelY: medianY - 0.12 };
  });

  function sampleTerrainWithPonds(x, z) {
    let y = sampleRawElev(x, z) * reliefScale;
    for (const w of waterInfos) {
      const b = w.bounds;
      if (x >= b.minX - 2 && x <= b.maxX + 2 && z >= b.minZ - 2 && z <= b.maxZ + 2) {
        if (pointInRings(x, z, w.rings)) {
          const pondY = reliefScale <= 0.001 ? -0.10 : w.levelY * reliefScale;
          y = Math.min(y, pondY - 0.85);
          break;
        }
      }
    }
    return y;
  }

  // ==================== ROOT LAYER GROUPS ====================
  const worldRoot = new THREE.Group();
  worldRoot.name = 'Heliniere_1km_Root';
  scene.add(worldRoot);

  const layer1Group = new THREE.Group();
  layer1Group.name = 'Layer1_SimpleMapAndBuildings';
  const terrainGroup = new THREE.Group();
  const roadsGroup = new THREE.Group();
  const waterGroup = new THREE.Group();
  const buildingsGroup = new THREE.Group();
  const simOverlapBuildingsGroup = new THREE.Group();
  const boundaryGroup = new THREE.Group();
  layer1Group.add(terrainGroup, roadsGroup, waterGroup, buildingsGroup, simOverlapBuildingsGroup, boundaryGroup);

  const refIgnGroup = new THREE.Group();
  refIgnGroup.name = 'Reference_IGN_Plan';
  refIgnGroup.visible = false;

  const refSatGroup = new THREE.Group();
  refSatGroup.name = 'Reference_Satellite';
  refSatGroup.visible = false;

  const refOsmGroup = new THREE.Group();
  refOsmGroup.name = 'Reference_OpenStreetMap';
  refOsmGroup.visible = false;

  const refLidarGroup = new THREE.Group();
  refLidarGroup.name = 'Reference_LiDAR_HD';
  refLidarGroup.visible = false;

  const refSursolGroup = new THREE.Group();
  refSursolGroup.name = 'Reference_Sursol_HD';
  refSursolGroup.visible = false;

  const refBldTypesGroup = new THREE.Group();
  refBldTypesGroup.name = 'Reference_Building_Types';
  refBldTypesGroup.visible = false;

  const refElevGroup = new THREE.Group();
  refElevGroup.name = 'Reference_Elevation_MNT';
  refElevGroup.visible = false;

  const refFieldsGroup = new THREE.Group();
  refFieldsGroup.name = 'Reference_Fields_Crops';
  refFieldsGroup.visible = false;

  // Future Step Hooks (ready for Steps 2, 3, 9, 10)
  const layer2Group = new THREE.Group(); layer2Group.name = 'Layer2_VegetationAndRocks'; layer2Group.visible = false;
  const layer3Group = new THREE.Group(); layer3Group.name = 'Layer3_AdvancedBuildings'; layer3Group.visible = false;
  const layer4Group = new THREE.Group(); layer4Group.name = 'Layer4_StreetViewDetails'; layer4Group.visible = false;
  const layer5Group = new THREE.Group(); layer5Group.name = 'Layer5_DetailedSurfaces'; layer5Group.visible = false;
  const layer6Group = new THREE.Group(); layer6Group.name = 'Layer6_Basic3DModels'; layer6Group.visible = false;
  const layer7Group = new THREE.Group(); layer7Group.name = 'Layer7_NPCs'; layer7Group.visible = false;
  const layer8Group = new THREE.Group(); layer8Group.name = 'Layer8_StreetRealism'; layer8Group.visible = false;
  const layer9Group = new THREE.Group(); layer9Group.name = 'Layer9_NPCsAndAnimals'; layer9Group.visible = false;
  const layer10Group = new THREE.Group(); layer10Group.name = 'Layer10_Photorealistic'; layer10Group.visible = false;

  // Highlight outline for clicked building
  const highlightGroup = new THREE.Group();
  highlightGroup.name = 'Building_Highlight';

  worldRoot.add(layer1Group, refIgnGroup, refSatGroup, refOsmGroup, refLidarGroup, refSursolGroup, refBldTypesGroup, refElevGroup, refFieldsGroup, layer2Group, layer3Group, layer4Group, layer5Group, layer6Group, layer7Group, layer8Group, layer9Group, layer10Group, highlightGroup);

  // ==================== TERRAIN MATERIAL (100% REGENERATED PROCEDURAL BLEND!) ====================
  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: 4,
    polygonOffsetUnits: 6,
  });

  if (pastureTex && cropTex && woodlandTex && gravelTex && splatTex) {
    // Keep textures linear-decoded automatically by Three.js SRGBColorSpace (NO manual pow 2.2!)
    // Use bright, balanced natural Mayenne colors so Layer 1 reads crisply from every altitude.
    terrainMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSplat = { value: splatTex };
      shader.uniforms.uOccMask = { value: occTex || splatTex };
      shader.uniforms.uOccFlags = occFlagsUniform;
      shader.uniforms.uHasOcc = { value: occTex ? 1.0 : 0.0 };
      shader.uniforms.uTexPasture = { value: pastureTex };
      shader.uniforms.uTexCrop = { value: cropTex };
      shader.uniforms.uTexWood = { value: woodlandTex };
      shader.uniforms.uTexYard = { value: gravelTex };

      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec2 vWorldXZ;\nvarying vec2 vSplatUv;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 wPosL1 = modelMatrix * vec4(transformed, 1.0);\nvWorldXZ = wPosL1.xz;\nvSplatUv = vec2((wPosL1.x + 1000.0) / 2000.0, (1000.0 - wPosL1.z) / 2000.0);`);

      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform sampler2D uSplat;
uniform sampler2D uOccMask;
uniform vec3 uOccFlags;
uniform float uHasOcc;
uniform sampler2D uTexPasture;
uniform sampler2D uTexCrop;
uniform sampler2D uTexWood;
uniform sampler2D uTexYard;
varying vec2 vWorldXZ;
varying vec2 vSplatUv;`)
        .replace('#include <map_fragment>', `#include <map_fragment>
if (uHasOcc > 0.5) {
  vec3 occM = texture2D(uOccMask, vSplatUv).rgb;
  if (dot(occM, uOccFlags) > 0.45) discard;
}
vec4 sw = texture2D(uSplat, vSplatUv);
float swSum = max(0.001, sw.r + sw.g + sw.b + sw.a);
sw /= swSum;
// Dual-scale sampling eliminates artificial tiling stripes from high altitude
vec3 pastDetail = 0.65 * texture2D(uTexPasture, vWorldXZ * 0.011).rgb + 0.35 * texture2D(uTexPasture, vWorldXZ * 0.037).rgb;
vec3 cropDetail = 0.60 * texture2D(uTexCrop, vWorldXZ * 0.010).rgb + 0.40 * texture2D(uTexCrop, vWorldXZ * 0.031 + vec2(0.3, 0.7)).rgb;
vec3 woodDetail = 0.70 * texture2D(uTexWood, vWorldXZ * 0.016).rgb + 0.30 * texture2D(uTexWood, vWorldXZ * 0.043).rgb;
vec3 yardDetail = texture2D(uTexYard, vWorldXZ * 0.028).rgb;
// Ensure bright daylight Mayenne palette (textures are decoded sRGB->linear by sampler2D; gentle lift if WebGL uses linear)
vec3 cPast = mix(vec3(0.20, 0.33, 0.11), pastDetail * 1.15, 0.55);
vec3 cCrop = mix(vec3(0.46, 0.39, 0.22), cropDetail * 1.08, 0.48);
vec3 cWood = mix(vec3(0.11, 0.20, 0.08), woodDetail * 1.15, 0.50);
vec3 cYard = mix(vec3(0.48, 0.44, 0.36), yardDetail * 1.10, 0.52);
vec3 blended = cPast * sw.r + cCrop * sw.g + cWood * sw.b + cYard * sw.a;
diffuseColor.rgb *= blended;`);
    };
  } else {
    terrainMat.color.setHex(0x7d9956);
  }

  const skirtMat = new THREE.MeshStandardMaterial({ color: 0x3b3328, roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide });
  const roadMatDept = new THREE.MeshStandardMaterial({ map: roadTex, color: 0x626870, roughness: 0.86, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const roadMatLocal = new THREE.MeshStandardMaterial({ map: roadTex, color: 0x9aa0a8, roughness: 0.88, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -2 });
  const roadMatTrack = new THREE.MeshStandardMaterial({ map: gravelTex, color: 0xd0be9a, roughness: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -1 });
  const roadMatPath = new THREE.MeshStandardMaterial({ map: gravelTex, color: 0xb69c74, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -1 });
  if (roadTex) { roadTex.repeat.set(1, 1); }

  // Subtle procedural water ripple bump texture for crisp pond/lake/stream light play
  const waterBumpC = document.createElement('canvas');
  waterBumpC.width = waterBumpC.height = 128;
  const wbCtx = waterBumpC.getContext('2d');
  wbCtx.fillStyle = '#808080'; wbCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    const wave = Math.sin(y * 0.25) * 28 + Math.cos(y * 0.12) * 18;
    const v = Math.max(0, Math.min(255, Math.round(128 + wave)));
    wbCtx.fillStyle = `rgb(${v},${v},${v})`;
    wbCtx.fillRect(0, y, 128, 2);
  }
  const waterBumpTex = new THREE.CanvasTexture(waterBumpC);
  waterBumpTex.wrapS = waterBumpTex.wrapT = THREE.RepeatWrapping;
  waterBumpTex.repeat.set(8, 8);
  waterBumpTex.colorSpace = THREE.NoColorSpace;

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2f7ea8, roughness: 0.18, metalness: 0.24,
    bumpMap: waterBumpTex, bumpScale: 0.08,
    polygonOffset: true, polygonOffsetFactor: -1,
  });
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x766c50, roughness: 0.96 });
  const streamMat = new THREE.MeshStandardMaterial({
    color: 0x3a8eb8, roughness: 0.20, metalness: 0.20,
    bumpMap: waterBumpTex, bumpScale: 0.06,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2,
  });

  const edgeLineMat = new THREE.LineBasicMaterial({ color: 0x2a3136, transparent: true, opacity: 0.48 });
  const overlapEdgeMat = new THREE.LineBasicMaterial({ color: 0x6b4b1e, transparent: true, opacity: 0.6 });

  const refIgnMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: refOpacity.ign,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const refSatMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: refOpacity.sat,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  const refOsmMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: refOpacity.osm,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  });
  const refLidarMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: refOpacity.lidar,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -7,
    polygonOffsetUnits: -7,
  });
  const refSursolMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: refOpacity.sursol,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -7,
    polygonOffsetUnits: -7,
  });
  const refBldTypesMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: refOpacity.bldtypes,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -8,
    polygonOffsetUnits: -8,
  });
  const refElevMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: refOpacity.elev,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -9,
    polygonOffsetUnits: -9,
  });
  const refFieldsMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: refOpacity.fields,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -10,
    polygonOffsetUnits: -10,
  });

  // Precompute building metadata + bounding boxes for instant clicking
  const buildingMeta = (worldData.buildings || []).map((b) => {
    const bounds = ringBounds(b.rings[0]);
    const ext = b.rings[0];
    const elevs = ext.map(([px, pz]) => sampleRawElev(px, pz)).sort((a, b) => a - b);
    const minY = elevs[0] || 0;
    const maxY = elevs[elevs.length - 1] || 0;
    const medY = elevs[Math.floor(elevs.length / 2)] || 0;
    const topRelY = Math.max(maxY + 2.2, medY + (b.h || 5.0));
    const botRelY = minY - 2.8;
    return { ...b, bounds, minY, maxY, medY, topRelY, botRelY };
  });

  let refIgnMesh = null;
  let refSatMesh = null;
  let refOsmMesh = null;
  let refLidarMesh = null;
  let refSursolMesh = null;
  let refBldTypesMesh = null;
  let refElevMesh = null;
  let refFieldsMesh = null;

  function clearGroup(grp) {
    while (grp.children.length) {
      const c = grp.children.pop();
      if (c.geometry) c.geometry.dispose();
    }
  }

  function buildAllGeometry() {
    clearGroup(terrainGroup);
    clearGroup(roadsGroup);
    clearGroup(waterGroup);
    clearGroup(buildingsGroup);
    clearGroup(simOverlapBuildingsGroup);
    clearGroup(boundaryGroup);
    clearGroup(refIgnGroup);
    clearGroup(refSatGroup);
    clearGroup(refOsmGroup);
    clearGroup(refLidarGroup);
    clearGroup(refSursolGroup);
    clearGroup(refBldTypesGroup);
    clearGroup(refElevGroup);
    clearGroup(refFieldsGroup);

    // 1. Terrain disk (192 segs -> crisp 10m LiDAR HD MNT relief!) + diorama rim skirt
    const terrainGeo = buildTerrainDiskGeometry(192, sampleTerrainWithPonds);
    terrainMeshRef = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMeshRef.receiveShadow = true;
    terrainMeshRef.visible = !terrainHiddenByOpaqueRef;
    terrainGroup.add(terrainMeshRef);

    const minWorldElev = (worldData.meta.elev_min_m - worldData.meta.base_elev_m) * reliefScale;
    const skirtGeo = buildDioramaSkirtGeometry(128, minWorldElev - 14, sampleTerrainWithPonds);
    terrainGroup.add(new THREE.Mesh(skirtGeo, skirtMat));

    // 2. Draped Reference Map Meshes (strict renderOrder 20..27!)
    const refGeoIgn = buildTerrainDiskGeometry(140, (x, z) => getTerrainHeight(x, z) + 0.45);
    refIgnMesh = new THREE.Mesh(refGeoIgn, refIgnMat);
    refIgnMesh.renderOrder = 20;
    refIgnGroup.add(refIgnMesh);

    const refGeoSat = buildTerrainDiskGeometry(140, (x, z) => getTerrainHeight(x, z) + 0.55);
    refSatMesh = new THREE.Mesh(refGeoSat, refSatMat);
    refSatMesh.renderOrder = 21;
    refSatGroup.add(refSatMesh);

    const refGeoOsm = buildTerrainDiskGeometry(140, (x, z) => getTerrainHeight(x, z) + 0.62);
    refOsmMesh = new THREE.Mesh(refGeoOsm, refOsmMat);
    refOsmMesh.renderOrder = 22;
    refOsmGroup.add(refOsmMesh);

    const refGeoLidar = buildTerrainDiskGeometry(140, (x, z) => getTerrainHeight(x, z) + 0.66);
    refLidarMesh = new THREE.Mesh(refGeoLidar, refLidarMat);
    refLidarMesh.renderOrder = 23;
    refLidarGroup.add(refLidarMesh);

    const refGeoSursol = buildTerrainDiskGeometry(140, (x, z) => getTerrainHeight(x, z) + 0.68);
    refSursolMesh = new THREE.Mesh(refGeoSursol, refSursolMat);
    refSursolMesh.renderOrder = 24;
    refSursolGroup.add(refSursolMesh);

    const refGeoBldTypes = buildTerrainDiskGeometry(140, (x, z) => getTerrainHeight(x, z) + 0.70);
    refBldTypesMesh = new THREE.Mesh(refGeoBldTypes, refBldTypesMat);
    refBldTypesMesh.renderOrder = 25;
    refBldTypesGroup.add(refBldTypesMesh);

    const refGeoElev = buildTerrainDiskGeometry(140, (x, z) => getTerrainHeight(x, z) + 0.74);
    refElevMesh = new THREE.Mesh(refGeoElev, refElevMat);
    refElevMesh.renderOrder = 26;
    refElevGroup.add(refElevMesh);

    const refGeoFields = buildTerrainDiskGeometry(140, (x, z) => getTerrainHeight(x, z) + 0.78);
    refFieldsMesh = new THREE.Mesh(refGeoFields, refFieldsMat);
    refFieldsMesh.renderOrder = 27;
    refFieldsGroup.add(refFieldsMesh);

    // 3. Roads (merged per tier for minimal draw calls!)
    const tierBuckets = { dept: [], local: [], track: [], path: [] };
    const tierOffsets = { dept: 0.36, local: 0.32, track: 0.28, path: 0.24 };
    for (const r of (worldData.roads || [])) {
      const tier = tierBuckets[r.tier] ? r.tier : 'local';
      const yOff = tierOffsets[tier];
      const g = buildRibbonGeometry(r.pts, (r.width || 4.0) * 1.15, (x, z) => getTerrainHeight(x, z) + yOff, 0.06);
      if (g) tierBuckets[tier].push(g);
    }
    const tierMats = { dept: roadMatDept, local: roadMatLocal, track: roadMatTrack, path: roadMatPath };
    for (const tier of ['path', 'track', 'local', 'dept']) {
      const merged = mergeSimpleGeometries(tierBuckets[tier]);
      if (merged) {
        const m = new THREE.Mesh(merged, tierMats[tier]);
        m.receiveShadow = true;
        roadsGroup.add(m);
      }
    }

    // 4. Water surfaces (horizontal flat lakes/ponds + bank rim) & streams
    const pondGeos = [];
    const bankGeos = [];
    for (const w of waterInfos) {
      try {
        const shape = makeShapeFromRings(w.rings);
        const pGeo = new THREE.ShapeGeometry(shape, 1);
        pGeo.rotateX(-Math.PI / 2);
        const py = reliefScale <= 0.001 ? 0.06 : w.levelY * reliefScale;
        pGeo.translate(0, py, 0);
        pondGeos.push(pGeo);

        const bGeo = new THREE.ShapeGeometry(shape, 1);
        bGeo.rotateX(-Math.PI / 2);
        bGeo.translate(0, py - 0.08, 0);
        bankGeos.push(bGeo);
      } catch {
        // skip invalid degenerate polygon
      }
    }
    const mergedPonds = mergeSimpleGeometries(pondGeos);
    if (mergedPonds) {
      const pm = new THREE.Mesh(mergedPonds, waterMat);
      pm.receiveShadow = true;
      waterGroup.add(pm);
    }
    const mergedBanks = mergeSimpleGeometries(bankGeos);
    if (mergedBanks) waterGroup.add(new THREE.Mesh(mergedBanks, bankMat));

    const streamGeos = [];
    for (const s of (worldData.streams || [])) {
      const sg = buildRibbonGeometry(s.pts, 2.6, (x, z) => getTerrainHeight(x, z) + 0.11, 0.08);
      if (sg) streamGeos.push(sg);
    }
    const mergedStreams = mergeSimpleGeometries(streamGeos);
    if (mergedStreams) waterGroup.add(new THREE.Mesh(mergedStreams, streamMat));

    // 5. Buildings (merged per category for walls + roofs + crisp edge lines!)
    const wallBuckets = {};
    const roofBuckets = {};
    const edgePositions = [];
    const overlapWallBuckets = {};
    const overlapRoofBuckets = {};
    const overlapEdgePositions = [];

    for (const b of buildingMeta) {
      try {
        const cat = CAT_PALETTE[b.cat] ? b.cat : 'residential';
        const botY = b.minY * reliefScale - 2.8;
        const topY = Math.max(b.maxY * reliefScale + 2.2, b.medY * reliefScale + (b.h || 5.0));
        const depth = Math.max(1.5, topY - botY);
        const shape = makeShapeFromRings(b.rings);

        // Extruded solid mass
        const extGeo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
        extGeo.rotateX(-Math.PI / 2);
        extGeo.translate(0, botY, 0);

        // Distinct subtle roof cap slightly above topY so roofs read clearly from aerial/top-down views
        const roofGeo = new THREE.ShapeGeometry(shape, 1);
        roofGeo.rotateX(-Math.PI / 2);
        roofGeo.translate(0, topY + 0.04, 0);

        // Crisp architectural edges
        const edges = new THREE.EdgesGeometry(extGeo, 28);
        const ep = edges.attributes.position.array;
        if (b.simOverlap) {
          (overlapWallBuckets[cat] ||= []).push(extGeo);
          (overlapRoofBuckets[cat] ||= []).push(roofGeo);
          for (let k = 0; k < ep.length; k++) overlapEdgePositions.push(ep[k]);
        } else {
          (wallBuckets[cat] ||= []).push(extGeo);
          (roofBuckets[cat] ||= []).push(roofGeo);
          for (let k = 0; k < ep.length; k++) edgePositions.push(ep[k]);
        }
        edges.dispose();
      } catch {
        // skip invalid degenerate footprint
      }
    }

    const addBuildingBatch = (wBuckets, rBuckets, edgesArr, parent, eMat) => {
      for (const cat of Object.keys(wBuckets)) {
        const pal = CAT_PALETTE[cat];
        const wMerged = mergeSimpleGeometries(wBuckets[cat]);
        if (wMerged) {
          const wm = new THREE.MeshStandardMaterial({
            color: pal.wall,
            roughness: 0.85,
            metalness: cat === 'agricultural' ? 0.12 : 0.04,
            transparent: !!pal.transparent,
            opacity: pal.opacity ?? 1.0,
          });
          const mesh = new THREE.Mesh(wMerged, wm);
          mesh.castShadow = !pal.transparent;
          mesh.receiveShadow = true;
          parent.add(mesh);
        }
        const rMerged = mergeSimpleGeometries(rBuckets[cat] || []);
        if (rMerged) {
          const rm = new THREE.MeshStandardMaterial({
            color: pal.roof,
            roughness: 0.72,
            metalness: cat === 'greenhouse' ? 0.18 : 0.08,
            transparent: !!pal.transparent,
            opacity: pal.opacity ?? 1.0,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          });
          const rmesh = new THREE.Mesh(rMerged, rm);
          rmesh.castShadow = !pal.transparent;
          rmesh.receiveShadow = true;
          parent.add(rmesh);
        }
      }
      if (edgesArr.length) {
        const eg = new THREE.BufferGeometry();
        eg.setAttribute('position', new THREE.Float32BufferAttribute(edgesArr, 3));
        parent.add(new THREE.LineSegments(eg, eMat));
      }
    };

    addBuildingBatch(wallBuckets, roofBuckets, edgePositions, buildingsGroup, edgeLineMat);
    addBuildingBatch(overlapWallBuckets, overlapRoofBuckets, overlapEdgePositions, simOverlapBuildingsGroup, overlapEdgeMat);

    // 6. Crisp 1 km circular boundary ring + cardinal ground markers (N/E/S/W)
    const ringPts = [];
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      const rx = Math.cos(a) * RADIUS_M;
      const rz = Math.sin(a) * RADIUS_M;
      ringPts.push(new THREE.Vector3(rx, getTerrainHeight(rx, rz) + 1.2, rz));
    }
    boundaryGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(ringPts),
      new THREE.LineBasicMaterial({ color: 0xeab338, transparent: true, opacity: 0.88 })
    ));

    const cardinals = [
      ['N', 0, -RADIUS_M - 36],
      ['S', 0, RADIUS_M + 36],
      ['E', RADIUS_M + 36, 0],
      ['O', -RADIUS_M - 36, 0],
    ];
    for (const [txt, cx, cz] of cardinals) {
      const sp = makeCardSprite(txt);
      sp.scale.set(60, 18, 1);
      sp.position.set(cx, getTerrainHeight(cx, cz) + 22, cz);
      boundaryGroup.add(sp);
    }
  }

  onProgress('Construction Layer 1 (terrain, routes, eau, bâtiments)…', 75);
  buildAllGeometry();

  // Compute Farm Sim exact anchor from real IGN Hangar B in world_1km.json!
  const hangarB = buildingMeta.find(b => b.id === 'BATIMENT0000000338578662');
  const farmSimAnchor = hangarB
    ? {
        x: hangarB.cx,
        z: hangarB.cz,
        y: sampleRawElev(hangarB.cx, hangarB.cz),
        // In simulation-ferme config.js, Hangar B center is (14, 14) with scale ~0.77
        scale: 0.77,
      }
    : { x: 55.9, z: -47.8, y: 0, scale: 0.77 };

  function ensureRefLoaded(which) {
    if (refTexCache[which]) return Promise.resolve(refTexCache[which]);
    const urls = {
      ign: './assets/maps/ign_plan_1km.jpg?v=3d1',
      sat: './assets/maps/satellite_1km.jpg?v=3d1',
      osm: './assets/maps/osm_1km.jpg?v=3d6',
      lidar: './assets/maps/lidar_hd_1km.jpg?v=3d8',
      sursol: './assets/maps/lidar_mns_shadow_1km.jpg?v=3d9',
      bldtypes: './assets/maps/building_types_1km.jpg?v=3d8',
      elev: './assets/maps/elevation_mnt_1km.jpg?v=3d8',
      fields: './assets/maps/fields_crops_1km.jpg?v=3d11',
    };
    const mats = {
      ign: refIgnMat, sat: refSatMat, osm: refOsmMat,
      lidar: refLidarMat, sursol: refSursolMat, bldtypes: refBldTypesMat, elev: refElevMat, fields: refFieldsMat,
    };
    const url = urls[which];
    if (!url) return Promise.resolve(null);
    return loadTex(url, false, false).then((tex) => {
      if (!tex) return null;
      refTexCache[which] = tex;
      mats[which].map = tex;
      mats[which].needsUpdate = true;
      return tex;
    });
  }

  function getRefMaps() {
    return {
      grps: {
        ign: refIgnGroup, sat: refSatGroup, osm: refOsmGroup,
        lidar: refLidarGroup, sursol: refSursolGroup, bldtypes: refBldTypesGroup, elev: refElevGroup, fields: refFieldsGroup,
      },
      mats: {
        ign: refIgnMat, sat: refSatMat, osm: refOsmMat,
        lidar: refLidarMat, sursol: refSursolMat, bldtypes: refBldTypesMat, elev: refElevMat, fields: refFieldsMat,
      },
    };
  }

  function syncReferenceStack() {
    const { grps, mats } = getRefMaps();
    let occluded = false;
    opaqueRefCoveringGround = false;
    for (const key of REF_ORDER) {
      const grp = grps[key];
      const mat = mats[key];
      if (!grp || !mat) continue;
      if (!refUserVisible[key] || !refTexCache[key] || occluded) {
        grp.visible = false;
        continue;
      }
      const isOpaque = refOpacity[key] >= 0.995;
      if (mat.transparent === isOpaque || mat.depthWrite !== isOpaque) {
        mat.transparent = !isOpaque;
        mat.depthWrite = isOpaque;
        mat.needsUpdate = true;
      }
      mat.opacity = refOpacity[key];
      grp.visible = true;
      if (isOpaque) {
        occluded = true;
        opaqueRefCoveringGround = true;
      }
    }
  }

  function setReferenceVisible(which, visible) {
    if (!(which in refUserVisible)) return;
    refUserVisible[which] = Boolean(visible);
    if (visible) {
      ensureRefLoaded(which).then(() => { syncReferenceStack(); });
    } else {
      syncReferenceStack();
    }
  }

  function setReferenceOpacity(which, opacity) {
    const val = Math.max(0.05, Math.min(1, opacity));
    refOpacity[which] = val;
    syncReferenceStack();
  }

  function isOpaqueReferenceCoveringGround() {
    return opaqueRefCoveringGround;
  }

  function setTerrainHiddenByOpaqueRef(hidden) {
    terrainHiddenByOpaqueRef = Boolean(hidden);
    if (terrainMeshRef) terrainMeshRef.visible = !terrainHiddenByOpaqueRef;
    syncRoadsVisibility();
  }

  function setTerrainOcclusionFlags(fieldsOn, l5GardensOn, l5NaturalOn) {
    occFlagsUniform.value.set(fieldsOn ? 1.0 : 0.0, l5GardensOn ? 1.0 : 0.0, l5NaturalOn ? 1.0 : 0.0);
  }

  function syncBuildingsVisibility() {
    const showL1 = l1BuildingsUserVisible && !layer3Active;
    buildingsGroup.visible = showL1;
    simOverlapBuildingsGroup.visible = showL1 && !simOverlapBuildingsGroup.userData.hiddenBySim;
  }

  function syncRoadsVisibility() {
    roadsGroup.visible = l1RoadsUserVisible && !layer5RoadsActive && !terrainHiddenByOpaqueRef;
  }

  function setSubLayerVisibility(key, visible) {
    if (key === 'terrain') terrainGroup.visible = visible;
    else if (key === 'roads') {
      l1RoadsUserVisible = visible;
      syncRoadsVisibility();
    } else if (key === 'water') waterGroup.visible = visible;
    else if (key === 'buildings') {
      l1BuildingsUserVisible = visible;
      syncBuildingsVisibility();
    } else if (key === 'boundary') boundaryGroup.visible = visible;
    else if (key === 'layer1') layer1Group.visible = visible;
  }

  function setLayer3Active(active) {
    layer3Active = active;
    syncBuildingsVisibility();
  }

  function setLayer5RoadsActive(active) {
    layer5RoadsActive = active;
    syncRoadsVisibility();
  }

  function setFarmSimActive(active) {
    simOverlapBuildingsGroup.userData.hiddenBySim = active;
    syncBuildingsVisibility();
  }

  function setReliefScale(scale) {
    const clamped = Math.max(0, Math.min(3, Number(scale)));
    if (Math.abs(reliefScale - clamped) < 0.001) return;
    reliefScale = clamped;
    buildAllGeometry();
    syncBuildingsVisibility();
    syncRoadsVisibility();
    clearHighlight();
  }

  function setFlatMode(flat) {
    setReliefScale(flat ? 0 : 1);
  }

  function clearHighlight() {
    clearGroup(highlightGroup);
  }

  function highlightBuilding(b) {
    clearHighlight();
    if (!b) return;
    const topY = Math.max(b.maxY * reliefScale + 2.2, b.medY * reliefScale + (b.h || 5.0)) + 0.55;
    const pts = b.rings[0].map(([x, z]) => new THREE.Vector3(x, topY, z));
    highlightGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xfacc15, linewidth: 2 })
    ));
    const shape = makeShapeFromRings(b.rings);
    const cap = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 1),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })
    );
    cap.rotation.x = -Math.PI / 2;
    cap.position.y = topY - 0.1;
    highlightGroup.add(cap);
  }

  function pickBuildingAtRay(raycaster) {
    // Intersect terrain first (fast) and also building groups
    const targets = [buildingsGroup, terrainGroup];
    if (simOverlapBuildingsGroup.visible) targets.unshift(simOverlapBuildingsGroup);
    const hits = raycaster.intersectObjects(targets, true);
    if (!hits.length) return null;
    const hitPt = hits[0].point;
    for (const b of buildingMeta) {
      const bb = b.bounds;
      if (hitPt.x < bb.minX - 1.5 || hitPt.x > bb.maxX + 1.5 || hitPt.z < bb.minZ - 1.5 || hitPt.z > bb.maxZ + 1.5) continue;
      if (pointInRings(hitPt.x, hitPt.z, b.rings)) {
        return { ...b, catLabel: (CAT_PALETTE[b.cat] || CAT_PALETTE.residential).label };
      }
    }
    return null;
  }

  onProgress('Prêt !', 100);

  return {
    meta: worldData.meta,
    labels: worldData.labels || [],
    buildings: buildingMeta,
    farmSimAnchor,
    getTerrainHeight,
    setReferenceVisible,
    setReferenceOpacity,
    setSubLayerVisibility,
    setFarmSimActive,
    setLayer3Active,
    setLayer5RoadsActive,
    isOpaqueReferenceCoveringGround,
    setTerrainHiddenByOpaqueRef,
    setTerrainOcclusionFlags,
    setReliefScale,
    setFlatMode,
    getReliefScale: () => reliefScale,
    pickBuildingAtRay,
    highlightBuilding,
    clearHighlight,
    groups: {
      worldRoot,
      layer1Group,
      terrainGroup,
      roadsGroup,
      waterGroup,
      buildingsGroup,
      simOverlapBuildingsGroup,
      boundaryGroup,
      refIgnGroup,
      refSatGroup,
      refOsmGroup,
      refLidarGroup,
      refSursolGroup,
      refBldTypesGroup,
      refElevGroup,
      refFieldsGroup,
      layer2Group,
      layer3Group,
      layer4Group,
      layer5Group,
      layer6Group,
      layer7Group,
      layer8Group,
      layer9Group,
      layer10Group,
    },
  };
}
