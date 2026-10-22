# E4-B3C-J — Trusted Admission Readiness and Mock One-Use Claim: PLANNING / RED Contract v1

**Date:** 2026-10-22  
**Status: E4-B3C-J OFFLINE GREEN USER-VERIFIED, FORMALLY ACCEPTED AND IMPLEMENTATION SCOPE-FROZEN ON 2026-10-22 (SYNTHETIC ONLY).** This branch implements offline-only validators and mock store admission; it does **not** demonstrate genuine authenticated identity, crash-safe storage, real Google project eligibility or network readiness. No live provider trial is authorized.  
**Branch:** `feature/e4b3c-j-trusted-admission-red`  
**Exact parent:** formally accepted E4-B3C-I documentation freeze `81a445bbdf3b14dbde3e7af1a05364ebb6b65687`. Its user-observed baseline was **2,886/2,886 tests across 175 test files**, clean TypeScript/ESLint, Next.js 16.3.5 production build and synchronized Git.

## 1. User approval and immutable scope

On 2026-10-22, following E4-B3C-I acceptance, the user explicitly said **"I approve"** to starting **E4-B3C-J Planning + RED tests** under the described restrictions: new isolated branch, specification, inert code contracts and intentionally failing security tests only. This does **not** authorize J GREEN implementation, modifications to any previously accepted source/tests, real credentials, actual user authentication, persistent data stores, Gemini calls, cloud/account/quota/billing actions, Next.js route or UI changes, merge, branch protection or deployment.

Exactly **four new paths**, no other changes:

1. `docs/e4b3c-j-trusted-admission-red-contract-v1.md` — this specification.
2. `lib/exploreGeminiTrustedAdmission.ts` — typed **RED-only** interfaces and two permanently blocked placeholders until new GREEN approval.
3. `tests/e4b3cJTrustedSession.test.ts` — **12 tests** for correlated private developer session and I/H evidence binding.
4. `tests/e4b3cJOneUseAdmission.test.ts` — **12 tests** for a caller-injected **mock** single-claim adapter and project-wide duplicate/race behavior.

Previously accepted C–I stages, test fixtures, app routes, UI, dependencies, configuration and deployments are **frozen** and untouched. E4-B3C-J does not import or invoke a real adapter, fetch credentials, connect Google, send HTTP, create a database, schedule work or open a live endpoint.

## 2. Why another offline contract?

H checks **caller-injected** identity-verifier claims and mock storage. I reviews **synthetic** request-plan and model-response fixtures. Their positive results have `dispatchAllowed:false`, `realIdentityVerified:false`, and `durableStorageVerified:false`. J defines the *additional consistency and replay-resistant admission data* that a separately authorized, genuinely trusted server would eventually need. It **does not** promote H or I mock evidence into production trust. A forged syntactically valid packet can still pass a future offline J checker; the true trust root lies outside this module.

The goal is a testable, minimal bridge in the safety specification **without** suggesting a working Gemini integration.

## 3. Contract A — Mock trusted-admission evidence review (RED)

`reviewGeminiTrustedAdmissionEvidenceOffline(input)` is synchronous and currently returns `blocked` unconditionally with reason `E4_B3C_J_RED_ADMISSION_NOT_IMPLEMENTED`.

The future, **separately approved OFFLINE GREEN** review would accept only:

