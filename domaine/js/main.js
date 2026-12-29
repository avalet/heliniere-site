/* Domaine — Main Three.js Engine (v14: Sculptable Terrain, 5 New Biomes, Plot Sizes, Hybrid Career Mode,
 * Smart Pattern Placement, Living NPCs/Animals/Wind/Birds, Valuation & AI Render, Real-Time GPU Monitor)
 */
import * as THREE from "three";
import { OrbitControls } from "./controls.js?v=14";
import { BUILD_TABS, CATALOG_ITEMS, getCatalogById, getItemFootprint, getBuildSeconds, formatEuro } from "./catalog500.js?v=17";
import { createAssetObject } from "./assetFactory.js?v=20";
import {
  DomaineEnvironment,
  SEASON_LIST, WEATHER_LIST, LIGHT_LIST,
  SEASON_LABELS, WEATHER_LABELS, LIGHT_LABELS,
} from "./environment.js?v=14";
import { ESTATE_PRESETS, CAREER_PARCELS } from "./presets.js?v=14";
import { DomaineAudio } from "./audio.js?v=14";
import { getThumbUrl, THUMB_IDS } from "./thumbs.js?v=15b";
import { DomaineTerrain, PLOT_SIZES, PLOT_SIZE_LIST, BIOMES } from "./terrain.js?v=17";
import { DomaineSimulation } from "./simulation.js?v=14";
import {
  computeEstateValuation,
  buildRenderPrompt,
  getCloudflareAiEndpoint,
  generateCloudflareRenderAndAppraisal,
  generateGeminiRenderAndAppraisal,
} from "./valuation.js?v=16";
import { createDomainePdfFile } from "./pdfExport.js?v=16";
import { DomaineCareer, ACHIEVEMENTS, CAREER_STARTER_BUDGET } from "./career.js?v=16b";
import { DomainePerfMonitor } from "./perfMonitor.js?v=16";

const SLIDES = [
  { src: "./assets/menu/slide_loire.webp", tag: "CHÂTEAU DE LA LOIRE • HEURE DORÉE" },
  { src: "./assets/menu/slide_orangerie.webp", tag: "ORANGERIE & VERRIÈRE BELLE ÉPOQUE" },
  { src: "./assets/menu/slide_potager.webp", tag: "POTAGER RENAISSANCE & FONTAINE" },
  { src: "./assets/menu/slide_manoir.webp", tag: "MANOIR DE MAYENNE, GRANGE & PRÉAU" },
  { src: "./assets/menu/slide_bastide.webp", tag: "BASTIDE DE PROVENCE, PISCINE & TENNIS" },
];

const BRUSH_SIZES = [
  { id: "S", label: "S (5 m)", r: 5 },
  { id: "M", label: "M (9 m)", r: 9 },
  { id: "L", label: "L (15 m)", r: 15 },
];

const PAINT_SWATCHES = [
  { id: "anglaise", label: "Anglaise", color: "#6b9248" },
  { id: "bandes", label: "Bandes", color: "#6f974b" },
  { id: "prairie", label: "Prairie", color: "#78984c" },
  { id: "trefle", label: "Trèfle", color: "#5b8640" },
  { id: "mousse", label: "Mousse", color: "#476e36" },
  { id: "sec", label: "Sec Prov.", color: "#9b995e" },
  { id: "loire_gr", label: "Gravier Loire", color: "#e7dfd0" },
  { id: "versailles_gr", label: "Gravier crème", color: "#e4d5b7" },
  { id: "rose_gr", label: "Gravier rose", color: "#dbbda9" },
  { id: "granit_gr", label: "Gravier gris", color: "#a7abb0" },
  { id: "ocre_gr", label: "Gravier ocre", color: "#cfa878" },
  { id: "basalte_gr", label: "Basalte", color: "#4d5056" },
  { id: "pouzzolane", label: "Pouzzolane", color: "#8f4b3e" },
  { id: "sable", label: "Sable doré", color: "#d9c293" },
  { id: "terre", label: "Terre potager", color: "#5c4532" },
  { id: "paillis", label: "Paillis pin", color: "#6d4c37" },
  { id: "paille", label: "Paille", color: "#c7ad69" },
  { id: "battue", label: "Terre battue", color: "#b85c3b" },
  { id: "erase", label: "⌫ Gomme", color: "__erase__" },
];

const PAINTABLE_GROUND_KINDS = new Set(["grass", "striped", "checker", "gravel"]);
const PAINTABLE_LAKE_IDS = new Set(["pond_2", "pond_3", "pond_4"]); // Mare, Étang, Lac miroir

const $ = (id) => document.getElementById(id);
const isMobileUI = () => window.innerWidth <= 768 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

const app = {
  mode: "loading", // loading | menu | build | photo
  presetIndex: 0,
  plotSizeId: "classic",
  tool: "select", // select | place | stage | terrain | bulldoze | eyedrop
  sculptMode: "hill", // hill | hole | lake | paint | flatten
  brushShape: "round", // round | square
  paintHex: "#6b9248",
  paintLabel: "Anglaise",
  rockBarOpen: false,
  brushIdx: 1,
  sculpting: false,
  sculptSnapshot: null,
  sculptTargetY: 0,
  selectedCatalogId: CATALOG_ITEMS[0].id,
  selectedUid: null,
  movingOrigin: null,
  activeTab: "structures",
  dockSearch: "",
  rotation: 0,
  snap: true,
  placed: [],
  undoStack: [],
  placeHistory: [], // [{ id, x, z, rot }] for smart pattern placement
  uidCounter: 1,
  slideIdx: 0,
  slideTimer: null,
  menuCursor: 0,
  pointerDownPos: null,
  draggingGhost: false,
  gpuWarnDismissed: false,
  lastCaptureDataUrl: null,
  toastTimer: null,
  valuationAcc: 0,
  moneyHudAcc: 0,
  achAcc: 0,
  cachedValuation: null,
  audio: new DomaineAudio(),
};

const career = new DomaineCareer();

// ---------------- THREE.JS SETUP ----------------
const canvas = $("game-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.5, 680);
camera.position.set(34, 21, 39);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 4, 2);

// Sculptable Terrain + Dynamic Water Table + Extended Living Backdrops
const terrain = new DomaineTerrain(scene, "loire", "classic");

// Build Grid (rebuilt on plot size change)
let gridHelper = new THREE.GridHelper(120, 60, "#ffffff", "#ffffff");
gridHelper.material.opacity = 0.14;
gridHelper.material.transparent = true;
gridHelper.position.y = 0.06;
gridHelper.visible = false;
scene.add(gridHelper);

function rebuildGridHelper() {
  scene.remove(gridHelper);
  gridHelper.geometry.dispose();
  const spec = PLOT_SIZES[app.plotSizeId] || PLOT_SIZES.classic;
  gridHelper = new THREE.GridHelper(spec.gridSpan, spec.gridDivs, "#ffffff", "#ffffff");
  gridHelper.material.opacity = 0.14;
  gridHelper.material.transparent = true;
  gridHelper.position.y = 0.06;
  gridHelper.visible = app.mode === "build" && app.snap;
  scene.add(gridHelper);
  controls.bounds = spec.bounds;
  controls.maxDistance = spec.maxCamDist;
}

// Environment System (Sky, PMREM, Clouds, Lights, Weather Particles)
const env = new DomaineEnvironment(scene, renderer, terrain);
env.setTerrain(terrain);

// Living World Simulation (Walking Animals, Contextual NPCs, Wind, Birds)
const sim = new DomaineSimulation(scene, terrain);

// Real-Time GPU Indicator
const perfMon = new DomainePerfMonitor(renderer);

// Placed objects root + ghost preview + rings + terrain brush ring
const placedRoot = new THREE.Group();
scene.add(placedRoot);

