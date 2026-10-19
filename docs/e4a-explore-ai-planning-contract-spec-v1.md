# DOT AI — E4-A Explore AI Planning Contract Specification v1

**Status: E4-A 100% USER-ACCEPTED (2026-10-19). 61/61 focused tests, 2,376/2,376 full tests in 149 files, warning-free lint, clean TypeScript, successful build and clean Git. Pure offline planning contract complete. E4-B planning approved; provider requests, UI integration, merge and deployment NOT authorized.**

## 1. Goal and accepted baseline

The user explicitly approved **E4-A specification and RED-test preparation only** after E3-G acceptance and the E3 completion review. Accepted Explore foundations: E1 lesson semantics, dot budgets and real particle groups; E2 camera viewpoints and guided teaching; E3-A through E3-G real-DOT interaction safety, E3-G user-confirmed eight browser checks. Previous full regression **2,315/2,315 tests in 147 files** (before a one-line stable hook dependency fix); dedicated E3-G **65/65 post-fix**, warning-free lint, TypeScript, production build and clean Git, all user-verified. E3-G interaction foundation is closed; Explore as a whole is not finished.

E4-A answers: **How can an eventual AI output become a bounded, inspectable, never-automatically-applied Explore *teaching proposal*?** It does NOT call a model, charge an API, add UI controls, produce a production lesson by itself, change accepted DOT animation, or claim factual accuracy. No physical internals/current-flow simulations are supported.

## 2. Narrowly supported offline intents

This E4-A v1 contract supports **exactly two** provider-independent intents:

1. **`explain-object`**: request a proposed explanation/question about one existing real semantic object in a **validated authored ExploreLessonV1**. The request binds exact trusted `lessonId` and `objectId`. The output contains *suggested unverified prose only*; it cannot change, delete or add objects, relations, canonical teaching, dots, camera or selection. The proposal is not authoritative teaching text.
2. **`propose-lesson`**: request a **new candidate** semantic Explore lesson (not the accepted `sun-earth-motion` or `circuit-components` fixture), plus matched camera viewpoints and guided teaching sequence. This is a *complete validated proposal bundle* using existing E1/E2 V1 contracts, not a committed scene or generated object internals. It can include only the currently supported 2D shapes (`dot/circle/square/line/triangle`), E1 relationships and E2 overview/focus steps. It cannot invent unsupported 3D, inside-object hierarchies or physics.

A later separately approved E4-B can connect a **server-only paid provider**; E4-C can wire preview and explicit approval to Explore. Neither is authorized in this task.

## 3. Typed pure API (new module, no current runtime importer)

```ts
export type ExploreAiPlanningModeV1 = "explain-object" | "propose-lesson";
export interface ExploreAiPlanningRequestV1 {
  readonly mode: ExploreAiPlanningModeV1;
  readonly lessonId: string | null;
  readonly objectId: string | null;
  readonly systemInstruction: string;
  readonly userMessage: string;
}
export interface ExploreAiExplainObjectProposalV1 {
  readonly format: "dot-explore-ai-proposal";
  readonly version: 1;
  readonly kind: "explain-object";
  readonly summary: string;
  readonly evidenceStatus: "unverified";
  readonly lessonId: string;
  readonly objectId: string;
  readonly explanation: string;
  readonly question: string;
}
export interface ExploreAiNewLessonProposalV1 {
  readonly format: "dot-explore-ai-proposal";
  readonly version: 1;
  readonly kind: "propose-lesson";
  readonly summary: string;
  readonly evidenceStatus: "unverified";
  readonly lesson: ExploreLessonV1;
  readonly viewpoints: ExploreViewpointSetV1;
  readonly sequence: ExploreTeachingSequenceV1;
}
export type ExploreAiPlanningProposalV1 =
  | ExploreAiExplainObjectProposalV1 | ExploreAiNewLessonProposalV1;
export interface ExploreAiPlanningPreviewV1 {
  readonly proposal: ExploreAiPlanningProposalV1;
  readonly requiresApproval: true;
  readonly warning: string;
}
export function buildExploreAiPlanningRequest(
  prompt: string,
  mode: ExploreAiPlanningModeV1,
  lesson?: ExploreLessonV1 | null,
  objectId?: string | null
): ExploreAiPlanningRequestV1;
export function parseExploreAiPlanningResponse(
  rawResponse: string,
  request: ExploreAiPlanningRequestV1
): ExploreAiPlanningProposalV1;
export function previewExploreAiPlanningResponse(
  rawResponse: string,
  request: ExploreAiPlanningRequestV1
): ExploreAiPlanningPreviewV1;
```

