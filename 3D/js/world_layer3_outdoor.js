import * as THREE from 'three';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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

function xformGeo(geo, cx, cz, yaw) {
  geo.rotateY(-yaw);
  geo.translate(cx, 0, cz);
  return geo;
}

// ==================== 100% REGENERATED PROCEDURAL OUTDOOR TEXTURES ====================
function finishTex(c, rep = true) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeGravelYardTex(seed = 5101) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#bfb6a2'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 4800; i++) {
    const v = 148 + Math.floor(rng() * 72);
    ctx.fillStyle = `rgba(${v},${v - 7},${v - 18},0.52)`;
    const r = 1 + rng() * 2.4;
    ctx.fillRect(rng() * S, rng() * S, r, r);
  }
  return finishTex(c);
}

function makeConcreteApronTex(seed = 5102) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#b4b6b2'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 3200; i++) {
    const v = 152 + Math.floor(rng() * 48);
    ctx.fillStyle = `rgba(${v},${v},${v - 4},0.35)`;
    ctx.fillRect(rng() * S, rng() * S, 2 + rng() * 3, 2);
  }
  // Slab expansion joints
  ctx.fillStyle = 'rgba(72,74,70,0.45)';
  ctx.fillRect(0, 127, S, 2);
  ctx.fillRect(127, 0, 2, S);
  return finishTex(c);
}

function makeGardenLawnTex(seed = 5103) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#6da14a'; ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 32) {
    ctx.fillStyle = (y / 32) % 2 === 0 ? 'rgba(138,188,88,0.22)' : 'rgba(76,120,52,0.18)';
    ctx.fillRect(0, y, S, 32);
  }
  for (let i = 0; i < 2400; i++) {
    const v = Math.floor(rng() * 28);
    ctx.fillStyle = `rgba(${88 + v},${136 + v},${58 + v},0.38)`;
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }
  return finishTex(c);
}

function makeSolarPanelTex() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  // Deep navy monocrystalline silicon
  ctx.fillStyle = '#0d2248'; ctx.fillRect(0, 0, S, S);
  // Subtle cell sheen gradient
  const grad = ctx.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, 'rgba(62,126,214,0.22)');
  grad.addColorStop(0.5, 'rgba(14,34,74,0.0)');
  grad.addColorStop(1, 'rgba(84,154,238,0.18)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, S, S);
  // Fine horizontal silver cell busbars
  ctx.fillStyle = 'rgba(182,208,238,0.34)';
  for (let y = 0; y < S; y += 8) ctx.fillRect(0, y, S, 1);
  // Module frame grid (4 x 2 panels per tile)
  ctx.strokeStyle = '#cbd4dc'; ctx.lineWidth = 4;
  for (let x = 0; x <= S; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke();
  }
  for (let y = 0; y <= S; y += 128) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
  }
  return finishTex(c);
}

function makeStrawBaleTex(seed = 5104) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#d4b252'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const v = Math.floor(rng() * 44);
    ctx.fillStyle = `rgba(${192 + v},${154 + Math.floor(v * 0.8)},${64 + Math.floor(v * 0.4)},0.58)`;
    ctx.fillRect(rng() * S, rng() * S, 8 + rng() * 14, 1.5);
  }
  // Twine rings
  ctx.fillStyle = 'rgba(110,82,36,0.55)';
  ctx.fillRect(0, 32, S, 2); ctx.fillRect(0, 94, S, 2);
  return finishTex(c);
}

function makeTalusEarthTex(seed = 5105) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#5a4d34'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 1200; i++) {
    const mossy = rng() > 0.52;
    ctx.fillStyle = mossy
      ? `rgba(${68 + Math.floor(rng() * 32)},${88 + Math.floor(rng() * 36)},${42 + Math.floor(rng() * 20)},0.48)`
      : `rgba(${78 + Math.floor(rng() * 28)},${64 + Math.floor(rng() * 24)},${40 + Math.floor(rng() * 18)},0.48)`;
    ctx.fillRect(rng() * S, rng() * S, 2 + rng() * 4, 2 + rng() * 3);
  }
  return finishTex(c);
}

function makeStopSignTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = 64 + Math.cos(a) * 58, y = 64 + Math.sin(a) * 58;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('STOP', 64, 67);
  return finishTex(c, false);
}

function makeHamletSignTex(label) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8f6ee'; ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 5; ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label.slice(0, 19), 128, 34);
  return finishTex(c, false);
}

function makeTobaccoPlantTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const leaves = [
    [64, 114, 34, 62, 16, 48, -0.55],
    [64, 114, 94, 62, 16, 48, 0.55],
    [64, 102, 46, 42, 18, 44, -0.35],
    [64, 102, 82, 42, 18, 44, 0.35],
    [64, 92, 64, 34, 17, 36, 0.0],
  ];
  for (const [, , lx, ly, rx, ry, rot] of leaves) {
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
    ctx.fillStyle = '#3b9b42';
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(154,224,104,0.42)';
    ctx.beginPath(); ctx.ellipse(-2, -6, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#2d682f'; ctx.fillRect(60, 74, 8, 54);
  return finishTex(c, false);
}

function makeMaizePlantTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = '#3b5c22'; ctx.fillRect(61, 14, 6, 114);
  for (let i = 0; i < 6; i++) {
    const y = 32 + i * 16;
    const side = i % 2 === 0 ? -1 : 1;
    ctx.strokeStyle = i < 2 ? '#597f2e' : '#3d6b26';
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(64, y); ctx.quadraticCurveTo(64 + side * 26, y - 10, 64 + side * 44, y + 14); ctx.stroke();
  }
  // Golden tassel top
  ctx.fillStyle = '#c4a644'; ctx.fillRect(58, 6, 12, 14);
  return finishTex(c, false);
}

function makeSunflowerPlantTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = '#3d6928'; ctx.fillRect(60, 38, 8, 90);
  // Broad leaves
  ctx.fillStyle = '#487e2e';
  ctx.beginPath(); ctx.ellipse(42, 82, 20, 12, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(86, 72, 20, 12, 0.4, 0, Math.PI * 2); ctx.fill();
  // Golden flower head
  ctx.fillStyle = '#f4c424';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath(); ctx.ellipse(64 + Math.cos(a) * 16, 30 + Math.sin(a) * 16, 8, 4.5, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#4a3118';
  ctx.beginPath(); ctx.arc(64, 30, 11, 0, Math.PI * 2); ctx.fill();
  return finishTex(c, false);
}

function makeCrossPlaneGeo(w, h) {
  const g1 = new THREE.PlaneGeometry(w, h); g1.translate(0, h * 0.5, 0);
  const g2 = new THREE.PlaneGeometry(w, h); g2.rotateY(Math.PI * 0.5); g2.translate(0, h * 0.5, 0);
  return mergeGeos([g1, g2]);
}

function clearGroup(grp) {
  while (grp.children.length) {
    const c = grp.children.pop();
    if (c.geometry) c.geometry.dispose();
    if (c.material && c.material.userData?.disposable) {
      if (c.material.map) c.material.map.dispose();
      c.material.dispose();
    }
  }
}

function makeCheminCreuxTex(seed = 5201) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  // Dark damp woodland earth with mossy shoulders & subtle historic cart-track ruts
  ctx.fillStyle = '#5a4a37'; ctx.fillRect(0, 0, S, S);
  const gEdge = ctx.createLinearGradient(0, 0, 0, S);
  gEdge.addColorStop(0.0, 'rgba(66,86,44,0.85)');
  gEdge.addColorStop(0.20, 'rgba(66,86,44,0.18)');
  gEdge.addColorStop(0.80, 'rgba(66,86,44,0.18)');
  gEdge.addColorStop(1.0, 'rgba(66,86,44,0.85)');
  ctx.fillStyle = gEdge; ctx.fillRect(0, 0, S, S);
  // Subtle wheel ruts
  ctx.fillStyle = 'rgba(42,34,24,0.42)';
  ctx.fillRect(0, 68, S, 36);
  ctx.fillRect(0, 152, S, 36);
  // Damp earth grains + fallen autumn leaves
  for (let i = 0; i < 2200; i++) {
    const v = Math.floor(rng() * 34);
    ctx.fillStyle = `rgba(${78 + v},${64 + v},${44 + v},0.42)`;
    ctx.fillRect(rng() * S, rng() * S, 2 + rng() * 3, 2);
  }
  for (let i = 0; i < 280; i++) {
    ctx.fillStyle = rng() > 0.45 ? 'rgba(138,94,46,0.52)' : 'rgba(108,76,38,0.48)';
    ctx.beginPath(); ctx.ellipse(rng() * S, rng() * S, 2.5 + rng() * 2.5, 1.5, rng() * Math.PI, 0, Math.PI * 2); ctx.fill();
  }
  return finishTex(c);
}

function makeSentierAncienTex(seed = 5202) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  // Weathered mossy-grass & pale clay twin-track historic rural footpath
  ctx.fillStyle = '#757853'; ctx.fillRect(0, 0, S, S);
  // Pale weathered clay twin tracks
  ctx.fillStyle = 'rgba(166,154,126,0.58)';
  ctx.fillRect(0, 56, S, 48);
  ctx.fillRect(0, 152, S, 48);
  // Subtle grassy center strip
  ctx.fillStyle = 'rgba(92,114,58,0.55)';
  ctx.fillRect(0, 108, S, 40);
  for (let i = 0; i < 2000; i++) {
    const v = Math.floor(rng() * 36);
    ctx.fillStyle = `rgba(${110 + v},${106 + v},${78 + v},0.36)`;
    ctx.fillRect(rng() * S, rng() * S, 2 + rng() * 3, 2);
  }
  return finishTex(c);
}

function makeBocageHedgeTex(seed = 5301) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  // Dense Mayenne hawthorn/blackthorn/oak foliage with deep interior shadows & sunlit leaf tips
  ctx.fillStyle = '#2d471e'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) {
    const lum = rng();
    if (lum > 0.72) ctx.fillStyle = `rgba(${86 + Math.floor(rng() * 30)},${126 + Math.floor(rng() * 34)},${46 + Math.floor(rng() * 18)},0.82)`;
    else if (lum > 0.30) ctx.fillStyle = `rgba(${54 + Math.floor(rng() * 24)},${88 + Math.floor(rng() * 26)},${32 + Math.floor(rng() * 14)},0.86)`;
    else ctx.fillStyle = `rgba(${28 + Math.floor(rng() * 16)},${48 + Math.floor(rng() * 18)},${18 + Math.floor(rng() * 10)},0.88)`;
    ctx.beginPath();
    ctx.ellipse(rng() * S, rng() * S, 4 + rng() * 8, 3 + rng() * 6, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return finishTex(c);
}

function makeFosseTex(seed = 5302) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  // Cross-sectional roadside drainage ditch texture (v=0..1 across width):
  // grassy shoulder edges -> dark shaded earth banks -> deep muddy-olive recessed bottom channel!
  const g = ctx.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0.00, '#5d7c3e');
  g.addColorStop(0.18, '#4a6230');
  g.addColorStop(0.32, '#413524');
  g.addColorStop(0.50, '#2a2216');
  g.addColorStop(0.68, '#413524');
  g.addColorStop(0.82, '#4a6230');
  g.addColorStop(1.00, '#5d7c3e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  // Subtle damp earth pebbles, grass tufts & recessed shadow grain
  for (let i = 0; i < 2400; i++) {
    const y = rng() * S;
    const isEdge = y < S * 0.22 || y > S * 0.78;
    const v = Math.floor(rng() * 28);
    ctx.fillStyle = isEdge
      ? `rgba(${78 + v},${110 + v},${48 + Math.floor(v * 0.6)},0.45)`
      : `rgba(${46 + v},${38 + v},${26 + Math.floor(v * 0.6)},0.45)`;
    ctx.fillRect(rng() * S, y, 2 + rng() * 4, 2);
  }
  // Faint dark center water/mud streak
  ctx.fillStyle = 'rgba(20,26,22,0.45)';
  ctx.fillRect(0, S * 0.46, S, S * 0.08);
  return finishTex(c);
}

