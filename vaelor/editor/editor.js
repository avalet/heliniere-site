/* Vaelor Map Studio — Reuses the exact Domaine 3D engine, 548+ elements, GLBs,
 * terrain sculptor, smart guides & auto-merge, configured on Vaelor's 480x480 MOBA arena.
 * Zero edits or duplicated assets from /domaine/.
 */
import * as THREE from "three";
import { OrbitControls } from "/domaine/js/controls.js?v=21";
import {
  BUILD_TABS,
  CATALOG_ITEMS,
  getCatalogById,
  getItemFootprint,
  getStructureFamily,
  getRecommendedStoneForBiome,
} from "/domaine/js/catalog500.js?v=23";
import { createAssetObject, createCornerSolderObject } from "/domaine/js/assetFactory.js?v=26";
import { setBlenderPostUpgradeHook } from "/domaine/js/blenderModels.js?v=26";
import {
  DomaineEnvironment,
  SEASON_LIST,
  LIGHT_LIST,
  SEASON_LABELS,
  WEATHER_LABELS,
  LIGHT_LABELS,
  getAllowedWeathers,
} from "/domaine/js/environment.js?v=25";
import { computeAllBuildingMerges, MERGEABLE_KINDS } from "/domaine/js/buildingMerge.js?v=21";
import { DomaineSmartGuides } from "/domaine/js/smartGuides.js?v=21";
import { getThumbUrl } from "/domaine/js/thumbs.js?v=26";
import { DomaineTerrain, PLOT_SIZES, GRASS_CUTS } from "/domaine/js/terrain.js?v=25";
import { MAP_CONFIG } from "/vaelor/js/config.js?v=16";
import { MEDIEVAL_ITEMS, MEDIEVAL_BY_ID, buildMedievalPropMesh } from "/vaelor/js/medievalProps.js?v=1";

const DRAFT_KEY = "vaelor_editor_draft_v1";
const $ = (id) => document.getElementById(id);
const isMobileUI = () => window.innerWidth <= 768 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

// Register Vaelor 480m x 480m plot spec in Domaine's shared PLOT_SIZES table
PLOT_SIZES.vaelor = {
  id: "vaelor",
  label: "Arène Vaelor (480 m)",
  shortLabel: "480 m",
  size: MAP_CONFIG.size,
  bounds: MAP_CONFIG.half - 6,
  gridSpan: 440,
  gridDivs: 110,
  maxCamDist: 460,
  landCost: 0,
};

// Same 21 ground/grass swatches as Domaine
const PAINT_SWATCHES = [
  { id: "anglaise", label: "✂️ Tondue court", color: "#668e44", cut: GRASS_CUTS.SHORT },
  { id: "bandes", label: "🏟️ Bandes", color: "#6c9648", cut: GRASS_CUTS.STRIPED },
  { id: "damier", label: "♟️ Damier", color: "#709a4b", cut: GRASS_CUTS.CHECKER },
  { id: "overgrown", label: "🌾 Herbe haute", color: "#66873d", cut: GRASS_CUTS.OVERGROWN },
  { id: "prairie", label: "🌼 Prairie sauvage", color: "#779546", cut: GRASS_CUTS.WILD },
  { id: "trefle", label: "☘️ Trèfle", color: "#5b8640", cut: GRASS_CUTS.SHORT },
  { id: "mousse", label: "🌿 Mousse", color: "#476e36", cut: GRASS_CUTS.SHORT },
  { id: "sec", label: "🏜️ Herbe sèche", color: "#9b995e", cut: GRASS_CUTS.DRY },
  { id: "loire_gr", label: "Gravier Loire", color: "#e7dfd0", cut: GRASS_CUTS.BARREN },
  { id: "versailles_gr", label: "Gravier crème", color: "#e4d5b7", cut: GRASS_CUTS.BARREN },
  { id: "rose_gr", label: "Gravier rose", color: "#dbbda9", cut: GRASS_CUTS.BARREN },
  { id: "granit_gr", label: "Gravier gris", color: "#a7abb0", cut: GRASS_CUTS.BARREN },
  { id: "ocre_gr", label: "Gravier ocre", color: "#cfa878", cut: GRASS_CUTS.BARREN },
  { id: "basalte_gr", label: "Basalte", color: "#4d5056", cut: GRASS_CUTS.BARREN },
  { id: "pouzzolane", label: "Pouzzolane", color: "#8f4b3e", cut: GRASS_CUTS.BARREN },
  { id: "sable", label: "Sable doré", color: "#d9c293", cut: GRASS_CUTS.BARREN },
  { id: "terre", label: "Terre potager", color: "#5c4532", cut: GRASS_CUTS.BARREN },
  { id: "paillis", label: "Paillis pin", color: "#6d4c37", cut: GRASS_CUTS.BARREN },
  { id: "paille", label: "Paille", color: "#c7ad69", cut: GRASS_CUTS.BARREN },
  { id: "battue", label: "Terre battue", color: "#b85c3b", cut: GRASS_CUTS.BARREN },
  { id: "erase", label: "⌫ Gomme", color: "__erase__", cut: GRASS_CUTS.DEFAULT },
];

// 8th custom Medieval props tab + 9th Vaelor MOBA anchor tab
const MEDIEVAL_TAB = { id: "medieval", label: "Médiéval", icon: "🏰" };
const VAELOR_TAB = { id: "vaelor", label: "Vaelor", icon: "⚔️" };
const ALL_TABS = [...BUILD_TABS, MEDIEVAL_TAB, VAELOR_TAB];

const VAELOR_ITEMS = [
  { id: "vaelor_tower_blue", tab: "vaelor", isVaelor: true, sub: "Tours", name: "Tour Bleue (Dawn)", icon: "🗼", swatch: "#2563eb", anchorType: "tower_blue", mirrorId: "vaelor_tower_red", radius: 3.1, height: 12 },
  { id: "vaelor_tower_red", tab: "vaelor", isVaelor: true, sub: "Tours", name: "Tour Rouge (Dusk)", icon: "🗼", swatch: "#dc2626", anchorType: "tower_red", mirrorId: "vaelor_tower_blue", radius: 3.1, height: 12 },
  { id: "vaelor_brush", tab: "vaelor", isVaelor: true, sub: "Jungle", name: "Buisson furtif", icon: "🌿", swatch: "#15803d", anchorType: "brush", radius: 6.6, height: 2.8 },
  { id: "vaelor_camp_boss", tab: "vaelor", isVaelor: true, sub: "Camps", name: "Ogre Géant (Rivière)", icon: "👹", swatch: "#0284c7", anchorType: "camp_boss", radius: 2.4, height: 5.5 },
  { id: "vaelor_camp_buff", tab: "vaelor", isVaelor: true, sub: "Camps", name: "Ogre Buff (Forêt)", icon: "🧌", swatch: "#d97706", anchorType: "camp_buff", radius: 2.0, height: 4.5 },
  { id: "vaelor_camp_minor", tab: "vaelor", isVaelor: true, sub: "Camps", name: "Camp Loup", icon: "🐺", swatch: "#475569", anchorType: "camp_minor", radius: 1.5, height: 2.6 },
  { id: "vaelor_shrine_heal", tab: "vaelor", isVaelor: true, sub: "Bonus", name: "Fruit de soin", icon: "💚", swatch: "#10b981", anchorType: "shrine_heal", radius: 2.8, height: 2.6 },
  { id: "vaelor_pad_speed", tab: "vaelor", isVaelor: true, sub: "Bonus", name: "Boost de vitesse", icon: "💨", swatch: "#06b6d4", anchorType: "pad_speed", radius: 3.2, height: 1.2 },
  { id: "vaelor_cloud_blue", tab: "vaelor", isVaelor: true, sub: "Portail", name: "Portail Bleu (Dawn)", icon: "🌀", swatch: "#38bdf8", anchorType: "cloud_blue", mirrorId: "vaelor_cloud_red", radius: 4.2, height: 6.2 },
  { id: "vaelor_cloud_red", tab: "vaelor", isVaelor: true, sub: "Portail", name: "Portail Rouge (Dusk)", icon: "🌀", swatch: "#f87171", anchorType: "cloud_red", mirrorId: "vaelor_cloud_blue", radius: 4.2, height: 6.2 },
  { id: "vaelor_cover_pier", tab: "vaelor", isVaelor: true, sub: "Couvert", name: "Pilier de couvert", icon: "🏛️", swatch: "#94a3b8", anchorType: "cover_pier", radius: 2.3, height: 4.8 },
];

const VAELOR_BY_ID = new Map(VAELOR_ITEMS.map((i) => [i.id, i]));
const ALL_COUNT = CATALOG_ITEMS.length + MEDIEVAL_ITEMS.length + VAELOR_ITEMS.length;

