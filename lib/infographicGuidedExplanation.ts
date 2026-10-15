import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { InfographicPresentation } from "@/lib/infographicPresentation";

/**
 * T24-R RED ONLY — a guide is a local semantic teaching sequence, not a
 * rewrite of T24's infographic document or T17's DOT particle timeline.
 * See docs/t24-r-guided-explanations-spec.md.
 */
export interface InfographicGuideStepV1 {
  readonly id: string;
  readonly title: string;
  readonly narration: string;
  readonly durationMs: number;
  readonly visibleNodeIds: readonly string[];
  readonly visibleLinkIds: readonly string[];
  readonly focusNodeIds: readonly string[];
}

export interface InfographicGuideV1 {
  readonly format: "dot-infographic-guide";
  readonly version: 1;
  readonly steps: readonly InfographicGuideStepV1[];
}

export interface InfographicGuideFrame {
  readonly stepIndex: number;
  readonly stepCount: number;
  readonly step: InfographicGuideStepV1;
  readonly visibleLayer: DotInfographicLayerV1;
  readonly presentation: InfographicPresentation;
  readonly focusNodeIds: readonly string[];
}

export type InfographicGuideNavigation = "first" | "previous" | "next" | "last";

function red(): never {
  throw new Error("T24-R RED: guided explanations not implemented yet");
}

/** Strictly validate and deep-detach the guide, checking layer/scene IDs. */
export function validateInfographicGuideV1(
  input: unknown,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene
): InfographicGuideV1 {
  void input; void layer; void scene;
  return red();
}

/** Project one teaching step over an already sampled T17/T18 DOT scene. */
export function sampleInfographicGuidedStep(
  guide: InfographicGuideV1,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number,
  stepIndex: number
): InfographicGuideFrame {
  void guide; void layer; void scene;
  void width; void height; void stepIndex;
  return red();
}

/** Resolve a deterministic teaching-step boundary, not DOT animation time. */
export function sampleInfographicGuidedAtTime(
  guide: InfographicGuideV1,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number,
  timeMs: number
): InfographicGuideFrame {
  void guide; void layer; void scene;
  void width; void height; void timeMs;
  return red();
}

/** Pure, nonwrapping learner step navigation (no UI side effects). */
export function navigateInfographicGuide(
  guide: InfographicGuideV1,
  stepIndex: number,
  action: InfographicGuideNavigation
): number {
  void guide; void stepIndex; void action;
  return red();
}
