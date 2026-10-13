import type { JSX } from "react";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type {
  InfographicEditorHistory,
  InfographicEditAction,
} from "@/lib/infographicEditor";

/**
 * T24-E RED — explicit user-controlled semantic authoring panel.
 * The panel must not mutate DOT particles, run AI commands, or persist data
 * without a direct user action. Implementation follows local RED evidence.
 */
export interface InfographicEditorPanelProps {
  readonly history: InfographicEditorHistory;
  readonly scene: MultiObjectScene;
  readonly onAction: (action: InfographicEditAction) => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
}

export default function InfographicEditorPanel(
  _props: InfographicEditorPanelProps
): JSX.Element | null {
  return null;
}
