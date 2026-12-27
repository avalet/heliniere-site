/* Domaine — Paired Procedural PBR Texture Library (Albedo + Bump + Roughness + Water + Foliage + Contact AO) */
import * as THREE from "three";

const texCache = new Map();
const pbrCache = new Map();

function seededRand(seed) {
  let s = (Math.abs(Math.floor(seed)) || 1) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function makeCanvas(size = 256) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return [c, c.getContext("2d")];
}

function finishTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function hexToRgb(hex) {
  const n = parseInt(String(hex || "#cccccc").replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbStr(r, g, b, a = 1) {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return a < 1 ? `rgba(${cr},${cg},${cb},${a})` : `rgb(${cr},${cg},${cb})`;
}

function jitterColor(baseHex, rnd, amt = 16) {
  const [r, g, b] = hexToRgb(baseHex);
  const d = (rnd() - 0.5) * 2 * amt;
  return rgbStr(r + d, g + d * 0.94, b + d * 0.88);
}

/* ---------- PAIRED PBR STONE / ASHLAR / COLOMBAGE ---------- */
export function getStonePBR(stone = "tuffeau", baseHex = "#ede2c8", mortarHex = "#cfc2a5", seed = 7, rep = [2, 1]) {
  const key = `spbr:${stone}:${baseHex}:${mortarHex}:${seed}:${rep.join("x")}`;
  if (pbrCache.has(key)) return pbrCache.get(key);

  const sz = 256;
  const [cCol, ctxC] = makeCanvas(sz);
  const [cBmp, ctxB] = makeCanvas(sz);
  const [cRgh, ctxR] = makeCanvas(sz);
  const rnd = seededRand(seed);

  if (stone === "colombage") {
    ctxC.fillStyle = baseHex;
    ctxC.fillRect(0, 0, sz, sz);
    ctxB.fillStyle = "#909090";
    ctxB.fillRect(0, 0, sz, sz);
    ctxR.fillStyle = "#e0e0e0";
    ctxR.fillRect(0, 0, sz, sz);

    // Lime plaster grain & soft weathering
    for (let i = 0; i < 650; i++) {
      const x = rnd() * sz, y = rnd() * sz, w = 3 + rnd() * 10, h = 3 + rnd() * 10;
      ctxC.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.065)" : "rgba(110,88,60,0.055)";
      ctxC.fillRect(x, y, w, h);
      const b = 128 + Math.round((rnd() - 0.5) * 40);
      ctxB.fillStyle = rgbStr(b, b, b);
      ctxB.fillRect(x, y, w, h);
    }

    const drawBeam = (x, y, w, h) => {
      ctxC.fillStyle = jitterColor(mortarHex, rnd, 8);
      ctxC.fillRect(x, y, w, h);
      ctxC.fillStyle = "rgba(0,0,0,0.18)";
      ctxC.fillRect(x, y + h - 2, w, 2);
      ctxB.fillStyle = "#e8e8e8";
      ctxB.fillRect(x, y, w, h);
      ctxR.fillStyle = "#b8b8b8";
      ctxR.fillRect(x, y, w, h);
    };
    drawBeam(0, 0, sz, 15);
    drawBeam(0, 120, sz, 15);
    drawBeam(0, 241, sz, 15);
    [0, 58, 120, 182, 241].forEach((x) => drawBeam(x, 0, 15, sz));

    // Diagonal oak braces
    ctxC.strokeStyle = mortarHex; ctxC.lineWidth = 12;
    ctxB.strokeStyle = "#e0e0e0"; ctxB.lineWidth = 12;
    ctxR.strokeStyle = "#b8b8b8"; ctxR.lineWidth = 12;
    for (const ctx of [ctxC, ctxB, ctxR]) {
      ctx.beginPath();
      ctx.moveTo(8, 242); ctx.lineTo(64, 128);
      ctx.moveTo(248, 242); ctx.lineTo(190, 128);
      ctx.moveTo(66, 10); ctx.lineTo(126, 124);
      ctx.moveTo(190, 10); ctx.lineTo(128, 124);
      ctx.stroke();
    }
  } else {
    // Carved French ashlar / brick-and-stone masonry with beveled edges
    ctxC.fillStyle = mortarHex; ctxC.fillRect(0, 0, sz, sz);
    ctxB.fillStyle = "#484848"; ctxB.fillRect(0, 0, sz, sz);
    ctxR.fillStyle = "#ededed"; ctxR.fillRect(0, 0, sz, sz);

    const rows = stone === "brick_stone" ? 12 : 8;
    const cols = stone === "brick_stone" ? 6 : 4;
    const rh = sz / rows;
    const cw = sz / cols;
    const [br, bg, bb] = hexToRgb(baseHex);

    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      const isBand = stone === "brick_stone" && (r % 4 === 0);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off + 1.8;
        const y = r * rh + 1.8;
        const bw = cw - 3.6;
        const bh = rh - 3.6;

        const blockCol = isBand ? jitterColor("#ece2cc", rnd, 10) : jitterColor(baseHex, rnd, 15);
        ctxC.fillStyle = blockCol;
        ctxC.fillRect(x, y, bw, bh);

        // Top-left bevel highlight & bottom-right shadow
        ctxC.fillStyle = "rgba(255,252,240,0.16)";
        ctxC.fillRect(x, y, bw, 2);
        ctxC.fillRect(x, y, 2, bh);
        ctxC.fillStyle = "rgba(38,28,16,0.16)";
        ctxC.fillRect(x, y + bh - 2, bw, 2);
        ctxC.fillRect(x + bw - 2, y, 2, bh);

        // Subtle weathering speckles / pores
        for (let k = 0; k < 14; k++) {
          const sx = x + rnd() * (bw - 3);
          const sy = y + rnd() * (bh - 3);
          ctxC.fillStyle = rnd() > 0.45 ? "rgba(255,255,255,0.075)" : rgbStr(br * 0.65, bg * 0.62, bb * 0.58, 0.14);
          ctxC.fillRect(sx, sy, 2 + rnd() * 3, 1.5 + rnd() * 2);
        }

        // Subtle moss/damp darkening near bottom edge of random blocks
        if (rnd() > 0.72) {
          ctxC.fillStyle = "rgba(62,74,48,0.09)";
          ctxC.fillRect(x, y + bh * 0.7, bw, bh * 0.3);
        }

        const bv = 195 + Math.round((rnd() - 0.5) * 32);
        ctxB.fillStyle = rgbStr(bv, bv, bv);
        ctxB.fillRect(x, y, bw, bh);
        const rv = 185 + Math.round((rnd() - 0.5) * 36);
        ctxR.fillStyle = rgbStr(rv, rv, rv);
        ctxR.fillRect(x, y, bw, bh);
      }
    }
  }

  const res = {
    map: finishTex(cCol, rep[0], rep[1], true),
    bumpMap: finishTex(cBmp, rep[0], rep[1], false),
    roughnessMap: finishTex(cRgh, rep[0], rep[1], false),
  };
  pbrCache.set(key, res);
  return res;
}

