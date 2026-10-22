# E4-B3C-M — Gemini Single-Call Trial Readiness Review (NO LIVE ACTION)

**Date:** October 22, 2026  
**Status:** DOCUMENTATION-ONLY AUDIT STAGED; REAL GEMINI TRIAL NOT AUTHORIZED, NOT RUN  
**Branch:** `feature/e4b3c-m-live-trial-readiness-review`  
**Frozen parent:** E4-B3C-L accepted verification commit `aeeed59628ebacae80d2214a9bc832d1bd21447f`, itself based on verified E4-B3C-K. Last user-observed baseline: **2,942/2,942 tests across 180 files**, TypeScript, ESLint and Next.js build passed, synchronized Git.

## 1. Why this review exists

DOT AI's E4-B3C C–L milestones have extensive offline synthetic request, admission, response and local-demo validation. The successful CLI demo **does not** prove any real Google API call, account identity, project-specific model availability, durable one-use claim, model output quality, or cost. Another near-identical mock contract would not resolve those missing prerequisites.

The user granted standing approval for ordinary non-sensitive DOT AI improvements without repetitive confirmation questions. This approval permits **this isolated research/specification review** but does **not** authorize authentication or secret access, real provider requests, any provider billing/account change, deployment/publication, merging, or modifications to frozen C–L implementations and tests.

**Exactly one new file (this document)** is created on a fresh branch from the accepted L commit. No package, code, tests, routes, API keys, cloud credentials, infrastructure or payment-related settings change.

## 2. Current public Gemini documentation snapshot

These are **public, external, time-sensitive documentation observations** as checked October 22, 2026. They describe Google's published interface, **not the user's account** or the actual availability of a model to their key.

| Topic | Published observation | What is still unverified |
| --- | --- | --- |
| Model identifier | Google's model list currently identifies `gemini-3.8-flash` as a stable Gemini model. This happens to match the **synthetic fixture label** already used in DOT E4. | Real entitlement, availability, region, project quota and actual response for the user's API project |
| Preferred API | Google's Interactions API overview says it has been generally available since June 2026 and is recommended for new projects. | Exact account/model supported feature combination in the selected project |
| Stable REST endpoint | Google's documented stable v1 create endpoint is `POST https://generativelanguage.googleapis.com/v1/interactions`; the reference also has a v1beta variant. | Actual authorization, HTTP status/headers and response contract under the user's project |
| Privacy defaults | Interactions default to stored state; explicit `store:false` opts out. The project should also disable streaming, background and tools for a simple local trial. | Provider-side data handling under the user's selected tier and agreements |
| Gemini 3.8 Flash public standard pricing | As currently published, standard paid tier text input costs **$0.75/1M input tokens** and output (including thinking tokens) **$3.75/1M output tokens** through Dec. 31, 2026; prices are slated to change Jan. 1, 2027. Published free-tier input/output is shown as free for eligible use. | The user's tier, region, quotas, free eligibility, actual token amounts, billing status and actual charges (which must never be inferred from the fixture) |

**Primary official references (recheck shortly before any real call):**

- Model names: https://ai.google.dev/gemini-api/docs/models
- Interactions overview, `store:false`, retention: https://ai.google.dev/gemini-api/docs/interactions-overview
- Stable v1 API method and body schema: https://ai.google.dev/api/interactions-api-v1
- Current Gemini API pricing: https://ai.google.dev/gemini-api/docs/pricing
- Model release/deprecation notices: https://ai.google.dev/gemini-api/docs/changelog

No request to `generativelanguage.googleapis.com` has been issued by this review. Google documentation being public does not imply DOT is connected to a Google project.

## 3. Unresolved engineering and trust boundaries

