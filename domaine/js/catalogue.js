/* Domaine — Interactive Catalogue v5 (In-Game 546 First + Dual Thumbnail/3D Preview + Season Switcher + Specific Castle Builds + 5-Star Ratings) */
import { BUILD_TABS, CATALOG_ITEMS, formatEuro } from "./catalog500.js?v=23";
import { getThumbUrl, SEASONAL_THUMBS } from "./thumbs.js?v=26";
import { requestModelPreview, getCachedModelPreview } from "./modelPreview.js?v=26";
import { matchInspirationBuild } from "./inspirationBuilds.js?v=21";

const PAGE_SIZE = 36;
const RATINGS_KEY = "domaine_catalogue_ratings_v1";

const SEASON_MODES = [
  { key: "spring", short: "P", label: "Printemps", season: "spring", weather: "none" },
  { key: "summer", short: "É", label: "Été", season: "summer", weather: "none" },
  { key: "autumn", short: "A", label: "Automne", season: "autumn", weather: "none" },
  { key: "winter", short: "H", label: "Hiver", season: "winter", weather: "none" },
  { key: "snow", short: "❄", label: "Neige", season: "winter", weather: "snow" },
];

const TAB_LABEL_MAP = Object.fromEntries(BUILD_TABS.map((t) => [t.id, t.label]));

const state = {
  estates: null,
  catalogue: null,
  section: "in_game", // Default: show in-game categories first (NOT inspirations!)
  sub: "ALL",
  availability: "available", // "available" | "all" | "coming" | "rated"
  seasonMode: "spring",
  search: "",
  page: 1,
  activeModalItem: null,
  activeModalSeason: "spring",
  ratings: loadRatings(),
};

const SECTION_META = {
  in_game: {
    title: "Disponibles dans le jeu",
    sub: "Vignette studio (sélecteur de saisons) + rendu réel du modèle 3D en jeu. Notez chaque élément avec ★ !",
  },
  trees: {
    title: "Arbres (100 références)",
    sub: "Essences françaises de parc, d'allée, conifères, fruitiers et orangerie — éléments en jeu affichés en premier.",
  },
  plants: {
    title: "Plantes & Végétaux (300 références)",
    sub: "Rosiers, grimpantes, topiaires, vivaces, potager, aromatiques, aquatiques et graminées.",
  },
  grounds: {
    title: "Sols de jardin (100 références)",
    sub: "Coupes de pelouse, prairies, graviers, sables, paillis, dallages et pavés.",
  },
  stones: {
    title: "Pierres régionales (50 références)",
    sub: "Tuffeau, Caen, Bourgogne, granit breton, schiste d'Anjou/Mayenne, grès rose…",
  },
  walls: {
    title: "Styles de murs (20 références)",
    sub: "Colombages, brique & pierre, enduits à la chaux, pierre sèche, pisé et bossage.",
  },
  roofs: {
    title: "Toitures & Formes (70 références)",
    sub: "50 matériaux de couverture (ardoise, tuile canal, lauze, chaume, zinc, verre) + 20 formes.",
  },
  roads: {
    title: "Allées, Pavés & Graviers (70 références)",
    sub: "50 revêtements extérieurs + 20 ouvrages et tracés de cour d'honneur.",
  },
  estate_categories: {
    title: "Éléments du domaine (100 × 50 variantes)",
    sub: "Tennis, piscines, lacs, chevaux, animaux, véhicules, granges, préaux, pergolas, fontaines…",
  },
  estates: {
    title: "Inspirations Patrimoine",
    sub: "Domaines, châteaux, maisons traditionnelles, jardins et orangeries uniques — cliquez une fiche pour parcourir sa galerie photo ou ouvrir le build 3D.",
  },
};

const SEASON_LABELS = { spring: "Printemps", summer: "Été", autumn: "Automne", winter: "Hiver" };
const WEATHER_LABELS = { rain: "Pluie", snow: "Neige", drought: "Sécheresse" };
const LIGHT_LABELS = { dawn: "Aube", midday: "Zénith", goldenHour: "Heure dorée", night: "Nuit" };

const $ = (id) => document.getElementById(id);

