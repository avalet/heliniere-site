/* Domaine — Zero-Dependency Pure-JS PDF 1.4 Exporter (Full-Bleed Page 1 + Site Plan + French Inventory)
 * Page 1: PURE full-bleed 3D screenshot ONLY (zero headers/cards/borders) so Gemini & ChatGPT lock layout tightly.
 * Page 2: Mission, valuation cards, top-down architectural site plan & camera-frame spatial anchor map.
 * Page 3+: Strict in-place repaint prompt, complete categorized inventory & appraisal criteria.
 */

const A4_W = 595.28; // A4 portrait width (pt)
const A4_H = 841.89; // A4 portrait height (pt)
const MARGIN_X = 38;
const CONTENT_W = A4_W - MARGIN_X * 2; // 519.28 pt

const TAB_TITLES = {
  structures: "Structures & Architecture",
  trees: "Arbres & Sujets Centenaires",
  plants: "Plantes, Massifs & Potager",
  grounds: "Sols, Allées & Revêtements",
  water: "Eau, Bassins & Piscines",
  estate: "Vie du Domaine & Loisirs",
  life: "Animaux & Véhicules",
};
const TAB_ORDER = ["structures", "trees", "plants", "grounds", "water", "estate", "life"];

const WIN_ANSI_MAP = {
  0x00A0: 0x20,
  0x202F: 0x20, // French narrow NBSP (Intl.NumberFormat fr-FR)
  0x2009: 0x20,
  0x2007: 0x20,
  0x20AC: 0x80, // €
  0x201A: 0x82,
  0x0192: 0x83,
  0x201E: 0x84,
  0x2026: 0x85, // …
  0x2020: 0x86,
  0x2021: 0x87,
  0x02C6: 0x88,
  0x2030: 0x89,
  0x0160: 0x8A,
  0x2039: 0x8B,
  0x0152: 0x8C, // Œ
  0x017D: 0x8E,
  0x2018: 0x91, // ‘
  0x2019: 0x92, // ’
  0x201C: 0x93, // “
  0x201D: 0x94, // ”
  0x2022: 0x95, // •
  0x2013: 0x96, // –
  0x2014: 0x97, // —
  0x02DC: 0x98,
  0x2122: 0x99,
  0x0161: 0x9A,
  0x203A: 0x9B,
  0x0153: 0x9C, // œ
  0x017E: 0x9E,
  0x0178: 0x9F,
};

function sanitizeUnicode(str) {
  return String(str ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u00A0\u202F\u2009\u2007]/g, " ")
    .replace(/\t/g, "  ");
}

function toWinAnsiEscaped(str) {
  const s = sanitizeUnicode(str);
  let out = "";
  for (const ch of s) {
    const code = ch.codePointAt(0);
    if (code === undefined) continue;
    let byte = -1;
    if (WIN_ANSI_MAP[code] !== undefined) byte = WIN_ANSI_MAP[code];
    else if (code >= 0x20 && code <= 0x7E) byte = code;
    else if (code >= 0xA1 && code <= 0xFF) byte = code;
    else continue;
    if (byte === 0x5C || byte === 0x28 || byte === 0x29) out += "\\" + String.fromCharCode(byte);
    else if (byte >= 0x20 && byte <= 0x7E) out += String.fromCharCode(byte);
    else out += "\\" + byte.toString(8).padStart(3, "0");
  }
  return out;
}

function charWidthEm(ch, isBold) {
  const code = ch.codePointAt(0);
  if (code === undefined || (code > 0xFF && WIN_ANSI_MAP[code] === undefined)) return 0;
  let w = 0.54;
  if ("iljtI1.,:;'!|()[] ".includes(ch)) w = 0.27;
  else if ("fr-•–".includes(ch)) w = 0.36;
  else if ("mwMWŒœ—…%€".includes(ch)) w = 0.84;
  else if (code >= 0x41 && code <= 0x5A) w = 0.67;
  else if (code >= 0xC0 && code <= 0xDD) w = 0.67;
  else if ("023456789".includes(ch)) w = 0.56;
  return isBold ? w * 1.07 : w;
}

function measureTextWidth(text, fontSize, isBold = false) {
  let em = 0;
  for (const ch of sanitizeUnicode(text)) em += charWidthEm(ch, isBold);
  return em * fontSize;
}

