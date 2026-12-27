/* Domaine — Main Three.js Engine + Cozy Botanical /gta-style-menu + Mobile-First Build Mode */
import * as THREE from "three";
import { OrbitControls } from "./controls.js?v=10";
import { BUILD_TABS, CATALOG_ITEMS, getCatalogById } from "./catalog500.js";
import { createAssetObject } from "./assetFactory.js?v=13";
import {
  DomaineEnvironment,
  SEASON_LIST, WEATHER_LIST, LIGHT_LIST,
  SEASON_LABELS, WEATHER_LABELS, LIGHT_LABELS,
} from "./environment.js?v=13";
import { ESTATE_PRESETS } from "./presets.js?v=8";
import { DomaineAudio } from "./audio.js";
import { getGroundTexture } from "./textures.js?v=13";
import { getThumbUrl, THUMB_IDS } from "./thumbs.js?v=12";

const SLIDES = [
  { src: "./assets/menu/slide_loire.webp", tag: "CHÂTEAU DE LA LOIRE • HEURE DORÉE" },
  { src: "./assets/menu/slide_orangerie.webp", tag: "ORANGERIE & VERRIÈRE BELLE ÉPOQUE" },
  { src: "./assets/menu/slide_potager.webp", tag: "POTAGER RENAISSANCE & FONTAINE" },
  { src: "./assets/menu/slide_manoir.webp", tag: "MANOIR DE MAYENNE, GRANGE & PRÉAU" },
  { src: "./assets/menu/slide_bastide.webp", tag: "BASTIDE DE PROVENCE, PISCINE & TENNIS" },
];

const $ = (id) => document.getElementById(id);
const isMobileUI = () => window.innerWidth <= 768 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

const app = {
  mode: "loading", // loading | menu | build | photo
  presetIndex: 0,
  tool: "select", // select | place | stage | bulldoze | eyedrop
  selectedCatalogId: CATALOG_ITEMS[0].id,
  selectedUid: null, // placed object selected in select mode
  movingOrigin: null, // if staging came from moving an existing object
  activeTab: "structures",
  dockSearch: "",
  rotation: 0,
  snap: true,
  placed: [], // [{ uid, id, x, z, rot, obj }]
  undoStack: [],
  uidCounter: 1,
  slideIdx: 0,
  slideTimer: null,
  menuCursor: 0,
  pointerDownPos: null,
  draggingGhost: false,
  audio: new DomaineAudio(),
};

// ---------------- THREE.JS SETUP ----------------
const canvas = $("game-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.5, 420);
camera.position.set(34, 21, 39);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 4, 2);

// Base Estate Lawn Terrain (160x160 m)
const baseTex = getGroundTexture("grass", "#72964e", "#648943", 3, [20, 20]);
const baseGround = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.MeshStandardMaterial({ map: baseTex, color: "#6c9149", roughness: 0.94 })
);
baseGround.rotation.x = -Math.PI / 2;
baseGround.receiveShadow = true;
scene.add(baseGround);

// Subtle Build Grid
const gridHelper = new THREE.GridHelper(96, 48, "#ffffff", "#ffffff");
gridHelper.material.opacity = 0.14;
gridHelper.material.transparent = true;
gridHelper.position.y = 0.02;
gridHelper.visible = false;
scene.add(gridHelper);

// Environment System
const env = new DomaineEnvironment(scene, renderer, baseGround);

// Placed objects root + ghost preview + glowing ring markers
const placedRoot = new THREE.Group();
scene.add(placedRoot);

