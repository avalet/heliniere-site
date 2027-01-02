import * as THREE from 'three';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finishTex(c, rep = false) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function mergeGeos(geoms) {
  if (!geoms.length) return null;
  let total = 0;
  for (const g of geoms) total += (g.index ? g.toNonIndexed() : g).attributes.position.count;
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

function clearGroup(grp) {
  while (grp.children.length) {
    const c = grp.children.pop();
    if (c.geometry && !c.userData?.sharedGeo) c.geometry.dispose();
  }
}

function xformGeo(geo, cx, cz, yaw) {
  geo.rotateY(-yaw);
  geo.translate(cx, 0, cz);
  return geo;
}

function makeRibbonWall(pts, width, height, yFn, yOff = -0.15) {
  if (!pts || pts.length < 2) return null;
  const geoms = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const L = Math.hypot(x1 - x0, z1 - z0);
    if (L < 0.35) continue;
    const yaw = Math.atan2(z1 - z0, x1 - x0);
    const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
    const y0 = yFn(x0, z0), y1 = yFn(x1, z1);
    const my = (y0 + y1) * 0.5 + yOff + height * 0.5;
    const g = new THREE.BoxGeometry(L + 0.08, height, width);
    g.rotateZ(Math.atan2(y1 - y0, L));
    g.rotateY(-yaw);
    g.translate(mx, my, mz);
    geoms.push(g);
  }
  return geoms.length ? mergeGeos(geoms) : null;
}

// ==================== 100% PROCEDURAL BOTANICAL CROP & NATURE TEXTURES ====================
function makeWheatClusterTex(seed = 6501) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.clearRect(0, 0, S, S);
  // Warm golden wheat bundle pixel-matched to Layer 3 wheat ground (#b89a56-#dec47e)
  for (let i = 0; i < 30; i++) {
    const bx = 8 + rng() * 112;
    const lean = (rng() - 0.5) * 24;
    const topY = 8 + rng() * 34;
    ctx.strokeStyle = i % 3 === 0 ? '#c4a65e' : (i % 3 === 1 ? '#d2b66c' : '#b2944f');
    ctx.lineWidth = 3.2 + rng() * 1.8;
    ctx.beginPath();
    ctx.moveTo(bx, S);
    ctx.quadraticCurveTo(bx + lean * 0.45, S * 0.55, bx + lean, topY);
    ctx.stroke();
    // Wheat ear head (épi)
    const ex = bx + lean, ey = topY + 6;
    ctx.fillStyle = i % 2 === 0 ? '#dec378' : '#cfb266';
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(lean * 0.015);
    ctx.beginPath(); ctx.ellipse(0, 0, 4.4, 11 + rng() * 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Subtle awns/whiskers
    ctx.strokeStyle = 'rgba(232,212,146,0.72)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(ex, ey - 8); ctx.lineTo(ex + lean * 0.14, ey - 16); ctx.stroke();
  }
  return finishTex(c, false);
}

function makeMaizeClusterTex(seed = 6502) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.clearRect(0, 0, S, S);
  // Deep mid-summer cool maize foliage pixel-matched to Layer 3 maize ground (#2c4e24-#4a7236)
  for (const sx of [38, 66, 92]) {
    const lean = (rng() - 0.5) * 7;
    ctx.strokeStyle = '#2d4e26'; ctx.lineWidth = 6.2;
    ctx.beginPath(); ctx.moveTo(sx, S); ctx.lineTo(sx + lean, 16); ctx.stroke();
    // Long arching deep-green maize blade leaves (no bright chartreuse/yellow wash!)
    for (let li = 0; li < 7; li++) {
      const ly = 26 + li * 13;
      const side = (li + (sx > 64 ? 1 : 0)) % 2 === 0 ? -1 : 1;
      ctx.strokeStyle = li < 2 ? '#4a7036' : (li < 5 ? '#3a5e2c' : '#2c4b22');
      ctx.lineWidth = 6.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx + lean * 0.55, ly);
      ctx.quadraticCurveTo(sx + side * 22, ly - 9, sx + side * (28 + rng() * 14), ly + 15);
      ctx.stroke();
    }
    // Subtle leafy-green wrapped ear & delicate muted dusty-olive tassel (zero bright yellow dots!)
    ctx.fillStyle = '#4e6c38';
    ctx.beginPath(); ctx.ellipse(sx + 4, 72, 3.2, 8, 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7c8556'; ctx.lineWidth = 1.4;
    for (let t = -2; t <= 2; t++) {
      ctx.beginPath(); ctx.moveTo(sx + lean, 19); ctx.lineTo(sx + lean + t * 3.5, 6 + Math.abs(t) * 2); ctx.stroke();
    }
  }
  return finishTex(c, false);
}

function makeTobaccoClusterTex(seed = 6503) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.clearRect(0, 0, S, S);
  // Central robust stem & broad emerald leaves matched to Layer 3 tobacco (#3a8634-#54aa42)
  ctx.fillStyle = '#2d5c28'; ctx.fillRect(60, 26, 8, 102);
  const leaves = [
    [30, 92, 26, 36, -0.58, '#3d8634'], [98, 92, 26, 36, 0.58, '#387e30'],
    [38, 68, 24, 32, -0.42, '#429238'], [90, 68, 24, 32, 0.42, '#489a3c'],
    [48, 46, 20, 26, -0.25, '#4fa13e'], [80, 46, 20, 26, 0.25, '#49983a'],
    [64, 36, 18, 24, 0.0, '#58a844'],
  ];
  for (const [lx, ly, rx, ry, rot, col] of leaves) {
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(170,214,122,0.44)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, ry * 0.85); ctx.lineTo(0, -ry * 0.82); ctx.stroke();
    ctx.restore();
  }
  // Subtle delicate pale-pink blossom tips (realistic proportion, no pink wash from afar)
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e8c4d2' : '#f0d8e2';
    ctx.beginPath(); ctx.arc(56 + rng() * 16, 14 + rng() * 12, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  return finishTex(c, false);
}

function makeSunflowerClusterTex(seed = 6504) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.clearRect(0, 0, S, S);
  // Deep foliage matched to Layer 3 sunflower (#3f6e2d / #475c2f) with realistically scaled heads
  for (const [sx, ty] of [[42, 34], [86, 26]]) {
    ctx.fillStyle = '#365828'; ctx.fillRect(sx - 4, ty + 8, 8, S - ty);
    ctx.fillStyle = '#42682f';
    ctx.beginPath(); ctx.ellipse(sx - 14, ty + 48, 18, 11, -0.45, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sx + 14, ty + 38, 18, 11, 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e5b82e';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rng() * 0.1;
      ctx.beginPath(); ctx.ellipse(sx + Math.cos(a) * 11, ty + Math.sin(a) * 11, 5.2, 3.2, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#4a3218';
    ctx.beginPath(); ctx.arc(sx, ty, 7.5, 0, Math.PI * 2); ctx.fill();
  }
  return finishTex(c, false);
}

function makeRapeseedClusterTex(seed = 6505) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.clearRect(0, 0, S, S);
  // Olive-bronze ripening colza canopy pixel-matched to Layer 3 rapeseed (#8b8338 / #848030)
  for (let i = 0; i < 22; i++) {
    const bx = 12 + rng() * 104;
    const tx = bx + (rng() - 0.5) * 28;
    ctx.strokeStyle = i % 2 === 0 ? '#5c662c' : '#6c7232'; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(bx, S); ctx.lineTo(tx, 20 + rng() * 28); ctx.stroke();
  }
  for (let i = 0; i < 105; i++) {
    const x = 12 + rng() * 104;
    const y = 12 + rng() * 62;
    ctx.fillStyle = rng() < 0.45 ? '#8d8838' : (rng() < 0.80 ? '#a69c3c' : '#c6b440');
    ctx.beginPath(); ctx.arc(x, y, 3.6 + rng() * 4.4, 0, Math.PI * 2); ctx.fill();
  }
  return finishTex(c, false);
}

