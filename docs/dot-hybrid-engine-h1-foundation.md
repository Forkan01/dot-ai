# DOT Hybrid Engine — H1 Foundation

Status: code implemented on feature branch; Windows tests, browser visual QA,
merge and deployment are still pending. No Gemini calls were made.

## Why

C8D's first Gemini-generated bicycle-brake animation passed structural tests
but had no recognizable wheel. The C8D1 reference improved dramatically
when DOT's own construction code generated rims, spokes, pads, lever and
cable. This suggests a hybrid object engine rather than a giant manually
authored scene library.

**Hybrid approach**
- Semantic reusable object templates for familiar shapes;
- Procedural geometry from a small universal shape vocabulary;
- Compact semantic actions with named object relations and timing;
- Later: model-directed custom geometry, behind strict validation.

Gemini should request WHAT objects and actions are needed; DOT Engine
constructs HOW they look and move.

## H1 components

1. lib/dotHybridPlan.ts — strict compact V1 semantic grammar,
   format = dot-hybrid-plan. Model-friendly objects carry IDs, names,
   category, motion, colors, anchors and one geometry strategy:
   template (known name, size, optional connector endpoints) or
   procedural (bounded list of shapes). Actions carry named from/to IDs,
   type, start, duration, strength, caption; they do not contain
   freehand Bezier points. Unknown IDs, script-like strings, extra
   fields, sparse arrays, malformed connectors and unsafe dimensions
   are rejected. Max input JSON 15 KB.
2. lib/dotHybridGeometry.ts — independent, provider-agnostic geometry
   kernel reusable beyond DOT AI. H1 template registry:
   wheel, gear, leaf, sun, brake-lever, brake-pad, cable.
   H1 procedural primitives: ellipse, box, segment, arc. Supports
   object-local offsets, scaling, rotation and connected endpoints.
   All output is stable, deterministic DOT geometry.
3. lib/dotHybridAssembler.ts — translates semantic actions to existing
   DOT Animation V1 data, computes safe Bezier paths and DOT density,
   and passes through the existing animation validator and compiler.
   The DOT Canvas and Signature Background are reused unchanged.
4. lib/dotHybridPulleyDemo.ts — authored compact semantic example of a
   pulley lifting a crate, built entirely from the registry and
   procedural parts, with no manually specified vertex arrays or
   Bezier control points. Construction runs on sample click, not on
   module import, protecting homepage prerender.
5. components/DotAlivePreview.tsx — Options > Samples >
   Hybrid pulley · Offline engine test. This is clearly OFFLINE.
6. tests/dotHybridEngineH1.test.ts — verifies recognized capabilities,
   deterministic scene compilation, named connections, generated
   motion, budgets, strict rejection of unsafe/invented input,
   and absence of provider calls.

## Boundaries

- H1 is not a general AI object generator yet; this first milestone
  intentionally includes only seven templates and four primitives.
- Current free-form Gemini search still uses the C8D direct-geometry
  model adapter. H1 does not change the paid API route; do not run
  new Gemini trials expecting hybrid output.
- The independent geometry kernel can eventually serve DOT Assets,
  Studio and Worlds. Educational question/answer/caption handling
  remains in the DOT AI adapter.
- These are schematic visuals, not engineering-grade physical models.
- No new provider calls, authentication changes or deployments.

## Next milestones

H2: Gemini semantic director. Model outputs the compact known-capability
plan, not raw DOT coordinates. Add separate development opt-in and
single-call cost gate; validate/assemble before rendering; no retries.
H3: hierarchical object assemblies, joints, connectors, collision and
quality validation, and constrained new procedural shapes.
H4: export, 2.5D, WebGPU and 3D extensibility only after robust 2D QA.

## Windows verification — all offline

Stop any running dev server:

    git fetch origin
    git switch --track origin/feature/dot-engine-h1-hybrid-foundation

    npx vitest run tests/dotHybridEngineH1.test.ts tests/dotAliveC8D1SemanticVisualQuality.test.ts tests/dotAnimatedAnswer.test.ts tests/dotAnimatedAnswerExpressive.test.ts
    npx tsc --noEmit
    npm run lint
    npm run build
    npx vitest run

Then:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000 > Options > Samples >
Hybrid pulley · Offline engine test.

### Visual acceptance

- Recognizable pulley wheel/hub/spokes, support, connected rope and crate;
- Crate lifts when its action is narrated, and wheel rotates;
- Full-screen DOT Signature Background, responsive desktop/mobile layout;
- Pause, Replay, reduced-motion stills and Aquarium return still work;
- No network POST to Gemini and no Google AI Studio usage change;
- Offline photosynthesis and bicycle-brake references remain unchanged.

Automated tests cannot establish visual recognizability. The authored
pulley demo is for offline visual acceptance only. PR stays draft until
the local test suite and browser review pass.
