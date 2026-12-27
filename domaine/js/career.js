/* Domaine — Hybrid Career Mode Engine (House Flipper Parcels, Timers, Live Offers, Seasons, Land Appreciation & Achievements) */
import * as THREE from "three";
import { getCatalogById, getBuildSeconds, formatEuro } from "./catalog500.js?v=14";
import { BIOMES } from "./terrain.js?v=14";

export const CAREER_STARTER_BUDGET = 280000;
const STORAGE_KEY = "domaine_career_v14";

export const PRESTIGE_RANKS = [
  { rank: 1, stars: "★", label: "Hameau", minValue: 0 },
  { rank: 2, stars: "★★", label: "Manoir", minValue: 320000 },
  { rank: 3, stars: "★★★", label: "Domaine", minValue: 650000 },
  { rank: 4, stars: "★★★★", label: "Château", minValue: 1250000 },
  { rank: 5, stars: "★★★★★", label: "Monument National", minValue: 2400000 },
];

export const ACHIEVEMENTS = [
  { id: "first_stone", icon: "🧱", title: "Première Pierre", desc: "Construire votre 1er élément sur le domaine.", bonus: 6000, check: (ctx) => ctx.builtCount >= 1 },
  { id: "tiny_park", icon: "🌳", title: "Jardinier Débutant", desc: "Avoir au moins 5 arbres plantés.", bonus: 8000, check: (ctx) => ctx.val.counts.treeCount >= 5 },
  { id: "botanist", icon: "🌸", title: "Fleuriste Français", desc: "Avoir 6 massifs ou topiaires.", bonus: 10000, check: (ctx) => ctx.val.counts.plantCount >= 6 },
  { id: "water_touch", icon: "💧", title: "Point d'Eau", desc: "Créer un bassin, une piscine ou un lac.", bonus: 12000, check: (ctx) => ctx.val.counts.hasWater || ctx.hasSculptedWater },
  { id: "terroir_harmony", icon: "🎨", title: "Accord Régional", desc: "Atteindre un bonus d'harmonie >= +10%.", bonus: 18000, check: (ctx) => ctx.val.synergyBonusPct >= 10 },
  { id: "diversity_master", icon: "✨", title: "Esprit Éclectique", desc: "15+ éléments avec diversité >= 80%.", bonus: 22000, check: (ctx) => ctx.val.counts.totalCount >= 15 && ctx.val.diversityScore >= 80 },
  { id: "forest_lord", icon: "🦜", title: "Refuge à Oiseaux", desc: "Planter 15 arbres ou plus.", bonus: 24000, check: (ctx) => ctx.val.counts.treeCount >= 15 },
  { id: "first_offer", icon: "🤝", title: "Premier Contrat", desc: "Accepter une offre client en direct.", bonus: 15000, check: (ctx) => ctx.totalOffers >= 1 },
  { id: "wedding_planner", icon: "💍", title: "Hôte de Mariage", desc: "Accueillir votre 1er mariage au domaine.", bonus: 28000, check: (ctx) => ctx.state.offersAccepted.wedding >= 1 },
  { id: "first_harvest", icon: "🍷", title: "Vendanges & Terroir", desc: "Vendre votre 1ère récolte du domaine.", bonus: 16000, check: (ctx) => ctx.state.offersAccepted.harvest >= 1 },
  { id: "val_500k", icon: "📈", title: "Demi-Million", desc: "Porter la valeur du domaine à 500 k€.", bonus: 30000, check: (ctx) => ctx.val.estimatedPrice >= 500000 },
  { id: "val_1m", icon: "🏰", title: "Millionnaire", desc: "Atteindre 1 000 000 € de valeur estimée.", bonus: 65000, check: (ctx) => ctx.val.estimatedPrice >= 1000000 },
  { id: "val_2m", icon: "👑", title: "Château d'Exception", desc: "Atteindre 2 000 000 € de valeur estimée.", bonus: 120000, check: (ctx) => ctx.val.estimatedPrice >= 2000000 },
  { id: "first_flip", icon: "🗝️", title: "Promoteur Avisé", desc: "Vendre votre 1er domaine avec bénéfice.", bonus: 45000, check: (ctx) => ctx.state.portfolio.length >= 1 },
  { id: "land_holder", icon: "⏳", title: "Plus-Value Foncière", desc: "Accumuler 25 k€ de plus-value naturelle.", bonus: 20000, check: (ctx) => ctx.state.landAppreciation >= 25000 },
  { id: "season_year", icon: "📅", title: "Quatre Saisons", desc: "Traverser une année complète (4 saisons).", bonus: 35000, check: (ctx) => ctx.state.seasonCount >= 4 },
];

