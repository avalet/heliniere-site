/* Domaine — Canva/Google-Slides Style Smart Alignment, Mirror Symmetry, Equal Spacing & Building Auto-Anchor Guides (v21) */
import * as THREE from "three";
import { MERGEABLE_KINDS } from "./buildingMerge.js?v=21";

const ANCHORABLE_BUILDINGS = new Set([...MERGEABLE_KINDS, "turret", "staircase"]);

function getDims(def) {
  const p = def?.params || {};
  return {
    w: Number(p.w) || (def?.footprint?.w || 4),
    d: Number(p.d) || (def?.footprint?.d || 4),
    h: Number(p.h) || 5,
    rad: Number(p.rad) || 2.3,
  };
}

function toLocal(px, pz, cx, cz, rot) {
  const dx = px - cx;
  const dz = pz - cz;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}

function toWorld(lx, lz, cx, cz, rot) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return {
    x: cx + lx * c + lz * s,
    z: cz - lx * s + lz * c,
  };
}

export class DomaineSmartGuides {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.renderOrder = 999;
    this.group.visible = false;
    scene.add(this.group);

    // Prebuilt shared materials (high contrast, always readable over grass/stone!)
    this._mats = {
      merge: new THREE.LineBasicMaterial({ color: "#34d399", depthTest: false, transparent: true, opacity: 0.95 }),
      symAxis: new THREE.LineBasicMaterial({ color: "#f5b841", depthTest: false, transparent: true, opacity: 0.9 }),
      symLink: new THREE.LineBasicMaterial({ color: "#f472b6", depthTest: false, transparent: true, opacity: 0.95 }),
      space: new THREE.LineBasicMaterial({ color: "#38bdf8", depthTest: false, transparent: true, opacity: 0.95 }),
      align: new THREE.LineBasicMaterial({ color: "#f59e0b", depthTest: false, transparent: true, opacity: 0.88 }),
      ringMerge: new THREE.MeshBasicMaterial({ color: "#34d399", side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.85 }),
      ringSym: new THREE.MeshBasicMaterial({ color: "#f472b6", side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.82 }),
      ringAlign: new THREE.MeshBasicMaterial({ color: "#f5b841", side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.78 }),
      seamBar: new THREE.MeshBasicMaterial({ color: "#34d399", depthTest: false, transparent: true, opacity: 0.55 }),
    };
    this._ringGeo = new THREE.RingGeometry(0.9, 1.18, 28);
  }

  clear() {
    while (this.group.children.length > 0) {
      const ch = this.group.children.pop();
      if (ch.isLine) ch.geometry.dispose();
    }
    this.group.visible = false;
  }

  _addLine(x1, z1, x2, z2, y, mat) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x1, y, z1),
      new THREE.Vector3(x2, y, z2),
    ]);
    const line = new THREE.Line(geo, mat);
    line.renderOrder = 999;
    this.group.add(line);
  }

  _addRing(x, z, y, scale, mat) {
    const m = new THREE.Mesh(this._ringGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.scale.setScalar(scale);
    m.renderOrder = 999;
    this.group.add(m);
  }

  _addSeamBar(x, z, y, rot, len, mat) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.45, len), mat);
    bar.rotation.x = -Math.PI / 2;
    bar.rotation.z = -rot;
    bar.position.set(x, y, z);
    bar.renderOrder = 999;
    this.group.add(bar);
  }

  _addTickBar(x1, z1, x2, z2, y, mat) {
    this._addLine(x1, z1, x2, z2, y, mat);
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz) || 1;
    const px = (-dz / len) * 0.65;
    const pz = (dx / len) * 0.65;
    this._addLine(x1 - px, z1 - pz, x1 + px, z1 + pz, y, mat);
    this._addLine(x2 - px, z2 - pz, x2 + px, z2 + pz, y, mat);
  }

  evaluateSnapAndGuides(def, rawX, rawZ, rot, placed, getDef, terrain, opts = {}) {
    this.clear();
    const autoAnchor = opts.autoAnchor !== false;
    const symmetry = opts.symmetry !== false;
    const excludeUid = opts.excludeUid || null;
    const baseY = (terrain ? terrain.getHeight(rawX, rawZ) : 0) + 0.28;

    const result = { x: rawX, z: rawZ, rot, snapped: false, badgeText: null };
    if (!def || !placed?.length) return result;

    const myDims = getDims(def);
    const others = placed.filter((p) => p.uid !== excludeUid);
    if (!others.length) return result;

    // ===================== PRIORITY 1: BUILDING AUTO-ANCHOR =====================
    if (autoAnchor && ANCHORABLE_BUILDINGS.has(def.kind)) {
      let best = null;
      let bestDist = 3.25;

      for (const p of others) {
        const nbDef = getDef(p.id);
        if (!nbDef) continue;
        const nbDims = getDims(nbDef);
        const nbRot = p.rot || 0;
        const distRough = Math.hypot(rawX - p.x, rawZ - p.z);
        if (distRough > 22) continue;

        if (def.kind === "turret" && MERGEABLE_KINDS.has(nbDef.kind) && nbDef.kind !== "wall" && nbDef.kind !== "balustrade") {
          const hw = nbDims.w * 0.5;
          const hd = nbDims.d * 0.5;
          for (const [lx, lz] of [[-hw, hd], [hw, hd], [-hw, -hd], [hw, -hd]]) {
            const wp = toWorld(lx, lz, p.x, p.z, nbRot);
            const d = Math.hypot(rawX - wp.x, rawZ - wp.z);
            if (d < Math.min(bestDist, 2.8)) {
              bestDist = d;
              best = { x: wp.x, z: wp.z, rot: nbRot, seamX: wp.x, seamZ: wp.z, seamLen: nbDims.d * 0.7, nbName: nbDef.name, nbX: p.x, nbZ: p.z, type: "Tourelle ancrée" };
            }
          }
          continue;
        }

        if (def.kind === "staircase" && (nbDef.kind === "chateau_wing" || nbDef.kind === "house")) {
          const wp = toWorld(0, nbDims.d * 0.5 + 1.55, p.x, p.z, nbRot);
          const d = Math.hypot(rawX - wp.x, rawZ - wp.z);
          if (d < bestDist) {
            bestDist = d;
            best = { x: wp.x, z: wp.z, rot: nbRot, seamX: wp.x, seamZ: wp.z, seamLen: 3.6, nbName: nbDef.name, nbX: p.x, nbZ: p.z, type: "Escalier centré" };
          }
          continue;
        }

        if (MERGEABLE_KINDS.has(def.kind) && MERGEABLE_KINDS.has(nbDef.kind)) {
          const isWallA = def.kind === "wall" || def.kind === "balustrade";
          const isWallB = nbDef.kind === "wall" || nbDef.kind === "balustrade";
          if (isWallA !== isWallB) continue;

          // Inline left / right flush continuation
          for (const sign of [-1, 1]) {
            const wp = toWorld(sign * (nbDims.w * 0.5 + myDims.w * 0.5), 0, p.x, p.z, nbRot);
            const d = Math.hypot(rawX - wp.x, rawZ - wp.z);
            if (d < bestDist) {
              bestDist = d;
              const seam = toWorld(sign * nbDims.w * 0.5, 0, p.x, p.z, nbRot);
              best = { x: wp.x, z: wp.z, rot: nbRot, seamX: seam.x, seamZ: seam.z, seamLen: Math.max(nbDims.d, myDims.d) + 0.6, nbName: nbDef.name, nbX: p.x, nbZ: p.z, type: "Ancrage fusionné" };
            }
          }

          // 90° L-Wing corner anchor for buildings
          if (!isWallA) {
            const lRotA = nbRot + Math.PI / 2;
            const lRotB = nbRot - Math.PI / 2;
            for (const endSign of [-1, 1]) {
              for (const zSign of [-1, 1]) {
                const lx = endSign * (nbDims.w * 0.5 - myDims.d * 0.5);
                const lz = zSign * (myDims.w * 0.5 + nbDims.d * 0.5);
                const wp = toWorld(lx, lz, p.x, p.z, nbRot);
                const d = Math.hypot(rawX - wp.x, rawZ - wp.z);
                if (d < Math.min(bestDist, 3.0)) {
                  bestDist = d;
                  const seam = toWorld(endSign * nbDims.w * 0.5, zSign * nbDims.d * 0.5, p.x, p.z, nbRot);
                  const chosenRot = (zSign > 0) ? lRotA : lRotB;
                  best = { x: wp.x, z: wp.z, rot: chosenRot, seamX: seam.x, seamZ: seam.z, seamLen: nbDims.d + 0.8, nbName: nbDef.name, nbX: p.x, nbZ: p.z, type: "Angle L fusionné" };
                }
              }
            }
          }
        }
      }

      if (best) {
        const sy = (terrain ? terrain.getHeight(best.x, best.z) : 0) + 0.34;
        this._addSeamBar(best.seamX, best.seamZ, sy, best.rot, best.seamLen, this._mats.seamBar);
        this._addLine(best.nbX, best.nbZ, best.x, best.z, sy + 0.08, this._mats.merge);
        this._addRing(best.nbX, best.nbZ, sy, 1.35, this._mats.ringMerge);
        this.group.visible = true;
        return { x: best.x, z: best.z, rot: best.rot, snapped: true, badgeText: `🔗 ${best.type} • ${best.nbName}` };
      }
    }

    if (!symmetry) return result;

    // Collect landmark symmetry axes (châteaux, houses, fountains, gates + world X=0)
    const symAxesX = [{ x: 0, z: 0, label: "Axe central", isOrigin: true }];
    const symAxesZ = [];
    for (const p of others) {
      const pd = getDef(p.id);
      if (["chateau_wing", "house", "fountain", "gate", "staircase", "pool"].includes(pd.kind)) {
        symAxesX.push({ x: p.x, z: p.z, label: pd.name });
        if (["fountain", "pool", "parterre"].includes(pd.kind)) {
          symAxesZ.push({ x: p.x, z: p.z, label: pd.name });
        }
      }
    }

    // ===================== PRIORITY 2: MIRROR SYMMETRY (Canva / Jardin à la Française) =====================
    let bestSym = null;
    let bestSymDist = 1.45;
    const sameKind = others.filter((p) => {
      const pd = getDef(p.id);
      return pd && (pd.id === def.id || pd.kind === def.kind);
    });

    for (const twin of sameKind) {
      const tDef = getDef(twin.id);
      for (const ax of symAxesX) {
        if (Math.abs(twin.x - ax.x) < 1.2) continue;
        const mx = 2 * ax.x - twin.x;
        const mz = twin.z;
        const d = Math.hypot(rawX - mx, rawZ - mz);
        if (d < bestSymDist) {
          bestSymDist = d;
          bestSym = { x: mx, z: mz, axis: "x", axVal: ax.x, axZ: ax.z, twin, twinName: tDef.name, axisLabel: ax.label };
        }
      }
      for (const az of symAxesZ) {
        if (Math.abs(twin.z - az.z) < 1.2) continue;
        const mx = twin.x;
        const mz = 2 * az.z - twin.z;
        const d = Math.hypot(rawX - mx, rawZ - mz);
        if (d < bestSymDist) {
          bestSymDist = d;
          bestSym = { x: mx, z: mz, axis: "z", axVal: az.z, axX: az.x, twin, twinName: tDef.name, axisLabel: az.label };
        }
      }
    }

    if (bestSym) {
      const sy = (terrain ? terrain.getHeight(bestSym.x, bestSym.z) : 0) + 0.36;
      if (bestSym.axis === "x") {
        this._addLine(bestSym.axVal, bestSym.z - 22, bestSym.axVal, bestSym.z + 22, sy, this._mats.symAxis);
      } else {
        this._addLine(bestSym.x - 22, bestSym.axVal, bestSym.x + 22, bestSym.axVal, sy, this._mats.symAxis);
      }
      this._addLine(bestSym.twin.x, bestSym.twin.z, bestSym.x, bestSym.z, sy + 0.06, this._mats.symLink);
      this._addRing(bestSym.twin.x, bestSym.twin.z, sy, 1.35, this._mats.ringSym);
      this.group.visible = true;
      return { x: bestSym.x, z: bestSym.z, rot, snapped: true, badgeText: `✦ Symétrie miroir • ${bestSym.twinName}` };
    }

    // ===================== PRIORITY 3: EQUAL AESTHETIC SPACING (Canva distribution) =====================
    let bestSpace = null;
    let bestSpaceDist = 1.35;
    const pool = sameKind.slice(-18);
    for (let i = 0; i < pool.length; i++) {
      const A = pool[i];
      for (let j = i + 1; j < pool.length; j++) {
        const B = pool[j];
        const dx = B.x - A.x;
        const dz = B.z - A.z;
        const spacing = Math.hypot(dx, dz);
        if (spacing < 2.0 || spacing > 24.0) continue;
        // Candidate after B and before A
        for (const [cx, cz, mid, opp] of [
          [B.x + dx, B.z + dz, B, A],
          [A.x - dx, A.z - dz, A, B],
        ]) {
          const d = Math.hypot(rawX - cx, rawZ - cz);
          if (d < bestSpaceDist) {
            bestSpaceDist = d;
            bestSpace = { x: cx, z: cz, opp, mid, spacing };
          }
        }
      }
    }

    if (bestSpace) {
      const sy = (terrain ? terrain.getHeight(bestSpace.x, bestSpace.z) : 0) + 0.36;
      this._addTickBar(bestSpace.opp.x, bestSpace.opp.z, bestSpace.mid.x, bestSpace.mid.z, sy, this._mats.space);
      this._addTickBar(bestSpace.mid.x, bestSpace.mid.z, bestSpace.x, bestSpace.z, sy, this._mats.space);
      this._addRing(bestSpace.mid.x, bestSpace.mid.z, sy, 1.0, this._mats.ringAlign);
      this._addRing(bestSpace.opp.x, bestSpace.opp.z, sy, 1.0, this._mats.ringAlign);
      this.group.visible = true;
      return { x: bestSpace.x, z: bestSpace.z, rot, snapped: true, badgeText: `✦ Espacement égal (${bestSpace.spacing.toFixed(1)} m)` };
    }

    // ===================== PRIORITY 4: AXIS ALIGNMENT (Canva X/Z snap lines) =====================
    let snapX = rawX, snapZ = rawZ;
    let alignXObj = null, alignZObj = null;
    let bestDX = 1.05, bestDZ = 1.05;
    for (const p of sameKind.length ? sameKind : others) {
      const dX = Math.abs(rawX - p.x);
      const dZ = Math.abs(rawZ - p.z);
      if (dX < bestDX && Math.abs(rawZ - p.z) > 0.8 && Math.abs(rawZ - p.z) < 42) {
        bestDX = dX; snapX = p.x; alignXObj = p;
      }
      if (dZ < bestDZ && Math.abs(rawX - p.x) > 0.8 && Math.abs(rawX - p.x) < 42) {
        bestDZ = dZ; snapZ = p.z; alignZObj = p;
      }
    }

    if (alignXObj || alignZObj) {
      const sy = Math.max(baseY, (terrain ? terrain.getHeight(snapX, snapZ) : 0) + 0.34);
      const parts = [];
      if (alignXObj) {
        this._addLine(snapX, alignXObj.z, snapX, snapZ, sy, this._mats.align);
        this._addRing(alignXObj.x, alignXObj.z, sy, 0.95, this._mats.ringAlign);
        parts.push(getDef(alignXObj.id).name);
      }
      if (alignZObj) {
        this._addLine(alignZObj.x, snapZ, snapX, snapZ, sy, this._mats.align);
        this._addRing(alignZObj.x, alignZObj.z, sy, 0.95, this._mats.ringAlign);
        if (!parts.includes(getDef(alignZObj.id).name)) parts.push(getDef(alignZObj.id).name);
      }
      this.group.visible = true;
      return { x: snapX, z: snapZ, rot, snapped: true, badgeText: `✦ Aligné • ${parts[0]}` };
    }

    return result;
  }
}
