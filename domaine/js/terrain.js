/* Domaine — Sculptable 3D Terrain, Multi-Cut GPU-Instanced Grass, Plot Sizes, 8 French Biomes & Living Backdrops (v23) */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { getGroundPBR, getWaterBumpTexture } from "./textures.js?v=14";

export const GRASS_CUTS = {
  DEFAULT: 0,
  SHORT: 1,       // Tondue court (velvety low lawn, clears tall 3D tufts)
  STRIPED: 2,     // Bandes tondues (alternating mowed 3m stripes, clears tall tufts)
  CHECKER: 3,     // Damier tondu (alternating 3m×3m mowed squares, clears tall tufts)
  OVERGROWN: 4,   // Herbe haute non tondue (spawns instanced 3D overgrown clumps ~0.48m)
  WILD: 5,        // Prairie sauvage haute (spawns instanced 3D wild meadow + wildflowers ~0.78m)
  DRY: 6,         // Herbe sèche Provence (spawns sparse dry bunchgrass ~0.36m)
  BARREN: 7,      // Gravel / dirt / sand / mulch / clay (clears all 3D grass tufts)
};

const GRASS_GLB_URLS = {
  [GRASS_CUTS.OVERGROWN]: "./assets/models/grass_tuft_overgrown.glb?v=23",
  [GRASS_CUTS.WILD]: "./assets/models/grass_tuft_wild.glb?v=23",
  [GRASS_CUTS.DRY]: "./assets/models/grass_tuft_dry.glb?v=23",
};

const grassLoader = new GLTFLoader();
const grassProtoCache = new Map();
const grassLoading = new Set();

function makeFallbackGrassProto(cutId) {
  const geo = new THREE.BufferGeometry();
  const h = cutId === GRASS_CUTS.WILD ? 0.68 : (cutId === GRASS_CUTS.OVERGROWN ? 0.44 : 0.30);
  const w = 0.28;
  const verts = new Float32Array([
    -w, 0, 0,   w, 0, 0,   0, h, 0,
     0, 0, -w,  0, 0, w,   0, h, 0,
    -w * 0.7, 0, -w * 0.7,  w * 0.7, 0, w * 0.7,  0, h * 0.9, 0,
  ]);
  geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  const colorHex = cutId === GRASS_CUTS.DRY ? "#9f9756" : (cutId === GRASS_CUTS.WILD ? "#6d8f3c" : "#5e8034");
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.80, side: THREE.DoubleSide });
  return [{ geometry: geo, material: mat, baseColor: new THREE.Color(colorHex), isFlower: false }];
}

function ensureGrassProtoLoaded(cutId, onReady) {
  if (grassProtoCache.has(cutId) || grassLoading.has(cutId)) return;
  const url = GRASS_GLB_URLS[cutId];
  if (!url) return;
  grassLoading.add(cutId);
  grassLoader.load(
    url,
    (gltf) => {
      grassLoading.delete(cutId);
      const parts = [];
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((ch) => {
        if (!ch.isMesh || !ch.geometry) return;
        const g = ch.geometry.clone();
        g.applyMatrix4(ch.matrixWorld);
        const origMat = ch.material;
        const mName = origMat?.name || "";
        const baseColor = origMat?.color ? origMat.color.clone() : new THREE.Color("#6a8c3c");
        const mat = new THREE.MeshStandardMaterial({
          color: baseColor.clone(),
          roughness: origMat?.roughness ?? 0.78,
          side: THREE.DoubleSide,
        });
        const isFlower = /Wildflower/i.test(mName);
        parts.push({ geometry: g, material: mat, baseColor, isFlower });
      });
      if (parts.length) {
        grassProtoCache.set(cutId, parts);
        onReady?.();
      }
    },
    undefined,
    () => {
      grassLoading.delete(cutId);
    }
  );
}

export const PLOT_SIZES = {
  classic: { id: "classic", label: "Classique (160 m)", shortLabel: "160 m", size: 160, bounds: 68, gridSpan: 120, gridDivs: 60, maxCamDist: 145, landCost: 145000 },
  grand: { id: "grand", label: "Grand Parc (260 m)", shortLabel: "260 m", size: 260, bounds: 116, gridSpan: 220, gridDivs: 110, maxCamDist: 235, landCost: 260000 },
  royal: { id: "royal", label: "Domaine Royal (380 m)", shortLabel: "380 m", size: 380, bounds: 172, gridSpan: 320, gridDivs: 160, maxCamDist: 335, landCost: 520000 },
};

export const PLOT_SIZE_LIST = ["classic", "grand", "royal"];

export const BIOMES = {
  loire: { id: "loire", name: "Vallée de la Loire", prestige: 1.35, landMult: 1.25, appreciationRate: 0.0022, waterColor: "#3a7688" },
  mayenne: { id: "mayenne", name: "Bocage de Mayenne", prestige: 1.12, landMult: 0.92, appreciationRate: 0.0016, waterColor: "#396e68" },
  provence: { id: "provence", name: "Coteaux de Provence", prestige: 1.45, landMult: 1.38, appreciationRate: 0.0025, waterColor: "#3b92a8" },
  normandy_beach: { id: "normandy_beach", name: "Côte de Normandie (Plage)", prestige: 1.44, landMult: 1.48, appreciationRate: 0.0026, waterColor: "#2f7894" },
  bordeaux_valley: { id: "bordeaux_valley", name: "Vallée de Bordeaux", prestige: 1.38, landMult: 1.28, appreciationRate: 0.0022, waterColor: "#3b7684" },
  alps_mountain: { id: "alps_mountain", name: "Sommet des Alpes", prestige: 1.52, landMult: 1.58, appreciationRate: 0.0027, waterColor: "#368ea4" },
  ruisseau_meadow: { id: "ruisseau_meadow", name: "Prairie au Ruisseau", prestige: 1.18, landMult: 0.88, appreciationRate: 0.0018, waterColor: "#3d8696" },
  massif_central: { id: "massif_central", name: "Forêt du Massif Central", prestige: 1.16, landMult: 0.95, appreciationRate: 0.0017, waterColor: "#346468" },
};

