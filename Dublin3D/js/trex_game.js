// Chrome T-Rex: Dublin Discovery & Rampage Game ("Restore Dublin's Offline Wi-Fi!")
//   - 3D Hovering Golden Chrome Wi-Fi Relics & Stomp Rings at curated iconic Dublin Landmarks
//     (spanning Google HQ, Temple Bar, Spire, St Stephen's Green, Clontarf, Poolbeg, Four Courts,
//      Guinness Storehouse, Heuston Station, Dublin Zoo, Wellington Monument, Aras an Uachtarain,
//      Papal Cross, Magazine Fort, War Memorial Gardens & Kilmainham Gaol!)
//   - ~65 Collectable 3D Chrome-Dino Pixel Cacti along Dublin avenues & Phoenix Park (grant +3.5s Turbo Dash!)
//   - Live Chaos Combo scoring for smashing cars, buses, trees & street props + startling Dubliners
//   - 6 T-Rex Evolution Ranks unlocking faster Sprint, higher Super-Leap, wider Mega-Roar & Golden Voxel Crown!
import * as THREE from 'three';

const CURATED_RELIC_IDS = [
  'barrow_skybridge',
  'bolands_twin_bridges',
  'grand_canal_square',
  'samuel_beckett',
  'convention_centre',
  'custom_house',
  'spire_gpo',
  'hapenny_bridge',
  'temple_bar_pub',
  'trinity_campanile',
  'grafton_street',
  'fusiliers_arch',
  'merrion_square',
  'pepper_canister',
  'portobello_harbour',
  'aviva_stadium',
  'poolbeg_chimneys',
  'poolbeg_lighthouse',
  'croke_park_stadium',
  'clontarf_castle',
  'dublin_castle',
  'christ_church',
  'st_patricks_cathedral',
  'four_courts',
  'smithfield_chimney',
  'guinness_storehouse',
  'collins_barracks',
  'heuston_station',
  'imma_kilmainham',
  'kilmainham_gaol',
  'war_memorial_gardens',
  'magazine_fort',
  'phoenix_park_wellington',
  'peoples_gardens',
  'dublin_zoo',
  'phoenix_monument',
  'aras_an_uachtarain',
  'papal_cross',
  'ashtown_castle',
  // v33: North-Central Dublin (Parnell Sq, King's Inns, Broadstone, Dalymount, Glasnevin & Botanic Gardens!)
  'parnell_garden_remembrance',
  'kings_inns',
  'broadstone_station',
  'dalymount_park',
  'glasnevin_round_tower',
  'botanic_gardens',
  // v33: South Dublin (Ballsbridge, RDS Arena, Herbert Park, Sandymount Strand, Ranelagh & Rathmines!)
  'rds_arena',
  'herbert_park',
  'sandymount_strand',
  'ranelagh_village',
  'rathmines_town_hall',
  // v34: Drumcondra, Marino Casino, St. Anne's Park, Clontarf Castle Folly, Harold's Cross & Sundrive!
  'casino_marino',
  'tolka_park',
  'st_patricks_drumcondra',
  'marino_crescent',
  'st_annes_castle_folly',
  'st_annes_rose_garden',
  'st_annes_red_stables',
  'st_annes_roman_temple',
  'harolds_cross_park',
  'harolds_cross_bridge',
  'mount_jerome_chapel',
  'sundrive_velodrome',
  // v35: UCD Belfield, Donnybrook, RTÉ Montrose, Merrion Strand, Milltown Viaduct, Rathgar, Dunsink & Royal Canal!
  'ucd_belfield',
  'energia_donnybrook',
  'rte_montrose',
  'merrion_strand',
  'milltown_viaduct',
  'dodder_orwell_weir',
  'rathgar_village',
  'clonskeagh_dodder',
  'dunsink_observatory',
  'royal_canal_ashtown',
  'tolka_valley_park',
  'cabra_gaa_park',
];

