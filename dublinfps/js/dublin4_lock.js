// Dublin 4 Playable Boundary, 3-Tier Tile Lock, Battlefield Perimeter Checkpoints & Street-Level Hero Dressing
import * as THREE from 'three';

export const FULL_D4_TILES = new Set([
  'tile_google_hq',
  'tile_ringsend_aviva_3arena',
]);

export const BORDER_VISTA_TILES = new Set([
  'tile_grand_canal_square',
  'tile_merrion_baggot',
  'tile_ballsbridge_rds_sandymount',
  'tile_ranelagh_rathmines_canal',
]);

export const DUBLIN4_LANDMARK_IDS = new Set([
  'barrow_skybridge',
  'google_plaza',
  'bolands_mills',
  'bolands_twin_bridges',
  'grand_canal_quay',
  'dart_viaduct',
  'alliance_gasometer',
  'south_lotts',
  'ringsend_bridge',
  'aviva_stadium',
]);

// Compact core Dublin 4 combat zone (~0.73 km², 86% smaller than old 5.4 km² sprawl!):
// Tightly encloses Barrow St, Google Gordon House, Bolands Mills, Grand Canal Quay,
// South Lotts, Ringsend approach, and Aviva Stadium (529.3, 568.9).
export const DUBLIN4_POLYGON = [
  [-125, -185],
  [690, -185],
  [690, 715],
  [-125, 715],
];

// Fast bounding envelope with optional margin for filtering NPCs, trees, roads, details & parks
export function isInD4Envelope(x, z, pad = 0) {
  return x >= -125 - pad && x <= 690 + pad && z >= -185 - pad && z <= 715 + pad;
}

export function isInsideDublin4(x, z) {
  let inside = false;
  const poly = DUBLIN4_POLYGON;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) + 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function closestPointOnPolyEdge(x, z) {
  const poly = DUBLIN4_POLYGON;
  let bestD2 = Infinity;
  let bestX = x, bestZ = z;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0], az = poly[j][1];
    const bx = poly[i][0], bz = poly[i][1];
    const dx = bx - ax, dz = bz - az;
    const len2 = dx * dx + dz * dz;
    let t = len2 > 1e-8 ? ((x - ax) * dx + (z - az) * dz) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = ax + dx * t, cz = az + dz * t;
    const d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestX = cx;
      bestZ = cz;
    }
  }
  return { x: bestX, z: bestZ, dist: Math.sqrt(bestD2) };
}

export function distanceToDublin4Edge(x, z) {
  return closestPointOnPolyEdge(x, z).dist;
}

export function distanceOutsideDublin4(x, z) {
  if (isInsideDublin4(x, z)) return 0;
  return closestPointOnPolyEdge(x, z).dist;
}

export function getDublin4SectorName(x, z) {
  if (x >= -125 && x <= 140 && z >= -120 && z <= 185) {
    if (x >= -65 && x <= 25 && z >= -15 && z <= 65) return 'GOOGLE GORDON HOUSE • BARROW ST';
    if (z >= 60) return 'BARROW ST • SKYBRIDGE';
    return 'GRAND CANAL DOCK • D4';
  }
  if (x >= -125 && x <= 140 && z < -120) return 'BOLANDS MILLS • QUAY';
  if (x >= 240 && x <= 690 && z >= 340 && z <= 715) return 'AVIVA STADIUM • LANSDOWNE';
  if (x >= 280 && z < 340) return 'RINGSEND • GASWORKS';
  if (z >= 420 && x < 240) return 'BALLSBRIDGE • NORTH';
  return 'SOUTH LOTTS • DUBLIN 4';
}

