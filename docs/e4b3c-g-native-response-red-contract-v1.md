# E4-B3C-G — Gemini Native Response Compatibility and Token Accounting: RED → OFFLINE GREEN Contract v1

**Date:** 2026-10-22
**Status (2026-10-22): E4-B3C-G OFFLINE GREEN — USER-VERIFIED, FORMALLY ACCEPTED AND SCOPE-FROZEN.** The user verified **24/24 focused tests** and **2,838/2,838 full regression tests across 171 files**, passing TypeScript/ESLint, a successful Next.js 16.3.5 production build, and clean synchronized Git. The user then explicitly approved formal acceptance and a documentation-only freeze. No live provider requests, credentials, actual provider/billing verification, durable storage, merge, or deployment is authorized.
**Branch:** `feature/e4b3c-g-native-response-red`
**Frozen accepted baseline:** E4-B3C-F OFFLINE GREEN, formally accepted at commit `2285df0d942cd513384b0a01608db08e88c8bed2`, with 2,814/2,814 tests in 169 files.

## 1. Authorization and isolation

The user explicitly approved **E4-B3C-G Planning and RED testing only**. This is an authorization for a separate branch, specification, inert type contracts, and tests. It is NOT authorization for GREEN code, real Gemini requests, account/key access, real usage metering, deployment, changing a provider adapter, database provisioning, merges, or modifications to frozen E4-B3C-A/B/C/D/E/F modules and tests.

Only **four NEW files** on the G child branch:
- This contract.
- `lib/exploreGeminiNativeResponseReview.ts` — inert review function and sanitized types.
- `tests/e4b3cGNativeResponseEnvelope.test.ts` — 12 native resource/status/output tests.
- `tests/e4b3cGNativeUsageAccounting.test.ts` — 12 thought/cache/tool/total token tests.

The RED implementation of `reviewGeminiNativeResponseFixtureOffline` unconditionally returns `blocked`, with `synthetic:true`, `providerVerified:false` and `dispatchAllowed:false`. The tests should show behavior-driven RED failures for success cases; the tests must compile.

## 2. Official format checked October 22, 2026

Official Interactions API response reference: https://ai.google.dev/api/interactions-api-v1
Thinking/token pricing explanation: https://ai.google.dev/gemini-api/docs/thinking/

Google's example completed Interaction contains `object:"interaction"`, `model`, `status:"completed"`, `steps:[{type:"model_output",content:[{type:"text",text:"..."}]}]`, and `usage`. The example uses `total_input_tokens:7`, `total_output_tokens:20`, `total_thought_tokens:22`, `total_tokens:49`, `total_cached_tokens:0`, and `total_tool_use_tokens:0`.

**Critical correction for eventual live compatibility:** E4-B3C-E's synthetic parser currently requires `total_tokens = input + output`. This was acceptable in its deliberately narrow fake receipt contract and remains frozen. Real thinking-model usage includes thought tokens and may include other internal token accounting, so E cannot be reused as a live response or billing validator. G explores a separate, future compatible parser WITHOUT modifying E.

The official reference identifies statuses including `completed`, `incomplete`, `failed`, `cancelled`, `in_progress`, and `requires_action` (and descriptions of queued states). This offline trial should only accept a single completed text output, not incomplete results, tools, streaming events, background flows, or reattempts. No response here proves provider authenticity.

## 3. Future GREEN behavior contract (NOT approved yet)

