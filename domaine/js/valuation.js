/* Domaine — Real Estate Valuation Engine (Flip Margins, Diminishing Returns, Style/Biome Synergies, Appreciation & AI Render) */
import { getCatalogById, formatEuro } from "./catalog500.js?v=21";
import { BIOMES, PLOT_SIZES } from "./terrain.js?v=21";
import { SEASON_LABELS, WEATHER_LABELS, LIGHT_LABELS } from "./environment.js?v=21";

const MODULAR_KINDS = new Set(["ground_tile", "wall", "balustrade", "hedge", "vineyard", "lavender_row"]);

export function computeEstateValuation(placedItems, biomeId, plotSizeId, terrain, env, careerState = null) {
  const biome = BIOMES[biomeId] || BIOMES.loire;
  const plot = PLOT_SIZES[plotSizeId] || PLOT_SIZES.classic;

  const categoryTotals = {
    structures: 0,
    trees: 0,
    plants: 0,
    grounds: 0,
    water: 0,
    estate: 0,
    life: 0,
  };

  let itemsTotal = 0;
  let adjustedItemsValue = 0;
  let diminishingPenaltyEur = 0;
  const idCounts = new Map();
  const stoneCounts = new Map();
  const roofCounts = new Map();
  let buildingCount = 0;
  let treeCount = 0;
  let plantCount = 0;
  let leisureCount = 0;
  let hasWater = false;
  let hasStructure = false;
  let biomeMatches = 0;

  for (const entry of placedItems) {
    const def = getCatalogById(entry.id);
    const cost = def.cost || 0;
    itemsTotal += cost;
    if (categoryTotals[def.tab] !== undefined) categoryTotals[def.tab] += cost;

    const prevCount = idCounts.get(def.id) || 0;
    idCounts.set(def.id, prevCount + 1);
    const copyNum = prevCount + 1;

    // House-Flipper Margin (1.28x base) tapered by duplicate diminishing returns!
    const isModular = MODULAR_KINDS.has(def.kind) || MODULAR_KINDS.has(def.params?.ptype);
    let dimMult = 1.0;
    if (isModular) {
      if (copyNum > 14) dimMult = 0.52;
      else if (copyNum > 8) dimMult = 0.78;
    } else {
      if (copyNum >= 8) dimMult = 0.38;
      else if (copyNum >= 5) dimMult = 0.58;
      else if (copyNum >= 3) dimMult = 0.80;
    }

    const baseMarginVal = cost * 1.14;
    const effVal = baseMarginVal * dimMult;
    adjustedItemsValue += effVal;
    diminishingPenaltyEur += baseMarginVal - effVal;

    // Style & Biome Tracking
    if (def.biomeTags?.includes(biomeId)) biomeMatches++;
    if (def.tab === "structures") hasStructure = true;
    if (def.kind === "chateau_wing" || def.kind === "house" || def.kind === "turret" || def.kind === "grange" || def.kind === "pigeonnier" || def.kind === "chapel") {
      buildingCount++;
      if (def.params?.stone) stoneCounts.set(def.params.stone, (stoneCounts.get(def.params.stone) || 0) + 1);
      if (def.params?.roof) roofCounts.set(def.params.roof, (roofCounts.get(def.params.roof) || 0) + 1);
    }
    if (def.kind === "tree") treeCount++;
    if (def.kind === "plant") plantCount++;
    if (def.tab === "estate") leisureCount++;
    if (def.kind === "pool" || def.kind === "pond" || def.kind === "fountain") hasWater = true;
  }

  // Diversity score (0..100%)
  const totalCount = placedItems.length;
  const uniqueCount = idCounts.size;
  const diversityScore = totalCount === 0 ? 100 : Math.min(100, Math.round((uniqueCount / Math.max(1, totalCount * 0.75)) * 100));

  // Style & Biome Harmony Synergy Bonuses (capped at +35%)
  const synergyBadges = [];
  let synergyPct = 0;

  if (buildingCount >= 2) {
    const topStone = Math.max(0, ...stoneCounts.values());
    if (topStone / buildingCount >= 0.65) {
      synergyPct += 0.06;
      synergyBadges.push({ label: "Harmonie des Pierres", bonus: "+6%" });
    }
    const topRoof = Math.max(0, ...roofCounts.values());
    if (topRoof / buildingCount >= 0.65) {
      synergyPct += 0.04;
      synergyBadges.push({ label: "Harmonie des Toitures", bonus: "+4%" });
    }
  }
  if (totalCount >= 3 && biomeMatches > 0) {
    const ratio = biomeMatches / totalCount;
    const bBonus = Math.min(0.10, Math.round((ratio * 0.14) * 100) / 100);
    if (bBonus >= 0.02) {
      synergyPct += bBonus;
      synergyBadges.push({ label: `Accord ${biome.name.split(" ")[0]}`, bonus: `+${Math.round(bBonus * 100)}%` });
    }
  }
  if (hasStructure && hasWater && treeCount >= 5 && plantCount >= 3 && leisureCount >= 1) {
    synergyPct += 0.08;
    synergyBadges.push({ label: "Domaine Complet", bonus: "+8%" });
  }
  const hasSculpted = terrain?.hasSculptedWater?.() || false;
  if (hasSculpted || biomeId === "normandy_beach" || biomeId === "ruisseau_meadow") {
    synergyPct += 0.05;
    synergyBadges.push({ label: "Front d'Eau", bonus: "+5%" });
  }
  synergyPct = Math.min(0.35, synergyPct);

  const baseLandValue = Math.round(plot.landCost * biome.landMult);
  const appreciationEur = careerState ? Math.round(careerState.landAppreciation || 0) : 0;
  const prestigeFactor = 0.85 + biome.prestige * 0.16; // gentle realistic regional market uplift

  const estimatedPrice = Math.round((baseLandValue + appreciationEur + adjustedItemsValue * (1 + synergyPct) * prestigeFactor) / 100) * 100;
  const minPrice = Math.round((estimatedPrice * 0.92) / 100) * 100;
  const maxPrice = Math.round((estimatedPrice * 1.10) / 100) * 100;

  const totalInvestment = careerState
    ? Math.round((careerState.parcelCostPaid || 0) + (careerState.constructionSpent || 0))
    : baseLandValue + itemsTotal;
  const netProfit = estimatedPrice - totalInvestment;

  // Deduplicated French inventory list sorted by total value
  const grouped = [...idCounts.entries()].map(([id, cnt]) => {
    const def = getCatalogById(id);
    return {
      id,
      cnt,
      name: def.name,
      sub: def.sub || "",
      tab: def.tab,
      cost: (def.cost || 0) * cnt,
      unitCost: def.cost || 0,
      stone: def.params?.stone || null,
      roof: def.params?.roof || null,
    };
  }).sort((a, b) => b.cost - a.cost);

  const inventoryLines = grouped.slice(0, 28).map((g) => `${g.cnt}× ${g.name}`);

  return {
    biome,
    plot,
    itemsTotal,
    baseLandValue,
    appreciationEur,
    totalInvestment,
    adjustedItemsValue: Math.round(adjustedItemsValue),
    diminishingPenaltyEur: Math.round(diminishingPenaltyEur),
    diversityScore,
    synergyBonusPct: Math.round(synergyPct * 100),
    synergyBadges,
    estimatedPrice,
    minPrice,
    maxPrice,
    netProfit,
    categoryTotals,
    inventoryLines,
    groupedInventory: grouped,
    counts: { totalCount, uniqueCount, buildingCount, treeCount, plantCount, leisureCount, hasWater },
  };
}