The return types must be detached copies, with no input object/array references. Exact own keys are mandatory for all E4-A envelopes; nested E1/E2 validators own their existing exhaustive checks. No user-controlled `autoApply`, `execute`, URLs, credentials, code/commands, physical dimension/physics claims, extra properties, or arbitrary `reasoning` fields accepted.

## 4. Contract for request construction

- **Pure only**: no `fetch`, clocks, browser APIs, React state, filesystem, storage, keys or external provider calls.
- `prompt`: string with 1–1,000 characters, nonblank after trim. Reject invalid length/nonstring/control characters. Preserve text as **untrusted user data** in `userMessage`, never concatenate into static `systemInstruction`.
- `mode`: exact enum; unknown/missing rejected with `RangeError`.
- `explain-object` requires an E1 `createExploreLesson` validated lesson plus existing exact `objectId`. Include a small allowlisted **semantic** context: lesson ID/title, object ID/label/shape and its currently authored role/explanation/question. DO NOT include actual pixels/targets/opacity, dotCounts, groups, scene editor, secrets or API credentials. Do not mutate/freeze caller inputs.
- `propose-lesson` requires absent/null lesson and objectId (not even an unused existing scene); `lessonId` and `objectId` are both null. It provides shape/relationship/budget and preview constraints to the future model, with no trusted existing scene serialized.
- Return exactly the five typed request fields. `systemInstruction` is fixed, clear about preview-only/unverified content, strict JSON and the two valid output envelopes. `userMessage` is a bounded JSON text with named user prompt and **only allowed semantic context**, never system instructions.
- Request size also bounded (≤ 12,000 characters total `userMessage`). Repeated calls return deterministic equal-but-detached envelopes.

## 5. Strict untrusted response parsing and binding

- `rawResponse` must be nonempty JSON text **≤ 32,768 characters**; no markdown fences/free-form prose, huge payloads, arrays, unsupported versions, null, invalid JSON or additional envelope keys. Whitespace surrounding a single JSON object may be accepted.
- Request must have the exact five-field schema; `mode`, lessonId/objectId must match contract; systemInstruction and userMessage must be nonblank bounded strings. Reject forged/mismatched modes/identities. This is **structural** request binding, not cryptographic or model provenance attestation; do not claim otherwise.
- Common output: `format="dot-explore-ai-proposal"`, `version=1`, `kind` exactly matches request.mode; plain-text `summary` 1–240 chars, no control or HTML/markup, `evidenceStatus="unverified"` exactly (never `verified`).
- **Existing-object explanation:** exactly **9 keys**: `format,version,kind,summary,evidenceStatus,lessonId,objectId,explanation,question`. Lesson/object IDs match request, plain-text explanation 1–500 and question 1–200 characters (same E1 limits). No new scene, geometry or claimed authenticated knowledge. Return a freshly constructed detached record.
- **New-lesson proposal:** exactly **8 keys**: `format,version,kind,summary,evidenceStatus,lesson,viewpoints,sequence`. Reject lesson ID identical to either accepted authored fixture. Validate/detach `lesson` via **existing `createExploreLesson`** (2–12 semantic objects, dot per-object 1–128, total ≤384, exact teaching coverage and 1–16 relations); `viewpoints` via **`createExploreViewpointSet`** (2–8 views, overview + focus validation); `sequence` via **`createExploreTeachingSequence`** (2–8 ordered steps, overview first, real aligned object/view IDs). Ensure all three lesson IDs align. Reject impossible budgets, forged part IDs, unsupported shapes, relations, nested anatomy/3D, malformed text, duplicate IDs, extra keys and sequence/camera contradictions.
- Output parser never produces `EditableScene`, `SceneEditorCommand`, render groups, DOT particles, selection changes, approval receipts, provider requests, network operations or arbitrary executable scripts. Source objects, source JSON and fixtures remain immutable.
- **Fact-checking is NOT solved by parsing**: structurally valid prose remains AI-generated and unverified. No automated semantic truth or safety claims.

## 6. Explicit review gate, no automatic commit

`previewExploreAiPlanningResponse` reparses/validates rather than trusting a caller-created plan. Return exactly `{proposal,requiresApproval:true,warning}`. The warning must clearly say educational content is **unverified** and requires **human review before use**, and never claim "published", "applied", "verified" or "saved". No proposed object can reach current `SolarSystemCanvas` or `StudentExplore` because E4-A introduces **no runtime imports or UI integration**.

