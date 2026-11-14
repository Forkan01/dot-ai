# DOT Engine G1 — Genuine Mesh + Geometry + Particle Foundation

**Status:** new implementation on a separate feature branch, pending
Windows verification and real browser visual QA. This deliberately replaces
the previous particle-outline-only H1 proposal; do NOT pull or test PR #30.

**Target architecture:**

    Semantic object / relation / motion description
                  |
           Constraint/geometry core
                  |
       True indexed MESH geometry 2D
         (vertices, faces, holes)
                  |
          Semantic object transforms
                  |
         +------------------------+
         |                        |
    Solid mesh render      DOT particle sampler
         |                        |
         +-------- hybrid --------+
                   |
        DOT AI / DOT Assets / Studio / Worlds
                   |
      Future Canvas/WebGPU/3D backends
                   |
      Future trained local geometry models
      AND optional external API planners

This is **NOT** a giant library of hard-coded DOT diagrams. G1 creates
real, filled triangle surfaces analytically and samples its signature DOT
points from those surfaces, independently.

## Implemented in G1

### Genuine indexed triangle mesh kernel
File: lib/dotMeshGeometry.ts

- **Disk** — radial triangles with analytic radius/center;
- **Annulus** — a real HOLE between two concentric rings, outer and inner
  contours, and indexed triangles; crucial for wheel/tire geometry;
- **Rectangle** — exact width/height/rotation from parametric input;
- **Capsule** — smoothly rounded thick rods/cables/spokes and connected
  structural beams;
- **Polygon** — actual concave ear-clipped triangulation (not a naïve
  triangle fan). Rejects self-intersecting, degenerate and invalid polygons;
- Indexed vertices, triangle topology, area, bounds and nonfinite checks.
- Float32 vertex + Uint32 index buffers as a future GPU-compatible
  data interface. **This does not implement WebGPU yet.**
- Deterministic, area-weighted DOT particle sampling from the actual
  triangle surfaces. A point cloud is NOT the underlying geometry.

### Reusable scene graph / object identity
File: lib/dotHybridMeshScene.ts

- Named semantic objects, shared pivots and multiple mesh parts per object.
- Separately configurable mesh color/alpha and particle color/count,
  consistent z ordering, geometry/particle CPU budgets and scene bounds.
- Both render representations share the same rigid object pose.
- Compiles synchronously with no provider, account or network coupling.

### Two complementary visual backends
File: lib/dotHybridMeshRenderer.ts

- In Canvas2D fallback, **actual triangle mesh faces** are rasterized and
  their real boundaries are preserved.
- DOT particle overlay draws separately from mesh, with matching object
  transforms. Hybrid / mesh-only / particles-only modes help verify that
  the engine genuinely has more than a dot-outline implementation.
- The renderer is replaceable: the same topology/buffers can later back
  WebGPU surfaces and GPU-computed DOT particles.

### Accuracy and real mechanics reference
Files: lib/dotMeshBrakeDemo.ts and components/DotHybridMeshSession.tsx

- An entirely mesh-built bicycle **rim-brake** assembly: hollow tire and
  rim, solid hub, ten thick spokes, frame support, independent caliper arms,
  metal lever, physical cable geometry, and opposing brake pads.
- Calibrated geometric contact: the outer wheel radius and pad widths are
  known. Pad translations close the gap to the tire; the wheel rotates
  and slows to a stop in the same window.
- Live semantic actions, short captions, Pause/Replay, reduced-motion stills,
  resize/visibility handling, and approved near-black DOT Signature Background.
- New Samples menu entry:
  **Real mesh + DOT particles · Offline engine demo**
- Switch among **Mesh + DOT**, **Mesh only**, and **DOT only**. Compare
  structural shapes in each mode without extra billing.
- This is schematic educational mechanics, not engineering-grade stress/
  friction simulation or a claim that all arbitrary shapes are accurate.

### Automated verification
File: tests/dotEngineG1MeshParticle.test.ts

- Checks actual annular holes and triangle surface areas against analytical
  mathematical values (within numeric mesh approximation error).
- Validates concave polygons, capsule area, rectangle area and winding.
- Rejects bow-tie/self-intersecting shapes, invalid radii, nonfinite
  coordinates, off-stage meshes and unsafe materials/unknown object IDs.