- A strictly shaped, positive **I-stage** synthetic restricted-transport plan with matching SHA-256 request and project fingerprints, symbolic `interactions-v1` route, one synthetic attempt, bounded I timeout, and all false dispatch/real-identity/durability flags.
- Positive **H-stage** synthetic identity review and injected atomic project-claim receipt matching I's project and request digests and one another. Never reinterpret their fake success as real authentication or genuine durability.
- A strictly shaped `GeminiAdmissionMockSessionV1`: `verification:"injected-offline-only"`, `scope:"one-shot-local-gemini"`, issuer, audience, subject/session/nonce/project/request digests, and synthetic issued/expiry times.
- A strictly shaped `GeminiAdmissionMockPolicyV1`: matching expected issuer/audience/subject/session/nonce, caller-injected `nowEpochMs`, integer `maxSessionAgeMs` in **1..600000**, and exact `developerOnly:true`, `requireLocalContext:true`, `maxAttempts:1`. Clocks and assertions are mock inputs, not genuine server state.
- Valid lowercase 64-character hex digests, exact allowed keys (no extras), safe integer times, issued time at/before fixture `now`, fixture `now` strictly before expiry, and strictly positive session duration no longer than the policy maximum. Reject any crossed project, changed request, swapped session, elevated flag, expired assertion, invalid digest, widened scope, or forged status.
- A deterministic **SHA-256 admission binding digest** from the UTF-8 text `[projectBindingDigest,requestDigest,subjectDigest,sessionDigest,nonceDigest].join(":")` in that exact order. Do not send or display source secrets; a digest is a correlation key, **not a signature or authority proof**.
- On success, return `status:"admission-evidence-reviewed-offline"`, request/project/admission digests and mock expiry only, plus `synthetic:true`, `dispatchAllowed:false`, `realIdentityVerified:false`, `durableStorageVerified:false`. Return a redacted `blocked` packet for every failure. Never return identity claims or tokens in success or error.

The GREEN task would be validation **only**. It must not read server variables, open sockets, call an authentication provider, or verify a real JWT.

## 4. Contract B — Single project-wide mock claim (RED)

`claimGeminiTrustedAdmissionOnceOffline(review,store)` is async but currently **never even calls the injected fake store**. It always returns `blocked` with reason `E4_B3C_J_RED_CLAIM_NOT_IMPLEMENTED`.

A future separately approved **OFFLINE GREEN** change would:

- Accept only an exactly shaped positive Contract A review with canonical digests, a safe mock expiry and all false trust/dispatch flags. A caller-provided positive packet remains **untrusted**; this function cannot establish that Contract A actually produced it.
- Invoke a caller-supplied `GeminiAdmissionOneUseStoreV1.claimOnce` **exactly once** with `{projectBindingDigest,requestDigest,admissionBindingDigest}`. The contract requires a unique **project-wide key**, not a session-wide key: different requests or sessions for the same project must not create extra permits.
- Treat only returned `"claimed"` as `status:"claimed-injected-store-offline"`. Duplicates, uncertain/ambiguous writes, thrown errors and invalid inputs block without retry. Do not pre-read a key and then separately write; only the injected store is responsible for atomicity.
- Test concurrency and project scoping **using a shared synchronous Set-backed fake**, while clearly stating that such mock tests cannot establish real cross-process, multi-region or restart persistence.
- Always return `synthetic:true`, `dispatchAllowed:false`, `realIdentityVerified:false`, `durableStorageVerified:false`, including simulated success. Redact raw store contents, assertion material, response text and private user/account information.

**Critical limitation:** Even with future GREEN code, neither a typed adapter nor a mock Set proves authentication or durable uniqueness, and neither result is a permit to call Google. Identity-bound tokens, audited actual server policy, genuine atomic persistent storage, cross-worker failure testing, account/model access, native provider-side token cap, quota/billing and a separately consented single provider call remain later gates.

## 5. RED tests: expected behavior, not yet observed

Two newly added test suites contain **24 tests total**. Each suite has six deliberately positive behavior assertions which must fail while the inert RED stub always blocks, plus six hostile-input/isolation/fail-closed tests intended to pass. **Expected** RED outcome after local checkout: **12 intentionally failed / 12 passed** in **2 failed suites**, with TypeScript and ESLint passing, no code imports failing, and Next.js build working. This is a forecast, **not a verification claim**. The frozen I regression baseline of **2,886 tests / 175 files** is not a J RED run.

Security coverage includes strict request/project/session/nonce binding, bounded mock expiry, no real authorization elevation, same-project one-use even across separate admission digests, an injected atomic race fixture, deny-on-duplicate/uncertain/error, redacted result shape, and source assertions forbidding HTTP, env credentials, persistence and route wiring. RED-only stubs deliberately block and therefore should not satisfy positive tests.

## 6. Next action — user-run Windows RED gate

From the Windows PowerShell working tree, **without merging anything**:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-j-trusted-admission-red
git status

