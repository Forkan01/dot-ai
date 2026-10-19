# DOT AI — E4-B3C-A Gemini Interactions Adapter — Offline RED Contract v1

**Status (2026-10-19): E4-B3C-A OFFLINE GREEN 100% FORMALLY USER-ACCEPTED: 45/45 focused across 2 suites; 2,658/2,658 full regression across 159 suites; TypeScript clean; ESLint 0 errors/0 warnings; Next.js 16.3.5 build passed (7/7 static pages); Git clean/synchronized at verification. E4-B3C-B PLANNING ONLY AUTHORIZED. No real Gemini HTTP calls, real API credentials, quota/billing use, live route, UI, merge or deployment authorized.**

**Branch:** `feature/e4b3c-a-gemini-offline-red` from `feature/e4b3c-gemini-provider-pilot-plan`.

## 1. Why / exact frozen scope

The user chose Gemini free-tier experimentation first and an OpenAI API option later. This is **NOT** permission to connect Google's API. RED must verify that a proposed provider-specific transport *could* preserve DOT's existing provider-independent Explore learning contract, without changing accepted engine, scene, camera, Infographic or Studio semantics.

**Frozen accepted/verified baseline:** E4-A semantic contract, E4-B1 mock-provider payload and strict proposal preview, E4-B2 disabled local mock route, E4-B3A user-accepted offline OpenAI adapter, E4-B3B **automated GREEN-verified (not formally user-accepted)** local simulated one-shot gate. Latest user-verified full suite: **2,613/2,613 tests across 157 files**, lint 0 errors/warnings, TypeScript clean, Next.js build 7/7 static pages.

Four **new** E4-B3C-A files only: this specification, `lib/exploreGeminiTransport.ts` typed inert RED placeholder, `tests/e4b3cGeminiRequest.test.ts`, and `tests/e4b3cGeminiBoundary.test.ts`. No old code or test modification, no new env file/dependencies, SDK, Next.js API route, client import, billing action or live network.

## 2. Selected Google API surface and source validation (2026-10-19)

**API contract proposed for future offline GREEN testing:** **Google Gemini Interactions API, v1beta** (`POST https://generativelanguage.googleapis.com/v1beta/interactions`) with model `gemini-3.8-flash` as a **provisional test-only identifier**. This is not a live-model authorization.

Unlike the older **Generate Content** request structure, the Interactions API accepts separate `system_instruction`, `input`, `response_format`, `generation_config`, `tools`, `store`, `stream` and `background`. The current Interactions format accepts `response_format:[{type:"text",mime_type:"application/json",schema:...}]`. It responds with status and `steps` containing `{type:"model_output",content:[{type:"text",text:"..."}]}` as a provider-native REST shape. Do not conflate SDK `output_text` convenience properties with the wire response or OpenAI's `output:[...]` envelope. Confirm model compatibility, parameter support, API version stability and supported schema features **again** before later first live request.

Sources checked:
- https://ai.google.dev/api/interactions-api (official REST `/v1beta/interactions`, `steps`, `system_instruction`, `generation_config.max_output_tokens`, `store`).
- https://ai.google.dev/gemini-api/docs/migrate-to-interactions (native response format array and migration from GenerateContent).
- https://ai.google.dev/gemini-api/docs/interactions-breaking-changes-may-2026 (new JSON response_format, retired `response_mime_type`).
- https://ai.google.dev/gemini-api/docs/structured-output (subset of JSON Schema).
- https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash (stable candidate and structured-output support).
- https://ai.google.dev/gemini-api/docs/pricing (free tier is model/project/account-dependent).
- https://ai.google.dev/gemini-api/terms (age/EEA restrictions and permitted uses).

Google lists free standard text token pricing for the candidate at documentation level, but account quotas, billing status and terms are **not verified** for the user's project. Schoolchildren access and EEA public deployment require a separate compliance/provider decision. Never presume free developer experiments authorize a public learning app.

## 3. RED-only TypeScript surface

```ts
import type { ExploreAiMockProviderTransportV1 } from "@/lib/exploreAiProviderGateway";

export type ExploreGeminiHttpClientV1 =
  (url: string, init: RequestInit) => Promise<Response>;

export interface ExploreGeminiTransportOptionsV1 {
  readonly apiKey: string;            // RED test strings prefixed "offline-" only.
  readonly model: string;             // Test-only "gemini-3.8-flash".
  readonly httpClient: ExploreGeminiHttpClientV1; // Required fake function, no global fetch.
  readonly timeoutMs?: number;        // 1..20000ms.
}

export function createExploreGeminiTransport(
  options: ExploreGeminiTransportOptionsV1
): ExploreAiMockProviderTransportV1;
```

