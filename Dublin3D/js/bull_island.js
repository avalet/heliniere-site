// Dublin 3D v37 — Showpiece North Bull Island UNESCO Biosphere Reserve & Dollymount Strand!
// Built on the exact satellite-verified (u, v) frame exported by physics.js (100% terrain/collider sync!):
//   - Seamless North Dublin Bay & Bull Lagoon animated GLSL water sheet closing the void past x=4134!
//   - Sculpted 96x48 coastal terrain: Royal Dublin & St. Anne's Golf Club links fairways/bunkers/lagoon pond,
//     undulating 5-10m marram-grass sand dunes, wide sweeping golden Dollymount Strand beach & animated white surf foam!
//   - Full continuous North Bull Wall granite breakwater from Wooden Bridge (3856,-2061) all the way out to
//     North Bull Emerald Lighthouse (5748,-521), complete with historic bathing shelters & Star of the Sea statue!
//   - Bull Island Causeway Road (from St. Anne's Park / Clontarf Rd to Dollymount Roundabout),
//     Royal Dublin & St. Anne's Clubhouses, Interpretive Centre, wooden dune boardwalks,
//     GPU-instanced coastal marram grass, parked beach camper vans, and animated colorful Dollymount kitesurfers!
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BULL_OX, BULL_OZ, BULL_UX, BULL_UZ, BULL_VX, BULL_VZ,
  bullIslandSurfaceY,
} from './physics.js?v=37';
import { enhanceCityMaterial } from './materials.js?v=36';

function uvToWorld(u, v) {
  return [
    BULL_OX + u * BULL_UX + v * BULL_VX,
    BULL_OZ + u * BULL_UZ + v * BULL_VZ,
  ];
}

function bullMinV(u) {
  if (u < 180.0) return -512.0 + (u / 180.0) * 95.0;
  if (u < 420.0) return -417.0 - ((u - 180.0) / 240.0) * 68.0;
  return -485.0;
}

