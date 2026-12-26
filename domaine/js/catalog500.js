/* Domaine — 528 Distinct Placeable 3D Estate Elements across 7 Sims-Style Build Tabs */

export const BUILD_TABS = [
  { id: "structures", label: "Structures", icon: "🏰" },
  { id: "trees", label: "Arbres", icon: "🌳" },
  { id: "plants", label: "Plantes", icon: "🌿" },
  { id: "grounds", label: "Sols & Allées", icon: "🧱" },
  { id: "water", label: "Eau & Piscines", icon: "💧" },
  { id: "estate", label: "Domaine & Loisirs", icon: "🎾" },
  { id: "life", label: "Animaux & Véhicules", icon: "🐎" },
];

const STONES = [
  { id: "tuffeau", label: "Tuffeau Loire", color: "#ede2c8", mortar: "#cfc2a5" },
  { id: "caen", label: "Pierre de Caen", color: "#e6d8b5", mortar: "#c5b592" },
  { id: "bourgogne", label: "Bourgogne dorée", color: "#dfc696", mortar: "#bea374" },
  { id: "schist", label: "Schiste Mayenne", color: "#6d6f72", mortar: "#8f8b80" },
  { id: "granit_rose", label: "Granit rose", color: "#b58b7e", mortar: "#8f756a" },
  { id: "granit_gris", label: "Granit gris", color: "#8f9296", mortar: "#6b6e72" },
  { id: "provence", label: "Calcaire Provence", color: "#e8cfa0", mortar: "#cab082" },
  { id: "brick_stone", label: "Brique Louis XIII", color: "#a85640", mortar: "#e8dcc4" },
  { id: "colombage", label: "Colombages", color: "#efe4cc", mortar: "#5c422a" },
  { id: "ochre", label: "Chaux Ocre", color: "#dfa96b", mortar: "#c78e52" },
];

const ROOFS = [
  { id: "slate", label: "Ardoise Angers", kind: "slate", color: "#3d4654" },
  { id: "slate_dark", label: "Ardoise noire", kind: "slate", color: "#2d323a" },
  { id: "canal", label: "Tuile canal", kind: "canal", color: "#b86b43" },
  { id: "canal_old", label: "Tuile vieillie", kind: "canal", color: "#a1724f" },
  { id: "burgundy", label: "Tuile vernissée", kind: "burgundy", color: "#b85c2e" },
  { id: "thatch", label: "Chaume", kind: "thatch", color: "#8c7a52" },
  { id: "zinc", label: "Zinc parisien", kind: "zinc", color: "#7f878f" },
];

