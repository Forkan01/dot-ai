# T23 — Controlled Real-Model Evaluation

## Research objective

Evaluate whether a specified AI model translates a user's DOT visual request
into a syntactically valid, scene-executable and semantically correct DOT plan.

**Do not use T22's 20 reference-example results as empirical model accuracy.**
Those examples are hand authored and the 90% result is a harness self-check.

T23 separates **scene generation** from **validator resilience**:
- **16 generation cases** in T22 v1 have an expected outcome of acceptance.
  These are valid prompts for an AI to solve independently.
- **4 rejection cases** in T22 v1 contain predetermined bad model outputs.
  They assess T19/T20 validation independently and must not enter a
  model-generation success-rate denominator. The prompts of these four cases
  ask for rejection, not for scenes, so mixing them into model generation
  would produce scientifically misleading scores.

The 16 generation cases cover:
- 4 creation, 4 transformation, 3 deletion, 3 composition and 2 semantic
  tasks. The built-in **example** responses to the last two tasks are
  deliberately wrong, but the actual model should attempt the real task.
  The model never receives a reference response or an answer oracle.

## Experimental protocol

A recorded experiment should specify:
- The exact frozen benchmark version (dot-ai-benchmark-v1).
- The provider/model ID and unique experiment run ID.
- Repetition count (1–3) and request ceiling (max 48).
- Constant system instructions and semantic scene context from the T20
  buildDotAiRequest function.
- Each original case ID and unique (case ID, trial number) sample ID.
- Whether each request completed, failed provider validation, or failed to
  execute; never silently replace failed outputs with synthetic references.
- Distinct metrics for parsing validity, preview executability, accepted-
  target intent score and total success, with trial/sample denominators.
- Reproducibility conditions: model/version, generation settings actually
  accepted by the model, repeated runs, and any reported token usage/costs
  where available. Do not invent determinism or fixed-seed support.

Study results should state the **limitations** of a small, hand-annotated
16-prompt benchmark. Controlled evaluation is not equivalent to broad model
capability, security, accessibility or educational-outcome evaluation.

## T23-A — Experiment protocol (RED → GREEN)

Files: lib/aiExperimentProtocol.ts, tests/t23ExperimentProtocol.test.ts.

The planned prepareDotAiExperiment(options) function must produce only a
**provider-independent study manifest** — not responses. It reuses the frozen
T22 tasks and prepares T20 requests without revealing expected assertions,
example scripts, internal particles, live dot positions or credentials.
Every task ID and trial number must be deterministic. No calls, writes
or scene edits occur.

Limits:
- Model and run ID must be bounded safe identifiers.
- Only explicitly documented options are accepted.
- Trials: 1 to 3; 16 generation cases each.
- The request cap is explicitly checked; total planned requests cannot
  exceed 48. Planning does not authorize billing.
- The four validator-only fixture IDs appear separately, not in generation
  tasks.
- No API keys, provider fetch URLs or live-execution switches are accepted.

T23-A RED was confirmed locally on October 12, 2026: **12 intentional
failures and 2 passing rejection tests** across 14 tests. The GREEN
implementation was committed to the feature branch after this result.

Verify GREEN on the same branch:

    git pull origin feature/t23-controlled-model-evaluation
    npx vitest run tests/t23ExperimentProtocol.test.ts
    npx vitest run
    npm run lint
    npx tsc --noEmit
    npm run build
    git status

T23-A GREEN was verified locally on October 13, 2026: **630 / 630 tests
across 49 files**; ESLint, TypeScript, production build and Git status all
passed. The feature branch was clean.

## Next planned subphases

**T23-B — Controlled model collection (RED → GREEN)**

New files: lib/aiExperimentCollector.ts and
tests/t23ExperimentCollector.test.ts.

The collection engine is provider-independent, accepts an injected provider
callback, and **defaults to dry-run**. Merely providing a callback cannot
trigger calls. The collect mode requires a separate explicit authorization
flag. This authorization is a testable software guard, **not** approval by
the repository owner for any real, billable API operation.

