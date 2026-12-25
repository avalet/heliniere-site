// Core Arcade Game Loop & Dublin Mechanics
window.HSD = window.HSD || {};

(function () {
  const { Renderer, Characters, Audio } = window.HSD;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  // DOM HUD refs
  const scoreEl = document.getElementById('scoreVal');
  const bestEl = document.getElementById('bestVal');
  const comboEl = document.getElementById('comboVal');
  const heartsEl = document.getElementById('heartsVal');
  const rushWrap = document.getElementById('rushWrap');
  const rushFill = document.getElementById('rushFill');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlaySub = document.getElementById('overlaySub');
  const goStats = document.getElementById('goStats');
  const startBtn = document.getElementById('startBtn');
  const muteBtn = document.getElementById('muteBtn');
  const pauseBtn = document.getElementById('pauseBtn');

  const OBSTACLE_TYPES = [
    {
      id: 'hobo',
      label: 'Street Eccentric',
      quote: '"ANY CHANGE PAL?!"',
      kind: 'punchable',
      height: 102,
      badgeColor: '#f59e0b'
    },
    {
      id: 'busker',
      label: 'Henry St Busker',
      quote: '"♪ WONDERWALL ♪"',
      kind: 'low',
      height: 98,
      badgeColor: '#38bdf8'
    },
    {
      id: 'seller',
      label: 'Stall Seller',
      quote: '"€5 FOR 3 ROLLS!"',
      kind: 'punchable',
      height: 98,
      badgeColor: '#ec4899'
    },
    {
      id: 'kids',
      label: 'Hyper Kids',
      quote: '"PASS THE BALL!"',
      kind: 'low',
      height: 62,
      badgeColor: '#22c55e',
      drifts: true
    },
    {
      id: 'seagull',
      label: 'Dublin Seagull',
      quote: '"GIMME THAT ROLL!"',
      kind: 'high',
      height: 46,
      yLift: 78,
      badgeColor: '#f8fafc'
    },
    {
      id: 'lads_wall',
      label: 'Lads Blocking Path',
      quote: '"HOWYA LAD!"',
      kind: 'wall',
      height: 98,
      badgeColor: '#ef4444'
    },
    {
      id: 'penneys_bags',
      label: '12 Penneys Bags',
      quote: '"ONLY WENT FOR SOCKS!"',
      kind: 'punchable',
      height: 92,
      badgeColor: '#38bdf8'
    },
    {
      id: 'puddle',
      label: 'Dublin Puddle',
      quote: '"SPLASH!"',
      kind: 'low',
      height: 18,
      badgeColor: '#0ea5e9'
    }
  ];

  const PUNCH_QUIPS = ['EXCUSE ME!', "G'WAY!", 'NOT TODAY!', 'SOZ PAL!', 'MOVE IT!', 'OUTTA THE WAY!'];
  const HIT_QUIPS = ['ME ROLL!!', 'WATCH IT PAL!', 'SOAKED!', 'AWRIGHT?!'];

  // Persistent high score
  let bestScore = Number(localStorage.getItem('hsd_best_v2') || 0);
  bestEl.textContent = `${bestScore} m`;

  // Game state
  let state = 'menu'; // menu | playing | paused | gameover
  let distance = 0;
  let speed = 0.43;
  let worldScroll = 0;
  let spawnTimer = 0.7;
  let shakeTime = 0;
  let hitStop = 0;
  let flashRed = 0;
  let combo = 1;
  let comboTimer = 0;
  let rushTimer = 0;
  let punchesLanded = 0;
  let rollsGrabbed = 0;
  let camXOffset = 0;

  const player = {
    lane: 0,
    targetLane: 0,
    y: 0,
    vy: 0,
    duckTimer: 0,
    punchTimer: 0,
    invulnTimer: 0,
    hp: 3,
    runPhase: 0
  };

  let obstacles = [];
  let collectibles = [];
  let particles = [];
  let popups = [];

  const rainDrops = Array.from({ length: 75 }, () => ({
    x: Math.random() * Renderer.W,
    y: Math.random() * Renderer.H,
    len: 12 + Math.random() * 16,
    spd: 520 + Math.random() * 280
  }));

  function spawnParticles(x, y, count, shape, color) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        size: 5 + Math.random() * 6,
        shape,
        color,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9
      });
    }
  }

  function addPopup(text, x, y, color = '#fde047', big = false) {
    popups.push({ text, x, y, vy: -85, life: 0.95, maxLife: 0.95, color, big });
  }

  function bumpCombo() {
    combo = Math.min(8, combo + 1);
    comboTimer = 3.8;
  }

  function updateHUD() {
    scoreEl.textContent = `${Math.floor(distance)} m`;
    bestEl.textContent = `${bestScore} m`;
    comboEl.textContent = `x${combo}`;
    heartsEl.textContent = '❤️'.repeat(Math.max(0, player.hp)) + '🖤'.repeat(Math.max(0, 3 - player.hp));
    if (rushTimer > 0) {
      rushWrap.classList.add('active');
      rushFill.style.width = `${Math.max(0, (rushTimer / 4.5) * 100)}%`;
    } else {
      rushWrap.classList.remove('active');
    }
  }

  function resetGame() {
    distance = 0;
    speed = 0.43;
    worldScroll = 0;
    spawnTimer = 0.6;
    shakeTime = 0;
    hitStop = 0;
    flashRed = 0;
    combo = 1;
    comboTimer = 0;
    rushTimer = 0;
    punchesLanded = 0;
    rollsGrabbed = 0;
    camXOffset = 0;

    player.lane = 0;
    player.targetLane = 0;
    player.y = 0;
    player.vy = 0;
    player.duckTimer = 0;
    player.punchTimer = 0;
    player.invulnTimer = 0;
    player.hp = 3;
    player.runPhase = 0;

    obstacles = [];
    collectibles = [];
    particles = [];
    popups = [];

    state = 'playing';
    goStats.style.display = 'none';
    overlay.classList.add('hidden');
    updateHUD();
    Audio.sfxStart();
    Audio.startMusic();
  }

  function triggerGameOver() {
    state = 'gameover';
    Audio.stopMusic();
    overlayTitle.textContent = 'FLAT OUT ON HENRY ST!';
    overlaySub.textContent = 'The Dublin street chaos got the better of you. Shake it off and protect that Chicken Fillet Roll!';
    goStats.innerHTML = `
      <div class="go-pill"><strong>${Math.floor(distance)} m</strong><span>Distance</span></div>
      <div class="go-pill"><strong>${bestScore} m</strong><span>Best Run</span></div>
      <div class="go-pill"><strong>${punchesLanded}</strong><span>Shoves Landed</span></div>
      <div class="go-pill"><strong>${rollsGrabbed}</strong><span>Rolls Grabbed</span></div>
    `;
    goStats.style.display = 'flex';
    startBtn.textContent = 'Run Henry St Again';
    overlay.classList.remove('hidden');
  }

  function triggerAction(action) {
    if (state === 'menu' || state === 'gameover') {
      if (action === 'jump' || action === 'punch') resetGame();
      return;
    }
    if (state !== 'playing') return;

    if (action === 'left') {
      player.targetLane = Math.max(-1, player.targetLane - 1);
      Audio.sfxLane();
    } else if (action === 'right') {
      player.targetLane = Math.min(1, player.targetLane + 1);
      Audio.sfxLane();
    } else if (action === 'jump') {
      if (player.y <= 2) {
        player.vy = 520;
        player.duckTimer = 0;
        Audio.sfxJump();
      }
    } else if (action === 'duck') {
      player.duckTimer = 0.56;
      if (player.y > 0) player.vy = -600;
      Audio.sfxDuck();
    } else if (action === 'punch') {
      if (player.punchTimer <= 0.04) {
        player.punchTimer = 0.3;
        Audio.sfxPunchSwing();
        checkPunchHits(false);
      }
    }
  }

  // Expose for touch/on-screen buttons
  window.HSD.triggerAction = triggerAction;

  function checkPunchHits(fromRush) {
    const project = Renderer.createProjector(camXOffset);
    const pPos = project(player.lane, 0.92, player.y + 52);

    for (const ob of obstacles) {
      if (ob.type.id === 'lads_wall') {
        if (ob.z > 0.66 && ob.z < 1.02) {
          for (const lad of ob.lads) {
            if (!lad.knocked && Math.abs(lad.lane - player.lane) < 0.58) {
              lad.knocked = true;
              lad.vx = (lad.lane >= 0 ? 1 : -1) * (2.6 + Math.random());
              lad.vy = 340;
              ob.cleared = true;
              punchesLanded++;
              bumpCombo();
              const pts = 20 * combo;
              distance += pts;
              shakeTime = 0.16;
              if (!fromRush) hitStop = 0.04;
              spawnParticles(pPos.x, pPos.y - 20, 14, 'spark', '#fde047');
              addPopup(`💥 ${PUNCH_QUIPS[Math.floor(Math.random() * PUNCH_QUIPS.length)]} +${pts}m`, pPos.x, pPos.y - 38, '#fb923c', true);
              Audio.sfxPunchHit();
            }
          }
        }
        continue;
      }

      if (ob.knocked) continue;
      const sameLane = Math.abs(ob.lane - player.lane) < 0.58;
      if (sameLane && ob.z > 0.66 && ob.z < 1.02) {
        const canPunch = fromRush || ob.type.kind === 'punchable' || ob.type.id === 'seagull';
        if (canPunch) {
          ob.knocked = true;
          ob.knockVx = (ob.lane >= 0 ? 1 : -1) * (2.8 + Math.random());
          ob.knockVy = 360;
          punchesLanded++;
          bumpCombo();
          const pts = 15 * combo;
          distance += pts;
          shakeTime = 0.15;
          if (!fromRush) hitStop = 0.038;

          if (ob.type.id === 'seagull') {
            spawnParticles(pPos.x, pPos.y - 40, 16, 'feather', '#ffffff');
            Audio.sfxSeagull();
          } else if (ob.type.id === 'seller') {
            spawnParticles(pPos.x, pPos.y - 20, 18, 'spark', '#ec4899');
          } else {
            spawnParticles(pPos.x, pPos.y - 20, 12, 'spark', '#fde047');
          }
          Audio.sfxPunchHit();
          addPopup(`💥 ${PUNCH_QUIPS[Math.floor(Math.random() * PUNCH_QUIPS.length)]} +${pts}m`, pPos.x, pPos.y - 36, '#fb923c', true);
        }
      }
    }
  }

  function spawnEntity() {
    // Weighted pick so all 6 user-requested Dublin characters appear frequently!
    const pool = ['hobo', 'busker', 'seller', 'kids', 'seagull', 'lads_wall', 'penneys_bags', 'puddle'];
    const pickId = pool[Math.floor(Math.random() * pool.length)];
    const type = OBSTACLE_TYPES.find(t => t.id === pickId);

    if (pickId === 'lads_wall') {
      obstacles.push({
        type,
        lane: 0,
        z: 0.04,
        cleared: false,
        hit: false,
        lads: [
          { lane: -1, knocked: false, vx: 0, vy: 0, yExtra: 0, spin: 0 },
          { lane: 0, knocked: false, vx: 0, vy: 0, yExtra: 0, spin: 0 },
          { lane: 1, knocked: false, vx: 0, vy: 0, yExtra: 0, spin: 0 }
        ]
      });
    } else {
      const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
      const driftDir = type.drifts ? (lane === -1 ? 1 : lane === 1 ? -1 : (Math.random() < 0.5 ? -1 : 1)) : 0;
      obstacles.push({
        type,
        lane,
        startLane: lane,
        driftDir,
        z: 0.04,
        knocked: false,
        knockVx: 0,
        knockVy: 0,
        yExtra: 0,
        spin: 0,
        hit: false,
        soundPlayed: false
      });

      // Spawn collectible in another lane
      if (Math.random() < 0.42) {
        const otherLanes = [-1, 0, 1].filter(l => l !== lane);
        const kind = Math.random() < 0.16 ? 'spicebag' : 'roll';
        collectibles.push({
          lane: otherLanes[Math.floor(Math.random() * otherLanes.length)],
          z: 0.04,
          kind,
          collected: false
        });
      }
    }
  }

  function update(dt) {
    // Rain always animates
    for (const r of rainDrops) {
      r.y += r.spd * dt;
      r.x -= 55 * dt;
      if (r.y > Renderer.H) {
        r.y = -20;
        r.x = Math.random() * (Renderer.W + 120);
      }
    }

    if (state !== 'playing') return;

    // Brief comic hit-stop freeze for juicy punch feel
    if (hitStop > 0) {
      hitStop -= dt;
      return;
    }

    const rushMult = rushTimer > 0 ? 1.42 : 1.0;
    speed = Math.min(0.92, speed + dt * 0.0075);
    const activeSpeed = speed * rushMult;

    distance += activeSpeed * dt * 28;
    worldScroll += activeSpeed * dt * 2.5;
    player.runPhase += dt * (11 + activeSpeed * 9);

    if (Math.floor(distance) > bestScore) {
      bestScore = Math.floor(distance);
      localStorage.setItem('hsd_best_v2', String(bestScore));
    }

    // Smooth lane & subtle camera parallax
    player.lane += (player.targetLane - player.lane) * Math.min(1, dt * 16);
    camXOffset += (-player.lane * 34 - camXOffset) * Math.min(1, dt * 7);

    // Jump physics
    if (player.y > 0 || player.vy !== 0) {
      player.y += player.vy * dt;
      player.vy -= 1480 * dt;
      if (player.y <= 0) {
        player.y = 0;
        player.vy = 0;
      }
    }

    if (player.duckTimer > 0) player.duckTimer = Math.max(0, player.duckTimer - dt);
    if (player.punchTimer > 0) player.punchTimer = Math.max(0, player.punchTimer - dt);
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (flashRed > 0) flashRed = Math.max(0, flashRed - dt * 2.5);
    if (rushTimer > 0) rushTimer = Math.max(0, rushTimer - dt);

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }

    // Spawn cadence
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEntity();
      spawnTimer = Math.max(0.58, 1.38 - (speed - 0.43) * 1.15) + Math.random() * 0.34;
    }

    const project = Renderer.createProjector(camXOffset);

    // Auto-bowl through enemies during Spice Bag Rush
    if (rushTimer > 0) {
      checkPunchHits(true);
    }

    // Update obstacles
    for (const ob of obstacles) {
      if (ob.type.id === 'lads_wall') {
        ob.z += activeSpeed * dt * 0.85;
        for (const lad of ob.lads) {
          if (lad.knocked) {
            lad.lane += lad.vx * dt;
            lad.yExtra += lad.vy * dt;
            lad.vy -= 920 * dt;
            lad.spin += dt * 13;
          }
        }
        if (player.punchTimer > 0.08 && ob.z > 0.68 && ob.z < 0.99) {
          checkPunchHits(false);
        }
        if (!ob.hit && ob.z >= 0.88 && ob.z <= 0.97) {
          const hitLad = ob.lads.find(l => !l.knocked && Math.abs(l.lane - player.lane) < 0.45);
          if (hitLad && player.y < 64) {
            ob.hit = true;
            damagePlayer(project);
          }
        }
        continue;
      }

      if (ob.knocked) {
        ob.lane += ob.knockVx * dt;
        ob.yExtra += ob.knockVy * dt;
        ob.knockVy -= 920 * dt;
        ob.spin += dt * 14;
        ob.z -= activeSpeed * dt * 0.25;
        continue;
      }

      const spdMult = ob.type.id === 'seagull' ? 1.24 : ob.type.id === 'kids' ? 1.12 : 1.0;
      ob.z += activeSpeed * dt * spdMult;

      // Kids dart slightly across lanes as they approach
      if (ob.type.drifts && ob.z > 0.25 && ob.z < 0.72) {
        ob.lane = Math.max(-1, Math.min(1, ob.lane + ob.driftDir * dt * 0.75));
      }

      // Play signature ambient cues as seagull/busker approaches
      if (!ob.soundPlayed && ob.z > 0.48) {
        ob.soundPlayed = true;
        if (ob.type.id === 'seagull') Audio.sfxSeagull();
        else if (ob.type.id === 'busker') Audio.sfxGuitar();
      }

      // Active punch window catches oncoming punchables
      if (player.punchTimer > 0.08 && Math.abs(ob.lane - player.lane) < 0.52 && ob.z > 0.70 && ob.z < 0.98) {
        if (ob.type.kind === 'punchable' || ob.type.id === 'seagull') {
          checkPunchHits(false);
          continue;
        }
      }

      // Player collision plane
      if (!ob.hit && ob.z >= 0.88 && ob.z <= 0.97 && Math.abs(ob.lane - player.lane) < 0.44) {
        const avoidedHigh = ob.type.kind === 'high' && player.duckTimer > 0;
        const avoidedLow = ob.type.kind === 'low' && player.y > 42;
        if (!avoidedHigh && !avoidedLow) {
          ob.hit = true;
          damagePlayer(project);
        }
      }
    }
    obstacles = obstacles.filter(o => o.z < 1.18 && o.z > -0.2);

    // Collectibles
    for (const c of collectibles) {
      c.z += activeSpeed * dt;
      if (!c.collected && c.z >= 0.85 && c.z <= 0.98 && Math.abs(c.lane - player.lane) < 0.48) {
        c.collected = true;
        const pPos = project(player.lane, 0.92, player.y + 72);
        bumpCombo();
        if (c.kind === 'spicebag') {
          rushTimer = 4.5;
          distance += 40 * combo;
          spawnParticles(pPos.x, pPos.y, 20, 'spark', '#fb923c');
          addPopup('🔥 SPICE BAG RUSH!!', pPos.x, pPos.y - 34, '#fde047', true);
          Audio.sfxSpiceBag();
        } else {
          rollsGrabbed++;
          const pts = 25 * combo;
          distance += pts;
          spawnParticles(pPos.x, pPos.y, 10, 'spark', '#4ade80');
          addPopup(`🥖 ROLL! +${pts}m`, pPos.x, pPos.y - 26, '#4ade80', false);
          Audio.sfxPickup();
        }
      }
    }
    collectibles = collectibles.filter(c => !c.collected && c.z < 1.12);

    // Particles
    for (const pt of particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 460 * dt;
      pt.rot += pt.vrot * dt;
      pt.life -= dt;
    }
    particles = particles.filter(p => p.life > 0);

    // Popups
    for (const p of popups) {
      p.y += p.vy * dt;
      p.life -= dt;
    }
    popups = popups.filter(p => p.life > 0);

    updateHUD();
  }

  function damagePlayer(project) {
    if (player.invulnTimer > 0 || rushTimer > 0) return;
    player.hp -= 1;
    player.invulnTimer = 1.15;
    combo = 1;
    shakeTime = 0.28;
    flashRed = 0.65;
    const pPos = project(player.lane, 0.92, player.y + 68);
    addPopup(HIT_QUIPS[Math.floor(Math.random() * HIT_QUIPS.length)], pPos.x, pPos.y - 24, '#f87171', true);
    Audio.sfxHit();
    updateHUD();
    if (player.hp <= 0) {
      triggerGameOver();
    }
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) {
      const mag = shakeTime * 32;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const project = Renderer.createProjector(camXOffset);
    Renderer.drawSky(ctx, camXOffset);
    Renderer.drawStreet(ctx, project, worldScroll, camXOffset);
    Renderer.drawBuildings(ctx, project, worldScroll, camXOffset);

    // Depth-sort all 2.5D entities back-to-front
    const drawList = [
      ...obstacles.map(o => ({ z: o.z, draw: () => Characters.drawObstacle(ctx, o, project) })),
      ...collectibles.map(c => ({ z: c.z, draw: () => Characters.drawCollectible(ctx, c, project) }))
    ].sort((a, b) => a.z - b.z);

    for (const item of drawList) item.draw();

    const gPos = project(player.lane, 0.92, 0);
    const pPos = project(player.lane, 0.92, player.y);
    Characters.drawPlayer(ctx, player, gPos, pPos, rushTimer > 0);

    Renderer.drawAtmosphereAndFX(ctx, rainDrops, particles, popups, speed / 0.43, rushTimer > 0, flashRed);

    ctx.restore();
  }

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      togglePause();
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') triggerAction('left');
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') triggerAction('right');
    else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') triggerAction('jump');
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') triggerAction('duck');
    else if (e.code === 'KeyF' || e.code === 'KeyX' || e.code === 'Enter') triggerAction('punch');
  });

  // Mobile swipe & tap-to-punch controls on canvas
  let touchStartX = 0;
  let touchStartY = 0;
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
  }, { passive: true });

  canvas.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.hypot(dx, dy) < 24) {
      triggerAction('punch');
    } else if (Math.abs(dx) > Math.abs(dy)) {
      triggerAction(dx > 0 ? 'right' : 'left');
    } else {
      triggerAction(dy < 0 ? 'jump' : 'duck');
    }
  }, { passive: true });

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      Audio.stopMusic();
      overlayTitle.textContent = 'PAUSED';
      overlaySub.textContent = 'Catch your breath outside Arnotts. Press P or Resume when ready.';
      goStats.style.display = 'none';
      startBtn.textContent = 'Resume Run';
      overlay.classList.remove('hidden');
    } else if (state === 'paused') {
      state = 'playing';
      overlay.classList.add('hidden');
      Audio.startMusic();
    }
  }

  startBtn.addEventListener('click', () => {
    if (state === 'paused') togglePause();
    else resetGame();
  });

  muteBtn.addEventListener('click', () => {
    const m = Audio.toggleMute();
    muteBtn.textContent = m ? '🔇' : '🔊';
  });

  pauseBtn.addEventListener('click', togglePause);

  // Main 60fps loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
