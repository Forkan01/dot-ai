import type { Dot } from "@/lib/dotEngine";
import {
  type DotAnswerCompiledScene, type DotAnswerFrame,
} from "@/lib/dotAnimatedAnswerCompiler";
import {
  sampleDotProductPose, sampleDotFluidPoint,
} from "@/lib/dotAnimatedAnswerExpressive";
import { dotAnswerObjectPose } from "@/lib/dotAnimatedAnswerObjectMotion";
import { brakePartOf, isBicycleBrakeQuestion } from "@/lib/dotAnimatedAnswerSemanticQuality";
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
  const stage = layoutDotAnimatedStage(width, height, scene.bounds);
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
  const productPoses = new Map(scene.plan.objects.map(obj =>
    [obj.id, sampleDotProductPose(scene.plan, obj.id, frame.elapsedMs)],
  ));
  const mechanicalPoses = new Map(scene.plan.objects.map(obj =>
    [obj.id, dotAnswerObjectPose(scene.plan, obj.id, frame.elapsedMs)],
  ));

  // Fish-style layered lighting over an organic, planted DOT skeleton.
  // The DOT engine owns all object targets, and the animation applies only
  // a bounded render-time pose, preserving object identity for future morphs.
  for (let i = 0; i < scene.points.length; i++) {
    const point = scene.points[i];
    const dot = dots[i];
    const style = styles[i];
    const pose = productPoses.get(point.objectId);
    const formation = pose?.formation ?? 0;
    if (formation <= .001) continue;
    const object = objects.get(point.objectId);
    if (!object) continue;
    const organic = dotAnswerOrganicOffset(point, motionClockMs, reduced);
    let x = dot.x + organic.x, y = dot.y + organic.y;
    if (object.kind === "product" && pose) {
      // All dots of a released oxygen molecule share one translated pose:
      // first they gather beside the leaf, then the bonded pair travels.
      // Sugars instead converge in place inside the photosynthesizing leaf.
      const a = i * 2.3999632297;
      const cloud = 12 + (i % 13) * 0.8;
      x = ((object.anchor.x + Math.cos(a) * cloud) * (1 - formation) +
        x * formation) + pose.shift.x;
      y = ((object.anchor.y + Math.sin(a) * cloud) * (1 - formation) +
        y * formation) + pose.shift.y;
    }
    // In mechanical answers the *entire authored DOT object* translates
    // or rotates coherently; this is not a decorative particle flow.
    const mechanical = mechanicalPoses.get(point.objectId);
    if (mechanical) {
      const px = x - object.anchor.x;
      const py = y - object.anchor.y;
      const cos = Math.cos(mechanical.rotation);
      const sin = Math.sin(mechanical.rotation);
      x = object.anchor.x + px * cos - py * sin + mechanical.x;
      y = object.anchor.y + px * sin + py * cos + mechanical.y;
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

  // Minimal object names only at the moment of production/release:
  // short in-scene annotations improve recognizability without cards.
  for (const obj of scene.plan.objects) {
    if (obj.kind !== "product") continue;
    const pose = productPoses.get(obj.id);
    if (!pose || !pose.label || pose.labelOpacity < .02) continue;
    ctx.save();
    ctx.globalAlpha = pose.labelOpacity * .85;
    ctx.fillStyle = "#e7fff6";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = "600 10px system-ui, sans-serif";
    ctx.fillText(
      pose.label,
      obj.anchor.x + pose.shift.x,
      obj.anchor.y + pose.shift.y + 20,
      76,
    );
    ctx.restore();
  }

  // One small, fixed set of labels helps students recognize unfamiliar
  // mechanical parts without converting the answer into infographic cards.
  // Labels stay anchored to semantic DOT objects (including their motion).
  if (isBicycleBrakeQuestion(scene.plan.question)) {
    const seen = new Set<string>();
    for (const obj of scene.plan.objects) {
      const part = brakePartOf(obj);
      if (!part || seen.has(part)) continue;
      seen.add(part);
      const position = mechanicalPoses.get(obj.id);
      const x = obj.anchor.x + (position?.x ?? 0);
      const y = obj.anchor.y + (position?.y ?? 0);
      ctx.save();
      ctx.globalAlpha = .85;
      ctx.fillStyle = "#d2edf3";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = "600 9px system-ui, sans-serif";
      const name = part === "wheel" ? "Wheel / rim" :
        part === "pad" ? "Brake pad" :
        part === "lever" ? "Lever" : "Cable";
      // The wheel's lower label used to collide with the fixed bottom
      // question. Place it beyond the tire near its upper shoulder instead.
      // Keep generated wheels near the opposite screen edge readable too.
      const rim = part === "wheel"
        ? obj.paths.find(q => q.id === "tire-outline") : undefined;
      const radius = rim
        ? Math.max(...rim.points.map(q =>
            Math.hypot(q.x - obj.anchor.x, q.y - obj.anchor.y)))
        : 57;
      const wheelSide = x + radius + 24 <= 440
        ? x + radius + 24 : x - radius - 24;
      const labelX = part === "wheel"
        ? Math.max(40, Math.min(440, wheelSide)) : x;
      const labelY = part === "wheel"
        ? Math.max(22, y - radius - 16)
        : y + (part === "lever" ? 26 : part === "pad" ? 24 : 16);
      ctx.fillText(name, labelX, labelY, 78);
      ctx.restore();
    }
  }

  // A small receiving-leaf pulse shows material absorption at the point
  // where the flow arrives, rather than a trail with no visible consequence.
  for (const arrival of frame.arrivals) {
    if (arrival.strength <= .01) continue;
    ctx.strokeStyle = arrival.color;
    ctx.globalAlpha = .25 * arrival.strength;
    ctx.lineWidth = .8;
    ctx.beginPath();
    ctx.arc(
      arrival.x, arrival.y,
      5 + 13 * (1 - arrival.strength),
      0, Math.PI * 2,
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const actions = new Map(scene.plan.actions.map(action => [action.id, action]));
  // Particle trains are driven solely by validated directional action
  // curves. Each arrives at a specific semantic destination, never a
  // randomly animated background dot.
  for (const q of frame.particles) {
    if (q.opacity <= 0) continue;
    // The finite action index is derived from the compiler's own trusted
    // particle ID; do not interpret model-provided drawing instructions.
    const lastDash = q.id.lastIndexOf("-");
    const action = actions.get(q.id.slice(0, lastDash));
    const ordinal = Number(q.id.slice(lastDash + 1));
    let x = q.x, y = q.y;
    if (action && Number.isSafeInteger(ordinal) && ordinal >= 0 &&
        ordinal < action.particleCount) {
      const phase = (frame.elapsedMs - action.startMs) /
        action.durationMs;
      const t = phase * 1.7 - ordinal /
        (action.particleCount * .9);
      const fluid = sampleDotFluidPoint(action, t, phase, ordinal);
      x = fluid.x;
      y = fluid.y;
    }
    ctx.fillStyle = q.color;
    ctx.globalAlpha = q.opacity * .095;
    ctx.beginPath();
    ctx.arc(x, y, q.radius * 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = q.opacity * .24;
    ctx.beginPath();
    ctx.arc(x, y, q.radius * 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = q.opacity;
    ctx.beginPath();
    ctx.arc(x, y, q.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
