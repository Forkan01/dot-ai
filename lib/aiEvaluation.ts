import type { ShapeType } from "@/lib/dotEngine";
import type { EditableScene } from "@/lib/sceneEditor";
import type { ObjectPosition } from "@/lib/visualObjects";

/**
 * T22 — deterministic, offline evaluation of T20/T21 AI scene proposals.
 *
 * The evaluation *never* calls a model, executes a scene edit, or logs the
 * model's raw response. It only parses and previews within T20's boundaries.
 */
export type DotAiEvaluationAssertion =
  | {
      readonly kind: "added";
      readonly shape: ShapeType;
      readonly position: ObjectPosition;
      readonly tolerance?: number;
    }
  | {
      readonly kind: "moved";
      readonly id: string;
      readonly position: ObjectPosition;
      readonly tolerance?: number;
    }
  | { readonly kind: "deleted"; readonly id: string }
  | { readonly kind: "preserved"; readonly id: string }
  | { readonly kind: "object-count"; readonly count: number }
  | {
      readonly kind: "change-count";
      readonly added: number;
      readonly changed: number;
      readonly removed: number;
    };

export type DotAiEvaluationExpectation =
  | {
      readonly outcome: "accept";
      readonly assertions: readonly DotAiEvaluationAssertion[];
    }
  | {
      readonly outcome: "reject";
      readonly failure: "invalid-plan" | "invalid-operation";
    };

export interface DotAiEvaluationCase {
  readonly id: string;
  readonly prompt: string;
  readonly editor: EditableScene;
  readonly width: number;
  readonly height: number;
  readonly response: string;
  readonly expected: DotAiEvaluationExpectation;
}

export type DotAiEvaluationOutcome =
  | "accepted"
  | "invalid-plan"
  | "invalid-operation";

export interface DotAiEvaluationResult {
  readonly id: string;
  readonly expectedOutcome: "accept" | "reject";
  readonly actualOutcome: DotAiEvaluationOutcome;
  readonly planValid: boolean;
  readonly executable: boolean;
  /** null for rejection cases; 0..1 for expected accepted cases. */
  readonly intentScore: number | null;
  readonly checks: readonly {
    readonly kind: DotAiEvaluationAssertion["kind"];
    readonly passed: boolean;
  }[];
  readonly passed: boolean;
}

export interface DotAiEvaluationSummary {
  readonly total: number;
  readonly passed: number;
  readonly failed: number;
  readonly passRate: number;
  readonly planValidityRate: number;
  readonly executableRate: number;
  /** Mean score for expected accepted cases; null if none exist. */
  readonly meanIntentScore: number | null;
}

export interface DotAiEvaluationSuiteResult {
  readonly cases: readonly DotAiEvaluationResult[];
  readonly summary: DotAiEvaluationSummary;
}

/** RED: evaluates validity, scene feasibility and explicit semantic assertions. */
export function evaluateDotAiCase(
  _candidate: DotAiEvaluationCase
): DotAiEvaluationResult {
  throw new Error("T22 RED: implement deterministic proposal evaluation");
}

/** RED: aggregates a bounded suite without accessing the model or the network. */
export function evaluateDotAiSuite(
  _cases: readonly DotAiEvaluationCase[]
): DotAiEvaluationSuiteResult {
  throw new Error("T22 RED: implement offline evaluation suite");
}
