# T24-R3-B — Choreography Browser Rendering and Playback Contract v1

Status: **R3-B1 fully verified GREEN; R3-B2 playback RED next** (October 15, 2026). The earlier R3-A baseline was fully verified: 25/25 focused tests, 1,181/1,181 full tests across 96 files, lint, TypeScript and production build passed. R2 manual learner guide passed all eight browser checks.

## Goal

Turn validated R3-A **per-element reveal opacities** into visual semantics that can later be played in the student-first infographic interface. Avoid global fading: previously visible heading/scope text must stay at opacity 1 while newly introduced motion text, panel, Earth reference and connector fade. The existing DOT particles **must never fade or seek because of guide time**. An animated teaching presentation is opt-in; R2 manual guides remain the default.

## Submilestones

**R3-B1 — render adapters, RED → GREEN.** Use the already validated R3-A choreography frame as the only timing/opacity source. Prepare Canvas drawing and accessible DOM overlays with per-ID opacity. **No clocks, browser events, file format changes or user interface changes** in B1.

**R3-B2 — explicit playback UI and clock integration, RED → GREEN.** Add opt-in "Animate explanation" controls to the existing active guide, distinct Play/Pause/Restart/Seek *guide* actions, and a single correctly owned requestAnimationFrame loop (shared with the existing DOT animation rather than two competing loops). Seek/navigation pause guide playback, and manual R2 operation stays unchanged. The DOT timeline controls keep their original labels and independent playhead.

**R3-C — cross-browser, mobile, accessibility, reduced-motion, and visual QA.** User verifies a real browser. Respect prefers-reduced-motion through lifecycle-safe client code; no animation should hide screen-reader narration or leave semantic text permanently invisible. Static reduced-motion fallback always reveals content fully.

## R3-B1 API

New `lib/infographicGuideChoreographyCanvas.ts`:

```ts
function renderInfographicGuideChoreography(
  context: InfographicDrawContext,
  frame: InfographicGuideChoreographyFrame,
  style?: InfographicRenderStyle
): void
```

Implementation contract:
- No new canvas or particle rendering. Use R3-A `frame.guideFrame.presentation` and matching `frame.nodeOpacities`/`linkOpacities` for panel and connector drawing only. Text and primitive labels stay DOM.
- Draw links first in authored order, then panel backgrounds in authored order. For each shape, effective alpha is `(style.opacity ?? 1) * authoredElementOpacity`. Use `style.linkStroke ?? "#92A4BB"` and `style.panelFill ?? "#26344A"`, matching the T24-C renderer default.
- Validate **all** frame/presentation/style/opacity-map inputs before painting anything. Reject nonfinite/out-of-range alpha, unmatched/extra/duplicate/missing node or link opacity IDs, malformed/absent shape/viewport and invalid styles with `RangeError`; do not silently blend or reorder. No context mutation on preflight rejection.
- Restore all touched context styles (`globalAlpha`, `strokeStyle`, `fillStyle`) after rendering, including exceptions. Do not call `fetch`, alter animation data, or generate extra particles. Respect semantic source order; do not paint text on Canvas.
- Reuse the T24 presentation renderer's validation contract, ideally by exposing a safe validation utility; do not duplicate more than needed. Preserve old `renderInfographicPresentation` callers and tests.

Existing `components/InfographicOverlay.tsx` receives **optional** props `nodeOpacities?: readonly InfographicChoreographyOpacity[]` and `focusStrength?: number`. Compatibility constraints:
- Absent props -> exactly existing R2 markup/behavior. With props, per-ID CSS opacity on each visible semantic element; do not override its authored geometry, text, role, source order or semantic link list. Focus emphasis is visually distinguishable without flashing; preserve the existing `data-guide-focus` semantics.
- Reject invalid/mismatched opacity arrays or focusStrength via `RangeError` before building markup. Don't render hidden extra nodes. CSS opacity does not replace the readable narration/relationships for assistive tech.
- Reduced motion is decided by R3-A's caller, never by a global browser read in this rendering module. Do not use CSS keyframes or ad-hoc transitions in B1: the pure sampler gives a complete, deterministic visual frame.

## R3-B2 interaction design (implementation later)