`reviewGeminiNativeResponseFixtureOffline(wire,rawFixture)` shall:
- Revalidate an accepted E4-B3C-E offline wire packet's exact original serialized native request bytes and SHA-256 request fingerprint, the fixed synthetic fixture model `gemini-3.8-flash` (not a claim of entitlement), `generation_config.max_output_tokens` within 1..256, no tools, and `store/stream/background:false`.
- Accept only a bounded, non-streaming `object:"interaction"`, matching model, `status:"completed"`, one `model_output` step, and one bounded `text` part containing a JSON **object**. Reject tool calls, multiple or empty steps, status deviations, malformed objects, oversized text, and unknown dangerous fields. Never return or log the raw model text, prompt or full request.
- Strictly validate safe integer `total_input_tokens` (1..2048), `total_output_tokens` (0..approved native output cap), and optional nonnegative `total_thought_tokens`, `total_cached_tokens`, and `total_tool_use_tokens`. Missing optional thought/cache/tool counters may normalize to zero **only for a locally injected fake response**; real provider metering remains unverified.
- For the **no-tools** E-stage request, require zero tool-use tokens and zero tool-call steps. Cached tokens may be included within input tokens and must never exceed them; do not add cached input tokens to total usage again.
- Validate `total_tokens` is at least the sum of input, output, and thought counters; do NOT require equality because other internal usage may be included. Enforce explicit finite safe-integer bounds on all counters and reasonable upper fixture limits, without claiming the values are actual billable counts.
- Optionally allow the documented `input_tokens_by_modality` list with a bounded safe modality/token shape. Reject malformed, excessive or secret-bearing usage metadata.
- Return only the reviewed request digest and sanitized numeric `inputTokens`, `outputTokens`, `thoughtTokens`, `cachedTokens`, `toolUseTokens`, `totalTokens`. Positive status may be only `native-response-fixture-reviewed-offline`, always `synthetic:true`, `providerVerified:false`, `dispatchAllowed:false`.
- Fail closed without leaking source material. Never perform network, read environment credentials, persist model output, authorize another attempt or wire into existing app/provider routes.

**Limit:** This is **synthetic schema/accounting compatibility**, not real receipt attestation, accurate billing, a provider usage guarantee, semantic validation of DOT scenes, production schema support, or permission for a Gemini request. No secrets, transport, user identity, actual account quota or pricing are verified.

## 4. Expected test lifecycle

The 24 new assertions include nine positive acceptance examples that **must fail as behavioral RED** while the two existing E4-B3C-G functions' return surface remains inert (one new function, two test suites). The remaining negative/safety checks should pass. Do not weaken or edit accepted E-stage receipt tests, since the accepted E parser is intentionally synthetic. If a test fixture/compiler flaw is discovered, fix only the new G test fixture and record why before requesting GREEN approval.

