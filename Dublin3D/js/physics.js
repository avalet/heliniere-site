// Spatial-Grid 3D Physics World for Dublin 3D (v13):
// - O(1) collision against ALL buildings (houses, pubs, shops & skyscrapers)
// - Smooth wall-sliding + rooftop landings for Street Walk, T-Rex & Santa Sleigh
// - 3D arched bridge deck surfaces across ALL 14 Liffey & Grand Canal bridges
// - Water zone identification (strictly excluding walkable bridge decks!)
// - Anti-clipping 3D spring-arm camera collision against buildings & ground

const GRID_CELL = 60.0;

function pointInPoly2D(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) + 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function closestPointOnSeg2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-8) return [ax, az];
  let t = ((px - ax) * dx + (pz - az) * dz) / l2;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  return [ax + t * dx, az + t * dz];
}

// North Bull Island & Dollymount Strand exact satellite-aligned local (u, v) frame:
// Anchor O = (4250, -1738) on North Bull Wall; U = NE along island (+0.639, -0.769); V = SE across beach (+0.769, +0.639)
export const BULL_OX = 4250.0, BULL_OZ = -1738.0;
export const BULL_UX = 0.639,  BULL_UZ = -0.769;
export const BULL_VX = 0.769,  BULL_VZ = 0.639;

export function bullIslandSurfaceY(x, z) {
  // 1. North Bull Wall granite breakwater extending from Wooden Bridge (3856,-2061) straight to North Bull Lighthouse (5748,-521)!
  const bx = x - 3850.0, bz = z + 2066.0;
  const wallAlong = bx * BULL_VX + bz * BULL_VZ;
  const wallLat = Math.abs(bx * BULL_UX + bz * BULL_UZ);
  if (wallAlong >= -18.0 && wallAlong <= 2495.0 && wallLat <= (wallAlong < 1200.0 ? 16.0 : 12.0)) {
    return 5.26;
  }
  // 2. Bull Island Causeway Road from St. Anne's / Clontarf Rd (5250,-3650) -> Dollymount Roundabout (5810,-3180)
  const cx = x - 5250.0, cz = z + 3650.0;
  const cAlong = cx * BULL_VX + cz * BULL_VZ;
  const cLat = Math.abs(cx * BULL_UX + cz * BULL_UZ);
  if (cAlong >= -25.0 && cAlong <= 790.0 && cLat <= 15.0) {
    return 5.18;
  }
  // 3. Main North Bull Island body (Royal Dublin & St Anne's Golf Links + Sculpted Marram Dunes + Wide Golden Dollymount Strand!)
  const rx = x - BULL_OX, rz = z - BULL_OZ;
  const u = rx * BULL_UX + rz * BULL_UZ;
  const v = rx * BULL_VX + rz * BULL_VZ;
  if (u < -8.0 || u > 2460.0 || v < -520.0 || v > 575.0) return null;
  // Satellite-verified NW lagoon shoreline contour (connects cleanly at Wooden Bridge v=-509 -> saltmarsh lagoon edge v=-485..-450!)
  const minV = u < 180.0
    ? (-512.0 + (u / 180.0) * 95.0)
    : (u < 420.0 ? (-417.0 - ((u - 180.0) / 240.0) * 68.0) : -485.0);
  if (v < minV) return null;
  // Taper NE tip smoothly beyond Causeway
  if (u > 2320.0) {
    const tf = (u - 2320.0) / 140.0;
    if (v < minV + tf * 260.0 || v > 575.0 - tf * 180.0) return null;
  }
  // Smooth elevation matching DublinBullIslandHero 3D coastal terrain mesh to the centimeter:
  if (v > 425.0) {
    // Wide sweeping Dollymount Strand golden sand sloping gently from dunes (4.95m) down into wet surf (2.42m)!
    const f = Math.min(1.0, Math.max(0.0, (v - 425.0) / 150.0));
    return 4.95 - f * 2.52;
  }
  if (v > 55.0) {
    // Sculpted rolling marram-grass sand dunes (5.1..9.8m) with natural wind-carved ridges
    const dv = Math.sin(((v - 55.0) / 370.0) * Math.PI);
    const wave = 0.52 + 0.48 * Math.sin(u * 0.011 + v * 0.017) * Math.cos(u * 0.0065 - v * 0.014);
    const edgeFade = Math.min(1.0, Math.max(0.0, (u + 8.0) / 85.0)) * Math.min(1.0, Math.max(0.0, (2420.0 - u) / 110.0));
    return 5.08 + dv * (2.65 + wave * 2.75) * edgeFade;
  }
  if (v < minV + 72.0) {
    // Tidal saltmarsh & lagoon shoreline apron sloping gently toward Bull Lagoon water (2.45m)
    const lf = Math.min(1.0, Math.max(0.0, (v - minV) / 72.0));
    return 2.48 + lf * 2.48;
  }
  // Royal Dublin & St. Anne's Golf Club coastal links terrain (gentle 5.0..6.3m undulating fairways)
  const linksRoll = 0.45 * Math.sin(u * 0.0085 + v * 0.012) + 0.35 * Math.cos(u * 0.016 - v * 0.009);
  return 5.05 + Math.max(0, linksRoll);
}

