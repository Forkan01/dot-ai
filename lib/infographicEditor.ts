import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type {
  DotInfographicLayerV1,
  InfographicBoxV1,
  InfographicLinkV1,
  InfographicNodeV1,
} from "@/lib/infographicScene";

/**
 * T24-E RED: independent, immutable infographic authoring.
 * No particle groups are created here and no legacy project is modified.
 * Editors validate the complete candidate layer against current DOT object
 * identities before accepting an edit.
 */
export type InfographicEditAction =
  | { readonly type: "add-node"; readonly node: InfographicNodeV1 }
  | { readonly type: "edit-text"; readonly nodeId: string; readonly text: string }
  | { readonly type: "set-box"; readonly nodeId: string; readonly box: InfographicBoxV1 }
  | { readonly type: "remove-node"; readonly nodeId: string }
  | { readonly type: "add-link"; readonly link: InfographicLinkV1 }
  | { readonly type: "remove-link"; readonly linkId: string }
  | { readonly type: "select-node"; readonly nodeId: string | null };

export interface InfographicEditorHistory {
  readonly layer: DotInfographicLayerV1;
  readonly selectedNodeId: string | null;
  readonly past: readonly DotInfographicLayerV1[];
  readonly future: readonly DotInfographicLayerV1[];
}

export const INFOGRAPHIC_UNDO_LIMIT = 32;

/** RED: construct a detached, validated editor from a semantic layer. */
export function createInfographicEditor(
  _layer: DotInfographicLayerV1,
  _scene: MultiObjectScene
): InfographicEditorHistory {
  throw new Error("T24-E RED: create infographic editor");
}

/** RED: validate and atomically apply an immutable edit or selection. */
export function applyInfographicEdit(
  _history: InfographicEditorHistory,
  _action: InfographicEditAction,
  _scene: MultiObjectScene
): InfographicEditorHistory {
  throw new Error("T24-E RED: apply infographic edit");
}

/** RED: restore prior validated semantic layer, leaving DOT dots untouched. */
export function undoInfographicEdit(
  _history: InfographicEditorHistory,
  _scene: MultiObjectScene
): InfographicEditorHistory {
  throw new Error("T24-E RED: undo infographic edit");
}

/** RED: reapply a previously undone semantic layer without data loss. */
export function redoInfographicEdit(
  _history: InfographicEditorHistory,
  _scene: MultiObjectScene
): InfographicEditorHistory {
  throw new Error("T24-E RED: redo infographic edit");
}
