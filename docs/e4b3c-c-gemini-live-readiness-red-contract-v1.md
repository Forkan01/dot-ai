# E4-B3C-C — Gemini Live-Readiness Safety: RED → OFFLINE GREEN Contract v1

**Date:** 2026-10-21  
**Status (2026-10-21): E4-B3C-C OFFLINE GREEN — FULLY USER-VERIFIED AND FORMALLY ACCEPTED.** User's Windows verification on the approved implementation revision confirmed **30/30 focused tests**, **2,739/2,739 full regression tests in 163 files**, clean TypeScript, ESLint without reported errors/warnings, successful Next.js production build, and synchronized clean Git. Acceptance is for offline review and injected-reservation behavior only; no live Gemini call, credentials, real account/quota validation, persistent ledger, merge, deployment or public release is approved.  
**Branch:** feature/e4b3c-c-gemini-live-readiness-red  
**Starting baseline:** User-formally-accepted E4-B3C-B OFFLINE GREEN, 2,709/2,709 tests in 161 suites; TypeScript, ESLint, Next.js build passed and synchronized working tree clean.

## 1. Permission and hard scope

The user said "ok lets do it" to **start E4-B3C-C with specification and RED tests only**. This is **not** approval for GREEN logic, real Gemini API requests, credentials, billing configuration, Google AI Studio changes, HTTP routes, merged code, UI wiring, public student access or deployment.

Allowed additions ONLY:
1. This versioned specification.
2. A new **inert, offline-only, fail-closed TypeScript interface scaffold** in lib/exploreGeminiLiveReadiness.ts, necessary for importing types during the RED test stage.
3. New tests/e4b3cCLiveReadiness.test.ts: native provider request shape, account and terms review, trusted context digest, fail-closed safety.
4. New tests/e4b3cCOneShotApproval.test.ts: exact human-reviewed digest, expiration, atomic durable-claim contract, replay and concurrency.

Freeze all existing lib modules, the E4-B3C-A adapter, E4-B3C-B admission code, every existing test, the DOT particle/Explore/Infographic/Studio UI, routes, configuration, secrets and project settings. No external network and no provider SDK in any new module.

**Important:** A TypeScript-only RED scaffold is NOT an implementation. Success-path unit tests must fail by assertion against the inert blocked result; compile errors or import resolution failures do NOT count as a valid RED milestone.

## 2. Current exact technical gap

- E4-B1's trusted canonical payload deliberately requests max_output_tokens = 4096.
- The accepted E4-B3C-A injected offline Interactions adapter translates that value into native generation_config.max_output_tokens = 4096, a provider-side setting. It must remain frozen in this RED milestone.
- The accepted E4-B3C-B local gate passes maxOutputTokens <= 256 to an **injected fake callback only**. It is not connected to that adapter and does not lower the native limit.
- Thus, a future actual request MUST NOT be assembled by assuming the 256 fake-callback parameter controls Google's native token generation. The separately reviewed live-ready body must contain generation_config.max_output_tokens <= 256 and must explicitly reject 4096, zero, fractions, NaN, negative or nonfinite caps.
- Google documents that max_output_tokens also counts thinking tokens; small caps can cause an incomplete model result. Truncation must fail closed with no retry, not trigger an automatically larger second request.
- The literal gemini-3.8-flash currently appears in the offline tests and Google's 2026 Interactions examples. This does NOT establish that the user's project can access it, that it has free quota, or that it supports the exact strict response schema.

Existing transport URL and request serialization are **review artifacts**, not permissions to use Google. New live-readiness module must have no default HTTP client or credential input.

## 3. Current external provider constraints (reviewed 2026-10-21)

Review official docs again immediately before any later live test:
- Interactions API native GenerationConfig output cap: https://ai.google.dev/api/interactions-api
- Interactions reasoning and possible truncation: https://ai.google.dev/gemini-api/docs/thought-signatures
- Gemini project/model RPM, TPM and RPD limits: https://ai.google.dev/gemini-api/docs/rate-limits
- Gemini billing tier, spend caps, time-lag warnings and actual tier: https://ai.google.dev/gemini-api/docs/billing
- Gemini Additional Terms (effective 2026-03-23): https://ai.google.dev/gemini-api/terms
- API key security (server-only, restricted key, never Git/client): https://ai.google.dev/gemini-api/docs/api-key

