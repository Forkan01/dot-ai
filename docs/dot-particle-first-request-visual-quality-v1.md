# DOT Particle — First-Request Visual Quality V1

Status: implementation on `feature/dot-engine-g57-compact-mesh-player`; **local verification pending**.

## Goal

Generate clearer, relevant DOT particle learning animations on the first
approved Gemini request. A valid JSON response alone is not sufficient.

## One-request architecture

1. The user selects **DOT Particles** and explicitly approves one
   potentially billable request. No background or automatic generation.
2. Gemini receives a deterministic visual-planning checklist: identify
   essential objects, arrange their relationships, plan causal actions,
   self-check the diagram, then return only final DOT JSON.
3. The existing local-only `/api/ai/alive/animate` endpoint accepts **at
   most one** provider call. No AI review/revision request is automatic.
4. The exact-field V1 DOT schema is parsed; semantic geometry templates
   are applied only to recognized, supported subjects; the result passes
   deterministic visual scoring and the existing DOT compiler.
5. Weak or invalid results are **rejected**, not shown as completed scenes.
   Error responses contain only bounded categories, never raw model text,
   credentials, private prompts or detailed parser errors.

## Trusted neural network template

For questions explicitly about neural networks, Gemini must identify
**input**, **hidden**, and **output** layer objects and the two forward
signal transfers between them. DOT locally constructs 3 input, 4 hidden,
and 2 output neurons plus 20 actual node-to-node edge strokes. The engine
reanchors these three known layer groups, regenerates their signal curves,
and labels the layers consistently. Layer objects do not move or rotate
as whole blocks. Missing layers or forward links are rejected.

Reusable primitives `dotGraphNodePaths` and
`dotGraphConnectionPaths` work without model-generated drawing code.
They are grounded 2D paths in the existing DOT Particles engine, not meshes
or external visual assets. Unknown subjects retain their existing geometry;
the existing bicycle rim-brake special case remains separate and intact.

## Deterministic quality report

`scoreDotAnimationVisualQuality` computes a 0–100 local heuristic from:
- Count of recognizable closed silhouettes
- Directed causal actions and visible motion
- Spatial distribution of semantic object anchors
- Object crowding and closed-contour detail
- For neural-network topics, existence of local graph strokes and correct
  input → hidden → output signal links

Acceptance requires a score of at least 70, at least two distinguishable
silhouettes, and no missing mandatory neural links or severely compressed
layout. The score is a **visual-structure heuristic, not a guarantee of
scientific correctness or aesthetic quality**. The existing review warning
for AI-generated educational content remains necessary.

## Scope and rollout

- Preserve strict V1 plan validation, local-only flags, same-origin POST,
  safe error categories, cooldown, single request per approval, and
  independent browser validation.
- No Gemini auto-retry, no second AI critic call, no deploy, no new secrets.
- Offline regression tests cover primitive geometry, neural layer repair,
  missing components, disconnected flows, crowded scene rejection and
  a mocked single Gemini response.
- Verify locally with `npx vitest run
  tests/dotParticleFirstRequestVisual.test.ts
  tests/dotAliveC8DAnimatedAi.test.ts
  tests/dotAliveC8D1SemanticVisualQuality.test.ts
  tests/dotGenerationG56Modes.test.ts`, `npx tsc --noEmit`,
  and `npm run build`.
- Later opt-in: an **Improve Animation** button could make a separate,
  explicitly approved, potentially billable revision request. Not included
  in V1.

## Known limitations

This does not automatically make arbitrary AI geometry recognizable.
Templates currently cover the confirmed rim-brake mechanism and
feed-forward neural-network layer diagrams; new semantic families need
their own reviewed templates. Output quality is still subject to the
Gemini model complying with the requested object identities and causal
relations. We do not silently invent missing objects or present an
unverified model response as scientifically validated.
