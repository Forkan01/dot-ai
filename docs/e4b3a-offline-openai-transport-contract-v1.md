# DOT AI — E4-B3A Offline Provider Transport Contract v1

**Status (2026-10-19): E4-B3A 100% FORMALLY USER-ACCEPTED. Verified 45/45 focused tests, 2,559/2,559 full tests in 155 files, clean TypeScript, ESLint 0 errors/0 warnings, successful Next.js production build (7/7 static pages), Git clean/synchronized. E4-B3B PLANNING ONLY approved. No authorization for real HTTP calls, credentials, charges, route wiring/activation, UI, merge or deployment.**

**RED branch:** `feature/e4b3a-explore-offline-provider-red`, from `feature/e4b3-explore-live-provider-plan` after E4-B2 formal user acceptance.

## 1. Purpose and frozen dependencies

Prepare a *server-only* OpenAI Responses-shaped transport that will eventually work with the already accepted `previewExploreAiMockProvider` and E4-A semantic validation, **without any real HTTP activity in this milestone**.

Freeze all accepted E4-A, E4-B1, E4-B2 code/tests, the T20/T21 command adapter, current Explore student UI and single dot canvas, Infographic and Studio. The existing `/api/ai/explore` route remains disabled by default and has **no configured transport**, including during this RED/GREEN offline-only phase.

Existing full acceptance baseline: **2,514 passing tests / 153 files** before the last E4-B2 test-only lint correction; **64 E4-B2 focused tests**, TypeScript, warning-free ESLint and clean Git were verified after that correction. E4-B2 is formally user-accepted.

## 2. Exact proposed offline TypeScript surface

**Only a new, separately injected adapter**, not a change to B1/B2:

```ts
export type ExploreOpenAiHttpClientV1 =
  (url: string, init: RequestInit) => Promise<Response>;

export interface ExploreOpenAiTransportOptionsV1 {
  readonly apiKey: string; // Offline tests use an obviously synthetic placeholder only.
  readonly model: string;  // Server allowlist. Provisional example, not live approval.
  readonly httpClient: ExploreOpenAiHttpClientV1; // REQUIRED; never default to global fetch.
  readonly timeoutMs?: number;
}
export function createExploreOpenAiTransport(
  options: ExploreOpenAiTransportOptionsV1
): ExploreAiMockProviderTransportV1;
```

In **RED**, the factory exports the declared types and returns an inert async callback that rejects without invoking even an injected client. No side effects, no network import or fallback. The RED stub intentionally fails feature assertions, not by failing to import or compile.

In a separately approved **GREEN**, the adapter is permitted to call **only the injected `httpClient`** once and return a sanitized, Responses-shaped `unknown` that accepted E4-B1 can validate. It must never call or provide a default `fetch` or use `process.env` or client-controlled HTTP details.

## 3. Proposed GREEN transport constraints (NOT YET IMPLEMENTED)

**Provider endpoint:** exact fixed URL `https://api.openai.com/v1/responses` passed *only* to the injected fake HTTP client for test assertions; NO genuine provider calls in E4-B3A RED or GREEN. Reject redirects, arbitrary target URL, extra config options, client-supplied Authorization headers, callback/JSONP endpoints, and model substitution.

**Provisional test-only model allowlist:** `gpt-4o-mini` for offline fake HTTP payload tests. **This is not approval to select or use that model live.** Revalidate model availability, current structured-output schema support and provider pricing immediately before E4-B3B and obtain explicit user authorization.

**Configuration:** exact keys `apiKey`, `model`, required injected `httpClient`, optional bounded integer `timeoutMs` between 1 and 20,000ms. Trim/validate bounded non-empty synthetic key and model, reject missing/invalid/nonfunction `httpClient`, unknown fields and excessive timeout *synchronously*, never reflect credential values in thrown errors. No automatic retries.

**Payload:** validate accepted B1 `ExploreAiMockProviderPayloadV1` invariants (fixed `model:"mock-explore-v1"`, two ordered role messages, strict mode-specific `json_schema`, bounded characters, schema `additionalProperties:false` recursively, no tools, `store:false`, `max_output_tokens:4096`). The outgoing body uses *server-owned provisional model*, keeps the two B1 roles/messages unchanged, exact `text.format`, `tools:[]`, `store:false`, `max_output_tokens:4096` and does not append client schema/commands/scene/dot groups. Do not mutate accepted payload.

**Transport call:** POST, `Authorization: Bearer <server fake credential>` (in test memory only), `Content-Type:application/json`, no-store, omitted credentials, redirect error, bounded timeout abort signal. Do not log the header, prompt, response or model output. The injected function must be the sole network-like call; spy on global `fetch` to prove zero actual network.

