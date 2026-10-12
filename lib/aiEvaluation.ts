import { parseDotAiPlan, previewDotAiPlan } from "@/lib/aiCommandAdapter";
import type { ShapeType } from "@/lib/dotEngine";
import type { EditableScene } from "@/lib/sceneEditor";
import type { ObjectPosition, VisualObject } from "@/lib/visualObjects";

/**
 * T22 — deterministic, offline evaluation of T20/T21 AI scene proposals.
 *
 * No model calls, API keys, writes to the live editor or automatic approvals.
 * All scene edits are simulated by T20's transactional preview.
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
  | {
      readonly kind: "scaled";
      readonly id: string;
      readonly scale: number;
      readonly tolerance?: number;
    }
  | {
      readonly kind: "rotated";
      readonly id: string;
      readonly degrees: number;
      readonly toleranceDegrees?: number;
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

const MAX_CASES = 64;
const MAX_ASSERTIONS = 32;
const SHAPES: readonly ShapeType[] = [
  "dot", "circle", "square", "line", "triangle",
];
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;

function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError("Invalid benchmark input");
  }
  return value as Record<string, unknown>;
}

function exactFields(
  value: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[] = []
): void {
  const allowed = new Set([...required, ...optional]);
  if (required.some((key) => !Object.prototype.hasOwnProperty.call(value, key)) ||
      Object.keys(value).some((key) => !allowed.has(key))) {
    throw new RangeError("Unexpected or missing benchmark fields");
  }
}

function safeCount(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) && value >= 0;
}

function safePosition(value: unknown): void {
  const position = record(value);
  exactFields(position, ["x", "y"]);
  if (
    typeof position.x !== "number" ||
    typeof position.y !== "number" ||
    !Number.isFinite(position.x) ||
    !Number.isFinite(position.y) ||
    position.x < 0 || position.x > 1 ||
    position.y < 0 || position.y > 1
  ) {
    throw new RangeError("Benchmark positions must be normalized");
  }
}

function safeTolerance(value: unknown): void {
  if (
    value !== undefined &&
    (typeof value !== "number" || !Number.isFinite(value) ||
      value < 0 || value > 1)
  ) {
    throw new RangeError("Invalid benchmark coordinate tolerance");
  }
}

function validateAssertion(value: unknown): DotAiEvaluationAssertion {
  const assertion = record(value);
  switch (assertion.kind) {
    case "added":
      exactFields(assertion, ["kind", "shape", "position"], ["tolerance"]);
      if (!SHAPES.includes(assertion.shape as ShapeType)) {
        throw new RangeError("Unknown benchmark primitive");
      }
      safePosition(assertion.position);
      safeTolerance(assertion.tolerance);
      break;
    case "moved":
      exactFields(assertion, ["kind", "id", "position"], ["tolerance"]);
      if (typeof assertion.id !== "string" || !ID_PATTERN.test(assertion.id)) {
        throw new RangeError("Invalid benchmark object ID");
      }
      safePosition(assertion.position);
      safeTolerance(assertion.tolerance);
      break;
    case "scaled":
      exactFields(assertion, ["kind", "id", "scale"], ["tolerance"]);
      if (typeof assertion.id !== "string" || !ID_PATTERN.test(assertion.id)) {
        throw new RangeError("Invalid benchmark object ID");
      }
      if (typeof assertion.scale !== "number" ||
        !Number.isFinite(assertion.scale) || assertion.scale <= 0) {
        throw new RangeError("Invalid benchmark target scale");
      }
      safeTolerance(assertion.tolerance);
      break;
    case "rotated":
      exactFields(assertion, ["kind", "id", "degrees"], ["toleranceDegrees"]);
      if (typeof assertion.id !== "string" || !ID_PATTERN.test(assertion.id)) {
        throw new RangeError("Invalid benchmark object ID");
      }
      if (typeof assertion.degrees !== "number" ||
        !Number.isFinite(assertion.degrees)) {
        throw new RangeError("Invalid benchmark rotation");
      }
      if (assertion.toleranceDegrees !== undefined &&
        (typeof assertion.toleranceDegrees !== "number" ||
          !Number.isFinite(assertion.toleranceDegrees) ||
          assertion.toleranceDegrees < 0 ||
          assertion.toleranceDegrees > 180)) {
        throw new RangeError("Invalid benchmark rotation tolerance");
      }
      break;
    case "deleted":
    case "preserved":
      exactFields(assertion, ["kind", "id"]);
      if (typeof assertion.id !== "string" || !ID_PATTERN.test(assertion.id)) {
        throw new RangeError("Invalid benchmark object ID");
      }
      break;
    case "object-count":
      exactFields(assertion, ["kind", "count"]);
      if (!safeCount(assertion.count)) {
        throw new RangeError("Invalid benchmark object count");
      }
      break;
    case "change-count":
      exactFields(assertion, ["kind", "added", "changed", "removed"]);
      if (
        !safeCount(assertion.added) ||
        !safeCount(assertion.changed) ||
        !safeCount(assertion.removed)
      ) {
        throw new RangeError("Invalid benchmark change counts");
      }
      break;
    default:
      throw new RangeError("Unsupported benchmark assertion");
  }
  return assertion as unknown as DotAiEvaluationAssertion;
}

function validateCase(value: DotAiEvaluationCase): void {
  const candidate = record(value);
  exactFields(candidate,
    ["id", "prompt", "editor", "width", "height", "response", "expected"]
  );
  if (typeof candidate.id !== "string" || !ID_PATTERN.test(candidate.id)) {
    throw new RangeError("Benchmark case requires a stable valid ID");
  }
  if (
    typeof candidate.prompt !== "string" ||
    candidate.prompt.trim().length === 0 ||
    candidate.prompt.length > 1000
  ) {
    throw new RangeError("Benchmark prompt must contain 1–1000 characters");
  }
  if (
    typeof candidate.width !== "number" ||
    typeof candidate.height !== "number" ||
    !Number.isFinite(candidate.width) || candidate.width <= 0 ||
    !Number.isFinite(candidate.height) || candidate.height <= 0
  ) {
    throw new RangeError("Benchmark viewport must be finite and positive");
  }
  if (typeof candidate.response !== "string") {
    throw new RangeError("Benchmark model response must be text");
  }
  const expected = record(candidate.expected);
  if (expected.outcome === "accept") {
    exactFields(expected, ["outcome", "assertions"]);
    if (!Array.isArray(expected.assertions) ||
        expected.assertions.length === 0 ||
        expected.assertions.length > MAX_ASSERTIONS) {
      throw new RangeError("Accepted benchmark needs 1–32 assertions");
    }
    expected.assertions.forEach(validateAssertion);
  } else if (expected.outcome === "reject") {
    exactFields(expected, ["outcome", "failure"]);
    if (
      expected.failure !== "invalid-plan" &&
      expected.failure !== "invalid-operation"
    ) {
      throw new RangeError("Invalid expected failure category");
    }
  } else {
    throw new RangeError("Unknown benchmark expected outcome");
  }
  // The source scene is never coerced, modified or serialized into results.
  if (!candidate.editor || typeof candidate.editor !== "object") {
    throw new RangeError("Benchmark source editor is required");
  }
}

function positionsMatch(
  actual: ObjectPosition,
  wanted: ObjectPosition,
  tolerance = 0
): boolean {
  return Math.hypot(actual.x - wanted.x, actual.y - wanted.y) <= tolerance;
}

function unchanged(a: VisualObject, b: VisualObject): boolean {
  return a.id === b.id && a.shape === b.shape && a.label === b.label &&
    a.scale === b.scale && a.rotation === b.rotation &&
    a.position.x === b.position.x && a.position.y === b.position.y;
}

/**
 * Compare repeated "added" assertions using maximum bipartite matching.
 * One object can satisfy at most one assertion; ordering of created objects
 * must not affect the score.
 */
