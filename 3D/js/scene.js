import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LAYOUT, FIELD_POLYGON, POND_POLYGON, HAUL_ROUTE_POINTS, ROAD_POINTS, COLORS } from './config.js?v=3d1';

const sceneTexLoader = new THREE.TextureLoader();
function loadSceneCutout(url) {
  const t = sceneTexLoader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function loadTiledGroundTex(url, repX, repY, rot = 0) {
  const t = sceneTexLoader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  if (rot) t.rotation = rot;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeRadialGlowTexture(stops, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCloudPuffTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  const lobes = [
    [128, 128, 84], [82, 136, 62], [174, 138, 60], [108, 100, 56], [152, 106, 52]
  ];
  lobes.forEach(([x, y, r]) => {
    const g = ctx.createRadialGradient(x, y - r * 0.18, r * 0.08, x, y, r);
    g.addColorStop(0.0, 'rgba(255, 252, 246, 0.88)');
    g.addColorStop(0.55, 'rgba(242, 245, 250, 0.55)');
    g.addColorStop(1.0, 'rgba(220, 230, 242, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function makeShapeFromPoly(poly) {
  const shape = new THREE.Shape();
  poly.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}

// ==================== PHOTOREALISTIC PROCEDURAL PBR TEXTURES & BUMP MAPS ====================
function makeMeadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c733d';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle agricultural mowing bands + organic sunlit/shaded meadow patches
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? 'rgba(136,158,86,0.08)' : 'rgba(54,74,34,0.08)';
    ctx.fillRect(x, 0, 32, 512);
  }
  for (let i = 0; i < 200; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 16 + Math.random() * 56;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const col = i % 3 === 0 ? 'rgba(138,156,82,0.2)' : (i % 3 === 1 ? 'rgba(55,76,36,0.22)' : 'rgba(164,152,96,0.14)');
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(38,56,22,0.18)' : 'rgba(176,192,116,0.15)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlowedWheatTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#bca47c';
  ctx.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 8) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(122,94,62,0.3)' : 'rgba(162,136,98,0.17)';
    ctx.fillRect(x, 0, 3, 512);
  }
  for (let i = 0; i < 150; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 22 + Math.random() * 68;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 ? 'rgba(130,102,70,0.18)' : 'rgba(222,202,162,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(92,72,48,0.14)' : 'rgba(232,216,180,0.14)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGravelYardTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b4a892';
  ctx.fillRect(0, 0, 512, 512);

  // Warm sunlit French farm limestone gravel with subtle tire tracks & dust mottling (like Scene 7!)
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 14 + Math.random() * 52;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 ? 'rgba(134,120,100,0.24)' : 'rgba(218,208,188,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Subtle wheel track bands
  ctx.strokeStyle = 'rgba(116, 104, 86, 0.16)';
  ctx.lineWidth = 14;
  for (let y = 60; y < 512; y += 110) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y + 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, y + 26); ctx.lineTo(512, y + 44); ctx.stroke();
  }
  for (let i = 0; i < 12000; i++) {
    const v = 122 + Math.floor(Math.random() * 88);
    ctx.fillStyle = `rgba(${v},${v - 7},${v - 18},0.32)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2.2, 2.2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#50555b';
  ctx.fillRect(0, 0, 256, 256);
  // Sun-bleached center & darker tire tracks + subtle gravel edge dust
  ctx.fillStyle = 'rgba(34,38,42,0.26)';
  ctx.fillRect(0, 56, 256, 40);
  ctx.fillRect(0, 160, 256, 40);
  ctx.fillStyle = 'rgba(182,172,152,0.24)';
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillRect(0, 244, 256, 12);
  for (let i = 0; i < 5500; i++) {
    const v = 56 + Math.floor(Math.random() * 62);
    ctx.fillStyle = `rgba(${v},${v},${v + 3},0.26)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// High-contrast sunlit/shaded Virginia tobacco crop rows (matches Scene 1 aerial!)
function makeTobaccoFieldTextures() {
  const colC = document.createElement('canvas');
  colC.width = colC.height = 512;
  const ctx = colC.getContext('2d');

  const bumpC = document.createElement('canvas');
  bumpC.width = bumpC.height = 512;
  const bctx = bumpC.getContext('2d');

  ctx.fillStyle = '#2d451d';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 16) {
    // Deep shaded earth furrow trough
    ctx.fillStyle = '#3b3322';
    ctx.fillRect(x, 0, 4, 512);
    // Mid green foliage flanks
    ctx.fillStyle = '#47762a';
    ctx.fillRect(x + 4, 0, 11, 512);
    // Bright warm sunlit leaf crown
    ctx.fillStyle = '#75a33b';
    ctx.fillRect(x + 6, 0, 6, 512);
    // Bump ridge height
    const g = bctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0.0, '#101010');
    g.addColorStop(0.25, '#252525');
    g.addColorStop(0.55, '#e8e8e8');
    g.addColorStop(0.85, '#909090');
    g.addColorStop(1.0, '#101010');
    bctx.fillStyle = g;
    bctx.fillRect(x, 0, 16, 512);
  }
  // Tractor tramline pair
  ctx.fillStyle = 'rgba(138, 116, 84, 0.62)';
  ctx.fillRect(240, 0, 6, 512);
  ctx.fillRect(262, 0, 6, 512);

  // Dense leafy highlight + pale-pink Virginia blossom speckle
  for (let i = 0; i < 9500; i++) {
    const pick = Math.random();
    const rx = Math.random() * 512, ry = Math.random() * 512;
    if (pick > 0.88) {
      ctx.fillStyle = 'rgba(248, 212, 224, 0.58)';
      ctx.fillRect(rx, ry, 2.5, 2.5);
    } else if (pick > 0.45) {
      ctx.fillStyle = 'rgba(146, 182, 62, 0.34)';
      ctx.fillRect(rx, ry, 3, 3);
    } else {
      ctx.fillStyle = 'rgba(28, 52, 16, 0.34)';
      ctx.fillRect(rx, ry, 3, 3);
    }
  }

  const colorTex = new THREE.CanvasTexture(colC);
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.colorSpace = THREE.SRGBColorSpace;
  const bumpTex = new THREE.CanvasTexture(bumpC);
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
  return { colorTex, bumpTex };
}

// Botanical Alpha-Cutout Virginia Tobacco Plant Card (broad drooping green leaves + pink blossoms on top!)
function makeTobaccoPlantSpriteTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // Central stalk
  ctx.strokeStyle = '#4e7830';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 252);
  ctx.lineTo(128, 48);
  ctx.stroke();

  // Broad drooping Virginia tobacco leaves radiating outward (lower leaves slightly yellowish-green!)
  const leaves = [
    { y: 215, dir: -1, len: 92, w: 34, ang: 0.25, col: '#7ca338' },
    { y: 210, dir:  1, len: 94, w: 34, ang: -0.25, col: '#759d36' },
    { y: 175, dir: -1, len: 102, w: 36, ang: 0.12, col: '#5a8e31' },
    { y: 170, dir:  1, len: 100, w: 36, ang: -0.15, col: '#619635' },
    { y: 132, dir: -1, len: 90, w: 30, ang: -0.12, col: '#4a7d29' },
    { y: 128, dir:  1, len: 88, w: 30, ang: 0.12, col: '#558a2f' },
    { y: 92,  dir: -1, len: 68, w: 24, ang: -0.35, col: '#5c9134' },
    { y: 90,  dir:  1, len: 66, w: 24, ang: 0.35, col: '#659c39' },
    { y: 150, dir:  0, len: 60, w: 28, ang: 0, col: '#6ca03a' }
  ];
  leaves.forEach(l => {
    ctx.save();
    ctx.translate(128, l.y);
    ctx.rotate(l.ang);
    ctx.fillStyle = l.col;
    ctx.beginPath();
    if (l.dir === 0) {
      ctx.ellipse(0, 0, 26, 42, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(l.dir * l.len * 0.52, 0, l.len * 0.55, l.w * 0.5, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    // Sunlit midrib vein
    ctx.strokeStyle = 'rgba(205, 224, 130, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(l.dir * l.len * 0.85, 0);
    ctx.stroke();
    ctx.restore();
  });

  // Delicate pale-pink Virginia tobacco blossom cluster crowning the plant (exact Photo 1 & Scene 2 look!)
  const blossoms = [
    [128, 34, 13], [110, 44, 11], [146, 44, 11], [118, 24, 10], [139, 25, 10],
    [98, 56, 9], [158, 56, 9], [128, 52, 12]
  ];
  blossoms.forEach(([bx, by, r], i) => {
    ctx.fillStyle = i % 2 === 0 ? '#f7d1de' : '#fce7ef';
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e59eb5';
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Botanical Alpha-Cutout Oak/Bocage Tree Leaf Cluster Card (replaces smooth plastic green spheres!)
function makeBotanicalFoliageTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // Subtle interior woody twigs
  ctx.strokeStyle = '#473624';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 230); ctx.lineTo(128, 70);
  ctx.moveTo(128, 155); ctx.lineTo(65, 105);
  ctx.moveTo(128, 140); ctx.lineTo(192, 96);
  ctx.stroke();

  // Layered organic oak/beech leaf clusters with dark shadowed undersides & sunlit olive tips!
  const palettes = ['#1e3818', '#2a4b1f', '#386026', '#4a752e', '#658c38', '#7fa146'];
  for (let i = 0; i < 210; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.pow(Math.random(), 0.62) * 102;
    const x = 128 + Math.cos(ang) * rad;
    const y = 126 + Math.sin(ang) * rad * 0.94;
    // Upper-left leaves catch warm golden sunlight, lower-right deeper shadow
    const sunBias = ((256 - y) / 256) * 0.65 + ((256 - x) / 256) * 0.25 + Math.random() * 0.25;
    const idx = Math.min(palettes.length - 1, Math.floor(sunBias * palettes.length));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.fillStyle = palettes[idx];
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 + Math.random() * 11, 5 + Math.random() * 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Build a crossed 3-plane botanical card geometry (looks full & volumetric from every angle including top-down!)
function createCrossedBotanicalGeo(width, height, addTopCap = true) {
  const planes = [];
  const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
  for (const a of angles) {
    const g = new THREE.PlaneGeometry(width, height);
    g.rotateY(a);
    planes.push(g);
  }
  if (addTopCap) {
    const top1 = new THREE.PlaneGeometry(width * 0.92, width * 0.92);
    top1.rotateX(-Math.PI / 2);
    top1.translate(0, height * 0.14, 0);
    planes.push(top1);
  }

  // Merge non-indexed/indexed PlaneGeometries cleanly
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vertOffset = 0;

  for (const g of planes) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      uvs.push(uv.getX(i), uv.getY(i));
    }
    const idx = g.index;
    for (let i = 0; i < idx.count; i++) {
      indices.push(idx.getX(i) + vertOffset);
    }
    vertOffset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

// Round top-down oak canopy texture so trees look lush & natural from straight overhead (not palm/star shapes!)
function makeTopDownCanopyTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  const shades = ['#213a18', '#2c4c1f', '#3b6127', '#4d7730', '#60883a', '#739844'];
  // Organic scalloped oak crown silhouette filled with rich multi-tone leafy clusters
  for (let i = 0; i < 320; i++) {
    const a = Math.random() * Math.PI * 2;
    const maxR = 96 + Math.sin(a * 5) * 12 + Math.cos(a * 3) * 10;
    const r = Math.pow(Math.random(), 0.56) * maxR;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    // Sunlit warm upper-left side, deep shadowy lower-right
    const lit = ((256 - x) * 0.4 + (256 - y) * 0.6) / 256 + (Math.random() - 0.5) * 0.28;
    const idx = Math.max(0, Math.min(shades.length - 1, Math.floor(lit * shades.length)));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.fillStyle = shades[idx];
    ctx.beginPath();
    ctx.ellipse(0, 0, 9 + Math.random() * 11, 6 + Math.random() * 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWeatheredTileRoofTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b513d';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) {
    ctx.fillStyle = y % 24 === 0 ? 'rgba(60,28,18,0.28)' : 'rgba(170,118,92,0.16)';
    ctx.fillRect(0, y, 256, 3);
  }
  for (let x = 0; x < 256; x += 22) {
    ctx.fillStyle = 'rgba(48,22,14,0.2)';
    ctx.fillRect(x, 0, 2, 256);
  }
  // Authentic weathered French moss/lichen mottling on barn roof (visible in satellite photo!)
  for (let i = 0; i < 95; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(165,148,132,0.22)' : 'rgba(98,52,36,0.24)';
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 18, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSlateRoofTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3f4954';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 14) {
    ctx.fillStyle = 'rgba(24,30,36,0.3)';
    ctx.fillRect(0, y, 256, 2);
    for (let x = 0; x < 256; x += 18) {
      const shade = 52 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgba(${shade},${shade + 8},${shade + 18},0.35)`;
      ctx.fillRect((x + ((y / 14) % 2 ? 9 : 0)) % 256, y + 2, 16, 11);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStoneWallTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a99d88';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 28) {
      const ox = (y / 16) % 2 ? 14 : 0;
      const shade = 148 + Math.floor(Math.random() * 52);
      ctx.fillStyle = `rgb(${shade},${shade - 10},${shade - 24})`;
      ctx.fillRect((x + ox) % 256, y + 1, 25, 13);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Procedural rich earthy brown dirt headland track texture (X = along track, Y = across width with dual tractor tire ruts!)
function makeDirtTrackTexture() {
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  // Rich Mayenne earthy brown farm soil base
  ctx.fillStyle = '#6f5032';
  ctx.fillRect(0, 0, w, h);

  // Across-width profile: darker grass-earth verges, dual compacted tractor wheel ruts, warm crumbly soil crown
  const prof = ctx.createLinearGradient(0, 0, 0, h);
  prof.addColorStop(0.00, 'rgba(68, 52, 30, 0.55)');
  prof.addColorStop(0.09, 'rgba(116, 86, 54, 0.25)');
  prof.addColorStop(0.27, 'rgba(62, 40, 22, 0.52)');  // Left wheel rut
  prof.addColorStop(0.36, 'rgba(128, 96, 62, 0.20)');
  prof.addColorStop(0.50, 'rgba(138, 104, 68, 0.34)'); // Center soil crown
  prof.addColorStop(0.64, 'rgba(128, 96, 62, 0.20)');
  prof.addColorStop(0.73, 'rgba(62, 40, 22, 0.52)');  // Right wheel rut
  prof.addColorStop(0.91, 'rgba(116, 86, 54, 0.25)');
  prof.addColorStop(1.00, 'rgba(68, 52, 30, 0.55)');
  ctx.fillStyle = prof;
  ctx.fillRect(0, 0, w, h);

  // Deterministic seeded soil clods, earth mottling, pebbles & subtle lug tread marks in wheel ruts
  let s = 1337;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

  for (let i = 0; i < 420; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const rx = 6 + rnd() * 26;
    const ry = 3 + rnd() * 11;
    const dark = rnd() > 0.45;
    ctx.fillStyle = dark ? 'rgba(62, 42, 24, 0.16)' : 'rgba(154, 118, 78, 0.14)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (rnd() - 0.5) * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle tractor chevron lug impressions along both wheel ruts
  ctx.strokeStyle = 'rgba(46, 30, 16, 0.24)';
  ctx.lineWidth = 3;
  for (let x = 0; x < w; x += 18) {
    for (const ry of [h * 0.27, h * 0.73]) {
      ctx.beginPath();
      ctx.moveTo(x, ry - 12);
      ctx.lineTo(x + 7, ry);
      ctx.lineTo(x, ry + 12);
      ctx.stroke();
    }
  }

  // Fine soil grains & tiny stones
  for (let i = 0; i < 4200; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const sz = 1 + rnd() * 2.2;
    const tone = rnd();
    ctx.fillStyle = tone < 0.35
      ? 'rgba(52, 35, 19, 0.35)'
      : (tone < 0.78 ? 'rgba(130, 96, 62, 0.30)' : 'rgba(176, 144, 102, 0.26)');
    ctx.fillRect(x, y, sz, sz);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createSkyDome() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#2a64ad');
  grad.addColorStop(0.32, '#5c9ad6');
  grad.addColorStop(0.56, '#a9cde8');
  grad.addColorStop(0.70, '#e8e2cc'); // Warm French late-summer golden horizon haze
  grad.addColorStop(0.78, '#c8c6aa');
  grad.addColorStop(1.0, '#7c8b64');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft sunlit cumulus clouds across upper sky (matching Scene 2 & Scene 7!)
  for (let i = 0; i < 64; i++) {
    const x = Math.random() * 1024;
    const y = 70 + Math.random() * 185;
    const rx = 28 + Math.random() * 78;
    const ry = 8 + Math.random() * 20;
    const g = ctx.createRadialGradient(x, y, 3, x, y, rx);
    g.addColorStop(0, 'rgba(255,252,244,0.52)');
    g.addColorStop(0.6, 'rgba(244,246,252,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return {
    mesh: new THREE.Mesh(
      new THREE.SphereGeometry(640, 32, 20),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
    ),
    tex
  };
}

// Generate real outdoor sunlit IBL environment map so galvanized steel, chrome, glass & yellow paint shine naturally!
function buildOutdoorEnvMap(renderer, skyTex) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(40, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  );
  envScene.add(sphere);
  // Bright warm sun disc for crisp specular highlights on metal & glass
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 12, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 4.1, 3.2) })
  );
  sunDisc.position.set(18, 22, 14);
  envScene.add(sunDisc);

  const envRT = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return envRT.texture;
}

export function createRibbon(points, width, y, color, opacity = 0.85, texture = null) {
  const curvePts = points.map(([x, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.25);
  const segs = Math.max(28, points.length * 12);
  const sampled = curve.getPoints(segs);

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < sampled.length; i++) {
    const p = sampled[i];
    const prev = sampled[Math.max(0, i - 1)];
    const next = sampled[Math.min(sampled.length - 1, i + 1)];
    const tan = new THREE.Vector3().subVectors(next, prev).normalize();
    const side = new THREE.Vector3(-tan.z, 0, tan.x).multiplyScalar(width * 0.5);

    positions.push(p.x - side.x, y, p.z - side.z);
    positions.push(p.x + side.x, y, p.z + side.z);
    const u = i / (sampled.length - 1);
    uvs.push(u * 28, 0, u * 28, 1);

    if (i < sampled.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = texture
    ? new THREE.MeshStandardMaterial({ map: texture, roughness: 0.88, metalness: 0.04, side: THREE.DoubleSide })
    : new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide, depthWrite: false });
  return { mesh: new THREE.Mesh(geo, mat), curve };
}

function createArrowHead(pos, dir, color, scale = 1.6) {
  const geo = new THREE.ConeGeometry(scale * 0.55, scale * 1.4, 4);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color });
  const cone = new THREE.Mesh(geo, mat);
  cone.position.copy(pos);
  cone.lookAt(pos.clone().add(dir));
  return cone;
}

export function createEnvironment(canvas) {
  const isCompactDevice = window.innerWidth <= 960 || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isCompactDevice || window.devicePixelRatio < 2,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCompactDevice ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ec4e2);
  scene.fog = new THREE.FogExp2(0xd8e4ec, 0.00024); // Crisp 1 km visibility with gentle distant horizon haze

  // Dedicated group holding the duplicated Farm Simulation (hidden by default in Step 1 / Layer 1!)
  const farmSimGroup = new THREE.Group();
  farmSimGroup.name = 'Farm_Simulation_Legacy_Group';
  farmSimGroup.visible = false;
  scene.add(farmSimGroup);

  const camera = new THREE.PerspectiveCamera(isCompactDevice ? 52 : 45, window.innerWidth / window.innerHeight, 0.6, 5500);

  // Atmospheric Sky Dome (scaled for 1 km radius world!) + Real Procedural Outdoor IBL Reflections!
  const sky = createSkyDome();
  sky.mesh.scale.setScalar(4.2);
  scene.add(sky.mesh);
  scene.environment = buildOutdoorEnvMap(renderer, sky.tex);
  scene.environmentIntensity = 0.85;

  // Glowing Volumetric Sun Disc + Warm Multi-Layer Lens Flare Halo!
  const sunGlowTex = makeRadialGlowTexture([
    [0.0, 'rgba(255, 255, 245, 1.0)'],
    [0.14, 'rgba(255, 242, 200, 0.92)'],
    [0.36, 'rgba(255, 208, 120, 0.36)'],
    [0.72, 'rgba(255, 180, 90, 0.08)'],
    [1.0, 'rgba(255, 160, 60, 0.0)']
  ]);
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sunGlowTex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false
  }));
  sunSprite.scale.set(135, 135, 1);
  scene.add(sunSprite);

  const sunFlareRingTex = makeRadialGlowTexture([
    [0.0, 'rgba(255, 240, 195, 0.0)'],
    [0.62, 'rgba(255, 224, 150, 0.14)'],
    [0.76, 'rgba(255, 210, 130, 0.24)'],
    [0.88, 'rgba(255, 180, 110, 0.06)'],
    [1.0, 'rgba(255, 160, 80, 0.0)']
  ]);
  const sunHaloSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sunFlareRingTex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false
  }));
  sunHaloSprite.scale.set(220, 220, 1);
  scene.add(sunHaloSprite);

  // Warm Golden-Hour / Late-Morning Natural Lighting (calibrated to Scene 1 & Scene 7!)
  const hemi = new THREE.HemisphereLight(0xd9ecff, 0x6f744c, 0.68);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff0cf, 2.35);
  sun.position.set(420, 480, 320);
  sun.castShadow = true;
  const shadowRes = isCompactDevice ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowRes, shadowRes);
  sun.shadow.camera.left = -720;
  sun.shadow.camera.right = 720;
  sun.shadow.camera.top = 720;
  sun.shadow.camera.bottom = -720;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 2200;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.08;
  scene.add(sun);

  const fillLight = new THREE.DirectionalLight(0xaacdf5, 0.42);
  fillLight.position.set(-380, 260, -320);
  scene.add(fillLight);

  function setSunHour(hour) {
    const t = (hour - 6) / 14;
    const elev = Math.sin(Math.max(0.08, Math.min(0.92, t)) * Math.PI);
    const azim = (t - 0.5) * Math.PI * 1.15;
    const dist = 760;
    const sx = Math.sin(azim) * dist;
    const sy = Math.max(95, elev * dist * 0.88);
    const sz = Math.cos(azim) * dist * 0.78;
    sun.position.set(sx, sy, sz);
    // Position visible glowing sun & flare halo far out in the sky along the exact sun vector!
    const skyVec = new THREE.Vector3(sx, sy, sz).normalize().multiplyScalar(2250);
    sunSprite.position.copy(skyVec);
    sunHaloSprite.position.copy(skyVec);

    const warm = 1 - elev;
    const fogCol = new THREE.Color().setHSL(0.14 + elev * 0.38, 0.22 + warm * 0.22, 0.82 - warm * 0.16);
    scene.fog.color.copy(fogCol);
    if (perimeterMistMat) {
      perimeterMistMat.color.copy(fogCol).lerp(new THREE.Color(0xf6f8f2), 0.26);
    }
    if (horizonMistMat) {
      horizonMistMat.color.copy(fogCol).lerp(new THREE.Color(0xf8faf4), 0.34);
    }
    sun.color.setHSL(0.10 - warm * 0.04, 0.52 + warm * 0.4, 0.95 - warm * 0.1);
    sun.intensity = 1.7 + elev * 0.9;
    hemi.intensity = 0.52 + elev * 0.26;
    sunSprite.material.color.setHSL(0.10 - warm * 0.04, 0.65, 0.96);
  }

  // ==================== OUTER PERIMETER VOLUMETRIC MIST VEIL (DISABLED ON 1KM LAYER 1) ====================
  const perimeterMistGroup = new THREE.Group();
  perimeterMistGroup.visible = false;
  scene.add(perimeterMistGroup);

  const mistPuffTex = makeRadialGlowTexture([
    [0.0, 'rgba(255, 255, 255, 0.82)'],
    [0.32, 'rgba(252, 255, 250, 0.56)'],
    [0.65, 'rgba(246, 252, 244, 0.22)'],
    [1.0, 'rgba(240, 248, 238, 0.0)']
  ], 256);

  const perimeterMistMat = new THREE.SpriteMaterial({
    map: mistPuffTex,
    color: 0xe6eee2,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    fog: true
  });
  const horizonMistMat = new THREE.SpriteMaterial({
    map: mistPuffTex,
    color: 0xecf2e8,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    fog: false
  });

  const perimeterMistBanks = [];
  // Low ground-hugging mist banks strictly outside the red constructed perimeter
  const mistSpecs = [
    // North of Ovens A & Hangar B (veils bare northern stubble fields)
    [-85, -88, 175, 58, 16, false], [5, -92, 185, 60, 17, false], [95, -96, 175, 58, 16, true],
    [-165, -75, 190, 62, 18, false], [-30, -155, 240, 74, 24, false], [110, -158, 235, 74, 24, false],
    [-175, -145, 235, 76, 25, false],
    // Northwest bare plain between Ovens A & La Hélinière pond
    [-145, -18, 155, 52, 15, false], [-225, 28, 185, 62, 19, false], [-248, 92, 170, 58, 18, false],
    // Far West behind pond & La Mizière hill enclave
    [-272, 165, 185, 64, 20, false], [-282, 255, 195, 68, 21, false], [-274, 348, 195, 66, 20, false],
    [-335, 120, 235, 78, 26, false], [-345, 245, 245, 82, 28, false], [-325, 385, 235, 78, 26, false],
    // South beyond the 10 ha tobacco field
    [-215, 452, 195, 64, 19, false], [-120, 478, 205, 66, 20, false], [-20, 486, 205, 66, 20, false],
    [82, 468, 195, 64, 19, false], [-155, 550, 255, 84, 28, false], [25, 555, 255, 84, 28, false],
    // East beyond Hangar B & tobacco field hedgerow (nearEast banks shift out in Setup 4 double_hangar!)
    [138, 12, 145, 52, 15, true], [132, 95, 155, 54, 16, true], [126, 185, 165, 58, 17, false],
    [128, 285, 170, 60, 18, false], [135, 382, 180, 62, 18, false],
    [225, -25, 225, 74, 24, false], [225, 105, 225, 76, 25, false],
    [220, 245, 235, 78, 26, false], [218, 375, 235, 78, 26, false]
  ];
  mistSpecs.forEach(([mx, mz, sw, sh, my, nearEast], idx) => {
    const sp = new THREE.Sprite(perimeterMistMat);
    sp.position.set(mx, my, mz);
    sp.scale.set(sw, sh, 1);
    perimeterMistGroup.add(sp);
    perimeterMistBanks.push({
      sprite: sp,
      baseX: mx,
      baseY: my,
      baseZ: mz,
      nearEast,
      phase: idx * 0.73,
      ampX: 8 + (idx % 4) * 3.5,
      speed: 0.12 + (idx % 5) * 0.025
    });
  });

  // Tall far-horizon haze ring wrapping 360° around the outer countryside ridges
  const horizonCenterX = -52;
  const horizonCenterZ = 165;
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const radX = 415 + (i % 3) * 38;
    const radZ = 445 + ((i + 1) % 3) * 38;
    const hx = horizonCenterX + Math.cos(ang) * radX;
    const hz = horizonCenterZ + Math.sin(ang) * radZ;
    const sp = new THREE.Sprite(horizonMistMat);
    sp.position.set(hx, 34 + (i % 4) * 6, hz);
    sp.scale.set(270 + (i % 3) * 45, 105 + (i % 2) * 28, 1);
    perimeterMistGroup.add(sp);
  }

  // ==================== DRIFTING VOLUMETRIC CLOUDS + GROUND CLOUD SHADOWS (FUTURE LAYER 10) ====================
  const atmosphereGroup = new THREE.Group();
  atmosphereGroup.visible = false;
  farmSimGroup.add(atmosphereGroup);

  const cloudTex = makeCloudPuffTexture();
  const clouds = [];
  for (let i = 0; i < 20; i++) {
    const cg = new THREE.Group();
    const cx = -340 + (i * 73) % 680;
    const cy = 135 + (i % 5) * 14;
    const cz = -320 + ((i * 119) % 640);
    cg.position.set(cx, cy, cz);
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        fog: true
      }));
      const s = 38 + ((i + p) % 4) * 14;
      sp.scale.set(s * 1.45, s * 0.72, 1);
      sp.position.set((p - 1) * 18, (p % 2) * 5, (p % 3 - 1) * 10);
      cg.add(sp);
    }
    atmosphereGroup.add(cg);
    clouds.push({ group: cg, speed: 2.2 + (i % 4) * 0.75 });
  }

  // Subtle drifting cloud shadow blotches gliding gently over the field & hills!
  const cloudShadowTex = makeRadialGlowTexture([
    [0.0, 'rgba(18, 28, 16, 0.20)'],
    [0.55, 'rgba(18, 28, 16, 0.09)'],
    [1.0, 'rgba(18, 28, 16, 0.0)']
  ]);
  const cloudShadows = [];
  for (let i = 0; i < 6; i++) {
    const sm = new THREE.Mesh(
      new THREE.PlaneGeometry(115 + (i % 3) * 35, 85 + (i % 2) * 30),
      new THREE.MeshBasicMaterial({ map: cloudShadowTex, transparent: true, depthWrite: false })
    );
    sm.rotation.x = -Math.PI / 2;
    sm.position.set(-220 + i * 95, 0.22, -60 + (i % 3) * 110);
    atmosphereGroup.add(sm);
    cloudShadows.push({ mesh: sm, speed: 3.1 + (i % 3) * 0.6 });
  }

  // ==================== ANIMATED FLOCKS OF FLAPPING COUNTRYSIDE BIRDS ====================
  const birds = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.85, side: THREE.DoubleSide });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0.16,  0, 0, -0.18,  0.72, 0.06, -0.04
  ], 3));
  wingGeo.computeVertexNormals();

  for (let i = 0; i < 16; i++) {
    const bGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 5), birdMat);
    body.rotation.x = Math.PI / 2;
    const wingL = new THREE.Mesh(wingGeo, birdMat);
    wingL.scale.x = -1;
    const wingR = new THREE.Mesh(wingGeo, birdMat);
    bGroup.add(body, wingL, wingR);
    const scale = 0.85 + (i % 3) * 0.28;
    bGroup.scale.setScalar(scale);
    atmosphereGroup.add(bGroup);

    const flock = i < 9 ? 0 : 1;
    birds.push({
      group: bGroup,
      wingL,
      wingR,
      centerX: flock === 0 ? -25 : 22,
      centerZ: flock === 0 ? 115 : -8,
      radiusX: 38 + (i % 5) * 14,
      radiusZ: 28 + (i % 4) * 12,
      height: 19 + (i % 6) * 5.2,
      angle: (i / 16) * Math.PI * 2,
      angSpeed: (0.14 + (i % 4) * 0.035) * (flock === 0 ? 1 : -1),
      flapPhase: i * 1.3,
      flapSpeed: 6.5 + (i % 3) * 1.4
    });
  }

  // ==================== WARM HANGAR SUNBEAMS, AIRBORNE DUST MOTES & FARM IMPERFECTIONS ====================
  const sunbeamTex = makeRadialGlowTexture([
    [0.0, 'rgba(255, 240, 190, 0.14)'],
    [0.5, 'rgba(255, 232, 170, 0.06)'],
    [1.0, 'rgba(255, 220, 150, 0.0)']
  ]);
  const beamMat = new THREE.MeshBasicMaterial({
    map: sunbeamTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  for (let b = 0; b < 3; b++) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 11.5), beamMat);
    beam.position.set(-12 + b * 9.5, 3.8, 7.2);
    beam.rotation.set(0.55, 0.25, -0.35);
    atmosphereGroup.add(beam);
  }

  // Sunlit floating airborne golden dust motes inside Hangar B!
  const moteGeo = new THREE.BufferGeometry();
  const moteCount = 90;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3]     = -17 + Math.random() * 26;
    motePos[i * 3 + 1] = 0.6 + Math.random() * 4.8;
    motePos[i * 3 + 2] = 5 + Math.random() * 18;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffe8a6, size: 0.11, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const dustPoints = new THREE.Points(moteGeo, moteMat);
  atmosphereGroup.add(dustPoints);

  // Farm Imperfections: oil stains, mud scuffs, contact AO decals under buildings, & rustic wooden roadside fence posts!
  const aoTex = makeRadialGlowTexture([
    [0.0, 'rgba(10, 12, 8, 0.55)'],
    [0.58, 'rgba(10, 12, 8, 0.28)'],
    [1.0, 'rgba(10, 12, 8, 0.0)']
  ]);
  const addContactShadow = (x, z, w, d, opacity = 0.65) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.09, z);
    farmSimGroup.add(m);
  };
  addContactShadow(LAYOUT.ovens.baseX, LAYOUT.ovens.centerZ, 18, 33, 0.52);
  addContactShadow(LAYOUT.hangar.centerX, LAYOUT.hangar.centerZ, 69, 25, 0.48);
  addContactShadow(LAYOUT.greenhouse.x, LAYOUT.greenhouse.z, 48, 13, 0.35);

  // Weathered concrete oil/dirt scuff blotches inside Hangar B & gravel yard
  const stainTex = makeRadialGlowTexture([
    [0.0, 'rgba(42, 34, 24, 0.36)'],
    [0.5, 'rgba(65, 52, 36, 0.16)'],
    [1.0, 'rgba(65, 52, 36, 0.0)']
  ]);
  const stainMat = new THREE.MeshBasicMaterial({ map: stainTex, transparent: true, depthWrite: false });
  [
    [5.8, 11.2, 4.2], [-6.2, 13.8, 3.8], [-14.2, 15.8, 4.4], [6.6, 6.4, 5.2],
    [-11.5, -4.5, 5.8], [16, -6, 6.5], [-4.5, 19.6, 5.0], [7.2, 19.4, 4.2]
  ].forEach(([sx, sz, sr]) => {
    const st = new THREE.Mesh(new THREE.PlaneGeometry(sr, sr * 0.8), stainMat);
    st.rotation.x = -Math.PI / 2;
    st.rotation.z = sx * 0.4;
    st.position.set(sx, 0.16, sz);
    farmSimGroup.add(st);
  });

  // Rustic wooden pasture fence posts along Route de La Hélinière verge
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6b533b, roughness: 0.94 });
  const fenceGeo = new THREE.CylinderGeometry(0.08, 0.1, 1.25, 6);
  const fencePts = [
    [10, 44], [18, 40], [26, 36], [34, 32], [42, 28], [72, 18], [84, 15], [96, 12], [108, 10]
  ];
  const fenceInst = new THREE.InstancedMesh(fenceGeo, postMat, fencePts.length);
  const fDum = new THREE.Object3D();
  fencePts.forEach(([fx, fz], i) => {
    fDum.position.set(fx, 0.62, fz);
    fDum.rotation.set((i % 3 - 1) * 0.04, i, (i % 2 ? 0.03 : -0.03));
    fDum.updateMatrix();
    fenceInst.setMatrixAt(i, fDum.matrix);
  });
  fenceInst.castShadow = true;
  farmSimGroup.add(fenceInst);

  let pondRippleTex = null;

  function updateAtmosphere(dt) {
    if (pondRippleTex) {
      pondRippleTex.offset.x = (pondRippleTex.offset.x + dt * 0.018) % 1;
      pondRippleTex.offset.y = (pondRippleTex.offset.y + dt * 0.011) % 1;
    }
    // Drift clouds & subtle cloud shadows across Mayenne
    for (const c of clouds) {
      c.group.position.x += dt * c.speed;
      if (c.group.position.x > 360) c.group.position.x = -360;
    }
    for (const s of cloudShadows) {
      s.mesh.position.x += dt * s.speed;
      if (s.mesh.position.x > 300) s.mesh.position.x = -300;
    }
    // Circle & flap countryside birds!
    for (const b of birds) {
      b.angle += dt * b.angSpeed;
      b.flapPhase += dt * b.flapSpeed;
      const nx = b.centerX + Math.cos(b.angle) * b.radiusX;
      const nz = b.centerZ + Math.sin(b.angle) * b.radiusZ;
      const ny = b.height + Math.sin(b.angle * 2.0) * 1.8;
      const dx = -Math.sin(b.angle) * b.radiusX * b.angSpeed;
      const dz =  Math.cos(b.angle) * b.radiusZ * b.angSpeed;
      b.group.position.set(nx, ny, nz);
      b.group.rotation.y = Math.atan2(dx, dz);
      // Natural intermittent flapping & soaring glide!
      const glide = Math.sin(b.angle * 3.0) > -0.25;
      const flap = glide ? Math.sin(b.flapPhase) * 0.58 : 0.12;
      b.wingL.rotation.z = -flap;
      b.wingR.rotation.z =  flap;
    }
    // Gently breathe & drift outer perimeter mist banks
    const nowSec = performance.now() * 0.001;
    for (const m of perimeterMistBanks) {
      m.sprite.position.x = m.baseX + Math.sin(nowSec * m.speed + m.phase) * m.ampX;
      m.sprite.position.y = m.baseY + Math.cos(nowSec * m.speed * 0.7 + m.phase) * 1.4;
    }
    // Gently float sunlit hangar dust motes
    const arr = moteGeo.attributes.position.array;
    for (let i = 0; i < moteCount; i++) {
      arr[i * 3]     += Math.sin(performance.now() * 0.0005 + i) * dt * 0.14;
      arr[i * 3 + 1] += dt * 0.06;
      if (arr[i * 3 + 1] > 5.4) arr[i * 3 + 1] = 0.6;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  // Legacy simulation-ferme ground & patchwork live inside farmSimGroup (hidden unless Simulation Ferme is enabled!)
  const meadowTex = loadTiledGroundTex('./assets/textures/pasture_meadow.jpg?v=11', 28, 28);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1280, 1280),
    new THREE.MeshStandardMaterial({ map: meadowTex, bumpMap: meadowTex, bumpScale: 0.12, roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.visible = false; // Layer 1 provides the real 1 km IGN RGE ALTI terrain!
  farmSimGroup.add(ground);

  // Map-accurate flat Mayenne bocage agricultural patchwork (calibrated to sat_extended.jpg & IGN SSOT — zero fake dome hills!)
  // 1. North & West-of-Pond Arable Stubble Field (matching sat_extended.jpg north & west of Route de La Hélinière!)
  const wheatTex = loadTiledGroundTex('./assets/textures/wheat_stubble.jpg?v=11', 0.022, 0.022, -0.14);
  const northWheatPoly = [
    [-460, -270], [108, -270], [98, -110], [240, -108], [260, -18],
    [60, -18], [46, -24], [-36, -26], [-65, 36], [-120, 44], [-185, 70],
    [-218, 195], [-268, 228], [-350, 228], [-460, 250]
  ];
  const northWheat = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(northWheatPoly)),
    new THREE.MeshStandardMaterial({ map: wheatTex, bumpMap: wheatTex, bumpScale: 0.16, color: 0xaeb195, roughness: 0.95 })
  );
  northWheat.rotation.x = -Math.PI / 2;
  northWheat.position.y = 0.025;
  northWheat.receiveShadow = true;
  northWheat.visible = false;
  farmSimGroup.add(northWheat);

  // Far-North Lush Green Crop Parcel & Distant Mayenne Patchwork (exact sat_extended.jpg top!)
  const pastureTex = loadTiledGroundTex('./assets/textures/pasture_meadow.jpg?v=11', 0.028, 0.028);
  const farNorthGreen = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly([[-220, -480], [135, -480], [110, -270], [-210, -270]])),
    new THREE.MeshStandardMaterial({ map: pastureTex, color: 0x8bb868, roughness: 0.93 })
  );
  farNorthGreen.rotation.x = -Math.PI / 2;
  farNorthGreen.position.y = 0.03;
  const wheatTexFar1 = loadTiledGroundTex('./assets/textures/wheat_stubble.jpg?v=11', 0.018, 0.018, 0.35);
  const farFieldWest = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly([[-460, -460], [-210, -460], [-210, -210], [-460, -210]])),
    new THREE.MeshStandardMaterial({ map: wheatTexFar1, color: 0xc9be9e, roughness: 0.95 })
  );
  farFieldWest.rotation.x = -Math.PI / 2;
  farFieldWest.position.y = 0.028;

  // 2. Northeast Bocage Paddock & Pasture (between north field and La Lande Havard!)
  const nePasturePoly = [[108, -320], [340, -320], [340, -108], [98, -110]];
  const nePasture = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(nePasturePoly)),
    new THREE.MeshStandardMaterial({ map: pastureTex, color: 0xc6d3aa, roughness: 0.95 })
  );
  nePasture.rotation.x = -Math.PI / 2;
  nePasture.position.y = 0.032;
  nePasture.receiveShadow = true;

  // 2b. SW & South Golden Harvested Grain Parcel (west & south of La Mizière & south of tobacco field — exact sat_extended.jpg!)
  const swWheatTex = loadTiledGroundTex('./assets/textures/wheat_stubble.jpg?v=11', 0.020, 0.020, 0.18);
  const swArablePoly = [
    [-345, 232], [-200, 192], [-185, 385], [-55, 412], [65, 408],
    [105, 560], [-380, 560]
  ];
  const swArable = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(swArablePoly)),
    new THREE.MeshStandardMaterial({ map: swWheatTex, color: 0xd9cca8, roughness: 0.95 })
  );
  swArable.rotation.x = -Math.PI / 2;
  swArable.position.y = 0.026;
  swArable.receiveShadow = true;

  // 2c. Far-West Lush Green Crop Strip west of La Mizière (visible on left edge of sat_extended.jpg!)
  const farWestGreenPoly = [[-540, 238], [-345, 234], [-380, 540], [-540, 540]];
  const farWestGreen = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(farWestGreenPoly)),
    new THREE.MeshStandardMaterial({ map: pastureTex, color: 0x82ae5c, roughness: 0.94 })
  );
  farWestGreen.rotation.x = -Math.PI / 2;
  farWestGreen.position.y = 0.03;
  farWestGreen.receiveShadow = true;

  // 2d. Eastern Sage-Green Meadow & SE Pasture (east of tobacco field & south of greenhouse — exact sat_extended.jpg!)
  const eastMeadowPoly = [[2, 66], [120, 8], [380, -4], [380, 285], [40, 285], [42, 156]];
  const eastMeadow = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(eastMeadowPoly)),
    new THREE.MeshStandardMaterial({ map: pastureTex, color: 0x9aa884, roughness: 0.95 })
  );
  eastMeadow.rotation.x = -Math.PI / 2;
  eastMeadow.position.y = 0.028;
  eastMeadow.receiveShadow = true;

  const sePasturePoly = [[35, 285], [380, 285], [380, 560], [60, 560], [45, 370]];
  const sePasture = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(sePasturePoly)),
    new THREE.MeshStandardMaterial({ map: swWheatTex, color: 0xb7b498, roughness: 0.95 })
  );
  sePasture.rotation.x = -Math.PI / 2;
  sePasture.position.y = 0.027;
  sePasture.receiveShadow = true;

  farNorthGreen.visible = farFieldWest.visible = nePasture.visible = swArable.visible = farWestGreen.visible = eastMeadow.visible = sePasture.visible = false;
  farmSimGroup.add(farNorthGreen, farFieldWest, nePasture, swArable, farWestGreen, eastMeadow, sePasture);

  // 3. Sculpted Farm Limestone Gravel Courtyard (real photorealistic crushed limestone gravel texture!)
  const gravelTex = loadTiledGroundTex('./assets/textures/gravel_yard.jpg?v=11', 0.048, 0.048);
  const yardPoly = [
    [-36, -26], [48, -24], [57, -10], [58, 22], [48, 27], [-19, 27], [-25, 16], [-37, 12]
  ];
  const yardMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(yardPoly)),
    new THREE.MeshStandardMaterial({ map: gravelTex, bumpMap: gravelTex, bumpScale: 0.14, roughness: 0.93 })
  );
  yardMesh.rotation.x = -Math.PI / 2;
  yardMesh.position.y = 0.045;
  yardMesh.receiveShadow = true;
  farmSimGroup.add(yardMesh);

  // Bright Poured Concrete Courtyard Work Pad between Building A & Hangar B (exact detail from goal photo!)
  const apronConcreteTex = loadTiledGroundTex('./assets/textures/concrete_slab.jpg?v=11', 3.5, 2.8);
  const concreteApron = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 26),
    new THREE.MeshStandardMaterial({ map: apronConcreteTex, bumpMap: apronConcreteTex, bumpScale: 0.05, roughness: 0.9 })
  );
  concreteApron.rotation.x = -Math.PI / 2;
  concreteApron.position.set(-2, 0.058, -9);
  concreteApron.receiveShadow = true;
  farmSimGroup.add(concreteApron);

  // 4. Route de La Hélinière & Farm Gravel Lanes (real photorealistic rural tarmac & gravel!)
  const asphaltTex = loadTiledGroundTex('./assets/textures/rural_road.jpg?v=11', 1, 1);
  const roadVerge = createRibbon(ROAD_POINTS, 7.8, 0.055, 0xa89b82, 1.0, gravelTex);
  const roadRibbon = createRibbon(ROAD_POINTS, 5.8, 0.072, 0x52565c, 1.0, asphaltTex);
  roadRibbon.mesh.receiveShadow = true;
  roadVerge.mesh.visible = roadRibbon.mesh.visible = false;
  farmSimGroup.add(roadVerge.mesh, roadRibbon.mesh);

  const laneGravelTex = loadTiledGroundTex('./assets/textures/gravel_yard.jpg?v=11', 1, 0.5);
  // West farmyard lane connecting Ovens A / Hangar B to Route de La Hélinière & curving behind the Gîte
  const westLane = createRibbon([[-10, 70], [-18, 46], [-28, 22], [-34, 14], [-22, 4]], 3.8, 0.062, 0xb8aa92, 1.0, laneGravelTex);
  const giteServiceTrack = createRibbon([[-34, 15], [-52, 32], [-76, 44], [-108, 56], [-126, 68]], 3.4, 0.062, 0xc2b59c, 1.0, laneGravelTex);
  // Long straight NNW dirt farm track bisecting the north wheat field (signature feature in sat_zoomed & sat_extended!)
  const northFarmTrack = createRibbon([[-76, 44], [-92, -45], [-112, -160], [-134, -274]], 3.2, 0.056, 0xc7ba9f, 1.0, laneGravelTex);
  // Curved gravel garden lane looping north & west around the Pond & Big Red Barn
  const pondGardenLane = createRibbon([[-124, 72], [-156, 80], [-178, 102], [-176, 128], [-156, 138]], 2.8, 0.06, 0xc9bea6, 1.0, laneGravelTex);
  // East Hangar gravel drive
  const eastLane = createRibbon([[64, 27], [58, 18], [53, 2], [44, -8]], 4.2, 0.062, 0xb8aa92, 1.0, laneGravelTex);
  // La Mizière curved driveway loop (SW enclave, exact IGN!)
  const miziereLoop = createRibbon([[-256, 232], [-226, 258], [-212, 305], [-225, 355], [-256, 368]], 3.4, 0.062, 0xc0b49c, 1.0, laneGravelTex);
  // La Lande Havard access lane (NE hamlet, exact IGN!)
  const landeLane = createRibbon([[205, -184], [255, -206], [350, -218]], 3.6, 0.062, 0xc0b49c, 1.0, laneGravelTex);
  westLane.mesh.receiveShadow = giteServiceTrack.mesh.receiveShadow = northFarmTrack.mesh.receiveShadow = true;
  pondGardenLane.mesh.receiveShadow = eastLane.mesh.receiveShadow = miziereLoop.mesh.receiveShadow = landeLane.mesh.receiveShadow = true;
  westLane.mesh.visible = giteServiceTrack.mesh.visible = northFarmTrack.mesh.visible = false;
  pondGardenLane.mesh.visible = eastLane.mesh.visible = miziereLoop.mesh.visible = landeLane.mesh.visible = false;
  farmSimGroup.add(westLane.mesh, giteServiceTrack.mesh, northFarmTrack.mesh, pondGardenLane.mesh, eastLane.mesh, miziereLoop.mesh, landeLane.mesh);

  // ==================== TRUE-SCALE 10-HECTARE FLOWERING VIRGINIA TOBACCO FIELD ====================
  const fieldGroup = new THREE.Group();
  fieldGroup.userData.inspectId = 'FIELD';
  farmSimGroup.add(fieldGroup);

  const fieldShape = makeShapeFromPoly(FIELD_POLYGON);
  // Real photorealistic overhead drone Virginia tobacco crop rows texture aligned NNE-SSW!
  const tobaccoGroundTex = loadTiledGroundTex('./assets/textures/tobacco_field.jpg?v=11', 0.042, 0.042, 0.19);
  const soilGeo = new THREE.ShapeGeometry(fieldShape);
  const soilMesh = new THREE.Mesh(
    soilGeo,
    new THREE.MeshStandardMaterial({
      map: tobaccoGroundTex,
      bumpMap: tobaccoGroundTex,
      bumpScale: 0.35,
      roughness: 0.92
    })
  );
  soilMesh.rotation.x = -Math.PI / 2;
  soilMesh.position.y = 0.055;
  soilMesh.receiveShadow = true;
  soilMesh.userData.inspectId = 'FIELD';
  fieldGroup.add(soilMesh);

  // Perimeter Dirt Headland Track ("tournière") surrounding the entire tobacco field (starts at NE gate [-6, 76]!)
  function distToPolyEdge(px, pz, poly) {
    let minD = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i];
      const [bx, bz] = poly[(i + 1) % poly.length];
      const dx = bx - ax, dz = bz - az;
      const len2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
      const d = Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
      if (d < minD) minD = d;
    }
    return minD;
  }

  // Reorder FIELD_POLYGON to start at NE gate index 4 ([-6, 76]) & inset 3.1 m inward for continuous dirt perimeter road!
  const gateIdx = 4;
  const polyFromGate = [];
  for (let i = 0; i < FIELD_POLYGON.length; i++) {
    polyFromGate.push(FIELD_POLYGON[(gateIdx + i) % FIELD_POLYGON.length]);
  }
  const fCentroid = polyFromGate.reduce((acc, [x, z]) => [acc[0] + x / polyFromGate.length, acc[1] + z / polyFromGate.length], [0, 0]);
  const headlandVerts = polyFromGate.map(([x, z], idx) => {
    const prev = polyFromGate[(idx - 1 + polyFromGate.length) % polyFromGate.length];
    const next = polyFromGate[(idx + 1) % polyFromGate.length];
    const e1x = x - prev[0], e1z = z - prev[1];
    const e2x = next[0] - x, e2z = next[1] - z;
    const l1 = Math.hypot(e1x, e1z) || 1, l2 = Math.hypot(e2x, e2z) || 1;
    // Candidate inward normal average (verify direction using centroid / pointInPolygon)
    let nx = -(e1z / l1 + e2z / l2);
    let nz = (e1x / l1 + e2x / l2);
    const nl = Math.hypot(nx, nz) || 1;
    nx /= nl; nz /= nl;
    if (!pointInPolygon(x + nx * 2.5, z + nz * 2.5, FIELD_POLYGON)) {
      nx = -nx; nz = -nz;
    }
    if (!pointInPolygon(x + nx * 2.5, z + nz * 2.5, FIELD_POLYGON)) {
      const dx = fCentroid[0] - x, dz = fCentroid[1] - z;
      const dl = Math.hypot(dx, dz) || 1;
      nx = dx / dl; nz = dz / dl;
    }
    return new THREE.Vector3(x + nx * 3.1, 0, z + nz * 3.1);
  });

  const headlandCurve = new THREE.CatmullRomCurve3(headlandVerts, true, 'catmullrom', 0.25);
  const headlandLength = headlandCurve.getLength();
  const headlandSamples = [];
  const HL_SAMPLES = 240;
  for (let i = 0; i < HL_SAMPLES; i++) {
    const t = i / HL_SAMPLES;
    const pt = headlandCurve.getPointAt(t);
    headlandSamples.push({ t, x: pt.x, z: pt.z });
  }

  function findNearestHeadlandT(x, z) {
    let bestT = 0, bestD2 = Infinity;
    for (const s of headlandSamples) {
      const d2 = (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z);
      if (d2 < bestD2) { bestD2 = d2; bestT = s.t; }
    }
    return bestT;
  }

  function getHeadlandPose(t, fieldArea = 10) {
    const u = ((t % 1) + 1) % 1;
    const pt = headlandCurve.getPointAt(u);
    const tan = headlandCurve.getTangentAt(u);
    const f = Math.sqrt(fieldArea / 10);
    const ax = -6, az = 76;
    return {
      x: ax * (1 - f) + pt.x * f,
      z: az * (1 - f) + pt.z * f,
      tx: tan.x,
      tz: tan.z,
      localX: pt.x,
      localZ: pt.z
    };
  }

  // Visible 5.2 m wide earthy brown dirt headland track ("tournière") with tractor tire ruts surrounding the tobacco plants!
  const hlPtsForRibbon = [];
  for (let i = 0; i <= 180; i++) {
    const pt = headlandCurve.getPointAt((i % 180) / 180);
    hlPtsForRibbon.push([pt.x, pt.z]);
  }
  const headlandDirtTex = makeDirtTrackTexture();
  const headlandRibbon = createRibbon(hlPtsForRibbon, 5.2, 0.068, 0x6f5032, 1.0, headlandDirtTex);
  headlandRibbon.mesh.material.bumpMap = headlandDirtTex;
  headlandRibbon.mesh.material.bumpScale = 0.14;
  headlandRibbon.mesh.material.roughness = 0.96;
  headlandRibbon.mesh.receiveShadow = true;
  fieldGroup.add(headlandRibbon.mesh);

  // Botanical Crossed-Plane Virginia Tobacco Plants (inset >= 6.4 m from border so perimeter dirt track is 100% plant-free!)
  const rowAngle = -0.19;
  const cosA = Math.cos(rowAngle);
  const sinA = Math.sin(rowAngle);

  const plantPositions = [];
  const rowSpacing = 4.1;
  const plantSpacing = 3.5;

  for (let u = -220; u <= 95; u += rowSpacing) {
    for (let v = 55; v <= 425; v += plantSpacing) {
      const wx = u * cosA - v * sinA;
      const wz = u * sinA + v * cosA;
      if (pointInPolygon(wx, wz, FIELD_POLYGON) && distToPolyEdge(wx, wz, FIELD_POLYGON) >= 6.4) {
        if (Math.hypot(wx + 6, wz - 78) < 9.5) continue;
        plantPositions.push({ x: wx, z: wz, u, v });
      }
    }
  }

  const rowMap = new Map();
  for (const p of plantPositions) {
    const key = Math.round(p.u * 10);
    if (!rowMap.has(key)) rowMap.set(key, []);
    rowMap.get(key).push(p);
  }
  const sortedKeys = Array.from(rowMap.keys()).sort((a, b) => b - a);
  const orderedPlants = [];
  const harvestPathSamples = [];

  // Pair adjacent rows into straddle passes so the 5-man harvester drives right down the center
  // of each pass and harvests the exact plants directly underneath & behind it in 100% lock-step!
  for (let passIdx = 0; passIdx < sortedKeys.length; passIdx += 2) {
    const dir = (Math.floor(passIdx / 2) % 2 === 0) ? 1 : -1;
    const rowA = rowMap.get(sortedKeys[passIdx]) || [];
    const rowB = (passIdx + 1 < sortedKeys.length) ? (rowMap.get(sortedKeys[passIdx + 1]) || []) : [];
    const passPlants = [...rowA, ...rowB];
    passPlants.sort((a, b) => (dir > 0 ? a.v - b.v : b.v - a.v));

    if (passPlants.length === 0) continue;
    const passStartIdx = orderedPlants.length;
    orderedPlants.push(...passPlants);
    const passEndIdx = orderedPlants.length - 1;

    // Average u of this 2-row straddle pass so the harvester rides cleanly down the middle of the pass
    const avgU = passPlants.reduce((acc, p) => acc + p.u, 0) / passPlants.length;
    const minV = dir > 0 ? passPlants[0].v : passPlants[passPlants.length - 1].v;
    const maxV = dir > 0 ? passPlants[passPlants.length - 1].v : passPlants[0].v;

    // Store path sample mapping exact plant index range -> exact harvester world (x, z, yaw)!
    harvestPathSamples.push({
      startIdx: passStartIdx,
      endIdx: passEndIdx,
      avgU,
      startV: dir > 0 ? minV : maxV,
      endV: dir > 0 ? maxV : minV,
      dir
    });
  }

  // Exact lock-step harvester pose for any harvest fraction (0..1)!
  // Reads v DIRECTLY from orderedPlants[idx] so the machine sits 0.0m right on top of the exact primed frontier!
  function getHarvesterPoseAtFraction(fraction) {
    const total = orderedPlants.length;
    if (total === 0) return { x: 0, z: 100, yaw: 0 };
    const f = Math.max(0, Math.min(0.9999, fraction));
    const exactIdx = f * (total - 1);
    const i0 = Math.floor(exactIdx);
    const i1 = Math.min(total - 1, i0 + 1);
    const frac = exactIdx - i0;

    // Find which pass segment owns i0
    let seg = harvestPathSamples[0];
    for (const s of harvestPathSamples) {
      if (i0 >= s.startIdx && i0 <= s.endIdx) {
        seg = s;
        break;
      }
    }
    const p0 = orderedPlants[i0];
    const p1 = (i1 <= seg.endIdx) ? orderedPlants[i1] : p0;
    const v = p0.v + (p1.v - p0.v) * frac;
    const wx = seg.avgU * cosA - v * sinA;
    const wz = seg.avgU * sinA + v * cosA;

    const dv = seg.dir >= 0 ? 1 : -1;
    const tx = -dv * sinA;
    const tz = dv * cosA;
    const yaw = Math.atan2(tx, tz);
    // Exact end of this row on the perimeter dirt headland where the tractor waits!
    const endV = seg.endV + dv * 3.4;
    const endX = seg.avgU * cosA - endV * sinA;
    const endZ = seg.avgU * sinA + endV * cosA;
    const headlandT = findNearestHeadlandT(endX, endZ);
    const hlPt = headlandCurve.getPointAt(headlandT);
    const distToRowEnd = Math.abs(seg.endV - v);
    return {
      x: wx,
      z: wz,
      yaw,
      rowEndX: endX,
      rowEndZ: endZ,
      headlandX: hlPt.x,
      headlandZ: hlPt.z,
      headlandT,
      distToRowEnd,
      dir: dv
    };
  }

  // Dual InstancedMesh using REAL photorealistic extracted PNG textures (Asset 2!):
  // 1) unprimedInst: full lush flowering Virginia tobacco plant from ground to pink blossoms
  // 2) primedInst:   exact same tall plant with ONLY the bottom leaves stripped (bare lower green stalk, upper canopy & blossoms intact!)
  const unprimedTex = loadSceneCutout('./assets/tobacco_plant.png?v=10');
  const primedTex = loadSceneCutout('./assets/tobacco_plant_primed.png?v=10');

  const plantGeo = createCrossedBotanicalGeo(2.45, 2.35, false);
  plantGeo.translate(0, 1.15, 0);

  const unprimedMat = new THREE.MeshStandardMaterial({
    map: unprimedTex,
    alphaTest: 0.55,
    side: THREE.DoubleSide,
    roughness: 0.94,
    envMapIntensity: 0.14
  });
  const primedMat = new THREE.MeshStandardMaterial({
    map: primedTex,
    alphaTest: 0.55,
    side: THREE.DoubleSide,
    roughness: 0.94,
    envMapIntensity: 0.14
  });

  const unprimedInst = new THREE.InstancedMesh(plantGeo, unprimedMat, orderedPlants.length);
  const primedInst = new THREE.InstancedMesh(plantGeo, primedMat, orderedPlants.length);
  unprimedInst.receiveShadow = true;
  primedInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cFresh1 = new THREE.Color(0xffffff);
  const cFresh2 = new THREE.Color(0xf6f9ea);
  const cRipe = new THREE.Color(0xfef5dc);

  const plantMeta = orderedPlants.map((p, idx) => {
    const s = 0.88 + ((idx * 17) % 10) * 0.028;
    const rot = ((idx * 37) % 100) * 0.0628;
    const baseCol = idx % 3 === 0 ? cRipe : (idx % 2 === 0 ? cFresh2 : cFresh1);

    dummy.position.set(p.x, 0.02, p.z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    unprimedInst.setMatrixAt(idx, dummy.matrix);
    unprimedInst.setColorAt(idx, baseCol);

    // Primed slot starts hidden below ground until harvester passes right over this plant!
    dummy.position.set(p.x, -10, p.z);
    dummy.scale.set(0.001, 0.001, 0.001);
    dummy.updateMatrix();
    primedInst.setMatrixAt(idx, dummy.matrix);
    primedInst.setColorAt(idx, baseCol);
    return { x: p.x, z: p.z, s, rot, baseCol, harvested: false };
  });
  unprimedInst.instanceMatrix.needsUpdate = true;
  primedInst.instanceMatrix.needsUpdate = true;
  if (unprimedInst.instanceColor) unprimedInst.instanceColor.needsUpdate = true;
  if (primedInst.instanceColor) primedInst.instanceColor.needsUpdate = true;
  fieldGroup.add(unprimedInst, primedInst);

  let lastHarvestIdx = 0;
  function updateFieldHarvest(fraction) {
    const targetIdx = Math.floor(Math.max(0, Math.min(1, fraction)) * plantMeta.length);
    if (targetIdx === lastHarvestIdx) return;
    const start = Math.min(lastHarvestIdx, targetIdx);
    const end = Math.max(lastHarvestIdx, targetIdx);
    for (let i = start; i < end; i++) {
      const m = plantMeta[i];
      const isPrimed = i < targetIdx;
      m.harvested = isPrimed;

      // Show in unprimedInst if NOT primed yet; hide otherwise
      dummy.position.set(m.x, isPrimed ? -10 : 0.02, m.z);
      dummy.rotation.set(0, m.rot, 0);
      dummy.scale.set(isPrimed ? 0.001 : m.s, isPrimed ? 0.001 : m.s, isPrimed ? 0.001 : m.s);
      dummy.updateMatrix();
      unprimedInst.setMatrixAt(i, dummy.matrix);

      // Show in primedInst (FULL height, missing ONLY bottom leaves!) once harvester has passed!
      dummy.position.set(m.x, isPrimed ? 0.02 : -10, m.z);
      dummy.scale.set(isPrimed ? m.s : 0.001, isPrimed ? m.s : 0.001, isPrimed ? m.s : 0.001);
      dummy.updateMatrix();
      primedInst.setMatrixAt(i, dummy.matrix);
    }
    unprimedInst.instanceMatrix.needsUpdate = true;
    primedInst.instanceMatrix.needsUpdate = true;
    lastHarvestIdx = targetIdx;
  }

  function updateFieldScale(areaHa) {
    const f = Math.sqrt(areaHa / 10);
    const ax = -6, az = 76;
    fieldGroup.position.set(ax * (1 - f), 0, az * (1 - f));
    fieldGroup.scale.set(f, 1, f);
  }

  // ==================== GÎTE DE LA HÉLINIÈRE (LEGACY — DISABLED ON LAYER 1 SO IGN HOUSES SHOW!) ====================
  const estateGroup = new THREE.Group();
  estateGroup.visible = false;
  farmSimGroup.add(estateGroup);

  const stoneTex = makeStoneWallTexture();
  stoneTex.repeat.set(3, 1.5);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, bumpMap: stoneTex, bumpScale: 0.08, roughness: 0.88 });
  const slateTex = makeSlateRoofTexture();
  const slateMat = new THREE.MeshStandardMaterial({ map: slateTex, roughness: 0.56, metalness: 0.2 });
  const weatheredTileTex = makeWeatheredTileRoofTexture();
  const tileRoofMat = new THREE.MeshStandardMaterial({ map: weatheredTileTex, roughness: 0.74 });
  const leanToMat = new THREE.MeshStandardMaterial({ color: 0xbec5ca, roughness: 0.52, metalness: 0.35 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x24364a, roughness: 0.14, metalness: 0.58 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x7e8f9a, roughness: 0.74 });

  function addFarmhouse(x, z, w, d, h, rotY, roofMat, parent = estateGroup, addWindows = true, addChimney = true) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
    walls.position.y = h * 0.5;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    const roofH = Math.min(3.8, d * 0.44);
    const rShape = new THREE.Shape();
    rShape.moveTo(-d / 2 - 0.35, 0);
    rShape.lineTo(0, roofH);
    rShape.lineTo(d / 2 + 0.35, 0);
    rShape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: w + 0.6, bevelEnabled: false });
    rGeo.rotateY(Math.PI / 2);
    rGeo.translate(-(w + 0.6) / 2, h, 0);
    const roof = new THREE.Mesh(rGeo, roofMat);
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    if (addChimney) {
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.85, 0.85), stoneMat);
      chim.position.set(0, h + roofH * 0.92, -0.15);
      chim.castShadow = true;
      g.add(chim);
    }

    if (addWindows) {
      const winCount = Math.max(2, Math.floor(w / 3.8));
      for (let i = 0; i < winCount; i++) {
        const wx = -w * 0.36 + (i / Math.max(1, winCount - 1)) * w * 0.72;
        for (const side of [-1, 1]) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.45), winMat);
          win.position.set(wx, h * 0.58, side * (d / 2 + 0.04));
          if (side < 0) win.rotation.y = Math.PI;
          const shutL = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.45), shutterMat);
          shutL.position.set(wx - 0.76, h * 0.58, side * (d / 2 + 0.03));
          if (side < 0) shutL.rotation.y = Math.PI;
          const shutR = shutL.clone();
          shutR.position.x = wx + 0.76;
          g.add(win, shutL, shutR);
        }
      }
    }
    parent.add(g);
    return g;
  }

  // ==================== EXACT IGN SSOT: LA HÉLINIÈRE HOUSES, POND, LA MIZIÈRE, LA LANDE HAVARD & ST. ÉPUR. ====================
  // High-detail world-UV textures (razor-sharp gravel & manicured grass for ShapeGeometry — zero stretched UV blur!)
  const crispGravelTex = loadTiledGroundTex('./assets/textures/gravel_yard.jpg?v=11', 0.11, 0.11);
  const crispLawnTex = loadTiledGroundTex('./assets/textures/pasture_meadow.jpg?v=11', 0.08, 0.08);

  // 1. La Hélinière Crisp Limestone Gravel Courtyard, Manicured Lawn Beds & Barn Yard (world-UV ShapeGeometry!)
  const giteCourtyardPoly = [
    [-98, 92], [-96, 70], [-82, 58], [-62, 56], [-42, 62],
    [-34, 76], [-48, 88], [-66, 98], [-82, 108]
  ];
  const giteCourtyard = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(giteCourtyardPoly)),
    new THREE.MeshStandardMaterial({ map: crispGravelTex, bumpMap: crispGravelTex, bumpScale: 0.08, color: 0xe6dfd0, roughness: 0.91 })
  );
  giteCourtyard.rotation.x = -Math.PI / 2;
  giteCourtyard.position.y = 0.056;
  giteCourtyard.receiveShadow = true;

  // Manicured green garden lawn beds inside the Gîte courtyard framing the ornamental trees (matching sat_zoomed.jpg!)
  const gardenLawnPoly1 = [[-93, 86], [-92, 68], [-74, 62], [-66, 76], [-78, 88]];
  const gardenLawnPoly2 = [[-60, 62], [-44, 65], [-39, 75], [-54, 80], [-62, 72]];
  const gardenLawnMat = new THREE.MeshStandardMaterial({ map: crispLawnTex, bumpMap: crispLawnTex, bumpScale: 0.06, color: 0xb7cc94, roughness: 0.94 });
  const gardenLawn1 = new THREE.Mesh(new THREE.ShapeGeometry(makeShapeFromPoly(gardenLawnPoly1)), gardenLawnMat);
  gardenLawn1.rotation.x = -Math.PI / 2;
  gardenLawn1.position.y = 0.061;
  gardenLawn1.receiveShadow = true;
  const gardenLawn2 = new THREE.Mesh(new THREE.ShapeGeometry(makeShapeFromPoly(gardenLawnPoly2)), gardenLawnMat);
  gardenLawn2.rotation.x = -Math.PI / 2;
  gardenLawn2.position.y = 0.061;
  gardenLawn2.receiveShadow = true;

  // Low limestone estate wall along roadside edge of the Gîte garden
  const wallMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9 });
  const gardenWall = new THREE.Mesh(new THREE.BoxGeometry(24, 1.15, 0.45), wallMat);
  gardenWall.position.set(-64, 0.57, 94.5);
  gardenWall.rotation.y = 0.56;
  gardenWall.castShadow = true;
  gardenWall.receiveShadow = true;

  // Crisp gravel yard tucked cleanly between the Big Red Barn, L-longère & small slate outbuilding
  const barnYardPoly = [[-128, 72], [-118, 48], [-94, 52], [-102, 78], [-116, 82]];
  const barnYard = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(barnYardPoly)),
    new THREE.MeshStandardMaterial({ map: crispGravelTex, bumpMap: crispGravelTex, bumpScale: 0.08, color: 0xdcd3bf, roughness: 0.92 })
  );
  barnYard.rotation.x = -Math.PI / 2;
  barnYard.position.y = 0.056;
  barnYard.receiveShadow = true;

  // Crisp natural grass meadow parcel around the Pond (bounded strictly north of Route de La Hélinière!)
  const pondMeadowPoly = [
    [-178, 134], [-182, 108], [-164, 84], [-134, 78], [-126, 102], [-132, 128], [-152, 138]
  ];
  const pondMeadow = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly(pondMeadowPoly)),
    new THREE.MeshStandardMaterial({ map: crispLawnTex, bumpMap: crispLawnTex, bumpScale: 0.08, color: 0xb0c28e, roughness: 0.95 })
  );
  pondMeadow.rotation.x = -Math.PI / 2;
  pondMeadow.position.y = 0.048;
  pondMeadow.receiveShadow = true;
  estateGroup.add(giteCourtyard, gardenLawn1, gardenLawn2, gardenWall, barnYard, pondMeadow);

  // 2. EXACT IGN POND — Smooth 64-pt Curved Shoreline + Animated Rippling Pond Water + Natural Reeds & Stones!
  const pondCurve = new THREE.CatmullRomCurve3(
    POND_POLYGON.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    'catmullrom',
    0.45
  );
  const smoothPondPts = pondCurve.getPoints(64).map(v => [v.x, v.z]);
  const pondShape = makeShapeFromPoly(smoothPondPts);

  // Procedural 512x512 seamless pond-water color & animated ripple bump texture
  function makePondWaterMaps() {
    const cCol = document.createElement('canvas');
    const cBmp = document.createElement('canvas');
    cCol.width = cCol.height = cBmp.width = cBmp.height = 256;
    const ctxC = cCol.getContext('2d');
    const ctxB = cBmp.getContext('2d');
    ctxC.fillStyle = '#254a49';
    ctxC.fillRect(0, 0, 256, 256);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, 256, 256);
    // Soft dappled reflections & wind-driven water wavelets
    for (let i = 0; i < 240; i++) {
      const x = (i * 73.1) % 256;
      const y = (i * 41.7) % 256;
      const w = 18 + (i % 5) * 9;
      const h = 2.5 + (i % 3) * 1.4;
      ctxC.fillStyle = i % 3 === 0 ? 'rgba(66,112,110,0.22)' : (i % 3 === 1 ? 'rgba(24,52,48,0.24)' : 'rgba(92,136,128,0.14)');
      ctxC.beginPath();
      ctxC.ellipse(x, y, w, h, 0.08, 0, Math.PI * 2);
      ctxC.fill();
      ctxB.fillStyle = i % 2 === 0 ? 'rgba(230,230,230,0.28)' : 'rgba(35,35,35,0.28)';
      ctxB.beginPath();
      ctxB.ellipse(x, y, w * 0.85, h * 0.9, 0.05, 0, Math.PI * 2);
      ctxB.fill();
    }
    const tCol = new THREE.CanvasTexture(cCol);
    tCol.wrapS = tCol.wrapT = THREE.RepeatWrapping;
    tCol.repeat.set(0.085, 0.085);
    tCol.colorSpace = THREE.SRGBColorSpace;
    const tBmp = new THREE.CanvasTexture(cBmp);
    tBmp.wrapS = tBmp.wrapT = THREE.RepeatWrapping;
    tBmp.repeat.set(0.11, 0.11);
    return { tCol, tBmp };
  }
  const { tCol: pondColTex, tBmp: pondBmpTex } = makePondWaterMaps();
  pondRippleTex = pondBmpTex;

  // Natural mossy-earth shoreline embankment (crisp textured rim, zero flat solid plastic ring!)
  const pondBankMat = new THREE.MeshStandardMaterial({
    map: crispGravelTex,
    bumpMap: crispGravelTex,
    bumpScale: 0.1,
    color: 0x7c7b62,
    roughness: 0.96
  });
  const pondBank = new THREE.Mesh(new THREE.ShapeGeometry(pondShape), pondBankMat);
  pondBank.rotation.x = -Math.PI / 2;
  pondBank.scale.set(1.045, 1.045, 1);
  pondBank.position.set(-153.5 * (1 - 1.045), 0.062, 118.6 * (1 - 1.045));
  pondBank.receiveShadow = true;

  const pondWaterMat = new THREE.MeshStandardMaterial({
    map: pondColTex,
    bumpMap: pondBmpTex,
    bumpScale: 0.14,
    color: 0xaed0ce,
    roughness: 0.14,
    metalness: 0.28,
    envMapIntensity: 1.15
  });
  const pondWater = new THREE.Mesh(new THREE.ShapeGeometry(pondShape), pondWaterMat);
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.y = 0.084;
  pondWater.receiveShadow = true;
  estateGroup.add(pondBank, pondWater);

  // Natural shoreline reed-grass clusters & mossy stones around the smooth pond curve (replacing blocky cones!)
  const reedBladeGeo = new THREE.PlaneGeometry(0.14, 1.15);
  reedBladeGeo.translate(0, 0.52, 0);
  const reedBladeMat = new THREE.MeshStandardMaterial({ color: 0x5c7539, roughness: 0.9, side: THREE.DoubleSide });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d7a6e, roughness: 0.92 });
  const rockGeo = new THREE.DodecahedronGeometry(0.55, 0);

  smoothPondPts.forEach(([px, pz], idx) => {
    if (idx % 3 === 0) {
      // Fan of 4 slender angled reed blades
      const clump = new THREE.Group();
      clump.position.set(px, 0.06, pz);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(reedBladeGeo, reedBladeMat);
        blade.position.set((b - 1.5) * 0.16, 0, ((b * 7) % 3 - 1) * 0.14);
        blade.rotation.set((b % 2 ? 0.18 : -0.16), b * 0.9 + idx, (b - 1.5) * 0.14);
        blade.scale.y = 0.72 + ((idx + b) % 4) * 0.16;
        clump.add(blade);
      }
      estateGroup.add(clump);
    } else if (idx % 7 === 0) {
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(px, 0.14, pz);
      rock.scale.set(1.2, 0.45, 0.9);
      rock.rotation.y = idx * 0.7;
      estateGroup.add(rock);
    }
  });

  // 3. EXACT IGN LA HÉLINIÈRE BUILDINGS (verified against 09_plan_ign_actuel_z18.pdf & sat_zoomed.jpg!)
  // 3a. Large Weathered Reddish-Brown Corrugated Barn (NW of La Hélinière houses)
  addFarmhouse(-135.4, 62.2, 30.3, 26.5, 5.8, -1.044, tileRoofMat, estateGroup, false, false);

  // 3b. L-Shaped Dark-Slate Longère directly south of the Big Red Barn, wrapping toward the Pond
  addFarmhouse(-120.2, 92.0, 34.0, 8.6, 5.0, -1.16, slateMat, estateGroup, true, true);
  addFarmhouse(-121.0, 114.0, 18.5, 8.5, 4.8, 0.62, slateMat, estateGroup, true, true);

  // 3c. Detached Dark-Slate Outbuilding NE of the Big Red Barn
  addFarmhouse(-106.3, 43.7, 18.0, 8.2, 4.3, 0.387, slateMat, estateGroup, true, false);

  // 3d. Small Distinctive Twin-Color Shed (pale blue-grey + terracotta) right by the north track junction
  const blueShedMat = new THREE.MeshStandardMaterial({ color: 0x7cb2bd, roughness: 0.62 });
  const terracottaShedMat = new THREE.MeshStandardMaterial({ color: 0xc9744d, roughness: 0.68 });
  addFarmhouse(-68.2, 51.2, 6.2, 9.0, 3.6, 0.57, blueShedMat, estateGroup, false, false);
  addFarmhouse(-63.4, 48.6, 6.2, 9.0, 3.6, 0.57, terracottaShedMat, estateGroup, false, false);

  // 3e. Central Main Gîte Manor House (thick L-shaped dark slate manor inside the white gravel courtyard!)
  addFarmhouse(-84.5, 97.5, 22.0, 11.4, 5.8, -0.96, slateMat, estateGroup, true, true);
  addFarmhouse(-77.5, 91.5, 11.5, 9.2, 5.2, 0.58, slateMat, estateGroup, true, false);

  // 3f. Roadside Dark-Slate Long House along Route de La Hélinière (east of manor)
  addFarmhouse(-43.5, 81.5, 21.0, 8.4, 4.8, 0.58, slateMat, estateGroup, true, true);

  // 4. EXACT IGN NEIGHBORING HAMLET: LA MIZIÈRE (SW hedged enclave along western edge of field — exact sat_extended.jpg!)
  const miziereLawn = new THREE.Mesh(
    new THREE.ShapeGeometry(makeShapeFromPoly([[-292, 245], [-212, 248], [-208, 360], [-266, 382], [-298, 320]])),
    new THREE.MeshStandardMaterial({ map: crispLawnTex, color: 0x8ea672, roughness: 0.94 })
  );
  miziereLawn.rotation.x = -Math.PI / 2;
  miziereLawn.position.y = 0.045;
  miziereLawn.receiveShadow = true;
  estateGroup.add(miziereLawn);

  // Small residential blue pool visible in sat_extended.jpg inside La Mizière garden!
  const mizPoolRim = new THREE.Mesh(
    new THREE.RingGeometry(3.1, 3.6, 20),
    new THREE.MeshStandardMaterial({ color: 0xd9d4c7, roughness: 0.85, side: THREE.DoubleSide })
  );
  mizPoolRim.rotation.x = -Math.PI / 2;
  mizPoolRim.position.set(-235, 0.068, 314);
  const mizPoolWater = new THREE.Mesh(
    new THREE.CircleGeometry(3.1, 20),
    new THREE.MeshStandardMaterial({ color: 0x45a6c9, roughness: 0.16, metalness: 0.25 })
  );
  mizPoolWater.rotation.x = -Math.PI / 2;
  mizPoolWater.position.set(-235, 0.064, 314);
  estateGroup.add(mizPoolRim, mizPoolWater);

  // Faint dirt farm path crossing eastern pasture toward SE livestock farm (exact sat_extended.jpg!)
  const eastPastureTrack = createRibbon([[176, 152], [164, 285], [156, 405]], 2.8, 0.052, 0x9b825d, 1.0, headlandDirtTex);
  eastPastureTrack.mesh.receiveShadow = true;
  estateGroup.add(eastPastureTrack.mesh);

  addFarmhouse(-269.4, 266.3, 14.1, 10.4, 4.6, 2.366, slateMat, estateGroup, true, true);
  addFarmhouse(-270.1, 301.9, 25.0, 12.2, 5.2, 0.145, slateMat, estateGroup, true, true);
  addFarmhouse(-266.0, 293.0, 11.0, 9.5, 4.8, 1.71, slateMat, estateGroup, false, false);
  addFarmhouse(-239.1, 341.2, 36.0, 11.8, 5.0, -1.125, slateMat, estateGroup, true, true);
  addFarmhouse(-255.6, 365.3, 11.6, 6.5, 4.0, -1.545, slateMat, estateGroup, false, false);

  // 5. EXACT IGN NEIGHBORING HAMLET: LA LANDE HAVARD (NE farm complex!)
  const greyBarnRoof = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.56, metalness: 0.34 });
  addFarmhouse(231.0, -178.8, 43.6, 26.4, 6.4, -1.233, greyBarnRoof, estateGroup, false, false);
  addFarmhouse(251.3, -195.9, 16.9, 13.0, 5.0, -1.227, greyBarnRoof, estateGroup, false, false);
  addFarmhouse(211.1, -177.9, 28.8, 9.4, 4.9, -1.163, tileRoofMat, estateGroup, true, true);
  addFarmhouse(191.0, -175.3, 22.7, 9.3, 4.8, -1.332, slateMat, estateGroup, true, true);
  addFarmhouse(182.6, -193.6, 13.2, 5.6, 4.0, -1.049, slateMat, estateGroup, false, false);
  addFarmhouse(185.4, -233.9, 15.0, 10.0, 4.8, -1.708, greyBarnRoof, estateGroup, false, false);

  // 6. EXACT IGN STATION D'ÉPURATION LAGOONS (NW distant background landmark!)
  const stEpurPad = new THREE.Mesh(
    new THREE.PlaneGeometry(148, 128),
    new THREE.MeshStandardMaterial({ color: 0xc8c3b6, roughness: 0.94 })
  );
  stEpurPad.rotation.x = -Math.PI / 2;
  stEpurPad.rotation.z = -0.82;
  stEpurPad.position.set(-462, 0.04, -138);
  estateGroup.add(stEpurPad);
  const lagoonWaterMat = new THREE.MeshStandardMaterial({ color: 0x2d5e66, roughness: 0.18, metalness: 0.32 });
  for (const [lx, lz, lw, ld, la] of [
    [-439.1, -176.7, 88, 58, -0.78],
    [-477.6, -120.9, 44, 24, -0.86],
    [-491.2, -74.4, 40, 22, -0.86]
  ]) {
    const basin = new THREE.Mesh(new THREE.PlaneGeometry(lw, ld), lagoonWaterMat);
    basin.rotation.x = -Math.PI / 2;
    basin.rotation.z = la;
    basin.position.set(lx, 0.068, lz);
    estateGroup.add(basin);
  }

  // 7. Distant SE Livestock Farm Complex (bottom-right background in sat_extended.jpg!)
  addFarmhouse(155, 455, 58, 22, 6.2, -0.82, greyBarnRoof, estateGroup, false, false);
  addFarmhouse(118, 438, 36, 18, 5.4, -0.82, greyBarnRoof, estateGroup, false, false);
  addFarmhouse(202, 472, 34, 15, 5.0, 0.75, greyBarnRoof, estateGroup, false, false);
  addFarmhouse(152, 504, 34, 12, 4.8, -0.82, tileRoofMat, estateGroup, true, true);
  addFarmhouse(185, 514, 26, 10, 4.6, 0.75, slateMat, estateGroup, true, true);

  // Polytunnel Tobacco Seedling Greenhouse (East of Hangar B, translucent ribbed plastic!)
  const gh = LAYOUT.greenhouse;
  const ghGroup = new THREE.Group();
  ghGroup.position.set(gh.x, 0.05, gh.z);
  ghGroup.rotation.y = gh.rotY;

  const tunnelGeo = new THREE.CylinderGeometry(gh.width / 2, gh.width / 2, gh.length, 18, 1, false, 0, Math.PI);
  tunnelGeo.rotateZ(Math.PI / 2);
  const tunnelMat = new THREE.MeshStandardMaterial({
    color: 0xf0f4f1, roughness: 0.28, metalness: 0.06, transparent: true, opacity: 0.74, side: THREE.DoubleSide
  });
  const tunnelMesh = new THREE.Mesh(tunnelGeo, tunnelMat);
  tunnelMesh.castShadow = true;
  ghGroup.add(tunnelMesh);

  const hoopMat = new THREE.MeshStandardMaterial({ color: 0xb0bac2, roughness: 0.35, metalness: 0.7 });
  for (let hx = -gh.length / 2 + 2; hx <= gh.length / 2 - 2; hx += 3.5) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(gh.width / 2 + 0.03, 0.06, 6, 18, Math.PI), hoopMat);
    hoop.rotation.y = Math.PI / 2;
    hoop.position.x = hx;
    ghGroup.add(hoop);
  }
  farmSimGroup.add(ghGroup);

  // ==================== BOTANICAL ALPHA-LEAF MAYENNE BOCAGE TREES & HEDGEROWS ====================
  const treeCoords = [];
  function isClearOfField(x, z, margin = 3.4) {
    if (pointInPolygon(x, z, FIELD_POLYGON)) return false;
    if (pointInPolygon(x - margin, z, FIELD_POLYGON)) return false;
    if (pointInPolygon(x + margin, z, FIELD_POLYGON)) return false;
    if (pointInPolygon(x, z - margin, FIELD_POLYGON)) return false;
    if (pointInPolygon(x, z + margin, FIELD_POLYGON)) return false;
    return true;
  }

  function addHedgeLine(x1, z1, x2, z2, spacing, jitter = 1.6, scaleMin = 0.9, scaleMax = 1.45) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(2, Math.floor(dist / spacing));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const seed = Math.sin((x1 + i * 31.7) * 12.9898) * 43758.5453;
      const r1 = seed - Math.floor(seed);
      const r2 = ((seed * 1.7) - Math.floor(seed * 1.7));
      const x = x1 + (x2 - x1) * t + (r1 - 0.5) * jitter * 2;
      const z = z1 + (z2 - z1) * t + (r2 - 0.5) * jitter * 2;
      if (!isClearOfField(x, z, 3.4)) continue;
      const s = scaleMin + r1 * (scaleMax - scaleMin);
      treeCoords.push([x, z, s, i % 4]);
    }
  }

  // 1. Thick dark-green bocage hedgerow strictly delimiting the EASTERN outer edge of the tobacco field (exact IGN WOOD!)
  addHedgeLine(2, 78, 22, 106, 4.5, 1.4, 1.05, 1.55);
  addHedgeLine(22, 106, 44, 156, 4.5, 1.4, 1.05, 1.55);
  addHedgeLine(8, 82, 28, 108, 5.6, 1.4, 0.9, 1.35);
  addHedgeLine(28, 108, 49, 154, 5.6, 1.4, 0.9, 1.35);

  // 2. Dense horseshoe oak grove & bushes tightly framing La Hélinière Gîte garden (exact sat_zoomed.jpg!)
  addHedgeLine(-104, 96, -104, 62, 4.6, 1.6, 1.05, 1.5);   // West tree screen separating Gîte courtyard from L-wing
  addHedgeLine(-102, 60, -76, 54, 4.5, 1.6, 1.05, 1.55);   // NW dense oak crown arc
  addHedgeLine(-74, 54, -46, 44, 4.5, 1.6, 1.05, 1.55);    // North oak grove curving behind courtyard
  addHedgeLine(-44, 44, -26, 66, 4.6, 1.6, 1.0, 1.48);     // East oak grove facing Hangar B lane
  // Ornamental courtyard trees inside La Hélinière white gravel garden
  for (const [tx, tz, ts] of [[-70, 74, 0.95], [-60, 78, 1.05], [-56, 66, 0.9], [-88, 76, 0.92], [-72, 92, 0.8]]) {
    treeCoords.push([tx, tz, ts, Math.abs(Math.round(tx)) % 4]);
  }

  // 3. Pond perimeter woodland & bushes (west, south & NW of the exact IGN Pond — clear of Big Red Barn!)
  addHedgeLine(-184, 102, -176, 134, 4.8, 1.8, 1.0, 1.5);  // West bank oaks behind pond
  addHedgeLine(-174, 135, -142, 134, 4.8, 1.5, 0.95, 1.4); // South bank trees between pond and road
  addHedgeLine(-174, 86, -162, 68, 6.2, 1.5, 0.9, 1.3);    // Scattered grove west of Big Red Barn (clear of roof!)

  // 4. Roadside hedgerow along NW side of Route de La Hélinière (continuing west past La Mizière — exact sat_extended.jpg!)
  addHedgeLine(-405, 242, -335, 224, 6.8, 1.8, 0.95, 1.45);
  addHedgeLine(-332, 224, -264, 224, 6.0, 1.6, 0.95, 1.45);
  addHedgeLine(-262, 224, -214, 188, 5.4, 1.6, 0.95, 1.45);
  addHedgeLine(-212, 186, -162, 142, 5.4, 1.6, 0.95, 1.45);

  // 5. La Mizière enclave perimeter hedgerows + western & southern bocage field-border hedgerows (exact sat_extended.jpg!)
  addHedgeLine(-296, 250, -296, 336, 6.2, 1.8, 0.95, 1.45);
  addHedgeLine(-294, 338, -264, 382, 6.2, 1.8, 0.95, 1.45);
  addHedgeLine(-262, 382, -210, 358, 5.8, 1.8, 0.95, 1.45);
  addHedgeLine(-210, 356, -212, 248, 5.8, 1.8, 0.95, 1.45);
  // N-S hedgerow dividing the far-west green crop parcel from the golden arable field west of La Mizière
  addHedgeLine(-345, 240, -368, 455, 7.2, 2.0, 1.0, 1.5);
  // Crisp SW-to-SE southern boundary hedgerow below the tobacco field (exact bottom-left of sat_extended.jpg!)
  addHedgeLine(-355, 455, -210, 422, 6.8, 1.8, 1.0, 1.5);
  addHedgeLine(-208, 422, -62, 434, 6.8, 1.8, 1.0, 1.5);
  addHedgeLine(-60, 434, 48, 466, 7.2, 2.0, 1.0, 1.5);

  // 6. Large Oak Woodlot Copse strictly outside the eastern indentation of the tobacco field (exact IGN WOOD at 58, 268!)
  for (let i = 0; i < 64; i++) {
    const a = i * 2.399;
    const rad = Math.sqrt(i / 64) * 38;
    const tx = 58 + Math.cos(a) * rad * 1.08;
    const tz = 268 + Math.sin(a) * rad * 1.04;
    if (isClearOfField(tx, tz, 4.2)) {
      treeCoords.push([tx, tz, 1.1 + (i % 4) * 0.28, i % 4]);
    }
  }
  // SE hedgerow running south from woodlot toward SE livestock farm
  addHedgeLine(54, 312, 62, 378, 7.5, 2.0, 1.0, 1.45);
  addHedgeLine(62, 380, 22, 415, 7.5, 2.0, 1.0, 1.45);

  // 7. East greenhouse hedgerow (IGN WOOD at x = 209, z = -40) & Farmyard north-east / west hedges
  addHedgeLine(208, -72, 210, -10, 5.5, 1.8, 1.0, 1.5);
  addHedgeLine(46, -28, 74, -22, 5.5, 1.6, 0.85, 1.3);
  addHedgeLine(-38, -28, -38, 12, 6.2, 1.4, 0.9, 1.35);

  // 8. Northern & NE bocage field-division hedgerows (exact sat_extended.jpg!)
  addHedgeLine(104, -270, 96, -110, 6.8, 2.0, 1.0, 1.5);     // N-S hedge east of north stubble
  addHedgeLine(96, -110, 220, -108, 6.8, 2.0, 1.0, 1.5);     // E-W hedge south of NE paddock
  addHedgeLine(-210, -270, -212, -370, 8.5, 2.0, 1.05, 1.5); // West border of far-north green field
  addHedgeLine(-320, -210, -210, -268, 8.5, 2.0, 1.05, 1.5);
  addHedgeLine(132, -270, 154, -440, 9.5, 2.2, 1.05, 1.55);  // East border of far-north green field
  addHedgeLine(196, -226, 320, -228, 7.5, 2.2, 1.05, 1.55);  // Hedgerow behind La Lande Havard!
  addHedgeLine(-340, -175, -240, -260, 11.0, 2.5, 1.0, 1.5); // Hedgerow near NW lagoons!

  // Blender-Refined True-3D Mayenne Bocage Oak Trees (Oak_Wood + 404-sprig Oak_Foliage GLB, instanced across estate!)
  const treeTints = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xf0f6e2),
    new THREE.Color(0xfbf2d8),
    new THREE.Color(0xe2edd2)
  ];

  const gltfLoader = new GLTFLoader();
  gltfLoader.load('./assets/models/oak_tree.glb?v=21', (gltf) => {
    let woodMesh = null;
    let foliageMesh = null;
    gltf.scene.traverse((child) => {
      if (!child.isMesh) return;
      if (child.name.toLowerCase().includes('wood')) woodMesh = child;
      else if (child.name.toLowerCase().includes('foliage')) foliageMesh = child;
    });
    if (!woodMesh || !foliageMesh) return;

    const woodMat = woodMesh.material.clone();
    woodMat.roughness = 0.94;
    woodMat.metalness = 0.0;
    woodMat.envMapIntensity = 0.16;

    const folMat = foliageMesh.material.clone();
    folMat.alphaTest = 0.45;
    folMat.transparent = false;
    folMat.side = THREE.DoubleSide;
    folMat.roughness = 0.90;
    folMat.metalness = 0.0;
    folMat.envMapIntensity = 0.18;

    const count = treeCoords.length;
    const oakWoodInst = new THREE.InstancedMesh(woodMesh.geometry, woodMat, count);
    const oakFoliageInst = new THREE.InstancedMesh(foliageMesh.geometry, folMat, count);
    oakWoodInst.castShadow = true;
    oakWoodInst.receiveShadow = true;
    oakFoliageInst.castShadow = true;
    oakFoliageInst.receiveShadow = true;

    const tDummy = new THREE.Object3D();
    treeCoords.forEach(([x, z, s, shadeIdx], i) => {
      // Natural non-uniform oak height/spread variation + full 360° yaw so every tree feels unique
      const hVar = 0.90 + ((i * 29) % 10) * 0.024;
      const wVar = 0.92 + ((i * 17) % 10) * 0.020;
      tDummy.position.set(x, 0.0, z);
      tDummy.rotation.set(0, (i * 2.39996) % (Math.PI * 2), 0);
      tDummy.scale.set(s * wVar, s * hVar, s * wVar);
      tDummy.updateMatrix();
      oakWoodInst.setMatrixAt(i, tDummy.matrix);
      oakFoliageInst.setMatrixAt(i, tDummy.matrix);
      oakFoliageInst.setColorAt(i, treeTints[shadeIdx]);
    });
    oakWoodInst.instanceMatrix.needsUpdate = true;
    oakFoliageInst.instanceMatrix.needsUpdate = true;
    if (oakFoliageInst.instanceColor) oakFoliageInst.instanceColor.needsUpdate = true;
    // Legacy farm-sim oak trees stay inside disabled estateGroup (Step 2 / Layer 2 replaces them with 1 km verified trees!)
    estateGroup.add(oakWoodInst, oakFoliageInst);
  });

  // ==================== SUBTLE RED TOBACCO-ZONE FLOOR BORDER + TOGGLEABLE SATELLITE OVERLAY ====================
  function makeRectOutline(cx, cz, w, d, color, y = 0.16) {
    const pts = [
      new THREE.Vector3(cx - w / 2, y, cz - d / 2),
      new THREE.Vector3(cx + w / 2, y, cz - d / 2),
      new THREE.Vector3(cx + w / 2, y, cz + d / 2),
      new THREE.Vector3(cx - w / 2, y, cz + d / 2),
      new THREE.Vector3(cx - w / 2, y, cz - d / 2)
    ];
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color }));
  }

  const tz = LAYOUT.tobaccoZone;
  const redZoneStripe = makeRectOutline(tz.centerX, tz.centerZ, tz.width - 0.3, tz.depth - 0.3, COLORS.zoneB, 0.17);
  farmSimGroup.add(redZoneStripe);

  const overlayGroup = new THREE.Group();
  farmSimGroup.add(overlayGroup);

  const arrowsGroup = new THREE.Group();
  farmSimGroup.add(arrowsGroup);

  const routeGroup = new THREE.Group();
  farmSimGroup.add(routeGroup);

  const fieldBorderPts = [...FIELD_POLYGON, FIELD_POLYGON[0]].map(([x, z]) => new THREE.Vector3(x, 0.3, z));
  const fieldBorder = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(fieldBorderPts),
    new THREE.LineBasicMaterial({ color: COLORS.zoneA })
  );
  fieldGroup.add(fieldBorder);

  const fieldTint = new THREE.Mesh(
    soilGeo,
    new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.16, depthWrite: false })
  );
  fieldTint.rotation.x = -Math.PI / 2;
  fieldTint.position.y = 0.14;
  fieldGroup.add(fieldTint);

  const outlineA = makeRectOutline(LAYOUT.ovens.baseX, LAYOUT.ovens.centerZ, 14.4, 28.5, COLORS.zoneA, 0.18);
  const ringC = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.75, 32),
    new THREE.MeshBasicMaterial({ color: COLORS.zoneC, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  ringC.rotation.x = -Math.PI / 2;
  ringC.position.set(LAYOUT.stationC.x, 0.17, LAYOUT.stationC.z);

  const outlineD = makeRectOutline(LAYOUT.stationD.x, LAYOUT.stationD.z, 10.6, 3.4, COLORS.zoneD, 0.18);
  const outlineE = makeRectOutline(LAYOUT.stationE.x, LAYOUT.stationE.z, 3.6, 4.8, COLORS.zoneE, 0.18);
  const outlineF = makeRectOutline(LAYOUT.stationF.x, LAYOUT.stationF.z, 18.0, 3.6, COLORS.zoneF, 0.18);
  const outlineG = makeRectOutline(LAYOUT.stationG.x, LAYOUT.stationG.z, 5.4, 5.6, COLORS.zoneG, 0.18);

  overlayGroup.add(outlineA, ringC, outlineD, outlineE, outlineF, outlineG);

  const yellowRoute = createRibbon(HAUL_ROUTE_POINTS, 1.35, 0.15, COLORS.routeYellow, 0.68);
  routeGroup.add(yellowRoute.mesh);

  const blackArrowPts = [[12, -5], [8.5, -2], [7.2, 2.0], [6.6, 5.8]];
  const blackArrow = createRibbon(blackArrowPts, 0.55, 0.22, COLORS.arrowBlack, 0.9);
  arrowsGroup.add(blackArrow.mesh);
  arrowsGroup.add(createArrowHead(new THREE.Vector3(6.6, 0.25, 6.0), new THREE.Vector3(-0.1, 0, 1).normalize(), COLORS.arrowBlack, 1.2));

  const blueArrow1Pts = [[-12.2, 13.8], [-13.4, 13.8], [-13.4, 2.0], [-14.4, -7.2], [-20.5, -7.2]];
  const blueArrow1 = createRibbon(blueArrow1Pts, 0.55, 0.24, COLORS.arrowDarkBlue, 0.9);
  arrowsGroup.add(blueArrow1.mesh);
  arrowsGroup.add(createArrowHead(new THREE.Vector3(-21.0, 0.28, -7.2), new THREE.Vector3(-1, 0, 0).normalize(), COLORS.arrowDarkBlue, 1.25));

  const blueArrow2Pts = [[-20.5, -12], [-15.8, -12], [-15.8, 2.0], [-15.4, 14.5]];
  const blueArrow2 = createRibbon(blueArrow2Pts, 0.55, 0.24, COLORS.arrowDarkBlue, 0.9);
  arrowsGroup.add(blueArrow2.mesh);
  arrowsGroup.add(createArrowHead(new THREE.Vector3(-15.4, 0.28, 15.0), new THREE.Vector3(0.05, 0, 1).normalize(), COLORS.arrowDarkBlue, 1.25));

  const flowBeads = [];
  const beadGeo = new THREE.SphereGeometry(0.28, 8, 8);
  function addFlowBeads(curve, count, color, parent) {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(beadGeo, mat);
      parent.add(m);
      flowBeads.push({ mesh: m, curve, t: i / count, speed: 0.16 });
    }
  }
  addFlowBeads(blackArrow.curve, 3, 0x22c55e, arrowsGroup);
  addFlowBeads(blueArrow1.curve, 4, 0x60a5fa, arrowsGroup);
  addFlowBeads(blueArrow2.curve, 4, 0xfacc15, arrowsGroup);

  function updateFlowBeads(dt) {
    if (!arrowsGroup.visible) return;
    for (const b of flowBeads) {
      b.t = (b.t + dt * b.speed) % 1;
      const p = b.curve.getPoint(b.t);
      b.mesh.position.set(p.x, 0.45, p.z);
    }
  }

  function updateOverlayLayout(params) {
    outlineA.position.x = params.posA;
    ringC.position.x = LAYOUT.stationC.x + params.posC;
    outlineD.position.x = params.posDE;
    outlineE.position.x = params.posDE;
    outlineF.position.z = params.posFG;
    outlineG.position.z = params.posFG;
  }

  function setVisibilityFlags(params) {
    overlayGroup.visible = params.showOverlay;
    fieldBorder.visible = params.showOverlay;
    fieldTint.visible = params.showOverlay;
    arrowsGroup.visible = params.showArrows;
    routeGroup.visible = params.showRoute;
    const fxOn = params.cinematicFx !== false && farmSimGroup.visible;
    atmosphereGroup.visible = fxOn;
    sunSprite.visible = params.cinematicFx !== false;
    sunHaloSprite.visible = params.cinematicFx !== false;
  }

  function setFarmSimVisible(visible) {
    farmSimGroup.visible = visible;
    atmosphereGroup.visible = visible;
  }

  function placeFarmSimAt(x, y, z, scale = 0.77) {
    // In simulation-ferme config.js, Hangar B center is (14, 14)
    farmSimGroup.scale.setScalar(scale);
    farmSimGroup.position.set(x - 14 * scale, y + 0.18, z - 14 * scale);
    farmSimGroup.updateMatrixWorld(true);
  }

  function setGreenhouseRelocated(relocated) {
    const tgt = relocated ? LAYOUT.greenhouseRelocated : LAYOUT.greenhouse;
    ghGroup.position.set(tgt.x, 0.05, tgt.z);
    ghGroup.rotation.y = tgt.rotY;
    // Keep the 2nd Hangar & relocated greenhouse clear of the closer eastern mist banks in Setup 4
    for (const m of perimeterMistBanks) {
      if (m.nearEast) m.sprite.visible = !relocated;
    }
  }

  setSunHour(11.0);

  return {
    renderer,
    scene,
    farmSimGroup,
    camera,
    setSunHour,
    setFarmSimVisible,
    placeFarmSimAt,
    updateFieldHarvest,
    updateFieldScale,
    updateFlowBeads,
    updateAtmosphere,
    updateOverlayLayout,
    setVisibilityFlags,
    setGreenhouseRelocated,
    haulCurve: yellowRoute.curve,
    getHarvesterPoseAtFraction,
    getHeadlandPose,
    headlandLength,
    fieldGroup
  };
}
