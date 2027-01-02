const WHEEL_TITLES = {
  F: 'SKILLS',
};

const SLOTS = ['up', 'right', 'down', 'left'];

export class ControlsManager {
  constructor(opts) {
    this.canvas = opts.canvas;
    this.onCameraDelta = opts.onCameraDelta;
    this.onFirePulse = opts.onFirePulse;
    this.onWheelExecute = opts.onWheelExecute;
    this.onWheelCenter = opts.onWheelCenter;
    this.onWheelQuickTap = opts.onWheelQuickTap;
    this.onWheelPreview = opts.onWheelPreview;
    this.getWheelItems = opts.getWheelItems;
    this.onMenuToggle = opts.onMenuToggle;
    this.onExtrasToggle = opts.onExtrasToggle;
    this.onKeyAction = opts.onKeyAction;
    this.onFirstGesture = opts.onFirstGesture;

    // DOM elements
    this.movePad = document.getElementById('move-pad');
    this.moveKnob = document.getElementById('move-knob');
    this.moveStatePill = document.getElementById('move-state-pill');
    this.autoRunLockEl = document.getElementById('autorun-lock');
    this.autoRunHintEl = document.getElementById('autorun-hint');
    this.sprintVignette = document.getElementById('sprint-vignette');
    this.btnHLeft = document.getElementById('btn-h-left');
    this.btnHRight = document.getElementById('btn-h-right');
    this.orangeWheel = document.getElementById('orange-wheel');
    this.owHub = document.getElementById('ow-hub');
    this.owHubCd = document.getElementById('ow-hub-cd');
    this.owTitle = document.getElementById('ow-wheel-title');
    this.owHint = document.getElementById('ow-wheel-hint');
    this.wheelBtns = {
      F: document.getElementById('btn-f'),
    };
    this.owNodes = {};
    this.owArms = {};
    SLOTS.forEach((s) => {
      this.owNodes[s] = this.orangeWheel.querySelector(`.ow-node[data-slot="${s}"]`);
      this.owArms[s] = this.orangeWheel.querySelector(`.ow-arm[data-arm="${s}"]`);
    });

    // Live input state
    this.moveX = 0; // -1..1 (screen right +)
    this.moveY = 0; // -1..1 (screen forward/up = -1)
    this.moveMode = 'idle'; // 'idle' | 'walk' | 'run'
    this.moveMagnitude = 0;
    this.autoRunLocked = false;
    this.autoRunArmed = false;
    this.autoRunGuideVisible = false;
    this.autoRunTargetOffset = 0;
    this._unlockTap = false;
    this.fireHeld = false;
    this.autoFireTimer = 0;
    this.enabled = false;
    this.sensitivity = 1.0;
    this.scopeSensMult = 1.0;
    this.panMode = 'hybrid'; // 'hybrid' | 'distance' | 'speed' | 'linear'
    this.panMin = 0.42;      // 0.10 .. 1.00 slow-aim floor
    this.panBoost = 1.0;     // 0.20 .. 3.00 ramp strength
    this.pitchScale = 0.76;  // 0.20 .. 1.60 vertical speed ratio vs yaw

    // Active pointer tracking
    this.movePointerId = null;
    this.firePointers = new Set();
    this.camPointerId = null;
    this.camStart = { x: 0, y: 0, t: 0, lastX: 0, lastY: 0, lastT: 0, moved: 0, emaSpeed: 0 };
    this.lastTapTime = 0;
    this.doubleTapHoldId = null;

    this.activeWheel = null; // { id: 'E'|'F'|'G', pointerId, startX, startY, startTime, slot: null }

    // Keyboard state
    this.keys = new Set();

    this._bindEvents();
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (!this.enabled) {
      this.resetAll();
    }
  }

  setSensitivity(val) {
    this.sensitivity = Math.max(0.1, Math.min(3.0, Number(val) || 1.0));
  }

  setPanMode(mode) {
    const allowed = ['hybrid', 'distance', 'speed', 'linear'];
    this.panMode = allowed.includes(mode) ? mode : 'hybrid';
  }

  setPanMin(val) {
    this.panMin = Math.max(0.1, Math.min(1.0, Number(val) || 0.42));
  }

  setPanBoost(val) {
    this.panBoost = Math.max(0.2, Math.min(3.0, Number(val) || 1.0));
  }