Rejected output → `RangeError`, no partial proposal or fallback object, no commit, no provider attempt. Fail closed, including malicious prompt injections or fake confidence/approval signals.

## 7. Test and integration discipline

**RED-only staging in `feature/e4a-explore-ai-planning-contract`:**

- This document.
- `lib/exploreAiPlanningContract.ts`: typed, **intentionally throwing** pure API placeholders; no effect on existing runtime.
- `tests/e4aExploreAiPlanningRequest.test.ts`: RED request construction, existing-object explanation parsing, strict envelope handling and pure preview safety.
- `tests/e4aExploreAiLessonProposal.test.ts`: RED new lesson bundle validation, nested E1/E2 safety and no runtime/provider modifications.

Do not edit previously accepted source or tests, current pages/routes, AI endpoints, `.env`, package dependencies, E3 features, Infographic or Studio. Do **not** silently refactor T20's generic scene command planner as a semantic lesson generator.

After the user reports RED failing/pass counts, request/perform **separately authorized GREEN** on this branch only. Existing test suite baseline **2,315 in 147 files**; eventual full target equals baseline plus count of new tests (a **projection**, not evidence). Run focused/full Vitest, ESLint, TypeScript, Next.js build, clean Git and at most eight appropriately scoped manual browser checks when actual runtime wiring is introduced. A pure contract milestone may instead use review/test acceptance with explicit user approval rather than invent a browser UI that does not exist.

**No E4 provider call, no spending, no merge and no deployment without separate permission.**


## 8. October 19, 2026 — Isolated RED staging completed; user handoff

Branch `feature/e4a-explore-ai-planning-contract` created from fully user-accepted `feature/e3g-guided-two-dot-measurement` with **exactly four NEW files**:

- This E4-A contract specification: distinguishes object explanation from new lesson proposal, unverified semantics, strict JSON, existing E1/E2 shape budgets and human approval; prohibits new provider access.
- `lib/exploreAiPlanningContract.ts`: typed pure API with **three intentionally throwing placeholders** (`buildExploreAiPlanningRequest`, `parseExploreAiPlanningResponse`, `previewExploreAiPlanningResponse`); NO accepted runtime imports it.
- `tests/e4aExploreAiPlanningRequest.test.ts`: **29 new RED tests** for provider-independent request construction, genuine E1 object ownership, safe/unprivileged context, hostile prompts, strict explanation proposals, unverified evidence, human-review preview and immutable/no-network behavior.
- `tests/e4aExploreAiLessonProposal.test.ts`: **32 new RED tests** for complete semantic lesson/viewpoint/sequence proposal validation, exact E1/E2 reuse, safe topic IDs, geometry/dot-count/relations, camera/teaching binding, unsupported internals rejection, immutable/no-network behavior, and acceptance of pre-existing Explore/T20/T21/frozen-mode source boundaries.

**New total: 61 tests across 2 new files.** Accepted full regression before these new files: **2,315 tests across 147 files**. Eventual GREEN projection **2,376 tests across 149 files**; this is arithmetic, NOT an observed passing test run.

### PowerShell RED checkpoint

