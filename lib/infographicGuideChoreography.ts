import { applyEasing } from "@/lib/easing";
import {
  sampleInfographicGuidedAtTime,
  validateInfographicGuideV1,
  type InfographicGuideFrame,
  type InfographicGuideV1,
} from "@/lib/infographicGuidedExplanation";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";

/**
 * T24-R3-A — pure, deterministic semantic teaching choreography.
 * This module neither samples nor alters T17/T18 particle time.
 * The UI opts into its output separately in T24-R3-B.
 */
export interface InfographicChoreographyOpacity {
  readonly id: string;
  readonly opacity: number;
}

export interface InfographicGuideChoreographyFrame {
  readonly guideFrame: InfographicGuideFrame;
  readonly guideTimeMs: number;
  readonly stepElapsedMs: number;
  readonly revealDurationMs: number;
  readonly nodeOpacities: readonly InfographicChoreographyOpacity[];
  readonly linkOpacities: readonly InfographicChoreographyOpacity[];
  readonly focusStrength: number;
}

/**
 * Project the CURRENT semantic guide step onto the already-sampled DOT pose,
 * and derive opacity only for newly introduced semantic items.
 *
 * Retained content never flashes or re-fades, and reduced motion never hides
 * visible guide content. No clock, browser APIs, storage or network access.
 */
export function sampleInfographicGuideChoreography(
  guide: InfographicGuideV1,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number,
  guideTimeMs: number,
  reducedMotion: boolean
): InfographicGuideChoreographyFrame {
  if (typeof reducedMotion !== "boolean") {
    throw new RangeError("Reduced-motion preference must be a boolean");
  }

  // R1 performs authoritative guide/layer/scene/viewport/clock validation,
  // including strict IDs, source references and inclusive final boundary.
  // Work from a detached validated guide when checking the prior step.
  const validated = validateInfographicGuideV1(guide, layer, scene);
  const guideFrame = sampleInfographicGuidedAtTime(
    validated, layer, scene, width, height, guideTimeMs
  );
  const stepIndex = guideFrame.stepIndex;
  const startTimeMs = validated.steps
    .slice(0, stepIndex)
    .reduce((sum, step) => sum + step.durationMs, 0);
  const stepElapsedMs = guideTimeMs - startTimeMs;
  const revealDurationMs = Math.min(
    300, Math.floor(guideFrame.step.durationMs / 2)
  );
  const progress = Math.min(1, stepElapsedMs / revealDurationMs);
  const eased = applyEasing(progress, "ease-out");

  const priorStep = stepIndex > 0 ? validated.steps[stepIndex - 1] : null;
  const previousNodeIds = new Set(priorStep?.visibleNodeIds ?? []);
  const previousLinkIds = new Set(priorStep?.visibleLinkIds ?? []);

  const nodeOpacities: InfographicChoreographyOpacity[] =
    guideFrame.visibleLayer.nodes.map((node) => ({
      id: node.id,
      opacity: reducedMotion || previousNodeIds.has(node.id) ? 1 : eased,
    }));
  const linkOpacities: InfographicChoreographyOpacity[] =
    guideFrame.visibleLayer.links.map((link) => ({
      id: link.id,
      opacity: reducedMotion || previousLinkIds.has(link.id) ? 1 : eased,
    }));

  const focusStrength = guideFrame.focusNodeIds.length === 0
    ? 0
    : reducedMotion
      ? 1
      : 0.6 + 0.4 * eased;

  return {
    guideFrame,
    guideTimeMs,
    stepElapsedMs,
    revealDurationMs,
    nodeOpacities,
    linkOpacities,
    focusStrength,
  };
}
