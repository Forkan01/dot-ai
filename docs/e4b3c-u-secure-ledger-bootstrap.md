# E4-B3C-U — Secure Windows Trial-Ledger Bootstrap

**Date:** October 24, 2026
**Status:** User-verified and accepted for OFFLINE/READ-ONLY scope on October 24, 2026; U implementation scope frozen. Optional native directory-creation path NOT runtime verified. No key access or provider dispatch.
**Branch:** feature/e4b3c-u-secure-ledger-bootstrap
**Accepted immutable parent:** E4-B3C-T acceptance b21f10ff16790db218b605556bd9e874e2bace43.
**Last observed baseline:** 3,034 passed, 2 POSIX-specific skipped, 187 files, TypeScript/lint/build green.

## Approval, purpose and boundaries

The user approved beginning the next milestone while leaving Gemini credentials and actual provider requests separately gated. T established that the Windows token can be observed, but the durable home ledger was not initialized. U adds a source-controlled **optional interactive Windows directory bootstrap** with its NTFS discretionary access controls set at directory creation, not a synthetic credential approval.

Four new files only, preserving all C–T accepted files:
- scripts/dot-gemini-u-secure-ledger.mjs — read-only status and explicit interactive initialization modes
- scripts/dot-gemini-u-secure-ledger.ps1 — fixed Windows PowerShell 5.1 ACL-at-create implementation
- tests/e4b3cUSecureLedgerBootstrap.test.ts — sixteen safety and CLI tests
- docs/e4b3c-u-secure-ledger-bootstrap.md — this guide

No real project ID or credential is required, loaded, printed or committed. No Next.js route, live adapter, billing or trial marker is changed or exercised. This GitHub commit does NOT run a Windows setup on the user's PC.

## Safe read-only command

~~~powershell
node scripts/dot-gemini-u-secure-ledger.mjs --status
~~~

This calls the frozen T read-only Windows token/ACL inspection. It emits one redacted DOT_U_SECURE_LEDGER JSON line. For an absent ledger expect status "read-only-observed", reason "T_LEDGER_NOT_INITIALIZED", ledgerState "not-initialized" and tokenSidObserved true. It does **not** create the missing directory. All credentials, consent, Windows Hello, true ACL verification and provider dispatch fields remain false. A blocked T audit remains blocked in U.

## Optional state-changing command — NOT part of initial verification

~~~powershell
node scripts/dot-gemini-u-secure-ledger.mjs --init-secure-ledger
~~~

Run **only after separately reviewing and deliberately choosing to create a persistent folder**. The program requires Windows, a real interactive terminal, a successful T token observation showing that the target is absent, and an exact typed confirmation ("CREATE DOT LEDGER"). This phrase confirms intent to create one local folder; it is **not** identity verification, Windows Hello or consent to spend money.

It creates only the fixed UserProfile home child folder named .dot-ai-gemini-trial-ledger. The PowerShell source checks the profile directory for a reparse point and refuses an existing ledger. It uses the .NET Framework overload Directory.CreateDirectory(path, DirectorySecurity), with inherited DACL rules disabled and allow entries for only the current process Windows SID, Local SYSTEM and BUILTIN Administrators, each FullControl. It verifies a constrained owner/DACL snapshot after creation. It never makes trial attempt markers, deletes or resets a ledger, retrieves a key or contacts Google. Failed postconditions are **not** automatically rolled back or bypassed.

**Important limitation:** The create path is coded but **not yet run on the user's Windows machine**. ACE canonicalization, local policy, NTFS effective access, possible ancestor races and administrator/owner privileges might produce a blocked result. A protected folder snapshot does not prove security against the same logged-in user, privilege escalation or attackers controlling the local project. Every status retains windowsAclVerified:false and operatorAuthenticated:false. Do not use --init just to make tests pass.

## What remains for a real Gemini call

1. **Project and cost:** Independently confirm the exact Google AI Studio project, service-account authorization key type, model and quota, billing tier, spend limits and chosen request. The latest Google documentation describes new AI Studio keys as authorization keys, and warns that project spend caps can be exceeded because of accounting delay.
2. **Fresh operator verification:** A real Windows Hello native desktop application must use UserConsentVerifierInterop with an HWND, not infer identity from a current-process SID or typed phrase.
3. **Protected secret handling:** A separately reviewed local host must provision and retrieve a project-restricted key using an OS-backed credential provider such as Windows Credential Manager. U does not access or query that store.
4. **Reviewed provider contract:** Recheck currently supported Gemini REST/SDK model, endpoint and request/response format. Older N synthetic tests are not proof that a live request will be accepted.
5. **Per-request authorization:** Before a possible paid send, separately approve one small exact request and bounded cost, consume an actual nonrefundable attempt marker, and retain no-retry behavior. Local ACL snapshots alone do not provide tamperproof, project-global uniqueness.