npx tsc --noEmit
npm run lint
npx vitest run tests/e4b3cJTrustedSession.test.ts tests/e4b3cJOneUseAdmission.test.ts
npm run build
git status
```

If the J branch already exists locally, run `git switch feature/e4b3c-j-trusted-admission-red` and `git pull --ff-only` instead of `git switch --track`. **Do not use `npx vitest run` on the entire suite yet:** it will naturally fail while J contains intentionally failing RED assertions. No API key should be configured or provided for these tests.

If `tsc`, ESLint or build fails from a newly introduced fixture mistake, make only a narrowly scoped J-stage test/scaffold correction and re-verify RED. Never weaken valid security assertions to force a pass. Do not assume the projected failure count is actual until the user provides the terminal transcript.

## 7. Gate after verified RED

After clean, behavior-driven RED verification, seek **separate explicit approval** for OFFLINE J GREEN, limited to the new `lib/exploreGeminiTrustedAdmission.ts` and this J-stage document. Preserve both RED test files and all frozen code. Projected post-GREEN full regression count is **2,910 tests across 177 test files** (2,886 + 24); this is arithmetic only and needs actual verification.

**Disposition: E4-B3C-J PLANNING + RED STAGED, LOCAL VERIFICATION PENDING. J GREEN, real identity/storage, live Gemini dispatch and billing NOT AUTHORIZED.**

## 8. User-observed RED verification — October 22, 2026

The user uploaded the Windows PowerShell checkout and RED verification transcript for `feature/e4b3c-j-trusted-admission-red`. Both 12-test files executed with **exactly six deliberate positive-behavior failures and six passing fail-closed checks each**. No GREEN behavior was implemented.

| Gate | User-observed result |
| --- | --- |
| `git fetch origin` and `git switch --track origin/feature/e4b3c-j-trusted-admission-red` | Successful remote fetch and clean tracking checkout |
| `npx tsc --noEmit` | Passed without TypeScript diagnostics |
| `npm run lint` | Passed without reported ESLint errors or warnings |
| `npx vitest run tests/e4b3cJTrustedSession.test.ts tests/e4b3cJOneUseAdmission.test.ts` | **24 executed: 12 intentional RED failures, 12 passes** (2 failed suites, 1.92 seconds) |
| `tests/e4b3cJTrustedSession.test.ts` | 6 expected positive failures and 6 passing hostile-input / isolation checks |
| `tests/e4b3cJOneUseAdmission.test.ts` | 6 expected positive failures and 6 passing hostile-input / isolation checks |
| `npm run build` | Passed, Next.js 16.3.5 production compile and TypeScript, static pages 7/7 |
| Final `git status` | Tracking origin J branch, up to date and clean before this documentation-only update |

The npm command echo identified both test file arguments correctly, notwithstanding the visibly concatenated shell input in the paste. All 12 failing assertions found the expected deliberate inert return status `"blocked"` rather than a future `"admission-evidence-reviewed-offline"` or `"claimed-injected-store-offline"`. There was no unexpected module resolution, fixture setup, TypeScript, lint or production-build failure. Vite's CJS/native-config advisory is nonblocking.

**RED gate disposition: VERIFIED AS INTENDED.** This is **not** a failing safety regression and is **not J GREEN**; live Gemini requests, real identity, durable storage and provider billing remain unapproved/unimplemented. Accepted C–I code and tests and both J RED test files remain unchanged. The only post-test action here is this J specification's documentation record. The 2,886/175 I-stage GREEN baseline was **not rerun** during intentional J RED.

**Next independent user decision required:** Approve or decline **E4-B3C-J OFFLINE GREEN**, strictly implementing the two J-stage validators in `lib/exploreGeminiTrustedAdmission.ts` plus updating this document. Preserve both 12-case J test suites and every previously frozen module; do not add real HTTP, authenticated identity, database, secrets, account access, routes, user interface wiring, merges or deployment. Post-GREEN numeric target is *projected*, not measured: **24/24 focused and 2,910/2,910 in 177 files**, plus TypeScript, ESLint, build and clean Git. A separate user-run transcript is needed before GREEN acceptance.

**Final current disposition: E4-B3C-J RED VERIFIED, OFFLINE GREEN APPROVAL PENDING.**

## 9. Separately approved OFFLINE GREEN implementation — October 22, 2026

After the user's RED test transcript passed the intended behavioral RED gate (12 intentional failures and 12 passes), the user explicitly replied **"yes"** to implementing **E4-B3C-J OFFLINE GREEN**, with changes restricted to `lib/exploreGeminiTrustedAdmission.ts` and this J documentation. The two J RED test files and all previously accepted C–I code/tests remain unchanged. This consent does not cover real Gemini calls, credentials, authenticated sessions, real persistent storage, quota/billing/account changes, Next.js routes, UI, merge or deployment.

### Implemented strictly synthetic admission checks

- `reviewGeminiTrustedAdmissionEvidenceOffline` verifies exact own-key sets on caller-injected I-stage plan, H identity and injected-store claim, mock session and policy. It checks positive synthetic status, all required `dispatchAllowed:false` / false identity and durability flags, symbolic `interactions-v1` route, one attempt and 1,000–10,000ms mock timeout.
- Correlates lowercase SHA-256 request/project digests across all packets, subject and nonce across H/session, issuer/audience/subject/session/nonce across mock policy and session, and bounded safe-integer issued/now/expiry times with maximum synthetic session age 1..600,000ms. Rejects wrong keys, forged/elevated statuses, mismatched digests, stale/future/oversized windows and widened scope.
- Constructs a deterministic SHA-256 *correlation fingerprint only* over `project:request:subject:session:nonce` digests in the specified order. It does **not** sign, authenticate or authorize anything. Returns only project/request/admission digests and synthetic expiry, never raw account, session, nonce, subject or provider material.
- `claimGeminiTrustedAdmissionOnceOffline` accepts only an exactly shaped positive synthetic review with false trust flags, valid digests and safe expiry; makes exactly **one** call to the injected `claimOnce({projectBindingDigest,requestDigest,admissionBindingDigest})` callback. Only `"claimed"` produces a synthetic successful receipt; duplicate, uncertain, malformed, unavailable or throwing mocks fail closed and **never retry**. Project-wide uniqueness and concurrency depend entirely on the **caller-injected mock store**; no real durable store exists.
- Both functions return `synthetic:true`, `dispatchAllowed:false`, `realIdentityVerified:false` and `durableStorageVerified:false` on both mock success and failure. No network-capable client, secrets loader, real identity verifier, persistence, tools, retries, console logging, endpoints, account actions or UI/routes have been added.

**Limits:** A wholly forged syntactically valid mock packet can pass these consistency checks. A caller-provided positive review can also be forged. Digests do not establish real authority. The Set-backed injected fixture simulates project uniqueness but cannot guarantee crash-safe cross-worker durable writes. True authenticated identity, server-governed policies/clocks, durable claims, real model entitlement/quota/billing verification and one separately user-approved real provider call remain unimplemented.

### Change isolation and GREEN verification gate

This GREEN code commit changes **only the new J module**; this subsequent checkpoint updates **only this J document**. The two J test suites are unchanged at **12+12 tests**; previous C–I files, app routes and configuration are frozen.

**Important: no post-GREEN Windows verification result has yet been received.** The historical intentional RED pass/failure distribution must not be described as GREEN. Predicted only: focused **24/24** and full **2,910/2,910** in **177 files**, TypeScript, ESLint, Next.js production build and synchronized clean Git. Use these exact commands from the J branch:

```powershell
git switch feature/e4b3c-j-trusted-admission-red
git pull --ff-only
git status