function buildStructures() {
  const out = [];
  // 1. Château Wings (10 stones x 3 roof styles = 30)
  STONES.forEach((s, si) => {
    [ROOFS[0], ROOFS[2], ROOFS[4]].forEach((r) => {
      out.push({
        id: `wing_${s.id}_${r.id}`,
        tab: "structures",
        sub: "Corps de logis",
        name: `Aile ${s.label} • ${r.label}`,
        kind: "chateau_wing",
        swatch: s.color,
        accent: r.color,
        params: { w: 12, d: 6.5, h: 7.2, stone: s.id, stoneColor: s.color, mortar: s.mortar, roof: r.kind, roofColor: r.color, seed: si + 3 },
      });
    });
  });
  // 2. Round Turrets / Poivrières (10 stones x 2 roofs = 20)
  STONES.forEach((s, si) => {
    [ROOFS[0], ROOFS[6]].forEach((r) => {
      out.push({
        id: `turret_${s.id}_${r.id}`,
        tab: "structures",
        sub: "Tours & Tourelles",
        name: `Tourelle ${s.label} • ${r.label}`,
        kind: "turret",
        swatch: s.color,
        accent: r.color,
        params: { rad: 2.3, h: 9.2, stone: s.id, stoneColor: s.color, mortar: s.mortar, roof: r.kind, roofColor: r.color, seed: si + 11 },
      });
    });
  });
  // 3. Traditional Houses / Manoirs / Bastides (10 x 2 = 20)
  const houseTypes = [
    { id: "manoir", label: "Manoir", w: 10, d: 6, h: 5.4 },
    { id: "longere", label: "Longère", w: 14, d: 4.8, h: 3.8 },
  ];
  STONES.forEach((s, si) => {
    houseTypes.forEach((ht) => {
      const r = s.id === "provence" || s.id === "ochre" ? ROOFS[2] : (s.id === "colombage" ? ROOFS[5] : ROOFS[0]);
      out.push({
        id: `${ht.id}_${s.id}`,
        tab: "structures",
        sub: "Maisons",
        name: `${ht.label} ${s.label}`,
        kind: "house",
        swatch: s.color,
        accent: r.color,
        params: { w: ht.w, d: ht.d, h: ht.h, stone: s.id, stoneColor: s.color, mortar: s.mortar, roof: r.kind, roofColor: r.color, seed: si + 21 },
      });
    });
  });
  // 4. Glass Orangeries & Greenhouses (12)
  const glassFrames = [
    { id: "sage", label: "Vert sauge", color: "#3b5241" },
    { id: "iron", label: "Fer forgé noir", color: "#262a2e" },
    { id: "cream", label: "Bois crème", color: "#ece6d6" },
    { id: "bronze", label: "Bronze patiné", color: "#5e4b38" },
  ];
  glassFrames.forEach((f) => {
    out.push({ id: `orangerie_${f.id}`, tab: "structures", sub: "Serres & Orangeries", name: `Orangerie Royale • ${f.label}`, kind: "orangerie", swatch: "#b8d0d6", accent: f.color, params: { w: 12, d: 5.5, h: 4.8, frameColor: f.color } });
    out.push({ id: `greenhouse_${f.id}`, tab: "structures", sub: "Serres & Orangeries", name: `Serre Victorienne • ${f.label}`, kind: "greenhouse", swatch: "#c6dfe4", accent: f.color, params: { w: 6.5, d: 4.0, h: 3.6, frameColor: f.color } });
    out.push({ id: `pavilion_glass_${f.id}`, tab: "structures", sub: "Serres & Orangeries", name: `Jardin d'hiver • ${f.label}`, kind: "gazebo", swatch: "#cde0e4", accent: f.color, params: { rad: 2.8, h: 4.2, glass: true, frameColor: f.color } });
  });
  // 5. Barns (Granges), Préaux, Pigeonniers, Chapels, Walls & Gates (18)
  STONES.slice(0, 6).forEach((s, si) => {
    const r = si >= 4 ? ROOFS[2] : ROOFS[0];
    out.push({ id: `grange_${s.id}`, tab: "structures", sub: "Dépendances", name: `Grange ${s.label}`, kind: "grange", swatch: s.color, accent: r.color, params: { w: 11, d: 6, h: 4.8, stone: s.id, stoneColor: s.color, mortar: s.mortar, roof: r.kind, roofColor: r.color } });
    out.push({ id: `pigeonnier_${s.id}`, tab: "structures", sub: "Dépendances", name: `Pigeonnier ${s.label}`, kind: "pigeonnier", swatch: s.color, accent: r.color, params: { rad: 1.8, h: 6.5, stone: s.id, stoneColor: s.color, mortar: s.mortar, roof: r.kind, roofColor: r.color } });
    out.push({ id: `preau_${s.id}`, tab: "structures", sub: "Dépendances", name: `Préau ${s.label}`, kind: "preau", swatch: "#7c5c3e", accent: r.color, params: { w: 6.5, d: 4.6, h: 3.6, roof: r.kind, roofColor: r.color } });
  });
  // 6. Stone Walls, Balustrades, Arches, Staircases & Wrought-Iron Gates (14)
  STONES.slice(0, 5).forEach((s) => {
    out.push({ id: `wall_seg_${s.id}`, tab: "structures", sub: "Murs & Portails", name: `Mur d'enceinte ${s.label}`, kind: "wall", swatch: s.color, accent: s.mortar, params: { w: 6, h: 1.9, d: 0.45, stone: s.id, stoneColor: s.color, mortar: s.mortar } });
    out.push({ id: `balustrade_${s.id}`, tab: "structures", sub: "Murs & Portails", name: `Balustrade ${s.label}`, kind: "balustrade", swatch: s.color, accent: s.mortar, params: { w: 5, stoneColor: s.color } });
  });
  out.push(
    { id: "gate_royal", tab: "structures", sub: "Murs & Portails", name: "Portail d'honneur doré", kind: "gate", swatch: "#26282a", accent: "#c99a3c", params: { w: 7, gold: true } },
    { id: "gate_iron", tab: "structures", sub: "Murs & Portails", name: "Grille fer forgé noire", kind: "gate", swatch: "#222528", accent: "#ede2c8", params: { w: 6, gold: false } },
    { id: "stair_double", tab: "structures", sub: "Murs & Portails", name: "Escalier double château", kind: "staircase", swatch: "#ede2c8", accent: "#c5b592", params: { stoneColor: "#ede2c8" } },
    { id: "chapel_small", tab: "structures", sub: "Dépendances", name: "Chapelle de parc", kind: "chapel", swatch: "#e6d8b5", accent: "#3d4654", params: { stoneColor: "#e6d8b5", roofColor: "#3d4654" } }
  );
  return out; // 30+20+20+12+18+14 = 114
}

