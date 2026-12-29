/* Domaine — Live Blender GLB Archetype Loader & Cache (v19)
 * Seamlessly swaps procedural meshes for Blender-refined .glb assets exported via /blender-refine,
 * preserving species tinting, seasonal foliage hooks (Autumn/Winter/Spring), and night lanterns.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const loader = new GLTFLoader();
const protoCache = new Map(); // key -> { root, height }
const pendingMap = new Map(); // key -> Array<{ group, item, targetHeight, onUpgrade }>
const loadingKeys = new Set();

const V = "19";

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

  // ---- Trees: preserve exact species leaf/blossom colors + seasonal metadata ----
  if (archKey.startsWith("tree_") && /Mat_Tree_Leaf/i.test(mName)) {
    const shape = p.shape || "round";
    const isBlossom = shape.includes("blossom");
    const isEG = EVERGREEN_SHAPES.has(shape);
    const leafHex = p.leaf || "#4f773b";
    const autHex = p.autumn || "#c4842f";
    const bloomHex = isBlossom ? (p.bloom || "#f3bfd0") : null;
    const baseHex = bloomHex || leafHex;

    let shade = 1.0;
    if (/Sun/i.test(mName)) shade = 1.24;
    else if (/Dark/i.test(mName)) shade = 0.66;

    const cloned = mat.clone();
    cloned.side = THREE.DoubleSide;
    cloned.color.copy(tintShade(baseHex, shade));
    child.material = cloned;

    child.userData.isFoliage = true;
    child.userData.leafColor = tintShade(leafHex, shade);
    child.userData.autumnColor = tintShade(autHex, shade);
    child.userData.evergreen = isEG;
    child.userData.bloomColor = bloomHex ? tintShade(bloomHex, shade) : null;
    child.userData.baseScale = child.scale.clone();
    return;
  }

  // ---- Willow leaves (vertex colors already present; register seasonal foliage!) ----
  if (archKey === "tree_willow" && /willow_leaves|leaf/i.test(objName + " " + mName)) {
    child.userData.isFoliage = true;
    child.userData.leafColor = new THREE.Color("#6b8e4e");
    child.userData.autumnColor = new THREE.Color("#c9a83a");
    child.userData.evergreen = false;
    child.userData.bloomColor = null;
    child.userData.baseScale = child.scale.clone();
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
}

function normalizeGltfRoot(gltfScene) {
  const wrapper = new THREE.Group();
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
      const proto = normalizeGltfRoot(gltf.scene);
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
