/* Domaine — Main Three.js Engine + Cozy Botanical /gta-style-menu + Sims Build Mode */
import * as THREE from "three";
import { OrbitControls } from "./controls.js";
import { BUILD_TABS, CATALOG_ITEMS, getCatalogById } from "./catalog500.js";
import { createAssetObject } from "./assetFactory.js?v=2";
import {
  DomaineEnvironment,
  SEASON_LIST, WEATHER_LIST, LIGHT_LIST,
  SEASON_LABELS, WEATHER_LABELS, LIGHT_LABELS,
} from "./environment.js?v=2";
import { ESTATE_PRESETS } from "./presets.js";
import { DomaineAudio } from "./audio.js";
import { getGroundTexture } from "./textures.js";

const SLIDES = [
  { src: "./assets/menu/slide_loire.webp", tag: "CHÂTEAU DE LA LOIRE • HEURE DORÉE" },
  { src: "./assets/menu/slide_orangerie.webp", tag: "ORANGERIE & VERRIÈRE BELLE ÉPOQUE" },
  { src: "./assets/menu/slide_potager.webp", tag: "POTAGER RENAISSANCE & FONTAINE" },
  { src: "./assets/menu/slide_manoir.webp", tag: "MANOIR DE MAYENNE, GRANGE & PRÉAU" },
  { src: "./assets/menu/slide_bastide.webp", tag: "BASTIDE DE PROVENCE, PISCINE & TENNIS" },
];

const $ = (id) => document.getElementById(id);

const app = {
  mode: "loading", // loading | menu | build | photo
  presetIndex: 0,
  tool: "place", // place | bulldoze | eyedrop
  selectedCatalogId: CATALOG_ITEMS[0].id,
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
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2.08;
controls.minDistance = 8;
controls.maxDistance = 125;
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

// Placed objects root + ghost preview
const placedRoot = new THREE.Group();
scene.add(placedRoot);

let ghostObj = null;
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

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
  gridHelper.visible = false;
  clearGhost();
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.55;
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
  rebuildGhost();
  syncHudLabels();
}

// ---------------- ESTATE PRESET & OBJECT MANAGEMENT ----------------
function loadPreset(idx) {
  app.presetIndex = (idx + ESTATE_PRESETS.length) % ESTATE_PRESETS.length;
  const preset = ESTATE_PRESETS[app.presetIndex];

  // Clear existing
  app.placed.forEach((p) => placedRoot.remove(p.obj));
  app.placed = [];
  app.undoStack = [];

  env.setState({ season: preset.season, weather: preset.weather, lighting: preset.lighting }, placedRoot);
  app.audio.setWeather(preset.weather);
  app.audio.setLighting(preset.lighting);

  preset.items.forEach((it) => {
    spawnItem(it.id, it.x, it.z, it.rot || 0, false);
  });
  env.applyToObjects(placedRoot);

  camera.position.set(...preset.camera.pos);
  controls.target.set(...preset.camera.target);
  controls._syncFromCamera();
  controls.update();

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

// ---------------- GHOST PREVIEW ----------------
function clearGhost() {
  if (ghostObj) {
    scene.remove(ghostObj);
    ghostObj = null;
  }
}

function rebuildGhost() {
  clearGhost();
  if (app.mode !== "build" || app.tool !== "place") return;
  const def = getCatalogById(app.selectedCatalogId);
  ghostObj = createAssetObject(def, { lighting: env.lighting });
  ghostObj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = false;
      c.material = c.material.clone();
      c.material.transparent = true;
      c.material.opacity = 0.56;
    }
  });
  ghostObj.rotation.y = app.rotation;
  ghostObj.visible = false;
  scene.add(ghostObj);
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
  renderPresetDrawer();
}

