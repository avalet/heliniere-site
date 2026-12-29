/* Domaine — Hybrid Career Mode Engine (v21: Tourism & Hospitality Focus, Potager 0€ Local Catering,
 * 4 Maintenance Crews with Over-Time Decay & Auto-Staff, Client Star Rating & Direct Revenue Multiplier,
 * Chronological Climate Clock & Mountain Winters)
 */
import * as THREE from "three";
import { getCatalogById, getBuildSeconds, formatEuro } from "./catalog500.js?v=21";
import { BIOMES } from "./terrain.js?v=21";
import { SEASON_LIST, LIGHT_LIST, getAllowedWeathers } from "./environment.js?v=21";
import { getParcelPrice } from "./presets.js?v=21b";

export const CAREER_STARTER_BUDGET = 135000;
const STORAGE_KEY = "domaine_career_v14";
const LIGHT_PHASE_SECS = 45; // 45s per phase = 3 min full day/night cycle
const WEATHER_PHASE_SECS = 48;

export const PRESTIGE_RANKS = [
  { rank: 1, stars: "★", label: "Hameau", minValue: 0 },
  { rank: 2, stars: "★★", label: "Manoir", minValue: 180000 },
  { rank: 3, stars: "★★★", label: "Domaine", minValue: 380000 },
  { rank: 4, stars: "★★★★", label: "Château", minValue: 780000 },
  { rank: 5, stars: "★★★★★", label: "Monument National", minValue: 1600000 },
];

export const MAINTENANCE_CREWS = [
  {
    id: "gardening",
    icon: "🌿",
    label: "Jardinier",
    desc: "Arbres, plantes, parterres, haies & pergolas",
    match: (def) =>
      def.tab === "trees" ||
      (def.tab === "plants" && def.params?.ptype !== "potager_bed") ||
      def.kind === "parterre" ||
      def.kind === "pergola",
    decayPerMin: (count, env) => {
      let d = 1.2 + Math.min(4.8, count * 0.14);
      if (env?.weather === "rain" || env?.weather === "drought") d *= 1.35;
      if (env?.season === "winter") d *= 0.7;
      return d;
    },
    manualCost: (count, cond) =>
      Math.round((120 + count * 28) * Math.max(0.2, (100 - cond) / 100) / 10) * 10,
    autoCostPerMin: (count) => Math.round((90 + count * 22) / 10) * 10,
  },
  {
    id: "housekeeping",
    icon: "🧹",
    label: "Gouvernante & Ménage",
    desc: "Châteaux, maisons, orangeries & espaces réception",
    match: (def) =>
      ["chateau_wing", "house", "orangerie", "chapel", "gazebo", "dining", "marquee", "parasol"].includes(def.kind),
    decayPerMin: (count) => 1.0 + Math.min(4.5, count * 0.42),
    manualCost: (count, cond) =>
      Math.round((180 + count * 115) * Math.max(0.2, (100 - cond) / 100) / 10) * 10,
    autoCostPerMin: (count) => Math.round((140 + count * 85) / 10) * 10,
  },
  {
    id: "farmer",
    icon: "🚜",
    label: "Fermier & Potager",
    desc: "Potagers, serres, vignes, ruches, granges & animaux",
    match: (def) =>
      def.params?.ptype === "potager_bed" ||
      [
        "greenhouse", "vineyard", "beehive", "grange", "pigeonnier", "preau",
        "horse", "sheep", "cow", "swan", "peacock", "dog", "cat", "deer",
        "tractor", "wheelbarrow",
      ].includes(def.kind),
    decayPerMin: (count, env) => {
      let d = 1.1 + Math.min(4.6, count * 0.28);
      if (env?.weather === "drought") d *= 1.35;
      return d;
    },
    manualCost: (count, cond) =>
      Math.round((140 + count * 52) * Math.max(0.2, (100 - cond) / 100) / 10) * 10,
    autoCostPerMin: (count) => Math.round((110 + count * 38) / 10) * 10,
  },
  {
    id: "exterior",
    icon: "💦",
    label: "Nettoyeur Extérieur",
    desc: "Piscines, fontaines, bassins, allées, murs & loisirs",
    match: (def) =>
      def.tab === "water" ||
      def.tab === "grounds" ||
      [
        "wall", "balustrade", "gate", "staircase", "turret",
        "tennis", "boulodrome", "riding_arena",
        "bench", "lantern", "urn", "statue", "firepit",
        "car_vintage", "car_sedan", "truck",
      ].includes(def.kind),
    decayPerMin: (count, env) => {
      let d = 1.0 + Math.min(4.4, count * 0.16);
      if (env?.weather === "rain" || env?.weather === "snow") d *= 1.3;
      return d;
    },
    manualCost: (count, cond) =>
      Math.round((150 + count * 34) * Math.max(0.2, (100 - cond) / 100) / 10) * 10,
    autoCostPerMin: (count) => Math.round((120 + count * 26) / 10) * 10,
  },
];

const LOCAL_FOOD_KINDS = new Set(["vineyard", "beehive", "cow", "sheep", "greenhouse"]);

