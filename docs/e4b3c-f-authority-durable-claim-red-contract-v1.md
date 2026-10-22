# E4-B3C-F — Offline Developer Authority and One-Shot Project Ledger: RED → OFFLINE GREEN Contract v1

Date: 2026-10-22
Status (2026-10-22): E4-B3C-F OFFLINE GREEN — USER-VERIFIED AND FORMALLY ACCEPTED. User's local Windows log confirmed 24/24 focused tests, 2,814/2,814 tests across 169 files, clean TypeScript and ESLint, successful Next.js 16.3.5 production build and a clean synchronized working tree. The user then explicitly approved formal acceptance and a documentation-only freeze. No real identity verification, durable storage, Gemini API traffic, credentials, billing/account changes, routes, merge or deployment.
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

## RED gate verified by user after fixture correction — October 22, 2026

The user reran the prescribed PowerShell commands on branch `feature/e4b3c-f-authority-durable-claim-red` after updating through Git commit `7b14842`. The second run confirms the previous **TS2352** problem is resolved without modifying any accepted application code or weakening test assertions.

| Gate | Observed result |
| --- | --- |
| `git pull --ff-only` | Fast-forwarded local branch to `7b14842` |
| `npx tsc --noEmit` | **Passed**; no TypeScript diagnostics |
| `npm run lint` | **Passed**; no reported ESLint warnings/errors |
| `tests/e4b3cFAuthorityReview.test.ts` | 12 executed: **9 passed, 3 deliberately RED** |
| `tests/e4b3cFProjectLedger.test.ts` | 12 executed: **6 passed, 6 deliberately RED** |
| Focused Vitest | **24 total: 15 passed + 9 expected failures**; both files executed; 575ms |
| `npm run build` | **Passed**, Next.js 16.3.5 production build + TypeScript + static page generation |
| `git status` | **Clean and synchronized** with `origin/feature/e4b3c-f-authority-durable-claim-red` before this documentation commit |

**RED analysis:** Positive authority and project-ledger tests fail only because the new E4-B3C-F functions intentionally always return `blocked`; negative-input/safety behavior tests pass. No unexpected failures remain in the focused run. The Vite native config-loader advisory is informational. **A full regression run on this RED branch was not performed**, and the previous 2,790/2,790 E-stage result remains the accepted frozen baseline rather than a newly measured F-stage result.

**Decision:** E4-B3C-F **RED USER-VERIFIED**. The separately permission-gated next task is **OFFLINE GREEN implementation** of `reviewGeminiTrialAuthorityOffline` and `claimGeminiProjectForTrialOffline` in the **new F-stage module only**, with documentation, no modified accepted C/D/E modules or existing tests. `dispatchAllowed:false`, `realIdentityVerified:false`, and `durableStorageVerified:false` must remain true even on simulated successes. The intended later GREEN targets are **24/24 focused tests and 2,814/2,814 full tests across 169 files**, not yet verified.

**Explicit prohibition:** No actual persistent database, real authenticated identity, credentials, provider access, Gemini requests, billing/project changes, server route, deployment, merges or public/student-facing exposure without additional specific approval. RED completion is not approval for GREEN or live testing.

## OFFLINE GREEN implementation — separately approved on 2026-10-22

**Permission:** The user said **"I approve"** to implementing OFFLINE GREEN in only `lib/exploreGeminiTrialAuthority.ts` and this specification. This is not approval for real Gemini API traffic, credentials, Google account access, production database provisioning, release, merge, or deployment.

**Implementation changes (new F-stage module only):**
- `reviewGeminiTrialAuthorityOffline` checks an exact E-stage `native-wire-reviewed-offline` packet, including no-send flags, synthetic alias, exact canonical JSON serialization and recomputed SHA-256 digest. The native request must retain the F-stage synthetic Gemini fixture model, exact approved native `generation_config.max_output_tokens` within 1..256, the declared strict JSON response envelope, no tools, and `store:false`, `stream:false`, `background:false`.
- A synthetic manual attestation must have exactly the declared properties, valid distinct session/project/request digests, matching model and request digest, private adult-developer/session attestations, and explicit model, project, quota, terms, billing and native-usage acknowledgments. Injected timestamps must be finite safe integers with `issued <= now < expires`, no approval lasting more than 600,000ms. A positive result carries only the synthetic hashes and flags `dispatchAllowed:false` and `realIdentityVerified:false`.
- `claimGeminiProjectForTrialOffline` validates the exact offline authority result and injected ledger method before calling `claimProjectOnce(projectBindingDigest, requestDigest)` a single time. It returns only `claimed-injected-ledger-offline` on a literal `true` response, with `dispatchAllowed:false` and `durableStorageVerified:false`. Rejected/replayed/competing, malformed, missing-ledger and uncertain-error outcomes return redacted blocked status with no retry.