Safety and repeatability contract:
- Validate that a supplied study manifest exactly matches a freshly
  reconstructed T23-A study before any provider call, including the
  frozen 16-case generation population and 1–3 trial limit.
- At most one request at a time, in deterministic trial-major order;
  no automatic retries; stop after cancellation or timeout.
- Validate per-request time limits and cap output size at 16,384 characters.
  Invalid/nontext responses and provider exceptions get bounded failure
  labels; upstream exception messages are not echoed.
- Keep full received model text **in private in-memory storage** for later
  T23-C scoring, not in JSON-stringifiable metadata. A deliberate accessor
  retrieves a received sample by its exact ID.
- Never call a model, fetch a network endpoint, apply scenes, write files,
  or store credentials from this module by itself.

T23-B RED was confirmed locally on October 13, 2026: **14 intentional
failures and 1 incidental passing rejection test** across 15 tests.
The GREEN collector implementation has now been committed and requires
local verification.

    git pull origin feature/t23-controlled-model-evaluation
    npx vitest run tests/t23ExperimentCollector.test.ts
    npx vitest run
    npm run lint
    npx tsc --noEmit
    npm run build
    git status

T23-B GREEN was verified locally on October 13, 2026: **645/645
tests across 50 files**, TypeScript and production build passed, ESLint was
clean following the timeout-declaration fix, and Git status was clean.
No API credentials or live-model calls were required.

A separate server-only, explicitly activated provider adapter can be added
after the mock collector is verified. Real API requests may incur charges
and require express user approval and a configured provider budget. The T21
development-only gateway is for the UI; never repurpose a public route as a
batch API.

**T23-C — Collected-response scoring and reporting (RED → GREEN)**

Files: lib/aiExperimentScoring.ts, tests/t23ExperimentScoring.test.ts,
tests/t23ExperimentReporting.test.ts. The first implementation is
intentionally RED.

Use the 16 generation fixtures and their isolated T22 assertions as
the evaluation oracle, with one fresh scene per (case ID, trial).
Never include the four synthetic rejection tests in any model-generation
success-rate denominator; report them only under a separate
synthetic-validator-regression section.

Treat outcomes distinctly:
- Dry-run: zero attempted, zero responses, no claimed accuracy percentage.
- Provider errors, timeout and cancellation: count as attempted collection
  failures, but cannot be scored as if a scene response existed.
- Invalid/oversize/nontext callback output: collection failure.
- Received but malformed JSON/plan: T22 valid=false, executable=false,
  scene correctness=false; counted as a scored attempt.
- Well-formed plan but incorrect scene: T22 validity/executability recorded
  separately from intent correctness and full pass/fail.
- Unattempted tasks: skipped, tracked as coverage gap, never quietly given
  reference model responses.

Report precise denominators: attempted pass rate = passes / attempts
(null when attempts = 0), plan validity and executability rates =
passes / received text (null when received = 0), mean assertion/intent
fraction among scored responses, and coverage = attempted / planned.
Use per-category and per-trial summaries. These results are not directly
comparable to a fully completed run when collection is incomplete.

The raw provider strings from T23-B are accessible only for in-memory
T22 scoring and must **not** be in serialized JSON or Markdown. Separate
synthetic validation results remain explicitly labeled. The provenance
of an injected provider is always **unverified** at this stage, because
the callback might be a mock. Do not claim independent real-model accuracy.

T23-C RED was confirmed locally on October 13, 2026:
**15 intentional failures, 1 passing rejection test** across two files.
The GREEN implementation is now committed and pending local verification.

GREEN provides:
- Input consistency checks: frozen T23-A protocol, aligned sample IDs,
  counts, statuses, private in-memory response text and correct ordering.
- Fresh per-trial T22 source scenes and its immutable semantic assertions.
- Scoring only received model text; provider failures are unscored, while
  received but invalid DOT plans are scored as incorrect scene plans.
- Honest denominators: attempts/planned coverage, passes/attempts,
  valid/received, executable/received, and mean assertion score/received.
- Five generative category slices and independent trial slices.
- Explicitly separate four synthetic validator regression results.
- Versioned, deterministic JSON and academic Markdown with no raw model
  output, prompts, original scene data, credentials or timestamps.
