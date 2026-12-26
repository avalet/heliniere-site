// Dublin 3D v24 — GPU Grass Blades for Dublin's parks (St Stephen's Green, Merrion Sq, Fairview...)
// - One InstancedBufferGeometry: each instance is a tapered 5-vertex blade
// - Blades live on a toroidally wrapped tile that follows the player, so every blade keeps a FIXED
//   world position while it is in range (zero swimming) and silently wraps to the far side when not
// - Masked on the GPU by the hidden semantic map (class 5 = park) -> never on roads/pavements/water
// - Wind sway, per-blade tint, distance fade; Lambert-lit so it receives sun shadows & scene fog
import * as THREE from 'three';

const PARK_CLASS = 5;

export class DublinGrassField {
  constructor(scene, semanticMap, groundY = 4.68, lowEnd = false) {
    this.scene = scene;
    this.ready = false;
    if (!semanticMap || !semanticMap.ready || !semanticMap.data) return;

    this.radius = lowEnd ? 13.0 : 19.0;
    const count = lowEnd ? 16000 : 42000;
    const tile = this.radius * 2.0;

    // Half-resolution park mask (keeps texture < 4096px for mobile GPUs). Eroded: a low-res texel is
    // park only if EVERY source pixel in its +-1px neighbourhood is park -> keeps blades off park
    // footpaths, kerbs and railings (paths are drawn as non-park lines in the semantic map)
    const sw = semanticMap.w, sh = semanticMap.h;
    const mw = Math.ceil(sw / 2), mh = Math.ceil(sh / 2);
    const mask = new Uint8Array(mw * mh);
    const src = semanticMap.data;
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        let all = 1;
        for (let dy = -1; dy <= 2 && all; dy++) {
          const sy = y * 2 + dy;
          if (sy < 0 || sy >= sh) { all = 0; break; }
          for (let dx = -1; dx <= 2; dx++) {
            const sx = x * 2 + dx;
            if (sx < 0 || sx >= sw || src[sy * sw + sx] !== PARK_CLASS) { all = 0; break; }
          }
        }
        mask[y * mw + x] = all ? 255 : 0;
      }
    }
    const maskTex = new THREE.DataTexture(mask, mw, mh, THREE.RedFormat, THREE.UnsignedByteType);
    maskTex.minFilter = THREE.LinearFilter;
    maskTex.magFilter = THREE.LinearFilter;
    maskTex.generateMipmaps = false;
    maskTex.flipY = false;
    maskTex.needsUpdate = true;
    this.maskTex = maskTex;

    // Base blade: 5 verts, y in [0,1] along the blade, x in [-1,1] across
    const base = new THREE.InstancedBufferGeometry();
    const pos = new Float32Array([
      -1, 0, 0, 1, 0, 0,
      -0.62, 0.5, 0, 0.62, 0.5, 0,
      0, 1, 0,
    ]);
    const col = new Float32Array([
      0.034, 0.054, 0.020, 0.034, 0.054, 0.020,
      0.075, 0.108, 0.036, 0.075, 0.108, 0.036,
      0.150, 0.178, 0.070,
    ]);
    base.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    base.setAttribute('color', new THREE.BufferAttribute(col, 3));
    base.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(15).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
    base.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);

    const blade = new Float32Array(count * 4);
    let seed = 1337;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < count; i++) {
      blade[i * 4] = (rnd() - 0.5) * tile;
      blade[i * 4 + 1] = (rnd() - 0.5) * tile;
      blade[i * 4 + 2] = rnd();
      blade[i * 4 + 3] = rnd();
    }
    base.setAttribute('aBlade', new THREE.InstancedBufferAttribute(blade, 4));
    base.instanceCount = count;
    base.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);

    this.uniforms = {
      uGrassFocus: { value: new THREE.Vector3() },
      uGrassTile: { value: tile },
      uGrassR: { value: this.radius },
      uGrassGroundY: { value: groundY + 0.015 },
      uGrassTime: { value: 0 },
      uGrassMask: { value: maskTex },
      uGrassMaskMin: { value: new THREE.Vector2(semanticMap.xMin, semanticMap.zMin) },
      uGrassMaskSize: { value: new THREE.Vector2(sw * semanticMap.res, sh * semanticMap.res) },
    };

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = `
        attribute vec4 aBlade;
        uniform vec3 uGrassFocus;
        uniform float uGrassTile;
        uniform float uGrassR;
        uniform float uGrassGroundY;
        uniform float uGrassTime;
        uniform sampler2D uGrassMask;
        uniform vec2 uGrassMaskMin;
        uniform vec2 uGrassMaskSize;
        varying float vGrassFade;
      ` + shader.vertexShader
        .replace('#include <beginnormal_vertex>', `
          vec2 gWxz = aBlade.xy + floor((uGrassFocus.xz - aBlade.xy) / uGrassTile + 0.5) * uGrassTile;
          float gAng = aBlade.w * 6.2831853;
          vec2 gDir = vec2(cos(gAng), sin(gAng));
          // Mostly sky-facing normals so blades shade like the lawn they sit on
          vec3 objectNormal = normalize(vec3(-gDir.y * 0.45, 1.0, gDir.x * 0.45));
          #ifdef USE_TANGENT
            vec3 objectTangent = vec3(1.0, 0.0, 0.0);
          #endif
        `)
        .replace('#include <begin_vertex>', `
          vec2 gUv = (gWxz - uGrassMaskMin) / uGrassMaskSize;
          float gPark = texture2D(uGrassMask, gUv).r;
          float gDist = length(gWxz - uGrassFocus.xz);
          float gFade = 1.0 - smoothstep(uGrassR * 0.62, uGrassR * 0.98, gDist);
          // Clumpy winter growth: taller tufts in patches, short mown turf elsewhere
          float gClump = fract(sin(dot(floor(gWxz * 0.7), vec2(12.9898, 78.233))) * 43758.5453);
          float gH = mix(0.16, 0.42, aBlade.z) * mix(0.75, 1.35, gClump);
          gH *= smoothstep(0.45, 0.85, gPark) * gFade;
          vGrassFade = gFade;
          float gT = position.y;
          float gW = mix(0.022, 0.040, aBlade.w) * (gH > 0.0 ? 1.0 : 0.0);
          float gWind = sin(uGrassTime * 1.9 + gWxz.x * 0.33 + gWxz.y * 0.21) * 0.5
                      + sin(uGrassTime * 3.7 + gWxz.x * 1.10) * 0.18;
          float gBend = (0.22 + aBlade.z * 0.25 + gWind * 0.22) * gT * gT * gH;
          vec3 transformed = vec3(gWxz.x, uGrassGroundY, gWxz.y);
          transformed.xz += vec2(-gDir.y, gDir.x) * position.x * gW;
          transformed.y += gT * gH;
          transformed.xz += normalize(vec2(0.8, 0.35) + gDir * 0.6) * gBend;
        `)
        .replace('#include <color_vertex>', `#include <color_vertex>
          vColor *= mix(0.72, 1.22, aBlade.z) * mix(vec3(1.0), vec3(1.25, 1.05, 0.70), step(0.93, aBlade.w));
        `);
      shader.fragmentShader = `varying float vGrassFade;\n` + shader.fragmentShader;
    };
    mat.customProgramCacheKey = () => 'dub24_grass';

    this.mesh = new THREE.Mesh(base, mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.mesh.renderOrder = 1;
    scene.add(this.mesh);
    this.ready = true;
  }

  update(elapsed, focus, camY) {
    if (!this.ready) return;
    this.uniforms.uGrassTime.value = elapsed;
    this.uniforms.uGrassFocus.value.set(focus.x, 0, focus.z);
    // Blades are only resolvable from street / low-flight altitude
    this.mesh.visible = camY < 85.0;
  }
}
