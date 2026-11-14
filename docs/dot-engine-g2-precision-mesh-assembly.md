# DOT Mesh Engine G2 — Precision Curves + Articulated Assemblies

Status: draft, unmerged and not deployed; Windows test and browser QA still
required. Built on G1 PR #31, NOT the superseded DOT particle-first H1.

## Direction

Mesh is the primary visual output. Preserve existing DOT particle code,
but do not work on particle styling now. Verify construction/geometry and
articulated scenes offline before making further AI API calls.

## G2 implementation

- lib/dotMeshGeometry.ts: new bezier-ribbon primitive. Four cubic Bezier
  control points and a bounded thickness produce a real indexed triangle
  surface. Smooth analytic normals and edges; degeneracy/stage bounds
  checked. No SVG paths or Canvas fake-stroke replacement.
- lib/dotMeshAssembly.ts: parent-child node graph, local part geometry,
  topologically ordered forward kinematics, world-space compilation,
  rigid object identity, per-joint angular constraints, cycle and missing-
  parent detection, and sampled moving geometry envelopes.
- lib/dotMeshSafeLayout.ts: fit the animated scene above the measured DOM
  caption/controls footer and below the header, rather than using the G1
  fixed clearance that overlapped the question.
- lib/dotMeshG2RobotDemo.ts: declared robot arm mesh assembly with base,
  shoulder, upper arm, forearm/elbow, wrist, gripper, workpiece and two
  truly meshed curved hoses. Moving the shoulder carries descendants;
  elbow and wrist add their own rotation. No model or external data.
- components/DotMeshG2Session.tsx: a Mesh-Only Canvas2D viewer on the
  DOT Signature Background with Pause/Replay and reduced-motion stills.
  The existing G1 Hybrid/DOT/Mesh sample remains available unchanged.
- components/DotAlivePreview.tsx: one new Samples menu entry:
  G2 articulated robot · Offline mesh engine.
  Scene compiles only on click, not during homepage import/prerender.
- tests/dotEngineG2MeshAssembly.test.ts: geometric ribbon accuracy,
  multi-node assembly, descendant attachment, joint constraints, invalid
  geometry, swept stage bounds, responsive footer clearance and mesh-only
  drawing. No network or provider calls.

The model remains a schematic 2D rigid assembly. This is not inverse
kinematics, constrained CAD/CSG, simulated physics, 3D or WebGPU yet.
Visual plausibility must be assessed by viewing the animation; math
tests alone cannot establish recognizable object quality.

## Fast local verification (Windows PowerShell)

Stop local Next.js, then:

    git fetch origin
    git switch --track origin/feature/dot-engine-g2-precision-mesh-assembly

    npm run test:g2
    npx tsc --noEmit
    npm run lint

After focused checks pass, test G1 and homepage integration, then build:

    npm run test:mesh:regression
    npm run build

Full npx vitest run remains available for milestone/merge reviews, but
is intentionally not required on every small local mesh iteration.

Browser:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000 -> Options -> Samples ->
G2 articulated robot · Offline mesh engine

Acceptance:
- All parts show actual solid mesh surfaces, not particle-outline shapes.
- Shoulder motion visibly carries elbow, forearm, wrist and gripper.
- Elbow and wrist add coherent local movement without detaching.
- Two smoothly curved hoses are real mesh ribbons.
- Scene remains clear of fixed header and question/caption controls on
  desktop and mobile; Pause/Replay and reduced-motion stills work.
- Older G1 Mesh-only, bicycle brakes, aquarium and photosynthesis remain.
- No Gemini billing or generated model output in this G2 sample.

Next: enrich constraints and reusable geometry construction, then test a
separate opt-in Gemini semantic mesh-planning adapter. Later, a trained
local geometry model can propose the same validated primitives and
relationships, once datasets, licensing and quality benchmarks exist.

G2 PR stays draft until tests and the user confirm visual quality.
