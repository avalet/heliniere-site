# La Hélinière — Site Web HTML5 (`heliniere.fr`)

Refonte éditoriale en HTML5 / CSS3 / JavaScript statique du gîte **La Hélinière** (1, La Hélinière, 53170 Villiers-Charlemagne, Mayenne), hébergée sur **GitHub Pages**.

## Pages (5)

- `index.html` — Accueil (Hero avec parallax subtil, points clés, histoire, mosaïque photo, localisation, vidéo YouTube, Google Maps)
- `espaces.html` — Galerie filtrable (Pièces de vie, Chambres A–D & Salle de bain, Extérieurs & Jardin) + équipements
- `reserver.html` — Calendrier Google Calendar en direct, tarifs indicatifs, options & règles
- `infos.html` — Accès & itinéraires (copie GPS en 1 clic), tourisme en Mayenne, parcours rando/vélo & manuel de la maison (sans mot de passe Wi-Fi public)
- `contact.html` — Formulaire de demande avec calcul automatique des nuits (prêt pour Formspree avec repli `mailto:`) + WhatsApp, téléphone, email, Airbnb

## Fonctionnalités UX & Animations

- Révélations progressives au défilement (`IntersectionObserver` + stagger, respect strict de `prefers-reduced-motion`)
- Barre de progression de lecture ultra-fine, en-tête adaptatif au scroll et bouton retour en haut
- Lightbox plein écran multi-photos (flèches `←` / `→`, clavier, compteur)
- Filtres de catégories sur `espaces.html`
- Sélecteur bilingue **FR / EN** avec transition douce (`localStorage` + `?lang=en`)
- 100 % photographies réelles optimisées en JPEG local dans `assets/images/`