export const DEFAULT_CLOUDFLARE_AI_ENDPOINT = ""; // Set after running `cf deploy` in domaine/worker/

export function getCloudflareAiEndpoint() {
  if (typeof window !== "undefined" && window.DOMAINE_AI_URL) {
    return String(window.DOMAINE_AI_URL).trim().replace(/\/+$/, "");
  }
  try {
    const saved = localStorage.getItem("domaine_cf_worker_url");
    if (saved) return saved.trim().replace(/\/+$/, "");
  } catch { /* ignore storage errors */ }
  return DEFAULT_CLOUDFLARE_AI_ENDPOINT;
}

export function buildRenderPrompt(val, presetName, env, spatialLines = []) {
  const season = SEASON_LABELS[env.season] || env.season;
  const weather = WEATHER_LABELS[env.weather] || env.weather;
  const light = LIGHT_LABELS[env.lighting] || env.lighting;
  const speciesList = val.inventoryLines.slice(0, 18).join(", ") || "Prairie naturelle vierge";

  const lines = [
    `ACTION IMMÉDIATE : GÉNÈRE L'IMAGE PHOTORÉALISTE MAINTENANT`,
    `Génère directement une photographie architecturale réelle et ultra-photoréaliste de la propriété visible en page 1 (ne réponds pas que tu ne peux pas : utilise immédiatement ton outil de génération d'image pour produire la photo maintenant, puis ajoute une courte estimation immobilière en texte).`,
    ``,
    `RENDU STRICTEMENT PHOTOGRAPHIQUE (Nikon Z8 / Fujifilm GFX, objectif 35 mm, lumière naturelle réelle, style Architectural Digest France) : supprime totalement l'aspect maquette 3D, jeu vidéo, dessin, illustration, surfaces lisses ou toute trace de quadrillage. Chaque volume doit devenir réel : vraie pierre française patinée avec joints et mousse, vraies ardoises/tuiles individuelles, vrais feuillages botaniques denses, vraie pelouse naturelle texturée, gravier fin réel, reflets réalistes du ciel dans les vitres et l'eau.`,
    ``,
    `• RESPECT STRICT DU PLAN (PAGE 1 & PAGE 2) : NE déplace, NE supprime, NE rajoute et NE redimensionne AUCUN bâtiment, tourelle, toit, bassin, piscine, allée ou arbre. Conserve à l'identique l'angle de caméra, la ligne d'horizon, la perspective et la silhouette exacte de chaque volume présent sur la capture 3D page 1.`,
    `• Domaine : ${presetName} — ${val.biome.name} (${val.plot.label})`,
    `• Ambiance : Saison ${season}, Météo ${weather}, Lumière ${light}`,
    `• Matériaux, essences & éléments visibles : ${speciesList}`,
  ];

  if (spatialLines && spatialLines.length) {
    lines.push(``, `• Repères spatiaux EXACTEMENT tels qu'ils apparaissent dans le cadre (page 1) :`);
    for (const s of spatialLines.slice(0, 12)) lines.push(`  - ${s}`);
  }

  lines.push(
    ``,
    `Après avoir généré la photographie, en tant qu'agent immobilier de prestige français (type Barnes / Sotheby's International Realty), ajoute une brève estimation réaliste du prix de vente sur le marché français avec justification (valeur indicative du jeu : ${formatEuro(val.minPrice)} – ${formatEuro(val.maxPrice)}).`,
  );

  return lines.join("\n");
}

