import type { DotAiCollectionResult } from "@/lib/aiExperimentCollector";
import type {
  DotAiExperimentProtocol,
  DotAiGenerationCategory,
} from "@/lib/aiExperimentProtocol";
import {
  scoreDotAiCollection,
  type DotAiScoredSample,
  type DotAiScoringSummary,
} from "@/lib/aiExperimentScoring";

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

const FAILURE_ORDER: readonly DotAiFailureKind[] = [
  "passed",
  "invalid-plan",
  "invalid-operation",
  "semantic-miss",
  "provider-error",
  "invalid-response",
  "timed-out",
  "cancelled",
  "skipped",
];

function classify(sample: DotAiScoredSample): DotAiFailureKind {
  if (sample.status !== "received") {
    // T23-C guarantees that collection failures and skipped prompts are
    // unscored; they are not evidence of a generated but incorrect scene.
    return sample.status;
  }
  if (sample.passed === true) return "passed";
  if (sample.actualOutcome === "invalid-plan") return "invalid-plan";
  if (sample.actualOutcome === "invalid-operation") {
    return "invalid-operation";
  }
  if (sample.actualOutcome === "accepted" && sample.passed === false) {
    return "semantic-miss";
  }
  // A received plan must have one of T22's three evaluation outcomes.
  throw new RangeError("Invalid T23 analysis scored result");
}

function analyzeCase(
  samples: readonly DotAiScoredSample[],
  caseId: string,
  category: DotAiGenerationCategory,
  trials: number
): DotAiCaseConsistency {
  const matching = samples.filter((sample) => sample.caseId === caseId);
  const attempted = matching.filter((s) => s.status !== "skipped").length;
  const received = matching.filter((s) => s.status === "received").length;
  const passes = matching.filter((s) => s.passed === true).length;

  // An aborted, timed-out or provider-error trial never establishes
  // repeatability; one success/failure observation is not consistency.
  let consistency: DotAiTrialConsistency;
  if (attempted === 0) {
    consistency = "no-evidence";
  } else if (received !== trials) {
    consistency = "incomplete";
  } else if (trials === 1) {
    consistency = "single-trial";
  } else if (passes === trials) {
    consistency = "consistent-pass";
  } else if (passes === 0) {
    consistency = "consistent-fail";
  } else {
    consistency = "mixed";
  }

  return { caseId, category, trials, received, passes, consistency };
}

/**
 * Produce cautious, deterministic failure summaries from authenticated
 * in-memory collections. Use T23-C to revalidate all manifest, counter,
 * sample and private-response invariants before interpreting outcomes.
 */
export function analyzeDotAiExperiment(
  protocol: DotAiExperimentProtocol,
  collection: DotAiCollectionResult
): DotAiExperimentAnalysis {
  const scored = scoreDotAiCollection(protocol, collection);
  const failures = FAILURE_ORDER.map((kind) => ({
    kind,
    count: scored.samples.filter((sample) => classify(sample) === kind).length,
  }));
  const cases = protocol.tasks.slice(0, protocol.generationCaseCount).map(
    (task) => analyzeCase(
      scored.samples, task.caseId, task.category, protocol.trials
    )
  );

  const caveats: DotAiResearchCaveat[] = [
    "unverified-provider-identity",
    "small-hand-authored-benchmark",
  ];
  if (scored.summary.received === 0) {
    caveats.push("no-model-responses");
  }
  if (scored.summary.skipped > 0) {
    caveats.push("incomplete-collection");
  }
  if (scored.summary.collectionFailures > 0) {
    caveats.push("missing-provider-responses");
  }
  if (protocol.trials === 1) {
    caveats.push("single-trial-only");
  }

  return {
    schemaVersion: "dot-ai-experiment-analysis-v1",
    benchmarkVersion: scored.benchmarkVersion,
    model: scored.provenance.model,
    runId: scored.provenance.runId,
    provenanceVerification: "unverified",
    mode: scored.mode,
    trials: scored.trials,
    summary: scored.summary,
    failures,
    cases,
    evidence: {
      attemptedAll: scored.summary.attempted === scored.summary.planned,
      receivedAll: scored.summary.received === scored.summary.planned,
      repeatedTrials: protocol.trials > 1,
      verifiedModelIdentity: false,
      supportsVerifiedModelClaim: false,
    },
    caveats,
  };
}

/**
 * Only matched case/trial pairs with two actually received model responses
 * count as scored. A missing result is neither a win nor a loss.
 * Do not impute missing outputs from T22 synthetic examples.
 */
