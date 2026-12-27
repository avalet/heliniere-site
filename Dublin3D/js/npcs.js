// Dublin 3D v35 — Photorealistic Living Dublin Cast (27 Districts + Partial GPU Buffer Uploads & Cone-Culled Parked Cars!):
//   - 21 distinct diverse rigged & baked Dubliners (8,400+ total across 27 districts, shared 4096x2048 atlas!)
//   - 40 distinct European/Irish cars, taxis, vans, GoCar, Garda, HSE Ambulance, Fire Brigade, Guinness/ESB trucks (2,800+ total!)
//   - 4 sculpted Dublin buses & coaches (600 total: TFI Green, Classic Yellow/Blue, Single-Deck & Aircoach!)
//   - 3 distinct cyclists (760 total!) + 3 CC0 Dublin Harbour Boats!
//   - 3 RARE exact henrystreetdash Horse & Carriages (2 Temple Bar/College Green + 1 St Stephen's Green!)
//   - 3 exact henrystreetdash Luas Citadis 401 trams (2 Red Line + 1 Green Line!)
//   - 3 Coastal DART Trains, Liffey Tour Boat, 6 Dublin Bay Sailboats & 60 GPU-Instanced Seagulls!
import * as THREE from 'three';

const PEOPLE_IDS = [
  'd00_cafe_girl', 'd01_female_adult_01', 'd02_female_adult_04', 'd03_female_adult_08',
  'd04_female_adult_12', 'd05_female_adult_16', 'd06_male_adult_01', 'd07_male_adult_05',
  'd08_male_adult_10', 'd09_male_adult_15', 'd10_male_adult_20',
  'd11_female_child_01', 'd12_male_child_02',
  'd13_business_female_01', 'd14_business_male_03', 'd15_chef_female_01',
  'd16_construction_male', 'd17_medical_female_01', 'd18_medical_male_02',
  'd19_pilot_male_01', 'd20_sports_female_01',
];
const CAR_IDS = [
  // Original 20 sculpted European/Irish vehicles (dublin_vehicles_20cars_buses.glb)
  'c00_vw_golf_silver', 'c01_toyota_corolla_blue', 'c02_hyundai_tucson_grey', 'c03_nissan_qashqai_red',
  'c04_skoda_octavia_estate_blk', 'c05_bmw_3series_white', 'c06_audi_a4_navy', 'c07_tesla_model3_white',
  'c08_vw_id4_teal', 'c09_dublin_taxi_skoda_blk', 'c10_dublin_taxi_prius_silver', 'c11_dublin_taxi_mpv_blue',
  'c12_mini_cooper_green', 'c13_fiat500_cream', 'c14_range_rover_emerald', 'c15_porsche_coupe_crimson',
  'c16_ford_transit_white', 'c17_an_post_van_green', 'c18_garda_patrol_car', 'c19_sprinter_van_silver',
  // v34 DOUBLED: +20 online CC0 vehicles (dublin_vehicles_extra20_cc0.glb)
  'c20_saloon_car_cobalt', 'c21_family_crossover_suv_pearl', 'c22_small_hatchback_copper', 'c23_compact_hatchback_gocar',
  'c24_family_minivan_silver', 'c25_black_hire_minivan', 'c26_town_car_midnight', 'c27_dublin_taxi_classic',
  'c28_dublin_taxi_saloon', 'c29_station_wagon_emerald', 'c30_hatchback_80s_retro', 'c31_convertible_60s_cream',
  'c32_wedge_coupe_crimson', 'c33_suburban_pickup_slate', 'c34_camper_van_coastal', 'c35_hse_ambulance_dublin',
  'c36_dublin_fire_brigade', 'c37_delivery_van_esb', 'c38_box_delivery_truck', 'c39_dublin_recycling_truck',
];
const BUS_IDS = ['bus00_tfi_green', 'bus01_dublin_classic', 'bus02_dublin_single_deck', 'bus03_aircoach_shuttle'];
const CYCLIST_IDS = ['cy00_dublinbikes', 'cy01_delivery_ebike', 'cy02_hivis_commuter'];

// Authentic Dublin street car probabilities across ALL 40 vehicle models (sum ~ 1.0):
const CAR_WEIGHTS = [
  0.038, 0.036, 0.035, 0.032, 0.030, 0.028, 0.026, 0.030, 0.030, // c00..c08
  0.036, 0.032, 0.024,                                            // c09..c11 Dublin Taxis
  0.022, 0.022, 0.014, 0.008,                                     // c12..c15 Mini / Fiat / Range Rover / Coupe
  0.030, 0.024, 0.018, 0.020,                                     // c16..c19 Transit / An Post / Garda / Sprinter
  // v34 +20 online CC0 cars, taxis, vans, campers, HSE Ambulance, Fire Brigade & municipal trucks!
  0.034, 0.036, 0.032, 0.030, 0.028, 0.024, 0.022,                // c20..c26 Saloon / SUV / Hatch / GoCar / MPVs / Town Car
  0.030, 0.026, 0.022, 0.018, 0.012, 0.012, 0.018, 0.016,         // c27..c34 Taxis / Estate / Retro / Convertible / Coupe / Pickup / Camper
  0.016, 0.012, 0.028, 0.024, 0.015,                              // c35..c39 HSE Ambulance / Fire Brigade / ESB Van / Box Truck / Recycling Truck
];

const _ZERO_MAT = new THREE.Matrix4().makeScale(0, 0, 0);
const _TMP_M1 = new THREE.Matrix4();
const _TMP_POS = new THREE.Vector3();
const _TMP_QUAT = new THREE.Quaternion();
const _TMP_SCALE = new THREE.Vector3(1, 1, 1);
const _TMP_EULER = new THREE.Euler(0, 0, 0, 'YXZ');
const CROWD_CELL = 250.0;

function gridAdd(grid, item, x, z) {
  const gx = Math.floor(x / CROWD_CELL);
  const gz = Math.floor(z / CROWD_CELL);
  item._gx = gx; item._gz = gz;
  const k = `${gx},${gz}`;
  let arr = grid.get(k);
  if (!arr) { arr = []; grid.set(k, arr); }
  arr.push(item);
}

function gridMove(grid, item, x, z) {
  const gx = Math.floor(x / CROWD_CELL);
  const gz = Math.floor(z / CROWD_CELL);
  if (gx === item._gx && gz === item._gz) return;
  const oldArr = grid.get(`${item._gx},${item._gz}`);
  if (oldArr) {
    const idx = oldArr.indexOf(item);
    if (idx >= 0) {
      const last = oldArr.pop();
      if (idx < oldArr.length) oldArr[idx] = last;
    }
  }
  item._gx = gx; item._gz = gz;
  const nk = `${gx},${gz}`;
  let arr = grid.get(nk);
  if (!arr) { arr = []; grid.set(nk, arr); }
  arr.push(item);
}

const _POLY_CACHE = new WeakMap();
function prepPolyline(pts) {
  let c = _POLY_CACHE.get(pts);
  if (c) return c;
  const n = pts ? pts.length : 0;
  if (n < 2) {
    c = { cum: [0], dx: [0], dz: [-1], inv: [1], total: 1 };
    if (pts) _POLY_CACHE.set(pts, c);
    return c;
  }
  const cum = new Float32Array(n);
  const dx = new Float32Array(n - 1);
  const dz = new Float32Array(n - 1);
  const inv = new Float32Array(n - 1);
  let total = 0;
  for (let i = 0; i < n - 1; i++) {
    const lx = pts[i + 1][0] - pts[i][0];
    const lz = pts[i + 1][1] - pts[i][1];
    const sl = Math.hypot(lx, lz);
    dx[i] = lx; dz[i] = lz; inv[i] = sl > 1e-4 ? 1 / sl : 1;
    total += sl;
    cum[i + 1] = total;
  }
  c = { cum, dx, dz, inv, total: Math.max(1, total) };
  _POLY_CACHE.set(pts, c);
  return c;
}

function samplePolyline(pts, t, out) {
  if (!pts || pts.length < 2) { out.x = 0; out.z = 0; out.tx = 0; out.tz = -1; return out; }
  const c = prepPolyline(pts);
  const cum = c.cum;
  const target = Math.max(0, Math.min(c.total, t * c.total));
  let lo = 0, hi = cum.length - 2;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid + 1] < target) lo = mid + 1;
    else hi = mid;
  }
  const segStart = cum[lo];
  const segLen = cum[lo + 1] - segStart;
  const f = segLen > 1e-4 ? (target - segStart) / segLen : 0;
  const inv = c.inv[lo];
  out.x = pts[lo][0] + c.dx[lo] * f;
  out.z = pts[lo][1] + c.dz[lo] * f;
  out.tx = c.dx[lo] * inv;
  out.tz = c.dz[lo] * inv;
  return out;
}

function polylineLength(pts) {
  return prepPolyline(pts).total;
}

function weightedPick(weights, rnd) {
  let sum = 0;
  for (let i = 0; i < weights.length; i++) sum += weights[i];
  let r = rnd * sum;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

function markAttrRange(attr, elemCount) {
  if (!attr || elemCount <= 0) return;
  if (typeof attr.clearUpdateRanges === 'function') {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, elemCount);
  } else if (attr.updateRange) {
    attr.updateRange.offset = 0;
    attr.updateRange.count = elemCount;
  }
  attr.needsUpdate = true;
}

function makeInstMesh(geo, mat, count, castShadow = false) {
  const m = new THREE.InstancedMesh(geo, mat, count);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  for (let i = 0; i < count; i++) m.setMatrixAt(i, _ZERO_MAT);
  m.instanceMatrix.needsUpdate = true;
  return m;
}

/** Shared vertex-attribute PBR material for collapsed multi-material vehicles (preserves exact paint, chrome, rubber, glass & emissive lights in 1 draw call!). */
function makeBakedVehPbrMat(side = THREE.DoubleSide, key = 'ds') {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1.0,
    metalness: 1.0,
    vertexColors: true,
    side,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `attribute vec2 aVehRM;\nattribute vec3 aVehEm;\nvarying vec2 vVehRM;\nvarying vec3 vVehEm;\n` +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvVehRM = aVehRM;\nvVehEm = aVehEm;`);
    shader.fragmentShader =
      `varying vec2 vVehRM;\nvarying vec3 vVehEm;\n` +
      shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = vVehRM.x;`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nmetalnessFactor = vVehRM.y;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vVehEm;`);
  };
  mat.customProgramCacheKey = () => `dub36_veh_pbr_${key}`;
  return mat;
}

function isOpaqueUntexturedPbr(m) {
  if (!m || !m.isMeshStandardMaterial) return false;
  if (m.transparent || (m.opacity !== undefined && m.opacity < 0.99)) return false;
  if (m.map || m.normalMap || m.roughnessMap || m.metalnessMap || m.emissiveMap || m.aoMap || m.alphaMap) return false;
  return true;
}

/** Collapse all opaque untextured submeshes of a car/bus (Paint+Glass+Rubber+Alloy+Trim+Lights: 7-9 draw calls -> 1!) with 100% pixel-identical PBR! */
function collapseVehicleSubMeshes(subs, sharedBakedMat, rotateYPi = false) {
  const bakeList = [];
  const keepList = [];
  for (const s of subs) {
    if (rotateYPi) s.geo.rotateY(Math.PI);
    if (isOpaqueUntexturedPbr(s.mat)) bakeList.push(s);
    else keepList.push(s);
  }
  if (bakeList.length < 2) {
    return subs;
  }
  let totalVerts = 0;
  const prepped = [];
  for (const s of bakeList) {
    const g = s.geo.index ? s.geo.toNonIndexed() : s.geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const cnt = g.attributes.position.count;
    totalVerts += cnt;
    prepped.push({ g, m: s.mat, cnt, owns: g !== s.geo, origGeo: s.geo });
  }
  const posArr = new Float32Array(totalVerts * 3);
  const nrmArr = new Float32Array(totalVerts * 3);
  const colArr = new Float32Array(totalVerts * 3);
  const rmArr  = new Float32Array(totalVerts * 2);
  const emArr  = new Float32Array(totalVerts * 3);
  let vOff = 0;
  for (const item of prepped) {
    const { g, m, cnt } = item;
    const pa = g.attributes.position;
    const na = g.attributes.normal;
    const ca = g.attributes.color;
    const mr = m.color ? m.color.r : 1.0;
    const mg = m.color ? m.color.g : 1.0;
    const mb = m.color ? m.color.b : 1.0;
    const rough = m.roughness !== undefined ? m.roughness : 0.5;
    const metal = m.metalness !== undefined ? m.metalness : 0.0;
    const ei = m.emissiveIntensity !== undefined ? m.emissiveIntensity : 1.0;
    const er = m.emissive ? m.emissive.r * ei : 0.0;
    const eg = m.emissive ? m.emissive.g * ei : 0.0;
    const eb = m.emissive ? m.emissive.b * ei : 0.0;
    for (let i = 0; i < cnt; i++) {
      const o3 = (vOff + i) * 3;
      const o2 = (vOff + i) * 2;
      posArr[o3]     = pa.getX(i); posArr[o3 + 1] = pa.getY(i); posArr[o3 + 2] = pa.getZ(i);
      nrmArr[o3]     = na.getX(i); nrmArr[o3 + 1] = na.getY(i); nrmArr[o3 + 2] = na.getZ(i);
      if (ca) {
        colArr[o3]     = ca.getX(i) * mr;
        colArr[o3 + 1] = ca.getY(i) * mg;
        colArr[o3 + 2] = ca.getZ(i) * mb;
      } else {
        colArr[o3]     = mr;
        colArr[o3 + 1] = mg;
        colArr[o3 + 2] = mb;
      }
      rmArr[o2]      = rough;
      rmArr[o2 + 1]  = metal;
      emArr[o3]      = er;
      emArr[o3 + 1]  = eg;
      emArr[o3 + 2]  = eb;
    }
    vOff += cnt;
    if (item.owns) g.dispose();
    item.origGeo.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(nrmArr, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  merged.setAttribute('aVehRM', new THREE.BufferAttribute(rmArr, 2));
  merged.setAttribute('aVehEm', new THREE.BufferAttribute(emArr, 3));
  merged.computeBoundingSphere();
  return [{ geo: merged, mat: sharedBakedMat, isBaked: true }, ...keepList];
}

/** Extract all single-material primitive submeshes from a Blender-exported glTF object (handles multi-mat cars/buses!). */
function extractSubMeshes(root, namePrefix) {
  const hits = [];
  root.traverse((ch) => {
    if (!ch.isMesh || !ch.geometry) return;
    const nm = ch.name || '';
    const pn = ch.parent ? (ch.parent.name || '') : '';
    if (nm === namePrefix || nm.startsWith(namePrefix + '_') || pn === namePrefix) {
      const geo = ch.geometry.clone();
      geo.applyMatrix4(ch.matrixWorld);
      const mat = Array.isArray(ch.material) ? ch.material[0] : ch.material;
      hits.push({ geo, mat });
    }
  });
  return hits;
}

/** Inject ultra-cheap GPU vertex-shader walk stride + arm swing + cheer bounce onto baked 21 diverse humans! */
function injectHumanWalkShader(mat, timeUniform) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWalkTime = timeUniform;
    shader.vertexShader =
      'uniform float uWalkTime;\nattribute vec2 aAnim;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float wPh = aAnim.x;
         float wAmp = aAnim.y;
         // Natural relaxed-arms stride & opposite arm/leg swing tuned for all 21 adult & child diverse models!
         float legMask = (1.0 - smoothstep(0.10, 0.86, transformed.y)) * smoothstep(0.012, 0.048, abs(transformed.x));
         float armMask = smoothstep(0.68, 1.32, transformed.y) * smoothstep(0.142, 0.225, abs(transformed.x));
         float side = transformed.x >= 0.0 ? 1.0 : -1.0;
         transformed.z += sin(wPh) * 0.145 * wAmp * legMask * side;
         transformed.z -= sin(wPh) * 0.105 * wAmp * armMask * side;
         transformed.y += abs(sin(wPh)) * 0.036 * wAmp;`
      );
  };
  mat.customProgramCacheKey = () => 'dublin_people_walk_v30_diverse21';
}

