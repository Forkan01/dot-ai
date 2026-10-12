import {
  DOT_AI_BENCHMARK_V1,
  DOT_AI_BENCHMARK_VERSION,
  createDotAiBenchmarkCases,
  type DotAiBenchmarkCategory,
} from "@/lib/aiBenchmark";
import {
  evaluateDotAiSuite,
  type DotAiEvaluationAssertion,
  type DotAiEvaluationOutcome,
  type DotAiEvaluationSummary,
  type DotAiEvaluationResult,
} from "@/lib/aiEvaluation";

/**
 * T22-C — deterministic, privacy-conscious academic evaluation reports.
 *
 * Reference examples are hand-authored, NOT empirical model results.
 * External runs must supply all 20 responses and explicit provenance.
 * This module performs no network calls, approvals, or scene mutations.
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

const CATEGORY_ORDER: readonly DotAiBenchmarkCategory[] = [
  "creation",
  "transformation",
  "deletion",
  "composition",
  "rejection",
  "semantic",
];

function objectValue(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Report configuration must be an object");
  }
  return value as Record<string, unknown>;
}

function exactFields(
  value: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[] = []
): void {
  const valid = new Set([...required, ...optional]);
  if (
    required.some((key) => !Object.prototype.hasOwnProperty.call(value, key)) ||
    Object.keys(value).some((key) => !valid.has(key))
  ) {
    throw new RangeError("Invalid report provenance or configuration fields");
  }
}

function isSafeIdentifier(value: unknown, maxLength: number): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    /^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/.test(value)
  );
}

function resolveInputs(options: DotAiReportOptions): {
  provenance: DotAiReportProvenance;
  responses?: Readonly<Record<string, string>>;
} {
  const config = objectValue(options);
  exactFields(config, [], ["responses", "provenance"]);
  const hasResponses = Object.prototype.hasOwnProperty.call(config, "responses");
  const hasProvenance = Object.prototype.hasOwnProperty.call(config, "provenance");

  if (!hasResponses && !hasProvenance) {
    return { provenance: { kind: "synthetic-reference" } };
  }

  if (!hasProvenance) {
    throw new RangeError(
      "External response overrides require explicit model provenance"
    );
  }

  const raw = objectValue(config.provenance);
  if (raw.kind === "synthetic-reference") {
    exactFields(raw, ["kind"]);
    if (hasResponses) {
      throw new RangeError(
        "Synthetic reference provenance cannot label external responses"
      );
    }
    return { provenance: { kind: "synthetic-reference" } };
  }

  if (raw.kind !== "external-model") {
    throw new RangeError("Unknown external model provenance");
  }

  exactFields(raw, ["kind", "model", "runId"]);
  if (!isSafeIdentifier(raw.model, 120)) {
    throw new RangeError("Invalid external model provenance name");
  }
  if (!isSafeIdentifier(raw.runId, 128)) {
    throw new RangeError("Invalid external model run ID");
  }

  if (!hasResponses) {
    throw new RangeError("External model run requires complete responses");
  }
  const overrides = objectValue(config.responses);
  const fixtureIds = DOT_AI_BENCHMARK_V1.map((fixture) => fixture.id);
  const knownIds = new Set(fixtureIds);
  const responseIds = Object.keys(overrides);

  // Unknown IDs are checked first, then omissions: report specific input
  // problems rather than accidentally filling missing cases with references.
  for (const id of responseIds) {
    if (!knownIds.has(id)) {
      throw new RangeError("Unknown benchmark response ID");
    }
    if (typeof overrides[id] !== "string") {
      throw new RangeError("External model response must be text");
    }
  }
  if (
    responseIds.length !== fixtureIds.length ||
    fixtureIds.some((id) =>
      !Object.prototype.hasOwnProperty.call(overrides, id))
  ) {
    throw new RangeError(
      "External model report requires complete responses for all 20 cases"
    );
  }

  return {
    provenance: {
      kind: "external-model",
      model: raw.model,
      runId: raw.runId,
    },
    responses: overrides as Readonly<Record<string, string>>,
  };
}

function summarize(results: readonly DotAiEvaluationResult[]): DotAiEvaluationSummary {
  const total = results.length;
  const passed = results.filter((item) => item.passed).length;
  const valid = results.filter((item) => item.planValid).length;
  const executable = results.filter((item) => item.executable).length;
  const scored = results.filter((item) => item.intentScore !== null);
  const intentTotal = scored.reduce(
    (totalScore, item) => totalScore + (item.intentScore ?? 0), 0
  );

  return {
    total,
    passed,
    failed: total - passed,
    passRate: total === 0 ? 0 : passed / total,
    planValidityRate: total === 0 ? 0 : valid / total,
    executableRate: total === 0 ? 0 : executable / total,
    meanIntentScore: scored.length === 0 ? null : intentTotal / scored.length,
  };
}

/** Evaluate frozen fixtures and derive only bounded, non-sensitive metrics. */
export function createDotAiEvaluationReport(
  options: DotAiReportOptions = {}
): DotAiEvaluationReport {
  const inputs = resolveInputs(options);
  const benchmarkCases = createDotAiBenchmarkCases(inputs.responses);
  const suite = evaluateDotAiSuite(benchmarkCases);

  const categories: DotAiCategoryReport[] = CATEGORY_ORDER.map((category) => {
    const matching = suite.cases.filter(
      (_, index) => DOT_AI_BENCHMARK_V1[index].category === category
    );
    return { category, ...summarize(matching) };
  });

  const cases: DotAiCaseReport[] = suite.cases.map((caseResult, index) => ({
    id: caseResult.id,
    category: DOT_AI_BENCHMARK_V1[index].category,
    expectedOutcome: caseResult.expectedOutcome,
    actualOutcome: caseResult.actualOutcome,
    passed: caseResult.passed,
    planValid: caseResult.planValid,
    executable: caseResult.executable,
    intentScore: caseResult.intentScore,
    failedChecks: caseResult.checks
      .filter((check) => !check.passed)
      .map((check) => check.kind),
  }));

  return {
    schemaVersion: "dot-ai-evaluation-report-v1",
    benchmarkVersion: DOT_AI_BENCHMARK_VERSION,
    provenance: inputs.provenance,
    summary: suite.summary,
    categories,
    cases,
  };
}

