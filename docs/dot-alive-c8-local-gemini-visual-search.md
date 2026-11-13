# DOT Alive C8A — Local Gemini Visual Search Pilot

Branch: feature/dot-alive-c8-local-ai-visual-search
Base: C7A unified learning shell (PR #22)
Status: Source and regression tests committed; Windows test, lint, TypeScript, production build, browser verification, and actual Gemini generation PENDING. Not released.

## User journey

- Existing authored Sun/Earth, circuit, adaptive and infographic lessons run offline in the established C7 in-page renderer.
- For a new topic (4–120 characters) when the local pilot is enabled:
  1. The browser sends exactly one user-triggered request to /api/ai/alive.
  2. The server sends one Gemini generateContent request.
  3. The answer must pass AM semantic recipe, bounded geometry, point-budget and teaching-step checks.
  4. An in-page visual-plan review opens with no URL navigation.
  5. The student explicitly clicks Render temporary DOT preview.
  6. Existing AH/AJ geometry compiles real DOT points with Explore part inspection or Infographic guided steps.
  7. Aquarium returns to the homepage; generated material is not persisted.
- Offline mode remains the default. The automatic local availability GET never calls the provider.

This is AI-generated topic-to-visual teaching, NOT live Google web search, an authoritative factual source, an unrestricted scene engine or a physics simulation. Human science and visual-quality review remain essential.

## Local opt-in

1. Confirm local .env.local stays ignored by Git (.gitignore contains .env*).
2. Add these lines to the local .env.local, using your own real key without sending that key through chat or committing it:

    DOT_ALIVE_AI_LOCAL_ENABLED=true
    GEMINI_API_KEY=<YOUR_OWN_GEMINI_API_KEY>
    DOT_ALIVE_GEMINI_MODEL=gemini-3.5-flash-lite

   The model must be available to your Gemini API account. The Next.js server does not automatically read the Windows Credential Manager entry created for the old PowerShell pilot.
3. Restart Next.js on loopback only:

    npm run dev -- --hostname 127.0.0.1

4. Open http://127.0.0.1:3000 and look for the Local Gemini pilot ready hint.
5. First test curated offline lessons; then enter a new topic such as How does photosynthesis work? in Explore or Infographic. Submitting can incur API charges. A failure, timeout or invalid response may have used quota; DO NOT immediately retry.
6. Review the generated steps; only render if you wish to inspect them temporarily. No automatic saved output.
7. Disable by setting DOT_ALIVE_AI_LOCAL_ENABLED=false and restarting. Production remains denied regardless of this flag.

## C8A local-readiness 403 fix

Next.js 16 may normalize a loopback request URL from 127.0.0.1 to
localhost, while Host/X-Forwarded-Host retain another loopback spelling.
The original C8A exact-host-string match returned 403 even for legitimate
local requests. The fix accepts localhost, 127.0.0.1 and [::1] aliases
only when they have the same port, and keeps remote hosts/forwarded hosts,
cross-port aliases, external Origin, and HTTPS blocked.

After pulling the fix, stop/restart the development server on loopback:

    git pull --ff-only
    npx vitest run tests/dotAliveC8LocalAiSearch.test.ts
    npm run dev -- --hostname 127.0.0.1

From a separate PowerShell tab, the following is a safe **no-Gemini-call**
readiness check:

    Invoke-RestMethod http://127.0.0.1:3000/api/ai/alive

Expected: enabled = true, or enabled = false if the local opt-in or key
is not loaded. If an HTTP error remains, inspect only response status/body
(no secrets or environment dumps):

    curl.exe -i http://127.0.0.1:3000/api/ai/alive

When enabled is false, check exact local variable NAMES, not values:
DOT_ALIVE_AI_LOCAL_ENABLED, GEMINI_API_KEY, DOT_ALIVE_GEMINI_MODEL.
Restart the server after modifying .env.local. No model call is made until
the user submits a previously unsupported topic.

## C8A failed-generation diagnostics (no new generation request)

The first live attempt returned the generic UI error. The previous C8 code
discarded upstream status and model validation errors, so that failed call's
exact cause **cannot be reconstructed** from this message. Do not replay the
generation prompt merely to obtain the error or refresh a status.

This milestone adds one safe, deliberate metadata query to Google's models.get
endpoint. It asks whether the configured model is available with the
configured key and supports generateContent. This is **one read-only API GET**,
not a token-generating request. Run locally in the project root:

    git pull --ff-only
    npx vitest run tests/dotAliveC8LocalAiSearch.test.ts tests/dotAliveC8Diagnostics.test.ts
    npx tsc --noEmit
    npm run lint
    node scripts/dot-alive-model-check.mjs

Share ONLY the output line starting DOT_ALIVE_MODEL_CHECK; it is designed to
show no API key, prompt, account data or upstream response body. Possible
results include:
- model-ready / generateContentSupported:true — model and key support model
  metadata access. It does NOT prove complex DOT generation will succeed.
- provider-rejected-metadata with httpStatus 400/401/403/404/429 — the
  configured key, permission, model identifier or quotas require review;
  diagnose the status before trying generation.
- model-unsupported — metadata was available but generation is unsupported.
- model-metadata-unreachable — network or timeout, not proof key invalid.

The C8 server now sends only a fixed failure category for subsequent requests
(provider-400/401/403/404/429/5xx, network-or-timeout,
response-incomplete/invalid, or dot-plan-rejected). These categories cannot
retroactively identify the first failed attempt. No error output contains
provider raw bodies, user prompts, secret prefixes or keys.

**Do not use a real generation POST yet**. The isolated metadata checker
is enough for the next debugging step. Tests use synthetic upstream responses
and do not generate content.

## Compact structured-output upgrade after model access verified

The user verified that the exact configured model and key return
DOT_ALIVE_MODEL_CHECK status=model-ready with generateContentSupported=true.
This confirms read-only model metadata access, not that the earlier failed
generation succeeded. The original C8 request asked Gemini for
responseMimeType=application/json but had no schema guiding its JSON fields.

This patch adds generationConfig.responseJsonSchema with a compact subset of
Gemini-supported JSON Schema:
- exact plan, recipe and teaching-step field names;
- 2-4 semantic parts with 1-3 safe geometry paths each;
- polyline/ellipse/bezier geometry, bounded coordinate values, and fixed
  viewport 480x360;
- no unknown fields in the provider schema, matching the existing strict AM
  parser's exact-field policy;
- smaller request instructions emphasizing matching part IDs and step count.

The schema guides generation but does NOT make a plan trustworthy, ensure
scientific accuracy, validate physical relationships or auto-render it.
All AM/AH/AJ structural and point-budget checks remain mandatory; the
proposal is only rendered after the user explicitly selects temporary preview.

The provider might still return HTTP 400 for some unsupported schema/model
combinations, produce truncated output, or fail strict AM semantic checks.
Redacted failure codes introduced earlier are retained for precise next-step
triage. No real generation has been attempted by this patch, and there
are no automatic retries.

Verify this patch BEFORE authorizing another paid trial:

    git pull --ff-only
    npx vitest run tests/dotAliveC8LocalAiSearch.test.ts tests/dotAliveC8Diagnostics.test.ts
    npx tsc --noEmit
    npm run lint
    npm run build

Only after those checks and explicit user decision may the local homepage
submit a single new topic again. On failure, report the fixed error category
in parentheses rather than retrying. Never paste the key or raw provider body.

## Provider-400 compatibility patch (schema simplification)

The configured Gemini model was confirmed accessible via the read-only
models.get check, but a subsequent deliberate generation returned HTTP 400.
The original provider error body was discarded by the C8 transport, so its
exact rejection field is unknown.

Google's structured-output guidance documents 400 INVALID_ARGUMENT failures
for schemas with excessive branching, nested array maxItems and numeric
constraints. The initial DOT schema had nested minItems/maxItems, numeric
minimum/maximum and integer enum values for fixed dimensions/versions.

This patch deliberately removes:
- all minItems/maxItems grammar constraints in the provider schema,
- all numeric min/max grammar constraints,
- numeric enums for versions and fixed viewport dimensions.

The schema still guides the requested JSON object shapes, required keys,
string-category enums and geometry variants. The server's independent
AM/AH/AJ strict validators **remain unchanged**, including the 2-6-part
budget, exact dimensions/versions, length limits, finite geometry and
review-required boundary. The model may still generate an invalid plan,
which is rejected rather than automatically repaired or retried.

Provider HTTP 400 failures are now categorized only via a bounded error
envelope, e.g., provider-schema-400, provider-request-400 or provider-400.
Raw provider messages, request headers, credentials and prompts are never
logged, returned or stored.

**This change has not been validated against the live generation endpoint.**
It reduces known compatibility risks but does not establish the cause of
the earlier 400 or guarantee the next attempt will work. Run these local,
non-generating checks first:

    git pull --ff-only
    npx vitest run tests/dotAliveC8LocalAiSearch.test.ts tests/dotAliveC8Diagnostics.test.ts
    npx tsc --noEmit
    npm run lint
    npm run build

Do not repeat a live AI prompt just to probe schema errors. A later live
trial is a deliberate potentially billable user action and should happen
only once after the updated checks pass.

## Safety boundaries

- Node local-development only; exact loopback URL, same-origin POST, host/forwarded header checks, JSON-only and 2 KiB bounded request body.
- API key and model configured only on the server. Provider host fixed. No user-provided endpoint/model/key, no C8 BYOK, no secret in responses or logs.
- The existing AM validator rejects unknown fields, unsafe geometry, invalid references and unbounded point generation.
- One process-local in-flight guard and 60-second cooldown prevent immediate duplicate attempts; this is NOT durable or a production spending cap.
- No retries, storage, scene mutations, automatic approval, deployment or hidden model calls.
- AI output may be factually wrong or geometrically unclear despite structural validation. Public use later requires authentication, durable rate/spend quotas, observability and a separate security review.

## Windows checks (zero model requests)

    git fetch origin
    git switch --track origin/feature/dot-alive-c8-local-ai-visual-search
    npx vitest run tests/dotAliveC8LocalAiSearch.test.ts tests/dotAliveUnifiedLearning.test.ts tests/dotAliveHomepageIntegration.test.ts tests/dotAlivePreview.test.ts
    npm run lint
    npx tsc --noEmit
    npm run build
    npx vitest run
    npm audit --omit=dev
    git status --short

If the C8 branch already exists locally, switch to it and use git pull --ff-only instead. Stop the dev server before TypeScript/build checks to prevent generated .next file clashes.

Browser acceptance: Aquarium visuals unchanged; curated lessons still open and return at /; disabled pilot shows the truthful offline limit; enabled pilot reports readiness; a new topic triggers one visible request and opens in-page review; explicit approval precedes DOT rendering; inspect parts in Explore and teaching steps in Infographic; return via Aquarium; 390x844 and 320x568 responsive checks; no console or hydration errors; no secret exposure. Production POST denied.

Do not merge or deploy before successful Windows tests, actual browser checks, and visual approval.
