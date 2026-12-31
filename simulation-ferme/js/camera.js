import * as THREE from 'three';
import { CAMERA_PRESETS } from './config.js?v=26';

// Exact constructed perimeter matching the La Hélinière farm, pond, houses & 10 ha tobacco field
// Ordered clockwise in (x, z) world meters (-Z = North, +Z = South, +X = East, -X = West)
const BASE_PAN_POLYGON = [
  [-44, -26],   // NW behind Ovens A & courtyard containers
  [64, -24],    // NE behind Hangar B east gable
  [68, 36],     // East of Hangar B along Route de La Hélinière
  [52, 145],    // East hedgerow shoulder of tobacco field
  [52, 375],    // SE edge of tobacco field
  [26, 405],    // SE corner of tobacco field
  [-56, 412],   // South edge of tobacco field
  [-152, 386],  // SW edge of tobacco field
  [-192, 316],  // West-South edge of tobacco field
  [-194, 194],  // Far-West edge of tobacco field
  [-174, 114],  // West edge of La Hélinière Pond
  [-136, 78]    // North of La Hélinière houses & garden hedge
];

function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = ((zi > z) !== (zj > z)) &&
      (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function closestPointOnPolygon(x, z, poly) {
  let bestX = x;
  let bestZ = z;
  let bestDistSq = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % poly.length];
    const abx = bx - ax;
    const abz = bz - az;
    const lenSq = abx * abx + abz * abz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (z - az) * abz) / lenSq));
    const px = ax + abx * t;
    const pz = az + abz * t;
    const dx = x - px;
    const dz = z - pz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = px;
      bestZ = pz;
    }
  }
  return { x: bestX, z: bestZ, dist: Math.sqrt(bestDistSq) };
}

