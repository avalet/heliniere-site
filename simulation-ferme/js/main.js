import * as THREE from 'three';
import { DEFAULT_PARAMS, PRESETS, OTHER_SETUPS, LAYOUT } from './config.js?v=24';
import { createEnvironment } from './scene.js?v=24';
import { CameraController } from './camera.js?v=24';
import { FarmSimulation } from './simulation.js?v=24';

const params = { ...DEFAULT_PARAMS };
const canvas = document.getElementById('sim-canvas');
const env = createEnvironment(canvas);
const camCtrl = new CameraController(env.camera, canvas);
camCtrl.setBounds(params);
const sim = new FarmSimulation(env, params);

// Simulation playback state
let playing = true;
let speed = 1;
let followIdx = -1;

// ==================== 3D PROJECTED LABELS (HIDDEN UNLESS CLICKED/TAPPED!) ====================
const labelsLayer = document.getElementById('labels-layer');
let selectedInspectId = null;

const LABEL_DEFS = [
  { id: 'A', badge: 'A', bg: '#a855f7', text: 'Fours de séchage (×8)', getPos: () => new THREE.Vector3(LAYOUT.ovens.baseX + params.posA, 5.8, LAYOUT.ovens.centerZ), getSub: s => `${s.ovens.slice(0, s.ovenCount).filter(o => o.state !== 'empty').length}/${s.ovenCount} actifs · ${s.containersDried} séchés` },
  { id: 'B', badge: 'B', bg: '#ef4444', text: 'Hangar (zone tabac en rouge)', getPos: () => new THREE.Vector3(LAYOUT.tobaccoZone.centerX, 7.2, LAYOUT.tobaccoZone.centerZ - 10), getSub: () => 'Zone ouest 28 m dédiée au tabac' },
  { id: 'B2', badge: 'B2', bg: '#2563eb', text: '2e Grand Hangar (Triage & Stockage)', getPos: () => new THREE.Vector3(LAYOUT.secondHangar.centerX, 8.2, LAYOUT.secondHangar.centerZ), getSub: () => 'Extension double échelle · Serre déplacée au Nord' },
  { id: 'C', badge: 'C', bg: '#facc15', text: 'Grappin fixe', getPos: () => new THREE.Vector3(LAYOUT.stationC.x + params.posC, 3.8, LAYOUT.stationC.z), getSub: s => `Tas vert : ${s.greenPileKg.toLocaleString('fr-FR')} kg` },
  { id: 'DIRECT_FEED', badge: 'D+', bg: '#16a34a', text: 'Trémie Directe Benne → Tapis', getPos: () => new THREE.Vector3(LAYOUT.stationC.x - 1.5 + params.posDE, 3.8, 9.8), getSub: s => `Sans grappin · ${s.fillLabel}` },
  { id: 'D', badge: 'D', bg: '#22d3ee', text: 'Trémie & tapis va-et-vient', getPos: () => new THREE.Vector3(LAYOUT.stationD.x + params.posDE, 3.4, LAYOUT.stationD.z), getSub: s => s.fillLabel },
  { id: 'E', badge: 'E', bg: '#3b82f6', text: 'Conteneur + Pompe huile', getPos: () => new THREE.Vector3(LAYOUT.stationE.x + params.posDE, 3.2, LAYOUT.stationE.z), getSub: s => `${s.contFillPct}% · Fourches ${s.fourchesInserted}/${s.fourchesMax}` },
  { id: 'RAIL', badge: 'R', bg: '#eab308', text: 'Rail conteneurs vides', getPos: () => new THREE.Vector3(LAYOUT.stationE.x - 2.65 + params.posDE, 2.8, 3.7), getSub: s => `${s.railEmptyCount}/${s.maxRailContainers} vides en attente (rechargé par JCB)` },
  { id: 'F', badge: 'F', bg: '#9ca3af', text: 'Démêleur & Tapis triage', getPos: () => sim.sortingObj.root.position.clone().add(new THREE.Vector3(0, 3.3, 0)), getSub: s => `${s.sortState} · Tas doré ${s.dryPileKg} kg` },
  { id: 'G', badge: 'G', bg: '#ec4899', text: '2 Cartons & 2 Presses (Lot 1)', getPos: () => sim.sortingObj.root.position.clone().add(new THREE.Vector3(11.6, 4.3, 0)), getSub: s => `Box ${s.gBox0Pct}% / ${s.gBox1Pct}% · ${s.lot1Bales} balles` },
  { id: 'CREW', badge: '👷', bg: '#f59e0b', text: 'Équipe en attente (réserve)', getPos: () => new THREE.Vector3(13.5, 2.8, 1.2), getSub: s => `${s.workforce.idle} pers. disponibles (${s.workforce.total}/${s.workforce.needed})` },
  { id: 'FIELD', badge: '1', bg: '#4ade80', text: 'Champ Tabac Virginie (10 ha)', getPos: () => new THREE.Vector3(-42, 4.8, 170), getSub: s => `${s.haHarvested.toFixed(2)} / ${s.fieldArea.toFixed(1)} ha récoltés` },
  { id: 'HARVESTER', badge: '🚜', bg: '#ef4444', text: 'Récolteuse Tabac (5 hommes)', getPos: () => sim.harvesterObj.root.position.clone().add(new THREE.Vector3(0, 4.0, 0)), getSub: s => `${s.harvLabel} · Cage ${s.harvBinPct}%` },
  { id: 'TRACTOR', badge: '🚜', bg: '#16789c', text: 'Case IH 7230 + Benne Godiot', getPos: () => sim.tractorObjs[0].root.position.clone().add(new THREE.Vector3(0, 3.8, 0)), getSub: s => s.benneLabel },
  { id: 'MANITOU', badge: '🏗', bg: '#eab308', text: 'JCB 540 Téléscopique', getPos: () => sim._getActiveTransportObj().root.position.clone().add(new THREE.Vector3(0, 3.6, 0)), getSub: s => s.manitouLabel }
];

