# E4-B3C-S — Offline-First Private Gemini Host Preflight (NO LIVE DISPATCH)

**Date:** 2026-10-22  
**Status:** USER-VERIFIED, ACCEPTED AND IMPLEMENTATION SCOPE-FROZEN (OFFLINE HOST ONLY) ON 2026-10-22; REAL AUTHENTICATION, CREDENTIALS AND GEMINI DISPATCH DISABLED.  
**Branch:** `feature/e4b3c-s-private-host-offline`  
**Accepted immutable parent:** E4-B3C-R acceptance `eb1abd8ff63f22742368b27a49e08197a51f350a`. Last user-confirmed baseline: **3,001 passing tests, 2 platform skips, 185 test files**, TypeScript, ESLint, production Next.js build and clean Git.

## 1. Scope approved

The user explicitly approved implementing **E4-B3C-S as an offline-first private host, without accessing real credentials or executing Gemini requests**.

Exactly four new paths are added in this isolated S branch:

1. `lib/exploreGeminiPrivateHostPreflight.ts`: composes the previously accepted N request preview, O operator-label review and R **read-only** persistent ledger inspection. No claim is reserved, state written, key accessed or HTTP request made. Synthetic project digest and synthetic test identity are never confused with trusted authority.
2. `scripts/dot-gemini-private-host.mjs`: private, command-line-only offline host entrypoint with exactly two modes, `--status` and `--rehearsal`. No listener, inbound port, browser hook, key argument, project argument or live mode.
3. `tests/e4b3cSPrivateHost.test.ts`: 14 tests for expected offline outcomes, tampered request, local label mismatch, consumed ledger state, credential-field injection, zero network and route isolation.
4. `docs/e4b3c-s-private-host-offline.md`: this usage/security and acceptance checklist.

No change to any frozen C–R source/tests/docs, Next.js UI or routes, package or TypeScript configuration, secrets, production ledger, DNS/website, project billing, Google account or deployments. This S branch does not merge to `main`.

## 2. Actual runnable host behaviors

### Read-only status command

```powershell
node scripts/dot-gemini-private-host.mjs --status
```

Prints a strictly allowlisted `DOT_PRIVATE_HOST_OFFLINE` JSON line with the real local **home-folder ledger directory presence/safety** and explicit blockers:

- `status: "live-blocked"`
- `ledgerDirectoryState`: `not-initialized`, `present-unverified`, `unsafe-blocked`, or `unavailable-blocked`
- `requestReviewCapability: "offline-only"`
- `osAccountAuthenticated:false` and `windowsAclVerified:false`
- `actualProjectVerified:false`, `actualBillingVerified:false`, `consentForOneRequestVerified:false`
- `credentialLoaded:false`, `keyReadAllowed:false`, `globalOneUseVerified:false`
- `networkRequests:0`, `dispatchAllowed:false`

The command does **not** initialize a ledger, create a permanent reservation, accept a real project binding, read an API key, inspect a Google account or ask for personal data. Since R previously reported `not-initialized` on the user's Windows PC, S may also report `not-initialized`; this is **not a failure of the offline stage**. No ledger initialization is required to run S tests.

### Synthetic rehearsal command

```powershell
node scripts/dot-gemini-private-host.mjs --rehearsal
```

Launches the **fixed S-stage Vitest file** using the existing installed local dependency. It runs only synthetic request data in disposable test directories, including:

1. Frozen N validates strict Interactions request bytes/model/caps and returns a redacted non-dispatching preview.
2. Frozen O checks local OS **account-label consistency** and `credentialPolicy:"do-not-load"`; this is **not strong operator authentication**.
3. Frozen R `inspectGeminiLocalAttemptOffline` sees whether a test-only project-binding digest is locally available/spent without consuming it. A separate test seeds a **disposable** marker to verify spent denial; that is test-only and never touches a real project.
4. The composite report shows request locally reviewed, local ledger state and immutable security blockers. No positive report can authorize a send.

Running this test suite does not alter the home ledger, but uses temp directories that are deleted in test cleanup. The CLI accepts **no** real API key, project ID, prompt, cost value, user-controlled state path, network flag or hidden live mode.

## 3. Trust boundary: what remains missing

**A runnable offline host scaffold is not yet an authenticated or real-call-capable trusted host.**

