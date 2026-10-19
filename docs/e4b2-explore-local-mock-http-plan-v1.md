# DOT AI — E4-B2 Local Mock Explore HTTP Boundary — Planning Specification v1

**Status (2026-10-19): USER-APPROVED PLANNING ONLY. E4-B1 is formally 100% accepted. No E4-B2 RED tests, GREEN code, new HTTP route, environment flag or mock transport is staged yet. No real provider, credentials, token spending, UI wiring, merge or deployment.**

**Branch:** `feature/e4b2-explore-local-mock-http-plan` — created from accepted `feature/e4b1-explore-mocked-provider-gateway`.

## 1. User goal and exact scope

E4-B2 is the **local-only, disabled-by-default HTTP boundary for E4-A Explore learning proposals**, using the fully accepted **E4-B1 mock gateway** to produce an **unverified, human-review-required preview** for either:

- `explain-object` — an AI-like suggested explanation of one **real object in one trusted authored Explore fixture**.
- `propose-lesson` — a proposed **new, complete E1 lesson plus E2 viewpoints and teaching sequence** to review, not automatically install.

The purpose of this milestone is to exercise a realistic *browser → server → offline mock → E4-A validated preview* path while creating **zero real provider access**. The endpoint must not update scenes, camera, dots, storage, user data, canonical lesson teaching, live particle groups or account settings. It must not introduce a new user interface; E4-C will own preview/approval UI under a separate future gate.

**User approval covers planning only.** The developer must obtain separate user authorization for (a) E4-B2 specification/RED test staging, (b) GREEN implementation, (c) any local opt-in demonstration if not already authorized, and eventually (d) real provider and public deployment. A test that passes is not automatic authorization for any of those steps.

## 2. Frozen accepted foundation (source-reviewed)

| Existing module | Reuse / non-negotiable boundary |
| --- | --- |
| `lib/exploreAiPlanningContract.ts` (E4-A) | Accepted strict typed request, parse and review-only preview; `evidenceStatus:"unverified"` and `requiresApproval:true`. Do not reimplement its lesson/object semantics or mark claims verified. |
| `lib/exploreAiProviderGateway.ts` (E4-B1) | Accepted `buildExploreAiMockPayload(input,resolver)` and `previewExploreAiMockProvider(input,{transport,resolveLesson})`; required injected mock Responses-envelope transport, fixed `mock-explore-v1`, no network fallback; exact E4-A preview result. Do not add `fetch`, API keys or SDK inside this accepted module. |
| `lib/exploreLessonFixtures.ts` | Only known authored fixtures: `sun-earth-motion` and `circuit-components`. Server resolves exact IDs; never receive lesson, scene, particle arrays or schema from HTTP client. |
| `lib/aiPlanHttp.ts`, `app/api/ai/plan/route.ts` (T21) | Reuse **patterns**, not imports: loopback + same Origin, explicit development-only opt-in, bounded streaming JSON, sanitized errors, `Cache-Control:no-store`. Never broaden or automatically activate the existing T21 endpoint. |
| `components/StudentExplore.tsx`, `components/SolarSystemCanvas.tsx`, `app/infographic`, `app/studio` | Frozen. No E4-B2 imports, UI controls, extra canvas/RAF or client-side route calls. |
| `tests/e4aExploreAiPlanningRequest.test.ts`, `tests/e4aExploreAiLessonProposal.test.ts`, `tests/e4b1ExploreMockProviderPayload.test.ts`, `tests/e4b1ExploreMockProviderBoundary.test.ts` | Immutable accepted regression suites (61 + 74 = 135). Do not weaken or edit to accommodate HTTP behavior. |

Accepted verification evidence: **74/74 E4-B1 focused after lint cleanup**, **2,450/2,450 full suite in 151 files** and **production Next.js build with 7/7 static pages** before final test-only lint cleanup; **ESLint 0 errors and 0 warnings, TypeScript clean, Git clean** after cleanup. User explicitly accepted E4-B1.

## 3. Proposed E4-B2 interface and execution path (NOT IMPLEMENTED)

Proposed HTTP path: **`POST /api/ai/explore`**, separate from the existing **`/api/ai/plan`** and **`/api/ai/infographic`**.

Proposed new modules, **only after separate RED approval**:

1. `lib/exploreAiMockHttp.ts` — testable, server-side HTTP handler with injected dependencies; no global provider calls.
2. `app/api/ai/explore/route.ts` — minimal server-only Next.js route; explicitly disabled outside local development and by default.
3. `tests/e4b2ExploreMockHttp.test.ts` — RED bounded input, rejection/headers/safety and preview tests.
4. `tests/e4b2ExploreMockRoute.test.ts` — RED route enablement, no-secrets/no-network and accepted-source isolation tests.
5. `docs/e4b2-local-mock-http-contract-spec-v1.md` — separately approved detailed RED implementation contract.