RED factory must **export correct importable types** and return an inert async transport that rejects without touching `options.httpClient`. No effect on import, no Google SDK/fetch, env reading, real API key, global network access, timers, components, routes or other modules. Positive feature assertions should fail **behaviorally**, not from import/TypeScript errors. Negative malformed-request checks may pass or fail; expected counts must come from the user's own run.

## 4. GREEN behavioral requirements (NOT AUTHORIZED TO IMPLEMENT YET)

### Configuration and canonical DOT input

- Fail closed on options other than `apiKey`, `model`, `httpClient`, `timeoutMs`; reject blank/oversized/control-character or **non-synthetic** credentials (RED/GREEN must not accept real keys); reject unallowlisted model, invalid injected function, invalid timeout. Freeze configuration at factory creation. Any future live key support requires an entirely separate explicit gate and implementation scope.
- For every input, accept only exact **canonical `ExploreAiMockProviderPayloadV1`** generated by `buildExploreAiMockPayload` with trusted resolver; reject forged `model`, system role, ordering, JSON schema, untrusted lesson context, `tools`, `store` or `max_output_tokens`. Parse the source request's user content only to regenerate and compare to canonical expected; never trust arbitrary client provider fields. Do not mutate B1 data.
- Preserve `system_instruction` separate from the untrusted `input` string. Only server-approved `gemini-3.8-flash` in offline GREEN. Native request must use `response_format:[{type:"text",mime_type:"application/json",schema:...}]`, `tools:[]`, `store:false`, `stream:false`, `background:false`, `generation_config:{max_output_tokens:4096}`; no tool choice/grounding/caching, role impersonation, output model override, URLs or extra arbitrary client settings. An actual future spending cap may need **lower** output tokens under a separate admission milestone.
- Implement an explicit **fail-closed** JSON-Schema subset translator. First test the simple `dot_explore_explain_v1` shape; the full lesson schema has arrays, nested objects, and nullables and must not bypass required constraints. A schema rejected as incompatible **must be blocked before any fake dispatch**, not silently weakened. B1/E4-A remain final validators. RED tests may cover the full lesson translation as a future GREEN target; these tests do *not* certify Google will accept it live.

### Fake HTTP and native Google output

- One `POST` to **fixed official Interactions v1beta URL passed only to injected fake client**, with test-only `x-goog-api-key` header (never URL query or body) and JSON content type. Request `cache:"no-store"`, `redirect:"error"`, `credentials:"omit"`, finite AbortSignal (1..20000ms); no retries, no implicit `fetch`. Reject invalid/redirect/non-2xx/429/5xx, JSON media mismatch, Content-Length or actually streamed response >65,536 bytes, invalid UTF-8/JSON and timeout. Never log/reflect fake credential, upstream error detail, raw prompt or output.
- Require exactly one completed Gemini model-output step with exactly one nonempty JSON text content, correct `status:"completed"`, reject partial/incomplete/blocked/safety/refusal, extra steps/messages/tool/function calls, malformed metadata, duplicate output or multiple candidates. No fallback to untrusted `output_text` shortcut if native `steps` are inconsistent.
- Normalize only accepted Gemini output into strict E4-B1 response `{status:"completed",output:[{type:"message",role:"assistant",status:"completed",content:[{type:"output_text",text:...}]}]}`. Strip provider-specific model/usage/id/timestamps. The existing E4-B1 envelope parser and E4-A semantic validator require `evidenceStatus:"unverified"` and **human approval**. No scene writes, executable dot actions, studio or infographic commands.
- Do not overstate real interoperability. A mocked Gemini response can establish adapter behavior but not live Gemini schema support, factual quality, data processing or actual free-tier eligibility.

## 5. RED test inventory

Create two suites exercising **only locally built payloads, synthetic keys, and injected fake HTTP callbacks**:

- `tests/e4b3cGeminiRequest.test.ts`: exact Interactions endpoint/header, absence of network fallback, canonical system/user role separation, native JSON response_format, both mode schema conversion and fail-closed keyword policy, no tools/store/stream/background, request metadata/timeout, config allowlisting, invalid input rejection, immutability, accepted route isolation.
- `tests/e4b3cGeminiBoundary.test.ts`: complete provider-native output normalization, explanatory E4-B1/E4-A preview and separate full proposed lesson preview, 429/5xx, redirects, content media type, size, malformed UTF-8/JSON, incomplete/blocked/function/multiple steps, duplicate text, network error/timeout/no retry, no global fetch and no UI/accepted-code imports.

