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

export class DublinPhysicsWorld {
  constructor(walkData) {
    this.walkData = walkData;
    this.groundY = (walkData.ground_y || 4.68) + 0.14;
    this.waterY = walkData.water_y || 2.40;
    this.bridges = walkData.bridges || [];
    this.waterZones = walkData.water_zones || [];

    // Decode compact building colliders into fast AABB + polygon structs & spatial hash grid
    // Format from walk_data.json: buildings = [[x0, x1, z0, z1, topY, [x,z,x,z,...]], ...]
    this.buildings = [];
    this.grid = new Map();
    this._queryStamp = 1;

    const rawB = walkData.buildings || [];
    for (let i = 0; i < rawB.length; i++) {
      const r = rawB[i];
      const flat = r[5];
      const poly = [];
      for (let k = 0; k < flat.length; k += 2) poly.push([flat[k], flat[k + 1]]);
      const b = {
        x0: r[0], x1: r[1], z0: r[2], z1: r[3],
        topY: r[4],
        poly,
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

    // Precompute bridge unit vectors & lengths
    this._bridgeMeta = this.bridges.map((br) => {
      const dx = br.p1[0] - br.p0[0];
      const dz = br.p1[1] - br.p0[1];
      const len = Math.hypot(dx, dz) || 1;
      return {
        ...br,
        dx, dz, len,
        ux: dx / len, uz: dz / len,
        nx: -dz / len, nz: dx / len,
        halfW: (br.width || 12.0) * 0.5,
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
  getBridgeInfo(x, z, extraWidth = 0.45) {
    let best = null;
    for (let i = 0; i < this._bridgeMeta.length; i++) {
      const br = this._bridgeMeta[i];
      const rx = x - br.p0[0];
      const rz = z - br.p0[1];
      const along = rx * br.ux + rz * br.uz;
      const t = along / br.len;
      if (t < -0.05 || t > 1.05) continue;
      const lat = rx * br.nx + rz * br.nz;
      if (Math.abs(lat) <= br.halfW + extraWidth) {
        const tc = Math.max(0, Math.min(1, t));
        const arch = 4.0 * tc * (1.0 - tc);
        const deckY = br.y0 + arch * (br.yCrest - br.y0);
        if (!best || deckY > best.deckY) {
          best = { br, t: tc, lat, deckY, halfW: br.halfW };
        }
      }
    }
    return best;
  }

  getBridgeDeckY(x, z) {
    const info = this.getBridgeInfo(x, z, 0.45);
    return info ? info.deckY : null;
  }

  isInRawWater(x, z) {
    for (let i = 0; i < this.waterZones.length; i++) {
      const w = this.waterZones[i];
      const a = w.aabb;
      if (x < a[0] || x > a[1] || z < a[2] || z > a[3]) continue;
      if (pointInPoly2D(x, z, w.poly)) return true;
    }
    return false;
  }

  /** True ONLY when (x,z) is open water and NOT supported by a bridge deck! */
  isOnWaterNotBridge(x, z) {
    if (this.getBridgeInfo(x, z, 0.85)) return false;
    return this.isInRawWater(x, z);
  }

  /** Ground/bridge/water elevation at (x,z) (bridges always lift actors safely over water!). */
  getSurfaceY(x, z, allowWaterDrop = true) {
    const brY = this.getBridgeDeckY(x, z);
    if (brY !== null) return brY;
    if (allowWaterDrop && this.isInRawWater(x, z)) return this.waterY;
    return this.groundY;
  }

  /** Highest walkable/landable surface at (x,z) <= maxY (includes bridges & flat rooftops!). */
  getLandingSurfaceY(x, z, radius = 0.6, currentY = 999) {
    let bestY = this.getSurfaceY(x, z, false);
    this._forNearbyBuildings(x, z, radius, (b) => {
      if (b.topY <= currentY + 1.4 && b.topY > bestY) {
        if (pointInPoly2D(x, z, b.poly)) bestY = b.topY;
      }
    });
    return bestY;
  }

  /** Smooth 2D circle-vs-polygon horizontal collision against ALL buildings covering actor height. */
  resolveBuildingCollision(pos, radius, actorBottomY, actorTopY) {
    let hitAny = false;
    for (let pass = 0; pass < 2; pass++) {
      let pushed = false;
      this._forNearbyBuildings(pos.x, pos.z, radius + 0.25, (b) => {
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