function buildTrees() {
  const species = [
    ["Chêne pédonculé", "round", "#4c7238", "#8d742c", 7.8, 3.3],
    ["Chêne sessile", "round", "#52783a", "#996c2a", 7.5, 3.1],
    ["Chêne vert", "evergreen_round", "#3c5a37", "#3c5a37", 6.2, 2.8],
    ["Chêne liège", "evergreen_round", "#4a633d", "#4a633d", 5.8, 2.7],
    ["Chêne rouge", "round", "#4f773b", "#b64028", 8.0, 3.2],
    ["Hêtre commun", "round", "#537a3b", "#b3742e", 8.6, 3.4],
    ["Hêtre pourpre", "round_purple", "#582c36", "#6e2e24", 8.2, 3.3],
    ["Hêtre pleureur", "willow", "#5b7d42", "#a87e31", 6.5, 3.2],
    ["Tilleul à grandes feuilles", "linden", "#5d8642", "#c89f38", 7.6, 2.9],
    ["Tilleul argenté", "linden", "#6b8f57", "#bfa048", 7.2, 2.8],
    ["Platane commun", "round", "#5f8545", "#b58e3b", 9.0, 3.6],
    ["Marronnier d'Inde", "blossom", "#5a8042", "#a67532", 7.6, 3.2, "#f7e6e2"],
    ["Marronnier rouge", "blossom", "#53753d", "#9f6c30", 7.2, 3.0, "#d86b7f"],
    ["Charme commun", "linden", "#5a8040", "#bc8f32", 6.6, 2.4],
    ["Frêne commun", "round", "#638a49", "#c9ad42", 8.2, 3.0],
    ["Érable sycomore", "round", "#59813f", "#c9742c", 7.8, 3.1],
    ["Érable japonais", "maple_red", "#96362c", "#c83c24", 3.6, 2.0],
    ["Érable champêtre", "round", "#5a8143", "#d4a635", 5.8, 2.4],
    ["Bouleau verruqueux", "birch", "#6e964b", "#d9b942", 7.2, 2.1],
    ["Bouleau blanc", "birch", "#759a50", "#d4b240", 6.8, 2.0],
    ["Peuplier d'Italie", "poplar", "#5e8544", "#c9a63a", 10.5, 1.4],
    ["Saule pleureur", "willow", "#6d9148", "#c2a346", 7.0, 3.4],
    ["Cyprès de Provence", "cypress", "#2f4e32", "#2f4e32", 7.8, 0.9],
    ["Cyprès chauve", "cypress", "#5f8246", "#b25f2c", 8.4, 1.9],
    ["Cèdre du Liban", "cedar", "#33543e", "#33543e", 8.8, 4.4],
    ["Cèdre bleu Atlas", "cedar", "#4a6f75", "#4a6f75", 8.0, 3.8],
    ["If commun", "cypress", "#2a452d", "#2a452d", 5.6, 1.3],
    ["Pin parasol", "pine_umbrella", "#3f6038", "#3f6038", 8.4, 4.2],
    ["Pin maritime", "pine", "#3e5f36", "#3e5f36", 8.8, 2.8],
    ["Pin sylvestre", "pine", "#44653d", "#44653d", 8.2, 2.6],
    ["Séquoia géant", "spruce", "#314d35", "#314d35", 12.0, 2.6],
    ["Épicéa commun", "spruce", "#2d4c36", "#2d4c36", 9.0, 2.4],
    ["Sapin de Nordmann", "spruce", "#2f523a", "#2f523a", 8.5, 2.5],
    ["Mélèze d'Europe", "spruce", "#5e8244", "#d19b30", 8.2, 2.3],
    ["Ginkgo biloba", "round", "#6c9145", "#e3bd2d", 7.2, 2.5],
    ["Magnolia grandiflora", "blossom_eg", "#335437", "#335437", 6.2, 2.7, "#faf6ee"],
    ["Magnolia Soulange", "blossom", "#608048", "#b28a3f", 4.6, 2.4, "#e8b4c8"],
    ["Arbre de Judée", "blossom", "#5c8044", "#bb953b", 4.8, 2.4, "#cb6ea3"],
    ["Catalpa", "round", "#6f9448", "#be9b3a", 6.8, 3.2],
    ["Paulownia", "blossom", "#5d8242", "#b08f3d", 7.4, 3.0, "#9b87d6"],
    ["Albizia", "umbrella", "#6d934f", "#ba9c45", 5.2, 3.0, "#ec99b6"],
    ["Lilas des Indes", "blossom", "#56783d", "#be6033", 4.2, 2.1, "#d95f8f"],
    ["Mimosa d'hiver", "blossom_eg", "#5f7a4b", "#5f7a4b", 5.0, 2.3, "#f0cd3e"],
    ["Cerisier à fleurs", "blossom", "#5a7c42", "#c87b35", 5.2, 2.7, "#f7ccd8"],
    ["Prunus pissardii", "blossom_purple", "#5e2a38", "#6e2e2f", 4.8, 2.3, "#f0cad5"],
    ["Liquidambar", "round", "#5c8240", "#c93d2b", 7.4, 2.6],
    ["Olivier commun", "olive", "#7b8c6e", "#7b8c6e", 4.2, 2.3],
    ["Pommier à cidre", "blossom", "#598042", "#b88e35", 4.5, 2.4, "#f5e3e8"],
    ["Noyer commun", "round", "#567c3a", "#b49635", 7.8, 3.5],
    ["Châtaignier", "round", "#53783b", "#b27c2a", 8.4, 3.6],
    ["Mûrier platane", "umbrella", "#608645", "#c8a33a", 5.0, 3.1],
    ["Figuier", "round", "#587f3d", "#ad9332", 4.0, 2.5],
    ["Oranger en caisse", "citrus_pot", "#365e33", "#365e33", 2.8, 1.0, "#eb8b24"],
    ["Citronnier en caisse", "citrus_pot", "#3c6836", "#3c6836", 2.6, 0.95, "#e6d23b"],
    ["Laurier en caisse", "topiary_pot", "#325631", "#325631", 2.8, 0.8],
  ];
  const out = [];
  species.forEach((sp, i) => {
    const [name, shape, leaf, aut, h, r, bloom] = sp;
    // Standard size
    out.push({
      id: `tree_${i + 1}`,
      tab: "trees",
      sub: shape.includes("cypress") || shape.includes("spruce") || shape.includes("cedar") || shape.includes("pine") ? "Conifères" : (shape.includes("pot") ? "Orangerie" : (shape.includes("blossom") ? "Florifères & Verger" : "Feuillus")),
      name,
      kind: "tree",
      swatch: leaf,
      accent: bloom || aut,
      params: { shape, leaf, autumn: aut, h, r, bloom: bloom || null, seed: i + 1 },
    });
    // Add tall/mature estate variant for first 45 species -> 55 + 45 = 100 trees!
    if (i < 45) {
      out.push({
        id: `tree_grand_${i + 1}`,
        tab: "trees",
        sub: "Sujets centenaires",
        name: `${name} (Centenaire)`,
        kind: "tree",
        swatch: leaf,
        accent: aut,
        params: { shape, leaf, autumn: aut, h: h * 1.28, r: r * 1.26, bloom: bloom || null, seed: i + 101 },
      });
    }
  });
  return out; // 100
}