```powershell
git fetch origin
git switch feature/e4a-explore-ai-planning-contract
git pull --ff-only
git status

npx vitest run tests/e4aExploreAiPlanningRequest.test.ts tests/e4aExploreAiLessonProposal.test.ts --reporter=dot *> "$env:TEMP\dot-e4a-red.log"
Select-String -Path "$env:TEMP\dot-e4a-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If local branch is unknown after fetching, use `git switch --track origin/feature/e4a-explore-ai-planning-contract` instead. Expect **intentional RED failures** because the three exported functions currently throw. The actual number of failed/passed tests is unknown until user-run Vitest. Report the exact summary and any unexpected import/TypeScript/setup error. **Do not run tests in a production environment or place an API key in source.**

**STOP after RED results.** Do not start GREEN, API access, E4 UI, any merge or deployment until the user reviews this scoped contract and separately authorizes implementation. RED failures are not a product regression; accepted E1/E2/E3 files remain untouched.

## October 19, 2026 — RED verification observed; GREEN authorization pending

The user fetched and checked out `feature/e4a-explore-ai-planning-contract`, confirmed `git pull --ff-only` was current and the working tree clean, then ran the two new E4-A RED test files:

- **Test Files: 2 failed (2)**.
- **Tests: 29 failed | 32 passed (61 total)**.
- **Duration: 1.20s** (transform 910ms, import 1.09s, tests 120ms).
- The later optional `git switch --track origin/feature/e4a-explore-ai-planning-contract` reported that the branch already exists; it was redundant because the earlier branch switch succeeded, not an indication of a checkout or testing failure.

This observed RED count is consistent with three deliberately throwing exported placeholders and fail-closed test cases that already pass. The user provided the aggregate summary, not the individual failure assertions, so do not claim a per-case failure audit. The accepted E1/E2/E3-A–G runtime and old test suite have not been changed.

**STOP**: The user's prior authorization was explicitly **E4-A specification and RED-test preparation only**. Implement GREEN only after separate approval. If approved, GREEN scope remains confined to the isolated pure `lib/exploreAiPlanningContract.ts` with only necessary corrections to newly staged E4-A tests/spec for actual contract inconsistencies; no provider, UI, routing, Infographic, Studio, merge, deployment, or API spending. Verify focused/full tests, lint, TypeScript, build and clean Git before independent acceptance.


## October 19, 2026 — User approved E4-A GREEN; pure implementation staged

The user explicitly approved GREEN after the observed RED result. The assistant implemented the three E4-A functions **solely in the already staged new file** `lib/exploreAiPlanningContract.ts` on `feature/e4a-explore-ai-planning-contract`:

1. `buildExploreAiPlanningRequest`: validates prompt/intents; for `explain-object` delegates to existing `createExploreLesson` and binds the exact selected real semantic object/teaching record; sends allowlisted lesson/object teaching context as JSON user data. `propose-lesson` includes no existing authored scene. Immutable, fixed privileged `systemInstruction`, no DOT particle data or provider call.
2. `parseExploreAiPlanningResponse`: revalidates the exact request envelope and structural user-data/identity binding, bounded JSON reply, common format/kind/version/evidence fields and exact response keys. Unverified explanation proposals stay bound to trusted object/lesson identity. A proposed lesson uses existing E1 `createExploreLesson`, E2 `createExploreViewpointSet` and `createExploreTeachingSequence` validators for budgets, semantics, camera and steps. Rejects replacing accepted fixture topic IDs, invented parts, extra keys, fake approval and unsupported schemas. Returns detached read-only-by-convention data, with no true fact-checking claim.
3. `previewExploreAiPlanningResponse`: always reparses; returns `{proposal,requiresApproval:true,warning}` with explicit **unverified / human review** language, without modifying canonical DOT state or any client/editor UI.

**Implementation boundary:** The three exported functions contain no `fetch`, model SDK, timers, canvas, persistence, API key or provider route usage. T20/T21, E1/E2/E3-A–G, accepted tests, Infographic, Studio and production routes are unchanged. A source-level check verified the E4-A tests remain **61 tests: 29 request/explanation +32 new-lesson/safety**, and no runtime import or integration of this new contract was introduced.

**No automated GREEN execution has yet been observed.** The eventual full Vitest target remains **2,376/2,376 across 149 files**, as arithmetic projection rather than measured result. No browser acceptance can be claimed for a purely offline contract with no UI.

### Windows PowerShell — E4-A GREEN checkpoint

```powershell
git switch feature/e4a-explore-ai-planning-contract
git pull --ff-only
git status

npx vitest run tests/e4aExploreAiPlanningRequest.test.ts tests/e4aExploreAiLessonProposal.test.ts
npx tsc --noEmit

npm run lint
npx vitest run
npm run build
git status
```

Expected dedicated **61/61** if the implementation is correct and full **2,376/2,376**. These expected counts are **not verified**. If any test/typecheck/lint/build fails, collect the actual output and repair *within E4-A only* without weakening the 61 RED tests or accepted features. When GREEN passes, request user acceptance of the offline contract and explicit approval for any subsequent E4-B provider-adapter scope; do not automatically enable a paid model or modify the minimal student UI.


## October 19, 2026 — First GREEN found one invalid-rotation proposal bypass; bounded repair

The user pulled committed E4-A GREEN at `aa002ea` in a clean/synchronized working tree. `npx vitest run tests/e4aExploreAiPlanningRequest.test.ts tests/e4aExploreAiLessonProposal.test.ts` reported **60/61 passing**: **29/29 request/explanation tests**, **31/32 new-lesson/safety tests**; 1 failing `rejects invalid normalized object coordinates and scale` at `tests/e4aExploreAiLessonProposal.test.ts:156`. `npx tsc --noEmit` passed without errors. No full regression/lint/build result after GREEN was provided.

**Root cause:** test input `{rotation: Infinity}` passes through `JSON.stringify`, which serializes a non-finite number as JSON `null`; the reused generic T10 `createVisualObject` constructor defaults nullish rotation to 0 via `input.rotation ?? 0`. This generic default is useful for editor inputs, but **untrusted AI proposals must fail closed rather than silently replacing an invalid explicit rotation with a valid default**.

**Bounded E4-A-only fix:** `lib/exploreAiPlanningContract.ts` now requires each proposed scene object's `scale` to be an explicit positive finite number and `rotation` to be an explicit finite number before delegating to accepted E1/E2 validators. This rejects JSON-null non-finite rotations/scales and preserves all existing nested semantic validations. No accepted E1/E2 code, legacy T20/T21 adapter/routes, renderer, UI, engine, original RED tests or frozen modes were modified; no weakening of the 61 existing tests.

**Post-fix verification is REQUIRED; do not claim all-GREEN yet.**

```powershell
git pull --ff-only
git status
npx vitest run tests/e4aExploreAiPlanningRequest.test.ts tests/e4aExploreAiLessonProposal.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