function isInsideAvivaPitch(x, z) {
  const dx = (x - 529.3) / 56.0;
  const dz = (z - 568.9) / 70.0;
  return dx * dx + dz * dz < 1.0;
}

export class DublinPhysicsWorld {
  constructor(walkData) {
    this.walkData = walkData;
    this.groundY = (walkData.ground_y || 4.68) + 0.14;
    this.waterY = walkData.water_y || 2.40;
    this.bridges = walkData.bridges || [];
    // Classify all 52 Dublin water zones (Liffey, Dodder, Tolka, Grand/Royal Canals, Park Lakes & Dublin Bay!)
    this.waterZones = (walkData.water_zones || []).map((w) => {
      const id = String(w.id || '');
      let a = w.aabb;
      if (!a && w.poly && w.poly.length) {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let i = 0; i < w.poly.length; i++) {
          const px = w.poly[i][0], pz = w.poly[i][1];
          if (px < x0) x0 = px; if (px > x1) x1 = px;
          if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
        }
        a = [x0, x1, z0, z1];
      }
      if (!a) a = [0, 0, 0, 0];
      const cx = (a[0] + a[1]) * 0.5;
      const cz = (a[2] + a[3]) * 0.5;
      let type = 'grand_canal';
      let label = 'GRAND CANAL';
      let waterY = 2.40;
      let waveScale = 0.16;
      let flowX = 0.12;
      let flowZ = 0.0;

      if (id.includes('dublin_bay') || id.includes('clontarf_bay') || id.includes('bull_lagoon') || id === 'way_1551217719' || id === 'way_1593559662') {
        type = 'sea';
        label = id.includes('clontarf') ? 'CLONTARF BAY' : (id.includes('bull_lagoon') ? 'BULL ISLAND LAGOON' : 'DUBLIN BAY');
        waterY = 2.40; waveScale = 1.0; flowX = 0.25; flowZ = 0.08;
      } else if (id === 'way_47864604' || id === 'way_47864600') {
        // Spans River Liffey out into Dublin Bay; classified dynamically at query time for x > 1100!
        type = 'liffey_or_sea';
        label = 'RIVER LIFFEY';
        waterY = 2.40; waveScale = 0.48; flowX = 1.15; flowZ = 0.04;
      } else if (id === 'liffey_tile5_clean' || id === 'rel_5736599' || id.startsWith('v28_liffey_west')) {
        type = 'river_liffey';
        label = 'RIVER LIFFEY';
        waterY = 2.40; waveScale = 0.45; flowX = 1.15; flowZ = 0.04;
      } else if (id === 'tolka_estuary_tile13') {
        type = 'tolka_or_sea';
        label = 'TOLKA ESTUARY';
        waterY = 2.40; waveScale = 0.72; flowX = 0.65; flowZ = 0.10;
      } else if (id === 'rel_17463467' || id === 'way_52915306' || id === 'way_265431692') {
        type = 'river_tolka';
        label = 'RIVER TOLKA';
        waterY = 2.40; waveScale = 0.35; flowX = 0.75; flowZ = 0.06;
      } else if (id === 'rel_8481057' || id === 'way_30466180' || id === 'way_302167826' || id === 'way_260607192' || id === 'way_260607197' || id.startsWith('way_7371113')) {
        type = 'river_dodder';
        label = 'RIVER DODDER';
        waterY = 2.40; waveScale = 0.35; flowX = 0.30; flowZ = -0.75;
      } else if (id === 'rel_14581057' || id === 'way_353224850' || id === 'way_353224856' || id === 'way_353224859' || id.startsWith('v28_pond_')) {
        type = 'park_lake';
        label = id === 'rel_14581057' ? "ST STEPHEN'S GREEN LAKE" : (id.startsWith('v28_pond_') ? (w.name || 'PHOENIX PARK POND').toUpperCase() : 'IVEAGH GARDENS FOUNTAIN');
        waterY = id.startsWith('v28_pond_') ? 2.40 : 4.20; waveScale = 0.10; flowX = 0.02; flowZ = 0.0;
      } else if (id === 'rel_2452891' || id === 'way_346963327' || id === 'rel_947841' || id === 'way_12341795' || id === 'way_64059606' || id === 'way_64059604' || id === 'way_1488427754' || id === 'way_238961314' || id === 'way_314594591') {
        type = 'royal_canal';
        label = 'ROYAL CANAL';
        waterY = 2.40; waveScale = 0.16; flowX = 0.14; flowZ = 0.04;
      } else if (id === 'way_46933011' || id === 'way_110542365' || id === 'way_737060363' || id === 'way_1471824235' || id === 'way_1309232985') {
        type = 'grand_canal';
        label = 'GRAND CANAL DOCK';
        waterY = (cz > 120 && cx < -120) ? 3.96 : 2.40;
        waveScale = 0.22; flowX = 0.08; flowZ = -0.05;
      } else {
        type = 'grand_canal';
        label = 'GRAND CANAL';
        waterY = (cz > 300 && cx < -250) ? 3.96 : 2.40;
        waveScale = 0.16; flowX = 0.12; flowZ = 0.02;
      }
      return { ...w, aabb: a, type, label, waterY, waveScale, flowX, flowZ };
    });