function loadRatings() {
  try {
    const raw = localStorage.getItem(RATINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveRatings() {
  try {
    localStorage.setItem(RATINGS_KEY, JSON.stringify(state.ratings));
  } catch { /* ignore */ }
  updateRatedCounts();
}

function getRating(key) {
  return Number(state.ratings[key] || 0);
}

function setRating(key, stars) {
  const cur = getRating(key);
  if (cur === stars) delete state.ratings[key];
  else state.ratings[key] = stars;
  saveRatings();
}

function updateRatedCounts() {
  const cnt = Object.keys(state.ratings).length;
  const pill = $("rated-pill-cnt");
  const expCnt = $("rated-export-cnt");
  const expBtn = $("btn-export-ratings");
  if (pill) pill.textContent = String(cnt);
  if (expCnt) expCnt.textContent = String(cnt);
  if (expBtn) expBtn.classList.toggle("hidden", cnt === 0);
}

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Match an inspiration card to its specific 3D castle/garden reconstruction in inspirationBuilds.js
function matchPresetForInspiration(it) {
  const m = matchInspirationBuild(it);
  return { id: m.id, label: m.name };
}

function getThumbForMode(itemId, modeKey) {
  const mode = SEASON_MODES.find((m) => m.key === modeKey) || SEASON_MODES[0];
  const hasVariant =
    mode.key === "spring" ||
    (mode.key === "snow" && SEASONAL_THUMBS.snow?.has(itemId)) ||
    (mode.key !== "snow" && SEASONAL_THUMBS[mode.season]?.has(itemId));
  return {
    url: getThumbUrl(itemId, mode.season, mode.weather),
    hasVariant,
    mode,
  };
}

// Convert our 528 live CATALOG_ITEMS into unified catalogue card objects
let IN_GAME_ITEMS = [];
const IN_GAME_BY_NAME = new Map();

function buildInGameIndex() {
  IN_GAME_ITEMS = CATALOG_ITEMS.map((def) => {
    const item = {
      _kind: "in_game",
      _ratingKey: `game:${def.id}`,
      _sec: "in_game",
      inGame: true,
      id: def.id,
      def,
      fr: def.name,
      en: def.sub || TAB_LABEL_MAP[def.tab] || def.tab,
      latin: "",
      subcategory: TAB_LABEL_MAP[def.tab] || def.tab,
      tab: def.tab,
      cost: def.cost || 0,
      img: getThumbUrl(def.id, "spring", "none"),
    };
    const key = norm(def.name.replace(/\(.*?\)/g, ""));
    if (key && !IN_GAME_BY_NAME.has(key)) IN_GAME_BY_NAME.set(key, def);
    return item;
  });
}

function findMatchingInGame(refItem) {
  const clean = norm((refItem.fr || "").replace(/\(.*?\)/g, ""));
  if (!clean) return null;
  if (IN_GAME_BY_NAME.has(clean)) return IN_GAME_BY_NAME.get(clean);
  // Soft prefix match for e.g. "Chêne pédonculé" or "Rosier"
  const words = clean.split(" ").filter((w) => w.length >= 4);
  if (words.length >= 2) {
    const two = `${words[0]} ${words[1]}`;
    for (const [k, def] of IN_GAME_BY_NAME.entries()) {
      if (k.startsWith(two) || two.startsWith(k)) return def;
    }
  }
  return null;
}

// Lazy IntersectionObserver so only visible 3D model cards render on screen
const previewObserver = typeof IntersectionObserver !== "undefined"
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const wrap = entry.target;
        previewObserver.unobserve(wrap);
        const id = wrap.dataset.modelId;
        const gameItem = IN_GAME_ITEMS.find((x) => x.id === id);
        if (!gameItem) return;
        requestModelPreview(gameItem.def, (url) => {
          const img = wrap.querySelector("img");
          const ph = wrap.querySelector(".model-ph");
          if (url && img) {
            img.src = url;
            img.classList.remove("hidden");
            if (ph) ph.classList.add("hidden");
          } else if (ph) {
            ph.textContent = "3D";
          }
        });
      });
    }, { rootMargin: "160px 0px" })
  : null;

