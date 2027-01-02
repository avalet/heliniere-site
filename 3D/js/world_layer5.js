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

const TEX_SIZE = 512;

function finishTex(c, linear = false) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Fast tileable multi-octave value noise field (64x64 -> bilinearly upsampled to 512x512)
function makeTileNoise(seed, grid = 32) {
  const rng = mulberry32(seed);
  const arr = new Float32Array(grid * grid);
  for (let i = 0; i < arr.length; i++) arr[i] = rng();
  return { grid, arr };
}

function sampleTileNoise(n, u, v) {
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

function fillNoiseBase(ctx, seed, baseRGB, varRGB, grainAmp = 14) {
  const S = TEX_SIZE;
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const n1 = makeTileNoise(seed + 11, 8);
  const n2 = makeTileNoise(seed + 29, 24);
  const rng = mulberry32(seed + 71);
  const br = baseRGB[0], bg = baseRGB[1], bb = baseRGB[2];
  const vr = varRGB[0], vg = varRGB[1], vb = varRGB[2];
  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const f = sampleTileNoise(n1, u, v) * 0.60 + sampleTileNoise(n2, u, v) * 0.40 - 0.5;
      const gr = (rng() - 0.5) * grainAmp;
      const idx = (y * S + x) * 4;
      d[idx] = Math.max(0, Math.min(255, br + f * vr + gr));
      d[idx + 1] = Math.max(0, Math.min(255, bg + f * vg + gr));
      d[idx + 2] = Math.max(0, Math.min(255, bb + f * vb + gr));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function newCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = TEX_SIZE;
  return [c, c.getContext('2d')];
}

// ==================== 6 SHARED 512x512 PROCEDURAL PBR BUMP MAPS ====================
function buildBumpMaps() {
  const specs = {
    bump_asphalt: (ctx, rng) => {
      fillNoiseBase(ctx, 9101, [128, 128, 128], [46, 46, 46], 34);
      for (let i = 0; i < 6500; i++) {
        const v = 90 + Math.floor(rng() * 90);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
      }
    },
    bump_gravel: (ctx, rng) => {
      fillNoiseBase(ctx, 9102, [108, 108, 108], [60, 60, 60], 26);
      for (let i = 0; i < 4200; i++) {
        const v = 130 + Math.floor(rng() * 120);
        ctx.fillStyle = `rgba(${v},${v},${v},0.85)`;
        ctx.beginPath();
        ctx.ellipse(rng() * 512, rng() * 512, 1.8 + rng() * 3.8, 1.4 + rng() * 2.8, rng() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    bump_paver: (ctx) => {
      ctx.fillStyle = '#c8c8c8'; ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#383838';
      for (let y = 0; y < 512; y += 64) {
        ctx.fillRect(0, y, 512, 5);
        const ox = ((y / 64) % 2) * 48;
        for (let x = -48; x < 512; x += 96) ctx.fillRect(x + ox, y, 5, 64);
      }
    },
    bump_grass: (ctx, rng) => {
      fillNoiseBase(ctx, 9104, [118, 118, 118], [58, 58, 58], 30);
      for (let i = 0; i < 3800; i++) {
        const v = 100 + Math.floor(rng() * 110);
        ctx.fillStyle = `rgba(${v},${v},${v},0.55)`;
        ctx.fillRect(rng() * 512, rng() * 512, 1.5, 4 + rng() * 6);
      }
    },
    bump_humus: (ctx, rng) => {
      fillNoiseBase(ctx, 9105, [112, 112, 112], [74, 74, 74], 36);
      for (let i = 0; i < 1800; i++) {
        const v = 70 + Math.floor(rng() * 140);
        ctx.fillStyle = `rgba(${v},${v},${v},0.65)`;
        ctx.beginPath();
        ctx.ellipse(rng() * 512, rng() * 512, 3 + rng() * 7, 2 + rng() * 4, rng() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    bump_soil: (ctx, rng) => {
      fillNoiseBase(ctx, 9106, [120, 120, 120], [66, 66, 66], 32);
      for (let y = 0; y < 512; y += 64) {
        const g = ctx.createLinearGradient(0, y, 0, y + 64);
        g.addColorStop(0, 'rgba(60,60,60,0.6)');
        g.addColorStop(0.5, 'rgba(215,215,215,0.55)');
        g.addColorStop(1, 'rgba(60,60,60,0.6)');
        ctx.fillStyle = g;
        ctx.fillRect(0, y, 512, 64);
      }
    },
  };
  const out = {};
  for (const [k, fn] of Object.entries(specs)) {
    const [c, ctx] = newCanvas();
    fn(ctx, mulberry32(9000 + k.length * 97));
    out[k] = finishTex(c, true);
  }
  return out;
}

function drawEdgeGradient(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  for (const [t, col] of stops) g.addColorStop(t, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
}

function drawPebbles(ctx, rng, count, minR, maxR, colorFn) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colorFn(rng);
    ctx.beginPath();
    ctx.ellipse(rng() * 512, rng() * 512, minR + rng() * (maxR - minR), (minR + rng() * (maxR - minR)) * (0.55 + rng() * 0.4), rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFlowers(ctx, rng, count, colors, minR = 2, maxR = 4.5) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 512, minR + rng() * (maxR - minR), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCracks(ctx, rng, count, col = 'rgba(20,20,22,0.55)') {
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < count; i++) {
    let x = rng() * 512, y = rng() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rng() - 0.5) * 34;
      y += (rng() - 0.5) * 28;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

// ==================== 34 DISTINCT 512x512 PROCEDURAL SURFACE TEXTURES ====================
const SURFACE_DEFS = {
  // ---------- ROADS (9) ----------
  d962_highway_asphalt: {
    bump: 'bump_asphalt', bScale: 0.10, rough: 0.80, uv: 0.055,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5001, [74, 78, 84], [24, 24, 26], 18);
      // Tire wear tracks
      drawEdgeGradient(ctx, [
        [0.0, 'rgba(30,32,36,0.22)'], [0.22, 'rgba(42,44,48,0.26)'],
        [0.36, 'rgba(98,102,108,0.12)'], [0.50, 'rgba(82,84,88,0.08)'],
        [0.64, 'rgba(98,102,108,0.12)'], [0.78, 'rgba(42,44,48,0.26)'], [1.0, 'rgba(30,32,36,0.22)'],
      ]);
      // Crisp white edge lines & dashed center line
      ctx.fillStyle = 'rgba(242,240,232,0.92)';
      ctx.fillRect(0, 14, 512, 12);
      ctx.fillRect(0, 486, 512, 12);
      for (let x = 24; x < 512; x += 128) ctx.fillRect(x, 250, 72, 11);
      // Subtle aggregate & occasional dark tar patch + feather dust onto road shoulders
      drawPebbles(ctx, rng, 2400, 0.8, 1.9, (r) => { const v = 56 + Math.floor(r() * 64); return `rgba(${v},${v + 2},${v + 5},0.38)`; });
      drawEdgeGradient(ctx, [[0.0, 'rgba(138,132,114,0.22)'], [0.05, 'rgba(0,0,0,0)'], [0.95, 'rgba(0,0,0,0)'], [1.0, 'rgba(138,132,114,0.22)']]);
      ctx.fillStyle = 'rgba(42,44,48,0.28)';
      ctx.fillRect(88, 304, 110, 82);
    },
  },
  d109_rural_dept_chipseal: {
    bump: 'bump_asphalt', bScale: 0.14, rough: 0.86, uv: 0.06,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5002, [106, 108, 112], [32, 30, 28], 26);
      drawEdgeGradient(ctx, [
        [0.0, 'rgba(136,128,104,0.48)'], [0.12, 'rgba(106,108,112,0)'],
        [0.50, 'rgba(68,70,74,0.20)'], [0.88, 'rgba(106,108,112,0)'], [1.0, 'rgba(136,128,104,0.48)'],
      ]);
      drawPebbles(ctx, rng, 4200, 0.9, 2.2, (r) => { const v = 74 + Math.floor(r() * 88); return `rgba(${v},${v - 2},${v - 4},0.46)`; });
      ctx.fillStyle = 'rgba(232,230,220,0.58)';
      for (let x = 20; x < 512; x += 128) ctx.fillRect(x, 251, 56, 8);
      drawCracks(ctx, rng, 6, 'rgba(38,38,40,0.40)');
    },
  },
  village_tarmac_curbed: {
    bump: 'bump_asphalt', bScale: 0.09, rough: 0.78, uv: 0.065,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5003, [86, 90, 96], [22, 22, 24], 16);
      // Clean concrete curb strips on both sides
      ctx.fillStyle = '#c8cbc6';
      ctx.fillRect(0, 0, 512, 22);
      ctx.fillRect(0, 490, 512, 22);
      ctx.fillStyle = 'rgba(62,64,68,0.55)';
      for (let x = 0; x < 512; x += 64) {
        ctx.fillRect(x, 0, 3, 22);
        ctx.fillRect(x, 490, 3, 22);
      }
      ctx.fillStyle = 'rgba(38,42,46,0.45)';
      ctx.fillRect(0, 22, 512, 5);
      ctx.fillRect(0, 485, 512, 5);
      drawPebbles(ctx, rng, 1800, 0.8, 1.8, (r) => { const v = 68 + Math.floor(r() * 52); return `rgba(${v},${v + 2},${v + 6},0.30)`; });
    },
  },
  village_historic_paved: {
    bump: 'bump_paver', bScale: 0.14, rough: 0.85, uv: 0.09,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5004, [118, 114, 108], [32, 30, 26], 20);
      drawPebbles(ctx, rng, 2800, 1.0, 2.6, (r) => { const v = 86 + Math.floor(r() * 78); return `rgba(${v + 4},${v},${v - 8},0.42)`; });
      // Worn stone edge borders
      ctx.fillStyle = '#9c9588';
      ctx.fillRect(0, 0, 512, 26);
      ctx.fillRect(0, 486, 512, 26);
      ctx.fillStyle = 'rgba(62,56,48,0.48)';
      for (let x = 0; x < 512; x += 48) { ctx.fillRect(x, 0, 3, 26); ctx.fillRect(x, 486, 3, 26); }
      drawCracks(ctx, rng, 9, 'rgba(46,44,40,0.42)');
    },
  },
  rural_lane_weathered: {
    bump: 'bump_asphalt', bScale: 0.15, rough: 0.88, uv: 0.065,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5005, [124, 122, 114], [34, 30, 26], 24);
      // Center grassy tuft + crumbled gravel edges
      drawEdgeGradient(ctx, [
        [0.0, 'rgba(138,128,96,0.72)'], [0.12, 'rgba(164,154,124,0.34)'],
        [0.24, 'rgba(104,102,96,0.18)'], [0.50, 'rgba(98,108,76,0.22)'],
        [0.76, 'rgba(104,102,96,0.18)'], [0.88, 'rgba(164,154,124,0.34)'], [1.0, 'rgba(138,128,96,0.72)'],
      ]);
      drawPebbles(ctx, rng, 2800, 0.9, 2.5, (r) => { const v = 90 + Math.floor(r() * 88); return `rgba(${v},${v - 2},${v - 8},0.42)`; });
      drawCracks(ctx, rng, 12, 'rgba(44,42,36,0.48)');
    },
  },
  rural_lane_mossy: {
    bump: 'bump_asphalt', bScale: 0.16, rough: 0.90, uv: 0.065,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5006, [98, 102, 92], [32, 34, 24], 22);
      drawEdgeGradient(ctx, [
        [0.0, 'rgba(56,82,42,0.88)'], [0.16, 'rgba(72,96,52,0.48)'],
        [0.32, 'rgba(84,88,78,0.12)'], [0.50, 'rgba(66,88,46,0.32)'],
        [0.68, 'rgba(84,88,78,0.12)'], [0.84, 'rgba(72,96,52,0.48)'], [1.0, 'rgba(56,82,42,0.88)'],
      ]);
      drawPebbles(ctx, rng, 2200, 1.0, 2.6, (r) => (r() < 0.35 ? `rgba(68,94,44,0.42)` : `rgba(88,88,80,0.42)`));
      drawCracks(ctx, rng, 14, 'rgba(32,42,26,0.52)');
    },
  },
  farm_track_gravel: {
    bump: 'bump_gravel', bScale: 0.20, rough: 0.92, uv: 0.075,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5007, [186, 174, 142], [38, 34, 28], 22);
      drawEdgeGradient(ctx, [
        [0.0, 'rgba(104,118,62,0.72)'], [0.14, 'rgba(154,144,108,0.28)'],
        [0.50, 'rgba(134,128,88,0.35)'], [0.86, 'rgba(154,144,108,0.28)'], [1.0, 'rgba(104,118,62,0.72)'],
      ]);
      drawPebbles(ctx, rng, 4200, 1.2, 3.8, (r) => { const v = 148 + Math.floor(r() * 82); return `rgba(${v},${v - 10},${v - 26},0.56)`; });
    },
  },
  farm_track_earth_grass: {
    bump: 'bump_soil', bScale: 0.22, rough: 0.95, uv: 0.075,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5008, [104, 112, 62], [36, 38, 22], 22);
      // Twin compacted bare-earth tractor ruts
      ctx.fillStyle = 'rgba(128,104,72,0.78)';
      ctx.fillRect(0, 76, 512, 112);
      ctx.fillRect(0, 324, 512, 112);
      drawPebbles(ctx, rng, 2600, 1.0, 3.2, (r) => (r() < 0.5 ? `rgba(142,118,82,0.45)` : `rgba(82,108,48,0.45)`));
    },
  },
  footpath_woodland_earth: {
    bump: 'bump_humus', bScale: 0.20, rough: 0.95, uv: 0.11,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5009, [106, 82, 56], [36, 28, 20], 24);
      drawEdgeGradient(ctx, [
        [0.0, 'rgba(66,86,44,0.82)'], [0.18, 'rgba(84,74,48,0.2)'],
        [0.82, 'rgba(84,74,48,0.2)'], [1.0, 'rgba(66,86,44,0.82)'],
      ]);
      drawPebbles(ctx, rng, 1400, 2.0, 5.2, (r) => (r() < 0.5 ? `rgba(142,96,46,0.52)` : `rgba(92,68,42,0.55)`));
    },
  },

  // ---------- ROADSIDES & VERGES (7) ----------
  verge_d962_mowed_grass: {
    bump: 'bump_grass', bScale: 0.12, rough: 0.92, uv: 0.14,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5010, [106, 138, 62], [36, 38, 20], 22);
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = (x / 64) % 2 === 0 ? 'rgba(138,176,78,0.22)' : 'rgba(72,98,42,0.18)';
        ctx.fillRect(x, 0, 64, 512);
      }
      drawPebbles(ctx, rng, 2000, 0.9, 2.0, (r) => (r() < 0.35 ? `rgba(168,154,96,0.34)` : `rgba(82,118,46,0.38)`));
    },
  },
  verge_limestone_gravel: {
    bump: 'bump_gravel', bScale: 0.20, rough: 0.92, uv: 0.18,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5011, [206, 194, 162], [36, 34, 28], 24);
      drawEdgeGradient(ctx, [
        [0.0, 'rgba(110,126,68,0.58)'], [0.16, 'rgba(110,126,68,0)'],
        [0.84, 'rgba(110,126,68,0)'], [1.0, 'rgba(110,126,68,0.58)'],
      ]);
      drawPebbles(ctx, rng, 4600, 1.2, 4.0, (r) => { const v = 166 + Math.floor(r() * 76); return `rgba(${v},${v - 8},${v - 24},0.62)`; });
    },
  },
  verge_wildflower_meadow: {
    bump: 'bump_grass', bScale: 0.16, rough: 0.94, uv: 0.16,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5012, [96, 128, 56], [42, 44, 24], 24);
      drawPebbles(ctx, rng, 1800, 1.2, 3.0, (r) => (r() < 0.45 ? `rgba(128,158,64,0.45)` : `rgba(68,98,38,0.45)`));
      // White Queen Anne's lace, buttercups & red poppies!
      drawFlowers(ctx, rng, 280, ['#f4f3ea', '#eef0dc', '#f0cf4a', '#d85c4a'], 1.8, 4.2);
    },
  },
  verge_dry_summer_bank: {
    bump: 'bump_grass', bScale: 0.17, rough: 0.95, uv: 0.16,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5013, [168, 142, 88], [46, 40, 26], 24);
      for (let i = 0; i < 2400; i++) {
        ctx.strokeStyle = rng() < 0.65 ? 'rgba(198,172,102,0.45)' : 'rgba(118,122,62,0.40)';
        ctx.lineWidth = 1.4;
        const x = rng() * 512, y = rng() * 512;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rng() - 0.5) * 14, y - 6 - rng() * 10); ctx.stroke();
      }
    },
  },
  verge_shaded_moss_fern: {
    bump: 'bump_humus', bScale: 0.18, rough: 0.96, uv: 0.16,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5014, [62, 92, 46], [34, 42, 22], 24);
      drawPebbles(ctx, rng, 1400, 2.5, 6.5, (r) => (r() < 0.45 ? `rgba(76,122,52,0.52)` : `rgba(44,68,32,0.55)`));
      drawPebbles(ctx, rng, 340, 2.0, 4.2, () => `rgba(112,78,42,0.42)`);
    },
  },
  verge_village_sidewalk: {
    bump: 'bump_paver', bScale: 0.10, rough: 0.84, uv: 0.18,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5015, [158, 162, 166], [24, 24, 26], 18);
      // Concrete flag joints & curb lip
      ctx.strokeStyle = 'rgba(84,88,92,0.45)';
      ctx.lineWidth = 3;
      for (let x = 0; x < 512; x += 128) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
      }
      ctx.fillStyle = '#c8ccc8';
      ctx.fillRect(0, 0, 512, 28);
      drawPebbles(ctx, rng, 2000, 0.8, 1.8, (r) => { const v = 132 + Math.floor(r() * 52); return `rgba(${v},${v},${v},0.32)`; });
    },
  },
  verge_cemetery_gravel_apron: {
    bump: 'bump_gravel', bScale: 0.18, rough: 0.91, uv: 0.16,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5016, [188, 184, 174], [30, 30, 26], 24);
      drawPebbles(ctx, rng, 4000, 1.0, 3.2, (r) => { const v = 148 + Math.floor(r() * 82); return `rgba(${v},${v - 2},${v - 8},0.55)`; });
    },
  },

  // ---------- GARDENS, COURTYARDS, DRIVEWAYS & PATIOS (12) ----------
  yard_crushed_limestone: {
    bump: 'bump_gravel', bScale: 0.21, rough: 0.91, uv: 0.14,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5017, [212, 202, 172], [32, 30, 26], 24);
      drawPebbles(ctx, rng, 5200, 1.1, 3.8, (r) => { const v = 172 + Math.floor(r() * 72); return `rgba(${v},${v - 8},${v - 24},0.62)`; });
    },
  },
  yard_blue_grey_gravel: {
    bump: 'bump_gravel', bScale: 0.19, rough: 0.89, uv: 0.15,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5018, [138, 146, 156], [30, 32, 34], 24);
      drawPebbles(ctx, rng, 5200, 1.1, 3.6, (r) => { const v = 104 + Math.floor(r() * 88); return `rgba(${v - 4},${v},${v + 8},0.64)`; });
    },
  },
  yard_weathered_concrete: {
    bump: 'bump_asphalt', bScale: 0.09, rough: 0.84, uv: 0.09,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5019, [166, 166, 160], [28, 28, 26], 18);
      ctx.strokeStyle = 'rgba(78,78,74,0.52)';
      ctx.lineWidth = 4;
      for (const p of [0, 256]) {
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
      }
      drawCracks(ctx, rng, 8, 'rgba(66,64,58,0.42)');
      drawPebbles(ctx, rng, 1800, 1.0, 2.5, (r) => (r() < 0.15 ? 'rgba(92,98,66,0.28)' : 'rgba(130,128,120,0.32)'));
    },
  },
  yard_farm_compacted_earth: {
    bump: 'bump_soil', bScale: 0.20, rough: 0.95, uv: 0.11,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5020, [138, 112, 82], [38, 34, 24], 26);
      drawPebbles(ctx, rng, 2800, 1.2, 3.6, (r) => (r() < 0.28 ? 'rgba(202,178,108,0.42)' : 'rgba(104,82,56,0.46)'));
      // Scattered dry straw flecks
      for (let i = 0; i < 420; i++) {
        ctx.strokeStyle = 'rgba(212,188,112,0.55)'; ctx.lineWidth = 1.6;
        const x = rng() * 512, y = rng() * 512, a = rng() * Math.PI;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); ctx.stroke();
      }
    },
  },
  yard_cobble_flagstone_patio: {
    bump: 'bump_paver', bScale: 0.18, rough: 0.86, uv: 0.22,
    draw(ctx, rng) {
      ctx.fillStyle = '#9c927d'; ctx.fillRect(0, 0, 512, 512);
      const rows = 6;
      const rh = 512 / rows;
      for (let r = 0; r < rows; r++) {
        let x = (r % 2) * -32;
        while (x < 512) {
          const w = 72 + Math.floor(rng() * 68);
          const v = 148 + Math.floor(rng() * 48);
          ctx.fillStyle = `rgb(${v + 10},${v - 2},${v - 22})`;
          ctx.fillRect(x + 4, r * rh + 4, w - 8, rh - 8);
          ctx.strokeStyle = 'rgba(92,86,70,0.42)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 4, r * rh + 4, w - 8, rh - 8);
          x += w;
        }
      }
      drawPebbles(ctx, rng, 1200, 0.8, 2.0, (r) => (r() < 0.25 ? 'rgba(84,104,54,0.34)' : 'rgba(130,118,98,0.28)'));
    },
  },
  yard_modern_paver_patio: {
    bump: 'bump_paver', bScale: 0.14, rough: 0.80, uv: 0.25,
    draw(ctx, rng) {
      ctx.fillStyle = '#8e9092'; ctx.fillRect(0, 0, 512, 512);
      const rh = 64, cw = 96;
      for (let r = 0; r < 8; r++) {
        const ox = (r % 2) * 48;
        for (let c = -1; c <= 6; c++) {
          const v = 158 + Math.floor(rng() * 34);
          ctx.fillStyle = `rgb(${v + 6},${v + 2},${v - 4})`;
          ctx.fillRect(c * cw + ox + 3, r * rh + 3, cw - 6, rh - 6);
        }
      }
    },
  },
  garden_manicured_lawn: {
    bump: 'bump_grass', bScale: 0.10, rough: 0.90, uv: 0.13,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5023, [88, 148, 62], [28, 32, 16], 18);
      for (let y = 0; y < 512; y += 64) {
        ctx.fillStyle = (y / 64) % 2 === 0 ? 'rgba(128,194,82,0.26)' : 'rgba(58,108,40,0.22)';
        ctx.fillRect(0, y, 512, 64);
      }
      drawPebbles(ctx, rng, 2000, 0.8, 1.8, (r) => `rgba(68,${118 + Math.floor(r() * 45)},42,0.34)`);
    },
  },
  garden_country_meadow_lawn: {
    bump: 'bump_grass', bScale: 0.14, rough: 0.93, uv: 0.12,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5024, [104, 142, 66], [38, 42, 24], 22);
      drawPebbles(ctx, rng, 2000, 1.0, 2.4, (r) => (r() < 0.3 ? 'rgba(154,174,88,0.42)' : 'rgba(72,108,42,0.40)'));
      drawFlowers(ctx, rng, 95, ['#f6f4ea', '#f0dc64'], 1.5, 3.0);
    },
  },
  garden_flowerbed_mulch: {
    bump: 'bump_humus', bScale: 0.22, rough: 0.95, uv: 0.24,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5025, [86, 58, 38], [32, 24, 18], 24);
      // Bark mulch chips
      drawPebbles(ctx, rng, 1800, 2.2, 6.0, (r) => (r() < 0.5 ? 'rgba(116,74,44,0.68)' : 'rgba(66,42,26,0.72)'));
      // Lush green leaf rosettes + pink roses & purple lavender bursts
      drawFlowers(ctx, rng, 140, ['#3d6e34', '#4e8240'], 5.0, 11.0);
      drawFlowers(ctx, rng, 95, ['#d96488', '#e68aa6', '#8d72b8', '#f2e8dc'], 3.2, 6.2);
    },
  },
  garden_potager_rows: {
    bump: 'bump_soil', bScale: 0.22, rough: 0.94, uv: 0.16,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5026, [106, 80, 56], [28, 22, 16], 20);
      // Neat French raised vegetable bed rows
      const cols = ['#4a7f38', '#689c42', '#3c6b32', '#7ca84c'];
      for (let y = 24; y < 512; y += 72) {
        ctx.fillStyle = 'rgba(62,44,28,0.65)';
        ctx.fillRect(0, y - 10, 512, 46);
        const col = cols[(y / 72) % cols.length | 0];
        for (let x = 18; x < 512; x += 36) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x + (rng() - 0.5) * 6, y + 12, 11 + rng() * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Subtle sandy walking aisle
      ctx.fillStyle = 'rgba(176,158,128,0.45)';
      ctx.fillRect(0, 240, 512, 32);
    },
  },
  garden_ornamental_gravel_zen: {
    bump: 'bump_gravel', bScale: 0.17, rough: 0.89, uv: 0.22,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5027, [226, 214, 186], [24, 22, 18], 20);
      // Fine warm cream pea gravel
      drawPebbles(ctx, rng, 5600, 1.0, 2.8, (r) => { const v = 196 + Math.floor(r() * 54); return `rgba(${v},${v - 10},${v - 28},0.60)`; });
    },
  },
  garden_orchard_grass: {
    bump: 'bump_grass', bScale: 0.14, rough: 0.92, uv: 0.10,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5028, [108, 146, 60], [34, 36, 20], 20);
      for (let x = 0; x < 512; x += 96) {
        ctx.fillStyle = 'rgba(148,186,78,0.22)';
        ctx.fillRect(x, 0, 44, 512);
      }
      drawFlowers(ctx, rng, 110, ['#f4f2e8', '#e8cf58', '#e6b8b0'], 1.6, 3.2);
    },
  },

  // ---------- NATURAL & CIVIC GROUND (6) ----------
  woodland_oak_humus: {
    bump: 'bump_humus', bScale: 0.22, rough: 0.96, uv: 0.09,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5029, [78, 62, 42], [38, 30, 20], 24);
      // Rich carpet of fallen brown/amber oak leaves + mossy patches
      drawPebbles(ctx, rng, 1200, 3.0, 8.0, () => 'rgba(64,88,42,0.42)');
      drawPebbles(ctx, rng, 2200, 2.0, 5.2, (r) => {
        const pick = r();
        if (pick < 0.4) return 'rgba(128,84,42,0.62)';
        if (pick < 0.75) return 'rgba(98,66,34,0.62)';
        return 'rgba(154,108,52,0.52)';
      });
    },
  },
  woodland_moss_bramble: {
    bump: 'bump_humus', bScale: 0.20, rough: 0.95, uv: 0.10,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5030, [58, 86, 44], [36, 44, 24], 24);
      drawPebbles(ctx, rng, 1800, 2.5, 6.8, (r) => (r() < 0.55 ? 'rgba(72,116,48,0.55)' : 'rgba(42,66,30,0.58)'));
      drawPebbles(ctx, rng, 480, 1.8, 3.8, () => 'rgba(96,68,42,0.42)');
    },
  },
  pond_bank_reeds_mud: {
    bump: 'bump_soil', bScale: 0.18, rough: 0.78, uv: 0.13,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5031, [92, 92, 72], [38, 36, 26], 24);
      // Damp silt & reed tufts
      drawPebbles(ctx, rng, 1200, 2.0, 5.5, (r) => (r() < 0.45 ? 'rgba(84,116,66,0.52)' : 'rgba(66,60,48,0.55)'));
      for (let i = 0; i < 650; i++) {
        ctx.strokeStyle = 'rgba(122,138,76,0.52)'; ctx.lineWidth = 1.6;
        const x = rng() * 512, y = rng() * 512;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rng() - 0.5) * 10, y - 10 - rng() * 14); ctx.stroke();
      }
    },
  },
  stream_riparian_bank: {
    bump: 'bump_gravel', bScale: 0.20, rough: 0.80, uv: 0.15,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5032, [82, 102, 68], [38, 40, 32], 24);
      // Smooth river pebbles + lush bank moss
      drawPebbles(ctx, rng, 1400, 2.5, 6.2, (r) => { const v = 108 + Math.floor(r() * 58); return `rgba(${v},${v + 2},${v - 4},0.55)`; });
      drawPebbles(ctx, rng, 950, 2.0, 4.8, () => 'rgba(66,112,56,0.48)');
    },
  },
  cemetery_gravel_paths: {
    bump: 'bump_gravel', bScale: 0.18, rough: 0.90, uv: 0.14,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5033, [198, 192, 178], [26, 26, 22], 22);
      drawPebbles(ctx, rng, 4600, 1.0, 3.0, (r) => { const v = 158 + Math.floor(r() * 74); return `rgba(${v},${v - 3},${v - 10},0.58)`; });
      // Subtle tidy stone path lines
      ctx.strokeStyle = 'rgba(136,132,120,0.42)'; ctx.lineWidth = 4;
      ctx.strokeRect(128, 0, 256, 512);
    },
  },
  rough_scrub_fallow: {
    bump: 'bump_grass', bScale: 0.17, rough: 0.95, uv: 0.08,
    draw(ctx, rng) {
      fillNoiseBase(ctx, 5034, [118, 118, 72], [44, 42, 26], 24);
      drawPebbles(ctx, rng, 2200, 1.6, 4.4, (r) => {
        const p = r();
        if (p < 0.35) return 'rgba(154,138,84,0.45)';
        if (p < 0.72) return 'rgba(92,114,56,0.45)';
        return 'rgba(128,96,62,0.40)';
      });
    },
  },
};