    // Decode compact building colliders into fast AABB + polygon structs & spatial hash grid
    // Format from walk_data.json: buildings = [[x0, x1, z0, z1, topY, [x,z,x,z,...]], ...]
    this.buildings = [];
    this.grid = new Map();
    this._queryStamp = 1;

    const rawB = [...(walkData.buildings || []), ...((walkData.void_colliders) || [])];
    for (let i = 0; i < rawB.length; i++) {
      const r = rawB[i];
      const flat = r[5];
      const poly = [];
      for (let k = 0; k < flat.length; k += 2) poly.push([flat[k], flat[k + 1]]);
      const b = {
        x0: r[0], x1: r[1], z0: r[2], z1: r[3],
        topY: r[4],
        poly,
        isAvivaBowl: r[0] < 435 && r[1] > 620 && r[2] < 480 && r[3] > 655,
        stamp: 0,
      };
      this.buildings.push(b);
      const gx0 = Math.floor(b.x0 / GRID_CELL);
      const gx1 = Math.floor(b.x1 / GRID_CELL);
      const gz0 = Math.floor(b.z0 / GRID_CELL);
      const gz1 = Math.floor(b.z1 / GRID_CELL);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const key = `${gx},${gz}`;
          let list = this.grid.get(key);
          if (!list) { list = []; this.grid.set(key, list); }
          list.push(b);
        }
      }
    }

    // Precompute bridge unit vectors, lengths & fast AABBs for O(1) rejection on flat streets
    this._bridgeMeta = this.bridges.map((br) => {
      const dx = br.p1[0] - br.p0[0];
      const dz = br.p1[1] - br.p0[1];
      const len = Math.hypot(dx, dz) || 1;
      const halfW = (br.width || 12.0) * 0.5;
      const pad = halfW + 4.0;
      return {
        ...br,
        dx, dz, len,
        ux: dx / len, uz: dz / len,
        nx: -dz / len, nz: dx / len,
        halfW,
        bx0: Math.min(br.p0[0], br.p1[0]) - pad,
        bx1: Math.max(br.p0[0], br.p1[0]) + pad,
        bz0: Math.min(br.p0[1], br.p1[1]) - pad,
        bz1: Math.max(br.p0[1], br.p1[1]) + pad,
      };
    });
  }

  _forNearbyBuildings(x, z, pad, fn) {
    const stamp = ++this._queryStamp;
    const gx0 = Math.floor((x - pad) / GRID_CELL);
    const gx1 = Math.floor((x + pad) / GRID_CELL);
    const gz0 = Math.floor((z - pad) / GRID_CELL);
    const gz1 = Math.floor((z + pad) / GRID_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const list = this.grid.get(`${gx},${gz}`);
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (b.stamp === stamp) continue;
          b.stamp = stamp;
          if (x + pad < b.x0 || x - pad > b.x1 || z + pad < b.z0 || z - pad > b.z1) continue;
          if (fn(b) === true) return;
        }
      }
    }
  }

  /** Returns bridge deck info if (x,z) lies on any Liffey or Grand Canal bridge deck. */
  getBridgeInfo(x, z, extraWidth = 0.85) {
    let best = null;
    for (let i = 0; i < this._bridgeMeta.length; i++) {
      const br = this._bridgeMeta[i];
      if (x < br.bx0 || x > br.bx1 || z < br.bz0 || z > br.bz1) continue;
      const rx = x - br.p0[0];
      const rz = z - br.p0[1];
      const along = rx * br.ux + rz * br.uz;
      const t = along / br.len;
      if (t < -0.05 || t > 1.05) continue;
      const lat = rx * br.nx + rz * br.nz;
      if (Math.abs(lat) <= br.halfW + extraWidth) {
        const tc = Math.max(0, Math.min(1, t));
        const arch = 4.0 * tc * (1.0 - tc);
        const y0 = Number.isFinite(br.y0) ? br.y0 : (Number.isFinite(br.deck_y) ? br.deck_y : this.groundY);
        const yCrest = Number.isFinite(br.yCrest) ? br.yCrest : (y0 + 0.55);
        const deckY = y0 + arch * (yCrest - y0);
        if (!best || deckY > best.deckY) {
          best = { br, t: tc, lat, deckY, halfW: br.halfW };
        }
      }
    }
    return best;
  }

  getBridgeDeckY(x, z) {
    const info = this.getBridgeInfo(x, z, 0.85);
    return info ? info.deckY : null;
  }

  /** Fast O(1)-rejected road/ground height for crowds & traffic (skips water checks on flat dry streets). */
  getFastGroundY(x, z) {
    const by = this.getBridgeDeckY(x, z);
    if (by !== null) return by;
    if (x > 3750.0 && z < -450.0) {
      const bullY = bullIslandSurfaceY(x, z);
      if (bullY !== null) return bullY;
    }
    return this.groundY;
  }

  isInRawWater(x, z) {
    if (x > 3750.0 && z < -450.0 && bullIslandSurfaceY(x, z) !== null) return false;
    if (x > 4134.0 && z < -1035.0 && ((x - 3602.0) * 0.641 + (z + 2272.0) * 0.767) > 20.0) return true;
    for (let i = 0; i < this.waterZones.length; i++) {
      const w = this.waterZones[i];
      const a = w.aabb;
      if (x < a[0] || x > a[1] || z < a[2] || z > a[3]) continue;
      if (pointInPoly2D(x, z, w.poly)) return true;
    }
    return false;
  }

  _resolveZoneInfo(w, x) {
    if (w.type === 'liffey_or_sea') {
      if (x > 1100) return { type: 'sea', label: 'DUBLIN BAY', waterY: 2.40, waveScale: 1.0, flowX: 0.25, flowZ: 0.08 };
      return { type: 'river_liffey', label: 'RIVER LIFFEY', waterY: 2.40, waveScale: 0.45, flowX: 1.15, flowZ: 0.04 };
    }
    if (w.type === 'tolka_or_sea') {
      if (x > 700) return { type: 'sea', label: 'CLONTARF BAY', waterY: 2.40, waveScale: 0.95, flowX: 0.22, flowZ: 0.08 };
      return { type: 'river_tolka', label: 'TOLKA ESTUARY', waterY: 2.40, waveScale: 0.55, flowX: 0.72, flowZ: 0.08 };
    }
    return { type: w.type, label: w.label, waterY: w.waterY, waveScale: w.waveScale, flowX: w.flowX, flowZ: w.flowZ };
  }

  /** Rich waterway classification at (x, z); returns { inWater: false } on bridge decks & Bull Island! */
  getWaterInfo(x, z) {
    if (this.getBridgeInfo(x, z, 1.15)) {
      return { inWater: false, type: 'bridge', label: '', waterY: this.waterY, waveScale: 0, flowX: 0, flowZ: 0 };
    }
    if (x > 3750.0 && z < -450.0 && bullIslandSurfaceY(x, z) !== null) {
      return { inWater: false, type: 'land', label: '', waterY: this.waterY, waveScale: 0, flowX: 0, flowZ: 0 };
    }
    if (x > 4134.0 && z < -1035.0 && ((x - 3602.0) * 0.641 + (z + 2272.0) * 0.767) > 20.0) {
      return { inWater: true, id: 'north_dublin_bay', type: 'sea', label: 'DUBLIN BAY', waterY: 2.40, waveScale: 1.0, flowX: 0.22, flowZ: 0.08 };
    }
    for (let i = 0; i < this.waterZones.length; i++) {
      const w = this.waterZones[i];
      const a = w.aabb;
      if (x < a[0] || x > a[1] || z < a[2] || z > a[3]) continue;
      if (pointInPoly2D(x, z, w.poly)) {
        const info = this._resolveZoneInfo(w, x);
        return { inWater: true, id: w.id, ...info };
      }
    }
    return { inWater: false, type: 'land', label: '', waterY: this.waterY, waveScale: 0, flowX: 0, flowZ: 0 };
  }

  /** Nearest water body within maxDist for spatial water ambience (ocean surf, river murmur, canal lap). */
  getNearestWaterInfo(x, z, maxDist = 140) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < this.waterZones.length; i++) {
      const w = this.waterZones[i];
      const a = w.aabb;
      const dx = x < a[0] ? a[0] - x : (x > a[1] ? x - a[1] : 0);
      const dz = z < a[2] ? a[2] - z : (z > a[3] ? z - a[3] : 0);
      const d = Math.hypot(dx, dz);
      if (d > bestD) continue;
      if (d === 0 && !pointInPoly2D(x, z, w.poly)) {
        // Inside AABB but outside polygon: compute conservative edge distance
        let md2 = bestD * bestD;
        const poly = w.poly;
        for (let k = 0; k < poly.length; k++) {
          const p0 = poly[k];
          const p1 = poly[(k + 1) % poly.length];
          const [qx, qz] = closestPointOnSeg2D(x, z, p0[0], p0[1], p1[0], p1[1]);
          const dd2 = (x - qx) ** 2 + (z - qz) ** 2;
          if (dd2 < md2) md2 = dd2;
        }
        const ed = Math.sqrt(md2);
        if (ed < bestD) {
          bestD = ed;
          best = { dist: ed, ...this._resolveZoneInfo(w, x) };
        }
      } else if (d < bestD) {
        bestD = d;
        best = { dist: d, ...this._resolveZoneInfo(w, x) };
      }
    }
    return best;
  }

  /** True ONLY when (x,z) is open water and NOT supported by a bridge deck or Bull Island! */
  isOnWaterNotBridge(x, z) {
    if (this.getBridgeInfo(x, z, 1.15)) return false;
    return this.isInRawWater(x, z);
  }

  /** Ground/bridge/Bull Island/water elevation at (x,z) (bridges always lift actors safely over water!). */
  getSurfaceY(x, z, allowWaterDrop = true) {
    const brY = this.getBridgeDeckY(x, z);
    if (brY !== null) return brY;
    if (x > 3750.0 && z < -450.0) {
      const bullY = bullIslandSurfaceY(x, z);
      if (bullY !== null) return bullY;
    }
    if (allowWaterDrop && this.isInRawWater(x, z)) return this.waterY;
    return this.groundY;
  }

  /** Highest walkable/landable surface at (x,z) <= maxY (includes bridges & flat rooftops; Aviva pitch stays open!). */
  getLandingSurfaceY(x, z, radius = 0.6, currentY = 999) {
    let bestY = this.getSurfaceY(x, z, false);
    const inAviva = isInsideAvivaPitch(x, z);
    this._forNearbyBuildings(x, z, radius, (b) => {
      if (inAviva && b.isAvivaBowl) return;
      if (b.topY <= currentY + 1.4 && b.topY > bestY) {
        if (pointInPoly2D(x, z, b.poly)) bestY = b.topY;
      }
    });
    return bestY;
  }

  /** Smooth 2D circle-vs-polygon horizontal collision against ALL buildings covering actor height. */
  resolveBuildingCollision(pos, radius, actorBottomY, actorTopY) {
    let hitAny = false;
    const inAviva = isInsideAvivaPitch(pos.x, pos.z);
    for (let pass = 0; pass < 2; pass++) {
      let pushed = false;
      this._forNearbyBuildings(pos.x, pos.z, radius + 0.25, (b) => {
        if (inAviva && b.isAvivaBowl) return;
        // Above roof? Allow flying/walking cleanly over the rooftop!
        if (actorBottomY >= b.topY - 0.35) return;
        // Completely below overhead bridge/structure?
        if (actorTopY <= this.groundY - 1.0) return;

        const poly = b.poly;
        const n = poly.length;
        const inside = pointInPoly2D(pos.x, pos.z, poly);

        let bestDistSq = Infinity;
        let bestCx = pos.x, bestCz = pos.z;
        for (let i = 0; i < n; i++) {
          const a = poly[i];
          const c = poly[(i + 1) % n];
          const [qx, qz] = closestPointOnSeg2D(pos.x, pos.z, a[0], a[1], c[0], c[1]);
          const dx = pos.x - qx, dz = pos.z - qz;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestDistSq) {
            bestDistSq = d2;
            bestCx = qx;
            bestCz = qz;
          }
        }

        if (inside) {
          const dist = Math.sqrt(bestDistSq) || 1e-4;
          const nx = (bestCx - pos.x) / dist;
          const nz = (bestCz - pos.z) / dist;
          pos.x = bestCx + nx * (radius + 0.05);
          pos.z = bestCz + nz * (radius + 0.05);
          pushed = true;
          hitAny = true;
        } else if (bestDistSq < radius * radius) {
          const dist = Math.sqrt(bestDistSq) || 1e-4;
          const nx = (pos.x - bestCx) / dist;
          const nz = (pos.z - bestCz) / dist;
          const push = radius - dist + 0.02;
          pos.x += nx * push;
          pos.z += nz * push;
          pushed = true;
          hitAny = true;
        }
      });
      if (!pushed) break;
    }
    return hitAny;
  }

  /** Keep pedestrians inside bridge guardrails while crossing bridges over water. */
  clampBridgeParapet(pos, prevPos, radius = 0.6) {
    const prevBr = this.getBridgeInfo(prevPos.x, prevPos.z, 0.25);
    if (!prevBr) return;
    const br = prevBr.br;
    const rx = pos.x - br.p0[0];
    const rz = pos.z - br.p0[1];
    const along = rx * br.ux + rz * br.uz;
    const t = along / br.len;
    if (t > 0.04 && t < 0.96) {
      const lat = rx * br.nx + rz * br.nz;
      const limit = Math.max(1.2, br.halfW - radius);
      if (Math.abs(lat) > limit) {
        const clampedLat = Math.sign(lat) * limit;
        pos.x = br.p0[0] + br.ux * along + br.nx * clampedLat;
        pos.z = br.p0[1] + br.uz * along + br.nz * clampedLat;
      }
    }
  }

  /** True if point (x,y,z) is inside any solid building volume (padded by margin). */
  isPointInsideBuilding(x, y, z, margin = 0.85) {
    let blocked = false;
    this._forNearbyBuildings(x, z, margin, (b) => {
      if (y >= b.topY + margin * 0.5) return;
      if (pointInPoly2D(x, z, b.poly)) {
        blocked = true;
        return true;
      }
      if (margin > 0.05) {
        const poly = b.poly;
        const m2 = margin * margin;
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], c = poly[(i + 1) % poly.length];
          const [qx, qz] = closestPointOnSeg2D(x, z, a[0], a[1], c[0], c[1]);
          const dx = x - qx, dz = z - qz;
          if (dx * dx + dz * dz < m2) {
            blocked = true;
            return true;
          }
        }
      }
    });
    return blocked;
  }

  /** Spring-arm ray march from anchor to desired camera position so camera NEVER clips into buildings or ground! */
  resolveCameraPosition(anchor, desired, outVec) {
    const dx = desired.x - anchor.x;
    const dy = desired.y - anchor.y;
    const dz = desired.z - anchor.z;
    const totalDist = Math.hypot(dx, dy, dz);
    if (totalDist < 0.2) {
      outVec.copy(desired);
      return 1.0;
    }

    const steps = Math.max(8, Math.min(24, Math.ceil(totalDist / 2.2)));
    let safeT = 1.0;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const sx = anchor.x + dx * t;
      const sy = anchor.y + dy * t;
      const sz = anchor.z + dz * t;
      if (this.isPointInsideBuilding(sx, sy, sz, 0.95)) {
        safeT = Math.max(0.14, (s - 1) / steps - (1.1 / totalDist));
        break;
      }
    }

    outVec.set(
      anchor.x + dx * safeT,
      anchor.y + dy * safeT,
      anchor.z + dz * safeT
    );

    // Keep camera strictly above sidewalks/bridges/water and outside rooftops
    const minFloorY = this.getSurfaceY(outVec.x, outVec.z, false) + 0.65;
    if (outVec.y < minFloorY) outVec.y = minFloorY;
    return safeT;
  }
}