export const ACHIEVEMENTS = [
  { id: "first_stone", icon: "🧱", title: "Première Pierre", desc: "Construire votre 1er élément sur le domaine.", bonus: 1500, check: (ctx) => ctx.builtCount >= 1 },
  { id: "tiny_park", icon: "🌳", title: "Jardinier Débutant", desc: "Avoir au moins 5 arbres plantés.", bonus: 2200, check: (ctx) => ctx.val.counts.treeCount >= 5 },
  { id: "botanist", icon: "🌸", title: "Fleuriste Français", desc: "Avoir 6 massifs ou topiaires.", bonus: 2800, check: (ctx) => ctx.val.counts.plantCount >= 6 },
  { id: "water_touch", icon: "💧", title: "Point d'Eau", desc: "Créer un bassin, une piscine ou un lac.", bonus: 3500, check: (ctx) => ctx.val.counts.hasWater || ctx.hasSculptedWater },
  { id: "clean_domain", icon: "🧹", title: "Domaine Impeccable", desc: "Faire intervenir une équipe d'entretien.", bonus: 2500, check: (ctx) => ctx.state.maintCleanedCount >= 1 },
  { id: "terroir_harmony", icon: "🎨", title: "Accord Régional", desc: "Atteindre un bonus d'harmonie >= +10%.", bonus: 5500, check: (ctx) => ctx.val.synergyBonusPct >= 10 },
  { id: "diversity_master", icon: "✨", title: "Esprit Éclectique", desc: "15+ éléments avec diversité >= 80%.", bonus: 6500, check: (ctx) => ctx.val.counts.totalCount >= 15 && ctx.val.diversityScore >= 80 },
  { id: "local_chef", icon: "🥕", title: "Table du Potager", desc: "Débloquer le traiteur local à 0 € (2+ éléments potager/ferme).", bonus: 4800, check: (ctx) => Boolean(ctx.ratingInfo?.localCateringUnlocked) },
  { id: "forest_lord", icon: "🦜", title: "Refuge à Oiseaux", desc: "Planter 15 arbres ou plus.", bonus: 7000, check: (ctx) => ctx.val.counts.treeCount >= 15 },
  { id: "first_offer", icon: "🤝", title: "Premier Client", desc: "Accepter une réservation touristique.", bonus: 4200, check: (ctx) => ctx.totalOffers >= 1 },
  { id: "wedding_planner", icon: "💍", title: "Hôte de Mariage", desc: "Accueillir votre 1er mariage au domaine.", bonus: 8500, check: (ctx) => (ctx.state.offersAccepted.wedding || 0) >= 1 },
  { id: "four_half_stars", icon: "⭐", title: "Excellence 4,5★", desc: "Atteindre une note client d'au moins 4,5 ★.", bonus: 12000, check: (ctx) => (ctx.ratingInfo?.rating || 0) >= 4.5 },
  { id: "val_500k", icon: "📈", title: "Demi-Million", desc: "Porter la valeur du domaine à 500 k€.", bonus: 9500, check: (ctx) => ctx.val.estimatedPrice >= 500000 },
  { id: "val_1m", icon: "🏰", title: "Millionnaire", desc: "Atteindre 1 000 000 € de valeur estimée.", bonus: 18000, check: (ctx) => ctx.val.estimatedPrice >= 1000000 },
  { id: "first_flip", icon: "🗝️", title: "Promoteur Avisé", desc: "Vendre votre 1er domaine avec bénéfice.", bonus: 12500, check: (ctx) => ctx.state.portfolio.length >= 1 },
  { id: "season_year", icon: "📅", title: "Quatre Saisons", desc: "Traverser une année complète (4 saisons).", bonus: 10000, check: (ctx) => ctx.state.seasonCount >= 4 },
];

const SURPRISE_EVENTS = [
  { icon: "⭐", title: "Sélection Guide Michelin", desc: "Votre accueil et vos jardins figurent dans le guide de la saison !", mult: 0.012, min: 3500, max: 14000 },
  { icon: "🎬", title: "Tournage de film d'époque", desc: "Une équipe de cinéma loue votre domaine pour un week-end !", mult: 0.015, min: 4500, max: 16000 },
  { icon: "💼", title: "Congrès VIP International", desc: "Un groupe de dirigeants privatise le domaine hors saison.", mult: 0.013, min: 4000, max: 15000 },
  { icon: "🏅", title: "Label Jardin Remarquable", desc: "Le ministère salue l'entretien de vos allées et essences.", mult: 0.010, min: 3000, max: 11000 },
  { icon: "📰", title: "Reportage Magazine AD", desc: "Un article attire de nouveaux voyageurs et mariés.", mult: 0.011, min: 3200, max: 12500 },
];

function defaultMaintenance() {
  return { gardening: 100, housekeeping: 100, farmer: 100, exterior: 100 };
}

function defaultAutoStaff() {
  return { gardening: false, housekeeping: false, farmer: false, exterior: false };
}

function defaultOffersAccepted() {
  return { visit: 0, stay: 0, catering: 0, wedding: 0, business: 0 };
}

function countLocalFoodUnits(placed) {
  let n = 0;
  for (const p of placed || []) {
    const def = getCatalogById(p.id);
    if (!def) continue;
    if (def.params?.ptype === "potager_bed" || LOCAL_FOOD_KINDS.has(def.kind)) n++;
  }
  return n;
}

function countCrewItems(placed, crew) {
  let n = 0;
  for (const p of placed || []) {
    const def = getCatalogById(p.id);
    if (def && crew.match(def)) n++;
  }
  return n;
}

function createScaffoldMesh(targetObj) {
  const box = new THREE.Box3().setFromObject(targetObj);
  const size = new THREE.Vector3();
  box.getSize(size);
  const w = Math.max(1.2, size.x + 0.5);
  const h = Math.max(1.4, size.y + 0.4);
  const d = Math.max(1.2, size.z + 0.5);

  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: "#b88948", wireframe: true, transparent: true, opacity: 0.72 });
  const cage = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 2, 2, 2), mat);
  cage.position.set(0, h / 2, 0);
  grp.add(cage);

  const poleMat = new THREE.MeshStandardMaterial({ color: "#8c6238", roughness: 0.9 });
  for (const sx of [-w / 2, w / 2]) {
    for (const sz of [-d / 2, d / 2]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h + 0.35, 6), poleMat);
      pole.position.set(sx, (h + 0.35) / 2, sz);
      grp.add(pole);
    }
  }
  grp.position.set(targetObj.position.x, targetObj.position.y, targetObj.position.z);
  return grp;
}

