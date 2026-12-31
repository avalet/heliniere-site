// Living Villiers-Charlemagne & Bocage Mayennais Ecosystem:
//   - 917 Multi-temporal verified trees (GPU-instanced from dublin_trees_20species.glb with wind sway!)
//   - Meadow grass tufts across data/grass_mask.png
//   - French European cars (STRICTLY excluding Dublin buses/taxis/An Post/Garda!) driving on the RIGHT lane!
//   - 3 bespoke Blender tractors (+ tipping benne trailer) cruising rural lanes & fields!
//   - Diverse villagers & cyclists strolling village streets & pond footpaths!
//   - Grazing cows, horses, sheep, deer + dog & cat at La Hélinière + swans on ponds!
//   - Grey Herons (standing & gliding over BOTH ponds), wheeling swallow flocks & Mallard ducks!
//   - Sky-blue Villiers streetlamps, pasture fences, hay bales, calvaire cross, village sign, benches & reeds!
import * as THREE from 'three';

const ALLOWED_FRENCH_CAR_PREFIXES = [
  'c00_', 'c01_', 'c02_', 'c03_', 'c04_', 'c05_', 'c06_', 'c07_', 'c08_',
  'c12_', 'c13_', 'c14_', 'c15_', 'c16_', 'c19_',
];

const SPECIES_IDS = [
  'sp00_london_plane', 'sp01_irish_oak', 'sp02_horse_chestnut_gold', 'sp03_sycamore_autumn',
  'sp04_silver_birch_tall', 'sp05_silver_birch_twin', 'sp06_scots_pine_coastal', 'sp07_monterey_cypress',
  'sp08_irish_yew_columnar', 'sp09_copper_beech', 'sp10_scarlet_maple', 'sp11_weeping_willow',
  'sp12_cabbage_palm', 'sp13_cabbage_palm_cluster', 'sp14_flowering_cherry', 'sp15_hawthorn_blossom',
  'sp16_linden_avenue', 'sp17_lombardy_poplar', 'sp18_irish_ash', 'sp19_holly_evergreen',
];

function prepPoly(pts) {
  const n = pts.length;
  const cum = new Float32Array(n);
  let tot = 0;
  for (let i = 0; i < n - 1; i++) {
    tot += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    cum[i + 1] = tot;
  }
  return { pts, cum, total: Math.max(1, tot) };
}

function samplePoly(pl, dist, out) {
  const d = Math.max(0, Math.min(pl.total, dist));
  let lo = 0, hi = pl.cum.length - 2;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (pl.cum[mid + 1] < d) lo = mid + 1; else hi = mid;
  }
  const s0 = pl.cum[lo], sl = Math.max(1e-4, pl.cum[lo + 1] - s0);
  const f = (d - s0) / sl;
  const a = pl.pts[lo], b = pl.pts[lo + 1];
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const inv = 1.0 / (Math.hypot(dx, dz) || 1.0);
  out.x = a[0] + dx * f; out.z = a[1] + dz * f;
  out.tx = dx * inv; out.tz = dz * inv;
  return out;
}

function seedRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function loadGLB(loader, url) {
  return new Promise((res) => {
    loader.load(url, (g) => res(g), undefined, (err) => { console.warn('Model load warn:', url, err); res(null); });
  });
}

function makeBaseMatDoubleSide(obj) {
  obj.traverse((c) => {
    if (!c.isMesh) return;
    c.castShadow = true;
    c.receiveShadow = true;
    if (c.material) {
      if (c.material.alphaTest > 0 || (c.name || '').toLowerCase().includes('canopy')) {
        c.material.side = THREE.DoubleSide;
      }
    }
  });
}

export class VilliersWildlife {
  constructor(scene, loader, walkData, roadNet, physics) {
    this.scene = scene;
    this.loader = loader;
    this.walkData = walkData;
    this.roadNet = roadNet;
    this.physics = physics;
    this.group = new THREE.Group();
    this.group.name = 'VilliersWildlife';
    this.scene.add(this.group);

    this.cars = [];
    this.tractors = [];
    this.people = [];
    this.cyclists = [];
    this.animals = [];
    this.swans = [];
    this.gliders = [];
    this.swallows = [];
    this.ducks = [];
    this._tmp = { x: 0, z: 0, tx: 0, tz: -1 };
    this._dummy = new THREE.Object3D();
    this.windTime = { value: 0 };
  }

