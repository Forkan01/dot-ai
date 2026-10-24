# E4-B3C-T — Windows Read-Only Security Audit and Credential Boundary

**Date:** October 22, 2026  
**Status:** WINDOWS READ-ONLY PROBE USER-VERIFIED; E4-B3C-T OFFLINE IMPLEMENTATION ACCEPTED AND SCOPE-FROZEN ON 2026-10-24. NO KEY ACCESS OR LIVE GEMINI.  
**Branch:** `feature/e4b3c-t-windows-security-audit`  
**Accepted immutable parent:** E4-B3C-S `88546fabe748ccbca25cc5b2f61ff80c02b5a800`; last user-observed verified baseline: **3,015 passed, 2 skipped, 186 test files**, TypeScript, ESLint, Next.js production build and clean Git.

## 1. Scope and approved work

The user said **yes** to E4-B3C-T as an offline-first Windows security implementation, after the assistant specifically said **actual Gemini credential access and API requests would remain disabled**.

T adds exactly four new files and no edits to frozen C–S code:

1. `lib/exploreGeminiWindowsSecurityAudit.ts` — strict, read-only evidence assessor with typed redacted reporting and a *design-only* Windows Credential Manager boundary. No credential APIs or live provider access.
2. `scripts/dot-gemini-windows-security.mjs` — a command-line entrypoint supporting only `--status` and `--rehearsal`. On Windows, `--status` invokes built-in Windows PowerShell in `-NoProfile -NonInteractive` mode with a **fixed read-only script**, no caller-controlled arguments to the script and no execution-policy bypass. It reads only the process token SID and the ACL of a fixed home-folder ledger.
3. `tests/e4b3cTWindowsSecurityAudit.test.ts` — 17 tests of identity, ACL observation, malformed input, extra credential fields, false authorization claims, Windows CLI behavior and isolation from provider routes.
4. `docs/e4b3c-t-windows-security-audit.md` — this guide.

No dependency, app route, client UI, configuration, user login setting, ledger claim, Windows ACL, Credential Manager item, environment file, secret, billing project or deployment is changed. **No attempt file is reserved or deleted.**

## 2. Real read-only Windows diagnostics

Run:

```powershell
node scripts/dot-gemini-windows-security.mjs --status
```

The script *observes* the currently running Windows process security token via `[System.Security.Principal.WindowsIdentity]::GetCurrent()`, and reads the fixed path `%USERPROFILE%\.dot-ai-gemini-trial-ledger`. For an existing ordinary directory it uses Windows PowerShell `Get-Acl -LiteralPath` and the .NET FileSystemSecurity APIs to assess whether:

- The process token exposes a SID (reported **only as a boolean**, never the SID itself).
- The directory is present rather than missing or a file/reparse-point target.
- The DACL is readable and its owner SID matches the currently running process token SID.
- ACL inheritance is protected.
- An **allow** ACE grants write-related rights to any of three well-known broad Windows SIDs: Everyone, Authenticated Users or BUILTIN Users.

The script prints **one allowlisted JSON line**: `DOT_WINDOWS_SECURITY_AUDIT` followed by coarse status booleans and reason codes, never a path, account name, SID, ACL/SDDL, token, key or prompt. The raw PowerShell stderr/stdout is never forwarded when the probe fails; unexpected, timed-out or malformed probe output results in `T_WINDOWS_PROBE_UNAVAILABLE`.

**Important:** This audit is *diagnostic and advisory*, not a proven security enforcement or authentication mechanism. Access via other groups, privileges, owner rights, link races, DACL changes after inspection, reparse-point ancestors, domain policy, inherited permissions and effective access are not exhaustively checked. A token SID proves which token the process runs under; **it does not prove the operator has just re-authenticated** or completed Windows Hello. A matching owner and no observed broad write grants are not sufficient to assert a secure ACL.

All reports therefore set:

```json
{
  "windowsAclVerified": false,
  "freshOperatorChallengeVerified": false,
  "operatorAuthenticated": false,
  "googleProjectVerified": false,
  "billingVerified": false,
  "liveConsentVerified": false,
  "credentialProvider": "windows-credential-manager-design-only",
  "credentialLoaded": false,
  "keyReadAllowed": false,
  "globallyDurableOneUse": false,
  "providerRequests": 0,
  "dispatchAllowed": false
}
```

If the R/S home ledger was never initialized, expect `ledgerState:"not-initialized"` and reason `T_LEDGER_NOT_INITIALIZED`. **This is normal, and no initialization is needed for T.** The CLI neither creates nor repairs a directory. On non-Windows machines or if PowerShell is unavailable it fails closed with an offline `blocked` status; this does not warrant bypassing controls.

## 3. What is planned for genuinely protected credentials