/* ---------- PAIRED PBR ROOF TILES ---------- */
export function getRoofPBR(kind = "slate", baseHex = "#3d4654", seed = 31, rep = [3, 2]) {
  const key = `rpbr:${kind}:${baseHex}:${seed}:${rep.join("x")}`;
  if (pbrCache.has(key)) return pbrCache.get(key);

  const sz = 256;
  const [cCol, ctxC] = makeCanvas(sz);
  const [cBmp, ctxB] = makeCanvas(sz);
  const [cRgh, ctxR] = makeCanvas(sz);
  const rnd = seededRand(seed);

  ctxC.fillStyle = baseHex; ctxC.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = "#888888"; ctxB.fillRect(0, 0, sz, sz);
  ctxR.fillStyle = "#a8a8a8"; ctxR.fillRect(0, 0, sz, sz);

  if (kind === "slate" || kind === "shingle") {
    const rows = 16, cols = 10;
    const rh = sz / rows, cw = sz / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off + 0.8;
        const y = r * rh + 0.6;
        ctxC.fillStyle = jitterColor(baseHex, rnd, kind === "slate" ? 14 : 20);
        ctxC.fillRect(x, y, cw - 1.6, rh - 1.2);
        // Subtle mineral sheen / lichen flecks
        if (rnd() > 0.84) {
          ctxC.fillStyle = "rgba(182,175,112,0.14)";
          ctxC.fillRect(x + 2, y + 3, 5 + rnd() * 6, 4);
        }
        ctxC.fillStyle = "rgba(0,0,0,0.3)";
        ctxC.fillRect(x, y + rh - 2.6, cw - 1.6, 2);
        ctxC.fillStyle = "rgba(255,255,255,0.12)";
        ctxC.fillRect(x, y, cw - 1.6, 1.2);

        const gradB = ctxB.createLinearGradient(0, y, 0, y + rh);
        gradB.addColorStop(0, "#7a7a7a");
        gradB.addColorStop(0.88, "#ebebeb");
        gradB.addColorStop(1, "#303030");
        ctxB.fillStyle = gradB;
        ctxB.fillRect(x, y, cw - 1.4, rh - 0.8);

        const rv = 115 + Math.round((rnd() - 0.5) * 42);
        ctxR.fillStyle = rgbStr(rv, rv, rv);
        ctxR.fillRect(x, y, cw - 1.4, rh - 0.8);
      }
    }
  } else if (kind === "canal") {
    const cols = 12;
    const cw = sz / cols;
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      ctxC.fillStyle = jitterColor(baseHex, rnd, 19);
      ctxC.fillRect(x, 0, cw, sz);
      const gradC = ctxC.createLinearGradient(x, 0, x + cw, 0);
      gradC.addColorStop(0, "rgba(0,0,0,0.3)");
      gradC.addColorStop(0.45, "rgba(255,235,205,0.2)");
      gradC.addColorStop(1, "rgba(0,0,0,0.32)");
      ctxC.fillStyle = gradC;
      ctxC.fillRect(x, 0, cw, sz);

      const gradB = ctxB.createLinearGradient(x, 0, x + cw, 0);
      gradB.addColorStop(0, "#383838");
      gradB.addColorStop(0.5, "#efefef");
      gradB.addColorStop(1, "#383838");
      ctxB.fillStyle = gradB;
      ctxB.fillRect(x, 0, cw, sz);

      for (let r = 0; r < 6; r++) {
        ctxC.fillStyle = "rgba(0,0,0,0.22)";
        ctxC.fillRect(x, r * (sz / 6), cw, 2);
        ctxB.fillStyle = "#282828";
        ctxB.fillRect(x, r * (sz / 6), cw, 2);
      }
      ctxR.fillStyle = rgbStr(160 + (rnd() - 0.5) * 40, 160, 160);
      ctxR.fillRect(x, 0, cw, sz);
    }
  } else if (kind === "burgundy") {
    const colors = ["#b84f2b", "#d9a23b", "#2d5a3b", "#3a2e25"];
    const step = 32;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctxC.fillStyle = colors[(x + y) % colors.length];
        ctxC.fillRect(x * step, y * step, step, step);
        ctxC.strokeStyle = "rgba(0,0,0,0.22)";
        ctxC.strokeRect(x * step, y * step, step, step);
        ctxB.fillStyle = "#dcdcdc";
        ctxB.fillRect(x * step + 1, y * step + 1, step - 2, step - 2);
        ctxR.fillStyle = "#555555"; // glazed ceramic glossy!
        ctxR.fillRect(x * step, y * step, step, step);
      }
    }
  } else if (kind === "thatch") {
    for (let i = 0; i < 900; i++) {
      ctxC.strokeStyle = jitterColor(baseHex, rnd, 22);
      ctxC.lineWidth = 1.4;
      const x = rnd() * sz, y = rnd() * sz, len = 14 + rnd() * 18;
      ctxC.beginPath(); ctxC.moveTo(x, y); ctxC.lineTo(x + (rnd() - 0.5) * 3, y + len); ctxC.stroke();
      const bv = 100 + Math.round(rnd() * 130);
      ctxB.strokeStyle = rgbStr(bv, bv, bv); ctxB.lineWidth = 1.4;
      ctxB.beginPath(); ctxB.moveTo(x, y); ctxB.lineTo(x + (rnd() - 0.5) * 3, y + len); ctxB.stroke();
    }
    ctxR.fillStyle = "#ececec"; ctxR.fillRect(0, 0, sz, sz);
  } else if (kind === "zinc") {
    for (let x = 0; x < sz; x += 24) {
      ctxC.fillStyle = jitterColor(baseHex, rnd, 8);
      ctxC.fillRect(x, 0, 24, sz);
      ctxC.fillStyle = "rgba(0,0,0,0.3)"; ctxC.fillRect(x + 21.5, 0, 2.5, sz);
      ctxC.fillStyle = "rgba(255,255,255,0.2)"; ctxC.fillRect(x + 2, 0, 2, sz);
      ctxB.fillStyle = "#888888"; ctxB.fillRect(x, 0, 21, sz);
      ctxB.fillStyle = "#ffffff"; ctxB.fillRect(x + 21, 0, 3, sz);
      ctxR.fillStyle = "#7a7a7a"; ctxR.fillRect(x, 0, 24, sz);
    }
  }

  const res = {
    map: finishTex(cCol, rep[0], rep[1], true),
    bumpMap: finishTex(cBmp, rep[0], rep[1], false),
    roughnessMap: finishTex(cRgh, rep[0], rep[1], false),
  };
  pbrCache.set(key, res);
  return res;
}