function getItemDef(id) {
  return VAELOR_BY_ID.get(id) || MEDIEVAL_BY_ID.get(id) || getCatalogById(id);
}

function buildVaelorAnchorMesh(def) {
  const g = new THREE.Group();
  const color = new THREE.Color(def.swatch);
  const t = def.anchorType;

  if (t === "tower_blue" || t === "tower_red") {
    const stone = new THREE.MeshStandardMaterial({ color: t === "tower_blue" ? 0xdbeafe : 0xfee2e2, roughness: 0.72 });
    const trim = new THREE.MeshStandardMaterial({ color: t === "tower_blue" ? 0x1d4ed8 : 0xb91c1c, roughness: 0.4 });
    const crys = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.5, 1.1, 8), stone);
    base.position.y = 0.55; g.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.5, 8.2, 8), stone);
    shaft.position.y = 5.0; shaft.castShadow = true; g.add(shaft);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 1.95, 1.4, 8), trim);
    crown.position.y = 9.4; g.add(crown);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), crys);
    gem.position.y = 11.8; g.add(gem);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(19.0, 19.5, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.14; g.add(ring);
  } else if (t === "brush") {
    const matA = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.88 });
    const matB = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85, transparent: true, opacity: 0.9 });
    const pad = new THREE.Mesh(new THREE.CircleGeometry(def.radius, 20), new THREE.MeshBasicMaterial({ color: 0x0f3f22, transparent: true, opacity: 0.5 }));
    pad.rotation.x = -Math.PI / 2; pad.position.y = 0.08; g.add(pad);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const d = i < 2 ? i * 1.4 : def.radius * 0.58;
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.9, 5), i % 2 === 0 ? matA : matB);
      c.position.set(Math.cos(a) * d, 1.35, Math.sin(a) * d); g.add(c);
    }
  } else if (t === "cloud_blue" || t === "cloud_red") {
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 4.3, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.14; g.add(ring);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.42, 8, 24), new THREE.MeshStandardMaterial({ color: 0xd9cfbc, roughness: 0.8 }));
    arch.position.y = 3.1; g.add(arch);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.55, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
    disc.position.y = 3.1; g.add(disc);
  } else if (t === "shrine_heal") {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.7, 0.7, 10), new THREE.MeshStandardMaterial({ color: 0x64748b }));
    basin.position.y = 0.35; g.add(basin);
    const mat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.8 });
    [0, 2.1, 4.2].forEach((a) => {
      const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), mat);
      o.position.set(Math.cos(a) * 1.1, 1.9, Math.sin(a) * 1.1); g.add(o);
    });
  } else if (t === "pad_speed") {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.35 }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.12; g.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.18, 6, 28), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.28; g.add(ring);
  } else if (t === "cover_pier") {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.3, 4.8, 8), new THREE.MeshStandardMaterial({ color: 0xb8ad98, roughness: 0.75 }));
    pier.position.y = 2.4; pier.castShadow = true; g.add(pier);
    const band = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.14, 6, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    band.rotation.x = Math.PI / 2; band.position.y = 3.2; g.add(band);
  } else {
    // Jungle / Boss / Minor camps
    const sc = t === "camp_boss" ? 1.5 : t === "camp_minor" ? 0.78 : 1.05;
    const mat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const glow = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.75 });
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 * sc, 0), mat);
    body.position.y = 2.0 * sc; body.castShadow = true; g.add(body);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.7 * sc, 0), glow);
    core.position.set(0, 2.1 * sc, -1.0 * sc); g.add(core);
  }
  return g;
}

function buildItemMesh(def, lighting, mergeFlags = null) {
  if (def.isVaelor) return buildVaelorAnchorMesh(def);
  if (def.isMedieval) return buildMedievalPropMesh(def);
  return createAssetObject(def, { lighting }, mergeFlags);
}

// ---------------- EDITOR STATE ----------------
const app = {
  tab: "structures",
  search: "",
  tool: "select", // select | place | stage | terrain | bulldoze | eyedrop
  sculptMode: "hill",
  brushShape: "round",
  brushSquares: 3,
  lastBrushPos: null,
  paintHex: "#668e44",
  paintLabel: "✂️ Tondue court",
  paintCut: GRASS_CUTS.SHORT,
  rockBarOpen: false,
  sculpting: false,
  sculptSnapshot: null,
  sculptTargetY: 0,
  mirror: true,
  guidesMode: 2, // 2 = Guides + Default Walls, 1 = Guides only, 0 = Hidden
  snap: true,
  autoMerge: true,
  autoAnchor: true,
  rotation: 0,
  scale: 1.0,
  selectedCatalogId: CATALOG_ITEMS[0].id,
  activeVariantFamily: null,
  familySelectedId: new Map(),
  placed: [],
  selectedUid: null,
  draggingGhost: false,
  stagePos: { x: 0, z: 0 },
  pointerDownPos: null,
  undoStack: [],
  uidCounter: 1,
  walkMode: false,
  walkKeys: new Set(),
  walkYaw: -Math.PI * 0.25,
  walkPitch: -0.05,
  walkPos: new THREE.Vector3(-198, 3.2, 198),
  walkDragId: null,
  walkLast: { x: 0, y: 0 },
  toastTimer: null,
};

