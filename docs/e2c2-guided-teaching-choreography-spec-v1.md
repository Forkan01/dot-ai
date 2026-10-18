# DOT AI — E2-C2 Guided Teaching Choreography Specification v1

**Status: E2-C2 100% USER-ACCEPTED (2026-10-18).** Focused/full GREEN, lint, TypeScript, build, Git and all 8 browser checks passed by user report.  
**Prerequisite fulfilled:** User provided post-first-RAF-timestamp local verification: lint clean, TypeScript passed, 1,869/1,869 tests across 131/131 files, production build passed, Git clean; browser checks 1–8 were previously reported passed. **E2-C1 is 100% user-accepted.**

## 1. Scope and product behavior

Turn the **existing authored circuit lesson** into a clear, manually navigated, four-step visual explanation. A student explicitly clicks **Next**, **Back** or **Restart**. Each accepted step displays explanatory text grounded in the existing E1-A `ExploreLessonV1.teaching` records and moves the **existing** camera through the E2-A/B/C1 viewpoint system. No autoplay, timer-driven lesson advance, forced selection, simulated current, electricity physics, 3D or new DOT particle motion.

The authored sequence initially covers:
1. **Circuit overview** — camera: `circuit-overview`; explain this is a conceptual DOT illustration, not a functioning simulation.
2. **Battery** — camera: `circuit-overview`; use authored Battery role/explanation/question.
3. **Switch** — camera: `switch-focus`; use authored Switch role/explanation/question, showing the existing DOT line only.
4. **Bulb** — camera: `circuit-overview`; use authored Bulb role/explanation/question.

Switch focus continues to use a 2× zoom on the **current live location** of the existing Switch. No new Battery/Bulb camera viewpoints are required in E2-C2. Preserve all existing viewpoint buttons.

## 2. Compatibility and ownership

- The accepted `ExploreLessonV1` contract uses strict exact-key validation. **Do not add fields** to that contract or mutate E1 fixtures. Author E2-C2 as a separate optional, versioned sequence document.
- `lib/exploreTeachingSequence.ts`: pure parsing, validation, step-preview and text selection only. No React, DOM, clock, RAF, filesystem, persistence, network or model provider.
- `lib/exploreTeachingSequenceFixtures.ts`: the single offline circuit sequence; unrelated Sun & Earth receives no teaching-sequence UI.
- `components/StudentExplore.tsx`: a small optional student-facing guide using existing `navigateToViewpoint` and camera cancellation. Keep one `SolarSystemCanvas`, accepted scene identity and existing viewport.
- Camera owns only `viewport` and camera feedback. Teaching guide owns only the `stepIndex` and teaching feedback. Object selection, scene geometry, E1 relationships, B3 proposal/Apply and B4 Undo remain independent.
- No changes to `SolarSystemCanvas.tsx`, dot engine, viewport math, E2-C1 interpolation module, Infographic, Studio, package dependencies, API/provider settings, routing or persistence.

## 3. Pure authored sequence contract (proposal for RED)

```ts
export interface ExploreTeachingStepV1 {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly viewpointId: string;
  readonly objectId: string | null;
}
export interface ExploreTeachingSequenceV1 {
  readonly format: "dot-explore-teaching-sequence";
  readonly version: 1;
  readonly lessonId: string;
  readonly steps: readonly ExploreTeachingStepV1[];
}
export interface ExploreTeachingStepPreview {
  readonly stepIndex: number;
  readonly stepCount: number;
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly viewpointId: string;
  readonly objectId: string | null;
  readonly role: string | null;
  readonly explanation: string | null;
  readonly question: string | null;
  readonly camera: StudentCanvasViewport;
}
export function createExploreTeachingSequence(
  value: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1
): ExploreTeachingSequenceV1;
export function createExploreTeachingStepPreview(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreTeachingStepPreview;
```

Validate **exact keys** at both levels; `format/version/lessonId` matches the selected validated lesson and viewpoint set. Require 2–8 ordered steps, unique safe IDs, bounded nonblank plain-text titles (≤120) and summaries (≤300), no markup or control characters, no unknown viewpoint IDs, no unknown `objectId`, no invalid/detached scene data. First step must reference the identity overview camera and have `objectId:null`. For subsequent steps, `objectId` refers to a real lesson teaching record; its role, explanation and question are read from that validated record—not duplicated in the sequence. Overview returns null for those three fields. Viewpoint reuse is explicitly allowed. Reject malformed step index, nonfinite/invalid viewport dimensions and stale live object identity. Return detached copies with no input mutation.

The preview's camera MUST be computed through the accepted `createExploreViewpointPreview` using current `liveObjects`. It must not schedule RAF, update React state, select an object or apply an edit. The viewport is strictly a 2D view transform over the single existing renderer.

## 4. Learner UI behavior