The **proposed** provider is Windows Credential Manager, but there is **no implementation or retrieval of credentials in T**. A future separately authorized local host would need:

1. A trusted OS-mediated **fresh operator confirmation** (e.g., Windows Hello native user-verification mechanism) that cannot be forged by a boolean in input. Identifying the current process token is NOT such a challenge.
2. A fixed project-binding derived from a verified Google project identity; fixed verified ledger root, Windows NTFS access controls and a reviewed one-use threat model. No user-provided alternate directory, project digest, reset button, or retry after an uncertain send.
3. Protected secret *provisioning* by the operator outside GitHub/chat, an OS-controlled secret read restricted to the authorized local process, short lifetime in memory, no secret in CLI flags, logs, HTML, JSON responses, tests, environment or commit history.
4. Exact billing/quota/model availability verification under the real Google project and a user-confirmed maximum total spend. Output tokens alone do not guarantee a hard cost cap without server-enforced quota and billing controls.
5. A separate scoped user approval for enabling a real dispatch path and **one specific possibly billable request**, while retaining N's two locks until authorization and audit are complete.

Actual Credential Manager use, calling Windows Hello, changing NTFS ACLs, creating a permanent reservation, activating the N adapter, changing frozen code, reading API keys, or making a Gemini request **are not in T**.

## 4. Windows PowerShell verification

From the local DOT checkout, run:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-t-windows-security-audit
git status

node scripts/dot-gemini-windows-security.mjs --status
node scripts/dot-gemini-windows-security.mjs --rehearsal

npx vitest run tests/e4b3cTWindowsSecurityAudit.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

The CLI `--status` is **read-only**, displays redacted diagnostics, may take time to launch Windows PowerShell, and is safe to run before home ledger initialization. `--rehearsal` runs the fixed synthetic Vitest tests using the existing dependency. Do **not** pass a real Gemini key, account credential, project ID or prompt to either command.

**Expected, not yet user-observed:** T focused **17/17 passed**. Full Windows regression **3,032 passed, 2 POSIX-specific skipped**, **3,034 registered** in **187 test files**; TypeScript, ESLint and Next.js build clean, clean Git checkout. The Vite native configuration notice is informational.

If Windows PowerShell cannot run the fixed read-only probe, the CLI reports `blocked` without falling back to unreviewed tricks or claiming ACL verification. Report the **redacted status line**, not raw PowerShell errors, SIDs or folder ACL listings.

## 5. Release gate

| Gate | Current state |
| --- | --- |
| Actual Windows token observation (read-only) | Implemented, user verification pending |
| Actual Windows directory ACL snapshot (read-only) | Implemented, user verification pending |
| Status output sanitized, no private identifier | Implemented, tests pending |
| Username/token SID reauthentication via native OS challenge | Not implemented |
| Full Windows ACL trust validation, effective access and time-of-use protection | Not implemented |
| Windows Credential Manager provisioning/access | Design only, not implemented |
| Google project / model / pricing / billing verification | Not performed |
| Permanent R ledger record for a real attempt | Not reserved |
| Gemini credential access | Disabled |
| Live Gemini request / billing | **Disabled; none made** |

**Disposition (initial implementation): T read-only audit code committed; Windows live probe unavailable on first run, remediation and renewed verification required. C–S FROZEN; GEMINI DISPATCH LOCKED.**

Technical reference: Microsoft Learn, `Get-Acl` for Windows PowerShell 5.1, https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/get-acl?view=powershell-5.1.

## 6. Windows probe remediation after first user run (October 24, 2026)

The user successfully checked out T (an attempted `git switch --track` merely complained the branch already existed), and provided this Windows result:

```text
DOT_WINDOWS_SECURITY_AUDIT {"stage":"E4-B3C-T","status":"blocked","reason":"T_WINDOWS_PROBE_UNAVAILABLE", ... "providerRequests":0,"dispatchAllowed":false}
```

The T **17/17 focused tests passed**, all **187/187 test files passed**, with **3,032 tests passed and two Windows-skipped POSIX cases**. `npx tsc --noEmit`, `npm run lint`, `npm run build` (Next.js 16.3.5, 7/7 static pages) and final Git status were green. However, this run did **not** demonstrate actual Windows token and ACL inspection: its probe failed and correctly blocked all security-sensitive actions.

**Scoped T-only remediation committed after these results:**

