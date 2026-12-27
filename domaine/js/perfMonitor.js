/* Domaine — Real-Time GPU & Regular-Smartphone Smoothness Indicator (v14) */
export class DomainePerfMonitor {
  constructor(renderer) {
    this.renderer = renderer;
    this.frameCount = 0;
    this.timeAcc = 0;
    this.fps = 60;
    this.score = 18;
    this.level = "ok"; // "ok" | "warn" | "danger"
    this.lowFpsStreak = 0;
    this.metrics = { score: 18, level: "ok", fps: 60, triangles: 0, calls: 0, geometries: 0, textures: 0 };
  }

  sample(dt, onSample) {
    this.frameCount++;
    this.timeAcc += dt;
    if (this.timeAcc < 0.55) return null;

    this.fps = Math.round(this.frameCount / this.timeAcc);
    this.frameCount = 0;
    this.timeAcc = 0;

    const rInfo = this.renderer.info?.render || { triangles: 0, calls: 0 };
    const mInfo = this.renderer.info?.memory || { geometries: 0, textures: 0 };
    const triangles = rInfo.triangles || 0;
    const calls = rInfo.calls || 0;

    // Calibrated for smooth performance on a regular mid-range smartphone
    const triRatio = triangles / 220000;
    const callRatio = calls / 420;
    const fpsPenalty = this.fps < 28 ? ((28 - this.fps) / 28) * 0.45 : 0;
    this.score = Math.round(Math.min(150, Math.max(triRatio, callRatio) * 100 + fpsPenalty * 100));

    if (this.fps < 24) this.lowFpsStreak++;
    else this.lowFpsStreak = Math.max(0, this.lowFpsStreak - 1);

    const prevLevel = this.level;
    if (this.score >= 90 || this.lowFpsStreak >= 3) this.level = "danger";
    else if (this.score >= 65 || this.fps < 36) this.level = "warn";
    else this.level = "ok";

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
