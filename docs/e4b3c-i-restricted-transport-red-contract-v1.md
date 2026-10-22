# E4-B3C-I — Restricted Gemini Transport Admission and Synthetic Receipt: RED Contract v1

**Date:** 2026-10-22  
**Status (2026-10-22): E4-B3C-I OFFLINE GREEN — USER-VERIFIED, FORMALLY ACCEPTED AND IMPLEMENTATION SCOPE-FROZEN.** Local PowerShell verification confirmed **24/24 focused tests**, **2,886/2,886 full regression tests across 175/175 files**, clean TypeScript and ESLint, a successful Next.js 16.3.5 production build, and synchronized clean Git. These are synthetic transport-plan and receipt checks, not provider identity, durable storage, real network access or billing verification. Actual Gemini HTTP transport remains unauthorized.  
**Branch:** `feature/e4b3c-i-restricted-transport-red`  
**Frozen baseline:** E4-B3C-H OFFLINE GREEN formally accepted at commit `bbaf8d98e2249862e1565712d8eb00aed6f4094d` with **2,862 tests passing across 173 test files**.

## Scope authorized by user

The user said **"ok lets proceed"** immediately after the recommendation to start **E4-B3C-I Planning and RED tests** in a new isolated branch. This authorizes only new I-stage interfaces, failing RED tests and this specification. It does NOT approve actual Gemini requests, use of credentials, real HTTP callbacks/adapters, authenticated identity, durable storage, deployment, API route changes, merges or GREEN behavior implementation.

Only four new paths:
- `lib/exploreGeminiRestrictedTransport.ts`: purely inert NO-LIVE interfaces with two stubs that return `blocked` unconditionally.
- `tests/e4b3cIRestrictedPlan.test.ts`: 12 tests for bounded, digest-bound, no-dispatch offline transport planning.
- `tests/e4b3cIRestrictedReceipt.test.ts`: 12 tests for injected mock HTTP outcome classification and native synthetic usage, with no network calls.
- This planning/RED contract.

Frozen C/D/E/F/G/H code and test files, existing routes, packages, configuration and environment remain unchanged.

## Why restricted transport planning is needed

Accepted E4-B3C-E creates a canonical synthetic Interactions request packet (`bodyJson`, SHA-256 digest, fixed no-tool/no-store/no-stream flags). G validates **injected** Interactions-like response fixtures with separate thinking-token counts. H validates **injected mocks** of identity and atomic project claims; H always returns `realIdentityVerified:false`, `durableStorageVerified:false` and `dispatchAllowed:false` even for synthetically successful results.

**Therefore no existing E–H success value may be used to authorize a real API request.** The new I-stage interface is *not* an actual network client. It defines the bounded HTTP-like planning and response-classification behavior that a later *separately authorized* production transport would need, without implementing that transport today.

Google's official Interactions reference currently documents `POST https://generativelanguage.googleapis.com/v1/interactions` (v1), while `/v1beta/interactions` is a separate API-version route:
https://ai.google.dev/api/interactions-api-v1
Google notes that Interactions is generally available and recommends explicit `store:false` for stateless behavior:
https://ai.google.dev/gemini-api/docs/interactions-overview

**In this milestone** `interactions-v1` is only a symbolic route label: the source contains **no actual endpoint URL**, no request sender and no environment/API key access. `gemini-3.8-flash` remains the previously accepted **synthetic fixture model identifier**, not evidence of real model entitlement or billing.

## Contract 1 — Restricted transport plan (RED)

`prepareGeminiRestrictedTransportPlanOffline(input)` receives:
- A positive, **synthetic**, E-stage `GeminiNativeTrialWireReviewV1` packet with the exact serialized request bytes and digest.
- Matching positive **offline** H identity-review and H project-claim packets (neither proves real authentication or durability).
- A fixed offline policy `{route:"interactions-v1",timeoutMs,maxAttempts:1,allowStreaming:false,allowTools:false,allowStorage:false,allowBackground:false}`.

In future separately approved OFFLINE GREEN, it should require a canonical reviewed SHA-256 body and fixed accepted schema/256-token cap, reject invalid or forged E/H flags, bind request digest and project binding across all three packets, enforce strictly one attempt with bounded 1,000–10,000ms **simulated** timeout and reject any streaming/tools/storage/background options.

Positive plan must contain only request and project digests plus `route`, `timeoutMs` and `maxAttempts`, never raw prompt/body, API key or URL. All statuses must return `synthetic:true`, `dispatchAllowed:false`, `realIdentityVerified:false` and `durableStorageVerified:false`.