export const TREX_RANKS = [
  { min: 0,  title: 'Offline Hatchling',    badge: '🥚', speedMul: 1.00, jumpMul: 1.00, roarR: 68,  crown: false, perk: 'Stomp or Roar [R] inside glowing rings to claim Relics' },
  { min: 3,  title: 'Liffey Stomper',       badge: '🦖', speedMul: 1.14, jumpMul: 1.08, roarR: 80,  crown: false, perk: '+14% Sprint Speed & wider Stomp Shockwaves!' },
  { min: 7,  title: 'Luas Chaser',          badge: '⚡', speedMul: 1.24, jumpMul: 1.22, roarR: 92,  crown: false, perk: 'Super Leap (+22% Jump Height) — vault Dublin buses!' },
  { min: 12, title: 'Guinness Titan',       badge: '🔥', speedMul: 1.32, jumpMul: 1.30, roarR: 108, crown: false, perk: 'Mega Roar (108m scatter) & +32% Sprint Speed!' },
  { min: 18, title: 'King of Phoenix Park', badge: '👑', speedMul: 1.42, jumpMul: 1.38, roarR: 125, crown: true,  perk: 'Golden Voxel Crown unlocked + 42% Turbo Stride!' },
  { min: 999,title: 'Legend of Dublin',     badge: '🏆', speedMul: 1.50, jumpMul: 1.45, roarR: 140, crown: true,  perk: 'All Dublin Relics claimed — Supreme Chrome T-Rex!' },
];

const PIXEL_BURST_COLS = [0x00f5d4, 0xffd166, 0xff4fa3, 0x34d399, 0xffffff];
const _TDUMMY = new THREE.Object3D();

function markInstRange(attr, elemCount) {
  if (!attr || elemCount <= 0) return;
  if (typeof attr.clearUpdateRanges === 'function') {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, elemCount);
  } else if (attr.updateRange) {
    attr.updateRange.offset = 0;
    attr.updateRange.count = elemCount;
  }
  attr.needsUpdate = true;
}