async function init() {
  buildInGameIndex();
  updateRatedCounts();

  try {
    const [estRes, catRes] = await Promise.all([
      fetch("./data/estates-200.json?v=3"),
      fetch("./data/catalogue-data.json?v=3"),
    ]);
    state.estates = await estRes.json();
    state.catalogue = await catRes.json();
  } catch (err) {
    console.warn("Reference catalogue JSON unavailable, showing in-game items:", err);
    state.estates = { meta: { total: 0 }, chateaux: [], houses: [], gardens: [], greenhouses: [] };
    state.catalogue = { meta: { counts: { trees: 0, plants: 0, grounds: 0, stones: 0, walls: 0, roofs: 0, roads: 0, estate_categories: 0, estate_variants: 0 } } };
  }

  const estCount = state.estates?.meta?.total || 0;
  const estPhotos = state.estates?.meta?.total_photos || estCount;
  SECTION_META.in_game.title = `Disponibles dans le jeu (${IN_GAME_ITEMS.length})`;
  SECTION_META.estates.title = `Inspirations Patrimoine (${estCount} lieux • ${estPhotos} photos)`;
  const availPill = document.querySelector('.pill-row[data-filter="availability"] .env-pill[data-val="available"]');
  if (availPill) availPill.textContent = `En jeu (${IN_GAME_ITEMS.length})`;

  const c = state.catalogue.meta.counts;
  const totalRefs =
    (state.estates.meta.total || 0) +
    (c.trees || 0) + (c.plants || 0) + (c.grounds || 0) + (c.stones || 0) +
    (c.walls || 0) + (c.roofs || 0) + (c.roads || 0) + (c.estate_variants || 0);

  $("cat-stats-mini").textContent =
    `${IN_GAME_ITEMS.length} en jeu • ${totalRefs.toLocaleString("fr-FR")} références au total`;

  buildTree();
  buildQuickTabs();
  bindEvents();
  render();
}

function buildQuickTabs() {
  const bar = $("cat-quick-tabs");
  if (!bar) return;
  bar.innerHTML = "";
  const estCount = state.estates?.meta?.total || 0;
  const tabs = [
    { label: `★ Tout en jeu (${IN_GAME_ITEMS.length})`, section: "in_game", sub: "ALL", avail: "available" },
    ...BUILD_TABS.map((t) => ({
      label: t.label,
      section: "in_game",
      sub: t.label,
      avail: "available",
    })),
    { label: `Inspirations (${estCount})`, section: "estates", sub: "ALL", avail: "all", muted: true },
  ];
  tabs.forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "qt-btn" + (t.muted ? " qt-muted" : "");
    b.dataset.section = t.section;
    b.dataset.sub = t.sub;
    b.textContent = t.label;
    b.addEventListener("click", () => {
      state.section = t.section;
      state.sub = t.sub;
      state.availability = t.avail;
      state.search = "";
      $("cat-search").value = "";
      state.page = 1;
      syncEnvPills("availability", t.avail);
      updateTreeHighlight();
      render();
    });
    bar.appendChild(b);
  });
  syncQuickTabs();
}

function syncQuickTabs() {
  document.querySelectorAll("#cat-quick-tabs .qt-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.section === state.section && b.dataset.sub === state.sub && state.availability !== "rated");
  });
}

function getBucketItems(section) {
  if (section === "in_game") return IN_GAME_ITEMS;

  if (section === "estates") {
    const e = state.estates;
    const mapLabel = {
      chateaux: "Châteaux de France",
      houses: "Maisons traditionnelles",
      gardens: "Jardins & Potagers",
      greenhouses: "Serres & Orangeries",
    };
    const all = [];
    for (const b of ["chateaux", "houses", "gardens", "greenhouses"]) {
      for (const it of e[b] || []) {
        all.push({
          ...it,
          _kind: "inspiration",
          _ratingKey: `insp:${b}:${it.title}`,
          _sec: "estates",
          inGame: false,
          fr: it.title,
          en: it.region,
          latin: mapLabel[b],
          subcategory: mapLabel[b],
          wiki_url: it.url,
          presetMatch: matchPresetForInspiration({ ...it, subcategory: mapLabel[b] }),
        });
      }
    }
    return all;
  }

  return (state.catalogue[section] || []).map((it, idx) => {
    const matched = findMatchingInGame(it);
    return {
      ...it,
      _kind: matched ? "ref_available" : "coming_soon",
      _ratingKey: `ref:${section}:${it.fr || idx}`,
      _sec: section,
      inGame: Boolean(matched),
      matchedDef: matched,
    };
  });
}