In RED the stub always blocks with `E4_B3C_I_RED_PLAN_NOT_IMPLEMENTED`.

## Contract 2 — Synthetic transport outcome (RED)

`reviewGeminiRestrictedTransportReceiptOffline(input)` receives:
- An offline plan and original E-stage wire for digest cross-checking.
- **Caller-injected synthetic data** `{httpStatus,timedOut,transportError,responseFixture}`. The function does NOT send any HTTP request, take an HTTP callback, or receive a network authorization.
- Future OFFLINE GREEN will accept only a strict, bounded synthetic `httpStatus:200`, `timedOut:false`, `transportError:false`, matching plan/wire digests and route/timeout/no-retry flags, then reuse the G-stage offline response reviewer for one completed JSON-object model output and safe native input/output/thought/cache/total tokens.
- Reject non-200/429/5xx statuses, timeouts, simulated transport errors, malformed/failed/incomplete/tool-containing responses, and forged unexpected outcome fields. **No retry** occurs, including after an ambiguous timeout; a real provider might have consumed tokens despite a timeout.
- Return only sanitized digest/project bindings and numeric usage on synthetic success. Never log or include raw model text, prompt, original body or sensitive server response. Always mark `synthetic:true`, `providerVerified:false`, `dispatchAllowed:false`.

In RED the stub always blocks with `E4_B3C_I_RED_RECEIPT_NOT_IMPLEMENTED`.

**Trust limitation:** The I-stage receipt checker can syntactically validate a project digest and confirm that the request matches the plan, but it **cannot prove that the chosen project binding was authenticated or actually authorized**. H-stage outputs are test mock results and contain no authentic trust root. A well-formed but wholly fabricated plan and response remain only offline fixtures; they must never become a live permit.

## RED gate and commands

