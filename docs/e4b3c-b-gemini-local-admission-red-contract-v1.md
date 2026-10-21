# E4-B3C-B — Gemini Local Admission and Quota Safety: RED → OFFLINE GREEN Contract v1

**Status (2026-10-21): E4-B3C-B OFFLINE GREEN — FORMALLY USER-ACCEPTED.** User's Windows verification passed: **2,709/2,709 tests in 161 suites**, TypeScript, ESLint, Next.js production build, and clean synchronized Git (before documentation/test-log cleanup). All **51/51** E4-B3C-B tests passed as part of the full run (24 local admission + 27 quota/receipt). No actual Gemini/OpenAI requests, credentials, real quota/billing validation, provider routes, UI wiring, merge, or deployment. Later cleanup removes only temporary test logging; re-running verification on that final cleanup revision is still recommended.

**Branch:** `feature/e4b3c-b-gemini-admission-red`, created directly from the completed E4-B3C-B planning branch `feature/e4b3c-b-gemini-safety-plan` (user commit `deb60bd`).

## 1. Accepted and frozen baseline

- **E4-B3C-A Gemini adapter**: 100% formally user-accepted; 45/45 focused and full 2,658/2,658 tests in 159 files, TypeScript + ESLint clean, Next.js build successful. `lib/exploreGeminiTransport.ts` remains **injected HTTP-only** and accepts only synthetic test secrets. It has **no live provider connection or route**.
- **E4-A/B1/B2/B3A**, DOT particle engine, Explore, Infographic and Studio are frozen.
- **E4-B3B** OpenAI-oriented local simulation is automated GREEN-verified but **not separately formally accepted**. It is a reference for understanding synchronous one-shot races, not an authorized module to modify/reuse for live Gemini.
- Gemini may be evaluated in an adult developer private setting in future, but **no free-tier account eligibility or model access** is proven by this RED milestone. Google terms for public EEA users and minors remain a release blocker. See `docs/e4b3c-b-gemini-local-admission-plan-v1.md`.

**Historical RED-stage note (superseded by the 2026-10-21 offline GREEN acceptance below):** The user has approved E4-B3C-B specification and intentionally failing RED tests, not code functionality or a live trial.** Every new behavior remains deliberately absent.

## 2. New isolated files — exactly four

1. This Markdown specification.
2. `lib/exploreGeminiLocalAdmission.ts`: typed, inert RED-only gate. Disabled/non-dev requests return **403** with no-store/same-origin-safe headers. Enabled handling throws an explicit RED placeholder error **without calling even the supplied fake dispatcher**. No network fallback, secrets, environment reads, Next.js route or UI imports.
3. `tests/e4b3cBLocalAdmission.test.ts`: **24 tests**, covering authority/origin, consent, body limits, single-use dispatch, concurrent call reservation and route isolation.
4. `tests/e4b3cBQuotaAndReceipt.test.ts`: **27 tests**, covering *synthetic* project quota/usage, token restrictions, simulated response normalization, sanitation and no retry.

Total new tests: **51 in two new suites**. Last actually observed baseline: 2,658/2,658 across 159 files. Arithmetic-only future GREEN expectation (not executed): **2,709 tests across 161 suites**.

## 3. Proposed GREEN-only contract (DO NOT IMPLEMENT WITHOUT A NEW YES)

### A. Typed API (staged now, behavior stub only)