function buildTree() {
  const tree = $("cat-tree");
  tree.innerHTML = "";
  const order = [
    { id: "in_game", label: "★ En jeu (3D + Saisons)" },
    { id: "trees", label: "Arbres (Réf. 100)" },
    { id: "plants", label: "Plantes & Végétaux (300)" },
    { id: "grounds", label: "Sols de jardin (100)" },
    { id: "stones", label: "Pierres régionales (50)" },
    { id: "walls", label: "Autres murs (20)" },
    { id: "roofs", label: "Toitures & Formes (70)" },
    { id: "roads", label: "Allées & Graviers (70)" },
    { id: "estate_categories", label: "100 Catégories × 50 var." },
    { id: "estates", label: "Inspirations Patrimoine" },
  ];

  order.forEach(({ id, label }) => {
    const items = getBucketItems(id);
    const subCounts = new Map();
    items.forEach((it) => {
      const s = it.subcategory || "Divers";
      subCounts.set(s, (subCounts.get(s) || 0) + 1);
    });

    const grp = document.createElement("div");
    grp.className = "tree-group" + (id === "estates" ? " tree-group-muted" : "");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tree-group-btn" + (state.section === id && state.sub === "ALL" ? " active" : "");
    btn.dataset.section = id;
    const displayCount = id === "estate_categories" ? `${items.length}/5k` : String(items.length);
    btn.innerHTML = `<span>${label}</span><span class="tree-count">${displayCount}</span>`;

    const kids = document.createElement("div");
    kids.className = "tree-children" + (state.section === id ? "" : " collapsed");

    btn.addEventListener("click", () => {
      state.section = id;
      state.sub = "ALL";
      state.page = 1;
      // When switching explicitly to a reference or inspiration category, show its contents cleanly
      if (id !== "in_game" && state.availability === "available") {
        state.availability = "all";
        syncEnvPills("availability", "all");
      } else if (id === "in_game" && state.availability === "coming") {
        state.availability = "available";
        syncEnvPills("availability", "available");
      }
      document.querySelectorAll(".tree-children").forEach((el) => el.classList.add("collapsed"));
      kids.classList.remove("collapsed");
      updateTreeHighlight();
      render();
      $("cat-sidebar").classList.remove("open");
    });

    for (const [subName, cnt] of subCounts.entries()) {
      const sb = document.createElement("button");
      sb.type = "button";
      sb.className = "tree-sub-btn";
      sb.dataset.section = id;
      sb.dataset.sub = subName;
      sb.innerHTML = `<span>${escapeHtml(subName)}</span><span>${cnt}</span>`;
      sb.addEventListener("click", () => {
        state.section = id;
        state.sub = subName;
        state.page = 1;
        if (id !== "in_game" && state.availability === "available") {
          state.availability = "all";
          syncEnvPills("availability", "all");
        }
        updateTreeHighlight();
        render();
        $("cat-sidebar").classList.remove("open");
      });
      kids.appendChild(sb);
    }

    grp.appendChild(btn);
    grp.appendChild(kids);
    tree.appendChild(grp);
  });
}

function syncEnvPills(filterKey, val) {
  const row = document.querySelector(`.pill-row[data-filter="${filterKey}"]`);
  if (!row) return;
  row.querySelectorAll(".env-pill").forEach((p) => p.classList.toggle("active", p.dataset.val === val));
}

function updateTreeHighlight() {
  document.querySelectorAll(".tree-group-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.section === state.section && state.sub === "ALL");
  });
  document.querySelectorAll(".tree-sub-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.section === state.section && b.dataset.sub === state.sub);
  });
  syncQuickTabs();
}

function bindEvents() {
  let timer = null;
  $("cat-search").addEventListener("input", (e) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.search = e.target.value.trim().toLowerCase();
      state.page = 1;
      render();
    }, 120);
  });

  document.querySelectorAll(".pill-row").forEach((row) => {
    const key = row.dataset.filter;
    row.querySelectorAll(".env-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        row.querySelectorAll(".env-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        if (key === "season") state.seasonMode = pill.dataset.val;
        else if (key === "availability") state.availability = pill.dataset.val;
        state.page = 1;
        syncQuickTabs();
        render();
      });
    });
  });

  $("btn-export-ratings").addEventListener("click", () => {
    const entries = Object.entries(state.ratings)
      .sort((a, b) => b[1] - a[1])
      .map(([key, stars]) => ({ key, stars }));
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ratings: entries }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "domaine-catalogue-notes.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  });

  $("btn-mobile-tree").addEventListener("click", () => $("cat-sidebar").classList.toggle("open"));
  $("dm-close").addEventListener("click", closeModal);
  $("dm-backdrop").addEventListener("click", closeModal);
  $("dm-variant-filter").addEventListener("input", (e) => {
    if (state.activeModalItem) renderVariantList(state.activeModalItem, e.target.value);
  });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
}

function getAllItemsPool() {
  const pool = [...IN_GAME_ITEMS];
  for (const sec of ["trees", "plants", "grounds", "stones", "walls", "roofs", "roads", "estate_categories", "estates"]) {
    pool.push(...getBucketItems(sec));
  }
  return pool;
}

