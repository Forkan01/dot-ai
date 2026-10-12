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

Expected if no regressions: **630 tests across 49 files**. This estimate
is based on the preceding 616-test baseline plus 14 T23-A tests;
verification must still be performed locally.

## Next planned subphases

**T23-B — Controlled model collection**

Implement a separate, server-only, expressly opt-in provider adapter/runner
with injected mock transport for tests, sequential and capped requests,
timeouts, and no autonomous editing. Default is dry-run. Real API requests
may incur costs and require explicit user activation, a securely configured
key and an account-level budget limit. The T21 development-only gateway is
for the UI; do not silently repurpose a public app route as a batch
experiment API.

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
