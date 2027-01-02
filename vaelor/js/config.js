export const GAME_META = {
  title: 'VAELOR',
  subtitle: '3D Fantasy Lane Arena',
  version: '0.6',
};

// Uniform ~1.41x scale-up from verified 340m blueprint -> 480m x 480m arena
const MS = 480 / 340;
const sc = (v) => Math.round(v * MS);

const NW_OBSTACLES = [
  { x: sc(-78), z: sc(34), w: sc(22), d: sc(14), h: 15, trees: 4 },
  { x: sc(-108), z: sc(48), w: sc(14), d: sc(28), h: 17, trees: 4 },
  { x: sc(-102), z: sc(2), w: sc(18), d: sc(12), h: 14, trees: 3 },
  { x: sc(-48), z: sc(4), w: sc(14), d: sc(22), h: 17, trees: 4, ruin: true },
  { x: sc(-64), z: sc(-30), w: sc(26), d: sc(14), h: 18, trees: 4, ruin: true },
  { x: sc(-74), z: sc(-56), w: sc(14), d: sc(22), h: 16, trees: 3 },
  { x: sc(-102), z: sc(-88), w: sc(22), d: sc(22), h: 20, trees: 5, ruin: true },
  { x: sc(-48), z: sc(-108), w: sc(28), d: sc(14), h: 17, trees: 4 },
  { x: sc(-18), z: sc(-76), w: sc(14), d: sc(22), h: 16, trees: 3 },
  { x: sc(-6), z: sc(-44), w: sc(22), d: sc(12), h: 17, trees: 4, ruin: true },
  { x: sc(34), z: sc(-78), w: sc(14), d: sc(22), h: 15, trees: 4 },
];

const BLUE_TOWERS = [
  { id: 'b-mid-1', team: 'blue', lane: 'mid', x: sc(-34), z: sc(26), maxHp: 1100, range: 19.5, damage: 66, fireInterval: 1.1 },
  { id: 'b-mid-2', team: 'blue', lane: 'mid', x: sc(-64), z: sc(58), maxHp: 1280, range: 19.5, damage: 72, fireInterval: 1.1 },
  { id: 'b-mid-3', team: 'blue', lane: 'mid', x: sc(-88), z: sc(88), maxHp: 1450, range: 19.5, damage: 74, fireInterval: 1.05 },
  { id: 'b-top-1', team: 'blue', lane: 'top', x: sc(-140), z: sc(-32), maxHp: 1100, range: 19.5, damage: 66, fireInterval: 1.1 },
  { id: 'b-top-2', team: 'blue', lane: 'top', x: sc(-138), z: sc(46), maxHp: 1280, range: 19.5, damage: 72, fireInterval: 1.1 },
  { id: 'b-bot-1', team: 'blue', lane: 'bot', x: sc(32), z: sc(140), maxHp: 1100, range: 19.5, damage: 66, fireInterval: 1.1 },
  { id: 'b-bot-2', team: 'blue', lane: 'bot', x: sc(-46), z: sc(138), maxHp: 1280, range: 19.5, damage: 72, fireInterval: 1.1 },
];

const BLUE_CITADEL_WALLS = [
  { x: sc(-156.5), z: sc(96), w: sc(23), d: sc(5), h: 15, team: 'blue' },
  { x: sc(-116.5), z: sc(96), w: sc(13), d: sc(5), h: 15, team: 'blue' },
  { x: sc(-96), z: sc(156.5), w: sc(5), d: sc(23), h: 15, team: 'blue' },
  { x: sc(-96), z: sc(116.5), w: sc(5), d: sc(13), h: 15, team: 'blue' },
];

const NW_BRUSHES = [
  { x: sc(-18), z: sc(-4), r: 6.8 },
  { x: sc(-38), z: sc(12), r: 6.4 },
  { x: sc(-125), z: sc(-6), r: 7.0 },
  { x: sc(-125), z: sc(-74), r: 6.6 },
  { x: sc(-74), z: sc(-125), r: 6.6 },
  { x: sc(-92), z: sc(24), r: 6.2 },
  { x: sc(-32), z: sc(-62), r: 6.6 },
  // Extra ambush & flanking tall-grass bushes across all lanes, river & jungle
  { x: -24, z: 42, r: 6.4 },
  { x: -72, z: 42, r: 6.6 },
  { x: -48, z: -26, r: 6.8 },
  { x: -214, z: -48, r: 6.8 },
  { x: -176, z: -84, r: 6.5 },
  { x: -168, z: 32, r: 6.4 },
  { x: -74, z: 174, r: 6.6 },
  { x: -18, z: 212, r: 6.8 },
  { x: -96, z: -56, r: 6.8 },
  { x: -148, z: 82, r: 6.4 },
  { x: -14, z: -138, r: 6.5 },
];

