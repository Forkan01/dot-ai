# E4-B3C-H — Trusted Identity Boundary and Durable One-Use Claim: RED → OFFLINE GREEN Contract v1

Date: 2026-10-22  
Status: **E4-B3C-H OFFLINE GREEN — USER-VERIFIED, FORMALLY ACCEPTED AND IMPLEMENTATION SCOPE-FROZEN ON 2026-10-22.** User-observed gates: **24/24 focused tests**; **2,862/2,862 full regression tests in 173/173 files**; clean TypeScript and ESLint; successful Next.js 16.3.5 production build; synchronized clean Git. The user explicitly approved formal acceptance after those checks. This does not verify any genuine identity or durable storage, authorize provider traffic, or approve live Gemini/API billing work.  
Branch: `feature/e4b3c-h-trusted-boundary-durable-red`  
Frozen baseline: user-accepted E4-B3C-G commit `9f82de6209628765b57f088e27540019dbecad7b` with **2,838/2,838 passing tests across 171 files**.

## Authorization and exact scope

The user said **"ok, I approve the next milestone"** after the recommendation to start E4-B3C-H as **isolated Planning and RED tests**, preserving the G-stage acceptance. This authorizes only a separate branch, inert interfaces, mock-based RED tests and this specification.

Four **new** H-stage paths only:
- `lib/exploreGeminiTrustedBoundary.ts` — typed *inert* two-function API; both functions always return `blocked` in RED.
- `tests/e4b3cHIdentityBoundary.test.ts` — 12 mock verifier/policy/identity tests.
- `tests/e4b3cHDurableProjectClaim.test.ts` — 12 project-wide one-use mock store tests.
- This RED contract.

No changes to C/D/E/F/G source or tests, Next.js UI/API routes, dependencies, configuration, existing databases, server auth, cloud accounts, Git merges or deployment. No real Gemini API requests, real credentials, billing operations or production user authentication are authorized.

## 1. Why H is necessary

F accepts synthetic manually attested identity and an in-memory injected ledger. G validates only **synthetic** Interactions-like response fixtures. Neither can establish genuine developer identity, trusted issuer/audience/signature, Google project authorization, or a restart-safe global one-shot record.

H defines the interfaces and behavioral boundaries needed for future real implementations but **does not provision or implement them**.

Google's official guidance for server-side Google ID token verification requires checking the cryptographic signature, issuer, audience and expiry, and recommends a maintained token verification library; the Google `sub` identifier is preferable to email as a stable principal key:
https://developers.google.com/identity/gsi/web/guides/verify-google-id-token

A future production solution must also implement application-level authorization and anti-replay for the requested DOT project/request: **a Google ID token does not itself authorize a Gemini model, project, quota or spending level**. The RED claim digests are synthetic. An actual server must derive and trust the configured audience, allowlisted principal, requested project, approval nonce, wall clock and provider status independently, not from browser/client assertions.

A future durable single-use project lock must be **atomic and uniquely keyed by project across processes, restarts, and workers**. For example, a properly configured transactional relational store with a unique project key may use an insert with conflict handling; simply inspecting a row and then writing is race-prone:
https://www.postgresql.org/docs/current/sql-insert.html
No database engine or provider is selected or instantiated in this milestone.

## 2. Identity verifier contract: RED

