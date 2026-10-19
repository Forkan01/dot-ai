# DOT AI — E4-B3B First Live Explore Provider Test — Planning Specification v1

**Status (2026-10-19): PLANNING ONLY, EXPLICITLY USER-AUTHORIZED. E4-B3A offline adapter is formally 100% user-accepted. NO E4-B3B RED TESTS, GREEN CODE, API KEYS, REAL PROVIDER REQUESTS, TOKEN SPENDING, ROUTE ACTIVATION, UI CHANGES, MERGE OR DEPLOYMENT AUTHORIZED.**

**Branch:** `feature/e4b3b-explore-first-live-test-plan`, created from formally accepted `feature/e4b3a-explore-offline-provider-red`.

## 1. Goal, boundary and nonnegotiable acceptance

E4-B3B, if later specifically approved, will conduct **one manually triggered, local-development-only, minimally priced OpenAI Responses API call** for **one existing authored Explore object explanation**. It is NOT a release, UI feature, user-facing API, model trial batch, lesson replacement, training task or a claim of educational factual accuracy.

This document does NOT activate the API or choose/authorize a live model. Every request would be subject to the accepted E4-A strict educational preview and `requiresApproval:true`. The output remains unverified and never writes, animates, persists or replaces DOT's authored scenes.

This is a multi-gate milestone:
1. **Planning** (authorized now): evaluate model, current prices, privacy, security and costs. This Markdown document only.
2. **E4-B3B RED** (separate future user approval): design disabled-by-default live admission, secret handling, token/cost accounting and fail-closed tests with fake network only.
3. **E4-B3B GREEN** (separate future user approval after valid RED): implement server-side safeguards and connection wiring, but **keep live calls disabled and perform no real request**.
4. **First actual live request** (third, specific explicit approval): choose real model and spending limit, confirm project billing/key are user-controlled, explicitly consent to sending a benign prompt, execute exactly one manually initiated request and inspect usage plus validation results. No retries.
5. **Further calls / E4-C UI / production / merge** (each separately authorized): not included here.

## 2. Accepted and frozen baseline

E4-A: `lib/exploreAiPlanningContract.ts` validates one untrusted structured educational proposal and requires explicit human review.

E4-B1: `lib/exploreAiProviderGateway.ts` generates strict per-mode JSON schemas and allows only one completed assistant output, revalidated by E4-A. The payload model label `mock-explore-v1` is **not a production model**.

E4-B2: `lib/exploreAiMockHttp.ts` plus `app/api/ai/explore/route.ts` implement a distinct **local-only disabled-by-default HTTP mock boundary**. Its `DOT_EXPLORE_AI_LOCAL_ENABLED` flag must never start a real model; the route has no provider transport even if the mock flag is opted into development.

E4-B3A: `lib/exploreOpenAiTransport.ts` provides an **injected HTTP-only, tested-offline transport**, with a server-fixed Responses URL, schema and context verification, one call, response bounds, timeout, no retries and no implicit `fetch`. Its currently hard-coded `gpt-4o-mini` label is a **provisional offline-test model** and must not be treated as authorizing live use.

Frozen boundaries: all E1–E4-B3A source/tests, existing T20/T21 routes, Infographic and Studio, Explore student UI, one dot/particle canvas and its camera/animation semantics. Do not weaken accepted 2,559 tests in 155 files or change those modules during this planning stage.

**E4-B3A acceptance evidence:** User-run focused 45/45, full 2,559/2,559 across 155 files, ESLint zero errors/warnings, TypeScript clean, Next.js build successful with 7/7 static pages, clean Git. Explicit user formal acceptance on 2026-10-19.

## 3. Current model investigation (docs checked 2026-10-19)

