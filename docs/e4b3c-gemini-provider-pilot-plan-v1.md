# DOT AI — E4-B3C Gemini Provider Pilot — Planning Specification v1

**Status (2026-10-19): USER-AUTHORIZED PLANNING ONLY. No RED tests, GREEN implementation, external API calls, real credentials, payment/billing changes, live route, flag enablement, student UI, merge or deployment authorized.**

**Branch:** `feature/e4b3c-gemini-provider-pilot-plan` branched from `feature/e4b3b-explore-first-live-red`, the **user-verified, not yet formally 100%-accepted** E4-B3B offline GREEN checkpoint.

## 1. Decision and product boundaries

**User decision (2026-10-19): try the Gemini API free tier first; consider switching to OpenAI API later.** This is a *provider sequence*, not a change to the student-oriented, minimalist DOT AI Explore and Infographic vision. It does not authorize immediate live use.

DOT owns the semantic grammar, scene validation, renderer and human approval; providers produce **untrusted candidate educational descriptions** and cannot directly edit/apply/render scenes or generate executable dot/particle commands. Keep this relationship:

```text
User learning request (future Explore UI)
           |
Server-owned DOT E4-A / E4-B1 planning request
           |
DOT provider-neutral transport interface
           +---- Gemini adapter (first, new and separately gated)
           +---- OpenAI adapter (existing E4-B3A offline code, frozen for now)
           |
Verified-shape response normalization only (never "factually verified")
           |
Existing E4-B1 envelope checks + E4-A semantic validator
           |
Unverified proposal + requiresApproval:true -> separate future E4-C review UI
           |
Existing authored Explore / DOT engine (no automatic changes)
```

For the pilot, **Gemini should feed the accepted `ExploreAiMockProviderTransportV1` callback contract**, not the OpenAI-specific JSON envelope directly and not a duplicated/loosened E4-A validator. Implement a standalone, server-only adapter in a later approved phase, provisionally named `lib/exploreGeminiTransport.ts`, with a mandatory injected fake HTTP function for offline tests and no implicit global network. The accepted `model:"mock-explore-v1"` on the B1 input is a *source contract marker*, NOT a model ID to send to Google. A future adapter must choose a server-allowlisted Gemini model and map the already trusted input into native Gemini requests.

## 2. Frozen project state / approval status

- E4-A `lib/exploreAiPlanningContract.ts`: canonical explanations + full-lesson proposals, strict semantic checks and `evidenceStatus:"unverified"`.
- E4-B1 `lib/exploreAiProviderGateway.ts`: two modes, ordered system/user content, mode-specific strict JSON schema, `store:false`, `tools:[]`, 4,096 output-token request bound and review-only result.
- E4-B2 `lib/exploreAiMockHttp.ts` and `app/api/ai/explore/route.ts`: disabled by default, development/loopback mock-only, no configured provider transport.
- E4-B3A `lib/exploreOpenAiTransport.ts`: accepted offline-only HTTP injection adapter, fixed OpenAI Responses URL and test-only model; **formally 100% user-accepted**; keep untouched.
- E4-B3B `lib/exploreAiLiveTrialGate.ts`: *offline simulation*, one-shot admission, consent, input/cost estimates and private fake usage; **54/54 focused, 2,613/2,613 full tests across 157 files, ESLint/TypeScript/build clean** verified by user on 2026-10-19. **Formal 100% E4-B3B acceptance was requested but has NOT been explicitly received.** User's current "yes" approves this new Gemini **planning only**, not retroactive E4-B3B formal acceptance.
- Freeze all E1–E3 particle/camera/guided lesson behavior; Infographic, Studio, student Explore UI, all existing routes, T20/T21, Next.js config and dependencies. This planning phase changes **one new Markdown file only**. No provider is live.

## 3. Google official documentation check — 2026-10-19

All listed information is documentation-level **not account-specific**, not a promise of free requests or permission to deploy.

