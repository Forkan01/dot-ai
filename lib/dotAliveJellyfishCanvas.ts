import type { DotAlivePhase } from "./dotAliveBranding";
import {
  dotAliveJellyMotionFrame, dotAliveJellyPoseFromFrame,
  type DotAliveJellyPart, type DotAliveJellyPlan,
} from "./dotAliveJellyfish";

const COLOR: Record<DotAliveJellyPart, readonly [string,string]> = {
  bell: ["#72f4f4", "#b1afff"],
  outline: ["#e2ffff", "#f7c4ff"],
  rim: ["#aefffa", "#ffc6ef"],
  "oral-arm": ["#81dfff", "#d9a2ff"],
  tentacle: ["#7cf0ff", "#d6adff"],
  glint: ["#fffefd", "#fff2ff"],
};
const ALPHA: Record<DotAliveJellyPart, number> = {
  bell: 0.57, outline: 0.94, rim: 0.89,
  "oral-arm": 0.74, tentacle: 0.62, glint: 0.95,
};

/**
 * All C5B jellyfish share the existing Canvas and animation clock.
 * Nothing is added to the foreground DOT morph targets.
 */
export function renderDotAliveJellyfish(
  ctx: CanvasRenderingContext2D,
  jellyfish: readonly DotAliveJellyPlan[],
  viewportWidth: number,
  schoolTimeMs: number,
  schoolDurationMs: number,
  phase: DotAlivePhase,
  reducedMotion: boolean,
  motionEnergy: number,
): void {
  if (reducedMotion || phase !== "school") return;
  if (viewportWidth <= 0 || jellyfish.length === 0) return;
  const mobile = viewportWidth < 640;

  ctx.save();
  for (const plan of jellyfish) {
    if (plan.points.length === 0) continue;
    const motionFrame = dotAliveJellyMotionFrame(
      plan, schoolTimeMs, schoolDurationMs, motionEnergy,
    );
    const first = dotAliveJellyPoseFromFrame(
      plan.points[0], plan, motionFrame,
    );
    if (first.opacity < 0.002) continue;

    // The translucent radial halo is scoped to the bell, not an opaque sprite.
    const bellGlow = ctx.createRadialGradient(
      plan.centerX, plan.centerY - plan.size * 0.12, 0,
      plan.centerX, plan.centerY, plan.size * 0.61,
    );
    const primary = plan.id === 0 ? "#7becfa" : "#cc9afb";
    bellGlow.addColorStop(0, primary);
    bellGlow.addColorStop(0.62, primary);
    bellGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bellGlow;
    ctx.globalAlpha = first.opacity * (mobile ? 0.11 : 0.16);
    ctx.beginPath();
    ctx.ellipse(
      plan.centerX, plan.centerY - plan.size * 0.14,
      plan.size * 0.56, plan.size * 0.36,
      0, 0, Math.PI * 2,
    );
    ctx.fill();

    for (let i = 0; i < plan.points.length; i++) {
      const point = plan.points[i];
      const pose = dotAliveJellyPoseFromFrame(point, plan, motionFrame);
      const color = COLOR[point.part][plan.id % 2];
      const radius = (mobile ? 1.02 : 1.30) * (
        point.part === "outline" ? 1.14 :
        point.part === "glint" ? 1.45 :
        point.part === "tentacle" ? 0.83 : 1
      );
      const brightness = ALPHA[point.part] *
        (point.part === "tentacle" ? 0.82 + 0.18 *
          Math.sin(i * 1.37) ** 2 : 1);
      // Sparse luminous glints, not a Canvas shadow for every particle.
      if (point.part === "glint" || (point.part === "outline" && i % 17 === 0)) {
        ctx.globalAlpha = pose.opacity * 0.11;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pose.x, pose.y, radius * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = pose.opacity * brightness *
        (mobile ? 0.90 : 0.82);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pose.x, pose.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
