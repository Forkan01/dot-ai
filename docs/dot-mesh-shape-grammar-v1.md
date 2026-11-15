# DOT Engine Shape Grammar V1 — General-Purpose Visual Construction Foundation

Status: committed on the development branch, **pending the user's local Vitest,
TypeScript and build verification**.

## Motivation

The older semantic fallback drew one disk/ring per concept. Although the
underlying DOT Engine 2D geometry kernel already had disk, annulus,
rectangle, Bezier ribbon, capsule, gear, arc and polygon meshes, the G4
recipe's typed construction vocabulary and semantic planner did not fully
expose or compose them.

This milestone removes the **circle-only semantic fallback**. It is the
first step toward composing richer topic-specific objects, not a claim
that the engine can already synthesize arbitrary photorealistic objects.

## Reusable basic shape palette

The G4 construction vocabulary now accepts additional strictly validated
recipe kinds:

- `ellipse`: bounded local center plus x/y radii; internally converted
  into a 32-sided filled polygon mesh
- `polygon`: three to twelve finite local points, compiled by the
  existing validated ear-clipping triangulator. Supports triangles,
  diamonds, hexagons and other simple silhouettes
- `capsule`: two local endpoints and bounded thickness, using the
  existing true indexed capsule-mesh geometry

The previous shapes—disk, ring, box, gear, arc, bar, tube-walls and
Bezier curve—remain supported.

All new shapes pass through the same exact-key G5 parser, typed G4
compiler, finite geometry checks, polygon self-intersection rejection,
triangle budget and time-sampled stage bounds. No provider-supplied
JavaScript, shaders or raw triangle arrays are executed.

## First reusable object composition

`lib/dotMeshSemanticVisualGrammar.ts` provides an eight-choice visual
selector: `ellipse`, `hexagon`, `box`, `diamond`, `triangle`,
`capsule`, `ring`, `gear`. Each selection is assembled locally as
a structured **two-part visual object**, not just a uniform circle.

The compact `dot-mesh-semantic-v1` AI plan still requires only
`id`, `label`, `role` per concept. It may optionally supply one
`visual` value from that exact allowlist. Unknown or extra fields
are rejected. Omitting `visual` selects a stable role-based default:

- source → ellipse
- process → hexagon
- result → box
- context → diamond

Semantic relations are still compiled locally into port-connected bar
meshes. Flow/sequence/influence relationships now also receive a bounded
triangular arrowhead owned by the target node. Simple non-directional
`link` relationships retain bars without arrows.

The strict existing limits (up to five concepts, six links, 24 recipe
parts, 480×360 stage, explicit local cost approval) are unchanged.
Maximal generic scene composition uses at most:
5 concepts × 2 parts + 6 links + 6 arrowheads + 1 animation marker =
**23 recipe parts**.

The already-specialized neural-network and water-formation construction
paths are preserved. For unfamiliar topics, these new composite
silhouettes replace the formerly circle-only fallback.

## Free local visual QA

After updating and restarting the local app, select DOT Mesh and enter:

`Show DOT basic shapes`

The built-in authored preview constructs ellipse, hexagon, triangle,
capsule and gear visuals offline; no Gemini request or API charge.
Existing neural-network and water-formation authored previews remain.

## Limitations / next engineering milestones

This V1 palette does **not yet** solve arbitrary object reconstruction.
A real explanatory bicycle, valve, cell or turbine needs a structured
multi-part object design, spatial constraints, layers, colors, correct
assembly relationships and meaningful animation semantics.

Next stages should introduce:

1. Reusable object assemblies from multiple vetted primitives (not merely
   one primitive per semantic concept)
2. A bounded, versioned AI **object composition plan** with safe local
   shape selection, transforms and anchoring
3. Constraint-aware auto-layout and connection routing
4. Semantic visual validation and targeted offline QA suites
5. Generalized educational interactions, and eventually 3D/WebGPU
   under the shared DOT Engine

Only incorporate these after the current primitive foundation passes
local tests and visual review.

## Local verification

```powershell
git pull --ff-only
npm run verify:mesh:semantic
```

This existing command now covers the new shape tests along with the prior
semantic/visual regressions, dual-mode selection, Mesh player, TypeScript
and production build. No live Gemini request is needed.