const labelEls = LABEL_DEFS.map(def => {
  const el = document.createElement('div');
  el.className = 'label-3d';
  el.innerHTML = `<span class="badge" style="background:${def.bg}">${def.badge}</span><div class="lbl-content"><span class="lbl-title">${def.text}</span><span class="lbl-sub"></span></div>`;
  labelsLayer.appendChild(el);
  return { def, el, subEl: el.querySelector('.lbl-sub') };
});

// Raycast click / tap on 3D elements to reveal their label on demand!
const raycaster = new THREE.Raycaster();
const tapNdc = new THREE.Vector2();
let tapStart = null;

canvas.addEventListener('pointerdown', e => {
  if (e.button === 0 || e.pointerType === 'touch') {
    tapStart = { x: e.clientX, y: e.clientY, t: performance.now() };
  }
});

canvas.addEventListener('pointerup', e => {
  if (!tapStart) return;
  const dist = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
  const dt = performance.now() - tapStart.t;
  tapStart = null;
  if (dist > 8 || dt > 340) return; // Ignore orbit/pan drags

  const rect = canvas.getBoundingClientRect();
  tapNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  tapNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(tapNdc, env.camera);

  const hits = raycaster.intersectObjects(env.scene.children, true);
  let foundId = null;
  for (const h of hits) {
    let cur = h.object;
    while (cur) {
      if (cur.userData && cur.userData.inspectId) {
        foundId = cur.userData.inspectId;
        break;
      }
      cur = cur.parent;
    }
    if (foundId) break;
  }
  selectedInspectId = (foundId && foundId === selectedInspectId) ? null : foundId;
});

const tmpVec = new THREE.Vector3();
let latestSnapshot = sim.getSnapshot();