```ts
export interface ExploreGeminiQuotaSnapshotV1 {
  readonly tier: "free";
  readonly requestsPerMinuteRemaining: number;
  readonly requestsPerDayRemaining: number;
  readonly inputTokensPerMinuteRemaining: number;
}

export interface ExploreGeminiLocalPolicyV1 {
  readonly maxInputTokens: number;   // <= 2048
  readonly maxOutputTokens: number;  // <= 256, simulated dispatch cap only
  readonly maxRequestBytes: number;  // <= 4096
  readonly timeoutMs: number;        // <= 20000
}

export interface ExploreGeminiLocalUsageV1 {
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export type ExploreGeminiLocalDispatchV1 = (
  payload: ExploreAiMockProviderPayloadV1,
  signal: AbortSignal,
  allowedOutputTokens: number
) => Promise<{
  readonly response: unknown;
  readonly usage: ExploreGeminiLocalUsageV1;
}>;

export interface ExploreGeminiLocalAdmissionOptionsV1 {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly serverAuthorizedOneCall: boolean;
  readonly userReviewedOutboundContext: boolean;
  readonly model: string; // test-only gemini-3.8-flash sentinel
  readonly quota?: ExploreGeminiQuotaSnapshotV1;
  readonly policy?: ExploreGeminiLocalPolicyV1;
  readonly resolveLesson?: (lessonId: string) => ExploreLessonV1 | null;
  readonly countInputTokens?: (payload: ExploreAiMockProviderPayloadV1) => number;
  readonly dispatch?: ExploreGeminiLocalDispatchV1; // fake callback only
}

export interface ExploreGeminiLocalReceiptV1 {
  readonly status: "accepted" | "rejected";
  readonly model: string;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
  readonly quotaChecked: boolean;
}

export function createExploreGeminiLocalAdmission(
  options: ExploreGeminiLocalAdmissionOptionsV1
): {
  handle(request: Request): Promise<Response>;
  readPrivateReceipt(): ExploreGeminiLocalReceiptV1 | null;
};
```

This interface is a **simulation-only harness**, not a provider access credential, true rate-limit source, billing controller or real provider output cap.

### B. Strict local/request gates

- `enabled === true`, `isDevelopment === true`, `serverAuthorizedOneCall === true`, and `userReviewedOutboundContext === true` are independent server-injected prerequisites. Simulated bool values **do not prove human consent**, which needs a separate user-visible live approval later.
- Restrict `Request` to local HTTP `http://127.0.0.1:3000/api/ai/explore/gemini-trial` or same-path `http://localhost:3000`; require matching exact Origin, correct Host/forwarded authority, safe fetch-site metadata and POST with JSON. An in-memory Request test is **not** a Next.js HTTP route or authentication mechanism.
- Read <= 4096 bytes with strict UTF-8 and safe Content-Length, including streamed size. Reject malformed/extra JSON keys and any non-frozen intent. The exact six-body-key intent includes **two independent client confirmations**, `consentToExternalTransmission:true` and `confirmOneRequest:true`, plus `mode:"explain-object"`, `lessonId:"circuit-components"`, `objectId:"switch"` and the fixed benign prompt `Explain the switch in this circuit.`
- Reject caller-specified provider/model, price, tier, API key, endpoint, tool configuration, scripts, scene mutations, schema or arbitrary prompt.
- **Synchronously set a temporary admission reservation before the first awaited body read**, so two simultaneous calls cannot both pass. On valid guarded fake dispatch, irreversibly consume the one-shot permit. A refused, failed, timed-out, 429 or ambiguous dispatched request never resets it; invalid preflight requests may release the temporary reservation. No automatic retries, queueing or background calls.
- The gate and accepted Gemini adapter stay **unconnected**. It may not import `fetch`, Google SDK, real credentials, browser storage, or old server routes.

### C. Synthetic quota and tokens