`reviewGeminiTrustedIdentityBoundaryOffline(authority, assertion, verifier, policy)` is an **async** function. Future separately approved **OFFLINE GREEN** would:
- Require an exact positive F-stage `GeminiTrialAuthorityReviewV1` packet whose `realIdentityVerified:false` and `dispatchAllowed:false`. An injected F positive packet is **not authenticated** and can be constructed by test code.
- Check that the server-side injected policy has expected issuer/audience, allowlisted principal digest, expected nonce digest and a safe injected clock. Policy values must not be accepted from an untrusted caller in any future real implementation.
- Invoke the injected `verifyAssertion(assertion)` **no more than once**, only after preliminary validation. The adapter will eventually need cryptographically verified issuer keys, signature, expiry and anti-replay, but RED supplies only a fake callback.
- Require an exact claims record with issuer, audience, subject/session/nonce/project/request digests and safe timestamps bound to the F review. Enforce `issued <= now < expires` and a bounded session duration; no token/profile/raw assertion returned.
- Fail closed on rejected/future/expired/forged claims, wrong project or principal, malformed payloads, missing verifier or verifier error, without retrying or exposing secret error content.
- Return `identity-adapter-reviewed-offline` only for accepted synthetic fixtures, always with `realIdentityVerified:false` and `dispatchAllowed:false`. **Even this success is NOT a trustworthy authentication receipt.**

The function stays **inert during RED**, returning `E4_B3C_H_RED_NOT_IMPLEMENTED`.

## 3. Durable atomic one-use store contract: RED

`claimGeminiDurableProjectBoundaryOffline(review, store)` is a separate **async** function. Future separately approved **OFFLINE GREEN** would:
- Accept only the precise H identity-bound offline review; reject any forged success flags, malformed digest, unexpected fields or denial before reading the injected store.
- Invoke `claimProjectOnce({projectBindingDigest,requestDigest,subjectDigest,nonceDigest})` once. **The entire project key**, not request+project, must enforce uniqueness. Changing the request, principal or nonce under the same project must not authorize a second claim.
- Require one of the adapter outcomes `claimed`, `already-claimed`, or `uncertain`; only a literal `claimed` permits the *offline-only* positive result. Storage exceptions, ambiguous commits, duplicates or malformed results **must not trigger automatic retry**.
- Use an injected mock `Map` across different adapter wrappers to simulate restart/concurrency in tests, clearly distinct from a crash-safe persisted transaction. These tests cannot establish actual durability.
- Never expose the principal/nonce or raw assertion in the result; both positive and blocked results must preserve `dispatchAllowed:false`, `realIdentityVerified:false`, `durableStorageVerified:false`.

The function stays **inert during RED**, returning `E4_B3C_H_RED_NOT_IMPLEMENTED`.

## 4. Local RED verification

