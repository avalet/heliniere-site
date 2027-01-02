import * as THREE from 'three';
import { DEFAULT_PARAMS, PRESETS, OTHER_SETUPS, LAYOUT } from './config.js?v=3d1';
import { createEnvironment } from './scene.js?v=3d1';
import { CameraController } from './camera.js?v=3d27';
import { FarmSimulation } from './simulation.js?v=3d1';
import { loadAndBuildLayer1 } from './world_layer1.js?v=3d31';
import { loadAndBuildLayer2 } from './world_layer2.js?v=3d22';
import { loadAndBuildLayer3 } from './world_layer3.js?v=3d29';
import { loadAndBuildLayer4 } from './world_layer4.js?v=3d32';
import { loadAndBuildLayer5 } from './world_layer5.js?v=3d32';
import { loadAndBuildLayer6 } from './world_layer6.js?v=3d29';
import { loadAndBuildLayer7 } from './world_layer7.js?v=3d30';
import { loadAndBuildLayer8 } from './world_layer8.js?v=3d32';

const params = { ...DEFAULT_PARAMS };
const canvas = document.getElementById('sim-canvas');
const env = createEnvironment(canvas);
const camCtrl = new CameraController(env.camera, canvas);
const sim = new FarmSimulation(env, params);

// Layer & UI state (Step 1 default: clean Layer 1, farm controls hidden!)
let farmSimActive = false;
let showWorldLabels = true;
let layer1 = null;
let layer2 = null;
let layer3 = null;
let layer4 = null;
let layer5 = null;
let layer6 = null;
let layer7 = null;
let layer8 = null;
let playing = true;
let speed = 1;
let followIdx = -1;

// DOM refs
const loadingOverlay = document.getElementById('loading-overlay');
const loadingText = document.getElementById('loading-text');
const loadingBar = document.getElementById('loading-bar');
const btnLayers = document.getElementById('btn-layers');
const btnAdvanced = document.getElementById('btn-advanced');
const layersPanel = document.getElementById('layers-panel');
const advancedPanel = document.getElementById('advanced-panel');
const farmToolbar = document.getElementById('farm-toolbar');
const leftPanel = document.getElementById('left-panel');
const rightPanel = document.getElementById('right-panel');
const mobileDock = document.getElementById('mobile-dock');
const guideFab = document.getElementById('btn-guide');
const drawerBackdrop = document.getElementById('drawer-backdrop');
const advFarmShortcuts = document.getElementById('adv-farm-shortcuts');
const worldStatusText = document.getElementById('world-status-text');
const buildingInspector = document.getElementById('building-inspector');
const worldLabelsLayer = document.getElementById('world-labels-layer');

function setProgress(msg, pct) {
  if (loadingText) loadingText.textContent = msg;
  if (loadingBar) loadingBar.style.width = `${pct}%`;
}

