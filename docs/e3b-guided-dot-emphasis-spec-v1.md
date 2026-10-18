# DOT AI — E3-B Guided DOT Emphasis Specification v1

**Status: E3-B 100% USER-ACCEPTED (2026-10-18).** Full automated GREEN and 8/8 browser checks passed by user report.

## 1. Agreed Explore-first roadmap and accepted baseline

Retain the user's explicit sequence **E0 audit → E1 foundations → E2 engine capabilities → E3 interactions → E4 real AI API → E5 minimal Explore UI → E6 final validation**. E3-A Guided Object Inspection is now **100% accepted** after local **1,965/1,965 tests in 135 files**, 155/155 focused tests, clean lint/TypeScript/build/Git and **user-confirmed 8/8 browser checks**.

Existing DOT primitives are rendered in `SolarSystemCanvas.tsx` by exactly **one** `createAnimationLoop` and `renderMultiObjectScene`. `lib/multiObjectRenderer.ts` already accepts per-object color styling, and the canvas already owns camera and particle transitions. Preserve the accepted geometry, live semantic scene, E2 camera, E3-A explicit object inspection and B3/B4 Apply/Undo behavior.

**E3-B is a deliberately bounded first *visible DOT animation* slice:** a student-clicked, temporary **two-pulse cyan color emphasis of only the live DOT dots belonging to the current guided Battery, Switch or Bulb**. It helps a learner connect the lesson text with the correct collection of actual particles, without pretending current flows through a real circuit. It is **color emphasis, not DOT movement or a physical/simulation effect**. Explicit particle movement demonstrations and inside-object experiences remain future E3 slices with their own RED/GREEN/QA gates.

## 2. Student interaction and behavior

- Only the existing four-step circuit guide supports the new button **Highlight this component** on its three object-specific steps. Overview and Sun/Earth have no button.
- Clicking it first validates the actual live DOT scene and authored guide step via the **accepted E3-A `createExploreGuidedInspectionIntent`**. It issues a bounded, revision-numbered, explicitly requested **emphasis command**; it **does not select the object**, alter the guide step, request a camera focus, create geometry, edit particles or issue B3/B4 commands.
- The optional `dotEmphasisCommand` is passed into the existing `SolarSystemCanvas` (not another canvas or renderer). Its handler validates that the cue's lesson and target object still match the mounted, current semantic DOT scene before starting. It **does not trust stale React/guide state**.
- The accepted **existing canvas animation loop** samples the emphasis once per frame, passing a per-object color override into existing `renderMultiObjectScene`. Default colors of every other object are preserved. **No additional RAF loop**, repeated timers, changes to `createAnimationLoop`, `lib/multiObjectRenderer.ts`, dot engine, canvas scene data, geometry/positions/targets/IDs/dot counts, or new storage.
- Two visibly distinct color pulses appear over exactly **960ms**, then dots return to their original renderer color. A repeat click retargets/restarts the cue cleanly (latest revision wins), with no stack of effects. A lesson/topic switch cancels by keyed canvas remount. Drag/edit/new approved geometry, canvas unmount and resize invalidate stale emissions; manual camera movement is independently allowed and cannot be commandeered by pulse logic.
- `prefers-reduced-motion: reduce` causes **no flashing pulses**; the action may show a polite text explanation instead. If the preference becomes active while pulsing, the effect stops at the next frame. A clear status says this is **a visual teaching highlight, not electrical current or a physical simulation**.
- Keep **E3-A Inspect this component** separate and operational. Next/Back/Restart do not initiate a pulse or selection. No paid API request, auto-tour, Sun/Earth behavior change, persistence, package change, merge or deployment.

## 3. Pure authored cue + sampling contract for RED

Add `lib/exploreDotEmphasis.ts`, separate from accepted `ExploreLessonV1`, with:

```ts
export interface ExploreDotEmphasisCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly durationMs: 960;
  readonly cycles: 2;
}
export interface ExploreDotEmphasisSample {
  readonly objectId: string;
  readonly color: string | null;
  readonly complete: boolean;
}
export function createExploreDotEmphasisCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotEmphasisCueV1 | null;
export function sampleExploreDotEmphasis(
  cue: ExploreDotEmphasisCueV1,
  startTimeMs: number,
  nowMs: number,
  reducedMotion?: boolean
): ExploreDotEmphasisSample;
```

- The cue creator **delegates to E3-A's trusted live inspection intent**. It must validate all inputs, including overview, and return `null` for overview. It returns a detached *exactly five-field* cue with authored IDs and fixed, immutable bounds (960ms, 2 cycles), without duplicating teaching copy, dot lists or geometry.
- The sampler validates exact keys and bounds of *all untrusted cue fields*, safe identifiers, finite non-negative timestamps, and the boolean reduced-motion argument. Malformed or forged cues must throw `RangeError`.
- Sampling is **pure and deterministic**; no browser clock, React, DOM, fetch, RAF, mutable global, DOT mutation, or actual scene state. For the intended 960ms cycle at start `t=0`, quarter `240`, half `480`, three-quarters `720`, end `960`, colors are **null, #22D3EE, null, #22D3EE, null** respectively. `complete` is true only at or beyond end (or immediately for reduced-motion). Before start, return null/false. At any fractional time, interpolate from white `#FFFFFF` to cyan `#22D3EE` using a smooth bounded `sin²(2π * progress)` envelope (two flashes over 960ms), with rounded 8-bit RGB values in `#RRGGBB` form. A zero-intensity value is represented by `null` so original per-object styling applies unchanged. Reduced motion returns `{objectId,color:null,complete:true}`.
- End-of-pulse or invalidation reverts automatically to the existing renderer's unmodified color path. Scene object ownership, dot IDs and targets never change. Freeze inputs in tests; repeat sampling must return detached new records and not touch existing values.