Current Terms distinguish direct developer testing from API Clients: **API Clients available to people in the EEA, Switzerland and UK may use only Paid Services**; API Clients directed toward or likely accessed by under-18s are prohibited. The user’s long-term school-oriented DOT product must NOT be connected to Gemini or exposed to minors under the current Terms. Private adult developer testing and future distribution eligibility are separate reviews. Free-tier support for a developer in the EEA does NOT authorize an unpaid public EEA client.

The provider describes free and paid tiers, active limits in AI Studio, and project-scoped quota; account-specific model access and rates cannot be inferred from test fixtures. Provider spend caps and usage reporting are not a guarantee that a user cannot incur charges or that an ambiguous attempt cost nothing. Free-tier content handling can allow Google use for service improvement; synthetic educational text only for any separately approved future trial.

## 4. Proposed future GREEN behaviors (NOT APPROVED)

### A. Reviewable provider-native preview; offline only

Function: prepareGeminiLiveTrialReview(payload, options).

Inputs must be **server-controlled** and typed; accept E4-B1's unchanged trusted canonical two-role planning payload and an **adult/private/development-only** offline review snapshot. A review snapshot is a human attestation for a future checklist, not live Google API evidence.

Require:
- enabled = true, isDevelopment = true, reviewed account snapshot present.
- model must match the reviewed account model; never trust caller-provided model, endpoint, API key, tier, schema, budget or tool requests.
- tier is reviewed free or paid, actual quota counters are finite nonnegative safe integers; at least 1 RPM/RPD and TPM >= strictly measured input tokens.
- maxInputTokens positive <= 2048, countedInputTokens positive integer <= maxInputTokens; maxNativeOutputTokens positive integer <= 256.
- review of current Google AI Studio project, billing state, applicable current terms, data use, adult private audience and region restrictions. **Do not treat self-reported booleans as technical proof**; outside-the-app manual checks still required.
- no public-facing client in this first private developer gate; expressly reject public EEA free use and any under-18 audience even when paid.
- reconstruct and exactly validate trusted outbound instructions/fixture/context/schema; no raw particles, files, mutable scene commands, tools or user-supplied system instructions.
- construct **native** Interactions body with generation_config.max_output_tokens set to the bounded approved cap (<=256); keep store=false, stream=false, background=false, tools=[]; preserve strict schema/roles.
- never depend on or mutate the accepted E4-B3C-A adapter. A new purpose-built live-ready body **preview** is safer than silently changing the accepted 4096 compatibility contract.
- canonical deterministic UTF-8 JSON serialization and SHA-256 digest of the **exact body** that would be transmitted. Digest must be recomputed before any prospective admission and bound to the reviewed immutable bytes.
- return status "reviewable" with body/digest ONLY to private trusted developer-side review. Both "reviewable" and "blocked" have dispatchAllowed=false. Do not expose a provider key or account details in browser-visible payloads.

The RED scaffold always returns status "blocked"; tests expect the future reviewable behavior and therefore intentionally fail now.

### B. Reviewed approval plus one-shot atomic reservation; offline only

Function: reserveGeminiTrialOffline(preview, approval, ledger).

- Require status="reviewable" from the trusted preview, digest == SHA-256(serialized exact body), exact same user-reviewed digest, explicit one-potential-call consent, and a finite strictly valid expiry that has not passed.
- The approval used in tests is a **synthetic fixture**, not the user's authorization for a live request. An actual live action additionally requires a separate explicit user permission in a later conversation.
- Require a **server-owned injected atomic persistent ledger** implementing consumeOnce(digest): Promise<boolean>, with compare-and-consume across *all* workers and restarts. The RED tests use a shared in-memory fake solely to prove call semantics; they CANNOT demonstrate production persistence or durability.
- One successful atomic claim yields "reserved-offline" (dispatchAllowed=false); replay, concurrent race loser, claim error, unavailable storage, stale approval, changed request bytes, or already claimed permit yields "blocked".
- A failed, timed-out, 429, incomplete or ambiguous subsequent real upstream attempt must NOT release a consumed permit or automatically retry. Provider billing/usage data or errors must never appear in public error responses.
- The contract's reservation does **not** send anything. No HTTP client or network dispatch is accepted in this API.
- Future production persistence choice, threat model, crash-safe transactional guarantees, per-project/per-user identity, audit log redaction and expiration lifecycle need separate review.

