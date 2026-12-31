// Spatial heightmap + exact IGN polygon physics for Villiers-Charlemagne 3D
// Samples bilinear IGN RGE ALTI elevations from data/terrain_height.json (Three.js XZ: x=east, z=-north)

const GRID_CELL = 55.0;

function pointInPoly2D(x, z, flat) {
  let inside = false;
  const n = flat.length >> 1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = flat[i * 2], zi = flat[i * 2 + 1];
    const xj = flat[j * 2], zj = flat[j * 2 + 1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) + 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function pointInPairs(x, z, pairs) {
  let inside = false;
  for (let i = 0, j = pairs.length - 1; i < pairs.length; j = i++) {
    const xi = pairs[i][0], zi = pairs[i][1];
    const xj = pairs[j][0], zj = pairs[j][1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) + 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

export class VilliersPhysics {
  constructor(walkData, dem) {
    this.walkData = walkData;
    this.dem = dem;
    this.waterZones = walkData.water_zones || [];
    this.grid = new Map();
    this._indexBuildings(walkData.buildings || []);
  }

  _indexBuildings(blds) {
    for (let i = 0; i < blds.length; i++) {
      const b = blds[i]; // [x0, x1, z0, z1, h, flatXZ]
      const cx0 = Math.floor(b[0] / GRID_CELL);
      const cx1 = Math.floor(b[1] / GRID_CELL);
      const cz0 = Math.floor(b[2] / GRID_CELL);
      const cz1 = Math.floor(b[3] / GRID_CELL);
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const k = `${cx},${cz}`;
          let arr = this.grid.get(k);
          if (!arr) { arr = []; this.grid.set(k, arr); }
          arr.push(b);
        }
      }
    }
  }

  /** Bilinear IGN RGE ALTI terrain elevation at Three.js (x=east, z=-north). */
  getTerrainY(x, z) {
    const d = this.dem;
    if (!d) return this.walkData.ground_y || 10.0;
    const north = -z;
    const u = Math.max(0, Math.min(1, (x - d.east_min) / (d.east_max - d.east_min))) * (d.nx - 1);
    const v = Math.max(0, Math.min(1, (north - d.north_min) / (d.north_max - d.north_min))) * (d.nz - 1);
    const i0 = Math.min(d.nx - 2, Math.floor(u));
    const j0 = Math.min(d.nz - 2, Math.floor(v));
    const fu = u - i0;
    const fv = v - j0;
    const H = d.heights_y;
    return (H[j0][i0] * (1 - fu) + H[j0][i0 + 1] * fu) * (1 - fv) +
           (H[j0 + 1][i0] * (1 - fu) + H[j0 + 1][i0 + 1] * fu) * fv;
  }

  getWaterAt(x, z) {
    for (let i = 0; i < this.waterZones.length; i++) {
      const w = this.waterZones[i];
      const a = w.aabb;
      if (x >= a[0] && x <= a[1] && z >= a[2] && z <= a[3]) {
        if (pointInPairs(x, z, w.poly)) return w;
      }
    }
    return null;
  }

  getSurfaceY(x, z, includeWater = false) {
    const ty = this.getTerrainY(x, z);
    if (includeWater) {
      const w = this.getWaterAt(x, z);
      if (w && w.water_y > ty) return w.water_y;
    }
    return ty;
  }

  resolveBuildingCollision(pos, radius = 1.6) {
    const cx = Math.floor(pos.x / GRID_CELL);
    const cz = Math.floor(pos.z / GRID_CELL);
    const list = this.grid.get(`${cx},${cz}`);
    if (!list) return false;
    let hit = false;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (pos.x + radius < b[0] || pos.x - radius > b[1] || pos.z + radius < b[2] || pos.z - radius > b[3]) continue;
      if (pos.y > this.getTerrainY(pos.x, pos.z) + b[4] + 2.5) continue;
      const flat = b[5];
      if (pointInPoly2D(pos.x, pos.z, flat)) {
        // Push radially away from building AABB center
        const mx = (b[0] + b[1]) * 0.5;
        const mz = (b[2] + b[3]) * 0.5;
        let dx = pos.x - mx, dz = pos.z - mz;
        const L = Math.hypot(dx, dz) || 1;
        dx /= L; dz /= L;
        pos.x += dx * (radius + 0.8);
        pos.z += dz * (radius + 0.8);
        hit = true;
      }
    }
    return hit;
  }
}
