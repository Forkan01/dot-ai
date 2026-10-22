# E4-B3C-K — Offline End-to-End Gemini Journey: PLANNING + RED Contract v1

**Date:** October 22, 2026  
**Status:** **E4-B3C-K OFFLINE GREEN IMPLEMENTED (SYNTHETIC ONLY); USER-RUN GREEN VERIFICATION PENDING.** The inert RED-only K stub is replaced with a fail-closed offline-only composition of frozen I/J helpers, but no genuine identity, durable store, live provider transport or billing is enabled.  
**Branch:** `feature/e4b3c-k-offline-journey-red`  
**Exact accepted parent:** E4-B3C-J formal acceptance and code/test freeze `02ec3e46af55bd159b0c38d516d900580b783a58`. Accepted local baseline: **2,910/2,910 tests in 177/177 files**, TypeScript/ESLint/Next.js 16.3.5 build clean.

## 1. Approval and change isolation

After E4-B3C-J was formally accepted and frozen, the user replied **"yes"** to **E4-B3C-K Planning + RED tests** for an offline end-to-end synthetic workflow, under the existing safety restrictions. This is authorization for **one new branch, an inert typed workflow, two new RED test suites and this specification only**. It is not permission for GREEN behavior or to modify accepted modules, conduct live Google or other provider traffic, use credentials, provision a persistent database, change account/quota/billing, edit Next.js routes/UI, modify dependencies/configuration, merge, release or deploy.

**Exactly four new paths:**

1. `docs/e4b3c-k-offline-journey-red-contract-v1.md` — this milestone's stage gates.
2. `lib/exploreGeminiOfflineJourney.ts` — one async **inert RED-only** API `runGeminiOfflineJourney(input, mockStore)`, which unconditionally returns `blocked`. It has only frozen E/H/I/J type imports, not a network-capable client.
3. `tests/e4b3cKOfflineJourneyHappy.test.ts` — **12 intentional RED** cases describing a coherent synthetic journey, a project-scoped one-use mock and sanitized receipt.
4. `tests/e4b3cKOfflineJourneySafety.test.ts` — **12 fail-closed** hostile-stage/isolation cases.

**Freeze:** All accepted C–J modules and test files, existing DOT UI/API routes, packages, configurations, databases, secrets and deployment stay exactly as they are. No real Gemini call, even a free-tier request, is authorized.

## 2. Precise offline workflow

The inputs are **caller-supplied, synthetic fixtures**, not real authenticated user requests. This milestone does not originate a student-facing lesson, construct new provider credentials or interact with Google. The prospective, separately approved **OFFLINE GREEN** implementation would *compose* already-frozen functions and preserve all their safeguards in this order:

1. Take an existing E-stage `GeminiNativeTrialWireReviewV1` with a SHA-256 body fingerprint and an H-stage synthetic identity review plus simulated H project-claim packet.
2. Run **I's** `prepareGeminiRestrictedTransportPlanOffline({ wire, identity, projectClaim, policy: transportPolicy })`. Continue only on `restricted-transport-plan-reviewed-offline`, preserving its request/project digests, symbolic `interactions-v1` label, 1,000–10,000ms *simulated* timeout and `maxAttempts:1`; no tools, storage, background, streaming or network.
3. Run **J's** `reviewGeminiTrustedAdmissionEvidenceOffline({ plan, identity, projectClaim, session, policy: admissionPolicy })`. Continue only on `admission-evidence-reviewed-offline`, with the same exact project and request digests, bounded fake session clock and SHA-256 correlation fingerprint. A valid fake packet does not prove a real authenticated identity.
4. Run **J's** `claimGeminiTrustedAdmissionOnceOffline(admission, mockStore)` with a **caller-injected fake atomic claim store**. Continue only on `claimed-injected-store-offline`. The callback may be called **once per journey**, with the project/request/admission digest tuple. It may not be retried after duplicate, uncertain or throw. Project-wide uniqueness/concurrency come from the injected mock, not actual storage.
5. Run **I's** `reviewGeminiRestrictedTransportReceiptOffline({ plan, wire, simulatedOutcome })`. It inspects an injected **fake** 200-completed Gemini-shaped response through the frozen native fixture parser; there is **no actual HTTP request**. Require matching request/project digests and `synthetic:true`, `providerVerified:false`, `dispatchAllowed:false`.
6. Return `status:"offline-journey-completed"` only for coherent success across all offline stages, with request/project/admission digests and sanitized `inputTokens`, `outputTokens`, `thoughtTokens`, `cachedTokens`, `totalTokens` from the I-stage receipt. On any missing/malformed/forged/unapproved stage, mock store error/duplicate, synthetic HTTP error, tool-call or invalid native fixture, return `blocked` with a fixed redacted reason and **null** digests/counters.

### Non-negotiable invariant

**Every** outcome, including offline fixture success, must retain:

- `synthetic:true`
- `dispatchAllowed:false`
- `realIdentityVerified:false`
- `durableStorageVerified:false`
- `providerVerified:false`