function makeBakedVoxelPbrMat() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1.0,
    metalness: 1.0,
    vertexColors: true,
    flatShading: true,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `attribute vec2 aPbrRM;\nattribute vec3 aPbrEm;\nvarying vec2 vPbrRM;\nvarying vec3 vPbrEm;\n` +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvPbrRM = aPbrRM;\nvPbrEm = aPbrEm;`);
    shader.fragmentShader =
      `varying vec2 vPbrRM;\nvarying vec3 vPbrEm;\n` +
      shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = vPbrRM.x;`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nmetalnessFactor = vPbrRM.y;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vPbrEm;`);
  };
  mat.customProgramCacheKey = () => 'dub36_trex_baked_pbr';
  return mat;
}

function mergeBakedVoxelParts(parts) {
  const pos = [], nrm = [], col = [], rm = [], em = [];
  const tmpC = new THREE.Color(), tmpE = new THREE.Color();
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
    if (part.x || part.y || part.z) g.translate(part.x || 0, part.y || 0, part.z || 0);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const vCnt = p.length / 3;
    tmpC.setHex(part.color);
    tmpE.setHex(part.emissive || 0x000000);
    const ei = part.emissiveIntensity || 0;
    const er = tmpE.r * ei, eg = tmpE.g * ei, eb = tmpE.b * ei;
    const rVal = part.roughness ?? 0.5;
    const mVal = part.metalness ?? 0.0;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nrm.push(n[i]); }
    for (let i = 0; i < vCnt; i++) {
      col.push(tmpC.r, tmpC.g, tmpC.b);
      rm.push(rVal, mVal);
      em.push(er, eg, eb);
    }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('aPbrRM', new THREE.Float32BufferAttribute(rm, 2));
  out.setAttribute('aPbrEm', new THREE.Float32BufferAttribute(em, 3));
  out.computeBoundingSphere();
  return out;
}

function makeVolumetricRelicBeamMat(hexColor, baseOpacity) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uOpacity: { value: baseOpacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 lp = vec4(position, 1.0);
        vec3 ln = normal;
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp;
          ln = mat3(instanceMatrix) * ln;
        #endif
        vec4 wp = modelMatrix * lp;
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * ln);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        float vFade = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.28, 1.0, vUv.y));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float edge = pow(abs(dot(normalize(vNormalW), V)), 2.2);
        float dist = length(cameraPosition - vWorldPos);
        float dFade = smoothstep(14.0, 34.0, dist) * (1.0 - smoothstep(180.0, 460.0, dist));
        float alpha = vFade * edge * dFade * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor * (1.0 + vFade * 0.35), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export class TrexDiscoveryGame {
  constructor(scene, walkData, physics) {
    this.scene = scene;
    this.walkData = walkData;
    this.physics = physics;
    this.group = new THREE.Group();
    this.group.name = 'TrexDiscoveryGame';
    this.group.visible = false;
    this.scene.add(this.group);

    this.active = false;
    this.relics = [];
    this.cacti = [];
    this.particles = [];

    this.claimedCount = 0;
    this.chaosScore = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.dashTimer = 0;
    this.rankIdx = 0;
    this.victoryFired = false;
    this.stats = {
      cars: 0,
      trees: 0,
      props: 0,
      startled: 0,
      cacti: 0,
    };

    this._initAssets();
    this._buildRelics();
    this._buildCacti();
    // Update final rank threshold to match exact relic count
    TREX_RANKS[TREX_RANKS.length - 1].min = Math.max(24, this.relics.length);
  }

  _initAssets() {
    this._bakedPbrMat = makeBakedVoxelPbrMat();
    this._aquaMat = new THREE.MeshStandardMaterial({
      color: 0x00f5d4,
      emissive: 0x00d9b8,
      emissiveIntensity: 0.58,
      roughness: 0.22,
      metalness: 0.35,
      flatShading: true,
    });

    const CHAR = { color: 0x3c4043, roughness: 0.82, metalness: 0.08 };
    const GOLD = { color: 0xffd166, emissive: 0xffa800, emissiveIntensity: 0.42, roughness: 0.25, metalness: 0.72 };
    const AQUA = { color: 0x00f5d4, emissive: 0x00d9b8, emissiveIntensity: 0.58, roughness: 0.22, metalness: 0.35 };
    const CACT = { color: 0x22c55e, emissive: 0x10b981, emissiveIntensity: 0.24, roughness: 0.72, metalness: 0.05 };

    this._emblemGeo = mergeBakedVoxelParts([
      { geo: new THREE.BoxGeometry(2.8, 1.2, 2.0), y: -1.2, ...CHAR },
      { geo: new THREE.BoxGeometry(1.1, 1.1, 1.1), y: 0.2, ...GOLD },
      { geo: new THREE.BoxGeometry(2.6, 0.62, 0.72), y: 1.65, ...AQUA },
      { geo: new THREE.BoxGeometry(4.2, 0.62, 0.72), y: 2.85, ...GOLD },
      { geo: new THREE.BoxGeometry(5.6, 0.62, 0.72), y: 4.05, ...AQUA },
    ]);
    this._trophyBaseGeo = mergeBakedVoxelParts([
      { geo: new THREE.BoxGeometry(3.2, 1.6, 3.2), y: 0.8, ...CHAR },
      { geo: new THREE.BoxGeometry(0.55, 6.2, 0.55), y: 4.5, ...GOLD },
    ]);
    this._trophyCrownGeo = new THREE.OctahedronGeometry(1.5, 0);
    this._cactusGeo = mergeBakedVoxelParts([
      { geo: new THREE.BoxGeometry(1.05, 4.4, 1.05), y: 2.2, ...CACT },
      { geo: new THREE.BoxGeometry(1.05, 0.85, 0.85), x: -0.95, y: 2.2, ...CACT },
      { geo: new THREE.BoxGeometry(0.85, 1.75, 0.85), x: -1.35, y: 3.0, ...CACT },
      { geo: new THREE.BoxGeometry(1.05, 0.85, 0.85), x: 0.95, y: 1.55, ...CACT },
      { geo: new THREE.BoxGeometry(0.85, 1.65, 0.85), x: 1.35, y: 2.35, ...CACT },
      { geo: new THREE.BoxGeometry(0.75, 0.45, 0.75), y: 4.65, ...GOLD },
    ]);

    this._beamGeo = new THREE.CylinderGeometry(0.45, 1.55, 58, 16, 1, true);
    this._beamGeo.translate(0, 29.0, 0);
    this._beamMat = makeVolumetricRelicBeamMat(0x00f5d4, 0.20);
    this._ringGeo = new THREE.RingGeometry(6.8, 7.9, 32);
    this._ringGeo.rotateX(-Math.PI / 2);
    this._ringMat = new THREE.MeshBasicMaterial({
      color: 0x00f5d4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._cactusRingGeo = new THREE.RingGeometry(2.1, 2.55, 20);
    this._cactusRingGeo.rotateX(-Math.PI / 2);
    this._cactusRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._partGeo = new THREE.BoxGeometry(0.9, 0.9, 0.9);
    this._partMats = PIXEL_BURST_COLS.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  }

  _mkInst(geo, mat, cap) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, cap));
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.count = 0;
    m.visible = false;
    this.group.add(m);
    return m;
  }

  _buildRelics() {
    const byId = new Map();
    for (const lm of (this.walkData?.landmarks || [])) byId.set(lm.id, lm);
    const gy = this.walkData?.ground_y || 4.68;

    const chosen = [];
    for (const id of CURATED_RELIC_IDS) {
      const lm = byId.get(id);
      if (lm) chosen.push(lm);
    }
    if (chosen.length < 12) {
      for (const lm of (this.walkData?.landmarks || [])) {
        if (lm.discoverable && !chosen.includes(lm)) chosen.push(lm);
        if (chosen.length >= 30) break;
      }
    }

    for (let i = 0; i < chosen.length; i++) {
      const lm = chosen[i];
      const wx = lm.pos[0], wz = lm.pos[2];
      const sy = this.physics ? this.physics.getSurfaceY(wx, wz, true) : gy + 0.14;
      this.relics.push({
        id: lm.id,
        title: lm.title,
        subtitle: lm.subtitle,
        pos: [wx, sy, wz],
        claimed: false,
        phase: i * 0.73,
      });
    }
    const rCap = this.relics.length;
    this.beamInst = this._mkInst(this._beamGeo, this._beamMat, rCap);
    this.ringInst = this._mkInst(this._ringGeo, this._ringMat, rCap);
    this.emblemInst = this._mkInst(this._emblemGeo, this._bakedPbrMat, rCap);
    this.trophyBaseInst = this._mkInst(this._trophyBaseGeo, this._bakedPbrMat, rCap);
    this.trophyCrownInst = this._mkInst(this._trophyCrownGeo, this._aquaMat, rCap);
  }

  _buildCacti() {
    // Place iconic Chrome Pixel Cacti along key exploration corridors:
    // Barrow St -> Liffey Quays -> Temple Bar -> O'Connell -> Four Courts -> Heuston -> Chesterfield Ave -> Phoenix Park!
    const anchors = [
      // Google HQ -> Grand Canal -> Beckett -> Custom House -> O'Connell -> Temple Bar
      [-25, 45], [-90, -180], [-210, -430], [-360, -640], [-580, -810], [-880, -820],
      [-1180, -810], [-1480, -840], [-1580, -960], [-1720, -640], [-1860, -560],
      // Grafton -> St Stephen's Green -> Merrion -> Portobello -> Baggot
      [-1630, -160], [-1520, 120], [-1380, 260], [-1020, 40], [-740, 210], [-520, 380],
      [-1720, 560], [-1880, 920],
      // Ringsend -> Aviva -> Poolbeg -> Clontarf -> Croke Park
      [210, -110], [450, 280], [880, -140], [1620, -180], [2680, 140], [4200, -100], [5180, -150],
      [-920, -1520], [-1020, -2040], [160, -2420], [1050, -2480], [1860, -2380], [3120, -2280],
      // Historic West Dublin: Dublin Castle -> Christ Church -> Four Courts -> Smithfield -> Guinness -> Collins -> Heuston!
      [-2080, -440], [-2240, -580], [-2340, -180], [-2560, -660], [-2790, -830],
      [-3040, -760], [-3280, -480], [-3340, -820], [-3560, -740], [-3690, -760],
      // Heuston -> Parkgate -> Chesterfield Avenue -> Phoenix Park Heart (super fun sprint corridor!)
      [-3880, -840], [-4040, -935], [-4240, -1040], [-4420, -1140], [-4560, -1240],
      [-4720, -1360], [-4880, -1470], [-5050, -1580], [-5210, -1690], [-5360, -1795],
      [-5540, -1910], [-5740, -2035], [-5940, -2160], [-6140, -2290],
      // Phoenix Park branches: People's Gardens, Dublin Zoo, Aras, Papal Cross, Magazine Fort, War Memorial, Kilmainham!
      [-4310, -1420], [-4560, -1680], [-5390, -2020], [-5680, -1680], [-5960, -1700],
      [-6220, -2060], [-6320, -2460], [-5120, -940], [-5280, -680], [-4940, -420], [-4540, -340],
      // v33 North-Central trail: O'Connell -> Parnell Sq -> King's Inns -> Broadstone -> Phibsborough -> Dalymount -> Glasnevin -> Botanic Gardens!
      [-1720, -1240], [-1860, -1490], [-2120, -1650], [-2340, -1350], [-2510, -1690], [-2540, -2020],
      [-2590, -2420], [-2680, -2840], [-2740, -3210], [-2540, -3460], [-2360, -3540], [-2020, -2940],
      // v33 South Dublin trail: Aviva -> Ballsbridge -> RDS -> Herbert Park -> Sandymount -> Baggot -> Ranelagh -> Rathmines!
      [340, 860], [435, 1180], [505, 1520], [280, 1490], [60, 1460], [920, 1160],
      [1480, 920], [1920, 1280], [2020, 1780], [-560, 1080], [-960, 1340], [-1180, 1540],
      [-1560, 1620], [-1920, 1690], [-1910, 1340],
      // v34 Drumcondra -> Casino at Marino -> St. Anne's Park -> Clontarf Castle Folly -> Harold's Cross -> Mount Jerome -> Sundrive!
      [-1190, -3150], [-1050, -3048], [-1120, -3340], [-520, -3120], [120, -3180], [578, -3370],
      [280, -2938], [1760, -3300], [2480, -3320], [3120, -3270], [3370, -3475], [3620, -3360],
      [3815, -3400], [3768, -3230], [-2745, 1060], [-2865, 1715], [-3020, 1820], [-3144, 1890],
      [-3360, 1850], [-3485, 1850],
    ];
    const gy = this.walkData?.ground_y || 4.68;
    for (let i = 0; i < anchors.length; i++) {
      let [wx, wz] = anchors[i];
      if (this.physics) {
        if (this.physics.isOnWaterNotBridge(wx, wz)) continue;
        // Nudge cleanly out of any building footprint
        const probe = new THREE.Vector3(wx, gy + 1.0, wz);
        this.physics.resolveBuildingCollision(probe, 3.0, gy, gy + 6.0);
        wx = probe.x; wz = probe.z;
      }
      const sy = this.physics ? this.physics.getSurfaceY(wx, wz, true) : gy + 0.14;
      this.cacti.push({
        pos: [wx, sy, wz],
        collected: false,
        phase: i * 1.13,
      });
    }
    this.cactusInst = this._mkInst(this._cactusGeo, this._bakedPbrMat, this.cacti.length);
    this.cactusRingInst = this._mkInst(this._cactusRingGeo, this._cactusRingMat, this.cacti.length);
  }

  setVisible(vis) {
    this.active = !!vis;
    this.group.visible = !!vis;
  }

  getRank() {
    return TREX_RANKS[this.rankIdx] || TREX_RANKS[0];
  }

  getSpeedMultiplier() {
    const base = this.getRank().speedMul;
    return this.dashTimer > 0 ? base * 1.32 : base;
  }

  getJumpMultiplier() {
    return this.getRank().jumpMul;
  }

  getRoarRadius() {
    return this.getRank().roarR;
  }

  reset() {
    this.claimedCount = 0;
    this.chaosScore = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.dashTimer = 0;
    this.rankIdx = 0;
    this.victoryFired = false;
    this.stats = { cars: 0, trees: 0, props: 0, startled: 0, cacti: 0 };
    for (const r of this.relics) r.claimed = false;
    for (const c of this.cacti) c.collected = false;
  }

  _spawnPixelBurst(x, y, z, count = 26) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this._partGeo, this._partMats[i % this._partMats.length]);
      m.position.set(x, y + 4.0, z);
      this.group.add(m);
      const a = Math.random() * Math.PI * 2;
      const spd = 7 + Math.random() * 15;
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 10 + Math.random() * 14,
        vz: Math.sin(a) * spd,
        life: 1.65 + Math.random() * 0.7,
      });
    }
  }

  _bumpCombo(pts) {
    if (this.comboTimer > 0) this.combo = Math.min(5, this.combo + 1);
    else this.combo = 1;
    this.comboTimer = 4.2;
    const gained = Math.round(pts * this.combo);
    this.chaosScore += gained;
    return gained;
  }

  recordSmash(kind, pos) {
    if (!this.active) return 0;
    if (kind === 'car') { this.stats.cars += 1; return this._bumpCombo(150); }
    if (kind === 'bus') { this.stats.cars += 1; return this._bumpCombo(260); }
    if (kind === 'tree') { this.stats.trees += 1; return this._bumpCombo(40); }
    if (kind === 'prop') { this.stats.props += 1; return this._bumpCombo(35); }
    return 0;
  }

  recordRoar(startledCount) {
    if (!this.active || startledCount <= 0) return 0;
    this.stats.startled += startledCount;
    return this._bumpCombo(startledCount * 18);
  }

  /** Trigger Relic claim check from Roar or Ground-Slam at extended radius! */
  checkActionClaim(rexPos, actionRadius, callbacks) {
    if (!this.active) return;
    for (const r of this.relics) {
      if (r.claimed) continue;
      const d = Math.hypot(rexPos.x - r.pos[0], rexPos.z - r.pos[2]);
      if (d <= actionRadius) {
        this._claimRelic(r, callbacks);
      }
    }
  }

  _claimRelic(r, callbacks) {
    if (r.claimed) return;
    r.claimed = true;
    this.claimedCount += 1;
    this.chaosScore += 500;
    this._spawnPixelBurst(r.pos[0], r.pos[1], r.pos[2], 32);

    // Check Rank-Up
    let rankedUp = null;
    while (this.rankIdx + 1 < TREX_RANKS.length && this.claimedCount >= TREX_RANKS[this.rankIdx + 1].min) {
      this.rankIdx += 1;
      rankedUp = TREX_RANKS[this.rankIdx];
    }

    if (callbacks?.onRelicClaim) {
      callbacks.onRelicClaim(r, this.claimedCount, this.relics.length, rankedUp);
    }
    if (!this.victoryFired && this.claimedCount >= this.relics.length) {
      this.victoryFired = true;
      if (callbacks?.onVictory) callbacks.onVictory(this);
    }
  }

  /** Nearest unclaimed Relic + relative bearing arrow to guide exploration! */
  getNearestUnclaimed(pos, camYaw) {
    let best = null, bestD = Infinity;
    for (const r of this.relics) {
      if (r.claimed) continue;
      const d = Math.hypot(r.pos[0] - pos.x, r.pos[2] - pos.z);
      if (d < bestD) { bestD = d; best = r; }
    }
    if (!best) return null;
    const dx = best.pos[0] - pos.x;
    const dz = best.pos[2] - pos.z;
    // Camera forward vector is (-sin(camYaw), -cos(camYaw)); right is (cos(camYaw), -sin(camYaw))
    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
    const fDot = dx * fwdX + dz * fwdZ;
    const rDot = dx * rightX + dz * rightZ;
    // Screen-space angle in degrees: 0 = straight ahead (↑), +90 = right (→), -90 = left (←)
    const angDeg = Math.atan2(rDot, fDot) * (180 / Math.PI);
    const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
    const idx = ((Math.round(angDeg / 45) % 8) + 8) % 8;
    return { relic: best, dist: bestD, deg: angDeg, arrow: arrows[idx] };
  }

  update(dt, rexPos, callbacks) {
    if (!this.active) return;

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 1;
    }
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
    }

    const t = performance.now() * 0.001;

    // 1. Update GPU-Instanced Relics (74 landmarks collapsed into 5 instanced draw calls!)
    let bCnt = 0, rCnt = 0, eCnt = 0, tCnt = 0;
    for (let i = 0; i < this.relics.length; i++) {
      const r = this.relics[i];
      const d = Math.hypot(rexPos.x - r.pos[0], rexPos.z - r.pos[2]);
      if (r.claimed) {
        if (d < 360) {
          _TDUMMY.position.set(r.pos[0], r.pos[1], r.pos[2]);
          _TDUMMY.rotation.set(0, 0, 0);
          _TDUMMY.scale.set(1, 1, 1);
          _TDUMMY.updateMatrix();
          this.trophyBaseInst.setMatrixAt(tCnt, _TDUMMY.matrix);
          _TDUMMY.position.set(r.pos[0], r.pos[1] + 8.4, r.pos[2]);
          _TDUMMY.rotation.set(0, t * 1.4 + r.phase, 0);
          _TDUMMY.updateMatrix();
          this.trophyCrownInst.setMatrixAt(tCnt, _TDUMMY.matrix);
          tCnt++;
        }
        continue;
      }
      if (d <= 18.5) {
        this._claimRelic(r, callbacks);
        continue;
      }
      if (d >= 560) continue;
      if (d < 460) {
        _TDUMMY.position.set(r.pos[0], r.pos[1], r.pos[2]);
        _TDUMMY.rotation.set(0, 0, 0);
        _TDUMMY.scale.set(1, 1, 1);
        _TDUMMY.updateMatrix();
        this.beamInst.setMatrixAt(bCnt++, _TDUMMY.matrix);
      }
      if (d < 280) {
        _TDUMMY.position.set(r.pos[0], r.pos[1] + 7.2 + Math.sin(t * 2.6 + r.phase) * 1.15, r.pos[2]);
        _TDUMMY.rotation.set(0, t * 1.7 + r.phase, 0);
        _TDUMMY.scale.set(1, 1, 1);
        _TDUMMY.updateMatrix();
        this.emblemInst.setMatrixAt(eCnt++, _TDUMMY.matrix);

        const sc = 1.0 + Math.sin(t * 3.4 + r.phase) * 0.09;
        _TDUMMY.position.set(r.pos[0], r.pos[1] + 0.28, r.pos[2]);
        _TDUMMY.rotation.set(0, 0, 0);
        _TDUMMY.scale.set(sc, 1, sc);
        _TDUMMY.updateMatrix();
        this.ringInst.setMatrixAt(rCnt++, _TDUMMY.matrix);
      }
    }

    // 2. Update GPU-Instanced Chrome Pixel Cacti (110+ cacti collapsed into 2 instanced draw calls!)
    let cCnt = 0;
    for (let i = 0; i < this.cacti.length; i++) {
      const c = this.cacti[i];
      if (c.collected) continue;
      const d = Math.hypot(rexPos.x - c.pos[0], rexPos.z - c.pos[2]);
      if (d <= 7.8) {
        c.collected = true;
        this.stats.cacti += 1;
        this.dashTimer = Math.max(this.dashTimer, 3.6);
        const pts = this._bumpCombo(75);
        this._spawnPixelBurst(c.pos[0], c.pos[1], c.pos[2], 12);
        if (callbacks?.onCactusCollect) callbacks.onCactusCollect(pts, this.stats.cacti, this.cacti.length);
        continue;
      }
      if (d >= 260) continue;
      _TDUMMY.position.set(c.pos[0], c.pos[1] + Math.sin(t * 3.0 + c.phase) * 0.35, c.pos[2]);
      _TDUMMY.rotation.set(0, t * 1.1 + c.phase, 0);
      _TDUMMY.scale.set(1, 1, 1);
      _TDUMMY.updateMatrix();
      this.cactusInst.setMatrixAt(cCnt, _TDUMMY.matrix);
      _TDUMMY.position.set(c.pos[0], c.pos[1] + 0.16, c.pos[2]);
      _TDUMMY.rotation.set(0, 0, 0);
      _TDUMMY.updateMatrix();
      this.cactusRingInst.setMatrixAt(cCnt, _TDUMMY.matrix);
      cCnt++;
    }

    const commit = (im, cnt) => {
      if (!im) return;
      im.count = cnt;
      im.visible = cnt > 0;
      if (cnt > 0) markInstRange(im.instanceMatrix, cnt * 16);
    };
    commit(this.beamInst, bCnt);
    commit(this.ringInst, rCnt);
    commit(this.emblemInst, eCnt);
    commit(this.trophyBaseInst, tCnt);
    commit(this.trophyCrownInst, tCnt);
    commit(this.cactusInst, cCnt);
    commit(this.cactusRingInst, cCnt);

    // 3. Update Pixel Burst Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= 26.0 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 5.5 * dt;
      p.mesh.rotation.y += 4.2 * dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }
}
