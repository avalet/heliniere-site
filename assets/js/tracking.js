/* ==========================================================================
   La Hélinière — Google Consent Mode v2 (EU/CNIL), gtag.js Loader,
   UTM / GCLID Attribution, Enhanced Conversions & Engagement Tracking
   ========================================================================== */

(function () {
  'use strict';

  const cfg = window.HELINIERE_ADS_CONFIG || {};
  const CONSENT_KEY = 'heliniere_consent_v1';
  const ATTR_KEY = 'heliniere_ad_attribution';
  const SESSION_PAGES_KEY = 'heliniere_session_pages';
  const SESSION_TIME_KEY = 'heliniere_session_active_sec';
  const SESSION_ONCE_PREFIX = 'heliniere_once_';

  const urlParams = new URLSearchParams(window.location.search);
  const debugMode = urlParams.get('debug_ads') === '1';
  const eventLog = [];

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

  let currentConsent = readConsent();

  // Always declare Consent Mode v2 defaults BEFORE loading gtag.js
  gtag('consent', 'default', {
    ad_storage: currentConsent && currentConsent.ads ? 'granted' : 'denied',
    ad_user_data: currentConsent && currentConsent.ads ? 'granted' : 'denied',
    ad_personalization: currentConsent && currentConsent.ads ? 'granted' : 'denied',
    analytics_storage: currentConsent && currentConsent.analytics ? 'granted' : 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });
  gtag('set', 'ads_data_redaction', true);
  gtag('set', 'url_passthrough', true);

  /* 2. Dynamically load Google Tag (gtag.js) when at least one ID is configured */
  const googleAdsId = (cfg.googleAdsId || '').trim();
  const ga4Id = (cfg.ga4Id || '').trim();
  const primaryId = googleAdsId || ga4Id;

  if (primaryId) {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`;
    document.head.appendChild(s);

    gtag('js', new Date());
    if (googleAdsId) {
      gtag('config', googleAdsId, {
        allow_enhanced_conversions: true
      });
    }
    if (ga4Id) {
      gtag('config', ga4Id, {
        anonymize_ip: true,
        ...(debugMode ? { debug_mode: true } : {})
      });
    }
  }

  /* 3. Capture & Persist Google Ads Attribution (gclid / wbraid / gbraid / UTM) */
  (function captureAttribution() {
    const keys = ['gclid', 'wbraid', 'gbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    const captured = {};
    let hasNew = false;

    keys.forEach((k) => {
      const val = urlParams.get(k);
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

  /* 4. Session Deduplication & Event Mapping Helpers */
  const GA4_EVENT_NAMES = {
    formSubmit: 'heliniere_form_submit',
    whatsappClick: 'heliniere_whatsapp_click',
    phoneClick: 'heliniere_phone_click',
    emailClick: 'heliniere_email_click',
    airbnbClick: 'heliniere_airbnb_click',
    calendarView: 'heliniere_calendar_view',
    engagedVisit: 'heliniere_engaged_visit',
    galleryExplore: 'heliniere_gallery_open',
    quoteCtaClick: 'heliniere_cta_click',
    scrollDeep: 'heliniere_scroll_75'
  };

  const LEAD_TYPES = new Set(['formSubmit', 'whatsappClick', 'phoneClick', 'emailClick', 'airbnbClick']);
  const PRIMARY_LEAD_TYPES = new Set(['formSubmit', 'whatsappClick', 'phoneClick']);
  const ONCE_PER_SESSION_TYPES = new Set(['calendarView', 'engagedVisit', 'galleryExplore']);

  function hasFiredInSession(key) {
    try {
      return sessionStorage.getItem(SESSION_ONCE_PREFIX + key) === '1';
    } catch (e) {
      return false;
    }
  }

  function markFiredInSession(key) {
    try {
      sessionStorage.setItem(SESSION_ONCE_PREFIX + key, '1');
    } catch (e) {}
  }

  function normalizePhoneForEnhancedConversions(rawPhone) {
    const cleaned = String(rawPhone || '').replace(/[^\d+]/g, '');
    if (!cleaned) return '';
    if (cleaned.startsWith('+')) return cleaned;
    if (cleaned.startsWith('00')) return '+' + cleaned.slice(2);
    if (cleaned.startsWith('0') && cleaned.length === 10) return '+33' + cleaned.slice(1);
    return cleaned;
  }

  /* 5. Conversion & Engagement Event Helper */
  function fireConversion(type, extraMeta) {
    if (ONCE_PER_SESSION_TYPES.has(type)) {
      if (hasFiredInSession(type)) return;
      markFiredInSession(type);
    }

    const meta = { ...(extraMeta || {}) };
    // Never forward PII to GA4 event parameters; only use for Google Ads Enhanced Conversions when consented
    const userEmail = (meta.userEmail || '').trim().toLowerCase();
    const userPhone = normalizePhoneForEnhancedConversions(meta.userPhone);
    delete meta.userEmail;
    delete meta.userPhone;

    const label = cfg.conversions && cfg.conversions[type];
    const value = (cfg.values && cfg.values[type]) || undefined;
    const currency = cfg.currency || 'EUR';
    const eventName = GA4_EVENT_NAMES[type] || `heliniere_${type}`;
    const eventCategory = LEAD_TYPES.has(type) ? 'booking_lead' : 'site_engagement';
    const isClickEvent = /Click$/i.test(type);

    eventLog.push({
      type,
      eventName,
      value,
      page: window.location.pathname,
      at: new Date().toISOString(),
      meta
    });

    if (debugMode && typeof console !== 'undefined') {
      console.info('[La Hélinière Ads]', eventName, { type, value, currency, label: label || '(GA4 only)', ...meta });
    }

    if (!primaryId) return;

    // Pass Enhanced Conversions user_data only when user granted ads consent
    if (googleAdsId && currentConsent && currentConsent.ads && (userEmail || userPhone)) {
      const userData = {};
      if (userEmail) userData.email = userEmail;
      if (userPhone) userData.phone_number = userPhone;
      gtag('set', 'user_data', userData);
    }

    // Push clean GA4 event (importable into Google Ads as Key Event)
    const ga4Payload = {
      event_category: eventCategory,
      value: value,
      currency: currency,
      ...(isClickEvent ? { transport_type: 'beacon' } : {}),
      ...(debugMode ? { debug_mode: true } : {}),
      ...meta
    };
    gtag('event', eventName, ga4Payload);

    // Also fire GA4's standard recommended `generate_lead` event for primary booking leads
    if (PRIMARY_LEAD_TYPES.has(type)) {
      gtag('event', 'generate_lead', {
        lead_source: type,
        value: value,
        currency: currency,
        ...(isClickEvent ? { transport_type: 'beacon' } : {}),
        ...(debugMode ? { debug_mode: true } : {})
      });
    }

    // Fire direct Google Ads conversion if googleAdsId + conversion label are configured
    if (googleAdsId && label && label.trim()) {
      gtag('event', 'conversion', {
        send_to: `${googleAdsId}/${label.trim()}`,
        value: value,
        currency: currency,
        ...(isClickEvent ? { transport_type: 'beacon' } : {})
      });
    }
  }

  window.heliniereTrackConversion = fireConversion;

  /* 6. Automatic Lead & CTA Click Tracking */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = (link.getAttribute('href') || '').trim();
    const lowerHref = href.toLowerCase();

    if (lowerHref.startsWith('tel:')) {
      fireConversion('phoneClick', { link_url: href });
    } else if (lowerHref.includes('whatsapp.com') || lowerHref.includes('wa.me')) {
      fireConversion('whatsappClick', { link_url: href });
    } else if (lowerHref.startsWith('mailto:')) {
      fireConversion('emailClick', { link_url: href });
    } else if (lowerHref.includes('airbnb.')) {
      fireConversion('airbnbClick', { link_url: href });
    } else if (
      link.classList.contains('btn') &&
      (lowerHref.includes('reserver.html') || lowerHref.includes('contact.html') || lowerHref === '#devis')
    ) {
      fireConversion('quoteCtaClick', {
        link_url: href,
        cta_text: (link.textContent || '').trim().slice(0, 60)
      });
    }
  });

  /* 7. Website Engagement Tracking (Calendar View, Active Time, Scroll Depth, Multi-Page) */
  const engagementCfg = cfg.engagement || {};
  const minActiveSeconds = Number(engagementCfg.minActiveSeconds) || 45;
  const minScrollPercent = Number(engagementCfg.minScrollPercent) || 50;
  const minPagesViewed = Number(engagementCfg.minPagesViewed) || 2;
  const minMultiPageSeconds = Number(engagementCfg.minMultiPageSeconds) || 15;

  function getVisitedPages() {
    try {
      const raw = sessionStorage.getItem(SESSION_PAGES_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function recordCurrentPage() {
    const path = window.location.pathname || '/';
    const pages = getVisitedPages();
    if (!pages.includes(path)) {
      pages.push(path);
      try {
        sessionStorage.setItem(SESSION_PAGES_KEY, JSON.stringify(pages));
      } catch (e) {}
    }
    return pages.length;
  }

  function readActiveSeconds() {
    try {
      const n = Number(sessionStorage.getItem(SESSION_TIME_KEY));
      return Number.isFinite(n) && n >= 0 ? n : 0;
    } catch (e) {
      return 0;
    }
  }

  function saveActiveSeconds(sec) {
    try {
      sessionStorage.setItem(SESSION_TIME_KEY, String(sec));
    } catch (e) {}
  }

  let activeSeconds = readActiveSeconds();
  let maxScrollPct = 0;
  let scroll75FiredOnPage = false;
  const pagesViewedCount = recordCurrentPage();

  function computeScrollPercent() {
    const doc = document.documentElement;
    const scrollTop = window.scrollY || window.pageYOffset || 0;
    const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
    return Math.min(100, Math.round((scrollTop / scrollable) * 100));
  }

  function checkEngagementTriggers() {
    if (!scroll75FiredOnPage && maxScrollPct >= 75) {
      scroll75FiredOnPage = true;
      fireConversion('scrollDeep', {
        page_path: window.location.pathname,
        scroll_percent: 75
      });
    }

    if (!hasFiredInSession('engagedVisit')) {
      const qualifiesByDepthAndTime = activeSeconds >= minActiveSeconds && maxScrollPct >= minScrollPercent;
      const qualifiesByMultiPage = pagesViewedCount >= minPagesViewed && activeSeconds >= minMultiPageSeconds;
      if (qualifiesByDepthAndTime || qualifiesByMultiPage) {
        fireConversion('engagedVisit', {
          active_seconds: activeSeconds,
          max_scroll_percent: maxScrollPct,
          pages_viewed: pagesViewedCount,
          trigger_reason: qualifiesByDepthAndTime ? 'time_and_scroll' : 'multi_page'
        });
      }
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      const pct = computeScrollPercent();
      if (pct > maxScrollPct) {
        maxScrollPct = pct;
        checkEngagementTriggers();
      }
    },
    { passive: true }
  );

  // Increment foreground active time once per second (stops counting when tab is hidden)
  window.setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    activeSeconds += 1;
    if (activeSeconds % 5 === 0) saveActiveSeconds(activeSeconds);
    checkEngagementTriggers();
  }, 1000);

  window.addEventListener('pagehide', () => {
    saveActiveSeconds(activeSeconds);
  });

  // Track Availability Calendar page views once DOM is ready
  document.addEventListener('DOMContentLoaded', () => {
    if (/\/reserver(\.html)?$/i.test(window.location.pathname)) {
      fireConversion('calendarView', { page_path: window.location.pathname });
    }
  });

  /* 8. Diagnostic Helper for Verification (run heliniereTrackingStatus() in DevTools Console) */
  window.heliniereTrackingStatus = function () {
    return {
      configured: Boolean(primaryId),
      googleAdsId: googleAdsId || '(not set)',
      ga4Id: ga4Id || '(not set)',
      formspreeConfigured: Boolean((cfg.formspreeEndpoint || '').trim()),
      consent: currentConsent || '(not yet chosen — defaults denied)',
      attribution: getAttribution(),
      pagesViewedInSession: getVisitedPages(),
      activeSecondsInSession: activeSeconds,
      maxScrollPercentOnPage: maxScrollPct,
      eventsFiredThisPage: eventLog
    };
  };

  /* 9. Unobtrusive CNIL / GDPR Bilingual Cookie Consent Banner */
  function applyConsentUpdate(adsGranted, analyticsGranted) {
    currentConsent = { ads: adsGranted, analytics: analyticsGranted };
    saveConsent(currentConsent);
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
    if (!currentConsent && primaryId) {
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