Do not change old E4-B3B one-shot gate, T21 provider code, frozen tests, Next.js config or dependency installation. No new Next.js route. In GREEN, a separately approved future private local admission should explicitly enforce Google quota and app restrictions; avoid reusing E4-B3B test-only cost sentinel as if it were a real global Gemini budget.

## 6. User-run RED verification and future gates

Windows PowerShell checkout for a **new remote branch**:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-a-gemini-offline-red
git status

npx tsc --noEmit
npx vitest run tests/e4b3cGeminiRequest.test.ts tests/e4b3cGeminiBoundary.test.ts --reporter=dot *> "$env:TEMP\dot-e4b3c-a-red.log"
Select-String -Path "$env:TEMP\dot-e4b3c-a-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If the branch already exists locally, `git switch feature/e4b3c-a-gemini-offline-red` and `git pull --ff-only` instead.

**After valid RED:** request new explicit approval to implement **E4-B3C-A GREEN with fake HTTP only**, preserving all accepted code and unchanged test expectations. User must independently run all focused tests, full regression (baseline **2,613** plus actual new cases, in **157** plus new test files), TypeScript, lint with 0 warnings, Next.js build and clean Git. E4-B3C-B (local one-shot/quotas), choosing model/real credential/first external Gemini request, payment/billing, actual student UI, EEA/minors deployment, merges and hosting each require separately scoped future authorization.

**Current stage ends when RED files exist and are checked into the isolated branch.** Never call a real Gemini endpoint or expose a real key under RED/GREEN.


## October 19, 2026 — RED staging and Windows handoff

Exact **four new files** from `feature/e4b3c-gemini-provider-pilot-plan`:

1. This spec (`docs/e4b3c-a-gemini-offline-red-contract-v1.md`).
2. `lib/exploreGeminiTransport.ts` — TypeScript-typed, inert, fail-closed RED callback. It always throws **before invoking the supplied fake HTTP client**. No SDK, `fetch`, environment access or network imports.
3. `tests/e4b3cGeminiRequest.test.ts` — **22 tests**: Google Interactions v1beta POST, `x-goog-api-key` fake header, trusted distinct system/user context, both-mode native schema, fixed safe generation settings, configuration rejection, immutable inputs, forged payload rejection, zero global fetch, old route isolation.
4. `tests/e4b3cGeminiBoundary.test.ts` — **23 tests**: native `steps:[model_output]` normalization, explanation & full-lesson E4-A/B1 preview, metadata/secret privacy, no automatic approval, 429/5xx/redirects/non-JSON, declared/streamed bytes, UTF-8/JSON errors, refusals/safety/tools/multiple outputs, unknown upstream errors, timeout/no retry, source isolation.

Total **45 tests in 2 new files**. Prior *observed* full regression **2,613/2,613 in 157 files**; future arithmetic-only GREEN target **2,658/2,658 in 159 files**, *not executed or verified*.

Test cases intentionally assert GREEN behavior absent from the stub. The expected RED result is a mixture of behavioral failures and some passing fail-closed/source-isolation assertions. **Do not infer or claim exact RED passing/failing numbers before local Vitest.** TypeScript compilation/import must succeed; a broken test harness is **not** valid RED. Repair only newly created E4-B3C-A files, not accepted source.

### PowerShell

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-a-gemini-offline-red
git status

npx tsc --noEmit
npx vitest run tests/e4b3cGeminiRequest.test.ts tests/e4b3cGeminiBoundary.test.ts --reporter=dot *> "$env:TEMP\dot-e4b3c-a-red.log"
Select-String -Path "$env:TEMP\dot-e4b3c-a-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If the branch already exists locally, `git switch feature/e4b3c-a-gemini-offline-red` and `git pull --ff-only` instead. Do **not** run a server, configure a real Gemini key, request API quota, set env flags, install SDKs or call Google.

**Stop after local RED.** User sends TypeScript output and the two-suite passing/failing totals, plus failure traces if compilation/setup errors occur. Only then ask **separate user approval for E4-B3C-A offline GREEN**; still no real API use. E4-B3C-B admission/quotas, first single external trial, and student-facing integration remain independently gated. E4-B3B formal acceptance remains pending and was not implicitly granted by this authorization.

## October 19, 2026 — User-run RED verified; GREEN awaits separate approval

