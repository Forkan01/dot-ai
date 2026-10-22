# E4-B3C-N — Restricted Gemini Real-API Adapter (LIVE DISPATCH LOCKED)

**Date:** 2026-10-22  
**Status:** OFFLINE-SAFE N ADAPTER USER-VERIFIED, ACCEPTED AND IMPLEMENTATION SCOPE-FROZEN ON 2026-10-22; LIVE DISPATCH STILL HARD-LOCKED.  
**Branch:** `feature/e4b3c-n-restricted-live-adapter`  
**Frozen parent:** M documentation-only readiness commit `07b09c881c8bfe944167ab940bc3f38790925bde`, based on accepted L. Last observed baseline **2,942/2,942 tests across 180 files**, successful TypeScript, ESLint, Next.js build and clean synchronized Git.

## 1. User approval and exact scope

On October 22, 2026 the user explicitly said **"yes"** to **implementing a restricted real Gemini trial adapter without executing a Gemini request yet**, while retaining a separate future approval gate for an actual request, API-key access and possible costs. Routine isolated branch, tests and documentation are also allowed under standing development approval.

This milestone adds **exactly three paths**:

1. `lib/exploreGeminiSingleTrialAdapter.ts` — strict E-stage request-byte validation, sanitized offline preview and native response diagnostic, and private dormant HTTPS transport code against Google's stable Interactions v1 endpoint.
2. `tests/e4b3cNRestrictedSingleTrial.test.ts` — 12 new non-network tests guarding the adapter contract and fail-closed trust boundary.
3. `docs/e4b3c-n-restricted-live-adapter.md` — this specification and verification guide.

No previously accepted C–L source or tests, M documentation, existing DOT API routes/client UI, dependencies, secrets, environment, account configuration, billing, network permissions or deployments change. No API key is requested, read, generated, tested or stored in this milestone.

## 2. Google interface confirmed from public documentation

At this milestone's authoring date the public official docs show:

- Stable API: **`POST https://generativelanguage.googleapis.com/v1/interactions`**.
- Authentication header: **`x-goog-api-key`** and `content-type: application/json`; no key was supplied here.
- Stable named model: **`gemini-3.8-flash`**. This publication does **not** establish access in the user's specific Google project.
- Interactions data storage defaults to enabled; a private trial must explicitly set **`store:false`**, and disable tools, streaming and background execution.
- Published Gemini 3.8 Flash introductory paid-tier price through Dec 31, 2026: $0.75/1M text input and $3.75/1M output tokens, including thinking. Actual billing, free eligibility and quotas depend on the project and are unknown. Model, endpoint, terms and pricing must be rechecked before any live request.

Sources:  
https://ai.google.dev/api/interactions-api-v1  
https://ai.google.dev/gemini-api/docs/api-key  
https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash  
https://ai.google.dev/gemini-api/docs/interactions-overview  
https://ai.google.dev/gemini-api/docs/pricing

## 3. Implementation and safeguards

### A. `previewRestrictedGeminiSingleTrialOffline(wire)`

Accepts an **already-constructed E-stage synthetic review** but treats it as untrusted. Requires exact 7-field wire shape, `status:"native-wire-reviewed-offline"`, exact SHA-256 digest of canonical body bytes, safe private project-alias syntax and `dispatchAllowed:false`, `liveTransportEnabled:false`. Rejects body byte size above 8,192, prompt length above 800 JS characters, instruction length above 1,200, non-`gemini-3.8-flash` models, unknown fields, oversized generation tokens, tools/storage/streaming/background, non-JSON schema and malformed canonical serialization.

Returns only a **redacted offline preview** with digest, model, fixed deadline 5000ms and `max_output_tokens <= 128`; no request bytes, prompt, account details or authorization. A preview does **not** verify model entitlement or authorize the transport.

### B. `reviewSingleTrialNativeFixtureOffline(wire, fixture)`

Uses the previously frozen **G** native response validator to inspect an injected **fake** Interactions-shaped response. Returns sanitized token accounting or a blocked/redacted reason. All fixture reports retain `synthetic:true`, `providerVerified:false` and `dispatchAllowed:false`. This is not a live usage receipt.

### C. `attemptRestrictedGeminiSingleTrial(input)`

The new public server-oriented dormant entrypoint is **double-locked** in source:

- **Lock 1:** `LIVE_DISPATCH_ARMED = false` is a compile-time declaration, not a caller override or environment toggle.
- **Lock 2:** `trustedLocalTrialAuthorizationAvailable(...)` always returns `false`. It is deliberately NOT a pretend user login or trust upgrade from mock H/J/K artifacts. The future genuine trusted authority plus cross-process one-request state must be implemented and reviewed separately.

**Even valid synthetic E–L packets, fake approval fields, a credential-looking string or a direct function call cannot pass these locks.** In the current build `attemptRestrictedGeminiSingleTrial` always returns `N_REAL_DISPATCH_NOT_AUTHORIZED`, with `networkRequests:0`, `dispatchAllowed:false`, `providerVerified:false`, and never calls `fetch`.

There is **no CLI command to send**, no page/button, no Next.js API route, no imported provider SDK, no public deployment, no account access and no automatic key loading. Do NOT add a real key to tests, source, files, prompts or Git.

### D. Private future-only `sendExactlyOneRequest`

