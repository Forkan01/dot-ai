import type { DotAiRequest } from "@/lib/aiCommandAdapter";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";
import type { InfographicEditorHistory } from "@/lib/infographicEditor";
import type { InfographicDiagramSpec } from "@/lib/infographicDiagramRecipes";

/**
 * T24-L RED — provider-independent, untrusted-AI-to-infographic adapter.
 *
 * This phase accepts proposed structured diagram JSON, never freeform
 * executable instructions. Actual provider calls are OUT of scope for this
 * RED checkpoint. All edits require a separate explicit user approval.
 */
export interface InfographicAiPlan {
  readonly format: "dot-infographic-ai-plan";
  readonly version: 1;
  readonly summary: string;
  readonly diagram: InfographicDiagramSpec;
}

export interface InfographicAiPreview {
  readonly plan: InfographicAiPlan;
  readonly sourceSnapshot: string;
  readonly proposedLayer: DotInfographicLayerV1;
  readonly addedNodeIds: readonly string[];
  readonly addedLinkIds: readonly string[];
}

/** RED: bounded, separated model instructions and sanitized scene context. */
export function buildInfographicAiRequest(
  _userPrompt: string,
  _layer: DotInfographicLayerV1,
  _scene: MultiObjectScene
): DotAiRequest {
  throw new Error("T24-L RED: build infographic AI request");
}

/** RED: strict, exactly versioned JSON parsing; no Markdown or extra fields. */
export function parseInfographicAiPlan(
  _response: string
): InfographicAiPlan {
  throw new Error("T24-L RED: parse infographic AI plan");
}

/** RED: compile a detached proposed scene without modifying editor history. */
export function previewInfographicAiPlan(
  _plan: InfographicAiPlan,
  _history: InfographicEditorHistory,
  _scene: MultiObjectScene,
  _width: number,
  _height: number
): InfographicAiPreview {
  throw new Error("T24-L RED: preview infographic AI plan");
}

/**
 * RED: approval must revalidate the proposal and reject stale/tampered
 * previews before committing one atomic T24-J undoable diagram insertion.
 */
export function approveInfographicAiPreview(
  _preview: InfographicAiPreview,
  _history: InfographicEditorHistory,
  _scene: MultiObjectScene,
  _width: number,
  _height: number
): InfographicEditorHistory {
  throw new Error("T24-L RED: approve infographic AI preview");
}
