# E4-B3C-AJ — Adaptive Dot Density & Performance (Offline Pilot)

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-aj-dot-density-performance`
**Parent/frozen baseline:** AI Windows functional acceptance and Rocket-hull Deep Inspect review, commit `da0b22717335570acc8c4430870e3d6cacfcb0b1`.
**Status:** Post-fix Windows automated verification PASSED on October 25, 2026: 27/27 AJ tests, 203/203 test files, 3,368 passing and 2 skipped; TypeScript/lint/build green, `/aj-preview` built as static route and Git clean. **Desktop/Mobile preset screenshot acceptance PASSED; hands-on keyboard, reduced-motion, other fixtures and measured performance QA remain pending.** Prior accepted DOT code and Gemini transport remain frozen.

## Goal

Following user approval of the AJ milestone, improve semantic DOT illustrations without treating more points as automatically better. AJ explores three related constraints: more resolution at meaningful contours/corners, fewer rendered points on constrained devices, and reduced visible jumping when switching Skeleton → Stroke → Illustration. It also addresses the distracting rectangular selection outline observed in AI's Rocket Deep Inspect screenshot.

**Design invariant:** *At a glance, a clean educational object. On inspection, visibly built from dots.* Existing semantic object part IDs, paths, scientific explanations and camera coordinates remain intact.

## Changes — new files plus one roadmap update only

1. `lib/optimizedDotDensity.ts` — pure AJ geometry compiler. Validates original AH recipes, starts with **independent paths from the accepted Dot Illustration**, builds one deterministic high-resolution master point lattice per authored path, uses weighted arc length for a denser distribution around sharp turns, pins structural corners and open path endpoints, and produces nested subsets for three teaching fidelity tiers. No connecting strokes are drawn between unrelated contours.
2. `components/AjDotPerformanceLab.tsx` — new read-only UI for four AH fixtures (Rocket, Ringed planet, Flower, Neural network), interactive part inspector and original AI camera state. Supports explicit Desktop/Balanced/Mobile preset buttons plus `Auto viewport` using responsive browser media queries, actual dot-count/budget display, native fallback buttons and keyboard-operable SVG selection.
3. `app/aj-preview/page.tsx` — isolated static Next.js route for visual QA.
4. `app/aj-preview/aj-preview.css` — scoped camera transitions, two-layer density fade, visible keyboard focus and reduced-motion behavior.
5. `tests/e4b3cAJDotDensityPerformance.test.ts` — **27** focused offline tests of geometry/anchor invariants, nested sample coordinates, device caps, four-object semantics, accessibility source contracts, no network and untouched legacy sources.
6. `docs/e4b3c-aj-dot-density-performance.md` — this validation runbook.
7. `docs/dot-adaptive-visual-fidelity-roadmap-v1.md` — milestone implementation status updated without changing prior roadmap decisions.

All previously accepted AF, AG, AH, AI source and tests remain frozen; `/explore`, `/infographic` and Gemini/native transport are not touched.

## How AJ improves rendering

**Topology-aware curvature density:** each independently authored AH `AhCompiledPath` is resampled into a canonical high-detail point lattice. Arc-length sampling is weighted upward near greater changes in tangent direction; sharp authored polyline corners are explicitly pinned. These points are NOT connected to neighboring paths. This is a geometry-level curvature heuristic, not a continuously optimized graphics rasterizer or scientific simulation.

**Stable DOT coordinates:** The same master path underlies all three fidelity modes. Skeleton uses every fourth relevant master sample, Stroke every second, and Illustration the full permitted set. A device-profile stride multiplies those values; named structural anchors are always retained. Thus shared dots do not shift position just because the learner enters a more detailed mode. Illustration adds subtle area-fill dots from AH's existing fill representation; authored semantic topology does not change.

| Preset | Maximum active DOT points / scene | Intended use |
| --- | ---: | --- |
| Desktop | **3,600** | Richer illustration on a large viewport |
| Balanced | **2,000** | Moderate-cost rendering on everyday laptops |
| Mobile | **1,100** | Reduced point load and a compact layout |

These are deliberately conservative, deterministic **quality budgets, not measured FPS or memory guarantees**. Auto viewport picks Mobile at 620px or narrower, Desktop at 1150px or wider, and Balanced between them. Viewport is a practical proxy rather than hardware detection. Preset override is available for direct before/after comparison. Additional global stride coarsening can enforce the chosen scene ceiling without destroying pinned part corners.

**Reduced DOM pressure:** Unlike AI's persistent three-layer SVG, AJ mounts only the visible fidelity layer and at most one departing layer during a roughly 460ms transition. The number of *active* DOT elements is bounded by the scene cap; transient overlap may briefly display up to two active-density point sets. The cache uses React memoization for the validated master source and selected preset. No real device FPS is measured in this milestone.

**Contour-aware selection:** The previous selected hull's large rectangular stroke is removed from its normal visual state. Selection now highlights only authored contour paths with a gentle glow/stroke; large hit rectangles remain *transparent* for pointer access. Keyboard focus still uses a visible SVG focus outline for accessibility. Other parts dim to 46% rather than the previous 22% opacity, preserving more conceptual context. For structure-only targets like neural connections, no fictional contour is generated.

**Reduced-motion behavior:** CSS disables both camera motion and fidelity fade when `prefers-reduced-motion` is on, hiding the departing layer. Readable static geometry, stage controls and semantic inspector remain.

## Scope limitations and known tradeoffs

- Current AH fixtures cover four hand-curated objects; AJ is not generalized to all production DOT scenes or user-generated recipes. No AI generation.
- Progressive nesting is **per preset and per authored path**; profile switches can change the canonical subset on-screen because more or fewer samples are displayed. This is a controlled LOD change, not an exact dot morph.
- The selected part camera remains the accepted AI model, based on AH's high-detail geometry. AJ only changes point presentation, not camera bounds or world transforms.
- Actual visual appeal, reduced-motion behavior, keyboard usability and mobile layout must be inspected in-browser. Tests cannot prove perceived smoothness or frame rate.
- The selected contour focus remains illustrative; complex overlapping parts may need finer hit-region handling before product integration.

## Windows PowerShell verification — no Gemini access

Stop the previous dev server (`Ctrl+C`) and from the AI feature branch run:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-aj-dot-density-performance
git status
npx vitest run tests/e4b3cAJDotDensityPerformance.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected but not yet observed:** **27/27** AJ tests, whole suite **3,368 passed + 2 skipped** across **203** passing test files, TypeScript/lint/build green, Git clean, and static Next.js route `○ /aj-preview`. The user's actual test output takes precedence; fix only new AJ files if an issue is found.

Then start the isolated loopback-only local preview:

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

Open **http://127.0.0.1:3000/aj-preview** at 100% browser zoom.

### Suggested browser QA

1. **Rocket hull:** choose hull and Deep Inspect. Verify the dotted hull is clear, correctly centered, with a **contour-following** highlight and no persistent bright rectangular focus box. Tab focus may show a temporary outline as an accessibility cue.
2. **Density levels:** Return Overview → Object Focus → Deep Inspect. Observe that shared points stay in place and new detail appears instead of all points sliding to random positions. Camera should still move smoothly.
3. **Device profiles:** Switch Desktop → Balanced → Mobile while inspecting the same object; compare visibly reduced point counts and maintain recognizable outline. Select **Auto viewport** and resize browser or use Chrome Device Toolbar at 390px. Inspector must stack, buttons wrap, and no horizontal overflow.
4. **Different graph:** Try neural network Hidden layer and Weighted connections. Ensure it remains understandable even with fewer dots; graph lines still originate from independent authored paths. Check Ringed planet and Flower for clipping or loss of contours.
5. **Keyboard:** Tab through native object buttons and SVG hit controls, use Enter/Space to select a part, verify visible focus indicators, Deep Inspect and return to Overview.
6. **Reduced motion:** Enable the OS/browser preference. Camera changes and DOT-level transitions should be immediate, without losing meaning. The departing layer should disappear.
7. **Performance (optional):** In Chrome DevTools Performance, record a few selected transitions, noting dropped frames, script time and memory on your own device; do not confuse cap compliance with an established FPS benchmark.

Share the Windows output and two screenshots at 100% zoom: Rocket hull in Deep Inspect on **Desktop** and **Mobile** preset, ideally with the dot-count badges visible. Report whether the contour highlight and dot transitions look clearer than AI.

## After acceptance

Following functional, visual and accessibility QA, AJ can be frozen as a reusable optimizer prototype. The next steps involve Infographic fidelity consistency and a **separately approved integration plan** into DOT's real student-facing Explore workspace. Preserve automatic scene mutation and credential restrictions. The previous one-time Google request consent was consumed: **no further Gemini requests or credential reads are authorized by AJ**.


## First Windows run and minimal corrective patch — October 25, 2026

User-provided PowerShell log from `feature/e4b3c-aj-dot-density-performance` reported:

- Focused **26/27** AJ tests passing. One test failed: `server-renders bounded DOT objects with real SVG circles` at test line 304, which asserted `expect(html).toContain("Dot")` although the actual rendered page uses the abbreviation `DOT` and lower-case `dots`. Output confirmed real `<svg>`, `<circle>`, semantic scene accessibility label, and stable overview data.
- Full regression: **202 files passed, 1 file failed**; **3,367 passed, 1 failed, 2 skipped**. All previous test suites passed.
- `npx tsc --noEmit` **passed**.
- `npm run lint` produced **0 errors and 1 warning** for the unused `MODES` constant in `components/AjDotPerformanceLab.tsx`.
- `npm run build` **passed** on Next.js 16.3.5, including the prerendered `/aj-preview` route. Git tree clean.
- Existing future Vite native config-loader warning was nonfatal; unrelated to the AJ failure.

Corrective patches on AJ branch only:

1. Test assertion updated to the **actual, semantically useful** SVG accessibility label: `aria-label="Curvature-aware DOT scene: Rocket"`. Renderer rendering semantics untouched.
2. Removed unused `MODES` constant from AJ preview component. There is no functional behavior change.

**Current disposition:** This is a **provisional source fix**, not yet a verification pass. Rerun the single test, lint, full suite and build before accepting AJ. Do not claim 27/27 or 3,368 passing until observed on Windows. AH/AI and provider/native transport code remain unchanged.


## Post-fix Windows verification acceptance — October 25, 2026

After the AJ-only corrective patch, the user provided a fresh PowerShell log showing the full Windows verification succeeded:

| Check | Observed user log |
| --- | --- |
| Branch and fast-forward | `feature/e4b3c-aj-dot-density-performance` pulled `6d9fc55..3e55fcc`; clean worktree after verification |
| Targeted AJ Vitest | **27 / 27 passed**, 1 file passed |
| Whole project Vitest | **203 / 203 files passed; 3,368 passed, 2 skipped** (3,370 total) |
| TypeScript | `npx tsc --noEmit` returned successfully |
| ESLint | `npm run lint` returned with **no errors and no warnings** |
| Production build | Next.js **16.3.5**, compilation, TypeScript, prerendering **15/15 static pages** and finalization succeeded; route list contains `○ /aj-preview` |
| Git | Tracking origin, **nothing to commit, working tree clean** |

The original case-sensitive assertion mismatch and unused constant warning are resolved. An unrelated advisory notice concerning Vitest/Vite future `configLoader: 'native'` compatibility continues to appear but does not affect these results.

**Acceptance decision:** AJ's offline *automated functional baseline* is **PASSED and frozen**. Do **not** infer real browser visual quality, frame-rate improvement or mobile hardware performance from the tests. The full AJ release/design acceptance is still pending explicit user review of the local `http://127.0.0.1:3000/aj-preview` page, with a Desktop versus Mobile Deep Inspect comparison and a check that highlighted contours remain readable.

