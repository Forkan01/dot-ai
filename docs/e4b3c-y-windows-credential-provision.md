# E4-B3C-Y — Native Windows Credential Manager Provisioning (No Gemini Calls)

**Date:** October 24, 2026
**Status:** Accepted offline code; additionally, on October 24, 2026 the user separately ran the optional interactive native Windows CredWrite operation and received reported-success. Actual secret retrieval/authenticity still unverified; no key read by app and no Gemini request. Source frozen.
**Branch:** feature/e4b3c-y-windows-credential-provision
**Accepted immutable parent:** E4-B3C-X scoped acceptance a7cb8e3f3a1303270787b97c51eca7b2c7f9dc90.
**Last user-verified test baseline:** 3,108 passed, 2 POSIX-only skipped, 191 test files, TypeScript/lint/build green and clean Git.

## Why Y exists

The user has created a dedicated Google AI Studio project called DOT AI Development, observed free-tier status and displayed Gemini 3.5 Flash-Lite quotas, and created a new API key. They approved **starting secure local API key integration**, not exposing, retrieving, transferring, sending, using, or billing the key. They chose to leave the optional Windows ledger UNINITIALIZED. That decision remains in effect.

Google's current API-key documentation says AI Studio now creates service-account-bound authorization keys by default. This is a documentation-derived default, not independent verification of an individual key's type. Microsoft's current secret-handling guidance prefers Windows Credential Manager (CredWrite/CredRead) for local persisted secrets; this milestone uses CredWrite ONLY.

Google: https://ai.google.dev/gemini-api/docs/api-key
Microsoft: https://learn.microsoft.com/en-us/windows/win32/secbp/handling-passwords
CredWriteW: https://learn.microsoft.com/en-us/windows/win32/api/wincred/nf-wincred-credwritew
CREDENTIALW: https://learn.microsoft.com/en-us/windows/win32/api/wincred/ns-wincred-credentialw

## Files and immutable boundaries

Exactly four NEW files on a separate branch. No accepted C–X implementation or production route is changed.

- scripts/dot-gemini-y-credential.mjs: safe Node CLI with --status and optional --provision modes.
- scripts/dot-gemini-y-credential-provision.ps1: *Windows PowerShell 5.1 ONLY* interactive input and fixed CredWriteW P/Invoke implementation.
- tests/e4b3cYWindowsCredentialProvision.test.mjs: twenty tests for safe CLI status, denied noninteractive secret mode, code structure, zeroization and absence of provider/network calls.
- docs/e4b3c-y-windows-credential-provision.md: this runbook.

**No existing Gemini API transport, Next.js routes, project ledger, or W/X stages call the Y vault writer.** This does not automatically introduce a Gemini key into DOT AI, and no current provider code is authorized to retrieve it.

## Y status mode — safe to run

~~~powershell
node scripts/dot-gemini-y-credential.mjs --status
~~~

This prints only one fixed non-secret DOT_Y_CREDENTIAL_PROVISION JSON report. It NEVER checks whether Windows Credential Manager already contains a key, NEVER reads the key, and NEVER creates/modifies one. Expect status: not-inspected and reason: Y_STATUS_NEVER_READS_CREDENTIAL_STORE. This is a success for the read-only inspection contract; it deliberately cannot show "key loaded" or "provider ready".

## OPTIONAL native write mode — user action separate from tests

~~~powershell
node scripts/dot-gemini-y-credential.mjs --provision
~~~

**Do NOT run this to complete Y's initial test verification.** It is **state-changing**: launches Windows PowerShell under the current logged-in Windows user, requires an actual interactive terminal and an exact typed phrase STORE OR REPLACE DOT KEY before asking the user to paste their actual key in a *hidden SecureString terminal prompt*. It stores/REPLACES exactly one Generic credential for the current user in Windows Credential Manager, target DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1; persists locally on the same Windows machine.

The key is NOT passed in argv, Node, a Git file, an environment variable or logged output. A compiled C# P/Invoke helper converts SecureString into a short-lived unmanaged credential blob and zeroes both unmanaged plaintext and blob copies after CredWrite returns, with a strict printable ASCII and 24–512-char length constraint. Exceptions print no raw exception text or key. Clipboard content, OS process memory, administrator-level threats or malicious code running under the same Windows identity are NOT solved by Windows Credential Manager; SecureString isn't a complete memory-security guarantee.

**Important limitation:** The optional native CredWrite implementation has NOT been executed on the user's Windows host and might fail due to PowerShell/.NET/OS policy, terminal behavior, entrypoint/struct marshaling, local persistence restrictions or login-vault availability. A run might create or REPLACE the fixed vault entry even if later console output is uncertain. Do not repeat on failure before reviewing redacted output. Provisioning is NOT fresh Windows Hello verification, no secret read is performed, and no live API call is implemented.

The command is user-controlled and must not be run by GitHub, ChatGPT, CI, tests, dev server, or a browser. Avoid pasting the key in messages, repository issues, logs, terminal commands or screenshots. If Google AI Studio's key copy puts a key in Windows clipboard, the OS clipboard may still retain it independently of this script.

## Initial local verification — NO secret and NO vault mutation

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-y-windows-credential-provision
git status

node scripts/dot-gemini-y-credential.mjs --status
npx vitest run tests/e4b3cYWindowsCredentialProvision.test.mjs
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected but not yet user-verified:** 20/20 focused Y tests, 3,128 passed plus 2 POSIX-only skipped (3,130 registered) across 192 files; TypeScript, lint, build and Git clean. Tests NEVER use --provision interactively; child attempts have no TTY and must reject.

