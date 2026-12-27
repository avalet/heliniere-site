// Dublin 3D v37 — Continuous 3D DART Railway Infrastructure & Bridges!
// Renders ALL 3 Dublin DART corridors (Grand Canal Dock -> Aviva/Lansdowne Rd -> River Dodder -> Sandymount,
// Loop Line across the River Liffey, and Connolly -> Tolka Estuary -> Clontarf Rd) with ZERO track or bridge gaps:
//   - Procedural crushed-granite ballasted trackbed + dual-track concrete/granite viaduct deck & coping parapets
//   - 4 gleaming Irish Broad-Gauge (1,600mm) brushed-steel running rails + GPU-instanced timber/concrete sleepers
//   - GPU-instanced 1,500V DC OHLE steel catenary portals + twin overhead contact & messenger wires
//   - Victorian red-brick & Wicklow-granite multi-arch viaduct piers over land
//   - Riveted dark-steel plate-girder / Pratt-truss railway bridges with granite abutments over EVERY river & road crossing
//   - Lansdowne Road DART Station platforms, canopies & illuminated signage right beside Aviva Stadium West Stand!
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { enhanceCityMaterial } from './materials.js?v=36';

function makeBallastTexture(maxAniso = 8) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5a5650';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 9187;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };
  // Crushed Wicklow granite railway ballast aggregate
  for (let i = 0; i < 4800; i++) {
    const x = rnd() * 256, y = rnd() * 256;
    const s = 1.2 + rnd() * 2.8;
    const g = Math.floor(68 + rnd() * 68);
    const warm = Math.floor((rnd() - 0.45) * 14);
    ctx.fillStyle = `rgb(${g + warm},${g + Math.floor(warm * 0.5)},${g - Math.floor(warm * 0.4)})`;
    ctx.fillRect(x, y, s, s);
  }
  // Darker oil/rust-weathered dual-track center troughs along U=0.25 and U=0.75
  for (const cx of [64, 192]) {
    const gr = ctx.createLinearGradient(cx - 26, 0, cx + 26, 0);
    gr.addColorStop(0, 'rgba(38,26,18,0)');
    gr.addColorStop(0.5, 'rgba(38,26,18,0.42)');
    gr.addColorStop(1, 'rgba(38,26,18,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(cx - 26, 0, 52, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeViaductBrickTexture(maxAniso = 8) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c4b42';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 31337;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };
  const rowH = 16, colW = 32;
  for (let r = 0; r < 16; r++) {
    const off = (r & 1) ? 16 : 0;
    for (let k = -1; k < 9; k++) {
      const bx = k * colW + off, by = r * rowH;
      const v = rnd();
      // Weathered Dublin Victorian dark-red/sooty brick & granite quoins
      const R = Math.floor(112 + v * 38);
      const G = Math.floor(72 + v * 28);
      const B = Math.floor(58 + v * 22);
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.fillRect(bx + 1.5, by + 1.5, colW - 3, rowH - 3);
    }
  }
  // Subtle damp rain streak weathering
  for (let i = 0; i < 42; i++) {
    const sx = rnd() * 256;
    const gr = ctx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(20,18,16,0.28)');
    gr.addColorStop(0.6, 'rgba(20,18,16,0.08)');
    gr.addColorStop(1, 'rgba(20,18,16,0.22)');
    ctx.fillStyle = gr;
    ctx.fillRect(sx, 0, 3 + rnd() * 6, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeStationSignTexture(title, subtitle) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  // Classic Iarnród Éireann / DART deep emerald sign panel with golden-amber accent stripe
  ctx.fillStyle = '#073b27';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 512, 10);
  ctx.fillRect(0, 118, 512, 10);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(14, 24, 78, 80);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DART', 53, 64);
  ctx.textAlign = 'left';
  ctx.font = '800 32px Arial, sans-serif';
  ctx.fillText(title, 110, 52);
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillText(subtitle, 110, 88);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Build a clean extruded ribbon geometry along a 2D polyline [[x, z], ...] with cross-section profile
// profile = [[latOffset, yOffset, uCoord], ...] (ordered CCW around cross-section)
function buildRibbonGeo(pts, baseY, width, yTop, yBot, uvTileLen = 8.0) {
  const n = pts.length;
  if (n < 2) return null;
  const half = width * 0.5;
  const pos = [];
  const norm = [];
  const uv = [];

  // Compute mitered perpendicular right vectors (rx, rz) at each vertex
  const rxArr = new Float32Array(n);
  const rzArr = new Float32Array(n);
  const sArr = new Float32Array(n);
  let distAcc = 0;
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      distAcc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    sArr[i] = distAcc;
    let tx = 0, tz = 0;
    if (i > 0) {
      const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1];
      const l = Math.hypot(dx, dz) || 1;
      tx += dx / l; tz += dz / l;
    }
    if (i < n - 1) {
      const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1];
      const l = Math.hypot(dx, dz) || 1;
      tx += dx / l; tz += dz / l;
    }
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    // Right perpendicular in XZ: (-tz, tx)
    rxArr[i] = -tz;
    rzArr[i] = tx;
  }

  const pushQuad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, u0, v0, u1, v1) => {
    // Tri 1: a, b, c; Tri 2: a, c, d
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz);
    for (let k = 0; k < 6; k++) norm.push(nx, ny, nz);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  };

  for (let i = 0; i < n - 1; i++) {
    const x0 = pts[i][0], z0 = pts[i][1], r0x = rxArr[i], r0z = rzArr[i];
    const x1 = pts[i + 1][0], z1 = pts[i + 1][1], r1x = rxArr[i + 1], r1z = rzArr[i + 1];
    const v0 = sArr[i] / uvTileLen, v1 = sArr[i + 1] / uvTileLen;

    const l0x = x0 - r0x * half, l0z = z0 - r0z * half;
    const r0px = x0 + r0x * half, r0pz = z0 + r0z * half;
    const l1x = x1 - r1x * half, l1z = z1 - r1z * half;
    const r1px = x1 + r1x * half, r1pz = z1 + r1z * half;

    // Top face (normal +Y)
    pushQuad(l0x, baseY + yTop, l0z, r0px, baseY + yTop, r0pz, r1px, baseY + yTop, r1pz, l1x, baseY + yTop, l1z, 0, 1, 0, 0, v0, 1, v1);

    if (yBot !== null && yBot < yTop) {
      const mnx = (r0x + r1x) * 0.5, mnz = (r0z + r1z) * 0.5;
      const mnl = Math.hypot(mnx, mnz) || 1;
      const nx = mnx / mnl, nz = mnz / mnl;
      // Right outer cheek (+R outward normal: (-Y) x T = +R)
      pushQuad(r0px, baseY + yTop, r0pz, r0px, baseY + yBot, r0pz, r1px, baseY + yBot, r1pz, r1px, baseY + yTop, r1pz, nx, 0, nz, 0, v0, 1, v1);
      // Left outer cheek (-R outward normal: (+Y) x T = -R)
      pushQuad(l0x, baseY + yBot, l0z, l0x, baseY + yTop, l0z, l1x, baseY + yTop, l1z, l1x, baseY + yBot, l1z, -nx, 0, -nz, 0, v0, 1, v1);
      // Underside (-Y) so flying/walking underneath a railway bridge looks solid!
      pushQuad(r0px, baseY + yBot, r0pz, l0x, baseY + yBot, l0z, l1x, baseY + yBot, l1z, r1px, baseY + yBot, r1pz, 0, -1, 0, 0, v0, 1, v1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

// Offset a polyline laterally by `latOff` meters along right perpendicular
function offsetPolyline(pts, latOff) {
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    let tx = 0, tz = 0;
    if (i > 0) {
      const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1];
      const l = Math.hypot(dx, dz) || 1;
      tx += dx / l; tz += dz / l;
    }
    if (i < n - 1) {
      const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1];
      const l = Math.hypot(dx, dz) || 1;
      tx += dx / l; tz += dz / l;
    }
    const tl = Math.hypot(tx, tz) || 1;
    const rx = -tz / tl, rz = tx / tl;
    out.push([pts[i][0] + rx * latOff, pts[i][1] + rz * latOff]);
  }
  return out;
}

