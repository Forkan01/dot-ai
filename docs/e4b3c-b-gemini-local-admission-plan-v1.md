# DOT AI — E4-B3C-B Gemini Local Admission & Free-Tier Plan v1

**Date:** 2026-10-19  
**Status:** Planning only, user-authorized. No code, tests, routes, environment variables, credentials, external calls, billing actions, deployment, or UI changes authorized.  
**Intended branch:** `feature/e4b3c-b-gemini-safety-plan`, created from formally accepted E4-B3C-A.  
**GitHub delivery status:** Markdown creation was not accepted by the GitHub integration; this local copy is supplied for review. Do not describe it as committed.

## 1. Product direction and frozen baseline

DOT AI will experimentally use Google Gemini first and retain OpenAI as a later alternative behind DOT's existing provider-neutral learning contracts. Generated explanations and lessons remain *unverified proposals* that require human approval. Nothing can automatically update the DOT particle engine, authored lesson scenes, Explore, Infographic, or Studio.

- **E4-B3C-A accepted 100%:** The injected-only Gemini Interactions transport passed 45/45 focused tests and 2,658/2,658 full regression tests across 159 files. TypeScript, ESLint (zero errors/warnings), and the Next.js build (7/7 static pages) passed in the user's last verification. Formal acceptance was explicitly given on 2026-10-19 and recorded in the accepted milestone's GitHub documentation.
- **E4-B3B:** Previous mock one-shot safeguards are automated GREEN-verified but *not separately formally accepted*. They are offline simulation, not a real spending or security control. Do not silently change or reuse them as a live Gemini gate.
- **E4-A/B1/B2/B3A:** Accepted prior schema, validation, local mock route, and offline OpenAI transport remain frozen. Current `lib/exploreGeminiTransport.ts` accepts only synthetic offline credentials and an injected HTTP callback. It has no default network connection and is not wired to a Next.js API route.

**This planning stage permits documentation only.**

## 2. Gemini account eligibility, free-tier restrictions and terms

The public Gemini 3.8 Flash pricing page lists standard free-tier text input and output at *free of charge*, but this does **not** prove the user's Google AI Studio project has the correct tier, model access or unused quota. Before any future approved external call, inspect the exact project and model in AI Studio.

Google describes separate usage limits for **requests per minute (RPM), input tokens per minute (TPM), and requests per day (RPD)**, with some model-specific dimensions. Limits apply **per project**, not per API key; rate limits are not guaranteed and can change. Do not invent a daily allowance or assume that a second API key creates more free quota.

Google's billing guide describes optional project spend caps and billing-account limits. Project spend caps have enforcement/reporting delays and should not be interpreted as hard per-request protection. A free-quota listing is not proof that a linked paid account can never incur charges. No billing tier change or payment setup is authorized.

Google's Gemini API Additional Terms (effective March 23, 2026) require adult developers and restrict API clients aimed at or likely to be accessed by minors. Making API clients available to users in the EEA, UK or Switzerland requires Paid Services. The terms separately apply Paid Services *data-use provisions* to EEA API usage even on unpaid quota; this is **not** a waiver of those client-deployment restrictions. DOT's envisioned schoolchildren product must not use an assumed free-tier Gemini deployment without an appropriate compliance/provider review.

Official documentation to recheck before any live trial:

- Pricing: https://ai.google.dev/gemini-api/docs/pricing
- Rate limits: https://ai.google.dev/gemini-api/docs/rate-limits
- Billing and spend caps: https://ai.google.dev/gemini-api/docs/billing
- Gemini 3.8 Flash model: https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash
- Interactions API: https://ai.google.dev/api/interactions-api
- Terms: https://ai.google.dev/gemini-api/terms
- AI Studio project view: https://aistudio.google.com/

## 3. Proposed first manual trial — not authorized yet

A single benign Explore explanation is the recommended first external experiment:

```text
Mode: explain-object
Authored lesson: circuit-components
Object: switch
Candidate prompt: Explain the switch in this circuit.
Output: unverified DOT proposal, explicit human approval required
```

The short prompt is **not** the complete outbound request: the accepted DOT pipeline builds additional trusted system instructions and lesson context. Before sending anything externally, the user must be shown the **exact serialized outbound system instruction and user context** and confirm that it contains no personal, student, private business, uploaded file, scene-particle or account data. No Google Search grounding, code execution, tools, image uploads, or background sessions in this trial.

## 4. Proposed future admission gate (design only)

