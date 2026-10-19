# DOT AI — E4-B2 Local Mock Explore HTTP Contract v1

**Status (2026-10-19): E4-B2 100% USER-ACCEPTED. Post-cleanup focused 64/64, ESLint 0 errors/0 warnings, TypeScript passed, clean synchronized Git. Full regression 2,514/2,514 across 153 files and production build (7/7 static pages) user-verified before final test-only lint cleanup. E4-B3 PLANNING ONLY next; RED/GREEN/live credentials/API spending/UI/merge/deployment require separate explicit authorization. Mock HTTP remains disabled by default with no transport configured.**

**Branch:** \`feature/e4b2-explore-local-mock-http\`, derived from \`feature/e4b2-explore-local-mock-http-plan\` and accepted E4-B1.

## 1. Goal and immutable accepted baseline

Add *only* a new, disabled-by-default local HTTP boundary around the user-accepted E4-B1 offline mock gateway. Preserve accepted E4-A/E4-B1 APIs, all 135 accepted focused tests, T21 \`/api/ai/plan\`, Infographic, Studio, Explore UI and its single canvas/RAF. The full previously accepted regression baseline is **2,450/2,450 tests across 151 files**; E4-B1 was formally accepted after its warning-free focused tests, TypeScript and clean Git.

User explicitly approved **this spec + intentionally failing RED tests only**. Actual mock HTTP handling, local opt-in demo, real OpenAI integration and deployment require *separate* authorization gates.

## 2. Exact proposed new implementation exports

New \`lib/exploreAiMockHttp.ts\`:

\`\`\`ts
export interface LocalExploreMockHttpDependencies {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly transport?: ExploreAiMockProviderTransportV1;
  readonly resolveLesson?: (id: string) => ExploreLessonV1 | null;
}
export async function handleExploreAiMockHttpRequest(
  request: Request,
  dependencies: LocalExploreMockHttpDependencies
): Promise<Response>;
\`\`\`

**RED phase:** export the types and a **deliberately incomplete fail-closed stub**. A disabled call may return a safe **403**; enabled behavior intentionally fails so RED tests detect unfinished implementation. The stub must **never invoke any transport**.

New \`app/api/ai/explore/route.ts\`:

\`\`\`ts
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request): Promise<Response>;
\`\`\`

**RED phase:** route is **disabled by default** (unconfigured and production calls return 403), and cannot wire a live transport; it may invoke the throwing handler *only* after separate local development opt-in. Never import global \`fetch\`, T21 gateway, OpenAI SDK or credentials. Any local enabled response is not an operational endpoint during RED. A later GREEN route will read only \`process.env.DOT_EXPLORE_AI_LOCAL_ENABLED === "true"\` and \`process.env.NODE_ENV === "development"\` and will have **no default provider transport**; absent configured mock returns **503** even with local opt-in.

No HTTP client, popup, new student page, dev button, auto-apply or state changes.

## 3. Exact HTTP boundary and reject rules for GREEN

**HTTP path:** \`POST http://127.0.0.1:<local port>/api/ai/explore\`. Localhost or normalized \`[::1]\` may be accepted if truly loopback and origin matches. Never accept remote hosts, HTTPS/proxies/LAN, userinfo, query/fragment or any other path. Require \`Origin\` exactly equal to URL origin; require matching \`Host\` when present; permit \`Sec-Fetch-Site\` only if absent or \`same-origin\`; reject mismatched \`X-Forwarded-Host\` and \`X-Forwarded-Proto\` and other origin tricks. These are **dev safeguards, not public authentication**.

Exact client body for **explain-object**:

\`\`\`json
{"mode":"explain-object","prompt":"Explain the switch.","lessonId":"circuit-components","objectId":"switch"}
\`\`\`

Exact client body for **propose-lesson**:

\`\`\`json
{"mode":"propose-lesson","prompt":"Create a new conceptual lesson."}
\`\`\`

No extra or missing fields; reject model, URL, credentials, \`systemInstruction\`, scene/lesson, viewpoints, dot budgets, groups, tools, script, approved or raw model JSON. Prompt 1–1000 chars and server-validated safe lesson/object IDs; unsupported mode rejected. Only trusted server-side \`getExploreLessonFixture\` or equivalent injected resolver may produce an actual authored E1 fixture. **Do not allow browser-supplied semantic lesson JSON.** For new lessons, resolver must not be called.

Before *any* mocked provider call:
- Enforce \`enabled === true\` **and** \`isDevelopment === true\`, loopback + Origin, POST-only, \`Content-Type: application/json\` (optional charset). Never reuse the T21 opt-in flag.
- Stream and cap request body at **4,096 bytes**, check \`Content-Length\` independently, reject invalid UTF-8 (fatal decoder), no \`Request.json()\` unbounded read. Reject empty/broken/nonobject/array JSON, trailing JSON and duplicate or forged client keys as specified in RED tests. An empty body is 400; advertised or actual oversize is 413.
- Require injected \`transport\` function for valid requests; no fallback, no live global network; when missing respond **503**. No API key or model setting needed for mock path.
- Validate client intent with E4-B1 request construction before mock invocation, and invoke **\`previewExploreAiMockProvider\`** exactly once using a server-owned resolver and injected transport. Re-validate all AI content through accepted E4-A as E4-B1 already does.
- No automatic retry, no persistent data, no scene commands, no approved flag controlled by client, no lesson overwrite.

**Sanitized reply statuses / headers:**

| Status | Reason |
| --- | --- |
| \`200\` | Exact \`{proposal,requiresApproval:true,warning}\`, unverified, no command/apply |
| \`400\` | Invalid input shape, unknown semantic fixture or object, invalid/malformed JSON |
| \`403\` | Disabled, non-development, remote or cross-origin |
| \`405\` | Non-POST method |
| \`413\` | Advertised or streamed body exceeds 4,096 bytes |
| \`415\` | Unsupported content-type |
| \`502\` | Injected mock returns/refuses/throws malformed or invalid response, sanitized |
| \`503\` | No injected mock transport configured |

For **every** status: \`Cache-Control:no-store\`, \`Vary:Origin\`, \`X-Content-Type-Options:nosniff\`. No permissive CORS, raw upstream text, error stacks, untrusted prompt echo, keys, \`script\` or \`commands\` in 200 output. The tests will establish check precedence; disabled/remote access must reject before body reads and provider call, method/MIME should reject before body, bad body must reject before mock. Existing T21 local route must stay untouched.

**Important:** E4-B2 has no request timeout or global rate limiter in its *mock-only* library; adding public/network provider support would require an independent security design. An explicitly opted-in local demo using a deterministic server-side mock, if desired later, requires separate permission. During GREEN, the route can be operable in local development only if a safe mock is explicitly available, and must default to **403**, or **503** if locally enabled with no mock configured. Production is always denied.

## 4. RED test matrix

New tests in \`tests/e4b2ExploreMockHttp.test.ts\` and \`tests/e4b2ExploreMockRoute.test.ts\` will cover:

- Both successful E4-A proposal modes via full accepted E4-B1 mock envelopes; response exact review-only object; detached fixture; one transport call max; new-lesson resolver untouched.
- Disabled/prod, remote host, nonloopback, wrong method/MIME, forged/absent Origin/Host/forwarded values; safe header requirements.
- Bound body length (advertised and streamed), UTF-8, nonobject/array/truncated/invalid JSON, unknown mode, missing fields, nested scene injection, arbitrary tools, credentials or approval.
- Unavailable mock returns 503; resolver invalid, object absent, provider rejection/refusal/incomplete/invalid JSON/extra output/false verified/oversized response return sanitized 400 or 502 as appropriate, without leaking upstream text.
- Route source uses only the separate local flag and \`NODE_ENV\` and never references \`OPENAI_API_KEY\`, \`DOT_AI_LOCAL_API_ENABLED\` or an external provider. Runtime route disabled by default and in production.
- Test import of the new route is network-free and creates no mock transport on its own. No existing E4-A/B1/T21/Explore/Infographic/Studio files changed.

## 5. Exact RED staging boundaries and handoff

For this RED-only approval, stage **five entirely new files**:

1. \`docs/e4b2-local-mock-http-contract-spec-v1.md\` — this specification.
2. \`lib/exploreAiMockHttp.ts\` — typed incomplete fail-closed stub, **not GREEN**.
3. \`app/api/ai/explore/route.ts\` — disabled-by-default route stub, **no operational mock**.
4. \`tests/e4b2ExploreMockHttp.test.ts\` — intentionally failing input/gateway tests.
5. \`tests/e4b2ExploreMockRoute.test.ts\` — intentionally failing route/security tests.

No other accepted source/test edits, dependency changes, API keys, \`.env.local\`, live provider calls, UI work, merge, or deployment.

Windows PowerShell RED instructions:

\`\`\`powershell
git fetch origin
git switch feature/e4b2-explore-local-mock-http
git pull --ff-only
git status

npx vitest run tests/e4b2ExploreMockHttp.test.ts tests/e4b2ExploreMockRoute.test.ts --reporter=dot *> "$env:TEMP\dot-e4b2-red.log"
Select-String -Path "$env:TEMP\dot-e4b2-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
\`\`\`

If the branch does not yet exist locally, run \`git switch --track origin/feature/e4b2-explore-local-mock-http\` after fetching (not both switch commands). Expected result: **behaviorally failing RED assertions**, with some deny-by-default checks potentially passing. **Do not invent fail/pass counts**. Test compilation, import errors or TS type errors are NOT valid RED. If test harness has a setup problem, correct only *new* E4-B2 source/tests, keeping acceptance protections.

After user-run RED is reported and the failures are reviewed, ask for **explicit E4-B2 GREEN implementation authorization**. Only then implement the secure offline handler in the new files; require user-run dedicated tests, full regression \`2,450 + number of new E4-B2 cases\` across \`151+2\` files, zero lint warnings, TypeScript, build, clean Git. Final **user acceptance is separate**. No invented browser success for a route not enabled or manually tested.

**Approved now: spec + inert RED only. Everything else remains gated.**


## October 19, 2026 — RED staging completed, local run still required

After user approval, E4-B2 RED was isolated on `feature/e4b2-explore-local-mock-http` from the E4-B2 planning branch. A GitHub compare confirmed **exactly five new files** and **no changes to accepted E1–E4-B1, T20/T21, StudentExplore, Canvas, Infographic or Studio**:

- `docs/e4b2-local-mock-http-contract-spec-v1.md` — this RED specification.
- `lib/exploreAiMockHttp.ts` — typed `LocalExploreMockHttpDependencies` and `handleExploreAiMockHttpRequest`, with disabled requests safely returning 403 and enabled requests deliberately throwing a RED placeholder.
- `app/api/ai/explore/route.ts` — new but inert Next.js server route, `POST` only, `runtime:"nodejs"`, `dynamic:"force-dynamic"`. Explicit separate `DOT_EXPLORE_AI_LOCAL_ENABLED` + development guard returns 403 when off. **No mock transport is configured**, and no fallback can call a network provider. An explicitly enabled RED-mode invocation still reaches the unfinished handler and cannot produce a lesson.
- `tests/e4b2ExploreMockHttp.test.ts` — **41 tests**, with success, boundary, rejection, rate-of-calls, sanitized failures and the two E4-A/B1 planning modes covered.
- `tests/e4b2ExploreMockRoute.test.ts` — **23 tests**, with actual disabled route behavior, flags, no import-time network, future 503 unconfigured behavior, authority checks and source isolation.

**Tests staged:** 64 new cases in 2 new files. Eventual full GREEN arithmetic target is **2,514 tests in 153 test files** (accepted 2,450/151 plus 64/2); **not a user-observed result**. It is normal for negative disabled-source guards to pass in RED, while positive enabled behavior fails.

**No Vitest, TypeScript, ESLint or Next.js build was run inside the user's local checkout by this GitHub-only commit process.** A behavioral RED report, not import/setup failures, is necessary before GREEN approval.

User handoff:

```powershell
git fetch origin
git switch feature/e4b2-explore-local-mock-http
git pull --ff-only
git status
npx vitest run tests/e4b2ExploreMockHttp.test.ts tests/e4b2ExploreMockRoute.test.ts --reporter=dot *> "$env:TEMP\dot-e4b2-red.log"
Select-String -Path "$env:TEMP\dot-e4b2-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npx tsc --noEmit
```

If the branch is not yet locally created after fetch, use `git switch --track origin/feature/e4b2-explore-local-mock-http` instead of the first `git switch`. Report the aggregate RED count and any TypeScript/import errors. If a test-harness issue appears, fix the *new E4-B2 files only*, then rerun RED. **Do not start GREEN, turn on the opt-in flag, launch an HTTP server, run a paid API, merge or deploy until separately approved.**


## 2026-10-19 — Corrected RED verification received

After pulling test-fixture-only corrections on branch `feature/e4b2-explore-local-mock-http`, the user confirmed:

- `git pull --ff-only`: fast-forward update `e11fea6..dfacd88` of only the specification and new HTTP test file.
- `git status`: checkout synchronized with origin; nothing to commit, working tree clean.
- `npx tsc --noEmit`: **passed**, with no reported TypeScript diagnostics.
- `npx vitest run tests/e4b2ExploreMockHttp.test.ts tests/e4b2ExploreMockRoute.test.ts --reporter=dot`: both files executed and **44 failed, 20 passed (64 total)**; duration **1.00 seconds** (transform 397ms, import 493ms, tests 212ms).
- Same RED counts as before the fixture correction, now without compiler errors. The user supplied the aggregate summary, **not the individual 44 failure stacks**. Do not claim each failure was independently reviewed.

**E4-B2 RED checkpoint recorded as user-verified.** The RED handler still deliberately throws for enabled requests, the new route remains off by default, and source is mock-only. **Stop and request separate explicit user authorization before E4-B2 GREEN**. GREEN would implement only the new E4-B2 HTTP handler and necessary disabled-by-default route wiring, using E4-B1 injected offline mocked responses, and never contact any real AI API or introduce keys, UI, merge or deployment.

Arithmetic-only prospective full GREEN regression target: **2,514 tests across 153 files** (previously accepted 2,450/151 plus 64/2 new). These numbers are not current passing results.


## October 19, 2026 — E4-B2 GREEN authorized and implementation staged

Following the user-run **44 failed | 20 passed (64 RED tests)** and zero TypeScript errors, the user explicitly replied **"yes"** to approving **E4-B2 GREEN implementation**, restricted to offline mock-only local HTTP.

The existing E4-B2 RED branch received **source-only changes** to these two new files:

- `lib/exploreAiMockHttp.ts`: implemented a bounded **4,096-byte** streaming JSON reader (including `Content-Length` and fatal UTF-8 checks), strict **`explain-object`** and **`propose-lesson`** top-level allowlists, localhost+same-origin+port/path+forwarded-host guards, development/explicit-enabled/method/MIME checks, sanitized 400/403/405/413/415/502/503 failures, `Cache-Control:no-store`, `Vary:Origin`, and `X-Content-Type-Options:nosniff` on every response. Rejects invalid intent/fixture/object before the mock; calls **accepted E4-B1** preview with server-injected resolver/transport and returns exactly its `{proposal,requiresApproval:true,warning}`. No scene modification, automatic approval, retries, global fetch, provider key or model access.
- `app/api/ai/explore/route.ts`: keeps the separate **`DOT_EXPLORE_AI_LOCAL_ENABLED === "true"`** plus **`NODE_ENV === "development"`** guard and injects the accepted server-owned `getExploreLessonFixture` resolver. **There is deliberately no default transport configured**, so the route returns 403 when disabled and 503 if specifically enabled locally with an otherwise valid request. Not connected to any browser/UI or network provider.

A GitHub compare from the clean RED checkpoint **`b895c0a7006ae7a49c537677f939fad3c49c160e`** confirmed only these two E4-B2 files changed; the **64 RED tests remain unchanged**, as do accepted E4-A/B1, E1–E3, T20/T21, Explore UI, renderer, Home, Infographic and Studio. RED source functions now have implementation; any test names retaining 'RED' are historical test-suite labels, not an indication that implementation remains intentionally throwing.

**The assistant cannot execute the user's local Vitest, TypeScript, ESLint or production build through GitHub connector.** These test results are **not yet verified** after GREEN. The arithmetic target is **64/64 E4-B2 focused** and **2,514/2,514 total tests across 153 files** (2,450 previously accepted +64), assuming no unrelated test changes. No claim of GREEN acceptance yet.

### E4-B2 user-run GREEN checkpoint (Windows PowerShell)

```powershell
git pull --ff-only
git status