**Response guards:** require successful 2xx `Response`, JSON media type, fixed maximum 65,536 response bytes, check advertised `Content-Length` and actual streamed UTF-8, sanitize and reject timeout, 429/5xx, redirect, non-JSON, invalid UTF-8, malformed/oversized JSON, non-completed status, refusal or tool calls, extra messages, duplicate text parts, missing `output_text`. Do not retry or reflect upstream error bodies or credential-like strings.

**Provider normalization:** A real Responses object may contain top-level `id`, `object`, `created_at`, `model` and `usage`. The adapter should remove only irrelevant trusted-provider metadata, not silently ignore extra output/tool/refusal events. Emit at most `{status:"completed",id?,output:[one completed assistant message with one output_text]}` for **accepted E4-B1** to apply strict envelope validation and **E4-A** to apply lesson semantics and `requiresApproval:true`. Never mark educational text verified.

**No real public gateway:** This adapter is not imported into the Next.js route in E4-B3A, has no environment enablement flag, no global HTTP/client import and cannot accept browser input directly. The existing E4-B2 route remains disabled by default with no transport.

## 4. RED test matrix and success/failure definition

Create exactly **four new files** relative to the accepted E4-B3 planning branch:

1. `docs/e4b3a-offline-openai-transport-contract-v1.md` — this specification.
2. `lib/exploreOpenAiTransport.ts` — inert typed offline-only RED factory; no real HTTP.
3. `tests/e4b3aExploreTransportPayload.test.ts` — RED request/config/structure/fake-network tests.
4. `tests/e4b3aExploreTransportBoundary.test.ts` — RED response normalization, errors, security, B1/E4-A review-only integration tests.

The tests will construct legitimate payloads via accepted `buildExploreAiMockPayload` using trusted fixtures, and use only injected fake `httpClient` callbacks. Include invalid config and payload checks, no import-time or global `fetch`, server-fixed URL/model, exact roles and schema, no retry, bounded response, refusal and unsafe data, and both explain-object and proposed lesson through accepted E4-B1 preview.

**Expected RED:** some fail-closed negative assertions may pass, while successful fake HTTP transport and normalization tests must fail because the inert callback does not invoke `httpClient`. Do not invent RED counts. RED is valid only if test modules import/compile and the failures are behavioral; a broken import, harness or TypeScript is *not* sufficient RED.

## 5. Gates and handoff

**Current authorization:** stage only spec, inert RED factory and new intentionally failing tests on the isolated branch. Do **not** modify E4-A/B1/B2, route/UI/dependencies, `.env.local`, secrets or accepted tests.

**After local RED:** user runs new focused Vitest and `npx tsc --noEmit`, sends actual fail/pass counts, and any broken-test stacks get fixed *within these new files only*. Then seek a **new explicit user approval for E4-B3A GREEN**.

**After approved offline GREEN:** user runs all focused new tests, full regression (baseline 2,514 plus actual new tests), warning-free lint, TypeScript, Next.js production build, clean Git. Record actual evidence and request user acceptance; do not merge.

**E4-B3B — separate authorization:** selecting a real provider model, external prompt transmission, an actual credential, first billed call, rate/cost limits and local activation require an **explicit and specific future approval**. Public hosting is a further separate milestone; E4-C student-facing UI also separately gated.

### Windows PowerShell RED handoff

```powershell
git fetch origin
git switch --track origin/feature/e4b3a-explore-offline-provider-red
git status
npx tsc --noEmit
npx vitest run tests/e4b3aExploreTransportPayload.test.ts tests/e4b3aExploreTransportBoundary.test.ts --reporter=dot *> "$env:TEMP\dot-e4b3a-red.log"
Select-String -Path "$env:TEMP\dot-e4b3a-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If the branch already exists locally, use `git switch feature/e4b3a-explore-offline-provider-red` and `git pull --ff-only` instead. No server, API key, network call, user UI or external HTTP endpoint should be started.

**Nothing in RED counts as authorizing a live API request or token charge.**


## October 19, 2026 — RED staging and local handoff

User approved **E4-B3A specification and deliberately failing RED only**. The new branch stages these files from the E4-B3 planning baseline:

- This specification.
- `lib/exploreOpenAiTransport.ts`: exported TypeScript configuration and injected HTTP callback types; creates a deliberate RED callback that **always rejects before invoking any HTTP function**, including the injected test fake.
- `tests/e4b3aExploreTransportPayload.test.ts`: **20 cases**, covering exact server-fixed URL, provisional allowlisted model, separated system/user roles, strict schema, fake authorization and body limits, extra config rejection, zero global fetch, no accepted-code changes.
- `tests/e4b3aExploreTransportBoundary.test.ts`: **25 cases**, covering provider envelope normalization, both E4-A/B1 preview modes, declared/actual size limits, invalid JSON/UTF-8, 429/5xx, incomplete/refusals/tool calls, sanitized synthetic upstream errors, no retries, bounded cancellation and UI/route isolation.

Total **45 test cases** in **two new test files**. Full future regression arithmetic: baseline **2,514 tests / 153 files**, with new 45 = **2,559 tests / 155 files** if every prior test remains; **not a run or confirmed GREEN result**.

A static source review is not proof of local typechecking. User must run TypeScript and focused Vitest to verify behaviorally failing RED. Any test import/TypeScript/lint failure should be repaired **within new E4-B3A files only**, not accepted source. Do not stage GREEN until separate approval.

### Windows PowerShell commands

```powershell
git fetch origin
git switch --track origin/feature/e4b3a-explore-offline-provider-red
git status