User-run Windows RED verification:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-g-native-response-red
git status
npx tsc --noEmit
npm run lint
npx vitest run tests/e4b3cGNativeResponseEnvelope.test.ts tests/e4b3cGNativeUsageAccounting.test.ts
npm run build
git status
```

**Expected RED targets, not measured:** 24 tests executed: 9 intentionally failing positive-success tests and 15 passing rejection/safety cases; 2 test files. TypeScript, ESLint and production build should pass; Git must be clean and synchronized. Prior accepted F suite is 2,814 tests/169 files; after separately approved GREEN, arithmetic target is **2,838 tests across 171 files**, subject to local verification.

After RED is verified, request **separate approval** for G **OFFLINE GREEN** implementation limited to the new module and this document. **Live Gemini requests remain forbidden** until specific, separately documented authorization with genuine identity, project, budget, durable one-use storage and audited provider-native usage.

## 5. RED verification completed by user — October 22, 2026

The user ran the complete local Windows PowerShell gate on branch `feature/e4b3c-g-native-response-red`. The complete uploaded terminal transcript shows:

| Gate | User-observed outcome |
| --- | --- |
| `git fetch origin` / `git switch --track origin/feature/e4b3c-g-native-response-red` | New tracked G-stage branch successfully checked out |
| `git status` | Synchronized with origin; clean working tree |
| `npx tsc --noEmit` | **Passed** without diagnostics |
| `npm run lint` | **Passed** without reported errors or warnings |
| `tests/e4b3cGNativeResponseEnvelope.test.ts` | **12 executed: 9 passed, 3 expected RED failures** |
| `tests/e4b3cGNativeUsageAccounting.test.ts` | **12 executed: 6 passed, 6 expected RED failures** |
| Combined focused Vitest | **24 executed; 15 passed + 9 intentionally RED**, 2 files, 470ms |
| `npm run build` | **Passed**: Next.js 16.3.5 compiled, TypeScript checked, and 7/7 static pages generated |
| Final `git status` | **Clean and synchronized**, before this documentation-only update |

All nine RED failures were expected assertions for `native-response-fixture-reviewed-offline` while the new G-stage scaffold deliberately returns `blocked`. No fixture import/type/runtime failures occurred. Vite's native config-loader notice is nonblocking.

**RED gate decision: VERIFIED.** This update records the observed RED status without altering the inert `lib/exploreGeminiNativeResponseReview.ts`, the two 12-test suites, or any accepted application, provider, UI or previous milestone code.

**Not tested:** Full regression on the intentionally RED branch. The previously accepted F-stage 2,814-test total remains the frozen baseline and is not represented as a G-stage full-suite result.

**Next possible step, contingent on explicit separate approval:** Implement `reviewGeminiNativeResponseFixtureOffline` in only the new G-stage module, updating only this milestone documentation, while preserving the 24 RED behavior contracts. Future GREEN targets are **24/24 focused passing** and **2,838/2,838 full-suite passing across 171 files**, subject to actual verification.

**Still prohibited:** Real Gemini requests, provider keys, actual Google account or billing operations, deployment, real durable infrastructure, merges, existing C/D/E/F edits, Next.js route wiring, and public student-facing integrations. The parser must remain offline and mark `synthetic:true`, `providerVerified:false`, and `dispatchAllowed:false` on every outcome.


## 6. Separately approved E4-B3C-G OFFLINE GREEN implementation — October 22, 2026

**Approval:** After the RED gate was locally verified and recorded in commit `7c49002b30cecd19fd95c9a4b158242e11538cc3`, the user explicitly responded **"I approve"** to a proposed narrow OFFLINE GREEN implementation of `reviewGeminiNativeResponseFixtureOffline()` in the **new G-stage module and this document only**. This is **not permission for any live provider API call or billing/account changes**.

### Implementation boundaries

Only `lib/exploreGeminiNativeResponseReview.ts` was implemented. The original exported RED type and function signatures were preserved. The two 12-case G-stage RED test suites were NOT edited. C/D/E/F implementations, accepted tests, application routes, student-facing UI, package/configuration/dependencies, deployments and Git merges remain unchanged.

The implemented pure offline reviewer:
- Rechecks an E4-B3C-E offline-reviewed wire packet, exact JSON bytes and SHA-256 request digest, accepted synthetic model fixture, native `generation_config.max_output_tokens` in 1..256, strict JSON-object response schema, empty tools and disabled `store`, `stream`, `background` flags.
- Validates one bounded JSON-serializable `object:"interaction"` response with matching model, `status:"completed"`, exactly one `model_output` step and one bounded text part containing a JSON **object** (never array, scalar or malformed text). Rejects unexpected fields, prototype anomalies, failed/incomplete/cancelled statuses, tool calls, extra steps, oversized fixtures, and malformed synthetic metadata.
- Validates numeric input tokens (1..2048), output tokens (0..the reviewed native cap), optional thinking tokens (0..32768), cached input tokens (0..input tokens), zero tool-use tokens and a bounded total counter. Total tokens must be **at least** input + output + thinking tokens; cached input tokens are a **subset** of input, not counted again. Optional input modality metadata is bounded and validated. This fixture contract does not imply accurate real-provider billing arithmetic or authentication.
- Returns only the reviewed SHA-256 fingerprint and sanitized numeric counts. **Every success and blocked result** remains `synthetic:true`, `providerVerified:false`, and `dispatchAllowed:false`. Raw model output, prompts, credentials, account data and original request bytes are never present in the result. Errors are redacted to fixed reason codes.

**Critical distinction:** This is an OFFLINE compatibility experiment with user-constructed fixtures. Passing tests do not establish actual Google Gemini access, authenticate a real response or developer identity, verify billing, reproduce every Google native response shape, or authorize a single network request. The frozen E4-B3C-E synthetic usage parser remains unchanged, and still must not be substituted for actual native billing validation.

### Post-GREEN verification still required

Run these commands from the existing G-stage branch on Windows:

```powershell
git pull --ff-only
npx vitest run tests/e4b3cGNativeResponseEnvelope.test.ts tests/e4b3cGNativeUsageAccounting.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Targets, not yet verified:** 24/24 passing focused G-stage tests, 2,838/2,838 full regression passing in 171 files, clean TypeScript and ESLint, passing Next.js 16.3.5 production build, and clean synchronized Git. Do not declare GREEN user-verified or formally accepted without seeing the local log and receiving separate acceptance approval.

**Disposition: E4-B3C-G OFFLINE GREEN IMPLEMENTED; VERIFICATION PENDING.** No real Gemini HTTP/API call, credentials, account/quota/billing changes, production storage, merge, deployment, or student-facing integration is approved.