// ==================== LOAD LAYER 1 (1 KM RADIUS AROUND LA HÉLINIÈRE) ====================
let worldLabelEls = [];
loadAndBuildLayer1(env.scene, setProgress)
  .then((l1) => {
    layer1 = l1;
    camCtrl.setHeightProvider((x, z) => l1.getTerrainHeight(x, z));

    // Align Farm Simulation exactly to IGN Hangar B
    const a = l1.farmSimAnchor;
    env.placeFarmSimAt(a.x, a.y, a.z, a.scale);
    camCtrl.setFarmTransformFn((localVec) => env.farmSimGroup.localToWorld(localVec.clone()));

    // Populate SSOT stats inside Advanced Settings
    const m = l1.meta;
    const c = m.counts || {};
    document.getElementById('stat-blds').textContent = `${c.buildings ?? '—'} (+${c.buildings_cadastre_extra ?? 0} cad.)`;
    document.getElementById('stat-roads').textContent = `${c.roads ?? '—'}`;
    document.getElementById('stat-water').textContent = `${c.water_surfaces ?? '—'}`;
    document.getElementById('stat-elev').textContent = `${m.elev_min_m?.toFixed(0)}–${m.elev_max_m?.toFixed(0)} m`;

    // Build projected lieu-dit / hamlet labels
    worldLabelsLayer.innerHTML = '';
    worldLabelEls = (l1.labels || []).map((lbl) => {
      const el = document.createElement('div');
      el.className = `world-lbl ${lbl.kind || 'hamlet'}`;
      el.textContent = lbl.name;
      worldLabelsLayer.appendChild(el);
      return { lbl, el };
    });

    // Apply initial camera preset with real elevation target
    camCtrl.setWorldPreset('worldOverview', true);
    updateStatusPill();

    // Load Layer 2 (LiDAR HD + multi-satellite verified trees, bushes, rocks & plants)
    return loadAndBuildLayer2(l1.groups.layer2Group, (x, z) => l1.getTerrainHeight(x, z), setProgress)
      .then((l2) => {
        layer2 = l2;
        const c2 = (l2.meta && l2.meta.counts) || {};
        const elT = document.getElementById('stat-trees');
        const elB = document.getElementById('stat-bushes');
        const elRP = document.getElementById('stat-rocks-plants');
        const elW = document.getElementById('stat-walkways');
        if (elT) elT.textContent = `${c2.trees ?? '—'}`;
        if (elB) elB.textContent = `${c2.bushes ?? '—'}`;
        if (elRP) elRP.textContent = `${c2.rocks ?? '—'} / ${c2.plants ?? '—'}`;
        if (elW) elW.textContent = `${c2.walkways ?? '—'} (${Number(l2.meta?.walkways_total_km ?? 0).toFixed(1)} km)`;
        updateStatusPill();
      })
      .catch((err2) => {
        console.error('Layer 2 load error:', err2);
      })
      .then(() => {
        // Load Layer 3 (LiDAR pitched buildings, procedural Mayenne facades, silos & local landmarks)
        return loadAndBuildLayer3(l1.groups.layer3Group, (x, z) => l1.getTerrainHeight(x, z), setProgress)
          .then((l3) => {
            layer3 = l3;
            if (document.getElementById('chk-layer-3')?.checked) {
              l1.setLayer3Active(true);
            }
            const rm = (l3.meta && l3.meta.roof_materials) || {};
            const c3 = (l3.meta && l3.meta.counts) || {};
            const elR = document.getElementById('stat-l3-roofs');
            const elL = document.getElementById('stat-l3-landmarks');
            if (elR) elR.textContent = `${rm.slate ?? 0} ard. · ${rm.terracotta ?? 0} tuile · ${rm.metal ?? 0} tôle · MNS 0.5m`;
            if (elL) elL.textContent = `${c3.farm_structures ?? 0} silos · ${c3.bridges ?? 0} ponts · ${c3.pontoons ?? 0} pontons`;
            updateStatusPill();
          })
          .catch((err3) => {
            console.error('Layer 3 load error:', err3);
          });
      })
      .then(() => {
        // Load Layer 4 (IGN Panoramax + Google Street View micro-details, 100% procedural)
        return loadAndBuildLayer4(l1.groups.layer4Group, (x, z) => l1.getTerrainHeight(x, z), setProgress)
          .then((l4) => {
            layer4 = l4;
            const fp = l4.getFacadePack?.();
            if (fp) layer3?.setLayer4FacadePack?.(fp);
            const c4 = (l4.meta && l4.meta.counts) || {};
            const elL4 = document.getElementById('stat-l4-details');
            if (elL4) {
              elL4.textContent = `${fp ? `${fp.wallTextureCount} façades · ${fp.roofTextureCount} toits · ${fp.bumpCount} PBR · ` : ''}${(c4.village_walls ?? 0) + (c4.brandes_walls ?? 0)} murs`;
            }
            syncSurfacePriority();
            updateStatusPill();
          })
          .catch((err4) => {
            console.error('Layer 4 load error:', err4);
          });
      })
      .then(() => {
        // Load Layer 5 (34 procedural 512px non-field/non-building surface textures + 6 PBR bump maps)
        return loadAndBuildLayer5(l1.groups.layer5Group, (x, z) => l1.getTerrainHeight(x, z), setProgress)
          .then((l5) => {
            layer5 = l5;
            const l5On = Boolean(document.getElementById('chk-layer-5')?.checked);
            const rOn = Boolean(document.getElementById('chk-sub-l5-roads')?.checked);
            const rsOn = Boolean(document.getElementById('chk-sub-l5-roadsides')?.checked);
            l5.setVisible(l5On);
            l1.setLayer5RoadsActive(l5On && rOn);
            layer4?.setVergesHiddenByL5(l5On && rsOn);
            const elL5 = document.getElementById('stat-l5-textures');
            if (elL5 && l5.meta) {
              elL5.textContent = `${l5.meta.surface_texture_count} surf. + ${l5.meta.bump_map_count} PBR = ${l5.meta.total_texture_count}`;
            }
            syncSurfacePriority();
            updateStatusPill();
          })
          .catch((err5) => {
            console.error('Layer 5 load error:', err5);
          });
      })
      .then(() => {
        // Load Layer 6 (Sculpted 3D facades, camera-streamed dense 3D crops, bridges/curbs, farm/cemetery/lake & micro-nature)
        return loadAndBuildLayer6(l1.groups.layer6Group, (x, z) => l1.getTerrainHeight(x, z), layer3?.getFieldsData?.(), setProgress)
          .then((l6) => {
            layer6 = l6;
            const l6On = Boolean(document.getElementById('chk-layer-6')?.checked);
            l6.setVisible(l6On);
            const elL6 = document.getElementById('stat-l6-models');
            if (elL6 && l6.meta?.counts) {
              const c6 = l6.meta.counts;
              elL6.textContent = `${c6.sculpt_wings} façades · ${c6.shutters_3d} volets · ${c6.headstones} tombes · ${c6.ferns} foug.`;
            }
            syncSurfacePriority();
            updateStatusPill();
          })
          .catch((err6) => {
            console.error('Layer 6 load error:', err6);
          });
      })
      .then(() => {
        // Load Layer 7 (Animated NPCs: 120 people, 114 cars / 22 models w/ congested D 962, 425 animals / 52 species, 16 ag machines)
        return loadAndBuildLayer7(l1.groups.layer7Group, (x, z) => l1.getTerrainHeight(x, z), setProgress)
          .then((l7) => {
            layer7 = l7;
            const l7On = Boolean(document.getElementById('chk-layer-7')?.checked);
            l7.setVisible(l7On);
            l7.setFarmSimActive(farmSimActive);
            const elL7 = document.getElementById('stat-l7-npcs');
            if (elL7 && l7.meta?.counts) {
              const c7 = l7.meta.counts;
              elL7.textContent = `${c7.people} gens · ${c7.vehicles} véh. (${c7.car_models} mod.) · ${c7.animals} anim. (${c7.animal_species} esp.) · ${c7.ag_machines} engins`;
            }
            updateStatusPill();
          })
          .catch((err7) => {
            console.error('Layer 7 load error:', err7);
          });
      })
      .then(() => {
        // Load Layer 8 (100 authentic French rural & Mayenne street micro-realism elements)
        return loadAndBuildLayer8(l1.groups.layer8Group, (x, z) => l1.getTerrainHeight(x, z), setProgress)
          .then((l8) => {
            layer8 = l8;
            const l8On = Boolean(document.getElementById('chk-layer-8')?.checked);
            l8.setVisible(l8On);
            const elL8 = document.getElementById('stat-l8-elements');
            if (elL8 && l8.meta) {
              elL8.textContent = `${l8.meta.element_types_active}/${l8.meta.element_types_total} types · ${l8.meta.total_instances} objets`;
            }
            syncSurfacePriority();
            updateStatusPill();
          })
          .catch((err8) => {
            console.error('Layer 8 load error:', err8);
          });
      })
      .finally(() => {
        setTimeout(() => {
          loadingOverlay?.classList.add('fade-out');
          setTimeout(() => loadingOverlay?.remove(), 500);
        }, 180);
      });
  })
  .catch((err) => {
    console.error('Layer 1 load error:', err);
    setProgress(`Erreur de chargement : ${err.message}`, 100);
  });

function updateStatusPill() {
  if (!worldStatusText) return;
  const parts = [];
  if (document.getElementById('chk-layer-1')?.checked) parts.push('Layer 1');
  if (layer2 && document.getElementById('chk-layer-2')?.checked) parts.push('Layer 2');
  if (layer3 && document.getElementById('chk-layer-3')?.checked) parts.push('Layer 3');
  if (layer4 && document.getElementById('chk-layer-4')?.checked) parts.push('Layer 4');
  if (layer5 && document.getElementById('chk-layer-5')?.checked) parts.push('Layer 5');
  if (layer6 && document.getElementById('chk-layer-6')?.checked) parts.push('Layer 6');
  if (layer7 && document.getElementById('chk-layer-7')?.checked) parts.push('Layer 7');
  if (layer8 && document.getElementById('chk-layer-8')?.checked) parts.push('Layer 8');
  if (document.getElementById('chk-layer-ign')?.checked) parts.push('IGN');
  if (document.getElementById('chk-layer-sat')?.checked) parts.push('Satellite');
  if (document.getElementById('chk-layer-osm')?.checked) parts.push('OSM');
  if (document.getElementById('chk-layer-lidar')?.checked) parts.push('LiDAR');
  if (document.getElementById('chk-layer-sursol')?.checked) parts.push('Sursol HD');
  if (document.getElementById('chk-layer-bldtypes')?.checked) parts.push('Types');
  if (document.getElementById('chk-layer-elev')?.checked) parts.push('Relief');
  if (document.getElementById('chk-layer-fields')?.checked) parts.push('Parcelles');
  if (farmSimActive) parts.push('Simulation Ferme');
  worldStatusText.textContent = `${parts.length ? parts.join(' + ') : 'Aucune couche'} · Rayon 1 km`;
}

