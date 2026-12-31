import * as THREE from 'three';
import { LAYOUT, COLORS } from './config.js';
import {
  createOvensBuilding,
  createHangarBuilding,
  createTobaccoPile,
  createGrappleStation,
  createFillingStation,
  createSortingStation,
  createItalianHarvester,
  createTractorBenne,
  createManitou,
  createYardContainers
} from './machines.js';

function lerpColorHex(c1, c2, t) {
  const col1 = new THREE.Color(c1);
  const col2 = new THREE.Color(c2);
  col1.lerp(col2, Math.max(0, Math.min(1, t)));
  return col1.getHex();
}

function moveTowards(cur, target, maxDist) {
  const dx = target.x - cur.x;
  const dz = target.z - cur.z;
  const dist = Math.hypot(dx, dz);
  if (dist <= maxDist || dist < 1e-4) {
    cur.x = target.x;
    cur.z = target.z;
    return { arrived: true, yaw: Math.atan2(dx, dz), dist };
  }
  cur.x += (dx / dist) * maxDist;
  cur.z += (dz / dist) * maxDist;
  return { arrived: false, yaw: Math.atan2(dx, dz), dist };
}

export class FarmSimulation {
  constructor(env, params) {
    this.env = env;
    this.params = params;
    this.scene = env.scene;

    // Instantiate all buildings, stations & vehicles
    this.ovensObj = createOvensBuilding();
    this.hangarObj = createHangarBuilding();
    this.yardContainers = createYardContainers();
    this.greenPileObj = createTobaccoPile(LAYOUT.greenDump.x, LAYOUT.greenDump.z, COLORS.tobaccoGreen, 2.7);
    this.dryPileObj = createTobaccoPile(LAYOUT.dryDump.x, LAYOUT.dryDump.z, COLORS.tobaccoGold, 2.3);
    this.grappleObj = createGrappleStation();
    this.fillingObj = createFillingStation();
    this.sortingObj = createSortingStation();
    this.harvesterObj = createItalianHarvester();
    this.manitouObj = createManitou();

    // Support up to 2 Tractor + Benne ("Godiot") units
    this.tractorObjs = [
      createTractorBenne(0x2f7d32), // Green tractor #1
      createTractorBenne(0xb91c1c)  // Red tractor #2 (active when tractorCount === 2)
    ];

    this.scene.add(
      this.ovensObj.root,
      this.hangarObj.root,
      this.yardContainers,
      this.greenPileObj,
      this.dryPileObj,
      this.grappleObj.root,
      this.fillingObj.root,
      this.sortingObj.root,
      this.harvesterObj.root,
      this.manitouObj.root,
      this.tractorObjs[0].root,
      this.tractorObjs[1].root
    );

    this.reset();
    this.applyParams();
  }

  reset() {
    this.simSeconds = 0; // 1 real second at 1x = 18 simulated farm minutes (fast enough to watch full cycles, smooth enough to enjoy every detail!)
    this.day = 1;
    this.hourOfDay = 8.0;

    // Stage 1: Field & Harvester
    this.harvWpIdx = 0;
    this.harvPos = this.env.harvesterWaypoints[0]
      ? this.env.harvesterWaypoints[0].clone()
      : new THREE.Vector3(0, 0, 75);
    this.harvYaw = 0;
    this.harvBinKg = 420;       // starts partially filled mid-pass!
    this.harvBinCap = 1200;     // kg in harvester rear hopper
    this.harvState = 'harvesting'; // 'harvesting' | 'waiting_benne' | 'dumping_to_benne'
    this.harvDumpTimer = 0;
    this.haHarvested = 0.35;
    this.totalGreenHarvestedKg = 1850;

    // Tractor + Benne ("Godiot") fleet state
    this.tractors = [
      {
        idx: 0,
        active: true,
        state: 'haul_to_farm', // Start #1 actively driving along the yellow route with a full load!
        routeT: 0.42,
        pos: new THREE.Vector3(),
        yaw: 0,
        loadKg: 2100,
        dumpTimer: 0
      },
      {
        idx: 1,
        active: this.params.tractorCount >= 2,
        state: 'wait_field',
        routeT: 0.0,
        pos: new THREE.Vector3(6, 0, 58),
        yaw: Math.PI,
        loadKg: 0,
        dumpTimer: 0
      }
    ];

    // Stage 2: Filling Station (C, D, E)
    this.greenPileKg = 1450;    // Initial pile at black arrow so C-D-E is live right away
    this.hopperKg = 240;
    this.grapplePhase = 0;      // 0..1 continuous swing cycle
    this.shuttlePhase = 0;
    this.contFillKg = 220;
    this.contState = 'filling'; // 'filling' | 'standing_up' | 'waiting_manitou' | 'reloading_empty'
    this.tiltProgress = 0;
    this.reloadTimer = 0;
    this.containersFilled = 4;

    // Stage 3: Ovens (Building A — 10 slots max, params.ovenCount active)
    // Seed mid-season staggered curing ovens so drying & unloading happen immediately!
    this.ovens = Array.from({ length: LAYOUT.ovens.maxBays }, (_, i) => ({
      index: i,
      state: 'empty', // 'empty' | 'curing' | 'ready'
      progress: 0,    // 0..1
      kg: 0
    }));
    // Pre-seed 4 ovens at realistic mid-harvest stages
    this.ovens[0] = { index: 0, state: 'ready',  progress: 1.0,  kg: 650 };
    this.ovens[1] = { index: 1, state: 'curing', progress: 0.78, kg: 650 };
    this.ovens[2] = { index: 2, state: 'curing', progress: 0.46, kg: 650 };
    this.ovens[3] = { index: 3, state: 'curing', progress: 0.19, kg: 650 };
    this.containersDried = 3;

    // JCB / Manitou Telehandler state
    this.manitou = {
      pos: new THREE.Vector3(-8, 0, -2),
      yaw: 0,
      task: 'idle', // 'idle' | 'to_E' | 'E_to_oven' | 'to_oven_ready' | 'oven_to_F' | 'dump_F' | 'return_yard'
      targetOven: -1,
      waypoints: [],
      wpIdx: 0,
      carry: { active: false, fill: 0, fourches: 6, color: COLORS.tobaccoGreen },
      boomPitch: 0.12,
      boomReach: 0.0,
      forkTilt: 0,
      actionTimer: 0
    };

    // Stage 4: Sorting & Dual Presses (F, G)
    this.dryPileKg = 360;       // Initial dried golden pile in front of F
    this.lot1TotalBales = 5;
    this.lot2TotalKg = 92;
    this.trashTotalKg = 34;
    this.floorTrashAmt = 0.25;
    this.trashCleanTimer = 0;

    // G Dual Baling Boxes & Presses
    this.activeGBox = 0; // 0 or 1
    this.gBoxes = [
      { kg: 28, pressing: false, pressTimer: 0, pressPos: 0, pressesDone: 0 },
      { kg: 10, pressing: false, pressTimer: 0, pressPos: 0, pressesDone: 0 }
    ];

    this.bottleneck = { level: 'ok', text: 'Flux équilibré — Saison de récolte active' };
    this.env.updateFieldHarvest(0.035);
  }