function buildPlants() {
  const specs = [
    ["Boule de buis", "box_ball", "#325934", "#325934", 0.7],
    ["Buis cône topiaire", "box_cone", "#2e5431", "#2e5431", 1.7],
    ["Buis spirale", "box_spiral", "#345d36", "#345d36", 2.0],
    ["Haie de buis basse", "hedge", "#355e37", "#355e37", 0.65],
    ["Haie de charme", "hedge", "#4f7738", "#b27e30", 2.4],
    ["Haie d'if impériale", "hedge", "#27432a", "#27432a", 2.6],
    ["Haie de laurier", "hedge", "#345c34", "#345c34", 2.0],
    ["Haie de hêtre pourpre", "hedge", "#5b2f38", "#6d3228", 2.2],
    ["Rosier rose", "flower_bush", "#4a7038", "#e88da4", 1.1],
    ["Rosier blanc", "flower_bush", "#4a7038", "#f7f3e8", 1.1],
    ["Rosier rouge", "flower_bush", "#466c34", "#c43442", 1.1],
    ["Rosier jaune", "flower_bush", "#4f7539", "#edd055", 1.0],
    ["Rosier tige", "rose_std", "#4a7038", "#e996ac", 1.6],
    ["Hortensia bleu", "flower_bush", "#466f3a", "#5f88d6", 1.2],
    ["Hortensia blanc Annabelle", "flower_bush", "#4b753d", "#f5f4ec", 1.3],
    ["Hortensia rose", "flower_bush", "#466e3a", "#df7fa2", 1.2],
    ["Lavande Provence", "lavender", "#72826c", "#7d64b8", 0.75],
    ["Lavandin rang", "lavender_row", "#72826c", "#846ac4", 0.75],
    ["Romarin buisson", "lavender", "#5d7354", "#9aa8d9", 0.8],
    ["Sauge Caradonna", "lavender", "#5b704e", "#5b3b8c", 0.85],
    ["Agapanthe bleue", "flower_tuft", "#4a6f3a", "#5f83d4", 1.0],
    ["Agapanthe blanche", "flower_tuft", "#4c723d", "#f5f4ee", 1.0],
    ["Pivoine rose", "flower_bush", "#486e37", "#f0a2b8", 0.9],
    ["Iris bleu", "flower_tuft", "#5c7a52", "#5a68bd", 0.95],
    ["Delphinium", "flower_tuft", "#4c7239", "#4f76d1", 1.4],
    ["Rose trémière", "flower_tuft", "#4f743c", "#db6a8f", 1.7],
    ["Miscanthus", "grass_tuft", "#879957", "#d8c89e", 1.4],
    ["Stipa cheveux d'ange", "grass_tuft", "#a7b06b", "#e3d6ad", 0.9],
    ["Bambou Fargesia", "bamboo", "#4f7c3c", "#4f7c3c", 2.8],
    ["Glycine en pot", "flower_bush", "#50733d", "#9f88d6", 1.5],
    ["Carré potager laitues", "potager_bed", "#5c422c", "#6c9e47", 0.45],
    ["Carré potager artichauts", "potager_bed", "#5c422c", "#6b8568", 0.7],
    ["Carré potager tomates", "potager_bed", "#5c422c", "#c93f32", 0.95],
    ["Carré potager courges", "potager_bed", "#5c422c", "#db7a2e", 0.55],
    ["Carré aromatiques", "potager_bed", "#5c422c", "#7c67b8", 0.55],
    ["Fougère de sous-bois", "grass_tuft", "#3f6a34", "#3f6a34", 0.75],
    ["Nénuphars roses", "lily_pad", "#3d6b38", "#ee9cb6", 0.12],
    ["Nénuphars blancs", "lily_pad", "#3d6b38", "#f7f4ec", 0.12],
    ["Géranium pot terre", "pot_flower", "#b86b43", "#d4424c", 0.65],
    ["Bambou noir", "bamboo", "#3c5e33", "#2b2824", 2.9],
  ];
  const palettes = [
    ["", 1.0, null],
    [" (Massif)", 1.35, null],
    [" (Bordure)", 0.8, null],
  ];
  const out = [];
  specs.forEach((sp, i) => {
    const [name, ptype, base, flower, h] = sp;
    palettes.forEach(([suf, sc], pi) => {
      if (out.length >= 110) return;
      out.push({
        id: `plant_${i}_${pi}`,
        tab: "plants",
        sub: ptype.includes("potager") ? "Potager" : (ptype.includes("box") || ptype === "hedge" ? "Topiaires & Haies" : (ptype === "lily_pad" ? "Aquatiques" : "Massifs & Fleurs")),
        name: name + suf,
        kind: "plant",
        swatch: base,
        accent: flower,
        params: { ptype, base, flower, h: h * sc, scale: sc, seed: i * 10 + pi },
      });
    });
  });
  return out; // 110
}

