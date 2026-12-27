// Battlefield-Style First-Person Player Controller (Dublin 4 Street Physics + Boundary Clamp)
import * as THREE from 'three';
import { clampToDublin4, getDublin4SectorName } from './dublin4_lock.js';

export const STANCES = {
  stand:  { id: 'stand',  label: 'STAND',  eyeH: 1.72, bodyH: 1.85, speed: 4.8 },
  crouch: { id: 'crouch', label: 'CROUCH', eyeH: 1.12, bodyH: 1.25, speed: 2.8 },
  prone:  { id: 'prone',  label: 'PRONE',  eyeH: 0.58, bodyH: 0.72, speed: 1.5 },
};

export class BattlefieldFPSPlayer {
  constructor(physics, perimeter, audio, groundY = 4.68) {
    this.physics = physics;
    this.perimeter = perimeter;
    this.audio = audio;
    this.groundY = groundY;

    this.pos = new THREE.Vector3(-25, groundY + 0.14, 88);
    this.vel = new THREE.Vector3();
    this.yaw = 0.0;
    this.pitch = 0.0;
    this.velY = 0;
    this.grounded = true;
    this.stance = 'stand';
    this.eyeHeight = STANCES.stand.eyeH;
    this.speed = 0;
    this.sprinting = false;
    this.inWater = false;
    this.stepAccum = 0;
    this.landingDip = 0;
    this.headBobPhase = 0;

    // Boundary telemetry
    this.nearEdgeDist = 100;
    this.boundaryClamped = false;
    this.sectorName = getDublin4SectorName(this.pos.x, this.pos.z);
    this._lastBeepTs = 0;
  }

  teleport(x, z, yaw = 0) {
    const p = { x, z };
    clampToDublin4(p, 3.0);
    const sy = this.physics ? this.physics.getSurfaceY(p.x, p.z, false) : (this.groundY + 0.14);
    this.pos.set(p.x, sy, p.z);
    if (this.physics) this.physics.resolveBuildingCollision(this.pos, 0.44, this.pos.y, this.pos.y + 1.85);
    if (this.perimeter) this.perimeter.resolveBarricadeCollision(this.pos, 0.44);
    this.yaw = yaw;
    this.pitch = 0;
    this.vel.set(0, 0, 0);
    this.velY = 0;
    this.grounded = true;
    this.sectorName = getDublin4SectorName(this.pos.x, this.pos.z);
  }

  cycleStance() {
    if (this.stance === 'stand') this.stance = 'crouch';
    else if (this.stance === 'crouch') this.stance = 'prone';
    else this.stance = 'stand';
    if (this.audio) this.audio.playUiTick();
    return this.stance;
  }

  toggleCrouch() {
    this.stance = this.stance === 'crouch' ? 'stand' : 'crouch';
    if (this.audio) this.audio.playUiTick();
  }

  toggleProne() {
    this.stance = this.stance === 'prone' ? 'stand' : 'prone';
    if (this.audio) this.audio.playUiTick();
  }

  jump() {
    if (this.stance !== 'stand') {
      this.stance = 'stand';
      return;
    }
    if (!this.grounded) return;
    this.velY = 7.4;
    this.grounded = false;
  }

