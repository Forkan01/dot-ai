# E4-B3C-D — Gemini Developer Trial Preflight: Planning and RED Contract v1

**Date:** 2026-10-21  
**Status (2026-10-21): E4-B3C-D RED USER-VERIFIED — 9 intentionally failing behavior tests and 18 passing tests (27 total; 2 suites). TypeScript, ESLint, Next.js build and Git checks passed. Offline GREEN implementation remains PENDING separate explicit user approval; no live Google connection, credentials, persistent ledger or account changes.**  
**Branch:** feature/e4b3c-d-gemini-trial-preflight-red  
**Accepted frozen baseline:** E4-B3C-C OFFLINE GREEN (formally user-accepted), **2,739/2,739** passing tests across 163 files, TypeScript/ESLint/build clean.

## 1. Explicitly approved scope and strict boundaries

The user's "ok, next" authorizes **the next planning + RED-test milestone only**, following the prior recommendation to plan actual project/model eligibility, provider-native request compatibility, durable authorization, and billing safety. This does **NOT** authorize fetching credentials or project data, modifying Google AI Studio/Cloud accounts, actual Gemini requests, billing changes, deployment, UI wiring, merging or implementation of a live provider client.

Add exactly four **new** files to a child branch of the accepted E4-B3C-C branch:
1. This versioned specification.
2. `lib/exploreGeminiTrialPreflight.ts`: **inert typed RED-only scaffold**. Both exported functions return `blocked`, `dispatchAllowed:false`, and have NO SDK, endpoint, credential, clock, environment or transport.
3. `tests/e4b3cDTrialEvidence.test.ts`: 15 RED cases for offline project evidence, source-reviewed eligibility, provider-native compatibility and billable-cost risk.
4. `tests/e4b3cDProjectClaim.test.ts`: 12 RED cases for a project-scoped, injected atomic claim contract, human-reviewed digest, replay, concurrency, sanitized failure and no dispatch.

**27 additional test cases**, for a theoretical **2,766 tests / 165 files** in a later GREEN stage; these totals are arithmetic expectations, NOT observed results.

Every accepted existing module and test remains frozen: E4-B3C-A transport, E4-B3C-B gate, E4-B3C-C offline preview, E4-A/B1/B2/B3A, DOT scene engine, Explore, Infographic, Studio, API routes, UI and configuration. No background process, automation, database installation, API key, credentials or network calls.

## 2. Provider documentation reviewed on October 21, 2026

Official primary sources, to be rechecked immediately before any authorized live trial:

- Gemini Additional Terms, effective March 23, 2026: https://ai.google.dev/gemini-api/terms
- Rate limit documentation and links to active per-project limits: https://ai.google.dev/gemini-api/docs/rate-limits
- Gemini API billing tiers, linked-account spending caps, and account/project spend controls: https://ai.google.dev/gemini-api/docs/billing
- Interactions API v1beta request structure, including `generation_config.max_output_tokens`: https://ai.google.dev/api/interactions-api
- Gemini model inventory and capability documentation: https://ai.google.dev/gemini-api/docs/models

**External facts supported by these documents:**
- The Additional Terms require developer age >=18; they prohibit API Clients directed toward or likely to be accessed by individuals under 18. They also state only Paid Services may be used when making API Clients available to users in the EEA, Switzerland or UK. DOT is an educational system for students, so public/minor access remains an **absolute no-go** under the present Gemini API terms; a private adult developer experiment is a distinct proposed context and still needs term/account review.
- Rate limits are principally RPM, input TPM and RPD **per Google project**, not per API key. They depend on model and tier. Published rates can change, and the user's actual current allowance can only be checked in the user's own AI Studio project.
- Free and paid tier access differ; **do not assume** a fixture model name such as `gemini-3.8-flash` is available or free for the user's actual project.
- Gemini Interactions accepts `generation_config.max_output_tokens`; the E4-B3C-C **offline preview** currently sets a 1..256 cap. The accepted earlier Gemini transport still uses the 4096 native cap and is **not** approved for use in a live attempt. Model support for this exact schema, the thinking-token budget, and returned usage remain unverified.
- Google describes monthly/account/project spend controls and rate-based spending limits, but controls may have accounting/reporting latency and may not be available to every billing configuration. They do **not** establish hard zero-risk billing. A simulated estimated amount is not a quote or a real ceiling.