Expected target if all tests pass: **61/61 E4-A focused, 2,376/2,376 full Vitest over 149 files**. These are projections, not observed results. Preserve the existing Vite config-loader warning as non-blocking unless the run reports a new failure. No API connections, paid usage or automatic approval.


## October 19, 2026 — Post-fix automated GREEN verified; user acceptance pending

The user pulled `1a7e657` onto the clean, synchronized `feature/e4a-explore-ai-planning-contract` branch. The attached local PowerShell transcript verifies **after the invalid-rotation parser repair**:

- `npx vitest run tests/e4aExploreAiPlanningRequest.test.ts tests/e4aExploreAiLessonProposal.test.ts`: **61/61 passed (29 + 32), 2/2 test files**.
- `npx tsc --noEmit`: completed with no TypeScript diagnostics.
- `npm run lint`: completed with no ESLint diagnostics or warnings.
- `npx vitest run`: **2,376/2,376 tests passed, 149/149 test files**, approximately **50.76 s**.
- `npm run build`: Next.js 16.3.5 compiled successfully, TypeScript passed, **7/7 static pages** generated; existing API routes remain server-rendered on demand.
- `git status`: branch synchronized with origin, **nothing to commit, working tree clean**.
- The existing Vitest native-loader CommonJS/ESM config warning was present but did not affect the tests.

The implementation's earlier targeted failure ("rejects invalid normalized object coordinates and scale") is now fully GREEN without changes to its original test. This is user-run verification, not independently executed tests by the assistant.

A GitHub branch comparison against accepted E3-G confirms **exactly four added E4-A files**: this specification, `lib/exploreAiPlanningContract.ts`, and the two new test files. The implementation has no `fetch`, API key, model gateway, React, canvas, scene editor or runtime importer. It validates offline untrusted proposals with the accepted E1/E2 contracts, labels them **unverified**, and returns a **requiresApproval: true** preview without scene mutation.

**E4-A automated GREEN is complete. E4-A final user acceptance remains PENDING**, since the accepted milestone process requires explicit approval after verification. As E4-A introduces only pure library APIs with no student-facing screen, inventing eight browser tests would be misleading. After user acceptance, review and separately authorize the precise E4-B server-only provider scope. **Do not enable or contact a paid provider, introduce an E4 UI, merge, deploy or alter frozen Infographic/Studio** automatically.


## October 19, 2026 — Formal E4-A acceptance

Following the recorded user-run **61/61 E4-A** and **2,376/2,376 full regression across 149 files**, zero-diagnostic ESLint/TypeScript, successful production build with **7/7 static pages** and clean synchronized Git, the user explicitly replied **"yes"** to **"formally accept E4-A as 100% complete and begin planning E4-B — server-only AI provider integration"**. This constitutes **explicit E4-A user acceptance**. No new browser checklist was required because E4-A introduced only a pure offline library contract and no student-facing UI; the automated evidence and contract review are the relevant gates.

**E4-A is officially 100% accepted.** Protect its `lib/exploreAiPlanningContract.ts` and both 61-test suites as accepted baseline in subsequent branches. The user's **E4-B authorization is for planning and scoping initially with mock responses**; it is **not** approval to make real OpenAI API calls, enable network routes, enter or use an API key, merge, deploy, or modify Explore/Infographic/Studio UI. Preserve all E1/E2/E3-A–G acceptances. Subsequent E4-B implementation, RED and GREEN follow separate explicit authorization gates.
