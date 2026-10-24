# E4-B3C-V — Independent Windows NTFS Ledger ACL Verification

**Date:** October 24, 2026
**Status:** Accepted and implementation-scope frozen for READ-ONLY verification on October 24, 2026; on-disk ledger ACL remains untested because no directory exists; no credentials or live Gemini.
**Branch:** feature/e4b3c-v-ledger-acl-verification
**Immutable base:** accepted E4-B3C-U documentation commit ecc39657a8dbf4769e3d2cf609f8f5d5101d5976.
**Previously accepted baseline:** 3,050 passing, 2 POSIX-only skipped, 188 test files, TypeScript/ESLint/build green, clean git.

## User authorization and exact scope

The user explicitly approved starting E4-B3C-V, beginning with **secure local ledger verification**, while actual Gemini key access, live provider calls and billing remain separately unauthorized.

Unlike U's *optional but still unverified* state-changing secure directory creation, V is **strictly read-only**. It independently examines the fixed Windows home-ledger root after a user-initiated U setup. It does not run U's --init-secure-ledger, prompt for a key, use Windows Hello, authenticate an operator, make a ledger attempt marker, or make any provider request.

Exactly five new files, no modifications to frozen C–U sources:

1. scripts/dot-gemini-v-ledger-audit.ps1: fixed read-only native Windows PowerShell 5.1 audit.
2. lib/exploreGeminiVLedgerAssessment.mjs: independent defensive schema validator and deny-by-default evidence assessment.
3. scripts/dot-gemini-v-ledger-audit.mjs: Node command-line --status only, encoding fixed native script as UTF-16LE, sanitizing all subprocess diagnostics.
4. tests/e4b3cVLedgerAudit.test.mjs: 21 tests for policy mismatches, secret-field injection, no user-controlled side effects, read-only Windows CLI, and frozen route isolation.
5. docs/e4b3c-v-ledger-acl-verification.md: this runbook.

## What V independently checks

The native audit fixes the exact home ledger target (.dot-ai-gemini-trial-ledger inside Windows UserProfile; never supplied as a CLI argument). It uses WindowsIdentity.GetCurrent and Get-Acl to observe:

- The profile and ledger are ordinary directories, not immediate reparse points.
- The volume is reported as NTFS (using .NET DriveInfo).
- The ledger folder owner SID matches the current process token SID.
- The DACL has inheritance disabled.
- Exactly three expected full-control allow ACEs appear for the current token SID, LOCAL SYSTEM and BUILTIN Administrators, with the expected inheritance and propagation flags.
- No broad "Everyone", "Authenticated Users", or "BUILTIN Users" allow entry appears.

If a check fails, the report says "blocked" and a **redacted reason code**, not actual SIDs, paths, ACL details or exception messages. Missing home ledger is not a security failure, but remains "not-initialized".

All outputs, even if the policy snapshot matches, set:
- windowsAclFullyVerified: false
- operatorAuthenticated: false
- freshOperatorChallengeVerified: false
- credentialStoreConfigured: false
- credentialLoaded: false
- credentialReadAllowed: false
- googleProjectVerified: false
- billingVerified: false
- consentForSpecificRequestVerified: false
- globallyDurableOneUse: false
- providerRequests: 0
- dispatchAllowed: false

**Threat model limitation:** An ACL snapshot is not proof of effective Windows access, time-of-check/time-of-use resistance, stronger OS user presence, administrator compromise, tamper-proof global claim or cross-device billing limits. Even an exact observed allowlist cannot make a Gemini credential safe to read or a request permissible.

## Stage V verification (safe, no initialization)

From the DOT checkout (already on U):

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-v-ledger-acl-verification
git status

node scripts/dot-gemini-v-ledger-audit.mjs --status
npx vitest run tests/e4b3cVLedgerAudit.test.mjs
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

Expected from the prior U result is a redacted DOT_V_LEDGER_AUDIT JSON line with status "not-initialized", reason "V_LEDGER_NOT_INITIALIZED", and dispatchAllowed:false. This is **correct before persistent directory creation**.

If everything passes, the expected (but NOT yet user-verified) Windows full suite totals are **3,071 passing, 2 skipped (3,073 registered), 189 test files**, with **21/21** focused V tests, clean TypeScript, lint, build, and Git.

