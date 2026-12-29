/* Domaine — Building Auto-Merge & Corner Solder System (v21)
 * Detects adjacent inline wings, 90° L-junction corners, and corner-tucked turrets
 * so neighboring buildings fuse seamlessly with zero overlapping roofs or double quoins.
 */

export const MERGEABLE_KINDS = new Set(["chateau_wing", "house", "grange", "preau", "wall", "balustrade"]);

function normAngle(a) {
  let r = a % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r;
}

function getDims(def) {
  const p = def?.params || {};
  return {
    w: Number(p.w) || (def?.footprint?.w || 6),
    d: Number(p.d) || (def?.footprint?.d || 4),
    h: Number(p.h) || 5,
    rad: Number(p.rad) || 0,
  };
}

function toLocal(px, pz, cx, cz, rot) {
  const dx = px - cx;
  const dz = pz - cz;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  // Local +X = (c, -s), Local +Z = (s, c) matching Three.js rotation.y = rot
  return {
    x: dx * c - dz * s,
    z: dx * s + dz * c,
  };
}

function mergeSigOf(flags) {
  if (!flags) return "none";
  return `${flags.left ? 1 : 0}${flags.right ? 1 : 0}${flags.front ? 1 : 0}${flags.back ? 1 : 0}:${(flags.skipCorners || []).sort().join(",")}`;
}

export function computeAllBuildingMerges(placed, getDef, autoMergeGlobal = true) {
  const flagsMap = new Map(); // uid -> { left, right, front, back, skipCorners: [], sig }
  const connectors = []; // L-corner solder descriptors

  if (!autoMergeGlobal) {
    for (const p of placed) {
      flagsMap.set(p.uid, { left: false, right: false, front: false, back: false, skipCorners: [], sig: "none" });
    }
    return { flagsMap, connectors };
  }

  const buildings = [];
  const turrets = [];
  for (const entry of placed) {
    const def = getDef(entry.id);
    if (!def) continue;
    if (MERGEABLE_KINDS.has(def.kind) && entry.mergeEnabled !== false) {
      const dims = getDims(def);
      buildings.push({ entry, def, dims });
      flagsMap.set(entry.uid, { left: false, right: false, front: false, back: false, skipCorners: [], sig: "none" });
    } else if (def.kind === "turret") {
      turrets.push({ entry, def, dims: getDims(def) });
    }
  }

  const seenCorners = new Set();

  for (let i = 0; i < buildings.length; i++) {
    const A = buildings[i];
    const rA = normAngle(A.entry.rot || 0);
    const isWallA = A.def.kind === "wall" || A.def.kind === "balustrade";

    for (let j = i + 1; j < buildings.length; j++) {
      const B = buildings[j];
      const rB = normAngle(B.entry.rot || 0);
      const isWallB = B.def.kind === "wall" || B.def.kind === "balustrade";
      if (isWallA !== isWallB) continue;

      const dRot = Math.abs(Math.sin(rA - rB));
      const locB = toLocal(B.entry.x, B.entry.z, A.entry.x, A.entry.z, rA);
      const locA = toLocal(A.entry.x, A.entry.z, B.entry.x, B.entry.z, rB);

      // Case 1: Inline end-to-end fusion (parallel orientations, aligned depth axis)
      if (dRot < 0.20) {
        const expectedSpan = A.dims.w * 0.5 + B.dims.w * 0.5;
        const absX = Math.abs(locB.x);
        if (Math.abs(locB.z) < 1.35 && absX >= expectedSpan - 1.6 && absX <= expectedSpan + 1.4) {
          const fA = flagsMap.get(A.entry.uid);
          const fB = flagsMap.get(B.entry.uid);
          if (locB.x > 0) fA.right = true;
          else fA.left = true;
          if (locA.x > 0) fB.right = true;
          else fB.left = true;
          continue;
        }
      }

      // Case 2: 90° L-junction corner fusion (wings/houses/granges meeting perpendicularly!)
      if (!isWallA && dRot > 0.88) {
        const endBx = [
          { x: B.entry.x - Math.cos(rB) * B.dims.w * 0.5, z: B.entry.z + Math.sin(rB) * B.dims.w * 0.5, side: "left" },
          { x: B.entry.x + Math.cos(rB) * B.dims.w * 0.5, z: B.entry.z - Math.sin(rB) * B.dims.w * 0.5, side: "right" },
        ];
        const endAx = [
          { x: A.entry.x - Math.cos(rA) * A.dims.w * 0.5, z: A.entry.z + Math.sin(rA) * A.dims.w * 0.5, side: "left" },
          { x: A.entry.x + Math.cos(rA) * A.dims.w * 0.5, z: A.entry.z - Math.sin(rA) * A.dims.w * 0.5, side: "right" },
        ];
        let matchedCorner = null;
        let bestDist = 4.6;
        for (const ea of endAx) {
          for (const eb of endBx) {
            const dist = Math.hypot(ea.x - eb.x, ea.z - eb.z);
            if (dist < bestDist) {
              bestDist = dist;
              matchedCorner = { ea, eb, dist };
            }
          }
        }
        if (matchedCorner) {
          const fA = flagsMap.get(A.entry.uid);
          const fB = flagsMap.get(B.entry.uid);
          fA[matchedCorner.ea.side] = true;
          fB[matchedCorner.eb.side] = true;

          // Emit a mitered L-corner stone-and-roof solder block at the exact intersection
          const cx = (matchedCorner.ea.x + matchedCorner.eb.x) * 0.5;
          const cz = (matchedCorner.ea.z + matchedCorner.eb.z) * 0.5;
          const key = `${Math.round(cx)}_${Math.round(cz)}`;
          if (!seenCorners.has(key)) {
            seenCorners.add(key);
            const hMax = Math.max(A.dims.h, B.dims.h);
            const isChateau = A.def.kind === "chateau_wing" || B.def.kind === "chateau_wing";
            const dMax = Math.max(A.dims.d, B.dims.d);
            connectors.push({
              x: cx,
              z: cz,
              w: dMax + 0.35,
              d: dMax + 0.35,
              h: hMax,
              roofH: isChateau ? 4.35 : 3.35,
              isChateau,
              wallParams: A.def.params || B.def.params || {},
              roofParams: A.def.params || B.def.params || {},
            });
          }
        }
      }
    }

    // Case 3: Corner-tucked turrets suppress quoins on that building corner
    if (!isWallA) {
      const fA = flagsMap.get(A.entry.uid);
      const hw = A.dims.w * 0.5;
      const hd = A.dims.d * 0.5;
      for (const t of turrets) {
        const lt = toLocal(t.entry.x, t.entry.z, A.entry.x, A.entry.z, rA);
        const cornerChecks = [
          { key: "LF", cx: -hw, cz: hd },
          { key: "RF", cx: hw, cz: hd },
          { key: "LB", cx: -hw, cz: -hd },
          { key: "RB", cx: hw, cz: -hd },
        ];
        for (const c of cornerChecks) {
          if (Math.hypot(lt.x - c.cx, lt.z - c.cz) <= t.dims.rad + 1.9) {
            if (!fA.skipCorners.includes(c.key)) fA.skipCorners.push(c.key);
          }
        }
      }
    }
  }

  for (const [, fl] of flagsMap.entries()) {
    fl.sig = mergeSigOf(fl);
  }

  return { flagsMap, connectors };
}