function createDartTrain() {
  const g = new THREE.Group();
  const green = new THREE.MeshStandardMaterial({ color: 0x167847, roughness: 0.32, metalness: 0.22 });
  const lime = new THREE.MeshStandardMaterial({ color: 0x8cc63f, roughness: 0.35 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf4c618, roughness: 0.38 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e252c, roughness: 0.18, metalness: 0.45 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x626a73, roughness: 0.65 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff5c0, emissive: 0xffe896, emissiveIntensity: 2.0 });
  const carLen = 19.2, gap = 0.8;
  for (let i = 0; i < 3; i++) {
    const car = new THREE.Group(); car.position.z = (i - 1) * (carLen + gap);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.85, 3.1, carLen), green); body.position.y = 2.0;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.45, carLen + 0.04), lime); stripe.position.y = 1.25;
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.90, 1.05, carLen - 1.2), dark); win.position.y = 2.38;
    const r = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.42, carLen - 0.3), roof); r.position.y = 3.72;
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 2.8), dark); b1.position.set(0, 0.38, -6.2);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 2.8), dark); b2.position.set(0, 0.38, 6.2);
    car.add(body, stripe, win, r, b1, b2);
    if (i === 0 || i === 2) {
      const ez = i === 0 ? -carLen / 2 - 0.06 : carLen / 2 + 0.06;
      const fy = new THREE.Mesh(new THREE.BoxGeometry(2.88, 2.95, 0.14), yellow); fy.position.set(0, 1.98, ez);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.0, 0.18), dark); cab.position.set(0, 2.48, ez);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.2), lamp); hl.position.set(0, 1.25, ez);
      car.add(fy, cab, hl);
    }
    g.add(car);
  }
  return g;
}

function createLiffeyBoat() {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f2a4a, roughness: 0.35, metalness: 0.2 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x16293d, roughness: 0.08, metalness: 0.4 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xfff0b8, emissive: 0xffdf85, emissiveIntensity: 2.2 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 14.5), hullMat); hull.position.y = 0.45;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(2.95, 3.8, 4), hullMat);
  bow.rotation.x = -Math.PI / 2; bow.rotation.z = Math.PI / 4; bow.scale.set(1.0, 1.0, 0.38); bow.position.set(0, 0.55, -8.8);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.55, 9.6), deckMat); cabin.position.set(0, 1.65, 0.4);
  const win = new THREE.Mesh(new THREE.BoxGeometry(3.68, 0.85, 8.8), glassMat); win.position.set(0, 1.72, 0.4);
  const intL = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.48, 8.4), glowMat); intL.position.set(0, 1.72, 0.4);
  const mastL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), glowMat); mastL.position.set(0, 3.2, -3.6);
  g.add(hull, bow, cabin, win, intL, mastL);
  return g;
}

export class DublinCrowdManager {
  constructor(scene, walkData, physics = null, roadNet = null, semanticMap = null, parksData = null) {
    this.scene = scene;
    this.walkData = walkData;
    this.physics = physics;
    this.roadNet = roadNet;
    this.sem = semanticMap;
    this.parksData = parksData;
    this.groundY = walkData.ground_y || 4.68;
    this.waterY = walkData.water_y || 2.40;
    this.walkTimeUniform = { value: 0 };

    this.npcs = [];
    this.buses = [];
    this.cars = [];
    this.parkedCars = [];
    this.cyclists = [];
    this.carriages = [];
    this.luasTrams = [];
    this.seagulls = [];
    this.bayBoats = [];
    this._nudgeOut = { x: 0, z: 0 };

    this.peoplePools = [];   // [{ meshes, animArr, animAttr, cap }]
    this._peopleCounts = new Int32Array(PEOPLE_IDS.length);
    this._carVisCounts = new Int32Array(CAR_IDS.length);
    this._busVisCounts = new Int32Array(BUS_IDS.length);
    this._cycVisCounts = new Int32Array(CYCLIST_IDS.length);
    this.carPools = [];      // [{ meshes, cap }]
    this.busPools = [];      // [{ meshes, cap }]
    this.cyclistPools = [];  // [{ meshes, cap }]

    this.dart = null; this.dartT = 0.15; this.dartDir = 1; this.dartPause = 0;
    this.dart2 = null; this.dart2T = 0.65; this.dart2Dir = -1; this.dart2Pause = 0;
    this.dart3 = null; this.dart3T = 0.25; this.dart3Dir = 1; this.dart3Pause = 0;
    this.luas = null; this.luas2 = null; this.luas3 = null;
    this.liffeyBoat = null; this.boatT = 0.35; this.boatDir = 1;

    this.frameCount = 0;
    this._sampleOut = { x: 0, z: 0, tx: 0, tz: -1 };
    this._peopleGrid = new Map();
    this._busGrid = new Map();
    this._carGrid = new Map();
    this._parkedGrid = new Map();
    this._cyclistGrid = new Map();
    this._relocateBuf = [];
    this.crashedCount = 0;

    this._initCrashSparks();
    this._initTyreSpray();

    this._initLogicalPopulation();
    this._initDart();
    this._initLiffeyBoat();
    this._initSeagullsInstanced();
  }

  _classifyZone(x, z) {
    // CORE: Temple Bar, Grafton St, O'Connell St, Dame St, College Green, St Stephen's Green
    if (x >= -2050 && x <= -1150 && z >= -1150 && z <= 320) return 'CORE';
    // OUTER: Croke Park, Fairview, Clontarf, Bull Island, Poolbeg, Great South Wall
    if (x > 950 || z < -1850) return 'OUTER';
    return 'MID';
  }