export function clampToDublin4(pos, margin = 2.0) {
  const inside = isInsideDublin4(pos.x, pos.z);
  const edge = closestPointOnPolyEdge(pos.x, pos.z);
  let clamped = false;

  if (!inside) {
    // Push smoothly back inside the nearest Dublin 4 edge + margin
    const dx = edge.x - pos.x;
    const dz = edge.z - pos.z;
    const d = Math.hypot(dx, dz) || 1;
    // Determine inward normal toward center of D4 polygon
    const ix = edge.x + (dx / d) * margin;
    const iz = edge.z + (dz / d) * margin;
    if (isInsideDublin4(ix, iz)) {
      pos.x = ix;
      pos.z = iz;
    } else {
      // Fallback: clamp against compact D4 combat rectangle
      pos.x = Math.max(-125 + margin, Math.min(690 - margin, pos.x));
      pos.z = Math.max(-185 + margin, Math.min(715 - margin, pos.z));
    }
    clamped = true;
  } else if (edge.dist < margin) {
    // Gently keep margin away from hard perimeter
    const cx = pos.x - edge.x;
    const cz = pos.z - edge.z;
    const d = Math.hypot(cx, cz) || 1;
    const nx = edge.x + (cx / d) * margin;
    const nz = edge.z + (cz / d) * margin;
    if (isInsideDublin4(nx, nz)) {
      pos.x = nx;
      pos.z = nz;
      clamped = true;
    }
  }

  return {
    clamped,
    nearEdgeDist: isInsideDublin4(pos.x, pos.z) ? closestPointOnPolyEdge(pos.x, pos.z).dist : 0,
    sectorName: getDublin4SectorName(pos.x, pos.z),
  };
}

// ---------------------------------------------------------------------------
// Procedural PBR Textures for Battlefield Concrete Barriers & Warning Signs
// ---------------------------------------------------------------------------
function makeConcreteBarrierTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  // Base weathered Irish poured concrete
  ctx.fillStyle = '#9aa0a4';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 256;
    const v = 128 + Math.floor((Math.random() - 0.5) * 62);
    ctx.fillStyle = `rgba(${v},${v + 1},${v + 2},0.35)`;
    ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  // Damp vertical rain streaks & soot from bottom
  const gBot = ctx.createLinearGradient(0, 170, 0, 256);
  gBot.addColorStop(0, 'rgba(55,60,55,0)');
  gBot.addColorStop(1, 'rgba(38,42,38,0.58)');
  ctx.fillStyle = gBot;
  ctx.fillRect(0, 170, 512, 86);
  // Subtle red/white reflective hazard chevron stripe along upper face
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 34, 512, 34);
  ctx.clip();
  ctx.fillStyle = '#eaeaea';
  ctx.fillRect(0, 34, 512, 34);
  ctx.fillStyle = '#c82626';
  for (let x = -64; x < 580; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 68);
    ctx.lineTo(x + 28, 68);
    ctx.lineTo(x + 48, 34);
    ctx.lineTo(x + 20, 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Grime scratches over hazard stripe
  ctx.fillStyle = 'rgba(80,82,78,0.18)';
  for (let i = 0; i < 18; i++) {
    ctx.fillRect(Math.random() * 512, 32 + Math.random() * 36, 10 + Math.random() * 35, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRestrictedSignTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  // Brushed dark metal backing with weathered border
  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);
  // Hazard diagonal stripe band top & bottom
  ctx.save();
  ctx.beginPath(); ctx.rect(18, 18, 476, 36); ctx.clip();
  ctx.fillStyle = '#f59e0b'; ctx.fillRect(18, 18, 476, 36);
  ctx.fillStyle = '#111418';
  for (let x = 0; x < 540; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x + 24, 54); ctx.lineTo(x + 42, 18); ctx.lineTo(x + 18, 18); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ef4444';
  ctx.font = '900 50px "Barlow Condensed", Arial, sans-serif';
  ctx.fillText('RESTRICTED SECTOR', 256, 114);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 28px "Barlow Condensed", Arial, sans-serif';
  ctx.fillText('DUBLIN 4 COMBAT ZONE', 256, 158);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 24px "Barlow Condensed", Arial, sans-serif';
  ctx.fillText('ACCESS LOCKED  •  TURN BACK', 256, 204);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeJerseyBarrierGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.34, 0);
  shape.lineTo(0.34, 0);
  shape.lineTo(0.32, 0.14);
  shape.lineTo(0.16, 0.42);
  shape.lineTo(0.13, 1.05);
  shape.lineTo(-0.13, 1.05);
  shape.lineTo(-0.16, 0.42);
  shape.lineTo(-0.32, 0.14);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 3.1, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2 });
  geo.translate(0, 0, -1.55);
  geo.rotateY(Math.PI * 0.5); // Length along X axis (3.1m wide)
  // Fix UVs so front/back faces show hazard chevron stripe neatly across the top half
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + 1.55) / 3.1, y / 1.05);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------------------
// Perimeter Checkpoints & Street-Level Hero Props Builder
// ---------------------------------------------------------------------------
export class Dublin4PerimeterBuilder {
  constructor(scene, physics, groundY = 4.68, maxAniso = 8) {
    this.scene = scene;
    this.physics = physics;
    this.groundY = groundY;
    this.maxAniso = maxAniso;
    this.group = new THREE.Group();
    this.group.name = 'Dublin4PerimeterAndProps';
    this.scene.add(this.group);

    this.colliders = [];   // { x, z, hx, hz, cos, sin, h }
    this.raycastTargets = [];
    this.beaconMats = [];
    this.fogSprites = [];
    this.dustPoints = null;

    this._buildCheckpoints();
    this._buildRestrictedFogWalls();
    this._buildStreetHeroDressing();
    this._buildAmbientDust();
  }