### C. Live-call gate remains entirely outside this milestone

NO real request is possible via either function. A later live trial requires its own user-approved code path, verified project/model/tier/quotas/current terms, specific content inspection, secure key provision, verified native request cap and failure policy, auditable one-use persistence, and a second explicit authorization for EXACTLY ONE actual provider request. Do not add a development HTTP route, environment read, provider HTTP SDK, key creation or billing step under this milestone.

## 5. RED test matrix

**New tests only.** No existing assertions may be weakened.

- Native-preview suite: positive adult/private offline request and bounded native cap (must fail in RED), canonical roles/schema/body/digest (must fail in RED), guard failures for missing/unsafe review, mismatched models, malformed/exhausted synthetic counters and input tokens, prohibited public EEA/minor context, injected fields, and no network or new route wiring (some are expected to pass in RED).
- One-shot approval suite: positive offline reservation and one claim, exact digest match, explicit approval and expiry, persisted-ledger contract with replay and concurrent tasks, error sanitation and no dispatch (some expected fail/some pass in RED).

Valid RED means: compiler clean; test runner executes suites; nonzero **behavioral** failed assertions expected because scaffold is deliberately inert; previously accepted 2,709 tests unaffected; lint and build still pass; clean Git after pull. No exact projected failures or total suite count should be stated as observed until run.

## 6. Local RED verification handoff

From the existing synchronized E4-B3C-B checkout:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-c-gemini-live-readiness-red
git status

npx tsc --noEmit
npm run lint
npx vitest run tests/e4b3cCLiveReadiness.test.ts tests/e4b3cCOneShotApproval.test.ts
npm run build
git status
~~~

Expected: TypeScript/lint/build pass; both new suites execute with expected feature-absent RED assertion failures; no network calls. STOP if tests fail due to TypeScript/import/missing-fixture errors and repair only the new RED scaffolding/tests before GREEN approval.

**Next milestone gate:** After the user shares a valid RED log, ask separately whether the user approves **E4-B3C-C OFFLINE GREEN implementation limited to the new readiness module/documentation**. Never automatically implement GREEN, merge, request a key, access Google AI Studio, deploy, or call Gemini.


## 7. October 21, 2026 — observed local RED run and harmless warning cleanup

**User-provided Windows terminal verification (before the below warning-only cleanup):**
- Branch tracked origin and Git working tree was clean after pulling new four-file RED milestone.
- `npx tsc --noEmit` passed with no diagnostics.
- `npx vitest run tests/e4b3cCLiveReadiness.test.ts tests/e4b3cCOneShotApproval.test.ts`: **2 failing suites, 11 failed | 19 passed (30)** in 860ms. The readiness suite had **6 deliberate failures, 12 passes**; the approval suite had **5 deliberate failures, 7 passes**.
- All eleven failures were **behavioral expectations** against inert placeholder return values: expected `reviewable` or `reserved-offline`, received `blocked`. No imports/types failed and no unplanned external request was observed by the explicit network-isolation tests.
- `npm run build` succeeded with Next.js 16.3.5, including TypeScript and static page generation.
- `npm run lint` reported **0 errors, 5 warnings**: new RED scaffold intentionally-unused `_payload`, `_options`, `_preview`, `_approval`, `_ledger` under `@typescript-eslint/no-unused-vars`; renaming arguments with underscores did not suppress that rule in the project's ESLint configuration. This is a zero-warning-quality cleanup, **not** a test or functional failure.

**Narrow cleanup committed after user verification:** Added explicit `void` statements for these five intentionally unused parameters **inside only the two inert functions in `lib/exploreGeminiLiveReadiness.ts`**. No tests, policies, assertions, existing code, network routes, provider configuration, or function results changed. Both functions still unconditionally return blocked and `dispatchAllowed:false`; no ledger is called.

