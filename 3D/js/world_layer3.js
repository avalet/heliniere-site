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

function addWingGeometry(buckets, b, wing, heightFn, isOverlap) {
  const [wx, wz, len, wid, yaw] = wing;
  const target = isOverlap ? buckets.overlap : buckets.main;
  const hl = len * 0.5, hw = wid * 0.5;
  const ca = Math.cos(yaw), sa = Math.sin(yaw);

  // Sample corners + center terrain height so buildings stay firmly seated on slopes
  const cornerPts = [
    [wx, wz],
    [wx + hl * ca - hw * sa, wz + hl * sa + hw * ca],
    [wx - hl * ca - hw * sa, wz - hl * sa + hw * ca],
    [wx + hl * ca + hw * sa, wz + hl * sa - hw * ca],
    [wx - hl * ca + hw * sa, wz - hl * sa - hw * ca],
  ];
  const elevs = cornerPts.map(([x, z]) => heightFn(x, z)).sort((a, c) => a - c);
  const minY = elevs[0];
  const medY = elevs[2];
  const botY = minY - 2.6;
  const eaveY = medY + (b.eave || 4.0);
  const ridgeY = medY + (b.ridge || (b.eave || 4.0) + 1.8);
  const rise = Math.max(0.4, ridgeY - eaveY);
  const wallH = Math.max(1.2, eaveY - botY);
  const wallKey = b.wall || 'stone';
  const roofKey = b.mat || 'slate';

  const ov = b.roof === 'arch' ? 0.0 : 0.38;

  if (b.roof === 'arch') {
    // Arched translucent greenhouse tunnel + curved hoop ribs + concrete curb base
    const curb = new THREE.BoxGeometry(len, 0.55 + (medY - botY), wid);
    curb.translate(0, botY + (0.55 + (medY - botY)) * 0.5, 0);
    xformGeo(curb, wx, wz, yaw);
    target.walls.concrete.push(curb);

    const segs = 12;
    const archBaseY = medY + 0.55;
    const archH = Math.max(2.6, (b.ridge || 4.4) - 0.55);
    const pos = []; const uvs = []; const idx = [];
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI;
      const z = Math.cos(th) * hw;
      const y = archBaseY + Math.sin(th) * archH;
      pos.push(-hl, y, z, hl, y, z);
      uvs.push(0, (i / segs) * 2.0, len * 0.14, (i / segs) * 2.0);
      if (i < segs) {
        const a = i * 2, c = a + 2;
        idx.push(a, a + 1, c, a + 1, c + 1, c);
      }
    }
    const ag = new THREE.BufferGeometry();
    ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    ag.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    ag.setIndex(idx);
    ag.computeVertexNormals();
    xformGeo(ag, wx, wz, yaw);
    target.roofs.greenhouse.push(ag);

    // End caps
    for (const sx of [-hl, hl]) {
      const cap = new THREE.Shape();
      cap.moveTo(-hw, 0);
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI;
        cap.lineTo(Math.cos(th) * hw, Math.sin(th) * archH);
      }
      cap.closePath();
      const cg = new THREE.ShapeGeometry(cap, 1);
      cg.rotateY(sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      cg.translate(sx, archBaseY, 0);
      xformGeo(cg, wx, wz, yaw);
      target.roofs.greenhouse.push(cg);
    }

    // Metallic hoop ribs every ~3.5 m
    const ribCount = Math.max(3, Math.floor(len / 3.5) + 1);
    for (let r = 0; r < ribCount; r++) {
      const rx = -hl + (r / (ribCount - 1)) * len;
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI;
        pts.push(new THREE.Vector3(rx, archBaseY + Math.sin(th) * (archH + 0.04), Math.cos(th) * (hw + 0.04)));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.TubeGeometry(curve, 12, 0.08, 4, false);
      xformGeo(tube, wx, wz, yaw);
      target.details.metalTrim.push(tube);
    }
    return;
  }

  // Standard 4 facade walls with world-scaled UVs (zero stretched windows!)
  const uLen = Math.max(1, Math.round((len / 8.0) * 2) / 2);
  const uWid = Math.max(1, Math.round((wid / 8.0) * 2) / 2);
  const vWall = Math.max(0.8, Math.round((wallH / 6.2) * 2) / 2);
  const wFaces = [
    makeQuadGeo([-hl, botY, hw], [hl, botY, hw], [hl, eaveY, hw], [-hl, eaveY, hw], 0, 0, uLen, vWall),
    makeQuadGeo([hl, botY, -hw], [-hl, botY, -hw], [-hl, eaveY, -hw], [hl, eaveY, -hw], 0, 0, uLen, vWall),
    makeQuadGeo([hl, botY, hw], [hl, botY, -hw], [hl, eaveY, -hw], [hl, eaveY, hw], 0, 0, uWid, vWall),
    makeQuadGeo([-hl, botY, -hw], [-hl, botY, hw], [-hl, eaveY, hw], [-hl, eaveY, -hw], 0, 0, uWid, vWall),
  ];
  for (const wf of wFaces) {
    xformGeo(wf, wx, wz, yaw);
    target.walls[wallKey].push(wf);
  }

  const rhl = hl + ov;
  const rhw = hw + ov;
  const ruLen = (len + ov * 2) * 0.18;
  const rvSlope = Math.hypot(rhw, rise) * 0.22;

  if (b.roof === 'hip') {
    const ridgeHalf = Math.max(0.4, hl - hw * 0.72);
    const ruRidge = (ridgeHalf * 2) * 0.18;
    const f1 = makeQuadGeo([-rhl, eaveY, rhw], [rhl, eaveY, rhw], [ridgeHalf, ridgeY, 0], [-ridgeHalf, ridgeY, 0], 0, 0, ruLen, rvSlope);
    const f2 = makeQuadGeo([rhl, eaveY, -rhw], [-rhl, eaveY, -rhw], [-ridgeHalf, ridgeY, 0], [ridgeHalf, ridgeY, 0], 0, 0, ruLen, rvSlope);
    const e1 = makeTriGeo([rhl, eaveY, rhw], [rhl, eaveY, -rhw], [ridgeHalf, ridgeY, 0], 0, 0, ruLen * 0.5, 0, ruLen * 0.25, rvSlope);
    const e2 = makeTriGeo([-rhl, eaveY, -rhw], [-rhl, eaveY, rhw], [-ridgeHalf, ridgeY, 0], 0, 0, ruLen * 0.5, 0, ruLen * 0.25, rvSlope);
    for (const f of [f1, f2, e1, e2]) {
      xformGeo(f, wx, wz, yaw);
      target.roofs[roofKey].push(f);
    }
    const rCap = new THREE.BoxGeometry(Math.max(0.6, ridgeHalf * 2 + 0.12), 0.18, 0.28);
    rCap.translate(0, ridgeY + 0.05, 0);
    xformGeo(rCap, wx, wz, yaw);
    target.details.ridgeTrim.push(rCap);
  } else if (b.roof === 'shed') {
    const f1 = makeQuadGeo([-rhl, eaveY, rhw], [rhl, eaveY, rhw], [rhl, ridgeY, -rhw], [-rhl, ridgeY, -rhw], 0, 0, ruLen, rvSlope * 1.4);
    xformGeo(f1, wx, wz, yaw);
    target.roofs[roofKey].push(f1);
    const t1 = makeTriGeo([hl, eaveY, hw], [hl, eaveY, -hw], [hl, ridgeY, -hw], 0, 0, uWid, 0, uWid, rise * 0.2);
    const t2 = makeTriGeo([-hl, eaveY, -hw], [-hl, eaveY, hw], [-hl, ridgeY, -hw], 0, 0, uWid, 0, 0, rise * 0.2);
    xformGeo(t1, wx, wz, yaw); xformGeo(t2, wx, wz, yaw);
    target.walls[wallKey].push(t1, t2);
  } else {
    // True pitched gable roof + overhanging eaves + triangular gable end walls + ridge cap
    const s1 = makeQuadGeo([-rhl, eaveY, rhw], [rhl, eaveY, rhw], [rhl, ridgeY, 0], [-rhl, ridgeY, 0], 0, 0, ruLen, rvSlope);
    const s2 = makeQuadGeo([rhl, eaveY, -rhw], [-rhl, eaveY, -rhw], [-rhl, ridgeY, 0], [rhl, ridgeY, 0], 0, 0, ruLen, rvSlope);
    xformGeo(s1, wx, wz, yaw); xformGeo(s2, wx, wz, yaw);
    target.roofs[roofKey].push(s1, s2);

    const g1 = makeTriGeo([hl, eaveY, hw], [hl, eaveY, -hw], [hl, ridgeY, 0], 0, 0, uWid, 0, uWid * 0.5, rise * 0.22);
    const g2 = makeTriGeo([-hl, eaveY, -hw], [-hl, eaveY, hw], [-hl, ridgeY, 0], 0, 0, uWid, 0, uWid * 0.5, rise * 0.22);
    xformGeo(g1, wx, wz, yaw); xformGeo(g2, wx, wz, yaw);
    target.walls[wallKey].push(g1, g2);

    const rCap = new THREE.BoxGeometry(rhl * 2, 0.18, 0.30);
    rCap.translate(0, ridgeY + 0.05, 0);
    xformGeo(rCap, wx, wz, yaw);
    target.details.ridgeTrim.push(rCap);
  }

  // Chimneys (Mayenne stone/brick rectangular stacks protruding 1.1 m above ridge)
  const chimN = b.chim || 0;
  for (let i = 0; i < chimN; i++) {
    const cxOff = chimN === 1 ? -hl * 0.45 : (i === 0 ? -hl * 0.55 : hl * 0.55);
    const cg = new THREE.BoxGeometry(0.95, rise + 1.15, 0.72);
    cg.translate(cxOff, ridgeY + 1.1 - (rise + 1.15) * 0.5, 0.1);
    xformGeo(cg, wx, wz, yaw);
    target.details.chimney.push(cg);
    const capG = new THREE.BoxGeometry(1.15, 0.14, 0.90);
    capG.translate(cxOff, ridgeY + 1.15, 0.1);
    xformGeo(capG, wx, wz, yaw);
    target.details.ridgeTrim.push(capG);
  }

  // Dormers (lucarnes) on slate residential gable roofs
  const dormN = b.dorm || 0;
  if (dormN > 0 && b.roof === 'gable') {
    for (let i = 0; i < dormN; i++) {
      const dxOff = dormN === 1 ? 0 : (i === 0 ? -hl * 0.36 : hl * 0.36);
      const dyBase = eaveY + rise * 0.25;
      const dBox = new THREE.BoxGeometry(1.55, 1.35, 1.75);
      dBox.translate(dxOff, dyBase + 0.68, hw * 0.56);
      xformGeo(dBox, wx, wz, yaw);
      target.walls[wallKey].push(dBox);
      const dRoofL = makeQuadGeo([dxOff - 0.9, dyBase + 1.35, hw * 0.56 + 0.98], [dxOff - 0.9, dyBase + 1.35, hw * 0.56 - 0.95], [dxOff, dyBase + 1.98, hw * 0.56 - 0.95], [dxOff, dyBase + 1.98, hw * 0.56 + 0.98], 0, 0, 0.5, 0.5);
      const dRoofR = makeQuadGeo([dxOff + 0.9, dyBase + 1.35, hw * 0.56 - 0.95], [dxOff + 0.9, dyBase + 1.35, hw * 0.56 + 0.98], [dxOff, dyBase + 1.98, hw * 0.56 + 0.98], [dxOff, dyBase + 1.98, hw * 0.56 - 0.95], 0, 0, 0.5, 0.5);
      xformGeo(dRoofL, wx, wz, yaw); xformGeo(dRoofR, wx, wz, yaw);
      target.roofs.slate.push(dRoofL, dRoofR);
    }
  }
}