npx tsc --noEmit
npx vitest run tests/e4b3aExploreTransportPayload.test.ts tests/e4b3aExploreTransportBoundary.test.ts --reporter=dot *> "$env:TEMP\dot-e4b3a-red.log"
Select-String -Path "$env:TEMP\dot-e4b3a-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If the branch already exists in local Git, use `git switch feature/e4b3a-explore-offline-provider-red` then `git pull --ff-only` in place of tracking creation. Expect **some failures** due to the intentionally rejecting adapter, and some **passes** for safe negative/source firewall assertions. No local host, API endpoint, real key, server or live network is needed. Request the actual RED counts and TypeScript output before proceeding.


## October 19, 2026 — User-run RED verified; await separate GREEN approval

The user checked out `feature/e4b3a-explore-offline-provider-red` and reported:

- `git fetch origin`, followed by `git switch --track origin/feature/e4b3a-explore-offline-provider-red`: new tracking branch created and checked out.
- `git status`: up to date with origin, nothing to commit, working tree clean.
- `npx tsc --noEmit`: **passed with no TypeScript diagnostics**.
- `npx vitest run tests/e4b3aExploreTransportPayload.test.ts tests/e4b3aExploreTransportBoundary.test.ts --reporter=dot`: **2 failed test files; 40 failed | 5 passed (45 total)**, duration **1.01s** (transform 612ms, import 783ms, tests 244ms).

The 40 failures are consistent with `lib/exploreOpenAiTransport.ts` deliberately rejecting every invocation and leaving GREEN behavior unimplemented. **Only aggregate test counts were provided**, not individual failure traces, so do not claim all assertions were independently audited. There are no reported compilation, import or setup errors; this is a valid RED verification milestone.

**Next authorization gate:** ask the user to approve **E4-B3A GREEN implementation only**, restricted to the new offline adapter `lib/exploreOpenAiTransport.ts` and, if genuinely necessary to fix test harness defects, new E4-B3A test/spec files; preserve accepted E4-A/B1/B2, live routes, student Explore UI, Infographic and Studio. The adapter may invoke only a **required injected fake HTTP callback** in offline tests; no default `fetch`, real credential, actual provider request or billing.

The arithmetic **GREEN target remains 45/45 focused, 2,559/2,559 full tests in 155 files**, warning-free ESLint, TypeScript, production build and clean Git, **not yet observed**. User must execute tests and provide results after GREEN. E4-B3B live-provider use and the first billable call need entirely separate specific authorization.


## October 19, 2026 — E4-B3A GREEN explicitly authorized and implemented

After the verified RED run of **40 failed | 5 passed (45 total)** and clean TypeScript, the user explicitly approved **E4-B3A GREEN**. This permission is strictly for **offline, injected fake-HTTP implementation**, and does not include a first real network request or API credentials.

Only the **new** `lib/exploreOpenAiTransport.ts` was changed relative to the verified RED checkpoint. The 45 new RED tests and **all accepted E4-A/E4-B1/E4-B2 files remain unmodified**. The adapter now:

- Requires exact server options with bounded key, a **provisional offline-only `gpt-4o-mini` test model**, a **mandatory injected HTTP function** (never global fetch), and an optional 1–20,000ms timeout. Unknown options fail.
- Before injected HTTP, **rebuilds the canonical E4-B1 payload from the existing allowlisted lesson fixtures** and compares its static trusted system instructions, user context and strict mode-specific schema against input. Rejects forged model, tools, commands, context and JSON schema.
- Uses only the injected function for one simulated `POST` to a fixed Responses URL, with a fake Bearer authorization header, `store:false`, `tools:[]`, `max_output_tokens:4096`, `no-store`, abort timeout, `redirect:"error"` and `credentials:"omit"`. No retry.
- Rejects non-2xx/redirects, non-JSON responses, declared or streamed bodies over **65,536 bytes**, invalid UTF-8/JSON, incomplete/multiple/invalid messages, refusals/tool calls, extra assistant fields and invalid proposed text. Sensitive errors are replaced with generic messages.
- Removes upstream metadata such as usage/model/timestamps but **never turns a tool/refusal into text**; returns only a single normalized completed assistant message for the accepted E4-B1 extractor and E4-A human-review/semantic gate.
- Has **no `process.env` reads, no live client/default fetch, no new HTTP route integration, no user-visible UI and no scene execution**.