function updateLabels() {
  const drawerOpenOnPhone = window.innerWidth <= 680 && !drawerBackdrop.classList.contains('hidden');
  if (drawerOpenOnPhone || (!params.showLabels && !selectedInspectId)) {
    labelsLayer.style.display = 'none';
    return;
  }
  labelsLayer.style.display = 'block';
  const w = window.innerWidth;
  const h = window.innerHeight;
  const topPad = isCompactViewport() ? 104 : 58;
  const botPad = isCompactViewport() ? 64 : 20;

  for (const { def, el, subEl } of labelEls) {
    const isSelected = def.id === selectedInspectId;
    const showThis = isSelected || (params.showLabels && !['HARVESTER', 'TRACTOR', 'MANITOU'].includes(def.id));
    if (!showThis) {
      el.style.opacity = '0';
      el.style.display = 'none';
      continue;
    }
    el.style.display = 'flex';
    el.classList.toggle('selected', isSelected);
    if (isSelected && def.getSub) {
      subEl.textContent = def.getSub(latestSnapshot);
      subEl.style.display = 'block';
    } else {
      subEl.style.display = 'none';
    }

    tmpVec.copy(def.getPos());
    tmpVec.project(env.camera);
    if (tmpVec.z > 1 || tmpVec.z < -1) {
      el.style.opacity = '0';
      continue;
    }
    const sx = (tmpVec.x * 0.5 + 0.5) * w;
    const sy = (-tmpVec.y * 0.5 + 0.5) * h;
    const visible = sx > 18 && sx < w - 18 && sy > topPad && sy < h - botPad;
    el.style.opacity = visible ? '1' : '0';
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
  }
}

// ==================== CAMERA & NAVIGATION UI ====================
const camButtons = document.querySelectorAll('.cam-btn');
const followPill = document.getElementById('follow-pill');
const followNameEl = document.getElementById('follow-name');

function setActiveCamBtn(key) {
  camButtons.forEach(b => b.classList.toggle('active', b.dataset.cam === key));
}

function focusCamera(key) {
  if (key === 'follow') {
    const targets = sim.getFollowTargets();
    followIdx = (followIdx + 1) % targets.length;
    const t = targets[followIdx];
    camCtrl.setFollow(t.getter, t.radius);
    followNameEl.textContent = t.name;
    followPill.classList.remove('hidden');
    setActiveCamBtn('follow');
  } else {
    followIdx = -1;
    followPill.classList.add('hidden');
    camCtrl.setPreset(key);
    setActiveCamBtn(key);
  }
}

camButtons.forEach(btn => {
  btn.addEventListener('click', () => focusCamera(btn.dataset.cam));
});
document.querySelectorAll('.stage-card').forEach(card => {
  card.addEventListener('click', () => {
    focusCamera(card.dataset.focus);
    if (isCompactViewport()) closeMobileDrawers();
  });
});

document.getElementById('btn-next-follow').addEventListener('click', () => focusCamera('follow'));
document.getElementById('btn-stop-follow').addEventListener('click', () => {
  followIdx = -1;
  camCtrl.stopFollow();
  followPill.classList.add('hidden');
  setActiveCamBtn('');
});

// Playback & Speed
const btnPlay = document.getElementById('btn-play');
function setPlaying(v) {
  playing = v;
  btnPlay.textContent = playing ? '⏸' : '▶';
}
btnPlay.addEventListener('click', () => setPlaying(!playing));

document.querySelectorAll('.spd-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    speed = parseFloat(btn.dataset.speed);
    document.querySelectorAll('.spd-btn').forEach(b => b.classList.toggle('active', b === btn));
  });
});

document.getElementById('btn-reset').addEventListener('click', () => {
  sim.reset();
  sim.applyParams();
});

// Keyboard shortcuts
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
  else if (e.key === '1') focusCamera('overview');
  else if (e.key === '2') focusCamera('field');
  else if (e.key === '3') focusCamera('filling');
  else if (e.key === '4') focusCamera('ovens');
  else if (e.key === '5') focusCamera('sorting');
  else if (e.key === '6') focusCamera('follow');
});

// ==================== MOBILE & TABLET DRAWER NAVIGATION ====================
const leftPanel = document.getElementById('left-panel');
const rightPanel = document.getElementById('right-panel');
const drawerBackdrop = document.getElementById('drawer-backdrop');
const mobBtnFlux = document.getElementById('mob-btn-flux');
const mobBtnConfig = document.getElementById('mob-btn-config');
const mobBtnGuide = document.getElementById('mob-btn-guide');
const mobKpiPill = document.getElementById('mob-kpi-pill');

function isCompactViewport() {
  return window.innerWidth <= 1024;
}

function closeMobileDrawers() {
  leftPanel.classList.remove('mobile-open');
  rightPanel.classList.remove('mobile-open');
  drawerBackdrop.classList.add('hidden');
  mobBtnFlux?.classList.remove('active');
  mobBtnConfig?.classList.remove('active');
}