// ---------------- THREE.JS SCENE ----------------
const canvas = $("game-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.5, 1150);
camera.position.set(0, 145, 195);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.bounds = 234;
controls.maxDistance = 460;

const terrain = new DomaineTerrain(scene, "loire", "vaelor");

let gridHelper = new THREE.GridHelper(440, 110, "#ffffff", "#ffffff");
gridHelper.material.opacity = 0.14;
gridHelper.material.transparent = true;
gridHelper.position.y = 0.1;
gridHelper.visible = false;
scene.add(gridHelper);

const env = new DomaineEnvironment(scene, renderer, terrain);
env.setTerrain(terrain);
env.setPlotSize("royal");
env.setState({ season: "spring", weather: "none", lighting: "goldenHour" }, null);
setBlenderPostUpgradeHook((g) => env.applyToObjects(g));

const smartGuides = new DomaineSmartGuides(scene);

const placedRoot = new THREE.Group();
scene.add(placedRoot);
const mergeConnectorsGroup = new THREE.Group();
scene.add(mergeConnectorsGroup);
const vaelorGuidesGroup = new THREE.Group();
scene.add(vaelorGuidesGroup);
const vaelorDefaultWallsGroup = new THREE.Group();
scene.add(vaelorDefaultWallsGroup);

let ghostObj = null;
const ghostRing = new THREE.Mesh(
  new THREE.RingGeometry(1.15, 1.48, 36),
  new THREE.MeshBasicMaterial({ color: "#f7d478", side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
);
ghostRing.rotation.x = -Math.PI / 2;
ghostRing.position.y = 0.14;
ghostRing.visible = false;
scene.add(ghostRing);

const selectRing = new THREE.Mesh(
  new THREE.RingGeometry(1.2, 1.55, 36),
  new THREE.MeshBasicMaterial({ color: "#7be082", side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
);
selectRing.rotation.x = -Math.PI / 2;
selectRing.position.y = 0.14;
selectRing.visible = false;
scene.add(selectRing);

const brushMat = new THREE.MeshBasicMaterial({ color: "#f2c14e", side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
const brushRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 44), brushMat);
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

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const terrainPointers = new Map();

// ---------------- PRE-PAINT VAELOR 480x480 BASE TERRAIN ----------------
function paintStrokeLine(ax, az, bx, bz, radius, hex, cut, mode = "paint") {
  const len = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(1, Math.ceil(len / (radius * 0.45)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = ax + (bx - ax) * t;
    const z = az + (bz - az) * t;
    terrain.sculpt(mode, x, z, radius, mode === "lake" ? 0.34 : 0.25, -0.9, {
      shape: "round",
      paintHex: hex,
      grassCut: cut,
    });
  }
}

function paintVaelorBaseTerrain() {
  // Shallow diagonal fantasy river
  paintStrokeLine(-228, -228, 228, 228, 12.5, "#155e75", GRASS_CUTS.BARREN, "lake");
  // 3 paved stone lanes
  Object.values(MAP_CONFIG.lanes).forEach((pts) => {
    for (let i = 1; i < pts.length; i++) {
      paintStrokeLine(pts[i - 1].x, pts[i - 1].z, pts[i].x, pts[i].z, 12.5, "#d4be94", GRASS_CUTS.BARREN, "paint");
    }
  });
  // Mid plaza
  terrain.sculpt("paint", 0, 0, 22, 1, 0, { shape: "round", paintHex: "#cbb68d", grassCut: GRASS_CUTS.BARREN });
  // Base courtyards
  terrain.sculpt("paint", MAP_CONFIG.blueBase.x, MAP_CONFIG.blueBase.z, 42, 1, 0, { shape: "square", paintHex: "#8b99ab", grassCut: GRASS_CUTS.BARREN });
  terrain.sculpt("paint", MAP_CONFIG.redBase.x, MAP_CONFIG.redBase.z, 42, 1, 0, { shape: "square", paintHex: "#8b99ab", grassCut: GRASS_CUTS.BARREN });
  // Jungle camp altar clearings
  MAP_CONFIG.golemCamps.forEach((c) => {
    terrain.sculpt("paint", c.x, c.z, c.isEpic ? 18 : 11, 1, 0, { shape: "round", paintHex: "#bfa882", grassCut: GRASS_CUTS.BARREN });
  });
}

// ---------------- VAELOR REFERENCE GUIDES & DEFAULT WALLS ----------------
function buildVaelorGuides() {
  vaelorGuidesGroup.clear();
  vaelorDefaultWallsGroup.clear();

  // Blue & Red Nexus landmarks
  [
    { p: MAP_CONFIG.blueBase, color: 0x38bdf8 },
    { p: MAP_CONFIG.redBase, color: 0xf87171 },
  ].forEach(({ p, color }) => {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(3.4, 0),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.75, transparent: true, opacity: 0.88 })
    );
    gem.position.set(p.x, 7.6, p.z);
    vaelorGuidesGroup.add(gem);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(19.5, 21.0, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.25, p.z);
    vaelorGuidesGroup.add(ring);
  });

  // 14 Default Tower Markers
  MAP_CONFIG.towers.forEach((t) => {
    const color = t.team === "blue" ? 0x38bdf8 : 0xf87171;
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 2.2, 9.5, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, wireframe: false })
    );
    cyl.position.set(t.x, 4.75, t.z);
    vaelorGuidesGroup.add(cyl);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(t.range - 0.5, t.range, 36),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.set(t.x, 0.2, t.z);
    vaelorGuidesGroup.add(ring);
  });

  // Cloud pads, Healing shrines, Speed pads, Camps
  MAP_CONFIG.cloudPads.forEach((c) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(3.2, 4.6, 24), new THREE.MeshBasicMaterial({ color: c.team === "blue" ? 0x7dd3fc : 0xfca5a5, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(c.x, 0.28, c.z); vaelorGuidesGroup.add(m);
  });
  MAP_CONFIG.healingShrines.forEach((s) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.72 }));
    m.position.set(s.x, 2.0, s.z); vaelorGuidesGroup.add(m);
  });
  MAP_CONFIG.speedPads.forEach((s) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.25, 6, 20), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.72 }));
    m.rotation.x = Math.PI / 2; m.position.set(s.x, 0.35, s.z); vaelorGuidesGroup.add(m);
  });
  MAP_CONFIG.golemCamps.forEach((c) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(c.isEpic ? 2.4 : c.isMinor ? 1.1 : 1.7, 8, 8), new THREE.MeshBasicMaterial({ color: c.color, transparent: true, opacity: 0.65 }));
    m.position.set(c.x, 2.0, c.z); vaelorGuidesGroup.add(m);
  });

  // Wireframe ghost boxes of Vaelor's default 22 cliffs + 8 citadel walls + 6 cover piers
  const ghostCliffMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.16, wireframe: false });
  const ghostWireMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true, transparent: true, opacity: 0.48 });
  [...MAP_CONFIG.obstacles, ...MAP_CONFIG.citadelWalls].forEach((b) => {
    const h = b.h || 14;
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, h, b.d), ghostCliffMat);
    m.position.set(b.x, h * 0.5, b.z);
    vaelorDefaultWallsGroup.add(m);
    const w = new THREE.Mesh(new THREE.BoxGeometry(b.w, h, b.d), ghostWireMat);
    w.position.set(b.x, h * 0.5, b.z);
    vaelorDefaultWallsGroup.add(w);
  });
  MAP_CONFIG.coverPiers.forEach((p) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, p.h, 8), ghostWireMat);
    m.position.set(p.x, p.h * 0.5, p.z);
    vaelorDefaultWallsGroup.add(m);
  });

  applyGuidesVisibility();
}

function applyGuidesVisibility() {
  vaelorGuidesGroup.visible = app.guidesMode >= 1;
  vaelorDefaultWallsGroup.visible = app.guidesMode >= 2;
  const label = app.guidesMode === 2 ? "Guides + Murs" : app.guidesMode === 1 ? "Guides seuls" : "Masqué";
  const btn = $("btn-guides");
  if (btn) btn.textContent = `🗺️ ${label}`;
  const mv = $("m-val-guides");
  if (mv) mv.textContent = label;
}

// ---------------- HELPERS & UI FEEDBACK ----------------
function showToast(msg, ms = 2800) {
  const el = $("career-toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => el.classList.add("hidden"), ms);
}

function syncGridVisibility() {
  const active = app.tool === "stage" || app.tool === "place" || app.draggingGhost;
  gridHelper.visible = app.snap && active && !app.walkMode;
}

function updateObjectCount() {
  $("hud-object-count").textContent = `${app.placed.length} élément${app.placed.length === 1 ? "" : "s"}`;
}

function sizeRingToObj(ring, obj) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  box.getSize(size);
  const rad = Math.max(1.3, Math.hypot(size.x, size.z) * 0.44);
  ring.scale.setScalar(rad / 1.35);
}

function snapCoord(v) {
  return app.snap ? Math.round(v / 2) * 2 : Math.round(v * 2) / 2;
}

function getHitGroundRaw(ev) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = terrain.mesh ? raycaster.intersectObject(terrain.mesh, false) : [];
  if (!hits.length) return null;
  const pt = hits[0].point;
  return {
    x: THREE.MathUtils.clamp(pt.x, -234, 234),
    y: pt.y,
    z: THREE.MathUtils.clamp(pt.z, -234, 234),
  };
}

function hitPlacedUid(ev) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(placedRoot.children, true);
  if (!hits.length) return null;
  return hits[0].object.userData?.ownerUid || null;
}

// ---------------- BUILDING AUTO-MERGE & CORNER SOLDER ----------------
function recomputeBuildingMerges() {
  const { flagsMap, connectors } = computeAllBuildingMerges(app.placed, getItemDef, app.autoMerge);
  for (const entry of app.placed) {
    const def = getItemDef(entry.id);
    if (!def || def.isVaelor || def.isMedieval || !MERGEABLE_KINDS.has(def.kind)) continue;
    const fl = flagsMap.get(entry.uid) || { left: false, right: false, front: false, back: false, skipCorners: [], sig: "none" };
    if (entry.mergeSig === fl.sig) continue;
    const prev = entry.obj;
    const newObj = createAssetObject(def, { lighting: env.lighting }, fl);
    newObj.position.set(entry.x, terrain.getHeight(entry.x, entry.z), entry.z);
    newObj.rotation.y = entry.rot;
    newObj.scale.setScalar(entry.scale || 1);
    newObj.userData.uid = entry.uid;
    newObj.traverse((c) => { if (c.isMesh) c.userData.ownerUid = entry.uid; });
    placedRoot.remove(prev);
    placedRoot.add(newObj);
    entry.obj = newObj;
    entry.mergeSig = fl.sig;
    env.applyToObjects(newObj);
  }
  while (mergeConnectorsGroup.children.length > 0) {
    mergeConnectorsGroup.remove(mergeConnectorsGroup.children.pop());
  }
  for (const desc of connectors) {
    const cObj = createCornerSolderObject(desc, { lighting: env.lighting });
    cObj.position.set(desc.x, terrain.getHeight(desc.x, desc.z), desc.z);
    mergeConnectorsGroup.add(cObj);
    env.applyToObjects(cObj);
  }
}

// ---------------- UNDO & AUTOSAVE ----------------
function pushUndo() {
  app.undoStack.push({
    items: app.placed.map((p) => ({ uid: p.uid, id: p.id, x: p.x, z: p.z, rot: p.rot, scale: p.scale || 1, mirrorUid: p.mirrorUid || null })),
    terrain: terrain.snapshotState(),
  });
  if (app.undoStack.length > 40) app.undoStack.shift();
}

