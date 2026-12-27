/* Domaine — Procedural Hybrid 3D Asset Factory (all 528 catalog items) */
import * as THREE from "three";
import {
  getAshlarTexture,
  getColombageTexture,
  getRoofTexture,
  getGroundTexture,
  getWindowTexture,
} from "./textures.js";

const matPool = {
  windowsDay: null,
  windowsNight: null,
  iron: null,
  gold: null,
  wood: null,
  woodDark: null,
  glass: null,
  trunk: null,
  birchTrunk: null,
  snowCap: null,
};

function ensureSharedMats() {
  if (matPool.iron) return;
  matPool.windowsDay = new THREE.MeshStandardMaterial({
    map: getWindowTexture(false),
    roughness: 0.22,
    metalness: 0.35,
  });
  matPool.windowsNight = new THREE.MeshStandardMaterial({
    map: getWindowTexture(true),
    emissive: new THREE.Color("#f5b95d"),
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });
  matPool.iron = new THREE.MeshStandardMaterial({ color: "#26292c", roughness: 0.42, metalness: 0.72 });
  matPool.gold = new THREE.MeshStandardMaterial({ color: "#cfa244", roughness: 0.28, metalness: 0.85 });
  matPool.wood = new THREE.MeshStandardMaterial({ color: "#7c5838", roughness: 0.85 });
  matPool.woodDark = new THREE.MeshStandardMaterial({ color: "#4d3522", roughness: 0.88 });
  matPool.glass = new THREE.MeshPhysicalMaterial({
    color: "#cde4ea",
    transparent: true,
    opacity: 0.48,
    roughness: 0.1,
    metalness: 0.1,
    transmission: 0.15,
  });
  matPool.trunk = new THREE.MeshStandardMaterial({ color: "#5e4633", roughness: 0.92 });
  matPool.birchTrunk = new THREE.MeshStandardMaterial({ color: "#e6e0d4", roughness: 0.85 });
  matPool.snowCap = new THREE.MeshStandardMaterial({ color: "#f2f5f8", roughness: 0.9 });
}

function getWallMat(params) {
  const stone = params.stone || "tuffeau";
  if (stone === "colombage") {
    return new THREE.MeshStandardMaterial({
      map: getColombageTexture(params.stoneColor || "#efe4cc", params.mortar || "#5c422a"),
      roughness: 0.82,
    });
  }
  return new THREE.MeshStandardMaterial({
    map: getAshlarTexture(params.stoneColor || "#ede2c8", params.mortar || "#cfc2a5", params.seed || 7, [2, 1]),
    roughness: 0.8,
  });
}

function getRoofMat(params) {
  const kind = params.roof || "slate";
  const mat = new THREE.MeshStandardMaterial({
    map: getRoofTexture(kind, params.roofColor || "#3d4654", params.seed || 31, [3, 2]),
    roughness: kind === "zinc" ? 0.38 : 0.62,
    metalness: kind === "zinc" ? 0.55 : 0.08,
  });
  mat.userData.isRoof = true;
  mat.userData.baseColor = new THREE.Color("#ffffff");
  mat.userData.baseRoughness = mat.roughness;
  return mat;
}

function shadow(obj, cast = true, recv = true) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = recv;
    }
  });
  return obj;
}

function addWindowGrid(group, w, d, h, cols, rows, lit = false, shutterHex = "#6c7f6e") {
  const winMat = lit ? matPool.windowsNight : matPool.windowsDay;
  const wg = new THREE.PlaneGeometry(0.95, 1.48);
  const frameGeo = new THREE.BoxGeometry(1.06, 1.62, 0.08);
  const frameMat = new THREE.MeshStandardMaterial({ color: "#f1ebdd", roughness: 0.8 });
  const shutterGeo = new THREE.BoxGeometry(0.32, 1.54, 0.06);
  const shutterMat = new THREE.MeshStandardMaterial({ color: shutterHex, roughness: 0.78 });

  const faces = [
    { z: d / 2 + 0.03, ry: 0 },
    { z: -d / 2 - 0.03, ry: Math.PI },
  ];
  for (const face of faces) {
    for (let r = 0; r < rows; r++) {
      const y = 1.6 + r * ((h - 2.3) / Math.max(1, rows - 1 || 1));
      const actualY = rows === 1 ? h * 0.52 : y;
      for (let c = 0; c < cols; c++) {
        const x = -w / 2 + (w / (cols + 1)) * (c + 1);
        const f = new THREE.Mesh(frameGeo, frameMat);
        f.position.set(x, actualY, face.z);
        f.rotation.y = face.ry;
        group.add(f);
        const pane = new THREE.Mesh(wg, winMat);
        pane.position.set(x, actualY, face.z + (face.ry === 0 ? 0.045 : -0.045));
        pane.rotation.y = face.ry;
        pane.userData.isWindow = true;
        group.add(pane);
        // Classic French shutters flanking each window
        for (const sgn of [-1, 1]) {
          const sh = new THREE.Mesh(shutterGeo, shutterMat);
          sh.position.set(x + sgn * 0.72, actualY, face.z + (face.ry === 0 ? 0.025 : -0.025));
          group.add(sh);
        }
      }
    }
  }
}

function buildHippedRoof(w, d, h, roofMat) {
  const geo = new THREE.CylinderGeometry(0.01, 1, h, 4);
  geo.rotateY(Math.PI / 4);
  const m = new THREE.Mesh(geo, roofMat);
  m.scale.set(w * 0.78, 1, d * 0.78);
  return m;
}

function buildPitchedRoof(w, d, h, roofMat) {
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2 - 0.3, 0);
  shape.lineTo(0, h);
  shape.lineTo(d / 2 + 0.3, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w + 0.5, bevelEnabled: false });
  geo.translate(0, 0, -(w + 0.5) / 2);
  geo.rotateY(Math.PI / 2);
  return new THREE.Mesh(geo, roofMat);
}