export const MAP_CONFIG = {
  size: 480,
  half: 240,
  blueBase: { x: -186, z: 186 },
  redBase: { x: 186, z: -186 },
  blueFountain: { x: -212, z: 212 },
  redFountain: { x: 212, z: -212 },
  blueSpawn: { x: -198, z: 198 },
  redSpawn: { x: 198, z: -198 },
  fountainRadius: 15.0,
  fogNear: 42,
  fogFar: 138,
  cameraFar: 175,
  lanes: {
    // Smooth slalom along mid weaving cleanly around every Mid castle and Mid tree (symmetrical around 0,0)
    mid: [
      { x: -169, z: 169 },
      { x: -146, z: 146 },
      { x: -135, z: 118 },
      { x: -120, z: 96 },
      { x: -102, z: 72 },
      { x: -88, z: 54 },
      { x: -58, z: 50 },
      { x: -60, z: 28 },
      { x: -24, z: 12 },
      { x: 0, z: 0 },
      { x: 24, z: -12 },
      { x: 60, z: -28 },
      { x: 58, z: -50 },
      { x: 88, z: -54 },
      { x: 102, z: -72 },
      { x: 120, z: -96 },
      { x: 135, z: -118 },
      { x: 146, z: -146 },
      { x: 169, z: -169 },
    ],
    top: [
      { x: sc(-134), z: sc(118) },
      { x: sc(-134), z: sc(96) },
      { x: sc(-138), z: sc(42) },
      { x: sc(-140), z: sc(-34) },
      { x: sc(-136), z: sc(-112) },
      { x: sc(-112), z: sc(-136) },
      { x: sc(-34), z: sc(-140) },
      { x: sc(42), z: sc(-138) },
      { x: sc(96), z: sc(-134) },
      { x: sc(118), z: sc(-134) },
    ],
    bot: [
      { x: sc(-118), z: sc(134) },
      { x: sc(-96), z: sc(134) },
      { x: sc(-42), z: sc(138) },
      { x: sc(34), z: sc(140) },
      { x: sc(112), z: sc(136) },
      { x: sc(136), z: sc(112) },
      { x: sc(140), z: sc(34) },
      { x: sc(138), z: sc(-42) },
      { x: sc(134), z: sc(-96) },
      { x: sc(134), z: sc(-118) },
    ],
  },
  towers: [
    ...BLUE_TOWERS,
    ...BLUE_TOWERS.map((t) => ({
      ...t,
      id: t.id.replace(/^b-/, 'r-'),
      team: 'red',
      x: -t.x,
      z: -t.z,
    })),
  ],
  nexusStats: {
    maxHp: 3200,
    range: 21,
    damage: 88,
    fireInterval: 1.0,
  },
  citadelWalls: [
    ...BLUE_CITADEL_WALLS,
    ...BLUE_CITADEL_WALLS.map((w) => ({
      ...w,
      x: -w.x,
      z: -w.z,
      team: 'red',
    })),
  ],
  // 22 towering jungle cliff & ancient ruin blocks (11 NW + 11 SE exact mirror)
  obstacles: [
    ...NW_OBSTACLES,
    ...NW_OBSTACLES.map((o) => ({
      ...o,
      x: -o.x,
      z: -o.z,
    })),
  ],
  // 6 Deadlock-style low-profile tactical cover monoliths flanking mid lane
  coverPiers: [
    { x: -25, z: -8, r: 2.3, h: 4.8 },
    { x: 25, z: 8, r: 2.3, h: 4.8 },
    { x: -54, z: 20, r: 2.3, h: 4.8 },
    { x: 54, z: -20, r: 2.3, h: 4.8 },
    { x: -92, z: 62, r: 2.3, h: 4.8 },
    { x: 92, z: -62, r: 2.3, h: 4.8 },
  ],
  // 12 overhead walk-under fantasy archways & citadel gatehouses
  archways: [
    // Blue base gates
    { x: sc(-103), z: sc(103), rotY: Math.PI / 4, span: 28, h: 16.5, team: 'blue' },
    { x: sc(-134), z: sc(96), rotY: 0, span: 30, h: 16, team: 'blue' },
    { x: sc(-96), z: sc(134), rotY: Math.PI / 2, span: 30, h: 16, team: 'blue' },
    // Red base gates
    { x: sc(103), z: sc(-103), rotY: Math.PI / 4, span: 28, h: 16.5, team: 'red' },
    { x: sc(134), z: sc(-96), rotY: 0, span: 30, h: 16, team: 'red' },
    { x: sc(96), z: sc(-134), rotY: Math.PI / 2, span: 30, h: 16, team: 'red' },
    // Mid-lane aqueduct / temple archways
    { x: sc(-24), z: sc(18), rotY: Math.PI * 0.22, span: 30, h: 16.5, team: 'neutral' },
    { x: sc(24), z: sc(-18), rotY: Math.PI * 0.22, span: 30, h: 16.5, team: 'neutral' },
    { x: sc(-62), z: sc(54), rotY: Math.PI * 0.24, span: 30, h: 15.5, team: 'blue' },
    { x: sc(62), z: sc(-54), rotY: Math.PI * 0.24, span: 30, h: 15.5, team: 'red' },
    // River corner bridge archways
    { x: sc(-126), z: sc(-126), rotY: -Math.PI / 4, span: 32, h: 16, team: 'neutral' },
    { x: sc(126), z: sc(126), rotY: -Math.PI / 4, span: 32, h: 16, team: 'neutral' },
  ],
  // 36 stealth brush clusters (18 NW/Blue-side + 18 exact mirrors)
  brushes: [
    ...NW_BRUSHES,
    ...NW_BRUSHES.map((b) => ({ x: -b.x, z: -b.z, r: b.r })),
  ],
  // 11 neutral jungle, river & cave camps (2 epic river Giant Ogres, 1 Cavern Cyclops boss, 4 buff Giant Ogres, 4 minor wolves)
  cyclopsCave: { x: -78, z: -28, rotY: 1.22 },
  golemCamps: [
    { id: 'cyclops-cave', name: 'Cavern Cyclops', x: -78, z: -28, color: 0xf43f5e, maxHp: 1350, damage: 54, gold: 260, xp: 280, isEpic: true, isCyclops: true },
    { id: 'river-nw', name: 'Tide Ogre', x: sc(-42), z: sc(-42), color: 0x38bdf8, maxHp: 1100, damage: 46, gold: 200, xp: 220, isEpic: true },
    { id: 'river-se', name: 'Crown Ogre', x: sc(42), z: sc(42), color: 0xfbbf24, maxHp: 1100, damage: 46, gold: 200, xp: 220, isEpic: true },
    { id: 'buff-b-mana', name: 'Azure Ogre', x: sc(-84), z: sc(14), color: 0x60a5fa, maxHp: 720, damage: 36, gold: 130, xp: 150 },
    { id: 'buff-b-flame', name: 'Cinder Ogre', x: sc(14), z: sc(96), color: 0xf97316, maxHp: 720, damage: 36, gold: 130, xp: 150 },
    { id: 'buff-r-mana', name: 'Frost Ogre', x: sc(84), z: sc(-14), color: 0x60a5fa, maxHp: 720, damage: 36, gold: 130, xp: 150 },
    { id: 'buff-r-flame', name: 'Ember Ogre', x: sc(-14), z: sc(-96), color: 0xf97316, maxHp: 720, damage: 36, gold: 130, xp: 150 },
    { id: 'wolves-nw-1', name: 'Briar Wolf', x: -128, z: 28, color: 0x94a3b8, maxHp: 380, damage: 24, gold: 75, xp: 90, isMinor: true },
    { id: 'wolves-nw-2', name: 'Fen Wolf', x: -68, z: -110, color: 0x94a3b8, maxHp: 380, damage: 24, gold: 75, xp: 90, isMinor: true },
    { id: 'wolves-se-1', name: 'Vale Wolf', x: 128, z: -28, color: 0xfde047, maxHp: 380, damage: 24, gold: 75, xp: 90, isMinor: true },
    { id: 'wolves-se-2', name: 'Crag Wolf', x: 68, z: 110, color: 0xfde047, maxHp: 380, damage: 24, gold: 75, xp: 90, isMinor: true },
  ],
  // Mid-game Aether Cloud launch pads (unlock at 60s to fly swiftly toward Mid)
  cloudUnlockTime: 60,
  cloudCooldown: 25,
  cloudSpeed: 28,
  cloudPads: [
    {
      id: 'cloud-blue',
      team: 'blue',
      x: -139,
      z: 139,
      path: [
        { x: -139, z: 139 },
        { x: -107, z: 102 },
        { x: -62, z: 48 },
        { x: -34, z: 24 },
      ],
    },
    {
      id: 'cloud-red',
      team: 'red',
      x: 139,
      z: -139,
      path: [
        { x: 139, z: -139 },
        { x: 107, z: -102 },
        { x: 62, z: -48 },
        { x: 34, z: -24 },
      ],
    },
  ],
  // 4 jungle Healing Fruit Groves (+22% HP & +25% Mana, 45s respawn)
  healingShrines: [
    { id: 'heal-nw-1', x: -108, z: -16 },
    { id: 'heal-nw-2', x: -48, z: -82 },
    { id: 'heal-se-1', x: 108, z: 16 },
    { id: 'heal-se-2', x: 48, z: 82 },
  ],
  // 4 jungle Wind-Boost Speed Pads (+35% speed for 3.5s, 10s pad cooldown)
  speedPads: [
    { id: 'speed-nw-1', x: -86, z: 80 },
    { id: 'speed-nw-2', x: -126, z: -42 },
    { id: 'speed-se-1', x: 86, z: -80 },
    { id: 'speed-se-2', x: 126, z: 42 },
  ],
};