function buildGrounds() {
  const tiles = [
    ["Pelouse à l'anglaise", "grass", "#6b9248", "#5f8440"],
    ["Pelouse bandes droites", "striped", "#6f974b", "#5d823e"],
    ["Pelouse en damier", "checker", "#729b4d", "#5e833e"],
    ["Prairie fleurie", "grass", "#78984c", "#c8b95b"],
    ["Trèfle nain", "grass", "#5b8640", "#4d7434"],
    ["Mousse sous-bois", "grass", "#476e36", "#395c2b"],
    ["Gazon sec Provence", "grass", "#9b995e", "#8a864e"],
    ["Gravier blanc Loire", "gravel", "#e7dfd0", "#d4cab8"],
    ["Gravier crème Versailles", "gravel", "#e4d5b7", "#ccb996"],
    ["Gravier rose Provence", "gravel", "#dbbda9", "#c29f88"],
    ["Gravier gris granit", "gravel", "#a7abb0", "#898d94"],
    ["Gravier ocre stabilisé", "gravel", "#cfa878", "#b58b58"],
    ["Gravier basalte noir", "gravel", "#4d5056", "#36383d"],
    ["Pouzzolane rouge", "gravel", "#8f4b3e", "#6d352a"],
    ["Sable doré", "gravel", "#d9c293", "#c4ab7a"],
    ["Pavés granit gris", "cobble", "#92959a", "#5f6166"],
    ["Pavés grès anciens", "cobble", "#b5a085", "#7a6852"],
    ["Pavés porphyre", "cobble", "#8f6f74", "#5c464a"],
    ["Dalles travertin", "tiles", "#e3d6be", "#bfb098"],
    ["Dalles Bourgogne", "tiles", "#dbc396", "#b3996e"],
    ["Dalles schiste Anjou", "tiles", "#5d626a", "#3f434a"],
    ["Tomettes terre cuite", "tiles", "#b86b4a", "#8f4e34"],
    ["Briques anciennes", "cobble", "#a65440", "#c9baa2"],
    ["Damier marbre N/B", "checker", "#ece8df", "#2d3035"],
    ["Deck chêne", "deck", "#9e774e", "#694a2d"],
    ["Deck ipé exotique", "deck", "#784c31", "#4a2d1c"],
    ["Terre bêchée potager", "grass", "#5c4532", "#473424"],
    ["Paillis écorce pin", "gravel", "#6d4c37", "#4d3323"],
    ["Paille dorée", "gravel", "#c7ad69", "#a38a4b"],
    ["Terre battue tennis", "gravel", "#b85c3b", "#96462a"],
  ];
  const out = [];
  tiles.forEach(([name, gkind, c1, c2], i) => {
    out.push({ id: `gnd_m_${i}`, tab: "grounds", sub: "Dalles 6×6 m", name: `${name} (6×6 m)`, kind: "ground_tile", swatch: c1, accent: c2, params: { w: 6, d: 6, gkind, c1, c2, seed: i + 1 } });
    out.push({ id: `gnd_l_${i}`, tab: "grounds", sub: "Grandes dalles 12×12 m", name: `${name} (12×12 m)`, kind: "ground_tile", swatch: c1, accent: c2, params: { w: 12, d: 12, gkind, c1, c2, seed: i + 50 } });
  });
  return out; // 60
}

