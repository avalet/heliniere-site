// Dublin 3D v24 — Photoreal onBeforeCompile World-Space PBR Material Enhancer
//   - Facade UV remap: ground floor (doors/shopfronts) used ONCE, upper-floor window band repeats
//     upward (fixes front doors appearing on 3rd floors) + clamps stretched texture border rows
//   - Per-house tone variation keyed to the texture's house split + soot rain streaks + damp splash zone
//   - Street-level ambient occlusion applied to INDIRECT light only (sunlit bases stay bright)
//   - Procedural Welsh-slate courses on pitched roofs, bitumen/gravel membrane on flat roofs,
//     weathered concrete parapet copings, mortar-jointed chimney brick
//   - Irish winter lawn (olive turf, dry patches, leaf litter, micro-normal) instead of flat emerald
//   - Chewing-gum flecks + kerb grime on footpaths, aggregate & puddles on roads
//   - Unified physical aerial perspective + valley height fog matching sky & water

const _ENHANCED_MATS = new WeakSet();

// Per-facade-texture vertical layout (image v, 0 = top of image, 1 = street):
//   [groundEnd, bandTop] -> ground floor = [groundEnd..1] used once, then [bandTop..groundEnd] repeats upward.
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
// Anti-aliased grid line: 1 on joint, 0 elsewhere; fades out when the joint is sub-pixel
float dubJoint(float coord, float width) {
  float fw = max(fwidth(coord), 1e-4);
  float f = abs(fract(coord) - 0.5) * 2.0;           // 1 at joint, 0 mid-unit
  float line = smoothstep(1.0 - width - fw, 1.0 - width + fw, f);
  return line * (1.0 - smoothstep(0.18, 0.45, fw));
}
`;

const FACADE_REMAP_GLSL = `
uniform vec3 uDubFac;
vec2 dubFacadeRemap(vec2 uv) {
  if (uDubFac.z < 0.5) return uv;
  float d = 1.0 - uv.y;                    // texture units above the street
  float g = 1.0 - uDubFac.x;               // ground-floor height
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

// Indirect-only street-level occlusion (keeps sunlit bases bright, deepens shaded canyons)
// + partially desaturates sky bounce: real shade is grey-blue, not lavender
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
    mat.metalness = Math.max(mat.metalness || 0, 0.25);
    mat.envMapIntensity = 1.35;
  } else if (cat === 'facade_masonry') {
    mat.envMapIntensity = 0.55;
  } else if (cat === 'road') {
    mat.envMapIntensity = 1.1;
  } else if (cat === 'roof' || cat === 'slate' || cat === 'coping' || cat === 'chimney') {
    mat.roughness = Math.max(mat.roughness || 0.8, 0.86);
    mat.envMapIntensity = 0.75;
  } else if (cat === 'grass' || cat === 'pitch') {
    mat.roughness = 0.96;
    mat.envMapIntensity = 0.55;
  }
  if ((mat.name || '').toLowerCase().includes('clontarfcastle_stone')) {
    mat.color.setRGB(0.30, 0.29, 0.27); // Dublin calp limestone, not blue-grey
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

    // Shared facade texture sampling with ground-floor-once remap (used by masonry + glass)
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
         float dubSplashG = 1.0 - smoothstep(4.68, 5.6, vDubWorldPos.y);
         diffuseColor.rgb *= mix(1.0, 0.82, dubSplashG);`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubRL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubPaneR = 1.0 - smoothstep(0.38, 0.64, dubRL);
         roughnessFactor = mix(0.58, 0.07, dubPaneR);`
      ).replace(
        '#include <emissivemap_fragment>',
        `${FACADE_EMISSIVE_GLSL}
         vec3 dubV = normalize(cameraPosition - vDubWorldPos);
         vec3 dubN = normalize(vDubWorldNormal);
         float dubFr = pow(1.0 - max(dot(dubN, dubV), 0.0), 3.6);
         float dubGL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubPaneM = 1.0 - smoothstep(0.36, 0.62, dubGL);
         vec3 dubRDir = reflect(-dubV, dubN);
         vec3 dubSkyRef = mix(uDubSkyHorizon, uDubSkyTop, pow(clamp(dubRDir.y, 0.0, 1.0), 0.52));
         // Each pane reflects a slightly different patch of sky (real glazing is never perfectly flat)
         float dubPaneJit = dubHash21(floor(vec2(dubS * 0.7, vDubWorldPos.y * 0.3)));
         totalEmissiveRadiance += dubSkyRef * dubFr * dubPaneM * mix(0.30, 0.16, uDubNightFactor) * (0.75 + dubPaneJit * 0.5);`
      ).replace('#include <aomap_fragment>', indirectAO(0.50, 13.5));
    } else if (cat === 'facade_masonry') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `${FACADE_MAP_GLSL}
         // Each terrace house has its own brick batch / paint age
         diffuseColor.rgb *= mix(vec3(0.89, 0.91, 0.94), vec3(1.07, 1.03, 0.98), dubHid);
         // Fine stone/brick weathering grain
         float dubMGrain = dubFbm2(vec2(dubS * 0.55, vDubWorldPos.y * 0.58));
         diffuseColor.rgb *= mix(0.93, 1.05, dubMGrain);
         // Soot & rain streaks running down from sills and parapets
         float dubStreak = dubVnoise(vec2(dubS * 3.1, vDubWorldPos.y * 0.20 + dubHid * 9.0));
         dubStreak = smoothstep(0.58, 0.96, dubStreak) * (0.6 + 0.4 * dubFbm2(vec2(dubS * 0.21, 3.0)));
         diffuseColor.rgb *= 1.0 - dubStreak * 0.16;
         // Damp splash zone & grime at pavement level
         float dubSplash = 1.0 - smoothstep(4.68, 5.9, vDubWorldPos.y);
         diffuseColor.rgb *= mix(vec3(1.0), vec3(0.76, 0.76, 0.72), dubSplash);`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubML = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubMx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
         float dubSat = (dubMx - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(dubMx, 1e-3);
         // Glass = dark AND neutral/cool. Dark red brick is saturated, so it stays matte.
         float dubWin = (1.0 - smoothstep(0.08, 0.16, dubML)) * (1.0 - smoothstep(0.30, 0.50, dubSat));
         roughnessFactor = mix(mix(0.92, 0.55, uDubWetness), 0.14, dubWin);`
      ).replace(
        '#include <emissivemap_fragment>',
        `${FACADE_EMISSIVE_GLSL}
         vec3 dubV = normalize(cameraPosition - vDubWorldPos);
         vec3 dubN = normalize(vDubWorldNormal);
         float dubFr = pow(1.0 - max(dot(dubN, dubV), 0.0), 4.2);
         totalEmissiveRadiance += uDubSkyHorizon * dubFr * dubWin * 0.16 * (1.0 - uDubNightFactor * 0.65);`
      ).replace('#include <aomap_fragment>', indirectAO(0.42, 12.5));
    } else if (cat === 'roof') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubR1 = dubFbm2(vDubWorldPos.xz * 0.24);
         float dubR2 = dubVnoise(vDubWorldPos.xz * 1.9);
         float dubR3 = dubVnoise(vDubWorldPos.xz * 9.0);
         // Weathered bitumen felt / pea-gravel membrane over the blurry orthophoto
         vec3 dubRoofBase = mix(vec3(0.085, 0.088, 0.094), vec3(0.19, 0.19, 0.185), dubR1);
         float dubSatL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         vec3 dubSatNeutral = vec3(dubSatL) * vec3(1.0, 0.99, 0.96);
         diffuseColor.rgb = mix(dubSatNeutral * 0.75, dubRoofBase, 0.55);
         // Ponding stains & lichen on old Dublin flat roofs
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
           float dubAlong = dot(vDubWorldPos, dubT) / 0.30;               // slate width 30cm
           float dubRowC = vDubWorldPos.y / max(dubSin, 0.25) / 0.23;      // 23cm exposed course
           float dubRow = floor(dubRowC);
           float dubCol = floor(dubAlong + mod(dubRow, 2.0) * 0.5);
           float dubSlateH = dubHash21(vec2(dubRow, dubCol));
           vec3 dubSlate = mix(vec3(0.050, 0.056, 0.066), vec3(0.105, 0.110, 0.122), dubSlateH);
           // Course shadow under each overlapping slate + vertical butt joints
           float dubCourse = dubJoint(dubRowC + 0.5, 0.12);
           float dubButt = dubJoint(dubAlong + mod(dubRow, 2.0) * 0.5 + 0.5, 0.05);
           float dubFlat = smoothstep(0.93, 0.99, dubN.y);
           dubSlate *= 1.0 - (dubCourse * 0.45 + dubButt * 0.30) * (1.0 - dubFlat);
           // Moss in the lower courses and weathering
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
         // Weathered precast concrete / granite parapet copings (never plastic-white)
         float dubC1 = dubFbm2(vDubWorldPos.xz * 0.7 + vDubWorldPos.y);
         float dubC2 = dubVnoise(vDubWorldPos.xz * 6.0 + vDubWorldPos.y * 3.0);
         vec3 dubCop = mix(vec3(0.125, 0.123, 0.118), vec3(0.215, 0.21, 0.20), dubC1);
         dubCop *= 0.92 + dubC2 * 0.12;
         // Dark drip line on vertical faces of the coping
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
           // Soot staining towards the top of the stack
           float dubSoot = smoothstep(0.0, 1.0, fract(vDubWorldPos.y * 0.5)) * 0.25;
           float dubTopFace = smoothstep(0.7, 0.95, dubN.y);
           diffuseColor.rgb = mix(dubBrick * (1.0 - dubSoot), vec3(0.16, 0.155, 0.15), dubTopFace);
         }`
      );
    } else if (cat === 'road') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubAgg = dubVnoise(vDubWorldPos.xz * 3.8);
         float dubMacro = dubFbm2(vDubWorldPos.xz * 0.09);
         float dubRdL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubDarkMask = 1.0 - smoothstep(0.24, 0.52, dubRdL);
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.40 + vec3(0.024), dubDarkMask);
         diffuseColor.rgb *= (0.92 + dubAgg * 0.12) * mix(0.92, 1.05, dubMacro);
         // Patch repairs & oil drips
         float dubPatch = smoothstep(0.70, 0.74, dubFbm2(vDubWorldPos.xz * 0.05 + 31.0));
         diffuseColor.rgb *= 1.0 - dubPatch * 0.12;
         float dubOil = smoothstep(0.80, 0.92, dubVnoise(vDubWorldPos.xz * 0.9 + 7.0)) * (1.0 - smoothstep(40.0, 90.0, distance(cameraPosition, vDubWorldPos)));
         diffuseColor.rgb *= 1.0 - dubOil * 0.18;
         float dubPuddle = smoothstep(0.44, 0.62, dubFbm2(vDubWorldPos.xz * 0.11 + vec2(3.1, 7.4))) * uDubWetness;
         diffuseColor.rgb *= mix(1.0, 0.72, max(uDubWetness * 0.42, dubPuddle));`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubPR = smoothstep(0.44, 0.62, dubFbm2(vDubWorldPos.xz * 0.11 + vec2(3.1, 7.4))) * uDubWetness;
         float dubBaseR = clamp(roughnessFactor, 0.45, 0.94);
         roughnessFactor = mix(mix(dubBaseR, dubBaseR * 0.40, uDubWetness), 0.045, dubPR);`
      ).replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         if (uDubWetness > 0.12 && vDubWorldNormal.y > 0.65) {
           float dubP = smoothstep(0.44, 0.62, dubFbm2(vDubWorldPos.xz * 0.11 + vec2(3.1, 7.4))) * uDubWetness;
           if (dubP > 0.02) {
             vec3 dubV = normalize(cameraPosition - vDubWorldPos);
             float dubFr = pow(1.0 - max(dubV.y, 0.0), 3.0);
             vec2 pCell = floor(vDubWorldPos.xz * 1.4);
             float rPh = fract(uDubTime * 1.3 + dubHash21(pCell));
             vec2 pUv = fract(vDubWorldPos.xz * 1.4) - 0.5;
             float ring = smoothstep(0.06, 0.0, abs(length(pUv) - rPh * 0.42)) * (1.0 - rPh) * step(0.65, uDubWetness);
             vec3 pRef = mix(uDubSkyHorizon, uDubSkyTop, 0.35) * (0.28 + dubFr * 0.72);
             pRef += vec3(1.0, 0.72, 0.36) * uDubNightFactor * 0.18 * (0.5 + 0.5 * sin(vDubWorldPos.x * 0.12 + vDubWorldPos.z * 0.09));
             totalEmissiveRadiance += pRef * dubP * (0.72 + ring * 0.60);
           }
         }`
      );
    } else if (cat === 'footpath') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubFp = dubFbm2(vDubWorldPos.xz * 0.48);
         float dubFp2 = dubVnoise(vDubWorldPos.xz * 2.6);
         diffuseColor.rgb *= mix(0.92, 1.06, dubFp) * (0.95 + dubFp2 * 0.10);
         // Flattened chewing-gum flecks & grime (a very Dublin pavement detail), near camera only
         float dubNear = 1.0 - smoothstep(25.0, 60.0, distance(cameraPosition, vDubWorldPos));
         vec2 dubGc = vDubWorldPos.xz * 5.0;
         vec2 dubGi = floor(dubGc);
         float dubGh = dubHash21(dubGi + 3.7);
         float dubGd = length(fract(dubGc) - 0.5 - (vec2(dubHash21(dubGi), dubHash21(dubGi + 1.3)) - 0.5) * 0.5);
         float dubGum = step(0.93, dubGh) * (1.0 - smoothstep(0.06, 0.11, dubGd)) * dubNear;
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(0.62, 1.25, dubHash21(dubGi + 9.1)), dubGum * 0.7);
         diffuseColor.rgb *= mix(1.0, 0.78, uDubWetness * 0.42);`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubFpBaseR = clamp(roughnessFactor, 0.46, 0.94);
         roughnessFactor = mix(dubFpBaseR, dubFpBaseR * 0.46, uDubWetness);`
      );
    } else if (cat === 'urban_ground') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubUG = dubFbm2(vDubWorldPos.xz * 0.18);
         float dubUGL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float isSatGreen = smoothstep(0.02, 0.14, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
         vec3 neutralStone = vec3(dubUGL * 0.96, dubUGL * 0.97, dubUGL * 0.99);
         neutralStone = mix(neutralStone, vec3(0.22, 0.23, 0.245), 0.36) * (0.90 + dubUG * 0.20);
         diffuseColor.rgb = mix(diffuseColor.rgb * 0.92, neutralStone, isSatGreen * 0.88);
         diffuseColor.rgb *= mix(1.0, 0.78, uDubWetness * 0.35);`
      );
    } else if (cat === 'grass' || cat === 'pitch') {
      const isPitch = cat === 'pitch';
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         {
           // Smooth organic 4-octave Irish meadow turf (ZERO pixelated square cells!)
           float dubDistG = distance(cameraPosition, vDubWorldPos);
           float dubG1 = dubFbm2(vDubWorldPos.xz * 0.028);
           float dubG2 = dubFbm2(vDubWorldPos.xz * 0.13 + vec2(7.3, 2.9));
           float dubG3 = dubFbm2(vDubWorldPos.xz * 0.75 + vec2(19.1, 4.7));
           float dubG4 = dubVnoise(vDubWorldPos.xz * 4.8);
           float dubG5 = dubVnoise(vDubWorldPos.xz * 14.0);
           vec3 dubTurf = mix(vec3(0.048, 0.088, 0.028), vec3(0.104, 0.152, 0.048), dubG1);
           // Organic sun-dappled dry straw / meadow clover variations
           dubTurf = mix(dubTurf, vec3(0.138, 0.142, 0.060), smoothstep(0.54, 0.82, dubG2) * 0.55);
           dubTurf *= mix(0.84, 1.14, dubG3);
           dubTurf *= mix(1.0, 0.86 + dubG4 * 0.24 + (dubG5 - 0.5) * 0.12, 1.0 - smoothstep(26.0, 95.0, dubDistG));
           ${isPitch ? `
           // Crisp mown stripes on sports pitches
           float dubStripe = step(0.5, fract(vDubWorldPos.x / 6.0));
           dubTurf = mix(vec3(0.055, 0.118, 0.038), vec3(0.088, 0.168, 0.054), dubStripe) * (0.92 + dubG4 * 0.12);` : `
           // Subtle organic worn soil & mossy dark shade patches (smooth FBM only - NO grid squares!)
           float dubMud = smoothstep(0.75, 0.90, dubFbm2(vDubWorldPos.xz * 0.068 + vec2(21.0, 11.4)));
           dubTurf = mix(dubTurf, vec3(0.085, 0.070, 0.046), dubMud * 0.54);
           float dubMoss = smoothstep(0.68, 0.86, dubFbm2(vDubWorldPos.xz * 0.22 + vec2(3.7, 29.2)));
           dubTurf = mix(dubTurf, vec3(0.038, 0.074, 0.024), dubMoss * 0.35);
           // Tiny jittered CIRCULAR leaf/daisy specks strictly close to camera (<26m)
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
         // Ashlar block coursing on vertical stone faces (quay walls, castle, plinths)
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
      ).replace('#include <aomap_fragment>', indirectAO(0.55, 9.0));
    }

    // Every remaining category still gets the neutralised (grey-blue, not lavender) sky bounce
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

  mat.customProgramCacheKey = () => `dub24_${cat}`;
  mat.needsUpdate = true;
  return mat;
}