PowerShell, from the existing DOT workspace:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-h-trusted-boundary-durable-red
git status
npx tsc --noEmit
npm run lint
npx vitest run tests/e4b3cHIdentityBoundary.test.ts tests/e4b3cHDurableProjectClaim.test.ts
npm run build
git status
```

**Corrected RED gate expectation (first local run observed):** 24 executed across 2 files, **13 intentional behavioral RED failures and 11 passing tests**. The 13 RED cases include **9 positive-success assertions plus 4 assertions that require the intentionally inert module to invoke its injected mock adapter exactly once**. Both `tsc` and ESLint should pass. Next.js production build and clean tracked Git should pass. Any unexpected test fixture/compiler error will be fixed only inside these newly added H-stage files.

The previously accepted full test count is **2,838 across 171 files**. With a separately approved H OFFLINE GREEN, the arithmetic target would be **2,862 across 173 files**; this is not an observed GREEN result.

After the user verifies a clean RED gate, **separate approval is required for OFFLINE GREEN implementation in the new H module and this documentation only**. Subsequent actual signer-key validation, Google identity services, transaction-backed persistent storage, provider project access and a live Gemini trial are **not** included in H offline GREEN, and each requires separate scoped review/approval.

**Status: H RED staged only. Live Gemini dispatch remains disabled and unauthorized.**


## First local RED run and lint-only test fixture repair — October 22, 2026

User-run commands successfully fetched/switched to the H RED branch; the working tree was clean and synchronized with origin. `npx tsc --noEmit` passed. `npm run build` compiled and type-checked with 7/7 static pages. Focused Vitest executed **24 tests**, reporting **13 deliberate RED failures and 11 passes** in 2 files. Identity tests were 6 RED + 6 passes; project-store tests were 7 RED + 5 passes.

The original **9 RED / 15 pass projection was inaccurate**, because it counted only positive outcome assertions. Four additional tests were purposely written to require the injected identity verifier / store to be called once for valid-looking offline input. The inert RED functions invoke neither adapter, so those four test cases also fail deliberately. No unexpected runtime or TypeScript test failure was shown.

ESLint exited with no errors but warned about **two unused mock callback parameters**:
- `tests/e4b3cHIdentityBoundary.test.ts`: `_raw`
- `tests/e4b3cHDurableProjectClaim.test.ts`: `_input`

Both were addressed **only in their new H-stage test fixtures** by explicitly evaluating `void _raw` and `void _input`, respectively. No assertions were removed or weakened; the module remains inert and the frozen G/C/D/E/F code was not changed. Vite's configuration-loader notice remains nonblocking.

**Verification gate is not yet final:** The user must pull these scoped test fixes and rerun TypeScript, lint, the 24 focused tests, build, and Git checks. Expected on rerun: **13 intended behavioral RED failures, 11 passing tests, zero ESLint warnings/errors, passing TypeScript/build and clean Git**. A full suite on the intentionally RED branch is not required and would naturally include the deliberately failing tests.

**Actual durable identity/storage are not established and no live Gemini call is authorized.** Separate explicit user approval is needed for H Offline GREEN after the clean RED gate.

## Final user-run RED gate — verified October 22, 2026

After pulling the three scoped fixture/documentation commits through `d1cf4b8`, the user reran the prescribed Windows PowerShell verification. This **supersedes the earlier pending recheck** and confirms that the two first-run ESLint warnings have been resolved.

| Gate | User-observed result |
| --- | --- |
| `git pull --ff-only` | Fast-forwarded `6f74399..d1cf4b8`; only two new H test files and this document updated |
| `npx tsc --noEmit` | **Passed**, without diagnostic errors |
| `npm run lint` | **Passed**, with zero reported ESLint errors or warnings |
| `tests/e4b3cHIdentityBoundary.test.ts` | **12 executed: 6 passed + 6 intended RED** |
| `tests/e4b3cHDurableProjectClaim.test.ts` | **12 executed: 5 passed + 7 intended RED** |
| Combined focused Vitest | **24 executed: 11 passed + 13 intended RED**, 2 files, 467ms |
| `npm run build` | **Passed**: Next.js 16.3.5 compile, TypeScript and static pages 7/7 |
| Final `git status` | Up to date with `origin/feature/e4b3c-h-trusted-boundary-durable-red` and **clean working tree**, before this documentation-only update |

All 13 failing assertions concern functionality intentionally inactive in the RED scaffold. Nine require offline positive result status and four require the respective injected verifier/store callback to be attempted once; the stubs always return `blocked`. No unexpected type-checking, linting, build or test infrastructure errors were reported. Vite's config-loader notice is informational.

**Milestone status: E4-B3C-H RED USER-VERIFIED; OFFLINE GREEN AWAITS SEPARATE EXPLICIT APPROVAL.** No full regression run was performed on this deliberately RED branch; 2,838/2,838 tests across 171 files remains the accepted frozen G baseline, and 2,862 across 173 files is only the future H GREEN arithmetic target, not a verified result.

Only H-stage documentation has been changed to record this gate. The H module remains inert; H test assertions, frozen C/D/E/F/G code, application routes, account credentials, real verification services, persistent databases and live Gemini dispatch remain untouched or absent.


## Separately approved H OFFLINE GREEN implementation — October 22, 2026

**Explicit user approval:** After the corrected RED run was verified (24 executed: 13 intentional RED / 11 passes) and recorded in GitHub commit `b9965de8f553aba570ca81dd0902a72db5c7c536`, the user separately responded **"I approve"** to the request for E4-B3C-H **OFFLINE GREEN** limited to `lib/exploreGeminiTrustedBoundary.ts` and this specification.

**Implemented and committed:**
- `reviewGeminiTrustedIdentityBoundaryOffline(...)`: checks exact F-stage offline authority status and binding digests, fixed `dispatchAllowed:false` and `realIdentityVerified:false`, a strictly shaped **injected test** policy and clock, and a nonempty bounded synthetic assertion. It invokes the supplied mock `verifyAssertion` exactly **once**, checks exact synthetic claims shape and issuer/audience/subject/nonce/session/project/request bindings, and requires safe integer `issuedAt <= now < expiresAt` with a maximum ten-minute fixture lifetime. Rejected/expired/forged/error cases return redacted `blocked`. On synthetic success, it exposes only digests and still explicitly sets `realIdentityVerified:false` and `dispatchAllowed:false`.
- `claimGeminiDurableProjectBoundaryOffline(...)`: checks exact positive synthetic H identity-review shape and digests, then invokes the caller-provided store's `claimProjectOnce` exactly **once** with project, request, subject and nonce digests. Only a literal `claimed` reports a simulated successful claim. Duplicate, `uncertain`, malformed return, thrown storage errors, or invalid prior review always block with no retries. Successful results retain only project and request digests and always set `dispatchAllowed:false`, `realIdentityVerified:false`, and `durableStorageVerified:false`.

**Still only mock-contract compatibility:** A supplied verifier may return invented claims without any actual signature check, and an injected Map-based store can simulate concurrency or a restart **without being durable across real crashes/processes**. The identity policy and clock are caller-supplied fixtures, not independent trusted server configuration or real wall-clock evidence. **No real Google ID token, project model/quota access, billing eligibility, production persistence or live Gemini API can be inferred from a passing mock result.**

**Scope audit:** Only the new H-stage module and this H-stage specification are modified in GREEN. The two 12-case RED test suites are untouched, as are frozen C/D/E/F/G modules and tests, DOT UI/Next.js routes, dependencies, environment variables and configuration. No credentials, network request, authentication provider, persistence engine, deployment, merge or live provider access was introduced.

### User-run POST-GREEN verification required

```powershell
git pull --ff-only
npx vitest run tests/e4b3cHIdentityBoundary.test.ts tests/e4b3cHDurableProjectClaim.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Expected targets, NOT verified yet:** **24/24** passing H focused tests; **2,862/2,862** full regression tests across **173/173 files**; clean TypeScript and ESLint (no new warnings), successful Next.js 16.3.5 production build, synchronized and clean Git. The user must provide actual local results before formal acceptance can be considered.

