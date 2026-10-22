# E4-B3C-O — Local Trial Preparation, One-Use State and Deferred Secret Boundary

**Date:** 2026-10-22  
**Status:** E4-B3C-O OFFLINE GREEN USER-VERIFIED, ACCEPTED AND IMPLEMENTATION SCOPE-FROZEN ON 2026-10-22; LIVE GEMINI DISPATCH AND REAL CREDENTIAL ACCESS LOCKED.  
**Branch:** `feature/e4b3c-o-local-preflight-one-use`  
**Accepted parent:** E4-B3C-N locked adapter formal acceptance commit `036478b0ecf82237f5a9dae2af85b82c7d4976be`. The user verified **2,954/2,954 passing tests in 181 files**, TypeScript, ESLint, build, and clean Git before that documentation-only acceptance commit.

## 1. Explicit scope and consent

The user explicitly answered **"yes"** to preparing the next **security-sensitive** local-development stage: developer authorization checks, one-use protection, and a safe API-key handling boundary, **without making a real Gemini call**.

Exactly **four new paths** in this isolated branch:

1. `lib/exploreGeminiLocalTrialSafeguards.ts`: OS-user label consistency review, offline intent checks, exclusive-file one-use reservation and deferred credential boundary.
2. `tests/e4b3cOLocalPreparation.test.ts`: **10 tests**, including forged intent, malformed N preview, fake consent, key-access getter and no network.
3. `tests/e4b3cOLocalOneUse.test.ts`: **10 tests**, using newly created temporary OS directories for reservations, replay, collision and partial-record failure.
4. `docs/e4b3c-o-local-preflight-one-use.md`: this specification, safety cautions and Windows instructions.

No frozen C–N module or test, existing Next.js route/UI, package dependency, config, private website, Git main branch, secrets or provider account is touched. We do **not** call `attemptRestrictedGeminiSingleTrial`, read environment secrets, or make an HTTP request. The frozen N adapter remains double-locked with `LIVE_DISPATCH_ARMED = false` and an independently false authorization verifier.

## 2. What O actually verifies

### A. Local OS-account consistency (not secure user authentication)

`reviewGeminiLocalTrialPreparationOffline(input)` accepts the existing N-stage **offline synthetic preview**, plus an exact project SHA-256 identifier, an operator's expected local operating-system username, bounded fake intent clock (maximum 10 minutes), `maxRequests:1`, `acknowledgement:"offline-preparation-only"` and `credentialPolicy:"do-not-load"`.

The module reads **only** the current local OS account label from Node `userInfo().username` and requires it to match the supplied expected label. It validates all fields and returns either `blocked` or `local-intent-reviewed-offline`.

**This does not establish a trusted or cryptographic developer identity.** The caller provides the expected account name and synthetic preview and can forge them; local OS user-label checks are not equivalent to hardware-backed attestation, authenticated login, a protected server permission or real Google project rights. Accordingly, positive results **always** keep `realDeveloperAuthenticated:false`, `liveConsentVerified:false`, `credentialLoaded:false`, and `dispatchAllowed:false`.

For actual dispatch later, a **new genuinely trusted local-operator confirmation/identity mechanism** must be designed and externally reviewed; this source code does not implement such authorization, and no caller-supplied boolean may replace it.

### B. One-use same-machine offline file claim (not global durable identity)

`reserveGeminiLocalTrialOnceOffline(review, stateDirectory)` consumes only a strictly checked **positive offline** O preparation record, never a live permission. It requires an **existing absolute directory** controlled by the developer. It rejects non-directories, directory symlinks, mismatched canonical paths and (on POSIX) world/group-accessible directories. On Windows, NTFS ACL checks are **not** implemented, so users must ensure directory privacy separately.

For one project binding digest, it chooses the stable file name `<project SHA-256>.trial-reserved` and calls the platform file system's **exclusive create** `O_CREAT | O_EXCL` with `O_NOFOLLOW` where available, asking for owner-read/write file permissions. It writes an **offline-only, secret-free** record and syncs the file contents. A second invocation with the same project digest gets a blocked duplicate. An existing partial or corrupt record also blocks and is **never automatically cleared, rewritten or refunded**. On an indeterminate write or thrown exception, return `blocked`, not permission to retry.

This mechanism exercises same-machine, same-directory file collision behavior for local development. **It does not prove durable project-wide guarantees across machines, network filesystems, compromised OS processes, Windows ACLs, directory replacement, hard power-loss durability or hostile local file deletion.** A caller may select a different directory or reset it, so it cannot enforce a global one-attempt budget. Directory fsync is not performed; crashes can have ambiguous outcomes. It is **not** an adequate final one-shot control for any real/cost-bearing provider request.

Positive results report `localReservationRecorded:true`, but **always** `realDeveloperAuthenticated:false`, `durableGlobalClaimVerified:false`, `credentialLoaded:false` and `dispatchAllowed:false`.

**Important:** O tests operate only within disposable temporary directories created for those tests. Do **not** attempt a reservation against a real provider project or create an actual long-lived state store during this offline milestone; offline reservation records are purely rehearsal data.

### C. Secret handling is deferred and inaccessible