function addedMatches(
  assertions: readonly DotAiEvaluationAssertion[],
  added: readonly VisualObject[]
): Map<number, boolean> {
  const indexes = assertions.flatMap((assertion, index) =>
    assertion.kind === "added" ? [index] : []
  );
  const owner = new Map<number, number>();

  function tryMatch(index: number, visited: Set<number>): boolean {
    const requirement = assertions[index];
    if (requirement.kind !== "added") return false;
    for (let j = 0; j < added.length; j++) {
      const actual = added[j];
      if (
        visited.has(j) ||
        actual.shape !== requirement.shape ||
        !positionsMatch(actual.position, requirement.position,
          requirement.tolerance)
      ) continue;
      visited.add(j);
      const current = owner.get(j);
      if (current === undefined || tryMatch(current, visited)) {
        owner.set(j, index);
        return true;
      }
    }
    return false;
  }

  indexes.forEach((index) => tryMatch(index, new Set<number>()));
  const matched = new Set(owner.values());
  return new Map(indexes.map((index) => [index, matched.has(index)]));
}

function checksForProposal(
  candidate: DotAiEvaluationCase,
  proposed: EditableScene,
  changes: {
    readonly addedObjectIds: readonly string[];
    readonly changedObjectIds: readonly string[];
    readonly removedObjectIds: readonly string[];
  }
): DotAiEvaluationResult["checks"] {
  if (candidate.expected.outcome !== "accept") return [];
  const before = new Map(candidate.editor.scene.objects.map((o) => [o.id, o] as const));
  const after = new Map(proposed.scene.objects.map((o) => [o.id, o] as const));
  const additions = proposed.scene.objects.filter((o) => !before.has(o.id));
  const matched = addedMatches(candidate.expected.assertions, additions);

  return candidate.expected.assertions.map((assertion, index) => {
    let passed = false;
    switch (assertion.kind) {
      case "added":
        passed = matched.get(index) === true;
        break;
      case "moved": {
        const old = before.get(assertion.id);
        const current = after.get(assertion.id);
        passed = old !== undefined && current !== undefined &&
          (old.position.x !== current.position.x ||
            old.position.y !== current.position.y) &&
          positionsMatch(current.position, assertion.position, assertion.tolerance);
        break;
      }
      case "scaled": {
        const old = before.get(assertion.id);
        const current = after.get(assertion.id);
        passed = old !== undefined && current !== undefined &&
          old.scale !== current.scale &&
          Math.abs(current.scale - assertion.scale) <=
            (assertion.tolerance ?? 1e-10);
        break;
      }
      case "rotated": {
        const old = before.get(assertion.id);
        const current = after.get(assertion.id);
        if (old !== undefined && current !== undefined &&
            old.rotation !== current.rotation) {
          const degrees = current.rotation * (180 / Math.PI);
          // Rotations are circular: 450° is visually identical to 90°.
          const difference = ((degrees - assertion.degrees + 180) % 360 + 360) % 360 - 180;
          passed = Math.abs(difference) <=
            (assertion.toleranceDegrees ?? 1e-9);
        }
        break;
      }
      case "deleted":
        passed = before.has(assertion.id) && !after.has(assertion.id);
        break;
      case "preserved": {
        const old = before.get(assertion.id);
        const current = after.get(assertion.id);
        passed = old !== undefined && current !== undefined &&
          unchanged(old, current);
        break;
      }
      case "object-count":
        passed = proposed.scene.objects.length === assertion.count;
        break;
      case "change-count":
        passed = changes.addedObjectIds.length === assertion.added &&
          changes.changedObjectIds.length === assertion.changed &&
          changes.removedObjectIds.length === assertion.removed;
        break;
    }
    return { kind: assertion.kind, passed };
  });
}

