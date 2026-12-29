/* Domaine — Atmospheric GLSL Sky Dome, Dynamic PMREM Reflections, Clouds, Rolling Hills & Animated Water */
import * as THREE from "three";
import { getWaterBumpTexture } from "./textures.js?v=14";

export const SEASON_LIST = ["spring", "summer", "autumn", "winter"];
export const WEATHER_LIST = ["none", "rain", "snow", "drought"];
export const LIGHT_LIST = ["dawn", "midday", "goldenHour", "night"];

export function getAllowedWeathers(season) {
  if (season === "winter") return ["none", "rain", "snow"];
  if (season === "summer") return ["none", "rain", "drought"];
  return ["none", "rain"];
}

export const SEASON_LABELS = { spring: "Printemps", summer: "Été", autumn: "Automne", winter: "Hiver" };
export const WEATHER_LABELS = { none: "Clair", rain: "Pluie", snow: "Neige", drought: "Sécheresse" };
export const LIGHT_LABELS = { dawn: "Aube", midday: "Zénith", goldenHour: "Dorée", night: "Nuit" };

const LIGHT_CONFIG = {
  dawn: {
    zenith: "#5a74a3", mid: "#c79aa8", horizon: "#f7d4b8",
    fog: "#ebd0c2", fogDensity: 0.0044,
    sunColor: "#ffd4b0", sunDisc: "#fff0d8", sunInt: 1.95, sunPos: [-65, 22, 52],
    hemiSky: "#c8d0e8", hemiGround: "#6f6454", hemiInt: 0.9, exposure: 1.04,
    cloudColor: "#ffe9df", stars: 0.12, hillTint: "#5a7552",
  },
  midday: {
    zenith: "#4689cc", mid: "#8cc0ec", horizon: "#dcecf7",
    fog: "#d4e6f2", fogDensity: 0.0028,
    sunColor: "#fff8e8", sunDisc: "#ffffff", sunInt: 2.4, sunPos: [42, 82, 40],
    hemiSky: "#dceeff", hemiGround: "#7b8a5f", hemiInt: 0.96, exposure: 1.05,
    cloudColor: "#ffffff", stars: 0.0, hillTint: "#587d48",
  },
  goldenHour: {
    zenith: "#436799", mid: "#c7a189", horizon: "#f7ce9c",
    fog: "#edd0ad", fogDensity: 0.0038,
    sunColor: "#ffc982", sunDisc: "#fff1d4", sunInt: 2.55, sunPos: [72, 28, 36],
    hemiSky: "#d9e4f5", hemiGround: "#8d7858", hemiInt: 1.06, exposure: 1.08,
    cloudColor: "#ffecd2", stars: 0.04, hillTint: "#627a48",
  },
  night: {
    zenith: "#0c172a", mid: "#1a2d4b", horizon: "#2c4566",
    fog: "#1d304c", fogDensity: 0.0042,
    sunColor: "#b8d0f5", sunDisc: "#edf4ff", sunInt: 1.2, sunPos: [-48, 52, 34],
    hemiSky: "#4d6fa6", hemiGround: "#2e3c34", hemiInt: 0.98, exposure: 1.2,
    cloudColor: "#506785", stars: 1.0, hillTint: "#203329",
  },
};

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunDisc;
  uniform float uStars;
  uniform float uTime;
  varying vec3 vWorldPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, 0.0, 1.0);

    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
    col = mix(col, uZenith, smoothstep(0.22, 0.85, h));

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunDisc * pow(sunDot, 12.0) * 0.28;
    col += uSunDisc * smoothstep(0.9965, 0.999, sunDot) * 0.95;

    if (uStars > 0.01 && h > 0.08) {
      vec3 g = dir * 135.0;
      vec3 cell = floor(g);
      vec3 f = fract(g) - 0.5;
      float s = hash(cell);
      if (s > 0.990) {
        float d = length(f);
        float star = smoothstep(0.28, 0.03, d);
        float tw = 0.68 + 0.32 * sin(uTime * 2.2 + s * 95.0);
        col += vec3(0.94, 0.96, 1.0) * star * tw * uStars * smoothstep(0.08, 0.36, h);
      }
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class DomaineEnvironment {
  constructor(scene, renderer, terrain = null) {
    this.scene = scene;
    this.renderer = renderer;
    this.terrain = terrain;
    this.season = "spring";
    this.weather = "none";
    this.lighting = "goldenHour";

    // Dynamic PMREM generator for realistic sky reflections on water, glass, slate, gold & cars
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
    this._envScene = new THREE.Scene();
    this._envSkyMat = new THREE.ShaderMaterial({
      uniforms: {
        uZenith: { value: new THREE.Color("#41608e") },
        uMid: { value: new THREE.Color("#b99280") },
        uHorizon: { value: new THREE.Color("#f5c58e") },
        uSunDir: { value: new THREE.Vector3(72, 24, 34).normalize() },
        uSunDisc: { value: new THREE.Color("#ffefd0") },
        uStars: { value: 0.0 },
        uTime: { value: 0 },
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
    });
    this._envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), this._envSkyMat));
    const groundBounce = new THREE.Mesh(
      new THREE.CircleGeometry(18, 16),
      new THREE.MeshBasicMaterial({ color: "#4e6438" })
    );
    groundBounce.rotation.x = -Math.PI / 2;
    groundBounce.position.y = -4;
    this._envScene.add(groundBounce);
    this._envTarget = null;

    // Shared animated water bump texture
    this.waterBump = getWaterBumpTexture();

    // Main Atmospheric GLSL Sky Dome
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uZenith: { value: new THREE.Color("#41608e") },
        uMid: { value: new THREE.Color("#b99280") },
        uHorizon: { value: new THREE.Color("#f5c58e") },
        uSunDir: { value: new THREE.Vector3(72, 24, 34).normalize() },
        uSunDisc: { value: new THREE.Color("#ffefd0") },
        uStars: { value: 0.05 },
        uTime: { value: 0 },
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 20), this.skyMat);
    scene.add(this.skyDome);

    // Drifting Stylized Clouds (extended terrain hills, cliffs, mountains & wildlife live in DomaineTerrain)
    this.cloudsGroup = this._buildClouds();
    scene.add(this.cloudsGroup);

    // Lights
    this.hemi = new THREE.HemisphereLight("#cad8eb", "#7c674a", 0.88);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight("#ffc275", 2.65);
    this.sun.position.set(72, 24, 34);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 5;
    this.sun.shadow.camera.far = 220;
    const d = 58;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    scene.add(this.sun);

    this.fill = new THREE.DirectionalLight("#c9ddf7", 0.68);
    this.fill.position.set(-40, 32, -32);
    scene.add(this.fill);

    // Rain / Snow Particle System
    this.particleCount = 1800;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(this.particleCount * 3);
    for (let i = 0; i < this.particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 110;
      pos[i * 3 + 1] = Math.random() * 46;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 110;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.PointsMaterial({ color: "#d4e6f5", size: 0.24, transparent: true, opacity: 0.65 });
    this.snowMat = new THREE.PointsMaterial({ color: "#ffffff", size: 0.42, transparent: true, opacity: 0.88 });
    this.particles = new THREE.Points(geo, this.rainMat);
    this.particles.visible = false;
    scene.add(this.particles);

    this.apply();
  }

  _updateEnvMap(zCol, mCol, hCol, sunDir, sunDisc) {
    try {
      this._envSkyMat.uniforms.uZenith.value.copy(zCol);
      this._envSkyMat.uniforms.uMid.value.copy(mCol);
      this._envSkyMat.uniforms.uHorizon.value.copy(hCol);
      this._envSkyMat.uniforms.uSunDir.value.copy(sunDir);
      this._envSkyMat.uniforms.uSunDisc.value.copy(sunDisc);
      const next = this.pmrem.fromScene(this._envScene, 0.04);
      if (this._envTarget) this._envTarget.dispose();
      this._envTarget = next;
      this.scene.environment = next.texture;
    } catch {
      // Safe fallback if PMREM unavailable on minimal WebGL context
    }
  }

  setTerrain(terrain) {
    this.terrain = terrain;
    if (terrain) {
      this.setPlotSize(terrain.plotSizeId);
      terrain.setSeasonWeather(this.season, this.weather, this.lighting);
    }
  }

  setPlotSize(plotSizeId = "classic") {
    const d = plotSizeId === "royal" ? 132 : (plotSizeId === "grand" ? 96 : 64);
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.camera.far = plotSizeId === "royal" ? 360 : 250;
    this.sun.shadow.camera.updateProjectionMatrix();
    const mult = plotSizeId === "royal" ? 1.8 : (plotSizeId === "grand" ? 1.4 : 1.0);
    for (const c of this._cloudData) c.radius = c.baseRadius * mult;
  }

  _buildClouds() {
    const grp = new THREE.Group();
    this.cloudMat = new THREE.MeshBasicMaterial({ color: "#ffe7c7", transparent: true, opacity: 0.76, fog: false });
    this._cloudData = [];
    for (let i = 0; i < 18; i++) {
      const cg = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const s = 6 + (p === 1 ? 4 : 0) + (i % 4) * 1.2;
        const m = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), this.cloudMat);
        m.scale.set(1.6, 0.45, 0.9);
        m.position.set((p - 1) * 7.5, (p === 1 ? 1.8 : 0), (p % 2) * 1.8);
        cg.add(m);
      }
      const ang = (i / 18) * Math.PI * 2;
      const baseRadius = 128 + (i % 3) * 28;
      const y = 52 + (i % 4) * 12;
      cg.position.set(Math.cos(ang) * baseRadius, y, Math.sin(ang) * baseRadius);
      cg.lookAt(0, y, 0);
      grp.add(cg);
      this._cloudData.push({ mesh: cg, ang, radius: baseRadius, baseRadius, y, speed: 0.008 + (i % 5) * 0.0025 });
    }
    return grp;
  }

  setState({ season, weather, lighting }, placedRoot) {
    if (season) this.season = season;
    if (weather) this.weather = weather;
    if (lighting) this.lighting = lighting;
    // Enforce seasonal weather rules (snow ONLY in winter, drought ONLY in summer)
    const allowed = getAllowedWeathers(this.season);
    if (!allowed.includes(this.weather)) {
      this.weather = "none";
    }
    this.apply(placedRoot);
  }

  apply(placedRoot = null) {
    const cfg = LIGHT_CONFIG[this.lighting] || LIGHT_CONFIG.goldenHour;
    const overcast = this.weather === "rain" || this.weather === "snow";

    const zCol = new THREE.Color(cfg.zenith);
    const mCol = new THREE.Color(cfg.mid);
    const hCol = new THREE.Color(cfg.horizon);
    const fogCol = new THREE.Color(cfg.fog);
    const cCol = new THREE.Color(cfg.cloudColor);

    if (overcast && this.lighting !== "night") {
      const ov = new THREE.Color(this.weather === "snow" ? "#cfd9e3" : "#7d8d9b");
      zCol.lerp(ov, 0.65);
      mCol.lerp(ov, 0.62);
      hCol.lerp(ov, 0.55);
      fogCol.lerp(ov, 0.62);
      cCol.lerp(ov, 0.7);
    }

    const sunDir = new THREE.Vector3(...cfg.sunPos).normalize();
    const sunDisc = new THREE.Color(cfg.sunDisc);

    this.skyMat.uniforms.uZenith.value.copy(zCol);
    this.skyMat.uniforms.uMid.value.copy(mCol);
    this.skyMat.uniforms.uHorizon.value.copy(hCol);
    this.skyMat.uniforms.uSunDir.value.copy(sunDir);
    this.skyMat.uniforms.uSunDisc.value.copy(sunDisc);
    this.skyMat.uniforms.uStars.value = overcast ? 0.0 : cfg.stars;

    // Update dynamic IBL sky cubemap for real reflections!
    this._updateEnvMap(zCol, mCol, hCol, sunDir, sunDisc);

    this.scene.background = fogCol;
    this.scene.fog = new THREE.FogExp2(fogCol, cfg.fogDensity * (overcast ? 1.45 : 0.78));

    this.cloudMat.color.copy(cCol);
    this.cloudMat.opacity = this.lighting === "night" ? 0.35 : (overcast ? 0.88 : 0.76);

    this.sun.color.set(cfg.sunColor);
    this.sun.intensity = cfg.sunInt * (overcast ? 0.52 : 1.0);
    this.sun.position.set(...cfg.sunPos);

    this.hemi.color.set(cfg.hemiSky);
    this.hemi.groundColor.set(cfg.hemiGround);
    this.hemi.intensity = cfg.hemiInt * (overcast ? 1.15 : 1.0);
    this.renderer.toneMappingExposure = cfg.exposure;

    if (this.terrain) {
      this.terrain.setSeasonWeather(this.season, this.weather, this.lighting);
    }

    if (this.weather === "rain") {
      this.particles.material = this.rainMat;
      this.particles.visible = true;
    } else if (this.weather === "snow") {
      this.particles.material = this.snowMat;
      this.particles.visible = true;
    } else {
      this.particles.visible = false;
    }

    if (placedRoot) this.applyToObjects(placedRoot);
  }

  applyToObjects(root) {
    if (!root) return;
    const isNight = this.lighting === "night";
    const isTwilight = this.lighting === "goldenHour" || this.lighting === "dawn";
    const isRain = this.weather === "rain";
    const isSnow = this.weather === "snow";
    const isWinter = this.season === "winter";
    const isAutumn = this.season === "autumn";
    const isDrought = this.weather === "drought";

    const snowTint = new THREE.Color("#e8eef5");
    const frostTint = new THREE.Color("#eef4f8");
    const iceTint = new THREE.Color("#cce0ea");
    const autumnFlowerTint = new THREE.Color("#b07a52");
    const droughtFlowerTint = new THREE.Color("#c8b48a");
    const droughtLeafTint = new THREE.Color("#b59c56");
    const winterTwigTint = new THREE.Color("#7d6b58");

    root.traverse((obj) => {
      const ud = obj.userData || {};

      // 1. Seasonal / weather overlay geometry (Snow_Cap & Autumn_Leaves)
      if (ud.isSnowOnly) {
        obj.visible = isSnow;
        return;
      }
      if (ud.isAutumnOnly) {
        obj.visible = isAutumn && !isSnow;
        return;
      }

      // 2. Fountain water jets (freeze/pause in snowy winter)
      if (ud.fountainJet) {
        obj.visible = !(isWinter && isSnow);
        return;
      }

      // 3. Foliage (deciduous trees hide leaves in winter to expose real bare branches!)
      if (ud.isFoliage && obj.material?.color) {
        const { leafColor, autumnColor, evergreen, bloomColor, hideInWinter } = ud;
        if (hideInWinter && isWinter) {
          obj.visible = false;
          return;
        }
        obj.visible = true;
        let col = leafColor ? leafColor.clone() : obj.material.color.clone();
        if (this.season === "spring" && bloomColor) {
          col.lerp(bloomColor, 0.72);
        } else if (isAutumn && !evergreen && autumnColor) {
          col = autumnColor.clone();
        } else if (isWinter && !evergreen) {
          col.lerp(winterTwigTint, 0.72);
        }
        if (isDrought && !evergreen) col.lerp(droughtLeafTint, 0.48);
        if (isSnow) col.lerp(snowTint, evergreen ? 0.45 : 0.62);
        obj.material.color.copy(col);

        if (ud.baseScale && !hideInWinter) {
          const s = (isWinter && !evergreen) ? 0.76 : 1.0;
          obj.scale.copy(ud.baseScale).multiplyScalar(s);
        }
      }

      // 4. Deciduous flower blooms (hide in winter, warm in autumn, mute in drought)
      if (ud.isFlower && obj.material?.color) {
        if (!ud.baseColor) ud.baseColor = obj.material.color.clone();
        obj.visible = !isWinter;
        if (!isWinter) {
          const col = ud.baseColor.clone();
          if (isAutumn) col.lerp(autumnFlowerTint, 0.35);
          if (isDrought) col.lerp(droughtFlowerTint, 0.30);
          if (isSnow) col.lerp(snowTint, 0.50);
          obj.material.color.copy(col);
        }
      }

      // 5. Roofs & canopies (check both obj.userData & material.userData; never clobber tinted baseColor!)
      if ((ud.isRoof || obj.material?.userData?.isRoof) && obj.material?.color) {
        if (!ud.baseColor) ud.baseColor = (obj.material.userData?.baseColor ? obj.material.userData.baseColor.clone() : obj.material.color.clone());
        if (ud.baseRoughness === undefined) ud.baseRoughness = obj.material.userData?.baseRoughness ?? obj.material.roughness ?? 0.62;
        const col = ud.baseColor.clone();
        if (isSnow) {
          col.lerp(snowTint, 0.62);
          obj.material.roughness = 0.85;
          obj.material.envMapIntensity = 0.85;
          if (obj.material.map && obj.material.emissive !== undefined) {
            obj.material.emissive.set("#cfdbe6");
            obj.material.emissiveIntensity = 0.20;
          }
        } else if (isRain) {
          col.multiplyScalar(0.82);
          obj.material.roughness = 0.18;
          obj.material.envMapIntensity = 1.55;
          if (obj.material.emissive !== undefined) {
            obj.material.emissive.set("#000000");
            obj.material.emissiveIntensity = 0;
          }
        } else {
          obj.material.roughness = ud.baseRoughness;
          obj.material.envMapIntensity = 0.85;
          if (obj.material.emissive !== undefined) {
            obj.material.emissive.set("#000000");
            obj.material.emissiveIntensity = 0;
          }
        }
        obj.material.color.copy(col);
      }

      // 6. Stone & masonry surfaces (wet sheen in rain, subtle frost in snow, dry matte in drought)
      if ((ud.isStone || obj.material?.userData?.isStone) && obj.material?.color) {
        if (!ud.baseColor) ud.baseColor = (obj.material.userData?.baseColor ? obj.material.userData.baseColor.clone() : obj.material.color.clone());
        if (ud.baseRoughness === undefined) ud.baseRoughness = obj.material.userData?.baseRoughness ?? obj.material.roughness ?? 0.80;
        const col = ud.baseColor.clone();
        if (isRain) {
          col.multiplyScalar(0.85);
          obj.material.roughness = 0.28;
        } else if (isSnow) {
          col.lerp(frostTint, 0.16);
          obj.material.roughness = ud.baseRoughness;
        } else if (isDrought) {
          obj.material.roughness = Math.min(1.0, ud.baseRoughness + 0.08);
        } else {
          obj.material.roughness = ud.baseRoughness;
        }
        obj.material.color.copy(col);
      }

      // 7. Wood & bark surfaces
      if (ud.isWood && obj.material?.color) {
        if (!ud.baseColor) ud.baseColor = obj.material.color.clone();
        if (ud.baseRoughness === undefined) ud.baseRoughness = obj.material.roughness ?? 0.82;
        const col = ud.baseColor.clone();
        if (isRain) {
          col.multiplyScalar(0.82);
          obj.material.roughness = 0.34;
        } else if (isSnow) {
          col.lerp(frostTint, 0.12);
          obj.material.roughness = ud.baseRoughness;
        } else {
          obj.material.roughness = ud.baseRoughness;
        }
        obj.material.color.copy(col);
      }

      // 8. Water surfaces (icy slate in snowy winter, deep reflections in rain)
      if (ud.isWater && obj.material?.color) {
        if (!ud.baseColor) ud.baseColor = obj.material.color.clone();
        if (ud.baseRoughness === undefined) ud.baseRoughness = obj.material.roughness ?? 0.08;
        const col = ud.baseColor.clone();
        if (isWinter && isSnow) {
          col.lerp(iceTint, 0.58);
          obj.material.roughness = 0.18;
        } else if (isRain) {
          col.multiplyScalar(0.86);
          obj.material.roughness = 0.05;
        } else {
          obj.material.roughness = ud.baseRoughness;
        }
        obj.material.color.copy(col);
      }

      // 9. Windows, interior night glow, pool underwater lighting, lanterns & firepits!
      if (ud.isWindow && obj.material?.emissive !== undefined) {
        if (isNight) {
          obj.material.emissive.set("#f7bc5c");
          obj.material.emissiveIntensity = 1.65;
        } else if (isTwilight) {
          obj.material.emissive.set("#f5b864");
          obj.material.emissiveIntensity = 0.22;
        } else {
          obj.material.emissive.set("#000000");
          obj.material.emissiveIntensity = 0;
        }
      }

      if (ud.nightGlow && obj.material) {
        obj.material.opacity = isNight ? 0.45 : (isTwilight ? 0.10 : 0.0);
      }

      if (ud.isWarmInterior && obj.material?.emissive !== undefined) {
        if (isNight) {
          obj.material.emissive.set("#f5c278");
          obj.material.emissiveIntensity = 0.28;
        } else {
          obj.material.emissive.set("#000000");
          obj.material.emissiveIntensity = 0;
        }
      }

      if (ud.isPoolLight && obj.material?.emissive !== undefined) {
        obj.material.emissive.set("#4cdff2");
        if (isNight) {
          obj.material.emissiveIntensity = ud.poolNight ? 1.9 : 0.65;
        } else if (isTwilight) {
          obj.material.emissiveIntensity = ud.poolNight ? 0.65 : 0.18;
        } else {
          obj.material.emissiveIntensity = 0;
        }
      }

      if (ud.isFire && obj.material?.emissive !== undefined) {
        if (isRain) obj.material.emissiveIntensity = 0.45;
        else if (isNight) obj.material.emissiveIntensity = 3.4;
        else if (isTwilight) obj.material.emissiveIntensity = 2.1;
        else obj.material.emissiveIntensity = 1.2;
      }

      if (ud.isLantern && obj.material?.emissiveIntensity !== undefined) {
        obj.material.emissiveIntensity = isNight ? 2.8 : (isTwilight ? 0.9 : 0.15);
      }
      if (ud.isLanternLight && obj.isLight) {
        obj.intensity = isNight ? 20 : (isTwilight ? 5 : 0);
      }
    });
  }

  update(dt) {
    this.skyMat.uniforms.uTime.value += dt;

    // Gentle shimmering animated water ripples across all pools, basins & ponds!
    this.waterBump.offset.x = (this.waterBump.offset.x + dt * 0.032) % 1;
    this.waterBump.offset.y = (this.waterBump.offset.y + dt * 0.024) % 1;

    // Slow peaceful cloud drift
    for (let i = 0; i < this._cloudData.length; i++) {
      const c = this._cloudData[i];
      c.ang += c.speed * dt;
      c.mesh.position.set(Math.cos(c.ang) * c.radius, c.y, Math.sin(c.ang) * c.radius);
      c.mesh.lookAt(0, c.y, 0);
    }

    if (!this.particles.visible) return;
    const attr = this.particles.geometry.getAttribute("position");
    const fallSpeed = this.weather === "rain" ? 32 : 4.2;
    const drift = this.weather === "snow" ? 1.4 : 0.8;
    for (let i = 0; i < this.particleCount; i++) {
      let y = attr.getY(i) - fallSpeed * dt;
      let x = attr.getX(i) + Math.sin(y * 0.3 + i) * drift * dt;
      if (y < 0) y = 46;
      if (x > 55) x = -55;
      attr.setY(i, y);
      attr.setX(i, x);
    }
    attr.needsUpdate = true;
  }
}
