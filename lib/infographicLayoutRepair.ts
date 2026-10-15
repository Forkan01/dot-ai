import type { InfographicEditorHistory } from "@/lib/infographicEditor";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type {
  InfographicVisualAuditReport,
} from "@/lib/infographicVisualAudit";
import type { InfographicLayoutPreset } from "@/lib/infographicLayout";

/**
 * T24-P RED — deterministic, opt-in, user-approved semantic layout repair.
 *
 * The core functions only offer and replay a proposed change to normalized
 * text/panel boxes. They never auto-commit, delete explanation nodes, change
 * DOT objects/particles, persist, call a provider or alter links.
 */
export interface InfographicLayoutRepairProposal {
  readonly format: "dot-infographic-layout-repair";
  readonly version: 1;
  readonly preset: InfographicLayoutPreset;
  readonly sourceSnapshot: string;
  readonly sourceSceneSnapshot: string;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly proposedLayer: DotInfographicLayerV1;
  readonly changedNodeIds: readonly string[];
  readonly before: InfographicVisualAuditReport;
  readonly after: InfographicVisualAuditReport;
}

/** RED: return the safest improving preset, or null if none is justified. */
export function proposeInfographicLayoutRepair(
  _history: InfographicEditorHistory,
  _scene: MultiObjectScene,
  _width: number,
  _height: number
): InfographicLayoutRepairProposal | null {
  throw new Error("T24-P RED: propose safe non-mutating visual repair");
}

/**
 * RED: accept ONLY a still-current, exactly recomputed preview and explicitly
 * apply its boxes with the existing T24-E one-step Undo/Redo operation.
 */
export function approveInfographicLayoutRepair(
  _preview: InfographicLayoutRepairProposal,
  _history: InfographicEditorHistory,
  _scene: MultiObjectScene,
  _width: number,
  _height: number
): InfographicEditorHistory {
  throw new Error("T24-P RED: approve stale-safe one-step visual repair");
}