function getFilteredItems() {
  const q = state.search;
  let pool = [];

  if (state.availability === "rated") {
    pool = getAllItemsPool().filter((it) => getRating(it._ratingKey) > 0);
    pool.sort((a, b) => getRating(b._ratingKey) - getRating(a._ratingKey));
  } else if (q) {
    pool = getAllItemsPool().filter((it) => {
      const hay = [
        it.fr, it.en, it.latin, it.subcategory, it.region,
        it.variants ? it.variants.slice(0, 15).map((v) => v.name).join(" ") : "",
      ].join(" ").toLowerCase();
      return hay.includes(q);
    });
  } else if (state.availability === "coming" && state.section === "in_game") {
    for (const sec of ["trees", "plants", "grounds", "stones", "walls", "roofs", "roads", "estate_categories"]) {
      pool.push(...getBucketItems(sec).filter((it) => !it.inGame));
    }
  } else if (state.availability === "all" && state.section === "in_game") {
    pool = [...IN_GAME_ITEMS];
    for (const sec of ["trees", "plants", "grounds", "stones", "walls", "roofs", "roads", "estate_categories"]) {
      pool.push(...getBucketItems(sec).filter((it) => !it.inGame));
    }
  } else {
    pool = getBucketItems(state.section);
    if (state.sub !== "ALL") pool = pool.filter((it) => it.subcategory === state.sub);
  }

  // Availability filter
  if (state.availability === "available") {
    pool = pool.filter((it) => it.inGame);
  } else if (state.availability === "coming") {
    pool = pool.filter((it) => !it.inGame && it._kind !== "inspiration");
  }

  // ALWAYS sort available in-game items FIRST (except in rated view sorted by stars)
  if (state.availability !== "rated") {
    pool = [...pool].sort((a, b) => Number(b.inGame) - Number(a.inGame));
  }
  return pool;
}

function buildStarsNode(ratingKey, onUpdate) {
  const wrap = document.createElement("div");
  wrap.className = "star-bar";
  wrap.title = "Noter cet élément (priorité)";
  const cur = getRating(ratingKey);
  for (let s = 1; s <= 5; s++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "star-btn" + (s <= cur ? " filled" : "");
    b.textContent = "★";
    b.setAttribute("aria-label", `Noter ${s} sur 5`);
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      setRating(ratingKey, s);
      const now = getRating(ratingKey);
      wrap.querySelectorAll(".star-btn").forEach((sb, idx) => {
        sb.classList.toggle("filled", idx + 1 <= now);
      });
      onUpdate?.(now);
    });
    wrap.appendChild(b);
  }
  return wrap;
}

