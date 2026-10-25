# E4-B3C-AB — Gated Windows First Gemini Trial Host

**Date:** October 25, 2026
**Branch:** feature/e4b3c-ab-native-one-shot-gate
**Immutable parent:** AA offline acceptance 35b6922c936e1b6eed5c95bc0c7f8a72c41113e1.
**State:** Source and tests written. Windows verification PENDING. No live request or new credential read approved or performed.

## Goal

Make the fixed Gemini first trial executable on the user's own Windows PC **only after separate explicit approval**, without putting the stored secret into Node.js, browser JavaScript, command arguments, environment variables, project files or logs. Do not modify existing Next.js routes or frozen earlier milestone source.

AB introduces three new files only:
- scripts/dot-gemini-ab-windows-once.ps1 — Windows PowerShell 5.1 native isolated host with Status, SelfTest and LiveOnce modes.
- tests/e4b3cABWindowsNativeOnce.test.mjs — 20 offline/security tests, including a Windows-only real .NET compiler self-test. No live mode invoked by tests.
- docs/e4b3c-ab-native-first-trial.md — runbook and safety boundary.

## Modes and permissions

| Mode | Behavior | Safe before live approval? |
| --- | --- | --- |
| Status | Emits constant redacted status; exits before C# compilation and credential access | Yes |
| SelfTest | Compiles C# via Add-Type and checks fixed constants, without ever calling CredReadW or HttpClient.SendAsync | Yes |
| LiveOnce | **REAL** CredReadW for fixed Windows Generic credential and potentially billable HTTPS POST. Prompts for exact typed operator confirmation before compiling or touching the vault | **NO. Requires a new, specific user approval** |

The LiveOnce mode cannot be invoked from the existing Node AA/Z CLI, Next.js server or browser. Tests may call Status or SelfTest, NEVER LiveOnce. On Windows the console must not be redirected. A typed phrase confirms intent but does NOT authenticate with Windows Hello, prove project ownership, guarantee Free tier or authorize this assistant to run a live call.

## Fixed transport

The host pins HTTPS Google Gemini models.generateContent endpoint, model gemini-3.5-flash-lite, the one text prompt 'Explain photosynthesis to a student in exactly three short steps.', temperature 0, maxOutputTokens 128, no tools or added user content. The API key goes into x-goog-api-key in native .NET process memory only. A single HttpClient.SendAsync invocation is possible in the process via Interlocked.CompareExchange. Redirects, cookie handling, default credentials, and proxies are disabled; timeout 15 seconds, no application retry/fallback. HTTPS uses TLS 1.2. A single request does **not** guarantee a predictable price or successful response.

Response handling: reject non-200 without showing raw provider body, bounded 16-KiB body on HTTP 200, strict JSON parsing in PowerShell, at most 900 sanitized characters of educational text printed; report sanitized failure and NO retry if outcome uncertain. Credential byte array/copy is cleared where possible and Win32 memory released with CredFree. The immutable managed .NET key string **cannot be reliably zeroed**. Same-user processes, administrators, compromised source, and process-memory inspection remain security risks; use trusted local workstation only.

**Important limitation:** The user chose to skip the optional persistent one-use ledger. AB therefore enforces at most one application-level SendAsync call **per process**, not across separate invocations or devices. Another user launch may create another chargeable request. Never describe AB as globally single-use or self-locking. To avoid a second request, simply do not run LiveOnce twice; if status is uncertain, inspect the Google AI Studio usage dashboard instead of retrying.

## Safe Windows verification to run NOW (no key access or network)

From the existing AA branch:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-ab-native-one-shot-gate
git status
powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File scripts/dot-gemini-ab-windows-once.ps1 -Mode Status
powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File scripts/dot-gemini-ab-windows-once.ps1 -Mode SelfTest
npx vitest run tests/e4b3cABWindowsNativeOnce.test.mjs
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

Expected, **not yet verified**: AB focused 20 passed, full 3,188 passed + 2 POSIX-specific skipped, 195 test files, typecheck/lint/build clean. This is the first Windows compile check for AB and may reveal .NET Framework source errors requiring a small fix. Do not assume it works before user log results. If the native SelfTest fails, stop and send only the sanitized error/log; no key should be involved.

## Forbidden before separately granted live authorization

**Do not run** the following operation during AB verification:

~~~powershell
powershell.exe -NoProfile -File scripts/dot-gemini-ab-windows-once.ps1 -Mode LiveOnce
~~~

This is a real key read and Google POST if confirmation is entered, not a rehearsal. The exact operator phrase and any live command should be supplied only when the user specifically consents to ONE real Gemini request after AB tests pass and project/quota/billing concerns are reviewed. The user's prior permission to develop AB does NOT constitute that consent.

Google current docs consulted for API compatibility:
- https://ai.google.dev/gemini-api/docs/api-key
- https://ai.google.dev/api/generate-content
- https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite

PowerShell 5.1 Add-Type reference: https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/add-type?view=powershell-5.1

**The earlier accepted code remains frozen. No Google request, additional OS credential read, ledger initialization or financial action was undertaken during AB development.**