## 7. Post-GREEN verification observed — October 22, 2026

The user shared the complete Windows PowerShell verification transcript after fast-forwarding the G branch from `7c49002` to committed implementation/documentation `d7721a2`.

| Check | Observed evidence |
| --- | --- |
| `git pull --ff-only` | Successful fast-forward from `7c49002` to `d7721a2`; only the new G-stage module and this document updated |
| `npx vitest run tests/e4b3cGNativeResponseEnvelope.test.ts tests/e4b3cGNativeUsageAccounting.test.ts` | **24/24 passing across 2/2 files**; 426ms |
| `npx tsc --noEmit` | **Passed**, no TypeScript diagnostics |
| `npm run lint` | **Passed**, no reported lint errors/warnings |
| `npx vitest run` | **2,838/2,838 passing across 171/171 files**; 41.94s |
| `npm run build` | **Passed**; Next.js 16.3.5 compiled successfully, TypeScript finished, static pages 7/7 |
| `git status` | Tracking `origin/feature/e4b3c-g-native-response-red`, up to date, **clean working tree before this documentation-only record** |

The Vitest/Vite native configuration-loader advisory is nonblocking. No unexpected test failures remain, and the prior F-stage accepted tests passed within the full regression.

**Disposition:** **E4-B3C-G OFFLINE GREEN USER-VERIFIED; FORMAL ACCEPTANCE NOT YET GIVEN.** The user must separately approve formal acceptance and freezing before this can be marked accepted. Until then, prior accepted C/D/E/F code and tests, this G-stage reviewer and G tests remain untouched by this verification-record update.

**Unchanged security limits:** All reviewed responses remain synthetic, `providerVerified:false`, `dispatchAllowed:false`, no trusted developer identity, no authentic provider quotas/costs, no real durable one-shot ledger, no Gemini API request, credentials, billing operations, routes, merge or deployment.


## 8. Formal E4-B3C-G acceptance — October 22, 2026

**Explicit user decision:** After the separate full GREEN verification results were reviewed and recorded, the user stated **"I approve"** in response to the request to **formally accept E4-B3C-G Offline GREEN, record that acceptance in GitHub, and freeze implementation without changing existing code**. This formal acceptance supersedes earlier chronological "RED staged", "GREEN verification pending" and "formal acceptance pending" statements in this document, which remain for audit history.

**Accepted verification evidence:**
- Focused native response and accounting suites: **24/24 passed** in **2 files**.
- Complete regression suite: **2,838/2,838 passed** across **171 test files** (41.94 seconds).
- TypeScript: `npx tsc --noEmit` passed; ESLint: `npm run lint` passed.
- Next.js 16.3.5 production build passed, including type-checking and 7/7 static pages generated.
- User-observed Git branch clean, synchronized with origin before subsequent documentation commits.
- Native Vite configuration-loader notice was nonblocking.

**Accepted, scope-frozen behavior:** `lib/exploreGeminiNativeResponseReview.ts` revalidates the synthetic E-stage native wire packet and its exact SHA-256 fingerprint, a single completed JSON-object text response, and bounded synthetic input/output/thought/cache/tool/total counters without double-counting cached input. It rejects malformed/unexpected usage, invalid output, tool steps, failed or incomplete interactions, and unauthorized wire flags. All accepted success and failure variants remain **`synthetic:true`, `providerVerified:false`, `dispatchAllowed:false`**, returning no raw prompt or model text.

**Implementation freeze:** The new G module and its two 12-case test files are frozen as a **project engineering decision**, not as a GitHub-protected branch or a released artifact. This acceptance commit updates **only this documentation**. Previously accepted C/D/E/F modules, tests, existing DOT application features, routes, dependencies and configuration are unchanged. Subsequent substantive changes require fresh, separately scoped permission.

**Explicitly NOT authorized or established:** Real Gemini requests; authentic Google project/model/quota/pricing/billing access or evidence; trusted developer identity or provider receipt verification; crash-safe durable one-use ledger; transport, environment credentials, server route wiring, public/student-facing features, merge or deployment. E4-B3C-G is **offline fixture compatibility**, not live metering or a usable production API integration.

**Final disposition: E4-B3C-G OFFLINE GREEN FORMALLY ACCEPTED AND SCOPE-FROZEN. Live Gemini API trial is NOT AUTHORIZED.**
