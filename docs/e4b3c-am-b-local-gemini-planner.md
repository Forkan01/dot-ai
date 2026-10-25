# E4-B3C-AM-B — Real Gemini → Untrusted DOT Visual Plan (Local Windows Pilot)

**Branch:** `feature/e4b3c-am-b-local-gemini-planner`
**Parent:** Accepted AM-A at `bc5b94a39857d89d431b257cab4859ad7068e900`.
**Status:** Native transport + 24 offline tests implemented; Windows build and interactive provider call **NOT YET VERIFIED**.

## Product boundary and goal

AM-B's first phase connects a user-chosen topic to a **real Gemini API-generated JSON candidate** without exposing the Windows API key to Node, Next.js or browser JavaScript. The result is stored as **UNTRUSTED JSON in the user's OS temp directory**, rather than silently being imported into a saved project. Existing AM-A `/am-preview` is the *only* acceptance gate: the user pastes the generated JSON into the Advanced field, clicks **Validate proposal**, reviews steps, then separately clicks **Approve temporary preview**.

This milestone is **LOCAL CLI → manual import into existing AM-A**, not yet a web-button-to-Gemini experience. A browser-triggered version needs separately designed localhost authentication/CSRF, billing gates and response validation on a trusted backend. The previously accepted `/explore`, `/infographic`, `/am-preview`, and all API routes are untouched.

## New source files

- `scripts/dot-gemini-am-b-local-plan.ps1`: self-contained native Windows PowerShell 5.1/.NET Gemini generator. Modes `Status`, `SelfTest`, `LiveOnce`; topic is allowed only with `LiveOnce`, 4–120 plain characters. It accesses **only** the established fixed Windows Credential Manager generic target `DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1`, never prints or exports the key, and securely clears mutable credential copies.
- `tests/e4b3cAMBGeminiLocalTransport.test.mjs`: 24 offline tests including actual keyless `Status` and keyless .NET `SelfTest` on Windows, fixed transport/security source assertions, refusal of silent approval, and no calls to `LiveOnce` in tests.
- `docs/e4b3c-am-b-local-gemini-planner.md`: this guide.
- `docs/dot-adaptive-visual-fidelity-roadmap-v1.md`: AM-B phase status update only.

**Frozen:** AH/AI/AJ, T24/T25, AK/AL/AM-A application code and tests, existing AB one-shot transport, and all production Next.js APIs.

## Provider details

- Fixed Google endpoint: `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent` — the same model family and credential source as the user's previously successful AB native call.
- Single `contents` request with `systemInstruction`, no provider tools, no search, no executable code or third-party URLs. Fixed `responseMimeType:'application/json'` and `maxOutputTokens:6144`; `temperature:0.2` and exactly one candidate.
- Up to 45 seconds for the request; exactly **one** explicit `HttpClient.SendAsync` per process; automatic retry, redirect, cookies, ambient proxies, credentials and cross-process replay guarantees are **not** enabled. If the response is ambiguous, count possible usage and **do not immediately rerun**.
- Native layer limits complete Google response to 65,536 UTF-8 bytes. PowerShell requires one STOP-finished candidate and a complete JSON-object text of 20–24,000 characters with expected top-level format/version markers. This is **NOT the full AM schema validation**. Full AH/T24/AJ validation occurs after manual paste into `/am-preview`.
- A success receipt may include provider-supplied prompt/output/total token counts; missing usage stays unknown, not zero. On errors only minimal redacted status is printed—no provider error body or key is logged.
- A randomly named temp file `dot-am-b-untrusted-<random>.json` is created **only if a complete provider JSON candidate passes the basic envelope checks**. It contains model text only; never an API key, request headers or accepted DOT project. Keep it private and delete after reviewing.

## Prepare and run the offline checks