let ghostObj = null;
const ghostRing = new THREE.Mesh(
  new THREE.RingGeometry(1.15, 1.48, 36),
  new THREE.MeshBasicMaterial({ color: "#f7d478", side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
);
ghostRing.rotation.x = -Math.PI / 2;
ghostRing.position.y = 0.1;
ghostRing.visible = false;
scene.add(ghostRing);

const selectRing = new THREE.Mesh(
  new THREE.RingGeometry(1.2, 1.55, 36),
  new THREE.MeshBasicMaterial({ color: "#7be082", side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
);
selectRing.rotation.x = -Math.PI / 2;
selectRing.position.y = 0.1;
selectRing.visible = false;
scene.add(selectRing);

const brushMat = new THREE.MeshBasicMaterial({ color: "#f2c14e", side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
const brushRing = new THREE.Mesh(
  new THREE.RingGeometry(0.92, 1.0, 44),
  brushMat
);
brushRing.rotation.x = -Math.PI / 2;
brushRing.visible = false;
scene.add(brushRing);

const sqShape = new THREE.Shape();
sqShape.moveTo(-1, -1); sqShape.lineTo(1, -1); sqShape.lineTo(1, 1); sqShape.lineTo(-1, 1); sqShape.closePath();
const sqHole = new THREE.Path();
sqHole.moveTo(-0.92, -0.92); sqHole.lineTo(-0.92, 0.92); sqHole.lineTo(0.92, 0.92); sqHole.lineTo(0.92, -0.92); sqHole.closePath();
sqShape.holes.push(sqHole);
const brushSquare = new THREE.Mesh(new THREE.ShapeGeometry(sqShape), brushMat);
brushSquare.rotation.x = -Math.PI / 2;
brushSquare.visible = false;
scene.add(brushSquare);

function getActiveBrushCursor() {
  return app.brushShape === "square" ? brushSquare : brushRing;
}
function hideBrushCursors() {
  brushRing.visible = false;
  brushSquare.visible = false;
}
function syncBrushCursorAppearance() {
  const bs = BRUSH_SIZES[app.brushIdx];
  brushRing.scale.set(bs.r, bs.r, 1);
  brushSquare.scale.set(bs.r, bs.r, 1);
  if (app.sculptMode === "lake") brushMat.color.set("#38b8e0");
  else if (app.sculptMode === "paint") brushMat.color.set(app.paintHex === "__erase__" ? "#ffffff" : app.paintHex);
  else brushMat.color.set("#f2c14e");
  const shapeWord = app.brushShape === "square" ? "Carrée" : "Ronde";
  $("tab-shape-ico").textContent = app.brushShape === "square" ? "□" : "◯";
  $("tab-shape-lbl").textContent = shapeWord;
  $("tab-brush-lbl").textContent = bs.id;
  const modeLbl = app.sculptMode === "paint" ? `Peindre (${app.paintLabel})` : app.sculptMode === "lake" ? "Lac" : app.sculptMode === "hill" ? "Colline" : app.sculptMode === "hole" ? "Creuser" : "Aplanir";
  $("tab-title").textContent = `Paysage • ${modeLbl} • Brosse ${shapeWord} ${bs.label}`;
  $("terrain-paint-bar")?.classList.toggle("hidden", app.sculptMode !== "paint");
  $("terrain-rock-bar")?.classList.toggle("hidden", !app.rockBarOpen);
  $("tab-rock-toggle")?.classList.toggle("active", app.rockBarOpen);
}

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

function showCareerToast(msg, ms = 3600) {
  const el = $("career-toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => el.classList.add("hidden"), ms);
}

function updateLiveMoneyHud() {
  if (!career.isCareer) return;
  $("hud-budget-val").textContent = formatEuro(Math.floor(career.balance));
  const rate = career.lastDividendPerSec || 0;
  const rateEl = $("hud-budget-rate");
  if (rateEl) {
    if (rate > 0) {
      const rateStr = rate >= 10 ? Math.round(rate).toString() : rate.toFixed(1).replace(".", ",");
      rateEl.textContent = `+${rateStr} €/s`;
    } else {
      rateEl.textContent = "";
    }
  }
}

function refreshValuation(checkAch = false) {
  const preset = ESTATE_PRESETS[app.presetIndex];
  const val = computeEstateValuation(app.placed, terrain.biome, app.plotSizeId, terrain, env, career.isCareer ? career : null);
  app.cachedValuation = val;

  if (career.isCareer) {
    career.recordEstateValue(preset.name, val.estimatedPrice);
    const rankInfo = career.getRankInfo(val.estimatedPrice);
    updateLiveMoneyHud();
    $("hud-budget").title = `Solde : ${formatEuro(career.balance)} (+${formatEuro(Math.round(career.lastDividendPerSec * 60))}/min) • Valeur : ${formatEuro(val.estimatedPrice)} (+${formatEuro(career.lastAppreciationPerMin)}/min plus-value)`;
    $("hud-rank-stars").textContent = rankInfo.cur.stars;
    $("hud-ach-count").textContent = `${career.unlockedAchievements.size}/${ACHIEVEMENTS.length}`;
    if (checkAch) {
      const unlocked = career.evaluateAchievements(val, terrain);
      if (unlocked.length) {
        const a = unlocked[0];
        app.audio.playCoin();
        showCareerToast(`🏆 Succès : ${a.title} (+${formatEuro(a.bonus)})`, 4500);
        updateLiveMoneyHud();
        $("hud-ach-count").textContent = `${career.unlockedAchievements.size}/${ACHIEVEMENTS.length}`;
      }
    }
    if (!$("ai-render-modal").classList.contains("hidden")) {
      $("val-est-price").textContent = formatEuro(val.estimatedPrice);
      $("val-est-range").textContent = `Fourchette : ${formatEuro(val.minPrice)} – ${formatEuro(val.maxPrice)}`;
    }
  } else {
    $("hud-budget-val").textContent = `€ ${formatEuro(val.estimatedPrice, true).replace(" €", "")}`;
    $("hud-budget").title = `Valeur estimée : ${formatEuro(val.estimatedPrice)} (Coût éléments : ${formatEuro(val.itemsTotal)})`;
  }
  return val;
}

function syncSimulationWorld() {
  const { treeCount } = sim.syncWorld(app.placed, getCatalogById);
  app.audio.setTreeCount(treeCount);
}

// ---------------- 2.5D PARALLAX SLIDE DECK ----------------
function initSlideDeck() {
  const wrap = $("bg-slides");
  const pips = $("load-pips");
  const staticHero = wrap.querySelector("[data-hero-static]");
  if (!staticHero) wrap.innerHTML = "";
  pips.innerHTML = "";

  const appendRemainingSlide = (sl, i) => {
    const div = document.createElement("div");
    div.className = "v-slide " + (i % 2 === 0 ? "dir-rtl" : "dir-ltr") + (i === app.slideIdx ? " is-active" : "");
    const img = document.createElement("img");
    img.src = sl.src;
    img.alt = sl.tag;
    img.decoding = "async";
    img.loading = "eager";
    div.appendChild(img);
    wrap.appendChild(div);
  };

  SLIDES.forEach((sl, i) => {
    if (i === 0 && staticHero) {
      // Preserve preloaded static hero slide so there is zero flash or double download
    } else if (i === 0 || !staticHero) {
      appendRemainingSlide(sl, i);
    }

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

  // Load slides 1..4 right after hero slide 0 finishes so mobile bandwidth prioritizes slide 0
  if (staticHero) {
    const loadOthers = () => {
      if (wrap.children.length >= SLIDES.length) return;
      SLIDES.forEach((sl, i) => { if (i > 0) appendRemainingSlide(sl, i); });
    };
    const heroImg = $("hero-slide-0");
    if (heroImg && !heroImg.complete) {
      heroImg.addEventListener("load", loadOthers, { once: true });
      heroImg.addEventListener("error", loadOthers, { once: true });
      setTimeout(loadOthers, 2500);
    } else {
      loadOthers();
    }
  }
}

function showSlide(i) {
  app.slideIdx = (i + SLIDES.length) % SLIDES.length;
  $("load-scene-tag").textContent = SLIDES[app.slideIdx].tag;
  document.querySelectorAll("#bg-slides .v-slide").forEach((el, idx) => el.classList.toggle("is-active", idx === app.slideIdx));
  document.querySelectorAll("#load-pips .v-pip").forEach((el, idx) => el.classList.toggle("is-active", idx === app.slideIdx));
}

function startLoadingSequence(durationMs = 2400) {
  app.mode = "loading";
  $("domaine-bg-deck").classList.remove("hidden", "fade-out");
  $("loading-screen").classList.remove("hidden");
  $("title-screen").classList.add("hidden");
  $("build-hud").classList.add("hidden");
  gridHelper.visible = false;

  clearInterval(app.slideTimer);
  app.slideTimer = setInterval(() => showSlide(app.slideIdx + 1), 4200);

  const stages = [
    "Chargement des pierres, reliefs et biomes français…",
    "Préparation des 528 éléments avec coûts et synergies…",
    "Installation des villages, animaux, PNJ et oiseaux…",
    "Accordage de la partition pastorale MuseScore…",
    "Ouverture des grilles du Domaine…",
  ];
  const t0 = performance.now();
  function tick(now) {
    const p = Math.min(1, (now - t0) / durationMs);
    const pct = Math.round(p * 100);
    $("load-bar").style.width = `${pct}%`;
    $("load-status").textContent = `${stages[Math.min(stages.length - 1, Math.floor(p * stages.length))]} ${pct}%`;
    if (p < 1 && app.mode === "loading") requestAnimationFrame(tick);
    else if (app.mode === "loading") enterMenuMode();
  }
  requestAnimationFrame(tick);
}

function enterMenuMode() {
  app.mode = "menu";
  clearInterval(app.slideTimer);
  $("loading-screen").classList.add("hidden");
  $("domaine-bg-deck").classList.add("fade-out");
  setTimeout(() => { if (app.mode !== "loading") $("domaine-bg-deck").classList.add("hidden"); }, 680);
  $("title-screen").classList.remove("hidden");
  $("build-hud").classList.add("hidden");
  $("mobile-env-popover").classList.add("hidden");
  $("gpu-popover").classList.add("hidden");
  $("career-offer-card").classList.add("hidden");
  gridHelper.visible = false;
  hideBrushCursors();
  exitStaging(false);
  clearSelection();
  syncMenuLabels();
}

function enterBuildMode() {
  app.audio.unlock();
  app.audio.playConfirm();

  // In Career Mode on fresh start, open the parcel selector drawer first!
  if (career.isCareer && !career.hasPickedParcel) {
    $("preset-drawer").classList.remove("hidden");
    renderPresetDrawer();
    return;
  }

  app.mode = "build";
  $("title-screen").classList.add("hidden");
  $("build-hud").classList.remove("hidden");
  $("btn-exit-photo").classList.add("hidden");
  $("preset-drawer").classList.add("hidden");
  gridHelper.visible = app.snap;

  document.querySelectorAll(".hud-career-only").forEach((el) => {
    el.classList.toggle("hidden", !career.isCareer);
  });

  app.tool = "select";
  setDockMinimized(isMobileUI());
  updateToolButtons();
  updateCamModePill();
  renderDockItems();
  syncHudLabels();
  refreshValuation(false);
}

// ---------------- DOCK MINIMIZE / EXPAND ----------------
function setDockMinimized(minimized) {
  const dock = $("build-dock");
  const openPill = $("btn-open-build");
  if (minimized) {
    dock.classList.add("hidden");
    if (app.tool !== "stage" && app.tool !== "terrain" && !app.selectedUid) openPill.classList.remove("hidden");
    else openPill.classList.add("hidden");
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
  const pScale = app.plotSizeId === "royal" ? 1.5 : (app.plotSizeId === "grand" ? 1.25 : 1.0);
  if (isPortrait) {
    const offset = basePos.clone().sub(baseTarget).multiplyScalar(1.38 * pScale);
    baseTarget.y -= 2.2;
    basePos.copy(baseTarget).add(offset);
  } else if (pScale > 1.0) {
    const offset = basePos.clone().sub(baseTarget).multiplyScalar(pScale);
    basePos.copy(baseTarget).add(offset);
  }
  camera.position.copy(basePos);
  controls.target.copy(baseTarget);
  controls._syncFromCamera();
  controls.update();
  app.heroBaseTheta = controls._targetSpherical.theta;
}

function loadPreset(idx, customPlotSize = null, isCareerPurchase = false) {
  app.presetIndex = (idx + ESTATE_PRESETS.length) % ESTATE_PRESETS.length;
  const preset = ESTATE_PRESETS[app.presetIndex];
  app.plotSizeId = customPlotSize || preset.plotSize || "classic";

  career.clearAllScaffolds(scene);
  app.placed.forEach((p) => placedRoot.remove(p.obj));
  app.placed = [];
  app.undoStack = [];
  app.placeHistory = [];
  clearSelection();
  exitStaging(false);

  // Rebuild sculptable terrain + extended living backdrop
  terrain.rebuild(preset.biome || "loire", app.plotSizeId, false);
  env.setTerrain(terrain);
  sim.setTerrain(terrain);
  rebuildGridHelper();

  env.setState({ season: preset.season, weather: preset.weather, lighting: preset.lighting }, placedRoot);
  app.audio.setWeather(preset.weather);
  app.audio.setLighting(preset.lighting);

  // Spawn starter items cleanly on terrain height
  (preset.items || []).forEach((it) => {
    spawnItem(it.id, it.x, it.z, it.rot || 0, false, false);
  });
  env.applyToObjects(placedRoot);
  syncSimulationWorld();
  applyPresetCamera(preset);

  if (isCareerPurchase) {
    career.startNewParcel(preset);
    showCareerToast(`🗝️ Parcelle acquise : ${preset.name} • Budget restant ${formatEuro(career.balance)}`, 4200);
    app.audio.playCoin();
  }

  syncMenuLabels();
  syncHudLabels();
  renderDockItems();
  refreshValuation(false);
}

function spawnItem(catalogId, x, z, rot = 0, recordUndo = true, chargeCareer = true) {
  const def = getCatalogById(catalogId);
  if (chargeCareer && career.isCareer && !career.canAfford(def.cost)) {
    showCareerToast(`💸 Budget insuffisant (${formatEuro(def.cost)} requis • solde ${formatEuro(career.balance)})`);
    return null;
  }

  const obj = createAssetObject(def, { lighting: env.lighting });
  const y = terrain.getHeight(x, z);
  obj.position.set(x, y, z);
  obj.rotation.y = rot;
  const uid = app.uidCounter++;
  obj.userData.uid = uid;
  obj.traverse((c) => { if (c.isMesh) c.userData.ownerUid = uid; });
  placedRoot.add(obj);
  const entry = { uid, id: def.id, x, z, rot, obj };
  app.placed.push(entry);

  if (chargeCareer && career.isCareer) {
    const res = career.startConstruction(entry, def, scene);
    if (res.seconds > 0) showCareerToast(`🔨 Construction : ${def.name} (${res.seconds} s)`, 2600);
  }

  if (recordUndo) {
    app.undoStack.push({ action: "add", entry });
    env.applyToObjects(obj);
    syncSimulationWorld();
    refreshValuation(true);
  }
  $("hud-object-count").textContent = `${app.placed.length} éléments`;
  return entry;
}

function removeItemByUid(uid, recordUndo = true, refund = true) {
  const idx = app.placed.findIndex((p) => p.uid === uid);
  if (idx === -1) return;
  const [entry] = app.placed.splice(idx, 1);
  career.cancelConstruction(uid, scene);
  placedRoot.remove(entry.obj);
  if (recordUndo) {
    const def = getCatalogById(entry.id);
    if (refund && career.isCareer) {
      const amt = career.refundItem(def);
      if (amt > 0) showCareerToast(`↩ Remboursé +${formatEuro(amt)} (80%)`, 2200);
    }
    app.undoStack.push({ action: "remove", id: entry.id, x: entry.x, z: entry.z, rot: entry.rot });
    syncSimulationWorld();
    refreshValuation(false);
  }
  if (app.selectedUid === uid) clearSelection();
  $("hud-object-count").textContent = `${app.placed.length} éléments`;
}

function reseatObjectsInBounds(bounds) {
  for (const p of app.placed) {
    if (bounds && (p.x < bounds.minX || p.x > bounds.maxX || p.z < bounds.minZ || p.z > bounds.maxZ)) continue;
    p.obj.position.y = terrain.getHeight(p.x, p.z);
  }
}

function undoLast() {
  const last = app.undoStack.pop();
  if (!last) return;
  if (last.action === "add") {
    removeItemByUid(last.entry.uid, false, false);
    if (career.isCareer) career.refundItem(getCatalogById(last.entry.id));
  } else if (last.action === "remove") {
    spawnItem(last.id, last.x, last.z, last.rot, false, false);
    env.applyToObjects(placedRoot);
  } else if (last.action === "sculpt" && last.prevState) {
    terrain.restoreState(last.prevState);
    reseatObjectsInBounds(null);
  } else if (last.action === "sculpt" && last.prevDeltas) {
    terrain.restoreDeltas(last.prevDeltas);
    reseatObjectsInBounds(null);
  }
  syncSimulationWorld();
  refreshValuation(false);
  app.audio.playTick();
}

// ---------------- SMART PATTERN-AWARE NEXT PLACEMENT (Feature #3) ----------------
function isCellOccupied(tx, tz, minSep) {
  const s2 = minSep * minSep;
  for (const p of app.placed) {
    const dx = p.x - tx, dz = p.z - tz;
    if (dx * dx + dz * dz < s2) return true;
  }
  return false;
}

function computeSmartNextPlacement(def, x, z, rot) {
  const fp = getItemFootprint(def);
  const bnd = terrain.bounds - 3;

  // Record history for current item type
  const hist = app.placeHistory;
  hist.push({ id: def.id, x, z, rot });
  if (hist.length > 6) hist.shift();

  let nx = x, nz = z, nrot = rot;

  if (hist.length >= 3 && hist[hist.length - 2].id === def.id && hist[hist.length - 3].id === def.id) {
    // Detect alternating double-row avenue pair (e.g. left tree, right tree -> next pair forward!)
    const a = hist[hist.length - 3], b = hist[hist.length - 2], c = hist[hist.length - 1];
    const v1x = b.x - a.x, v1z = b.z - a.z;
    const v2x = c.x - b.x, v2z = c.z - b.z;
    const dot = v1x * v2x + v1z * v2z;
    const d1 = Math.hypot(v1x, v1z), d2 = Math.hypot(v2x, v2z);
    if (d1 > 1.5 && d2 > 1.5 && dot < -0.25 * d1 * d2) {
      // Opposite alternating stride — advance perpendicular along the avenue!
      const px = -v1z / d1, pz = v1x / d1;
      const stride = Math.max(fp.stride, 5);
      nx = c.x + px * stride;
      nz = c.z + pz * stride;
    } else if (d2 > 0.5) {
      // Continue exact vector delta + rotation curve (handles curved rows & fences!)
      const dRot = c.rot - b.rot;
      const cosR = Math.cos(dRot), sinR = Math.sin(dRot);
      nx = c.x + (v2x * cosR - v2z * sinR);
      nz = c.z + (v2x * sinR + v2z * cosR);
      nrot = (c.rot + dRot + Math.PI * 2) % (Math.PI * 2);
    }
  } else if (hist.length >= 2 && hist[hist.length - 2].id === def.id) {
    // Continue vector from previous placement of same item (even diagonal or vertical!)
    const prev = hist[hist.length - 2];
    const dx = x - prev.x, dz = z - prev.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.5 && d < 32) {
      const dRot = rot - prev.rot;
      const cosR = Math.cos(dRot), sinR = Math.sin(dRot);
      nx = x + (dx * cosR - dz * sinR);
      nz = z + (dx * sinR + dz * cosR);
      nrot = (rot + dRot + Math.PI * 2) % (Math.PI * 2);
    } else {
      nx = x + Math.cos(rot) * fp.stride;
      nz = z - Math.sin(rot) * fp.stride;
    }
  } else {
    // 1st placement: use footprint-aware stride along the object's rotated local X-axis!
    nx = x + Math.cos(rot) * fp.stride;
    nz = z - Math.sin(rot) * fp.stride;
  }

  nx = snapCoord(THREE.MathUtils.clamp(nx, -bnd, bnd));
  nz = snapCoord(THREE.MathUtils.clamp(nz, -bnd, bnd));

  // Collision avoidance for non-ground items: nudge slightly until clear
  if (def.kind !== "ground_tile" && isCellOccupied(nx, nz, Math.min(2.2, fp.stride * 0.45))) {
    const ux = Math.cos(rot), uz = -Math.sin(rot);
    for (let step = 1; step <= 4; step++) {
      const cx = snapCoord(THREE.MathUtils.clamp(nx + ux * step * fp.stride * 0.7, -bnd, bnd));
      const cz = snapCoord(THREE.MathUtils.clamp(nz + uz * step * fp.stride * 0.7, -bnd, bnd));
      if (!isCellOccupied(cx, cz, Math.min(2.0, fp.stride * 0.4))) {
        nx = cx; nz = cz; break;
      }
    }
  }

  return { x: nx, z: nz, rot: nrot };
}

// ---------------- SELECTION, STAGING & TERRAIN BAR ----------------
function clearSelection() {
  app.selectedUid = null;
  selectRing.visible = false;
  $("select-action-bar").classList.add("hidden");
  if (app.mode === "build" && isMobileUI() && $("build-dock").classList.contains("hidden") && app.tool !== "stage" && app.tool !== "terrain") {
    $("btn-open-build").classList.remove("hidden");
  }
}

function selectPlaced(uid) {
  const found = app.placed.find((p) => p.uid === uid);
  if (!found) { clearSelection(); return; }
  exitStaging(false);
  app.selectedUid = found.uid;
  const def = getCatalogById(found.id);
  $("sab-name").textContent = `${def.name} (${formatEuro(def.cost, true)})`;
  $("select-action-bar").classList.remove("hidden");
  $("btn-open-build").classList.add("hidden");
  if (isMobileUI()) $("build-dock").classList.add("hidden");
  selectRing.position.set(found.x, terrain.getHeight(found.x, found.z) + 0.12, found.z);
  sizeRingToObj(selectRing, found.obj);
  selectRing.visible = true;
}

function clearGhost() {
  if (ghostObj) { scene.remove(ghostObj); ghostObj = null; }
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

function snapCoord(v) { return app.snap ? Math.round(v) : v; }

function startStaging(catalogId, startX = null, startZ = null, rot = app.rotation, origin = null) {
  clearSelection();
  exitTerrainMode();
  if (app.selectedCatalogId !== catalogId) app.placeHistory = [];
  app.tool = "stage";
  app.selectedCatalogId = catalogId;
  app.rotation = rot;
  app.movingOrigin = origin;

  const def = buildGhostMesh(catalogId);
  const bnd = terrain.bounds - 3;
  const x = snapCoord(startX !== null ? startX : THREE.MathUtils.clamp(controls.target.x, -bnd, bnd));
  const z = snapCoord(startZ !== null ? startZ : THREE.MathUtils.clamp(controls.target.z, -bnd, bnd));
  const y = terrain.getHeight(x, z);
  ghostObj.position.set(x, y, z);
  ghostObj.visible = true;
  ghostRing.position.set(x, y + 0.1, z);
  ghostRing.visible = true;

  const priceTag = career.isCareer ? ` • ${formatEuro(def.cost, true)}` : "";
  $("pab-name").textContent = `${def.name}${priceTag}`;
  $("pab-snap").classList.toggle("active", app.snap);
  $("place-action-bar").classList.remove("hidden");
  $("btn-open-build").classList.add("hidden");
  if (isMobileUI()) $("build-dock").classList.add("hidden");
  updateToolButtons();
}

function exitStaging(restoreOrigin = true) {
  if (restoreOrigin && app.movingOrigin) {
    spawnItem(app.movingOrigin.id, app.movingOrigin.x, app.movingOrigin.z, app.movingOrigin.rot, false, false);
    env.applyToObjects(placedRoot);
  }
  app.movingOrigin = null;
  clearGhost();
  $("place-action-bar").classList.add("hidden");
  if (app.tool === "stage") app.tool = "select";
  updateToolButtons();
  if (app.mode === "build" && isMobileUI() && $("build-dock").classList.contains("hidden") && !app.selectedUid && app.tool !== "terrain") {
    $("btn-open-build").classList.remove("hidden");
  }
}

function confirmStaging() {
  if (!ghostObj) return;
  const { x, z } = ghostObj.position;
  const def = getCatalogById(app.selectedCatalogId);
  const entry = spawnItem(def.id, x, z, app.rotation, true, !app.movingOrigin);
  if (!entry) return;
  app.audio.playPlace(
    def.kind === "tree" || def.kind === "plant" ? "foliage"
    : (def.kind === "pool" || def.kind === "pond" ? "water" : "stone")
  );
  if (app.movingOrigin) {
    sim.reseatAnimalHome(entry.uid, x, z);
    app.movingOrigin = null;
    exitStaging(false);
  } else {
    const next = computeSmartNextPlacement(def, x, z, app.rotation);
    app.rotation = next.rot;
    const ny = terrain.getHeight(next.x, next.z);
    ghostObj.position.set(next.x, ny, next.z);
    ghostObj.rotation.y = app.rotation;
    ghostRing.position.set(next.x, ny + 0.1, next.z);
  }
}

function renderTerrainSubBars() {
  const pBar = $("terrain-paint-bar");
  if (pBar) {
    pBar.innerHTML = "";
    PAINT_SWATCHES.forEach((sw) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "paint-chip" + (app.paintHex === sw.color ? " active" : "");
      b.innerHTML = sw.color === "__erase__"
        ? `<span>${sw.label}</span>`
        : `<i style="background:${sw.color}"></i><span>${sw.label}</span>`;
      b.addEventListener("click", () => {
        app.audio.playTick();
        app.sculptMode = "paint";
        app.paintHex = sw.color;
        app.paintLabel = sw.label;
        app.rockBarOpen = false;
        document.querySelectorAll("#terrain-action-bar [data-sculpt]").forEach((x) => x.classList.toggle("active", x.dataset.sculpt === "paint"));
        renderTerrainSubBars();
        syncBrushCursorAppearance();
      });
      pBar.appendChild(b);
    });
  }
  const rBar = $("terrain-rock-bar");
  if (rBar) {
    rBar.innerHTML = "";
    CATALOG_ITEMS.filter((it) => it.kind === "rock").forEach((rk) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rock-chip";
      b.innerHTML = `<i style="background:${rk.swatch}"></i><span>${rk.name}</span>`;
      b.addEventListener("click", () => {
        app.audio.playTick();
        app.selectedCatalogId = rk.id;
        app.placeHistory = [];
        exitTerrainMode();
        if (isMobileUI()) {
          startStaging(rk.id);
        } else {
          app.tool = "place";
          clearSelection();
          updateToolButtons();
          rebuildDesktopGhost();
          $("hud-status-pill").textContent = `Rocher : ${rk.name} (${formatEuro(rk.cost)}) • [R] Pivoter • [T] Paysage`;
        }
      });
      rBar.appendChild(b);
    });
  }
}

function enterTerrainMode() {
  exitStaging(true);
  clearSelection();
  app.tool = "terrain";
  $("terrain-action-bar").classList.remove("hidden");
  $("btn-open-build").classList.add("hidden");
  if (isMobileUI()) $("build-dock").classList.add("hidden");
  document.querySelectorAll("#terrain-action-bar [data-sculpt]").forEach((b) => b.classList.toggle("active", b.dataset.sculpt === app.sculptMode));
  renderTerrainSubBars();
  syncBrushCursorAppearance();
  updateToolButtons();
}

function exitTerrainMode() {
  if (app.tool === "terrain") app.tool = "select";
  hideBrushCursors();
  app.sculpting = false;
  app.rockBarOpen = false;
  $("terrain-action-bar").classList.add("hidden");
  $("terrain-paint-bar")?.classList.add("hidden");
  $("terrain-rock-bar")?.classList.add("hidden");
  updateToolButtons();
  if (app.mode === "build" && isMobileUI() && $("build-dock").classList.contains("hidden") && !app.selectedUid) {
    $("btn-open-build").classList.remove("hidden");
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
function confirmAndResetCareer() {
  if (!window.confirm("Recommencer la carrière à zéro ? Votre solde, vos propriétés et vos succès seront réinitialisés.")) return;
  career.resetCareer();
  $("career-drawer").classList.add("hidden");
  syncMenuLabels();
  syncHudLabels();
  renderPresetDrawer();
  $("preset-drawer").classList.remove("hidden");
  showCareerToast("↺ Nouvelle carrière lancée — choisissez votre première parcelle !");
}

function renderCareerSummaryInto(el) {
  if (!el) return;
  if (!career.isCareer || !career.hasOngoingCareer) {
    el.classList.add("hidden");
    el.innerHTML = "";
    return;
  }
  const owned = career.ownedCount;
  const soldCount = career.portfolio.length;
  const activeVal = owned > 0 ? (career.lastEstimatedValue || career.parcelCostPaid || 0) : 0;
  const propText = owned > 0
    ? `${owned} active${soldCount > 0 ? ` (+${soldCount} vend.)` : ""}`
    : `${soldCount} vendue(s)`;
  const subLabel = owned > 0 && career.activePropertyName
    ? `Bien actuel : ${career.activePropertyName}`
    : (soldCount > 0 ? `${soldCount} vente(s) réalisée(s)` : "Carrière en cours");

  el.innerHTML = `
    <div class="csc-grid">
      <div class="csc-stat"><small>Solde</small><strong>${formatEuro(career.balance, true)}</strong></div>
      <div class="csc-stat"><small>Valeur</small><strong>${activeVal > 0 ? formatEuro(activeVal, true) : "—"}</strong></div>
      <div class="csc-stat"><small>Propriétés</small><strong>${propText}</strong></div>
    </div>
    <div class="csc-foot">
      <span>${subLabel}</span>
      <button type="button" class="csc-reset-btn">↺ Recommencer à zéro</button>
    </div>
  `;
  el.querySelector(".csc-reset-btn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    confirmAndResetCareer();
  });
  el.classList.remove("hidden");
}

function syncMenuLabels() {
  const preset = ESTATE_PRESETS[app.presetIndex];
  const plot = PLOT_SIZES[app.plotSizeId] || PLOT_SIZES.classic;
  const isCar = career.isCareer;

  $("btn-mode-play").classList.toggle("active", !isCar);
  $("btn-mode-career").classList.toggle("active", isCar);
  $("msd-mode-play").classList.toggle("active", !isCar);
  $("msd-mode-career").classList.toggle("active", isCar);
  $("mode-hint").textContent = isCar
    ? (career.hasOngoingCareer
        ? "Carrière en cours — poursuivez votre domaine ou repartez à zéro"
        : `Budget de départ ${formatEuro(CAREER_STARTER_BUDGET)} • Achats, offres, saisons, succès & plus-value`)
    : "Liberté totale • 528 éléments débloqués • Coût 0 €";

  renderCareerSummaryInto($("menu-career-summary"));
  renderCareerSummaryInto($("mob-career-summary"));
  renderCareerSummaryInto($("drawer-career-summary"));

  $("val-preset").textContent = preset.name;
  $("menu-subtitle").textContent = `${preset.name} — ${preset.subtitle}`;
  $("val-plot-size").textContent = plot.label;
  $("val-season").textContent = SEASON_LABELS[env.season];
  $("val-weather").textContent = WEATHER_LABELS[env.weather];
  $("val-light").textContent = LIGHT_LABELS[env.lighting];
  $("val-audio").textContent = app.audio.musicEnabled ? "Actif" : "Muet";

  $("mhh-sub").textContent = isCar ? `${preset.name} • Carrière` : preset.name;
  $("msd-preset-name").textContent = preset.name;
  $("msd-plot-size").textContent = plot.shortLabel;
  $("msd-season").textContent = SEASON_LABELS[env.season];
  $("msd-weather").textContent = WEATHER_LABELS[env.weather];
  $("msd-light").textContent = LIGHT_LABELS[env.lighting];
  $("mhh-audio").textContent = app.audio.musicEnabled ? "♫" : "♫̸";

  document.querySelectorAll(".plot-btn[data-plot]").forEach((b) => b.classList.toggle("active", b.dataset.plot === app.plotSizeId));
  renderPresetDrawer();
}

function syncHudLabels() {
  const preset = ESTATE_PRESETS[app.presetIndex];
  $("hud-estate-name").textContent = preset.name;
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
  const isCar = career.isCareer;

  $("drawer-title").textContent = isCar ? "Choisir votre parcelle (Carrière)" : "Choisir un domaine ou terrain";
  $("drawer-sub").textContent = isCar
    ? `Solde actuel : ${formatEuro(career.balance)} • Choisissez une parcelle abordable pour garder un bon budget travaux !`
    : "4 domaines bâtis & 5 terrains régionaux de France";

  const makeBtn = (pr) => {
    const idx = ESTATE_PRESETS.indexOf(pr);
    const b = document.createElement("button");
    b.type = "button";
    const price = pr.careerPrice || 145000;
    const locked = isCar && !career.hasPickedParcel && price > CAREER_STARTER_BUDGET
      || (isCar && career.hasPickedParcel && price > career.balance);
    const risky = isCar && !locked && (Math.max(career.balance, CAREER_STARTER_BUDGET) - price) < 40000;
    b.className = "drawer-item" + (idx === app.presetIndex ? " active" : "") + (locked ? " locked" : "");
    b.innerHTML = `<strong>${pr.name}</strong><small>${isCar ? (pr.careerDesc || pr.subtitle) : pr.subtitle}</small>`
      + (isCar ? `<div class="drawer-item-meta"><span class="dim-price${risky ? " risky" : ""}">${formatEuro(price)}</span><span class="dim-badge${risky ? " risky" : ""}">${locked ? "Budget insuffisant" : (pr.careerTag || "")}</span></div>` : "");
    b.addEventListener("click", () => {
      if (locked) { showCareerToast(`Budget insuffisant pour ${pr.name} (${formatEuro(price)})`); return; }
      app.audio.unlock();
      app.audio.playTick();
      loadPreset(idx, isCar ? pr.plotSize : app.plotSizeId, isCar);
      $("preset-drawer").classList.add("hidden");
      if (app.mode === "menu") enterBuildMode();
    });
    return b;
  };

  if (isCar) {
    const hdr = document.createElement("div");
    hdr.className = "drawer-sec-label";
    hdr.textContent = "Marché des Parcelles (Départ & Expansion)";
    list.appendChild(hdr);
    CAREER_PARCELS.forEach((pr) => list.appendChild(makeBtn(pr)));
  } else {
    const estates = ESTATE_PRESETS.filter((p) => p.category !== "terrain");
    const terrains = ESTATE_PRESETS.filter((p) => p.category === "terrain");
    const h1 = document.createElement("div"); h1.className = "drawer-sec-label"; h1.textContent = "Domaines bâtis";
    list.appendChild(h1);
    estates.forEach((pr) => list.appendChild(makeBtn(pr)));
    const h2 = document.createElement("div"); h2.className = "drawer-sec-label"; h2.textContent = "Terrains régionaux de France";
    list.appendChild(h2);
    terrains.forEach((pr) => list.appendChild(makeBtn(pr)));
  }
}

// ---------------- BUILD DOCK (528 ITEMS WITH COSTS & SEASONAL THUMBS) ----------------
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
    const thumb = getThumbUrl(it.id, env.season, env.weather);
    const cantAfford = career.isCareer && !career.canAfford(it.cost);
    const buildSec = career.isCareer ? getBuildSeconds(it.cost) : 0;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "cat-item-card"
      + (thumb ? " has-thumb" : "")
      + (it.id === app.selectedCatalogId ? " selected" : "");
    card.innerHTML = (thumb
      ? `<div class="cic-thumb"><img src="${thumb}" alt="" loading="lazy" decoding="async" /></div>`
      : `<div class="cic-swatch" style="background:${it.swatch};--accent:${it.accent || "transparent"}"></div>`)
      + `<div class="cic-name">${it.name}</div>`
      + `<div class="cic-price${cantAfford ? " unaffordable" : ""}"><span>${formatEuro(it.cost, true)}</span>${buildSec > 0 ? `<span class="cic-time">⏱${buildSec}s</span>` : ""}</div>`;
    card.addEventListener("click", () => {
      app.audio.playTick();
      // Route soft grass/dirt/gravel/sand/mulch/clay & natural lakes straight into the Landscape Paintbrush tool!
      const isPaintableGround = it.kind === "ground_tile"
        && PAINTABLE_GROUND_KINDS.has(it.params?.gkind)
        && !it.name.toLowerCase().includes("marbre");
      const isNaturalLake = PAINTABLE_LAKE_IDS.has(it.id);

      if (isPaintableGround) {
        app.sculptMode = "paint";
        app.paintHex = it.params?.c1 || "#6b9248";
        app.paintLabel = it.name.replace(/\s*\(.*?\)\s*/g, "");
        app.rockBarOpen = false;
        enterTerrainMode();
        showCareerToast(`🖌 Pinceau sol : ${app.paintLabel} (Ronde / Carrée)`, 2800);
        return;
      }
      if (isNaturalLake) {
        app.sculptMode = "lake";
        app.rockBarOpen = false;
        app.brushIdx = it.id === "pond_2" ? 0 : (it.id === "pond_3" ? 1 : 2);
        enterTerrainMode();
        showCareerToast(`🌊 Pinceau lac : ${it.name} (Ronde / Carrée)`, 2800);
        return;
      }

      if (app.selectedCatalogId !== it.id) app.placeHistory = [];
      app.selectedCatalogId = it.id;
      renderDockItems();
      if (isMobileUI()) {
        startStaging(it.id);
      } else {
        exitTerrainMode();
        app.tool = "place";
        clearSelection();
        updateToolButtons();
        rebuildDesktopGhost();
        $("hud-status-pill").textContent = `Sélection : ${it.name} (${formatEuro(it.cost)}) • [R] Pivoter • [T] Terrain`;
      }
    });
    frag.appendChild(card);
  });
  wrap.appendChild(frag);
}

function updateToolButtons() {
  document.querySelectorAll(".tool-btn[data-tool]").forEach((b) => b.classList.toggle("active", b.dataset.tool === app.tool));
  $("btn-snap").classList.toggle("active", app.snap);
  $("pab-snap").classList.toggle("active", app.snap);
  $("btn-mobile-terrain").classList.toggle("is-orbit", app.tool === "terrain");
}

// ---------------- AI RENDER & VALUATION MODAL ----------------
function captureViewportPNG() {
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL("image/png");
}

function computeSpatialAnchors() {
  const anchors = [];
  const tmp = new THREE.Vector3();
  const priorityWeight = (def) => {
    if (def.tab === "structures") return 5;
    if (def.tab === "water") return 4;
    if (def.tab === "estate") return 3;
    if (def.tab === "trees") return 2;
    return 1;
  };
  for (const entry of app.placed) {
    const def = getCatalogById(entry.id);
    if (!def || def.kind === "ground_tile") continue;
    tmp.set(entry.x, (def.tab === "structures" ? 4.5 : 1.5), entry.z);
    const dist = tmp.distanceTo(camera.position);
    tmp.project(camera);
    if (tmp.z < -1 || tmp.z > 1 || Math.abs(tmp.x) > 1.05 || Math.abs(tmp.y) > 1.05) continue;
    const hZone = tmp.x < -0.32 ? "gauche" : (tmp.x > 0.32 ? "droite" : "centre");
    const vZone = tmp.y < -0.22 ? "premier plan" : (tmp.y > 0.25 ? "arrière-plan" : "plan moyen");
    anchors.push({
      label: `${vZone} ${hZone} : ${def.name}`,
      key: `${vZone}|${hZone}|${def.name}`,
      score: priorityWeight(def) * 100 - dist * 0.4,
    });
  }
  anchors.sort((a, b) => b.score - a.score);
  const seen = new Set();
  const unique = [];
  for (const a of anchors) {
    if (seen.has(a.key)) continue;
    seen.add(a.key);
    unique.push(a.label);
    if (unique.length >= 14) break;
  }
  return unique;
}

function renderTopDownSitePlanDataUrl() {
  const size = 760;
  const pad = 54;
  const plotCfg = PLOT_SIZES[app.plotSizeId] || PLOT_SIZES.classic;
  const plotSpan = plotCfg.size || 160;
  const half = plotSpan / 2;
  const inner = size - pad * 2;
  const toPx = (wx, wz) => [
    pad + ((wx + half) / plotSpan) * inner,
    pad + ((wz + half) / plotSpan) * inner,
  ];

  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  // Parchment blueprint background
  ctx.fillStyle = "#f6f0de";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#ebe6cf";
  ctx.fillRect(pad, pad, inner, inner);

  // Subtle architectural grid
  ctx.strokeStyle = "rgba(44, 62, 45, 0.08)";
  ctx.lineWidth = 1;
  const step = inner / 16;
  for (let i = 0; i <= 16; i++) {
    const p = pad + i * step;
    ctx.beginPath(); ctx.moveTo(p, pad); ctx.lineTo(p, pad + inner); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad, p); ctx.lineTo(pad + inner, p); ctx.stroke();
  }

  // Draw elements in painter's order: grounds -> water -> structures/estate -> plants -> trees
  const order = { grounds: 0, water: 1, plants: 2, estate: 3, structures: 4, trees: 5, life: 6 };
  const sorted = [...app.placed].sort((a, b) => (order[getCatalogById(a.id).tab] ?? 3) - (order[getCatalogById(b.id).tab] ?? 3));

  for (const entry of sorted) {
    const def = getCatalogById(entry.id);
    const fp = getItemFootprint(def);
    const fpW = fp.w || 4;
    const fpD = fp.d || 4;
    const [px, py] = toPx(entry.x, entry.z);
    const pw = Math.max(4, (fpW / plotSpan) * inner);
    const pd = Math.max(4, (fpD / plotSpan) * inner);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-(entry.rot || 0));

    if (def.tab === "grounds") {
      ctx.fillStyle = "rgba(196, 184, 152, 0.55)";
      ctx.fillRect(-pw / 2, -pd / 2, pw, pd);
    } else if (def.tab === "water") {
      ctx.fillStyle = "#5c92b8";
      ctx.strokeStyle = "#2c536e";
      ctx.lineWidth = 1.4;
      ctx.fillRect(-pw / 2, -pd / 2, pw, pd);
      ctx.strokeRect(-pw / 2, -pd / 2, pw, pd);
    } else if (def.tab === "structures") {
      ctx.fillStyle = "#2c3e2d";
      ctx.strokeStyle = "#b88a44";
      ctx.lineWidth = 1.8;
      ctx.fillRect(-pw / 2, -pd / 2, pw, pd);
      ctx.strokeRect(-pw / 2, -pd / 2, pw, pd);
    } else if (def.tab === "trees") {
      ctx.fillStyle = "rgba(74, 108, 62, 0.72)";
      ctx.strokeStyle = "rgba(38, 62, 30, 0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4.5, Math.min(pw, pd) * 0.62), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (def.tab === "plants") {
      ctx.fillStyle = "rgba(128, 158, 96, 0.78)";
      ctx.fillRect(-pw / 2, -pd / 2, pw, pd);
    } else if (def.tab === "estate") {
      ctx.fillStyle = "#b88a44";
      ctx.fillRect(-pw / 2, -pd / 2, Math.max(5, pw), Math.max(5, pd));
    }
    ctx.restore();
  }

  // Plot boundary border
  ctx.strokeStyle = "#2c3e2d";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(pad, pad, inner, inner);

  // Camera eye & FOV direction cone (showing exact angle of Page 1!)
  const camX = Math.max(-half * 0.96, Math.min(half * 0.96, camera.position.x));
  const camZ = Math.max(-half * 0.96, Math.min(half * 0.96, camera.position.z));
  const [cpx, cpy] = toPx(camX, camZ);
  const [tpx, tpy] = toPx(controls.target.x, controls.target.z);
  const angle = Math.atan2(tpy - cpy, tpx - cpx);
  ctx.save();
  ctx.fillStyle = "rgba(184, 138, 68, 0.20)";
  ctx.strokeStyle = "#a36f24";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cpx, cpy);
  ctx.arc(cpx, cpy, 96, angle - 0.42, angle + 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#a32820";
  ctx.beginPath();
  ctx.arc(cpx, cpy, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2c3e2d";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("CAM", cpx + 10, cpy + 5);
  ctx.restore();

  // Header & North Compass
  ctx.fillStyle = "#2c3e2d";
  ctx.font = "bold 20px Georgia, serif";
  ctx.fillText(`PLAN VU DE DESSUS (${plotSpan}×${plotSpan} m)`, pad, 34);
  ctx.font = "bold 17px sans-serif";
  ctx.fillText("N ↑", size - pad - 34, 34);

  return c.toDataURL("image/png");
}

function openAiRenderModal() {
  app.audio.playTick();
  const dataUrl = captureViewportPNG();
  app.lastCaptureDataUrl = dataUrl;
  app.lastSpatialLines = computeSpatialAnchors();
  app.lastSitePlanDataUrl = renderTopDownSitePlanDataUrl();
  $("ai-capture-img").src = dataUrl;
  $("ai-gen-result-wrap").classList.add("hidden");
  $("ai-dl-done").classList.add("hidden");
  $("ai-inline-status").textContent = "";
  $("ai-gemini-status").textContent = "";
  $("ai-cf-status").textContent = "";

  const savedKey = localStorage.getItem("domaine_gemini_key") || "";
  $("ai-gemini-key").value = savedKey;
  $("btn-gemini-clear-key").classList.toggle("hidden", !savedKey);

  const savedCf = getCloudflareAiEndpoint();
  $("ai-cf-url").value = savedCf;
  $("btn-cf-clear-url").classList.toggle("hidden", !savedCf);

  const preset = ESTATE_PRESETS[app.presetIndex];
  const val = refreshValuation(false);
  $("val-est-price").textContent = formatEuro(val.estimatedPrice);
  $("val-est-range").textContent = `Fourchette : ${formatEuro(val.minPrice)} – ${formatEuro(val.maxPrice)}`;

  $("val-breakdown").innerHTML = [
    ["Terrain + région", formatEuro(val.baseLandValue, true)],
    ["Coût des éléments", formatEuro(val.itemsTotal, true)],
    ["Plus-value foncière", `+${formatEuro(val.appreciationEur, true)}`],
    ["Score de diversité", `${val.diversityScore}%`],
    ["Bonus harmonie", `+${val.synergyBonusPct}%`],
    ["Marge nette estimée", `${val.netProfit >= 0 ? "+" : ""}${formatEuro(val.netProfit, true)}`],
  ].map(([k, v]) => `<div class="val-row"><span>${k}</span><strong>${v}</strong></div>`).join("");

  $("val-synergies").innerHTML = val.synergyBadges.length
    ? val.synergyBadges.map((s) => `<span class="syn-badge">${s.label} ${s.bonus}</span>`).join("")
    : `<span class="syn-badge">Ajoutez des styles assortis pour un bonus !</span>`;

  const promptText = buildRenderPrompt(val, preset.name, env, app.lastSpatialLines);
  app.lastValuation = val;
  app.lastPreset = preset;
  app.lastPromptText = promptText;

  $("ai-render-modal").classList.remove("hidden");
}

function openCareerDrawer() {
  app.audio.playTick();
  const val = refreshValuation(false);
  const rankInfo = career.getRankInfo(val.estimatedPrice);
  $("cd-title").textContent = `${rankInfo.cur.stars} ${rankInfo.cur.label}`;
  $("cd-sub").textContent = rankInfo.next
    ? `Prochain rang : ${rankInfo.next.stars} ${rankInfo.next.label} (${formatEuro(rankInfo.next.minValue)})`
    : "Rang maximal atteint — Félicitations !";

  $("cd-stats").innerHTML = [
    ["Solde", formatEuro(career.balance, true)],
    ["Plus-value", `+${formatEuro(career.landAppreciation, true)}`],
    ["Année / Saisons", `An ${career.year} • ${career.seasonCount}s`],
    ["Offres acceptées", `${Object.values(career.offersAccepted).reduce((a, b) => a + b, 0)}`],
  ].map(([k, v]) => `<div class="cd-stat"><small>${k}</small><strong>${v}</strong></div>`).join("");

  $("cd-ach-list").innerHTML = ACHIEVEMENTS.map((a) => {
    const done = career.unlockedAchievements.has(a.id);
    return `<div class="ach-card${done ? " done" : ""}"><span class="ach-ico">${a.icon}</span><div class="ach-info"><strong>${a.title}</strong><small>${a.desc}</small></div><span class="ach-bonus">${done ? "✓" : "+"}${formatEuro(a.bonus, true)}</span></div>`;
  }).join("");

  const pWrap = $("cd-portfolio-wrap");
  if (career.portfolio.length) {
    pWrap.classList.remove("hidden");
    $("cd-portfolio").innerHTML = career.portfolio.map((p) =>
      `<div class="port-row"><strong>${p.name} (${p.date})</strong><span>${formatEuro(p.soldPrice, true)} • Profit ${p.profit >= 0 ? "+" : ""}${formatEuro(p.profit, true)}</span></div>`
    ).join("");
  } else {
    pWrap.classList.add("hidden");
  }
  $("career-drawer").classList.remove("hidden");
}

function showOfferCard(offer) {
  $("oc-icon").textContent = offer.icon;
  $("oc-title").textContent = offer.title;
  $("oc-desc").textContent = offer.desc;
  $("oc-payout").textContent = `+${formatEuro(offer.payout)}`;
  $("career-offer-card").classList.remove("hidden");
  app.audio.playTick();
}

// ---------------- POINTER & TOUCH INTERACTIONS ----------------
function getHitGroundRaw(ev) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObject(terrain.mesh, false);
  if (!hits.length) return null;
  const bnd = terrain.bounds;
  return {
    x: THREE.MathUtils.clamp(hits[0].point.x, -bnd, bnd),
    y: hits[0].point.y,
    z: THREE.MathUtils.clamp(hits[0].point.z, -bnd, bnd),
  };
}

function getHitGround(ev) {
  const raw = getHitGroundRaw(ev);
  if (!raw) return null;
  return { x: snapCoord(raw.x), z: snapCoord(raw.z), y: raw.y };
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

function applySculptAt(raw) {
  const bs = BRUSH_SIZES[app.brushIdx];
  const bounds = terrain.sculpt(app.sculptMode, raw.x, raw.z, bs.r, 0.28, app.sculptTargetY, {
    shape: app.brushShape,
    paintHex: app.paintHex,
  });
  if (bounds && app.sculptMode !== "paint") reseatObjectsInBounds(bounds);
  hideBrushCursors();
  const cursor = getActiveBrushCursor();
  cursor.position.set(raw.x, terrain.getHeight(raw.x, raw.z) + 0.16, raw.z);
  cursor.visible = true;
}

renderer.domElement.addEventListener("pointerdown", (ev) => {
  app.audio.unlock();
  $("mobile-env-popover").classList.add("hidden");
  $("gpu-popover").classList.add("hidden");
  app.pointerDownPos = { x: ev.clientX, y: ev.clientY, btn: ev.button };

  if (app.mode === "build" && app.tool === "terrain" && ev.button === 0) {
    const raw = getHitGroundRaw(ev);
    if (raw) {
      app.sculpting = true;
      app.sculptSnapshot = terrain.snapshotState();
      app.sculptTargetY = raw.y;
      controls.enabled = false;
      controls.cancelActiveDrag();
      applySculptAt(raw);
    }
    return;
  }

  if (app.mode === "build" && app.tool === "stage" && hitGhost(ev)) {
    app.draggingGhost = true;
    controls.enabled = false;
    controls.cancelActiveDrag();
  }
});

renderer.domElement.addEventListener("pointermove", (ev) => {
  if (app.mode !== "build") return;

  if (app.tool === "terrain") {
    const raw = getHitGroundRaw(ev);
    if (raw) {
      hideBrushCursors();
      const cursor = getActiveBrushCursor();
      cursor.position.set(raw.x, raw.y + 0.16, raw.z);
      cursor.visible = true;
      if (app.sculpting) applySculptAt(raw);
    }
    return;
  }

  if (app.draggingGhost && app.tool === "stage" && ghostObj) {
    const pt = getHitGround(ev);
    if (pt) {
      const hy = terrain.getHeight(pt.x, pt.z);
      ghostObj.position.set(pt.x, hy, pt.z);
      ghostRing.position.set(pt.x, hy + 0.1, pt.z);
    }
    return;
  }

  if (app.tool === "place" && ev.pointerType === "mouse" && ghostObj) {
    const pt = getHitGround(ev);
    if (pt) {
      const hy = terrain.getHeight(pt.x, pt.z);
      ghostObj.visible = true;
      ghostObj.position.set(pt.x, hy, pt.z);
      ghostObj.rotation.y = app.rotation;
      ghostRing.position.set(pt.x, hy + 0.1, pt.z);
      ghostRing.visible = true;
    } else {
      ghostObj.visible = false;
      ghostRing.visible = false;
    }
  }
});

renderer.domElement.addEventListener("pointerup", (ev) => {
  if (app.sculpting) {
    app.sculpting = false;
    controls.enabled = true;
    if (app.sculptSnapshot) {
      app.undoStack.push({ action: "sculpt", prevState: app.sculptSnapshot });
      app.sculptSnapshot = null;
      refreshValuation(true);
    }
    app.pointerDownPos = null;
    return;
  }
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
    const pt = getHitGround(ev);
    if (pt) {
      const hy = terrain.getHeight(pt.x, pt.z);
      ghostObj.position.set(pt.x, hy, pt.z);
      ghostRing.position.set(pt.x, hy + 0.1, pt.z);
      app.audio.playTick();
    }
  } else if (app.tool === "select") {
    const uid = getHitObjectUid(ev);
    if (uid) { selectPlaced(uid); app.audio.playTick(); }
    else clearSelection();
  } else if (app.tool === "place") {
    const pt = getHitGround(ev);
    if (!pt) return;
    const def = getCatalogById(app.selectedCatalogId);
    const entry = spawnItem(def.id, pt.x, pt.z, app.rotation, true, true);
    if (entry) {
      app.audio.playPlace(def.kind === "tree" || def.kind === "plant" ? "foliage" : (def.kind === "pool" || def.kind === "pond" ? "water" : "stone"));
      const next = computeSmartNextPlacement(def, pt.x, pt.z, app.rotation);
      app.rotation = next.rot;
      if (ghostObj) ghostObj.rotation.y = app.rotation;
    }
  } else if (app.tool === "bulldoze") {
    const uid = getHitObjectUid(ev);
    if (uid) { removeItemByUid(uid, true, true); app.audio.playDelete(); }
  } else if (app.tool === "eyedrop") {
    const uid = getHitObjectUid(ev);
    const found = app.placed.find((p) => p.uid === uid);
    if (found) {
      app.selectedCatalogId = found.id;
      app.placeHistory = [];
      app.tool = "place";
      updateToolButtons();
      rebuildDesktopGhost();
      renderDockItems();
      app.audio.playTick();
    }
  }
});

// ---------------- EVENT WIRING ----------------
function setGameMode(m) {
  app.audio.unlock();
  app.audio.playTick();
  career.setMode(m);
  syncMenuLabels();
}
$("btn-mode-play").addEventListener("click", () => setGameMode("playground"));
$("btn-mode-career").addEventListener("click", () => setGameMode("career"));
$("msd-mode-play").addEventListener("click", () => setGameMode("playground"));
$("msd-mode-career").addEventListener("click", () => setGameMode("career"));

function cyclePlotSize(dir = 1) {
  app.plotSizeId = cycleList(PLOT_SIZE_LIST, app.plotSizeId, dir);
  terrain.rebuild(terrain.biome, app.plotSizeId, true);
  env.setTerrain(terrain);
  sim.setTerrain(terrain);
  rebuildGridHelper();
  reseatObjectsInBounds(null);
  applyPresetCamera(ESTATE_PRESETS[app.presetIndex]);
  syncMenuLabels();
  refreshValuation(false);
}
$("btn-plot-size").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); cyclePlotSize(1); });
$("msd-plot-size").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); cyclePlotSize(1); });
document.querySelectorAll(".plot-btn[data-plot]").forEach((b) => {
  b.addEventListener("click", () => {
    app.audio.unlock();
    app.audio.playTick();
    app.plotSizeId = b.dataset.plot;
    terrain.rebuild(terrain.biome, app.plotSizeId, true);
    env.setTerrain(terrain);
    sim.setTerrain(terrain);
    rebuildGridHelper();
    reseatObjectsInBounds(null);
    syncMenuLabels();
    refreshValuation(false);
  });
});