function saveDraft() {
  try {
    const payload = serializeVaelorMap(true);
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

function clearPlacedObjects() {
  while (placedRoot.children.length > 0) placedRoot.remove(placedRoot.children.pop());
  while (mergeConnectorsGroup.children.length > 0) mergeConnectorsGroup.remove(mergeConnectorsGroup.children.pop());
  app.placed = [];
  app.selectedUid = null;
  selectRing.visible = false;
  $("select-action-bar").classList.add("hidden");
  updateObjectCount();
}

function addEntryRaw(data) {
  const def = getItemDef(data.id);
  if (!def) return null;
  const uid = data.uid || `ve-${app.uidCounter++}`;
  const scale = Number(data.scale) || 1;
  const obj = buildItemMesh(def, env.lighting);
  obj.position.set(data.x, terrain.getHeight(data.x, data.z), data.z);
  obj.rotation.y = data.rot || 0;
  obj.scale.setScalar(scale);
  obj.userData.uid = uid;
  obj.traverse((c) => { if (c.isMesh) c.userData.ownerUid = uid; });
  placedRoot.add(obj);
  if (!def.isVaelor) env.applyToObjects(obj);
  const entry = { uid, id: data.id, x: data.x, z: data.z, rot: data.rot || 0, scale, mirrorUid: data.mirrorUid || null, obj, mergeSig: null };
  app.placed.push(entry);
  return entry;
}

function placeWithMirror(id, x, z, rot, scale = 1.0) {
  pushUndo();
  const def = getItemDef(id);
  if (!def) return null;
  const main = addEntryRaw({ id, x, z, rot, scale });
  if (app.mirror && Math.hypot(x, z) > 3.5) {
    const mId = def.mirrorId || id;
    const mEntry = addEntryRaw({ id: mId, x: -x, z: -z, rot: rot + Math.PI, scale, mirrorUid: main.uid });
    main.mirrorUid = mEntry.uid;
  }
  recomputeBuildingMerges();
  updateObjectCount();
  saveDraft();
  return main;
}

function deleteByUid(uid) {
  const entry = app.placed.find((p) => p.uid === uid);
  if (!entry) return;
  pushUndo();
  const toRemove = new Set([uid]);
  if (app.mirror && entry.mirrorUid) toRemove.add(entry.mirrorUid);
  app.placed = app.placed.filter((p) => {
    if (toRemove.has(p.uid)) {
      placedRoot.remove(p.obj);
      return false;
    }
    return true;
  });
  if (toRemove.has(app.selectedUid)) {
    app.selectedUid = null;
    selectRing.visible = false;
    $("select-action-bar").classList.add("hidden");
  }
  recomputeBuildingMerges();
  updateObjectCount();
  saveDraft();
}

function doUndo() {
  if (!app.undoStack.length) {
    showToast("Rien à annuler");
    return;
  }
  const snap = app.undoStack.pop();
  clearPlacedObjects();
  terrain.restoreState(snap.terrain);
  snap.items.forEach((it) => addEntryRaw(it));
  recomputeBuildingMerges();
  updateObjectCount();
  saveDraft();
  showToast("Action annulée");
}

function reseatAllObjects() {
  for (const e of app.placed) {
    e.obj.position.y = terrain.getHeight(e.x, e.z);
  }
  for (const c of mergeConnectorsGroup.children) {
    c.position.y = terrain.getHeight(c.position.x, c.position.z);
  }
}

// ---------------- GHOST, STAGING & SELECTION ----------------
function updateToolButtons() {
  document.querySelectorAll(".tool-btn[data-tool]").forEach((b) => {
    b.classList.toggle("active", b.dataset.tool === app.tool);
  });
  $("terrain-action-bar").classList.toggle("hidden", app.tool !== "terrain");
  $("place-action-bar").classList.toggle("hidden", app.tool !== "stage");
  if (app.tool !== "terrain") {
    brushRing.visible = false;
    brushSquare.visible = false;
  }
  if (app.tool !== "place" && app.tool !== "stage") {
    if (ghostObj) ghostObj.visible = false;
    ghostRing.visible = false;
    smartGuides.clear();
    $("guide-pill").classList.add("hidden");
  }
  syncGridVisibility();
}

function rebuildGhost() {
  if (ghostObj) scene.remove(ghostObj);
  const def = getItemDef(app.selectedCatalogId);
  if (!def) return;
  ghostObj = buildItemMesh(def, env.lighting);
  ghostObj.scale.setScalar(app.scale);
  ghostObj.traverse((c) => {
    if (c.isMesh && c.material) {
      c.material = c.material.clone();
      c.material.transparent = true;
      c.material.opacity = 0.72;
    }
  });
  scene.add(ghostObj);
  sizeRingToObj(ghostRing, ghostObj);
  ghostObj.visible = app.tool === "place" || app.tool === "stage";
  ghostRing.visible = ghostObj.visible;
  positionGhost(app.stagePos.x, app.stagePos.z);
}

function positionGhost(rawX, rawZ) {
  if (!ghostObj) return;
  let x = snapCoord(rawX);
  let z = snapCoord(rawZ);
  const def = getItemDef(app.selectedCatalogId);
  if (app.autoAnchor && def && !def.isVaelor && !def.isMedieval) {
    const res = smartGuides.evaluateSnapAndGuides(def, x, z, app.rotation, app.placed, getItemDef, terrain, {
      autoAnchor: true,
      symmetry: true,
    });
    x = res.x; z = res.z;
    const gp = $("guide-pill");
    if (res.badgeText) { gp.textContent = res.badgeText; gp.classList.remove("hidden"); }
    else gp.classList.add("hidden");
  } else {
    smartGuides.clear();
    $("guide-pill").classList.add("hidden");
  }
  app.stagePos = { x, z };
  const y = terrain.getHeight(x, z);
  ghostObj.position.set(x, y, z);
  ghostObj.rotation.y = app.rotation;
  ghostObj.scale.setScalar(app.scale);
  ghostRing.position.set(x, y + 0.14, z);
}

function startStaging(catalogId, x = null, z = null) {
  app.selectedCatalogId = catalogId;
  app.tool = "stage";
  const def = getItemDef(catalogId);
  $("pab-name").textContent = `${def.name} (${app.scale.toFixed(1)}×)`;
  const fam = !def.isVaelor && !def.isMedieval ? getFamilyForCatalogId(catalogId) : null;
  $("pab-variants").classList.toggle("hidden", !fam);
  $("pab-merge").classList.toggle("hidden", !(!def.isVaelor && !def.isMedieval && MERGEABLE_KINDS.has(def.kind)));
  app.stagePos = { x: x ?? controls.target.x, z: z ?? controls.target.z };
  rebuildGhost();
  updateToolButtons();
}

function selectEntry(uid) {
  const entry = app.placed.find((p) => p.uid === uid);
  if (!entry) {
    app.selectedUid = null;
    selectRing.visible = false;
    $("select-action-bar").classList.add("hidden");
    return;
  }
  app.selectedUid = uid;
  const def = getItemDef(entry.id);
  $("sab-name").textContent = `${def ? def.name : entry.id} (${(entry.scale || 1).toFixed(1)}×)`;
  selectRing.position.set(entry.x, terrain.getHeight(entry.x, entry.z) + 0.14, entry.z);
  sizeRingToObj(selectRing, entry.obj);
  selectRing.visible = true;
  $("select-action-bar").classList.remove("hidden");
}

// ---------------- CATALOG DOCK, VARIANTS & PAINT BAR ----------------
function getFamilyForCatalogId(id) {
  const def = getCatalogById(id);
  if (!def || def.tab !== "structures") return null;
  const info = getStructureFamily(def);
  if (!info) return null;
  const variants = CATALOG_ITEMS.filter((it) => it.tab === "structures" && getStructureFamily(it)?.familyId === info.familyId);
  return variants.length > 1 ? { ...info, variants } : null;
}

function getResolvedFamilyChoice(fam) {
  const saved = app.familySelectedId.get(fam.familyId);
  if (saved && fam.variants.some((v) => v.id === saved)) return saved;
  const rec = getRecommendedStoneForBiome(terrain.biome);
  const match = fam.variants.find((v) => v.params?.stone === rec);
  return match ? match.id : fam.variants[0].id;
}

function renderVariantBar(containerEl, fam, activeId, onPick) {
  if (!containerEl) return;
  if (!fam || fam.variants.length <= 1) {
    containerEl.innerHTML = "";
    containerEl.classList.add("hidden");
    return;
  }
  containerEl.innerHTML = "";
  fam.variants.forEach((v) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "paint-chip" + (v.id === activeId ? " active" : "");
    b.innerHTML = `<i style="background:${v.swatch}"></i><span>${v.name.replace(fam.familyName, "").trim() || v.name}</span>`;
    b.addEventListener("click", () => onPick(v));
    containerEl.appendChild(b);
  });
  containerEl.classList.remove("hidden");
}

function renderTabs() {
  const tabsEl = $("dock-tabs");
  const qEl = $("quick-cat-bar");
  tabsEl.innerHTML = "";
  qEl.innerHTML = "";
  ALL_TABS.forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dock-tab" + (t.id === app.tab ? " active" : "");
    b.textContent = `${t.icon} ${t.label}`;
    b.addEventListener("click", () => {
      app.tab = t.id;
      app.activeVariantFamily = null;
      $("building-variant-bar").classList.add("hidden");
      if (app.tool === "terrain") { app.tool = "select"; updateToolButtons(); }
      renderTabs();
      renderDockItems();
    });
    tabsEl.appendChild(b);
  });
  const tb = document.createElement("button");
  tb.type = "button";
  tb.className = "dock-tab" + (app.tool === "terrain" ? " active" : "");
  tb.textContent = "⛰ Terrain";
  tb.addEventListener("click", () => {
    app.tool = "terrain";
    updateToolButtons();
    syncBrushCursor();
  });
  tabsEl.appendChild(tb);
}

