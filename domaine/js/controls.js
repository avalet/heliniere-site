/* Multi-Touch & Desktop OrbitControls (Zero External Dependencies) */
import * as THREE from "three";

export class OrbitControls {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.target = new THREE.Vector3(0, 0, 0);

    this.enabled = true;
    this.enableDamping = true;
    this.dampingFactor = 0.1;
    this.autoRotate = false;
    this.autoRotateSpeed = 0.6;
    this.minDistance = 6;
    this.maxDistance = 135;
    this.minPolarAngle = 0.22;
    this.maxPolarAngle = Math.PI / 2.08;
    this.bounds = 68;

    // On touch devices, 1-finger drag pans smoothly by default (toggleable to "orbit")
    this.touchOneFingerMode = "pan";
    // Gesture tracking for tap vs drag detection in main.js
    this.wasMultiTouch = false;
    this.totalDragDist = 0;

    this._spherical = new THREE.Spherical();
    this._targetSpherical = new THREE.Spherical();
    this._offset = new THREE.Vector3();
    this._panOffset = new THREE.Vector3();
    this._pointers = new Map();

    this._prevPinch = 0;
    this._prevAngle = 0;
    this._prevMid = { x: 0, y: 0 };
    this._dragging = false;
    this._mode = "orbit"; // orbit | pan
    this._lastX = 0;
    this._lastY = 0;

    // Reusable objects for zoom-at-point raycasting
    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._hitPt = new THREE.Vector3();

    this._syncFromCamera();

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onWheel = this._handleWheel.bind(this);
    this._onContext = (e) => e.preventDefault();