  setPitchScale(val) {
    this.pitchScale = Math.max(0.2, Math.min(1.6, Number(val) || 0.76));
  }

  _computePanGain(clientX, clientY, dx, dy, now) {
    const dt = Math.max(4, Math.min(60, now - (this.camStart.lastT || now)));
    const instSpeed = Math.hypot(dx, dy) / dt; // px / ms
    this.camStart.emaSpeed = this.camStart.emaSpeed * 0.55 + instSpeed * 0.45;
    this.camStart.lastT = now;

    const pitchRatio = this.pitchScale / 0.76;
    if (this.panMode === 'linear') return { yaw: 1.0, pitch: pitchRatio };

    const floor = this.panMin;
    const refSpan = Math.max(240, window.innerWidth * 0.42);
    const netDist = Math.hypot(clientX - this.camStart.x, clientY - this.camStart.y);
    const td = Math.min(1, netDist / refSpan);
    const distGain = floor + 3.45 * Math.pow(td, 1.85); // smooth micro-aim -> ~180° full drag

    const ts = Math.max(0, Math.min(1, (this.camStart.emaSpeed - 0.14) / 1.25));
    const speedGain = floor + 2.85 * Math.pow(ts, 1.35);

    let raw = 1.0;
    if (this.panMode === 'distance') raw = distGain;
    else if (this.panMode === 'speed') raw = speedGain;
    else raw = Math.max(distGain, speedGain) * 0.72 + (distGain + speedGain) * 0.14; // hybrid

    // Apply turn acceleration around 1.0 so slow-aim floor stays ultra-calm
    const yaw = raw >= 1.0
      ? 1.0 + (raw - 1.0) * this.panBoost
      : Math.max(floor * 0.7, raw);
    // Keep vertical pitch gentler & independently tunable
    const pitch = Math.min(1.55, yaw) * pitchRatio;
    return { yaw, pitch };
  }

  setScopeSensMult(val) {
    this.scopeSensMult = Math.max(0.3, Math.min(1.0, Number(val) || 1.0));
  }

  resetAll() {
    this.movePointerId = null;
    this.moveX = 0;
    this.moveY = 0;
    this.moveMode = 'idle';
    this.moveMagnitude = 0;
    this.autoRunLocked = false;
    this.autoRunArmed = false;
    this.autoRunGuideVisible = false;
    this.autoRunTargetOffset = 0;
    this._unlockTap = false;
    this._renderMovePad(0, 0, 'idle');

    this.firePointers.clear();
    this.fireHeld = false;
    this.autoFireTimer = 0;
    this.btnHLeft.classList.remove('is-active');
    this.btnHRight.classList.remove('is-active');

    this.camPointerId = null;
    this.doubleTapHoldId = null;
    this.keys.clear();
    this._closeWheel();
  }

  update(dt) {
    if (this.autoFireTimer > 0) {
      this.autoFireTimer = Math.max(0, this.autoFireTimer - dt);
    }
    if (this.activeWheel) {
      this._refreshWheelData(this.activeWheel.id, this.activeWheel.slot);
    }

    // Keyboard movement fallback when touch joystick is idle
    if (this.movePointerId === null && this.enabled) {
      let kx = 0;
      let ky = 0;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky += 1;
      const len = Math.hypot(kx, ky);
      if (len > 0) {
        this.autoRunLocked = false;
        this.autoRunArmed = false;
        const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
        this.moveX = kx / len;
        this.moveY = ky / len;
        this.moveMode = running ? 'run' : 'walk';
        this.moveMagnitude = running ? 1.0 : 0.54;
        const rMax = (this.movePad.clientWidth || 144) * 0.44;
        this._renderMovePad(this.moveX * rMax * (running ? 0.92 : 0.46), this.moveY * rMax * (running ? 0.92 : 0.46), this.moveMode);
      } else if (this.autoRunLocked) {
        // Keep auto-run locked straight forward until joystick is touched again
        this.moveX = 0;
        this.moveY = -1;
        this.moveMode = 'run';
        this.moveMagnitude = 1.0;
      } else if (this.moveMode !== 'idle') {
        this.moveX = 0;
        this.moveY = 0;
        this.moveMode = 'idle';
        this.moveMagnitude = 0;
        this._renderMovePad(0, 0, 'idle');
      }
    }
  }

