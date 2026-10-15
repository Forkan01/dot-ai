import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";

/**
 * T24-R2 RED placeholder — the predefined, source-compatible local lesson
 * template is not implemented yet. Never generate arbitrary educational
 * claims for an imported scene.
 */
export function createInfographicDemoGuide(
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene
): InfographicGuideV1 | null {
  void layer;
  void scene;
  throw new Error("T24-R2 RED: guided lesson template not implemented");
}
