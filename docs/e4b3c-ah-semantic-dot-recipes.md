# E4-B3C-AH — Semantic DOT Rendering Recipes v1

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-ah-semantic-dot-recipes`
**Parent:** AG accepted evidence + approved fidelity preference, commit `d1b1d6d0a40aeca5aa7dab864989a396cb5ce488`.
**State:** Implemented on isolated feature branch; Windows regression/build and screenshot QA **PENDING**. Existing DOT/AG/AF engines and native Gemini transport unchanged.

## Approved goal

After seeing and approving AG's detailed 591-dot leaf illustration, the user approved making similarly recognizable structured DOT objects reusable across topics—not just hand-coding the next leaf variant. AH creates a *general-purpose, strictly validated recipe schema* and a compiler that reuses the accepted AG arc-length DOT sampler. It adds demonstrators in four domains, without yet connecting live AI, camera-driven fidelity changes, or the primary student workspace.

Design principle: **At a glance, a clear educational object. On inspection, visibly built from dots.**

## Change scope

Five new source/test/demo files + this document, plus a documentation-only progress note in the existing visual-fidelity roadmap:

- `lib/semanticDotRecipes.ts`: versioned `dot-semantic-visual-recipe` schema, validation, detached parsing, strict finite/viewbox bounds, path/part IDs, safe color/label constraints, permitted geometry commands (polyline, cubic Bézier, ellipse), role-bearing contours/structure/detail, explicit interior fill hint, geometry tessellation and AG dot resampling, 3-tier point-density compilation, and 3,600-point output budget.
- `lib/semanticDotRecipeCatalog.ts`: four distinct authored fixtures: **rocket** (hull, window, fins, engine/flame); **ringed planet** (globe, rings, moon); **flower** (petals, central region, stem, leaves); and **feed-forward neural network** (input, hidden, output nodes and 20 directed conceptual layer connections). They share the same recipe schema/validator; no `if (id === 'rocket')` logic inside the compiler.
- `components/AhSemanticDotGallery.tsx`: responsive client-side object selector, three modes (Skeleton, Stroke, Illustration), SVG DOT drawing, direct subpart selection, semantic inspector descriptions, and alternative accessible text controls.
- `app/ah-preview/page.tsx`: separate statically rendered read-only demonstration; previous preview pages remain available.
- `tests/e4b3cAHSemanticDotRecipes.test.ts`: 25 offline tests for all four domains, semantic parts and topology, geometry/limits, safe parser, deterministic output, React SSR accessibility, zero-provider constraints and no modifications to accepted routes.
- `docs/e4b3c-ah-semantic-dot-recipes.md`: this runbook.

## Actual contract

A semantic recipe is JSON-compatible, versioned V1 data. Each recipe declares an identifier, label, category, description, viewport and **individually identifiable semantic parts**. Each part declares its educational name, meaning, constant safe RGB color and independently authored paths. A path has a stable ID, role (`contour`, `structure` or `detail`), one of exactly three allowed geometric primitives (bounded polyline, cubic Bézier, ellipse), and an optional `fillHint` only on closed geometry. This contract can produce DOT point sets at the same three fidelity levels across otherwise unrelated object domains.

Data is **not a source of executable SVG**: the compiler does not accept tags, attribute/event names, HTML, scripts, remote assets, arbitrary functions, plugins or HTTP instructions. Validation rejects unknown fields and accessors/getters on visited plain records; out-of-range/NaN/infinite points; duplicate component or path IDs; malformed shapes, unsafe labels/colors, too many parts/paths or excessive generated dot count. The output is detached, read-only preview data with `providerRequests:0` and `sceneMutations:0`.

AG's existing `resampleDotStroke` produces near-uniform dots along independent authored paths. At Skeleton fidelity, preview shows sparse dots with no path strokes. Stroke fidelity adds continuous but subtle connecting geometry, and Illustration increases point density, adds detail-role paths and restrained stippling/fill hints within explicitly closed shapes.

**Important limitations:** The user-approved detailed leaf is a design reference, not automatically reproduced for all AH objects. These four new recipes are hand-authored illustrative symbols, not photorealism, precise rocket engineering, accurate astronomy, botanical cross-sections or a numerically simulated neural network. A generic recipe schema is not yet a secure language-model-driven drawing pipeline. No automatic changes based on camera zoom occur during AH. Do not mark visuals production-ready before screenshot evaluation at 100% zoom.

## Windows PowerShell offline verification

Stop your dev server with Ctrl+C, then from accepted AG:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-ah-semantic-dot-recipes
git status
npx vitest run tests/e4b3cAHSemanticDotRecipes.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected, not yet observed:** 25 focused AH tests and full suite 3,316 passing + 2 previously skipped across 201 test files; TypeScript/lint/build green; Git clean; Next.js route list includes `○ /ah-preview`. Treat the actual Windows output as authoritative; any failure should be diagnosed before acceptance. Repair only new AH files unless further changes are explicitly approved.

After successful verification, start the **local loopback-only** development server:

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

Open `http://127.0.0.1:3000/ah-preview` at 100% browser zoom. Switch among Rocket, Ringed planet, Flower, and Neural network; each should render coherent DOT-built shapes with meaningful color grouping and part labels. For each recipe compare Dot Skeleton, Dot Stroke, Dot Illustration. Select rocket fins and window, flower petals and leaves, and the network connection edges via the inspector. Confirm that only the chosen part brightens, detailed contours remain clear, and no unrelated pieces get connected into an accidental line. Check a narrow mobile viewport and tab through controls if practical.

Share full PowerShell results and representative screenshots. At least one screenshot should show a *different domain from the previous leaf*, ideally rocket or flower in Dot Illustration mode, with a named part selected. Verify human-perceived quality before freezing AH.

## Next steps after AH acceptance

AH establishes the reusable semantic recipe interface. The approved roadmap then proposes camera-aware fidelity/level-of-detail transitions, performance/density tuning, and eventually seamless integration into the actual DOT Explore and Infographic workspaces. Those are **separate future milestones**, with full backwards-compatibility tests and explicit approval before changing accepted source or allowing any further Google API request.

**Security guarantee of scope:** No additional Gemini calls, OS credential reads, external deployment, provider billing actions or data persistence are introduced in AH. The one real AB trial must not be rerun under its consumed prior authorization.
