/* Domaine — Dynamic 4-Season, Weather (Rain/Snow/Drought) & Lighting System */
import * as THREE from "three";

export const SEASON_LIST = ["spring", "summer", "autumn", "winter"];
export const WEATHER_LIST = ["none", "rain", "snow", "drought"];
export const LIGHT_LIST = ["dawn", "midday", "goldenHour", "night"];

export const SEASON_LABELS = { spring: "Printemps", summer: "Été", autumn: "Automne", winter: "Hiver" };
export const WEATHER_LABELS = { none: "Clair", rain: "Pluie", snow: "Neige", drought: "Sécheresse" };
export const LIGHT_LABELS = { dawn: "Aube", midday: "Zénith", goldenHour: "Heure dorée", night: "Nuit" };

const LIGHT_CONFIG = {
  dawn: {
    sky: "#e8c8c0", fog: "#e5cfc7", fogDensity: 0.0055,
    sunColor: "#ffd4b0", sunInt: 1.85, sunPos: [-48, 22, 40],
    hemiSky: "#c8d0e8", hemiGround: "#6f6454", hemiInt: 0.85, exposure: 1.02,
  },
  midday: {
    sky: "#a6cbe6", fog: "#cbe0ee", fogDensity: 0.0032,
    sunColor: "#fff8e8", sunInt: 2.35, sunPos: [36, 72, 34],
    hemiSky: "#d8edff", hemiGround: "#7b8a5f", hemiInt: 0.95, exposure: 1.04,
  },
  goldenHour: {
    sky: "#e3b888", fog: "#e0c29c", fogDensity: 0.0044,
    sunColor: "#ffc478", sunInt: 2.55, sunPos: [62, 24, 38],
    hemiSky: "#c9d4e4", hemiGround: "#7c674a", hemiInt: 0.78, exposure: 1.05,
  },
  night: {
    sky: "#142033", fog: "#162336", fogDensity: 0.0055,
    sunColor: "#9ab7e8", sunInt: 0.65, sunPos: [-34, 48, -28],
    hemiSky: "#2c4166", hemiGround: "#1c2420", hemiInt: 0.55, exposure: 1.08,
  },
};

export class DomaineEnvironment {
  constructor(scene, renderer, baseGroundMesh) {
    this.scene = scene;
    this.renderer = renderer;
    this.baseGroundMesh = baseGroundMesh;
    this.season = "spring";
    this.weather = "none";
    this.lighting = "goldenHour";

    // Lights
    this.hemi = new THREE.HemisphereLight("#c9d4e4", "#7c674a", 0.85);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight("#ffc478", 2.4);
    this.sun.position.set(62, 24, 38);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 5;
    this.sun.shadow.camera.far = 200;
    const d = 58;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0005;
    scene.add(this.sun);

    this.fill = new THREE.DirectionalLight("#bcd4f2", 0.45);
    this.fill.position.set(-40, 28, -32);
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

  setState({ season, weather, lighting }, placedRoot) {
    if (season) this.season = season;
    if (weather) this.weather = weather;
    if (lighting) this.lighting = lighting;
    this.apply(placedRoot);
  }

  apply(placedRoot = null) {
    const cfg = LIGHT_CONFIG[this.lighting] || LIGHT_CONFIG.goldenHour;
    const overcast = this.weather === "rain" || this.weather === "snow";

    const skyCol = new THREE.Color(cfg.sky);
    const fogCol = new THREE.Color(cfg.fog);
    if (overcast && this.lighting !== "night") {
      skyCol.lerp(new THREE.Color(this.weather === "snow" ? "#cfd8e0" : "#80909c"), 0.55);
      fogCol.lerp(new THREE.Color(this.weather === "snow" ? "#d5dde5" : "#8594a0"), 0.6);
    }
    this.scene.background = skyCol;
    this.scene.fog = new THREE.FogExp2(fogCol, cfg.fogDensity * (overcast ? 1.65 : 1.0));

    this.sun.color.set(cfg.sunColor);
    this.sun.intensity = cfg.sunInt * (overcast ? 0.52 : 1.0);
    this.sun.position.set(...cfg.sunPos);

    this.hemi.color.set(cfg.hemiSky);
    this.hemi.groundColor.set(cfg.hemiGround);
    this.hemi.intensity = cfg.hemiInt * (overcast ? 1.15 : 1.0);
    this.renderer.toneMappingExposure = cfg.exposure;

    // Ground color response to Season / Snow / Drought
    if (this.baseGroundMesh) {
      let gHex = "#6c9149"; // spring
      if (this.season === "summer") gHex = "#638742";
      else if (this.season === "autumn") gHex = "#788541";
      else if (this.season === "winter") gHex = "#7c8c6e";
      if (this.weather === "drought") gHex = "#b5a05a";
      if (this.weather === "snow") gHex = "#ebf0f5";
      this.baseGroundMesh.material.color.set(gHex);
      this.baseGroundMesh.material.roughness = this.weather === "rain" ? 0.48 : 0.94;
    }

    // Weather particles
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
    const isNight = this.lighting === "night";
    const isRain = this.weather === "rain";
    const isSnow = this.weather === "snow";
    const isDrought = this.weather === "drought";

    root.traverse((obj) => {
      if (obj.userData?.isFoliage && obj.material?.color) {
        const { leafColor, autumnColor, evergreen, bloomColor } = obj.userData;
        let col = leafColor.clone();
        if (this.season === "spring" && bloomColor) {
          col.lerp(bloomColor, 0.72);
        } else if (this.season === "autumn" && !evergreen) {
          col = autumnColor.clone();
        } else if (this.season === "winter" && !evergreen) {
          col.lerp(new THREE.Color("#7d6b58"), 0.75);
        }
        if (isDrought && !evergreen) col.lerp(new THREE.Color("#b59c56"), 0.45);
        if (isSnow) col.lerp(new THREE.Color("#edf2f6"), 0.58);
        obj.material.color.copy(col);

        if (obj.userData.baseScale) {
          const s = (this.season === "winter" && !evergreen) ? 0.76 : 1.0;
          obj.scale.copy(obj.userData.baseScale).multiplyScalar(s);
        }
      }

      if (obj.userData?.isRoof && obj.material) {
        obj.material.roughness = isRain ? 0.2 : (obj.userData.baseRoughness || 0.62);
        obj.material.color.set(isSnow ? "#e8eef3" : (isRain ? "#a8b2ba" : "#ffffff"));
      }

      if (obj.userData?.isWindow && obj.material?.emissive !== undefined) {
        if (isNight) {
          obj.material.emissive.set("#f5b95d");
          obj.material.emissiveIntensity = 1.45;
        } else {
          obj.material.emissive.set("#000000");
          obj.material.emissiveIntensity = 0;
        }
      }

      if (obj.userData?.nightGlow && obj.material) {
        obj.material.opacity = isNight ? 0.5 : 0.0;
      }

      if (obj.userData?.isLantern && obj.material?.emissiveIntensity !== undefined) {
        obj.material.emissiveIntensity = isNight ? 2.5 : 0.15;
      }
      if (obj.userData?.isLanternLight && obj.isLight) {
        obj.intensity = isNight ? 18 : 0;
      }
    });
  }

  update(dt) {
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
