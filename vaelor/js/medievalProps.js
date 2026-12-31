import * as THREE from 'three';

export const MEDIEVAL_ITEMS = [
  { id: 'med_carriage_wood', tab: 'medieval', isMedieval: true, sub: 'Attelages', name: 'Calèche & Cheval (Bois)', icon: '🐎', swatch: '#8b5e34', kind: 'carriage', w: 2.6, d: 6.2, h: 3.0, blocksCamera: false },
  { id: 'med_carriage_royal', tab: 'medieval', isMedieval: true, sub: 'Attelages', name: 'Carrosse Royal Bleu', icon: '👑', swatch: '#1d4ed8', kind: 'carriage', w: 2.8, d: 6.6, h: 3.3, blocksCamera: false },
  { id: 'med_war_wagon', tab: 'medieval', isMedieval: true, sub: 'Attelages', name: 'Chariot de Ravitaillement', icon: '🛞', swatch: '#b08968', kind: 'carriage', w: 2.5, d: 5.8, h: 2.7, blocksCamera: false },
  { id: 'med_barrel_cart', tab: 'medieval', isMedieval: true, sub: 'Attelages', name: 'Charrette à Tonneaux', icon: '🛢️', swatch: '#784421', kind: 'carriage', w: 1.8, d: 3.0, h: 1.5, blocksCamera: false },
  { id: 'med_trebuchet', tab: 'medieval', isMedieval: true, sub: 'Siège', name: 'Trébuchet de Siège', icon: '🏗️', swatch: '#6c4f3d', kind: 'siege', w: 4.4, d: 6.8, h: 6.8, blocksCamera: true },
  { id: 'med_windmill', tab: 'medieval', isMedieval: true, sub: 'Bâtiments', name: 'Moulin à Vent en Pierre', icon: '🌬️', swatch: '#cbd5e1', kind: 'tower_prop', w: 5.8, d: 5.8, h: 11.5, blocksCamera: true },
  { id: 'med_watchtower', tab: 'medieval', isMedieval: true, sub: 'Défense', name: 'Tour de Guet en Bois', icon: '🏯', swatch: '#7c5338', kind: 'tower_prop', w: 4.2, d: 4.2, h: 8.6, blocksCamera: true },
  { id: 'med_palisade', tab: 'medieval', isMedieval: true, sub: 'Défense', name: 'Palissade en Chêne (6 m)', icon: '🪵', swatch: '#6b4226', kind: 'wall_prop', w: 6.0, d: 1.0, h: 3.6, blocksCamera: true },
  { id: 'med_tent_blue', tab: 'medieval', isMedieval: true, sub: 'Camp', name: 'Tente Pavillon (Dawn)', icon: '⛺', swatch: '#2563eb', kind: 'tent', w: 4.6, d: 4.6, h: 5.2, blocksCamera: true },
  { id: 'med_tent_red', tab: 'medieval', isMedieval: true, sub: 'Camp', name: 'Tente de Guerre (Dusk)', icon: '🎪', swatch: '#b91c1c', kind: 'tent', w: 4.6, d: 4.6, h: 5.2, blocksCamera: true },
  { id: 'med_market_stall', tab: 'medieval', isMedieval: true, sub: 'Camp', name: 'Étal de Marché Médiéval', icon: '🏪', swatch: '#d97706', kind: 'stall', w: 4.2, d: 2.6, h: 3.2, blocksCamera: false },
  { id: 'med_brazier', tab: 'medieval', isMedieval: true, sub: 'Camp', name: 'Brasero de Campement', icon: '🔥', swatch: '#f97316', kind: 'brazier', w: 1.4, d: 1.4, h: 1.8, blocksCamera: false },
  { id: 'med_banner_blue', tab: 'medieval', isMedieval: true, sub: 'Héraldique', name: 'Bannière Royale (Dawn)', icon: '🚩', swatch: '#2563eb', kind: 'banner', w: 1.2, d: 1.2, h: 5.5, blocksCamera: false },
  { id: 'med_banner_red', tab: 'medieval', isMedieval: true, sub: 'Héraldique', name: 'Bannière Impériale (Dusk)', icon: '🚩', swatch: '#dc2626', kind: 'banner', w: 1.2, d: 1.2, h: 5.5, blocksCamera: false },
  { id: 'med_training_dummy', tab: 'medieval', isMedieval: true, sub: 'Camp', name: 'Mannequin d’Entraînement', icon: '🛡️', swatch: '#d4a373', kind: 'prop', w: 1.4, d: 1.4, h: 2.2, blocksCamera: false },
];

