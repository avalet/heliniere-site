/* Domaine — Procedural Canvas PBR Texture Library (French Stones, Roofs, Lawns, Gravels, Paving) */
import * as THREE from "three";

const texCache = new Map();

function seededRand(seed) {
  let s = seed % 2147483647;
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
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function jitterColor(baseHex, rnd, amt = 16) {
  const [r, g, b] = hexToRgb(baseHex);
  const d = (rnd() - 0.5) * 2 * amt;
  return `rgb(${Math.max(0, Math.min(255, Math.round(r + d)))},${Math.max(0, Math.min(255, Math.round(g + d * 0.92)))},${Math.max(0, Math.min(255, Math.round(b + d * 0.85)))})`;
}

export function getAshlarTexture(baseHex = "#e8dcc2", mortarHex = "#c7b99e", seed = 7, rep = [2, 1]) {
  const key = `ashlar:${baseHex}:${mortarHex}:${seed}:${rep.join("x")}`;
  if (texCache.has(key)) return texCache.get(key);
  const [c, ctx] = makeCanvas(256);
  const rnd = seededRand(seed);
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const cw = 256 / cols;
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset + 2;
      const y = r * rh + 2;
      ctx.fillStyle = jitterColor(baseHex, rnd, 14);
      ctx.fillRect(x, y, cw - 4, rh - 4);
      // subtle speckles
      for (let k = 0; k < 10; k++) {
        ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(60,48,30,0.08)";
        ctx.fillRect(x + rnd() * (cw - 6), y + rnd() * (rh - 6), 3, 2);
      }
    }
  }
  const tex = finishTex(c, rep[0], rep[1], true);
  texCache.set(key, tex);
  return tex;
}

export function getColombageTexture(plasterHex = "#efe5cf", timberHex = "#5e4630", seed = 13) {
  const key = `colombage:${plasterHex}:${timberHex}:${seed}`;
  if (texCache.has(key)) return texCache.get(key);
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = plasterHex;
  ctx.fillRect(0, 0, 256, 256);
  const rnd = seededRand(seed);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.09)" : "rgba(90,70,45,0.06)";
    ctx.fillRect(rnd() * 256, rnd() * 256, 8, 8);
  }
  ctx.fillStyle = timberHex;
  // horizontals
  ctx.fillRect(0, 0, 256, 14);
  ctx.fillRect(0, 120, 256, 14);
  ctx.fillRect(0, 242, 256, 14);
  // verticals
  [0, 60, 122, 184, 242].forEach((x) => ctx.fillRect(x, 0, 14, 256));
  // diagonals
  ctx.strokeStyle = timberHex;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(8, 244); ctx.lineTo(66, 126);
  ctx.moveTo(248, 244); ctx.lineTo(190, 126);
  ctx.moveTo(68, 8); ctx.lineTo(126, 124);
  ctx.moveTo(190, 8); ctx.lineTo(128, 124);
  ctx.stroke();
  const tex = finishTex(c, 2, 1, true);
  texCache.set(key, tex);
  return tex;
}

export function getRoofTexture(kind = "slate", baseHex = "#3d4654", seed = 31, rep = [2, 2]) {
  const key = `roof:${kind}:${baseHex}:${seed}:${rep.join("x")}`;
  if (texCache.has(key)) return texCache.get(key);
  const [c, ctx] = makeCanvas(256);
  const rnd = seededRand(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  if (kind === "slate" || kind === "shingle") {
    const rows = 16;
    const rh = 256 / rows;
    const cols = 10;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        ctx.fillStyle = jitterColor(baseHex, rnd, kind === "slate" ? 13 : 20);
        ctx.fillRect(col * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.fillRect(col * cw + off, r * rh + rh - 2, cw, 2);
      }
    }
  } else if (kind === "canal") {
    const cols = 12;
    const cw = 256 / cols;
    for (let col = 0; col < cols; col++) {
      const grad = ctx.createLinearGradient(col * cw, 0, (col + 1) * cw, 0);
      grad.addColorStop(0, "rgba(0,0,0,0.24)");
      grad.addColorStop(0.45, "rgba(255,235,205,0.18)");
      grad.addColorStop(1, "rgba(0,0,0,0.26)");
      ctx.fillStyle = jitterColor(baseHex, rnd, 18);
      ctx.fillRect(col * cw, 0, cw, 256);
      ctx.fillStyle = grad;
      ctx.fillRect(col * cw, 0, cw, 256);
      for (let r = 0; r < 6; r++) {
        ctx.fillStyle = "rgba(0,0,0,0.16)";
        ctx.fillRect(col * cw, r * (256 / 6), cw, 2);
      }
    }
  } else if (kind === "burgundy") {
    const colors = ["#b84f2b", "#d9a23b", "#2d5a3b", "#3a2e25"];
    const sz = 32;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = colors[(x + y) % colors.length];
        ctx.fillRect(x * sz, y * sz, sz, sz);
        ctx.strokeStyle = "rgba(0,0,0,0.16)";
        ctx.strokeRect(x * sz, y * sz, sz, sz);
      }
    }
  } else if (kind === "thatch") {
    for (let i = 0; i < 650; i++) {
      ctx.strokeStyle = jitterColor(baseHex, rnd, 22);
      ctx.lineWidth = 1.5;
      const x = rnd() * 256;
      const y = rnd() * 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 4, y + 18 + rnd() * 14);
      ctx.stroke();
    }
  } else if (kind === "zinc") {
    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = jitterColor(baseHex, rnd, 8);
      ctx.fillRect(x, 0, 24, 256);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(x + 22, 0, 2, 256);
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fillRect(x + 2, 0, 2, 256);
    }
  }
  const tex = finishTex(c, rep[0], rep[1], true);
  texCache.set(key, tex);
  return tex;
}