**Verification gate after cleanup:** The earlier observed behavior-driven RED result stands, but lint/TypeScript/build and focused Vitest results **have not yet been re-run by the user on the cleanup commit**. Require `git pull --ff-only`, `npx tsc --noEmit`, `npm run lint`, focused Vitest (expect 11 RED fails/19 passes), `npm run build`, `git status`.

**Next permission boundary:** Once warning-free RED is verified, request explicit **OFFLINE GREEN-only** approval before implementing either function. This user-uploaded RED log is not such approval. No real Gemini request, credentials, billing, deployment, merge, public/minor access, or production live dispatch is authorized.


## 8. October 21, 2026 — Separately approved E4-B3C-C OFFLINE GREEN implementation staged

**Approval:** After the user verified 11 behavior-driven RED failures, 19 passing tests, zero lint warnings, clean TypeScript, a successful Next.js build, and a clean synchronized branch, the user explicitly answered **"yes"** to **E4-B3C-C OFFLINE GREEN implementation limited to the new readiness module and milestone documentation**.

**New implementation file changed:** `lib/exploreGeminiLiveReadiness.ts` ONLY. The two 30-test RED files, E4-B3C-A Gemini transport, E4-B3C-B admission, other accepted tests/modules, Next.js routes, UI, environment, secrets, configuration and deployment are NOT touched. This existing documentation file records the result.

### Implemented, OFFLINE ONLY

1. `prepareGeminiLiveTrialReview`: strict disabled-by-default options and manually reviewed, synthetic account snapshot; adult-only private developer constraint; currently fixed DOT circuit-switch explanation fixture; exact regenerated E4-B1 payload equality to reject modified roles, schema, tools, tokens or arbitrary prompts; fail-closed schema-subset translator constructed independently of the frozen E4-B3C-A transport.
2. Construct only an inert reviewable Interactions-format JSON BODY, with native `generation_config.max_output_tokens` set to a safe integer 1..256, `store:false`, `stream:false`, `background:false`, `tools:[]`, and strict JSON-schema response format. **The original E4-B1 planner's 4096 allowance remains unchanged** and is not reused as this future provider-native cap. No credential, endpoint, SDK, HTTP transport or network dispatch is imported or used. On failed review the status is blocked and the body/digest are null.
3. Compute SHA-256 over the exact `JSON.stringify(requestBody)` UTF-8 bytes, to bind the private developer review to a deterministic serialized body. This is an offline integrity check, NOT provider attestation or proof of billing safety.
4. `reserveGeminiTrialOffline`: fail closed unless a request is marked reviewable, digest matches both the current body and the separately supplied user-reviewed digest, consent is true and finite synthetic time window is positive and <= ten minutes. Re-validate body model, native cap, no tools/store/stream/background; refuse replays and concurrent claims based solely on an **injected ledger's atomic consumeOnce contract**. Ledger errors and private details are sanitized. Both blocked and reserved-offline results **always** report `dispatchAllowed:false`.
5. Never retry or reset an ambiguous/failed ledger operation. No part of this module can transmit to Google or connect to a Next.js route.

### Non-claims, omissions and future blockers

- All account/tier/quota/billing/terms flags are **manual attestations / synthetic test values**, not live Google AI Studio data. The placeholder model string does not confirm a real accessible model or service tier.
- `nowEpochMs` is **injected simulated time**. Production approval must rely on a trusted server clock, authenticated adult developer identity, actual review UX and independent live-call authorization. A synthetic boolean is not proof of user consent.
- The injected `GeminiAtomicOneShotLedgerV1` is a **contract**, not an implemented persistent database. The in-memory ledger in unit tests does not prove restart/multi-worker durability or cross-request account-level single-use enforcement. This milestone does not configure or deploy any storage.
- The offline preview body is for trusted server-side development review only; it must NOT be exposed as a public browser endpoint. Other traffic, arbitrary prompts, unrestricted tools, student users and public EEA clients remain excluded.
- Existing E4-B3C-A provider HTTP adapter still has the frozen 4096 native-token behavior. It is NOT safe to use for the eventual 256-limited call, and this milestone does NOT attach the preview to it.
- Actual account eligibility, provider terms for EEA and under-18 use, response-schema support, native thinking-token consumption, paid/free quota, usage latency and one-off billing require external verification before any real attempt.
- **No actual provider request, key, project change, charge, deployment, merge, or live activation has been authorized or performed.** Later live HTTP wiring requires separate explicit permission, independent safety design and a new GREEN stage.