- Circuit-only guide panel/section: **Step 1 of 4**, title, short summary; for object steps show authored role, explanation and reflection question; accessible **Back**, **Next**, **Restart** controls. Back disabled on first step; Next disabled on last step; no fake step advancement past ends.
- A step is entered only via an **explicit user button click**. Validate the next step and its live camera destination before committing `stepIndex`. Reuse the E2-C1 camera navigation path; do not create a second RAF animation/scheduling loop.
- Repeated step clicks retarget from the latest displayed camera. `prefers-reduced-motion: reduce` must still snap. If the camera transition is interrupted by pan/zoom/reset/resize or a direct viewpoint click, do **not** automatically move it back; keep the current text step valid and provide a clear way to reframe it (e.g. **Focus this step**).
- Do not automatically change object selection when displaying a step; object-specific teaching text may be displayed alongside a different manually selected object without mislabeling that selection. Visually separate `Guided lesson` from `Object inspector`.
- On switched lesson/topic, the keyed Explore session discards step state and camera callbacks. On disabled/stale/unloaded scene, step controls are disabled or no-op with accessible feedback; the previous valid step and scene remain unchanged.
- Preserve existing live `aria-live="polite"` camera status and add a non-spammy teaching status/progress. Maintain keyboard operation, readable narrow-screen layout, and no hover-only essential controls. Avoid adding global controls or intrusive overlays.

## 5. Testing and verification (separate RED→GREEN→acceptance)

**Prerequisite gate SATISFIED:** After first-RAF fix, user supplied `npm run lint` (pass), `npx tsc --noEmit` (pass), full `npx vitest run` (**1,869/1,869** in **131/131 files**), `npm run build` (pass), `git status` (clean), plus earlier browser checks 1–8 (pass).

**RED stage only after prerequisite:** Add inert typed pure placeholder `lib/exploreTeachingSequence.ts`, authored fixture `lib/exploreTeachingSequenceFixtures.ts` and tests under `tests/e2c2*.test.ts` on this branch. Leave all accepted files untouched at RED. Record actual failing/passing tests before GREEN. Test strict schema/ids/references/text bounds, detachment, stale live scene and viewport safety, camera preview equivalence, current edited Switch location, and absence of scene/selection/Undo/provider side effects. Add UI integration expectation tests (guide controls, explicit activation, no duplicate RAF/canvas, reduced motion, cancellation and accessible status).

**GREEN:** Implement pure validation/step preview, then bounded guide UI integration, preserving all previously accepted tests. If any accepted source-inspection test must change, document the exact obsolete assertion and its replacement; no generalized weakening of tests.

**Full verification:** Focused E2-C2 + E2-C1 + E2-B tests, all Vitest tests, `npm run lint`, `npx tsc --noEmit`, `npm run build`, clean Git. No extrapolated counts reported as actual.

**Browser acceptance:** Check overview→Battery→Switch→Bulb guided text and camera; Back/Next/Restart/Focus this step; high-speed retargeting; reduced motion; pan/zoom/reset/manual viewpoint interrupts; edited live Switch; preserved selection, E1 relationships, B3/B4 receipts; topic switch reset; narrow-screen/keyboard; and frozen Home, Infographic and Studio. **E2-C2 100% only after user confirms browser acceptance.**

## 6. Explicit exclusions and handoff

No merge, deployment, API expense, new scene semantics, inner-object view, circuit physics, autonomous camera tours, AI model-generated lessons, animations of electrical current, modifications to frozen modes or DOT particle engine. E2-C2 creates only a safe authored, **student-invoked teaching layer on top of the existing view-only camera**.

**Next action:** User pulls the staged GREEN implementation, reruns focused E2-C2 plus E2-C1/E2-B regressions, lint, TypeScript, full Vitest, build and Git status. Browser acceptance follows a fully green automated gate.

## October 18, 2026 — E2-C2 RED staged, local test run pending

The accepted E2-C1 branch passed all post-repair gates as recorded above. A separate `feature/e2c2-guided-teaching-choreography` branch contains only these **new E2-C2 files** in addition to this spec:

- `lib/exploreTeachingSequence.ts`: typed pure-contract API with **intentionally inert, throwing RED-only implementations**; must not be mistaken for completed feature code.
- `lib/exploreTeachingSequenceFixtures.ts`: four-step offline authored circuit sequence (overview → battery → switch → bulb), reusing existing Overview/Switch E2 viewpoints and E1 authored object teaching metadata. No new camera target or physics.
- `tests/e2c2ExploreTeachingSequence.test.ts`: **33 new** validation/fixture/preview contract tests.
- `tests/e2c2GuidedTeachingUi.test.ts`: **20 new** explicit learner UI integration and safety tests.

**Total 53 newly authored RED tests across 2 new test files**. Baseline is 1,869/131; if all new tests are implemented later, projected full suite would be **1,922 tests across 133 files**, not a verified GREEN result. RED currently has no recorded local execution; do not claim exact passed/failed counts. Accepted source files, existing tests, canvas renderer, E2-C1 camera interpolation, Infographic and Studio were left untouched.

### User-run RED checkpoint (PowerShell)

