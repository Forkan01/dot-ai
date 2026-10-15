import type { JSX } from "react";
import type {
  InfographicVisualAuditReport,
  InfographicVisualMultiViewportReport,
  InfographicVisualIssue,
} from "@/lib/infographicVisualAudit";

/**
 * T24-O — read-only semantic visual QA. All strings (including messages
 * and IDs from untrusted content) are rendered as escaped React text.
 * This component never measures the DOM, applies a fix or changes history.
 */
export interface InfographicVisualReviewPanelProps {
  readonly current: InfographicVisualAuditReport;
  readonly responsive?: InfographicVisualMultiViewportReport;
  readonly source?: "committed" | "proposal" | "repair-proposal";
}

function countBySeverity(
  issues: readonly InfographicVisualIssue[],
  severity: InfographicVisualIssue["severity"]
): number {
  return issues.filter((issue) => issue.severity === severity).length;
}

function countLabel(count: number, word: string): string {
  return count + " " + word + (count === 1 ? "" : "s");
}

export default function InfographicVisualReviewPanel({
  current, responsive, source = "committed",
}: InfographicVisualReviewPanelProps): JSX.Element {
  const errors = countBySeverity(current.issues, "error");
  const warnings = countBySeverity(current.issues, "warning");

  return (
    <section
      aria-label="Infographic visual quality review"
      className="space-y-3 border-t border-white/15 pt-3 text-white"
    >
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Visual quality</h3>
        <p className="text-xs text-white/70">
          {source === "proposal"
            ? "Unapproved AI proposal — these findings describe the preview, not the saved infographic."
            : source === "repair-proposal"
              ? "Unapproved layout repair proposal — these findings describe the preview, not the saved infographic."
              : "Current committed infographic — findings describe the displayed explanation."}
        </p>
        <p className="text-xs text-white/70">
          Current viewport: {current.width} × {current.height} px
        </p>
        <p className="text-xs font-medium" role="status">
          {current.issues.length === 0
            ? "No visual issues detected"
            : countLabel(errors, "error") + " · " + countLabel(warnings, "warning")}
        </p>
        <p className="text-xs text-white/60">
          Checks are deterministic. Text-fit findings are estimates; verify
          appearance in a real browser before publishing.
        </p>
      </div>

      {current.issues.length > 0 && (
        <ol aria-label="Infographic visual findings" className="space-y-2">
          {current.issues.map((issue, index) => (
            <li
              key={index}
              className="rounded border border-white/20 bg-white/5 p-2 text-xs"
            >
              <p className="font-semibold">
                {issue.severity}: {issue.code}
              </p>
              <p className="mt-1 text-white/90">{issue.message}</p>
              <p className="mt-1 break-words text-white/65">
                Nodes: {issue.nodeIds.join(", ")}
                {issue.linkId ? " · Link: " + issue.linkId : ""}
              </p>
            </li>
          ))}
        </ol>
      )}

      {responsive && (
        <section aria-label="Responsive visual audit" className="space-y-2 border-t border-white/15 pt-3">
          <h4 className="text-xs font-semibold">Responsive visual audit</h4>
          <p className="text-xs text-white/60">
            Same semantic infographic, projected at each specified viewport.
            No responsive layout changes are automatically applied.
          </p>
          <ul className="space-y-1 text-xs">
            {responsive.results.map((result, index) => (
              <li key={index} className="flex items-start justify-between gap-2 rounded bg-white/5 p-2">
                <span>{result.width} × {result.height} px</span>
                <span className="text-right">
                  {result.issues.length === 0
                    ? "No flagged issues"
                    : countLabel(countBySeverity(result.issues, "error"), "error") +
                      ", " +
                      countLabel(countBySeverity(result.issues, "warning"), "warning")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