function render() {
  const items = getFilteredItems();
  const meta = SECTION_META[state.section] || SECTION_META.in_game;
  $("active-section-title").textContent = state.availability === "rated"
    ? `Mes éléments notés (${items.length})`
    : state.search
      ? `Résultats pour « ${state.search} »`
      : (state.sub === "ALL" ? meta.title : `${meta.title} — ${state.sub}`);
  $("active-section-sub").textContent = state.availability === "rated"
    ? "Classés par nombre d'étoiles — cliquez Exporter en haut pour sauvegarder votre liste."
    : state.search
      ? `${items.length} entrée(s) — éléments disponibles en jeu affichés en premier.`
      : meta.sub;
  $("cat-result-count").textContent = `${items.length} items`;

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  if (state.page > totalPages) state.page = totalPages;
  const start = (state.page - 1) * PAGE_SIZE;
  const slice = items.slice(start, start + PAGE_SIZE);

  const grid = $("cat-grid");
  grid.innerHTML = "";
  if (!slice.length) {
    grid.innerHTML = `<div class="cat-empty">Aucun élément ici pour ce filtre. Cliquez sur <strong>Tout (+ Coming soon)</strong> ou choisissez une catégorie à gauche.</div>`;
    renderPager(1);
    return;
  }

  const frag = document.createDocumentFragment();
  slice.forEach((it) => {
    const card = document.createElement("article");
    card.className = "card" + (it.inGame ? " card-ingame" : " card-coming");

    const gameDef = it._kind === "in_game" ? it.def : it.matchedDef || null;
    const isDualGame = Boolean(gameDef);

    let mediaHtml = "";
    if (isDualGame) {
      const th = getThumbForMode(gameDef.id, state.seasonMode);
      const cached3d = getCachedModelPreview(gameDef.id);
      mediaHtml = `
        <div class="card-media card-media-dual">
          <div class="dual-half dual-thumb">
            <img class="thumb-img" src="${th.url}" alt="${escapeAttr(it.fr)}" loading="lazy" />
            <span class="dual-label">${escapeHtml(th.hasVariant ? th.mode.label : "Base (bientôt)")}</span>
          </div>
          <div class="dual-half dual-3d" data-model-id="${escapeAttr(gameDef.id)}">
            <img class="model-img${cached3d ? "" : " hidden"}" src="${cached3d || ""}" alt="Modèle 3D ${escapeAttr(it.fr)}" />
            <span class="model-ph${cached3d ? " hidden" : ""}">⏳ 3D</span>
            <span class="dual-label dual-label-3d">3D en jeu</span>
          </div>
          <span class="card-status-pill pill-ingame">En jeu</span>
        </div>
        <div class="card-season-row" role="group" aria-label="Saisons">
          ${SEASON_MODES.map((m) => {
            const avail = m.key === "spring" || (m.key === "snow" ? SEASONAL_THUMBS.snow?.has(gameDef.id) : SEASONAL_THUMBS[m.season]?.has(gameDef.id));
            return `<button type="button" class="cs-btn${m.key === state.seasonMode ? " active" : ""}${avail ? "" : " soon"}" data-skey="${m.key}" title="${m.label}${avail ? "" : " (bientôt)"}">${m.short}</button>`;
          }).join("")}
        </div>
      `;
    } else if (it._kind === "inspiration") {
      const photoCnt = Array.isArray(it.photos) ? it.photos.length : 1;
      mediaHtml = `
        <div class="card-media">
          <img src="${it.img}" alt="${escapeAttr(it.fr)}" loading="lazy" referrerpolicy="no-referrer" />
          <span class="card-badge">${escapeHtml(it.subcategory || "")}</span>
          ${photoCnt > 1 ? `<span class="card-photo-pill">📷 ${photoCnt} photos</span>` : ""}
        </div>
      `;
    } else {
      mediaHtml = `
        <div class="card-media">
          <img src="${it.img}" alt="${escapeAttr(it.fr)}" loading="lazy" referrerpolicy="no-referrer" />
          <span class="card-status-pill pill-soon">Coming soon</span>
          ${it.variant_count ? `<span class="card-var-badge">${it.variant_count} variantes</span>` : ""}
        </div>
      `;
    }

    card.innerHTML = `
      ${mediaHtml}
      <div class="card-body">
        <div class="card-title-row">
          <h3 class="card-title">${escapeHtml(it.fr)}</h3>
          ${gameDef ? `<span class="card-price">${escapeHtml(formatEuro(gameDef.cost, true))}</span>` : ""}
        </div>
        ${it.latin || it.en ? `<div class="card-latin">${escapeHtml(it.latin || it.en)}</div>` : ""}
        ${it._kind === "inspiration" ? `<a class="card-build-btn" href="./index.html?preset=${encodeURIComponent(it.presetMatch.id)}&mode=sandbox">Voir en 3D : ${escapeHtml(it.presetMatch.label)} →</a>` : ""}
        <div class="card-rate-slot"></div>
      </div>
    `;

    // Wire per-card season switcher buttons without opening modal
    if (isDualGame) {
      card.querySelectorAll(".cs-btn").forEach((sb) => {
        sb.addEventListener("click", (e) => {
          e.stopPropagation();
          const skey = sb.dataset.skey;
          const info = getThumbForMode(gameDef.id, skey);
          card.querySelector(".thumb-img").src = info.url;
          card.querySelector(".dual-thumb .dual-label").textContent = info.hasVariant ? info.mode.label : "Base (bientôt)";
          card.querySelectorAll(".cs-btn").forEach((x) => x.classList.toggle("active", x === sb));
        });
      });
      const half3d = card.querySelector(".dual-3d");
      if (half3d && !getCachedModelPreview(gameDef.id) && previewObserver) {
        previewObserver.observe(half3d);
      } else if (half3d && !getCachedModelPreview(gameDef.id)) {
        requestModelPreview(gameDef, (url) => {
          const im = half3d.querySelector(".model-img");
          if (url && im) { im.src = url; im.classList.remove("hidden"); half3d.querySelector(".model-ph")?.classList.add("hidden"); }
        });
      }
    }

    // Prevent build link from triggering card modal
    const buildBtn = card.querySelector(".card-build-btn");
    if (buildBtn) buildBtn.addEventListener("click", (e) => e.stopPropagation());

    // Mount 5-star rating widget on EVERY card (including Coming Soon & Inspirations)
    card.querySelector(".card-rate-slot").appendChild(buildStarsNode(it._ratingKey));

    card.addEventListener("click", () => openModal(it));
    frag.appendChild(card);
  });

  grid.appendChild(frag);
  renderPager(totalPages);
}

