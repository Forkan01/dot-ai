import {
  DOT_AI_BENCHMARK_VERSION,
  createDotAiBenchmarkCases,
  type DotAiBenchmarkCategory,
} from "@/lib/aiBenchmark";
import {
  getDotAiCollectedResponse,
  type DotAiCollectedSample,
  type DotAiCollectionResult,
  type DotAiCollectionStatus,
} from "@/lib/aiExperimentCollector";
import {
  prepareDotAiExperiment,
  type DotAiExperimentProtocol,
  type DotAiGenerationCategory,
} from "@/lib/aiExperimentProtocol";
import {
  evaluateDotAiCase,
  type DotAiEvaluationAssertion,
  type DotAiEvaluationOutcome,
} from "@/lib/aiEvaluation";

/**
 * T23-C — collection-based generation scoring, never a provider runner.
 *
 * T22 synthetic validator cases are reported separately. An injected provider
 * may be a mock: provenance must remain "unverified" until independent run
 * configuration and evidence are established in a subsequent research phase.
 */
export interface DotAiScoredSample {
  readonly caseId: string;
  readonly sampleId: string;
  readonly trial: number;
  readonly category: DotAiGenerationCategory;
  readonly status: DotAiCollectionStatus;
  readonly actualOutcome: DotAiEvaluationOutcome | null;
  readonly planValid: boolean | null;
  readonly executable: boolean | null;
  readonly intentScore: number | null;
  readonly passed: boolean | null;
  readonly failedChecks: ReadonlyArray<DotAiEvaluationAssertion["kind"]>;
}

export interface DotAiScoringSummary {
  readonly planned: number;
  readonly attempted: number;
  readonly received: number;
  readonly scored: number;
  readonly collectionFailures: number;
  readonly skipped: number;
  readonly planValid: number;
  readonly executable: number;
  readonly passed: number;
  /** attempted/planned, including unattempted slots only in denominator. */
  readonly coverageRate: number;
  /** passed/attempted; null for zero attempted samples. */
  readonly attemptedPassRate: number | null;
  /** planValid/received; null if zero received responses. */
  readonly planValidityRate: number | null;
  /** executable/received; null if zero received responses. */
  readonly executableRate: number | null;
  /** Mean fraction of T22 assertions on received responses only. */
  readonly meanIntentScore: number | null;
}

export interface DotAiScoringSlice extends DotAiScoringSummary {
  readonly label: string;
}

export interface DotAiValidatorRegression {
  readonly kind: "synthetic-validator-regression";
  readonly total: number;
  readonly passed: number;
  readonly failed: number;
  readonly caseIds: readonly string[];
}

export interface DotAiEmpiricalScoringReport {
  readonly schemaVersion: "dot-ai-collected-evaluation-v1";
  readonly benchmarkVersion: "dot-ai-benchmark-v1";
  readonly provenance: {
    readonly kind: "collected-provider-output";
    readonly verification: "unverified";
    readonly model: string;
    readonly runId: string;
  };
  readonly mode: "dry-run" | "collect";
  readonly trials: number;
  readonly summary: DotAiScoringSummary;
  readonly categories: readonly DotAiScoringSlice[];
  readonly byTrial: readonly DotAiScoringSlice[];
  readonly samples: readonly DotAiScoredSample[];
  readonly validatorRegression: DotAiValidatorRegression;
}

const CATEGORY_ORDER: readonly DotAiGenerationCategory[] = [
  "creation", "transformation", "deletion", "composition", "semantic",
];
const STATUSES: readonly DotAiCollectionStatus[] = [
  "skipped", "received", "provider-error",
  "invalid-response", "timed-out", "cancelled",
];
const COLLECTION_KEYS = [
  "schemaVersion", "benchmarkVersion", "model", "runId", "mode",
  "planned", "attempted", "received", "failed", "skipped", "samples",
].sort();
const SAMPLE_KEYS = ["caseId", "trial", "sampleId", "status"].sort();

function exactKeys(value: object, keys: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  return actual.length === keys.length &&
    actual.every((key, index) => key === keys[index]);
}

