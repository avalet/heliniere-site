// Dublin 3D v29 — Photoscanned-Grade World-Space PBR Material Enhancer:
//   - Procedural City Interior Parallax (virtual 3D rooms, ceilings, blinds & warm/cool lighting
//     shifting naturally with viewing angle behind Dublin glass towers & masonry windows!)
//   - Photoscanned micro-bump normal relief (brick mortar, tarmac aggregate, ashlar stone, slate)
//   - Surface imperfections (tar-sealed road crack webs, tyre wear tracks, spalling, soot streaks,
//     mineral efflorescence, mossy joints, thermal glass pane warble & chewing-gum flecks)
//   - Planar-style mirrored wet-road reflections (stretched streetlamps, facades, sky & rain ripples)
//   - Unified physical aerial perspective + valley height fog matching Wicklow Mountains & Irish Sea

const _ENHANCED_MATS = new WeakSet();

const FACADE_LAYOUT = {
  dublin_redbrick: [0.575, 0.145],
  dublin_stucco: [0.56, 0.14],
  dublin_georgian_harcourt: [0.72, 0.36],
  dublin_georgian_granite: [0.665, 0.355],
  dublin_classical_stone: [0.69, 0.355],
  dublin_shelbourne_victorian: [0.50, 0.27],
  dublin_temple_bar_pub: [0.60, 0.335],
  dublin_camden_shopfronts: [0.65, 0.475],
  bolands_stone_mill: [0.98, 0.02],
  docklands_office: [0.895, 0.07],
  docklands_apt: [0.98, 0.13],
};

function facadeLayoutFor(name) {
  const mn = (name || '').toLowerCase();
  if (!mn.startsWith('mat_facade_')) return [1.0, 0.0, 0.0];
  const base = mn.replace('mat_facade_', '').replace(/_(ctx|hero)(\.\d+)?$/, '');
  const l = FACADE_LAYOUT[base];
  return l ? [l[0], l[1], 1.0] : [1.0, 0.0, 1.0];
}

const GLSL_SHARED_HELPERS = `
float dubHash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 41.27);
  return fract(p.x * p.y);
}
float dubVnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(dubHash21(i), dubHash21(i + vec2(1.0, 0.0)), f.x),
    mix(dubHash21(i + vec2(0.0, 1.0)), dubHash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float dubFbm2(vec2 p) {
  return dubVnoise(p) * 0.65 + dubVnoise(p * 2.13 + vec2(4.7, 2.3)) * 0.35;
}
float dubJoint(float coord, float width) {
  float fw = max(fwidth(coord), 1e-4);
  float f = abs(fract(coord) - 0.5) * 2.0;
  float line = smoothstep(1.0 - width - fw, 1.0 - width + fw, f);
  return line * (1.0 - smoothstep(0.18, 0.45, fw));
}

// Fast Procedural City Interior Mapping (virtual 3D rooms behind glass panes!)
vec3 dubInteriorParallax(vec3 wp, vec3 wn, vec3 viewToCam, float cellW, float cellH, float nightF, float goldenF) {
  vec3 T = normalize(vec3(-wn.z, 0.0, wn.x) + vec3(1e-4, 0.0, 0.0));
  vec3 B = vec3(0.0, 1.0, 0.0);
  float uCoord = dot(wp, T) / cellW;
  float vCoord = max(0.0, wp.y - 4.68) / cellH;
  vec2 cell = floor(vec2(uCoord, vCoord));
  vec2 fuv = fract(vec2(uCoord, vCoord));

  // Ray pointing FROM camera INTO building interior in room-local space
  vec3 ray = -viewToCam;
  float rx = dot(ray, T);
  float ry = dot(ray, B);
  float rz = max(0.12, -dot(ray, wn)); // inward depth direction

  float tx = ((rx > 0.0 ? 1.0 : 0.0) - fuv.x) / (abs(rx) > 1e-4 ? rx : 1e-4);
  float ty = ((ry > 0.0 ? 1.0 : 0.0) - fuv.y) / (abs(ry) > 1e-4 ? ry : 1e-4);
  float tz = 0.85 / rz; // room depth = 0.85 cell units
  float tHit = min(tz, min(max(tx, 0.0), max(ty, 0.0)));
  vec3 hitP = vec3(fuv.x + rx * tHit, fuv.y + ry * tHit, rz * tHit);

  float seed = dubHash21(cell + vec2(floor(dot(wp, wn) * 0.25) * 7.3, 19.1));
  float seed2 = dubHash21(cell * 1.7 + vec2(3.1, 11.7));

  // Determine room lighting (warm Georgian tungsten vs crisp modern Docklands office LED vs dim unlit)
  float litChance = mix(0.28, 0.72, max(nightF, goldenF * 0.7));
  float isLit = step(1.0 - litChance, seed);
  vec3 warmLamp = vec3(1.00, 0.74, 0.42);
  vec3 coolOffice = vec3(0.84, 0.92, 1.02);
  vec3 roomLight = mix(warmLamp, coolOffice, step(0.58, seed2));

  // Distinguish ceiling (hitP.y > 0.94), floor (hitP.y < 0.06), side walls & back wall
  float isCeil = smoothstep(0.92, 0.98, hitP.y);
  float isFloor = 1.0 - smoothstep(0.02, 0.08, hitP.y);
  float isBack = smoothstep(0.76, 0.84, hitP.z);

  // Subtle architectural room structure (ceiling light strip, mid-room desk/partition silhouette, window blind)
  float ceilFixture = isCeil * smoothstep(0.22, 0.30, hitP.x) * (1.0 - smoothstep(0.70, 0.78, hitP.x))
                    * smoothstep(0.20, 0.32, hitP.z) * (1.0 - smoothstep(0.62, 0.72, hitP.z));
  float wallTone = mix(0.22, 0.42, isBack) * (0.75 + 0.25 * dubHash21(floor(hitP.xy * 4.0) + cell));
  wallTone = mix(wallTone, 0.16, isFloor);
  // Subtle Venetian blind / curtain drop at top of some rooms
  float blindDrop = smoothstep(0.68 + seed2 * 0.25, 0.96, fuv.y) * step(0.45, seed2);

  float depthAO = clamp(1.0 - hitP.z * 0.48, 0.35, 1.0);
  vec3 litRoom = roomLight * (wallTone * depthAO + ceilFixture * 1.35) * mix(0.32, 1.05, max(nightF, goldenF * 0.55));
  vec3 dimRoom = vec3(0.06, 0.08, 0.11) * (0.65 + wallTone) * depthAO;
  vec3 roomCol = mix(dimRoom, litRoom, isLit);
  roomCol = mix(roomCol, roomCol * 0.45 + vec3(0.05, 0.05, 0.06), blindDrop * 0.65);
  return roomCol;
}
`;