**Do NOT copy account IDs, billing identifiers, API keys or payment details into ChatGPT, Git, logs, tests, screenshots or documentation.** Check verified nonsecret account status separately when an actual live trial is later approved.

## 3. Developer-first trial preflight concept — OFFLINE GREEN only after a future separate YES

Function `reviewGeminiTrialPreflight(options)`:

- Consume **only the E4-B3C-C reviewable/disabled-for-dispatch provider preview** as the candidate. Recompute SHA-256 over the exact UTF-8 `JSON.stringify(preview.requestBody)`, and verify it matches the saved review digest before further work. Never accept a mutated body, tool request or cap increase.
- Include a **strictly typed manual-attestation evidence snapshot**, not a live provider API response: synthetic safe project alias (not real project ID), exact model, tier free/paid, recent review of model access and per-project RPM/RPD/TPM, current prices/billing/spending controls, data-use terms, adult/private audience, Interactions response schema and native token cap compatibility.
- Require a finite positive count of **trusted** input tokens <=2048 and <= the manually observed/synthetic TPM; integer RPM and RPD must each be >=1. An unknown tier, missing account review, stale snapshot, wrong model or nonfinite counters **blocks**.
- Require terms review and prohibit any public-facing client or one likely to reach under-18 users, **even if billing is paid**. This is stricter than regional paid access because this stage is a *private local developer-only* trial concept.
- A user-defined `estimatedMaximumChargeMicros` and `explicitlyAcceptedChargeCeilingMicros` are **offline illustrative numbers**, not provider-reported prices or a guaranteed financial ceiling. The estimate must be nonnegative and <= the separately acknowledged positive finite safe-integer ceiling; stale or missing price/billing review blocks. No billing activation or spend setting is performed.
- Enforce freshness relative to an **injected fake clock** (proposed <=15 minutes); real approval will require a verified server-controlled clock and explicit trusted project/account identity.
- A valid offline planning result can be `checklist-ready-offline` and must still report `providerVerified:false`, `dispatchAllowed:false`, and carry **no account secret** or real quota attestation.

The RED scaffold deliberately always returns `blocked`. A passing test for `checklist-ready-offline` is a future GREEN behavior test, not evidence of real Google account access.

## 4. Project-level one-shot design — not implemented persistence

Function `claimGeminiTrialProjectOffline(preflight, consent, ledger)`:

- Require `checklist-ready-offline` and `providerVerified:false`, `dispatchAllowed:false`.
- Check exact preflight review digest against separately reviewed digest, explicit adult developer consent and independent exactly-one-call confirmation; enforce strictly ordered, nonexpired short synthetic approval timestamps using **injected test time**.
- Forbid forged project aliases/digests. Acquire one **project-scoped** claim, not merely a digest claim: an attacker should not obtain a second request simply by altering a prompt or output body and generating another digest.
- Inject `GeminiProjectTrialLedgerV1.claimProjectOnce(projectAlias)` with promised **atomic uniqueness across all process instances and restarts**. The tests supply a shared in-memory fake solely to establish expected call semantics. **This fake is NOT a production-persistent DB, crash-safety proof or authenticated project identity.**
- One successful claim gives `claimed-offline` with `dispatchAllowed:false`. Concurrent loser, replay, failed persistence, thrown private details, missing approval and ambiguous outcome must fail closed; no automatic retry or permit reopening.
- This stage **does not send**, does not authorize actual provider transmission, and cannot access or generate credentials. A separate user approval would be required even after future GREEN verification.

### Unsolved architecture and compliance blockers for ANY real call

1. **Project identity:** independently verified provider project ID/tier/model access; a user-supplied alias is not authority.
2. **Atomic persistence:** choose and review a real transactional datastore and scoped storage key; durable consume-before-dispatch across multiple servers; crash recovery that NEVER reopens uncertain attempts; no secret storage in publicly accessible browser.
3. **Billing:** user-approved actual project and billing state, rate/cost confirmation, and independently enforced conservative project budget and hard request count; avoid claiming Google spend caps eliminate all charges.
4. **Identity/consent:** authenticated adult developer and exact reviewed outbound bytes, bound to a real server time and explicit one-call approval.
5. **Native wire and response:** a separately reviewed transport enforcing <=256 native max output; actual model/structured schema compatibility; finite timeout, fail-closed refusal/error, bounded response, private usage receipt, no retry.
6. **Scope/policy:** no public student/minor or public EEA free use; re-read applicable terms before any actual call. No public deployment, API routes or front-end wiring under RED.