let ghostObj = null;
const ghostRing = new THREE.Mesh(
  new THREE.RingGeometry(1.15, 1.48, 36),
  new THREE.MeshBasicMaterial({ color: "#f7d478", side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
);
ghostRing.rotation.x = -Math.PI / 2;
ghostRing.position.y = 0.08;
ghostRing.visible = false;
scene.add(ghostRing);

const selectRing = new THREE.Mesh(
  new THREE.RingGeometry(1.2, 1.55, 36),
  new THREE.MeshBasicMaterial({ color: "#7be082", side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
);
selectRing.rotation.x = -Math.PI / 2;
selectRing.position.y = 0.09;
selectRing.visible = false;
scene.add(selectRing);

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function sizeRingToObj(ring, obj) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  box.getSize(size);
  const rad = Math.max(1.25, Math.hypot(size.x, size.z) * 0.44);
  const s = rad / 1.35;
  ring.scale.set(s, s, 1);
  ring.userData.baseScale = s;
}

// ---------------- 2.5D PARALLAX SLIDE DECK ----------------
function initSlideDeck() {
  const wrap = $("bg-slides");
  const pips = $("load-pips");
  wrap.innerHTML = "";
  pips.innerHTML = "";
  SLIDES.forEach((sl, i) => {
    const div = document.createElement("div");
    div.className = "v-slide " + (i % 2 === 0 ? "dir-rtl" : "dir-ltr") + (i === 0 ? " is-active" : "");
    const img = document.createElement("img");
    img.src = sl.src;
    img.alt = sl.tag;
    img.loading = "eager";
    div.appendChild(img);
    wrap.appendChild(div);

    const pip = document.createElement("button");
    pip.type = "button";
    pip.className = "v-pip" + (i === 0 ? " is-active" : "");
    pip.addEventListener("click", () => {
      app.audio.unlock();
      app.audio.playTick();
      showSlide(i);
    });
    pips.appendChild(pip);
  });
}

function showSlide(i) {
  app.slideIdx = (i + SLIDES.length) % SLIDES.length;
  $("load-scene-tag").textContent = SLIDES[app.slideIdx].tag;
  document.querySelectorAll("#bg-slides .v-slide").forEach((el, idx) => {
    el.classList.toggle("is-active", idx === app.slideIdx);
  });
  document.querySelectorAll("#load-pips .v-pip").forEach((el, idx) => {
    el.classList.toggle("is-active", idx === app.slideIdx);
  });
}

function startLoadingSequence(durationMs = 2600) {
  app.mode = "loading";
  $("domaine-bg-deck").classList.remove("hidden", "fade-out");
  $("loading-screen").classList.remove("hidden");
  $("title-screen").classList.add("hidden");
  $("build-hud").classList.add("hidden");
  gridHelper.visible = false;

  clearInterval(app.slideTimer);
  app.slideTimer = setInterval(() => showSlide(app.slideIdx + 1), 4200);

  const stages = [
    "Chargement des pierres de tuffeau, schiste et granit…",
    "Composition des 528 éléments architecturaux et végétaux…",
    "Préparation des 4 saisons, météo et éclairages nocturnes…",
    "Accordage de la partition pastorale MuseScore…",
    "Ouverture des grilles du Domaine…",
  ];
  const t0 = performance.now();
  function tick(now) {
    const p = Math.min(1, (now - t0) / durationMs);
    const pct = Math.round(p * 100);
    $("load-bar").style.width = `${pct}%`;
    const st = stages[Math.min(stages.length - 1, Math.floor(p * stages.length))];
    $("load-status").textContent = `${st} ${pct}%`;
    if (p < 1 && app.mode === "loading") {
      requestAnimationFrame(tick);
    } else if (app.mode === "loading") {
      enterMenuMode();
    }
  }
  requestAnimationFrame(tick);
}

function enterMenuMode() {
  app.mode = "menu";
  clearInterval(app.slideTimer);
  $("loading-screen").classList.add("hidden");
  $("domaine-bg-deck").classList.add("fade-out");
  setTimeout(() => {
    if (app.mode !== "loading") $("domaine-bg-deck").classList.add("hidden");
  }, 680);
  $("title-screen").classList.remove("hidden");
  $("build-hud").classList.add("hidden");
  $("mobile-env-popover").classList.add("hidden");
  gridHelper.visible = false;
  exitStaging(false);
  clearSelection();
  controls.autoRotate = false;
  syncMenuLabels();
}

function enterBuildMode() {
  app.audio.unlock();
  app.audio.playConfirm();
  app.mode = "build";
  $("title-screen").classList.add("hidden");
  $("build-hud").classList.remove("hidden");
  $("btn-exit-photo").classList.add("hidden");
  controls.autoRotate = false;
  gridHelper.visible = app.snap;

  if (isMobileUI()) {
    app.tool = "select";
    setDockMinimized(true);
  } else {
    app.tool = "select";
    setDockMinimized(false);
  }
  updateToolButtons();
  updateCamModePill();
  syncHudLabels();
}

// ---------------- DOCK MINIMIZE / EXPAND ----------------
function setDockMinimized(minimized) {
  const dock = $("build-dock");
  const openPill = $("btn-open-build");
  if (minimized) {
    dock.classList.add("hidden");
    // Only show + Construire pill when no action bar is taking the bottom slot
    if (app.tool !== "stage" && !app.selectedUid) {
      openPill.classList.remove("hidden");
    } else {
      openPill.classList.add("hidden");
    }
  } else {
    dock.classList.remove("hidden", "collapsed");
    openPill.classList.add("hidden");
  }
}

// ---------------- ESTATE PRESET & OBJECT MANAGEMENT ----------------
function applyPresetCamera(preset) {
  const isPortrait = camera.aspect < 0.85;
  const basePos = new THREE.Vector3(...preset.camera.pos);
  const baseTarget = new THREE.Vector3(...preset.camera.target);
  if (isPortrait) {
    const offset = basePos.clone().sub(baseTarget).multiplyScalar(1.38);
    baseTarget.y -= 2.4;
    basePos.copy(baseTarget).add(offset);
  }
  camera.position.copy(basePos);
  controls.target.copy(baseTarget);
  controls._syncFromCamera();
  controls.update();
  app.heroBaseTheta = controls._targetSpherical.theta;
}

function loadPreset(idx) {
  app.presetIndex = (idx + ESTATE_PRESETS.length) % ESTATE_PRESETS.length;
  const preset = ESTATE_PRESETS[app.presetIndex];

  app.placed.forEach((p) => placedRoot.remove(p.obj));
  app.placed = [];
  app.undoStack = [];
  clearSelection();
  exitStaging(false);

  env.setState({ season: preset.season, weather: preset.weather, lighting: preset.lighting }, placedRoot);
  app.audio.setWeather(preset.weather);
  app.audio.setLighting(preset.lighting);

  preset.items.forEach((it) => {
    spawnItem(it.id, it.x, it.z, it.rot || 0, false);
  });
  env.applyToObjects(placedRoot);

  applyPresetCamera(preset);

  syncMenuLabels();
  syncHudLabels();
}

function spawnItem(catalogId, x, z, rot = 0, recordUndo = true) {
  const def = getCatalogById(catalogId);
  const obj = createAssetObject(def, { lighting: env.lighting });
  obj.position.set(x, 0, z);
  obj.rotation.y = rot;
  const uid = app.uidCounter++;
  obj.userData.uid = uid;
  obj.traverse((c) => {
    if (c.isMesh) c.userData.ownerUid = uid;
  });
  placedRoot.add(obj);
  const entry = { uid, id: def.id, x, z, rot, obj };
  app.placed.push(entry);
  if (recordUndo) {
    app.undoStack.push({ action: "add", entry });
    env.applyToObjects(obj);
  }
  $("hud-object-count").textContent = `${app.placed.length} éléments`;
  return entry;
}

function removeItemByUid(uid, recordUndo = true) {
  const idx = app.placed.findIndex((p) => p.uid === uid);
  if (idx === -1) return;
  const [entry] = app.placed.splice(idx, 1);
  placedRoot.remove(entry.obj);
  if (recordUndo) {
    app.undoStack.push({ action: "remove", id: entry.id, x: entry.x, z: entry.z, rot: entry.rot });
  }
  if (app.selectedUid === uid) clearSelection();
  $("hud-object-count").textContent = `${app.placed.length} éléments`;
}

function undoLast() {
  const last = app.undoStack.pop();
  if (!last) return;
  if (last.action === "add") {
    removeItemByUid(last.entry.uid, false);
  } else if (last.action === "remove") {
    spawnItem(last.id, last.x, last.z, last.rot, false);
    env.applyToObjects(placedRoot);
  }
  app.audio.playTick();
}

// ---------------- SELECTION & CONFIRM-TO-PLACE STAGING ----------------
function clearSelection() {
  app.selectedUid = null;
  selectRing.visible = false;
  $("select-action-bar").classList.add("hidden");
  if (app.mode === "build" && isMobileUI() && $("build-dock").classList.contains("hidden") && app.tool !== "stage") {
    $("btn-open-build").classList.remove("hidden");
  }
}

function selectPlaced(uid) {
  const found = app.placed.find((p) => p.uid === uid);
  if (!found) {
    clearSelection();
    return;
  }
  exitStaging(false);
  app.selectedUid = found.uid;
  const def = getCatalogById(found.id);
  $("sab-name").textContent = def.name;
  $("select-action-bar").classList.remove("hidden");
  $("btn-open-build").classList.add("hidden");
  if (isMobileUI()) $("build-dock").classList.add("hidden");
  selectRing.position.set(found.x, 0.09, found.z);
  sizeRingToObj(selectRing, found.obj);
  selectRing.visible = true;
}

function clearGhost() {
  if (ghostObj) {
    scene.remove(ghostObj);
    ghostObj = null;
  }
  ghostRing.visible = false;
}

function buildGhostMesh(catalogId) {
  clearGhost();
  const def = getCatalogById(catalogId);
  ghostObj = createAssetObject(def, { lighting: env.lighting });
  ghostObj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = false;
      c.material = c.material.clone();
      c.material.transparent = true;
      c.material.opacity = 0.72;
      c.userData.isGhost = true;
    }
  });
  ghostObj.rotation.y = app.rotation;
  scene.add(ghostObj);
  sizeRingToObj(ghostRing, ghostObj);
  return def;
}