The user reported the following PowerShell results on `feature/e4b3c-a-gemini-offline-red`:

- `git fetch origin` succeeded; `git switch --track origin/feature/e4b3c-a-gemini-offline-red` created and checked out the local tracking branch.
- `git status`: **up to date with origin; clean working tree; nothing to commit**.
- `npx tsc --noEmit`: **passed without diagnostics**.
- `npx vitest run tests/e4b3cGeminiRequest.test.ts tests/e4b3cGeminiBoundary.test.ts --reporter=dot`: **2 failed suites; 40 failed | 5 passed (45 tests)**, total reported duration **1.17s** (transform 677ms, import 864ms, tests 316ms, environment 1ms).

This is consistent with the deliberately rejecting typed `lib/exploreGeminiTransport.ts` stub and intact suites. **Only the aggregate failure counts were shared**, not failure traces; do not claim each of the 40 failures was independently inspected. TypeScript and test imports passed, so the RED checkpoint is sufficiently verified to request user approval for the next separate, offline-only GREEN implementation phase. Do not misstate these intentionally failing RED counts as a successfully completed GREEN test suite.

**Next authorization gate: E4-B3C-A GREEN (offline fake HTTP only).** If separately approved, implement the new `lib/exploreGeminiTransport.ts` adapter with a mandatory injected test HTTP client, native Interactions request/response conversion, strict schema translation, bounded abort/stream handling, no retry and normalization through accepted E4-B1/E4-A unverified-human-review checks. Preserve all existing E4-A/B1/B2/B3A/B3B sources and tests, Explore student UI, Infographic, Studio, Next.js routes and `.env`. Do not use a real Google API key, SDK, global fetch fallback, provider request, quota, paid billing, or enabled endpoint.

**Post-GREEN local acceptance target (arithmetic only):** **45/45 focused** and **2,658/2,658 full tests in 159 files**, clean `npx tsc --noEmit`, warning-free `npm run lint`, successful `npm run build`, and clean synchronized Git. These post-GREEN outcomes have **not** yet been observed and require user-run evidence and separate formal acceptance. E4-B3B offline GREEN remains automated-verified but formally unaccepted; any first real Gemini call, account/model/terms/quota review, local admission and later OpenAI activation all require separate authorization.


## October 19, 2026 — GREEN adapter committed, local verification pending

After verified RED (**40 failed | 5 passed of 45**) the user explicitly approved **E4-B3C-A GREEN offline-only**. This implementation is strictly limited to `lib/exploreGeminiTransport.ts`, plus this milestone's documentation. The **45 existing E4-B3C-A RED tests remain unchanged**; E4-A/B1/B2/B3A/B3B, all routes, UI, Infographic, Studio and DOT engine remain frozen.

Implemented offline adapter:

- Strict factory options: synthetic `offline-` prefix credential, the allowlisted `gemini-3.8-flash` **simulation-only** model, mandatory injected `httpClient` and bounded timeout; reject unknown options. No runtime secret lookup, default `fetch`, SDK or actual Google request.
- Rebuilds canonical B1 input via `buildExploreAiMockPayload` and trusted `getExploreLessonFixture`; matches the full original system/user messages, mode-specific strict JSON schema and mock-boundary settings. Rejects forged instructions, tool settings and schema alterations before invoking the fake client.
- Converts only the currently used DOT JSON Schema subset recursively: scalars, enums, nested objects with **all required fields** and `additionalProperties:false`, arrays, and nullable strings. Rejects unknown or weakened schema constructs rather than silently dropping them.
- Builds native Google **Interactions v1beta** request with fixed URL, server-owned `system_instruction`, separate `input`, `response_format:[{type:"text",mime_type:"application/json",schema}]`, `generation_config.max_output_tokens:4096`, `tools:[]`, `store:false`, `stream:false`, `background:false`.
- Calls the *injected fake callback only* once with fake `x-goog-api-key` in a header, no redirects/cookies/cache, and an abort signal. No retries. Bounds HTTP response to 65,536 bytes, validates advertised and actual streamed size, strict UTF-8, JSON media type and valid JSON.
- Rejects HTTP errors, incomplete/safety-blocked/refused or tool/multiple-step Gemini outputs. Accepts exactly one native `model_output` text part from a completed interaction and transforms it to E4-B1's one-message `output_text` envelope, stripping Google usage/model/id/timestamps. Proposal semantics remain subject to unchanged E4-B1/E4-A **`unverified` and human-approval** checks.

