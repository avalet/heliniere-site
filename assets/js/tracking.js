/* ==========================================================================
   La Hélinière — Google Consent Mode v2 (EU/CNIL), gtag.js Loader,
   UTM / GCLID Attribution & Automatic Google Ads Conversion Tracking
   ========================================================================== */

(function () {
  'use strict';

  const cfg = window.HELINIERE_ADS_CONFIG || {};
  const CONSENT_KEY = 'heliniere_consent_v1';
  const ATTR_KEY = 'heliniere_ad_attribution';

  /* 1. Initialize Google dataLayer & Consent Mode v2 Defaults (EEA / France safe) */
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  function readConsent() {
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveConsent(state) {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ ...state, updatedAt: new Date().toISOString() }));
    } catch (e) {}
  }

  const savedConsent = readConsent();

  // Always declare Consent Mode v2 defaults BEFORE loading gtag.js
  gtag('consent', 'default', {
    ad_storage: savedConsent && savedConsent.ads ? 'granted' : 'denied',
    ad_user_data: savedConsent && savedConsent.ads ? 'granted' : 'denied',
    ad_personalization: savedConsent && savedConsent.ads ? 'granted' : 'denied',
    analytics_storage: savedConsent && savedConsent.analytics ? 'granted' : 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });
  gtag('set', 'ads_data_redaction', true);
  gtag('set', 'url_passthrough', true);

  /* 2. Dynamically load Google Tag (gtag.js) when at least one ID is configured */
  const primaryId = (cfg.googleAdsId || '').trim() || (cfg.ga4Id || '').trim();
  if (primaryId) {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`;
    document.head.appendChild(s);

    gtag('js', new Date());
    if (cfg.googleAdsId) {
      gtag('config', cfg.googleAdsId.trim(), { allow_enhanced_conversions: true });
    }
    if (cfg.ga4Id) {
      gtag('config', cfg.ga4Id.trim(), { anonymize_ip: true });
    }
  }

  /* 3. Capture & Persist Google Ads Attribution (gclid / wbraid / gbraid / UTM) */
  (function captureAttribution() {
    const params = new URLSearchParams(window.location.search);
    const keys = ['gclid', 'wbraid', 'gbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    const captured = {};
    let hasNew = false;

    keys.forEach((k) => {
      const val = params.get(k);
      if (val) {
        captured[k] = val;
        hasNew = true;
      }
    });

    if (hasNew) {
      captured.landing_page = window.location.pathname;
      captured.captured_at = new Date().toISOString();
      try {
        sessionStorage.setItem(ATTR_KEY, JSON.stringify(captured));
      } catch (e) {}
    }
  })();

  function getAttribution() {
    try {
      const raw = sessionStorage.getItem(ATTR_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  // Expose attribution helper so inquiry forms include campaign/keyword source
  window.heliniereGetAttribution = getAttribution;

  // Auto-populate hidden attribution inputs inside any inquiry form
  document.addEventListener('DOMContentLoaded', () => {
    const attr = getAttribution();
    if (!Object.keys(attr).length) return;
    document.querySelectorAll('[data-inquiry-form]').forEach((form) => {
      const summary = Object.entries(attr)
        .filter(([k]) => k !== 'captured_at')
        .map(([k, v]) => `${k}=${v}`)
        .join(' | ');
      if (!summary) return;
      let input = form.querySelector('input[name="ad_attribution"]');
      if (!input) {
        input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'ad_attribution';
        form.appendChild(input);
      }
      input.value = summary;
    });
  });

  /* 4. Conversion Event Helper */
  function fireConversion(type, extraMeta) {
    const label = cfg.conversions && cfg.conversions[type];
    const value = (cfg.values && cfg.values[type]) || undefined;
    const currency = cfg.currency || 'EUR';

    // Always push GA4 / semantic event
    if (primaryId) {
      gtag('event', `heliniere_${type}`, {
        event_category: 'booking_lead',
        value: value,
        currency: currency,
        ...(extraMeta || {})
      });
    }

    // Fire Google Ads conversion if googleAdsId + conversion label are configured
    if (cfg.googleAdsId && label) {
      gtag('event', 'conversion', {
        send_to: `${cfg.googleAdsId.trim()}/${label.trim()}`,
        value: value,
        currency: currency
      });
    }
  }

  window.heliniereTrackConversion = fireConversion;

  /* 5. Automatic Lead Tracking (Phone, WhatsApp, Email, Calendar) */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';

    if (href.startsWith('tel:')) {
      fireConversion('phoneClick', { link_url: href });
    } else if (href.includes('whatsapp.com') || href.includes('wa.me')) {
      fireConversion('whatsappClick', { link_url: href });
    } else if (href.startsWith('mailto:')) {
      fireConversion('emailClick', { link_url: href });
    }
  });

  // Track Availability Calendar page views
  if (/reserver\.html$/i.test(window.location.pathname)) {
    fireConversion('calendarView', { page_path: window.location.pathname });
  }

  /* 6. Unobtrusive CNIL / GDPR Bilingual Cookie Consent Banner */
  function applyConsentUpdate(adsGranted, analyticsGranted) {
    saveConsent({ ads: adsGranted, analytics: analyticsGranted });
    gtag('consent', 'update', {
      ad_storage: adsGranted ? 'granted' : 'denied',
      ad_user_data: adsGranted ? 'granted' : 'denied',
      ad_personalization: adsGranted ? 'granted' : 'denied',
      analytics_storage: analyticsGranted ? 'granted' : 'denied'
    });
  }

  function buildConsentBanner() {
    if (document.getElementById('cookie-consent-banner')) return;

    const isSubdir = window.location.pathname.includes('/articles/');
    const privacyHref = isSubdir ? '../confidentialite.html' : 'confidentialite.html';
    const isEn = document.documentElement.lang === 'en';

    const banner = document.createElement('aside');
    banner.id = 'cookie-consent-banner';
    banner.className = 'consent-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-live', 'polite');
    banner.setAttribute('aria-label', isEn ? 'Cookie preferences' : 'Gestion des cookies');

    banner.innerHTML = `
      <div class="consent-banner__body">
        <strong class="consent-banner__title" data-fr="Respect de votre vie privée" data-en="Your privacy matters">${isEn ? 'Your privacy matters' : 'Respect de votre vie privée'}</strong>
        <p class="consent-banner__text"
           data-fr="Nous utilisons des cookies de mesure d'audience et de publicité (Google Ads) uniquement avec votre accord pour améliorer le site et mesurer nos campagnes. <a href='${privacyHref}'>Politique de confidentialité</a>."
           data-en="We only use analytics and advertising cookies (Google Ads) with your consent to improve the site and measure bookings. <a href='${privacyHref}'>Privacy Policy</a>.">
          ${
            isEn
              ? `We only use analytics and advertising cookies (Google Ads) with your consent to improve the site and measure bookings. <a href="${privacyHref}">Privacy Policy</a>.`
              : `Nous utilisons des cookies de mesure d'audience et de publicité (Google Ads) uniquement avec votre accord pour améliorer le site et mesurer nos campagnes. <a href="${privacyHref}">Politique de confidentialité</a>.`
          }
        </p>
      </div>
      <div class="consent-banner__actions">
        <button type="button" class="btn btn--outline btn--sm" data-consent-action="refuse" data-fr="Tout refuser" data-en="Decline all">${isEn ? 'Decline all' : 'Tout refuser'}</button>
        <button type="button" class="btn btn--primary btn--sm" data-consent-action="accept" data-fr="Tout accepter" data-en="Accept all">${isEn ? 'Accept all' : 'Tout accepter'}</button>
      </div>
    `;

    document.body.appendChild(banner);

    banner.querySelector('[data-consent-action="accept"]').addEventListener('click', () => {
      applyConsentUpdate(true, true);
      banner.remove();
    });

    banner.querySelector('[data-consent-action="refuse"]').addEventListener('click', () => {
      applyConsentUpdate(false, false);
      banner.remove();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Only show banner automatically when tracking IDs are configured or user opens preferences
    if (!savedConsent && primaryId) {
      buildConsentBanner();
    }

    // Allow reopening cookie settings anytime from footer links
    document.querySelectorAll('[data-open-consent]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        buildConsentBanner();
      });
    });
  });
})();