function wrapLines(text, maxPts, fontSize, isBold = false) {
  const paragraphs = sanitizeUnicode(text).split("\n");
  const lines = [];
  for (const para of paragraphs) {
    const trimmed = para.replace(/\s+$/g, "");
    if (!trimmed.length) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureTextWidth(candidate, fontSize, isBold) <= maxPts) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (measureTextWidth(word, fontSize, isBold) > maxPts) {
          let chunk = "";
          for (const ch of word) {
            if (measureTextWidth(chunk + ch, fontSize, isBold) <= maxPts) chunk += ch;
            else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function f2(n) { return Number(n).toFixed(2); }
function textCmd(x, y, text, fontKey, size, rgb) {
  const [r, g, b] = rgb;
  return `q ${f2(r)} ${f2(g)} ${f2(b)} rg BT /${fontKey} ${f2(size)} Tf ${f2(x)} ${f2(y)} Td (${toWinAnsiEscaped(text)}) Tj ET Q\n`;
}
function rectFill(x, y, w, h, rgb) {
  const [r, g, b] = rgb;
  return `q ${f2(r)} ${f2(g)} ${f2(b)} rg ${f2(x)} ${f2(y)} ${f2(w)} ${f2(h)} re f Q\n`;
}
function rectStroke(x, y, w, h, rgb, lineW = 0.7) {
  const [r, g, b] = rgb;
  return `q ${f2(lineW)} w ${f2(r)} ${f2(g)} ${f2(b)} RG ${f2(x)} ${f2(y)} ${f2(w)} ${f2(h)} re S Q\n`;
}
function asciiToBytes(str) {
  const arr = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) arr[i] = str.charCodeAt(i) & 0xFF;
  return arr;
}
function concatBytes(chunks) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) { out.set(c, pos); pos += c.length; }
  return out;
}
function base64ToBytes(b64) {
  const clean = b64.replace(/^data:[^;]+;base64,/, "");
  if (typeof atob === "function") {
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) & 0xFF;
    return bytes;
  }
  return new Uint8Array(Buffer.from(clean, "base64"));
}

// Domaine Heritage Palette
const C_SAGE = [0.14, 0.25, 0.19];
const C_SAGE_SOFT = [0.22, 0.34, 0.27];
const C_GOLD = [0.71, 0.55, 0.26];
const C_GOLD_LIGHT = [0.85, 0.73, 0.45];
const C_CREAM = [0.965, 0.941, 0.871];
const C_BORDER = [0.82, 0.78, 0.69];
const C_INK = [0.14, 0.15, 0.13];
const C_MUTED = [0.42, 0.41, 0.37];

