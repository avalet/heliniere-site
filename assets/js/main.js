/* ==========================================================================
   La Hélinière — Shared UI, FR/EN Language Switcher, Lightbox & Inquiry Form
   ========================================================================== */

(function () {
  'use strict';

  /* 1. Mobile Navigation Drawer */
  const navToggle = document.querySelector('[data-nav-toggle]');
  const navMenu = document.querySelector('[data-nav-menu]');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      navMenu.classList.toggle('is-open', !expanded);
    });
  }

  /* 2. Bilingual FR / EN Switcher */
  const LANG_KEY = 'heliniere_lang';

  function getInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang');
    if (paramLang === 'en' || paramLang === 'fr') return paramLang;
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'fr') return saved;
    return 'fr';
  }

  function applyLang(lang) {
    document.documentElement.lang = lang;
    localStorage.setItem(LANG_KEY, lang);

    // Toggle pressed state on language buttons
    document.querySelectorAll('[data-set-lang]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.setLang === lang));
    });

    // Update elements that carry inline data-fr / data-en text
    document.querySelectorAll('[data-fr][data-en]').forEach((el) => {
      const text = lang === 'en' ? el.dataset.en : el.dataset.fr;
      if (el.dataset.i18nHtml === 'true') {
        el.innerHTML = text;
      } else {
        el.textContent = text;
      }
    });

    // Update placeholders
    document.querySelectorAll('[data-fr-placeholder][data-en-placeholder]').forEach((el) => {
      el.placeholder = lang === 'en' ? el.dataset.enPlaceholder : el.dataset.frPlaceholder;
    });

    // Update page <title>
    const titleEl = document.querySelector('title[data-fr][data-en]');
    if (titleEl) {
      document.title = lang === 'en' ? titleEl.dataset.en : titleEl.dataset.fr;
    }
  }

  document.querySelectorAll('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => applyLang(btn.dataset.setLang));
  });

  applyLang(getInitialLang());

  /* 3. Photo Lightbox */
  const lightboxImages = document.querySelectorAll('[data-lightbox]');
  if (lightboxImages.length > 0) {
    const modal = document.createElement('div');
    modal.className = 'lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `
      <button class="lightbox__close" type="button" aria-label="Fermer">&times;</button>
      <img class="lightbox__img" src="" alt="">
      <div class="lightbox__caption"></div>
    `;
    document.body.appendChild(modal);

    const imgEl = modal.querySelector('.lightbox__img');
    const capEl = modal.querySelector('.lightbox__caption');
    const closeBtn = modal.querySelector('.lightbox__close');

    function closeLightbox() {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    lightboxImages.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const img = trigger.tagName === 'IMG' ? trigger : trigger.querySelector('img');
        if (!img) return;
        imgEl.src = img.src;
        imgEl.alt = img.alt || '';
        capEl.textContent = trigger.dataset.caption || img.alt || '';
        capEl.style.display = capEl.textContent ? 'block' : 'none';
        modal.classList.add('is-open');
        document.body.style.overflow = 'hidden';
      });
    });

    closeBtn.addEventListener('click', closeLightbox);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) closeLightbox();
    });
  }

  /* 4. Static Contact / Inquiry Form Handler */
  const contactForm = document.querySelector('[data-inquiry-form]');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      const action = contactForm.getAttribute('action') || '';
      const statusEl = contactForm.querySelector('[data-form-status]');
      const lang = document.documentElement.lang === 'en' ? 'en' : 'fr';

      // If user hasn't plugged in their Formspree / Web3Forms endpoint yet,
      // gracefully open a pre-filled email draft so inquiries never get lost!
      if (!action || action.includes('YOUR_FORM_ID')) {
        e.preventDefault();
        const fd = new FormData(contactForm);
        const name = fd.get('name') || '';
        const email = fd.get('email') || '';
        const phone = fd.get('phone') || '';
        const checkin = fd.get('checkin') || '';
        const checkout = fd.get('checkout') || '';
        const guests = fd.get('guests') || '';
        const message = fd.get('message') || '';

        const subject = encodeURIComponent(`Demande de séjour — La Hélinière (${name})`);
        const body = encodeURIComponent(
          `Bonjour,\n\nNom : ${name}\nEmail : ${email}\nTéléphone : ${phone}\nArrivée : ${checkin}\nDépart : ${checkout}\nVoyageurs : ${guests}\n\nMessage :\n${message}\n`
        );

        if (statusEl) {
          statusEl.className = 'form-status is-visible form-status--info';
          statusEl.textContent =
            lang === 'en'
              ? 'Opening your email app with your pre-filled inquiry to contact@heliniere.fr (you can also connect a Formspree endpoint in contact.html for direct web submission).'
              : 'Ouverture de votre messagerie avec votre demande pré-remplie vers contact@heliniere.fr (vous pourrez aussi connecter un identifiant Formspree dans contact.html pour un envoi direct).';
        }
        window.location.href = `mailto:contact@heliniere.fr?subject=${subject}&body=${body}`;
        return;
      }

      // Live Formspree / AJAX submit
      e.preventDefault();
      try {
        const res = await fetch(action, {
          method: 'POST',
          body: new FormData(contactForm),
          headers: { Accept: 'application/json' }
        });
        if (res.ok) {
          contactForm.reset();
          if (statusEl) {
            statusEl.className = 'form-status is-visible form-status--ok';
            statusEl.textContent =
              lang === 'en'
                ? 'Thank you! Your message has been sent. We will reply shortly.'
                : 'Merci ! Votre message a bien été envoyé. Nous vous répondrons rapidement.';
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
})();