`describeGeminiCredentialBoundaryOffline()` returns exactly:
- `credentialSource:"external-local-host-pending"`
- `credentialLoaded:false`
- `keyReadAllowed:false`
- `dispatchAllowed:false`

No key loader, environment variable lookup, OS credential-manager access, secret text input, key persistence, refresh, provider request or browser/client exposure is implemented. This is the **secure boundary/interface definition**, *not* finished credential access. A future explicit authorization must specify the secret source, trusted local host, one-use identity authority, ephemeral key lease, redaction and verified project permissions before secrets may be accessed.

## 3. Verification commands (Windows PowerShell)

From the local DOT checkout:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-o-local-preflight-one-use
git status

npx vitest run tests/e4b3cOLocalPreparation.test.ts tests/e4b3cOLocalOneUse.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

For an already checked-out O branch, use `git switch feature/e4b3c-o-local-preflight-one-use` followed by `git pull --ff-only`.

**Expected but not yet verified:** **20/20 O tests**, **2,974/2,974** full regression tests across **183/183 files**, TypeScript, lint, Next.js build and clean synchronized Git. Local Vitest file tests write only to system temporary directories and delete them afterward. No real Gemini API key is required, and do not configure one for these tests.

If any gate fails, correct new O-stage files only. Do not silently weaken C–N security gates or arm provider dispatch. Record actual user-run results before formal freeze.

## 4. Future sensitive step — expressly separate approval

This stage does NOT authorize making a request, handling a real API key, enabling a credential store, changing Google's account/billing settings, changing frozen N, merging or deploying. A later live call must additionally have:
- real trusted developer consent and OS access control (not a caller-supplied mock identity);
- durable, atomic project-wide one-use enforcement that cannot be bypassed by choosing a new local folder or restarting;
- verified real project/model entitlement, exact provider protocol, quotas, cost limits and current pricing;
- credential acquisition from an approved protected source, used only server-side/in-memory, never logged or committed;
- one strictly bounded prompt/response, no tool use/storage, no redirects/retries, and robust accounting for uncertain sent requests;
- a clear **new** explicit user authorization for the concrete potentially billable action.

**Final current disposition: E4-B3C-O OFFLINE LOCAL SECURITY PREPARATION STAGED; USER-RUN GREEN VERIFICATION PENDING. REAL GEMINI DISPATCH UNAUTHORIZED AND HARD-LOCKED.**

## 5. User-observed O GREEN verification and formal scope freeze — October 22, 2026

The user supplied the full Windows PowerShell transcript from `feature/e4b3c-o-local-preflight-one-use` after successful `git fetch origin` and `git switch --track origin/feature/e4b3c-o-local-preflight-one-use`. Every requested local verification gate passed.

| Verification | User-observed outcome |
| --- | --- |
| Focused `npx vitest run tests/e4b3cOLocalPreparation.test.ts tests/e4b3cOLocalOneUse.test.ts` | **20/20 passed** across **2/2 files** (10 preparation and 10 reservation cases) |
| `npx tsc --noEmit` | Passed without diagnostics |
| `npm run lint` | Passed without reported ESLint errors |
| Full `npx vitest run` | **2,974/2,974 passed** across **183/183 test files**, 56.14 seconds |
| `npm run build` | Passed on Next.js 16.3.5, **7/7 static pages generated** |
| Final `git status` | Clean, synchronized branch, prior to this documentation-only acceptance commit |

The existing Vite native config-loader ESM/CommonJS notice is informational, not a test/build failure. No real API key, provider traffic, billing action or account/project authorization was exercised.

**Acceptance under scope-specific stage approval and standing routine-documentation approval:** E4-B3C-O's local preparation behavior, `lib/exploreGeminiLocalTrialSafeguards.ts`, `tests/e4b3cOLocalPreparation.test.ts`, and `tests/e4b3cOLocalOneUse.test.ts` are **formally accepted and implementation/test scope-frozen**. The prior accepted C–N modules and tests remain frozen and unchanged. This acceptance commit updates **only this documentation file**, not the source or tests.

**Limits remain binding:** OS account-label comparison is not secure user authentication. An exclusive local file reservation is not a project-global durable one-use claim or a credential/billing authorization; on Windows, NTFS ACL verification, cross-host locking, restart/power-loss and directory-tamper guarantees remain unproven. No key source or actual key loader was implemented. All O outputs retain `dispatchAllowed:false`, `realDeveloperAuthenticated:false`, `credentialLoaded:false` and no live-consent authority. The N adapter's two live dispatch locks remain unchanged and false. The O tests demonstrate synthetic/local behavior and cannot be interpreted as real Gemini availability, provider usage or a billable action.

**Next boundary:** Progress toward a real one-call Gemini trial requires separately scoped explicit approval for real credential handling and execution, trusted host authorization, effective one-use protection, confirmed project/model entitlement, cost ceiling, and provider-response semantics. Do not silently activate N or modify accepted frozen source/tests; continue non-sensitive planning/specification separately if useful.

**Final disposition: E4-B3C-O OFFLINE GREEN USER-VERIFIED, ACCEPTED AND SCOPE-FROZEN; LIVE GEMINI ACCESS UNAUTHORIZED.**