A GitHub compare from the RED verification documentation commit **`0b314ab21a4fed4c0814e123300497edafeb852d`** showed only `lib/exploreOpenAiTransport.ts` changed for GREEN. The 20 + 25 = **45 test cases** are intact.

**Local GREEN verification is NOT yet observed.** The required target is **45/45 E4-B3A focused tests**, **2,559/2,559 full tests across 155 files** (arithmetic of previously accepted 2,514/153 plus 45/2), clean TypeScript, ESLint **zero errors/zero warnings**, a successful Next.js production build, and clean synchronized Git. If lint/TypeScript or Vitest fails, correct only *new* E4-B3A files and preserve existing tests.

### PowerShell verification handoff

```powershell
git pull --ff-only
git status

npx vitest run tests/e4b3aExploreTransportPayload.test.ts tests/e4b3aExploreTransportBoundary.test.ts
npx tsc --noEmit
npm run lint

npx vitest run
npm run build
git status
```

Report full failure stack for any nonpassing new case. The existing Vitest config-loader ESM/CommonJS advisory is distinct from ESLint and is nonblocking.

**Do not mark E4-B3A accepted until actual successful local verification and explicit user sign-off.** E4-B3B live provider network calls, real credentials, billing, cost/privacy approvals, public hosting, and E4-C student UI require entirely separate authorization.


## October 19, 2026 — Full user-run GREEN verified, final acceptance pending

The user pulled commit `2e06d40` on branch `feature/e4b3a-explore-offline-provider-red` and provided the complete local PowerShell verification log:

- `git pull --ff-only`: fast-forward `adda354..2e06d40`, changing only new E4-B3A `lib/exploreOpenAiTransport.ts` and the milestone specification.
- Initial `git status`: local branch tracked origin, **working tree clean**.
- `npx vitest run tests/e4b3aExploreTransportPayload.test.ts tests/e4b3aExploreTransportBoundary.test.ts`: **2/2 files passed; 45/45 tests passed**, comprising 20 payload plus 25 boundary tests; duration **1.06s**.
- `npx tsc --noEmit`: **passed** with no reported diagnostics.
- `npm run lint`: **passed, 0 errors and 0 warnings**.
- `npx vitest run`: **155/155 files and 2,559/2,559 tests passed**; duration **48.73s**.
- `npm run build`: **passed** using Next.js 16.3.5 (Turbopack); compilation and TypeScript succeeded; 7/7 static pages generated; new code did **not** activate the existing disabled-by-default `/api/ai/explore` route.
- Final `git status`: clean, synchronized with origin, nothing to commit.
- Existing Vite native config-loader ESM/CommonJS warning is a **non-blocking Vitest configuration advisory**, not a lint error.

**Conclusion: E4-B3A meets all user-run automated GREEN acceptance targets and is READY FOR FORMAL USER ACCEPTANCE.** No final 100% user sign-off has been received for E4-B3A at this point; do not mark formally accepted or activate the live provider merely because offline tests passed.

E4-B3B (first real billable provider request) requires a separate authorization that covers exact model/pricing, a spending ceiling, privacy, server-held API key setup and user-triggered local testing. E4-C UI, merge and deployment remain separately unauthorized.


## October 19, 2026 — Formal 100% user acceptance of E4-B3A

The user explicitly replied **"yes"** to **"Do you formally approve E4-B3A as 100% complete and authorize E4-B3B planning only?"** This formally closes **E4-B3A offline, injected-HTTP-only provider adapter**, and authorizes **E4-B3B planning** only; it does not authorize the first real API request.

Evidence from the completed local user-run GREEN verification:
- E4-B3A focused: **45/45** passing in both suites.
- Full regression: **2,559/2,559** passing across **155 test files**.
- `npx tsc --noEmit` passed; `npm run lint` passed **0 errors and 0 warnings**.
- `npm run build` passed on Next.js 16.3.5; **7/7 static pages**.
- `git status`: synchronized with origin, clean working tree.
- Vite native loader advisory remains non-blocking.
- E4-B3A transport has **no implicit global HTTP fallback**, no route connection and no live credential access.

**Formal acceptance: E4-B3A 100%.** Freeze E4-A/B1/B2/B3A source, tests and prior Explore/Infographic/Studio milestones. Next: draft a separate E4-B3B plan/spec on a child branch; do not stage RED tests, GREEN code, an API key, billable call, UI, route activation, merge or deployment until separately approved.