- Guide enters in **manual mode** by default as in R2, showing all currently active step content immediately.
- Dedicated opt-in "Animate explanation" starts guide playback with guideTimeMs=0; it is distinct from the existing "Play infographic animation" that controls T17 particles.
- Use one animation frame loop owned by InfographicLivePreview to advance whichever clocks are playing. The two clocks are independent; guide time does not drive DOT object geometry, and DOT time does not drive guide step selection.
- Manual First/Previous/Next/Last remain available and must show a complete step instantly when animation is not active, rather than leaving its first-frame new content invisible. A manual step action during animated mode should pause guide playback and show that selected step fully, without changing DOT time. Preserve keyboard focus and semantic reading order.
- Guide Pause holds guide clock; Guide Restart seeks guide clock to 0; Guide Seek clamps to inclusive end and stops guided playback. Last frame at the exact total duration retains final content. Buttons must have explicit accessible names and disabled states.
- On source changes/AI preview, import, edit, layout repair, browser mode exit or unmount, cancel running guide playback safely. Never persist guide clock in the infographic JSON or editor history. An invalid rejected import/proposal must not destroy the current guide.
- Reduced motion skips fade automatically but preserves guide step content; users may also pause/seek manually. Avoid auto-generated narration, strobing, pulsing, hidden approval actions, or paid API calls.
- Leave student Home/Explore shell and connected library for later milestones, aligned with `docs/dot-ai-student-ui-product-target-v1.md`.

## R3-B1 RED tests

- Canvas renderer respects per-node and per-link opacities and order; retained content stays fully visible, newly introduced content has eased alpha.
- Confirm matching connector geometry from same supplied T17 pose; no particles drawn or modified.
- Preflight reject invalid/missing/duplicate IDs and out-of-range opacity before any draw; verify context alpha/style state restoration and deterministic repeatability.
- DOM overlay uses per-node opacity without changing semantic ordering, text, link metadata or number of canvases; default R2 markup remains unaffected.
- No external fetch or provider call.

First commit is **RED**: typed Canvas placeholder, additive optional overlay props, tests. After local RED verification implement GREEN, then full suite/lint/tsc/build and browser review. No branch merge or changes to `main`/`development` without explicit approval.


## October 15, 2026 — R3-B1 RED checkpoint

The initial RED branch now contains:
- the typed but deliberately unimplemented `renderInfographicGuideChoreography` Canvas adapter in `lib/infographicGuideChoreographyCanvas.ts`;
- additional **optional, typed-only** `nodeOpacities` and `focusStrength` props in `components/InfographicOverlay.tsx`, preserving all R2 markup until GREEN;
- **12 Canvas adapter** and **11 accessible DOM overlay** contract tests, 23 new tests total.

Expected RED failures arise from the Canvas adapter placeholder and missing overlay opacity presentation, not from the existing R3-A sampler. RED has **not yet been run locally**, so do not claim a pass or a particular failure count. The previous verified GREEN checkpoint remains **1,181 tests in 96 files**. New full-suite projected count when GREEN is **1,204 tests in 98 files**, subject to actual test discovery and results.

Run just the two new RED test files:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicGuideChoreographyCanvas.test.ts tests/t24InfographicGuideChoreographyOverlay.test.ts
```

After RED verification, implement the per-shape Canvas adapter and per-node HTML opacity in B1 GREEN, then run the complete suite, lint, TypeScript, production build and `git status`. Do not start B2 guide-clock UI changes before the B1 gate passes.


## October 15, 2026 — RED observed, GREEN source committed

**User-verified RED results:** 23 focused tests ran; **20 expected failures and 3 passing compatibility tests**. Canvas adapter's 12 tests failed because it deliberately threw its RED placeholder error. HTML overlay had 8 expected failures because opacity/focus-strength validation and rendering were not wired; 3 tests on semantic order, R2 fallback and absence of network calls passed. Vite native config-loader warning was nonblocking.

**R3-B1 implementation now committed, not yet locally verified:**
- Existing T24-C presentation/style preflight validators are exported for shared use; their logic and historical render behavior are unchanged.
- New strict, pure shared validator for visible semantic ID/opacity pairs (complete, unique, finite and in [0,1]), and finite focus strength in [0,1].
- Canvas adapter paints authored links then panels with individual R3-A alpha values and optional global style multiplier. It validates all inputs before drawing; it restores Canvas globalAlpha/strokeStyle/fillStyle even if drawing throws.
- Existing HTML overlay adds per-visible-node CSS opacity, optional focus-strength attribute and bounded, nonflashing outline, without changing old R2 render output when new props are absent.
- Browser guide session, DOT particle movement and playback, scene storage and AI workflow are untouched. R3-B2 guide playback is **not yet implemented**.

**GREEN verification on the local development machine:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicGuideChoreographyCanvas.test.ts tests/t24InfographicGuideChoreographyOverlay.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Target if all source changes behave as intended: **23/23 focused tests**, **1,204/1,204 full suite across 98 files**. These are projected numbers, **not observed passing results**. Hold R3-B2 RED work until local GREEN gate.


## October 15, 2026 — R3-B1 final verification

User pulled the GREEN feature commit and confirmed **23/23** R3-B1 render tests passing, **1,204/1,204** full Vitest tests across **98 files**, `npm run lint` and `npx tsc --noEmit` clean, successful Next.js 16.3.5 production build, and a clean synchronized `feature/t24-infographic-scene-spec` working tree. Vite's native loader warning did not block any command. R3-B1 is complete. R3-B2 begins from this verified baseline; no animated guide browser UI was introduced by R3-B1.