/* ---------- PAIRED PBR GROUND / GRAVEL / COBBLE / PAVING ---------- */
export function getGroundPBR(kind = "grass", c1 = "#6f934a", c2 = "#618440", seed = 5, rep = [1, 1]) {
  const key = `gpbr:${kind}:${c1}:${c2}:${seed}:${rep.join("x")}`;
  if (pbrCache.has(key)) return pbrCache.get(key);

  const sz = 256;
  const [cCol, ctxC] = makeCanvas(sz);
  const [cBmp, ctxB] = makeCanvas(sz);
  const rnd = seededRand(seed);

  ctxC.fillStyle = c1; ctxC.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = "#808080"; ctxB.fillRect(0, 0, sz, sz);

  if (kind === "striped") {
    for (let x = 0; x < sz; x += 32) {
      ctxC.fillStyle = (x / 32) % 2 === 0 ? c1 : c2;
      ctxC.fillRect(x, 0, 32, sz);
    }
    for (let i = 0; i < 1600; i++) {
      ctxC.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
      ctxC.fillRect(rnd() * sz, rnd() * sz, 1.5, 4);
      const bv = 100 + Math.round(rnd() * 80);
      ctxB.fillStyle = rgbStr(bv, bv, bv);
      ctxB.fillRect(rnd() * sz, rnd() * sz, 2, 4);
    }
  } else if (kind === "checker") {
    for (let y = 0; y < sz; y += 64) {
      for (let x = 0; x < sz; x += 64) {
        ctxC.fillStyle = ((x / 64 + y / 64) % 2 === 0) ? c1 : c2;
        ctxC.fillRect(x, y, 64, 64);
      }
    }
    for (let i = 0; i < 1100; i++) {
      ctxC.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
      ctxC.fillRect(rnd() * sz, rnd() * sz, 2, 3);
    }
  } else if (kind === "cobble") {
    ctxC.fillStyle = c2; ctxC.fillRect(0, 0, sz, sz);
    ctxB.fillStyle = "#353535"; ctxB.fillRect(0, 0, sz, sz);
    for (let y = 0; y < sz; y += 22) {
      const off = ((y / 22) % 2) * 14;
      for (let x = -14; x < sz + 14; x += 28) {
        ctxC.fillStyle = jitterColor(c1, rnd, 20);
        ctxC.fillRect(x + off + 2, y + 2, 24, 18);
        ctxC.fillStyle = "rgba(255,255,255,0.14)";
        ctxC.fillRect(x + off + 2, y + 2, 24, 2);
        const bv = 190 + Math.round((rnd() - 0.5) * 35);
        ctxB.fillStyle = rgbStr(bv, bv, bv);
        ctxB.fillRect(x + off + 2, y + 2, 24, 18);
      }
    }
  } else if (kind === "gravel") {
    for (let i = 0; i < 2400; i++) {
      const x = rnd() * sz, y = rnd() * sz, s = 1 + rnd() * 3.4;
      ctxC.fillStyle = rnd() > 0.45 ? jitterColor(c1, rnd, 22) : jitterColor(c2, rnd, 16);
      ctxC.fillRect(x, y, s, s);
      const bv = 70 + Math.round(rnd() * 165);
      ctxB.fillStyle = rgbStr(bv, bv, bv);
      ctxB.fillRect(x, y, s, s);
    }
  } else if (kind === "tiles") {
    ctxC.fillStyle = c2; ctxC.fillRect(0, 0, sz, sz);
    ctxB.fillStyle = "#484848"; ctxB.fillRect(0, 0, sz, sz);
    for (let y = 0; y < sz; y += 32) {
      for (let x = 0; x < sz; x += 32) {
        ctxC.fillStyle = jitterColor(c1, rnd, 12);
        ctxC.fillRect(x + 1.5, y + 1.5, 29, 29);
        ctxC.fillStyle = "rgba(255,255,255,0.12)";
        ctxC.fillRect(x + 1.5, y + 1.5, 29, 1.5);
        ctxB.fillStyle = "#dcdcdc";
        ctxB.fillRect(x + 1.5, y + 1.5, 29, 29);
      }
    }
  } else if (kind === "deck") {
    for (let y = 0; y < sz; y += 16) {
      ctxC.fillStyle = jitterColor(c1, rnd, 15);
      ctxC.fillRect(0, y, sz, 14);
      ctxC.fillStyle = "rgba(0,0,0,0.34)"; ctxC.fillRect(0, y + 14, sz, 2);
      ctxB.fillStyle = "#dadada"; ctxB.fillRect(0, y, sz, 14);
      ctxB.fillStyle = "#2b2b2b"; ctxB.fillRect(0, y + 14, sz, 2);
    }
  } else if (kind === "mosaic") {
    for (let y = 0; y < sz; y += 16) {
      for (let x = 0; x < sz; x += 16) {
        ctxC.fillStyle = jitterColor(rnd() > 0.25 ? c1 : c2, rnd, 16);
        ctxC.fillRect(x + 0.5, y + 0.5, 15, 15);
        ctxB.fillStyle = "#dcdcdc";
        ctxB.fillRect(x + 0.5, y + 0.5, 15, 15);
      }
    }
  } else {
    // Rich organic grass micro-blade texture
    for (let i = 0; i < 2400; i++) {
      const x = rnd() * sz, y = rnd() * sz;
      ctxC.fillStyle = rnd() > 0.5 ? jitterColor(c1, rnd, 16) : jitterColor(c2, rnd, 14);
      ctxC.fillRect(x, y, 2 + rnd() * 2.5, 3 + rnd() * 4);
      const bv = 90 + Math.round(rnd() * 110);
      ctxB.fillStyle = rgbStr(bv, bv, bv);
      ctxB.fillRect(x, y, 2, 4);
    }
  }

  const res = {
    map: finishTex(cCol, rep[0], rep[1], true),
    bumpMap: finishTex(cBmp, rep[0], rep[1], false),
  };
  pbrCache.set(key, res);
  return res;
}

