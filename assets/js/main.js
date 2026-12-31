/* ==========================================================================
   La Hélinière — Agency UX, Subtle Scroll Animations, Multi-Photo Lightbox,
   Space Filters, FR/EN Switcher, GPS Copy & Smart Date Inquiry Form
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-ready');

  /* 1. Scroll Progress Bar, Adaptive Header, Subtle Hero Parallax & Back-to-Top */
  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  document.body.prepend(progressBar);

  const backTopBtn = document.createElement('button');
  backTopBtn.className = 'back-top';
  backTopBtn.type = 'button';
  backTopBtn.setAttribute('aria-label', 'Haut de page / Back to top');
  backTopBtn.innerHTML = '↑';
  document.body.appendChild(backTopBtn);
  backTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  const header = document.querySelector('.site-header');
  const heroBg = document.querySelector('.hero__bg');
  let ticking = false;

  function onScrollFrame() {
    const scrollY = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));

    progressBar.style.transform = `scaleX(${ratio})`;

    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 36);
    }

    backTopBtn.classList.toggle('is-visible', scrollY > 520);

    // Subtle GPU-only hero parallax on desktop
    if (heroBg && !prefersReducedMotion && window.innerWidth > 900 && scrollY < 900) {
      heroBg.style.transform = `translate3d(0, ${(scrollY * 0.16).toFixed(1)}px, 0) scale(1.03)`;
    }

    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(onScrollFrame);
        ticking = true;
      }
    },
    { passive: true }
  );
  onScrollFrame();

  /* 2. Staggered Scroll Reveals (IntersectionObserver) */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length > 0) {
    // Auto-assign gentle horizontal stagger inside grids
    document.querySelectorAll('[data-stagger]').forEach((group) => {
      const children = group.querySelectorAll('[data-reveal]');
      children.forEach((child, idx) => {
        child.style.setProperty('--reveal-delay', `${Math.min(idx * 75, 360)}ms`);
      });
    });

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
      );
      revealEls.forEach((el) => io.observe(el));
    }
  }

  /* 3. Mobile Navigation Drawer */
  const navToggle = document.querySelector('[data-nav-toggle]');
  const navMenu = document.querySelector('[data-nav-menu]');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      navMenu.classList.toggle('is-open', !expanded);
    });
  }

  /* 4. Bilingual FR / EN Switcher with Subtle Crossfade */
  const LANG_KEY = 'heliniere_lang';

  function getInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang');
    if (paramLang === 'en' || paramLang === 'fr') return paramLang;
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'fr') return saved;
    return 'fr';
  }

  function applyLang(lang, animate) {
    const doUpdate = () => {
      document.documentElement.lang = lang;
      localStorage.setItem(LANG_KEY, lang);

      document.querySelectorAll('[data-set-lang]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.setLang === lang));
      });

      document.querySelectorAll('[data-fr][data-en]').forEach((el) => {
        const text = lang === 'en' ? el.dataset.en : el.dataset.fr;
        if (el.dataset.i18nHtml === 'true' || /<\/?(strong|em|a|br|span)\b/i.test(text)) {
          el.innerHTML = text;
        } else {
          el.textContent = text;
        }
      });

      document.querySelectorAll('[data-fr-placeholder][data-en-placeholder]').forEach((el) => {
        el.placeholder = lang === 'en' ? el.dataset.enPlaceholder : el.dataset.frPlaceholder;
      });

      const titleEl = document.querySelector('title[data-fr][data-en]');
      if (titleEl) {
        document.title = lang === 'en' ? titleEl.dataset.en : titleEl.dataset.fr;
      }

      // Refresh live nights badge if visible
      updateNightsBadge();
    };

    if (animate && !prefersReducedMotion) {
      document.body.classList.add('is-lang-switching');
      setTimeout(() => {
        doUpdate();
        document.body.classList.remove('is-lang-switching');
      }, 130);
    } else {
      doUpdate();
    }
  }

  document.querySelectorAll('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.setLang !== document.documentElement.lang) {
        applyLang(btn.dataset.setLang, true);
      }
    });
  });

  /* 5. Category Filter Pills & Live Guide Search (espaces.html & infos.html) */
  const filterPills = document.querySelectorAll('[data-filter]');
  const filterCards = document.querySelectorAll('[data-category]');
  const guideSearchInput = document.querySelector('[data-guide-search]');
  const guideEmptyEl = document.querySelector('[data-guide-empty]');

  if ((filterPills.length > 0 || guideSearchInput) && filterCards.length > 0) {
    let activeCategory = 'all';

    function normalizeText(str) {
      return (str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    }

    function applyCardFilters() {
      const q = guideSearchInput ? normalizeText(guideSearchInput.value.trim()) : '';
      let visibleCount = 0;

      filterCards.forEach((card) => {
        const catMatch = activeCategory === 'all' || card.dataset.category === activeCategory;
        const textPool = normalizeText(card.textContent + ' ' + (card.dataset.keywords || ''));
        const qMatch = !q || textPool.includes(q);
        const match = catMatch && qMatch;
        card.classList.toggle('is-hidden', !match);
        if (match) {
          card.classList.add('is-revealed');
          visibleCount += 1;
        }
      });

      if (guideEmptyEl) {
        guideEmptyEl.classList.toggle('is-visible', visibleCount === 0);
      }
    }

    filterPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        activeCategory = pill.dataset.filter;
        filterPills.forEach((p) => {
          p.classList.toggle('is-active', p === pill);
          p.setAttribute('aria-pressed', String(p === pill));
        });
        applyCardFilters();
      });
    });

    if (guideSearchInput) {
      guideSearchInput.addEventListener('input', applyCardFilters);
    }
  }

  /* 6. Upgraded Multi-Photo Lightbox with Prev / Next & Keyboard Arrows */
  const lightboxTriggers = Array.from(document.querySelectorAll('[data-lightbox]'));
  if (lightboxTriggers.length > 0) {
    const modal = document.createElement('div');
    modal.className = 'lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Galerie photo');
    modal.innerHTML = `
      <button class="lightbox__btn lightbox__close" type="button" aria-label="Fermer">&times;</button>
      <button class="lightbox__btn lightbox__prev" type="button" aria-label="Image précédente">&#8249;</button>
      <img class="lightbox__img" alt="">
      <button class="lightbox__btn lightbox__next" type="button" aria-label="Image suivante">&#8250;</button>
      <div class="lightbox__meta">
        <span class="lightbox__count"></span>
        <span class="lightbox__caption"></span>
      </div>
    `;
    document.body.appendChild(modal);

    const imgEl = modal.querySelector('.lightbox__img');
    const capEl = modal.querySelector('.lightbox__caption');
    const countEl = modal.querySelector('.lightbox__count');
    const closeBtn = modal.querySelector('.lightbox__close');
    const prevBtn = modal.querySelector('.lightbox__prev');
    const nextBtn = modal.querySelector('.lightbox__next');

    let activeItems = [];
    let currentIndex = 0;

    function renderSlide(index) {
      if (!activeItems.length) return;
      currentIndex = (index + activeItems.length) % activeItems.length;
      const trigger = activeItems[currentIndex];
      const img = trigger.tagName === 'IMG' ? trigger : trigger.querySelector('img');
      if (!img) return;
      const lang = document.documentElement.lang === 'en' ? 'en' : 'fr';
      const caption =
        (lang === 'en' && trigger.dataset.captionEn) ||
        trigger.dataset.caption ||
        img.alt ||
        '';

      imgEl.src = img.src;
      imgEl.alt = img.alt || '';
      capEl.textContent = caption;
      countEl.textContent = `${currentIndex + 1} / ${activeItems.length}`;
      prevBtn.style.display = activeItems.length > 1 ? 'inline-flex' : 'none';
      nextBtn.style.display = activeItems.length > 1 ? 'inline-flex' : 'none';
    }

    function openLightbox(clickedTrigger) {
      activeItems = lightboxTriggers.filter((el) => {
        const card = el.closest('.filter-card');
        return !card || !card.classList.contains('is-hidden');
      });
      const idx = Math.max(0, activeItems.indexOf(clickedTrigger));
      renderSlide(idx);
      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      if (typeof window.heliniereTrackConversion === 'function') {
        window.heliniereTrackConversion('galleryExplore', {
          page_path: window.location.pathname,
          slide_count: activeItems.length
        });
      }
    }

    function closeLightbox() {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    lightboxTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => openLightbox(trigger));
    });

    prevBtn.addEventListener('click', () => renderSlide(currentIndex - 1));
    nextBtn.addEventListener('click', () => renderSlide(currentIndex + 1));
    closeBtn.addEventListener('click', closeLightbox);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') renderSlide(currentIndex - 1);
      if (e.key === 'ArrowRight') renderSlide(currentIndex + 1);
    });
  }

  /* 7. Copy GPS Coordinates Pill (infos.html) */
  document.querySelectorAll('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copyText;
      const lang = document.documentElement.lang === 'en' ? 'en' : 'fr';
      try {
        await navigator.clipboard.writeText(text);
        const origFr = btn.dataset.fr;
        const origEn = btn.dataset.en;
        btn.classList.add('is-copied');
        btn.textContent = lang === 'en' ? 'Copied ✓' : 'Copié ✓';
        setTimeout(() => {
          btn.classList.remove('is-copied');
          btn.textContent = document.documentElement.lang === 'en' ? origEn : origFr;
        }, 2000);
      } catch (err) {
        // Fallback silent
      }
    });
  });

  /* 8. Smart Date Night Counter & Static Contact Form Handler */
  const checkinInput = document.getElementById('checkin');
  const checkoutInput = document.getElementById('checkout');
  const nightsBadge = document.querySelector('[data-nights-badge]');

  function updateNightsBadge() {
    if (!checkinInput || !checkoutInput || !nightsBadge) return;
    const d1 = checkinInput.value ? new Date(checkinInput.value) : null;
    const d2 = checkoutInput.value ? new Date(checkoutInput.value) : null;
    if (d1 && d2 && d2 > d1) {
      const nights = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
      const lang = document.documentElement.lang === 'en' ? 'en' : 'fr';
      nightsBadge.textContent =
        lang === 'en'
          ? `${nights} night${nights > 1 ? 's' : ''} selected`
          : `${nights} nuit${nights > 1 ? 's' : ''} sélectionnée${nights > 1 ? 's' : ''}`;
      nightsBadge.classList.add('is-visible');
    } else {
      nightsBadge.classList.remove('is-visible');
    }
  }

  if (checkinInput && checkoutInput) {
    const today = new Date().toISOString().split('T')[0];
    checkinInput.min = today;
    checkinInput.addEventListener('change', () => {
      if (checkinInput.value) {
        const next = new Date(checkinInput.value);
        next.setDate(next.getDate() + 1);
        const minOut = next.toISOString().split('T')[0];
        checkoutInput.min = minOut;
        if (checkoutInput.value && checkoutInput.value <= checkinInput.value) {
          checkoutInput.value = minOut;
        }
      }
      updateNightsBadge();
    });
    checkoutInput.addEventListener('change', updateNightsBadge);
  }

  const contactForm = document.querySelector('[data-inquiry-form]');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      const cfg = window.HELINIERE_ADS_CONFIG || {};
      const configuredEndpoint = (cfg.formspreeEndpoint || '').trim();
      const action = configuredEndpoint || contactForm.getAttribute('action') || '';
      const statusEl = contactForm.querySelector('[data-form-status]');
      const lang = document.documentElement.lang === 'en' ? 'en' : 'fr';

      const fd = new FormData(contactForm);
      const guests = fd.get('guests') || '';
      const checkin = fd.get('checkin') || '';
      const checkout = fd.get('checkout') || '';
      const attr = typeof window.heliniereGetAttribution === 'function' ? window.heliniereGetAttribution() : {};
      const attrSummary = Object.entries(attr)
        .filter(([k]) => k !== 'captured_at')
        .map(([k, v]) => `${k}=${v}`)
        .join(' | ');

      if (!action || action.includes('YOUR_FORM_ID')) {
        e.preventDefault();
        const name = fd.get('name') || '';
        const email = fd.get('email') || '';
        const phone = fd.get('phone') || '';
        const message = fd.get('message') || '';

        if (typeof window.heliniereTrackConversion === 'function') {
          window.heliniereTrackConversion('formSubmit', {
            method: 'mailto',
            guests,
            checkin,
            checkout,
            userEmail: email,
            userPhone: phone
          });
        }

        const subject = encodeURIComponent(`Demande de séjour — La Hélinière (${name})`);
        const sourceLine = attrSummary ? `\nSource : ${attrSummary}` : '';
        const body = encodeURIComponent(
          `Bonjour,\n\nNom : ${name}\nEmail : ${email}\nTéléphone : ${phone}\nArrivée : ${checkin}\nDépart : ${checkout}\nVoyageurs : ${guests}${sourceLine}\n\nMessage :\n${message}\n`
        );

        if (statusEl) {
          statusEl.className = 'form-status is-visible form-status--info';
          statusEl.textContent =
            lang === 'en'
              ? 'Opening your email app with your pre-filled inquiry to contact@heliniere.fr (or paste a free Formspree URL in assets/js/ads-config.js for instant on-page submission).'
              : 'Ouverture de votre messagerie avec votre demande pré-remplie vers contact@heliniere.fr (ou ajoutez un lien Formspree gratuit dans assets/js/ads-config.js pour un envoi direct sur la page).';
        }
        window.location.href = `mailto:contact@heliniere.fr?subject=${subject}&body=${body}`;
        return;
      }

      e.preventDefault();
      if (attrSummary && !fd.get('ad_attribution')) {
        fd.append('ad_attribution', attrSummary);
      }
      try {
        const res = await fetch(action, {
          method: 'POST',
          body: fd,
          headers: { Accept: 'application/json' }
        });
        if (res.ok) {
          if (typeof window.heliniereTrackConversion === 'function') {
            window.heliniereTrackConversion('formSubmit', {
              method: 'formspree',
              guests,
              checkin,
              checkout,
              userEmail: fd.get('email') || '',
              userPhone: fd.get('phone') || ''
            });
          }
          contactForm.reset();
          updateNightsBadge();
          if (statusEl) {
            statusEl.className = 'form-status is-visible form-status--ok';
            statusEl.textContent =
              lang === 'en'
                ? 'Thank you! Your booking inquiry has been sent. We will reply shortly.'
                : 'Merci ! Votre demande de séjour a bien été envoyée. Nous vous répondrons très rapidement.';
          }
        } else {
          throw new Error('Submission failed');
        }
      } catch (err) {
        if (statusEl) {
          statusEl.className = 'form-status is-visible form-status--info';
          statusEl.textContent =
            lang === 'en'
              ? 'Could not send automatically. Please email contact@heliniere.fr or call 06 08 04 41 33.'
              : 'Envoi automatique impossible. Merci d’écrire à contact@heliniere.fr ou d’appeler le 06 08 04 41 33.';
        }
      }
    });
  }

  // Initialize language on load
  applyLang(getInitialLang(), false);
})();
