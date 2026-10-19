# DOT AI — E4-B1 Mocked Explore Provider Gateway Specification v1

**Status (2026-10-19): E4-B1 100% USER-ACCEPTED. Focused mock gateway tests 74/74 after lint cleanup, clean TypeScript and ESLint (0 errors/0 warnings), clean synchronized Git. Full regression 2,450/2,450 across 151 files and Next.js production build verified before final lint-only test cleanup. E4-B2 planning approved; RED tests, implementation, real provider, credentials, public HTTP access, UI, merge and deployment require separate explicit authorization.**

This isolated milestone was explicitly approved for **specification and RED preparation** after formal acceptance of E4-A and creation of the E4-B provider integration plan. Branch: `feature/e4b1-explore-mocked-provider-gateway` based on `feature/e4b-explore-ai-provider-plan`. This is a strictly **provider-independent mock test boundary**, not live OpenAI access.

## 1. Purpose and non-goals

E4-B1 proves that a server-only module could later prepare a structurally compatible Responses-style request **from E4-A trusted instructions**, hand it to a **required injected offline mock transport**, extract one completed assistant JSON message, and use the accepted E4-A parser/preview to return a **human-review-only, unverified** Explore teaching proposal.

It may not: import React, change DOT particles, mutate the accepted lesson, build a canvas, expose a route, connect a real provider, read `.env`, use global `fetch`, use an SDK, choose arbitrary endpoints, include credentials, automatically retry/approve/apply scenes, create real simulations, install dependencies or modify Infographic/Studio.

The established acceptance baseline is **2,376/2,376 full Vitest tests in 149 files**, 61/61 E4-A focused tests, successful ESLint/TypeScript/build and clean Git, with E4-A formally user-accepted.

## 2. Proposed exports, in a new inert module

The RED stub shall be `lib/exploreAiProviderGateway.ts`, containing just the following types and **two deliberately throwing exported functions**:

```ts
export type ExploreAiMockGatewayInputV1 =
  | Readonly<{
      mode: "explain-object";
      prompt: string;
      lessonId: string;
      objectId: string;
    }>
  | Readonly<{
      mode: "propose-lesson";
      prompt: string;
    }>;

export interface ExploreAiMockProviderPayloadV1 {
  readonly model: "mock-explore-v1";
  readonly input: readonly [
    Readonly<{role: "system"; content: string}>,
    Readonly<{role: "user"; content: string}>
  ];
  readonly text: Readonly<{
    format: Readonly<{
      type: "json_schema";
      name: "dot_explore_explain_v1" | "dot_explore_lesson_v1";
      strict: true;
      schema: Readonly<Record<string, unknown>>;
    }>;
  }>;
  readonly max_output_tokens: 4096;
  readonly store: false;
  readonly tools: readonly [];
}
export type ExploreAiMockProviderTransportV1 =
  (payload: ExploreAiMockProviderPayloadV1) => Promise<unknown>;
export interface ExploreAiMockProviderDependenciesV1 {
  readonly transport: ExploreAiMockProviderTransportV1;
  readonly resolveLesson: (id: string) => ExploreLessonV1 | null;
}
export function buildExploreAiMockPayload(
  input: ExploreAiMockGatewayInputV1,
  resolveLesson: (id: string) => ExploreLessonV1 | null
): ExploreAiMockProviderPayloadV1;
export async function previewExploreAiMockProvider(
  input: ExploreAiMockGatewayInputV1,
  dependencies: ExploreAiMockProviderDependenciesV1
): Promise<ExploreAiPlanningPreviewV1>;
```

The accepted `buildExploreAiPlanningRequest`, `parseExploreAiPlanningResponse` and `previewExploreAiPlanningResponse` remain unchanged. `buildExploreAiMockPayload` should be a **pure object builder, never a network call**; `previewExploreAiMockProvider` is the only async function and only invokes the injected mock transport when local input/lesson validation succeeds.

## 3. Trusted inputs and mock dependency boundary