- Require a server-injected **free-tier synthetic quota snapshot**, safe integer remaining RPM/RPD/TPM counters. Reject missing/invalid tier, missing/NaN/fractional/negative counters before fake dispatch (503); zero RPM/RPD or insufficient remaining TPM for a valid counted request yields fail-closed 429.
- Require server-owned canonical `buildExploreAiMockPayload` from accepted B1 and `getExploreLessonFixture`. Reject untrusted lesson and schema alterations; never transmit raw dot/particle allocations, user files or account data.
- Check trusted `countInputTokens` with integer bounds 1..2048 and <= synthetic TPM. Validate offline test-only `model:"gemini-3.8-flash"`, config `maxOutputTokens:1..256`, `maxRequestBytes:1..4096`, `timeoutMs:1..20000`; all price/free-tier assumptions remain synthetic and are not a real Google quota check.
- Pass the configured `maxOutputTokens` to an **injected fake dispatch as a third argument** to prove the offline limit is not ignored. **CRITICAL LIVE BLOCKER:** The formally accepted `lib/exploreGeminiTransport.ts` still emits native `generation_config.max_output_tokens:4096`. No RED/GREEN B3C-B simulation changes that real provider setting or guarantees free billing. Before a live API request, the native cap needs separate design/RED/GREEN and specific user permission.
- No raw provider credentials in tests. Enforce valid returned synthetic usage model, input <= 2048 and output <= policy cap; fail closed if missing/invalid. A private receipt may report only status, model, observed token numbers or `null`, and `quotaChecked` = **simulated preflight only**; it cannot mean Google API Studio confirmed quota.
- Browser-visible HTTP success contains exactly `{proposal,requiresApproval:true,warning}`; accepted E4-B1/E4-A remain authoritative and `evidenceStatus:"unverified"`. Provider refusal/tool/incomplete/multiple messages or semantic mismatch yields sanitized failure, no scene changes. Errors do not leak upstream text, private usage or quota details.

### D. Expected statuses in simulated unit tests

| Situation | Expected status |
| --- | --- |
| Disabled, non-dev, unauthorized, remote/unsafe origin | 403 |
| Invalid method | 405 |
| Non-JSON media | 415 |
| Oversized body / excessive trusted input token count | 413 |
| Invalid client consent/prompt/JSON or invalid measured token count | 400 |
| Missing/invalid trusted dependencies, policy or quota snapshot | 503 |
| Empty RPM/RPD or insufficient remaining TPM | 429 |
| Duplicate/concurrent/previously dispatched request | 409 |
| Fake upstream/usage/semantic failure or timeout | 502 |
| One valid fake request, unverified E4-A review | 200 |

All HTTP responses should include `Cache-Control:no-store`, `Vary:Origin`, and `X-Content-Type-Options:nosniff`.

## 4. Actual first real Gemini trial remains a separate distant gate

A RED/GREEN simulation does not verify account terms, quotas, model access, output-schema compatibility, usage prices, consent or project billing. Google's Gemini terms concerning EEA public clients and under-18 users must be addressed before DOT serves school students. A live trial additionally needs: inspected current AI Studio project tier and RPM/TPM/RPD, reviewed exact serialized outbound instructions/context, user-provisioned secure key, technically enforced native output cap, durable one-use admission across dev restarts or an approved controlled process, disabled-by-default local access, and **separate explicit permission for exactly one actual provider call**. The user has not given that permission.

## 5. Handoff — verify RED locally before seeking GREEN approval

**Check Git branch and TypeScript first.** The next focused Vitest should show actual behavior-driven RED failures from the inert stub, not errors in module imports or the test harness. Some fail-closed/source-isolation tests may pass in RED. Do not invent exact failure counts.

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-b-gemini-admission-red
git status

npx tsc --noEmit
npx vitest run tests/e4b3cBLocalAdmission.test.ts tests/e4b3cBQuotaAndReceipt.test.ts --reporter=dot *> "$env:TEMP\dot-e4b3c-b-red.log"
Select-String -Path "$env:TEMP\dot-e4b3c-b-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If the local branch already exists, `git switch feature/e4b3c-b-gemini-admission-red` and `git pull --ff-only`.

When the user reports TypeScript-clean RED results, request **separate E4-B3C-B GREEN approval** limited to the **new** admission module and specification. The GREEN target is **51/51** focused and **2,709/2,709** full regression across **161** suites (mathematical forecast, not measured), warning-free lint, clean TypeScript, Next.js build and clean Git. No real provider calls, account actions, secrets, live routes, UI, merge or deployment will follow automatically.


## October 19, 2026 — First user checkout blocked by test-only TypeScript inference (corrected; retest pending)

