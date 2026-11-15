# DOT G5.6 — Two selectable homepage generation engines

Status: **DRAFT** stacked on G5.5 PR #40. This change is not
merged, deployed, or browser-verified yet; code review and automated
regression results must be checked locally. No paid provider requests
have been made as part of this change.

## Product behavior

The homepage still has a single question box and the approved
mesh-native DOT Alive aquarium. Beneath the question is a focused
two-option selector:

1. **DOT Particles** — original point/morph/flow learning animation
   engine, with its own shape planner and validator.
2. **DOT Mesh** — real indexed triangle surfaces, object transforms,
   mechanism constraints and mesh animation validators.

The **default is Mesh** to preserve G5.5 behavior. A choice persists
when leaving an answer and returning home. Switching modes does
NOT invoke Gemini or silently convert one engine's geometry.

Both the Options menu and the home-page example chips honor the
selection. Mesh mode displays the existing 7 curated examples.
Particle mode offers its existing genuine offline photosynthesis
and bicycle rim-brake examples. Other questions are sent only into
their explicitly selected generator stage; unsupported offline
topics never trigger a fake preview.

### Route matrix

| User selection | Local authored reference | Optional Gemini route | Actual renderer |
| --- | --- | --- | --- |
| DOT Particles | Photosynthesis / bicycle rim brakes | POST /api/ai/alive/animate | DotAnimatedAnswerSession using dotEngine, createDots, setTargets and the original particle-motion compiler |
| DOT Mesh: gear/pulley/pipe | G5.3 reference | POST /api/ai/mesh/experience | DotMeshG51Session in mesh-only mode |
| DOT Mesh: other topic | 4 additional G5.5 mesh fixtures, where available | POST /api/ai/mesh/general | DotMeshGeneralSession using real indexed triangles and the general-plan motion compiler |

This is intentional strict mode routing: selecting Particles
cannot produce a mesh scene; selecting Mesh cannot silently fall
back to particles. Each server boundary independently validates
the model's JSON shape, allowed operations, and safety constraints.

### Payment boundary

No API request is made on homepage loading, changing the mode,
typing, submitting the question, opening an offline example, or
checking provider readiness.

**For any actual Gemini request** the user enters the selected
engine viewer and must check a specific one-call cost approval,
then click that engine's Generate button. The checkbox clears
on every attempt, there is an in-flight guard and no automatic
retry. Server routes remain local-development-only,
same-origin/loopback and have independent cooldowns.
Failed calls can still incur usage fees. The original C8D particle
route historically uses a topic-only payload; explicit consent is
enforced at this new UI before its client issues the POST, while
the route's pre-existing local-only boundaries remain intact.
Mesh routes require confirmCost in the POST payload and server
handler as before.

### Local environment switches

To test BOTH APIs in one local dev session:

    DOT_ALIVE_AI_LOCAL_ENABLED=true
    DOT_ALIVE_ANIMATION_AI_LOCAL_ENABLED=true
    DOT_PARTICLE_AI_LOCAL_ENABLED=true
    DOT_MESH_GENERAL_LOCAL_ENABLED=true
    DOT_MESH_G53_LOCAL_ENABLED=true

Keep GEMINI_API_KEY as a server-only secret in .env.local.
Optional independent model IDs:

    DOT_PARTICLE_GEMINI_MODEL=gemini-3.5-flash-lite
    DOT_MESH_GENERAL_GEMINI_MODEL=gemini-3.5-flash-lite
    DOT_MESH_G53_GEMINI_MODEL=gemini-3.5-flash-lite

The old DOT_LEGACY_PARTICLE_API_ENABLED=true can still opt
into the original C8D route for compatibility, but
DOT_PARTICLE_AI_LOCAL_ENABLED is the preferred new flag.
Neither flag enables C8D in production. The legacy static
C8A route remains separately gated as before.
**Do not commit or paste private API keys into chats.**

A disabled provider should display a clear no-live-generation
status while still allowing offline preview examples; it
must NEVER trigger a hidden paid fallback. Provider readiness
GET does not contact Gemini.

## Implementation

- lib/dotGenerationMode.ts: pure selected-mode router and
  current particle examples, strict bounded questions.
- components/DotMeshHome.tsx: **two native accessible radio
  controls** in the prompt, engine-aware submit/samples; Mesh
  remains the default; old mesh-only paths remain intact.
- components/DotParticleGenerationSession.tsx: authentic old
  DotAnimatedAnswerSession renderer and original point-animation
  API, offline fixtures, clearly labeled Gemini opt-in panel,
  disabled-by-default readiness, no automatic calls.
- app/api/ai/alive/animate/route.ts: first-class particle pilot
  enable flag and optional dedicated particle model name;
  preserves prior local-only + legacy alias restrictions.
- tests/dotGenerationG56Modes.test.ts: selected-mode routing,
  SSR controls, offline particle display, unknown-topic handling,
  no cross-engine client/API paths, no auto billing, explicit
  client request path, separate route guards.
- scripts/verify-dot-g56.mjs + npm run verify:dot:g56:
  run focused G5.6 tests, TypeScript, lint, combined
  G1–G5.6 and historical C8 particle regression, build.
  Purely local: **no Gemini API, deployment or merge**.

## Local QA (Windows 11)

Stop the development server first. Then:

    git fetch origin
    git switch --track origin/feature/dot-engine-g56-dual-generation-modes
    npm run verify:dot:g56

Run the browser:

    npm run dev -- --hostname 127.0.0.1

Check http://127.0.0.1:3000/:

1. Two visible choices under the prompt: DOT Particles / DOT Mesh.
   Mesh is selected by default and the mesh aquarium is unchanged.
2. Choose DOT Particles. Home examples change to two authored
   particle examples. Click Photosynthesis: the original
   high-fidelity particle animation opens. Return home.
3. In DOT Particles mode, enter an unfamiliar question.
   The empty particle stage opens with disabled live controls
   unless the particle dev API is explicitly enabled; it
   does NOT render a mesh or another unrelated topic.
4. Return home and choose DOT Mesh. A gear/pulley/pipe question
   opens the G5.3 mesh viewer; photosynthesis/water cycle/solar
   orbit/circuit opens the matching G5.5 mesh lesson; an
   unfamiliar question opens the general mesh planner.
5. Under the correct local flags, the particle and mesh
   viewers report their own API readiness. Do NOT invoke
   Gemini merely to verify this PR.
6. Verify keyboard radio selection, touch targets, example
   chips, Home actions, mobile layout, visual fidelity and
   no calls in DevTools Network while switching or submitting.

## Release / rollback

This is a G5.6 DRAFT PR stacked on G5.5, which is stacked on
G5.4. No unapproved merge or deployment is performed.
Production provider endpoints remain gated off.
DOT_MESH_HOME_ENABLED=false is the emergency previous-home
fallback. The new selector can be refined later (labels, scope,
experience modes) without modifying renderer internals.

Scientific and visual reviews remain necessary for live
AI-generated results in both engines.