| Topic | Documentation observation | Implication for DOT |
| --- | --- | --- |
| Current preferred Flash model | Google models page lists **`gemini-3.8-flash`** as a **stable** model. | Candidate *only* for first tiny private trial; check project/model access again before RED and live. |
| Lower-cost alternative | Google lists **`gemini-3.5-flash-lite`** on pricing/model pages. | Useful fallback for inexpensive structured explanation, not selected or authorized yet. |
| Free tier | Standard text input/output rows for these models currently show **Free of charge** in the Free Tier column. | Project eligibility, actual per-minute/day quotas and mode-specific features must be confirmed in Google AI Studio; free listing does not imply unlimited use. |
| Quotas | Official rate-limit guide says limits vary by model and usage tier and directs developers to **AI Studio** for active limits. | No invented requests/day or tokens/day. Never auto-retry exhausted quota (429). |
| Native Gemini structure | Current *Interactions API* structured-output example uses **`response_format:{type:"text",mime_type:"application/json",schema:...}`** and a response **`output_text`**, via `/v1beta/interactions`. Earlier Generate Content API examples use a different request/response grammar. | **Choose and test one supported API path/version explicitly** in future RED; avoid mixing fields from OpenAI, Gemini Interactions, and legacy Generate Content. |
| JSON Schema | Gemini supports a **subset** of JSON Schema. Structured syntax alone does not guarantee valid lesson semantics. | Offline contract/schema compatibility matrix first; fail closed when a nested E1/E2 schema or keyword is unsupported. |
| Safety/terms | Gemini API Additional Terms effective **2026-03-23** prohibit API clients directed to or likely accessed by minors. | **No public schoolchildren/student-facing Gemini launch.** Audience constraint remains a product/provider choice, not something to bypass with a UI warning. |
| EEA restriction | Terms require **Paid Services when making API clients available to users in the EEA, UK or Switzerland**. | Private developer experimentation must be legally/operationally distinguished from a user-facing release in Germany. Do not assume free-tier production eligibility. |
| EEA data rules | The EEA-specific clause applies Paid-Services **data-use provisions** even to free Google AI Studio/unpaid Gemini quota. | Note this limited data-use provision separately from billing qualification; do not represent free quota as equivalent to an active billing project. |

**Documentation sources (official Google; checked 2026-10-19):**

