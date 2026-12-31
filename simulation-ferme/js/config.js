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
  dryDays: 6.0,
  manitouSpeed: 1.0,

  // 4. Sorting & Pressing (Red tobacco zone on WEST side of Hangar B: F, G)
  sorters: 3,
  sortSpeed: 1.0,
  lot1Pct: 72,
  lot2Pct: 20,
  baleWeight: 50,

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
  sunHour: 11.0
};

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

  dryDump:   { x: -14.6, z: 15.6 },   // End of dark-blue return arrow (SW of red zone)
  stationF:  { x: -4.2,  z: 19.6 },   // Singulator drum + long sorting belt (W -> E)
  stationG:  { x: 7.4,   z: 19.6 },   // Inclined elevator + Y-chute + 2 boxes & 2 presses (G)

  // Polytunnel greenhouse east of Hangar B (exact satellite offset & angle!)
  greenhouse: {
    x: 92,
    z: -4,
    length: 44,
    width: 9.2,
    rotY: 0.19      // Angled ENE parallel to Route de La Hélinière
  },

  // Courtyard empty container storage rows (matching Image 1 & satellite view north of red zone!)
  yardContainers: [
    { x: -14, z: -7 }, { x: -11, z: -7 }, { x: -8, z: -7 }, { x: -5, z: -7 }, { x: -2, z: -7 },
    { x: -14, z: -10.5 }, { x: -11, z: -10.5 }, { x: -8, z: -10.5 }, { x: -5, z: -10.5 }, { x: -2, z: -10.5 },
    { x: -15, z: -21 }, { x: -11.5, z: -21 }, { x: -8, z: -21 }, { x: -4.5, z: -21 }, { x: -1, z: -21 },
    { x: 3, z: -21 }, { x: 6.5, z: -21 }, { x: 10, z: -21 }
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
