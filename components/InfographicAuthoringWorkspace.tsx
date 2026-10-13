"use client";

import type { JSX } from "react";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type {
  InfographicEditAction,
  InfographicEditorHistory,
} from "@/lib/infographicEditor";

/**
 * T24-F RED — an opt-in authoring surface next to the animated explanation.
 * Reuses T24-E controls and callbacks. Nothing mutates DOT particles.
 */
export interface InfographicAuthoringWorkspaceProps {
  readonly history: InfographicEditorHistory;
  readonly scene: MultiObjectScene;
  readonly onAction: (action: InfographicEditAction) => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
}

export default function InfographicAuthoringWorkspace(
  _props: InfographicAuthoringWorkspaceProps
): JSX.Element | null {
  return null;
}