npx vitest run tests/e4b3cJTrustedSession.test.ts tests/e4b3cJOneUseAdmission.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

After user-observed GREEN gates pass, document those results and obtain **separate explicit formal acceptance and scope-freeze approval**. Do not change J test assertions or previously accepted code to improve the GREEN result. No real Gemini dispatch is authorized by this milestone.

**Current disposition: E4-B3C-J OFFLINE GREEN IMPLEMENTED; POST-GREEN VERIFICATION AND FORMAL FREEZE PENDING. LIVE GEMINI NOT AUTHORIZED.**


## 10. User-observed GREEN verification: one invalid test fixture — October 22, 2026

The user's Windows PowerShell transcript on staged J GREEN commit `821517b` reported:

| Gate | Actual observed result |
| --- | --- |
| `git pull --ff-only`, initial and final `git status` | Fast-forward to `821517b`, tracking branch synchronized and clean |
| J focused suite | **23/24 passed, 1 failed** |
| Full regression | **2,909/2,910 passed in 177 files; 176 files passed, 1 failed** |
| TypeScript | Passed |
| ESLint | Passed with no reported errors |
| Next.js 16.3.5 production build | Passed: compiled, TypeScript checked, 7/7 static pages |
| Native Vite config advisory | Informational only |

**Root cause localized and independently checked against the frozen source:** In `tests/e4b3cJTrustedSession.test.ts`, `session()`'s baseline at line 60 already sets `expiresAtEpochMs: NOW + 30_000` and `issuedAtEpochMs: NOW - 30_000`, giving a valid **60,000ms** session under `maxSessionAgeMs: 60_000`. The negative mutation array at line 175 includes **`{ expiresAtEpochMs: NOW + 30_000 }`**, which is identical to the valid baseline and therefore not actually a hostile mutation. The GREEN validator correctly returns `"admission-evidence-reviewed-offline"` for that unchanged fixture, violating this one test's expected `"blocked"`.