function snapCoord(v) {
  return app.snap ? Math.round(v) : v;
}

function startStaging(catalogId, startX = null, startZ = null, rot = app.rotation, origin = null) {
  clearSelection();
  app.tool = "stage";
  app.selectedCatalogId = catalogId;
  app.rotation = rot;
  app.movingOrigin = origin;

  const def = buildGhostMesh(catalogId);
  const x = snapCoord(startX !== null ? startX : THREE.MathUtils.clamp(controls.target.x, -60, 60));
  const z = snapCoord(startZ !== null ? startZ : THREE.MathUtils.clamp(controls.target.z, -60, 60));
  ghostObj.position.set(x, 0, z);
  ghostObj.visible = true;
  ghostRing.position.set(x, 0.08, z);
  ghostRing.visible = true;

  $("pab-name").textContent = def.name;
  $("pab-snap").classList.toggle("active", app.snap);
  $("place-action-bar").classList.remove("hidden");
  $("btn-open-build").classList.add("hidden");
  if (isMobileUI()) $("build-dock").classList.add("hidden");
  updateToolButtons();
}

function exitStaging(restoreOrigin = true) {
  if (restoreOrigin && app.movingOrigin) {
    spawnItem(app.movingOrigin.id, app.movingOrigin.x, app.movingOrigin.z, app.movingOrigin.rot, false);
    env.applyToObjects(placedRoot);
  }
  app.movingOrigin = null;
  clearGhost();
  $("place-action-bar").classList.add("hidden");
  if (app.tool === "stage") app.tool = "select";
  updateToolButtons();
  if (app.mode === "build" && isMobileUI() && $("build-dock").classList.contains("hidden") && !app.selectedUid) {
    $("btn-open-build").classList.remove("hidden");
  }
}

