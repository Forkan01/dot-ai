# DOT AI — E4-B2 Local Mock Explore HTTP Contract v1

**Status (2026-10-19): E4-B2 SPECIFICATION + INTENTIONALLY FAILING RED TESTS APPROVED; GREEN NOT AUTHORIZED. No operational Explore mock endpoint, API activation, paid provider, keys, client UI, merges or deployment.**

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
