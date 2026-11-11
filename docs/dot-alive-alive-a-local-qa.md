# DOT Alive — Alive-A Local Verification and Visual Review

**Branch**: `feature/dot-alive-v1-foundation`  
**Issue**: [#21](https://github.com/Forkan01/dot-ai/issues/21)  
**State**: source committed; local Windows test/build/visual verification **pending**. No deployments.  
**Design authority**: `docs/dot-alive-single-canvas-homepage-spec-v1.md`.

## What is ready to inspect

- `/alive-preview` is the **only** new route, with an immersive Canvas 2D DOT fish school, dark ocean light shafts/rocks/bubbles, particle wordmark transition, fallback semantic title and responsive prompt overlay.
- Controls: accessible DOM textarea, real Explore/Infographic radio inputs, allowlisted existing offline lesson resolver, submit button, compact Options menu with Samples and Engine Lab, existing local account control only when readiness allows it.
- Geometry: four authored semantic fish with body, tail, fins and eye samples. Rendered via DOT `createDots` / `setTargets` / `updateDots`, deterministic targets and bounded budgets. No external assets, model calls or dynamic API credentials.
- Motion: slow school → particle wordmark → school cycle. Quiet mode when interacting, static rendering for reduced-motion preference, hidden-tab pause, responsive canvas resize with DPR clamp.
- Existing `/` is unchanged intentionally. `/alive-preview` is included in `DOT_INTERNAL_PREVIEW_ROUTES`, which Next Proxy denies in `NODE_ENV=production`. This route should be visited with `npm run dev`, not a production build/preview hosting URL.

## Windows PowerShell commands

Run from the existing DOT repo directory:

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-v1-foundation
git branch --show-current

npx vitest run tests/dotAliveScene.test.ts tests/dotAlivePreview.test.ts tests/v1R4b6aPrivateHostRoutes.test.ts tests/t25StudentEntryUi.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

**Expected**: 25 new tests (12 geometry + 13 preview) and 12 updated preview-route tests; focused above 56 tests including original 19 T25 student-entry tests. If all prior tests still pass, projected full regression **236 files and 3,862 passing, 2 skipped**. These are unverified predictions until the user runs them.

After all automated checks pass, start:

```powershell
npm run dev -- --hostname localhost --port 3000
```

Open `http://localhost:3000/alive-preview`.

## Manual browser checklist

1. **Desktop** width 1440+; fish silhouettes identifiable while paused, dark readable aquarium with bubbles/light shafts, DOT AI text readable and query not drowned in particles.
2. **Mobile** at widths 390×844, 375×812, 320×568; no horizontal scrolling, usable bottom panel and top Options button; note if very short landscape needs layout tuning.
3. Idle loop: fish → dots morph into DOT AI wordmark → fish. Compare visual aesthetics against the supplied images, but don't expect whale, jellyfish, photoreal coral or textured water in foundation A.
4. Reduced motion: browser/devtools preference `prefers-reduced-motion: reduce` should leave visible **static fish** plus semantic title and still-functional controls.
5. Input: typing reduces fish motion; options show Samples/Engine Lab; Escape closes menu. Keyboard tab order reaches textarea, both radio choices, submit and options.
6. Submit supported query e.g. `How does Earth move?` in Explore; navigates to authored lesson. Unsupported topic should get a truthful offline limitation message and make no Gemini call. Selecting Infographic should not silently promise unsupported freeform generation.
7. Existing home `http://localhost:3000/` and `/explore` remain unchanged; local account controls and protected BYOK release gates remain intact.
8. Check Chrome DevTools console for Canvas errors and mobile responsiveness; no remote requests from the aquarium animation.

**Important**: The user-provided concept references are art direction. Our current DOT Canvas 2D engine does not automatically render the photoreal whale, reefs, caustic water and lighting in the images. The V1-A output is a first visual slice requiring user QA, not an approved final composition.

## Next tasks after verification

- Alive-B: improve semantic fish geometry, school motion and fish↔wordmark choreography based on the actual screenshot. Consider a larger fish / ray / whale silhouette only after the basic fish and UX look good.
- Alive-C: with explicit user acceptance, cut over `/` and remove the old duplicated homepage navigation, preserving Samples/Engine Lab from Options.
- Continue separate hosting plan later; never merge or deploy from this isolated preview without explicit release review.