function confirmStaging() {
  if (!ghostObj) return;
  const { x, z } = ghostObj.position;
  const def = getCatalogById(app.selectedCatalogId);
  spawnItem(def.id, x, z, app.rotation, true);
  app.audio.playPlace(
    def.kind === "tree" || def.kind === "plant" ? "foliage"
    : (def.kind === "pool" || def.kind === "pond" ? "water" : "stone")
  );
  if (app.movingOrigin) {
    // Finished moving an existing item -> return cleanly to select mode
    app.movingOrigin = null;
    exitStaging(false);
  } else {
    // Keep staging another copy offset slightly so rapid building is a breeze
    const nx = snapCoord(THREE.MathUtils.clamp(x + 2.5, -64, 64));
    ghostObj.position.set(nx, 0, z);
    ghostRing.position.set(nx, 0.08, z);
  }
}

function rebuildDesktopGhost() {
  clearGhost();
  if (app.mode !== "build" || app.tool !== "place") return;
  buildGhostMesh(app.selectedCatalogId);
  ghostObj.visible = false;
  ghostRing.visible = false;
}

// ---------------- UI SYNC ----------------
function syncMenuLabels() {
  const preset = ESTATE_PRESETS[app.presetIndex];
  $("val-preset").textContent = preset.name;
  $("menu-subtitle").textContent = `${preset.name} — ${preset.subtitle}`;
  $("val-season").textContent = SEASON_LABELS[env.season];
  $("val-weather").textContent = WEATHER_LABELS[env.weather];
  $("val-light").textContent = LIGHT_LABELS[env.lighting];
  $("val-audio").textContent = app.audio.musicEnabled ? "Actif" : "Muet";
  // Mobile airy title screen labels
  $("mhh-sub").textContent = preset.name;
  $("msd-preset-name").textContent = preset.name;
  $("msd-season").textContent = SEASON_LABELS[env.season];
  $("msd-weather").textContent = WEATHER_LABELS[env.weather];
  $("msd-light").textContent = LIGHT_LABELS[env.lighting];
  $("mhh-audio").textContent = app.audio.musicEnabled ? "♫" : "♫̸";
  renderPresetDrawer();
}

function syncHudLabels() {
  $("hud-estate-name").textContent = ESTATE_PRESETS[app.presetIndex].name;
  $("hud-object-count").textContent = `${app.placed.length} éléments`;
  $("hud-season").textContent = SEASON_LABELS[env.season];
  $("hud-weather").textContent = WEATHER_LABELS[env.weather];
  $("hud-light").textContent = LIGHT_LABELS[env.lighting];
  $("hud-audio").textContent = app.audio.musicEnabled ? "♫" : "♫̸";

  $("m-val-season").textContent = SEASON_LABELS[env.season];
  $("m-val-weather").textContent = WEATHER_LABELS[env.weather];
  $("m-val-light").textContent = LIGHT_LABELS[env.lighting];
  $("m-val-audio").textContent = app.audio.musicEnabled ? "Actif" : "Muet";
}

function updateCamModePill() {
  const btn = $("btn-cam-mode");
  const isOrbit = controls.touchOneFingerMode === "orbit";
  btn.textContent = isOrbit ? "🔄 Tourner" : "✋ Déplacer";
  btn.classList.toggle("is-orbit", isOrbit);
}

function cycleList(list, current, dir = 1) {
  const i = list.indexOf(current);
  return list[(i + dir + list.length) % list.length];
}

function renderPresetDrawer() {
  const list = $("drawer-list");
  list.innerHTML = "";
  ESTATE_PRESETS.forEach((pr, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "drawer-item" + (idx === app.presetIndex ? " active" : "");
    b.innerHTML = `<strong>${pr.name}</strong><small>${pr.subtitle}</small>`;
    b.addEventListener("click", () => {
      app.audio.unlock();
      app.audio.playTick();
      loadPreset(idx);
      $("preset-drawer").classList.add("hidden");
    });
    list.appendChild(b);
  });
}

// ---------------- BUILD DOCK (528 ITEMS) ----------------
function renderDockTabs() {
  const wrap = $("dock-tabs");
  wrap.innerHTML = "";
  BUILD_TABS.forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "d-tab" + (t.id === app.activeTab && !app.dockSearch ? " active" : "");
    b.textContent = `${t.icon} ${t.label}`;
    b.addEventListener("click", () => {
      app.audio.playTick();
      app.activeTab = t.id;
      app.dockSearch = "";
      $("dock-search").value = "";
      renderDockTabs();
      renderDockItems();
    });
    wrap.appendChild(b);
  });
}

