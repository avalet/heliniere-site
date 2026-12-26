/* Domaine — Interactive HTML Reference Catalogue */
(function () {
  const PAGE_SIZE = 48;

  const state = {
    estates: null,
    catalogue: null,
    section: "estates",
    sub: "ALL",
    search: "",
    season: "spring",
    weather: "none",
    lighting: "midday",
    page: 1,
    activeModalItem: null,
  };

  const SECTION_META = {
    estates: {
      title: "Galerie d'inspiration (200)",
      sub: "Châteaux de France, maisons traditionnelles, jardins, potagers et serres en verre.",
    },
    trees: {
      title: "Arbres (100)",
      sub: "Essences françaises de parc, d'allée, conifères, fruitiers, florifères et orangerie.",
    },
    plants: {
      title: "Plantes & Végétaux (300)",
      sub: "Rosiers, grimpantes, topiaires, vivaces, potager, aromatiques, bulbes, aquatiques et graminées.",
    },
    grounds: {
      title: "Sols de jardin (100)",
      sub: "Coupes de pelouse, prairies, graviers, sables, paillis, dallages, pavés et couvre-sols.",
    },
    stones: {
      title: "Pierres régionales (50)",
      sub: "Tuffeau, Caen, Bourgogne, granit breton, schiste d'Anjou/Mayenne, grès rose, pierre dorée…",
    },
    walls: {
      title: "Styles de murs (20)",
      sub: "Colombages, brique & pierre, enduits à la chaux, pierre sèche, pisé, bauge et bossage.",
    },
    roofs: {
      title: "Toitures & Formes (70)",
      sub: "50 matériaux de couverture (ardoise, tuile canal, vernissée, lauze, chaume, zinc, verre) + 20 formes.",
    },
    roads: {
      title: "Allées, Pavés & Graviers (70)",
      sub: "50 revêtements extérieurs + 20 ouvrages et tracés de cour d'honneur.",
    },
    estate_categories: {
      title: "Éléments du domaine (100 × 50 = 5 000 variantes)",
      sub: "Tennis, piscines, lacs, mares, chevaux, animaux, véhicules, granges, préaux, pergolas, fontaines…",
    },
  };

  const SEASON_LABELS = { spring: "Printemps", summer: "Été", autumn: "Automne", winter: "Hiver" };
  const WEATHER_LABELS = { rain: "Pluie", snow: "Neige", drought: "Sécheresse" };
  const LIGHT_LABELS = { dawn: "Aube", midday: "Zénith", goldenHour: "Heure dorée", night: "Nuit" };

  const $ = (id) => document.getElementById(id);

  async function init() {
    try {
      const [estRes, catRes] = await Promise.all([
        fetch("./data/estates-200.json?v=2"),
        fetch("./data/catalogue-data.json?v=2"),
      ]);
      state.estates = await estRes.json();
      state.catalogue = await catRes.json();
    } catch (err) {
      $("cat-grid").innerHTML = `<p>Impossible de charger les données du catalogue (${err.message}).</p>`;
      return;
    }

    const c = state.catalogue.meta.counts;
    const totalRefs =
      state.estates.meta.total +
      c.trees + c.plants + c.grounds + c.stones + c.walls + c.roofs + c.roads + c.estate_variants;
    $("cat-stats-mini").textContent =
      `${totalRefs.toLocaleString("fr-FR")} références indexées • ${state.estates.meta.total} inspirations • ${c.estate_categories} catégories × 50 variantes`;

    buildTree();
    bindEvents();
    render();
  }

  function getBucketItems(section) {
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
            fr: it.title,
            en: it.region,
            latin: mapLabel[b],
            subcategory: mapLabel[b],
            wiki_url: it.url,
          });
        }
      }
      return all;
    }
    return state.catalogue[section] || [];
  }

  function buildTree() {
    const tree = $("cat-tree");
    tree.innerHTML = "";
    const order = [
      { id: "estates", label: "Galerie d'inspiration" },
      { id: "trees", label: "Arbres" },
      { id: "plants", label: "Plantes & Végétaux" },
      { id: "grounds", label: "Sols de jardin" },
      { id: "stones", label: "Pierres régionales" },
      { id: "walls", label: "Autres murs" },
      { id: "roofs", label: "Toitures & Formes" },
      { id: "roads", label: "Allées & Graviers" },
      { id: "estate_categories", label: "100 Catégories × 50 var." },
    ];

    order.forEach(({ id, label }) => {
      const items = getBucketItems(id);
      const subCounts = new Map();
      items.forEach((it) => {
        const s = it.subcategory || "Divers";
        subCounts.set(s, (subCounts.get(s) || 0) + 1);
      });

      const grp = document.createElement("div");
      grp.className = "tree-group";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tree-group-btn" + (state.section === id && state.sub === "ALL" ? " active" : "");
      btn.dataset.section = id;
      const displayCount = id === "estate_categories" ? `${items.length} / 5k` : String(items.length);
      btn.innerHTML = `<span>${label}</span><span class="tree-count">${displayCount}</span>`;

      const kids = document.createElement("div");
      kids.className = "tree-children" + (state.section === id ? "" : " collapsed");

      btn.addEventListener("click", () => {
        state.section = id;
        state.sub = "ALL";
        state.page = 1;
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
        sb.innerHTML = `<span>${subName}</span><span>${cnt}</span>`;
        sb.addEventListener("click", () => {
          state.section = id;
          state.sub = subName;
          state.page = 1;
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

  function updateTreeHighlight() {
    document.querySelectorAll(".tree-group-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.section === state.section && state.sub === "ALL");
    });
    document.querySelectorAll(".tree-sub-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.section === state.section && b.dataset.sub === state.sub);
    });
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
          state[key] = pill.dataset.val;
          render();
        });
      });
    });

    $("btn-mobile-tree").addEventListener("click", () => $("cat-sidebar").classList.toggle("open"));
    $("dm-close").addEventListener("click", closeModal);
    $("dm-backdrop").addEventListener("click", closeModal);
    $("dm-variant-filter").addEventListener("input", (e) => {
      if (state.activeModalItem) renderVariantList(state.activeModalItem, e.target.value);
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });
  }

  function getFilteredItems() {
    const q = state.search;
    let pool = [];
    if (q) {
      // Search across ALL sections when user types a query
      for (const sec of ["estates", "trees", "plants", "grounds", "stones", "walls", "roofs", "roads", "estate_categories"]) {
        for (const it of getBucketItems(sec)) {
          pool.push({ ...it, _sec: sec });
        }
      }
      return pool.filter((it) => {
        const hay = [
          it.fr, it.en, it.latin, it.subcategory, it.region,
          it.variants ? it.variants.slice(0, 15).map((v) => v.name).join(" ") : "",
        ].join(" ").toLowerCase();
        return hay.includes(q);
      });
    }
    pool = getBucketItems(state.section).map((it) => ({ ...it, _sec: state.section }));
    if (state.sub !== "ALL") {
      pool = pool.filter((it) => it.subcategory === state.sub);
    }
    return pool;
  }

  function buildActiveNote(it) {
    if (!it.seasons) return null;
    if (state.weather !== "none" && it.weather?.[state.weather]) {
      return { tag: `Météo • ${WEATHER_LABELS[state.weather]}`, text: it.weather[state.weather] };
    }
    if (state.lighting !== "midday" && it.lighting?.[state.lighting]) {
      return { tag: `Lumière • ${LIGHT_LABELS[state.lighting]}`, text: it.lighting[state.lighting] };
    }
    return { tag: `Saison • ${SEASON_LABELS[state.season]}`, text: it.seasons[state.season] };
  }

  function render() {
    const items = getFilteredItems();
    const meta = SECTION_META[state.section];
    $("active-section-title").textContent = state.search
      ? `Résultats pour « ${state.search} »`
      : (state.sub === "ALL" ? meta.title : `${meta.title} — ${state.sub}`);
    $("active-section-sub").textContent = state.search
      ? `${items.length} entrée(s) correspondante(s) dans tout le catalogue.`
      : meta.sub;
    $("cat-result-count").textContent = `${items.length} items`;

    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page - 1) * PAGE_SIZE;
    const slice = items.slice(start, start + PAGE_SIZE);

    const grid = $("cat-grid");
    grid.innerHTML = "";
    const frag = document.createDocumentFragment();

    slice.forEach((it) => {
      const card = document.createElement("article");
      card.className = "card";
      const note = buildActiveNote(it);
      card.innerHTML = `
        <div class="card-media">
          <img src="${it.img}" alt="${escapeAttr(it.fr)}" loading="lazy" referrerpolicy="no-referrer" />
          <span class="card-badge">${escapeHtml(it.subcategory || "")}</span>
          ${it.variant_count ? `<span class="card-var-badge">${it.variant_count} variantes</span>` : ""}
        </div>
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(it.fr)}</h3>
          ${it.latin || it.en ? `<div class="card-latin">${escapeHtml(it.latin || it.en)}</div>` : ""}
          ${note ? `<div class="card-note"><strong>${escapeHtml(note.tag)}</strong>${escapeHtml(note.text)}</div>` : ""}
        </div>
      `;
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
    $("dm-img").src = it.img;
    $("dm-img").alt = it.fr;
    $("dm-credit").textContent = it.credit || "Wikimedia Commons";
    $("dm-eyebrow").textContent = it.subcategory || "";
    $("dm-title").textContent = it.fr;
    $("dm-subtitle").textContent = [it.en, it.latin].filter(Boolean).join(" • ");
    $("dm-wiki-link").href = it.wiki_url || it.url || "https://commons.wikimedia.org/";

    const mx = $("dm-matrix");
    mx.innerHTML = "";
    if (it.seasons) {
      mx.appendChild(buildMatrixGroup("4 Saisons", Object.entries(it.seasons).map(([k, v]) => [SEASON_LABELS[k] || k, v])));
      mx.appendChild(buildMatrixGroup("Météo & Contraintes", Object.entries(it.weather).map(([k, v]) => [WEATHER_LABELS[k] || k, v])));
      mx.appendChild(buildMatrixGroup("Réaction à la Lumière", Object.entries(it.lighting).map(([k, v]) => [LIGHT_LABELS[k] || k, v])));
    } else {
      mx.innerHTML = `<div class="mx-cell"><strong>Référence d'inspiration</strong>Photographie vérifiée de patrimoine français (région / thème : ${escapeHtml(it.region || it.subcategory)}).</div>`;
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
  function escapeAttr(s) {
    return escapeHtml(s);
  }

  init();
})();
