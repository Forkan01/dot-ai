# DOT AI — E4-B3B First Live Trial Safeguards — RED Contract v1

**Status (2026-10-19): E4-B3B AUTOMATED GREEN USER-VERIFIED — 54/54 focused tests across 2 suites; full regression 2,613/2,613 across 157 files; TypeScript passed; ESLint 0 errors/0 warnings; Next.js production build passed (7/7 static pages); Git clean and synchronized. FORMAL E4-B3B USER ACCEPTANCE PENDING. No live provider HTTP, credentials, billing, real route activation, UI, merge or deployment.**

**Isolated branch:** `feature/e4b3b-explore-first-live-red`, based on accepted E4-B3A plus the E4-B3B planning document from `feature/e4b3b-explore-first-live-test-plan`.

## 1. Scope and accepted baseline

E4-B3B is staged in distinct gates: planning → **this RED phase** → separate offline-only GREEN authorization → separate explicit permission for **one** billable live request, including selected model, current actual prices, billing account controls, real secret handling and consent. Do not conflate them.

Freeze **E4-A through E4-B3A**, accepted E1–E3, T20/T21, existing Explore UI, Infographic, Studio, scenes, camera/RAF and dot/particle engine. Prior accepted user-run baseline: **2,559/2,559 tests in 155 files**, warning-free ESLint, clean TypeScript, successful Next.js build (7/7 static pages), clean Git. No alteration of accepted files for RED.

The existing E4-B2 `app/api/ai/explore/route.ts` stays off by default and does not import the E4-B3A adapter or anything in E4-B3B. **NO actual new Next.js live route is created in RED.** Route/security rules below are exercised using isolated in-memory `Request` objects. A public/production endpoint requires a further, separate security and deployment review.

## 2. Proposed RED-only TypeScript surface

New inert file `lib/exploreAiLiveTrialGate.ts`, with types and a disabled/fail-closed placeholder:

```ts
import type { ExploreAiMockProviderPayloadV1 } from "@/lib/exploreAiProviderGateway";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";

export interface ExploreAiLiveTrialUsageV1 {
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}
export interface ExploreAiLiveTrialDispatchResultV1 {
  readonly response: unknown;
  readonly usage: ExploreAiLiveTrialUsageV1;
}
export type ExploreAiLiveTrialDispatchV1 = (
  payload: ExploreAiMockProviderPayloadV1,
  signal: AbortSignal
) => Promise<ExploreAiLiveTrialDispatchResultV1>;

export interface ExploreAiLiveTrialPolicyV1 {
  readonly maxInputTokens: number;             // pre-call hard bound
  readonly maxOutputTokens: number;            // no more than E4-B1's 4096
  readonly maxCostMicroUsd: number;            // integer micro-USD, not an enforced upstream cap
  readonly inputPriceMicroUsdPerMillion: number;
  readonly outputPriceMicroUsdPerMillion: number;
  readonly timeoutMs: number;
}
export interface ExploreAiLiveTrialDependenciesV1 {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly authorizedForOneCall: boolean;      // server-held, never client supplied
  readonly providerHardLimitConfirmed: boolean; // verify externally before real activity
  readonly apiKey?: string;                    // fake strings ONLY in RED/GREEN tests
  readonly model?: string;                     // offline-test-model only in RED/GREEN
  readonly policy?: ExploreAiLiveTrialPolicyV1;
  readonly resolveLesson?: (id: string) => ExploreLessonV1 | null;
  readonly countInputTokens?: (payload: ExploreAiMockProviderPayloadV1) => number;
  readonly dispatch?: ExploreAiLiveTrialDispatchV1; // injected fake ONLY during GREEN
}
export interface ExploreAiLiveTrialPrivateReceiptV1 {
  readonly status: "accepted" | "rejected";
  readonly model: string;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  readonly estimatedCostMicroUsd: number | null;
}
export interface ExploreAiLiveTrialGateV1 {
  handle(request: Request): Promise<Response>;
  readPrivateReceipt(): ExploreAiLiveTrialPrivateReceiptV1 | null;
}
export function createExploreAiLiveTrialGate(
  dependencies: ExploreAiLiveTrialDependenciesV1
): ExploreAiLiveTrialGateV1;
```