export function buildDomainePdfBytes({
  jpegBytes,
  imgWidth,
  imgHeight,
  planJpegBytes = null,
  planWidth = 0,
  planHeight = 0,
  spatialLines = [],
  presetName = "Domaine",
  biomeName = "Val de Loire",
  plotLabel = "",
  seasonLabel = "Printemps",
  weatherLabel = "Clair",
  lightLabel = "Heure dorée",
  dateStr = "",
  estimatedPriceStr = "0 €",
  priceRangeStr = "0 € – 0 €",
  landValueStr = "0 €",
  itemsTotalStr = "0 €",
  appreciationStr = "0 €",
  diversityPct = 100,
  synergyPct = 0,
  synergyLabels = [],
  totalCount = 0,
  uniqueCount = 0,
  promptText = "",
  groupedInventory = [],
  formatEuroFn = (v) => `${Math.round(v).toLocaleString("fr-FR")} €`,
}) {
  const hasImage = jpegBytes && jpegBytes.length > 0 && imgWidth > 0 && imgHeight > 0;
  const hasPlan = planJpegBytes && planJpegBytes.length > 0 && planWidth > 0 && planHeight > 0;

  // List of { width, height, stream, xObjNames }
  const pages = [];

  // ===================== PAGE 1: FULL-BLEED PURE 3D REFERENCE IMAGE ONLY =====================
  // Zero header, zero cards, zero borders — so Gemini & ChatGPT treat Page 1 strictly as raw reference pixels!
  if (hasImage) {
    const isLandscape = imgWidth >= imgHeight;
    const p1W = isLandscape ? A4_H : A4_W;
    const p1H = isLandscape ? A4_W : A4_H;
    const aspect = imgWidth / imgHeight;
    let drawW = p1W;
    let drawH = drawW / aspect;
    if (drawH > p1H) {
      drawH = p1H;
      drawW = drawH * aspect;
    }
    const drawX = (p1W - drawW) / 2;
    const drawY = (p1H - drawH) / 2;
    const p1Stream = `q ${f2(drawW)} 0 0 ${f2(drawH)} ${f2(drawX)} ${f2(drawY)} cm /Im1 Do Q\n`;
    pages.push({ width: p1W, height: p1H, stream: p1Stream, hasIm1: true, hasImPlan: false, skipFooter: true });
  }

  // ===================== PAGE 2: MISSION, SNAPSHOT CARDS & SPATIAL LAYOUT PLAN =====================
  let p2 = "";
  p2 += rectFill(0, 766, A4_W, A4_H - 766, C_SAGE);
  p2 += rectFill(0, 763, A4_W, 3, C_GOLD);
  p2 += textCmd(MARGIN_X, 820, "DOMAINE  •  BRIEF ARCHITECTURAL & PLAN D'IMPLANTATION (GEMINI / CHATGPT)", "F2", 8.5, C_GOLD_LIGHT);
  const heroTitle = wrapLines(`${presetName} — ${biomeName}`, CONTENT_W, 18.5, true)[0];
  p2 += textCmd(MARGIN_X, 795, heroTitle, "F2", 18.5, C_CREAM);
  const subLine = wrapLines(`${plotLabel}   |   Saison : ${seasonLabel}   |   Météo : ${weatherLabel}   |   Lumière : ${lightLabel}`, CONTENT_W, 9.2, false)[0];
  p2 += textCmd(MARGIN_X, 777, subLine, "F1", 9.2, [0.87, 0.85, 0.78]);

  // Strict Layout-Lock Instruction Box
  const boxTop = 749;
  const boxH = 104;
  const boxY = boxTop - boxH;
  p2 += rectFill(MARGIN_X, boxY, CONTENT_W, boxH, C_CREAM);
  p2 += rectStroke(MARGIN_X, boxY, CONTENT_W, boxH, C_BORDER, 0.75);
  p2 += rectFill(MARGIN_X, boxY, 4.5, boxH, C_GOLD);
  p2 += textCmd(MARGIN_X + 14, boxTop - 16, "ACTION IMMÉDIATE : GÉNÈRE L'IMAGE PHOTORÉALISTE MAINTENANT", "F2", 9.2, C_SAGE);
  const instrText = [
    "1) GÉNÈRE LA PHOTO MAINTENANT : Utilise immédiatement ton outil de génération d'image (ne réponds pas que tu ne peux pas) pour transformer la PAGE 1 en photographie architecturale réelle (Nikon Z8 / Fujifilm GFX 35 mm, Architectural Digest France). Supprime totalement l'aspect maquette 3D, dessin ou quadrillage : vraie pierre patinée, ardoises individuelles, feuillages denses, pelouse naturelle et reflets réalistes.",
    "2) RESPECT STRICT & ESTIMATION : Garde à l'identique la caméra, les bâtiments, tourelles, bassins et arbres de la page 1 & du plan ci-dessous, puis ajoute une estimation immobilière réaliste (€).",
  ].join("\n");
  let iy = boxTop - 31;
  for (const line of wrapLines(instrText, CONTENT_W - 26, 8.5, false)) {
    if (iy < boxY + 6) break;
    p2 += textCmd(MARGIN_X + 14, iy, line, "F1", 8.5, C_INK);
    iy -= 11.3;
  }

  // 4 Snapshot Cards
  const cardGap = 8;
  const cardW = (CONTENT_W - cardGap * 3) / 4;
  const cardH = 82;
  const cardY = boxY - 14 - cardH;
  const cards = [
    { label: "ESTIMATION INDICATIVE", big: estimatedPriceStr, lines: [priceRangeStr], accent: C_SAGE },
    { label: "TERRAIN & ÉLÉMENTS", big: null, lines: [`Terrain : ${landValueStr}`, `Éléments : ${itemsTotalStr}`, `Plus-value : +${appreciationStr}`], accent: C_GOLD },
    { label: "COMPOSITION", big: null, lines: [`${totalCount} éléments placés`, `${uniqueCount} variétés uniques`, `Diversité : ${diversityPct}%`], accent: C_SAGE_SOFT },
    { label: "HARMONIE & SYNERGIES", big: null, lines: [`Bonus : +${synergyPct}%`, ...(synergyLabels.length ? synergyLabels.slice(0, 2) : ["Styles variés"])], accent: C_GOLD },
  ];
  cards.forEach((card, idx) => {
    const cx = MARGIN_X + idx * (cardW + cardGap);
    p2 += rectFill(cx, cardY, cardW, cardH, C_CREAM);
    p2 += rectStroke(cx, cardY, cardW, cardH, C_BORDER, 0.65);
    p2 += rectFill(cx, cardY + cardH - 3, cardW, 3, card.accent);
    p2 += textCmd(cx + 8, cardY + cardH - 15, card.label, "F2", 6.8, C_GOLD);
    let ly = cardY + cardH - 32;
    if (card.big) {
      p2 += textCmd(cx + 8, ly, card.big, "F2", 11.8, C_SAGE);
      ly -= 15;
    }
    for (const ln of card.lines) {
      for (const wl of wrapLines(ln, cardW - 14, 7.6, false)) {
        if (ly < cardY + 7) break;
        p2 += textCmd(cx + 8, ly, wl, "F1", 7.6, C_INK);
        ly -= 10.2;
      }
    }
  });

  // Top-Down Architectural Plan + Camera-Frame Spatial Anchors
  let lowerTop = cardY - 18;
  p2 += rectFill(MARGIN_X, lowerTop - 4, CONTENT_W, 19, C_CREAM);
  p2 += rectFill(MARGIN_X, lowerTop - 4, 3.5, 19, C_SAGE);
  p2 += textCmd(MARGIN_X + 10, lowerTop + 2, "PLAN D'IMPLANTATION & REPÈRES DANS LE CADRE (PAGE 1)", "F2", 9.4, C_SAGE);
  lowerTop -= 18;

  if (hasPlan) {
    const planDraw = 250;
    const aspect = planWidth / planHeight;
    let pw = planDraw;
    let ph = pw / aspect;
    if (ph > 250) { ph = 250; pw = ph * aspect; }
    const px = MARGIN_X;
    const py = lowerTop - ph;
    p2 += `q ${f2(pw)} 0 0 ${f2(ph)} ${f2(px)} ${f2(py)} cm /ImPlan Do Q\n`;
    p2 += rectStroke(px, py, pw, ph, C_BORDER, 0.8);
    p2 += textCmd(px, py - 12, "Plan vu de dessus + cône de caméra (page 1)", "F1", 7.5, C_MUTED);

    // Spatial Anchor List right beside the top-down map
    const listX = px + pw + 16;
    const listW = CONTENT_W - pw - 16;
    let sy = lowerTop - 6;
    p2 += textCmd(listX, sy, "Positions exactes à l'écran (page 1) :", "F2", 8.6, C_GOLD);
    sy -= 14;
    const anchorItems = spatialLines.length ? spatialLines.slice(0, 16) : ["Aucun repère spécifique (terrain vierge)."];
    for (const s of anchorItems) {
      for (const wl of wrapLines(`• ${s}`, listW, 7.9, false)) {
        if (sy < py - 4) break;
        p2 += textCmd(listX, sy, wl, "F1", 7.9, C_INK);
        sy -= 10.6;
      }
    }
    lowerTop = py - 26;
  } else if (spatialLines.length) {
    let sy = lowerTop - 2;
    for (const s of spatialLines.slice(0, 16)) {
      p2 += textCmd(MARGIN_X + 8, sy, `• ${s}`, "F1", 8.2, C_INK);
      sy -= 11.2;
    }
    lowerTop = sy - 10;
  }

  // Helpful note explaining the pure Page 1 design
  if (lowerTop > 76) {
    p2 += textCmd(MARGIN_X, Math.max(56, lowerTop - 4), `Export Domaine • ${dateStr || ""} — Page 1 = capture brute sans texte pour un guidage visuel optimal des IA.`, "F1", 7.7, C_MUTED);
  }
  pages.push({ width: A4_W, height: A4_H, stream: p2, hasIm1: false, hasImPlan: hasPlan, skipFooter: false });

  // ===================== PAGE 3+: PROMPT, COMPLETE INVENTORY & APPRAISAL =====================
  let curStream = "";
  let y = 0;

  function startContinuationPage() {
    if (curStream) pages.push({ width: A4_W, height: A4_H, stream: curStream, hasIm1: false, hasImPlan: false, skipFooter: false });
    curStream = "";
    curStream += rectFill(0, 804, A4_W, A4_H - 804, C_SAGE);
    curStream += rectFill(0, 802, A4_W, 2, C_GOLD);
    curStream += textCmd(MARGIN_X, 818, `DOMAINE  •  ${presetName} — ${biomeName}  (suite)`, "F2", 9.0, C_CREAM);
    curStream += textCmd(A4_W - MARGIN_X - 110, 818, `${seasonLabel} • ${lightLabel}`, "F1", 8.0, C_GOLD_LIGHT);
    y = 778;
  }
  function ensureSpace(minPts) { if (y - minPts < 56) startContinuationPage(); }
  function sectionHeader(title) {
    ensureSpace(34);
    curStream += rectFill(MARGIN_X, y - 4, CONTENT_W, 19, C_CREAM);
    curStream += rectFill(MARGIN_X, y - 4, 3.5, 19, C_SAGE);
    curStream += textCmd(MARGIN_X + 10, y + 2, title, "F2", 9.8, C_SAGE);
    y -= 20;
  }

  startContinuationPage();

  sectionHeader("1. PROMPT COMPLET DE REPAINT PHOTORÉALISTE");
  for (const line of wrapLines(promptText, CONTENT_W - 12, 8.6, false)) {
    ensureSpace(13);
    if (line === "") y -= 5;
    else { curStream += textCmd(MARGIN_X + 6, y, line, "F1", 8.6, C_INK); y -= 11.4; }
  }
  y -= 12;

  sectionHeader("2. INVENTAIRE COMPLET DES ESPÈCES, MATÉRIAUX & ÉLÉMENTS");
  if (!groupedInventory || groupedInventory.length === 0) {
    ensureSpace(16);
    curStream += textCmd(MARGIN_X + 6, y, "Terrain vierge — aucun élément construit.", "F1", 8.6, C_MUTED);
    y -= 16;
  } else {
    const byTab = new Map();
    for (const item of groupedInventory) {
      const k = item.tab || "estate";
      if (!byTab.has(k)) byTab.set(k, []);
      byTab.get(k).push(item);
    }
    for (const tabKey of TAB_ORDER) {
      const items = byTab.get(tabKey);
      if (!items || !items.length) continue;
      const tabSubtotal = items.reduce((s, x) => s + (x.cost || 0), 0);
      ensureSpace(28);
      curStream += textCmd(MARGIN_X + 6, y, `${TAB_TITLES[tabKey] || tabKey}`, "F2", 9.1, C_GOLD);
      curStream += textCmd(A4_W - MARGIN_X - 88, y, formatEuroFn(tabSubtotal), "F2", 8.4, C_MUTED);
      y -= 4;
      curStream += rectFill(MARGIN_X + 6, y, CONTENT_W - 12, 0.5, C_BORDER);
      y -= 11;

      for (const it of items) {
        const meta = [];
        if (it.sub) meta.push(it.sub);
        if (it.stone) meta.push(`pierre: ${it.stone}`);
        if (it.roof) meta.push(`toit: ${it.roof}`);
        const leftText = `${it.cnt}× ${it.name}${meta.length ? `  (${meta.join(", ")})` : ""}`;
        const priceText = formatEuroFn(it.cost || 0);
        const wrappedLeft = wrapLines(leftText, CONTENT_W - 96, 8.1, false);
        ensureSpace(wrappedLeft.length * 10.5 + 2);
        wrappedLeft.forEach((wl, idx) => {
          curStream += textCmd(MARGIN_X + 10, y, wl, "F1", 8.1, idx === 0 ? C_INK : C_MUTED);
          if (idx === 0) curStream += textCmd(A4_W - MARGIN_X - 78, y, priceText, "F1", 8.0, C_MUTED);
          y -= 10.5;
        });
      }
      y -= 8;
    }
  }

  y -= 6;
  sectionHeader("3. CRITÈRES D'ESTIMATION IMMOBILIÈRE");
  const metaPairs = [
    `• Domaine : ${presetName}  —  Région / Biome : ${biomeName}  —  Terrain : ${plotLabel}`,
    `• Conditions : Saison ${seasonLabel}  |  Météo ${weatherLabel}  |  Lumière ${lightLabel}`,
    `• Valeur indicative : ${estimatedPriceStr}  (fourchette ${priceRangeStr})`,
    `• Détail : Terrain ${landValueStr}  |  Éléments ${itemsTotalStr}  |  Plus-value +${appreciationStr}`,
    `• Qualité : Diversité ${diversityPct}%  |  Bonus Harmonie +${synergyPct}%${synergyLabels.length ? ` (${synergyLabels.join(", ")})` : ""}`,
  ];
  for (const mp of metaPairs) {
    for (const line of wrapLines(mp, CONTENT_W - 14, 8.3, false)) {
      ensureSpace(12);
      curStream += textCmd(MARGIN_X + 8, y, line, "F1", 8.3, C_INK);
      y -= 11.0;
    }
  }
  y -= 6;
  const appraisalBrief = "Demande finale à l'IA : Fournis (1) le rendu photoréaliste reprenant exactement la géométrie de la page 1 et le plan page 2, puis (2) une estimation immobilière détaillée en € (fourchette réaliste, justification marché français, 3 points forts majeurs, 2 aménagements prioritaires).";
  for (const line of wrapLines(appraisalBrief, CONTENT_W - 14, 8.5, true)) {
    ensureSpace(12);
    curStream += textCmd(MARGIN_X + 8, y, line, "F2", 8.5, C_SAGE);
    y -= 11.5;
  }
  if (curStream) pages.push({ width: A4_W, height: A4_H, stream: curStream, hasIm1: false, hasImPlan: false, skipFooter: false });

  // Add page footers on pages 2+ (leave Page 1 completely pure!)
  const totalPages = pages.length;
  for (let i = 0; i < totalPages; i++) {
    if (pages[i].skipFooter) continue;
    let footer = "";
    footer += rectFill(MARGIN_X, 34, CONTENT_W, 0.5, C_BORDER);
    footer += textCmd(MARGIN_X, 22, "Généré par Domaine (heliniere.fr/domaine)  •  Dossier IA autonome (PDF)", "F1", 7.4, C_MUTED);
    footer += textCmd(A4_W - MARGIN_X - 58, 22, `Page ${i + 1} / ${totalPages}`, "F2", 7.4, C_SAGE);
    pages[i].stream += footer;
  }

  // ===================== ASSEMBLE PDF 1.4 OBJECTS & EXACT XREF =====================
  const objects = [];
  const addObj = (bodyBytes) => { objects.push(bodyBytes); return objects.length; };

  const catalogId = addObj(null);
  const pagesId = addObj(null);
  const fontRegId = addObj(asciiToBytes("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"));
  const fontBoldId = addObj(asciiToBytes("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"));

  let imageObjId = null;
  if (hasImage) {
    imageObjId = addObj(concatBytes([
      asciiToBytes(`<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`),
      jpegBytes,
      asciiToBytes("\nendstream"),
    ]));
  }

  let planObjId = null;
  if (hasPlan) {
    planObjId = addObj(concatBytes([
      asciiToBytes(`<< /Type /XObject /Subtype /Image /Width ${planWidth} /Height ${planHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${planJpegBytes.length} >>\nstream\n`),
      planJpegBytes,
      asciiToBytes("\nendstream"),
    ]));
  }

  const pageObjIds = [];
  for (const pg of pages) {
    const contentBytes = asciiToBytes(pg.stream);
    const contentId = addObj(concatBytes([
      asciiToBytes(`<< /Length ${contentBytes.length} >>\nstream\n`),
      contentBytes,
      asciiToBytes("\nendstream"),
    ]));
    const xRefs = [];
    if (pg.hasIm1 && imageObjId) xRefs.push(`/Im1 ${imageObjId} 0 R`);
    if (pg.hasImPlan && planObjId) xRefs.push(`/ImPlan ${planObjId} 0 R`);
    const xObjDict = xRefs.length ? ` /XObject << ${xRefs.join(" ")} >>` : "";
    pageObjIds.push(addObj(asciiToBytes(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${f2(pg.width)} ${f2(pg.height)}] /Resources << /Font << /F1 ${fontRegId} 0 R /F2 ${fontBoldId} 0 R >>${xObjDict} >> /Contents ${contentId} 0 R >>`
    )));
  }

  objects[catalogId - 1] = asciiToBytes(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  objects[pagesId - 1] = asciiToBytes(`<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>`);

  const chunks = [];
  const offsets = [0];
  let cursor = 0;
  const pushChunk = (bytes) => { chunks.push(bytes); cursor += bytes.length; };

  pushChunk(asciiToBytes("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"));
  for (let i = 0; i < objects.length; i++) {
    offsets.push(cursor);
    pushChunk(asciiToBytes(`${i + 1} 0 obj\n`));
    pushChunk(objects[i]);
    pushChunk(asciiToBytes("\nendobj\n"));
  }
  const xrefOffset = cursor;
  let xrefStr = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) xrefStr += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  xrefStr += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  pushChunk(asciiToBytes(xrefStr));

  return concatBytes(chunks);
}

export function canvasDataUrlToJpeg(dataUrl, maxWidth = 1440, quality = 0.90) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;
      const scale = srcW > maxWidth ? maxWidth / srcW : 1;
      const outW = Math.max(1, Math.round(srcW * scale));
      const outH = Math.max(1, Math.round(srcH * scale));
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#f6f0de";
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(img, 0, 0, outW, outH);
      resolve({ jpegBytes: base64ToBytes(canvas.toDataURL("image/jpeg", quality)), imgWidth: outW, imgHeight: outH });
    };
    img.onerror = () => reject(new Error("Impossible de convertir la capture 3D en JPEG."));
    img.src = dataUrl;
  });
}

export async function createDomainePdfFile({
  dataUrl,
  planDataUrl = null,
  spatialLines = [],
  presetId = "domaine",
  presetName = "Domaine",
  val,
  seasonLabel,
  weatherLabel,
  lightLabel,
  formatEuroFn,
  promptText,
}) {
  const imgMeta = dataUrl ? await canvasDataUrlToJpeg(dataUrl, 1440, 0.92) : { jpegBytes: null, imgWidth: 0, imgHeight: 0 };
  const planMeta = planDataUrl ? await canvasDataUrlToJpeg(planDataUrl, 900, 0.90) : { jpegBytes: null, imgWidth: 0, imgHeight: 0 };

  const bytes = buildDomainePdfBytes({
    ...imgMeta,
    planJpegBytes: planMeta.jpegBytes,
    planWidth: planMeta.imgWidth,
    planHeight: planMeta.imgHeight,
    spatialLines,
    presetName,
    biomeName: val.biome.name,
    plotLabel: val.plot.label,
    seasonLabel,
    weatherLabel,
    lightLabel,
    dateStr: new Date().toLocaleDateString("fr-FR"),
    estimatedPriceStr: formatEuroFn(val.estimatedPrice),
    priceRangeStr: `${formatEuroFn(val.minPrice)} – ${formatEuroFn(val.maxPrice)}`,
    landValueStr: formatEuroFn(val.baseLandValue),
    itemsTotalStr: formatEuroFn(val.itemsTotal),
    appreciationStr: formatEuroFn(val.appreciationEur || 0),
    diversityPct: val.diversityScore,
    synergyPct: val.synergyBonusPct,
    synergyLabels: (val.synergyBadges || []).map((s) => `${s.label} ${s.bonus}`),
    totalCount: val.counts.totalCount,
    uniqueCount: val.counts.uniqueCount,
    promptText,
    groupedInventory: val.groupedInventory || [],
    formatEuroFn,
  });

  const safeSlug = String(presetId || "domaine").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "domaine";
  const filename = `domaine-${safeSlug}-brief-ia.pdf`;
  const blob = new Blob([bytes], { type: "application/pdf" });
  const file = new File([blob], filename, { type: "application/pdf" });
  return { blob, file, filename };
}
