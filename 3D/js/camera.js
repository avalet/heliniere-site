import * as THREE from 'three';
import { CAMERA_PRESETS, WORLD_CAMERA_PRESETS } from './config.js?v=3d1';

const WORLD_PAN_RADIUS = 1040;

export class CameraController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.dom = domElement;

    this.target = new THREE.Vector3(0, 0, 0);
    this.desiredTarget = this.target.clone();

    this.spherical = new THREE.Spherical(820, 0.85, 0.55);
    this.desiredSpherical = this.spherical.clone();

    this.minRadius = 10;
    this.maxRadius = 2100;
    this.minPhi = 0.03; // Near-orthographic top-down map inspection!
    this.maxPhi = Math.PI * 0.475;

    this.heightProvider = null;
    this.farmTransformFn = null;
    this.edgeProximity = 0;

    this.pointers = new Map();
    this.prevCenter = null;
    this.prevPinchDist = 0;
    this.prevPinchAngle = 0;
    this.mouseButton = 0;
    this.shiftPan = false;
    this.lastTapTime = 0;
    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._hitA = new THREE.Vector3();
    this._hitB = new THREE.Vector3();

    this.followGetter = null;
    this.keys = new Set();
    this.zoomBlurIntensity = 0;

    this.setWorldPreset('worldOverview', true);
    this._bindEvents();
  }

  setHeightProvider(fn) {
    this.heightProvider = fn;
  }

  setFarmTransformFn(fn) {
    this.farmTransformFn = fn;
  }

  // Compatibility no-op for legacy farm simulation code
  setBounds() {
    this.maxRadius = 2100;
  }

  _clampTarget(vec) {
    const dist = Math.hypot(vec.x, vec.z);
    if (dist > WORLD_PAN_RADIUS) {
      const s = WORLD_PAN_RADIUS / dist;
      vec.x *= s;
      vec.z *= s;
    }
    const groundY = this.heightProvider ? this.heightProvider(vec.x, vec.z) : 0;
    vec.y = Math.max(groundY - 2, Math.min(groundY + 18, vec.y));
  }

  setWorldPreset(name, instant = false) {
    const p = WORLD_CAMERA_PRESETS[name];
    if (!p) return;
    this.followGetter = null;
    const pos = new THREE.Vector3(...p.pos);
    const tgt = new THREE.Vector3(...p.target);
    if (this.heightProvider) {
      tgt.y = this.heightProvider(tgt.x, tgt.z);
      pos.y += tgt.y;
    }
    const offset = pos.clone().sub(tgt);
    const sph = new THREE.Spherical().setFromVector3(offset);

    if (window.innerWidth < window.innerHeight && window.innerWidth < 768) {
      sph.radius = Math.min(this.maxRadius, sph.radius * 1.28);
    }

    this.desiredTarget.copy(tgt);
    this._clampTarget(this.desiredTarget);
    this.desiredSpherical.copy(sph);

    if (instant) {
      this.target.copy(this.desiredTarget);
      this.spherical.copy(sph);
      this._apply();
    }
  }

  setPreset(name, instant = false) {
    if (WORLD_CAMERA_PRESETS[name]) {
      return this.setWorldPreset(name, instant);
    }
    const p = CAMERA_PRESETS[name];
    if (!p) return;
    this.followGetter = null;

    let pos = new THREE.Vector3(...p.pos);
    let tgt = new THREE.Vector3(...p.target);
    if (this.farmTransformFn) {
      pos = this.farmTransformFn(pos);
      tgt = this.farmTransformFn(tgt);
    }

    const offset = pos.clone().sub(tgt);
    const sph = new THREE.Spherical().setFromVector3(offset);

    if (window.innerWidth < window.innerHeight && window.innerWidth < 768) {
      sph.radius = Math.min(this.maxRadius, sph.radius * 1.24);
    }

    this.desiredTarget.copy(tgt);
    this._clampTarget(this.desiredTarget);
    this.desiredSpherical.copy(sph);

    if (instant) {
      this.target.copy(this.desiredTarget);
      this.spherical.copy(sph);
      this._apply();
    }
  }

  setFollow(getter, radius = 24, phi = 1.02) {
    this.followGetter = getter;
    const portraitBoost = (window.innerWidth < window.innerHeight && window.innerWidth < 768) ? 1.2 : 1.0;
    this.desiredSpherical.radius = radius * portraitBoost;
    this.desiredSpherical.phi = phi;
  }

  stopFollow() {
    this.followGetter = null;
  }

  _getTwoPointerMetrics() {
    const pts = Array.from(this.pointers.values());
    const cx = (pts[0].x + pts[1].x) * 0.5;
    const cy = (pts[0].y + pts[1].y) * 0.5;
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    return { cx, cy, dist, angle };
  }

  _screenToGround(clientX, clientY, outVec) {
    const rect = this.dom.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    this._ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.camera.updateMatrixWorld();
    this._raycaster.setFromCamera(this._ndc, this.camera);

    const baseY = this.heightProvider ? this.heightProvider(this.target.x, this.target.z) : this.target.y;
    this._plane.constant = -baseY;
    if (!this._raycaster.ray.intersectPlane(this._plane, outVec)) return false;

    // Refine once on sloped terrain for accurate hillside anchoring
    if (this.heightProvider) {
      const gy = this.heightProvider(outVec.x, outVec.z);
      this._plane.constant = -gy;
      this._raycaster.ray.intersectPlane(this._plane, outVec);
    }

    // Clamp extreme horizon ray hits so near-sky touches stay stable
    const maxOffset = Math.max(120, this.spherical.radius * 3.0);
    const ox = outVec.x - this.target.x;
    const oz = outVec.z - this.target.z;
    const oDist = Math.hypot(ox, oz);
    if (oDist > maxOffset) {
      const s = maxOffset / oDist;
      outVec.x = this.target.x + ox * s;
      outVec.z = this.target.z + oz * s;
    }
    return true;
  }

  _zoomAtScreenPoint(clientX, clientY, factor) {
    const oldRadius = this.desiredSpherical.radius;
    const newRadius = Math.max(this.minRadius, Math.min(this.maxRadius, oldRadius * factor));
    const appliedRatio = newRadius / Math.max(1e-4, oldRadius);
    this.desiredSpherical.radius = newRadius;

    if (Math.abs(appliedRatio - 1) > 1e-4 && this._screenToGround(clientX, clientY, this._hitA)) {
      this.followGetter = null;
      const t = 1 - appliedRatio;
      this.desiredTarget.x += (this._hitA.x - this.desiredTarget.x) * t;
      this.desiredTarget.z += (this._hitA.z - this.desiredTarget.z) * t;
      this._clampTarget(this.desiredTarget);
    }
  }

  _bindEvents() {
    this.dom.style.touchAction = 'none';
    this.dom.addEventListener('contextmenu', e => e.preventDefault());

    this.dom.addEventListener('pointerdown', e => {
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
      this.dom.setPointerCapture?.(e.pointerId);

      if (this.pointers.size === 1) {
        this.mouseButton = e.button;
        this.shiftPan = e.shiftKey;
        this.prevCenter = { x: e.clientX, y: e.clientY };

        if (e.pointerType === 'touch') {
          const now = performance.now();
          if (now - this.lastTapTime < 280) {
            this._zoomAtScreenPoint(e.clientX, e.clientY, 0.68);
            this.lastTapTime = 0;
          } else {
            this.lastTapTime = now;
          }
        }
      } else if (this.pointers.size === 2) {
        const m = this._getTwoPointerMetrics();
        this.prevCenter = { x: m.cx, y: m.cy };
        this.prevPinchDist = m.dist;
        this.prevPinchAngle = m.angle;
      }
    });

    window.addEventListener('pointermove', e => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });

      if (this.pointers.size === 1 && this.prevCenter) {
        const prevX = this.prevCenter.x;
        const prevY = this.prevCenter.y;
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        this.prevCenter = { x: e.clientX, y: e.clientY };

        // Touch: 1-finger swipe = pan; Mouse: right/middle/Shift drag = pan, left drag = spin
        const isPan = e.pointerType === 'touch' || (e.pointerType === 'mouse' && (this.mouseButton !== 0 || this.shiftPan));
        if (isPan) {
          this.followGetter = null;
          if (
            e.pointerType === 'touch' &&
            this._screenToGround(prevX, prevY, this._hitA) &&
            this._screenToGround(e.clientX, e.clientY, this._hitB)
          ) {
            const gx = this._hitA.x - this._hitB.x;
            const gz = this._hitA.z - this._hitB.z;
            const stepMax = Math.max(25, this.spherical.radius * 0.45);
            const gDist = Math.hypot(gx, gz);
            if (gDist > 0 && gDist < stepMax) {
              this.desiredTarget.x += gx;
              this.desiredTarget.z += gz;
              this._clampTarget(this.desiredTarget);
            } else {
              this._pan(dx, dy);
            }
          } else {
            this._pan(dx, dy);
          }
        } else {
          const sens = 0.0062;
          this.desiredSpherical.theta -= dx * sens;
          this.desiredSpherical.phi = Math.max(
            this.minPhi,
            Math.min(this.maxPhi, this.desiredSpherical.phi - dy * sens * 0.9)
          );
        }
      } else if (this.pointers.size === 2) {
        const m = this._getTwoPointerMetrics();

        // Pinch-to-zoom anchored directly at the midpoint between both fingers
        if (this.prevPinchDist > 8 && m.dist > 8) {
          const factor = this.prevPinchDist / m.dist;
          this._zoomAtScreenPoint(m.cx, m.cy, factor);
        }

        // Two-finger twist + two-finger drag = spin (yaw) & tilt (pitch)
        let dAngle = m.angle - this.prevPinchAngle;
        while (dAngle > Math.PI) dAngle -= Math.PI * 2;
        while (dAngle < -Math.PI) dAngle += Math.PI * 2;
        if (Math.abs(dAngle) > 0.002 && Math.abs(dAngle) < 0.8) {
          this.desiredSpherical.theta += dAngle * 1.1;
        }

        if (this.prevCenter) {
          const dx = m.cx - this.prevCenter.x;
          const dy = m.cy - this.prevCenter.y;
          const sens = 0.0065;
          if (Math.hypot(dx, dy) > 0.5) {
            this.desiredSpherical.theta -= dx * sens;
            this.desiredSpherical.phi = Math.max(
              this.minPhi,
              Math.min(this.maxPhi, this.desiredSpherical.phi - dy * sens * 0.88)
            );
          }
        }

        this.prevCenter = { x: m.cx, y: m.cy };
        this.prevPinchDist = m.dist;
        this.prevPinchAngle = m.angle;
      }
    });

    const onPointerEnd = e => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size === 1) {
        const remaining = Array.from(this.pointers.values())[0];
        this.prevCenter = { x: remaining.x, y: remaining.y };
        this.prevPinchDist = 0;
        this.prevPinchAngle = 0;
      } else if (this.pointers.size === 2) {
        const m = this._getTwoPointerMetrics();
        this.prevCenter = { x: m.cx, y: m.cy };
        this.prevPinchDist = m.dist;
        this.prevPinchAngle = m.angle;
      } else {
        this.prevCenter = null;
        this.prevPinchDist = 0;
        this.prevPinchAngle = 0;
      }
    };

    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);

    this.dom.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = Math.pow(1.0012, e.deltaY);
      this._zoomAtScreenPoint(e.clientX, e.clientY, factor);
    }, { passive: false });

    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', e => {
      this.keys.delete(e.code);
    });
  }

  _pan(dx, dy) {
    const panSpeed = this.desiredSpherical.radius * 0.00145;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 1e-6) {
      forward.set(-Math.sin(this.spherical.theta), 0, -Math.cos(this.spherical.theta));
    }
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    this.desiredTarget.addScaledVector(right, -dx * panSpeed);
    this.desiredTarget.addScaledVector(forward, dy * panSpeed);
    this._clampTarget(this.desiredTarget);
  }

  update(dt) {
    let kx = 0, kz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kz += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kz -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (kx !== 0 || kz !== 0) {
      this.followGetter = null;
      const spd = this.desiredSpherical.radius * 0.65 * dt;
      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      forward.y = 0;
      if (forward.lengthSq() < 1e-6) {
        forward.set(-Math.sin(this.spherical.theta), 0, -Math.cos(this.spherical.theta));
      }
      forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
      this.desiredTarget.addScaledVector(right, kx * spd);
      this.desiredTarget.addScaledVector(forward, kz * spd);
      this._clampTarget(this.desiredTarget);
    }

    if (this.followGetter) {
      const p = this.followGetter();
      if (p) {
        this.desiredTarget.set(p.x, p.y + 1.8, p.z);
        this._clampTarget(this.desiredTarget);
      }
    } else {
      this._clampTarget(this.desiredTarget);
    }

    const alpha = 1 - Math.exp(-8.5 * dt);
    const prevRad = this.spherical.radius;
    const prevTgtDist = this.target.distanceTo(this.desiredTarget);
    this.target.lerp(this.desiredTarget, alpha);
    this._clampTarget(this.target);
    this.spherical.radius += (this.desiredSpherical.radius - this.spherical.radius) * alpha;
    this.spherical.phi += (this.desiredSpherical.phi - this.spherical.phi) * alpha;

    const rDist = Math.hypot(this.target.x, this.target.z);
    const edgeNear = Math.max(0, Math.min(1, (rDist - (WORLD_PAN_RADIUS - 140)) / 140));
    this.edgeProximity += (edgeNear - this.edgeProximity) * Math.min(1, dt * 6);

    const radDelta = Math.abs(this.spherical.radius - prevRad) / Math.max(0.008, dt);
    const zoomFactor = Math.min(1, (radDelta / 220) + (prevTgtDist > 20 ? Math.min(0.45, prevTgtDist / 280) : 0));
    this.zoomBlurIntensity += (zoomFactor - this.zoomBlurIntensity) * Math.min(1, dt * 7);

    let dTheta = this.desiredSpherical.theta - this.spherical.theta;
    while (dTheta > Math.PI) dTheta -= Math.PI * 2;
    while (dTheta < -Math.PI) dTheta += Math.PI * 2;
    this.spherical.theta += dTheta * alpha;

    this._apply();
  }

  _apply() {
    const offset = new THREE.Vector3().setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(offset);
    this.camera.lookAt(this.target);
  }
}