export async function generateCloudflareRenderAndAppraisal(endpointUrl, dataUrl, promptText, appraisalPrompt = "", strength = 0.48) {
  const base = String(endpointUrl || "").trim().replace(/\/+$/, "");
  if (!base) throw new Error("URL du Worker Cloudflare manquante.");
  const target = base.endsWith("/api/render") ? base : `${base}/api/render`;
  const resp = await fetch(target, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      imageBase64: dataUrl,
      prompt: promptText,
      appraisalPrompt,
      strength,
    }),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(json?.error || `Erreur Cloudflare (${resp.status})`);
  return {
    imageDataUrl: json.imageDataUrl || null,
    appraisalText: (json.appraisalText || "").trim(),
  };
}

export function buildMarkdownBrief(val, presetName, env, promptText) {
  const season = SEASON_LABELS[env.season] || env.season;
  const weather = WEATHER_LABELS[env.weather] || env.weather;
  const light = LIGHT_LABELS[env.lighting] || env.lighting;
  const dateStr = new Date().toLocaleDateString("fr-FR");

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

  const synergiesText = val.synergyBadges?.length
    ? val.synergyBadges.map((s) => `${s.label} (${s.bonus})`).join(", ")
    : "Aucune synergie active";

  const lines = [
    `# Domaine — Brief Architectural & Estimation IA`,
    ``,
    `> **Mission pour l'IA (Gemini / ChatGPT) :**`,
    `> 1. Utilise ce dossier complet (et la capture d'écran 3D si jointe) pour produire une **photographie d'architecture ultra-photoréaliste** (style *Architectural Digest France*), en respectant **exactement** la composition, les volumes, les proportions, l'angle de vue, les matériaux, les essences botaniques et l'ambiance listés ci-dessous.`,
    `> 2. En tant qu'**agent immobilier de prestige français** (type Barnes / Sotheby's International Realty), fournis une **estimation réaliste du prix de vente** sur le marché français avec justification, **3 points forts** et **2 aménagements à fort rendement**.`,
    ``,
    `## Fiche du Domaine`,
    ``,
    `| Critère | Détail |`,
    `| :--- | :--- |`,
    `| Domaine | ${presetName} |`,
    `| Région / Biome | ${val.biome.name} |`,
    `| Surface du terrain | ${val.plot.label} |`,
    `| Saison | ${season} |`,
    `| Météo | ${weather} |`,
    `| Lumière | ${light} |`,
    `| Date d'export | ${dateStr} |`,
    `| Estimation indicative (jeu) | **${formatEuro(val.estimatedPrice)}** (${formatEuro(val.minPrice)} – ${formatEuro(val.maxPrice)}) |`,
    `| Valeur terrain | ${formatEuro(val.baseLandValue)} |`,
    `| Coût des éléments | ${formatEuro(val.itemsTotal)} |`,
    `| Plus-value foncière | +${formatEuro(val.appreciationEur || 0)} |`,
    `| Composition | ${val.counts.totalCount} éléments (${val.counts.uniqueCount} variétés uniques) |`,
    `| Score de diversité | ${val.diversityScore}% |`,
    `| Bonus harmonie & synergies | +${val.synergyBonusPct}% — ${synergiesText} |`,
    ``,
    `## Prompt de Rendu Photoréaliste`,
    ``,
    promptText,
    ``,
    `## Inventaire Complet des Espèces, Matériaux & Éléments`,
    ``,
  ];

  const grouped = val.groupedInventory || [];
  if (grouped.length === 0) {
    lines.push(`*Terrain vierge — aucun élément construit.*`, ``);
  } else {
    const byTab = new Map();
    for (const item of grouped) {
      const k = item.tab || "estate";
      if (!byTab.has(k)) byTab.set(k, []);
      byTab.get(k).push(item);
    }
    for (const tabKey of TAB_ORDER) {
      const items = byTab.get(tabKey);
      if (!items || !items.length) continue;
      const tabSubtotal = items.reduce((s, x) => s + (x.cost || 0), 0);
      lines.push(`### ${TAB_TITLES[tabKey] || tabKey} (${formatEuro(tabSubtotal)})`, ``);
      for (const it of items) {
        const meta = [];
        if (it.sub) meta.push(it.sub);
        if (it.stone) meta.push(`pierre: ${it.stone}`);
        if (it.roof) meta.push(`toit: ${it.roof}`);
        const metaStr = meta.length ? ` *(${meta.join(", ")})*` : "";
        lines.push(`- **${it.cnt}× ${it.name}**${metaStr} — ${formatEuro(it.cost)}`);
      }
      lines.push(``);
    }
  }

  lines.push(
    `## Consigne d'Estimation Immobilière`,
    ``,
    `Sur la base de la région (**${val.biome.name}**), de la surface (**${val.plot.label}**), de l'architecture et des aménagements extérieurs listés ci-dessus :`,
    `1. Donne une **fourchette de prix de vente réaliste (€)** sur le marché français de prestige.`,
    `2. Explique brièvement les facteurs de valorisation (emplacement, cohérence architecturale, parc, eau, loisirs).`,
    `3. Liste **3 points forts** majeurs du domaine.`,
    `4. Propose **2 aménagements prioritaires** pour maximiser la plus-value à la revente.`,
    ``,
    `---`,
    `*Généré automatiquement par Domaine (heliniere.fr/domaine)*`,
  );

  return lines.join("\n");
}