$("btn-load-next").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); showSlide(app.slideIdx + 1); });
$("btn-load-next-m").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); showSlide(app.slideIdx + 1); });
$("btn-load-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });
$("btn-load-audio-m").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });

$("btn-play").addEventListener("click", enterBuildMode);
$("btn-float-play").addEventListener("click", enterBuildMode);
$("btn-replay-loader").addEventListener("click", () => { app.audio.playTick(); startLoadingSequence(3000); });
$("btn-preset").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); loadPreset(app.presetIndex + 1); });
$("btn-preset-list").addEventListener("click", () => { app.audio.unlock(); renderPresetDrawer(); $("preset-drawer").classList.remove("hidden"); });
$("btn-drawer-close").addEventListener("click", () => $("preset-drawer").classList.add("hidden"));
$("drawer-backdrop").addEventListener("click", () => $("preset-drawer").classList.add("hidden"));

function stepSeason(d = 1, showReport = false) {
  const nextS = cycleList(SEASON_LIST, env.season, d);
  env.setState({ season: nextS }, placedRoot);
  syncMenuLabels();
  syncHudLabels();
  renderDockItems();
  if (showReport && career.isCareer) {
    const val = refreshValuation(false);
    const rep = career.advanceSeason(app.placed, val, nextS);
    app.audio.playCoin();
    $("sr-title").textContent = `Bilan • ${SEASON_LABELS[rep.season]} (An ${rep.year})`;
    $("sr-body").innerHTML = `
      <div class="sr-row"><span>Récoltes &amp; Orangerie</span><strong>+${formatEuro(rep.harvestIncome)}</strong></div>
      <div class="sr-row"><span>Mariages &amp; Réceptions</span><strong>+${formatEuro(rep.eventsIncome)}</strong></div>
      <div class="sr-row"><span>Tourisme &amp; Locations</span><strong>+${formatEuro(rep.tourismIncome)}</strong></div>
      <div class="sr-surprise"><strong>${rep.surprise.icon} ${rep.surprise.title} (+${formatEuro(rep.surprise.bonus)})</strong><br/><small>${rep.surprise.desc}</small></div>
      <div class="sr-total">Total encaissé : +${formatEuro(rep.total)}</div>
    `;
    $("season-report-modal").classList.remove("hidden");
    refreshValuation(true);
  }
}
function stepWeather(d = 1) {
  const w = cycleList(WEATHER_LIST, env.weather, d);
  env.setState({ weather: w }, placedRoot);
  app.audio.setWeather(w);
  syncMenuLabels();
  syncHudLabels();
  renderDockItems();
}
function stepLight(d = 1) {
  const l = cycleList(LIGHT_LIST, env.lighting, d);
  env.setState({ lighting: l }, placedRoot);
  app.audio.setLighting(l);
  syncMenuLabels();
  syncHudLabels();
}