### Required post-implementation verification — results PENDING

```powershell
git pull --ff-only
npx vitest run tests/e4b3cCLiveReadiness.test.ts tests/e4b3cCOneShotApproval.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Targets, not verified results:** **30/30 focused** plus the previously accepted 2,709 tests, i.e. **2,739/2,739** across 163 test files if no tests were added, clean TypeScript, zero-warning ESLint, successful production build, clean synchronized Git. If any fail, report the exact case and do not claim completion. No previously accepted tests were weakened or changed.

**Acceptance boundary:** The user has approved staging the OFFLINE GREEN implementation, not formal 100% acceptance of its behavior. Request separate final acceptance after passing local verification. Live Gemini trial remains **NOT AUTHORIZED**.


## 9. October 21, 2026 — OFFLINE GREEN verified and formally accepted

**Formal user decision:** After reviewing the complete post-GREEN terminal output, the user explicitly approved **formal E4-B3C-C OFFLINE GREEN acceptance**, updating this milestone documentation, and **preserving all accepted code unchanged**. This supersedes earlier historical "staged," "pending," and RED-only status statements elsewhere in this chronological document; those sections remain as audit history.

### User-observed verification on feature/e4b3c-c-gemini-live-readiness-red

| Verification gate | Observed result |
| --- | --- |
| Focused E4-B3C-C Vitest | **30/30** passed (18 native-readiness + 12 one-shot approval), 2/2 files; 910ms run |
| Full Vitest regression | **2,739/2,739** passed, **163/163** test files; 54.91s run |
| `npx tsc --noEmit` | Passed, no diagnostics |
| `npm run lint` | Completed with no reported errors/warnings |
| `npm run build` | Next.js 16.3.5 compiled and generated static pages successfully |
| `git status` | Branch tracking origin, synchronized, working tree clean |

The Vite native config-loader advisory was non-blocking. No evidence of actual provider calls was introduced by this verification.

### Frozen accepted scope

- `lib/exploreGeminiLiveReadiness.ts`: strictly **offline** JSON request preview with provider-native output-token cap <=256, validated trusted DOT switch fixture, reviewable SHA-256 fingerprint, and an offline one-use reservation through an **injected ledger contract**. Every result reports `dispatchAllowed:false`.
- Existing E4-B3C-A Gemini transport, E4-B3C-B local simulation, DOT Explore/Infographic/Studio, existing routes and all 30 RED/GREEN milestone assertions are **unchanged** by this acceptance.
- The user approved **documentation-only recording** of formal acceptance. No new application code, test edits, merge, deployment, activation or environment configuration is authorized.
- "Frozen" means an explicit milestone scope decision recorded here; no GitHub branch-protection rule, release tag or repository permission setting was changed.

### Not yet established — independent future gates

- This milestone does **not** verify real Google AI Studio model availability, free tier, prices, real quota or project billing. Synthetic quota values and manually supplied account checkboxes are not authoritative provider evidence.
- An injected mock ledger is **not** durable cross-process or crash-safe storage. Actual persistent one-shot enforcement and server-trusted approval/clock/identity are not implemented.
- The older accepted HTTP adapter still constructs a native 4096-token cap, and has not been connected to the <=256 offline preview. A real request must not use that older adapter assuming it is limited to 256.
- No real Gemini credentials, HTTP dispatch, Google project actions, paid quota, public EEA or under-18 access, deployment, branch merge or live trial are authorized by this acceptance. A later live-readiness implementation requires separate explicit approval, and an actual single live request requires **additional specific permission** at that time.

**Milestone decision:** **E4-B3C-C OFFLINE GREEN: 100% USER-VERIFIED AND FORMALLY ACCEPTED.** **Live Gemini trial: NOT AUTHORIZED.**