function renderDockItems() {
  const wrap = $("dock-items");
  const q = app.dockSearch.trim().toLowerCase();
  const list = CATALOG_ITEMS.filter((it) => {
    if (q) return it.name.toLowerCase().includes(q) || (it.sub || "").toLowerCase().includes(q);
    return it.tab === app.activeTab;
  }).sort((a, b) => (THUMB_IDS.has(b.id) ? 1 : 0) - (THUMB_IDS.has(a.id) ? 1 : 0));
  $("dock-count").textContent = `${list.length} / ${CATALOG_ITEMS.length}`;
  wrap.innerHTML = "";
  const frag = document.createDocumentFragment();
  list.forEach((it) => {
    const thumb = getThumbUrl(it.id);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "cat-item-card"
      + (thumb ? " has-thumb" : "")
      + (it.id === app.selectedCatalogId ? " selected" : "");
    card.innerHTML = thumb
      ? `<div class="cic-thumb"><img src="${thumb}" alt="" loading="lazy" decoding="async" /></div><div class="cic-name">${it.name}</div>`
      : `<div class="cic-swatch" style="background:${it.swatch};--accent:${it.accent || "transparent"}"></div><div class="cic-name">${it.name}</div>`;
    card.addEventListener("click", () => {
      app.audio.playTick();
      app.selectedCatalogId = it.id;
      renderDockItems();
      if (isMobileUI()) {
        startStaging(it.id);
      } else {
        app.tool = "place";
        clearSelection();
        updateToolButtons();
        rebuildDesktopGhost();
        $("hud-status-pill").textContent = `Sélection : ${it.name} • [R] Pivoter • [G] Grille`;
      }
    });
    frag.appendChild(card);
  });
  wrap.appendChild(frag);
}

function updateToolButtons() {
  document.querySelectorAll(".tool-btn[data-tool]").forEach((b) => {
    b.classList.toggle("active", b.dataset.tool === app.tool);
  });
  $("btn-snap").classList.toggle("active", app.snap);
  $("pab-snap").classList.toggle("active", app.snap);
}

// ---------------- POINTER & TOUCH INTERACTIONS ----------------
function getHitGround(ev) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObject(baseGround, false);
  if (!hits.length) return null;
  return {
    x: snapCoord(THREE.MathUtils.clamp(hits[0].point.x, -66, 66)),
    z: snapCoord(THREE.MathUtils.clamp(hits[0].point.z, -66, 66)),
  };
}

function getHitObjectUid(ev) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(placedRoot.children, true);
  if (!hits.length) return null;
  return hits[0].object.userData?.ownerUid || null;
}

function hitGhost(ev) {
  if (!ghostObj || !ghostObj.visible) return false;
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  return raycaster.intersectObject(ghostObj, true).length > 0;
}

renderer.domElement.addEventListener("pointerdown", (ev) => {
  app.audio.unlock();
  $("mobile-env-popover").classList.add("hidden");
  app.pointerDownPos = { x: ev.clientX, y: ev.clientY, btn: ev.button };

  // In staging mode, grabbing the ghost itself drags it directly across the ground!
  if (app.mode === "build" && app.tool === "stage" && hitGhost(ev)) {
    app.draggingGhost = true;
    controls.enabled = false;
    controls.cancelActiveDrag();
  }
});

renderer.domElement.addEventListener("pointermove", (ev) => {
  if (app.mode !== "build") return;

  if (app.draggingGhost && app.tool === "stage" && ghostObj) {
    const pt = getHitGround(ev);
    if (pt) {
      ghostObj.position.set(pt.x, 0, pt.z);
      ghostRing.position.set(pt.x, 0.08, pt.z);
    }
    return;
  }

  // Desktop hover preview in place mode
  if (app.tool === "place" && ev.pointerType === "mouse" && ghostObj) {
    const pt = getHitGround(ev);
    if (pt) {
      ghostObj.visible = true;
      ghostObj.position.set(pt.x, 0, pt.z);
      ghostObj.rotation.y = app.rotation;
      ghostRing.position.set(pt.x, 0.08, pt.z);
      ghostRing.visible = true;
    } else {
      ghostObj.visible = false;
      ghostRing.visible = false;
    }
  }
});