Stop the running development server if necessary. Switch from accepted AM-A:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-am-b-local-gemini-planner
git status
powershell.exe -NoProfile -File scripts/dot-gemini-am-b-local-plan.ps1 -Mode Status
powershell.exe -NoProfile -File scripts/dot-gemini-am-b-local-plan.ps1 -Mode SelfTest
npx vitest run tests/e4b3cAMBGeminiLocalTransport.test.mjs
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected, NOT yet measured:** 24/24 focused AM-B offline tests; whole suite **3,474 passed + 2 skipped, 207 files**; typecheck/lint/build green and clean worktree. Native `Status` should report `offline-not-executed` with zero credential reads and provider requests; `SelfTest` should report `native-compile-check-passed` with zero key reads and requests. No automatic tests are permitted to use `LiveOnce`.

## First genuine Gemini JSON generation (can consume quota or incur charges)

Run this **only in your local interactive Windows PowerShell console**, after `SelfTest` and full regression pass:

~~~powershell
powershell.exe -NoProfile -File scripts/dot-gemini-am-b-local-plan.ps1 -Mode LiveOnce -Topic "How bicycle brakes work"
~~~

Read the cost/one-request warning. To actually authorize the single provider call, type **`SEND ONE DOT AM-B GEMINI PLAN`** and press Enter. Entering anything else declines. The command cannot be invoked through the web app and the tests never invoke its live mode.

**Important:** `LiveOnce` is a *per-process* attempt, **NOT a durable once-ever ledger**. Re-running the command MAY issue another billable request. Do not retry just because of HTTP 429, 503, a timeout or invalid JSON; the outcome may be unknown. Share only the redacted `DOT_AM_B` receipt, never a credential, full headers or private prompts.

On a successful Gemini result, look for an output like this (illustrative only):

~~~text
DOT_AM_B {"stage":"E4-B3C-AM-B","status":"provider-200-json-untrusted","httpStatus":200,...,"savedUntrustedJsonPath":"C:\\...\\dot-am-b-untrusted-....json","fullAmValidationPerformed":false,"sceneSaved":false,"retryAllowed":false}
~~~

The actual filename and token counts depend on the local run. **Do not invent them, and do not commit the generated JSON unless it has been reviewed and sanitized for privacy.**

## Manual AM-A validation and temporary illustration

1. Start DOT locally using `npm run dev -- --hostname 127.0.0.1`, then open `http://127.0.0.1:3000/am-preview` at 100% zoom.
2. Open the generated temp `.json` in VS Code/Notepad (the exact path is printed in the receipt). Use Select All → Copy. This file is **model output, not a key**.
3. In `/am-preview`, expand **Advanced: review or replace the untrusted JSON proposal**. Replace the synthetic JSON with the newly generated JSON and click **Validate proposal**. If validation rejects it, record the redacted validation error; do not send a retry just to repair it.
4. If accepted, read all part names, geometry preview warnings and educational statements; then click **Approve temporary preview** to render the actual DOT points. Check each part and the responsive detail presets. The user may revoke the preview.
5. Delete the temporary file after the inspection if not needed: `Remove-Item -LiteralPath "<PASTE_YOUR_ACTUAL_GENERATED_JSON_PATH>"` (use the exact receipt path; do not include placeholders literally). This deletes untrusted draft data, not the Windows credential.

**Success criterion:** `provider-200-json-untrusted` from a genuine manual Gemini call followed by **AM-A full validator success** and a separately approved, meaningful DOT diagram. A 200 response alone is NOT an accepted model-generated illustration. Scientific accuracy and accessibility remain human-review responsibilities.

## Follow-up design after AM-B pilot

Once manual live generation and validation is proven, consider a new AM-C milestone for low-friction local integration: a guarded localhost-only server-side request handler with explicit origin protection, limited billing policy, strict server validation, redacted usage receipts, and no browser/Next key access. Never allow client-supplied endpoints, unrestricted model selection, automatic retries, or persistent project writes by default.

**Change-control:** no accepted older source changes, no silent provider calls, no new project persistence, no external hosting and no approved automatic scene application.
