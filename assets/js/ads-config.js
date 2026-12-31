/* ==========================================================================
   La Hélinière — Google Ads & Google Analytics 4 Central Configuration
   --------------------------------------------------------------------------
   HOW TO ACTIVATE (2-minute setup):
   1. Paste your Google Ads Tag ID below (e.g. 'AW-1234567890').
   2. Paste your GA4 Measurement ID below (e.g. 'G-XXXXXXXXXX') — recommended
      so you can 1-click import ALL engagement & lead events into Google Ads.
   3. Optional: paste a free Formspree URL (https://formspree.io) so the
      contact form submits directly on-page instead of opening an email app.
   4. Optional: paste direct Google Ads Conversion Labels (AW-XXXX/Label)
      for your primary lead actions (or import them from GA4 instead).
   5. Commit & push this file — all 29 pages on heliniere.fr update at once.
   ========================================================================== */

window.HELINIERE_ADS_CONFIG = {
  // Primary Google Ads Tag ID (format: 'AW-XXXXXXXXXX')
  googleAdsId: '',

  // Google Analytics 4 Measurement ID (format: 'G-XXXXXXXXXX')
  // Recommended: enables 1-click GA4 Key Event & Audience import in Google Ads
  ga4Id: '',

  // Optional Formspree endpoint for instant 1-click form leads without opening an email app
  // Create a free form at https://formspree.io and paste e.g. 'https://formspree.io/f/abcd1234'
  formspreeEndpoint: '',

  // Direct Google Ads Conversion Labels (Google Ads > Goals > Conversions > Tag setup)
  // Example: formSubmit: 'AbCdEfGhIjKlMnOpQrS'
  // Leave blank for any event you prefer to import via GA4 instead.
  conversions: {
    // --- Primary Lead Conversions (High Booking Intent) ---
    formSubmit: '',      // Inquiry / quote form submitted (contact.html & gite-mayenne.html)
    whatsappClick: '',   // Click on WhatsApp booking button
    phoneClick: '',      // Click on tel:+33608044133
    emailClick: '',      // Click on mailto:contact@heliniere.fr
    airbnbClick: '',     // Outbound click to airbnb.fr/h/heliniere

    // --- Website Engagement Conversions (Optimize Engagement & Remarketing) ---
    calendarView: '',    // Visit to reserver.html (live availability calendar)
    engagedVisit: '',    // Qualified engaged visitor (>= 45s active + 50% scroll OR >= 2 pages)
    galleryExplore: '',  // Opened full-screen photo lightbox (rooms / garden / pond)
    quoteCtaClick: '',   // Clicked a primary booking / availability CTA button
    scrollDeep: ''       // Scrolled >= 75% down a key site page
  },

  // Estimated conversion values in EUR (for GA4 & Google Ads value-based bidding)
  values: {
    formSubmit: 60,
    phoneClick: 50,
    whatsappClick: 45,
    emailClick: 35,
    airbnbClick: 25,
    calendarView: 10,
    engagedVisit: 8,
    galleryExplore: 5,
    quoteCtaClick: 5,
    scrollDeep: 3
  },

  // Thresholds for the qualified engagement event (heliniere_engaged_visit)
  engagement: {
    minActiveSeconds: 45,
    minScrollPercent: 50,
    minPagesViewed: 2,
    minMultiPageSeconds: 15
  },

  currency: 'EUR'
};
