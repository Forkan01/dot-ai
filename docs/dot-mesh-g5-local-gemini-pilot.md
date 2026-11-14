# DOT Mesh Engine G5 — Controlled Gemini Recipe Pilot

**Draft, stacked on verified G4 PR #34. Not merged or deployed.**
Implemented without making any Gemini call. No new BYOK route is installed.

## Purpose

Test whether a model can propose **semantic, parametric 2D mesh
construction data**, not millions of uncontrolled DOT points, SVG,
scripts, raw triangle vertices or arbitrary drawing commands.

DOT Engine G4, not Gemini, owns construction of indexed mesh surfaces,
geometric constraints, material limits, motion envelopes and renderer.

Start with only three closely benchmarked scene types: gearbox,
fixed pulley, three-way branching pipes. An arbitrary user question
is not supported yet; expanding topic coverage requires new
geometry primitives, mechanical contracts and visual evaluation.

## What was implemented

- lib/dotMeshG5PlanValidation.ts:
  Exact JSON key and field validation, permitted primitive shape unions,
  finite dimensional constraints, expected scene semantics, bounded
  object/port/part counts, duplicate IDs, no provider-controlled code,
  G4 mesh compilation, animation-envelope stage validation, <=4500
  triangles, no particle sampling.
  Unknown fields, disconnected geometry, invalid contact, impossible
  dimensions, incomplete mechanics, oversize output -> fail closed.
- lib/dotMeshG5Gemini.ts:
  One-shot Gemini generateContent call with a reference example and
  clearly bounded response. JSON mode and fixed server-only key/model.
  maxOutputTokens=3500, response body <=48KB, no tools, retries,
  streaming, persistence, screenshots, images, or model-written code.
  Provider HTTP status/errors are sanitized. The reference geometry
  is supplied to teach a valid schema, not silently used as a fallback.
- lib/dotMeshG5Http.ts:
  GET for nonbillable readiness; POST requires explicit confirmCost=true,
  two separately enabled LOCAL flags, loopback, same-origin, development
  mode and valid JSON. One in-flight request, 120s process-local
  cooldown and secondary trust-boundary recipe validation.
  Never assume a process-local limiter is sufficient for production.
- app/api/ai/mesh/generate/route.ts:
  Disabled-by-default development-only server route; does not reuse
  live BYOK or the public Explore service. No changes to existing
  Gemini lesson/animation endpoints.
- lib/dotMeshG5Client.ts:
  Nonbillable readiness check. POST only on explicit action, and validate
  the resulting proposal again in the browser.
- components/DotMeshG5Session.tsx:
  Offline G4 reference scene initially. User can select Gear train,
  Pulley, Branching pipes; only a separately enabled, confirmed
  "Generate with Gemini (1 request)" action calls the provider.
  A valid proposed mesh becomes the scene; rejected responses preserve
  the previous verified reference. All renders are Mesh Only.
  The resulting scene is labeled generated, *not scientifically verified*.
- components/DotAlivePreview.tsx:
  Development-only Options -> Samples -> "G5 Gemini mesh pilot -
  Opt-in local testing". This does NOT reroute the student-facing
  generation prompt to the new mesh endpoint.
- tests/dotMeshG5LocalGemini.test.ts:
  Strict recipe and semantic validation, three accepted G4 fixtures,
  no-API readiness, origin/production/flag refusals, cost confirmation,
  one-try mocked Gemini transport, no retries, cooldown, error
  redaction, client validation, preserved G1-G4 and BYOK isolation.

## Safety and charges

ZERO Gemini calls are made by git pull, install, tests, lint, build,
opening the G5 preview or switching offline examples. A model request
is only made when ALL are true:
- server is running in development on loopback;
- both DOT_ALIVE_AI_LOCAL_ENABLED=true and
  DOT_MESH_G5_LOCAL_ENABLED=true are configured;
- server-only GEMINI_API_KEY is present;
- user ticks the *one potentially billable request* checkbox;
- user then presses Generate with Gemini.

The feature is not authorized for public hosting; in production it
returns disabled even if env flags are set. Do not add GEMINI_API_KEY
to browser/client variables or commit .env.local to GitHub.

