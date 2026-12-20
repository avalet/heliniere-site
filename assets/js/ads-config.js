/* ==========================================================================
   La Hélinière — Google Ads & Google Analytics 4 Central Configuration
   --------------------------------------------------------------------------
   HOW TO ACTIVATE (1-minute setup):
   1. Paste your Google Ads Tag ID below (e.g. 'AW-1234567890').
   2. Optional: paste your GA4 Measurement ID (e.g. 'G-XXXXXXXXXX').
   3. Optional: paste Conversion Labels created in Google Ads > Goals > Conversions
      so Google Ads Smart Bidding optimizes directly for bookings & inquiries.
   4. Commit & push this single file — every page on heliniere.fr updates automatically.
   ========================================================================== */

window.HELINIERE_ADS_CONFIG = {
  // Primary Google Ads tag ID (format: 'AW-XXXXXXXXXX' — leave empty until created)
  googleAdsId: '',

  // Optional Google Analytics 4 measurement ID (format: 'G-XXXXXXXXXX')
  ga4Id: '',

  // Optional Formspree endpoint for instant 1-click form leads without opening an email app
  // Create a free form at https://formspree.io and paste e.g. 'https://formspree.io/f/abcd1234'
  formspreeEndpoint: '',

  // Google Ads Conversion Labels (from Google Ads > Goals > Conversions > Tag setup)
  // Example: formSubmit: 'AbCdEfGhIjKlMnOpQrS'
  conversions: {
    formSubmit: '',      // Primary: Inquiry / Quote form submitted (contact.html & gite-mayenne.html)
    phoneClick: '',      // Primary: Click on tel:+33608044133
    whatsappClick: '',   // Primary: Click on WhatsApp booking button
    emailClick: '',      // Secondary: Click on mailto:contact@heliniere.fr
    calendarView: ''     // Secondary: Visit to reserver.html / availability calendar
  },

  // Estimated conversion values in EUR for Google Ads value-based bidding (optional)
  values: {
    formSubmit: 60,
    phoneClick: 50,
    whatsappClick: 45,
    emailClick: 35,
    calendarView: 10
  },

  currency: 'EUR'
};