export class DomaineCareer {
  constructor() {
    this.mode = "playground"; // "playground" | "career"
    this.balance = CAREER_STARTER_BUDGET;
    this.parcelCostPaid = 0;
    this.constructionSpent = 0;
    this.landAppreciation = 0;
    this.totalEarned = 0;
    this.builtCount = 0;
    this.year = 1;
    this.seasonCount = 0;
    this.unlockedAchievements = new Set();
    this.offersAccepted = defaultOffersAccepted();
    this.portfolio = [];
    this.activePropertyName = "";
    this.lastEstimatedValue = 0;

    // Maintenance & Hospitality state
    this.maintenance = defaultMaintenance();
    this.autoStaff = defaultAutoStaff();
    this.maintCleanedCount = 0;

    // Chronological climate clock state (auto cycles in Career Mode)
    this.dayLightIndex = 2; // goldenHour
    this.lightTimer = 0;
    this.seasonIndex = 0; // spring
    this.seasonTimer = 0;
    this.weatherTimer = 0;
    this.currentWeather = "none";
    this.lastSeasonReport = null;

    // Transient runtime trackers
    this.activeConstructions = []; // [{ uid, obj, scaffold, remaining, total }]
    this.pendingOffer = null;
    this.offerCooldown = 50;
    this.lastAppreciationPerMin = 0;
    this.lastAppreciationPerSec = 0;
    this.lastDividendPerSec = 0;
    this.lastStaffCostPerSec = 0;
    this.lastNetPerSec = 0;
    this.lastClientRating = {
      rating: 3.0,
      multiplier: 1.04,
      overallCondition: 100,
      localCateringUnlocked: false,
      localCateringPaused: false,
      localFoodUnits: 0,
      reviews: [],
      pillars: [],
    };
    this.saveAcc = 0;
    this.hasPickedParcel = false;

    this.load();
  }

  get currentSeason() {
    return SEASON_LIST[this.seasonIndex % SEASON_LIST.length];
  }

  get currentLighting() {
    return LIGHT_LIST[this.dayLightIndex % LIGHT_LIST.length];
  }

  getSeasonDuration(season, biomeId) {
    if (biomeId === "alps_mountain") {
      if (season === "winter") return 360;
      if (season === "summer") return 120;
      return 150;
    }
    if (biomeId === "massif_central") {
      if (season === "winter") return 270;
      if (season === "summer") return 150;
      return 165;
    }
    return 180;
  }

  getSeasonRemainingSeconds(biomeId) {
    const total = this.getSeasonDuration(this.currentSeason, biomeId);
    return Math.max(0, Math.round(total - this.seasonTimer));
  }

  pickAutoWeather(season, biomeId) {
    const allowed = getAllowedWeathers(season);
    const r = Math.random();
    if (season === "winter") {
      const snowChance = biomeId === "alps_mountain" ? 0.80 : (biomeId === "massif_central" ? 0.68 : 0.42);
      if (r < snowChance && allowed.includes("snow")) return "snow";
      if (r < snowChance + 0.18 && allowed.includes("rain")) return "rain";
      return "none";
    }
    if (season === "summer") {
      const droughtChance = (biomeId === "provence" || biomeId === "bordeaux_valley") ? 0.42 : 0.22;
      if (r < droughtChance && allowed.includes("drought")) return "drought";
      if (r < droughtChance + 0.16 && allowed.includes("rain")) return "rain";
      return "none";
    }
    const rainChance = (biomeId === "normandy_beach" || biomeId === "mayenne") ? 0.40 : 0.28;
    return (r < rainChance && allowed.includes("rain")) ? "rain" : "none";
  }

  syncClimateToPreset(season, weather, lighting) {
    const si = SEASON_LIST.indexOf(season);
    if (si >= 0) this.seasonIndex = si;
    const li = LIGHT_LIST.indexOf(lighting);
    if (li >= 0) this.dayLightIndex = li;
    const allowed = getAllowedWeathers(this.currentSeason);
    this.currentWeather = allowed.includes(weather) ? weather : "none";
    this.seasonTimer = 0;
    this.lightTimer = 0;
    this.weatherTimer = 0;
    this.save();
  }

  get isCareer() { return this.mode === "career"; }

  get hasOngoingCareer() {
    return this.hasPickedParcel || this.portfolio.length > 0 || this.builtCount > 0 || this.totalEarned > 0 || this.landAppreciation > 0;
  }

  get ownedCount() {
    return (this.hasPickedParcel && this.parcelCostPaid > 0) ? 1 : 0;
  }

  recordEstateValue(name, estimatedPrice) {
    if (!this.isCareer) return;
    if (this.ownedCount > 0 && name) this.activePropertyName = name;
    if (this.ownedCount > 0 && typeof estimatedPrice === "number" && estimatedPrice > 0) {
      this.lastEstimatedValue = Math.round(estimatedPrice);
    }
  }

  getRankInfo(estimatedPrice = 0) {
    let cur = PRESTIGE_RANKS[0];
    let next = PRESTIGE_RANKS[1];
    for (let i = 0; i < PRESTIGE_RANKS.length; i++) {
      if (estimatedPrice >= PRESTIGE_RANKS[i].minValue) {
        cur = PRESTIGE_RANKS[i];
        next = PRESTIGE_RANKS[i + 1] || null;
      }
    }
    return { cur, next };
  }

  setMode(mode) {
    this.mode = mode === "career" ? "career" : "playground";
    this.save();
  }

  canAfford(cost) {
    if (!this.isCareer) return true;
    return this.balance >= (Number(cost) || 0);
  }

  startNewParcel(parcelDef, plotSizeId = "classic") {
    const price = getParcelPrice(parcelDef, plotSizeId);
    if (!this.hasPickedParcel && this.balance < price) {
      this.balance = CAREER_STARTER_BUDGET;
    }
    if (this.balance < price) return { ok: false, reason: `Budget insuffisant (${formatEuro(price)} requis).` };
    this.balance -= price;
    this.parcelCostPaid = price;
    this.constructionSpent = 0;
    this.landAppreciation = 0;
    this.pendingOffer = null;
    this.offerCooldown = 48;
    this.hasPickedParcel = true;
    this.activePropertyName = parcelDef.name || "";
    this.lastEstimatedValue = price;
    this.lastSeasonReport = null;
    this.maintenance = defaultMaintenance();
    this.autoStaff = defaultAutoStaff();
    this.syncClimateToPreset(parcelDef.season || "spring", parcelDef.weather || "none", parcelDef.lighting || "goldenHour");
    return { ok: true, remaining: this.balance };
  }