  applyParams() {
    const p = this.params;
    this.harvesterObj.setPickerCount(p.harvesters);
    this.ovensObj.setActiveCount(p.ovenCount);
    this.ovensObj.setCutaway(p.cutawayRoofs);
    this.hangarObj.setCutaway(p.cutawayRoofs);
    this.sortingObj.setSorterCount(p.sorters);
    this.env.updateFieldScale(p.fieldArea);
    this.env.setSunHour(p.sunHour);
    this.env.setVisibilityFlags(p);
    this.env.updateOverlayLayout(p);

    // Apply live spatial layout adjustments!
    this.ovensObj.root.position.x = LAYOUT.ovens.baseX + p.posA;
    this.hangarObj.root.scale.x = p.hangarScale / 100;
    this.grappleObj.root.position.x = LAYOUT.stationC.x + p.posC;
    this.fillingObj.root.position.x = p.posDE;
    this.sortingObj.root.position.z = LAYOUT.stationF.z + p.posFG;
    this.dryPileObj.position.z = LAYOUT.dryDump.z + p.posFG;

    // Toggle 2nd tractor+benne
    this.tractors[1].active = p.tractorCount >= 2;
    this.tractorObjs[1].root.visible = this.tractors[1].active;
  }

  // Compute dynamic layout distances for the Layout tab metrics
  getLayoutDistances() {
    const p = this.params;
    const eX = LAYOUT.stationE.x + p.posDE;
    const eZ = LAYOUT.stationE.z;
    const aX = LAYOUT.ovens.baseX + p.posA + LAYOUT.ovens.width / 2;
    const aZ = LAYOUT.ovens.centerZ;
    const fX = LAYOUT.dryDump.x;
    const fZ = LAYOUT.dryDump.z + p.posFG;

    const dEA = Math.round(Math.hypot(eX - aX, eZ - aZ) * 1.15);
    const dAF = Math.round(Math.hypot(fX - aX, fZ - aZ) * 1.15);
    const dField = Math.round(this.env.haulCurve.getLength() * 1.35);
    return { dEA, dAF, dField };
  }

  getFollowTargets() {
    return [
      { name: 'Récolteuse Italienne (5 hommes)', getter: () => this.harvesterObj.root.position, radius: 20 },
      { name: 'Tracteur + Godiot #1', getter: () => this.tractorObjs[0].root.position, radius: 22 },
      { name: 'JCB / Manitou (Fours A ↔ Hangar B)', getter: () => this.manitouObj.root.position, radius: 18 }
    ];
  }