**Milestone disposition: E4-B3C-H OFFLINE GREEN IMPLEMENTED; USER VERIFICATION PENDING; FORMAL ACCEPTANCE NOT GIVEN.** A separate user approval is required to freeze and accept H after the full GREEN gate is observed. **No live Gemini dispatch is authorized.**

## Final user-run OFFLINE GREEN verification — October 22, 2026

The user provided the complete local PowerShell transcript on `feature/e4b3c-h-trusted-boundary-durable-red`, after pulling the separately authorized OFFLINE GREEN implementation from `b9965de` to `57af22e`.

| Verification gate | User-observed outcome |
| --- | --- |
| `git pull --ff-only` | Successful fast-forward `b9965de..57af22e`; only the new H module and this document updated |
| `npx vitest run tests/e4b3cHIdentityBoundary.test.ts tests/e4b3cHDurableProjectClaim.test.ts` | **24/24 passed** in **2/2 files**; 791ms |
| `npx tsc --noEmit` | **Passed** with no reported TypeScript diagnostics |
| `npm run lint` | **Passed** with no reported lint warnings/errors |
| `npx vitest run` | **2,862/2,862 passed** in **173/173 test files**; 54.99s |
| `npm run build` | **Passed**, Next.js 16.3.5 compiled, TypeScript checked, and 7/7 static pages generated |
| `git status` | Up-to-date with `origin/feature/e4b3c-h-trusted-boundary-durable-red` and clean working tree **before this docs-only commit** |