- Ensures DOT particles lie on mesh surfaces and sample deterministically.
- Checks mesh + particle buffers, layer budgets and object membership.
- Checks brake-pad contact distances and wheel deceleration to a stop.
- Mocked Canvas assertions prove surface and DOT rendering are independent,
  sharing the same object poses and preserving pause-mode toggles.
- No GitHub Actions, real provider calls, AI training or billing is needed.

## G1 efficient verification — fast everyday workflow

The first Windows run found 4173 passing tests and exactly ONE G1 test
failure from JavaScript signed zero: the resting right pad returned -0
instead of +0. TypeScript, lint and Next.js production build passed.
This is corrected in the right-pad pose, with a strict regression check.

**Do not rerun all ~267 suites for every small G1 geometry change.**
Keep every historical test in the repository; we cannot label them
"unused" just because the current G1 milestone doesn't modify them.

Developer loop for a change affecting only the mesh kernel or demo:

    npm run test:g1
    npx tsc --noEmit

When changing the shared DOT renderer, scene composition, UI or motion:

    npm run test:dot:regression
    npx tsc --noEmit
    npm run lint

For a milestone, before merging/deploying or after broad refactors:

    npm run build
    npx vitest run

These two npm scripts only SELECT existing tests; they do not remove,
disable or modify other tests. The full Vitest suite on the provided
Windows log took around 106 seconds. Targeted G1 took under one second.

## Windows verification — not run yet

Stop the local server, then:

    git fetch origin
    git switch --track origin/feature/dot-engine-g1-mesh-particle-core

    npx vitest run tests/dotEngineG1MeshParticle.test.ts
    npx tsc --noEmit
    npm run lint
    npm run build
    npx vitest run

Then:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000 ->
Options -> Samples -> Real mesh + DOT particles · Offline engine demo.

Visual QA:
- With **Mesh only**, the tire is solid material but has a real central
  HOLE with spokes and hub. Pads, cable and caliper are solid objects.
- With **DOT only**, DOT particles represent the same moving objects.
- With **Mesh + DOT**, both layers line up throughout every movement.
- Pads make visible contact with the tire as the wheel slows to a stop.
- Whole visual fits desktop and narrow mobile with no footer collision.
- Pause/Replay, reduced-motion stills, and Aquarium return work.
- The background stays seamless near-black; no added stage rectangle.
- Existing photosynthesis and C8D1 scenes continue functioning.
- No POST to /api/ai/alive/animate and no Gemini usage change.

## Later: trainable DOT Engine, not just API calls

This is an architectural goal, NOT training implemented by G1.

**Geometry data contract.** Reuse the versioned object identities,
parametric dimensions, mesh topology, parts, transforms and validation
results as a model-neutral intermediate representation. A model can propose
*parameters, construction operations, part relationships and actions*;
it cannot execute raw code, bypass constraints or write GPU shaders.

**Dataset and provenance.** Collect or license CAD-style meshes,
parametric models, 2D/3D objects, annotations, joints, teaching actions and
validated render-result pairs. Separate data consent, license, provenance
and versioning from the renderer. Do not silently train on private queries
or user files.

**Learning pipeline.** Train/evaluate a geometry planner or reconstruction
model offline on curated samples, with numerical geometric loss, constraint
satisfaction, recognition tests and held-out novel-object benchmarks. An
optional local inference model can propose geometry to DOT; API models can
remain interchangeable planners using the same validated interface.

**Geometry roadmap.**
- G2: scene hierarchy, connectors, parametric constraints, splines,
  constructive solid geometry / signed-distance geometry and robust joints;
- G3: 3D mesh topology, surface normals/materials, extrusion, subdivision,
  hierarchy/skeleton motion, 2.5D; WebGPU backend and GPU DOT simulation;
- G4: model-neutral structured proposal validation, reusable asset
  publishing/export, explicit AI/director adapters;
- G5: optional trained local deep-learning models, supervised evaluation,
  dataset curation and fine-tuning, keeping third-party API fallback.

**Fundamental rule:** accuracy comes from the geometry kernel and
constraints, not from relying on an LLM to invent vertices. Visual/model
recognition remains a separate quality requirement.

## Release and rollback

- Base branch: feature/dot-alive-c8d1-semantic-visual-quality (tested
  earlier). NOT the rejected feature/dot-engine-h1-hybrid-foundation PR #30.
- New feature is **sample-only** and cannot be triggered by an arbitrary
  Gemini prompt. Original C8D endpoint remains separately opted-in.
- No merge, deployment, API call, or model training in G1. Keep this PR
  draft until the user confirms local commands and visual results.