// ==================== DRAWERS: LAYERS & ADVANCED SETTINGS ====================
function setDrawerState(which, open) {
  if (which === 'layers') {
    layersPanel.classList.toggle('hidden', !open);
    btnLayers.classList.toggle('active', open);
    btnLayers.setAttribute('aria-expanded', String(open));
    if (open) {
      advancedPanel.classList.add('hidden');
      btnAdvanced.classList.remove('active');
      btnAdvanced.setAttribute('aria-expanded', 'false');
    }
  } else {
    advancedPanel.classList.toggle('hidden', !open);
    btnAdvanced.classList.toggle('active', open);
    btnAdvanced.setAttribute('aria-expanded', String(open));
    if (open) {
      layersPanel.classList.add('hidden');
      btnLayers.classList.remove('active');
      btnLayers.setAttribute('aria-expanded', 'false');
    }
  }
}

btnLayers.addEventListener('click', () => setDrawerState('layers', layersPanel.classList.contains('hidden')));
document.getElementById('btn-close-layers').addEventListener('click', () => setDrawerState('layers', false));
btnAdvanced.addEventListener('click', () => setDrawerState('advanced', advancedPanel.classList.contains('hidden')));
document.getElementById('btn-close-advanced').addEventListener('click', () => setDrawerState('advanced', false));

// World Camera Bar
const worldCamBtns = document.querySelectorAll('.world-cam-btn');
worldCamBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    worldCamBtns.forEach(b => b.classList.toggle('active', b === btn));
    camCtrl.setWorldPreset(btn.dataset.wcam);
  });
});

// ==================== LAYER CONTROLS ====================
const chkIgn = document.getElementById('chk-layer-ign');
const chkSat = document.getElementById('chk-layer-sat');
const chkOsm = document.getElementById('chk-layer-osm');
const ignOpacityRow = document.getElementById('ign-opacity-row');
const satOpacityRow = document.getElementById('sat-opacity-row');
const osmOpacityRow = document.getElementById('osm-opacity-row');
const inpIgnOpacity = document.getElementById('inp-ign-opacity');
const inpSatOpacity = document.getElementById('inp-sat-opacity');
const inpOsmOpacity = document.getElementById('inp-osm-opacity');

chkIgn.addEventListener('change', () => {
  layer1?.setReferenceVisible('ign', chkIgn.checked);
  ignOpacityRow.classList.toggle('hidden', !chkIgn.checked);
  setTimeout(syncSurfacePriority, 40);
  updateStatusPill();
});
inpIgnOpacity.addEventListener('input', () => {
  const v = parseInt(inpIgnOpacity.value, 10);
  document.getElementById('val-ign-opacity').textContent = `${v}%`;
  layer1?.setReferenceOpacity('ign', v / 100);
  syncSurfacePriority();
});

chkSat.addEventListener('change', () => {
  layer1?.setReferenceVisible('sat', chkSat.checked);
  satOpacityRow.classList.toggle('hidden', !chkSat.checked);
  setTimeout(syncSurfacePriority, 40);
  updateStatusPill();
});
inpSatOpacity.addEventListener('input', () => {
  const v = parseInt(inpSatOpacity.value, 10);
  document.getElementById('val-sat-opacity').textContent = `${v}%`;
  layer1?.setReferenceOpacity('sat', v / 100);
  syncSurfacePriority();
});

chkOsm.addEventListener('change', () => {
  layer1?.setReferenceVisible('osm', chkOsm.checked);
  osmOpacityRow.classList.toggle('hidden', !chkOsm.checked);
  setTimeout(syncSurfacePriority, 40);
  updateStatusPill();
});
inpOsmOpacity.addEventListener('input', () => {
  const v = parseInt(inpOsmOpacity.value, 10);
  document.getElementById('val-osm-opacity').textContent = `${v}%`;
  layer1?.setReferenceOpacity('osm', v / 100);
  syncSurfacePriority();
});

['lidar', 'sursol', 'bldtypes', 'elev', 'fields'].forEach((key) => {
  const chk = document.getElementById(`chk-layer-${key}`);
  const row = document.getElementById(`${key}-opacity-row`);
  const inp = document.getElementById(`inp-${key}-opacity`);
  const val = document.getElementById(`val-${key}-opacity`);
  chk?.addEventListener('change', () => {
    layer1?.setReferenceVisible(key, chk.checked);
    row?.classList.toggle('hidden', !chk.checked);
    setTimeout(syncSurfacePriority, 40);
    updateStatusPill();
  });
  inp?.addEventListener('input', () => {
    const v = parseInt(inp.value, 10);
    if (val) val.textContent = `${v}%`;
    layer1?.setReferenceOpacity(key, v / 100);
    syncSurfacePriority();
  });
});

document.getElementById('chk-layer-1').addEventListener('change', (e) => {
  layer1?.setSubLayerVisibility('layer1', e.target.checked);
  syncSurfacePriority();
  updateStatusPill();
});
['terrain', 'roads', 'water', 'buildings'].forEach((sub) => {
  document.getElementById(`chk-sub-${sub}`).addEventListener('change', (e) => {
    layer1?.setSubLayerVisibility(sub, e.target.checked);
    syncSurfacePriority();
  });
});

document.getElementById('chk-layer-2').addEventListener('change', (e) => {
  layer2?.setVisible(e.target.checked);
  syncSurfacePriority();
  updateStatusPill();
});
['trees', 'bushes', 'rocks', 'plants', 'walkways'].forEach((sub) => {
  document.getElementById(`chk-sub-${sub}`).addEventListener('change', (e) => {
    layer2?.setSubLayerVisibility(sub, e.target.checked);
    syncSurfacePriority();
  });
});