function validCount(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) && value >= 0;
}

/**
 * Check that externally supplied metadata agrees with the original frozen
 * study: exact IDs/order, counts and the private received-text store.
 * This rejects copied/forged result objects containing missing model text.
 */
function validateCollectedInput(
  protocol: DotAiExperimentProtocol,
  collection: DotAiCollectionResult
): void {
  if (!protocol || typeof protocol !== "object" ||
      Array.isArray(protocol) ||
      !collection || typeof collection !== "object" ||
      Array.isArray(collection)) {
    throw new RangeError("Invalid T23 experiment protocol or collection");
  }

  try {
    const expected = prepareDotAiExperiment({
      model: protocol.model, runId: protocol.runId,
      trials: protocol.trials, maxRequests: protocol.maxRequests,
    });
    if (JSON.stringify(expected) !== JSON.stringify(protocol)) {
      throw new RangeError("Experiment protocol was modified");
    }
  } catch {
    throw new RangeError("Invalid or tampered T23 experiment protocol");
  }

  if (!exactKeys(collection, COLLECTION_KEYS) ||
      collection.schemaVersion !== "dot-ai-collection-v1" ||
      collection.benchmarkVersion !== DOT_AI_BENCHMARK_VERSION ||
      collection.benchmarkVersion !== protocol.benchmarkVersion ||
      collection.model !== protocol.model ||
      collection.runId !== protocol.runId ||
      (collection.mode !== "dry-run" && collection.mode !== "collect") ||
      collection.planned !== protocol.plannedRequests ||
      !Array.isArray(collection.samples) ||
      collection.samples.length !== protocol.tasks.length) {
    throw new RangeError("Invalid or mismatched T23 collection metadata");
  }

  for (const count of [
    collection.attempted, collection.received,
    collection.failed, collection.skipped,
  ]) {
    if (!validCount(count)) {
      throw new RangeError("Invalid T23 collection counters");
    }
  }
  const statuses = collection.samples.map(
    (item: DotAiCollectedSample, index: number) => {
      const task = protocol.tasks[index];
      if (!item || typeof item !== "object" || Array.isArray(item) ||
          !exactKeys(item, SAMPLE_KEYS) ||
          item.caseId !== task.caseId ||
          item.sampleId !== task.sampleId ||
          item.trial !== task.trial ||
          !STATUSES.includes(item.status)) {
        throw new RangeError("Invalid T23 collection sample order or status");
      }
      // A response body is never inferred from a fixture or a metadata field.
      const raw = getDotAiCollectedResponse(collection, item.sampleId);
      if ((item.status === "received" && (
        typeof raw !== "string" || raw.trim().length === 0 ||
        raw.length > 16_384
      )) || (item.status !== "received" && raw !== undefined)) {
        throw new RangeError("Invalid T23 collection private response state");
      }
      return item.status;
    }
  );

  const attempted = statuses.filter((s) => s !== "skipped").length;
  const received = statuses.filter((s) => s === "received").length;
  const failure = attempted - received;
  const firstSkip = statuses.indexOf("skipped");
  if (collection.attempted !== attempted ||
      collection.received !== received ||
      collection.failed !== failure ||
      collection.skipped !== statuses.length - attempted ||
      collection.attempted + collection.skipped !== collection.planned ||
      (firstSkip !== -1 &&
        statuses.slice(firstSkip).some((s) => s !== "skipped")) ||
      (collection.mode === "dry-run" && attempted !== 0)) {
    throw new RangeError("Invalid T23 collection totals or execution order");
  }
}

