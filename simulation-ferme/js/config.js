// La Hélinière (53170 Villiers-Charlemagne) — Real-world Spatial Config & Parameters
// Coordinate convention: -Z = North, +Z = South, +X = East, -X = West, 1 unit = 1 meter

export const DEFAULT_PARAMS = {
  // 1. Field & Harvesting (Virginia Flue-Cured Tobacco)
  fieldArea: 10,        // hectares
  harvesters: 5,        // 5 men harvesting manually on the Italian self-propelled machine
  harvSpeed: 1.0,       // speed multiplier
  tractorCount: 1,      // 1 or 2 tractor + benne ("godiot")
  benneCap: 2400,       // kg green tobacco per benne load

  // 2. Container Filling (Hangar B: C, D, E)
  grappleSpeed: 1.0,    // fixed hydraulic grapple speed
  beltSpeed: 1.0,       // hopper + reciprocating perpendicular conveyor speed
  contCap: 650,         // kg green tobacco per bulk curing container
  fourches: 6,          // number of metal "fourches / peignes" inserted per container

  // 3. Drying Ovens (Building A) & JCB/Manitou
  ovenCount: 8,         // 8 curing ovens visible on satellite view
  dryDays: 6.0,         // flue-curing days (Virginia yellowing -> drying -> stem drying)
  manitouSpeed: 1.0,    // JCB/Manitou telehandler speed

  // 4. Sorting & Pressing (Hangar B: F, G)
  sorters: 3,           // 3 standing men sorting on belt F
  sortSpeed: 1.0,       // sorting conveyor speed
  lot1Pct: 72,          // % Lot 1 (continues to double press G)
  lot2Pct: 20,          // % Lot 2 (boxes next to sorters); Trash = 100 - lot1 - lot2
  baleWeight: 50,       // kg per wired cardboard/bale box in G

  // Adjustable spatial layout offsets (meters)
  posC: 0,
  posDE: 0,
  posFG: 0,
  posA: 0,
  hangarScale: 100,

  // Visual flags
  showOverlay: true,
  showLabels: true,
  cutawayRoofs: true,
  showArrows: true,
  showRoute: true,
  sunHour: 10.5
};

export const PRESETS = {
  real: {
    fieldArea: 10, harvesters: 5, harvSpeed: 1.0, tractorCount: 1, benneCap: 2400,
    grappleSpeed: 1.0, beltSpeed: 1.0, contCap: 650, fourches: 6,
    ovenCount: 8, dryDays: 6.0, manitouSpeed: 1.0,
    sorters: 3, sortSpeed: 1.0, lot1Pct: 72, lot2Pct: 20, baleWeight: 50
  },
  fast: {
    fieldArea: 10, harvesters: 7, harvSpeed: 1.6, tractorCount: 2, benneCap: 3200,
    grappleSpeed: 1.7, beltSpeed: 1.6, contCap: 750, fourches: 8,
    ovenCount: 10, dryDays: 5.0, manitouSpeed: 1.6,
    sorters: 5, sortSpeed: 1.6, lot1Pct: 76, lot2Pct: 18, baleWeight: 60
  },
  small: {
    fieldArea: 6, harvesters: 3, harvSpeed: 0.8, tractorCount: 1, benneCap: 1800,
    grappleSpeed: 0.8, beltSpeed: 0.85, contCap: 550, fourches: 5,
    ovenCount: 6, dryDays: 6.5, manitouSpeed: 0.9,
    sorters: 2, sortSpeed: 0.8, lot1Pct: 68, lot2Pct: 22, baleWeight: 45
  }
};

