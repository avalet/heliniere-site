(() => {
  'use strict';

  const GAMES = [
    {
      title: 'Dublin FPS',
      image: './assets/dublinfps.webp',
      alt: 'Dublin FPS — Tactical operator beneath the Barrow Street skybridge in Dublin 4',
    },
    {
      title: 'Dublin 3D',
      image: './assets/dublin3d.webp',
      alt: 'Dublin 3D — Aviator Santa and giant T-Rex on snowy O’Connell Street in Dublin',
    },
    {
      title: 'Domaine',
      image: './assets/domaine.webp',
      alt: 'Domaine — French Renaissance limestone château with moat and formal boxwood gardens',
    },
  ];

  // Build a 15-panel 3D cylinder (our 3 games repeated 5x around 360° -> exact 24° per slot)
  // matching the exact 3D cylinder perspective & flanking proportions of 3d-carousel-scroll.webflow.io.
  const REPEATS = 5;
  const TOTAL_SLOTS = GAMES.length * REPEATS; // 15
  const ROTATE_AMOUNT = 360 / TOTAL_SLOTS; // 24deg

  const componentEl = document.querySelector('[carousel="component"]');
  const wrapEl = componentEl.querySelector('[carousel="wrap"]');
  const listEl = document.getElementById('carousel-list');
  const panelEls = Array.from(componentEl.querySelectorAll('[carousel="panel"]'));
  const prevBtn = componentEl.querySelector('[carousel="prev"]');
  const nextBtn = componentEl.querySelector('[carousel="next"]');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Populate 3D cylinder cards
  const itemEls = [];
  const shadeEls = [];
  for (let i = 0; i < TOTAL_SLOTS; i++) {
    const game = GAMES[i % GAMES.length];
    const item = document.createElement('div');
    item.className = 'carousel_item';
    item.setAttribute('role', 'listitem');
    item.innerHTML = `
      <img class="carousel_img" src="${game.image}" alt="${game.alt}" decoding="async" draggable="false" />
      <div class="carousel_shade" aria-hidden="true"></div>
      <div class="carousel_ratio"></div>
    `;
    listEl.appendChild(item);
    itemEls.push(item);
    shadeEls.push(item.querySelector('.carousel_shade'));
  }

  // Exact cylinder radius math from 3d-carousel-scroll.webflow.io
  const zTranslate = 2 * Math.tan((ROTATE_AMOUNT / 2) * (Math.PI / 180));
  const negTranslate = `calc(var(--3d-carousel-item-width) / -${zTranslate} - var(--3d-carousel-gap))`;
  const posTranslate = `calc(var(--3d-carousel-item-width) / ${zTranslate} + var(--3d-carousel-gap))`;

  wrapEl.style.setProperty('--3d-carousel-z', negTranslate);
  wrapEl.style.perspective = posTranslate;

  itemEls.forEach((item, index) => {
    item.style.transform = `rotateY(${ROTATE_AMOUNT * index}deg) translateZ(${posTranslate})`;
  });

  // Reveal cylinder cleanly
  requestAnimationFrame(() => {
    wrapEl.classList.add('is-ready');
  });

  // Scroll-scrubbed 3D rotation + active panel tracking
  let activeIndex = 0;
  let currentRotate = 0;
  let targetRotate = 0;
  let isAnimatingScroll = false;

  function updateArrows(idx) {
    activeIndex = idx;
    prevBtn.classList.toggle('is-disabled', activeIndex <= 0);
    nextBtn.classList.toggle('is-disabled', activeIndex >= panelEls.length - 1);
    prevBtn.disabled = activeIndex <= 0;
    nextBtn.disabled = activeIndex >= panelEls.length - 1;
  }

  function getScrollProgress() {
    const maxScroll = Math.max(1, componentEl.offsetHeight - window.innerHeight);
    return Math.min(1, Math.max(0, window.scrollY / maxScroll));
  }

  function updateDepthShading(rotateDeg) {
    // Subtly darken side and rear cylinder faces via GPU-safe overlay opacity
    for (let i = 0; i < TOTAL_SLOTS; i++) {
      const worldAngleRad = ((ROTATE_AMOUNT * i + rotateDeg) * Math.PI) / 180;
      const facing = Math.cos(worldAngleRad); // 1 = front dead-center, -1 = far back
      const shadeOpacity = 0.14 + (1 - Math.max(0, (facing + 1) * 0.5)) * 0.64;
      shadeEls[i].style.opacity = shadeOpacity.toFixed(3);
    }
  }

  function scrollToPanel(index) {
    const clamped = Math.min(panelEls.length - 1, Math.max(0, index));
    if (isAnimatingScroll) return;
    updateArrows(clamped);

    const targetTop = panelEls[clamped].offsetTop;
    if (reducedMotion) {
      window.scrollTo(0, targetTop);
      return;
    }

    isAnimatingScroll = true;
    const startY = window.scrollY;
    const delta = targetTop - startY;
    const duration = 620;
    const startTime = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      // Cubic ease-in-out
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      window.scrollTo(0, startY + delta * eased);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        isAnimatingScroll = false;
      }
    }

    requestAnimationFrame(step);
  }

  prevBtn.addEventListener('click', () => {
    if (activeIndex > 0) scrollToPanel(activeIndex - 1);
  });

  nextBtn.addEventListener('click', () => {
    if (activeIndex < panelEls.length - 1) scrollToPanel(activeIndex + 1);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      if (activeIndex < panelEls.length - 1) {
        e.preventDefault();
        scrollToPanel(activeIndex + 1);
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      if (activeIndex > 0) {
        e.preventDefault();
        scrollToPanel(activeIndex - 1);
      }
    }
  });

  function syncFromScroll() {
    const progress = getScrollProgress();
    targetRotate = -progress * ROTATE_AMOUNT * (panelEls.length - 1);

    const closestIdx = Math.round(progress * (panelEls.length - 1));
    if (closestIdx !== activeIndex && !isAnimatingScroll) {
      updateArrows(closestIdx);
    }
  }

  window.addEventListener('scroll', syncFromScroll, { passive: true });
  window.addEventListener('resize', syncFromScroll, { passive: true });

  function tick() {
    if (reducedMotion) {
      currentRotate = targetRotate;
    } else {
      currentRotate += (targetRotate - currentRotate) * 0.14;
      if (Math.abs(targetRotate - currentRotate) < 0.005) {
        currentRotate = targetRotate;
      }
    }

    wrapEl.style.setProperty('--3d-carousel-rotate', `${currentRotate.toFixed(3)}deg`);
    updateDepthShading(currentRotate);
    requestAnimationFrame(tick);
  }

  // Initialize
  updateArrows(0);
  syncFromScroll();
  currentRotate = targetRotate;
  wrapEl.style.setProperty('--3d-carousel-rotate', `${currentRotate.toFixed(3)}deg`);
  updateDepthShading(currentRotate);
  requestAnimationFrame(tick);
})();
