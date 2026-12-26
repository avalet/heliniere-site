/* Lightweight Self-Contained OrbitControls (Zero External Dependencies) */
import * as THREE from "three";

export class OrbitControls {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.target = new THREE.Vector3(0, 0, 0);

    this.enableDamping = true;
    this.dampingFactor = 0.08;
    this.autoRotate = false;
    this.autoRotateSpeed = 0.6;
    this.minDistance = 6;
    this.maxDistance = 140;
    this.minPolarAngle = 0.12;
    this.maxPolarAngle = Math.PI / 2.06;

    this._spherical = new THREE.Spherical();
    this._targetSpherical = new THREE.Spherical();
    this._offset = new THREE.Vector3();
    this._panOffset = new THREE.Vector3();
    this._pointers = new Map();
    this._prevPinch = 0;
    this._dragging = false;
    this._mode = "orbit"; // orbit | pan
    this._lastX = 0;
    this._lastY = 0;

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

  _handlePointerDown(e) {
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this._pointers.size === 1) {
      this._dragging = true;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      this._mode = (e.button === 1 || e.button === 2 || e.shiftKey) ? "pan" : "orbit";
    } else if (this._pointers.size === 2) {
      const pts = [...this._pointers.values()];
      this._prevPinch = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  }

  _handlePointerMove(e) {
    if (!this._pointers.has(e.pointerId)) return;
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this._pointers.size === 2) {
      const pts = [...this._pointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this._prevPinch > 0) {
        const ratio = this._prevPinch / Math.max(10, dist);
        this._targetSpherical.radius = THREE.MathUtils.clamp(
          this._targetSpherical.radius * ratio,
          this.minDistance,
          this.maxDistance
        );
      }
      this._prevPinch = dist;
      return;
    }

    if (!this._dragging) return;
    const dx = e.clientX - this._lastX;
    const dy = e.clientY - this._lastY;
    this._lastX = e.clientX;
    this._lastY = e.clientY;

    if (this._mode === "orbit") {
      this._targetSpherical.theta -= dx * 0.0055;
      this._targetSpherical.phi = THREE.MathUtils.clamp(
        this._targetSpherical.phi - dy * 0.005,
        this.minPolarAngle,
        this.maxPolarAngle
      );
    } else {
      const panSpeed = this._spherical.radius * 0.0014;
      const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
      const fwd = new THREE.Vector3().crossVectors(this.camera.up, right);
      right.y = 0;
      right.normalize();
      fwd.y = 0;
      fwd.normalize();
      this._panOffset.addScaledVector(right, -dx * panSpeed);
      this._panOffset.addScaledVector(fwd, -dy * panSpeed);
    }
  }

  _handlePointerUp(e) {
    this._pointers.delete(e.pointerId);
    if (this._pointers.size < 2) this._prevPinch = 0;
    if (this._pointers.size === 0) this._dragging = false;
  }

  _handleWheel(e) {
    e.preventDefault();
    const scale = e.deltaY > 0 ? 1.09 : 0.91;
    this._targetSpherical.radius = THREE.MathUtils.clamp(
      this._targetSpherical.radius * scale,
      this.minDistance,
      this.maxDistance
    );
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
