/* Domaine — Live Blender GLB Archetype Loader & Cache (v19)
 * Seamlessly swaps procedural meshes for Blender-refined .glb assets exported via /blender-refine,
 * preserving species tinting, seasonal foliage hooks (Autumn/Winter/Spring), and night lanterns.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { getStonePBR, getRoofPBR, getLeafClusterTexture, getBarkPBR } from "./textures.js?v=14";

const loader = new GLTFLoader();
const protoCache = new Map(); // key -> { root, height }
const pendingMap = new Map(); // key -> Array<{ group, item, targetHeight, onUpgrade }>
const loadingKeys = new Set();

const V = "26";

function ensureBoxUVs(geometry, tileW = 4.0, tileH = 4.0) {
  if (!geometry || geometry.attributes.uv) return;
  const pos = geometry.attributes.position;
  if (!pos) return;
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const nrm = geometry.attributes.normal;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
    let u = 0, v = 0;
    if (ny >= nx && ny >= nz) {
      u = x / tileW;
      v = z / tileH;
    } else if (nx >= nz) {
      u = z / tileW;
      v = y / tileH;
    } else {
      u = x / tileW;
      v = y / tileH;
    }
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

function applyArchWallPBR(child, item, rep = [3, 2]) {
  const p = item?.params || {};
  ensureBoxUVs(child.geometry, 4.0, 4.0);
  const stone = p.stone || "tuffeau";
  const pbr = getStonePBR(stone, p.stoneColor || "#ede2c8", p.mortar || "#cfc2a5", p.seed || 7, rep);
  const mat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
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
  child.material = mat;
  child.userData.isStone = true;
  child.userData.baseColor = new THREE.Color("#ffffff");
  child.userData.baseRoughness = mat.roughness;
}

function applyArchRoofPBR(child, item, rep = [3, 2]) {
  const p = item?.params || {};
  ensureBoxUVs(child.geometry, 3.5, 3.5);
  const kind = p.roof || "slate";
  const pbr = getRoofPBR(kind, p.roofColor || "#3d4654", p.seed || 31, rep);
  const mat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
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
  child.material = mat;
  child.userData.isRoof = true;
  child.userData.baseColor = new THREE.Color("#ffffff");
  child.userData.baseRoughness = mat.roughness;
}
let postUpgradeHook = null;
export function setBlenderPostUpgradeHook(fn) {
  postUpgradeHook = typeof fn === "function" ? fn : null;
}

const EVERGREEN_SHAPES = new Set([
  "cypress", "cedar", "spruce", "pine", "pine_umbrella", "umbrella",
  "evergreen_round", "olive", "blossom_eg", "citrus_pot", "topiary_pot",
]);

function tintShade(hex, mult) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(mult);
  return c;
}

export const BLENDER_ARCHETYPES = [
  // ---- Batch 1: Trees (covers 98 / 100 catalog trees!) ----
  {
    key: "tree_willow",
    url: `./assets/models/tree_willow.glb?v=${V}`,
    match: (item) => item?.kind === "tree" && item?.params?.shape === "willow",
    getTargetHeight: (item) => Number(item?.params?.h) || 7.2,
  },
  {
    key: "tree_cypress",
    url: `./assets/models/tree_cypress.glb?v=${V}`,
    match: (item) => item?.kind === "tree" && item?.params?.shape === "cypress",
    getTargetHeight: (item) => Number(item?.params?.h) || 9.0,
  },
  {
    key: "tree_poplar",
    url: `./assets/models/tree_poplar.glb?v=${V}`,
    match: (item) => item?.kind === "tree" && item?.params?.shape === "poplar",
    getTargetHeight: (item) => Number(item?.params?.h) || 10.2,
  },
  {
    key: "tree_cedar",
    url: `./assets/models/tree_cedar.glb?v=${V}`,
    match: (item) => item?.kind === "tree" && ["cedar", "spruce", "pine"].includes(item?.params?.shape),
    getTargetHeight: (item) => Number(item?.params?.h) || 9.5,
  },
  {
    key: "tree_pine_umbrella",
    url: `./assets/models/tree_pine_umbrella.glb?v=${V}`,
    match: (item) => item?.kind === "tree" && ["pine_umbrella", "umbrella"].includes(item?.params?.shape),
    getTargetHeight: (item) => Number(item?.params?.h) || 8.4,
  },
  {
    key: "tree_olive",
    url: `./assets/models/tree_olive.glb?v=${V}`,
    match: (item) => item?.kind === "tree" && item?.params?.shape === "olive",
    getTargetHeight: (item) => Number(item?.params?.h) || 4.8,
  },
  {
    key: "tree_birch",
    url: `./assets/models/tree_birch.glb?v=${V}`,
    match: (item) => item?.kind === "tree" && item?.params?.shape === "birch",
    getTargetHeight: (item) => Number(item?.params?.h) || 7.6,
  },
  {
    key: "tree_oak",
    url: `./assets/models/tree_oak.glb?v=${V}`,
    match: (item) => item?.kind === "tree" && [
      "round", "evergreen_round", "round_purple", "linden",
      "maple_red", "blossom", "blossom_eg", "blossom_purple",
    ].includes(item?.params?.shape),
    getTargetHeight: (item) => Number(item?.params?.h) || 7.6,
  },

  // ---- Batch 1A: Garden Decor & Architecture ----
  {
    key: "urn_medici",
    url: `./assets/models/urn_medici.glb?v=${V}`,
    match: (item) => item?.kind === "urn",
    getTargetHeight: () => 2.15,
  },
  {
    key: "bench_park",
    url: `./assets/models/bench_park.glb?v=${V}`,
    match: (item) => item?.kind === "bench",
    getTargetHeight: () => 0.94,
  },
  {
    key: "lantern_french",
    url: `./assets/models/lantern_french.glb?v=${V}`,
    match: (item) => item?.kind === "lantern",
    getTargetHeight: () => 3.9,
  },
  {
    key: "gazebo_kiosque",
    url: `./assets/models/gazebo_kiosque.glb?v=${V}`,
    match: (item) => item?.kind === "gazebo",
    getTargetHeight: (item) => Number(item?.params?.h) ? Number(item.params.h) + 2.0 : 5.8,
  },
  {
    key: "pergola_french",
    url: `./assets/models/pergola_french.glb?v=${V}`,
    match: (item) => item?.kind === "pergola",
    getTargetHeight: () => 3.55,
  },

  // ---- Batch 2: Vehicles, Garden Decor & Architecture ----
  {
    key: "car_2cv",
    url: `./assets/models/car_2cv.glb?v=${V}`,
    match: (item) => item?.kind === "car_vintage",
    getTargetHeight: () => 1.56,
  },
  {
    key: "car_sedan",
    url: `./assets/models/car_sedan.glb?v=${V}`,
    match: (item) => item?.kind === "car_sedan",
    getTargetHeight: () => 1.44,
  },
  {
    key: "truck_typeh",
    url: `./assets/models/truck_typeh.glb?v=${V}`,
    match: (item) => item?.kind === "truck",
    getTargetHeight: () => 2.34,
  },
  {
    key: "tractor_vintage",
    url: `./assets/models/tractor_vintage.glb?v=${V}`,
    match: (item) => item?.kind === "tractor",
    getTargetHeight: () => 2.48,
  },
  {
    key: "wheelbarrow_wood",
    url: `./assets/models/wheelbarrow_wood.glb?v=${V}`,
    match: (item) => item?.kind === "wheelbarrow",
    getTargetHeight: () => 0.84,
  },
  {
    key: "statue_classical",
    url: `./assets/models/statue_classical.glb?v=${V}`,
    match: (item) => item?.kind === "statue",
    getTargetHeight: () => 3.05,
  },
  {
    key: "dining_set",
    url: `./assets/models/dining_set.glb?v=${V}`,
    match: (item) => item?.kind === "dining",
    getTargetHeight: () => 0.92,
  },
  {
    key: "well_stone",
    url: `./assets/models/well_stone.glb?v=${V}`,
    match: (item) => item?.kind === "well",
    getTargetHeight: () => 3.45,
  },
  {
    key: "bridge_arch",
    url: `./assets/models/bridge_arch.glb?v=${V}`,
    match: (item) => item?.kind === "bridge",
    getTargetHeight: () => 2.95,
  },
  {
    key: "turret_french",
    url: `./assets/models/turret_french.glb?v=${V}`,
    match: (item) => item?.kind === "turret",
    getTargetHeight: (item) => (Number(item?.params?.h) || 9.2) + 8.0,
  },
  {
    key: "orangerie_glass",
    url: `./assets/models/orangerie_glass.glb?v=${V}`,
    match: (item) => item?.kind === "orangerie",
    getTargetHeight: (item) => (Number(item?.params?.h) || 4.8) + 2.0,
  },

  // ---- Batch 3: Living Animals (all Blender animal GLBs face -Z; rotate PI to match +Z forward in simulation.js) ----
  {
    key: "animal_horse",
    url: `./assets/models/animal_horse.glb?v=${V}`,
    match: (item) => item?.kind === "horse",
    getTargetHeight: () => 2.25,
    rotY: Math.PI,
  },
  {
    key: "animal_cow",
    url: `./assets/models/animal_cow.glb?v=${V}`,
    match: (item) => item?.kind === "cow",
    getTargetHeight: () => 1.55,
    rotY: Math.PI,
  },
  {
    key: "animal_sheep",
    url: `./assets/models/animal_sheep.glb?v=${V}`,
    match: (item) => item?.kind === "sheep",
    getTargetHeight: () => 0.85,
    rotY: Math.PI,
  },
  {
    key: "animal_swan",
    url: `./assets/models/animal_swan.glb?v=${V}`,
    match: (item) => item?.kind === "swan",
    getTargetHeight: () => 0.92,
    rotY: Math.PI,
  },
  {
    key: "animal_peacock",
    url: `./assets/models/animal_peacock.glb?v=${V}`,
    match: (item) => item?.kind === "peacock",
    getTargetHeight: () => 1.28,
    rotY: Math.PI,
  },
  {
    key: "animal_deer",
    url: `./assets/models/animal_deer.glb?v=${V}`,
    match: (item) => item?.kind === "deer",
    getTargetHeight: () => 2.38,
    rotY: Math.PI,
  },
  {
    key: "animal_dog",
    url: `./assets/models/animal_dog.glb?v=${V}`,
    match: (item) => item?.kind === "dog",
    getTargetHeight: () => 0.78,
    rotY: Math.PI,
  },
  {
    key: "animal_cat",
    url: `./assets/models/animal_cat.glb?v=${V}`,
    match: (item) => item?.kind === "cat",
    getTargetHeight: () => 0.56,
    rotY: Math.PI,
  },

  // ---- Batch 4: Architecture & Estate Landmarks (10 GLBs) ----
  {
    key: "greenhouse_victorian",
    url: `./assets/models/greenhouse_victorian.glb?v=${V}`,
    match: (item) => item?.kind === "greenhouse",
    getTargetHeight: (item) => Number(item?.params?.h) || 3.6,
  },
  {
    key: "pigeonnier_round",
    url: `./assets/models/pigeonnier_round.glb?v=${V}`,
    match: (item) => item?.kind === "pigeonnier",
    getTargetHeight: (item) => (Number(item?.params?.h) || 6.5) + 1.4,
  },
  {
    key: "chapel_gothic",
    url: `./assets/models/chapel_gothic.glb?v=${V}`,
    match: (item) => item?.kind === "chapel",
    getTargetHeight: () => 13.0,
  },
  {
    key: "gate_royal",
    url: `./assets/models/gate_royal.glb?v=${V}`,
    match: (item) => item?.kind === "gate",
    getTargetHeight: () => 4.6,
  },
  {
    key: "stair_double",
    url: `./assets/models/stair_double.glb?v=${V}`,
    match: (item) => item?.kind === "staircase",
    getTargetHeight: () => 3.4,
  },
  {
    key: "fountain_versailles",
    url: `./assets/models/fountain_versailles.glb?v=${V}`,
    match: (item) => item?.kind === "fountain",
    getTargetHeight: (item) => Math.max(2.9, (Number(item?.params?.rad) || 3.6) * 0.96),
  },
  {
    key: "marquee_wedding",
    url: `./assets/models/marquee_wedding.glb?v=${V}`,
    match: (item) => item?.kind === "marquee",
    getTargetHeight: () => 5.3,
  },
  {
    key: "parasol_linen",
    url: `./assets/models/parasol_linen.glb?v=${V}`,
    match: (item) => item?.kind === "parasol",
    getTargetHeight: () => 2.85,
  },
  {
    key: "firepit_iron",
    url: `./assets/models/firepit_iron.glb?v=${V}`,
    match: (item) => item?.kind === "firepit",
    getTargetHeight: () => 1.05,
  },
  {
    key: "beehive_provence",
    url: `./assets/models/beehive_provence.glb?v=${V}`,
    match: (item) => item?.kind === "beehive",
    getTargetHeight: () => 1.25,
  },

  // ---- Batch 5: Botanicals, Topiaries, Potager & Vineyard (12 GLBs) ----
  {
    key: "citrus_versailles",
    url: `./assets/models/citrus_versailles.glb?v=${V}`,
    match: (item) => item?.kind === "tree" && item?.params?.shape === "citrus_pot",
    getTargetHeight: (item) => Number(item?.params?.h) || 2.7,
  },
  {
    key: "topiary_crate",
    url: `./assets/models/topiary_crate.glb?v=${V}`,
    match: (item) => (item?.kind === "tree" && item?.params?.shape === "topiary_pot") || (item?.kind === "plant" && item?.params?.ptype === "box_cone"),
    getTargetHeight: (item) => Number(item?.params?.h) || 2.1,
  },
  {
    key: "box_ball",
    url: `./assets/models/box_ball.glb?v=${V}`,
    match: (item) => item?.kind === "plant" && item?.params?.ptype === "box_ball",
    getTargetHeight: (item) => Number(item?.params?.h) || 0.85,
  },
  {
    key: "box_spiral",
    url: `./assets/models/box_spiral.glb?v=${V}`,
    match: (item) => item?.kind === "plant" && item?.params?.ptype === "box_spiral",
    getTargetHeight: (item) => Number(item?.params?.h) || 2.0,
  },
  {
    key: "rose_bush",
    url: `./assets/models/rose_bush.glb?v=${V}`,
    match: (item) => item?.kind === "plant" && item?.params?.ptype === "flower_bush",
    getTargetHeight: (item) => Number(item?.params?.h) || 1.1,
  },
  {
    key: "rose_standard",
    url: `./assets/models/rose_standard.glb?v=${V}`,
    match: (item) => item?.kind === "plant" && item?.params?.ptype === "rose_std",
    getTargetHeight: (item) => Number(item?.params?.h) || 1.6,
  },
  {
    key: "lavender_bush",
    url: `./assets/models/lavender_bush.glb?v=${V}`,
    match: (item) => item?.kind === "plant" && item?.params?.ptype === "lavender",
    getTargetHeight: (item) => Number(item?.params?.h) || 0.82,
  },
  {
    key: "flower_tuft",
    url: `./assets/models/flower_tuft.glb?v=${V}`,
    match: (item) => item?.kind === "plant" && item?.params?.ptype === "flower_tuft",
    getTargetHeight: (item) => Number(item?.params?.h) || 1.05,
  },
  {
    key: "grass_ornamental",
    url: `./assets/models/grass_ornamental.glb?v=${V}`,
    match: (item) => item?.kind === "plant" && item?.params?.ptype === "grass_tuft",
    getTargetHeight: (item) => Number(item?.params?.h) || 1.45,
  },
  {
    key: "bamboo_clump",
    url: `./assets/models/bamboo_clump.glb?v=${V}`,
    match: (item) => item?.kind === "plant" && item?.params?.ptype === "bamboo",
    getTargetHeight: (item) => Number(item?.params?.h) || 2.8,
  },
  {
    key: "potager_bed",
    url: `./assets/models/potager_bed.glb?v=${V}`,
    match: (item) => item?.kind === "plant" && item?.params?.ptype === "potager_bed",
    getTargetHeight: (item) => 0.72 * (Number(item?.params?.scale) || 1),
  },
  {
    key: "vineyard_row",
    url: `./assets/models/vineyard_row.glb?v=${V}`,
    match: (item) => item?.kind === "vineyard",
    getTargetHeight: () => 1.85,
  },

  // ---- Batch 6 (v24): Thumbnail-Faithful Architecture, Parterres & Water ----
  {
    key: "grange_french",
    url: `./assets/models/grange_french.glb?v=${V}`,
    match: (item) => item?.kind === "grange",
    getTargetHeight: (item) => (Number(item?.params?.h) || 4.1) + 3.1,
  },
  {
    key: "preau_french",
    url: `./assets/models/preau_french.glb?v=${V}`,
    match: (item) => item?.kind === "preau",
    getTargetHeight: () => 5.55,
  },
  {
    key: "parterre_broderie",
    url: `./assets/models/parterre_broderie.glb?v=${V}`,
    match: (item) => item?.kind === "parterre",
    getTargetHeight: () => 1.42,
  },
  {
    key: "pool_french",
    url: `./assets/models/pool_french.glb?v=${V}`,
    match: (item) => item?.kind === "pool",
    getTargetHeight: () => 0.96,
  },
  {
    key: "pond_basin",
    url: `./assets/models/pond_basin.glb?v=${V}`,
    match: (item) => item?.id === "pond_0" || item?.id === "pond_1",
    getTargetHeight: () => 0.88,
  },
];

export function matchBlenderArchetype(item) {
  return BLENDER_ARCHETYPES.find((a) => a.match(item)) || null;
}

function configureMaterialAndMeta(child, item, archKey) {
  const p = item?.params || {};
  const mat = child.material;
  if (!mat) return;
  const mName = mat.name || "";
  const objName = child.name || "";

  // Fix double-sided rendering on thin botanical leaf/petal cards
  if (/leaf|leaves|twig|grass|foliage|bloom|wisteria/i.test(objName + " " + mName)) {
    mat.side = THREE.DoubleSide;
  }

  // ---- Universal seasonal/weather/night overlay hooks (apply before archetype early returns!) ----
  if (/Snow_Cap|Mat_Snow_Cap/i.test(objName + " " + mName)) {
    child.userData.isSnowOnly = true;
    child.visible = false;
    child.castShadow = false;
    return;
  }
  if (/Autumn_Leaves|Mat_Autumn_Ground/i.test(objName + " " + mName)) {
    child.userData.isAutumnOnly = true;
    child.visible = false;
    child.castShadow = false;
    return;
  }
  if (/NightGlow|Mat_Night_Glass/i.test(objName + " " + mName)) {
    const cloned = mat.clone();
    cloned.transparent = true;
    cloned.opacity = 0.0;
    cloned.depthWrite = false;
    cloned.emissive = new THREE.Color("#f5b95d");
    cloned.emissiveIntensity = 1.0;
    child.material = cloned;
    child.castShadow = false;
    child.userData.nightGlow = true;
    return;
  }
  if (/Mat_Pool_Light/i.test(mName) || /Pool_NightGlow/i.test(objName)) {
    const cloned = mat.clone();
    cloned.emissive = new THREE.Color("#4cdff2");
    cloned.emissiveIntensity = 0;
    child.material = cloned;
    child.userData.isPoolLight = true;
    child.userData.poolNight = /night/i.test(item?.id || "");
    return;
  }
  if (/Mat_(Turret|Pig|Chapel|Grange|Preau|Hive)_Roof|Mat_(Marquee|Parasol)_Fabric/i.test(mName)) {
    child.userData.isRoof = true;
    if (mName === "Mat_Marquee_Fabric") child.userData.isWarmInterior = true;
  }
  if (/Mat_.*_(Stone|Wall|Coping)|Mat_(Well|Bridge|Pond)_Stone/i.test(mName)) {
    child.userData.isStone = true;
  }
  if (/Mat_.*_Wood|Mat_Bark|Mat_.*_Bark/i.test(mName)) {
    child.userData.isWood = true;
  }
  if (/Mat_(Fnt|Pool|Pond)_Water/i.test(mName)) {
    child.userData.isWater = true;
  }
  if (/Mat_Plant_Flower|Mat_Pergola_Bloom/i.test(mName)) {
    child.userData.isFlower = true;
  }

  // ---- Trees: unified alpha-cutout botanical foliage + furrowed bark PBR + seasonal lifecycle ----
  if (archKey.startsWith("tree_") && /Mat_Tree_Leaf/i.test(mName)) {
    const shape = p.shape || "round";
    const isBlossom = shape.includes("blossom");
    const isEG = EVERGREEN_SHAPES.has(shape);
    const leafHex = p.leaf || "#4f773b";
    const autHex = p.autumn || "#c4842f";
    const bloomHex = isBlossom ? (p.bloom || "#f3bfd0") : null;
    const baseHex = bloomHex || leafHex;

    let shade = 1.15;
    if (/Sun/i.test(mName)) shade = 1.38;
    else if (/Dark/i.test(mName)) shade = 0.78;

    const leafVariant = archKey === "tree_willow"
      ? "willow"
      : (["tree_cypress", "tree_cedar", "tree_pine_umbrella"].includes(archKey) ? "needle" : "broad");

    const cloned = mat.clone();
    cloned.map = getLeafClusterTexture(leafVariant);
    cloned.alphaTest = 0.38;
    cloned.side = THREE.DoubleSide;
    cloned.roughness = 0.78;
    cloned.metalness = 0.02;
    cloned.envMapIntensity = 0.48;
    cloned.color.copy(tintShade(baseHex, shade));
    cloned.needsUpdate = true;
    child.material = cloned;

    child.userData.isFoliage = true;
    child.userData.leafColor = tintShade(leafHex, shade);
    child.userData.autumnColor = tintShade(autHex, shade);
    child.userData.evergreen = isEG;
    child.userData.hideInWinter = !isEG;
    child.userData.bloomColor = bloomHex ? tintShade(bloomHex, shade) : null;
    child.userData.baseScale = child.scale.clone();
    return;
  }

  if (archKey.startsWith("tree_") && /Mat_(Tree|Birch)_Bark/i.test(mName)) {
    const isBirch = mName === "Mat_Birch_Bark" || archKey === "tree_birch";
    const barkPbr = getBarkPBR(isBirch ? "birch" : "oak");
    const barkCol = isBirch
      ? "#ffffff"
      : (archKey === "tree_olive" ? "#b6afa2" : (archKey === "tree_pine_umbrella" ? "#bd8c6c" : "#ffffff"));
    const barkMat = new THREE.MeshStandardMaterial({
      color: barkCol,
      map: barkPbr.map,
      bumpMap: barkPbr.bumpMap,
      bumpScale: isBirch ? 0.08 : 0.16,
      roughness: isBirch ? 0.82 : 0.92,
      envMapIntensity: 0.35,
    });
    child.material = barkMat;
    child.userData.isWood = true;
    child.userData.baseColor = new THREE.Color(barkCol);
    child.userData.baseRoughness = barkMat.roughness;
    return;
  }

  // ---- Medici Urn: stone & foliage variants ----
  if (archKey === "urn_medici") {
    if (mName === "Mat_Urn_Stone" && p.color) {
      const cloned = mat.clone();
      cloned.color.set(p.color);
      child.material = cloned;
    } else if (/Mat_Urn_Foliage/i.test(mName) && p.plantColor) {
      const shade = /Light/i.test(mName) ? 1.2 : (/Dark/i.test(mName) ? 0.68 : 1.0);
      const cloned = mat.clone();
      cloned.side = THREE.DoubleSide;
      cloned.color.copy(tintShade(p.plantColor, shade));
      child.material = cloned;
    }
    return;
  }

  // ---- Park Bench: wood slats & wrought iron color variants ----
  if (archKey === "bench_park" && p.color) {
    if (mName === "Mat_AgedOak" || mName === "Mat_WroughtIron") {
      const isWood = mName === "Mat_AgedOak";
      const hex = p.color;
      const cloned = mat.clone();
      if (isWood && /#|rgb/i.test(hex)) {
        cloned.color.set(hex);
      } else if (!isWood) {
        cloned.color.copy(tintShade(hex, 0.72));
      }
      child.material = cloned;
    }
    return;
  }

  // ---- French Street Lantern: preserve glowing night glass ----
  if (archKey === "lantern_french" && /LanternGlass|Glass/i.test(mName + " " + objName)) {
    const cloned = mat.clone();
    cloned.color.set("#fff4cf");
    cloned.emissive = new THREE.Color("#ffbe5c");
    cloned.emissiveIntensity = 0.2;
    child.material = cloned;
    child.userData.isLantern = true;
    return;
  }

  // ---- French Gazebo / Kiosque: iron frame color variant ----
  if (archKey === "gazebo_kiosque" && mName === "Mat_GazIron" && p.frameColor) {
    const cloned = mat.clone();
    cloned.color.set(p.frameColor);
    child.material = cloned;
    return;
  }

  // ---- French Pergola: frame tint + wisteria vs climbing rose blooms ----
  if (archKey === "pergola_french") {
    if ((mName === "Mat_Pergola_Frame" || mName === "Mat_Pergola_Iron") && p.color) {
      const cloned = mat.clone();
      cloned.color.set(p.color);
      child.material = cloned;
    } else if (/Mat_Pergola_Bloom/i.test(mName)) {
      const bloomHex = p.wisteria ? "#9c85d4" : "#e67fa0";
      const shade = /Pale/i.test(mName) ? 1.18 : 0.94;
      const cloned = mat.clone();
      cloned.color.copy(tintShade(bloomHex, shade));
      child.material = cloned;
      child.userData.isFoliage = true;
      child.userData.leafColor = tintShade("#4a773a", shade);
      child.userData.autumnColor = tintShade("#c79e34", shade);
      child.userData.evergreen = false;
      child.userData.bloomColor = tintShade(bloomHex, shade);
    } else if (/Mat_Pergola_Leaf/i.test(mName)) {
      const shade = /Sun/i.test(mName) ? 1.2 : 0.95;
      child.userData.isFoliage = true;
      child.userData.leafColor = tintShade("#4a773a", shade);
      child.userData.autumnColor = tintShade("#c79e34", shade);
      child.userData.evergreen = false;
      child.userData.bloomColor = null;
    }
    return;
  }

  // ---- Batch 2: Vehicles (preserve body color variants across 2CV, Sedan, Type H, Tractor) ----
  if (["car_2cv", "car_sedan", "truck_typeh", "tractor_vintage"].includes(archKey)) {
    if (mName === "Mat_Body" && p.color) {
      const cloned = mat.clone();
      cloned.color.set(p.color);
      child.material = cloned;
    } else if (mName === "Mat_Glass") {
      const cloned = mat.clone();
      cloned.roughness = 0.08;
      cloned.metalness = 0.35;
      child.material = cloned;
    }
    return;
  }

  if (archKey === "wheelbarrow_wood" && mName === "Mat_Wood" && p.color) {
    const cloned = mat.clone();
    cloned.color.set(p.color);
    child.material = cloned;
    return;
  }

  if (archKey === "statue_classical" && mName === "Mat_Statue_Stone" && p.color) {
    const cloned = mat.clone();
    cloned.color.set(p.color);
    child.material = cloned;
    return;
  }

  if (archKey === "dining_set" && mName === "Mat_Table_Top" && p.color) {
    const cloned = mat.clone();
    cloned.color.set(p.color);
    child.material = cloned;
    return;
  }

  if (archKey === "well_stone" && mName === "Mat_Well_Stone" && p.stoneColor) {
    const cloned = mat.clone();
    cloned.color.set(p.stoneColor);
    child.material = cloned;
    return;
  }

  if (archKey === "bridge_arch" && /Mat_Bridge_(Stone|Trim)/.test(mName) && p.stoneColor) {
    const cloned = mat.clone();
    cloned.color.copy(tintShade(p.stoneColor, mName.endsWith("Trim") ? 1.06 : 0.96));
    child.material = cloned;
    return;
  }

  if (archKey === "turret_french") {
    if (mName === "Mat_Turret_Wall") {
      applyArchWallPBR(child, item, [3, 2]);
    } else if (mName === "Mat_Turret_Roof") {
      applyArchRoofPBR(child, item, [4, 2]);
    } else if (mName === "Mat_Turret_Glass") {
      child.material = mat.clone();
      child.userData.isWindow = true;
    }
    return;
  }

  if (archKey === "orangerie_glass") {
    if (mName === "Mat_Orangerie_Frame" && p.frameColor) {
      const cloned = mat.clone();
      cloned.color.set(p.frameColor);
      child.material = cloned;
    } else if (mName === "Mat_Orangerie_Glass") {
      const cloned = mat.clone();
      cloned.transparent = true;
      cloned.opacity = 0.42;
      cloned.roughness = 0.08;
      cloned.metalness = 0.18;
      cloned.depthWrite = false;
      child.material = cloned;
      child.castShadow = false;
    }
    return;
  }

  // ---- Batch 3: Animals (coat/fleece/mane variants) ----
  if (archKey.startsWith("animal_")) {
    if ((mName === "Mat_Coat" || mName === "Mat_Wool") && p.coat) {
      const cloned = mat.clone();
      cloned.color.set(p.coat);
      child.material = cloned;
    } else if (mName === "Mat_Mane" && p.mane) {
      const cloned = mat.clone();
      cloned.color.set(p.mane);
      child.material = cloned;
    }
    return;
  }

  // ---- Batch 4: Architecture & Estate Landmarks ----
  if (archKey === "greenhouse_victorian") {
    if (mName === "Mat_GH_Frame" && p.frameColor) {
      const cloned = mat.clone();
      cloned.color.set(p.frameColor);
      child.material = cloned;
    } else if (mName === "Mat_GH_Glass") {
      const cloned = mat.clone();
      cloned.transparent = true;
      cloned.opacity = 0.42;
      cloned.roughness = 0.08;
      cloned.metalness = 0.16;
      cloned.depthWrite = false;
      child.material = cloned;
      child.castShadow = false;
    }
    return;
  }

  if (archKey === "pigeonnier_round") {
    if (mName === "Mat_Pig_Wall") {
      applyArchWallPBR(child, item, [3, 2]);
    } else if (mName === "Mat_Pig_Roof") {
      applyArchRoofPBR(child, item, [3, 2]);
    }
    return;
  }

  if (archKey === "chapel_gothic") {
    if (mName === "Mat_Chapel_Stone") {
      applyArchWallPBR(child, item, [3, 2]);
    } else if (mName === "Mat_Chapel_Roof") {
      applyArchRoofPBR(child, item, [3, 2]);
    } else if (mName === "Mat_Chapel_Glass") {
      child.material = mat.clone();
      child.userData.isWindow = true;
    }
    return;
  }

  if (archKey === "gate_royal" && mName === "Mat_Gate_Gold" && p.gold === false) {
    const cloned = mat.clone();
    cloned.color.set("#202427");
    cloned.metalness = 0.85;
    cloned.roughness = 0.42;
    child.material = cloned;
    return;
  }

  if (archKey === "stair_double" && mName === "Mat_Stair_Stone" && p.stoneColor) {
    const cloned = mat.clone(); cloned.color.set(p.stoneColor); child.material = cloned;
    return;
  }

  if (archKey === "fountain_versailles") {
    if (mName === "Mat_Fnt_Stone" && p.coping) {
      const cloned = mat.clone(); cloned.color.set(p.coping); child.material = cloned;
    } else if (mName === "Mat_Fnt_Water") {
      const cloned = mat.clone();
      if (p.water) cloned.color.set(p.water);
      cloned.transparent = true; cloned.opacity = 0.82; cloned.roughness = 0.08;
      child.material = cloned;
    } else if (mName === "Mat_Fnt_Jet" || /WaterJets/i.test(objName)) {
      const cloned = mat.clone();
      cloned.transparent = true; cloned.opacity = 0.62; cloned.depthWrite = false;
      child.material = cloned;
      child.castShadow = false;
      child.userData.fountainJet = true;
    }
    return;
  }

  if (archKey === "marquee_wedding") {
    if (mName === "Mat_Marquee_Fabric" && p.color) {
      const cloned = mat.clone(); cloned.color.set(p.color); cloned.side = THREE.DoubleSide; child.material = cloned;
    } else if (mName === "Mat_Marquee_Trim" && p.accent) {
      const cloned = mat.clone(); cloned.color.set(p.accent); cloned.side = THREE.DoubleSide; child.material = cloned;
    }
    return;
  }

  if (archKey === "parasol_linen") {
    if (mName === "Mat_Parasol_Fabric" && p.color) {
      const cloned = mat.clone(); cloned.color.set(p.color); cloned.side = THREE.DoubleSide; child.material = cloned;
    } else if (mName === "Mat_Parasol_Wood" && p.accent) {
      const cloned = mat.clone(); cloned.color.set(p.accent); child.material = cloned;
    }
    return;
  }

  if (archKey === "firepit_iron") {
    if (mName === "Mat_Fire_Iron" && p.color) {
      const cloned = mat.clone(); cloned.color.set(p.color); child.material = cloned;
    } else if (mName === "Mat_Fire_Glow") {
      const cloned = mat.clone();
      const glow = p.accent || "#f28e2b";
      cloned.color.set(glow);
      cloned.emissive = new THREE.Color(glow);
      cloned.emissiveIntensity = 1.65;
      child.material = cloned;
      child.userData.isFire = true;
    }
    return;
  }

  if (archKey === "beehive_provence") {
    if (mName === "Mat_Hive_Wood" && p.color) {
      const cloned = mat.clone(); cloned.color.set(p.color); child.material = cloned;
    } else if (mName === "Mat_Hive_Roof" && p.accent) {
      const cloned = mat.clone(); cloned.color.set(p.accent); child.material = cloned;
    }
    return;
  }

  // ---- Batch 5: Botanicals, Topiaries, Potager & Vineyard ----
  if ([
    "citrus_versailles", "topiary_crate", "box_ball", "box_spiral",
    "rose_bush", "rose_standard", "lavender_bush", "flower_tuft",
    "grass_ornamental", "bamboo_clump", "potager_bed", "vineyard_row",
  ].includes(archKey)) {
    const isEG = ["citrus_versailles", "topiary_crate", "box_ball", "box_spiral", "bamboo_clump"].includes(archKey);
    const leafBase = archKey === "potager_bed" ? (p.flower || "#5d8a3c") : (p.leaf || p.base || p.color || "#446e34");
    const flowerBase = p.flower || p.accent || null;

    if (mName === "Mat_Citrus_Fruit" && p.bloom) {
      const cloned = mat.clone(); cloned.color.set(p.bloom); child.material = cloned;
      return;
    }
    if (mName === "Mat_Grape" && p.color) {
      const cloned = mat.clone(); cloned.color.set(p.color); child.material = cloned;
      return;
    }
    if (/Mat_Plant_Leaf/i.test(mName)) {
      const shade = /Sun/i.test(mName) ? 1.2 : (/Dark/i.test(mName) ? 0.68 : 1.0);
      const cloned = mat.clone();
      cloned.side = THREE.DoubleSide;
      cloned.color.copy(tintShade(leafBase, shade));
      child.material = cloned;
      child.userData.isFoliage = true;
      child.userData.leafColor = tintShade(leafBase, shade);
      child.userData.autumnColor = tintShade(isEG ? leafBase : "#c48c32", shade);
      child.userData.evergreen = isEG;
      child.userData.bloomColor = null;
      return;
    }
    if (/Mat_Plant_Flower/i.test(mName) && flowerBase) {
      const shade = /Light/i.test(mName) ? 1.18 : 1.0;
      const cloned = mat.clone();
      cloned.color.copy(tintShade(flowerBase, shade));
      child.material = cloned;
      return;
    }
    return;
  }

  // ---- Batch 6 (v24): Grange, Préau, Parterre, Pool & Pond Basin ----
  if (archKey === "grange_french") {
    if (mName === "Mat_Grange_Wall") { applyArchWallPBR(child, item, [3, 2]); }
    else if (mName === "Mat_Grange_Roof") { applyArchRoofPBR(child, item, [3, 2]); }
    else if (mName === "Mat_Grange_Glass") { child.material = mat.clone(); child.userData.isWindow = true; }
    return;
  }
  if (archKey === "preau_french") {
    if (mName === "Mat_Preau_Wall") { applyArchWallPBR(child, item, [2, 1]); }
    else if (mName === "Mat_Preau_Roof") { applyArchRoofPBR(child, item, [3, 2]); }
    return;
  }
  if (archKey === "parterre_broderie") {
    if (/Mat_Plant_Leaf/i.test(mName)) {
      const shade = /Sun/i.test(mName) ? 1.18 : 1.0;
      const base = p.boxwood || "#345930";
      const c = mat.clone(); c.color.copy(tintShade(base, shade)); child.material = c;
      child.userData.isFoliage = true; child.userData.leafColor = tintShade(base, shade);
      child.userData.autumnColor = tintShade(base, shade); child.userData.evergreen = true;
    } else if (mName === "Mat_Parterre_Gravel" && p.gravel) {
      const c = mat.clone(); c.color.set(p.gravel); child.material = c;
    }
    return;
  }
  if (archKey === "pool_french") {
    if (mName === "Mat_Pool_Coping" && p.coping) { const c = mat.clone(); c.color.set(p.coping); child.material = c; }
    else if (mName === "Mat_Pool_Water") {
      const c = mat.clone();
      if (p.water) c.color.set(p.water);
      c.transparent = true; c.opacity = 0.82; c.roughness = 0.06;
      child.material = c;
    }
    return;
  }
  if (archKey === "pond_basin") {
    if (mName === "Mat_Pond_Stone" && p.coping) { const c = mat.clone(); c.color.set(p.coping); child.material = c; }
    else if (mName === "Mat_Pond_Water") {
      const c = mat.clone();
      if (p.water) c.color.set(p.water);
      c.transparent = true; c.opacity = 0.84; c.roughness = 0.06;
      child.material = c;
    }
    return;
  }

  // ---- Generic optional tint hook ----
  if (p.tint && child.userData?.tintable) {
    const cloned = mat.clone();
    cloned.color.multiply(new THREE.Color(p.tint));
    child.material = cloned;
  }
}

function applyNormalizedClone(group, proto, targetHeight, item, archKey) {
  const clone = proto.root.clone(true);
  const scale = targetHeight / Math.max(0.1, proto.height);
  clone.scale.setScalar(scale);

  clone.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
    configureMaterialAndMeta(child, item, archKey);
  });

  // Preserve PointLights (e.g. night lanterns) & contact AO shadow discs while swapping geometry!
  const keep = group.children.filter((c) => c.isLight || c.userData?.isContactAO);
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
  keep.forEach((k) => group.add(k));
  group.add(clone);
  group.userData.isBlenderRefined = true;
  group.userData.blenderArchetype = archKey;
  postUpgradeHook?.(group);
}

function normalizeGltfRoot(gltfScene, arch = null) {
  const wrapper = new THREE.Group();
  if (arch?.rotY) gltfScene.rotation.y = arch.rotY;
  wrapper.add(gltfScene);
  wrapper.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(wrapper);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Center XZ around origin and ground bottom cleanly at y = 0
  gltfScene.position.set(-center.x, -box.min.y, -center.z);
  wrapper.updateMatrixWorld(true);
  return { root: wrapper, height: Math.max(0.1, size.y) };
}

function ensureArchetypeLoaded(arch) {
  if (protoCache.has(arch.key) || loadingKeys.has(arch.key)) return;
  loadingKeys.add(arch.key);
  loader.load(
    arch.url,
    (gltf) => {
      loadingKeys.delete(arch.key);
      const proto = normalizeGltfRoot(gltf.scene, arch);
      protoCache.set(arch.key, proto);
      const waiters = pendingMap.get(arch.key) || [];
      pendingMap.delete(arch.key);
      waiters.forEach(({ group, item, targetHeight, onUpgrade }) => {
        applyNormalizedClone(group, proto, targetHeight, item, arch.key);
        onUpgrade?.(group);
      });
    },
    undefined,
    (err) => {
      loadingKeys.delete(arch.key);
      pendingMap.delete(arch.key);
      console.warn("Blender GLB skipped (fallback procedural):", arch.key, err?.message || err);
    }
  );
}

export function attachBlenderUpgrade(group, item, onUpgrade = null) {
  const arch = matchBlenderArchetype(item);
  if (!arch) return false;
  const targetHeight = arch.getTargetHeight(item);

  if (protoCache.has(arch.key)) {
    applyNormalizedClone(group, protoCache.get(arch.key), targetHeight, item, arch.key);
    onUpgrade?.(group);
    return true;
  }

  if (!pendingMap.has(arch.key)) pendingMap.set(arch.key, []);
  pendingMap.get(arch.key).push({ group, item, targetHeight, onUpgrade });
  ensureArchetypeLoaded(arch);
  return true;
}

export function hasBlenderArchetype(item) {
  return Boolean(matchBlenderArchetype(item));
}