const SEGS = 160;
const WATER_Y = -0.35;

export function ruisseauCenterZ(x) {
  return Math.sin(x * 0.045) * 10 - 12;
}

function seededRand(seed) {
  let s = (Math.abs(Math.floor(seed)) || 1) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0 || 1e-6)));
  return t * t * (3 - 2 * t);
}

function computeBiomeBaseHeight(x, z, biome, size) {
  const half = size * 0.5;
  const dist = Math.hypot(x, z);
  const rNorm = dist / half;
  const ang = Math.atan2(z, x);

  switch (biome) {
    case "normandy_beach": {
      // Flat green coastal meadow across south/center; slopes into sandy beach & Channel surf north
      const shoreLine = -size * 0.24;
      let h = 0;
      if (z < shoreLine) {
        const t = smoothstep(shoreLine, shoreLine - size * 0.20, z);
        h = -2.35 * t;
      }
      // Subtle flank dunes
      const flank = smoothstep(size * 0.22, size * 0.44, Math.abs(x));
      if (z < -size * 0.14 && z > -size * 0.34) {
        h += flank * (1.2 + 0.5 * Math.sin(x * 0.11));
      }
      // Gentle inland rise near south border
      if (z > size * 0.34) {
        h += smoothstep(size * 0.34, size * 0.5, z) * 2.4;
      }
      return h;
    }
    case "bordeaux_valley": {
      const slope = smoothstep(0.36, 0.96, rNorm);
      const ridge = 4.6 + Math.sin(ang * 4 + 0.8) * 1.4 + Math.cos(x * 0.05) * 0.7;
      return slope * ridge * (0.75 + 0.25 * Math.sin(z * 0.04));
    }
    case "alps_mountain": {
      const slope = smoothstep(0.34, 0.98, rNorm);
      const ridge = 9.5 + Math.sin(ang * 5 - 0.5) * 2.8 + Math.cos(ang * 11 + 0.3) * 1.4;
      return slope * ridge;
    }
    case "ruisseau_meadow": {
      // Sinuous brook cutting cleanly across the meadow below WATER_Y (-0.35 m)
      const cz = ruisseauCenterZ(x);
      const dCreek = Math.abs(z - cz);
      let h = 0;
      if (dCreek < 5.6) {
        const t = 1 - smoothstep(1.2, 5.6, dCreek);
        h = -1.2 * t;
      }
      // Very gentle outer meadow banks
      const edge = smoothstep(0.76, 1.0, rNorm);
      h += edge * 1.4;
      return h;
    }
    case "massif_central": {
      const slope = smoothstep(0.38, 0.98, rNorm);
      const mound = 5.4 + Math.sin(ang * 6 + 0.2) * 1.8 + Math.cos(ang * 3 - 0.6) * 1.3;
      return slope * mound;
    }
    default: {
      // Loire, Mayenne, Provence: level buildable core, very soft perimeter roll
      const edge = smoothstep(0.78, 1.0, rNorm);
      return edge * (1.2 + Math.sin(ang * 4) * 0.45);
    }
  }
}

export class DomaineTerrain {
  constructor(scene, initialBiome = "loire", initialPlotSize = "classic") {
    this.scene = scene;
    this.biome = BIOMES[initialBiome] ? initialBiome : "loire";
    this.plotSizeId = PLOT_SIZES[initialPlotSize] ? initialPlotSize : "classic";
    this.season = "spring";
    this.weather = "none";
    this.lighting = "goldenHour";

    this.waterBump = getWaterBumpTexture();
    this.mesh = null;
    this.waterPlane = null;
    this.foamStrip = null;
    this.backdropGroup = new THREE.Group();
    this.scene.add(this.backdropGroup);
    this.grassGroup = new THREE.Group();
    this.grassGroup.name = "estate-grass-cuts";
    this.scene.add(this.grassGroup);
    this.liteMode = false;

    this.bgAnimals = [];
    this.baseHeights = new Float32Array((SEGS + 1) * (SEGS + 1));
    this.sculptDeltas = new Float32Array((SEGS + 1) * (SEGS + 1));
    this.paintAlpha = new Float32Array((SEGS + 1) * (SEGS + 1));
    this.paintColors = new Uint8Array((SEGS + 1) * (SEGS + 1) * 3);
    this.grassCut = new Uint8Array((SEGS + 1) * (SEGS + 1));
    this._colorCache = {
      grass: new THREE.Color("#6c9149"),
      grassAlt: new THREE.Color("#5d813f"),
      sand: new THREE.Color("#dfd0a8"),
      bed: new THREE.Color("#3a3a2f"),
      rock: new THREE.Color("#7f8286"),
      snow: new THREE.Color("#eef3f7"),
      paint: new THREE.Color("#6b9248"),
      tmp: new THREE.Color(),
    };
    this._backdropMats = { hills: null, trees: null, peaks: null, snow: null, cliff: null, vines: null };

    this.rebuild(this.biome, this.plotSizeId);
  }

  get plotSpec() { return PLOT_SIZES[this.plotSizeId]; }
  get size() { return this.plotSpec.size; }
  get bounds() { return this.plotSpec.bounds; }
  get maxCamDist() { return this.plotSpec.maxCamDist; }