## First verification on Windows — NO directory creation

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-u-secure-ledger-bootstrap
git status
node scripts/dot-gemini-u-secure-ledger.mjs --status
npx vitest run tests/e4b3cUSecureLedgerBootstrap.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected (not yet observed):** 16 focused U tests passing; 3,050 passing plus 2 POSIX-only tests skipped across 188 files, 3,052 tests registered; TypeScript, lint and build green; clean Git.

The U test suite invokes only the read-only status mode; it specifically verifies that the state-changing command cannot run non-interactively in tests. Its status integration test has a bounded 40-second timeout for Windows PowerShell startup. Do not execute the optional interactive initialization as part of first verification.

If all tests pass, source and read-only behavior may be marked verified. The native state-changing path remains separately unproven until an explicitly chosen operator run and a safe review of its redacted result. U must not be treated as a completed Windows Hello/Credential Manager integration.

## Security disposition

**U scope: optional keyless Windows ledger bootstrap, offline. REAL WINDOWS AUTHENTICATION, CREDENTIAL ACCESS AND GEMINI DISPATCH REMAIN DISABLED.**

Official sources:
- Microsoft .NET Framework secure ACL-at-create overload: https://learn.microsoft.com/en-us/dotnet/api/system.io.directory.createdirectory?view=netframework-4.8.1
- Microsoft desktop Windows Hello interop: https://learn.microsoft.com/en-us/uwp/api/windows.security.credentials.ui.userconsentverifier
- Microsoft Windows credential-handling guidance: https://learn.microsoft.com/en-us/windows/win32/secbp/handling-passwords
- Google Gemini API keys: https://ai.google.dev/gemini-api/docs/api-key
- Google billing and spend caps: https://ai.google.dev/gemini-api/docs/billing


## 6. Windows verification and scoped acceptance — October 24, 2026

The user supplied the full Windows PowerShell transcript for branch feature/e4b3c-u-secure-ledger-bootstrap at implementation commit ecad7c2a9cd325fa601c96fa2fb474f632266dab.

| Check | User-observed result |
| --- | --- |
| Branch checkout | Tracked correct U branch, origin synchronized, clean tree |
| Read-only CLI status | "read-only-observed", "T_LEDGER_NOT_INITIALIZED", tokenSidObserved:true, providerRequests:0 and dispatchAllowed:false |
| Focused U tests | 16/16 passed |
| npx tsc --noEmit | Passed with no TypeScript diagnostics |
| npm run lint | Passed with no ESLint diagnostics |
| npx vitest run | 188/188 test files passed, 3,050 tests passed and two POSIX-only cases skipped (3,052 total) |
| npm run build | Next.js 16.3.5 production build passed; 7/7 static pages generated |
| Final git status | Correct U branch up to date with origin; working tree clean |

The recurring Vite configLoader native warning is informational and did not fail Vitest. All validations were performed on the user's PC; no local source or Windows state has been changed by this documentation-only acceptance record.

**Acceptance decision:** E4-B3C-U's implemented source, CLI read-only status, noninteractive refusal controls and automated regression suite are **accepted and implementation-scope-frozen**. The optional **interactive state-changing --init-secure-ledger workflow is not runtime-accepted** because the user did **not** run it. The current home ledger remains not initialized, so neither its on-disk ownership nor its DACL was actually examined. A future explicit decision and safe, redacted result review are required before claiming the native create path works on Windows. Do not run setup solely to satisfy acceptance tests.

This acceptance commit updates this U documentation file only. All C–T frozen source and tests remain unchanged. Windows Hello fresh operator identity, actual Credential Manager provisioning/read, Google project/billing verification, global one-use authorization, and real Gemini request dispatch are **still absent or locked**, not automatically authorized by this milestone.

**Final accepted offline baseline:** 3,050 passed, 2 POSIX-only skipped, 188 test files, clean Git. **NO key retrieved, NO project contacted, NO trial request sent, NO ledger directory created by U validation.**
