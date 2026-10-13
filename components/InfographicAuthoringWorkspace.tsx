"use client";

import type { JSX } from "react";
import InfographicEditorPanel from "@/components/InfographicEditorPanel";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type {
  InfographicEditAction,
  InfographicEditorHistory,
} from "@/lib/infographicEditor";

/**
 * T24-F — opt-in authoring overlay with independent pointer/scroll handling.
 * No additional canvas is created and no DOT scene data is mutated.
 */
export interface InfographicAuthoringWorkspaceProps {
  readonly history: InfographicEditorHistory;
  readonly scene: MultiObjectScene;
  readonly onAction: (action: InfographicEditAction) => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
}

export default function InfographicAuthoringWorkspace({
  history, scene, onAction, onUndo, onRedo,
}: InfographicAuthoringWorkspaceProps): JSX.Element {
  return (
    <aside
      aria-label="Infographic authoring tools"
      className="pointer-events-auto absolute right-3 top-24 z-20
        max-h-[calc(100dvh-13rem)] w-[min(94vw,365px)]
        overflow-y-auto overscroll-contain rounded-2xl shadow-2xl
        sm:right-5"
    >
      <InfographicEditorPanel
        history={history}
        scene={scene}
        onAction={onAction}
        onUndo={onUndo}
        onRedo={onRedo}
      />
    </aside>
  );
}
