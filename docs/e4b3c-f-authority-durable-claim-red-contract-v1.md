# E4-B3C-F — Offline Developer Authority and One-Shot Project Ledger: RED Contract v1

Date: 2026-10-22
Status: RED behavior observed (9 expected failures / 15 passes), but first local TypeScript/build check failed on a new invalid-mock cast. One-line test fixture correction committed; clean local re-verification pending. OFFLINE GREEN is not authorized.
Baseline: User-accepted E4-B3C-E, 2,790 passing tests in 167 suites.

## Scope

User said "ok next" after E-stage acceptance. This permits isolated planning and RED tests only. There is no approval for a real Gemini API call, identity service, server infrastructure, paid account configuration, real persistence, deployment, merge, or changes to previously accepted implementation.

Only four newly added files:
- This specification.
- `lib/exploreGeminiTrialAuthority.ts` — inert offline typed interface.
- `tests/e4b3cFAuthorityReview.test.ts` — 12 RED authority tests.
- `tests/e4b3cFProjectLedger.test.ts` — 12 RED injected-ledger tests.

## Contract A — offline authority review

The future `reviewGeminiTrialAuthorityOffline(wire, attestation)` will check an offline E-stage reviewed request and a synthetic, explicitly manual attestation. Exact reviewed SHA-256 bytes, approved synthetic project and developer-session digests, private adult-developer limitations, model, regional terms, quotas, billing-risk review, and a simulated 10-minute time window must match.

Its sole success variant is `authority-reviewed-offline`, with `dispatchAllowed:false` and `realIdentityVerified:false`. Simulated records are not authenticated real developer identities or verified Google project eligibility. The current RED function always returns `blocked`.

## Contract B — project-scoped one-use interface

The future `claimGeminiProjectForTrialOffline(review, ledger)` must validate the offline authority and make one injected `claimProjectOnce(projectBindingDigest, requestDigest)` call. The project digest, NOT the request digest, is the uniqueness key. On first simulated success, return `claimed-injected-ledger-offline`, with `dispatchAllowed:false` and `durableStorageVerified:false`. Reject duplicates, replay with modified request digest, invalid input, concurrency loser, storage refusal, exceptions and ambiguous storage outcomes. Never retry.

Tests simulate two processes sharing a backing Set. This is not evidence of real database persistence across crash/restart, worker isolation, or Google account identity.

## Actual Gemini protocol gaps (current review, 2026-10-22)

Official references: https://ai.google.dev/api/interactions-api-v1 ; https://ai.google.dev/gemini-api/terms ; https://ai.google.dev/gemini-api/docs/rate-limits ; https://ai.google.dev/gemini-api/docs/billing

The live Interactions response may include separately counted thought tokens; its total-token field can exceed input-plus-output. The accepted E-stage synthetic receipt assumes those equal exactly; it is intentionally NOT approved as a real response parser. Do not change frozen E-stage modules under this F-stage scope.

Google's terms require adult API use and bar clients likely accessed by minors. API clients made available to EEA/UK/Swiss users require paid services. DOT's student product is not authorized for public Gemini access. Project-specific model eligibility, quotas, pricing, billing settings and regional terms remain unverified. Spend caps may not eliminate overages.

Before ANY real call, separately approve and implement authentic private adult identity, actual project binding, server clock, unique durable consume-before-send storage, authenticated exact request approval, correct native usage handling, fixed single-attempt server-side transport and a clear one-call financial risk allowance.

## Verify RED locally (PowerShell)

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-f-authority-durable-claim-red
git status
npx tsc --noEmit
npm run lint
npx vitest run tests/e4b3cFAuthorityReview.test.ts tests/e4b3cFProjectLedger.test.ts
npm run build
git status
```

Expected: both suites execute with intentional behavioral assertion failures; TypeScript, lint, build and Git checks should pass. This is unverified until the user runs the commands. The mathematical target after a separately approved OFFLINE GREEN is 2,814 tests across 169 files, not an observed result.

E4-B3C-F OFFLINE GREEN requires separate user approval after successful RED verification. Nothing in this branch can dispatch to Gemini, provision credentials, alter billing, access Google accounts or deploy infrastructure.

## Initial local RED run and scoped test-fixture repair (2026-10-22)

The user ran the new focused tests: **24 executed, 9 expected behavioral failures, 15 passes**. Failing assertions were the intentionally unimplemented `authority-reviewed-offline` and `claimed-injected-ledger-offline` success cases; negative-input cases passed. ESLint reported no errors and Git was clean. However, `npx tsc --noEmit` and `npm run build` failed on **TS2352** in the newly introduced `tests/e4b3cFProjectLedger.test.ts` line 90. The test deliberately supplies malformed ledger mocks, and a direct cast to the ledger interface was rejected by TypeScript.

Only the new RED test file was repaired: `fake as GeminiTrialProjectLedgerV1` became `fake as unknown as GeminiTrialProjectLedgerV1`. This corrects TypeScript's compile-time complaint about an intentionally invalid runtime fixture while leaving all test assertions and accepted source unchanged. No E4-B3C-F GREEN implementation has been introduced. **The first local run is not a valid complete RED gate due to the original TS/build failures; rerun TypeScript, lint, focused tests, build and Git after pulling this repair.**

The Vite native configuration-loader message was a nonblocking advisory. The accepted E4-B3C-E full-suite baseline remains 2,790/2,790; no F-stage full regression has been observed.