The user successfully fetched and checked out `feature/e4b3c-b-gemini-admission-red`. Initial `git status` reported the branch was tracking origin, up to date, and clean.

The first `npx tsc --noEmit` **FAILED with one TS2322** in **new RED test code only**:

```text
tests/e4b3cBLocalAdmission.test.ts:185:58
The inferred union of individual header-object shapes was not assignable
to makeRequest(...extraHeaders: Record<string, string>) because other
optional header keys became undefined under TypeScript strict checking.
```

**Narrow correction already committed** to `tests/e4b3cBLocalAdmission.test.ts`:

```ts
const headerCases: Record<string, string>[] = [
  { Host: "evil.example" },
  { "X-Forwarded-Host": "evil.example" },
  { "X-Forwarded-Proto": "https" },
  { "Sec-Fetch-Site": "cross-site" },
];
for (const extraHeaders of headerCases) {
  // Existing security assertions unchanged.
}
```

This resolves the incompatible *static inferred union* by explicitly typing the array elements. There are still **24 local admission + 27 quota/receipt cases = 51 tests**, the same four hostile header test cases, and the same status/dispatch assertions. Neither the intentionally inert `lib/exploreGeminiLocalAdmission.ts` nor any accepted module was modified. The issue is **not** a Gemini runtime or RED behavioral failure, and **the RED suite has not been run/verified yet**.

**Required next user verification from the current branch:**

```powershell
git pull --ff-only
npx tsc --noEmit
npx vitest run tests/e4b3cBLocalAdmission.test.ts tests/e4b3cBQuotaAndReceipt.test.ts --reporter=dot *> "$env:TEMP\dot-e4b3c-b-red.log"
Select-String -Path "$env:TEMP\dot-e4b3c-b-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
git status
```

The correct next milestone is **valid behavior-driven RED** with TypeScript passing and nonzero expected test failures from the inert gate, after which **separate E4-B3C-B offline GREEN approval** is required. Do not mark RED passed or implement GREEN based on this compiler-error output alone.

## October 20, 2026 — Corrected RED run verified; wait for GREEN permission

The user provided a full local `npx vitest run tests/e4b3cBLocalAdmission.test.ts tests/e4b3cBQuotaAndReceipt.test.ts` log with **correctly separated test file arguments**. Results:

- `tests/e4b3cBLocalAdmission.test.ts`: **24 executed; 21 failed, 3 passed**.
- `tests/e4b3cBQuotaAndReceipt.test.ts`: **27 executed; 24 failed, 3 passed**.
- **Total: 2 failed suites, 45 failed | 6 passed (51)**; run duration **777ms**.
- The failing cases predominantly stop at `lib/exploreGeminiLocalAdmission.ts:81`, the explicit deliberate RED-only `throw new Error("E4-B3C-B RED placeholder: offline Gemini admission not implemented")`. The concurrent double-submission case reports a missing status 409 because the rejected placeholder is caught and treated as an error rather than a Response. **This is consistent with missing RED-stage behavior, not a failed import or test suite setup.**
- The user's immediately preceding post-correction `npx tsc --noEmit` passed without diagnostics; `git status` was clean/synchronized after that command. The latest detailed Vitest paste did not separately repeat `git status`, so local Git cleanliness is grounded in the preceding user output.
- The Vite CJS/native config-loader advisory is nonblocking and not an ESLint warning.

**Result: E4-B3C-B RED is user-verified and its tests are ready for an independently approved offline GREEN implementation.** No original assertions need weakening. **Formal E4-B3C-A acceptance** remains intact; E4-B3B remains automated-verification-only, formally pending.

**Next explicit approval request:** 

> Do you approve E4-B3C-B GREEN implementation, strictly in the new `lib/exploreGeminiLocalAdmission.ts` module and milestone documentation, with fake-only injected dispatch, no actual Gemini connection, new routes, keys, charges, quota usage, UI or deployment?

