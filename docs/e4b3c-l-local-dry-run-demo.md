# E4-B3C-L — Local Developer Offline Dry-Run Demo

**Date:** October 22, 2026  
**Status:** USER-VERIFIED, ACCEPTED AND IMPLEMENTATION SCOPE-FROZEN (LOCAL SYNTHETIC DEMO ONLY), 2026-10-22  
**Branch:** `feature/e4b3c-l-local-dry-run-demo`  
**Accepted parent:** E4-B3C-K accepted/frozen documentation commit `331bfef8a9b5ccdf861cf1d6672281d42c8566e4`. Its last user-observed baseline was **2,934 passing tests across 179 files**, successful TypeScript/ESLint/build and synchronized clean Git.

## Purpose

E4-B3C-L delivers an actual developer-accessible **local command** for inspecting DOT AI's synthetic K-stage Gemini journey, instead of another RED-only safety scaffold. It is **not** a student-facing Explore UI, not a public page, not a real model trial, and does not communicate with Google.

The user gave standing approval for ordinary non-sensitive DOT AI development, tests, docs and isolated branches, while reserving explicit approval for real external API calls/costs, credentials/authentication, deployment/public exposure, security permissions or modifications to frozen code. This change is within routine scope and requires no new approval question.

## Exact isolated change set

Three new files, no previously accepted files edited:

1. `scripts/dot-gemini-offline-demo.mjs`: Node CLI entrypoint that starts **only the installed local Vitest runner** with a fixed allowlisted test path. It rejects extra user CLI arguments, opens no HTTP port, reads no environment credentials, and creates no persistent output.
2. `tests/e4b3cLDeveloperDryRun.test.ts`: eight tests invoking the frozen K `runGeminiOfflineJourney` using entirely fake request/identity/policy/response fixtures and an injected in-memory Set-backed mock one-use store. Emits **allowlisted and sanitized** one-line JSON reports for four scenarios, plus additional invariants.
3. `docs/e4b3c-l-local-dry-run-demo.md`: this verification guide and scope record.

No `package.json`, `package-lock.json`, configurations, frozen I/J/K modules or tests, Next.js routes/UI, provider credentials, database integrations or deployment code was modified. There is no new dependency: Vitest is already installed in the accepted project. No Git merge, branch protection, publishing, release or deployment.

## Developer command

In Windows PowerShell after checking out the L feature branch and installing dependencies as usual:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-l-local-dry-run-demo
git status

node scripts/dot-gemini-offline-demo.mjs
```

The CLI is a local-only wrapper around `node_modules/vitest/vitest.mjs` that invokes:

```powershell
npx vitest run tests/e4b3cLDeveloperDryRun.test.ts --reporter=verbose
```

This direct Vitest command is also a fallback if the wrapper is blocked by the local Node installation. Neither command should be run with a Gemini key. If this project has an `.env` file for unrelated work, this demo does not read or require it. No Google API access, Google project, cloud billing or network access is involved.

**Four visible demo scenarios** (all synthetic, not genuine provider behavior):

1. **`valid-synthetic`** — coherent frozen-K offline pipeline, one mock claim, `offline-journey-completed`, mock `totalTokens:49`.
2. **`project-replay`** — second invocation on the same fake project and in-memory store is `blocked`, with two simulated claim attempts total; zero live attempts.
3. **`crossed-session`** — mismatched request fingerprint fails admission before mock claim (`mockClaimCalls:0`).
4. **`fake-http-429`** — a caller-injected rate-limit receipt blocks after one local mock claim, without retrying or accessing a provider.

A fifth `redacted-audit` line confirms the exact success-report allowlist contains no raw prompt/system instruction, output text, issuer, project/request fingerprint, identity digests, session/nonce, keys or error details.

Sample *shape only* (actual local output not yet observed):

```text
DOT_OFFLINE_DEMO {"scenario":"valid-synthetic","status":"offline-journey-completed","synthetic":true,"dispatchAllowed":false,"providerVerified":false,"realIdentityVerified":false,"durableStorageVerified":false,"mockClaimCalls":1,"totalTokens":49}
DOT_OFFLINE_DEMO {"scenario":"project-replay","status":"blocked","synthetic":true,"dispatchAllowed":false,"providerVerified":false,"realIdentityVerified":false,"durableStorageVerified":false,"mockClaimCalls":2,"totalTokens":null}
DOT_OFFLINE_DEMO {"scenario":"crossed-session","status":"blocked","synthetic":true,"dispatchAllowed":false,"providerVerified":false,"realIdentityVerified":false,"durableStorageVerified":false,"mockClaimCalls":0,"totalTokens":null}
DOT_OFFLINE_DEMO {"scenario":"fake-http-429","status":"blocked","synthetic":true,"dispatchAllowed":false,"providerVerified":false,"realIdentityVerified":false,"durableStorageVerified":false,"mockClaimCalls":1,"totalTokens":null}
```

The runner prints only synthetic demo metadata. It never reports live Google provider usage. The `mockClaimCalls` metric is the number of *local JavaScript fake-store callback invocations*, not the count of HTTP requests.

## Acceptance verification

After running the demo command, run:

```powershell
npx vitest run tests/e4b3cLDeveloperDryRun.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Expected, not yet user-observed:** new L suite **8/8**; full regression **2,942/2,942** tests across **180/180** files; TypeScript, ESLint, production build and clean synchronized Git pass. If an unexpected test, compiler or build issue occurs, make a focused correction only within L's new files before declaring acceptance.

