import type { DotAiCollectionResult } from "@/lib/aiExperimentCollector";
import type {
  DotAiExperimentProtocol,
  DotAiGenerationCategory,
} from "@/lib/aiExperimentProtocol";
import type { DotAiScoringSummary } from "@/lib/aiExperimentScoring";

/**
 * T23-D — reproducible experimental interpretation, not model execution.
 *
 * All comparisons operate on the actual T23-B collected response records,
 * rescored by T23-C against sealed T22 assertions. No automatic provider
 * calls, scene changes, prompts, raw responses, or credentials are exported.
 */
export type DotAiFailureKind =
  | "passed"
  | "invalid-plan"
  | "invalid-operation"
  | "semantic-miss"
  | "provider-error"
  | "invalid-response"
  | "timed-out"
  | "cancelled"
  | "skipped";

export type DotAiTrialConsistency =
  | "no-evidence"
  | "single-trial"
  | "incomplete"
  | "consistent-pass"
  | "consistent-fail"
  | "mixed";

export interface DotAiFailureCount {
  readonly kind: DotAiFailureKind;
  readonly count: number;
}

export interface DotAiCaseConsistency {
  readonly caseId: string;
  readonly category: DotAiGenerationCategory;
  readonly trials: number;
  readonly received: number;
  readonly passes: number;
  readonly consistency: DotAiTrialConsistency;
}

export type DotAiResearchCaveat =
  | "unverified-provider-identity"
  | "small-hand-authored-benchmark"
  | "no-model-responses"
  | "incomplete-collection"
  | "missing-provider-responses"
  | "single-trial-only";

export interface DotAiExperimentAnalysis {
  readonly schemaVersion: "dot-ai-experiment-analysis-v1";
  readonly benchmarkVersion: "dot-ai-benchmark-v1";
  readonly model: string;
  readonly runId: string;
  readonly provenanceVerification: "unverified";
  readonly mode: "dry-run" | "collect";
  readonly trials: number;
  readonly summary: DotAiScoringSummary;
  readonly failures: readonly DotAiFailureCount[];
  readonly cases: readonly DotAiCaseConsistency[];
  readonly evidence: {
    readonly attemptedAll: boolean;
    readonly receivedAll: boolean;
    readonly repeatedTrials: boolean;
    readonly verifiedModelIdentity: false;
    readonly supportsVerifiedModelClaim: false;
  };
  readonly caveats: readonly DotAiResearchCaveat[];
}

export interface DotAiPairedComparison {
  readonly schemaVersion: "dot-ai-paired-comparison-v1";
  readonly benchmarkVersion: "dot-ai-benchmark-v1";
  readonly left: { readonly model: string; readonly runId: string };
  readonly right: { readonly model: string; readonly runId: string };
  readonly trials: number;
  readonly plannedPairs: number;
  readonly scoredPairs: number;
  readonly bothPassed: number;
  readonly leftOnly: number;
  readonly rightOnly: number;
  readonly neitherPassed: number;
  readonly unscoredPairs: number;
  readonly provenanceVerification: "unverified";
  readonly supportsStatisticalSignificanceClaim: false;
}

/** RED: classify collection failure patterns and repeated-trial consistency. */
export function analyzeDotAiExperiment(
  _protocol: DotAiExperimentProtocol,
  _collection: DotAiCollectionResult
): DotAiExperimentAnalysis {
  throw new Error("T23-D RED: implement experimental failure analysis");
}

/**
 * RED: pair cases with matching benchmark IDs and trial numbers; no imputed
 * responses, model ranking, or claims of statistical significance.
 */
export function compareDotAiExperiments(
  _leftProtocol: DotAiExperimentProtocol,
  _leftCollection: DotAiCollectionResult,
  _rightProtocol: DotAiExperimentProtocol,
  _rightCollection: DotAiCollectionResult
): DotAiPairedComparison {
  throw new Error("T23-D RED: implement controlled paired comparison");
}

/** RED: stable JSON with no secret-bearing raw model data. */
export function serializeDotAiAnalysisJson(
  _analysis: DotAiExperimentAnalysis
): string {
  throw new Error("T23-D RED: implement deterministic analysis JSON");
}

/** RED: bounded research interpretation with visible limitations. */
export function formatDotAiAnalysisMarkdown(
  _analysis: DotAiExperimentAnalysis
): string {
  throw new Error("T23-D RED: implement academic analysis Markdown");
}
