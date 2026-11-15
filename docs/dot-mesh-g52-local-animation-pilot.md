# DOT Mesh Engine G5.2 — Controlled Gemini Animation Plans

**Status:** draft, stacked on G5.1 PR #36, not merged or deployed.
**Important:** G5.1 local test and visual acceptance have not yet been reported. No new paid Gemini request was made when authoring G5.2.

## Purpose and boundaries

G5 validated *geometry*, and G5.1 introduced *offline authored educational behavior*.
G5.2 adds a separately enabled **Gemini plan-only experiment**. The model
proposes an explanation plan for an EXISTING valid G4 mesh assembly. DOT
Engine validates it, computes all movements and renders real triangle meshes.

This is NOT yet joint open-ended AI geometry+animation generation.
Only 3 curated topics are allowed: gearbox, pulley and branching pipes.
The model is intentionally constrained to the G5.1 operation vocabulary:
gear-drive, pulley-lift and branch-flow. The model may rewrite 4 stage
captions and choose a pulley lift distance of 2–32 units. It may not
choose new object IDs, unknown operations, arbitrary keyframes, hidden
tools, executable code, raw mesh data or new topic classes.

G5.1 controls real mechanics:
- Gear rotation obeys tooth-count ratios.
- Pulley handle and mass remain connected to re-tessellated straight
  rope sections with invariant total cable length (schematic, no forces).
- Pipe arrows show path directions, not computational fluid dynamics.

Visual/scientific accuracy is NOT guaranteed by a valid JSON plan.

## Files

- lib/dotMeshG52PlanValidation.ts: strict JSON shape, canonical component
  IDs, fixed 10-second/4-stage timeline, caption safety, allowed parameter
  variation; calls G5.1 animation compilation and stage-envelope preflight.
- lib/dotMeshG52Gemini.ts: server-only one-shot provider adapter with
  known-valid geometry and animation references, JSON-only response,
  bounded request/response and no automatic retry.
- lib/dotMeshG52Http.ts and app/api/ai/mesh/animation-plan/route.ts:
  loopback and same-origin checks, disabled by default, dev-only,
  separate feature flag, click cost acknowledgement, 2-minute
  process-local cooldown, secondary plan recompilation and sanitized
  errors. The cooldown is NOT durable usage accounting.
- lib/dotMeshG52Client.ts: no-cost readiness GET, explicit POST with
  confirmCost=true, client-side independent revalidation.
- components/DotMeshG51Session.tsx: reuse the same G5.1 renderer in
  either offline or explicitly enabled controlled-Gemini variant.
  The offline viewer never calls Gemini; the new G5.2 viewer begins
  with the SAME offline reference until an approved model plan arrives.
- components/DotAlivePreview.tsx: new development-only Samples entry
  **G5.2 Gemini animation planner · Opt-in local testing**.
- tests/dotMeshG52GeminiAnimationPlan.test.ts: mock tests for fixed
  IDs and timeline, permitted pulley variation, no-cost readiness,
  disabled/remote/unauthorized refusal, no automatic retries, cooldown,
  sanitized errors, and G1–G5.1 isolation.

## Offline-first Windows verification (zero provider cost)

Stop the local dev server:

    git fetch origin
    git switch --track origin/feature/dot-engine-g52-local-animation-plan-pilot

    npm run test:g51
    npm run test:g52
    npx tsc --noEmit
    npm run lint
    npm run test:mesh:regression
    npm run build

Then:

    npm run dev -- --hostname 127.0.0.1

Open **Options > Samples > G5.1 animated mechanisms · Offline mesh planner**.
Verify real pulley handle-down/weight-up behavior, moving cable
attachments, arrows and four timed captions, including Pause/Replay
and mobile framing.

Open the **G5.2 Gemini animation planner** sample. It should display the
offline reference and the one-request button **disabled by default**.
Switch among three topics without any provider POST.

Do not enable G5.2 or try a paid request until G5.1 tests AND visual
inspection pass. A change to local .env.local needs a Next dev restart.

## Optional single provider trial — separate approval only

Once local QA is approved and current model access/pricing checked:

    DOT_ALIVE_AI_LOCAL_ENABLED=true
    DOT_MESH_G52_LOCAL_ENABLED=true
    # GEMINI_API_KEY must remain server only and out of Git.
    # Optional: DOT_MESH_G52_GEMINI_MODEL=verified-model-id

Never use NEXT_PUBLIC_GEMINI_API_KEY. G5.2 does NOT require
DOT_MESH_G5_LOCAL_ENABLED; the G5 geometry generator is separate.
Only the deliberate checkbox and **Generate Gemini animation plan
(1 request)** button can issue the server request. The model name in
readiness is local configuration, not proof of access. A failed request
may still consume tokens. No retry without new explicit consent.

If the trial succeeds, compare the 4 generated captions and (for the
pulley) its selected travel distance against the offline reference.
This validates model-directed *planning*, not freeform autonomous
animation generation or newly generated mechanical objects.

**Do not merge or deploy until the parent G5.1 milestone is accepted.**
