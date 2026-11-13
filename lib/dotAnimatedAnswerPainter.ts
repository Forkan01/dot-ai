import type { Dot } from "@/lib/dotEngine";
import {
  dotAnswerProductFormation,
  type DotAnswerCompiledScene, type DotAnswerFrame,
} from "@/lib/dotAnimatedAnswerCompiler";
import {
  layoutDotAnimatedStage, dotAnswerOrganicOffset,
  type DotAnswerParticleStyle,
} from "@/lib/dotAnimatedAnswerVisuals";
import {
  renderDotSignatureBackground,
  type DotSignatureMood,
} from "@/lib/dotSignatureBackground";

/**
 * C8C: full-bleed organic DOT scene, no rectangular 480x360 backdrop.
 * Geometry remains in a bounded design space; layout transforms that
 * space inside the available responsive window.
 */
export function renderDotAnimatedAnswer(
  ctx: CanvasRenderingContext2D,
  scene: DotAnswerCompiledScene,
  dots: readonly Dot[],
  styles: readonly DotAnswerParticleStyle[],
  frame: DotAnswerFrame,
  width: number, height: number,
  motionClockMs: number,
  reduced: boolean,
  mood: DotSignatureMood,
): void {
  if (dots.length !== scene.points.length ||
      styles.length !== dots.length) {
    throw new RangeError("DOT renderer requires one style and dot per target");
  }
  // DOT Signature Background: near-black, category tinted and truly
  // edge-to-edge. No soil/sun gradients are clipped to the 480x360 stage.
  const stage = layoutDotAnimatedStage(width, height);
  renderDotSignatureBackground(ctx, width, height, stage, mood);

  ctx.save();
  ctx.translate(stage.x, stage.y);
  ctx.scale(stage.scale, stage.scale);

  // Reaction arrival shines at the named destination. This is the visual
  // cause/effect link missing from C8B's traveling particle trains.
  for (const arrival of frame.arrivals) {
    if (arrival.strength < .001) continue;
    const glow = ctx.createRadialGradient(
      arrival.x, arrival.y, 2, arrival.x, arrival.y, 37,
    );
    glow.addColorStop(0, "rgba(219,255,233,.14)");
    glow.addColorStop(.4, "rgba(104,222,176,.065)");
    glow.addColorStop(1, "rgba(104,222,176,0)");
    ctx.globalAlpha = arrival.strength;
    ctx.fillStyle = glow;
    ctx.fillRect(arrival.x - 39, arrival.y - 39, 78, 78);
  }
  ctx.globalAlpha = 1;

  const objects = new Map(scene.plan.objects.map(obj => [obj.id, obj]));
  const productProgress = new Map(scene.plan.objects.map(obj =>
    [obj.id, dotAnswerProductFormation(scene.plan, obj.id, frame.elapsedMs)],
  ));

  // Fish-style layered lighting over an organic, planted DOT skeleton.
  // The DOT engine owns all object targets, and the animation applies only
  // a bounded render-time pose, preserving object identity for future morphs.
  for (let i = 0; i < scene.points.length; i++) {
    const point = scene.points[i];
    const dot = dots[i];
    const style = styles[i];
    const formation = productProgress.get(point.objectId) ?? 0;
    if (formation <= .001) continue;
    const object = objects.get(point.objectId);
    if (!object) continue;
    const organic = dotAnswerOrganicOffset(point, motionClockMs, reduced);
    let x = dot.x + organic.x, y = dot.y + organic.y;
    if (object.kind === "product" && formation < 1) {
      // Dots coalesce into a semantic product in response to an action,
      // rather than displaying a static molecule ring from the start.
      const a = i * 2.3999632297;
      const cloud = 15 + (i % 13) * 1.2;
      x = (object.anchor.x + Math.cos(a) * cloud) * (1 - formation) +
        x * formation;
      y = (object.anchor.y + Math.sin(a) * cloud) * (1 - formation) +
        y * formation;
    }
    const coreAlpha = formation * style.alpha;
    const radius = point.radius * style.radiusScale;
    const glow = style.haloAlpha * formation;
    if (glow > .003) {
      ctx.globalAlpha = glow;
      ctx.fillStyle = style.fill;
      ctx.beginPath();
      ctx.arc(x, y, radius * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = coreAlpha;
    ctx.fillStyle = style.fill;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Particle trains are driven solely by validated directional action
  // curves. Each arrives at a specific semantic destination, never a
  // randomly animated background dot.
  for (const q of frame.particles) {
    if (q.opacity <= 0) continue;
    ctx.fillStyle = q.color;
    ctx.globalAlpha = q.opacity * .11;
    ctx.beginPath();
    ctx.arc(q.x, q.y, q.radius * 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = q.opacity * .28;
    ctx.beginPath();
    ctx.arc(q.x, q.y, q.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = q.opacity;
    ctx.beginPath();
    ctx.arc(q.x, q.y, q.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