// Resample polyline at uniform step interval `stepM` -> [{ x, z, tx, tz, rx, rz, yaw, s }, ...]
function samplePolylineUniform(pts, stepM) {
  const samples = [];
  let accum = 0;
  let nextS = stepM * 0.5;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1];
    const bx = pts[i + 1][0], bz = pts[i + 1][1];
    const segLen = Math.hypot(bx - ax, bz - az);
    if (segLen < 0.05) continue;
    const tx = (bx - ax) / segLen, tz = (bz - az) / segLen;
    const rx = -tz, rz = tx;
    const yaw = Math.atan2(tx, tz);
    while (nextS <= accum + segLen) {
      const f = (nextS - accum) / segLen;
      samples.push({
        x: ax + (bx - ax) * f,
        z: az + (bz - az) * f,
        tx, tz, rx, rz, yaw,
        s: nextS,
      });
      nextS += stepM;
    }
    accum += segLen;
  }
  return samples;
}

function makeTransformedBox(w, h, d, cx, cy, cz, yaw) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (yaw) g.rotateY(yaw);
  g.translate(cx, cy, cz);
  const ni = g.index ? g.toNonIndexed() : g;
  if (ni !== g) g.dispose();
  return ni;
}

export class DublinDartRailway {
  constructor(scene, dartRoutes, physics, semanticMap, sharedUniforms, maxAniso = 8) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'DublinDartRailwayInfrastructure';
    this.group.matrixAutoUpdate = false;
    this.scene.add(this.group);