renderer.domElement.addEventListener("pointerup", (ev) => {
  if (app.draggingGhost) {
    app.draggingGhost = false;
    controls.enabled = true;
    app.pointerDownPos = null;
    return;
  }
  if (app.mode !== "build" || !app.pointerDownPos) return;

  const dx = ev.clientX - app.pointerDownPos.x;
  const dy = ev.clientY - app.pointerDownPos.y;
  const wasTap = Math.hypot(dx, dy) < 10 && ev.button === 0 && !controls.wasMultiTouch && controls.totalDragDist < 12;
  app.pointerDownPos = null;
  if (!wasTap) return;

  if (app.tool === "stage" && ghostObj) {
    // Tap anywhere on lawn to jump the staged object right there
    const pt = getHitGround(ev);
    if (pt) {
      ghostObj.position.set(pt.x, 0, pt.z);
      ghostRing.position.set(pt.x, 0.08, pt.z);
      app.audio.playTick();
    }
  } else if (app.tool === "select") {
    const uid = getHitObjectUid(ev);
    if (uid) {
      selectPlaced(uid);
      app.audio.playTick();
    } else {
      clearSelection();
    }
  } else if (app.tool === "place") {
    const pt = getHitGround(ev);
    if (!pt) return;
    const def = getCatalogById(app.selectedCatalogId);
    spawnItem(def.id, pt.x, pt.z, app.rotation, true);
    app.audio.playPlace(def.kind === "tree" || def.kind === "plant" ? "foliage" : (def.kind === "pool" || def.kind === "pond" ? "water" : "stone"));
  } else if (app.tool === "bulldoze") {
    const uid = getHitObjectUid(ev);
    if (uid) {
      removeItemByUid(uid, true);
      app.audio.playDelete();
    }
  } else if (app.tool === "eyedrop") {
    const uid = getHitObjectUid(ev);
    const found = app.placed.find((p) => p.uid === uid);
    if (found) {
      app.selectedCatalogId = found.id;
      app.tool = "place";
      updateToolButtons();
      rebuildDesktopGhost();
      renderDockItems();
      app.audio.playTick();
    }
  }
});

// ---------------- EVENT WIRING ----------------
$("btn-load-next").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); showSlide(app.slideIdx + 1); });
$("btn-load-next-m").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); showSlide(app.slideIdx + 1); });
$("btn-load-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });
$("btn-load-audio-m").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });

$("btn-play").addEventListener("click", enterBuildMode);
$("btn-float-play").addEventListener("click", enterBuildMode);
$("btn-replay-loader").addEventListener("click", () => { app.audio.playTick(); startLoadingSequence(3200); });
$("btn-preset").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); loadPreset(app.presetIndex + 1); });
$("btn-preset-list").addEventListener("click", () => { app.audio.unlock(); $("preset-drawer").classList.remove("hidden"); });
$("btn-drawer-close").addEventListener("click", () => $("preset-drawer").classList.add("hidden"));
$("drawer-backdrop").addEventListener("click", () => $("preset-drawer").classList.add("hidden"));

function stepSeason(d = 1) { env.setState({ season: cycleList(SEASON_LIST, env.season, d) }, placedRoot); syncMenuLabels(); syncHudLabels(); }
function stepWeather(d = 1) { const w = cycleList(WEATHER_LIST, env.weather, d); env.setState({ weather: w }, placedRoot); app.audio.setWeather(w); syncMenuLabels(); syncHudLabels(); }
function stepLight(d = 1) { const l = cycleList(LIGHT_LIST, env.lighting, d); env.setState({ lighting: l }, placedRoot); app.audio.setLighting(l); syncMenuLabels(); syncHudLabels(); }

$("btn-season").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepSeason(1); });
$("btn-weather").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepWeather(1); });
$("btn-light").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepLight(1); });
$("btn-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });

// Mobile editorial start menu controls
$("mhh-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });
$("msd-prev").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); loadPreset(app.presetIndex - 1); });
$("msd-next").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); loadPreset(app.presetIndex + 1); });
$("msd-list").addEventListener("click", () => { app.audio.unlock(); $("preset-drawer").classList.remove("hidden"); });
$("msd-season").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepSeason(1); });
$("msd-weather").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepWeather(1); });
$("msd-light").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepLight(1); });
$("msd-play").addEventListener("click", enterBuildMode);
$("msd-replay").addEventListener("click", () => { app.audio.playTick(); startLoadingSequence(3200); });

