// Dublin 4 FPS Player Controller — Exact avalet.github.io/dublinfps Stances, Speeds & Combat Vitals
import * as THREE from 'three';
import { clampToDublin4, getDublin4SectorName } from './dublin4_lock.js?v=22';

export const STANCES = {
  stand:  { id: 'stand',  label: 'STAND',  eyeH: 1.70, bodyH: 1.85, speedMult: 1.0,  quietMult: 1.0 },
  crouch: { id: 'crouch', label: 'CROUCH', eyeH: 1.15, bodyH: 1.28, speedMult: 0.60, quietMult: 0.55 },
  kneel:  { id: 'kneel',  label: 'KNEEL',  eyeH: 0.78, bodyH: 0.90, speedMult: 0.42, quietMult: 0.32 },
};

const WALK_SPEED = 4.6;
const RUN_SPEED = 8.2;
const PLAYER_RADIUS = 1.05; // Strictly > camera.near (0.85m) so camera near-plane NEVER clips inside walls!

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

    // Combat Vitals (HP / Armor + out-of-combat regen)
    this.hp = 100;
    this.armor = 100;
    this.sinceDamage = 10;

    // Boundary telemetry
    this.nearEdgeDist = 100;
    this.boundaryClamped = false;
    this.sectorName = getDublin4SectorName(this.pos.x, this.pos.z);
    this._lastBeepTs = 0;
    this.extraSurfaceFn = null; // Optional walkable ramp/VIP-box height hook (Aviva Stadium!)
    this.extraClampFn = null;   // Optional walkable deck/balustrade clamp hook (Aviva VIP box!)
  }

  resetVitals() {
    this.hp = 100;
    this.armor = 100;
    this.sinceDamage = 10;
  }

  takeDamage(amount) {
    if (amount <= 0) return false;
    let rem = amount;
    if (this.armor > 0) {
      const absorb = Math.min(this.armor, Math.round(amount * 0.65));
      this.armor -= absorb;
      rem -= absorb;
    }
    this.hp = Math.max(0, this.hp - rem);
    this.sinceDamage = 0;
    return this.hp <= 0;
  }

  teleport(x, z, yaw = 0, exactY = null) {
    const p = { x, z };
    clampToDublin4(p, 3.0);
    const sy = exactY !== null ? exactY : (this.physics ? this.physics.getSurfaceY(p.x, p.z, false) : (this.groundY + 0.14));
    this.pos.set(p.x, sy, p.z);
    if (exactY === null && this.physics) {
      this.physics.resolveBuildingCollision(this.pos, PLAYER_RADIUS, this.pos.y, this.pos.y + 1.85);
      this.physics.resolveMeshWallCollision(this.pos, PLAYER_RADIUS, this.pos.y, this.pos.y + 1.85);
    }
    if (exactY === null && this.perimeter) this.perimeter.resolveBarricadeCollision(this.pos, PLAYER_RADIUS);
    this.yaw = yaw;
    this.pitch = 0;
    this.vel.set(0, 0, 0);
    this.velY = 0;
    this.grounded = true;
    this.sectorName = getDublin4SectorName(this.pos.x, this.pos.z);
  }

  stepStanceUpOrJump() {
    if (this.stance === 'stand') {
      this.jump();
    } else if (this.stance === 'crouch') {
      this.stance = 'stand';
      if (this.audio) this.audio.playFootstep(false, false);
    } else {
      this.stance = 'crouch';
      if (this.audio) this.audio.playFootstep(false, false);
    }
    return this.stance;
  }

  stepStanceDown() {
    if (this.stance === 'stand') {
      this.stance = 'crouch';
      if (this.audio) this.audio.playFootstep(false, false);
    } else if (this.stance === 'crouch') {
      this.stance = 'kneel';
      if (this.audio) this.audio.playFootstep(false, false);
    }
    return this.stance;
  }

  cycleStance() {
    if (this.stance === 'stand') this.stance = 'crouch';
    else if (this.stance === 'crouch') this.stance = 'kneel';
    else this.stance = 'stand';
    if (this.audio) this.audio.playUiTick();
    return this.stance;
  }

  jump() {
    if (!this.grounded) return;
    this.velY = 5.9;
    this.grounded = false;
    if (this.audio) this.audio.playFootstep(true, this.inWater);
  }

  applyLook(dYaw, dPitch) {
    this.yaw -= dYaw;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dPitch, -1.28, 1.28);
  }

  rewardKill(isHeadshot = false) {
    // Reward fighting & headshots strongly instead of fleeing!
    this.hp = Math.min(100, this.hp + (isHeadshot ? 30 : 22));
    this.armor = Math.min(100, this.armor + (isHeadshot ? 28 : 20));
    this.sinceDamage = Math.max(this.sinceDamage, 4.0);
  }

  update(dt, input, isAds, camera) {
    // Modest out-of-combat regen (killing enemies heals faster & refills armor!)
    this.sinceDamage += dt;
    if (this.sinceDamage > 8.5 && this.hp > 0 && this.hp < 100) {
      this.hp = Math.min(100, this.hp + dt * 5);
    }

    const st = STANCES[this.stance];
    const inLen = Math.hypot(input.right, input.forward);
    const moveMag = input.analogMag !== undefined ? input.analogMag : Math.min(1, inLen);
    const normF = inLen > 0.01 ? input.forward / inLen : 0;
    const normR = inLen > 0.01 ? input.right / inLen : 0;

    const wantRun = Boolean(input.run) && moveMag > 0.25 && this.stance === 'stand' && !isAds;
    this.sprinting = wantRun;

    const baseSpd = wantRun ? RUN_SPEED : WALK_SPEED;
    const aimSlow = isAds ? 0.68 : 1.0;
    const waterSlow = this.inWater ? 0.65 : 1.0;
    const analogScale = wantRun ? 1.0 : Math.min(1.0, moveMag / 0.45);
    const moveSpd = baseSpd * st.speedMult * aimSlow * waterSlow * (inLen > 0.05 ? analogScale : 0);

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    const tgtVx = (fwdX * normF + rightX * normR) * moveSpd;
    const tgtVz = (fwdZ * normF + rightZ * normR) * moveSpd;
    const accel = this.grounded ? 15.0 : 4.2;
    this.vel.x += (tgtVx - this.vel.x) * Math.min(1, dt * accel);
    this.vel.z += (tgtVz - this.vel.z) * Math.min(1, dt * accel);

    const prevX = this.pos.x;
    const prevZ = this.pos.z;
    // Sub-step horizontal motion (4x) so sprinting can never tunnel into thin corners or clip walls!
    const steps = 4;
    const stepDx = (this.vel.x * dt) / steps;
    const stepDz = (this.vel.z * dt) / steps;
    for (let s = 0; s < steps; s++) {
      const sx0 = this.pos.x;
      const sz0 = this.pos.z;
      this.pos.x += stepDx;
      this.pos.z += stepDz;

      if (this.physics && this.physics.getWaterInfo) {
        const wi = this.physics.getWaterInfo(this.pos.x, this.pos.z);
        if (wi.inWater && (wi.type === 'river_liffey' || wi.type === 'grand_canal' || wi.type === 'royal_canal')) {
          this.pos.x = sx0;
          this.pos.z = sz0;
          this.vel.x *= 0.2;
          this.vel.z *= 0.2;
          break;
        } else {
          this.inWater = !!wi.inWater;
        }
      }

      if (this.physics) {
        this.physics.resolveBuildingCollision(this.pos, PLAYER_RADIUS, this.pos.y, this.pos.y + st.bodyH);
        this.physics.resolveMeshWallCollision(this.pos, PLAYER_RADIUS, this.pos.y, this.pos.y + st.bodyH);
      }
      if (this.perimeter) this.perimeter.resolveBarricadeCollision(this.pos, PLAYER_RADIUS);
      if (this.extraClampFn) this.extraClampFn(this.pos);
    }

    // Final containment guard with smooth wall-slide rollback: never leave camera inside ANY solid building volume!
    if (this.physics && this.physics.isPointInsideBuilding(this.pos.x, this.pos.y + 1.0, this.pos.z, 0.94)) {
      const candX = this.pos.x, candZ = this.pos.z;
      if (!this.physics.isPointInsideBuilding(candX, this.pos.y + 1.0, prevZ, 0.94)) {
        this.pos.x = candX; this.pos.z = prevZ; this.vel.z = 0;
      } else if (!this.physics.isPointInsideBuilding(prevX, this.pos.y + 1.0, candZ, 0.94)) {
        this.pos.x = prevX; this.pos.z = candZ; this.vel.x = 0;
      } else {
        this.pos.x = prevX; this.pos.z = prevZ; this.vel.x = 0; this.vel.z = 0;
      }
    }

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

    const baseGY = this.physics
      ? (this.inWater ? Math.max(this.groundY - 0.85, this.physics.waterY - 0.25) : this.physics.getSurfaceY(this.pos.x, this.pos.z, false))
      : (this.groundY + 0.14);
    const extraY = (!this.inWater && this.extraSurfaceFn) ? this.extraSurfaceFn(this.pos.x, this.pos.z, this.pos.y) : null;
    const targetGY = extraY !== null && extraY > baseGY ? extraY : baseGY;

    if (this.grounded && targetGY < this.pos.y && this.pos.y - targetGY < 1.35) {
      this.pos.y = targetGY;
    }
    this.velY -= 16.5 * dt;
    this.pos.y += this.velY * dt;
    if (this.pos.y <= targetGY) {
      if (!this.grounded && this.velY < -3.0) {
        this.landingDip = Math.min(0.20, Math.abs(this.velY) * 0.024);
        if (this.audio) this.audio.playFootstep(true, this.inWater);
      }
      this.pos.y = targetGY;
      this.velY = 0;
      this.grounded = true;
    }

    this.speed = Math.hypot(this.pos.x - prevX, this.pos.z - prevZ) / Math.max(0.001, dt);
    this.eyeHeight += (st.eyeH - this.eyeHeight) * Math.min(1, dt * 12);
    this.landingDip *= Math.max(0, 1 - dt * 10);

    let bobY = 0;
    if (this.grounded && this.speed > 0.5) {
      const stride = this.sprinting ? 2.25 : 1.65;
      this.stepAccum += this.speed * dt;
      this.headBobPhase += dt * (this.sprinting ? 12.2 : 7.8) * Math.min(1, this.speed / 4.8);
      bobY = Math.sin(this.headBobPhase) * (isAds ? 0.005 : (this.sprinting ? 0.045 : 0.020));
      if (this.stepAccum >= stride) {
        this.stepAccum = 0;
        if (this.audio) this.audio.playFootstep(this.sprinting, this.inWater);
      }
    }

    camera.position.set(this.pos.x, this.pos.y + this.eyeHeight + bobY - this.landingDip, this.pos.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = this.yaw;
    camera.rotation.x = this.pitch;
    camera.rotation.z = 0;
  }
}