document.getElementById('chk-layer-3')?.addEventListener('change', (e) => {
  layer3?.setVisible(e.target.checked);
  syncSurfacePriority();
  updateStatusPill();
});
[
  ['chk-sub-l3-buildings', 'buildings'],
  ['chk-sub-l3-fields', 'fields'],
  ['chk-sub-l3-farm', 'farm'],
  ['chk-sub-l3-landmarks', 'landmarks'],
  ['chk-sub-l3-utilities', 'utilities'],
  ['chk-sub-l3-bocage', 'bocage'],
  ['chk-sub-l3-props', 'props'],
  ['chk-sub-l3-crops3d', 'crops3d'],
  ['chk-sub-l3-histpaths', 'histpaths'],
  ['chk-sub-l3-lidarveg', 'lidarveg'],
  ['chk-sub-l3-fosses', 'fosses'],
].forEach(([elId, key]) => {
  document.getElementById(elId)?.addEventListener('change', (e) => {
    layer3?.setSubLayerVisibility(key, e.target.checked);
    syncSurfacePriority();
  });
});

document.getElementById('chk-layer-4')?.addEventListener('change', (e) => {
  layer4?.setVisible(e.target.checked);
  syncSurfacePriority();
  updateStatusPill();
});
document.getElementById('chk-sub-l4-walltex')?.addEventListener('change', () => {
  syncSurfacePriority();
});
[
  ['chk-sub-l4-walls', 'walls_gates'],
  ['chk-sub-l4-facades', 'facade_details'],
  ['chk-sub-l4-roads', 'road_details'],
  ['chk-sub-l4-gardens', 'gardens'],
  ['chk-sub-l4-specifics', 'specifics'],
].forEach(([elId, key]) => {
  document.getElementById(elId)?.addEventListener('change', (e) => {
    layer4?.setSubLayerVisibility(key, e.target.checked);
    syncSurfacePriority();
  });
});

function syncSurfacePriority() {
  const opaqueRef = Boolean(layer1?.isOpaqueReferenceCoveringGround?.());
  const l3On = Boolean(layer3 && document.getElementById('chk-layer-3')?.checked);
  const l3BldsOn = l3On && Boolean(document.getElementById('chk-sub-l3-buildings')?.checked);
  const l3FieldsOn = l3On && Boolean(document.getElementById('chk-sub-l3-fields')?.checked);
  const l5On = Boolean(layer5 && document.getElementById('chk-layer-5')?.checked);
  const l5RoadsOn = l5On && Boolean(document.getElementById('chk-sub-l5-roads')?.checked);
  const l5RoadsidesOn = l5On && Boolean(document.getElementById('chk-sub-l5-roadsides')?.checked);
  const l5GardensOn = l5On && Boolean(document.getElementById('chk-sub-l5-gardens')?.checked);
  const l5NaturalOn = l5On && Boolean(document.getElementById('chk-sub-l5-natural')?.checked);
  const l4WallsOn = Boolean(layer4 && document.getElementById('chk-layer-4')?.checked && document.getElementById('chk-sub-l4-walltex')?.checked);

  // Priority Rule 1: 100%-opaque reference map hides ALL flat ground surfaces underneath
  layer1?.setTerrainHiddenByOpaqueRef?.(opaqueRef);
  layer2?.setWalkwaysHiddenByOpaqueRef?.(opaqueRef);
  layer3?.setGroundHiddenByOpaqueRef?.(opaqueRef);
  layer4?.setRoadSurfacesHiddenByOpaqueRef?.(opaqueRef);
  layer5?.setHiddenByOpaqueRef?.(opaqueRef);
  layer8?.setHiddenByOpaqueRef?.(opaqueRef);

  // Priority Rule 2: GPU base-terrain discard mask hides redundant terrain inside active fields/gardens/natural
  layer1?.setTerrainOcclusionFlags?.(l3FieldsOn && !opaqueRef, l5GardensOn && !opaqueRef, l5NaturalOn && !opaqueRef);

  // Priority Rule 3: Higher-detail opaque layer replacements hide lower duplicates
  layer1?.setLayer3Active?.(l3BldsOn);
  layer1?.setLayer5RoadsActive?.(l5RoadsOn);
  layer4?.setVergesHiddenByL5?.(l5RoadsidesOn);
  layer3?.setYardsHiddenByL5?.(l5GardensOn);
  layer3?.setUseLayer4Facades?.(l4WallsOn);
  layer4?.setHangarBCladdingHiddenByFacades?.(l4WallsOn);
  const l6CropsOn = Boolean(layer6 && document.getElementById('chk-layer-6')?.checked && document.getElementById('chk-sub-l6-crops')?.checked);
  layer3?.setCrops3dHiddenByL6?.(l6CropsOn);
}

document.getElementById('chk-layer-5')?.addEventListener('change', (e) => {
  layer5?.setVisible(e.target.checked);
  syncSurfacePriority();
  updateStatusPill();
});
[
  ['chk-sub-l5-roads', 'roads'],
  ['chk-sub-l5-roadsides', 'roadsides'],
  ['chk-sub-l5-gardens', 'gardens_yards'],
  ['chk-sub-l5-natural', 'natural_ground'],
].forEach(([elId, key]) => {
  document.getElementById(elId)?.addEventListener('change', (e) => {
    layer5?.setSubLayerVisibility(key, e.target.checked);
    syncSurfacePriority();
  });
});

document.getElementById('chk-layer-6')?.addEventListener('change', (e) => {
  layer6?.setVisible(e.target.checked);
  syncSurfacePriority();
  updateStatusPill();
});
[
  ['chk-sub-l6-facades', 'facades'],
  ['chk-sub-l6-crops', 'crops3d_hd'],
  ['chk-sub-l6-roads', 'roads3d'],
  ['chk-sub-l6-props', 'rural_props'],
  ['chk-sub-l6-nature', 'nature3d'],
].forEach(([elId, key]) => {
  document.getElementById(elId)?.addEventListener('change', (e) => {
    layer6?.setSubLayerVisibility(key, e.target.checked);
    syncSurfacePriority();
  });
});

document.getElementById('chk-layer-7')?.addEventListener('change', (e) => {
  layer7?.setVisible(e.target.checked);
  updateStatusPill();
});
[
  ['chk-sub-l7-people', 'people'],
  ['chk-sub-l7-cars', 'cars'],
  ['chk-sub-l7-animals', 'animals'],
  ['chk-sub-l7-machines', 'machines'],
].forEach(([elId, key]) => {
  document.getElementById(elId)?.addEventListener('change', (e) => {
    layer7?.setSubLayerVisibility(key, e.target.checked);
  });
});

