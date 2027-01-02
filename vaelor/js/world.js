import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP_CONFIG } from './config.js?v=21';
import { buildMedievalPropMesh, MEDIEVAL_BY_ID } from './medievalProps.js?v=1';
import { DomaineTerrain, PLOT_SIZES, GRASS_CUTS } from '/domaine/js/terrain.js?v=25';
import { DomaineEnvironment } from '/domaine/js/environment.js?v=25';
import { getCatalogById, getItemFootprint } from '/domaine/js/catalog500.js?v=23';
import { createAssetObject, createCornerSolderObject } from '/domaine/js/assetFactory.js?v=26';
import { setBlenderPostUpgradeHook } from '/domaine/js/blenderModels.js?v=26';
import { computeAllBuildingMerges, MERGEABLE_KINDS } from '/domaine/js/buildingMerge.js?v=21';

// Register Vaelor 480m x 480m plot spec in Domaine's shared PLOT_SIZES table
PLOT_SIZES.vaelor = {
  id: 'vaelor',
  label: 'Arène Vaelor (480 m)',
  shortLabel: '480 m',
  size: MAP_CONFIG.size,
  bounds: MAP_CONFIG.half - 6,
  gridSpan: 440,
  gridDivs: 110,
  maxCamDist: 460,
  landCost: 0,
};

const WATER_SURFACE_Y = -0.35; // matches DomaineTerrain WATER_Y
const HIGH_GROUND_Y = 5.5; // minimap relief threshold for climbable mountain peaks
const BUILDING_KINDS = new Set(['house', 'chapel', 'preau', 'grange', 'chateau_wing']);
const ROUND_TOWER_KINDS = new Set(['turret', 'pigeonnier']);
const VEHICLE_KINDS = new Set(['truck', 'car_vintage', 'car_sedan', 'tractor']);
const WILDLIFE_KINDS = new Set(['sheep', 'deer', 'swan', 'horse', 'cow', 'peacock', 'dog', 'cat']);