$("btn-season").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepSeason(1, false); });
$("btn-weather").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepWeather(1); });
$("btn-light").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepLight(1); });
$("btn-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });

$("mhh-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });
$("msd-prev").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); loadPreset(app.presetIndex - 1); });
$("msd-next").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); loadPreset(app.presetIndex + 1); });
$("msd-list").addEventListener("click", () => { app.audio.unlock(); renderPresetDrawer(); $("preset-drawer").classList.remove("hidden"); });
$("msd-season").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepSeason(1, false); });
$("msd-weather").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepWeather(1); });
$("msd-light").addEventListener("click", () => { app.audio.unlock(); app.audio.playTick(); stepLight(1); });
$("msd-play").addEventListener("click", enterBuildMode);
$("msd-replay").addEventListener("click", () => { app.audio.playTick(); startLoadingSequence(3000); });

$("btn-hud-menu").addEventListener("click", () => { app.audio.playTick(); enterMenuMode(); });
$("hud-season").addEventListener("click", () => { app.audio.playTick(); stepSeason(1, false); });
$("hud-next-season").addEventListener("click", () => stepSeason(1, true));
$("hud-weather").addEventListener("click", () => { app.audio.playTick(); stepWeather(1); });
$("hud-light").addEventListener("click", () => { app.audio.playTick(); stepLight(1); });
$("hud-audio").addEventListener("click", () => { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); });
$("hud-budget").addEventListener("click", openAiRenderModal);
$("hud-ai-render").addEventListener("click", openAiRenderModal);
$("btn-mobile-ai").addEventListener("click", openAiRenderModal);
$("hud-career-rank").addEventListener("click", openCareerDrawer);

