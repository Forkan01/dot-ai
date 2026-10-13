import type { DotInfographicLayerV1 } from "@/lib/infographicScene";

/**
 * T24-G RED — explicit, portable, offline save/load of the editable T17
 * Sun/Earth demonstration. Files carry BOTH the DOT scene/timeline and
 * the semantic overlay. A foreign DOT project must not be silently
 * discarded or reinterpreted as this demonstration.
 */

/** RED: save the canonical demonstration's T17 source and the edited layer. */
export function exportInfographicDemoJson(
  _layer: DotInfographicLayerV1,
  _width: number,
  _height: number
): string {
  throw new Error("T24-G RED: export infographic demo");
}

/**
 * RED: strictly import the v1 envelope only when its base project matches
 * this fixed demo. Return a fresh semantic copy, never mutate state.
 */
export function importInfographicDemoJson(
  _json: string,
  _width: number,
  _height: number
): DotInfographicLayerV1 {
  throw new Error("T24-G RED: import infographic demo");
}