Only on separate user approval, implement server-injected free-tier **synthetic** quota gates, local origin/POST and UTF-8/body validation, explicit dual consent and server acknowledgement, one-shot concurrency reservation, fixed switch-explanation proposal through existing E4-A/B1 validation, bounded token/timeout behavior and sanitized private receipts. Preserve both 51 RED tests and all previously accepted DOT/adapter code unless a genuine isolated test-harness defect is discovered and explicitly explained.

**Post-GREEN user-run targets (not yet observed):** 51/51 focused, 2,709/2,709 full in 161 test files (arithmetic projection), passing TypeScript, ESLint zero errors/warnings, successful Next.js build and clean Git. No real Gemini API request, user credentials, paid quota, persistent one-shot mechanism or actual provider-native output-token reduction is implemented/authorized by this gate.


## October 20, 2026 — E4-B3C-B offline GREEN staged, local verification pending

Following **valid user-verified RED (45 failed, 6 passed of 51)**, the user explicitly approved E4-B3C-B GREEN implementation **offline with injected fake responses only**.

Changes for this stage were intentionally limited to:

- `lib/exploreGeminiLocalAdmission.ts`: replace the RED placeholder with implementation of the preexisting typed contract.
- This Markdown file: record GREEN source changes and user-run acceptance commands.

**The two E4-B3C-B test files remain untouched**: `tests/e4b3cBLocalAdmission.test.ts` (24 tests) and `tests/e4b3cBQuotaAndReceipt.test.ts` (27 tests). E4-B3C-A's formally accepted `lib/exploreGeminiTransport.ts`, prior E4-A/B1/B2/B3A, E4-B3B, Infographic, Studio and all routes remain frozen.

### GREEN implementation details

1. **Independent server-owned prerequisites:** `enabled`, `isDevelopment`, `serverAuthorizedOneCall`, `userReviewedOutboundContext` must all be true; absent or false produces 403. These are **test-injected booleans**, not actual live human consent.
2. **Local-only HTTP simulation:** exact HTTP `localhost` or `127.0.0.1` port `3000` and path `/api/ai/explore/gemini-trial`, matching `Origin`, safe Host/forwarded metadata and same-origin fetch-site. Requires POST JSON; rejects LAN/public, methods, media types and unwanted query/fragment.
3. **Request safety:** declared and streamed body bytes capped at the policy maximum of 4096; fatal UTF-8, JSON object/field closure; only the fixed `circuit-components/switch` explanation prompt and two independent explicit request-body consents. No arbitrary provider, schema, budget, tooling, scripts, automatic application or user uploads.
4. **Synchronous one-use reservation:** `pending` reserved before first async body read; simultaneous request receives 409. Preflight-invalid calls release reservation; valid simulated provider dispatch sets irrevocable per-instance `consumed` before the dispatch. A simulated error, timeout or refusal cannot retry/reset it.
5. **Synthetic quota and native-cap *simulation* only:** check free-tier sentinel and integer remaining RPM/RPD/TPM, policy max input <=2048, output <=256, body <=4096, timeout <=20000ms, fixed simulated model `gemini-3.8-flash`. Require bounded trusted token counter and pass `allowedOutputTokens` to the **injected** fake dispatch; no real quota confirmation.
6. **Existing DOT proposal validator:** regenerate canonical E4-B1 payload from trusted authored `getExploreLessonFixture`-compatible resolver, accept one fake provider result, check synthetic usage, and pass its output through unchanged E4-B1 and E4-A semantic validation. Return only `proposal`, `requiresApproval:true`, `warning`; always `unverified` and never auto-apply, mutate scenes or render generated commands.
7. **Private sanitized receipt:** in-memory receipt reports accepted/rejected simulated status and bounded token counts or `null`; no credentials, raw provider metadata, upstream error strings or quota state in the HTTP response. Error responses carry no-store, Vary Origin and nosniff.
8. **No real networking:** the new module does **not** import a Gemini SDK, use global network requests, environment variables, real API keys, UI wiring or a Next.js route.