function buildFosseProfileGeo(pts, width, heightFn, uvScale = 0.22) {
  if (!pts || pts.length < 2) return null;
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const L = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(L / 6.0));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  dense.push(pts[pts.length - 1]);
  if (dense.length < 2) return null;

  // 5-vertex cross-section (relative to terrain heightFn):
  // outer grassy lip -> raised bank lip -> recessed muddy center -> inner bank lip -> outer grassy lip
  const prof = [
    [-0.78, 0.03, 0.00],
    [-0.46, 0.17, 0.22],
    [ 0.00, 0.02, 0.50],
    [ 0.46, 0.17, 0.78],
    [ 0.78, 0.03, 1.00],
  ];
  const np = prof.length;
  const pos = [];
  const uvs = [];
  const idx = [];
  let accum = 0;

  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) accum += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let tx = next[0] - prev[0], tz = next[1] - prev[1];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    const nx = -tz, nz = tx;

    for (let k = 0; k < np; k++) {
      const [wf, yf, vf] = prof[k];
      const wx = x + nx * width * wf;
      const wz = z + nz * width * wf;
      pos.push(wx, heightFn(wx, wz) + yf, wz);
      uvs.push(accum * uvScale, vf);
    }
    if (i < dense.length - 1) {
      for (let k = 0; k < np - 1; k++) {
        const a = i * np + k, b = a + 1, c = a + np, d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildRibbonGeo(pts, width, heightFn, yOff, uvScale = 0.14) {
  if (!pts || pts.length < 2) return null;
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const L = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(L / 6.0));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  dense.push(pts[pts.length - 1]);
  if (dense.length < 2) return null;

  const pos = [];
  const uvs = [];
  const idx = [];
  let accum = 0;
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) accum += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let tx = next[0] - prev[0], tz = next[1] - prev[1];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    const nx = -tz * (width * 0.5), nz = tx * (width * 0.5);
    const lx = x - nx, lz = z - nz, rx = x + nx, rz = z + nz;
    pos.push(lx, heightFn(lx, lz) + yOff, lz, rx, heightFn(rx, rz) + yOff, rz);
    uvs.push(accum * uvScale, 0, accum * uvScale, 1);
    if (i < dense.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export async function loadAndBuildLayer3Outdoor(layer3Group, getTerrainHeight) {
  const [data, histData, hfData] = await Promise.all([
    fetch('./data/layer3_outdoor_1km.json?v=3d13').then(r => (r.ok ? r.json() : null)).catch(() => null),
    fetch('./data/layer3_historic_paths_1km.json?v=3d19').then(r => (r.ok ? r.json() : null)).catch(() => null),
    fetch('./data/layer3_hedges_fosses_1km.json?v=3d19').then(r => (r.ok ? r.json() : null)).catch(() => null),
  ]);
  if (!data && !histData && !hfData) {
    return {
      meta: null,
      refreshHeights() {},
      setSubLayerVisibility() {},
      setYardsHiddenByL5() {},
      setGroundSurfacesHiddenByOpaqueRef() {},
      updateLOD() {},
    };
  }

  const utilitiesGroup = new THREE.Group(); utilitiesGroup.name = 'Layer3_Utilities_Heritage';
  const bocageGroup = new THREE.Group(); bocageGroup.name = 'Layer3_Bocage_Boundaries';
  const yardsGroup = new THREE.Group(); yardsGroup.name = 'Layer3_Generic_Yards';
  const farmPropsGroup = new THREE.Group(); farmPropsGroup.name = 'Layer3_Yards_Props_Solar';
  const crops3dGroup = new THREE.Group(); crops3dGroup.name = 'Layer3_Crops_3D_LOD';
  const historicPathsGroup = new THREE.Group(); historicPathsGroup.name = 'Layer3_Historic_Paths';
  const lidarVegGroup = new THREE.Group(); lidarVegGroup.name = 'Layer3_LiDAR_Hedges_Trees';
  const fossesGroup = new THREE.Group(); fossesGroup.name = 'Layer3_Fosses';
  historicPathsGroup.renderOrder = 3;
  fossesGroup.renderOrder = 3;
  yardsGroup.renderOrder = 1;
  crops3dGroup.visible = false; // Auto-enabled by updateLOD when zoomed < 340 m
  layer3Group.add(utilitiesGroup, bocageGroup, yardsGroup, farmPropsGroup, crops3dGroup, historicPathsGroup, lidarVegGroup, fossesGroup);

  let crops3dUserEnabled = true;
  let crops3dHiddenByL6 = false;
  function syncCrops3dVis(dist) {
    if (!crops3dUserEnabled || crops3dHiddenByL6) {
      crops3dGroup.visible = false;
      return;
    }
    if (typeof dist === 'number') crops3dGroup.visible = dist < 340.0;
  }
  let propsUserVisible = true;
  let histUserVisible = true;
  let fossesUserVisible = true;
  let yardsHiddenByL5 = false;
  let groundHiddenByOpaqueRef = false;
  function syncGroundVis() {
    yardsGroup.visible = propsUserVisible && !yardsHiddenByL5 && !groundHiddenByOpaqueRef;
    historicPathsGroup.visible = histUserVisible && !groundHiddenByOpaqueRef;
    fossesGroup.visible = fossesUserVisible && !groundHiddenByOpaqueRef;
  }

  // Shared procedural materials
  const mats = {
    concretePole: new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.85, metalness: 0.08 }),
    woodPole: new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.92 }),
    galvSteel: new THREE.MeshStandardMaterial({ color: 0xb2bcc2, roughness: 0.36, metalness: 0.68 }),
    wireBlack: new THREE.LineBasicMaterial({ color: 0x1a1e22, transparent: true, opacity: 0.82 }),
    wireFence: new THREE.LineBasicMaterial({ color: 0x808b92, transparent: true, opacity: 0.65 }),
    transfWall: new THREE.MeshStandardMaterial({ color: 0xd0cec4, roughness: 0.88 }),
    transfDoor: new THREE.MeshStandardMaterial({ color: 0x3f5f4e, roughness: 0.60, metalness: 0.25 }),
    warnYellow: new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
    limestone: new THREE.MeshStandardMaterial({ color: 0xcbc2b0, roughness: 0.90 }),
    cabinWood: new THREE.MeshStandardMaterial({ color: 0x8f6b48, roughness: 0.88 }),
    cabinRoof: new THREE.MeshStandardMaterial({ color: 0x454d54, roughness: 0.82 }),
    gravelYard: new THREE.MeshStandardMaterial({ map: makeGravelYardTex(), roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    concreteApron: new THREE.MeshStandardMaterial({ map: makeConcreteApronTex(), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    gardenLawn: new THREE.MeshStandardMaterial({ map: makeGardenLawnTex(), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    solarPV: new THREE.MeshStandardMaterial({ map: makeSolarPanelTex(), roughness: 0.22, metalness: 0.45, side: THREE.DoubleSide }),
    strawBale: new THREE.MeshStandardMaterial({ map: makeStrawBaleTex(), roughness: 0.94 }),
    talusEarth: new THREE.MeshStandardMaterial({ map: makeTalusEarthTex(), roughness: 0.96 }),
    troughWater: new THREE.MeshStandardMaterial({ color: 0x1d5f88, roughness: 0.18, metalness: 0.15 }),
    orchardLeaf: new THREE.MeshStandardMaterial({ color: 0x4d8a32, roughness: 0.90 }),
    borneWhite: new THREE.MeshStandardMaterial({ color: 0xf2f2ec, roughness: 0.72 }),
    borneYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.68 }),
    stopWhiteBar: new THREE.MeshBasicMaterial({ color: 0xf5f5ef, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5 }),
    stopSignFace: new THREE.MeshBasicMaterial({ map: makeStopSignTex(), side: THREE.DoubleSide }),
    tobaccoMat: new THREE.MeshStandardMaterial({ map: makeTobaccoPlantTex(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 }),
    maizeMat: new THREE.MeshStandardMaterial({ map: makeMaizePlantTex(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.88 }),
    sunflowerMat: new THREE.MeshStandardMaterial({ map: makeSunflowerPlantTex(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 }),
    cheminCreuxMat: new THREE.MeshStandardMaterial({ map: makeCheminCreuxTex(), roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    sentierAncienMat: new THREE.MeshStandardMaterial({ map: makeSentierAncienTex(), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    bocageHedgeMat: new THREE.MeshStandardMaterial({ map: makeBocageHedgeTex(), roughness: 0.92, metalness: 0.0 }),
    lidarTreeBroadMat: new THREE.MeshStandardMaterial({ map: makeBocageHedgeTex(5311), roughness: 0.90, metalness: 0.0 }),
    lidarTreeConifMat: new THREE.MeshStandardMaterial({ color: 0x365432, roughness: 0.92, metalness: 0.0 }),
    fosseMat: new THREE.MeshStandardMaterial({ map: makeFosseTex(), roughness: 0.96, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };

  function addMerged(parent, geoms, mat, castShadow = true) {
    const mg = mergeGeos(geoms);
    if (!mg) return null;
    const m = new THREE.Mesh(mg, mat);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function buildUtilities(heightFn) {
    clearGroup(utilitiesGroup);
    const concPoles = [], woodPoles = [], steelGeos = [], cablePos = [];
    const transfWalls = [], transfDoors = [], warnGeos = [], stoneGeos = [];
    const cabinWalls = [], cabinRoofs = [], borneWhiteGeos = [], borneYelGeos = [], stopBarGeos = [];

    // 1. Overhead power lines (HV concrete twin-pole + LV wooden pole) with sagging catenary wires
    for (const pl of (data.power_lines || [])) {
      const isHV = pl.tier === 'hv';
      const poles = pl.poles || [];
      const poleH = isHV ? 12.5 : 8.2;
      const armW = isHV ? 3.8 : 1.5;
      const sag = isHV ? 1.25 : 0.55;
      const wireOffsets = isHV ? [-1.7, 0.0, 1.7] : [-0.65, 0.65];

      for (let i = 0; i < poles.length; i++) {
        const [px, pz] = poles[i];
        const gy = heightFn(px, pz);
        const pNext = poles[Math.min(poles.length - 1, i + 1)];
        const pPrev = poles[Math.max(0, i - 1)];
        const yaw = Math.atan2(pNext[1] - pPrev[1], pNext[0] - pPrev[0]);

        if (isHV) {
          for (const s of [-0.65, 0.65]) {
            const c = new THREE.CylinderGeometry(0.18, 0.28, poleH + 1.0, 6);
            c.translate(0, gy + (poleH - 1.0) * 0.5, s);
            xformGeo(c, px, pz, yaw); concPoles.push(c);
          }
          const arm = new THREE.BoxGeometry(0.24, 0.26, armW);
          arm.translate(0, gy + poleH - 0.8, 0);
          xformGeo(arm, px, pz, yaw); steelGeos.push(arm);
        } else {
          const wp = new THREE.CylinderGeometry(0.12, 0.17, poleH + 0.8, 6);
          wp.translate(px, gy + (poleH - 0.8) * 0.5, pz);
          woodPoles.push(wp);
          const arm = new THREE.BoxGeometry(0.16, 0.16, armW);
          arm.translate(0, gy + poleH - 0.5, 0);
          xformGeo(arm, px, pz, yaw); steelGeos.push(arm);
        }

        if (i < poles.length - 1) {
          const [qx, qz] = poles[i + 1];
          const gq = heightFn(qx, qz);
          const nx = -Math.sin(yaw), nz = Math.cos(yaw);
          const segs = 6;
          for (const wo of wireOffsets) {
            for (let k = 0; k < segs; k++) {
              const t0 = k / segs, t1 = (k + 1) / segs;
              const s0 = 4.0 * sag * t0 * (1 - t0);
              const s1 = 4.0 * sag * t1 * (1 - t1);
              cablePos.push(
                px + (qx - px) * t0 + nx * wo, gy + (gq - gy) * t0 + poleH - (isHV ? 0.8 : 0.5) - s0, pz + (qz - pz) * t0 + nz * wo,
                px + (qx - px) * t1 + nx * wo, gy + (gq - gy) * t1 + poleH - (isHV ? 0.8 : 0.5) - s1, pz + (qz - pz) * t1 + nz * wo,
              );
            }
          }
        }
      }
    }

    // 2. Electrical transformer cabins (IGN Transformateur)
    for (const tr of (data.transformers || [])) {
      const gy = heightFn(tr.x, tr.z);
      const box = new THREE.BoxGeometry(3.4, 2.8, 2.8);
      box.translate(0, gy + 1.1, 0); xformGeo(box, tr.x, tr.z, tr.yaw); transfWalls.push(box);
      const cap = new THREE.BoxGeometry(3.8, 0.25, 3.2);
      cap.translate(0, gy + 2.55, 0); xformGeo(cap, tr.x, tr.z, tr.yaw); concPoles.push(cap);
      const door = new THREE.BoxGeometry(1.5, 2.0, 0.14);
      door.translate(0, gy + 0.8, 1.41); xformGeo(door, tr.x, tr.z, tr.yaw); transfDoors.push(door);
      const warn = new THREE.BoxGeometry(0.32, 0.32, 0.06);
      warn.translate(0, gy + 1.35, 1.50); xformGeo(warn, tr.x, tr.z, tr.yaw); warnGeos.push(warn);
    }

    // 3. Wayside stone crosses (Calvaires / Croix)
    for (const cv of (data.calvaires || [])) {
      const gy = heightFn(cv.x, cv.z);
      const p1 = new THREE.BoxGeometry(1.4, 0.45, 1.4); p1.translate(cv.x, gy + 0.15, cv.z); stoneGeos.push(p1);
      const p2 = new THREE.BoxGeometry(0.95, 0.55, 0.95); p2.translate(cv.x, gy + 0.62, cv.z); stoneGeos.push(p2);
      const shaft = new THREE.BoxGeometry(0.24, 2.1, 0.24); shaft.translate(0, gy + 1.9, 0); xformGeo(shaft, cv.x, cv.z, cv.yaw); stoneGeos.push(shaft);
      const bar = new THREE.BoxGeometry(1.05, 0.22, 0.22); bar.translate(0, gy + 2.55, 0); xformGeo(bar, cv.x, cv.z, cv.yaw); stoneGeos.push(bar);
    }

    // 4. Stone ruins (IGN Ruines)
    for (const seg of (data.ruins || [])) {
      for (let i = 0; i < seg.length - 1; i++) {
        const [x0, z0] = seg[i], [x1, z1] = seg[i + 1];
        const L = Math.hypot(x1 - x0, z1 - z0);
        if (L < 0.8) continue;
        const h = 1.0 + ((i * 7) % 5) * 0.22;
        const my = 0.5 * (heightFn(x0, z0) + heightFn(x1, z1));
        const wg = new THREE.BoxGeometry(L + 0.2, h, 0.55);
        wg.translate(0, my + h * 0.35, 0);
        xformGeo(wg, 0.5 * (x0 + x1), 0.5 * (z0 + z1), Math.atan2(z1 - z0, x1 - x0));
        stoneGeos.push(wg);
      }
    }

    // 5. Pumping Station
    if (data.pumping_station) {
      const ps = data.pumping_station;
      const gy = heightFn(ps.x, ps.z);
      const b = new THREE.BoxGeometry(3.8, 2.5, 3.0);
      b.translate(0, gy + 1.0, 0); xformGeo(b, ps.x, ps.z, ps.yaw); transfWalls.push(b);
      const r = new THREE.BoxGeometry(4.1, 0.22, 3.3);
      r.translate(0, gy + 2.3, 0); xformGeo(r, ps.x, ps.z, ps.yaw); concPoles.push(r);
      const vent = new THREE.CylinderGeometry(0.18, 0.18, 0.9, 8);
      vent.translate(1.1, gy + 2.75, 0); xformGeo(vent, ps.x, ps.z, ps.yaw); steelGeos.push(vent);
    }

    // 6. Village Vacances et Pêche lakeside wooden cabins
    if (data.holiday_park && data.holiday_park.cabins) {
      for (const cb of data.holiday_park.cabins) {
        const gy = heightFn(cb.x, cb.z);
        const w = new THREE.BoxGeometry(5.6, 2.5, 4.0);
        w.translate(0, gy + 1.05, 0); xformGeo(w, cb.x, cb.z, cb.yaw); cabinWalls.push(w);
        const roof = new THREE.ConeGeometry(3.8, 1.35, 4);
        roof.rotateY(Math.PI * 0.25); roof.scale(1.12, 1, 0.85);
        roof.translate(0, gy + 2.95, 0); xformGeo(roof, cb.x, cb.z, cb.yaw); cabinRoofs.push(roof);
      }
    }

    // 7. D 962 junction islands
    for (const ji of (data.junction_islands || [])) {
      const gy = heightFn(ji.x, ji.z);
      const isl = new THREE.CylinderGeometry(2.6, 2.9, 0.34, 14);
      isl.scale(1.4, 1, 0.75); isl.translate(0, gy + 0.22, 0); xformGeo(isl, ji.x, ji.z, ji.yaw); concPoles.push(isl);
      const post = new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6);
      post.translate(ji.x, gy + 1.05, ji.z); steelGeos.push(post);
    }

    // 8. Exact OSM STOP signs + white stop bar
    for (const st of (data.stop_signs || [])) {
      const gy = heightFn(st.x, st.z);
      const post = new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6);
      post.translate(st.x, gy + 1.15, st.z); steelGeos.push(post);
      const oct = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), mats.stopSignFace);
      oct.position.set(st.x, gy + 2.35, st.z);
      oct.rotation.y = -st.yaw + Math.PI * 0.5;
      utilitiesGroup.add(oct);
      const by = heightFn(st.bx, st.bz) + 0.39;
      const bar = new THREE.PlaneGeometry(0.42, 3.6);
      bar.rotateX(-Math.PI * 0.5); bar.translate(0, by, 0); xformGeo(bar, st.bx, st.bz, st.yaw); stopBarGeos.push(bar);
    }

    // 9. Lieu-dit directional signposts
    for (const ds of (data.direction_signs || [])) {
      const gy = heightFn(ds.x, ds.z);
      const post = new THREE.CylinderGeometry(0.05, 0.05, 2.35, 6);
      post.translate(ds.x, gy + 1.15, ds.z); steelGeos.push(post);
      const tex = makeHamletSignTex(ds.name || '');
      const sMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
      sMat.userData = { disposable: true };
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.42), sMat);
      plate.position.set(ds.x, gy + 2.25, ds.z);
      plate.rotation.y = -ds.yaw + Math.PI * 0.5;
      utilitiesGroup.add(plate);
    }

    // 10. D 962 white-and-yellow kilometer markers (bornes)
    for (const br of (data.bornes || [])) {
      const gy = heightFn(br.x, br.z);
      const b1 = new THREE.BoxGeometry(0.46, 0.58, 0.30); b1.translate(0, gy + 0.25, 0); xformGeo(b1, br.x, br.z, br.yaw); borneWhiteGeos.push(b1);
      const b2 = new THREE.BoxGeometry(0.46, 0.22, 0.30); b2.translate(0, gy + 0.65, 0); xformGeo(b2, br.x, br.z, br.yaw); borneYelGeos.push(b2);
    }

    addMerged(utilitiesGroup, concPoles, mats.concretePole);
    addMerged(utilitiesGroup, woodPoles, mats.woodPole);
    addMerged(utilitiesGroup, steelGeos, mats.galvSteel);
    addMerged(utilitiesGroup, transfWalls, mats.transfWall);
    addMerged(utilitiesGroup, transfDoors, mats.transfDoor);
    addMerged(utilitiesGroup, warnGeos, mats.warnYellow, false);
    addMerged(utilitiesGroup, stoneGeos, mats.limestone);
    addMerged(utilitiesGroup, cabinWalls, mats.cabinWood);
    addMerged(utilitiesGroup, cabinRoofs, mats.cabinRoof);
    addMerged(utilitiesGroup, borneWhiteGeos, mats.borneWhite);
    addMerged(utilitiesGroup, borneYelGeos, mats.borneYellow);
    addMerged(utilitiesGroup, stopBarGeos, mats.stopWhiteBar, false);

    if (cablePos.length) {
      const cg = new THREE.BufferGeometry();
      cg.setAttribute('position', new THREE.Float32BufferAttribute(cablePos, 3));
      utilitiesGroup.add(new THREE.LineSegments(cg, mats.wireBlack));
    }
  }

  function buildBocage(heightFn) {
    clearGroup(bocageGroup);
    const talusGeos = [], fencePostGeos = [], fenceWirePos = [], gateSteelGeos = [], stoneWallGeos = [];

    // 1. Raised mossy-earth embankments (talus) under all IGN hedgerows
    for (const seg of (data.talus || [])) {
      for (let i = 0; i < seg.length - 1; i++) {
        const [x0, z0] = seg[i], [x1, z1] = seg[i + 1];
        const L = Math.hypot(x1 - x0, z1 - z0);
        if (L < 1.5) continue;
        const yaw = Math.atan2(z1 - z0, x1 - x0);
        const mx = 0.5 * (x0 + x1), mz = 0.5 * (z0 + z1);
        const my = 0.5 * (heightFn(x0, z0) + heightFn(x1, z1));
        const g = new THREE.BoxGeometry(L + 0.5, 0.78, 1.9);
        g.translate(0, my + 0.14, 0);
        xformGeo(g, mx, mz, yaw);
        talusGeos.push(g);
      }
    }

    // 2. Wooden post-and-wire pasture fences
    for (const seg of (data.fences || [])) {
      for (let i = 0; i < seg.length - 1; i++) {
        const [x0, z0] = seg[i], [x1, z1] = seg[i + 1];
        const L = Math.hypot(x1 - x0, z1 - z0);
        if (L < 2.0) continue;
        const nP = Math.max(2, Math.floor(L / 6.5) + 1);
        for (let k = 0; k < nP; k++) {
          const t = k / (nP - 1);
          const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
          const py = heightFn(px, pz);
          const post = new THREE.CylinderGeometry(0.06, 0.075, 1.25, 5);
          post.translate(px, py + 0.58, pz);
          fencePostGeos.push(post);
        }
        const y0 = heightFn(x0, z0), y1 = heightFn(x1, z1);
        for (const wh of [0.55, 0.96]) {
          fenceWirePos.push(x0, y0 + wh, z0, x1, y1 + wh, z1);
        }
      }
    }

    // 3. Galvanized 5-bar tubular metal field gates (4.2 m wide)
    for (const gt of (data.gates || [])) {
      const gy = heightFn(gt.x, gt.z);
      for (const sx of [-2.15, 2.15]) {
        const gp = new THREE.CylinderGeometry(0.09, 0.09, 1.45, 6);
        gp.translate(sx, gy + 0.68, 0); xformGeo(gp, gt.x, gt.z, gt.yaw); gateSteelGeos.push(gp);
      }
      for (let bh = 0; bh < 5; bh++) {
        const rail = new THREE.BoxGeometry(4.25, 0.055, 0.055);
        rail.translate(0, gy + 0.30 + bh * 0.22, 0); xformGeo(rail, gt.x, gt.z, gt.yaw); gateSteelGeos.push(rail);
      }
      const brace = new THREE.BoxGeometry(0.055, 0.96, 0.055);
      brace.translate(0, gy + 0.74, 0); xformGeo(brace, gt.x, gt.z, gt.yaw); gateSteelGeos.push(brace);
    }

    // 4. Low Mayenne limestone courtyard walls & entrance pillars
    for (const seg of (data.stone_walls || [])) {
      const [[x0, z0], [x1, z1]] = seg;
      const L = Math.hypot(x1 - x0, z1 - z0);
      const yaw = Math.atan2(z1 - z0, x1 - x0);
      const my = 0.5 * (heightFn(x0, z0) + heightFn(x1, z1));
      const w = new THREE.BoxGeometry(L, 1.15, 0.44);
      w.translate(0, my + 0.48, 0); xformGeo(w, 0.5 * (x0 + x1), 0.5 * (z0 + z1), yaw); stoneWallGeos.push(w);
      for (const [px, pz] of [[x0, z0], [x1, z1]]) {
        const py = heightFn(px, pz);
        const pil = new THREE.BoxGeometry(0.68, 1.55, 0.68);
        pil.translate(px, py + 0.68, pz); stoneWallGeos.push(pil);
      }
    }

    addMerged(bocageGroup, talusGeos, mats.talusEarth, false);
    addMerged(bocageGroup, fencePostGeos, mats.woodPole, false);
    addMerged(bocageGroup, gateSteelGeos, mats.galvSteel);
    addMerged(bocageGroup, stoneWallGeos, mats.limestone);
    if (fenceWirePos.length) {
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(fenceWirePos, 3));
      bocageGroup.add(new THREE.LineSegments(wg, mats.wireFence));
    }
  }

  function buildFarmProps(heightFn) {
    clearGroup(yardsGroup);
    clearGroup(farmPropsGroup);
    const gravelGeos = [], concGeos = [], gardenGeos = [];
    const baleGeos = [], troughSteel = [], troughWater = [];
    const orchTrunk = [], orchLeaf = [], solarGeos = [], solarFrames = [];

    // 1. Automated gravel courtyards, concrete farm aprons & manicured gardens (+0.065m)
    for (const y of (data.yards || [])) {
      const v = y.v, t = y.t;
      if (!v || !t || t.length < 3) continue;
      const triCnt = Math.floor(t.length / 3);
      const pos = new Float32Array(triCnt * 9);
      const uvs = new Float32Array(triCnt * 6);
      let pOff = 0, uOff = 0;
      for (let i = 0; i < t.length; i += 3) {
        const ia = t[i], ib = t[i + 1], ic = t[i + 2];
        const ax = v[ia * 2], az = v[ia * 2 + 1], ay = heightFn(ax, az) + 0.065;
        let bx = v[ib * 2], bz = v[ib * 2 + 1], by = heightFn(bx, bz) + 0.065;
        let cx = v[ic * 2], cz = v[ic * 2 + 1], cy = heightFn(cx, cz) + 0.065;
        if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) < 0) {
          const tx = bx, ty = by, tz = bz; bx = cx; by = cy; bz = cz; cx = tx; cy = ty; cz = tz;
        }
        pos[pOff++] = ax; pos[pOff++] = ay; pos[pOff++] = az;
        pos[pOff++] = bx; pos[pOff++] = by; pos[pOff++] = bz;
        pos[pOff++] = cx; pos[pOff++] = cy; pos[pOff++] = cz;
        uvs[uOff++] = ax * 0.14; uvs[uOff++] = az * 0.14;
        uvs[uOff++] = bx * 0.14; uvs[uOff++] = bz * 0.14;
        uvs[uOff++] = cx * 0.14; uvs[uOff++] = cz * 0.14;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      g.computeVertexNormals();
      if (y.kind === 'concrete') concGeos.push(g);
      else if (y.kind === 'garden') gardenGeos.push(g);
      else gravelGeos.push(g);
    }

    // 2. Round & square golden straw/hay bales
    for (const bl of (data.bales || [])) {
      const gy = heightFn(bl.x, bl.z);
      if (bl.kind === 'round') {
        const g = new THREE.CylinderGeometry(0.72, 0.72, 1.3, 12);
        g.rotateZ(Math.PI * 0.5);
        g.translate(0, gy + 0.72, 0);
        xformGeo(g, bl.x, bl.z, bl.yaw);
        baleGeos.push(g);
      } else {
        const g = new THREE.BoxGeometry(1.9, 0.9, 1.1);
        g.translate(0, gy + 0.45, 0);
        xformGeo(g, bl.x, bl.z, bl.yaw);
        baleGeos.push(g);
      }
    }

    // 3. Galvanized livestock water troughs (abreuvoirs)
    for (const tr of (data.troughs || [])) {
      const gy = heightFn(tr.x, tr.z);
      const body = new THREE.BoxGeometry(2.5, 0.68, 0.92);
      body.translate(0, gy + 0.34, 0); xformGeo(body, tr.x, tr.z, tr.yaw); troughSteel.push(body);
      const wat = new THREE.PlaneGeometry(2.28, 0.72);
      wat.rotateX(-Math.PI * 0.5); wat.translate(0, gy + 0.69, 0); xformGeo(wat, tr.x, tr.z, tr.yaw); troughWater.push(wat);
    }

    // 4. Neat geometric orchard fruit-tree rows
    for (const oc of (data.orchards || [])) {
      const gy = heightFn(oc.x, oc.z);
      const s = oc.s || 1.0;
      const tr = new THREE.CylinderGeometry(0.14 * s, 0.20 * s, 1.7 * s, 6);
      tr.translate(oc.x, gy + 0.8 * s, oc.z); orchTrunk.push(tr);
      const cr = new THREE.IcosahedronGeometry(1.85 * s, 1);
      cr.scale(1.1, 0.85, 1.1); cr.translate(oc.x, gy + 2.65 * s, oc.z); orchLeaf.push(cr);
    }

    // 5. Rooftop Solar PV Panel Arrays flush on detected hangar roofs (incl. Hangar B!)
    for (const sr of (data.solar_roofs || [])) {
      const hl = sr.len * 0.5, hw = sr.wid * 0.5;
      const cy = Math.cos(sr.yaw), sy = Math.sin(sr.yaw);
      const elevs = [];
      for (const [xl, zl] of [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]]) {
        elevs.push(heightFn(sr.cx + xl * cy - zl * sy, sr.cz + xl * sy + zl * cy));
      }
      elevs.sort((a, b) => a - b);
      const medY = elevs[Math.floor(elevs.length / 2)] || 0;
      const yE = medY + sr.eave, yR = medY + sr.ridge;

      if (sr.roof === 'shed') {
        const s = sr.slopeDir >= 0 ? 1 : -1;
        const slopeW = sr.wid * 0.82;
        const pLen = sr.len * 0.88;
        const tilt = Math.atan2(yR - yE, sr.wid);
        const midY = 0.5 * (yE + yR) + 0.14;
        const panel = new THREE.PlaneGeometry(pLen, slopeW);
        // Align panel UV to realistic module grid
        const uvs = panel.attributes.uv;
        for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * (pLen / 5.0), uvs.getY(i) * (slopeW / 3.0));
        panel.rotateX(-Math.PI * 0.5 + s * tilt);
        panel.translate(0, midY, 0);
        xformGeo(panel, sr.cx, sr.cz, sr.yaw);
        solarGeos.push(panel);

        const frame = new THREE.BoxGeometry(pLen + 0.25, 0.08, slopeW + 0.25);
        frame.rotateX(s * tilt);
        frame.translate(0, midY - 0.05, 0);
        xformGeo(frame, sr.cx, sr.cz, sr.yaw);
        solarFrames.push(frame);
      } else {
        // Gable roof: mount PV array on one main slope
        const pLen = sr.len * 0.82;
        const slopeW = hw * 0.78;
        const tilt = Math.atan2(yR - yE, hw);
        const midZ = hw * 0.5;
        const midY = 0.5 * (yE + yR) + 0.14;
        const panel = new THREE.PlaneGeometry(pLen, slopeW);
        panel.rotateX(-Math.PI * 0.5 + tilt);
        panel.translate(0, midY, midZ);
        xformGeo(panel, sr.cx, sr.cz, sr.yaw);
        solarGeos.push(panel);
      }
    }

    addMerged(yardsGroup, gravelGeos, mats.gravelYard, false);
    addMerged(yardsGroup, concGeos, mats.concreteApron, false);
    addMerged(yardsGroup, gardenGeos, mats.gardenLawn, false);
    addMerged(farmPropsGroup, baleGeos, mats.strawBale);
    addMerged(farmPropsGroup, troughSteel, mats.galvSteel);
    addMerged(farmPropsGroup, troughWater, mats.troughWater, false);
    addMerged(farmPropsGroup, orchTrunk, mats.woodPole);
    addMerged(farmPropsGroup, orchLeaf, mats.orchardLeaf);
    addMerged(farmPropsGroup, solarFrames, mats.galvSteel, false);
    addMerged(farmPropsGroup, solarGeos, mats.solarPV, false);
  }

  function buildCrops3D(heightFn) {
    clearGroup(crops3dGroup);
    const byCrop = { tobacco: [], maize: [], sunflower: [] };
    for (const blk of (data.crop_rows_lod || [])) {
      const list = byCrop[blk.crop];
      if (!list) continue;
      for (const [x, z] of (blk.pts || [])) {
        list.push([x, z, blk.yaw || 0]);
      }
    }
    const dummy = new THREE.Object3D();
    const specs = [
      ['tobacco', 1.15, 0.88, mats.tobaccoMat],
      ['maize', 0.85, 2.05, mats.maizeMat],
      ['sunflower', 0.90, 1.65, mats.sunflowerMat],
    ];
    for (const [key, w, h, mat] of specs) {
      const arr = byCrop[key];
      if (!arr.length) continue;
      const geo = makeCrossPlaneGeo(w, h);
      const inst = new THREE.InstancedMesh(geo, mat, arr.length);
      const rng = mulberry32(key.length * 919);
      for (let i = 0; i < arr.length; i++) {
        const [x, z, yaw] = arr[i];
        dummy.position.set(x, heightFn(x, z) + 0.04, z);
        dummy.rotation.set(0, yaw + (rng() - 0.5) * 0.4, 0);
        const s = 0.88 + rng() * 0.24;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.receiveShadow = false;
      inst.castShadow = false;
      crops3dGroup.add(inst);
    }
  }

  function buildHistoricPaths(heightFn) {
    clearGroup(historicPathsGroup);
    const list = (histData && histData.paths) || [];
    if (!list.length) return;
    const creuxGeos = [], ancienGeos = [];
    for (const p of list) {
      const g = buildRibbonGeo(p.pts, p.w || 2.5, heightFn, 0.14, 0.12);
      if (!g) continue;
      if (p.k === 'chemin_creux') creuxGeos.push(g);
      else ancienGeos.push(g);
    }
    addMerged(historicPathsGroup, creuxGeos, mats.cheminCreuxMat, false);
    addMerged(historicPathsGroup, ancienGeos, mats.sentierAncienMat, false);
  }

  function buildLidarVeg(heightFn) {
    clearGroup(lidarVegGroup);
    if (!hfData) return;
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();

    // 1. Missing continuous LiDAR HD hedgerow clumps (1 ultra-fast InstancedMesh draw call!)
    const hedges = hfData.lidar_hedges || [];
    if (hedges.length) {
      const hGeo = new THREE.IcosahedronGeometry(0.55, 1);
      hGeo.translate(0, 0.34, 0);
      const hInst = new THREE.InstancedMesh(hGeo, mats.bocageHedgeMat, hedges.length);
      const rng = mulberry32(6011);
      for (let i = 0; i < hedges.length; i++) {
        const [x, z, h, w, yaw] = hedges[i];
        dummy.position.set(x, heightFn(x, z) - 0.12, z);
        dummy.rotation.set(0, -yaw, 0);
        dummy.scale.set(w * 1.18, h * 0.98, w * 0.86);
        dummy.updateMatrix();
        hInst.setMatrixAt(i, dummy.matrix);
        const shade = 0.84 + rng() * 0.32;
        tmpCol.setRGB(shade * (0.94 + rng() * 0.12), shade, shade * (0.86 + rng() * 0.10));
        hInst.setColorAt(i, tmpCol);
      }
      hInst.instanceMatrix.needsUpdate = true;
      if (hInst.instanceColor) hInst.instanceColor.needsUpdate = true;
      hInst.castShadow = true;
      hInst.receiveShadow = true;
      lidarVegGroup.add(hInst);
    }

    // 2. Missing LiDAR HD tall trees (trunks + broadleaf / conifer crowns)
    const trees = hfData.lidar_trees || [];
    if (trees.length) {
      const broad = [], conif = [];
      for (const tr of trees) {
        if (tr[4] === 1) conif.push(tr);
        else broad.push(tr);
      }
      const trunkGeo = new THREE.CylinderGeometry(0.18, 0.30, 1.0, 6);
      trunkGeo.translate(0, 0.5, 0);
      const tInst = new THREE.InstancedMesh(trunkGeo, mats.woodPole, trees.length);
      for (let i = 0; i < trees.length; i++) {
        const [x, z, h, r, kind] = trees[i];
        const th = h * (kind === 1 ? 0.38 : 0.44);
        dummy.position.set(x, heightFn(x, z) - 0.25, z);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.scale.set(Math.max(0.7, r * 0.22), th + 0.3, Math.max(0.7, r * 0.22));
        dummy.updateMatrix();
        tInst.setMatrixAt(i, dummy.matrix);
      }
      tInst.instanceMatrix.needsUpdate = true;
      tInst.castShadow = true;
      lidarVegGroup.add(tInst);

      if (broad.length) {
        const bGeo = new THREE.IcosahedronGeometry(1.0, 1);
        const bInst = new THREE.InstancedMesh(bGeo, mats.lidarTreeBroadMat, broad.length);
        const rng = mulberry32(6022);
        for (let i = 0; i < broad.length; i++) {
          const [x, z, h, r] = broad[i];
          const ch = h * 0.62;
          dummy.position.set(x, heightFn(x, z) + h * 0.56, z);
          dummy.rotation.set(0, rng() * Math.PI * 2, 0);
          dummy.scale.set(r, ch * 0.56, r * (0.9 + rng() * 0.2));
          dummy.updateMatrix();
          bInst.setMatrixAt(i, dummy.matrix);
          const sh = 0.85 + rng() * 0.30;
          tmpCol.setRGB(sh * (0.92 + rng() * 0.14), sh, sh * (0.85 + rng() * 0.10));
          bInst.setColorAt(i, tmpCol);
        }
        bInst.instanceMatrix.needsUpdate = true;
        if (bInst.instanceColor) bInst.instanceColor.needsUpdate = true;
        bInst.castShadow = true;
        bInst.receiveShadow = true;
        lidarVegGroup.add(bInst);
      }

      if (conif.length) {
        const cGeo = new THREE.ConeGeometry(1.0, 1.0, 7);
        cGeo.translate(0, 0.5, 0);
        const cInst = new THREE.InstancedMesh(cGeo, mats.lidarTreeConifMat, conif.length);
        const rng = mulberry32(6033);
        for (let i = 0; i < conif.length; i++) {
          const [x, z, h, r] = conif[i];
          dummy.position.set(x, heightFn(x, z) + h * 0.24, z);
          dummy.rotation.set(0, rng() * Math.PI * 2, 0);
          dummy.scale.set(r * 0.72, h * 0.76, r * 0.72);
          dummy.updateMatrix();
          cInst.setMatrixAt(i, dummy.matrix);
        }
        cInst.instanceMatrix.needsUpdate = true;
        cInst.castShadow = true;
        cInst.receiveShadow = true;
        lidarVegGroup.add(cInst);
      }
    }
  }

  function buildFosses(heightFn) {
    clearGroup(fossesGroup);
    if (!hfData) return;
    const fGeos = [];
    for (const fs of (hfData.fosses || [])) {
      const g = buildFosseProfileGeo(fs.pts, fs.w || 1.45, heightFn, 0.22);
      if (g) fGeos.push(g);
    }
    addMerged(fossesGroup, fGeos, mats.fosseMat, false);

    // Concrete culvert pipes (buses en béton) + small concrete headwalls at driveways/gates
    const pipeGeos = [];
    for (const cv of (hfData.culverts || [])) {
      const gy = heightFn(cv.x, cv.z);
      const pipe = new THREE.CylinderGeometry(0.28, 0.28, cv.len || 4.8, 10);
      pipe.rotateZ(Math.PI * 0.5);
      pipe.translate(0, gy + 0.16, 0);
      xformGeo(pipe, cv.x, cv.z, cv.yaw);
      pipeGeos.push(pipe);
      for (const s of [-1, 1]) {
        const hw = new THREE.BoxGeometry(0.22, 0.62, 1.35);
        hw.translate(s * ((cv.len || 4.8) * 0.5 - 0.08), gy + 0.22, 0);
        xformGeo(hw, cv.x, cv.z, cv.yaw);
        pipeGeos.push(hw);
      }
    }
    addMerged(fossesGroup, pipeGeos, mats.concretePole, true);
  }

  function rebuildAll(heightFn) {
    if (data) {
      buildUtilities(heightFn);
      buildBocage(heightFn);
      buildFarmProps(heightFn);
      buildCrops3D(heightFn);
    }
    buildHistoricPaths(heightFn);
    buildLidarVeg(heightFn);
    buildFosses(heightFn);
  }

  rebuildAll(getTerrainHeight);

  return {
    meta: { ...(data?.meta || {}), historic_paths: histData?.meta || null, hedges_fosses: hfData?.meta || null },
    refreshHeights: rebuildAll,
    setSubLayerVisibility(key, v) {
      if (key === 'utilities') utilitiesGroup.visible = v;
      else if (key === 'bocage') bocageGroup.visible = v;
      else if (key === 'props') {
        propsUserVisible = v;
        farmPropsGroup.visible = v;
        syncGroundVis();
      } else if (key === 'histpaths') {
        histUserVisible = v;
        syncGroundVis();
      } else if (key === 'lidarveg') lidarVegGroup.visible = v;
      else if (key === 'fosses') {
        fossesUserVisible = v;
        syncGroundVis();
      } else if (key === 'crops3d') {
        crops3dUserEnabled = v;
        if (!v) crops3dGroup.visible = false;
      }
    },
    setCrops3dHiddenByL6(hidden) {
      crops3dHiddenByL6 = Boolean(hidden);
      if (crops3dHiddenByL6) crops3dGroup.visible = false;
    },
    setYardsHiddenByL5(hidden) {
      yardsHiddenByL5 = Boolean(hidden);
      syncGroundVis();
    },
    setGroundSurfacesHiddenByOpaqueRef(hidden) {
      groundHiddenByOpaqueRef = Boolean(hidden);
      syncGroundVis();
    },
    updateLOD(camPos, targetPos) {
      if (!crops3dUserEnabled || crops3dHiddenByL6 || !camPos || !targetPos) {
        crops3dGroup.visible = false;
        return;
      }
      const dist = camPos.distanceTo(targetPos);
      crops3dGroup.visible = dist < 340.0;
    },
  };
}