function makeLegumeClusterTex(seed = 6506) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.clearRect(0, 0, S, S);
  // Sage-olive legume canopy pixel-matched to Layer 3 legume_mixed (#5c6b4d / #5a7450-#6e8a5e)
  for (let i = 0; i < 22; i++) {
    const bx = 12 + rng() * 104;
    const tx = bx + (rng() - 0.5) * 24;
    ctx.strokeStyle = '#4a6044'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(bx, S); ctx.lineTo(tx, 24 + rng() * 34); ctx.stroke();
    for (let li = 0; li < 4; li++) {
      ctx.fillStyle = li % 2 === 0 ? '#59734f' : '#6b865d';
      ctx.beginPath(); ctx.ellipse(bx + (rng() - 0.5) * 18, 42 + li * 20, 8.5, 5.2, rng() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = rng() < 0.6 ? '#dce2d4' : '#c6bcd4';
    ctx.beginPath(); ctx.arc(22 + rng() * 84, 24 + rng() * 42, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  return finishTex(c, false);
}

function makePastureGrassTex(seed = 6507) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.clearRect(0, 0, S, S);
  for (let i = 0; i < 42; i++) {
    const bx = 8 + rng() * 112;
    const lean = (rng() - 0.5) * 28;
    const ty = 14 + rng() * 58;
    ctx.strokeStyle = i % 3 === 0 ? '#5c7c44' : (i % 3 === 1 ? '#6e8e4c' : '#4d6b3b');
    ctx.lineWidth = 3.8 + rng() * 1.8;
    ctx.beginPath(); ctx.moveTo(bx, S); ctx.quadraticCurveTo(bx + lean * 0.4, (S + ty) * 0.55, bx + lean, ty); ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e6e8d4' : '#d8c45c';
    ctx.beginPath(); ctx.arc(18 + rng() * 92, 46 + rng() * 46, 2.0, 0, Math.PI * 2); ctx.fill();
  }
  return finishTex(c, false);
}

function makeFernTex(seed = 6508) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.clearRect(0, 0, S, S);
  for (let f = 0; f < 5; f++) {
    const ang = -0.8 + f * 0.4 + (rng() - 0.5) * 0.12;
    ctx.save(); ctx.translate(64, 124); ctx.rotate(ang);
    ctx.strokeStyle = '#385e24'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -96); ctx.stroke();
    for (let y = -18; y > -94; y -= 8) {
      const span = 22 * (1 - (-y / 110));
      ctx.fillStyle = y > -55 ? '#48762c' : '#5e8f38';
      ctx.beginPath(); ctx.ellipse(-span * 0.5, y, span * 0.55, 2.8, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(span * 0.5, y, span * 0.55, 2.8, 0.25, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  return finishTex(c, false);
}

function makeReedTex(seed = 6509) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.clearRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) {
    const bx = 24 + rng() * 80;
    const tx = bx + (rng() - 0.5) * 44;
    const ty = 8 + rng() * 48;
    ctx.strokeStyle = i % 2 === 0 ? '#507232' : '#6f8740';
    ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.moveTo(bx, S); ctx.quadraticCurveTo((bx + tx) * 0.5, 76, tx, ty); ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#56371e';
      ctx.beginPath(); ctx.ellipse(tx, ty + 14, 4.2, 12, (tx - bx) * 0.01, 0, Math.PI * 2); ctx.fill();
    }
  }
  return finishTex(c, false);
}

function makeStarClusterGeo(w, h) {
  // 3-plane 60° star cluster with upward (+Y) foliage normals for seamless daylight matching
  const planes = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.PlaneGeometry(w, h);
    p.rotateY((i * Math.PI) / 3);
    p.translate(0, h * 0.48, 0);
    planes.push(p);
  }
  const geo = mergeGeos(planes);
  const nArr = geo.attributes.normal.array;
  for (let i = 0; i < nArr.length; i += 3) {
    nArr[i] = 0;
    nArr[i + 1] = 1;
    nArr[i + 2] = 0;
  }
  geo.attributes.normal.needsUpdate = true;
  return geo;
}

function makeRowStripGeo(rowLen, rowWid, h) {
  // Continuous multi-plant row segment aligned along local +X (maps onto field +u row axis!)
  // Upward (+Y) normals give seamless daylight shading matching the field surface underneath.
  const planes = [];
  // Primary longitudinal wall along the row (+X)
  const pLongA = new THREE.PlaneGeometry(rowLen, h);
  pLongA.translate(0, h * 0.48, -0.05);
  planes.push(pLongA);
  // Second tilted longitudinal plane for fullness from steep/top-down aerial views
  const pLongB = new THREE.PlaneGeometry(rowLen, h);
  pLongB.rotateX(0.32);
  pLongB.translate(0, h * 0.47, 0.06);
  planes.push(pLongB);
  // 3 cross/angled plant planes spaced evenly along rowLen (zero dotted gaps!)
  const crossSpecs = [
    [-rowLen * 0.33, 0.96],
    [0.0, -0.96],
    [rowLen * 0.33, 1.05],
  ];
  for (const [ox, ang] of crossSpecs) {
    const pc = new THREE.PlaneGeometry(rowWid, h);
    pc.rotateY(ang);
    pc.translate(ox, h * 0.48, 0);
    planes.push(pc);
  }
  const geo = mergeGeos(planes);
  const nArr = geo.attributes.normal.array;
  for (let i = 0; i < nArr.length; i += 3) {
    nArr[i] = 0;
    nArr[i + 1] = 1;
    nArr[i + 2] = 0;
  }
  geo.attributes.normal.needsUpdate = true;
  return geo;
}

// ==================== CAMERA-CAPSULE CONTINUOUS 3D CROP ROW STREAMER ====================
const CROP_SPECS = {
  maize:        { h: 2.25, rowLen: 2.55, rowWid: 0.92, rowSp: 0.78, colSp: 2.15, maxInst: 11000, texFn: makeMaizeClusterTex,     tint: 0xffffff },
  sunflower:    { h: 1.80, rowLen: 2.55, rowWid: 0.92, rowSp: 0.85, colSp: 2.15, maxInst: 5500,  texFn: makeSunflowerClusterTex, tint: 0xffffff },
  tobacco:      { h: 1.22, rowLen: 2.50, rowWid: 1.05, rowSp: 0.95, colSp: 2.10, maxInst: 7500,  texFn: makeTobaccoClusterTex,   tint: 0xffffff },
  rapeseed:     { h: 1.25, rowLen: 2.55, rowWid: 1.02, rowSp: 0.90, colSp: 2.15, maxInst: 6500,  texFn: makeRapeseedClusterTex,  tint: 0xffffff },
  wheat:        { h: 0.98, rowLen: 2.65, rowWid: 1.05, rowSp: 0.82, colSp: 2.20, maxInst: 13000, texFn: makeWheatClusterTex,     tint: 0xffffff },
  legume_mixed: { h: 0.82, rowLen: 2.50, rowWid: 0.98, rowSp: 0.88, colSp: 2.10, maxInst: 6500,  texFn: makeLegumeClusterTex,    tint: 0xffffff },
  pasture_temp: { h: 0.46, rowLen: 2.75, rowWid: 1.15, rowSp: 1.12, colSp: 2.35, maxInst: 6500,  texFn: makePastureGrassTex,     tint: 0xd0e6a4 },
  pasture_perm: { h: 0.38, rowLen: 2.85, rowWid: 1.15, rowSp: 1.18, colSp: 2.40, maxInst: 9000,  texFn: makePastureGrassTex,     tint: 0xaec69c },
};

