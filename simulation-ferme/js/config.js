// La Hélinière (53170 Villiers-Charlemagne — 47.910503, -0.676007)
// True-to-satellite spatial config (1 unit = 1 real-world meter, -Z = North, +Z = South, +X = East, -X = West)

export const DEFAULT_PARAMS = {
  // 1. Field & Harvesting (Virginia Flue-Cured Tobacco)
  fieldArea: 10,        // hectares (real 10 ha polygon south of Route de La Hélinière)
  harvesters: 5,        // 5 men harvesting manually on the Italian self-propelled harvester
  harvSpeed: 1.0,
  tractorCount: 1,      // 1 or 2 Case IH (7230 / 7220) + Benne Godiot
  benneCap: 2400,       // kg green tobacco per benne load

  // 2. Container Filling (Red tobacco zone on WEST side of Hangar B: C, D, E)
  grappleSpeed: 1.0,
  beltSpeed: 1.0,
  contCap: 650,
  fourches: 4,          // 4 horizontal galvanized fourches (exact Photo 6 default, adjustable 4–10)

  // 3. Drying Ovens (Building A) & JCB 540
  ovenCount: 8,
  containersPerOven: 8, // Fill one oven at a time until 8 containers loaded, then start drying!
  dryDays: 6.0,
  manitouSpeed: 1.0,

  // 4. Sorting & Pressing (Red tobacco zone on WEST side of Hangar B: F, G)
  sorters: 3,
  sortSpeed: 1.0,
  lot1Pct: 72,
  lot2Pct: 20,
  baleWeight: 50,

  // Crew & Architectural Mode Selectors (Autres Setups + Effectif total)
  totalWorkers: 12,          // 1–20 workers (1 = solo sequential, >needed = extra waiting workers!)
  transportMode: 'jcb',      // 'jcb' | 'rail_manual' | 'mariotti'
  feedMode: 'grapple',       // 'grapple' | 'direct_hopper'
  sortingMode: 'manual',     // 'manual' | 'leafsort_ai'
  layoutVariant: 'real',     // 'real' | 'reorg_linear' | 'reorg_ushape' | 'reorg_compact_cross' | 'double_hangar'

  // Adjustable spatial layout offsets (meters)
  posC: 0,
  posDE: 0,
  posFG: 0,
  posA: 0,
  hangarScale: 100,

  // Visual flags — clean photorealistic defaults (labels only on click/tap!)
  showOverlay: false,
  showLabels: false,    // False by default: click/tap any element to inspect its label!
  cutawayRoofs: true,
  showArrows: false,    // Toggleable satellite flow arrows
  showRoute: false,     // Unchecked by default for clean realistic view
  cinematicFx: true,    // Sun flare, drifting clouds, flapping birds, zoom blur & optical glow!
  sunHour: 11.0
};