Never return `bodyJson`, prompt/system instruction, model output text, assertion, token/key, raw provider envelope, fake store contents, issuer/session/subject/nonce digests or detailed thrown errors. A correlation digest is **not** cryptographic user authorization. The module must not itself send HTTP, read environment variables, log private values, create cloud resources, use a database or modify DOT application routes.

**Important lifecycle distinction:** Stage J's fake one-use claim is processed **before** the injected response is reviewed, analogous to a one-shot reservation preceding an external attempt. If the simulated response fails, the fake claim may remain consumed. There is no retry/refund or second send; the orchestrator must still return `blocked` and hide the raw failure.

## 3. RED test contract (24 cases total)

**Happy-path contract — 12 intentionally failing assertions until implementation:**

- Accept a coherent caller-injected synthetic E/H/I/J chain and return a non-authorizing receipt;
- Preserve exact E request SHA-256, project and J admission digest;
- Preserve separate native-style input/output/thought/cached/total token counts;
- Invoke only the injected mock store once with exact digest tuple;
- Deny a second request for the same project even when request contents are unchanged;
- Simulate concurrent duplicate calls with one mock completion and one rejection;
- Allow distinct mock project keys independently under a shared fake store;
- Return no raw request, model text or identity details;
- Accept smaller still-valid fake session windows and an alternate still-valid fixture clock;
- Accept zero thought-token fixtures without double-counting cached tokens.

**Safety contract — 12 cases that should already PASS because RED currently blocks:**

- Tampered E wire, forged H identity or H mock project claim;
- Unsafe I-stage transport options, expired/crossed J fake session or widened admission policy;
- Explicit SHA-256 mismatches and inconsistent project binding;
- Duplicate/uncertain/throwing injected fake store outcomes;
- Simulated HTTP 429/5xx/timeouts and invalid/tool-containing provider-shaped responses;
- Source/runtime isolation: no network, credential reads, real databases, logging or DOT API route wiring.

The RED implementation **intentionally does not call any existing frozen function or even the fake store**: it always returns `blocked` with all false trust/dispatch flags and null digests and counters. Therefore the **predicted** first local run is **12 failures and 12 passes** across two test files, with TypeScript/lint/build clean. That expected failure count is **not** a measured result yet.

When GREEN is separately approved, preserve these new 24 RED test assertions and all accepted C–J modules unchanged. Expected post-GREEN regression target by arithmetic only: **2,934/2,934 tests across 179/179 test files** (2,910 + 24). A real user-run output is required before claiming those passes.

## 4. Windows RED verification

From PowerShell:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-k-offline-journey-red
git status