function tagFoliage(mesh, leafHex, autumnHex, evergreen = false, bloomHex = null) {
  mesh.userData.isFoliage = true;
  mesh.userData.leafColor = new THREE.Color(leafHex);
  mesh.userData.autumnColor = new THREE.Color(autumnHex || leafHex);
  mesh.userData.evergreen = evergreen;
  mesh.userData.bloomColor = bloomHex ? new THREE.Color(bloomHex) : null;
  mesh.userData.baseScale = mesh.scale.clone();
}

export function createAssetObject(item, envState = null) {
  ensureSharedMats();
  const g = new THREE.Group();
  const p = item.params || {};
  const isNight = envState?.lighting === "night";

  switch (item.kind) {
    case "chateau_wing":
    case "house": {
      const w = p.w || 12, d = p.d || 6.5, h = p.h || 7.2;
      const wallMat = getWallMat(p);
      const roofMat = getRoofMat(p);
      // Plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.55, d + 0.3), new THREE.MeshStandardMaterial({ color: "#cbc0a8", roughness: 0.9 }));
      plinth.position.y = 0.275;
      g.add(plinth);
      // Body
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      body.position.y = h / 2 + 0.4;
      g.add(body);
      // Cornice band
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.32, d + 0.45), new THREE.MeshStandardMaterial({ color: "#e8dfc9", roughness: 0.78 }));
      cornice.position.y = h + 0.45;
      g.add(cornice);
      // Roof
      const rh = item.kind === "chateau_wing" ? 4.2 : 3.1;
      const roof = item.kind === "chateau_wing" ? buildHippedRoof(w + 0.6, d + 0.6, rh, roofMat) : buildPitchedRoof(w, d, rh, roofMat);
      roof.position.y = h + 0.55 + (item.kind === "chateau_wing" ? rh / 2 : 0);
      g.add(roof);
      // Dormers (lucarnes)
      const dCols = Math.max(2, Math.floor(w / 3.4));
      for (let i = 0; i < dCols; i++) {
        const dx = -w / 2 + (w / (dCols + 1)) * (i + 1);
        for (const sgn of [-1, 1]) {
          const dm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.45, 1.1), wallMat);
          dm.position.set(dx, h + 1.35, sgn * (d / 2 - 0.55));
          g.add(dm);
          const dCap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.95, 4), roofMat);
          dCap.rotation.y = Math.PI / 4;
          dCap.position.set(dx, h + 2.45, sgn * (d / 2 - 0.55));
          g.add(dCap);
          const dp = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.92), isNight ? matPool.windowsNight : matPool.windowsDay);
          dp.position.set(dx, h + 1.32, sgn * (d / 2 + 0.02));
          dp.rotation.y = sgn > 0 ? 0 : Math.PI;
          dp.userData.isWindow = true;
          g.add(dp);
        }
      }
      // Chimneys
      for (const sgn of [-1, 1]) {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.1), wallMat);
        ch.position.set(sgn * (w * 0.34), h + rh + 0.25, 0);
        g.add(ch);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.22, 1.3), new THREE.MeshStandardMaterial({ color: "#cfc2a8", roughness: 0.85 }));
        cap.position.set(sgn * (w * 0.34), h + rh + 1.65, 0);
        g.add(cap);
      }
      // Windows + regional French shutters
      const rows = h > 6 ? 2 : 1;
      const cols = Math.max(3, Math.floor(w / 2.6));
      const shutterCol = (p.stone === "provence" || p.stone === "ochre") ? "#7d9b85" : (p.stone === "schist" ? "#6c7680" : "#809096");
      addWindowGrid(g, w, d, h + 0.3, cols, rows, isNight, shutterCol);
      // Entry door + sculpted limestone pediment
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.35, 0.14), matPool.woodDark);
      door.position.set(0, 1.6, d / 2 + 0.04);
      g.add(door);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.36), new THREE.MeshStandardMaterial({ color: "#eee5d1", roughness: 0.78 }));
      ped.position.set(0, 2.95, d / 2 + 0.12);
      g.add(ped);
      // Gilded roof cresting for château wings
      if (item.kind === "chateau_wing") {
        const crest = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 0.22, 0.08), matPool.gold);
        crest.position.y = h + rh + 0.62;
        g.add(crest);
      }
      break;
    }

    case "turret": {
      const rad = p.rad || 2.3, h = p.h || 9.2;
      const wallMat = getWallMat(p);
      const roofMat = getRoofMat(p);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.04, h, 20), wallMat);
      cyl.position.y = h / 2;
      g.add(cyl);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.13, rad * 1.06, 0.45, 20), new THREE.MeshStandardMaterial({ color: "#ebe1c9", roughness: 0.78 }));
      ring.position.y = h;
      g.add(ring);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(rad * 1.24, 5.4, 20), roofMat);
      cone.position.y = h + 2.85;
      g.add(cone);
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.6, 8), matPool.gold);
      finial.position.y = h + 6.1;
      g.add(finial);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), matPool.gold);
      ball.position.y = h + 5.75;
      g.add(ball);
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2;
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.25), isNight ? matPool.windowsNight : matPool.windowsDay);
        pane.position.set(Math.sin(ang) * (rad + 0.04), h * 0.65, Math.cos(ang) * (rad + 0.04));
        pane.rotation.y = ang;
        pane.userData.isWindow = true;
        g.add(pane);
      }
      break;
    }

    case "orangerie":
    case "greenhouse": {
      const w = p.w || 12, d = p.d || 5.5, h = p.h || 4.8;
      const frameMat = new THREE.MeshStandardMaterial({ color: p.frameColor || "#3b5241", roughness: 0.48, metalness: 0.45 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.9, d + 0.4), new THREE.MeshStandardMaterial({ map: getAshlarTexture("#e8dfc8", "#c8bca3"), roughness: 0.85 }));
      base.position.y = 0.45;
      g.add(base);
      const glassBox = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.9, d), matPool.glass);
      glassBox.position.y = 0.9 + (h - 0.9) / 2;
      g.add(glassBox);
      // Vaulted roof
      const vault = new THREE.Mesh(new THREE.CylinderGeometry(d / 2, d / 2, w, 16, 1, false, 0, Math.PI), matPool.glass);
      vault.rotation.z = Math.PI / 2;
      vault.rotation.x = Math.PI / 2;
      vault.position.y = h;
      vault.scale.set(1, 1, 0.55);
      g.add(vault);
      // Mullion ribs
      const ribCount = Math.max(4, Math.floor(w / 1.8));
      for (let i = 0; i <= ribCount; i++) {
        const x = -w / 2 + (w / ribCount) * i;
        for (const sgn of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, h - 0.8, 0.14), frameMat);
          post.position.set(x, 0.9 + (h - 0.8) / 2, sgn * d / 2);
          g.add(post);
        }
        const arch = new THREE.Mesh(new THREE.TorusGeometry(d / 2, 0.08, 6, 18, Math.PI), frameMat);
        arch.position.set(x, h, 0);
        arch.rotation.y = Math.PI / 2;
        arch.scale.set(1, 0.55, 1);
        g.add(arch);
      }
      // Interior greenery hints
      for (let i = -Math.floor(w / 3.5); i <= Math.floor(w / 3.5); i++) {
        const pnt = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshStandardMaterial({ color: "#3d6b38", roughness: 0.85 }));
        pnt.position.set(i * 1.9, 1.5, 0);
        g.add(pnt);
      }
      // Warm interior glow at night
      const glow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 0.5, d * 0.7), new THREE.MeshBasicMaterial({ color: "#ffd88a", transparent: true, opacity: isNight ? 0.5 : 0.0 }));
      glow.position.y = 1.6;
      glow.userData.nightGlow = true;
      g.add(glow);
      break;
    }

    case "grange": {
      const w = p.w || 11, d = p.d || 6, h = p.h || 4.8;
      const wallMat = getWallMat(p);
      const roofMat = getRoofMat(p);
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      body.position.y = h / 2;
      g.add(body);
      const roof = buildPitchedRoof(w, d, 3.2, roofMat);
      roof.position.y = h;
      g.add(roof);
      // Wide carriage barn door
      const barnDoor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 0.16), matPool.wood);
      barnDoor.position.set(0, 1.7, d / 2 + 0.04);
      g.add(barnDoor);
      break;
    }

    case "preau": {
      const w = p.w || 6.5, d = p.d || 4.6, h = p.h || 3.6;
      const roofMat = getRoofMat(p);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, 0.28), matPool.wood);
          post.position.set(sx * (w / 2 - 0.3), h / 2, sz * (d / 2 - 0.3));
          g.add(post);
        }
      }
      const roof = buildPitchedRoof(w, d, 2.0, roofMat);
      roof.position.y = h;
      g.add(roof);
      break;
    }

    case "pigeonnier": {
      const rad = p.rad || 1.8, h = p.h || 6.5;
      const wallMat = getWallMat(p);
      const roofMat = getRoofMat(p);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.04, h, 14), wallMat);
      cyl.position.y = h / 2;
      g.add(cyl);
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.15, rad * 1.15, 0.28, 14), new THREE.MeshStandardMaterial({ color: "#e8dfc9", roughness: 0.8 }));
      belt.position.y = h * 0.6;
      g.add(belt);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(rad * 1.25, 3.2, 14), roofMat);
      cone.position.y = h + 1.6;
      g.add(cone);
      break;
    }

    case "chapel": {
      const wallMat = new THREE.MeshStandardMaterial({ map: getAshlarTexture(p.stoneColor || "#e6d8b5"), roughness: 0.8 });
      const roofMat = getRoofMat({ roof: "slate", roofColor: p.roofColor || "#3d4654" });
      const nave = new THREE.Mesh(new THREE.BoxGeometry(6, 5.2, 9.5), wallMat);
      nave.position.y = 2.6;
      g.add(nave);
      const roof = buildPitchedRoof(9.5, 6, 3.4, roofMat);
      roof.rotation.y = Math.PI / 2;
      roof.position.y = 5.2;
      g.add(roof);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.8, 8), roofMat);
      spire.position.set(0, 9.2, 2.5);
      g.add(spire);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.2), matPool.woodDark);
      door.position.set(0, 1.3, 4.8);
      g.add(door);
      break;
    }

    case "wall": {
      const w = p.w || 6, h = p.h || 1.9, d = p.d || 0.45;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), getWallMat(p));
      wall.position.y = h / 2;
      g.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.2, d + 0.16), new THREE.MeshStandardMaterial({ color: "#dfd5bc", roughness: 0.85 }));
      cap.position.y = h + 0.08;
      g.add(cap);
      break;
    }

    case "balustrade": {
      const w = p.w || 5;
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#ede2c8", roughness: 0.8 });
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.32), stMat);
      railTop.position.y = 1.05;
      g.add(railTop);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, 0.34), stMat);
      railBot.position.y = 0.09;
      g.add(railBot);
      const cnt = Math.max(4, Math.floor(w / 0.52));
      for (let i = 0; i < cnt; i++) {
        const bx = -w / 2 + 0.3 + (i / (cnt - 1)) * (w - 0.6);
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.88, 8), stMat);
        bal.position.set(bx, 0.56, 0);
        g.add(bal);
      }
      break;
    }

    case "gate": {
      const w = p.w || 7;
      const stMat = new THREE.MeshStandardMaterial({ color: "#ede2c8", roughness: 0.8 });
      for (const sgn of [-1, 1]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.6, 0.95), stMat);
        pillar.position.set(sgn * (w / 2 + 0.5), 1.8, 0);
        g.add(pillar);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), stMat);
        ball.position.set(sgn * (w / 2 + 0.5), 3.85, 0);
        g.add(ball);
      }
      const bars = Math.floor(w / 0.38);
      for (let i = 0; i <= bars; i++) {
        const x = -w / 2 + (w / bars) * i;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 6), matPool.iron);
        bar.position.set(x, 1.4, 0);
        g.add(bar);
        if (p.gold && i % 2 === 0) {
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 6), matPool.gold);
          tip.position.set(x, 2.9, 0);
          g.add(tip);
        }
      }
      const cross = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.08), matPool.iron);
      cross.position.y = 2.4;
      g.add(cross);
      const cross2 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.08), p.gold ? matPool.gold : matPool.iron);
      cross2.position.y = 0.65;
      g.add(cross2);
      break;
    }

    case "staircase": {
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#ede2c8", roughness: 0.82 });
      for (let i = 0; i < 6; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 3.2 - i * 0.42), stMat);
        step.position.set(0, 0.14 + i * 0.28, -i * 0.21);
        g.add(step);
      }
      break;
    }

    case "tree": {
      const shape = p.shape || "round";
      const h = p.h || 7.2, r = p.r || 3.0;
      const leafHex = p.leaf || "#4f773b";
      const autHex = p.autumn || "#c4842f";
      const isEG = ["cypress", "cedar", "spruce", "pine", "pine_umbrella", "evergreen_round", "olive", "blossom_eg", "citrus_pot", "topiary_pot"].includes(shape);
      const leafMat = new THREE.MeshStandardMaterial({ color: leafHex, roughness: 0.86 });
      const trunkMat = shape === "birch" ? matPool.birchTrunk : matPool.trunk;

      if (shape === "citrus_pot" || shape === "topiary_pot") {
        // White Versailles planter box with corner ball finials
        const boxMat = new THREE.MeshStandardMaterial({ color: "#f3eee3", roughness: 0.7 });
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.9, 0.96), boxMat);
        box.position.y = 0.45;
        g.add(box);
        for (const sx of [-0.46, 0.46]) {
          for (const sz of [-0.46, 0.46]) {
            const fin = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 7), boxMat);
            fin.position.set(sx, 0.96, sz);
            g.add(fin);
          }
        }
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 1.35, 8), trunkMat);
        trunk.position.y = 1.45;
        g.add(trunk);
        // Keep citrus foliage glossy evergreen (pass null bloomHex so spring does NOT turn the canopy orange!)
        const citrusCrownMat = new THREE.MeshStandardMaterial({ color: leafHex, roughness: 0.68 });
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), citrusCrownMat);
        crown.position.y = 2.15;
        tagFoliage(crown, leafHex, autHex, true, null);
        g.add(crown);
        if (shape === "citrus_pot" && p.bloom) {
          const fruitMat = new THREE.MeshStandardMaterial({ color: p.bloom, roughness: 0.42 });
          for (let f = 0; f < 9; f++) {
            const ang = (f / 9) * Math.PI * 2;
            const fy = 1.9 + (f % 3) * 0.24;
            const fr = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 7), fruitMat);
            fr.position.set(Math.cos(ang) * r * 0.86, fy, Math.sin(ang) * r * 0.86);
            g.add(fr);
          }
        }
        break;
      }

      const trunkH = shape === "cypress" ? h * 0.25 : (shape === "pine_umbrella" ? h * 0.74 : h * 0.42);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.1, r * 0.16, trunkH, 9), trunkMat);
      trunk.position.y = trunkH / 2;
      g.add(trunk);

      if (shape === "cypress" || shape === "poplar") {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h * 0.86, 10), leafMat);
        cone.position.y = h * 0.56;
        tagFoliage(cone, leafHex, autHex, isEG);
        g.add(cone);
      } else if (shape === "spruce") {
        for (let t = 0; t < 4; t++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(r * (1 - t * 0.2), h * 0.34, 9), leafMat);
          cone.position.y = h * (0.28 + t * 0.19);
          tagFoliage(cone, leafHex, autHex, isEG);
          g.add(cone);
        }
      } else if (shape === "cedar" || shape === "pine_umbrella" || shape === "umbrella") {
        const top = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), leafMat);
        top.scale.set(1.15, 0.42, 1.15);
        top.position.y = h * 0.84;
        tagFoliage(top, leafHex, autHex, isEG);
        g.add(top);
      } else if (shape === "willow") {
        const main = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.9, 1), leafMat);
        main.scale.set(1.05, 0.85, 1.05);
        main.position.y = h * 0.64;
        tagFoliage(main, leafHex, autHex, false);
        g.add(main);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const drape = new THREE.Mesh(new THREE.ConeGeometry(0.32, h * 0.44, 6), leafMat);
          drape.rotation.x = Math.PI;
          drape.position.set(Math.cos(a) * r * 0.66, h * 0.38, Math.sin(a) * r * 0.66);
          tagFoliage(drape, leafHex, autHex, false);
          g.add(drape);
        }
      } else {
        // Organic multi-puff crown with gentle top-lit tonal variation
        const offsets = [
          [0, 0.05, 0, 1.0, 1.06],
          [0.48, -0.14, 0.32, 0.72, 0.92],
          [-0.45, -0.1, -0.28, 0.76, 0.95],
          [0.2, 0.28, -0.32, 0.68, 1.12],
        ];
        for (const [ox, oy, oz, sc, shade] of offsets) {
          const baseCol = new THREE.Color(leafHex).multiplyScalar(shade);
          const puffMat = new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.85 });
          const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.68 * sc, 1), puffMat);
          puff.position.set(ox * r, h * 0.66 + oy * r, oz * r);
          tagFoliage(puff, `#${baseCol.getHexString()}`, autHex, isEG, p.bloom);
          g.add(puff);
        }
      }
      g.userData.sway = true;
      g.userData.swayPhase = Math.random() * Math.PI * 2;
      break;
    }

    case "plant": {
      const t = p.ptype || "flower_bush";
      const h = p.h || 1.0;
      const baseMat = new THREE.MeshStandardMaterial({ color: p.base || "#466f38", roughness: 0.88 });
      if (t === "box_ball") {
        const s = new THREE.Mesh(new THREE.SphereGeometry(h * 0.6, 12, 10), baseMat);
        s.position.y = h * 0.55;
        tagFoliage(s, p.base, p.base, true);
        g.add(s);
      } else if (t === "box_cone" || t === "box_spiral") {
        const c = new THREE.Mesh(new THREE.ConeGeometry(h * 0.35, h, 10), baseMat);
        c.position.y = h / 2;
        tagFoliage(c, p.base, p.base, true);
        g.add(c);
      } else if (t === "hedge") {
        const b = new THREE.Mesh(new THREE.BoxGeometry(4.0 * (p.scale || 1), h, 0.9), baseMat);
        b.position.y = h / 2;
        tagFoliage(b, p.base, p.flower, p.base === p.flower);
        g.add(b);
      } else if (t === "potager_bed") {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 2.8), matPool.wood);
        frame.position.y = 0.175;
        g.add(frame);
        const soil = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.36, 2.5), new THREE.MeshStandardMaterial({ color: "#4e3a28", roughness: 0.95 }));
        soil.position.y = 0.19;
        g.add(soil);
        for (let r = -0.8; r <= 0.8; r += 0.8) {
          for (let c = -0.8; c <= 0.8; c += 0.8) {
            const veg = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), new THREE.MeshStandardMaterial({ color: p.flower || "#6c9e47", roughness: 0.85 }));
            veg.position.set(r, 0.45, c);
            g.add(veg);
          }
        }
      } else if (t === "lily_pad") {
        for (let i = 0; i < 4; i++) {
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 12), baseMat);
          pad.position.set((i - 1.5) * 0.65, 0.04, (i % 2 ? 0.35 : -0.35));
          g.add(pad);
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), new THREE.MeshStandardMaterial({ color: p.flower || "#ee9cb6" }));
          fl.position.set(pad.position.x, 0.11, pad.position.z);
          g.add(fl);
        }
      } else if (t === "pot_flower") {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.48, 10), new THREE.MeshStandardMaterial({ color: p.base || "#b86b43", roughness: 0.78 }));
        pot.position.y = 0.24;
        g.add(pot);
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshStandardMaterial({ color: p.flower || "#d4424c" }));
        top.position.y = 0.65;
        g.add(top);
      } else if (t === "lavender" || t === "lavender_row") {
        const cnt = t === "lavender_row" ? 4 : 1;
        for (let i = 0; i < cnt; i++) {
          const bx = cnt === 1 ? 0 : (i - 1.5) * 0.95;
          const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.42 * (p.scale || 1), 10, 8), baseMat);
          tuft.scale.set(1, 0.7, 1);
          tuft.position.set(bx, 0.26, 0);
          g.add(tuft);
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.36 * (p.scale || 1), 8, 6), new THREE.MeshStandardMaterial({ color: p.flower || "#7d64b8", roughness: 0.85 }));
          fl.scale.set(1.1, 0.65, 1.1);
          fl.position.set(bx, 0.55, 0);
          g.add(fl);
        }
      } else {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 * (p.scale || 1), 1), baseMat);
        bush.position.y = 0.45 * (p.scale || 1);
        tagFoliage(bush, p.base, "#a8823c", false);
        g.add(bush);
        const fMat = new THREE.MeshStandardMaterial({ color: p.flower || "#e88da4", roughness: 0.8 });
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.16 * (p.scale || 1), 7, 6), fMat);
          fl.position.set(Math.cos(a) * 0.34, 0.68 * (p.scale || 1), Math.sin(a) * 0.34);
          g.add(fl);
        }
      }
      break;
    }

    case "ground_tile": {
      const w = p.w || 6, d = p.d || 6;
      const tex = getGroundTexture(p.gkind || "grass", p.c1, p.c2, p.seed || 1, [Math.max(1, w / 4), Math.max(1, d / 4)]);
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.08, d),
        new THREE.MeshStandardMaterial({ map: tex, roughness: p.gkind === "tiles" || p.gkind === "cobble" ? 0.68 : 0.92 })
      );
      tile.position.y = 0.04;
      tile.receiveShadow = true;
      g.add(tile);
      g.userData.isGroundTile = true;
      g.userData.groundKind = p.gkind || "grass";
      break;
    }

    case "pool": {
      const w = p.w || 10, d = p.d || 5;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.24, d + 1.0), new THREE.MeshStandardMaterial({ color: p.coping || "#ede2c8", roughness: 0.72 }));
      rim.position.y = 0.12;
      g.add(rim);
      const waterMat = new THREE.MeshStandardMaterial({
        map: getGroundTexture("mosaic", p.water || "#3fa6c2", "#28829c", 77, [3, 2]),
        color: p.lit ? "#6be0f7" : "#ffffff",
        emissive: p.lit ? new THREE.Color("#29b6d4") : new THREE.Color("#000000"),
        emissiveIntensity: p.lit ? 0.55 : 0.0,
        roughness: 0.12,
        metalness: 0.35,
      });
      waterMat.userData.isWater = true;
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(w, d), waterMat);
      surf.rotation.x = -Math.PI / 2;
      surf.position.y = 0.25;
      surf.userData.isWater = true;
      surf.userData.poolLit = Boolean(p.lit);
      g.add(surf);
      break;
    }

    case "pond":
    case "fountain": {
      const rad = p.rad || 4.0;
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(rad + 0.45, rad + 0.55, 0.38, p.formal ? 24 : 18),
        new THREE.MeshStandardMaterial({ color: p.coping || "#ede2c8", roughness: 0.78 })
      );
      rim.position.y = 0.19;
      g.add(rim);
      const waterMat = new THREE.MeshStandardMaterial({
        color: p.water || "#3b6c7b",
        roughness: 0.12,
        metalness: 0.45,
      });
      const surf = new THREE.Mesh(new THREE.CircleGeometry(rad, 24), waterMat);
      surf.rotation.x = -Math.PI / 2;
      surf.position.y = 0.39;
      surf.userData.isWater = true;
      g.add(surf);
      if (item.kind === "fountain") {
        const stMat = new THREE.MeshStandardMaterial({ color: p.coping || "#ede2c8", roughness: 0.72 });
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 1.5, 12), stMat);
        ped.position.y = 1.0;
        g.add(ped);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.45, 0.35, 16), stMat);
        bowl.position.y = 1.85;
        g.add(bowl);
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), stMat);
        top.position.y = 2.35;
        g.add(top);
        const jet = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.25, 10), new THREE.MeshBasicMaterial({ color: "#e6f6fc", transparent: true, opacity: 0.65 }));
        jet.position.y = 3.0;
        jet.userData.fountainJet = true;
        g.add(jet);
      }
      break;
    }

    case "bridge": {
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#ede2c8", roughness: 0.82 });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 2.8), stMat);
      deck.position.y = 1.15;
      g.add(deck);
      for (const sgn of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.85, 0.25), stMat);
        rail.position.set(0, 1.65, sgn * 1.28);
        g.add(rail);
      }
      break;
    }

    case "well": {
      const stMat = new THREE.MeshStandardMaterial({ color: p.stoneColor || "#ede2c8", roughness: 0.82 });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 1.0, 14), stMat);
      ring.position.y = 0.5;
      g.add(ring);
      for (const sx of [-0.75, 0.75]) {
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.14), matPool.wood);
        p1.position.set(sx, 1.6, 0);
        g.add(p1);
      }
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.9, 4), getRoofMat({ roof: "slate", roofColor: "#3d4654" }));
      cap.rotation.y = Math.PI / 4;
      cap.position.y = 2.95;
      g.add(cap);
      break;
    }

    case "tennis": {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(16, 0.1, 24), new THREE.MeshStandardMaterial({ color: p.apron || "#49693d", roughness: 0.88 }));
      apron.position.y = 0.05;
      g.add(apron);
      const court = new THREE.Mesh(new THREE.BoxGeometry(11, 0.12, 20), new THREE.MeshStandardMaterial({ color: p.court || "#b85c3b", roughness: 0.85 }));
      court.position.y = 0.06;
      g.add(court);
      // White lines
      const lineMat = new THREE.MeshBasicMaterial({ color: "#f6f5ef" });
      for (const z of [-9.4, -4.8, 4.8, 9.4]) {
        const l = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 0.16), lineMat);
        l.rotation.x = -Math.PI / 2;
        l.position.set(0, 0.13, z);
        g.add(l);
      }
      for (const x of [-5.1, -3.8, 3.8, 5.1]) {
        const l = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 18.8), lineMat);
        l.rotation.x = -Math.PI / 2;
        l.position.set(x, 0.13, 0);
        g.add(l);
      }
      // Net
      const net = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.9, 0.06), new THREE.MeshStandardMaterial({ color: "#eae8e2", transparent: true, opacity: 0.72 }));
      net.position.y = 0.55;
      g.add(net);
      break;
    }

    case "boulodrome": {
      const border = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.24, 4.4), matPool.woodDark);
      border.position.y = 0.12;
      g.add(border);
      const sand = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.26, 3.8), new THREE.MeshStandardMaterial({ map: getGroundTexture("gravel", p.sand || "#d9c293", "#b8a072", 99, [4, 1]), roughness: 0.94 }));
      sand.position.y = 0.13;
      g.add(sand);
      break;
    }

    case "riding_arena": {
      const sand = new THREE.Mesh(new THREE.BoxGeometry(18, 0.1, 10), new THREE.MeshStandardMaterial({ map: getGroundTexture("gravel", "#e5decb", "#cec4ab", 12, [4, 2]), roughness: 0.95 }));
      sand.position.y = 0.05;
      g.add(sand);
      const fenceMat = new THREE.MeshStandardMaterial({ color: "#f2efe6", roughness: 0.7 });
      for (const sz of [-5, 5]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 0.12), fenceMat);
        rail.position.set(0, 0.95, sz);
        g.add(rail);
      }
      for (const sx of [-9, 9]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 10), fenceMat);
        rail.position.set(sx, 0.95, 0);
        g.add(rail);
      }
      break;
    }

    case "pergola": {
      const col = new THREE.MeshStandardMaterial({ color: p.color || "#3c5442", roughness: 0.55, metalness: 0.35 });
      for (const sx of [-2.4, 2.4]) {
        for (const sz of [-1.8, 1.8]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.1, 0.18), col);
          post.position.set(sx, 1.55, sz);
          g.add(post);
        }
      }
      for (let i = -2.4; i <= 2.4; i += 0.8) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 4.0), col);
        beam.position.set(i, 3.12, 0);
        g.add(beam);
      }
      const vineMat = new THREE.MeshStandardMaterial({ color: "#4e7a3d", roughness: 0.88 });
      const bloomMat = new THREE.MeshStandardMaterial({ color: p.wisteria ? "#9c87cf" : "#e592a9", roughness: 0.85 });
      for (let i = -2.0; i <= 2.0; i += 1.0) {
        for (const sz of [-1.2, 0, 1.2]) {
          const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), (i + sz) % 2 === 0 ? vineMat : bloomMat);
          tuft.scale.set(1.2, 0.45, 1.2);
          tuft.position.set(i, 3.32, sz);
          tagFoliage(tuft, "#4e7a3d", "#c79e34", false, p.wisteria ? "#9c87cf" : "#e592a9");
          g.add(tuft);
        }
      }
      break;
    }

    case "gazebo": {
      const rad = p.rad || 2.6, h = p.h || 4.0;
      const fMat = new THREE.MeshStandardMaterial({ color: p.frameColor || "#3c5442", roughness: 0.5, metalness: 0.35 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.25, rad + 0.35, 0.32, 8), new THREE.MeshStandardMaterial({ color: "#e8dfc8", roughness: 0.82 }));
      base.position.y = 0.16;
      g.add(base);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, h - 0.8, 8), fMat);
        post.position.set(Math.cos(a) * rad * 0.9, (h - 0.8) / 2 + 0.3, Math.sin(a) * rad * 0.9);
        g.add(post);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(rad + 0.5, 2.0, 8), p.glass ? matPool.glass : fMat);
      roof.position.y = h + 0.45;
      g.add(roof);
      break;
    }

    case "bench": {
      const col = new THREE.MeshStandardMaterial({ color: p.color || "#3c5442", roughness: 0.65 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.55), col);
      seat.position.y = 0.48;
      g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.52, 0.08), col);
      back.position.set(0, 0.78, -0.24);
      g.add(back);
      for (const sx of [-0.82, 0.82]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.5), matPool.iron);
        leg.position.set(sx, 0.24, 0);
        g.add(leg);
      }
      break;
    }

    case "lantern": {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 3.1, 8), matPool.iron);
      post.position.y = 1.55;
      g.add(post);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 8),
        new THREE.MeshStandardMaterial({
          color: "#fff1c7",
          emissive: new THREE.Color("#ffbe5c"),
          emissiveIntensity: isNight ? 2.4 : 0.2,
        })
      );
      lamp.position.y = 3.22;
      lamp.userData.isLantern = true;
      g.add(lamp);
      const light = new THREE.PointLight("#ffcb77", isNight ? 18 : 0, 14, 1.8);
      light.position.y = 3.22;
      light.userData.isLanternLight = true;
      g.add(light);
      break;
    }

    case "urn": {
      const cMat = new THREE.MeshStandardMaterial({ color: p.color || "#ede2c8", roughness: 0.76 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), cMat);
      base.position.y = 0.375;
      g.add(base);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.22, 0.72, 12), cMat);
      cup.position.y = 1.1;
      g.add(cup);
      const plant = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), new THREE.MeshStandardMaterial({ color: p.plantColor || "#4c7238", roughness: 0.85 }));
      plant.position.y = 1.62;
      g.add(plant);
      break;
    }

    case "statue": {
      const cMat = new THREE.MeshStandardMaterial({ color: p.color || "#ede2c8", roughness: 0.7 });
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.3, 0.95), cMat);
      ped.position.y = 0.65;
      g.add(ped);
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.3, 10), cMat);
      torso.position.y = 1.95;
      g.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), cMat);
      head.position.y = 2.82;
      g.add(head);
      break;
    }

    case "dining": {
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.2), new THREE.MeshStandardMaterial({ color: p.color || "#f5f1e6", roughness: 0.7 }));
      tbl.position.y = 0.8;
      g.add(tbl);
      for (const sx of [-1.4, 1.4]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.95), matPool.iron);
        leg.position.set(sx, 0.4, 0);
        g.add(leg);
      }
      for (const cx of [-1.1, 0, 1.1]) {
        for (const cz of [-0.9, 0.9]) {
          const ch = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.45), new THREE.MeshStandardMaterial({ color: "#4d6650" }));
          ch.position.set(cx, 0.24, cz);
          g.add(ch);
        }
      }
      break;
    }

    case "parterre": {
      const grav = new THREE.Mesh(new THREE.BoxGeometry(6, 0.08, 6), new THREE.MeshStandardMaterial({ map: getGroundTexture("gravel", p.gravel || "#e6dac2", "#c8b899", 5, [2, 2]), roughness: 0.92 }));
      grav.position.y = 0.04;
      g.add(grav);
      const bxMat = new THREE.MeshStandardMaterial({ color: "#345c34", roughness: 0.86 });
      for (const sx of [-1.8, 1.8]) {
        for (const sz of [-1.8, 1.8]) {
          const sq = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 2.1), bxMat);
          sq.position.set(sx, 0.25, sz);
          tagFoliage(sq, "#345c34", "#345c34", true);
          g.add(sq);
          const center = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), new THREE.MeshStandardMaterial({ color: "#6e944a", roughness: 0.9 }));
          center.position.set(sx, 0.25, sz);
          g.add(center);
        }
      }
      const urn = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: "#ede2c8", roughness: 0.72 }));
      urn.position.y = 0.48;
      g.add(urn);
      break;
    }

    case "vineyard": {
      for (let i = -2.5; i <= 2.5; i += 1.25) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.4, 6), matPool.wood);
        post.position.set(i, 0.7, 0);
        g.add(post);
      }
      const vine = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, 0.45), new THREE.MeshStandardMaterial({ color: "#527a37", roughness: 0.88 }));
      vine.position.y = 0.95;
      tagFoliage(vine, "#527a37", "#c4842f", false);
      g.add(vine);
      break;
    }

    case "beehive": {
      const hive = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.65), new THREE.MeshStandardMaterial({ color: p.accent || "#8fb0c4", roughness: 0.8 }));
      hive.position.y = 0.48;
      g.add(hive);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.75), new THREE.MeshStandardMaterial({ color: "#8c9298", metalness: 0.5 }));
      roof.position.y = 0.9;
      g.add(roof);
      break;
    }

    case "firepit": {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.45, 0.35, 14), matPool.iron);
      bowl.position.y = 0.35;
      g.add(bowl);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: "#ff9b3d" }));
      ember.position.y = 0.52;
      g.add(ember);
      break;
    }

    case "marquee": {
      const tent = new THREE.Mesh(new THREE.BoxGeometry(9, 2.8, 6), new THREE.MeshStandardMaterial({ color: "#f6f2e8", transparent: true, opacity: 0.78, roughness: 0.6 }));
      tent.position.y = 1.4;
      g.add(tent);
      const roof = buildHippedRoof(9.5, 6.5, 2.2, new THREE.MeshStandardMaterial({ color: "#faf6ec", roughness: 0.6 }));
      roof.position.y = 3.9;
      g.add(roof);
      break;
    }

    case "parasol": {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 8), matPool.wood);
      pole.position.y = 1.3;
      g.add(pole);
      const top = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.65, 8), new THREE.MeshStandardMaterial({ color: "#f0e7d1", roughness: 0.8 }));
      top.position.y = 2.65;
      g.add(top);
      break;
    }

    // ---------- LIVING ANIMALS ----------
    case "horse":
    case "cow":
    case "deer": {
      const scale = item.kind === "deer" ? 0.85 : 1.05;
      const bodyMat = new THREE.MeshStandardMaterial({ color: p.coat || "#7d4f2e", roughness: 0.82 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.75 * scale, 0.72 * scale, 1.85 * scale), bodyMat);
      body.position.y = 1.25 * scale;
      g.add(body);
      for (const sx of [-0.24, 0.24]) {
        for (const sz of [-0.68, 0.68]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.06 * scale, 1.0 * scale, 6), bodyMat);
          leg.position.set(sx * scale, 0.5 * scale, sz * scale);
          g.add(leg);
        }
      }
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.8 * scale, 0.36 * scale), bodyMat);
      neck.position.set(0, 1.75 * scale, 0.88 * scale);
      neck.rotation.x = 0.45;
      g.add(neck);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.32 * scale, 0.65 * scale), bodyMat);
      head.position.set(0, 2.08 * scale, 1.25 * scale);
      g.add(head);
      break;
    }

    case "sheep":
    case "dog":
    case "cat": {
      const sc = item.kind === "cat" ? 0.5 : (item.kind === "dog" ? 0.75 : 0.9);
      const mat = new THREE.MeshStandardMaterial({ color: p.coat || "#ebe6da", roughness: 0.9 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.46 * sc, 10, 8), mat);
      body.scale.set(0.85, 0.78, 1.35);
      body.position.y = 0.55 * sc;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24 * sc, 8, 8), mat);
      head.position.set(0, 0.78 * sc, 0.52 * sc);
      g.add(head);
      break;
    }

    case "swan":
    case "peacock": {
      const mat = new THREE.MeshStandardMaterial({ color: p.coat || "#faf8f4", roughness: 0.6 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), mat);
      body.scale.set(0.85, 0.7, 1.4);
      body.position.y = 0.28;
      g.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 8), mat);
      neck.position.set(0, 0.58, 0.38);
      g.add(neck);
      if (item.kind === "swan") g.userData.glide = true;
      break;
    }

    // ---------- VEHICLES ----------
    case "car_vintage":
    case "car_sedan":
    case "truck": {
      const col = new THREE.MeshStandardMaterial({ color: p.color || "#b83c32", roughness: 0.34, metalness: 0.25 });
      const len = item.kind === "truck" ? 5.2 : (item.kind === "car_sedan" ? 4.4 : 3.7);
      const chH = item.kind === "truck" ? 1.85 : 0.75;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, chH, len), col);
      body.position.y = chH / 2 + 0.38;
      g.add(body);
      if (item.kind !== "truck") {
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.68, len * 0.52), col);
        cab.position.set(0, chH + 0.7, -0.15);
        g.add(cab);
      }
      const wMat = new THREE.MeshStandardMaterial({ color: "#1d1f22", roughness: 0.9 });
      for (const sx of [-0.88, 0.88]) {
        for (const sz of [-len * 0.32, len * 0.32]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), wMat);
          wh.rotation.z = Math.PI / 2;
          wh.position.set(sx, 0.36, sz);
          g.add(wh);
        }
      }
      break;
    }

    case "tractor": {
      const col = new THREE.MeshStandardMaterial({ color: p.color || "#b8322a", roughness: 0.42, metalness: 0.3 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 2.6), col);
      body.position.y = 1.05;
      g.add(body);
      const wMat = new THREE.MeshStandardMaterial({ color: "#1e2024", roughness: 0.9 });
      for (const sx of [-0.85, 0.85]) {
        const rear = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.38, 16), wMat);
        rear.rotation.z = Math.PI / 2;
        rear.position.set(sx, 0.72, -0.65);
        g.add(rear);
        const front = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 12), wMat);
        front.rotation.z = Math.PI / 2;
        front.position.set(sx * 0.85, 0.38, 1.0);
        g.add(front);
      }
      break;
    }

    case "wheelbarrow": {
      const tub = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 1.0), matPool.wood);
      tub.position.y = 0.55;
      g.add(tub);
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 10), matPool.iron);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(0, 0.24, 0.6);
      g.add(wh);
      break;
    }

    default: {
      const fallback = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshStandardMaterial({ color: item.swatch || "#c4b698" }));
      fallback.position.y = 0.75;
      g.add(fallback);
    }
  }

  g.userData.catalogId = item.id;
  g.userData.kind = item.kind;
  g.userData.name = item.name;
  return shadow(g, item.kind !== "ground_tile", true);
}
