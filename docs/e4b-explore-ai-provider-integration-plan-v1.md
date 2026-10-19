# DOT AI — E4-B Server-Only Explore AI Provider Integration Plan v1

**Status (2026-10-19): PLANNING ONLY, user-approved. This document is a design proposal, NOT RED, GREEN, a live API implementation or E4-B acceptance.**

**Branch:** `feature/e4b-explore-ai-provider-plan` (from 100% user-accepted `feature/e4a-explore-ai-planning-contract`). Do not merge or deploy.

## 1. Purpose and hard gates

Enable an eventual AI model to propose **E4-A-compatible Explore explanations and complete validated lesson bundles**, without granting it access to canonical DOT state, the canvas or the user interface.

- User explicitly **accepted E4-A 100%** based on **61/61 new focused tests, 2,376/2,376 full tests in 149 files, zero-diagnostic ESLint/TypeScript, Next.js production build (7/7 static pages) and clean Git**. No browser UI was introduced in E4-A.
- User approved **E4-B planning**, initially using **mocked provider responses**, **not** real OpenAI API requests, keys, token spending, route exposure, deployment or public access.
- Preserve E1/E2/E3-A–G, T20/T21, the one DOT canvas/renderer/RAF, B3/B4 approval/Undo, Home, frozen Infographic/Studio. Do not alter E4-A contract or its 61 tests without a reviewed specific reason.

**Recommended next implementation milestone: E4-B1 — mocked server-only provider gateway.** E4-B1 needs **separate explicit authorization** before RED or GREEN source/tests are staged. Actual paid-network functionality is a further, independent opt-in gate.

## 2. Existing architecture findings (source-reviewed)

| Existing code | Use or limitation |
| --- | --- |
| `lib/exploreAiPlanningContract.ts` (E4-A) | Accepted pure `buildExploreAiPlanningRequest`, strict `parseExploreAiPlanningResponse` and `previewExploreAiPlanningResponse`. Supports exactly `explain-object` and `propose-lesson`, marks output `unverified` and `requiresApproval:true`. No provider or UI. |
| `lib/exploreLessonContract.ts` (E1) | Validates 2–12 semantic objects, DOT budgets (1–128 per owner, max 384 total), teaching records and 1–16 real-object relations. No invented inside-object hierarchy or physical simulation. |
| `lib/exploreViewpointContract.ts` and `lib/exploreTeachingSequence.ts` (E2) | Validate 2–8 camera views and aligned guide steps. E4-A already delegates to these validators. |
| `lib/openAiPlanGateway.ts` (T21) | Already models a server-side Responses endpoint, injected `fetchImpl`, separate system/user messages, `store:false`, JSON-schema output, timeouts, sanitized errors and T20 plan validation. **Its `dot-ai-plan` shape is for primitive `add/move/scale/rotate/delete` commands; do not reuse as an Explore educational plan parser.** |
| `lib/aiPlanHttp.ts` and `app/api/ai/plan/route.ts` (T21) | Local-only, same-origin, explicit environment opt-in, disabled outside development, strict JSON/body checks. Keep untouched; the future Explore route must be separate and disabled by default. |
| `components/StudentExplore.tsx` and `components/SolarSystemCanvas.tsx` | Accepted E1–E3 runtime. **Do not import provider code here**. E4-C, separately approved, will later add preview and explicit consent UI. |

The present static Explore topic registry contains two authored fixtures, **Sun/Earth** and **Circuit Components**. A future explain-object HTTP endpoint must resolve the lesson ID server-side from an allowlist; do not trust a browser-supplied full lesson object or model-written canonical metadata.

## 3. Recommended mock-first architecture

```text
Future E4-C client (NOT NOW)
  user prompt + mode + existing lesson/object IDs
                |
                v
Future E4-B2 local HTTP boundary (NOT NOW; disabled by default)
  same-origin, loopback, JSON/body/auth budget gates
  trusted server-side fixture lookup
                |
                v
E4-A request builder (ALREADY ACCEPTED)
  strict trusted system instructions + untrusted prompt/context
                |
                v
E4-B1 mock-injected provider gateway (FIRST PROPOSED SCOPE)
  fixed mode-specific structured-output schema
  test-only injected Responses-style transport
  no global fetch, no network fallback, no real API keys
                |
                v
  strict Responses-envelope extraction
                |
                v
E4-A parser and preview gate (ALREADY ACCEPTED)
  output structural validation, evidenceStatus="unverified"
  requiresApproval=true; no canonical scene mutation
                |
                v
Server-only validated proposal result (offline tests)
```