export const OTHER_SETUPS = [
  {
    id: 'real_heliniere',
    name: '0. La Hélinière — Plan Réel Actuel',
    desc: 'Configuration réelle : 10 ha, 12 travailleurs, JCB 540, grappin fixe C, triage manuel 3 trieurs.',
    tags: ['10 ha', '12 pers.', 'JCB 540', 'Grappin C'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.0, tractorCount: 1, benneCap: 2400,
      grappleSpeed: 1.0, beltSpeed: 1.0, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 6.0, manitouSpeed: 1.0,
      sorters: 3, sortSpeed: 1.0, lot1Pct: 72, lot2Pct: 20, baleWeight: 50,
      totalWorkers: 12, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'rail_manual_ovens',
    name: '1. Rail Manuel vers Fours (Sans JCB)',
    desc: 'Remplace le JCB par un réseau de rails en acier avec plaques tournantes : les conteneurs sont poussés à la main de E vers les 8 fours A et vers F.',
    tags: ['Sans JCB', 'Rails manuels', 'Zéro carburant', '12 pers.'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.0, tractorCount: 1, benneCap: 2400,
      grappleSpeed: 1.0, beltSpeed: 1.0, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 6.0, manitouSpeed: 1.0,
      sorters: 3, sortSpeed: 1.0, lot1Pct: 72, lot2Pct: 20, baleWeight: 50,
      totalWorkers: 12, transportMode: 'rail_manual', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'mariotti_forklift',
    name: '2. Chariot Électrique V. Mariotti Mini 6',
    desc: 'Remplace le gros JCB 540 par le chariot électrique ultra-compact V. Mariotti Mini 6 AC (rouge-orange) : silencieux, agile sous hangar.',
    tags: ['V. Mariotti AC', 'Électrique', 'Compact', '12 pers.'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.05, tractorCount: 1, benneCap: 2400,
      grappleSpeed: 1.1, beltSpeed: 1.1, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 6.0, manitouSpeed: 1.25,
      sorters: 3, sortSpeed: 1.1, lot1Pct: 72, lot2Pct: 20, baleWeight: 50,
      totalWorkers: 12, transportMode: 'mariotti', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'reorg_linear',
    name: '3A. Réorg. Flux Linéaire Est → Ouest',
    desc: 'Alignement strict : Grappin C (+2 m) → Trémie/Conteneur D+E (-3,5 m) près des Fours A (+4 m) et Triage F+G remonté (-2 m) sans croisement.',
    tags: ['Réorg. A', 'Flux direct', 'Fours +4 m', 'Sans croisement'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.1, tractorCount: 1, benneCap: 2400,
      grappleSpeed: 1.2, beltSpeed: 1.2, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 6.0, manitouSpeed: 1.2,
      sorters: 3, sortSpeed: 1.15, lot1Pct: 73, lot2Pct: 19, baleWeight: 50,
      totalWorkers: 12, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'reorg_linear',
      posC: 2.0, posDE: -3.5, posFG: -2.0, posA: 4, hangarScale: 100
    }
  },
  {
    id: 'reorg_ushape',
    name: '3B. Réorg. Boucle en U (-35% trajets)',
    desc: 'Rapproche fortement Grappin C (-3 m), Remplissage D+E (-4,5 m) et Fours A (+6 m), tout en descendant la presse G (+2 m) pour dégager la cour.',
    tags: ['Réorg. B', 'Boucle en U', 'Trajets -35%', 'Fours +6 m'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.15, tractorCount: 1, benneCap: 2400,
      grappleSpeed: 1.25, beltSpeed: 1.25, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 6.0, manitouSpeed: 1.35,
      sorters: 3, sortSpeed: 1.2, lot1Pct: 74, lot2Pct: 18, baleWeight: 50,
      totalWorkers: 12, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'reorg_ushape',
      posC: -3.0, posDE: -4.5, posFG: 2.0, posA: 6, hangarScale: 100
    }
  },
  {
    id: 'reorg_compact_cross',
    name: '3C. Réorg. Quai Presses Est (Hangar 115%)',
    desc: 'Élargit le hangar (+15%), décale C (+3,5 m) et D+E (+1,5 m) pour ouvrir une large allée de manœuvre centrale et un quai d’expédition cartons à l’Est.',
    tags: ['Réorg. C', 'Hangar 115%', 'Allée large', 'Quai Est'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.15, tractorCount: 1, benneCap: 2600,
      grappleSpeed: 1.2, beltSpeed: 1.25, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 6.0, manitouSpeed: 1.3,
      sorters: 3, sortSpeed: 1.2, lot1Pct: 74, lot2Pct: 18, baleWeight: 55,
      totalWorkers: 12, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'reorg_compact_cross',
      posC: 3.5, posDE: 1.5, posFG: -2.5, posA: 0, hangarScale: 115
    }
  },
  {
    id: 'double_hangar_20ha',
    name: '4. Double Échelle 20 ha + 2e Hangar (8 Fours)',
    desc: 'Ajoute le 2e grand hangar à l’Est (zone bleue) et déplace la serre tunnel au Nord (zone cyan). Remplissage dans Hangar B, Triage/Presses F+G dans le 2e hangar — mêmes 8 fours en rotation rapide !',
    tags: ['20 ha', '2e Hangar', 'Serre déplacée', '8 fours rapides'],
    params: {
      fieldArea: 20, harvesters: 6, harvSpeed: 1.5, tractorCount: 2, benneCap: 3200,
      grappleSpeed: 1.6, beltSpeed: 1.6, contCap: 750, fourches: 5,
      ovenCount: 8, dryDays: 4.5, manitouSpeed: 1.7,
      sorters: 4, sortSpeed: 1.6, lot1Pct: 75, lot2Pct: 18, baleWeight: 60,
      totalWorkers: 16, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'double_hangar',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'direct_hopper_no_grapple',
    name: '5. Sans Grappin — Trémie Benne Directe',
    desc: 'Supprime le grappin C : le Godiot vide directement dans une grande trémie verte à fond mouvant, reliée à un convoyeur élévateur vers la tête jaune de remplissage E.',
    tags: ['Sans grappin', 'Trémie directe', 'Tapis continu', '11 pers.'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.15, tractorCount: 1, benneCap: 2600,
      grappleSpeed: 1.0, beltSpeed: 1.35, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 6.0, manitouSpeed: 1.1,
      sorters: 3, sortSpeed: 1.1, lot1Pct: 72, lot2Pct: 20, baleWeight: 50,
      totalWorkers: 11, transportMode: 'jcb', feedMode: 'direct_hopper', sortingMode: 'manual', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'leafsort_ai_sorting',
    name: '6. Triage IA Automatisé (LeafSort Vision)',
    desc: 'Remplace les trieurs manuels par votre ligne LeafSort Vision : singulateur, capteur IR, tunnel LED 5500K + Pi Camera 3 + Raspberry Pi 5 et 3 volets servo MG996R.',
    tags: ['LeafSort IA', 'Pi 5 + Cam 3', '3 servos', 'Lot 1 : 80%'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.1, tractorCount: 1, benneCap: 2400,
      grappleSpeed: 1.1, beltSpeed: 1.1, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 6.0, manitouSpeed: 1.1,
      sorters: 1, sortSpeed: 1.65, lot1Pct: 80, lot2Pct: 14, baleWeight: 50,
      totalWorkers: 10, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'leafsort_ai', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'full_auto_combo',
    name: '7A. Ferme Automatisée (Trémie + Mariotti + IA)',
    desc: 'Combine les 3 innovations : trémie directe sans grappin, chariot électrique V. Mariotti Mini 6 et triage optique LeafSort Vision IA avec seulement 9 personnes !',
    tags: ['Tout combiné', '9 pers.', 'Mariotti', 'LeafSort IA'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.25, tractorCount: 1, benneCap: 2600,
      grappleSpeed: 1.0, beltSpeed: 1.4, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 5.5, manitouSpeed: 1.35,
      sorters: 1, sortSpeed: 1.7, lot1Pct: 82, lot2Pct: 13, baleWeight: 55,
      totalWorkers: 9, transportMode: 'mariotti', feedMode: 'direct_hopper', sortingMode: 'leafsort_ai', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'solo_1_worker',
    name: '7B. 1 Seul Travailleur (Mode Solo Séquentiel)',
    desc: 'Une seule personne fait tout à tour de rôle : récolte → godiot → grappin → remplissage → JCB/four → triage. Chaque poste s’arrête quand il passe au suivant.',
    tags: ['1 personne', 'Séquentiel', 'Anti-blocage', 'Test limite'],
    params: {
      fieldArea: 6, harvesters: 1, harvSpeed: 1.1, tractorCount: 1, benneCap: 1800,
      grappleSpeed: 1.2, beltSpeed: 1.2, contCap: 550, fourches: 4,
      ovenCount: 6, dryDays: 6.0, manitouSpeed: 1.1,
      sorters: 1, sortSpeed: 1.2, lot1Pct: 72, lot2Pct: 20, baleWeight: 45,
      totalWorkers: 1, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'large_crew_18',
    name: '7C. Grande Équipe (18 Travailleurs · Réserve)',
    desc: 'Effectif excédentaire (18 personnes pour 14 postes requis) : tous les postes tournent à 100% et 4 opérateurs patientent en zone d’attente prêts à relayer.',
    tags: ['18 pers.', '4 en attente', '2 Godiots', 'Zéro arrêt'],
    params: {
      fieldArea: 12, harvesters: 6, harvSpeed: 1.35, tractorCount: 2, benneCap: 2800,
      grappleSpeed: 1.4, beltSpeed: 1.4, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 5.5, manitouSpeed: 1.4,
      sorters: 4, sortSpeed: 1.4, lot1Pct: 74, lot2Pct: 18, baleWeight: 55,
      totalWorkers: 18, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'double_godiot',
    name: '7D. Double Godiot — Zéro Attente Champ',
    desc: 'Ajoute un 2e tracteur Case IH 7220 + Benne Godiot en rotation continue pour supprimer les arrêts de la récolteuse.',
    tags: ['10 ha', '2 Godiots', '13 pers.', 'Flux fluide'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.2, tractorCount: 2, benneCap: 2600,
      grappleSpeed: 1.3, beltSpeed: 1.3, contCap: 650, fourches: 4,
      ovenCount: 8, dryDays: 5.5, manitouSpeed: 1.2,
      sorters: 3, sortSpeed: 1.2, lot1Pct: 72, lot2Pct: 20, baleWeight: 50,
      totalWorkers: 13, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'premium_lot1',
    name: '7E. Qualité Premium — Lot 1 Max (85%)',
    desc: 'Cueillette soignée, séchage lent (7 jours) et 4 trieurs minutieux pour maximiser le premier choix doré en cartons de 40 kg.',
    tags: ['Lot 1 : 85%', 'Séchage 7 j', '4 trieurs', '13 pers.'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 0.85, tractorCount: 1, benneCap: 2200,
      grappleSpeed: 0.9, beltSpeed: 0.9, contCap: 600, fourches: 6,
      ovenCount: 8, dryDays: 7.0, manitouSpeed: 1.0,
      sorters: 4, sortSpeed: 0.85, lot1Pct: 85, lot2Pct: 11, baleWeight: 40,
      totalWorkers: 13, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 0, hangarScale: 100
    }
  },
  {
    id: 'express_curing',
    name: '7F. Rotation Fours Express (4,5 jours)',
    desc: 'Conteneurs plus aérés (500 kg) pour accélérer le séchage en 4,5 jours et éviter toute saturation des 8 fours.',
    tags: ['Séchage 4.5 j', 'Cont. 500 kg', '8 fours', 'JCB 1.6×'],
    params: {
      fieldArea: 10, harvesters: 5, harvSpeed: 1.15, tractorCount: 1, benneCap: 2400,
      grappleSpeed: 1.3, beltSpeed: 1.35, contCap: 500, fourches: 4,
      ovenCount: 8, dryDays: 4.5, manitouSpeed: 1.6,
      sorters: 3, sortSpeed: 1.35, lot1Pct: 73, lot2Pct: 19, baleWeight: 50,
      totalWorkers: 12, transportMode: 'jcb', feedMode: 'grapple', sortingMode: 'manual', layoutVariant: 'real',
      posC: 0, posDE: 0, posFG: 0, posA: 3, hangarScale: 100
    }
  }
];

export const PRESETS = {
  real: {
    fieldArea: 10, harvesters: 5, harvSpeed: 1.0, tractorCount: 1, benneCap: 2400,
    grappleSpeed: 1.0, beltSpeed: 1.0, contCap: 650, fourches: 4,
    ovenCount: 8, dryDays: 6.0, manitouSpeed: 1.0,
    sorters: 3, sortSpeed: 1.0, lot1Pct: 72, lot2Pct: 20, baleWeight: 50
  },
  fast: {
    fieldArea: 10, harvesters: 7, harvSpeed: 1.6, tractorCount: 2, benneCap: 3200,
    grappleSpeed: 1.7, beltSpeed: 1.6, contCap: 750, fourches: 6,
    ovenCount: 10, dryDays: 5.0, manitouSpeed: 1.6,
    sorters: 5, sortSpeed: 1.6, lot1Pct: 76, lot2Pct: 18, baleWeight: 60
  },
  small: {
    fieldArea: 6, harvesters: 3, harvSpeed: 0.8, tractorCount: 1, benneCap: 1800,
    grappleSpeed: 0.8, beltSpeed: 0.85, contCap: 550, fourches: 4,
    ovenCount: 6, dryDays: 6.5, manitouSpeed: 0.9,
    sorters: 2, sortSpeed: 0.8, lot1Pct: 68, lot2Pct: 22, baleWeight: 45
  }
};

// Exact satellite-matched real-world coordinates (meters):
// Hangar B full building: 64m long E-W (x: -18 to +46) × 20m deep N-S (z: +4 to +24).
// RED tobacco processing zone = WESTERN ~28m of Hangar B ONLY (x: -18 to +10, z: +4 to +24)!
// Building A (8 ovens): directly NW of Hangar B's west end (x: -35 to -21, z: -24 to +4).
export const LAYOUT = {
  // Building A: 8 Flue-Curing Ovens (reddish-brown pitched roof, 14m × 28m)
  ovens: {
    baseX: -28,
    centerZ: -10,
    width: 13.5,    // East-West depth of each oven bay
    bayDepth: 3.4,  // North-South width of each oven bay (8 × 3.4 = 27.2m)
    height: 4.3,
    maxBays: 10
  },

  // Full Building B (white corrugated roof hangar: 64m E-W × 20m N-S)
  hangar: {
    centerX: 14,    // Spans x = -18 (West) to x = +46 (East)
    centerZ: 14,    // Spans z = +4 (North) to z = +24 (South)
    width: 64,
    depth: 20,
    height: 6.2
  },

  // RED Tobacco Processing Zone (ONLY the western ~28m portion of Hangar B!)
  tobaccoZone: {
    centerX: -4,    // Spans x = -18 to +10 (28m E-W)
    centerZ: 14,    // Spans z = +4 to +24 (20m N-S)
    width: 28,
    depth: 20
  },

  // Inside the RED Tobacco Zone (x ∈ [-18, +10], z ∈ [+4, +24]) — true-scale proportions!
  greenDump: { x: 6.6,   z: 6.4 },    // End of black arrow (NE entry of red tobacco zone)
  stationC:  { x: 5.8,   z: 11.0 },   // Ground-fixed hydraulic grapple (C)
  stationD:  { x: -1.4,  z: 8.2 },    // Cyan hopper & E-W conveyor belt (D1)
  stationD2: { x: -6.2,  z: 11.2 },   // Perpendicular N-S reciprocating belt (D2)
  stationE:  { x: -6.2,  z: 13.8 },   // Laid-down container + oil pump tilter (E)

  dryDump:   { x: -15.4, z: 15.8 },   // End of dark-blue return arrow (SW of red zone)
  stationF:  { x: -4.2,  z: 19.6 },   // Singulator drum + long sorting belt (W -> E)
  stationG:  { x: 7.4,   z: 19.6 },   // Inclined elevator + Y-chute + 2 boxes & 2 presses (G)

  // Polytunnel Tobacco Seedling Greenhouse (East of Hangar B, exact satellite offset & angle!)
  greenhouse: {
    x: 92,
    z: -4,
    length: 44,
    width: 9.2,
    rotY: 0.19      // Angled ENE parallel to Route de La Hélinière
  },

  // Relocated Polytunnel Greenhouse (cyan rectangle north of the new 2nd Hangar in Setup 4!)
  greenhouseRelocated: {
    x: 94,
    z: -26,
    rotY: 0.04
  },

  // Second Large Hangar (blue rectangle east of Hangar B along Route de La Hélinière in Setup 4!)
  secondHangar: {
    centerX: 96,
    centerZ: 2,
    width: 84,
    depth: 22,
    height: 6.8,
    rotY: 0.04
  },

  // Courtyard empty container storage rows (shifted north & clear of JCB western lanes!)
  yardContainers: [
    { x: -10.5, z: -13.8 }, { x: -7.5, z: -13.8 }, { x: -4.5, z: -13.8 }, { x: -1.5, z: -13.8 }, { x: 1.5, z: -13.8 },
    { x: -10.5, z: -17.4 }, { x: -7.5, z: -17.4 }, { x: -4.5, z: -17.4 }, { x: -1.5, z: -17.4 }, { x: 1.5, z: -17.4 },
    { x: -10.5, z: -22.2 }, { x: -7.0, z: -22.2 }, { x: -3.5, z: -22.2 }, { x: 0, z: -22.2 }, { x: 3.5, z: -22.2 },
    { x: 7.0, z: -22.2 }, { x: 10.5, z: -22.2 }
  ]
};

// True-scale ~10-hectare tobacco field polygon south of Route de La Hélinière
// Faithfully traced from satellite photo: diagonal north edge along road, eastern hedgerow & woodlot notch, SW boot
export const FIELD_POLYGON = [
  [-155, 138], // Far NW corner along Route de La Hélinière
  [-92, 102],  // North edge below Gîte de la Hélinière
  [-32, 76],   // North edge approaching field gate
  [-6, 65],    // NE field exit gate right onto Route de La Hélinière!
  [18, 92],    // East hedgerow running SSE (matching thick dark-green tree belt in satellite photo!)
  [40, 146],   // East shoulder bulge
  [28, 174],   // Indentation north of woodlot copse
  [8, 196],    // Woodlot west edge
  [26, 246],   // SE stretch
  [48, 306],   // Far SE edge
  [36, 352],   // South-east corner
  [-44, 376],  // South edge
  [-136, 354], // SW boot south edge
  [-174, 290], // SW boot west edge
  [-128, 254], // Inner notch above SW boot
  [-164, 184]  // West boundary curving up to NW
];

// Route de La Hélinière (exact blue line from user's satellite comparison!)
// Notice the real bend just southeast of Hangar B's east end!
export const ROAD_POINTS = [
  [-210, 168],
  [-130, 120],
  [-62, 86],
  [-8, 60],     // Passes field gate & curved farm lane junction
  [32, 40],     // Passes south of Hangar B
  [60, 26],     // Subtle bend east of Hangar B (exact bend in blue line!)
  [115, 14],    // Runs ENE south of greenhouse
  [220, -6]
];

// Yellow Haul Route (Field gate -> NE along Route de La Hélinière -> North up east side of Hangar B -> West across yard -> South into red zone!)
export const HAUL_ROUTE_POINTS = [
  [-4, 82],     // Inside NE field headland
  [-8, 65],     // Field exit gate
  [-6, 58],     // Turn right onto Route de La Hélinière
  [26, 43],     // Drive ENE along road south of Hangar B
  [54, 29],     // Approach east end of Hangar B
  [56, 20],     // Turn left (North) east of Hangar B
  [53, 2],      // Drive north past east gable of Hangar B
  [44, -8],     // Enter courtyard heading west
  [24, -8],     // Cross courtyard north of Hangar B
  [10, -4],     // Curve south toward red tobacco zone (black arrow!)
  [7.0, 2.5],   // Enter NE opening of red tobacco zone
  [6.6, 8.0]    // Stop so rear Godiot benne tips onto floor pile at (6.6, 6.4)
];

// Camera Presets calibrated to the true-scale estate
export const CAMERA_PRESETS = {
  overview: {
    pos: [52, 118, 126],
    target: [-4, 0, 22]
  },
  field: {
    pos: [64, 48, 220],
    target: [-42, 1, 165]
  },
  filling: {
    pos: [8, 14, 24],
    target: [-1, 2, 11]
  },
  ovens: {
    pos: [-2, 18, 8],
    target: [-26, 2.5, -10]
  },
  sorting: {
    pos: [2, 12, 32],
    target: [-3, 2, 19.2]
  }
};

export const COLORS = {
  zoneA: 0xa855f7,
  zoneB: 0xef4444,
  zoneC: 0xfacc15,
  zoneD: 0x22d3ee,
  zoneE: 0x3b82f6,
  zoneF: 0x9ca3af,
  zoneG: 0xec4899,
  routeYellow: 0xfde047,
  arrowBlack: 0x18181b,
  arrowDarkBlue: 0x1e3a8a,
  tobaccoGreen: 0x4b7f36,
  tobaccoRipe: 0x8cb33e,
  tobaccoGold: 0xe6b432,
  tobaccoAmber: 0xb7791f,
  tobaccoTrash: 0x5c533b
};