## After optional real provisioning, distinct next milestone

If the operator later deliberately chooses to provision, the script's reported success only asserts that CredWriteW returned true for the fixed target. Independent retrieval correctness is NOT tested. A later locally reviewed native host must implement controlled short-lived CredReadW retrieval with independent permission checks, exact model/project/billing validation, user-presence requirements and one attempt policy. Do not expose raw key to JavaScript browser clients, Git, this chat, or logs.

Separate specific user approval is still mandatory BEFORE any retrieval attempt that exposes the credential to application code, and again BEFORE the first real potentially billable Gemini request. If any gate is missing or uncertain, fail closed. The opted-out permanent trial ledger cannot be asserted to enforce one-use or replay protection.

**Y bounded goal:** Native OS credential write mechanism designed; read-only status source/test verified after user's green logs; optional OS mutation remains unexecuted until deliberately chosen; all current Gemini provider dispatch disabled.


## Windows verification and scoped acceptance — October 24, 2026

The user provided their full Windows PowerShell log from the Y implementation branch. The following were directly observed:

| Verification | User-observed result |
| --- | --- |
| Git fetch/switch/status | Correct feature/e4b3c-y-windows-credential-provision branch, up-to-date tracking and clean worktree |
| Y --status | status "not-inspected", reason "Y_STATUS_NEVER_READS_CREDENTIAL_STORE", credentialRead:false, keyLoadedIntoNode:false, credentialProvisionedDuringThisInvocation:false, providerRequests:0, dispatchAllowed:false |
| Y focused tests | **20/20 passed**, including noninteractive --provision refusal and prohibited mode rejection |
| npx tsc --noEmit | Passed |
| npm run lint | Passed |
| Full npx vitest run | **192/192 test files passed; 3,128 passed and two POSIX-only skipped (3,130 registered)** |
| npm run build | Next.js 16.3.5 compiled, TypeScript passed, 7/7 pages generated |
| Final git status | Up-to-date with origin; working tree clean |

The informational Vite configLoader native compatibility warning does not invalidate the passing tests. The Y status command does **not** check whether the OS vault has a credential; its "not-inspected" result is expected.

**Scoped acceptance:** Accept and implementation-freeze Y's keyless status CLI, native provisioning source as a design, noninteractive safety rules and offline automated tests. Crucially, the optional INTERACTIVE Windows native script was **not run on the user's machine** and no successful CredWriteW operation has yet been demonstrated. This is not acceptance of actual secret storage, subsequent credential retrieval, OS operator authentication, or any live API dispatch.

This record is **documentation-only**; no changes to frozen C–Y code, tests, adapters or routes. The permanent local trial ledger remains deferred according to the user's preference and was not touched. No Google account change, credential access or real Gemini API traffic was undertaken by Y verification.

The next separately chosen action is to examine and, only if deliberately authorized by the user, run the optional interactive terminal command to store the key in Windows Credential Manager. Key material must stay entirely on the local device and be absent from screenshots, logs and chats. If the native command returns an uncertain or blocked result, do not repeat/rewrite the vault entry without reviewing the redacted diagnostic. Any future key retrieval and any live potentially billable call each require separate explicit consent and independently validated safety.

**Accepted offline baseline: 3,128 passing, two POSIX-only skipped, 192 test files; TypeScript, ESLint, build and Git clean. Credential storage still unproven; provider requests zero; dispatch forbidden.**


## Operator-run Windows CredWrite observation — October 24, 2026

**Distinct from the earlier offline-only code/test acceptance above.** Following the user's separate decision to run the optional native provisioning, the user provided a redacted PowerShell transcript of the actual interactive command:

- Command: node scripts/dot-gemini-y-credential.mjs --provision
- Prompt: typed the exact confirmation STORE OR REPLACE DOT KEY.
- The terminal collected hidden input. The visible log shows only masked placeholder characters, not the credential bytes.
- Native success marker: DOT_Y_KEY_SAVED_IN_WINDOWS_CREDENTIAL_MANAGER.
- Final redacted CLI report: stage E4-B3C-Y; status operator-store-reported; reason Y_CREDWRITE_REPORTED_SUCCESS_NO_KEY_READ; credentialProvisionedDuringThisInvocation:true; credentialRead:false; keyLoadedIntoNode:false; keyPrinted:false; providerRequests:0; dispatchAllowed:false.
- No retry, directory creation, network call, application-side secret retrieval, or provider dispatch is present in the supplied transcript.

**What this establishes:** the native interactive path ran to completion on the user's Windows PC and the operating system CredWriteW API returned a success result for the fixed generic credential target DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1. The expected per-user local Windows credential store accepted a write.

**What it does NOT establish:** independent CredReadW retrieval or matching original secret content, whether Google recognizes the key, exact auth-key provenance, model entitlement, billing/project identity, security against same-user malware/admins, Windows Hello challenge, a durable attempt-spent reservation, or authorization for live traffic. In particular, the success flag does not mean that Node.js received the key or any server adapter can use it. No new real Google API request has been sent.

**Resulting Y disposition:** optional native *write* path user-executed with reported success; tests remain 3,128 passed and 2 POSIX-only skipped (the tests were not rerun for this documentation-only follow-up). Existing Y implementation remains **frozen**. The follow-on read mechanism must be a new separately reviewed milestone and **must not retrieve the key without fresh user approval**. The live Gemini send remains independently approval-gated. The user-deferred local trial ledger remains unchanged.

No secret value, complete key identifier, project ID, account email or payment data is recorded here.