export function compareDotAiExperiments(
  leftProtocol: DotAiExperimentProtocol,
  leftCollection: DotAiCollectionResult,
  rightProtocol: DotAiExperimentProtocol,
  rightCollection: DotAiCollectionResult
): DotAiPairedComparison {
  const left = scoreDotAiCollection(leftProtocol, leftCollection);
  const right = scoreDotAiCollection(rightProtocol, rightCollection);

  if (left.trials !== right.trials ||
      left.benchmarkVersion !== right.benchmarkVersion ||
      left.samples.length !== right.samples.length ||
      left.samples.some((item, index) =>
        item.caseId !== right.samples[index].caseId ||
        item.trial !== right.samples[index].trial ||
        item.sampleId !== right.samples[index].sampleId)) {
    throw new RangeError("Incompatible T23 comparison trials or benchmark");
  }

  let scoredPairs = 0;
  let bothPassed = 0;
  let leftOnly = 0;
  let rightOnly = 0;
  let neitherPassed = 0;

  for (let index = 0; index < left.samples.length; index++) {
    const a = left.samples[index];
    const b = right.samples[index];
    if (a.passed === null || b.passed === null) continue;

    scoredPairs++;
    if (a.passed && b.passed) {
      bothPassed++;
    } else if (a.passed) {
      leftOnly++;
    } else if (b.passed) {
      rightOnly++;
    } else {
      neitherPassed++;
    }
  }

  return {
    schemaVersion: "dot-ai-paired-comparison-v1",
    benchmarkVersion: left.benchmarkVersion,
    left: { model: left.provenance.model, runId: left.provenance.runId },
    right: { model: right.provenance.model, runId: right.provenance.runId },
    trials: left.trials,
    plannedPairs: left.samples.length,
    scoredPairs,
    bothPassed,
    leftOnly,
    rightOnly,
    neitherPassed,
    unscoredPairs: left.samples.length - scoredPairs,
    provenanceVerification: "unverified",
    supportsStatisticalSignificanceClaim: false,
  };
}

function percentage(value: number | null): string {
  return value === null ? "n/a" :
    (value * 100).toFixed(1).replace(/\.0$/, "") + "%";
}

/**
 * Stable, metadata-only output from the internal analysis result. Neither
 * prompts nor model text are included anywhere in that result.
 */
export function serializeDotAiAnalysisJson(
  analysis: DotAiExperimentAnalysis
): string {
  return JSON.stringify(analysis, null, 2) + "\n";
}

/**
 * Academic reading guide to evidence quality. A mock or injected provider is
 * always unverified here, no matter what its model label looks like.
 */
export function formatDotAiAnalysisMarkdown(
  analysis: DotAiExperimentAnalysis
): string {
  const lines = [
    "# DOT AI — Research Experiment Analysis",
    "",
    "## Research scope and provenance",
    "",
    "**Benchmark:** " + analysis.benchmarkVersion,
    "**Model label:** " + analysis.model,
    "**Run ID:** " + analysis.runId,
    "**Mode:** " + analysis.mode,
    "**Trial count:** " + analysis.trials,
    "**Provider verification:** " + analysis.provenanceVerification,
    "**Evidence status:** no verified model identity is established. Mock " +
      "and synthetic responses cannot support verified external-model claims.",
    "",
    "## Generation result summary",
    "",
    "- **Planned case/trial slots:** " + analysis.summary.planned,
    "- **Attempted:** " + analysis.summary.attempted,
    "- **Received:** " + analysis.summary.received,
    "- **Scored:** " + analysis.summary.scored,
    "- **Passed:** " + analysis.summary.passed,
    "- **Collection failures:** " + analysis.summary.collectionFailures,
    "- **Skipped:** " + analysis.summary.skipped,
    "- **Coverage:** " + percentage(analysis.summary.coverageRate),
    "- **Attempted pass rate:** " +
      percentage(analysis.summary.attemptedPassRate),
    "- **Plan validity (received denominator):** " +
      percentage(analysis.summary.planValidityRate),
    "- **Executable (received denominator):** " +
      percentage(analysis.summary.executableRate),
    "- **Mean intent score:** " +
      percentage(analysis.summary.meanIntentScore),
    "",
    "## Failure analysis",
    "",
    "| Classification | Count |",
    "| --- | ---: |",
    ...analysis.failures.map((failure) =>
      "| " + failure.kind + " | " + failure.count + " |"
    ),
    "",
    "## Per-case trial consistency",
    "",
    "| Case ID | Category | Trials | Received | Passes | Consistency |",
    "| --- | --- | ---: | ---: | ---: | --- |",
    ...analysis.cases.map((item) =>
      "| " + item.caseId + " | " + item.category +
      " | " + item.trials + " | " + item.received + " | " +
      item.passes + " | " + item.consistency + " |"
    ),
    "",
    "## Research evidence limitations",
    "",
    "- All planned tasks attempted: " +
      (analysis.evidence.attemptedAll ? "yes" : "no"),
    "- All planned responses received: " +
      (analysis.evidence.receivedAll ? "yes" : "no"),
    "- Repeated trial evidence: " +
      (analysis.evidence.repeatedTrials ? "yes" : "no"),
    "- Independent model identity verification: no",
    "- Supports a verified model performance claim: no",
    "",
    "### Explicit caveats",
    "",
    ...analysis.caveats.map((caveat) => "- " + caveat),
    "",
    analysis.summary.received === 0
      ? "No model responses were collected. This is a dry-run or " +
        "incomplete collection, not an empirical accuracy result."
      : "Collected response scores use hand-authored, small-sample T22 " +
        "semantic oracles; mock outputs demonstrate the analysis harness, " +
        "not independently measured external-model performance.",
    "Single-trial results cannot establish repeatability. Repeated " +
      "trials do not establish reliability when collection is incomplete.",
    "Qualitative review should examine ambiguous prompts, reference " +
      "annotations, invalid operation types and semantic-miss cases.",
    "The four synthetic validator regressions remain separate from " +
      "all model-generation accuracy denominators.",
    "These descriptive counts do not establish statistical " +
      "significance, general model capability or educational outcomes.",
    "No timestamps, user prompts, raw responses, credentials or " +
      "private source scenes are exported.",
    "",
  ];
  return lines.join("\n");
}