Do not create these files during *this planning-only milestone*. Final exact module names and number of tests are not locked until RED specification review; do not report a fabricated test count or GREEN projection beyond the accepted 2,450 baseline.

```text
Potential future local browser client (NOT wired in E4-B2)
  JSON POST with {mode,prompt,lessonId,objectId} or {mode,prompt}
            |
            v
NEW E4-B2 local-only HTTP handler (NOT YET CREATED)
  disabled-by-default flag + development + loopback + Origin guards
  bounded JSON, exact intent envelope, trusted fixture lookup
            |
            v
Accepted E4-B1 previewExploreAiMockProvider
  required offline, fixture-owned mock transport (NO fetch/no keys)
  strict mode-specific JSON schema and one completed mock output
            |
            v
Accepted E4-A previewExploreAiPlanningResponse
  validated unverified proposal + requiresApproval=true
            |
            v
HTTP 200 {proposal,requiresApproval:true,warning}
  Cache-Control:no-store; no state changes
```

### Proposed HTTP input contract

For `explain-object` client sends exactly:

```json
{"mode":"explain-object","prompt":"Explain the switch.","lessonId":"circuit-components","objectId":"switch"}
```

For `propose-lesson` client sends exactly:

```json
{"mode":"propose-lesson","prompt":"Show how a simple conceptual circuit works."}
```

No optional client settings, URLs, model ID, `systemInstruction`, `scene`, `lesson`, `viewpoints`, `sequence`, `dotCounts`, `groups`, commands, token limits, tool calls, authorization headers-as-data, `autoApply` or `approved`. Reject unknown fields and missing fields with a **400**, without invoking even the mock transport.

Requests must meet E4-A's **1–1,000-character prompt** and safe ID/binding validation. For existing objects, the **server-owned resolver** retrieves one of the two allowlisted fixtures and validates the true object identity. For new lessons, resolver must **not be called** and no accepted fixture may be serialized into a model prompt.

### Proposed HTTP security guards

All checks must occur **before** any mock transport invocation:

- **Deny by default:** enabled only when a **separate `DOT_EXPLORE_AI_LOCAL_ENABLED === "true"`** opt-in and **`NODE_ENV === "development"`**. Do not reuse T21 `DOT_AI_LOCAL_API_ENABLED`. A production build/runtime always rejects, even with flag set; do not depend on security by obscurity or an omitted frontend link.
- **Local-only URL:** exact HTTP scheme and `/api/ai/explore` pathname; hostname one of loopback `127.0.0.1`, `localhost`, `[::1]` where URL normalization permits. Reject remote host, userinfo, query, fragments, protocol downgrade/unexpected scheme and host mismatch.
- **Same-origin browser:** require an `Origin` exactly equal to request URL origin, even for loopback; compare `Host` if provided; reject mismatched `Sec-Fetch-Site`, `X-Forwarded-Host` or `X-Forwarded-Proto` values. Do not return permissive CORS headers or expose an open server-side proxy. These checks are **local development safeguards, not public user authentication**.
- **Method & media:** POST only, `Content-Type: application/json` (allow standard charset parameter). Refuse GET/PUT/PATCH/OPTIONS and text/form content before consuming the body.
- **Request body:** maximum **4,096 bytes** total (sufficient for bounded two-intent JSON), enforce both declared `Content-Length` and actual UTF-8 stream bytes with early cancellation; invalid UTF-8, malformed/empty/nonobject JSON and oversized bodies fail closed. No unbounded `request.json()` read.
- **Per-request operation:** at most one B1 mock preview, no retry, no cached proposals, no persistent scene writes, no arbitrary user-defined transport/resolver and no network fallback. The handler takes server-owned/test-injected dependencies only; it must never accept mock responses supplied by client or trust raw client-authored lessons. Client cannot choose environment, model, provider, endpoint or approval state.
- **Response:** strict JSON `200` body with exactly `{proposal,requiresApproval:true,warning}`. If model-like text is malformed, return generic error without response details, payload echo, trace, secret or untrusted markup. Suggested error status groups: **403** disabled/remote/origin, **405** method, **415** MIME, **413** body overlimit, **400** invalid body/intents, **503** no local mock available, **502** mock provider/result rejected. Exact tests fix consistent ordering and stable messages at RED stage.
- **Headers for every status:** `Cache-Control:no-store`, `Vary:Origin`, `X-Content-Type-Options:nosniff`; never expose arbitrary provider headers, account tokens, raw prompts, transport stack traces, or a browser-readable real-model gateway.

