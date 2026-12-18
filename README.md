# La Hélinière — Site Web HTML5 (`heliniere.fr`)

Refonte éditoriale en HTML5 / CSS3 / JavaScript statique du gîte **La Hélinière** (1, La Hélinière, 53170 Villiers-Charlemagne, Mayenne), hébergée sur **GitHub Pages**.

## Pages (5)

- `index.html` — Accueil (Hero, points clés, histoire, localisation, vidéo YouTube, Google Maps)
- `espaces.html` — Chambres A–D, salon, cuisine, salle de bain, extérieur & équipements (avec lightbox)
- `reserver.html` — Calendrier Google Calendar en direct, tarifs indicatifs, options & règles
- `infos.html` — Accès & itinéraires, tourisme en Mayenne, parcours rando/vélo & manuel de la maison (sans mot de passe Wi-Fi public)
- `contact.html` — Formulaire de demande (prêt pour Formspree avec repli automatique `mailto:`) + WhatsApp, téléphone, email, Airbnb

## Fonctionnalités

- Sélecteur bilingue **FR / EN** mémorisé (`localStorage` + support `?lang=en`)
- Design responsive mobile & desktop, sans framework ni build step
- Lightbox photo native au clic
- SEO (`meta` Open Graph, `LodgingBusiness` JSON-LD, `sitemap.xml`, `robots.txt`)

## Personnalisation rapide

1. **Vos photos haute résolution** : remplacez les visuels dans `assets/images/` (`salon.svg`, `cuisine.svg`, `chambre-a.svg`, `chambre-b.svg`, `chambre-c.svg`, `exterieur.svg`, `loc-voies-vertes.svg`, `loc-patrimoine.svg`, ou changez le `hero` dans `index.html`) par vos `.jpg`/`.webp` originaux.
2. **Formulaire de contact direct** : créez un formulaire gratuit sur [Formspree](https://formspree.io) et remplacez `YOUR_FORM_ID` dans `contact.html`. (En attendant, le formulaire ouvre automatiquement un email pré-rempli vers `contact@heliniere.fr`.)
3. **Domaine personnalisé `heliniere.fr`** : ajoutez un fichier `CNAME` contenant `www.heliniere.fr` (ou `heliniere.fr`), puis configurez les enregistrements DNS chez votre registrar.