- The fixed no-input, read-only multiline PowerShell body now passes to `powershell.exe` via the documented `-EncodedCommand` with UTF-16LE Base64, instead of passing the raw script in `-Command`. This avoids potential Windows native-argument quoting/newline failures, but the cause is **not yet proven**.
- Failures remain **redacted**, but now distinguish `T_WINDOWS_LAUNCH_OR_TIMEOUT`, `T_WINDOWS_TOKEN_OR_HOME_UNAVAILABLE`, `T_WINDOWS_READ_ONLY_PROBE_EXCEPTION`, `T_WINDOWS_POWERSHELL_NONZERO`, `T_WINDOWS_PROBE_OUTPUT_EMPTY`, `T_WINDOWS_PROBE_OUTPUT_TOO_LARGE`, and `T_WINDOWS_PROBE_OUTPUT_INVALID` from each other. Raw PowerShell stdout/stderr is never forwarded in failure cases; no username, SID, ACL body, key or project appears.
- One additional test statically guards the use of encoded static script and the allowlisted fault categories. The newly registered test increases expected Windows totals to **18 focused T tests**, and **3,033 passed + 2 skipped (3,035 registered)** across **187 test files**, assuming all checks pass.

**Local recheck, on the EXISTING T branch:**

```powershell
git pull --ff-only
node scripts/dot-gemini-windows-security.mjs --status
npx vitest run tests/e4b3cTWindowsSecurityAudit.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

Do **not** use `git switch --track` again on the existing local branch. If the status command is still `blocked`, share **only the sanitized `DOT_WINDOWS_SECURITY_AUDIT` JSON line**. Its `reason` will distinguish the next diagnostic step without exposing details. Do not paste full `Get-Acl`, a Windows SID or API key.

**Current acceptance decision: T IS NOT YET FULLY VERIFIED OR FROZEN.** Code/test regression was initially green; operational Windows read-only audit and this T-only correction still need a user recheck. This fix does not introduce real authentication, Credential Manager access, ledger writes, project verification or Gemini requests. The immutable C–S implementations remain untouched. Provider dispatch remains disabled and blocked.

Reference: Microsoft Learn, PowerShell 5.1 `about_PowerShell_exe` specifically documents `-EncodedCommand` using Base64-encoded UTF-16LE: https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_powershell_exe?view=powershell-5.1.


## 7. Root-cause fix for Windows PowerShell HOME — October 24, 2026

The user's second Windows PowerShell log (after the prior UTF-16LE `-EncodedCommand` adjustment) showed that the OS probe launched, but its internal PowerShell script failed:

```text
DOT_WINDOWS_SECURITY_AUDIT {"stage":"E4-B3C-T","status":"blocked","reason":"T_WINDOWS_READ_ONLY_PROBE_EXCEPTION", ... "credentialLoaded":false,"providerRequests":0,"dispatchAllowed":false}
```

The same log confirmed **18/18 focused tests**, **3,033 passed + 2 skipped** across **187/187 test files**, TypeScript, ESLint, production build (Next.js 16.3.5, static pages 7/7), and a clean branch. That green suite does **not** certify the operational PowerShell probe: it allowed fail-closed probe exceptions.

**Specific root cause found in T's own PowerShell string:** `$home = [Environment]::GetFolderPath('UserProfile')`. PowerShell variable names are case-insensitive: `$home` collides with the automatic, read-only `$HOME` variable. Assignment can raise `Cannot overwrite variable HOME because it is read-only or constant.` Under T's `$ErrorActionPreference = 'Stop'`, that is caught by the probe's `catch { exit 12 }` and sanitized into `T_WINDOWS_READ_ONLY_PROBE_EXCEPTION`.

**T-only correction:** use `$profileFolder` for the same read-only `GetFolderPath('UserProfile')` result, including its blank check and fixed ledger target construction. The emitted report schema, ACL checks, fixed command invocation, redaction, and fail-closed decisions are otherwise unchanged. Added one static regression test that extracts the checked-in read-only script and rejects a case-insensitive `$home =` assignment, bringing the planned focused T count to **19 tests**, full Windows suite to **3,034 passed + 2 skipped** (3,036 registered) across **187 test files** if no other failures arise.

**Run on the already checked-out T branch:**

```powershell
git pull --ff-only
node scripts/dot-gemini-windows-security.mjs --status
npx vitest run tests/e4b3cTWindowsSecurityAudit.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

For a still-uninitialized ledger, an expected **successful read-only observation** is `status:"observed-offline"`, `reason:"T_LEDGER_NOT_INITIALIZED"`, `osTokenSidObserved:true`, `ledgerState:"not-initialized"`, with **all** authorization, ACL verification, credential and network/dispatch flags remaining false. If the ledger was initialized independently, results could instead report an existing-folder ACL observation or a legitimate blocked condition. If the probe remains blocked, share only the sanitized `DOT_WINDOWS_SECURITY_AUDIT` line; it is inappropriate to claim runtime acceptance or ask for raw SIDs/ACLs/secrets.