function renderDockItems() {
  const grid = $("dock-items");
  grid.innerHTML = "";
  const q = app.search.trim().toLowerCase();
  const source = app.tab === "vaelor"
    ? VAELOR_ITEMS
    : app.tab === "medieval"
      ? MEDIEVAL_ITEMS
      : CATALOG_ITEMS.filter((it) => it.tab === app.tab);
  const filtered = q
    ? [...CATALOG_ITEMS, ...MEDIEVAL_ITEMS, ...VAELOR_ITEMS].filter((it) => it.name.toLowerCase().includes(q) || (it.sub || "").toLowerCase().includes(q))
    : source;

  $("dock-count").textContent = `${filtered.length} / ${ALL_COUNT}`;

  const seenFam = new Set();
  filtered.forEach((it) => {
    if (!q && !it.isVaelor && it.tab === "structures") {
      const fam = getStructureFamily(it);
      if (fam) {
        if (seenFam.has(fam.familyId)) return;
        seenFam.add(fam.familyId);
        const fullFam = getFamilyForCatalogId(it.id);
        const chosenId = fullFam ? getResolvedFamilyChoice(fullFam) : it.id;
        it = getCatalogById(chosenId) || it;
      }
    }

    const card = document.createElement("button");
    card.type = "button";
    card.className = "dock-card" + (it.id === app.selectedCatalogId ? " active" : "");
    if (it.isVaelor || it.isMedieval) {
      card.innerHTML = `<div class="vaelor-thumb" style="background:${it.swatch}"><span>${it.icon}</span><small>${it.sub}</small></div><span class="dc-name">${it.name}</span>`;
    } else {
      const url = getThumbUrl(it.id, env.season, env.weather);
      const img = url
        ? `<img src="${url}" alt="${it.name}" loading="lazy" />`
        : `<div class="dc-swatch" style="background:${it.swatch}"></div>`;
      card.innerHTML = `${img}<span class="dc-name">${it.name}</span>`;
    }
    card.addEventListener("click", () => {
      app.selectedCatalogId = it.id;
      const fam = !it.isVaelor && !it.isMedieval ? getFamilyForCatalogId(it.id) : null;
      if (fam) {
        renderVariantBar($("building-variant-bar"), fam, it.id, (chosen) => {
          app.familySelectedId.set(fam.familyId, chosen.id);
          startStaging(chosen.id, app.stagePos.x, app.stagePos.z);
          renderDockItems();
        });
      } else {
        $("building-variant-bar").classList.add("hidden");
      }
      if (isMobileUI()) {
        startStaging(it.id, controls.target.x, controls.target.z);
      } else {
        app.tool = "place";
        updateToolButtons();
        rebuildGhost();
      }
      renderDockItems();
    });
    grid.appendChild(card);
  });
}

function initTerrainBars() {
  const pb = $("terrain-paint-bar");
  pb.innerHTML = "";
  PAINT_SWATCHES.forEach((sw) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "paint-chip" + (sw.id === "anglaise" ? " active" : "");
    const bg = sw.color === "__erase__" ? "repeating-linear-gradient(45deg,#eee,#eee 4px,#bbb 4px,#bbb 8px)" : sw.color;
    b.innerHTML = `<i style="background:${bg}"></i><span>${sw.label}</span>`;
    b.addEventListener("click", () => {
      pb.querySelectorAll(".paint-chip").forEach((c) => c.classList.remove("active"));
      b.classList.add("active");
      app.paintHex = sw.color;
      app.paintLabel = sw.label;
      app.paintCut = sw.cut;
      syncBrushCursor();
    });
    pb.appendChild(b);
  });

  const rb = $("terrain-rock-bar");
  rb.innerHTML = "";
  CATALOG_ITEMS.filter((it) => /rocher|rock|boulder/i.test(it.name)).slice(0, 8).forEach((rock) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "paint-chip";
    b.innerHTML = `<i style="background:${rock.swatch}"></i><span>${rock.name}</span>`;
    b.addEventListener("click", () => startStaging(rock.id));
    rb.appendChild(b);
  });
}

function syncBrushCursor() {
  const r = app.brushSquares;
  brushRing.scale.set(r, r, 1);
  brushSquare.scale.set(r, r, 1);
  brushMat.color.set(app.sculptMode === "lake" ? "#38b8e0" : app.sculptMode === "paint" ? (app.paintHex === "__erase__" ? "#fff" : app.paintHex) : "#f2c14e");
  const shapeW = app.brushShape === "square" ? "Carrée" : "Ronde";
  $("tab-shape-ico").textContent = app.brushShape === "square" ? "□" : "◯";
  $("tab-shape-lbl").textContent = shapeW;
  $("tab-brush-slider").value = String(app.brushSquares);
  $("tab-brush-readout").textContent = `${app.brushSquares}² (${Math.round(app.brushSquares * 2)} m)`;
  $("tab-title").textContent = `Paysage • ${app.sculptMode} • Brosse ${shapeW} ${Math.round(app.brushSquares * 2)} m`;
  $("terrain-paint-bar").classList.toggle("hidden", app.sculptMode !== "paint");
  $("terrain-rock-bar").classList.toggle("hidden", !app.rockBarOpen);
}

function applySculptAt(raw) {
  const opts = { shape: app.brushShape, paintHex: app.paintHex, grassCut: app.paintCut };
  terrain.sculpt(app.sculptMode, raw.x, raw.z, app.brushSquares, 0.28, app.sculptTargetY, opts);
  if (app.mirror && Math.hypot(raw.x, raw.z) > 2) {
    terrain.sculpt(app.sculptMode, -raw.x, -raw.z, app.brushSquares, 0.28, app.sculptTargetY, opts);
  }
  if (app.sculptMode !== "paint") reseatAllObjects();
  const c = app.brushShape === "square" ? brushSquare : brushRing;
  brushRing.visible = false; brushSquare.visible = false;
  c.position.set(raw.x, terrain.getHeight(raw.x, raw.z) + 0.16, raw.z);
  c.visible = true;
}

// ---------------- EXPORT / IMPORT SHARE CODE ----------------
function serializeVaelorMap(includeTerrain = true) {
  const objects = [];
  const vaelorAnchors = [];
  app.placed.forEach((p) => {
    const def = getItemDef(p.id);
    const rec = {
      id: p.id,
      x: Math.round(p.x * 10) / 10,
      z: Math.round(p.z * 10) / 10,
      rot: Math.round(p.rot * 100) / 100,
      scale: Math.round((p.scale || 1) * 100) / 100,
    };
    if (def && def.isVaelor) {
      vaelorAnchors.push({ ...rec, anchorType: def.anchorType, radius: def.radius, height: def.height });
    } else {
      const fp = def && !def.isMedieval ? getItemFootprint(def) : { w: def?.w || 4, d: def?.d || 4 };
      objects.push({ ...rec, name: def?.name || p.id, kind: def?.kind || "", w: +(fp.w * rec.scale).toFixed(1), d: +(fp.d * rec.scale).toFixed(1) });
    }
  });
  const payload = {
    format: "vaelor-map-v1",
    mapSize: MAP_CONFIG.size,
    exportedAt: new Date().toISOString(),
    environment: { season: env.season, weather: env.weather, lighting: env.lighting },
    replaceDefaultObstacles: Boolean($("chk-replace-defaults")?.checked ?? true),
    objects,
    vaelorAnchors,
  };
  if (includeTerrain) {
    const full = terrain.serialize();
    const paintDelta = [];
    if (basePaintSnap) {
      for (let i = 0; i < terrain.paintAlpha.length; i++) {
        const k3 = i * 3;
        const a = Math.round(terrain.paintAlpha[i] * 100);
        const ba = Math.round(basePaintSnap.alpha[i] * 100);
        const gc = terrain.grassCut[i];
        const bgc = basePaintSnap.cut[i];
        const r = terrain.paintColors[k3];
        const g = terrain.paintColors[k3 + 1];
        const b = terrain.paintColors[k3 + 2];
        const br = basePaintSnap.colors[k3];
        const bg = basePaintSnap.colors[k3 + 1];
        const bb = basePaintSnap.colors[k3 + 2];
        if (a !== ba || gc !== bgc || r !== br || g !== bg || b !== bb) {
          paintDelta.push([i, a, r, g, b, gc]);
        }
      }
      payload.terrain = {
        segs: full.segs,
        deltas: full.deltas,
        paintMode: "delta",
        paint: paintDelta,
      };
    } else {
      payload.terrain = full;
    }
  }
  return payload;
}