function toggleMobileDrawer(which) {
  const target = which === 'flux' ? leftPanel : rightPanel;
  const other = which === 'flux' ? rightPanel : leftPanel;
  const btn = which === 'flux' ? mobBtnFlux : mobBtnConfig;
  const otherBtn = which === 'flux' ? mobBtnConfig : mobBtnFlux;

  const willOpen = !target.classList.contains('mobile-open');
  other.classList.remove('mobile-open');
  otherBtn?.classList.remove('active');

  if (willOpen) {
    target.classList.remove('collapsed');
    target.classList.add('mobile-open');
    btn?.classList.add('active');
    drawerBackdrop.classList.remove('hidden');
  } else {
    target.classList.remove('mobile-open');
    btn?.classList.remove('active');
    drawerBackdrop.classList.add('hidden');
  }
}

mobBtnFlux?.addEventListener('click', () => toggleMobileDrawer('flux'));
mobBtnConfig?.addEventListener('click', () => toggleMobileDrawer('config'));
drawerBackdrop?.addEventListener('click', closeMobileDrawers);

// Collapsible Side Panels & Tabs
document.querySelectorAll('.collapse-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (isCompactViewport()) {
      closeMobileDrawers();
      return;
    }
    const target = document.getElementById(btn.dataset.target);
    const collapsed = target.classList.toggle('collapsed');
    if (btn.dataset.target === 'left-panel') btn.textContent = collapsed ? '▶' : '◀';
    else btn.textContent = collapsed ? '◀' : '▶';
  });
});

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === `tab-${btn.dataset.tab}`));
  });
});

// Guide Modal
const guideModal = document.getElementById('guide-modal');
document.getElementById('btn-guide').addEventListener('click', () => guideModal.classList.remove('hidden'));
mobBtnGuide?.addEventListener('click', () => { closeMobileDrawers(); guideModal.classList.remove('hidden'); });
document.getElementById('btn-close-guide').addEventListener('click', () => guideModal.classList.add('hidden'));
guideModal.addEventListener('click', e => { if (e.target === guideModal) guideModal.classList.add('hidden'); });

// ==================== PARAMETER SLIDERS & PRESETS ====================
const SLIDER_SPECS = [
  ['totalWorkers', v => `${v} pers.`],
  ['fieldArea', v => `${v} ha`],
  ['harvesters', v => `${v} hommes`],
  ['harvSpeed', v => `${Number(v).toFixed(1)}×`],
  ['tractorCount', v => `${v}`],
  ['benneCap', v => `${Number(v).toLocaleString('fr-FR')} kg`],
  ['grappleSpeed', v => `${Number(v).toFixed(1)}×`],
  ['beltSpeed', v => `${Number(v).toFixed(1)}×`],
  ['contCap', v => `${v} kg`],
  ['fourches', v => `${v}`],
  ['ovenCount', v => `${v} fours`],
  ['containersPerOven', v => `${v} cont.`],
  ['dryDays', v => `${v} jours`],
  ['manitouSpeed', v => `${Number(v).toFixed(1)}×`],
  ['sorters', v => `${v} hommes`],
  ['sortSpeed', v => `${Number(v).toFixed(1)}×`],
  ['lot1Pct', v => `${v}%`],
  ['lot2Pct', v => `${v}%`],
  ['baleWeight', v => `${v} kg`],
  ['posC', v => `${Number(v).toFixed(1)} m`],
  ['posDE', v => `${Number(v).toFixed(1)} m`],
  ['posFG', v => `${Number(v).toFixed(1)} m`],
  ['posA', v => `${Number(v).toFixed(1)} m`],
  ['hangarScale', v => `${v}%`],
  ['sunHour', v => {
    const h = Math.floor(v);
    const m = Math.round((v % 1) * 60);
    return `${String(h).padStart(2, '0')}h${String(m).padStart(2, '0')}`;
  }]
];

function syncSlidersToUI() {
  for (const [key, fmt] of SLIDER_SPECS) {
    const inp = document.getElementById(`inp-${key}`);
    const val = document.getElementById(`val-${key}`);
    if (inp) inp.value = params[key];
    if (val) val.textContent = fmt(params[key]);
  }
  updateLayoutMetricsUI();
}