- `input` must be a plain non-array record with **exact** keys: `mode,prompt,lessonId,objectId` for `explain-object` OR `mode,prompt` for `propose-lesson`; reject extra `key,apiKey,model,endpoint,systemInstruction,scene,objects,groups,dots,autoApply` etc.
- For explanations, require an existing safe lesson ID, an actual object ID and a function `resolveLesson`; resolve on the **server/mock-test-owned side**, not from arbitrary client-provided scene JSON. Validate returned full E1 lesson and require **exact returned lesson ID equals requested lesson ID**, then call **accepted E4-A** `buildExploreAiPlanningRequest(prompt,"explain-object",lesson,objectId)`. The E4-A builder validates real owner/teaching and cannot serialize DOT target arrays.
- For new lesson proposals, forbid existing lesson IDs, object IDs and caller-owned scene data. Use `buildExploreAiPlanningRequest(prompt,"propose-lesson")`, and **do not call** the resolver. A future AI can propose a new candidate bundle only.
- User prompt validation, user/system role separation and allowed semantic context must flow from E4-A without adding a second inconsistent prompt parser. Reject empty/overlong, control text, unsafe ID syntax and unknown modes **before mock transport**.
- Injected `transport` is **required** and callable, no optional fallback, no env flag, no API key, no configurable endpoint, no model selection. `resolveLesson` also required and callable; `dependencies` must contain **exactly** these two keys. Neither can be replaced by arbitrary input data. A missing/nonfunction mock transport throws before any provider work.
- Entire gateway source must not call `fetch`, `process.env`, timers, SDK methods, or `Authorization` headers. A later live provider adapter requires separate permission. Test spies verify zero **global network** calls.
- No new runtime import from existing `StudentExplore.tsx`, `SolarSystemCanvas.tsx` or `app/api`. Only new E4-B1 tests import this module.

## 4. Strict two-mode, schema-shaped payload

Payload fields are precisely `{model,input,text,max_output_tokens,store,tools}` with static model `mock-explore-v1`, static output limit 4096, `store:false`, `tools:[]`, and separate E4-A system/user role messages. No hidden provider configuration. Return detached new data each time; do not mutate/freeze original E1 fixtures or caller input.

The **structured output** format is `type:"json_schema"`, `strict:true`, with two disjoint schemas:

- **`dot_explore_explain_v1`**: root object requires exactly E4-A 9 keys `format,version,kind,summary,evidenceStatus,lessonId,objectId,explanation,question`, no extras; discriminator constants `format:"dot-explore-ai-proposal"`, `version:1`, `kind:"explain-object"`, `evidenceStatus:"unverified"`. Lesson/object identity is **checked by E4-A after extraction**, not trusted because a schema listed it.
- **`dot_explore_lesson_v1`**: root object requires exactly E4-A 8 keys `format,version,kind,summary,evidenceStatus,lesson,viewpoints,sequence`, no extras; discriminator kind `propose-lesson`, `evidenceStatus:"unverified"`. Nested schemas specify **exact E1 `lesson,scene.objects, dotCounts, teaching, relations`** and **E2 `viewpoints.views, sequence.steps`**, using the currently accepted shapes, relation kinds and nullable object focus/reference fields. All nested object schemas require all their keys and set `additionalProperties:false`; no model-defined code, tool calls or inside/physics fields. The existing **E4-A + E1/E2 validators remain authoritative** for 2–12 objects, 384 total dots, aligned IDs, overview/focus rules, zoom, steps, text/geometry, fixture collision and actual semantic validity. The mock schema is NOT a truth/fact verifier.

Never use the old T20 `dot-ai-plan` script schema to authorize an educational lesson, and never accept raw JSON schema from a user.

## 5. Simulated Responses-envelope extraction and rejection

The injected `transport(payload)` returns a **mock plain object**, not a real `Response`. E4-B1 must validate:

- Completed `status:"completed"`; exactly **one** `output` entry.
- That entry is one assistant `type:"message"`, `role:"assistant"`, completed message (status `"completed"`), with exactly **one** `content` item `type:"output_text"` and one nonblank bounded `text` string.
- Reject any refusal, tool/action, multi-message, partial/incomplete, empty, oversized, malformed or unknown output. Reject fake direct `approved` flags, wrong discriminator/kind/object identity and unverified status forgery after E4-A parsing.
- Bound JSON serialization size of the mock response envelope (≤65,536 chars) and raw text (≤32,768 chars) to avoid resource abuse. Never echo provider error bodies, credentials, request user text or stack traces into a public-facing error; describe failures with generic stable messages.
- Await exactly one mock transport invocation, no automatic retries. Reject throw/rejection and malformed envelope without returning a partial plan.
- Always parse/preview via `previewExploreAiPlanningResponse(extractedText, trustedE4ARequest)`; return only `{proposal,requiresApproval:true,warning}`, not transport response, endpoint/credentials or hidden command handles. This does **not** attest that AI claims are correct: `evidenceStatus:"unverified"` must survive.

No persistence, stateful rate limiting or timeout scheduler in E4-B1; these belong at later mock HTTP/live-provider boundaries. A never-resolving injected transport is a test-owned concern in E4-B1, not grounds for introducing a production network timeout now.

## 6. RED/acceptance and expected handoff

Only **four new files** are authorized for this stage:

1. `docs/e4b1-mocked-explore-provider-gateway-spec-v1.md` — this specification.
2. `lib/exploreAiProviderGateway.ts` — exported types and two intentionally throwing RED placeholders.
3. `tests/e4b1ExploreMockProviderPayload.test.ts` — request validation, static two-mode schema correctness, E4-A semantic binding, immutability, offline purity and source-scope checks.
4. `tests/e4b1ExploreMockProviderBoundary.test.ts` — mock Responses extraction, E4-A preview, reject/transport failure cases, no retry/no network/no UI changes.

**No GREEN implementation, provider transport, runtime route, UI, environment settings, paid API, merge or deployment during this phase.**

Run on Windows PowerShell:

```powershell
git fetch origin
git switch feature/e4b1-explore-mocked-provider-gateway
git pull --ff-only
git status

npx vitest run tests/e4b1ExploreMockProviderPayload.test.ts tests/e4b1ExploreMockProviderBoundary.test.ts --reporter=dot *> "$env:TEMP\dot-e4b1-red.log"
Select-String -Path "$env:TEMP\dot-e4b1-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If new branch not found locally after fetch, use `git switch --track origin/feature/e4b1-explore-mocked-provider-gateway`. **RED failures are expected** because both stub functions deliberately throw; negative tests may pass. Return actual fail/pass/file counts and any import or setup errors. **Do not infer individual test outcomes solely from the aggregate.** Once RED is user verified, obtain **separate explicit authorization for GREEN**. Subsequent GREEN automated target: accepted **2,376/2,376 in 149 files** plus the actual newly staged E4-B1 test count; count is a projection until user-run. Because no UI/route exists, pure mock-library acceptance is based on independent automated tests and explicit user approval, not invented browser checks.

**Preserve E4-A and E1/E2/E3 user acceptance in full.**


## October 19, 2026 — RED staging review and explicit handoff

The GitHub branch comparison against the accepted E4-B planning branch was checked. Exactly **four new files** appear; no existing runtime, tests, route, canvas, E4-A contract, T20/T21 code or frozen-mode code was edited.

- `tests/e4b1ExploreMockProviderPayload.test.ts`: **37 new tests** covering allowed server-owned input, canonical E4-A identity binding, prompt isolation, strict two-mode schema, required/no-extra nested E1/E2 properties, no particle data, fixed mock model, no credentials and frozen source preservation.
- `tests/e4b1ExploreMockProviderBoundary.test.ts`: **37 new tests** covering single Responses-style assistant message, correct mocked payload, both E4-A proposal modes, preview-required human approval, structural/refusal/tool/size/identity/provenance rejection, sanitized mock transport failure, no retries/network, and frozen existing source routes.
- `lib/exploreAiProviderGateway.ts`: exports typed interfaces and **two deliberately throwing functions** only. No implementation or transport invocation yet. New tests may contain negative assertions that already pass; do not presume all 74 are RED failures.
- Arithmetic-only eventual full GREEN target: **2,450 tests across 151 files** (= accepted 2,376/149 plus 74/2). This is not a measured local result.

**User-run RED checkpoint:** follow the PowerShell commands in §6 and report `Test Files`, `Tests`, duration, plus any unexpected import-resolution/TypeScript/setup issues. A genuine behavioral RED result is required before asking for new GREEN implementation authorization. If any test fails due to a broken test fixture rather than an intentionally throwing stub, repair only these NEW E4-B1 files and repeat RED; never treat setup errors as valid RED.

No request has been sent to any model provider, no API key requested, and no new endpoint or student UI has been introduced.


## October 19, 2026 — User-verified E4-B1 RED checkpoint

The user fetched and switched to `feature/e4b1-explore-mocked-provider-gateway`, confirmed `git pull --ff-only` was current and `git status` showed a clean synchronized working tree, then executed:

```powershell
npx vitest run tests/e4b1ExploreMockProviderPayload.test.ts tests/e4b1ExploreMockProviderBoundary.test.ts --reporter=dot *> "$env:TEMP\dot-e4b1-red.log"
Select-String -Path "$env:TEMP\dot-e4b1-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

