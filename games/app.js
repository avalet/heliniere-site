(() => {
  'use strict';

  const GAMES = [
    {
      id: 'dublinfps',
      title: 'Dublin FPS',
      handle: '/dublinfps',
      tag: 'Tactical 3D FPS',
      subtitle: 'Tactical 3D street combat across rain-slicked Dublin 4.',
      cta: 'Play Dublin FPS',
      href: '/dublinfps/',
      image: './assets/dublinfps.webp',
      alt: 'Dublin FPS — Tactical operator beneath the Barrow Street glass skybridge in Dublin 4',
    },
    {
      id: 'dublin3d',
      title: 'Dublin 3D',
      handle: '/dublin3d',
      tag: 'Vice ’86 Open World',
      subtitle: 'Santa, a giant T-Rex & open-world Vice ’86 Dublin.',
      cta: 'Play Dublin 3D',
      href: '/Dublin3D/',
      image: './assets/dublin3d.webp',
      alt: 'Dublin 3D — Aviator Santa and a giant T-Rex on snowy O’Connell Street under a Vice sunset',
    },
    {
      id: 'domaine',
      title: 'Domaine',
      handle: '/domaine',
      tag: 'Châteaux & Jardins',
      subtitle: 'Build and stroll through French châteaux & formal gardens.',
      cta: 'Play Domaine',
      href: '/domaine/',
      image: './assets/domaine.webp',
      alt: 'Domaine — French Renaissance limestone château with moat and geometric boxwood gardens at golden hour',
    },
  ];

  // We render 5 curved arc slots wrapping the 3 games around a virtual ring,
  // while keeping only the 3 unique games visible at rest (outer wing slots appear
  // seamlessly during drag/rotation so cards arc cleanly in and out without popping!).
  const SLOT_COUNT = 5;
  const HALF_SPAN = Math.floor(SLOT_COUNT / 2); // 2

  const track = document.getElementById('carousel-track');
  const stageEl = document.getElementById('carousel-stage');
  const subtitleEl = document.getElementById('hero-subtitle');
  const ctaEl = document.getElementById('hero-cta');
  const ctaLabelEl = document.getElementById('hero-cta-label');
  const pagerEl = document.getElementById('pager');
  const prevBtn = document.getElementById('btn-prev');
  const nextBtn = document.getElementById('btn-next');
  const backdropImage = document.getElementById('backdrop-image');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Start centered on Dublin 3D (index 1) so Dublin FPS sits left and Domaine sits right
  let targetPos = 1;
  let currentPos = 1;
  let velocity = 0;
  let activeGameIdx = 1;

  // Drag / pointer state
  let isPointerDown = false;
  let pointerStartX = 0;
  let pointerLastX = 0;
  let pointerLastTime = 0;
  let dragMoved = false;
  let dragVelocity = 0;

  // Subtle ambient parallax state
  let mouseNormX = 0;
  let mouseNormY = 0;
  let smoothMouseX = 0;
  let smoothMouseY = 0;

  const mod = (n, m) => ((n % m) + m) % m;

  // Build reusable DOM pool for the virtual arc slots
  const slotEls = [];
  for (let s = 0; s < SLOT_COUNT; s++) {
    const card = document.createElement('article');
    card.className = 'glass-card';
    card.tabIndex = 0;
    card.setAttribute('role', 'group');
    card.setAttribute('aria-roledescription', 'slide');

    card.innerHTML = `
      <div class="glass-card__media">
        <img class="glass-card__img" src="" alt="" decoding="async" draggable="false" />
        <div class="glass-card__scrim" aria-hidden="true"></div>
        <h2 class="glass-card__title"></h2>
      </div>
      <div class="glass-card__footer">
        <div class="glass-card__meta">
          <div class="glass-card__avatar">
            <img src="" alt="" aria-hidden="true" draggable="false" />
          </div>
          <div class="glass-card__info">
            <span class="glass-card__handle"></span>
            <span class="glass-card__tag"></span>
          </div>
        </div>
        <a class="glass-card__btn" href="#" draggable="false">Play</a>
      </div>
    `;

    const refs = {
      el: card,
      img: card.querySelector('.glass-card__img'),
      title: card.querySelector('.glass-card__title'),
      avatarImg: card.querySelector('.glass-card__avatar img'),
      handle: card.querySelector('.glass-card__handle'),
      tag: card.querySelector('.glass-card__tag'),
      btn: card.querySelector('.glass-card__btn'),
      boundGameId: null,
      slotOffset: 0,
    };

    // Clicking the Play button launches directly without hijacking
    refs.btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    refs.btn.addEventListener('click', (e) => e.stopPropagation());

    // Clicking a side card brings it to the center apex; clicking the center card launches it
    card.addEventListener('click', () => {
      if (dragMoved) return;
      const delta = Math.round(refs.slotOffset);
      if (delta === 0) {
        const game = GAMES[mod(Math.round(targetPos), GAMES.length)];
        window.location.href = game.href;
      } else {
        rotateTo(Math.round(targetPos) + delta);
      }
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });

    // Dynamic liquid-glass specular sheen follows cursor over card
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--glare-x', `${xPct.toFixed(1)}%`);
      card.style.setProperty('--glare-y', `${yPct.toFixed(1)}%`);
    });

    track.appendChild(card);
    slotEls.push(refs);
  }

  // Build pagination dots
  const dotEls = GAMES.map((game, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'pager__dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Select ${game.title}`);
    dot.addEventListener('click', () => {
      const currentIdx = mod(Math.round(targetPos), GAMES.length);
      let diff = idx - currentIdx;
      if (diff > GAMES.length / 2) diff -= GAMES.length;
      if (diff < -GAMES.length / 2) diff += GAMES.length;
      rotateTo(Math.round(targetPos) + diff);
    });
    pagerEl.appendChild(dot);
    return dot;
  });

  function bindGameToSlot(slot, game) {
    if (slot.boundGameId === game.id) return;
    slot.boundGameId = game.id;
    slot.img.src = game.image;
    slot.img.alt = game.alt;
    slot.avatarImg.src = game.image;
    slot.title.textContent = game.title;
    slot.handle.textContent = game.handle;
    slot.tag.textContent = game.tag;
    slot.btn.href = game.href;
    slot.btn.setAttribute('aria-label', `Play ${game.title}`);
    slot.el.setAttribute('aria-label', `${game.title} — ${game.tag}`);
  }

  function updateHeroCopy(gameIndex, immediate = false) {
    const game = GAMES[gameIndex];
    ctaEl.href = game.href;
    ctaLabelEl.textContent = game.cta;

    dotEls.forEach((dot, i) => {
      const active = i === gameIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });

    if (immediate || reducedMotion) {
      subtitleEl.textContent = game.subtitle;
      return;
    }

    subtitleEl.classList.add('is-swapping');
    window.clearTimeout(updateHeroCopy._t);
    updateHeroCopy._t = window.setTimeout(() => {
      subtitleEl.textContent = game.subtitle;
      subtitleEl.classList.remove('is-swapping');
    }, 130);
  }

  function rotateTo(nextPos) {
    targetPos = nextPos;
    const nextIdx = mod(Math.round(targetPos), GAMES.length);
    if (nextIdx !== activeGameIdx) {
      activeGameIdx = nextIdx;
      updateHeroCopy(activeGameIdx);
    }
  }

  prevBtn.addEventListener('click', () => rotateTo(Math.round(targetPos) - 1));
  nextBtn.addEventListener('click', () => rotateTo(Math.round(targetPos) + 1));

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      rotateTo(Math.round(targetPos) - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      rotateTo(Math.round(targetPos) + 1);
    } else if (e.key === 'Enter' && document.activeElement === document.body) {
      const game = GAMES[mod(Math.round(targetPos), GAMES.length)];
      window.location.href = game.href;
    }
  });

  // Mouse wheel / trackpad horizontal & vertical swipe
  let wheelCooldown = 0;
  window.addEventListener(
    'wheel',
    (e) => {
      const now = performance.now();
      const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dominant) < 12) return;
      e.preventDefault();
      if (now - wheelCooldown < 260) return;
      wheelCooldown = now;
      rotateTo(Math.round(targetPos) + (dominant > 0 ? 1 : -1));
    },
    { passive: false }
  );

  // Pointer drag / touch swipe with inertial snap
  stageEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isPointerDown = true;
    dragMoved = false;
    pointerStartX = e.clientX;
    pointerLastX = e.clientX;
    pointerLastTime = performance.now();
    dragVelocity = 0;
    velocity = 0;
    stageEl.classList.add('is-dragging');
    stageEl.setPointerCapture?.(e.pointerId);
  });

  stageEl.addEventListener('pointermove', (e) => {
    if (!isPointerDown) return;
    const now = performance.now();
    const dx = e.clientX - pointerLastX;
    const totalDx = e.clientX - pointerStartX;
    if (Math.abs(totalDx) > 8) dragMoved = true;

    const cardSpanPx = Math.max(260, Math.min(430, window.innerWidth * 0.28));
    const deltaPos = -dx / cardSpanPx;
    currentPos += deltaPos;
    targetPos = currentPos;

    const dt = Math.max(8, now - pointerLastTime);
    dragVelocity = deltaPos / (dt / 16.67);

    pointerLastX = e.clientX;
    pointerLastTime = now;

    const liveIdx = mod(Math.round(currentPos), GAMES.length);
    if (liveIdx !== activeGameIdx) {
      activeGameIdx = liveIdx;
      updateHeroCopy(activeGameIdx);
    }
  });

  function finishDrag(e) {
    if (!isPointerDown) return;
    isPointerDown = false;
    stageEl.classList.remove('is-dragging');
    if (e && stageEl.hasPointerCapture?.(e.pointerId)) {
      stageEl.releasePointerCapture(e.pointerId);
    }
    const projected = currentPos + dragVelocity * 4.5;
    rotateTo(Math.round(projected));
    window.setTimeout(() => {
      dragMoved = false;
    }, 30);
  }

  stageEl.addEventListener('pointerup', finishDrag);
  stageEl.addEventListener('pointercancel', finishDrag);

  // Subtle ambient cursor parallax
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mouseNormX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseNormY = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  // Compute responsive circular arc geometry matching the reference video
  function getArcMetrics() {
    const vw = window.innerWidth;
    const isMobile = vw <= 820;
    if (isMobile) {
      return {
        radius: Math.max(740, vw * 1.85),
        angleStepDeg: 22,
        maxTiltDeg: 18,
      };
    }
    const radius = Math.max(1080, Math.min(1560, vw * 0.92));
    const angleStepDeg = vw > 1520 ? 17.2 : 18.4;
    return {
      radius,
      angleStepDeg,
      maxTiltDeg: 28,
    };
  }

  function renderFrame(timeMs) {
    // Silky damped spring physics toward targetPos
    if (!isPointerDown) {
      if (reducedMotion) {
        currentPos = targetPos;
        velocity = 0;
      } else {
        const stiffness = 0.095;
        const damping = 0.78;
        const force = (targetPos - currentPos) * stiffness;
        velocity = (velocity + force) * damping;
        currentPos += velocity;
        if (Math.abs(targetPos - currentPos) < 0.0004 && Math.abs(velocity) < 0.0004) {
          currentPos = targetPos;
          velocity = 0;
        }
      }
    }

    // Smooth pointer parallax
    smoothMouseX += (mouseNormX - smoothMouseX) * 0.055;
    smoothMouseY += (mouseNormY - smoothMouseY) * 0.055;

    if (!reducedMotion && backdropImage) {
      const bgX = -smoothMouseX * 14 - Math.sin(currentPos * 0.45) * 18;
      const bgY = -smoothMouseY * 8;
      backdropImage.style.transform = `scale(1.055) translate3d(${bgX.toFixed(2)}px, ${bgY.toFixed(2)}px, 0)`;
    }

    const { radius, angleStepDeg } = getArcMetrics();
    const baseIndex = Math.round(currentPos);
    const t = reducedMotion ? 0 : timeMs * 0.001;

    for (let s = 0; s < SLOT_COUNT; s++) {
      const slot = slotEls[s];
      const virtualIndex = baseIndex + (s - HALF_SPAN);
      const offset = virtualIndex - currentPos; // 0 = center apex, -1 = left, +1 = right
      const absOffset = Math.abs(offset);

      const game = GAMES[mod(virtualIndex, GAMES.length)];
      bindGameToSlot(slot, game);
      slot.slotOffset = offset;

      // Circular arc coordinates (like "Moments in Glass" Frame 01)
      const angleDeg = offset * angleStepDeg;
      const angleRad = (angleDeg * Math.PI) / 180;
      const x = Math.sin(angleRad) * radius;
      const y = (1 - Math.cos(angleRad)) * radius;

      // Subtle breathing float so glass feels alive in the breeze
      const floatY = Math.sin(t * 1.15 + virtualIndex * 1.6) * 4.5;
      const parallaxX = smoothMouseX * (10 - absOffset * 3);
      const parallaxY = smoothMouseY * (6 - absOffset * 2);

      // Center card sits proud & crisp; side cards gently scale down along the arch
      const scale = Math.max(0.76, 1.035 - absOffset * 0.075);

      // Keep ONLY the 3 unique games visible at rest (|offset| <= 1.05);
      // outer wing slots smoothly fade in/out during transitions so cards never pop!
      let opacity = 1;
      if (absOffset > 1.08) {
        opacity = Math.max(0, 1 - (absOffset - 1.08) / 0.58);
      }

      const zIndex = Math.round(20 - absOffset * 6);
      const isCenter = absOffset < 0.35;

      slot.el.classList.toggle('is-center', isCenter);
      slot.el.style.zIndex = String(zIndex);
      slot.el.style.opacity = opacity.toFixed(3);
      slot.el.style.pointerEvents = opacity > 0.25 ? 'auto' : 'none';
      slot.el.setAttribute('aria-hidden', opacity < 0.2 ? 'true' : 'false');

      slot.el.style.transform = `translate3d(${(x + parallaxX).toFixed(2)}px, ${(y + floatY + parallaxY).toFixed(2)}px, 0) rotate(${angleDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    }

    window.requestAnimationFrame(renderFrame);
  }

  // Initial state & launch loop
  updateHeroCopy(activeGameIdx, true);
  window.requestAnimationFrame(renderFrame);
})();