document.getElementById('chk-layer-8')?.addEventListener('change', (e) => {
  layer8?.setVisible(e.target.checked);
  syncSurfacePriority();
  updateStatusPill();
});
[
  ['chk-sub-l8-signage', 'signage_markings'],
  ['chk-sub-l8-utilities', 'utilities_drainage'],
  ['chk-sub-l8-furniture', 'furniture_fronts'],
  ['chk-sub-l8-rural', 'rural_nature'],
  ['chk-sub-l8-parked', 'parked_local'],
].forEach(([elId, key]) => {
  document.getElementById(elId)?.addEventListener('change', (e) => {
    layer8?.setSubLayerVisibility(key, e.target.checked);
  });
});

const chkSubLabels = document.getElementById('chk-sub-labels');
const chkAdvLabels = document.getElementById('chk-adv-labels');
function setWorldLabelsVisible(v) {
  showWorldLabels = v;
  chkSubLabels.checked = v;
  chkAdvLabels.checked = v;
}
chkSubLabels.addEventListener('change', () => setWorldLabelsVisible(chkSubLabels.checked));
chkAdvLabels.addEventListener('change', () => setWorldLabelsVisible(chkAdvLabels.checked));

// ==================== FARM SIMULATION TOGGLE (HIDDEN IN ADVANCED BY DEFAULT) ====================
const chkLayerFarmSim = document.getElementById('chk-layer-farmsim');
const chkAdvFarmSim = document.getElementById('chk-adv-farmsim');

function setFarmSimEnabled(enabled) {
  farmSimActive = enabled;
  chkLayerFarmSim.checked = enabled;
  chkAdvFarmSim.checked = enabled;

  env.setFarmSimVisible(enabled);
  layer1?.setFarmSimActive(enabled);
  layer2?.setFarmSimActive(enabled);
  layer3?.setFarmSimActive(enabled);
  layer7?.setFarmSimActive(enabled);

  farmToolbar.classList.toggle('farm-hidden', !enabled);
  guideFab.classList.toggle('farm-hidden', !enabled);
  mobileDock.classList.toggle('farm-hidden', !enabled);
  advFarmShortcuts.classList.toggle('hidden', !enabled);

  if (!enabled) {
    leftPanel.classList.add('farm-hidden');
    rightPanel.classList.add('farm-hidden');
    followPill.classList.add('hidden');
    camCtrl.stopFollow();
    followIdx = -1;
  } else {
    sim.applyParams();
    camCtrl.setPreset('overview');
  }
  updateStatusPill();
}

chkLayerFarmSim.addEventListener('change', () => setFarmSimEnabled(chkLayerFarmSim.checked));
chkAdvFarmSim.addEventListener('change', () => setFarmSimEnabled(chkAdvFarmSim.checked));

document.getElementById('btn-toggle-flux').addEventListener('click', () => leftPanel.classList.toggle('farm-hidden'));
document.getElementById('btn-toggle-farm-cfg').addEventListener('click', () => rightPanel.classList.toggle('farm-hidden'));
document.getElementById('adv-btn-flux').addEventListener('click', () => {
  leftPanel.classList.remove('farm-hidden');
  setDrawerState('advanced', false);
});
document.getElementById('adv-btn-config').addEventListener('click', () => {
  rightPanel.classList.remove('farm-hidden');
  setDrawerState('advanced', false);
});
document.getElementById('adv-btn-follow').addEventListener('click', () => {
  focusCamera('follow');
  setDrawerState('advanced', false);
});
document.getElementById('adv-btn-guide').addEventListener('click', () => {
  guideModal.classList.remove('hidden');
  setDrawerState('advanced', false);
});

// Advanced 3D Settings
const inpAdvSun = document.getElementById('inp-adv-sun');
const valAdvSun = document.getElementById('val-adv-sun');
const fmtSun = (v) => {
  const h = Math.floor(v);
  const m = Math.round((v % 1) * 60);
  return `${String(h).padStart(2, '0')}h${String(m).padStart(2, '0')}`;
};
inpAdvSun.addEventListener('input', () => {
  const v = parseFloat(inpAdvSun.value);
  params.sunHour = v;
  valAdvSun.textContent = fmtSun(v);
  env.setSunHour(v);
});

const inpReliefScale = document.getElementById('inp-relief-scale');
const valReliefScale = document.getElementById('val-relief-scale');
const chkAdvRelief = document.getElementById('chk-adv-relief');

function applyReliefScale(scale) {
  const s = Math.max(0, Math.min(3, Number(scale)));
  layer1?.setReliefScale(s);
  if (layer1 && layer2) layer2.refreshHeights((x, z) => layer1.getTerrainHeight(x, z));
  if (layer1 && layer3) layer3.refreshHeights((x, z) => layer1.getTerrainHeight(x, z));
  if (layer1 && layer4) layer4.refreshHeights((x, z) => layer1.getTerrainHeight(x, z));
  if (layer1 && layer5) layer5.refreshHeights((x, z) => layer1.getTerrainHeight(x, z));
  if (layer1 && layer6) layer6.refreshHeights((x, z) => layer1.getTerrainHeight(x, z));
  if (layer1 && layer7) layer7.refreshHeights((x, z) => layer1.getTerrainHeight(x, z));
  if (layer1 && layer8) layer8.refreshHeights((x, z) => layer1.getTerrainHeight(x, z));
  if (inpReliefScale) inpReliefScale.value = String(s);
  if (valReliefScale) valReliefScale.textContent = s <= 0.001 ? 'Plat (0×)' : (Math.abs(s - 1) < 0.01 ? '1.0× (Réel)' : `${s.toFixed(2).replace(/\.00$/, '.0')}×`);
  if (chkAdvRelief) chkAdvRelief.checked = s > 0.001;
}

inpReliefScale?.addEventListener('input', () => applyReliefScale(parseFloat(inpReliefScale.value)));
chkAdvRelief?.addEventListener('change', (e) => applyReliefScale(e.target.checked ? 1.0 : 0.0));
document.getElementById('chk-adv-boundary').addEventListener('change', (e) => {
  layer1?.setSubLayerVisibility('boundary', e.target.checked);
});