Observed aggregate output:

- **Test Files: 2 failed (2)**
- **Tests: 41 failed | 33 passed (74 total)**
- **Duration: 1.16s**; transform 532ms, import 713ms, tests 133ms.
- Both new test suites executed, and the mixed RED/pass result is consistent with intentionally throwing new gateway functions and negative/frozen-source tests. The user supplied only summary counts, not individual stack traces; do **not** claim each failure was audited.
- A redundant second `git switch --track` produced a branch-already-exists message after the first `git switch` had successfully created the tracked local branch. It is not an import/setup failure.

**Formal conclusion: E4-B1 RED checkpoint verified by user report. STOP here until the user explicitly approves E4-B1 GREEN.** If approved, implement **only** the mock-only server-side E4-B1 gateway on this isolated branch, without default global fetch, real OpenAI API, environment variables, credentials, new HTTP routes, UI, merge, deployment or billing. Preserve accepted E1–E4-A source/tests. Do not weaken tests to force GREEN.

Projected eventual passing suite: **74/74 E4-B1 focused, 2,450/2,450 full regression across 151 files**; this is arithmetic, **not** an observed GREEN result.


## October 19, 2026 — Explicit GREEN authorization and implementation handoff

The user explicitly replied **"yes"** to the post-RED question to proceed with **E4-B1 GREEN implementation, mock-only**. The assistant implemented both new exported functions in **`lib/exploreAiProviderGateway.ts` only** on the isolated E4-B1 branch. The two original E4-B1 RED test files remain **unchanged (37 + 37 = 74)**.

- `buildExploreAiMockPayload` validates exact two-mode input fields, trusted server-owned lesson resolution for `explain-object` and no fixture resolution for `propose-lesson`. It delegates prompt/semantic context and system instructions to accepted E4-A `buildExploreAiPlanningRequest`. It constructs separate strict schemas for **9-key explanation** and **8-key complete lesson**, including nested E1/E2 schema records, exact required keys and `additionalProperties:false`. It returns a detached payload with static `model:"mock-explore-v1"`, `max_output_tokens:4096`, `store:false`, `tools:[]` and separate system/user role messages.
- `previewExploreAiMockProvider` validates the **required and exclusively injected** `transport` and `resolveLesson` dependencies, validates request **before** invoking transport, makes exactly one awaited mock transport call, validates one completed assistant message containing one bounded `output_text` JSON string (≤32,768 chars; envelope ≤65,536 chars), rejects refusals/tools/incomplete/duplicate output and sanitized transport errors, then **always** delegates to E4-A `previewExploreAiPlanningResponse`, returning only the `requiresApproval:true` **unverified human-review** artifact. No automatic apply, persistence, canvas or UI changes.
- No global `fetch`, server environment access, API key, live provider URL, SDK, runtime endpoint, timer or fallback transport. No modifications to accepted E1/E2/E3-A–G/E4-A, the T20/T21 provider route, accepted tests, Home, frozen Infographic/Studio, dependencies, engine, animation loop or deployment.
- GitHub source diff was checked against the user-verified RED checkpoint: **only the new E4-B1 gateway module changed** before this documentation update, with original 74 tests intact. This **does not** constitute locally executed Vitest, ESLint, TypeScript or build verification.