function refreshShareModal() {
  const incTerr = Boolean($("chk-include-terrain").checked);
  const data = serializeVaelorMap(incTerr);
  const json = JSON.stringify(data);
  $("share-code-box").value = json;
  $("share-summary").textContent = `${data.objects.length} objets Domaine · ${data.vaelorAnchors.length} repères Vaelor · ${(json.length / 1024).toFixed(1)} Ko`;
  $("share-status").textContent = "";
  $("share-status").classList.remove("is-err");
}

function importVaelorMap(rawText) {
  const data = JSON.parse(rawText);
  if (!data || data.format !== "vaelor-map-v1") {
    throw new Error("Format invalide (attendu : vaelor-map-v1).");
  }
  pushUndo();
  clearPlacedObjects();
  if (data.terrain) {
    if (data.terrain.paintMode === "delta" || data.terrain.paintMode === "overlay") {
      terrain.rebuild("loire", "vaelor", false);
      paintVaelorBaseTerrain();
      const deltaList = Array.isArray(data.terrain.deltas) ? data.terrain.deltas : [];
      for (const pair of deltaList) {
        if (!Array.isArray(pair) || pair.length < 2) continue;
        const [idx, val] = pair;
        if (idx >= 0 && idx < terrain.sculptDeltas.length) terrain.sculptDeltas[idx] = val / 100;
      }
      const paintList = Array.isArray(data.terrain.paint) ? data.terrain.paint : [];
      for (const p of paintList) {
        if (!Array.isArray(p) || p.length < 5) continue;
        const [idx, a, r, g, b, gc] = p;
        if (idx >= 0 && idx < terrain.paintAlpha.length) {
          terrain.paintAlpha[idx] = Math.min(1, a / 100);
          const k3 = idx * 3;
          terrain.paintColors[k3] = r;
          terrain.paintColors[k3 + 1] = g;
          terrain.paintColors[k3 + 2] = b;
          if (typeof gc === "number") terrain.grassCut[idx] = gc;
        }
      }
      terrain.restoreDeltas(terrain.sculptDeltas);
    } else {
      terrain.deserialize(data.terrain);
    }
  }
  if (data.environment) {
    env.setState(data.environment, placedRoot);
    syncEnvLabels();
  }
  (data.objects || []).forEach((o) => addEntryRaw(o));
  (data.vaelorAnchors || []).forEach((a) => addEntryRaw(a));
  if (typeof data.replaceDefaultObstacles === "boolean") {
    $("chk-replace-defaults").checked = data.replaceDefaultObstacles;
  }
  recomputeBuildingMerges();
  updateObjectCount();
  saveDraft();
  return (data.objects?.length || 0) + (data.vaelorAnchors?.length || 0);
}

// ---------------- ENVIRONMENT LABELS ----------------
function syncEnvLabels() {
  const s = SEASON_LABELS[env.season] || env.season;
  const w = WEATHER_LABELS[env.weather] || env.weather;
  const l = LIGHT_LABELS[env.lighting] || env.lighting;
  $("hud-season").textContent = s; $("m-val-season").textContent = s;
  $("hud-weather").textContent = w; $("m-val-weather").textContent = w;
  $("hud-light").textContent = l; $("m-val-light").textContent = l;
}

function cycleEnv(kind) {
  if (kind === "season") {
    const next = SEASON_LIST[(SEASON_LIST.indexOf(env.season) + 1) % SEASON_LIST.length];
    const allowed = getAllowedWeathers(next);
    env.setState({ season: next, weather: allowed.includes(env.weather) ? env.weather : "none", lighting: env.lighting }, placedRoot);
  } else if (kind === "weather") {
    const allowed = getAllowedWeathers(env.season);
    const next = allowed[(allowed.indexOf(env.weather) + 1) % allowed.length];
    env.setState({ season: env.season, weather: next, lighting: env.lighting }, placedRoot);
  } else {
    const next = LIGHT_LIST[(LIGHT_LIST.indexOf(env.lighting) + 1) % LIGHT_LIST.length];
    env.setState({ season: env.season, weather: env.weather, lighting: next }, placedRoot);
  }
  syncEnvLabels();
  renderDockItems();
}

// ---------------- GROUND-LEVEL WALK PREVIEW ----------------
function toggleWalkView(force = null) {
  app.walkMode = force !== null ? force : !app.walkMode;
  controls.enabled = !app.walkMode;
  $("build-hud").classList.toggle("hidden", app.walkMode);
  $("btn-exit-walk").classList.toggle("hidden", !app.walkMode);
  if (app.walkMode) {
    app.walkPos.set(controls.target.x, terrain.getHeight(controls.target.x, controls.target.z) + 3.2, controls.target.z);
    app.walkYaw = -Math.PI * 0.25;
    app.walkPitch = -0.04;
    if (ghostObj) ghostObj.visible = false;
    ghostRing.visible = false;
    gridHelper.visible = false;
    showToast("Vue Sol : WASD pour marcher, glisser pour regarder");
  } else {
    camera.position.set(app.walkPos.x - 12, app.walkPos.y + 42, app.walkPos.z + 48);
    controls.target.set(app.walkPos.x, 0, app.walkPos.z);
    syncGridVisibility();
  }
}