// ==================== 3D PROJECTED WORLD LABELS ====================
const tmpVec = new THREE.Vector3();
function updateWorldLabels() {
  if (!showWorldLabels || !layer1 || !worldLabelEls.length) {
    worldLabelsLayer.style.display = 'none';
    return;
  }
  worldLabelsLayer.style.display = 'block';
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (const { lbl, el } of worldLabelEls) {
    const y = layer1.getTerrainHeight(lbl.x, lbl.z) + (lbl.kind === 'estate' ? 18 : 14);
    tmpVec.set(lbl.x, y, lbl.z).project(env.camera);
    if (tmpVec.z > 1 || tmpVec.z < -1) {
      el.style.opacity = '0';
      continue;
    }
    const sx = (tmpVec.x * 0.5 + 0.5) * w;
    const sy = (-tmpVec.y * 0.5 + 0.5) * h;
    const visible = sx > 24 && sx < w - 24 && sy > 66 && sy < h - 38;
    el.style.opacity = visible ? '1' : '0';
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
  }
}

// ==================== 3D CLICK INSPECTOR (IGN BUILDINGS & FARM STATIONS) ====================
const labelsLayer = document.getElementById('labels-layer');
let selectedInspectId = null;
let latestSnapshot = sim.getSnapshot();

const LABEL_DEFS = [
  { id: 'A', badge: 'A', bg: '#a855f7', text: 'Fours de séchage (×8)', getPos: () => new THREE.Vector3(LAYOUT.ovens.baseX + params.posA, 5.8, LAYOUT.ovens.centerZ), getSub: s => `${s.ovens.slice(0, s.ovenCount).filter(o => o.state !== 'empty').length}/${s.ovenCount} actifs · ${s.containersDried} séchés` },
  { id: 'B', badge: 'B', bg: '#ef4444', text: 'Hangar (zone tabac)', getPos: () => new THREE.Vector3(LAYOUT.tobaccoZone.centerX, 7.2, LAYOUT.tobaccoZone.centerZ - 10), getSub: () => 'Zone ouest 28 m dédiée au tabac' },
  { id: 'C', badge: 'C', bg: '#facc15', text: 'Grappin fixe', getPos: () => new THREE.Vector3(LAYOUT.stationC.x + params.posC, 3.8, LAYOUT.stationC.z), getSub: s => `Tas vert : ${s.greenPileKg.toLocaleString('fr-FR')} kg` },
  { id: 'D', badge: 'D', bg: '#22d3ee', text: 'Trémie & tapis va-et-vient', getPos: () => new THREE.Vector3(LAYOUT.stationD.x + params.posDE, 3.4, LAYOUT.stationD.z), getSub: s => s.fillLabel },
  { id: 'E', badge: 'E', bg: '#3b82f6', text: 'Conteneur + Pompe huile', getPos: () => new THREE.Vector3(LAYOUT.stationE.x + params.posDE, 3.2, LAYOUT.stationE.z), getSub: s => `${s.contFillPct}%` },
  { id: 'F', badge: 'F', bg: '#9ca3af', text: 'Démêleur & Tapis triage', getPos: () => sim.sortingObj.root.position.clone().add(new THREE.Vector3(0, 3.3, 0)), getSub: s => s.sortState },
  { id: 'G', badge: 'G', bg: '#ec4899', text: '2 Cartons & 2 Presses (Lot 1)', getPos: () => sim.sortingObj.root.position.clone().add(new THREE.Vector3(11.6, 4.3, 0)), getSub: s => `${s.lot1Bales} balles` },
];

const labelEls = LABEL_DEFS.map(def => {
  const el = document.createElement('div');
  el.className = 'label-3d';
  el.innerHTML = `<span class="badge" style="background:${def.bg}">${def.badge}</span><div class="lbl-content"><span class="lbl-title">${def.text}</span><span class="lbl-sub"></span></div>`;
  labelsLayer.appendChild(el);
  return { def, el, subEl: el.querySelector('.lbl-sub') };
});

document.getElementById('bi-close').addEventListener('click', () => {
  buildingInspector.classList.add('hidden');
  layer1?.clearHighlight();
});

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
  if (dist > 8 || dt > 340) return;

  const rect = canvas.getBoundingClientRect();
  tapNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  tapNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(tapNdc, env.camera);

  // If Farm Sim active, check farm stations first
  if (farmSimActive) {
    const hits = raycaster.intersectObjects(env.farmSimGroup.children, true);
    let foundId = null;
    for (const h of hits) {
      let cur = h.object;
      while (cur) {
        if (cur.userData?.inspectId) { foundId = cur.userData.inspectId; break; }
        cur = cur.parent;
      }
      if (foundId) break;
    }
    if (foundId) {
      selectedInspectId = foundId === selectedInspectId ? null : foundId;
      return;
    }
  }

  // Otherwise inspect any IGN building in the 1 km radius!
  if (layer1) {
    const b = layer1.pickBuildingAtRay(raycaster);
    if (b) {
      layer1.highlightBuilding(b);
      document.getElementById('bi-title').textContent = b.nature || 'Bâtiment IGN';
      document.getElementById('bi-cat').textContent = b.catLabel || b.cat;
      document.getElementById('bi-usage').textContent = b.usage || '—';
      document.getElementById('bi-area').textContent = `${Math.round(b.area)} m²`;
      document.getElementById('bi-height').textContent = `${Number(b.h).toFixed(1)} m`;
      buildingInspector.classList.remove('hidden');
    } else {
      layer1.clearHighlight();
      buildingInspector.classList.add('hidden');
    }
  }
});

function updateLabels() {
  if (!farmSimActive || (!params.showLabels && !selectedInspectId)) {
    labelsLayer.style.display = 'none';
    return;
  }
  labelsLayer.style.display = 'block';
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (const { def, el, subEl } of labelEls) {
    const isSelected = def.id === selectedInspectId;
    if (!isSelected && !params.showLabels) {
      el.style.display = 'none';
      continue;
    }
    el.style.display = 'flex';
    el.classList.toggle('selected', isSelected);
    subEl.textContent = isSelected && def.getSub ? def.getSub(latestSnapshot) : '';
    subEl.style.display = isSelected ? 'block' : 'none';

    const worldPos = env.farmSimGroup.localToWorld(def.getPos());
    tmpVec.copy(worldPos).project(env.camera);
    if (tmpVec.z > 1 || tmpVec.z < -1) { el.style.opacity = '0'; continue; }
    const sx = (tmpVec.x * 0.5 + 0.5) * w;
    const sy = (-tmpVec.y * 0.5 + 0.5) * h;
    el.style.opacity = (sx > 18 && sx < w - 18 && sy > 70 && sy < h - 30) ? '1' : '0';
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
  }
}

// ==================== ORIGINAL FARM SIMULATION UI WIRING ====================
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
    camCtrl.setFollow(() => env.farmSimGroup.localToWorld(t.getter().clone()), t.radius);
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