// 4 distinct, mathematically balanced medieval champions (base single-target DPS ~87–108)
export const ROLE_ORDER = ['sword', 'auto', 'sniper', 'ranger'];

export const HERO_CLASSES = {
  sword: {
    id: 'sword',
    name: 'Sword Knight',
    short: 'Knight',
    icon: '⚔️',
    roleTag: 'Melee Cleave · Spin Charge',
    attackStyle: 'melee',
    maxHp: 1080,
    maxMana: 320,
    hpPerLvl: 125,
    manaPerLvl: 24,
    attackDamage: 78,
    atkPerLvl: 8.5,
    attackRange: 6.6,
    meleeArcDeg: 125,
    combo3ArcDeg: 155,
    combo3Mult: 1.28,
    spinChargeTime: 3.0,
    spinRadius: 9.2,
    spinDmgMult: 2.8,
    spinDuration: 0.48,
    attackInterval: 0.72,
    projectileSpeed: 0,
    walkSpeed: 6.0,
    runSpeed: 9.8,
    accent: 0xfbbf24,
    centerSkill: {
      id: 'charge',
      name: 'Knight Charge',
      short: 'CHARGE',
      icon: '⚡',
      cd: 7.5,
      mana: 30,
      range: 16,
      duration: 0.42,
      damage: 95,
      shield: 120,
      desc: '16m blazing forward charge',
    },
    skills: {
      up: {
        id: 'crescent',
        name: 'Crescent Wave',
        short: 'Wave',
        icon: '🌙',
        mana: 40,
        cd: 5.5,
        range: 18,
        radius: 3.0,
        damage: 118,
        desc: 'Piercing blade wave + slow',
      },
      left: {
        id: 'verdict',
        name: 'Sovereign Verdict',
        short: 'Verdict',
        icon: '🌟',
        mana: 100,
        cd: 24.0,
        range: 19,
        radius: 9.5,
        damage: 280,
        isUlt: true,
        desc: 'ULT: Leap slam & golden field',
      },
    },
  },
  auto: {
    id: 'auto',
    name: 'Repeating Crossbowman',
    short: 'Crossbow',
    icon: '🎯',
    roleTag: 'Rapid Bolts · Hand Cannon',
    attackStyle: 'auto',
    maxHp: 690,
    maxMana: 340,
    hpPerLvl: 76,
    manaPerLvl: 28,
    attackDamage: 14, // weakest per-hit bolt, laser-accurate rapid fire
    atkPerLvl: 1.55,
    attackRange: 23,
    attackInterval: 0.16,
    projectileSpeed: 88,
    spreadRad: 0.01,
    walkSpeed: 5.6,
    runSpeed: 9.3,
    accent: 0x22d3ee,
    centerSkill: {
      id: 'shotgun',
      name: 'Hand Cannon',
      short: 'CANNON',
      icon: '💣',
      cd: 6.5,
      mana: 35,
      range: 14,
      arcDeg: 42,
      pellets: 7,
      damage: 22,
      desc: 'Wide 7-shot hand cannon blast',
    },
    skills: {
      up: {
        id: 'overclock',
        name: 'Bolt Barrage',
        short: 'Barrage',
        icon: '⚡',
        mana: 45,
        cd: 5.0,
        range: 25,
        radius: 1.0,
        damage: 28,
        desc: 'Tight 5-bolt rapid salvo',
      },
      left: {
        id: 'storm',
        name: 'Quarrel Storm',
        short: 'Quarrels',
        icon: '🌪',
        mana: 105,
        cd: 24.0,
        range: 24,
        radius: 6.5,
        damage: 30,
        isUlt: true,
        desc: 'ULT: Tight 10-bolt barrage',
      },
    },
  },
  sniper: {
    id: 'sniper',
    name: 'Magician',
    short: 'Magician',
    icon: '🔮',
    roleTag: 'Sight Staff · Arcane Beam',
    attackStyle: 'sniper',
    maxHp: 620,
    maxMana: 360,
    hpPerLvl: 68,
    manaPerLvl: 32,
    attackDamage: 124, // high per-shot burst with slow fire rate, very long range with distance falloff
    atkPerLvl: 13.5,
    attackRange: 85,
    attackInterval: 1.35,
    projectileSpeed: 125,
    farFalloffStart: 28,
    farFalloffEnd: 125,
    minFarMult: 0.30,
    closeRangeDist: 9,
    closeRangeMult: 0.85,
    walkSpeed: 5.2,
    runSpeed: 8.8,
    accent: 0xc084fc,
    centerSkill: {
      id: 'scope',
      name: 'All-Seeing Eye',
      short: 'SIGHT',
      icon: '👁️',
      cd: 0,
      duration: 0,
      mana: 0,
      isToggle: true,
      zoomFov: 18,
      rangeBonus: 45,
      dmgMult: 1.22,
      moveMult: 0.78,
      desc: 'Instant ×3 Sight Magic (+10m, +22% dmg, slower)',
    },
    skills: {
      up: {
        id: 'railshot',
        name: 'Sightlance',
        short: 'Lance',
        icon: '✦',
        mana: 55,
        cd: 6.5,
        range: 38,
        radius: 1.25,
        damage: 185,
        isBeam: true,
        desc: '38m piercing arcane ray',
      },
      left: {
        id: 'starfall',
        name: 'Starfall Judgment',
        short: 'Starfall',
        icon: '☄️',
        mana: 115,
        cd: 25.0,
        range: 44,
        radius: 5.4,
        damage: 340,
        isUlt: true,
        desc: 'ULT: 44m celestial sight beam',
      },
    },
  },
  ranger: {
    id: 'ranger',
    name: 'Swift Archer',
    short: 'Archer',
    icon: '🏹',
    roleTag: 'Agile Bow · Charge Shot',
    attackStyle: 'projectile',
    maxHp: 720,
    maxMana: 360,
    hpPerLvl: 80,
    manaPerLvl: 32,
    attackDamage: 52,
    atkPerLvl: 5.8,
    attackRange: 25,
    attackInterval: 0.56,
    projectileSpeed: 105,
    chargeTime: 0.85,
    chargeMaxDmgMult: 2.35,
    chargeMaxSpeed: 145,
    chargeMaxRange: 34,
    walkSpeed: 8.3,
    runSpeed: 13.8,
    accent: 0x38bdf8,
    centerSkill: {
      id: 'volley',
      name: 'Tri-Volley',
      short: 'VOLLEY',
      icon: '🏹',
      cd: 6.0,
      mana: 30,
      range: 26,
      damage: 42,
      desc: '3-arrow rapid fan volley',
    },
    skills: {
      up: {
        id: 'lance',
        name: 'Star Lance',
        short: 'Lance',
        icon: '⚡',
        mana: 45,
        cd: 5.0,
        range: 28,
        radius: 1.5,
        damage: 115,
        desc: 'Piercing arcane lance',
      },
      left: {
        id: 'meteor',
        name: 'Astral Meteor',
        short: 'Meteor',
        icon: '☄️',
        mana: 110,
        cd: 24.0,
        range: 27,
        radius: 7.8,
        damage: 280,
        isUlt: true,
        desc: 'ULT: Sky meteor burst',
      },
    },
  },
};

