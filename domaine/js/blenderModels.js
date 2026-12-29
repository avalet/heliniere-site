/* Domaine — Live Blender GLB Archetype Loader & Cache (v18)
 * Seamlessly swaps procedural meshes for Blender-refined .glb assets exported via /blender-refine,
 * keeping instant 0ms first-frame rendering while upgrading objects automatically once loaded.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const loader = new GLTFLoader();
const protoCache = new Map(); // key -> { root, height }
const pendingMap = new Map(); // key -> Array<{ group, targetHeight, tintColor, onUpgrade }>
const loadingKeys = new Set();

export const BLENDER_ARCHETYPES = [
  {
    key: "tree_willow",
    url: "./assets/models/tree_willow.glb?v=18",
    match: (item) => item?.kind === "tree" && item?.params?.shape === "willow",
    getTargetHeight: (item) => Number(item?.params?.h) || 7.2,
  },
  // Ready for additional /blender-refine archetype exports:
  // { key: "urn_medici", url: "./assets/models/urn_medici.glb?v=18", match: (item) => item?.kind === "urn", getTargetHeight: () => 1.55 },
];

export function matchBlenderArchetype(item) {
  return BLENDER_ARCHETYPES.find((a) => a.match(item)) || null;
}

function applyNormalizedClone(group, proto, targetHeight, tintColor) {
  const clone = proto.root.clone(true);
  const scale = targetHeight / Math.max(0.1, proto.height);
  clone.scale.setScalar(scale);

  clone.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
    if (child.material && tintColor && child.userData?.tintable) {
      child.material = child.material.clone();
      child.material.color.multiply(new THREE.Color(tintColor));
    }
    // Fix double-sided leaves exported from Blender
    if (child.material && /leaf|leaves|twig|grass/i.test(child.name + " " + (child.material.name || ""))) {
      child.material.side = THREE.DoubleSide;
    }
  });

  // Replace procedural placeholder children cleanly
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
  group.add(clone);
  group.userData.isBlenderRefined = true;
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
      waiters.forEach(({ group, targetHeight, tintColor, onUpgrade }) => {
        applyNormalizedClone(group, proto, targetHeight, tintColor);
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
  const tintColor = item?.params?.tint || null;

  if (protoCache.has(arch.key)) {
    applyNormalizedClone(group, protoCache.get(arch.key), targetHeight, tintColor);
    onUpgrade?.(group);
    return true;
  }

  if (!pendingMap.has(arch.key)) pendingMap.set(arch.key, []);
  pendingMap.get(arch.key).push({ group, targetHeight, tintColor, onUpgrade });
  ensureArchetypeLoaded(arch);
  return true;
}

export function hasBlenderArchetype(item) {
  return Boolean(matchBlenderArchetype(item));
}
