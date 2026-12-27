/* Domaine — Real-Time GPU & Smartphone Smoothness Indicator (v16: calibrated calmly so alerts only fire when really laggy) */
export class DomainePerfMonitor {
  constructor(renderer) {
    this.renderer = renderer;
    this.frameCount = 0;
    this.timeAcc = 0;
    this.fps = 60;
    this.score = 12;
    this.level = "ok"; // "ok" | "warn" | "danger"
    this.lowFpsStreak = 0;
    this.sampleCount = 0;
    this.metrics = { score: 12, level: "ok", fps: 60, triangles: 0, calls: 0, geometries: 0, textures: 0 };
  }

  sample(dt, onSample) {
    this.frameCount++;
    this.timeAcc += dt;
    if (this.timeAcc < 0.65) return null;

    const instFps = Math.max(1, Math.round(this.frameCount / this.timeAcc));
    this.frameCount = 0;
    this.timeAcc = 0;
    this.sampleCount++;

    // Smooth FPS with EMA so single loading/GC hitches never spike warnings
    this.fps = this.sampleCount <= 2 ? instFps : Math.round(this.fps * 0.55 + instFps * 0.45);

    const rInfo = this.renderer.info?.render || { triangles: 0, calls: 0 };
    const mInfo = this.renderer.info?.memory || { geometries: 0, textures: 0 };
    const triangles = rInfo.triangles || 0;
    const calls = rInfo.calls || 0;

    // Realistic mid-range smartphone budgets (modern mobile GPUs handle ~550k tris / ~950 calls cleanly)
    const triRatio = triangles / 550000;
    const callRatio = calls / 950;
    const fpsPenalty = this.fps < 18 ? ((18 - this.fps) / 18) * 0.55 : 0;
    this.score = Math.round(Math.min(150, Math.max(triRatio, callRatio) * 100 + fpsPenalty * 100));

    // Only build streak when FPS drops severely below 14 FPS
    if (this.fps < 14) this.lowFpsStreak++;
    else this.lowFpsStreak = Math.max(0, this.lowFpsStreak - 2);

    const prevLevel = this.level;
    // Danger alert fires ONLY when genuinely struggling (~6.5s under 14 FPS, or extreme overload under 20 FPS)
    if (this.sampleCount >= 4 && ((this.score >= 120 && this.fps < 20) || this.lowFpsStreak >= 10)) {
      this.level = "danger";
    } else if (this.sampleCount >= 3 && (this.score >= 82 || this.fps < 22)) {
      this.level = "warn";
    } else {
      this.level = "ok";
    }

    this.metrics = {
      score: this.score,
      level: this.level,
      fps: this.fps,
      triangles,
      calls,
      geometries: mInfo.geometries || 0,
      textures: mInfo.textures || 0,
      enteredDanger: this.level === "danger" && prevLevel !== "danger",
    };

    onSample?.(this.metrics);
    return this.metrics;
  }
}
