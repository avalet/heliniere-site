/* Domaine — Shared Offscreen Three.js 3D Model Snapshot Renderer for Catalogue
 * Lazily renders real in-game meshes from createAssetObject() onto a compact cream studio card,
 * caching data URLs in memory so scrolling all 528 items stays smooth with zero WebGL context leaks.
 */
import * as THREE from "three";
import { createAssetObject } from "./assetFactory.js?v=20";

const PREVIEW_W = 280;
const PREVIEW_H = 220;
const cache = new Map(); // id -> dataUrl
const queue = [];
let pumping = false;
let renderer = null;
let scene = null;
let camera = null;
let webglFailed = false;

function ensureRenderer() {
  if (webglFailed) return false;
  if (renderer) return true;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(PREVIEW_W, PREVIEW_H, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    scene = new THREE.Scene();
    scene.background = new THREE.Color("#f3ede0");

    const hemi = new THREE.HemisphereLight("#fff9eb", "#c7bea8", 1.15);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight("#fff2d6", 1.85);
    sun.position.set(18, 28, 22);
    scene.add(sun);

    const rim = new THREE.DirectionalLight("#d6e4f2", 0.65);
    rim.position.set(-16, 12, -18);
    scene.add(rim);

    camera = new THREE.PerspectiveCamera(34, PREVIEW_W / PREVIEW_H, 0.2, 600);
    return true;
  } catch (err) {
    console.warn("modelPreview WebGL unavailable:", err);
    webglFailed = true;
    return false;
  }
}

function disposeObject(obj) {
  // Note: assetFactory.js shares materials & textures via matPool/caches; do not dispose shared pools.
  obj.traverse((child) => {
    if (child.geometry && !child.geometry.userData?.shared) {
      child.geometry.dispose();
    }
  });
}

function renderOne(def) {
  if (cache.has(def.id)) return cache.get(def.id);
  if (!ensureRenderer()) return null;

  let obj = null;
  try {
    obj = createAssetObject(def);
    scene.add(obj);
    obj.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    if (box.isEmpty()) {
      size.set(2, 2, 2);
      center.set(0, 1, 0);
    } else {
      box.getSize(size);
      box.getCenter(center);
    }

    const maxDim = Math.max(size.x, size.y, size.z, 1.2);
    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const fitDist = (maxDim / (2 * Math.tan(fovRad / 2))) * 1.48;
    const flatTile = size.y < Math.max(size.x, size.z) * 0.14;
    const elev = flatTile ? 0.86 : 0.48;
    const azim = Math.PI * 0.24;

    camera.position.set(
      center.x + Math.cos(elev) * Math.sin(azim) * fitDist,
      center.y + Math.sin(elev) * fitDist,
      center.z + Math.cos(elev) * Math.cos(azim) * fitDist
    );
    camera.lookAt(center);
    camera.near = Math.max(0.05, fitDist * 0.02);
    camera.far = Math.max(200, fitDist * 10);
    camera.updateProjectionMatrix();

    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL("image/jpeg", 0.84);
    cache.set(def.id, dataUrl);
    return dataUrl;
  } catch (err) {
    console.warn("modelPreview failed for", def?.id, err);
    return null;
  } finally {
    if (obj) {
      scene.remove(obj);
      disposeObject(obj);
    }
  }
}

function pump() {
  if (pumping) return;
  pumping = true;
  const step = () => {
    const item = queue.shift();
    if (!item) {
      pumping = false;
      return;
    }
    const url = renderOne(item.def);
    item.callbacks.forEach((cb) => cb(url));
    if (queue.length) requestAnimationFrame(step);
    else pumping = false;
  };
  requestAnimationFrame(step);
}

export function getCachedModelPreview(id) {
  return cache.get(id) || null;
}

export function requestModelPreview(def, cb) {
  if (!def || !def.id) { cb(null); return; }
  if (cache.has(def.id)) { cb(cache.get(def.id)); return; }
  const existing = queue.find((q) => q.def.id === def.id);
  if (existing) {
    existing.callbacks.push(cb);
    return;
  }
  queue.push({ def, callbacks: [cb] });
  pump();
}