const FACADE_REMAP_GLSL = `
uniform vec3 uDubFac;
vec2 dubFacadeRemap(vec2 uv) {
  if (uDubFac.z < 0.5) return uv;
  float d = 1.0 - uv.y;
  float g = 1.0 - uDubFac.x;
  float bh = max(uDubFac.x - uDubFac.y, 0.05);
  if (d > g) d = g + mod(d - g, bh);
  return vec2(uv.x, clamp(1.0 - d, 0.012, 0.988));
}
`;

const UNIFIED_AERIAL_FOG_GLSL = `
{
  vec3 dubToPt = vDubWorldPos - cameraPosition;
  float dubDist = length(dubToPt);
  vec3 dubDir = dubToPt / max(dubDist, 0.001);
  float dubDistFog = 1.0 - exp(-uDubFogDensity * uDubFogDensity * dubDist * dubDist);
  float dubAlt = max(0.0, vDubWorldPos.y - 2.4);
  float dubHMist = (1.0 - exp(-dubDist * uDubHeightFogDensity)) * exp(-dubAlt * uDubHeightFogFalloff);
  float dubFogAmt = clamp(max(dubDistFog, dubHMist * 0.72), 0.0, 0.96);
  float dubSunAmt = pow(max(dot(dubDir, normalize(uDubSunDir)), 0.0), 4.0);
  vec3 dubHazeCol = mix(uDubFogColor, mix(uDubSunColor, vec3(1.0, 0.68, 0.40), uDubGoldenFactor * 0.65), dubSunAmt * 0.34 * (1.0 - uDubNightFactor * 0.85));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, dubHazeCol, dubFogAmt);
}
`;

function indirectAO(lo, hiY) {
  return `#include <aomap_fragment>
   {
     float dubIAO = mix(${lo.toFixed(3)}, 1.0, smoothstep(4.68, ${hiY.toFixed(2)}, vDubWorldPos.y));
     vec3 dubInd = reflectedLight.indirectDiffuse;
     float dubIndL = dot(dubInd, vec3(0.2126, 0.7152, 0.0722));
     reflectedLight.indirectDiffuse = mix(vec3(dubIndL) * vec3(1.02, 1.0, 0.97), dubInd, 0.45) * dubIAO;
     vec3 dubSpc = reflectedLight.indirectSpecular;
     float dubSpcL = dot(dubSpc, vec3(0.2126, 0.7152, 0.0722));
     reflectedLight.indirectSpecular = mix(vec3(dubSpcL), dubSpc, 0.65) * mix(0.55, 1.0, dubIAO);
   }`;
}

function classifyMaterial(mat, hintName = '') {
  const mn = ((mat.name || '') + ' ' + hintName).toLowerCase();
  if (mn.includes('water') && !mn.includes('waterways') && !mn.includes('poolwater')) return 'skip';
  if (mn.includes('baths_poolwater') || mn.includes('bridge_glass')) return 'skip';
  if (mn.includes('bridge_mural') || mn.includes('hero_guinnesssign') || mn.includes('hero_gravityglass') || mn.includes('hero_smithfieldflame')) return 'generic';
  if (mn.includes('parapet_coping')) return 'coping';
  if (mn.includes('slate_roof') || mn.includes('slateroof')) return 'slate';
  if (mn.includes('chimney_brick')) return 'chimney';
  if (mn.includes('satellite_roof') || mn.includes('roof_garden') || mn.includes('void_slateroof')) return 'roof';
  if (
    mn.includes('bolands_white_glass') || mn.includes('bolands_tower') ||
    mn.includes('docklands_office') || mn.includes('docklands_apt') ||
    mn.includes('docklandsglass') || mn.includes('liberty_hall') ||
    mn.includes('waterways_glass') || mn.includes('gordon_house') ||
    mn.includes('gasworks_house') || mn.includes('chq_blueglass')
  ) {
    return 'facade_glass';
  }
  if (mn.includes('mat_facade_') || mn.includes('void_brick') || mn.includes('void_limestone') || mn.includes('bolands_mills') || mn.includes('bolands_stone_mill') || mn.includes('bolands_terracotta')) {
    return 'facade_masonry';
  }
  if (
    mn.includes('ssot_road_') || mn.includes('ssot_asphalt') ||
    mn.includes('ssot_buslane') || mn.includes('ssot_cyclelane') ||
    mn.includes('mat_asphalt') || mn.includes('buslane') || mn.includes('cyclelane')
  ) {
    return 'road';
  }
  if (
    mn.includes('ssot_ped_') || mn.includes('ssot_sidewalk') ||
    mn.includes('ssot_cobble') || mn.includes('sidewalk_granite') ||
    mn.includes('park_gravel') || mn.includes('void_urbanslab')
  ) {
    return 'footpath';
  }
  if (mn.includes('satellite_ground')) return 'urban_ground';
  if (mn.includes('park_emeraldlawn') || mn.includes('void_grass') || mn.includes('turf_green')) return 'grass';
  if (mn.includes('aviva_rugbypitch')) return 'pitch';
  if (
    mn.includes('quay_granite') || mn.includes('bridge_granite') || mn.includes('bridge_stonearch') ||
    mn.includes('viaduct_brickstone') || mn.includes('portland_limestone') ||
    mn.includes('plinth_darkgranite') || mn.includes('clontarfcastle_stone')
  ) {
    return 'stone';
  }
  return 'generic';
}

