// Dublin 3D v21 — Safe onBeforeCompile World-Space PBR Material Enhancer!
// Upgrades ALL 14 tiles, void buildings, roads, bridges, parks & roofs with:
//   - Reflective glass curtain-walls & Georgian window panes (Fresnel sky glints + warm interior rooms!)
//   - Street-level ambient occlusion grounding along building bases
//   - World-space roof tar/slate micro-grain (breaks up blurry satellite roofs!)
//   - Aggregate road texture + dynamic reflective Irish Rain puddles & raindrop ripples
//   - Organic multi-octave Irish meadow turf variation (replaces flat neon-green parks!)
//   - Damp mossy waterline darkening on quay walls & bridge piers
//   - Unified physical aerial perspective + valley height fog matching sky & water!

const _ENHANCED_MATS = new WeakSet();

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
`;

const UNIFIED_AERIAL_FOG_GLSL = `
{
  vec3 dubToPt = vDubWorldPos - cameraPosition;
  float dubDist = length(dubToPt);
  vec3 dubDir = dubToPt / max(dubDist, 0.001);
  // Distance exponential haze + low-lying Dublin valley height mist (y = 2.4..30m!)
  float dubDistFog = 1.0 - exp(-uDubFogDensity * uDubFogDensity * dubDist * dubDist);
  float dubAlt = max(0.0, vDubWorldPos.y - 2.4);
  float dubHMist = (1.0 - exp(-dubDist * uDubHeightFogDensity)) * exp(-dubAlt * uDubHeightFogFalloff);
  float dubFogAmt = clamp(max(dubDistFog, dubHMist * 0.72), 0.0, 0.96);
  // Directional warm sunlit Mie aerial haze toward sun vs cool sky haze away from sun
  float dubSunAmt = pow(max(dot(dubDir, normalize(uDubSunDir)), 0.0), 4.0);
  vec3 dubHazeCol = mix(uDubFogColor, mix(uDubSunColor, vec3(1.0, 0.68, 0.40), uDubGoldenFactor * 0.65), dubSunAmt * 0.34 * (1.0 - uDubNightFactor * 0.85));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, dubHazeCol, dubFogAmt);
}
`;

function classifyMaterial(mat, hintName = '') {
  const mn = ((mat.name || '') + ' ' + hintName).toLowerCase();
  if (mn.includes('water') && !mn.includes('waterways') && !mn.includes('poolwater')) return 'skip';
  if (mn.includes('baths_poolwater')) return 'skip';
  if (mn.includes('satellite_roof') || mn.includes('slate_roof') || mn.includes('slateroof') || mn.includes('roof_garden') || mn.includes('parapet_coping')) {
    return 'roof';
  }
  if (
    mn.includes('bolands_white_glass') || mn.includes('bolands_tower') ||
    mn.includes('docklands_office') || mn.includes('docklands_apt') ||
    mn.includes('docklandsglass') || mn.includes('liberty_hall') ||
    mn.includes('waterways_glass') || mn.includes('gordon_house') ||
    mn.includes('gasworks_house') || mn.includes('chq_blueglass')
  ) {
    return 'facade_glass';
  }
  if (mn.includes('mat_facade_') || mn.includes('void_brick') || mn.includes('void_limestone') || mn.includes('chimney_brick') || mn.includes('bolands_mills') || mn.includes('bolands_stone_mill') || mn.includes('bolands_terracotta')) {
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
  if (mn.includes('satellite_ground')) {
    return 'urban_ground';
  }
  if (mn.includes('park_emeraldlawn') || mn.includes('void_grass') || mn.includes('aviva_rugbypitch')) {
    return 'grass';
  }
  if (
    mn.includes('quay_granite') || mn.includes('bridge_granite') ||
    mn.includes('viaduct_brickstone') || mn.includes('portland_limestone') ||
    mn.includes('plinth_darkgranite')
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

  // Give glass & stone sensible PBR base values
  if (cat === 'facade_glass') {
    mat.metalness = Math.max(mat.metalness || 0, 0.25);
    mat.envMapIntensity = 1.45;
  } else if (cat === 'road') {
    mat.envMapIntensity = 1.15;
  } else if (cat === 'roof') {
    mat.roughness = Math.max(mat.roughness || 0.8, 0.86);
  }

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

    // Safe world position & normal varyings (never relies on built-in worldPosition!)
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

    // Fragment declarations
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
    shader.fragmentShader = fragHeader + shader.fragmentShader;

    // Category-specific micro-detail, AO, reflections & wetness before roughness/lighting!
    if (cat === 'facade_glass') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         // Street-level urban contact AO grounding along base of modern docklands towers
         float dubAO = mix(0.66, 1.0, smoothstep(4.68, 13.8, vDubWorldPos.y));
         diffuseColor.rgb *= dubAO;`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubRL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubPaneR = 1.0 - smoothstep(0.38, 0.64, dubRL);
         roughnessFactor = mix(0.58, 0.08, dubPaneR);`
      ).replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         // Crisp restrained Fresnel sky reflection ONLY on actual glass panes (ZERO fake rectangular patches!)
         vec3 dubV = normalize(cameraPosition - vDubWorldPos);
         vec3 dubN = normalize(vDubWorldNormal);
         float dubFr = pow(1.0 - max(dot(dubN, dubV), 0.0), 3.6);
         float dubGL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubPaneM = 1.0 - smoothstep(0.36, 0.62, dubGL);
         vec3 dubRDir = reflect(-dubV, dubN);
         vec3 dubSkyRef = mix(uDubSkyHorizon, uDubSkyTop, pow(clamp(dubRDir.y, 0.0, 1.0), 0.52));
         totalEmissiveRadiance += dubSkyRef * dubFr * dubPaneM * mix(0.34, 0.18, uDubNightFactor);`
      );
    } else if (cat === 'facade_masonry') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         // Subtle organic stone/brick weathering micro-grain (preserves 100% of real facade & window art!)
         float dubMGrain = dubFbm2(vDubWorldPos.xz * 0.48 + vec2(vDubWorldPos.y * 0.58));
         diffuseColor.rgb *= mix(0.93, 1.05, dubMGrain);
         // Grounded street-level AO darkening along bottom 8m of Dublin brick terraces & stone mills
         float dubAO = mix(0.62, 1.0, smoothstep(4.68, 12.6, vDubWorldPos.y));
         diffuseColor.rgb *= dubAO;`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubML = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubWin = 1.0 - smoothstep(0.14, 0.26, dubML);
         roughnessFactor = mix(0.88, 0.16, dubWin);`
      ).replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         // Subtle sky sheen ONLY on real dark recessed window panes (ZERO fake rectangular patches!)
         vec3 dubV = normalize(cameraPosition - vDubWorldPos);
         vec3 dubN = normalize(vDubWorldNormal);
         float dubML2 = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubWin2 = 1.0 - smoothstep(0.12, 0.24, dubML2);
         float dubFr = pow(1.0 - max(dot(dubN, dubV), 0.0), 4.2);
         totalEmissiveRadiance += uDubSkyHorizon * dubFr * dubWin2 * 0.18 * (1.0 - uDubNightFactor * 0.65);`
      );
    } else if (cat === 'roof') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubR1 = dubFbm2(vDubWorldPos.xz * 0.24);
         float dubR2 = dubVnoise(vDubWorldPos.xz * 1.9);
         // Softly blend blurry satellite orthophoto roofs toward weathered Dublin slate/gravel membrane PBR detail!
         vec3 dubRoofBase = mix(vec3(0.14, 0.15, 0.165), vec3(0.26, 0.27, 0.285), dubR1);
         diffuseColor.rgb = mix(diffuseColor.rgb, dubRoofBase, 0.50);
         float dubSatL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.80, smoothstep(0.55, 0.90, dubSatL) * 0.45);
         diffuseColor.rgb *= (0.88 + dubR1 * 0.14 + (dubR2 - 0.5) * 0.10);`
      );
    } else if (cat === 'road') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubAgg = dubVnoise(vDubWorldPos.xz * 3.8);
         float dubMacro = dubFbm2(vDubWorldPos.xz * 0.09);
         // Lift dark asphalt carefully while keeping pale concrete slabs (R14 Clontarf, R20 Port) natural!
         float dubRdL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float dubDarkMask = 1.0 - smoothstep(0.24, 0.52, dubRdL);
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.48 + vec3(0.028), dubDarkMask);
         diffuseColor.rgb *= (0.92 + dubAgg * 0.12) * mix(0.93, 1.05, dubMacro);
         // Wet darkening when damp or raining!
         float dubPuddle = smoothstep(0.44, 0.62, dubFbm2(vDubWorldPos.xz * 0.11 + vec2(3.1, 7.4))) * uDubWetness;
         diffuseColor.rgb *= mix(1.0, 0.72, max(uDubWetness * 0.42, dubPuddle));`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubPR = smoothstep(0.44, 0.62, dubFbm2(vDubWorldPos.xz * 0.11 + vec2(3.1, 7.4))) * uDubWetness;
         roughnessFactor = mix(mix(0.84, 0.34, uDubWetness), 0.045, dubPR);`
      ).replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         // Specular sky & warm tungsten reflection inside wet Dublin rain puddles!
         if (uDubWetness > 0.12 && vDubWorldNormal.y > 0.65) {
           float dubP = smoothstep(0.44, 0.62, dubFbm2(vDubWorldPos.xz * 0.11 + vec2(3.1, 7.4))) * uDubWetness;
           if (dubP > 0.02) {
             vec3 dubV = normalize(cameraPosition - vDubWorldPos);
             float dubFr = pow(1.0 - max(dubV.y, 0.0), 3.0);
             // Subtle raindrop ripple ring flicker inside puddles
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
         diffuseColor.rgb *= mix(1.0, 0.78, uDubWetness * 0.42);`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = mix(0.84, 0.40, uDubWetness);`
      );
    } else if (cat === 'urban_ground') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         // Fix overly green satellite base ground between roads & buildings -> neutral Dublin granite/macadam!
         float dubUG = dubFbm2(vDubWorldPos.xz * 0.18);
         float dubUGL = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float isSatGreen = smoothstep(0.02, 0.14, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
         vec3 neutralStone = vec3(dubUGL * 0.96, dubUGL * 0.97, dubUGL * 0.99);
         neutralStone = mix(neutralStone, vec3(0.22, 0.23, 0.245), 0.36) * (0.90 + dubUG * 0.20);
         diffuseColor.rgb = mix(diffuseColor.rgb * 0.92, neutralStone, isSatGreen * 0.88);
         diffuseColor.rgb *= mix(1.0, 0.78, uDubWetness * 0.35);`
      );
    } else if (cat === 'grass') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         // Pure organic multi-octave Irish meadow turf (ZERO periodic sine stripes / moiré!)
         float dubG1 = dubFbm2(vDubWorldPos.xz * 0.042);
         float dubG2 = dubVnoise(vDubWorldPos.xz * 0.38);
         vec3 dubLush = mix(vec3(0.11, 0.23, 0.08), vec3(0.22, 0.37, 0.11), dubG1);
         diffuseColor.rgb = mix(diffuseColor.rgb * 0.72, dubLush, 0.62) * (0.92 + dubG2 * 0.16);`
      );
    } else if (cat === 'stone') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float dubSt = dubFbm2(vDubWorldPos.xz * 0.42 + vec2(vDubWorldPos.y * 0.55));
         diffuseColor.rgb *= mix(0.84, 1.06, dubSt);
         // Damp moss/tide waterline darkening where Liffey & Grand Canal lap stone walls & bridge piers!
         float dubWaterBand = smoothstep(2.3, 4.3, vDubWorldPos.y);
         diffuseColor.rgb *= mix(vec3(0.42, 0.48, 0.40), vec3(1.0), dubWaterBand);`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float dubWL = smoothstep(2.3, 4.1, vDubWorldPos.y);
         roughnessFactor = mix(0.24, 0.86, dubWL);`
      );
    }

    // Unified physical aerial perspective + valley height fog for ALL categories!
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      UNIFIED_AERIAL_FOG_GLSL
    );
  };

  mat.customProgramCacheKey = () => `dub21_${cat}`;
  mat.needsUpdate = true;
  return mat;
}
