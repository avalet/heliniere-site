import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Deterministic lightweight PRNG so every procedural botanical texture is crisp & repeatable
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mergeGeos(geoms) {
  let total = 0;
  for (const g of geoms) {
    const ng = g.index ? g.toNonIndexed() : g;
    total += ng.attributes.position.count;
  }
  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const uvs = new Float32Array(total * 2);
  let off = 0;
  for (const g of geoms) {
    const ng = g.index ? g.toNonIndexed() : g;
    if (!ng.attributes.normal) ng.computeVertexNormals();
    positions.set(ng.attributes.position.array, off * 3);
    normals.set(ng.attributes.normal.array, off * 3);
    if (ng.attributes.uv) uvs.set(ng.attributes.uv.array, off * 2);
    off += ng.attributes.position.count;
    if (ng !== g) ng.dispose();
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return out;
}

// ==================== 100% PROCEDURAL BOTANICAL & ROCK TEXTURES ====================
function makeBarkTexture(baseHex = '#594737', darkHex = '#2e2219', seed = 101) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    const x = rng() * 256;
    const w = 2 + rng() * 5;
    ctx.fillStyle = rng() > 0.35 ? darkHex : 'rgba(135,120,102,0.28)';
    ctx.globalAlpha = 0.25 + rng() * 0.45;
    ctx.fillRect(x, 0, w, 256);
  }
  ctx.globalAlpha = 1;
  // Subtle lichen patches + deep vertical bark fissures
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = rng() > 0.45 ? 'rgba(108,132,80,0.28)' : 'rgba(162,158,136,0.22)';
    ctx.beginPath();
    ctx.ellipse(rng() * 256, rng() * 256, 4 + rng() * 10, 6 + rng() * 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const barkGrad = ctx.createLinearGradient(0, 200, 0, 256);
  barkGrad.addColorStop(0, 'rgba(32,40,20,0)');
  barkGrad.addColorStop(1, 'rgba(38,52,24,0.42)');
  ctx.fillStyle = barkGrad;
  ctx.fillRect(0, 200, 256, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBroadleafSprigTexture(palette, seed = 202, addBlossoms = false) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  ctx.clearRect(0, 0, 256, 256);

  // Subtle woody twigs
  ctx.strokeStyle = '#4a3928';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 240); ctx.lineTo(128, 60);
  ctx.moveTo(128, 175); ctx.lineTo(54, 118);
  ctx.moveTo(128, 160); ctx.lineTo(202, 108);
  ctx.moveTo(128, 112); ctx.lineTo(80, 62);
  ctx.moveTo(128, 108); ctx.lineTo(176, 62);
  ctx.stroke();

  // Layered leaves (richer inner occlusion shadow bottom-right, warmer sunlit olive-green crown top-left)
  for (let i = 0; i < 380; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.56) * 110;
    const x = 128 + Math.cos(ang) * rad;
    const y = 126 + Math.sin(ang) * rad * 0.94;
    const radialAO = 1.0 - Math.min(1.0, (1.0 - rad / 110) * 0.25);
    const sunBias = (((256 - y) / 256) * 0.62 + ((256 - x) / 256) * 0.26 + (rng() - 0.36) * 0.34) * radialAO;
    const idx = Math.max(0, Math.min(palette.length - 1, Math.floor(sunBias * palette.length)));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng() * Math.PI * 2);
    ctx.fillStyle = palette[idx];
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5 + rng() * 11.5, 4.2 + rng() * 6.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (addBlossoms) {
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.6) * 86;
      ctx.fillStyle = rng() > 0.4 ? '#f5efe1' : '#f4cad6';
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * r, 118 + Math.sin(a) * r * 0.85, 3 + rng() * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeWillowFrondTexture(seed = 303) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  ctx.clearRect(0, 0, 256, 256);

  const shades = ['#3e5c34', '#50723e', '#65884a', '#7c9f5b', '#93b270'];
  for (let s = 0; s < 22; s++) {
    const startX = 28 + (s / 21) * 200 + (rng() - 0.5) * 10;
    const endY = 180 + rng() * 72;
    const sway = (rng() - 0.5) * 22;
    ctx.strokeStyle = '#5a6840';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, 8);
    ctx.quadraticCurveTo(startX + sway, endY * 0.5, startX + sway * 1.2, endY);
    ctx.stroke();

    for (let y = 16; y < endY; y += 9) {
      const t = y / endY;
      const lx = startX + sway * t * 1.15;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(lx + side * 4, y);
        ctx.rotate(side * 0.45 + (rng() - 0.5) * 0.3);
        ctx.fillStyle = shades[Math.min(shades.length - 1, Math.floor((1 - t * 0.45) * shades.length * rng() * 1.35))];
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.2, 11 + rng() * 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeConiferBoughTexture(seed = 404) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  ctx.clearRect(0, 0, 256, 256);

  const shades = ['#182d1f', '#1f3b26', '#284a2f', '#345c38', '#446e43'];
  // Overlapping triangular evergreen needle fans
  for (let i = 0; i < 240; i++) {
    const t = rng(); // 0=top, 1=bottom
    const y = 18 + t * 224;
    const halfW = 14 + t * 100;
    const x = 128 + (rng() - 0.5) * 2 * halfW;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((x - 128) * 0.008 + (rng() - 0.5) * 0.9);
    ctx.fillStyle = shades[Math.min(shades.length - 1, Math.floor((1 - t * 0.35) * rng() * shades.length * 1.25))];
    ctx.beginPath();
    ctx.ellipse(0, 0, 5 + rng() * 5, 13 + rng() * 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeMossyRockTexture(seed = 505) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  ctx.fillStyle = '#79766c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 220; i++) {
    const x = rng() * 256, y = rng() * 256, r = 6 + rng() * 24;
    const pick = rng();
    ctx.fillStyle = pick < 0.36 ? 'rgba(92,88,80,0.42)' : (pick < 0.72 ? 'rgba(148,144,132,0.34)' : 'rgba(84,104,60,0.30)');
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 3600; i++) {
    const v = 64 + Math.floor(rng() * 118);
    ctx.fillStyle = `rgba(${v},${v - 2},${v - 9},0.34)`;
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  // Subtle mossy top highlight for natural shaded rock silhouette
  const rg = ctx.createLinearGradient(0, 0, 0, 256);
  rg.addColorStop(0, 'rgba(92,116,62,0.28)');
  rg.addColorStop(0.45, 'rgba(0,0,0,0)');
  rg.addColorStop(1, 'rgba(28,26,22,0.24)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeReedTexture(seed = 606) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  ctx.clearRect(0, 0, 128, 256);
  for (let i = 0; i < 16; i++) {
    const bx = 28 + rng() * 72;
    const tx = bx + (rng() - 0.5) * 64;
    const ty = 12 + rng() * 95;
    ctx.strokeStyle = rng() > 0.35 ? '#5b7a36' : '#7b8d45';
    ctx.lineWidth = 3 + rng() * 2.5;
    ctx.beginPath();
    ctx.moveTo(bx, 255);
    ctx.quadraticCurveTo((bx + tx) * 0.5 + (rng() - 0.5) * 14, 150, tx, ty);
    ctx.stroke();
    // Occasional cattail spike
    if (i % 5 === 0) {
      ctx.fillStyle = '#573a20';
      ctx.beginPath();
      ctx.ellipse(tx, ty + 20, 5, 16, (tx - bx) * 0.008, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


function makeFernTexture(seed = 707) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  ctx.clearRect(0, 0, 128, 256);
  ctx.strokeStyle = '#385c23';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(64, 252); ctx.lineTo(64, 24); ctx.stroke();
  for (let y = 32; y < 228; y += 11) {
    const t = (y - 32) / 196;
    const w = 10 + Math.sin(t * Math.PI) * 44;
    for (const s of [-1, 1]) {
      ctx.fillStyle = rng() > 0.4 ? '#4a7a2c' : '#618f38';
      ctx.beginPath();
      ctx.ellipse(64 + s * w * 0.5, y, w * 0.52, 4.2, s * -0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


function makeWildflowerTexture(seed = 808) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  ctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 20; i++) {
    const bx = 22 + rng() * 84;
    const tx = bx + (rng() - 0.5) * 44;
    const ty = 22 + rng() * 54;
    ctx.strokeStyle = rng() > 0.5 ? '#4c7830' : '#6f963d';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(bx, 128);
    ctx.quadraticCurveTo((bx + tx) * 0.5, 92, tx, ty);
    ctx.stroke();
  }
  const flowerCols = ['#fff8e0', '#f7d84c', '#e6b8e8', '#f5c2d1'];
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = flowerCols[i % flowerCols.length];
    ctx.beginPath();
    ctx.arc(24 + rng() * 80, 26 + rng() * 50, 3.2 + rng() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ==================== 100% PROCEDURAL WALKWAY TEXTURES ====================
function makeDirtTrackTexture(seed = 911) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  // Crisp warm cream-ochre compacted earth (readable from aerial views!)
  ctx.fillStyle = '#d6c096';
  ctx.fillRect(0, 0, 256, 256);

  // Warm tan subtle shoulders (no muddy green fade that vanishes into pastures)
  const gTop = ctx.createLinearGradient(0, 0, 0, 32);
  gTop.addColorStop(0, 'rgba(164, 134, 92, 0.55)');
  gTop.addColorStop(1, 'rgba(164, 134, 92, 0.0)');
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, 256, 32);

  const gBot = ctx.createLinearGradient(0, 256, 0, 224);
  gBot.addColorStop(0, 'rgba(164, 134, 92, 0.55)');
  gBot.addColorStop(1, 'rgba(164, 134, 92, 0.0)');
  ctx.fillStyle = gBot;
  ctx.fillRect(0, 224, 256, 32);

  // Darker compacted twin wheel ruts
  for (const ry of [82, 174]) {
    const gr = ctx.createLinearGradient(0, ry - 26, 0, ry + 26);
    gr.addColorStop(0, 'rgba(155, 125, 82, 0.0)');
    gr.addColorStop(0.5, 'rgba(155, 125, 82, 0.52)');
    gr.addColorStop(1, 'rgba(155, 125, 82, 0.0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, ry - 26, 256, 52);
  }

  // Organic grit & tiny stone specks
  for (let i = 0; i < 2400; i++) {
    const x = rng() * 256, y = rng() * 256;
    const pick = rng();
    ctx.fillStyle = pick < 0.45 ? 'rgba(128,98,62,0.30)' : (pick < 0.88 ? 'rgba(238,224,196,0.36)' : 'rgba(156,132,88,0.28)');
    const sz = 1 + rng() * 2.2;
    ctx.fillRect(x, y, sz, sz);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeHikePathTexture(seed = 944) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  // Rich warm Mayenne sandy-ochre / terracotta hiking footpath base
  ctx.fillStyle = '#c99c62';
  ctx.fillRect(0, 0, 256, 256);

  // Crisp subtle warm-tan edges (NO muddy green edge fade!)
  const gTop = ctx.createLinearGradient(0, 0, 0, 30);
  gTop.addColorStop(0, 'rgba(181, 140, 86, 0.65)');
  gTop.addColorStop(1, 'rgba(181, 140, 86, 0.0)');
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, 256, 30);

  const gBot = ctx.createLinearGradient(0, 256, 0, 226);
  gBot.addColorStop(0, 'rgba(181, 140, 86, 0.65)');
  gBot.addColorStop(1, 'rgba(181, 140, 86, 0.0)');
  ctx.fillStyle = gBot;
  ctx.fillRect(0, 226, 256, 30);

  // Darker compacted center footpath tread
  const gMid = ctx.createLinearGradient(0, 76, 0, 180);
  gMid.addColorStop(0, 'rgba(138, 97, 54, 0.0)');
  gMid.addColorStop(0.5, 'rgba(138, 97, 54, 0.56)');
  gMid.addColorStop(1, 'rgba(138, 97, 54, 0.0)');
  ctx.fillStyle = gMid;
  ctx.fillRect(0, 76, 256, 104);

  // Fine compacted earth & pebble grain
  for (let i = 0; i < 2800; i++) {
    const x = rng() * 256, y = rng() * 256;
    const pick = rng();
    ctx.fillStyle = pick < 0.45 ? 'rgba(116,78,42,0.34)' : (pick < 0.85 ? 'rgba(226,192,138,0.34)' : 'rgba(162,118,68,0.28)');
    const sz = 1 + rng() * 2.2;
    ctx.fillRect(x, y, sz, sz);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeGravelLaneTexture(seed = 922) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  // Crisp bright pale limestone gravel (promenade & garden walkways)
  ctx.fillStyle = '#e3dccb';
  ctx.fillRect(0, 0, 256, 256);

  // Softly worn warm limestone edges
  const gTop = ctx.createLinearGradient(0, 0, 0, 26);
  gTop.addColorStop(0, 'rgba(176, 166, 142, 0.52)');
  gTop.addColorStop(1, 'rgba(176, 166, 142, 0.0)');
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, 256, 26);
  const gBot = ctx.createLinearGradient(0, 256, 0, 230);
  gBot.addColorStop(0, 'rgba(176, 166, 142, 0.52)');
  gBot.addColorStop(1, 'rgba(176, 166, 142, 0.0)');
  ctx.fillStyle = gBot;
  ctx.fillRect(0, 230, 256, 26);

  // Fine crushed limestone pebbles
  for (let i = 0; i < 3600; i++) {
    const x = rng() * 256, y = rng() * 256;
    const v = 172 + Math.floor(rng() * 78);
    ctx.fillStyle = `rgba(${v},${v - 6},${v - 16},0.46)`;
    const sz = 1 + rng() * 2.4;
    ctx.fillRect(x, y, sz, sz);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeWoodlandTrailTexture(seed = 933) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  // Warm humus-ochre woodland earth (readable under green canopies!)
  ctx.fillStyle = '#9c764e';
  ctx.fillRect(0, 0, 256, 256);

  // Darker worn center path
  const gMid = ctx.createLinearGradient(0, 84, 0, 172);
  gMid.addColorStop(0, 'rgba(112, 78, 46, 0.0)');
  gMid.addColorStop(0.5, 'rgba(112, 78, 46, 0.48)');
  gMid.addColorStop(1, 'rgba(112, 78, 46, 0.0)');
  ctx.fillStyle = gMid;
  ctx.fillRect(0, 84, 256, 88);

  // Subtle leaf litter & soil speckles
  for (let i = 0; i < 2200; i++) {
    const x = rng() * 256, y = rng() * 256;
    const pick = rng();
    ctx.fillStyle = pick < 0.4 ? 'rgba(92,64,38,0.36)' : (pick < 0.8 ? 'rgba(196,154,104,0.34)' : 'rgba(128,116,66,0.26)');
    const w = 1.5 + rng() * 3.0;
    const h = 1 + rng() * 2.0;
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function resamplePolyline(pts, maxStep = 3.5) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(len / maxStep));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  if (pts.length) out.push(pts[pts.length - 1]);
  return out;
}

function buildWalkwayRibbonGeo(pts, width, yFn, uvScale = 0.14) {
  const dense = resamplePolyline(pts, 3.5);
  if (dense.length < 2) return null;
  const positions = [];
  const uvs = [];
  const indices = [];
  let accumLen = 0;

  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) accumLen += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let tx = next[0] - prev[0];
    let tz = next[1] - prev[1];
    const tlen = Math.hypot(tx, tz) || 1;
    tx /= tlen; tz /= tlen;
    const nx = -tz * (width * 0.5);
    const nz = tx * (width * 0.5);

    const lx = x - nx, lz = z - nz;
    const rx = x + nx, rz = z + nz;
    positions.push(lx, yFn(lx, lz), lz);
    positions.push(rx, yFn(rx, rz), rz);
    uvs.push(accumLen * uvScale, 0, accumLen * uvScale, 1);

    if (i < dense.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      // Upward-facing (+Y normal) winding!
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ==================== GEOMETRY BUILDERS (NORMALIZED: height=1, radius=1 where applicable) ====================
function createBranchingTrunkGeo(topY = 0.62, rBot = 0.11, rTop = 0.04, branches = true) {
  const parts = [];
  const main = new THREE.CylinderGeometry(rTop, rBot, topY, 6);
  main.translate(0, topY * 0.5, 0);
  parts.push(main);
  if (branches) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const b = new THREE.CylinderGeometry(rTop * 0.55, rTop * 0.9, 0.28, 5);
      b.translate(0, 0.14, 0);
      b.rotateZ(0.58);
      b.rotateY(a);
      b.translate(0, topY * 0.68, 0);
      parts.push(b);
    }
  }
  return mergeGeos(parts);
}

function createCrossedCrownGeo(centerY = 0.68, width = 1.9, height = 0.66, withCap = true) {
  const planes = [];
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const p = new THREE.PlaneGeometry(width, height);
    p.rotateY(a);
    p.translate(0, centerY, 0);
    planes.push(p);
  }
  if (withCap) {
    const cap1 = new THREE.PlaneGeometry(width * 0.92, width * 0.92);
    cap1.rotateX(-Math.PI / 2);
    cap1.translate(0, centerY + height * 0.12, 0);
    planes.push(cap1);
    const cap2 = new THREE.PlaneGeometry(width * 0.72, width * 0.72);
    cap2.rotateX(-Math.PI / 2);
    cap2.rotateY(Math.PI / 4);
    cap2.translate(0, centerY + height * 0.34, 0);
    planes.push(cap2);
  }
  return mergeGeos(planes);
}

function createWillowCrownGeo() {
  const planes = [];
  // Cascading drooping frond curtains arranged in a lush ring
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.PlaneGeometry(1.35, 0.72);
    p.translate(0, -0.22, 0);
    p.rotateX(0.22);
    p.rotateY(a);
    p.translate(Math.sin(a) * 0.42, 0.72, Math.cos(a) * 0.42);
    planes.push(p);
  }
  const cap = new THREE.PlaneGeometry(1.75, 1.75);
  cap.rotateX(-Math.PI / 2);
  cap.translate(0, 0.78, 0);
  planes.push(cap);
  return mergeGeos(planes);
}

function createPoplarCrownGeo() {
  const planes = [];
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const p = new THREE.PlaneGeometry(1.85, 0.88);
    p.rotateY(a);
    p.translate(0, 0.56, 0);
    planes.push(p);
  }
  return mergeGeos(planes);
}

function createConiferCrownGeo() {
  const planes = [];
  // 3 stacked tapered evergreen tiers
  const tiers = [
    { y: 0.36, w: 1.9, h: 0.44 },
    { y: 0.60, w: 1.45, h: 0.42 },
    { y: 0.82, w: 0.95, h: 0.38 },
  ];
  for (const t of tiers) {
    for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
      const p = new THREE.PlaneGeometry(t.w, t.h);
      p.rotateY(a);
      p.translate(0, t.y, 0);
      planes.push(p);
    }
  }
  return mergeGeos(planes);
}

function createBoulderGeo(seed = 909) {
  const rng = mulberry32(seed);
  const g = new THREE.IcosahedronGeometry(1.0, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = 0.82 + 0.28 * Math.sin(x * 2.7 + seed) * Math.cos(z * 3.1 - seed * 0.5) + (rng() - 0.5) * 0.14;
    x *= n; y *= n * (y < 0 ? 0.55 : 0.95); z *= n;
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

function createFernRosetteGeo() {
  const planes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.PlaneGeometry(0.55, 1.05);
    p.translate(0, 0.48, 0);
    p.rotateX(0.68);
    p.rotateY(a);
    planes.push(p);
  }
  return mergeGeos(planes);
}

function createPlantCrossGeo(w, h) {
  const planes = [];
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const p = new THREE.PlaneGeometry(w, h);
    p.translate(0, h * 0.46, 0);
    p.rotateY(a);
    planes.push(p);
  }
  return mergeGeos(planes);
}

function loadOakGlb() {
  return new Promise((resolve) => {
    const loader = new GLTFLoader();
    loader.load('./assets/models/oak_tree.glb?v=21', (gltf) => {
      let woodMesh = null, foliageMesh = null;
      gltf.scene.traverse((c) => {
        if (!c.isMesh) return;
        const nm = c.name.toLowerCase();
        if (nm.includes('wood')) woodMesh = c;
        else if (nm.includes('foliage')) foliageMesh = c;
      });
      if (!woodMesh || !foliageMesh) return resolve(null);

      // Compute raw combined bounding box to normalize scale cleanly to real LiDAR (h, r)
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3();
      box.getSize(size);
      resolve({
        woodMesh,
        foliageMesh,
        rawH: Math.max(0.1, size.y),
        rawR: Math.max(0.1, Math.max(size.x, size.z) * 0.5),
      });
    }, undefined, () => resolve(null));
  });
}

export async function loadAndBuildLayer2(layer2Group, getTerrainHeight, onProgress = () => {}) {
  onProgress('Chargement Layer 2 (arbres LiDAR, buissons, rochers, plantes, sentiers)…', 86);
  const [data, oakAsset] = await Promise.all([
    fetch('./data/layer2_1km.json?v=3d19').then(r => { if (!r.ok) throw new Error('layer2_1km.json ' + r.status); return r.json(); }),
    loadOakGlb(),
  ]);

  const treesGroup = new THREE.Group(); treesGroup.name = 'Layer2_Trees';
  const bushesGroup = new THREE.Group(); bushesGroup.name = 'Layer2_Bushes';
  const rocksGroup = new THREE.Group(); rocksGroup.name = 'Layer2_Rocks';
  const plantsGroup = new THREE.Group(); plantsGroup.name = 'Layer2_Plants';
  const walkwaysGroup = new THREE.Group(); walkwaysGroup.name = 'Layer2_Walkways';
  layer2Group.add(walkwaysGroup, treesGroup, bushesGroup, rocksGroup, plantsGroup);

  // Materials (100% regenerated procedural canvas textures!)
  const barkMat = new THREE.MeshStandardMaterial({ map: makeBarkTexture('#5b4938', '#33261c', 11), roughness: 0.94, metalness: 0.0 });
  const darkBarkMat = new THREE.MeshStandardMaterial({ map: makeBarkTexture('#46382b', '#221a13', 22), roughness: 0.95, metalness: 0.0 });
  const broadleafMat = new THREE.MeshStandardMaterial({
    map: makeBroadleafSprigTexture(['#244019', '#315422', '#426a2a', '#578034', '#6f9640', '#84a64d'], 202),
    alphaTest: 0.44, side: THREE.DoubleSide, roughness: 0.88, envMapIntensity: 0.18,
  });
  const willowMat = new THREE.MeshStandardMaterial({
    map: makeWillowFrondTexture(303),
    alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.86, envMapIntensity: 0.2,
  });
  const poplarMat = new THREE.MeshStandardMaterial({
    map: makeBroadleafSprigTexture(['#2c4a1d', '#3c6127', '#507a32', '#69943e', '#82aa4e'], 355),
    alphaTest: 0.44, side: THREE.DoubleSide, roughness: 0.88, envMapIntensity: 0.18,
  });
  const coniferMat = new THREE.MeshStandardMaterial({
    map: makeConiferBoughTexture(404),
    alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.90, envMapIntensity: 0.15,
  });
  const bushBocageMat = new THREE.MeshStandardMaterial({
    map: makeBroadleafSprigTexture(['#1f3a18', '#2d4f1e', '#3e6627', '#517c32', '#66913d'], 455),
    alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.90, envMapIntensity: 0.16,
  });
  const bushGardenMat = new THREE.MeshStandardMaterial({
    map: makeBroadleafSprigTexture(['#2a4b1f', '#3c6328', '#4f7a32', '#648f3e', '#7ba34a'], 499, true),
    alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.88, envMapIntensity: 0.18,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    map: makeMossyRockTexture(505), bumpMap: makeMossyRockTexture(505), bumpScale: 0.12, roughness: 0.92, metalness: 0.04,
  });
  const reedMat = new THREE.MeshStandardMaterial({
    map: makeReedTexture(606), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.88, envMapIntensity: 0.16,
  });
  const fernMat = new THREE.MeshStandardMaterial({
    map: makeFernTexture(707), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.86, envMapIntensity: 0.16,
  });
  const flowerMat = new THREE.MeshStandardMaterial({
    map: makeWildflowerTexture(808), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.86, envMapIntensity: 0.16,
  });
  const dirtTrackMat = new THREE.MeshStandardMaterial({
    map: makeDirtTrackTexture(911), roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const hikePathMat = new THREE.MeshStandardMaterial({
    map: makeHikePathTexture(944), roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const gravelLaneMat = new THREE.MeshStandardMaterial({
    map: makeGravelLaneTexture(922), roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const woodlandTrailMat = new THREE.MeshStandardMaterial({
    map: makeWoodlandTrailTexture(933), roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const walkwayItems = data.walkways || [];

  const treeTints = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xf0f6df),
    new THREE.Color(0xfaf1d4),
    new THREE.Color(0xe0ebd0),
  ];

  // Bucket trees by species: 0=Oak, 1=Broadleaf, 2=Willow, 3=Poplar, 4=Conifer
  const spBuckets = [[], [], [], [], []];
  for (const t of (data.trees || [])) {
    const sp = (t[4] >= 0 && t[4] <= 4) ? t[4] : 0;
    spBuckets[sp].push(t);
  }

  // Fallback: if oak GLB didn't load, fold oaks into broadleaf
  const treeMeshes = []; // { insts: [...], items: [...], sxFn, syFn, yOffFn }
  const dummy = new THREE.Object3D();

  function addTreeSpecies(items, woodGeo, woodMat, folGeo, folMat, rawH = 1.0, rawR = 1.0) {
    if (!items.length) return;
    const wInst = new THREE.InstancedMesh(woodGeo, woodMat, items.length);
    const fInst = new THREE.InstancedMesh(folGeo, folMat, items.length);
    wInst.castShadow = true; wInst.receiveShadow = true;
    fInst.castShadow = true; fInst.receiveShadow = true;
    items.forEach((t, i) => {
      const [, , , , , tintIdx] = t;
      fInst.setColorAt(i, treeTints[tintIdx % treeTints.length]);
    });
    if (fInst.instanceColor) fInst.instanceColor.needsUpdate = true;
    treesGroup.add(wInst, fInst);
    treeMeshes.push({ insts: [wInst, fInst], items, rawH, rawR });
  }

  if (oakAsset) {
    const owm = oakAsset.woodMesh.material.clone();
    owm.roughness = 0.94; owm.metalness = 0.0; owm.envMapIntensity = 0.16;
    const ofm = oakAsset.foliageMesh.material.clone();
    ofm.alphaTest = 0.45; ofm.transparent = false; ofm.side = THREE.DoubleSide; ofm.roughness = 0.88; ofm.envMapIntensity = 0.18;
    addTreeSpecies(spBuckets[0], oakAsset.woodMesh.geometry, owm, oakAsset.foliageMesh.geometry, ofm, oakAsset.rawH, oakAsset.rawR);
  } else {
    spBuckets[1].push(...spBuckets[0]);
  }
  addTreeSpecies(spBuckets[1], createBranchingTrunkGeo(0.62, 0.10, 0.04, true), barkMat, createCrossedCrownGeo(0.68, 1.9, 0.68, true), broadleafMat, 1.0, 1.0);
  addTreeSpecies(spBuckets[2], createBranchingTrunkGeo(0.58, 0.11, 0.04, true), barkMat, createWillowCrownGeo(), willowMat, 1.0, 1.0);
  addTreeSpecies(spBuckets[3], createBranchingTrunkGeo(0.45, 0.09, 0.03, false), barkMat, createPoplarCrownGeo(), poplarMat, 1.0, 1.0);
  addTreeSpecies(spBuckets[4], createBranchingTrunkGeo(0.32, 0.09, 0.03, false), darkBarkMat, createConiferCrownGeo(), coniferMat, 1.0, 1.0);

  // Bushes: 0 = bocage, 1 = garden
  const bushBuckets = [[], []];
  for (const b of (data.bushes || [])) bushBuckets[b[4] === 1 ? 1 : 0].push(b);
  const bushGeo = createCrossedCrownGeo(0.46, 1.9, 0.92, true);
  const bushMeshes = [];
  [
    [bushBuckets[0], bushBocageMat],
    [bushBuckets[1], bushGardenMat],
  ].forEach(([items, mat]) => {
    if (!items.length) return;
    const inst = new THREE.InstancedMesh(bushGeo, mat, items.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    items.forEach((_, i) => inst.setColorAt(i, treeTints[i % treeTints.length]));
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    bushesGroup.add(inst);
    bushMeshes.push({ inst, items });
  });

  // Rocks (2 varied displaced granite boulders)
  const rockItems = data.rocks || [];
  const rockBuckets = [[], []];
  rockItems.forEach((rk, i) => rockBuckets[i % 2].push(rk));
  const rockMeshes = [];
  [createBoulderGeo(901), createBoulderGeo(977)].forEach((geo, idx) => {
    const items = rockBuckets[idx];
    if (!items.length) return;
    const inst = new THREE.InstancedMesh(geo, rockMat, items.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    rocksGroup.add(inst);
    rockMeshes.push({ inst, items });
  });

  // Plants: 0 = reeds, 1 = ferns, 2 = wildflowers
  const plantBuckets = [[], [], []];
  for (const p of (data.plants || [])) plantBuckets[(p[4] >= 0 && p[4] <= 2) ? p[4] : 2].push(p);
  const plantMeshes = [];
  [
    [plantBuckets[0], createPlantCrossGeo(1.3, 1.55), reedMat],
    [plantBuckets[1], createFernRosetteGeo(), fernMat],
    [plantBuckets[2], createPlantCrossGeo(0.85, 0.58), flowerMat],
  ].forEach(([items, geo, mat]) => {
    if (!items.length) return;
    const inst = new THREE.InstancedMesh(geo, mat, items.length);
    inst.castShadow = false;
    inst.receiveShadow = true;
    plantsGroup.add(inst);
    plantMeshes.push({ inst, items });
  });

  function rebuildWalkways(heightFn) {
    while (walkwaysGroup.children.length) {
      const c = walkwaysGroup.children.pop();
      if (c.geometry) c.geometry.dispose();
    }
    if (!walkwayItems.length) return;
    const buckets = { dirt: [], hike: [], gravel: [], woodland: [] };
    const safeWalkY = (x, z) => {
      const c = heightFn(x, z);
      const avg = 0.25 * (heightFn(x - 4, z) + heightFn(x + 4, z) + heightFn(x, z - 4) + heightFn(x, z + 4));
      return Math.max(c, avg) + 0.34;
    };
    for (const w of walkwayItems) {
      if (!w.pts || w.pts.length < 2) continue;
      const minW = w.k === 'farm_track' ? 3.0 : (w.k === 'rural_lane' ? 2.8 : (w.k === 'garden_path' ? 2.6 : 2.4));
      const effWidth = Math.max(minW, w.w || minW);
      const g = buildWalkwayRibbonGeo(w.pts, effWidth, safeWalkY, 0.14);
      if (!g) continue;
      if (w.k === 'garden_path') buckets.gravel.push(g);
      else if (w.k === 'woodland_path') buckets.woodland.push(g);
      else if (w.k === 'footpath' || w.k === 'rural_lane') buckets.hike.push(g);
      else buckets.dirt.push(g);
    }
    [
      [buckets.woodland, woodlandTrailMat],
      [buckets.hike, hikePathMat],
      [buckets.dirt, dirtTrackMat],
      [buckets.gravel, gravelLaneMat],
    ].forEach(([geoms, mat]) => {
      if (!geoms.length) return;
      const merged = mergeGeos(geoms);
      const mesh = new THREE.Mesh(merged, mat);
      mesh.receiveShadow = true;
      walkwaysGroup.add(mesh);
    });
  }

  function refreshHeights(heightFn) {
    rebuildWalkways(heightFn);

    // Trees
    for (const grp of treeMeshes) {
      grp.items.forEach(([x, z, h, r], i) => {
        const y = heightFn(x, z);
        const sx = (r / grp.rawR);
        const sy = (h / grp.rawH);
        dummy.position.set(x, y - 0.15, z);
        dummy.rotation.set(0, (i * 2.39996) % (Math.PI * 2), 0);
        dummy.scale.set(sx, sy, sx);
        dummy.updateMatrix();
        for (const inst of grp.insts) inst.setMatrixAt(i, dummy.matrix);
      });
      for (const inst of grp.insts) inst.instanceMatrix.needsUpdate = true;
    }

    // Bushes
    for (const grp of bushMeshes) {
      grp.items.forEach(([x, z, h, r], i) => {
        const y = heightFn(x, z);
        dummy.position.set(x, y - 0.08, z);
        dummy.rotation.set(0, (i * 1.93) % (Math.PI * 2), 0);
        dummy.scale.set(r, h, r);
        dummy.updateMatrix();
        grp.inst.setMatrixAt(i, dummy.matrix);
      });
      grp.inst.instanceMatrix.needsUpdate = true;
    }

    // Rocks (seated firmly into terrain slope)
    for (const grp of rockMeshes) {
      grp.items.forEach(([x, z, sx, sy, sz, rot], i) => {
        const y = heightFn(x, z);
        dummy.position.set(x, y + sy * 0.22 - 0.14, z);
        dummy.rotation.set(0.06 * Math.sin(rot), rot, 0.06 * Math.cos(rot));
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        grp.inst.setMatrixAt(i, dummy.matrix);
      });
      grp.inst.instanceMatrix.needsUpdate = true;
    }

    // Plants
    for (const grp of plantMeshes) {
      grp.items.forEach(([x, z, sc, rot], i) => {
        const y = heightFn(x, z);
        dummy.position.set(x, y - 0.04, z);
        dummy.rotation.set(0, rot, 0);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        grp.inst.setMatrixAt(i, dummy.matrix);
      });
      grp.inst.instanceMatrix.needsUpdate = true;
    }
  }

  refreshHeights(getTerrainHeight);
  layer2Group.visible = true;
  onProgress('Layer 2 prêt !', 98);

  let walkwaysUserVisible = true;
  let walkwaysHiddenByOpaqueRef = false;
  function syncWalkwaysVis() {
    walkwaysGroup.visible = walkwaysUserVisible && !walkwaysHiddenByOpaqueRef;
  }

  return {
    meta: data.meta,
    refreshHeights,
    setVisible(v) {
      layer2Group.visible = v;
    },
    setSubLayerVisibility(key, v) {
      if (key === 'trees') treesGroup.visible = v;
      else if (key === 'bushes') bushesGroup.visible = v;
      else if (key === 'rocks') rocksGroup.visible = v;
      else if (key === 'plants') plantsGroup.visible = v;
      else if (key === 'walkways') {
        walkwaysUserVisible = v;
        syncWalkwaysVis();
      }
    },
    setWalkwaysHiddenByOpaqueRef(hidden) {
      walkwaysHiddenByOpaqueRef = Boolean(hidden);
      syncWalkwaysVis();
    },
    setFarmSimActive(active) {
      // Optionally keep farm yard trees visible; bushes/plants don't enter Hangar B pad
      void active;
    },
    groups: { treesGroup, bushesGroup, rocksGroup, plantsGroup, walkwaysGroup },
  };
}