// GPU Monitor & Lite Mode
$("hud-gpu").addEventListener("click", (e) => {
  e.stopPropagation();
  const pop = $("gpu-popover");
  pop.classList.toggle("hidden");
  const m = perfMon.metrics;
  const sc = sim.getCounts();
  $("gpu-stats-grid").innerHTML = [
    ["FPS", `${m.fps}`],
    ["Charge Mobile", `${m.score}%`],
    ["Triangles", m.triangles.toLocaleString("fr-FR")],
    ["Draw Calls", `${m.calls}`],
    ["PNJ / Animaux", `${sc.npcs} / ${sc.animals}`],
    ["Oiseaux", `${sc.birds}`],
  ].map(([k, v]) => `<div class="gp-cell"><small>${k}</small><strong>${v}</strong></div>`).join("");
});
$("btn-gpu-close").addEventListener("click", () => $("gpu-popover").classList.add("hidden"));
function setLiteMode(on) {
  sim.setLiteMode(on);
  renderer.shadowMap.enabled = !on;
  renderer.setPixelRatio(on ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  $("chk-lite-mode").checked = on;
  syncSimulationWorld();
  showCareerToast(on ? "Mode Léger activé (performances optimisées)" : "Mode Qualité restauré");
}
$("chk-lite-mode").addEventListener("change", (e) => setLiteMode(e.target.checked));
$("gwt-lite").addEventListener("click", () => { setLiteMode(true); $("gpu-warning-toast").classList.add("hidden"); });
$("gwt-bulldoze").addEventListener("click", () => { app.tool = "bulldoze"; updateToolButtons(); $("gpu-warning-toast").classList.add("hidden"); });
$("gwt-dismiss").addEventListener("click", () => { app.gpuWarnDismissed = true; $("gpu-warning-toast").classList.add("hidden"); });

// Offers
$("oc-accept").addEventListener("click", () => {
  const o = career.acceptOffer();
  $("career-offer-card").classList.add("hidden");
  if (!o) return;
  app.audio.playCoin();
  if (o.type === "wedding") { sim.triggerWeddingCelebration(); syncSimulationWorld(); }
  showCareerToast(`${o.icon} Offre acceptée ! +${formatEuro(o.payout)}`, 4200);
  refreshValuation(true);
});
$("oc-decline").addEventListener("click", () => { career.declineOffer(); $("career-offer-card").classList.add("hidden"); });

// Modals close & actions
$("btn-sr-close").addEventListener("click", () => $("season-report-modal").classList.add("hidden"));
$("btn-sr-ok").addEventListener("click", () => $("season-report-modal").classList.add("hidden"));
$("sr-backdrop").addEventListener("click", () => $("season-report-modal").classList.add("hidden"));
$("btn-cd-close").addEventListener("click", () => $("career-drawer").classList.add("hidden"));
$("career-drawer-backdrop").addEventListener("click", () => $("career-drawer").classList.add("hidden"));
$("btn-career-reset").addEventListener("click", confirmAndResetCareer);

$("btn-ai-close").addEventListener("click", () => $("ai-render-modal").classList.add("hidden"));
$("ai-modal-backdrop").addEventListener("click", () => $("ai-render-modal").classList.add("hidden"));
function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function buildCurrentPdfExport() {
  const preset = app.lastPreset || ESTATE_PRESETS[app.presetIndex];
  const val = app.lastValuation || refreshValuation(false);
  const spatialLines = app.lastSpatialLines || computeSpatialAnchors();
  const planDataUrl = app.lastSitePlanDataUrl || renderTopDownSitePlanDataUrl();
  const promptText = app.lastPromptText || buildRenderPrompt(val, preset.name, env, spatialLines);
  return createDomainePdfFile({
    dataUrl: app.lastCaptureDataUrl,
    planDataUrl,
    spatialLines,
    presetId: preset.id,
    presetName: preset.name,
    val,
    seasonLabel: SEASON_LABELS[env.season] || env.season,
    weatherLabel: WEATHER_LABELS[env.weather] || env.weather,
    lightLabel: LIGHT_LABELS[env.lighting] || env.lighting,
    formatEuroFn: formatEuro,
    promptText,
  });
}

async function runCloudflareGeneration(endpointUrl) {
  const st = $("ai-inline-status");
  const genBtn = $("btn-ai-generate-here");
  const origLabel = genBtn.textContent;
  genBtn.disabled = true;
  genBtn.textContent = "⏳ Génération gratuite…";
  st.textContent = "Rendu Cloudflare Workers AI (img2img) en cours…";
  try {
    const preset = app.lastPreset || ESTATE_PRESETS[app.presetIndex];
    const val = app.lastValuation || refreshValuation(false);
    const promptText = app.lastPromptText || buildRenderPrompt(val, preset.name, env, app.lastSpatialLines || []);
    const res = await generateCloudflareRenderAndAppraisal(endpointUrl, app.lastCaptureDataUrl, promptText, promptText, 0.48);
    if (res.imageDataUrl) $("ai-gen-img").src = res.imageDataUrl;
    $("ai-gen-appraisal").textContent = res.appraisalText || "Estimation terminée.";
    $("ai-gen-result-wrap").classList.remove("hidden");
    st.textContent = "✓ Rendu généré gratuitement via Cloudflare Workers AI !";
  } catch (err) {
    st.textContent = `Erreur Cloudflare AI : ${err.message}`;
  } finally {
    genBtn.disabled = false;
    genBtn.textContent = origLabel;
  }
}

async function runInAppGeminiGeneration(key) {
  const st = $("ai-inline-status");
  const genBtn = $("btn-ai-generate-here");
  const origLabel = genBtn.textContent;
  genBtn.disabled = true;
  genBtn.textContent = "⏳ Génération (Gemini)…";
  st.textContent = "Génération du rendu photoréaliste via Gemini API…";
  try {
    const preset = app.lastPreset || ESTATE_PRESETS[app.presetIndex];
    const val = app.lastValuation || refreshValuation(false);
    const promptText = app.lastPromptText || buildRenderPrompt(val, preset.name, env, app.lastSpatialLines || []);
    const res = await generateGeminiRenderAndAppraisal(key, app.lastCaptureDataUrl, promptText);
    if (res.imageDataUrl) $("ai-gen-img").src = res.imageDataUrl;
    $("ai-gen-appraisal").textContent = res.appraisalText || "Estimation terminée.";
    $("ai-gen-result-wrap").classList.remove("hidden");
    st.textContent = "✓ Rendu généré avec succès (Gemini) !";
  } catch (err) {
    st.textContent = `Erreur Gemini : ${err.message}`;
  } finally {
    genBtn.disabled = false;
    genBtn.textContent = origLabel;
  }
}

function openCfConnectModal() {
  const saved = getCloudflareAiEndpoint();
  $("ai-cf-url").value = saved;
  $("ai-cf-status").textContent = "";
  $("btn-cf-clear-url").classList.toggle("hidden", !saved);
  $("cf-connect-modal").classList.remove("hidden");
}

function openGeminiConnectModal() {
  const savedKey = localStorage.getItem("domaine_gemini_key") || "";
  $("ai-gemini-key").value = savedKey;
  $("ai-gemini-status").textContent = "";
  $("btn-gemini-clear-key").classList.toggle("hidden", !savedKey);
  $("gemini-connect-modal").classList.remove("hidden");
}

$("btn-ai-dl-pdf").addEventListener("click", async () => {
  const btn = $("btn-ai-dl-pdf");
  const orig = btn.textContent;
  btn.disabled = true;
  btn.textContent = "⏳ Préparation du PDF…";
  try {
    const { blob, filename } = await buildCurrentPdfExport();
    triggerBlobDownload(blob, filename);
    $("ai-dl-done").classList.remove("hidden");
  } catch (err) {
    $("ai-inline-status").textContent = `Erreur PDF : ${err.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = orig;
  }
});

// Primary free button: Cloudflare Workers AI (or setup popup if Worker URL not set yet)
$("btn-ai-generate-here").addEventListener("click", () => {
  const cfUrl = getCloudflareAiEndpoint();
  if (cfUrl) runCloudflareGeneration(cfUrl);
  else openCfConnectModal();
});

$("btn-cf-modal-close").addEventListener("click", () => $("cf-connect-modal").classList.add("hidden"));
$("cf-connect-backdrop").addEventListener("click", () => $("cf-connect-modal").classList.add("hidden"));
$("btn-cf-save-run").addEventListener("click", () => {
  const url = $("ai-cf-url").value.trim().replace(/\/+$/, "");
  if (!url || !/^https?:\/\//i.test(url)) {
    $("ai-cf-status").textContent = "Entrez une URL valide (https://….workers.dev).";
    return;
  }
  localStorage.setItem("domaine_cf_worker_url", url);
  $("btn-cf-clear-url").classList.remove("hidden");
  $("cf-connect-modal").classList.add("hidden");
  runCloudflareGeneration(url);
});
$("btn-cf-clear-url").addEventListener("click", () => {
  localStorage.removeItem("domaine_cf_worker_url");
  $("ai-cf-url").value = "";
  $("btn-cf-clear-url").classList.add("hidden");
  $("ai-cf-status").textContent = "URL effacée.";
});

// Discreet hidden advanced option: Paid Gemini API
$("btn-ai-paid-gemini").addEventListener("click", openGeminiConnectModal);
$("btn-gemini-modal-close").addEventListener("click", () => $("gemini-connect-modal").classList.add("hidden"));
$("gemini-connect-backdrop").addEventListener("click", () => $("gemini-connect-modal").classList.add("hidden"));
$("btn-gemini-save-run").addEventListener("click", () => {
  const key = $("ai-gemini-key").value.trim();
  if (!key) {
    $("ai-gemini-status").textContent = "Collez d'abord votre clé API Gemini.";
    return;
  }
  localStorage.setItem("domaine_gemini_key", key);
  $("btn-gemini-clear-key").classList.remove("hidden");
  $("gemini-connect-modal").classList.add("hidden");
  runInAppGeminiGeneration(key);
});
$("btn-gemini-clear-key").addEventListener("click", () => {
  localStorage.removeItem("domaine_gemini_key");
  $("ai-gemini-key").value = "";
  $("btn-gemini-clear-key").classList.add("hidden");
  $("ai-gemini-status").textContent = "Clé effacée.";
});
$("btn-sell-estate").addEventListener("click", () => {
  if (!career.isCareer) return;
  const val = refreshValuation(false);
  const res = career.sellEstate(val, ESTATE_PRESETS[app.presetIndex].name, terrain.biome);
  app.audio.playCoin();
  $("ai-render-modal").classList.add("hidden");
  showCareerToast(`🎉 Vendu ${formatEuro(res.soldPrice)} ! Profit ${res.profit >= 0 ? "+" : ""}${formatEuro(res.profit)}`, 5200);
  renderPresetDrawer();
  $("preset-drawer").classList.remove("hidden");
});

// Mobile controls & Terrain Sculpting Bar
$("btn-mobile-undo").addEventListener("click", undoLast);
$("btn-mobile-env").addEventListener("click", (e) => { e.stopPropagation(); app.audio.playTick(); $("mobile-env-popover").classList.toggle("hidden"); });
$("m-env-season").addEventListener("click", () => { app.audio.playTick(); stepSeason(1, false); });
$("m-env-season-next").addEventListener("click", () => { $("mobile-env-popover").classList.add("hidden"); stepSeason(1, true); });
$("m-env-ai").addEventListener("click", () => { $("mobile-env-popover").classList.add("hidden"); openAiRenderModal(); });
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
$("btn-mobile-terrain").addEventListener("click", () => {
  app.audio.playTick();
  if (app.tool === "terrain") exitTerrainMode();
  else enterTerrainMode();
});

document.querySelectorAll("#terrain-action-bar [data-sculpt]").forEach((btn) => {
  btn.addEventListener("click", () => {
    app.audio.playTick();
    app.sculptMode = btn.dataset.sculpt;
    app.rockBarOpen = false;
    document.querySelectorAll("#terrain-action-bar [data-sculpt]").forEach((b) => b.classList.toggle("active", b === btn));
    renderTerrainSubBars();
    syncBrushCursorAppearance();
  });
});
$("tab-rock-toggle").addEventListener("click", () => {
  app.audio.playTick();
  app.rockBarOpen = !app.rockBarOpen;
  if (app.rockBarOpen) renderTerrainSubBars();
  syncBrushCursorAppearance();
});
$("tab-brush-shape").addEventListener("click", () => {
  app.audio.playTick();
  app.brushShape = app.brushShape === "round" ? "square" : "round";
  syncBrushCursorAppearance();
});
$("tab-brush-size").addEventListener("click", () => {
  app.audio.playTick();
  app.brushIdx = (app.brushIdx + 1) % BRUSH_SIZES.length;
  syncBrushCursorAppearance();
});
$("tab-undo").addEventListener("click", undoLast);
$("tab-done").addEventListener("click", () => { app.audio.playTick(); exitTerrainMode(); });

// Staging & Selection Action Bars
$("pab-rot-l").addEventListener("click", () => { app.audio.playTick(); app.rotation = (app.rotation - Math.PI / 4 + Math.PI * 2) % (Math.PI * 2); if (ghostObj) ghostObj.rotation.y = app.rotation; });
$("pab-rot-r").addEventListener("click", () => { app.audio.playTick(); app.rotation = (app.rotation + Math.PI / 4) % (Math.PI * 2); if (ghostObj) ghostObj.rotation.y = app.rotation; });
$("pab-snap").addEventListener("click", () => { app.audio.playTick(); app.snap = !app.snap; gridHelper.visible = app.mode === "build" && app.snap; updateToolButtons(); });
$("pab-confirm").addEventListener("click", confirmStaging);
$("pab-cancel").addEventListener("click", () => { app.audio.playTick(); exitStaging(true); });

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
  removeItemByUid(found.uid, false, false);
  startStaging(origin.id, origin.x, origin.z, origin.rot, origin);
  app.audio.playTick();
});
$("sab-clone").addEventListener("click", () => {
  const found = app.placed.find((p) => p.uid === app.selectedUid);
  if (!found) return;
  const next = computeSmartNextPlacement(getCatalogById(found.id), found.x, found.z, found.rot);
  startStaging(found.id, next.x, next.z, next.rot, null);
  app.audio.playTick();
});
$("sab-delete").addEventListener("click", () => {
  if (!app.selectedUid) return;
  removeItemByUid(app.selectedUid, true, true);
  app.audio.playDelete();
});
$("sab-close").addEventListener("click", clearSelection);

// Dock open/close & desktop tools
$("btn-open-build").addEventListener("click", () => { app.audio.playTick(); setDockMinimized(false); });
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
    exitStaging(true); exitTerrainMode(); clearSelection();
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
    if (b.dataset.tool === "terrain") { enterTerrainMode(); return; }
    exitStaging(true); exitTerrainMode(); clearSelection();
    app.tool = b.dataset.tool;
    updateToolButtons();
    rebuildDesktopGhost();
  });
});
$("btn-rotate").addEventListener("click", () => { app.audio.playTick(); app.rotation = (app.rotation + Math.PI / 4) % (Math.PI * 2); if (ghostObj) ghostObj.rotation.y = app.rotation; });
$("btn-snap").addEventListener("click", () => { app.audio.playTick(); app.snap = !app.snap; gridHelper.visible = app.mode === "build" && app.snap; updateToolButtons(); });
$("btn-undo").addEventListener("click", undoLast);
$("dock-search").addEventListener("input", (e) => { app.dockSearch = e.target.value; renderDockTabs(); renderDockItems(); });

// Save / Load JSON (v2 with biome, plotSize & terrain sculpt deltas, backward-compatible with v1!)
$("hud-save").addEventListener("click", () => {
  const payload = {
    version: 2,
    name: ESTATE_PRESETS[app.presetIndex].name,
    biome: terrain.biome,
    plotSize: app.plotSizeId,
    season: env.season,
    weather: env.weather,
    lighting: env.lighting,
    terrainDeltas: terrain.serialize(),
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
      career.clearAllScaffolds(scene);
      app.placed.forEach((p) => placedRoot.remove(p.obj));
      app.placed = [];
      app.undoStack = [];
      clearSelection(); exitStaging(false);
      app.plotSizeId = data.plotSize || "classic";
      terrain.rebuild(data.biome || "loire", app.plotSizeId, false);
      if (data.terrainDeltas) terrain.deserialize(data.terrainDeltas);
      env.setTerrain(terrain); sim.setTerrain(terrain); rebuildGridHelper();
      env.setState({ season: data.season || "spring", weather: data.weather || "none", lighting: data.lighting || "goldenHour" }, placedRoot);
      (data.items || []).forEach((it) => spawnItem(it.id, it.x, it.z, it.rot || 0, false, false));
      env.applyToObjects(placedRoot);
      syncSimulationWorld();
      syncHudLabels();
      refreshValuation(false);
    } catch { /* ignore invalid JSON */ }
  };
  reader.readAsText(file);
});

// Keyboard shortcuts
const MENU_ITEMS = ["btn-play", "btn-preset", "btn-plot-size", "btn-season", "btn-weather", "btn-light", "btn-audio"];
function updateMenuSelection() { MENU_ITEMS.forEach((id, i) => $(id).classList.toggle("is-selected", i === app.menuCursor)); }

window.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
  const k = e.key.toLowerCase();
  if (k === "m") { app.audio.toggleMusic(); syncMenuLabels(); syncHudLabels(); return; }
  if (k === "escape") {
    $("preset-drawer").classList.add("hidden");
    $("mobile-env-popover").classList.add("hidden");
    $("gpu-popover").classList.add("hidden");
    $("ai-render-modal").classList.add("hidden");
    $("career-drawer").classList.add("hidden");
    $("season-report-modal").classList.add("hidden");
    if (app.tool === "stage") exitStaging(true);
    if (app.tool === "terrain") exitTerrainMode();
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
    else if (k === "l") { renderPresetDrawer(); $("preset-drawer").classList.toggle("hidden"); }
    else if (e.key === "Enter") $(MENU_ITEMS[app.menuCursor]).click();
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const cur = MENU_ITEMS[app.menuCursor];
      if (cur === "btn-preset") loadPreset(app.presetIndex + dir);
      else if (cur === "btn-plot-size") cyclePlotSize(dir);
      else if (cur === "btn-season") stepSeason(dir, false);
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
    if (k === "t") { if (app.tool === "terrain") exitTerrainMode(); else enterTerrainMode(); }
    if (k === "v") { exitStaging(true); exitTerrainMode(); app.tool = "select"; updateToolButtons(); }
    if (k === "x") { exitStaging(true); exitTerrainMode(); app.tool = "bulldoze"; updateToolButtons(); }
    if (k === "i") { exitStaging(true); exitTerrainMode(); app.tool = "eyedrop"; updateToolButtons(); }
    if (k === "1") { exitStaging(true); exitTerrainMode(); app.tool = "place"; updateToolButtons(); rebuildDesktopGhost(); }
    if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); undoLast(); }
  }
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (app.mode === "menu" || app.mode === "loading") applyPresetCamera(ESTATE_PRESETS[app.presetIndex]);
});

// ---------------- ANIMATION LOOP ----------------
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  if (app.mode === "menu" && !controls._dragging && app.heroBaseTheta !== undefined) {
    controls._targetSpherical.theta = app.heroBaseTheta + Math.sin(elapsed * 0.22) * 0.42;
  }

  controls.update();
  env.update(dt);
  terrain.update(dt, elapsed);
  sim.update(dt, elapsed, app.placed, env.weather, app.selectedUid);

  if (ghostRing.visible) {
    const pulse = 1 + Math.sin(elapsed * 4.5) * 0.05;
    ghostRing.material.opacity = 0.72 + Math.sin(elapsed * 4.5) * 0.18;
    const bs = ghostRing.userData.baseScale || 1;
    ghostRing.scale.set(bs * pulse, bs * pulse, 1);
  }

  // Animated fountain jets
  for (const obj of placedRoot.children) {
    obj.traverse((c) => {
      if (c.userData?.fountainJet) c.scale.y = 0.88 + Math.sin(elapsed * 6.5) * 0.14;
    });
  }

  // Career Mode ticking: construction timers, continuous land appreciation, passive yield & live offers
  if (app.mode === "build" && career.isCareer) {
    const val = app.cachedValuation || refreshValuation(false);
    career.tick(dt, app.placed, val, terrain.biome, scene, {
      getEnv: () => env,
      onBuildComplete: (name) => {
        app.audio.playCoin();
        showCareerToast(`✓ Terminé : ${name}`, 2400);
        refreshValuation(true);
      },
      onOffer: showOfferCard,
    });
    app.moneyHudAcc += dt;
    if (app.moneyHudAcc >= 0.10) {
      app.moneyHudAcc = 0;
      updateLiveMoneyHud();
    }
    app.valuationAcc += dt;
    app.achAcc += dt;
    if (app.valuationAcc >= 1.0) {
      app.valuationAcc = 0;
      const checkAch = app.achAcc >= 5.0;
      if (checkAch) app.achAcc = 0;
      refreshValuation(checkAch);
    }
  }

  renderer.render(scene, camera);

  // Real-time GPU / Smartphone smoothness sampling
  if (app.mode === "build") {
    perfMon.sample(dt, (m) => {
      const dot = $("hud-gpu-dot");
      dot.className = `gpu-dot ${m.level}`;
      $("hud-gpu-val").textContent = `GPU ${m.score}%`;
      if (m.enteredDanger && !app.gpuWarnDismissed) {
        $("gpu-warning-toast").classList.remove("hidden");
      }
    });
  }
}

// ---------------- BOOT ----------------
initSlideDeck();
renderDockTabs();
const _reqPresetId = new URLSearchParams(window.location.search).get("preset");
const _startIdx = _reqPresetId ? ESTATE_PRESETS.findIndex((p) => p.id === _reqPresetId) : -1;
loadPreset(_startIdx >= 0 ? _startIdx : 0);
startLoadingSequence(2400);
animate();
