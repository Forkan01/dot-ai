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

Expected GREEN suite: **645 tests across 50 files**. This has not yet
been confirmed locally. No API credentials or model calls are required.

A separate server-only, explicitly activated provider adapter can be added
after the mock collector is verified. Real API requests may incur charges
and require express user approval and a configured provider budget. The T21
development-only gateway is for the UI; never repurpose a public route as a
batch API.

**T23-C — Empirical scoring/reporting**

Compare each of the 16 true generative responses with its sealed frozen
oracle via T22. Treat malformed responses and generation failures as
separate failure classes. Keep denominators transparent. Report the four
offline validator checks separately. Generate reproducible local JSON and
Markdown with clear model provenance, trial labels and limitations.
Do not label mixed synthetic/reference results as real-model measurements.

**T23-D — Experimental analysis**

Compare controlled runs and repeat trials, inspect qualitative failures,
document uncertain or ambiguous prompt labels, and produce material suitable
for the 8-ECTS Project Work and potential Bachelor Thesis evaluation.

## Branch policy

T23 is built on feature/t23-controlled-model-evaluation based on development.
T22 is merged into development. Do not touch main; create a PR to development
only after user-verified tests. Do not merge without explicit approval.
