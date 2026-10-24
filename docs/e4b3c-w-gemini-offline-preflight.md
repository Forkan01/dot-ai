# E4-B3C-W — Gemini Real-Trial Preparation (Offline Only)

**Date:** October 24, 2026
**Status:** Implemented; awaiting user Windows verification.
**Branch:** feature/e4b3c-w-gemini-offline-preflight
**Accepted immutable parent:** E4-B3C-V acceptance 3076ad352af5df6ab2ec505079c3a6b31600d3c2.
**Previous observed baseline:** 3,071 tests passed and two POSIX-only skipped, 189 test files, clean Git, TypeScript, lint and build green.
**User choice:** Windows persistent ledger creation is deferred. This W stage does not touch or require it.

## 1. Approval and implementation scope

The user approved starting W: review real Gemini API prerequisites, choose an offline candidate model, examine billing/key requirements, and prepare a strictly nonexecuting request shape. They have **not** approved retrieving or provisioning keys, sending provider requests, incurring charges, or creating the ledger.

Exactly four new W files, no changes to frozen C–V implementation:

1. lib/exploreGeminiWOfflinePreflight.mjs — pure strict fixed sample schema validator; all real readiness gates locked.
2. scripts/dot-gemini-w-offline-preflight.mjs — two commands, --status and --preview; no file IO, key lookup, environment access or network.
3. tests/e4b3cWOfflinePreflight.test.mjs — 21 focused safety and CLI tests.
4. docs/e4b3c-w-gemini-offline-preflight.md — this guide.

No existing Next.js routes or Gemini transport adapters are wired to W.

## 2. Reviewed current Google documentation — October 24, 2026

- **Model candidate:** The currently documented stable text-output model gemini-3.5-flash-lite is an inexpensive candidate for a single short educational DOT experiment. W does **not** verify that this model is enabled in the user's actual Google project, nor promise future availability.
- **API request envelope:** Google documents POST /v1beta/models/{model}:generateContent, with one user contents turn, its parts containing text, and a generationConfig. W only illustrates that JSON structure with a synthetic fixed prompt; it constructs no actual HTTP request and contains no provider hostname or authorization header.
- **Key type:** Google now distinguishes standard project-associated API keys from newer authorization keys tied to a Google Cloud service account. New keys created in AI Studio generally use the authorization-key model. Key restrictions and service account permissions need deliberate review. Never put an actual key in Git, a client-side bundle, this chat, command arguments or logs.
- **Key handling for future integration:** Local development may use an OS credential facility only after reviewing secure provisioning and retrieval; a production web application should make requests through an authenticated backend using server-side secret storage. W does not touch either system.
- **Pricing observation, not a guarantee:** Google's published standard paid-tier gemini-3.5-flash-lite rates, as reviewed, are USD 0.30 per 1M input tokens and USD 2.50 per 1M output tokens. Actual model availability, free-tier eligibility, input token count, thinking tokens, taxes, charges, price changes and cost ceiling remain unknown to W. The example includes a requested maximum of 128 output tokens and no tools, but that alone is not a billing spending cap.
- **Quota/cost:** Quotas are project-specific and model-dependent. Google warns project spend caps can be exceeded because usage/billing processing may lag about ten minutes. A set spend cap or budget alert cannot be treated as hard transactional authorization.

Official documentation to recheck immediately before any real request:
- https://ai.google.dev/gemini-api/docs/models
- https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite
- https://ai.google.dev/gemini-api/docs/api-key
- https://ai.google.dev/gemini-api/docs/generate-content/text-generation
- https://ai.google.dev/gemini-api/docs/pricing
- https://ai.google.dev/gemini-api/docs/billing
- https://ai.google.dev/gemini-api/docs/rate-limits

## 3. Safe commands

~~~powershell
node scripts/dot-gemini-w-offline-preflight.mjs --status
node scripts/dot-gemini-w-offline-preflight.mjs --preview
~~~

The CLI always emits a DOT_W_GEMINI_PREFLIGHT JSON report. The status response remains blocked for live activity, reason W_LIVE_PRECONDITIONS_NOT_VERIFIED.

The preview contains this fixed synthetic design fixture, **never an actual Gemini call**:

~~~json
{
  "model": "gemini-3.5-flash-lite",
  "endpointPathTemplate": "/v1beta/models/{model}:generateContent",
  "expectedMethod": "POST",
  "requestBody": {
    "contents": [
      {
        "role": "user",
        "parts": [
          {
            "text": "Explain photosynthesis to a student in exactly three short steps."
          }
        ]
      }
    ],
    "generationConfig": { "temperature": 0, "maxOutputTokens": 128 }
  }
}
~~~

All emitted identity, project, billing, rate-limit, credential and consent flags remain false. The ledger is not checked, modified or required. The fixed prompt is not a real-user input. This artifact does not make a request, claim a quota, reserve a spend attempt, or prove cost.

No other CLI modes or command arguments are accepted.

## 4. First Windows verification — no ledger and no network

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-w-gemini-offline-preflight
git status

node scripts/dot-gemini-w-offline-preflight.mjs --status
node scripts/dot-gemini-w-offline-preflight.mjs --preview

npx vitest run tests/e4b3cWOfflinePreflight.test.mjs
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected, not user verified:** 21 passing W focused tests; 3,092 passing plus 2 POSIX-only skipped, 190 test files total; TypeScript, lint and build pass; clean Git.

These commands neither initialize the Windows ledger nor request any Google credential.

## 5. Future permission boundaries

Before a *real* provider request there must be a separately reviewed account-specific Google AI Studio project, service-account/key restrictions, billing and quota tier, exact model availability, request body and current price. Protected key provisioning and native user-presence proof must be implemented and validated independently, with no secrets in the chat or repository.

The user deferred ledger creation. W neither demands one now nor supplies any replacement for durable one-use enforcement. A real trial cannot rely on the uninitialized ledger for replay or global spend protection.

Real credential access needs its own explicit approval. A **specific potentially billable single request** needs a separate later approval. No retry on ambiguous dispatch. All W statuses keep providerRequests=0, credentialLoaded=false and dispatchAllowed=false.

**W ACCEPTANCE SCOPE:** offline readiness documentation and a fixed, keyless request-structure preview only. No live Gemini request, credential read, Google project verification, spend or ledger mutation.