  resetCareer() {
    this.balance = CAREER_STARTER_BUDGET;
    this.parcelCostPaid = 0;
    this.constructionSpent = 0;
    this.landAppreciation = 0;
    this.totalEarned = 0;
    this.builtCount = 0;
    this.year = 1;
    this.seasonCount = 0;
    this.unlockedAchievements = new Set();
    this.offersAccepted = defaultOffersAccepted();
    this.portfolio = [];
    this.activePropertyName = "";
    this.lastEstimatedValue = 0;
    this.maintenance = defaultMaintenance();
    this.autoStaff = defaultAutoStaff();
    this.maintCleanedCount = 0;
    this.pendingOffer = null;
    this.offerCooldown = 48;
    this.hasPickedParcel = false;
    this.dayLightIndex = 2;
    this.lightTimer = 0;
    this.seasonIndex = 0;
    this.seasonTimer = 0;
    this.weatherTimer = 0;
    this.currentWeather = "none";
    this.lastSeasonReport = null;
    this.lastDividendPerSec = 0;
    this.lastStaffCostPerSec = 0;
    this.lastNetPerSec = 0;
    this.save();
  }

  // ---------------- MAINTENANCE & POTAGER LOCAL CATERING ----------------
  getMaintenanceSummary(placed) {
    const crews = [];
    let totalManualCost = 0;
    let totalAutoPerMin = 0;
    let activeAutoPerMin = 0;
    let weightedCondSum = 0;
    let activeCrewCount = 0;
    let lowestCondition = 100;
    let needsAttentionCount = 0;

    for (const def of MAINTENANCE_CREWS) {
      const count = countCrewItems(placed, def);
      let cond = typeof this.maintenance[def.id] === "number" ? this.maintenance[def.id] : 100;
      if (count === 0) cond = 100;
      cond = Math.max(0, Math.min(100, cond));

      const manualCost = count === 0 ? 0 : def.manualCost(count, cond);
      const autoCostPerMin = count === 0 ? 0 : def.autoCostPerMin(count);
      const autoActive = Boolean(this.autoStaff[def.id]);
      const status = cond >= 75 ? "ok" : (cond >= 45 ? "warn" : "danger");

      if (count > 0) {
        weightedCondSum += cond;
        activeCrewCount++;
        if (cond < lowestCondition) lowestCondition = cond;
        if (cond < 70) needsAttentionCount++;
        totalManualCost += manualCost;
        totalAutoPerMin += autoCostPerMin;
        if (autoActive) activeAutoPerMin += autoCostPerMin;
      }

      crews.push({
        id: def.id,
        icon: def.icon,
        label: def.label,
        desc: def.desc,
        count,
        condition: Math.round(cond),
        manualCost,
        autoCostPerMin,
        autoActive,
        status,
      });
    }

    const overallCondition = activeCrewCount > 0 ? Math.round(weightedCondSum / activeCrewCount) : 100;
    const localFoodUnits = countLocalFoodUnits(placed);
    const localCateringBase = localFoodUnits >= 2;
    const farmerCrew = crews.find((c) => c.id === "farmer");
    const localCateringPaused = Boolean(localCateringBase && farmerCrew && farmerCrew.count > 0 && farmerCrew.condition < 40);
    const localCateringUnlocked = Boolean(localCateringBase && !localCateringPaused);

    return {
      crews,
      totalManualCost,
      totalAutoPerMin,
      activeAutoPerMin,
      overallCondition,
      lowestCondition: Math.round(lowestCondition),
      needsAttentionCount,
      localFoodUnits,
      localCateringUnlocked,
      localCateringPaused,
    };
  }

  performMaintenance(crewId, placed) {
    const summary = this.getMaintenanceSummary(placed);
    const targets = crewId === "all"
      ? summary.crews.filter((c) => c.count > 0 && c.condition < 100)
      : summary.crews.filter((c) => c.id === crewId && c.count > 0 && c.condition < 100);

    if (!targets.length) return { ok: true, cost: 0, countCleaned: 0 };
    const cost = targets.reduce((sum, c) => sum + c.manualCost, 0);
    if (this.isCareer && this.balance < cost) {
      return { ok: false, reason: `Budget insuffisant (${formatEuro(cost)} requis • solde ${formatEuro(this.balance)})` };
    }
    if (this.isCareer) this.balance -= cost;
    for (const t of targets) {
      this.maintenance[t.id] = 100;
    }
    this.maintCleanedCount += targets.length;
    this.save();
    return { ok: true, cost, countCleaned: targets.length };
  }

  toggleAutoStaff(crewId) {
    if (!(crewId in this.autoStaff)) return false;
    this.autoStaff[crewId] = !this.autoStaff[crewId];
    this.save();
    return this.autoStaff[crewId];
  }