  step(dt) {
    const p = this.params;
    this.simSeconds += dt;
    // Advance campaign clock (~14 min per sim sec at 1x)
    const simHours = (this.simSeconds * 0.24);
    this.day = 1 + Math.floor(simHours / 12);
    this.hourOfDay = 8 + (simHours % 12);

    this.env.updateFlowBeads(dt);

    // ==================== 1. FIELD HARVESTER (ITALIAN 5-MAN MACHINE) ====================
    this._stepHarvester(dt);

    // ==================== 1B. TRACTOR + BENNE ("GODIOT") HAULING ====================
    this._stepTractors(dt);

    // ==================== 2. GRAPPLE C, HOPPER/BELT D, CONTAINER E + PUMP ====================
    this._stepFilling(dt);

    // ==================== 3. FLUE-CURING OVENS (A) & JCB / MANITOU ====================
    this._stepOvens(dt);
    this._stepManitou(dt);

    // ==================== 4. SORTING LINE F & DUAL PRESSES G ====================
    this._stepSorting(dt);

    // ==================== BOTTLENECK ANALYTICS ====================
    this._evaluateBottleneck();
  }

  _stepHarvester(dt) {
    const p = this.params;
    const wps = this.env.harvesterWaypoints;
    let movingSpeed = 0;
    let dumpAngle = 0;

    // Harvest rate scales directly with crew size (default 5 men) and harvester speed
    const pickRateKgPerSec = (p.harvesters / 5) * 44 * p.harvSpeed;

    if (this.harvState === 'harvesting') {
      if (this.haHarvested >= p.fieldArea) {
        // Loop new priming pass (Virginia tobacco is primed in 4-5 sequential bottom-to-top passes!)
        this.haHarvested = 0;
        this.harvWpIdx = 0;
      }

      if (wps.length > 1) {
        const target = wps[this.harvWpIdx % wps.length];
        const moveDist = dt * 2.2 * p.harvSpeed;
        const res = moveTowards(this.harvPos, target, moveDist);
        this.harvYaw = res.yaw;
        if (res.arrived) {
          this.harvWpIdx = (this.harvWpIdx + 1) % wps.length;
        }
      }
      movingSpeed = 1.6 * p.harvSpeed;
      const gained = pickRateKgPerSec * dt;
      this.harvBinKg = Math.min(this.harvBinCap, this.harvBinKg + gained);
      this.totalGreenHarvestedKg += gained;
      // 1 hectare Virginia tobacco yield ~18,000 kg green per season (~4,500 kg per priming pass)
      this.haHarvested = Math.min(p.fieldArea, this.haHarvested + gained / 4500);
      this.env.updateFieldHarvest(this.haHarvested / Math.max(1, p.fieldArea));

      if (this.harvBinKg >= this.harvBinCap * 0.99) {
        this.harvState = 'waiting_benne';
      }
    } else if (this.harvState === 'waiting_benne') {
      // Wait for an empty/partially-filled tractor+benne to pull alongside
      const waitingTractor = this.tractors.find(
        t => t.active && t.state === 'loading_from_harvester'
      );
      if (waitingTractor) {
        this.harvState = 'dumping_to_benne';
        this.harvDumpTimer = 0;
      }
    } else if (this.harvState === 'dumping_to_benne') {
      this.harvDumpTimer += dt;
      dumpAngle = Math.sin(Math.min(1, this.harvDumpTimer / 2.6) * Math.PI) * 0.72;
      const transfer = Math.min(this.harvBinKg, 520 * dt);
      const tr = this.tractors.find(t => t.active && t.state === 'loading_from_harvester');
      if (tr) {
        tr.loadKg = Math.min(p.benneCap, tr.loadKg + transfer);
      }
      this.harvBinKg = Math.max(0, this.harvBinKg - transfer);

      if (this.harvBinKg <= 5 || this.harvDumpTimer > 3.0) {
        this.harvBinKg = 0;
        this.harvState = 'harvesting';
        if (tr) {
          tr.state = tr.loadKg >= p.benneCap * 0.75 ? 'to_gate' : 'wait_field';
        }
      }
    }

    // Apply field scale transform to harvester world position
    const fScale = Math.sqrt(p.fieldArea / 10);
    const ax = 2, az = 48;
    const wx = ax * (1 - fScale) + this.harvPos.x * fScale;
    const wz = az * (1 - fScale) + this.harvPos.z * fScale;
    this.harvesterObj.root.position.set(wx, 0.05, wz);
    this.harvesterObj.root.rotation.y = this.harvYaw + Math.PI;
    this.harvesterObj.updateVisuals(dt, movingSpeed, this.harvBinKg / this.harvBinCap, dumpAngle);
  }

