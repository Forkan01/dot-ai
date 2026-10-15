"use client";

import type { JSX } from "react";
import InfographicEditorPanel from "@/components/InfographicEditorPanel";
import InfographicLayoutControls from "@/components/InfographicLayoutControls";
import InfographicDiagramControls from "@/components/InfographicDiagramControls";
import InfographicThemeControls from "@/components/InfographicThemeControls";
import InfographicAiReviewPanel from "@/components/InfographicAiReviewPanel";
import InfographicVisualReviewPanel from "@/components/InfographicVisualReviewPanel";
import InfographicRepairReviewPanel from "@/components/InfographicRepairReviewPanel";
import type { InfographicAiPreview } from "@/lib/infographicAiPlanning";
import type { InfographicLayoutRepairProposal } from "@/lib/infographicLayoutRepair";
import type { InfographicVisualAuditReport, InfographicVisualMultiViewportReport } from "@/lib/infographicVisualAudit";
import type { InfographicThemeId } from "@/lib/infographicThemes";
import type { InfographicDiagramSpec } from "@/lib/infographicDiagramRecipes";
import type { InfographicLayoutPreset } from "@/lib/infographicLayout";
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
  /** Optional for standalone users of the T24-F authoring component. */
  readonly onApplyLayout?: (preset: InfographicLayoutPreset) => void;
  readonly onInsertDiagram?: (spec: InfographicDiagramSpec) => void;
  readonly activeTheme?: InfographicThemeId;
  readonly onThemeChange?: (theme: InfographicThemeId) => void;
  readonly aiPending?: InfographicAiPreview | null;
  readonly aiStatus?: string;
  readonly onAiPreview?: (json: string) => void;
  readonly onAiApprove?: () => void;
  readonly onAiDiscard?: () => void;
  readonly onAiGenerate?: (prompt: string) => void;
  readonly onAiCancel?: () => void;
  readonly aiGenerating?: boolean;
  /** T24-O: opt-in read-only visual QA; absent for older/standalone users. */
  readonly visualAudit?: InfographicVisualAuditReport;
  readonly visualResponsive?: InfographicVisualMultiViewportReport;
  readonly visualSource?: "committed" | "proposal" | "repair-proposal";
  /** T24-Q RED: opt-in, explicit repair review separate from AI approval. */
  readonly repairPending?: InfographicLayoutRepairProposal | null;
  readonly repairStatus?: string;
  readonly onRepairSuggest?: () => void;
  readonly onRepairApply?: () => void;
  readonly onRepairDiscard?: () => void;
  readonly repairDisabled?: boolean;
}

export default function InfographicAuthoringWorkspace({
  history, scene, onAction, onUndo, onRedo,
  onApplyLayout, onInsertDiagram, activeTheme, onThemeChange,
  aiPending, aiStatus, onAiPreview, onAiApprove, onAiDiscard,
  onAiGenerate, onAiCancel, aiGenerating,
  visualAudit, visualResponsive, visualSource,
  repairPending, repairStatus, onRepairSuggest, onRepairApply, onRepairDiscard,
  repairDisabled,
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
      {(onApplyLayout || onInsertDiagram || (activeTheme && onThemeChange) ||
        (onAiPreview && onAiApprove && onAiDiscard)) && (
        <div className="space-y-3 border border-white/15 bg-black/85 px-4 pb-4 text-white">
          {onApplyLayout && (
            <InfographicLayoutControls onApply={onApplyLayout} />
          )}
          {onInsertDiagram && (
            <InfographicDiagramControls onInsert={onInsertDiagram} />
          )}
          {activeTheme && onThemeChange && (
            <InfographicThemeControls
              activeTheme={activeTheme}
              onChange={onThemeChange}
            />
          )}
          {onAiPreview && onAiApprove && onAiDiscard && (
            <InfographicAiReviewPanel
              pending={aiPending ?? null}
              status={aiStatus ?? ""}
              onPreview={onAiPreview}
              onApprove={onAiApprove}
              onDiscard={onAiDiscard}
              onGenerate={onAiGenerate}
              onCancel={onAiCancel}
              generating={aiGenerating}
            />
          )}
        </div>
      )}
      {onRepairSuggest && onRepairApply && onRepairDiscard && (
        <div className="border border-white/15 bg-black/85 px-4 pb-4 text-white">
          <InfographicRepairReviewPanel
            pending={repairPending ?? null}
            status={repairStatus ?? "Select Suggest repair to preview possible layout improvements."}
            onSuggest={onRepairSuggest}
            onApply={onRepairApply}
            onDiscard={onRepairDiscard}
            disabled={repairDisabled}
          />
        </div>
      )}
      {visualAudit && (
        <div className="border border-white/15 bg-black/85 px-4 pb-4 text-white">
          <InfographicVisualReviewPanel
            current={visualAudit}
            responsive={visualResponsive}
            source={visualSource}
          />
        </div>
      )}
    </aside>
  );
}