export const WHEEL_E_SPELLS = {
  right: { id: 'regen', name: 'Regen Surge', short: 'Heal', icon: '💚', cd: 22.0, desc: '+35% HP & +30% Mana' },
  down: { id: 'recall', name: 'Recall', short: 'Recall', icon: '🌀', cd: 4.0, desc: 'Teleport to base (3.5s)' },
};

export const WHEEL_G_ACTIONS = {
  up: { id: 'blade', name: 'Blade+', short: 'Blade+', icon: '⚔️', baseCost: 150, stepCost: 100, maxTier: 5, bonus: '+18% Attack Power', desc: '+18% Attack Power' },
  right: { id: 'boots', name: 'Boots+', short: 'Boots+', icon: '👢', baseCost: 120, stepCost: 90, maxTier: 5, bonus: '+5% Speed, +8% CDR', desc: '+5% Move & +8% CDR' },
  down: { id: 'armor', name: 'Armor+', short: 'Armor+', icon: '🛡️', baseCost: 140, stepCost: 100, maxTier: 5, bonus: '+130 HP, +4 Regen', desc: '+130 HP & Regen' },
  left: { id: 'lock', name: 'Focus Lock', short: 'Lock', icon: '🎯', baseCost: 0, stepCost: 0, maxTier: 0, bonus: 'Toggle Hero Lock', desc: 'Toggle target lock' },
};

