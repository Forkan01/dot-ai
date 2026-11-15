# DOT Mesh Engine G5.3 — Unified Geometry + Animation (Local Pilot)

**DRAFT.** Built on G5.2 (PR #37), G5.1 (PR #36), and G5 (PR #35).
Neither merged nor deployed. This milestone makes **zero Gemini calls**
while coding, opening the offline reference, running tests, or rendering.
One **explicit user-approved** Gemini request is required for a live trial.

## Why

Earlier successful G5 prompts generated and validated geometry but did
not create a new animated explanation. G5.1 proved authored semantic
motion offline; G5.2 allowed Gemini to propose captions and narrow
motion parameters on an existing fixed geometry reference.

G5.3 is the first controlled interface in which **one Gemini response**
proposes BOTH a parametric mesh recipe and a timed animation plan.
Critically, the animation is compiled against **the generated mesh**,
not silently against an unrelated offline G4 sample.

The execution path:

    selected curated question
      -> exactly ONE Gemini generateContent JSON response
      -> {"format":"dot-mesh-experience","version":1,
          "topic":"gearbox|pulley|pipe-network",
          "geometry":{...G4 recipe...},
          "animation":{...G5.1 plan...}}
      -> strict G5 geometry admission (shapes, bounds, references, gears)
      -> G5.3 named part/port and animation compatibility checks
      -> G5.2 strict canonical animation plan validation
      -> G5.1 real mesh animation compilation and swept bounds
      -> independent server/client recompilation
      -> display an accepted, linked mesh/animation experience

If any stage fails, the **entire proposal is rejected**. No partial
model result is displayed, no silent fallback to original geometry,
no automatic model retries, and no untrusted code is executed.

## Current controlled scope

Allowed topics: THREE-GEAR TRANSMISSION, FIXED PULLEY LIFT,
THREE-WAY BRANCHING PIPES. This is not yet arbitrary question-to-scene
generation.

- **Gears:** canonical drive/idler/output mesh objects, 3 real gear
  shapes, named pitch constraints, tooth-count dependent rotations.
  Geometry may change (e.g. 16 -> 18 input teeth), but it must still
  match the animation's actual object IDs and speed ratios.
- **Pulley:** fixed wheel, wrap arc, two real cable spans and attached
  handle/load. Ports must belong to compatible owners; cable arc
  must touch both wheel contact ports. The motion rebuilds actual
  indexed cable triangle meshes while conserving total cable length,
  for bounded user- or model-chosen travel. This is **not a complete
  force, tension, friction or gravity simulation**.
- **Pipes:** known source/junction/outlet identities and three
  connected wall-mesh branches. Real triangle arrows show schematic
  directional possibilities, **not a fluid dynamics simulation**.

The initial animation plan vocabulary is inherited from G5.1/G5.2:
four fixed beats over a 10-second timeline, canonical animation IDs,
rewritable safe captions, and an optional pulley movement distance of
2–32 units. No arbitrary keyframes, new behavior operations, shader
programs, arbitrary triangles, executable expressions or object types.

A valid experience can still be visually unrecognizable or
scientifically wrong. Human visual review is required.

## New files

- lib/dotMeshG53UnifiedPlan.ts
  Strict outer schema, independent G5 and G5.2 validation,
  structural pairing, pulley wrap contact check, atomic compilation
  against generated geometry and flags distinguishing changed versus
  reference-equivalent geometry/animation.
- lib/dotMeshG53Gemini.ts
  Server-only one-shot combined prompt, bounded JSON and response size,
  no model tools or retries.
- lib/dotMeshG53Http.ts and app/api/ai/mesh/experience/route.ts
  Separate local loopback-only, same-origin development endpoint,
  disabled by default. GET readiness is free; POST requires
  confirmCost=true and at most one in-flight provider request. 120s
  per-process cooldown (not a durable/production quota).
- lib/dotMeshG53Client.ts
  Free readiness, explicit cost-approved POST and **independent
  client revalidation** against the received geometry.
- components/DotMeshG51Session.tsx
  Reuses offline animation playback in a third, separate
  "unified-pilot" mode. On a valid response, replaces the whole
  experience and independently reports whether geometric shapes/
  positions, appearance (colors/layers), motion rules or educational
  captions differ from the predefined reference. Changed text alone
  is NOT counted as new geometry or new mechanical movement.
- components/DotAlivePreview.tsx
  Adds a development-only Samples entry:
  **G5.3 unified AI visuals · Opt-in local testing**.
- tests/dotMeshG53UnifiedExperience.test.ts
  Deterministic reference fixtures, tooth-count geometry variation,
  bounded pulley animation, invalid/missing objects, disconnected
  cable wrap, incomplete pipe branches, invalid animation stages,
  mocked provider success/failure, zero-charge readiness, consent
  and cooldown, no-retry behavior, and preservation of G5/G5.1/G5.2.
- package.json
  Focused test:g53 plus extended G1 through G5.3 regression suite.

## Local Windows QA — free / no provider calls

Stop the dev server and switch branches from the repo:

    git fetch origin
    git switch --track origin/feature/dot-engine-g53-unified-visual-generation

    npm run test:g53
    npx tsc --noEmit
    npm run lint
    npm run test:mesh:regression
    npm run build

Start the browser preview:

    npm run dev -- --hostname 127.0.0.1

Open Options > Samples > **G5.3 unified AI visuals · Opt-in local testing**.

Verify:

1. A pre-validated, offline gear scene loads immediately. No POST.
2. Selecting gears/pulley/pipe immediately switches to offline G5.1
   animation. No POST. The explicit Gemini button remains disabled
   with the G5.3 feature flag unset.
3. Click **Preview a local variation · Free / No API** for each
   topic. Verify the scene changes without any provider POST:
   an 18-tooth gear train, a resized pulley load with longer travel,
   and a shifted pipe branch with updated connection distance.
   The preview must explicitly say **Offline local variation · NOT Gemini**.
4. Gears move in coupled ratios, the pulley handle goes down while
   the load goes up without cable separation, and directional mesh
   arrows travel through both pipe branches.
5. Playback, stages and reduced-motion stills work. Animation stays
   clear of the footer/header on desktop and mobile.
6. Older G5 geometry-only and G5.2 animation-only previews work
   independently, and the homepage/Explore behavior is unchanged.
7. Test/mock responses distinguish **actual geometry**, appearance,
   motion and caption changes. Merely rewriting captions is not
   labeled new geometry or new movement.
8. A rejected provider proposal leaves the last validated experience
   visible, with a sanitized reason and no automatic retry.

## Optional one-call experiment — only after offline QA is accepted

Verify the current model ID, access and Google billing status before
enabling the local pilot. In the private and uncommitted .env.local:

    DOT_ALIVE_AI_LOCAL_ENABLED=true
    DOT_MESH_G53_LOCAL_ENABLED=true
    # GEMINI_API_KEY=<existing server-only key>
    # DOT_MESH_G53_GEMINI_MODEL=<verified available model>

DO NOT set NEXT_PUBLIC_GEMINI_API_KEY or commit credentials. Restart
Next.js after changing env. The G5.3 flag does not turn on the older
G5 or G5.2 experiments.

In the G5.3 viewer, a user must **check the approval checkbox then
click Generate unified visual with Gemini (1 request)**. That makes
one potentially billable provider call. A failed call can still incur
usage; check the Google project before any additional attempt. The
process-local cooldown does not replace actual quota controls.

After a successful request, compare the rendered result with the
offline baseline, including mechanical connections, geometry
variation labels, timing, animation synchronization and pedagogy.

## Future expansion

Do not claim general-purpose visual generation yet. To support
unfamiliar objects, DOT Engine will need more semantic geometry
templates, generic relations/joints and motion primitives, a scalable
layout planner and meaningful scientific/visual evaluation. Extend
the schema only after the three controlled cases pass quality gates.

**No merge/deployment or live Gemini request performed for G5.3.**