camButtons.forEach(btn => btn.addEventListener('click', () => focusCamera(btn.dataset.cam)));
document.querySelectorAll('.stage-card').forEach(card => card.addEventListener('click', () => focusCamera(card.dataset.focus)));
document.getElementById('btn-next-follow').addEventListener('click', () => focusCamera('follow'));
document.getElementById('btn-stop-follow').addEventListener('click', () => {
  followIdx = -1;
  camCtrl.stopFollow();
  followPill.classList.add('hidden');
  setActiveCamBtn('');
});

const btnPlay = document.getElementById('btn-play');
function setPlaying(v) { playing = v; btnPlay.textContent = playing ? '⏸' : '▶'; }
btnPlay.addEventListener('click', () => setPlaying(!playing));

document.querySelectorAll('.spd-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    speed = parseFloat(btn.dataset.speed);
    document.querySelectorAll('.spd-btn').forEach(b => b.classList.toggle('active', b === btn));
  });
});

document.getElementById('btn-reset').addEventListener('click', () => { sim.reset(); sim.applyParams(); });

window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (!farmSimActive) return;
  if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
  else if (e.key === '1') focusCamera('overview');
  else if (e.key === '2') focusCamera('field');
  else if (e.key === '3') focusCamera('filling');
  else if (e.key === '4') focusCamera('ovens');
  else if (e.key === '5') focusCamera('sorting');
  else if (e.key === '6') focusCamera('follow');
});

const mobBtnFlux = document.getElementById('mob-btn-flux');
const mobBtnConfig = document.getElementById('mob-btn-config');
const mobBtnGuide = document.getElementById('mob-btn-guide');
const mobKpiPill = document.getElementById('mob-kpi-pill');

function isCompactViewport() { return window.innerWidth <= 1024; }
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
  target.classList.remove('farm-hidden');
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

document.querySelectorAll('#left-panel .collapse-btn, #right-panel .collapse-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (isCompactViewport()) { closeMobileDrawers(); return; }
    const target = document.getElementById(btn.dataset.target);
    target.classList.add('farm-hidden');
  });
});

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === `tab-${btn.dataset.tab}`));
  });
});

const guideModal = document.getElementById('guide-modal');
document.getElementById('btn-guide').addEventListener('click', () => guideModal.classList.remove('hidden'));
mobBtnGuide?.addEventListener('click', () => { closeMobileDrawers(); guideModal.classList.remove('hidden'); });
document.getElementById('btn-close-guide').addEventListener('click', () => guideModal.classList.add('hidden'));
guideModal.addEventListener('click', e => { if (e.target === guideModal) guideModal.classList.add('hidden'); });

const SLIDER_SPECS = [
  ['totalWorkers', v => `${v} pers.`], ['fieldArea', v => `${v} ha`], ['harvesters', v => `${v} hommes`],
  ['harvSpeed', v => `${Number(v).toFixed(1)}×`], ['tractorCount', v => `${v}`],
  ['benneCap', v => `${Number(v).toLocaleString('fr-FR')} kg`],
  ['grappleSpeed', v => `${Number(v).toFixed(1)}×`], ['beltSpeed', v => `${Number(v).toFixed(1)}×`],
  ['contCap', v => `${v} kg`], ['fourches', v => `${v}`], ['ovenCount', v => `${v} fours`],
  ['containersPerOven', v => `${v} cont.`], ['dryDays', v => `${v} jours`],
  ['manitouSpeed', v => `${Number(v).toFixed(1)}×`], ['sorters', v => `${v} hommes`],
  ['sortSpeed', v => `${Number(v).toFixed(1)}×`], ['lot1Pct', v => `${v}%`], ['lot2Pct', v => `${v}%`],
  ['baleWeight', v => `${v} kg`], ['posC', v => `${Number(v).toFixed(1)} m`],
  ['posDE', v => `${Number(v).toFixed(1)} m`], ['posFG', v => `${Number(v).toFixed(1)} m`],
  ['posA', v => `${Number(v).toFixed(1)} m`], ['hangarScale', v => `${v}%`],
  ['sunHour', fmtSun]
];

function updateLayoutMetricsUI() {
  const d = sim.getLayoutDistances();
  document.getElementById('dist-ea').textContent = `${d.dEA} m`;
  document.getElementById('dist-af').textContent = `${d.dAF} m`;
  document.getElementById('dist-field').textContent = `${d.dField} m`;
}

function syncSlidersToUI() {
  for (const [key, fmt] of SLIDER_SPECS) {
    const inp = document.getElementById(`inp-${key}`);
    const val = document.getElementById(`val-${key}`);
    if (inp) inp.value = params[key];
    if (val) val.textContent = fmt(params[key]);
  }
  updateLayoutMetricsUI();
}

for (const [key, fmt] of SLIDER_SPECS) {
  const inp = document.getElementById(`inp-${key}`);
  const val = document.getElementById(`val-${key}`);
  if (!inp) continue;
  inp.addEventListener('input', () => {
    params[key] = parseFloat(inp.value);
    if (val) val.textContent = fmt(params[key]);
    sim.applyParams();
    updateLayoutMetricsUI();
  });
}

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
    card.innerHTML = `
      <div class="setup-card-head"><span class="setup-card-title">${s.name}</span>${s.id === activeSetupId ? '<span class="setup-active-badge">Actif</span>' : ''}</div>
      <div class="setup-card-desc">${s.desc}</div>
      <div class="setup-tags">${s.tags.map(t => `<span class="setup-tag">${t}</span>`).join('')}</div>`;
    card.addEventListener('click', () => { selectedSetupId = s.id; renderOtherSetups(); });
    setupsListEl.appendChild(card);
  }
}
btnApplySetup?.addEventListener('click', () => {
  const chosen = OTHER_SETUPS.find(s => s.id === selectedSetupId);
  if (!chosen) return;
  Object.assign(params, chosen.params);
  activeSetupId = chosen.id;
  syncSlidersToUI();
  sim.applyParams();
  renderOtherSetups();
  if (setupAppliedMsg) {
    setupAppliedMsg.textContent = `✓ Appliqué : ${chosen.name}`;
    setupAppliedMsg.classList.remove('hidden');
  }
});
renderOtherSetups();

document.querySelectorAll('.preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const preset = PRESETS[btn.dataset.preset];
    if (!preset) return;
    Object.assign(params, preset);
    document.querySelectorAll('.preset-btn').forEach(b => b.classList.toggle('active', b === btn));
    syncSlidersToUI();
    sim.applyParams();
  });
});

document.getElementById('btn-reset-layout').addEventListener('click', () => {
  params.posC = 0; params.posDE = 0; params.posFG = 0; params.posA = 0; params.hangarScale = 100;
  syncSlidersToUI(); sim.applyParams();
});