function makeBullIslandPBRTexture(maxAniso = 8) {
  // 512x512 crisp tiled coastal grain texture (sand ripples + marram dune speckles + links turf variation)
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dcd7c8';
  ctx.fillRect(0, 0, 512, 512);
  let seed = 7331;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };
  // Wind-rippled sand & organic turf micro-striations
  for (let y = 0; y < 512; y += 3) {
    const shade = 212 + Math.floor(Math.sin(y * 0.28) * 14 + (rnd() - 0.5) * 12);
    ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 8})`;
    ctx.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 16000; i++) {
    const x = rnd() * 512, y = rnd() * 512;
    const s = 1 + rnd() * 2.6;
    const d = Math.floor(178 + rnd() * 68);
    ctx.fillStyle = `rgba(${d},${d - 3},${d - 10},0.48)`;
    ctx.fillRect(x, y, s, s);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeGraniteSeawallTexture(maxAniso = 8) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6c6e6b';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 4409;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };
  for (let r = 0; r < 12; r++) {
    const rh = 256 / 12;
    let x = 0;
    while (x < 256) {
      const bw = 20 + Math.floor(rnd() * 28);
      const g = Math.floor(88 + rnd() * 54);
      const moss = rnd() > 0.78 ? 10 : 0;
      ctx.fillStyle = `rgb(${g - moss},${g + Math.floor(moss * 0.6)},${g - 4 - moss})`;
      ctx.fillRect(x + 1.2, r * rh + 1.2, Math.min(bw, 256 - x) - 2.4, rh - 2.4);
      x += bw;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeSurfFoamTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);
  // Three soft undulating Irish Sea surf wave bands breaking onto Dollymount Strand
  for (const [cy, amp, thick, alpha] of [[24, 6, 12, 0.72], [66, 8, 16, 0.56], [104, 5, 10, 0.36]]) {
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 4) {
      const y = cy + Math.sin((x / 512) * Math.PI * 6) * amp + Math.cos((x / 512) * Math.PI * 14) * (amp * 0.35);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(242, 249, 255, ${alpha})`;
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(16, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBoxNI(w, h, d, cx, cy, cz, yaw = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (yaw) g.rotateY(yaw);
  g.translate(cx, cy, cz);
  const ni = g.index ? g.toNonIndexed() : g;
  if (ni !== g) g.dispose();
  return ni;
}

export class DublinBullIslandHero {
  constructor(scene, waterMgr, sharedUniforms, maxAniso = 8) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'DublinBullIslandHero';
    this.root.matrixAutoUpdate = false;
    this.scene.add(this.root);

    this.detailGroup = new THREE.Group();
    this.detailGroup.name = 'BullIslandDetails';
    this.detailGroup.matrixAutoUpdate = false;
    this.root.add(this.detailGroup);

    this.kites = [];
    this.surfMesh = null;
    this.surfTex = null;
    this.nbBeaconMat = null;
    this.nbBeamGroup = null;

    this._buildNorthBayWater(waterMgr);
    this._buildSculptedIslandTerrain(sharedUniforms, maxAniso);
    this._buildNorthBullWallAndLighthouse(sharedUniforms, maxAniso);
    this._buildCausewayAndBuildings(sharedUniforms, maxAniso);
    this._buildCoastalMarramAndBeachLife(sharedUniforms);
  }

  _buildNorthBayWater(waterMgr) {
    // Seamless North Dublin Bay & Bull Lagoon water sheet covering x: 4126..6750, z: -4200..-1025
    // (closes the missing ocean expanse past tile_clontarf_promenade_bull's x=4134.1 edge with 0 Z-fighting!)
    const waterMat = waterMgr ? waterMgr.getWaterMaterial() : new THREE.MeshStandardMaterial({
      color: 0x0b3648, roughness: 0.14, metalness: 0.25,
    });
    const wGeo = new THREE.PlaneGeometry(2640, 3200, 1, 1);
    wGeo.rotateX(-Math.PI / 2);
    wGeo.translate(5440, 2.38, -2615);
    this.bayWaterMesh = new THREE.Mesh(wGeo, waterMat);
    this.bayWaterMesh.matrixAutoUpdate = false;
    this.bayWaterMesh.receiveShadow = false;
    this.root.add(this.bayWaterMesh);
  }

  _buildSculptedIslandTerrain(sharedUniforms, maxAniso) {
    const segU = 96, segV = 48;
    const u0 = -6.0, u1 = 2445.0;
    const vMaxGlobal = 582.0;

    const verts = [];
    const colors = [];
    const uvs = [];
    const indices = [];

    const colMarsh  = new THREE.Color(0x5d6448); // Saltmarsh tidal mud & sea purslane
    const colLinks  = new THREE.Color(0x3a6f35); // Royal Dublin / St Anne's emerald links fairways
    const colGreen  = new THREE.Color(0x4b8c3c); // Bright manicured golf greens
    const colBunker = new THREE.Color(0xe5d6ae); // Crisp white-gold links sand traps
    const colDune   = new THREE.Color(0x887f58); // Marram-grass & coastal dune heath
    const colSandHi = new THREE.Color(0xdcc99c); // Dry wind-blown upper beach sand
    const colSandWt = new THREE.Color(0x9a8966); // Wet tidal Dollymount Strand sand
    const colRoad   = new THREE.Color(0x54575b); // Coastal path / Bull Wall approach
    const tmpCol    = new THREE.Color();

    for (let iv = 0; iv <= segV; iv++) {
      const fv = iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const fu = iu / segU;
        const u = u0 + fu * (u1 - u0);
        let minV = bullMinV(u);
        let maxV = vMaxGlobal;
        if (u > 2310.0) {
          const tf = (u - 2310.0) / 135.0;
          minV += tf * 260.0;
          maxV -= tf * 180.0;
        }
        const v = minV + fv * (maxV - minV);
        const [wx, wz] = uvToWorld(u, v);

        // Exact synced elevation from physics.js (sink outer shoreline skirt cleanly below waterY=2.40!)
        let wy = bullIslandSurfaceY(wx, wz);
        if (wy === null) wy = 2.05;
        if (iv === 0 || iv === segV || iu === segU) {
          wy = Math.min(wy, 2.05);
        }
        // Subtle golf-links pond depression around (u=380, v=-275) visible on satellite!
        const pd = Math.hypot((u - 385) / 58, (v + 275) / 42);
        if (pd < 1.0) {
          wy = Math.min(wy, 2.05 + pd * pd * 2.9);
        }

        verts.push(wx, wy, wz);
        uvs.push(fu, fv);

        // Satellite-accurate biome vertex coloring across all 4 Bull Island ecological zones!
        const n1 = Math.sin(u * 0.017 + v * 0.023) * Math.cos(u * 0.009 - v * 0.019);
        const n2 = Math.sin(u * 0.045 - v * 0.038);
        if (v > 420.0) {
          // Wide Dollymount Strand golden sand -> wet tidal shoreline!
          const bf = Math.min(1.0, Math.max(0.0, (v - 420.0) / 152.0));
          tmpCol.copy(colSandHi).lerp(colSandWt, Math.pow(bf, 1.55));
        } else if (v > 55.0) {
          // Sculpted marram-grass sand dunes with pale sandy dune blowouts!
          const blowout = Math.max(0, Math.min(1, (n1 * 0.55 + n2 * 0.45 - 0.15) * 1.45));
          const beachBlend = Math.min(1.0, Math.max(0.0, (v - 355.0) / 65.0));
          tmpCol.copy(colDune).lerp(colSandHi, Math.max(blowout * 0.72, beachBlend));
          // Slight emerald dune heather variation on crests
          if (wy > 7.4) tmpCol.lerp(colLinks, 0.18);
        } else if (v < minV + 82.0) {
          // Bull Lagoon saltmarsh mudflats & tidal channels
          const mf = Math.min(1.0, Math.max(0.0, (v - minV) / 82.0));
          tmpCol.copy(colMarsh).lerp(colLinks, mf * 0.78);
        } else {
          // Royal Dublin Golf Club (SW half) & St. Anne's Golf Club (NE half) fairways, greens & bunkers!
          const stripe = 0.5 + 0.5 * Math.sin(u * 0.042 + v * 0.016);
          tmpCol.copy(colLinks).lerp(colGreen, stripe * 0.45);
          // Crisp white-gold links bunkers scattered authentically across both courses
          const bNoise = Math.sin(u * 0.033 + 1.2) * Math.sin(v * 0.041 + 2.4);
          if (bNoise > 0.78 && u > 240 && u < 2060) {
            tmpCol.lerp(colBunker, 0.85);
          }
          // Royal Dublin entrance road running cleanly parallel to Bull Wall
          if (u < 62 && v < -120) {
            tmpCol.lerp(colRoad, 0.75);
          }
        }
        // Subtle natural variation
        const jit = 0.94 + 0.12 * (0.5 + 0.5 * n2);
        colors.push(tmpCol.r * jit, tmpCol.g * jit, tmpCol.b * jit);
      }
    }

    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        // Upward (+Y) winding (note U x V = -Y in XZ right-handed frame -> V x U = +Y!)
        indices.push(a, d, b, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const pbrTex = makeBullIslandPBRTexture(maxAniso);
    const terrainMat = new THREE.MeshStandardMaterial({
      map: pbrTex,
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.02,
    });
    if (sharedUniforms) enhanceCityMaterial(terrainMat, sharedUniforms, 'bull_island_terrain');

    this.terrainMesh = new THREE.Mesh(geo, terrainMat);
    this.terrainMesh.receiveShadow = true;
    this.terrainMesh.castShadow = false;
    this.terrainMesh.matrixAutoUpdate = false;
    this.root.add(this.terrainMesh);

    // Animated white Atlantic surf foam ribbon breaking gently along Dollymount Strand!
    this.surfTex = makeSurfFoamTexture();
    const surfMat = new THREE.MeshBasicMaterial({
      map: this.surfTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const surfGeo = new THREE.PlaneGeometry(2360, 58, 1, 1);
    surfGeo.rotateX(-Math.PI / 2);
    const surfYaw = Math.atan2(BULL_UX, BULL_UZ) - Math.PI * 0.5;
    surfGeo.rotateY(surfYaw);
    const [sx, sz] = uvToWorld(1180, 578);
    surfGeo.translate(sx, 2.52, sz);
    this.surfMesh = new THREE.Mesh(surfGeo, surfMat);
    this.surfMesh.matrixAutoUpdate = false;
    this.root.add(this.surfMesh);
  }

  _buildNorthBullWallAndLighthouse(sharedUniforms, maxAniso) {
    // Full continuous North Bull Wall granite pier: Wooden Bridge (3856,-2061) -> North Bull Lighthouse (5748,-521)!
    const wallLen = 2475.0;
    const wallYaw = Math.atan2(BULL_VX, BULL_VZ); // +Z aligned along V (SE toward Lighthouse)
    const startX = 3850.0, startZ = -2066.0;
    const midX = startX + BULL_VX * (wallLen * 0.5);
    const midZ = startZ + BULL_VZ * (wallLen * 0.5);

    const granTex = makeGraniteSeawallTexture(maxAniso);
    granTex.repeat.set(96, 2);
    const wallMat = new THREE.MeshStandardMaterial({
      map: granTex,
      color: 0xbcbab2,
      roughness: 0.88,
      metalness: 0.04,
    });
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x7a7e82,
      roughness: 0.86,
      metalness: 0.04,
    });
    if (sharedUniforms) {
      enhanceCityMaterial(wallMat, sharedUniforms, 'quay_granite');
      enhanceCityMaterial(deckMat, sharedUniforms, 'sidewalk_granite');
    }

    const wallGroup = new THREE.Group();
    wallGroup.matrixAutoUpdate = false;

    // Main granite breakwater core (wide road section to beach tip + narrower sea-pier out to lighthouse)
    const wallGeos = [
      // Battered stone armor rock base
      makeBoxNI(22.0, 2.5, wallLen, midX, 3.05, midZ, wallYaw),
      // Upper masonry seawall body
      makeBoxNI(14.5, 1.35, 1320.0, startX + BULL_VX * 660, 4.55, startZ + BULL_VZ * 660, wallYaw),
      makeBoxNI(10.8, 1.35, wallLen - 1320.0, startX + BULL_VX * (1320 + (wallLen - 1320) * 0.5), 4.55, startZ + BULL_VZ * (1320 + (wallLen - 1320) * 0.5), wallYaw),
    ];
    // Iconic 4 Bull Wall bathing shelters along the inner harbor side!
    for (const sAlong of [1080, 1280, 1480, 1720]) {
      const bx = startX + BULL_VX * sAlong - BULL_UX * 4.5;
      const bz = startZ + BULL_VZ * sAlong - BULL_UZ * 4.5;
      wallGeos.push(makeBoxNI(3.8, 2.7, 11.5, bx, 6.55, bz, wallYaw));
    }
    // Star of the Sea (Réalt na Mara) limestone pedestal standing in the water beside the Bull Wall!
    const stX = startX + BULL_VX * 1650 - BULL_UX * 22.0;
    const stZ = startZ + BULL_VZ * 1650 - BULL_UZ * 22.0;
    wallGeos.push(makeBoxNI(5.5, 4.2, 5.5, stX, 4.2, stZ, wallYaw));

    const mergedWall = mergeGeometries(wallGeos, false);
    wallGeos.forEach((g) => g.dispose());
    if (mergedWall) {
      const wm = new THREE.Mesh(mergedWall, wallMat);
      wm.receiveShadow = true;
      wm.matrixAutoUpdate = false;
      wallGroup.add(wm);
    }

    // Smooth paved pedestrian/road promenade deck on top of the Bull Wall (y = 5.26m)
    const deckGeo = makeBoxNI(9.2, 0.22, wallLen, midX, 5.24, midZ, wallYaw);
    const dm = new THREE.Mesh(deckGeo, deckMat);
    dm.receiveShadow = true;
    dm.matrixAutoUpdate = false;
    wallGroup.add(dm);

    // Iconic white Star of the Sea statue silhouette on top of the pedestal
    const statueMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.45 });
    const statueBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.92, 4.4, 10), statueMat);
    statueBody.position.set(stX, 8.4, stZ);
    statueBody.matrixAutoUpdate = false;
    statueBody.updateMatrix();
    wallGroup.add(statueBody);

    // North Bull Emerald Lighthouse at the outer tip (5748, -521)!
    const lhX = startX + BULL_VX * (wallLen - 8.0);
    const lhZ = startZ + BULL_VZ * (wallLen - 8.0);
    const lhGreenMat = new THREE.MeshStandardMaterial({ color: 0x0b7a4b, roughness: 0.42, metalness: 0.18 });
    const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.8, 4.2, 16), wallMat);
    lhBase.position.set(lhX, 4.3, lhZ);
    lhBase.matrixAutoUpdate = false; lhBase.updateMatrix();
    const lhTower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.8, 12.8, 16), lhGreenMat);
    lhTower.position.set(lhX, 12.6, lhZ);
    lhTower.matrixAutoUpdate = false; lhTower.updateMatrix();
    const lhDome = new THREE.Mesh(new THREE.SphereGeometry(2.65, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), lhGreenMat);
    lhDome.position.set(lhX, 20.6, lhZ);
    lhDome.matrixAutoUpdate = false; lhDome.updateMatrix();

    this.nbBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 2.8,
      roughness: 0.15,
    });
    const lhLantern = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.8, 14), this.nbBeaconMat);
    lhLantern.position.set(lhX, 19.8, lhZ);
    lhLantern.matrixAutoUpdate = false; lhLantern.updateMatrix();

    // Rotating emerald harbor beacon beam matching Poolbeg's golden beam across the shipping channel!
    this.nbBeamGroup = new THREE.Group();
    this.nbBeamGroup.position.set(lhX, 19.9, lhZ);
    const coneGeo = new THREE.ConeGeometry(22.0, 210.0, 14, 1, true);
    coneGeo.translate(0, -105.0, 0);
    coneGeo.rotateX(Math.PI / 2);
    this.nbBeamMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const b1 = new THREE.Mesh(coneGeo, this.nbBeamMat);
    const b2 = new THREE.Mesh(coneGeo, this.nbBeamMat);
    b2.rotation.y = Math.PI;
    this.nbBeamGroup.add(b1, b2);

    wallGroup.add(lhBase, lhTower, lhDome, lhLantern, this.nbBeamGroup);
    this.root.add(wallGroup);
  }

  _buildCausewayAndBuildings(sharedUniforms, maxAniso) {
    // 1. Bull Island Causeway Road connecting St. Anne's Park / Clontarf Rd (5250,-3650) -> Dollymount Strand (5810,-3180)!
    const cYaw = Math.atan2(BULL_VX, BULL_VZ);
    const cLen = 780.0;
    const cx0 = 5250.0, cz0 = -3650.0;
    const cmx = cx0 + BULL_VX * (cLen * 0.5), cmz = cz0 + BULL_VZ * (cLen * 0.5);

    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.85, metalness: 0.04 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8f8c84, roughness: 0.88 });
    const whitePlasterMat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.82 });
    const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x333c46, roughness: 0.72 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d6c4d, roughness: 0.88 });
    if (sharedUniforms) {
      enhanceCityMaterial(asphaltMat, sharedUniforms, 'ssot_asphalt');
      enhanceCityMaterial(stoneMat, sharedUniforms, 'bridge_granite');
      enhanceCityMaterial(whitePlasterMat, sharedUniforms, 'dublin_stucco');
      enhanceCityMaterial(slateRoofMat, sharedUniforms, 'slate_roof');
      enhanceCityMaterial(woodMat, sharedUniforms, 'bull_boardwalk');
    }

    const causewayStone = new THREE.Mesh(makeBoxNI(17.5, 2.8, cLen, cmx, 3.75, cmz, cYaw), stoneMat);
    causewayStone.receiveShadow = true; causewayStone.matrixAutoUpdate = false;
    const causewayDeck = new THREE.Mesh(makeBoxNI(12.2, 0.25, cLen, cmx, 5.18, cmz, cYaw), asphaltMat);
    causewayDeck.receiveShadow = true; causewayDeck.matrixAutoUpdate = false;
    this.detailGroup.add(causewayStone, causewayDeck);

    // 2. Architectural Coastal Buildings:
    //    - Royal Dublin Golf Club Clubhouse (u=195, v=-290)
    //    - St. Anne's Golf Club Clubhouse (u=1560, v=-215)
    //    - Bull Island UNESCO Interpretive Centre (u=2045, v=95)
    const wallGeos = [];
    const roofGeos = [];
    const woodGeos = [];
    const islandYaw = Math.atan2(BULL_UX, BULL_UZ);

    const addCoastalBuilding = (u, v, w, h, d, isTimber = false) => {
      const [bx, bz] = uvToWorld(u, v);
      const gy = bullIslandSurfaceY(bx, bz) || 5.05;
      const target = isTimber ? woodGeos : wallGeos;
      target.push(makeBoxNI(w, h, d, bx, gy + h * 0.5 - 0.3, bz, islandYaw));
      roofGeos.push(makeBoxNI(w + 1.4, 1.35, d + 1.4, bx, gy + h + 0.3, bz, islandYaw));
    };

    // Royal Dublin Golf Club (1885 — iconic white Edwardian clubhouse & veranda!)
    addCoastalBuilding(195, -285, 34, 7.2, 18, false);
    addCoastalBuilding(222, -296, 18, 5.2, 12, false);
    // St. Anne's Golf Club Clubhouse (NE links pavilion)
    addCoastalBuilding(1560, -215, 28, 6.2, 16, false);
    // Bull Island Interpretive Centre (UNESCO Biosphere timber visitor pavilion near Causeway!)
    addCoastalBuilding(2050, 95, 26, 5.6, 15, true);

    // 3. Timber Dune Boardwalks crossing the dunes from Golf/Causeway straight down onto Dollymount Strand!
    for (const bwU of [480, 1140, 1780, 2120]) {
      for (let v = 35; v <= 445; v += 24) {
        const [bx, bz] = uvToWorld(bwU, v);
        const by = (bullIslandSurfaceY(bx, bz) || 5.2) + 0.28;
        woodGeos.push(makeBoxNI(3.4, 0.28, 25.0, bx, by, bz, cYaw));
      }
    }

    const mountM = (geos, mat) => {
      if (!geos.length) return;
      const mg = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!mg) return;
      const m = new THREE.Mesh(mg, mat);
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      this.detailGroup.add(m);
    };
    mountM(wallGeos, whitePlasterMat);
    mountM(roofGeos, slateRoofMat);
    mountM(woodGeos, woodMat);
  }

  _buildCoastalMarramAndBeachLife(sharedUniforms) {
    const dummy = new THREE.Object3D();
    let seed = 8821;
    const rnd = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };

    // 1. 420 GPU-instanced coastal marram-grass & sea-buckthorn dune clumps (1 draw call!)
    const tuftParts = [];
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2;
      const g = new THREE.ConeGeometry(0.45, 1.55, 4);
      g.rotateZ(0.28);
      g.rotateY(ang);
      g.translate(Math.cos(ang) * 0.35, 0.65, Math.sin(ang) * 0.35);
      const ni = g.index ? g.toNonIndexed() : g;
      if (ni !== g) g.dispose();
      tuftParts.push(ni);
    }
    const tuftGeo = mergeGeometries(tuftParts, false);
    tuftParts.forEach((g) => g.dispose());
    const tuftMat = new THREE.MeshStandardMaterial({
      color: 0x7b874e,
      roughness: 0.92,
      metalness: 0.0,
    });
    if (sharedUniforms) enhanceCityMaterial(tuftMat, sharedUniforms, 'bull_marram');
    if (tuftGeo) {
      const COUNT = 420;
      const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, COUNT);
      inst.matrixAutoUpdate = false;
      const col = new THREE.Color();
      const palette = [0x78844c, 0x8f9458, 0x627442, 0xa89b66];
      let placed = 0;
      for (let i = 0; i < COUNT; i++) {
        const u = 60 + rnd() * 2240;
        const v = 55 + rnd() * 365;
        const [wx, wz] = uvToWorld(u, v);
        const wy = bullIslandSurfaceY(wx, wz);
        if (wy === null || wy < 4.5) continue;
        const sc = 0.75 + rnd() * 1.15;
        dummy.position.set(wx, wy - 0.12, wz);
        dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
        dummy.scale.set(sc, sc * (0.7 + rnd() * 0.6), sc);
        dummy.updateMatrix();
        inst.setMatrixAt(placed, dummy.matrix);
        col.setHex(palette[i % palette.length]);
        inst.setColorAt(placed, col);
        placed++;
      }
      inst.count = placed;
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      this.detailGroup.add(inst);
    }

    // 2. 18 Parked Surf Camper Vans & Cars along Dollymount Strand beach drive (1 draw call!)
    const vanGeo = new THREE.BoxGeometry(2.15, 2.05, 5.1);
    vanGeo.translate(0, 1.05, 0);
    const vanMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.25 });
    const vanInst = new THREE.InstancedMesh(vanGeo, vanMat, 18);
    vanInst.matrixAutoUpdate = false;
    const vanColors = [0xf8fafc, 0x38bdf8, 0xf59e0b, 0xef4444, 0x10b981, 0xe2e8f0];
    const vYaw = Math.atan2(BULL_VX, BULL_VZ);
    const vc = new THREE.Color();
    for (let i = 0; i < 18; i++) {
      const u = 180 + i * 110 + (rnd() - 0.5) * 40;
      const v = 444 + (rnd() - 0.5) * 14;
      const [wx, wz] = uvToWorld(u, v);
      const wy = bullIslandSurfaceY(wx, wz) || 4.65;
      dummy.position.set(wx, wy, wz);
      dummy.rotation.set(0, vYaw + (rnd() - 0.5) * 0.2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      vanInst.setMatrixAt(i, dummy.matrix);
      vc.setHex(vanColors[i % vanColors.length]);
      vanInst.setColorAt(i, vc);
    }
    vanInst.instanceMatrix.needsUpdate = true;
    if (vanInst.instanceColor) vanInst.instanceColor.needsUpdate = true;
    this.detailGroup.add(vanInst);

    // 3. 12 Animated Colorful Kitesurfers soaring over Dollymount Strand! (Iconic Dublin Bay sight!)
    const kiteGeo = new THREE.CylinderGeometry(3.2, 3.2, 2.1, 12, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
    kiteGeo.rotateZ(Math.PI * 0.5);
    const kitePalette = [0xff4fa3, 0x00f5d4, 0xfacc15, 0xf97316, 0x38bdf8, 0x22c55e];
    const kiteMats = kitePalette.map((hex) => new THREE.MeshStandardMaterial({
      color: hex, emissive: hex, emissiveIntensity: 0.22, roughness: 0.5, side: THREE.DoubleSide,
    }));
    const boardGeo = new THREE.BoxGeometry(0.65, 0.14, 1.85);
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });

    for (let i = 0; i < 12; i++) {
      const kGroup = new THREE.Group();
      const canopy = new THREE.Mesh(kiteGeo, kiteMats[i % kiteMats.length]);
      canopy.position.set(0, 14.5, 0);
      canopy.rotation.x = 0.48;
      const board = new THREE.Mesh(boardGeo, boardMat);
      board.position.set(0, 0.12, 0);
      kGroup.add(canopy, board);
      this.detailGroup.add(kGroup);
      this.kites.push({
        group: kGroup,
        canopy,
        uBase: 260 + i * 165,
        vBase: 588 + (i % 3) * 28,
        phase: i * 1.17,
        speed: 0.22 + (i % 4) * 0.05,
        span: 95 + (i % 3) * 45,
      });
    }
  }

  setTimeOfDay(timeId) {
    if (this.nbBeaconMat) {
      this.nbBeaconMat.emissiveIntensity = timeId === 'night' ? 3.2 : (timeId === 'golden' ? 2.0 : 0.8);
    }
    if (this.nbBeamMat) {
      this.nbBeamMat.opacity = timeId === 'night' ? 0.24 : (timeId === 'golden' ? 0.14 : 0.04);
    }
  }

  update(dt, elapsed, actorPos) {
    if (this.nbBeamGroup) {
      this.nbBeamGroup.rotation.y = elapsed * 0.78 + 1.4;
    }
    // Distance-cull fine Bull Island details when far away in City Centre / Phoenix Park (0 GPU cost!)
    const nearBull = !actorPos || (actorPos.x > 1250.0 && actorPos.z < 550.0);
    this.detailGroup.visible = nearBull;
    if (this.surfMesh) {
      this.surfMesh.visible = nearBull;
      if (nearBull && this.surfTex) {
        this.surfTex.offset.y = Math.sin(elapsed * 0.85) * 0.14;
        this.surfTex.offset.x = (elapsed * 0.018) % 1.0;
      }
    }
    if (!nearBull) return;

    // Glide the 12 Dollymount Strand kitesurfers smoothly along the surf!
    for (let i = 0; i < this.kites.length; i++) {
      const k = this.kites[i];
      const wave = Math.sin(elapsed * k.speed + k.phase);
      const u = k.uBase + wave * k.span;
      const v = k.vBase + Math.cos(elapsed * k.speed * 0.7 + k.phase) * 16.0;
      const [wx, wz] = uvToWorld(u, v);
      k.group.position.set(wx, 2.45, wz);
      const dir = Math.cos(elapsed * k.speed + k.phase) >= 0 ? 1 : -1;
      k.group.rotation.y = Math.atan2(BULL_UX * dir, BULL_UZ * dir);
      k.canopy.position.y = 13.8 + Math.sin(elapsed * 1.9 + k.phase) * 1.4;
      k.canopy.rotation.z = Math.sin(elapsed * 1.3 + k.phase) * 0.24;
    }
  }
}