npx vitest run tests/e4b2ExploreMockHttp.test.ts tests/e4b2ExploreMockRoute.test.ts
npx tsc --noEmit

npm run lint
npx vitest run
npm run build
git status
```

If any test fails, share the failing test name, assertion and TypeScript/lint output. Correct only E4-B2 new files without weakening existing regression assertions. The existing Vitest ESM/CommonJS native config-loader advisory remains a nonblocking warning if Vitest executes successfully.

**Next gate:** After local verification, require source/contract review, then **explicit E4-B2 user acceptance** before E4-B3 or E4-C. Never enable environment flags, deploy, merge, introduce an AI key, make billed API calls, or change the user interface without separate authorization.


## October 19, 2026 — First full GREEN: 2,514 passing; route-test-only lint correction

The user submitted a full PowerShell log on `feature/e4b2-explore-local-mock-http`:

- Focused E4-B2 suites: **64/64 passed** (`tests/e4b2ExploreMockHttp.test.ts` 41, `tests/e4b2ExploreMockRoute.test.ts` 23), 2/2 test files.
- `npx tsc --noEmit`: **passed**, no diagnostics.
- `npm run lint`: **2 errors, 0 warnings** in **new** `tests/e4b2ExploreMockRoute.test.ts`, at lines 33 and 39. The test locally declared `const module = await route()`, which triggered the Next.js `@next/next/no-assign-module-variable` rule. This is a naming problem in new test code, not an E4-B2 runtime/functional test failure.
- Full regression: **2,514/2,514 tests passed in 153/153 files**, duration 53.42s.
- `npm run build`: **successful Next.js 16.3.5 production build**, TypeScript passed, 7/7 static pages generated. New `/api/ai/explore` route appears in the generated route listing; that does **not** mean the HTTP route is enabled or exposed in production.
- Final `git status`: synchronized branch, **clean working tree**.
- Vitest native ESM/CommonJS loader advisory is non-blocking.

**Bounded cleanup performed:** In only `tests/e4b2ExploreMockRoute.test.ts`, rename the two `const module` local bindings to `const routeModule` and update their local assertions. No assertions, test cases, mocked responses or security checks removed or weakened; still **23 route tests + 41 HTTP tests**. No accepted E1–E4-B1 source, E4-B2 handler/route, Infographic, Studio, Explore UI or other file changed for the lint fix.

**Post-fix verification required**: `git pull --ff-only`, `npm run lint`, focused E4-B2 tests, `npx tsc --noEmit`, `git status`. Full regression and production build were user-verified **before the test-only lint change**; do not claim they were rerun afterward. Final E4-B2 acceptance still requires explicit user approval; no real API, keys, costs, environment-flag activation, merges or deployment.

```powershell
git pull --ff-only
npm run lint
npx vitest run tests/e4b2ExploreMockHttp.test.ts tests/e4b2ExploreMockRoute.test.ts
npx tsc --noEmit
git status
```


## October 19, 2026 — Warning-free final GREEN verification, acceptance pending

After pulling the E4-B2 route-test-only Next.js lint naming correction, the user reported this final local PowerShell verification:

- `git pull --ff-only`: fast-forwarded to `1659284` from `a2dbab4`; the pull contained only the new route test and E4-B2 specification.
- `npm run lint`: finished without diagnostics (**0 errors, 0 warnings**).
- `npx vitest run tests/e4b2ExploreMockHttp.test.ts tests/e4b2ExploreMockRoute.test.ts`: **64/64 passed**, in both files (41 HTTP plus 23 route tests), duration **1.12s**.
- `npx tsc --noEmit`: finished with no diagnostics.
- `git status`: clean and synchronized with origin on `feature/e4b2-explore-local-mock-http`.
- Previous verification of the full suite (**2,514/2,514 tests in 153 files**) and the successful Next.js production build (**7/7 static pages**) remains valid *before the last test-only lint correction*. These were **not rerun** after the final test-only correction.
- Vitest's native Vite ESM/CommonJS config-loader advisory remains non-blocking and is not an ESLint warning.

**Conclusion:** E4-B2 meets the agreed automated GREEN checkpoints and is **ready for explicit formal user acceptance**, which has **not yet been given**. Do not mark this milestone 100% accepted or start E4-B3, E4-C or any other implementation until separately authorized.

The local-only mock HTTP route remains disabled by default and has **no configured mock transport**; neither a live provider nor any automatic scene editing is connected. Do not enable env flags, wire UI, merge, deploy, add keys or incur charges without specific approval.


## October 19, 2026 — Formal user acceptance of E4-B2

The user explicitly replied **"yes"** to **"Do you formally approve E4-B2 as 100% complete?"** This formally accepts E4-B2's **disabled-by-default local-only mock HTTP boundary**, not a real model integration or a deployment.

User-run acceptance evidence:
- Focused E4-B2 tests: **64/64** after the final test-only lint correction.
- ESLint: **0 errors and 0 warnings**, and `npx tsc --noEmit` passed after the correction.
- Local `git status`: clean and synchronized after the correction.
- Full regression **2,514/2,514 in 153 files** and production build **7/7 static pages** passed before the last test-only lint change; **not rerun** after it. Preserve this timing distinction.
- Source review: no real provider transport is configured in `/api/ai/explore`; the endpoint is disabled except for an explicit separate local flag during development and otherwise fails closed.

**Formal result: E4-B2 100% accepted.** Freeze existing E4-A/B1/B2 source and tests (including this route), the previously accepted E1/E2/E3 capabilities, current student Explore UI, T20/T21 and frozen Infographic/Studio modes. This approval includes **planning the next E4-B3 milestone only**; it does **not** authorize the RED test phase, GREEN real-provider adapter, any real billable request, enabling local flags, new provider credentials, automatic scene changes, UI connection, merge or deployment.