export const MODE_TEAM_SIZE = {
  '1v1': 1,
  '3v3': 3,
  '5v5': 5,
};

// AI champion tactical skill levels (applies equally to BOTH teams' AI champions;
// 100% identical damage, HP, speed & cooldowns to the human player — purely strategy & decision skill!)
export const AI_DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'Easy',
    reactInterval: 0.55,    // slower target acquisition & reaction time
    visionAwareness: 0.72,  // smaller aggro awareness bubble
    canKite: false,         // stands & trades instead of expert strafe-kiting
    useCenterSkill: false,  // doesn't combo scope / hand cannon / charge
    centerChance: 0.0,
    useUlt: false,          // doesn't drop ultimates in duels
    skillChance: 0.35,      // casts primary skill only occasionally
    useHealSpell: false,    // forgets to pop clutch Heal when low
    retreatHp: 0.18,        // overstays longer before backing off
    upgradeDelay: 220,      // sits on extra gold before buying Armory upgrades
    aimMissChance: 0.26,    // occasional human-like aim hesitation/whiff
    attackDelay: 0.28,      // brief human follow-up delay between volleys
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    reactInterval: 0.22,
    visionAwareness: 0.88,
    canKite: true,
    useCenterSkill: true,
    centerChance: 0.45,
    useUlt: true,
    skillChance: 0.65,
    useHealSpell: true,
    retreatHp: 0.25,
    upgradeDelay: 80,
    aimMissChance: 0.1,
    attackDelay: 0.1,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    reactInterval: 0.0,
    visionAwareness: 1.0,
    canKite: true,
    useCenterSkill: true,
    centerChance: 1.0,
    useUlt: true,
    skillChance: 1.0,
    useHealSpell: true,
    retreatHp: 0.30,
    upgradeDelay: 0,
    aimMissChance: 0.0,
    attackDelay: 0.0,
  },
};

export function getUpgradeCost(itemKey, currentTier) {
  const def = Object.values(WHEEL_G_ACTIONS).find((a) => a.id === itemKey);
  if (!def || def.maxTier <= 0 || currentTier >= def.maxTier) return Infinity;
  return def.baseCost + currentTier * def.stepCost;
}