  isFiring() {
    return this.enabled && (this.fireHeld || this.autoFireTimer > 0 || this.keys.has('Space'));
  }

  _tryCapture(el, pointerId) {
    try {
      el.setPointerCapture(pointerId);
    } catch {
      // Synthetic pointer events in some browsers may not allow capture
    }
  }

  _bindEvents() {
    // --- C / D Dual-Ring Movement Joystick ---
    const onMoveDown = (e) => {
      if (!this.enabled) return;
      this.onFirstGesture?.();
      e.preventDefault();
      e.stopPropagation();
      // Simply touching the joystick again unlocks Auto-Run cleanly
      const wasLocked = this.autoRunLocked;
      this.autoRunLocked = false;
      this.autoRunArmed = false;
      this.autoRunGuideVisible = false;
      this._unlockTap = wasLocked;
      this.movePointerId = e.pointerId;
      this._tryCapture(this.movePad, e.pointerId);
      if (wasLocked) {
        this.moveX = 0;
        this.moveY = 0;
        this.moveMode = 'idle';
        this.moveMagnitude = 0;
        this._renderMovePad(0, 0, 'idle');
      } else {
        this._updateMoveFromClient(e.clientX, e.clientY);
      }
    };
    const onMoveTrack = (e) => {
      if (e.pointerId !== this.movePointerId) return;
      e.preventDefault();
      this._unlockTap = false;
      this._updateMoveFromClient(e.clientX, e.clientY);
    };
    const onMoveEnd = (e) => {
      if (e.pointerId !== this.movePointerId) return;
      e.preventDefault();
      this.movePointerId = null;
      if (this.autoRunArmed && !this._unlockTap) {
        // Lock forward sprint when released high up in the screen
        this.autoRunLocked = true;
        this.autoRunArmed = false;
        this.autoRunGuideVisible = false;
        this.moveX = 0;
        this.moveY = -1;
        this.moveMode = 'run';
        this.moveMagnitude = 1.0;
        const maxDist = ((this.movePad.clientWidth || 144) / 2) * 0.96;
        this._renderMovePad(0, -maxDist, 'autolock');
        return;
      }
      this.autoRunArmed = false;
      this.autoRunGuideVisible = false;
      this._unlockTap = false;
      this.moveX = 0;
      this.moveY = 0;
      this.moveMode = 'idle';
      this.moveMagnitude = 0;
      this._renderMovePad(0, 0, 'idle');
    };
    this.movePad.addEventListener('pointerdown', onMoveDown);
    this.movePad.addEventListener('pointermove', onMoveTrack);
    this.movePad.addEventListener('pointerup', onMoveEnd);
    this.movePad.addEventListener('pointercancel', onMoveEnd);

    // --- H Dual Attack / Fire Buttons (supports slide-to-aim camera rotation while firing) ---
    const bindFireBtn = (btn, label) => {
      const start = (e) => {
        if (!this.enabled) return;
        this.onFirstGesture?.();
        e.preventDefault();
        e.stopPropagation();
        this.firePointers.add(`${label}:${e.pointerId}`);
        this.fireHeld = true;
        btn.classList.add('is-active');
        this._tryCapture(btn, e.pointerId);
        // Allow sliding on the attack button to rotate camera view seamlessly
        if (this.camPointerId === null) {
          const now = performance.now();
          this.camPointerId = e.pointerId;
          this.camStart = { x: e.clientX, y: e.clientY, t: now, lastX: e.clientX, lastY: e.clientY, lastT: now, moved: 0, emaSpeed: 0 };
        }
        this.onFirePulse?.();
      };
      const move = (e) => {
        if (e.pointerId !== this.camPointerId || !this.enabled) return;
        e.preventDefault();
        const now = performance.now();
        const dx = e.clientX - this.camStart.lastX;
        const dy = e.clientY - this.camStart.lastY;
        this.camStart.lastX = e.clientX;
        this.camStart.lastY = e.clientY;
        this.camStart.moved += Math.hypot(dx, dy);
        if (dx !== 0 || dy !== 0) {
          const base = this.sensitivity * this.scopeSensMult;
          const gain = this._computePanGain(e.clientX, e.clientY, dx, dy, now);
          this.onCameraDelta?.(dx * 0.0055 * base * gain.yaw, dy * 0.0042 * base * gain.pitch);
        }
      };
      const end = (e) => {
        this.firePointers.delete(`${label}:${e.pointerId}`);
        if (this.firePointers.size === 0 && this.doubleTapHoldId === null) {
          this.fireHeld = false;
        }
        const anyLeft = [...this.firePointers].some((k) => k.startsWith(`${label}:`));
        if (!anyLeft) btn.classList.remove('is-active');
        if (e.pointerId === this.camPointerId) {
          this.camPointerId = null;
        }
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointermove', move);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
    };
    bindFireBtn(this.btnHLeft, 'L');
    bindFireBtn(this.btnHRight, 'R');

    // --- F Unified Joystick Wheel -> Central Orange Cross ---
    ['F'].forEach((id) => {
      const btn = this.wheelBtns[id];
      if (!btn) return;
      btn.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        this.onFirstGesture?.();
        e.preventDefault();
        e.stopPropagation();
        this._tryCapture(btn, e.pointerId);
        this._openWheel(id, e.pointerId, e.clientX, e.clientY);
      });
      btn.addEventListener('pointermove', (e) => {
        if (!this.activeWheel || this.activeWheel.id !== id || this.activeWheel.pointerId !== e.pointerId) return;
        e.preventDefault();
        this._updateWheelDrag(e.clientX, e.clientY);
      });
      const finish = (e) => {
        if (!this.activeWheel || this.activeWheel.id !== id || this.activeWheel.pointerId !== e.pointerId) return;
        e.preventDefault();
        const { slot, hasDraggedOut } = this.activeWheel;
        this._closeWheel();
        if (slot) {
          this.onWheelExecute?.(id, slot);
        } else if (!hasDraggedOut) {
          if (this.onWheelCenter) this.onWheelCenter(id);
          else this.onWheelQuickTap?.(id);
        }
      };
      btn.addEventListener('pointerup', finish);
      btn.addEventListener('pointercancel', (e) => {
        if (this.activeWheel && this.activeWheel.pointerId === e.pointerId) {
          this._closeWheel();
        }
      });
    });