The network transport implementation exists in the adapter module **but has no reachable live path in this revision**. When (and only when) both future independently approved locks are legitimately replaced by trusted server-owned authority and project-wide claim enforcement, it is shaped to:

- Send exactly **one POST**, to the fixed stable Google v1 Interactions URL, with `x-goog-api-key` supplied in process memory by the future local host, never query strings or logs.
- Preserve byte-identical reviewed JSON body, requiring `store:false`, `stream:false`, `background:false`, `tools:[]`, max 128 output tokens and no tools; deadline five seconds.
- Use **zero automatic retries**, redirect `error`, `no-store` caching, omitted cookies and referrer policy `no-referrer`.
- Reject non-200 and non-JSON responses; incrementally read a maximum **65,536 bytes** without logging or returning provider text; parse and sanitize via the previously accepted G response validator.

**Important pending real-safety requirement:** The new dormant code does **not** implement authenticated developer consent, trusted server controls, durable atomic one-use claims, cross-restart uniqueness, cancellation accounting or price-specific entitlement checks. A timeout can leave actual server-side execution uncertain. The disabled transport **must never be activated merely by changing a Boolean**; the real authority, durable claim policy, access, price and consent model need an independent security review. Output cap is not a guaranteed monetary billing ceiling, as thinking/processing and project pricing vary.

No real dispatch or provider-response authenticity is asserted by these offline tests. A future real request may uncover provider-native response fields that the synthetic G validator rejects; those would require separately scoped review, not bypass.

## 4. Acceptance gates for Windows

On the Windows development machine, use:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-n-restricted-live-adapter
git status

npx vitest run tests/e4b3cNRestrictedSingleTrial.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

If the branch already exists, `git switch feature/e4b3c-n-restricted-live-adapter` then `git pull --ff-only` instead. Do not run any command with a real Google key or enable a provider test.

**Projected, not yet observed:** focused N **12/12**, full regression **2,954/2,954 tests across 181/181 files**, TypeScript, ESLint, Next.js build, and synchronized Git. On a failure, fix only N files; previously accepted/frozen C–L code and tests are unchanged.

## 5. What happens afterward

Only after all checks are user-verified, mark N accepted/frozen under standing ordinary-development permission. Do **not** arm or exercise live transport until a **separately scoped new explicit consent** covers the chosen Google project, credentials handling, the request content, worst-case acceptable charge, a genuine one-use store and the actual single request. Provider usage/cost cannot be inferred from current test results.

**Disposition: E4-B3C-N RESTRICTED REAL-API TRANSPORT CODE STAGED, LIVE DISPATCH LOCKED; LOCAL TEST VERIFICATION PENDING.**

## 6. User-observed N GREEN verification and scope freeze — October 22, 2026

The user submitted the full Windows PowerShell transcript on `feature/e4b3c-n-restricted-live-adapter`, with:

| Gate | User-observed result |
| --- | --- |
| `git fetch origin` and `git switch --track origin/feature/e4b3c-n-restricted-live-adapter` | Successful checkout and synchronized tracking branch |
| Focused `npx vitest run tests/e4b3cNRestrictedSingleTrial.test.ts` | **12/12 passed** including forged consent, invalid wire, synthetic response and zero network calls |
| `npx tsc --noEmit` | Passed without TypeScript errors |
| `npm run lint` | Passed without reported ESLint errors |
| `npx vitest run` | **2,954/2,954 passed across 181/181 test files**, total duration 57.35 seconds |
| `npm run build` | Successful production build in Next.js 16.3.5 and **7/7 static pages** |
| `git status` | Up to date with remote and clean working tree **before this documentation-only acceptance commit** |

Vitest's native config-loader notice about ESM syntax loaded as CommonJS is informational only; no test/lint/TypeScript/build failure is associated with it.

**Formal disposition under the user's previously stated standing permission for ordinary implementation/testing/documentation:** The **offline-safe, hard-locked N adapter** is accepted and its implementation/test contracts are scope-frozen. `lib/exploreGeminiSingleTrialAdapter.ts` and `tests/e4b3cNRestrictedSingleTrial.test.ts` (12 cases) are now frozen with the accepted C–L files. Future changes to a frozen implementation require explicit scope authorization; no acceptance is inferred for any live or cost-bearing execution.

**Security boundary retained:** `LIVE_DISPATCH_ARMED = false` and `trustedLocalTrialAuthorizationAvailable(...)` returns `false` unconditionally. A fake API key or forged user-approval object cannot dispatch. The adapter contains dormant HTTPS transport code, but no app route/CLI connects it to users and it does **not** access provider credentials, Google account settings, quotas or billing. The N tests do not demonstrate a true authenticated local developer, durable one-use store, provider entitlement, valid current costs or native real provider response semantics. These remain blockers. If a future real request is attempted, an interrupted or timed-out attempt must count as **potentially sent**; it must not be retried.

**Only this N milestone document is modified in the acceptance record.** No code, configuration, dependency, tests, existing DOT route, Git merge, deployment or real Gemini request was changed by this record. A one-call live trial and any key handling still need separate scoped user consent, account verification and a genuinely trusted/cross-restart one-use mechanism.

**Final status: E4-B3C-N OFFLINE-SAFE ADAPTER VERIFIED AND ACCEPTED; REAL GEMINI DISPATCH NOT AUTHORIZED AND DISABLED.**