// ---------------- POINTER & UI BINDINGS ----------------
function bindEvents() {
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Top bar toggles
  const toggleMirror = () => {
    app.mirror = !app.mirror;
    $("btn-mirror").classList.toggle("active", app.mirror);
    $("btn-mirror-rail").classList.toggle("active", app.mirror);
    showToast(app.mirror ? "🪞 Miroir MOBA ACTIVÉ (-x, -z)" : "Miroir MOBA désactivé");
  };
  $("btn-mirror").addEventListener("click", toggleMirror);
  $("btn-mirror-rail").addEventListener("click", toggleMirror);

  const cycleGuides = () => {
    app.guidesMode = (app.guidesMode + 2) % 3; // 2 -> 1 -> 0 -> 2
    applyGuidesVisibility();
  };
  $("btn-guides").addEventListener("click", cycleGuides);
  $("m-env-guides").addEventListener("click", cycleGuides);

  $("btn-walk-view").addEventListener("click", () => toggleWalkView(true));
  $("m-btn-walk").addEventListener("click", () => { $("mobile-env-popover").classList.add("hidden"); toggleWalkView(true); });
  $("btn-exit-walk").addEventListener("click", () => toggleWalkView(false));

  const openShare = () => {
    $("mobile-env-popover").classList.add("hidden");
    refreshShareModal();
    $("share-modal").classList.remove("hidden");
  };
  $("btn-share-code").addEventListener("click", openShare);
  $("btn-mobile-share").addEventListener("click", openShare);
  $("m-btn-share").addEventListener("click", openShare);
  $("btn-share-close").addEventListener("click", () => $("share-modal").classList.add("hidden"));
  $("share-backdrop").addEventListener("click", () => $("share-modal").classList.add("hidden"));
  $("chk-replace-defaults").addEventListener("change", refreshShareModal);
  $("chk-include-terrain").addEventListener("change", refreshShareModal);

  $("btn-copy-code").addEventListener("click", () => {
    const val = $("share-code-box").value;
    navigator.clipboard?.writeText(val).catch(() => {
      $("share-code-box").select();
      document.execCommand?.("copy");
    });
    $("share-status").classList.remove("is-err");
    $("share-status").textContent = "✓ Code copié ! Collez-le simplement dans le chat pour l'appliquer à Vaelor.";
  });
  $("btn-dl-code").addEventListener("click", () => {
    const blob = new Blob([$("share-code-box").value], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `vaelor-map-${Date.now()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    $("share-status").textContent = "✓ Fichier .json téléchargé.";
  });
  $("btn-import-code").addEventListener("click", () => {
    try {
      const count = importVaelorMap($("share-code-box").value);
      $("share-status").classList.remove("is-err");
      $("share-status").textContent = `✓ Carte importée (${count} éléments chargés) !`;
    } catch (err) {
      $("share-status").classList.add("is-err");
      $("share-status").textContent = `Erreur : ${err.message}`;
    }
  });

  // Reset Map
  const doReset = () => {
    if (!confirm("Effacer tous les éléments placés et réinitialiser le terrain de base Vaelor ?")) return;
    pushUndo();
    clearPlacedObjects();
    terrain.rebuild("loire", "vaelor", false);
    paintVaelorBaseTerrain();
    localStorage.removeItem(DRAFT_KEY);
    showToast("Carte réinitialisée");
  };
  $("btn-reset-map").addEventListener("click", doReset);
  $("m-btn-reset").addEventListener("click", () => { $("mobile-env-popover").classList.add("hidden"); doReset(); });

  // Environment buttons
  $("hud-season").addEventListener("click", () => cycleEnv("season"));
  $("m-env-season").addEventListener("click", () => cycleEnv("season"));
  $("hud-weather").addEventListener("click", () => cycleEnv("weather"));
  $("m-env-weather").addEventListener("click", () => cycleEnv("weather"));
  $("hud-light").addEventListener("click", () => cycleEnv("light"));
  $("m-env-light").addEventListener("click", () => cycleEnv("light"));
  $("btn-mobile-env").addEventListener("click", () => $("mobile-env-popover").classList.toggle("hidden"));

  // Tool Rail
  document.querySelectorAll(".tool-btn[data-tool]").forEach((b) => {
    b.addEventListener("click", () => {
      app.tool = b.dataset.tool;
      if (app.tool === "place") rebuildGhost();
      updateToolButtons();
      syncBrushCursor();
    });
  });
  $("btn-rotate").addEventListener("click", () => { app.rotation += Math.PI / 4; positionGhost(app.stagePos.x, app.stagePos.z); });
  $("btn-snap").addEventListener("click", () => { app.snap = !app.snap; $("btn-snap").classList.toggle("active", app.snap); $("pab-snap").classList.toggle("active", app.snap); syncGridVisibility(); });
  $("btn-merge-toggle").addEventListener("click", () => { app.autoMerge = !app.autoMerge; $("btn-merge-toggle").classList.toggle("active", app.autoMerge); $("pab-merge").classList.toggle("active", app.autoMerge); recomputeBuildingMerges(); });
  $("btn-anchor-toggle").addEventListener("click", () => { app.autoAnchor = !app.autoAnchor; $("btn-anchor-toggle").classList.toggle("active", app.autoAnchor); $("pab-anchor").classList.toggle("active", app.autoAnchor); });
  $("btn-undo").addEventListener("click", doUndo);
  $("hud-undo-top").addEventListener("click", doUndo);
  $("btn-mobile-undo").addEventListener("click", doUndo);
  $("tab-undo").addEventListener("click", doUndo);

  // Terrain bar controls
  $("tab-done").addEventListener("click", () => { app.tool = "select"; updateToolButtons(); renderTabs(); });
  $("tab-brush-shape").addEventListener("click", () => { app.brushShape = app.brushShape === "round" ? "square" : "round"; syncBrushCursor(); });
  $("tab-brush-dec").addEventListener("click", () => { app.brushSquares = Math.max(1, app.brushSquares - 1); syncBrushCursor(); });
  $("tab-brush-inc").addEventListener("click", () => { app.brushSquares = Math.min(16, app.brushSquares + 1); syncBrushCursor(); });
  $("tab-brush-slider").addEventListener("input", (e) => { app.brushSquares = Number(e.target.value); syncBrushCursor(); });
  $("tab-rock-toggle").addEventListener("click", () => { app.rockBarOpen = !app.rockBarOpen; syncBrushCursor(); });
  document.querySelectorAll("#terrain-action-bar [data-sculpt]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#terrain-action-bar [data-sculpt]").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      app.sculptMode = b.dataset.sculpt;
      syncBrushCursor();
    });
  });

  // Staging bar
  $("pab-rot-l").addEventListener("click", () => { app.rotation -= Math.PI / 4; positionGhost(app.stagePos.x, app.stagePos.z); });
  $("pab-rot-r").addEventListener("click", () => { app.rotation += Math.PI / 4; positionGhost(app.stagePos.x, app.stagePos.z); });
  $("pab-scale-dec").addEventListener("click", () => { app.scale = Math.max(0.5, +(app.scale - 0.15).toFixed(2)); $("pab-name").textContent = `${getItemDef(app.selectedCatalogId).name} (${app.scale.toFixed(1)}×)`; positionGhost(app.stagePos.x, app.stagePos.z); });
  $("pab-scale-inc").addEventListener("click", () => { app.scale = Math.min(3.0, +(app.scale + 0.15).toFixed(2)); $("pab-name").textContent = `${getItemDef(app.selectedCatalogId).name} (${app.scale.toFixed(1)}×)`; positionGhost(app.stagePos.x, app.stagePos.z); });
  $("pab-snap").addEventListener("click", () => $("btn-snap").click());
  $("pab-anchor").addEventListener("click", () => $("btn-anchor-toggle").click());
  $("pab-merge").addEventListener("click", () => $("btn-merge-toggle").click());
  $("pab-variants").addEventListener("click", () => {
    const fam = getFamilyForCatalogId(app.selectedCatalogId);
    if (fam) renderVariantBar($("pab-variant-bar"), fam, app.selectedCatalogId, (v) => startStaging(v.id, app.stagePos.x, app.stagePos.z));
  });
  $("pab-confirm").addEventListener("click", () => {
    placeWithMirror(app.selectedCatalogId, app.stagePos.x, app.stagePos.z, app.rotation, app.scale);
    showToast("Élément placé ✓");
  });
  $("pab-cancel").addEventListener("click", () => { app.tool = "select"; updateToolButtons(); });

  // Selected-object action bar
  $("sab-rotate").addEventListener("click", () => {
    const e = app.placed.find((p) => p.uid === app.selectedUid); if (!e) return;
    pushUndo(); e.rot += Math.PI / 4; e.obj.rotation.y = e.rot;
    if (app.mirror && e.mirrorUid) {
      const m = app.placed.find((p) => p.uid === e.mirrorUid);
      if (m) { m.rot = e.rot + Math.PI; m.obj.rotation.y = m.rot; }
    }
    recomputeBuildingMerges(); saveDraft();
  });
  const scaleSelected = (delta) => {
    const e = app.placed.find((p) => p.uid === app.selectedUid); if (!e) return;
    pushUndo(); e.scale = Math.max(0.5, Math.min(3.0, +(e.scale + delta).toFixed(2))); e.obj.scale.setScalar(e.scale);
    if (app.mirror && e.mirrorUid) {
      const m = app.placed.find((p) => p.uid === e.mirrorUid);
      if (m) { m.scale = e.scale; m.obj.scale.setScalar(m.scale); }
    }
    selectEntry(e.uid); saveDraft();
  };
  $("sab-scale-dec").addEventListener("click", () => scaleSelected(-0.2));
  $("sab-scale-inc").addEventListener("click", () => scaleSelected(0.2));
  $("sab-move").addEventListener("click", () => {
    const e = app.placed.find((p) => p.uid === app.selectedUid); if (!e) return;
    const { id, x, z, rot, scale } = e;
    deleteByUid(e.uid);
    app.rotation = rot; app.scale = scale;
    startStaging(id, x, z);
  });
  $("sab-clone").addEventListener("click", () => {
    const e = app.placed.find((p) => p.uid === app.selectedUid); if (!e) return;
    const created = placeWithMirror(e.id, e.x + 6, e.z + 6, e.rot, e.scale);
    if (created) selectEntry(created.uid);
  });
  $("sab-delete").addEventListener("click", () => { if (app.selectedUid) deleteByUid(app.selectedUid); });
  $("sab-close").addEventListener("click", () => selectEntry(null));

  // Dock search & collapse
  $("dock-search").addEventListener("input", (e) => { app.search = e.target.value; renderDockItems(); });
  $("btn-dock-toggle").addEventListener("click", () => $("build-dock").classList.toggle("is-collapsed"));

  // Canvas interactions (Orbit + Walk + Sculpt + Place + Select)
  renderer.domElement.addEventListener("pointerdown", (ev) => {
    $("mobile-env-popover").classList.add("hidden");
    if (app.walkMode) {
      app.walkDragId = ev.pointerId;
      app.walkLast = { x: ev.clientX, y: ev.clientY };
      return;
    }
    app.pointerDownPos = { x: ev.clientX, y: ev.clientY, btn: ev.button };
    if (app.tool === "terrain") {
      terrainPointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (terrainPointers.size >= 2) {
        if (app.sculpting && app.sculptSnapshot) { terrain.restoreState(app.sculptSnapshot); reseatAllObjects(); app.sculptSnapshot = null; }
        app.sculpting = false; controls.enabled = true; controls.syncExternalPointers(terrainPointers); return;
      }
      if (ev.button === 0) {
        const raw = getHitGroundRaw(ev);
        if (raw) {
          app.sculpting = true;
          app.sculptSnapshot = terrain.snapshotState();
          app.sculptTargetY = raw.y;
          controls.enabled = false; controls.cancelActiveDrag();
          applySculptAt(raw);
        }
      }
      return;
    }
    if (app.tool === "stage" && ghostObj && ghostObj.visible) {
      raycaster.setFromCamera({ x: ((ev.clientX / window.innerWidth) * 2 - 1), y: -((ev.clientY / window.innerHeight) * 2 - 1) }, camera);
      if (raycaster.intersectObject(ghostObj, true).length > 0) {
        app.draggingGhost = true;
        controls.enabled = false; controls.cancelActiveDrag();
      }
    }
  });

  window.addEventListener("pointermove", (ev) => {
    if (app.walkMode && ev.pointerId === app.walkDragId) {
      const dx = ev.clientX - app.walkLast.x;
      const dy = ev.clientY - app.walkLast.y;
      app.walkLast = { x: ev.clientX, y: ev.clientY };
      app.walkYaw -= dx * 0.0055;
      app.walkPitch = Math.max(-0.6, Math.min(0.55, app.walkPitch - dy * 0.0045));
      return;
    }
    if (app.tool === "terrain") {
      if (terrainPointers.has(ev.pointerId)) terrainPointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      const raw = getHitGroundRaw(ev);
      if (app.sculpting && raw) applySculptAt(raw);
      else if (raw) {
        const c = app.brushShape === "square" ? brushSquare : brushRing;
        brushRing.visible = false; brushSquare.visible = false;
        c.position.set(raw.x, raw.y + 0.16, raw.z); c.visible = true;
      }
      return;
    }
    if (app.tool === "place" || app.draggingGhost) {
      const raw = getHitGroundRaw(ev);
      if (raw) positionGhost(raw.x, raw.z);
    }
  });

  window.addEventListener("pointerup", (ev) => {
    if (ev.pointerId === app.walkDragId) { app.walkDragId = null; return; }
    if (app.tool === "terrain") {
      terrainPointers.delete(ev.pointerId);
      if (app.sculpting) {
        app.sculpting = false;
        if (app.sculptSnapshot) {
          app.undoStack.push({ items: app.placed.map((p) => ({ uid: p.uid, id: p.id, x: p.x, z: p.z, rot: p.rot, scale: p.scale || 1, mirrorUid: p.mirrorUid || null })), terrain: app.sculptSnapshot });
          app.sculptSnapshot = null;
        }
        saveDraft();
      }
      if (terrainPointers.size < 2) controls.enabled = true;
      return;
    }
    if (app.draggingGhost) { app.draggingGhost = false; controls.enabled = true; return; }
    if (!app.pointerDownPos) return;
    const dist = Math.hypot(ev.clientX - app.pointerDownPos.x, ev.clientY - app.pointerDownPos.y);
    const btn = app.pointerDownPos.btn;
    app.pointerDownPos = null;
    if (dist > 8 || btn !== 0 || ev.target !== renderer.domElement) return;

    if (app.tool === "place") {
      placeWithMirror(app.selectedCatalogId, app.stagePos.x, app.stagePos.z, app.rotation, app.scale);
    } else if (app.tool === "bulldoze") {
      const uid = hitPlacedUid(ev);
      if (uid) deleteByUid(uid);
    } else if (app.tool === "eyedrop") {
      const uid = hitPlacedUid(ev);
      const e = app.placed.find((p) => p.uid === uid);
      if (e) { app.selectedCatalogId = e.id; app.scale = e.scale || 1; app.tool = "place"; updateToolButtons(); rebuildGhost(); showToast("Élément pipetté"); }
    } else if (app.tool === "select") {
      selectEntry(hitPlacedUid(ev));
    }
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (ev) => {
    if (ev.target.tagName === "INPUT" || ev.target.tagName === "TEXTAREA") return;
    if (app.walkMode) { app.walkKeys.add(ev.code); if (ev.code === "Escape") toggleWalkView(false); return; }
    if ((ev.ctrlKey || ev.metaKey) && ev.code === "KeyZ") { ev.preventDefault(); doUndo(); return; }
    if (ev.code === "KeyR") { app.rotation += Math.PI / 4; positionGhost(app.stagePos.x, app.stagePos.z); }
    else if (ev.code === "KeyV") { app.tool = "select"; updateToolButtons(); }
    else if (ev.code === "KeyT") { app.tool = "terrain"; updateToolButtons(); syncBrushCursor(); }
    else if (ev.code === "KeyX") { app.tool = "bulldoze"; updateToolButtons(); }
    else if (ev.code === "KeyG") $("btn-snap").click();
    else if (ev.code === "Digit1") { app.tool = "place"; updateToolButtons(); rebuildGhost(); }
  });
  window.addEventListener("keyup", (ev) => app.walkKeys.delete(ev.code));
}

// ---------------- BOOT & RENDER LOOP ----------------
paintVaelorBaseTerrain();
const basePaintSnap = {
  alpha: terrain.paintAlpha.slice(),
  colors: terrain.paintColors.slice(),
  cut: terrain.grassCut.slice(),
};
buildVaelorGuides();
renderTabs();
renderDockItems();
initTerrainBars();
syncBrushCursor();
syncEnvLabels();
bindEvents();

// Auto-restore draft if present, otherwise preload live Vaelor custom map
try {
  const saved = localStorage.getItem(DRAFT_KEY);
  if (saved) {
    importVaelorMap(saved);
    showToast(`Brouillon restauré (${app.placed.length} éléments)`);
  } else {
    fetch("/vaelor/data/custom-map.json?v=6")
      .then((res) => (res.ok ? res.text() : null))
      .then((txt) => {
        if (!txt || localStorage.getItem(DRAFT_KEY)) return;
        const count = importVaelorMap(txt);
        showToast(`Carte Vaelor chargée (${count} éléments)`);
      })
      .catch(() => {});
  }
} catch {
  // start fresh
}

let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
  lastT = now;

  if (app.walkMode) {
    const spd = app.walkKeys.has("ShiftLeft") ? 18 : 9;
    const fx = -Math.sin(app.walkYaw), fz = -Math.cos(app.walkYaw);
    const rx = Math.cos(app.walkYaw), rz = -Math.sin(app.walkYaw);
    if (app.walkKeys.has("KeyW") || app.walkKeys.has("ArrowUp")) { app.walkPos.x += fx * spd * dt; app.walkPos.z += fz * spd * dt; }
    if (app.walkKeys.has("KeyS") || app.walkKeys.has("ArrowDown")) { app.walkPos.x -= fx * spd * dt; app.walkPos.z -= fz * spd * dt; }
    if (app.walkKeys.has("KeyA") || app.walkKeys.has("ArrowLeft")) { app.walkPos.x -= rx * spd * dt; app.walkPos.z -= rz * spd * dt; }
    if (app.walkKeys.has("KeyD") || app.walkKeys.has("ArrowRight")) { app.walkPos.x += rx * spd * dt; app.walkPos.z += rz * spd * dt; }
    app.walkPos.x = THREE.MathUtils.clamp(app.walkPos.x, -234, 234);
    app.walkPos.z = THREE.MathUtils.clamp(app.walkPos.z, -234, 234);
    app.walkPos.y = terrain.getHeight(app.walkPos.x, app.walkPos.z) + 3.2;
    camera.position.copy(app.walkPos);
    camera.lookAt(
      app.walkPos.x + fx * 20,
      app.walkPos.y + Math.sin(app.walkPitch) * 20,
      app.walkPos.z + fz * 20
    );
  } else {
    controls.update();
  }

  terrain.update(dt, now * 0.001);
  env.update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

window.__VAELOR_EDITOR__ = {
  getSummary: () => ({ objects: app.placed.length, mirror: app.mirror, guidesMode: app.guidesMode, tool: app.tool, tab: app.tab }),
  exportJson: (incTerrain = false) => JSON.stringify(serializeVaelorMap(incTerrain)),
  importJson: (txt) => importVaelorMap(txt),
};