function createGroundTexture() {
  const size = 2048;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const w2c = (v) => ((v + MAP_CONFIG.half) / MAP_CONFIG.size) * size;
  const scale = size / MAP_CONFIG.size;

  const bg = ctx.createLinearGradient(0, size, size, 0);
  bg.addColorStop(0, '#163f2c');
  bg.addColorStop(0.5, '#1e5236');
  bg.addColorStop(1, '#2f452d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * size;
    const y = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * size;
    const r = 10 + (i % 34);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(134, 239, 172, 0.05)' : i % 3 === 1 ? 'rgba(10, 30, 18, 0.14)' : 'rgba(65, 118, 68, 0.06)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const paintTrail = (pts, width, color) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(w2c(p.x), w2c(p.z));
      else ctx.lineTo(w2c(p.x), w2c(p.z));
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = width * scale;
    ctx.stroke();
    ctx.restore();
  };
  paintTrail([{ x: -189, z: 31 }, { x: -119, z: 20 }, { x: -93, z: 76 }], 7.5, 'rgba(138, 118, 86, 0.42)');
  paintTrail([{ x: 189, z: -31 }, { x: 119, z: -20 }, { x: 93, z: -76 }], 7.5, 'rgba(138, 118, 86, 0.42)');
  paintTrail([{ x: -25, z: 189 }, { x: 20, z: 136 }, { x: 76, z: 93 }], 7.5, 'rgba(138, 118, 86, 0.42)');
  paintTrail([{ x: 25, z: -189 }, { x: -20, z: -136 }, { x: -76, z: -93 }], 7.5, 'rgba(138, 118, 86, 0.42)');

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#9c865e';
  ctx.lineWidth = 28 * scale;
  ctx.beginPath();
  ctx.moveTo(w2c(-232), w2c(-232));
  ctx.lineTo(w2c(232), w2c(232));
  ctx.stroke();

  ctx.strokeStyle = '#155e75';
  ctx.lineWidth = 19 * scale;
  ctx.beginPath();
  ctx.moveTo(w2c(-232), w2c(-232));
  ctx.lineTo(w2c(232), w2c(232));
  ctx.stroke();
  ctx.restore();

  const paintPad = (cx, cz, r, outer, inner, ring) => {
    ctx.save();
    ctx.translate(w2c(cx), w2c(cz));
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(0, 0, r * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ring;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  paintPad(-59, -59, 22, '#7c6a4b', '#1b5a72', '#7dd3fc');
  paintPad(59, 59, 22, '#7c6a4b', '#5c4b28', '#fbbf24');

  MAP_CONFIG.golemCamps.filter((g) => !g.isEpic).forEach((g) => {
    paintPad(g.x, g.z, 13, '#5b5346', '#2e3e33', g.id.includes('mana') ? '#60a5fa' : '#fb923c');
  });

  const paintLane = (pts, width, borderColor, fillColor) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(w2c(p.x), w2c(p.z));
      else ctx.lineTo(w2c(p.x), w2c(p.z));
    });
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = (width + 4.4) * scale;
    ctx.stroke();
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = width * scale;
    ctx.stroke();
    ctx.setLineDash([12, 14]);
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  };

  paintLane(MAP_CONFIG.lanes.top, 21.0, '#6b5c43', '#c8b288');
  paintLane(MAP_CONFIG.lanes.bot, 21.0, '#6b5c43', '#c8b288');
  paintLane(MAP_CONFIG.lanes.mid, 22.0, '#6d5d44', '#d4be94');

  paintPad(0, 0, 22, '#827154', '#cbb68d', '#fef3c7');
  ctx.save();
  ctx.translate(w2c(0), w2c(0));
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 9.5 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const paintBase = (cx, cz, inner, ring, cornerX, cornerZ) => {
    ctx.save();
    ctx.fillStyle = '#8b99ab';
    ctx.fillRect(
      w2c(Math.min(cornerX, cx + (cx < 0 ? 52 : -52))),
      w2c(Math.min(cornerZ, cz + (cz < 0 ? 52 : -52))),
      104 * scale,
      104 * scale
    );
    ctx.translate(w2c(cx), w2c(cz));
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(0, 0, 44 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ring;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 30 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  paintBase(MAP_CONFIG.blueBase.x, MAP_CONFIG.blueBase.z, '#1e3a5f', '#38bdf8', -240, 240);
  paintBase(MAP_CONFIG.redBase.x, MAP_CONFIG.redBase.z, '#52242a', '#f87171', 240, -240);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function paintStrokeLine(terrain, ax, az, bx, bz, radius, hex, cut, mode = 'paint') {
  const len = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(1, Math.ceil(len / (radius * 0.45)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = ax + (bx - ax) * t;
    const z = az + (bz - az) * t;
    terrain.sculpt(mode, x, z, radius, mode === 'lake' ? 0.34 : 0.25, -0.9, {
      shape: 'round',
      paintHex: hex,
      grassCut: cut,
    });
  }
}

function paintVaelorBaseTerrain(terrain) {
  paintStrokeLine(terrain, -228, -228, 228, 228, 12.5, '#155e75', GRASS_CUTS.BARREN, 'lake');
  Object.values(MAP_CONFIG.lanes).forEach((pts) => {
    for (let i = 1; i < pts.length; i++) {
      paintStrokeLine(terrain, pts[i - 1].x, pts[i - 1].z, pts[i].x, pts[i].z, 12.5, '#d4be94', GRASS_CUTS.BARREN, 'paint');
    }
  });
  terrain.sculpt('paint', 0, 0, 22, 1, 0, { shape: 'round', paintHex: '#cbb68d', grassCut: GRASS_CUTS.BARREN });
  terrain.sculpt('paint', MAP_CONFIG.blueBase.x, MAP_CONFIG.blueBase.z, 42, 1, 0, { shape: 'square', paintHex: '#8b99ab', grassCut: GRASS_CUTS.BARREN });
  terrain.sculpt('paint', MAP_CONFIG.redBase.x, MAP_CONFIG.redBase.z, 42, 1, 0, { shape: 'square', paintHex: '#8b99ab', grassCut: GRASS_CUTS.BARREN });
  MAP_CONFIG.golemCamps.forEach((c) => {
    terrain.sculpt('paint', c.x, c.z, c.isEpic ? 18 : 11, 1, 0, { shape: 'round', paintHex: '#bfa882', grassCut: GRASS_CUTS.BARREN });
  });
}

function applyCustomTerrainPaintOverlay(terrain, paintList) {
  if (!Array.isArray(paintList)) return;
  for (const p of paintList) {
    if (!Array.isArray(p) || p.length < 5) continue;
    const [idx, a, r, g, b, gc] = p;
    if (idx >= 0 && idx < terrain.paintAlpha.length) {
      terrain.paintAlpha[idx] = Math.min(1, a / 100);
      const k3 = idx * 3;
      terrain.paintColors[k3] = r;
      terrain.paintColors[k3 + 1] = g;
      terrain.paintColors[k3 + 2] = b;
      if (typeof gc === 'number') terrain.grassCut[idx] = gc;
    }
  }
}

function applyCustomTerrain(terrain, customTerrain) {
  if (!customTerrain) {
    paintVaelorBaseTerrain(terrain);
    return;
  }
  const mode = customTerrain.paintMode;
  if (mode === 'overlay' || mode === 'delta') {
    paintVaelorBaseTerrain(terrain);
    const deltaList = Array.isArray(customTerrain.deltas) ? customTerrain.deltas : [];
    for (const pair of deltaList) {
      if (!Array.isArray(pair) || pair.length < 2) continue;
      const [idx, val] = pair;
      if (idx >= 0 && idx < terrain.sculptDeltas.length) {
        terrain.sculptDeltas[idx] = val / 100;
      }
    }
    applyCustomTerrainPaintOverlay(terrain, customTerrain.paint);
    terrain.restoreDeltas(terrain.sculptDeltas);
  } else {
    terrain.deserialize(customTerrain);
  }
}

function bakeCustomMinimap(terrain, customMap) {
  const S = 160;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const d = img.data;

  const half = MAP_CONFIG.half;
  const size = MAP_CONFIG.size;
  const segs = 160;
  const stride = segs + 1;

  for (let py = 0; py < S; py++) {
    const wz = ((py + 0.5) / S) * size - half;
    const rz = Math.max(0, Math.min(segs, Math.round(((wz + half) / size) * segs)));
    for (let px = 0; px < S; px++) {
      const wx = ((px + 0.5) / S) * size - half;
      const cx = Math.max(0, Math.min(segs, Math.round(((wx + half) / size) * segs)));
      const y = terrain.getHeight(wx, wz);

      // Base relief color
      let r = 33;
      let g = 78;
      let b = 48;
      if (y < WATER_SURFACE_Y) {
        r = 14; g = 116; b = 144; // #0e7490 river & lakes
      } else if (y > HIGH_GROUND_Y) {
        r = 92; g = 108; b = 96;   // climbable mountain plateaus & peaks
      } else if (y > 2.2) {
        r = 63; g = 94; b = 66;   // #3f5e42 mid elevation hills
      }

      // Blend painted ground vertices (stored linearly in DomaineTerrain)
      const vIdx = rz * stride + cx;
      const pa = terrain.paintAlpha[vIdx];
      if (pa > 0.12 && y >= WATER_SURFACE_Y) {
        const k3 = vIdx * 3;
        const sr = Math.min(255, Math.round(Math.pow(terrain.paintColors[k3] / 255, 1 / 2.2) * 255));
        const sg = Math.min(255, Math.round(Math.pow(terrain.paintColors[k3 + 1] / 255, 1 / 2.2) * 255));
        const sb = Math.min(255, Math.round(Math.pow(terrain.paintColors[k3 + 2] / 255, 1 / 2.2) * 255));
        const blend = Math.min(0.9, pa * 0.85);
        r = Math.round(r * (1 - blend) + sr * blend);
        g = Math.round(g * (1 - blend) + sg * blend);
        b = Math.round(b * (1 - blend) + sb * blend);
      }

      const off = (py * S + px) * 4;
      d[off] = r;
      d[off + 1] = g;
      d[off + 2] = b;
      d[off + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const w2m = (v) => ((v + half) / size) * S;

  // Citadel walls
  ctx.fillStyle = '#cbd5e1';
  MAP_CONFIG.citadelWalls.forEach((w) => {
    const rw = Math.max(2, (w.w / size) * S);
    const rd = Math.max(2, (w.d / size) * S);
    ctx.fillRect(w2m(w.x - w.w / 2), w2m(w.z - w.d / 2), rw, rd);
  });

  // Custom Domaine trees, bridges & buildings
  (customMap?.objects || []).forEach((o) => {
    if (o.kind === 'tree') {
      ctx.fillStyle = 'rgba(22, 101, 52, 0.72)';
      ctx.beginPath();
      ctx.arc(w2m(o.x), w2m(o.z), Math.max(1.2, ((o.w || 4) / size) * S * 0.7), 0, Math.PI * 2);
      ctx.fill();
    } else if (o.kind === 'bridge') {
      ctx.save();
      ctx.translate(w2m(o.x), w2m(o.z));
      ctx.rotate(-(o.rot || 0));
      ctx.fillStyle = '#94a3b8';
      const bw = Math.max(3, ((o.w || 8) / size) * S);
      const bd = Math.max(1.8, ((o.d || 3.2) / size) * S);
      ctx.fillRect(-bw / 2, -bd / 2, bw, bd);
      ctx.restore();
    } else if (ROUND_TOWER_KINDS.has(o.kind)) {
      ctx.fillStyle = '#e5dcc5';
      ctx.beginPath();
      ctx.arc(w2m(o.x), w2m(o.z), Math.max(1.5, ((o.w || 4.5) / size) * S * 0.5), 0, Math.PI * 2);
      ctx.fill();
    } else if (BUILDING_KINDS.has(o.kind)) {
      ctx.save();
      ctx.translate(w2m(o.x), w2m(o.z));
      ctx.rotate(-(o.rot || 0));
      ctx.fillStyle = '#e5dcc5';
      const bw = Math.max(2, ((o.w || 6) / size) * S);
      const bd = Math.max(2, ((o.d || 5) / size) * S);
      ctx.fillRect(-bw / 2, -bd / 2, bw, bd);
      ctx.restore();
    }
  });

  return c;
}

function makeWorldBarSprite(width = 3.8, height = 0.56) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 24;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width, height, 1);
  sprite.renderOrder = 10;

  let lastKey = '';
  const update = (ratio, color, label = '') => {
    const pct = Math.max(0, Math.min(1, ratio));
    const fillW = Math.round(150 * pct);
    const key = `${fillW}|${color}|${label}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'rgba(5, 10, 20, 0.85)';
    ctx.fillRect(2, 4, 156, 16);
    ctx.fillStyle = color;
    ctx.fillRect(5, 7, fillW, 10);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 4, 156, 16);
    if (label) {
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 80, 12);
    }
    tex.needsUpdate = true;
  };

  return { sprite, update };
}

function createCastleArcher(clothMat, shadowOn = false) {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4726, roughness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6, roughness: 0.35 });

  // Boots & legs
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.3), darkMat);
  legs.position.y = 0.31;
  g.add(legs);

  // Team-colored tunic torso (shares castle's clothMat so switching camps recolors instantly!)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.38), clothMat);
  torso.position.y = 0.96;
  torso.castShadow = shadowOn;
  g.add(torso);

  // Short flowing cloak
  const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.78, 0.14), clothMat);
  cloak.position.set(0, 0.9, -0.22);
  cloak.rotation.x = 0.14;
  g.add(cloak);

  // Quiver on back
  const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.62, 5), woodMat);
  quiver.position.set(-0.18, 1.15, -0.26);
  quiver.rotation.z = 0.35;
  g.add(quiver);

  // Head + hooded archer cap (shares clothMat!)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), skinMat);
  head.position.set(0, 1.5, 0.02);
  g.add(head);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.38, 6), clothMat);
  hood.position.set(0, 1.72, -0.02);
  hood.rotation.x = -0.18;
  g.add(hood);

  // Recurve bow held forward (+Z) + nocked arrow
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 5, 10, Math.PI * 1.15), woodMat);
  bow.position.set(0.1, 1.08, 0.42);
  bow.rotation.set(0, Math.PI / 2, -Math.PI * 0.58);
  g.add(bow);

  const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 4), steelMat);
  arrow.rotation.x = Math.PI / 2;
  arrow.position.set(0.1, 1.08, 0.58);
  g.add(arrow);

  return g;
}

function createGuardKnight(isBlue, scale = 1.0, shadowOn = false) {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xb8c2cc, metalness: 0.62, roughness: 0.34 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.45 });
  const clothMat = new THREE.MeshStandardMaterial({ color: isBlue ? 0x1d4ed8 : 0xb91c1c, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.72, roughness: 0.25 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.85, 0.42), darkSteelMat);
  legs.position.y = 0.42;
  g.add(legs);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.92, 0.5), steelMat);
  torso.position.y = 1.3;
  torso.castShadow = shadowOn;
  g.add(torso);
  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.98, 0.54), clothMat);
  tabard.position.y = 1.18;
  g.add(tabard);
  [-0.5, 0.5].forEach((sx) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), steelMat);
    p.position.set(sx, 1.66, 0);
    g.add(p);
  });
  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.54, 7), steelMat);
  helm.position.y = 2.08;
  g.add(helm);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.14), darkSteelMat);
  visor.position.set(0, 2.08, 0.24);
  g.add(visor);
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 5), clothMat);
  plume.position.set(0, 2.48, -0.05);
  plume.rotation.x = -0.35;
  g.add(plume);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.95, 0.12), clothMat);
  shield.position.set(-0.56, 1.26, 0.34);
  shield.rotation.y = 0.25;
  g.add(shield);
  const shieldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.15), goldMat);
  shieldTrim.position.set(-0.56, 1.46, 0.34);
  shieldTrim.rotation.y = 0.25;
  g.add(shieldTrim);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 3.1, 5), woodMat);
  pole.position.set(0.56, 1.62, 0.24);
  pole.rotation.x = 0.14;
  g.add(pole);
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 4), steelMat);
  blade.position.set(0.56, 3.22, 0.46);
  blade.rotation.x = 0.14;
  g.add(blade);

  g.scale.setScalar(scale);
  return g;
}

function buildTowerEntity(def, isNexus, shadowOn, groundY = 0) {
  const group = new THREE.Group();
  group.position.set(def.x, groundY, def.z);
  const isBlue = def.team === 'blue';
  const teamColor = isBlue ? 0x38bdf8 : 0xf87171;
  const accentColor = isBlue ? 0x0284c7 : 0xdc2626;
  const clothHex = isBlue ? 0x1d4ed8 : 0xb91c1c;
  const faceAngle = isBlue ? Math.PI * 0.75 : -Math.PI * 0.25;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: isBlue ? 0xe5dac6 : 0xe8d5be,
    roughness: 0.78,
    metalness: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isBlue ? 0x1e3a8a : 0x9c3d28,
    roughness: 0.48,
    metalness: 0.25,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: isBlue ? 0x1e3a5f : 0xb45309,
    roughness: 0.42,
    metalness: isBlue ? 0.25 : 0.48,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xb45309,
    emissiveIntensity: 0.24,
    metalness: 0.72,
    roughness: 0.24,
  });
  const clothMat = new THREE.MeshStandardMaterial({ color: clothHex, roughness: 0.68, side: THREE.DoubleSide });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    emissive: accentColor,
    emissiveIntensity: 0.9,
    roughness: 0.16,
    metalness: 0.42,
  });

  if (isNexus) {
    // Stepped octagonal royal dais facing toward valley center
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 7.2, 0.9, 8), stoneMat);
    base1.position.y = 0.45;
    base1.castShadow = shadowOn;
    base1.receiveShadow = true;
    group.add(base1);

    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 5.2, 0.85, 8), trimMat);
    base2.position.y = 1.3;
    base2.castShadow = shadowOn;
    group.add(base2);

    const facing = new THREE.Group();
    facing.rotation.y = faceAngle;
    group.add(facing);

    // Heraldic royal carpet running forward down the dais
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 6.2), clothMat);
    carpet.position.set(0, 1.74, 1.6);
    facing.add(carpet);
    const carpetLow = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 4.4), clothMat);
    carpetLow.position.set(0, 0.94, 5.1);
    facing.add(carpetLow);

    // 4 Corner stone braziers with golden fire (spaced clear of the royal carpet & guards)
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    [[-4.4, 3.2], [4.4, 3.2], [-4.2, -3.5], [4.2, -3.5]].forEach(([bx, bz]) => {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.5, 1.5, 6), stoneMat);
      ped.position.set(bx, 1.55, bz);
      facing.add(ped);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.34, 0.38, 6), goldTrimMat);
      bowl.position.set(bx, 2.38, bz);
      facing.add(bowl);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.95, 5), flameMat);
      flame.position.set(bx, 2.9, bz);
      facing.add(flame);
    });

    // Ornate Stone & Gold Royal Throne (proportioned to the sleeker Sovereign King)
    const throneBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.3, 0.78), stoneMat);
    throneBack.position.set(0, 3.85, -1.8);
    throneBack.castShadow = shadowOn;
    facing.add(throneBack);

    const throneArch = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.56, 0.9), goldTrimMat);
    throneArch.position.set(0, 6.1, -1.8);
    facing.add(throneArch);

    const throneSeat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 1.8), stoneMat);
    throneSeat.position.set(0, 2.2, -0.95);
    facing.add(throneSeat);

    const throneBanner = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.1), clothMat);
    throneBanner.position.set(0, 4.25, -1.38);
    facing.add(throneBanner);

    [-1.2, 1.2].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.3, 1.9), goldTrimMat);
      arm.position.set(ax, 2.55, -0.9);
      facing.add(arm);
    });

    // THE SOVEREIGN KING (compact regal scale ~3.7m tall above the dais)
    const kingGroup = new THREE.Group();
    kingGroup.position.set(0, 1.75, -0.15);
    kingGroup.scale.setScalar(0.66);
    facing.add(kingGroup);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.68, roughness: 0.28 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.72 });
    const beardMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.88 });
    const ermineMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });

    const kingBoots = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.95), steelMat);
    kingBoots.position.y = 0.7;
    kingGroup.add(kingBoots);

    const kingRobe = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.2, 1.2), clothMat);
    kingRobe.position.y = 2.4;
    kingRobe.castShadow = shadowOn;
    kingGroup.add(kingRobe);

    const kingChest = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.45, 1.26), steelMat);
    kingChest.position.y = 2.75;
    kingGroup.add(kingChest);

    // Sweeping royal cape & white ermine mantle
    const cape = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.6, 0.28), clothMat);
    cape.position.set(0, 1.9, -0.78);
    cape.rotation.x = 0.14;
    kingGroup.add(cape);

    const ermine = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.45, 1.5), ermineMat);
    ermine.position.set(0, 3.55, -0.12);
    kingGroup.add(ermine);

    [-1.28, 1.28].forEach((sx) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), goldTrimMat);
      pauldron.position.set(sx, 3.35, 0);
      kingGroup.add(pauldron);
    });

    // Head + royal beard + towering Golden Crown
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.66, 9, 7), skinMat);
    head.position.set(0, 4.25, 0.05);
    kingGroup.add(head);

    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.95, 6), beardMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 3.72, 0.44);
    kingGroup.add(beard);

    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 0.48, 8), goldTrimMat);
    crownBand.position.set(0, 4.78, 0.05);
    kingGroup.add(crownBand);

    for (let cp = 0; cp < 6; cp++) {
      const a = (cp / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 4), goldTrimMat);
      spike.position.set(Math.cos(a) * 0.55, 5.2, 0.05 + Math.sin(a) * 0.55);
      kingGroup.add(spike);
    }

    // Gleaming Royal Greatsword (left side) & Royal Scepter (right side)
    const swordBlade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.1), steelMat);
    swordBlade.position.set(-1.35, 1.65, 0.72);
    kingGroup.add(swordBlade);
    const swordGuard = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.22), goldTrimMat);
    swordGuard.position.set(-1.35, 3.1, 0.72);
    kingGroup.add(swordGuard);

    const scepter = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.9, 6), goldTrimMat);
    scepter.position.set(1.42, 2.75, 0.65);
    scepter.rotation.x = 0.12;
    kingGroup.add(scepter);

    // Floating Royal Sovereign Orb (shot origin & glowing crown beacon)
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), crystalMat);
    crystal.position.set(0, 6.7, 0);
    crystal.castShadow = shadowOn;
    group.add(crystal);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.1, 6, 24),
      goldTrimMat
    );
    ring.position.set(0, 6.7, 0);
    ring.rotation.x = Math.PI * 0.42;
    group.add(ring);

    // 6 Royal Guard Knights arrayed defending the King
    const guardsGroup = new THREE.Group();
    const guards = [];
    const guardSpots = [
      { x: -2.25, z: 4.55, y: 0.9, rot: 0.14, sc: 1.15 },
      { x: 2.25, z: 4.55, y: 0.9, rot: -0.14, sc: 1.15 },
      { x: -5.35, z: 0.85, y: 0.9, rot: 0.9, sc: 1.12 },
      { x: 5.35, z: 0.85, y: 0.9, rot: -0.9, sc: 1.12 },
      { x: -4.6, z: -1.65, y: 0.9, rot: 1.95, sc: 1.08 },
      { x: 4.6, z: -1.65, y: 0.9, rot: -1.95, sc: 1.08 },
    ];
    guardSpots.forEach((sp, i) => {
      const k = createGuardKnight(isBlue, sp.sc, shadowOn);
      k.position.set(sp.x, sp.y, sp.z);
      k.rotation.y = sp.rot;
      guardsGroup.add(k);
      guards.push({ obj: k, baseY: sp.y, phase: i * 1.15 });
    });
    facing.add(guardsGroup);

    // Golden Royal Ward invulnerability dome (active until enemy breaks all castles in at least one lane)
    const wardMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.19,
      wireframe: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wardDome = new THREE.Mesh(new THREE.SphereGeometry(6.9, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), wardMat);
    wardDome.position.y = 0.25;
    group.add(wardDome);

    const rangeRingMat = new THREE.MeshBasicMaterial({
      color: teamColor,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rangeRing = new THREE.Mesh(new THREE.RingGeometry(def.range - 0.4, def.range, 48), rangeRingMat);
    rangeRing.rotation.x = -Math.PI / 2;
    rangeRing.position.y = 0.1;
    group.add(rangeRing);

    const bar = makeWorldBarSprite(5.6, 0.7);
    bar.sprite.position.y = 8.9;
    bar.update(1, isBlue ? '#38bdf8' : '#f87171', isBlue ? 'DAWN KING' : 'DUSK KING');
    group.add(bar.sprite);

    return {
      ...def,
      initialTeam: def.team,
      isNexus: true,
      state: 'active',
      stateTimer: 0,
      pendingTeam: null,
      baseY: groundY,
      hp: def.maxHp,
      alive: true,
      cooldown: 0,
      target: null,
      group,
      castleRoot: null,
      rubbleGroup: null,
      scaffoldGroup: null,
      crystal,
      ring,
      wardDome,
      wardMat,
      wardActive: true,
      kingGroup,
      guardsGroup,
      archersGroup: null,
      flagsGroup: null,
      guards,
      archers: [],
      archerOrigins: [],
      archerShotIdx: 0,
      setTeamVisual: () => {},
      rangeRingMat,
      defaultColor: teamColor,
      bar,
      barColor: isBlue ? '#38bdf8' : '#f87171',
      label: isBlue ? 'DAWN KING' : 'DUSK KING',
      turretOrigin: new THREE.Vector3(def.x, groundY + 6.7, def.z),
      radius: 4.9,
      bodyHeight: 5.0,
    };
  }

  // SMALL MEDIEVAL CASTLE (lane tower) with 4 open corner tourelles & archers on top.
  // Demolishes (collapses) on death and rebuilds in the conquering team's camp colors!
  const facing = new THREE.Group();
  facing.rotation.y = faceAngle;
  group.add(facing);

  // Rubble pile visible when castle collapses / during reconstruction
  const rubbleGroup = new THREE.Group();
  rubbleGroup.visible = false;
  [
    [-1.4, 0.4, 1.3, 1.3, 0.75, 1.1],
    [1.3, 0.35, 1.5, 1.2, 0.68, 1.2],
    [-1.2, 0.45, -1.3, 1.4, 0.85, 1.2],
    [1.5, 0.4, -1.1, 1.1, 0.72, 1.3],
    [0.0, 0.52, 0.1, 2.0, 0.9, 1.9],
  ].forEach(([rx, ry, rz, rw, rh, rd], i) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), stoneMat);
    r.position.set(rx, ry, rz);
    r.rotation.set(i * 0.25, i * 0.8, (i % 2 === 0 ? 1 : -1) * 0.22);
    rubbleGroup.add(r);
  });
  facing.add(rubbleGroup);

  // Wooden scaffolding shown while castle is being rebuilt for the new camp
  const scaffoldGroup = new THREE.Group();
  scaffoldGroup.visible = false;
  [[-2.9, -2.9], [2.9, -2.9], [-2.9, 2.9], [2.9, 2.9]].forEach(([sx, sz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 8.2, 5), woodMat);
    post.position.set(sx, 4.1, sz);
    scaffoldGroup.add(post);
  });
  [2.2, 4.8, 7.2].forEach((hy) => {
    [-2.9, 2.9].forEach((sz) => {
      const beamX = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.18, 0.18), woodMat);
      beamX.position.set(0, hy, sz);
      scaffoldGroup.add(beamX);
    });
    [-2.9, 2.9].forEach((sx) => {
      const beamZ = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 6.1), woodMat);
      beamZ.position.set(sx, hy, 0);
      scaffoldGroup.add(beamZ);
    });
  });
  facing.add(scaffoldGroup);

  // Demolishable / rebuildable castle structure root
  const castleRoot = new THREE.Group();
  facing.add(castleRoot);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.85, 5.2), stoneMat);
  plinth.position.y = 0.42;
  plinth.castShadow = shadowOn;
  plinth.receiveShadow = true;
  castleRoot.add(plinth);

  const keep = new THREE.Mesh(new THREE.BoxGeometry(4.0, 5.0, 4.0), stoneMat);
  keep.position.y = 3.3;
  keep.castShadow = shadowOn;
  keep.receiveShadow = true;
  castleRoot.add(keep);

  // Team parapet cornice band
  const band = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.65, 4.45), trimMat);
  band.position.y = 5.85;
  castleRoot.add(band);

  // Arched wooden portcullis gate facing forward toward approaching lane
  const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.55, 0.25), trimMat);
  gateFrame.position.set(0, 2.1, 2.04);
  castleRoot.add(gateFrame);
  const gateDoor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.25, 0.28), woodMat);
  gateDoor.position.set(0, 1.96, 2.07);
  castleRoot.add(gateDoor);

  // Battlement merlons on all 4 keep walls
  [-1.55, 0, 1.55].forEach((m) => {
    const mz1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.68, 0.52), stoneMat);
    mz1.position.set(m, 6.5, 1.95);
    castleRoot.add(mz1);
    const mz2 = mz1.clone();
    mz2.position.z = -1.95;
    castleRoot.add(mz2);
    const mx1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.72), stoneMat);
    mx1.position.set(1.95, 6.5, m);
    castleRoot.add(mx1);
    const mx2 = mx1.clone();
    mx2.position.x = -1.95;
    castleRoot.add(mx2);
  });

  // 4 Open Crenellated Corner Tourelles with Archers standing on top!
  const archersGroup = new THREE.Group();
  const archers = [];
  const archerOrigins = [];
  const flagsGroup = new THREE.Group();
  const cosF = Math.cos(faceAngle);
  const sinF = Math.sin(faceAngle);

  const cornerSpecs = [
    { x: -2.2, z: 2.2, rot: -0.45 },
    { x: 2.2, z: 2.2, rot: 0.45 },
    { x: -2.2, z: -2.2, rot: -2.65 },
    { x: 2.2, z: -2.2, rot: 2.65 },
  ];
  cornerSpecs.forEach(({ x: tx, z: tz, rot }, i) => {
    const tur = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.02, 7.2, 8), stoneMat);
    tur.position.set(tx, 3.6, tz);
    tur.castShadow = shadowOn;
    castleRoot.add(tur);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.98, 0.55, 8), trimMat);
    collar.position.set(tx, 7.25, tz);
    castleRoot.add(collar);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.16, 8), woodMat);
    deck.position.set(tx, 7.55, tz);
    castleRoot.add(deck);

    // 4 low stone merlons framing the open archer platform
    for (let m = 0; m < 4; m++) {
      const ma = m * (Math.PI / 2) + Math.PI / 4;
      const mer = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.24), stoneMat);
      mer.position.set(tx + Math.sin(ma) * 1.02, 7.86, tz + Math.cos(ma) * 1.02);
      mer.rotation.y = ma;
      castleRoot.add(mer);
    }

    // Small pennant pole on the corner parapet
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.0, 4), goldTrimMat);
    pole.position.set(tx * 1.16, 8.6, tz * 1.16);
    flagsGroup.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.48), clothMat);
    flag.position.set(tx * 1.16 + 0.52, 9.3, tz * 1.16);
    flagsGroup.add(flag);

    // Archer standing right on top of the tourelle!
    const archer = createCastleArcher(clothMat, shadowOn);
    archer.position.set(tx, 7.62, tz);
    archer.rotation.y = rot;
    archersGroup.add(archer);
    archers.push({ obj: archer, baseY: 7.62, baseRot: rot, phase: i * 1.45 });

    // World-space arrow origin for this tourelle archer
    const wx = def.x + tx * cosF + tz * sinF;
    const wz = def.z - tx * sinF + tz * cosF;
    archerOrigins.push(new THREE.Vector3(wx, groundY + 8.9, wz));
  });
  castleRoot.add(archersGroup);

  // Central elevated Donjon Keep with team spire/dome
  const donjon = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.9, 2.15), stoneMat);
  donjon.position.y = 7.45;
  castleRoot.add(donjon);

  const donjonRoofBlue = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.4, 4), roofMat);
  donjonRoofBlue.position.y = 10.1;
  donjonRoofBlue.rotation.y = Math.PI / 4;
  donjonRoofBlue.visible = isBlue;
  castleRoot.add(donjonRoofBlue);

  const donjonRoofRed = new THREE.Mesh(
    new THREE.SphereGeometry(1.38, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55),
    roofMat
  );
  donjonRoofRed.position.y = 8.9;
  donjonRoofRed.visible = !isBlue;
  castleRoot.add(donjonRoofRed);

  const frontBanner = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.1), clothMat);
  frontBanner.position.set(0, 4.45, 2.05);
  flagsGroup.add(frontBanner);
  castleRoot.add(flagsGroup);

  // Floating Arcane Beacon Crystal above the Donjon
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.86, 0), crystalMat);
  crystal.position.y = 12.1;
  crystal.castShadow = shadowOn;
  castleRoot.add(crystal);

  const rangeRingMat = new THREE.MeshBasicMaterial({
    color: teamColor,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rangeRing = new THREE.Mesh(new THREE.RingGeometry(def.range - 0.35, def.range, 48), rangeRingMat);
  rangeRing.rotation.x = -Math.PI / 2;
  rangeRing.position.y = 0.1;
  group.add(rangeRing);

  const bar = makeWorldBarSprite(4.4, 0.56);
  bar.sprite.position.y = 14.3;
  bar.update(1, isBlue ? '#38bdf8' : '#f87171', `${def.lane.toUpperCase()} CASTLE`);
  group.add(bar.sprite);

  const castleObj = {
    ...def,
    initialTeam: def.team,
    isNexus: false,
    state: 'active',
    stateTimer: 0,
    pendingTeam: null,
    baseY: groundY,
    hp: def.maxHp,
    alive: true,
    cooldown: 0,
    target: null,
    group,
    castleRoot,
    rubbleGroup,
    scaffoldGroup,
    crystal,
    ring: null,
    kingGroup: null,
    guardsGroup: null,
    archersGroup,
    flagsGroup,
    guards: [],
    archers,
    archerOrigins,
    archerShotIdx: 0,
    rangeRingMat,
    defaultColor: teamColor,
    bar,
    barColor: isBlue ? '#38bdf8' : '#f87171',
    label: `${def.lane.toUpperCase()} CASTLE`,
    turretOrigin: new THREE.Vector3(def.x, groundY + 12.1, def.z),
    radius: 3.15,
    bodyHeight: 9.0,
    setTeamVisual: (newTeam) => {
      const nb = newTeam === 'blue';
      const tc = nb ? 0x38bdf8 : 0xf87171;
      const ac = nb ? 0x0284c7 : 0xdc2626;
      stoneMat.color.setHex(nb ? 0xe5dac6 : 0xe8d5be);
      trimMat.color.setHex(nb ? 0x1e3a8a : 0x9c3d28);
      roofMat.color.setHex(nb ? 0x1e3a5f : 0xb45309);
      clothMat.color.setHex(nb ? 0x1d4ed8 : 0xb91c1c);
      crystalMat.color.setHex(tc);
      crystalMat.emissive.setHex(ac);
      donjonRoofBlue.visible = nb;
      donjonRoofRed.visible = !nb;
      rangeRingMat.color.setHex(tc);
      castleObj.defaultColor = tc;
      castleObj.barColor = nb ? '#38bdf8' : '#f87171';
    },
  };
  return castleObj;
}

function addStylizedTree(parent, x, baseY, z, scale, matTrunk, matFoliageA, matFoliageB, idx) {
  const trunkH = 3.2 * scale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.38 * scale, 0.58 * scale, trunkH, 6), matTrunk);
  trunk.position.set(x, baseY + trunkH * 0.5, z);
  parent.add(trunk);

  if (idx % 2 === 0) {
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.6 * scale, 4.4 * scale, 6), matFoliageA);
    c1.position.set(x, baseY + trunkH + 1.5 * scale, z);
    parent.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.9 * scale, 3.6 * scale, 6), matFoliageB);
    c2.position.set(x, baseY + trunkH + 3.6 * scale, z);
    parent.add(c2);
  } else {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.65 * scale, 0), matFoliageB);
    crown.position.set(x, baseY + trunkH + 1.7 * scale, z);
    parent.add(crown);
    const side = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8 * scale, 0), matFoliageA);
    side.position.set(x + 1.4 * scale, baseY + trunkH + 1.1 * scale, z - 0.8 * scale);
    parent.add(side);
  }
}

function segmentIntersectsAABB(ax, az, bx, bz, col) {
  const dx = bx - ax;
  const dz = bz - az;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (ax < col.minX || ax > col.maxX) return null;
  } else {
    let t1 = (col.minX - ax) / dx;
    let t2 = (col.maxX - ax) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-6) {
    if (az < col.minZ || az > col.maxZ) return null;
  } else {
    let t1 = (col.minZ - az) / dz;
    let t2 = (col.maxZ - az) / dz;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  return tMin >= 0 && tMin <= 1 ? tMin : null;
}

function segmentIntersectsCircle(ax, az, bx, bz, col) {
  const dx = bx - ax;
  const dz = bz - az;
  const fx = ax - col.x;
  const fz = az - col.z;
  const a = dx * dx + dz * dz;
  if (a < 1e-6) return null;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - col.r * col.r;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) / (2 * a);
  if (t1 >= 0 && t1 <= 1) return t1;
  return null;
}

function segmentIntersectsOBB(ax, az, bx, bz, col) {
  const adx = ax - col.x;
  const adz = az - col.z;
  const bdx = bx - col.x;
  const bdz = bz - col.z;
  const lox = adx * col.cos - adz * col.sin;
  const loz = adx * col.sin + adz * col.cos;
  const ltx = bdx * col.cos - bdz * col.sin;
  const ltz = bdx * col.sin + bdz * col.cos;
  return segmentIntersectsAABB(lox, loz, ltx, ltz, {
    minX: -col.hx,
    maxX: col.hx,
    minZ: -col.hz,
    maxZ: col.hz,
  });
}

function mergeStaticGroup(root, castShadow = false) {
  if (!root || typeof mergeGeometries !== 'function') return;
  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();
  const buckets = new Map();
  const toRemove = [];
  const tmpMat = new THREE.Matrix4();

  root.traverse((c) => {
    if (!c.isMesh || c.isInstancedMesh || !c.visible) return;
    if (c.userData?.isSnowOnly || c.userData?.isAutumnOnly || c.userData?.noMerge) return;
    if (Array.isArray(c.material) || !c.geometry) return;
    let b = buckets.get(c.material);
    if (!b) {
      b = { mat: c.material, geos: [], receiveShadow: Boolean(c.receiveShadow) };
      buckets.set(c.material, b);
    }
    const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
    if (!g.attributes.position) {
      g.dispose();
      return;
    }
    tmpMat.multiplyMatrices(invRoot, c.matrixWorld);
    g.applyMatrix4(tmpMat);
    if (!g.attributes.normal) g.computeVertexNormals();
    b.geos.push(g);
    if (c.receiveShadow) b.receiveShadow = true;
    toRemove.push(c);
  });

  if (toRemove.length <= 1) {
    buckets.forEach((b) => b.geos.forEach((g) => g.dispose()));
    return;
  }

  const mergedMeshes = [];
  let ok = true;
  for (const b of buckets.values()) {
    if (b.geos.length === 0) continue;
    const anyUv = b.geos.some((g) => Boolean(g.attributes.uv));
    for (const g of b.geos) {
      for (const attr of Object.keys(g.attributes)) {
        if (attr !== 'position' && attr !== 'normal' && !(anyUv && attr === 'uv')) {
          g.deleteAttribute(attr);
        }
      }
      if (anyUv && !g.attributes.uv) {
        const count = g.attributes.position.count;
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
    }
    let merged = null;
    try {
      merged = mergeGeometries(b.geos, false);
    } catch {
      merged = null;
    }
    b.geos.forEach((g) => g.dispose());
    if (!merged) {
      ok = false;
      break;
    }
    const m = new THREE.Mesh(merged, b.mat);
    m.castShadow = castShadow;
    m.receiveShadow = b.receiveShadow;
    m.userData._mergedStatic = true;
    mergedMeshes.push(m);
  }

  if (!ok) {
    mergedMeshes.forEach((m) => m.geometry.dispose());
    return;
  }

  toRemove.forEach((c) => {
    if (c.parent) c.parent.remove(c);
  });
  mergedMeshes.forEach((m) => root.add(m));
}

function classifyTreeVisual(id = '', name = '') {
  const s = `${id} ${name}`.toLowerCase();
  if (s.includes('saule') || s.includes('willow') || s.includes('tree_grand_22')) {
    return { bucket: 'willow', color: 0x5c8a48 };
  }
  if (s.includes('cèdre bleu') || s.includes('tree_26') || s.includes('tree_grand_26')) {
    return { bucket: 'conifer', color: 0x3b6e68 };
  }
  if (s.includes('cyprès') || s.includes('séquoia') || s.includes('sapin') || s.includes('if commun') || s.includes('tree_27') || s.includes('tree_33') || s.includes('tree_grand_24') || s.includes('tree_grand_31')) {
    return { bucket: 'conifer', color: 0x264f33 };
  }
  if (s.includes('cèdre') || s.includes('albizia') || s.includes('tree_25') || s.includes('tree_41') || s.includes('tree_grand_25') || s.includes('tree_grand_41')) {
    return { bucket: 'umbrella', color: s.includes('albizia') ? 0x5b8c48 : 0x2d5836 };
  }
  if (s.includes('prunus') || s.includes('tree_grand_45')) {
    return { bucket: 'blossom', color: 0x7c3048 };
  }
  if (s.includes('cerisier') || s.includes('tree_44')) {
    return { bucket: 'blossom', color: 0xf4a8c0 };
  }
  if (s.includes('mimosa') || s.includes('tree_43')) {
    return { bucket: 'blossom', color: 0xe6c84a };
  }
  if (s.includes('érable japonais') || s.includes('tree_grand_17')) {
    return { bucket: 'round', color: 0xb6422c };
  }
  if (s.includes('bouleau') || s.includes('tree_19') || s.includes('tree_20')) {
    return { bucket: 'round', color: 0x72a346 };
  }
  if (s.includes('magnolia') || s.includes('paulownia') || s.includes('catalpa')) {
    return { bucket: 'round', color: 0x427545 };
  }
  return { bucket: 'round', color: 0x3a6b35 };
}

function createLightweightWildlife(kind) {
  const g = new THREE.Group();
  if (kind === 'swan') {
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 7, 6),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
    );
    body.scale.set(0.85, 0.7, 1.35);
    body.position.y = 0.25;
    g.add(body);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 0.65, 5),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
    );
    neck.position.set(0, 0.62, -0.45);
    neck.rotation.x = 0.25;
    g.add(neck);
    return g;
  }
  if (kind === 'deer') {
    const mat = new THREE.MeshStandardMaterial({ color: 0x9c6b43, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 1.35), mat);
    body.position.y = 1.05;
    g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.65, 0.34), mat);
    head.position.set(0, 1.62, -0.62);
    head.rotation.x = 0.18;
    g.add(head);
    return g;
  }
  // sheep default
  const wool = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.95 });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 0), wool);
  body.scale.set(0.95, 0.85, 1.25);
  body.position.y = 0.62;
  g.add(body);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 6, 5),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
  );
  head.position.set(0, 0.78, -0.58);
  g.add(head);
  return g;
}

export function createWorld(scene, renderer, quality = 'medium', customMap = null) {
  let currentQuality = quality === 'high' ? 'high' : quality === 'low' ? 'low' : 'medium';
  let currentShadowOn = currentQuality === 'high';
  const colliders = [];
  const bridgeZones = [];
  const animatedWildlife = [];
  const cullables = [];
  let envMapTexture = null;
  let terrain = null;
  let env = null;
  let sunDir = null;
  let riverMat = null;
  let placedRoot = null;
  let mergeConnectorsGroup = null;
  let minimapBg = null;
  let cullTimer = 0;

  const hasCustomMap = Boolean(customMap && customMap.format === 'vaelor-map-v1');

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x4b5866, roughness: 0.9, metalness: 0.06 });
  const rockDarkMat = new THREE.MeshStandardMaterial({ color: 0x36414d, roughness: 0.92 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x2f6f44, roughness: 0.9 });
  const ruinMat = new THREE.MeshStandardMaterial({ color: 0xb8ad98, roughness: 0.78 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 });
  const pineMatA = new THREE.MeshStandardMaterial({ color: 0x1b4d3e, roughness: 0.85 });
  const pineMatB = new THREE.MeshStandardMaterial({ color: 0x2c6e49, roughness: 0.82 });

  if (hasCustomMap) {
    // 1. Domaine 3D Sculpted Terrain + Water + Countryside Backdrop
    terrain = new DomaineTerrain(scene, 'loire', 'vaelor');
    terrain.setLiteMode(!currentShadowOn);
    applyCustomTerrain(terrain, customMap.terrain);

    // Swap expensive MeshPhysicalMaterial water plane for lightweight MeshStandardMaterial
    if (terrain.waterPlane && terrain.waterPlane.material) {
      const oldW = terrain.waterPlane.material;
      const fastWater = new THREE.MeshStandardMaterial({
        color: oldW.color ? oldW.color.clone() : 0x155e75,
        roughness: 0.24,
        metalness: 0.22,
        transparent: true,
        opacity: 0.84,
      });
      terrain.waterPlane.material = fastWater;
      terrain.waterPlane.receiveShadow = false;
      oldW.dispose();
    }

    // 2. Domaine Golden Hour Sky Dome, Clouds, PMREM & Lighting
    env = new DomaineEnvironment(scene, renderer, terrain);
    env.setTerrain(terrain);
    env.setPlotSize('royal');
    env.setState(
      customMap.environment || { season: 'spring', weather: 'none', lighting: 'goldenHour' },
      null
    );
    envMapTexture = scene.environment || null;
    if (currentQuality !== 'high') {
      scene.environment = null;
    }
    if (terrain.backdropGroup) terrain.backdropGroup.visible = currentQuality === 'high';
    if (terrain.grassGroup) terrain.grassGroup.visible = currentQuality !== 'low';

    scene.add(env.sun.target);
    sunDir = env.sun.position.clone().normalize();
    env.sun.shadow.mapSize.set(512, 512);
    env.sun.shadow.camera.left = -85;
    env.sun.shadow.camera.right = 85;
    env.sun.shadow.camera.top = 85;
    env.sun.shadow.camera.bottom = -85;
    env.sun.shadow.camera.near = 10;
    env.sun.shadow.camera.far = 320;
    env.sun.shadow.camera.updateProjectionMatrix();
    env.sun.castShadow = currentShadowOn;

    // Preserve MOBA sightline fog while keeping GLSL sky dome & clouds crisp (fog: false)
    scene.fog = new THREE.Fog(
      scene.background.clone(),
      currentQuality === 'low' ? 42 : 52,
      currentQuality === 'low' ? 142 : 168
    );

    setBlenderPostUpgradeHook((g) => {
      env.applyToObjects(g);
      mergeStaticGroup(g, currentShadowOn);
      g.traverse((c) => {
        if (c.isMesh && !c.userData.isSnowOnly) c.castShadow = currentShadowOn;
      });
    });
  } else {
    // Legacy flat procedural arena fallback
    const groundTex = createGroundTexture();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(MAP_CONFIG.size, MAP_CONFIG.size),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92, metalness: 0.02 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    riverMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.42,
      roughness: 0.14,
      metalness: 0.36,
    });
    const riverLen = Math.hypot(464, 464);
    const riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(19.0, riverLen), riverMat);
    riverMesh.rotation.x = -Math.PI / 2;
    riverMesh.rotation.z = Math.PI / 4;
    riverMesh.position.y = 0.04;
    scene.add(riverMesh);

    const wfMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55 });
    [
      [-234, -234, -Math.PI / 4],
      [234, 234, -Math.PI / 4],
    ].forEach(([wx, wz, rot]) => {
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(20, 22), wfMat);
      wf.position.set(wx, 11, wz);
      wf.rotation.y = rot;
      scene.add(wf);
    });

    const half = MAP_CONFIG.half;
    [
      { x: 0, z: -half - 5, w: MAP_CONFIG.size + 22, d: 10 },
      { x: 0, z: half + 5, w: MAP_CONFIG.size + 22, d: 10 },
      { x: -half - 5, z: 0, w: 10, d: MAP_CONFIG.size + 22 },
      { x: half + 5, z: 0, w: 10, d: MAP_CONFIG.size + 22 },
    ].forEach((s) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(s.w, 20, s.d), rockDarkMat);
      m.position.set(s.x, 10, s.z);
      m.receiveShadow = true;
      scene.add(m);
    });

    const rimGroup = new THREE.Group();
    for (let p = -210; p <= 210; p += 32) {
      addStylizedTree(rimGroup, p, 19, -half - 4, 1.55, trunkMat, pineMatA, pineMatB, Math.abs(p));
      addStylizedTree(rimGroup, p, 19, half + 4, 1.55, trunkMat, pineMatA, pineMatB, Math.abs(p) + 1);
      addStylizedTree(rimGroup, -half - 4, 19, p, 1.55, trunkMat, pineMatA, pineMatB, Math.abs(p));
      addStylizedTree(rimGroup, half + 4, 19, p, 1.55, trunkMat, pineMatA, pineMatB, Math.abs(p) + 1);
    }
    scene.add(rimGroup);
  }

  // Terrain elevation helpers (available before placing Vaelor gameplay structures)
  const getRawTerrainY = (x, z) => (terrain ? terrain.getHeight(x, z) : 0);

  const getGroundY = (x, z) => {
    if (!terrain) return 0;
    let y = Math.max(terrain.getHeight(x, z), WATER_SURFACE_Y - 0.18);
    for (let i = 0; i < bridgeZones.length; i++) {
      const b = bridgeZones[i];
      const dx = x - b.x;
      const dz = z - b.z;
      const lx = dx * b.cos - dz * b.sin;
      const lz = dx * b.sin + dz * b.cos;
      const spanHalf = b.hx + 0.8;
      if (Math.abs(lx) <= spanHalf && Math.abs(lz) <= b.hz + 0.4) {
        const arch = Math.cos((lx / spanHalf) * Math.PI * 0.5);
        y = Math.max(y, WATER_SURFACE_Y + 0.35 + arch * 1.15);
      }
    }
    return y;
  };

  // 3. Place Custom Domaine Objects (instanced trees/plants, lightweight wildlife, auto-merged landmarks)
  if (hasCustomMap && Array.isArray(customMap.objects)) {
    placedRoot = new THREE.Group();
    placedRoot.name = 'vaelor-custom-objects';
    scene.add(placedRoot);

    mergeConnectorsGroup = new THREE.Group();
    mergeConnectorsGroup.name = 'vaelor-merge-connectors';
    scene.add(mergeConnectorsGroup);

    const landmarkEntries = [];
    const treeBuckets = { trunk: [], round: [], willow: [], conifer: [], umbrella: [], blossom: [] };
    const plantBuckets = { tuft: [], cone: [], hedge: [] };

    customMap.objects.forEach((o, idx) => {
      const x = Number(o.x) || 0;
      const z = Number(o.z) || 0;
      const rot = Number(o.rot) || 0;
      const scale = Number(o.scale) || 1;
      const w = Number(o.w) || 0;
      const d = Number(o.d) || 0;
      const baseY = terrain.getHeight(x, z);

      // Custom medieval 3D props added from Vaelor Map Studio
      const medDef = MEDIEVAL_BY_ID.get(o.id);
      if (medDef) {
        const obj = buildMedievalPropMesh(medDef);
        obj.position.set(x, baseY, z);
        obj.rotation.y = rot;
        obj.scale.setScalar(scale);
        placedRoot.add(obj);
        env.applyToObjects(obj);
        mergeStaticGroup(obj, currentShadowOn);
        cullables.push({ obj, x, z, maxDist: 175 });
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        if (medDef.kind !== 'banner' && medDef.kind !== 'brazier' && medDef.kind !== 'prop') {
          const medW = w || medDef.w * scale;
          const medD = d || medDef.d * scale;
          colliders.push({
            type: medDef.kind === 'tower_prop' || medDef.kind === 'tent' ? 'circle' : 'obb',
            x,
            z,
            r: Math.max(1.2, medW * 0.44),
            hx: Math.max(0.5, medW * 0.46),
            hz: Math.max(0.5, medD * 0.46),
            cos,
            sin,
            blocksCamera: Boolean(medDef.blocksCamera),
          });
        }
        return;
      }

      const def = getCatalogById(o.id);
      if (!def) return;

      // Replace modern cars/vans/trucks with medieval Horse & Carriages
      if (VEHICLE_KINDS.has(def.kind)) {
        const carriageId = idx % 2 === 0 ? 'med_carriage_wood' : 'med_war_wagon';
        const cDef = MEDIEVAL_BY_ID.get(carriageId);
        const obj = buildMedievalPropMesh(cDef);
        obj.position.set(x, baseY, z);
        obj.rotation.y = rot;
        obj.scale.setScalar(scale);
        placedRoot.add(obj);
        env.applyToObjects(obj);
        mergeStaticGroup(obj, currentShadowOn);
        cullables.push({ obj, x, z, maxDist: 175 });
        colliders.push({
          type: 'obb',
          x,
          z,
          hx: Math.max(0.8, cDef.w * scale * 0.46),
          hz: Math.max(1.2, cDef.d * scale * 0.46),
          cos: Math.cos(rot),
          sin: Math.sin(rot),
          blocksCamera: false,
        });
        return;
      }
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);

      if (def.kind === 'tree') {
        const cls = classifyTreeVisual(o.id, o.name || def.name);
        const effW = w || 4.0;
        const hScale = Math.max(0.75, Math.min(2.1, effW / 3.8));
        treeBuckets.trunk.push({ x, y: baseY, z, rot, sx: Math.max(0.65, hScale * 0.9), sy: hScale, sz: Math.max(0.65, hScale * 0.9), color: 0x5c3d28 });
        treeBuckets[cls.bucket].push({ x, y: baseY, z, rot, sx: Math.max(0.7, effW / 3.8), sy: hScale, sz: Math.max(0.7, effW / 3.8), color: cls.color });
        colliders.push({
          type: 'circle',
          x,
          z,
          r: Math.max(0.55, Math.min(1.45, Math.min(w || 4, d || 4) * 0.19)),
          blocksCamera: false,
        });
        return;
      }

      if (def.kind === 'plant') {
        const isHedge = /^plant_6_/.test(o.id) || def.params?.ptype === 'hedge';
        const isCone = /^plant_1_/.test(o.id) || def.params?.ptype === 'box_cone';
        if (isHedge) {
          plantBuckets.hedge.push({ x, y: baseY, z, rot, sx: (w || 4) / 4, sy: Math.max(0.8, scale), sz: (d || 1.2) / 1.2, color: 0x305d34 });
          colliders.push({
            type: 'obb',
            x,
            z,
            hx: Math.max(0.4, (w || 4) * 0.42),
            hz: Math.max(0.35, (d || 1.2) * 0.38),
            cos,
            sin,
            blocksCamera: false,
          });
        } else if (isCone) {
          plantBuckets.cone.push({ x, y: baseY, z, rot, sx: scale, sy: scale, sz: scale, color: 0x2e6036 });
        } else {
          const isStipa = /^plant_27_/.test(o.id);
          const ps = Math.max(0.7, (w || 2) / 2.2);
          plantBuckets.tuft.push({ x, y: baseY, z, rot, sx: ps, sy: ps * 0.72, sz: ps, color: isStipa ? 0xc2b26e : 0x3d733e });
        }
        return;
      }

      if (WILDLIFE_KINDS.has(def.kind)) {
        const obj = createLightweightWildlife(def.kind);
        obj.position.set(x, baseY, z);
        obj.rotation.y = rot;
        obj.scale.setScalar(scale);
        placedRoot.add(obj);
        const wlIdx = animatedWildlife.length;
        animatedWildlife.push({
          obj,
          baseY,
          baseRot: rot,
          kind: def.kind,
          phase: idx * 1.7,
          culled: false,
        });
        cullables.push({ obj, x, z, maxDist: 115, wlIndex: wlIdx });
        return;
      }

      landmarkEntries.push({
        uid: `cm-${idx}`,
        id: o.id,
        x,
        z,
        rot,
        scale,
        w,
        d,
        def,
      });
    });

    // Build 6 opaque InstancedMeshes for all trees
    const buildInst = (list, geo, mat, name) => {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      im.name = name;
      im.castShadow = false;
      im.receiveShadow = false;
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.rot, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        col.setHex(it.color);
        im.setColorAt(i, col);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      placedRoot.add(im);
      return im;
    };

    const treeMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.0 });
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 3.6, 5);
    trunkGeo.translate(0, 1.8, 0);
    buildInst(treeBuckets.trunk, trunkGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 }), 'inst-tree-trunks');

    const roundGeo = new THREE.IcosahedronGeometry(2.1, 0);
    roundGeo.scale(1.05, 0.88, 1.05);
    roundGeo.translate(0, 4.4, 0);
    buildInst(treeBuckets.round, roundGeo, treeMat, 'inst-tree-round');

    const willowGeo = new THREE.DodecahedronGeometry(2.6, 0);
    willowGeo.scale(1.12, 1.15, 1.12);
    willowGeo.translate(0, 3.7, 0);
    buildInst(treeBuckets.willow, willowGeo, treeMat, 'inst-tree-willow');

    const coniferGeo = new THREE.ConeGeometry(1.75, 6.4, 6);
    coniferGeo.translate(0, 4.6, 0);
    buildInst(treeBuckets.conifer, coniferGeo, treeMat, 'inst-tree-conifer');

    const umbrellaGeo = new THREE.CylinderGeometry(2.7, 1.85, 2.2, 7);
    umbrellaGeo.translate(0, 4.8, 0);
    buildInst(treeBuckets.umbrella, umbrellaGeo, treeMat, 'inst-tree-umbrella');

    const blossomGeo = new THREE.DodecahedronGeometry(1.95, 0);
    blossomGeo.scale(1.08, 0.82, 1.08);
    blossomGeo.translate(0, 4.1, 0);
    buildInst(treeBuckets.blossom, blossomGeo, treeMat, 'inst-tree-blossom');

    // Build 3 opaque InstancedMeshes for all plants
    const tuftGeo = new THREE.DodecahedronGeometry(1.0, 0);
    tuftGeo.scale(1.15, 0.55, 1.15);
    tuftGeo.translate(0, 0.42, 0);
    buildInst(plantBuckets.tuft, tuftGeo, treeMat, 'inst-plant-tuft');

    const coneGeo = new THREE.ConeGeometry(0.75, 2.1, 6);
    coneGeo.translate(0, 1.05, 0);
    buildInst(plantBuckets.cone, coneGeo, treeMat, 'inst-plant-cone');

    const hedgeGeo = new THREE.BoxGeometry(4.0, 1.65, 1.2);
    hedgeGeo.translate(0, 0.82, 0);
    buildInst(plantBuckets.hedge, hedgeGeo, treeMat, 'inst-plant-hedge');

    const { flagsMap, connectors } = computeAllBuildingMerges(landmarkEntries, getCatalogById, true);

    landmarkEntries.forEach((entry) => {
      const def = entry.def;
      const fp = getItemFootprint(def) || { w: 4, d: 4 };
      const wEff = entry.w || fp.w * entry.scale;
      const dEff = entry.d || fp.d * entry.scale;
      const fl = MERGEABLE_KINDS.has(def.kind) ? (flagsMap.get(entry.uid) || null) : null;

      const obj = createAssetObject(def, { lighting: env.lighting }, fl);
      const baseY = terrain.getHeight(entry.x, entry.z);
      obj.position.set(entry.x, baseY, entry.z);
      obj.rotation.y = entry.rot;
      obj.scale.setScalar(entry.scale);
      placedRoot.add(obj);
      env.applyToObjects(obj);
      mergeStaticGroup(obj, currentShadowOn);
      obj.traverse((c) => {
        if (c.isMesh && !c.userData.isSnowOnly) {
          c.castShadow = currentShadowOn;
          c.receiveShadow = true;
        }
      });
      cullables.push({ obj, x: entry.x, z: entry.z, maxDist: 180 });

      const cos = Math.cos(entry.rot);
      const sin = Math.sin(entry.rot);

      if (def.kind === 'bridge') {
        bridgeZones.push({
          x: entry.x,
          z: entry.z,
          rot: entry.rot,
          cos,
          sin,
          hx: (entry.w || 8) * 0.5,
          hz: (entry.d || 3.2) * 0.52,
          baseY,
        });
      } else if (BUILDING_KINDS.has(def.kind)) {
        colliders.push({
          type: 'obb',
          x: entry.x,
          z: entry.z,
          hx: Math.max(0.8, wEff * 0.46),
          hz: Math.max(0.8, dEff * 0.46),
          cos,
          sin,
          blocksCamera: true,
        });
      } else if (ROUND_TOWER_KINDS.has(def.kind)) {
        colliders.push({
          type: 'circle',
          x: entry.x,
          z: entry.z,
          r: Math.max(1.2, wEff * 0.44),
          blocksCamera: true,
        });
      } else if (VEHICLE_KINDS.has(def.kind)) {
        colliders.push({
          type: 'obb',
          x: entry.x,
          z: entry.z,
          hx: Math.max(0.6, (entry.w || 2.2) * 0.45),
          hz: Math.max(0.9, (entry.d || 5.4) * 0.45),
          cos,
          sin,
          blocksCamera: false,
        });
      } else if (def.kind === 'well') {
        colliders.push({
          type: 'circle',
          x: entry.x,
          z: entry.z,
          r: 1.25,
          blocksCamera: false,
        });
      }
    });

    for (const desc of connectors) {
      const cObj = createCornerSolderObject(desc, { lighting: env.lighting });
      cObj.position.set(desc.x, terrain.getHeight(desc.x, desc.z), desc.z);
      mergeConnectorsGroup.add(cObj);
      env.applyToObjects(cObj);
    }

    minimapBg = bakeCustomMinimap(terrain, customMap);
  }

  // 8 Citadel Fortress Walls enclosing Dawn & Dusk bases (warm French limestone + corner turrets & spires)
  // When customMap supplies its own château walls (replaceCitadelWalls), keep the colliders only to avoid Z-fighting.
  const replaceCitadelWalls = hasCustomMap && Boolean(customMap.replaceCitadelWalls);
  MAP_CONFIG.citadelWalls.forEach((w) => {
    if (!replaceCitadelWalls) {
      const isBlue = w.team === 'blue';
      const gy = getGroundY(w.x, w.z);
      const stone = new THREE.MeshStandardMaterial({ color: isBlue ? 0xe3d8c3 : 0xe9d6c0, roughness: 0.78 });
      const trim = new THREE.MeshStandardMaterial({ color: isBlue ? 0x1e3a8a : 0x9c3d28, roughness: 0.5, metalness: 0.25 });
      const roof = new THREE.MeshStandardMaterial({ color: isBlue ? 0x1e3a5f : 0xc26d27, roughness: 0.42, metalness: isBlue ? 0.25 : 0.48 });
      const flagMat = new THREE.MeshStandardMaterial({ color: isBlue ? 0x2563eb : 0xdc2626, side: THREE.DoubleSide, roughness: 0.72 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.28 });

      const wall = new THREE.Mesh(new THREE.BoxGeometry(w.w, w.h, w.d), stone);
      wall.position.set(w.x, gy + w.h * 0.5, w.z);
      wall.castShadow = currentShadowOn;
      wall.receiveShadow = true;
      scene.add(wall);

      const cornice = new THREE.Mesh(new THREE.BoxGeometry(w.w + 0.6, 1.1, w.d + 0.6), trim);
      cornice.position.set(w.x, gy + w.h + 0.25, w.z);
      scene.add(cornice);

      const alongX = w.w >= w.d;
      const len = alongX ? w.w : w.d;
      const count = Math.max(2, Math.floor(len / 5));
      for (let i = 0; i < count; i++) {
        const offset = -len * 0.5 + (i + 0.5) * (len / count);
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(alongX ? 2.4 : w.w * 0.9, 1.4, alongX ? w.d * 0.9 : 2.4), stone);
        merlon.position.set(alongX ? w.x + offset : w.x, gy + w.h + 1.4, alongX ? w.z : w.z + offset);
        scene.add(merlon);
      }

      // Add scenic medieval round turrets at both ends of every wall segment (slate spires for Dawn, golden domes for Dusk)
      [-len * 0.48, len * 0.48].forEach((endOff) => {
        const tx = alongX ? w.x + endOff : w.x;
        const tz = alongX ? w.z : w.z + endOff;
        const turH = w.h + 4.2;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, turH, 9), stone);
        cyl.position.set(tx, gy + turH * 0.5, tz);
        cyl.castShadow = currentShadowOn;
        cyl.receiveShadow = true;
        scene.add(cyl);

        const band = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 3.4, 1.0, 9), trim);
        band.position.set(tx, gy + turH - 0.1, tz);
        scene.add(band);

        const cap = isBlue
          ? new THREE.Mesh(new THREE.ConeGeometry(4.1, 7.6, 9), roof)
          : new THREE.Mesh(new THREE.SphereGeometry(3.45, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), roof);
        cap.position.set(tx, gy + turH + (isBlue ? 3.8 : 0.3), tz);
        scene.add(cap);

        const poleTop = gy + turH + (isBlue ? 8.8 : 5.2);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.8, 5), goldMat);
        pole.position.set(tx, poleTop - 1.0, tz);
        scene.add(pole);

        const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.1), flagMat);
        flag.position.set(tx + 1.3, poleTop - 0.2, tz);
        scene.add(flag);
      });

      // Hanging wall banner in center of each citadel wall
      const b = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5.2), flagMat);
      b.position.set(alongX ? w.x : w.x + (w.x < 0 ? w.d * 0.5 + 0.18 : -w.d * 0.5 - 0.18), gy + w.h * 0.62, alongX ? w.z + (w.z < 0 ? w.d * 0.5 + 0.18 : -w.d * 0.5 - 0.18) : w.z);
      if (!alongX) b.rotation.y = Math.PI / 2;
      scene.add(b);
    }

    colliders.push({
      type: 'box',
      minX: w.x - w.w / 2,
      maxX: w.x + w.w / 2,
      minZ: w.z - w.d / 2,
      maxZ: w.z + w.d / 2,
      blocksCamera: true,
    });
  });

  // Walkable 3D Cyclops Cavern (carved stone arch, vaulted rock roof, glowing torches & open interior!)
  if (MAP_CONFIG.cyclopsCave) {
    const cv = MAP_CONFIG.cyclopsCave;
    const gy = getGroundY(cv.x, cv.z);
    const caveGroup = new THREE.Group();
    caveGroup.position.set(cv.x, gy, cv.z);
    caveGroup.rotation.y = cv.rotY;

    const cliffDarkMat = new THREE.MeshStandardMaterial({ color: 0x333c47, roughness: 0.94, metalness: 0.06 });
    const cliffMidMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9, metalness: 0.05 });
    const caveFloorMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.96 });
    const mossCapMat = new THREE.MeshStandardMaterial({ color: 0x2f633a, roughness: 0.92 });
    const torchWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const crystalCavMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });

    // Dark cavern chamber floor disc
    const floor = new THREE.Mesh(new THREE.CircleGeometry(10.8, 22), caveFloorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.08;
    floor.receiveShadow = true;
    caveGroup.add(floor);

    // Curved horseshoe of rugged granite cliff walls (open front mouth at +Z, ~11m wide!)
    const cosC = Math.cos(cv.rotY);
    const sinC = Math.sin(cv.rotY);
    const wallRocks = [
      // Left wall
      { lx: -8.6, lz: 5.0, r: 3.4, sy: 1.55, col: 3.2 },
      { lx: -10.0, lz: 0.4, r: 3.8, sy: 1.7, col: 3.6 },
      { lx: -8.6, lz: -5.2, r: 4.1, sy: 1.75, col: 3.9 },
      // Back wall
      { lx: -4.2, lz: -9.4, r: 4.5, sy: 1.85, col: 4.2 },
      { lx: 0.0, lz: -10.4, r: 4.8, sy: 1.95, col: 4.5 },
      { lx: 4.2, lz: -9.4, r: 4.5, sy: 1.85, col: 4.2 },
      // Right wall
      { lx: 8.6, lz: -5.2, r: 4.1, sy: 1.75, col: 3.9 },
      { lx: 10.0, lz: 0.4, r: 3.8, sy: 1.7, col: 3.6 },
      { lx: 8.6, lz: 5.0, r: 3.4, sy: 1.55, col: 3.2 },
    ];
    wallRocks.forEach((rk, i) => {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rk.r, 0),
        i % 2 === 0 ? cliffDarkMat : cliffMidMat
      );
      m.scale.set(1.08, rk.sy, 1.08);
      m.position.set(rk.lx, rk.r * rk.sy * 0.56, rk.lz);
      m.rotation.set(i * 0.3, i * 0.9, 0.12);
      m.castShadow = currentShadowOn;
      m.receiveShadow = true;
      caveGroup.add(m);

      // World-space wall collider (blocksCamera: false so camera stays smooth inside the cave!)
      const wx = cv.x + rk.lx * cosC + rk.lz * sinC;
      const wz = cv.z - rk.lx * sinC + rk.lz * cosC;
      colliders.push({ type: 'circle', x: wx, z: wz, r: rk.col, blocksCamera: false });
    });

    // High vaulted rock roof dome + mossy summit cap (plenty of headroom above the ~8.4m Cyclops!)
    [
      { lx: 0, ly: 13.0, lz: -3.2, sx: 11.6, sy: 3.6, sz: 9.4 },
      { lx: -5.6, ly: 11.4, lz: 1.6, sx: 5.2, sy: 3.2, sz: 6.4 },
      { lx: 5.6, ly: 11.4, lz: 1.6, sx: 5.2, sy: 3.2, sz: 6.4 },
      // Entrance stone lintel arch (+Z)
      { lx: 0, ly: 11.8, lz: 6.4, sx: 7.8, sy: 2.3, sz: 3.2 },
    ].forEach((rf, i) => {
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), i === 3 ? cliffMidMat : cliffDarkMat);
      b.scale.set(rf.sx, rf.sy, rf.sz);
      b.position.set(rf.lx, rf.ly, rf.lz);
      b.rotation.y = i * 0.4;
      caveGroup.add(b);
    });

    // Mossy hillside crest atop the cave roof
    const mossCap = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8, 0), mossCapMat);
    mossCap.scale.set(1.55, 0.45, 1.28);
    mossCap.position.set(0, 15.4, -2.5);
    caveGroup.add(mossCap);

    // Jagged stalactite teeth hanging from the cave mouth arch
    [-4.4, -2.1, 0.3, 2.5, 4.5].forEach((sx, i) => {
      const stal = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.7 + (i % 2) * 0.6, 5), cliffDarkMat);
      stal.rotation.x = Math.PI;
      stal.position.set(sx, 9.9, 6.7);
      caveGroup.add(stal);
    });

    // Twin flaming cavern entrance braziers flanking the open mouth
    [-6.6, 6.6].forEach((bx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.4, 6), torchWoodMat);
      post.position.set(bx, 1.2, 8.2);
      caveGroup.add(post);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.35, 0.48, 7), cliffMidMat);
      bowl.position.set(bx, 2.45, 8.2);
      caveGroup.add(bowl);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.25, 6), flameMat);
      flame.position.set(bx, 3.25, 8.2);
      caveGroup.add(flame);
    });

    // Glowing crimson-rose crystals lining the dark cavern interior
    [[-6.4, -2.8], [6.4, -2.8], [-3.2, -6.8], [3.2, -6.8], [0, -7.2]].forEach(([cx, cz], i) => {
      const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.68 + (i % 2) * 0.25, 0), crystalCavMat);
      crys.scale.set(0.65, 1.65, 0.65);
      crys.position.set(cx, 1.1, cz);
      crys.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.22;
      caveGroup.add(crys);
    });

    // Overhead landmark sign above cave archway
    const caveSign = makeLabelSprite(9.0, 1.65);
    caveSign.setText('CYCLOPS CAVE', '#fb7185');
    caveSign.sprite.position.set(0, 17.5, 4.5);
    caveGroup.add(caveSign.sprite);

    scene.add(caveGroup);
    cullables.push({ obj: caveGroup, x: cv.x, z: cv.z, maxDist: 175 });
  }

  // 22 Default Boxy Jungle Cliffs (skipped when customMap replaces default obstacles)
  const replaceDefaults = hasCustomMap && customMap.replaceDefaultObstacles !== false;
  if (!replaceDefaults) {
    MAP_CONFIG.obstacles.forEach((o, idx) => {
      const h = o.h || 11;
      const g = new THREE.Group();
      g.position.set(o.x, getGroundY(o.x, o.z), o.z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(o.w, h * 0.68, o.d), rockDarkMat);
      base.position.y = h * 0.34;
      base.castShadow = currentShadowOn;
      base.receiveShadow = true;
      g.add(base);

      const top = new THREE.Mesh(new THREE.BoxGeometry(o.w * 0.9, h * 0.36, o.d * 0.9), rockMat);
      top.position.y = h * 0.82;
      top.castShadow = currentShadowOn;
      top.receiveShadow = true;
      g.add(top);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(o.w * 0.86, 1.0, o.d * 0.86), mossMat);
      cap.position.y = h + 0.35;
      cap.receiveShadow = true;
      g.add(cap);

      if (o.ruin) {
        const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 6.2, 7), ruinMat);
        col1.position.set(-o.w * 0.2, h + 3.6, -o.d * 0.15);
        col1.castShadow = currentShadowOn;
        g.add(col1);
        const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 4.4, 7), ruinMat);
        col2.position.set(o.w * 0.22, h + 2.7, o.d * 0.15);
        col2.castShadow = currentShadowOn;
        g.add(col2);
        const brokenLintel = new THREE.Mesh(new THREE.BoxGeometry(Math.min(o.w * 0.55, 8.5), 1.3, 1.8), ruinMat);
        brokenLintel.position.set(-o.w * 0.04, h + 6.7, -o.d * 0.04);
        brokenLintel.rotation.y = 0.45;
        brokenLintel.rotation.z = -0.08;
        g.add(brokenLintel);
      }

      const treeCount = o.trees || 3;
      for (let t = 0; t < treeCount; t++) {
        const ang = (t / treeCount) * Math.PI * 2 + idx * 0.7;
        const rx = Math.cos(ang) * (o.w * 0.26);
        const rz = Math.sin(ang) * (o.d * 0.26);
        const sc = 1.05 + ((idx + t) % 3) * 0.28;
        addStylizedTree(g, rx, h + 0.6, rz, sc, trunkMat, pineMatA, pineMatB, idx + t);
      }

      scene.add(g);
      colliders.push({
        type: 'box',
        minX: o.x - o.w / 2,
        maxX: o.x + o.w / 2,
        minZ: o.z - o.d / 2,
        maxZ: o.z + o.d / 2,
        blocksCamera: true,
      });
    });
  }

  // 6 Mid-Lane Tactical Cover Piers
  MAP_CONFIG.coverPiers.forEach((p) => {
    const g = new THREE.Group();
    g.position.set(p.x, getGroundY(p.x, p.z), p.z);
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.85, p.r, p.h, 8), ruinMat);
    pier.position.y = p.h * 0.5;
    pier.castShadow = currentShadowOn;
    pier.receiveShadow = true;
    g.add(pier);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(p.r * 0.9, 0.14, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = p.h * 0.7;
    g.add(band);

    const topCap = new THREE.Mesh(new THREE.OctahedronGeometry(p.r * 0.65, 0), rockMat);
    topCap.position.y = p.h + 0.55;
    g.add(topCap);

    scene.add(g);
    colliders.push({ type: 'circle', x: p.x, z: p.z, r: p.r, blocksCamera: true });
  });

  // 12 Overhead Walk-Under Fantasy Archways (pillars extend below y=0 to root into riverbed)
  MAP_CONFIG.archways.forEach((a) => {
    const g = new THREE.Group();
    const ay = Math.max(getRawTerrainY(a.x, a.z), WATER_SURFACE_Y);
    g.position.set(a.x, ay, a.z);
    g.rotation.y = a.rotY;

    const isBlue = a.team === 'blue';
    const isRed = a.team === 'red';
    const archStone = new THREE.MeshStandardMaterial({
      color: isBlue ? 0xe3d8c3 : isRed ? 0xe8d4be : 0xd0c2a8,
      roughness: 0.78,
    });
    const spireRoofMat = new THREE.MeshStandardMaterial({
      color: isBlue ? 0x1e3a5f : isRed ? 0xb45309 : 0x475569,
      roughness: 0.48,
      metalness: isRed ? 0.35 : 0.2,
    });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    const bannerMat = new THREE.MeshStandardMaterial({
      color: isBlue ? 0x2563eb : isRed ? 0xb91c1c : 0xd97706,
      emissive: isBlue ? 0x1e3a8a : isRed ? 0x7f1d1d : 0x78350f,
      emissiveIntensity: 0.2,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });

    const halfSpan = a.span * 0.5;
    const h = a.h || 12;
    const skirt = 2.2;

    [-halfSpan, halfSpan].forEach((lx) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, h + skirt, 3.8), archStone);
      pillar.position.set(lx, h * 0.5 - skirt * 0.5, 0);
      pillar.castShadow = currentShadowOn;
      pillar.receiveShadow = true;
      g.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.2, 4.6), rockMat);
      cap.position.set(lx, h + 0.4, 0);
      g.add(cap);

      // Flanking miniature turret spires atop bridge/gate pillars
      const spire = isRed
        ? new THREE.Mesh(new THREE.SphereGeometry(2.1, 8, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), spireRoofMat)
        : new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.8, 8), spireRoofMat);
      spire.position.set(lx, h + (isRed ? 1.1 : 3.4), 0);
      g.add(spire);

      // Warm iron road lantern glowing on each pillar side facing the road
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 7, 7), lanternMat);
      lamp.position.set(lx + (lx < 0 ? 1.9 : -1.9), 4.6, 0);
      g.add(lamp);

      const wx = a.x + lx * Math.cos(a.rotY);
      const wz = a.z - lx * Math.sin(a.rotY);
      colliders.push({ type: 'circle', x: wx, z: wz, r: 1.55, blocksCamera: false });
    });

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(a.span + 5.0, 5.2, 4.4), archStone);
    lintel.position.set(0, 13.2, 0);
    lintel.castShadow = currentShadowOn;
    g.add(lintel);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(10.0, 2.6, 5.0), bannerMat);
    crest.position.set(0, 16.4, 0);
    g.add(crest);

    [-a.span * 0.26, a.span * 0.26].forEach((bx) => {
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.6), bannerMat);
      banner.position.set(bx, 9.0, 0);
      g.add(banner);
    });

    scene.add(g);
  });

  // 36 Dense Stealth Brush Patches
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.88 });
  const bushTipMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.84, transparent: true, opacity: 0.9 });
  const bushGroups = [];
  MAP_CONFIG.brushes.forEach((b) => {
    const g = new THREE.Group();
    g.position.set(b.x, getGroundY(b.x, b.z), b.z);
    const pad = new THREE.Mesh(
      new THREE.CircleGeometry(b.r, 18),
      new THREE.MeshBasicMaterial({ color: 0x0f3f22, transparent: true, opacity: 0.56 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.06;
    g.add(pad);

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const dist = i < 2 ? i * 1.1 : b.r * 0.58;
      const h = 2.4 + (i % 3) * 0.45;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(1.3, h, 5), i % 2 === 0 ? bushMat : bushTipMat);
      tuft.position.set(Math.cos(ang) * dist, h * 0.46, Math.sin(ang) * dist);
      tuft.rotation.y = ang;
      g.add(tuft);
    }
    scene.add(g);
    bushGroups.push(g);
    cullables.push({ obj: g, x: b.x, z: b.z, maxDist: 115 });
  });

  // Open-Air Holy Sanctuary ("Great Sept") healing temples at Dawn & Dusk bases
  const makeFountain = (pos, color, isBlueTeam) => {
    const g = new THREE.Group();
    const gy = getGroundY(pos.x, pos.z);
    g.position.set(pos.x, gy, pos.z);

    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.42, metalness: 0.08 });
    const marbleDark = new THREE.MeshStandardMaterial({ color: 0xd6ccb8, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b84c, emissive: 0x926512, emissiveIntensity: 0.22, metalness: 0.78, roughness: 0.22 });
    const glassColor = isBlueTeam ? 0x60a5fa : 0xfb7185;
    const glassMat = new THREE.MeshStandardMaterial({
      color: glassColor,
      emissive: glassColor,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.52,
      roughness: 0.15,
      side: THREE.DoubleSide,
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const septR = MAP_CONFIG.fountainRadius * 0.88; // ~13.2m wide open sanctuary

    // Raised marble octagonal dais (walkable thin lip)
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(septR, septR + 0.9, 0.22, 14), marbleMat);
    floor.position.y = 0.06;
    floor.receiveShadow = true;
    g.add(floor);

    // Glowing holy healing pool & 7-pointed star floor inlay
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(MAP_CONFIG.fountainRadius * 0.68, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.26, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.2;
    g.add(disc);

    const star = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.05, 7),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
    );
    star.rotation.x = -Math.PI / 2;
    star.position.y = 0.21;
    g.add(star);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(MAP_CONFIG.fountainRadius * 0.68, 0.24, 8, 42),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.24;
    g.add(ring);

    // 7 Soaring Fluted Marble Columns, Gothic Stained-Glass Clerestory & Sanctuary Braziers (open wide entrances!)
    const colH = 12.0;
    const domeBaseY = colH + 1.0;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const cx = Math.cos(a) * septR;
      const cz = Math.sin(a) * septR;

      const colPlinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 1.1, 8), marbleDark);
      colPlinth.position.set(cx, 0.55, cz);
      g.add(colPlinth);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.86, colH, 10), marbleMat);
      pillar.position.set(cx, 1.1 + colH * 0.5, cz);
      pillar.castShadow = currentShadowOn;
      g.add(pillar);

      const capital = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.78, 0.85, 8), goldMat);
      capital.position.set(cx, domeBaseY, cz);
      g.add(capital);

      // Curved golden dome rib sweeping up to the central oculus lantern
      const rib = new THREE.Mesh(new THREE.TorusGeometry(septR, 0.26, 6, 20, Math.PI * 0.42), goldMat);
      rib.position.y = domeBaseY;
      rib.rotation.y = -a;
      rib.rotation.z = Math.PI * 0.08;
      g.add(rib);

      // Soft warm candle brazier tucked slightly beside each column
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.5, 6), goldMat);
      stand.position.set(Math.cos(a) * (septR - 1.9), 0.75, Math.sin(a) * (septR - 1.9));
      g.add(stand);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 6), flameMat);
      flame.position.set(Math.cos(a) * (septR - 1.9), 1.8, Math.sin(a) * (septR - 1.9));
      g.add(flame);

      // Floating high stained-glass arch ribbon between columns (well above camera sightlines!)
      const nextA = ((i + 1) / 7) * Math.PI * 2;
      const midA = (a + nextA) * 0.5;
      const chord = 2 * septR * Math.sin(Math.PI / 7);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(chord, 1.35, 0.9), marbleMat);
      lintel.position.set(Math.cos(midA) * septR * Math.cos(Math.PI / 7), domeBaseY + 0.1, Math.sin(midA) * septR * Math.cos(Math.PI / 7));
      lintel.rotation.y = -midA + Math.PI / 2;
      g.add(lintel);

      const pane = new THREE.Mesh(new THREE.BoxGeometry(chord * 0.72, 2.2, 0.18), glassMat);
      pane.position.set(Math.cos(midA) * septR * Math.cos(Math.PI / 7), domeBaseY + 1.85, Math.sin(midA) * septR * Math.cos(Math.PI / 7));
      pane.rotation.y = -midA + Math.PI / 2;
      g.add(pane);
    }

    // Open upper circular cornice ring & gilded Great-Sept lantern crown floating over the center
    const drumRing = new THREE.Mesh(new THREE.TorusGeometry(septR, 0.55, 8, 28), marbleMat);
    drumRing.rotation.x = Math.PI / 2;
    drumRing.position.y = domeBaseY + 0.1;
    g.add(drumRing);

    const oculus = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.42, 8, 21), goldMat);
    oculus.rotation.x = Math.PI / 2;
    oculus.position.y = domeBaseY + septR * 0.94;
    g.add(oculus);

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 4.2, 7), goldMat);
    lantern.position.y = domeBaseY + septR * 0.94 + 2.4;
    g.add(lantern);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5.2, 7), marbleMat);
    spire.position.y = domeBaseY + septR * 0.94 + 7.1;
    g.add(spire);

    // Subtle sunlit halo chandelier hanging softly above the healing pool
    const chandelier = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.14, 6, 21), goldMat);
    chandelier.rotation.x = Math.PI / 2;
    chandelier.position.y = 8.4;
    g.add(chandelier);

    // Soft vertical shaft of warm holy light (additive-feel translucent cylinder, zero depth write)
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 5.2, domeBaseY + 10, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: isBlueTeam ? 0xbae6fd : 0xfde68a, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = (domeBaseY + 10) * 0.5;
    g.add(beam);

    scene.add(g);
    return { x: pos.x, z: pos.z, radius: MAP_CONFIG.fountainRadius, ring };
  };

  const fountains = {
    blue: makeFountain(MAP_CONFIG.blueFountain, 0x38bdf8, true),
    red: makeFountain(MAP_CONFIG.redFountain, 0xf87171, false),
  };

  // 14 Towers + 2 Nexuses
  const towers = MAP_CONFIG.towers.map((def) => {
    const t = buildTowerEntity(def, false, currentShadowOn, getGroundY(def.x, def.z));
    scene.add(t.group);
    colliders.push({ type: 'circle', x: def.x, z: def.z, r: 2.8, blocksCamera: true });
    return t;
  });

  const nexuses = {
    blue: buildTowerEntity(
      { id: 'b-nexus', team: 'blue', lane: 'base', x: MAP_CONFIG.blueBase.x, z: MAP_CONFIG.blueBase.z, ...MAP_CONFIG.nexusStats },
      true,
      currentShadowOn,
      getGroundY(MAP_CONFIG.blueBase.x, MAP_CONFIG.blueBase.z)
    ),
    red: buildTowerEntity(
      { id: 'r-nexus', team: 'red', lane: 'base', x: MAP_CONFIG.redBase.x, z: MAP_CONFIG.redBase.z, ...MAP_CONFIG.nexusStats },
      true,
      currentShadowOn,
      getGroundY(MAP_CONFIG.redBase.x, MAP_CONFIG.redBase.z)
    ),
  };
  scene.add(nexuses.blue.group);
  scene.add(nexuses.red.group);
  colliders.push({ type: 'circle', x: nexuses.blue.x, z: nexuses.blue.z, r: 6.4, blocksCamera: true });
  colliders.push({ type: 'circle', x: nexuses.red.x, z: nexuses.red.z, r: 6.4, blocksCamera: true });

  // Mid arena runic ring
  const midSign = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 4.0, 28),
    new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
  );
  midSign.rotation.x = -Math.PI / 2;
  midSign.position.y = Math.max(getGroundY(0, 0), WATER_SURFACE_Y) + 0.12;
  scene.add(midSign);

  function makeLabelSprite(w = 7.5, h = 1.4) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 48;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sprite.scale.set(w, h, 1);
    sprite.renderOrder = 12;
    const setText = (text, color = '#7dd3fc') => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = 'rgba(8, 18, 34, 0.82)';
      ctx.fillRect(6, 6, 244, 36);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(6, 6, 244, 36);
      ctx.font = 'bold 20px sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 128, 25);
      tex.needsUpdate = true;
    };
    return { sprite, setText };
  }

  // Mid-game Arcane Magic Portals (instant warp from base courtyard to Mid lane)
  const cloudPads = MAP_CONFIG.cloudPads.map((def) => {
    const isBlue = def.team === 'blue';
    const g = new THREE.Group();
    g.position.set(def.x, getGroundY(def.x, def.z), def.z);
    // Face portal diagonally along the Mid lane road
    g.rotation.y = Math.PI * 0.25;

    const padColor = isBlue ? 0x38bdf8 : 0xf87171;
    const vortexColor = isBlue ? 0x60a5fa : 0xfb7185;
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9cfbc, roughness: 0.78 });
    const runeMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 });

    // Ground circle pad
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 4.3, 32),
      new THREE.MeshBasicMaterial({ color: padColor, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.14;
    g.add(baseRing);

    // Carved upright Gothic stone portal frame + glowing vortex swirl
    const cloudGroup = new THREE.Group();
    cloudGroup.position.y = 3.2;

    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.44, 8, 28), stoneMat);
    arch.castShadow = currentShadowOn;
    cloudGroup.add(arch);

    [-2.85, 2.85].forEach((ox) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, 1.15), stoneMat);
      foot.position.set(ox, -2.15, 0);
      cloudGroup.add(foot);
    });

    const puffMat = new THREE.MeshBasicMaterial({
      color: vortexColor,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const vortex = new THREE.Mesh(new THREE.CircleGeometry(2.58, 28), puffMat);
    cloudGroup.add(vortex);

    const windRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.11, 6, 24),
      runeMat
    );
    cloudGroup.add(windRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.08, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 })
    );
    cloudGroup.add(innerRing);

    g.add(cloudGroup);

    const label = makeLabelSprite(8.4, 1.55);
    label.sprite.position.y = 7.1;
    label.setText('PORTAL IN 60s', '#94a3b8');
    g.add(label.sprite);

    scene.add(g);

    // Subtle matching Mid-lane exit rune ring showing where the portal arrives
    const dest = def.path[def.path.length - 1];
    if (dest) {
      const exitRing = new THREE.Mesh(
        new THREE.RingGeometry(2.2, 3.0, 28),
        new THREE.MeshBasicMaterial({ color: padColor, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
      );
      exitRing.rotation.x = -Math.PI / 2;
      exitRing.position.set(dest.x, getGroundY(dest.x, dest.z) + 0.14, dest.z);
      scene.add(exitRing);
    }

    return { ...def, group: g, cloudGroup, windRing, innerRing, vortex, baseRing, label, puffMat, lastText: '' };
  });

  const updateCloudPadLabel = (pad, text, active) => {
    if (pad.lastText === text) return;
    pad.lastText = text;
    pad.label.setText(text, active ? '#fde047' : '#94a3b8');
    pad.puffMat.opacity = active ? 0.72 : 0.18;
    pad.windRing.visible = active;
    if (pad.innerRing) pad.innerRing.visible = active;
  };

  // 4 Gothic Wayside Healing Shrines (glowing roadside stone alcoves matching the Valley painting)
  const healingShrines = MAP_CONFIG.healingShrines.map((def) => {
    const g = new THREE.Group();
    g.position.set(def.x, getGroundY(def.x, def.z), def.z);
    const stone = new THREE.MeshStandardMaterial({ color: 0xd9cfbc, roughness: 0.8 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x8a7d68, roughness: 0.85 });

    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.7, 0.7, 8), stone);
    basin.position.y = 0.35;
    g.add(basin);

    // Carved Gothic wayside alcove framing the healing relics
    [-1.45, 1.45].forEach((ox) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.9), stone);
      post.position.set(ox, 2.1, 0);
      g.add(post);
    });
    const gable = new THREE.Mesh(new THREE.ConeGeometry(2.35, 2.2, 4), trim);
    gable.rotation.y = Math.PI / 4;
    gable.position.y = 4.7;
    g.add(gable);

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.4, 24),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.1;
    g.add(aura);

    const fruitGroup = new THREE.Group();
    const fruitMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0x10b981, emissiveIntensity: 0.95 });
    [0, 2.1, 4.2].forEach((a) => {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), fruitMat);
      orb.position.set(Math.cos(a) * 0.9, 2.05, Math.sin(a) * 0.9);
      fruitGroup.add(orb);
    });
    g.add(fruitGroup);
    scene.add(g);
    cullables.push({ obj: g, x: def.x, z: def.z, maxDist: 115 });
    return { ...def, group: g, fruitGroup, aura, timer: 0, active: true };
  });

  // 2 Scenic Distant Gothic Abbey Ruins (purely visual props well off lanes & spawn paths)
  [
    { x: -162, z: -62, rotY: 0.65 },
    { x: 162, z: 62, rotY: -2.49 },
  ].forEach((r) => {
    const ag = new THREE.Group();
    ag.position.set(r.x, getGroundY(r.x, r.z), r.z);
    ag.rotation.y = r.rotY;
    const oldStone = new THREE.MeshStandardMaterial({ color: 0xd0c6b2, roughness: 0.9 });
    // Broken bell tower
    const tower = new THREE.Mesh(new THREE.BoxGeometry(5.8, 17, 5.8), oldStone);
    tower.position.set(-6, 8.5, 0);
    ag.add(tower);
    // Jagged nave walls with open archways
    [-4, 4].forEach((zOff) => {
      const wallA = new THREE.Mesh(new THREE.BoxGeometry(10, 9.5, 1.4), oldStone);
      wallA.position.set(3, 4.75, zOff);
      ag.add(wallA);
      const wallB = new THREE.Mesh(new THREE.BoxGeometry(4.5, 6.0, 1.4), oldStone);
      wallB.position.set(10.5, 3.0, zOff);
      ag.add(wallB);
    });
    // Broken gable arch spanning nave
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 9.4), oldStone);
    archTop.position.set(1, 9.6, 0);
    ag.add(archTop);
    scene.add(ag);
    cullables.push({ obj: ag, x: r.x, z: r.z, maxDist: 210 });
  });

  // 4 Jungle Wind-Boost Speed Pads
  const speedPads = MAP_CONFIG.speedPads.map((def) => {
    const g = new THREE.Group();
    g.position.set(def.x, getGroundY(def.x, def.z), def.z);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 24),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.25, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.1;
    g.add(disc);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.16, 6, 28),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.25;
    g.add(ring);

    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    [-4.2, 4.2].forEach((ox) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 4.8, 6), rockDarkMat);
      post.position.set(ox, 2.4, 0);
      g.add(post);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), lanternMat);
      lamp.position.set(ox, 5.0, 0);
      g.add(lamp);
    });

    scene.add(g);
    cullables.push({ obj: g, x: def.x, z: def.z, maxDist: 115 });
    return { ...def, group: g, ring, disc, timer: 0, active: true };
  });

  // Ambient Jungle Mushrooms (grouped per brush for cheap distance culling)
  const mushCapA = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 });
  const mushCapB = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.65 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });
  MAP_CONFIG.brushes.forEach((b, idx) => {
    const mg = new THREE.Group();
    for (let k = 0; k < 2; k++) {
      const ang = idx * 1.3 + k * 2.8;
      const mx = b.x + Math.cos(ang) * (b.r + 1.8);
      const mz = b.z + Math.sin(ang) * (b.r + 1.8);
      const my = getGroundY(mx, mz);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.9, 5), stemMat);
      stem.position.set(mx, my + 0.45, mz);
      mg.add(stem);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.55, 6), (idx + k) % 2 === 0 ? mushCapA : mushCapB);
      cap.position.set(mx, my + 1.0, mz);
      mg.add(cap);
    }
    scene.add(mg);
    cullables.push({ obj: mg, x: b.x, z: b.z, maxDist: 115 });
  });

  // 4 generic river stepping-stone fords (skipped when customMap provides real Granite Arch Bridges)
  if (!hasCustomMap) {
    const fordMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
    [-105, -28, 28, 105].forEach((pos) => {
      for (let s = -1; s <= 1; s++) {
        const stone = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.35, 7), fordMat);
        stone.position.set(pos + s * 4.5, 0.12, pos - s * 4.5);
        scene.add(stone);
      }
    });
  }

  // 64 drifting fantasy firefly motes across the jungle
  const ffCount = 64;
  const ffPos = new Float32Array(ffCount * 3);
  const ffBaseY = new Float32Array(ffCount);
  for (let i = 0; i < ffCount; i++) {
    const fx = (Math.sin(i * 45.123) * 0.5 + 0.5 - 0.5) * 320;
    const fz = (Math.cos(i * 91.771) * 0.5 + 0.5 - 0.5) * 320;
    const fy = getGroundY(fx, fz) + 2.0 + (i % 6) * 0.85;
    ffPos[i * 3] = fx;
    ffPos[i * 3 + 1] = fy;
    ffPos[i * 3 + 2] = fz;
    ffBaseY[i] = fy;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffPoints = new THREE.Points(
    ffGeo,
    new THREE.PointsMaterial({ color: 0xfde68a, size: 0.9, transparent: true, opacity: 0.82 })
  );
  ffPoints.visible = currentQuality !== 'low';
  scene.add(ffPoints);

  // 16m 2D Spatial Hash Grid for fast collision lookups
  const HASH_CELL = 16;
  const colHash = new Map();
  let visitStamp = 0;
  const addHashCell = (cx, cz, col) => {
    const key = ((cx + 512) << 12) | (cz + 512);
    let bucket = colHash.get(key);
    if (!bucket) {
      bucket = [];
      colHash.set(key, bucket);
    }
    bucket.push(col);
  };
  for (let i = 0; i < colliders.length; i++) {
    const col = colliders[i];
    col._visitId = 0;
    let minX; let maxX; let minZ; let maxZ;
    if (col.type === 'circle') {
      minX = col.x - col.r; maxX = col.x + col.r;
      minZ = col.z - col.r; maxZ = col.z + col.r;
    } else if (col.type === 'obb') {
      const ext = Math.hypot(col.hx, col.hz);
      minX = col.x - ext; maxX = col.x + ext;
      minZ = col.z - ext; maxZ = col.z + ext;
    } else {
      minX = col.minX; maxX = col.maxX;
      minZ = col.minZ; maxZ = col.maxZ;
    }
    const cx0 = Math.floor(minX / HASH_CELL);
    const cx1 = Math.floor(maxX / HASH_CELL);
    const cz0 = Math.floor(minZ / HASH_CELL);
    const cz1 = Math.floor(maxZ / HASH_CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        addHashCell(cx, cz, col);
      }
    }
  }

  const resolveSingleCollider = (pos, radius, col) => {
    if (col.type === 'circle') {
      const dx = pos.x - col.x;
      const dz = pos.z - col.z;
      const dist = Math.hypot(dx, dz);
      const minD = col.r + radius;
      if (dist < minD && dist > 0.0001) {
        const push = minD - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      }
    } else if (col.type === 'obb') {
      const dx = pos.x - col.x;
      const dz = pos.z - col.z;
      const lx = dx * col.cos - dz * col.sin;
      const lz = dx * col.sin + dz * col.cos;
      const clx = Math.max(-col.hx, Math.min(col.hx, lx));
      const clz = Math.max(-col.hz, Math.min(col.hz, lz));
      const dlx = lx - clx;
      const dlz = lz - clz;
      const distSq = dlx * dlx + dlz * dlz;
      if (distSq < radius * radius) {
        let plx = 0;
        let plz = 0;
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          plx = (dlx / dist) * push;
          plz = (dlz / dist) * push;
        } else {
          const dL = lx + col.hx;
          const dR = col.hx - lx;
          const dT = lz + col.hz;
          const dB = col.hz - lz;
          const m = Math.min(dL, dR, dT, dB);
          if (m === dL) plx = -dL - radius;
          else if (m === dR) plx = dR + radius;
          else if (m === dT) plz = -dT - radius;
          else plz = dB + radius;
        }
        pos.x += plx * col.cos + plz * col.sin;
        pos.z += -plx * col.sin + plz * col.cos;
      }
    } else {
      const cx = Math.max(col.minX, Math.min(col.maxX, pos.x));
      const cz = Math.max(col.minZ, Math.min(col.maxZ, pos.z));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          pos.x = cx + (dx / dist) * radius;
          pos.z = cz + (dz / dist) * radius;
        } else {
          const dL = pos.x - col.minX;
          const dR = col.maxX - pos.x;
          const dT = pos.z - col.minZ;
          const dB = col.maxZ - pos.z;
          const m = Math.min(dL, dR, dT, dB);
          if (m === dL) pos.x = col.minX - radius;
          else if (m === dR) pos.x = col.maxX + radius;
          else if (m === dT) pos.z = col.minZ - radius;
          else pos.z = col.maxZ + radius;
        }
      }
    }
  };

  const resolveCollision = (pos, radius = 0.85) => {
    const limit = MAP_CONFIG.half - 2.2 - radius;
    if (pos.x < -limit) pos.x = -limit;
    if (pos.x > limit) pos.x = limit;
    if (pos.z < -limit) pos.z = -limit;
    if (pos.z > limit) pos.z = limit;

    visitStamp += 1;
    const cx0 = Math.floor((pos.x - radius) / HASH_CELL);
    const cx1 = Math.floor((pos.x + radius) / HASH_CELL);
    const cz0 = Math.floor((pos.z - radius) / HASH_CELL);
    const cz1 = Math.floor((pos.z + radius) / HASH_CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const bucket = colHash.get(((cx + 512) << 12) | (cz + 512));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const col = bucket[i];
          if (col._visitId === visitStamp) continue;
          col._visitId = visitStamp;
          resolveSingleCollider(pos, radius, col);
        }
      }
    }
  };

  // Line-of-sight cover raycast for Sniper shots against walls, buildings, and steep ridges
  const raycastCover = (ax, az, bx, bz) => {
    let minT = 1.0;
    let kind = null;
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (!col.blocksCamera) continue;
      let t = null;
      if (col.type === 'box') t = segmentIntersectsAABB(ax, az, bx, bz, col);
      else if (col.type === 'obb') t = segmentIntersectsOBB(ax, az, bx, bz, col);
      else t = segmentIntersectsCircle(ax, az, bx, bz, col);
      if (t !== null && t > 0.02 && t < minT) {
        minT = t;
        kind = 'wall';
      }
    }
    if (terrain) {
      const ay = terrain.getHeight(ax, az) + 1.5;
      const by = terrain.getHeight(bx, bz) + 1.5;
      for (let s = 1; s <= 8; s++) {
        const t = (s / 9) * minT;
        const sx = ax + (bx - ax) * t;
        const sz = az + (bz - az) * t;
        const rayY = ay + (by - ay) * t;
        if (terrain.getHeight(sx, sz) > rayY + 2.6) {
          minT = t;
          kind = 'ridge';
          break;
        }
      }
    }
    return { hit: kind !== null, t: minT, kind };
  };

  const clampCameraPosition = (origin, target) => {
    let minT = 1.0;
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (!col.blocksCamera) continue;
      let t = null;
      if (col.type === 'box') t = segmentIntersectsAABB(origin.x, origin.z, target.x, target.z, col);
      else if (col.type === 'obb') t = segmentIntersectsOBB(origin.x, origin.z, target.x, target.z, col);
      else t = segmentIntersectsCircle(origin.x, origin.z, target.x, target.z, col);
      if (t !== null && t < minT) minT = t;
    }
    if (minT < 1.0) {
      const safeT = Math.max(0.28, minT - 0.14);
      target.x = origin.x + (target.x - origin.x) * safeT;
      target.z = origin.z + (target.z - origin.z) * safeT;
    }
    const lim = MAP_CONFIG.half - 2.4;
    if (target.x < -lim) target.x = -lim;
    if (target.x > lim) target.x = lim;
    if (target.z < -lim) target.z = -lim;
    if (target.z > lim) target.z = lim;
    if (terrain) {
      target.y = Math.max(target.y, terrain.getHeight(target.x, target.z) + 1.35);
    }
  };

  const isInBrush = (pos) => {
    for (let i = 0; i < MAP_CONFIG.brushes.length; i++) {
      const b = MAP_CONFIG.brushes[i];
      if (Math.hypot(pos.x - b.x, pos.z - b.z) <= b.r) return true;
    }
    return false;
  };

  const updateWorld = (dt, time, focusPos = null) => {
    if (riverMat) riverMat.opacity = 0.36 + Math.sin(time * 1.8) * 0.07;
    if (terrain) terrain.update(dt, time);
    if (env) {
      env.update(dt);
      if (focusPos && sunDir) {
        const sx = Math.round(focusPos.x / 4) * 4;
        const sz = Math.round(focusPos.z / 4) * 4;
        env.sun.target.position.set(sx, 0, sz);
        env.sun.position.set(sx + sunDir.x * 140, sunDir.y * 140, sz + sunDir.z * 140);
      }
      // Keep the sky dome centered on the player so the far plane never slices a circular hole in the sky!
      if (focusPos && env.skyDome) {
        env.skyDome.position.set(focusPos.x, 0, focusPos.z);
      }
    }

    // 10 Hz fog-radius distance culling
    cullTimer -= dt;
    if (cullTimer <= 0) {
      cullTimer = 0.1;
      const fx = focusPos ? focusPos.x : 0;
      const fz = focusPos ? focusPos.z : 0;
      for (let i = 0; i < cullables.length; i++) {
        const c = cullables[i];
        const dx = c.x - fx;
        const dz = c.z - fz;
        const vis = (dx * dx + dz * dz) <= c.maxDist * c.maxDist;
        c.obj.visible = vis;
        if (c.wlIndex !== undefined) animatedWildlife[c.wlIndex].culled = !vis;
      }
    }

    for (let i = 0; i < animatedWildlife.length; i++) {
      const w = animatedWildlife[i];
      if (w.culled) continue;
      if (w.kind === 'swan') {
        w.obj.position.y = Math.max(w.baseY, WATER_SURFACE_Y - 0.1) + Math.sin(time * 1.8 + w.phase) * 0.06;
        w.obj.rotation.y = w.baseRot + Math.sin(time * 0.7 + w.phase) * 0.25;
      } else {
        w.obj.rotation.y = w.baseRot + Math.sin(time * 0.55 + w.phase) * 0.18;
        w.obj.position.y = w.baseY + Math.sin(time * 1.6 + w.phase) * 0.03;
      }
    }

    towers.forEach((t, idx) => {
      if (!t.alive || t.state !== 'active') return;
      t.crystal.rotation.y += dt * 1.4;
      t.crystal.position.y = 12.1 + Math.sin(time * 2.4 + idx) * 0.28;
      if (t.archers) {
        for (let i = 0; i < t.archers.length; i++) {
          const ar = t.archers[i];
          ar.obj.position.y = ar.baseY + Math.sin(time * 2.5 + ar.phase + idx) * 0.04;
          ar.obj.rotation.y = ar.baseRot + Math.sin(time * 0.9 + ar.phase) * 0.18;
        }
      }
    });
    ['blue', 'red'].forEach((k) => {
      const nx = nexuses[k];
      if (!nx.alive) return;
      nx.crystal.rotation.y += dt * 1.1;
      nx.crystal.position.y = 6.7 + Math.sin(time * 2.2) * 0.25;
      if (nx.ring) nx.ring.rotation.z += dt * 0.85;
      if (nx.wardDome && nx.wardDome.visible && nx.wardMat) {
        nx.wardDome.rotation.y += dt * 0.35;
        nx.wardMat.opacity = 0.15 + Math.sin(time * 3.0) * 0.05;
      }
      if (nx.kingGroup) nx.kingGroup.position.y = 1.75 + Math.sin(time * 1.8) * 0.06;
      if (nx.guards) {
        for (let i = 0; i < nx.guards.length; i++) {
          const gd = nx.guards[i];
          gd.obj.position.y = gd.baseY + Math.sin(time * 2.1 + gd.phase) * 0.045;
        }
      }
      fountains[k].ring.scale.setScalar(1 + Math.sin(time * 2.8) * 0.04);
    });
    bushGroups.forEach((bg, idx) => {
      bg.rotation.y = Math.sin(time * 0.9 + idx) * 0.028;
    });
    midSign.rotation.z += dt * 0.25;

    cloudPads.forEach((cp, idx) => {
      cp.windRing.rotation.z += dt * 1.8;
      if (cp.innerRing) cp.innerRing.rotation.z -= dt * 2.6;
      if (cp.vortex) cp.vortex.scale.setScalar(0.95 + Math.sin(time * 3.4 + idx) * 0.05);
    });
    healingShrines.forEach((sh, idx) => {
      sh.fruitGroup.visible = sh.active;
      sh.aura.material.opacity = sh.active ? 0.45 + Math.sin(time * 3 + idx) * 0.1 : 0.12;
      if (sh.active) {
        sh.fruitGroup.rotation.y += dt * 1.2;
        sh.fruitGroup.position.y = Math.sin(time * 2.6 + idx) * 0.22;
      }
    });
    speedPads.forEach((sp, idx) => {
      sp.ring.rotation.z += dt * (sp.active ? 2.5 : 0.3);
      sp.ring.material.opacity = sp.active ? 0.85 : 0.22;
      sp.disc.material.opacity = sp.active ? 0.24 + Math.sin(time * 4 + idx) * 0.08 : 0.06;
    });

    if (ffPoints.visible) {
      const pArr = ffGeo.attributes.position.array;
      for (let i = 0; i < ffCount; i++) {
        pArr[i * 3 + 1] = ffBaseY[i] + Math.sin(time * 1.4 + i) * 0.85;
      }
      ffGeo.attributes.position.needsUpdate = true;
    }
  };

  const setQuality = (q) => {
    currentQuality = q === 'high' ? 'high' : q === 'low' ? 'low' : 'medium';
    currentShadowOn = currentQuality === 'high';
    if (terrain) {
      terrain.setLiteMode(!currentShadowOn);
      if (terrain.backdropGroup) terrain.backdropGroup.visible = currentShadowOn;
      if (terrain.grassGroup) terrain.grassGroup.visible = currentQuality !== 'low';
    }
    ffPoints.visible = currentQuality !== 'low';
    if (env?.sun) env.sun.castShadow = currentShadowOn;
    if (hasCustomMap) {
      scene.environment = currentShadowOn ? envMapTexture : null;
      if (scene.fog) {
        scene.fog.near = currentQuality === 'low' ? 42 : 52;
        scene.fog.far = currentQuality === 'low' ? 142 : 168;
      }
    }
    if (placedRoot) {
      placedRoot.traverse((c) => {
        if (c.isMesh && !c.isInstancedMesh && !c.userData.isSnowOnly) {
          c.castShadow = currentShadowOn;
        }
      });
    }
  };

  const resetStructures = () => {
    [...towers, nexuses.blue, nexuses.red].forEach((s) => {
      if (s.initialTeam && s.team !== s.initialTeam) {
        s.team = s.initialTeam;
      }
      if (s.setTeamVisual) s.setTeamVisual(s.team);
      s.state = 'active';
      s.stateTimer = 0;
      s.pendingTeam = null;
      s.hp = s.maxHp;
      s.alive = true;
      s.cooldown = 0;
      s.target = null;
      s.heatTarget = null;
      s.heatStacks = 0;
      if (s.wardDome) {
        s.wardDome.visible = true;
        s.wardActive = true;
      }
      if (s.castleRoot) {
        s.castleRoot.visible = true;
        s.castleRoot.position.set(0, 0, 0);
        s.castleRoot.rotation.set(0, 0, 0);
        s.castleRoot.scale.setScalar(1);
      }
      if (s.rubbleGroup) s.rubbleGroup.visible = false;
      if (s.scaffoldGroup) s.scaffoldGroup.visible = false;
      if (s.kingGroup) s.kingGroup.visible = true;
      if (s.ring) s.ring.visible = true;
      if (s.guardsGroup) s.guardsGroup.visible = true;
      if (s.archersGroup) s.archersGroup.visible = true;
      if (s.flagsGroup) s.flagsGroup.visible = true;
      s.crystal.visible = true;
      s.rangeRingMat.color.setHex(s.defaultColor);
      s.rangeRingMat.opacity = s.isNexus ? 0.22 : 0.2;
      s.bar.sprite.visible = true;
      s.bar.update(1, s.barColor, s.label);
    });
  };

  return {
    colliders,
    brushes: MAP_CONFIG.brushes,
    towers,
    nexuses,
    fountains,
    cloudPads,
    healingShrines,
    speedPads,
    terrain,
    env,
    sunLight: env?.sun || null,
    customMap: hasCustomMap ? customMap : null,
    minimapBg,
    getGroundY,
    getRawTerrainY,
    setQuality,
    updateCloudPadLabel,
    updateWorld,
    resolveCollision,
    raycastCover,
    clampCameraPosition,
    isInBrush,
    resetStructures,
  };
}