/* ---------- WATER RIPPLE BUMP MAP (ANIMATED) ---------- */
export function getWaterBumpTexture() {
  const key = "water:bump";
  if (texCache.has(key)) return texCache.get(key);
  const sz = 256;
  const [c, ctx] = makeCanvas(sz);
  const img = ctx.createImageData(sz, sz);
  const d = img.data;
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const u = (x / sz) * Math.PI * 2;
      const v = (y / sz) * Math.PI * 2;
      const w =
        Math.sin(u * 4 + Math.cos(v * 3) * 0.9) * 0.35 +
        Math.cos(v * 5 + Math.sin(u * 4) * 0.8) * 0.35 +
        Math.sin((u + v) * 7) * 0.15 +
        Math.cos((u - v) * 6) * 0.15;
      const val = Math.max(0, Math.min(255, Math.round(128 + w * 95)));
      const idx = (y * sz + x) * 4;
      d[idx] = val; d[idx + 1] = val; d[idx + 2] = val; d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = finishTex(c, 3, 3, false);
  texCache.set(key, tex);
  return tex;
}

/* ---------- ORGANIC LEAF CANOPY BUMP MAP ---------- */
export function getFoliageBumpTexture() {
  const key = "foliage:bump";
  if (texCache.has(key)) return texCache.get(key);
  const sz = 128;
  const [c, ctx] = makeCanvas(sz);
  const rnd = seededRand(409);
  ctx.fillStyle = "#525252";
  ctx.fillRect(0, 0, sz, sz);
  for (let i = 0; i < 420; i++) {
    const x = rnd() * sz, y = rnd() * sz, r = 3 + rnd() * 5.5;
    const bv = 120 + Math.round(rnd() * 125);
    ctx.fillStyle = rgbStr(bv, bv, bv);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = finishTex(c, 2, 2, false);
  texCache.set(key, tex);
  return tex;
}

/* ---------- SOFT CONTACT AO SHADOW TEXTURE ---------- */
export function getContactShadowTexture() {
  const key = "ao:contact";
  if (texCache.has(key)) return texCache.get(key);
  const sz = 128;
  const [c, ctx] = makeCanvas(sz);
  const g = ctx.createRadialGradient(sz / 2, sz / 2, 6, sz / 2, sz / 2, sz / 2);
  g.addColorStop(0, "rgba(18, 22, 16, 0.42)");
  g.addColorStop(0.55, "rgba(18, 22, 16, 0.16)");
  g.addColorStop(1, "rgba(18, 22, 16, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);
  const tex = new THREE.CanvasTexture(c);
  texCache.set(key, tex);
  return tex;
}

/* ---------- BACKWARD-COMPATIBLE SINGLE-MAP EXPORTS ---------- */
export function getAshlarTexture(baseHex = "#e8dcc2", mortarHex = "#c7b99e", seed = 7, rep = [2, 1]) {
  return getStonePBR("tuffeau", baseHex, mortarHex, seed, rep).map;
}
export function getColombageTexture(plasterHex = "#efe5cf", timberHex = "#5e4630", seed = 13) {
  return getStonePBR("colombage", plasterHex, timberHex, seed, [2, 1]).map;
}
export function getRoofTexture(kind = "slate", baseHex = "#3d4654", seed = 31, rep = [2, 2]) {
  return getRoofPBR(kind, baseHex, seed, rep).map;
}
export function getGroundTexture(kind = "grass", c1 = "#6f934a", c2 = "#618440", seed = 5, rep = [1, 1]) {
  return getGroundPBR(kind, c1, c2, seed, rep).map;
}

export function getWindowTexture(lit = false) {
  const key = `win:${lit}`;
  if (texCache.has(key)) return texCache.get(key);
  const [c, ctx] = makeCanvas(128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  if (lit) {
    grad.addColorStop(0, "#fff0bd");
    grad.addColorStop(0.55, "#f5be5d");
    grad.addColorStop(1, "#c78132");
  } else {
    grad.addColorStop(0, "#5c758c");
    grad.addColorStop(0.5, "#334759");
    grad.addColorStop(1, "#1e2c3a");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle soft interior drape / curtain hint
  ctx.fillStyle = lit ? "rgba(255,245,220,0.22)" : "rgba(235,230,218,0.16)";
  ctx.fillRect(10, 8, 22, 112);
  ctx.fillRect(96, 8, 22, 112);

  // Crisp subtle diagonal glass sheen when unlit
  if (!lit) {
    ctx.fillStyle = "rgba(220,238,255,0.12)";
    ctx.beginPath();
    ctx.moveTo(0, 32); ctx.lineTo(64, 0); ctx.lineTo(96, 0); ctx.lineTo(0, 64); ctx.closePath();
    ctx.fill();
  }

  // Painted white French mullions
  ctx.strokeStyle = "#f2eee2";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.fillStyle = "#f2eee2";
  ctx.fillRect(60, 0, 8, 128);
  ctx.fillRect(0, 40, 128, 6);
  ctx.fillRect(0, 82, 128, 6);

  const tex = finishTex(c, 1, 1, true);
  texCache.set(key, tex);
  return tex;
}