const SURPRISE_EVENTS = [
  { icon: "🎬", title: "Tournage de film d'époque", desc: "Une équipe de cinéma loue votre domaine pour un week-end !", mult: 0.045, min: 14000, max: 52000 },
  { icon: "🏅", title: "Label Jardin Remarquable", desc: "Le ministère salue la beauté de vos allées et essences.", mult: 0.032, min: 10000, max: 38000 },
  { icon: "📰", title: "Reportage Magazine AD", desc: "Un article attire de riches visiteurs cette saison.", mult: 0.038, min: 12000, max: 42000 },
  { icon: "🍷", title: "Millésime d'Exception", desc: "La météo sublime vos cultures et jardins.", mult: 0.028, min: 8000, max: 32000 },
  { icon: "🏛️", title: "Subvention Patrimoine", desc: "La région encourage la préservation du bâti français.", mult: 0.04, min: 15000, max: 48000 },
];

function createScaffoldMesh(targetObj) {
  const box = new THREE.Box3().setFromObject(targetObj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const w = Math.max(1.2, size.x + 0.5);
  const h = Math.max(1.4, size.y + 0.4);
  const d = Math.max(1.2, size.z + 0.5);

  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: "#b88948", wireframe: true, transparent: true, opacity: 0.72 });
  const cage = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 2, 2, 2), mat);
  cage.position.set(0, h / 2, 0);
  grp.add(cage);

  // Subtle corner timber poles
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
    this.offersAccepted = { wedding: 0, rental: 0, harvest: 0, film: 0 };
    this.portfolio = [];
    this.activePropertyName = "";
    this.lastEstimatedValue = 0;

    // Transient runtime trackers
    this.activeConstructions = []; // [{ uid, obj, scaffold, remaining, total, baseScale }]
    this.pendingOffer = null;
    this.offerCooldown = 26;
    this.passiveTickAcc = 0;
    this.lastAppreciationPerMin = 0;
    this.lastAppreciationPerSec = 0;
    this.lastDividendPerSec = 0;
    this.saveAcc = 0;
    this.hasPickedParcel = false;

    this.load();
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

  startNewParcel(parcelDef) {
    const price = Number(parcelDef.careerPrice) || 145000;
    // Allow starting fresh with starter budget if player has fewer funds than starter parcel on first pick
    if (!this.hasPickedParcel && this.balance < price) {
      this.balance = CAREER_STARTER_BUDGET;
    }
    if (this.balance < price) return { ok: false, reason: `Budget insuffisant (${formatEuro(price)} requis).` };
    this.balance -= price;
    this.parcelCostPaid = price;
    this.constructionSpent = 0;
    this.landAppreciation = 0;
    this.pendingOffer = null;
    this.offerCooldown = 24;
    this.hasPickedParcel = true;
    this.activePropertyName = parcelDef.name || "";
    this.lastEstimatedValue = price;
    this.save();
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
    this.offersAccepted = { wedding: 0, rental: 0, harvest: 0, film: 0 };
    this.portfolio = [];
    this.activePropertyName = "";
    this.lastEstimatedValue = 0;
    this.pendingOffer = null;
    this.offerCooldown = 24;
    this.hasPickedParcel = false;
    this.activePropertyName = "";
    this.lastEstimatedValue = 0;
    this.save();
  }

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
    const refund = Math.round((Number(def.cost) || 0) * 0.80);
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

  tick(dt, placed, valuation, biomeId, scene, callbacks = {}) {
    if (!this.isCareer) return;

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

    // 2. Continuous Real-Estate Land Appreciation (Plus-Value Foncière!)
    const biome = BIOMES[biomeId] || BIOMES.loire;
    const appreciatableBase = valuation.baseLandValue + valuation.itemsTotal * 0.65;
    const perMin = appreciatableBase * biome.appreciationRate;
    this.lastAppreciationPerMin = Math.round(perMin);
    this.lastAppreciationPerSec = perMin / 60;
    this.landAppreciation += this.lastAppreciationPerSec * dt;

    // 3. Continuous passive cash flow streamed smoothly every frame (no repetitive popup!)
    const divPer15s = Math.max(
      250,
      Math.round((valuation.counts.buildingCount * 420 + valuation.counts.treeCount * 65 + valuation.counts.plantCount * 35 + this.landAppreciation * 0.012 + (valuation.counts.hasWater ? 380 : 0)) / 10) * 10
    );
    this.lastDividendPerSec = divPer15s / 15;
    const earnedNow = this.lastDividendPerSec * dt;
    this.balance += earnedNow;
    this.totalEarned += earnedNow;

    // 4. Contextual Live Accept/Decline Offers (Wedding, House Rental, Harvest Sale, Film Shoot)
    if (!this.pendingOffer) {
      this.offerCooldown -= dt;
      if (this.offerCooldown <= 0) {
        const offer = this._generateOffer(placed, valuation, callbacks.getEnv?.());
        if (offer) {
          this.pendingOffer = offer;
          this.offerCooldown = 36 + Math.random() * 20;
          callbacks.onOffer?.(offer);
        } else {
          this.offerCooldown = 14;
        }
      }
    }

    // 5. Periodic auto-save
    this.saveAcc += dt;
    if (this.saveAcc >= 10) {
      this.saveAcc = 0;
      this.save();
    }
  }

  _generateOffer(placed, val, env) {
    const candidates = [];
    const has = (kinds) => placed.some((p) => kinds.includes(getCatalogById(p.id).kind));
    const countKind = (kinds) => placed.filter((p) => kinds.includes(getCatalogById(p.id).kind)).length;

    const weddingReady = has(["marquee"]) || (has(["chapel"]) && (val.counts.plantCount >= 2 || has(["fountain", "dining"])));
    if (weddingReady) {
      const payout = Math.round((14000 + Math.min(34000, val.estimatedPrice * 0.022)) / 100) * 100;
      candidates.push({
        type: "wedding",
        icon: "💍",
        title: "Demande de Mariage",
        desc: "Un couple souhaite privatiser votre domaine pour son mariage ce week-end !",
        payout,
      });
    }
    if (val.counts.buildingCount >= 1) {
      const bonus = (has(["pool"]) ? 4500 : 0) + (has(["tennis"]) ? 3200 : 0) + Math.min(9000, val.counts.treeCount * 450);
      const payout = Math.round((4500 + val.counts.buildingCount * 2200 + bonus) / 100) * 100;
      candidates.push({
        type: "rental",
        icon: "🏡",
        title: "Séjour & Location Saisonnière",
        desc: "Des voyageurs souhaitent louer la maison pour une semaine en France.",
        payout,
      });
    }
    const harvestUnits = countKind(["vineyard", "beehive", "cow", "sheep"]) + placed.filter((p) => getCatalogById(p.id).params?.ptype === "potager_bed").length;
    if (harvestUnits >= 1) {
      const sMult = env?.season === "autumn" ? 1.4 : (env?.season === "summer" ? 1.2 : 1.0);
      const payout = Math.round((2800 + harvestUnits * 1950) * sMult / 100) * 100;
      candidates.push({
        type: "harvest",
        icon: "🍷",
        title: "Achat de Vos Récoltes",
        desc: "Un négociant local souhaite acheter votre production (vignes, potager, ruches, ferme).",
        payout,
      });
    }
    if (val.estimatedPrice >= 550000) {
      const payout = Math.round((18000 + Math.min(28000, val.estimatedPrice * 0.018)) / 100) * 100;
      candidates.push({
        type: "film",
        icon: "🎬",
        title: "Tournage Cinéma",
        desc: "Une production recherche un décor français authentique pour 3 jours de tournage.",
        payout,
      });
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
    this.pendingOffer = null;
    this.save();
    return o;
  }

  declineOffer() {
    this.pendingOffer = null;
    this.offerCooldown = 28;
  }

  advanceSeason(placed, val, newSeason) {
    this.seasonCount++;
    if (newSeason === "spring") this.year++;

    const countKind = (kinds) => placed.filter((p) => kinds.includes(getCatalogById(p.id).kind)).length;
    const harvestUnits = countKind(["vineyard", "beehive", "cow", "sheep"]) + placed.filter((p) => getCatalogById(p.id).params?.ptype === "potager_bed").length;
    const seasonHarvestMult = newSeason === "autumn" ? 1.5 : (newSeason === "summer" ? 1.2 : (newSeason === "winter" ? 0.65 : 1.0));
    const harvestIncome = Math.round((harvestUnits * 2100 + countKind(["orangerie"]) * (newSeason === "winter" ? 6500 : 2500)) * seasonHarvestMult / 100) * 100;

    const eventUnits = countKind(["marquee", "chapel", "dining", "pergola", "gazebo"]);
    const seasonEventMult = (newSeason === "summer" || newSeason === "spring") ? 1.4 : 0.7;
    const eventsIncome = Math.round(eventUnits * 3200 * seasonEventMult / 100) * 100;

    const tourismIncome = Math.round((val.counts.buildingCount * 3800 + (val.counts.hasWater ? 3400 : 0) + val.counts.treeCount * 280) * (1 + val.synergyBonusPct / 100) / 100) * 100;

    const evDef = SURPRISE_EVENTS[Math.floor(Math.random() * SURPRISE_EVENTS.length)];
    const eventBonus = Math.min(evDef.max, Math.max(evDef.min, Math.round((val.estimatedPrice * evDef.mult) / 100) * 100));

    const total = harvestIncome + eventsIncome + tourismIncome + eventBonus;
    this.balance += total;
    this.totalEarned += total;
    this.save();

    return {
      season: newSeason,
      year: this.year,
      harvestIncome,
      eventsIncome,
      tourismIncome,
      surprise: { icon: evDef.icon, title: evDef.title, desc: evDef.desc, bonus: eventBonus },
      total,
      newBalance: this.balance,
    };
  }

  evaluateAchievements(val, terrain) {
    if (!this.isCareer) return [];
    const totalOffers = Object.values(this.offersAccepted).reduce((a, b) => a + b, 0);
    const ctx = {
      val,
      builtCount: this.builtCount,
      totalOffers,
      hasSculptedWater: terrain?.hasSculptedWater?.() || false,
      state: this,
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
      if (d.offersAccepted) this.offersAccepted = { ...this.offersAccepted, ...d.offersAccepted };
      if (Array.isArray(d.portfolio)) this.portfolio = d.portfolio;
      if (typeof d.hasPickedParcel === "boolean") this.hasPickedParcel = d.hasPickedParcel;
      if (typeof d.activePropertyName === "string") this.activePropertyName = d.activePropertyName;
      if (typeof d.lastEstimatedValue === "number") this.lastEstimatedValue = d.lastEstimatedValue;
    } catch { /* ignore corrupt cache */ }
  }
}