**RED behavior:** constructor returns an object whose `handle` returns a safe **403** when disabled or non-development. Enabled handling must deliberately reject with an "E4-B3B RED placeholder" error *without invoking `dispatch`*, not act as a functional GREEN implementation. Private receipt starts as `null`. No real network import, no secrets read, no executable route.

## 3. Green target — require a fresh authorization AFTER valid RED

An offline-only, server-owned **one-shot admission gate** for a local manual trial. Even in GREEN, `dispatch` must be required and provided **only by the test's injected fake**. The new gate is not connected to the existing B2 route, is not imported into UI, does not read `process.env` or call `fetch`, and cannot be activated by `DOT_EXPLORE_AI_LOCAL_ENABLED`.

### Local authorization and request shape

Use in-memory `Request` for exact `http://127.0.0.1:3000/api/ai/explore/live` or same-origin `http://localhost:3000/api/ai/explore/live`; require POST, JSON, matching **Origin**, non-conflicting Host / forwarded host and proto, no query/hash, no HTTPS, LAN or public hostname, no redirects and safe fetch-site metadata. Any negative control rejects **before token counting or simulated dispatch**. Do not mistake origin checks for authentication.

The only permitted first-trial client JSON body has exact keys:

```json
{
  "mode": "explain-object",
  "prompt": "Explain the switch in this circuit.",
  "lessonId": "circuit-components",
  "objectId": "switch",
  "consentToExternalTransmission": true,
  "confirmOneBillableCall": true
}
```

The prompt must be bounded, nonempty plain text. Reject extra settings such as `model`, `apiKey`, `endpoint`, `maxOutputTokens`, `approved`, `tools`, `scene`, `commands`, `autoApply`, `budget`, and `propose-lesson`. The two human-confirmation booleans are **independent and both required**. This test-only body is not proof of externally obtained consent; the first actual live call needs a user-visible, immediate confirmation through a separately authorized workflow.

### Secret, model and spending admission

Server config must require `enabled === true`, `isDevelopment === true`, `authorizedForOneCall === true`, `providerHardLimitConfirmed === true`, a bounded **synthetic test key**, exact offline sentinel `model:"offline-test-model"`, server-owned lesson resolver, strict server token counter and injected fake `dispatch`. A boolean saying an account hard limit is configured is **only a test-injection simulation**, not proof of provider enforcement.

Policy fields must be bounded finite safe integers. Cap `maxInputTokens` at **2048**, `maxOutputTokens` at **4096**, `timeoutMs` at **20,000**, and require positive `maxCostMicroUsd` and conservative server-owned input/output price rates (micro-USD per million tokens); no client price, budget, model or token override.

Calculate pre-call worst-case estimate from server-counted input tokens and allowed output token ceiling **before dispatch** using checked integer arithmetic and upward rounding to **micro-USD**. Deny simulated dispatch when count invalid/excessive or upper-bound estimate exceeds approved cap. This preflight computation is not a guarantee of actual upstream spending; B3B live-activation needs real provider/account enforcement and actual model rates.

Once all guards pass, atomically **consume the single-use admission permit before invoking any asynchronous dispatcher**. Parallel requests, double clicks, failures, 429/5xx, timeouts and ambiguous completion cannot start another call. No automatic retry. A new instance does **not** constitute a durable spending limit; persisted/centralized admission, multi-process behavior, hard cap and production security remain unsolved and must be reviewed before any real activation.

### Offline response/receipt validation

In GREEN, call accepted `buildExploreAiMockPayload` with server-owned `getExploreLessonFixture`/resolver and send no raw dot geometry, script, private data or user keys. Validate the fake `dispatch` result's usage using exact safe integer token counts, trusted offline model sentinel, per-request token ceilings and checked micro-USD estimates. Missing, invalid or excessive usage must fail closed; never claim an actual provider charge from a simulation.

Pass only `dispatchResult.response` into unchanged E4-B1 `previewExploreAiMockProvider`, which must in turn validate E4-A semantics and `requiresApproval:true`. Failure/refusal/incorrect object/forged verified claim/malformed JSON must return only sanitized errors and consume the permit. Client-visible success contains **exactly** `{proposal,requiresApproval:true,warning}`; never include usage, credential, billing model, endpoints, scene-edit commands or approval flags.