npx tsc --noEmit
npm run lint
npx vitest run tests/e4b3cKOfflineJourneyHappy.test.ts tests/e4b3cKOfflineJourneySafety.test.ts
npm run build
git status
```

If the branch already exists locally, replace `git switch --track ...` with `git switch feature/e4b3c-k-offline-journey-red` and `git pull --ff-only`. Do **not** use the whole-suite command yet: the 12 positive RED tests must fail deliberately. Inspect all failures; any unanticipated TypeScript, lint, build, import or security test issue requires a narrowly scoped **K-only** correction and renewed local RED verification.

## 5. Next approval checkpoint

After the user provides proof of the intended RED outcome, record results **documentation-only**, then ask for **separate explicit K OFFLINE GREEN implementation permission**. The future code change may affect **only the new K module and this K specification**, not the frozen E–J implementation/tests or K test assertions. Another user-run GREEN run and distinct formal acceptance/freeze are required after that. **Do not infer consent for real Gemini access or potential costs from approval of this milestone.**

**Current disposition: E4-B3C-K PLANNING + RED STAGED, LOCAL RED VERIFICATION PENDING. LIVE GEMINI DISPATCH AND BILLING NOT AUTHORIZED.**

## 6. User-observed RED verification — October 22, 2026

The user uploaded the complete Windows PowerShell transcript on `feature/e4b3c-k-offline-journey-red` after fetching and tracking the remote branch. The intentionally inert K module returned `status:"blocked"` for all candidate journeys, as designed.

| Verification gate | User-observed result |
| --- | --- |
| `git fetch origin` and `git switch --track origin/feature/e4b3c-k-offline-journey-red` | Successful checkout; local branch tracked and matched remote |
| `npx tsc --noEmit` | **Passed** without TypeScript errors |
| `npm run lint` | **Passed** without reported ESLint errors |
| `npx vitest run tests/e4b3cKOfflineJourneyHappy.test.ts tests/e4b3cKOfflineJourneySafety.test.ts` | **24 executed: 12 deliberate RED failures and 12 passes**, across two suites; 492ms |
| `tests/e4b3cKOfflineJourneyHappy.test.ts` | **12/12 intentionally failed** because `blocked` was returned instead of the not-yet-implemented `offline-journey-completed` |
| `tests/e4b3cKOfflineJourneySafety.test.ts` | **12/12 passed** on hostile inputs and no-live isolation |
| `npm run build` | **Passed:** Next.js 16.3.5 production compile, TypeScript check, and **7/7** static pages generated |
| Final `git status` | Branch tracking remote and **clean/synchronized before this documentation-only verification commit** |

Vitest's native config-loader ESM-in-CommonJS advisory remains informational and does not constitute a test or build failure. No unexpected failed safety test, import error, lint error, TypeScript diagnostic, or production build issue was reported. Full regression was intentionally **not run at RED** because the 12 positive-contract assertions are supposed to fail. The accepted J baseline remains **2,910/2,910 in 177 files**, from its prior completed verification.

**RED GATE: USER-VERIFIED AS INTENDED.** This verified RED stage neither implements nor accepts the offline journey. It is not a failed production regression. The branch's two K RED test files and all previously frozen C–J modules/tests are unchanged by this documentation-only record.

**Next separate approval required:** The user may approve **E4-B3C-K OFFLINE GREEN implementation** limited to `lib/exploreGeminiOfflineJourney.ts` and this documentation file, with the **24 K test assertions unchanged**. GREEN should compose existing frozen I/J offline functions, reject unsafe fixtures and mock store failures, return only sanitized non-authorizing synthetic receipts, preserve every false identity/durability/provider/dispatch flag, and make no network call, secret lookup, real DB write, route, UI, merge, deploy or account/billing change. Post-GREEN test target is **projected** at 24/24 K focused and 2,934/2,934 full regression in 179 files, plus TypeScript, ESLint, Next.js build and clean Git; none of these GREEN results have yet been observed.

**Final current disposition: E4-B3C-K RED VERIFIED; OFFLINE GREEN IMPLEMENTATION AWAITS SEPARATE USER APPROVAL. LIVE GEMINI TRAFFIC NOT AUTHORIZED.**

## 7. K OFFLINE GREEN implementation — October 22, 2026

Following the verified K RED gate, the user gave **standing approval for non-sensitive future DOT AI implementation**, expressly requesting that ordinary milestones not require repeated permission. Under that standing authorization, K OFFLINE GREEN was implemented *only* in `lib/exploreGeminiOfflineJourney.ts` with this specification update. No previously accepted E–J module, any existing UI/route, tests, dependency, configuration or deployment has been changed.

**New implementation behavior (synthetic only):**

1. Reject malformed root packets and unexpected keys before calling any helper.
2. Use frozen I `prepareGeminiRestrictedTransportPlanOffline` on caller-injected synthetic E wire, H identity and H project mock claim, and existing strict I policy. Reject any blocked plan or elevated trust flags.
3. Use frozen J `reviewGeminiTrustedAdmissionEvidenceOffline` to correlate the I plan to caller-injected H identity/claim, mock session and policy. Reject every mismatch, forged status or elevated flag.
4. Use frozen J `claimGeminiTrustedAdmissionOnceOffline` with the injected mock store **exactly once per valid request**, without retry or rollback. It is a test callback, not persistent storage; only the fake adapter can simulate per-project atomicity.
5. Only after mock claim success, use frozen I `reviewGeminiRestrictedTransportReceiptOffline` on the caller-supplied **simulated HTTP outcome and native-style response fixture**; reject non-200 outcomes, timeouts, errors, tool-containing/malformed output, or mismatched fingerprints.
6. Return only sanitized project/request/admission digests and input/output/thought/cached/total mock token counters on complete synthetic success. Return redacted `blocked` with null digest/usage fields for invalid input, denied stage, duplicate, ambiguous claim or thrown error.

**Non-authorizing invariants are permanent in K**: `synthetic:true`, `dispatchAllowed:false`, `realIdentityVerified:false`, `durableStorageVerified:false`, `providerVerified:false` on all success and failure paths. The K file performs no HTTP, reads no secrets/environment variables, opens no real database, uses no actual developer login, logs no prompts, and does not wire any application endpoint. Real Gemini model access, costs, quota, persistent claim enforcement and authentic proof of user identity remain unverified and unimplemented. A passed offline fixture is not an authorization credential.

### Standing user approval boundaries

The user's standing permission covers **routine offline DOT AI programming, isolation branches, tests and documentation** without repeated approval prompts. Continue exercising accepted code freeze boundaries: do not modify previously frozen C–J implementation/tests without specific new scope/necessity, and do not independently initiate sensitive external operations (credentials, real or billable Gemini/API calls, billing/account changes, external publication/deployment, security-sensitive permissions or destructive operations). Explicit consent is still required before such actions.

### Next local GREEN verification (NOT YET REPORTED)

Run from the tracked K branch:

```powershell
git pull --ff-only
npx vitest run tests/e4b3cKOfflineJourneyHappy.test.ts tests/e4b3cKOfflineJourneySafety.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Only expected outcomes; not yet measured:** 24/24 focused K tests, 2,934/2,934 full regression tests in 179/179 files, clean TypeScript, ESLint, production build, and synchronized clean Git. Do not claim K GREEN verified or formally accepted until the user supplies the terminal output and those gates are checked. If a test fails, investigate first; a correction may change only new K-stage files unless a sensitive scope expansion is explicitly authorized. The frozen accepted E–J contracts and previously written K test assertions must remain intact.

**Current disposition: K OFFLINE GREEN IMPLEMENTED, LOCAL GREEN VERIFICATION PENDING; NO REAL PROVIDER DISPATCH ALLOWED.**
