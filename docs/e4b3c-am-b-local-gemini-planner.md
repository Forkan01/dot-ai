# E4-B3C-AM-B — Real Gemini → Untrusted DOT Visual Plan (Local Windows Pilot)

**Branch:** `feature/e4b3c-am-b-local-gemini-planner`
**Parent:** Accepted AM-A at `bc5b94a39857d89d431b257cab4859ad7068e900`.
**Status:** **AM-B real Gemini → validated DOT temporary preview integration PASSED October 25, 2026**: prior 24/24 focused and 207/207 full test files passing (3,474 passed, 2 skipped); user-triggered native Gemini HTTP 200 with provider token metadata; AM-A strict validation accepted four bicycle-brake parts and the user explicitly approved a 188-dot temporary DOT rendering. **Visual/educational fidelity NOT YET ACCEPTED**: the mechanism is schematic and poorly recognizable. No scene was saved or automatically applied.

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

## AM-B Windows offline acceptance — October 25, 2026

The user shared local PowerShell logs from branch `feature/e4b3c-am-b-local-gemini-planner` with clean fast-forward of focused test-only commit `c838c847d94431c75e1be47b645efe94307dfd61`.

| Check | Observed result |
| --- | --- |
| Focused AM-B | **24/24 passed** (including native Windows `Status` and C# `SelfTest`) |
| Full regression | **207/207 files passing; 3,474 passing and 2 skipped** |
| TypeScript | `npx tsc --noEmit` passed in previous same-source verification |
| Lint | `npm run lint` passed in previous same-source verification |
| Build | `npm run build` passed in previous same-source verification (Next.js 16.3.5) |
| Git | On AM-B feature branch, synchronized with origin, working tree clean |

The initial 1/24 test failure was due exclusively to a test assertion searching the lowercase text `exactly one step`, whereas the authored system prompt correctly says `Exactly one step for each part`. Commit `c838c847` corrects only that assertion. The fixed focused and full suites now pass. The Vite ESM native-loader deprecation notice is nonfatal.

**Accepted scope:** AM-B implementation, keyless offline native transport check, and baseline backwards compatibility. Native `SelfTest` **does not read the credential, contact Google or prove that Gemini will return valid DOT JSON**. The live integration is not yet accepted.

**Next user-triggered step:** one interactive Windows `LiveOnce` request following the existing runbook; the operator must personally enter `SEND ONE DOT AM-B GEMINI PLAN`. A 200 HTTP status is still not full AM-A validation. If the script reports a non-200 response, unknown outcome, schema rejection, or fails to create a temp file, **do not rerun** before reviewing the result, since each execution may be billable. Keep credentials private, and paste generated JSON only into the local AM-A review form.

**Source freeze:** This note and the roadmap are documentation-only changes. No PowerShell, native transport, tests, API endpoints, DOT scene, storage, provider requests or browser routes are modified by acceptance recording.


## First live Gemini-to-DOT result — October 25, 2026

**Evidence:** User-provided PowerShell transcript and three screenshots from the actual local `/am-preview` route, not a manually authored synthetic fixture.

| Gate | Observed result |
| --- | --- |
| Native Gemini dispatch | User typed exact one-use authorization in interactive Windows PowerShell; **HTTP 200**, status `provider-200-json-untrusted` |
| Model and usage | `gemini-3.5-flash-lite`; **661 prompt tokens, 1,125 output tokens, 1,786 total** (reported by provider) |
| Output disposition | One untrusted JSON file saved under the user's Windows OS temp directory; receipt states `fullAmValidationPerformed:false`, `sceneSaved:false`, `retryAllowed:false`, `durableOneUse:false` |
| AM-A strict validation | Browser displayed **How bicycle brakes work — 4 semantic parts** with the validated-schema message and four learning steps |
| Human approval | Browser showed `Temporary preview approved`, plus explicit `Revoke preview`; user separately approved the preview |
| Actual DOT renderer | Browser displayed **Bicycle Brake Mechanism — 188 / 2,000 dots** and a selected-part inspector; step 3 `Activating the Caliper` was selected in the later screenshot |
| Project saving | No saved DOT scene claimed or observed |

Generated teaching steps visible in the screenshot: **Pulling the Lever**, **Transmitting Tension**, **Activating the Caliper**, and **Generating Friction**. Their explanations describe mechanical input, cable tension, caliper-arm motion and friction with the rim. These are model claims that have NOT been independently fact-checked as a complete specific brake design.

### Visual-quality assessment

**Pipeline acceptance PASSED, illustration fidelity NOT accepted.** Although the user-generated JSON passed all current structural checks, the resulting picture is sparse (188 dots) and lacks the coherent visual geometry of a bicycle handbrake/rim-brake assembly. The visible elements read more like a small ellipse, a dashed connection, an unrecognizable triangular component, and a separate large circle than a mechanism the user could identify without labels. The later caliper highlight and learning text change correctly, but a selected semantic ID does not prove realistic structure. It is therefore **not portfolio-ready as a bicycle-braking visualization**.

**Important conclusion:** Raising the DOT budget or oversampling alone cannot create missing mechanical relationships. An improved generator needs a higher-level semantic spatial plan: recognizable part contours, constrained contact/alignment relationships, component-scale consistency, oriented cable/housing and pads/rim contact, intended schematic viewpoint, and an independent visual-quality review before accepting a proposed scene. Do not silently draw those as if source data contained them. Human review should reject scientifically questionable mechanisms or labels even if the JSON schema is valid.

### Proposed follow-up quality gate (no API call in this record)

- Preserve the accepted AM-B one-shot native transport, AM-A validator and preview, and all AF–AL code.
- Define quality acceptance separately from technical JSON validity: recognizable silhouette, semantically meaningful part geometry, connected spatial relationships, correct and legible labels, no fabricated hidden detail, and scene density appropriate to the complexity.
- Create offline geometry/relationship diagnostics and benchmark visuals against the existing structured AH/AL illustrations. Any revision to the Gemini planning prompt or additional real trial must be a separately tracked new development step; past user approval for API usage does not imply an automatic retry or hidden dispatch.
- Before accepting live generated illustrations as final, require both technical validation and a human-scored visual/educational quality gate.

**Privacy:** Receipt includes a local temporary file path, but the documentation deliberately does not reproduce the user's personal Windows path or full untrusted model output. No credential text was displayed or transferred to GitHub.

**Change scope:** The evidence record is documentation-only; accepted source and test results remain untouched.