**Important caveats:** Google's documentation describes support for the request format and a subset of JSON Schema, but this does **not** establish actual live full-lesson schema acceptance by the user's Gemini account/model. Real-model availability/terms, fees/quotas and token cap must be checked at a separately authorized first-live trial. The 4,096 accepted B1 output-token setting is not a proven per-trial free-quota/cost cap. The adapter is NOT imported into Next.js routes and cannot make a real network request without a future explicitly supplied HTTP client.

Current official docs for compatibility review:
- https://ai.google.dev/api/interactions-api
- https://ai.google.dev/gemini-api/docs/migrate-to-interactions
- https://ai.google.dev/gemini-api/docs/structured-output

**Post-GREEN tests have not yet been run on the user's local checkout.** Required user-run evidence: **45/45 focused**, **2,658/2,658 full regression in 159 files** (arithmetic target), `npx tsc --noEmit` clean, `npm run lint` 0 errors/0 warnings, `npm run build` successful, final synchronized/clean `git status`. No formal completion or live testing permission should be inferred from the source review.

### PowerShell verification

```powershell
git pull --ff-only
git status

npx vitest run tests/e4b3cGeminiRequest.test.ts tests/e4b3cGeminiBoundary.test.ts
npx tsc --noEmit
npm run lint

npx vitest run
npm run build
git status
```

If the focused tests fail, share the exact assertions and TypeScript diagnostics. Correct only new E4-B3C-A adapter/spec files (or genuine new-test harness defects while preserving meaningful coverage). The project’s previous Vite native-config advisory is non-blocking and distinct from ESLint warnings.

**Stop after offline GREEN verification.** Separate formal E4-B3C-A acceptance, E4-B3C-B offline quotas/admission, first real Gemini request/credentials and actual EEA user release require distinct explicit approval. E4-B3B remains automated GREEN-verified but not formally accepted.


## October 19, 2026 — GREEN user-run full regression passed; test-only ESLint correction pending local recheck

The user provided full Windows PowerShell output after pulling `f690a8f` into local tracked `feature/e4b3c-a-gemini-offline-red`:

- `git pull --ff-only`: fast-forward `d322932..f690a8f`; two files changed (new adapter, this doc).
- `git status`: clean, up to date with remote before validation.
- Focused `npx vitest run tests/e4b3cGeminiRequest.test.ts tests/e4b3cGeminiBoundary.test.ts`: **2/2 suites passed, 45/45 tests**, 22 request and 23 boundary.
- `npx tsc --noEmit`: **passed** without diagnostics.
- `npm run lint`: **FAILED with exactly 1 error, 0 warnings**: `tests/e4b3cGeminiBoundary.test.ts:305:5` `@next/next/no-assign-module-variable` on `const module = read("lib/exploreGeminiTransport.ts");`. Not an adapter/runtime error.
- Full `npx vitest run`: **159/159 suites passed, 2,658/2,658 tests passed** in 49.93 seconds; accepted prior tests remained green.
- `npm run build`: Next.js **16.3.5** production build successfully compiled, passed TypeScript and generated **7/7 static pages**; no new live Gemini route in the route list.
- Final `git status`: clean and up to date with origin.
- Vitest Vite native config-loader advisory is unrelated to ESLint.

**Constrained correction committed AFTER this user's run:** `tests/e4b3cGeminiBoundary.test.ts` source-isolation test only, changed the local variable name `module` to `adapterSource` at its declaration and one `expect(...)` use. **No test count, test predicate, assertions, implementation, accepted source, engine, UI or API route changed.** This fixes the specific reserved-variable lint rule by renaming, without weakening security validation.

**GREEN formally unverified until user reruns post-fix lint**; the previous focused/full tests and build passed on the old revision and remain evidence, but post-fix results are not yet observed. User should run:

```powershell
git pull --ff-only
npm run lint
npx tsc --noEmit
npx vitest run tests/e4b3cGeminiRequest.test.ts tests/e4b3cGeminiBoundary.test.ts
npx vitest run
npm run build
git status
```

Expected outcome, **not yet verified on fixed revision**: 0 ESLint errors/0 warnings, 45/45 focused, 2,658/2,658 full in 159 files, clean TypeScript/build and Git. No real Google request, credential/billing/quotas, route/UI activation, merge or deployment is authorized. Separate formal 100% E4-B3C-A user acceptance is required after verification; E4-B3B also remains automated GREEN-verified but not formally accepted.


## October 19, 2026 — Final post-ESLint-correction GREEN verified; awaiting formal acceptance

