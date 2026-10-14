import type { InfographicPresentation } from "@/lib/infographicPresentation";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";

/**
 * T24-N RED — deterministic, read-only visual-quality diagnostics over the
 * already projected semantic infographic. No DOM, canvas, font APIs, network,
 * scene mutations, or automatic layout fixes. Text fit is only a risk estimate.
 */
export type InfographicVisualIssueCode =
  | "box-outside-viewport"
  | "primitive-outside-viewport"
  | "text-overlap"
  | "text-overflow-risk"
  | "link-outside-viewport"
  | "link-degenerate";

export interface InfographicVisualIssue {
  readonly code: InfographicVisualIssueCode;
  readonly severity: "error" | "warning";
  /** Existing semantic node IDs in deterministic source order. */
  readonly nodeIds: readonly string[];
  readonly linkId?: string;
  readonly message: string;
}

export interface InfographicVisualAuditReport {
  readonly width: number;
  readonly height: number;
  readonly ok: boolean;
  readonly issues: readonly InfographicVisualIssue[];
}

export interface InfographicVisualViewport {
  readonly width: number;
  readonly height: number;
}

export interface InfographicVisualMultiViewportReport {
  readonly results: readonly InfographicVisualAuditReport[];
  readonly ok: boolean;
}

/**
 * RED: flag actual box collisions/offscreen geometry and deterministic
 * text-fit *risks*, never intentional panel/text containment.
 */
export function auditInfographicVisualQuality(
  _presentation: InfographicPresentation
): InfographicVisualAuditReport {
  throw new Error("T24-N RED: audit projected infographic visual quality");
}

/**
 * RED: evaluate the same semantic layer at explicit desktop/mobile viewports.
 * Preserve input order and never reflow, mutate, or access animated particles.
 */
export function auditInfographicVisualsAcrossViewports(
  _layer: DotInfographicLayerV1,
  _scene: MultiObjectScene,
  _viewports: readonly InfographicVisualViewport[]
): InfographicVisualMultiViewportReport {
  throw new Error("T24-N RED: audit infographic across viewports");
}
