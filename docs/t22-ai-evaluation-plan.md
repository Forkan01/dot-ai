# T22 — DOT AI Evaluation Harness (8-ECTS Project Work)

## Goal

Measure how reliably an AI model's proposed DOT command plan satisfies
pre-annotated visual-scene tasks, using the existing T19 parser and T20
non-destructive preview pipeline.

**Core academic question:** Given a prompt and an initial DOT scene, can a
model produce a format-valid, executable plan whose **resulting scene**
matches explicit human-written expectations?

This harness is **offline and provider-independent**. It evaluates supplied
model response strings. It does not call OpenAI, need a key, apply commands
to the live workspace, or implement an autonomous editing agent.

## T22 milestones

- **T22-A — Evaluator core (RED → GREEN):** parse/preview proposals
  using T20, verify shape/position/identity assertions, distinguish invalid
  schema from valid-but-unexecutable commands, and aggregate results.
- **T22-B — Benchmark fixtures:** a versioned, readable dataset of prompt,
  starting-scene, proposed response and expected scene effects, covering
  create/move/delete, multi-step generation, malformed JSON, hostile output,
  unknown IDs and incomplete semantics. All fixture expectations are curated.
- **T22-C — Repeatable reports:** deterministic summary output (JSON
  and/or CLI) with category-level breakdown, failing-case IDs and provenance
  for a later academic evaluation. No network calls in unit tests.
- **T22-D — Optional real-model comparison:** only after local API opt-in,
  collect model-produced responses separately from this scoring code, retain
  model/version/settings and annotate expected results. Provider costs and
  reproducibility limitations must be disclosed.

## Evaluation contract

Each benchmark case contains:

- A stable unique ID and natural-language prompt.
- A full **source EditableScene** with its T20 particle/group state and
  fixed viewport; evaluation must never mutate this input.
- A **response string** in the existing `dot-ai-plan` JSON format.
- An **expected outcome**:
  - `accept`: explicit checks for added shape + normalized position,
    moved ID + position, deleted/preserved ID, final object count, and/or
    added/changed/removed counts.
  - `reject`: the expected failure category, either `invalid-plan`
    (bad envelope or T19 grammar) or `invalid-operation` (well-formed plan
    that cannot be previewed against the source scene).

The evaluator returns:

- **Plan valid?** T20 JSON + command syntax accepted.
- **Executable?** T20 scene dry run accepted, with no live mutation.
- **Intent score:** fraction of explicit semantic assertions satisfied,
  *only for cases expected to be accepted*; 0 for an accepted-target case
  that fails parsing or preview, null for rejected-target cases.
- **Case passed?** All accepted-target assertions match, or the requested
  rejection category matches exactly.
- **Suite summary:** case pass rate, plan validity rate, executable rate,
  and average intent score over accepted-target cases. Empty denominators
  do not become 100%.

All rates use the **entire suite** as their denominator, except mean intent
score, which uses only cases with an expected accepted proposal. Rejection
cases must *not* artificially increase the measured semantic generation
score. An empty suite returns 0 for rates and null for mean intent.

## T22-B frozen benchmark v1 (synthetic examples)

The fixture catalog is `lib/aiBenchmark.ts`, published in code as
`DOT_AI_BENCHMARK_VERSION = "dot-ai-benchmark-v1"`.
`DOT_AI_BENCHMARK_V1` contains exactly 20 hand-annotated prompts and example
responses with stable IDs and independent 800×600 starting scenes:

- Creation: 4 cases, including dot, circle, square and triangle.
- Transformation: 4 cases, including move, scale and rotation in degrees.
- Deletion: 3 cases, including selective and complete object removal.
- Composition: 3 cases, including multiple primitives and mixed edits.
- Rejection: 4 cases (3 invalid-plan, 1 invalid-operation).
- Semantic failure: 2 syntactically valid, executable, but wrong examples.

Each accepted example is checked against the resulting scene, not the
literal command string. Scale uses an explicitly bounded numeric tolerance;
rotation uses modular 360-degree equivalence and a degree tolerance.
Deleted and preserved objects are checked by stable IDs.