```powershell
git fetch origin
git switch --track origin/feature/e2c2-guided-teaching-choreography
npx vitest run tests/e2c2ExploreTeachingSequence.test.ts tests/e2c2GuidedTeachingUi.test.ts --reporter=dot *> "$env:TEMP\dot-e2c2-red.log"
Select-String -Path "$env:TEMP\dot-e2c2-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

A nonzero RED exit code is intentional, because `createExploreTeachingSequence`, `createExploreTeachingStepPreview` and guided UI are not implemented. Capture unexpected compile or import errors separately; those are not valid RED evidence. **STOP after reporting the actual RED results**. No GREEN changes, deployment, merge or API billing are authorized at this checkpoint.

## October 18, 2026 — RED verified, GREEN implementation staged

**User-run RED evidence:** On a clean, synchronized `feature/e2c2-guided-teaching-choreography` branch, Vitest reported **2 failed files, 28 failed tests, 25 passed tests, 53 total** in 898ms. This is the expected RED checkpoint from typed inert stubs plus absent guide UI. No unexpected import/compile failure appeared in the supplied summary. Full failure stack traces were not supplied.

**GREEN staged now:**

1. `lib/exploreTeachingSequence.ts` implements a pure, versioned separate contract with exact-key enforcement, bounded safe IDs/text, 2–8 ordered steps, trusted E1 lesson/teaching metadata and E2 viewpoint references, detached copies, and no camera/scene edit side effects.
2. `createExploreTeachingStepPreview` validates the authored sequence and step index, invokes the accepted `createExploreViewpointPreview` on current live objects, and returns only educational copy plus a view-only camera.
3. `components/StudentExplore.tsx` adds an optional circuit-only student-activated guide (Back, Next, Restart, Focus this step) with progress text, E1 explanations, status feedback and disabled states until the live scene is ready. Only E2-C1's existing `navigateToViewpoint` schedules/cancels RAF. Teaching state does not own DOT objects, selection, approval or Undo. The original E2-B/E2-C1 handler declaration and readiness guard text are intentionally retained for accepted regression source-inspection checks.
4. No edits to `SolarSystemCanvas.tsx`, dot/particle engine, existing viewport or E2-C1 camera interpolator, E1 fixtures, Infographic, Studio, dependencies, provider configuration or accepted E1/E2 tests.

**All GREEN results are currently unverified until the user runs them locally.** Projected full Vitest count is **1,922 in 133 test files**; do not present as passed before actual output.

### GREEN focused and full verification (PowerShell)

```powershell
git switch feature/e2c2-guided-teaching-choreography
git pull --ff-only
npx vitest run tests/e2c2ExploreTeachingSequence.test.ts tests/e2c2GuidedTeachingUi.test.ts tests/e2c1ExploreCameraTransition.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e2c2-focused-green.log"
Select-String -Path "$env:TEMP\dot-e2c2-focused-green.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npx vitest run --reporter=dot *> "$env:TEMP\dot-e2c2-full-green.log"
Select-String -Path "$env:TEMP\dot-e2c2-full-green.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run build
git status
```

If focused tests fail, inspect error lines in the saved log before performing additional changes. Do not claim E2-C2 acceptance or deploy/merge until automated verification and subsequent browser QA are user-approved.

## October 18, 2026 — Full GREEN verified locally by user

After fast-forwarding feature branch `feature/e2c2-guided-teaching-choreography` to `fbfdf4d`, user supplied local PowerShell verification:

- **Focused E2-C2 + E2-C1 + E2-B:** **146/146 tests in 6/6 test files passed** in 2.57s.
- **Full project Vitest:** **1,922/1,922 tests in 133/133 test files passed** in 53.54s.
- **ESLint:** `npm run lint` passed without errors.
- **TypeScript:** `npx tsc --noEmit` passed without errors.
- **Production build:** `npm run build` passed (Next.js 16.3.5, static pages 7/7).
- **Git:** clean working tree, local branch synchronized with origin.
- **Nonblocking warning:** future Vite native config-loader warning about ESM syntax in CommonJS loaded `vitest.config.ts`; no failing test or build.

This is user-run automated proof, **not browser acceptance**. Documented browser QA in `docs/e2c2-browser-qa.md` covers 8 explicit manual checks. **E2-C2 remains pending acceptance**, and no further feature, merge, deployment or AI API expenses are authorized before user confirms browser QA. The browser QA documentation addition does not modify executable source or tests.

## October 18, 2026 — E2-C2 final acceptance

The user explicitly confirmed **"E2-C2 browser checks 1–8 passed"** after the full local automated GREEN verification (**146/146 focused; 1,922/1,922 full in 133 files; lint/TypeScript/build and clean Git**). **E2-C2 100% accepted**, completing the E2 guided-camera/teaching sequence. Preserve this accepted implementation unchanged during **E3 Explore interactions** development on a separate feature branch; keep Infographic/Studio frozen and no merge, deployment or paid AI integration.