| Gate | Current verified state | Remaining work before real use |
| --- | --- | --- |
| DOT-generated request shape | Prior stages E/I validate **synthetic** body and SHA-256 request fingerprints | Evaluate authentic provider body serialization against the stable v1 API, schema and response on a tightly controlled test |
| Trusted developer identity | H/J validate caller-injected **mock identity and fake policy** only | Establish a real developer-only control and trusted server-owned identity/binding, not a caller-forgeable fixture |
| Project claim and replay prevention | J/K use an injected mock callback or in-memory Set | For a production-enforceable exactly-once policy, implement true atomic durable project claim, recovery and uncertain-write handling. A local one-off manual trial is not a substitute for this guarantee |
| Actual API key | No provider credential read or stored in accepted code | Obtain user-selected credentials safely in the real server environment only after explicit scope authorization; never paste keys into chat, code, git, browser client, logs or report |
| Entitlement and quota | `gemini-3.8-flash` is currently in published model docs | Confirm **specific account/project** access, billing tier, quotas, permitted region and current rate limit before attempting one request |
| Budget and permissions | Zero provider transactions from synthetic demo; no live charging | Set agreed **maximum total requests: 1**, output cap, timeouts, zero retries, tools disabled, `store:false`, stream/background disabled; confirm price and any billing settings without auto-enabling them |
| Real provider response | Frozen G/I/K and L accept fake Gemini-shaped envelopes | Verify native production shape, redaction and provider-reported usage with one observed, approved trial; abort on unexpected schema, status, tools or side effects |
| App/user traffic and deployment | No new UI/Next.js routes have been added by E4-B3C K/L | Keep real trial wholly separate from general-user Explore/Infographic request handlers and public hosting until separately approved |
| Product value | Current result is a local text/JSON diagnostic | After approved live trial, adapt a validated answer into a correct, editable DOT scene and visually evaluate in Explore/Infographic, on a new isolated branch |

**Safety principle:** The synthetic flags `dispatchAllowed:false`, `realIdentityVerified:false` and `durableStorageVerified:false` cannot be upgraded to real authorization by merely passing the current mock tests. Live provider access requires **a genuinely new explicitly reviewed authority and transport boundary**, not relabeling or weakening E4-B3C frozen guards.

## 4. Recommendation for the next substantive milestone

**Next implementation candidate:** a **strictly local, developer-only single-call trial harness**, isolated from the frozen E–L modules and ordinary Next.js application routes. This is **not yet approved for implementation or execution where it accesses keys or performs provider network requests**. Design should be reviewed separately for genuine auth/one-use/cost guard requirements before connection.

Suggested *future* staged path:

1. Confirm an actual target Google project, chosen model and current project entitlement/quotas/cost; design a trusted local developer-only run control, secure key injection and a hard **one-request lifetime** limit. Existing fake K claims cannot enforce that limit across machine restarts.
2. Specify the real transport body, v1 endpoint version, deadline (<=10 seconds), disabled tools/stream/background/storage, bounded output, and **no automated retries**. Verify static payload and dry-run decision entirely offline first.
3. Present user a concrete one-call consent gate: specific project, model, prompt category, ceiling, fee tier and privacy choices; require explicit approval and no silent credential acquisition.
4. Only after that consent, exercise one monitored request in a private server-side/local execution context; redact the native response, record provider usage/cost facts without leaked prompts or keys; abort if required gates cannot be satisfied.
5. Revisit a *separate* production interface and DOT scene conversion once the live result is verified. No public demo, production endpoint, multi-request load or autonomous payment change is implied by a trial.

Do not silently use `npm run dev` as a substitute for these controls: it starts DOT's existing app and is not evidence that Gemini transport is enabled.

## 5. Current review verdict

**Documented public API readiness:** model identifier, endpoint and pricing published by Google. **Actual DOT live-readiness: BLOCKED** by unknown account/project entitlement, no trusted developer authority, no real durable one-shot enforcement, no authorized credential handling, and no user-approved real provider request.

**Action taken in M:** documentation-only analysis on an isolated branch. No new test count is claimed: the inherited accepted baseline remains **2,942/2,942 across 180 files** until further implementation is actually tested. No real Gemini usage or billing action was executed.

**Future permissions:** Continue non-sensitive offline planning/development automatically under the user's standing approval. Pause for narrowly scoped express authorization before accessing real credentials, making live requests, changing billing/account settings, modifying frozen code, merging or deploying.