export function getGroundTexture(kind = "grass", c1 = "#6f934a", c2 = "#618440", seed = 5, rep = [1, 1]) {
  const key = `gnd:${kind}:${c1}:${c2}:${seed}:${rep.join("x")}`;
  if (texCache.has(key)) return texCache.get(key);
  const [c, ctx] = makeCanvas(256);
  const rnd = seededRand(seed);
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 256, 256);

  if (kind === "striped") {
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x, 0, 32, 256);
    }
  } else if (kind === "checker") {
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        ctx.fillStyle = ((x / 64 + y / 64) % 2 === 0) ? c1 : c2;
        ctx.fillRect(x, y, 64, 64);
      }
    }
  } else if (kind === "cobble") {
    ctx.fillStyle = c2;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 22) {
      const off = ((y / 22) % 2) * 14;
      for (let x = -14; x < 270; x += 28) {
        ctx.fillStyle = jitterColor(c1, rnd, 20);
        ctx.fillRect(x + off + 2, y + 2, 24, 18);
      }
    }
  } else if (kind === "gravel") {
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = rnd() > 0.45 ? jitterColor(c1, rnd, 22) : jitterColor(c2, rnd, 16);
      const sz = 1 + rnd() * 3.2;
      ctx.fillRect(rnd() * 256, rnd() * 256, sz, sz);
    }
  } else if (kind === "tiles") {
    ctx.fillStyle = c2;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = jitterColor(c1, rnd, 12);
        ctx.fillRect(x + 1.5, y + 1.5, 29, 29);
      }
    }
  } else if (kind === "deck") {
    for (let y = 0; y < 256; y += 16) {
      ctx.fillStyle = jitterColor(c1, rnd, 15);
      ctx.fillRect(0, y, 256, 14);
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.fillRect(0, y + 14, 256, 2);
    }
  } else if (kind === "mosaic") {
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = jitterColor(rnd() > 0.25 ? c1 : c2, rnd, 16);
        ctx.fillRect(x + 0.5, y + 0.5, 15, 15);
      }
    }
  } else {
    // Organic grass/soil noise
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = rnd() > 0.5 ? jitterColor(c1, rnd, 14) : jitterColor(c2, rnd, 14);
      ctx.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 2 + rnd() * 4);
    }
  }
  const tex = finishTex(c, rep[0], rep[1], true);
  texCache.set(key, tex);
  return tex;
}

export function getWindowTexture(lit = false) {
  const key = `win:${lit}`;
  if (texCache.has(key)) return texCache.get(key);
  const [c, ctx] = makeCanvas(128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  if (lit) {
    grad.addColorStop(0, "#ffe4a1");
    grad.addColorStop(1, "#f2b254");
  } else {
    grad.addColorStop(0, "#3a4c5e");
    grad.addColorStop(1, "#1e2936");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "#f2eee2";
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 120, 120);
  // mullions
  ctx.fillStyle = "#f2eee2";
  ctx.fillRect(60, 0, 8, 128);
  ctx.fillRect(0, 42, 128, 6);
  ctx.fillRect(0, 84, 128, 6);
  const tex = finishTex(c, 1, 1, true);
  texCache.set(key, tex);
  return tex;
}