  _stepTractors(dt) {
    const p = this.params;
    const curve = this.env.haulCurve;
    const routeLen = curve.getLength();
    const roadSpeed = 12.5; // m/s scaled farm road speed

    this.tractors.forEach((tr, idx) => {
      const obj = this.tractorObjs[idx];
      if (!tr.active) return;

      let speed = 0;
      let tip = 0;

      // World position of harvester for field rendezvous
      const harvWorld = this.harvesterObj.root.position;
      const meetPos = new THREE.Vector3(harvWorld.x + 5.2, 0, harvWorld.z - 2.0);
      const gatePos = curve.getPoint(0);

      if (tr.state === 'wait_field') {
        const parkPos = idx === 0 ? new THREE.Vector3(3, 0, 62) : new THREE.Vector3(10, 0, 65);
        const res = moveTowards(tr.pos, parkPos, dt * 8.5);
        if (!res.arrived) {
          tr.yaw = res.yaw;
          speed = 4;
        }
        // If harvester needs emptying and no other tractor is already serving it
        const someoneServing = this.tractors.some(
          o => o !== tr && o.active && (o.state === 'to_harvester' || o.state === 'loading_from_harvester')
        );
        if ((this.harvState === 'waiting_benne' || this.harvBinKg > this.harvBinCap * 0.85) && !someoneServing) {
          tr.state = 'to_harvester';
        } else if (tr.loadKg >= p.benneCap * 0.75) {
          tr.state = 'to_gate';
        }
      } else if (tr.state === 'to_harvester') {
        const res = moveTowards(tr.pos, meetPos, dt * 10.5);
        tr.yaw = res.yaw;
        speed = 5;
        if (res.arrived) {
          tr.state = 'loading_from_harvester';
        }
      } else if (tr.state === 'loading_from_harvester') {
        tr.pos.lerp(meetPos, Math.min(1, dt * 3));
        tr.yaw = this.harvYaw;
        if (this.harvState === 'harvesting' && tr.loadKg >= p.benneCap * 0.5) {
          tr.state = 'to_gate';
        }
      } else if (tr.state === 'to_gate') {
        const res = moveTowards(tr.pos, gatePos, dt * 10.5);
        tr.yaw = res.yaw;
        speed = 5.5;
        if (res.arrived) {
          tr.state = 'haul_to_farm';
          tr.routeT = 0;
        }
      } else if (tr.state === 'haul_to_farm') {
        tr.routeT = Math.min(1, tr.routeT + (dt * roadSpeed) / routeLen);
        const pt = curve.getPoint(tr.routeT);
        const tan = curve.getTangent(tr.routeT);
        tr.pos.set(pt.x, 0, pt.z);
        tr.yaw = Math.atan2(tan.x, tan.z);
        speed = 7.5;
        if (tr.routeT >= 1) {
          tr.state = 'dumping_farm';
          tr.dumpTimer = 0;
        }
      } else if (tr.state === 'dumping_farm') {
        tr.dumpTimer += dt;
        // Raise hydraulic benne & empty green tobacco onto floor at black arrow!
        tip = Math.sin(Math.min(1, tr.dumpTimer / 3.2) * Math.PI);
        const dumpRate = (p.benneCap / 2.4) * dt;
        const dropped = Math.min(tr.loadKg, dumpRate);
        tr.loadKg -= dropped;
        this.greenPileKg = Math.min(6000, this.greenPileKg + dropped);
        if (tr.loadKg <= 5 || tr.dumpTimer > 3.4) {
          tr.loadKg = 0;
          tr.state = 'return_to_field';
        }
      } else if (tr.state === 'return_to_field') {
        tr.routeT = Math.max(0, tr.routeT - (dt * roadSpeed * 1.15) / routeLen);
        const pt = curve.getPoint(tr.routeT);
        const tan = curve.getTangent(tr.routeT);
        tr.pos.set(pt.x, 0, pt.z);
        tr.yaw = Math.atan2(-tan.x, -tan.z);
        speed = 8;
        if (tr.routeT <= 0) {
          tr.state = 'wait_field';
        }
      }

      obj.root.position.set(tr.pos.x, 0.06, tr.pos.z);
      obj.root.rotation.y = tr.yaw;
      obj.updateVisuals(dt, speed, tr.loadKg / p.benneCap, tip);
    });
  }