export const MEDIEVAL_BY_ID = new Map(MEDIEVAL_ITEMS.map((i) => [i.id, i]));

function _addWheel(parent, x, y, z, r, mat, rimMat) {
  const w = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 6, 14), rimMat);
  w.rotation.y = Math.PI / 2;
  w.position.set(x, y, z);
  parent.add(w);
  const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, r * 1.9, 5), mat);
  spoke.position.set(x, y, z);
  parent.add(spoke);
  const spoke2 = spoke.clone();
  spoke2.rotation.x = Math.PI / 2;
  parent.add(spoke2);
}

function _addHorse(parent, zOffset, coatHex, harnessHex) {
  const coat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.78 });
  const mane = new THREE.MeshStandardMaterial({ color: coatHex === 0xe2e8f0 ? 0x94a3b8 : 0x2b1d12, roughness: 0.9 });
  const tack = new THREE.MeshStandardMaterial({ color: harnessHex, roughness: 0.65 });
  const g = new THREE.Group();
  g.position.set(0, 0, zOffset);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 1.65), coat);
  body.position.set(0, 1.25, 0);
  body.castShadow = true;
  g.add(body);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.45), coat);
  neck.position.set(0, 1.72, -0.78);
  neck.rotation.x = 0.42;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.68), coat);
  head.position.set(0, 2.02, -1.16);
  head.rotation.x = 0.25;
  g.add(head);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.16), mane);
  tail.position.set(0, 1.15, 0.9);
  tail.rotation.x = 0.25;
  g.add(tail);

  [[-0.26, -0.58], [0.26, -0.58], [-0.26, 0.58], [0.26, 0.58]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.95, 6), coat);
    leg.position.set(lx, 0.48, lz);
    g.add(leg);
  });

  // Wooden shafts connecting horse back to carriage
  [-0.48, 0.48].forEach((sx) => {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.85), tack);
    shaft.position.set(sx, 1.05, 0.92);
    g.add(shaft);
  });

  parent.add(g);
}