No actual Gemini request or account action is authorized by E4-B3C-D RED or by future OFFLINE GREEN alone.

## 5. RED behavior matrix and acceptance criteria

The 15 trial-evidence tests cover positive success expectations (which **must fail** against inert RED), synthetic-only metadata disclaimers, exact SHA-256 digest, invalid previews, unreviewed or stale project/model/terms/billing/quota evidence, simulated cost ceilings, native schema/cap acknowledgments, and no network/client wiring.

The 12 project-claim tests cover success expectations (which **must fail** against inert RED), project-alias rather than digest-scoped uniqueness, cross-caller replay, concurrency, missing consent, digest mismatch, fake time-window defects, missing storage/error sanitization and no HTTP dispatch.

A valid RED milestone has:
- `npx tsc --noEmit` passes and ESLint reports zero errors/warnings.
- Both new test suites import and **execute**, with nonzero **behavioral assertion failures** of missing capabilities, rather than TypeScript, fixture, import or process errors.
- `npm run build` succeeds and `git status` is clean on the tracking branch.
- All previously accepted modules remain unchanged. The earlier observed **2,739/2,739** suite result remains the frozen baseline, not a new observed count on this RED branch.

### Commands for user's Windows PowerShell checkout

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-d-gemini-trial-preflight-red
git status

npx tsc --noEmit
npm run lint
npx vitest run tests/e4b3cDTrialEvidence.test.ts tests/e4b3cDProjectClaim.test.ts
npm run build
git status
```

**If a new test fails due to static TypeScript checking or a test-harness bug, repair only new files and reverify RED.** Do not relax a safety assertion to make RED "green."

**Next formal permission:** After the user verifies behavior-driven RED, separately request approval for E4-B3C-D **OFFLINE GREEN** limited to the new preflight module and this documentation. Even later GREEN acceptance does not approve Google account access, credential setup, persistent storage provisioning, live API requests, deployment, merges or public release.


## 6. October 21, 2026 — behavior-driven RED formally verified by user

The user supplied a Windows PowerShell transcript on branch `feature/e4b3c-d-gemini-trial-preflight-red` (origin-tracking, clean working tree). Actual observed results:

| Verification | User-observed result |
| --- | --- |
| `npx tsc --noEmit` | Passed, no diagnostics |
| `npm run lint` | Passed with no reported errors or warnings |
| Focused `npx vitest run tests/e4b3cDTrialEvidence.test.ts tests/e4b3cDProjectClaim.test.ts` | **9 expected behavioral failures, 18 passing tests (27 executed in 2 suites), 912ms** |
| Trial evidence suite | **3 expected failures, 12 passes (15)** |
| Project claim suite | **6 expected failures, 6 passes (12)** |
| `npm run build` | Next.js 16.3.5 production compile, TypeScript and static page generation passed |
| `git status` | Up-to-date branch, clean working tree before this documentation-only commit |

All nine failures were caused by the intentionally inert RED functions returning `blocked` where a future offline GREEN `checklist-ready-offline` or `claimed-offline` response is expected; the retry test also correctly demonstrates that the RED stub has not yet invoked the injected ledger. No import/TypeScript failure was shown. The Vite native config-loader advisory was nonblocking.

**RED gate disposition:** Valid behavior-driven RED, ready for **separate E4-B3C-D OFFLINE GREEN user approval**. Do not implement any GREEN logic before explicit permission.

The next authorized implementation, if separately approved, is limited to `lib/exploreGeminiTrialPreflight.ts` and milestone documentation: synthetic manual-evidence validation, exact preview digest, bounded hypothetical cost check, strict local/adult audience review, and project-scoped one-shot reservation using **only an injected mock/durable-ledger interface**. No SDK, HTTP request, Google AI Studio access, keys, real project quota/billing lookups, account changes, deployed persistence, routes, UI, merge or release.

**Important:** The prior full **2,739/2,739** regression baseline was verified on E4-B3C-C; no full test suite was rerun in this RED verification. Later GREEN target is mathematically **2,766/2,766 across 165 suites**, not yet measured. A simulated ledger does not establish real cross-worker durability. Live Gemini trial: **NOT AUTHORIZED**.
