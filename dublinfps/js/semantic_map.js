// Dublin 3D v23 — Hidden Internal 6-Class Semantic Layout Map (NEVER displayed in UI!)
// Classes encoded in 8-bit grayscale PNG (dublin_semantic_map.png):
//   0 = Water / Outside
//   1 = Car / Bus + Bike Area (roads)
//   2 = Bike-Only Area (segregated cycleways)
//   3 = Pedestrian Area (footpaths, plazas, boardwalks, pedestrianised streets)
//   4 = Buildings (strict no-walk)
//   5 = Parks (pedestrian + bikes)
//   6 = Parking Lots / Industrial Yards / Other

export const SEM = {
  WATER: 0,
  ROAD: 1,
  BIKE_ONLY: 2,
  PEDESTRIAN: 3,
  BUILDING: 4,
  PARK: 5,
  PARKING: 6,
};

export class DublinSemanticMap {
  constructor() {
    this.ready = false;
    this.data = null;
    this.w = 0;
    this.h = 0;
    this.xMin = -2260;
    this.zMin = -3040;
    this.res = 2.0;
  }

  async load(meta) {
    if (!meta || !meta.url) return false;
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = meta.url;
      });
      this.w = meta.w || img.naturalWidth;
      this.h = meta.h || img.naturalHeight;
      this.xMin = meta.x_min ?? -2260;
      this.zMin = meta.z_min ?? -3040;
      this.res = meta.res ?? 2.0;

      // Read grayscale class codes on an offscreen hidden canvas, then release canvas immediately!
      const c = document.createElement('canvas');
      c.width = this.w;
      c.height = this.h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, this.w, this.h);
      const rgba = ctx.getImageData(0, 0, this.w, this.h).data;
      const out = new Uint8Array(this.w * this.h);
      for (let i = 0; i < out.length; i++) out[i] = rgba[i * 4];
      this.data = out;
      c.width = 0;
      c.height = 0;
      this.ready = true;
      return true;
    } catch (err) {
      console.warn('Semantic map load warning:', err);
      return false;
    }
  }

  getClass(x, z) {
    if (!this.ready) return SEM.PEDESTRIAN;
    const px = Math.round((x - this.xMin) / this.res);
    const pz = Math.round((z - this.zMin) / this.res);
    if (px < 0 || px >= this.w || pz < 0 || pz >= this.h) return SEM.WATER;
    return this.data[pz * this.w + px];
  }

  isPedestrianAllowed(x, z) {
    const c = this.getClass(x, z);
    return c === SEM.PEDESTRIAN || c === SEM.PARK || c === SEM.PARKING;
  }

  isBikeAllowed(x, z) {
    const c = this.getClass(x, z);
    return c === SEM.BIKE_ONLY || c === SEM.PARK || c === SEM.ROAD;
  }

  isVehicleAllowed(x, z) {
    return this.getClass(x, z) === SEM.ROAD;
  }

  /** Tiny perpendicular kerb nudge so pedestrians NEVER wander onto car/bus/bike lanes! */
  nudgeToPedestrian(x, z, tx, tz, out) {
    if (this.isPedestrianAllowed(x, z)) {
      out.x = x; out.z = z; return true;
    }
    const nx = tz, nz = -tx;
    for (const off of [2.0, -2.0, 4.0, -4.0, 6.0, -6.0]) {
      const cx = x + nx * off;
      const cz = z + nz * off;
      if (this.isPedestrianAllowed(cx, cz)) {
        out.x = cx; out.z = cz; return true;
      }
    }
    out.x = x; out.z = z; return false;
  }
}