export class CameraController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.dom = domElement;

    this.target = new THREE.Vector3(-6, 0, 32);
    this.desiredTarget = this.target.clone();

    // Spherical coordinates relative to target
    this.spherical = new THREE.Spherical(128, 0.92, 0.52);
    this.desiredSpherical = this.spherical.clone();

    this.minRadius = 8;
    this.maxRadius = 235;
    this.minPhi = 0.14;
    this.maxPhi = Math.PI * 0.44;

    this.boundaryPoly = BASE_PAN_POLYGON.map(p => [p[0], p[1]]);
    this.edgeProximity = 0;

    // Multi-pointer tracking (seamless 1-finger orbit + 2-finger pinch-zoom & pan!)
    this.pointers = new Map();
    this.prevCenter = null;
    this.prevPinchDist = 0;
    this.mouseButton = 0;
    this.shiftPan = false;
    this.lastTapTime = 0;

    this.followGetter = null;
    this.keys = new Set();
    this.zoomBlurIntensity = 0;

    this.setPreset('overview', true);
    this._bindEvents();
  }

  setBounds(params) {
    const isDouble = params && params.layoutVariant === 'double_hangar';
    const fieldArea = (params && params.fieldArea) ? params.fieldArea : 10;
    const fScale = Math.max(1.0, Math.sqrt(fieldArea / 10));
    const cx = -68, cz = 240;

    this.boundaryPoly = BASE_PAN_POLYGON.map(([x, z], idx) => {
      let nx = x;
      let nz = z;
      // Extend NE boundary when Setup 4 (2nd Hangar + relocated greenhouse) is active
      if (isDouble && idx === 1) { nx = 166; nz = -52; }
      if (isDouble && idx === 2) { nx = 168; nz = 24; }
      // Expand southern/western field perimeter smoothly if user scales field > 10 ha
      if (fScale > 1.001 && idx >= 3 && idx <= 9) {
        nx = cx + (nx - cx) * fScale;
        nz = cz + (nz - cz) * fScale;
      }
      return [nx, nz];
    });

    this.maxRadius = isDouble ? 265 : 235;
    this.desiredSpherical.radius = Math.min(this.maxRadius, this.desiredSpherical.radius);
    this._clampTarget(this.desiredTarget);
    this._clampTarget(this.target);
  }

  _clampTarget(vec) {
    vec.y = Math.max(0, Math.min(10, vec.y));
    if (!pointInPolygon(vec.x, vec.z, this.boundaryPoly)) {
      const c = closestPointOnPolygon(vec.x, vec.z, this.boundaryPoly);
      vec.x = c.x;
      vec.z = c.z;
    }
  }

  setPreset(name, instant = false) {
    const p = CAMERA_PRESETS[name];
    if (!p) return;
    this.followGetter = null;
    const pos = new THREE.Vector3(...p.pos);
    const tgt = new THREE.Vector3(...p.target);
    const offset = pos.clone().sub(tgt);
    const sph = new THREE.Spherical().setFromVector3(offset);

    // Slightly pull back on narrow portrait phones so the full scene frames cleanly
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
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    return { cx, cy, dist };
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

        // Double-tap on touch gently zooms in
        if (e.pointerType === 'touch') {
          const now = performance.now();
          if (now - this.lastTapTime < 280) {
            this.desiredSpherical.radius = Math.max(this.minRadius, this.desiredSpherical.radius * 0.72);
            this.lastTapTime = 0;
          } else {
            this.lastTapTime = now;
          }
        }
      } else if (this.pointers.size === 2) {
        const m = this._getTwoPointerMetrics();
        this.prevCenter = { x: m.cx, y: m.cy };
        this.prevPinchDist = m.dist;
      }
    });

    window.addEventListener('pointermove', e => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });

      if (this.pointers.size === 1 && this.prevCenter) {
        const dx = e.clientX - this.prevCenter.x;
        const dy = e.clientY - this.prevCenter.y;
        this.prevCenter = { x: e.clientX, y: e.clientY };

        const isPan = e.pointerType === 'mouse' && (this.mouseButton !== 0 || this.shiftPan);
        if (isPan) {
          this.followGetter = null;
          this._pan(dx, dy);
        } else {
          // Smooth 1-finger or left-click orbit
          const sens = e.pointerType === 'touch' ? 0.0072 : 0.0062;
          this.desiredSpherical.theta -= dx * sens;
          this.desiredSpherical.phi = Math.max(
            this.minPhi,
            Math.min(this.maxPhi, this.desiredSpherical.phi - dy * sens * 0.9)
          );
        }
      } else if (this.pointers.size === 2) {
        // Simultaneous 2-finger pinch-to-zoom AND 2-finger pan!
        const m = this._getTwoPointerMetrics();
        if (this.prevPinchDist > 8 && m.dist > 8) {
          const factor = this.prevPinchDist / m.dist;
          this.desiredSpherical.radius = Math.max(
            this.minRadius,
            Math.min(this.maxRadius, this.desiredSpherical.radius * factor)
          );
        }
        if (this.prevCenter) {
          const dx = m.cx - this.prevCenter.x;
          const dy = m.cy - this.prevCenter.y;
          if (Math.hypot(dx, dy) > 0.5) {
            this.followGetter = null;
            this._pan(dx * 1.15, dy * 1.15);
          }
        }
        this.prevCenter = { x: m.cx, y: m.cy };
        this.prevPinchDist = m.dist;
      }
    });

    const onPointerEnd = e => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      // Seamlessly reset anchor so lifting 1 finger from a 2-finger pinch never jumps!
      if (this.pointers.size === 1) {
        const remaining = Array.from(this.pointers.values())[0];
        this.prevCenter = { x: remaining.x, y: remaining.y };
        this.prevPinchDist = 0;
      } else if (this.pointers.size === 2) {
        const m = this._getTwoPointerMetrics();
        this.prevCenter = { x: m.cx, y: m.cy };
        this.prevPinchDist = m.dist;
      } else {
        this.prevCenter = null;
        this.prevPinchDist = 0;
      }
    };

    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);

    this.dom.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = Math.pow(1.0012, e.deltaY);
      this.desiredSpherical.radius = Math.max(
        this.minRadius,
        Math.min(this.maxRadius, this.desiredSpherical.radius * factor)
      );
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
    const panSpeed = this.desiredSpherical.radius * 0.0016;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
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

    const alpha = 1 - Math.exp(-8.0 * dt);
    const prevRad = this.spherical.radius;
    const prevTgtDist = this.target.distanceTo(this.desiredTarget);
    this.target.lerp(this.desiredTarget, alpha);
    this._clampTarget(this.target);
    this.spherical.radius += (this.desiredSpherical.radius - this.spherical.radius) * alpha;
    this.spherical.phi += (this.desiredSpherical.phi - this.spherical.phi) * alpha;

    // Measure proximity to the outer red boundary so mist & peripheral blur soften outer edges
    const edgeInfo = closestPointOnPolygon(this.target.x, this.target.z, this.boundaryPoly);
    const edgeNear = Math.max(0, Math.min(1, 1 - edgeInfo.dist / 36));
    this.edgeProximity += (edgeNear - this.edgeProximity) * Math.min(1, dt * 6);

    // Track live zoom / camera-fly velocity for smooth optical zoom blur!
    const radDelta = Math.abs(this.spherical.radius - prevRad) / Math.max(0.008, dt);
    const zoomFactor = Math.min(1, (radDelta / 65) + (prevTgtDist > 8 ? Math.min(0.65, prevTgtDist / 120) : 0));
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
