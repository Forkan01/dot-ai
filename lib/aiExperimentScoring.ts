import type {
  DotAiCollectionResult,
  DotAiCollectionStatus,
} from "@/lib/aiExperimentCollector";
import type {
  DotAiExperimentProtocol,
  DotAiGenerationCategory,
} from "@/lib/aiExperimentProtocol";
import type {
  DotAiEvaluationAssertion,
  DotAiEvaluationOutcome,
} from "@/lib/aiEvaluation";

/**
 * T23-C — separate collection-based scene accuracy from T22's synthetic
 * validator regressions. This module never calls a model or applies edits.
 *
 * A collector uses an injected callback, which may be mocked. Therefore this
 * report MUST NOT claim that model provenance has been independently verified.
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
  /** Number of prompt/trial slots, including never-attempted slots. */
  readonly planned: number;
  readonly attempted: number;
  readonly received: number;
  /** Received, evaluable model text; other statuses are not scored. */
  readonly scored: number;
  /** Model-provider or collection errors, excluding unattempted slots. */
  readonly collectionFailures: number;
  readonly skipped: number;
  readonly planValid: number;
  readonly executable: number;
  readonly passed: number;
  /** attempted/planned; may be zero for a dry run. */
  readonly coverageRate: number;
  /** passed/attempted; null if no attempts. */
  readonly attemptedPassRate: number | null;
  /** planValid/received; null if no received text. */
  readonly planValidityRate: number | null;
  /** executable/received; null if no received text. */
  readonly executableRate: number | null;
  /** Average T22 assertion fraction among received text; null if none. */
  readonly meanIntentScore: number | null;
}

export interface DotAiScoringSlice extends DotAiScoringSummary {
  readonly label: string;
}

export interface DotAiValidatorRegression {
  /** T22's four deliberately invalid synthetic outputs, never model calls. */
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

/** RED: rigorously score only real collected text against sealed T22 oracles. */
export function scoreDotAiCollection(
  _protocol: DotAiExperimentProtocol,
  _collection: DotAiCollectionResult
): DotAiEmpiricalScoringReport {
  throw new Error("T23-C RED: implement collected scene scoring");
}

/** RED: output only bounded metadata, never prompts or raw model responses. */
export function serializeDotAiCollectedReport(
  _report: DotAiEmpiricalScoringReport
): string {
  throw new Error("T23-C RED: implement deterministic JSON reporting");
}

/** RED: explicitly distinguish mock/unverified collection from real AI data. */
export function formatDotAiCollectedMarkdown(
  _report: DotAiEmpiricalScoringReport
): string {
  throw new Error("T23-C RED: implement academic Markdown reporting");
}
