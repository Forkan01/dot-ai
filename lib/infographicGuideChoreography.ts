import type { InfographicGuideFrame, InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";

/**
 * T24-R3-A RED — typed pure choreography contract only.
 * This is intentionally unimplemented until its RED tests are verified.
 * It does not alter R2 guide controls, DOM, canvases, DOT playback or storage.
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
 * Future deterministic semantic reveal sampler over an already-sampled DOT
 * scene. Guide time and source particle-animation time remain independent.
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
  void guide;
  void layer;
  void scene;
  void width;
  void height;
  void guideTimeMs;
  void reducedMotion;
  throw new Error("T24-R3-A RED: choreography sampler not yet implemented");
}