    // --- Screen Camera Drag + Double-Tap Fire ---
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      this.onFirstGesture?.();
      e.preventDefault();
      const now = performance.now();
      if (this.camPointerId === null) {
        this.camPointerId = e.pointerId;
        this._tryCapture(this.canvas, e.pointerId);
        this.camStart = { x: e.clientX, y: e.clientY, t: now, lastX: e.clientX, lastY: e.clientY, lastT: now, moved: 0, emaSpeed: 0 };

        // Detect double-tap quickly for instant responsive fire
        if (now - this.lastTapTime < 340) {
          this.lastTapTime = 0;
          this.autoFireTimer = 0.55;
          this.doubleTapHoldId = e.pointerId;
          this.fireHeld = true;
          this.onFirePulse?.();
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.camPointerId || !this.enabled) return;
      e.preventDefault();
      const now = performance.now();
      const dx = e.clientX - this.camStart.lastX;
      const dy = e.clientY - this.camStart.lastY;
      this.camStart.lastX = e.clientX;
      this.camStart.lastY = e.clientY;
      this.camStart.moved += Math.hypot(dx, dy);
      if (dx !== 0 || dy !== 0) {
        const base = this.sensitivity * this.scopeSensMult;
        const gain = this._computePanGain(e.clientX, e.clientY, dx, dy, now);
        this.onCameraDelta?.(dx * 0.0055 * base * gain.yaw, dy * 0.0042 * base * gain.pitch);
      }
    });

    const onCamEnd = (e) => {
      if (e.pointerId === this.doubleTapHoldId) {
        this.doubleTapHoldId = null;
        if (this.firePointers.size === 0) this.fireHeld = false;
      }
      if (e.pointerId !== this.camPointerId) return;
      const dur = performance.now() - this.camStart.t;
      if (dur < 260 && this.camStart.moved < 16) {
        this.lastTapTime = performance.now();
      }
      this.camPointerId = null;
    };
    this.canvas.addEventListener('pointerup', onCamEnd);
    this.canvas.addEventListener('pointercancel', onCamEnd);

    // Desktop double-click convenience
    this.canvas.addEventListener('dblclick', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this.autoFireTimer = 0.45;
      this.onFirePulse?.();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        this.onMenuToggle?.();
        return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        this.onExtrasToggle?.();
        return;
      }
      if (!this.enabled) return;
      this.keys.add(e.code);
      if (e.code === 'Space') {
        e.preventDefault();
        this.onFirePulse?.();
      }
      const keyMap = {
        KeyQ: ['F', 'up'],
        KeyR: ['F', 'left'],
        KeyE: ['F', 'right'],
        Digit2: ['F', 'right'],
        KeyB: ['F', 'down'],
        Digit1: ['F', 'down'],
        KeyF: ['F', 'center'],
        KeyT: ['F', 'center'],
      };
      if (keyMap[e.code]) {
        const [wheelId, slot] = keyMap[e.code];
        if (slot === 'center') this.onWheelCenter?.(wheelId);
        else this.onKeyAction?.(wheelId, slot);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  _updateMoveFromClient(clientX, clientY) {
    const rect = this.movePad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = rect.width / 2;

    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    let dx = rawDx;
    let dy = rawDy;
    const dist = Math.hypot(rawDx, rawDy);
    const maxDist = radius * 0.96;

    if (dist > maxDist) {
      dx = (rawDx / dist) * maxDist;
      dy = (rawDy / dist) * maxDist;
    }

    const norm = Math.min(1, dist / maxDist);
    if (norm < 0.1) {
      this.moveX = 0;
      this.moveY = 0;
      this.moveMode = 'idle';
      this.moveMagnitude = 0;
      this.autoRunArmed = false;
      this.autoRunGuideVisible = false;
      this._renderMovePad(dx, dy, 'idle');
      return;
    }

    this.moveX = rawDx / Math.max(dist, 0.001);
    this.moveY = rawDy / Math.max(dist, 0.001);

    // D (inner circle <= 56% radius) = Walk, C (outer ring > 56%) = Run
    const isRun = norm > 0.56;
    this.moveMode = isRun ? 'run' : 'walk';
    this.moveMagnitude = norm;

    // Only arm Auto-Run Lock when dragged REALLY high on the screen (top ~24% of viewport,
    // and always well above the joystick rim so normal running never triggers it)
    const lockScreenY = Math.max(54, Math.min(rect.top - 110, window.innerHeight * 0.24));
    const horizTolerance = Math.max(radius * 2.2, 160);
    const pushingUp = isRun && rawDy < -maxDist * 0.85 && Math.abs(rawDx) < horizTolerance;

    this.autoRunGuideVisible = pushingUp;
    this.autoRunArmed = isRun && rawDy < 0 && clientY <= lockScreenY && Math.abs(rawDx) < horizTolerance;
    this._renderMovePad(dx, dy, this.moveMode);
  }

  _renderMovePad(dx, dy, mode) {
    this.movePad.dataset.mode = mode;
    this.moveKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    if (this.autoRunHintEl) {
      const isLocked = mode === 'autolock';
      const showHint = this.autoRunGuideVisible || isLocked;
      this.autoRunHintEl.classList.toggle('visible', showHint && !this.autoRunArmed && !isLocked);
      this.autoRunHintEl.classList.toggle('armed', this.autoRunArmed && !isLocked);
      this.autoRunHintEl.classList.toggle('locked', isLocked);
    }
    if (this.autoRunLockEl) {
      this.autoRunLockEl.textContent = mode === 'autolock'
        ? '🔒'
        : this.autoRunArmed
          ? '🔒 OK'
          : '🔒';
    }
    if (mode === 'autolock') {
      this.moveStatePill.textContent = '🔒 AUTO RUN';
      this.sprintVignette.classList.add('active');
    } else if (mode === 'run') {
      this.moveStatePill.textContent = this.autoRunArmed ? '🔒 RELEASE' : 'C · RUN';
      this.sprintVignette.classList.add('active');
    } else if (mode === 'walk') {
      this.moveStatePill.textContent = 'D · WALK';
      this.sprintVignette.classList.remove('active');
    } else {
      this.moveStatePill.textContent = 'IDLE';
      this.sprintVignette.classList.remove('active');
    }
  }

  // Programmatic helper for testing / automated checks
  simulateWheelOpen(id, slot = null) {
    this._openWheel(id, -99, 0, 0);
    if (slot) {
      this.activeWheel.slot = slot;
      this._highlightWheelSlot(slot);
    }
  }

  simulateWheelClose() {
    this._closeWheel();
  }

  _openWheel(id, pointerId, x, y) {
    if (!this.wheelBtns[id]) return;
    this.activeWheel = { id, pointerId, startX: x, startY: y, startTime: performance.now(), slot: null, hasDraggedOut: false };
    this.wheelBtns[id].classList.add('is-active');
    this.owTitle.textContent = WHEEL_TITLES[id] || id;
    this.owHint.textContent = 'Drag to select';
    this._refreshWheelData(id, null);
    this._highlightWheelSlot(null);
    this.orangeWheel.classList.remove('hidden');
  }

  _refreshWheelData(id, selectedSlot) {
    const items = this.getWheelItems ? this.getWheelItems(id) : {};
    SLOTS.forEach((slot) => {
      const node = this.owNodes[slot];
      const item = items[slot];
      if (!node || !item) return;
      node.querySelector('.ow-icon').textContent = item.icon || '';
      node.querySelector('.ow-label').textContent = item.short || item.name || '';
      node.querySelector('.ow-meta').textContent = item.meta || '';
      const cdFill = node.querySelector('.ow-cd-fill');
      const cdBig = node.querySelector('.ow-cd-big');
      const pct = Math.max(0, Math.min(1, item.cdPct || 0));
      if (cdFill) cdFill.style.height = `${(pct * 100).toFixed(0)}%`;
      if (cdBig) {
        cdBig.textContent = item.cdText || '';
        cdBig.classList.toggle('hidden', !item.cdText);
      }
      node.classList.toggle('disabled', Boolean(item.disabled));
    });

    const center = items.center;
    if (this.owHubCd) {
      const cpct = center ? Math.max(0, Math.min(1, center.cdPct || 0)) : 0;
      this.owHubCd.style.height = `${(cpct * 100).toFixed(0)}%`;
    }
    this.owHub?.classList.toggle('is-active-glow', Boolean(center && center.active));

    if (selectedSlot && items[selectedSlot]) {
      this.owTitle.textContent = items[selectedSlot].short || WHEEL_TITLES[id];
      this.owHint.textContent = items[selectedSlot].cdText
        ? `CD: ${items[selectedSlot].cdText}`
        : items[selectedSlot].desc || items[selectedSlot].name;
    } else if (center) {
      this.owTitle.textContent = `${center.icon || ''} ${center.short || WHEEL_TITLES[id]}`;
      this.owHint.textContent = center.cdText
        ? `Wait ${center.cdText}`
        : this.activeWheel && this.activeWheel.hasDraggedOut
          ? 'Release: Cancel'
          : center.desc || 'Release: Use';
    } else {
      this.owTitle.textContent = WHEEL_TITLES[id] || id;
      this.owHint.textContent = this.activeWheel && this.activeWheel.hasDraggedOut ? 'Release: Cancel' : 'Drag to select';
    }
  }

  _updateWheelDrag(clientX, clientY) {
    if (!this.activeWheel) return;
    const dx = clientX - this.activeWheel.startX;
    const dy = clientY - this.activeWheel.startY;
    const dist = Math.hypot(dx, dy);

    let slot = null;
    if (dist >= 18) {
      this.activeWheel.hasDraggedOut = true;
      const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg >= -135 && deg < -45) slot = 'up';
      else if (deg >= -45 && deg < 45) slot = 'right';
      else if (deg >= 45 && deg < 135) slot = 'down';
      else slot = 'left';
    }
    if (slot !== this.activeWheel.slot) {
      this.activeWheel.slot = slot;
      this._highlightWheelSlot(slot);
      this._refreshWheelData(this.activeWheel.id, slot);
      this.onWheelPreview?.(this.activeWheel.id, slot);
    }
  }

  _highlightWheelSlot(slot) {
    SLOTS.forEach((s) => {
      this.owNodes[s]?.classList.toggle('active', s === slot);
      this.owArms[s]?.classList.toggle('active', s === slot);
    });
  }

  _closeWheel() {
    if (this.activeWheel) {
      this.wheelBtns[this.activeWheel.id]?.classList.remove('is-active');
    }
    this.activeWheel = null;
    this.orangeWheel.classList.add('hidden');
    this._highlightWheelSlot(null);
    this.onWheelPreview?.(null, null);
  }
}