  _buildCheckpoints() {
    const barrierTex = makeConcreteBarrierTex();
    barrierTex.anisotropy = this.maxAniso;
    const barrierMat = new THREE.MeshStandardMaterial({
      map: barrierTex,
      roughness: 0.88,
      metalness: 0.06,
      envMapIntensity: 0.65,
    });
    const barrierGeo = makeJerseyBarrierGeo();

    const signTex = makeRestrictedSignTex();
    signTex.anisotropy = this.maxAniso;
    const signFaceMat = new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.42,
      metalness: 0.35,
      emissive: new THREE.Color(0x2a1408),
      emissiveMap: signTex,
      emissiveIntensity: 0.45,
    });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.48, metalness: 0.78 });
    const sandbagMat = new THREE.MeshStandardMaterial({ color: 0x8b7b60, roughness: 0.96, metalness: 0.02 });
    const bagGeo = new THREE.BoxGeometry(0.68, 0.22, 0.34);
    const poleGeo = new THREE.CylinderGeometry(0.045, 0.05, 2.35, 8);
    poleGeo.translate(0, 1.175, 0);
    const signGeo = new THREE.BoxGeometry(2.55, 1.28, 0.07);
    const beaconGeo = new THREE.SphereGeometry(0.11, 10, 8);

    // Compact Dublin 4 street-level border checkpoints (facing INTO playable zone)
    const checkpoints = [
      // North border along Bolands / Grand Canal Quay / Gasworks (z = -180)
      { x: 5,    z: -180, yaw: 0,               count: 5 },
      { x: -86,  z: -180, yaw: 0,               count: 4 },
      { x: 185,  z: -180, yaw: 0,               count: 5 },
      { x: 420,  z: -180, yaw: 0,               count: 5 },
      // West border along Grand Canal / Pearse / Merrion approach (x = -120)
      { x: -120, z: 32,   yaw: Math.PI * 0.5,   count: 5 },
      { x: -120, z: 165,  yaw: Math.PI * 0.5,   count: 4 },
      { x: -120, z: 390,  yaw: Math.PI * 0.5,   count: 5 },
      { x: -120, z: 585,  yaw: Math.PI * 0.5,   count: 4 },
      // East border past Gasworks / Ringsend / Aviva East (x = 684)
      { x: 684,  z: -45,  yaw: -Math.PI * 0.5,  count: 4 },
      { x: 684,  z: 245,  yaw: -Math.PI * 0.5,  count: 5 },
      { x: 684,  z: 560,  yaw: -Math.PI * 0.5,  count: 5 },
      // South border behind Lansdowne / Aviva South (z = 708)
      { x: 160,  z: 708,  yaw: Math.PI,         count: 5 },
      { x: 420,  z: 708,  yaw: Math.PI,         count: 5 },
      { x: 590,  z: 708,  yaw: Math.PI,         count: 4 },
    ];

    for (const cp of checkpoints) {
      const y = this.physics ? this.physics.getSurfaceY(cp.x, cp.z, false) : this.groundY;
      const g = new THREE.Group();
      g.position.set(cp.x, y, cp.z);
      g.rotation.y = cp.yaw;

      const spacing = 3.22;
      const halfSpan = ((cp.count - 1) * spacing) * 0.5;
      for (let i = 0; i < cp.count; i++) {
        const bx = -halfSpan + i * spacing;
        const bMesh = new THREE.Mesh(barrierGeo, barrierMat);
        bMesh.position.set(bx, 0, 0);
        bMesh.castShadow = true;
        bMesh.receiveShadow = true;
        g.add(bMesh);
        this.raycastTargets.push(bMesh);

        // Pulsing amber beacon on outer & center barriers
        if (i === 0 || i === cp.count - 1 || i === Math.floor(cp.count / 2)) {
          const bMat = new THREE.MeshBasicMaterial({ color: 0xff9a1f });
          const beacon = new THREE.Mesh(beaconGeo, bMat);
          beacon.position.set(bx, 1.16, 0);
          g.add(beacon);
          this.beaconMats.push(bMat);
        }
      }

      // Sandbag defensive stacks flanking the center roadblock sign
      for (let side of [-1, 1]) {
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 2; col++) {
            const bag = new THREE.Mesh(bagGeo, sandbagMat);
            bag.position.set(side * (2.1 + col * 0.66) + (row % 2) * 0.25, 0.11 + row * 0.20, 0.58);
            bag.rotation.y = (row - 1) * 0.08 + side * 0.05;
            bag.castShadow = true;
            bag.receiveShadow = true;
            g.add(bag);
            this.raycastTargets.push(bag);
          }
        }
      }

      // Metal frame + Restricted Sector sign facing player inside Dublin 4
      const pL = new THREE.Mesh(poleGeo, steelMat); pL.position.set(-1.05, 0, 0.35); pL.castShadow = true;
      const pR = new THREE.Mesh(poleGeo, steelMat); pR.position.set(1.05, 0, 0.35); pR.castShadow = true;
      const signBoard = new THREE.Mesh(signGeo, signFaceMat);
      signBoard.position.set(0, 1.92, 0.35);
      signBoard.castShadow = true;
      g.add(pL, pR, signBoard);
      this.raycastTargets.push(signBoard);

      this.group.add(g);

      // Register oriented box collider for smooth player wall-sliding
      const cos = Math.cos(cp.yaw), sin = Math.sin(cp.yaw);
      this.colliders.push({
        x: cp.x,
        z: cp.z,
        hx: (cp.count * spacing) * 0.5 + 0.15,
        hz: 0.62,
        cos,
        sin,
        h: 1.5,
      });
    }
    this._checkpoints = checkpoints;
  }

  _buildRestrictedFogWalls() {
    // Soft billowing slate-grey winter fog banks sitting right outside every Dublin 4 checkpoint
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 126);
    g.addColorStop(0.0, 'rgba(66, 78, 92, 0.72)');
    g.addColorStop(0.45, 'rgba(54, 65, 78, 0.42)');
    g.addColorStop(1.0, 'rgba(48, 58, 70, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const mistTex = new THREE.CanvasTexture(c);

    for (const cp of (this._checkpoints || [])) {
      const y = this.physics ? this.physics.getSurfaceY(cp.x, cp.z, false) : this.groundY;
      // Outward direction AWAY from Dublin 4 (opposite of cp.yaw facing direction +Z)
      const ox = -Math.sin(cp.yaw);
      const oz = -Math.cos(cp.yaw);
      const tx = Math.cos(cp.yaw);
      const tz = -Math.sin(cp.yaw);
      for (let layer = 0; layer < 2; layer++) {
        const distOut = 9.0 + layer * 16.0;
        for (let k = -2; k <= 2; k++) {
          const mat = new THREE.SpriteMaterial({
            map: mistTex,
            transparent: true,
            opacity: layer === 0 ? 0.56 : 0.72,
            depthWrite: false,
          });
          const sp = new THREE.Sprite(mat);
          const bx = cp.x + ox * distOut + tx * (k * 10.5);
          const bz = cp.z + oz * distOut + tz * (k * 10.5);
          const by = y + 5.5 + (Math.abs(k) % 2) * 2.8 + layer * 2.0;
          sp.position.set(bx, by, bz);
          const sz = 28 + layer * 14;
          sp.scale.set(sz * 1.45, sz * 0.92, 1);
          this.group.add(sp);
          this.fogSprites.push({ sp, bx, by, bz, phase: k * 1.3 + layer * 2.1 + cp.x * 0.05 });
        }
      }
    }
  }

  _buildStreetHeroDressing() {
    // High-detail street-level Dublin 4 architectural dressing around Barrow St / Google Gordon House / Grand Canal Dock
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x7c8085, roughness: 0.90, metalness: 0.04 });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x382d24, roughness: 0.98 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2f5328, roughness: 0.86 });
    const hedgeLightMat = new THREE.MeshStandardMaterial({ color: 0x416e33, roughness: 0.82 });
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0xb9c2cc, roughness: 0.28, metalness: 0.86, envMapIntensity: 1.4 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.45, metalness: 0.72 });

    const planterGeo = new THREE.BoxGeometry(2.6, 0.62, 1.15);
    const soilGeo = new THREE.BoxGeometry(2.38, 0.10, 0.94);
    const shrubGeo = new THREE.DodecahedronGeometry(0.46, 1);
    const bollardGeo = new THREE.CylinderGeometry(0.068, 0.075, 0.92, 12);
    bollardGeo.translate(0, 0.46, 0);
    const ringGeo = new THREE.TorusGeometry(0.072, 0.014, 6, 12);
    ringGeo.rotateX(Math.PI * 0.5);

    const planterSpots = [
      // Dense Barrow St / Gordon House streetscape
      [-14, 34, 0], [-28, 36, 0.05], [-14, 62, 0], [-36, 74, 0.2],
      [-22, 98, 0], [-10, 14, -0.04], [-40, 18, 0.1], [-48, -28, 0],
      [-14, 78, 0], [-30, 82, 0.08], [-15, 48, 0], [-31, 52, -0.04],
      [-16, 4, 0], [-31, 6, 0.06], [-18, -16, 0], [-28, -32, 0.1],
      // Bolands / South Lotts / Grand Canal Quay
      [-8, -72, 0], [18, -110, 0.2], [44, 68, 0], [66, 86, 0.15],
      [96, 98, 0], [122, 134, -0.08], [28, -142, 0.12], [68, -118, 0],
      // Aviva / Lansdowne street approach
      [385, 512, 0], [412, 515, -0.1], [362, 468, 0.2], [448, 492, 0],
      [392, 566, 0.1], [430, 610, -0.05],
    ];

    for (const [px, pz, yaw] of planterSpots) {
      if (this.physics && (this.physics.isInRawWater(px, pz) || this.physics.isPointInsideBuilding(px, this.groundY + 0.8, pz, 1.5))) continue;
      const y = this.physics ? this.physics.getSurfaceY(px, pz, false) : this.groundY;
      const pg = new THREE.Group();
      pg.position.set(px, y, pz);
      pg.rotation.y = yaw;
      const box = new THREE.Mesh(planterGeo, concreteMat);
      box.position.y = 0.31;
      box.castShadow = true; box.receiveShadow = true;
      const soil = new THREE.Mesh(soilGeo, soilMat);
      soil.position.y = 0.60;
      pg.add(box, soil);
      for (let k = -1; k <= 1; k++) {
        const bush = new THREE.Mesh(shrubGeo, k === 0 ? hedgeLightMat : hedgeMat);
        bush.position.set(k * 0.68, 0.86 + (k === 0 ? 0.08 : 0), (k % 2) * 0.08);
        bush.scale.set(1.05, 0.78 + (k === 0 ? 0.16 : 0), 0.92);
        bush.castShadow = true; bush.receiveShadow = true;
        pg.add(bush);
      }
      this.group.add(pg);
      this.raycastTargets.push(box);
      this.colliders.push({
        x: px, z: pz, hx: 1.32, hz: 0.60,
        cos: Math.cos(yaw), sin: Math.sin(yaw), h: 0.75,
      });
    }

    // Stainless steel Barrow St / Gordon House security bollards (tighter spacing for street-level realism)
    const bollardCoords = [];
    for (let z = -22; z <= 98; z += 4.5) {
      bollardCoords.push([-12.5, z], [-34.5, z]);
    }
    const instCount = bollardCoords.length;
    const validBollards = bollardCoords.filter(([bx, bz]) => {
      if (!this.physics) return true;
      return !this.physics.isInRawWater(bx, bz) && !this.physics.isPointInsideBuilding(bx, this.groundY + 0.8, bz, 0.9);
    });
    if (validBollards.length > 0) {
      const bInst = new THREE.InstancedMesh(bollardGeo, bollardMat, validBollards.length);
      const rInst = new THREE.InstancedMesh(ringGeo, capMat, validBollards.length);
      bInst.castShadow = true; bInst.receiveShadow = true;
      const d = new THREE.Object3D();
      validBollards.forEach(([bx, bz], i) => {
        const y = this.physics ? this.physics.getSurfaceY(bx, bz, false) : this.groundY;
        d.position.set(bx, y, bz);
        d.rotation.set(0, 0, 0);
        d.updateMatrix();
        bInst.setMatrixAt(i, d.matrix);
        d.position.y = y + 0.76;
        d.updateMatrix();
        rInst.setMatrixAt(i, d.matrix);
      });
      bInst.instanceMatrix.needsUpdate = true;
      rInst.instanceMatrix.needsUpdate = true;
      this.group.add(bInst, rInst);
      this.raycastTargets.push(bInst);
    }
    void instCount;
  }

  _buildAmbientDust() {
    // Soft radial sprite texture so atmospheric motes NEVER render as hard square pixels
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0.0, 'rgba(255,250,240,0.9)');
    g.addColorStop(0.45, 'rgba(244,240,228,0.35)');
    g.addColorStop(1.0, 'rgba(244,240,228,0.0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
    const dustTex = new THREE.CanvasTexture(c);

    // Subtle sunlit micro-dust motes drifting around street level for atmospheric depth
    const count = 180;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = 0.6 + Math.random() * 6.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: dustTex,
      color: 0xf4f0e4,
      size: 0.085,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.dustPoints.frustumCulled = false;
    this.scene.add(this.dustPoints);
  }

  resolveBarricadeCollision(pos, radius = 0.44) {
    let hit = false;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      if (Math.abs(dx) > c.hx + c.hz + radius + 1 || Math.abs(dz) > c.hx + c.hz + radius + 1) continue;
      // Transform into local oriented box space
      const lx = dx * c.cos - dz * c.sin;
      const lz = dx * c.sin + dz * c.cos;
      const ex = c.hx + radius;
      const ez = c.hz + radius;
      if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
        const penX = ex - Math.abs(lx);
        const penZ = ez - Math.abs(lz);
        let nlx = lx, nlz = lz;
        if (penX < penZ) nlx = lx >= 0 ? ex : -ex;
        else nlz = lz >= 0 ? ez : -ez;
        // Back to world space
        pos.x = c.x + nlx * c.cos + nlz * c.sin;
        pos.z = c.z - nlx * c.sin + nlz * c.cos;
        hit = true;
      }
    }
    return hit;
  }

  getRaycastTargets() {
    return this.raycastTargets;
  }

  update(elapsed, playerPos, nightFactor = 0) {
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
    for (let i = 0; i < this.beaconMats.length; i++) {
      const on = Math.sin(elapsed * 5.2 + i * 0.9) > 0.15;
      this.beaconMats[i].color.setHex(on ? 0xffae24 : 0x5c2e08);
    }
    if (this.dustPoints && playerPos) {
      this.dustPoints.position.set(playerPos.x, this.groundY + Math.sin(elapsed * 0.35) * 0.25, playerPos.z);
      this.dustPoints.rotation.y = elapsed * 0.025;
      this.dustPoints.material.opacity = nightFactor > 0.4 ? 0.10 : 0.22 + pulse * 0.04;
    }
    for (let i = 0; i < this.fogSprites.length; i++) {
      const fs = this.fogSprites[i];
      fs.sp.position.x = fs.bx + Math.sin(elapsed * 0.28 + fs.phase) * 2.4;
      fs.sp.position.y = fs.by + Math.cos(elapsed * 0.22 + fs.phase) * 0.8;
    }
  }
}