A separately approved offline RED/GREEN phase may create a new Gemini-specific local admission module and fake-network tests. It must never turn on the existing E4-B2 mock route or call the existing offline adapter with a real credential without new authorization.

Requirements to test and implement **only after specific RED then GREEN permissions**:

1. **Development-only, disabled by default.** Strict loopback `localhost`/`127.0.0.1`, explicit development port, same-origin POST, Host and forwarded-header validation, safe fetch-site metadata. Reject LAN and hosted/public origins. Same-origin checks are not production authentication.
2. **Two independent consents.** The user must approve sending an exact, displayed benign request to Google and separately approve one potential billable request; client booleans alone cannot authorize a live call. Maintain a short-lived server-held one-use approval.
3. **Single-call admission.** Prevent parallel requests and repeats. Synchronously reserve pending admission *before* asynchronous body processing (preserving the lesson from E4-B3B), then irrevocably consume the one-use permit before any dispatch. Never retry after 429, timeout, refusal, errors or ambiguous completion.
4. **Restart durability.** An in-memory permit is not sufficient for real network/billing limits across server restart, hot reload or multiple processes. A future live mechanism must address this separately or use an explicitly approved single-process manual launcher with strict isolation.
5. **Strict server input and model.** Fixed lesson/object ID, small bounded JSON request, UTF-8 validation, trusted input token counter, allowlisted exact Gemini model and API endpoint, and no caller-supplied budget, schema, model, secrets, tools, auto-apply or file data.
6. **True native output-token limit.** Current accepted Gemini adapter sends `generation_config.max_output_tokens:4096` from the E4-B1 contract. A smaller *estimate* in the safety gate would not reduce what Google can produce. A future separately authorized change must enforce a lower bound at the actual native request, possibly a provisional **256 output-token** target, after testing that structured JSON and any thinking-token behavior still fit. Otherwise stop and redesign before live use.
7. **Quota and pricing readiness.** Check current free tier, model quota and remaining RPM/TPM/RPD in AI Studio; if paid billing is linked, require explicit user approval of any monetary risk. Calculate conservative estimates from measured input tokens, native output cap and current applicable token rates. A price estimate is not a provider-enforced limit.
8. **No secret leaks.** A future API key must be provisioned by the user privately into a Git-ignored server-side configuration, not pasted into chat, committed, sent to a browser, or logged. Keys inherit project quota and billing status.
9. **Sanitized response and receipt.** Validate Google-native completion, output size, status, strict JSON and safe single-model-output structure. Pass only candidate text through unchanged E4-B1/E4-A validators. Private diagnostics may retain status, model, token counts or `unknown`, but never prompt bodies, keys or raw provider metadata. No automatic edits or student UI changes.

**Mock acceptance is not live compatibility.** A passing fake test does not confirm Google supports the deeply nested new-lesson schema or that generated educational content is factually correct. First prove the simple switch explanation with one separately approved real request; consider full-lesson generation later.

## 5. Approval checkpoints

| Gate | Status |
| --- | --- |
| E4-B3C-A Gemini offline adapter | **Formally accepted 100%.** Frozen. |
| E4-B3C-B planning (this file) | **Authorized.** No implementation. |
| E4-B3C-B RED offline consent/quota tests | **Not authorized.** Separate approval needed. |
| E4-B3C-B GREEN fake-only admission | **Not authorized.** Separate approval after RED. |
| Live-native token cap, secret and persistent one-shot safeguards | **Not authorized.** Separate RED/GREEN and verification. |
| Exactly one external Gemini call | **Not authorized.** Separate model, terms, account, privacy, quota and cost confirmation. |
| Student UI, public/EEA/minors deployment, OpenAI live, merge | **Not authorized.** Separate review and approval. |

**Next proposed decision:** "Do you approve E4-B3C-B specification and intentionally failing RED tests only, using synthetic fixtures and simulated Gemini responses?"

## 6. Documentation-only verification and checkout

Once this file is committed, compare the planning branch with formally accepted `feature/e4b3c-a-gemini-offline-red`: it should contain **one added Markdown file only**. No tests or builds are claimed for a documentation-only branch. The last user-verified baseline is 2,658/2,658 tests in 159 files.

The new branch exists but this file's GitHub creation was blocked. To place it in the intended branch manually after review, switch to `feature/e4b3c-b-gemini-safety-plan`, save the file at `docs/e4b3c-b-gemini-local-admission-plan-v1.md`, then stage and commit this Markdown file only. Do not configure credentials or run a live provider request as part of planning.
