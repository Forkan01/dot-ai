# E4-B3C-AH — Semantic DOT Rendering Recipes v1

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-ah-semantic-dot-recipes`
**Parent:** AG accepted evidence + approved fidelity preference, commit `d1b1d6d0a40aeca5aa7dab864989a396cb5ce488`.
**State:** Windows functional verification and all four representative Dot Illustration desktop visual reviews PASSED on October 25, 2026. 25/25 focused tests, 201/201 test files and 3,316 passed (2 skipped); TypeScript, ESLint, build and loopback HTTP 200 succeeded. Rocket, Ringed planet, Flower and Neural network are visually recognizable. Manual mobile, keyboard, reduced-motion and quantitative accessibility/performance QA remain open. Source frozen, Gemini transport unchanged.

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


## AH Windows verification and first planet visual review — October 25, 2026

The user provided a Windows PowerShell verification log and one desktop screenshot of local `http://127.0.0.1:3000/ah-preview` showing a ringed-planet illustration with its ring selected. The screenshot verifies an actual rendered state; it does not establish full browser QA of all four new object domains.

| Check | Observed evidence |
| --- | --- |
| Git checkout | `feature/e4b3c-ah-semantic-dot-recipes`, tracked origin, worktree clean |
| Focused AH tests | **25/25 passed** |
| Full regression | **201/201 test files passed; 3,316 passed + 2 skipped** (3,318 total) |
| TypeScript | `npx tsc --noEmit` passed |
| ESLint | `npm run lint` passed |
| Build | `npm run build` succeeded; Next.js 16.3.5 compiled; static pages 13/13, including `○ /ah-preview` |
| Local preview | Dev server on `127.0.0.1:3000`; `GET /ah-preview?...` returned HTTP 200 |
| Warning | Nonfatal existing Vitest/Vite upcoming native configuration loader compatibility notice; no test failure |

**Desktop ringed-planet screenshot:** The selected **Planet ring** is bright yellow with distinct DOT contours; **Planet globe** and **Nearby moon** are present and dimmed. The visible semantic part controls show **Planet globe: 337 dots / 4 visible paths**, **Planet ring: 265 dots / 2 paths**, and **Nearby moon: 50 dots / 3 paths**. The inspector shows text identifying rings as symbolic orbiting material and explicitly not drawn to scale. A 'Show all parts' control is available. This supports ringed-planet rendering and a correctly reflected ring-selected state.

**Design observation, not a bug claim:** the background globe is extremely dim under selected-ring focus, which could obscure what the ring belongs to. Evaluate increased minimum inactive-part contrast or selective context emphasis in a future explicitly approved visual/accessibility refinement; do not change the accepted source based on this alone.

**What is not yet shown:** Rocket, Flower and Neural network screenshots; alternate fidelity modes for those recipes; changing selection interactively through clicks; mobile and keyboard interactions; quantitative contrast or performance measurements. Automated checks cover their recipe contracts but cannot substitute for direct browser visual QA.

**Acceptance disposition:** AH's reusable rendering schema/compilation, recipe catalog, regression/typecheck/lint/build and first ringed-planet desktop visual state are **functionally accepted and frozen**. The complete *four-object visual design sign-off remains open*. This is a documentation-only status update and makes no change to AH source, tests, previous accepted renderers, main Explore/Infographic routes or Gemini transport. No fresh Gemini calls or credential reads.


## Complete four-object desktop visual QA — October 25, 2026

The user supplied **four additional desktop screenshots** from local `/ah-preview`. These supersede the earlier entry's 'Rocket/Flower/Neural network not yet shown' limitation. Dot Illustration is selected in the new screenshots; the second Ringed planet image shows the complete unselected figure and complements the previously verified ring-selected screenshot.

| Semantic visual recipe | Screenshot evidence | Desktop visual assessment |
| --- | --- | --- |
| **Rocket** | Upright rocket with turquoise body and pointed nose, blue circular viewing window, yellow fins and pink engine/exhaust. Named parts are listed in the inspector; Dot Illustration is selected. | **Pass**: coherent silhouette with clear component separation and visible DOT construction |
| **Ringed planet** | Blue globe, yellow concentric rings and lavender nearby moon, shown together without an active dimmed subpart. Earlier screenshot demonstrated ring-focused selection. | **Pass**: globe, ring and moon are distinct and recognizably related; focused inactive dimming could later preserve more context |
| **Flower** | Pink differentiated petal loops, yellow center, green upright stem and paired leaves. Inspector lists the four named semantic parts; Dot Illustration selected. | **Pass**: recognizable educational flower symbol with DOT points visible and parts semantically separated |
| **Neural network** | Three blue input nodes, four green hidden nodes, two yellow output nodes, with individually dotted gray connections. Part list includes the three node layers and weighted connections. | **Pass**: architecture is readable as an illustrative 3→4→2 feed-forward network; central connection overlap may warrant future emphasis/decluttering controls |

**Conclusion:** The four AH recipes are all identifiable in the desktop Dot Illustration preview and express component-level geometry. The mixed-domain design aim (space, biology, computing) has now been demonstrated visually rather than only by tests. This evidence does **not** prove precision engineering/anatomical/astronomical models or production-grade multi-topic AI generation. The current illustrated glyphs remain deliberately symbolic.

**Still outstanding:** direct user observation of each click/keyboard selection sequence for every part and all three fidelity modes; mobile/narrow-screen rendering; screen reader/focus order; reduced-motion; contrast measurements; actual low-powered hardware performance; production integration. Screenshots do not certify those behaviors. The completed automated regressions are not being rerun for this documentation update.

**Disposition:** Accept and freeze AH's functional implementation plus the representative four-object **desktop** visual baseline. Record targeted design candidates without altering code: (1) improve inactive-part context contrast, (2) reduce neural-network edge clutter when exploring individual layers, and (3) continue fidelity/selection accessibility QA. No new API calls, credentials, persistence or changes to accepted code.