  _stepFilling(dt) {
    const p = this.params;

    // 1. Ground-fixed Grapple (C) picks green tobacco from floor pile and feeds Hopper D
    const grappleCanWork = this.greenPileKg > 15 && this.hopperKg < 550;
    if (grappleCanWork) {
      this.grapplePhase = (this.grapplePhase + dt * 0.24 * p.grappleSpeed) % 1;
    }

    // Grapple swing kinematics: 0..0.25 reach pile & grab, 0.25..0.55 swing to hopper D, 0.55..0.75 drop, 0.75..1 return
    let yaw = 0.2, p1 = 0.25, p2 = -0.6, jawOpen = 0.6, hasLoad = false;
    const ph = this.grapplePhase;
    if (ph < 0.25) {
      const k = ph / 0.25;
      yaw = -0.25; // Facing NE floor pile
      p1 = 0.2 - k * 0.45;
      p2 = -0.55 - k * 0.25;
      jawOpen = 1 - k;
      hasLoad = k > 0.75;
    } else if (ph < 0.55) {
      const k = (ph - 0.25) / 0.3;
      yaw = -0.25 + k * 1.45; // Swing west toward Hopper D
      p1 = -0.25 + Math.sin(k * Math.PI) * 0.55;
      p2 = -0.8 + k * 0.2;
      jawOpen = 0.08;
      hasLoad = true;
    } else if (ph < 0.75) {
      const k = (ph - 0.55) / 0.2;
      yaw = 1.2; // Over Hopper D
      p1 = 0.15;
      p2 = -0.6;
      jawOpen = k;
      hasLoad = k < 0.3;
      if (grappleCanWork) {
        const moved = Math.min(this.greenPileKg, 110 * p.grappleSpeed * dt);
        this.greenPileKg -= moved;
        this.hopperKg += moved;
      }
    } else {
      const k = (ph - 0.75) / 0.25;
      yaw = 1.2 - k * 1.45; // Swing back to pile
      p1 = 0.15 + Math.sin(k * Math.PI) * 0.25;
      p2 = -0.6;
      jawOpen = 0.85;
      hasLoad = false;
    }
    this.grappleObj.setPose(yaw, p1, p2, jawOpen, hasLoad && grappleCanWork);
    this.greenPileObj.userData.setAmount(this.greenPileKg / 2600);

    // 2. Hopper D -> Perpendicular Reciprocating Belt D2 -> Laid-down Container E + Fourches + Pompe à huile
    let beltActive = false;
    let hasContainer = true;

    if (this.contState === 'filling') {
      this.tiltProgress = 0;
      if (this.hopperKg > 5) {
        beltActive = true;
        this.shuttlePhase += dt * 1.35 * p.beltSpeed;
        const fillRate = 38 * p.beltSpeed;
        const poured = Math.min(this.hopperKg, fillRate * dt);
        this.hopperKg -= poured;
        this.contFillKg = Math.min(p.contCap, this.contFillKg + poured);

        // Animate Operator E inserting fourches & steering reciprocating belt
        const op = this.fillingObj.operatorE.userData;
        const t = performance.now() * 0.004;
        op.armL.rotation.x = -0.9 + Math.sin(t) * 0.3;
        op.armR.rotation.x = -0.9 + Math.cos(t * 1.3) * 0.35;

        if (this.contFillKg >= p.contCap * 0.995) {
          this.contState = 'standing_up';
        }
      }
    } else if (this.contState === 'standing_up') {
      // Hydraulic oil pump ("pompe à huile") smoothly stands the full container upright!
      this.tiltProgress = Math.min(1, this.tiltProgress + dt * 0.42);
      if (this.tiltProgress >= 1) {
        this.contState = 'waiting_manitou';
        this.containersFilled++;
      }
    } else if (this.contState === 'waiting_manitou') {
      this.tiltProgress = 1;
      // Manitou will come pick up the container and set contState = 'reloading_empty'
    } else if (this.contState === 'reloading_empty') {
      hasContainer = false;
      this.tiltProgress = Math.max(0, this.tiltProgress - dt * 0.65);
      this.reloadTimer += dt;
      if (this.reloadTimer > 2.2 && this.tiltProgress <= 0.02) {
        this.contFillKg = 0;
        this.reloadTimer = 0;
        this.contState = 'filling';
      }
    }

    const shuttlePos = 0.5 + 0.5 * Math.sin(this.shuttlePhase);
    this.fillingObj.updateVisuals(
      dt * 0.28 * p.beltSpeed,
      beltActive,
      shuttlePos,
      this.contFillKg / Math.max(1, p.contCap),
      p.fourches,
      this.tiltProgress,
      hasContainer
    );
  }

  _stepOvens(dt) {
    const p = this.params;
    // Scaled curing duration so users can watch green -> yellowing -> bright golden flue-curing!
    // At 1x speed, 6 days = ~72 real seconds (so at 8x-20x speed you watch full multi-day cycles rapidly!)
    const cureSeconds = p.dryDays * 12.0;

    this.ovens.forEach((ov, i) => {
      const bay = this.ovensObj.bays[i];
      if (i >= p.ovenCount) return;

      const isManitouAtDoor = (
        (this.manitou.task === 'E_to_oven' || this.manitou.task === 'to_oven_ready') &&
        this.manitou.targetOven === i &&
        this.manitou.actionTimer > 0
      );
      const targetDoor = isManitouAtDoor ? 1.45 : 0;
      bay.doorOpen += (targetDoor - bay.doorOpen) * Math.min(1, dt * 4.5);
      bay.doorPivotN.rotation.y = -bay.doorOpen;
      bay.doorPivotS.rotation.y = bay.doorOpen;

      if (ov.state === 'curing') {
        ov.progress = Math.min(1, ov.progress + dt / Math.max(5, cureSeconds));
        // Color shifts smoothly: Virginia Green -> Yellowing -> Bright Golden Flue-Cured!
        const col = ov.progress < 0.5
          ? lerpColorHex(COLORS.tobaccoGreen, COLORS.tobaccoRipe, ov.progress * 2)
          : lerpColorHex(COLORS.tobaccoRipe, COLORS.tobaccoGold, (ov.progress - 0.5) * 2);

        bay.innerContainer.visible = true;
        bay.innerContainer.userData.setFill(1, p.fourches, col);
        bay.ledMat.color.setHex(0xf97316); // Orange: heating/curing
        bay.glowMat.opacity = 0.12 + 0.06 * Math.sin(performance.now() * 0.004 + i);

        // Animate warm steam puff from exhaust chimney
        const sp = ((performance.now() * 0.0008 + i * 0.37) % 1);
        bay.steam.position.y = LAYOUT.ovens.height + 1.0 + sp * 2.2;
        bay.steam.scale.setScalar(0.5 + sp * 0.9);
        bay.steam.material.opacity = Math.sin(sp * Math.PI) * 0.34;

        if (ov.progress >= 1) {
          ov.state = 'ready';
        }
      } else if (ov.state === 'ready') {
        bay.innerContainer.visible = true;
        bay.innerContainer.userData.setFill(1, p.fourches, COLORS.tobaccoGold);
        bay.ledMat.color.setHex(0x22c55e); // Bright green: dried & ready!
        bay.glowMat.opacity = 0.04;
        bay.steam.material.opacity = 0;
      } else {
        bay.innerContainer.visible = false;
        bay.ledMat.color.setHex(0x475569); // Idle grey
        bay.glowMat.opacity = 0;
        bay.steam.material.opacity = 0;
      }
    });
  }