**Local demonstration design (separate later approval):** If desired after mock handler GREEN, a *server-owned deterministic fixture* may manufacture Responses-shaped mock replies for both supported intents, with B1 and E4-A revalidation. It must not invoke `fetch`, OpenAI SDK or token billing, and it must not become a generic public mock-proxy. A never-configured local mock should return **503**, not silently fall back to global `fetch`. Explicitly approve enabling it in local dev before any manual HTTP/browser test; production remains disabled.

## 4. Proposed test strategy and acceptance checks

RED suites should include **both valid intents** (actual switch in circuit; new candidate conceptual lesson) with complete B1 mock envelopes and `E4-A` preview. Tests must confirm:

- Disabled flag and non-development environment reject *before* reading body or calling mock; no API key is needed.
- Strict request shape and exact origin/loopback, hostname, forwarded-proxy, method, MIME, body length and UTF-8 checks; multipart, raw lesson, uploaded scene, injection, extra keys and malformed or conflicting IDs rejected.
- Supported `explain-object` uses **trusted server-owned fixture** and validated real object, while `propose-lesson` does not leak or load any existing scene.
- Response body only `proposal,requiresApproval,warning`, with `evidenceStatus:"unverified"`, no `commands`, `script`, `provider`, secret fields, raw transport parts, approval receipts or canonical state changes.
- Mock transport unavailable, rejecting, throwing, incomplete, duplicate, refusal, oversize, invalid schema and wrong-object replies all fail closed with sanitized error and **no second call**. The route must never invoke global `fetch`.
- Path isolation: `app/api/ai/plan/route.ts` unchanged, Infographic/Studio/StudentExplore unchanged, accepted B1 and E4-A modules/tests unchanged, no new E4 UI or external package.
- At least one route-boundary test invoking exported Next.js `POST` (or a separable dependency factory tested with disabled-by-default route wiring), so route flags actually gate the handler and no mock transport is accidentally live in production.
- **No import-time side effects**: importing the proposed route cannot contact a provider or instantiate credentials.
- If any browser check later performed after separate approval, run server bound to **127.0.0.1**, with flag disabled as the first smoke test. Never deploy.

## 5. Milestone checkpoints, explicit approvals and source discipline

**Now — E4-B2 PLAN ONLY (this document):** Architecture and test plan reviewed. No new route, handler, test or environment settings. The accepted codebase remains byte-for-byte unchanged relative to E4-B1.

**Next gate — E4-B2 spec and RED:** Ask for explicit permission to create a new isolated `feature/e4b2-explore-local-mock-http` branch from this planning branch. Stage only the new spec, intentionally failing handler/route stubs and new RED tests. Compare to accepted E4-B1 to ensure no existing runtime/accepted changes. User runs RED locally and shares actual fail/pass counts; RED means behaviorally failing tests, not accidental setup/compiler errors.

**Separate GREEN approval:** After genuine RED evidence and another explicit `yes`, implement new mock-only handler and disabled route. Maintain strict fail-closed default with no client wiring. User verifies new focused tests, frozen **135 E4-A/B1 tests**, full regression **2,450 plus new E4-B2 test count**, ESLint zero errors/warnings, TypeScript, Next.js production build and clean Git. No invented browser successes.

**User acceptance after GREEN:** Only mark E4-B2 100% complete after actual verified results, source diff review and explicit user acceptance. HTTP import/route existence itself is **not an authorization to use it**. Any local opt-in manual test that exposes a route requires separate user approval as appropriate.

**Future E4-B3:** Real server-only OpenAI adapter with separate credential/cost/abuse gates, *not* this milestone. Public production requires real authentication, durable quotas/rate limiting, cost circuit breakers, auditability and a separate deployment security review. E4-C/E5 will later own human-review UI and minimal student experience, respectively.

## 6. Definition of done for PLANNING (not E4-B2 implementation)

A successfully completed E4-B2 planning turn should show exactly **one new Markdown document** relative to formally accepted E4-B1, with no code/test/routes modified and **no real mock/server/browser/provider calls**. Any new branch checkout only needs `git fetch origin` then `git switch --track origin/feature/e4b2-explore-local-mock-http-plan` if the user wishes to read local docs. No local tests are required for documentation-only planning.

**Not authorized:** activation of any API, credentials, payment, environment change, endpoint/route source, RED/GREEN test creation, client/infographic/studio editing, merges, deployments or public release.