**Data vs instructions:** User prompts/semantic context remain untrusted *user* content; the static system instruction is always constructed through E4-A on the server. The model/provider never decides mode, trusted object identity, endpoint, credential, schema, security settings, approvals, tools or lesson persistence.

### E4-B1 mock transport and gateway (recommended next RED/GREEN scope)

- New **server-only** `lib/exploreAiProviderGateway.ts`, with dependency-injected **required mock Responses-envelope transport**. No default `fetch`, no network URL, no environment variable access, no SDK, no global timer, no API key; absent mock transport throws **before** any request.
- Accept an exact bounded server-side planning intent (`prompt`, `mode`, optional existing `lessonId` and `objectId`) and a server-owned lesson resolver (or validated injected fixture data). **Never accept caller-supplied `systemInstruction`, raw full lesson, particle arrays, camera, API credentials or model settings** as a trusted client request.
- Before invoking mock transport, use `buildExploreAiPlanningRequest` with server-resolved E1 fixture and check mode/id/prompt/budget. Reject unknown/mismatched lessons/objects and malformed mode before any provider attempt.
- For realistic mock tests, construct **two exact, mode-specific structured-output schema objects**: `explain-object` E4-A 9-key envelope and `propose-lesson` E4-A 8-key envelope with nested E1/E2 records. Avoid root polymorphic unions with ambiguous provider behavior. Schema generation must be static and bounded; no arbitrary client-supplied fields or tools.
- The simulated provider request should mirror T21: static system and untrusted user messages in separate roles, `store:false`, `tools:[]` where supported, explicit `max_output_tokens` cap, model identity test constant only, no mutable scene data. Do not claim a model will always emit valid factual content.
- Mock provider response must be a single successful **Responses-style completed** envelope containing one assistant `output_text` item, no `refusal`, `tool`, extra messages, incomplete state or multiple content parts. Cap serialized envelope and inner text; fail closed on invalid envelope and injected error/refusal.
- Extract raw proposed JSON **without executing it**, then **always** call E4-A `previewExploreAiPlanningResponse(raw, trustedRequest)`. Return only the detached `{proposal,requiresApproval:true,warning}`. Any invalid JSON, mismatched identity/kind, forged `verified`, injection, extra key, impossible geometry, invalid relations, missing steps or oversized response produces a sanitized failure, **no partial result**.
- Mocked calls are deterministic and offline; test fake failures, delayed/aborted promises, malformed/untrusted data, duplicate response parts, request isolation, repeated calls, frozen source, no provider/network calls, no key leaks. Exact method/interface names to be settled in RED spec; do not freeze implementation details prematurely.
- Preserve `E4-A` immutable contract output and original tests unchanged. No call from any existing React client component or current T21 route.

**Proposed E4-B1 source/test touch list (only after separate approval):**
`docs/e4b1-mock-provider-gateway-spec-v1.md`,
`lib/exploreAiProviderGateway.ts` (initial RED stub),
`tests/e4b1ExploreProviderMockGateway.test.ts`,
`tests/e4b1ExploreProviderBoundary.test.ts`.
Do not stage these files in this **planning-only** phase.

## 4. Future checkpoints requiring new explicit authorizations

### E4-B2 — local HTTP boundary, mocked transport only

- Proposed dedicated `app/api/ai/explore/route.ts` + isolated handler (NOT created here).
- Fail closed unless local development and separately named `DOT_EXPLORE_AI_LOCAL_ENABLED` flag; never reuse `DOT_AI_LOCAL_API_ENABLED` or automatically enable either route.
- Restrict to loopback and exact same-origin POSTs with trusted Origin/Host validation, content-type JSON, streamed size caps, exact allowlisted input keys, bounded prompt lengths, server-side fixture lookup and one mocked call per allowed request.
- No real API key required for mock-only tests; no provider call if disabled/unconfigured/invalid. Return only validated E4-A preview with `Cache-Control:no-store`, no raw provider output. Never log prompts, responses or secrets.
- Production and remote hosts reject regardless of dev flag. Public hosting needs a **separate security review** with authentication, durable server-side rate limiting, quotas, abuse monitoring, cost circuit breakers and observability.