const TIER_Y_OFFSET = { dept: 0.365, local: 0.325, track: 0.285, path: 0.245 };

function buildRibbonGeo(pts, width, hFn, yOff, uvScale) {
  if (!pts || pts.length < 2) return null;
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(len / 6.0));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  dense.push(pts[pts.length - 1]);
  const pos = [], uvs = [], idx = [];
  let acc = 0;
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) acc += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let tx = next[0] - prev[0], tz = next[1] - prev[1];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    const nx = -tz * width * 0.5, nz = tx * width * 0.5;
    const lx = x - nx, lz = z - nz;
    const rx = x + nx, rz = z + nz;
    pos.push(lx, hFn(lx, lz) + yOff, lz, rx, hFn(rx, rz) + yOff, rz);
    uvs.push(acc * uvScale, 0, acc * uvScale, 1);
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

function buildPolyGeo(item, hFn, uvScale) {
  const v = item.v, t = item.t;
  if (!v || !t || t.length < 3) return null;
  const yOff = item.y ?? 0.082;
  const ca = Math.cos(item.yaw || 0), sa = Math.sin(item.yaw || 0);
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
    const a = t[i], b = t[i + 1], c = t[i + 2];
    const ax = v[a * 2], az = v[a * 2 + 1];
    let bx = v[b * 2], bz = v[b * 2 + 1];
    let cx = v[c * 2], cz = v[c * 2 + 1];
    if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) < 0) {
      const tx = bx, tz = bz; bx = cx; bz = cz; cx = tx; cz = tz;
    }
    pushSubdiv(ax, az, bx, bz, cx, cz, 2);
  }
  const pos = new Float32Array(triList.length * 9);
  const uvs = new Float32Array(triList.length * 6);
  let pOff = 0, uOff = 0;
  for (const [ax, az, bx, bz, cx, cz] of triList) {
    pos[pOff++] = ax; pos[pOff++] = hFn(ax, az) + yOff; pos[pOff++] = az;
    pos[pOff++] = bx; pos[pOff++] = hFn(bx, bz) + yOff; pos[pOff++] = bz;
    pos[pOff++] = cx; pos[pOff++] = hFn(cx, cz) + yOff; pos[pOff++] = cz;
    uvs[uOff++] = (ax * ca + az * sa) * uvScale; uvs[uOff++] = (-ax * sa + az * ca) * uvScale;
    uvs[uOff++] = (bx * ca + bz * sa) * uvScale; uvs[uOff++] = (-bx * sa + bz * ca) * uvScale;
    uvs[uOff++] = (cx * ca + cz * sa) * uvScale; uvs[uOff++] = (-cx * sa + cz * ca) * uvScale;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

function rgbStr(arr, alpha = 1.0) {
  return alpha >= 1.0
    ? `rgb(${arr[0] | 0},${arr[1] | 0},${arr[2] | 0})`
    : `rgba(${arr[0] | 0},${arr[1] | 0},${arr[2] | 0},${alpha})`;
}

function makeFastNoise256(seed) {
  const S = 256;
  const n1 = makeTileNoise(seed + 11, 8);
  const n2 = makeTileNoise(seed + 29, 24);
  const out = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      out[y * S + x] = sampleTileNoise(n1, x / S, v) * 0.60 + sampleTileNoise(n2, x / S, v) * 0.40 - 0.5;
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
    const f = noise[i] * varAmp + (rng() - 0.5) * 14;
    const o = i * 4;
    d[o] = Math.max(0, Math.min(255, br + f));
    d[o + 1] = Math.max(0, Math.min(255, bg + f * 0.96));
    d[o + 2] = Math.max(0, Math.min(255, bb + f * 0.90));
    d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

function build100GardenMaterials(recipes, bumpMaps) {
  const S = 256;
  const noisePool = [makeFastNoise256(5811), makeFastNoise256(5822), makeFastNoise256(5833), makeFastNoise256(5844)];
  const mats = {};

  const drawPeb256 = (ctx, rng, count, minR, maxR, colFn) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = colFn(rng);
      const r1 = minR + rng() * (maxR - minR);
      ctx.beginPath();
      ctx.ellipse(rng() * S, rng() * S, r1, r1 * (0.55 + rng() * 0.4), rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const drawFlw256 = (ctx, rng, count, cols, minR, maxR) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = cols[Math.floor(rng() * cols.length)];
      ctx.beginPath();
      ctx.arc(rng() * S, rng() * S, minR + rng() * (maxR - minR), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  for (const [gid, rec] of Object.entries(recipes || {})) {
    const c = document.createElement('canvas'); c.width = c.height = S;
    const ctx = c.getContext('2d');
    const rng = mulberry32(rec.sd || 5800);
    const arch = rec.a;
    const b = rec.b || [180, 172, 150];
    const ac = rec.c || [140, 134, 118];
    const mo = rec.mo || 0.15;
    const wr = rec.wr || 0.35;
    const fl = rec.fl || 0;
    const nBuf = noisePool[(rec.sd || 0) % noisePool.length];

    let bumpKey = 'bump_gravel', bScale = 0.16, rough = 0.90;

    if (arch === 'yard_crushed_limestone' || arch === 'yard_blue_grey_gravel') {
      bumpKey = 'bump_gravel'; bScale = 0.17 + (fl & 4 ? 0.04 : 0); rough = 0.89;
      paintFastBase256(ctx, nBuf, b, 30, rng);
      const pebN = 1500 + Math.floor(wr * 700);
      drawPeb256(ctx, rng, pebN, 0.8, (fl & 4) ? 2.6 : 2.0, (r) => {
        const dv = (r() - 0.5) * 58;
        return `rgba(${Math.max(30, Math.min(248, b[0] + dv)) | 0},${Math.max(30, Math.min(248, b[1] + dv)) | 0},${Math.max(24, Math.min(246, b[2] + dv)) | 0},0.62)`;
      });
      if (fl & 1) {
        // Subtle twin wheel-track compaction bands
        ctx.fillStyle = rgbStr([ac[0] * 0.85, ac[1] * 0.85, ac[2] * 0.85], 0.22);
        ctx.fillRect(0, 56, S, 34);
        ctx.fillRect(0, 166, S, 34);
      }
      if (mo > 0.16 || (fl & 2)) {
        drawPeb256(ctx, rng, Math.floor(180 + mo * 380), 1.2, 3.6, () => 'rgba(84,112,56,0.34)');
      }
    } else if (arch === 'yard_weathered_concrete') {
      bumpKey = 'bump_asphalt'; bScale = 0.09; rough = 0.84;
      paintFastBase256(ctx, nBuf, b, 24, rng);
      ctx.strokeStyle = 'rgba(72,72,68,0.52)'; ctx.lineWidth = 2.5;
      for (const p of [0, 128]) {
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(58,56,50,0.40)'; ctx.lineWidth = 1.2;
      for (let i = 0; i < 4 + Math.floor(wr * 5); i++) {
        let x = rng() * S, y = rng() * S;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let s = 0; s < 5; s++) { x += (rng() - 0.5) * 26; y += (rng() - 0.5) * 22; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      if (mo > 0.14) drawPeb256(ctx, rng, Math.floor(mo * 320), 1.0, 2.8, () => 'rgba(88,98,62,0.34)');
    } else if (arch === 'yard_farm_compacted_earth') {
      bumpKey = 'bump_soil'; bScale = 0.20; rough = 0.95;
      paintFastBase256(ctx, nBuf, b, 38, rng);
      drawPeb256(ctx, rng, 1100, 0.9, 2.6, (r) => (r() < 0.28 ? rgbStr(ac, 0.44) : rgbStr([b[0] * 0.72, b[1] * 0.70, b[2] * 0.68], 0.46)));
      if (fl & 1) {
        // Tractor tire tread ruts
        ctx.fillStyle = 'rgba(58,44,28,0.26)';
        ctx.fillRect(0, 48, S, 36); ctx.fillRect(0, 172, S, 36);
      }
      // Scattered dry straw flecks
      const strawN = 140 + Math.floor(wr * 220);
      for (let i = 0; i < strawN; i++) {
        ctx.strokeStyle = 'rgba(212,186,112,0.52)'; ctx.lineWidth = 1.2;
        const x = rng() * S, y = rng() * S, a = rng() * Math.PI;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); ctx.stroke();
      }
      if (mo > 0.20) drawPeb256(ctx, rng, Math.floor(mo * 260), 1.4, 3.8, () => 'rgba(86,104,52,0.32)');
    } else if (arch === 'yard_cobble_flagstone_patio') {
      bumpKey = 'bump_paver'; bScale = 0.18; rough = 0.86;
      ctx.fillStyle = rgbStr([ac[0] * 0.76, ac[1] * 0.76, ac[2] * 0.74]); ctx.fillRect(0, 0, S, S);
      const rows = (fl & 4) ? 5 : 6;
      const rh = S / rows;
      for (let r = 0; r < rows; r++) {
        let x = (r % 2) * -18;
        while (x < S) {
          const w = 32 + Math.floor(rng() * 38);
          const dv = (rng() - 0.5) * 42;
          ctx.fillStyle = rgbStr([Math.max(40, Math.min(235, b[0] + dv)), Math.max(38, Math.min(232, b[1] + dv * 0.94)), Math.max(32, Math.min(224, b[2] + dv * 0.88))]);
          ctx.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
          ctx.fillStyle = 'rgba(255,250,238,0.12)'; ctx.fillRect(x + 2, r * rh + 2, w - 4, 2);
          ctx.strokeStyle = 'rgba(72,66,54,0.42)'; ctx.lineWidth = 1.2;
          ctx.strokeRect(x + 2, r * rh + 2, w - 4, rh - 4);
          x += w;
        }
      }
      if (mo > 0.15 || (fl & 2)) drawPeb256(ctx, rng, Math.floor(240 + mo * 380), 0.9, 2.2, () => 'rgba(80,104,50,0.40)');
    } else if (arch === 'yard_modern_paver_patio') {
      bumpKey = 'bump_paver'; bScale = 0.14; rough = 0.80;
      ctx.fillStyle = rgbStr([ac[0] * 0.68, ac[1] * 0.68, ac[2] * 0.70]); ctx.fillRect(0, 0, S, S);
      const rh = (fl & 4) ? 32 : 42;
      const cw = (fl & 1) ? 48 : 64;
      for (let r = 0; r < Math.ceil(S / rh); r++) {
        const ox = (r % 2) * (cw * 0.5);
        for (let col = -1; col <= Math.ceil(S / cw); col++) {
          const dv = (rng() - 0.5) * 28;
          ctx.fillStyle = rgbStr([Math.max(48, Math.min(238, b[0] + dv)), Math.max(48, Math.min(238, b[1] + dv)), Math.max(48, Math.min(238, b[2] + dv))]);
          ctx.fillRect(col * cw + ox + 1.5, r * rh + 1.5, cw - 3, rh - 3);
        }
      }
      if (mo > 0.22) drawPeb256(ctx, rng, Math.floor(mo * 220), 0.8, 1.8, () => 'rgba(84,104,58,0.30)');
    } else if (arch === 'garden_manicured_lawn') {
      bumpKey = 'bump_grass'; bScale = 0.10; rough = 0.90;
      paintFastBase256(ctx, nBuf, b, 24, rng);
      const bandW = (fl & 4) ? 32 : 42;
      for (let y = 0; y < S; y += bandW) {
        ctx.fillStyle = (Math.floor(y / bandW) % 2 === 0) ? 'rgba(136,196,86,0.22)' : 'rgba(54,104,38,0.20)';
        ctx.fillRect(0, y, S, bandW);
      }
      drawPeb256(ctx, rng, 950, 0.7, 1.5, (r) => rgbStr([b[0] * 0.82, Math.min(235, b[1] + r() * 34), b[2] * 0.80], 0.36));
      if (fl & 2) drawFlw256(ctx, rng, 28, ['#f4f4ea', '#f0dc66'], 1.0, 1.8);
    } else if (arch === 'garden_country_meadow_lawn') {
      bumpKey = 'bump_grass'; bScale = 0.14; rough = 0.93;
      paintFastBase256(ctx, nBuf, b, 36, rng);
      drawPeb256(ctx, rng, 1050, 0.8, 2.2, (r) => (r() < 0.34 ? rgbStr(ac, 0.42) : rgbStr([b[0] * 0.74, b[1] * 0.78, b[2] * 0.70], 0.40)));
      if (fl & 8) {
        // Warm summer dry-grass flecks
        drawPeb256(ctx, rng, 260, 1.2, 3.2, () => 'rgba(176,162,92,0.34)');
      }
      drawFlw256(ctx, rng, 36 + Math.floor(wr * 60), ['#f6f4ea', '#f0dc64', '#e8d4dc'], 1.1, 2.2);
    } else if (arch === 'garden_flowerbed_mulch') {
      bumpKey = 'bump_humus'; bScale = 0.22; rough = 0.95;
      paintFastBase256(ctx, nBuf, b, 28, rng);
      drawPeb256(ctx, rng, 850, 1.4, 3.8, (r) => (r() < 0.5 ? rgbStr([b[0] + 24, b[1] + 16, b[2] + 8], 0.66) : rgbStr([b[0] * 0.72, b[1] * 0.70, b[2] * 0.66], 0.70)));
      drawFlw256(ctx, rng, 85, ['#386830', '#4a7e3c', '#2e5828'], 3.2, 7.2);
      const cMain = rgbStr(ac);
      const cLight = rgbStr([Math.min(250, ac[0] + 30), Math.min(250, ac[1] + 28), Math.min(250, ac[2] + 28)]);
      drawFlw256(ctx, rng, 55 + Math.floor(wr * 45), [cMain, cLight, '#f2ecde'], 2.0, 4.2);
    } else if (arch === 'garden_potager_rows') {
      bumpKey = 'bump_soil'; bScale = 0.22; rough = 0.94;
      paintFastBase256(ctx, nBuf, b, 26, rng);
      const bedPitch = (fl & 4) ? 42 : 36;
      const greens = [rgbStr(ac), '#5c943e', '#3d6e32', '#74a24a'];
      for (let y = 14; y < S; y += bedPitch) {
        ctx.fillStyle = 'rgba(56,40,26,0.62)';
        ctx.fillRect(0, y - 6, S, bedPitch * 0.64);
        const col = greens[(Math.floor(y / bedPitch) + (fl & 3)) % greens.length];
        for (let x = 10; x < S; x += 20) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x + (rng() - 0.5) * 4, y + 6, 5.5 + rng() * 3.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = (fl & 4) ? 'rgba(202,178,108,0.44)' : 'rgba(176,158,128,0.45)';
      ctx.fillRect(0, 118, S, 18);
    } else if (arch === 'garden_ornamental_gravel_zen') {
      bumpKey = 'bump_gravel'; bScale = 0.17; rough = 0.89;
      paintFastBase256(ctx, nBuf, b, 22, rng);
      drawPeb256(ctx, rng, 1900, 0.7, 2.0, (r) => {
        const dv = (r() - 0.5) * 46;
        return `rgba(${Math.max(40, Math.min(252, b[0] + dv)) | 0},${Math.max(40, Math.min(250, b[1] + dv)) | 0},${Math.max(36, Math.min(246, b[2] + dv)) | 0},0.62)`;
      });
      if (fl & 1) {
        ctx.strokeStyle = rgbStr([ac[0] * 0.88, ac[1] * 0.88, ac[2] * 0.86], 0.28);
        ctx.lineWidth = 2;
        for (let y = 8; y < S; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke(); }
      }
    } else {
      // garden_orchard_grass
      bumpKey = 'bump_grass'; bScale = 0.14; rough = 0.92;
      paintFastBase256(ctx, nBuf, b, 30, rng);
      for (let x = 0; x < S; x += 48) {
        ctx.fillStyle = 'rgba(148,186,78,0.22)';
        ctx.fillRect(x, 0, 22, S);
      }
      drawFlw256(ctx, rng, 65, ['#f4f2e8', '#e8cf58', '#e6b8b0'], 1.2, 2.4);
    }

    mats[gid] = new THREE.MeshStandardMaterial({
      map: finishTex(c, false),
      bumpMap: bumpMaps[bumpKey],
      bumpScale: bScale,
      roughness: rough,
      metalness: 0.02,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }
  return mats;
}

export async function loadAndBuildLayer5(parentGroup, initialHeightFn, onProgress = () => {}) {
  onProgress?.('Génération Layer 5 (122 textures procédurales + 6 PBR)…', 96);
  const data = await fetch('./data/layer5_1km.json?v=3d32').then((r) => {
    if (!r.ok) throw new Error('layer5_1km.json ' + r.status);
    return r.json();
  });

  // Build 6 PBR bump maps + 22 road/verge/natural 512px textures + 100 unique Jardins & Abords 256px textures!
  const bumpMaps = buildBumpMaps();
  const has100Gardens = Boolean(data.gardens_recipes && Object.keys(data.gardens_recipes).length);
  const mats = {};
  let seedIdx = 0;
  for (const [tid, def] of Object.entries(SURFACE_DEFS)) {
    if (has100Gardens && (tid.startsWith('yard_') || tid.startsWith('garden_'))) continue;
    const [c, ctx] = newCanvas();
    def.draw(ctx, mulberry32(5500 + (seedIdx++) * 131));
    mats[tid] = new THREE.MeshStandardMaterial({
      map: finishTex(c, false),
      bumpMap: bumpMaps[def.bump],
      bumpScale: def.bScale,
      roughness: def.rough,
      metalness: 0.02,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: tid.startsWith('d962') || tid.startsWith('village_') || tid.startsWith('rural_') || tid.startsWith('d109') ? -4 : -2,
      polygonOffsetUnits: -2,
    });
  }
  if (has100Gardens) {
    Object.assign(mats, build100GardenMaterials(data.gardens_recipes, bumpMaps));
  }

  const grpRoads = new THREE.Group(); grpRoads.name = 'L5_DetailedRoads';
  const grpRoadsides = new THREE.Group(); grpRoadsides.name = 'L5_Roadsides';
  const grpGardens = new THREE.Group(); grpGardens.name = 'L5_GardensAndYards';
  const grpNatural = new THREE.Group(); grpNatural.name = 'L5_NaturalGround';
  grpNatural.renderOrder = 1;
  grpGardens.renderOrder = 2;
  grpRoadsides.renderOrder = 4;
  grpRoads.renderOrder = 5;
  parentGroup.add(grpNatural, grpGardens, grpRoadsides, grpRoads);
  parentGroup.visible = true;

  let l5UserVisible = true;
  let l5HiddenByOpaqueRef = false;
  function syncL5Vis() {
    parentGroup.visible = l5UserVisible && !l5HiddenByOpaqueRef;
  }

  function clearGroup(g) {
    while (g.children.length) {
      const ch = g.children.pop();
      if (ch.geometry) ch.geometry.dispose();
    }
  }

  function addBatched(buckets, targetGrp) {
    for (const [tid, geoms] of Object.entries(buckets)) {
      if (!geoms.length || !mats[tid]) continue;
      const merged = mergeGeos(geoms);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mats[tid]);
      mesh.receiveShadow = true;
      targetGrp.add(mesh);
    }
  }

  function buildAll(hFn) {
    [grpRoads, grpRoadsides, grpGardens, grpNatural].forEach(clearGroup);

    const roadBuckets = {};
    for (const r of data.roads || []) {
      const def = SURFACE_DEFS[r.tex];
      if (!def) continue;
      const yOff = TIER_Y_OFFSET[r.tier] ?? 0.30;
      const g = buildRibbonGeo(r.pts, r.w || 4.0, hFn, yOff, def.uv);
      if (g) (roadBuckets[r.tex] ||= []).push(g);
    }
    addBatched(roadBuckets, grpRoads);

    const rsBuckets = {};
    for (const rs of data.roadsides || []) {
      const def = SURFACE_DEFS[rs.tex];
      if (!def) continue;
      const g = buildRibbonGeo(rs.pts, rs.w || 1.5, hFn, 0.215, def.uv);
      if (g) (rsBuckets[rs.tex] ||= []).push(g);
    }
    addBatched(rsBuckets, grpRoadsides);

    const gyBuckets = {};
    for (const gy of data.gardens_yards || []) {
      const uv = SURFACE_DEFS[gy.tex]?.uv ?? data.gardens_recipes?.[gy.tex]?.uv;
      if (!uv || !mats[gy.tex]) continue;
      const g = buildPolyGeo(gy, hFn, uv);
      if (g) (gyBuckets[gy.tex] ||= []).push(g);
    }
    addBatched(gyBuckets, grpGardens);

    const natBuckets = {};
    for (const ng of data.natural_ground || []) {
      const def = SURFACE_DEFS[ng.tex];
      if (!def) continue;
      const g = buildPolyGeo(ng, hFn, def.uv);
      if (g) (natBuckets[ng.tex] ||= []).push(g);
    }
    addBatched(natBuckets, grpNatural);
  }

  buildAll(initialHeightFn);

  function setVisible(v) {
    l5UserVisible = Boolean(v);
    syncL5Vis();
  }

  function setHiddenByOpaqueRef(hidden) {
    l5HiddenByOpaqueRef = Boolean(hidden);
    syncL5Vis();
  }

  function setSubLayerVisibility(key, v) {
    if (key === 'roads') grpRoads.visible = v;
    else if (key === 'roadsides') grpRoadsides.visible = v;
    else if (key === 'gardens_yards') grpGardens.visible = v;
    else if (key === 'natural_ground') grpNatural.visible = v;
  }

  function refreshHeights(heightFn) {
    buildAll(heightFn);
  }

  const surfCount = Object.keys(mats).length;
  const bumpCount = Object.keys(bumpMaps).length;
  return {
    meta: {
      ...(data.meta || {}),
      surface_texture_count: surfCount,
      bump_map_count: bumpCount,
      total_texture_count: surfCount + bumpCount,
    },
    setVisible,
    setHiddenByOpaqueRef,
    setSubLayerVisibility,
    refreshHeights,
  };
}