function renderPager(totalPages) {
  const pager = $("cat-pager");
  pager.innerHTML = "";
  if (totalPages <= 1) return;
  const makeBtn = (label, page, disabled, active) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pager-btn" + (active ? " active" : "");
    b.textContent = label;
    b.disabled = disabled;
    b.addEventListener("click", () => {
      state.page = page;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    return b;
  };
  pager.appendChild(makeBtn("‹ Préc.", state.page - 1, state.page === 1, false));
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - state.page) <= 2) {
      pager.appendChild(makeBtn(String(p), p, false, p === state.page));
    } else if (Math.abs(p - state.page) === 3) {
      const s = document.createElement("span");
      s.textContent = "…";
      pager.appendChild(s);
    }
  }
  pager.appendChild(makeBtn("Suiv. ›", state.page + 1, state.page === totalPages, false));
}

function openModal(it) {
  state.activeModalItem = it;
  state.activeModalSeason = state.seasonMode;
  const gameDef = it._kind === "in_game" ? it.def : it.matchedDef || null;

  $("dm-eyebrow").textContent = it.subcategory || "";
  $("dm-title").textContent = it.fr;
  $("dm-subtitle").textContent = [it.en, it.latin].filter(Boolean).join(" • ");

  const badge = $("dm-status-badge");
  if (gameDef) {
    badge.textContent = `En jeu • ${formatEuro(gameDef.cost)}`;
    badge.className = "dm-status-badge pill-ingame";
  } else if (it._kind === "inspiration") {
    badge.textContent = "Inspiration";
    badge.className = "dm-status-badge";
  } else {
    badge.textContent = "Coming soon";
    badge.className = "dm-status-badge pill-soon";
  }

  const seasonBar = $("dm-season-bar");
  const wrap3d = $("dm-3d-wrap");
  if (gameDef) {
    const th = getThumbForMode(gameDef.id, state.activeModalSeason);
    $("dm-img").src = th.url;
    $("dm-img").alt = it.fr;
    $("dm-img-tag").textContent = `Studio • ${th.hasVariant ? th.mode.label : "Base (bientôt)"}`;
    $("dm-credit").textContent = "Vignette studio + rendu WebGL réel du modèle 3D en jeu";

    wrap3d.classList.remove("hidden");
    const cached = getCachedModelPreview(gameDef.id);
    if (cached) $("dm-3d-img").src = cached;
    else {
      $("dm-3d-img").src = "";
      requestModelPreview(gameDef, (url) => {
        if (url && state.activeModalItem === it) $("dm-3d-img").src = url;
      });
    }

    seasonBar.classList.remove("hidden", "dm-gallery-strip");
    seasonBar.innerHTML = SEASON_MODES.map((m) => {
      const avail = m.key === "spring" || (m.key === "snow" ? SEASONAL_THUMBS.snow?.has(gameDef.id) : SEASONAL_THUMBS[m.season]?.has(gameDef.id));
      return `<button type="button" class="dm-s-btn${m.key === state.activeModalSeason ? " active" : ""}${avail ? "" : " soon"}" data-skey="${m.key}">${m.label}${avail ? "" : " (bientôt)"}</button>`;
    }).join("");
    seasonBar.querySelectorAll(".dm-s-btn").forEach((b) => {
      b.addEventListener("click", () => {
        state.activeModalSeason = b.dataset.skey;
        const next = getThumbForMode(gameDef.id, b.dataset.skey);
        $("dm-img").src = next.url;
        $("dm-img-tag").textContent = `Studio • ${next.hasVariant ? next.mode.label : "Base (bientôt)"}`;
        seasonBar.querySelectorAll(".dm-s-btn").forEach((x) => x.classList.toggle("active", x === b));
      });
    });
  } else {
    const photos = Array.isArray(it.photos) && it.photos.length ? it.photos : [{ img: it.img, url: it.wiki_url || it.url, credit: it.credit || "Wikimedia Commons", caption: it.fr }];
    const showPhoto = (idx) => {
      const ph = photos[idx] || photos[0];
      $("dm-img").src = ph.img;
      $("dm-img").alt = ph.caption || it.fr;
      $("dm-img-tag").textContent = photos.length > 1 ? `Photo ${idx + 1} / ${photos.length}` : "Photo de référence";
      $("dm-credit").textContent = ph.credit || "Wikimedia Commons";
      const wl = $("dm-wiki-link");
      if (wl && ph.url) wl.href = ph.url;
      seasonBar.querySelectorAll(".dm-gal-thumb").forEach((el, i) => el.classList.toggle("active", i === idx));
    };
    wrap3d.classList.add("hidden");
    if (photos.length > 1) {
      seasonBar.classList.remove("hidden");
      seasonBar.classList.add("dm-gallery-strip");
      seasonBar.innerHTML = photos.map((ph, i) =>
        `<button type="button" class="dm-gal-thumb${i === 0 ? " active" : ""}" data-gidx="${i}" title="${escapeAttr(ph.caption || `Vue ${i + 1}`)}"><img src="${ph.img}" alt="${escapeAttr(ph.caption || "")}" loading="lazy" referrerpolicy="no-referrer" /></button>`
      ).join("");
      seasonBar.querySelectorAll(".dm-gal-thumb").forEach((btn) => {
        btn.addEventListener("click", () => showPhoto(Number(btn.dataset.gidx) || 0));
      });
    } else {
      seasonBar.classList.remove("dm-gallery-strip");
      seasonBar.classList.add("hidden");
    }
    showPhoto(0);
  }

  // Synchronized rating widget in modal
  const rWrap = $("dm-rating-wrap");
  rWrap.innerHTML = `<span class="dm-rate-label">Votre note / priorité :</span>`;
  rWrap.appendChild(buildStarsNode(it._ratingKey, () => render()));

  // Action button for inspirations / in-game items
  const aWrap = $("dm-actions-wrap");
  if (it._kind === "inspiration" && it.presetMatch) {
    aWrap.classList.remove("hidden");
    aWrap.innerHTML = `<a class="dm-play-btn" href="./index.html?preset=${encodeURIComponent(it.presetMatch.id)}&mode=sandbox">Voir en 3D : ${escapeHtml(it.presetMatch.label)} (Bac à sable) →</a>`;
  } else if (gameDef) {
    aWrap.classList.remove("hidden");
    aWrap.innerHTML = `<a class="dm-play-btn" href="./index.html">Construire avec cet élément dans Domaine 3D →</a>`;
  } else {
    aWrap.classList.add("hidden");
  }

  const wikiLink = $("dm-wiki-link");
  if (it.wiki_url || it.url) {
    wikiLink.href = it.wiki_url || it.url;
    wikiLink.classList.remove("hidden");
  } else {
    wikiLink.classList.add("hidden");
  }

  const mx = $("dm-matrix");
  mx.innerHTML = "";
  if (it.seasons) {
    mx.appendChild(buildMatrixGroup("4 Saisons", Object.entries(it.seasons).map(([k, v]) => [SEASON_LABELS[k] || k, v])));
    mx.appendChild(buildMatrixGroup("Météo & Contraintes", Object.entries(it.weather).map(([k, v]) => [WEATHER_LABELS[k] || k, v])));
    mx.appendChild(buildMatrixGroup("Réaction à la Lumière", Object.entries(it.lighting).map(([k, v]) => [LIGHT_LABELS[k] || k, v])));
  } else if (gameDef) {
    mx.innerHTML = `<div class="mx-cell"><strong>Fiche en jeu</strong>Catégorie : ${escapeHtml(TAB_LABEL_MAP[gameDef.tab] || gameDef.tab)} • Prix : <strong>${escapeHtml(formatEuro(gameDef.cost))}</strong> • Emprise : ${escapeHtml((gameDef.footprint || [4, 4]).join("×"))} m</div>`;
  } else {
    mx.innerHTML = `<div class="mx-cell"><strong>Référence d'inspiration</strong>Patrimoine français (région / thème : ${escapeHtml(it.region || it.subcategory)}).</div>`;
  }

  const vWrap = $("dm-variants-wrap");
  if (it.variants && it.variants.length) {
    vWrap.classList.remove("hidden");
    $("dm-variant-filter").value = "";
    renderVariantList(it, "");
  } else {
    vWrap.classList.add("hidden");
  }

  $("detail-modal").classList.remove("hidden");
}

function renderVariantList(it, q) {
  const ql = (q || "").trim().toLowerCase();
  const list = $("dm-variants-list");
  list.innerHTML = "";
  (it.variants || [])
    .filter((v) => !ql || v.name.toLowerCase().includes(ql))
    .forEach((v) => {
      const li = document.createElement("li");
      li.textContent = v.name;
      list.appendChild(li);
    });
}

function buildMatrixGroup(title, pairs) {
  const div = document.createElement("div");
  div.className = "mx-group";
  div.innerHTML = `<h4>${title}</h4><div class="mx-grid">${
    pairs.map(([k, v]) => `<div class="mx-cell"><strong>${escapeHtml(k)}</strong>${escapeHtml(v)}</div>`).join("")
  }</div>`;
  return div;
}

function closeModal() {
  $("detail-modal").classList.add("hidden");
  state.activeModalItem = null;
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}
function escapeAttr(s) { return escapeHtml(s); }

init();