function summarize(samples: readonly DotAiScoredSample[]): DotAiScoringSummary {
  const planned = samples.length;
  const attempted = samples.filter((s) => s.status !== "skipped").length;
  const received = samples.filter((s) => s.status === "received").length;
  const scored = samples.filter((s) => s.passed !== null);
  const planValid = scored.filter((s) => s.planValid).length;
  const executable = scored.filter((s) => s.executable).length;
  const passed = scored.filter((s) => s.passed === true).length;
  const totalIntent = scored.reduce(
    (sum, s) => sum + (s.intentScore ?? 0), 0
  );

  return {
    planned, attempted, received,
    scored: scored.length,
    collectionFailures: attempted - received,
    skipped: planned - attempted,
    planValid, executable, passed,
    coverageRate: planned === 0 ? 0 : attempted / planned,
    attemptedPassRate: attempted === 0 ? null : passed / attempted,
    planValidityRate: received === 0 ? null : planValid / received,
    executableRate: received === 0 ? null : executable / received,
    meanIntentScore: scored.length === 0
      ? null : totalIntent / scored.length,
  };
}

function syntheticValidatorRegression(): DotAiValidatorRegression {
  const rejection = createDotAiBenchmarkCases().filter(
    (item) => item.expected.outcome === "reject"
  );
  const passed = rejection.filter(
    (item) => evaluateDotAiCase(item).passed
  ).length;
  return {
    kind: "synthetic-validator-regression",
    total: rejection.length,
    passed,
    failed: rejection.length - passed,
    caseIds: rejection.map((item) => item.id),
  };
}

/**
 * Evaluate received text using a fresh T22 source scene per trial.
 * No synthetic reference response is ever used as a substitute for a
 * missing, rejected, cancelled or timed-out provider response.
 */
export function scoreDotAiCollection(
  protocol: DotAiExperimentProtocol,
  collection: DotAiCollectionResult
): DotAiEmpiricalScoringReport {
  validateCollectedInput(protocol, collection);

  const editorsByTrial = new Map(
    Array.from({ length: protocol.trials }, (_, index) => [
      index + 1,
      new Map(createDotAiBenchmarkCases().map((item) => [item.id, item])),
    ] as const)
  );

  const samples: DotAiScoredSample[] = collection.samples.map((item, index) => {
    const task = protocol.tasks[index];
    if (item.status !== "received") {
      return {
        caseId: item.caseId,
        sampleId: item.sampleId,
        trial: item.trial,
        category: task.category,
        status: item.status,
        actualOutcome: null,
        planValid: null,
        executable: null,
        intentScore: null,
        passed: null,
        failedChecks: [],
      };
    }

    const source = editorsByTrial.get(item.trial)?.get(item.caseId);
    const response = getDotAiCollectedResponse(collection, item.sampleId);
    if (!source || source.expected.outcome !== "accept" ||
        response === undefined) {
      throw new RangeError("Invalid T23 sample source or missing response");
    }
    const result = evaluateDotAiCase({ ...source, response });
    return {
      caseId: item.caseId,
      sampleId: item.sampleId,
      trial: item.trial,
      category: task.category,
      status: item.status,
      actualOutcome: result.actualOutcome,
      planValid: result.planValid,
      executable: result.executable,
      intentScore: result.intentScore,
      passed: result.passed,
      failedChecks: result.checks.filter((check) => !check.passed)
        .map((check) => check.kind),
    };
  });

  return {
    schemaVersion: "dot-ai-collected-evaluation-v1",
    benchmarkVersion: DOT_AI_BENCHMARK_VERSION,
    provenance: {
      kind: "collected-provider-output",
      verification: "unverified",
      model: protocol.model,
      runId: protocol.runId,
    },
    mode: collection.mode,
    trials: protocol.trials,
    summary: summarize(samples),
    categories: CATEGORY_ORDER.map((category) => ({
      label: category,
      ...summarize(samples.filter((s) => s.category === category)),
    })),
    byTrial: Array.from({ length: protocol.trials }, (_, index) => ({
      label: String(index + 1),
      ...summarize(samples.filter((s) => s.trial === index + 1)),
    })),
    samples,
    validatorRegression: syntheticValidatorRegression(),
  };
}

function percentage(rate: number | null): string {
  return rate === null ? "n/a" :
    (rate * 100).toFixed(1).replace(/\.0$/, "") + "%";
}

/** Serialize an internally produced, metadata-only, deterministic report. */
export function serializeDotAiCollectedReport(
  report: DotAiEmpiricalScoringReport
): string {
  return JSON.stringify(report, null, 2) + "\n";
}