  // ---------------- CLIENT STAR RATING (1.0★ – 5.0★) & DIRECT REVENUE MULTIPLIER ----------------
  computeClientRating(placed, val, env) {
    const maint = this.getMaintenanceSummary(placed);
    const has = (kinds) => (placed || []).some((p) => kinds.includes(getCatalogById(p.id)?.kind));

    const buildingCount = val?.counts?.buildingCount || 0;
    const treeCount = val?.counts?.treeCount || 0;
    const plantCount = val?.counts?.plantCount || 0;
    const hasWater = Boolean(val?.counts?.hasWater);
    const synergyBonusPct = val?.synergyBonusPct || 0;
    const diversityScore = val?.diversityScore || 0;

    const hasOrangerie = has(["orangerie"]);
    const hasParterre = has(["parterre"]);
    const hasPool = has(["pool"]);
    const hasLeisure = has(["tennis", "boulodrome", "riding_arena"]);
    const hasMarquee = has(["marquee"]);
    const hasDining = has(["dining", "gazebo", "pergola"]);
    const hasChapel = has(["chapel"]);

    const lodgingScore = Math.min(0.75, buildingCount * 0.30 + (hasOrangerie ? 0.15 : 0));
    const gardenScore = Math.min(0.65, treeCount * 0.04 + plantCount * 0.05 + (hasParterre ? 0.15 : 0));
    const leisureScore = Math.min(0.60, (hasPool ? 0.28 : 0) + (hasWater ? 0.14 : 0) + (hasLeisure ? 0.18 : 0));
    const eventScore = Math.min(0.35, (hasMarquee ? 0.18 : 0) + (hasDining ? 0.12 : 0) + (hasChapel ? 0.10 : 0));
    const foodScore = maint.localCateringUnlocked ? 0.30 : (maint.localFoodUnits >= 1 ? 0.10 : 0);
    const harmonyScore = Math.min(0.15, (synergyBonusPct / 100) * 0.6 + (diversityScore / 100) * 0.08);

    const amenityTotal = lodgingScore + gardenScore + leisureScore + eventScore + foodScore + harmonyScore;
    const maintTotal = (maint.overallCondition / 100) * 1.6;
    const neglectPenalty = maint.overallCondition < 55 ? ((55 - maint.overallCondition) / 55) * 0.65 : 0;

    let raw = 0.6 + amenityTotal + maintTotal - neglectPenalty;
    raw = Math.max(1.0, Math.min(5.0, raw));
    if (maint.overallCondition < 45) raw = Math.min(2.8, raw);

    const rating = Math.round(raw * 10) / 10;
    const multiplier = Math.round((0.40 + (rating - 1.0) * 0.32 + Math.max(0, rating - 3.0) * 0.11) * 100) / 100;

    // Contextual tourist reviews reflecting actual estate state
    const reviews = [];
    if (maint.overallCondition < 50) {
      const worst = [...maint.crews].filter((c) => c.count > 0).sort((a, b) => a.condition - b.condition)[0];
      reviews.push(`"Domaine prometteur, mais le secteur ${worst ? worst.label.toLowerCase() : "extérieur"} mérite un bon entretien."`);
    } else if (maint.overallCondition >= 90) {
      reviews.push(`"Propreté irréprochable ! Le personnel maintient les lieux à la perfection."`);
    }
    if (maint.localCateringUnlocked) {
      reviews.push(`"Dîner délicieux cuisiné avec les produits du potager local — nos invités ont adoré !"`);
    } else if (maint.localCateringPaused) {
      reviews.push(`"Dommage que le potager soit négligé, le service a dû faire appel à un traiteur externe."`);
    }
    if (hasPool && hasLeisure) {
      reviews.push(`"Piscine superbe et activités de plein air : idéal pour un séjour ou un séminaire !"`);
    } else if (hasMarquee || hasChapel) {
      reviews.push(`"Cadre magique pour célébrer notre mariage à la française."`);
    } else if (buildingCount === 0) {
      reviews.push(`"Beau terrain, il manque un bâtiment d'accueil pour recevoir des séjours."`);
    }
    if (!hasPool && !hasWater && reviews.length < 3) {
      reviews.push(`"Un bassin, une fontaine ou une piscine rendrait les visites encore plus mémorables."`);
    }
    if (env?.weather === "snow" && reviews.length < 3) {
      reviews.push(`"Ambiance féerique sous la neige, une belle parenthèse hors du temps !"`);
    }

    const pillars = [
      { label: "Hébergement", score: lodgingScore, max: 0.75 },
      { label: "Jardins", score: gardenScore, max: 0.65 },
      { label: "Loisirs & Eau", score: leisureScore, max: 0.60 },
      { label: "Réceptions", score: eventScore, max: 0.35 },
      { label: "Cuisine Potager", score: foodScore, max: 0.30 },
      { label: "Harmonie", score: harmonyScore, max: 0.15 },
    ];

    const info = {
      rating,
      multiplier,
      overallCondition: maint.overallCondition,
      localCateringUnlocked: maint.localCateringUnlocked,
      localCateringPaused: maint.localCateringPaused,
      localFoodUnits: maint.localFoodUnits,
      reviews: reviews.slice(0, 3),
      pillars,
    };
    this.lastClientRating = info;
    return info;
  }

  // ---------------- CONSTRUCTIONS ----------------
  startConstruction(entry, def, scene) {
    if (!this.isCareer) return { ok: true, seconds: 0 };
    const cost = Number(def.cost) || 0;
    if (this.balance < cost) {
      return { ok: false, reason: `Fonds insuffisants (${formatEuro(cost)} requis • solde ${formatEuro(this.balance)})` };
    }
    this.balance -= cost;
    this.constructionSpent += cost;
    this.builtCount += 1;

    const secs = getBuildSeconds(cost);
    if (secs > 0 && scene) {
      const scaffold = createScaffoldMesh(entry.obj);
      scene.add(scaffold);
      entry.obj.scale.set(1, 0.25, 1);
      this.activeConstructions.push({
        uid: entry.uid,
        name: def.name,
        obj: entry.obj,
        scaffold,
        remaining: secs,
        total: secs,
      });
    }
    this.save();
    return { ok: true, seconds: secs };
  }

  refundItem(def) {
    if (!this.isCareer) return 0;
    const refund = Math.round((Number(def.cost) || 0) * 0.70);
    this.balance += refund;
    this.constructionSpent = Math.max(0, this.constructionSpent - refund);
    this.save();
    return refund;
  }

  cancelConstruction(uid, scene) {
    const idx = this.activeConstructions.findIndex((c) => c.uid === uid);
    if (idx === -1) return;
    const [c] = this.activeConstructions.splice(idx, 1);
    if (c.scaffold && scene) scene.remove(c.scaffold);
    if (c.obj) c.obj.scale.set(1, 1, 1);
  }

  clearAllScaffolds(scene) {
    for (const c of this.activeConstructions) {
      if (c.scaffold && scene) scene.remove(c.scaffold);
      if (c.obj) c.obj.scale.set(1, 1, 1);
    }
    this.activeConstructions = [];
  }