function buildWater() {
  const out = [];
  const poolSpecs = [
    ["Couloir de nage 14×4 m", 14, 4, "#3ca4bf", "#e3d6be"],
    ["Piscine classique 10×5 m", 10, 5, "#42aec9", "#ede2c8"],
    ["Piscine miroir 12×6 m", 12, 6, "#2c8da8", "#8f9296"],
    ["Piscine lagon naturel", 9, 6, "#4d8a78", "#b5a085"],
    ["Bassin miroir 16×6 m", 16, 6, "#3f6978", "#ede2c8"],
    ["Bassin carré 6×6 m", 6, 6, "#4a7886", "#e6d8b5"],
  ];
  poolSpecs.forEach(([name, w, d, water, coping], i) => {
    out.push({ id: `pool_${i}`, tab: "water", sub: "Piscines & Bassins", name, kind: "pool", swatch: water, accent: coping, params: { w, d, water, coping } });
    out.push({ id: `pool_night_${i}`, tab: "water", sub: "Piscines & Bassins", name: `${name} (Éclairée)`, kind: "pool", swatch: "#2fc3e3", accent: coping, params: { w, d, water: "#2fc3e3", coping, lit: true } });
  });
  const roundPonds = [
    ["Bassin rond Versailles", 4.5, "#3d6b7a", "#ede2c8", true],
    ["Bassin octogonal", 3.6, "#457684", "#e3d6be", true],
    ["Mare paysagère", 6.0, "#3a5c52", "#6e654e", false],
    ["Étang de château", 10.5, "#365864", "#5c6e46", false],
    ["Lac miroir", 15.0, "#32586c", "#5a6b44", false],
    ["Bassin à carpes koï", 3.8, "#31544d", "#8d8a80", false],
  ];
  roundPonds.forEach(([name, rad, water, coping, formal], i) => {
    out.push({ id: `pond_${i}`, tab: "water", sub: "Lacs & Mares", name, kind: "pond", swatch: water, accent: coping, params: { rad, water, coping, formal } });
    out.push({ id: `fountain_${i}`, tab: "water", sub: "Fontaines", name: `Fontaine • ${name}`, kind: "fountain", swatch: water, accent: coping, params: { rad: Math.min(rad, 3.6), water, coping } });
  });
  ["Tuffeau Loire", "Schiste Mayenne", "Bourgogne", "Granit"].forEach((st, i) => {
    const col = ["#ede2c8", "#6d6f72", "#dfc696", "#8f9296"][i];
    out.push({ id: `bridge_${i}`, tab: "water", sub: "Ponts", name: `Pont en arche • ${st}`, kind: "bridge", swatch: col, accent: "#5b5c60", params: { stoneColor: col } });
    out.push({ id: `well_${i}`, tab: "water", sub: "Puits & Lavoirs", name: `Puits ancien • ${st}`, kind: "well", swatch: col, accent: "#3d4654", params: { stoneColor: col } });
  });
  return out; // 32
}