Expose a **private in-process** `readPrivateReceipt()` with status/model/usage/estimated micro-USD *only*, never prompts, keys or raw provider bodies; client-visible HTTP response must not disclose the receipt. If usage is unavailable or the outcome ambiguous, receipt should indicate rejected / unknown rather than fabricated zero spend. Do not persist/print secrets.

All HTTP responses: `Cache-Control:no-store`, `Vary:Origin`, `X-Content-Type-Options:nosniff`. Reject disabled/non-dev/remote origins with 403, invalid method with 405, non-JSON with 415, streamed body >4096 bytes with 413, bad JSON/intents with 400, missing mock dependencies with 503, simulated provider/validation issues with 502, already-spent permit with 409. These are proposed outcomes for offline tests only.

## 4. RED files and test matrix

Stage **four new files only**:

1. This specification.
2. `lib/exploreAiLiveTrialGate.ts`: typed inert RED placeholder.
3. `tests/e4b3bExploreLiveAdmission.test.ts`: offline security, body/consent, limits and one-shot scenarios.
4. `tests/e4b3bExploreLiveReceipt.test.ts`: offline mocked usage, sanitized receipts, accepted E4-A/E4-B1 preview, refusal/error and source isolation.

Use fake dispatch functions in unit tests. Do **not** create a new Next.js route, actual HTTP client, key, environment file or enabled flag. The gate must call neither fake nor global network in its RED stub. Negative disabled/source-isolation tests may pass; positive behavior and guard outcomes must show genuine behavioral RED failures, not import/TypeScript errors. Report the actual count rather than assume all must fail.

## 5. Next gates and verification

User must check out the new branch and run `npx tsc --noEmit` and the two focused RED files, sharing aggregate RED outcomes and any TypeScript/import errors. Repair broken harness issues only in **new B3B files** and rerun if needed.

After that, seek **new explicit user permission for E4-B3B GREEN**: implementation of injected-fake-only security and accounting with live route still absent/disabled. User verifies new focused and **full regression starting from 2,559 baseline plus actual new tests**, ESLint zero warnings, TypeScript, Next.js build, Git clean and then provides a distinct acceptance.

**Absolutely no real OpenAI call** is permitted by passing offline tests. A real call needs later specific authorization specifying approved model/current pricing, full prompt disclosure/consent, hard provider caps, local one-shot activation, user-provisioned real key and separate safety review. E4-C UI, merges and deployments also require separate permission.

### PowerShell RED handoff

```powershell
git fetch origin
git switch --track origin/feature/e4b3b-explore-first-live-red
git status
npx tsc --noEmit
npx vitest run tests/e4b3bExploreLiveAdmission.test.ts tests/e4b3bExploreLiveReceipt.test.ts --reporter=dot *> "$env:TEMP\dot-e4b3b-red.log"
Select-String -Path "$env:TEMP\dot-e4b3b-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If branch already exists: `git switch feature/e4b3b-explore-first-live-red` and `git pull --ff-only`. Do not run a local server or set any live flag.


## October 19, 2026 — RED staging summary and required user-run evidence

With explicit authorization for **specification and failing RED only**, the isolated branch stages **four new files** relative to the accepted E4-B3B planning branch:

- This RED contract.
- `lib/exploreAiLiveTrialGate.ts`: typed inert fail-closed placeholder, disabled requests return safe 403, enabled requests throw a RED marker before any fake dispatcher invocation; no route, provider connection, secrets or network access.
- `tests/e4b3bExploreLiveAdmission.test.ts`: **28 tests** covering local-only authority and method gates, two independent consents, fixed first-trial object mode, body size/UTF-8, server-only prerequisites, token and estimated-cost preflight, no dispatch on bad input, permit atomicity, and existing-source isolation.
- `tests/e4b3bExploreLiveReceipt.test.ts`: **26 tests** covering E4-B1/E4-A unverified preview binding, private simulated usage/model/cost receipt, missing/excessive usage, simulated upstream refusal/errors/timeout, one-shot consumption, no retries, and no real-network/source leakage.

**Total new tests: 54 across 2 new test files**. Prior accepted full baseline: **2,559 tests across 155 files**. Arithmetic-only future full GREEN target: **2,613 tests across 157 test files** (not an executed result).

Two bounded RED test-harness clarifications were committed before handoff: safely type the deferred concurrent fake-dispatch resolution; and explicitly distinguish **pre-call estimate under cap** from **post-response reported usage over cap** while asserting the fake was called only once. No test cases, predicates, safety checks or accepted source were removed.

The assistant can inspect the GitHub diff but has **not executed Vitest, ESLint, TypeScript or the Next.js build in the user's local Windows checkout**. RED is considered verified only after the user locally confirms TypeScript has no errors, focused tests execute (import/transform works), and the failing assertions are behavioral rather than a broken harness.

```powershell
git fetch origin
git switch --track origin/feature/e4b3b-explore-first-live-red
git status
npx tsc --noEmit
npx vitest run tests/e4b3bExploreLiveAdmission.test.ts tests/e4b3bExploreLiveReceipt.test.ts --reporter=dot *> "$env:TEMP\dot-e4b3b-red.log"
Select-String -Path "$env:TEMP\dot-e4b3b-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If the tracking branch is already locally created, switch to it normally and pull. Some tests that assert safe disabled/status/source behavior may pass in RED. Report any TypeScript errors and the aggregate RED count; attach relevant failure stacks for suspected harness errors.