**Important limits:** The module checks **synthetic, caller-supplied** data; it cannot verify genuine developer identity, actual Google account/project/model/quota/billing information, real regional terms acceptance, server time or persistence. Test fakes sharing a Set emulate project-scoped claiming but cannot demonstrate crash-proof, restart-proof, cross-worker storage. No live request/transport exists. Do not use prior E-stage synthetic total-token arithmetic as authoritative real Gemini metering.

No accepted C/D/E modules, existing tests, UI, Next.js API routes, dependencies or configuration were changed. The 24 RED tests remain untouched.

### Mandatory post-GREEN user verification — PENDING

```powershell
git pull --ff-only
npx vitest run tests/e4b3cFAuthorityReview.test.ts tests/e4b3cFProjectLedger.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Future targets, NOT observed GREEN results:** 24/24 focused F-stage tests, 2,814/2,814 full-suite tests across 169 files, clean TypeScript, ESLint, successful Next.js build, and clean synchronized Git. If anything fails, the fix must remain limited to the new F-stage module and/or an actual new isolated test-harness issue, without weakening accepted security checks or modifying frozen C/D/E behavior.

**Final gate:** OFFLINE GREEN IMPLEMENTED, USER VERIFICATION PENDING. Formal acceptance requires observed clean results and separate user approval. No real Gemini HTTP, authenticated session, provider account/billing changes, actual durable persistence, live public/student use, deployment, or merge is authorized.


## Formal acceptance — October 22, 2026

**User decision:** After reviewing the E4-B3C-F OFFLINE GREEN verification results, the user explicitly stated **"I approve"** to formally accepting the milestone, recording the results in GitHub, and freezing implementation without changing existing code. This decision supersedes earlier chronological status statements in this document that say RED-only, GREEN implementation pending verification, or acceptance pending.

### User-run GREEN evidence

| Gate | Observed result |
| --- | --- |
| `git pull --ff-only` | Fast-forwarded local branch to the committed GREEN module and documentation |
| `npx vitest run tests/e4b3cFAuthorityReview.test.ts tests/e4b3cFProjectLedger.test.ts` | **24/24 tests passed**, 2/2 test files; 581ms |
| `npx tsc --noEmit` | Passed, no diagnostics |
| `npm run lint` | Passed, no reported errors or warnings |
| `npx vitest run` | **2,814/2,814 passed**, **169/169 test files**; 53.65s |
| `npm run build` | Next.js 16.3.5 compiled and type-checked successfully; static pages generated (7/7) |
| `git status` | On `feature/e4b3c-f-authority-durable-claim-red`, synchronized with origin, clean working tree prior to this documentation-only commit |

Vitest's native Vite configuration-loader advisory was informational and did not block test execution or compilation.

### Frozen acceptance boundary

- **Accepted offline authority:** `reviewGeminiTrialAuthorityOffline` validates synthetic session and project-binding digests, approved native request fingerprint, manual attestations, and expiry. A positive result always sets `dispatchAllowed:false` and `realIdentityVerified:false`.
- **Accepted injected claim:** `claimGeminiProjectForTrialOffline` makes only one caller-supplied project-key claim attempt; negative, duplicate and uncertain storage outcomes fail closed without retry. A positive result always sets `dispatchAllowed:false` and `durableStorageVerified:false`.
- **Scope freeze:** The new `lib/exploreGeminiTrialAuthority.ts` module and the 24-case F-stage test contracts are accepted and frozen as an engineering decision. Previous C/D/E modules, accepted tests, DOT application UI, routes and configuration remain untouched. This documentation update is not a branch protection rule, release tag, merge, deployment or production security attestation.
- **Limitations:** Simulated developer identity and clocks, manually checked provider eligibility, account/billing/terms acknowledgement, mock shared in-memory Set and injected callbacks do **not** establish a genuinely authenticated session, real Google project/model access, trustworthy billing, or durable cross-process crash-safe storage. The accepted E-stage synthetic usage fixture is not a provider-native live metering parser.
- **Not authorized:** Any live Gemini API request, actual provider credential, Google account/project/billing access or change, production transport/server route, persistent database provisioning, deployment, merge, or public student/minor/EEA client integration. Future substantive work requires independent scoped permission, and the first actual potentially billable call requires explicit consent after provider/account/cost verification.

**Milestone disposition: E4-B3C-F OFFLINE GREEN — USER-VERIFIED, FORMALLY ACCEPTED AND DOCUMENTATION-FROZEN.**

**Live Gemini trial disposition: NOT AUTHORIZED.**