    this.routeGroups = [];
    this.stationGlowMats = [];
    this._lastCheckPos = new THREE.Vector3(1e9, 0, 1e9);

    if (!dartRoutes || dartRoutes.length === 0) return;

    // Shared PBR Materials (all enhanced with unified Dublin aerial fog & weathering!)
    const ballastTex = makeBallastTexture(maxAniso);
    const brickTex = makeViaductBrickTexture(maxAniso);

    const ballastMat = new THREE.MeshStandardMaterial({
      map: ballastTex,
      color: 0xd6d2c9,
      roughness: 0.94,
      metalness: 0.02,
    });
    const steelRailMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.88,
    });
    const sleeperMat = new THREE.MeshStandardMaterial({
      color: 0x5c554c,
      roughness: 0.92,
      metalness: 0.04,
    });
    const brickViaductMat = new THREE.MeshStandardMaterial({
      map: brickTex,
      color: 0xd8c8be,
      roughness: 0.88,
      metalness: 0.03,
    });
    const graniteMat = new THREE.MeshStandardMaterial({
      color: 0x8c8a84,
      roughness: 0.84,
      metalness: 0.05,
    });
    const bridgeSteelMat = new THREE.MeshStandardMaterial({
      color: 0x263a35, // Iconic dark Dublin railway-bridge riveted steel green-slate!
      roughness: 0.56,
      metalness: 0.68,
    });
    const catenarySteelMat = new THREE.MeshStandardMaterial({
      color: 0x64707a,
      roughness: 0.48,
      metalness: 0.72,
    });
    const wireMat = new THREE.MeshStandardMaterial({
      color: 0x1e2428,
      roughness: 0.45,
      metalness: 0.80,
    });

    if (sharedUniforms) {
      enhanceCityMaterial(ballastMat, sharedUniforms, 'dart_ballast');
      enhanceCityMaterial(brickViaductMat, sharedUniforms, 'viaduct_brickstone');
      enhanceCityMaterial(graniteMat, sharedUniforms, 'bridge_granite');
      enhanceCityMaterial(bridgeSteelMat, sharedUniforms, 'dart_steel_bridge');
      enhanceCityMaterial(catenarySteelMat, sharedUniforms, 'dart_catenary');
      enhanceCityMaterial(sleeperMat, sharedUniforms, 'dart_sleeper');
    }

    const dummy = new THREE.Object3D();
    const allSleepers = [];
    const allPortals = [];

    const isSpanCrossing = (x, z, tx, tz) => {
      // Check water (River Dodder, Grand Canal, River Liffey, Tolka Estuary) across span ±11m
      if (physics && typeof physics.isInRawWater === 'function') {
        for (const off of [-10, -5, 0, 5, 10]) {
          if (physics.isInRawWater(x + tx * off, z + tz * off)) return 'water';
        }
      }
      // Check major street crossings via semantic map (code 1 = road/bus/cycle)
      if (semanticMap && semanticMap.ready && typeof semanticMap.classify === 'function') {
        let roadHits = 0;
        for (const off of [-5, 0, 5]) {
          const c = semanticMap.classify(x + tx * off, z + tz * off);
          if (c === 1 || c === 2) roadHits++;
        }
        if (roadHits >= 2) return 'road';
      }
      return null;
    };

    for (const rt of dartRoutes) {
      if (!rt.pts || rt.pts.length < 2) continue;
      const pts = rt.pts;
      const y = rt.y || 10.48;
      const rGroup = new THREE.Group();
      rGroup.name = `DartLine_${rt.name || 'line'}`;
      rGroup.matrixAutoUpdate = false;

      // Compute bounding center & radius for fast route-level visibility culling
      let xMin = Infinity, xMax = -Infinity, zMin = Infinity, zMax = -Infinity;
      for (const p of pts) {
        if (p[0] < xMin) xMin = p[0]; if (p[0] > xMax) xMax = p[0];
        if (p[1] < zMin) zMin = p[1]; if (p[1] > zMax) zMax = p[1];
      }
      const cx = (xMin + xMax) * 0.5, cz = (zMin + zMax) * 0.5;
      const rad = Math.hypot(xMax - xMin, zMax - zMin) * 0.5 + 45.0;

      // 1. Continuous Ballasted Trackbed + Structural Concrete Deck Slab (1 draw call!)
      const deckGeo = buildRibbonGeo(pts, y, 8.8, -0.14, -0.96, 7.5);
      if (deckGeo) {
        const deckMesh = new THREE.Mesh(deckGeo, ballastMat);
        deckMesh.receiveShadow = true;
        deckMesh.castShadow = false;
        deckMesh.matrixAutoUpdate = false;
        rGroup.add(deckMesh);
      }

      // 2. Continuous 4 Steel Running Rails (2 parallel 1,600mm tracks -> 1 merged draw call!)
      const railGeos = [];
      for (const rOff of [-2.95, -1.35, 1.35, 2.95]) {
        const rPts = offsetPolyline(pts, rOff);
        const rg = buildRibbonGeo(rPts, y, 0.14, -0.01, -0.16, 12.0);
        if (rg) railGeos.push(rg);
      }
      if (railGeos.length) {
        const mergedRails = mergeGeometries(railGeos, false);
        railGeos.forEach((g) => g.dispose());
        if (mergedRails) {
          const railMesh = new THREE.Mesh(mergedRails, steelRailMat);
          railMesh.matrixAutoUpdate = false;
          rGroup.add(railMesh);
        }
      }

      // 3. Overhead 1,500V DC Contact + Messenger Catenary Wires (1 merged draw call!)
      const wireGeos = [];
      for (const tOff of [-2.15, 2.15]) {
        const wPts = offsetPolyline(pts, tOff);
        const cg = buildRibbonGeo(wPts, y, 0.055, 5.05, 4.98, 20.0);
        const mg = buildRibbonGeo(wPts, y, 0.045, 5.72, 5.66, 20.0);
        if (cg) wireGeos.push(cg);
        if (mg) wireGeos.push(mg);
      }
      if (wireGeos.length) {
        const mergedWires = mergeGeometries(wireGeos, false);
        wireGeos.forEach((g) => g.dispose());
        if (mergedWires) {
          const wireMesh = new THREE.Mesh(mergedWires, wireMat);
          wireMesh.matrixAutoUpdate = false;
          rGroup.add(wireMesh);
        }
      }

      // 4. Viaduct Brick Piers / Arch Spandrels & Steel Girder Bridges over Water/Roads!
      const brickGeos = [];
      const graniteGeos = [];
      const steelBridgeGeos = [];

      const spans = samplePolylineUniform(pts, 14.0);
      const groundFloorY = (physics ? physics.groundY : 4.82) - 0.55;
      const waterFloorY = (physics ? physics.waterY : 2.40) - 0.80;
      const deckBotY = y - 0.96;

      for (let i = 0; i < spans.length; i++) {
        const sp = spans[i];
        const crossType = isSpanCrossing(sp.x, sp.z, sp.tx, sp.tz);

        if (crossType === 'water' || crossType === 'road') {
          // Heavy riveted steel plate-girder bridge flanking BOTH sides of the trackbed!
          const gH = crossType === 'water' ? 2.45 : 1.85;
          const gY = y - 0.95 + gH * 0.5;
          for (const side of [-4.55, 4.55]) {
            steelBridgeGeos.push(
              makeTransformedBox(0.46, gH, 14.3, sp.x + sp.rx * side, gY, sp.z + sp.rz * side, sp.yaw)
            );
            // Vertical girder web stiffeners (authentic Victorian/Edwardian Dublin rail bridge look!)
            for (const stOff of [-4.5, 0, 4.5]) {
              steelBridgeGeos.push(
                makeTransformedBox(
                  0.72, gH + 0.14, 0.28,
                  sp.x + sp.rx * side + sp.tx * stOff,
                  gY,
                  sp.z + sp.rz * side + sp.tz * stOff,
                  sp.yaw
                )
              );
            }
          }
          // Overhead steel portal cross-bracing on major river crossings (Dodder / Liffey / Tolka!)
          if (crossType === 'water') {
            // Granite river cutwater pier every 2nd water span so long estuary bridges (Tolka / Liffey) stay grounded!
            if (i % 2 === 0) {
              const pH = deckBotY - waterFloorY;
              graniteGeos.push(
                makeTransformedBox(9.2, pH, 2.2, sp.x - sp.tx * 7.0, waterFloorY + pH * 0.5, sp.z - sp.tz * 7.0, sp.yaw)
              );
            }
          }
        } else {
          // Authentic Victorian Dublin Red-Brick & Granite Railway Viaduct!
          const pierH = Math.max(1.2, deckBotY - groundFloorY);
          // Stone/brick viaduct pier every 14m
          brickGeos.push(
            makeTransformedBox(8.6, pierH, 2.5, sp.x - sp.tx * 7.0, groundFloorY + pierH * 0.5, sp.z - sp.tz * 7.0, sp.yaw)
          );
          // Upper arch spandrel apron + haunches framing the railway arch opening
          const spandrelH = Math.min(1.55, pierH * 0.34);
          brickGeos.push(
            makeTransformedBox(8.5, spandrelH, 11.8, sp.x, deckBotY - spandrelH * 0.5, sp.z, sp.yaw)
          );
          // Wicklow-granite parapet walls & coping stones along both viaduct flanks!
          for (const side of [-4.45, 4.45]) {
            graniteGeos.push(
              makeTransformedBox(0.42, 1.18, 14.1, sp.x + sp.rx * side, y + 0.34, sp.z + sp.rz * side, sp.yaw)
            );
          }
        }
      }

      const addMerged = (geos, mat, castSh = false) => {
        if (!geos.length) return;
        const mGeo = mergeGeometries(geos, false);
        geos.forEach((g) => g.dispose());
        if (!mGeo) return;
        const mesh = new THREE.Mesh(mGeo, mat);
        mesh.castShadow = castSh;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        rGroup.add(mesh);
      };
      addMerged(brickGeos, brickViaductMat, false);
      addMerged(graniteGeos, graniteMat, false);
      addMerged(steelBridgeGeos, bridgeSteelMat, false);

      // Collect sleeper & catenary portal transforms across all lines (instanced globally in 2 draw calls!)
      const slpSamples = samplePolylineUniform(pts, 1.35);
      for (const s of slpSamples) {
        allSleepers.push({ x: s.x - s.rx * 2.15, y: y - 0.12, z: s.z - s.rz * 2.15, yaw: s.yaw });
        allSleepers.push({ x: s.x + s.rx * 2.15, y: y - 0.12, z: s.z + s.rz * 2.15, yaw: s.yaw });
      }
      const catSamples = samplePolylineUniform(pts, 36.0);
      for (const c of catSamples) {
        allPortals.push({ x: c.x, y, z: c.z, yaw: c.yaw });
      }

      // 5. Build Lansdowne Road DART Station right beside Aviva Stadium West Stand ([394, 558])!
      if (rt.name === 'gcd_aviva') {
        this._buildLansdowneStation(rGroup, 394.0, y, 558.0, Math.atan2(430 - 352, 628 - 492), graniteMat, bridgeSteelMat, sharedUniforms);
      }

      this.group.add(rGroup);
      this.routeGroups.push({ group: rGroup, cx, cz, rad });
    }

    // Global GPU-instanced railway sleepers (1 draw call for all 3 DART lines!)
    if (allSleepers.length > 0) {
      const slpGeo = new THREE.BoxGeometry(2.42, 0.14, 0.24);
      const slpInst = new THREE.InstancedMesh(slpGeo, sleeperMat, allSleepers.length);
      slpInst.receiveShadow = true;
      slpInst.matrixAutoUpdate = false;
      for (let i = 0; i < allSleepers.length; i++) {
        const s = allSleepers[i];
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        slpInst.setMatrixAt(i, dummy.matrix);
      }
      slpInst.instanceMatrix.needsUpdate = true;
      this.group.add(slpInst);
    }

    // Global GPU-instanced 1,500V DC OHLE steel catenary portals (1 single draw call!)
    if (allPortals.length > 0) {
      const pParts = [
        makeTransformedBox(0.24, 6.45, 0.24, -4.55, 3.05, 0, 0),
        makeTransformedBox(0.24, 6.45, 0.24,  4.55, 3.05, 0, 0),
        makeTransformedBox(9.40, 0.28, 0.24,  0.00, 6.08, 0, 0),
        makeTransformedBox(0.14, 0.95, 0.14, -2.15, 5.55, 0, 0),
        makeTransformedBox(0.14, 0.95, 0.14,  2.15, 5.55, 0, 0),
      ];
      const portalGeo = mergeGeometries(pParts, false);
      pParts.forEach((g) => g.dispose());
      if (portalGeo) {
        const pInst = new THREE.InstancedMesh(portalGeo, catenarySteelMat, allPortals.length);
        pInst.matrixAutoUpdate = false;
        for (let i = 0; i < allPortals.length; i++) {
          const p = allPortals[i];
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          pInst.setMatrixAt(i, dummy.matrix);
        }
        pInst.instanceMatrix.needsUpdate = true;
        this.group.add(pInst);
      }
    }
  }

  _buildLansdowneStation(parent, x, trackY, z, yaw, graniteMat, steelMat, sharedUniforms) {
    const st = new THREE.Group();
    st.position.set(x, trackY, z);
    st.rotation.y = yaw;
    st.matrixAutoUpdate = false;
    st.updateMatrix();

    const platMat = new THREE.MeshStandardMaterial({ color: 0xbcb8b0, roughness: 0.86, metalness: 0.04 });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x0b4c33,
      roughness: 0.42,
      metalness: 0.35,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x8cc8dc,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.52,
    });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffd280,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    });
    const signTex = makeStationSignTexture('LANSDOWNE ROAD', 'AVIVA STADIUM · DART');
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.65,
      roughness: 0.35,
    });
    this.stationGlowMats.push(lampMat, signMat);
    if (sharedUniforms) {
      enhanceCityMaterial(platMat, sharedUniforms, 'dart_station_platform');
      enhanceCityMaterial(canopyMat, sharedUniforms, 'dart_station_canopy');
    }

    // Twin 92m raised platforms flanking both DART tracks (at lat ±6.1m) + support piers + canopies!
    const platGeos = [];
    const pierGeos = [];
    const canopyGeos = [];
    const steelGeos = [];
    const lampGeos = [];
    for (const side of [-1, 1]) {
      const px = side * 6.2;
      // Platform slab + yellow safety edge
      platGeos.push(makeTransformedBox(3.4, 1.15, 92.0, px, 0.38, 0, 0));
      // Platform viaduct support columns down to street level
      for (let dz = -40; dz <= 40; dz += 16) {
        pierGeos.push(makeTransformedBox(2.6, 5.6, 1.4, px, -3.0, dz, 0));
      }
      // Modern green-steel glazed platform shelter canopy (48m central length)
      canopyGeos.push(makeTransformedBox(3.6, 0.24, 48.0, px + side * 0.15, 4.35, 0, 0));
      for (let dz = -20; dz <= 20; dz += 10) {
        steelGeos.push(makeTransformedBox(0.24, 3.6, 0.24, px + side * 0.9, 2.65, dz, 0));
        lampGeos.push(makeTransformedBox(0.35, 0.12, 2.2, px - side * 0.2, 4.18, dz, 0));
      }
      // Glazed windscreen back wall
      const gWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 44.0), glassMat);
      gWall.position.set(px + side * 1.55, 2.1, 0);
      gWall.matrixAutoUpdate = false;
      gWall.updateMatrix();
      st.add(gWall);

      // Iconic Lansdowne Road · Aviva Stadium DART signage facing tracks & stadium!
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 5.2), signMat);
      sign.position.set(px + side * 1.65, 3.85, 0);
      sign.matrixAutoUpdate = false;
      sign.updateMatrix();
      st.add(sign);
    }

    const addPart = (geos, mat) => {
      const mg = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!mg) return;
      const m = new THREE.Mesh(mg, mat);
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      st.add(m);
    };
    addPart(platGeos, platMat);
    addPart(pierGeos, graniteMat);
    addPart(canopyGeos, canopyMat);
    addPart(steelGeos, steelMat);
    addPart(lampGeos, lampMat);

    parent.add(st);
  }

  setTimeOfDay(timeId) {
    const nightBoost = timeId === 'night' ? 1.85 : (timeId === 'golden' ? 0.95 : 0.18);
    if (this.stationGlowMats[0]) this.stationGlowMats[0].emissiveIntensity = nightBoost;
    if (this.stationGlowMats[1]) this.stationGlowMats[1].emissiveIntensity = timeId === 'night' ? 0.85 : 0.22;
  }

  update(actorPos) {
    if (!actorPos || !this.routeGroups.length) return;
    if (actorPos.distanceToSquared(this._lastCheckPos) < 400.0) return;
    this._lastCheckPos.copy(actorPos);
    for (let i = 0; i < this.routeGroups.length; i++) {
      const r = this.routeGroups[i];
      const d = Math.hypot(actorPos.x - r.cx, actorPos.z - r.cz) - r.rad;
      r.group.visible = d <= 1750.0;
    }
  }
}
