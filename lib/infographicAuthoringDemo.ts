import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import { buildInfographicPresentation } from "@/lib/infographicPresentation";
import {
  createInfographicDemoLayer,
  createInfographicLiveFrame,
  type InfographicLiveFrame,
} from "@/lib/infographicLiveDemo";

/**
 * T24-F — opt-in user-authored semantic layer over the original DOT animation.
 * The supplied layer is strictly validated by buildInfographicPresentation.
 * Only the semantic projection changes; source scenes and all particle groups
 * remain those of the existing T17 sampled demonstration.
 */

/** Create a deep-independent editable seed of the original lesson. */
export function createEditableInfographicDemoLayer(): DotInfographicLayerV1 {
  return createInfographicDemoLayer();
}

/**
 * Sample DOT's actual existing scene and dots, then project the given authored
 * semantic nodes and links against that exact same scene pose.
 */
export function createAuthoredInfographicFrame(
  timeMs: number,
  width: number,
  height: number,
  layer: DotInfographicLayerV1
): InfographicLiveFrame {
  const sample = createInfographicLiveFrame(timeMs, width, height);
  const presentation = buildInfographicPresentation(
    layer, sample.scene, width, height
  );
  return { ...sample, presentation };
}