**STOP AFTER RED.** Separate approval is required before E4-B3B offline-only GREEN safeguards. Further explicit user approvals are required for an API model and pricing, actual credential, hard provider-side budget protections, personal-data transmission, the first billable call, any route/UI integration, merge or deployment.


## October 19, 2026 — Verified user-run RED, awaiting GREEN authorization

The user checked out `feature/e4b3b-explore-first-live-red` from the tracked remote branch. User-provided PowerShell evidence:

- `git fetch origin` completed and discovered both the planning and RED feature branches.
- `git switch --track origin/feature/e4b3b-explore-first-live-red` succeeded.
- `git status`: **up to date with origin; nothing to commit; working tree clean**.
- `npx tsc --noEmit`: **passed with no TypeScript diagnostics**.
- `npx vitest run tests/e4b3bExploreLiveAdmission.test.ts tests/e4b3bExploreLiveReceipt.test.ts --reporter=dot`: **2 failed test files; 49 failed | 5 passed (54 tests)**. Reported duration **716ms** (transform 285ms, import 384ms, tests 141ms).

These aggregate results are consistent with intentionally unfinished, fail-closed enabled handling and intact disabled/security test cases. **The user provided summary counts only, not individual failure traces.** Do not claim all 49 failure diagnostics were individually audited, but the test suites executed and TypeScript passed. Do not change accepted RED test assertions just to make GREEN pass.

**Next separate approval gate:** Request user authorization for **E4-B3B offline GREEN only**: implement the new `lib/exploreAiLiveTrialGate.ts` in-memory manual trial gate with both consents, exact localhost/Origin guard, strict fixed first-explanation intent, bounded JSON, server-owned token/cost preflight, atomic one-shot admission, required injected fake dispatch, private sanitized receipt, and E4-B1/E4-A review-only preview.

No new route may be enabled or created, and no real HTTP connection, provider API key, billing, environment flags, UI, merge or deployment is authorized. Preserve accepted E4-A/B1/B2/B3A and all other established product boundaries. Fix only genuine harness defects, if any, in **new E4-B3B tests/spec** without weakening meaningful checks.

**Projected full GREEN target (arithmetic only): 54/54 E4-B3B focused and 2,613/2,613 full tests across 157 files**, with warning-free ESLint, clean TypeScript, successful Next.js production build and clean Git — none yet verified after GREEN. User-run GREEN and a separate formal 100% acceptance gate will remain necessary. The eventual *first billable call* requires yet another specific user approval, model/pricing/budget, provider-side controls and privacy consent.


## October 19, 2026 — GREEN implemented (offline simulation only), not yet verified

Following user approval of **E4-B3B GREEN** after their TypeScript-clean 49-failed/5-passed RED run, the new isolated `lib/exploreAiLiveTrialGate.ts` now implements:

- Fail-closed `enabled` + development + explicit single-call authorization + simulated provider-limit confirmation.
- Exact HTTP local port 3000, same-origin `POST`, exact `/api/ai/explore/live` path and safe Host/forwarded/fetch-site headers; this is an **in-memory test handler, NOT a registered Next.js route**.
- At most 4,096 JSON UTF-8 body bytes; exact six first-trial JSON keys, both independent consent booleans, and fixed `explain-object` / `circuit-components` / `switch` benign prompt.
- Server-only **offline-test-model** sentinel and `offline-` synthetic credential placeholder, a required injected simulated `dispatch`, trusted fixture resolver and input token counter. No real secret read and **no global network fallback**.
- Checked integer micro-USD preflight estimate: trusted input token count + **policy** maximum output token count, conservative simulated token prices and server cap, all before fake dispatch. No client overrides or retries.
- An in-memory single-use permit consumed *before awaiting* a callback, including concurrent/double-submission/failure paths. This is **not durable across multiple processes or restarts** and must never be treated as actual provider-side spending enforcement.
- `AbortSignal.timeout` + bounded simulated async callback, input/output usage/model validation, sanitized private in-process cost receipt, and a failure receipt with unknown tokens rather than fabricated zero cost.
- Review-only B1/E4-A proposal validation, unchanged canonical two-role structured schema, no scene changes, no persistence, no auto-approval and no raw provider/account metadata returned over HTTP.

**Important future-live blocker:** Accepted E4-B1's typed payload still sets `max_output_tokens:4096`, even when the separate offline policy uses a lower output-use estimate such as `256`. E4-B3B GREEN checks reported fake usage against the policy but **does not change the provider request's actual output-token cap**. Because this new gate has no real provider connection, it cannot spend money. Before *any* later real call, an independently approved, technically enforced server-owned output limit, accurate compatible live model, real usage metering and upstream billing controls must be designed and validated. The `providerHardLimitConfirmed` boolean is a *simulated test prerequisite*, not proof of a configured provider hard limit.

**Source check:** GitHub compare against the user-verified RED doc checkpoint `a65f9eb6b664b0b1d3efa04634bbeba80a63a192` showed only the **new E4-B3B gate file** changed for runtime code; the 54 RED tests and all previously accepted source remained unchanged. This documentation status is the only additional modified file.

**Local GREEN tests have NOT been executed or claimed passing by the assistant.** User to verify target **54/54 focused**, **2,613/2,613 full regression across 157 files** (arithmetic only, not real observed counts), `npx tsc --noEmit`, `npm run lint` with zero errors/warnings, `npm run build`, and clean synchronized Git.

### Windows PowerShell — GREEN validation

```powershell
git pull --ff-only
git status

npx vitest run tests/e4b3bExploreLiveAdmission.test.ts tests/e4b3bExploreLiveReceipt.test.ts
npx tsc --noEmit
npm run lint

npx vitest run
npm run build
git status
```

If any test fails, share its name/actual assertion and TypeScript/lint output. Repair within **new E4-B3B files only**, retaining the 54 assertions and frozen E4-A/B1/B2/B3A modules. Passing automated checks would make E4-B3B GREEN ready for a **separate formal 100% user acceptance**; it would **NOT authorize a real OpenAI call**, additional billing, API credentials, live route, user UI, merge or deployment.


## October 19, 2026 — User-run GREEN: one concurrent-admission failure; narrow fix staged

The user uploaded a complete post-GREEN local PowerShell log after pulling `e901ec5` on `feature/e4b3b-explore-first-live-red`:

- `npx vitest run tests/e4b3bExploreLiveAdmission.test.ts tests/e4b3bExploreLiveReceipt.test.ts`: **53/54 passed**; receipt suite **26/26**, admission suite **27/28**.
- Sole failure, **unchanged RED test** `denies concurrent double submissions before a slow fake dispatcher returns`, `tests/e4b3bExploreLiveAdmission.test.ts:350`: expected status **409**, received **502**. The scenario starts two requests without waiting for the first stream read; the second can reach the one-use permit before the first.
- `npx tsc --noEmit`: **passed** without diagnostics.
- `npm run lint`: **passed**, no errors or warnings.
- `npx vitest run`: **2,612/2,613 tests passed in 157 files (156 suites passed, 1 failed)**, with the *same* concurrent-admission failure only. No accepted previous suite failed.
- `npm run build`: **successful** Next.js 16.3.5 production build, static pages **7/7**; the existing Explore mock-only HTTP route remains unconnected to the new gate.
- `git status`: clean, synchronized with origin.
- Vite native config-loader advisory is independent and nonblocking.

