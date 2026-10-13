import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { InfographicEditorHistory } from "@/lib/infographicEditor";

/**
 * T24-I RED: explicit, reusable semantic lesson composition, separate from
 * dots and T17 animation. Layout is a user action, not a render-time rewrite:
 * the resulting normalized node boxes are the values exported by T24-G.
 */
export type InfographicLayoutPreset = "explainer" | "vertical-steps";

/**
 * RED: reflow semantic text/panel boxes by role and source order.
 * Primitive references must continue following their DOT objects.
 */
export function layoutInfographicLayer(
  _layer: DotInfographicLayerV1,
  _scene: MultiObjectScene,
  _preset: InfographicLayoutPreset,
  _width: number,
  _height: number
): DotInfographicLayerV1 {
  throw new Error("T24-I RED: reflow semantic infographic layout");
}

/**
 * RED: one user-chosen layout application produces at most one undo snapshot.
 * Selection is maintained when valid and prior redo branch is discarded.
 */
export function applyInfographicLayout(
  _history: InfographicEditorHistory,
  _preset: InfographicLayoutPreset,
  _scene: MultiObjectScene,
  _width: number,
  _height: number
): InfographicEditorHistory {
  throw new Error("T24-I RED: apply semantic infographic layout");
}