To construct independent evaluation cases, call
`createDotAiBenchmarkCases()`. To compare responses obtained from a
separately controlled model experiment, supply an ID-to-text map to
`createDotAiBenchmarkCases({ "<case-id>": "<provider-response>" })`.
Unknown IDs and nontext replacements are rejected. The fixture catalog,
oracle criteria and results do not include provider credentials or network
calls.

**Important:** The built-in synthetic reference set intentionally yields
18 of 20 passing examples, 17 format-valid plans, 16 executable plans,
and a mean accepted-case intent score of 0.875. These are known test
expectations deliberately authored for the harness, **not an AI-model
performance measurement**, and must never be presented as empirical model
accuracy.

## T22-C — report contract (RED phase)

The next phase converts deterministic T22-A/B evaluations into publication-ready
outputs without performing any model calls. The `lib/aiEvaluationReport.ts`
interface defines:

- `dot-ai-evaluation-report-v1` schema version plus the frozen benchmark
  version, so independent experiment runs can be compared.
- Explicit source provenance: `synthetic-reference` for built-in fixtures,
  or `external-model` with a bounded model name and run ID.
- A strict **complete 20-response requirement** for external-model reports.
  Partially replaced fixture sets must never masquerade as empirical data.
- Overall metrics, category metrics, and case-level failure classifications.
- Stable JSON and human-readable Markdown containing no raw prompts, scripts,
  secrets, generated timestamps or unbounded provider response bodies.
- Human-readable warnings that reference fixtures are synthetic and are
  **not** measurements of any real model's performance.

Before implementing the report engine, verify the T22-C RED tests:

    git pull origin feature/t22-ai-evaluation-harness
    npx vitest run tests/t22EvaluationReport.test.ts

The new functions currently throw explicit T22-C RED errors. After RED
verification, implement the report, verify GREEN, then add an offline
command-line export workflow if needed. Production AI use remains disabled.

## Interpretation and limitations

These are **deterministic fixture-based metrics**, not proof that the
model understands every natural-language instruction, produces good visual
designs, or is safe in every setting. The assertions capture only outcomes
explicitly written into a particular fixture. Human review remains required,
and the existing T20 Preview → Approve → Apply workflow is unchanged.

A high plan-validity score can coexist with low intent correctness: a
syntactically valid command may generate the wrong shape or placement.
Similarly, a plan can be valid but unexecutable against a particular scene,
such as deleting a nonexistent ID. Rejection pass rates should be reported
separately from accepted-task semantic performance.

For later thesis-grade experiments, freeze fixture data, disclose inclusion
criteria, label ambiguous prompts, record the AI provider/model/version and
sampling parameters, compare against baselines, run multiple trials for
stochastic models, and report confidence intervals. No claims about actual
model quality can be made from mocked reference outputs alone.

## Development workflow

Branch: `feature/t22-ai-evaluation-harness`, based on `development`.

T22-A RED was verified locally on October 12, 2026: 24 expected test
failures and one incidental passing assertion (the RED placeholder threw an
error). T22-A GREEN implementation is now committed; its success still needs
local verification. Run:

    npx vitest run tests/t22AiEvaluation.test.ts tests/t22AiEvaluationSuite.test.ts
    npx vitest run
    npm run lint
    npx tsc --noEmit
    npm run build
    git status

T22-A GREEN was locally verified: 578 of 578 tests passed across
44 test files, ESLint, TypeScript and production build passed and the working
tree was clean. T22-B RED was also confirmed: 16 expected failures and three
incidental passes across 19 new tests.

The T22-B implementation is now committed but still needs local GREEN checks:

    git pull origin feature/t22-ai-evaluation-harness
    npx vitest run tests/t22TransformAssertions.test.ts tests/t22Benchmark.test.ts
    npx vitest run
    npm run lint
    npx tsc --noEmit
    npm run build
    git status

Once the tests pass, continue with T22-C repeatable reporting, then submit
the PR **to development**. Never modify `main` or merge without the
repository owner's explicit approval.