    domElement.addEventListener("pointerdown", this._onPointerDown);
    window.addEventListener("pointermove", this._onPointerMove);
    window.addEventListener("pointerup", this._onPointerUp);
    window.addEventListener("pointercancel", this._onPointerUp);
    domElement.addEventListener("wheel", this._onWheel, { passive: false });
    domElement.addEventListener("contextmenu", this._onContext);
  }

  _syncFromCamera() {
    this._offset.copy(this.camera.position).sub(this.target);
    this._spherical.setFromVector3(this._offset);
    this._targetSpherical.copy(this._spherical);
  }

  _reanchorTwoFinger() {
    const pts = [...this._pointers.values()];
    if (pts.length < 2) return;
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    this._prevPinch = Math.hypot(dx, dy);
    this._prevAngle = Math.atan2(dy, dx);
    this._prevMid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
  }

  _applyPan(dx, dy, scaleMult = 1.0) {
    const panSpeed = this._spherical.radius * 0.00145 * scaleMult;
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
    // UP x RIGHT points along the ground toward where the camera is looking (+fwd = into screen)
    const fwd = new THREE.Vector3().crossVectors(this.camera.up, right);
    right.y = 0;
    if (right.lengthSq() > 0) right.normalize();
    fwd.y = 0;
    if (fwd.lengthSq() > 0) fwd.normalize();
    // Map-grab pan: drag right -> move left (-right); drag down (dy>0) -> move forward (+fwd)
    this._panOffset.addScaledVector(right, -dx * panSpeed);
    this._panOffset.addScaledVector(fwd, dy * panSpeed);
  }

  _screenToGround(clientX, clientY) {
    const rect = this.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this._ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._ndc, this.camera);
    // Plane y = target.y (plane.constant = -target.y)
    this._groundPlane.constant = -this.target.y;
    const dirY = this._raycaster.ray.direction.y;
    if (Math.abs(dirY) < 0.04) return null;
    const hit = this._raycaster.ray.intersectPlane(this._groundPlane, this._hitPt);
    if (!hit) return null;
    // Ensure hit is in front of camera
    if (hit.clone().sub(this.camera.position).dot(this._raycaster.ray.direction) <= 0) return null;
    hit.x = THREE.MathUtils.clamp(hit.x, -this.bounds, this.bounds);
    hit.z = THREE.MathUtils.clamp(hit.z, -this.bounds, this.bounds);
    return hit;
  }

  _applyZoomAtPoint(scaleRatio, clientX, clientY) {
    const oldR = this._targetSpherical.radius;
    const newR = THREE.MathUtils.clamp(oldR * scaleRatio, this.minDistance, this.maxDistance);
    if (Math.abs(newR - oldR) < 1e-4) return;
    const zoomFactor = newR / oldR;
    this._targetSpherical.radius = newR;
    const anchor = this._screenToGround(clientX, clientY);
    if (anchor) {
      const dx = (anchor.x - (this.target.x + this._panOffset.x)) * (1 - zoomFactor);
      const dz = (anchor.z - (this.target.z + this._panOffset.z)) * (1 - zoomFactor);
      this._panOffset.x += dx;
      this._panOffset.z += dz;
    }
  }

  syncExternalPointers(pointerMap) {
    this._pointers.clear();
    if (!pointerMap) return;
    for (const [id, pt] of pointerMap.entries()) {
      this._pointers.set(id, { x: pt.x, y: pt.y, type: pt.type || "touch" });
    }
    if (this._pointers.size >= 2) {
      this.wasMultiTouch = true;
      this._dragging = true;
      this._reanchorTwoFinger();
    } else if (this._pointers.size === 1) {
      const rem = [...this._pointers.values()][0];
      this._dragging = true;
      this._lastX = rem.x;
      this._lastY = rem.y;
      this._mode = rem.type === "touch" ? this.touchOneFingerMode : "orbit";
      this._prevPinch = 0;
    }
  }

  _handlePointerDown(e) {
    if (!this.enabled) return;
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });

    if (this._pointers.size === 1) {
      this._dragging = true;
      this.wasMultiTouch = false;
      this.totalDragDist = 0;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      if (e.pointerType === "touch") {
        this._mode = this.touchOneFingerMode;
      } else {
        this._mode = (e.button === 1 || e.button === 2 || e.shiftKey) ? "pan" : "orbit";
      }
    } else if (this._pointers.size === 2) {
      this.wasMultiTouch = true;
      this._dragging = true;
      this._reanchorTwoFinger();
    }
  }

  _handlePointerMove(e) {
    if (!this.enabled || !this._pointers.has(e.pointerId)) return;
    const prev = this._pointers.get(e.pointerId);
    this.totalDragDist += Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });

    if (this._pointers.size >= 2) {
      const pts = [...this._pointers.values()];
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const mid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };

      // 1. Pinch zoom anchored at finger midpoint
      const pinchDelta = Math.abs(dist - this._prevPinch);
      if (this._prevPinch > 8 && dist > 8) {
        this._applyZoomAtPoint(this._prevPinch / dist, mid.x, mid.y);
      }

      // 2. Two-finger horizontal drag -> yaw rotation; vertical drag -> pitch tilt (no twist/crossing)
      const mdx = mid.x - this._prevMid.x;
      const mdy = mid.y - this._prevMid.y;
      const rotDamp = pinchDelta > 12 ? 0.35 : 1.0;
      if (Math.hypot(mdx, mdy) < 90) {
        this._targetSpherical.theta -= mdx * 0.0062 * rotDamp;
        // 3. Two-finger vertical drag -> looking angle down vs up (pitch phi)
        this._targetSpherical.phi = THREE.MathUtils.clamp(
          this._targetSpherical.phi - mdy * 0.0055 * rotDamp,
          this.minPolarAngle,
          this.maxPolarAngle
        );
      }

      this._prevPinch = dist;
      this._prevAngle = angle;
      this._prevMid = mid;
      return;
    }

    if (!this._dragging) return;
    const dx = e.clientX - this._lastX;
    const dy = e.clientY - this._lastY;
    this._lastX = e.clientX;
    this._lastY = e.clientY;

    if (this._mode === "orbit") {
      this._targetSpherical.theta -= dx * 0.0058;
      this._targetSpherical.phi = THREE.MathUtils.clamp(
        this._targetSpherical.phi - dy * 0.0052,
        this.minPolarAngle,
        this.maxPolarAngle
      );
    } else {
      this._applyPan(dx, dy, e.pointerType === "touch" ? 1.25 : 1.0);
    }
  }

  _handlePointerUp(e) {
    this._pointers.delete(e.pointerId);
    if (this._pointers.size === 1) {
      // Smoothly re-anchor remaining finger so there is zero jump
      const rem = [...this._pointers.values()][0];
      this._lastX = rem.x;
      this._lastY = rem.y;
      this._prevPinch = 0;
    } else if (this._pointers.size === 0) {
      this._dragging = false;
      this._prevPinch = 0;
    }
  }

  cancelActiveDrag() {
    this._pointers.clear();
    this._dragging = false;
    this._prevPinch = 0;
  }

  _handleWheel(e) {
    e.preventDefault();
    const scale = e.deltaY > 0 ? 1.09 : 0.91;
    this._applyZoomAtPoint(scale, e.clientX, e.clientY);
  }

  update() {
    if (this.autoRotate && !this._dragging) {
      this._targetSpherical.theta += this.autoRotateSpeed * 0.003;
    }
    const f = this.enableDamping ? this.dampingFactor : 1.0;
    this._spherical.radius += (this._targetSpherical.radius - this._spherical.radius) * f;
    this._spherical.theta += (this._targetSpherical.theta - this._spherical.theta) * f;
    this._spherical.phi += (this._targetSpherical.phi - this._spherical.phi) * f;

    this.target.addScaledVector(this._panOffset, f);
    this._panOffset.multiplyScalar(1 - f);

    // Keep estate target inside playable grounds
    this.target.x = THREE.MathUtils.clamp(this.target.x, -this.bounds, this.bounds);
    this.target.z = THREE.MathUtils.clamp(this.target.z, -this.bounds, this.bounds);

    this._offset.setFromSpherical(this._spherical);
    this.camera.position.copy(this.target).add(this._offset);
    this.camera.lookAt(this.target);
  }

  dispose() {
    this.domElement.removeEventListener("pointerdown", this._onPointerDown);
    window.removeEventListener("pointermove", this._onPointerMove);
    window.removeEventListener("pointerup", this._onPointerUp);
    window.removeEventListener("pointercancel", this._onPointerUp);
    this.domElement.removeEventListener("wheel", this._onWheel);
    this.domElement.removeEventListener("contextmenu", this._onContext);
  }
}
