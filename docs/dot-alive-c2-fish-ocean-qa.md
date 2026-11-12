# DOT Alive C2 — Semantic Fish Anatomy, Swimming and Ocean Atmosphere

**Issue:** [DOT Alive #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-c2-fish-ocean`  
**Base:** `feature/dot-alive-c1-responsive-continuity` (resize continuity verified in a real browser).  
**Status:** code committed for LOCAL TESTING and visual review. Do not claim user QA until screenshots and checks arrive.

## Feedback and goal

After C1, the user confirmed that resizing the browser no longer restarts the animation. The next requested milestone is C2: visibly improve DOT particle fish silhouettes, give fish more natural motion, and enrich the underwater environment to approach the user's original three mockups. Keep the single-canvas interface, DOT AI + LEARN VISUALLY particle-only text, query box, mobile layout, static accessibility fallback and production gates unchanged.

C2 remains a **2D authored DOT scene**, not a photographic fish, pixel-perfect whale or fluid simulator. Implementation is bounded and deterministic; no external assets or AI calls.

## Changes

- `lib/dotAliveFishAnatomy.ts`: deterministic 8-part semantic geometry: tapered body; split tail; separate dorsal/ventral fins; outer contour; gill arc; scale highlights; eye-ring; tiny pupil. Every fish reads as a coherent local `+X`-facing shape; existing scene mirrors geometry for opposite swimming directions. Safe bounded extents and per-index sampling.
- `lib/dotAliveScene.ts`: preserve public `createDotAliveSchoolTargets` API, fish layout, deterministic particle budgets, logo timing; delegate fish point construction to the richer semantic anatomy generator. No new scene schema.
- `lib/dotAliveFishMotion.ts`: purely presentational tail hinge flexion, fin flutter and subtle per-fish sway/drift. Render coordinates move, NOT the underlying DOT targets, so source/target positions for morphing are stable. Smoothstep fade-in and fade-out prevent the tail from snapping when fish begin to dissolve into text. Focus/typing decreases the motion strength smoothly rather than cutting abruptly.
- `lib/dotAliveOceanArt.ts`: richer, fully local Canvas 2D ocean with graded sunlight, soft light shafts, distant and near rock silhouettes, faint seafloor caustics, DOT-lit branching coral on side/bottom edges, and slow bubbles/haze. The static scenery is rasterized **once on initial load and viewport resize**, not drawn procedurally in every animation frame. Offscreen background is capped to a 1920×1080 equivalent. Canvas 2D failure produces a safe in-canvas background fallback.
- `components/DotAliveCanvas.tsx`: wire scene and motion into the existing DOT particle renderer; use semantic part-dependent tint/radius (bright eye ring, gill, scales, tail/fin colors). Reuse current viewport/resizing machinery, DOT transitions and two-line per-glyph branding. The fish motion is active only during SCHOOL; reduced-motion shows static particle brand; no extra page controls or backend requests.

**Intentional non-goals:** no WebGL, shaders, images, asset downloads, whale simulation, audio, authentication changes, public route, live Gemini, app release, new dependencies, AI generation or homepage cutover.

## New regression coverage

1. `tests/dotAliveFishAnatomy.test.ts`: **8** anatomy/geometry tests (every named part, extent, fins/tail/eye, per-index determinism, mirrored directions, mobile bounds).
2. `tests/dotAliveFishMotion.test.ts`: **8** motion tests (determinism, tail hinge vs head, both directions, bounded displacement, quiet/reduced-motion zero, smooth morph boundary).
3. `tests/dotAliveOceanArt.test.ts`: **6** scenic tests (deterministic bounded coral, mobile size, center clearance, three colors, bad input and Canvas 2D fallback).
4. `tests/dotAlivePreview.test.ts`: **3 new** source-guard checks: semantic fish, cached background and accessibility/network invariants; existing visual DOM tests kept.

**Expected new tests:** 25. **Predicted focused** below: 82. **Predicted full suite:** 243 test files / 3,937 passed + 2 skipped based on prior projections. Predictions are NOT actual verification.

## Windows PowerShell checks

Use your existing DOT checkout:

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c2-fish-ocean
git branch --show-current

npx vitest run tests/dotAliveFishAnatomy.test.ts tests/dotAliveFishMotion.test.ts tests/dotAliveOceanArt.test.ts tests/dotAliveScene.test.ts tests/dotAlivePreview.test.ts tests/dotAliveResponsiveReflow.test.ts tests/dotAliveBranding.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

**Expected focused:** 8+8+6+12+26+10+12 = **82 tests**. Adjust if subsequent test changes are made. Existing Vite ESM warning is nonfatal; full `npm audit` may continue to report the previously documented development-only minimatch advisory, while runtime audit should be checked independently.

## Browser visual QA

```powershell
npm run dev -- --hostname localhost --port 3000
```

Open: `http://localhost:3000/alive-preview`

1. **Fish phase** (desktop 1440×900): look for recognizable bodies with a forked tail, dorsal/ventral fins, defined eyes and scale/gill accents. Fish should feel less like loose clouds of points.
2. **Motion**: tails flex separately from the body and fish drift slowly. As fish prepare to become text, motion fades to a near-still pose and flows into the morph. Watch at least two complete cycles for jumps or accumulating drift.
3. **Ocean**: water should feel deeper, with gentler light, dim rocky borders, coral-light detailing near the edges and subdued moving bubbles. Text and query area must remain legible.
4. **Brand**: `DOT AI` and `LEARN VISUALLY` remain fully particle-generated, no large DOM title appears over the animation. Subtitle is unchanged from approved C1 geometry; if readability is still weak, that is future follow-up.
5. **Mobile** (390×844 and 320×568): no clipping/scrollbar; primary form and Options accessible. Fish/seabed must not overlap the form or text; avoid oversaturation and excessive particle density.
6. **Resize**: drag desktop width or toggle device emulation during fish, logo, gather and reform. C1's **no restart** property must hold.
7. **Reduced motion**: emulated `prefers-reduced-motion:reduce` shows a stationary particle wordmark and tagline, no animation loop. DOM fallback still works if Canvas is unavailable. Confirm no console exceptions.
8. **Offline and release safety**: no Gemini calls, no new BYOK routes, production-only preview deny and existing offline lesson navigation unchanged.

**Review gate:** The user's own desktop/mobile screenshots determine whether C2 looks sufficiently better before any further fish/lighting polish or root-page cutover. Do not deploy or merge to `main` yet.
