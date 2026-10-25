# E4-B3C-AB — Gated Windows First Gemini Trial Host

**Date:** October 25, 2026
**Branch:** feature/e4b3c-ab-native-one-shot-gate
**Immutable parent:** AA offline acceptance 35b6922c936e1b6eed5c95bc0c7f8a72c41113e1.
**State:** FIRST REAL GEMINI REQUEST SUCCEEDED on October 25, 2026, after separate explicit user consent and interactive local confirmation. Windows PowerShell reported HTTP 200 and an educational text answer. The AB implementation remains frozen; the live attempt is complete and must not be repeated.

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


## Windows offline verification acceptance — October 25, 2026

The user supplied the full PowerShell verification transcript from the AB branch. Directly observed:

| Verification | Windows observation |
| --- | --- |
| Initial checkout | Correct AB tracking branch, up to date, clean worktree |
| Native `-Mode Status` | Returned `not-executed`, `credentialRead:false`, `providerRequests:0`, `dispatchAllowed:false`, `globalOneUseGuaranteed:false` |
| Native `-Mode SelfTest` | `native-compile-check-passed`, `credentialRead:false`, `providerRequests:0`, `dispatchAllowed:false` |
| Focused AB tests | **20/20 passed** including real keyless native C# compilation |
| `npx tsc --noEmit` | Passed |
| `npm run lint` | Passed |
| Complete `npx vitest run` | **195/195 test files passed, 3,188 passed, 2 POSIX-only skipped (3,190 registered)** |
| `npm run build` | Next.js 16.3.5 compiled, TypeScript finished, 7/7 pages generated |
| Final `git status` | Branch synchronized; clean worktree |

The informational Vite `configLoader: native` compatibility warning did not fail tests. This user verification validates the native C# compilation in safe `SelfTest` mode; it does **not** exercise the native credential-read or HTTP execution paths.

**Scope accepted and frozen:** AB's three new files and fixed Windows Status/SelfTest implementation, strict CLI/route isolation, test suite, native fixed trial contract and explicit typed one-invocation consent gate. No code or tests change in this acceptance commit; documentation only.

**Not yet verified or approved:** Running `LiveOnce`, a new Windows CredReadW, authenticating to Google with the actual saved key, whether its key type is accepted by `x-goog-api-key`, current project/model access, live rate limits and cost, an actual generated response, or any billable API operation. The user's prior screenshot represented Free tier, but a current tier/entitlement/cost guarantee cannot be inferred from this offline run. Do not claim provider requests were sent.

**Critical one-use limitation:** The user opted out of the optional persistent local trial ledger. The existing `Interlocked.CompareExchange` guard is per process only; repeat process launches can send again, and network timeouts can leave the send outcome unknown. This absence of a globally durable one-use limit remains acknowledged; it must not be bypassed or mislabeled as a durable protection.

Only after a separate explicit consent for the exact one-prompt Gemini request, and review of the latest project eligibility/billing/key type, may the operator execute the fixed native LiveOnce command **once**. Do not retry automatically or after ambiguous errors. No API key values, private project identifiers or billing/account details belong in transcript or repository.

**Last accepted baseline: 3,188 tests passed + 2 skipped, 195 test files; TypeScript, ESLint, build and Git clean. Google requests 0.**


## First real Gemini request — observed October 25, 2026

The user explicitly authorized **one** potentially billable real Gemini request after AB's Windows offline verification. They were instructed to check the project's Free-tier status in Google AI Studio; the transcript contains **no independent record of that account-specific billing check**, and no billing or quota charge is independently verified.

The user supplied the following redacted PowerShell evidence from their own Windows PC:

- `git pull --ff-only`: Already up to date. `git status`: on `feature/e4b3c-ab-native-one-shot-gate`, tracking origin, working tree clean.
- Invoked `powershell.exe -NoProfile -File scripts/dot-gemini-ab-windows-once.ps1 -Mode LiveOnce` once in the provided log.
- Accepted the terminal warning explaining potentially chargeable Google API traffic and the absence of a persistent one-use ledger.
- Entered the exact per-invocation authorization phrase `SEND ONE DOT GEMINI REQUEST` at the interactive prompt.
- Native program reported `DOT_AB_NATIVE {"stage":"E4-B3C-AB","status":"provider-200-text","httpStatus":200,"retryAllowed":false,"globallyDurableOneUse":false}`.
- It printed `DOT_AB_EDUCATIONAL_TEXT` with a three-step photosynthesis explanation: Capture sunlight, Mix sunlight/water/CO2, and Make sugar while releasing oxygen.

**Observed conclusion:** The OS-native key retrieval, Google HTTPS authentication, pinned Gemini text request, response receipt and educational-text extraction succeeded for this trial. HTTP 200 with returned text is evidence the provider accepted the actual stored key in this invocation. The single observed invocation does not prove model coverage for future calls, billing-free usage, durable global single-use enforcement or any live integration with DOT AI web routes.

**No repeat:** The user only authorized this one trial. Do not rerun `LiveOnce`, even to reconfirm; the one-use limitation is per process and the ledger was skipped at user choice. `retryAllowed:false` and `globallyDurableOneUse:false` are retained. To learn actual quota or charges, inspect the Google AI Studio usage/billing dashboard without sending another request.

**Privacy:** No credential bytes, key fragment, private project identifier or billing details appeared in the supplied transcript or were recorded here. The transport source and tests are unchanged; this is a documentation-only evidence/acceptance update.

**Regression baseline retained:** 195/195 files passed, 3,188 tests passed + 2 skipped, TypeScript, lint, Next.js build and Git clean. This exact live transport succeeded once, but new UI/API integration is a separate development milestone requiring fresh approval.