- Unverified provider provenance: mock collection does not prove a real-model
  evaluation; further reproducibility controls are required for research use.

Verify GREEN locally on the T23 feature branch:

    git pull origin feature/t23-controlled-model-evaluation
    npx vitest run tests/t23ExperimentScoring.test.ts tests/t23ExperimentReporting.test.ts
    npx vitest run
    npm run lint
    npx tsc --noEmit
    npm run build
    git status

T23-C GREEN was verified locally on October 13, 2026:
**661/661 tests across 52 files**, ESLint, TypeScript, production build,
and Git status all clean. No API key or paid model call was used.

**T23-D — Experimental analysis and research limitations (RED → GREEN)**

Files: lib/aiExperimentAnalysis.ts,
tests/t23ExperimentAnalysis.test.ts, tests/t23ExperimentComparison.test.ts.
The first implementation is intentionally RED.

This phase interprets **collected-output evaluations**, never runs an API.
It recalculates T23-C scores from the authenticated in-memory collection;
no external model identity is independently established.

The experimental analysis must provide:
- A failure taxonomy with a strict, exhaustive nine-way partition:
  passed, invalid-plan, invalid-operation, semantic-miss, provider-error,
  invalid-response, timed-out, cancelled, skipped. The counts sum to
  planned experiment slots, not just received outputs.
- Per-case repeated-trial consistency: no-evidence, single-trial,
  incomplete, consistent-pass, consistent-fail, mixed. A single observation
  never establishes reproducibility; interrupted or failed collections
  must not be labelled consistent.
- Strict research readiness flags: attempted all, received all,
  has repeat trials, identity verification, and whether a verified model
  accuracy claim is supported. Identity verification remains **false**
  for injected providers, even when the mock is named like a real model.
- Explicit warnings for a small hand-authored benchmark, unverified
  provider identity, no model responses, gaps in attempts, missing
  responses, and only one trial.
- Optional **paired comparison** using the same frozen case IDs and
  trial indices, without treating missing responses as failures or
  filling them from references. Show both pass, left-only, right-only,
  neither pass and unscored counts. Do not claim statistically significant
  superiority from tiny, unverified benchmark runs.
- Deterministic metadata-only JSON and academically framed Markdown
  describing results, limitations and the need to review annotation
  ambiguity. Never export prompts, model output strings or credentials.

T23-D RED was verified locally on October 13, 2026:
**15 intentional failures and 1 passing rejection test**, across 16
tests in two test files. The GREEN functions have now been implemented
on the feature branch; they have **not yet been verified locally**.

The completed GREEN functions are:
- `analyzeDotAiExperiment`: strict T23-C rescoring, nine-way failure
  classification, sixteen stable case summaries, per-trial consistency,
  source limitations, and conservative evidence flags.
- `compareDotAiExperiments`: exact aligned (case ID, trial) pairing.
  Only pairs with two received/scored responses enter comparison metrics.
  No model winner or significance claim is produced.
- `serializeDotAiAnalysisJson`: deterministic metadata-only JSON.
- `formatDotAiAnalysisMarkdown`: descriptive academic research analysis,
  tables, caveats, and explicit mock-versus-real evidence distinction.

Verify GREEN locally:

    git pull origin feature/t23-controlled-model-evaluation
    npx vitest run tests/t23ExperimentAnalysis.test.ts tests/t23ExperimentComparison.test.ts
    npx vitest run
    npm run lint
    npx tsc --noEmit
    npm run build
    git status

Expected full suite: **677 tests across 54 files**, subject to local
confirmation. Neither RED nor GREEN requires provider credentials or real
model calls. A clean suite does not constitute real-model evaluation.

A separate explicitly authorized **live-model collection protocol** with
billing controls, provider metadata capture and independent evidence will
be needed before describing measured results as verified external-model
performance. Do not silently turn mock benchmarks into actual evidence.

## Branch policy

T23 is built on feature/t23-controlled-model-evaluation based on development.
T22 is merged into development. Do not touch main; create a PR to development
only after user-verified tests. Do not merge without explicit approval.