  _stepManitou(dt) {
    const p = this.params;
    const m = this.manitou;
    const driveSpeed = 7.8 * p.manitouSpeed;
    let movingSpeed = 0;

    const ovenDoorPos = (ovIdx) => {
      const bay = this.ovensObj.bays[ovIdx];
      return new THREE.Vector3(
        this.ovensObj.root.position.x + LAYOUT.ovens.width / 2 + 4.4,
        0,
        this.ovensObj.root.position.z + bay.localZ
      );
    };

    const ePickupPos = new THREE.Vector3(LAYOUT.stationE.x + p.posDE, 0, LAYOUT.stationE.z - 5.2);
    const fDropPos = new THREE.Vector3(LAYOUT.dryDump.x + 0.5, 0, LAYOUT.dryDump.z - 4.2 + p.posFG);
    const yardPark = new THREE.Vector3(-10, 0, -2);

    const followWaypoints = () => {
      if (m.wpIdx >= m.waypoints.length) return true;
      const tgt = m.waypoints[m.wpIdx];
      const res = moveTowards(m.pos, tgt, dt * driveSpeed);
      if (res.dist > 0.05) m.yaw = res.yaw;
      movingSpeed = driveSpeed;
      if (res.arrived) m.wpIdx++;
      return m.wpIdx >= m.waypoints.length;
    };

    if (m.task === 'idle') {
      m.boomPitch = 0.1;
      m.boomReach = 0;
      m.forkTilt = 0;
      m.actionTimer = 0;

      // Priority 1: If a full upright green container waits at E AND an oven bay is empty -> haul E -> A!
      const emptyOven = this.ovens.find(o => o.index < p.ovenCount && o.state === 'empty');
      // Priority 2: If an oven is ready (dried golden) AND sorting floor has room -> haul A -> F!
      const readyOven = this.ovens.find(o => o.index < p.ovenCount && o.state === 'ready');

      if (this.contState === 'waiting_manitou' && emptyOven) {
        m.task = 'to_E';
        m.targetOven = emptyOven.index;
        m.waypoints = [new THREE.Vector3(-4, 0, 2), new THREE.Vector3(ePickupPos.x, 0, 3), ePickupPos];
        m.wpIdx = 0;
      } else if (readyOven && this.dryPileKg < 950) {
        m.task = 'to_oven_ready';
        m.targetOven = readyOven.index;
        const dp = ovenDoorPos(readyOven.index);
        m.waypoints = [new THREE.Vector3(-14, 0, dp.z), dp];
        m.wpIdx = 0;
      } else {
        const res = moveTowards(m.pos, yardPark, dt * driveSpeed * 0.7);
        if (!res.arrived) { m.yaw = res.yaw; movingSpeed = 4; }
      }
    } else if (m.task === 'to_E') {
      if (followWaypoints()) {
        // Face Container E (South) & lift it with forks!
        m.yaw = 0;
        m.actionTimer += dt;
        m.boomReach = Math.min(0.6, m.actionTimer * 0.5);
        m.boomPitch = 0.18;
        if (m.actionTimer > 1.3) {
          m.carry = { active: true, fill: 1, fourches: p.fourches, color: COLORS.tobaccoGreen };
          this.contState = 'reloading_empty';
          this.reloadTimer = 0;
          m.actionTimer = 0;
          const dp = ovenDoorPos(m.targetOven);
          // Dark blue arrow path E -> A!
          m.waypoints = [
            new THREE.Vector3(ePickupPos.x - 4, 0, 2),
            new THREE.Vector3(-12, 0, -2),
            new THREE.Vector3(-15, 0, dp.z),
            dp
          ];
          m.wpIdx = 0;
          m.task = 'E_to_oven';
        }
      }
    } else if (m.task === 'E_to_oven') {
      if (followWaypoints()) {
        // Face Oven Door (West = -PI/2) & slide container inside!
        m.yaw = -Math.PI / 2;
        m.actionTimer += dt;
        m.boomReach = Math.sin(Math.min(1, m.actionTimer / 1.8) * Math.PI) * 0.9;
        if (m.actionTimer > 1.6) {
          const ov = this.ovens[m.targetOven];
          ov.state = 'curing';
          ov.progress = 0.01;
          ov.kg = p.contCap;
          m.carry.active = false;
          m.actionTimer = 0;
          m.task = 'idle';
        }
      } else {
        m.boomReach = 0.15;
        m.boomPitch = 0.24;
      }
    } else if (m.task === 'to_oven_ready') {
      if (followWaypoints()) {
        m.yaw = -Math.PI / 2;
        m.actionTimer += dt;
        m.boomReach = Math.min(0.85, m.actionTimer * 0.7);
        if (m.actionTimer > 1.5) {
          const ov = this.ovens[m.targetOven];
          ov.state = 'empty';
          ov.progress = 0;
          m.carry = { active: true, fill: 1, fourches: p.fourches, color: COLORS.tobaccoGold };
          m.actionTimer = 0;
          // Dark blue return arrow path A -> F (sorting floor)!
          m.waypoints = [
            new THREE.Vector3(-13, 0, m.pos.z),
            new THREE.Vector3(-8, 0, 1),
            new THREE.Vector3(-10.5, 0, 8),
            fDropPos
          ];
          m.wpIdx = 0;
          m.task = 'oven_to_F';
        }
      }
    } else if (m.task === 'oven_to_F') {
      if (followWaypoints()) {
        // Face South toward sorting floor pile & tilt container to empty dried golden tobacco!
        m.yaw = 0;
        m.task = 'dump_F';
        m.actionTimer = 0;
      } else {
        m.boomReach = 0.15;
        m.boomPitch = 0.22;
      }
    } else if (m.task === 'dump_F') {
      m.actionTimer += dt;
      m.boomPitch = 0.42;
      m.forkTilt = Math.sin(Math.min(1, m.actionTimer / 2.2) * Math.PI) * 0.75;
      m.carry.fill = Math.max(0, 1 - m.actionTimer / 1.8);
      if (m.actionTimer > 2.2) {
        // Dried tobacco loses ~82% moisture (650kg green -> ~120kg cured golden leaves!)
        const dryYieldKg = Math.round(p.contCap * 0.185);
        this.dryPileKg += dryYieldKg;
        this.containersDried++;
        m.carry.active = false;
        m.forkTilt = 0;
        m.boomPitch = 0.12;
        m.actionTimer = 0;
        m.waypoints = [new THREE.Vector3(-11, 0, 3), yardPark];
        m.wpIdx = 0;
        m.task = 'return_yard';
      }
    } else if (m.task === 'return_yard') {
      if (followWaypoints()) {
        m.task = 'idle';
      }
    }

    this.manitouObj.root.position.set(m.pos.x, 0.06, m.pos.z);
    this.manitouObj.root.rotation.y = m.yaw;
    this.manitouObj.updateVisuals(dt, movingSpeed, m.boomPitch, m.boomReach, m.forkTilt, m.carry);
  }

