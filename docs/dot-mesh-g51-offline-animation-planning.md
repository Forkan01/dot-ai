# DOT Mesh Engine G5.1 — Offline Animation Planning

**Status: DRAFT, stacked on G5 PR #35.** Implementation committed to
\`feature/dot-engine-g51-offline-animation-planner\`, not deployed or
merged. User-local Vitest, TypeScript, ESLint, build and browser QA are
still pending. No new Gemini API calls, retries, or model training.

## Why G5.1 exists

The user successfully requested and validated a Gemini-generated
geometry *recipe* during G5, but observed correctly that there was
no new explanatory animation. The old G5 message was misleading.

A recipe (parts, shapes, dimensions, optional continuous gear rotation)
is **not an educational animation plan**. We need a separate timed
semantic behavior interface, grounded in real mesh connections, before
asking Gemini to plan animations or spending more tokens.

The G5 geometry-only success message now explicitly says that Gemini
did not generate an explanatory animation. G5.1 is a SEPARATE
**offline authored** demonstration. Do not label its outputs
AI-generated.

## New model-neutral animation-plan contract

\`lib/dotMeshG51Animation.ts\` introduces:

- \`dot-mesh-animation\` version 1, a topic-bound, bounded operation
  grammar with explicit four timed beats (\`identify\`, \`actuate\`,
  \`explain\`, \`review\`), short safe captions and exact property names.
- Three initial high-level semantic actions:
  \`gear-drive\`, \`pulley-lift\`, and \`branch-flow\`.
- Explicit known part/port identities: corrupted connections or
  unsupported operations are rejected BEFORE animation is compiled.
- A deterministic renderer-independent sampling interface that returns
  the current mesh scene, object poses, active beat and measured
  motion invariants.
- Preflight of more than 50 animation times, including stage
  boundaries; checks real rotated/translated vertices remain inside
  the 480x360 stage and calculates the full animated envelope.
- A strict **Mesh Only** output using G1–G4 triangle geometry. No DOT
  particles or Canvas fake line strokes for moving mechanisms.

The grammar is prepared for eventual model proposals, but there is
**no live model-to-animation adapter in this milestone**. Existing
G5 Gemini endpoint continues to generate only geometry.

## What moves

**1. Gear transmission** — Existing three-gear G4 assembly with
synchronized rotation dictated by meshing tooth-count ratios. The
four caption beats explain input, idler direction, output speed, and
the complete interaction. The ratios are from geometry, not guessed
text. The gear shapes remain schematic, not manufacturing involutes.

**2. Pulley lifting a load** — New genuine explanatory motion:
- Handle descends by up to 24 mesh units.
- Load rises by a geometrically computed amount (not a fake
  independent animation curve).
- Total cable length is fixed: the solver recalculates the two
  straight cable span lengths from their named ports, conserving
  their sum to floating-point precision.
- The left and right cable spans are **re-tessellated as indexed
  triangle meshes** every frame from their new endpoints; the
  existing curved top wrap remains on the fixed pulley.
- Connected grip, weight, hangers and wheel geometry remain attached.
- The lever/rope geometry is schematic and has no force, load mass,
  friction, tension or gravity simulation. Fixed cable arc length
  plus variable straight spans is constant; this does not imply a
  real mechanical engineering certification.

**3. Branching pipe flow directions** — Triangle-mesh arrows move
along inlet/junction/upper and lower branch centerline connections.
The teaching sequence shows how paths branch without introducing DOT
particle flow. This does NOT simulate fluid, pressure, actual flow
split or velocity distribution. Pipes remain nonwatertight
overlapping schematic walls.

## G5.1 standalone preview

\`components/DotMeshG51Session.tsx\`:

Options -> Samples ->
**G5.1 animated mechanisms · Offline mesh planner**

- Switch among Gear transmission, Lift with a pulley, and Flow through
  branches. Each runs real mesh geometry and meaningful movement.
- Four interactive explanation stages with synchronized captions.
- Pause / Play / Replay; reduced-motion users get accessible still
  frames rather than forced animation.
- Footer-safe scene framing based on swept geometry bounds.
- Explicitly marked **Offline / No Gemini calls**. User may still
  separately open the original G5 pilot, which remains unchanged
  except for the now-clear geometry-only success status.

## Tests

\`tests/dotMeshG51AnimationPlan.test.ts\` verifies:
- All three offline plans compile deterministically with strict
  schema/operation identity validation.
- Gear rotations match 16:24:12 tooth-count velocity constraints.
- Pulley grip moves down as load rises; both rope spans remesh; the
  total rope length remains constant across many timestamps and
  returns home.
- Pipe arrow meshes move along real branch centerlines, with no
  particle layer.
- Boundary times, invalid/foreign operations, injections,
  unsupported geometry references, nonfinite time and broken beat
  schemas are rejected.
- Stage and footer-safe bounds, actual triangle rendering, zero
  API calls and preserved G1–G5 samples.

## Windows local verification (free)

Stop your current local dev server:

    git fetch origin
    git switch --track origin/feature/dot-engine-g51-offline-animation-planner

    npm run test:g51
    npx tsc --noEmit
    npm run lint

Then targeted regressions and production build:

    npm run test:mesh:regression
    npm run build

No need for the whole historical Vitest suite on every patch.

Start the local server:

    npm run dev -- --hostname 127.0.0.1

Open Options -> Samples -> G5.1 animated mechanisms · Offline mesh
planner.

**Visual acceptance**:
- Gears move continuously and remain meshed with the expected
  alternating directions.
- Pulley handle visibly goes down while weight goes up, both cable
  segments stretch/shrink without gaps, and curved cable stays
  attached around the fixed wheel. Pause/replay work.
- Pipe mesh arrows travel from inlet to junction then into both
  branches. These represent *directions*, not real-fluid effects.
- Each of four educational stages updates its caption.
- All meshes stay clear of footer/header on desktop and mobile.
- G5 geometry-only Gemini button remains separate, with no
  automatic new requests.

## What comes after G5.1

Only after user-local math/build/visual QA, evaluate a SECOND,
separately consented optional provider proposal type:
\`dot-mesh-animation\` V1. Gemini should propose validated semantic
operations + timed explanation beats referencing known mesh object
IDs. DOT Engine must own all kinematics, length conservation, mesh
remeshing, collision and stage admission. Do not authorize raw
JavaScript, executable expressions, arbitrary shaders, unbounded
keyframes, model-generated vertices or arbitrary topics yet.

This is a **prerequisite**, not completion, of AI-generated
animations. The next live Gemini experiment should be separately
approved with the user, not silently triggered by this PR.
