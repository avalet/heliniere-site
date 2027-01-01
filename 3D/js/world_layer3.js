import * as THREE from 'three';
import { loadAndBuildLayer3Outdoor } from './world_layer3_outdoor.js?v=3d22';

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

// ==================== 100% REGENERATED PROCEDURAL MAYENNE TEXTURES ====================
function makeSlateRoofTex(seed = 3101) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#384654'; ctx.fillRect(0, 0, 256, 256);
  const rows = 16, cols = 12, rh = 256 / rows, cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = 48 + Math.floor(rng() * 34);
      const blue = shade + 12 + Math.floor(rng() * 10);
      ctx.fillStyle = `rgb(${shade},${shade + 5},${blue})`;
      ctx.fillRect(col * cw + shift + 1, r * rh + 1, cw - 2, rh - 1.5);
      // Subtle overlapping bottom shadow edge
      ctx.fillStyle = 'rgba(14,18,24,0.42)';
      ctx.fillRect(col * cw + shift, (r + 1) * rh - 2, cw, 2);
    }
  }
  // Subtle lichen specks
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = 'rgba(128,142,102,0.18)';
    ctx.beginPath(); ctx.arc(rng() * 256, rng() * 256, 2 + rng() * 4, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makeTerracottaRoofTex(seed = 3102) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#8b422a'; ctx.fillRect(0, 0, 256, 256);
  const rows = 12, cols = 16, rh = 256 / rows, cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const base = Math.floor(rng() * 36);
      ctx.fillStyle = `rgb(${132 + base},${58 + Math.floor(base * 0.5)},${38 + Math.floor(base * 0.35)})`;
      ctx.fillRect(col * cw + 1, r * rh + 1, cw - 2, rh - 2);
      ctx.fillStyle = 'rgba(42,16,10,0.34)';
      ctx.fillRect(col * cw, r * rh, 2, rh);
      ctx.fillRect(col * cw, (r + 1) * rh - 2, cw, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makeMetalRoofTex(seed = 3103) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#9aa3aa'; ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x, 0, 3, 256);
    ctx.fillStyle = 'rgba(38,44,50,0.24)'; ctx.fillRect(x + 4, 0, 3, 256);
  }
  for (let y = 0; y < 256; y += 64) {
    ctx.fillStyle = 'rgba(35,40,45,0.25)'; ctx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(60,66,72,0.08)';
    ctx.fillRect(rng() * 256, rng() * 256, 2, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makeGreenhouseFilmTex(seed = 3104) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#d4e8ee'; ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = 'rgba(92,118,128,0.45)'; ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x + 4, 0, 12, 256);
  }
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, rng() * 256, 256, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function drawShutteredWindow(ctx, x, y, w, h, shutterCol = '#5c7285') {
  // Warm limestone lintel & sill
  ctx.fillStyle = '#d9d0be';
  ctx.fillRect(x - 3, y - 4, w + 6, 4);
  ctx.fillRect(x - 2, y + h, w + 4, 4);
  // Shutters on both sides
  const sw = Math.max(5, Math.floor(w * 0.42));
  ctx.fillStyle = shutterCol;
  ctx.fillRect(x - sw - 1, y, sw, h);
  ctx.fillRect(x + w + 1, y, sw, h);
  ctx.fillStyle = 'rgba(20,25,30,0.22)';
  ctx.fillRect(x - sw - 1, y + h * 0.48, sw, 2);
  ctx.fillRect(x + w + 1, y + h * 0.48, sw, 2);
  // Window frame + dark reflective glass + cross mullions
  ctx.fillStyle = '#f2efe8';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#243548';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = 'rgba(130,175,215,0.28)';
  ctx.fillRect(x + 3, y + 3, (w - 6) * 0.55, (h - 6) * 0.45);
  ctx.fillStyle = '#f2efe8';
  ctx.fillRect(x + w * 0.5 - 1, y, 2, h);
  ctx.fillRect(x, y + h * 0.5 - 1, w, 2);
}

function makeStoneFacadeTex(seed = 3201) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  // Warm Mayenne tuffeau/schist limestone mortar base
  ctx.fillStyle = '#cfc3ab'; ctx.fillRect(0, 0, 256, 256);
  // Stone ashlar courses
  for (let y = 0; y < 256; y += 16) {
    let x = (y % 32 === 0) ? 0 : -16;
    while (x < 256) {
      const bw = 20 + Math.floor(rng() * 22);
      const t = Math.floor(rng() * 32);
      ctx.fillStyle = `rgb(${182 + t},${168 + t},${142 + t})`;
      ctx.fillRect(x + 1, y + 1, bw - 2, 14);
      x += bw;
    }
  }
  // Subtle lower damp plinth
  const gBot = ctx.createLinearGradient(0, 212, 0, 256);
  gBot.addColorStop(0, 'rgba(72,64,50,0)'); gBot.addColorStop(1, 'rgba(72,64,50,0.34)');
  ctx.fillStyle = gBot; ctx.fillRect(0, 212, 256, 44);
  // Two floors of Mayenne shuttered windows + front door
  drawShutteredWindow(ctx, 36, 46, 26, 36, '#586e82');
  drawShutteredWindow(ctx, 115, 46, 26, 36, '#586e82');
  drawShutteredWindow(ctx, 194, 46, 26, 36, '#586e82');
  drawShutteredWindow(ctx, 36, 142, 26, 44, '#586e82');
  drawShutteredWindow(ctx, 194, 142, 26, 44, '#586e82');
  // Timber entrance door
  ctx.fillStyle = '#d9d0be'; ctx.fillRect(110, 152, 36, 104);
  ctx.fillStyle = '#5c3c24'; ctx.fillRect(114, 156, 28, 100);
  ctx.fillStyle = '#243548'; ctx.fillRect(120, 168, 16, 22);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makeCreamFacadeTex(seed = 3202) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#ebe3d3'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 215 + Math.floor(rng() * 32);
    ctx.fillStyle = `rgba(${v},${v - 8},${v - 22},0.35)`;
    ctx.fillRect(rng() * 256, rng() * 256, 3, 3);
  }
  drawShutteredWindow(ctx, 34, 52, 28, 36, '#7a8a78');
  drawShutteredWindow(ctx, 114, 52, 28, 36, '#7a8a78');
  drawShutteredWindow(ctx, 194, 52, 28, 36, '#7a8a78');
  drawShutteredWindow(ctx, 34, 146, 28, 42, '#7a8a78');
  drawShutteredWindow(ctx, 194, 146, 28, 42, '#7a8a78');
  ctx.fillStyle = '#4e5b66'; ctx.fillRect(113, 158, 30, 98);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makeBarnMetalWallTex(seed = 3203) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  // Upper corrugated steel cladding
  ctx.fillStyle = '#c4c9cc'; ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x, 0, 2, 168);
    ctx.fillStyle = 'rgba(40,48,54,0.20)'; ctx.fillRect(x + 3, 0, 2, 168);
  }
  // Concrete lower plinth wall
  ctx.fillStyle = '#9e9c93'; ctx.fillRect(0, 168, 256, 88);
  ctx.fillStyle = 'rgba(55,55,50,0.35)'; ctx.fillRect(0, 168, 256, 4);
  // Wide sliding hangar door bay
  ctx.fillStyle = '#46545f'; ctx.fillRect(72, 108, 112, 148);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(126, 108, 3, 148);
  ctx.fillStyle = '#2e3840'; ctx.fillRect(68, 102, 120, 6);
  // Subtle translucent skylight strip
  ctx.fillStyle = 'rgba(210,232,242,0.75)'; ctx.fillRect(10, 22, 236, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makeBarnStoneWallTex(seed = 3204) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#c4b498'; ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 18) {
    let x = 0;
    while (x < 256) {
      const bw = 22 + Math.floor(rng() * 26);
      const t = Math.floor(rng() * 34);
      ctx.fillStyle = `rgb(${168 + t},${150 + t},${122 + t})`;
      ctx.fillRect(x + 1, y + 1, bw - 2, 16);
      x += bw;
    }
  }
  // Wide wooden barn double-doors
  ctx.fillStyle = '#683f26'; ctx.fillRect(78, 112, 100, 144);
  for (let x = 82; x < 176; x += 10) {
    ctx.fillStyle = 'rgba(30,18,10,0.3)'; ctx.fillRect(x, 112, 2, 144);
  }
  ctx.fillStyle = '#3d2212'; ctx.fillRect(126, 112, 4, 144);
  ctx.fillStyle = '#d4c8b2'; ctx.fillRect(72, 104, 112, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makeConcreteTex(seed = 3301) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#a8a69e'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 135 + Math.floor(rng() * 68);
    ctx.fillStyle = `rgba(${v},${v - 2},${v - 7},0.34)`;
    ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 3, 2 + rng() * 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makeWoodTex(seed = 3302) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#7f6244'; ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    const t = Math.floor(rng() * 24);
    ctx.fillStyle = `rgb(${118 + t},${88 + t},${58 + t})`;
    ctx.fillRect(0, y, 256, 14);
    ctx.fillStyle = 'rgba(40,26,14,0.35)'; ctx.fillRect(0, y + 14, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// ==================== 100% REGENERATED PROCEDURAL CROP FIELD TEXTURES (512x512) ====================
function finishFieldTex(c) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeTobaccoFieldTex(seed = 4101) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  // Warm tilled Mayenne loam soil between emerald broad-leaf tobacco rows
  ctx.fillStyle = '#6c5a3f'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 3200; i++) {
    const v = Math.floor(rng() * 28);
    ctx.fillStyle = `rgba(${96 + v},${80 + v},${52 + v},0.35)`;
    ctx.fillRect(rng() * S, rng() * S, 2 + rng() * 3, 2);
  }
  const rows = 16, pitch = S / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * pitch + pitch * 0.5;
    // Soft row shadow
    ctx.fillStyle = 'rgba(26,38,18,0.42)';
    ctx.fillRect(0, y + pitch * 0.16, S, pitch * 0.24);
    // Broad lush emerald-green tobacco leaf rosettes along each row
    for (let x = 0; x < S; x += 14) {
      const jy = (rng() - 0.5) * 3.0;
      const rad = pitch * (0.28 + rng() * 0.08);
      const g = 138 + Math.floor(rng() * 38);
      ctx.fillStyle = `rgb(${54 + Math.floor(rng() * 20)},${g},${48 + Math.floor(rng() * 18)})`;
      ctx.beginPath(); ctx.ellipse(x + 7, y + jy, rad * 1.15, rad * 0.85, rng() * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(148,218,98,${0.32 + rng() * 0.2})`;
      ctx.beginPath(); ctx.arc(x + 6 + (rng() - 0.5) * 4, y + jy - 2, rad * 0.42, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Subtle irrigation boom tracks
  for (const ty of [128, 384]) {
    ctx.fillStyle = 'rgba(72,62,44,0.34)';
    ctx.fillRect(0, ty - 2, S, 4);
  }
  return finishFieldTex(c);
}

function makeWheatFieldTex(seed = 4102) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#c8aa66'; ctx.fillRect(0, 0, S, S);
  // Wide combine harvester alternating golden/pale straw swath bands
  const bands = 8, bh = S / bands;
  for (let b = 0; b < bands; b++) {
    ctx.fillStyle = b % 2 === 0 ? 'rgba(222,196,126,0.42)' : 'rgba(176,146,82,0.32)';
    ctx.fillRect(0, b * bh, S, bh);
  }
  // Fine parallel stubble lines
  for (let y = 0; y < S; y += 4) {
    const shade = Math.floor(rng() * 34);
    ctx.fillStyle = `rgba(${186 + shade},${156 + Math.floor(shade * 0.82)},${88 + Math.floor(shade * 0.5)},0.38)`;
    ctx.fillRect(0, y, S, 2);
  }
  // Scattered golden chaff flecks
  for (let i = 0; i < 4200; i++) {
    const l = Math.floor(rng() * 44);
    ctx.fillStyle = `rgba(${198 + l},${170 + Math.floor(l * 0.8)},${96 + Math.floor(l * 0.55)},0.36)`;
    ctx.fillRect(rng() * S, rng() * S, 4 + rng() * 6, 1.5);
  }
  // Tractor tramlines
  for (const ty of [118, 134, 374, 390]) {
    ctx.fillStyle = 'rgba(130,104,58,0.46)';
    ctx.fillRect(0, ty, S, 3.5);
  }
  return finishFieldTex(c);
}

function makeMaizeFieldTex(seed = 4103) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  // Dark shadowed soil between tall dense maize rows
  ctx.fillStyle = '#3b3727'; ctx.fillRect(0, 0, S, S);
  const rows = 24, pitch = S / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * pitch + pitch * 0.5;
    ctx.fillStyle = 'rgba(16,24,14,0.45)';
    ctx.fillRect(0, y + 3, S, pitch * 0.34);
    for (let x = 0; x < S; x += 12) {
      const g = 74 + Math.floor(rng() * 34);
      ctx.fillStyle = `rgb(${44 + Math.floor(rng() * 18)},${g},${36 + Math.floor(rng() * 14)})`;
      ctx.beginPath(); ctx.ellipse(x + 6, y + (rng() - 0.5) * 2.5, 8.5, pitch * 0.30, (rng() - 0.5) * 0.4, 0, Math.PI * 2); ctx.fill();
      if (rng() > 0.45) {
        ctx.fillStyle = `rgba(118,144,64,0.34)`;
        ctx.fillRect(x + 3, y - 1, 5, 2.5);
      }
    }
  }
  // Subtle planter pass contrast bands
  for (let b = 0; b < 4; b++) {
    ctx.fillStyle = b % 2 === 0 ? 'rgba(255,245,200,0.05)' : 'rgba(12,20,10,0.07)';
    ctx.fillRect(0, b * 128, S, 128);
  }
  return finishFieldTex(c);
}

function makeRapeseedFieldTex(seed = 4104) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  // Olive-bronze ripening colza canopy with subtle mustard speckles
  ctx.fillStyle = '#8b8338'; ctx.fillRect(0, 0, S, S);
  for (let b = 0; b < 6; b++) {
    ctx.fillStyle = b % 2 === 0 ? 'rgba(182,162,48,0.18)' : 'rgba(98,94,38,0.16)';
    ctx.fillRect(0, b * (S / 6), S, S / 6);
  }
  for (let i = 0; i < 4800; i++) {
    const pick = rng();
    if (pick > 0.72) ctx.fillStyle = `rgba(208,186,54,0.42)`;
    else if (pick > 0.35) ctx.fillStyle = `rgba(132,126,48,0.42)`;
    else ctx.fillStyle = `rgba(88,88,36,0.38)`;
    ctx.beginPath(); ctx.arc(rng() * S, rng() * S, 1.5 + rng() * 3.2, 0, Math.PI * 2); ctx.fill();
  }
  for (const ty of [162, 178, 418, 434]) {
    ctx.fillStyle = 'rgba(72,62,32,0.42)';
    ctx.fillRect(0, ty, S, 3.5);
  }
  return finishFieldTex(c);
}

function makeSunflowerFieldTex(seed = 4105) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#475c2f'; ctx.fillRect(0, 0, S, S);
  const rows = 16, pitch = S / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * pitch + pitch * 0.5;
    ctx.fillStyle = 'rgba(34,42,20,0.40)';
    ctx.fillRect(0, y + 6, S, 7);
    for (let x = 0; x < S; x += 22) {
      const fx = x + 11 + (rng() - 0.5) * 4;
      const fy = y + (rng() - 0.5) * 4;
      ctx.fillStyle = '#3f6e2d';
      ctx.beginPath(); ctx.arc(fx, fy, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rng() > 0.15 ? '#f2c12e' : '#dfb022';
      ctx.beginPath(); ctx.arc(fx, fy, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4d3319';
      ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  return finishFieldTex(c);
}

function makePasturePermTex(seed = 4106) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#5c7c48'; ctx.fillRect(0, 0, S, S);
  // Organic bocage grazing mottling
  for (let i = 0; i < 420; i++) {
    const rad = 14 + rng() * 34;
    ctx.fillStyle = rng() > 0.48 ? 'rgba(116,144,74,0.16)' : 'rgba(64,88,48,0.16)';
    ctx.beginPath(); ctx.arc(rng() * S, rng() * S, rad, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 3800; i++) {
    const v = Math.floor(rng() * 30);
    ctx.fillStyle = `rgba(${78 + v},${110 + v},${54 + Math.floor(v * 0.6)},0.42)`;
    ctx.fillRect(rng() * S, rng() * S, 2 + rng() * 3, 2 + rng() * 2);
  }
  // Tiny clover specks
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = 'rgba(226,232,208,0.28)';
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }
  return finishFieldTex(c);
}

function makePastureTempTex(seed = 4107) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  ctx.fillStyle = '#73a349'; ctx.fillRect(0, 0, S, S);
  // Crisp alternating light/dark mowed hayfield windrow stripes
  const bands = 12, bh = S / bands;
  for (let b = 0; b < bands; b++) {
    ctx.fillStyle = b % 2 === 0 ? 'rgba(148,196,86,0.34)' : 'rgba(84,126,52,0.28)';
    ctx.fillRect(0, b * bh, S, bh);
    // Subtle dried hay ridge center line
    ctx.fillStyle = 'rgba(176,184,102,0.20)';
    ctx.fillRect(0, b * bh + bh * 0.45, S, 4);
  }
  for (let i = 0; i < 3000; i++) {
    const v = Math.floor(rng() * 28);
    ctx.fillStyle = `rgba(${104 + v},${148 + v},${62 + Math.floor(v * 0.6)},0.32)`;
    ctx.fillRect(rng() * S, rng() * S, 4 + rng() * 4, 1.5);
  }
  return finishFieldTex(c);
}

function makeLegumeMixedTex(seed = 4108) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'); const rng = mulberry32(seed);
  // Sage-olive rowed legume / hemp / bean crop texture
  ctx.fillStyle = '#5c6b4d'; ctx.fillRect(0, 0, S, S);
  const rows = 20, pitch = S / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * pitch + pitch * 0.5;
    ctx.fillStyle = 'rgba(66,62,48,0.36)';
    ctx.fillRect(0, y + 5, S, 6);
    for (let x = 0; x < S; x += 14) {
      const t = Math.floor(rng() * 26);
      ctx.fillStyle = `rgb(${84 + t},${112 + t},${76 + Math.floor(t * 0.7)})`;
      ctx.beginPath(); ctx.ellipse(x + 7, y + (rng() - 0.5) * 2.5, 8.5, pitch * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const ty of [140, 154, 396, 410]) {
    ctx.fillStyle = 'rgba(78,72,54,0.34)';
    ctx.fillRect(0, ty, S, 3);
  }
  return finishFieldTex(c);
}

function mergeColoredGeos(geoms) {
  if (!geoms.length) return null;
  let total = 0;
  for (const g of geoms) total += (g.index ? g.toNonIndexed() : g).attributes.position.count;
  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const uvs = new Float32Array(total * 2);
  const colors = new Float32Array(total * 3);
  let off = 0;
  for (const g of geoms) {
    const ng = g.index ? g.toNonIndexed() : g;
    if (!ng.attributes.normal) ng.computeVertexNormals();
    positions.set(ng.attributes.position.array, off * 3);
    normals.set(ng.attributes.normal.array, off * 3);
    if (ng.attributes.uv) uvs.set(ng.attributes.uv.array, off * 2);
    if (ng.attributes.color) colors.set(ng.attributes.color.array, off * 3);
    off += ng.attributes.position.count;
    if (ng !== g) ng.dispose();
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return out;
}

function hashStrSeed(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ==================== LOCAL-FRAME BUILDING GEOMETRY HELPERS ====================
function xformGeo(geo, cx, cz, yaw) {
  // Local frame: +X = lengthwise (along yaw), +Z = crosswise
  // Three.js rotation around Y by -yaw maps local (+1, 0, 0) -> (cos(yaw), 0, sin(yaw))!
  geo.rotateY(-yaw);
  geo.translate(cx, 0, cz);
  return geo;
}

function makeQuadGeo(p0, p1, p2, p3, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
  const pos = new Float32Array([
    p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
    p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2],
  ]);
  const uvs = new Float32Array([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

function makeTriGeo(p0, p1, p2, u0 = 0, v0 = 0, u1 = 1, v1 = 0, u2 = 0.5, v2 = 1) {
  const pos = new Float32Array([p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]]);
  const uvs = new Float32Array([u0, v0, u1, v1, u2, v2]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

function addArchitecturalBuildingGeometry(buckets, b, heightFn, isOverlap, facadeStyleOverride = null, roofStyleOverride = null) {
  const wings = b.wings;
  if (!wings || !wings.length) return;

  const target = isOverlap ? buckets.overlap : buckets.main;
  const wallKey = facadeStyleOverride || (b.wall === 'greenhouse' ? 'concrete' : (b.wall || 'stone'));
  const roofKey = roofStyleOverride || (b.mat || 'slate');

  // Sample shared terrain baseline across all wing corners so multi-wing buildings stay seamless
  const elevs = [];
  for (const w of wings) {
    const hl = w.len * 0.5, hw = w.wid * 0.5;
    const cy = Math.cos(w.yaw), sy = Math.sin(w.yaw);
    for (const [xl, zl] of [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]]) {
      elevs.push(heightFn(w.cx + xl * cy - zl * sy, w.cz + xl * sy + zl * cy));
    }
  }
  elevs.sort((a, c) => a - c);
  const minY = elevs[0] || 0;
  const medY = elevs[Math.floor(elevs.length / 2)] || 0;
  const botY = minY - 2.6;

  const pushW = (geo, w) => {
    (target.walls[wallKey] ||= []).push(xformGeo(geo, w.cx, w.cz, w.yaw));
  };
  const pushR = (geo, w) => {
    (target.roofs[roofKey] ||= []).push(xformGeo(geo, w.cx, w.cz, w.yaw));
  };
  const pushD = (k, geo, w) => target.details[k].push(xformGeo(geo, w.cx, w.cz, w.yaw));

  for (const w of wings) {
    const hl = w.len * 0.5;
    const hw = w.wid * 0.5;
    const eave = w.eave;
    const ridge = Math.max(eave, w.ridge);
    const valley = (w.valley !== undefined) ? w.valley : eave;
    const yE = medY + eave;
    const yR = medY + ridge;
    const yV = medY + valley;
    const hE = yE - botY;
    const roof = w.roof || 'gable';
    const uvLen = Math.max(0.5, w.len * 0.22);
    const uvWid = Math.max(0.4, w.wid * 0.22);

    const addBoxWalls = (topFront, topBack, topLeft, topRight) => {
      // +Z side (from -hl to +hl), -Z side (from +hl to -hl), +X end (from +hw to -hw), -X end (from -hw to +hw)
      const q1 = makeQuadGeo([-hl, botY, hw], [hl, botY, hw], [hl, topFront, hw], [-hl, topFront, hw], 0, 0, w.len / 8, (topFront - botY) / 6.2);
      const q2 = makeQuadGeo([hl, botY, -hw], [-hl, botY, -hw], [-hl, topBack, -hw], [hl, topBack, -hw], 0, 0, w.len / 8, (topBack - botY) / 6.2);
      const q3 = makeQuadGeo([hl, botY, hw], [hl, botY, -hw], [hl, topRight, -hw], [hl, topRight, hw], 0, 0, w.wid / 8, (topRight - botY) / 6.2);
      const q4 = makeQuadGeo([-hl, botY, -hw], [-hl, botY, hw], [-hl, topLeft, hw], [-hl, topLeft, -hw], 0, 0, w.wid / 8, (topLeft - botY) / 6.2);
      pushW(q1, w); pushW(q2, w); pushW(q3, w); pushW(q4, w);
    };

    if (roof === 'gable') {
      addBoxWalls(yE, yE, yE, yE);
      // Triangular gable end walls at x = ±hl
      const gR = makeTriGeo([hl, yE, hw], [hl, yE, -hw], [hl, yR, 0], 0, 0, w.wid / 8, 0, w.wid / 16, Math.max(0.15, (yR - yE) / 6.2));
      const gL = makeTriGeo([-hl, yE, -hw], [-hl, yE, hw], [-hl, yR, 0], 0, 0, w.wid / 8, 0, w.wid / 16, Math.max(0.15, (yR - yE) / 6.2));
      pushW(gR, w); pushW(gL, w);

      // Crisp 2-plane pitched roof with overhang
      const ovL = 0.28, ovW = 0.35;
      const slope = (ridge - eave) / Math.max(0.5, hw);
      const yOv = yE - ovW * slope;
      const sU = Math.max(0.4, (w.len + ovL * 2) * 0.22);
      const sV = Math.max(0.3, Math.hypot(hw + ovW, ridge - eave + ovW * slope) * 0.26);
      pushR(makeQuadGeo([-hl - ovL, yOv, -hw - ovW], [hl + ovL, yOv, -hw - ovW], [hl + ovL, yR, 0], [-hl - ovL, yR, 0], 0, 0, sU, sV), w);
      pushR(makeQuadGeo([-hl - ovL, yR, 0], [hl + ovL, yR, 0], [hl + ovL, yOv, hw + ovW], [-hl - ovL, yOv, hw + ovW], 0, sV, sU, 0), w);

      // Ridge cap beam
      const cap = new THREE.BoxGeometry(w.len + ovL * 2 + 0.08, 0.16, 0.24);
      cap.translate(0, yR + 0.04, 0);
      pushD('ridgeTrim', cap, w);
    } else if (roof === 'twin_gable') {
      addBoxWalls(yE, yE, yE, yE);
      const vPos = Math.max(-0.25, Math.min(0.25, w.valleyPos || 0));
      const zv = vPos * hw;
      const z1 = 0.5 * (-hw + zv);
      const z2 = 0.5 * (hw + zv);
      const wLeft = Math.max(0.5, zv - (-hw));
      const wRight = Math.max(0.5, hw - zv);
      const ovL = 0.28, ovW = 0.35;
      const slopeL = (ridge - eave) / Math.max(0.5, wLeft * 0.5);
      const slopeR = (ridge - eave) / Math.max(0.5, wRight * 0.5);
      const yOvL = yE - ovW * slopeL;
      const yOvR = yE - ovW * slopeR;

      // Exact M-shaped twin-gable end walls at x = ±hl (zero gaps even when yV > yE or yV <= yE)
      for (const sx of [1, -1]) {
        const xe = sx * hl;
        if (yV > yE + 0.02) {
          // Fill lower triangles from yE up to valley height yV
          const bl = sx > 0
            ? makeTriGeo([xe, yE, -hw], [xe, yE, zv], [xe, yV, zv], 0, 0, wLeft / 8, 0, wLeft / 8, (yV - yE) / 6.2)
            : makeTriGeo([xe, yE, zv], [xe, yE, -hw], [xe, yV, zv], 0, 0, wLeft / 8, 0, 0, (yV - yE) / 6.2);
          const br = sx > 0
            ? makeTriGeo([xe, yE, zv], [xe, yE, hw], [xe, yV, zv], 0, 0, wRight / 8, 0, 0, (yV - yE) / 6.2)
            : makeTriGeo([xe, yE, hw], [xe, yE, zv], [xe, yV, zv], 0, 0, wRight / 8, 0, wRight / 8, (yV - yE) / 6.2);
          pushW(bl, w); pushW(br, w);
        }
        const tL = sx > 0
          ? makeTriGeo([xe, yV, zv], [xe, yE, -hw], [xe, yR, z1], 0, 0, wLeft / 8, 0, wLeft / 16, Math.max(0.15, (yR - yE) / 6.2))
          : makeTriGeo([xe, yE, -hw], [xe, yV, zv], [xe, yR, z1], 0, 0, wLeft / 8, 0, wLeft / 16, Math.max(0.15, (yR - yE) / 6.2));
        const tR = sx > 0
          ? makeTriGeo([xe, yE, hw], [xe, yV, zv], [xe, yR, z2], 0, 0, wRight / 8, 0, wRight / 16, Math.max(0.15, (yR - yE) / 6.2))
          : makeTriGeo([xe, yV, zv], [xe, yE, hw], [xe, yR, z2], 0, 0, wRight / 8, 0, wRight / 16, Math.max(0.15, (yR - yE) / 6.2));
        pushW(tL, w); pushW(tR, w);
      }

      // 4 crisp flat sloped M-roof planes
      const sU = Math.max(0.4, (w.len + ovL * 2) * 0.22);
      const sV1 = Math.max(0.3, Math.hypot(wLeft * 0.5 + ovW, ridge - eave + ovW * slopeL) * 0.26);
      const sV2 = Math.max(0.3, Math.hypot(wLeft * 0.5, ridge - valley) * 0.26);
      const sV3 = Math.max(0.3, Math.hypot(wRight * 0.5, ridge - valley) * 0.26);
      const sV4 = Math.max(0.3, Math.hypot(wRight * 0.5 + ovW, ridge - eave + ovW * slopeR) * 0.26);
      pushR(makeQuadGeo([-hl - ovL, yOvL, -hw - ovW], [hl + ovL, yOvL, -hw - ovW], [hl + ovL, yR, z1], [-hl - ovL, yR, z1], 0, 0, sU, sV1), w);
      pushR(makeQuadGeo([-hl - ovL, yR, z1], [hl + ovL, yR, z1], [hl + ovL, yV, zv], [-hl - ovL, yV, zv], 0, sV2, sU, 0), w);
      pushR(makeQuadGeo([-hl - ovL, yV, zv], [hl + ovL, yV, zv], [hl + ovL, yR, z2], [-hl - ovL, yR, z2], 0, 0, sU, sV3), w);
      pushR(makeQuadGeo([-hl - ovL, yR, z2], [hl + ovL, yR, z2], [hl + ovL, yOvR, hw + ovW], [-hl - ovL, yOvR, hw + ovW], 0, sV4, sU, 0), w);

      // 2 parallel ridge caps + 1 central metal valley gutter
      const cap1 = new THREE.BoxGeometry(w.len + ovL * 2 + 0.08, 0.16, 0.24); cap1.translate(0, yR + 0.04, z1); pushD('ridgeTrim', cap1, w);
      const cap2 = new THREE.BoxGeometry(w.len + ovL * 2 + 0.08, 0.16, 0.24); cap2.translate(0, yR + 0.04, z2); pushD('ridgeTrim', cap2, w);
      const gutter = new THREE.BoxGeometry(w.len + ovL * 2 + 0.06, 0.12, 0.30); gutter.translate(0, yV + 0.03, zv); pushD('metalTrim', gutter, w);
    } else if (roof === 'hip') {
      addBoxWalls(yE, yE, yE, yE);
      const hipL = Math.max(0.4, hl - hw * 0.72);
      const ov = 0.30;
      const slope = (ridge - eave) / Math.max(0.5, hw);
      const yOv = yE - ov * slope;
      const sU = Math.max(0.4, (w.len + ov * 2) * 0.22);
      const sV = Math.max(0.3, Math.hypot(hw + ov, ridge - eave + ov * slope) * 0.26);
      // 2 side slopes
      pushR(makeQuadGeo([-hl - ov, yOv, -hw - ov], [hl + ov, yOv, -hw - ov], [hipL, yR, 0], [-hipL, yR, 0], 0, 0, sU, sV), w);
      pushR(makeQuadGeo([-hipL, yR, 0], [hipL, yR, 0], [hl + ov, yOv, hw + ov], [-hl - ov, yOv, hw + ov], 0, sV, sU, 0), w);
      // 2 hip end slopes
      pushR(makeTriGeo([-hl - ov, yOv, hw + ov], [-hl - ov, yOv, -hw - ov], [-hipL, yR, 0], 0, 0, uvWid, 0, uvWid * 0.5, sV), w);
      pushR(makeTriGeo([hl + ov, yOv, -hw - ov], [hl + ov, yOv, hw + ov], [hipL, yR, 0], 0, 0, uvWid, 0, uvWid * 0.5, sV), w);
      const cap = new THREE.BoxGeometry(hipL * 2 + 0.18, 0.16, 0.24);
      cap.translate(0, yR + 0.04, 0);
      pushD('ridgeTrim', cap, w);
    } else if (roof === 'shed') {
      const s = w.slopeDir >= 0 ? 1 : -1;
      const zLo = -s * hw, zHi = s * hw;
      const yLo = yE, yHi = yR;
      // Low side wall & high side wall
      const wLo = s > 0
        ? makeQuadGeo([hl, botY, zLo], [-hl, botY, zLo], [-hl, yLo, zLo], [hl, yLo, zLo], 0, 0, w.len / 8, (yLo - botY) / 6.2)
        : makeQuadGeo([-hl, botY, zLo], [hl, botY, zLo], [hl, yLo, zLo], [-hl, yLo, zLo], 0, 0, w.len / 8, (yLo - botY) / 6.2);
      const wHi = s > 0
        ? makeQuadGeo([-hl, botY, zHi], [hl, botY, zHi], [hl, yHi, zHi], [-hl, yHi, zHi], 0, 0, w.len / 8, (yHi - botY) / 6.2)
        : makeQuadGeo([hl, botY, zHi], [-hl, botY, zHi], [-hl, yHi, zHi], [hl, yHi, zHi], 0, 0, w.len / 8, (yHi - botY) / 6.2);
      pushW(wLo, w); pushW(wHi, w);
      // 2 trapezoidal end walls at x = ±hl
      const hLoU = (yLo - botY) / 6.2, hHiU = (yHi - botY) / 6.2;
      pushW(makeQuadGeo([hl, botY, zLo], [hl, botY, zHi], [hl, yHi, zHi], [hl, yLo, zLo], 0, 0, w.wid / 8, Math.max(hLoU, hHiU)), w);
      pushW(makeQuadGeo([-hl, botY, zHi], [-hl, botY, zLo], [-hl, yLo, zLo], [-hl, yHi, zHi], 0, 0, w.wid / 8, Math.max(hLoU, hHiU)), w);

      // Single crisp tilted mono-pitch roof plane with overhang
      const ovL = 0.30, ovW = 0.30;
      const slope = (ridge - eave) / Math.max(0.5, w.wid);
      const yOvLo = yLo - ovW * slope;
      const yOvHi = yHi + ovW * slope;
      const sU = Math.max(0.4, (w.len + ovL * 2) * 0.22);
      const sV = Math.max(0.3, Math.hypot(w.wid + ovW * 2, yOvHi - yOvLo) * 0.24);
      const z1 = zLo - s * ovW, z2 = zHi + s * ovW;
      const rQuad = s > 0
        ? makeQuadGeo([-hl - ovL, yOvLo, z1], [hl + ovL, yOvLo, z1], [hl + ovL, yOvHi, z2], [-hl - ovL, yOvHi, z2], 0, 0, sU, sV)
        : makeQuadGeo([-hl - ovL, yOvHi, z2], [hl + ovL, yOvHi, z2], [hl + ovL, yOvLo, z1], [-hl - ovL, yOvLo, z1], 0, sV, sU, 0);
      pushR(rQuad, w);
      const hiTrim = new THREE.BoxGeometry(w.len + ovL * 2 + 0.06, 0.16, 0.18);
      hiTrim.translate(0, yOvHi + 0.02, z2);
      pushD('metalTrim', hiTrim, w);
    } else if (roof === 'arch') {
      // Greenhouse: low concrete stem walls + smooth 12-segment translucent curved tunnel + steel hoop ribs
      const yStem = medY + 0.65;
      addBoxWalls(yStem, yStem, yStem, yStem);
      const segs = 12;
      const archH = Math.max(2.0, ridge - 0.65);
      for (let k = 0; k < segs; k++) {
        const a0 = Math.PI * (k / segs);
        const a1 = Math.PI * ((k + 1) / segs);
        const z0 = -hw * Math.cos(a0), y0 = yStem + archH * Math.sin(a0);
        const z1 = -hw * Math.cos(a1), y1 = yStem + archH * Math.sin(a1);
        pushR(makeQuadGeo([-hl, y0, z0], [hl, y0, z0], [hl, y1, z1], [-hl, y1, z1], 0, k / segs, uvLen, (k + 1) / segs), w);
        // Translucent arched end caps
        pushR(makeTriGeo([hl, yStem, 0], [hl, y0, z0], [hl, y1, z1], 0.5, 0, 0, 0.5, 1, 0.5), w);
        pushR(makeTriGeo([-hl, yStem, 0], [-hl, y1, z1], [-hl, y0, z0], 0.5, 0, 1, 0.5, 0, 0.5), w);
      }
      // Curved steel hoop ribs every 3.5 m
      const nRibs = Math.max(3, Math.floor(w.len / 3.5) + 1);
      for (let rIdx = 0; rIdx < nRibs; rIdx++) {
        const rx = -hl + (rIdx / (nRibs - 1)) * w.len;
        for (let k = 0; k < segs; k += 2) {
          const a0 = Math.PI * (k / segs);
          const a1 = Math.PI * (Math.min(segs, k + 2) / segs);
          const z0 = -hw * Math.cos(a0), y0 = yStem + archH * Math.sin(a0);
          const z1 = -hw * Math.cos(a1), y1 = yStem + archH * Math.sin(a1);
          const segL = Math.hypot(z1 - z0, y1 - y0);
          const rib = new THREE.BoxGeometry(0.10, 0.10, segL + 0.04);
          rib.rotateX(-Math.atan2(y1 - y0, z1 - z0));
          rib.translate(rx, 0.5 * (y0 + y1) + 0.02, 0.5 * (z0 + z1));
          pushD('metalTrim', rib, w);
        }
      }
    } else {
      // Flat roof with crisp parapet wall + coping trim
      const yPar = yE + 0.32;
      addBoxWalls(yPar, yPar, yPar, yPar);
      pushR(makeQuadGeo([-hl, yE, -hw], [hl, yE, -hw], [hl, yE, hw], [-hl, yE, hw], 0, 0, uvLen, uvWid), w);
      const c1 = new THREE.BoxGeometry(w.len + 0.16, 0.14, 0.28); c1.translate(0, yPar + 0.04, hw); pushD('ridgeTrim', c1, w);
      const c2 = new THREE.BoxGeometry(w.len + 0.16, 0.14, 0.28); c2.translate(0, yPar + 0.04, -hw); pushD('ridgeTrim', c2, w);
      const c3 = new THREE.BoxGeometry(0.28, 0.14, w.wid + 0.16); c3.translate(hl, yPar + 0.04, 0); pushD('ridgeTrim', c3, w);
      const c4 = new THREE.BoxGeometry(0.28, 0.14, w.wid + 0.16); c4.translate(-hl, yPar + 0.04, 0); pushD('ridgeTrim', c4, w);
    }

    // Optional stone chimneys on slate residential gable/hip roofs
    if (w.chim > 0 && (roof === 'gable' || roof === 'hip')) {
      for (let ci = 0; ci < w.chim; ci++) {
        const frac = w.chim === 1 ? -0.25 : (ci === 0 ? -0.34 : 0.34);
        const cxL = frac * w.len;
        const ch = new THREE.BoxGeometry(0.75, 1.45, 0.58);
        ch.translate(cxL, yR + 0.32, hw * 0.14);
        pushD('chimney', ch, w);
        const capC = new THREE.BoxGeometry(0.90, 0.12, 0.72);
        capC.translate(cxL, yR + 1.08, hw * 0.14);
        pushD('ridgeTrim', capC, w);
      }
    }

    // Optional small dormers (lucarnes) on larger slate residential roofs
    if (w.dorm > 0 && roof === 'gable') {
      const slope = (ridge - eave) / Math.max(0.5, hw);
      for (let di = 0; di < w.dorm; di++) {
        const dxL = ((di + 1) / (w.dorm + 1) - 0.5) * w.len * 0.8;
        const dzL = hw * 0.58;
        const dyL = yE + (hw - dzL) * slope;
        const dBox = new THREE.BoxGeometry(1.35, 1.2, 1.25);
        dBox.translate(dxL, dyL + 0.35, dzL);
        pushW(dBox, w);
        const dCap = new THREE.BoxGeometry(1.55, 0.14, 1.45);
        dCap.translate(dxL, dyL + 1.0, dzL);
        pushR(dCap, w);
      }
    }
  }
}

export async function loadAndBuildLayer3(layer3Group, getTerrainHeight, onProgress = () => {}) {
  onProgress('Chargement Layer 3 (toits architecturaux & champs)…', 92);
  const [data, fieldsData] = await Promise.all([
    fetch('./data/layer3_1km.json?v=3d10').then(r => {
      if (!r.ok) throw new Error('layer3_1km.json ' + r.status);
      return r.json();
    }),
    fetch('./data/layer3_fields_1km.json?v=3d11').then(r => r.ok ? r.json() : { fields: [] }).catch(() => ({ fields: [] })),
  ]);
  const outdoor = await loadAndBuildLayer3Outdoor(layer3Group, getTerrainHeight);

  const fieldsGroup = new THREE.Group(); fieldsGroup.name = 'Layer3_Fields';
  const buildings3dGroup = new THREE.Group(); buildings3dGroup.name = 'Layer3_Buildings';
  const overlapBuildings3dGroup = new THREE.Group(); overlapBuildings3dGroup.name = 'Layer3_Buildings_SimOverlap';
  const farmStructuresGroup = new THREE.Group(); farmStructuresGroup.name = 'Layer3_FarmStructures';
  const landmarksGroup = new THREE.Group(); landmarksGroup.name = 'Layer3_Landmarks';
  layer3Group.add(fieldsGroup, buildings3dGroup, overlapBuildings3dGroup, farmStructuresGroup, landmarksGroup);

  const cropMats = {
    tobacco:      new THREE.MeshStandardMaterial({ map: makeTobaccoFieldTex(), vertexColors: true, roughness: 0.92, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    wheat:        new THREE.MeshStandardMaterial({ map: makeWheatFieldTex(), vertexColors: true, roughness: 0.95, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    maize:        new THREE.MeshStandardMaterial({ map: makeMaizeFieldTex(), vertexColors: true, roughness: 0.92, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    rapeseed:     new THREE.MeshStandardMaterial({ map: makeRapeseedFieldTex(), vertexColors: true, roughness: 0.94, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    sunflower:    new THREE.MeshStandardMaterial({ map: makeSunflowerFieldTex(), vertexColors: true, roughness: 0.92, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    pasture_perm: new THREE.MeshStandardMaterial({ map: makePasturePermTex(), vertexColors: true, roughness: 0.95, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    pasture_temp: new THREE.MeshStandardMaterial({ map: makePastureTempTex(), vertexColors: true, roughness: 0.94, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    legume_mixed: new THREE.MeshStandardMaterial({ map: makeLegumeMixedTex(), vertexColors: true, roughness: 0.93, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  };
  const fieldBorderMat = new THREE.LineBasicMaterial({ color: 0x3b3528, transparent: true, opacity: 0.42 });

  // Materials (100% regenerated procedural canvas textures!)
  const roofMats = {
    slate: new THREE.MeshStandardMaterial({ map: makeSlateRoofTex(), roughness: 0.72, metalness: 0.08, side: THREE.DoubleSide }),
    terracotta: new THREE.MeshStandardMaterial({ map: makeTerracottaRoofTex(), roughness: 0.80, metalness: 0.05, side: THREE.DoubleSide }),
    metal: new THREE.MeshStandardMaterial({ map: makeMetalRoofTex(), roughness: 0.44, metalness: 0.52, side: THREE.DoubleSide }),
    greenhouse: new THREE.MeshStandardMaterial({ map: makeGreenhouseFilmTex(), transparent: true, opacity: 0.78, roughness: 0.28, metalness: 0.06, side: THREE.DoubleSide }),
  };
  const wallMats = {
    stone: new THREE.MeshStandardMaterial({ map: makeStoneFacadeTex(), roughness: 0.88, metalness: 0.02, side: THREE.DoubleSide }),
    cream: new THREE.MeshStandardMaterial({ map: makeCreamFacadeTex(), roughness: 0.85, metalness: 0.02, side: THREE.DoubleSide }),
    barn_metal: new THREE.MeshStandardMaterial({ map: makeBarnMetalWallTex(), roughness: 0.56, metalness: 0.36, side: THREE.DoubleSide }),
    barn_stone: new THREE.MeshStandardMaterial({ map: makeBarnStoneWallTex(), roughness: 0.88, metalness: 0.04, side: THREE.DoubleSide }),
    concrete: new THREE.MeshStandardMaterial({ map: makeConcreteTex(), roughness: 0.90, metalness: 0.02 }),
  };
  const detailMats = {
    ridgeTrim: new THREE.MeshStandardMaterial({ color: 0x353c42, roughness: 0.75, metalness: 0.2 }),
    metalTrim: new THREE.MeshStandardMaterial({ color: 0xaab4bc, roughness: 0.38, metalness: 0.65 }),
    chimney: new THREE.MeshStandardMaterial({ color: 0x9c6e52, roughness: 0.88, metalness: 0.02 }),
    slurryLiquid: new THREE.MeshStandardMaterial({ color: 0x3b352c, roughness: 0.32, metalness: 0.12 }),
    tarpDark: new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.68, metalness: 0.08 }),
    tarpWhite: new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.55, metalness: 0.05 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.92 }),
    wood: new THREE.MeshStandardMaterial({ map: makeWoodTex(), roughness: 0.90 }),
    gravel: new THREE.MeshStandardMaterial({ color: 0xd4cdba, roughness: 0.94 }),
    grassBerm: new THREE.MeshStandardMaterial({ color: 0x5c7c3e, roughness: 0.95 }),
    stripeWhite: new THREE.MeshBasicMaterial({ color: 0xf4f4ee, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }),
    granite: new THREE.MeshStandardMaterial({ color: 0x8e9092, roughness: 0.80 }),
  };

  function clearGroup(grp) {
    while (grp.children.length) {
      const c = grp.children.pop();
      if (c.geometry) c.geometry.dispose();
    }
  }

  function makeBucket() {
    return {
      walls: { stone: [], cream: [], barn_metal: [], barn_stone: [], concrete: [] },
      roofs: { slate: [], terracotta: [], metal: [], greenhouse: [] },
      details: { ridgeTrim: [], metalTrim: [], chimney: [] },
    };
  }

  function flushBucket(bucket, parent, customWallMats = null, wallOnly = false, customRoofMats = null, roofOnly = false) {
    const wMats = customWallMats || wallMats;
    const rMats = customRoofMats || roofMats;
    if (!roofOnly) {
      for (const [k, geoms] of Object.entries(bucket.walls)) {
        const mg = mergeGeos(geoms);
        const mat = wMats[k] || wallMats[k] || wallMats.stone;
        if (mg && mat) {
          const m = new THREE.Mesh(mg, mat);
          m.castShadow = true; m.receiveShadow = true;
          parent.add(m);
        }
      }
      if (wallOnly) return;
    }
    for (const [k, geoms] of Object.entries(bucket.roofs)) {
      const mg = mergeGeos(geoms);
      const mat = rMats[k] || roofMats[k] || roofMats.slate;
      if (mg && mat) {
        const m = new THREE.Mesh(mg, mat);
        m.castShadow = k !== 'greenhouse'; m.receiveShadow = true;
        parent.add(m);
      }
    }
    if (roofOnly) return;
    for (const [k, geoms] of Object.entries(bucket.details)) {
      const mg = mergeGeos(geoms);
      if (mg) {
        const m = new THREE.Mesh(mg, detailMats[k]);
        m.castShadow = true; m.receiveShadow = true;
        parent.add(m);
      }
    }
  }

  function buildFarmStructures(heightFn) {
    clearGroup(farmStructuresGroup);
    const concreteGeos = [];
    const metalGeos = [];
    const liquidGeos = [];
    const tarpDarkGeos = [];
    const tarpWhiteGeos = [];
    const tireGeos = [];

    for (const fs of (data.farm_structures || [])) {
      const gy = heightFn(fs.x, fs.z);
      if (fs.type === 'slurry_tank') {
        const r = fs.r, h = fs.h;
        // Hollow tank shell + rim lip
        const outer = new THREE.CylinderGeometry(r, r, h + 1.4, 28, 1, true);
        outer.translate(fs.x, gy + (h - 1.4) * 0.5, fs.z);
        concreteGeos.push(outer);
        const rim = new THREE.TorusGeometry(r - 0.12, 0.24, 6, 28);
        rim.rotateX(Math.PI * 0.5);
        rim.translate(fs.x, gy + h, fs.z);
        concreteGeos.push(rim);
        const liq = new THREE.CircleGeometry(r - 0.2, 24);
        liq.rotateX(-Math.PI * 0.5);
        liq.translate(fs.x, gy + h - 0.45, fs.z);
        liquidGeos.push(liq);
        // Side inspection ladder
        const lad = new THREE.BoxGeometry(0.48, h + 0.5, 0.16);
        lad.translate(fs.x + r + 0.12, gy + h * 0.5, fs.z);
        metalGeos.push(lad);
      } else if (fs.type === 'grain_silo') {
        const r = fs.r, h = fs.h;
        const body = new THREE.CylinderGeometry(r, r, h + 1.2, 20);
        body.translate(fs.x, gy + (h - 1.2) * 0.5, fs.z);
        metalGeos.push(body);
        const cone = new THREE.ConeGeometry(r + 0.15, 2.2, 20);
        cone.translate(fs.x, gy + h + 1.1, fs.z);
        metalGeos.push(cone);
      } else if (fs.type === 'silage_clamp') {
        const hl = fs.len * 0.5, hw = fs.wid * 0.5, h = fs.h;
        const wL = new THREE.BoxGeometry(fs.len, h + 1.0, 0.45); wL.translate(0, gy + (h - 1.0) * 0.5, hw); xformGeo(wL, fs.x, fs.z, fs.yaw); concreteGeos.push(wL);
        const wR = new THREE.BoxGeometry(fs.len, h + 1.0, 0.45); wR.translate(0, gy + (h - 1.0) * 0.5, -hw); xformGeo(wR, fs.x, fs.z, fs.yaw); concreteGeos.push(wR);
        const wBack = new THREE.BoxGeometry(0.45, h + 1.0, fs.wid); wBack.translate(-hl, gy + (h - 1.0) * 0.5, 0); xformGeo(wBack, fs.x, fs.z, fs.yaw); concreteGeos.push(wBack);
        const mound = new THREE.BoxGeometry(fs.len - 0.8, h * 0.85, fs.wid - 0.7);
        mound.translate(0, gy + h * 0.45, 0);
        xformGeo(mound, fs.x, fs.z, fs.yaw);
        if (fs.tarp === 'white') tarpWhiteGeos.push(mound); else tarpDarkGeos.push(mound);
        // Weighting tires along top
        const nT = Math.max(4, Math.floor(fs.len / 3.8));
        for (let i = 0; i < nT; i++) {
          const tx = -hl + 2.0 + (i / (nT - 1)) * (fs.len - 4.0);
          for (const tz of [-hw * 0.45, hw * 0.45]) {
            const tr = new THREE.TorusGeometry(0.32, 0.14, 5, 10);
            tr.rotateX(Math.PI * 0.5);
            tr.translate(tx, gy + h * 0.90, tz);
            xformGeo(tr, fs.x, fs.z, fs.yaw);
            tireGeos.push(tr);
          }
        }
      }
    }

    const add = (geoms, mat) => {
      const mg = mergeGeos(geoms);
      if (mg) { const m = new THREE.Mesh(mg, mat); m.castShadow = true; m.receiveShadow = true; farmStructuresGroup.add(m); }
    };
    add(concreteGeos, wallMats.concrete);
    add(metalGeos, detailMats.metalTrim);
    add(liquidGeos, detailMats.slurryLiquid);
    add(tarpDarkGeos, detailMats.tarpDark);
    add(tarpWhiteGeos, detailMats.tarpWhite);
    add(tireGeos, detailMats.tire);
  }

  function buildLandmarks(heightFn) {
    clearGroup(landmarksGroup);
    const lm = data.landmarks || {};
    const concreteGeos = [];
    const metalGeos = [];
    const woodGeos = [];
    const stoneGeos = [];
    const gravelGeos = [];
    const stripeGeos = [];
    const graniteGeos = [];

    // 1. Station d'Épuration (3 lagoons coping rims + perimeter fence + pump shed)
    const ww = lm.wastewater || {};
    for (const ring of (ww.lagoons || [])) {
      for (let i = 0; i < ring.length - 1; i++) {
        const [x0, z0] = ring[i], [x1, z1] = ring[i + 1];
        const segLen = Math.hypot(x1 - x0, z1 - z0);
        if (segLen < 0.8) continue;
        const my = 0.5 * (heightFn(x0, z0) + heightFn(x1, z1));
        const g = new THREE.BoxGeometry(segLen + 0.3, 0.85, 0.75);
        g.translate(0, my - 0.1, 0);
        xformGeo(g, 0.5 * (x0 + x1), 0.5 * (z0 + z1), Math.atan2(z1 - z0, x1 - x0));
        concreteGeos.push(g);
      }
    }
    const wwRing = ww.ring || [];
    for (let i = 0; i < wwRing.length - 1; i++) {
      const [x0, z0] = wwRing[i], [x1, z1] = wwRing[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const nPosts = Math.max(2, Math.floor(segLen / 12));
      for (let p = 0; p < nPosts; p++) {
        const t = p / nPosts;
        const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
        const post = new THREE.BoxGeometry(0.14, 1.9, 0.14);
        post.translate(px, heightFn(px, pz) + 0.9, pz);
        metalGeos.push(post);
      }
      const rail = new THREE.BoxGeometry(segLen, 0.10, 0.08);
      rail.translate(0, 0.5 * (heightFn(x0, z0) + heightFn(x1, z1)) + 1.65, 0);
      xformGeo(rail, 0.5 * (x0 + x1), 0.5 * (z0 + z1), Math.atan2(z1 - z0, x1 - x0));
      metalGeos.push(rail);
    }
    if (wwRing.length >= 3) {
      const sx = wwRing[0][0] * 0.7 + wwRing[2][0] * 0.3;
      const sz = wwRing[0][1] * 0.7 + wwRing[2][1] * 0.3;
      const shed = new THREE.BoxGeometry(4.2, 2.8, 3.2);
      shed.translate(sx, heightFn(sx, sz) + 1.1, sz);
      concreteGeos.push(shed);
    }

    // 2. Villiers-Charlemagne Cemetery (stone perimeter wall + gravel paths + headstones + parking)
    const cem = lm.cemetery || {};
    const cemRing = cem.ring || [];
    for (let i = 0; i < cemRing.length - 1; i++) {
      const [x0, z0] = cemRing[i], [x1, z1] = cemRing[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      if (segLen < 1.0) continue;
      const my = 0.5 * (heightFn(x0, z0) + heightFn(x1, z1));
      const wall = new THREE.BoxGeometry(segLen + 0.3, 1.9, 0.45);
      wall.translate(0, my + 0.45, 0);
      xformGeo(wall, 0.5 * (x0 + x1), 0.5 * (z0 + z1), Math.atan2(z1 - z0, x1 - x0));
      stoneGeos.push(wall);
    }
    if (cemRing.length >= 3) {
      const xs = cemRing.map(p => p[0]), zs = cemRing.map(p => p[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs);
      const minZ = Math.min(...zs), maxZ = Math.max(...zs);
      const cxC = 0.5 * (minX + maxX), czC = 0.5 * (minZ + maxZ);
      // Simple cross gravel alley inside cemetery
      const a1 = new THREE.PlaneGeometry(3.2, (maxZ - minZ) * 0.78);
      a1.rotateX(-Math.PI * 0.5); a1.translate(cxC, heightFn(cxC, czC) + 0.32, czC); gravelGeos.push(a1);
      // Grid of neat granite tombs/headstones
      for (let gz = minZ + 18; gz < maxZ - 18; gz += 7.5) {
        for (let gx = minX + 10; gx < maxX - 10; gx += 5.5) {
          if (Math.abs(gx - cxC) < 3.0) continue;
          const ty = heightFn(gx, gz);
          const slab = new THREE.BoxGeometry(1.1, 0.32, 2.2);
          slab.translate(gx, ty + 0.14, gz);
          graniteGeos.push(slab);
          const stele = new THREE.BoxGeometry(0.95, 1.15, 0.20);
          stele.translate(gx, ty + 0.55, gz - 0.95);
          graniteGeos.push(stele);
        }
      }
    }
    const park = cem.parking || [];
    if (park.length >= 3) {
      const xs = park.map(p => p[0]), zs = park.map(p => p[1]);
      const px = 0.5 * (Math.min(...xs) + Math.max(...xs));
      const pz = 0.5 * (Math.min(...zs) + Math.max(...zs));
      const pk = new THREE.PlaneGeometry(Math.max(8, Math.max(...xs) - Math.min(...xs)), Math.max(8, Math.max(...zs) - Math.min(...zs)));
      pk.rotateX(-Math.PI * 0.5); pk.translate(px, heightFn(px, pz) + 0.28, pz);
      gravelGeos.push(pk);
    }

    // 3. Lakefront dam weir + 3 wooden fishing pontoons + picnic table
    const lf = lm.lakefront || {};
    if (lf.dam_weir && lf.dam_weir.length === 2) {
      const [[x0, z0], [x1, z1]] = lf.dam_weir;
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const my = 0.5 * (heightFn(x0, z0) + heightFn(x1, z1));
      const dam = new THREE.BoxGeometry(segLen, 2.4, 3.2);
      dam.translate(0, my - 0.6, 0);
      xformGeo(dam, 0.5 * (x0 + x1), 0.5 * (z0 + z1), Math.atan2(z1 - z0, x1 - x0));
      concreteGeos.push(dam);
    }
    for (const pt of (lf.pontoons || [])) {
      const y = heightFn(pt.x, pt.z) + 0.45;
      const yaw = Math.atan2(pt.nz, pt.nx);
      const deck = new THREE.BoxGeometry(7.2, 0.24, 2.4);
      deck.translate(3.0, y, 0);
      xformGeo(deck, pt.x, pt.z, yaw);
      woodGeos.push(deck);
      for (const lx of [1.2, 3.6, 6.0]) {
        for (const lz of [-0.95, 0.95]) {
          const pile = new THREE.CylinderGeometry(0.12, 0.14, 2.4, 6);
          pile.translate(lx, y - 1.1, lz);
          xformGeo(pile, pt.x, pt.z, yaw);
          woodGeos.push(pile);
        }
      }
    }
    if (lf.picnic) {
      const [px, pz] = lf.picnic;
      const py = heightFn(px, pz);
      const top = new THREE.BoxGeometry(2.2, 0.10, 0.95); top.translate(px, py + 0.78, pz); woodGeos.push(top);
      const b1 = new THREE.BoxGeometry(2.2, 0.08, 0.35); b1.translate(px, py + 0.46, pz + 0.78); woodGeos.push(b1);
      const b2 = new THREE.BoxGeometry(2.2, 0.08, 0.35); b2.translate(px, py + 0.46, pz - 0.78); woodGeos.push(b2);
      for (const lx of [-0.8, 0.8]) {
        const leg = new THREE.BoxGeometry(0.12, 0.78, 1.8); leg.translate(px + lx, py + 0.39, pz); woodGeos.push(leg);
      }
    }

    // 4. D 962 Highway dashed center lane markings & roadside guardrails
    const d962 = lm.d962 || {};
    for (const seg of (d962.lines || [])) {
      const pts = seg.pts || [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
        const segLen = Math.hypot(x1 - x0, z1 - z0);
        if (segLen < 4.0) continue;
        const yaw = Math.atan2(z1 - z0, x1 - x0);
        const dx = (x1 - x0) / segLen, dz = (z1 - z0) / segLen;
        // Center dashes every 9 m
        for (let d = 2.0; d < segLen - 2.0; d += 9.0) {
          const sx = x0 + dx * d, sz = z0 + dz * d;
          const dash = new THREE.PlaneGeometry(3.6, 0.24);
          dash.rotateX(-Math.PI * 0.5);
          dash.translate(0, heightFn(sx, sz) + 0.42, 0);
          xformGeo(dash, sx, sz, yaw);
          stripeGeos.push(dash);
        }
        // Subtle metallic guardrail posts along western shoulder
        for (let d = 8.0; d < segLen - 4.0; d += 18.0) {
          const gx = x0 + dx * d - dz * (seg.width * 0.62);
          const gz = z0 + dz * d + dx * (seg.width * 0.62);
          const post = new THREE.BoxGeometry(0.14, 0.85, 0.14);
          post.translate(gx, heightFn(gx, gz) + 0.38, gz);
          metalGeos.push(post);
        }
      }
    }

    // 5. 4 Stone Stream Bridges / Culverts (deck + twin parapet walls)
    for (const br of (lm.bridges || [])) {
      const by = heightFn(br.x, br.z);
      const bLen = 8.2, bWid = Math.max(4.4, br.width + 0.8);
      const deck = new THREE.BoxGeometry(bLen, 0.42, bWid);
      deck.translate(0, by + 0.24, 0);
      xformGeo(deck, br.x, br.z, br.yaw);
      concreteGeos.push(deck);
      for (const s of [-1, 1]) {
        const par = new THREE.BoxGeometry(bLen, 0.95, 0.42);
        par.translate(0, by + 0.82, s * (bWid * 0.5 - 0.18));
        xformGeo(par, br.x, br.z, br.yaw);
        stoneGeos.push(par);
      }
    }

    const add = (geoms, mat, shadow = true) => {
      const mg = mergeGeos(geoms);
      if (mg) { const m = new THREE.Mesh(mg, mat); m.castShadow = shadow; m.receiveShadow = true; landmarksGroup.add(m); }
    };
    add(concreteGeos, wallMats.concrete);
    add(metalGeos, detailMats.metalTrim);
    add(woodGeos, detailMats.wood);
    add(stoneGeos, wallMats.stone);
    add(gravelGeos, detailMats.gravel, false);
    add(stripeGeos, detailMats.stripeWhite, false);
    add(graniteGeos, detailMats.granite);
  }

  function buildFields(heightFn) {
    clearGroup(fieldsGroup);
    const list = (fieldsData && fieldsData.fields) || [];
    if (!list.length) return;
    const buckets = {};
    for (const k of Object.keys(cropMats)) buckets[k] = [];
    const borderPos = [];
    const uvScale = 0.045;

    for (const f of list) {
      const cropKey = cropMats[f.crop] ? f.crop : 'pasture_perm';
      const v = f.v;
      const t = f.t;
      if (!v || !t || t.length < 3) continue;

      const rng = mulberry32(hashStrSeed(f.id || f.name || 'fld'));
      const lumShift = 0.94 + rng() * 0.12;
      const cr = Math.min(1.0, lumShift * (0.98 + rng() * 0.04));
      const cg = Math.min(1.0, lumShift * (0.98 + rng() * 0.04));
      const cb = Math.min(1.0, lumShift * (0.97 + rng() * 0.04));

      const subdivMaxSq = 16.0 * 16.0;
      const triList = [];
      function pushSubdiv(ax, az, bx, bz, cx, cz, depth) {
        if (depth > 0) {
          const d01 = (bx - ax) * (bx - ax) + (bz - az) * (bz - az);
          const d12 = (cx - bx) * (cx - bx) + (cz - bz) * (cz - bz);
          const d20 = (ax - cx) * (ax - cx) + (az - cz) * (az - cz);
          if (Math.max(d01, d12, d20) > subdivMaxSq) {
            const m01x = (ax + bx) * 0.5, m01z = (az + bz) * 0.5;
            const m12x = (bx + cx) * 0.5, m12z = (bz + cz) * 0.5;
            const m20x = (cx + ax) * 0.5, m20z = (cz + az) * 0.5;
            pushSubdiv(ax, az, m01x, m01z, m20x, m20z, depth - 1);
            pushSubdiv(m01x, m01z, bx, bz, m12x, m12z, depth - 1);
            pushSubdiv(m20x, m20z, m12x, m12z, cx, cz, depth - 1);
            pushSubdiv(m01x, m01z, m12x, m12z, m20x, m20z, depth - 1);
            return;
          }
        }
        triList.push([ax, az, bx, bz, cx, cz]);
      }
      for (let i = 0; i < t.length; i += 3) {
        const ia = t[i], ib = t[i + 1], ic = t[i + 2];
        const ax = v[ia * 2], az = v[ia * 2 + 1];
        let bx = v[ib * 2], bz = v[ib * 2 + 1];
        let cx = v[ic * 2], cz = v[ic * 2 + 1];
        if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) < 0) {
          const tx = bx, tz = bz; bx = cx; bz = cz; cx = tx; cz = tz;
        }
        pushSubdiv(ax, az, bx, bz, cx, cz, 2);
      }

      const yaw = f.yaw || 0;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const pos = new Float32Array(triList.length * 9);
      const uvs = new Float32Array(triList.length * 6);
      const col = new Float32Array(triList.length * 9);
      let pOff = 0, uOff = 0, cOff = 0;

      for (const [ax, az, bx, bz, cx, cz] of triList) {
        const ay = heightFn(ax, az) + 0.085;
        const by = heightFn(bx, bz) + 0.085;
        const cy_v = heightFn(cx, cz) + 0.085;
        pos[pOff++] = ax; pos[pOff++] = ay; pos[pOff++] = az;
        pos[pOff++] = bx; pos[pOff++] = by; pos[pOff++] = bz;
        pos[pOff++] = cx; pos[pOff++] = cy_v; pos[pOff++] = cz;

        uvs[uOff++] = (ax * cy + az * sy) * uvScale; uvs[uOff++] = (-ax * sy + az * cy) * uvScale;
        uvs[uOff++] = (bx * cy + bz * sy) * uvScale; uvs[uOff++] = (-bx * sy + bz * cy) * uvScale;
        uvs[uOff++] = (cx * cy + cz * sy) * uvScale; uvs[uOff++] = (-cx * sy + cz * cy) * uvScale;

        for (let k = 0; k < 3; k++) {
          col[cOff++] = cr; col[cOff++] = cg; col[cOff++] = cb;
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.computeVertexNormals();
      buckets[cropKey].push(geo);

      const br = f.b || [];
      for (let i = 0; i < br.length; i += 4) {
        const x0 = br[i], z0 = br[i + 1], x1 = br[i + 2], z1 = br[i + 3];
        borderPos.push(x0, heightFn(x0, z0) + 0.095, z0, x1, heightFn(x1, z1) + 0.095, z1);
      }
    }

    for (const [k, geoms] of Object.entries(buckets)) {
      const mg = mergeColoredGeos(geoms);
      if (mg) {
        const mesh = new THREE.Mesh(mg, cropMats[k]);
        mesh.receiveShadow = true;
        mesh.castShadow = false;
        mesh.renderOrder = 1;
        fieldsGroup.add(mesh);
      }
    }
    if (borderPos.length) {
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(borderPos, 3));
      const lines = new THREE.LineSegments(bg, fieldBorderMat);
      lines.renderOrder = 1;
      fieldsGroup.add(lines);
    }
  }

  let l4FacadePack = null;
  let useL4Facades = false;
  let l3BldsUserVisible = true;
  const l3BaseWallsMain = new THREE.Group(); l3BaseWallsMain.name = 'L3_BaseWalls_Main';
  const l3BaseWallsOverlap = new THREE.Group(); l3BaseWallsOverlap.name = 'L3_BaseWalls_Overlap';
  const l3BaseRoofsMain = new THREE.Group(); l3BaseRoofsMain.name = 'L3_BaseRoofs_Main';
  const l3BaseRoofsOverlap = new THREE.Group(); l3BaseRoofsOverlap.name = 'L3_BaseRoofs_Overlap';
  const l4StreetWallsMain = new THREE.Group(); l4StreetWallsMain.name = 'L4_StreetWalls_Main';
  const l4StreetWallsOverlap = new THREE.Group(); l4StreetWallsOverlap.name = 'L4_StreetWalls_Overlap';
  const l4StreetRoofsMain = new THREE.Group(); l4StreetRoofsMain.name = 'L4_StreetRoofs_Main';
  const l4StreetRoofsOverlap = new THREE.Group(); l4StreetRoofsOverlap.name = 'L4_StreetRoofs_Overlap';

  function syncWallSwapVis() {
    const activeL4 = Boolean(useL4Facades && l4FacadePack);
    l3BaseWallsMain.visible = !activeL4;
    l3BaseWallsOverlap.visible = !activeL4;
    l4StreetWallsMain.visible = activeL4;
    l4StreetWallsOverlap.visible = activeL4;
    const activeL4R = Boolean(activeL4 && l4FacadePack.roofMaterials);
    l3BaseRoofsMain.visible = !activeL4R;
    l3BaseRoofsOverlap.visible = !activeL4R;
    l4StreetRoofsMain.visible = activeL4R;
    l4StreetRoofsOverlap.visible = activeL4R;
  }

  function buildL4WallShells(heightFn) {
    clearGroup(l4StreetWallsMain);
    clearGroup(l4StreetWallsOverlap);
    clearGroup(l4StreetRoofsMain);
    clearGroup(l4StreetRoofsOverlap);
    if (!l4FacadePack || !l4FacadePack.materials) return;
    const wBuckets = { main: makeBucket(), overlap: makeBucket() };
    for (const b of (data.buildings || [])) {
      const ovW = l4FacadePack.styles[b.id];
      const useW = (ovW && ovW !== 'greenhouse' && l4FacadePack.materials[ovW]) ? ovW : (b.wall === 'greenhouse' ? 'concrete' : (b.wall || 'stone'));
      const ovR = l4FacadePack.roofStyles?.[b.id];
      const useR = (ovR && ovR !== 'greenhouse' && l4FacadePack.roofMaterials?.[ovR]) ? ovR : (b.mat || 'slate');
      addArchitecturalBuildingGeometry(wBuckets, b, heightFn, Boolean(b.simOverlap), useW, useR);
    }
    for (const side of [wBuckets.main, wBuckets.overlap]) {
      for (const arr of Object.values(side.details)) for (const g of arr) g.dispose();
    }
    flushBucket(wBuckets.main, l4StreetWallsMain, l4FacadePack.materials, true);
    flushBucket(wBuckets.overlap, l4StreetWallsOverlap, l4FacadePack.materials, true);
    if (l4FacadePack.roofMaterials) {
      flushBucket(wBuckets.main, l4StreetRoofsMain, null, false, l4FacadePack.roofMaterials, true);
      flushBucket(wBuckets.overlap, l4StreetRoofsOverlap, null, false, l4FacadePack.roofMaterials, true);
    }
  }

  function rebuildAll(heightFn) {
    clearGroup(fieldsGroup);
    clearGroup(buildings3dGroup);
    clearGroup(overlapBuildings3dGroup);
    clearGroup(l3BaseWallsMain);
    clearGroup(l3BaseWallsOverlap);
    clearGroup(l3BaseRoofsMain);
    clearGroup(l3BaseRoofsOverlap);
    buildFields(heightFn);
    const buckets = { main: makeBucket(), overlap: makeBucket() };
    for (const b of (data.buildings || [])) {
      addArchitecturalBuildingGeometry(buckets, b, heightFn, Boolean(b.simOverlap));
    }
    // Separate base L3 walls & roofs into dedicated groups so L4 HD 100-wall / 36-roof swap has ZERO overlap!
    flushBucket({ walls: buckets.main.walls, roofs: {}, details: {} }, l3BaseWallsMain, null, true);
    flushBucket({ walls: buckets.overlap.walls, roofs: {}, details: {} }, l3BaseWallsOverlap, null, true);
    flushBucket({ walls: {}, roofs: buckets.main.roofs, details: {} }, l3BaseRoofsMain, null, false, null, true);
    flushBucket({ walls: {}, roofs: buckets.overlap.roofs, details: {} }, l3BaseRoofsOverlap, null, false, null, true);
    flushBucket({ walls: {}, roofs: {}, details: buckets.main.details }, buildings3dGroup);
    flushBucket({ walls: {}, roofs: {}, details: buckets.overlap.details }, overlapBuildings3dGroup);
    buildings3dGroup.add(l3BaseWallsMain, l4StreetWallsMain, l3BaseRoofsMain, l4StreetRoofsMain);
    overlapBuildings3dGroup.add(l3BaseWallsOverlap, l4StreetWallsOverlap, l3BaseRoofsOverlap, l4StreetRoofsOverlap);
    buildL4WallShells(heightFn);
    syncWallSwapVis();
    buildFarmStructures(heightFn);
    buildLandmarks(heightFn);
    outdoor.refreshHeights(heightFn);
  }

  rebuildAll(getTerrainHeight);
  layer3Group.visible = true;
  onProgress('Layer 3 prêt !', 99);

  let fieldsUserVisible = true;
  let fieldsHiddenByOpaqueRef = false;
  function syncFieldsVis() {
    fieldsGroup.visible = fieldsUserVisible && !fieldsHiddenByOpaqueRef;
  }

  return {
    meta: { ...data.meta, fields: fieldsData.meta || null, outdoor: outdoor.meta || null },
    refreshHeights: rebuildAll,
    updateLOD(camPos, targetPos) {
      outdoor.updateLOD(camPos, targetPos);
    },
    setVisible(v) {
      layer3Group.visible = v;
    },
    setSubLayerVisibility(key, v) {
      if (key === 'buildings') {
        l3BldsUserVisible = v;
        buildings3dGroup.visible = v;
        if (!overlapBuildings3dGroup.userData.hiddenBySim) {
          overlapBuildings3dGroup.visible = v;
        }
      } else if (key === 'fields') {
        fieldsUserVisible = v;
        syncFieldsVis();
      } else if (key === 'farm') farmStructuresGroup.visible = v;
      else if (key === 'landmarks') landmarksGroup.visible = v;
      else if (key === 'utilities' || key === 'bocage' || key === 'props' || key === 'crops3d' || key === 'histpaths' || key === 'lidarveg' || key === 'fosses') {
        outdoor.setSubLayerVisibility(key, v);
      }
    },
    setYardsHiddenByL5(hidden) {
      outdoor.setYardsHiddenByL5?.(hidden);
    },
    setCrops3dHiddenByL6(hidden) {
      outdoor.setCrops3dHiddenByL6?.(hidden);
    },
    getFieldsData() {
      return fieldsData;
    },
    setGroundHiddenByOpaqueRef(hidden) {
      fieldsHiddenByOpaqueRef = Boolean(hidden);
      syncFieldsVis();
      outdoor.setGroundSurfacesHiddenByOpaqueRef?.(hidden);
    },
    setLayer4FacadePack(pack) {
      l4FacadePack = pack;
      buildL4WallShells(getTerrainHeight);
      syncWallSwapVis();
    },
    setUseLayer4Facades(active) {
      useL4Facades = Boolean(active);
      syncWallSwapVis();
    },
    setFarmSimActive(active) {
      overlapBuildings3dGroup.userData.hiddenBySim = active;
      overlapBuildings3dGroup.visible = active ? false : buildings3dGroup.visible;
    },
    groups: { fieldsGroup, buildings3dGroup, overlapBuildings3dGroup, farmStructuresGroup, landmarksGroup },
  };
}
