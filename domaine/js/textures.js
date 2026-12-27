/* Domaine — High-Detail Procedural PBR Texture Library (v13: 512px Stone/Roof PBR, Alpha Leaf Clusters, Bark, Louvered Shutters, Broderie Parterre) */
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

function finishTex(canvas, repeatX = 1, repeatY = 1, isColor = true, wrap = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (wrap) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  }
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

/* ---------- PAIRED PBR STONE / ASHLAR / SCHIST / COLOMBAGE (512px) ---------- */
export function getStonePBR(stone = "tuffeau", baseHex = "#ede2c8", mortarHex = "#cfc2a5", seed = 7, rep = [2, 1]) {
  const key = `spbr13:${stone}:${baseHex}:${mortarHex}:${seed}:${rep.join("x")}`;
  if (pbrCache.has(key)) return pbrCache.get(key);

  const sz = 512;
  const [cCol, ctxC] = makeCanvas(sz);
  const [cBmp, ctxB] = makeCanvas(sz);
  const [cRgh, ctxR] = makeCanvas(sz);
  const rnd = seededRand(seed);

  if (stone === "colombage") {
    ctxC.fillStyle = baseHex;
    ctxC.fillRect(0, 0, sz, sz);
    ctxB.fillStyle = "#8e8e8e";
    ctxB.fillRect(0, 0, sz, sz);
    ctxR.fillStyle = "#e2e2e2";
    ctxR.fillRect(0, 0, sz, sz);

    // Subtle limewash plaster trowel texture
    for (let i = 0; i < 1600; i++) {
      const x = rnd() * sz, y = rnd() * sz, w = 4 + rnd() * 18, h = 4 + rnd() * 14;
      ctxC.fillStyle = rnd() > 0.5 ? "rgba(255,252,242,0.06)" : "rgba(110,88,60,0.055)";
      ctxC.fillRect(x, y, w, h);
      const b = 128 + Math.round((rnd() - 0.5) * 34);
      ctxB.fillStyle = rgbStr(b, b, b);
      ctxB.fillRect(x, y, w, h);
    }

    const drawBeam = (x, y, w, h) => {
      ctxC.fillStyle = jitterColor(mortarHex, rnd, 8);
      ctxC.fillRect(x, y, w, h);
      // Wood grain lines along longer axis
      ctxC.fillStyle = "rgba(0,0,0,0.14)";
      if (w >= h) {
        for (let gy = 3; gy < h - 2; gy += 5) ctxC.fillRect(x, y + gy, w, 1.4);
        ctxC.fillStyle = "rgba(255,245,220,0.1)";
        ctxC.fillRect(x, y + 1, w, 2);
        ctxC.fillStyle = "rgba(0,0,0,0.28)";
        ctxC.fillRect(x, y + h - 3, w, 3);
      } else {
        for (let gx = 3; gx < w - 2; gx += 5) ctxC.fillRect(x + gx, y, 1.4, h);
        ctxC.fillStyle = "rgba(0,0,0,0.24)";
        ctxC.fillRect(x + w - 3, y, 3, h);
      }
      ctxB.fillStyle = "#eaeaea";
      ctxB.fillRect(x, y, w, h);
      ctxR.fillStyle = "#b4b4b4";
      ctxR.fillRect(x, y, w, h);
    };
    drawBeam(0, 0, sz, 28);
    drawBeam(0, 240, sz, 28);
    drawBeam(0, 484, sz, 28);
    [0, 116, 240, 364, 484].forEach((x) => drawBeam(x, 0, 28, sz));

    ctxC.strokeStyle = mortarHex; ctxC.lineWidth = 22;
    ctxB.strokeStyle = "#e0e0e0"; ctxB.lineWidth = 22;
    ctxR.strokeStyle = "#b4b4b4"; ctxR.lineWidth = 22;
    for (const ctx of [ctxC, ctxB, ctxR]) {
      ctx.beginPath();
      ctx.moveTo(16, 484); ctx.lineTo(128, 256);
      ctx.moveTo(496, 484); ctx.lineTo(380, 256);
      ctx.moveTo(132, 20); ctx.lineTo(252, 248);
      ctx.moveTo(380, 20); ctx.lineTo(256, 248);
      ctx.stroke();
    }
  } else if (stone === "schist" || stone === "granit_gris" || stone === "granit_rose") {
    // Authentic rustic coursed French rubble masonry (like Manoir de Mayenne / Brittany)
    ctxC.fillStyle = mortarHex; ctxC.fillRect(0, 0, sz, sz);
    ctxB.fillStyle = "#3a3a3a"; ctxB.fillRect(0, 0, sz, sz);
    ctxR.fillStyle = "#ececec"; ctxR.fillRect(0, 0, sz, sz);

    const rows = stone === "schist" ? 16 : 11;
    const rh = sz / rows;
    const [br, bg, bb] = hexToRgb(baseHex);
    for (let r = 0; r < rows; r++) {
      let cx = -(rnd() * 32);
      while (cx < sz) {
        const bw = (stone === "schist" ? 36 : 54) + rnd() * (stone === "schist" ? 56 : 58);
        const bh = rh - 4.2;
        const y = r * rh + 2.1;
        const x = cx + 2.2;
        const rw = bw - 4.4;
        const col = jitterColor(baseHex, rnd, stone === "schist" ? 24 : 18);
        ctxC.fillStyle = col;
        ctxC.fillRect(x, y, rw, bh);

        // Chiseled edge bevel + lichen flecks
        ctxC.fillStyle = "rgba(255,250,235,0.16)";
        ctxC.fillRect(x, y, rw, 2.2);
        ctxC.fillStyle = "rgba(22,18,14,0.28)";
        ctxC.fillRect(x, y + bh - 2.6, rw, 2.6);
        for (let k = 0; k < 10; k++) {
          ctxC.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.08)" : rgbStr(br * 0.58, bg * 0.56, bb * 0.54, 0.22);
          ctxC.fillRect(x + rnd() * Math.max(2, rw - 4), y + rnd() * Math.max(2, bh - 4), 3 + rnd() * 5, 2 + rnd() * 3);
        }
        if (rnd() > 0.78) {
          ctxC.fillStyle = "rgba(116,128,76,0.14)";
          ctxC.fillRect(x + 2, y + bh * 0.55, rw * 0.6, bh * 0.4);
        }
        const bv = 175 + Math.round((rnd() - 0.5) * 65);
        ctxB.fillStyle = rgbStr(bv, bv, bv);
        ctxB.fillRect(x, y, rw, bh);
        const rv = 175 + Math.round((rnd() - 0.5) * 50);
        ctxR.fillStyle = rgbStr(rv, rv, rv);
        ctxR.fillRect(x, y, rw, bh);
        cx += bw;
      }
    }
  } else {
    // Dressed French ashlar limestone (Tuffeau, Caen, Bourgogne, Provence, Brick-and-Stone)
    ctxC.fillStyle = mortarHex; ctxC.fillRect(0, 0, sz, sz);
    ctxB.fillStyle = "#444444"; ctxB.fillRect(0, 0, sz, sz);
    ctxR.fillStyle = "#efefef"; ctxR.fillRect(0, 0, sz, sz);

    const rows = stone === "brick_stone" ? 16 : 10;
    const cols = stone === "brick_stone" ? 8 : 5;
    const rh = sz / rows;
    const cw = sz / cols;
    const [br, bg, bb] = hexToRgb(baseHex);

    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      const isBand = stone === "brick_stone" && (r % 4 === 0);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off + 2.4;
        const y = r * rh + 2.4;
        const bw = cw - 4.8;
        const bh = rh - 4.8;

        const blockCol = isBand ? jitterColor("#efe5d0", rnd, 9) : jitterColor(baseHex, rnd, 13);
        ctxC.fillStyle = blockCol;
        ctxC.fillRect(x, y, bw, bh);

        // Warm top-left stone bevel & crisp recessed mortar shadow
        ctxC.fillStyle = "rgba(255,253,244,0.22)";
        ctxC.fillRect(x, y, bw, 2.5);
        ctxC.fillRect(x, y, 2.5, bh);
        ctxC.fillStyle = "rgba(48,36,20,0.18)";
        ctxC.fillRect(x, y + bh - 2.5, bw, 2.5);
        ctxC.fillRect(x + bw - 2.5, y, 2.5, bh);

        // Fine limestone mineral grain & subtle rainwater drip streaks
        for (let k = 0; k < 22; k++) {
          const sx = x + rnd() * (bw - 4);
          const sy = y + rnd() * (bh - 4);
          ctxC.fillStyle = rnd() > 0.45 ? "rgba(255,255,255,0.075)" : rgbStr(br * 0.7, bg * 0.66, bb * 0.6, 0.13);
          ctxC.fillRect(sx, sy, 2 + rnd() * 5, 1.5 + rnd() * 3);
        }
        if (rnd() > 0.72) {
          ctxC.fillStyle = "rgba(74,78,56,0.075)";
          ctxC.fillRect(x, y + bh * 0.68, bw, bh * 0.32);
        }

        const bv = 198 + Math.round((rnd() - 0.5) * 32);
        ctxB.fillStyle = rgbStr(bv, bv, bv);
        ctxB.fillRect(x, y, bw, bh);
        const rv = 185 + Math.round((rnd() - 0.5) * 34);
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

/* ---------- PAIRED PBR ROOF TILES (512px) ---------- */
export function getRoofPBR(kind = "slate", baseHex = "#3d4654", seed = 31, rep = [3, 2]) {
  const key = `rpbr13:${kind}:${baseHex}:${seed}:${rep.join("x")}`;
  if (pbrCache.has(key)) return pbrCache.get(key);

  const sz = 512;
  const [cCol, ctxC] = makeCanvas(sz);
  const [cBmp, ctxB] = makeCanvas(sz);
  const [cRgh, ctxR] = makeCanvas(sz);
  const rnd = seededRand(seed);

  ctxC.fillStyle = baseHex; ctxC.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = "#888888"; ctxB.fillRect(0, 0, sz, sz);
  ctxR.fillStyle = "#a4a4a4"; ctxR.fillRect(0, 0, sz, sz);

  if (kind === "slate" || kind === "shingle") {
    const rows = 20, cols = 14;
    const rh = sz / rows, cw = sz / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off + 1;
        const y = r * rh + 0.8;
        ctxC.fillStyle = jitterColor(baseHex, rnd, kind === "slate" ? 15 : 22);
        ctxC.fillRect(x, y, cw - 2, rh - 1.6);
        // Subtle blue-grey mineral sheen & aged gold lichen flecks
        if (rnd() > 0.78) {
          ctxC.fillStyle = rnd() > 0.5 ? "rgba(182,198,218,0.11)" : "rgba(186,178,116,0.12)";
          ctxC.fillRect(x + 3, y + 4, 6 + rnd() * 10, 4 + rnd() * 5);
        }
        ctxC.fillStyle = "rgba(0,0,0,0.34)";
        ctxC.fillRect(x, y + rh - 3.6, cw - 2, 2.8);
        ctxC.fillStyle = "rgba(255,255,255,0.15)";
        ctxC.fillRect(x, y, cw - 2, 1.5);

        const gradB = ctxB.createLinearGradient(0, y, 0, y + rh);
        gradB.addColorStop(0, "#707070");
        gradB.addColorStop(0.86, "#f2f2f2");
        gradB.addColorStop(1, "#262626");
        ctxB.fillStyle = gradB;
        ctxB.fillRect(x, y, cw - 1.8, rh - 1.2);

        const rv = 110 + Math.round((rnd() - 0.5) * 44);
        ctxR.fillStyle = rgbStr(rv, rv, rv);
        ctxR.fillRect(x, y, cw - 1.8, rh - 1.2);
      }
    }
  } else if (kind === "canal") {
    const cols = 16;
    const cw = sz / cols;
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      ctxC.fillStyle = jitterColor(baseHex, rnd, 22);
      ctxC.fillRect(x, 0, cw, sz);
      const gradC = ctxC.createLinearGradient(x, 0, x + cw, 0);
      gradC.addColorStop(0, "rgba(0,0,0,0.34)");
      gradC.addColorStop(0.45, "rgba(255,235,205,0.24)");
      gradC.addColorStop(1, "rgba(0,0,0,0.36)");
      ctxC.fillStyle = gradC;
      ctxC.fillRect(x, 0, cw, sz);

      const gradB = ctxB.createLinearGradient(x, 0, x + cw, 0);
      gradB.addColorStop(0, "#2f2f2f");
      gradB.addColorStop(0.5, "#f4f4f4");
      gradB.addColorStop(1, "#2f2f2f");
      ctxB.fillStyle = gradB;
      ctxB.fillRect(x, 0, cw, sz);

      for (let r = 0; r < 8; r++) {
        ctxC.fillStyle = "rgba(0,0,0,0.24)";
        ctxC.fillRect(x, r * (sz / 8), cw, 3);
        ctxB.fillStyle = "#222222";
        ctxB.fillRect(x, r * (sz / 8), cw, 3);
      }
      ctxR.fillStyle = rgbStr(156 + (rnd() - 0.5) * 40, 156, 156);
      ctxR.fillRect(x, 0, cw, sz);
    }
  } else if (kind === "burgundy") {
    const colors = ["#b84f2b", "#d9a23b", "#2d5a3b", "#3a2e25"];
    const step = 32;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const idx = Math.abs((x - y + 32) % 4);
        ctxC.fillStyle = colors[idx];
        ctxC.fillRect(x * step, y * step, step, step);
        ctxC.fillStyle = "rgba(255,255,255,0.16)";
        ctxC.fillRect(x * step + 2, y * step + 2, step - 4, 3);
        ctxC.strokeStyle = "rgba(0,0,0,0.26)";
        ctxC.strokeRect(x * step, y * step, step, step);
        ctxB.fillStyle = "#dfdfdf";
        ctxB.fillRect(x * step + 1, y * step + 1, step - 2, step - 2);
        ctxR.fillStyle = "#484848";
        ctxR.fillRect(x * step, y * step, step, step);
      }
    }
  } else if (kind === "thatch") {
    for (let i = 0; i < 2000; i++) {
      ctxC.strokeStyle = jitterColor(baseHex, rnd, 24);
      ctxC.lineWidth = 2;
      const x = rnd() * sz, y = rnd() * sz, len = 18 + rnd() * 28;
      ctxC.beginPath(); ctxC.moveTo(x, y); ctxC.lineTo(x + (rnd() - 0.5) * 4, y + len); ctxC.stroke();
      const bv = 90 + Math.round(rnd() * 145);
      ctxB.strokeStyle = rgbStr(bv, bv, bv); ctxB.lineWidth = 2;
      ctxB.beginPath(); ctxB.moveTo(x, y); ctxB.lineTo(x + (rnd() - 0.5) * 4, y + len); ctxB.stroke();
    }
    ctxR.fillStyle = "#ececec"; ctxR.fillRect(0, 0, sz, sz);
  } else if (kind === "zinc") {
    for (let x = 0; x < sz; x += 32) {
      ctxC.fillStyle = jitterColor(baseHex, rnd, 9);
      ctxC.fillRect(x, 0, 32, sz);
      ctxC.fillStyle = "rgba(0,0,0,0.32)"; ctxC.fillRect(x + 28, 0, 4, sz);
      ctxC.fillStyle = "rgba(255,255,255,0.22)"; ctxC.fillRect(x + 2, 0, 3, sz);
      ctxB.fillStyle = "#888888"; ctxB.fillRect(x, 0, 28, sz);
      ctxB.fillStyle = "#ffffff"; ctxB.fillRect(x + 28, 0, 4, sz);
      ctxR.fillStyle = "#727272"; ctxR.fillRect(x, 0, 32, sz);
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
  const key = `gpbr13:${kind}:${c1}:${c2}:${seed}:${rep.join("x")}`;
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
    for (let i = 0; i < 1800; i++) {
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
    for (let i = 0; i < 1200; i++) {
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
        ctxC.fillStyle = "rgba(255,255,255,0.16)";
        ctxC.fillRect(x + off + 2, y + 2, 24, 2);
        const bv = 190 + Math.round((rnd() - 0.5) * 35);
        ctxB.fillStyle = rgbStr(bv, bv, bv);
        ctxB.fillRect(x + off + 2, y + 2, 24, 18);
      }
    }
  } else if (kind === "gravel") {
    for (let i = 0; i < 2800; i++) {
      const x = rnd() * sz, y = rnd() * sz, s = 1 + rnd() * 3.2;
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
        ctxC.fillStyle = "rgba(255,255,255,0.14)";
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
    for (let i = 0; i < 2600; i++) {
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

/* ---------- ALPHA-CUTOUT BOTANICAL LEAF CLUSTER TEXTURE (FOR REALISTIC TREES & SHRUBS) ---------- */
export function getLeafClusterTexture(variant = "broad") {
  const key = `leaf13:${variant}`;
  if (texCache.has(key)) return texCache.get(key);

  const sz = 256;
  const [c, ctx] = makeCanvas(sz);
  const rnd = seededRand(variant === "needle" ? 811 : (variant === "willow" ? 919 : 503));
  ctx.clearRect(0, 0, sz, sz);

  const cx = sz / 2, cy = sz / 2;
  if (variant === "willow") {
    // Graceful drooping slender weeping willow leaf sprays
    for (let s = 0; s < 14; s++) {
      const sx = 24 + (s / 13) * (sz - 48) + (rnd() - 0.5) * 14;
      const len = 140 + rnd() * 90;
      ctx.strokeStyle = "rgba(180,192,155,0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, 12);
      ctx.quadraticCurveTo(sx + (rnd() - 0.5) * 16, len * 0.5, sx + (rnd() - 0.5) * 12, len);
      ctx.stroke();
      for (let t = 0.08; t < 0.96; t += 0.07) {
        const lx = sx + (rnd() - 0.5) * 10;
        const ly = 14 + t * len;
        const shade = Math.round(188 + rnd() * 62);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate((rnd() > 0.5 ? 1 : -1) * (0.25 + rnd() * 0.45));
        ctx.fillStyle = rgbStr(shade, Math.min(255, shade + 10), Math.max(0, shade - 14), 0.95);
        ctx.beginPath();
        ctx.ellipse(0, 8, 4.2, 13.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (variant === "needle") {
    // Radiating pine / cedar / cypress botanical conifer sprigs (grayscale-neutral tinted by material.color)
    for (let i = 0; i < 95; i++) {
      const ang = rnd() * Math.PI * 2;
      const dist = Math.pow(rnd(), 0.72) * 86;
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      const shade = Math.round(145 + (1 - dist / 95) * 35 + rnd() * 72);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang + (rnd() - 0.5) * 0.8);
      ctx.fillStyle = rgbStr(shade, shade, shade, 0.96);
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.ellipse(k * 3.5, 0, 2.8, 15 + rnd() * 7, k * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else {
    // Rich overlapping lobed/oval French broadleaves (oak, linden, magnolia, citrus, boxwood)
    // Drawn in neutral luminous white-to-mid-gray so Three.js material.color tints cleanly across all 4 seasons!
    for (let i = 0; i < 82; i++) {
      const ang = rnd() * Math.PI * 2;
      const dist = Math.pow(rnd(), 0.66) * 88;
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      const rx = 13 + rnd() * 14;
      const ry = 20 + rnd() * 16;
      const rot = ang + (rnd() - 0.5) * 1.1;
      // Inner leaves darker (AO), outer sunlit leaves brighter
      const lum = Math.round(142 + (dist / 95) * 58 + (rnd() - 0.35) * 58);
      const cl = Math.max(105, Math.min(252, lum));

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = rgbStr(cl, cl, cl, 0.98);
      ctx.beginPath();
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 1.15, -ry * 0.55, rx * 1.05, ry * 0.55, 0, ry);
      ctx.bezierCurveTo(-rx * 1.05, ry * 0.55, -rx * 1.15, -ry * 0.55, 0, -ry);
      ctx.closePath();
      ctx.fill();

      // Subtle midrib vein & edge crispness
      ctx.strokeStyle = rgbStr(Math.min(255, cl + 22), Math.min(255, cl + 22), Math.min(255, cl + 22), 0.45);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -ry * 0.78);
      ctx.lineTo(0, ry * 0.78);
      ctx.stroke();
      ctx.restore();
    }
  }

  const tex = finishTex(c, 1, 1, true, false);
  texCache.set(key, tex);
  return tex;
}

/* ---------- BARK PBR TEXTURE (OAK / BEECH / BIRCH) ---------- */
export function getBarkPBR(kind = "oak") {
  const key = `bark13:${kind}`;
  if (pbrCache.has(key)) return pbrCache.get(key);

  const sz = 256;
  const [cCol, ctxC] = makeCanvas(sz);
  const [cBmp, ctxB] = makeCanvas(sz);
  const rnd = seededRand(kind === "birch" ? 733 : 619);

  if (kind === "birch") {
    ctxC.fillStyle = "#ebe4d8"; ctxC.fillRect(0, 0, sz, sz);
    ctxB.fillStyle = "#c0c0c0"; ctxB.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 220; i++) {
      const y = rnd() * sz, x = rnd() * sz, w = 10 + rnd() * 34, h = 1.5 + rnd() * 3;
      ctxC.fillStyle = rnd() > 0.3 ? "rgba(56,48,40,0.55)" : "rgba(155,142,126,0.45)";
      ctxC.fillRect(x, y, w, h);
      ctxB.fillStyle = "#626262";
      ctxB.fillRect(x, y, w, h);
    }
  } else {
    ctxC.fillStyle = "#5c4532"; ctxC.fillRect(0, 0, sz, sz);
    ctxB.fillStyle = "#787878"; ctxB.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 380; i++) {
      const x = rnd() * sz, y = rnd() * sz, w = 2.5 + rnd() * 6, h = 24 + rnd() * 58;
      ctxC.fillStyle = rnd() > 0.48 ? jitterColor("#6b513b", rnd, 16) : jitterColor("#3b2b1e", rnd, 12);
      ctxC.fillRect(x, y, w, h);
      const bv = rnd() > 0.45 ? 185 + Math.round(rnd() * 60) : 45 + Math.round(rnd() * 55);
      ctxB.fillStyle = rgbStr(bv, bv, bv);
      ctxB.fillRect(x, y, w, h);
    }
    // Subtle pale lichen patches on mature bark
    for (let i = 0; i < 28; i++) {
      ctxC.fillStyle = "rgba(155,165,132,0.18)";
      ctxC.beginPath();
      ctxC.ellipse(rnd() * sz, rnd() * sz, 4 + rnd() * 8, 8 + rnd() * 14, 0, 0, Math.PI * 2);
      ctxC.fill();
    }
  }

  const res = {
    map: finishTex(cCol, 2, 3, true),
    bumpMap: finishTex(cBmp, 2, 3, false),
  };
  pbrCache.set(key, res);
  return res;
}

/* ---------- LOUVERED FRENCH SHUTTER TEXTURE (PERSIENNES) ---------- */
export function getShutterTexture(hex = "#738690") {
  const key = `shutter13:${hex}`;
  if (texCache.has(key)) return texCache.get(key);
  const sz = 128;
  const [c, ctx] = makeCanvas(sz);
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, sz, sz);

  // Outer stiles & rails border
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, sz - 6, sz - 6);
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, sz - 20, sz - 20);

  // Mid cross-rail
  ctx.fillStyle = hex;
  ctx.fillRect(8, sz * 0.48, sz - 16, 10);

  // Crisp horizontal louvered slats
  for (let y = 14; y < sz - 14; y += 6) {
    if (y > sz * 0.47 && y < sz * 0.56) continue;
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(14, y, sz - 28, 2.2);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(14, y + 2.4, sz - 28, 1.5);
  }
  // Black wrought-iron strap hinges
  ctx.fillStyle = "#1f2326";
  ctx.fillRect(4, 22, 26, 4);
  ctx.fillRect(4, sz - 26, 26, 4);

  const tex = finishTex(c, 1, 1, true, false);
  texCache.set(key, tex);
  return tex;
}

/* ---------- OAK WOOD GRAIN TEXTURE ---------- */
export function getOakWoodTexture(hex = "#6b4a2e") {
  const key = `oak13:${hex}`;
  if (texCache.has(key)) return texCache.get(key);
  const sz = 256;
  const [c, ctx] = makeCanvas(sz);
  const rnd = seededRand(307);
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, sz, sz);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,240,210,0.06)" : "rgba(24,14,6,0.12)";
    ctx.fillRect(rnd() * sz, 0, 1.5 + rnd() * 3, sz);
  }
  const tex = finishTex(c, 1, 1, true);
  texCache.set(key, tex);
  return tex;
}