**T STILL PENDING OPERATIONAL VERIFICATION AND FULL ACCEPTANCE.** The fix is limited to this new T script, T tests and T docs; all C–S frozen files remain unchanged. No actual Gemini request is authorized or made.

PowerShell reference: https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_automatic_variables?view=powershell-5.1.


## 8. Successful Windows observation, one full-suite timeout — October 24, 2026

After correcting the PowerShell automatic `$HOME` collision, the user's actual Windows command **successfully returned** `status:"observed-offline"`, `reason:"T_LEDGER_NOT_INITIALIZED"`, `osTokenSidObserved:true`, and all operator-authorization, key-access and provider-dispatch flags false. This confirms the **read-only token probe** works on the user's machine with a missing home ledger. **No actual folder DACL was audited**, because that directory is still uninitialized.

On the same commit, the user ran the focused T suite: **19 passed**. TypeScript, lint and Next.js build were green (7/7 static pages) and Git was clean. The full regression showed **3,033 passed, 1 failed, 2 skipped in 187 files**: the single failure was the *same* Windows CLI subprocess test, at Vitest's default 5,000 ms timeout when running with other test files. The test took about 6.88 seconds under load but ran successfully by itself. This is a test execution timeout, **not** a failed Windows security observation or provider safety failure.

**Scoped fix committed:** Only the existing T status CLI integration test gets a local **25,000 ms Vitest test timeout**; the underlying subprocess remains limited to **15,000 ms**, preserving a bounded failure. No Windows probe script, security gate, ledger, credentials, API route, live lock or frozen code changed. This adds no test cases; the expected full Windows count remains **3,034 passed and 2 skipped of 3,036 registered** across **187 files** if it now runs clean.

**Minimal user recheck on the existing T branch:**

```powershell
git pull --ff-only
npx vitest run
git status
```

The separately successful T focused test, TypeScript, ESLint and production build need not be repeated solely for this isolated test-timeout/documentation change. This timeout fix remains **UNVERIFIED ON THE USER'S WINDOWS MACHINE** and T remains **not frozen** until the full suite returns green and Git is clean.

**Scope reminder:** Observing a Windows token SID does not authenticate user presence. ACL protections were not verified (missing directory). Windows Credential Manager integration remains design-only, and Gemini provider dispatch is disabled.


## 9. Formal user verification and scoped acceptance — October 24, 2026

The user pulled the T-only test-timeout correction and provided a full Windows PowerShell regression log. **The previously failing status CLI subprocess test passed under concurrent full-suite load** (the test reported approximately 4.805 seconds). The user's final results:

| Verification | Observed |
| --- | --- |
| `git pull --ff-only` | Fast-forwarded T to `cb0271c6507d8f35ff57764134de40dbd80dcc10` |
| `npx vitest run` | **187/187 test files passed, 3,034 tests passed, 2 skipped** (3,036 registered); duration 59.63s |
| Previously flaky T Windows CLI test | **Passed** under full-suite concurrency |
| `git status` | On T branch, up to date with origin, working tree clean |

In the immediately preceding supplied Windows verification (same T implementation except the isolated test-timeout correction), the user had independently demonstrated `node scripts/dot-gemini-windows-security.mjs --status` returning `status:"observed-offline"`, `reason:"T_LEDGER_NOT_INITIALIZED"`, `osTokenSidObserved:true`, and `providerRequests:0` / `dispatchAllowed:false`; all 19 focused T tests passed, `npx tsc --noEmit`, `npm run lint` and Next.js production build passed. The final change affected **only** the dedicated test's Vitest timeout and documentation, so those previous check results remain the latest observed source/build validation.

**Scoped acceptance:** E4-B3C-T is **verified and accepted for its approved read-only Windows audit and credential-boundary design only**. The T source, CLI and tests are now implementation-scope-frozen; accepted C–S source and tests were not changed. This acceptance commit alters **only this T documentation file**. No live Google provider request, credential access, Windows ACL modification, OS login challenge, ledger creation, or attempt reservation is part of this stage.

**Limitations remain material:** The fixed home-ledger directory is **not initialized**, so the operator verified actual Windows process-token observation but **did not** verify an existing folder DACL. Even a successful future DACL snapshot would not guarantee effective access, tamper resistance, strong operator authentication, or global one-use authority. `windowsAclVerified:false`, `freshOperatorChallengeVerified:false`, `operatorAuthenticated:false`, `credentialLoaded:false` and `dispatchAllowed:false` are retained. Windows Credential Manager is a **future design only**. No real Gemini trial is authorized.

**Final accepted offline baseline: 3,034 passed + 2 Windows-specific skips, 187/187 test files, clean Git, functional read-only Windows token probe; E4-B3C-T ACCEPTED AND FROZEN FOR OFFLINE AUDIT SCOPE ONLY.**