$("btn-hud-menu").addEventListener("click", () => { app.audio.playTick(); enterMenuMode(); });
$("hud-season").addEventListener("click", () => { app.audio.playTick(); stepSeason(1); });
$("hud-weather").addEventListener("click", () => { app.audio.playTick(); stepWeather(1); });
$("hud-light").addEventListener("click", () => { app.audio.playTick(); stepLight(1); });
$("hud-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });

// Mobile top controls & popover
$("btn-mobile-undo").addEventListener("click", undoLast);
$("btn-mobile-env").addEventListener("click", (e) => {
  e.stopPropagation();
  app.audio.playTick();
  $("mobile-env-popover").classList.toggle("hidden");
});
$("m-env-season").addEventListener("click", () => { app.audio.playTick(); stepSeason(1); });
$("m-env-weather").addEventListener("click", () => { app.audio.playTick(); stepWeather(1); });
$("m-env-light").addEventListener("click", () => { app.audio.playTick(); stepLight(1); });
$("m-env-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });
$("m-env-photo").addEventListener("click", () => { $("mobile-env-popover").classList.add("hidden"); togglePhotoMode(); });
$("m-env-save").addEventListener("click", () => { $("mobile-env-popover").classList.add("hidden"); $("hud-save").click(); });
$("m-env-load").addEventListener("click", () => { $("mobile-env-popover").classList.add("hidden"); $("hud-load-input").click(); });

$("btn-cam-mode").addEventListener("click", () => {
  app.audio.playTick();
  controls.touchOneFingerMode = controls.touchOneFingerMode === "pan" ? "orbit" : "pan";
  updateCamModePill();
});

// Mobile Staging Action Bar
$("pab-rot-l").addEventListener("click", () => {
  app.audio.playTick();
  app.rotation = (app.rotation - Math.PI / 4 + Math.PI * 2) % (Math.PI * 2);
  if (ghostObj) ghostObj.rotation.y = app.rotation;
});
$("pab-rot-r").addEventListener("click", () => {
  app.audio.playTick();
  app.rotation = (app.rotation + Math.PI / 4) % (Math.PI * 2);
  if (ghostObj) ghostObj.rotation.y = app.rotation;
});
$("pab-snap").addEventListener("click", () => {
  app.audio.playTick();
  app.snap = !app.snap;
  gridHelper.visible = app.mode === "build" && app.snap;
  updateToolButtons();
});
$("pab-confirm").addEventListener("click", confirmStaging);
$("pab-cancel").addEventListener("click", () => { app.audio.playTick(); exitStaging(true); });

// Selected Object Action Bar
$("sab-rotate").addEventListener("click", () => {
  const found = app.placed.find((p) => p.uid === app.selectedUid);
  if (!found) return;
  found.rot = (found.rot + Math.PI / 4) % (Math.PI * 2);
  found.obj.rotation.y = found.rot;
  app.audio.playTick();
});
$("sab-move").addEventListener("click", () => {
  const found = app.placed.find((p) => p.uid === app.selectedUid);
  if (!found) return;
  const origin = { id: found.id, x: found.x, z: found.z, rot: found.rot };
  removeItemByUid(found.uid, false);
  startStaging(origin.id, origin.x, origin.z, origin.rot, origin);
  app.audio.playTick();
});
$("sab-clone").addEventListener("click", () => {
  const found = app.placed.find((p) => p.uid === app.selectedUid);
  if (!found) return;
  startStaging(found.id, found.x + 2.5, found.z, found.rot, null);
  app.audio.playTick();
});
$("sab-delete").addEventListener("click", () => {
  if (!app.selectedUid) return;
  removeItemByUid(app.selectedUid, true);
  app.audio.playDelete();
});
$("sab-close").addEventListener("click", clearSelection);

// Dock open/close
$("btn-open-build").addEventListener("click", () => {
  app.audio.playTick();
  setDockMinimized(false);
});
$("btn-dock-toggle").addEventListener("click", () => {
  app.audio.playTick();
  if (isMobileUI()) setDockMinimized(true);
  else $("build-dock").classList.toggle("collapsed");
});

function togglePhotoMode() {
  if (app.mode === "build") {
    app.mode = "photo";
    $("build-hud").classList.add("hidden");
    $("btn-exit-photo").classList.remove("hidden");
    exitStaging(true);
    clearSelection();
    gridHelper.visible = false;
  } else if (app.mode === "photo") {
    app.mode = "build";
    $("build-hud").classList.remove("hidden");
    $("btn-exit-photo").classList.add("hidden");
    gridHelper.visible = app.snap;
  }
}
$("hud-photo").addEventListener("click", togglePhotoMode);
$("btn-exit-photo").addEventListener("click", togglePhotoMode);

document.querySelectorAll(".tool-btn[data-tool]").forEach((b) => {
  b.addEventListener("click", () => {
    app.audio.playTick();
    exitStaging(true);
    clearSelection();
    app.tool = b.dataset.tool;
    updateToolButtons();
    rebuildDesktopGhost();
  });
});
$("btn-rotate").addEventListener("click", () => {
  app.audio.playTick();
  app.rotation = (app.rotation + Math.PI / 4) % (Math.PI * 2);
  if (ghostObj) ghostObj.rotation.y = app.rotation;
});
$("btn-snap").addEventListener("click", () => {
  app.audio.playTick();
  app.snap = !app.snap;
  gridHelper.visible = app.mode === "build" && app.snap;
  updateToolButtons();
});
$("btn-undo").addEventListener("click", undoLast);
$("dock-search").addEventListener("input", (e) => {
  app.dockSearch = e.target.value;
  renderDockTabs();
  renderDockItems();
});

// Save / Load JSON
$("hud-save").addEventListener("click", () => {
  const payload = {
    version: 1,
    name: ESTATE_PRESETS[app.presetIndex].name,
    season: env.season,
    weather: env.weather,
    lighting: env.lighting,
    items: app.placed.map((p) => ({ id: p.id, x: p.x, z: p.z, rot: p.rot })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `domaine-${ESTATE_PRESETS[app.presetIndex].id}.json`;
  a.click();
});
$("hud-load").addEventListener("click", () => $("hud-load-input").click());
$("hud-load-input").addEventListener("change", (ev) => {
  const file = ev.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      app.placed.forEach((p) => placedRoot.remove(p.obj));
      app.placed = [];
      app.undoStack = [];
      clearSelection();
      exitStaging(false);
      env.setState({ season: data.season || "spring", weather: data.weather || "none", lighting: data.lighting || "goldenHour" }, placedRoot);
      (data.items || []).forEach((it) => spawnItem(it.id, it.x, it.z, it.rot || 0, false));
      env.applyToObjects(placedRoot);
      syncHudLabels();
    } catch { /* ignore invalid JSON */ }
  };
  reader.readAsText(file);
});

// Keyboard shortcuts
const MENU_ITEMS = ["btn-play", "btn-preset", "btn-season", "btn-weather", "btn-light", "btn-audio"];
function updateMenuSelection() {
  MENU_ITEMS.forEach((id, i) => $(id).classList.toggle("is-selected", i === app.menuCursor));
}

window.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  const k = e.key.toLowerCase();
  if (k === "m") { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); return; }
  if (k === "escape") {
    $("preset-drawer").classList.add("hidden");
    $("mobile-env-popover").classList.add("hidden");
    if (app.tool === "stage") exitStaging(true);
    clearSelection();
    return;
  }

  if (app.mode === "loading") {
    if (e.key === "ArrowRight") showSlide(app.slideIdx + 1);
    else if (e.key === "ArrowLeft") showSlide(app.slideIdx - 1);
    return;
  }

  if (app.mode === "menu") {
    if (e.key === "ArrowDown" || k === "s") { app.menuCursor = (app.menuCursor + 1) % MENU_ITEMS.length; updateMenuSelection(); app.audio.playTick(); }
    else if (e.key === "ArrowUp" || k === "w") { app.menuCursor = (app.menuCursor - 1 + MENU_ITEMS.length) % MENU_ITEMS.length; updateMenuSelection(); app.audio.playTick(); }
    else if (k === "l") { $("preset-drawer").classList.toggle("hidden"); }
    else if (e.key === "Enter") { $(MENU_ITEMS[app.menuCursor]).click(); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const cur = MENU_ITEMS[app.menuCursor];
      if (cur === "btn-preset") loadPreset(app.presetIndex + dir);
      else if (cur === "btn-season") stepSeason(dir);
      else if (cur === "btn-weather") stepWeather(dir);
      else if (cur === "btn-light") stepLight(dir);
      app.audio.playTick();
    }
    return;
  }

  if (app.mode === "build" || app.mode === "photo") {
    if (k === "p") togglePhotoMode();
    if (app.mode !== "build") return;
    if (k === "r") {
      app.rotation = (app.rotation + Math.PI / 4) % (Math.PI * 2);
      if (ghostObj) ghostObj.rotation.y = app.rotation;
    }
    if (k === "g") { app.snap = !app.snap; gridHelper.visible = app.snap; updateToolButtons(); }
    if (k === "v") { exitStaging(true); app.tool = "select"; updateToolButtons(); }
    if (k === "x") { exitStaging(true); app.tool = "bulldoze"; updateToolButtons(); }
    if (k === "i") { exitStaging(true); app.tool = "eyedrop"; updateToolButtons(); }
    if (k === "1") { exitStaging(true); app.tool = "place"; updateToolButtons(); rebuildDesktopGhost(); }
    if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); undoLast(); }
  }
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (app.mode === "menu" || app.mode === "loading") {
    applyPresetCamera(ESTATE_PRESETS[app.presetIndex]);
  }
});