  // ---------------- MAIN CAREER TICK ----------------
  tick(dt, placed, valuation, biomeId, scene, callbacks = {}) {
    if (!this.isCareer) return;
    const env = callbacks.getEnv?.();

    // 1. Progress active 3D construction timers
    for (let i = this.activeConstructions.length - 1; i >= 0; i--) {
      const c = this.activeConstructions[i];
      c.remaining -= dt;
      const frac = Math.max(0, Math.min(1, 1 - c.remaining / c.total));
      c.obj.scale.set(1, 0.25 + 0.75 * frac, 1);
      if (c.remaining <= 0) {
        c.obj.scale.set(1, 1, 1);
        if (c.scaffold && scene) scene.remove(c.scaffold);
        this.activeConstructions.splice(i, 1);
        callbacks.onBuildComplete?.(c.name);
      }
    }

    // 2. Maintenance decay + optional auto-staff upkeep (costs rise with element counts!)
    let activeStaffPerMin = 0;
    let pausedAnyStaff = false;
    for (const crew of MAINTENANCE_CREWS) {
      const count = countCrewItems(placed, crew);
      if (count === 0) {
        this.maintenance[crew.id] = 100;
        continue;
      }
      const decayRate = crew.decayPerMin(count, env);
      let cond = typeof this.maintenance[crew.id] === "number" ? this.maintenance[crew.id] : 100;
      cond = Math.max(0, cond - (decayRate / 60) * dt);

      if (this.autoStaff[crew.id]) {
        if (this.balance > 0) {
          const staffRate = crew.autoCostPerMin(count);
          activeStaffPerMin += staffRate;
          cond = Math.min(100, cond + (18 / 60) * dt);
        } else {
          this.autoStaff[crew.id] = false;
          pausedAnyStaff = true;
        }
      }
      this.maintenance[crew.id] = cond;
    }
    if (pausedAnyStaff) callbacks.onAutoStaffPaused?.();

    // 3. Client Star Rating directly drives passive tourism cash flow & offers!
    const ratingInfo = this.computeClientRating(placed, valuation, env);

    // 4. Continuous Real-Estate Land Appreciation (Plus-Value Foncière)
    const biome = BIOMES[biomeId] || BIOMES.loire;
    const appreciatableBase = valuation.baseLandValue + valuation.itemsTotal * 0.65;
    const perMin = appreciatableBase * biome.appreciationRate;
    this.lastAppreciationPerMin = Math.round(perMin);
    this.lastAppreciationPerSec = perMin / 60;
    this.landAppreciation += this.lastAppreciationPerSec * dt;

    // 5. Passive tourism cash flow minus active auto-staff recurring upkeep
    const hasKind = (kinds) => (placed || []).filter((p) => kinds.includes(getCatalogById(p.id)?.kind)).length;
    const leisureCount = hasKind(["pool", "tennis", "boulodrome", "riding_arena", "fountain", "pond"]);
    const eventCount = hasKind(["marquee", "chapel", "dining", "gazebo", "pergola"]);

    const divPer15s = (valuation.counts.buildingCount * 48 + leisureCount * 36 + eventCount * 28 + valuation.counts.treeCount * 4 + valuation.counts.plantCount * 2.5);
    const grossPassivePerSec = (divPer15s / 15) * ratingInfo.multiplier;
    const activeStaffPerSec = activeStaffPerMin / 60;
    const netPerSec = grossPassivePerSec - activeStaffPerSec;

    this.lastDividendPerSec = grossPassivePerSec;
    this.lastStaffCostPerSec = activeStaffPerSec;
    this.lastNetPerSec = netPerSec;

    const delta = netPerSec * dt;
    this.balance = Math.max(0, this.balance + delta);
    if (grossPassivePerSec > 0) this.totalEarned += grossPassivePerSec * dt;

    // 6. Chronological auto Day/Night, Weather & Season progression (longer winters in mountains!)
    let envDirty = false;
    let seasonChanged = false;
    let autoReport = null;

    this.lightTimer += dt;
    if (this.lightTimer >= LIGHT_PHASE_SECS) {
      this.lightTimer -= LIGHT_PHASE_SECS;
      this.dayLightIndex = (this.dayLightIndex + 1) % LIGHT_LIST.length;
      envDirty = true;
    }

    this.weatherTimer += dt;
    if (this.weatherTimer >= WEATHER_PHASE_SECS) {
      this.weatherTimer -= WEATHER_PHASE_SECS;
      const nextW = this.pickAutoWeather(this.currentSeason, biomeId);
      if (nextW !== this.currentWeather) {
        this.currentWeather = nextW;
        envDirty = true;
      }
    }

    const seasonDur = this.getSeasonDuration(this.currentSeason, biomeId);
    this.seasonTimer += dt;
    if (this.seasonTimer >= seasonDur) {
      this.seasonTimer -= seasonDur;
      this.seasonIndex = (this.seasonIndex + 1) % SEASON_LIST.length;
      const nextSeason = this.currentSeason;
      this.currentWeather = this.pickAutoWeather(nextSeason, biomeId);
      this.weatherTimer = 0;
      autoReport = this.advanceSeason(placed, valuation, nextSeason, env);
      this.lastSeasonReport = autoReport;
      envDirty = true;
      seasonChanged = true;
    }

    if (envDirty) {
      callbacks.onAutoEnvChange?.({
        season: this.currentSeason,
        weather: this.currentWeather,
        lighting: this.currentLighting,
        seasonChanged,
        report: autoReport,
      });
    }

    // 7. Tourism Booking Offers (frequency & payout scaled by Client Star Rating!)
    if (!this.pendingOffer) {
      this.offerCooldown -= dt;
      if (this.offerCooldown <= 0) {
        const offer = this._generateOffer(placed, valuation, env);
        if (offer) {
          this.pendingOffer = offer;
          this.offerCooldown = Math.max(28, Math.min(105, Math.round((88 - (ratingInfo.rating - 1) * 12) * (0.85 + Math.random() * 0.3))));
          callbacks.onOffer?.(offer);
        } else {
          this.offerCooldown = 22;
        }
      }
    }

    // 8. Periodic auto-save
    this.saveAcc += dt;
    if (this.saveAcc >= 10) {
      this.saveAcc = 0;
      this.save();
    }
  }