- The S library accepts a caller-supplied **synthetic** project digest, file path and operating-system account label only for offline test composition. A real security boundary must pin actual Google project identity and the ledger location within trusted host configuration, never caller JSON. Neither O username comparison nor S status reporting is real authentication.
- The S CLI deliberately does not load a key, call the provider or reserve persistent attempts. No S result can enable N's existing two compile-time and authorization locks. R persistence remains ordinary same-machine filesystem behavior; no project-global protection, Windows NTFS ACL verification, OS challenge, TPM/Windows Hello verification, crash-safe recovery or cloud-project rights have been established.
- The process has no socket or public route. A user who can execute arbitrary source code while in control of an existing project key is outside this offline host's threat model.
- The operator's Google project, model entitlement, quota, billing tier, acceptable charge ceiling and exact approved lesson prompt have **not** been checked. Any live call can potentially incur charges.
- **No actual credential source is selected or approved.** We neither query Windows Credential Manager, read `.env`, inherit a secret environment variable, nor accept keys in CLI arguments or chat.
- Only after a new, specifically scoped authorization could the next stage design genuine user authentication (e.g., a native OS-mediated trusted operator challenge), verified NTFS access controls for the one fixed ledger, protected credential acquisition and live request review. Do not add fake `trusted:true` flags or claim production security from a username.
- The initial live provider request, any spending and unlocking/replacing frozen N dispatch locks still require separate explicit user permission for that concrete action.

## 4. Verification on Windows

From the DOT checkout:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-s-private-host-offline
git status
node scripts/dot-gemini-private-host.mjs --status
node scripts/dot-gemini-private-host.mjs --rehearsal
npx vitest run tests/e4b3cSPrivateHost.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Expected, not yet user-observed:** 14/14 focused S tests; **3,015 passing, 2 POSIX skips, 3,017 registered in 186 test files**; clean TypeScript, lint and Next.js build; Git clean. The existing Vite native loader notice is nonblocking. If any check fails, correct only new S files, do not silently modify previously accepted C–R.

## 5. Release gate

| Requirement | Now |
| --- | --- |
| Executable local CLI host preflight | **Implemented offline** |
| Existing N/O/R checks composed in one read-only workflow | **Implemented offline** |
| Local persisted attempt ledger support in R | **Accepted earlier** |
| No API key access, network request, billing or deployment in S | **Enforced by interface/CLI design and tests pending** |
| Verified Windows NTFS ACL / securely pinned local state | **Not implemented** |
| Real OS-authenticated operator approval | **Not implemented** |
| Google project/model entitlement and cost cap verified | **Not verified** |
| Protected real credential interface | **Not implemented or authorized** |
| Final concrete one-call user permission | **Not given** |
| Actual Gemini request sent | **NO** |

**Disposition: E4-B3C-S USER-VERIFIED, OFFLINE GREEN AND IMPLEMENTATION-SCOPE-FROZEN; LIVE GEMINI ACCESS UNAUTHORIZED.**


## 6. User verification and formal acceptance — October 22, 2026

The user supplied a complete Windows PowerShell terminal transcript after checking out `feature/e4b3c-s-private-host-offline` with a clean, origin-synchronized working tree.

| Verification | User-observed result |
| --- | --- |
| `node scripts/dot-gemini-private-host.mjs --status` | `DOT_PRIVATE_HOST_OFFLINE`: `status:"live-blocked"`, `ledgerDirectoryState:"not-initialized"`, `networkRequests:0`, all real authorization/credential/project/billing flags false |
| `node scripts/dot-gemini-private-host.mjs --rehearsal` | **14/14 S tests passed** against synthetic inputs |
| Dedicated `npx vitest run tests/e4b3cSPrivateHost.test.ts` | **14/14 S tests passed** |
| `npx tsc --noEmit` | Passed, no diagnostics |
| `npm run lint` | Passed, no errors or warnings |
| Full `npx vitest run` | **3,015 passed, 2 skipped** out of 3,017 registered tests; **186/186 test files passed**, duration 56.61s |
| `npm run build` | Next.js 16.3.5 compiled, finished TypeScript and generated **7/7 static pages** |
| Final `git status` | Up to date with origin, working tree clean prior to this documentation-only acceptance commit |

The two skipped cases are accepted R-stage POSIX-specific tests and do not apply to the user's Windows environment. The Vite native config-loader ESM/CommonJS notice is informational rather than a test, lint or build failure.

**Acceptance and freeze:** Under the user's scoped approval for an offline-only S host and standing approval for routine acceptance documentation, the S host preflight module, local status/rehearsal CLI and 14 safety tests are **formally accepted and implementation-scope-frozen**. This acceptance commit modifies **only the S documentation**; accepted C–R source and tests remain unmodified. The user-observed test/build results apply to the exact implementation preceding this documentation-only commit.

**Retained security limits:** An S offline preflight success means *only* that a synthetic request, OS account label and read-only local ledger inspection were consistent. It is not real authenticated operator consent, real Windows NTFS ACL verification, project entitlement, billing authority, a protected credential source, globally durable one-use enforcement, or permission to invoke Google. The home ledger reported **not initialized**; S does not create or consume a real marker. N's independent transport locks remain false. No Gemini key was accessed; no provider request was made and no billing was incurred by S. A new, specific user authorization is still mandatory before credential handling, live transport code activation, and the exact potentially billable request.

**Final accepted baseline: 3,015 passed, 2 skipped, 186 test files; E4-B3C-S OFFLINE GREEN, LIVE PROVIDER ACCESS LOCKED.**