export async function loadAndBuildLayer3(layer3Group, getTerrainHeight, onProgress = () => {}) {
  onProgress('Chargement Layer 3 (toits LiDAR, façades, silos & repères)…', 92);
  const data = await fetch('./data/layer3_1km.json?v=3d8').then(r => {
    if (!r.ok) throw new Error('layer3_1km.json ' + r.status);
    return r.json();
  });

  const buildings3dGroup = new THREE.Group(); buildings3dGroup.name = 'Layer3_Buildings';
  const overlapBuildings3dGroup = new THREE.Group(); overlapBuildings3dGroup.name = 'Layer3_Buildings_SimOverlap';
  const farmStructuresGroup = new THREE.Group(); farmStructuresGroup.name = 'Layer3_FarmStructures';
  const landmarksGroup = new THREE.Group(); landmarksGroup.name = 'Layer3_Landmarks';
  layer3Group.add(buildings3dGroup, overlapBuildings3dGroup, farmStructuresGroup, landmarksGroup);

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

  function flushBucket(bucket, parent) {
    for (const [k, geoms] of Object.entries(bucket.walls)) {
      const mg = mergeGeos(geoms);
      if (mg) {
        const m = new THREE.Mesh(mg, wallMats[k]);
        m.castShadow = true; m.receiveShadow = true;
        parent.add(m);
      }
    }
    for (const [k, geoms] of Object.entries(bucket.roofs)) {
      const mg = mergeGeos(geoms);
      if (mg) {
        const m = new THREE.Mesh(mg, roofMats[k]);
        m.castShadow = k !== 'greenhouse'; m.receiveShadow = true;
        parent.add(m);
      }
    }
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

  function rebuildAll(heightFn) {
    clearGroup(buildings3dGroup);
    clearGroup(overlapBuildings3dGroup);
    const buckets = { main: makeBucket(), overlap: makeBucket() };
    for (const b of (data.buildings || [])) {
      const wings = b.wings || [[b.cx, b.cz, b.len, b.wid, b.yaw]];
      const isOv = Boolean(b.simOverlap);
      for (const w of wings) {
        addWingGeometry(buckets, b, w, heightFn, isOv);
      }
    }
    flushBucket(buckets.main, buildings3dGroup);
    flushBucket(buckets.overlap, overlapBuildings3dGroup);
    buildFarmStructures(heightFn);
    buildLandmarks(heightFn);
  }

  rebuildAll(getTerrainHeight);
  layer3Group.visible = true;
  onProgress('Layer 3 prêt !', 99);

  return {
    meta: data.meta,
    refreshHeights: rebuildAll,
    setVisible(v) {
      layer3Group.visible = v;
    },
    setSubLayerVisibility(key, v) {
      if (key === 'buildings') {
        buildings3dGroup.visible = v;
        if (!overlapBuildings3dGroup.userData.hiddenBySim) {
          overlapBuildings3dGroup.visible = v;
        }
      } else if (key === 'farm') farmStructuresGroup.visible = v;
      else if (key === 'landmarks') landmarksGroup.visible = v;
    },
    setFarmSimActive(active) {
      overlapBuildings3dGroup.userData.hiddenBySim = active;
      overlapBuildings3dGroup.visible = active ? false : buildings3dGroup.visible;
    },
    groups: { buildings3dGroup, overlapBuildings3dGroup, farmStructuresGroup, landmarksGroup },
  };
}
