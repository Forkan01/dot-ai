# E4-B3C-P — First Real Gemini Trial: Trust, One-Use and Consent Design

**Date:** October 22, 2026  
**Status:** DESIGN COMPLETE / NOT AUTHORIZED FOR PROVIDER ACCESS. Documentation-only, no credential or network action.  
**Branch:** `feature/e4b3c-p-one-call-authority-design`  
**Accepted immutable parent:** E4-B3C-O `1c023a4f9035681c9acb553bfa4d23351052c868`. Last user-observed verified baseline: **2,974/2,974 tests in 183/183 files**, TypeScript, ESLint, Next.js production build, clean checkout.

## 1. Decision and scope

This stage follows the user's "ok, next" instruction under standing consent for routine, non-sensitive DOT AI development. **P does not enable real Google connectivity, touch credentials, provision a shared authority, change security settings, deploy, or modify frozen code.** A genuine call or handling a real key requires a new **explicitly scoped** consent. This is a specific trust design and action-oriented release decision, not a redundant synthetic permission check.

**Changes allowed here:** this new documentation file only on an isolated branch. C–O code and tests, all app/API routes, `package.json`, .env, billing and account remain untouched.

## 2. Grounded inventory: what exists and what it proves

| Accepted component | What it really proves | What it explicitly does NOT prove |
| --- | --- | --- |
| E–G, I synthetic request/receipt validation | Strictly shaped local request JSON, SHA-256 serialization, offline fake response/usage validation | Actual provider availability, authenticated Google responses or a valid live spend authorization |
| H–K trust/admission with injected mock store | Consistency of caller-supplied mock identity and simulated one-use callback; fail-closed synthetic workflow | Genuine identity provenance, durable shared atomic authorization, project-wide uniqueness |
| L local developer dry-run | Visible synthetic success, blocked replay, crossed session and simulated 429; no real provider traffic | Real lesson text or a DOT scene created by Gemini |
| N dormant real-API adapter | A fixed HTTPS endpoint and single-POST **source path**, checked request format, size/timeout limits; **two locks permanently false** | Reachable dispatch, secure key storage, true consent, cross-process spend limits, actual compatibility of live responses |
| O offline operator label + file tombstone | OS-account *label* equality and `O_CREAT|O_EXCL` duplicate exclusion in a single directory under ordinary OS filesystem assumptions | Authentication against a compromised process, ACL/TPM attestation, global project enforcement, malicious folder reset, power-loss durability, real key handling |

**Conclusion:** It would be incorrect to say that N/O authorizes even one live call. In particular, no number of positive mock tests can change `LIVE_DISPATCH_ARMED=false` or `trustedLocalTrialAuthorizationAvailable(...)=false` into a legitimate authority.

## 3. Two distinct deployment decisions (do not conflate them)

### Track A — ONE manually supervised developer experiment (the first live trial)

This is a **private, human-operated, single-process, single-machine** test, not a deployed feature. It is feasible only if the user separately approves a narrow threat model: an uncompromised personal machine/operator, no other hosts using the same project key, a manually checked dedicated test project, and a local irreversible attempt ledger. It is **not** honest to claim project-global exactly-once guarantees for this track.

Requirements: a dedicated throwaway test key restricted to the Gemini API and the chosen project where possible; user confirms project billing status and a spending threshold without enabling billing automatically; a fresh local-only runner not wired to Next.js routes; explicit confirmation for the **exact single request**, no automatic retry; OS-private key injection without echo or command-line arguments; reservation persisted before sending; timeout and broken connection mark the attempted send **spent/uncertain**. Any attempt to rerun—even if no response arrived—is denied.

**Approval decision pending:** The user must explicitly choose whether this narrowly scoped *manual experiment* is acceptable despite the absence of project-global enforcement. Without that consent, do not activate the N adapter.

### Track B — Trusted single-use authority appropriate for broader use

For cross-host, multi-worker, restarting services or a higher-assurance guarantee, the only defensible path is **server-owned authenticated authority + a shared transactional project ledger**. Identity/session/client-side payloads, O's OS-username check, a local Set, or even a local exclusive file cannot be the global ledger.

Recommended contract: a server-only admin/developer role proven by trusted IdP/OS authority *outside caller-controlled JSON*, paired with a protected transactional DB or comparable managed atomic compare-and-set keyed by immutable Google project ID (not a caller-chosen alias). Shared storage must be secured, provisioned and tested for recovery and cross-process uniqueness. Implementing actual cloud identity, secret management or durable storage is **future sensitive work requiring explicit approval**.

**Recommendation:** Do not build production infra just to make one experimental learning-response request. Decide Track A vs B explicitly. For DOT's later student-facing product, use Track B, not the Track A exception.

## 4. State machine for future one-use trial runner

The following is a **design**, not an existing runnable implementation:

```text
OFFLINE_REVIEW
      |
      v
VERIFY_REAL_OPERATOR_AND_PROJECT   --fail--> DENIED (0 sends)
      |
      v
CHECK_EXPLICIT_ONE_CALL_CONSENT    --fail--> DENIED (0 sends)
      |
      v
VERIFY_LIMITS_AND_SECURE_KEY_PATH  --fail--> DENIED (0 sends)
      |
      v
ATOMIC RESERVE PROJECT ATTEMPT     --fail--> DENIED (0 sends)
      |
      v
MARK ATTEMPT SPENT BEFORE SEND
      |
      v
ONE HTTPS POST TO GEMINI
    /       |         \
 200      4xx/5xx   timeout/unknown
  |          |          |
  v          v          v
VALIDATE   DENIED     UNCERTAIN
  |          |          |
  v          v          v
RECORDED SPENT / NEVER AUTOMATICALLY RETRY
```

