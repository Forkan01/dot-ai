# DOT Alive C5C — Render Efficiency & Homepage Release Gate

**Tracking:** [DOT Alive Issue #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-c5c-render-efficiency`  
**Base:** `feature/dot-alive-c5b-jellyfish-living-ocean`  
**Status:** optimized source and tests committed; user must still verify Windows checks, real mobile/desktop animation quality, and frame pacing. **Do not merge, cut over `/`, enable provider routes, or deploy.**

## Proven behavior being protected

- C1: resizing adjusts the same global animation clock without restarting fish/brand phases.
- C2–C4: semantic luminous fish, underwater backdrop, readable all-particle title/tagline.
- C4B: the last *painted* swimming-fish pose becomes the exact source of the letter morph; no plain-fish flash.
- C5A: large signature DOT whale in the upper region, visually approved in the desktop screenshot.
- C5B: cyan/violet DOT jellyfish and subtle living water; user confirmed it worked after a one-character syntax fix.
- The root homepage and security gates remain untouched; the work stays on dev-only `/alive-preview`.

## Optimizations made in C5C

1. **Cache main fish lighting on layout/reflow.** The original Canvas recalculated every fish point's position-dependent C4 light style every animation frame. The revised `components/DotAliveCanvas.tsx` computes `fishLighting = school.map(...)` **only** in `rebuild()` (initial mount, responsive geometry change, or reduced-motion toggling) and reuses those immutable styles in `drawParticleSchool`. Dot coordinates and blended typography still update every frame. Contours, eye highlights, color, radius and alpha remain unchanged.
2. **Reuse title and subtitle color palettes.** Previously, both array literals were reconstructed inside every foreground particle iteration. They are now module-level readonly tuples. Their values and index mappings remain the same.
3. **Share whale movement calculations.** `lib/dotAliveSignatureWhale.ts` exposes `dotAliveWhaleMotionFrame` and `dotAliveWhalePoseFromFrame`. `lib/dotAliveSignatureWhaleCanvas.ts` computes opacity/clock, oscillation, and cruise factors once per whale frame, then applies each particle's own tail/fin articulation. The public `dotAliveWhalePose` wrapper remains available for compatibility and tests.
4. **Share jellyfish motion calculations.** `lib/dotAliveJellyfish.ts` exposes `dotAliveJellyMotionFrame` and `dotAliveJellyPoseFromFrame`. `lib/dotAliveJellyfishCanvas.ts` computes pulse, rise, cruise and opacity once per jellyfish per frame; individual tentacles still undulate independently. The public `dotAliveJellyPose` wrapper remains available.
5. **No extra FPS loop, dependencies, server calls, canvas, or geometry changes.** The same requestAnimationFrame loop, cached ocean, C4B visible-pose handoff, responsive reflow, reduced motion, and offline preview query navigation remain intact.

### Expected impact (not a measured speedup)

Fewer repeated trigonometric/time calculations for the whale/jellyfish and fewer repeated light-style computations or allocations for the foreground DOTs. The number of rendered points, color/shape values, particle timing and draw order are intentionally unchanged.

**Do not infer any specific FPS, CPU, GPU, memory, battery or speedup number from this change.** Measure real behavior on the user's hardware before release.

## Tests

`tests/dotAliveRenderEfficiency.test.ts` adds **10** regression tests:
- Whale and jellyfish optimized pose values compared against their pre-C5C formula across mobile/desktop, several animation times and focus/motion-energy values.
- Fade-to-zero at the morph phase boundary, stable absolute-clock resize behavior, quiet-mode coordinates.
- Whale/jellyfish motion frame computation outside per-dot loops and fish lighting computed only during resize.
- Immutable title/tagline palette reuse, untouched C4B morph source, single-RAF/no-network invariant.
- Validation of invalid animation inputs.

Prior C5B, C5A, C4B, C1 and production private-route tests are unchanged. **All local results remain unverified until user terminal output.**

## Windows PowerShell verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c5c-render-efficiency
git branch --show-current

npx vitest run tests/dotAliveRenderEfficiency.test.ts tests/dotAliveJellyfish.test.ts tests/dotAliveJellyfishCanvas.test.ts tests/dotAliveSignatureWhale.test.ts tests/dotAliveSignatureWhaleCanvas.test.ts tests/dotAliveMorphContinuity.test.ts tests/dotAliveResponsiveReflow.test.ts tests/dotAlivePreview.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

If local branch already exists, switch to it and run `git pull --ff-only` instead of creating another tracking branch. Avoid force checkout/reset, sweeping package upgrades or deployment.

## Visual and performance acceptance

1. **Desktop (1440×900 and normal browser width):** approved whale still looks identical, both jellyfish gently pulse, school/reef/lighting remain the same. Sample 2 complete fish→letters→fish cycles. `DOT AI / LEARN VISUALLY` must be readable; no old-fish flash.
2. **Mobile (390×844 and 320×568):** all creatures fit; one jellyfish only. Text remains legible, query controls are accessible and no horizontal scrolling appears. On a real phone, check responsiveness while typing, focusing, opening Options and changing modes.
3. **Resize and tabs:** change viewport during SCHOOL, GATHER, BRAND and REFORM; animation phase remains intact. Switching tabs pauses the render loop; returning should resume without a large clock jump or reset.
4. **Accessibility:** emulated `prefers-reduced-motion:reduce` shows stable particle-brand text, and the screen-reader heading and Canvas failure fallback remain. Verify keyboard navigation and contrast.
5. **Browser performance:** record Chrome DevTools Performance during two full cycles on a desktop and, if available, a real mid-range phone. Monitor animation-frame distribution, main-thread long tasks, CPU usage, any memory growth, and input responsiveness. Compare C5B and C5C on the same device/viewport. **Indicative review goals, not claimed achievements:** visually steady 60 fps on desktop where supported, at least 30 fps on mid-range mobile, no sustained long tasks or serious stutter during morph and resize, no obvious growing memory footprint. If targets are unmet, profile first; do not sacrifice core lettering density without permission.
6. **Security:** no Gemini or BYOK call on the idle screen, no secrets in client bundles, preview route denied in production, no production Google auth or provider activation.

## Homepage integration — separate future approval gate

This milestone deliberately does **not** replace the existing `/` route. After C5C passes visual, local and mobile QA:

- Inspect and preserve the existing root entry, preview route policy, auth redirects, offline-curated lesson resolver, keyboard/ARIA, responsive layout, and input actions.
- Prepare a small, reversible **homepage cutover branch** with explicit user approval: promote the verified Alive component to `/` while preserving a safe feature flag/fallback and existing Explore/Infographic navigation.
- Run all tests, lint, TypeScript, build, mobile/responsive accessibility and production smoke checks on the cutover branch.
- Only then discuss whether/when to merge to `main` and deploy on Vercel. Keep BYOK/Gemini production gates separately disabled until intentionally reviewed.

**C5C complete means code committed, not production ready.**