The current implementation correctly rejects expired sessions and longer-than-policy session windows per `lib/exploreGeminiTrustedAdmission.ts`, but because the loop combines cases without case labels, the single failing assertion only identifies its source test line. The fixture comparison provides the exact no-op explanation; a user rerun after a correction remains essential.

**Proposed isolated test-fixture correction (NOT YET AUTHORIZED OR APPLIED):** Change only that one array element at line 175 to `{ expiresAtEpochMs: NOW + 30_001 }`; the resulting session duration is **60,001ms**, one millisecond above the unchanged 60,000ms policy limit. Keep all other test assertions and cases exactly as authored. Do **not** weaken the implementation to reject a valid baseline. This modifies a J test file outside the previously authorized GREEN implementation scope, so it requires **separate explicit user approval** before editing.

This documentation-only diagnosis leaves the J module, both J test files and frozen C–I files unchanged. No code test was rerun and **GREEN is NOT VERIFIED**. Once the one-line test correction is approved and committed, require a new user-run 24/24 targeted suite and full 2,910/2,910 regression, clean TypeScript, ESLint, production build and synchronized Git before separate formal milestone acceptance.

**Current disposition: E4-B3C-J OFFLINE GREEN implementation staged; fixture defect diagnosed, one-line test correction approval pending; NO live Gemini dispatch authorized.**

## 11. User-observed successful post-correction GREEN verification — October 22, 2026

