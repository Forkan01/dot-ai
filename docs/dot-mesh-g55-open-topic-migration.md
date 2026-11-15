# DOT Engine G5.5 — General Mesh-Only Learning Migration

Status: **DRAFT** on branch feature/dot-engine-g55-open-topic-mesh-scenes,
stacked onto G5.4 PR #39. No merge, deployment, local browser test or
paid provider call has been performed by this work.

## Main result

G5.4 replaced the root homepage and its previous particle answer
pipeline with a mesh-first interface, but supported only three
mechanical examples. G5.5 removes the three-topic wall at the main
prompt: all valid learning questions enter the mesh-only system.

**There is NO automatic Gemini call, generated particle fallback, or
pretend generic visualization.**

- Known 3 mechanical families -> existing vetted G5.1/G5.3 indexed
  mesh animation, including true moving cables and gear constraints.
- Four further curated offline families -> new all-mesh, zero-provider
  educational scenes: **photosynthesis, Earth/Sun orbit, simple closed
  battery/switch/lamp circuit, and water cycle**. Their models are
  simplified diagrams, not complete scientific or physical solvers.
- Any other safe 4–120-character question -> opens an empty mesh
  learning stage with an optional, separately consented general Gemini
  plan. Without local provider readiness or approval it honestly
  reports that the topic needs a plan instead of displaying an
  irrelevant picture. No request is made when the question is typed
  or the stage opens.

The existing historical Explore and Infographic top-level routes now
default to the same **mesh-only** entry/renderer (their old runtime
components are not mounted), preserving the sun-earth and circuit
deep-link questions. This is a shared structured 4-stage visual
explanation UI, not yet a finished bespoke infographic layout.

The approved DOT Alive aquarium visual identity is rebuilt with
real indexed fish, tails, fins, reefs and bubbles in
lib/dotMeshAliveScene.ts. These objects swim using mesh transforms
with zero DOT particles; the old particle-morph aquarium and
historical code remain private/rollback-only. No user-facing
default main, Explore or Infographic path mounts old particles.

## Reusable general-purpose contract

New lib/dotMeshGeneralPlan.ts:
- dot-mesh-general-experience V1, strict JSON keys and an exact,
  bounded question identity.
- Existing G4 semantic recipe compiler, using the SAME strict G5
  parser and full 2D indexed-mesh tessellation as mechanical topics,
  but allowing a valid zero-constraint declarative composition.
- Fixed four stages over 10 seconds with educational captions.
- New model-neutral bounded semantic object motions: **translation,
  rotation and true circular orbit**. At most 8 independent motions,
  one rule per object, bounded transforms and timed returns to rest.
- Objects physically connected by ports, bars, tubes or constraints
  **cannot independently translate or rotate**; these proposals
  are rejected to prevent breaking links.
- Every proposed sampled frame (100ms intervals plus stage boundaries)
  must remain inside the 480x360 stage. No raw vertices, arbitrary
  triangles, scripting, HTML, SVG, shaders or fake point-cloud art.
- Zero DOT particles; full canvas paints indexed triangle meshes.

This is an important baseline, not proof of universal scientific
accuracy. A model might choose semantically wrong shapes within this
vocabulary: the UI flags model-generated content for **visual and
scientific review**. Complex physics and new shape families will
require engine expansion and appropriate validation.

New lib/dotMeshGeneralOffline.ts includes four real offline examples,
all using G4 mesh primitives and safe semantic movement. The circuit
includes actual mesh wire connections; the orbit demonstrates a
circular mesh-object trajectory; photosynthesis/water cycle are clearly
identified as explanatory schematics.

## General Gemini experiment

- lib/dotMeshGeneralGemini.ts: one potentially billable JSON-only
  Gemini proposal, server-only secret, restricted typed construction
  prompt, bounded provider response, **no retries**.
- lib/dotMeshGeneralHttp.ts and app/api/ai/mesh/general/route.ts:
  disabled by default, local DEV only, loopback + same-origin
  requirements, explicit POST confirmCost true, one in-flight call,
  120-second process-local cooldown (not a durable quota), server-side
  recompile and sanitized errors.