  async loadAll(onProgress) {
    const step = (m) => { if (onProgress) onProgress(m); };
    step('Planting 917 verified Mayenne trees…');
    await this._loadTrees();

    step('Adding French village lamps, fences, hay bales & reeds…');
    await this._loadProps();

    step('Spawning Citroën 2CV, tractors & right-hand traffic…');
    await Promise.all([
      this._loadTraffic(),
      this._loadTractors(),
      this._loadPeopleAndCyclists(),
    ]);

    step('Populating pastures, ponds & birds…');
    await Promise.all([
      this._loadAnimals(),
      this._loadBirds(),
      this._loadMeadowGrass(),
    ]);
  }

  async _loadTrees() {
    const gltf = await loadGLB(this.loader, '../Dublin3D/assets/models/trees/dublin_trees_20species.glb');
    if (!gltf) return;
    const bySp = new Map();
    gltf.scene.children.forEach((ch) => {
      for (let si = 0; si < SPECIES_IDS.length; si++) {
        const sid = SPECIES_IDS[si];
        if (ch.name.startsWith(sid)) {
          if (!bySp.has(si)) bySp.set(si, []);
          bySp.get(si).push(ch);
          break;
        }
      }
    });

    // Group trees by species
    const groups = new Map();
    const trees = this.walkData.trees || [];
    for (let i = 0; i < trees.length; i++) {
      const [x, z, h, r, sp] = trees[i];
      const idx = bySp.has(sp) ? sp : 1;
      if (!groups.has(idx)) groups.set(idx, []);
      groups.get(idx).push([x, z, h, r]);
    }

    const rng = seedRand(53170);
    const dummy = new THREE.Object3D();
    for (const [si, list] of groups.entries()) {
      const parts = bySp.get(si);
      if (!parts || !list.length) continue;
      for (const part of parts) {
        let mesh = part.isMesh ? part : null;
        if (!mesh) part.traverse((c) => { if (c.isMesh && !mesh) mesh = c; });
        if (!mesh) continue;
        const geo = mesh.geometry.clone();
        const mat = mesh.material.clone();
        const isCanopy = part.name.toLowerCase().includes('canopy');
        if (isCanopy) {
          mat.alphaTest = 0.14;
          mat.side = THREE.DoubleSide;
          mat.roughness = 0.80;
          if (mat.color) mat.color.multiplyScalar(1.25);
          mat.onBeforeCompile = (sh) => {
            sh.uniforms.uWindT = this.windTime;
            sh.vertexShader = 'uniform float uWindT;\n' + sh.vertexShader.replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
               float wm = smoothstep(2.0, 9.0, transformed.y);
               vec2 ws = vec2(instanceMatrix[3][0], instanceMatrix[3][2]) * 0.13;
               transformed.x += sin(uWindT * 1.45 + ws.x + ws.y) * 0.16 * wm;
               transformed.z += cos(uWindT * 1.2 + ws.y) * 0.12 * wm;`
            );
          };
        }
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        im.castShadow = isCanopy;
        im.receiveShadow = true;
        // Compute natural height to normalize scale accurately
        geo.computeBoundingBox();
        const natH = Math.max(2.0, geo.boundingBox.max.y - Math.min(0, geo.boundingBox.min.y));
        const baseY = geo.boundingBox.min.y;
        for (let k = 0; k < list.length; k++) {
          const [x, z, h, r] = list[k];
          const ty = this.physics.getTerrainY(x, z);
          const sc = h / natH;
          dummy.position.set(x, ty - baseY * sc - 0.18, z);
          dummy.rotation.set(0, rng() * Math.PI * 2, 0);
          dummy.scale.set(sc * (0.9 + rng() * 0.22), sc, sc * (0.9 + rng() * 0.22));
          dummy.updateMatrix();
          im.setMatrixAt(k, dummy.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
        this.group.add(im);
      }
    }
  }

  async _loadProps() {
    const gltf = await loadGLB(this.loader, './assets/models/villiers_props.glb');
    if (!gltf) return;
    const find = (nm) => gltf.scene.getObjectByName(nm);
    const rng = seedRand(777);

    // 1. Sky-blue Villiers streetlamps along village roads (Place de l'Église & Rue Charles de Gaulle)
    const lampTpl = find('lamp_blue_villiers');
    if (lampTpl) {
      let placed = 0;
      for (const cp of (this.roadNet.car_paths || [])) {
        const pl = prepPoly(cp.pts);
        for (let d = 14; d < pl.total - 8; d += 34) {
          const s = samplePoly(pl, d, this._tmp);
          if (s.z < -830 || s.z > -460 || Math.abs(s.x) > 190) continue;
          const rx = -s.tz, rz = s.tx;
          const lx = s.x + rx * (cp.width * 0.5 + 0.9);
          const lz = s.z + rz * (cp.width * 0.5 + 0.9);
          const c = lampTpl.clone();
          c.position.set(lx, this.physics.getTerrainY(lx, lz) + 0.05, lz);
          c.rotation.y = Math.atan2(-rx, -rz);
          makeBaseMatDoubleSide(c);
          this.group.add(c);
          if (++placed > 42) break;
        }
        if (placed > 42) break;
      }
    }

    // 2. Round golden hay bales & wooden pasture fences around paddock zones
    const baleTpl = find('hay_bale_round');
    const fenceTpl = find('fence_pasture_3m');
    for (const pz of (this.walkData.pasture_zones || [])) {
      if (baleTpl) {
        const nB = 3 + Math.floor(rng() * 3);
        for (let i = 0; i < nB; i++) {
          const bx = pz.cx + (rng() - 0.5) * pz.w * 0.55;
          const bz = pz.cz + (rng() - 0.5) * pz.h * 0.55;
          const b = baleTpl.clone();
          b.position.set(bx, this.physics.getTerrainY(bx, bz), bz);
          b.rotation.y = rng() * Math.PI;
          makeBaseMatDoubleSide(b);
          this.group.add(b);
        }
      }
      if (fenceTpl) {
        // One tidy fence edge facing the road/center
        const fz = pz.cz + pz.h * 0.42;
        for (let fx = pz.cx - pz.w * 0.4; fx <= pz.cx + pz.w * 0.4; fx += 3.1) {
          const fn = fenceTpl.clone();
          fn.position.set(fx, this.physics.getTerrainY(fx, fz), fz);
          this.group.add(fn);
        }
      }
    }

    // 3. Pond reeds around La Hélinière pond & Étang de Villiers-Charlemagne
    const reedTpl = find('pond_reeds');
    if (reedTpl) {
      for (const wz of (this.walkData.water_zones || [])) {
        if (wz.poly.length < 4) continue;
        const step = Math.max(2, Math.floor(wz.poly.length / 10));
        for (let i = 0; i < wz.poly.length; i += step) {
          const [px, pz] = wz.poly[i];
          if (wz.aabb[1] - wz.aabb[0] < 12) continue;
          const r = reedTpl.clone();
          r.position.set(px, wz.water_y - 0.15, pz);
          r.rotation.y = rng() * Math.PI * 2;
          r.scale.setScalar(0.85 + rng() * 0.55);
          this.group.add(r);
        }
      }
    }

    // 4. Calvaire stone cross near southern village exit + bench at Étang + French sign at village entry
    const calv = find('calvaire_cross');
    if (calv) {
      const c = calv.clone();
      c.position.set(22, this.physics.getTerrainY(22, -460), -460);
      makeBaseMatDoubleSide(c);
      this.group.add(c);
    }
    const sign = find('sign_villiers');
    if (sign) {
      const sg = sign.clone();
      sg.position.set(16, this.physics.getTerrainY(16, -425), -425);
      sg.rotation.y = -0.35;
      makeBaseMatDoubleSide(sg);
      this.group.add(sg);
    }
    const bench = find('bench_wood');
    if (bench) {
      for (const [bx, bz, yaw] of [[-128, -812, 1.3], [-42, -772, -0.8], [26, 619, 0.7]]) {
        const b = bench.clone();
        b.position.set(bx, this.physics.getTerrainY(bx, bz), bz);
        b.rotation.y = yaw;
        makeBaseMatDoubleSide(b);
        this.group.add(b);
      }
    }
  }

  async _loadTraffic() {
    const gltf = await loadGLB(this.loader, '../Dublin3D/assets/models/dublin_vehicles_20cars_buses.glb');
    if (!gltf) return;
    const frenchCars = gltf.scene.children.filter((ch) =>
      ALLOWED_FRENCH_CAR_PREFIXES.some((pref) => ch.name.startsWith(pref))
    );
    if (!frenchCars.length) return;

    const paths = (this.roadNet.car_paths || []).map((c) => ({ pl: prepPoly(c.pts), w: c.width || 5.4 })).filter((p) => p.pl.total > 45);
    const rng = seedRand(12345);
    const count = Math.min(24, paths.length * 2);
    for (let i = 0; i < count; i++) {
      const p = paths[i % paths.length];
      const tpl = frenchCars[Math.floor(rng() * frenchCars.length)];
      const mesh = tpl.clone();
      makeBaseMatDoubleSide(mesh);
      this.group.add(mesh);
      const dir = i % 2 === 0 ? 1 : -1;
      this.cars.push({
        mesh,
        pl: p.pl,
        laneOff: Math.min(1.65, p.w * 0.28),
        dist: rng() * p.pl.total,
        dir,
        speed: 8.5 + rng() * 6.0,
      });
    }

    // Parked authentic European cars in village center (Place de l'Église & Rue Charles de Gaulle)
    const parkSpots = [[-45, -625, 0.8], [-12, -648, 0.3], [4, -672, -0.32], [-96, -720, 1.4], [62, 600, 0.6]];
    for (let i = 0; i < parkSpots.length; i++) {
      const [px, pz, yaw] = parkSpots[i];
      const mesh = frenchCars[(i * 3) % frenchCars.length].clone();
      mesh.position.set(px, this.physics.getTerrainY(px, pz) + 0.16, pz);
      mesh.rotation.y = yaw;
      makeBaseMatDoubleSide(mesh);
      this.group.add(mesh);
    }
  }

  async _loadTractors() {
    const gltf = await loadGLB(this.loader, './assets/models/villiers_tractors.glb');
    if (!gltf) return;
    const tpls = ['tractor_green_cab', 'tractor_red_classic', 'tractor_green_benne']
      .map((n) => gltf.scene.getObjectByName(n))
      .filter(Boolean);
    if (!tpls.length) return;

    const paths = (this.roadNet.tractor_paths || []).map((pts) => prepPoly(pts)).filter((p) => p.total > 70);
    const rng = seedRand(9090);
    const count = Math.min(9, paths.length);
    for (let i = 0; i < count; i++) {
      const tpl = tpls[i % tpls.length];
      const mesh = tpl.clone();
      makeBaseMatDoubleSide(mesh);
      this.group.add(mesh);
      this.tractors.push({
        mesh,
        pl: paths[(i * 7) % paths.length],
        dist: rng() * 40,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 4.0 + rng() * 2.4,
      });
    }

    // One hero parked red tractor right beside La Hélinière's open barn!
    if (tpls[1]) {
      const heroTr = tpls[1].clone();
      heroTr.position.set(44, this.physics.getTerrainY(44, 586) + 0.08, 586);
      heroTr.rotation.y = -2.25;
      makeBaseMatDoubleSide(heroTr);
      this.group.add(heroTr);
    }
  }

  async _loadPeopleAndCyclists() {
    const [pGltf, cGltf] = await Promise.all([
      loadGLB(this.loader, '../Dublin3D/assets/models/dublin_people_21diverse.glb'),
      loadGLB(this.loader, '../Dublin3D/assets/models/dublin_cyclists_3types.glb'),
    ]);
    const nPaths = (this.roadNet.npc_paths || []).map((pts) => prepPoly(pts)).filter((p) => p.total > 28);
    const rng = seedRand(4321);

    if (pGltf && pGltf.scene.children.length && nPaths.length) {
      const tpls = pGltf.scene.children;
      const count = 44;
      for (let i = 0; i < count; i++) {
        const pl = nPaths[(i * 3) % nPaths.length];
        const m = tpls[i % tpls.length].clone();
        makeBaseMatDoubleSide(m);
        this.group.add(m);
        this.people.push({
          mesh: m, pl, dist: rng() * pl.total, dir: i % 2 === 0 ? 1 : -1,
          speed: 1.15 + rng() * 0.55, sideOff: (i % 2 === 0 ? 1 : -1) * 2.4, phase: rng() * 6.28,
        });
      }
    }

    if (cGltf && cGltf.scene.children.length) {
      const cPaths = (this.roadNet.cycle_paths || []).map((pts) => prepPoly(pts)).filter((p) => p.total > 60);
      const tpls = cGltf.scene.children;
      for (let i = 0; i < Math.min(10, cPaths.length); i++) {
        const pl = cPaths[(i * 5) % cPaths.length];
        const m = tpls[i % tpls.length].clone();
        makeBaseMatDoubleSide(m);
        this.group.add(m);
        this.cyclists.push({
          mesh: m, pl, dist: rng() * pl.total, dir: i % 2 === 0 ? 1 : -1, speed: 4.5 + rng() * 2.2,
        });
      }
    }
  }

  async _loadAnimals() {
    const names = ['cow', 'horse', 'sheep', 'deer', 'dog', 'cat', 'swan'];
    const loaded = await Promise.all(names.map((nm) => loadGLB(this.loader, `../domaine/assets/models/animal_${nm}.glb`)));
    const map = {};
    names.forEach((nm, i) => { if (loaded[i]) map[nm] = loaded[i].scene; });
    const rng = seedRand(5353);

    // Grazing pasture animals
    for (const pz of (this.walkData.pasture_zones || [])) {
      const tpl = map[pz.animal];
      if (!tpl) continue;
      for (let i = 0; i < pz.count; i++) {
        const ax = pz.cx + (rng() - 0.5) * pz.w * 0.72;
        const az = pz.cz + (rng() - 0.5) * pz.h * 0.72;
        const m = tpl.clone();
        const sc = pz.animal === 'sheep' ? 0.92 : (pz.animal === 'horse' ? 1.12 : 1.0);
        m.scale.setScalar(sc * (0.9 + rng() * 0.22));
        m.position.set(ax, this.physics.getTerrainY(ax, az), az);
        m.rotation.y = rng() * Math.PI * 2;
        makeBaseMatDoubleSide(m);
        this.group.add(m);
        this.animals.push({
          mesh: m, cx: ax, cz: az, phase: rng() * 6.28,
          r: 3.5 + rng() * 5.0, spd: 0.14 + rng() * 0.12,
        });
      }
    }

    // Dog & cat relaxing in Domaine de La Hélinière yard (matches hero.jpg!)
    if (map.dog) {
      const dg = map.dog.clone();
      dg.position.set(58, this.physics.getTerrainY(58, 618), 618);
      dg.rotation.y = -1.2;
      makeBaseMatDoubleSide(dg);
      this.group.add(dg);
    }
    if (map.cat) {
      const ct = map.cat.clone();
      ct.position.set(66, this.physics.getTerrainY(66, 614), 614);
      ct.rotation.y = 0.8;
      makeBaseMatDoubleSide(ct);
      this.group.add(ct);
    }

    // Swans gliding gracefully on Étang de Villiers-Charlemagne & La Hélinière pond!
    if (map.swan) {
      const spots = [
        [-115, -812, 16], [-72, -830, 14], [-98, -782, 12],
        [28, 618, 5.5], [34, 622, 4.5],
      ];
      for (const [cx, cz, r] of spots) {
        const w = this.physics.getWaterAt(cx, cz);
        const wy = w ? w.water_y : this.physics.getTerrainY(cx, cz) - 0.1;
        const m = map.swan.clone();
        m.scale.setScalar(1.1);
        m.position.set(cx, wy + 0.04, cz);
        makeBaseMatDoubleSide(m);
        this.group.add(m);
        this.swans.push({ mesh: m, cx, cz, y: wy + 0.04, r, phase: rng() * 6.28, spd: 0.16 + rng() * 0.08 });
      }
    }
  }

  async _loadBirds() {
    const gltf = await loadGLB(this.loader, './assets/models/villiers_birds.glb');
    if (!gltf) return;
    const f = (n) => gltf.scene.getObjectByName(n);
    const rng = seedRand(2424);

    for (const br of (this.walkData.bird_roosts || [])) {
      if (br.type === 'heron_stand' && f('bird_heron_stand')) {
        const h = f('bird_heron_stand').clone();
        h.position.set(br.pos[0], this.physics.getTerrainY(br.pos[0], br.pos[2]), br.pos[2]);
        h.rotation.y = rng() * Math.PI * 2;
        makeBaseMatDoubleSide(h);
        this.group.add(h);
      } else if (br.type === 'heron_glide' && f('bird_heron_glide')) {
        const h = f('bird_heron_glide').clone();
        h.scale.setScalar(1.25);
        makeBaseMatDoubleSide(h);
        this.group.add(h);
        this.gliders.push({ mesh: h, cx: br.cx, cz: br.cz, r: br.r, y: br.y, phase: rng() * 6.28, spd: 0.24 });
      } else if (br.type === 'swallow_flock' && f('bird_swallow')) {
        const tpl = f('bird_swallow');
        for (let i = 0; i < (br.count || 18); i++) {
          const m = tpl.clone();
          m.scale.setScalar(1.3 + rng() * 0.6);
          this.group.add(m);
          this.swallows.push({
            mesh: m, cx: br.cx, cz: br.cz,
            r: br.r * (0.45 + rng() * 0.75), y: br.y + (rng() - 0.5) * 14,
            phase: rng() * 6.28, spd: 0.35 + rng() * 0.35,
          });
        }
      }
    }

    // Mallard ducks bobbing on both ponds
    if (f('bird_duck')) {
      for (const [dx, dz, r] of [[-105, -792, 9], [-88, -826, 8], [-128, -795, 7], [26, 616, 3.8], [32, 614, 3.5]]) {
        const w = this.physics.getWaterAt(dx, dz);
        const wy = w ? w.water_y : this.physics.getTerrainY(dx, dz);
        const m = f('bird_duck').clone();
        m.position.set(dx, wy, dz);
        this.group.add(m);
        this.ducks.push({ mesh: m, cx: dx, cz: dz, y: wy, r, phase: rng() * 6.28, spd: 0.22 + rng() * 0.1 });
      }
    }
  }

  async _loadMeadowGrass() {
    // Lightweight GPU-instanced meadow grass blades sampled cleanly from data/grass_mask.png!
    const img = await new Promise((res) => {
      const el = new Image(); el.onload = () => res(el); el.onerror = () => res(null); el.src = './data/grass_mask.png';
    });
    if (!img) return;
    const cw = 256, ch = 480;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, cw, ch);
    const data = ctx.getImageData(0, 0, cw, ch).data;

    const b = this.walkData.bounds;
    const rng = seedRand(6060);
    const pts = [];
    for (let i = 0; i < 6500; i++) {
      const x = b.x_min + rng() * (b.x_max - b.x_min);
      const z = b.z_min + rng() * (b.z_max - b.z_min);
      const u = Math.floor(((x - b.x_min) / (b.x_max - b.x_min)) * (cw - 1));
      const v = Math.floor(((z - b.z_min) / (b.z_max - b.z_min)) * (ch - 1));
      if (data[(v * cw + u) * 4] > 140) {
        pts.push([x, this.physics.getTerrainY(x, z), z, 0.55 + rng() * 0.55]);
      }
    }
    if (!pts.length) return;
    const blade = new THREE.ConeGeometry(0.18, 0.58, 3);
    blade.translate(0, 0.29, 0);
    const gMat = new THREE.MeshStandardMaterial({ color: 0x5c8b3c, roughness: 0.92, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(blade, gMat, pts.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pts.length; i++) {
      dummy.position.set(pts[i][0], pts[i][1] - 0.04, pts[i][2]);
      dummy.rotation.set(0, rng() * Math.PI, 0);
      dummy.scale.set(1.2, pts[i][3], 1.2);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    this.group.add(im);
  }

  update(dt, elapsed) {
    this.windTime.value = elapsed;
    const t = this._tmp;

    // 1. Cars on French RIGHT-hand side!
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      c.dist += c.dir * c.speed * dt;
      if (c.dist > c.pl.total) { c.dist = c.pl.total; c.dir = -1; }
      else if (c.dist < 0) { c.dist = 0; c.dir = 1; }
      samplePoly(c.pl, c.dist, t);
      const vx = t.tx * c.dir, vz = t.tz * c.dir;
      // French RIGHT normal in Three.js XZ for forward (vx, vz) is (-vz, +vx)!
      const rx = -vz, rz = vx;
      const x = t.x + rx * c.laneOff;
      const z = t.z + rz * c.laneOff;
      c.mesh.position.set(x, this.physics.getTerrainY(x, z) + 0.16, z);
      c.mesh.rotation.y = Math.atan2(-vx, -vz);
    }

    // 2. Tractors on country lanes (RIGHT-hand side!)
    for (let i = 0; i < this.tractors.length; i++) {
      const tr = this.tractors[i];
      tr.dist += tr.dir * tr.speed * dt;
      if (tr.dist > tr.pl.total) { tr.dist = tr.pl.total; tr.dir = -1; }
      else if (tr.dist < 0) { tr.dist = 0; tr.dir = 1; }
      samplePoly(tr.pl, tr.dist, t);
      const vx = t.tx * tr.dir, vz = t.tz * tr.dir;
      const x = t.x - vz * 1.15, z = t.z + vx * 1.15;
      tr.mesh.position.set(x, this.physics.getTerrainY(x, z) + 0.14, z);
      tr.mesh.rotation.y = Math.atan2(-vx, -vz);
    }

    // 3. Strolling pedestrians
    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i];
      p.dist += p.dir * p.speed * dt;
      if (p.dist > p.pl.total) { p.dist = p.pl.total; p.dir = -1; }
      else if (p.dist < 0) { p.dist = 0; p.dir = 1; }
      samplePoly(p.pl, p.dist, t);
      const vx = t.tx * p.dir, vz = t.tz * p.dir;
      const x = t.x - vz * p.sideOff, z = t.z + vx * p.sideOff;
      const bob = Math.abs(Math.sin(elapsed * 5.2 + p.phase)) * 0.05;
      p.mesh.position.set(x, this.physics.getTerrainY(x, z) + 0.12 + bob, z);
      p.mesh.rotation.y = Math.atan2(vx, vz);
    }

    // 4. Cyclists
    for (let i = 0; i < this.cyclists.length; i++) {
      const c = this.cyclists[i];
      c.dist += c.dir * c.speed * dt;
      if (c.dist > c.pl.total) { c.dist = c.pl.total; c.dir = -1; }
      else if (c.dist < 0) { c.dist = 0; c.dir = 1; }
      samplePoly(c.pl, c.dist, t);
      const vx = t.tx * c.dir, vz = t.tz * c.dir;
      const x = t.x - vz * 1.9, z = t.z + vx * 1.9;
      c.mesh.position.set(x, this.physics.getTerrainY(x, z) + 0.14, z);
      c.mesh.rotation.y = Math.atan2(vx, vz);
    }

    // 5. Pasture animals gentle wander
    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      const ang = elapsed * a.spd + a.phase;
      const x = a.cx + Math.cos(ang) * a.r;
      const z = a.cz + Math.sin(ang * 0.7) * a.r;
      a.mesh.position.set(x, this.physics.getTerrainY(x, z), z);
      a.mesh.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang * 0.7) * 0.7);
    }

    // 6. Swans & Ducks on ponds
    for (const sw of this.swans) {
      const a = elapsed * sw.spd + sw.phase;
      sw.mesh.position.set(sw.cx + Math.cos(a) * sw.r, sw.y + Math.sin(elapsed * 2 + sw.phase) * 0.02, sw.cz + Math.sin(a) * sw.r);
      sw.mesh.rotation.y = -a + Math.PI * 0.5;
    }
    for (const dk of this.ducks) {
      const a = elapsed * dk.spd + dk.phase;
      dk.mesh.position.set(dk.cx + Math.cos(a) * dk.r, dk.y + Math.sin(elapsed * 2.5 + dk.phase) * 0.02, dk.cz + Math.sin(a) * dk.r);
      dk.mesh.rotation.y = -a + Math.PI * 0.5;
    }

    // 7. Gliding Grey Herons & Wheeling Swallow Flocks
    for (const g of this.gliders) {
      const a = elapsed * g.spd + g.phase;
      g.mesh.position.set(g.cx + Math.cos(a) * g.r, g.y + Math.sin(a * 1.6) * 2.0, g.cz + Math.sin(a) * g.r);
      g.mesh.rotation.y = -a;
      g.mesh.rotation.z = 0.16;
    }
    for (const s of this.swallows) {
      const a = elapsed * s.spd + s.phase;
      s.mesh.position.set(s.cx + Math.cos(a) * s.r, s.y + Math.sin(elapsed * 1.8 + s.phase) * 3.0, s.cz + Math.sin(a) * s.r);
      s.mesh.rotation.y = -a;
      s.mesh.rotation.z = 0.25 + Math.sin(elapsed * 12 + s.phase) * 0.22;
    }
  }
}