function updateLayoutMetricsUI() {
  const d = sim.getLayoutDistances();
  document.getElementById('dist-ea').textContent = `${d.dEA} m`;
  document.getElementById('dist-af').textContent = `${d.dAF} m`;
  document.getElementById('dist-field').textContent = `${d.dField} m`;
  // Also update field area text on 3D label
  const fieldLbl = labelEls.find(l => l.def.id === 'FIELD');
  if (fieldLbl) {
    fieldLbl.el.querySelector('.lbl-title').textContent = `Champ Tabac Virginie (${params.fieldArea} ha)`;
  }
  const ovenLbl = labelEls.find(l => l.def.id === 'A');
  if (ovenLbl) {
    ovenLbl.el.querySelector('.lbl-title').textContent = `Fours de séchage (×${params.ovenCount})`;
  }
}

for (const [key, fmt] of SLIDER_SPECS) {
  const inp = document.getElementById(`inp-${key}`);
  const val = document.getElementById(`val-${key}`);
  if (!inp) continue;
  inp.addEventListener('input', () => {
    params[key] = parseFloat(inp.value);
    // Keep lot1 + lot2 <= 96% so trash is always >= 4%
    if (key === 'lot1Pct' && params.lot1Pct + params.lot2Pct > 96) {
      params.lot2Pct = 96 - params.lot1Pct;
      document.getElementById('inp-lot2Pct').value = params.lot2Pct;
      document.getElementById('val-lot2Pct').textContent = `${params.lot2Pct}%`;
    }
    if (key === 'lot2Pct' && params.lot1Pct + params.lot2Pct > 96) {
      params.lot1Pct = 96 - params.lot2Pct;
      document.getElementById('inp-lot1Pct').value = params.lot1Pct;
      document.getElementById('val-lot1Pct').textContent = `${params.lot1Pct}%`;
    }
    if (val) val.textContent = fmt(params[key]);
    sim.applyParams();
    camCtrl.setBounds(params);
    updateLayoutMetricsUI();
  });
}

// ==================== OTHER SETUPS TAB (10 CONFIGURATIONS + OK BUTTON) ====================
const setupsListEl = document.getElementById('setups-list');
const btnApplySetup = document.getElementById('btn-apply-setup');
const setupAppliedMsg = document.getElementById('setup-applied-msg');
let selectedSetupId = OTHER_SETUPS[0].id;
let activeSetupId = OTHER_SETUPS[0].id;

function renderOtherSetups() {
  if (!setupsListEl) return;
  setupsListEl.innerHTML = '';
  for (const s of OTHER_SETUPS) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'setup-card' + (s.id === selectedSetupId ? ' selected' : '');
    const isActive = s.id === activeSetupId;
    card.innerHTML = `
      <div class="setup-card-head">
        <span class="setup-card-title">${s.name}</span>
        ${isActive ? '<span class="setup-active-badge">Actif</span>' : ''}
      </div>
      <div class="setup-card-desc">${s.desc}</div>
      <div class="setup-tags">${s.tags.map(t => `<span class="setup-tag">${t}</span>`).join('')}</div>
    `;
    card.addEventListener('click', () => {
      selectedSetupId = s.id;
      renderOtherSetups();
    });
    setupsListEl.appendChild(card);
  }
}

btnApplySetup?.addEventListener('click', () => {
  const chosen = OTHER_SETUPS.find(s => s.id === selectedSetupId);
  if (!chosen) return;
  // Reset mode flags & layout offsets before applying chosen setup
  params.transportMode = DEFAULT_PARAMS.transportMode;
  params.feedMode = DEFAULT_PARAMS.feedMode;
  params.sortingMode = DEFAULT_PARAMS.sortingMode;
  params.layoutVariant = DEFAULT_PARAMS.layoutVariant;
  params.posC = 0;
  params.posDE = 0;
  params.posFG = 0;
  params.posA = 0;
  params.hangarScale = 100;
  Object.assign(params, chosen.params);
  activeSetupId = chosen.id;
  syncSlidersToUI();
  sim.applyParams();
  camCtrl.setBounds(params);
  renderOtherSetups();
  if (setupAppliedMsg) {
    setupAppliedMsg.textContent = `✓ Appliqué : ${chosen.name}`;
    setupAppliedMsg.classList.remove('hidden');
    clearTimeout(btnApplySetup._t);
    btnApplySetup._t = setTimeout(() => setupAppliedMsg.classList.add('hidden'), 2600);
  }
  if (isCompactViewport()) {
    setTimeout(closeMobileDrawers, 550);
  }
});