export function enhanceCityMaterial(mat, sharedUniforms, hintName = '') {
  if (!mat || !mat.isMeshStandardMaterial || _ENHANCED_MATS.has(mat)) return mat;
  if (mat.transparent && (mat.name || '').toLowerCase().includes('glass') === false) return mat;
  const cat = classifyMaterial(mat, hintName);
  if (cat === 'skip') return mat;
  _ENHANCED_MATS.add(mat);

  if (cat === 'facade_glass') {
    mat.metalness = Math.max(mat.metalness || 0, 0.28);
    mat.envMapIntensity = 1.42;
  } else if (cat === 'facade_masonry') {
    mat.envMapIntensity = 0.58;
  } else if (cat === 'road') {
    mat.envMapIntensity = 1.20;
  } else if (cat === 'roof' || cat === 'slate' || cat === 'coping' || cat === 'chimney') {
    mat.roughness = Math.max(mat.roughness || 0.8, 0.86);
    mat.envMapIntensity = 0.75;
  } else if (cat === 'grass' || cat === 'pitch') {
    mat.roughness = 0.96;
    mat.envMapIntensity = 0.55;
  }
  if ((mat.name || '').toLowerCase().includes('clontarfcastle_stone')) {
    mat.color.setRGB(0.30, 0.29, 0.27);
  }

  const facLayout = facadeLayoutFor(mat.name);
  const isFacade = cat === 'facade_masonry' || cat === 'facade_glass';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uDubSunDir = sharedUniforms.uSunDir;
    shader.uniforms.uDubSunColor = sharedUniforms.uSunColor;
    shader.uniforms.uDubSkyTop = sharedUniforms.uSkyTop;
    shader.uniforms.uDubSkyHorizon = sharedUniforms.uSkyHorizon;
    shader.uniforms.uDubFogColor = sharedUniforms.uFogColor;
    shader.uniforms.uDubFogDensity = sharedUniforms.uFogDensity;
    shader.uniforms.uDubHeightFogDensity = sharedUniforms.uHeightFogDensity;
    shader.uniforms.uDubHeightFogFalloff = sharedUniforms.uHeightFogFalloff;
    shader.uniforms.uDubWetness = sharedUniforms.uWetness;
    shader.uniforms.uDubNightFactor = sharedUniforms.uNightFactor;
    shader.uniforms.uDubGoldenFactor = sharedUniforms.uGoldenFactor;
    shader.uniforms.uDubTime = sharedUniforms.uTime;
    if (isFacade) shader.uniforms.uDubFac = { value: facLayout.slice() };

    shader.vertexShader =
      `varying vec3 vDubWorldPos;\nvarying vec3 vDubWorldNormal;\n` +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 dubWp = vec4(transformed, 1.0);
         vec3 dubWn = objectNormal;
         #ifdef USE_INSTANCING
           dubWp = instanceMatrix * dubWp;
           dubWn = mat3(instanceMatrix) * dubWn;
         #endif
         dubWp = modelMatrix * dubWp;
         vDubWorldPos = dubWp.xyz;
         vDubWorldNormal = normalize(mat3(modelMatrix) * dubWn);`
      );

    let fragHeader = `
      uniform vec3 uDubSunDir;
      uniform vec3 uDubSunColor;
      uniform vec3 uDubSkyTop;
      uniform vec3 uDubSkyHorizon;
      uniform vec3 uDubFogColor;
      uniform float uDubFogDensity;
      uniform float uDubHeightFogDensity;
      uniform float uDubHeightFogFalloff;
      uniform float uDubWetness;
      uniform float uDubNightFactor;
      uniform float uDubGoldenFactor;
      uniform float uDubTime;
      varying vec3 vDubWorldPos;
      varying vec3 vDubWorldNormal;
      ${GLSL_SHARED_HELPERS}
    `;
    if (isFacade) fragHeader += FACADE_REMAP_GLSL;
    shader.fragmentShader = fragHeader + shader.fragmentShader;

    const FACADE_MAP_GLSL = `
      #ifdef USE_MAP
        vec2 dubFacUv = dubFacadeRemap(vMapUv);
        vec4 sampledDiffuseColor = textureGrad(map, dubFacUv, dFdx(vMapUv), dFdy(vMapUv));
        diffuseColor *= sampledDiffuseColor;
        float dubHouse = floor(vMapUv.x * 2.0);
      #else
        float dubHouse = 0.0;
      #endif
      vec3 dubN0 = normalize(vDubWorldNormal);
      float dubPlane = dot(dubN0, vDubWorldPos);
      float dubHid = dubHash21(vec2(dubHouse * 1.37 + floor(dubPlane * 0.2), floor(atan(dubN0.z, dubN0.x) * 3.0) + 11.0));
      vec2 dubTan = vec2(-dubN0.z, dubN0.x);
      float dubS = dot(vDubWorldPos.xz, dubTan);
    `;
    const FACADE_EMISSIVE_GLSL = `
      #ifdef USE_EMISSIVEMAP
        vec2 dubEUv = dubFacadeRemap(vEmissiveMapUv);
        vec4 emissiveColor = textureGrad(emissiveMap, dubEUv, dFdx(vEmissiveMapUv), dFdy(vEmissiveMapUv));
        totalEmissiveRadiance *= emissiveColor.rgb;
      #endif
    `;

    if (cat === 'facade_glass') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `${FACADE_MAP_GLSL}
         diffuseColor.rgb *= mix(0.94, 1.05, dubHid);
         // Subtle sill water-spot grime & pavement splash imperfections
         float dubGlassDust = smoothstep(0.55, 0.92, dubVnoise(vec2(dubS * 1.8, vDubWorldPos.y * 0.55))) * 0.09;
         diffuseColor.rgb *= (1.0 - dubGlassDust);
         float dubSplashG = 1.0 - smoothstep(4.68, 5.6, vDubWorldPos.y);
         diffuseColor.rgb *= mix(1.0, 0.80, dubSplashG);
         // Architectural depth (HUZZAIN Blender workflow): recessed slab spandrel & vertical mullion crevice AO
         {
           float dubFloorAO = smoothstep(0.0, 0.14, abs(fract((vDubWorldPos.y - 4.68) / 3.4) - 0.5) * 2.0);
           float dubMullionAO = smoothstep(0.0, 0.10, abs(fract(dubS / 1.65) - 0.5) * 2.0);
           float dubLintelDrop = smoothstep(0.76, 0.96, fract((vDubWorldPos.y - 4.68) / 3.4));
           diffuseColor.rgb *= mix(0.72, 1.0, min(dubFloorAO, dubMullionAO)) * (1.0 - dubLintelDrop * 0.18);
         }`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubRL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubPaneR = 1.0 - smoothstep(0.38, 0.64, dubRL);
         // Surface imperfection: faint water streaks & weathering vary pane roughness slightly
         float dubGlassSmudge = dubVnoise(vec2(dubS * 1.1, vDubWorldPos.y * 0.85)) * 0.09;
         roughnessFactor = mix(0.58, 0.055 + dubGlassSmudge, dubPaneR);`
      ).replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           // Realistic architectural double-glazing thermal pillow warble per pane (smooth sine, no fract jump!)
           float dubCamD = distance(cameraPosition, vDubWorldPos);
           float dubWarbleF = 1.0 - smoothstep(18.0, 58.0, dubCamD);
           if (dubWarbleF > 0.01) {
             vec2 dubPaneWave = sin(vec2(dubS / 1.65, (vDubWorldPos.y - 4.68) / 3.4) * 6.2831853);
             vec3 dubWOff = vec3(dubPaneWave.x * 0.032, dubPaneWave.y * 0.022, 0.0);
             normal = normalize(normal + dubWOff * dubWarbleF);
           }
         }`
      ).replace(
        '#include <emissivemap_fragment>',
        `${FACADE_EMISSIVE_GLSL}
         vec3 dubV = normalize(cameraPosition - vDubWorldPos);
         vec3 dubN = normalize(vDubWorldNormal);
         float dubFr = pow(1.0 - max(dot(dubN, dubV), 0.0), 3.4);
         float dubGL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubPaneM = 1.0 - smoothstep(0.36, 0.62, dubGL);
         // Procedural City Interior Parallax (virtual 3D office/apartment rooms shifting with camera angle!)
         float dubParFade = (1.0 - smoothstep(130.0, 270.0, distance(cameraPosition, vDubWorldPos))) * smoothstep(5.4, 7.2, vDubWorldPos.y);
         if (dubPaneM > 0.05 && dubParFade > 0.02) {
           vec3 dubRoom = dubInteriorParallax(vDubWorldPos, dubN, dubV, 3.2, 3.6, uDubNightFactor, uDubGoldenFactor);
           totalEmissiveRadiance += dubRoom * dubPaneM * dubParFade * (1.0 - dubFr * 0.62) * 0.78;
         }
         vec3 dubRDir = reflect(-dubV, dubN);
         vec3 dubSkyRef = mix(uDubSkyHorizon, uDubSkyTop, pow(clamp(dubRDir.y, 0.0, 1.0), 0.52));
         float dubPaneJit = dubHash21(floor(vec2(dubS * 0.7, vDubWorldPos.y * 0.3)));
         totalEmissiveRadiance += dubSkyRef * dubFr * dubPaneM * mix(0.32, 0.18, uDubNightFactor) * (0.75 + dubPaneJit * 0.5);`
      ).replace('#include <aomap_fragment>', indirectAO(0.50, 13.5));
    } else if (cat === 'facade_masonry') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `${FACADE_MAP_GLSL}
         diffuseColor.rgb *= mix(vec3(0.89, 0.91, 0.94), vec3(1.07, 1.03, 0.98), dubHid);
         // Photoscanned micro-weathering grain + fine mineral efflorescence & plaster spalling
         float dubMGrain = dubFbm2(vec2(dubS * 0.55, vDubWorldPos.y * 0.58));
         float dubMasonryNear = 1.0 - smoothstep(14.0, 42.0, distance(cameraPosition, vDubWorldPos));
         float dubMicroG = dubVnoise(vec2(dubS * 4.8, vDubWorldPos.y * 5.2));
         diffuseColor.rgb *= mix(0.92, 1.06, dubMGrain) * mix(1.0, 0.96 + dubMicroG * 0.08, dubMasonryNear);
         // Soot & rain runoff streaks from sills & parapets (Tip 14 independent-UV grunge)
         float dubStreak = dubVnoise(vec2(dubS * 3.1, vDubWorldPos.y * 0.20 + dubHid * 9.0));
         dubStreak = smoothstep(0.50, 0.92, dubStreak) * (0.65 + 0.35 * dubFbm2(vec2(dubS * 0.21, 3.0)));
         diffuseColor.rgb *= 1.0 - dubStreak * 0.26;
         // Subtle lime/salt efflorescence & plaster spalling
         float dubSpall = smoothstep(0.73, 0.90, dubFbm2(vec2(dubS * 1.4 + 9.2, vDubWorldPos.y * 1.1)));
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.14 + vec3(0.032), dubSpall * 0.28);
         // Deeper damp splash zone & mossy kerb grime at pavement level (y < 6.4m)
         float dubSplash = 1.0 - smoothstep(4.68, 6.4, vDubWorldPos.y);
         diffuseColor.rgb *= mix(vec3(1.0), vec3(0.66, 0.69, 0.62), dubSplash);
         // Architectural depth (HUZZAIN Blender workflow): recessed window lintel/sill/jamb crevice AO + stringcourse shadow
         {
           float fy = fract((vDubWorldPos.y - 4.68) / 3.25);
           float fx = fract(dubS / 2.55);
           float inWinY = smoothstep(0.22, 0.28, fy) * (1.0 - smoothstep(0.74, 0.80, fy));
           float inWinX = smoothstep(0.20, 0.26, fx) * (1.0 - smoothstep(0.74, 0.80, fx));
           // Dark recess drop right below lintel & along jambs, subtle highlight lip on projecting sill below window
           float lintelAO = smoothstep(0.64, 0.79, fy) * inWinX;
           float jambAO = (smoothstep(0.20, 0.28, fx) * (1.0 - smoothstep(0.28, 0.37, fx)) + smoothstep(0.63, 0.72, fx) * (1.0 - smoothstep(0.72, 0.80, fx))) * inWinY;
           float sillRim = smoothstep(0.17, 0.22, fy) * (1.0 - smoothstep(0.22, 0.26, fy)) * inWinX;
           float slabShadow = 1.0 - smoothstep(0.0, 0.08, abs(fy - 0.04));
           float depthFade = (1.0 - smoothstep(48.0, 145.0, distance(cameraPosition, vDubWorldPos))) * smoothstep(5.2, 6.6, vDubWorldPos.y);
           diffuseColor.rgb *= mix(1.0, 1.0 - (lintelAO * 0.30 + jambAO * 0.19 + slabShadow * 0.20 - sillRim * 0.14), depthFade);
         }`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubML = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubMx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
         float dubSat = (dubMx - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(dubMx, 1e-3);
         float dubWin = (1.0 - smoothstep(0.08, 0.17, dubML)) * (1.0 - smoothstep(0.30, 0.50, dubSat));
         float dubDampR = dubVnoise(vec2(dubS * 0.8, vDubWorldPos.y * 0.7)) * 0.14;
         roughnessFactor = mix(mix(0.92 - dubDampR, 0.52, uDubWetness), 0.12, dubWin);`
      ).replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           // Distance-filtered brick/stone mortar micro-bump relief near street level (< 36m, zero shimmering!)
           float dubBldD = distance(cameraPosition, vDubWorldPos);
           float dubBumpF = (1.0 - smoothstep(10.0, 36.0, dubBldD)) * (1.0 - dubWin);
           if (dubBumpF > 0.01) {
             float b0 = dubVnoise(vec2(dubS * 4.5, vDubWorldPos.y * 8.5));
             float bx = dubVnoise(vec2(dubS * 4.5 + 0.12, vDubWorldPos.y * 8.5));
             float by = dubVnoise(vec2(dubS * 4.5, vDubWorldPos.y * 8.5 + 0.12));
             vec3 dubGrad = vec3((b0 - bx) * 0.30, (b0 - by) * 0.34, 0.0);
             normal = normalize(normal + dubGrad * dubBumpF);
           }
         }`
      ).replace(
        '#include <emissivemap_fragment>',
        `${FACADE_EMISSIVE_GLSL}
         vec3 dubV = normalize(cameraPosition - vDubWorldPos);
         vec3 dubN = normalize(vDubWorldNormal);
         float dubFr = pow(1.0 - max(dot(dubN, dubV), 0.0), 4.0);
         // Procedural City Interior Parallax inside Georgian / Victorian masonry windows!
         float dubParF = (1.0 - smoothstep(100.0, 210.0, distance(cameraPosition, vDubWorldPos))) * smoothstep(5.5, 7.2, vDubWorldPos.y);
         if (dubWin > 0.12 && dubParF > 0.02) {
           vec3 dubRoomM = dubInteriorParallax(vDubWorldPos, dubN, dubV, 2.55, 3.25, uDubNightFactor, uDubGoldenFactor);
           totalEmissiveRadiance += dubRoomM * dubWin * dubParF * (1.0 - dubFr * 0.55) * 0.85;
         }
         totalEmissiveRadiance += uDubSkyHorizon * dubFr * dubWin * 0.18 * (1.0 - uDubNightFactor * 0.60);`
      ).replace('#include <aomap_fragment>', indirectAO(0.36, 11.5));
    } else if (cat === 'roof') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubR1 = dubFbm2(vDubWorldPos.xz * 0.24);
         float dubR2 = dubVnoise(vDubWorldPos.xz * 1.9);
         float dubR3 = dubVnoise(vDubWorldPos.xz * 9.0);
         vec3 dubRoofBase = mix(vec3(0.085, 0.088, 0.094), vec3(0.19, 0.19, 0.185), dubR1);
         float dubSatL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         vec3 dubSatNeutral = vec3(dubSatL) * vec3(1.0, 0.99, 0.96);
         diffuseColor.rgb = mix(dubSatNeutral * 0.75, dubRoofBase, 0.55);
         float dubPond = smoothstep(0.62, 0.80, dubFbm2(vDubWorldPos.xz * 0.09 + 5.0));
         diffuseColor.rgb *= 1.0 - dubPond * 0.22;
         float dubLichen = smoothstep(0.74, 0.86, dubFbm2(vDubWorldPos.xz * 0.6 + 17.0));
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.16, 0.08), dubLichen * 0.35);
         diffuseColor.rgb *= (0.90 + dubR1 * 0.10 + (dubR2 - 0.5) * 0.08 + (dubR3 - 0.5) * 0.06);`
      ).replace('#include <aomap_fragment>', indirectAO(0.85, 6.0));
    } else if (cat === 'slate') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         {
           vec3 dubN = normalize(vDubWorldNormal);
           float dubSin = sqrt(max(1.0 - dubN.y * dubN.y, 0.0));
           vec3 dubT = normalize(cross(vec3(0.0, 1.0, 0.0), dubN + vec3(1e-4, 0.0, 0.0)));
           float dubAlong = dot(vDubWorldPos, dubT) / 0.30;
           float dubRowC = vDubWorldPos.y / max(dubSin, 0.25) / 0.23;
           float dubRow = floor(dubRowC);
           float dubCol = floor(dubAlong + mod(dubRow, 2.0) * 0.5);
           float dubSlateH = dubHash21(vec2(dubRow, dubCol));
           vec3 dubSlate = mix(vec3(0.050, 0.056, 0.066), vec3(0.105, 0.110, 0.122), dubSlateH);
           float dubCourse = dubJoint(dubRowC + 0.5, 0.12);
           float dubButt = dubJoint(dubAlong + mod(dubRow, 2.0) * 0.5 + 0.5, 0.05);
           float dubFlat = smoothstep(0.93, 0.99, dubN.y);
           dubSlate *= 1.0 - (dubCourse * 0.45 + dubButt * 0.30) * (1.0 - dubFlat);
           float dubMoss = smoothstep(0.70, 0.88, dubFbm2(vDubWorldPos.xz * 0.5 + vec2(dubRow * 0.05)));
           dubSlate = mix(dubSlate, vec3(0.08, 0.095, 0.04), dubMoss * 0.45);
           diffuseColor.rgb = mix(dubSlate, diffuseColor.rgb * 0.35, dubFlat * 0.5);
         }`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = mix(0.62, 0.30, uDubWetness);`
      ).replace('#include <aomap_fragment>', indirectAO(0.85, 6.0));
    } else if (cat === 'coping') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubC1 = dubFbm2(vDubWorldPos.xz * 0.7 + vDubWorldPos.y);
         float dubC2 = dubVnoise(vDubWorldPos.xz * 6.0 + vDubWorldPos.y * 3.0);
         vec3 dubCop = mix(vec3(0.125, 0.123, 0.118), vec3(0.215, 0.21, 0.20), dubC1);
         dubCop *= 0.92 + dubC2 * 0.12;
         float dubVert = 1.0 - smoothstep(0.5, 0.9, abs(normalize(vDubWorldNormal).y));
         dubCop *= 1.0 - dubVert * 0.22;
         diffuseColor.rgb = dubCop;`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = mix(0.90, 0.5, uDubWetness);`
      );
    } else if (cat === 'chimney') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         {
           vec3 dubN = normalize(vDubWorldNormal);
           vec2 dubT = normalize(vec2(-dubN.z, dubN.x) + 1e-4);
           float dubSA = dot(vDubWorldPos.xz, dubT);
           float dubBRow = vDubWorldPos.y / 0.075;
           float dubBCol = dubSA / 0.225 + mod(floor(dubBRow), 2.0) * 0.5;
           float dubBH = dubHash21(vec2(floor(dubBRow), floor(dubBCol)));
           vec3 dubBrick = mix(vec3(0.20, 0.075, 0.045), vec3(0.34, 0.14, 0.08), dubBH);
           float dubMortar = max(dubJoint(dubBRow + 0.5, 0.14), dubJoint(dubBCol + 0.5, 0.06));
           dubBrick = mix(dubBrick, vec3(0.30, 0.29, 0.27), dubMortar * 0.8);
           float dubSoot = smoothstep(0.0, 1.0, fract(vDubWorldPos.y * 0.5)) * 0.25;
           float dubTopFace = smoothstep(0.7, 0.95, dubN.y);
           diffuseColor.rgb = mix(dubBrick * (1.0 - dubSoot), vec3(0.16, 0.155, 0.15), dubTopFace);
         }`
      );
    } else if (cat === 'road') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         // Tips 13 & 14: Two-Layer Wet Surface (Rough Base + Mirror Puddle w/ capillary rim) + Independent-UV Grunge
         float dubRdDist = distance(cameraPosition, vDubWorldPos);
         float dubAgg = dubVnoise(vDubWorldPos.xz * 4.5);
         float dubMacro = dubFbm2(vDubWorldPos.xz * 0.09);
         float dubRdL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubDarkMask = 1.0 - smoothstep(0.24, 0.52, dubRdL);
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.40 + vec3(0.024), dubDarkMask);
         diffuseColor.rgb *= (0.91 + dubAgg * 0.14) * mix(0.90, 1.06, dubMacro);
         // Patch repairs, dust & grime along independent world-space UVs
         float dubPatch = smoothstep(0.68, 0.72, dubFbm2(vDubWorldPos.xz * 0.05 + 31.0));
         diffuseColor.rgb *= 1.0 - dubPatch * 0.18;
         float dubNearRd = 1.0 - smoothstep(24.0, 62.0, dubRdDist);
         if (dubNearRd > 0.01) {
           // Sinuous tar-sealed asphalt crack webs
           float crkF = abs(dubFbm2(vDubWorldPos.xz * 0.42 + vec2(dubVnoise(vDubWorldPos.xz * 1.4) * 0.6)) - 0.5);
           float dubCrack = (1.0 - smoothstep(0.008, 0.024, crkF)) * dubNearRd;
           diffuseColor.rgb *= (1.0 - dubCrack * 0.42);
           // Tyre-track oil grime streaks
           float dubOil = smoothstep(0.76, 0.90, dubVnoise(vDubWorldPos.xz * 0.9 + 7.0)) * dubNearRd;
           diffuseColor.rgb *= 1.0 - dubOil * 0.24;
           // Fine mineral grit & dry dusty highlights on rough base layer
           float dubGrit = smoothstep(0.70, 0.95, dubVnoise(vDubWorldPos.xz * 16.0)) * dubNearRd;
           diffuseColor.rgb += vec3(0.018) * dubGrit;
         }
         // Explicit 2-layer puddle mask with dark damp capillary rim outside puddle edge
         float dubPuddleNoise = dubFbm2(vDubWorldPos.xz * 0.14 + vec2(3.1, 7.4)) * 0.78 + dubVnoise(vDubWorldPos.xz * 0.48 + vec2(1.9, 5.3)) * 0.22;
         float dubPuddleCore = smoothstep(0.50, 0.59, dubPuddleNoise) * smoothstep(0.14, 0.45, uDubWetness);
         float dubCapRim = smoothstep(0.41, 0.50, dubPuddleNoise) * (1.0 - dubPuddleCore) * smoothstep(0.14, 0.45, uDubWetness);
         diffuseColor.rgb *= mix(1.0, 0.62, dubCapRim);
         diffuseColor.rgb *= mix(1.0, 0.44, max(uDubWetness * 0.28, dubPuddleCore));`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubPNR = dubFbm2(vDubWorldPos.xz * 0.14 + vec2(3.1, 7.4)) * 0.78 + dubVnoise(vDubWorldPos.xz * 0.48 + vec2(1.9, 5.3)) * 0.22;
         float dubPR = smoothstep(0.50, 0.59, dubPNR) * smoothstep(0.14, 0.45, uDubWetness);
         float dubTyrePolish = smoothstep(0.38, 0.68, dubFbm2(vDubWorldPos.xz * 0.16 + vec2(11.3, 4.1))) * 0.16;
         float dubBaseR = clamp(0.88 - dubTyrePolish, 0.52, 0.96);
         // Layer A (rough base tarmac) -> Layer B (mirror puddle 0.022!)
         roughnessFactor = mix(mix(dubBaseR, dubBaseR * 0.52, uDubWetness * 0.65), 0.022, dubPR);`
      ).replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           // Photoscanned multi-octave tarmac aggregate micro-bump (smoothed flat inside liquid mirror puddles!)
           float dubRdD0 = distance(cameraPosition, vDubWorldPos);
           float dubRdNF = (1.0 - smoothstep(16.0, 56.0, dubRdD0)) * (1.0 - dubPR * 0.96);
           if (dubRdNF > 0.01) {
             vec2 rp = vDubWorldPos.xz * 9.5;
             vec2 rp2 = vDubWorldPos.xz * 28.0;
             vec2 rn = vec2(dubVnoise(rp) - 0.5, dubVnoise(rp + vec2(17.3, 5.1)) - 0.5) * 0.52;
             rn += vec2(dubVnoise(rp2) - 0.5, dubVnoise(rp2 + vec2(9.7, 23.1)) - 0.5) * 0.30 * (1.0 - smoothstep(8.0, 30.0, dubRdD0));
             normal = normalize(normal + (viewMatrix * vec4(rn.x, 0.0, rn.y, 0.0)).xyz * dubRdNF);
           }
         }`
      ).replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         // Two-layer planar mirrored wet-road reflections (colliding cold sky/cyan + warm amber lamps!)
         if (uDubWetness > 0.12 && vDubWorldNormal.y > 0.65) {
           float dubPNE = dubFbm2(vDubWorldPos.xz * 0.14 + vec2(3.1, 7.4)) * 0.78 + dubVnoise(vDubWorldPos.xz * 0.48 + vec2(1.9, 5.3)) * 0.22;
           float dubP = smoothstep(0.50, 0.59, dubPNE) * smoothstep(0.14, 0.45, uDubWetness);
           float dubSheet = max(dubP, uDubWetness * 0.24);
           if (dubSheet > 0.02) {
             vec3 dubV = normalize(cameraPosition - vDubWorldPos);
             float dubFr = 0.06 + 0.94 * pow(1.0 - max(dubV.y, 0.0), 3.1);
             // Animated raindrop concentric ripple rings on puddles during Irish Rain
             vec2 pCell = floor(vDubWorldPos.xz * 1.45);
             float rPh = fract(uDubTime * 1.4 + dubHash21(pCell));
             vec2 pUv = fract(vDubWorldPos.xz * 1.45) - 0.5;
             float ring = smoothstep(0.06, 0.0, abs(length(pUv) - rPh * 0.42)) * (1.0 - rPh) * step(0.62, uDubWetness);

             vec3 dubRefDir = reflect(-dubV, vec3(0.0, 1.0, 0.0));
             vec3 pSkyRef = mix(uDubSkyHorizon, uDubSkyTop, pow(clamp(dubRefDir.y, 0.0, 1.0), 0.55));
             float sunSpec = pow(max(dot(dubRefDir, normalize(uDubSunDir)), 0.0), 28.0) * (1.0 - uDubNightFactor * 0.72);
             pSkyRef += uDubSunColor * sunSpec * 0.78;

             // Colliding warm amber & cold cyan Docklands city reflections stretched in puddles (Tip 10!)
             float lampW = pow(0.5 + 0.5 * sin(vDubWorldPos.x * 0.26) * cos(vDubWorldPos.z * 0.22), 4.0);
             float lampC = pow(0.5 + 0.5 * sin(vDubWorldPos.x * 0.21 + 1.8) * cos(vDubWorldPos.z * 0.27 + 0.9), 4.0);
             float eveAmt = clamp(max(uDubNightFactor, uDubGoldenFactor * 0.55 + 0.16), 0.0, 1.0);
             vec3 cityPlanar = (vec3(1.0, 0.68, 0.30) * (0.20 + lampW * 0.85) + vec3(0.28, 0.74, 1.0) * (0.14 + lampC * 0.70)) * eveAmt * 0.62;

             vec3 planarCol = pSkyRef * (0.28 + dubFr * 0.90) + cityPlanar * (0.38 + dubFr * 0.72);
             float dayTone = mix(0.42, 0.88, max(uDubNightFactor, step(0.75, uDubWetness) * 0.65));
             totalEmissiveRadiance += planarCol * dubSheet * dayTone * (0.76 + ring * 0.55);
           }
         }`
      );
    } else if (cat === 'footpath') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubFpDist = distance(cameraPosition, vDubWorldPos);
         float dubFp = dubFbm2(vDubWorldPos.xz * 0.48);
         float dubFp2 = dubVnoise(vDubWorldPos.xz * 2.6);
         // Authentic Irish granite paving slabs (0.90m x 0.60m staggered ashlar courses!)
         float dubRowC = vDubWorldPos.z / 0.60;
         float dubRowI = floor(dubRowC);
         float dubColC = vDubWorldPos.x / 0.90 + mod(dubRowI, 2.0) * 0.5;
         float dubSlabH = dubHash21(vec2(floor(dubColC), dubRowI));
         float dubSlabJoint = max(dubJoint(dubRowC + 0.5, 0.045), dubJoint(dubColC + 0.5, 0.032));
         float dubSlabFade = 1.0 - smoothstep(18.0, 48.0, dubFpDist);
         diffuseColor.rgb *= mix(0.90, 1.08, dubFp) * (0.94 + dubFp2 * 0.12);
         diffuseColor.rgb *= mix(1.0, 0.90 + dubSlabH * 0.19, dubSlabFade);
         diffuseColor.rgb *= mix(1.0, 0.64, dubSlabJoint * dubSlabFade);
         float dubNear = 1.0 - smoothstep(25.0, 62.0, dubFpDist);
         if (dubNear > 0.01) {
           // Subtle kerb-edge moss & grime inside damp paving joints
           float dubMossJ = dubSlabJoint * smoothstep(0.55, 0.85, dubFbm2(vDubWorldPos.xz * 0.6 + 3.4));
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.12, 0.06), dubMossJ * dubNear * 0.42);
           // Flattened chewing-gum flecks + hairline paving cracks
           vec2 dubGc = vDubWorldPos.xz * 5.0;
           vec2 dubGi = floor(dubGc);
           float dubGh = dubHash21(dubGi + 3.7);
           float dubGd = length(fract(dubGc) - 0.5 - (vec2(dubHash21(dubGi), dubHash21(dubGi + 1.3)) - 0.5) * 0.5);
           float dubGum = step(0.93, dubGh) * (1.0 - smoothstep(0.06, 0.11, dubGd)) * dubNear;
           diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(0.62, 1.25, dubHash21(dubGi + 9.1)), dubGum * 0.7);
         }
         diffuseColor.rgb *= mix(1.0, 0.75, uDubWetness * 0.45);`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubFpPud = smoothstep(0.54, 0.72, dubFbm2(vDubWorldPos.xz * 0.18 + 9.2)) * uDubWetness;
         float dubSlabR = dubHash21(vec2(floor(vDubWorldPos.x / 0.90 + mod(floor(vDubWorldPos.z / 0.60), 2.0) * 0.5), floor(vDubWorldPos.z / 0.60)));
         float dubFpBaseR = clamp(roughnessFactor + (dubSlabR - 0.5) * 0.14, 0.42, 0.95);
         roughnessFactor = mix(mix(dubFpBaseR, dubFpBaseR * 0.42, uDubWetness), 0.07, dubFpPud);`
      ).replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           float dubFpD0 = distance(cameraPosition, vDubWorldPos);
           float dubFpNF = 1.0 - smoothstep(14.0, 48.0, dubFpD0);
           if (dubFpNF > 0.01) {
             vec2 fp = vDubWorldPos.xz * 8.0;
             vec2 fp2 = vDubWorldPos.xz * 24.0;
             float jx = dubJoint(vDubWorldPos.x / 0.90 + mod(floor(vDubWorldPos.z / 0.60), 2.0) * 0.5 + 0.5, 0.055);
             float jz = dubJoint(vDubWorldPos.z / 0.60 + 0.5, 0.075);
             vec2 fn = vec2(dubVnoise(fp) - 0.5, dubVnoise(fp + vec2(9.1, 14.3)) - 0.5) * 0.36;
             fn += vec2(dubVnoise(fp2) - 0.5, dubVnoise(fp2 + vec2(4.2, 11.7)) - 0.5) * 0.18;
             fn += vec2(jx * 0.45, jz * 0.45) * (1.0 - smoothstep(8.0, 32.0, dubFpD0));
             normal = normalize(normal + (viewMatrix * vec4(fn.x, 0.0, fn.y, 0.0)).xyz * dubFpNF);
           }
         }`
      );
    } else if (cat === 'urban_ground') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubUG = dubFbm2(vDubWorldPos.xz * 0.18);
         float dubUGMicro = dubVnoise(vDubWorldPos.xz * 6.5);
         float dubUGNear = 1.0 - smoothstep(18.0, 52.0, distance(cameraPosition, vDubWorldPos));
         float dubUGL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float isSatGreen = smoothstep(0.02, 0.14, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
         vec3 neutralStone = vec3(dubUGL * 0.96, dubUGL * 0.97, dubUGL * 0.99);
         neutralStone = mix(neutralStone, vec3(0.22, 0.23, 0.245), 0.36) * (0.90 + dubUG * 0.20);
         diffuseColor.rgb = mix(diffuseColor.rgb * 0.92, neutralStone, isSatGreen * 0.88);
         diffuseColor.rgb *= mix(1.0, 0.91 + dubUGMicro * 0.18, dubUGNear);
         diffuseColor.rgb *= mix(1.0, 0.78, uDubWetness * 0.35);`
      ).replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           float dubUGNF = 1.0 - smoothstep(14.0, 45.0, distance(cameraPosition, vDubWorldPos));
           if (dubUGNF > 0.01) {
             vec2 up = vDubWorldPos.xz * 10.5;
             vec2 un = vec2(dubVnoise(up) - 0.5, dubVnoise(up + vec2(3.7, 19.2)) - 0.5) * 0.36;
             normal = normalize(normal + (viewMatrix * vec4(un.x, 0.0, un.y, 0.0)).xyz * dubUGNF);
           }
         }`
      );
    } else if (cat === 'grass' || cat === 'pitch') {
      const isPitch = cat === 'pitch';
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         {
           float dubDistG = distance(cameraPosition, vDubWorldPos);
           float dubG1 = dubFbm2(vDubWorldPos.xz * 0.028);
           float dubG2 = dubFbm2(vDubWorldPos.xz * 0.13 + vec2(7.3, 2.9));
           float dubG3 = dubFbm2(vDubWorldPos.xz * 0.75 + vec2(19.1, 4.7));
           float dubG4 = dubVnoise(vDubWorldPos.xz * 4.8);
           float dubG5 = dubVnoise(vDubWorldPos.xz * 14.0);
           vec3 dubTurf = mix(vec3(0.048, 0.088, 0.028), vec3(0.104, 0.152, 0.048), dubG1);
           dubTurf = mix(dubTurf, vec3(0.138, 0.142, 0.060), smoothstep(0.54, 0.82, dubG2) * 0.55);
           dubTurf *= mix(0.84, 1.14, dubG3);
           dubTurf *= mix(1.0, 0.86 + dubG4 * 0.24 + (dubG5 - 0.5) * 0.12, 1.0 - smoothstep(26.0, 95.0, dubDistG));
           ${isPitch ? `
           float dubStripe = step(0.5, fract(vDubWorldPos.x / 6.0));
           dubTurf = mix(vec3(0.055, 0.118, 0.038), vec3(0.088, 0.168, 0.054), dubStripe) * (0.92 + dubG4 * 0.12);` : `
           float dubMud = smoothstep(0.75, 0.90, dubFbm2(vDubWorldPos.xz * 0.068 + vec2(21.0, 11.4)));
           dubTurf = mix(dubTurf, vec3(0.085, 0.070, 0.046), dubMud * 0.54);
           float dubMoss = smoothstep(0.68, 0.86, dubFbm2(vDubWorldPos.xz * 0.22 + vec2(3.7, 29.2)));
           dubTurf = mix(dubTurf, vec3(0.038, 0.074, 0.024), dubMoss * 0.35);
           float dubNearM = 1.0 - smoothstep(14.0, 28.0, dubDistG);
           if (dubNearM > 0.01) {
             vec2 dubSp = vDubWorldPos.xz * 3.2;
             vec2 dubSi = floor(dubSp);
             vec2 dubSf = fract(dubSp) - 0.5 - (vec2(dubHash21(dubSi), dubHash21(dubSi + 7.1)) - 0.5) * 0.65;
             float dubDot = 1.0 - smoothstep(0.05, 0.11, length(dubSf));
             float dubPick = dubHash21(dubSi + 13.7);
             vec3 dubSpeckCol = dubPick > 0.5 ? vec3(0.24, 0.12, 0.035) : vec3(0.52, 0.50, 0.40);
             dubTurf = mix(dubTurf, dubSpeckCol, dubDot * step(0.78, dubPick) * dubNearM * 0.55);
           }`}
           diffuseColor.rgb = dubTurf;
         }`
      ).replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           float dubNf = 1.0 - smoothstep(18.0, 55.0, distance(cameraPosition, vDubWorldPos));
           if (dubNf > 0.0) {
             vec2 dubGp = vDubWorldPos.xz * 7.0;
             vec2 dubGn = vec2(dubVnoise(dubGp) - 0.5, dubVnoise(dubGp + 13.1) - 0.5);
             normal = normalize(normal + (viewMatrix * vec4(dubGn.x * 0.55, 0.0, dubGn.y * 0.55, 0.0)).xyz * dubNf);
           }
         }`
      );
    } else if (cat === 'stone') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubSt = dubFbm2(vDubWorldPos.xz * 0.42 + vec2(vDubWorldPos.y * 0.55));
         diffuseColor.rgb *= mix(0.84, 1.06, dubSt);
         {
           vec3 dubSN = normalize(vDubWorldNormal);
           float dubVertS = 1.0 - smoothstep(0.55, 0.85, abs(dubSN.y));
           vec2 dubST = normalize(vec2(-dubSN.z, dubSN.x) + 1e-4);
           float dubSRow = vDubWorldPos.y / 0.36;
           float dubSCol = dot(vDubWorldPos.xz, dubST) / 0.72 + mod(floor(dubSRow), 2.0) * 0.5;
           float dubBlk = dubHash21(vec2(floor(dubSRow), floor(dubSCol)));
           float dubSJ = max(dubJoint(dubSRow + 0.5, 0.06), dubJoint(dubSCol + 0.5, 0.03));
           diffuseColor.rgb *= mix(1.0, (0.88 + dubBlk * 0.18) * (1.0 - dubSJ * 0.35), dubVertS);
         }
         float dubWaterBand = smoothstep(2.3, 4.3, vDubWorldPos.y);
         diffuseColor.rgb *= mix(vec3(0.42, 0.48, 0.40), vec3(1.0), dubWaterBand);`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubWL = smoothstep(2.3, 4.1, vDubWorldPos.y);
         roughnessFactor = mix(0.24, 0.86, dubWL);`
      ).replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           float dubStNF = 1.0 - smoothstep(22.0, 72.0, distance(cameraPosition, vDubWorldPos));
           if (dubStNF > 0.01) {
             vec2 sp = vec2(vDubWorldPos.x + vDubWorldPos.z, vDubWorldPos.y) * 5.5;
             vec2 sn = vec2(dubVnoise(sp) - 0.5, dubVnoise(sp + vec2(6.7, 11.2)) - 0.5);
             normal = normalize(normal + vec3(sn.x * 0.44, sn.y * 0.44, 0.0) * dubStNF);
           }
         }`
      ).replace('#include <aomap_fragment>', indirectAO(0.55, 9.0));
    }

    if (shader.fragmentShader.includes('#include <aomap_fragment>')) {
      const groundLevel = cat === 'road' || cat === 'footpath' || cat === 'urban_ground';
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <aomap_fragment>',
        groundLevel ? indirectAO(0.80, 5.4) : indirectAO(1.0, 5.0)
      );
    }

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      UNIFIED_AERIAL_FOG_GLSL
    );
  };

  mat.customProgramCacheKey = () => `dub29_${cat}`;
  mat.needsUpdate = true;
  return mat;
}