## Security and product limits

- The K offline journey and every preceding accepted module remain **fully frozen**.
- All demo inputs are compile-time dummy literals; its `gemini-3.8-flash` value is **a fake test fixture label**, not a claim of actual model availability or entitlement. No external provider SDK.
- A fake Set-backed one-use store is not persistent and does not prove crash-safe or multi-worker uniqueness.
- The simulated token counters are not provider-verified usage, costs or billing statements.
- This demo produces no visual DOT scene, no actual AI generation, no authentic authorization, no real network request and no public route.
- Every K output preserves `synthetic:true`, `dispatchAllowed:false`, `realIdentityVerified:false`, `durableStorageVerified:false` and `providerVerified:false` even for the successful fake scenario.
- Before any future live trial, separately verify actual current Gemini model/endpoint/cost/quota and obtain explicit scope-specific user authorization for the real request, credential handling, persistence and potentially chargeable actions. This local demonstration is not permission for that.

**Current disposition: E4-B3C-L LOCAL DEMO COMMITTED; WAITING FOR USER-RUN LOCAL DEMO AND REGRESSION VERIFICATION.**

## L final verification and freeze — October 22, 2026

The user provided a complete Windows PowerShell log from `feature/e4b3c-l-local-dry-run-demo` after successful `git fetch origin` and `git switch --track origin/feature/e4b3c-l-local-dry-run-demo`.

**Observed acceptance evidence:**

| Gate | Actual result |
| --- | --- |
| `node scripts/dot-gemini-offline-demo.mjs` | **8/8 demo tests passed**, local Vitest v4.1.11, synthetic-only startup banner |
| Scenario `valid-synthetic` | `offline-journey-completed`, `mockClaimCalls:1`, `totalTokens:49` |
| Scenario `project-replay` | `blocked`, `mockClaimCalls:2`, `totalTokens:null` |
| Scenario `crossed-session` | `blocked`, `mockClaimCalls:0`, `totalTokens:null` |
| Scenario `fake-http-429` | `blocked`, `mockClaimCalls:1`, `totalTokens:null` |
| Scenario `redacted-audit` | Synthetic success with redacted allowlisted fields and all real identity/provider/dispatch flags false |
| `npx tsc --noEmit` | Passed without TypeScript errors |
| `npm run lint` | Passed without reported ESLint errors |
| `npx vitest run` | **2,942/2,942 passed across 180/180 test files**, 42.52 seconds |
| `npm run build` | Passed with Next.js 16.3.5 and **7/7 static pages** |
| `git status` | Local branch up to date and clean before this documentation-only acceptance commit |

The Vite ESM-vs-CommonJS configuration advisory is informational and did not affect any gate.

**Accepted and frozen under standing routine-development approval:** `scripts/dot-gemini-offline-demo.mjs`, `tests/e4b3cLDeveloperDryRun.test.ts` (8 cases), and this L demo behavior. Existing K and earlier accepted frozen code and tests remain unchanged; future changes to frozen source/tests require separate narrow authorization.

**Only this L documentation is updated in the acceptance commit.** There is no merging, tag/release, actual provider HTTP request, credential read, authenticated real identity, durable project claim, billable quota or pricing check, account modification, runtime route, UI publication or deployment. The local demo's token counters remain **mock values**, and the fixture model name is **not** a verified API entitlement.

**Final disposition: E4-B3C-L LOCAL DEMO USER-VERIFIED, ACCEPTED AND IMPLEMENTATION SCOPE-FROZEN. LIVE GEMINI NOT AUTHORIZED.**