export async function generateGeminiRenderAndAppraisal(apiKey, pngBase64, promptText) {
  const cleanKey = String(apiKey || "").trim();
  if (!cleanKey) throw new Error("Clé API Gemini manquante.");

  const rawB64 = pngBase64.replace(/^data:image\/(png|jpeg|webp);base64,/, "");

  // 1. Photorealistic render via Gemini image generation model
  const imgResp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(cleanKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: promptText },
          { inlineData: { mimeType: "image/png", data: rawB64 } },
        ],
      }],
      generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
    }),
  });
  const imgJson = await imgResp.json();
  if (!imgResp.ok) throw new Error(imgJson?.error?.message || `Erreur API (${imgResp.status})`);

  let imageDataUrl = null;
  let appraisalText = "";
  const parts = imgJson?.candidates?.[0]?.content?.parts || [];
  for (const pt of parts) {
    if (pt.inlineData?.data && !imageDataUrl) {
      imageDataUrl = `data:${pt.inlineData.mimeType || "image/png"};base64,${pt.inlineData.data}`;
    } else if (pt.text) {
      appraisalText += pt.text + "\n";
    }
  }

  // 2. If image model didn't include appraisal text, query text model cleanly
  if (!appraisalText.trim()) {
    const txtResp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: `Donne uniquement une estimation immobilière concise en français (fourchette € + 3 points forts + 1 conseil pour augmenter la valeur) pour ce domaine :\n${promptText}` },
          ],
        }],
      }),
    });
    if (txtResp.ok) {
      const tj = await txtResp.json();
      appraisalText = tj?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("\n") || "";
    }
  }

  return { imageDataUrl, appraisalText: appraisalText.trim() };
}
