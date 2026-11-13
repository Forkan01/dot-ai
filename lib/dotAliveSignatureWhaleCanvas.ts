import {
  dotAliveWhaleMotionFrame, dotAliveWhalePoseFromFrame,
  type DotAliveWhalePlan,
  type DotAliveWhalePart,
} from "./dotAliveSignatureWhale";
import type { DotAlivePhase } from "./dotAliveBranding";

const colors: Record<DotAliveWhalePart, string> = {
  body: "#65cde9",
  outline: "#adf6ff",
  fluke: "#8dcbff",
  dorsal: "#82dfff",
  pectoral: "#a6a9ff",
  belly: "#d6f5ff",
  eye: "#fff8d9",
  blowhole: "#c9f9ff",
};

const weights: Record<DotAliveWhalePart, number> = {
  body: 0.64,
  outline: 0.98,
  fluke: 0.84,
  dorsal: 0.86,
  pectoral: 0.90,
  belly: 0.94,
  eye: 1,
  blowhole: 1,
};

/**
 * Render a single large bioluminescent whale as native DOT circles in the
 * existing aquarium canvas. A translucent underlight unifies the silhouette
 * without introducing a sprite, video, HTML layer or a second animation loop.
 */
export function renderDotAliveSignatureWhale(
  ctx: CanvasRenderingContext2D,
  plan: DotAliveWhalePlan | null,
  viewportWidth: number,
  elapsedMs: number,
  schoolDurationMs: number,
  phase: DotAlivePhase,
  reducedMotion: boolean,
  motionEnergy: number,
): void {
  if (!plan || reducedMotion || phase !== "school") return;
  if (plan.points.length === 0) return;
  const motionFrame = dotAliveWhaleMotionFrame(
    plan, elapsedMs, schoolDurationMs, motionEnergy,
  );
  const first = dotAliveWhalePoseFromFrame(
    plan.points[0], plan, motionFrame,
  );
  if (first.opacity <= 0.001) return;
  const mobile = viewportWidth < 640;

  ctx.save();
  // The whale remains a background element: soft underlighting, no opaque
  // body that would hide real semantic particles or the four foreground fish.
  const driftX = first.x - plan.points[0].x;
  const cx = plan.centerX + driftX;
  const cy = plan.centerY;
  const haze = ctx.createRadialGradient(
    cx, cy, 0, cx, cy, plan.length * 0.42,
  );
  haze.addColorStop(0, "#8de9ff");
  haze.addColorStop(0.70, "#397fc5");
  haze.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = first.opacity * 0.080;
  ctx.fillStyle = haze;
  ctx.beginPath();
  ctx.ellipse(cx, cy, plan.length * 0.45, plan.length * 0.18,
    0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < plan.points.length; i++) {
    const point = plan.points[i];
    const pose = dotAliveWhalePoseFromFrame(point, plan, motionFrame);
    const part = point.part;
    const radius = mobile ? 0.89 : 1.21;
    const size = radius * (
      part === "outline" ? 1.20 :
      part === "eye" ? 1.85 :
      part === "belly" || part === "blowhole" ? 1.15 :
      part === "body" ? 0.94 : 1.04
    );
    let color: string = colors[part];
    if (part === "body" && point.y < plan.centerY) {
      color = i % 7 === 0 ? "#d1faff" : "#77daef";
    }
    // Sparse glints preserve a luminous anatomy without a costly shadow
    // on every dot. Most dots are sharp, independently visible particles.
    if (i % 23 === 0 && part !== "body") {
      ctx.globalAlpha = pose.opacity * weights[part] * 0.13;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pose.x, pose.y, size * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = pose.opacity * weights[part] * (mobile ? 0.80 : 0.86);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pose.x, pose.y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
