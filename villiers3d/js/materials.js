// AI-Regenerated Seamless PBR Material Enhancer + 4-Channel Semantic Terrain Splatmap Shader
// ZERO raw satellite pixels! Blends:
//   R = pasture_meadow.jpg (lush Mayenne green bocage pasture)
//   G = crop_wheat.jpg     (golden harvested wheat/crop fields)
//   B = gravel_yard.jpg    (pale limestone farmyards & village gravel)
//   A = forest_floor.jpg   (shaded hedgerow & woodland undergrowth)
import * as THREE from 'three';

export async function createTerrainSplatMaterial(maxAniso = 8) {
  const texLoader = new THREE.TextureLoader();
  const loadTex = (url, repeat = true) => new Promise((res, rej) => {
    texLoader.load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      if (repeat) {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
      } else {
        t.wrapS = THREE.ClampToEdgeWrapping;
        t.wrapT = THREE.ClampToEdgeWrapping;
      }
      res(t);
    }, undefined, rej);
  });

  const [splat, past, wheat, gravel, forest] = await Promise.all([
    loadTex('./data/splatmap.png', false),
    loadTex('./assets/textures/terrain/pasture_meadow.jpg', true),
    loadTex('./assets/textures/terrain/crop_wheat.jpg', true),
    loadTex('./assets/textures/terrain/gravel_yard.jpg', true),
    loadTex('./assets/textures/terrain/forest_floor.jpg', true),
  ]);
  splat.colorSpace = THREE.NoColorSpace;
  splat.flipY = true; // matches Blender UVs where v=1 is North (top of image)!

  const mat = new THREE.MeshStandardMaterial({
    name: 'Mat_Villiers_Terrain_Splat',
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.0,
    side: THREE.FrontSide,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSplat = { value: splat };
    shader.uniforms.uPasture = { value: past };
    shader.uniforms.uWheat = { value: wheat };
    shader.uniforms.uGravel = { value: gravel };
    shader.uniforms.uForest = { value: forest };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPosSplat;\nvarying vec2 vCorrUv;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wpS = modelMatrix * vec4(transformed, 1.0);
        vWorldPosSplat = wpS.xyz;
        vCorrUv = uv;
      `);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uSplat;
        uniform sampler2D uPasture;
        uniform sampler2D uWheat;
        uniform sampler2D uGravel;
        uniform sampler2D uForest;
        varying vec3 vWorldPosSplat;
        varying vec2 vCorrUv;
        float spHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float spNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(spHash(i), spHash(i+vec2(1,0)), f.x), mix(spHash(i+vec2(0,1)), spHash(i+vec2(1,1)), f.x), f.y);
        }
      `)
      .replace('#include <map_fragment>', `
        vec2 suv = clamp(vCorrUv, 0.002, 0.998);
        vec4 w = texture2D(uSplat, suv);
        float wSum = max(0.001, w.r + w.g + w.b + w.a);
        w /= wSum;
        vec2 wuv = vWorldPosSplat.xz * 0.055;
        vec2 wuvFar = vWorldPosSplat.xz * 0.014;
        vec3 cPast = mix(texture2D(uPasture, wuv).rgb, texture2D(uPasture, wuvFar).rgb, 0.28);
        vec3 cWheat = mix(texture2D(uWheat, wuv * 0.85).rgb, texture2D(uWheat, wuvFar).rgb, 0.25);
        vec3 cGrav = texture2D(uGravel, wuv * 1.45).rgb;
        vec3 cFor = texture2D(uForest, wuv * 1.1).rgb;
        vec3 blended = cPast * w.r + cWheat * w.g + cGrav * w.b + cFor * w.a;
        // Organic macro tonal breakup so fields never look tiled!
        float macro = 0.88 + 0.24 * spNoise(vWorldPosSplat.xz * 0.018);
        diffuseColor.rgb = blended * macro;
      `);
  };
  mat.customProgramCacheKey = () => 'villiers_terrain_splat_v1';
  return mat;
}

export function tuneBuildingMaterial(mat, maxAniso = 8) {
  if (!mat) return;
  const n = (mat.name || '').toLowerCase();
  for (const k of ['map', 'normalMap', 'roughnessMap']) {
    if (mat[k]) {
      mat[k].anisotropy = maxAniso;
      mat[k].wrapS = THREE.RepeatWrapping;
      mat[k].wrapT = THREE.RepeatWrapping;
    }
  }
  if (n.includes('glass')) {
    mat.roughness = 0.08;
    mat.metalness = 0.35;
    mat.envMapIntensity = 1.4;
  } else if (n.includes('water')) {
    mat.roughness = 0.05;
    mat.metalness = 0.22;
    mat.envMapIntensity = 1.6;
  } else if (n.includes('slate')) {
    mat.roughness = 0.68;
  } else if (n.includes('corrugated') || n.includes('zinc') || n.includes('bronze')) {
    mat.metalness = 0.52;
    mat.roughness = 0.48;
  } else if (n.includes('asphalt') || n.includes('gravel') || n.includes('paving') || n.includes('marking')) {
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = n.includes('marking') ? -3 : (n.includes('asphalt') ? -2 : -1);
    mat.polygonOffsetUnits = -2;
  }
}