The Vitest/Vite native configuration-loader advisory was informational and non-blocking. No focused, regression, TypeScript, ESLint, or build failures were observed in the uploaded results.

**GREEN verification decision: PASSED.** This documentation update supersedes earlier chronological "post-GREEN verification pending" language but **does not constitute formal user acceptance**. Formal acceptance and the H-stage code/test freeze still require separately expressed user approval.

**Scope and limitations unchanged:** The H-stage verification exercises a caller-supplied fake identity verifier and injected Map-backed store; it does not cryptographically authenticate an actual principal, demonstrate crash-proof cross-worker persistence, enable true project access/quota/billing verification, or authorize a real Gemini API call. All results still set `realIdentityVerified:false`, `durableStorageVerified:false` (for store outcomes), and `dispatchAllowed:false`. Existing C/D/E/F/G code and tests remain frozen. This commit updates the H-stage specification only; no code/test changes or live service work is authorized.

**Disposition: E4-B3C-H OFFLINE GREEN USER-VERIFIED; FORMAL ACCEPTANCE PENDING.**


## Formal user acceptance and freeze — October 22, 2026

**Decision and approval scope:** After the H-stage OFFLINE GREEN implementation passed user-run verification and the results were recorded in commit `b8facae9425e832c8a85c33347c96e64a1f1a8aa`, the user explicitly stated **"I approve"** to formally accepting E4-B3C-H Offline GREEN, documenting the acceptance on GitHub, and freezing the code and tests without making changes. This supersedes earlier chronological statements in the record saying that formal acceptance is pending.

**Verified acceptance gates:** 24/24 focused H tests passed across two files; 2,862/2,862 tests passed across 173/173 test files in the complete regression suite (54.99 seconds); `npx tsc --noEmit` and `npm run lint` passed with no reported diagnostics; `npm run build` succeeded with Next.js 16.3.5 type-checking and static page generation 7/7. The user-observed working tree was synchronized and clean before subsequent documentation-only commits. The Vite native config-loader advisory was non-blocking.

**Accepted offline-only behavior:** The H module `lib/exploreGeminiTrustedBoundary.ts` validates synthetic F-stage authority packets and a caller-supplied identity-verifier adapter's claims against an injected policy/clock; binds issuer, audience, subject, session, nonce, request and project; rejects expired/malformed/forged cases; and ensures a single adapter invocation with redacted failures. Its project claim function requests one injected store claim per approved fixture and treats duplicates, exceptions and ambiguous writes as blocked without retries. Even all positive offline results explicitly retain `dispatchAllowed:false`, `realIdentityVerified:false` and, for storage claims, `durableStorageVerified:false`.

**Freeze boundary:** The H module and its 24-case test contracts are **formally accepted and scope-frozen as an engineering decision**. Previously accepted C/D/E/F/G modules and tests remain untouched. The acceptance itself is **documentation-only**; this is not branch protection, a merge, a release, a deployment or a live readiness certificate. Future modifications require new separately scoped user approval.

**Remaining unverified prerequisites:** No actual cryptographically trusted sign-in/verifier, server-controlled identity policy and clock, genuine Google model/account/quota/billing eligibility, crash-proof cross-process atomic ledger, production secrets/server-side transport, or authentic native Gemini usage receipt has been implemented or verified by H. The mock adapter and shared in-memory Map do **not** demonstrate those real properties. No account updates, API keys, network requests, real billing, deployments, merges, or student-facing integrations are approved by this acceptance.

**Final disposition: E4-B3C-H OFFLINE GREEN USER-VERIFIED, FORMALLY ACCEPTED, IMPLEMENTATION SCOPE-FROZEN. LIVE GEMINI TRIAL NOT AUTHORIZED.**