function syncHudLabels() {
  $("hud-estate-name").textContent = ESTATE_PRESETS[app.presetIndex].name;
  $("hud-object-count").textContent = `${app.placed.length} éléments`;
  $("hud-season").textContent = SEASON_LABELS[env.season];
  $("hud-weather").textContent = WEATHER_LABELS[env.weather];
  $("hud-light").textContent = LIGHT_LABELS[env.lighting];
  $("hud-audio").textContent = app.audio.musicEnabled ? "♫" : "♫̸";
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
  });
  $("dock-count").textContent = `${list.length} / ${CATALOG_ITEMS.length}`;
  wrap.innerHTML = "";
  const frag = document.createDocumentFragment();
  list.forEach((it) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "cat-item-card" + (it.id === app.selectedCatalogId ? " selected" : "");
    card.innerHTML = `
      <div class="cic-swatch" style="background:${it.swatch};--accent:${it.accent || "transparent"}"></div>
      <div class="cic-name">${it.name}</div>
    `;
    card.addEventListener("click", () => {
      app.audio.playTick();
      app.selectedCatalogId = it.id;
      app.tool = "place";
      updateToolButtons();
      rebuildGhost();
      renderDockItems();
      $("hud-status-pill").textContent = `Sélection : ${it.name} • [R] Pivoter • [G] Grille`;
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
}

// ---------------- POINTER INTERACTIONS (BUILD MODE) ----------------
function getHitGround(ev) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObject(baseGround, false);
  if (!hits.length) return null;
  let { x, z } = hits[0].point;
  if (app.snap) {
    x = Math.round(x);
    z = Math.round(z);
  }
  return { x, z };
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

renderer.domElement.addEventListener("pointermove", (ev) => {
  if (app.mode !== "build" || app.tool !== "place" || !ghostObj) return;
  const pt = getHitGround(ev);
  if (pt) {
    ghostObj.visible = true;
    ghostObj.position.set(pt.x, 0, pt.z);
    ghostObj.rotation.y = app.rotation;
  } else {
    ghostObj.visible = false;
  }
});

renderer.domElement.addEventListener("pointerdown", (ev) => {
  app.audio.unlock();
  app.pointerDownPos = { x: ev.clientX, y: ev.clientY, btn: ev.button };
});

renderer.domElement.addEventListener("pointerup", (ev) => {
  if (app.mode !== "build" || !app.pointerDownPos) return;
  const dx = ev.clientX - app.pointerDownPos.x;
  const dy = ev.clientY - app.pointerDownPos.y;
  const wasClick = Math.hypot(dx, dy) < 6 && ev.button === 0;
  app.pointerDownPos = null;
  if (!wasClick) return;

  if (app.tool === "place") {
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
      rebuildGhost();
      renderDockItems();
      app.audio.playTick();
    }
  }
});

// ---------------- EVENT WIRING ----------------
$("btn-load-next").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); showSlide(app.slideIdx + 1); });
$("btn-load-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });

$("btn-play").addEventListener("click", enterBuildMode);
$("btn-float-play").addEventListener("click", enterBuildMode);
$("btn-replay-loader").addEventListener("click", () => { app.audio.playTick(); startLoadingSequence(3200); });
$("btn-preset").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); loadPreset(app.presetIndex + 1); });
$("btn-preset-list").addEventListener("click", () => { app.audio.unlock(); $("preset-drawer").classList.remove("hidden"); });
$("btn-drawer-close").addEventListener("click", () => $("preset-drawer").classList.add("hidden"));
$("drawer-backdrop").addEventListener("click", () => $("preset-drawer").classList.add("hidden"));

function stepSeason(d = 1) {
  env.setState({ season: cycleList(SEASON_LIST, env.season, d) }, placedRoot);
  syncMenuLabels(); syncHudLabels();
}
function stepWeather(d = 1) {
  const w = cycleList(WEATHER_LIST, env.weather, d);
  env.setState({ weather: w }, placedRoot);
  app.audio.setWeather(w);
  syncMenuLabels(); syncHudLabels();
}
function stepLight(d = 1) {
  const l = cycleList(LIGHT_LIST, env.lighting, d);
  env.setState({ lighting: l }, placedRoot);
  app.audio.setLighting(l);
  syncMenuLabels(); syncHudLabels();
}

$("btn-season").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepSeason(1); });
$("btn-weather").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepWeather(1); });
$("btn-light").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepLight(1); });
$("btn-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });

$("btn-hud-menu").addEventListener("click", () => { app.audio.playTick(); enterMenuMode(); });
$("hud-season").addEventListener("click", () => { app.audio.playTick(); stepSeason(1); });
$("hud-weather").addEventListener("click", () => { app.audio.playTick(); stepWeather(1); });
$("hud-light").addEventListener("click", () => { app.audio.playTick(); stepLight(1); });
$("hud-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });

function togglePhotoMode() {
  if (app.mode === "build") {
    app.mode = "photo";
    $("build-hud").classList.add("hidden");
    $("btn-exit-photo").classList.remove("hidden");
    clearGhost();
    gridHelper.visible = false;
  } else if (app.mode === "photo") {
    app.mode = "build";
    $("build-hud").classList.remove("hidden");
    $("btn-exit-photo").classList.add("hidden");
    gridHelper.visible = app.snap;
    rebuildGhost();
  }
}
$("hud-photo").addEventListener("click", togglePhotoMode);
$("btn-exit-photo").addEventListener("click", togglePhotoMode);

document.querySelectorAll(".tool-btn[data-tool]").forEach((b) => {
  b.addEventListener("click", () => {
    app.audio.playTick();
    app.tool = b.dataset.tool;
    updateToolButtons();
    rebuildGhost();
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
$("btn-dock-toggle").addEventListener("click", () => $("build-dock").classList.toggle("collapsed"));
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
  if (k === "escape") { $("preset-drawer").classList.add("hidden"); return; }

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
    if (k === "r") { app.rotation = (app.rotation + Math.PI / 4) % (Math.PI * 2); if (ghostObj) ghostObj.rotation.y = app.rotation; }
    if (k === "g") { app.snap = !app.snap; gridHelper.visible = app.snap; updateToolButtons(); }
    if (k === "x") { app.tool = "bulldoze"; updateToolButtons(); rebuildGhost(); }
    if (k === "i") { app.tool = "eyedrop"; updateToolButtons(); rebuildGhost(); }
    if (k === "1") { app.tool = "place"; updateToolButtons(); rebuildGhost(); }
    if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); undoLast(); }
  }
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------- ANIMATION LOOP ----------------
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  controls.update();
  env.update(dt);

  // Subtle living animations (tree sway, fountain jets, swans)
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