## 4. Bounded GREEN implementation, **only after RED verification**

The only runtime files authorized for E3-B GREEN are `lib/exploreDotEmphasis.ts`, **small additive modifications** to `components/StudentExplore.tsx` and `components/SolarSystemCanvas.tsx`. The canvas is an accepted shared component; restrict changes to **an optional, default-null prop**, a single cue ref, an effect that validates an incoming revision, sampling inside its existing loop, and per-object color override using the accepted renderer style argument. No change to `renderMultiObjectScene` implementation, `dotTransition`, particle motion matching, physics, scene schema, persisted state, camera scheduling or Studio defaults.

Use an explicit `revision` on each requested cue, monotonically advancing from the student session; React `setState` alone never produces a re-triggered pulse without a click. Canvas revalidates at actual handling time using its own live scene and mounted authored lesson. Use `window.matchMedia` guard and safe cleanup. When a cue conflicts with active drag/approved edit, prefer cancelling the **decorative cue**, never interrupting or stealing ownership from B3/B4/drag/timeline/selection. Do not change the shared canvas's accepted `publishSelection` or other editor command semantics.

## 5. RED→GREEN→browser acceptance

- **RED:** On the isolated branch `feature/e3b-guided-dot-emphasis`, add this spec, a typed intentionally throwing inert `lib/exploreDotEmphasis.ts` placeholder and new tests for fixture-grounding, cue strictness, correct two-pulse samples, reduced motion, no input mutation/provider calls, and small UI/canvas wiring and no second RAF. Do not change accepted source or tests. User verifies a **failing RED result** locally; report actual passing/failing counts and import/compile errors.
- **GREEN:** Implement only this pure contract, then click-to-canvas cue propagation and render-style sampling. Preserve *all* old regressions. Full local lint/TypeScript/Vitest/build/Git checks.
- **Browser QA:** Four-step lesson untouched; button only on Battery/Switch/Bulb; exact target dots visibly pulse cyan twice then return; other dots/selection/positions/targets/inspector/Undo untouched; quick repeat; guide-step interrupt; manual drag/edit overrides safely; resize/topic switch cleanup; reduced motion prevents flashes; no console errors, no second canvas, frozen `/`, `/infographic`, `/studio` unchanged. Only claim full acceptance upon explicit user browser check confirmation.

**Accepted full test baseline before E3-B: 1,965 tests in 135 files.** New tests count and future all-GREEN target must be recorded when staged and labeled *projected*, never reported passed before actual local execution.

### Hard exclusions

No simulated electrical current, charge transfer, voltage, resistance, bulb illumination, electrical switching physics, autonomous teaching, automatic inspection, geometry change, new live edit, DOT particle motion, production deployment, merge, paid API, or frozen mode changes. **This is an educational highlight of existing DOT dots, not yet a full movement-based object animation.**

## October 18, 2026 — E3-B RED checkpoint prepared

The accepted E3-A code, accepted dot engine, renderer and all existing tests remain unchanged on the isolated `feature/e3b-guided-dot-emphasis` branch.

Exactly four **new** files are staged: this specification; `lib/exploreDotEmphasis.ts` with **typed but intentionally inert `RangeError` placeholders**; `tests/e3bDotEmphasisContract.test.ts` containing **32** contract and sampling tests; and `tests/e3bGuidedDotEmphasisUi.test.ts` containing **21** student/canvas source safety tests.

**Total E3-B new RED tests: 53 in 2 files.** Full all-GREEN regression *projection*: accepted 1,965 + 53 = **2,018 tests in 137 files**, **not yet run or verified**. No attempt has been made to assert a RED passed/failed count; the user must run tests to establish the actual RED checkpoint. The placeholders are not a working product or animation.

### RED PowerShell instructions (run only after checking branch)

