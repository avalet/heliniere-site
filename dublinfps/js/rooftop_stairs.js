// Walkable Exterior Rooftop Staircases for Dublin 4 Buildings (v16)
// Built strictly from measured walk_data.json building AABBs & heights so every staircase hugs
// an open street wall at ground level and lands cleanly on the exact flat rooftop (topY)!
// Features galvanized steel stringers, individual treads, mid-landings, handrails, H-columns,
// mesh access bridge, and NVG-04 emerald-jade / amber industrial bulkhead lights.
import * as THREE from 'three';

const STAIR_SPECS = [
  {
    // 1. Barrow St / Google East Office — right beside spawn, wide 13.6m corridor!
    id: 'barrow_google_east',
    label: 'Barrow St East Rooftop',
    wallFace: 'west', // stair hugs x0 = -14.3 facing west onto Barrow St
    xAttach: -14.3,
    zStart: 14.0,
    width: 2.5,
    flightLen: 11.2,
    levels: 3, // 3 switchback flights from 4.82 -> 27.6 (22.78m rise)
    roof: { x0: -14.3, x1: 60.8, z0: -19.3, z1: 72.2, topY: 27.6 },
    lightColor: 0x6be0a8,
  },
  {
    // 2. Barrow St West Low Annex — super fast 6.2m tactical climb for instant rooftop overwatch!
    id: 'barrow_west_annex',
    label: 'Gordon Annex Terrace',
    wallFace: 'south', // hugs z1 = 79.9 facing south
    zAttach: 79.9,
    xStart: -86.0,
    width: 2.4,
    flightLen: 11.5,
    levels: 1,
    roof: { x0: -90.9, x1: -63.9, z0: 57.4, z1: 79.9, topY: 11.0 },
    lightColor: 0xf59e0b,
  },
  {
    // 3. South Lotts Courtyard Office — overlooks the plaza!
    id: 'south_lotts_west',
    label: 'South Lotts Roof',
    wallFace: 'west',
    xAttach: 50.0,
    zStart: 46.5,
    width: 2.4,
    flightLen: 10.6,
    levels: 2,
    roof: { x0: 50.0, x1: 81.8, z0: 42.4, z1: 74.5, topY: 14.2 },
    lightColor: 0x6be0a8,
  },
  {
    // 4. Grand Canal Dock Overlook Building
    id: 'gcd_overlook',
    label: 'Canal Dock Overlook',
    wallFace: 'west',
    xAttach: 57.0,
    zStart: 1.5,
    width: 2.3,
    flightLen: 10.8,
    levels: 1,
    roof: { x0: 57.0, x1: 71.3, z0: -0.9, z1: 15.9, topY: 11.0 },
    lightColor: 0xf59e0b,
  },
  {
    // 5. Ringsend / South Lotts East Roof
    id: 'ringsend_approach_east',
    label: 'Ringsend Approach Roof',
    wallFace: 'south',
    zAttach: 107.4,
    xStart: 109.0,
    width: 2.4,
    flightLen: 10.8,
    levels: 2,
    roof: { x0: 105.3, x1: 133.0, z0: 88.6, z1: 107.4, topY: 14.2 },
    lightColor: 0x6be0a8,
  },
];

export class RooftopStairManager {
  constructor(scene, groundY = 4.68) {
    this.scene = scene;
    this.groundY = groundY + 0.14;
    this.group = new THREE.Group();
    this.group.name = 'Dublin4RooftopStaircases';
    this.scene.add(this.group);

    this.ramps = [];   // { x0, x1, z0, z1, axis:'x'|'z', y0, y1, dir:1|-1 }
    this.decks = [];   // { x0, x1, z0, z1, y, clamp: boolean }
    this.roofs = [];   // { x0, x1, z0, z1, topY }
    this.beaconMats = [];

    this._buildAll();
  }