function buildEstate() {
  const out = [];
  [
    ["Court de tennis Terre battue", "#b85c3b", "#49693d"],
    ["Court de tennis Gazon", "#537f3f", "#f4f2ea"],
    ["Court de tennis Résine bleue", "#3c6996", "#4f7454"],
    ["Court de tennis Terre verte", "#4f7656", "#e6dfd0"],
  ].forEach(([name, court, apron], i) => {
    out.push({ id: `tennis_${i}`, tab: "estate", sub: "Sports & Jeux", name, kind: "tennis", swatch: court, accent: apron, params: { court, apron } });
  });
  out.push(
    { id: "boulodrome_1", tab: "estate", sub: "Sports & Jeux", name: "Boulodrome Provence", kind: "boulodrome", swatch: "#d9c293", accent: "#6d4e34", params: { sand: "#d9c293" } },
    { id: "boulodrome_2", tab: "estate", sub: "Sports & Jeux", name: "Boulodrome Loire blanc", kind: "boulodrome", swatch: "#e7dfd0", accent: "#5f5244", params: { sand: "#e7dfd0" } },
    { id: "riding_arena", tab: "estate", sub: "Sports & Jeux", name: "Carrière équestre 18×10 m", kind: "riding_arena", swatch: "#e5decb", accent: "#f4f0e4", params: {} }
  );

  // Pergolas, Gazebos, Parterres, Benches, Lanterns, Urns, Statues
  const finishes = [
    ["Fer noir", "#2a2e32"],
    ["Vert sauge", "#3c5442"],
    ["Bois chêne", "#7c5c3d"],
    ["Blanc crème", "#efe9d9"],
  ];
  finishes.forEach(([lbl, col], i) => {
    out.push({ id: `pergola_${i}`, tab: "estate", sub: "Pergolas & Kiosques", name: `Pergola glycine • ${lbl}`, kind: "pergola", swatch: col, accent: "#a892db", params: { color: col, wisteria: true } });
    out.push({ id: `pergola_rose_${i}`, tab: "estate", sub: "Pergolas & Kiosques", name: `Pergola rosiers • ${lbl}`, kind: "pergola", swatch: col, accent: "#e892a8", params: { color: col, wisteria: false } });
    out.push({ id: `gazebo_${i}`, tab: "estate", sub: "Pergolas & Kiosques", name: `Kiosque • ${lbl}`, kind: "gazebo", swatch: col, accent: "#3d4654", params: { rad: 2.6, h: 4.0, glass: false, frameColor: col } });
    out.push({ id: `bench_${i}`, tab: "estate", sub: "Mobilier", name: `Banc de parc • ${lbl}`, kind: "bench", swatch: col, accent: "#8c6d4a", params: { color: col } });
    out.push({ id: `lantern_${i}`, tab: "estate", sub: "Éclairage", name: `Réverbère • ${lbl}`, kind: "lantern", swatch: col, accent: "#ffd782", params: { color: col } });
  });

  // Parterres & Urns & Statues & Dining & Props
  const stoneCols = ["#ede2c8", "#dfc696", "#c9c4ba", "#b86b43", "#3c5442"];
  stoneCols.forEach((c, i) => {
    out.push({ id: `urn_${i}`, tab: "estate", sub: "Décor & Art", name: `Vase Médicis #${i + 1}`, kind: "urn", swatch: c, accent: "#4c7238", params: { color: c, plantColor: "#4c7238" } });
    out.push({ id: `urn_fl_${i}`, tab: "estate", sub: "Décor & Art", name: `Vase Médicis fleuri #${i + 1}`, kind: "urn", swatch: c, accent: "#e07b9a", params: { color: c, plantColor: "#e07b9a" } });
    out.push({ id: `statue_${i}`, tab: "estate", sub: "Décor & Art", name: `Statue classique #${i + 1}`, kind: "statue", swatch: c, accent: "#dcd6c8", params: { color: c } });
    out.push({ id: `dining_${i}`, tab: "estate", sub: "Mobilier", name: `Table d'été 8 pl. #${i + 1}`, kind: "dining", swatch: c, accent: "#f7f3e8", params: { color: c } });
    out.push({ id: `parterre_${i}`, tab: "estate", sub: "Parterres", name: `Parterre broderie #${i + 1}`, kind: "parterre", swatch: "#345c34", accent: c, params: { gravel: c } });
  });

  // Wine rows, apiary, firepit, pergola dining, marquee
  [
    ["Rang de vigne", "vineyard", "#5c7d3c", "#6b4c30"],
    ["Ruche provençale", "beehive", "#d9c293", "#7ea1b8"],
    ["Brasero fonte", "firepit", "#2c2e30", "#f28e2b"],
    ["Tente réception mariage", "marquee", "#f5f0e3", "#b88a44"],
    ["Parasol lin écru", "parasol", "#efe7d3", "#8c6d4a"],
  ].forEach(([name, kind, sw, ac], i) => {
    for (let v = 0; v < 5; v++) {
      out.push({ id: `${kind}_${v}`, tab: "estate", sub: "Vie du domaine", name: `${name} (${["Loire", "Provence", "Mayenne", "Bourgogne", "Bretagne"][v]})`, kind, swatch: sw, accent: ac, params: { color: sw, accent: ac, variant: v } });
    }
  });
  return out; // 4+3+20+25+25 = 77
}