  _stepSorting(dt) {
    const p = this.params;
    const active = this.dryPileKg > 2;

    // Throughput scales with sorting crew (default 3 men) & belt speed
    const sortRateKgPerSec = (p.sorters / 3) * 4.2 * p.sortSpeed;
    const lot1Frac = p.lot1Pct / 100;
    const lot2Frac = Math.min(1 - lot1Frac, p.lot2Pct / 100);
    const trashFrac = Math.max(0.02, 1 - lot1Frac - lot2Frac);

    if (active) {
      const processed = Math.min(this.dryPileKg, sortRateKgPerSec * dt);
      this.dryPileKg -= processed;

      const lot1Kg = processed * lot1Frac;
      const lot2Kg = processed * lot2Frac;
      const trashKg = processed * trashFrac;

      this.lot2TotalKg += lot2Kg;
      this.trashTotalKg += trashKg;
      this.floorTrashAmt = Math.min(1, this.floorTrashAmt + trashKg * 0.015);

      // Periodic worker sweeping floor trash into trash box
      if (this.floorTrashAmt > 0.85) {
        this.trashCleanTimer += dt;
        if (this.trashCleanTimer > 2.5) {
          this.floorTrashAmt = 0.08;
          this.trashCleanTimer = 0;
        }
      }

      // Feed Lot 1 into currently selected G box (separator flips automatically when box overflows!)
      const curBox = this.gBoxes[this.activeGBox];
      if (!curBox.pressing) {
        curBox.kg += lot1Kg;
        // When box overflows (~100% bale weight), trigger press & divert separator to other box!
        if (curBox.kg >= p.baleWeight) {
          curBox.pressing = true;
          curBox.pressTimer = 0;
          this.activeGBox = this.activeGBox === 0 ? 1 : 0;
        }
      } else {
        // Fallback into alternate box if not pressing
        const other = this.gBoxes[this.activeGBox === 0 ? 1 : 0];
        if (!other.pressing) other.kg += lot1Kg;
      }
    }

    // Update hydraulic presses G1 & G2 (sorter walks over, presses, wires finished box, puts new empty box!)
    let presserActive = 0;
    this.gBoxes.forEach(box => {
      if (box.pressing) {
        presserActive = 1;
        box.pressTimer += dt;
        // 0..2.2s platen descends & compacts, 2.2..3.6s platen retracts & worker wires bale + replaces empty box
        if (box.pressTimer < 2.2) {
          box.pressPos = Math.sin((box.pressTimer / 2.2) * Math.PI);
        } else {
          box.pressPos = 0;
        }
        if (box.pressTimer >= 3.6) {
          box.pressing = false;
          box.pressTimer = 0;
          box.kg = 0;
          this.lot1TotalBales++;
        }
      } else {
        box.pressPos = 0;
      }
    });

    this.dryPileObj.userData.setAmount(this.dryPileKg / 520);

    const presserWorkerIdx = Math.max(0, p.sorters - 1);
    this.sortingObj.updateVisuals(
      dt,
      active,
      p.sortSpeed,
      this.activeGBox,
      this.gBoxes[0].kg / p.baleWeight,
      this.gBoxes[1].kg / p.baleWeight,
      this.gBoxes[0].pressPos,
      this.gBoxes[1].pressPos,
      (this.lot2TotalKg % 60) / 60,
      this.floorTrashAmt,
      this.lot1TotalBales,
      presserWorkerIdx,
      presserActive
    );
  }