- lib/dotMeshGeneralClient.ts: zero-cost local readiness GET; POST only
  after checkbox+button; repeats full validation and compilation
  client-side without trusting the API success status.
- components/DotMeshGeneralSession.tsx: new user-facing mesh canvas
  with stage selector, Pause/Play/Replay, reduced-motion stills,
  bounded object labels, no particle renderer, and the optional
  explicitly-approved general AI plan.

The old G5.3 three-mechanism Gemini pilot remains separate, unchanged
in model scope and still individually consented. No new public BYOK
or provider calls are introduced.

## How to verify on Windows 11

Stop your dev server first:

    git fetch origin
    git switch --track origin/feature/dot-engine-g55-open-topic-mesh-scenes

    npm run verify:mesh:g55

This one offline command sequentially runs G5.5 tests, G5.4 tests,
TypeScript, ESLint, the full G1-G5.5 mesh regression suite and the
production build. It stops on the first failure. It does NOT perform
a Gemini request, deployment, or merge.

Start:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000/

### Manual visual QA

1. Main page: DOT Alive swimming mesh fish, whale, coral
   and bubbles. Every shape is indexed triangle geometry;
   there is no old DOT particle-fish morph loop. /alive-preview
   also defaults to mesh unless explicitly opted into rollback.
2. Ask each mechanical topic (gears, pulley, branching pipes);
   confirm the same validated mesh and real animations.
3. Ask “How does photosynthesis work?” A green leaf/input/output
   schematic appears without a provider call. Check moving
   water/CO2/O2 icons and truthful captions.
4. Ask “How does Earth orbit the Sun?” Earth should traverse a
   visibly circular mesh-only orbital path with no jump at loop.
5. Ask “How does a simple electric circuit work?” Inspect real
   battery/switch/lamp mesh shapes AND connected wire bars; the
   moving charge cue is clearly marked illustrative, not real
   electron kinetics.
6. Ask “How does the water cycle work?” Vapor rises, rain
   descends, and captions explain the approximation.
7. Ask an unfamiliar question (e.g. “How do neural networks
   learn?”). The general canvas should open with no dishonest
   substitute picture and the Gemini button disabled unless the
   separate flag/key are explicitly configured.
8. Verify /explore and /infographic load the mesh entry, and
   deep links for sun-earth and circuit retain meaningful
   mesh topic selection.
9. Check mobile widths, overflow, stage buttons, keyboard
   accessibility, reduced-motion mode and pause/replay.
10. Inspect browser DevTools Network: no automatic POST to
   Gemini upon homepage loading, typing or opening any demo.

## Optional later live general-topic experiment (NOT performed)

Only after offline math, build and visual QA, check current Gemini
model availability/pricing and configure private .env.local:

    DOT_ALIVE_AI_LOCAL_ENABLED=true
    DOT_MESH_GENERAL_LOCAL_ENABLED=true
    # GEMINI_API_KEY remains server-only and must never be committed
    # DOT_MESH_GENERAL_GEMINI_MODEL=verified-model-id

Restart Next.js to reload settings. A user must check the one-call
cost acknowledgement in the general viewer and press its generate
button. A failed call may still incur provider usage. Do not
auto-retry, persist unreviewed scenes, or turn on production access.

## Rollback and remaining work

- DOT_MESH_ALL_ROUTES_ENABLED=false restores historical Explore
  and Infographic views if a regression is found.
- DOT_MESH_HOME_ENABLED=false restores the prior home selection.
- Legacy particle Gemini endpoints still require a SEPARATE
  DOT_LEGACY_PARTICLE_API_ENABLED=true flag in addition to old
  dev-only flags. The root mesh migration does not enable them.
- Private /alive-preview also defaults to the new mesh homepage in
  development; the legacy particle aquarium requires explicit
  DOT_LEGACY_PARTICLE_PREVIEW_ENABLED=true or a test fixture.
  Production preview access remains protected by the existing policy.
- Complex objects, biology, physics, diagrams and infographics
  beyond current mesh primitives require more semantic templates,
  generic object relationships, independent scientific accuracy
  checks, high quality layout, and eventually WebGPU/3D.

Keep this draft unmerged/undeployed until local QA passes. No broad
claim that arbitrary topics produce scientifically reliable visual
simulations is justified by this milestone.
