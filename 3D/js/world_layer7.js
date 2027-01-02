import * as THREE from 'three';
import {
  createTractorBenne,
  createManitou,
  createMariottiForklift,
  createItalianHarvester,
} from './machines.js?v=3d1';
import {
  createCarModel,
  createPersonModel,
  createAnimalModel,
  createColoredTractorWithImplement,
  createCombineHarvester,
} from './world_layer7_models.js?v=3d30';

// Fast polyline helper (zero per-frame allocations)
function prepPolyline(pts, closed = false) {
  const clean = (pts || []).filter((p) => Array.isArray(p) && p.length >= 2);
  if (clean.length < 2) {
    const p0 = clean[0] || [0, 0];
    return { pts: [p0, [p0[0] + 1, p0[1]]], cum: [0, 1], totalLen: 1, closed: false };
  }
  const arr = closed ? [...clean, clean[0]] : clean;
  const cum = new Float32Array(arr.length);
  let total = 0;
  for (let i = 1; i < arr.length; i++) {
    total += Math.hypot(arr[i][0] - arr[i - 1][0], arr[i][1] - arr[i - 1][1]);
    cum[i] = total;
  }
  return { pts: arr, cum, totalLen: Math.max(0.5, total), closed };
}

function samplePolyline(path, tNorm, out) {
  const t = Math.max(0, Math.min(1, tNorm));
  const target = t * path.totalLen;
  const cum = path.cum;
  const pts = path.pts;
  let lo = 0;
  let hi = cum.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= target) lo = mid;
    else hi = mid;
  }
  const segLen = Math.max(1e-5, cum[hi] - cum[lo]);
  const f = (target - cum[lo]) / segLen;
  const p0 = pts[lo];
  const p1 = pts[hi];
  out.x = p0[0] + (p1[0] - p0[0]) * f;
  out.z = p0[1] + (p1[1] - p0[1]) * f;
  let tx = p1[0] - p0[0];
  let tz = p1[1] - p0[1];
  const tl = Math.hypot(tx, tz) || 1;
  out.tx = tx / tl;
  out.tz = tz / tl;
  return out;
}

function shortestAngleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export async function loadAndBuildLayer7(parentGroup, getTerrainHeightFn, onProgress = () => {}) {
  onProgress('Chargement Layer 7 : PNJ, Trafic D 962, 52 espèces animales & Machines…', 94);
  const res = await fetch('./data/layer7_1km.json?v=3d30');
  if (!res.ok) throw new Error(`layer7_1km.json HTTP ${res.status}`);
  const data = await res.json();

  let getH = getTerrainHeightFn;
  let layerVisible = true;
  let farmSimActive = false;

  // CRITICAL: parentGroup starts hidden in world_layer1.js — enable it here!
  parentGroup.visible = true;

  const rootGroup = new THREE.Group();
  rootGroup.name = 'Layer7_NPCs_Root';
  parentGroup.add(rootGroup);

  const peopleGroup = new THREE.Group();
  peopleGroup.name = 'Layer7_People';
  const carsGroup = new THREE.Group();
  carsGroup.name = 'Layer7_Traffic';
  const animalsGroup = new THREE.Group();
  animalsGroup.name = 'Layer7_Animals';
  const machinesGroup = new THREE.Group();
  machinesGroup.name = 'Layer7_AgMachines';
  rootGroup.add(peopleGroup, carsGroup, animalsGroup, machinesGroup);

  // ==================== 1. CONGESTED TRAFFIC & 22 CAR MODELS ====================
  const trafficLanes = (data.traffic?.lanes || []).map((l) => ({
    id: l.id,
    kind: l.kind,
    path: prepPolyline(l.pts, false),
  }));
  const laneBuckets = trafficLanes.map(() => []);
  const cars = [];
  const tmpS = { x: 0, z: 0, tx: 0, tz: 1 };
  const tmpS2 = { x: 0, z: 0, tx: 0, tz: 1 };

  for (let i = 0; i < (data.traffic?.vehicles || []).length; i++) {
    const v = data.traffic.vehicles[i];
    const laneIdx = v.lane;
    const lane = trafficLanes[laneIdx];
    if (!lane) continue;
    const built = createCarModel(v.model, v.col || 0);
    carsGroup.add(built.root);
    const car = {
      laneIdx,
      lane,
      t: Number(v.t) || 0,
      maxSpd: Number(v.spd) || 10,
      curSpd: v.jam ? 1.8 : (Number(v.spd) || 10) * 0.7,
      jam: Boolean(v.jam),
      len: built.len || 4.5,
      root: built.root,
      wheels: built.wheels || [],
      brakeMat: built.brakeMat,
      emergencyBeacon: built.emergencyBeacon,
      phase: (i * 1.37) % (Math.PI * 2),
      lastPitch: 0,
    };
    cars.push(car);
    laneBuckets[laneIdx].push(car);
  }

  // ==================== 2. ANIMATED PEOPLE (PROMENADES, DOGS, FARM WORKERS, KIDS) ====================
  const people = [];
  for (let i = 0; i < (data.people || []).length; i++) {
    const p = data.people[i];
    const path = prepPolyline(p.pts, p.role === 'kid' || p.role === 'farm_worker');
    const built = createPersonModel(p.role, p.top || 0, p.bot || 0, Boolean(p.hat), p.dog ?? -1);
    peopleGroup.add(built.root);
    people.push({
      role: p.role,
      path,
      t: Number(p.t) || 0,
      dir: p.dir >= 0 ? 1 : -1,
      spd: Number(p.spd) || 1.2,
      stride: (i * 0.93) % (Math.PI * 2),
      pauseTimer: 0,
      phase: (i * 1.71) % (Math.PI * 2),
      root: built.root,
      body: built.body,
      legL: built.legL,
      legR: built.legR,
      armL: built.armL,
      armR: built.armR,
      dogGrp: built.dogGrp,
    });
  }

  // ==================== 3. 52-SPECIES ANIMATED WILD & DOMESTIC ANIMALS ====================
  const animals = [];
  for (let i = 0; i < (data.animals || []).length; i++) {
    const a = data.animals[i];
    const built = createAnimalModel(a.sp);
    animalsGroup.add(built.root);
    animals.push({
      sp: a.sp,
      cx: Number(a.x) || 0,
      cz: Number(a.z) || 0,
      r: Math.max(0.8, Number(a.r) || 4.0),
      alt: Number(a.alt) || 0,
      ph: Number(a.ph) || (i * 0.77),
      spd: Number(a.spd) || 0.8,
      ecc: 0.65 + ((i * 37) % 35) * 0.01,
      rotOffset: ((i * 53) % 628) * 0.01,
      root: built.root,
      body: built.body,
      wingL: built.wingL,
      wingR: built.wingR,
      headGrp: built.headGrp,
      loco: built.loco,
      prevX: Number(a.x) || 0,
      prevZ: Number(a.z) || 0,
    });
  }

  // ==================== 4. ANIMATED AGRICULTURAL MACHINERY (FARM SIM MECHANICS!) ====================
  const machines = [];
  for (let i = 0; i < (data.ag_machines || []).length; i++) {
    const m = data.ag_machines[i];
    const isLoop = m.mode === 'haul_cycle';
    const path = prepPolyline(m.pts, isLoop);
    let built = null;
    if (m.kind === 'case_godiot') {
      built = createTractorBenne(m.code || '7230');
    } else if (m.kind === 'jcb_loadall') {
      built = createManitou();
    } else if (m.kind === 'mariotti_forklift') {
      built = createMariottiForklift();
    } else if (m.kind === 'italian_harvester') {
      built = createItalianHarvester();
      built.setPickerCount?.(5);
    } else if (m.kind === 'combine_harvester') {
      built = createCombineHarvester(m.col || 0x88bc28, m.rim || 0xd42828);
    } else {
      built = createColoredTractorWithImplement(m.col || 0x267c2c, m.rim || 0xf0c218, m.impl || 'round_baler');
    }
    machinesGroup.add(built.root);
    machines.push({
      kind: m.kind,
      mode: m.mode || 'field_work',
      path,
      t: Number(m.t) || 0,
      dir: 1,
      spd: Number(m.spd) || 3.0,
      simOv: Boolean(m.simOv),
      built,
      root: built.root,
      phase: (i * 1.19) % (Math.PI * 2),
      prevYaw: 0,
      hitchSmooth: 0,
    });
  }

  function syncSimOverlapVisibility() {
    for (const m of machines) {
      if (m.simOv) m.root.visible = !farmSimActive;
    }
  }

  // ==================== ANIMATION LOOP ====================
  let simClock = 0;

  function stepTraffic(dt) {
    if (!carsGroup.visible) return;
    for (let lIdx = 0; lIdx < laneBuckets.length; lIdx++) {
      const bucket = laneBuckets[lIdx];
      if (!bucket.length) continue;
      const lane = trafficLanes[lIdx];
      const totalLen = lane.path.totalLen;

      // Sort vehicles along lane from start -> end so each car checks the exact car ahead
      bucket.sort((a, b) => a.t - b.t);
      const n = bucket.length;

      for (let i = 0; i < n; i++) {
        const v = bucket[i];
        const ahead = bucket[(i + 1) % n];
        let dtAhead = ahead.t - v.t;
        if (i === n - 1) dtAhead += 1.0;
        const gapM = dtAhead * totalLen;

        // Safe following distance: tight bumper-to-bumper on Nationale D 962
        const minGap = (v.len + ahead.len) * 0.5 + (v.jam ? 2.6 : 9.0);
        let targetSpd = v.maxSpd;

        if (v.jam) {
          // Traveling stop-and-go jam wave on Nationale D 962!
          const wave1 = 0.5 + 0.5 * Math.sin(v.t * 14.0 - simClock * 0.55 + lIdx * 1.9);
          const wave2 = 0.5 + 0.5 * Math.sin(v.t * 6.5 - simClock * 0.24 - lIdx * 0.8);
          const jamFactor = Math.max(0.0, Math.min(1.0, wave1 * 0.72 + wave2 * 0.38 - 0.22));
          targetSpd = v.maxSpd * (0.04 + 0.82 * jamFactor);
          if (jamFactor < 0.14) targetSpd = 0.0;
        }

        if (n > 1) {
          if (gapM <= minGap) {
            targetSpd = 0.0;
          } else if (gapM < minGap + 15.0) {
            const frac = (gapM - minGap) / 15.0;
            targetSpd = Math.min(targetSpd, ahead.curSpd + frac * Math.max(2.0, v.maxSpd - ahead.curSpd));
          }
        }

        // Smooth realistic acceleration & braking
        const accel = targetSpd < v.curSpd ? 7.5 : 2.8;
        v.curSpd += (targetSpd - v.curSpd) * Math.min(1, dt * accel);
        if (v.curSpd < 0.04 && targetSpd < 0.05) v.curSpd = 0;

        v.t += (v.curSpd * dt) / totalLen;
        if (v.t >= 1.0) v.t -= 1.0;

        samplePolyline(lane.path, v.t, tmpS);
        const y0 = getH(tmpS.x, tmpS.z) + 0.28;
        v.root.position.set(tmpS.x, y0, tmpS.z);

        // Road slope pitch
        const yFwd = getH(tmpS.x + tmpS.tx * 2.2, tmpS.z + tmpS.tz * 2.2);
        const yBck = getH(tmpS.x - tmpS.tx * 2.2, tmpS.z - tmpS.tz * 2.2);
        const pitch = Math.max(-0.18, Math.min(0.18, -Math.atan2(yFwd - yBck, 4.4)));
        v.lastPitch += (pitch - v.lastPitch) * Math.min(1, dt * 8);

        v.root.rotation.order = 'YXZ';
        v.root.rotation.y = Math.atan2(tmpS.tx, tmpS.tz);
        v.root.rotation.x = v.lastPitch;

        // Spin wheels
        const wStep = v.curSpd * dt * 2.4;
        for (let w = 0; w < v.wheels.length; w++) {
          v.wheels[w].rotation.x += wStep;
        }

        // Dynamic glowing red brake lights in D 962 congestion!
        if (v.brakeMat) {
          const braking = v.curSpd < 1.8 || (targetSpd + 0.6 < v.curSpd);
          v.brakeMat.emissiveIntensity = braking ? 1.85 : 0.22;
        }

        // Flashing blue emergency lightbar on Gendarmerie & Ambulance
        if (v.emergencyBeacon) {
          const flash = Math.sin(simClock * 16.0 + v.phase) > 0;
          v.emergencyBeacon.scale.y = flash ? 1.35 : 0.85;
        }
      }
    }
  }

  function stepPeople(dt) {
    if (!peopleGroup.visible) return;
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      let curSpd = p.spd;

      // Occasional natural pauses for farm workers & playing kids
      if (p.role === 'farm_worker' || p.role === 'kid') {
        const cycle = Math.sin(simClock * 0.35 + p.phase);
        if (cycle < -0.58) curSpd = 0;
      }

      if (curSpd > 0.02) {
        const deltaT = (curSpd * dt) / p.path.totalLen;
        p.t += deltaT * p.dir;
        if (p.path.closed) {
          if (p.t >= 1) p.t -= 1;
          if (p.t < 0) p.t += 1;
        } else {
          if (p.t >= 1) { p.t = 1; p.dir = -1; }
          else if (p.t <= 0) { p.t = 0; p.dir = 1; }
        }
        p.stride += curSpd * dt * (p.role === 'kid' ? 5.6 : 3.9);
      }

      samplePolyline(p.path, p.t, tmpS);
      const vx = tmpS.tx * p.dir;
      const vz = tmpS.tz * p.dir;
      const y = getH(tmpS.x, tmpS.z) + 0.24;

      const moving = curSpd > 0.02;
      const swing = moving ? Math.sin(p.stride) * (p.role === 'kid' ? 0.68 : 0.52) : 0;
      const bob = moving ? Math.abs(Math.sin(p.stride)) * 0.055 : 0;

      p.root.position.set(tmpS.x, y, tmpS.z);
      p.root.rotation.y = Math.atan2(vx, vz);
      p.body.position.y = bob;
      p.legL.rotation.x = swing;
      p.legR.rotation.x = -swing;
      p.armL.rotation.x = -swing * 0.85;
      p.armR.rotation.x = p.dogGrp ? -0.35 + swing * 0.22 : swing * 0.85;

      if (p.dogGrp) {
        // Trotting companion dog beside/ahead of walker
        p.dogGrp.position.y = moving ? Math.abs(Math.sin(p.stride * 1.65)) * 0.07 : 0;
        p.dogGrp.rotation.y = Math.sin(simClock * 2.4 + p.phase) * 0.14;
      }
    }
  }

  function stepAnimals(dt) {
    if (!animalsGroup.visible) return;
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      const loco = a.loco;
      let moveRate = a.spd / Math.max(2.0, a.r);

      // Grazing animals alternate walking and lowering head to eat
      let isGrazing = false;
      if (loco === 'graze') {
        const gCycle = Math.sin(simClock * 0.28 + a.ph * 2.3);
        if (gCycle < 0.25) {
          isGrazing = true;
          moveRate *= 0.08;
        }
      } else if (loco === 'peck') {
        const pCycle = Math.sin(simClock * 0.9 + a.ph * 3.1);
        if (pCycle < 0.0) moveRate *= 0.12;
      }

      a.ph += dt * moveRate;

      let x = a.cx;
      let z = a.cz;
      const c = Math.cos(a.rotOffset);
      const s = Math.sin(a.rotOffset);

      if (loco === 'soar' || loco === 'fly' || loco === 'fly_fast') {
        // Graceful figure-8 / wide soaring loop in the sky
        const lx = Math.cos(a.ph) * a.r;
        const lz = Math.sin(a.ph * (loco === 'fly_fast' ? 2.0 : 1.0)) * a.r * a.ecc;
        x = a.cx + lx * c - lz * s;
        z = a.cz + lx * s + lz * c;
      } else if (loco === 'flutter') {
        const lx = Math.cos(a.ph * 1.7) * a.r + Math.sin(a.ph * 3.9) * (a.r * 0.25);
        const lz = Math.sin(a.ph * 1.3) * a.r * 0.8;
        x = a.cx + lx;
        z = a.cz + lz;
      } else {
        // Organic pasture / woodland / pond orbital loop
        const lx = Math.cos(a.ph) * a.r;
        const lz = Math.sin(a.ph * 1.0 + Math.sin(a.ph * 0.5) * 0.4) * a.r * a.ecc;
        x = a.cx + lx * c - lz * s;
        z = a.cz + lx * s + lz * c;
      }

      const dx = x - a.prevX;
      const dz = z - a.prevZ;
      const stepDist = Math.hypot(dx, dz);
      a.prevX = x;
      a.prevZ = z;

      let y = getH(x, z);
      if (loco === 'soar' || loco === 'fly' || loco === 'fly_fast') {
        y += a.alt + Math.sin(simClock * 0.9 + a.ph) * (a.alt > 6 ? 2.2 : 0.65);
      } else if (loco === 'flutter') {
        y += Math.max(0.6, a.alt) + Math.sin(simClock * 5.2 + a.ph * 2.0) * 0.35;
      } else if (loco === 'swim') {
        y += 0.06 + Math.sin(simClock * 2.6 + a.ph * 3.0) * 0.03;
      } else if (loco === 'swim_sub') {
        y -= 0.04;
      } else if (loco === 'hop') {
        const hopPhase = (simClock * 4.4 + a.ph * 5.0) % (Math.PI * 2);
        y += 0.16 + Math.max(0, Math.sin(hopPhase)) * 0.24;
      } else {
        y += 0.18;
      }

      a.root.position.set(x, y, z);
      if (stepDist > 1e-4) {
        a.root.rotation.y = Math.atan2(dx, dz);
      }

      // Flapping wings for birds, raptors & pollinators
      if (a.wingL && a.wingR) {
        let flap = 0;
        if (loco === 'soar') {
          // Raptors glide with spread wings, flapping occasionally
          const glide = Math.sin(simClock * 0.6 + a.ph * 2.0) > 0.65;
          flap = glide ? Math.sin(simClock * 7.5 + a.ph) * 0.55 : 0.10;
        } else if (loco === 'flutter') {
          flap = Math.sin(simClock * 26.0 + a.ph * 4.0) * 0.92;
        } else if (loco === 'fly_fast') {
          flap = Math.sin(simClock * 18.0 + a.ph * 3.0) * 0.78;
        } else if (loco === 'fly') {
          flap = Math.sin(simClock * 12.0 + a.ph * 2.0) * 0.68;
        } else {
          // Ground birds fold wings
          flap = -0.35;
        }
        a.wingL.rotation.z = flap;
        a.wingR.rotation.z = -flap;
      }

      // Grazing / pecking head animation
      if (a.headGrp) {
        if (isGrazing) {
          a.headGrp.rotation.x = 0.68 + Math.sin(simClock * 3.6 + a.ph) * 0.08;
        } else if (loco === 'peck') {
          a.headGrp.rotation.x = 0.32 + Math.max(0, Math.sin(simClock * 9.5 + a.ph * 4.0)) * 0.52;
        } else {
          a.headGrp.rotation.x = Math.sin(simClock * 1.8 + a.ph) * 0.07;
        }
      }
    }
  }

  function stepMachines(dt) {
    if (!machinesGroup.visible) return;
    for (let i = 0; i < machines.length; i++) {
      const m = machines[i];
      if (!m.root.visible) continue;

      let curSpd = m.spd;
      let fillRatio = 0.6;
      let tipAmount = 0.0;
      let boomPitch = 0.18;
      let boomReach = 0.15;
      let carryActive = false;
      let carryDry = 0.15;

      if (m.kind === 'case_godiot') {
        // Authentic Farm Sim haul cycle: dump at farmyard (t ~ 0..0.09), drive empty, load at field (t ~ 0.48..0.56), haul full!
        const t = m.t;
        if (t < 0.09) {
          curSpd = m.spd * 0.08;
          const u = t / 0.09;
          tipAmount = Math.sin(u * Math.PI); // smoothly raises & lowers Godiot bed + tailgate!
          fillRatio = Math.max(0.0, 0.96 * (1.0 - u));
        } else if (t < 0.48) {
          fillRatio = 0.0;
          tipAmount = 0.0;
        } else if (t < 0.56) {
          curSpd = m.spd * 0.12;
          const u = (t - 0.48) / 0.08;
          fillRatio = Math.min(0.96, u * 0.96);
        } else {
          fillRatio = 0.96;
          tipAmount = 0.0;
        }
        m.t = (m.t + (curSpd * dt) / m.path.totalLen) % 1.0;
      } else if (m.kind === 'jcb_loadall' || m.kind === 'mariotti_forklift') {
        // Authentic Farm Sim yard shuttle: carry loaded container one way, lift boom/mast at ends, return empty!
        const deltaT = (curSpd * dt) / m.path.totalLen;
        m.t += deltaT * m.dir;
        if (m.t >= 1.0) { m.t = 1.0; m.dir = -1; }
        else if (m.t <= 0.0) { m.t = 0.0; m.dir = 1; }

        carryActive = m.dir > 0;
        carryDry = (i % 2 === 0) ? 0.12 : 0.92; // fresh green or golden dried container!
        const nearEnd = Math.min(m.t, 1.0 - m.t);
        if (nearEnd < 0.18) {
          const lift = (0.18 - nearEnd) / 0.18;
          curSpd *= 0.35;
          boomPitch = 0.18 + lift * 0.42;
          boomReach = 0.10 + lift * 0.55;
        } else {
          boomPitch = 0.20;
          boomReach = 0.10;
        }
      } else {
        // Field work (Italian Tobacco Harvester, Combine Harvesters, 4-color Tractors w/ implements)
        const deltaT = (curSpd * dt) / m.path.totalLen;
        m.t += deltaT * m.dir;
        if (m.t >= 1.0) { m.t = 1.0; m.dir = -1; }
        else if (m.t <= 0.0) { m.t = 0.0; m.dir = 1; }
        fillRatio = 0.25 + 0.70 * m.t;
      }

      samplePolyline(m.path, m.t, tmpS);
      const vx = tmpS.tx * (m.mode === 'haul_cycle' ? 1 : m.dir);
      const vz = tmpS.tz * (m.mode === 'haul_cycle' ? 1 : m.dir);
      const yaw = Math.atan2(vx, vz);

      // Compute gentle articulated hitch angle for Case + Godiot Benne on turns
      if (m.kind === 'case_godiot') {
        const aheadT = (m.t + 0.015) % 1.0;
        samplePolyline(m.path, aheadT, tmpS2);
        const yawAhead = Math.atan2(tmpS2.tx, tmpS2.tz);
        const targetHitch = Math.max(-0.42, Math.min(0.42, -shortestAngleDiff(yaw, yawAhead) * 1.15));
        m.hitchSmooth += (targetHitch - m.hitchSmooth) * Math.min(1, dt * 4.0);
      }

      const y = getH(tmpS.x, tmpS.z) + 0.26;
      const yFwd = getH(tmpS.x + vx * 2.5, tmpS.z + vz * 2.5);
      const yBck = getH(tmpS.x - vx * 2.5, tmpS.z - vz * 2.5);
      const pitch = Math.max(-0.16, Math.min(0.16, -Math.atan2(yFwd - yBck, 5.0)));

      m.root.position.set(tmpS.x, y, tmpS.z);
      m.root.rotation.order = 'YXZ';
      m.root.rotation.y = yaw;
      m.root.rotation.x = pitch;

      // Update machine-specific visuals
      if (m.kind === 'case_godiot') {
        m.built.updateVisuals(dt, curSpd, fillRatio, tipAmount, m.hitchSmooth);
      } else if (m.kind === 'jcb_loadall' || m.kind === 'mariotti_forklift') {
        m.built.updateVisuals(
          dt,
          curSpd,
          boomPitch,
          boomReach,
          -0.05,
          carryActive ? { active: true, fill: 0.90, fourches: 4, dryFactor: carryDry } : null
        );
      } else if (m.kind === 'italian_harvester') {
        const dump = m.t > 0.94 ? (m.t - 0.94) * 5.0 : 0.0;
        m.built.updateVisuals(dt, curSpd, fillRatio, dump);
      } else if (m.kind === 'combine_harvester') {
        const wStep = curSpd * dt * 1.4;
        for (const w of m.built.wheels) w.rotation.x += wStep;
        if (m.built.reel) m.built.reel.rotation.x += dt * 3.8;
      } else {
        const wStep = curSpd * dt * 1.4;
        for (const w of m.built.wheels) w.rotation.x += wStep;
        for (const sp of (m.built.spinParts || [])) sp.rotation.y += dt * 6.5;
        if (m.built.beacon) {
          const pulse = 0.85 + 0.35 * Math.sin(simClock * 10.0 + m.phase);
          m.built.beacon.scale.set(pulse, 1, pulse);
        }
      }
    }
  }

  function update(dt) {
    if (!layerVisible || !parentGroup.visible) return;
    const clamped = Math.min(0.05, Math.max(0.0, dt));
    simClock += clamped;
    stepTraffic(clamped);
    stepPeople(clamped);
    stepAnimals(clamped);
    stepMachines(clamped);
  }

  function refreshHeights(newGetH) {
    getH = newGetH;
    // Immediately snap all entities on next micro-step
    stepTraffic(0.001);
    stepPeople(0.001);
    stepAnimals(0.001);
    stepMachines(0.001);
  }

  function setVisible(v) {
    layerVisible = Boolean(v);
    parentGroup.visible = layerVisible;
    rootGroup.visible = layerVisible;
  }

  function setSubLayerVisibility(key, v) {
    if (key === 'people') peopleGroup.visible = v;
    else if (key === 'cars') carsGroup.visible = v;
    else if (key === 'animals') animalsGroup.visible = v;
    else if (key === 'machines') machinesGroup.visible = v;
  }

  function setFarmSimActive(active) {
    farmSimActive = Boolean(active);
    syncSimOverlapVisibility();
  }

  // Run one initial placement pass so all NPCs stand cleanly on terrain at frame 0
  update(0.016);
  onProgress('Layer 7 prêt !', 98);

  return {
    meta: data.meta,
    update,
    refreshHeights,
    setVisible,
    setSubLayerVisibility,
    setFarmSimActive,
    groups: { rootGroup, peopleGroup, carsGroup, animalsGroup, machinesGroup },
  };
}
