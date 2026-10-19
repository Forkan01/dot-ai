# DOT AI — E4-B3 Explore Real-Provider Adapter — Planning Specification v1

**Status (2026-10-19): PLANNING ONLY after formal 100% user acceptance of E4-B2. No E4-B3 RED tests, GREEN implementation, OpenAI credentials, API request, token spending, live route, UI, merge or deployment authorized.**

**Branch:** `feature/e4b3-explore-live-provider-plan` from the formally user-accepted `feature/e4b2-explore-local-mock-http`.

## 1. Decision and primary user goal

DOT AI's immediate Explore pathway aims to turn a natural-language learning request into a **validated, unverified, explicitly reviewed** DOT object explanation or complete candidate E1/E2 lesson. The existing engine, canvas and teaching choreography remain the authoritative visualization layer; an AI model must **never be allowed to apply or render executable scene mutations by itself**.

E4-B1 (100% accepted) builds strict two-mode, mock-only structured-output payloads and validates mock provider responses using E4-A. E4-B2 (100% accepted) puts a **disabled-by-default, localhost-only HTTP security boundary** around E4-B1. E4-B3 proposes a separate, security-reviewed **real-provider transport adapter** — not a new AI scene grammar, and not permission to make an API call.

**Important sequencing:** Split E4-B3 into (A) **entirely offline fake-network verification**, then (B) **live-provider local manual validation**, with a distinct user permission checkpoint *before* any live request or billing. The separate E4-C student preview UI is not part of this milestone.

## 2. Source-reviewed accepted baseline (do not change for planning)

| Accepted source | Present behavior | E4-B3 restriction |
| --- | --- | --- |
| `lib/exploreAiPlanningContract.ts` (E4-A) | Strict explanation/new-lesson semantic contract; parsed output `evidenceStatus:"unverified"` and `requiresApproval:true`. | Keep authoritative validation. Never treat schema compliance as factual verification or accept executable commands. |
| `lib/exploreAiProviderGateway.ts` (E4-B1) | Mock model `mock-explore-v1`; two separate `text.format.json_schema` shapes with nested E1/E2 validation; one injected transport response and review-only proposal. | Prefer a new adapter module that satisfies the existing injected transport boundary; do not put global `fetch`, SDK, secrets or env lookup in accepted B1. |
| `lib/exploreAiMockHttp.ts` (E4-B2) | Body ≤4096 bytes, trusted 2-mode client intent, localhost/same-origin POST, development guard, isolated sanitized HTTP statuses and no-store output. | Keep separate mock boundary unchanged. Do not insert an implicit live default into it. |
| `app/api/ai/explore/route.ts` (E4-B2) | `DOT_EXPLORE_AI_LOCAL_ENABLED === "true"` and `NODE_ENV === "development"`; server-owned lesson resolver; **no default transport**. Returns 403 disabled, 503 when locally enabled without a transport. | Leave as-is until distinct routing/activation plan and explicit permission. Never reuse the generic T21 `DOT_AI_LOCAL_API_ENABLED` flag. |
| `lib/openAiPlanGateway.ts` + `app/api/ai/plan/route.ts` (T21) | Existing Responses-style fixed URL/timeout/JSON-shape pattern, but for primitive `dot-ai-plan` scripts. | Source-reference its infrastructure defenses only; do not send Explore proposals to T20/T21 parser or change T21 route. |
| E1/E2/E3, `StudentExplore.tsx`, `SolarSystemCanvas.tsx`, Infographic/Studio | Authored visual semantics, one canvas/renderer/RAF, frozen other modes. | No new client panel, edit/apply, inside-object physics, dot-array model I/O, deployment or frozen-mode changes. |

Verified E4-B2 acceptance evidence: **64/64 focused tests** following lint cleanup, **ESLint 0 errors and 0 warnings, TypeScript clean and synchronized Git** after cleanup; **2,514/2,514 full regression tests in 153 files and successful Next.js build with 7/7 static pages** before the final test-only lint correction (not rerun afterward). The user expressly approved formal acceptance.

## 3. Proposed E4-B3A: offline real-provider transport adapter (separate RED/GREEN approvals)

Proposed new pure server-side module name, **not yet created**: `lib/exploreOpenAiTransport.ts`.

Its eventual interface should accept the **already validated E4-B1 structured-output payload**, plus **server-held fixed configuration** and an **injected fake HTTP implementation** for offline tests. The existing type `ExploreAiMockProviderTransportV1` can be used as the provider-boundary callback shape if this does not weaken model identity checks; the exact TS types will be finalized before RED.

- **Real model selection:** the E4-B1 `model:"mock-explore-v1"` is only a mock label. The adapter must use a **server allowlisted real model** and never trust a caller-supplied model, endpoint, model name or header. Do not silently make any mock payload live merely by replacing a string in an accepted client-facing route.
- **Request shape:** preserve B1's separate static system and untrusted user messages; `text.format.type:"json_schema"`, per-mode exact schema name, `strict:true`, no tool calls, `store:false`, finite max output budget and bounded input. Check provider/model capability against current official docs and tests at implementation time.
- **Fixed provider origin:** the only intended URL is the official OpenAI Responses endpoint. No arbitrary URL, proxy target, redirect, browser-origin API key or `fetch` import into accepted B1/B2 or components.
- **Bounded network behavior:** explicit finite timeout/abort, bounded streamed/advertised response bytes, no unbounded `Response.text()` consumption, safe JSON decoding, reject non-2xx without reflecting provider error bodies, reject redirected responses and unsupported content types. Strict handling for 429, 5xx, refusal, partial/incomplete, duplicate content, tool calls, invalid or oversized JSON. **No automatic retries** that could generate repeat charges.
- **Preserve validation:** the transport returns only a Responses-shaped `unknown` to E4-B1, which must still validate one completed assistant `output_text` and call the accepted E4-A preview. Never bypass B1 even if a real model claims content is `verified`.
- **No global HTTP in first offline phase:** only the **injected test HTTP function** may be invoked in RED/GREEN simulations; no credential, environment flag, live provider request, network activation or user-visible UI.
- **No key values in source/tests:** fake credentials in tests must be clearly fake, never real secrets. Real credentials, if ever approved, must be read server-side from an ignored local environment config; do not print, log, commit or transmit to browser. Avoid weakening `.gitignore`.
- **Privacy:** prompts can contain untrusted student-entered text. In a later approved live call, transmitting a prompt to a provider is a privacy/cost decision; require user consent and disclose what contextual lesson information is sent. No hidden raw-prompt/error-body logging.