renderOtherSetups();

// Presets
document.querySelectorAll('.preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const preset = PRESETS[btn.dataset.preset];
    if (!preset) return;
    Object.assign(params, preset);
    document.querySelectorAll('.preset-btn').forEach(b => b.classList.toggle('active', b === btn));
    syncSlidersToUI();
    sim.applyParams();
    camCtrl.setBounds(params);
  });
});

document.getElementById('btn-reset-layout').addEventListener('click', () => {
  params.posC = 0;
  params.posDE = 0;
  params.posFG = 0;
  params.posA = 0;
  params.hangarScale = 100;
  syncSlidersToUI();
  sim.applyParams();
  camCtrl.setBounds(params);
});

// Display Toggles
const TOGGLE_MAP = [
  ['chk-overlay', 'showOverlay'],
  ['chk-labels', 'showLabels'],
  ['chk-cutaway', 'cutawayRoofs'],
  ['chk-arrows', 'showArrows'],
  ['chk-route', 'showRoute'],
  ['chk-cinematic', 'cinematicFx']
];
for (const [elId, key] of TOGGLE_MAP) {
  const chk = document.getElementById(elId);
  if (!chk) continue;
  chk.checked = params[key];
  chk.addEventListener('change', () => {
    params[key] = chk.checked;
    sim.applyParams();
  });
}

// ==================== LIVE HUD UPDATE ====================
const ovenMiniGrid = document.getElementById('oven-mini-grid');
const ovenCells = [];
for (let i = 0; i < LAYOUT.ovens.maxBays; i++) {
  const cell = document.createElement('div');
  cell.className = 'oven-cell';
  cell.innerHTML = `<div class="ov-bar"></div><span>${i + 1}</span>`;
  ovenMiniGrid.appendChild(cell);
  ovenCells.push(cell);
}

const hudEls = {
  bnBox: document.getElementById('bottleneck-banner'),
  bnText: document.getElementById('bn-text'),
  day: document.getElementById('kpi-day'),
  ha: document.getElementById('kpi-ha'),
  barField: document.getElementById('bar-field'),
  crew: document.getElementById('kpi-crew'),
  crewLine: document.getElementById('crew-status-line'),
  stHarvest: document.getElementById('st-harvest'),
  harvBin: document.getElementById('kpi-harv-bin'),
  benneState: document.getElementById('kpi-benne-state'),
  stFill: document.getElementById('st-fill'),
  greenPile: document.getElementById('kpi-green-pile'),
  contFill: document.getElementById('kpi-cont-fill'),
  fourches: document.getElementById('kpi-fourches'),
  stDry: document.getElementById('st-dry'),
  manitou: document.getElementById('kpi-manitou'),
  driedCount: document.getElementById('kpi-dried-count'),
  stSort: document.getElementById('st-sort'),
  dryPile: document.getElementById('kpi-dry-pile'),
  gBoxes: document.getElementById('kpi-g-boxes'),
  lot1: document.getElementById('kpi-lot1'),
  lot2: document.getElementById('kpi-lot2'),
  trash: document.getElementById('kpi-trash'),
  greenTot: document.getElementById('kpi-green-total')
};