// ---------------- ANIMATION LOOP ----------------
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  // Gentle heroic front 3/4 sinusoidal sway on Start Menu (never spins behind the château!)
  if (app.mode === "menu" && !controls._dragging && app.heroBaseTheta !== undefined) {
    controls._targetSpherical.theta = app.heroBaseTheta + Math.sin(elapsed * 0.22) * 0.42;
  }

  controls.update();
  env.update(dt);

  if (ghostRing.visible) {
    const pulse = 1 + Math.sin(elapsed * 4.5) * 0.05;
    ghostRing.material.opacity = 0.72 + Math.sin(elapsed * 4.5) * 0.18;
    const bs = ghostRing.userData.baseScale || 1;
    ghostRing.scale.set(bs * pulse, bs * pulse, 1);
  }

  placedRoot.children.forEach((obj) => {
    if (obj.userData.sway) {
      obj.rotation.z = Math.sin(elapsed * 0.9 + obj.userData.swayPhase) * 0.012;
    }
    if (obj.userData.glide) {
      obj.position.y = Math.sin(elapsed * 1.4 + obj.userData.uid) * 0.04;
    }
    obj.traverse((c) => {
      if (c.userData?.fountainJet) {
        c.scale.y = 0.88 + Math.sin(elapsed * 6.5) * 0.14;
      }
    });
  });

  renderer.render(scene, camera);
}

// ---------------- BOOT ----------------
initSlideDeck();
renderDockTabs();
renderDockItems();
loadPreset(0);
startLoadingSequence(2500);
animate();