/**
 * Distinguish response syntax (planValid) from feasibility against the
 * exact source scene (executable), then measure explicit semantic checks.
 * Unknown AI text is never included in the returned evaluation report.
 */
export function evaluateDotAiCase(
  candidate: DotAiEvaluationCase
): DotAiEvaluationResult {
  validateCase(candidate);
  const expected = candidate.expected;
  const expectedOutcome = expected.outcome;

  let actualOutcome: DotAiEvaluationOutcome = "invalid-plan";
  let planValid = false;
  let executable = false;
  let checks: DotAiEvaluationResult["checks"] = [];

  try {
    const parsed = parseDotAiPlan(candidate.response);
    planValid = true;
    try {
      const preview = previewDotAiPlan(
        candidate.editor, parsed, candidate.width, candidate.height
      );
      executable = true;
      actualOutcome = "accepted";
      checks = checksForProposal(candidate, preview.proposed, preview.changes);
    } catch {
      actualOutcome = "invalid-operation";
    }
  } catch {
    actualOutcome = "invalid-plan";
  }

  if (expected.outcome === "reject") {
    return {
      id: candidate.id,
      expectedOutcome,
      actualOutcome,
      planValid,
      executable,
      intentScore: null,
      checks: [],
      passed: actualOutcome === expected.failure,
    };
  }

  if (checks.length === 0) {
    checks = expected.assertions.map(({ kind }) => ({ kind, passed: false }));
  }
  const intentScore =
    checks.filter((check) => check.passed).length / checks.length;

  return {
    id: candidate.id,
    expectedOutcome,
    actualOutcome,
    planValid,
    executable,
    intentScore,
    checks,
    passed: executable && checks.every((check) => check.passed),
  };
}

/** Aggregates the same bounded, input-order-preserving offline suite. */
export function evaluateDotAiSuite(
  cases: readonly DotAiEvaluationCase[]
): DotAiEvaluationSuiteResult {
  if (!Array.isArray(cases) || cases.length > MAX_CASES) {
    throw new RangeError("Evaluation suite limit is 64 cases");
  }

  const seen = new Set<string>();
  for (const candidate of cases) {
    validateCase(candidate);
    if (seen.has(candidate.id)) {
      throw new RangeError("Duplicate benchmark case ID");
    }
    seen.add(candidate.id);
  }

  const results = cases.map(evaluateDotAiCase);
  const total = results.length;
  const passed = results.filter((result) => result.passed).length;
  const valid = results.filter((result) => result.planValid).length;
  const executable = results.filter((result) => result.executable).length;
  const scored = results.filter((result) => result.intentScore !== null);
  const intentTotal = scored.reduce(
    (sum, result) => sum + (result.intentScore ?? 0), 0
  );

  return {
    cases: results,
    summary: {
      total,
      passed,
      failed: total - passed,
      passRate: total === 0 ? 0 : passed / total,
      planValidityRate: total === 0 ? 0 : valid / total,
      executableRate: total === 0 ? 0 : executable / total,
      meanIntentScore: scored.length === 0 ? null : intentTotal / scored.length,
    },
  };
}
