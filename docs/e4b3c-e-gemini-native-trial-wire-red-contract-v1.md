# E4-B3C-E — Gemini Native One-Call Wire Review and Synthetic Receipt: RED → OFFLINE GREEN Contract v1

**Date:** 2026-10-22  
**Status (2026-10-22): E4-B3C-E OFFLINE GREEN — USER-VERIFIED AND FORMALLY ACCEPTED.** User's Windows verification confirmed **24/24 focused tests**, **2,790/2,790 regression tests in 167 suites**, clean TypeScript/ESLint, successful Next.js 16.3.5 production build, and clean synchronized Git. The user explicitly approved formal acceptance and documentation-only freezing. No live Gemini API call, credentials, provider account/quota/billing validation, durable ledger, production transport, route, merge or deployment is approved.  
**Branch:** feature/e4b3c-e-gemini-native-trial-wire-red  
**Frozen accepted starting point:** E4-B3C-D OFFLINE GREEN, formally user-accepted with **2,766/2,766 passing tests in 165 files**, clean TypeScript, lint and Next.js build.

## 1. Scope of the user's "ok, next"

The preceding recommendation was to **prepare** the controlled first real Gemini test, with explicit authorization required before any actual provider request. "Ok, next" is therefore interpreted as permission for **isolated design and behavior-driven RED tests only**, not approval to implement a live transport or send a provider request.

Only four NEW files on a child branch of accepted E4-B3C-D:

1. This specification.
2. `lib/exploreGeminiNativeTrialWire.ts`: inert typed RED-only module; the two functions unconditionally return `blocked`, `dispatchAllowed:false` and (when relevant) `liveTransportEnabled:false`.
3. `tests/e4b3cENativeWireReview.test.ts`: 12 tests for a native body bounded by the previous C-stage review, D-stage preflight and project claim, exact serialized JSON, SHA-256 and zero live authority.
4. `tests/e4b3cESyntheticReceipt.test.ts`: 12 tests for a fake bounded Interactions response with strictly simulated token counts, no raw text leakage, no provider attestation.

**Do not modify** any accepted existing module or test, Next.js API routes, pages, UI, config, dependencies, auth, Google project or account, real secrets, billing, deployment, merge, or any production persistent store. Do not connect an HTTP client or API SDK, send requests or touch actual account settings.

The later aspirational GREEN target is **24 focused tests** and **2,790 regression tests across 167 suites** (2,766 + 24), NOT observed results. RED tests are designed to fail behaviorally.

## 2. Current provider documentation — review as of October 22, 2026

Official references:

- Gemini Interactions API request and response fields: https://ai.google.dev/api/interactions-api
- Available model names (global listing, not your project's entitlement): https://ai.google.dev/gemini-api/docs/models
- Rate limits and current project-bound AI Studio allowances: https://ai.google.dev/gemini-api/docs/rate-limits
- Gemini Additional Terms effective March 23, 2026: https://ai.google.dev/gemini-api/terms
- Billing and budget information: https://ai.google.dev/gemini-api/docs/billing

Observations and restrictions:

- Google's public model listing currently includes **`gemini-3.8-flash`**, which is the already-frozen DOT fixture string. **Public listing does not prove access for this user's Google project, applicable price tier or API entitlement.**
- Interactions defines `response_format`, `stream`, `store`, `background`, and `generation_config.max_output_tokens`. It exposes a `completed` interaction status and model output steps; output can also be incomplete, require action or fail. A test fixture is NOT evidence that DOT's exact complex JSON schema is accepted by this model in a real call.
- The Gemini API counts RPM, input TPM and RPD **per Google project**; limits vary by model and tier. Two keys do not supply two separate buckets.
- Additional Terms prohibit API clients directed to or likely accessed by users under 18, and require paid services for API clients offered in the EEA, UK or Switzerland. This milestone is **only private adult-developer simulation**. DOT's school-student product cannot use this Gemini provider with an under-18 audience under the present terms.
- Thinking tokens, model-specific generation behavior and billing remain unknown; a native 256 output-token allowance is a *request cap*, not a guarantee that complex DOT schemas will fit, that a model supports the schema, or that the total charge is bounded.
- The previous E4-B3C-A fake-HTTP adapter uses **4096 native max output tokens** and is frozen. It is NOT connected to E4-B3C-E and must not be used for an eventual <=256-budgeted real call.

## 3. RED contract A — offline review of the exact native Interactions body

`prepareGeminiNativeTrialWireReview(input)` in `lib/exploreGeminiNativeTrialWire.ts`:

- Input must include a genuine E4-B3C-C `reviewable` preview, E4-B3C-D `checklist-ready-offline` preflight and E4-B3C-D `claimed-offline` project claim; all must still have `dispatchAllowed:false`, while manual checklist must always have `providerVerified:false`.
- Match all three request digests and both D-stage project aliases with no alternative fallback. Recompute SHA-256 over the exact UTF-8 JSON serialized provider request, reject any mismatched digest, unexpected fields, reordered/forged format or changed body.
- The request must retain a fixed model string, trusted system/user instructions and strict text JSON-schema response format, provider-native integer `generation_config.max_output_tokens` in 1..256, no side-effect tools, and `store:false`, `stream:false`, `background:false`. Never rehydrate it from the old 4096-token HTTP transport.
- Success in a **separately approved future OFFLINE GREEN** returns only `native-wire-reviewed-offline`, a local-only exact `bodyJson`, request digest and synthetic project alias; **`dispatchAllowed:false`, `liveTransportEnabled:false`** always. No endpoint, client, API key, pricing, authorization tokens or provider-verification claim is returned.
- Never log the body JSON, model instructions, user prompt, simulated account/billing details or secret metadata. A fixed endpoint may eventually be separately reviewed but is NOT selected by user input or implemented in this stage.

**Security note:** Inputs originate from injected offline data; even successful runtime checks cannot establish actual user consent, authentic Google project identity, billing eligibility or a durable cross-worker claim. The C/D contracts and fake ledger are not enough to activate real HTTP.

## 4. RED contract B — synthetic Interactions response/usage receipt only

`validateGeminiSyntheticTrialReceipt(review, rawFixture)`:

- Takes the reviewed offline packet and **synthetic** complete Interactions-like response fixture, not real Google data or transport output. Validate packet body fingerprint again before trusting a synthetic receipt.
- Only a single `completed` model interaction with exactly one `model_output` step and one text content part may pass; block failed, queued, incomplete, tool/other or multiple-step outputs.
- Enforce a bounded JSON-object output-text fixture (never return raw output, prompt or user-specific data); parse JSON safely. The existing DOT semantic E4-A validator must still be applied in a future separately approved integration, and is deliberately not bypassed or changed here.
- Validate finite integer usage totals, positive input tokens <=2048, output tokens <= the approved native limit (<=256), and reasonable internal consistency. Usage must be read from the fake fixture only and **must not be advertised as actual Google usage or billing**. Fail closed on missing fields, anomalies, malformed/oversized responses or unrecognized sensitive metadata.
- A future synthetic success result has `status:"synthetic-receipt-validated"`, safe numeric token counts, digest, `synthetic:true`, `providerVerified:false`, `dispatchAllowed:false`. No raw model output, key, prompt, endpoint, project billing, send action or live authorization.
- The RED stub deliberately always returns `blocked`, including for positive fixtures.

## 5. Unsolved gates before any first real API request

1. **Specific separate consent for the real call**, with the exact request body, model, project and maximum budget reviewed at that moment. Neither "ok next" nor OFFLINE GREEN acceptance constitutes that consent.
2. **Actual account eligibility, quotas and terms** must be confirmed by the developer in AI Studio/Google Cloud; no keys, billing numbers or private identifiers in Git/ChatGPT.
3. **Authenticated adult developer identity**, trusted server clock, session/permission lifecycle and **durable project-scoped atomic consume-before-send storage**, with no replay after process restart or ambiguous HTTP result. E4-B3C-D has only an injected fake ledger.
4. **A separately reviewed real transport** that enforces the C-stage <=256 native budget, body hash integrity at the moment of sending, exactly one outbound attempt with no automatic retry, credential isolation, fixed allowlisted URL, bounded timeout/response and error sanitization. None is implemented here; E4-B3C-A remains limited to fake credentials and a 4096-token native cap.
5. **Native schema/model validation** and downstream semantic review of any generated DOT content. One call can fail or return an incomplete JSON proposal at this low cap; no fallback/retry without fresh consent.
6. **Data and product-audience compliance:** DOT is intended for students, including under-18 students; Gemini API public deployment for minors is prohibited by the present terms. Do not expose these internal tools to students, public websites, browsers or external tenants.

## 6. Red-green gates / handoff commands

Expected behavior of the **RED** branch: TypeScript and lint pass; production build passes; two Vitest suites **execute** with a nonzero number of assertion failures because positive cases expect an OFFLINE packet or synthetic receipt, but the new module is inert. Failures due to import errors, invalid test fixtures or TypeScript configuration are NOT valid RED.

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-e-gemini-native-trial-wire-red
git status

npx tsc --noEmit
npm run lint
npx vitest run tests/e4b3cENativeWireReview.test.ts tests/e4b3cESyntheticReceipt.test.ts
npm run build
git status
```

**Do not attempt to make RED tests pass with a real API, a live key or a network endpoint.** GREEN implementation of only the NEW E-stage offline module and this document requires a **separate explicit user approval** after validating RED.

**Baseline frozen:** E4-B3C-D user-verified **2,766/2,766** tests across **165** suites. This new RED branch has not had a full regression run; never call 2,790 passing tests until actually observed after separately approved GREEN.

**Final gate:** Live Gemini calls, persistent storage, authenticated server approval, environment secrets, Google account changes, merges, deployment, public use and payment commitments are **NOT AUTHORIZED**.


## 7. October 22, 2026 — user-verified RED execution

The user uploaded the actual local Windows PowerShell verification for branch `feature/e4b3c-e-gemini-native-trial-wire-red`. The branch tracked origin and the working tree was clean at the end of the run.

| Verification | Observed outcome |
| --- | --- |
| `npx tsc --noEmit` | Passed without diagnostics |
| `npm run lint` | Passed with no reported warnings or errors |
| E4-B3C-E native wire review tests | 12 executed, **7 passed, 5 intentionally RED** |
| E4-B3C-E synthetic receipt tests | 12 executed, **9 passed, 3 intentionally RED** |
| Focused combined Vitest | **8 expected assertion failures + 16 passes = 24 tests**, 2 suites; 1.20s |
| `npm run build` | Next.js 16.3.5 production compilation, TypeScript and 7/7 static-page generation passed |
| `git status` | Clean, up to date with origin on milestone branch |

**Classification:** Every failing test expected either `native-wire-reviewed-offline` (5 cases) or `synthetic-receipt-validated` (3 cases) but received `blocked` from the new module's deliberately inert RED placeholders. These are valid **behavior-driven RED** failures. No missing imports, TypeScript problems, error-level ESLint warnings or failed build were observed. Vitest's future native config-loader advisory is nonblocking.

**Not verified in this turn:** Full regression tests on this new RED branch; the accepted 2,766-test E4-B3C-D GREEN result remains the frozen prior baseline, not an inferred new test run.

**RED milestone decision:** Verified and ready to request separate **E4-B3C-E OFFLINE GREEN** approval. The allowed follow-on, only upon explicit YES, is implementation of the two offline functions inside `lib/exploreGeminiNativeTrialWire.ts` plus updates to this document, without weakening assertions or touching any accepted module/test. It must still have `dispatchAllowed:false` and `liveTransportEnabled:false` and process only an exact reviewed native packet and synthetic response.

**No live use authorized:** No real Gemini network call, key, SDK, identity, persistent ledger, Google account or billing change, route, deployment, branch merge, public/student-facing integration or payment commitment. Future OFFLINE GREEN success, if achieved, is **not** permission to transmit to Google.

**Proposed later GREEN verification:** `24/24` focused and `2,790/2,790` full tests across 167 files are *targets*, not measured achievements.


## 8. October 22, 2026 — separately approved OFFLINE GREEN implementation staged

**Explicit user approval:** After user-verified E4-B3C-E behavior-driven RED, the user responded **"I approve"** to the narrowly defined **E4-B3C-E OFFLINE GREEN implementation**, limited to the **new E-stage module and this milestone document**. This approval does **not** extend to a real Gemini API call, credentials, project/billing access, persistent ledger, production transport, Next.js routes, deployment, merge, or public/student-facing use.

### What was implemented, and only where

- **File modified:** `lib/exploreGeminiNativeTrialWire.ts`. No edits to C/D legacy code, C/D tests, the two 24-case RED test suites, existing DOT application components/routes/configuration, provider transport, environment or dependencies.
- **File modified:** this documentation file, for offline implementation notes and verification gate.
- The exported function signatures and return variants remain exactly as the frozen RED contract specified.

### Offline native-wire review

`prepareGeminiNativeTrialWireReview` requires matching C-stage `reviewable`, D-stage `checklist-ready-offline` and D-stage `claimed-offline` artifacts. Exact field sets, blocked status, untrusted booleans, mismatched digests and project aliases fail closed. It serializes **the original C-stage provider body** using `JSON.stringify` with no reconstruction or adapter substitution, validates the model, native `generation_config.max_output_tokens` in **1..256**, strict JSON-object response-schema shape, missing or added tools, `store:false`, `stream:false`, `background:false` and a SHA-256 over those exact serialized UTF-8 bytes. A positive result returns only an offline string body, fingerprint, synthetic alias and `dispatchAllowed:false`/`liveTransportEnabled:false`. The string contains existing trusted prompt/context and must never be printed to public logs.

### Synthetic receipt validation

`validateGeminiSyntheticTrialReceipt` rechecks the previously reviewed local packet's exact serialized JSON and SHA-256 before parsing a caller-injected **fake response fixture**. It accepts only a completed, single `model_output` text step containing a bounded JSON object (no raw output returned), and requires strictly enumerated response/usage fields, positive finite integer input count <=2048, bounded native output usage <= the packet's approved cap, and internally consistent input+output total counts. Rejected cases produce sanitized blocked results without raw output or storage errors. A positive synthetic receipt contains **only** request digest plus numeric input/output token counts and always includes `synthetic:true`, `providerVerified:false`, `dispatchAllowed:false`.

**Important limitations:** All C/D approval evidence, project aliases and clocks are synthetic/injected—not authenticated developer consent, real Gemini quota/pricing/billing or persistent one-shot authorization. The receipt is a fake-usage shape check, not a real provider receipt or DOT semantic validation. The frozen older E4-B3C-A fake transport still contains a 4096-token native cap and is not wired to this E-stage module. No network call or permission to transmit is implemented.

### Mandatory user-run post-GREEN verification — PENDING

```powershell
git pull --ff-only
npx vitest run tests/e4b3cENativeWireReview.test.ts tests/e4b3cESyntheticReceipt.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**GREEN targets, not observed results:** **24/24 focused**; **2,790/2,790** full suite in **167 files**; clean TypeScript; zero ESLint errors/warnings; successful Next.js production build; clean synchronized Git. If any assertion fails, make only an approved, narrow E-stage module correction without changing frozen tests or earlier implementations; do not state full GREEN verification or formal acceptance until user shares the results and separately approves final acceptance.

**Milestone disposition:** E4-B3C-E **OFFLINE GREEN IMPLEMENTED / VERIFICATION PENDING**. **Live Gemini transmission is NOT AUTHORIZED.**


## 9. October 22, 2026 — user-verified OFFLINE GREEN formally accepted

**Formal user decision:** After receiving the complete local GREEN verification report, the user explicitly stated **"I approve"** in response to the request to formally accept E4-B3C-E, record the passing results in GitHub, and freeze its implementation with no code changes. This approval supersedes earlier historical "RED staged", "GREEN staged", and "pending verification" status text elsewhere in this chronological milestone document, which remains as an audit trail.

### Observed GREEN acceptance evidence

| Verification | User-observed outcome |
| --- | --- |
| `npx vitest run tests/e4b3cENativeWireReview.test.ts tests/e4b3cESyntheticReceipt.test.ts` | **24/24 passed across 2/2 test files**; 877ms |
| `npx tsc --noEmit` | Passed; no diagnostics |
| `npm run lint` | Passed; no reported errors or warnings |
| `npx vitest run` | **2,790/2,790 tests passed, 167/167 files**; 50.05s |
| `npm run build` | Next.js 16.3.5 production compilation, TypeScript checking and static-page generation all passed |
| `git status` | Up to date with `origin/feature/e4b3c-e-gemini-native-trial-wire-red`, clean working tree before documentation acceptance commit |

Vitest's native Vite configuration-loader advisory was nonblocking and unrelated to E4-B3C-E functional tests.

### Frozen acceptance boundary

- **Accepted behavior:** `prepareGeminiNativeTrialWireReview` validates and preserves the exact reviewed C-stage native request JSON bytes, SHA-256 fingerprint and <=256 native output-token cap, with matching C/D review and simulated project claim; `validateGeminiSyntheticTrialReceipt` sanitizes and checks a **synthetic** completed Interactions-like response and numeric usage. Success in both functions is **offline only**.
- **Frozen implementation:** `lib/exploreGeminiNativeTrialWire.ts` and its 24-case test contract. All previously accepted DOT AI application/Explore/Infographic/Studio code, routes, tests, configuration and provider adapters remain unchanged by this documentation-only acceptance.
- **No live authority:** `dispatchAllowed:false` and `liveTransportEnabled:false` remain mandatory. Simulated project aliases, account/terms/billing flags, clocks, fake ledger and synthetic usage are **not** evidence of a real Google project, authentic one-shot consent, durable storage, model access, or actual provider usage/pricing.
- **Not approved:** Actual API traffic, SDK and API-key provisioning, Google account or billing changes, persistent ledger deployment, real server identity/time authorization, production wire transport, public student/under-18 or EEA release, Next.js route/UI wiring, branch merge and deployment.
- **Freeze terminology:** This is a recorded project-level acceptance decision, **not** an actual GitHub protected-branch setting, release tag, merge or restriction on future GitHub edits. Further substantive milestone work requires separate approval.

**Final acceptance decision:** **E4-B3C-E OFFLINE GREEN — 100% USER-VERIFIED, FORMALLY ACCEPTED, AND SCOPE-FROZEN.**

**Live Gemini API trial:** **NOT AUTHORIZED**. Any future attempt requires new specific user consent and independent validation of real model/project eligibility, provider policy, account costs, authenticated identity, trusted clock, durable one-use claim and limited live transport.
