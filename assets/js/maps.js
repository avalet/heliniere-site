/* ==========================================================================
   La Hélinière — Interactive Editorial Discovery & Route Maps (Leaflet + OSM)
   Harmonized CartoDB Voyager tiles, custom terracotta/sage markers & FR/EN
   ========================================================================== */

(function () {
  'use strict';

  if (typeof L === 'undefined') return;

  const HOME = {
    coords: [47.910503, -0.676007],
    fr: 'La Hélinière (Votre gîte)',
    en: 'La Hélinière (Your Gîte)',
    subFr: '1, La Hélinière · Villiers-Charlemagne',
    subEn: '1, La Hélinière · Villiers-Charlemagne'
  };

  const DESTINATIONS = [
    {
      slug: 'articles/eglise-villiers-charlemagne.html',
      coords: [47.922682, -0.678728],
      type: 'walk',
      fr: 'Église Saint-Martin de Villiers-Charlemagne',
      en: 'Saint-Martin Church, Villiers-Charlemagne',
      distFr: '20 min à pied · 3 min en voiture',
      distEn: '20 min walk · 3 min drive'
    },
    {
      slug: 'articles/riviere-mayenne-halage-villiers-charlemagne.html',
      coords: [47.9178, -0.6928],
      type: 'walk',
      fr: 'Rivière Mayenne, Halage & Écluse de la Rongère',
      en: 'Mayenne River, Towpath & La Rongère Lock',
      distFr: '< 10 min à pied depuis le gîte',
      distEn: '< 10 min walk from the gîte'
    },
    {
      slug: 'articles/velo-francette-mayenne.html',
      coords: [47.9345, -0.7042],
      type: 'walk',
      fr: 'La Vélo Francette & Pont de la Valette',
      en: 'La Vélo Francette & Pont de la Valette',
      distFr: '10 min à vélo · Voie verte sans voiture',
      distEn: '10 min by bike · Car-free greenway'
    },
    {
      slug: 'articles/chateau-gontier-sur-mayenne.html',
      coords: [47.8286, -0.7031],
      type: 'drive',
      fr: 'Château-Gontier-sur-Mayenne',
      en: 'Château-Gontier-sur-Mayenne',
      distFr: '15 min en voiture',
      distEn: '15 min drive'
    },
    {
      slug: 'articles/refuge-de-larche-chateau-gontier.html',
      coords: [47.8136, -0.7039],
      type: 'drive',
      fr: "Le Refuge de l'Arche",
      en: "Le Refuge de l'Arche Sanctuary",
      distFr: '15 min en voiture',
      distEn: '15 min drive'
    },
    {
      slug: 'articles/entrammes-abbaye-port-du-salut-marches-mayenne.html',
      coords: [47.9975, -0.7392],
      type: 'drive',
      fr: 'Entrammes, Abbaye du Port-du-Salut & Terroir',
      en: 'Entrammes, Port-du-Salut Abbey & Markets',
      distFr: '15 min en voiture',
      distEn: '15 min drive'
    },
    {
      slug: 'articles/laval-cite-medievale-art-naif.html',
      coords: [48.0686, -0.7717],
      type: 'drive',
      fr: 'Laval, Château, Bateau-Lavoir & MANAS',
      en: 'Laval Castle, Bateau-Lavoir & MANAS',
      distFr: '25 min en voiture',
      distEn: '25 min drive'
    },
    {
      slug: 'articles/musee-robert-tatin-cosse-le-vivien.html',
      coords: [47.9347, -0.9032],
      type: 'drive',
      fr: 'Musée Robert Tatin (Cossé-le-Vivien)',
      en: 'Musée Robert Tatin (Cossé-le-Vivien)',
      distFr: '30 min en voiture',
      distEn: '30 min drive'
    },
    {
      slug: 'articles/chateau-de-craon-parc-hippodrome.html',
      coords: [47.8506, -0.9502],
      type: 'drive',
      fr: 'Château de Craon (« Petit Versailles »)',
      en: 'Château de Craon ("Little Versailles")',
      distFr: '30 min en voiture',
      distEn: '30 min drive'
    },
    {
      slug: 'articles/sainte-suzanne-petite-cite-de-caractere.html',
      coords: [48.0975, -0.3526],
      type: 'drive',
      fr: 'Sainte-Suzanne (Plus Beaux Villages)',
      en: 'Sainte-Suzanne (Most Beautiful Villages)',
      distFr: '45 min en voiture',
      distEn: '45 min drive'
    },
    {
      slug: 'articles/parne-sur-roc-petite-cite-de-caractere.html',
      coords: [48.0056, -0.6669],
      type: 'drive',
      fr: 'Parné-sur-Roc (Petite Cité de Caractère)',
      en: 'Parné-sur-Roc (Small Town of Character)',
      distFr: '12 min en voiture',
      distEn: '12 min drive'
    },
    {
      slug: 'articles/saint-denis-danjou-petite-cite-de-caractere.html',
      coords: [47.7908, -0.4408],
      type: 'drive',
      fr: "Saint-Denis-d'Anjou (Halles XVIe & Vignoble)",
      en: "Saint-Denis-d'Anjou (16th-c. Halles & Vineyard)",
      distFr: '22 min en voiture',
      distEn: '22 min drive'
    },
    {
      slug: 'articles/navigation-canoe-bateau-mayenne.html',
      coords: [47.7745, -0.6775],
      type: 'drive',
      fr: 'Navigation, Canoë & Bateau sans permis (Ménil · Daon · Chenillé)',
      en: 'Boating, Canoe & Houseboats (Ménil · Daon · Chenillé)',
      distFr: '12–20 min en voiture',
      distEn: '12–20 min drive'
    },
    {
      slug: 'articles/peche-mayenne-etang-la-heliniere.html',
      coords: [47.9212, -0.6845],
      type: 'walk',
      fr: "Pêche en Mayenne & Étang privé de La Hélinière",
      en: 'Fishing in Mayenne & La Hélinière Private Pond',
      distFr: 'Sur place & < 10 min à pied',
      distEn: 'On-site & < 10 min walk'
    },
    {
      slug: 'articles/randonnees-bocage-villiers-charlemagne.html',
      coords: [47.9035, -0.6975],
      type: 'walk',
      fr: 'Randonnées & Circuit du Coudray (13 km)',
      en: 'Bocage Hikes & Le Coudray Loop (13 km)',
      distFr: 'Départ direct à pied du gîte',
      distEn: 'Starts right from the gîte'
    },
    {
      slug: 'articles/echologia-louverne-carriere-nature.html',
      coords: [48.1225, -0.7186],
      type: 'drive',
      fr: 'Échologia à Louverné (Eaux turquoise & Fours à chaux)',
      en: 'Échologia Louverné (Turquoise Quarries & Lime Kilns)',
      distFr: '25 min en voiture',
      distEn: '25 min drive'
    },
    {
      slug: 'articles/grottes-de-saulges-canyon-erve.html',
      coords: [47.9949, -0.4028],
      type: 'drive',
      fr: "Grottes de Saulges, Canyon de l'Erve & Saint-Pierre",
      en: 'Saulges Prehistoric Caves & Erve Canyon',
      distFr: '32 min en voiture',
      distEn: '32 min drive'
    },
    {
      slug: 'articles/parc-isle-briand-lion-dangers.html',
      coords: [47.6269, -0.7128],
      type: 'drive',
      fr: "Le Lion-d'Angers & Parc de l'Isle Briand",
      en: "Le Lion-d'Angers & Isle Briand Park",
      distFr: '28 min en voiture',
      distEn: '28 min drive'
    },
    {
      slug: 'articles/jublains-cite-gallo-romaine.html',
      coords: [48.2564, -0.4956],
      type: 'drive',
      fr: 'Jublains : Cité gallo-romaine de Noviodunum',
      en: 'Jublains: Ancient Roman City of Noviodunum',
      distFr: '45 min en voiture',
      distEn: '45 min drive'
    },
    {
      slug: 'articles/angers-chateau-terra-botanica.html',
      coords: [47.4995, -0.5738],
      type: 'drive',
      fr: "Angers : Château, Apocalypse & Terra Botanica",
      en: 'Angers: Castle, Apocalypse Tapestry & Terra Botanica',
      distFr: '45 min en voiture',
      distEn: '45 min drive'
    }
  ];

  function createPin(color, size, pulse) {
    const ring = pulse ? `box-shadow:0 0 0 6px rgba(169,82,45,0.22), 0 3px 10px rgba(0,0,0,0.28);` : `box-shadow:0 3px 10px rgba(0,0,0,0.25);`;
    return L.divIcon({
      className: 'heliniere-pin',
      html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2.5px solid #fff;${ring}"></span>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -size / 2 - 4]
    });
  }

  function addBaseTiles(map) {
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);
  }

  /* 1. Master Discovery Map on infos.html */
  const masterEl = document.querySelector('[data-master-map]');
  if (masterEl) {
    const map = L.map(masterEl, { scrollWheelZoom: false }).setView([47.94, -0.68], 10);
    addBaseTiles(map);

    const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'fr');

    const homeMarker = L.marker(HOME.coords, { icon: createPin('#A9522D', 18, true), zIndexOffset: 1000 }).addTo(map);
    homeMarker.bindPopup(() => `<strong>${lang() === 'en' ? HOME.en : HOME.fr}</strong><br><small>${HOME.subFr}</small>`);

    const groupCoords = [HOME.coords];
    DESTINATIONS.forEach((d) => {
      groupCoords.push(d.coords);
      const color = d.type === 'walk' ? '#4F6350' : '#3B5E7A';
      const marker = L.marker(d.coords, { icon: createPin(color, 14, false) }).addTo(map);
      marker.bindPopup(() => {
        const isEn = lang() === 'en';
        const title = isEn ? d.en : d.fr;
        const dist = isEn ? d.distEn : d.distFr;
        const cta = isEn ? 'Read the guide →' : "Lire l'article →";
        return `
          <div style="font-family:'Plus Jakarta Sans',sans-serif;min-width:190px;">
            <strong style="font-size:0.92rem;color:#24211D;">${title}</strong><br>
            <span style="font-size:0.78rem;color:#615A51;">${dist}</span><br>
            <a href="${d.slug}" style="display:inline-block;margin-top:6px;font-weight:600;color:#A9522D;text-decoration:none;">${cta}</a>
          </div>
        `;
      });
    });

    map.fitBounds(L.latLngBounds(groupCoords).pad(0.14));
  }

  /* 2. Individual Article Route Maps (articles/*.html) */
  document.querySelectorAll('[data-article-map]').forEach((el) => {
    let config;
    try {
      config = JSON.parse(el.dataset.articleMap);
    } catch (e) {
      return;
    }

    const map = L.map(el, { scrollWheelZoom: false });
    addBaseTiles(map);

    const boundsPts = [HOME.coords];

    // Home marker
    L.marker(HOME.coords, { icon: createPin('#A9522D', 18, true), zIndexOffset: 1000 })
      .addTo(map)
      .bindPopup(`<strong>La Hélinière</strong><br><small>1, La Hélinière · Villiers-Charlemagne</small>`);

    // Destination markers
    (config.points || []).forEach((pt, idx) => {
      boundsPts.push(pt.coords);
      const color = pt.type === 'walk' ? '#4F6350' : '#3B5E7A';
      const m = L.marker(pt.coords, { icon: createPin(color, 15, false) })
        .addTo(map)
        .bindPopup(`<strong>${pt.title}</strong>${pt.note ? `<br><small>${pt.note}</small>` : ''}`);
      if (idx === 0) m.openPopup();
    });

    // Optional route polyline (walking or cycling corridor)
    if (Array.isArray(config.route) && config.route.length > 1) {
      L.polyline(config.route, {
        color: config.routeColor || '#4F6350',
        weight: 3.5,
        opacity: 0.85,
        dashArray: config.dashed ? '7 7' : null
      }).addTo(map);
      config.route.forEach((p) => boundsPts.push(p));
    }

    map.fitBounds(L.latLngBounds(boundsPts).pad(0.22), { maxZoom: config.maxZoom || 15 });
  });
})();