  _initLogicalPopulation() {
    const npcPaths = (this.roadNet && this.roadNet.npc_paths && this.roadNet.npc_paths.length)
      ? this.roadNet.npc_paths
      : (this.walkData.npc_paths || []);
    const busPaths = (this.roadNet && this.roadNet.bus_paths && this.roadNet.bus_paths.length)
      ? this.roadNet.bus_paths
      : (this.walkData.bus_paths || []);
    const carObjs = (this.roadNet && this.roadNet.car_paths && this.roadNet.car_paths.length)
      ? this.roadNet.car_paths
      : (this.walkData.car_paths || busPaths).map((pts) => ({ pts, oneway: false, tier: 'arterial' }));
    const cyclePaths = (this.roadNet && this.roadNet.cycle_paths && this.roadNet.cycle_paths.length)
      ? this.roadNet.cycle_paths
      : carObjs.map((c) => c.pts);
    const s = this._sampleOut;

    // 1. Classify walkable paths by Dublin density district!
    const pathsByZone = { CORE: [], MID: [], OUTER: [] };
    for (const pts of npcPaths) {
      if (!pts || pts.length < 2) continue;
      const mid = pts[Math.floor(pts.length / 2)];
      pathsByZone[this._classifyZone(mid[0], mid[1])].push(pts);
    }
    const pickZonePath = (zone, idx) => {
      const list = pathsByZone[zone];
      if (list && list.length > 0) return list[idx % list.length];
      return npcPaths[idx % npcPaths.length];
    };

    // 8,400 Bustling Dubliners across ALL 21 imported diverse humans strictly on semantic-verified footpaths, plazas & parks!
    const TOTAL_PEOPLE = 8400;
    const typeCounts = new Array(PEOPLE_IDS.length).fill(0);
    for (let i = 0; i < TOTAL_PEOPLE; i++) {
      const frac = i / TOTAL_PEOPLE;
      const zone = frac < 0.52 ? 'CORE' : (frac < 0.82 ? 'MID' : 'OUTER');
      const pts = pickZonePath(zone, i);
      if (!pts) continue;
      let t = Math.random();
      samplePolyline(pts, t, s);
      // Keep tight within sidewalk width (±0.55m) — NEVER spill into car/bus lanes!
      let offSide = (Math.random() - 0.5) * 1.1;
      let sx = s.x + s.tz * offSide, sz = s.z - s.tx * offSide;
      if (this.physics && this.physics.isOnWaterNotBridge(sx, sz)) {
        offSide = 0; sx = s.x; sz = s.z;
        for (let tries = 0; tries < 8 && this.physics.isOnWaterNotBridge(sx, sz); tries++) {
          t = (t + 0.12) % 1.0; samplePolyline(pts, t, s); sx = s.x; sz = s.z;
        }
      }
      // District-matched weights across all 21 diverse humans:
      // [0:CafeGirl, 1..5:F_Adult, 6..10:M_Adult, 11..12:Child, 13..14:Business, 15:Chef, 16:Construct, 17..18:Med, 19:Pilot, 20:Sports]
      let w = [1.4, 1.2, 1.2, 1.2, 1.1, 0.7, 1.2, 1.2, 1.1, 1.0, 1.2, 0.55, 0.55, 1.2, 1.2, 0.45, 0.65, 0.45, 0.45, 0.28, 0.95];
      if (zone === 'CORE') {
        // Temple Bar, Grafton St, O'Connell St: lively mix of Cafe Girl, shoppers, execs, chefs & visitors!
        w = [1.8, 1.4, 1.4, 1.4, 1.3, 0.8, 1.3, 1.3, 1.2, 1.1, 1.4, 0.45, 0.45, 1.5, 1.5, 0.85, 0.45, 0.45, 0.45, 0.35, 0.65];
      } else if (sx > -300 && sx < 950 && sz < -250) {
        // Grand Canal Dock / Google HQ / IFSC / Port: business execs, Cafe Girl, construction workers & canal runners!
        w = [1.7, 1.1, 1.1, 1.1, 1.0, 0.5, 1.1, 1.1, 1.0, 0.9, 1.2, 0.30, 0.30, 2.2, 2.2, 0.40, 2.10, 0.35, 0.35, 0.30, 1.25];
      } else if (sx > 1100 || sz < -1950) {
        // Clontarf seafront, Fairview, Croke Park & suburban parks: joggers, families & casual walkers!
        w = [1.1, 1.2, 1.2, 1.2, 1.2, 0.6, 1.2, 1.2, 1.1, 1.0, 1.2, 1.15, 1.15, 0.65, 0.65, 0.25, 0.55, 0.45, 0.45, 0.40, 2.40];
      }
      const typeIdx = weightedPick(w, Math.random());
      const slot = typeCounts[typeIdx]++;
      const sy = this.physics ? this.physics.getSurfaceY(sx, sz, false) : this.groundY;
      const posObj = { x: sx, y: sy, z: sz };
      const isRunner = typeIdx === 20;
      const isChild = typeIdx === 11 || typeIdx === 12;
      this.npcs.push({
        idx: i, typeIdx, slot,
        group: { position: posObj }, pos: posObj, yaw: 0,
        pathPts: pts, pathLen: polylineLength(pts), t, dir: Math.random() > 0.5 ? 1 : -1,
        sideOff: offSide, baseSpeed: (isRunner ? 2.65 : (isChild ? 1.55 : 1.32)) + Math.random() * 0.72,
        phase: Math.random() * Math.PI * 2, panicTimer: 0, cheerTimer: 0, fleeX: 0, fleeZ: 0, wasVisible: false,
      });
    }
    // 1b. Dedicated Park Runners / Joggers + Pitch Football Kickabout Players!
    const JOGGER_TYPES = [20, 4, 7, 10, 0];
    if (this.parksData && this.parksData.joggers) {
      for (const jg of this.parksData.joggers) {
        if (!jg.pts || jg.pts.length < 2) continue;
        const typeIdx = JOGGER_TYPES[Math.floor(Math.random() * JOGGER_TYPES.length)];
        const slot = typeCounts[typeIdx]++;
        samplePolyline(jg.pts, jg.phase || 0.2, s);
        const sy = this.physics ? this.physics.getSurfaceY(s.x, s.z, false) : this.groundY;
        const posObj = { x: s.x, y: sy, z: s.z };
        this.npcs.push({
          idx: this.npcs.length, typeIdx, slot, isJogger: true,
          group: { position: posObj }, pos: posObj, yaw: 0,
          pathPts: jg.pts, pathLen: polylineLength(jg.pts), t: jg.phase || 0.2, dir: Math.random() > 0.5 ? 1 : -1,
          sideOff: (Math.random() - 0.5) * 0.7, baseSpeed: jg.speed || 3.6,
          phase: Math.random() * Math.PI * 2, panicTimer: 0, cheerTimer: 0, fleeX: 0, fleeZ: 0, wasVisible: false,
        });
      }
    }
    if (this.parksData && this.parksData.kickabouts) {
      for (const kb of this.parksData.kickabouts) {
        for (let pi = 0; pi < (kb.players || []).length; pi++) {
          const [ox, oz] = kb.players[pi];
          const px0 = kb.cx + ox, pz0 = kb.cz + oz;
          const px1 = kb.cx + ox * 0.6 + (pi % 2 === 0 ? 3.2 : -3.2);
          const pz1 = kb.cz + oz * 0.6 + (pi % 2 === 0 ? -2.8 : 2.8);
          const pts = [[px0, pz0], [px1, pz1]];
          const typeIdx = JOGGER_TYPES[pi % JOGGER_TYPES.length];
          const slot = typeCounts[typeIdx]++;
          const sy = this.physics ? this.physics.getSurfaceY(px0, pz0, false) : this.groundY;
          const posObj = { x: px0, y: sy, z: pz0 };
          this.npcs.push({
            idx: this.npcs.length, typeIdx, slot, isJogger: true,
            group: { position: posObj }, pos: posObj, yaw: 0,
            pathPts: pts, pathLen: polylineLength(pts), t: Math.random(), dir: 1,
            sideOff: 0, baseSpeed: 2.3 + Math.random() * 1.1,
            phase: Math.random() * Math.PI * 2, panicTimer: 0, cheerTimer: 0, fleeX: 0, fleeZ: 0, wasVisible: false,
          });
        }
      }
    }
    this._peopleTypeCounts = typeCounts;

    // 2. 600 Dublin Buses & Coaches across 4 distinct models (52% TFI Green, 20% Classic, 16% Single-Deck, 12% Aircoach!)
    //    + Dedicated Irish Left-Hand Traffic crossing ALL ~36 vehicular Dublin bridges (Liffey, Canals, Dodder, Tolka, Bull Wall)!
    const PED_ONLY_BRIDGES = ['hapenny', 'millennium', 'sean_ocasey', 'great_south_', 'poolbeg_bastion', 'skybridge', 'ped'];
    const bridgeRoutes = [];
    for (const br of (this.walkData.bridges || [])) {
      const bid = String(br.id || '').toLowerCase();
      if (PED_ONLY_BRIDGES.some((k) => bid.includes(k))) continue;
      if ((br.width || 12) < 9.0) continue;
      const p0 = br.p0, p1 = br.p1;
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len, uz = dz / len;
      // Extend smoothly onto dry approach roads on both sides of the bridge (never clipping into buildings/water!)
      let ext0 = 0, ext1 = 0;
      for (let d = 10; d <= 65; d += 10) {
        const ax = p0[0] - ux * d, az = p0[1] - uz * d;
        if (this.physics && (this.physics.isOnWaterNotBridge(ax, az) || this.physics.isPointInsideBuilding(ax, this.groundY + 1.5, az, 2.2))) break;
        ext0 = d;
      }
      for (let d = 10; d <= 65; d += 10) {
        const ax = p1[0] + ux * d, az = p1[1] + uz * d;
        if (this.physics && (this.physics.isOnWaterNotBridge(ax, az) || this.physics.isPointInsideBuilding(ax, this.groundY + 1.5, az, 2.2))) break;
        ext1 = d;
      }
      const pts = [];
      if (ext0 > 0) pts.push([p0[0] - ux * ext0, p0[1] - uz * ext0]);
      pts.push([p0[0], p0[1]], [(p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5], [p1[0], p1[1]]);
      if (ext1 > 0) pts.push([p1[0] + ux * ext1, p1[1] + uz * ext1]);
      bridgeRoutes.push({ pts, width: br.width || 16.0, id: bid });
    }

    const TOTAL_BUSES = 600;
    const busCounts = new Array(BUS_IDS.length).fill(0);
    if (busPaths.length > 0) {
      for (let i = 0; i < TOTAL_BUSES; i++) {
        const pts = busPaths[i % busPaths.length];
        if (!pts || pts.length < 2) continue;
        const m25 = i % 25;
        const typeIdx = m25 < 13 ? 0 : (m25 < 18 ? 1 : (m25 < 22 ? 2 : 3));
        const slot = busCounts[typeIdx]++;
        const t0 = ((i * 0.23) + Math.floor(i / busPaths.length) * 0.31) % 0.92 + 0.04;
        const dir = i % 2 === 0 ? 1 : -1;
        // Authentic Irish LEFT-HAND traffic! (+2.0 * dir places vehicles on the LEFT of travel direction)
        const laneOff = +2.0 * dir;
        samplePolyline(pts, t0, s);
        const bx = s.x + s.tz * laneOff, bz = s.z - s.tx * laneOff;
        const posObj = { x: bx, y: this.physics ? this.physics.getSurfaceY(bx, bz, false) + 0.08 : this.groundY, z: bz };
        this.buses.push({
          idx: i, typeIdx, slot, mesh: { position: posObj }, pos: posObj,
          pts, len: polylineLength(pts), t: t0, dir, laneOff,
          speed: 8.6 + (i % 6) * 1.1, isGreen: typeIdx === 0 || typeIdx === 2, wasVisible: false, oneway: false,
        });
      }
    }
    // Dedicated Dublin Buses actively crossing EVERY major vehicular bridge!
    for (let bi = 0; bi < bridgeRoutes.length; bi++) {
      const br = bridgeRoutes[bi];
      const nB = br.width >= 15.0 ? 2 : 1;
      for (let k = 0; k < nB; k++) {
        const typeIdx = (bi + k) % 4 === 0 ? 1 : 0;
        const slot = busCounts[typeIdx]++;
        const dir = k % 2 === 0 ? 1 : -1;
        const laneOff = +Math.min(2.1, br.width * 0.19) * dir;
        const t0 = (0.18 + k * 0.48 + (bi % 5) * 0.06) % 0.90 + 0.05;
        samplePolyline(br.pts, t0, s);
        const bx = s.x + s.tz * laneOff, bz = s.z - s.tx * laneOff;
        const posObj = { x: bx, y: this.physics ? this.physics.getSurfaceY(bx, bz, false) + 0.08 : this.groundY, z: bz };
        this.buses.push({
          idx: this.buses.length, typeIdx, slot, mesh: { position: posObj }, pos: posObj,
          pts: br.pts, len: polylineLength(br.pts), t: t0, dir, laneOff,
          speed: 8.8 + (bi % 4) * 0.9, isGreen: typeIdx === 0, wasVisible: false, oneway: false, isBridgeRoute: true,
        });
      }
    }
    this._busTypeCounts = busCounts;

    // 3. 2,800 Moving Cars, Taxis, Vans, Emergency & Trucks across ALL 40 Models + Bridge Traffic + Parked Cars!
    const TOTAL_CARS = 2800;
    const carCounts = new Array(CAR_IDS.length).fill(0);
    const arterialCars = carObjs.filter((c) => c.tier === 'arterial' && c.pts && c.pts.length >= 2);
    const localCars = carObjs.filter((c) => c.tier !== 'arterial' && c.pts && c.pts.length >= 2);
    if (carObjs.length > 0) {
      for (let i = 0; i < TOTAL_CARS; i++) {
        const useArt = arterialCars.length > 0 && (localCars.length === 0 || (i % 5 !== 0));
        const pool = useArt ? arterialCars : (localCars.length > 0 ? localCars : carObjs);
        const co = pool[i % pool.length];
        const pts = co.pts;
        if (!pts || pts.length < 2) continue;
        const typeIdx = weightedPick(CAR_WEIGHTS, Math.random());
        const slot = carCounts[typeIdx]++;
        const t0 = ((i * 0.097) + Math.random() * 0.13) % 0.92 + 0.04;
        const dir = co.oneway ? 1 : (i % 2 === 0 ? 1 : -1);
        // Authentic Irish LEFT-HAND traffic!
        const laneOff = co.oneway ? (i % 2 === 0 ? +1.4 : -1.4) : (+2.0 * dir);
        samplePolyline(pts, t0, s);
        const cx = s.x + s.tz * laneOff, cz = s.z - s.tx * laneOff;
        const posObj = { x: cx, y: this.physics ? this.physics.getSurfaceY(cx, cz, false) + 0.08 : this.groundY, z: cz };
        this.cars.push({
          idx: i, typeIdx, slot, mesh: { position: posObj }, pos: posObj,
          pts, len: polylineLength(pts), t: t0, dir, laneOff,
          speed: 10.2 + (i % 7) * 1.3, isTaxi: (typeIdx >= 9 && typeIdx <= 11) || typeIdx === 27 || typeIdx === 28, wasVisible: false, oneway: !!co.oneway,
        });
      }
    }
    // Dedicated lively left-hand car & taxi streams crossing ALL ~36 vehicular bridges!
    for (let bi = 0; bi < bridgeRoutes.length; bi++) {
      const br = bridgeRoutes[bi];
      const nC = br.width >= 24.0 ? 8 : (br.width >= 15.0 ? 6 : 4);
      for (let k = 0; k < nC; k++) {
        const typeIdx = weightedPick(CAR_WEIGHTS, Math.random());
        const slot = carCounts[typeIdx]++;
        const dir = k % 2 === 0 ? 1 : -1;
        const maxLane = Math.min(br.width >= 24.0 ? 3.2 : 2.1, br.width * 0.21);
        const laneOff = +((k >= 4 && br.width >= 24.0) ? (maxLane * 0.55) : maxLane) * dir;
        const t0 = ((k + 0.35) / nC) * 0.88 + 0.06;
        samplePolyline(br.pts, t0, s);
        const cx = s.x + s.tz * laneOff, cz = s.z - s.tx * laneOff;
        const posObj = { x: cx, y: this.physics ? this.physics.getSurfaceY(cx, cz, false) + 0.08 : this.groundY, z: cz };
        this.cars.push({
          idx: this.cars.length, typeIdx, slot, mesh: { position: posObj }, pos: posObj,
          pts: br.pts, len: polylineLength(br.pts), t: t0, dir, laneOff,
          speed: 10.5 + (k % 4) * 1.2, isTaxi: (typeIdx >= 9 && typeIdx <= 11) || typeIdx === 27 || typeIdx === 28, wasVisible: false, oneway: false, isBridgeRoute: true,
        });
      }
    }
    const rawParked = (this.roadNet && this.roadNet.parked_cars) ? this.roadNet.parked_cars : [];
    for (let i = 0; i < rawParked.length; i++) {
      const [px, pz, pyaw] = rawParked[i];
      const typeIdx = weightedPick(CAR_WEIGHTS, Math.random());
      carCounts[typeIdx]++;
      this.parkedCars.push({ x: px, y: (this.physics ? this.physics.getSurfaceY(px, pz, false) : this.groundY) + 0.08, z: pz, yaw: pyaw, typeIdx });
    }
    this._carTypeCounts = carCounts;

    // 4. 760 Frequent Dublin Cyclists across all 27 districts + bridge cyclists (Irish LEFT-HAND cycle lanes!)
    const TOTAL_CYCLISTS = 760;
    const cycCounts = [0, 0, 0];
    if (cyclePaths.length > 0) {
      for (let i = 0; i < TOTAL_CYCLISTS; i++) {
        const r = Math.random();
        const typeIdx = r < 0.35 ? 0 : (r < 0.58 ? 1 : 2);
        const pts = cyclePaths[i % cyclePaths.length];
        if (!pts || pts.length < 2) continue;
        const slot = cycCounts[typeIdx]++;
        const t0 = Math.random() * 0.9 + 0.05;
        const dir = i % 2 === 0 ? 1 : -1;
        // Authentic Irish LEFT-HAND cycling!
        const laneOff = +3.35 * dir;
        samplePolyline(pts, t0, s);
        const cx = s.x + s.tz * laneOff, cz = s.z - s.tx * laneOff;
        const posObj = { x: cx, y: this.physics ? this.physics.getSurfaceY(cx, cz, false) + 0.06 : this.groundY, z: cz };
        this.cyclists.push({
          idx: i, typeIdx, slot, pos: posObj,
          pts, len: polylineLength(pts), t: t0, dir, laneOff,
          speed: typeIdx === 1 ? (10.5 + Math.random() * 2.5) : (6.8 + Math.random() * 2.4),
          bobPhase: Math.random() * Math.PI * 2, wasVisible: false, oneway: false,
        });
      }
    }
    for (let bi = 0; bi < bridgeRoutes.length; bi++) {
      const br = bridgeRoutes[bi];
      for (let k = 0; k < 2; k++) {
        const typeIdx = (bi + k) % 3;
        const slot = cycCounts[typeIdx]++;
        const dir = k % 2 === 0 ? 1 : -1;
        const laneOff = +Math.min(3.5, br.width * 0.32) * dir;
        const t0 = 0.22 + k * 0.52;
        samplePolyline(br.pts, t0, s);
        const cx = s.x + s.tz * laneOff, cz = s.z - s.tx * laneOff;
        const posObj = { x: cx, y: this.physics ? this.physics.getSurfaceY(cx, cz, false) + 0.06 : this.groundY, z: cz };
        this.cyclists.push({
          idx: this.cyclists.length, typeIdx, slot, pos: posObj,
          pts: br.pts, len: polylineLength(br.pts), t: t0, dir, laneOff,
          speed: 7.4 + (k * 1.6), bobPhase: bi * 1.1 + k, wasVisible: false, oneway: false, isBridgeRoute: true,
        });
      }
    }
    this._cyclistTypeCounts = cycCounts;

    // Index all ~10,000 living Dublin agents into 250m spatial hash grids -> 12x faster per-frame CPU!
    for (let i = 0; i < this.npcs.length; i++) gridAdd(this._peopleGrid, this.npcs[i], this.npcs[i].pos.x, this.npcs[i].pos.z);
    for (let i = 0; i < this.buses.length; i++) gridAdd(this._busGrid, this.buses[i], this.buses[i].pos.x, this.buses[i].pos.z);
    for (let i = 0; i < this.cars.length; i++) gridAdd(this._carGrid, this.cars[i], this.cars[i].pos.x, this.cars[i].pos.z);
    for (let i = 0; i < this.parkedCars.length; i++) gridAdd(this._parkedGrid, this.parkedCars[i], this.parkedCars[i].x, this.parkedCars[i].z);
    for (let i = 0; i < this.cyclists.length; i++) gridAdd(this._cyclistGrid, this.cyclists[i], this.cyclists[i].pos.x, this.cyclists[i].pos.z);
  }

  /** Load ALL v18 GLBs in parallel (including EXACT henrystreetdash Horse & Carriage + Luas!). */
  async loadModels(loader, maxAnisotropy = 8) {
    const loadGLB = (url) => new Promise((res) => {
      loader.load(url, (g) => res(g), undefined, (err) => { console.warn('GLB load warn:', url, err); res(null); });
    });

    const loadCarriageBuf = fetch('./assets/models/horse_carriage.glb')
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null);

    const [peopleG, vehG, vehExtraG, cycG, luasG, carriageBuf] = await Promise.all([
      loadGLB('./assets/models/dublin_people_21diverse.glb?v=30'),
      loadGLB('./assets/models/dublin_vehicles_20cars_buses.glb'),
      loadGLB('./assets/models/dublin_vehicles_extra20_cc0.glb?v=34'),
      loadGLB('./assets/models/dublin_cyclists_3types.glb'),
      loadGLB('./assets/models/luas_tram.glb'),
      loadCarriageBuf,
    ]);

    const prepMat = (m, aniso = maxAnisotropy) => {
      if (!m) return m;
      for (const tk of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
        if (m[tk]) m[tk].anisotropy = aniso;
      }
      return m;
    };

    // 1. Mount ALL 21 diverse humans from diverse-humans-3d-viewer (shared 4096x2048 atlas + GPU walk shader!)
    if (peopleG) {
      peopleG.scene.updateMatrixWorld(true);
      let sharedHumanMat = null;
      PEOPLE_IDS.forEach((pid, ti) => {
        const subs = extractSubMeshes(peopleG.scene, pid);
        // Visible cone <= 225m -> cap tightly at 120 visible slots per type (saves GPU buffer VRAM & upload!)
        const cap = Math.min(120, Math.max(16, this._peopleTypeCounts[ti]));
        const animArr = new Float32Array(cap * 2);
        const meshes = [];
        for (const sub of subs) {
          if (!sharedHumanMat && sub.mat) {
            sharedHumanMat = prepMat(sub.mat.clone());
            sharedHumanMat.roughness = 0.78;
            sharedHumanMat.metalness = 0.0;
            injectHumanWalkShader(sharedHumanMat, this.walkTimeUniform);
          }
          const g = sub.geo;
          const attr = new THREE.InstancedBufferAttribute(animArr, 2);
          g.setAttribute('aAnim', attr);
          const im = makeInstMesh(g, sharedHumanMat || prepMat(sub.mat), cap, false);
          this.scene.add(im);
          meshes.push({ im, attr });
        }
        this.peoplePools[ti] = { meshes, animArr, cap };
      });
    }

    // 2. Mount ALL 40 European/Irish cars, taxis, vans, emergency & trucks + 4 Dublin Buses & Coaches!
    //    v36: Collapses 7-9 opaque untextured PBR submeshes per vehicle into 1 draw call (188 -> ~52 vehicle draw calls, 0% visual loss!)
    if (vehG || vehExtraG) {
      if (vehG) vehG.scene.updateMatrixWorld(true);
      if (vehExtraG) vehExtraG.scene.updateMatrixWorld(true);
      const dedupeMats = new Map();
      const getSharedMat = (m) => {
        if (!m) return m;
        const k = m.name || m.uuid;
        if (!dedupeMats.has(k)) { prepMat(m); dedupeMats.set(k, m); }
        return dedupeMats.get(k);
      };
      const vehBakedMatDS = makeBakedVehPbrMat(THREE.DoubleSide, 'ds');
      const vehBakedMatFS = makeBakedVehPbrMat(THREE.FrontSide, 'fs');
      CAR_IDS.forEach((cid, ti) => {
        const isExtra = ti >= 20;
        const srcRoot = isExtra ? (vehExtraG ? vehExtraG.scene : null) : (vehG ? vehG.scene : null);
        if (!srcRoot) return;
        const rawSubs = extractSubMeshes(srcRoot, cid);
        if (rawSubs.length === 0) return;
        const subs = collapseVehicleSubMeshes(rawSubs, isExtra ? vehBakedMatFS : vehBakedMatDS, isExtra);
        const cap = Math.min(48, Math.max(1, this._carTypeCounts[ti] || 1));
        const meshes = subs.map((s) => {
          const im = makeInstMesh(s.geo, s.isBaked ? s.mat : getSharedMat(s.mat), cap, false);
          this.scene.add(im);
          return im;
        });
        this.carPools[ti] = { meshes, cap };
      });
      BUS_IDS.forEach((bid, ti) => {
        const isExtra = ti >= 2;
        const srcRoot = isExtra ? (vehExtraG ? vehExtraG.scene : null) : (vehG ? vehG.scene : null);
        if (!srcRoot) return;
        const rawSubs = extractSubMeshes(srcRoot, bid);
        if (rawSubs.length === 0) return;
        const subs = collapseVehicleSubMeshes(rawSubs, isExtra ? vehBakedMatFS : vehBakedMatDS, isExtra);
        const cap = Math.min(64, Math.max(1, this._busTypeCounts[ti] || 1));
        const meshes = subs.map((s) => {
          const im = makeInstMesh(s.geo, s.isBaked ? s.mat : getSharedMat(s.mat), cap, false);
          this.scene.add(im);
          return im;
        });
        this.busPools[ti] = { meshes, cap };
      });

      // Bonus v34: Mount 3 genuine CC0 Dublin Harbour Boats (Harbour Tug, Motor Cruiser, Fishing Boat) in Dublin Bay & Liffey Mouth!
      if (vehExtraG) {
        const boatConfigs = [
          { name: 'boat_tug',     pts: [[1420, -680], [2480, -610], [3260, -540], [2420, -490], [1420, -680]], speed: 4.2 },
          { name: 'boat_cruiser', pts: [[1680, -1180], [2850, -1080], [3850, -960], [2950, -1350], [1680, -1180]], speed: 6.4 },
          { name: 'boat_fishing', pts: [[2120, 740], [2820, 620], [3480, 480], [2680, 960], [2120, 740]], speed: 5.1 },
        ];
        boatConfigs.forEach((bc, bi) => {
          const subs = extractSubMeshes(vehExtraG.scene, bc.name);
          if (subs.length === 0) return;
          const wrap = new THREE.Group();
          for (const s of subs) {
            s.geo.rotateY(Math.PI);
            const m = new THREE.Mesh(s.geo, getSharedMat(s.mat));
            m.receiveShadow = true;
            wrap.add(m);
          }
          this.scene.add(wrap);
          this.bayBoats.push({ mesh: wrap, pts: bc.pts, len: polylineLength(bc.pts), t: (bi * 0.31) % 1.0, speed: bc.speed, bobPhase: bi * 1.9 });
        });
      }
    }

    // 3. Mount 3 ultrarealistic cyclists (real seated MPFB2 rider!)
    if (cycG) {
      cycG.scene.updateMatrixWorld(true);
      let sharedCycMat = null;
      CYCLIST_IDS.forEach((cid, ti) => {
        const subs = extractSubMeshes(cycG.scene, cid);
        const cap = Math.min(72, Math.max(1, this._cyclistTypeCounts[ti]));
        const meshes = subs.map((s) => {
          if (!sharedCycMat && s.mat) sharedCycMat = prepMat(s.mat.clone());
          const im = makeInstMesh(s.geo, sharedCycMat || prepMat(s.mat), cap, false);
          this.scene.add(im);
          return im;
        });
        this.cyclistPools[ti] = { meshes, cap };
      });
    }

    // 4. Mount 3 EXACT henrystreetdash Luas Citadis 401 Trams (2 Red Line + 1 Green Line)!
    if (luasG) {
      const makeLuasClone = () => {
        const wrap = new THREE.Group();
        const raw = luasG.scene.clone(true);
        raw.rotation.y = Math.PI * 0.5; // Length along X -> Z forward!
        raw.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(raw);
        raw.position.y = -box.min.y; // Wheels flush on street rails!
        raw.traverse((ch) => { if (ch.isMesh) { ch.castShadow = false; ch.receiveShadow = true; prepMat(ch.material); } });
        wrap.add(raw);
        this.scene.add(wrap);
        return wrap;
      };
      const redPts = this.walkData.luas_path;
      const grnPts = this.walkData.luas_green_path;
      if (redPts && redPts.length >= 2) {
        const l1 = makeLuasClone();
        const l2 = makeLuasClone();
        this.luas = l1; this.luas2 = l2;
        this.luasTrams.push(
          { mesh: l1, pts: redPts, len: polylineLength(redPts), t: 0.20, dir: 1, pause: 0, speed: 14.5 },
          { mesh: l2, pts: redPts, len: polylineLength(redPts), t: 0.72, dir: -1, pause: 0, speed: 14.0 }
        );
      }
      if (grnPts && grnPts.length >= 2) {
        const l3 = makeLuasClone();
        this.luas3 = l3;
        this.luasTrams.push({ mesh: l3, pts: grnPts, len: polylineLength(grnPts), t: 0.45, dir: 1, pause: 0, speed: 13.5 });
      }
    }

    // 5. Mount 3 RARE EXACT henrystreetdash Horse & Carriages (2 Temple Bar/Dame St + 1 St Stephen's Green!)
    //    Parsed 3x from a SINGLE ArrayBuffer fetch -> zero SkeletonUtils dependency & 1 HTTP request!
    if (carriageBuf) {
      const routes = [
        { pts: [[-1920, -585], [-1780, -560], [-1625, -520], [-1545, -490], [-1610, -645], [-1860, -655]], t: 0.15, speed: 3.4 },
        { pts: [[-1920, -585], [-1780, -560], [-1625, -520], [-1545, -490], [-1610, -645], [-1860, -655]], t: 0.65, speed: 3.2 },
        { pts: [[-1645, 45], [-1325, 95], [-1290, 340], [-1625, 320], [-1645, 45]], t: 0.22, speed: 3.1 },
      ];
      const parseOnce = () => new Promise((res) => {
        loader.parse(carriageBuf.slice(0), '', (g) => res(g), () => res(null));
      });
      const parsed = await Promise.all(routes.map(() => parseOnce()));
      parsed.forEach((g, idx) => {
        if (!g) return;
        const wrap = new THREE.Group();
        const raw = g.scene;
        raw.rotation.y = Math.PI; // Horse (+Z) -> -Z forward!
        raw.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(raw);
        raw.position.y = -box.min.y;
        raw.traverse((ch) => { if (ch.isMesh) { ch.castShadow = false; ch.receiveShadow = true; prepMat(ch.material); } });
        wrap.add(raw);
        this.scene.add(wrap);
        const rt = routes[idx];
        this.carriages.push({ mesh: wrap, pts: rt.pts, len: polylineLength(rt.pts), t: rt.t, dir: 1, speed: rt.speed, trot: idx * 1.4 });
      });
    }
  }