For one optional local trial, in existing untracked .env.local:

    DOT_ALIVE_AI_LOCAL_ENABLED=true
    DOT_MESH_G5_LOCAL_ENABLED=true
    # Reuse existing server-only GEMINI_API_KEY if already present.
    # DOT_MESH_G5_GEMINI_MODEL=your_verified_available_model

Default model choice follows existing DOT_ALIVE_GEMINI_MODEL if set,
otherwise the existing 3.5-flash-lite fallback. **Actual model access
and pricing must be checked on the intended Google project** before a
paid click. Never assume a model is available from its string alone.

To keep G5 fully offline, leave DOT_MESH_G5_LOCAL_ENABLED unset/false.
The viewer still shows working G4 sample meshes, and no model call
is possible. Changes to environment files require restarting Next.js.

There is no automatic retry after a 4xx/5xx/invalid proposal; check
Google usage separately before trying again. A failed attempt may
still incur billable tokens. The in-memory cooldown is neither a
durable budget ledger nor multi-user authentication.

## Local QA

Stop the local development server and switch branches:

    git fetch origin
    git switch --track origin/feature/dot-engine-g5-local-gemini-mesh-pilot

    npm run test:g5
    npx tsc --noEmit
    npm run lint
    npm run test:mesh:regression
    npm run build

Keep full 267-file historical suite for milestone/merge review rather
than each small G5 iteration.

Start:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000 -> Options -> Samples ->
G5 Gemini mesh pilot · Opt-in local testing

Review offline first:
- Loading and switching scenes makes **ZERO POST requests**.
- Live button is disabled unless the separate flags and a key exist.
- Existing G1/G2/G3/G4 demos and student prompt are untouched.

Only after tests and a conscious review of API usage, optionally
enable the two local flags and click one single approved test.
For this initial evaluation, compare the result with the G4 offline
reference and inspect object recognizability, connections, dimensions,
geometric constraints, motion and footer clearance. Treat a rejected
JSON proposal as useful reliability data, not as a reason for automatic
multi-attempt prompting.

## Known limitations and next steps

G5 is a **bounded planning experiment**, not a general natural-language
mesh engine. JSON/shape/constraint validity cannot establish full
scientific truth, topology, visual recognizability or manufacturing
accuracy. G4 gears are schematic profiles, pipes are independent
overlapping walls, and the pulley does not simulate real loads.

Do not merge/deploy this pilot based only on local tests. Inspect at
least one actual model result with the user, measure acceptance and
failure classes, and then decide whether richer geometry and tighter
validation are needed before expanding beyond three topic classes.

## First live attempt: upstream 5xx diagnostics

The user explicitly approved one G5 Gemini attempt on November 14, 2026.
The UI returned \`provider-5xx\`; no valid response reached the recipe
validator and no automatic retry occurred. The original HTTP code is
NOT recoverable from the old sanitized category alone, and a failed
request may still incur provider usage.

Diagnostic follow-up on this draft branch:
- Preserve exact safe HTTP categories \`provider-500\`,
  \`provider-502\`, \`provider-503\` and \`provider-504\`
  (other 5xx remains \`provider-5xx\`), without reading or exposing
  raw error messages, keys, model responses or prompts.
- Free local GET readiness includes the **configured model ID**, clearly
  labeled not independently verified. The viewer shows it with no
  upstream Gemini call.
- Mock tests cover exact statuses, nonbillable readiness and one-call
  failure behavior. No auto-retry added.
- A 500 may mean Google's internal failure, 503 temporary unavailable
  or overloaded service, 504 timeout. Only a repeat attempt with
  explicit approval can produce new provider evidence; Google AI Studio
  usage/status pages should be checked first.
- If model selection is wrong, correct the server-only environment
  variable \`DOT_MESH_G5_GEMINI_MODEL\` after checking models available
  on the user's own Google API project. Do not assume the fallback
  model exists for the API key and project.
- Do not expose \`.env.local\` or \`GEMINI_API_KEY\`; restart Next.js
  after changing environment variables.

We did NOT change the Gemini generation payload, run another real
provider call, add retries, merge or deploy this draft.
