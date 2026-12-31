import * as THREE from 'three';
import { CAMERA_PRESETS } from './config.js';

export class CameraController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.dom = domElement;

    this.target = new THREE.Vector3(-6, 0, 32);
    this.desiredTarget = this.target.clone();

    // Spherical coordinates relative to target
    this.spherical = new THREE.Spherical(128, 0.92, 0.52);
    this.desiredSpherical = this.spherical.clone();

    this.minRadius = 9;
    this.maxRadius = 290;
    this.minPhi = 0.14;
    this.maxPhi = Math.PI * 0.47;

    this.dragging = false;
    this.dragMode = 'orbit'; // 'orbit' | 'pan'
    this.prevX = 0;
    this.prevY = 0;
    this.touchDist = 0;

    this.followGetter = null;
    this.keys = new Set();

    this.setPreset('overview', true);
    this._bindEvents();
  }

  setPreset(name, instant = false) {
    const p = CAMERA_PRESETS[name];
    if (!p) return;
    this.followGetter = null;
    const pos = new THREE.Vector3(...p.pos);
    const tgt = new THREE.Vector3(...p.target);
    const offset = pos.clone().sub(tgt);
    const sph = new THREE.Spherical().setFromVector3(offset);

    this.desiredTarget.copy(tgt);
    this.desiredSpherical.copy(sph);

    if (instant) {
      this.target.copy(tgt);
      this.spherical.copy(sph);
      this._apply();
    }
  }

  setFollow(getter, radius = 24, phi = 1.02) {
    this.followGetter = getter;
    this.desiredSpherical.radius = radius;
    this.desiredSpherical.phi = phi;
  }

  stopFollow() {
    this.followGetter = null;
  }

  _bindEvents() {
    this.dom.addEventListener('contextmenu', e => e.preventDefault());

    this.dom.addEventListener('pointerdown', e => {
      if (e.button === 0 && !e.shiftKey) {
        this.dragMode = 'orbit';
      } else {
        this.dragMode = 'pan';
      }
      this.dragging = true;
      this.prevX = e.clientX;
      this.prevY = e.clientY;
      this.dom.setPointerCapture?.(e.pointerId);
    });

    window.addEventListener('pointermove', e => {
      if (!this.dragging) return;
      const dx = e.clientX - this.prevX;
      const dy = e.clientY - this.prevY;
      this.prevX = e.clientX;
      this.prevY = e.clientY;

      if (this.dragMode === 'orbit') {
        this.desiredSpherical.theta -= dx * 0.0062;
        this.desiredSpherical.phi = Math.max(
          this.minPhi,
          Math.min(this.maxPhi, this.desiredSpherical.phi - dy * 0.0055)
        );
      } else {
        this.followGetter = null;
        this._pan(dx, dy);
      }
    });

    window.addEventListener('pointerup', () => {
      this.dragging = false;
    });

    this.dom.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = Math.pow(1.0012, e.deltaY);
      this.desiredSpherical.radius = Math.max(
        this.minRadius,
        Math.min(this.maxRadius, this.desiredSpherical.radius * factor)
      );
    }, { passive: false });

    // Pinch zoom for mobile/tablet
    this.dom.addEventListener('touchstart', e => {
      if (e.touches.length === 2) {
        this.touchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    }, { passive: true });

    this.dom.addEventListener('touchmove', e => {
      if (e.touches.length === 2) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (this.touchDist > 0) {
          const factor = this.touchDist / Math.max(10, d);
          this.desiredSpherical.radius = Math.max(
            this.minRadius,
            Math.min(this.maxRadius, this.desiredSpherical.radius * factor)
          );
        }
        this.touchDist = d;
      }
    }, { passive: true });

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
    this.desiredTarget.y = Math.max(0, Math.min(10, this.desiredTarget.y));
  }

  update(dt) {
    // Keyboard WASD / Arrow panning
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
    }

    if (this.followGetter) {
      const p = this.followGetter();
      if (p) {
        this.desiredTarget.set(p.x, p.y + 1.8, p.z);
      }
    }

    const alpha = 1 - Math.exp(-7.5 * dt);
    this.target.lerp(this.desiredTarget, alpha);
    this.spherical.radius += (this.desiredSpherical.radius - this.spherical.radius) * alpha;
    this.spherical.phi += (this.desiredSpherical.phi - this.spherical.phi) * alpha;

    // Shortest-angle lerp for theta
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
