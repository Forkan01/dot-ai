"use client";

import type { JSX } from "react";
import type { InfographicLayoutRepairProposal } from "@/lib/infographicLayoutRepair";
import type { InfographicVisualIssue } from "@/lib/infographicVisualAudit";

/**
 * T24-Q — explicit, non-committing repair review. Never calls a callback
 * during render. All descriptions/IDs are escaped automatically by React.
 */
export interface InfographicRepairReviewPanelProps {
  readonly pending: InfographicLayoutRepairProposal | null;
  readonly status: string;
  readonly onSuggest: () => void;
  readonly onApply: () => void;
  readonly onDiscard: () => void;
  readonly disabled?: boolean;
}

function count(issues: readonly InfographicVisualIssue[], severity: "error" | "warning") {
  return issues.filter((issue) => issue.severity === severity).length;
}

function label(value: number, word: string) {
  return value + " " + word + (value === 1 ? "" : "s");
}

export default function InfographicRepairReviewPanel({
  pending, status, onSuggest, onApply, onDiscard, disabled = false,
}: InfographicRepairReviewPanelProps): JSX.Element {
  return (
    <section
      aria-label="Infographic layout repair review"
      className="space-y-3 border-t border-white/15 pt-3 text-white"
    >
      <h3 className="text-sm font-semibold">Layout repair</h3>
      <p className="text-xs text-white/70">
        Suggest a safer placement for semantic text and panels.
        Repair is not automatic; DOT objects and explanation text stay unchanged.
      </p>

      <button type="button" aria-label="Suggest infographic layout repair"
        disabled={disabled || Boolean(pending)}
        onClick={onSuggest}
        className="rounded border border-blue-400/70 px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40">
        Suggest repair
      </button>

      {pending && (
        <div
          aria-label="Unapproved infographic layout repair preview"
          className="space-y-2 rounded border border-cyan-300/40 bg-cyan-950/25 p-3 text-xs"
        >
          <p className="font-semibold">Unapproved repair preview — not saved</p>
          <p>Preset: {pending.preset}</p>
          <p>Viewport: {pending.viewport.width} × {pending.viewport.height} px</p>
          <p>{pending.changedNodeIds.length} semantic nodes would move:</p>
          <ul className="list-inside list-disc break-words">
            {pending.changedNodeIds.map((nodeId, index) => (
              <li key={index}>{nodeId}</li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-2" aria-label="Repair audit comparison">
            <div className="space-y-1 rounded bg-black/30 p-2">
              <p className="font-semibold">Before</p>
              <p>{label(count(pending.before.issues, "error"), "error")}</p>
              <p>{label(count(pending.before.issues, "warning"), "warning")}</p>
            </div>
            <div className="space-y-1 rounded bg-black/30 p-2">
              <p className="font-semibold">After</p>
              <p>{label(count(pending.after.issues, "error"), "error")}</p>
              <p>{label(count(pending.after.issues, "warning"), "warning")}</p>
            </div>
          </div>
          <p className="text-white/65">
            Visual checks are estimates, not pixel-perfect browser measurements.
            Only Apply commits this preview as one Undo step.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" aria-label="Apply infographic layout repair"
          disabled={!pending || disabled}
          onClick={onApply}
          className="rounded border border-emerald-300/70 px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40">
          Apply repair
        </button>
        <button type="button" aria-label="Discard infographic layout repair"
          disabled={!pending}
          onClick={onDiscard}
          className="rounded border border-white/35 px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40">
          Discard
        </button>
      </div>

      <p role="status" aria-live="polite" className="text-xs text-white/70">
        {status}
      </p>
    </section>
  );
}