### E4-B1 user-run GREEN checkpoint (Windows PowerShell)

```powershell
git pull --ff-only
git status

npx vitest run tests/e4b1ExploreMockProviderPayload.test.ts tests/e4b1ExploreMockProviderBoundary.test.ts
npx tsc --noEmit

npm run lint
npx vitest run
npm run build
git status
```

**Expected, not observed:** focused **74/74**, complete regression **2,450/2,450 across 151 files** (accepted 2,376/149 plus new 74/2). Report any failures with test name and assertion/stack; fix within E4-B1 only and rerun as needed. The existing Vite CommonJS/ESM native-loader advisory is nonblocking unless the test run itself fails. No browser acceptance is meaningful for a pure mock-only module with **no HTTP endpoint or UI**; after automated GREEN, E4-B1 still needs explicit user acceptance. E4-B2 and E4-B3 require separate future authorization.


## October 19, 2026 — First GREEN: 72/74 + TypeScript harness error; test-only fix

The user pulled GREEN implementation `9227941` in a clean synchronized E4-B1 branch and ran focused Vitest:

- `tests/e4b1ExploreMockProviderPayload.test.ts`: **35 passed, 2 failed** (37).
- `tests/e4b1ExploreMockProviderBoundary.test.ts`: **37/37 passed**.
- Combined result: **72 passed | 2 failed (74)**, **1 passing and 1 failing test file**.
- `npx tsc --noEmit`: **one TypeScript error** in the new payload test helper at approximately line 219. No post-fix full regression, lint or build results have been observed.

The two failures were negative checks for **explicitly undefined** invalid input and resolver, respectively. The **test helper** originally used JavaScript default parameters: `build(value = explain, resolver = createResolver())`. Consequently, `build(undefined)` silently became a valid explanation, and `build(explain, undefined)` silently gained a valid resolver **before the E4-B1 gateway received those inputs**. The gateway itself already validates missing input and missing resolver, so changing production code would obscure the test-harness issue.

The same test helper inferred the second argument as `vi.fn`'s `Mock<…>` type, rejecting a valid ordinary resolver function passed in a different negative scenario during TypeScript compilation.

**Bounded fix:** modify only the **new test helper** in `tests/e4b1ExploreMockProviderPayload.test.ts`: choose convenience defaults by *argument count* rather than nullish/undefined default parameters; forward explicitly provided `undefined` to the gateway; type resolver as a plain `(id: string) => ExploreLessonV1 | null`-compatible callable. No assertions removed, no test cases changed, all **37 + 37 = 74** remain. Accepted E1–E4-A, E4-B1 gateway implementation, prior tests, canvas/routes and frozen modes untouched.

**User must rerun** the same focused tests, TypeScript, ESLint, full Vitest, production build and Git status. Target remains **74/74 focused** and **2,450/2,450 full in 151 files**, unverified until user reports output. This is a test-harness repair, not E4-B1 final acceptance. No provider request, key, endpoint, cost, UI, deployment or merge has been added.

```powershell
git pull --ff-only
git status
npx vitest run tests/e4b1ExploreMockProviderPayload.test.ts tests/e4b1ExploreMockProviderBoundary.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```


## October 19, 2026 — Full GREEN passed; final warning-only cleanup

The user's second full PowerShell verification was run after the test-helper correction:

- Branch `feature/e4b1-explore-mocked-provider-gateway` was synchronized with origin at `0fa828f` and the working tree was clean.
- `npx vitest run tests/e4b1ExploreMockProviderPayload.test.ts tests/e4b1ExploreMockProviderBoundary.test.ts`: **74/74 passed in 2/2 files**.
- `npx tsc --noEmit`: **passed** with no diagnostics.
- `npm run lint`: **0 errors, 3 warnings** in *new* `tests/e4b1ExploreMockProviderBoundary.test.ts`: unused type-only import at line 11, and two mock-function callback parameters named `_` at lines 56 and 321.
- `npx vitest run`: **2,450/2,450 passed across 151/151 files**; duration 48.16 s.
- `npm run build`: **successful Next.js 16.3.5 production build**, TypeScript passed and 7/7 static pages generated; no new Explore AI route.
- Final `git status`: **clean and synchronized**.
- The existing Vitest native config-loader ESM/CommonJS advisory is nonblocking, unrelated to the three ESLint warnings.