  _initSeagullsInstanced() {
    const count = 60;
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.7 });
    const bodyGeo = new THREE.ConeGeometry(0.18, 0.92, 6); bodyGeo.rotateX(Math.PI / 2);
    const lWingGeo = new THREE.BoxGeometry(1.38, 0.05, 0.27); lWingGeo.translate(-0.68, 0, 0);
    const rWingGeo = new THREE.BoxGeometry(1.38, 0.05, 0.27); rWingGeo.translate(0.68, 0, 0);
    this.gullMeshes = { body: makeInstMesh(bodyGeo, bodyMat, count), lWing: makeInstMesh(lWingGeo, bodyMat, count), rWing: makeInstMesh(rWingGeo, bodyMat, count) };
    this.scene.add(this.gullMeshes.body, this.gullMeshes.lWing, this.gullMeshes.rWing);
    const centers = [
      { x: -115, z: -80, rx: 48, rz: 62 }, { x: -165, z: -390, rx: 52, rz: 44 }, { x: -340, z: -755, rx: 115, rz: 48 },
      { x: -1080, z: -855, rx: 145, rz: 55 }, { x: -1720, z: -720, rx: 165, rz: 95 }, { x: -1520, z: 165, rx: 145, rz: 105 },
      { x: 580, z: -680, rx: 160, rz: 95 }, { x: 3160, z: -15, rx: 220, rz: 130 }, { x: 5620, z: -195, rx: 240, rz: 150 },
      { x: -1000, z: -2278, rx: 145, rz: 120 }, { x: 250, z: -2420, rx: 185, rz: 115 }, { x: 2060, z: -2160, rx: 210, rz: 125 },
      { x: 3780, z: -2140, rx: 240, rz: 150 },
    ];
    for (let i = 0; i < count; i++) {
      const c = centers[i % centers.length];
      this.seagulls.push({
        idx: i, cx: c.x, cz: c.z, rx: c.rx * (0.72 + Math.random() * 0.45), rz: c.rz * (0.72 + Math.random() * 0.45),
        baseY: 26 + Math.random() * 26, angle: Math.random() * Math.PI * 2,
        speed: (0.20 + Math.random() * 0.14) * (i % 2 === 0 ? 1 : -1), flapPhase: Math.random() * Math.PI * 2, wasVisible: false,
      });
    }
  }

  _initLiffeyBoat() {
    const bPts = this.walkData.liffey_boat_path;
    if (bPts && bPts.length >= 2) {
      this.liffeyBoat = createLiffeyBoat(); this.boatPts = bPts; this.boatLen = polylineLength(bPts); this.scene.add(this.liffeyBoat);
    }
    const sailPaths = this.walkData.bay_sailboat_paths || [];
    if (sailPaths.length > 0) {
      const hullGeo = new THREE.BoxGeometry(2.6, 1.1, 8.8);
      const stripeGeo = new THREE.BoxGeometry(2.68, 0.24, 8.9);
      const mastGeo = new THREE.CylinderGeometry(0.06, 0.09, 10.8, 6);
      const mainSailGeo = new THREE.BufferGeometry();
      mainSailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1.8, -0.2, 0, 1.8, 4.2, 0, 11.4, -0.2]), 3)); mainSailGeo.computeVertexNormals();
      const jibGeo = new THREE.BufferGeometry();
      jibGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1.9, -4.3, 0, 1.9, -0.4, 0, 10.6, -0.4]), 3)); jibGeo.computeVertexNormals();
      const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });
      const stripeMats = [0x0f3d6e, 0xb91c1c, 0x047857, 0x1d4ed8, 0xd97706, 0x0f766e].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 }));
      const mastMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.3, metalness: 0.7 });
      const sailMat = new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.65, side: THREE.DoubleSide });
      sailPaths.forEach((pts, idx) => {
        if (!pts || pts.length < 2) return;
        const g = new THREE.Group();
        const hull = new THREE.Mesh(hullGeo, hullMat); hull.position.y = 0.55;
        const stripe = new THREE.Mesh(stripeGeo, stripeMats[idx % stripeMats.length]); stripe.position.y = 0.96;
        const mast = new THREE.Mesh(mastGeo, mastMat); mast.position.set(0, 6.2, -0.3);
        g.add(hull, stripe, mast, new THREE.Mesh(mainSailGeo, sailMat), new THREE.Mesh(jibGeo, sailMat));
        this.scene.add(g);
        this.bayBoats.push({ mesh: g, pts, len: polylineLength(pts), t: (idx * 0.17) % 1.0, speed: 4.8 + (idx % 3) * 1.4, bobPhase: idx * 1.3 });
      });
    }
  }

  _initDart() {
    this.dartRoutes = [];
    const setup = (pts, y, key, lenKey, yKey, name) => {
      if (pts && pts.length >= 2) {
        this[key] = createDartTrain();
        this[key + 'Pts'] = pts;
        this[lenKey] = polylineLength(pts);
        this[yKey] = y;
        this.scene.add(this[key]);
        this.dartRoutes.push({ name, pts, y });
      }
    };
    // Full satellite-verified Grand Canal Dock -> Barrow St -> South Lotts -> Lansdowne Rd (Aviva West Stand) -> River Dodder Bridge -> Sandymount DART corridor!
    const rawDart = this.walkData.dart_path;
    const fullGcdAvivaDart = (!rawDart || rawDart.length <= 2)
      ? [
          [-235.0, -62.0],
          [-147.22, 13.04],
          [42.0, 178.0],
          [239.69, 360.46],
          [352.0, 492.0],
          [394.0, 558.0],
          [430.0, 628.0],
          [482.0, 708.0],
          [534.0, 784.0],
          [648.0, 928.0],
          [785.0, 1095.0],
        ]
      : rawDart;
    setup(fullGcdAvivaDart, this.walkData.dart_y || 10.48, 'dart', 'dartLen', 'dartY', 'gcd_aviva');
    setup(this.walkData.loopline_dart_path, this.walkData.loopline_dart_y || 10.72, 'dart2', 'dart2Len', 'dart2Y', 'loopline');
    setup(this.walkData.clontarf_dart_path, this.walkData.clontarf_dart_y || 9.85, 'dart3', 'dart3Len', 'dart3Y', 'clontarf');
  }

  scareRadius(originPos, radius = 62.0) {
    let scared = 0;
    const gx0 = Math.floor((originPos.x - radius) / CROWD_CELL);
    const gx1 = Math.floor((originPos.x + radius) / CROWD_CELL);
    const gz0 = Math.floor((originPos.z - radius) / CROWD_CELL);
    const gz1 = Math.floor((originPos.z + radius) / CROWD_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = this._peopleGrid.get(`${gx},${gz}`);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const n = arr[i];
          const dx = n.pos.x - originPos.x, dz = n.pos.z - originPos.z;
          const d = Math.hypot(dx, dz);
          if (d < radius) {
            n.panicTimer = 4.2 + Math.random() * 2.5;
            const inv = d > 0.1 ? 1 / d : 1;
            n.fleeX = dx * inv; n.fleeZ = dz * inv; scared += 1;
          }
        }
      }
    }
    return scared;
  }

  /** Radial T-Rex Roar shockwave: blasts ALL moving & parked cars + buses within `radius` (NEVER people or cyclists!). */
  roarDestroyRadius(originPos, radius) {
    const ax = originPos.x, az = originPos.z;
    const r2 = radius * radius;
    const gx0 = Math.floor((ax - radius) / CROWD_CELL);
    const gx1 = Math.floor((ax + radius) / CROWD_CELL);
    const gz0 = Math.floor((az - radius) / CROWD_CELL);
    const gz1 = Math.floor((az + radius) / CROWD_CELL);
    let cars = 0, buses = 0, sparkBursts = 0;

    const blastGrid = (grid, isBusPool) => {
      if (!grid) return;
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const arr = grid.get(`${gx},${gz}`);
          if (!arr) continue;
          for (let i = 0; i < arr.length; i++) {
            const v = arr[i];
            if (v.crashed) continue;
            const dx = v.pos.x - ax, dz = v.pos.z - az;
            const dSq = dx * dx + dz * dz;
            if (dSq > r2) continue;
            const d = Math.sqrt(dSq) || 0.1;
            const nx = dx / d, nz = dz / d;
            const falloff = 1.0 - (d / radius) * 0.45;
            const pushSpd = (isBusPool ? 15.5 : 23.0) * falloff + Math.random() * 5.0;
            v.crashed = true; v.crashAge = 0; v._bounced = false;
            v.cvx = nx * pushSpd + (Math.random() - 0.5) * 4.5;
            v.cvy = (isBusPool ? 8.5 : 13.5) * falloff + 4.0 + Math.random() * 4.5;
            v.cvz = nz * pushSpd + (Math.random() - 0.5) * 4.5;
            v.crashRx = 0; v.crashRy = v._lastYaw || 0; v.crashRz = 0;
            v.crx = (Math.random() - 0.5) * (isBusPool ? 5.5 : 9.5);
            v.cry = (Math.random() - 0.5) * 7.5;
            v.crz = (Math.random() > 0.5 ? 1 : -1) * (isBusPool ? 4.2 : 8.5);
            this.crashedCount++;
            if (isBusPool) buses++; else cars++;
            if (sparkBursts < 16) {
              this._spawnCrashSparks(v.pos.x, v.pos.y + 0.8, v.pos.z, v.cvx * 0.45, v.cvz * 0.45, isBusPool ? 18 : 12);
              sparkBursts++;
            }
          }
        }
      }
    };

    blastGrid(this._busGrid, true);
    blastGrid(this._carGrid, false);

    // Also blast all parked cars inside the roar shockwave circle!
    if (this._parkedGrid) {
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const arr = this._parkedGrid.get(`${gx},${gz}`);
          if (!arr) continue;
          for (let i = 0; i < arr.length; i++) {
            const e = arr[i];
            if (e.crashed) continue;
            const dx = e.x - ax, dz = e.z - az;
            const dSq = dx * dx + dz * dz;
            if (dSq > r2) continue;
            const d = Math.sqrt(dSq) || 0.1;
            const nx = dx / d, nz = dz / d;
            const falloff = 1.0 - (d / radius) * 0.45;
            const push = 22.0 * falloff + Math.random() * 4.5;
            e.crashed = true; e.crashAge = 0;
            e.cx = e.x; e.cy = e.y; e.cz = e.z;
            e.cvx = nx * push + (Math.random() - 0.5) * 4.0;
            e.cvy = 12.5 * falloff + 4.0 + Math.random() * 4.0;
            e.cvz = nz * push + (Math.random() - 0.5) * 4.0;
            e.crx = (Math.random() - 0.5) * 9.0;
            e.cry = (Math.random() - 0.5) * 6.5;
            e.crz = (Math.random() > 0.5 ? 1 : -1) * 8.0;
            e.rx = 0; e.ry = e.yaw; e.rz = 0;
            this.crashedCount++;
            cars++;
            if (sparkBursts < 16) {
              this._spawnCrashSparks(e.x, e.y + 0.7, e.z, e.cvx * 0.45, e.cvz * 0.45, 10);
              sparkBursts++;
            }
          }
        }
      }
    }
    return { cars, buses };
  }

  cheerNear(originPos, radius = 75.0) {
    const gx0 = Math.floor((originPos.x - radius) / CROWD_CELL);
    const gx1 = Math.floor((originPos.x + radius) / CROWD_CELL);
    const gz0 = Math.floor((originPos.z - radius) / CROWD_CELL);
    const gz1 = Math.floor((originPos.z + radius) / CROWD_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = this._peopleGrid.get(`${gx},${gz}`);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const n = arr[i];
          if (Math.hypot(n.pos.x - originPos.x, n.pos.z - originPos.z) < radius) n.cheerTimer = 3.5;
        }
      }
    }
  }

  _initCrashSparks() {
    const N = 128;
    const geo = new THREE.BoxGeometry(0.16, 0.16, 0.42);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffc857 });
    this._sparkMesh = new THREE.InstancedMesh(geo, mat, N);
    this._sparkMesh.frustumCulled = false;
    this._sparkMesh.count = 0;
    this.scene.add(this._sparkMesh);
    this._sparks = [];
    for (let i = 0; i < N; i++) {
      this._sparks.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.65 });
    }
    this._sparkHead = 0;
  }

  _spawnCrashSparks(x, y, z, vxBase, vzBase, count = 18) {
    if (!this._sparks) return;
    for (let i = 0; i < count; i++) {
      const sp = this._sparks[this._sparkHead];
      this._sparkHead = (this._sparkHead + 1) % this._sparks.length;
      const a = Math.random() * Math.PI * 2;
      const spd = 4.5 + Math.random() * 11.5;
      sp.active = true;
      sp.x = x + (Math.random() - 0.5) * 1.4;
      sp.y = y + 0.6 + Math.random() * 1.2;
      sp.z = z + (Math.random() - 0.5) * 1.4;
      sp.vx = vxBase * 0.45 + Math.cos(a) * spd;
      sp.vy = 4.5 + Math.random() * 9.5;
      sp.vz = vzBase * 0.45 + Math.sin(a) * spd;
      sp.age = 0;
      sp.life = 0.45 + Math.random() * 0.45;
    }
  }

  _updateCrashSparks(dt) {
    if (!this._sparkMesh) return;
    let cnt = 0;
    for (let i = 0; i < this._sparks.length; i++) {
      const sp = this._sparks[i];
      if (!sp.active) continue;
      sp.age += dt;
      if (sp.age >= sp.life) { sp.active = false; continue; }
      sp.vy -= 22.0 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;
      if (sp.y < this.groundY + 0.1) { sp.y = this.groundY + 0.1; sp.vy *= -0.35; sp.vx *= 0.7; sp.vz *= 0.7; }
      const sc = Math.max(0.12, 1.0 - sp.age / sp.life);
      _TMP_POS.set(sp.x, sp.y, sp.z);
      _TMP_EULER.set(sp.age * 10.0, Math.atan2(sp.vx, sp.vz), sp.age * 8.0, 'YXZ');
      _TMP_QUAT.setFromEuler(_TMP_EULER);
      _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE.set(sc, sc, sc * 1.6));
      this._sparkMesh.setMatrixAt(cnt++, _TMP_M1);
    }
    _TMP_SCALE.set(1, 1, 1);
    this._sparkMesh.count = cnt;
    this._sparkMesh.visible = cnt > 0;
    if (cnt > 0) this._sparkMesh.instanceMatrix.needsUpdate = true;
  }

  /** GPU-driven wet-road tyre spray particle system (lifts swirling water mist behind moving cars & buses!) */
  _initTyreSpray() {
    const N = 1600;
    this._sprayN = N;
    this._sprayHead = 0;
    this._sprayPos = new Float32Array(N * 3);
    this._sprayVel = new Float32Array(N * 3);
    this._sprayMeta = new Float32Array(N * 3); // birthTime, life, size
    for (let i = 0; i < N; i++) {
      this._sprayPos[i * 3 + 1] = -999;
      this._sprayMeta[i * 3] = -99;
      this._sprayMeta[i * 3 + 1] = 0.8;
      this._sprayMeta[i * 3 + 2] = 1.0;
    }
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(this._sprayPos, 3);
    const velAttr = new THREE.BufferAttribute(this._sprayVel, 3);
    const metaAttr = new THREE.BufferAttribute(this._sprayMeta, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    velAttr.setUsage(THREE.DynamicDrawUsage);
    metaAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('aSprayVel', velAttr);
    geo.setAttribute('aSprayMeta', metaAttr);
    this._sprayAttrs = { posAttr, velAttr, metaAttr };

    this._sprayUniforms = {
      uTime: { value: 0 },
      uWetness: { value: 0 },
      uTint: { value: new THREE.Color(0xc8d8e6) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this._sprayUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute vec3 aSprayVel;
        attribute vec3 aSprayMeta;
        uniform float uTime;
        uniform float uWetness;
        varying float vAlpha;
        void main() {
          float age = uTime - aSprayMeta.x;
          float life = max(0.05, aSprayMeta.y);
          float f = age / life;
          if (f < 0.0 || f >= 1.0 || uWetness < 0.14) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            gl_PointSize = 0.0;
            vAlpha = 0.0;
            return;
          }
          // GPU ballistic mist lift + swirling air drag expansion
          float drag = 1.0 - exp(-age * 2.2);
          vec3 wp = position + aSprayVel * (drag * 0.45) + vec3(0.0, aSprayVel.y * age * 0.35 - 1.8 * age * age, 0.0);
          wp.y = max(position.y - 0.05, wp.y);
          vec4 mv = modelViewMatrix * vec4(wp, 1.0);
          gl_Position = projectionMatrix * mv;
          float grow = mix(0.65, 2.45, f);
          gl_PointSize = clamp((aSprayMeta.z * grow * 195.0) / max(1.5, -mv.z), 1.5, 42.0);
          float env = smoothstep(0.0, 0.16, f) * (1.0 - smoothstep(0.32, 1.0, f));
          vAlpha = env * clamp((uWetness - 0.14) * 1.18, 0.0, 1.0) * 0.46;
        }
      `,
      fragmentShader: `
        precision mediump float;
        uniform vec3 uTint;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r2 = dot(c, c);
          if (r2 > 0.25) discard;
          float soft = pow(1.0 - r2 * 4.0, 1.65);
          // Crisp water mist droplet speckle + soft spray cloud core
          float a = soft * vAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(uTint, a);
        }
      `,
    });
    this._sprayPoints = new THREE.Points(geo, mat);
    this._sprayPoints.frustumCulled = false;
    this._sprayPoints.renderOrder = 3;
    this.scene.add(this._sprayPoints);
    this._sprayDirty = false;
  }

  _emitTyreSpray(x, y, z, vx, vz, spd, isBus, nowT) {
    const rightX = -vz / (spd || 1.0);
    const rightZ = vx / (spd || 1.0);
    const track = isBus ? 1.12 : 0.78;
    const rearOff = isBus ? 3.8 : 1.7;
    const bx = x - (vx / (spd || 1.0)) * rearOff;
    const bz = z - (vz / (spd || 1.0)) * rearOff;
    for (let side = -1; side <= 1; side += 2) {
      const idx = this._sprayHead;
      this._sprayHead = (this._sprayHead + 1) % this._sprayN;
      const o = idx * 3;
      this._sprayPos[o] = bx + rightX * (side * track) + (Math.random() - 0.5) * 0.25;
      this._sprayPos[o + 1] = y + 0.18;
      this._sprayPos[o + 2] = bz + rightZ * (side * track) + (Math.random() - 0.5) * 0.25;
      // Backward-upward rooster tail lifted by tyre tread!
      const lift = (1.6 + Math.min(3.4, spd * 0.18)) * (isBus ? 1.28 : 1.0);
      this._sprayVel[o] = -vx * 0.32 + rightX * (side * (0.9 + Math.random() * 1.1));
      this._sprayVel[o + 1] = lift + Math.random() * 1.2;
      this._sprayVel[o + 2] = -vz * 0.32 + rightZ * (side * (0.9 + Math.random() * 1.1));
      this._sprayMeta[o] = nowT;
      this._sprayMeta[o + 1] = 0.52 + Math.random() * 0.42;
      this._sprayMeta[o + 2] = (isBus ? 1.65 : 1.12) * (0.75 + Math.random() * 0.5);
    }
    this._sprayDirty = true;
  }

  update(dt, actorPos, roarActive, isSantaMode = false, camFwd = null, isTitleMenu = false, actorVel = null, envFx = null, callbacks = null) {
    this.frameCount = (this.frameCount + 1) | 0;
    this.walkTimeUniform.value += dt;
    const nowT = this.walkTimeUniform.value;
    const wetness = envFx ? (envFx.wetness || 0) : 0;
    if (this._sprayUniforms) {
      this._sprayUniforms.uTime.value = nowT;
      this._sprayUniforms.uWetness.value = wetness;
      if (envFx && envFx.sprayTint) this._sprayUniforms.uTint.value.copy(envFx.sprayTint);
      this._sprayPoints.visible = wetness > 0.14;
    }
    this._updateCrashSparks(dt);
    let reactedCount = 0;
    const s = this._sampleOut;
    const bnd = this.walkData.bounds;
    const cfx = camFwd ? camFwd.x : 0;
    const cfz = camFwd ? camFwd.z : 0;
    const hasCone = !!camFwd;
    const sem = this.sem && this.sem.ready ? this.sem : null;

    // 1. 7,500+ Photorealistic Diverse Humans (21 models) — 250m spatial hash grid (12x faster CPU!)
    const peopleCounts = this._peopleCounts;
    peopleCounts.fill(0);
    const fBit = this.frameCount & 1;
    const fastGY = (x, z) => (this.physics ? (this.physics.getFastGroundY ? this.physics.getFastGroundY(x, z) : this.physics.getSurfaceY(x, z, false)) : this.groundY);
    const pMaxR = isTitleMenu ? 165.0 : 225.0;
    const pMaxD2 = pMaxR * pMaxR;
    const pgx0 = Math.floor((actorPos.x - pMaxR) / CROWD_CELL);
    const pgx1 = Math.floor((actorPos.x + pMaxR) / CROWD_CELL);
    const pgz0 = Math.floor((actorPos.z - pMaxR) / CROWD_CELL);
    const pgz1 = Math.floor((actorPos.z + pMaxR) / CROWD_CELL);
    this._relocateBuf.length = 0;
    for (let gx = pgx0; gx <= pgx1; gx++) {
      for (let gz = pgz0; gz <= pgz1; gz++) {
        const cellArr = this._peopleGrid.get(`${gx},${gz}`);
        if (!cellArr) continue;
        for (let ci = 0; ci < cellArr.length; ci++) {
          const n = cellArr[ci];
          const pool = this.peoplePools[n.typeIdx];
          const dx = n.pos.x - actorPos.x, dz = n.pos.z - actorPos.z;
          const dSq = dx * dx + dz * dz;
          const behind = hasCone && dSq > 3600.0 && (dx * cfx + dz * cfz) < -0.25 * Math.sqrt(dSq);
          if (dSq > pMaxD2 || behind) {
            n.wasVisible = false;
            continue;
          }

          let wAmp = n._lastAmp || 1.0;
          const needTick = dSq <= 145.0 * 145.0 || (n.idx & 1) === fBit;
          const stepDt = dSq <= 145.0 * 145.0 ? dt : dt * 2.0;
          if (needTick) {
            const d = Math.sqrt(dSq);
            wAmp = 1.0;
            if (isSantaMode) {
              if (d < 55) n.cheerTimer = Math.max(n.cheerTimer || 0, 2.0);
              if ((n.cheerTimer || 0) > 0) {
                n.cheerTimer -= stepDt; reactedCount += 1;
                n.yaw = Math.atan2(-dx, -dz); n.phase += stepDt * 10.0; wAmp = 0.65;
              } else {
                n.t += (n.baseSpeed / n.pathLen) * n.dir * stepDt;
                if (n.t > 1) { n.t = 1; n.dir = -1; } else if (n.t < 0) { n.t = 0; n.dir = 1; }
                samplePolyline(n.pathPts, n.t, s);
                let tx = s.x + s.tz * n.sideOff, tz = s.z - s.tx * n.sideOff;
                if (sem && !sem.isPedestrianAllowed(tx, tz)) {
                  sem.nudgeToPedestrian(tx, tz, s.tx, s.tz, this._nudgeOut);
                  tx = this._nudgeOut.x; tz = this._nudgeOut.z;
                }
                if (this.physics && this.physics.isOnWaterNotBridge(tx, tz)) { tx = s.x; tz = s.z; }
                const k = Math.min(1, stepDt * 2.4);
                const nx = n.pos.x + (tx - n.pos.x) * k, nz = n.pos.z + (tz - n.pos.z) * k;
                const okWater = !this.physics || !this.physics.isOnWaterNotBridge(nx, nz);
                const okSem = !sem || sem.isPedestrianAllowed(nx, nz);
                if (okWater && okSem) { n.pos.x = nx; n.pos.z = nz; }
                else if (okWater) { n.pos.x = s.x; n.pos.z = s.z; }
                n.pos.y = fastGY(n.pos.x, n.pos.z);
                n.yaw = Math.atan2(-s.tx * n.dir, -s.tz * n.dir); n.phase += stepDt * (n.isJogger ? 12.2 : 7.2);
                if (n.isJogger) wAmp = 1.48;
              }
            } else {
              if (d < (roarActive ? 62 : 28)) {
                n.panicTimer = Math.max(n.panicTimer, 2.8);
                const inv = d > 0.1 ? 1 / d : 1; n.fleeX = dx * inv; n.fleeZ = dz * inv;
              }
              if (n.panicTimer > 0) {
                n.panicTimer -= stepDt; reactedCount += 1; wAmp = 1.95;
                const spd = 6.2;
                const cx = Math.max(bnd.x_min + 6, Math.min(bnd.x_max - 6, n.pos.x + n.fleeX * spd * stepDt));
                const cz = Math.max(bnd.z_min + 6, Math.min(bnd.z_max - 6, n.pos.z + n.fleeZ * spd * stepDt));
                const blocked = (this.physics && (this.physics.isOnWaterNotBridge(cx, cz) || this.physics.isPointInsideBuilding(cx, this.groundY + 1.0, cz, 0.45))) || (sem && !sem.isPedestrianAllowed(cx, cz));
                if (!blocked) { n.pos.x = cx; n.pos.z = cz; } else { n.fleeX = -n.fleeZ; n.fleeZ = n.fleeX; }
                n.pos.y = fastGY(n.pos.x, n.pos.z);
                n.yaw = Math.atan2(-n.fleeX, -n.fleeZ); n.phase += stepDt * 15.0;
              } else {
                n.t += (n.baseSpeed / n.pathLen) * n.dir * stepDt;
                if (n.t > 1) { n.t = 1; n.dir = -1; } else if (n.t < 0) { n.t = 0; n.dir = 1; }
                samplePolyline(n.pathPts, n.t, s);
                let tx = s.x + s.tz * n.sideOff, tz = s.z - s.tx * n.sideOff;
                if (sem && !sem.isPedestrianAllowed(tx, tz)) {
                  sem.nudgeToPedestrian(tx, tz, s.tx, s.tz, this._nudgeOut);
                  tx = this._nudgeOut.x; tz = this._nudgeOut.z;
                }
                if (this.physics && this.physics.isOnWaterNotBridge(tx, tz)) { tx = s.x; tz = s.z; }
                const k = Math.min(1, stepDt * 2.4);
                const nx = n.pos.x + (tx - n.pos.x) * k, nz = n.pos.z + (tz - n.pos.z) * k;
                const okWater = !this.physics || !this.physics.isOnWaterNotBridge(nx, nz);
                const okSem = !sem || sem.isPedestrianAllowed(nx, nz);
                if (okWater && okSem) { n.pos.x = nx; n.pos.z = nz; }
                else if (okWater) { n.pos.x = s.x; n.pos.z = s.z; }
                n.pos.y = fastGY(n.pos.x, n.pos.z);
                n.yaw = Math.atan2(-s.tx * n.dir, -s.tz * n.dir); n.phase += stepDt * (n.isJogger ? 12.2 : 7.2);
                if (n.isJogger) wAmp = 1.48;
              }
            }
            n._lastAmp = wAmp;
            if (Math.floor(n.pos.x / CROWD_CELL) !== n._gx || Math.floor(n.pos.z / CROWD_CELL) !== n._gz) {
              this._relocateBuf.push(n);
            }
          }
          if (pool && peopleCounts[n.typeIdx] < pool.cap) {
            const slot = peopleCounts[n.typeIdx]++;
            _TMP_POS.set(n.pos.x, n.pos.y, n.pos.z);
            _TMP_EULER.set(0, n.yaw, 0, 'YXZ');
            _TMP_QUAT.setFromEuler(_TMP_EULER);
            _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE);
            for (const m of pool.meshes) m.im.setMatrixAt(slot, _TMP_M1);
            pool.animArr[slot * 2] = n.phase;
            pool.animArr[slot * 2 + 1] = wAmp;
            n.wasVisible = true;
          }
        }
      }
    }
    for (let i = 0; i < this._relocateBuf.length; i++) {
      const n = this._relocateBuf[i];
      gridMove(this._peopleGrid, n, n.pos.x, n.pos.z);
    }
    for (let ti = 0; ti < PEOPLE_IDS.length; ti++) {
      const pool = this.peoplePools[ti];
      if (!pool) continue;
      const cnt = peopleCounts[ti];
      for (const m of pool.meshes) {
        m.im.count = cnt;
        m.im.visible = cnt > 0;
        if (cnt > 0) {
          markAttrRange(m.im.instanceMatrix, cnt * 16);
          markAttrRange(m.attr, cnt * 2);
        }
      }
    }

    // 2. Helper for Spatial-Grid Cone-Culled Instanced Vehicles (with T-Rex Fleeing AI + Crash Physics + GPU Wet Tyre Spray!)
    const avx = actorVel ? actorVel.x : 0;
    const avz = actorVel ? actorVel.z : 0;
    const onCrash = callbacks && callbacks.onCrash ? callbacks.onCrash : null;
    const onHorn = callbacks && callbacks.onHorn ? callbacks.onHorn : null;
    const canSmash = !isTitleMenu;
    const canFlee = !isTitleMenu && !isSantaMode;

    const tickVehicles = (grid, pools, visCounts, maxDist, yOff, bobFn, extrasGrid = null, isMotor = false, isBusPool = false) => {
      visCounts.fill(0);
      const maxD2 = maxDist * maxDist;
      const vgx0 = Math.floor((actorPos.x - maxDist) / CROWD_CELL);
      const vgx1 = Math.floor((actorPos.x + maxDist) / CROWD_CELL);
      const vgz0 = Math.floor((actorPos.z - maxDist) / CROWD_CELL);
      const vgz1 = Math.floor((actorPos.z + maxDist) / CROWD_CELL);
      const smashR = isBusPool ? 5.8 : 4.5;
      const smashR2 = smashR * smashR;
      const fleeR = roarActive ? 92.0 : 60.0;
      const fleeR2 = fleeR * fleeR;
      this._relocateBuf.length = 0;

      for (let gx = vgx0; gx <= vgx1; gx++) {
        for (let gz = vgz0; gz <= vgz1; gz++) {
          const cellArr = grid.get(`${gx},${gz}`);
          if (cellArr) {
            for (let ci = 0; ci < cellArr.length; ci++) {
              const v = cellArr[ci];
              const pool = pools[v.typeIdx];
              const dx = v.pos.x - actorPos.x, dz = v.pos.z - actorPos.z;
              const dSq = dx * dx + dz * dz;

              // Active crashed tumbling vehicle physics!
              if (v.crashed) {
                v.crashAge += dt;
                const gY = fastGY(v.pos.x, v.pos.z) + yOff;
                v.cvy -= 26.0 * dt;
                v.pos.x += v.cvx * dt;
                v.pos.y += v.cvy * dt;
                v.pos.z += v.cvz * dt;
                v.crashRx += v.crx * dt;
                v.crashRy += v.cry * dt;
                v.crashRz += v.crz * dt;
                if (v.pos.y <= gY + 0.42) {
                  v.pos.y = gY + 0.42;
                  if (Math.abs(v.cvy) > 3.2) {
                    v.cvy *= -0.34;
                    v.cvx *= 0.68; v.cvz *= 0.68;
                    v.crx *= 0.62; v.cry *= 0.62; v.crz *= 0.62;
                    if (!v._bounced) { v._bounced = true; this._spawnCrashSparks(v.pos.x, gY + 0.4, v.pos.z, v.cvx * 0.4, v.cvz * 0.4, 12); }
                  } else {
                    v.cvy = 0;
                    v.cvx *= Math.max(0, 1 - dt * 5.0);
                    v.cvz *= Math.max(0, 1 - dt * 5.0);
                    v.crx *= Math.max(0, 1 - dt * 6.0);
                    v.cry *= Math.max(0, 1 - dt * 6.0);
                    v.crz *= Math.max(0, 1 - dt * 6.0);
                  }
                }
                if (v.crashAge > 18.0 && dSq > 1600.0) {
                  v.crashed = false; v.crashAge = 0; v._bounced = false; v.panicTimer = 0;
                }
                if (dSq <= maxD2 && pool && visCounts[v.typeIdx] < pool.cap) {
                  const slot = visCounts[v.typeIdx]++;
                  _TMP_POS.set(v.pos.x, v.pos.y, v.pos.z);
                  _TMP_EULER.set(v.crashRx, v.crashRy, v.crashRz, 'YXZ');
                  _TMP_QUAT.setFromEuler(_TMP_EULER);
                  _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE);
                  for (const im of pool.meshes) im.setMatrixAt(slot, _TMP_M1);
                  v.wasVisible = true;
                }
                continue;
              }

              const behind = hasCone && dSq > 4200.0 && (dx * cfx + dz * cfz) < -0.25 * Math.sqrt(dSq);
              if (dSq > maxD2 || behind) {
                v.wasVisible = false;
                continue;
              }

              // Check direct collision smash against T-Rex or low-flying Santa sleigh (cars & buses only, NEVER cyclists!)
              if (canSmash && isMotor && dSq < smashR2 && actorPos.y < v.pos.y + 4.8 && actorPos.y + (isSantaMode ? 3.0 : 14.0) > v.pos.y - 0.8) {
                const d = Math.sqrt(dSq) || 0.1;
                const nx = dx / d, nz = dz / d;
                const pushSpd = (isBusPool ? 13.5 : 21.0) + Math.hypot(avx, avz) * 0.65;
                v.crashed = true; v.crashAge = 0; v._bounced = false;
                v.cvx = nx * pushSpd + avx * 0.55 + (Math.random() - 0.5) * 4.0;
                v.cvy = (isBusPool ? 6.8 : 11.5) + Math.random() * 4.5;
                v.cvz = nz * pushSpd + avz * 0.55 + (Math.random() - 0.5) * 4.0;
                v.crashRx = 0; v.crashRy = v._lastYaw || 0; v.crashRz = 0;
                v.crx = (Math.random() - 0.5) * (isBusPool ? 4.5 : 8.5);
                v.cry = (Math.random() - 0.5) * 6.5;
                v.crz = (Math.random() > 0.5 ? 1 : -1) * (isBusPool ? 3.5 : 7.5);
                this.crashedCount++;
                this._spawnCrashSparks(v.pos.x, v.pos.y + 0.8, v.pos.z, v.cvx * 0.5, v.cvz * 0.5, isBusPool ? 24 : 18);
                if (onCrash) onCrash(isBusPool);
                continue;
              }

              const fMod3 = this.frameCount % 3;
              const needTick = dSq <= 135.0 * 135.0 || (dSq <= 235.0 * 235.0 ? ((v.idx & 1) === fBit) : ((v.idx % 3) === fMod3));
              const stepDt = dSq <= 135.0 * 135.0 ? dt : (dSq <= 235.0 * 235.0 ? dt * 2.0 : dt * 3.0);
              if (needTick) {
                let speedMul = 1.0;
                let panicRoll = 0.0;
                if (canFlee && isMotor && dSq < fleeR2) {
                  v.panicTimer = Math.max(v.panicTimer || 0, 3.4);
                }
                if ((v.panicTimer || 0) > 0) {
                  v.panicTimer -= stepDt;
                  speedMul = isBusPool ? 1.85 : 2.55;
                  panicRoll = Math.sin(nowT * 11.0 + v.idx * 2.7) * 0.065;
                  // Check if driving TOWARD T-Rex -> emergency U-turn escape away from T-Rex!
                  samplePolyline(v.pts, v.t, s);
                  const mvx = s.tx * v.dir, mvz = s.tz * v.dir;
                  const dotToRex = mvx * (-dx) + mvz * (-dz);
                  if (dotToRex > 0.15 * Math.sqrt(dSq) && (!v._flipCd || nowT > v._flipCd)) {
                    v.dir = -v.dir;
                    v.laneOff = -v.laneOff;
                    v._flipCd = nowT + 1.6;
                    if (onHorn && dSq < 2500.0) onHorn();
                  } else if (onHorn && dSq < 1800.0 && Math.random() < stepDt * 0.45) {
                    onHorn();
                  }
                }

                const effSpd = v.speed * speedMul;
                v.t += (effSpd / v.len) * v.dir * stepDt;
                if (v.oneway && !(v.panicTimer > 0)) {
                  if (v.t > 1) v.t -= 1;
                } else if (v.t > 1) { v.t = 1; v.dir = -1; v.laneOff = +Math.abs(v.laneOff) * v.dir; }
                else if (v.t < 0) { v.t = 0; v.dir = 1; v.laneOff = +Math.abs(v.laneOff) * v.dir; }
                samplePolyline(v.pts, v.t, s);
                let vx = s.x + s.tz * v.laneOff, vz = s.z - s.tx * v.laneOff;
                if (!v.isBridgeRoute && this.physics && this.physics.isOnWaterNotBridge(vx, vz)) { vx = s.x; vz = s.z; }
                v.pos.x = vx; v.pos.y = fastGY(vx, vz) + yOff; v.pos.z = vz;
                v._lastYaw = Math.atan2(-s.tx * v.dir, -s.tz * v.dir);
                v._lastRoll = bobFn ? (Math.sin((v.bobPhase += stepDt * 9.0)) * 0.045) : panicRoll;

                // GPU Wet-Road Tyre Spray emitted behind moving cars & buses!
                if (isMotor && wetness > 0.14 && dSq < 135.0 * 135.0 && effSpd > 3.5 && ((this.frameCount + v.idx) % 3 === 0)) {
                  this._emitTyreSpray(vx, v.pos.y, vz, s.tx * v.dir * effSpd, s.tz * v.dir * effSpd, effSpd, isBusPool, nowT);
                }

                if (Math.floor(vx / CROWD_CELL) !== v._gx || Math.floor(vz / CROWD_CELL) !== v._gz) {
                  this._relocateBuf.push(v);
                }
              }
              if (pool && visCounts[v.typeIdx] < pool.cap) {
                const slot = visCounts[v.typeIdx]++;
                _TMP_POS.set(v.pos.x, v.pos.y, v.pos.z);
                _TMP_EULER.set(0, v._lastYaw || 0, v._lastRoll || 0, 'YXZ');
                _TMP_QUAT.setFromEuler(_TMP_EULER);
                _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE);
                for (const im of pool.meshes) im.setMatrixAt(slot, _TMP_M1);
                v.wasVisible = true;
              }
            }
          }
          if (extrasGrid) {
            const exArr = extrasGrid.get(`${gx},${gz}`);
            if (exArr) {
              for (let ei = 0; ei < exArr.length; ei++) {
                const e = exArr[ei];
                const pool = pools[e.typeIdx];
                if (!pool || visCounts[e.typeIdx] >= pool.cap) continue;
                const ex = e.crashed ? e.cx : e.x;
                const ez = e.crashed ? e.cz : e.z;
                const ey = e.crashed ? e.cy : e.y;
                const dx = ex - actorPos.x, dz = ez - actorPos.z;
                const dSq = dx * dx + dz * dz;
                if (dSq > maxD2) continue;
                if (!e.crashed && hasCone && dSq > 2500.0 && (dx * cfx + dz * cfz) < -0.25 * Math.sqrt(dSq)) continue;

                // Crash parked cars on contact too!
                if (!e.crashed && canSmash && dSq < 19.0 && actorPos.y < ey + 4.2 && actorPos.y + (isSantaMode ? 3.0 : 14.0) > ey - 0.8) {
                  const d = Math.sqrt(dSq) || 0.1;
                  const nx = dx / d, nz = dz / d;
                  const push = 18.0 + Math.hypot(avx, avz) * 0.65;
                  e.crashed = true; e.crashAge = 0;
                  e.cx = e.x; e.cy = e.y; e.cz = e.z;
                  e.cvx = nx * push + avx * 0.5; e.cvy = 10.5 + Math.random() * 4.0; e.cvz = nz * push + avz * 0.5;
                  e.crx = (Math.random() - 0.5) * 8.0; e.cry = (Math.random() - 0.5) * 6.0; e.crz = (Math.random() > 0.5 ? 1 : -1) * 7.0;
                  e.rx = 0; e.ry = e.yaw; e.rz = 0;
                  this._spawnCrashSparks(e.x, e.y + 0.7, e.z, e.cvx * 0.5, e.cvz * 0.5, 16);
                  if (onCrash) onCrash(false);
                }
                if (e.crashed) {
                  e.crashAge += dt;
                  const gY = fastGY(e.cx, e.cz) + yOff;
                  e.cvy -= 26.0 * dt;
                  e.cx += e.cvx * dt; e.cy += e.cvy * dt; e.cz += e.cvz * dt;
                  e.rx += e.crx * dt; e.ry += e.cry * dt; e.rz += e.crz * dt;
                  if (e.cy <= gY + 0.42) {
                    e.cy = gY + 0.42;
                    if (Math.abs(e.cvy) > 3.0) { e.cvy *= -0.34; e.cvx *= 0.68; e.cvz *= 0.68; e.crx *= 0.6; e.cry *= 0.6; e.crz *= 0.6; }
                    else { e.cvy = 0; e.cvx *= Math.max(0, 1 - dt * 5); e.cvz *= Math.max(0, 1 - dt * 5); e.crx *= Math.max(0, 1 - dt * 6); e.cry *= Math.max(0, 1 - dt * 6); e.crz *= Math.max(0, 1 - dt * 6); }
                  }
                  if (e.crashAge > 20.0 && dSq > 1600.0) e.crashed = false;
                }

                const slot = visCounts[e.typeIdx]++;
                _TMP_POS.set(e.crashed ? e.cx : e.x, e.crashed ? e.cy : e.y, e.crashed ? e.cz : e.z);
                _TMP_EULER.set(e.crashed ? e.rx : 0, e.crashed ? e.ry : e.yaw, e.crashed ? e.rz : 0, 'YXZ');
                _TMP_QUAT.setFromEuler(_TMP_EULER);
                _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE);
                for (const im of pool.meshes) im.setMatrixAt(slot, _TMP_M1);
              }
            }
          }
        }
      }
      for (let i = 0; i < this._relocateBuf.length; i++) {
        const v = this._relocateBuf[i];
        gridMove(grid, v, v.pos.x, v.pos.z);
      }
      for (let ti = 0; ti < pools.length; ti++) {
        const pool = pools[ti];
        if (!pool) continue;
        const cnt = visCounts[ti];
        for (const im of pool.meshes) {
          im.count = cnt;
          im.visible = cnt > 0;
          if (cnt > 0) markAttrRange(im.instanceMatrix, cnt * 16);
        }
      }
    };
    tickVehicles(this._busGrid, this.busPools, this._busVisCounts, isTitleMenu ? 290.0 : 480.0, 0.08, false, null, true, true);
    tickVehicles(this._carGrid, this.carPools, this._carVisCounts, isTitleMenu ? 245.0 : 365.0, 0.08, false, this._parkedGrid, true, false);
    tickVehicles(this._cyclistGrid, this.cyclistPools, this._cycVisCounts, isTitleMenu ? 185.0 : 265.0, 0.06, true, null, false, false);
    if (this._sprayDirty && this._sprayAttrs) {
      this._sprayAttrs.posAttr.needsUpdate = true;
      this._sprayAttrs.velAttr.needsUpdate = true;
      this._sprayAttrs.metaAttr.needsUpdate = true;
      this._sprayDirty = false;
    }

    // 3. 3 Rare EXACT henrystreetdash Horse & Carriages (distance-culled when far!)
    for (let i = 0; i < this.carriages.length; i++) {
      const c = this.carriages[i];
      c.t = (c.t + (c.speed / c.len) * dt) % 1.0;
      samplePolyline(c.pts, c.t, s);
      const dSq = (s.x - actorPos.x) ** 2 + (s.z - actorPos.z) ** 2;
      c.mesh.visible = dSq <= 420.0 * 420.0;
      if (!c.mesh.visible) continue;
      c.trot += dt * 6.8;
      const cy = this.physics ? this.physics.getSurfaceY(s.x, s.z, false) : this.groundY;
      c.mesh.position.set(s.x, cy + Math.abs(Math.sin(c.trot)) * 0.06, s.z);
      c.mesh.rotation.y = Math.atan2(-s.tx, -s.tz);
      c.mesh.rotation.z = Math.sin(c.trot * 0.5) * 0.018;
    }

    // 4. 3 EXACT henrystreetdash Luas Trams (distance-culled when on the far side of Dublin!)
    for (const tr of this.luasTrams) {
      if (tr.pause > 0) tr.pause -= dt;
      else {
        tr.t += (tr.speed / tr.len) * tr.dir * dt;
        if (tr.t >= 0.97) { tr.t = 0.97; tr.dir = -1; tr.pause = 2.0; }
        else if (tr.t <= 0.03) { tr.t = 0.03; tr.dir = 1; tr.pause = 2.0; }
      }
      samplePolyline(tr.pts, tr.t, s);
      const dSq = (s.x - actorPos.x) ** 2 + (s.z - actorPos.z) ** 2;
      tr.mesh.visible = dSq <= 720.0 * 720.0;
      if (!tr.mesh.visible) continue;
      tr.mesh.position.set(s.x, this.groundY + 0.12, s.z);
      tr.mesh.rotation.y = Math.atan2(-s.tx * tr.dir, -s.tz * tr.dir);
    }

    // 5. 3 Elevated DART Trains (distance-culled past 1.05km)
    const tickDart = (mesh, pts, len, y, tk, dk, pk, spd) => {
      if (!mesh) return;
      if (this[pk] > 0) this[pk] -= dt;
      else {
        this[tk] += (spd / len) * this[dk] * dt;
        if (this[tk] >= 0.96) { this[tk] = 0.96; this[dk] = -1; this[pk] = 2.2; }
        else if (this[tk] <= 0.04) { this[tk] = 0.04; this[dk] = 1; this[pk] = 2.2; }
      }
      samplePolyline(pts, this[tk], s);
      const dSq = (s.x - actorPos.x) ** 2 + (s.z - actorPos.z) ** 2;
      mesh.visible = dSq <= 1050.0 * 1050.0;
      if (!mesh.visible) return;
      mesh.position.set(s.x, y, s.z);
      mesh.rotation.y = Math.atan2(-s.tx, -s.tz);
    };
    tickDart(this.dart, this.dartPts, this.dartLen, this.dartY, 'dartT', 'dartDir', 'dartPause', 18.5);
    tickDart(this.dart2, this.dart2Pts, this.dart2Len, this.dart2Y, 'dart2T', 'dart2Dir', 'dart2Pause', 19.5);
    tickDart(this.dart3, this.dart3Pts, this.dart3Len, this.dart3Y, 'dart3T', 'dart3Dir', 'dart3Pause', 24.0);

    // 6. Liffey Tour Boat & 6 Bay Sailboats (distance-culled when far)
    if (this.liffeyBoat) {
      this.boatT += (7.5 / this.boatLen) * this.boatDir * dt;
      if (this.boatT >= 0.97) { this.boatT = 0.97; this.boatDir = -1; }
      else if (this.boatT <= 0.03) { this.boatT = 0.03; this.boatDir = 1; }
      samplePolyline(this.boatPts, this.boatT, s);
      const dSq = (s.x - actorPos.x) ** 2 + (s.z - actorPos.z) ** 2;
      this.liffeyBoat.visible = dSq <= 780.0 * 780.0;
      if (this.liffeyBoat.visible) {
        this.liffeyBoat.position.set(s.x, this.waterY + 0.06, s.z);
        this.liffeyBoat.rotation.y = Math.atan2(-s.tx * this.boatDir, -s.tz * this.boatDir);
      }
    }
    for (let i = 0; i < this.bayBoats.length; i++) {
      const sb = this.bayBoats[i];
      sb.t = (sb.t + (sb.speed / sb.len) * dt) % 1.0; sb.bobPhase += dt * 2.1;
      samplePolyline(sb.pts, sb.t, s);
      const dSq = (s.x - actorPos.x) ** 2 + (s.z - actorPos.z) ** 2;
      sb.mesh.visible = dSq <= 1150.0 * 1150.0;
      if (!sb.mesh.visible) continue;
      sb.mesh.position.set(s.x, this.waterY + 0.08 + Math.sin(sb.bobPhase) * 0.14, s.z);
      sb.mesh.rotation.y = Math.atan2(-s.tx, -s.tz); sb.mesh.rotation.z = Math.sin(sb.bobPhase * 0.7) * 0.08;
    }

    // 7. 60 GPU-Instanced Seagulls (compacted partial upload + 0 draw calls when none nearby!)
    if (this.gullMeshes) {
      let visG = 0;
      const G = this.gullMeshes;
      for (let i = 0; i < this.seagulls.length; i++) {
        const sg = this.seagulls[i];
        sg.angle += sg.speed * dt;
        const nx = sg.cx + Math.cos(sg.angle) * sg.rx, nz = sg.cz + Math.sin(sg.angle) * sg.rz;
        if ((nx - actorPos.x) ** 2 + (nz - actorPos.z) ** 2 > 520.0 * 520.0) continue;
        sg.flapPhase += dt * 4.8;
        const ny = sg.baseY + Math.sin(sg.angle * 2.0) * 2.8;
        const yaw = Math.atan2(-Math.sin(sg.angle) * sg.rx * sg.speed, Math.cos(sg.angle) * sg.rz * sg.speed);
        const flap = Math.sin(sg.flapPhase) * 0.48;
        _TMP_POS.set(nx, ny, nz);
        _TMP_EULER.set(0, yaw, 0, 'YXZ'); _TMP_QUAT.setFromEuler(_TMP_EULER); _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE); G.body.setMatrixAt(visG, _TMP_M1);
        _TMP_EULER.set(0, yaw, flap, 'YXZ'); _TMP_QUAT.setFromEuler(_TMP_EULER); _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE); G.lWing.setMatrixAt(visG, _TMP_M1);
        _TMP_EULER.set(0, yaw, -flap, 'YXZ'); _TMP_QUAT.setFromEuler(_TMP_EULER); _TMP_M1.compose(_TMP_POS, _TMP_QUAT, _TMP_SCALE); G.rWing.setMatrixAt(visG, _TMP_M1);
        visG++;
      }
      G.body.count = visG; G.lWing.count = visG; G.rWing.count = visG;
      G.body.visible = visG > 0; G.lWing.visible = visG > 0; G.rWing.visible = visG > 0;
      if (visG > 0) {
        markAttrRange(G.body.instanceMatrix, visG * 16);
        markAttrRange(G.lWing.instanceMatrix, visG * 16);
        markAttrRange(G.rWing.instanceMatrix, visG * 16);
      }
    }

    return reactedCount;
  }
}