/* ---------- JARDIN A LA FRANCAISE BRODERIE PARTERRE TEXTURE ---------- */
export function getParterreTexture(gravelHex = "#e8dcc4", turfHex = "#5d8642") {
  const key = `parterre13:${gravelHex}:${turfHex}`;
  if (texCache.has(key)) return texCache.get(key);
  const sz = 256;
  const [c, ctx] = makeCanvas(sz);
  ctx.fillStyle = gravelHex;
  ctx.fillRect(0, 0, sz, sz);

  // Outer carved stone curb border
  ctx.strokeStyle = "#d5c8ae";
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, sz - 12, sz - 12);

  // Scrolled Versailles turf panels + central rosette
  ctx.fillStyle = turfHex;
  const pad = 26;
  ctx.beginPath();
  ctx.roundRect(pad, pad, sz - pad * 2, sz - pad * 2, 26);
  ctx.fill();

  // Inner gravel broderie scrollwork loops
  ctx.strokeStyle = gravelHex;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(sz / 2, sz / 2, 56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#d9c9ac";
  ctx.beginPath();
  ctx.arc(sz / 2, sz / 2, 30, 0, Math.PI * 2);
  ctx.fill();

  // Boxwood arabesque inner trim line
  ctx.strokeStyle = "#2f5732";
  ctx.lineWidth = 6;
  ctx.strokeRect(pad - 3, pad - 3, sz - (pad - 3) * 2, sz - (pad - 3) * 2);
  ctx.beginPath();
  ctx.arc(sz / 2, sz / 2, 42, 0, Math.PI * 2);
  ctx.stroke();

  const tex = finishTex(c, 1, 1, true, false);
  texCache.set(key, tex);
  return tex;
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
  ctx.fillStyle = "#484848";
  ctx.fillRect(0, 0, sz, sz);
  for (let i = 0; i < 460; i++) {
    const x = rnd() * sz, y = rnd() * sz, r = 3 + rnd() * 5.5;
    const bv = 120 + Math.round(rnd() * 130);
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
  g.addColorStop(0, "rgba(18, 22, 16, 0.46)");
  g.addColorStop(0.55, "rgba(18, 22, 16, 0.18)");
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

/* ---------- HIGH-DETAIL FRENCH CASEMENT WINDOW TEXTURE (256px) ---------- */
export function getWindowTexture(lit = false) {
  const key = `win13:${lit}`;
  if (texCache.has(key)) return texCache.get(key);
  const sz = 256;
  const [c, ctx] = makeCanvas(sz);
  const grad = ctx.createLinearGradient(0, 0, 0, sz);
  if (lit) {
    grad.addColorStop(0, "#fff4c6");
    grad.addColorStop(0.52, "#f7c261");
    grad.addColorStop(1, "#c47d2d");
  } else {
    grad.addColorStop(0, "#66829b");
    grad.addColorStop(0.42, "#354a5d");
    grad.addColorStop(0.82, "#202f3d");
    grad.addColorStop(1, "#16202b");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // Soft pleated interior sheer drapes
  ctx.fillStyle = lit ? "rgba(255,248,228,0.24)" : "rgba(232,226,214,0.18)";
  ctx.fillRect(14, 12, 34, sz - 24);
  ctx.fillRect(sz - 48, 12, 34, sz - 24);

  // Crisp diagonal sky reflection sheen when unlit
  if (!lit) {
    ctx.fillStyle = "rgba(220,240,255,0.14)";
    ctx.beginPath();
    ctx.moveTo(0, 68); ctx.lineTo(132, 0); ctx.lineTo(188, 0); ctx.lineTo(0, 124); ctx.closePath();
    ctx.fill();
  }

  // Deep shadow along top recess
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.fillRect(0, 0, sz, 14);

  // Fine cream-painted French petits-bois mullions (2x4 casement panes)
  ctx.strokeStyle = "#f2ede0";
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, sz - 12, sz - 12);
  ctx.fillStyle = "#f2ede0";
  ctx.fillRect(sz / 2 - 5, 0, 10, sz);
  for (const ry of [66, 128, 190]) {
    ctx.fillRect(0, ry - 3.5, sz, 7);
  }
  // Dark hairline shadows beside mullions for crisp 3D depth
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(sz / 2 + 5, 12, 3, sz - 24);
  for (const ry of [66, 128, 190]) {
    ctx.fillRect(12, ry + 3.5, sz - 24, 3);
  }

  const tex = finishTex(c, 1, 1, true, false);
  texCache.set(key, tex);
  return tex;
}