**Bounded post-GREEN lint cleanup** (in new E4-B1 test file only): remove the unused `ExploreAiMockProviderDependenciesV1` type import; keep both mock callback parameters typed and explicitly mark them as read with `void payload`. This preserves Vitest spy signatures, the existing 37 + 37 E4-B1 cases, source behavior, assertions and all accepted E1–E4-A code. No provider implementation or network changes.

**Remaining acceptance step:** user pulls the warning-only change and confirms `npm run lint` yields **no errors or warnings**, then reruns focused Vitest and TypeScript (the full suite/build have already passed before this test-only patch; optionally rerun them for a completely clean final snapshot). E4-B1 is **automated GREEN verified apart from final lint cleanliness** but still requires the user's explicit final acceptance. No live OpenAI calls, API keys, spending, new route, UI, merge or deployment.

```powershell
git pull --ff-only
npm run lint
npx vitest run tests/e4b1ExploreMockProviderPayload.test.ts tests/e4b1ExploreMockProviderBoundary.test.ts
npx tsc --noEmit
git status
```


## October 19, 2026 — Final post-cleanup verification: E4-B1 acceptance ready

After pulling documentation/test-only lint cleanup commit `eee32ce`, the user ran in the E4-B1 branch:

- `npm run lint`: completed with **zero errors and zero warnings**.
- `npx vitest run tests/e4b1ExploreMockProviderPayload.test.ts tests/e4b1ExploreMockProviderBoundary.test.ts`: **74/74 passing** (37 + 37), **2/2 files**; 1.12s.
- `npx tsc --noEmit`: completed without errors.
- `git status`: clean working tree, branch synchronized with origin.
- The **full Vitest regression 2,450/2,450 across 151 files** (48.16s) and **successful Next.js 16.3.5 build** (7/7 static pages) were already **user verified before the test-only lint cleanup**. They have not been rerun after that last test-only change; do not claim otherwise.
- Existing Vite ESM/CommonJS native-config advisory persists and is non-blocking. No ESLint warnings remain.

The E4-B1 mock provider contract has satisfied all agreed functional/quality gates. **Await explicit user sign-off before marking E4-B1 100% accepted or starting E4-B2**. No real provider, new route, API keys, billing, UI changes, merge, or deployment authorized.


## October 19, 2026 — Formal user acceptance of E4-B1

The user explicitly responded **"I approve"** to the question: **"Do you approve formally accepting E4-B1 as 100% complete and moving on to E4-B2 planning?"** This is final user acceptance of the E4-B1 **offline mock-only provider gateway** and authorization to **plan E4-B2**, not authorization to build or enable an actual HTTP endpoint or contact OpenAI.

Acceptance evidence from user-run PowerShell:
- **74/74 E4-B1 focused Vitest tests passed** after final test-only lint cleanup.
- **TypeScript `npx tsc --noEmit` passed** after cleanup.
- **ESLint warning-free and error-free** after cleanup.
- **Git clean and synchronized** after cleanup.
- The **2,450/2,450 tests in 151 files** and **Next.js production build (7/7 static pages)** passed before final warning-only changes in new E4-B1 test source. They were *not rerun* after that final test-only cleanup; do not misrepresent timing.

**E4-B1 is formally 100% accepted**. Freeze accepted `lib/exploreAiProviderGateway.ts`, its 74 new tests, E4-A and earlier E1–E3 features. The next milestone, **E4-B2**, begins with **documentation/architecture planning on a separate branch**. Its RED tests, GREEN implementation, mock endpoint activation, live provider adapter, public deployment, merge and UI integration are distinct permission gates. Preserve disabled-by-default local-only access, no real API keys, no billable requests and no canonical-scene changes.
