# DOT Mesh — First-Request Visual Quality V1

Status: implementation committed to
`feature/dot-engine-g57-compact-mesh-player`.
**Run offline tests and build locally before live Gemini review.**

## Purpose

Improve the first approved, potentially billable Gemini general-topic mesh
generation request without creating any extra provider calls or weakening
the strict G4/G5.5 geometry and animation trust contract.

The local readiness GET is free; only a separately approved POST can call
Gemini. This milestone never performs automatic retries or AI revisions.

## Pipeline

1. Ask Gemini to identify the subject's real semantic components, choose
   appropriate parametric mesh shapes, plan one or more meaningful
   independent motions, self-check the proposal internally, and return
   **only one final JSON object**.
2. Preserve the exact `dot-mesh-general-experience` format:
   `format,version,question,recipe,durationMs,beats,motions`.
   The nested `dot-mesh-recipe` format retains the existing G4/G5.5 grammar.
3. Strictly validate the typed recipe, ports, constraints, parts, motions,
   canonical four educational beats, compiled triangles, all sampled
   animated bounds and zero DOT-particle execution.
4. Score the compiled scene locally, using semantic object coverage,
   number and variety of mesh parts, visible motion, scene size, object
   separation and actual geometry. Reject only obvious low-information
   scenes rather than claiming to verify scientific accuracy.
5. Revalidate quality on the HTTP boundary (including injected provider
   adapters) and independently in the browser.
6. On failure, send only a **finite diagnostic code**, never raw Gemini
   responses, exceptions, account data, prompts or credentials.

## Visual quality

`scoreDotMeshGeneralVisualQuality` produces a 0–100 structural score
and a small list of local issues. It rejects plans with unrepresented
semantic objects, critically tiny scenes, trivially repetitive primitive
diagrams, no visible motion, or very low quality scores.

The tool intentionally allows legitimate concentric object centers
(for example, a planet-orbit guide and its Sun), and does not require
bar/tube-walls when a visual needs no physical links.

The deterministic quality gate is an **educational visual heuristic**,
not a scientific verifier or a guarantee of beauty, comprehensibility,
topic coverage, or physical correctness. Human visual/scientific review
remains required for AI-generated output.

## Strict provider-format compatibility (G5.5 follow-up)

After the first live error reported `dot-mesh-schema-rejected`, the provider
adapter now supports a tiny, **deterministic** compatibility rule: if the
top-level plan and recipe contain only known fields, an omitted empty
`recipe.ports`, `recipe.constraints`, or `recipe.rotations` is filled
with `[]` before the **unchanged strict** typed parser runs.

This is not automatic semantic repair. Unknown extra keys, malformed values,
unknown shape kinds, missing essential parts, broken connections, unsafe
motion, and untrusted geometry remain rejected. No additional Gemini
request is made. The input and normalized JSON both stay within the
existing 24k-character plan budget.

When a model plan still fails schema validation, the local response can
include one of a fixed set of `schemaSection` values: `top-level`,
`recipe`, `object`, `part`, `shape`, `port`, `constraint`,
`rotation`, `beat`, or `motion`. The browser shows only that safe
section name, never rejected model keys, values or exception text.
Historical errors cannot be reclassified because raw model output is not
stored; the next authorized live request is still potentially billable.

## Object schema resilience (G5.5 diagnostics v3)

A subsequent authorized Gemini request returned `schemaSection: object`.
The raw response is deliberately not stored, so the exact missing field or
invalid object ID from that request is unknown.

The provider compatibility layer now accepts only **unambiguous formatting
aliases** when it can preserve the whole semantic graph:

- `name` instead of `label`
- `position` instead of `pivot`
- Uppercase, spaces or underscores in object IDs, canonicalized to valid
  lowercase hyphenated IDs **only when collision-free**

It also remaps corresponding object references in mesh parts, ports,
rotations, motions and gear-pitch constraints. It does not create objects,
supply missing geometry, guess at an ID, drop unknown extra fields or accept
conflicting labels/positions. The unchanged strict parser/compiler and
visual checks run on every transformed output.

If object validation still fails, the error can report one fixed, safe
`objectIssue`: `collection`, `fields`, `id`, `pivot`, or
`duplicate-id`. No raw Gemini output, dynamic field names or API keys
are returned. Readiness GET now exposes
`diagnosticsVersion: mesh-schema-v3`, with no provider call.

## Safe failure categories

`dot-mesh-json-rejected`,
`dot-mesh-schema-rejected`,
`dot-mesh-text-rejected`,
`dot-mesh-geometry-rejected`,
`dot-mesh-links-rejected`,
`dot-mesh-motion-rejected`,
`dot-mesh-bounds-rejected`,
`dot-mesh-budget-rejected`, and
`dot-mesh-quality-rejected`.

Unrecognized errors stay `dot-plan-rejected`. The underlying parse
exception and model data never cross the browser trust boundary.

## Scope

- General-topic mesh planner: `/api/ai/mesh/general`.
- The dedicated pulley/gearbox/pipe-network mesh routes retain their
  existing separate validators and prompt contracts.
- No automatic second Gemini request, fallback to Particle, new provider
  or remote production flag.
- No deployment or merge required for offline validation.

## Offline verification (Windows PowerShell)

```powershell
git pull --ff-only
npx vitest run tests/dotMeshGeneralVisualQuality.test.ts tests/dotMeshG55General.test.ts tests/dotGenerationG56Modes.test.ts
npx tsc --noEmit
npm run build
```

Only after these checks pass should a user optionally approve **one**
billable live Mesh request to assess whether the first result has improved.
If rejection persists, use the specific safe error category to target a
local correction before authorizing any further provider request.