- [Gemini API models and stable model IDs](https://ai.google.dev/gemini-api/docs/models)
- [Gemini API token pricing and free-tier availability](https://ai.google.dev/gemini-api/docs/pricing)
- [Gemini structured outputs / supported schema subset](https://ai.google.dev/gemini-api/docs/structured-output)
- [Gemini API rate limits / AI Studio account quota](https://ai.google.dev/gemini-api/docs/rate-limits)
- [Gemini API Additional Terms, age/EEA/data use](https://ai.google.dev/gemini-api/terms)
- [Google AI Studio](https://aistudio.google.com/)

**Do not rely on a model version/pricing quote at the later live gate without refreshing the official pages and checking the user's actual AI Studio project tier.** Do not request a secret to be pasted into chat.

## 4. Proposed provider abstraction — design, NOT new code

### One invariant DOT semantic contract

Keep existing `buildExploreAiMockPayload` and `previewExploreAiMockProvider` authoritative. Provider selection must be **server-controlled**, never supplied via browser `model`, `provider`, URL, tools, schema, system instructions or flags. A high-level provider dispatcher may be designed later but only once both adapters are tested separately.

The preferred first E4-B3C scenario is **`explain-object` on the accepted `circuit-components / switch` fixture**, using a harmless generic prompt such as "Explain the switch in this circuit." Compare Gemini's output with a deterministic reference explanation; label generated content unverified and require human approval. Do **not** start with a full 3D physics/particle scene, live animation, web search, uploaded documents or sensitive student data.

### Translation and response gates

1. Use server-owned E4-B1 trusted `system` and untrusted `user` content **without concatenating or allowing user text to override system instructions**. Examine Gemini system instruction vs input-role representation on the selected endpoint.
2. Convert the existing B1 strict explanation schema to **Gemini's supported schema subset** via an explicit, auditable and fail-closed compiler. Test required fields, enum, types, arrays, nested objects, optional/null and `additionalProperties:false`; never silently drop constraints needed by E4-A. Confirm actual model compatibility later. For the *full lesson* schema, separately test complex nesting, object limits and size; a successful explanation does not imply lesson support.
3. Enforce `tools:[]`, no grounding, search, code execution, function calling, caching, auto-persistence or auto-retries in first trials. Bound output and input token size using the **native Gemini endpoint's real settings**; E4-B1's `max_output_tokens:4096` cannot simply be copied as a safe Gemini cost cap.
4. Use **one bounded, no-redirect, timeout-protected injected fake transport** in RED/GREEN. No SDK, real API key, environment flag, `fetch` fallback or live route in those stages. Simulate non-2xx, quota limits, refusals/safety blocks, incomplete/partial responses, extra outputs, streamed byte overrun, malformed UTF-8/JSON and no output.
5. Parse provider-native response **strictly**; require exactly one completed text candidate, reject unexpected tool/refusal/safety events and multiple candidate output choices. Normalize *only* a safe successful candidate to E4-B1's expected `{status:"completed",output:[{type:"message",role:"assistant",status:"completed",content:[{type:"output_text",text:"..."}]}]}` structure.
6. Pass candidate text to unchanged E4-B1 + E4-A; never convert a Gemini assertion of `verified` into a verified claim or return an applied lesson. Usage/cost metadata may be retained *only* in a separately authorized, private sanitized diagnostic, not through proposal responses.
7. Static source tests must demonstrate no imports into accepted E4-B2 route, no auth secret in browser, no request to Gemini during import, and no rewrites of accepted OpenAI adapter or E4-B3B local simulation.

### True provider neutrality (non-goal now)

DOT should eventually support a trusted provider-selection layer to route Explore proposal requests to Google Gemini or OpenAI. Do not build an abstract multi-provider framework before confirming **each** actual adapter can satisfy the same invariant; avoid unnecessary framework changes during a single-provider pilot. The Infographic mode's separate AI workflow is untouched.

## 5. Privacy, safety, billing and geographical gates

**Private development is NOT student release.** Google's under-18 and EEA API Client restrictions could make Gemini unsuitable for DOT AI's public school audience. Before any such deployment, decide whether to use a different eligible provider, contract/service arrangement or an age-restricted adult research pilot; do not assume the free tier can legally serve minors or public EU users.

**First Gemini external transmission remains unauthorized.** Before later *specific* permission, confirm all of:

- User checks AI Studio project status/model availability and actual quota, and understands whether the account is truly on the **free quota without billing**; no invented RPD/RPM. No paid upgrade or payment method initiated by assistant.
- Confirm age/region/terms for private developer use vs making DOT client available; obtain needed legal/product assessment for later school deployment.
- Disclose **exact benign prompt** and any server-owned fixture/lesson context that would leave the device. Avoid personal names, university emails, files, privileged company content, raw dot arrays and identifiers.
- Provision/confirm an API key **privately, server-side and Git-ignored**, never in a chat reply, repository, browser bundle or logs. No credential requested or created in planning/RED/GREEN.
- Hard application input/output bounds, model allowlist, no tools, consent on each trial, one-request admission, no retry, no LAN/public endpoint, max concurrency 1 and fail-closed 429/5xx.
- Recognize that **free quota is not a hard financial limit** if the user changes billing tier, and B3B's in-memory single-shot simulator is not durable multi-process control. Confirm provider console spending/quota controls and billability before any request.
- Explicit user approval for **one** actual Gemini API request, its account/project, model, prompt, privacy, exact cap and local trigger. This approval is wholly separate from permission to implement code.

## 6. Proposed milestone gates and exact next work

| Gate | Current authorization | Scope |
| --- | --- | --- |
| E4-B3B offline GREEN | **Automated verification complete; formal acceptance pending** | 54/54 focused, 2,613/2,613 full tests. Source remains unchanged. |
| **E4-B3C Planning** | **Approved NOW** | **This Markdown document only** on a separate child branch. |
| E4-B3C-A RED | **Not authorized** | Isolated Gemini adapter spec + intentionally failing **fake-network-only** tests; no global network or config. |
| E4-B3C-A GREEN | **Not authorized** | New, server-only injected Gemini adapter; tests and existing validations, no actual provider use. |
| E4-B3C-B offline admission/security | **Not authorized** | Provider-specific token cap + quotas + consent and local-only disabled-by-default safety; test only and separate gates. |
| First Gemini live call | **Not authorized** | Requires separate model/terms/privacy/key/account/free-tier verification, one manual request, no retry or background work. |
| OpenAI live trial | **On hold; not authorized** | May resume later on a separately user-approved provider-specific branch. |
| E4-C preview UI, Infographic integrations, studio, merging/deploying | **Not authorized** | Later product releases with user approval and applicable provider terms. |

**Recommended immediate next authorization request after this document is reviewed:**

> Do you approve **E4-B3C-A specification and intentionally failing RED tests only**, using an injected fake Gemini Interactions transport and no real Google API calls?

The exact test case count, native Gemini API selection, schema compatibility choices and proposed filename(s) will be finalized **in the separately approved RED phase**. Do not claim provider compatibility or a free actual request based on offline tests.

## 7. Planning verification and branch checkout

This planning milestone is complete only if the GitHub compare against the E4-B3B verified branch lists **one new Markdown file** and **no changes to implementation, tests, dependencies, env, HTTP routes, DOT renderer or UI**. It is a documentation-only decision record, so no RED/GREEN tests are run or expected to change results. Last user-run accepted automated baseline remains 2,613 tests in 157 files.

**Optional Windows PowerShell reading after the doc is committed:**

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-gemini-provider-pilot-plan
git status
```

If the branch is already present locally, switch then `git pull --ff-only`. Do not configure a Gemini key or start a server in this planning-only phase.