User-run Windows PowerShell:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-i-restricted-transport-red
git status
npx tsc --noEmit
npm run lint
npx vitest run tests/e4b3cIRestrictedPlan.test.ts tests/e4b3cIRestrictedReceipt.test.ts
npm run build
git status
```

**Predicted and confirmed by user-run local RED verification:** 24 RED tests executed in two 12-test suites. Each suite contains six deliberately failing positive-behavior assertions against a function that always returns `blocked`, plus six passing rejection/anti-network tests: **12 intentional RED failures / 12 passes**. TypeScript, ESLint (zero new warnings), Next.js production build and Git cleanliness should pass. If a fixture/compiler error occurs, modify only new I-stage files and record the correction before requesting GREEN approval.

The accepted H-stage baseline is **2,862 passing tests in 173 files**. The projected arithmetic after separately approved I-stage OFFLINE GREEN is **2,886 passing tests in 175 files**, subject to actual testing, NOT achieved in this RED branch.

After clean RED verification, explicitly request new approval for I OFFLINE GREEN **limited to the new I module and documentation**, with no HTTP implementation, credentials, real identity/DB/quotas, API endpoint calls or deployment.

**Disposition:** E4-B3C-I PLANNING/RED STAGED ONLY. LIVE GEMINI DISPATCH IS NOT AUTHORIZED.


## Local RED gate verified — 2026-10-22

The user uploaded the Windows PowerShell verification transcript for the I-stage branch after fetching and tracking `origin/feature/e4b3c-i-restricted-transport-red`. The branch was synchronized and the working tree clean before and after testing.

| Check | Observed local result |
| --- | --- |
| `git fetch origin` / `git switch --track origin/feature/e4b3c-i-restricted-transport-red` | Successful checkout, tracking remote I-stage branch |
| `npx tsc --noEmit` | **Passed**, no TypeScript diagnostics |
| `npm run lint` | **Passed**, no reported ESLint warnings/errors |
| `npx vitest run tests/e4b3cIRestrictedPlan.test.ts tests/e4b3cIRestrictedReceipt.test.ts` | **24 executed: 12 intentionally failing RED assertions, 12 passing** across 2 files; 729ms |
| `tests/e4b3cIRestrictedPlan.test.ts` | **6 intentional RED failures + 6 passes** |
| `tests/e4b3cIRestrictedReceipt.test.ts` | **6 intentional RED failures + 6 passes** |
| `npm run build` | **Passed**, Next.js 16.3.5 production compile, TypeScript, static pages 7/7 |
| `git status` | **Up to date, working tree clean** before this documentation-only record |

All twelve RED failures result from the intentionally inert `prepareGeminiRestrictedTransportPlanOffline` and `reviewGeminiRestrictedTransportReceiptOffline` functions returning `blocked` rather than the future accepted synthetic status. No unexpected fixture, import, type, lint or build failures appeared. Vite's native config-loader warning is nonblocking.

**RED verification disposition: PASSED AND RECORDED.** This is evidence of the intended RED state, not of working transport. No full regression was run on the deliberately RED branch; **2,862 tests in 173 files** is the frozen, previously accepted H-stage baseline and **2,886 tests in 175 files** is only the future I GREEN numerical target.

**Next step requires separate explicit approval:** implement the two I-stage offline validators **only** inside `lib/exploreGeminiRestrictedTransport.ts`, with documentation edits confined to this file; do **not** modify accepted C–H source/tests or the two I test suites. Do not enable any HTTP client, endpoint URL in executable code, credentials or secrets, authenticated identity, real storage, Gemini API dispatch, billing, routes, merge or deployment.


## Separately approved E4-B3C-I OFFLINE GREEN implementation — October 22, 2026

After user verification and the documentation-only RED gate commit `47081d26e3d3fad9e63f1352eb0d64df6471c56c`, the user explicitly said **"I approve"** to implementing the two new I-stage offline functions, confined to `lib/exploreGeminiRestrictedTransport.ts` plus this I-stage documentation. **No real HTTP request, authentication or persistent storage was approved.**

### What has been implemented (OFFLINE and synthetic only)

1. `prepareGeminiRestrictedTransportPlanOffline`: validates the strict E-stage positive wire packet, re-parses the canonical body without altering it, checks exact SHA-256 on reviewed bytes, enforces the accepted synthetic model, JSON-object schema, a maximum of 256 output tokens, no tools, no streaming, no background operation and no storage. It checks the synthetic H identity and atomic-store claim status, request/project digest bindings and false real-trust flags. It enforces a symbolic `interactions-v1` route, a mock timeout of 1,000–10,000 milliseconds and exactly one attempt. It returns only digests plus safe plan metadata, never the raw request.
2. `reviewGeminiRestrictedTransportReceiptOffline`: requires an exactly shaped positive synthetic I plan and consistent E wire fingerprint, then accepts only a synthetic `httpStatus:200`, `timedOut:false`, `transportError:false` fixture. Calls the **frozen G-stage offline response reviewer** to reject incomplete/failed/tool/malformed content and sanitize the input/output/thinking/cached/total token counts. Failed, timed-out, 429/5xx, forged, unexpected fields or contradictory native mock usage fail closed without retries or exposing raw response or prompts.
3. All successes and failures remain **`synthetic:true` and `dispatchAllowed:false`**. Plan outcomes always report **`realIdentityVerified:false`, `durableStorageVerified:false`**. Receipt outcomes always report **`providerVerified:false`**. The returned fields never contain the request body, response text, endpoint URL, identity token, API key or credentials.

**Critical trust limitation:** Neither the H-stage identity mock nor the atomic-store mock proves real server-side authorization or durable uniqueness. The I receipt is caller-injected mock data, not an authenticated provider response, and its numeric counters are not billable usage evidence. A syntactically valid project digest can still be an invented one. The new I module cannot authorize network dispatch, and no request-sending adapter, environment secret lookup, URL, console logging, database or existing DOT API-route integration has been added.

### Change isolation

The implementation updates **only the new I module** and this new I-stage documentation. Both 12-test I suites remain exactly as written in the verified RED gate; all formally accepted C–H implementation/test files and application UI/API routes, package/config files and deployment are frozen and unchanged.

### User-run GREEN verification still required

```powershell
git pull --ff-only
npx vitest run tests/e4b3cIRestrictedPlan.test.ts tests/e4b3cIRestrictedReceipt.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Targets ONLY:** **24/24** passing focused I tests and **2,886/2,886** full regression passing in **175/175** test files, plus clean TypeScript/ESLint, Next.js 16.3.5 production build and synchronized clean Git. This is a code/documentation checkpoint; there has been **no user-run post-GREEN verification yet**. Require actual test output before claiming GREEN verified, and **separate user approval** before formally accepting/freezing the milestone.

**Current disposition: E4-B3C-I OFFLINE GREEN IMPLEMENTED; LOCAL VERIFICATION AND FORMAL ACCEPTANCE PENDING. Live Gemini transport/API calls remain disabled and unauthorized.**


## User-observed post-GREEN verification — October 22, 2026

The user uploaded the complete local PowerShell transcript on `feature/e4b3c-i-restricted-transport-red` after fast-forwarding from RED-record commit `47081d2` to GREEN staged head `0222244`. The command echoed by npm confirmed execution of both focused test files, despite an apparent pasted-together spelling in the terminal input line.

