import * as THREE from 'three';
import { LAYOUT, COLORS } from './config.js?v=3d1';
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
  createMariottiForklift,
  createManualRailTransport,
  createDirectFeederSystem,
  createSecondHangar,
  createStandbyWorkersPool,
  createYardContainers
} from './machines.js?v=3d1';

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
    this.scene = env.farmSimGroup || env.scene;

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
    this.mariottiObj = createMariottiForklift();
    this.railTransportObj = createManualRailTransport();
    this.directFeedObj = createDirectFeederSystem();
    this.secondHangarObj = createSecondHangar();
    this.standbyWorkersObj = createStandbyWorkersPool(10);

    // Support up to 2 Case International (7230 / 7220) + Benne Godiot units
    this.tractorObjs = [
      createTractorBenne('7230'),
      createTractorBenne('7220')
    ];

    this.scene.add(
      this.ovensObj.root,
      this.hangarObj.root,
      this.secondHangarObj.root,
      this.yardContainers,
      this.greenPileObj,
      this.dryPileObj,
      this.grappleObj.root,
      this.directFeedObj.root,
      this.fillingObj.root,
      this.sortingObj.root,
      this.harvesterObj.root,
      this.manitouObj.root,
      this.mariottiObj.root,
      this.railTransportObj.trackGroup,
      this.railTransportObj.root,
      this.standbyWorkersObj.root,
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

    // Stage 1: Field & Harvester (100% locked to exact row progress!)
    this.haHarvested = 0.25;
    const initPose = this.env.getHarvesterPoseAtFraction(this.haHarvested / Math.max(1, this.params.fieldArea));
    this.harvPos = new THREE.Vector3(initPose.x, 0, initPose.z);
    this.harvResumePos = this.harvPos.clone();
    this.harvTargetRowEnd = new THREE.Vector3(initPose.rowEndX, 0, initPose.rowEndZ);
    this.harvRowHeadlandT = initPose.headlandT;
    this.harvYaw = initPose.yaw;
    this.harvBinKg = 420;
    this.harvBinCap = 1200;
    this.harvState = 'harvesting';
    this.harvDumpTimer = 0;
    this.totalGreenHarvestedKg = 1850;

    // Tractor + Benne ("Godiot") fleet state (drives STRICTLY on the perimeter dirt headland in the field — ZERO plant crossing!)
    const initPt = this.env.haulCurve.getPoint(0.42);
    const initTan = this.env.haulCurve.getTangent(0.42);
    const initYaw = Math.atan2(initTan.x, initTan.z);
    const initHl = this.env.getHeadlandPose(initPose.headlandT, this.params.fieldArea);
    this.tractors = [
      {
        idx: 0,
        active: true,
        state: 'haul_to_farm', // Start #1 actively driving along the yellow route with a full load!
        routeT: 0.42,
        headlandT: 0.0,
        pos: new THREE.Vector3(initPt.x, 0, initPt.z),
        yaw: initYaw,
        trailerYaw: initYaw,
        hitchAngle: 0,
        loadKg: 2100,
        dumpTimer: 0
      },
      {
        idx: 1,
        active: this.params.tractorCount >= 2,
        state: 'wait_at_row_end',
        routeT: 0.0,
        headlandT: initPose.headlandT,
        pos: new THREE.Vector3(initHl.x, 0, initHl.z),
        yaw: Math.atan2(initHl.tx, initHl.tz),
        trailerYaw: Math.atan2(initHl.tx, initHl.tz),
        hitchAngle: 0,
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
    this.slideProgress = -1;     // -1 idle; 0..1 worker pushes empty container off yellow rail onto Station E
    this.railEmptyCount = 6;     // Queued empty containers on the twin yellow rails snug west of D2 & E
    this.maxRailContainers = 8;
    this.containersFilled = 4;

    // Stage 3: Ovens (Building A — fill ONE oven at a time to containersPerOven (8), then ignite curing!)
    // States: 'empty' (0) | 'loading' (1..N-1 green) | 'curing' (N containers shifting green->yellow) | 'unloading' (1..N bright yellow!)
    const cap = this.params.containersPerOven || 8;
    this.ovens = Array.from({ length: LAYOUT.ovens.maxBays }, (_, i) => ({
      index: i,
      state: 'empty',
      count: 0,
      progress: 0, // 0 = fresh green, 1 = fully cured bright yellow!
      kgPerCont: this.params.contCap
    }));
    // Realistic mid-harvest season seed:
    // Oven 1: dried yellow & unloading (6 bright yellow containers ready for Sorting F!)
    // Oven 2: curing 84% (8 containers turning bright yellow!)
    // Oven 3: curing 42% (8 containers yellowing!)
    // Oven 4: currently loading (5/8 green containers — next 3 green containers from E complete Oven 4 and start curing!)
    this.ovens[0] = { index: 0, state: 'unloading', count: Math.min(cap, Math.max(2, cap - 2)), progress: 1.0, kgPerCont: 650 };
    this.ovens[1] = { index: 1, state: 'curing',    count: cap, progress: 0.84, kgPerCont: 650 };
    this.ovens[2] = { index: 2, state: 'curing',    count: cap, progress: 0.42, kgPerCont: 650 };
    this.ovens[3] = { index: 3, state: 'loading',   count: Math.max(1, Math.min(cap - 1, Math.floor(cap * 0.65))), progress: 0.0, kgPerCont: 650 };
    this.containersDried = 10;

    // JCB 540 Telehandler state
    this.manitou = {
      pos: new THREE.Vector3(-12, 0, -2),
      yaw: 0,
      task: 'idle',
      targetOven: -1,
      waypoints: [],
      wpIdx: 0,
      carry: { active: false, fill: 0, fourches: 4, dryFactor: 0, color: COLORS.tobaccoGreen },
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

    this.soloStation = 'harvest';
    this.soloHoldTimer = 0;
    this.workforce = {
      total: this.params.totalWorkers || 12,
      needed: 12,
      active: 12,
      idle: 0,
      paused: [],
      mode: 'normal', // 'solo' | 'partial' | 'normal' | 'surplus'
      alloc: { harv: 5, tractor: 1, grapple: 1, filling: 1, transport: 1, sort: 3 },
      need: { harv: 5, tractor: 1, grapple: 1, filling: 1, transport: 1, sort: 3 }
    };

    this.bottleneck = { level: 'ok', text: 'Flux équilibré — Saison de récolte active' };
    this.env.updateFieldHarvest(this.haHarvested / Math.max(1, this.params.fieldArea));
  }

  _getActiveTransportObj() {
    if (this.params.transportMode === 'mariotti') return this.mariottiObj;
    if (this.params.transportMode === 'rail_manual') return this.railTransportObj;
    return this.manitouObj;
  }

  applyParams() {
    const p = this.params;
    const isDirect = p.feedMode === 'direct_hopper';
    const isDouble = p.layoutVariant === 'double_hangar';

    this.harvesterObj.setPickerCount(p.harvesters);
    this.ovensObj.setActiveCount(p.ovenCount);
    this.ovensObj.setCutaway(p.cutawayRoofs);
    this.hangarObj.setCutaway(p.cutawayRoofs);
    this.secondHangarObj.root.visible = isDouble;
    this.secondHangarObj.setCutaway(p.cutawayRoofs);
    if (this.env.setGreenhouseRelocated) {
      this.env.setGreenhouseRelocated(isDouble);
    }

    this.sortingObj.setSortingMode(p.sortingMode || 'manual');
    this.sortingObj.setSorterCount(p.sortingMode === 'leafsort_ai' ? 1 : p.sorters);
    this.env.updateFieldScale(p.fieldArea);
    this.env.setSunHour(p.sunHour);
    this.env.setVisibilityFlags(p);
    this.env.updateOverlayLayout(p);

    // Transport mode visibility (JCB 540 / V. Mariotti Mini 6 / Manual Rail)
    const tm = p.transportMode || 'jcb';
    this.manitouObj.root.visible = tm === 'jcb';
    this.mariottiObj.root.visible = tm === 'mariotti';
    this.railTransportObj.root.visible = tm === 'rail_manual';
    this.railTransportObj.trackGroup.visible = tm === 'rail_manual';

    // Feed mode visibility (Grapple C vs Direct Bunker-to-Conveyor)
    this.grappleObj.root.visible = !isDirect;
    this.greenPileObj.visible = !isDirect;
    this.directFeedObj.root.visible = isDirect;
    this.fillingObj.setDirectFeedMode(isDirect);
    if (isDirect && this.greenPileKg > 0) {
      this.hopperKg = Math.min(3600, this.hopperKg + this.greenPileKg);
      this.greenPileKg = 0;
    }

    // Apply live spatial layout adjustments!
    this.ovensObj.root.position.x = LAYOUT.ovens.baseX + p.posA;
    this.hangarObj.root.scale.x = p.hangarScale / 100;
    this.grappleObj.root.position.x = LAYOUT.stationC.x + p.posC;
    this.fillingObj.root.position.x = p.posDE;
    this.directFeedObj.root.position.x = p.posDE;

    if (isDouble) {
      // Double Hangar (Setup 4): Hangar B = filling, 2nd Hangar (East) = sorting F & presses G!
      this.sortingObj.root.position.set(74, 0.14, 4.0);
      this.dryPileObj.position.set(59, 0.14, 2.5);
    } else {
      this.sortingObj.root.position.set(LAYOUT.stationF.x, 0.14, LAYOUT.stationF.z + p.posFG);
      this.dryPileObj.position.set(LAYOUT.dryDump.x, 0.14, LAYOUT.dryDump.z + p.posFG);
    }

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
    const tName =
      this.params.transportMode === 'mariotti' ? 'V. Mariotti Mini 6 AC' :
      this.params.transportMode === 'rail_manual' ? 'Chariot sur Rail Manuel' :
      'JCB 540 (Fours A ↔ Hangar B)';
    return [
      { name: 'Récolteuse Tabac (3 tapis + cage grillagée)', getter: () => this.harvesterObj.root.position, radius: 18 },
      { name: 'Case IH 7230 + Benne Godiot', getter: () => this.tractorObjs[0].root.position, radius: 20 },
      { name: tName, getter: () => this._getActiveTransportObj().root.position, radius: 17 }
    ];
  }

  _allocateWorkforce(dt) {
    const p = this.params;
    const W = Math.max(1, Math.round(p.totalWorkers || 12));
    const isDirect = p.feedMode === 'direct_hopper';
    const isAI = p.sortingMode === 'leafsort_ai';
    const need = {
      harv: p.harvesters,
      tractor: p.tractorCount,
      grapple: isDirect ? 0 : 1,
      filling: 1,
      transport: 1,
      sort: isAI ? 1 : p.sorters
    };
    const needed = need.harv + need.tractor + need.grapple + need.filling + need.transport + need.sort;
    const alloc = { harv: 0, tractor: 0, grapple: 0, filling: 0, transport: 0, sort: 0 };
    const paused = [];
    let mode = 'normal';
    let idle = 0;

    const cap = p.containersPerOven || 8;
    const hasOvenSpace = this.ovens.some(o => o.index < p.ovenCount && (o.state === 'empty' || (o.state === 'loading' && o.count < cap)));
    const hasReadyOven = this.ovens.some(o => o.index < p.ovenCount && o.state === 'unloading' && o.count > 0);
    const tr0 = this.tractors[0];

    const stationNeedsWork = {
      tractor: tr0.loadKg > 50 || this.harvState === 'waiting_benne' || tr0.state === 'align_reverse' || tr0.state === 'backing_to_dump' || tr0.state === 'dumping_farm' || tr0.state === 'pulling_out' || tr0.state === 'to_row_end' || tr0.state === 'to_gate' || tr0.state === 'haul_to_farm',
      grapple: need.grapple > 0 && this.greenPileKg > 60 && this.hopperKg < 420,
      filling: (this.hopperKg > 15 && this.contState === 'filling') || this.contState === 'standing_up' || (this.contState === 'reloading_empty' && this.railEmptyCount > 0),
      transport: this.manitou.task !== 'idle' || this.railEmptyCount === 0 || (this.contState === 'waiting_manitou' && hasOvenSpace) || (hasReadyOven && this.dryPileKg < 500),
      sort: this.dryPileKg > 20,
      tractorReturn: tr0.state === 'return_to_field',
      harvest: this.harvState === 'harvesting' || this.harvState === 'to_row_end' || this.harvState === 'returning_to_row'
    };

    if (W === 1) {
      mode = 'solo';
      this.soloHoldTimer = Math.max(0, this.soloHoldTimer - dt);
      const cur = this.soloStation;
      const curStillBusy =
        (cur === 'tractor' && stationNeedsWork.tractor) ||
        (cur === 'grapple' && stationNeedsWork.grapple) ||
        (cur === 'filling' && stationNeedsWork.filling) ||
        (cur === 'transport' && stationNeedsWork.transport) ||
        (cur === 'sort' && stationNeedsWork.sort) ||
        (cur === 'harvest' && (this.harvState === 'harvesting' || this.harvState === 'to_row_end' || this.harvState === 'returning_to_row') && this.harvBinKg < this.harvBinCap * 0.99);

      if (!curStillBusy || (this.soloHoldTimer <= 0 && cur === 'harvest' && (stationNeedsWork.tractor || stationNeedsWork.transport || stationNeedsWork.filling))) {
        if (stationNeedsWork.tractor) this.soloStation = 'tractor';
        else if (stationNeedsWork.grapple) this.soloStation = 'grapple';
        else if (stationNeedsWork.filling) this.soloStation = 'filling';
        else if (stationNeedsWork.transport) this.soloStation = 'transport';
        else if (stationNeedsWork.sort) this.soloStation = 'sort';
        else if (stationNeedsWork.tractorReturn) this.soloStation = 'tractor';
        else this.soloStation = 'harvest';
        this.soloHoldTimer = 2.0;
      }

      alloc[this.soloStation] = 1;
      const labels = { harv: 'Récolte', tractor: 'Godiot', grapple: 'Grappin C', filling: 'Conteneur E', transport: 'Transport', sort: 'Triage F' };
      Object.keys(need).forEach(k => {
        if (need[k] > 0 && alloc[k] === 0) paused.push(labels[k]);
      });
    } else if (W < needed) {
      mode = 'partial';
      let rem = W;
      const give = (key, amt) => {
        const g = Math.min(rem, Math.max(0, amt));
        alloc[key] += g;
        rem -= g;
      };
      // Priority 1: keep active single-operator bottlenecks moving
      if (stationNeedsWork.transport) give('transport', 1);
      if (stationNeedsWork.filling) give('filling', 1);
      if (stationNeedsWork.grapple && need.grapple > 0) give('grapple', 1);
      if (stationNeedsWork.tractor || stationNeedsWork.tractorReturn) give('tractor', 1);
      if (stationNeedsWork.sort) give('sort', 1);
      if (stationNeedsWork.harvest) give('harv', Math.min(need.harv, 2));
      // Priority 2: distribute remaining workers proportionally
      for (const k of ['harv', 'sort', 'tractor', 'grapple', 'filling', 'transport']) {
        if (rem <= 0) break;
        give(k, need[k] - alloc[k]);
      }
      const labels = { harv: 'Récolte', tractor: 'Godiot', grapple: 'Grappin C', filling: 'Conteneur E', transport: 'Transport', sort: 'Triage F' };
      Object.keys(need).forEach(k => {
        if (need[k] > 0 && alloc[k] === 0) paused.push(labels[k]);
      });
    } else {
      Object.assign(alloc, need);
      idle = W - needed;
      mode = idle > 0 ? 'surplus' : 'normal';
    }

    // Apply visible operator counts to 3D models
    this.harvesterObj.setPickerCount(alloc.harv);
    this.tractorObjs[0].setDriverVisible(alloc.tractor >= 1);
    this.tractorObjs[1].setDriverVisible(alloc.tractor >= 2);
    this.grappleObj.setOperatorVisible(alloc.grapple > 0);
    this.fillingObj.setOperatorVisible(alloc.filling > 0);
    this.manitouObj.setDriverVisible(alloc.transport > 0);
    this.mariottiObj.setDriverVisible(alloc.transport > 0);
    this.railTransportObj.setDriverVisible(alloc.transport > 0);
    this.sortingObj.setFeederVisible(alloc.sort > 0);
    this.sortingObj.setSorterCount(isAI ? (alloc.sort > 0 ? 1 : 0) : alloc.sort);
    this.standbyWorkersObj.update(dt, idle);

    this.workforce = { total: W, needed, active: W - idle, idle, paused, mode, alloc, need };
  }

  step(dt) {
    const p = this.params;
    this.simSeconds += dt;
    // Advance campaign clock (~14 min per sim sec at 1x)
    const simHours = (this.simSeconds * 0.24);
    this.day = 1 + Math.floor(simHours / 12);
    this.hourOfDay = 8 + (simHours % 12);

    this.env.updateFlowBeads(dt);
    this._allocateWorkforce(dt);

    // ==================== 1. FIELD HARVESTER (ITALIAN 5-MAN MACHINE) ====================
    this._stepHarvester(dt);

    // ==================== 1B. TRACTOR + BENNE ("GODIOT") HAULING ====================
    this._stepTractors(dt);

    // ==================== 2. GRAPPLE C, HOPPER/BELT D, CONTAINER E + PUMP ====================
    this._stepFilling(dt);

    // ==================== 3. FLUE-CURING OVENS (A) & JCB / MARIOTTI / RAIL ====================
    this._stepOvens(dt);
    this._stepManitou(dt);

    // ==================== 4. SORTING LINE F & DUAL PRESSES G ====================
    this._stepSorting(dt);

    // ==================== BOTTLENECK ANALYTICS ====================
    this._evaluateBottleneck();
  }

  _stepHarvester(dt) {
    const p = this.params;
    const wf = this.workforce;
    const hAlloc = wf.alloc.harv;
    let movingSpeed = 0;
    let dumpAngle = 0;

    // Pause harvester cleanly if 0 workers are assigned (e.g., solo mode worker is at hangar!)
    if (hAlloc <= 0) {
      this.harvesterObj.updateVisuals(dt, 0, this.harvBinKg / this.harvBinCap, 0);
      return;
    }

    // Harvest rate scales directly with assigned crew size and harvester speed
    const pickRateKgPerSec = (hAlloc / 5) * 44 * p.harvSpeed;

    if (this.harvState === 'harvesting') {
      if (this.haHarvested >= p.fieldArea) {
        // Loop new priming pass (Virginia tobacco is primed in 4–5 sequential bottom-to-top passes!)
        this.haHarvested = 0;
      }

      movingSpeed = 1.6 * p.harvSpeed;
      const gained = pickRateKgPerSec * dt;
      this.harvBinKg = Math.min(this.harvBinCap, this.harvBinKg + gained);
      this.totalGreenHarvestedKg += gained;
      // 1 hectare Virginia tobacco yield ~4,500 kg green per priming pass
      this.haHarvested = Math.min(p.fieldArea, this.haHarvested + gained / 4500);

      const frac = this.haHarvested / Math.max(1, p.fieldArea);
      // Lock harvester position & yaw 100% to the exact row frontier being harvested!
      const pose = this.env.getHarvesterPoseAtFraction(frac);
      this.harvPos.set(pose.x, 0, pose.z);
      this.harvYaw = pose.yaw;
      this.harvTargetRowEnd.set(pose.rowEndX, 0, pose.rowEndZ);
      this.harvRowHeadlandT = pose.headlandT;
      this.env.updateFieldHarvest(frac);

      // When cage fills (or reaches end of row with meaningful load), drive straight down the row to the perimeter headland to meet the waiting tractor!
      if (this.harvBinKg >= this.harvBinCap * 0.96 || (pose.distToRowEnd < 4.5 && this.harvBinKg >= 420)) {
        this.harvResumePos.copy(this.harvPos);
        this.harvState = 'to_row_end';
      }
    } else if (this.harvState === 'to_row_end') {
      // Drive cleanly straight down the current row out to the perimeter dirt headland (never cutting across plants!)
      const res = moveTowards(this.harvPos, this.harvTargetRowEnd, dt * 6.5 * p.harvSpeed);
      if (res.dist > 0.1) this.harvYaw = res.yaw;
      movingSpeed = 3.2 * p.harvSpeed;
      if (res.arrived) {
        this.harvState = 'waiting_benne';
      }
    } else if (this.harvState === 'waiting_benne') {
      // Wait on the dirt headland at the end of the row for the tractor + Benne Godiot to arrive along the perimeter track!
      const waitingTractor = this.tractors.find(t => {
        if (!t.active || t.state !== 'wait_at_row_end') return false;
        let d = Math.abs(t.headlandT - this.harvRowHeadlandT);
        if (d > 0.5) d = 1 - d;
        return d < 0.03;
      });
      if (waitingTractor) {
        this.harvState = 'dumping_to_benne';
        this.harvDumpTimer = 0;
      }
    } else if (this.harvState === 'dumping_to_benne') {
      this.harvDumpTimer += dt;
      dumpAngle = Math.sin(Math.min(1, this.harvDumpTimer / 2.6) * Math.PI) * 0.72;
      const transfer = Math.min(this.harvBinKg, 520 * dt);
      const tr = this.tractors.find(t => {
        if (!t.active || t.state !== 'wait_at_row_end') return false;
        let d = Math.abs(t.headlandT - this.harvRowHeadlandT);
        if (d > 0.5) d = 1 - d;
        return d < 0.035;
      });
      if (tr) {
        tr.loadKg = Math.min(p.benneCap, tr.loadKg + transfer);
      }
      this.harvBinKg = Math.max(0, this.harvBinKg - transfer);

      if (this.harvBinKg <= 5 || this.harvDumpTimer > 3.0) {
        this.harvBinKg = 0;
        if (tr && tr.loadKg >= p.benneCap * 0.72) {
          tr.state = 'to_gate';
        }
        // If we stopped mid-row, drive straight back down the same row to resume priming; otherwise continue cleanly!
        this.harvState = this.harvPos.distanceTo(this.harvResumePos) > 5.0 ? 'returning_to_row' : 'harvesting';
      }
    } else if (this.harvState === 'returning_to_row') {
      const res = moveTowards(this.harvPos, this.harvResumePos, dt * 7.2 * p.harvSpeed);
      if (res.dist > 0.1) this.harvYaw = res.yaw;
      movingSpeed = 3.5 * p.harvSpeed;
      if (res.arrived) {
        this.harvState = 'harvesting';
      }
    }

    // Apply field scale transform to harvester world position (anchored at NE gate -6, 76)
    const fScale = Math.sqrt(p.fieldArea / 10);
    const ax = -6, az = 76;
    const wx = ax * (1 - fScale) + this.harvPos.x * fScale;
    const wz = az * (1 - fScale) + this.harvPos.z * fScale;
    this.harvesterObj.root.position.set(wx, 0.05, wz);
    this.harvesterObj.root.rotation.y = this.harvYaw + Math.PI;
    this.harvesterObj.updateVisuals(dt, movingSpeed, this.harvBinKg / this.harvBinCap, dumpAngle);
  }

  _stepTractors(dt) {
    const p = this.params;
    const isDirect = p.feedMode === 'direct_hopper';
    const tAlloc = this.workforce.alloc.tractor;
    const curve = this.env.haulCurve;
    const routeLen = curve.getLength();
    const roadSpeed = 12.5; // m/s scaled farm road speed

    this.tractors.forEach((tr, idx) => {
      const obj = this.tractorObjs[idx];
      if (!tr.active) return;

      // Freeze unstaffed tractor(s)
      if (idx >= tAlloc) {
        obj.root.position.set(tr.pos.x, 0.06, tr.pos.z);
        obj.root.rotation.y = tr.yaw;
        obj.updateVisuals(dt, 0, tr.loadKg / p.benneCap, 0, tr.hitchAngle || 0);
        return;
      }

      const prevX = tr.pos.x;
      const prevZ = tr.pos.z;
      let speed = 0;
      let tip = 0;

      const fScale = Math.sqrt(p.fieldArea / 10);
      const hlLen = Math.max(50, this.env.headlandLength * fScale);
      const stepCyclicT = (curT, tgtT, maxDelta) => {
        let diff = tgtT - curT;
        if (diff > 0.5) diff -= 1;
        if (diff < -0.5) diff += 1;
        const dir = diff >= 0 ? 1 : -1;
        if (Math.abs(diff) <= maxDelta) return { t: ((tgtT % 1) + 1) % 1, arrived: true, dir };
        return { t: (((curT + dir * maxDelta) % 1) + 1) % 1, arrived: false, dir };
      };
      const cyclicDist = (a, b) => {
        let d = Math.abs(a - b);
        return d > 0.5 ? 1 - d : d;
      };
      // Offset 2nd tractor slightly along headland if both wait at field
      const targetRowT = (((this.harvRowHeadlandT + (idx === 1 ? 0.025 : 0)) % 1) + 1) % 1;

      if (tr.state === 'wait_at_row_end' || tr.state === 'wait_field') {
        tr.state = 'wait_at_row_end';
        const hl = this.env.getHeadlandPose(tr.headlandT, p.fieldArea);
        tr.pos.set(hl.x, 0, hl.z);
        // If full (and harvester isn't currently dumping into us), head back along the perimeter track to NE gate!
        if (tr.loadKg >= p.benneCap * 0.72 && this.harvState !== 'dumping_to_benne') {
          tr.state = 'to_gate';
        } else if (cyclicDist(tr.headlandT, targetRowT) > 0.015 && this.harvState !== 'dumping_to_benne') {
          // Harvester moved to a new row -> drive along perimeter dirt track to the end of the new row!
          tr.state = 'to_row_end';
        }
      } else if (tr.state === 'to_row_end') {
        // Drive STRICTLY along the perimeter dirt track (tournière) to wait at the end of the active row!
        const res = stepCyclicT(tr.headlandT, targetRowT, (dt * 11.0) / hlLen);
        tr.headlandT = res.t;
        const hl = this.env.getHeadlandPose(tr.headlandT, p.fieldArea);
        tr.pos.set(hl.x, 0, hl.z);
        tr.yaw = Math.atan2(res.dir * hl.tx, res.dir * hl.tz);
        speed = 6.2;
        if (res.arrived) {
          tr.state = 'wait_at_row_end';
        }
      } else if (tr.state === 'to_gate') {
        // Drive STRICTLY along the perimeter dirt track back to the NE gate (headlandT = 0) — ZERO plant crossing!
        const res = stepCyclicT(tr.headlandT, 0.0, (dt * 11.5) / hlLen);
        tr.headlandT = res.t;
        const hl = this.env.getHeadlandPose(tr.headlandT, p.fieldArea);
        tr.pos.set(hl.x, 0, hl.z);
        tr.yaw = Math.atan2(res.dir * hl.tx, res.dir * hl.tz);
        speed = 6.5;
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
          tr.state = 'align_reverse';
        }
      } else if (tr.state === 'align_reverse') {
        // Pull slightly forward to staging spot & rotate nose NORTH (yaw = PI) so rear Benne Godiot faces the pile!
        const res = moveTowards(tr.pos, { x: 6.6, z: -5.2 }, dt * 5.0);
        const diff = Math.atan2(Math.sin(Math.PI - tr.yaw), Math.cos(Math.PI - tr.yaw));
        tr.yaw += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.2);
        speed = 3.2;
        if (res.arrived && Math.abs(diff) < 0.08) {
          tr.yaw = Math.PI;
          tr.state = 'backing_to_dump';
        }
      } else if (tr.state === 'backing_to_dump') {
        // Reverse cleanly SOUTH so rear tailgate stops right at the green tobacco pile (never driving over it!)
        const dumpStopZ = isDirect ? 1.2 : 0.7;
        tr.yaw = Math.PI;
        const res = moveTowards(tr.pos, { x: 6.6, z: dumpStopZ }, dt * 4.2);
        speed = -3.8;
        if (res.arrived) {
          tr.state = 'dumping_farm';
          tr.dumpTimer = 0;
        }
      } else if (tr.state === 'dumping_farm') {
        tr.yaw = Math.PI;
        tr.dumpTimer += dt;
        // Raise hydraulic benne & empty green tobacco backward onto floor pile / direct bunker!
        tip = Math.sin(Math.min(1, tr.dumpTimer / 3.2) * Math.PI);
        const dumpRate = (p.benneCap / 2.4) * dt;
        const dropped = Math.min(tr.loadKg, dumpRate);
        tr.loadKg -= dropped;
        if (isDirect) {
          this.hopperKg = Math.min(3600, this.hopperKg + dropped);
        } else {
          this.greenPileKg = Math.min(6000, this.greenPileKg + dropped);
        }
        if (tr.loadKg <= 5 || tr.dumpTimer > 3.4) {
          tr.loadKg = 0;
          tr.state = 'pulling_out';
        }
      } else if (tr.state === 'pulling_out') {
        // Pull forward NORTH back into courtyard before driving back to field!
        tr.yaw = Math.PI;
        const res = moveTowards(tr.pos, { x: 6.6, z: -6.2 }, dt * 5.8);
        speed = 5.5;
        if (res.arrived) {
          tr.routeT = 1.0;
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
          tr.headlandT = 0.0;
          tr.state = 'to_row_end';
        }
      }

      // Real towed-trailer drawbar articulation kinematics (L = 3.82 m hitch-to-tandem-axle)!
      const moveX = tr.pos.x - prevX;
      const moveZ = tr.pos.z - prevZ;
      const forwardDs = moveX * Math.sin(tr.yaw) + moveZ * Math.cos(tr.yaw);
      const L = 3.82;

      if (tr.state === 'backing_to_dump') {
        // Driver counter-steers smoothly while reversing so the Benne Godiot aligns straight into the hangar bay!
        const err = Math.atan2(Math.sin(Math.PI - tr.trailerYaw), Math.cos(Math.PI - tr.trailerYaw));
        tr.trailerYaw += err * Math.min(1, dt * 3.2);
      } else if (tr.state === 'align_reverse') {
        // Trailer lags behind the swinging hitch pin as tractor turns nose-north in courtyard
        const lag = Math.atan2(Math.sin(tr.yaw - tr.trailerYaw), Math.cos(tr.yaw - tr.trailerYaw));
        tr.trailerYaw += lag * Math.min(1, dt * 1.45);
      } else if (forwardDs > 0.0005) {
        // Exact non-holonomic towed-trailer kinematics: d(theta_trailer) = (ds / L) * sin(theta_tractor - theta_trailer)
        const dTheta = (forwardDs / L) * Math.sin(tr.yaw - tr.trailerYaw);
        tr.trailerYaw += dTheta;
      }

      let relAngle = Math.atan2(Math.sin(tr.trailerYaw - tr.yaw), Math.cos(tr.trailerYaw - tr.yaw));
      const maxLock = 0.92; // ±53° mechanical drawbar stop (prevents rear fender clipping)
      if (relAngle > maxLock || relAngle < -maxLock) {
        relAngle = Math.max(-maxLock, Math.min(maxLock, relAngle));
        tr.trailerYaw = tr.yaw + relAngle;
      }
      tr.hitchAngle = relAngle;

      obj.root.position.set(tr.pos.x, 0.06, tr.pos.z);
      obj.root.rotation.y = tr.yaw;
      obj.updateVisuals(dt, speed, tr.loadKg / p.benneCap, tip, tr.hitchAngle);
    });
  }

  _stepFilling(dt) {
    const p = this.params;
    const isDirect = p.feedMode === 'direct_hopper';
    const hasGrappleWorker = !isDirect && this.workforce.alloc.grapple > 0;
    const hasFillWorker = this.workforce.alloc.filling > 0;

    // 1. Ground-fixed Grapple (C) picks green tobacco from floor pile and feeds Hopper D
    const grappleCanWork = hasGrappleWorker && this.greenPileKg > 15 && this.hopperKg < 550;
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
      if (hasFillWorker && this.hopperKg > 5) {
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
      if (hasFillWorker) {
        this.tiltProgress = Math.min(1, this.tiltProgress + dt * 0.42);
        if (this.tiltProgress >= 1) {
          this.contState = 'waiting_manitou';
          this.containersFilled++;
        }
      }
    } else if (this.contState === 'waiting_manitou') {
      this.tiltProgress = 1;
      // Manitou will come pick up the container and set contState = 'reloading_empty'
    } else if (this.contState === 'reloading_empty') {
      hasContainer = false;
      if (hasFillWorker) {
        this.tiltProgress = Math.max(0, this.tiltProgress - dt * 0.65);
        // Once cradle has lowered back down, worker slides the front empty container off the yellow rail onto Station E!
        if (this.tiltProgress <= 0.04) {
          if (this.slideProgress < 0) {
            if (this.railEmptyCount > 0) {
              this.railEmptyCount--;
              this.slideProgress = 0;
            }
          } else {
            this.slideProgress = Math.min(1, this.slideProgress + dt / 3.0);
            if (this.slideProgress >= 1) {
              this.slideProgress = -1;
              this.contFillKg = 0;
              this.reloadTimer = 0;
              this.contState = 'filling';
              hasContainer = true;
            }
          }
        }
      }
    }

    const shuttlePos = 0.5 + 0.5 * Math.sin(this.shuttlePhase);
    if (isDirect) {
      this.directFeedObj.updateVisuals(dt, beltActive, this.hopperKg / 2400, shuttlePos);
    }
    this.fillingObj.updateVisuals(
      dt * 0.28 * p.beltSpeed,
      beltActive,
      shuttlePos,
      this.contFillKg / Math.max(1, p.contCap),
      p.fourches,
      this.tiltProgress,
      hasContainer,
      this.railEmptyCount,
      this.slideProgress
    );
  }

  _stepOvens(dt) {
    const p = this.params;
    const cap = p.containersPerOven || 8;
    const cureSeconds = p.dryDays * 12.0;

    this.ovens.forEach((ov, i) => {
      const bay = this.ovensObj.bays[i];
      if (i >= p.ovenCount) return;

      // If user reduced containersPerOven slider while loading, start curing once full!
      if (ov.state === 'loading' && ov.count >= cap) {
        ov.count = cap;
        ov.state = 'curing';
        ov.progress = 0.01;
      }

      const isManitouAtDoor = (
        (this.manitou.task === 'E_to_oven' || this.manitou.task === 'to_oven_ready') &&
        this.manitou.targetOven === i &&
        this.manitou.actionTimer > 0
      );
      // Keep doors open while actively loading/unloading or when JCB is at the door; CLOSED tight while curing!
      const targetDoor = (isManitouAtDoor || ov.state === 'loading') ? 1.48 : 0;
      bay.doorOpen += (targetDoor - bay.doorOpen) * Math.min(1, dt * 4.5);
      bay.doorPivotN.rotation.y = -bay.doorOpen;
      bay.doorPivotS.rotation.y = bay.doorOpen;

      if (ov.state === 'loading') {
        // Show the exact 1..N green containers loaded inside this bay!
        bay.innerContainers.forEach((ic, sIdx) => {
          ic.visible = sIdx < ov.count;
          if (ic.visible) ic.userData.setFill(1, p.fourches, 0.0); // Fresh green!
        });
        bay.ledMat.color.setHex(0x3b82f6); // Blue: filling containers one by one
        bay.glowMat.opacity = 0;
        bay.steam.material.opacity = 0;
      } else if (ov.state === 'curing') {
        ov.progress = Math.min(1, ov.progress + dt / Math.max(5, cureSeconds));
        // ALL 8 containers inside smoothly turn from fresh green -> lime -> bright yellow flue-cured!
        bay.innerContainers.forEach((ic, sIdx) => {
          ic.visible = sIdx < ov.count;
          if (ic.visible) ic.userData.setFill(1, p.fourches, ov.progress);
        });
        bay.ledMat.color.setHex(ov.progress > 0.6 ? 0xeab308 : 0xf97316);
        bay.glowMat.opacity = 0.12 + 0.06 * Math.sin(performance.now() * 0.004 + i);

        const sp = ((performance.now() * 0.0008 + i * 0.37) % 1);
        bay.steam.position.y = LAYOUT.ovens.height + 2.8 + sp * 2.2;
        bay.steam.scale.setScalar(0.5 + sp * 0.9);
        bay.steam.material.opacity = Math.sin(sp * Math.PI) * 0.34;

        if (ov.progress >= 1) {
          ov.state = 'unloading';
        }
      } else if (ov.state === 'unloading') {
        // Show remaining bright YELLOW cured containers waiting to be carried to F!
        bay.innerContainers.forEach((ic, sIdx) => {
          ic.visible = sIdx < ov.count;
          if (ic.visible) ic.userData.setFill(1, p.fourches, 1.0); // Bright yellow dried!
        });
        bay.ledMat.color.setHex(0x22c55e); // Green/ready to unload yellow containers
        bay.glowMat.opacity = 0.04;
        bay.steam.material.opacity = 0;
      } else {
        bay.innerContainers.forEach(ic => { ic.visible = false; });
        bay.ledMat.color.setHex(0x475569);
        bay.glowMat.opacity = 0;
        bay.steam.material.opacity = 0;
      }
    });
  }

  _stepManitou(dt) {
    const p = this.params;
    const cap = p.containersPerOven || 8;
    const m = this.manitou;
    const activeObj = this._getActiveTransportObj();
    const isRail = p.transportMode === 'rail_manual';
    const isMariotti = p.transportMode === 'mariotti';
    const isDouble = p.layoutVariant === 'double_hangar';
    const speedMult = isRail ? 0.65 : (isMariotti ? 1.12 : 1.0);
    const driveSpeed = 7.8 * p.manitouSpeed * speedMult;
    let movingSpeed = 0;

    // Pause transporter cleanly when 0 workers are assigned (e.g., solo mode worker is on another station)
    if (this.workforce.alloc.transport <= 0) {
      activeObj.root.position.set(m.pos.x, 0.06, m.pos.z);
      activeObj.root.rotation.y = m.yaw;
      activeObj.updateVisuals(dt, 0, m.boomPitch, m.boomReach, m.forkTilt, m.carry);
      return;
    }

    const ovenDoorPos = (ovIdx) => {
      const bay = this.ovensObj.bays[ovIdx];
      return new THREE.Vector3(
        this.ovensObj.root.position.x + LAYOUT.ovens.width / 2 + 4.4,
        0,
        this.ovensObj.root.position.z + bay.localZ
      );
    };

    // Exact clean Green / Purple / Red lanes (100% clear of yard containers shifted north to z <= -13.8!):
    const railX = LAYOUT.stationE.x - 2.65 + p.posDE; // -8.85 default (snug west of D2!)
    const ePickupPos = new THREE.Vector3(LAYOUT.stationE.x - 6.0 + p.posDE, 0, LAYOUT.stationE.z); // (-12.2, 13.8) facing EAST
    const fDropPos = isDouble
      ? new THREE.Vector3(59.5, 0, -2.5)
      : new THREE.Vector3(LAYOUT.dryDump.x + 0.2, 0, LAYOUT.dryDump.z - 4.4 + p.posFG); // (-15.2, 11.4)
    const railNorthDropPos = new THREE.Vector3(railX, 0, -8.6); // south of yard stack, aligned with yellow rail
    const yardFetchPos = new THREE.Vector3(-4.5, 0, -9.8);      // south of yard stack row 1
    const yardPark = new THREE.Vector3(-14.2, 0, -3.5);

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

      // STRICT ONE-OVEN-AT-A-TIME FILLING:
      // Always finish filling the oven currently in 'loading' state before opening an 'empty' oven!
      const loadingOven = this.ovens.find(o => o.index < p.ovenCount && o.state === 'loading' && o.count < cap);
      const emptyOven = this.ovens.find(o => o.index < p.ovenCount && o.state === 'empty');
      const targetFillOven = loadingOven || emptyOven;
      const readyOven = this.ovens.find(o => o.index < p.ovenCount && o.state === 'unloading' && o.count > 0);

      if (this.railEmptyCount === 0) {
        // Urgent refill: stay along open z = -9.6 aisle south of all yard containers!
        m.task = 'fetch_yard_empty';
        m.waypoints = [new THREE.Vector3(-11.5, 0, -9.6), yardFetchPos];
        m.wpIdx = 0;
      } else if (this.contState === 'waiting_manitou' && targetFillOven) {
        // GREEN path: approach upright Container E from the west lane
        m.task = 'to_E';
        m.targetOven = targetFillOven.index;
        m.waypoints = [
          new THREE.Vector3(-13.4, 0, 2.0),
          new THREE.Vector3(-13.4, 0, LAYOUT.stationE.z),
          ePickupPos
        ];
        m.wpIdx = 0;
      } else if (readyOven && this.dryPileKg < 950) {
        // PURPLE path: drive north along outer western corridor to ready oven
        m.task = 'to_oven_ready';
        m.targetOven = readyOven.index;
        const dp = ovenDoorPos(readyOven.index);
        m.waypoints = [new THREE.Vector3(-15.8, 0, dp.z), dp];
        m.wpIdx = 0;
      } else if (this.railEmptyCount < 5) {
        // Proactively refill yellow rail from yard stacks (along open z = -9.6 lane!)
        m.task = 'fetch_yard_empty';
        m.waypoints = [new THREE.Vector3(-11.5, 0, -9.6), yardFetchPos];
        m.wpIdx = 0;
      } else {
        const res = moveTowards(m.pos, yardPark, dt * driveSpeed * 0.7);
        if (!res.arrived) { m.yaw = res.yaw; movingSpeed = 4; }
      }
    } else if (m.task === 'to_E') {
      if (followWaypoints()) {
        m.yaw = Math.PI / 2; // Facing EAST into upright Container E
        m.actionTimer += dt;
        m.boomReach = Math.min(0.65, m.actionTimer * 0.55);
        m.boomPitch = 0.18;
        if (m.actionTimer > 1.3) {
          // Pick up GREEN freshly filled container stood upright on the WEST side of Station E!
          m.carry = { active: true, fill: 1, fourches: p.fourches, dryFactor: 0.0, color: COLORS.tobaccoGreen };
          this.contState = 'reloading_empty';
          this.reloadTimer = 0;
          this.slideProgress = -1;
          m.actionTimer = 0;
          const dp = ovenDoorPos(m.targetOven);
          // GREEN path: Container E -> straight north along x = -13.4 -> oven bay!
          m.waypoints = [
            new THREE.Vector3(-13.4, 0, LAYOUT.stationE.z),
            new THREE.Vector3(-13.4, 0, 2.0),
            new THREE.Vector3(-14.4, 0, -7.2),
            new THREE.Vector3(-16.6, 0, dp.z),
            dp
          ];
          m.wpIdx = 0;
          m.task = 'E_to_oven';
        }
      }
    } else if (m.task === 'E_to_oven') {
      if (followWaypoints()) {
        m.yaw = -Math.PI / 2;
        m.actionTimer += dt;
        m.boomReach = Math.sin(Math.min(1, m.actionTimer / 1.8) * Math.PI) * 0.9;
        if (m.actionTimer > 1.6) {
          const ov = this.ovens[m.targetOven];
          ov.count = Math.min(cap, ov.count + 1);
          ov.kgPerCont = p.contCap;
          // ONLY start curing once the oven is completely full (8/8 containers)!
          if (ov.count >= cap) {
            ov.state = 'curing';
            ov.progress = 0.01;
          } else {
            ov.state = 'loading';
            ov.progress = 0;
          }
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
          ov.count = Math.max(0, ov.count - 1);
          if (ov.count === 0) {
            ov.state = 'empty';
            ov.progress = 0;
          }
          // Container coming OUT of the oven is visibly filled with BRIGHT YELLOW dried leaves!
          m.carry = { active: true, fill: 1, fourches: p.fourches, dryFactor: 1.0, color: COLORS.tobaccoGold };
          m.actionTimer = 0;
          // PURPLE path: straight down outer westernmost lane to golden sorting pile F!
          m.waypoints = isDouble
            ? [
                new THREE.Vector3(-16, 0, m.pos.z),
                new THREE.Vector3(-14, 0, -6),
                new THREE.Vector3(36, 0, -6),
                fDropPos
              ]
            : [
                new THREE.Vector3(-15.8, 0, m.pos.z),
                new THREE.Vector3(-15.4, 0, 2.0),
                fDropPos
              ];
          m.wpIdx = 0;
          m.task = 'oven_to_F';
        }
      }
    } else if (m.task === 'oven_to_F') {
      if (followWaypoints()) {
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
        const dryYieldKg = Math.round(p.contCap * 0.185);
        this.dryPileKg += dryYieldKg;
        this.containersDried++;
        // RED path: empty container returns north, arcs cleanly SOUTH of blue-circled yard containers, drops onto yellow rail!
        m.carry = { active: true, fill: 0, fourches: 0, dryFactor: 0, color: COLORS.tobaccoGreen };
        m.forkTilt = 0;
        m.boomPitch = 0.2;
        m.actionTimer = 0;
        m.waypoints = isDouble
          ? [
              new THREE.Vector3(59.5, 0, -6.0),
              new THREE.Vector3(12.0, 0, -9.2),
              new THREE.Vector3(railX, 0, -9.4),
              railNorthDropPos
            ]
          : [
              new THREE.Vector3(-14.2, 0, 4.0),
              new THREE.Vector3(-14.2, 0, -7.2),
              new THREE.Vector3(-13.0, 0, -9.4),
              new THREE.Vector3(railX, 0, -9.4),
              railNorthDropPos
            ];
        m.wpIdx = 0;
        m.task = 'return_empty_to_rail';
      }
    } else if (m.task === 'fetch_yard_empty') {
      if (followWaypoints()) {
        m.yaw = Math.PI; // Facing north toward courtyard container stack
        m.actionTimer += dt;
        m.boomReach = Math.min(0.65, m.actionTimer * 0.6);
        m.boomPitch = 0.16;
        if (m.actionTimer > 1.2) {
          m.carry = { active: true, fill: 0, fourches: 0, dryFactor: 0, color: COLORS.tobaccoGreen };
          m.actionTimer = 0;
          m.waypoints = [
            new THREE.Vector3(railX, 0, -9.6),
            railNorthDropPos
          ];
          m.wpIdx = 0;
          m.task = 'return_empty_to_rail';
        }
      }
    } else if (m.task === 'return_empty_to_rail') {
      if (followWaypoints()) {
        m.yaw = 0; // Facing south down the twin yellow rail track
        m.actionTimer += dt;
        m.boomReach = Math.sin(Math.min(1, m.actionTimer / 1.5) * Math.PI) * 0.8;
        m.boomPitch = 0.14;
        if (m.actionTimer > 1.4) {
          this.railEmptyCount = Math.min(this.maxRailContainers, this.railEmptyCount + 1);
          m.carry.active = false;
          m.actionTimer = 0;
          m.task = 'idle';
        }
      } else {
        m.boomReach = 0.12;
        m.boomPitch = 0.22;
      }
    } else if (m.task === 'return_yard') {
      if (followWaypoints()) {
        m.task = 'idle';
      }
    }

    activeObj.root.position.set(m.pos.x, 0.06, m.pos.z);
    activeObj.root.rotation.y = m.yaw;
    activeObj.updateVisuals(dt, movingSpeed, m.boomPitch, m.boomReach, m.forkTilt, m.carry);
  }

  _stepSorting(dt) {
    const p = this.params;
    const isAI = p.sortingMode === 'leafsort_ai';
    const sortAlloc = this.workforce.alloc.sort;
    const active = sortAlloc > 0 && this.dryPileKg > 2;

    // Throughput scales with assigned sorting crew (or automated LeafSort Vision AI 1.5x boost!)
    const sortRateKgPerSec = isAI
      ? 6.3 * p.sortSpeed
      : (sortAlloc / 3) * 4.2 * p.sortSpeed;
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

    const presserWorkerIdx = Math.max(0, sortAlloc - 1);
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
      presserActive,
      p.sortingMode || 'manual'
    );
  }

  _evaluateBottleneck() {
    const p = this.params;
    const wf = this.workforce;
    const cap = p.containersPerOven || 8;
    const activeOvens = this.ovens.slice(0, p.ovenCount);
    const hasSpace = activeOvens.some(o => o.state === 'empty' || (o.state === 'loading' && o.count < cap));

    if (wf.mode === 'solo') {
      const stationNames = {
        harvest: 'Récolte champ',
        tractor: 'Case IH + Godiot',
        grapple: 'Grappin C',
        filling: 'Conteneur E',
        transport: 'Transport fours',
        sort: 'Triage F'
      };
      this.bottleneck = {
        level: 'warn',
        text: `Mode Solo (1 pers.) : opérateur sur « ${stationNames[this.soloStation] || this.soloStation} » — autres postes en pause`
      };
    } else if (this.contState === 'reloading_empty' && this.railEmptyCount === 0 && this.slideProgress < 0) {
      this.bottleneck = {
        level: 'warn',
        text: 'Rail conteneurs vide — réapprovisionnement en cours'
      };
    } else if (this.contState === 'waiting_manitou' && !hasSpace) {
      this.bottleneck = {
        level: 'alert',
        text: `Goulot : Fours A saturés (${p.ovenCount}/${p.ovenCount}) — Conteneur E en attente`
      };
    } else if (this.harvState === 'waiting_benne') {
      this.bottleneck = {
        level: 'warn',
        text: 'Goulot : Récolteuse pleine en attente du godiot (ajoutez un 2e tracteur)'
      };
    } else if (wf.mode === 'partial' && wf.paused.length > 0) {
      this.bottleneck = {
        level: 'warn',
        text: `Effectif réduit (${wf.total}/${wf.needed}) — en pause : ${wf.paused.slice(0, 3).join(', ')}`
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
    } else if (wf.idle > 0) {
      this.bottleneck = {
        level: 'ok',
        text: `Flux fluide — ${wf.idle} travailleur${wf.idle > 1 ? 's' : ''} en attente (réserve)`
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
      this.harvState === 'to_row_end' ? 'Sortie en bout de rang' :
      this.harvState === 'returning_to_row' ? 'Reprise du rang' :
      this.harvState === 'waiting_benne' ? 'Bout de rang · Attente godiot' : 'Vidage → godiot';

    const tr0 = this.tractors[0];
    const benneLabel =
      tr0.state === 'haul_to_farm' ? 'Trajet jaune → ferme' :
      tr0.state === 'align_reverse' ? 'Mise en place cour' :
      tr0.state === 'backing_to_dump' ? 'Marche arrière → tas vert' :
      tr0.state === 'dumping_farm' ? 'Vidage flèche noire' :
      tr0.state === 'pulling_out' ? 'Sortie du hangar' :
      tr0.state === 'return_to_field' ? 'Retour au champ' :
      tr0.state === 'to_row_end' ? 'Tour du champ → bout de rang' :
      tr0.state === 'to_gate' ? 'Tour du champ → sortie' :
      tr0.state === 'wait_at_row_end' ? 'Attend en bout de rang' : 'Prêt au champ';

    const fillLabel =
      this.contState === 'filling' ? 'Tapis va-et-vient' :
      this.contState === 'standing_up' ? 'Pompe à huile ↑ (gauche)' :
      this.contState === 'waiting_manitou' ? 'Debout · Attente Manitou' :
      (this.slideProgress >= 0 ? 'Glisse conteneur du rail' : 'Attente rail vide');

    const manitouLabel =
      this.manitou.task === 'to_E' ? 'Va chercher conteneur E' :
      this.manitou.task === 'E_to_oven' ? `Transport E → Four A${this.manitou.targetOven + 1}` :
      this.manitou.task === 'to_oven_ready' ? `Sortie Four A${this.manitou.targetOven + 1}` :
      this.manitou.task === 'oven_to_F' ? 'Transport sec A → F' :
      this.manitou.task === 'dump_F' ? 'Vidage doré devant F' :
      this.manitou.task === 'fetch_yard_empty' ? 'Prend conteneur vide cour' :
      this.manitou.task === 'return_empty_to_rail' ? 'Pose conteneur vide sur rail' : 'En attente cour';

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
      railEmptyCount: this.railEmptyCount,
      maxRailContainers: this.maxRailContainers,
      ovens: this.ovens.slice(0, LAYOUT.ovens.maxBays),
      ovenCount: p.ovenCount,
      containersPerOven: p.containersPerOven || 8,
      manitouLabel,
      containersDried: this.containersDried,
      dryPileKg: Math.round(this.dryPileKg),
      gBox0Pct: Math.round((this.gBoxes[0].kg / p.baleWeight) * 100),
      gBox1Pct: Math.round((this.gBoxes[1].kg / p.baleWeight) * 100),
      sortState: this.workforce.alloc.sort === 0
        ? 'Pause (sans opérateur)'
        : (this.dryPileKg > 2
            ? (p.sortingMode === 'leafsort_ai' ? 'LeafSort IA (Pi 5)' : `Triage (${this.workforce.alloc.sort} h.)`)
            : 'Attente tabac sec'),
      lot1Bales: this.lot1TotalBales,
      lot2Kg: Math.round(this.lot2TotalKg),
      trashKg: Math.round(this.trashTotalKg),
      totalGreenTons: (this.totalGreenHarvestedKg / 1000).toFixed(1),
      workforce: this.workforce,
      transportMode: p.transportMode || 'jcb',
      feedMode: p.feedMode || 'grapple',
      sortingMode: p.sortingMode || 'manual',
      layoutVariant: p.layoutVariant || 'real',
      bottleneck: this.bottleneck
    };
  }
}
