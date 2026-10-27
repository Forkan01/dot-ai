# E4-B3C-AM-C4A — Semantic Object Intent Planning (Offline)

**Branch:** `feature/e4b3c-am-c4a-semantic-object-planning`  
**Status:** Implemented in isolated files; Windows focused/full regressions, visual QA, and release review **pending**.  
**Parent:** C3D wheel-context feature branch. No real Gemini requests.

## Why C4A

The first Gemini → untrusted DOT plan → AM-A validation → explicit temporary preview succeeded on October 25, but bicycle brake visuals were not sufficiently recognizable. C2/C3/C3B/C3C/C3D explored geometric constraints and reference views; C3D improved the wheel silhouette but did not establish reliable arbitrary-topic AI visual quality. More hand-tuning of one brake is not the V1 release blocker to prioritize.

We therefore separate:
1. **V1 portfolio path:** finalize a polished, truthful, employer-friendly local/private showcase of already curated DOT Explore interactions with restricted AI pilot described as an experimental capability.
2. **C4A contract path:** small provider-neutral semantic intent referencing **existing AH-curated** objects. Do not imply Gemini has learned to author such object geometry.
3. **Later hybrid engine:** introduce validated recipes, reusable object grammar/part libraries, and 3D only after the first release, under separately agreed milestones.

## C4A actual scope

New **`lib/c4SemanticObjectPlanning.ts`** defines a strictly validated, exact-field `dot-semantic-object-intent` **v1** record with:
- bounded plain-text topic;
- **allowlisted AH `recipeId` only** (Rocket, Ringed planet, Flower, Neural network);
- explicit `view`: `symbolic-overview` or `semantic-focus`;
- `focusPartId` that belongs to the selected recipe;
- learning order that covers every existing semantic part exactly once;
- optional relation pairs using only `associated-with`; it is **not** evidence of real physical causality or contact.

The validator reuses the existing AH catalog's validated geometry, preserving native contour, structure and detail paths; `previewC4SemanticPlan` explicitly invokes the established AJ density compiler for offline review. It cannot auto-save or apply, and the returned object continues to say `review-required`, `humanVisualReviewRequired: true`, `scienceVerified:false`, `providerVerified:false`, `providerRequests:0`, `sceneMutations:0`.

This deliberately **does not** translate new Gemini geometries, modify the AM-A accepted JSON schema, implement an arbitrary object-generation grammar, or add new live AI routes. C3D's brake fixture is **not** an AH catalog object and is not silently upgraded to an accepted template.

`tests/e4b3cAMC4ASemanticPlanning.test.ts` supplies 16 offline checks (allowlist, version, unsafe fields, duplicate identities, unexpected relationships, unrelated forged approval, deterministic AH/AJ geometry, zero network, safety boundary).

**Frozen:** all accepted AM-A, AM-B native Gemini credentials/transport, C2/C3B/C3C/C3D authored assets, /am-preview, /explore, /infographic, API routes, persisted scene schema, project storage. Existing C3D routes remain available.

## Verification on Windows

Stop `npm run dev` before the TypeScript/build checks to avoid concurrent writes to generated `.next/dev/types`:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-am-c4a-semantic-object-planning
git status
npx vitest run tests/e4b3cAMC4ASemanticPlanning.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected, not yet observed:** 16 focused C4A tests and full baseline plus these 16 (provided no other branch changes). A successful build is necessary but not sufficient for V1 publication.

If `.next/dev/types/validator.ts` becomes syntactically corrupt, first stop all Next dev/build processes, remove *only generated* `.next`, then rerun; do not change production source without reproducing a real source error.

## V1 release focus — prioritized independent checklist

**Must have before private employer trial:**
- Clean, minimal student entry into `/explore`, one obvious topic choice, visible object, working stage guidance/inspection and reset/restart.
- A curated flagship demo for the first V1 trial. The AG/AH Rocket/Flower/Network and E3 interactions are candidates; **do not advertise general reliable arbitrary-topic generation yet**.
- A truthful experimental explanation of the one locally validated Gemini pilot, its human approval gate, and its current visual-fidelity limits. Keep real-provider credentials and untrusted JSON inaccessible to visitors; the existing Windows Credential Manager pilot is NOT a browser API.
- Desktop + narrow-mobile browser QA, keyboard controls and visible focus, contrast/reduced-motion check, no critical browser errors, safe failures.
- Offline full regression, TypeScript, lint, production build and clean Git branch; confirm deployment route/rules, no public publish without explicit owner approval.
- Demo page text and CV bullets distinguish **implemented** capabilities from planned C4/hybrid/3D features.

**Deferred to after portfolio V1:** freeform AI-generated accurate mechanical visuals, automatic use of C4 candidate plans in AM-A, 3D, authoring studio enhancements, live multi-user inference, public open-ended Gemini endpoints, advanced semantic physics or simulation.

## Proposed next checkpoints

- **C4B (future approval):** compare two curated semantic-intent fixtures and define a strictly bounded adapter proposal into existing AH/AJ/T24 review without touching AM-A acceptance or human approval; no provider calls.
- **V1 release gate (higher priority):** audit actual Explore landing/demo/mobile QA and deployment privacy before any broader C4 implementation.
- **Hybrid Object Engine (V2):** object grammar, compositional constraints, libraries, controlled instance transforms, and quality benchmarks with clear human evaluation.
- **3D (V3):** only after V2's structured scene graph is stable.

## Security

Any AI-generated JSON remains untrusted and never gets executable HTML, arbitrary SVG, code, URLs, saved scene writes or implicit billing. Another real Gemini call requires a separate explicit one-request authorization. Nothing in this milestone calls Google or uses the Windows credential.
