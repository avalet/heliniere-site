// Dublin 4 Army Checkpoints, Tactical Vehicles & 30 New Photoscanned CC0 Poly Haven Assets (v19)
// Combines:
//   1. Procedural PBR military fortifications & vehicles (0 MB repo cost!):
//      - Armored Tactical 4x4 Trucks / APCs (olive drab & urban slate, bullbar, roof hatch, beacons)
//      - Hesco Bastion gabion walls & stacked sandbag cover bunkers
//      - Elevated Steel Watchtowers with slowly sweeping searchlight cones
//      - Olive Drab Military Field Command Tents with emerald interior ops light
//      - Czech Hedgehog X-barricades, concertina wire coils & blinking comms masts
//   2. Lazy-streamed real downloaded CC0 Poly Haven GLBs from ./assets/army_pack/ (30 unique items!):
//      - Army: wooden_military_crate, old_military_compressor, metal_jerrycan, portable_generator,
//              portable_searchlight, flood_lights, vintage_radio_transceiver, Megaphone_01,
//              medical_box, old_gas_mask, bolt_action_rifle_7_62, metal_detector, signal_flashlight, binoculars
//      - Street/Cover/Industrial: concrete_road_barrier, modular_chainlink_fence, modular_street_seating,
//              fire_hydrant, trashbag, compost_bags, ladder_sectioned_01, industrial_storage_cart,
//              metal_tool_chest, metal_toolbox, tool_cart, portable_welding_cart, power_box_01,
//              large_iron_gate, wooden_picnic_table, plastic_crate_01
import * as THREE from 'three';
import { isInsideDublin4 } from './dublin4_lock.js?v=21';

const ACTIVE_LOAD_RADIUS = 175.0;
const MAX_CONCURRENT = 6;

function makeHescoTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  // Tan burlap geotextile fill
  ctx.fillStyle = '#8b7b5d';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const v = 95 + Math.floor(Math.random() * 58);
    ctx.fillStyle = `rgba(${v},${v - 10},${v - 28},0.35)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  // Galvanized wire mesh grid overlay
  ctx.strokeStyle = 'rgba(182, 190, 196, 0.72)';
  ctx.lineWidth = 3;
  for (let g = 0; g <= 256; g += 32) {
    ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(256, g); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCamoMetalTex(baseHex = '#3b4536') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20,24,18,0.22)' : 'rgba(120,126,112,0.14)';
    ctx.beginPath();
    ctx.ellipse(Math.random() * 256, Math.random() * 256, 18 + Math.random() * 34, 10 + Math.random() * 22, Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Panel rivets & grime streaks
  ctx.fillStyle = 'rgba(12,14,12,0.32)';
  for (let x = 16; x < 256; x += 64) {
    ctx.fillRect(x, 0, 2, 256);
    for (let y = 18; y < 256; y += 32) ctx.fillRect(x + 6, y, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeObj(obj) {
  if (!obj) return;
  obj.traverse((ch) => {
    if (!ch.isMesh) return;
    if (ch.geometry) ch.geometry.dispose();
    const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
    for (const m of mats) {
      if (!m) continue;
      for (const tk of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
        if (m[tk] && m[tk].dispose) m[tk].dispose();
      }
      if (m.dispose) m.dispose();
    }
  });
}

export class Dublin4ArmyCheckpoints {
  constructor(scene, physics, groundY = 4.68, maxAniso = 8) {
    this.scene = scene;
    this.physics = physics;
    this.groundY = groundY;
    this.maxAniso = maxAniso;

    this.group = new THREE.Group();
    this.group.name = 'Dublin4ArmyAndStreetMix';
    this.scene.add(this.group);

    this.colliders = [];      // { x, z, hx, hz, cos, sin, h }
    this.raycastTargets = [];
    this.beaconMats = [];
    this.searchHeads = [];    // rotating watchtower searchlight groups
    this.manifest = null;
    this.assetById = new Map();
    this.templates = new Map();
    this.loadedIds = new Set();
    this.failedIds = new Set();
    this.slots = [];
    this.inFlight = 0;
    this.loader = null;

    this._buildMaterials();
    this._buildProceduralMilitarySites();
    this._buildGlbSlots();
  }

  _buildMaterials() {
    const hescoTex = makeHescoTex(); hescoTex.anisotropy = this.maxAniso;
    const oliveTex = makeCamoMetalTex('#5e6d52'); oliveTex.anisotropy = this.maxAniso;
    const slateTex = makeCamoMetalTex('#4b596a'); slateTex.anisotropy = this.maxAniso;

    this.matHesco = new THREE.MeshStandardMaterial({ map: hescoTex, emissive: new THREE.Color(0x16120c), roughness: 0.85, metalness: 0.10 });
    this.matSandTop = new THREE.MeshStandardMaterial({ color: 0xa49270, roughness: 0.94, metalness: 0.02 });
    this.matOlive = new THREE.MeshStandardMaterial({ map: oliveTex, emissive: new THREE.Color(0x141a10), roughness: 0.48, metalness: 0.30, envMapIntensity: 1.35 });
    this.matSlate = new THREE.MeshStandardMaterial({ map: slateTex, emissive: new THREE.Color(0x10151c), roughness: 0.42, metalness: 0.38, envMapIntensity: 1.4 });
    this.matSteel = new THREE.MeshStandardMaterial({ color: 0x3c4652, roughness: 0.40, metalness: 0.68, envMapIntensity: 1.2 });
    this.matTire = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.92, metalness: 0.06 });
    this.matGlass = new THREE.MeshStandardMaterial({ color: 0x0f1f24, roughness: 0.12, metalness: 0.72, envMapIntensity: 1.5 });
    this.matCanvas = new THREE.MeshStandardMaterial({ color: 0x454f3c, roughness: 0.94, metalness: 0.02, side: THREE.DoubleSide });
    this.matWire = new THREE.MeshStandardMaterial({ color: 0x5d6670, roughness: 0.36, metalness: 0.88 });
  }

  _gy(x, z) {
    return this.physics ? this.physics.getSurfaceY(x, z, false) : (this.groundY + 0.14);
  }

  _addCollider(x, z, hx, hz, yaw, h = 2.0) {
    this.colliders.push({ x, z, hx, hz, cos: Math.cos(yaw), sin: Math.sin(yaw), h });
  }

  _isSafe(x, z, pad = 1.6) {
    if (!isInsideDublin4(x, z)) return false;
    if (this.physics && (this.physics.isInRawWater(x, z) || this.physics.isPointInsideBuilding(x, this.groundY + 0.9, z, pad))) return false;
    return true;
  }

  _addArmoredTruck(x, z, yaw, useSlate = false) {
    if (!this._isSafe(x, z, 1.8)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z), z);
    g.rotation.y = yaw;
    const bodyMat = useSlate ? this.matSlate : this.matOlive;

    // Lower armored chassis + wheel wells
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.95, 5.2), this.matSteel);
    chassis.position.set(0, 0.92, 0);
    chassis.castShadow = true; chassis.receiveShadow = true;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.15, 4.95), bodyMat);
    hull.position.set(0, 1.56, 0.08);
    hull.castShadow = true; hull.receiveShadow = true;
    // Armored troop cabin upper sloped roof
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.72, 3.05), bodyMat);
    cab.position.set(0, 2.38, 0.42);
    cab.castShadow = true;
    // Tinted ballistic windshield & side slit windows
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.48, 0.12), this.matGlass);
    wind.position.set(0, 2.36, -1.10);
    wind.rotation.x = 0.22;
    const sideW = new THREE.Mesh(new THREE.BoxGeometry(2.30, 0.30, 2.2), this.matGlass);
    sideW.position.set(0, 2.40, 0.45);
    // Hood + front heavy steel bullbar
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.56, 1.55), bodyMat);
    hood.position.set(0, 1.82, -1.68);
    hood.rotation.x = 0.08;
    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.55, 0.22), this.matSteel);
    bullbar.position.set(0, 1.18, -2.58);
    // Roof turret hatch ring
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.28, 10), this.matSteel);
    hatch.position.set(0, 2.86, 0.25);

    // 4 heavy-duty off-road wheels
    const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.38, 12);
    wheelGeo.rotateZ(Math.PI * 0.5);
    for (const [wx, wz] of [[-1.18, -1.62], [1.18, -1.62], [-1.18, 1.62], [1.18, 1.62]]) {
      const w = new THREE.Mesh(wheelGeo, this.matTire);
      w.position.set(wx, 0.56, wz);
      w.castShadow = true;
      g.add(w);
    }
    // Headlights (subtle warm-emerald tactical beams) & amber strobe beacon on roof
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    for (const hx of [-0.78, 0.78]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headMat);
      hl.position.set(hx, 1.48, -2.44);
      g.add(hl);
    }
    const beaconMat = new THREE.MeshBasicMaterial({ color: useSlate ? 0x4dff91 : 0xffb84d });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 6), beaconMat);
    beacon.position.set(0.68, 2.84, -0.72);
    this.beaconMats.push(beaconMat);

    g.add(chassis, hull, cab, wind, sideW, hood, bullbar, hatch, beacon);
    this.group.add(g);
    this.raycastTargets.push(hull, cab);
    this._addCollider(x, z, 1.32, 2.65, yaw, 2.6);
  }

  _addHescoWall(x, z, yaw, count = 3) {
    if (!this._isSafe(x, z, 0.9)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z), z);
    g.rotation.y = yaw;
    const bw = 1.25, bh = 1.35, bd = 1.15;
    const boxGeo = new THREE.BoxGeometry(bw, bh, bd);
    const topGeo = new THREE.BoxGeometry(bw - 0.06, 0.08, bd - 0.06);
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) * 0.5) * (bw + 0.04);
      const b = new THREE.Mesh(boxGeo, this.matHesco);
      b.position.set(ox, bh * 0.5, 0);
      b.castShadow = true; b.receiveShadow = true;
      const top = new THREE.Mesh(topGeo, this.matSandTop);
      top.position.set(ox, bh + 0.02, 0);
      g.add(b, top);
      this.raycastTargets.push(b);
    }
    this.group.add(g);
    this._addCollider(x, z, (count * (bw + 0.04)) * 0.5, bd * 0.52, yaw, bh);
  }

  _addSandbagCover(x, z, yaw, len = 4) {
    if (!this._isSafe(x, z, 0.8)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z), z);
    g.rotation.y = yaw;
    const bagGeo = new THREE.BoxGeometry(0.72, 0.24, 0.42);
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < len; i++) {
        const bx = (i - (len - 1) * 0.5) * 0.70 + (row % 2) * 0.20;
        const bag = new THREE.Mesh(bagGeo, this.matSandTop);
        bag.position.set(bx, 0.12 + row * 0.22, 0);
        bag.rotation.y = (Math.sin(i * 2.1 + row) * 0.06);
        bag.castShadow = true; bag.receiveShadow = true;
        g.add(bag);
        this.raycastTargets.push(bag);
      }
    }
    this.group.add(g);
    this._addCollider(x, z, len * 0.36, 0.32, yaw, 0.95);
  }

  _addWatchtower(x, z, yaw) {
    if (!this._isSafe(x, z, 1.9)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z), z);
    g.rotation.y = yaw;

    const h = 6.2;
    const legGeo = new THREE.BoxGeometry(0.18, h, 0.18);
    for (const [lx, lz] of [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]]) {
      const leg = new THREE.Mesh(legGeo, this.matSteel);
      leg.position.set(lx, h * 0.5, lz);
      leg.castShadow = true;
      g.add(leg);
    }
    // Cross-bracing
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 3.2), this.matSlate);
    deck.position.y = h;
    deck.castShadow = true; deck.receiveShadow = true;
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 0.12), this.matOlive);
    for (const [px, pz, ry] of [[0, 1.54, 0], [0, -1.54, 0], [1.54, 0, Math.PI * 0.5], [-1.54, 0, Math.PI * 0.5]]) {
      const p = parapet.clone();
      p.position.set(px, h + 0.62, pz);
      p.rotation.y = ry;
      g.add(p);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 3.5), this.matSlate);
    roof.position.y = h + 2.85;
    for (const [lx, lz] of [[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.8, 0.10), this.matSteel);
      post.position.set(lx, h + 1.45, lz);
      g.add(post);
    }
    // Slowly rotating searchlight head + soft emerald-white volumetric cone!
    const head = new THREE.Group();
    head.position.set(0, h + 2.5, 1.45);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.52), this.matSteel);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), new THREE.MeshBasicMaterial({ color: 0xbefae0 }));
    lens.position.z = 0.27;
    const coneGeo = new THREE.ConeGeometry(2.6, 15.5, 14, 1, true);
    coneGeo.rotateX(Math.PI * 0.5);
    coneGeo.translate(0, 0, 7.75);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x8cf0be, transparent: true, opacity: 0.032,
      depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.rotation.x = 0.62;
    head.add(housing, lens, cone);
    this.searchHeads.push({ obj: head, seed: x * 0.07 + z * 0.05 });

    g.add(deck, roof, head);
    this.group.add(g);
    this.raycastTargets.push(deck);
  }

  _addFieldTent(x, z, yaw) {
    if (!this._isSafe(x, z, 2.2)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z), z);
    g.rotation.y = yaw;
    // Arched olive drab military field tent
    const roofGeo = new THREE.CylinderGeometry(2.35, 2.35, 5.4, 8, 1, true, 0, Math.PI);
    roofGeo.rotateZ(Math.PI * 0.5);
    roofGeo.rotateY(Math.PI * 0.5);
    const roof = new THREE.Mesh(roofGeo, this.matCanvas);
    roof.position.y = 1.6;
    roof.castShadow = true; roof.receiveShadow = true;
    const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.65, 6);
    for (const [px, pz] of [[-2.25, -2.5], [2.25, -2.5], [-2.25, 2.5], [2.25, 2.5]]) {
      const p = new THREE.Mesh(poleGeo, this.matSteel);
      p.position.set(px, 0.82, pz);
      g.add(p);
    }
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.9), this.matOlive);
    table.position.set(0, 0.82, 0);
    const legGeo = new THREE.BoxGeometry(0.06, 0.82, 0.06);
    for (const [lx, lz] of [[-1.0, -0.38], [1.0, -0.38], [-1.0, 0.38], [1.0, 0.38]]) {
      const l = new THREE.Mesh(legGeo, this.matSteel);
      l.position.set(lx, 0.41, lz);
      g.add(l);
    }
    // Glowing emerald interior command lantern
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.10, 0.14), new THREE.MeshBasicMaterial({ color: 0x4dff91 }));
    lamp.position.set(0, 3.2, 0);
    g.add(roof, table, lamp);
    this.group.add(g);
    this.raycastTargets.push(roof);
  }

  _addCzechHedgehog(x, z, yaw = 0) {
    if (!this._isSafe(x, z, 0.7)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z) + 0.56, z);
    g.rotation.y = yaw;
    const beamGeo = new THREE.BoxGeometry(0.14, 1.45, 0.14);
    for (const [rx, ry, rz] of [[0.65, 0, 0.65], [-0.65, 0.4, 0.65], [0, -0.65, 0.72]]) {
      const b = new THREE.Mesh(beamGeo, this.matSteel);
      b.rotation.set(rx, ry, rz);
      b.castShadow = true;
      g.add(b);
      this.raycastTargets.push(b);
    }
    this.group.add(g);
    this._addCollider(x, z, 0.68, 0.68, yaw, 1.15);
  }

  _addConcertinaCoil(x, z, yaw = 0, count = 3) {
    if (!this._isSafe(x, z, 0.7)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z) + 0.46, z);
    g.rotation.y = yaw;
    const torusGeo = new THREE.TorusGeometry(0.44, 0.025, 5, 14);
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) * 0.5) * 0.52;
      const t = new THREE.Mesh(torusGeo, this.matWire);
      t.position.x = ox;
      t.rotation.y = Math.PI * 0.42 + (i % 2) * 0.25;
      g.add(t);
    }
    this.group.add(g);
  }

  _addCommsMast(x, z) {
    if (!this._isSafe(x, z, 0.9)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z), z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 11.5, 6), this.matSteel);
    pole.position.y = 5.75;
    pole.castShadow = true;
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.15, 0.28, 10), this.matSlate);
    dish.rotation.x = Math.PI * 0.42;
    dish.position.set(0.35, 9.6, 0);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
    const topLight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bMat);
    topLight.position.y = 11.6;
    this.beaconMats.push(bMat);
    g.add(pole, dish, topLight);
    this.group.add(g);
  }

  _addAPC(x, z, yaw) {
    if (!this._isSafe(x, z, 2.2)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z), z);
    g.rotation.y = yaw;
    // 6-wheel heavy reactive-armor APC hull
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.85, 6.4), this.matSteel);
    lower.position.set(0, 0.92, 0);
    lower.castShadow = true; lower.receiveShadow = true;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.74, 1.12, 6.2), this.matSlate);
    hull.position.set(0, 1.72, 0.12);
    hull.castShadow = true; hull.receiveShadow = true;
    const glacis = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.65, 1.35), this.matOlive);
    glacis.position.set(0, 1.56, -3.12);
    glacis.rotation.x = 0.42;
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.05, 0.62, 8), this.matOlive);
    turret.position.set(0, 2.52, -0.35);
    turret.castShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 2.45, 6), this.matSteel);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 2.56, -1.78);
    // 6 heavy off-road wheels
    const wheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.42, 12);
    wheelGeo.rotateZ(Math.PI * 0.5);
    for (const wz of [-2.15, 0.0, 2.15]) {
      for (const wx of [-1.32, 1.32]) {
        const w = new THREE.Mesh(wheelGeo, this.matTire);
        w.position.set(wx, 0.62, wz);
        w.castShadow = true;
        g.add(w);
      }
    }
    const bMat = new THREE.MeshBasicMaterial({ color: 0x4dff91 });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bMat);
    beacon.position.set(0.62, 2.92, 0.1);
    this.beaconMats.push(bMat);
    g.add(lower, hull, glacis, turret, barrel, beacon);
    this.group.add(g);
    this.raycastTargets.push(hull, turret);
    this._addCollider(x, z, 1.48, 3.32, yaw, 2.55);
  }

  _addFuelDepot(x, z, yaw = 0) {
    if (!this._isSafe(x, z, 1.8)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z), z);
    g.rotation.y = yaw;
    const bund = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.34, 2.4), this.matHesco);
    bund.position.y = 0.17;
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 3.6, 12), this.matOlive);
    tank.rotation.z = Math.PI * 0.5;
    tank.position.set(0, 1.24, 0);
    tank.castShadow = true; tank.receiveShadow = true;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.895, 0.895, 0.36, 12), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    stripe.rotation.z = Math.PI * 0.5;
    stripe.position.set(0.8, 1.24, 0);
    for (const cx of [-1.2, 1.2]) {
      const cr = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.9, 1.35), this.matSteel);
      cr.position.set(cx, 0.55, 0);
      g.add(cr);
    }
    g.add(bund, tank, stripe);
    this.group.add(g);
    this.raycastTargets.push(tank);
    this._addCollider(x, z, 2.25, 1.25, yaw, 2.1);
  }

  _addScaffolding(x, z, yaw = 0) {
    if (!this._isSafe(x, z, 1.2)) return;
    const g = new THREE.Group();
    g.position.set(x, this._gy(x, z), z);
    g.rotation.y = yaw;
    const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 7.6, 6);
    for (const [px, pz] of [[-2.0, -0.75], [2.0, -0.75], [-2.0, 0.75], [2.0, 0.75]]) {
      const p = new THREE.Mesh(poleGeo, this.matSteel);
      p.position.set(px, 3.8, pz);
      g.add(p);
    }
    const deckGeo = new THREE.BoxGeometry(4.2, 0.12, 1.65);
    for (const dy of [2.4, 4.8, 7.2]) {
      const d = new THREE.Mesh(deckGeo, this.matSlate);
      d.position.y = dy;
      g.add(d);
    }
    this.group.add(g);
  }

  _buildProceduralMilitarySites() {
    // 1. Barrow St / Gordon House — Forward Tactical Outpost right along main combat lane!
    this._addArmoredTruck(-22.2, 64.0, 0.08, true);
    this._addSandbagCover(-25.8, 56.5, 0.18, 4);
    this._addHescoWall(-19.5, 36.5, Math.PI * 0.5, 2);
    this._addCzechHedgehog(-26.8, 42.5, 0.3);
    this._addScaffolding(-15.5, 38.0, Math.PI * 0.5);

    // 2. South Lotts / Grand Canal Dock — Field Command FOB, APC & Fuel Depot!
    this._addArmoredTruck(96.0, 122.0, -1.2, false);
    this._addAPC(116.0, 128.0, -0.8);
    this._addFuelDepot(118.0, 114.0, 0.25);
    this._addFieldTent(106.0, 114.0, -0.3);
    this._addWatchtower(88.0, 134.0, -0.8);
    this._addHescoWall(92.0, 115.0, 0.4, 3);
    this._addCommsMast(111.0, 117.0);

    // 3. Locked Border Checkpoint — Bolands / Grand Canal Quay North (z = -176)
    this._addWatchtower(14.0, -172.0, 0.0);
    this._addArmoredTruck(-4.0, -170.0, 0.35, false);
    this._addAPC(8.0, -162.0, -0.22);
    this._addHescoWall(11.0, -176.0, 0.0, 4);
    this._addCzechHedgehog(-1.0, -176.0, 0.4);
    this._addConcertinaCoil(5.0, -178.2, 0.0, 5);
    this._addCommsMast(17.0, -176.0);

    // 4. Locked Border Checkpoint — West Canal (x = -114)
    this._addArmoredTruck(-108.0, 36.0, Math.PI * 0.5, true);
    this._addWatchtower(-110.0, 22.0, Math.PI * 0.5);
    this._addFuelDepot(-102.0, 26.0, 0.0);
    this._addConcertinaCoil(-116.0, 32.0, Math.PI * 0.5, 5);

    // 5. Locked Border Checkpoint — North-East Gasworks / Ringsend (z = -174)
    this._addWatchtower(412.0, -168.0, 0.05);
    this._addArmoredTruck(428.0, -166.0, -0.25, false);
    this._addAPC(418.0, -158.0, 0.18);
    this._addHescoWall(420.0, -174.0, 0.0, 4);

    // 6. Aviva Stadium Lansdowne Tactical Staging Zone
    this._addArmoredTruck(398.0, 534.0, -1.45, true);
    this._addAPC(388.0, 548.0, -1.25);
    this._addFieldTent(410.0, 522.0, -1.2);
    this._addFuelDepot(412.0, 546.0, 0.4);
    this._addSandbagCover(402.0, 548.0, -0.6, 4);
    this._addHescoWall(414.0, 536.0, -1.4, 3);

    // 7. Grand Canal Quay / Gasworks / Ringsend / South Perimeter Outposts (tight compact ring)
    this._addFuelDepot(24.0, -98.0, 0.4);
    this._addHescoWall(16.0, -104.0, 0.2, 3);
    this._addScaffolding(48.0, 56.0, Math.PI * 0.5);
    this._addSandbagCover(468.0, -138.0, 0.8, 5);
    this._addArmoredTruck(476.0, -148.0, 0.5, false);
    this._addFieldTent(464.0, -150.0, 0.2);
    this._addWatchtower(458.0, -132.0, 0.6);
    this._addConcertinaCoil(470.0, -132.0, 0.8, 4);
    this._addAPC(668.0, 245.0, -Math.PI * 0.5);
    this._addHescoWall(676.0, 245.0, Math.PI * 0.5, 4);
    this._addArmoredTruck(418.0, 694.0, Math.PI, true);
    this._addWatchtower(428.0, 688.0, Math.PI);
    this._addHescoWall(420.0, 700.0, 0.0, 4);
  }

  _buildGlbSlots() {
    // Map ALL 30 brand-new real CC0 Poly Haven army + street + industrial GLBs onto visible D4 spots!
    const raw = [
      // Barrow St hero cluster (visible right around spawn & walking north!)
      [-17.4, 62.5, 0.2, 'wooden_military_crate'],
      [-17.2, 60.8, -0.3, 'metal_jerrycan'],
      [-17.6, 58.6, 0.4, 'portable_generator'],
      [-18.0, 56.2, -0.2, 'flood_lights'],
      [-17.3, 54.0, 0.1, 'portable_searchlight'],
      [-17.0, 52.0, 0.35, 'medical_box'],
      [-26.5, 55.4, 0.15, 'vintage_radio_transceiver'],
      [-25.2, 55.2, 0.45, 'Megaphone_01'],
      [-26.0, 57.8, -0.1, 'old_gas_mask'],
      [-24.8, 57.6, 0.5, 'bolt_action_rifle_7_62'],
      [-26.6, 53.0, 0.0, 'binoculars'],
      [-25.9, 51.8, 0.2, 'signal_flashlight'],
      [-17.2, 49.5, -Math.PI * 0.5, 'concrete_road_barrier'],
      [-16.4, 44.8, 0.0, 'fire_hydrant'],
      [-16.8, 43.2, 0.5, 'trashbag'],
      [-17.5, 39.8, 0.0, 'power_box_01'],
      [-17.8, 36.2, 0.25, 'tool_cart'],
      [-16.6, 33.0, -0.3, 'metal_toolbox'],
      [-17.2, 29.0, 0.1, 'plastic_crate_01'],
      [-17.6, 25.0, 0.4, 'compost_bags'],
      [-18.8, 22.0, -Math.PI * 0.5, 'modular_street_seating'],
      [-19.2, 16.5, 0.0, 'ladder_sectioned_01'],
      [-20.5, 13.0, 0.3, 'industrial_storage_cart'],
      [-26.8, 28.0, 0.1, 'metal_tool_chest'],
      [-26.2, 24.5, -0.25, 'portable_welding_cart'],
      [-26.5, 19.5, 0.2, 'wooden_picnic_table'],
      [-25.4, 15.0, 0.0, 'old_military_compressor'],
      [-24.5, 12.2, 0.4, 'metal_detector'],
      [-17.4, 8.5, Math.PI * 0.5, 'modular_chainlink_fence'],
      [-15.2, 4.0, Math.PI * 0.5, 'large_iron_gate'],

      // South Lotts Field Command duplicates
      [104.0, 113.5, 0.3, 'wooden_military_crate'],
      [107.2, 112.5, -0.4, 'portable_generator'],
      [102.0, 115.2, 0.1, 'flood_lights'],
      [104.5, 116.0, 0.5, 'medical_box'],
      [108.0, 116.2, 0.0, 'metal_jerrycan'],
      [94.5, 118.0, 0.6, 'concrete_road_barrier'],

      // Bolands North Checkpoint duplicates
      [3.0, -174.0, 0.0, 'concrete_road_barrier'],
      [7.0, -174.0, 0.2, 'flood_lights'],
      [9.2, -172.5, -0.3, 'wooden_military_crate'],
      [1.5, -171.5, 0.5, 'portable_generator'],
      [13.0, -174.5, 0.0, 'modular_chainlink_fence'],

      // Aviva Approach Staging Zone
      [408.0, 521.0, 0.2, 'wooden_military_crate'],
      [411.5, 520.0, -0.4, 'portable_generator'],
      [405.5, 526.0, 0.1, 'flood_lights'],
      [403.0, 530.0, 0.4, 'concrete_road_barrier'],
      [409.0, 524.0, 0.0, 'medical_box'],

      // Wave 2 — 44 additional real CC0 Poly Haven army/ops/dock/industrial/street GLBs!
      [-26.2, 59.0, 0.2, 'service_pistol'],
      [-25.0, 59.2, -0.3, 'stick_grenade'],
      [-24.4, 58.6, 0.5, 'machete'],
      [-24.0, 58.0, 0.1, 'hatchet'],
      [-17.8, 57.2, 0.4, 'crowbar_01'],
      [-18.2, 55.6, -0.2, 'sledgehammer_01'],
      [-17.6, 53.2, 0.3, 'bolt_cutters_01'],
      [-17.4, 51.2, 0.0, 'rusted_spade_01'],
      [-16.8, 48.0, 0.2, 'wooden_axe'],
      [-26.4, 54.4, 0.4, 'russian_food_cans_01'],
      [-25.6, 54.2, -0.1, 'long_life_food'],
      [-26.8, 51.0, 0.2, 'vintage_binocular'],
      [-25.2, 50.8, 0.3, 'vintage_flashlight'],
      [-24.6, 49.5, -0.4, 'pastic_torch_6v'],
      [-18.6, 45.8, 0.1, 'retro_multimeter'],
      [-18.2, 44.2, -0.2, 'classic_laptop'],
      [-17.8, 42.8, 0.5, 'clipboard'],
      [-17.4, 41.4, 0.2, 'vintage_suitcase'],
      [-17.0, 40.2, -0.3, 'vintage_video_camera'],
      [-26.6, 46.2, 0.15, 'boombox'],
      [-26.4, 44.0, 0.0, 'metal_office_desk'],
      [-26.8, 41.0, -0.2, 'drawer_cabinet'],
      [-18.4, 38.2, 0.3, 'propane_torch'],
      [-18.0, 35.0, -0.1, 'tire_pump'],
      [-17.6, 33.8, 0.4, 'rusted_wheel_rim_01'],
      [-17.2, 32.2, -0.5, 'rusted_wheel_rim_02'],
      [-18.8, 30.6, 0.2, 'lifebuoy'],
      [-18.4, 29.8, 0.0, 'life_jacket'],
      [-18.0, 28.4, 0.3, 'ocean_buoy'],
      [-17.2, 27.2, 0.1, 'wooden_barrels_01'],
      [-16.8, 25.8, -0.2, 'wine_barrel_01'],
      [-26.2, 37.0, 0.25, 'standing_chalkboard_01'],
      [-26.0, 33.5, 0.0, 'outdoor_table_chair_set_01'],
      [-25.4, 31.8, -0.3, 'plastic_monobloc_chair_01'],
      [-25.8, 30.2, 0.4, 'wooden_stool_01'],
      [-25.2, 29.4, 0.1, 'metal_stool_01'],
      [-16.4, 23.8, 0.0, 'fire_alarm'],
      [-19.6, 20.4, 0.2, 'wooden_ladder_02'],
      [-16.2, 18.8, 0.0, 'industrial_wall_lamp'],
      [-16.4, 17.5, 0.0, 'industrial_caged_sconce'],
      [-18.8, 15.2, 0.0, 'hanging_industrial_lamp'],
      [-19.2, 14.0, 0.0, 'mounted_fluorescent_lights'],
      [-16.5, 11.8, 0.0, 'garden_hose_wall_mounted_01'],
      [-25.6, 22.8, 0.35, 'wheelchair_01'],

      // Extra Wave 2 props scattered across South Lotts & Bolands FOBs
      [105.0, 115.0, 0.2, 'metal_office_desk'],
      [106.2, 114.6, -0.3, 'classic_laptop'],
      [103.5, 117.2, 0.1, 'wooden_barrels_01'],
      [109.5, 115.5, 0.4, 'outdoor_table_chair_set_01'],
      [4.5, -172.5, 0.2, 'service_pistol'],
      [6.2, -172.0, -0.3, 'crowbar_01'],
      [2.8, -170.8, 0.1, 'russian_food_cans_01'],
      [12.0, -171.5, 0.4, 'wooden_barrels_01'],
    ];

    for (const [x, z, yaw, id] of raw) {
      if (!this._isSafe(x, z, 0.65)) continue;
      this.slots.push({ id, x, z, yaw, y: this._gy(x, z), obj: null, loading: false });
    }
  }

  async init(loader, startPos) {
    this.loader = loader;
    const mergedAssets = [];
    for (const url of ['./assets/army_pack/manifest.json?v=21', './assets/army_pack2/manifest.json?v=21']) {
      try {
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const m = await resp.json();
        for (const a of (m.assets || [])) {
          this.assetById.set(a.id, a);
          mergedAssets.push(a);
        }
      } catch (_e) { /* keep resilient */ }
    }
    this.manifest = { totalCount: mergedAssets.length, assets: mergedAssets };
    this.update(0, startPos || new THREE.Vector3(-25, 4.82, 88));
  }

  _loadTemplate(id) {
    if (this.templates.has(id) || this.failedIds.has(id) || !this.loader) return;
    const meta = this.assetById.get(id);
    if (!meta) return;
    this.inFlight++;
    this.loader.load(
      meta.url,
      (gltf) => {
        this.inFlight = Math.max(0, this.inFlight - 1);
        const sceneRoot = gltf.scene;
        // Ground-align bottom bbox strictly to y = 0 & enable crisp shadows
        const box = new THREE.Box3().setFromObject(sceneRoot);
        if (isFinite(box.min.y)) sceneRoot.position.y -= box.min.y;
        sceneRoot.traverse((ch) => {
          if (!ch.isMesh) return;
          ch.castShadow = true;
          ch.receiveShadow = true;
        });
        const holder = new THREE.Group();
        holder.add(sceneRoot);
        this.templates.set(id, holder);
        this.loadedIds.add(id);
      },
      undefined,
      () => {
        this.inFlight = Math.max(0, this.inFlight - 1);
        this.failedIds.add(id);
      }
    );
  }

  update(elapsed, playerPos) {
    // Animate blinking beacons & sweeping watchtower searchlights!
    for (let i = 0; i < this.beaconMats.length; i++) {
      const m = this.beaconMats[i];
      if (!m._baseHex) m._baseHex = m.color.getHex();
      const pulse = Math.sin(elapsed * 3.8 + i * 1.3) > 0.25 ? 1.0 : 0.28;
      m.color.setHex(m._baseHex).multiplyScalar(pulse);
    }
    for (let i = 0; i < this.searchHeads.length; i++) {
      const sh = this.searchHeads[i];
      sh.obj.rotation.y = Math.sin(elapsed * 0.42 + sh.seed) * 1.05;
    }

    if (!this.manifest || !playerPos) return;
    const px = playerPos.x, pz = playerPos.z;
    for (let i = 0; i < this.slots.length; i++) {
      const sl = this.slots[i];
      const d = Math.hypot(sl.x - px, sl.z - pz);
      if (d <= ACTIVE_LOAD_RADIUS) {
        if (!sl.obj) {
          const tpl = this.templates.get(sl.id);
          if (tpl) {
            const inst = tpl.clone(true);
            inst.position.set(sl.x, sl.y, sl.z);
            inst.rotation.y = sl.yaw;
            this.group.add(inst);
            sl.obj = inst;
          } else if (this.inFlight < MAX_CONCURRENT) {
            this._loadTemplate(sl.id);
          }
        }
      } else if (d > 210 && sl.obj) {
        this.group.remove(sl.obj);
        sl.obj = null;
      }
    }
  }

  resolveCollision(pos, radius) {
    let hit = false;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      const dx = pos.x - c.x, dz = pos.z - c.z;
      if (Math.abs(dx) > c.hx + c.hz + radius + 1 || Math.abs(dz) > c.hx + c.hz + radius + 1) continue;
      // Rotate into collider local axes
      const lx = dx * c.cos + dz * c.sin;
      const lz = -dx * c.sin + dz * c.cos;
      const ex = c.hx + radius, ez = c.hz + radius;
      if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
        const px = ex - Math.abs(lx);
        const pz = ez - Math.abs(lz);
        let nlx = lx, nlz = lz;
        if (px < pz) nlx = (lx >= 0 ? 1 : -1) * ex;
        else nlz = (lz >= 0 ? 1 : -1) * ez;
        pos.x = c.x + nlx * c.cos - nlz * c.sin;
        pos.z = c.z + nlx * c.sin + nlz * c.cos;
        hit = true;
      }
    }
    return hit;
  }

  getRaycastTargets() { return this.raycastTargets; }
  getStats() {
    return {
      manifestCount: this.manifest ? this.manifest.totalCount : 0,
      loadedIds: this.loadedIds.size,
      activeSlots: this.slots.filter((s) => s.obj).length,
      colliders: this.colliders.length,
    };
  }
}