/**
 * Academic human-readable interpretation; no prompts, source scenes, raw
 * responses, provider errors, credentials or hidden collection state.
 */
export function formatDotAiCollectedMarkdown(
  report: DotAiEmpiricalScoringReport
): string {
  const lines = [
    "# DOT AI — Collected Plan Evaluation",
    "",
    "**Report schema:** " + report.schemaVersion,
    "**Benchmark:** " + report.benchmarkVersion,
    "**Provenance:** " + report.provenance.kind +
      " (verification: " + report.provenance.verification + ")",
    "**Model label:** " + report.provenance.model,
    "**Run ID:** " + report.provenance.runId,
    "**Mode:** " + report.mode,
    "**Trials:** " + report.trials,
    "",
    "## Overall generation results",
    "",
    "- **Planned:** " + report.summary.planned,
    "- **Attempted:** " + report.summary.attempted,
    "- **Received:** " + report.summary.received,
    "- **Scored:** " + report.summary.scored,
    "- **Collection failures:** " + report.summary.collectionFailures,
    "- **Skipped:** " + report.summary.skipped,
    "- **Passed:** " + report.summary.passed,
    "- **Coverage (attempted/planned):** " +
      percentage(report.summary.coverageRate),
    "- **Attempted pass rate (passed/attempted):** " +
      percentage(report.summary.attemptedPassRate),
    "- **Plan validity (valid/received):** " +
      percentage(report.summary.planValidityRate),
    "- **Executability (executable/received):** " +
      percentage(report.summary.executableRate),
    "- **Mean intent score (received text only):** " +
      percentage(report.summary.meanIntentScore),
    "",
    "## By category",
    "",
    "| Category | Planned | Attempted | Received | Passed | Attempted pass rate |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
    ...report.categories.map((item) =>
      "| " + item.label + " | " + item.planned + " | " +
      item.attempted + " | " + item.received + " | " + item.passed +
      " | " + percentage(item.attemptedPassRate) + " |"
    ),
    "",
    "## By trial",
    "",
    "| Trial | Planned | Attempted | Received | Passed | Attempted pass rate |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
    ...report.byTrial.map((item) =>
      "| " + item.label + " | " + item.planned + " | " +
      item.attempted + " | " + item.received + " | " + item.passed +
      " | " + percentage(item.attemptedPassRate) + " |"
    ),
    "",
    "## Individual generated samples",
    "",
    "| Sample ID | Category | Status | Actual outcome | Passed | Failed checks |",
    "| --- | --- | --- | --- | --- | --- |",
    ...report.samples.map((item) =>
      "| " + item.sampleId + " | " + item.category + " | " +
      item.status + " | " + (item.actualOutcome ?? "n/a") + " | " +
      (item.passed === null ? "n/a" : item.passed ? "yes" : "no") +
      " | " + (item.failedChecks.join(", ") || "n/a") + " |"
    ),
    "",
    "## Separate validator regression (synthetic)",
    "",
    "**Type:** " + report.validatorRegression.kind,
    "**Synthetic validator cases:** " + report.validatorRegression.total,
    "**Synthetic validator passes:** " + report.validatorRegression.passed,
    "**Synthetic validator failures:** " + report.validatorRegression.failed,
    "",
    "## Interpretation and limitations",
    "",
    report.summary.received === 0
      ? "No model responses were collected; dry-run or interrupted studies cannot establish a model accuracy measurement."
      : "Collected response correctness is measured against hand-annotated T22 scene assertions. These results may come from a mock provider.",
    "Provider provenance is unverified: a model label does not prove which model generated the text.",
    "The 4 synthetic-validator-regression cases are offline self-checks and are excluded from all generation success rates.",
    "Collection failures reduce attempted success rates but are not scored as model scene plans. Skipped tasks reduce coverage and remain unscored.",
    "This small controlled benchmark does not establish general model accuracy, pedagogy quality or user learning outcomes.",
    "No generated timestamps, prompts, raw response bodies or credentials are included.",
    "",
  ];
  return lines.join("\n");
}