### E4-B3 — optional real provider adapter, separately authorized

- Only after E4-B1/B2 mock GREEN, manual review and explicit user approval to use a **real credential/billable request**. There is **no automatic conversion** from passing mock tests to production provider use.
- Use the **fixed official OpenAI Responses endpoint**, server-held `OPENAI_API_KEY`, server-allowlisted model, limited output tokens, finite timeout, abort and response-size limits, `store:false`, no model tools/function calls and no client-controlled URL, key or settings.
- Use documented Responses `text.format: {type:"json_schema", name, strict:true, schema}` with correct per-mode schema. Current structured-output guidelines require **all object properties listed as required** and **`additionalProperties:false` on objects**. E1/E2 validators still decide actual semantic/geometry validity; schema alone cannot ensure truth or compliance.
- Check supported model/schema capabilities at the **time of real activation**, rather than assuming every model supports identical schema constraints. Separate schema validity tests from actual provider behavior.
- Enforce opt-in, per-call token/output bounds, max requests, explicit cost/spending cap and human approval for first live test; treat `429`, `5xx`, timeout, incomplete/refusal, malformed/empty, tool, unexpected status, overlimit and disconnected requests as fail-closed, sanitized errors. No automatic retry that could multiply charges.
- After approval, initially allow **local manual test only** with a one-request limit and observable token/cost usage. Do not deploy publicly without an additional explicit security/deployment approval.

### E4-C — client preview and human acceptance UI

Separate future milestone, **not part of E4-B**. Render candidate explanations/lessons in a review pane with source disclaimer, preview-only validation and explicit user confirmation. Do not automatically overwrite E1 fixtures, E3 interaction state, scene pixels/IDs, timeline, camera or B3/B4 receipt. E5 will simplify the eventual student UI.

## 5. RED/GREEN and acceptance process

1. **Current status:** user-approved planning document only. No E4-B implementation, RED tests, provider wire-up, runtime changes, API call or deployment.
2. **Next gate:** ask user to approve **E4-B1 spec + RED tests only**. Stage on a separate isolated feature branch (or documented child branch) with typed inert gateway; compare to E4-A baseline, showing only new files.
3. User locally runs RED and sends actual failure/pass counts. Failures are expected; never invent numeric RED outcomes.
4. Only after a **new explicit GREEN authorization**, implement offline mock gateway; user verifies dedicated tests, accepted E4-A 61 tests, **full Vitest baseline 2,376 + actual E4-B1 test count**, lint, `npx tsc --noEmit`, Next.js build and clean Git.
5. Require explicit user acceptance after source/contract review. No browser acceptance is appropriate if no new route/UI exists. Never prematurely mark E4-B complete after a mock-only pure-server library milestone.
6. Follow-up checkpoint B2/B3 cannot begin automatically. Preserve all E1–E4-A acceptances, frozen Infographic/Studio, accepted routes and existing provider gates.

## 6. References and scope

Source reviewed in `Forkan01/dot-ai` on `feature/e4a-explore-ai-planning-contract`: accepted E4-A contract/spec, T21 `lib/openAiPlanGateway.ts`, `lib/aiPlanHttp.ts`, and `app/api/ai/plan/route.ts`, plus T21 gateway/HTTP unit tests.

OpenAI API reference for the *later separately approved live adapter*:
- [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) — strict JSON schema subset, required fields, no additional properties.
- [Responses API](https://developers.openai.com/api/reference/resources/responses) — request/response shape; reconfirm as needed before implementation.

**Explicit exclusions:** no live API credentials, endpoints invoked, billable model requests, additional browser screen, edited accepted Explore source, changed routes, undocumented new DOT primitives, unsafe automatic scene changes, a merge, deployment or public release.