| Gate | User-observed result |
| --- | --- |
| `git pull --ff-only` | Fast-forward `47081d2..0222244`; only `lib/exploreGeminiRestrictedTransport.ts` and this document updated |
| `npx vitest run tests/e4b3cIRestrictedPlan.test.ts tests/e4b3cIRestrictedReceipt.test.ts` | **24/24 passed** across **2/2 files**, 611ms |
| `npx tsc --noEmit` | **Passed**, no TypeScript diagnostics |
| `npm run lint` | **Passed**, zero reported ESLint warnings or errors |
| `npx vitest run` | **2,886/2,886 passed** across **175/175 test files**, 56.57s |
| `npm run build` | **Passed**: Next.js 16.3.5 compilation, TypeScript checks, generated static pages 7/7 |
| `git status` | Tracking `origin/feature/e4b3c-i-restricted-transport-red`, synchronized and **clean working tree before this documentation-only commit** |

Vite's native configuration-loader advisory remains informational and non-blocking. No unexpected focused, regression, TypeScript, lint, build or Git errors were found.

**GREEN verification disposition: PASSED.** This record supersedes earlier chronological statements of pending tests but **does not constitute formal user acceptance or an implementation freeze**. Those require a separate explicit user decision.

**Security and scope remain unchanged:** `dispatchAllowed:false` everywhere, `synthetic:true` and `providerVerified:false` on receipt results; no network-capable client, endpoint URL, credentials, live authentication, actual durable ledger, provider access/billing checks or deployment. Frozen C–H code/tests and the two I test files are not changed. This documentation-only verification commit does not authorize any real Gemini request.

**Final current state: E4-B3C-I OFFLINE GREEN USER-VERIFIED; FORMAL ACCEPTANCE PENDING.**


## Formal user acceptance and freeze — October 22, 2026

**Decision:** Following the user-observed GREEN verification documented above, the user explicitly answered **"yes"** to the request to formally accept and freeze E4-B3C-I, make a **documentation-only** acceptance record, and proceed to planning the next isolated milestone. This supersedes earlier chronological notes that acceptance was pending. No separate approval for next-stage code or any live Gemini action is implied.

**Verified acceptance gates:** The two restricted-transport I-stage suites passed **24/24 focused tests**; the full regression passed **2,886/2,886 tests in 175/175 files**. The user-run `npx tsc --noEmit`, `npm run lint`, and `npm run build` passed, including Next.js 16.3.5 production compile/type-check and 7/7 static pages. Git was synchronized and clean before the subsequent documentation-only commits. The Vite native config-loader advisory is non-blocking. These gates were observed on the pre-acceptance I-stage implementation; the present documentation-only commit is not a new test execution.

**Accepted frozen behavior:** `lib/exploreGeminiRestrictedTransport.ts` contains (1) a strict **offline synthetic** plan verifier for digests, bounded timeout, symbolic `interactions-v1` route, one allowed synthetic attempt, and no tools/streaming/storage/background work; and (2) an **offline mock response classifier** requiring a consistent plan and wire plus a successful, completed native-style fixture, with sanitized usage accounting. All outcomes maintain `synthetic:true` and `dispatchAllowed:false`; plan outcomes maintain `realIdentityVerified:false` and `durableStorageVerified:false`, and receipts maintain `providerVerified:false`.

**Freeze boundary:** The I-stage module and its two 12-test suites are **formally accepted and implementation scope-frozen** as an engineering decision. Previously accepted C–H modules and tests, existing DOT routes and UI, packages, configuration and deployment remain unchanged. This GitHub documentation update changes only this I-stage contract; it does **not** impose GitHub branch protection, perform a merge, release, deploy or certify live readiness. Any future change to frozen implementation/tests requires new explicitly scoped user approval.

**Unverified prerequisites remain:** Genuine server-authenticated identity and access policy; persistent crash-safe and cross-process atomic one-use claims; trusted Google project/account/model/quota/billing checks; securely provisioned credentials; production-grade server transport; authenticated provider response and usage evidence; reviewed exact outbound data and separate explicit approval for one actual Gemini API call. Injected mock outcomes and synthetic project bindings do not prove these properties. No real requests, credential changes, charges, account actions, routes, merges or deployment are authorized.

**Final disposition: E4-B3C-I OFFLINE GREEN USER-VERIFIED, FORMALLY ACCEPTED, IMPLEMENTATION SCOPE-FROZEN. LIVE GEMINI DISPATCH NOT AUTHORIZED.**