function distToSegXZ(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-4) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0.0, Math.min(1.0, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function pointInTri(px, pz, ax, az, bx, bz, cx, cz) {
  const v0x = cx - ax, v0z = cz - az;
  const v1x = bx - ax, v1z = bz - az;
  const v2x = px - ax, v2z = pz - az;
  const d00 = v0x * v0x + v0z * v0z;
  const d01 = v0x * v1x + v0z * v1z;
  const d02 = v0x * v2x + v0z * v2z;
  const d11 = v1x * v1x + v1z * v1z;
  const d12 = v1x * v2x + v1z * v2z;
  const inv = 1 / ((d00 * d11 - d01 * d01) || 1e-9);
  const u = (d11 * d02 - d01 * d12) * inv;
  const v = (d00 * d12 - d01 * d02) * inv;
  return u >= 0 && v >= 0 && (u + v) <= 1.0005;
}

function hashFieldSeed(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildFieldIndex(fieldsData) {
  const list = [];
  let fieldIdx = 0;
  for (const f of (fieldsData?.fields || [])) {
    fieldIdx++;
    const v = f.v, t = f.t;
    if (!v || !t || t.length < 3) continue;
    const crop = CROP_SPECS[f.crop] ? f.crop : 'pasture_perm';
    // Exact same deterministic per-parcelle color shift as world_layer3.js!
    const rng = mulberry32(hashFieldSeed(f.id || f.name || 'fld'));
    const lumShift = 0.94 + rng() * 0.12;
    const cr = Math.min(1.0, lumShift * (0.98 + rng() * 0.04));
    const cg = Math.min(1.0, lumShift * (0.98 + rng() * 0.04));
    const cb = Math.min(1.0, lumShift * (0.97 + rng() * 0.04));
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const tris = [];
    for (let i = 0; i < t.length; i += 3) {
      const ia = t[i], ib = t[i + 1], ic = t[i + 2];
      const ax = v[ia * 2], az = v[ia * 2 + 1];
      const bx = v[ib * 2], bz = v[ib * 2 + 1];
      const cx = v[ic * 2], cz = v[ic * 2 + 1];
      const tMinX = Math.min(ax, bx, cx), tMaxX = Math.max(ax, bx, cx);
      const tMinZ = Math.min(az, bz, cz), tMaxZ = Math.max(az, bz, cz);
      if (tMinX < minX) minX = tMinX;
      if (tMaxX > maxX) maxX = tMaxX;
      if (tMinZ < minZ) minZ = tMinZ;
      if (tMaxZ > maxZ) maxZ = tMaxZ;
      tris.push([ax, az, bx, bz, cx, cz, tMinX, tMaxX, tMinZ, tMaxZ]);
    }
    list.push({ id: f.id, maskId: fieldIdx, crop, yaw: f.yaw || 0, cr, cg, cb, minX, maxX, minZ, maxZ, tris });
  }
  return list;
}

function loadCropMask(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 2048;
        const h = img.naturalHeight || 2048;
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        const rgba = ctx.getImageData(0, 0, w, h).data;
        const mask = new Uint8Array(w * h);
        for (let i = 0, j = 0; i < mask.length; i++, j += 4) mask[i] = rgba[j];
        resolve({ w, h, mask });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function loadAndBuildLayer6(parentGroup, getTerrainHeight, fieldsData, onProgress = () => {}) {
  onProgress('Chargement Layer 6 (Modélisation 3D & Cultures denses)…', 96);
  const [data, cropMaskObj] = await Promise.all([
    fetch('./data/layer6_1km.json?v=3d29').then(r => {
      if (!r.ok) throw new Error('layer6_1km.json ' + r.status);
      return r.json();
    }),
    loadCropMask('./data/crop_mask_1km.png?v=3d29'),
  ]);

  const layer6Group = new THREE.Group();
  layer6Group.name = 'Layer6_Basic3DModels';
  parentGroup.add(layer6Group);
  parentGroup.visible = true;

  const facadesGroup = new THREE.Group(); facadesGroup.name = 'L6_SculptedFacades';
  const cropsGroup = new THREE.Group(); cropsGroup.name = 'L6_DenseCrops3D';
  const roads3dGroup = new THREE.Group(); roads3dGroup.name = 'L6_BridgesAndCurbs3D';
  const propsGroup = new THREE.Group(); propsGroup.name = 'L6_FarmCemeteryLake3D';
  const natureGroup = new THREE.Group(); natureGroup.name = 'L6_MicroNature3D';
  layer6Group.add(facadesGroup, cropsGroup, roads3dGroup, propsGroup, natureGroup);

  const mats = {
    quoinStone: new THREE.MeshStandardMaterial({ color: 0xc8bfa8, roughness: 0.90 }),
    quoinBrick: new THREE.MeshStandardMaterial({ color: 0xa25236, roughness: 0.88 }),
    sillStone: new THREE.MeshStandardMaterial({ color: 0xd0c9b8, roughness: 0.86 }),
    winRecess: new THREE.MeshStandardMaterial({ color: 0x182530, roughness: 0.25, metalness: 0.25 }),
    shutterBase: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
    ironDark: new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.55, metalness: 0.65 }),
    barnTimber: new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.90 }),
    rafterWood: new THREE.MeshStandardMaterial({ color: 0x4b3826, roughness: 0.92 }),
    veluxFrame: new THREE.MeshStandardMaterial({ color: 0x2d3339, roughness: 0.5, metalness: 0.5 }),
    veluxGlass: new THREE.MeshStandardMaterial({ color: 0x4c718f, roughness: 0.14, metalness: 0.35 }),
    bridgeStone: new THREE.MeshStandardMaterial({ color: 0xa8a08e, roughness: 0.92 }),
    bridgeConc: new THREE.MeshStandardMaterial({ color: 0x8e9396, roughness: 0.86 }),
    copingLight: new THREE.MeshStandardMaterial({ color: 0xcbc6ba, roughness: 0.84 }),
    curbConc: new THREE.MeshStandardMaterial({ color: 0xc4c7c2, roughness: 0.88 }),
    reflRed: new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.35, emissive: 0x551111, emissiveIntensity: 0.35 }),
    reflWhite: new THREE.MeshStandardMaterial({ color: 0xf4f5f0, roughness: 0.35 }),
    hayGold: new THREE.MeshStandardMaterial({ color: 0xd2af4a, roughness: 0.96 }),
    tarpDark: new THREE.MeshStandardMaterial({ color: 0x252c28, roughness: 0.72 }),
    trailerRed: new THREE.MeshStandardMaterial({ color: 0x9b2c24, roughness: 0.55, metalness: 0.25 }),
    trailerGreen: new THREE.MeshStandardMaterial({ color: 0x2e6438, roughness: 0.55, metalness: 0.25 }),
    galvSteel: new THREE.MeshStandardMaterial({ color: 0xb2b8be, roughness: 0.38, metalness: 0.72 }),
    tireRubber: new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.92 }),
    granite0: new THREE.MeshStandardMaterial({ color: 0x7b7e82, roughness: 0.74 }),
    granite1: new THREE.MeshStandardMaterial({ color: 0x9e9a92, roughness: 0.78 }),
    granite2: new THREE.MeshStandardMaterial({ color: 0x484b4e, roughness: 0.68 }),
    benchWood: new THREE.MeshStandardMaterial({ color: 0x7a5634, roughness: 0.88 }),
    terracottaPot: new THREE.MeshStandardMaterial({ color: 0xb45c3c, roughness: 0.84 }),
    foliagePot: new THREE.MeshStandardMaterial({ color: 0x3b6e32, roughness: 0.86 }),
    boulderMat: new THREE.MeshStandardMaterial({ color: 0x8a877d, roughness: 0.94 }),
    fernMat: new THREE.MeshStandardMaterial({ map: makeFernTex(), alphaTest: 0.40, side: THREE.DoubleSide, roughness: 0.86 }),
    reedMat: new THREE.MeshStandardMaterial({ map: makeReedTex(), alphaTest: 0.40, side: THREE.DoubleSide, roughness: 0.84 }),
  };

  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  // ==================== 1. SCULPTED 3D BUILDING FACADES ====================
  function buildSculptedFacades(heightFn) {
    clearGroup(facadesGroup);
    const quoinStoneGeos = [], quoinBrickGeos = [];
    const sillGeos = [], winGeos = [], ironGeos = [];
    const barnTimberGeos = [], rafterGeos = [], veluxFrameGeos = [], veluxGlassGeos = [];
    const shutterMats = [];

    for (const w of (data.sculpt_buildings || [])) {
      const hl = w.len * 0.5, hw = w.wid * 0.5;
      const cy = Math.cos(w.yaw), sy = Math.sin(w.yaw);
      const elevs = [];
      for (const [xl, zl] of [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]]) {
        elevs.push(heightFn(w.cx + xl * cy - zl * sy, w.cz + xl * sy + zl * cy));
      }
      elevs.sort((a, b) => a - b);
      const baseY = elevs[Math.floor(elevs.length / 2)] || 0;
      const yEave = baseY + w.eave;
      const yRidge = baseY + w.ridge;
      const bits = w.b;

      const pushLocalBox = (arr, lx, ly, lz, sx, sy_b, sz, rx = 0, ry = 0, rz = 0) => {
        const g = new THREE.BoxGeometry(sx, sy_b, sz);
        if (rx) g.rotateX(rx);
        if (ry) g.rotateY(ry);
        if (rz) g.rotateZ(rz);
        g.translate(lx, ly, lz);
        xformGeo(g, w.cx, w.cz, w.yaw);
        arr.push(g);
      };

      // (1) Alternating 3D stone/brick corner quoins protruding +0.09m off all 4 corners
      if (bits & 1) {
        const qArr = w.is ? quoinBrickGeos : quoinStoneGeos;
        const nRows = Math.max(3, Math.min(12, Math.floor(w.eave / 0.52)));
        const rowH = w.eave / nRows;
        for (let r = 0; r < nRows; r++) {
          const isWide = r % 2 === 0;
          const qx = isWide ? 0.56 : 0.36;
          const qz = isWide ? 0.36 : 0.56;
          const qy = baseY + (r + 0.5) * rowH;
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              pushLocalBox(qArr, sx * (hl - qx * 0.32 + 0.09), qy, sz * (hw - qz * 0.32 + 0.09), qx, rowH * 0.86, qz);
            }
          }
        }
      }

      // (2) Sculpted 3D window sills, lintels, recessed dark glass + angled open 3D wooden shutters
      if (w.nb > 0) {
        const longAlongX = w.len >= w.wid;
        const span = longAlongX ? w.len : w.wid;
        const halfDepth = longAlongX ? hw : hl;
        const shCol = (w.sr[0] << 16) | (w.sr[1] << 8) | w.sr[2];

        for (const side of [-1, 1]) {
          for (let bi = 0; bi < w.nb; bi++) {
            const u = -span * 0.5 + ((bi + 0.5) / w.nb) * span;
            for (let fl = 0; fl < w.st; fl++) {
              const fy = baseY + (w.st === 1 ? Math.min(2.15, w.eave * 0.52) : (fl === 0 ? 1.85 : Math.min(w.eave - 1.15, 4.35)));
              if (fy + 0.85 > yEave) continue;
              const ww = 1.18, wh = 1.38;
              const off = halfDepth + 0.10;
              if (longAlongX) {
                // Dark recessed pane + stone sill + stone lintel
                pushLocalBox(winGeos, u, fy, side * (halfDepth + 0.04), ww, wh, 0.08);
                pushLocalBox(sillGeos, u, fy - wh * 0.5 - 0.08, side * (off + 0.06), ww + 0.28, 0.16, 0.26);
                pushLocalBox(sillGeos, u, fy + wh * 0.5 + 0.09, side * (off + 0.03), ww + 0.24, 0.18, 0.18);
                if (bits & 2) {
                  for (const sSide of [-1, 1]) {
                    shutterMats.push({
                      wx: w.cx + (u + sSide * (ww * 0.5 + 0.28)) * cy - (side * (off + 0.05)) * sy,
                      wz: w.cz + (u + sSide * (ww * 0.5 + 0.28)) * sy + (side * (off + 0.05)) * cy,
                      wy: fy,
                      yaw: -w.yaw + sSide * side * 0.18,
                      sx: 0.50, sy: wh * 0.96, sz: 0.06, col: shCol,
                    });
                  }
                }
                // Upper-floor wrought-iron Juliet balcony / railing
                if ((bits & 4) && fl === 1 && bi % 2 === 0) {
                  pushLocalBox(ironGeos, u, fy - wh * 0.5 + 0.10, side * (off + 0.26), ww + 0.44, 0.07, 0.42);
                  pushLocalBox(ironGeos, u, fy - wh * 0.5 + 0.88, side * (off + 0.44), ww + 0.44, 0.06, 0.06);
                  for (let k = -2; k <= 2; k++) {
                    pushLocalBox(ironGeos, u + k * 0.34, fy - wh * 0.5 + 0.48, side * (off + 0.44), 0.04, 0.78, 0.04);
                  }
                }
              } else {
                pushLocalBox(winGeos, side * (halfDepth + 0.04), fy, u, 0.08, wh, ww);
                pushLocalBox(sillGeos, side * (off + 0.06), fy - wh * 0.5 - 0.08, u, 0.26, 0.16, ww + 0.28);
                pushLocalBox(sillGeos, side * (off + 0.03), fy + wh * 0.5 + 0.09, u, 0.18, 0.18, ww + 0.24);
                if (bits & 2) {
                  for (const sSide of [-1, 1]) {
                    shutterMats.push({
                      wx: w.cx + (side * (off + 0.05)) * cy - (u + sSide * (ww * 0.5 + 0.28)) * sy,
                      wz: w.cz + (side * (off + 0.05)) * sy + (u + sSide * (ww * 0.5 + 0.28)) * cy,
                      wy: fy,
                      yaw: -w.yaw + Math.PI * 0.5 + sSide * side * 0.18,
                      sx: 0.50, sy: wh * 0.96, sz: 0.06, col: shCol,
                    });
                  }
                }
                if ((bits & 4) && fl === 1 && bi % 2 === 0) {
                  pushLocalBox(ironGeos, side * (off + 0.26), fy - wh * 0.5 + 0.10, u, 0.42, 0.07, ww + 0.44);
                  pushLocalBox(ironGeos, side * (off + 0.44), fy - wh * 0.5 + 0.88, u, 0.06, 0.06, ww + 0.44);
                }
              }
            }
          }
        }
      }

      // (8) 3D stone front doorstep & porch awning canopy
      if (bits & 8) {
        const longAlongX = w.len >= w.wid;
        const hd = longAlongX ? hw : hl;
        if (longAlongX) {
          pushLocalBox(sillGeos, 0, baseY + 0.14, hd + 0.52, 2.0, 0.28, 1.05);
          pushLocalBox(ironGeos, 0, baseY + 2.55, hd + 0.50, 2.2, 0.08, 1.0, 0.18, 0, 0);
        } else {
          pushLocalBox(sillGeos, hd + 0.52, baseY + 0.14, 0, 1.05, 0.28, 2.0);
          pushLocalBox(ironGeos, hd + 0.50, baseY + 2.55, 0, 1.0, 0.08, 2.2, 0, 0, -0.18);
        }
      }

      // (16) Projecting 3D barn sliding-door steel track & heavy timber framed doors
      if (bits & 16) {
        const longAlongX = w.len >= w.wid;
        const hd = longAlongX ? hw : hl;
        const dw = Math.min(4.6, (longAlongX ? w.len : w.wid) * 0.42);
        const dh = Math.min(3.8, w.eave - 0.35);
        if (longAlongX) {
          pushLocalBox(ironGeos, 0, baseY + dh + 0.14, hd + 0.16, dw * 1.65, 0.12, 0.14);
          pushLocalBox(barnTimberGeos, 0, baseY + dh * 0.5, hd + 0.10, dw, dh, 0.09);
        } else {
          pushLocalBox(ironGeos, hd + 0.16, baseY + dh + 0.14, 0, 0.14, 0.12, dw * 1.65);
          pushLocalBox(barnTimberGeos, hd + 0.10, baseY + dh * 0.5, 0, 0.09, dh, dw);
        }
      }

      // (32) Raised 3D Velux roof skylight frames flush on pitched slopes
      if ((bits & 32) && yRidge > yEave + 0.8) {
        const tilt = Math.atan2(yRidge - yEave, hw);
        const vy = 0.5 * (yEave + yRidge) + 0.08;
        const vz = hw * 0.5;
        for (const side of [-1, 1]) {
          pushLocalBox(veluxFrameGeos, 0, vy, side * vz, 1.05, 0.14, 1.25, side * tilt, 0, 0);
          pushLocalBox(veluxGlassGeos, 0, vy + 0.06, side * vz, 0.86, 0.06, 1.06, side * tilt, 0, 0);
        }
      }

      // (64) Exposed projecting timber rafter tails under eaves
      if (bits & 64) {
        const nR = Math.max(3, Math.min(14, Math.floor(w.len / 1.45)));
        for (let i = 0; i < nR; i++) {
          const rx = -hl + 0.4 + (nR === 1 ? hl : (i / (nR - 1)) * (w.len - 0.8));
          for (const side of [-1, 1]) {
            pushLocalBox(rafterGeos, rx, yEave - 0.09, side * (hw + 0.22), 0.10, 0.13, 0.52);
          }
        }
      }
    }

    const addM = (geos, mat, cast = true) => {
      const m = mergeGeos(geos);
      if (!m) return;
      const mesh = new THREE.Mesh(m, mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      facadesGroup.add(mesh);
    };
    addM(quoinStoneGeos, mats.quoinStone, false);
    addM(quoinBrickGeos, mats.quoinBrick, false);
    addM(sillGeos, mats.sillStone, false);
    addM(winGeos, mats.winRecess, false);
    addM(ironGeos, mats.ironDark, false);
    addM(barnTimberGeos, mats.barnTimber, true);
    addM(rafterGeos, mats.rafterWood, false);
    addM(veluxFrameGeos, mats.veluxFrame, false);
    addM(veluxGlassGeos, mats.veluxGlass, false);

    if (shutterMats.length) {
      const shGeo = new THREE.BoxGeometry(1, 1, 1);
      const inst = new THREE.InstancedMesh(shGeo, mats.shutterBase, shutterMats.length);
      for (let i = 0; i < shutterMats.length; i++) {
        const s = shutterMats[i];
        dummy.position.set(s.wx, s.wy, s.wz);
        dummy.rotation.set(0, s.yaw, 0);
        dummy.scale.set(s.sx, s.sy, s.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        tmpCol.setHex(s.col);
        inst.setColorAt(i, tmpCol);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.castShadow = false;
      inst.receiveShadow = true;
      facadesGroup.add(inst);
    }
  }

  // ==================== 2. BRIDGES, GUARDRAIL END-TERMINALS & VILLAGE CURBS ====================
  function buildRoads3D(heightFn) {
    clearGroup(roads3dGroup);
    const rs = data.road_structures_3d || {};
    const stoneGeos = [], concGeos = [], copingGeos = [], curbGeos = [], reflRed = [], reflW = [];

    for (const br of (rs.bridges || [])) {
      const gy = heightFn(br.x, br.z);
      const arr = br.stone ? stoneGeos : concGeos;
      for (const side of [-1, 1]) {
        const pz = side * (br.w * 0.5 + 0.35);
        const wall = new THREE.BoxGeometry(br.len, 0.96, 0.42);
        wall.translate(0, gy + 0.58, pz);
        xformGeo(wall, br.x, br.z, br.yaw);
        arr.push(wall);
        const cap = new THREE.BoxGeometry(br.len + 0.25, 0.14, 0.54);
        cap.translate(0, gy + 1.12, pz);
        xformGeo(cap, br.x, br.z, br.yaw);
        copingGeos.push(cap);
        for (const end of [-1, 1]) {
          const pier = new THREE.BoxGeometry(0.62, 1.24, 0.62);
          pier.translate(end * (br.len * 0.5 + 0.1), gy + 0.66, pz);
          xformGeo(pier, br.x, br.z, br.yaw);
          arr.push(pier);
        }
      }
    }

    for (const gt of (rs.guardrail_terminals || [])) {
      const gy = heightFn(gt.x, gt.z);
      const ramp = new THREE.BoxGeometry(2.6, 0.18, 0.16);
      ramp.rotateZ(-0.28);
      ramp.translate(1.2, gy + 0.42, 0);
      xformGeo(ramp, gt.x, gt.z, gt.yaw);
      concGeos.push(ramp);
      const rf = new THREE.BoxGeometry(0.14, 0.24, 0.22);
      rf.translate(0.1, gy + 0.72, 0);
      xformGeo(rf, gt.x, gt.z, gt.yaw);
      reflRed.push(rf);
      const rw = new THREE.BoxGeometry(0.14, 0.14, 0.22);
      rw.translate(0.1, gy + 0.50, 0);
      xformGeo(rw, gt.x, gt.z, gt.yaw);
      reflW.push(rw);
    }

    for (const seg of (rs.village_curbs || [])) {
      const cg = makeRibbonWall(seg, 0.22, 0.22, heightFn, -0.02);
      if (cg) curbGeos.push(cg);
    }

    const addM = (arr, mat, cast = true) => {
      const m = mergeGeos(arr);
      if (!m) return;
      const mesh = new THREE.Mesh(m, mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      roads3dGroup.add(mesh);
    };
    addM(stoneGeos, mats.bridgeStone);
    addM(concGeos, mats.bridgeConc);
    addM(copingGeos, mats.copingLight, false);
    addM(curbGeos, mats.curbConc, false);
    addM(reflRed, mats.reflRed, false);
    addM(reflW, mats.reflWhite, false);
  }

  // ==================== 3. FARMYARD, CEMETERY, LAKEFRONT & COURTYARD 3D PROPS ====================
  function buildRuralProps(heightFn) {
    clearGroup(propsGroup);
    const rp = data.rural_props_3d || {};
    const hayGeos = [], tarpGeos = [], trRed = [], trGrn = [], galvGeos = [], tireGeos = [];
    const g0 = [], g1 = [], g2 = [], ironGeos = [], woodGeos = [], concGeos = [], potGeos = [], plantGeos = [];

    // Hay-bale pyramids
    for (const st of (rp.bale_stacks || [])) {
      const gy = heightFn(st.x, st.z);
      for (const [row, count, yOff] of [[0, 3, 0.55], [1, 2, 1.60], [2, 1, 2.60]]) {
        for (let i = 0; i < count; i++) {
          const zOff = (i - (count - 1) * 0.5) * 1.35;
          for (let col = -1; col <= 1; col++) {
            const b = new THREE.BoxGeometry(2.1, 1.05, 1.28);
            b.translate(col * 2.15, gy + yOff, zOff);
            xformGeo(b, st.x, st.z, st.yaw);
            hayGeos.push(b);
          }
        }
      }
      if (st.tarp) {
        const tarp = new THREE.BoxGeometry(6.75, 0.14, 4.4);
        tarp.translate(0, gy + 3.16, 0);
        xformGeo(tarp, st.x, st.z, st.yaw);
        tarpGeos.push(tarp);
      }
    }

    // Farm trailers & galvanized water bowsers
    for (const tr of (rp.trailers || [])) {
      const gy = heightFn(tr.x, tr.z);
      if (tr.kind === 'bowser_galv') {
        const tank = new THREE.CylinderGeometry(0.88, 0.88, 3.1, 12);
        tank.rotateZ(Math.PI * 0.5);
        tank.translate(0, gy + 1.32, 0);
        xformGeo(tank, tr.x, tr.z, tr.yaw);
        galvGeos.push(tank);
      } else {
        const body = new THREE.BoxGeometry(4.4, 1.45, 2.15);
        body.translate(0, gy + 1.55, 0);
        xformGeo(body, tr.x, tr.z, tr.yaw);
        (tr.kind === 'trailer_green' ? trGrn : trRed).push(body);
      }
      const chas = new THREE.BoxGeometry(4.8, 0.18, 1.65);
      chas.translate(0.1, gy + 0.72, 0);
      xformGeo(chas, tr.x, tr.z, tr.yaw);
      ironGeos.push(chas);
      for (const [wx, wz] of [[-1.0, -1.0], [-1.0, 1.0], [1.0, -1.0], [1.0, 1.0]]) {
        const wh = new THREE.CylinderGeometry(0.46, 0.46, 0.28, 10);
        wh.rotateX(Math.PI * 0.5);
        wh.translate(wx, gy + 0.46, wz);
        xformGeo(wh, tr.x, tr.z, tr.yaw);
        tireGeos.push(wh);
      }
    }

    // Cemetery granite headstones, crosses & wrought-iron gate
    const cem = rp.cemetery || {};
    for (const hs of (cem.headstones || [])) {
      const gy = heightFn(hs.x, hs.z);
      const arr = hs.col === 0 ? g0 : (hs.col === 1 ? g1 : g2);
      const base = new THREE.BoxGeometry(1.1, 0.22, 2.1);
      base.translate(0, gy + 0.11, 0);
      xformGeo(base, hs.x, hs.z, hs.yaw);
      arr.push(base);
      if (hs.kind === 'cross') {
        const vBar = new THREE.BoxGeometry(0.18, 1.15, 0.14);
        vBar.translate(0, gy + 0.78, -0.78);
        xformGeo(vBar, hs.x, hs.z, hs.yaw);
        arr.push(vBar);
        const hBar = new THREE.BoxGeometry(0.68, 0.16, 0.14);
        hBar.translate(0, gy + 1.05, -0.78);
        xformGeo(hBar, hs.x, hs.z, hs.yaw);
        arr.push(hBar);
      } else if (hs.kind === 'upright') {
        const stele = new THREE.BoxGeometry(0.76, 0.96, 0.16);
        stele.translate(0, gy + 0.68, -0.78);
        xformGeo(stele, hs.x, hs.z, hs.yaw);
        arr.push(stele);
      }
    }
    if (cem.gate) {
      const gt = cem.gate, gy = heightFn(gt.x, gt.z);
      for (const sx of [-1.75, 1.75]) {
        const pil = new THREE.BoxGeometry(0.48, 1.95, 0.48);
        pil.translate(sx, gy + 0.96, 0);
        xformGeo(pil, gt.x, gt.z, gt.yaw);
        concGeos.push(pil);
      }
      for (let b = -4; b <= 4; b++) {
        const bar = new THREE.BoxGeometry(0.05, 1.55, 0.05);
        bar.translate(b * 0.34, gy + 0.85, 0);
        xformGeo(bar, gt.x, gt.z, gt.yaw);
        ironGeos.push(bar);
      }
    }

    // Lakefront benches & safety rails
    const lf = rp.lakefront || {};
    for (const bn of (lf.benches || [])) {
      const gy = heightFn(bn.x, bn.z);
      const seat = new THREE.BoxGeometry(1.9, 0.08, 0.46);
      seat.translate(0, gy + 0.46, 0);
      xformGeo(seat, bn.x, bn.z, bn.yaw);
      woodGeos.push(seat);
      const back = new THREE.BoxGeometry(1.9, 0.42, 0.08);
      back.rotateX(-0.18); back.translate(0, gy + 0.78, -0.22);
      xformGeo(back, bn.x, bn.z, bn.yaw);
      woodGeos.push(back);
      for (const lx of [-0.78, 0.78]) {
        const leg = new THREE.BoxGeometry(0.08, 0.46, 0.42);
        leg.translate(lx, gy + 0.23, 0);
        xformGeo(leg, bn.x, bn.z, bn.yaw);
        ironGeos.push(leg);
      }
    }
    for (const rail of (lf.rails || [])) {
      const rg = makeRibbonWall(rail, 0.09, 0.10, heightFn, 0.88);
      if (rg) woodGeos.push(rg);
    }
    // WWTP lagoon safety rails
    for (const lag of (rp.wwtp_rails || [])) {
      const rg = makeRibbonWall(lag, 0.07, 0.08, heightFn, 0.96);
      if (rg) ironGeos.push(rg);
    }

    // Beveled concrete mailbox pedestals & terracotta courtyard planters
    for (const mb of (rp.mailbox_pedestals || [])) {
      const gy = heightFn(mb.x, mb.z);
      const ped = new THREE.BoxGeometry(0.48, 0.98, 0.42);
      ped.translate(0, gy + 0.48, 0);
      xformGeo(ped, mb.x, mb.z, mb.yaw);
      concGeos.push(ped);
    }
    for (const pl of (rp.planters || [])) {
      const gy = heightFn(pl.x, pl.z), s = pl.s || 1.0;
      const pot = new THREE.CylinderGeometry(0.38 * s, 0.26 * s, 0.48 * s, 8);
      pot.translate(pl.x, gy + 0.24 * s, pl.z);
      potGeos.push(pot);
      const shrub = new THREE.IcosahedronGeometry(0.42 * s, 1);
      shrub.scale(1.0, 0.78, 1.0);
      shrub.translate(pl.x, gy + 0.64 * s, pl.z);
      plantGeos.push(shrub);
    }

    const addM = (arr, mat, cast = true) => {
      const m = mergeGeos(arr);
      if (!m) return;
      const mesh = new THREE.Mesh(m, mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      propsGroup.add(mesh);
    };
    addM(hayGeos, mats.hayGold);
    addM(tarpGeos, mats.tarpDark);
    addM(trRed, mats.trailerRed);
    addM(trGrn, mats.trailerGreen);
    addM(galvGeos, mats.galvSteel);
    addM(tireGeos, mats.tireRubber);
    addM(g0, mats.granite0, false);
    addM(g1, mats.granite1, false);
    addM(g2, mats.granite2, false);
    addM(ironGeos, mats.ironDark, false);
    addM(woodGeos, mats.benchWood, false);
    addM(concGeos, mats.curbConc, false);
    addM(potGeos, mats.terracottaPot, false);
    addM(plantGeos, mats.foliagePot, false);
  }

  // ==================== 4. MICRO-NATURE 3D (FERNS, BOULDERS, SHORELINE REEDS) ====================
  function buildMicroNature(heightFn) {
    clearGroup(natureGroup);
    const mn = data.micro_nature_3d || {};

    if (mn.ferns?.length) {
      const fGeo = makeStarClusterGeo(1.15, 0.72);
      const inst = new THREE.InstancedMesh(fGeo, mats.fernMat, mn.ferns.length);
      for (let i = 0; i < mn.ferns.length; i++) {
        const [x, z, s, yaw] = mn.ferns[i];
        dummy.position.set(x, heightFn(x, z), z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.receiveShadow = true;
      natureGroup.add(inst);
    }

    if (mn.boulders?.length) {
      const bGeo = new THREE.DodecahedronGeometry(0.55, 0);
      const inst = new THREE.InstancedMesh(bGeo, mats.boulderMat, mn.boulders.length);
      for (let i = 0; i < mn.boulders.length; i++) {
        const [x, z, s, yaw] = mn.boulders[i];
        dummy.position.set(x, heightFn(x, z) + s * 0.14, z);
        dummy.rotation.set(s * 0.6, yaw, s * 0.4);
        dummy.scale.set(s * 1.35, s * 0.72, s * 1.1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = true;
      inst.receiveShadow = true;
      natureGroup.add(inst);
    }

    if (mn.reeds?.length) {
      const rGeo = makeStarClusterGeo(1.25, 1.35);
      const inst = new THREE.InstancedMesh(rGeo, mats.reedMat, mn.reeds.length);
      for (let i = 0; i < mn.reeds.length; i++) {
        const [x, z, s, yaw] = mn.reeds[i];
        dummy.position.set(x, heightFn(x, z) - 0.10, z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(s, s * 0.92, s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      natureGroup.add(inst);
    }
  }

  // ==================== 5. CAMERA-CAPSULE CONTINUOUS 3D CROP ROW STRIPS ====================
  const fieldIndex = buildFieldIndex(fieldsData);
  const cropPools = {};
  for (const [crop, spec] of Object.entries(CROP_SPECS)) {
    const geo = makeRowStripGeo(spec.rowLen, spec.rowWid, spec.h);
    const mat = new THREE.MeshStandardMaterial({
      map: spec.texFn(),
      color: spec.tint,
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0.0,
    });
    const inst = new THREE.InstancedMesh(geo, mat, spec.maxInst);
    inst.count = 0;
    inst.frustumCulled = false;
    inst.receiveShadow = false;
    inst.castShadow = false;
    inst.userData.sharedGeo = true;
    cropsGroup.add(inst);
    cropPools[crop] = { inst, spec, count: 0 };
  }

  let cropsUserEnabled = true;
  let lastStreamCX = 1e9, lastStreamCZ = 1e9, lastStreamTX = 1e9, lastStreamTZ = 1e9, lastStreamDist = 1e9;
  let lastFwdX = 0, lastFwdZ = -1;
  let lastCamPos = new THREE.Vector3(0, 220, 220);
  let lastTargetPos = new THREE.Vector3(0, 0, 0);
  let curHeightFn = getTerrainHeight;
  let lastCamDist = 999;

  const maskW = cropMaskObj?.w || 0;
  const maskH = cropMaskObj?.h || 0;
  const maskArr = cropMaskObj?.mask || null;
  const radiusM = data.meta?.radius_m || 1000.0;
  const invSpan = 1.0 / (2.0 * radiusM);

  function pointInFieldTris(wx, wz, tris) {
    for (let ti = 0; ti < tris.length; ti++) {
      const tr = tris[ti];
      if (wx < tr[6] || wx > tr[7] || wz < tr[8] || wz > tr[9]) continue;
      if (pointInTri(wx, wz, tr[0], tr[1], tr[2], tr[3], tr[4], tr[5])) return true;
    }
    return false;
  }

  function pointInCleanField(wx, wz, f) {
    if (maskArr) {
      const px = Math.floor((wx + radiusM) * invSpan * maskW);
      const pz = Math.floor((wz + radiusM) * invSpan * maskH);
      if (px < 0 || px >= maskW || pz < 0 || pz >= maskH) return false;
      return maskArr[pz * maskW + px] === f.maskId;
    }
    return pointInFieldTris(wx, wz, f.tris);
  }

  function stripFitsInsideField(wx, wz, cosY, sinY, halfLen, halfWid, f) {
    // Check center + both row ends + both sides so ZERO stalks ever spill onto roads, verges, fosses, or yards!
    if (!pointInCleanField(wx, wz, f)) return false;
    const ux = cosY * halfLen, uz = sinY * halfLen;
    if (!pointInCleanField(wx + ux, wz + uz, f)) return false;
    if (!pointInCleanField(wx - ux, wz - uz, f)) return false;
    const vx = -sinY * halfWid, vz = cosY * halfWid;
    if (!pointInCleanField(wx + vx, wz + vz, f)) return false;
    if (!pointInCleanField(wx - vx, wz - vz, f)) return false;
    return true;
  }

  function repopulateCrops(camPos, targetPos, dist, force = false) {
    if (!cropsUserEnabled || !fieldIndex.length || !camPos || !targetPos) return;
    const camX = camPos.x, camZ = camPos.z;
    const tx = targetPos.x, tz = targetPos.z;
    const dx = tx - camX, dz = tz - camZ;
    const hDist = Math.hypot(dx, dz);
    const oblique = hDist > 15.0;
    const fwdX = oblique ? dx / hDist : 0.0;
    const fwdZ = oblique ? dz / hDist : -1.0;

    if (
      !force &&
      Math.hypot(tx - lastStreamTX, tz - lastStreamTZ) < 12.0 &&
      Math.hypot(camX - lastStreamCX, camZ - lastStreamCZ) < 12.0 &&
      Math.abs(dist - lastStreamDist) < 30.0 &&
      (fwdX * lastFwdX + fwdZ * lastFwdZ) >= 0.94
    ) {
      return;
    }

    lastStreamCX = camX; lastStreamCZ = camZ;
    lastStreamTX = tx; lastStreamTZ = tz;
    lastStreamDist = dist;
    lastFwdX = fwdX; lastFwdZ = fwdZ;
    lastCamPos.copy(camPos);
    lastTargetPos.copy(targetPos);

    for (const pool of Object.values(cropPools)) pool.count = 0;

    const midX = 0.35 * camX + 0.65 * tx;
    const midZ = 0.35 * camZ + 0.65 * tz;
    const outerR = Math.max(165.0, Math.min(310.0, dist * 1.25));
    const fadeStart = outerR * 0.28;
    const fadeEnd = outerR * 1.04;
    const fadeSpan = Math.max(1.0, fadeEnd - fadeStart);
    const maxDiscArea = Math.PI * outerR * outerR;
    const distFade = dist > 360.0 ? Math.max(0.0, (460.0 - dist) / 100.0) : 1.0;

    const byCrop = {};
    for (const f of fieldIndex) {
      if (f.maxX < midX - outerR || f.minX > midX + outerR || f.maxZ < midZ - outerR || f.minZ > midZ + outerR) continue;
      const x0 = Math.max(f.minX, midX - outerR), x1 = Math.min(f.maxX, midX + outerR);
      const z0 = Math.max(f.minZ, midZ - outerR), z1 = Math.min(f.maxZ, midZ + outerR);
      const area = Math.max(0, x1 - x0) * Math.max(0, z1 - z0);
      if (area <= 0) continue;
      (byCrop[f.crop] ||= { fields: [], estArea: 0 });
      byCrop[f.crop].fields.push({ f, x0, x1, z0, z1 });
      byCrop[f.crop].estArea += area;
    }

    const rng = mulberry32(6801);

    for (const [crop, group] of Object.entries(byCrop)) {
      const pool = cropPools[crop];
      if (!pool) continue;
      const spec = pool.spec;
      const inst = pool.inst;
      const maxInst = spec.maxInst;
      const isShort = spec.h < 0.6;
      const estArea = Math.min(maxDiscArea, group.estArea) * (oblique ? 0.62 : 1.0);
      const scaleMul = Math.max(1.0, Math.sqrt(estArea / (spec.rowSp * spec.colSp * maxInst * 0.90)));
      const rowStep = spec.rowSp * scaleMul;
      const colStep = spec.colSp * scaleMul;
      const halfLen = spec.rowLen * 0.52 * scaleMul;
      const halfWid = spec.rowWid * 0.52 * scaleMul;

      for (const { f, x0, x1, z0, z1 } of group.fields) {
        if (pool.count >= maxInst) break;
        const cosY = Math.cos(f.yaw), sinY = Math.sin(f.yaw);

        let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
        for (const px of [x0, x1]) {
          for (const pz of [z0, z1]) {
            const u = px * cosY + pz * sinY;
            const v = -px * sinY + pz * cosY;
            if (u < uMin) uMin = u; if (u > uMax) uMax = u;
            if (v < vMin) vMin = v; if (v > vMax) vMax = v;
          }
        }
        const startU = Math.floor(uMin / colStep) * colStep;
        const startV = Math.floor(vMin / rowStep) * rowStep;

        for (let v = startV; v <= vMax && pool.count < maxInst; v += rowStep) {
          for (let u = startU; u <= uMax && pool.count < maxInst; u += colStep) {
            const wx = u * cosY - v * sinY + (rng() - 0.5) * colStep * 0.14;
            const wz = u * sinY + v * cosY + (rng() - 0.5) * rowStep * 0.10;
            if (wx < f.minX || wx > f.maxX || wz < f.minZ || wz > f.maxZ) continue;
            if (oblique && ((wx - camX) * fwdX + (wz - camZ) * fwdZ) < -22.0) continue;

            const rCap = distToSegXZ(wx, wz, camX, camZ, tx, tz);
            const edgeNoise = (Math.sin(wx * 0.043 + wz * 0.031) * 0.55 + Math.cos(wx * 0.029 - wz * 0.051) * 0.45) * (outerR * 0.18);
            const t = Math.max(0.0, Math.min(1.0, (fadeEnd - (rCap + edgeNoise)) / fadeSpan));
            const fade = t * t * (3.0 - 2.0 * t);
            if (fade < 0.06) continue;
            if (!stripFitsInsideField(wx, wz, cosY, sinY, halfLen, halfWid, f)) continue;

            // Height-only smooth fade keeps full row width so distant rows sink cleanly into Layer 3 rows!
            const hScale = (0.86 + rng() * 0.26) * fade * distFade;
            dummy.position.set(wx, curHeightFn(wx, wz) + (isShort ? 0.04 : 0.06), wz);
            dummy.rotation.set(0, -f.yaw + (rng() - 0.5) * 0.08, 0);
            dummy.scale.set(scaleMul, hScale, scaleMul);
            dummy.updateMatrix();
            const idx = pool.count++;
            inst.setMatrixAt(idx, dummy.matrix);
            const micro = 0.94 + rng() * 0.12;
            tmpCol.setRGB(f.cr * micro, f.cg * micro, f.cb * micro);
            inst.setColorAt(idx, tmpCol);
          }
        }
      }
    }

    for (const pool of Object.values(cropPools)) {
      pool.inst.count = pool.count;
      pool.inst.instanceMatrix.needsUpdate = true;
      if (pool.inst.instanceColor) pool.inst.instanceColor.needsUpdate = true;
    }
  }

  function rebuildAll(heightFn) {
    curHeightFn = heightFn;
    buildSculptedFacades(heightFn);
    buildRoads3D(heightFn);
    buildRuralProps(heightFn);
    buildMicroNature(heightFn);
    lastStreamCX = 1e9; lastStreamCZ = 1e9;
    lastStreamTX = 1e9; lastStreamTZ = 1e9;
    lastStreamDist = 1e9;
    if (lastCamDist < 460.0) repopulateCrops(lastCamPos, lastTargetPos, lastCamDist, true);
  }

  rebuildAll(getTerrainHeight);
  layer6Group.visible = true;
  cropsGroup.visible = false; // toggled automatically by updateStreaming when zoomed in < 460m

  return {
    meta: data.meta,
    refreshHeights: rebuildAll,
    setVisible(v) {
      const vis = Boolean(v);
      parentGroup.visible = vis;
      layer6Group.visible = vis;
      if (vis) lastStreamTX = 1e9;
    },
    setSubLayerVisibility(key, v) {
      if (key === 'facades') facadesGroup.visible = v;
      else if (key === 'crops3d_hd') {
        cropsUserEnabled = v;
        if (!v) cropsGroup.visible = false;
        else { lastStreamTX = 1e9; }
      } else if (key === 'roads3d') roads3dGroup.visible = v;
      else if (key === 'rural_props') propsGroup.visible = v;
      else if (key === 'nature3d') natureGroup.visible = v;
    },
    updateStreaming(camPos, targetPos) {
      if (!parentGroup.visible || !layer6Group.visible || !cropsUserEnabled || !camPos || !targetPos) {
        cropsGroup.visible = false;
        return;
      }
      const dist = camPos.distanceTo(targetPos);
      lastCamDist = dist;
      const show = dist < 460.0;
      cropsGroup.visible = show;
      if (show) {
        repopulateCrops(camPos, targetPos, dist, false);
      }
    },
    isDenseCropsActive() {
      return parentGroup.visible && layer6Group.visible && cropsUserEnabled;
    },
    groups: { layer6Group, facadesGroup, cropsGroup, roads3dGroup, propsGroup, natureGroup },
  };
}