```powershell
git fetch origin
git switch feature/e3b-guided-dot-emphasis
git pull --ff-only
git status
npx vitest run tests/e3bDotEmphasisContract.test.ts tests/e3bGuidedDotEmphasisUi.test.ts --reporter=dot *> "$env:TEMP\dot-e3b-red.log"
Select-String -Path "$env:TEMP\dot-e3b-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

An intentionally failing RED outcome is expected. Record the number of failed/passed tests **and any unexpected import or compile errors**; the latter are harness problems, not satisfactory RED evidence. **Stop before E3-B GREEN implementation** until the test result is reported. No merge, deployment, paid provider calls or frozen mode changes.

## October 18, 2026 — RED verified, bounded GREEN implementation staged

User's RED run on a clean, synchronized `feature/e3b-guided-dot-emphasis` branch verified **2 failed files, 34 failed tests, 19 passed tests, 53 total**, duration **1.04s**. Failures are expected while the pure cue/sampler are inert and UI/canvas integration absent. The summary does not show unexpected import errors, although individual failure traces were not provided.

**GREEN staged on this branch:**

1. `lib/exploreDotEmphasis.ts`: pure validated authored cue reuses the accepted E3-A real-object inspection intent, returning only five trusted fields (or null overview). Sampler validates exact cue fields, bounded fixed duration/cycles, types and finite nonnegative timestamps, returns isolated RGB color override pulses and reduced-motion no-flash behavior. No DOT object or particle mutations, provider, clock or DOM access.
2. `components/StudentExplore.tsx`: optional **Highlight this component** action on circuit object steps only; validates live scene and authored teaching step, issues a revision-numbered cue, produces clear non-physics feedback, handles reduced-motion opt-out, and cancels a decorative cue on explicit guide navigation via a small separate helper. No auto-start, selection, camera or B3/B4 mutation.
3. `components/SolarSystemCanvas.tsx`: backward-compatible optional default-null command; validates against actual mounted lesson/current canvas scene and current authored step; queues at most one cue ref; samples inside the **existing single canvas animation loop and single renderer call** via the existing per-object color style. Repeated clicks replace the cue; resize, editing and drag invalidate it; keyed session and canvas unmount clear it. No new RAF, timers, changing geometry or dot ownership.
4. No edits to DOT engine, renderer implementation, particle transition, scene schema, E1/E2/E3-A contracts/fixtures, accepted regression tests, Infographic, Studio, package dependencies or API/provider routes.

Source-level compatibility inspection confirms the same single `<SolarSystemCanvas>`, same accepted E2 camera timing signature, only one `createAnimationLoop(` and `renderMultiObjectScene(` in shared canvas source, intact E3-A Inspect and E2-C2 Focus controls, and no direct selection/camera/scene-edit commands in Highlight handler.

**All GREEN tests are still unverified** until user runs them. **Projected** complete regression is **2,018 tests across 137 files**, not yet an observed result. E3-B remains unaccepted until full automated GREEN plus separate browser QA.

### User-run GREEN verification (PowerShell)

```powershell
git switch feature/e3b-guided-dot-emphasis
git pull --ff-only
git status

npx vitest run tests/e3bDotEmphasisContract.test.ts tests/e3bGuidedDotEmphasisUi.test.ts tests/e3aGuidedInspectionIntent.test.ts tests/e3aGuidedInspectionUi.test.ts tests/e2c2ExploreTeachingSequence.test.ts tests/e2c2GuidedTeachingUi.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e3b-focused-green.log"
Select-String -Path "$env:TEMP\dot-e3b-focused-green.log" -Pattern "Test Files|Tests " | Select-Object -Last 3

npm run lint
npx tsc --noEmit
npx vitest run
npm run build
git status
```

If the focused test run fails, review its saved log before interpreting failures or running browser acceptance. The `vitest.config.ts` native-config warning from earlier milestones is non-blocking but still tracked. No merge, deployment, paid API integration or frozen-mode modification has been performed.


## October 18, 2026 — User-verified E3-B automated GREEN

User pulled the E3-B GREEN implementation to commit `83f43d1` and supplied full local PowerShell logs:

- Focused E3-B + accepted E3-A/E2 tests: **208/208 tests passed, 9/9 files**, 3.09 seconds.
- Full Vitest: **2,018/2,018 tests passed, 137/137 files**, 43.97 seconds.
- ESLint `npm run lint`: passed with no reported errors.
- TypeScript `npx tsc --noEmit`: passed with no reported errors.
- Production `npm run build`: passed on Next.js 16.3.5, compiled and generated 7/7 static pages.
- Git status: synchronized with origin, clean working tree.
- Existing Vite native-config-loader warning (ESM syntax in CJS-loaded `vitest.config.ts`) is non-blocking.

These are **user-run automated results** and **not yet browser acceptance**. Added `docs/e3b-browser-qa.md` with eight manual checks covering real DOT color pulses, cancellation, selection/camera independence, B3/B4 safety, reduced motion, topic isolation, accessibility and frozen-mode regression. Only documentation files were changed after verified build; no executable code/tests were changed.

**E3-B remains browser-acceptance pending.** Do not call 100% accepted until user explicitly reports all 8 browser checks passed; no merge, deployment or paid API integration has been performed.

## October 18, 2026 — E3-B final acceptance

User explicitly confirmed **browser QA checks 1–8 passed** after local **208/208 focused**, **2,018/2,018 full across 137 files**, lint/TypeScript/production build and clean Git. This closes **E3-B Guided DOT Emphasis at 100% acceptance**. Preserve this behavior and existing DOT particle engine, camera, E1/E2/E3-A, Apply/Undo, and frozen Infographic/Studio during subsequent isolated E3 development; no merge/deployment/provider spending authorized.