The user supplied a complete post-correction PowerShell log for `feature/e4b3c-a-gemini-offline-red` after `git pull --ff-only` fast-forwarded **`f690a8f..42ed6d3`**, affecting **only** `tests/e4b3cGeminiBoundary.test.ts` (two local-variable rename sites, no changed assertions) and this documentation.

Results independently reviewed from the user's displayed command outputs:

| Check | Observed result |
| --- | --- |
| `npm run lint` | **Passed, 0 errors, 0 warnings**, without ESLint diagnostics. |
| `npx tsc --noEmit` | **Passed**, no TypeScript errors. |
| `npx vitest run tests/e4b3cGeminiRequest.test.ts tests/e4b3cGeminiBoundary.test.ts` | **45/45 passed in 2/2 test files**, request **22/22**, boundary **23/23**; duration **754ms**. |
| `npx vitest run` | **2,658/2,658 tests passed, 159/159 test files passed**; duration **39.77 seconds**. All previously accepted milestone tests stayed green. |
| `npm run build` | **Next.js 16.3.5 compiled**, TypeScript passed, **7/7 static pages** generated. Existing route list unchanged: `/api/ai/explore`, `/api/ai/infographic`, `/api/ai/plan`; no Gemini/live route exists. |
| `git status` | **Branch synchronized with origin; working tree clean** at this checkpoint. |
| Vitest native config advisory | **Nonblocking** CJS/ESM `vitest.config.ts` notice; not an ESLint warning or current build failure. |

**Outcome:** E4-B3C-A Gemini transport **automated offline GREEN meets all required acceptance criteria**. The one previous ESLint failure caused by the reserved local variable `module` is resolved. The transport is still **injected HTTP fake-only** and disconnected from actual API routes; existing E4-A/B1/B2/B3A/B3B, Infographic, Studio and DOT renderer remain frozen.

**FORMAL USER ACCEPTANCE IS NOT YET GRANTED.** Ask the user separately whether they approve E4-B3C-A as **100% complete**, and whether they authorize **E4-B3C-B planning only** for Gemini quota/consent/cost admission. A planning-only "yes" must never be interpreted as permission for RED implementation, GREEN implementation, a real Google key, a real external request, an account-tier upgrade, public schoolchild access, any billing or deployment.

Potential later live-usage blockers remain explicit: free-tier availability/quotas must be checked for the user's Google AI Studio project; Google's EEA/under-18 restrictions must be reviewed; model and deeply nested schema must be tested live only with separately approved action; the native 4,096 output token cap and admission scheme need hard gates, token usage accounting and one-shot enforcement. Offline tests do NOT demonstrate live model compatibility, educational factual quality, real free-tier eligibility, multi-process one-use durability or live safety.

**This status recording is a doc-only GitHub update made AFTER the user's clean/synchronized Git log.** Their local checkout must pull this subsequent documentation commit before claiming *current* synchronization with GitHub.


## October 19, 2026 — Formal 100% acceptance and E4-B3C-B planning-only authorization

After the documented **45/45 focused and 2,658/2,658 full offline GREEN** local checks with clean lint/TypeScript/build, the user explicitly replied **"yes"** to:

> "Do you formally approve E4-B3C-A as 100% complete and authorize E4-B3C-B planning only?"

This grants two narrow actions, **both confirmed**:

1. **E4-B3C-A accepted at 100%.** Freeze the completed `lib/exploreGeminiTransport.ts`, both E4-B3C-A test suites and accepted E4-A/B1/B2/B3A and all engine/UI modes. The transport remains **injected-offline only** with a synthetic `offline-` key and no activated route.
2. **E4-B3C-B planning only authorized.** Draft a **separate Markdown specification on a new child branch** examining private Gemini free-tier/project status, rate limits/quota, single-call consent, one-shot local admission, secret isolation and provider-native input/output settings. No RED tests, GREEN code, real API request, live key, environment configuration, charge, quota consumption, route/UI, merge or deployment is included.

**Important:** The prior E4-B3B *OpenAI-centric offline one-shot simulation* is automated GREEN-verified but remains **not formally 100% accepted**. This acceptance specifically closes E4-B3C-A; it does not change the state of E4-B3B or authorize OpenAI usage. Future Gemini live access requires distinct, explicit approval after safeguards and account/terms/pricing review.

**Formal acceptance recorded by documentation-only commit.** The user's prior local Git cleanliness/synchronization was observed before this documentation-only commit; pull updates locally as needed before new development.