function buildLife() {
  const out = [];
  const horses = [
    ["Selle Français bai", "#7d4f2e", "#2b1d14"],
    ["Camargue blanc", "#f0ece4", "#d6d0c4"],
    ["Frison noir", "#222326", "#16171a"],
    ["Alezan doré", "#b56e35", "#d9a96c"],
    ["Percheron gris", "#9aa0a6", "#5c6066"],
    ["Poney pie", "#e8e3d9", "#6b4226"],
  ];
  horses.forEach(([name, coat, mane], i) => {
    out.push({ id: `horse_${i}`, tab: "life", sub: "Chevaux", name, kind: "horse", swatch: coat, accent: mane, params: { coat, mane } });
  });
  const animals = [
    ["Mouton d'Ouessant noir", "sheep", "#2c2b29"],
    ["Mouton blanc", "sheep", "#ebe6da"],
    ["Vache normande", "cow", "#f2ede2"],
    ["Vache Salers", "cow", "#7c3f2c"],
    ["Cygne blanc", "swan", "#faf8f4"],
    ["Cygne noir", "swan", "#2a2d34"],
    ["Paon bleu", "peacock", "#2c6d96"],
    ["Golden Retriever", "dog", "#d6ab62"],
    ["Labrador chocolat", "dog", "#5c3f2e"],
    ["Chat Chartreux", "cat", "#6f7782"],
    ["Chat roux", "cat", "#cc7e3f"],
    ["Cerf élaphe", "deer", "#8c613f"],
  ];
  animals.forEach(([name, kind, coat], i) => {
    out.push({ id: `ani_${i}`, tab: "life", sub: "Faune & Ferme", name, kind, swatch: coat, accent: "#d9b88a", params: { coat } });
  });

  const cars = [
    ["Citroën 2CV Rouge", "car_vintage", "#b83c32"],
    ["Citroën 2CV Bleue", "car_vintage", "#486b8f"],
    ["Citroën 2CV Crème", "car_vintage", "#ebe2ca"],
    ["Citroën 2CV Vert", "car_vintage", "#4b694f"],
    ["Berline Vert Anglais", "car_sedan", "#264234"],
    ["Berline Noire", "car_sedan", "#222529"],
    ["Berline Bordeaux", "car_sedan", "#5c2630"],
    ["Berline Ivoire", "car_sedan", "#e6dfd0"],
    ["Fourgon Type H Crème", "truck", "#e5decb"],
    ["Fourgon Jardinier Vert", "truck", "#3e5942"],
    ["Van Chevaux Blanc", "truck", "#f0eee9"],
    ["Camion Benne Gris", "truck", "#6a6e75"],
  ];
  cars.forEach(([name, kind, color], i) => {
    out.push({ id: `veh_${i}`, tab: "life", sub: "Voitures & Camions", name, kind, swatch: color, accent: "#c8c2b4", params: { color } });
  });
  [
    ["Tracteur Rouge Vintage", "#b8322a"],
    ["Tracteur Vert Domaine", "#2f6e3a"],
    ["Tracteur Bleu", "#2e5e8f"],
    ["Micro-tracteur Tondeuse", "#c99b2e"],
    ["Brouette Bois", "#7c5838"],
  ].forEach(([name, color], i) => {
    out.push({ id: `trac_${i}`, tab: "life", sub: "Tracteurs & Outils", name, kind: i < 4 ? "tractor" : "wheelbarrow", swatch: color, accent: "#2b2b2b", params: { color } });
  });
  return out; // 6+12+12+5 = 35
}

export const CATALOG_ITEMS = [
  ...buildStructures(), // 114
  ...buildTrees(),      // 100
  ...buildPlants(),     // 110
  ...buildGrounds(),    // 60
  ...buildWater(),      // 32
  ...buildEstate(),     // 77
  ...buildLife(),       // 35
]; // Total = 528 distinct placeable 3D items!

export function getCatalogById(id) {
  return CATALOG_ITEMS.find((it) => it.id === id) || CATALOG_ITEMS[0];
}