**Important unsolved LIVE blockers:** This gate is in-memory only (not durable across process restart, hot reload or multiple servers), and the accepted Gemini Interactions adapter still sends actual `generation_config.max_output_tokens:4096` in its native request. Passing a **256 simulation cap** as the third argument of a fake callback does **not** lower the native provider cap or prove billing protection. Real-tier/model/terms, actual quota and structured schema compatibility remain unverified. These require their own separately approved design, RED/GREEN and one-off live-request authorization.

### Required user-run verification on the current branch

```powershell
git pull --ff-only
git status

npx vitest run tests/e4b3cBLocalAdmission.test.ts tests/e4b3cBQuotaAndReceipt.test.ts
npx tsc --noEmit
npm run lint

npx vitest run
npm run build
git status
```

**Targets only; NOT yet measured after GREEN:** **51/51 focused** and **2,709/2,709 full tests across 161 suites**, TypeScript clean, ESLint **0 errors/0 warnings**, production build and clean synchronized Git. If a focused test fails, report the exact failed case/error; only change the new module or a genuine isolated new-test harness defect, without weakening expected security assertions.

After fully passing local checks, request **formal E4-B3C-B 100% user acceptance**. Do **not** advance automatically to live Gemini secret configuration, API calls, real project/quota or billing changes, routes, UI, merges, deployment or public minors/EEA services.


## October 21, 2026 — GREEN 50/51 locally; correct only malformed-usage fixture default

After the approved offline GREEN implementation, the user supplied these Windows PowerShell outputs on branch `feature/e4b3c-b-gemini-admission-red`:

- `git pull --ff-only`: already up to date; `git status`: tracking origin, working tree clean at that point.
- Focused Vitest on both E4-B3C-B suites: **1 failed / 1 passed suite; 50 tests passed, 1 failed of 51**. `tests/e4b3cBLocalAdmission.test.ts` **24/24 passed**; `tests/e4b3cBQuotaAndReceipt.test.ts` **26/27 passed**.
- The sole failing case: **"rejects missing or malformed simulated provider usage, never guessing zeros"**, at `tests/e4b3cBQuotaAndReceipt.test.ts:244`: received HTTP **200** instead of required **502**.
- `npx tsc --noEmit` passed with no diagnostics; `npm run lint` completed without reported errors/warnings.
- Full `npx vitest run` and `npm run build` **not yet shown** for this GREEN revision.

**Root cause verified in the newly introduced test helper, not the admission module:**

```ts
function fakeResult(
  response: unknown = fakeEnvelope(),
  usage: unknown = { model: "gemini-3.8-flash", inputTokens: 100, outputTokens: 32 },
) { /* ... */ }
```

The negative test iterates over `[undefined, null, {}, NaN, negative, fractional, over-cap ...]` and invokes `fakeResult(fakeEnvelope(), usage)`. **Explicitly passing `undefined` activates JavaScript's default parameter**, replacing the intended invalid usage with a valid object. The gate then correctly returns success. The fix **must not remove the `undefined` negative test, relax the expected 502 assertion, or change the admission module**.

**Committed isolated helper correction:** `tests/e4b3cBQuotaAndReceipt.test.ts` only, using rest arguments to distinguish **omitted** usage from **explicit undefined** usage:

```ts
function fakeResult(...args: [response?: unknown, usage?: unknown]): ExploreGeminiLocalDispatchResultV1 {
  const response = args[0] === undefined ? fakeEnvelope() : args[0];
  const usage = args.length < 2
    ? { model: "gemini-3.8-flash", inputTokens: 100, outputTokens: 32 }
    : args[1];
  return { response, usage: usage as ExploreGeminiLocalUsageV1 };
}
```

This preserves all 27 quota tests including all malformed-usage cases, and all 24 local admission tests. **No existing assertions, accepted code, security semantics, provider transport, UI or routes were modified.** The prior local Git-clean observation was before these GitHub updates.

