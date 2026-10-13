import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { InfographicLiveFrame } from "@/lib/infographicLiveDemo";

/**
 * T24-F RED — user-authored infographics projected onto the existing,
 * unchanged DOT particle/timeline demonstration.
 *
 * Editing does not generate new particle owners or override T17 poses.
 * The seed is a fresh semantic layer, never shared mutable state.
 */

/** RED: return a detached, editable copy of the original lesson. */
export function createEditableInfographicDemoLayer(): DotInfographicLayerV1 {
  throw new Error("T24-F RED: create editable infographic demo layer");
}

/** RED: render a caller-authored semantic layer against the live T17 scene. */
export function createAuthoredInfographicFrame(
  _timeMs: number,
  _width: number,
  _height: number,
  _layer: DotInfographicLayerV1
): InfographicLiveFrame {
  throw new Error("T24-F RED: create authored infographic frame");
}