**Remaining QA:** deep-inspect Rocket hull for Desktop and Mobile budgets; comparison of dot count/readability; interactive modes and transition quality; Flower/Ringed planet/Neural network checks; accessibility, reduced-motion and measured performance on real hardware. No further source changes or Gemini requests have been made for this acceptance documentation.


## Desktop and Mobile screenshot acceptance — October 25, 2026

The user shared two new screenshots from the **correct `/aj-preview`** (after noticing an earlier mistaken screenshot of `/ai-preview`) and confirmed **'yes looks good.'** Both show Rocket hull selected in Deep Inspect and retain **1.58×** camera zoom.

| Screenshot | Displayed DOT count | Budget | Observation |
| --- | ---: | ---: | --- |
| Desktop profile | **1,191** | **3,600** | Rocket body/window/fins remain recognizable; the focus emphasis follows the outline rather than a distracting tall selection rectangle |
| Mobile profile, narrow Chrome window | **316** | **1,100** | Rocket silhouette remains recognizable despite fewer points, the three stage buttons fit, named part controls wrap, and the inspector stacks below the canvas |

**Visual disposition:** Accept the **Rocket Deep Inspect Desktop/Mobile visual comparison** and freeze the AJ experimental renderer as the reviewed baseline. The reduction from 1,191 to 316 points is observable; it is **not** a benchmark proving higher FPS, shorter load times, memory savings or performance across devices. Narrow browser viewport is a responsive smoke check, not a real-phone hardware evaluation.

**Outstanding release QA:** keyboard navigation/focus with all controls, reduced-motion preference, other AH fixtures and pixel-density scenarios, intersection/occlusion edge cases, actual older-hardware performance, and application integration. The clean TypeScript/lint/build and 3,368-test regression results remain the accepted automated baseline. No changes to the AJ source code were made for this documentation-only sign-off.