export function buildMedievalPropMesh(idOrDef) {
  const def = typeof idOrDef === 'string' ? MEDIEVAL_BY_ID.get(idOrDef) : idOrDef;
  const id = def?.id || idOrDef;
  const g = new THREE.Group();

  const oakMat = new THREE.MeshStandardMaterial({ color: 0x6f4726, roughness: 0.85 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x432818, roughness: 0.88 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.4 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.8 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0xede4d0, roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.3 });

  if (id === 'med_carriage_wood' || id === 'med_carriage_royal') {
    const isRoyal = id === 'med_carriage_royal';
    const bodyMat = isRoyal
      ? new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.5, metalness: 0.2 })
      : oakMat;
    const roofMat = isRoyal ? goldMat : slateMat;

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.35, 3.0), darkWood);
    chassis.position.set(0, 0.82, 0.95);
    chassis.castShadow = true;
    g.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.55, 2.55), bodyMat);
    cabin.position.set(0, 1.72, 1.0);
    cabin.castShadow = true;
    g.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.26, 2.75), roofMat);
    roof.position.set(0, 2.58, 1.0);
    g.add(roof);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.58), darkWood);
    seat.position.set(0, 1.25, -0.45);
    g.add(seat);

    _addWheel(g, -1.08, 0.68, 1.85, 0.68, oakMat, ironMat);
    _addWheel(g, 1.08, 0.68, 1.85, 0.68, oakMat, ironMat);
    _addWheel(g, -1.04, 0.52, -0.15, 0.52, oakMat, ironMat);
    _addWheel(g, 1.04, 0.52, -0.15, 0.52, oakMat, ironMat);

    _addHorse(g, -2.1, isRoyal ? 0xe2e8f0 : 0x6b4423, 0x3b2314);
  } else if (id === 'med_war_wagon') {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.55, 3.1), oakMat);
    bed.position.set(0, 0.95, 0.85);
    bed.castShadow = true;
    g.add(bed);
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 2.95, 10, 1, false, 0, Math.PI), canvasMat);
    canopy.rotation.x = Math.PI / 2;
    canopy.rotation.z = Math.PI / 2;
    canopy.position.set(0, 1.25, 0.85);
    canopy.castShadow = true;
    g.add(canopy);
    _addWheel(g, -1.1, 0.65, 1.75, 0.65, oakMat, ironMat);
    _addWheel(g, 1.1, 0.65, 1.75, 0.65, oakMat, ironMat);
    _addWheel(g, -1.1, 0.56, -0.1, 0.56, oakMat, ironMat);
    _addWheel(g, 1.1, 0.56, -0.1, 0.56, oakMat, ironMat);
    _addHorse(g, -2.0, 0x7f4f24, 0x3b2314);
  } else if (id === 'med_barrel_cart') {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.25, 2.0), oakMat);
    tray.position.set(0, 0.65, 0);
    g.add(tray);
    [-0.36, 0.36].forEach((bx) => {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 8), darkWood);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(bx, 1.05, 0);
      barrel.castShadow = true;
      g.add(barrel);
    });
    _addWheel(g, -0.82, 0.52, 0.2, 0.52, oakMat, ironMat);
    _addWheel(g, 0.82, 0.52, 0.2, 0.52, oakMat, ironMat);
    [-0.45, 0.45].forEach((sx) => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.2), darkWood);
      h.position.set(sx, 0.62, -1.45);
      g.add(h);
    });
  } else if (id === 'med_trebuchet') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 5.8), darkWood);
    base.position.y = 0.22;
    g.add(base);
    [-1.4, 1.4].forEach((sx) => {
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.4, 0.38), oakMat);
      postL.position.set(sx, 2.2, 0.9);
      postL.rotation.x = -0.34;
      postL.castShadow = true;
      g.add(postL);
      const postR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.4, 0.38), oakMat);
      postR.position.set(sx, 2.2, -0.9);
      postR.rotation.x = 0.34;
      postR.castShadow = true;
      g.add(postR);
    });
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.4, 8), ironMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 4.0, 0);
    g.add(axle);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 6.8), oakMat);
    arm.position.set(0, 4.5, 0.9);
    arm.rotation.x = -0.42;
    arm.castShadow = true;
    g.add(arm);
    const weight = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 1.3), stoneMat);
    weight.position.set(0, 2.7, -1.8);
    weight.castShadow = true;
    g.add(weight);
  } else if (id === 'med_windmill') {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.85, 9.2, 10), stoneMat);
    tower.position.y = 4.6;
    tower.castShadow = true;
    g.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 3.0, 10), slateMat);
    roof.position.y = 10.6;
    roof.castShadow = true;
    g.add(roof);
    const hub = new THREE.Group();
    hub.position.set(0, 8.2, -2.25);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.7, 8), darkWood);
    pin.rotation.x = Math.PI / 2;
    hub.add(pin);
    for (let i = 0; i < 4; i++) {
      const sail = new THREE.Group();
      sail.rotation.z = (i * Math.PI) / 2 + 0.35;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.8, 0.14), darkWood);
      spar.position.y = 2.4;
      sail.add(spar);
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.6, 0.06), canvasMat);
      cloth.position.set(0.5, 2.8, 0.05);
      sail.add(cloth);
      hub.add(sail);
    }
    g.add(hub);
  } else if (id === 'med_watchtower') {
    [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 6.2, 6), darkWood);
      leg.position.set(px, 3.1, pz);
      leg.castShadow = true;
      g.add(leg);
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.35, 4.0), oakMat);
    deck.position.y = 5.6;
    deck.castShadow = true;
    g.add(deck);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.9, 4.0), new THREE.MeshStandardMaterial({ color: 0x5c3a21, wireframe: false, roughness: 0.85 }));
    rail.scale.set(1, 1, 0.08);
    rail.position.set(0, 6.1, -1.9);
    g.add(rail);
    const r2 = rail.clone(); r2.position.z = 1.9; g.add(r2);
    const r3 = rail.clone(); r3.rotation.y = Math.PI / 2; r3.position.set(-1.9, 6.1, 0); g.add(r3);
    const r4 = r3.clone(); r4.position.x = 1.9; g.add(r4);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.2, 4), slateMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 8.4;
    g.add(roof);
  } else if (id === 'med_palisade') {
    for (let i = -5; i <= 5; i++) {
      const h = 3.2 + (Math.abs(i * 3) % 3) * 0.22;
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, h, 6), i % 2 === 0 ? oakMat : darkWood);
      log.position.set(i * 0.52, h * 0.5, 0);
      log.castShadow = true;
      g.add(log);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 6), oakMat);
      tip.position.set(i * 0.52, h + 0.3, 0);
      g.add(tip);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.26, 0.65), darkWood);
    bar.position.y = 1.85;
    g.add(bar);
  } else if (id === 'med_tent_blue' || id === 'med_tent_red') {
    const teamColor = id === 'med_tent_blue' ? 0x1d4ed8 : 0xb91c1c;
    const tMat = new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.78 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 2.2, 8), canvasMat);
    base.position.y = 1.1;
    base.castShadow = true;
    g.add(base);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 2.6, 8), tMat);
    roof.position.y = 3.45;
    roof.castShadow = true;
    g.add(roof);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), goldMat);
    pole.position.y = 5.1;
    g.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.05), goldMat);
    flag.position.set(0.55, 5.4, 0);
    g.add(flag);
  } else if (id === 'med_market_stall') {
    const table = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 1.6), oakMat);
    table.position.y = 0.5;
    table.castShadow = true;
    g.add(table);
    [[-1.8, -0.7], [1.8, -0.7], [-1.8, 0.7], [1.8, 0.7]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.7, 0.16), darkWood);
      p.position.set(px, 1.35, pz);
      g.add(p);
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 2.4), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 }));
    awning.position.set(0, 2.72, 0);
    awning.rotation.x = 0.18;
    awning.castShadow = true;
    g.add(awning);
  } else if (id === 'med_brazier') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.0, 7), ironMat);
    stand.position.y = 0.5;
    g.add(stand);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.48, 0.36, 8), ironMat);
    bowl.position.y = 1.1;
    g.add(bowl);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 7), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    flame.position.y = 1.62;
    g.add(flame);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 7), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    glow.position.y = 1.38;
    g.add(glow);
  } else if (id === 'med_banner_blue' || id === 'med_banner_red') {
    const c = id === 'med_banner_blue' ? 0x2563eb : 0xdc2626;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.4, 6), ironMat);
    pole.position.y = 2.7;
    pole.castShadow = true;
    g.add(pole);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.12), goldMat);
    bar.position.y = 4.95;
    g.add(bar);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.7, 0.08), new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));
    cloth.position.set(0, 3.5, 0.06);
    g.add(cloth);
  } else {
    // med_training_dummy
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.1, 6), darkWood);
    post.position.y = 1.05;
    g.add(post);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.95, 7), new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.95 }));
    torso.position.y = 1.35;
    torso.castShadow = true;
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshStandardMaterial({ color: 0xe6ccb2, roughness: 0.95 }));
    head.position.y = 2.02;
    g.add(head);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 0.16), darkWood);
    arm.position.y = 1.48;
    g.add(arm);
  }

  return g;
}