The user expressly authorized a **single-line negative test-fixture correction** in `tests/e4b3cJTrustedSession.test.ts`. Commit `2d3855b05134a51b0a41bc45c9fe6928adcc45fe` changed only the offending case at line 175 from `expiresAtEpochMs: NOW + 30_000` (a no-op relative to the valid session baseline) to `expiresAtEpochMs: NOW + 30_001` (a 60,001ms session exceeding the policy's 60,000ms maximum). No validator code, other tests, or accepted C–I files were changed by that correction.

The user then supplied the full Windows PowerShell transcript from `feature/e4b3c-j-trusted-admission-red` after pulling the corrected commit, with these **observed** results:

| Gate | Actual observed result |
| --- | --- |
| `git pull --ff-only` | Fast-forward `821517b..2d3855b`; changed only J specification diagnostics and the approved single-line J test fixture |
| `npx vitest run tests/e4b3cJTrustedSession.test.ts tests/e4b3cJOneUseAdmission.test.ts` | **24/24 passed** across **2/2** J focused test files (629ms), with **12/12** in each suite |
| `npx tsc --noEmit` | Passed with no reported TypeScript errors |
| `npm run lint` | Passed with no reported ESLint errors or warnings |
| `npx vitest run` | **2,910/2,910 passed** across **177/177** test files (54.71s) |
| `npm run build` | Passed: Next.js 16.3.5 production compilation, TypeScript validation and static pages **7/7** |
| `git status` | Tracking `origin/feature/e4b3c-j-trusted-admission-red`, up to date and clean **before this documentation-only verification commit** |

The Vite native configuration-loader advisory (ESM-in-CommonJS warning) was informational, nonblocking and not a test failure. The displayed user terminal line concatenated the focused test-file arguments, but the command echoed by npm correctly identified the **two distinct J test paths**, and the Vitest output confirmed their 12/12 results.

**OFFLINE GREEN VERIFICATION: PASSED.** The previous 23/24 J failure and 2,909/2,910 full-suite result are superseded by this corrected, fully passing run. The user-accepted earlier C–I tests remain included in the passing full regression. This verification confirms the behavior of **synthetic, caller-injected fixtures only**, not authentic identity, actual durable project-wide uniqueness, trusted provider accounting, cost control, or live request readiness.

**Approval boundary remains unchanged:** This is a **documentation-only verification record**. The module and all J tests remain unchanged by this commit; no API key, network request, real database, provider account or billing change, production route, merge, deployment or live Gemini call is authorized. Do **not** mark J formally accepted or frozen until the user separately explicitly approves formal acceptance after reviewing this GREEN evidence.

**Final current disposition: E4-B3C-J OFFLINE GREEN USER-VERIFIED; FORMAL USER ACCEPTANCE AND IMPLEMENTATION SCOPE FREEZE PENDING. LIVE GEMINI TRIAL NOT AUTHORIZED.**

## 12. Formal user acceptance and implementation freeze — October 22, 2026

**Decision:** After the complete successful post-correction E4-B3C-J GREEN verification was reported and recorded in documentation-only commit `8aa07498e48dff6c83a8c1495bccc04bc6040595`, the user explicitly answered **"yes"** to **formal acceptance and freezing E4-B3C-J OFFLINE GREEN**, and to a documentation-only acceptance record. This approval supersedes prior chronological sections describing pending formal acceptance; it is **not** approval for K-stage implementation or any real Gemini provider action.

**User-observed acceptance gates:** The two J suites passed **24/24 focused tests** (12/12 each) and full regression passed **2,910/2,910 tests across 177/177 test files**. `npx tsc --noEmit` and `npm run lint` passed, `npm run build` succeeded with Next.js 16.3.5 (7/7 static pages), and the branch was up to date with a clean working tree **before the subsequent documentation-only verification and acceptance commits**. The Vite native config-loader advisory remained informational.

**Accepted behavior:** `lib/exploreGeminiTrustedAdmission.ts` performs strictly shaped, fail-closed consistency validation on synthetic I/H admission fixtures, mock developer session and caller-injected policy; checks request/project/subject/session/nonce binding and constrained expiry; and computes an offline SHA-256 correlation fingerprint. The second function invokes a caller-provided one-use store callback once and interprets `claimed` / `duplicate` / `uncertain` / throw strictly offline. Positive and negative results remain `synthetic:true`, `dispatchAllowed:false`, `realIdentityVerified:false`, and `durableStorageVerified:false`. The sole explicitly authorized negative-test repair changed line 175 in `tests/e4b3cJTrustedSession.test.ts` to use `NOW + 30_001`, ensuring an actually oversized fixture, without weakening any other assertion.

**Freeze boundary:** The J-stage module `lib/exploreGeminiTrustedAdmission.ts` and its **24-case test contract** in `tests/e4b3cJTrustedSession.test.ts` and `tests/e4b3cJOneUseAdmission.test.ts` are now **formally accepted and implementation scope-frozen by user decision**. All previously accepted C–I code and tests remain frozen. This acceptance commit updates **this document only**. No branch-protection rule, merge, tag, release or deployment is performed, and future changes to frozen implementation/tests require new, separate, narrowly scoped user approval.

**Explicit remaining limitations:** Caller-supplied fixtures are not cryptographically authenticated identities; fake policy clocks are not trusted production clocks; a synthetic digest is not authorization; a mock Set and injected callback do not show durable cross-process one-shot enforcement; no Google account/model/project entitlement or quota/billing status has been verified; and there is no production server-only credential, authenticated native provider receipt, real provider dispatch, approved route or trial deployment. **No actual Gemini API call or account/billing action is authorized.** Further stage K work requires a new scoped approval, and any future single potentially billable provider call requires separate express consent after provider/cost verification.

**Final disposition: E4-B3C-J OFFLINE GREEN USER-VERIFIED, FORMALLY ACCEPTED AND IMPLEMENTATION SCOPE-FROZEN. LIVE GEMINI TRIAL NOT AUTHORIZED.**