  _generateOffer(placed, val, env) {
    const candidates = [];
    const has = (kinds) => (placed || []).some((p) => kinds.includes(getCatalogById(p.id)?.kind));
    const ratingInfo = this.computeClientRating(placed, val, env);
    const mult = ratingInfo.multiplier;
    const localCatering = ratingInfo.localCateringUnlocked;

    const finalize = (type, icon, title, desc, grossBase, usesCatering) => {
      const ratedGross = Math.round((grossBase * mult) / 50) * 50;
      const cateringCost = usesCatering ? (localCatering ? 0 : Math.round((ratedGross * 0.35) / 50) * 50) : 0;
      const payout = Math.max(200, ratedGross - cateringCost);
      return {
        type,
        icon,
        title,
        desc,
        gross: ratedGross,
        cateringCost,
        usesCatering,
        localCatering,
        ratingMult: mult,
        rating: ratingInfo.rating,
        payout,
      };
    };

    // 1. Guided Garden & Estate Visit (accessible very early!)
    if ((val.counts.treeCount >= 2 || val.counts.plantCount >= 2 || val.counts.buildingCount >= 1)) {
      const base = 650 + val.counts.treeCount * 65 + val.counts.plantCount * 45 + (val.counts.hasWater ? 450 : 0);
      candidates.push(finalize(
        "visit",
        "🎟️",
        "Visites Guidées & Jardins",
        "Un groupe de visiteurs souhaite découvrir votre domaine et ses jardins cette après-midi.",
        base,
        false
      ));
    }

    // 2. Stay / B&B (requires at least 1 building)
    if (val.counts.buildingCount >= 1) {
      const bonus = (has(["pool"]) ? 1350 : 0) + (has(["tennis", "boulodrome", "riding_arena"]) ? 900 : 0) + Math.min(2200, val.counts.treeCount * 90);
      const base = 1500 + val.counts.buildingCount * 620 + bonus;
      candidates.push(finalize(
        "stay",
        "🏡",
        "Séjour & Chambres d'Hôtes",
        "Des voyageurs souhaitent séjourner une semaine au domaine et profiter des aménagements.",
        base,
        false
      ));
    }

    // 3. Catering & Private Reception (potager local unlocks 0€ catering!)
    if (val.counts.buildingCount >= 1 || has(["dining", "pergola", "gazebo", "marquee"])) {
      const base = 2400 + (has(["dining", "pergola", "gazebo"]) ? 950 : 0) + (has(["orangerie"]) ? 1100 : 0);
      candidates.push(finalize(
        "catering",
        "🍽️",
        "Réception & Traiteur",
        localCatering
          ? "Un dîner privé est réservé — votre potager fournit gratuitement la cuisine locale !"
          : "Un dîner privé est réservé (un traiteur externe coûtera −35% sans potager local).",
        base,
        true
      ));
    }

    // 4. Wedding Privatization
    const weddingReady = has(["marquee"]) || (has(["chapel"]) && (val.counts.plantCount >= 2 || has(["fountain", "dining"])));
    if (weddingReady) {
      const base = 5200 + Math.min(9500, val.estimatedPrice * 0.0065);
      candidates.push(finalize(
        "wedding",
        "💍",
        "Privatisation Mariage",
        localCatering
          ? "Un couple privatise le domaine avec repas 100% potager local (0 € de traiteur) !"
          : "Un couple privatise le domaine ce week-end (traiteur externe : −35%).",
        base,
        true
      ));
    }

    // 5. Business Seminar / Corporate Retreat
    if (val.counts.buildingCount >= 2 || (val.counts.buildingCount >= 1 && (has(["orangerie", "tennis", "pool", "marquee"])))) {
      const base = 4200 + Math.min(8500, val.estimatedPrice * 0.0055);
      candidates.push(finalize(
        "business",
        "💼",
        "Séminaire d'Entreprise",
        localCatering
          ? "Une entreprise réserve un séminaire avec pauses & déjeuners du potager (0 € traiteur) !"
          : "Une entreprise réserve un séminaire de 2 jours (traiteur externe : −35%).",
        base,
        true
      ));
    }

    if (!candidates.length) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  acceptOffer() {
    if (!this.pendingOffer) return null;
    const o = this.pendingOffer;
    this.balance += o.payout;
    this.totalEarned += o.payout;
    if (this.offersAccepted[o.type] !== undefined) this.offersAccepted[o.type]++;

    // Apply realistic event/hospitality wear
    const wearMap = {
      wedding: { housekeeping: 8, gardening: 6, exterior: 4 },
      business: { housekeeping: 7, exterior: 5, gardening: 3 },
      catering: { housekeeping: 5, gardening: 4 },
      stay: { housekeeping: 6, exterior: 3 },
      visit: { gardening: 4, exterior: 3 },
    };
    const wear = wearMap[o.type] || { gardening: 3, housekeeping: 3 };
    for (const [cid, amt] of Object.entries(wear)) {
      if (typeof this.maintenance[cid] === "number") {
        this.maintenance[cid] = Math.max(0, this.maintenance[cid] - amt);
      }
    }

    this.pendingOffer = null;
    this.save();
    return o;
  }

  declineOffer() {
    this.pendingOffer = null;
    this.offerCooldown = 44;
  }

  estimateSeasonBreakdown(placed, val, season, env) {
    const countKind = (kinds) => (placed || []).filter((p) => kinds.includes(getCatalogById(p.id)?.kind)).length;
    const ratingInfo = this.computeClientRating(placed, val, env);
    const mult = ratingInfo.multiplier;
    const maint = this.getMaintenanceSummary(placed);

    const seasonTourismMult = (season === "summer" || season === "spring") ? 1.25 : (season === "autumn" ? 1.0 : 0.78);
    const staysVisitsIncome = Math.round(
      ((val.counts.buildingCount * 1250 + (val.counts.hasWater ? 950 : 0) + val.counts.treeCount * 85) * seasonTourismMult * mult) / 100
    ) * 100;

    const eventUnits = countKind(["marquee", "chapel", "dining", "pergola", "gazebo", "orangerie"]);
    const seasonEventMult = (season === "summer" || season === "spring") ? 1.35 : 0.72;
    const eventsCateringGross = Math.round((eventUnits * 1200 * seasonEventMult * mult) / 100) * 100;
    const externalCateringCost = ratingInfo.localCateringUnlocked ? 0 : Math.round((eventsCateringGross * 0.35) / 100) * 100;

    const autoStaffSeasonCost = Math.round(maint.activeAutoPerMin * 3); // ~3 min typical season window
    const subtotal = Math.max(0, staysVisitsIncome + eventsCateringGross - externalCateringCost);

    return {
      staysVisitsIncome,
      eventsCateringGross,
      externalCateringCost,
      autoStaffSeasonCost,
      rating: ratingInfo.rating,
      ratingMult: mult,
      localCateringUnlocked: ratingInfo.localCateringUnlocked,
      localCateringPaused: ratingInfo.localCateringPaused,
      subtotal,
    };
  }

  advanceSeason(placed, val, newSeason, env) {
    this.seasonCount++;
    if (newSeason === "spring") this.year++;

    const brk = this.estimateSeasonBreakdown(placed, val, newSeason, env);
    const evDef = SURPRISE_EVENTS[Math.floor(Math.random() * SURPRISE_EVENTS.length)];
    const eventBonus = Math.min(evDef.max, Math.max(evDef.min, Math.round((val.estimatedPrice * evDef.mult * Math.min(1.4, Math.max(0.6, brk.ratingMult))) / 100) * 100));

    const total = brk.subtotal + eventBonus;
    this.balance += total;
    this.totalEarned += total;
    this.save();

    return {
      season: newSeason,
      year: this.year,
      ...brk,
      surprise: { icon: evDef.icon, title: evDef.title, desc: evDef.desc, bonus: eventBonus },
      total,
      newBalance: this.balance,
    };
  }

  evaluateAchievements(val, terrain, env) {
    if (!this.isCareer) return [];
    const totalOffers = Object.values(this.offersAccepted).reduce((a, b) => a + b, 0);
    const ratingInfo = this.lastClientRating;
    const ctx = {
      val,
      builtCount: this.builtCount,
      totalOffers,
      ratingInfo,
      hasSculptedWater: terrain?.hasSculptedWater?.() || false,
      state: this,
      env,
    };
    const newlyUnlocked = [];
    for (const ach of ACHIEVEMENTS) {
      if (this.unlockedAchievements.has(ach.id)) continue;
      if (ach.check(ctx)) {
        this.unlockedAchievements.add(ach.id);
        this.balance += ach.bonus;
        this.totalEarned += ach.bonus;
        newlyUnlocked.push(ach);
      }
    }
    if (newlyUnlocked.length) this.save();
    return newlyUnlocked;
  }

  sellEstate(val, estateName, biomeId) {
    const soldPrice = val.estimatedPrice;
    const profit = val.netProfit;
    this.balance += soldPrice;
    this.totalEarned += soldPrice;
    this.portfolio.push({
      name: estateName,
      biomeId,
      soldPrice,
      profit,
      date: new Date().toLocaleDateString("fr-FR"),
    });
    this.parcelCostPaid = 0;
    this.constructionSpent = 0;
    this.landAppreciation = 0;
    this.pendingOffer = null;
    this.activePropertyName = "";
    this.lastEstimatedValue = 0;
    this.maintenance = defaultMaintenance();
    this.autoStaff = defaultAutoStaff();
    this.save();
    return { soldPrice, profit, newBalance: this.balance };
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        mode: this.mode,
        balance: Math.round(this.balance),
        parcelCostPaid: this.parcelCostPaid,
        constructionSpent: this.constructionSpent,
        landAppreciation: Math.round(this.landAppreciation),
        totalEarned: Math.round(this.totalEarned),
        builtCount: this.builtCount,
        year: this.year,
        seasonCount: this.seasonCount,
        unlockedAchievements: [...this.unlockedAchievements],
        offersAccepted: this.offersAccepted,
        portfolio: this.portfolio,
        hasPickedParcel: this.hasPickedParcel,
        activePropertyName: this.activePropertyName,
        lastEstimatedValue: this.lastEstimatedValue,
        maintenance: this.maintenance,
        autoStaff: this.autoStaff,
        maintCleanedCount: this.maintCleanedCount,
        dayLightIndex: this.dayLightIndex,
        lightTimer: this.lightTimer,
        seasonIndex: this.seasonIndex,
        seasonTimer: this.seasonTimer,
        weatherTimer: this.weatherTimer,
        currentWeather: this.currentWeather,
        lastSeasonReport: this.lastSeasonReport,
      }));
    } catch { /* ignore storage quota errors */ }
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.mode === "career" || d.mode === "playground") this.mode = d.mode;
      if (typeof d.balance === "number") this.balance = d.balance;
      if (typeof d.parcelCostPaid === "number") this.parcelCostPaid = d.parcelCostPaid;
      if (typeof d.constructionSpent === "number") this.constructionSpent = d.constructionSpent;
      if (typeof d.landAppreciation === "number") this.landAppreciation = d.landAppreciation;
      if (typeof d.totalEarned === "number") this.totalEarned = d.totalEarned;
      if (typeof d.builtCount === "number") this.builtCount = d.builtCount;
      if (typeof d.year === "number") this.year = d.year;
      if (typeof d.seasonCount === "number") this.seasonCount = d.seasonCount;
      if (Array.isArray(d.unlockedAchievements)) this.unlockedAchievements = new Set(d.unlockedAchievements);
      if (d.offersAccepted) this.offersAccepted = { ...defaultOffersAccepted(), ...d.offersAccepted };
      if (Array.isArray(d.portfolio)) this.portfolio = d.portfolio;
      if (typeof d.hasPickedParcel === "boolean") this.hasPickedParcel = d.hasPickedParcel;
      if (typeof d.activePropertyName === "string") this.activePropertyName = d.activePropertyName;
      if (typeof d.lastEstimatedValue === "number") this.lastEstimatedValue = d.lastEstimatedValue;
      if (d.maintenance) this.maintenance = { ...defaultMaintenance(), ...d.maintenance };
      if (d.autoStaff) this.autoStaff = { ...defaultAutoStaff(), ...d.autoStaff };
      if (typeof d.maintCleanedCount === "number") this.maintCleanedCount = d.maintCleanedCount;
      if (typeof d.dayLightIndex === "number") this.dayLightIndex = d.dayLightIndex % LIGHT_LIST.length;
      if (typeof d.lightTimer === "number") this.lightTimer = d.lightTimer;
      if (typeof d.seasonIndex === "number") this.seasonIndex = d.seasonIndex % SEASON_LIST.length;
      if (typeof d.seasonTimer === "number") this.seasonTimer = d.seasonTimer;
      if (typeof d.weatherTimer === "number") this.weatherTimer = d.weatherTimer;
      if (typeof d.currentWeather === "string") this.currentWeather = d.currentWeather;
      if (d.lastSeasonReport && typeof d.lastSeasonReport === "object") this.lastSeasonReport = d.lastSeasonReport;
    } catch { /* ignore corrupt cache */ }
  }
}