  applyLook(dYaw, dPitch) {
    this.yaw -= dYaw;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dPitch, -1.32, 1.32);
  }

  update(dt, input, isAds, camera) {
    const st = STANCES[this.stance];
    const inLen = Math.hypot(input.right, input.forward);
    const normF = inLen > 1 ? input.forward / inLen : input.forward;
    const normR = inLen > 1 ? input.right / inLen : input.right;

    const wantSprint = input.sprint && !isAds && this.stance === 'stand' && normF > 0.35 && inLen > 0.2;
    this.sprinting = wantSprint;

    let moveSpd = st.speed;
    if (wantSprint) moveSpd = 7.9;
    else if (isAds) moveSpd = Math.min(moveSpd, 2.6);
    if (this.inWater) moveSpd *= 0.65;

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    const tgtVx = (fwdX * normF + rightX * normR) * moveSpd;
    const tgtVz = (fwdZ * normF + rightZ * normR) * moveSpd;
    const accel = this.grounded ? 14.0 : 4.2;
    this.vel.x += (tgtVx - this.vel.x) * Math.min(1, dt * accel);
    this.vel.z += (tgtVz - this.vel.z) * Math.min(1, dt * accel);

    const prevX = this.pos.x;
    const prevZ = this.pos.z;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;

    // Prevent dropping off deep quay walls into Liffey/Grand Canal Basin
    if (this.physics && this.physics.getWaterInfo) {
      const wi = this.physics.getWaterInfo(this.pos.x, this.pos.z);
      if (wi.inWater && (wi.type === 'river_liffey' || wi.type === 'grand_canal' || wi.type === 'royal_canal')) {
        this.pos.x = prevX;
        this.pos.z = prevZ;
        this.vel.x *= 0.2;
        this.vel.z *= 0.2;
      } else {
        this.inWater = !!wi.inWater;
      }
    }

    // Smooth wall-sliding against Dublin buildings & Battlefield perimeter barricades
    if (this.physics) this.physics.resolveBuildingCollision(this.pos, 0.44, this.pos.y, this.pos.y + st.bodyH);
    if (this.perimeter) this.perimeter.resolveBarricadeCollision(this.pos, 0.44);

    // Hard clamp strictly to Dublin 4 playable zone
    const boundRes = clampToDublin4(this.pos, 2.0);
    this.boundaryClamped = boundRes.clamped;
    this.nearEdgeDist = boundRes.nearEdgeDist;
    this.sectorName = boundRes.sectorName;
    if (this.boundaryClamped && this.audio) {
      const now = performance.now();
      if (now - this._lastBeepTs > 950) {
        this._lastBeepTs = now;
        this.audio.playBoundaryBeep();
      }
    }

    // Vertical gravity & arched bridge deck height tracking
    const targetGY = this.physics
      ? (this.inWater ? Math.max(this.groundY - 0.85, this.physics.waterY - 0.25) : this.physics.getSurfaceY(this.pos.x, this.pos.z, false))
      : (this.groundY + 0.14);

    if (this.grounded && targetGY < this.pos.y && this.pos.y - targetGY < 0.72) {
      this.pos.y = targetGY;
    }
    this.velY -= 22.0 * dt;
    this.pos.y += this.velY * dt;
    if (this.pos.y <= targetGY) {
      if (!this.grounded && this.velY < -3.5) {
        this.landingDip = Math.min(0.24, Math.abs(this.velY) * 0.025);
        if (this.audio) this.audio.playFootstep(true, this.inWater);
      }
      this.pos.y = targetGY;
      this.velY = 0;
      this.grounded = true;
    }

    this.speed = Math.hypot(this.pos.x - prevX, this.pos.z - prevZ) / Math.max(0.001, dt);
    this.eyeHeight += (st.eyeH - this.eyeHeight) * Math.min(1, dt * 11);
    this.landingDip *= Math.max(0, 1 - dt * 10);

    // Subtle FPS walk head bob & footstep audio cadence
    let bobY = 0;
    if (this.grounded && this.speed > 0.6) {
      const stride = this.sprinting ? 2.15 : (this.stance === 'stand' ? 1.55 : 1.05);
      this.stepAccum += this.speed * dt;
      this.headBobPhase += dt * (this.sprinting ? 12.2 : 8.4) * Math.min(1, this.speed / 4.8);
      bobY = Math.sin(this.headBobPhase) * (isAds ? 0.006 : (this.sprinting ? 0.055 : 0.032));
      if (this.stepAccum >= stride) {
        this.stepAccum = 0;
        if (this.audio) this.audio.playFootstep(this.sprinting, this.inWater);
      }
    }

    // Apply camera transform (Euler YXZ)
    camera.position.set(this.pos.x, this.pos.y + this.eyeHeight + bobY - this.landingDip, this.pos.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = this.yaw;
    camera.rotation.x = this.pitch;
    camera.rotation.z = 0;
  }
}