  rebuild(biome = this.biome, plotSizeId = this.plotSizeId, preserveDeltas = false) {
    this.biome = BIOMES[biome] ? biome : "loire";
    this.plotSizeId = PLOT_SIZES[plotSizeId] ? plotSizeId : "classic";
    const size = this.size;
    const oldDeltas = preserveDeltas ? this.sculptDeltas.slice() : null;
    const oldPaintAlpha = preserveDeltas ? this.paintAlpha.slice() : null;
    const oldPaintColors = preserveDeltas ? this.paintColors.slice() : null;
    const oldGrassCut = preserveDeltas ? this.grassCut.slice() : null;

    // Clean old mesh & water
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
    }
    if (this.waterPlane) {
      this.scene.remove(this.waterPlane);
      this.waterPlane.geometry.dispose();
      this.waterPlane.material.dispose();
    }
    if (this.foamStrip) {
      this.scene.remove(this.foamStrip);
      this.foamStrip.geometry.dispose();
      this.foamStrip.material.dispose();
      this.foamStrip = null;
    }

    // Build subdivided heightfield plane
    const geo = new THREE.PlaneGeometry(size, size, SEGS, SEGS);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const count = pos.count;
    this.baseHeights = new Float32Array(count);
    this.sculptDeltas = oldDeltas && oldDeltas.length === count ? oldDeltas : new Float32Array(count);
    this.paintAlpha = oldPaintAlpha && oldPaintAlpha.length === count ? oldPaintAlpha : new Float32Array(count);
    this.paintColors = oldPaintColors && oldPaintColors.length === count * 3 ? oldPaintColors : new Uint8Array(count * 3);
    this.grassCut = oldGrassCut && oldGrassCut.length === count ? oldGrassCut : new Uint8Array(count);

    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const bh = computeBiomeBaseHeight(x, z, this.biome, size);
      this.baseHeights[i] = bh;
      pos.setY(i, Math.max(-4.2, Math.min(14.0, bh + this.sculptDeltas[i])));
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const gp = getGroundPBR("grass", "#e6ecd8", "#d2dfc0", 3, [Math.round(size / 7), Math.round(size / 7)]);
    const mat = new THREE.MeshStandardMaterial({
      map: gp.map,
      bumpMap: gp.bumpMap,
      bumpScale: 0.14,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.receiveShadow = true;
    this.mesh.name = "estate-terrain";
    this.scene.add(this.mesh);

    // Dynamic shared water table plane (reveals animated water in lakes, holes, ruisseau & ocean!)
    const wSpan = this.biome === "normandy_beach" ? size * 2.4 : size * 1.16;
    const wGeo = new THREE.PlaneGeometry(wSpan, wSpan, 1, 1);
    const biomeSpec = BIOMES[this.biome];
    const wMat = new THREE.MeshPhysicalMaterial({
      color: biomeSpec.waterColor,
      bumpMap: this.waterBump,
      bumpScale: 0.12,
      roughness: 0.1,
      metalness: 0.18,
      reflectivity: 1.0,
      envMapIntensity: 1.65,
      transparent: true,
      opacity: 0.9,
    });
    this.waterPlane = new THREE.Mesh(wGeo, wMat);
    this.waterPlane.rotation.x = -Math.PI / 2;
    this.waterPlane.position.y = WATER_Y;
    this.waterPlane.position.z = this.biome === "normandy_beach" ? -size * 0.52 : 0;
    this.waterPlane.receiveShadow = true;
    this.scene.add(this.waterPlane);

    // Animated Normandy seafoam surf line
    if (this.biome === "normandy_beach") {
      const fGeo = new THREE.PlaneGeometry(size * 1.5, 4.2, 32, 1);
      const fMat = new THREE.MeshBasicMaterial({ color: "#f2fafd", transparent: true, opacity: 0.56 });
      this.foamStrip = new THREE.Mesh(fGeo, fMat);
      this.foamStrip.rotation.x = -Math.PI / 2;
      this.foamStrip.position.set(0, WATER_Y + 0.04, -size * 0.285);
      this.scene.add(this.foamStrip);
    }

    this._buildExtendedBackdrop();
    this._recolorAllVertices();
    this._rebuildGrassInstances();
  }

  setLiteMode(on) {
    this.liteMode = Boolean(on);
    this._rebuildGrassInstances();
  }

  _clearBackdrop() {
    while (this.backdropGroup.children.length > 0) {
      const ch = this.backdropGroup.children.pop();
      ch.traverse?.((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material && o.material !== this.waterPlane?.material) {
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
    }
    this.bgAnimals = [];
    this._backdropMats = { hills: null, trees: null, peaks: null, snow: null, cliff: null, vines: null };
  }

  _buildExtendedBackdrop() {
    this._clearBackdrop();
    const size = this.size;
    const half = size * 0.5;
    const rnd = seededRand(this.biome.length * 131 + size);

    const hillMat = new THREE.MeshStandardMaterial({ color: "#5d7746", roughness: 0.96 });
    const treeMat = new THREE.MeshStandardMaterial({ color: "#3b5934", roughness: 0.96 });
    const peakMat = new THREE.MeshStandardMaterial({ color: "#767c84", roughness: 0.94, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: "#f2f6fa", roughness: 0.78, flatShading: true });
    const cliffMat = new THREE.MeshStandardMaterial({ color: "#e6e0d2", roughness: 0.92, flatShading: true });
    const vineMat = new THREE.MeshStandardMaterial({ color: "#4c6c31", roughness: 0.94 });
    this._backdropMats = { hills: hillMat, trees: treeMat, peaks: peakMat, snow: snowMat, cliff: cliffMat, vines: vineMat };

    // Outer rolling countryside ring (skip north ocean sector on Normandy Beach!)
    const ringOuter = half * 2.4;
    const ringInner = half * 0.96;
    const ringGeo = new THREE.RingGeometry(ringInner, ringOuter, 72, 6);
    ringGeo.rotateX(-Math.PI / 2);
    const pos = ringGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const t = smoothstep(ringInner, ringOuter, dist);
      const ang = Math.atan2(z, x);
      let y = Math.pow(t, 1.28) * (14 + Math.sin(ang * 5 + 0.4) * 6 + Math.cos(ang * 9) * 3) - 0.15;
      if (this.biome === "normandy_beach" && z < -half * 0.36) {
        y = -6.0; // Open sea toward English Channel
      } else if (this.biome === "alps_mountain") {
        y = Math.pow(t, 1.15) * (34 + Math.sin(ang * 6) * 14 + Math.cos(ang * 11) * 7) + 1.5;
      } else if (this.biome === "massif_central") {
        y = Math.pow(t, 1.2) * (24 + Math.sin(ang * 4 + 1.1) * 9) + 0.5;
      } else if (this.biome === "bordeaux_valley") {
        y = Math.pow(t, 1.32) * (18 + Math.sin(ang * 4) * 5) + 0.4;
      }
      pos.setY(i, y);
    }
    ringGeo.computeVertexNormals();
    this.backdropGroup.add(new THREE.Mesh(ringGeo, hillMat));

    // Biome-specific signature distant landmarks!
    if (this.biome === "normandy_beach") {
      // Iconic white chalk Étretat-style flanking sea cliffs!
      for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const cw = 26 + k * 8;
          const ch = 16 + (k === 1 ? 8 : 2);
          const cg = new THREE.BoxGeometry(cw, ch, 22 + k * 6, 3, 2, 2);
          const cp = cg.attributes.position;
          for (let v = 0; v < cp.count; v++) {
            const vx = cp.getX(v), vy = cp.getY(v);
            if (vy > 0) cp.setX(v, vx * 0.84 + (rnd() - 0.5) * 3);
          }
          cg.computeVertexNormals();
          const cliff = new THREE.Mesh(cg, cliffMat);
          cliff.position.set(side * (half * 0.96 + k * 24), ch * 0.42 - 1.5, -half * 0.62 - k * 14);
          this.backdropGroup.add(cliff);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.86, 1.8, 22 + k * 6), hillMat);
          cap.position.set(cliff.position.x, ch * 0.92 - 1.1, cliff.position.z);
          this.backdropGroup.add(cap);
        }
      }
    } else if (this.biome === "alps_mountain") {
      // Dramatic jagged snow-capped Alpine peaks!
      for (let i = 0; i < 20; i++) {
        const ang = (i / 20) * Math.PI * 2 + (rnd() - 0.5) * 0.14;
        const dist = half * (1.42 + rnd() * 0.42);
        const pH = 44 + rnd() * 34;
        const pR = 26 + rnd() * 20;
        const peak = new THREE.Mesh(new THREE.ConeGeometry(pR, pH, 6 + (i % 3)), peakMat);
        peak.position.set(Math.cos(ang) * dist, pH * 0.46, Math.sin(ang) * dist);
        peak.rotation.y = rnd() * Math.PI;
        this.backdropGroup.add(peak);
        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(pR * 0.42, pH * 0.44, 6 + (i % 3)), snowMat);
        snowCap.position.set(peak.position.x, peak.position.y + pH * 0.29, peak.position.z);
        snowCap.rotation.y = peak.rotation.y;
        this.backdropGroup.add(snowCap);
      }
      // Dense lower spruce forest ring
      const spruceGeo = new THREE.ConeGeometry(3.4, 11.5, 6);
      for (let i = 0; i < 72; i++) {
        const ang = (i / 72) * Math.PI * 2 + rnd() * 0.06;
        const dist = half * (1.06 + rnd() * 0.28);
        const t = new THREE.Mesh(spruceGeo, treeMat);
        const sc = 0.8 + rnd() * 0.7;
        t.scale.set(sc, sc, sc);
        t.position.set(Math.cos(ang) * dist, 5.2 * sc, Math.sin(ang) * dist);
        this.backdropGroup.add(t);
      }
    } else if (this.biome === "bordeaux_valley") {
      // Terraced distant vineyard stripes + stone chais silhouettes
      for (let i = 0; i < 42; i++) {
        const ang = (i / 42) * Math.PI * 2;
        const dist = half * (1.08 + (i % 3) * 0.14);
        const row = new THREE.Mesh(new THREE.BoxGeometry(16 + rnd() * 14, 1.3, 1.8), vineMat);
        row.position.set(Math.cos(ang) * dist, 2.5 + (i % 3) * 1.4, Math.sin(ang) * dist);
        row.rotation.y = -ang + Math.PI / 2;
        this.backdropGroup.add(row);
      }
    } else if (this.biome === "massif_central") {
      // Iconic rounded volcanic puys + dense woodland belt
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + rnd() * 0.3;
        const dist = half * (1.45 + rnd() * 0.32);
        const h = 24 + rnd() * 20;
        const r = 28 + rnd() * 18;
        const puy = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), hillMat);
        puy.scale.set(1.15, h / r, 1.0);
        puy.position.set(Math.cos(ang) * dist, h * 0.22, Math.sin(ang) * dist);
        this.backdropGroup.add(puy);
      }
      const treeGeo = new THREE.IcosahedronGeometry(5.5, 1);
      for (let i = 0; i < 86; i++) {
        const ang = (i / 86) * Math.PI * 2 + rnd() * 0.05;
        const dist = half * (1.02 + rnd() * 0.28);
        const blob = new THREE.Mesh(treeGeo, treeMat);
        const sc = 0.75 + rnd() * 0.85;
        blob.scale.set(sc * 1.1, sc * 0.9, sc);
        blob.position.set(Math.cos(ang) * dist, 3.6 * sc, Math.sin(ang) * dist);
        this.backdropGroup.add(blob);
      }
    }

    // Universal rolling distant woodland canopy ring (except northern Normandy sea!)
    if (this.biome !== "alps_mountain" && this.biome !== "massif_central") {
      const puffGeo = new THREE.SphereGeometry(1, 12, 8);
      for (let i = 0; i < 64; i++) {
        const ang = (i / 64) * Math.PI * 2;
        const dist = half * (1.08 + (i % 4) * 0.09);
        const bx = Math.cos(ang) * dist;
        const bz = Math.sin(ang) * dist;
        if (this.biome === "normandy_beach" && bz < -half * 0.25) continue;
        const rx = 7.5 + (i % 3) * 3.0;
        const ry = 4.5 + (i % 4) * 1.5;
        const puff = new THREE.Mesh(puffGeo, treeMat);
        puff.scale.set(rx, ry, rx * 0.85);
        puff.position.set(bx, ry * 0.34 + 0.4, bz);
        this.backdropGroup.add(puff);
      }
    }

    // Extended background distant grazing animal herds (Feature #5!)
    this._buildBackgroundAnimals(half, rnd);
  }

  _buildBackgroundAnimals(half, rnd) {
    const count = 18;
    const cowColors = this.biome === "massif_central" || this.biome === "alps_mountain"
      ? ["#8b3e2b", "#f0e8d8"]
      : ["#f0ece2", "#6e4e38", "#e8e2d4"];
    const deerMat = new THREE.MeshStandardMaterial({ color: "#8c613f", roughness: 0.84 });
    const sheepMat = new THREE.MeshStandardMaterial({ color: "#ebe6da", roughness: 0.94 });

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + rnd() * 0.25;
      const dist = half * (1.05 + rnd() * 0.22);
      const ax = Math.cos(ang) * dist;
      const az = Math.sin(ang) * dist;
      if (this.biome === "normandy_beach" && az < -half * 0.15) continue;

      const kind = (this.biome === "alps_mountain" || this.biome === "massif_central")
        ? (i % 3 === 0 ? "deer" : (i % 2 === 0 ? "cow" : "sheep"))
        : (i % 3 === 0 ? "sheep" : (i % 2 === 0 ? "cow" : "deer"));
      const mat = kind === "sheep" ? sheepMat : (kind === "deer" ? deerMat : new THREE.MeshStandardMaterial({ color: cowColors[i % cowColors.length], roughness: 0.82 }));
      const sc = kind === "sheep" ? 0.8 : (kind === "deer" ? 0.95 : 1.15);

      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95 * sc, 0.72 * sc, 1.85 * sc), mat);
      body.position.y = 1.05 * sc;
      g.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.45 * sc, 0.42 * sc, 0.55 * sc), mat);
      head.position.set(0, 1.38 * sc, 1.1 * sc);
      g.add(head);
      g.position.set(ax, 1.0, az);
      g.rotation.y = rnd() * Math.PI * 2;
      this.backdropGroup.add(g);
      this.bgAnimals.push({
        mesh: g,
        head,
        baseX: ax,
        baseZ: az,
        ang: rnd() * Math.PI * 2,
        speed: 0.14 + rnd() * 0.16,
        radius: 3.5 + rnd() * 5.0,
        phase: rnd() * Math.PI * 2,
      });
    }
  }

  getHeight(wx, wz) {
    if (!this.mesh) return 0;
    const size = this.size;
    const half = size * 0.5;
    const u = Math.max(0, Math.min(1, (wx + half) / size));
    const v = Math.max(0, Math.min(1, (wz + half) / size));
    const fx = u * SEGS;
    const fz = v * SEGS;
    const x0 = Math.floor(fx), z0 = Math.floor(fz);
    const x1 = Math.min(SEGS, x0 + 1), z1 = Math.min(SEGS, z0 + 1);
    const tx = fx - x0, tz = fz - z0;
    const stride = SEGS + 1;
    const pos = this.mesh.geometry.attributes.position;
    const h00 = pos.getY(z0 * stride + x0);
    const h10 = pos.getY(z0 * stride + x1);
    const h01 = pos.getY(z1 * stride + x0);
    const h11 = pos.getY(z1 * stride + x1);
    const hx0 = h00 + (h10 - h00) * tx;
    const hx1 = h01 + (h11 - h01) * tx;
    return hx0 + (hx1 - hx0) * tz;
  }

  sculpt(mode, wx, wz, radius = 9, strength = 0.22, targetY = 0, options = {}) {
    if (!this.mesh) return null;
    const shape = options.shape === "square" ? "square" : "round";
    const paintHex = options.paintHex || "#6b9248";
    const isErase = paintHex === "__erase__";
    const targetRgb = (!isErase && mode === "paint") ? this._colorCache.paint.set(paintHex) : null;
    const pr = targetRgb ? Math.round(targetRgb.r * 255) : 0;
    const pg = targetRgb ? Math.round(targetRgb.g * 255) : 0;
    const pb = targetRgb ? Math.round(targetRgb.b * 255) : 0;

    const cellSpacing = this.size / SEGS;
    const effR = Math.max(radius, cellSpacing * 0.85);
    const pos = this.mesh.geometry.attributes.position;
    const count = pos.count;
    let changedGeo = false;
    let changedPaint = false;
    let changedGrass = false;
    const hasCutOpt = typeof options.grassCut === "number";

    for (let i = 0; i < count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const dx = Math.abs(vx - wx);
      const dz = Math.abs(vz - wz);
      const normDist = shape === "square"
        ? Math.max(dx, dz) / effR
        : Math.hypot(dx, dz) / effR;
      if (normDist > 1) continue;

      const falloff = shape === "square"
        ? (mode === "paint" ? (1 - smoothstep(0.76, 1.0, normDist)) : (1 - smoothstep(0.68, 1.0, normDist)))
        : Math.exp(-(normDist * normDist) / 0.34);

      if (mode === "paint") {
        if (isErase) {
          this.paintAlpha[i] = Math.max(0, this.paintAlpha[i] - Math.min(1, falloff * 0.65));
          if (falloff > 0.35 && this.grassCut[i] !== GRASS_CUTS.DEFAULT) {
            this.grassCut[i] = GRASS_CUTS.DEFAULT;
            changedGrass = true;
          }
        } else {
          const blend = Math.min(1, falloff * (shape === "square" ? 0.78 : 0.56));
          const k3 = i * 3;
          const prevA = this.paintAlpha[i];
          const nextA = Math.min(1, prevA + (1 - prevA) * blend);
          if (prevA <= 0.01) {
            this.paintColors[k3] = pr;
            this.paintColors[k3 + 1] = pg;
            this.paintColors[k3 + 2] = pb;
          } else {
            this.paintColors[k3] = Math.round(this.paintColors[k3] * (1 - blend) + pr * blend);
            this.paintColors[k3 + 1] = Math.round(this.paintColors[k3 + 1] * (1 - blend) + pg * blend);
            this.paintColors[k3 + 2] = Math.round(this.paintColors[k3 + 2] * (1 - blend) + pb * blend);
          }
          this.paintAlpha[i] = nextA;
          if (hasCutOpt && falloff > 0.30 && this.grassCut[i] !== options.grassCut) {
            this.grassCut[i] = options.grassCut;
            changedGrass = true;
          }
        }
        changedPaint = true;
        continue;
      }

      const curY = this.baseHeights[i] + this.sculptDeltas[i];
      let nextY = curY;

      if (mode === "hill") nextY = curY + strength * falloff;
      else if (mode === "hole") nextY = curY - strength * falloff;
      else if (mode === "lake") {
        const lakeRate = shape === "square" ? 0.52 : 0.36;
        nextY = Math.min(curY, curY + (-1.95 - curY) * Math.min(1, falloff * lakeRate));
      } else if (mode === "flatten") {
        nextY = curY + (targetY - curY) * Math.min(1, falloff * 0.42);
      }

      nextY = Math.max(-4.2, Math.min(14.0, nextY));
      this.sculptDeltas[i] = nextY - this.baseHeights[i];
      pos.setY(i, nextY);
      if (nextY < WATER_Y + 0.12 && this.grassCut[i] !== GRASS_CUTS.DEFAULT) {
        this.grassCut[i] = GRASS_CUTS.DEFAULT;
        changedGrass = true;
      }
      changedGeo = true;
    }

    if (changedGeo) {
      pos.needsUpdate = true;
      this.mesh.geometry.computeVertexNormals();
      this._recolorAllVertices();
      this._rebuildGrassInstances();
    } else if (changedPaint) {
      this._recolorAllVertices();
      if (changedGrass) this._rebuildGrassInstances();
    }
    return { minX: wx - radius, maxX: wx + radius, minZ: wz - radius, maxZ: wz + radius };
  }

  _recolorAllVertices() {
    if (!this.mesh) return;
    const geo = this.mesh.geometry;
    const pos = geo.attributes.position;
    const nrm = geo.attributes.normal;
    const col = geo.attributes.color;
    const { grass, grassAlt, sand, bed, rock, snow, tmp } = this._colorCache;

    let gHex = "#6c9149", gAlt = "#5a7f3c";
    if (this.biome === "provence") { gHex = "#8b9855"; gAlt = "#768245"; }
    else if (this.biome === "alps_mountain") { gHex = "#65904c"; gAlt = "#50783d"; }
    else if (this.biome === "massif_central") { gHex = "#578042"; gAlt = "#466a35"; }
    if (this.season === "summer") { gHex = "#638742"; }
    else if (this.season === "autumn") { gHex = "#7f8543"; gAlt = "#6a7034"; }
    else if (this.season === "winter") { gHex = "#7d8b6f"; gAlt = "#69775c"; }
    if (this.weather === "drought") { gHex = "#b5a05a"; gAlt = "#9e8a48"; }
    if (this.weather === "snow") { gHex = "#ebf0f5"; gAlt = "#d8e2eb"; }

    grass.set(gHex);
    grassAlt.set(gAlt);

    const isSnowWeather = this.weather === "snow";
    const size = this.size;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = nrm.getY(i);
      const slope = 1 - Math.max(0, ny);
      const n = 0.5 + 0.5 * Math.sin(x * 0.08 + z * 0.07);
      tmp.copy(grass).lerp(grassAlt, n * 0.55);

      // Normandy beach sandy strip
      if (this.biome === "normandy_beach" && z < -size * 0.21) {
        const sT = smoothstep(-size * 0.21, -size * 0.26, z);
        tmp.lerp(sand, sT * 0.92);
      }
      // User-painted grass cuts, dirt, gravel, sand, mulch & clay surface layer!
      const pa = this.paintAlpha[i];
      const cut = this.grassCut[i];
      if (pa > 0.01 && y >= -0.45) {
        const k3 = i * 3;
        this._colorCache.paint.setRGB(
          this.paintColors[k3] / 255,
          this.paintColors[k3 + 1] / 255,
          this.paintColors[k3 + 2] / 255
        );
        if (cut === GRASS_CUTS.STRIPED) {
          const stripe = Math.floor((x + size * 0.5) / 3.0) % 2 === 0 ? 1.09 : 0.85;
          this._colorCache.paint.multiplyScalar(stripe);
        } else if (cut === GRASS_CUTS.CHECKER) {
          const chk = (Math.floor((x + size * 0.5) / 3.0) + Math.floor((z + size * 0.5) / 3.0)) % 2 === 0 ? 1.10 : 0.84;
          this._colorCache.paint.multiplyScalar(chk);
        }
        tmp.lerp(this._colorCache.paint, pa * (isSnowWeather ? 0.35 : 0.96));
      }
      // Wet shoreline sand around ruisseau, lakes & holes
      if (y < 0.26 && y >= -0.58) {
        const sT = 1 - smoothstep(-0.52, 0.26, y);
        tmp.lerp(sand, sT * (isSnowWeather ? 0.35 : 0.85));
      } else if (y < -0.58) {
        tmp.copy(bed);
      }
      // Steep rocky alpine/hillside slopes
      if (slope > 0.14 && y > 0.6) {
        tmp.lerp(rock, Math.min(1, (slope - 0.14) * 3.8));
      }
      // High altitude snow caps (or snowy weather)
      if (this.biome === "alps_mountain" && y > 6.2) {
        tmp.lerp(snow, smoothstep(6.2, 8.8, y));
      } else if (isSnowWeather && y > -0.3) {
        tmp.lerp(snow, 0.78);
      }

      col.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    col.needsUpdate = true;
  }

  setSeasonWeather(season, weather, lighting) {
    this.season = season;
    this.weather = weather;
    this.lighting = lighting;
    this._recolorAllVertices();
    this._rebuildGrassInstances();
    const { hills, trees, peak } = this._backdropMats;
    if (hills) {
      let hc = "#5e7844";
      if (this.season === "autumn") hc = "#82723e";
      else if (this.season === "winter") hc = "#76826b";
      if (weather === "drought") hc = "#a89254";
      if (weather === "snow") hc = "#e6edf3";
      hills.color.set(hc);
    }
    if (trees) {
      let tc = "#3b5934";
      if (this.season === "autumn") tc = "#82542b";
      else if (this.season === "winter") tc = "#565d52";
      if (weather === "snow") tc = "#cfdbe3";
      trees.color.set(tc);
    }
    if (this.mesh?.material) {
      this.mesh.material.roughness = weather === "rain" ? 0.45 : 0.94;
    }
  }

  hasSculptedWater() {
    if (!this.mesh) return false;
    const pos = this.mesh.geometry.attributes.position;
    let wet = 0;
    for (let i = 0; i < pos.count; i += 4) {
      if (pos.getY(i) < WATER_Y - 0.18) wet++;
      if (wet >= 14) return true;
    }
    return false;
  }

  snapshotDeltas() { return this.sculptDeltas.slice(); }

  _rebuildGrassInstances() {
    if (!this.mesh || !this.grassGroup) return;
    while (this.grassGroup.children.length > 0) {
      const ch = this.grassGroup.children.pop();
      if (ch.dispose) ch.dispose();
    }

    const pos = this.mesh.geometry.attributes.position;
    const rowLen = SEGS + 1;
    const step = this.plotSizeId === "classic" ? 2 : 3;
    const maxPerType = this.liteMode ? 320 : 1200;

    const buckets = {
      [GRASS_CUTS.OVERGROWN]: [],
      [GRASS_CUTS.WILD]: [],
      [GRASS_CUTS.DRY]: [],
    };

    for (let r = 0; r <= SEGS; r += step) {
      for (let c = 0; c <= SEGS; c += step) {
        const idx = r * rowLen + c;
        const cut = this.grassCut[idx];
        const arr = buckets[cut];
        if (!arr || arr.length >= maxPerType) continue;
        const y = pos.getY(idx);
        if (y < -0.15) continue;
        const x = pos.getX(idx);
        const z = pos.getZ(idx);
        arr.push({ idx, x, y, z });
      }
    }

    const dummy = new THREE.Object3D();
    const isSnow = this.weather === "snow";
    const isDrought = this.weather === "drought";

    for (const [cutStr, spots] of Object.entries(buckets)) {
      if (!spots.length) continue;
      const cutId = Number(cutStr);
      ensureGrassProtoLoaded(cutId, () => this._rebuildGrassInstances());
      const parts = grassProtoCache.get(cutId) || makeFallbackGrassProto(cutId);
      const scaleMult = this.plotSizeId === "classic" ? 1.05 : 1.38;

      for (const part of parts) {
        const mat = part.material.clone();
        mat.color.copy(part.baseColor);
        if (!part.isFlower) {
          if (isSnow) mat.color.lerp(this._colorCache.snow, 0.72);
          else if (isDrought) mat.color.lerp(new THREE.Color("#b8a056"), 0.58);
          else if (this.season === "autumn") mat.color.lerp(new THREE.Color("#a88b3d"), 0.42);
          else if (this.season === "winter") mat.color.lerp(new THREE.Color("#737d5c"), 0.35);
        } else if (isSnow || this.season === "winter") {
          mat.color.lerp(new THREE.Color("#d8e0d8"), 0.7);
        }

        const im = new THREE.InstancedMesh(part.geometry, mat, spots.length);
        im.castShadow = false;
        im.receiveShadow = true;
        im.frustumCulled = false;

        for (let i = 0; i < spots.length; i++) {
          const sp = spots[i];
          const rnd = seededRand(sp.idx * 97 + cutId * 31 + 7);
          const jx = (rnd() - 0.5) * 1.15;
          const jz = (rnd() - 0.5) * 1.15;
          const scXZ = (0.80 + rnd() * 0.52) * scaleMult;
          const scY = (0.76 + rnd() * 0.56) * scaleMult;
          dummy.position.set(sp.x + jx, sp.y - 0.02, sp.z + jz);
          dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
          dummy.scale.set(scXZ, scY, scXZ);
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
        this.grassGroup.add(im);
      }
    }
  }

  snapshotState() {
    return {
      deltas: this.sculptDeltas.slice(),
      paintAlpha: this.paintAlpha.slice(),
      paintColors: this.paintColors.slice(),
      grassCut: this.grassCut.slice(),
    };
  }

  restoreState(snap) {
    if (!snap) return;
    if (snap instanceof Float32Array) {
      this.restoreDeltas(snap);
      return;
    }
    if (snap.paintAlpha && snap.paintAlpha.length === this.paintAlpha.length) {
      this.paintAlpha.set(snap.paintAlpha);
    }
    if (snap.paintColors && snap.paintColors.length === this.paintColors.length) {
      this.paintColors.set(snap.paintColors);
    }
    if (snap.grassCut && snap.grassCut.length === this.grassCut.length) {
      this.grassCut.set(snap.grassCut);
    }
    if (snap.deltas) this.restoreDeltas(snap.deltas);
    else {
      this._recolorAllVertices();
      this._rebuildGrassInstances();
    }
  }

  restoreDeltas(arr) {
    if (!this.mesh || !arr || arr.length !== this.sculptDeltas.length) return;
    this.sculptDeltas.set(arr);
    const pos = this.mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, Math.max(-4.2, Math.min(14.0, this.baseHeights[i] + this.sculptDeltas[i])));
    }
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this._recolorAllVertices();
    this._rebuildGrassInstances();
  }

  serialize() {
    const deltas = [];
    for (let i = 0; i < this.sculptDeltas.length; i++) {
      const v = Math.round(this.sculptDeltas[i] * 100);
      if (v !== 0) deltas.push([i, v]);
    }
    const paint = [];
    for (let i = 0; i < this.paintAlpha.length; i++) {
      const a = Math.round(this.paintAlpha[i] * 100);
      if (a > 0 || this.grassCut[i] > 0) {
        const k3 = i * 3;
        paint.push([i, a, this.paintColors[k3], this.paintColors[k3 + 1], this.paintColors[k3 + 2], this.grassCut[i]]);
      }
    }
    return paint.length ? { segs: SEGS, deltas, paint } : { segs: SEGS, deltas };
  }

  deserialize(sparse) {
    if (!this.mesh || !sparse) return;
    this.sculptDeltas.fill(0);
    this.paintAlpha.fill(0);
    this.paintColors.fill(0);
    this.grassCut.fill(0);
    const savedSegs = (!Array.isArray(sparse) && Number(sparse.segs)) || 112;
    if (savedSegs !== SEGS) {
      this.restoreDeltas(this.sculptDeltas);
      return;
    }
    const deltaList = Array.isArray(sparse) ? sparse : (Array.isArray(sparse.deltas) ? sparse.deltas : []);
    for (const pair of deltaList) {
      if (!Array.isArray(pair) || pair.length < 2) continue;
      const [idx, val] = pair;
      if (idx >= 0 && idx < this.sculptDeltas.length) this.sculptDeltas[idx] = val / 100;
    }
    const paintList = (!Array.isArray(sparse) && Array.isArray(sparse.paint)) ? sparse.paint : [];
    for (const p of paintList) {
      if (!Array.isArray(p) || p.length < 5) continue;
      const [idx, a, r, g, b, gc] = p;
      if (idx >= 0 && idx < this.paintAlpha.length) {
        this.paintAlpha[idx] = Math.min(1, a / 100);
        const k3 = idx * 3;
        this.paintColors[k3] = r;
        this.paintColors[k3 + 1] = g;
        this.paintColors[k3 + 2] = b;
        if (typeof gc === "number") this.grassCut[idx] = gc;
      }
    }
    this.restoreDeltas(this.sculptDeltas);
  }

  update(dt, elapsed) {
    // Gentle Normandy surf foam oscillation
    if (this.foamStrip) {
      this.foamStrip.position.z = -this.size * 0.285 + Math.sin(elapsed * 0.9) * 1.4;
      this.foamStrip.material.opacity = 0.42 + Math.sin(elapsed * 0.9 + 1.0) * 0.16;
    }
    // Gentle wandering & grazing on distant background herds
    for (let i = 0; i < this.bgAnimals.length; i++) {
      const a = this.bgAnimals[i];
      a.ang += a.speed * dt;
      const nx = a.baseX + Math.cos(a.ang) * a.radius;
      const nz = a.baseZ + Math.sin(a.ang * 0.7) * a.radius;
      const dx = nx - a.mesh.position.x;
      const dz = nz - a.mesh.position.z;
      a.mesh.position.x = nx;
      a.mesh.position.z = nz;
      if (dx * dx + dz * dz > 1e-6) a.mesh.rotation.y = Math.atan2(dx, dz);
      a.head.rotation.x = Math.sin(elapsed * 0.8 + a.phase) * 0.25 + 0.1;
    }
  }
}