[['chk-overlay', 'showOverlay'], ['chk-labels', 'showLabels'], ['chk-cutaway', 'cutawayRoofs'],
 ['chk-arrows', 'showArrows'], ['chk-route', 'showRoute'], ['chk-cinematic', 'cinematicFx']].forEach(([elId, key]) => {
  const chk = document.getElementById(elId);
  if (!chk) return;
  chk.checked = params[key];
  chk.addEventListener('change', () => { params[key] = chk.checked; sim.applyParams(); });
});

const ovenMiniGrid = document.getElementById('oven-mini-grid');
const ovenCells = [];
for (let i = 0; i < LAYOUT.ovens.maxBays; i++) {
  const cell = document.createElement('div');
  cell.className = 'oven-cell';
  cell.innerHTML = `<div class="ov-bar"></div><span>${i + 1}</span>`;
  ovenMiniGrid.appendChild(cell);
  ovenCells.push(cell);
}

function updateHUD() {
  if (!farmSimActive) return;
  const s = sim.getSnapshot();
  latestSnapshot = s;
  document.getElementById('bottleneck-banner').className = `bottleneck-box ${s.bottleneck.level}`;
  document.getElementById('bn-text').textContent = s.bottleneck.text;
  document.getElementById('kpi-day').textContent = s.dayStr;
  document.getElementById('kpi-ha').textContent = `${s.haHarvested.toFixed(2)} / ${s.fieldArea.toFixed(1)} ha`;
  document.getElementById('bar-field').style.width = `${Math.min(100, (s.haHarvested / Math.max(1, s.fieldArea)) * 100).toFixed(1)}%`;
  document.getElementById('st-harvest').textContent = s.harvLabel;
  document.getElementById('kpi-harv-bin').textContent = `${s.harvBinPct}%`;
  document.getElementById('kpi-benne-state').textContent = s.benneLabel;
  document.getElementById('st-fill').textContent = s.fillLabel;
  document.getElementById('kpi-green-pile').textContent = `${s.greenPileKg.toLocaleString('fr-FR')} kg`;
  document.getElementById('kpi-cont-fill').textContent = `${s.contFillPct}%`;
  document.getElementById('kpi-fourches').textContent = `${s.fourchesInserted}/${s.fourchesMax}`;
  document.getElementById('kpi-manitou').textContent = s.manitouLabel;
  document.getElementById('kpi-dried-count').textContent = `${s.containersDried}`;
  document.getElementById('st-sort').textContent = s.sortState;
  document.getElementById('kpi-dry-pile').textContent = `${s.dryPileKg} kg`;
  document.getElementById('kpi-g-boxes').textContent = `${s.gBox0Pct}% / ${s.gBox1Pct}%`;
  document.getElementById('kpi-lot1').textContent = `${s.lot1Bales}`;
  document.getElementById('kpi-lot2').textContent = `${s.lot2Kg} kg`;
  document.getElementById('kpi-trash').textContent = `${s.trashKg} kg`;
  document.getElementById('kpi-green-total').textContent = `${s.totalGreenTons} t`;
  if (mobKpiPill) mobKpiPill.textContent = `${s.haHarvested.toFixed(1)} ha · ${s.lot1Bales}📦`;
  ovenCells.forEach((cell, i) => {
    cell.style.display = i < s.ovenCount ? 'flex' : 'none';
    const ov = s.ovens[i];
    const bar = cell.querySelector('.ov-bar');
    bar.style.height = ov.state === 'empty' ? '0%' : `${Math.round((ov.state === 'curing' ? ov.progress : ov.count / Math.max(1, s.containersPerOven)) * 100)}%`;
    bar.style.background = ov.state === 'loading' ? '#3b82f6' : (ov.state === 'unloading' ? '#facc15' : '#f97316');
  });
}

function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  env.camera.aspect = w / h;
  env.camera.fov = w <= 960 ? (w < h ? 55 : 48) : 45;
  env.camera.updateProjectionMatrix();
  env.renderer.setSize(w, h);
  if (!isCompactViewport()) closeMobileDrawers();
}
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));
if (screen.orientation?.addEventListener) {
  screen.orientation.addEventListener('change', () => setTimeout(handleResize, 120));
}

// ==================== FULLSCREEN TOGGLE ====================
const btnFullscreen = document.getElementById('btn-fullscreen');

function getFullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function updateFullscreenIcon() {
  if (!btnFullscreen) return;
  const inFs = Boolean(getFullscreenElement());
  btnFullscreen.textContent = inFs ? '⤢' : '⛶';
  btnFullscreen.title = inFs ? 'Quitter le plein écran' : 'Plein écran';
}

async function toggleFullscreen() {
  if (getFullscreenElement()) {
    try {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
    } catch {
      // ignore
    }
  } else {
    const docEl = document.documentElement;
    try {
      if (docEl.requestFullscreen) await docEl.requestFullscreen({ navigationUI: 'hide' });
      else if (docEl.webkitRequestFullscreen) await docEl.webkitRequestFullscreen();
    } catch {
      // Fullscreen rejected or unsupported (e.g. iOS Safari)
    }
  }
  updateFullscreenIcon();
  setTimeout(handleResize, 150);
}

btnFullscreen?.addEventListener('click', toggleFullscreen);

document.addEventListener('fullscreenchange', () => {
  updateFullscreenIcon();
  setTimeout(handleResize, 120);
});
document.addEventListener('webkitfullscreenchange', () => {
  updateFullscreenIcon();
  setTimeout(handleResize, 120);
});

syncSlidersToUI();

let lastTime = performance.now();
let hudAccum = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (farmSimActive && playing) {
    const totalSimDt = rawDt * speed;
    const steps = Math.max(1, Math.ceil(totalSimDt / 0.05));
    const subDt = totalSimDt / steps;
    for (let i = 0; i < steps; i++) sim.step(subDt);
  }
  if (farmSimActive) env.updateAtmosphere(rawDt);

  camCtrl.update(rawDt);
  layer3?.updateLOD?.(env.camera.position, camCtrl.target);
  layer6?.updateStreaming?.(env.camera.position, camCtrl.target);
  layer7?.update?.(rawDt);
  layer8?.update?.(rawDt);
  env.renderer.render(env.scene, env.camera);
  updateWorldLabels();
  updateLabels();

  hudAccum += rawDt;
  if (hudAccum >= 0.16) {
    hudAccum = 0;
    updateHUD();
  }
}

requestAnimationFrame(animate);