function updateHUD() {
  const s = sim.getSnapshot();
  latestSnapshot = s;
  hudEls.bnBox.className = `bottleneck-box ${s.bottleneck.level}`;
  hudEls.bnText.textContent = s.bottleneck.text;

  hudEls.day.textContent = s.dayStr;
  hudEls.ha.textContent = `${s.haHarvested.toFixed(2)} / ${s.fieldArea.toFixed(1)} ha`;
  hudEls.barField.style.width = `${Math.min(100, (s.haHarvested / Math.max(1, s.fieldArea)) * 100).toFixed(1)}%`;

  if (s.workforce) {
    const wf = s.workforce;
    const crewTxt = wf.idle > 0
      ? `${wf.active}/${wf.needed} actifs · +${wf.idle} en attente`
      : (wf.mode === 'solo' ? `1/${wf.needed} · Mode Solo` : `${wf.active}/${wf.needed} actifs`);
    if (hudEls.crew) hudEls.crew.textContent = crewTxt;
    if (hudEls.crewLine) {
      hudEls.crewLine.textContent = wf.idle > 0
        ? `${wf.active} actifs · ${wf.idle} opérateur(s) en réserve`
        : (wf.mode === 'solo'
            ? `Mode solo : 1 personne enchaîne les ${wf.needed} postes`
            : (wf.paused.length > 0 ? `Pause : ${wf.paused.slice(0, 3).join(', ')}` : `${wf.active} actifs / ${wf.needed} requis · flux nominal`));
      hudEls.crewLine.className = `crew-status-line ${wf.mode === 'solo' || wf.paused.length > 0 ? 'warn' : (wf.idle > 0 ? 'surplus' : '')}`;
    }
  }
  const mLbl = labelEls.find(l => l.def.id === 'MANITOU');
  if (mLbl) {
    mLbl.el.querySelector('.lbl-title').textContent =
      s.transportMode === 'mariotti' ? 'Chariot Électrique V. Mariotti Mini 6' :
      s.transportMode === 'rail_manual' ? 'Chariot sur Rail Manuel' :
      'JCB 540 Téléscopique';
  }
  const fLbl = labelEls.find(l => l.def.id === 'F');
  if (fLbl) {
    fLbl.el.querySelector('.lbl-title').textContent =
      s.sortingMode === 'leafsort_ai' ? 'LeafSort Vision IA (Pi 5 + 3 Servos)' : 'Démêleur & Tapis triage';
  }

  hudEls.stHarvest.textContent = s.harvLabel;
  hudEls.harvBin.textContent = `${s.harvBinPct}%`;
  hudEls.benneState.textContent = s.benneLabel;

  hudEls.stFill.textContent = s.fillLabel;
  hudEls.greenPile.textContent = `${s.greenPileKg.toLocaleString('fr-FR')} kg`;
  hudEls.contFill.textContent = `${s.contFillPct}%`;
  hudEls.fourches.textContent = `${s.fourchesInserted}/${s.fourchesMax}`;

  const activeCuring = s.ovens.slice(0, s.ovenCount).filter(o => o.state !== 'empty').length;
  hudEls.stDry.textContent = `${activeCuring}/${s.ovenCount} occupés`;
  hudEls.manitou.textContent = s.manitouLabel;
  hudEls.driedCount.textContent = `${s.containersDried}`;

  // Update mini oven bars (Blue = loading 1..8, Orange->Yellow = curing, Green/Yellow = unloading yellow containers!)
  const loadingBay = s.ovens.slice(0, s.ovenCount).find(o => o.state === 'loading');
  hudEls.stDry.textContent = loadingBay
    ? `Charg. A${loadingBay.index + 1} (${loadingBay.count}/${s.containersPerOven})`
    : `${activeCuring}/${s.ovenCount} actifs`;

  ovenMiniGrid.style.gridTemplateColumns = `repeat(${Math.min(10, s.ovenCount)}, 1fr)`;
  ovenCells.forEach((cell, i) => {
    cell.style.display = i < s.ovenCount ? 'flex' : 'none';
    const ov = s.ovens[i];
    const bar = cell.querySelector('.ov-bar');
    const lbl = cell.querySelector('span');
    if (ov.state === 'empty') {
      bar.style.height = '0%';
      lbl.textContent = `${i + 1}`;
      cell.title = `Four A${i + 1} : Vide`;
    } else if (ov.state === 'loading') {
      bar.style.height = `${Math.round((ov.count / Math.max(1, s.containersPerOven)) * 100)}%`;
      bar.style.background = '#3b82f6';
      lbl.textContent = `${ov.count}`;
      cell.title = `Four A${i + 1} : Chargement ${ov.count}/${s.containersPerOven} conteneurs verts`;
    } else if (ov.state === 'unloading') {
      bar.style.height = `${Math.round((ov.count / Math.max(1, s.containersPerOven)) * 100)}%`;
      bar.style.background = '#facc15';
      lbl.textContent = `${ov.count}`;
      cell.title = `Four A${i + 1} : Sec jaune — ${ov.count}/${s.containersPerOven} à sortir`;
    } else {
      bar.style.height = `${Math.round(ov.progress * 100)}%`;
      bar.style.background = ov.progress > 0.6 ? '#eab308' : '#f97316';
      lbl.textContent = `${i + 1}`;
      cell.title = `Four A${i + 1} : Séchage ${Math.round(ov.progress * 100)}% (${ov.count} conteneurs)`;
    }
  });

  hudEls.stSort.textContent = s.sortState;
  hudEls.dryPile.textContent = `${s.dryPileKg} kg`;
  hudEls.gBoxes.textContent = `${s.gBox0Pct}% / ${s.gBox1Pct}%`;

  hudEls.lot1.textContent = `${s.lot1Bales}`;
  hudEls.lot2.textContent = `${s.lot2Kg} kg`;
  hudEls.trash.textContent = `${s.trashKg} kg`;
  hudEls.greenTot.textContent = `${s.totalGreenTons} t`;
  if (mobKpiPill) {
    mobKpiPill.textContent = `${s.haHarvested.toFixed(1)} ha · ${s.lot1Bales}📦`;
  }
}

