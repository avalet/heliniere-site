import * as THREE from 'three';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finishTex(c, rep = true) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ==================== 100% REGENERATED PROCEDURAL LAYER 4 TEXTURES ====================
function makeWovenBrandesTex(seed = 4101) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#3c3024'; ctx.fillRect(0, 0, S, S);
  // Dense vertical willow/hazel twigs
  for (let x = 0; x < S; x += 3) {
    const sh = 62 + Math.floor(rng() * 58);
    ctx.fillStyle = `rgb(${sh + 14},${sh},${sh - 18})`;
    ctx.fillRect(x, 0, 2 + Math.floor(rng() * 2), S);
  }
  // Horizontal binding wires
  for (const y of [42, 128, 214]) {
    ctx.fillStyle = 'rgba(28,24,20,0.65)';
    ctx.fillRect(0, y, S, 3);
  }
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(130,108,82,0.22)' : 'rgba(24,18,14,0.28)';
    ctx.fillRect(rng() * S, rng() * S, 2, 10 + rng() * 18);
  }
  return finishTex(c);
}

function makeCreamRenderTex(seed = 4102) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#dfd2b8'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 2400; i++) {
    const v = 198 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgba(${v},${v - 12},${v - 32},0.35)`;
    ctx.fillRect(rng() * S, rng() * S, 2 + rng() * 4, 2 + rng() * 3);
  }
  return finishTex(c);
}

function makeBlockWallTex(seed = 4103) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#9aa0a2'; ctx.fillRect(0, 0, S, S);
  const rh = 32, cw = 64;
  for (let r = 0; r < S / rh; r++) {
    const ox = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= S / cw; col++) {
      const sh = 132 + Math.floor(rng() * 32);
      ctx.fillStyle = `rgb(${sh},${sh + 2},${sh + 1})`;
      ctx.fillRect(col * cw + ox + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  return finishTex(c);
}

function makeAnthraciteGateTex() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d3339'; ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 24) {
    ctx.fillStyle = '#3b4249'; ctx.fillRect(0, y + 2, S, 18);
    ctx.fillStyle = '#1d2226'; ctx.fillRect(0, y + 20, S, 4);
  }
  ctx.strokeStyle = '#23282d'; ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, S - 10, S - 10);
  return finishTex(c, false);
}

function makeWhiteGarageTex() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#eceee9'; ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 42) {
    ctx.fillStyle = '#f5f6f3'; ctx.fillRect(8, y + 4, S - 16, 32);
    ctx.fillStyle = '#c9cdc7'; ctx.fillRect(0, y + 39, S, 3);
  }
  ctx.strokeStyle = '#b4b8b2'; ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, S - 6, S - 6);
  return finishTex(c, false);
}

function makeGreenBardageTex() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3d6342'; ctx.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 10) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, 0, 3, S);
    ctx.fillStyle = 'rgba(12,26,14,0.28)'; ctx.fillRect(x + 5, 0, 4, S);
  }
  return finishTex(c);
}

function makeLimestoneVergeTex(seed = 4107) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#cfc3a7'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 4200; i++) {
    const v = 175 + Math.floor(rng() * 68);
    ctx.fillStyle = `rgba(${v},${v - 10},${v - 28},0.55)`;
    const r = 1 + rng() * 2.5;
    ctx.fillRect(rng() * S, rng() * S, r, r);
  }
  // Subtle grassy lip blend at edges
  const grad = ctx.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, 'rgba(104,122,68,0.45)');
  grad.addColorStop(0.18, 'rgba(104,122,68,0)');
  grad.addColorStop(0.82, 'rgba(104,122,68,0)');
  grad.addColorStop(1, 'rgba(104,122,68,0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  return finishTex(c);
}

function makeLaurelHedgeTex(seed = 4108) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#254222'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 2200; i++) {
    const g = 55 + Math.floor(rng() * 72);
    ctx.fillStyle = `rgb(${Math.floor(g * 0.56)},${g + 16},${Math.floor(g * 0.44)})`;
    ctx.beginPath();
    ctx.ellipse(rng() * S, rng() * S, 2 + rng() * 5, 1.5 + rng() * 3.5, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return finishTex(c);
}

function makeTerracottaBrickTex(seed = 4109) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#c8bfb0'; ctx.fillRect(0, 0, S, S);
  const rh = 24, cw = 48;
  for (let r = 0; r < Math.ceil(S / rh); r++) {
    const ox = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= Math.ceil(S / cw); col++) {
      const sh = Math.floor(rng() * 36);
      ctx.fillStyle = `rgb(${156 + sh},${74 + Math.floor(sh * 0.55)},${48 + Math.floor(sh * 0.4)})`;
      ctx.fillRect(col * cw + ox + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  return finishTex(c);
}

function makeDrainGrateTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#484a4c'; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#202224';
  for (let y = 14; y < S - 10; y += 14) {
    ctx.fillRect(14, y, S - 28, 7);
  }
  ctx.strokeStyle = '#626669'; ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, S - 8, S - 8);
  return finishTex(c, false);
}

function makeRibbon(pts, width, yFn, yOff, uvScale = 0.25) {
  if (!pts || pts.length < 2) return null;
  const positions = [], uvs = [], indices = [];
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    if (i > 0) acc += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let tx = next[0] - prev[0], tz = next[1] - prev[1];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    const nx = -tz * (width * 0.5), nz = tx * (width * 0.5);
    const lx = x - nx, lz = z - nz;
    const rx = x + nx, rz = z + nz;
    positions.push(lx, yFn(lx, lz) + yOff, lz);
    positions.push(rx, yFn(rx, rz) + yOff, rz);
    uvs.push(acc * uvScale, 0, acc * uvScale, 1);
    if (i < pts.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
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

function buildAgaveGroup(scale = 1.0) {
  const grp = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x5c847a, roughness: 0.72, metalness: 0.04, side: THREE.DoubleSide });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.8 });
  // 18 sculpted curved dagger leaves in 3 concentric tiers
  const tiers = [
    { n: 7, len: 1.55, w: 0.30, tilt: 0.96, y0: 0.14 },
    { n: 6, len: 1.25, w: 0.25, tilt: 0.62, y0: 0.18 },
    { n: 5, len: 0.92, w: 0.20, tilt: 0.28, y0: 0.22 },
  ];
  let seed = 0;
  for (const t of tiers) {
    for (let i = 0; i < t.n; i++) {
      const ang = (i / t.n) * Math.PI * 2 + seed * 0.42;
      const g = new THREE.ConeGeometry(t.w * 0.5, t.len, 4);
      g.scale(1.0, 1.0, 0.28);
      g.translate(0, t.len * 0.5, 0);
      const leaf = new THREE.Mesh(g, leafMat);
      leaf.position.y = t.y0;
      leaf.rotation.y = ang;
      leaf.rotation.z = t.tilt;
      leaf.castShadow = true;
      grp.add(leaf);
    }
    seed++;
  }
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.68, 5), leafMat);
  core.position.y = 0.52;
  grp.add(core);
  // Subtle dark spine base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 0.18, 7), tipMat);
  base.position.y = 0.08;
  grp.add(base);
  grp.scale.setScalar(scale);
  return grp;
}

// ==================== 12 PROCEDURAL 512x512 STREET-VIEW FACADE TEXTURES + 4 PBR BUMP MAPS ====================
function makeFacadeNoise(seed, grid = 16) {
  const rng = mulberry32(seed);
  const arr = new Float32Array(grid * grid);
  for (let i = 0; i < arr.length; i++) arr[i] = rng();
  return { grid, arr };
}

function sampleFacadeNoise(n, u, v) {
  const g = n.grid;
  const x = ((u % 1) + 1) % 1 * g;
  const y = ((v % 1) + 1) % 1 * g;
  const x0 = Math.floor(x) % g, y0 = Math.floor(y) % g;
  const x1 = (x0 + 1) % g, y1 = (y0 + 1) % g;
  const fx = x - Math.floor(x), fy = y - Math.floor(y);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = n.arr[y0 * g + x0], b = n.arr[y0 * g + x1];
  const c = n.arr[y1 * g + x0], d = n.arr[y1 * g + x1];
  return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
}

function fillFacadeNoise(ctx, S, seed, baseRGB, varRGB, grainAmp = 14) {
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const n1 = makeFacadeNoise(seed + 13, 8);
  const n2 = makeFacadeNoise(seed + 37, 24);
  const rng = mulberry32(seed + 91);
  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const f = sampleFacadeNoise(n1, u, v) * 0.62 + sampleFacadeNoise(n2, u, v) * 0.38 - 0.5;
      const gr = (rng() - 0.5) * grainAmp;
      const i = (y * S + x) * 4;
      d[i] = Math.max(0, Math.min(255, baseRGB[0] + f * varRGB[0] + gr));
      d[i + 1] = Math.max(0, Math.min(255, baseRGB[1] + f * varRGB[1] + gr));
      d[i + 2] = Math.max(0, Math.min(255, baseRGB[2] + f * varRGB[2] + gr));
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function drawRubbleMasonry(ctx, S, rng, tint = [138, 118, 92], mortar = '#b9ae98') {
  // Subtle lime-mortar grain background
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 600; i++) {
    const v = 148 + Math.floor(rng() * 50);
    ctx.fillStyle = `rgba(${v},${v - 9},${v - 22},0.35)`;
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }
  const scale = S / 512;
  let y = 3 * scale;
  while (y < S) {
    const rh = (18 + Math.floor(rng() * 20)) * scale;
    let x = -Math.floor(rng() * 24) * scale;
    while (x < S) {
      const sw = (24 + Math.floor(rng() * 48)) * scale;
      const v = (rng() - 0.5) * 52;
      const warm = rng() < 0.30 ? 20 : (rng() < 0.55 ? 8 : -6);
      const r = Math.max(42, Math.min(224, tint[0] + v + warm));
      const g = Math.max(38, Math.min(212, tint[1] + v * 0.90 + warm * 0.48));
      const b = Math.max(32, Math.min(198, tint[2] + v * 0.78 - warm * 0.12));
      const pad = Math.max(1.2, 2.2 * scale);
      const rad = Math.max(1.5, 4.0 * scale);
      const sx = x + pad, sy = y + pad, w = Math.max(3, sw - pad * 2), h = Math.max(3, rh - pad * 2);
      // Recessed mortar drop-shadow along stone underside
      ctx.fillStyle = 'rgba(28,22,16,0.34)';
      ctx.beginPath();
      ctx.roundRect(sx + 0.6 * scale, sy + 1.4 * scale, w, h, rad);
      ctx.fill();
      // Main irregular stone face
      ctx.fillStyle = `rgb(${r|0},${g|0},${b|0})`;
      ctx.beginPath();
      ctx.roundRect(sx, sy, w, h, rad);
      ctx.fill();
      // Sunlit top bevel highlight
      ctx.fillStyle = 'rgba(255,248,232,0.18)';
      ctx.fillRect(sx + rad * 0.6, sy + 0.8 * scale, Math.max(1, w - rad * 1.2), Math.max(1, 2.2 * scale));
      // Shaded lower edge
      ctx.fillStyle = 'rgba(24,18,12,0.20)';
      ctx.fillRect(sx + rad * 0.5, sy + h - Math.max(1, 2.2 * scale), Math.max(1, w - rad), Math.max(1, 2.2 * scale));
      // Subtle mineral speckle inside stone
      if (rng() < 0.65) {
        ctx.fillStyle = rng() < 0.5 ? 'rgba(62,54,44,0.18)' : 'rgba(220,210,188,0.16)';
        ctx.beginPath();
        ctx.ellipse(sx + w * (0.25 + rng() * 0.5), sy + h * (0.3 + rng() * 0.4), w * 0.22, h * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      x += sw;
    }
    y += rh;
  }
}

function drawParpaingBlocks(ctx, S, rng, base = 148, mortar = '#7c8184', maxY = 512) {
  ctx.fillStyle = mortar;
  ctx.fillRect(0, S - maxY, S, maxY);
  const rh = S >= 512 ? 28 : 16;
  const cw = S >= 512 ? 64 : 36;
  const rows = Math.ceil(maxY / rh);
  for (let r = 0; r < rows; r++) {
    const y = S - (r + 1) * rh;
    const ox = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= Math.ceil(S / cw); col++) {
      const sh = base - 16 + Math.floor(rng() * 30);
      const bx = col * cw + ox + 1.5, by = y + 1.5, bw = cw - 3, bh = rh - 3;
      ctx.fillStyle = `rgb(${sh},${sh + 2},${sh + 3})`;
      ctx.fillRect(bx, by, bw, bh);
      // Fine concrete pore highlight & bottom joint shadow
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(bx, by, bw, 1.5);
      ctx.fillStyle = 'rgba(20,24,26,0.22)';
      ctx.fillRect(bx, by + bh - 1.5, bw, 1.5);
    }
  }
}

function drawBrickQuoins(ctx, S, col = '#a95136', alt = '#96442c') {
  const sc = S / 512;
  const bh = Math.max(10, Math.round(26 * sc));
  for (let r = 0; r < Math.ceil(S / bh); r++) {
    const w = Math.round(((r % 2 === 0) ? 40 : 25) * sc);
    const ry = r * bh + 1, rh = bh - 2;
    const fill = (r % 2 === 0) ? col : alt;
    // Left corner quoin + soft cast shadow
    ctx.fillStyle = 'rgba(22,18,14,0.24)';
    ctx.fillRect(0, ry + 1, w + 2, rh);
    ctx.fillStyle = fill;
    ctx.fillRect(0, ry, w, rh);
    ctx.fillStyle = 'rgba(255,244,228,0.16)';
    ctx.fillRect(0, ry, w, 1.5);
    // Right corner quoin + soft cast shadow
    ctx.fillStyle = 'rgba(22,18,14,0.24)';
    ctx.fillRect(S - w - 2, ry + 1, w + 2, rh);
    ctx.fillStyle = fill;
    ctx.fillRect(S - w, ry, w, rh);
    ctx.fillStyle = 'rgba(255,244,228,0.16)';
    ctx.fillRect(S - w, ry, w, 1.5);
  }
}

function applyFacadeWeathering(ctx, S, rng, plH = 22) {
  // 1. Soft ambient occlusion band under roof eaves
  const topAO = ctx.createLinearGradient(0, 0, 0, S * 0.14);
  topAO.addColorStop(0, 'rgba(22,20,16,0.34)');
  topAO.addColorStop(0.45, 'rgba(28,24,20,0.12)');
  topAO.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, S, S * 0.14);
  // 2. Damp capillary base darkening & subtle green lichen/moss splash near ground
  const botStart = Math.max(0, S - plH - 34);
  const botAO = ctx.createLinearGradient(0, botStart, 0, S);
  botAO.addColorStop(0, 'rgba(0,0,0,0)');
  botAO.addColorStop(0.65, 'rgba(42,40,30,0.18)');
  botAO.addColorStop(1, 'rgba(30,32,22,0.38)');
  ctx.fillStyle = botAO;
  ctx.fillRect(0, botStart, S, S - botStart);
  // 3. Subtle vertical rain-weathering streaks
  for (let i = 0; i < 16; i++) {
    const sx = rng() * S;
    const sw = 2 + rng() * 6;
    const sh = 16 + rng() * 64;
    const sy = rng() < 0.55 ? 0 : (S - sh - plH * 0.3);
    ctx.fillStyle = rng() < 0.35 ? 'rgba(68,74,48,0.10)' : 'rgba(54,48,40,0.08)';
    ctx.fillRect(sx, sy, sw, sh);
  }
}

function drawWindow(ctx, x, y, w, h, opts = {}) {
  const frameCol = opts.frame || '#f2f0ea';
  const shutterCol = opts.shutter || null;
  const surroundCol = opts.surround || null;
  const mullions = opts.mullions !== false;
  const isUpper = y < 110;

  // Soft rain drip streaks below sill
  ctx.fillStyle = 'rgba(44,40,34,0.11)';
  ctx.fillRect(x - 1, y + h + 6, 3, 14);
  ctx.fillRect(x + w - 2, y + h + 6, 3, 16);

  if (surroundCol) {
    // Dressed Mayenne tufa / brick surround with subtle chamfer shadow
    ctx.fillStyle = 'rgba(20,18,14,0.28)';
    ctx.fillRect(x - 7, y - 6, w + 16, h + 15);
    ctx.fillStyle = surroundCol;
    ctx.fillRect(x - 8, y - 8, w + 16, h + 14);
    ctx.fillStyle = 'rgba(255,248,236,0.22)';
    ctx.fillRect(x - 8, y - 8, w + 16, 2);
  }

  // Open wooden louvered shutters + cast shadow + iron strap hinges
  if (shutterCol) {
    const sw = Math.max(11, Math.round(w * 0.42));
    for (const [sx, side] of [[x - sw - 2, -1], [x + w + 2, 1]]) {
      // Cast shadow on wall behind open shutter
      ctx.fillStyle = 'rgba(18,16,14,0.28)';
      ctx.fillRect(sx + 2, y + 2, sw, h);
      ctx.fillStyle = shutterCol;
      ctx.fillRect(sx, y, sw, h);
      // Horizontal shutter slats (persiennes) with highlight/shadow pair
      for (let ly = y + 4; ly < y + h - 4; ly += 5) {
        ctx.fillStyle = 'rgba(0,0,0,0.26)'; ctx.fillRect(sx + 2, ly, sw - 4, 1.5);
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(sx + 2, ly + 1.5, sw - 4, 1);
      }
      // Frame border & iron hinges (pentures)
      ctx.strokeStyle = 'rgba(0,0,0,0.34)'; ctx.lineWidth = 1.2;
      ctx.strokeRect(sx + 0.5, y + 0.5, sw - 1, h - 1);
      ctx.fillStyle = '#1f2226';
      const hx = side < 0 ? sx + sw - 5 : sx;
      ctx.fillRect(hx, y + h * 0.22, 5, 2.2);
      ctx.fillRect(hx, y + h * 0.74, 5, 2.2);
    }
  }

  // Deep masonry reveal ambient occlusion around window opening
  ctx.fillStyle = 'rgba(16,16,18,0.42)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  // Crisp outer window frame
  ctx.fillStyle = frameCol;
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);

  // Dark realistic interior depth (instead of flat bright blue rectangle)
  const grd = ctx.createLinearGradient(x, y, x, y + h);
  grd.addColorStop(0.0, '#1e2c38');
  grd.addColorStop(0.45, '#131d26');
  grd.addColorStop(1.0, '#0c1218');
  ctx.fillStyle = grd;
  ctx.fillRect(x, y, w, h);

  // Subtle sheer linen curtain suggestion inside side panes
  const curW = Math.max(4, w * 0.24);
  ctx.fillStyle = 'rgba(232,226,214,0.22)';
  ctx.fillRect(x + 1, y + 1, curW, h - 2);
  ctx.fillRect(x + w - curW - 1, y + 1, curW, h - 2);
  ctx.fillStyle = 'rgba(244,240,232,0.14)';
  ctx.fillRect(x + 2, y + 1, curW * 0.45, h - 2);
  ctx.fillRect(x + w - curW * 0.45 - 2, y + 1, curW * 0.45, h - 2);

  // Soft sky reflection veil angled across top glass
  ctx.fillStyle = 'rgba(166,198,224,0.16)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.08, y + h * 0.78);
  ctx.lineTo(x + w * 0.46, y);
  ctx.lineTo(x + w * 0.72, y);
  ctx.lineTo(x + w * 0.30, y + h * 0.78);
  ctx.fill();

  // Inner French mullion bars (petits-bois)
  if (mullions) {
    ctx.fillStyle = frameCol;
    ctx.fillRect(x + w * 0.5 - 1.2, y, 2.4, h);
    ctx.fillRect(x, y + h * 0.38 - 1.0, w, 2.0);
    ctx.fillRect(x, y + h * 0.70 - 1.0, w, 2.0);
  }

  // Subtle wrought-iron window guardrail on upper floor windows
  if (isUpper && w >= 28 && !opts.noRail) {
    ctx.strokeStyle = 'rgba(24,26,30,0.68)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y + h - 8); ctx.lineTo(x + w, y + h - 8);
    for (let rx = x + 4; rx < x + w; rx += 6) {
      ctx.moveTo(rx, y + h - 8); ctx.lineTo(rx, y + h + 1);
    }
    ctx.stroke();
  }

  // Deep shadow under projecting stone sill + beveled sill block
  ctx.fillStyle = 'rgba(20,18,14,0.34)';
  ctx.fillRect(x - 4, y + h + 5, w + 8, 3);
  ctx.fillStyle = opts.sill || '#ccc6b8';
  ctx.fillRect(x - 4, y + h + 1, w + 8, 5);
  ctx.fillStyle = 'rgba(255,250,240,0.32)';
  ctx.fillRect(x - 4, y + h + 1, w + 8, 1.5);
}

function drawDoor(ctx, x, y, w, h, color = '#4c3e32', surroundCol = null) {
  if (surroundCol) {
    ctx.fillStyle = 'rgba(20,18,14,0.28)';
    ctx.fillRect(x - 6, y - 6, w + 14, h + 7);
    ctx.fillStyle = surroundCol;
    ctx.fillRect(x - 7, y - 7, w + 14, h + 7);
  }
  // Recessed reveal shadow
  ctx.fillStyle = 'rgba(14,12,10,0.45)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 2);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  // Subtle wood vertical planks & raised upper glazed transom
  for (let px = x + 7; px < x + w - 3; px += 7) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(px, y + 2, 1.5, h - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(px + 1.5, y + 2, 1, h - 4);
  }
  // Small frosted glass pane near upper door
  ctx.fillStyle = '#1b2832';
  ctx.fillRect(x + w * 0.24, y + 7, w * 0.52, h * 0.22);
  ctx.fillStyle = 'rgba(208,224,238,0.18)';
  ctx.fillRect(x + w * 0.24, y + 7, w * 0.24, h * 0.22);
  ctx.strokeStyle = 'rgba(0,0,0,0.34)'; ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  // Brass handle + stone threshold step
  ctx.fillStyle = '#d4b464';
  ctx.beginPath(); ctx.arc(x + w - 8, y + h * 0.54, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c4beb2';
  ctx.fillRect(x - 5, y + h - 3, w + 10, 4);
}

function buildAllBumpMaps() {
  const S = 512;
  const make = (fn) => {
    const c = document.createElement('canvas'); c.width = c.height = S;
    fn(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return {
    // 4 Wall PBR Bump Maps
    bump_rubble: make((ctx) => drawRubbleMasonry(ctx, S, mulberry32(4701), [185, 185, 185], '#585858')),
    bump_render: make((ctx) => fillFacadeNoise(ctx, S, 4702, [132, 132, 132], [44, 44, 44], 26)),
    bump_bardage: make((ctx) => {
      ctx.fillStyle = '#888888'; ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 12) {
        ctx.fillStyle = '#d4d4d4'; ctx.fillRect(x, 0, 5, S);
        ctx.fillStyle = '#484848'; ctx.fillRect(x + 6, 0, 5, S);
      }
      drawParpaingBlocks(ctx, S, mulberry32(4703), 130, '#444444', 168);
    }),
    bump_parpaing: make((ctx) => drawParpaingBlocks(ctx, S, mulberry32(4704), 165, '#464646', S)),
    // 4 Roof PBR Bump Maps
    bump_slate: make((ctx) => {
      ctx.fillStyle = '#b4b4b4'; ctx.fillRect(0, 0, S, S);
      const rows = 16, cols = 12, rh = S / rows, cw = S / cols;
      for (let r = 0; r < rows; r++) {
        const sh = (r % 2) * cw * 0.5;
        for (let col = -1; col <= cols; col++) {
          ctx.fillStyle = '#dcdcdc'; ctx.fillRect(col * cw + sh + 2, r * rh + 2, cw - 4, rh - 4);
          ctx.fillStyle = '#3c3c3c'; ctx.fillRect(col * cw + sh, (r + 1) * rh - 3, cw, 3);
        }
      }
    }),
    bump_terracotta: make((ctx) => {
      ctx.fillStyle = '#505050'; ctx.fillRect(0, 0, S, S);
      const cols = 16, rows = 10, cw = S / cols, rh = S / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const g = ctx.createLinearGradient(c * cw, 0, (c + 1) * cw, 0);
          g.addColorStop(0, '#4a4a4a'); g.addColorStop(0.5, '#e8e8e8'); g.addColorStop(1, '#4a4a4a');
          ctx.fillStyle = g; ctx.fillRect(c * cw, r * rh + 1, cw, rh - 3);
        }
      }
    }),
    bump_ribbed_metal: make((ctx) => {
      ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 16) {
        ctx.fillStyle = '#e0e0e0'; ctx.fillRect(x, 0, 5, S);
        ctx.fillStyle = '#404040'; ctx.fillRect(x + 8, 0, 6, S);
      }
    }),
    bump_fibre_cement: make((ctx) => {
      ctx.fillStyle = '#888888'; ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 24) {
        const g = ctx.createLinearGradient(x, 0, x + 24, 0);
        g.addColorStop(0, '#484848'); g.addColorStop(0.5, '#d8d8d8'); g.addColorStop(1, '#484848');
        ctx.fillStyle = g; ctx.fillRect(x, 0, 24, S);
      }
    }),
  };
}

function rgbStr(arr, alpha = 1.0) {
  return alpha >= 1.0
    ? `rgb(${arr[0]|0},${arr[1]|0},${arr[2]|0})`
    : `rgba(${arr[0]|0},${arr[1]|0},${arr[2]|0},${alpha})`;
}

// Fast reusable 256x256 tileable noise buffer (~10 ms once for all 136 procedural textures!)
function makeFastNoise256(seed) {
  const S = 256;
  const n1 = makeFacadeNoise(seed + 11, 8);
  const n2 = makeFacadeNoise(seed + 29, 24);
  const out = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      out[y * S + x] = sampleFacadeNoise(n1, x / S, v) * 0.62 + sampleFacadeNoise(n2, x / S, v) * 0.38 - 0.5;
    }
  }
  return out;
}

function paintFastBase256(ctx, noise, baseRGB, varAmp, rng) {
  const S = 256;
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const br = baseRGB[0], bg = baseRGB[1], bb = baseRGB[2];
  for (let i = 0; i < S * S; i++) {
    const f = noise[i] * varAmp + (rng() - 0.5) * 11;
    const o = i * 4;
    d[o] = Math.max(0, Math.min(255, br + f));
    d[o + 1] = Math.max(0, Math.min(255, bg + f * 0.96));
    d[o + 2] = Math.max(0, Math.min(255, bb + f * 0.92));
    d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

function build100WallMaterials(wallRecipes, bumps) {
  const S = 256; // crisp 256x256 * 100 variants -> fast load & mobile-safe VRAM!
  const noisePool = [makeFastNoise256(7101), makeFastNoise256(7202), makeFastNoise256(7303), makeFastNoise256(7404)];
  const mats = {};

  for (const [wid, rec] of Object.entries(wallRecipes || {})) {
    const c = document.createElement('canvas'); c.width = c.height = S;
    const ctx = c.getContext('2d');
    const rng = mulberry32(rec.sd || 6001);
    const arch = rec.a;
    const base = rec.b || [210, 198, 174];
    const trim = rec.t || [236, 230, 216];
    const shut = rec.s || [92, 76, 60];
    const bay = rec.bay ?? 2;
    const pl = Math.round((rec.pl ?? 40) * 0.5);
    const fl = rec.fl || 0;
    const nBuf = noisePool[(rec.sd || 0) % noisePool.length];
    const trimHex = rgbStr(trim);
    const shutHex = rgbStr(shut);

    let bumpKey = 'bump_render', bScale = 0.09, rough = 0.87, metal = 0.02;

    if (arch === 'rubble_brick') {
      bumpKey = 'bump_rubble'; bScale = 0.22; rough = 0.91;
      drawRubbleMasonry(ctx, S, rng, base, '#c0b49b');
      if (fl & 4) drawBrickQuoins(ctx, S, trimHex, rgbStr([trim[0] * 0.88, trim[1] * 0.88, trim[2] * 0.88]));
      if (pl > 0) { ctx.fillStyle = 'rgba(82,76,66,0.32)'; ctx.fillRect(0, S - pl, S, pl); }
      const xs = bay === 3 ? [28, 110, 192] : [38, 182];
      for (const wx of xs) {
        drawWindow(ctx, wx, 48, 34, 44, { frame: '#2c3238', surround: trimHex, shutter: (fl & 1) ? shutHex : null });
        if (wx !== 110) drawWindow(ctx, wx, 150, 34, 48, { frame: '#2c3238', surround: trimHex, shutter: (fl & 1) ? shutHex : null });
      }
      drawDoor(ctx, 110, 172, 34, 84, '#3a342e', trimHex);
      if (fl & 2) {
        ctx.fillStyle = trimHex; ctx.beginPath(); ctx.arc(128, 32, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2d4456'; ctx.beginPath(); ctx.arc(128, 32, 8, 0, Math.PI * 2); ctx.fill();
      }
    } else if (arch === 'render_traditional') {
      bumpKey = 'bump_render'; bScale = 0.10; rough = 0.88;
      paintFastBase256(ctx, nBuf, base, 26, rng);
      if (pl > 0) { ctx.fillStyle = 'rgba(130,122,108,0.68)'; ctx.fillRect(0, S - pl, S, pl); }
      if (fl & 4) drawBrickQuoins(ctx, S, trimHex, rgbStr([trim[0] * 0.92, trim[1] * 0.92, trim[2] * 0.92]));
      const xs = bay === 3 ? [30, 112, 192] : [44, 176];
      for (const wx of xs) {
        drawWindow(ctx, wx, 48, 34, 42, { frame: '#f4f0e6', shutter: shutHex });
        if (wx !== 112) {
          drawWindow(ctx, wx, 146, 34, 48, { frame: '#f4f0e6', shutter: shutHex });
          if (fl & 1) { ctx.fillStyle = '#8b4634'; ctx.fillRect(wx + 2, 196, 30, 6); ctx.fillStyle = '#4c8036'; ctx.fillRect(wx + 4, 191, 26, 6); }
        }
      }
      drawDoor(ctx, 112, 170, 34, 86, shutHex, trimHex);
    } else if (arch === 'pavilion_plinth') {
      bumpKey = 'bump_render'; bScale = 0.11; rough = 0.87;
      paintFastBase256(ctx, nBuf, base, 22, rng);
      const pH = Math.max(30, pl);
      ctx.fillStyle = '#8f8676'; ctx.fillRect(0, S - pH, S, pH);
      for (let x = 0; x < S; x += 22) {
        const v = 104 + Math.floor(rng() * 44);
        ctx.fillStyle = `rgb(${v},${v - 5},${v - 11})`;
        ctx.fillRect(x + 1, S - pH + 3, 20, 16);
        ctx.fillRect((x + 10) % S, S - pH + 22, 18, Math.max(10, pH - 24));
      }
      const xs = bay === 3 ? [26, 110, 194] : [38, 182];
      for (const wx of xs) {
        if (wx !== 110) {
          drawWindow(ctx, wx, 82, 36, 46, { frame: trimHex, shutter: shutHex });
          if (fl & 16) { ctx.fillStyle = '#b4b2aa'; ctx.fillRect(wx - 2, 74, 40, 8); }
        }
      }
      drawDoor(ctx, 110, 144, 34, S - pH - 144, shutHex, '#d6cbb8');
    } else if (arch === 'modern_lotissement') {
      bumpKey = 'bump_render'; bScale = 0.06; rough = 0.80; metal = 0.04;
      paintFastBase256(ctx, nBuf, base, 14, rng);
      ctx.fillStyle = 'rgba(140,144,148,0.45)'; ctx.fillRect(0, S - Math.max(14, pl), S, Math.max(14, pl));
      if (fl & 4) { ctx.fillStyle = '#f2f2ee'; ctx.fillRect(0, 0, 14, S); ctx.fillRect(S - 14, 0, 14, S); }
      if (fl & 8) { ctx.fillStyle = '#f2f2ee'; ctx.fillRect(0, 116, S, 10); }
      drawWindow(ctx, 32, 46, 48, 38, { frame: trimHex });
      drawWindow(ctx, 174, 46, 48, 38, { frame: trimHex });
      drawWindow(ctx, 30, 152, 92, 86, { frame: trimHex, sill: '#9aa0a6' });
      drawDoor(ctx, 146, 166, 32, 90, trimHex);
      drawWindow(ctx, 194, 152, 32, 46, { frame: trimHex });
      if (fl & 16) {
        ctx.fillStyle = 'rgba(60,64,68,0.45)';
        ctx.fillRect(30, 40, 52, 6); ctx.fillRect(172, 40, 52, 6);
      }
    } else if (arch === 'bardage_parpaing') {
      bumpKey = 'bump_bardage'; bScale = 0.20; rough = 0.62; metal = 0.28;
      ctx.fillStyle = rgbStr(base); ctx.fillRect(0, 0, S, S - pl);
      for (let x = 0; x < S; x += 8) {
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, 0, 2, S - pl);
        ctx.fillStyle = 'rgba(10,18,12,0.30)'; ctx.fillRect(x + 4, 0, 3, S - pl);
      }
      ctx.fillStyle = trimHex; ctx.fillRect(0, S - pl - 6, S, 8);
      drawParpaingBlocks(ctx, S, rng, shut[0], '#7a7e80', pl);
    } else if (arch === 'fibre_cement') {
      bumpKey = 'bump_bardage'; bScale = 0.16; rough = 0.80; metal = 0.14;
      ctx.fillStyle = rgbStr(base); ctx.fillRect(0, 0, S, S - pl);
      for (let x = 0; x < S; x += 10) {
        ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x, 0, 2, S - pl);
        ctx.fillStyle = 'rgba(35,40,44,0.22)'; ctx.fillRect(x + 5, 0, 3, S - pl);
      }
      ctx.fillStyle = trimHex; ctx.fillRect(0, 28, S, 32);
      for (let x = 0; x < S; x += 8) { ctx.fillStyle = 'rgba(26,18,12,0.56)'; ctx.fillRect(x, 28, 2, 32); }
      drawParpaingBlocks(ctx, S, rng, 142, '#727678', pl);
    } else if (arch === 'stone_barn') {
      bumpKey = 'bump_rubble'; bScale = 0.26; rough = 0.92;
      drawRubbleMasonry(ctx, S, rng, base, '#b4a88f');
      if (fl & 4) drawBrickQuoins(ctx, S, trimHex, rgbStr([trim[0] * 0.86, trim[1] * 0.86, trim[2] * 0.86]));
      drawDoor(ctx, 106, 30, 44, 46, shutHex, trimHex);
      ctx.fillStyle = shutHex; ctx.fillRect(66, 118, 124, 138);
      for (let x = 66; x < 190; x += 10) { ctx.fillStyle = 'rgba(18,12,6,0.34)'; ctx.fillRect(x, 118, 2, 138); }
      ctx.strokeStyle = 'rgba(28,18,10,0.65)'; ctx.lineWidth = 5;
      ctx.strokeRect(68, 120, 120, 134);
      ctx.beginPath();
      ctx.moveTo(68, 120); ctx.lineTo(128, 254); ctx.moveTo(128, 120); ctx.lineTo(68, 254);
      ctx.moveTo(128, 120); ctx.lineTo(188, 254); ctx.moveTo(188, 120); ctx.lineTo(128, 254);
      ctx.stroke();
      ctx.fillStyle = '#303438'; ctx.fillRect(54, 112, 148, 6);
    } else if (arch === 'rust_iron') {
      bumpKey = 'bump_bardage'; bScale = 0.19; rough = 0.72; metal = 0.34;
      paintFastBase256(ctx, nBuf, base, 30, rng);
      for (let x = 0; x < S; x += 8) {
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, 0, 2, S);
        ctx.fillStyle = 'rgba(28,22,18,0.28)'; ctx.fillRect(x + 4, 0, 3, S);
      }
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = rgbStr(trim, 0.28);
        ctx.fillRect(rng() * S, rng() * 180, 4 + rng() * 10, 28 + rng() * 80);
      }
      drawWindow(ctx, 42, 92, 46, 32, { frame: '#44484c' });
      drawWindow(ctx, 168, 92, 46, 32, { frame: '#44484c' });
      ctx.fillStyle = '#787a7c'; ctx.fillRect(0, S - pl, S, pl);
    } else if (arch === 'annex_parpaing') {
      bumpKey = 'bump_parpaing'; bScale = 0.20; rough = 0.92;
      drawParpaingBlocks(ctx, S, rng, base[0], '#74787c', S);
      drawWindow(ctx, 46, 92, 34, 28, { frame: '#464a4e' });
      drawDoor(ctx, 148, 144, 56, 112, shutHex, '#888c90');
    } else if (arch === 'annex_stone') {
      bumpKey = 'bump_rubble'; bScale = 0.22; rough = 0.92;
      drawRubbleMasonry(ctx, S, rng, base, '#beb29c');
      drawDoor(ctx, 138, 146, 56, 110, shutHex, trimHex);
      drawWindow(ctx, 48, 94, 34, 32, { frame: '#3b352e', surround: trimHex });
    } else {
      // annex_metal
      bumpKey = 'bump_bardage'; bScale = 0.18; rough = 0.65; metal = 0.36;
      ctx.fillStyle = rgbStr(base); ctx.fillRect(0, 0, S, S - pl);
      for (let x = 0; x < S; x += 8) {
        ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x, 0, 2, S - pl);
        ctx.fillStyle = 'rgba(24,28,32,0.28)'; ctx.fillRect(x + 4, 0, 3, S - pl);
      }
      drawDoor(ctx, 136, 128, 66, 128, shutHex, '#484c50');
      if (pl > 0) { ctx.fillStyle = '#84888a'; ctx.fillRect(0, S - pl, S, pl); }
    }

    if (pl > 0 && arch !== 'annex_parpaing' && arch !== 'stone_barn') {
      // Subtle plinth top coping highlight & weathering shadow
      ctx.fillStyle = 'rgba(255,250,238,0.16)';
      ctx.fillRect(0, S - pl - 1, S, 2);
    }
    applyFacadeWeathering(ctx, S, rng, pl);

    const tex = finishTex(c, true);
    mats[wid] = new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: bumps[bumpKey],
      bumpScale: bScale,
      roughness: rough,
      metalness: metal,
      side: THREE.DoubleSide,
    });
  }
  return mats;
}

function build36RoofMaterials(roofRecipes, bumps) {
  const S = 256;
  const mats = {};
  for (const [rid, rec] of Object.entries(roofRecipes || {})) {
    const c = document.createElement('canvas'); c.width = c.height = S;
    const ctx = c.getContext('2d');
    const rng = mulberry32(rec.sd || 8001);
    const arch = rec.a;
    const b = rec.b || [64, 72, 86];
    const ac = rec.c || [42, 48, 58];
    const moss = rec.m || 0.15;

    let bumpKey = 'bump_slate', bScale = 0.14, rough = 0.72, metal = 0.08;

    if (arch.startsWith('slate_')) {
      bumpKey = 'bump_slate'; bScale = 0.16; rough = 0.70; metal = 0.10;
      ctx.fillStyle = rgbStr(ac); ctx.fillRect(0, 0, S, S);
      const rows = 14, cols = 10, rh = S / rows, cw = S / cols;
      for (let r = 0; r < rows; r++) {
        const sh = (r % 2) * cw * 0.5;
        for (let col = -1; col <= cols; col++) {
          const dv = Math.floor((rng() - 0.5) * 28);
          ctx.fillStyle = rgbStr([b[0] + dv, b[1] + dv, b[2] + dv]);
          ctx.fillRect(col * cw + sh + 1, r * rh + 1, cw - 2, rh - 1.5);
          // Crisp overlapping tile highlight + deep lower shadow edge
          ctx.fillStyle = 'rgba(220,232,248,0.08)';
          ctx.fillRect(col * cw + sh + 1, r * rh + 1, cw - 2, 1.5);
          ctx.fillStyle = 'rgba(10,14,20,0.52)';
          ctx.fillRect(col * cw + sh, (r + 1) * rh - 2.2, cw, 2.2);
          if (arch === 'slate_diamond' && ((r + col) % 3 === 0)) {
            ctx.fillStyle = 'rgba(205,212,220,0.22)';
            ctx.fillRect(col * cw + sh + 5, r * rh + 4, cw - 10, rh - 8);
          }
        }
      }
      // Subtle vertical rain & ridge weathering gradient
      const rg = ctx.createLinearGradient(0, 0, 0, S);
      rg.addColorStop(0, 'rgba(16,20,28,0.26)'); rg.addColorStop(0.25, 'rgba(0,0,0,0)');
      rg.addColorStop(0.85, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(18,22,18,0.22)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, S, S);
      if (moss > 0.08) {
        const nM = Math.floor(moss * 190);
        for (let i = 0; i < nM; i++) {
          ctx.fillStyle = rng() < 0.55 ? 'rgba(128,138,72,0.34)' : 'rgba(92,108,54,0.30)';
          ctx.beginPath(); ctx.arc(rng() * S, rng() * S, 1.5 + rng() * 5.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (arch === 'slate_velux') {
        // Crisp flashing & sky-reflected skylight Velux windows
        ctx.fillStyle = 'rgba(12,14,18,0.45)'; ctx.fillRect(94, 86, 52, 58);
        ctx.fillStyle = '#22282e'; ctx.fillRect(96, 84, 48, 56);
        ctx.fillStyle = '#203242'; ctx.fillRect(102, 90, 36, 44);
        ctx.fillStyle = 'rgba(200,224,248,0.24)'; ctx.fillRect(102, 90, 14, 44);
        ctx.strokeStyle = '#626a72'; ctx.lineWidth = 2; ctx.strokeRect(101, 89, 38, 46);
      }
    } else if (arch.startsWith('terra_')) {
      bumpKey = 'bump_terracotta'; bScale = 0.24; rough = 0.80; metal = 0.04;
      ctx.fillStyle = rgbStr(ac); ctx.fillRect(0, 0, S, S);
      const rows = 10, cols = 14, rh = S / rows, cw = S / cols;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const dv = Math.floor((rng() - 0.5) * (arch === 'terra_variegated' ? 58 : 34));
          ctx.fillStyle = rgbStr([b[0] + dv, b[1] + dv * 0.62, b[2] + dv * 0.45]);
          ctx.fillRect(col * cw + 1, r * rh + 1, cw - 2, rh - 2);
          ctx.fillStyle = 'rgba(255,228,196,0.12)';
          ctx.fillRect(col * cw + cw * 0.25, r * rh + 1, cw * 0.35, rh - 2);
          ctx.fillStyle = 'rgba(34,12,6,0.42)';
          ctx.fillRect(col * cw, r * rh, 2, rh);
          ctx.fillRect(col * cw, (r + 1) * rh - 2.2, cw, 2.2);
        }
      }
      const tg = ctx.createLinearGradient(0, 0, 0, S);
      tg.addColorStop(0, 'rgba(36,16,10,0.22)'); tg.addColorStop(0.28, 'rgba(0,0,0,0)');
      tg.addColorStop(1, 'rgba(28,22,12,0.18)');
      ctx.fillStyle = tg; ctx.fillRect(0, 0, S, S);
      if (moss > 0.20) {
        for (let i = 0; i < Math.floor(moss * 130); i++) {
          ctx.fillStyle = 'rgba(98,104,50,0.34)';
          ctx.beginPath(); ctx.arc(rng() * S, rng() * S, 2 + rng() * 5, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (arch === 'metal_fibrecement') {
      bumpKey = 'bump_fibre_cement'; bScale = 0.16; rough = 0.82; metal = 0.10;
      ctx.fillStyle = rgbStr(b); ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 12) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, 0, 4, S);
        ctx.fillStyle = 'rgba(32,36,34,0.24)'; ctx.fillRect(x + 6, 0, 4, S);
      }
      for (let i = 0; i < Math.floor(moss * 150); i++) {
        ctx.fillStyle = 'rgba(116,124,72,0.26)';
        ctx.beginPath(); ctx.arc(rng() * S, rng() * S, 3 + rng() * 7, 0, Math.PI * 2); ctx.fill();
      }
    } else if (arch === 'metal_skylight') {
      bumpKey = 'bump_ribbed_metal'; bScale = 0.14; rough = 0.42; metal = 0.45;
      ctx.fillStyle = rgbStr(b); ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 8) {
        ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(x, 0, 2, S);
        ctx.fillStyle = 'rgba(35,42,48,0.22)'; ctx.fillRect(x + 4, 0, 2, S);
      }
      // Translucent fiberglass skylight strips (plaques translucides)
      for (const sx of [44, 156]) {
        ctx.fillStyle = rgbStr(ac, 0.82);
        ctx.fillRect(sx, 0, 28, S);
      }
    } else if (arch === 'metal_rust') {
      bumpKey = 'bump_ribbed_metal'; bScale = 0.16; rough = 0.74; metal = 0.32;
      ctx.fillStyle = rgbStr(b); ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 8) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, 0, 2, S);
        ctx.fillStyle = 'rgba(30,22,18,0.28)'; ctx.fillRect(x + 4, 0, 3, S);
      }
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = rgbStr(ac, 0.34);
        ctx.fillRect(rng() * S, rng() * S, 8 + rng() * 18, 22 + rng() * 72);
      }
    } else if (arch === 'flat_gravel') {
      bumpKey = 'bump_parpaing'; bScale = 0.12; rough = 0.92; metal = 0.02;
      ctx.fillStyle = rgbStr(b); ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 2400; i++) {
        ctx.fillStyle = rng() < 0.5 ? rgbStr(ac, 0.45) : 'rgba(210,206,196,0.45)';
        ctx.fillRect(rng() * S, rng() * S, 2 + rng() * 3, 2 + rng() * 2);
      }
    } else if (arch === 'flat_epdm') {
      bumpKey = 'bump_render'; bScale = 0.06; rough = 0.78; metal = 0.06;
      ctx.fillStyle = rgbStr(b); ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = rgbStr(ac, 0.65); ctx.lineWidth = 3;
      for (let y = 0; y < S; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke(); }
    } else {
      // metal_galv / metal_colored
      bumpKey = 'bump_ribbed_metal'; bScale = 0.14; rough = 0.46; metal = 0.50;
      ctx.fillStyle = rgbStr(b); ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 8) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x, 0, 2, S);
        ctx.fillStyle = rgbStr(ac, 0.34); ctx.fillRect(x + 4, 0, 3, S);
      }
      ctx.fillStyle = 'rgba(28,32,36,0.25)';
      ctx.fillRect(0, 128, S, 2);
    }

    const tex = finishTex(c, true);
    mats[rid] = new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: bumps[bumpKey],
      bumpScale: bScale,
      roughness: rough,
      metalness: metal,
      side: THREE.DoubleSide,
    });
  }
  return mats;
}

export async function loadAndBuildLayer4(parentGroup, initialHeightFn, onProgress = () => {}) {
  onProgress?.('Chargement Layer 4 (100 façades + 36 toits PBR)…', 92);
  const data = await fetch('./data/layer4_1km.json?v=3d32').then((r) => {
    if (!r.ok) throw new Error('layer4_1km.json ' + r.status);
    return r.json();
  });
  const bumps = buildAllBumpMaps();
  const wallMaterials = build100WallMaterials(data.wall_recipes || {}, bumps);
  const roofMaterials = build36RoofMaterials(data.roof_recipes || {}, bumps);

  // 5 cleanly separated toggleable sub-groups!
  const grpWallsGates = new THREE.Group(); grpWallsGates.name = 'L4_WallsAndGates';
  const grpFacades = new THREE.Group(); grpFacades.name = 'L4_FacadeDetails';
  const grpHangarBClad = new THREE.Group(); grpHangarBClad.name = 'L4_HangarB_Cladding_Fallback';
  const grpRoads = new THREE.Group(); grpRoads.name = 'L4_RoadDetails';
  const grpRoadVerges = new THREE.Group(); grpRoadVerges.name = 'L4_RoadVerges';
  const grpRoadDecals = new THREE.Group(); grpRoadDecals.name = 'L4_RoadDecals';
  const grpGardens = new THREE.Group(); grpGardens.name = 'L4_GardensAndHedges';
  // SEPARATE toggleable group for very specific real-world details!
  const grpSpecifics = new THREE.Group(); grpSpecifics.name = 'L4_LocalSpecifics';

  let l4RoadsUserVisible = true;
  let l4FacadesUserVisible = true;
  let hangarBHiddenByFacades = false;
  let vergesHiddenByL5 = false;
  let roadSurfacesHiddenByOpaqueRef = false;
  function syncVergesVis() {
    grpRoadVerges.visible = l4RoadsUserVisible && !vergesHiddenByL5 && !roadSurfacesHiddenByOpaqueRef;
    grpRoadDecals.visible = l4RoadsUserVisible && !roadSurfacesHiddenByOpaqueRef;
  }
  function syncHangarBVis() {
    grpHangarBClad.visible = l4FacadesUserVisible && !hangarBHiddenByFacades;
  }

  parentGroup.add(grpWallsGates, grpFacades, grpHangarBClad, grpRoadVerges, grpRoadDecals, grpRoads, grpGardens, grpSpecifics);
  parentGroup.visible = true;

  // Shared Procedural Materials (100% regenerated!)
  const matBrandes = new THREE.MeshStandardMaterial({ map: makeWovenBrandesTex(), roughness: 0.94 });
  const matCreamWall = new THREE.MeshStandardMaterial({ map: makeCreamRenderTex(), roughness: 0.88 });
  const matBlockWall = new THREE.MeshStandardMaterial({ map: makeBlockWallTex(), roughness: 0.92 });
  const matCapWhite = new THREE.MeshStandardMaterial({ color: 0xeee9dd, roughness: 0.82 });
  const matWoodGate = new THREE.MeshStandardMaterial({ color: 0x7b654c, roughness: 0.88 });
  const matAnthGate = new THREE.MeshStandardMaterial({ map: makeAnthraciteGateTex(), roughness: 0.55, metalness: 0.35 });
  const matCarport = new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.52, metalness: 0.42 });
  const matWhiteGarage = new THREE.MeshStandardMaterial({ map: makeWhiteGarageTex(), roughness: 0.58, metalness: 0.12 });
  const matZinc = new THREE.MeshStandardMaterial({ color: 0x9aa4ac, roughness: 0.42, metalness: 0.65 });
  const matBrick = new THREE.MeshStandardMaterial({ map: makeTerracottaBrickTex(), roughness: 0.88 });
  const matClayPot = new THREE.MeshStandardMaterial({ color: 0xb6623d, roughness: 0.82 });
  const matGreenBardage = new THREE.MeshStandardMaterial({ map: makeGreenBardageTex(), roughness: 0.62, metalness: 0.35, side: THREE.DoubleSide });
  const matVerge = new THREE.MeshStandardMaterial({ map: makeLimestoneVergeTex(), roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -2 });
  const matGuardrail = new THREE.MeshStandardMaterial({ color: 0xc2c8cc, roughness: 0.46, metalness: 0.68, side: THREE.DoubleSide });
  const matGuardPost = new THREE.MeshStandardMaterial({ color: 0x868c90, roughness: 0.58, metalness: 0.55 });
  const matWhiteLine = new THREE.MeshBasicMaterial({ color: 0xf4f2ea, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -5 });
  const matPatch = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -4 });
  const matLampPole = new THREE.MeshStandardMaterial({ color: 0x626a70, roughness: 0.48, metalness: 0.6 });
  const matLampHead = new THREE.MeshStandardMaterial({ color: 0xeaf0f4, emissive: 0x282c2f, roughness: 0.35 });
  const matDrain = new THREE.MeshStandardMaterial({ map: makeDrainGrateTex(), roughness: 0.68, metalness: 0.45, polygonOffset: true, polygonOffsetFactor: -5 });
  const matManhole = new THREE.MeshStandardMaterial({ color: 0x3b3d3f, roughness: 0.65, metalness: 0.55, polygonOffset: true, polygonOffsetFactor: -5 });
  const matLaurel = new THREE.MeshStandardMaterial({ map: makeLaurelHedgeTex(), roughness: 0.92 });
  const matShrubG = new THREE.MeshStandardMaterial({ color: 0x3b632d, roughness: 0.92 });
  const matShrubFlower = [
    new THREE.MeshStandardMaterial({ color: 0xd9a8b8, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0xefe7c2, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0xa4c472, roughness: 0.88 }),
  ];
  const matWildflower = new THREE.MeshStandardMaterial({ color: 0xf3f2e8, roughness: 0.9 });
  const matCypress = new THREE.MeshStandardMaterial({ color: 0x244028, roughness: 0.92 });
  const matPergolaRed = new THREE.MeshStandardMaterial({ color: 0x9b2c25, roughness: 0.55, metalness: 0.25 });
  const matGreenShed = new THREE.MeshStandardMaterial({ color: 0x3c5d41, roughness: 0.62, metalness: 0.3 });
  const matWoodShed = new THREE.MeshStandardMaterial({ color: 0x765536, roughness: 0.9 });
  const matTarpBlack = new THREE.MeshStandardMaterial({ color: 0x1b1e21, roughness: 0.72, metalness: 0.08 });
  const matTire = new THREE.MeshStandardMaterial({ color: 0x242628, roughness: 0.95 });
  const matHoopBoard = new THREE.MeshStandardMaterial({ color: 0xf2f2ef, roughness: 0.4 });
  const matHoopRim = new THREE.MeshStandardMaterial({ color: 0xe25822, roughness: 0.45, metalness: 0.3 });
  const matAntenna = new THREE.MeshStandardMaterial({ color: 0xbfc6cc, roughness: 0.4, metalness: 0.7 });
  const matCrossWood = new THREE.MeshStandardMaterial({ color: 0x5c4c3c, roughness: 0.92 });
  const matMailColors = {
    green: new THREE.MeshStandardMaterial({ color: 0x325b3b, roughness: 0.55, metalness: 0.25 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xe3dac6, roughness: 0.6, metalness: 0.15 }),
    grey: new THREE.MeshStandardMaterial({ color: 0x6c7276, roughness: 0.52, metalness: 0.3 }),
  };

  function clearGroup(g) {
    while (g.children.length) {
      const ch = g.children.pop();
      if (ch.geometry) ch.geometry.dispose();
    }
  }

  function buildAll(hFn) {
    [grpWallsGates, grpFacades, grpHangarBClad, grpRoadVerges, grpRoadDecals, grpRoads, grpGardens, grpSpecifics].forEach(clearGroup);

    const wg = data.walls_gates || {};
    const fd = data.facade_details || {};
    const rd = data.road_details || {};
    const gd = data.gardens || {};
    const sp = data.specifics || {};

    // ==================== 1. WALLS & GATES ====================
    // 2 La Heliniere exact cream limestone wall + woven brandes screen + capped pillars + wooden gate
    for (const w of wg.brandes_walls || []) {
      const y = hFn(w.x, w.z);
      const grp = new THREE.Group();
      grp.position.set(w.x, y, w.z);
      grp.rotation.y = -w.yaw;

      const base = new THREE.Mesh(new THREE.BoxGeometry(w.len, w.wall_h + 0.3, 0.32), matCreamWall);
      base.position.y = (w.wall_h - 0.3) * 0.5;
      base.castShadow = base.receiveShadow = true;
      grp.add(base);

      // Brandes screen split around pedestrian gate
      const gx = w.len * (w.gate_pos - 0.5);
      const gateW = 1.15;
      const leftLen = Math.max(0.5, (gx - gateW * 0.5) - (-w.len * 0.5));
      const rightLen = Math.max(0.5, (w.len * 0.5) - (gx + gateW * 0.5));
      const scrL = new THREE.Mesh(new THREE.BoxGeometry(leftLen, w.screen_h, 0.14), matBrandes);
      scrL.position.set(-w.len * 0.5 + leftLen * 0.5, w.wall_h + w.screen_h * 0.5, 0);
      scrL.castShadow = true;
      grp.add(scrL);

      const scrR = new THREE.Mesh(new THREE.BoxGeometry(rightLen, w.screen_h, 0.14), matBrandes);
      scrR.position.set(w.len * 0.5 - rightLen * 0.5, w.wall_h + w.screen_h * 0.5, 0);
      scrR.castShadow = true;
      grp.add(scrR);

      // Wooden pedestrian gate
      const gate = new THREE.Mesh(new THREE.BoxGeometry(gateW, 1.55, 0.08), matWoodGate);
      gate.position.set(gx, 0.78, 0);
      gate.castShadow = true;
      grp.add(gate);

      // White-capped limestone pillars
      for (const px of [-w.len * 0.5, gx - gateW * 0.5 - 0.18, gx + gateW * 0.5 + 0.18, w.len * 0.5]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, w.wall_h + w.screen_h + 0.15, 0.42), matCreamWall);
        pil.position.set(px, (w.wall_h + w.screen_h) * 0.5, 0);
        pil.castShadow = true;
        grp.add(pil);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.5), matCapWhite);
        cap.position.set(px, w.wall_h + w.screen_h + 0.12, 0);
        grp.add(cap);
      }
      grpWallsGates.add(grp);
    }

    // Village cream & concrete-block garden walls
    for (const w of wg.village_walls || []) {
      const y = hFn(w.x, w.z);
      const grp = new THREE.Group();
      grp.position.set(w.x, y, w.z);
      grp.rotation.y = -w.yaw;
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(w.len, w.h + 0.25, 0.24),
        w.kind === 'block' ? matBlockWall : matCreamWall
      );
      wall.position.y = (w.h - 0.25) * 0.5;
      wall.castShadow = wall.receiveShadow = true;
      grp.add(wall);
      const coping = new THREE.Mesh(new THREE.BoxGeometry(w.len + 0.1, 0.07, 0.30), matCapWhite);
      coping.position.y = w.h + 0.02;
      grp.add(coping);
      grpWallsGates.add(grp);
    }

    // Anthracite horizontal-slat sliding gates
    for (const g of wg.sliding_gates || []) {
      const y = hFn(g.x, g.z);
      const grp = new THREE.Group();
      grp.position.set(g.x, y, g.z);
      grp.rotation.y = -g.yaw;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, 0.09), matAnthGate);
      leaf.position.y = g.h * 0.5 + 0.04;
      leaf.castShadow = true;
      grp.add(leaf);
      for (const px of [-g.w * 0.5 - 0.18, g.w * 0.5 + 0.18]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.36, g.h + 0.25, 0.36), matCreamWall);
        pil.position.set(px, (g.h + 0.25) * 0.5 - 0.1, 0);
        grp.add(pil);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), matCapWhite);
        cap.position.set(px, g.h + 0.18, 0);
        grp.add(cap);
      }
      grpWallsGates.add(grp);
    }

    // Flat-roof residential carports
    for (const cp of wg.carports || []) {
      const y = hFn(cp.x, cp.z);
      const grp = new THREE.Group();
      grp.position.set(cp.x, y, cp.z);
      grp.rotation.y = -cp.yaw;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(cp.len, 0.16, cp.wid), matCarport);
      roof.position.y = cp.h;
      roof.castShadow = roof.receiveShadow = true;
      grp.add(roof);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, cp.h + 0.2, 0.14), matCarport);
          post.position.set(sx * (cp.len * 0.5 - 0.2), (cp.h - 0.2) * 0.5, sz * (cp.wid * 0.5 - 0.2));
          grp.add(post);
        }
      }
      grpWallsGates.add(grp);
    }

    // ==================== 2. FACADE DETAILS ====================
    // Zinc half-round gutters + vertical corner downspouts on residential/public wings
    const gutDummy = new THREE.Object3D();
    const gutters = fd.gutters || [];
    if (gutters.length) {
      const gutGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.0, 6);
      gutGeo.rotateZ(Math.PI * 0.5);
      const gutIM = new THREE.InstancedMesh(gutGeo, matZinc, gutters.length * 2);
      const dsGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.0, 6);
      const dsIM = new THREE.InstancedMesh(dsGeo, matZinc, gutters.length * 2);
      let gi = 0, di = 0;
      for (const gt of gutters) {
        const yGround = hFn(gt.cx, gt.cz);
        const ca = Math.cos(gt.yaw), sa = Math.sin(gt.yaw);
        for (const side of [-1, 1]) {
          const lz = side * (gt.wid * 0.5 + 0.18);
          const wx = gt.cx - lz * sa;
          const wz = gt.cz + lz * ca;
          gutDummy.position.set(wx, yGround + gt.eave - 0.04, wz);
          gutDummy.rotation.set(0, -gt.yaw, 0);
          gutDummy.scale.set(gt.len + 0.15, 1, 1);
          gutDummy.updateMatrix();
          gutIM.setMatrixAt(gi++, gutDummy.matrix);

          const dx = wx + ca * (gt.len * 0.46 * side);
          const dz = wz + sa * (gt.len * 0.46 * side);
          const dh = Math.max(1.5, gt.eave);
          gutDummy.position.set(dx, yGround + dh * 0.5, dz);
          gutDummy.rotation.set(0, 0, 0);
          gutDummy.scale.set(1, dh, 1);
          gutDummy.updateMatrix();
          dsIM.setMatrixAt(di++, gutDummy.matrix);
        }
      }
      gutIM.instanceMatrix.needsUpdate = true;
      dsIM.instanceMatrix.needsUpdate = true;
      grpFacades.add(gutIM, dsIM);
    }

    // Terracotta brick chimneys with clay chimney pots
    const chims = fd.brick_chimneys || [];
    if (chims.length) {
      const chIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.86, 1.0, 0.62), matBrick, chims.length);
      const capIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.12, 0.74), matCapWhite, chims.length);
      const totalPots = chims.reduce((a, b) => a + (b.pots || 1), 0);
      const potIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.34, 8), matClayPot, totalPots);
      let pi = 0;
      chims.forEach((ch, idx) => {
        const y0 = hFn(ch.x, ch.z) + ch.y_base;
        gutDummy.position.set(ch.x, y0 + ch.h * 0.5, ch.z);
        gutDummy.rotation.set(0, -ch.yaw, 0);
        gutDummy.scale.set(1, ch.h, 1);
        gutDummy.updateMatrix();
        chIM.setMatrixAt(idx, gutDummy.matrix);

        gutDummy.position.set(ch.x, y0 + ch.h + 0.04, ch.z);
        gutDummy.scale.set(1, 1, 1);
        gutDummy.updateMatrix();
        capIM.setMatrixAt(idx, gutDummy.matrix);

        const nP = ch.pots || 1;
        const ca = Math.cos(ch.yaw), sa = Math.sin(ch.yaw);
        for (let k = 0; k < nP; k++) {
          const lx = nP === 1 ? 0 : (k === 0 ? -0.22 : 0.22);
          gutDummy.position.set(ch.x + lx * ca, y0 + ch.h + 0.25, ch.z + lx * sa);
          gutDummy.rotation.set(0, 0, 0);
          gutDummy.scale.set(1, 1, 1);
          gutDummy.updateMatrix();
          potIM.setMatrixAt(pi++, gutDummy.matrix);
        }
      });
      chIM.instanceMatrix.needsUpdate = capIM.instanceMatrix.needsUpdate = potIM.instanceMatrix.needsUpdate = true;
      grpFacades.add(chIM, capIM, potIM);
    }

    // White sectional garage doors on village houses
    for (const gdItem of fd.garage_doors || []) {
      const y = hFn(gdItem.x, gdItem.z);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(gdItem.w, gdItem.h, 0.08), matWhiteGarage);
      mesh.position.set(gdItem.x, y + gdItem.h * 0.5, gdItem.z);
      mesh.rotation.y = -gdItem.yaw;
      grpFacades.add(mesh);
    }

    // Hangar B authentic July 2026 cladding: green corrugated bardage (west half) + concrete block wall (east half)
    for (const hb of fd.hangar_b_cladding || []) {
      const y = hFn(hb.cx, hb.cz);
      const grp = new THREE.Group();
      grp.position.set(hb.cx, y, hb.cz);
      grp.rotation.y = -hb.yaw;
      // With yaw ~ pi, +lx is west half, -lx is east half; south facade is at lz = -wid/2 - 0.14
      const westW = hb.len * 0.44;
      const westPanel = new THREE.Mesh(new THREE.BoxGeometry(westW, hb.eave, 0.14), matGreenBardage);
      westPanel.position.set(hb.len * 0.5 - westW * 0.5, hb.eave * 0.5, -hb.wid * 0.5 - 0.12);
      westPanel.receiveShadow = true;
      grp.add(westPanel);
      // West gable end green bardage
      const westEnd = new THREE.Mesh(new THREE.BoxGeometry(0.14, hb.eave, hb.wid), matGreenBardage);
      westEnd.position.set(hb.len * 0.5 + 0.10, hb.eave * 0.5, 0);
      grp.add(westEnd);
      // East concrete-block lower wall (2.1 m tall)
      const eastW = hb.len * 0.52;
      const blockLower = new THREE.Mesh(new THREE.BoxGeometry(eastW, 2.1, 0.18), matBlockWall);
      blockLower.position.set(-hb.len * 0.5 + eastW * 0.5, 1.05, -hb.wid * 0.5 - 0.12);
      grp.add(blockLower);
      grpHangarBClad.add(grp);
    }

    // 4-wire utility cross-arms & insulators
    const arms = fd.cross_arms || [];
    if (arms.length) {
      const armIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.65, 0.09, 0.09), matCrossWood, arms.length);
      const insIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.055, 0.14, 6), matCapWhite, arms.length * 4);
      let ii = 0;
      arms.forEach((a, idx) => {
        const y0 = hFn(a.x, a.z) + 7.2;
        gutDummy.position.set(a.x, y0, a.z);
        gutDummy.rotation.set(0, -a.yaw + Math.PI * 0.5, 0);
        gutDummy.scale.set(1, 1, 1);
        gutDummy.updateMatrix();
        armIM.setMatrixAt(idx, gutDummy.matrix);
        const ca = Math.cos(a.yaw - Math.PI * 0.5), sa = Math.sin(a.yaw - Math.PI * 0.5);
        for (const off of [-0.66, -0.22, 0.22, 0.66]) {
          gutDummy.position.set(a.x + off * ca, y0 + 0.10, a.z + off * sa);
          gutDummy.rotation.set(0, 0, 0);
          gutDummy.updateMatrix();
          insIM.setMatrixAt(ii++, gutDummy.matrix);
        }
      });
      armIM.instanceMatrix.needsUpdate = insIM.instanceMatrix.needsUpdate = true;
      grpFacades.add(armIM, insIM);
    }

    // ==================== 3. ROAD DETAILS ====================
    // Pale crushed limestone gravel verges along rural lanes (hidden when Layer 5 7-texture verges are active)
    for (const gv of rd.gravel_verges || []) {
      const g = makeRibbon(gv.pts, gv.w || 1.15, hFn, 0.21, 0.22);
      if (g) {
        const m = new THREE.Mesh(g, matVerge);
        m.receiveShadow = true;
        grpRoadVerges.add(m);
      }
    }

    // D 962 solid white edge lines
    for (const el of rd.d962_edge_lines || []) {
      const g = makeRibbon(el.pts, 0.18, hFn, 0.40, 0.1);
      if (g) grpRoadDecals.add(new THREE.Mesh(g, matWhiteLine));
    }

    // D 962 dark asphalt repair patches
    for (const pt of rd.asphalt_patches || []) {
      const y = hFn(pt.x, pt.z) + 0.39;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pt.len, pt.wid), matPatch);
      m.rotation.x = -Math.PI * 0.5;
      m.rotation.z = -pt.yaw;
      m.position.set(pt.x, y, pt.z);
      grpRoadDecals.add(m);
    }

    // D 962 corrugated W-beam steel crash guardrails + posts + sloped anchor ends
    for (const gr of rd.guardrails || []) {
      const pts = gr.pts;
      if (!pts || pts.length < 2) continue;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
        const len = Math.hypot(x1 - x0, z1 - z0);
        if (len < 0.5) continue;
        const y0 = hFn(x0, z0), y1 = hFn(x1, z1);
        const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
        const my = (y0 + y1) * 0.5 + 0.68;
        const yaw = Math.atan2(z1 - z0, x1 - x0);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(len + 0.08, 0.28, 0.08), matGuardrail);
        beam.position.set(mx, my, mz);
        beam.rotation.y = -yaw;
        // Tilt lightly for slope
        const pitch = Math.atan2(y1 - y0, len);
        beam.rotation.z = pitch;
        grpRoads.add(beam);
        // Post every segment joint
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.92, 0.10), matGuardPost);
        post.position.set(x0, y0 + 0.40, z0);
        grpRoads.add(post);
      }
      // Last post
      const [lx, lz] = pts[pts.length - 1];
      const lp = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.92, 0.10), matGuardPost);
      lp.position.set(lx, hFn(lx, lz) + 0.40, lz);
      grpRoads.add(lp);
    }

    // Village streetlamps
    for (const lmp of rd.streetlamps || []) {
      const y = hFn(lmp.x, lmp.z);
      const grp = new THREE.Group();
      grp.position.set(lmp.x, y, lmp.z);
      grp.rotation.y = -lmp.yaw;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.2, 6), matLampPole);
      pole.position.y = 2.6;
      pole.castShadow = true;
      grp.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.08), matLampPole);
      arm.position.set(0.5, 5.25, 0);
      arm.rotation.z = 0.16;
      grp.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.22), matLampHead);
      head.position.set(1.02, 5.32, 0);
      grp.add(head);
      grpRoads.add(grp);
    }

    // Storm drain grates & cast-iron manhole covers
    for (const dr of rd.drain_grates || []) {
      const y = hFn(dr.x, dr.z) + 0.35;
      if (dr.kind === 'manhole') {
        const m = new THREE.Mesh(new THREE.CircleGeometry(0.36, 12), matManhole);
        m.rotation.x = -Math.PI * 0.5;
        m.position.set(dr.x, y, dr.z);
        grpRoadDecals.add(m);
      } else {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.38), matDrain);
        m.rotation.x = -Math.PI * 0.5;
        m.rotation.z = -dr.yaw;
        m.position.set(dr.x, y, dr.z);
        grpRoadDecals.add(m);
      }
    }

    // ==================== 4. GARDENS & TRIMMED HEDGES ====================
    for (const lh of gd.laurel_hedges || []) {
      const y = hFn(lh.x, lh.z);
      const m = new THREE.Mesh(new THREE.BoxGeometry(lh.len, lh.h, 1.05), matLaurel);
      m.position.set(lh.x, y + lh.h * 0.5 - 0.1, lh.z);
      m.rotation.y = -lh.yaw;
      m.castShadow = m.receiveShadow = true;
      grpGardens.add(m);
    }

    for (const fs of gd.flowering_shrubs || []) {
      const y = hFn(fs.x, fs.z);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(fs.r, 0), matShrubG);
      bush.scale.set(1.0, fs.h / (fs.r * 1.65), 1.0);
      bush.position.set(fs.x, y + fs.h * 0.5, fs.z);
      bush.castShadow = true;
      grpGardens.add(bush);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(fs.r * 0.58, 0), matShrubFlower[fs.hue % 3]);
      crown.position.set(fs.x + 0.15, y + fs.h * 0.78, fs.z - 0.1);
      grpGardens.add(crown);
    }

    for (const cy of gd.cypress_trees || []) {
      const y = hFn(cy.x, cy.z);
      const grp = new THREE.Group();
      grp.position.set(cy.x, y, cy.z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.8, 6), matCrossWood);
      trunk.position.y = 0.8;
      grp.add(trunk);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(cy.r, cy.h, 7), matCypress);
      cone.position.y = cy.h * 0.5 + 0.8;
      cone.castShadow = true;
      grp.add(cone);
      grpGardens.add(grp);
    }

    const wfs = gd.wildflowers || [];
    if (wfs.length) {
      const wfIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.18, 0.16, 6), matWildflower, wfs.length * 3);
      let wi = 0;
      const rngWf = mulberry32(4499);
      for (const wf of wfs) {
        const y0 = hFn(wf.x, wf.z) + 0.42;
        for (let k = 0; k < 3; k++) {
          const ox = (rngWf() - 0.5) * wf.r * 1.6;
          const oz = (rngWf() - 0.5) * wf.r * 1.6;
          gutDummy.position.set(wf.x + ox, y0 + (rngWf() * 0.18), wf.z + oz);
          gutDummy.rotation.set(0, rngWf() * Math.PI, 0);
          const sc = 0.65 + rngWf() * 0.8;
          gutDummy.scale.set(sc, sc, sc);
          gutDummy.updateMatrix();
          wfIM.setMatrixAt(wi++, gutDummy.matrix);
        }
      }
      wfIM.instanceMatrix.needsUpdate = true;
      grpGardens.add(wfIM);
    }

    // ==================== 5. LOCAL SPECIFICS (SEPARATE TOGGLE!) ====================
    // Sculpted 18-leaf blue-green Agave outside 2 La Heliniere
    for (const ag of sp.agave_plants || []) {
      const agGrp = buildAgaveGroup(ag.scale || 1.15);
      agGrp.position.set(ag.x, hFn(ag.x, ag.z), ag.z);
      agGrp.rotation.y = ag.yaw || 0;
      grpSpecifics.add(agGrp);
    }

    // Red-metal courtyard pergola / awning
    for (const pg of sp.pergolas || []) {
      const y = hFn(pg.x, pg.z);
      const grp = new THREE.Group();
      grp.position.set(pg.x, y, pg.z);
      grp.rotation.y = -pg.yaw;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, pg.h + 0.15, 0.10), matPergolaRed);
          post.position.set(sx * (pg.len * 0.5 - 0.15), pg.h * 0.5, sz * (pg.wid * 0.5 - 0.15));
          post.castShadow = true;
          grp.add(post);
        }
      }
      const frame = new THREE.Mesh(new THREE.BoxGeometry(pg.len, 0.12, pg.wid), matPergolaRed);
      frame.position.y = pg.h;
      frame.castShadow = true;
      grp.add(frame);
      for (let rx = -pg.len * 0.42; rx <= pg.len * 0.43; rx += 0.55) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, pg.wid + 0.16), matPergolaRed);
        rib.position.set(rx, pg.h + 0.08, 0);
        grp.add(rib);
      }
      grpSpecifics.add(grp);
    }

    // Rooftop Yagi TV antennas
    for (const ant of sp.tv_antennas || []) {
      const y = hFn(ant.x, ant.z) + ant.y_base;
      const grp = new THREE.Group();
      grp.position.set(ant.x, y, ant.z);
      grp.rotation.y = -ant.yaw;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 1.55, 5), matAntenna);
      mast.position.y = 0.72;
      grp.add(mast);
      const boom = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.035, 0.035), matAntenna);
      boom.position.y = 1.42;
      grp.add(boom);
      for (const ex of [-0.46, -0.18, 0.08, 0.30, 0.50]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.58 - ex * 0.35), matAntenna);
        bar.position.set(ex, 1.42, 0);
        grp.add(bar);
      }
      grpSpecifics.add(grp);
    }

    // Backyard green corrugated metal & brown wooden garden sheds
    for (const sh of sp.garden_sheds || []) {
      const y = hFn(sh.x, sh.z);
      const grp = new THREE.Group();
      grp.position.set(sh.x, y, sh.z);
      grp.rotation.y = -sh.yaw;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(sh.len, sh.h, sh.wid),
        sh.mat === 'green_metal' ? matGreenShed : matWoodShed
      );
      body.position.y = sh.h * 0.5;
      body.castShadow = body.receiveShadow = true;
      grp.add(body);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(sh.len + 0.2, 0.14, sh.wid + 0.25), matCarport);
      roof.position.y = sh.h + 0.08;
      roof.rotation.x = 0.12;
      grp.add(roof);
      grpSpecifics.add(grp);
    }

    // Backyard basketball hoops
    for (const hp of sp.basketball_hoops || []) {
      const y = hFn(hp.x, hp.z);
      const grp = new THREE.Group();
      grp.position.set(hp.x, y, hp.z);
      grp.rotation.y = -hp.yaw;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 3.2, 6), matLampPole);
      pole.position.y = 1.6;
      grp.add(pole);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.78, 0.05), matHoopBoard);
      board.position.set(0, 3.05, 0.25);
      grp.add(board);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 12), matHoopRim);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(0, 2.75, 0.50);
      grp.add(rim);
      grpSpecifics.add(grp);
    }

    // French roadside mailboxes
    for (const mb of sp.mailboxes || []) {
      const y = hFn(mb.x, mb.z);
      const grp = new THREE.Group();
      grp.position.set(mb.x, y, mb.z);
      grp.rotation.y = -mb.yaw;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), matCapWhite);
      post.position.y = 0.52;
      grp.add(post);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.30, 0.42), matMailColors[mb.color] || matMailColors.green);
      box.position.y = 1.15;
      grp.add(box);
      grpSpecifics.add(grp);
    }

    // Hangar B July 2026 black plastic silage tarp & stacked rubber tires
    for (const st of sp.silage_tarp_tires || []) {
      const y = hFn(st.x, st.z);
      const grp = new THREE.Group();
      grp.position.set(st.x, y, st.z);
      grp.rotation.y = -st.yaw;
      const mound = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 8), matTarpBlack);
      mound.scale.set(st.len * 0.52, st.h * 0.65, st.wid * 0.52);
      mound.position.y = st.h * 0.25;
      mound.castShadow = mound.receiveShadow = true;
      grp.add(mound);
      // Scatter 14 rubber weighting tires on top of the tarp
      const rngT = mulberry32(4888);
      for (let i = 0; i < 14; i++) {
        const tx = (rngT() - 0.5) * st.len * 0.72;
        const tz = (rngT() - 0.5) * st.wid * 0.62;
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.10, 6, 10), matTire);
        tire.rotation.x = Math.PI * 0.5 + (rngT() - 0.5) * 0.3;
        tire.position.set(tx, st.h * 0.68, tz);
        grp.add(tire);
      }
      grpSpecifics.add(grp);
    }
  }

  buildAll(initialHeightFn);

  function setVisible(v) {
    parentGroup.visible = v;
  }

  function setSubLayerVisibility(key, v) {
    if (key === 'walls_gates') grpWallsGates.visible = v;
    else if (key === 'facade_details') {
      l4FacadesUserVisible = v;
      grpFacades.visible = v;
      syncHangarBVis();
    } else if (key === 'road_details') {
      l4RoadsUserVisible = v;
      grpRoads.visible = v;
      syncVergesVis();
    }
    else if (key === 'gardens') grpGardens.visible = v;
    else if (key === 'specifics') grpSpecifics.visible = v;
  }

  function setHangarBCladdingHiddenByFacades(hidden) {
    hangarBHiddenByFacades = Boolean(hidden);
    syncHangarBVis();
  }

  function getFacadePack() {
    return {
      styles: data.facade_styles || {},
      materials: wallMaterials,
      roofStyles: data.roof_styles || {},
      roofMaterials,
      wallTextureCount: Object.keys(wallMaterials).length,
      roofTextureCount: Object.keys(roofMaterials).length,
      bumpCount: Object.keys(bumps).length,
      totalBuildingTextures: Object.keys(wallMaterials).length + Object.keys(roofMaterials).length + Object.keys(bumps).length,
    };
  }

  function setVergesHiddenByL5(hidden) {
    vergesHiddenByL5 = Boolean(hidden);
    syncVergesVis();
  }

  function setRoadSurfacesHiddenByOpaqueRef(hidden) {
    roadSurfacesHiddenByOpaqueRef = Boolean(hidden);
    syncVergesVis();
  }

  function refreshHeights(heightFn) {
    buildAll(heightFn);
  }

  return {
    meta: data.meta,
    getFacadePack,
    setVisible,
    setSubLayerVisibility,
    setHangarBCladdingHiddenByFacades,
    setVergesHiddenByL5,
    setRoadSurfacesHiddenByOpaqueRef,
    refreshHeights,
  };
}