// Base coordinates matching Image 1 (zoomed yard) & Image 2 (estate + 10 ha field)
export const LAYOUT = {
  // Building A: 8 Flue-Curing Ovens on the WEST side of courtyard (purple)
  ovens: {
    baseX: -28,
    centerZ: -11,
    width: 12,      // East-West depth of each oven bay
    bayDepth: 3.4,  // North-South width of each oven bay
    height: 4.3,
    maxBays: 10
  },

  // Building B: Main Processing Hangar on the SOUTH-EAST of courtyard (red U-shape)
  hangar: {
    centerX: 6,
    centerZ: 14,
    width: 44,      // East-West (x from -16 to +28)
    depth: 20,      // North-South (z from +4 to +24)
    height: 6.4
  },

  // Inside Hangar B — exact satellite positions
  greenDump: { x: 19.5, z: 6.5 },     // End of black arrow (NE entry of hangar B)
  stationC:  { x: 17.5, z: 11.2 },    // Yellow fixed grapple crane
  stationD:  { x: 8.5,  z: 8.6 },     // Cyan main hopper & E-W conveyor belt
  stationD2: { x: 2.2,  z: 11.8 },    // Cyan perpendicular N-S reciprocating belt
  stationE:  { x: 2.2,  z: 14.4 },    // Blue container on hydraulic oil-pump tilter

  dryDump:   { x: -11.5, z: 15.8 },   // End of dark-blue return arrow (SW inside hangar B)
  stationF:  { x: 2.5,   z: 19.6 },   // Grey singulator + long sorting belt (W -> E)
  stationG:  { x: 21.8,  z: 19.4 },   // Pink inclined elevator + dual boxes & presses

  // Courtyard empty container storage rows (visible in satellite photo)
  yardContainers: [
    { x: -5, z: -8 }, { x: -2, z: -8 }, { x: 1, z: -8 }, { x: 4, z: -8 }, { x: 7, z: -8 },
    { x: -5, z: -12 }, { x: -2, z: -12 }, { x: 1, z: -12 }, { x: 4, z: -12 }, { x: 7, z: -12 },
    { x: -8, z: -22 }, { x: -4, z: -22 }, { x: 0, z: -22 }, { x: 4, z: -22 }, { x: 8, z: -22 }
  ]
};

// 10-hectare tobacco field polygon (South of Route de La Hélinière, matching Image 2 purple area)
// Traced faithfully: diagonal north edge along road, eastern notch around woodlot, SW boot extension
export const FIELD_POLYGON = [
  [-68, 72],   // NW corner along La Hélinière road
  [-30, 56],   // North edge along road near farmhouse
  [2, 46],     // NE corner (field exit gate onto yellow path!)
  [16, 62],    // East bulge north of woodlot
  [28, 86],    // East shoulder
  [22, 98],    // Indentation north of dark green copse
  [8, 108],    // Woodlot west edge
  [16, 132],   // SE stretch
  [30, 162],   // Far SE edge
  [24, 184],   // South-east corner
  [-18, 196],  // South edge
  [-64, 184],  // SW boot south edge
  [-80, 152],  // SW boot west edge
  [-60, 136],  // Inner notch above SW boot
  [-74, 96]    // West boundary curving up to NW
];

// Yellow Haul Route (Image 2 yellow line + Image 1 black arrow into Hangar B)
// Field exit -> NE along Route de La Hélinière -> North up east side of Hangar B -> West into courtyard -> South along black arrow to green dump
export const HAUL_ROUTE_POINTS = [
  [5, 58],     // Inside NE field headland
  [1, 47],     // Field gate onto La Hélinière road
  [-2, 42],    // Turn right onto road
  [22, 33],    // Along Route de La Hélinière (east-northeast)
  [37, 27],    // Approach junction east of Hangar B
  [40, 22],    // Turn sharp left (North) east of Hangar B
  [37, 8],     // Drive north past east gable of Hangar B
  [32, -5],    // Enter farm courtyard from east
  [24, -4],    // Curve west & south (start of black arrow!)
  [20.2, 3.2], // Aim into Hangar B northeast entrance
  [19.5, 8.2]  // Stop & tip rear benne directly onto floor pile near Grapple C
];

// Road La Hélinière polyline (SW to NE across the scene)
export const ROAD_POINTS = [
  [-135, 104],
  [-82, 74],
  [-32, 52],
  [16, 35],
  [65, 22],
  [135, 12]
];

// Camera Presets
export const CAMERA_PRESETS = {
  overview: {
    pos: [64, 72, 118],
    target: [-6, 0, 32]
  },
  field: {
    pos: [48, 32, 136],
    target: [-16, 1, 108]
  },
  filling: {
    pos: [14, 15, 26],
    target: [10, 2, 11.5]
  },
  ovens: {
    pos: [-4, 18, 8],
    target: [-25, 2.5, -10]
  },
  sorting: {
    pos: [7, 13, 33],
    target: [6, 2, 19.2]
  }
};

// Colors matching the user's satellite diagram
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
