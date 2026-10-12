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

## T22-C — deterministic evaluation reports (GREEN committed)

The report generator `lib/aiEvaluationReport.ts` now creates publication-
ready **Markdown** and machine-readable **JSON** from the existing T22
evaluator. It performs no model calls, scene edits or user approvals.

- `dot-ai-evaluation-report-v1` identifies the report schema; the frozen
  `dot-ai-benchmark-v1` identifies the evaluation fixture version.
- `createDotAiEvaluationReport()` always labels its hand-authored source
  results as `synthetic-reference`, not as empirical AI capability.
- Externally supplied model responses are accepted only with explicit
  `external-model` provenance (bounded model name and run ID), and only
  when responses for **all 20 fixture IDs** are present. Missing responses,
  unknown IDs and non-string responses are rejected.
- Category summary, overall summary and case-level failure classifications
  derive directly from `evaluateDotAiSuite`; accepted-case intent metrics
  exclude rejection-only fixtures.
- `serializeDotAiEvaluationJson(report)` exports pretty, stable JSON.
  `formatDotAiEvaluationMarkdown(report)` exports a stable human-readable
  comparison containing failing-case IDs and category breakdowns.
- Outputs intentionally omit model response bodies, scripts, prompts,
  credentials, ambient timestamps, and machine-specific paths.

T22-C RED was confirmed locally on October 12, 2026 with all **14 tests
failing at intentional placeholders**. The GREEN implementation is committed
to the feature branch and awaits local verification.

## T22 offline report export

Generate the complete `dot-ai-benchmark-v1` **synthetic reference** report
with one command, without an API key or a running Next.js server:

    npm run report:t22

The exporter writes only:

    reports/t22/dot-ai-evaluation-v1.json
    reports/t22/dot-ai-evaluation-v1.md

The generated folder is excluded by `.gitignore`. Reports are deterministic:
repeat runs of an unchanged benchmark produce identical contents, with no
generated timestamps, prompts, model response bodies or credentials.

To choose a different output directory, such as a temporary academic archive:

    npm run report:t22 -- --output-dir ./my-results

The exporter loads T22 modules through Vite's local TypeScript loader already
installed with Vitest. No provider request is made, and it does not change
live scenes or the T20 manual approval path. The exporter produces **reference
fixtures only**: external-model scores require a separately controlled run
with complete provenance, and are not accepted by this command.

Verify this additional exporter integration and all prior tests locally:

    npx vitest run tests/t22ReportExporter.test.ts
    npx vitest run
    npm run lint
    npx tsc --noEmit
    npm run build
    npm run report:t22
    git status

Expected automated suite after verification: 616 tests across 48 files.
The local report artifacts should not appear in `git status`.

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

Verified locally:
- T22-A evaluator GREEN: 578/578 tests across 44 files, ESLint,
  TypeScript and production build passed.
- T22-B benchmark GREEN: 597/597 tests across 46 files, ESLint,
  TypeScript and production build passed.
- T22-C reports RED: 14 intentional failures.

T22-C GREEN was verified locally: 611/611 tests across 47 files, ESLint, TypeScript and build succeeded. The exporter and its end-to-end tests are now committed. Verify before any pull request:

    git pull origin feature/t22-ai-evaluation-harness
    npx vitest run tests/t22EvaluationReport.test.ts
    npx vitest run
    npm run lint
    npx tsc --noEmit
    npm run build
    git status

Expected after verification: 611 tests across 47 files. Once green, consider
an optional offline CLI exporter and submit a PR **to development**.
Never modify `main` or merge without the repository owner's explicit
approval.