The U source and V read-only audit are not called with any secret or live Gemini project. **Do not run any --init command to make unit tests pass.**

## Separate explicit persistent directory initialization (OPTIONAL, not automatic)

After the read-only V checks pass, and only if the user chooses to move forward with real on-disk verification, they may separately run:

~~~powershell
node scripts/dot-gemini-u-secure-ledger.mjs --init-secure-ledger
~~~

This is U's previously authored interactive and **state-changing** initializer, not V's read-only command. It requires a terminal and a typed CREATE DOT LEDGER confirmation. It attempts to create a permanent folder and may leave it in place even if post-creation checks fail. **Its real native create path has never yet been proven on this Windows device. Do not repeat it, delete the resulting directory or reset permissions after an uncertain failure.** No attempt-spent marker should be created by this command, and it does not read keys or send network requests.

Once a user has deliberately initialized the ledger, V can re-check the resulting ACL **without changing it**:

~~~powershell
node scripts/dot-gemini-v-ledger-audit.mjs --status
~~~

The *ideal* output would be status "policy-snapshot-matched" with reason "V_READ_ONLY_SNAPSHOT_NOT_AUTHORIZATION". A different blocked status must not be bypassed with ad hoc ACL edits; review the redacted reason instead.

**Do not mistake a green test suite for proof of the optional U initialization path.** On-disk ACL verification is pending until the user separately elects that action and actually observes a matched snapshot.

## Next step toward a real Gemini request, not part of V

Once the separate directory setup and read-only ACL snapshot are reviewed, prioritize the protected Windows Credential Manager provisioning path and official confirmation of the precise project/key type/model/billing envelope. Fresh OS user-verification and exact approval for one potentially billable request must remain independent gates. The Gemini transport adapter stays locked.

**Final V disposition at implementation time: READ-ONLY WINDOWS ACL VERIFIER ADDED; NO ON-DISK ROOT INITIALIZED BY THIS STAGE; NO CREDENTIAL ACCESS OR LIVE PROVIDER DISPATCH.**


## Windows verification and scoped acceptance — October 24, 2026

The user supplied a Windows PowerShell verification log for feature/e4b3c-v-ledger-acl-verification at c123ed7d7eefaf520815af2dabc44aeffebeb7bf. Observed:

| Verification | User-observed result |
| --- | --- |
| git fetch, checkout and status | Tracked correct V branch; clean and in sync |
| Real read-only CLI audit | DOT_V_LEDGER_AUDIT: status "not-initialized", reason "V_LEDGER_NOT_INITIALIZED", tokenSidObserved:true, windowsAclFullyVerified:false, providerRequests:0, dispatchAllowed:false |
| V focused test suite | 21/21 passed |
| npx tsc --noEmit | Passed without compiler diagnostics |
| npm run lint | Passed without ESLint diagnostics |
| Full npx vitest run | **189/189 test files passed; 3,071 tests passed + 2 POSIX-only skipped (3,073 registered)** |
| npm run build | Next.js 16.3.5 successful; 7/7 static pages generated |
| Final git status | Branch clean, matching origin |

The Vite native config-loader notice was informational and did not block tests. The audit showed the current process SID is observable, but the permanent home ledger was **not initialized**. Thus the real on-disk DACL, NTFS volume format for that folder, ownership and exact ACE allowlist were **not observed**; passing synthetic ACL-policy tests is not proof they match actual Windows storage.

**Scoped acceptance:** Accept and freeze the V source/implementation, native **read-only missing-ledger** status path, redacted evidence interpretation and 21 safety checks. This is not runtime acceptance of U's optional interactive directory-creation path, and not verification of on-disk ACL correctness or effective access. This record updates only V documentation, preserving all frozen C–U files and the accepted V implementation.

Remaining required, separate actions: a user-chosen persistent ledger initialization under U with review of its redacted result; a follow-on V audit observing the created directory; actual Windows operator verification; protected local credential provisioning/read; independent real Google project/billing/model verification; and explicit separate consent for one possibly billable request. No step here creates a folder, writes an attempt-spent marker, reads credentials, or calls Gemini.

**Accepted offline baseline: 3,071 passed, 2 skipped, 189 test files; clean Git. Read-only V accepted and frozen; actual ledger initialization/ACL proof, operator authentication, Credential Manager and live Gemini still outstanding.**
