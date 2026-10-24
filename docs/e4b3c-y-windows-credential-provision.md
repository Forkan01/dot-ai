# E4-B3C-Y — Native Windows Credential Manager Provisioning (No Gemini Calls)

**Date:** October 24, 2026
**Status:** Source created; Windows verification pending. Optional native secret-provisioning path NOT executed or proven on the user's machine.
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