**Irreversible invariant:** once the intent has crossed the local or global spent-before-send boundary, subsequent invocations MUST NOT send again, regardless of HTTP response, parse error, timeout, crash, or unconfirmed socket outcome. A response failure may incur usage; no request refund may be assumed. A caller's "retry" button, alternate directory, new session, or relabeling of request data must not bypass a genuine trusted global claim.

The trusted runner must be the **only process** allowed to access the real key. Merely showing a confirmation prompt while exposing an API key to arbitrary scripts cannot enforce one request.

## 5. Consent record: exact data required before key access / first send

This proposed record is *information the operator reviews*, not an unsigned JSON boolean that turns into authorization:

| Field | Required decision |
| --- | --- |
| Actual Google project | Verified project ID (not only a synthetic alias), whether key is API-restricted, account ownership and quotas |
| Model & API | `gemini-3.8-flash`, stable `POST /v1/interactions`; re-verify account availability and API version shortly before execution |
| Content scope | Exact locally previewed safe lesson prompt and non-sensitive system instruction; text-only single turn |
| Storage/privacy | Explicit `store:false`; `stream:false`, `background:false`, `tools:[]`; user accepts tier-specific provider handling |
| Attempt budget | Exactly **one** HTTP attempt; no redirects, retries, follow-up retrieval, tool calls or chained provider requests |
| Input/output bounds | Compact prompt, max `generation_config.max_output_tokens:128` in current N plan, 5s deadline, 65,536-byte response read limit |
| Monetary scope | Confirm pricing tier, rate, billing switch, and acceptable *total* spend; do NOT claim 128 output tokens guarantees the total price because thinking tokens, actual metering and tier may differ |
| Consent | New explicit approval for the particular project/request and acceptable costs, after all conditions above are shown |
| Stop conditions | Any unknown billing/project entitlement, unavailable model, untrusted operator, denied ledger claim, suspected key leakage or changed provider terms => no send |

An approved record is **one-use and not transferable** to future models, prompts, projects, accounts or executions. Do not send actual key values into ChatGPT, GitHub, source code, unit tests, CLI arguments, logs, checked-in .env or browser code.

## 6. Credential boundary (future, not implemented)

1. After project and consent are checked, a protected *local host process* obtains the key from an explicitly selected, OS-protected secret source. Do not add a generic `process.env` fallback without reviewing leakage, process inheritance and access control. Avoid command-line key arguments and copied keys in logs.
2. The host's real operator authority is established **outside** the model of caller-provided session/JSON/filename fields, and the host is kept off the public web.
3. The protected host owns the one-use ledger and hands a **short-lived in-memory** key only to the one validated HTTPS request path; no background process or additional request may use it.
4. Scrub/omit provider response text, headers, request bodies and keys from routine logs. Capture only sanitized status, conservative attempted-send accounting and provider-reported token usage where available.
5. On unexpected response metadata/schema, report `unconfirmed` / blocked rather than bypassing G's frozen synthetic fixture validator. Actual response compatibility must be newly validated with real evidence, and any changes to frozen validators separately scoped.

Do not represent a browser localStorage item, unverified `.env` text or handwritten operator username as trusted secret management.

## 7. Current publicly documented API/pricing (not an entitlement check)

As checked October 22, 2026:

- Google documents Gemini **`gemini-3.8-flash`** and the stable Interactions API creation endpoint `POST https://generativelanguage.googleapis.com/v1/interactions`. A given Google project may still be ineligible or quota-constrained.
- Its published standard paid text rates through **2026-12-31** are **USD $0.75 / 1M input tokens** and **$3.75 / 1M output tokens (including thinking)**; on **2027-01-01** these rates are scheduled to become **$1.50** and **$7.50** respectively. Eligible standard free-tier input and output are listed free; free-tier eligibility is unknown without the user's project.
- The published standard pricing comparison says free-tier content may be used to improve Google products; paid-tier standard content is listed differently. Review the chosen tier's privacy terms before submitting personal materials.

Official documentation:  
https://ai.google.dev/gemini-api/docs/pricing  
https://ai.google.dev/gemini-api/docs/whats-new-gemini-3.8  
https://ai.google.dev/api/interactions-api-v1  
https://ai.google.dev/gemini-api/docs/interactions-overview

This P stage looked up **public product documentation only**, not any account, API model list using the user's key, provider usage data, secret store, project billing settings or actual network inference endpoints.

## 8. Engineering release gates and decision

| Gate | Present status |
| --- | --- |
| 2,974 passing offline DOT tests | **YES**, last user-observed on O |
| N real-API-shaped code exists | **YES, DORMANT** |
| N two hard dispatch locks remain false | **YES, DO NOT ALTER** |
| Offline O local file claim / user-label checks | **YES, but not trusted global controls** |
| Actual project ID, model entitlement, quota and tier | **UNKNOWN** |
| Protected user-approved secret source | **NOT IMPLEMENTED** |
| Real authenticated trusted developer operator | **NOT IMPLEMENTED** |
| Production shared durable atomic project claim | **NOT IMPLEMENTED** |
| User selection of Track A exception or Track B | **NOT DECIDED** |
| Exact one-call spending threshold and live consent | **NOT APPROVED** |
| Actual live request | **NOT AUTHORIZED / NOT SENT** |

**DECISION: LIVE TRIAL BLOCKED.**

The next *substantive* engineering stage should be a specifically authorized private runner with real operator/secret controls according to the chosen Track, rather than another fake "trusted" receipt module. It must not silently patch the frozen N double locks or wire into DOT's ordinary Explore/Infographic routes. Its source and tests should first be reviewed entirely offline before the separate real-call consent and account/billing checks.

**No code, secrets, tests, deployment, purchases, billing changes or provider requests were created in P. The inherited verified baseline remains 2,974/2,974 in 183 files.**