RED test plan (requires separate authorization): exact two-mode serialization; no user model override; fixed URL + auth only to injected fake fetch; capped size/output; fake abort/timeout; 429/500/refusal/incomplete/invalid JSON; schema nesting/compatibility; zero global `fetch` calls; no retries; key never in response or logs; accepted source untouched. Intentionally failing RED should be real behavioral failures, not import/setup errors. After separate GREEN approval, implement and run focused + full regression, ESLint (zero warnings), TypeScript, production build, clean Git and source diff review.

**Do not claim an actual schema/model combination is provider-compatible based on mocks alone.** Structured Outputs uses a supported JSON Schema subset; model support and schema compatibility must be checked when selecting the actual model. An offline strict-schema test confirms the outgoing structure only, not successful or factual model behavior.

## 4. Proposed E4-B3B: first live local provider call (separate *specific* opt-in)

A successful mock-backed adapter does **not** authorize real token spending. Before a single live request, ask the user specifically to approve all of:

1. **Model and price:** the chosen, currently supported structured-output model, provider pricing and budget. Do not assume ChatGPT Plus covers API usage. Present a current per-call cost estimate, maximum output/input assumptions, and a chosen very small one-time spending ceiling; never invent pricing.
2. **Dedicated local-only enablement:** separate, explicit `DOT_EXPLORE_AI_LIVE_ENABLED` gate, `NODE_ENV === "development"`, exact localhost/Origin restrictions and permission to make exactly **one** human-triggered test request. The existing E4-B2 route should **not** silently become live when the mock flag is enabled. Public deployment must still deny.
3. **Credentials:** server-only project credential; secret ignored by Git and never included in responses, logging or the browser bundle. The user must explicitly arrange/configure this; do not request that an API key be pasted into chat.
4. **Hard spending and abuse limits:** finite input/output tokens, local single-request admission gate, concurrency limit, abort/timeout, **no retry**, negative status refusal, usage metering and a fail-closed budget design. Do not claim an application-local setting prevents all charges without provider-side enforcement.
5. **Privacy and approval:** human confirms that selected prompt/semantic context may be sent externally; proposal remains unverified, review-only, no persistence, no scene/apply call.

Production/public website work requires **a third distinct authorization** and proper authentication, persistent per-user rate limits, usage quotas, cost circuit breakers, abuse monitoring and deployment/security review. Development loopback checks are not sufficient production access control.

## 5. E4-C and product roadmap remain separate

E4-C, if user-approved separately, will introduce a student-friendly **review pane** for Explore explanations and proposed full lessons, with explicit confirmation before changes. It should preserve the minimalist ChatGPT-like Explore workspace, guided visual learning, one dot engine, existing authored fixtures and current E3 camera/animation semantics. Do not build E4-C UI during E4-B3 planning or imply that the mock-only route already has a student-facing provider workflow.

Studio/Presentation and Infographic feature work remain frozen; no dependency on E4-B3 should force modifications to them.

## 6. Approvals and verification gates

| Checkpoint | Authorized now? | Expected activity |
| --- | --- | --- |
| Formal E4-B2 acceptance | **Yes — completed** | Documentation-only acceptance on E4-B2 branch. |
| E4-B3 planning (this document) | **Yes — planning only** | One new specification in a child branch. |
| E4-B3A spec + deliberately failing RED tests | **No — ask next** | New isolated branch; offline tests and inert implementation boundary only. |
| E4-B3A GREEN implementation (offline) | **No — separate permission after RED** | Fake-fetch/test-only adapter; no real network. |
| E4-B3B first billable live test | **No — explicit and specific future permission** | Only if model, price, privacy, credentials and one-request budget approved. |
| E4-C client UI, merging, deploying, public access | **No** | Separate user permission and reviews. |

The expected full E4-B3A regression baseline starts at the accepted **2,514 tests in 153 test files** and increases by the actual new test count. Do not fabricate a test count or claim local execution for a docs-only branch.

## 7. Definition of done for this PLANNING milestone

The GitHub diff from accepted E4-B2 should show **one new Markdown file only**. No changes to `lib/`, `app/`, tests, package dependencies, route guards or credentials; no test runs, mock provider invocation, network request, key setup, merge or deployment needed. End with a request for **separate explicit E4-B3A RED-spec/test authorization** and wait.

## 8. Official provider documentation to revalidate before code or live model choice

- [OpenAI Responses API reference](https://developers.openai.com/api/reference/resources/responses)
- [Structured Outputs guide](https://developers.openai.com/api/docs/guides/structured-outputs)
- [Production best practices](https://developers.openai.com/api/docs/guides/production-best-practices)
- [Current API pricing](https://openai.com/api/pricing/)

These links are future verification sources, not evidence of a real API test or an approved model selection.