**Require post-fix user rerun before declaring GREEN:**

```powershell
git pull --ff-only
npx vitest run tests/e4b3cBLocalAdmission.test.ts tests/e4b3cBQuotaAndReceipt.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Expected but not verified yet:** focused **51/51**, full **2,709/2,709 across 161 files**, zero TypeScript/ESLint errors/warnings, production build successful and clean/synchronized Git. Do not mark 100% complete or authorize real Gemini keys/network/quota/billing. Formal acceptance and later live-readiness gates require separate explicit approval.


## October 21, 2026 — E4-B3C-B OFFLINE GREEN formally accepted (final milestone record)

**Acceptance:** The user explicitly approved **formal 100% E4-B3C-B offline GREEN acceptance and narrowly scoped test/documentation cleanup** after reviewing the full local verification output. This acceptance is limited to the existing offline simulated admission and fake-dispatch harness, not a real Gemini trial.

### User-observed verification on `feature/e4b3c-b-gemini-admission-red`

| Gate | User-observed result |
| --- | --- |
| `npx vitest run` | **161/161 suites, 2,709/2,709 tests passed** (52.23 seconds) |
| E4-B3C-B local admission | **24/24** passed |
| E4-B3C-B synthetic quota/receipt | **27/27** passed; all seven invalid usage samples returned HTTP 502 |
| `npx tsc --noEmit` | Passed without diagnostics |
| `npm run lint` | Passed without reported errors or warnings |
| `npm run build` | Next.js 16.3.5 production build succeeded; route summary listed eight routes (including `/_not-found`), with seven static pages generated |
| `git status` | Branch synchronized with origin and working tree clean **before acceptance cleanup** |

The Vite `configLoader: 'native'` compatibility advisory was present but did not fail tests or lint. The unexpected HTTP 200 in the initial 50/51 attempt was a **test-helper default-parameter issue**, not a confirmed admission-implementation defect: explicitly passing `undefined` previously replaced missing provider usage with a valid fallback. The narrow `fakeResult(...args)` helper fix preserves explicit undefined, all malformed-input cases, and all original security assertions.

### Accepted cleanup after successful verification

- Remove only the temporary `console.log` diagnostics and unused case index from `tests/e4b3cBQuotaAndReceipt.test.ts`; **do not** remove the corrected `fakeResult` argument-presence distinction, change expected HTTP statuses or alter 51 assertions.
- Record this formal acceptance in this milestone document.
- **No production module, adapter, route, UI, secrets, merge, or deployment changes.** The accepted behavior remains frozen until the user separately approves a new scope.
- This narrow cleanup was committed **after** the user's complete verification run; verification on the cleanup commit is **not yet user-observed**. Recommended check: pull, run both focused suites, full Vitest, TypeScript, ESLint, build and Git status.

### Boundaries and future, separately approved milestones

1. **Live provider output cap remains unsafe to assume from the simulation.** The accepted `lib/exploreGeminiTransport.ts` still constructs native `generation_config.max_output_tokens:4096`, while this offline gate passes a **synthetic** output cap <=256 to a fake callback. A production-native cap requires separately approved design/RED/GREEN.
2. **Actual Google quota, free-tier model availability, API terms and prices are not verified.** Simulated RPM/RPD/TPM counters and private receipts offer no provider-side or financial guarantees.
3. **The permit is process-local and not persistent** across reloads, restarts or multiple server instances. Durable one-use safety and explicit user-visible reviewed outbound-context consent are separate live blockers.
4. **No actual API key, SDK/network attachment, live Next.js endpoint, request, quota usage, billing change or release** is permitted by this acceptance. Public EEA/minor use and provider policy concerns remain unresolved.
5. A **future live-readiness safety specification** may be proposed, but it must not be implemented, merged, deployed or used to send an actual call without an independent explicit user approval.

**Milestone disposition:** E4-B3C-B OFFLINE GREEN: **FORMALLY ACCEPTED**. Live Gemini trial: **NOT AUTHORIZED**.