// ==================== RESIZE & ORIENTATION CHANGE ====================
function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  env.camera.aspect = w / h;
  env.camera.fov = w <= 960 ? (w < h ? 55 : 48) : 46;
  env.camera.updateProjectionMatrix();
  env.renderer.setSize(w, h);
  if (!isCompactViewport()) {
    closeMobileDrawers();
  }
}
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));

syncSlidersToUI();
updateHUD();

const cinematicFxEl = document.getElementById('cinematic-fx');
const horizonBlurFxEl = document.getElementById('horizon-blur-fx');
const zoomBlurFxEl = document.getElementById('zoom-blur-fx');

let lastTime = performance.now();
let hudAccum = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (playing) {
    const totalSimDt = rawDt * speed;
    const steps = Math.max(1, Math.ceil(totalSimDt / 0.05));
    const subDt = totalSimDt / steps;
    for (let i = 0; i < steps; i++) {
      sim.step(subDt);
    }
  }

  // Always animate drifting clouds, flapping birds, & hangar dust motes smoothly!
  env.updateAtmosphere(rawDt);

  camCtrl.update(rawDt);
  if (cinematicFxEl && zoomBlurFxEl) {
    const fxOn = params.cinematicFx !== false;
    cinematicFxEl.style.opacity = fxOn ? '1' : '0';

    // Outer-area horizon mist & depth blur: intensifies when pitched toward the horizon, zoomed out, or near the red boundary
    const pitchHorizon = Math.max(0, Math.min(1, (camCtrl.spherical.phi - 0.50) / 0.72));
    const farZoom = Math.max(0, Math.min(1, (camCtrl.spherical.radius - 75) / 145));
    const edgeProx = camCtrl.edgeProximity || 0;

    if (horizonBlurFxEl) {
      const horizonAmt = Math.min(0.95, pitchHorizon * (0.48 + farZoom * 0.42 + edgeProx * 0.25) + edgeProx * 0.22);
      horizonBlurFxEl.style.opacity = fxOn ? String(horizonAmt.toFixed(3)) : '0';
    }

    // Combine dynamic zoom-speed blur, close-up macro DOF, and peripheral outer-area/boundary zoom blur!
    const closeDof = Math.max(0, (32 - camCtrl.spherical.radius) / 32) * 0.34;
    const outerPeripheralBlur = farZoom * 0.38 + edgeProx * 0.42;
    const totalBlur = Math.min(0.92, camCtrl.zoomBlurIntensity * 0.85 + closeDof + outerPeripheralBlur);
    zoomBlurFxEl.style.opacity = fxOn ? String(totalBlur.toFixed(3)) : '0';
  }

  env.renderer.render(env.scene, env.camera);
  updateLabels();

  hudAccum += rawDt;
  if (hudAccum >= 0.14) {
    hudAccum = 0;
    updateHUD();
  }
}

requestAnimationFrame(animate);