**Diagnosis:** The single-use `consumed` flag was set after awaiting body-stream parsing. Both concurrent calls saw `consumed:false` before their first await; whichever parsing completed first could consume the permit, leaving the other to wait until the simulated one-second timeout and return 502. Thus the intended first-in request was not guaranteed priority.

**Constrained fix staged in `lib/exploreAiLiveTrialGate.ts` only:** add `admissionPending`, synchronously deny 409 when either `admissionPending` or `consumed` is set, and reserve pending status *before the first body-stream await*. Release `admissionPending` in `finally` for invalid/incomplete and finished requests. Continue consuming the actual `consumed` one-shot permit only after all trusted validation and preflight succeed, and never restore it after dispatch/failure. No test case or security assertion removed. This also preserves 400/403/405/413/415/503 for non-concurrent invalid calls and leaves retry/fake provider semantics unchanged.

**Do not claim post-fix GREEN yet.** User must pull the fix and rerun focused test, TypeScript, ESLint, full regression, production build, final Git status. Expected outcome is **54/54 focused** and **2,613/2,613 full**, but these results are not yet observed.

```powershell
git pull --ff-only
npx vitest run tests/e4b3bExploreLiveAdmission.test.ts tests/e4b3bExploreLiveReceipt.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

No real provider request, external credentials, billing, endpoint activation, UI change or deployment is authorized or introduced. User must separately grant formal acceptance after successful local verification; do not advance to live usage.


## October 19, 2026 — Post-concurrency-fix GREEN fully verified; await formal user acceptance

The user provided a complete Windows PowerShell log after pulling latest commit `0b01df9` on `feature/e4b3b-explore-first-live-red`:

- `git pull --ff-only`: fast-forward `e901ec5..0b01df9`, changing only `lib/exploreAiLiveTrialGate.ts` and this E4-B3B spec.
- Focused `npx vitest run tests/e4b3bExploreLiveAdmission.test.ts tests/e4b3bExploreLiveReceipt.test.ts`: **2/2 suites passed, 54/54 tests** (admission **28/28**, receipt **26/26**), duration **1.05 seconds**.
- `npx tsc --noEmit`: **passed without diagnostics**.
- `npm run lint`: **passed with zero errors and zero warnings**.
- Full `npx vitest run`: **157/157 suites passed; 2,613/2,613 tests passed**, duration **47.26 seconds**.
- `npm run build`: Next.js **16.3.5** production build compiled, passed TypeScript, and generated **7/7 static pages**. Existing routes listed are `/api/ai/explore`, `/api/ai/infographic` and `/api/ai/plan` (none is the proposed `/api/ai/explore/live` route).
- Final `git status`: **branch up to date with origin; clean working tree**.
- Existing Vite config-loader ESM/CommonJS warning is a non-blocking **Vitest warning**, not an ESLint warning.

**The previous one failing concurrent double-submission test is now passing, unmodified.** The synchronous temporary `admissionPending` reservation eliminates the scheduling race before streamed body validation; the final one-use permit still becomes irrevocable only once admitted to simulated dispatch.

**Result: all user-run E4-B3B OFFLINE GREEN automated acceptance criteria met. READY FOR FORMAL USER ACCEPTANCE, but explicit 100% acceptance has NOT yet been provided.** Freeze existing code/tests and keep RED/GREEN results traceable. Do not mark formally accepted or begin any live work until distinct user action.

### Future live-usage blockers remain open

Passing 2,613 offline tests does **not** mean DOT can safely make a billable model request. Accepted E4-B1 payload specifies `max_output_tokens:4096`, while an E4-B3B simulated policy may estimate against a lower cap such as `256`. No technical code enforcing a lower *actual* provider request cap has been authorized/implemented. The current in-memory permit is not durable across processes/restarts; fake token counter and fake `providerHardLimitConfirmed` configuration are not provider proofs; no real model/strict-schema verification, current pricing approval, privacy confirmation, actual project-scoped credential, usage metering, budget hard stop or live-only route exists.

Any E4-B3B live testing must be a separately scoped and **specifically user-authorized** future milestone, with exact provider model/pricing, one-time billable amount, data-to-send, provider-side hard limits and actual one-use admission. E4-C UI, merge and deployment remain unauthorized.