  _evaluateBottleneck() {
    const p = this.params;
    const activeOvens = this.ovens.slice(0, p.ovenCount);
    const emptyOvens = activeOvens.filter(o => o.state === 'empty').length;

    if (this.contState === 'waiting_manitou' && emptyOvens === 0) {
      this.bottleneck = {
        level: 'alert',
        text: `Goulot : Fours A saturés (${p.ovenCount}/${p.ovenCount}) — Conteneur E en attente`
      };
    } else if (this.harvState === 'waiting_benne') {
      this.bottleneck = {
        level: 'warn',
        text: 'Goulot : Récolteuse pleine en attente du godiot (ajoutez un 2e tracteur)'
      };
    } else if (this.greenPileKg > 3600) {
      this.bottleneck = {
        level: 'warn',
        text: 'Goulot : Tas vert élevé au hangar — accélérez Grappin C / Tapis D'
      };
    } else if (this.dryPileKg < 10) {
      this.bottleneck = {
        level: 'warn',
        text: 'Triage F en attente de sortie de four (A → F)'
      };
    } else {
      this.bottleneck = {
        level: 'ok',
        text: 'Flux équilibré — Récolte, séchage et triage synchronisés'
      };
    }
  }

  getSnapshot() {
    const p = this.params;
    const hh = String(Math.floor(this.hourOfDay)).padStart(2, '0');
    const mm = String(Math.floor((this.hourOfDay % 1) * 60)).padStart(2, '0');

    const harvLabel =
      this.harvState === 'harvesting' ? `Récolte (${p.harvesters} h.)` :
      this.harvState === 'waiting_benne' ? 'Pleine · Attente godiot' : 'Vidage → godiot';

    const tr0 = this.tractors[0];
    const benneLabel =
      tr0.state === 'haul_to_farm' ? 'Trajet jaune → ferme' :
      tr0.state === 'dumping_farm' ? 'Vidage flèche noire' :
      tr0.state === 'return_to_field' ? 'Retour au champ' :
      tr0.state === 'loading_from_harvester' ? 'Chargement champ' : 'Prêt au champ';

    const fillLabel =
      this.contState === 'filling' ? 'Tapis va-et-vient' :
      this.contState === 'standing_up' ? 'Pompe à huile ↑' :
      this.contState === 'waiting_manitou' ? 'Debout · Attente Manitou' : 'Nouveau conteneur';

    const manitouLabel =
      this.manitou.task === 'to_E' ? 'Va chercher conteneur E' :
      this.manitou.task === 'E_to_oven' ? `Transport E → Four A${this.manitou.targetOven + 1}` :
      this.manitou.task === 'to_oven_ready' ? `Sortie Four A${this.manitou.targetOven + 1}` :
      this.manitou.task === 'oven_to_F' ? 'Transport sec A → F' :
      this.manitou.task === 'dump_F' ? 'Vidage doré devant F' : 'En attente cour';

    return {
      dayStr: `Jour ${this.day} · ${hh}:${mm}`,
      haHarvested: this.haHarvested,
      fieldArea: p.fieldArea,
      harvBinPct: Math.round((this.harvBinKg / this.harvBinCap) * 100),
      harvLabel,
      benneLabel,
      greenPileKg: Math.round(this.greenPileKg),
      contFillPct: Math.round((this.contFillKg / Math.max(1, p.contCap)) * 100),
      fourchesInserted: Math.floor((this.contFillKg / Math.max(1, p.contCap)) * p.fourches),
      fourchesMax: p.fourches,
      fillLabel,
      ovens: this.ovens.slice(0, LAYOUT.ovens.maxBays),
      ovenCount: p.ovenCount,
      manitouLabel,
      containersDried: this.containersDried,
      dryPileKg: Math.round(this.dryPileKg),
      gBox0Pct: Math.round((this.gBoxes[0].kg / p.baleWeight) * 100),
      gBox1Pct: Math.round((this.gBoxes[1].kg / p.baleWeight) * 100),
      sortState: this.dryPileKg > 2 ? `Triage (${p.sorters} h.)` : 'Attente tabac sec',
      lot1Bales: this.lot1TotalBales,
      lot2Kg: Math.round(this.lot2TotalKg),
      trashKg: Math.round(this.trashTotalKg),
      totalGreenTons: (this.totalGreenHarvestedKg / 1000).toFixed(1),
      bottleneck: this.bottleneck
    };
  }
}
