import type {
  DotAiBenchmarkCategory,
} from "@/lib/aiBenchmark";
import type {
  DotAiEvaluationAssertion,
  DotAiEvaluationOutcome,
  DotAiEvaluationSummary,
  DotAiEvaluationResult,
} from "@/lib/aiEvaluation";

/**
 * T22-C — deterministic, privacy-conscious academic evaluation reports.
 *
 * Synthetic reference examples must never be advertised as real model results.
 * External model comparisons require a complete ID-to-response set plus
 * explicit, bounded provenance. No network requests occur in this module.
 */
export type DotAiReportProvenance =
  | { readonly kind: "synthetic-reference" }
  | {
      readonly kind: "external-model";
      readonly model: string;
      readonly runId: string;
    };

export interface DotAiReportOptions {
  readonly responses?: Readonly<Record<string, string>>;
  readonly provenance?: DotAiReportProvenance;
}

export interface DotAiCategoryReport {
  readonly category: DotAiBenchmarkCategory;
  readonly total: number;
  readonly passed: number;
  readonly failed: number;
  readonly passRate: number;
  readonly planValidityRate: number;
  readonly executableRate: number;
  readonly meanIntentScore: number | null;
}

export interface DotAiCaseReport {
  readonly id: string;
  readonly category: DotAiBenchmarkCategory;
  readonly expectedOutcome: DotAiEvaluationResult["expectedOutcome"];
  readonly actualOutcome: DotAiEvaluationOutcome;
  readonly passed: boolean;
  readonly planValid: boolean;
  readonly executable: boolean;
  readonly intentScore: number | null;
  readonly failedChecks: ReadonlyArray<DotAiEvaluationAssertion["kind"]>;
}

export interface DotAiEvaluationReport {
  readonly schemaVersion: "dot-ai-evaluation-report-v1";
  readonly benchmarkVersion: "dot-ai-benchmark-v1";
  readonly provenance: DotAiReportProvenance;
  readonly summary: DotAiEvaluationSummary;
  readonly categories: readonly DotAiCategoryReport[];
  readonly cases: readonly DotAiCaseReport[];
}

/** RED: evaluate all versioned fixtures, then derive category and case rows. */
export function createDotAiEvaluationReport(
  _options: DotAiReportOptions = {}
): DotAiEvaluationReport {
  throw new Error("T22-C RED: implement reproducible evaluation report");
}

/** RED: export human-readable Markdown without including raw model responses. */
export function formatDotAiEvaluationMarkdown(
  _report: DotAiEvaluationReport
): string {
  throw new Error("T22-C RED: implement academic Markdown report");
}

/** RED: export stable machine-readable JSON for archival and comparison. */
export function serializeDotAiEvaluationJson(
  _report: DotAiEvaluationReport
): string {
  throw new Error("T22-C RED: implement deterministic JSON export");
}
