# DOT Alive C1-R — Continuous Responsive Reflow

**Tracking:** [DOT Alive Issue #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-c1-responsive-continuity`, based on `feature/dot-alive-c1-typography-motion`.  
**State:** Implementation committed, Windows checks and real-browser resizing QA pending. No root homepage cutover or deployment.

## Reported problem

The user reviewed C1 desktop screenshots (Nov 12, 2026). DOT particles and lettering looked somewhat improved, but **changing the browser window size restarted the fish/wordmark animation from the beginning**. Expected: the same animation phase and progress should survive resizing, with particles repositioned for the new viewport.

## Confirmed root cause

`components/DotAliveCanvas.tsx` used `rebuild()` for initial paint **and** every ResizeObserver callback, and rebuild:
- allocated random new DOT objects through `createDots()`,
- reset `phase` to `school`,
- reset `elapsed = 0` and `lastFrame = 0`, and
- called `start()` from the resize handler, cancelling the active `requestAnimationFrame`.

A responsive viewport redraw therefore replayed the animation.

## Changes

1. `lib/dotAliveResponsiveReflow.ts`: `rebaseDotAliveDots` remaps the existing on-screen particles into new viewport coordinates, adapting counts when crossing desktop/tablet/mobile budget boundaries. Resampling uses stable indices; no new randomness. `dotAliveResizeEaseMs` retains the **remaining time in a gather/reform phase** or uses a 200ms settle when already swimming/holding.
2. `components/DotAliveCanvas.tsx` now distinguishes first paint from subsequent reflow:
   - First paint still creates a static fish scene.
   - Resize obtains new dimensions/DPR, rebuilds deterministic fish and two-line glyph targets, and **preserves the current `elapsed` clock and phase**.
   - Previous DOT coordinates are scaled to the new viewport and eased toward the new target points; ongoing gather/reform still completes in the **same** phase boundary.
   - No `elapsed=0` or phase-to-school reset from resize. `start()` is **not** called for an already running animation loop.
   - Same-size and same-DPR notifications are ignored.
   - `ResizeObserver` and `window.resize` events are coalesced into one one-shot RAF per frame; canceled during cleanup. One-shot rendering for resize is acceptable in reduced-motion mode; it never starts a **continuous** motion loop.
   - If a temporary text-mask error has recovered and there was no active animation RAF, the resize can start one. This exceptional recovery does not restart an already running timeline.
3. `tests/dotAliveResponsiveReflow.test.ts`: **10 new tests** for exact scaled coordinates, stable count decrease/increase, nonmutation, invalid inputs, short idle/brand settle and remaining gather/reform progress.
4. `tests/dotAlivePreview.test.ts`: **2 added static wiring checks** for phase conservation, no full-loop restart, resize de-duplication and cleanup; adjusted the prior reduced-motion assertion.

## Unchanged invariants

- `/alive-preview` remains dev-only. The ordinary `/` homepage is unchanged.
- Existing `createDots`, `setTargets` and `beginDotTransition` / `updateDotTransition` engine remain in use.
- Real user query textarea, Explore/Infographic choices and Options menu remain as before.
- Screen-reader semantic DOT AI heading + tagline, DOM fallback on Canvas failure, stable reduced-motion particle brand and hidden-tab pause are preserved.
- No model/network calls, API keys, routes, auth or Vercel deployment changes.

## Local checks (PowerShell)

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c1-responsive-continuity

npx vitest run tests/dotAliveResponsiveReflow.test.ts tests/dotAlivePreview.test.ts tests/dotAliveBranding.test.ts tests/dotAliveScene.test.ts tests/dotAliveGlyphGeometry.test.ts tests/dotAliveArcMotion.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
```

**Expected focused:** 10 + 23 + 12 + 12 + 11 + 7 = **75 tests**. If all previous C1 tests pass, projected full suite **240 test files / 3,912 passed + 2 skipped**. These are estimates, **not confirmed**.

## Manual browser check

```powershell
npm run dev -- --hostname localhost --port 3000
```

Open `http://localhost:3000/alive-preview`.

- In **swimming phase**, slowly resize from a wide desktop to a narrow window. Fish should adjust smoothly **without returning to the first frame**.
- During **DOT AI + LEARN VISUALLY hold**, change width and height. Particles should reposition into the new glyph layout and the hold should continue, **not start over with fish**.
- Resize during **gather** and **reform**. Current transition should continue toward its new target and complete without a long restart or sudden static title.
- Change Chrome device emulation `1440×900 → 390×844 → 320×568 → desktop`; fish/wordmark density should adjust to the viewport and mobile controls remain accessible. Expect slight movement/repositioning (normal), **not a full timeline replay**.
- Under emulated `prefers-reduced-motion:reduce`, resized view should still be a stationary particle wordmark and tagline, with no continuous RAF loop.
- Let two complete cycles run after resizing; title/tagline should hold at readable sizes and fish should reform.
- Check browser console for errors. Screenshot issues if any; do not share secrets.

**Future C2:** refined fish silhouettes and richer underwater geometry after the animation continuity is visually accepted.