function percent(value: number | null): string {
  if (value === null) return "n/a";
  return Number((value * 100).toFixed(2)).toString() + "%";
}

/**
 * Human-readable deterministic Markdown. Provenance is validated before
 * inclusion and raw prompts, provider responses and secrets are omitted.
 */
export function formatDotAiEvaluationMarkdown(
  report: DotAiEvaluationReport
): string {
  const provenance =
    report.provenance.kind === "synthetic-reference"
      ? "This is a synthetic reference run. These hand-authored examples are not a model performance measurement or measured accuracy."
      : "External model run: " + report.provenance.model +
        " (run ID: " + report.provenance.runId +
        "). Provenance is supplied by the experiment operator and is not independently verified.";

  const lines = [
    "# DOT AI Evaluation Report",
    "",
    "**Report schema:** " + report.schemaVersion,
    "**Benchmark:** " + report.benchmarkVersion,
    "**Provenance:** " + provenance,
    "",
    "## Overall results",
    "",
    "- **Cases:** " + report.summary.total,
    "- **Passed:** " + report.summary.passed +
      " / " + report.summary.total +
      " (" + percent(report.summary.passRate) + ")",
    "- **Plan validity:** " + percent(report.summary.planValidityRate),
    "- **Executable:** " + percent(report.summary.executableRate),
    "- **Mean intent score (accepted-target cases only):** " +
      percent(report.summary.meanIntentScore),
    "",
    "## By category",
    "",
    "| Category | Cases | Passed | Pass rate | Plan valid | Executable | Mean intent |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...report.categories.map((category) =>
      "| " + category.category +
      " | " + category.total +
      " | " + category.passed +
      " | " + percent(category.passRate) +
      " | " + percent(category.planValidityRate) +
      " | " + percent(category.executableRate) +
      " | " + percent(category.meanIntentScore) +
      " |"
    ),
    "",
    "## Failed cases",
    "",
  ];

  const failures = report.cases.filter((item) => !item.passed);
  if (failures.length === 0) {
    lines.push("No failing cases.");
  } else {
    lines.push("| Case ID | Category | Actual outcome | Failed assertions |");
    lines.push("| --- | --- | --- | --- |");
    for (const failure of failures) {
      lines.push(
        "| " + failure.id +
        " | " + failure.category +
        " | " + failure.actualOutcome +
        " | " + (failure.failedChecks.join(", ") || "outcome mismatch") +
        " |"
      );
    }
  }

  lines.push(
    "",
    "## Interpretation",
    "",
    "Plan validity measures the strict T20 response envelope and T19 grammar; " +
      "executability measures non-destructive scene preview; intent score " +
      "measures only the assertions written for each accepted-target case.",
    "Rejection cases are excluded from intent-score averages. " +
      "An accepted plan can be valid and executable yet produce the wrong scene.",
    "Synthetic fixture scores are demonstration checks of this evaluation harness, " +
      "not an independently measured AI capability. Real-model conclusions " +
      "require separately collected outputs, documented methodology and repeated trials.",
    ""
  );

  return lines.join("\n");
}

/** Stable pretty JSON, with no ambient timestamps or machine-specific paths. */
export function serializeDotAiEvaluationJson(
  report: DotAiEvaluationReport
): string {
  return JSON.stringify(report, null, 2) + "\n";
}
