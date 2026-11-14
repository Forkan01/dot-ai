# DOT Mesh Engine G4 — Parametric Recipes and Constraints

Status: DRAFT on feature/dot-engine-g4-parametric-mesh-recipes, based on
the user-tested G3 branch. No merge, deploy, API call, or training run.
Local Windows tests and browser inspection have not yet been performed.

## Why

The user chose Mesh Only for the next development phase. G1 established
real triangle meshes; G2 added hierarchical assemblies; G3 added
target-driven planar IK and sampled collision admission. G4 makes mesh
construction more general, so DOT does not need a hand-written drawing
routine for each individual object.

## Core capabilities

lib/dotMeshGeometry.ts:
- gear-ring: real indexed triangle surface with exact integer tooth
  count, parameterized module, pitch/root/tip radius and empty bore;
  6 samples per schematic trapezoidal tooth;
- arc-ribbon: real annular sector mesh with parametric angle, radius,
  thickness, and precise start/end attachment positions;
- Existing annuli, disks, rectangles, capsules, polygons and Bezier
  ribbons remain supported.
- These are 2D tessellated surfaces. Gear profiles are NOT
  manufacturing-grade involutes.

lib/dotMeshG4Recipes.ts:
- Model-neutral versioned parametric construction data;
- Stable semantic object identities and pivots;
- Named local ports compiled into world-space connectors;
- Generic geometry operations: gear, ring, disk, box, bar, paired
  tube-walls, curved arc and Bezier surface;
- Constraint checks for gear pitch-circle spacing, compatible modules,
  tooth-count angular velocity ratios, and named port distances;
- Compiles final indexed triangles using the existing mesh engine,
  with bounded IDs/geometry/time/materials and no source execution;
- A mesh-only rotation sampler plus moving-geometry bounds for layout.

IMPORTANT: pipe walls are independent triangle surfaces, and joints
overlap geometrically. They are NOT Boolean-unioned, watertight or
fluid-simulation models. A genuine CSG and manufacturable topology
engine remains future work.

## Three independent offline examples

lib/dotMeshG4Examples.ts defines three recipes for ONE compiler:

1. Gear train: 16-tooth input, 24-tooth idler, 12-tooth output;
   module 4 and pitch center spacings 80 and 72. Opposite
   rotations obey tooth-count speed ratios.
   LIVE GEOMETRY CONTROLS allow choosing 16, 18 or 20 input
   teeth. DOT recompiles the input mesh, pitch spacing and rotation
   ratio; this isn't swapping a pre-rendered image.
2. Pulley: solid/hollow wheel rings, mount, two named rope segments,
   a real annular cable wrap, free handle and hanging load. This is a
   STATIC geometry reference, not a force or rope dynamics simulation.
3. Branching pipes: three named tube connections, hollow-looking wall
   surfaces, connector collars, a junction ring and support bracket.
   A schematic topology reference, not fluid simulation.

components/DotMeshG4Session.tsx shows all three using Mesh Only,
measured footer-safe framing, the near-black DOT Signature Background
and concise geometric stats. No DOT particle development and no Gemini
endpoint changes. Scene selection and tooth-count changes compile only
after a user click.

## Local Windows QA (zero Gemini usage)

Stop the existing local server, then:

    git fetch origin
    git switch --track origin/feature/dot-engine-g4-parametric-mesh-recipes

    npm run test:g4
    npx tsc --noEmit
    npm run lint
    npm run test:mesh:regression
    npm run build

The full suite remains available at major milestone/merge approval but
is not required on every geometry iteration.

    npm run dev -- --hostname 127.0.0.1

Open the DOT Alive Aquarium > Options > Samples >
G4 parametric construction · Offline mesh engine.

Inspect:
- Gearboxes look like meshed, rotating toothed wheels; 16 -> 18 -> 20
  teeth visibly regenerates geometry, changes pitch positioning, and
  maintains appropriate inverse rotation ratios;
- Pulley has a genuine hollow wheel and accurately connected cable
  ends, without pretending to simulate lifting forces;
- Pipe branches visibly meet at the junction, channel gaps remain
  readable and supports are connected;
- All scenes fit desktop and small-screen question/control clearances;
- G1-G3 and existing DOT Alive lesson demos still work;
- No background box, no DOT particle layer, no new API consumption.

tests/dotMeshG4ParametricRecipes.test.ts contains focused topology,
dimensional, angular-ratio, data variation, port connectivity, valid
geometry, out-of-bounds rejection, rendering and regression checks.

## Next milestone

Once G4 local tests and visual QA pass, create a separately enabled
Gemini mesh planner that generates a strict bounded subset of this
parametric recipe, not raw mesh triangles or executable model code.
Validate construction and visual meaning before display. Deep-learning
models can later use the same geometry contract after datasets,
licensing and independent recognition benchmarks are ready.

## Visual QA corrections — three screenshots, November 14

User screenshots of gear train, pulley, and branching pipes show the
general structures are recognizable and the footer layout is clear.
The static images cannot prove the gear rotation or tooth-count
regeneration; those still require live manual inspection.

Two constructions exposed *actual* detached attachment geometry despite
all earlier tests passing:

- Pulley: left-hand cable terminated 22 units above the separate
  handle grip. The handle now sits at its named cable-end port.
  The frame's hanger also began below the overhead beam; its
  frame-side port now enters the beam's filled rectangle.
- Pipe network: the vertical stand stopped 37 units above the
  support foot. The support-side port now meets its foot at the
  top edge. The pipe junction remains a schematic overlapping
  set of mesh wall surfaces, not Boolean solid geometry.

The versioned recipe now supports the reusable **port-in-box** geometric
constraint: a named port must lie within a selected box part in that
box's own local rotated frame, within a small tolerance. Pulley frame
and handle attachments and the pipe stand use this validation.
Regression tests recreate each previously dangling attachment and
require rejection, rather than relying on casual visual proximity.

These are targeted structural corrections, not a claim that all
possible connections in arbitrary future AI recipes have been proved
physically correct. General contact checking across curved/triangular
shapes and complete mechanical validation remains future work.