  _buildAll() {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.44, metalness: 0.80 });
    const treadMat = new THREE.MeshStandardMaterial({ color: 0x39424d, roughness: 0.62, metalness: 0.58 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x525d69, roughness: 0.36, metalness: 0.86 });
    const safetyMat = new THREE.MeshStandardMaterial({ color: 0xd9a032, roughness: 0.42, metalness: 0.38 });
    const landingPad = 2.6;

    for (const sp of STAIR_SPECS) {
      const totalRise = sp.roof.topY - this.groundY;
      const levelRise = totalRise / sp.levels;
      const isWest = sp.wallFace === 'west'; // runs along +Z / -Z, offset in -X from xAttach
      const bulbMat = new THREE.MeshBasicMaterial({ color: sp.lightColor });
      this.beaconMats.push(bulbMat);

      const g = new THREE.Group();
      this.group.add(g);

      // Register flat rooftop itself so player walks seamlessly onto the entire roof!
      this.roofs.push(sp.roof);

      const colHeights = new Map();
      const addCol = (cx, cz, topY) => {
        const key = `${Math.round(cx * 2)},${Math.round(cz * 2)}`;
        if ((colHeights.get(key) || 0) >= topY) return;
        colHeights.set(key, topY);
      };

      for (let lv = 0; lv < sp.levels; lv++) {
        const y0 = this.groundY + lv * levelRise;
        const y1 = this.groundY + (lv + 1) * levelRise;
        const forward = lv % 2 === 0; // switchback zigzag!

        if (isWest) {
          const xOuter = sp.xAttach - sp.width - 0.15;
          const xInner = sp.xAttach - 0.15;
          const xMid = (xOuter + xInner) * 0.5;
          const zA = sp.zStart;
          const zB = sp.zStart + sp.flightLen;
          const zStartL = forward ? zA : zB;
          const zEndL = forward ? zB : zA;

          // Flight deck + angled steel stringers + individual steps
          const slopeLen = Math.hypot(sp.flightLen, levelRise);
          const pitch = Math.atan2(levelRise, sp.flightLen) * (forward ? -1 : 1);
          const ramp = new THREE.Mesh(new THREE.BoxGeometry(sp.width, 0.18, slopeLen), treadMat);
          ramp.position.set(xMid, (y0 + y1) * 0.5 - 0.08, (zA + zB) * 0.5);
          ramp.rotation.x = pitch;
          ramp.castShadow = true; ramp.receiveShadow = true;
          g.add(ramp);

          // Individual steel steps for photoreal silhouette
          const nSteps = Math.max(8, Math.round(levelRise / 0.24));
          for (let s = 0; s < nSteps; s++) {
            const f = (s + 0.5) / nSteps;
            const sy = y0 + f * levelRise;
            const sz = zStartL + (zEndL - zStartL) * f;
            const step = new THREE.Mesh(new THREE.BoxGeometry(sp.width - 0.1, 0.08, 0.34), treadMat);
            step.position.set(xMid, sy - 0.04, sz);
            g.add(step);
          }

          // Stringers + outer handrail + yellow top safety bar
          for (const sx of [xOuter + 0.08, xInner - 0.08]) {
            const str = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, slopeLen), steelMat);
            str.position.set(sx, (y0 + y1) * 0.5 - 0.10, (zA + zB) * 0.5);
            str.rotation.x = pitch;
            g.add(str);
          }
          const outerRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, slopeLen), lv === 0 ? safetyMat : railMat);
          outerRail.position.set(xOuter + 0.06, (y0 + y1) * 0.5 + 1.02, (zA + zB) * 0.5);
          outerRail.rotation.x = pitch;
          g.add(outerRail);

          // Register walkable ramp surface
          this.ramps.push({
            x0: xOuter - 0.35, x1: xInner + 0.35,
            z0: zA, z1: zB,
            axis: 'z',
            y0, y1,
            forward,
          });

          // Mid-landing or rooftop bridge landing at zEndL
          const landZ0 = forward ? zB : (zA - landingPad);
          const landZ1 = forward ? (zB + landingPad) : zA;
          const landMesh = new THREE.Mesh(new THREE.BoxGeometry(sp.width + 0.25, 0.24, landingPad), treadMat);
          landMesh.position.set(xMid, y1 - 0.12, (landZ0 + landZ1) * 0.5);
          landMesh.castShadow = true; landMesh.receiveShadow = true;
          g.add(landMesh);

          // Landing outer safety rails
          const lRailEnd = new THREE.Mesh(new THREE.BoxGeometry(sp.width + 0.2, 0.08, 0.08), railMat);
          lRailEnd.position.set(xMid, y1 + 1.02, forward ? landZ1 - 0.05 : landZ0 + 0.05);
          g.add(lRailEnd);

          // Industrial overhead bulkhead light (strictly above eye-level!)
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.45), bulbMat);
          lamp.position.set(xOuter + 0.10, y1 + 2.95, (landZ0 + landZ1) * 0.5);
          g.add(lamp);

          this.decks.push({ x0: xOuter - 0.35, x1: xInner + 0.5, z0: landZ0 - 0.2, z1: landZ1 + 0.2, y: y1 });

          // Support columns
          addCol(xOuter + 0.1, landZ0 + 0.2, y1);
          addCol(xOuter + 0.1, landZ1 - 0.2, y1);

          // Top level: bridge straight EAST onto the building roof!
          if (lv === sp.levels - 1) {
            const brW = 2.6;
            const br = new THREE.Mesh(new THREE.BoxGeometry(brW, 0.24, landingPad), safetyMat);
            br.position.set(sp.xAttach + 0.5, y1 - 0.08, (landZ0 + landZ1) * 0.5);
            g.add(br);
            this.decks.push({ x0: xInner - 0.5, x1: sp.xAttach + 2.5, z0: landZ0 - 0.2, z1: landZ1 + 0.2, y: y1 });
          }

          // Sleek overhead entry beacon strip (high above eye-level so view stays 100% open!)
          if (lv === 0) {
            const beacon = new THREE.Mesh(new THREE.BoxGeometry(sp.width, 0.10, 0.12), bulbMat);
            beacon.position.set(xMid, y0 + 3.45, zStartL);
            g.add(beacon);
          }
        } else {
          // SOUTH wall-face stair (runs along +X / -X, offset in +Z from zAttach)
          const zInner = sp.zAttach + 0.15;
          const zOuter = sp.zAttach + sp.width + 0.15;
          const zMid = (zInner + zOuter) * 0.5;
          const xA = sp.xStart;
          const xB = sp.xStart + sp.flightLen;
          const xStartL = forward ? xA : xB;
          const xEndL = forward ? xB : xA;

          const slopeLen = Math.hypot(sp.flightLen, levelRise);
          const pitch = Math.atan2(levelRise, sp.flightLen) * (forward ? 1 : -1);
          const ramp = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.18, sp.width), treadMat);
          ramp.position.set((xA + xB) * 0.5, (y0 + y1) * 0.5 - 0.08, zMid);
          ramp.rotation.z = pitch;
          ramp.castShadow = true; ramp.receiveShadow = true;
          g.add(ramp);

          const nSteps = Math.max(8, Math.round(levelRise / 0.24));
          for (let s = 0; s < nSteps; s++) {
            const f = (s + 0.5) / nSteps;
            const sy = y0 + f * levelRise;
            const sx = xStartL + (xEndL - xStartL) * f;
            const step = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, sp.width - 0.1), treadMat);
            step.position.set(sx, sy - 0.04, zMid);
            g.add(step);
          }

          for (const sz of [zInner + 0.08, zOuter - 0.08]) {
            const str = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.36, 0.14), steelMat);
            str.position.set((xA + xB) * 0.5, (y0 + y1) * 0.5 - 0.10, sz);
            str.rotation.z = pitch;
            g.add(str);
          }
          const outerRail = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.08, 0.08), lv === 0 ? safetyMat : railMat);
          outerRail.position.set((xA + xB) * 0.5, (y0 + y1) * 0.5 + 1.02, zOuter - 0.06);
          outerRail.rotation.z = pitch;
          g.add(outerRail);

          this.ramps.push({
            x0: xA, x1: xB,
            z0: zInner - 0.35, z1: zOuter + 0.35,
            axis: 'x',
            y0, y1,
            forward,
          });

          const landX0 = forward ? xB : (xA - landingPad);
          const landX1 = forward ? (xB + landingPad) : xA;
          const landMesh = new THREE.Mesh(new THREE.BoxGeometry(landingPad, 0.24, sp.width + 0.25), treadMat);
          landMesh.position.set((landX0 + landX1) * 0.5, y1 - 0.12, zMid);
          landMesh.castShadow = true; landMesh.receiveShadow = true;
          g.add(landMesh);

          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.14), bulbMat);
          lamp.position.set((landX0 + landX1) * 0.5, y1 + 2.95, zOuter - 0.10);
          g.add(lamp);

          this.decks.push({ x0: landX0 - 0.2, x1: landX1 + 0.2, z0: zInner - 0.5, z1: zOuter + 0.35, y: y1 });
          addCol(landX0 + 0.2, zOuter - 0.1, y1);
          addCol(landX1 - 0.2, zOuter - 0.1, y1);

          if (lv === sp.levels - 1) {
            const br = new THREE.Mesh(new THREE.BoxGeometry(landingPad, 0.24, 2.6), safetyMat);
            br.position.set((landX0 + landX1) * 0.5, y1 - 0.08, sp.zAttach - 0.5);
            g.add(br);
            this.decks.push({ x0: landX0 - 0.2, x1: landX1 + 0.2, z0: sp.zAttach - 2.5, z1: zInner + 0.5, y: y1 });
          }

          if (lv === 0) {
            const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, sp.width), bulbMat);
            beacon.position.set(xStartL, y0 + 3.45, zMid);
            g.add(beacon);
          }
        }
      }

      // Ground-anchored H-columns under each landing
      for (const [key, topY] of colHeights.entries()) {
        const [rx, rz] = key.split(',').map(Number);
        const h = topY - this.groundY + 0.4;
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, h, 0.22), steelMat);
        col.position.set(rx * 0.5, this.groundY + h * 0.5 - 0.2, rz * 0.5);
        col.castShadow = true;
        g.add(col);
      }
    }
  }

  /**
   * Returns exact walkable elevation on any exterior staircase flight, landing, or connected rooftop.
   * Honors currentY so walking UNDER an upper switchback flight stays cleanly on the street!
   */
  getWalkableY(wx, wz, currentY = this.groundY) {
    let best = null;
    const stepUpTol = 1.65;

    for (let i = 0; i < this.decks.length; i++) {
      const d = this.decks[i];
      if (wx >= d.x0 && wx <= d.x1 && wz >= d.z0 && wz <= d.z1) {
        if (d.y <= currentY + stepUpTol && (best === null || d.y > best)) best = d.y;
      }
    }
    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (wx >= r.x0 && wx <= r.x1 && wz >= r.z0 && wz <= r.z1) {
        let t = r.axis === 'z'
          ? (wz - r.z0) / Math.max(0.1, r.z1 - r.z0)
          : (wx - r.x0) / Math.max(0.1, r.x1 - r.x0);
        if (!r.forward) t = 1.0 - t;
        const ry = r.y0 + Math.max(0, Math.min(1, t)) * (r.y1 - r.y0);
        if (ry <= currentY + stepUpTol && (best === null || ry > best)) best = ry;
      }
    }
    for (let i = 0; i < this.roofs.length; i++) {
      const rf = this.roofs[i];
      if (wx >= rf.x0 && wx <= rf.x1 && wz >= rf.z0 && wz <= rf.z1) {
        if (currentY >= rf.topY - 2.2 && (best === null || rf.topY > best)) best = rf.topY;
      }
    }
    return best;
  }

  /** Fast teleport coordinate helper for QA verification. */
  getStairEntryTarget(idx = 0) {
    const sp = STAIR_SPECS[idx] || STAIR_SPECS[0];
    if (sp.wallFace === 'west') {
      return { x: sp.xAttach - sp.width * 0.5 - 0.15, z: sp.zStart - 3.6, y: this.groundY, yaw: Math.PI };
    }
    return { x: sp.xStart - 3.6, z: sp.zAttach + sp.width * 0.5 + 0.15, y: this.groundY, yaw: -Math.PI * 0.5 };
  }

  getRoofTeleportTarget(idx = 0) {
    const sp = STAIR_SPECS[idx] || STAIR_SPECS[0];
    return {
      x: (sp.roof.x0 + sp.roof.x1) * 0.5,
      z: (sp.roof.z0 + sp.roof.z1) * 0.5,
      y: sp.roof.topY + 0.05,
      yaw: 0.4,
    };
  }
}