Source: [GPT-4o mini model](https://developers.openai.com/api/docs/models/gpt-4o-mini), [GPT-6 Luna model](https://developers.openai.com/api/docs/models/gpt-6-luna), [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [Responses create reference](https://developers.openai.com/api/reference/resources/responses/methods/create) and [current pricing](https://developers.openai.com/api/docs/pricing).

- The previously simulated **`gpt-4o-mini`** is marked **Deprecated** in the currently retrieved model catalog. Its existing hard-coded offline test model name must remain unchanged until a separately authorized migration and compatibility testing. **Do not launch a live request against it by mistake.**
- Candidate for a future minimal expense trial: **`gpt-6-luna`**. Current docs list **Responses API** and **Structured Outputs** support, with text token prices **USD $0.10 per 1,000,000 input tokens** and **USD $0.50 per 1,000,000 output tokens**, standard processing, short context; optional regional processing, Fast service tiers and changed prices may affect totals. **Proposed candidate only, not approved to use**.
- For a first E4-B3B trial, **existing-object explanation** is smaller and easier to inspect than a complete E1/E2 new-lesson proposal. Proposed topic: `circuit-components` fixture and object `switch`, with benign instruction "Explain the switch in this circuit." The server must own lesson/semantic context; no dot arrays, private files, browsing or user identifiers are transmitted.
- **Before even a single real call**, revalidate the *exact* model identifier, account entitlement, strict JSON schema compatibility (including nested required keys, `additionalProperties:false`), reasoning/token budgeting, response shape and current price against live documentation. The offline simulation did **not** prove model/schema compatibility or factual correctness.
- Any later model migration must preserve accepted E4-A/B1/B2 semantics and requires separate RED and GREEN approvals; do not silently alter E4-B3A model fixtures.

### Illustrative one-request price worksheet (not a quote, not authorization)

At the published **GPT-6 Luna standard text rates**, assuming **2,000 uncached input tokens** and the accepted **4,096 max output tokens**, a simple maximum-rate illustration (ignoring regional/service premiums or other billed features) is:

```text
Input:   2,000  × $0.10 / 1,000,000 = $0.000200
Output:  4,096  × $0.50 / 1,000,000 = $0.002048
Total:                              $0.002248
```

This is **USD ~0.23 cents** under the specific assumptions, not an actual bill, charge guarantee, guaranteed output length, model endorsement, approved budget or a server-enforced ceiling. Actual tokens and model processing could differ; hard input token limits are not yet part of the accepted B3A adapter. As a *planning placeholder*, a single-call target under **US$0.01** would be sensible only if the actual model, service tier, measured token size, output cap and available billing controls are separately approved. Never claim setting a local estimate guarantees provider-side spend.

Do **not** build a feature that silently issues many calls due to empty/refusal/malformed results. No retry, including after network timeout (the provider may already have processed the request).

## 4. Planned security, cost, privacy and consent safeguards

### Prior to live RED design

- Keep the live adapter **separate** from the accepted mock-only route; `DOT_EXPLORE_AI_LOCAL_ENABLED` alone must never enable a real request. A new `DOT_EXPLORE_AI_LIVE_ENABLED` flag alone is insufficient: require all of **dev runtime**, exact 127.0.0.1/localhost bound address, same Origin and Host, human confirmation of one call, a server-side one-shot admission gate, correctly scoped secret, input/output ceiling, and configured spending protections. Prefer a dedicated guarded internal function or separate endpoint rather than secretly reusing or broadening B2.
- **Production, LAN and public access must always deny** regardless of flag. Local origin checks are not production authentication.
- Account-specific provider credentials must be created and provided **by the user only**, through ignored server-only secret configuration (e.g. `.env.local` when authorized). Never ask for a key in chat, commit it to Git, print it in PowerShell logs or bundle it into the frontend.
- Create/choose a separate minimal-permission development API project. Check the **actual** account-level and project-level usage and **hard spend limits** in the provider platform before live usage. A spend **alert** is not a hard stop. Monthly project/org hard caps and per-request one-shot gates serve different purposes. Account/project permissions, model access and billing may vary.
- **Server-side hard request admission:** at most one request on explicit user action, no retries, fixed model and official URL, bound max output (4,096 or lower if feasible), conservative bounded **input tokens** and byte count, no tools, no storage, finite timeout, one request in flight and fail-closed on disconnect/ambiguous completion.
- **Metering:** inspect actual response `usage` and model identity in a private local-only diagnostic after success; do not send account IDs/keys/prompt bodies or logs to the browser. The B3A adapter intentionally strips `usage` when returning a proposal, so a separately approved billing-safe metering/receipt path must be designed; do not infer cost from text length or weaken B1 output isolation.
- **Privacy and data minimization:** show the exact benign prompt and semantic context to be sent, ask user to approve transmitting them to an external API. No personal/university/business/private text, uploaded user files, raw DOT particle groups, keys, or account data. Decide retention / data residency needs before any actual request.
- **Strict semantic review:** force one completed Responses message, no tool/refusal/incomplete, strict B1 output schema and E4-A validation. Mark any educational claim **unverified**, display only a preview, never auto-save or render unreviewed geometry.
- **Quality check after one live call:** did the real model accept the exact nested schema? Was output completed and valid? Did E4-A bind the real `switch` object and require approval? Was usage available without leaking secrets? If no, **stop; do not retry** pending new user permission and diagnosis.

### Tests to design in a separately authorized RED phase

- Default disabled and no secret, bad/mismatched Origin/Host or non-dev runtime reject **before** the real adapter is invoked.
- Fake-network-only tests for user-denied consent, double clicks/concurrency, request budget exceeded, one-shot consumed, missing usage, overlong input, unsupported model, malformed/rejected schema, secret absent or leaked, provider 429/5xx/timeout/refusal, cancellation, errors and no retry.
- Enforce the honest distinction between **provider response accepted** and **proposal accepted by E4-A**; neither alone means the factual explanation is verified.
- Verify no test import can contact a real provider, no browser imports an API key, and no `fetch` fallback can bypass the injection boundary.
- No modifications to previous accepted tests, renderer, client UI, B2 mock flags or Studio/Infographic.

## 5. Manual first-live-call runbook — DRAFT ONLY, NOT TO EXECUTE

1. Obtain specific user authorization for RED and later GREEN **before any code**. Complete fake-network regression and source review; user runs full lint/TypeScript/build. Leave the live flag disabled.
2. Recheck current model catalog, structured-output support, price and restrictions. Record model identifier, context/token caps, service tier, price worksheet and proposed maximum charge. The user explicitly approves this exact model, the currency amount and whether to use a real credential.
3. Confirm project-only API key is provisioned privately, limits reviewed, local server binds to **127.0.0.1** and a separate live enablement/one-shot guard exists. Do not turn on the existing B2 mock flag to get a live response.
4. Preview exact to-be-transmitted prompt and authored semantic lesson context. Request a **distinct human confirmation immediately before the one call**.
5. Execute at most one manually triggered POST to the official Responses endpoint; no hidden automatic or repeated request. Stop if the provider refuses, schema fails or network times out.
6. Record only model, token usage, timestamp and a sanitized outcome in a local-only diagnostic, if explicitly authorized. Inspect the unverified proposal using accepted B1/E4-A rules; never apply to scenes.
7. Immediately disable the live flag, confirm no background requests, verify usage/spend through the platform, and wait for the user's separate next-step approval.

**Warning:** The existing offline B3A typed `httpClient` can be given a real HTTP function by future developers; this document is a permission and development boundary, *not a technical substitute* for new gates protecting a live integration. No code from this plan has implemented those gates yet.

## 6. Future authorizations and definition of done

| Milestone | Current status | Explicit permission required |
| --- | --- | --- |
| E4-B3A offline provider adapter | **100% user-accepted** | Frozen. |
| E4-B3B planning (this file) | **Authorized and completed when committed** | No runtime changes. |
| E4-B3B RED spec + failing tests | **Not authorized** | Separate yes for only new isolated RED files and simulated HTTP. |
| E4-B3B GREEN, live safeguards implemented but disabled | **Not authorized** | Separate yes after user-run RED. |
| One real live call with an actual key | **Not authorized** | Specific approved model, prompt/privacy, budget, credentials, single-call activation. |
| Follow-on API calls and broader testing | **Not authorized** | New explicit limits and authorization. |
| E4-C student UI, public hosting, merges | **Not authorized** | Separate product/security/user approval. |

Planning completion must show **one new Markdown file only** relative to accepted E4-B3A. No tests, source, route, dependencies or configuration changes, and **no API traffic**.

## 7. Documentation reviewed (October 19, 2026)

- [GPT-4o mini model listing — deprecated](https://developers.openai.com/api/docs/models/gpt-4o-mini)
- [GPT-6 Luna model features and USD input/output pricing](https://developers.openai.com/api/docs/models/gpt-6-luna)
- [Structured Outputs: schema restrictions and refusal handling](https://developers.openai.com/api/docs/guides/structured-outputs)
- [Responses API reference](https://developers.openai.com/api/reference/resources/responses/methods/create)
- [Rate limits and hard spend limits](https://developers.openai.com/api/docs/guides/rate-limits)
- [Production best practices and secret management](https://developers.openai.com/api/docs/guides/production-best-practices)

All models, prices and policy settings must be rechecked at the actual live-call authorization; these October 19 findings do not grant that authorization.
