# DOT AI — E3-C Guided DOT Particle Motion Specification v1

**Status: E3-C 100% USER-ACCEPTED (2026-10-18): full automated GREEN and 8/8 browser checks passed by user report.**

## Context: approved Explore roadmap and accepted baseline

The user's approved Explore-first roadmap remains **E0 foundations/audit → E1 scene learning → E2 guided camera/teaching → E3 Explore interactions → E4 real AI integration → E5 minimal UI → E6 end-to-end verification**. Do not alter its phase boundaries. **E3-A Guided Object Inspection** and **E3-B Guided DOT Emphasis** are user-accepted, including E3-B full regression **2,018/2,018 tests across 137 files**, focused **208/208** and eight browser checks.

E3-A links authored steps to real live scene selection. E3-B introduces a strictly decorative two-cyan-pulse **color** emphasis using the accepted one-loop, one-renderer DOT canvas. **E3-C is the first true visible particle position demonstration**, carefully isolated from DOT's real physics/scene/editor state.

## E3-C student behavior

On the circuit lesson's Battery, Switch or Bulb teaching step, add a separate accessible **Show DOT movement** button. It is absent on Step 1 / Overview and Sun & Earth. When explicitly clicked after the live scene is ready:

- Validate the *current authored step and real live objects* using the accepted E3-A guided inspection validation; never accept a stale object or a spoofed sequence.
- Illustrate that a visual object is made of individual dots: **the target object's displayed particles expand outward, return to baseline, contract inward, return to baseline** in one bounded **1,200 ms** demonstration. Other components do not move. This demonstrates DOT geometry, **not electrical current, switch operation, circuit physics, force, charge or a real object transformation**.
- The canonical **DOT particle group arrays must never be mutated by this demonstration**: x/y, targetX/Y, IDs, radius, opacity, stable ownership, editor/Undo state, shape and semantic scene remain identical. Existing T06/T17/T18 transitions must continue normally.
- Render the demo as *view-only cloned dots*: on each draw frame, construct a shallow replacement for the one target group with detached dot records from the **current live positions**, and call the **existing** renderMultiObjectScene once with temporary view-only groups. Every other group retains its original object references; the display overlay is neither persisted nor passed to inspectors or editor callbacks. The accepted scene/particle engine remains authoritative.
- Use the **existing single SolarSystemCanvas animation loop**; do not add setTimeout, a second requestAnimationFrame chain, a new renderer, a new canvas or a scene-object mutation command.
- Repeat click restarts/replaces exactly one demonstration. Next, Back or Restart stops an earlier demonstration and never auto-starts another. Drag, property edit, B3 approved move/Undo, resize, timeline/sequence mutation and lesson/topic change **cancel** the decorative motion rather than interrupting the real edit. Manual pan/zoom is independent.
- **No flashing or moving** if prefers-reduced-motion is enabled; show accessible text feedback. If the setting changes during an active demonstration, next frame cancels movement. E3-B color highlight and E3-C position demonstration are **mutually exclusive**: explicit activation of one cancels the other, with no mixed cue state. E3-A Inspect and E2 Focus remain separate.

## Pure RED contract

Create a standalone module `lib/exploreDotMotion.ts`:

```ts
export interface ExploreDotMotionCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly durationMs: 1200;
  readonly amplitudePx: 8;
}
export interface ExploreDotMotionSample {
  readonly objectId: string;
  readonly dots: readonly Dot[] | null;
  readonly complete: boolean;
}
export function createExploreDotMotionCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotMotionCueV1 | null;
export function sampleExploreDotMotion(
  cue: ExploreDotMotionCueV1,
  object: VisualObject,
  liveDots: readonly Dot[],
  width: number,
  height: number,
  startTimeMs: number,
  nowMs: number,
  reducedMotion?: boolean
): ExploreDotMotionSample;
```

### Cue validation

- `createExploreDotMotionCue` delegates to the accepted E3-A `createExploreGuidedInspectionIntent` to validate lesson, authored sequence, E2 viewpoints, step index, viewport and all live objects **before** returning `null` for overview.
- Exactly five detached, immutable-by-convention cue fields come from the trusted intention plus fixed **1,200 ms and 8 px** bounds; no hardcoded Battery/Switch/Bulb IDs and no live particle array captured.
- Sampler validates exact own cue keys; safe string identifiers; fixed bounds; matching `object.id === cue.objectId`; validated finite shape/position/scale/rotation; positive finite dimensions and finite non-negative start/now; strict boolean reduced motion; detached live dot array with unique safe-integer IDs, finite current and target coordinates, nonnegative finite radius and bounded opacity. Reject malformed/unknown/duplicated data atomically with RangeError, including before start and when reduced motion. Limit the per-target group to a conservative count (<=8192) to bound cloned-draw work. It must never read global time or browser APIs.

### Deterministic view-only motion formula

- Center is the actual live semantic object's `(position.x*width, position.y*height)`.
- Each live dot's **unit direction** is radial from that center to its **current** `(x,y)`. For an exactly centered dot use deterministic direction `(1,0)` (single-Dot primitive remains one dot).
- Responsive pixel amplitude is `8 * min(width/800, height/600)`.
- Time phase `p = clamp((nowMs-startTimeMs)/1200, 0, 1)`; displacement `amplitude * sin(2πp)`. Thus at 0ms no override; 300ms **+8 px outward** at 800×600, 600ms no override, 900ms **−8 px inward**, 1200ms returns to baseline and completes. For reduced motion, return **`{objectId, dots:null, complete:true}`** immediately, without movement.
- Nonzero samples return a **new array of independently cloned dot objects** in original order, with the same ID/targetX/targetY/radius/opacity; only clone **x/y** are different by radial displacement. Do not mutate or retarget canonical DOT particles. For zero displacement or before start return `dots:null` so the normal live group is rendered as-is; only complete at >=1200ms (unless reduced).
- At 1200ms / cancellation no clone remains and the accepted renderer automatically shows the current *live* dots, including any simultaneous pre-existing T06/T17/T18 transition. Never restore stale captured dot snapshots over a newer live edit/transition.

## GREEN plan (strictly after observed RED checkpoint)

Authorized runtime files only: new `lib/exploreDotMotion.ts`, bounded additive changes to `components/StudentExplore.tsx` and `components/SolarSystemCanvas.tsx`.

- Student: explicit **Show DOT movement** button on object steps, revision-numbered optional `dotMotionCommand`, trusted cue creation using currentObjects, guard readiness/reduced motion, independent text status. Clicking does not select/focus/mutate. When motion is requested, cancel E3-B emphasis; when emphasis is requested, cancel motion. Cancels guide navigation.
- Canvas: optional null-by-default `dotMotionCommand`, one latest active demonstration ref, current mounted-lesson/current live-scene ID validation, accepted pure cue checks. In the **existing draw callback**, sample from the target group's **real current live dots** and render **exactly once** with a temporary group array where only the selected group's dots are detached clones. No write to `previewRef.current`, scene semantics, any live `Dot`, `dotTransition`, `multiObjectRenderer` or `createAnimationLoop`. Existing E3-B coloring is left intact and manually excluded on motion request.
- Invalidate on drag/property edit/B3/B4/scene edit/resize/topic remount/other animation edits. Use reduced-motion settings every active sample; cancellation wins over decorative cues.
- No Infographic/Studio, API, schema, storage, dependency, camera or accepted test file modifications. Do not claim browser acceptance from static tests.

## Gates and required evidence

**RED:** New spec, inert typed placeholder and dedicated pure/UI RED tests on `feature/e3c-guided-dot-motion` **without changing accepted runtime files or old tests**. The user runs focused RED tests and reports observed failing/passing numbers; stop before GREEN.

**GREEN:** Implement only bounded code above. Verify all E3-C tests plus E3-B/E3-A/E2 regressions; run full lint/tsc/Vitest/build/Git; then separate eight browser checks for true visual motion, completion/cancellation, mode isolation, reduced motion, B3/B4, real particle ownership, camera/inspection stability, frozen mode regressions.

**Accepted full baseline before E3-C:** 2,018 tests in 137 files. Add new RED test count when known; projected all-GREEN totals are never observed claims.

**Exclusions:** no simulated physics, true circuit current, electron flow, electrical dynamics, API integration, new tour/lesson planning, AI-generated geometry, scene serialization changes, merged branches or deployments. Advanced inside-object exploration and scientific simulations remain later separately scoped E3 tasks.


## October 18, 2026 — E3-C RED checkpoint staged

The E3-B acceptance was recorded on its prior branch. This E3-C branch includes **exactly four new files**:

- `docs/e3c-guided-dot-motion-spec-v1.md` (this specification).
- `lib/exploreDotMotion.ts` (typed **RED-only inert** cue and sampler functions, intentionally throwing RangeError).
- `tests/e3cDotMotionContract.test.ts` (**31** tests for trusted authored cue, exact motion formula, fresh live DOT positions, immutability, reduced motion, validation, finite geometry and responsive view-only clones).
- `tests/e3cGuidedDotMotionUi.test.ts` (**22** tests for explicit native button, single existing canvas loop/renderer, cancels on lesson/edit/resizes, E3-A/B/E2 isolation, frozen modes).

**E3-C new RED test total: 53 tests in 2 files.** The accepted pre-E3-C baseline is **2,018 tests across 137 files**; the projected all-GREEN target is **2,071 tests across 139 files**, **not observed**.

### User-run RED handoff

```powershell
git fetch origin
git switch feature/e3c-guided-dot-motion
git pull --ff-only
git status
npx vitest run tests/e3cDotMotionContract.test.ts tests/e3cGuidedDotMotionUi.test.ts --reporter=dot *> "$env:TEMP\dot-e3c-red.log"
Select-String -Path "$env:TEMP\dot-e3c-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If the branch has not been checked out locally yet, `git switch feature/e3c-guided-dot-motion` after `git fetch origin` will generally create and track the remote branch; otherwise use `git switch --track origin/feature/e3c-guided-dot-motion`.

**RED intentionally fails** because both new pure functions are placeholders and UI movement is not wired. Report actual failed/pass counts and any unexpected test setup/import errors. **Do not proceed to GREEN, broad regression or browser QA until RED verification is reviewed.** The accepted code, particles/renderer, E1/E2/E3-A/E3-B behavior, Infographic, Studio, API and dependencies remain unchanged on this branch. No merge/deployment.


## October 18, 2026 — RED confirmed, bounded GREEN staged

**User-run RED evidence:** On the synchronized `feature/e3c-guided-dot-motion` branch, E3-C Vitest ran both new test files with **40 failed, 13 passed (53 tests), 2 failed files**, duration **1.06s**. This is an observed intentionally failing checkpoint; no unexpected import error was visible in the supplied summary (full failing traces were not supplied).

**GREEN committed exclusively on E3-C:**

- `lib/exploreDotMotion.ts`: implemented a pure trusted cue built from accepted E3-A guided inspection, exactly five bounded fields, and a deterministic detached-particle `sin(2πp)` radial sampler. At 800×600 and elapsed 0 / 300 / 600 / 900 / 1200 ms, displacement is 0 / +8 / 0 / −8 / 0 px, with no sample after completion. Strict validations cover forged cues, malformed live object/dot data, unique dot IDs, finite geometry, responsive amplitude, timestamps and reduced motion. Source live DOT dots are never altered or reassigned.
- `components/StudentExplore.tsx`: an explicit **Show DOT movement** button on circuit's real object steps, revision-numbered cue, validated live authored step, user-visible no-physics status. The new action cannot select, pan, edit, change camera or apply/undo. E3-B highlight and E3-C motion are mutually exclusive. Next, Back, Restart and Focus cancel decorative motion, never auto-start it.
- `components/SolarSystemCanvas.tsx`: optional default-null motion command with strict mounted-lesson/canvas-owned live scene revalidation. The existing single canvas draw loop (one `createAnimationLoop`, one `renderMultiObjectScene`) substitutes **detached view-only copies for only the target dot group's rendered coordinates**. Actual canonical group arrays, target positions, IDs, ownership, scene/editor data, and Undo state are untouched. Drag and property editing, B3/B4 operations, resize, source scene changes and timeline/sequence mutation cancel display-only animation rather than interrupting real DOT editing; unmount clears the motion ref. Motion disables on reduced-motion preferences even if changed mid-demo.
- E3-A inspection, E3-B color emphasis, E2 camera and authored guide and existing editor/particle motion remain; Infographic, Studio, AI routes, renderer implementation, DOT engine and all accepted regression tests were not changed.

**No post-GREEN automated test pass is claimed yet.** Projected full target **2,071 tests in 139 files**, not yet observed. Do not mark E3-C complete until automated GREEN and separate 8-check browser QA are confirmed by user.

### Local GREEN verification (PowerShell)

```powershell
git switch feature/e3c-guided-dot-motion
git pull --ff-only
git status

npx vitest run tests/e3cDotMotionContract.test.ts tests/e3cGuidedDotMotionUi.test.ts tests/e3bDotEmphasisContract.test.ts tests/e3bGuidedDotEmphasisUi.test.ts tests/e3aGuidedInspectionIntent.test.ts tests/e3aGuidedInspectionUi.test.ts tests/e2c2ExploreTeachingSequence.test.ts tests/e2c2GuidedTeachingUi.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e3c-focused-green.log"

Select-String -Path "$env:TEMP\dot-e3c-focused-green.log" -Pattern "Test Files|Tests " | Select-Object -Last 3

npm run lint
npx tsc --noEmit
npx vitest run
npm run build
git status
```

If focused tests fail, review the log and repair only E3-C code/tests. The older Vite native loader warning (ESM in a CJS-loaded `vitest.config.ts`) remains nonblocking. Browser QA follows automated GREEN: the milestone is not user-accepted yet. No merge, deployment or paid API integration is authorized.

## October 18, 2026 — First GREEN verification and one-line TS repair

User's local logs after pulling commit `795078d` confirm:

- **11/11 focused test files and 261/261 tests passed** (3.13 seconds).
- **139/139 full test files and 2,071/2,071 tests passed** (35.34 seconds).
- **ESLint passed** with no output errors.
- **TypeScript typecheck and Next.js production build were BLOCKED** solely by the following compile-time error in the **new E3-C test fixture**, not app runtime code: `tests/e3cDotMotionContract.test.ts:230`, TS2352, deliberate malformed values `[null,1,"true"]` directly cast `flag as boolean` to test rejecting reduced-motion arguments. The Vite config warning is separately non-blocking.
- The local branch was synchronized and clean before the repair.

GitHub commit `731ebe7` changes **exactly one occurrence** from `flag as boolean` to `flag as unknown as boolean` in the new E3-C test; this keeps the same actual runtime test values and assertions, and does **not modify DOT runtime code or accepted tests**. **Post-fix lint/TypeScript/build have NOT yet been rerun by the user.**

### Finish the automated GREEN gate

```powershell
git pull --ff-only
git status
npx tsc --noEmit
npm run build
npx vitest run tests/e3cDotMotionContract.test.ts tests/e3cGuidedDotMotionUi.test.ts
git status
```

If these pass, the E3-C automated GREEN gate is complete. E3-C still needs **eight explicit browser checks**, including live actual render-only expansion/contraction, unchanged live scene IDs/targets, E3-B color exclusivity, camera and inspection isolation, drag/B3/B4 Undo, viewport resize, reduced motion and frozen mode regressions. Do not claim E3-C at 100% or continue to another milestone before explicit user acceptance.

## October 18, 2026 — Completed post-fix GREEN and browser QA handoff

User pulled the one-line E3-C test-fixture cast fix on the clean synchronized branch. **After the fix**, they ran `npx tsc --noEmit` successfully, `npm run build` successfully (Next.js 16.3.5; 7/7 static pages), and ran the two new focused E3-C test files twice, each time confirming **53/53 tests passed**. Prior full-suite and combined focused results were **2,071/2,071 in 139 files** and **261/261 in 11 files**, with `npm run lint` passing. No runtime source changed after those project-wide runs: only the test's explicit cast `flag as unknown as boolean` and documentation changed. Git status was clean.

The three yellow VS Code diagnostics in `StudentNavigation.tsx` are advisory Tailwind canonical class suggestions (`border-white/8`, `bg-linear-to-br`, `hover:bg-white/6`), **not** errors; they do not justify changing accepted navigation UI during E3-C. The older Vitest native-loader warning is nonblocking.

Created `docs/e3c-browser-qa.md`: eight dedicated tests covering genuine rendered out/in movement, unchanged canonical DOT particles and inspector state, E3-A/E3-B interactions, repeat/cancellation, editing/B3/B4, reduced motion, topic/mobile accessibility and frozen mode regression.

**E3-C remains browser-acceptance pending, not 100% accepted** until user explicitly reports all eight checks passed. No merges, deployments, paid APIs or frozen-mode changes.

## October 18, 2026 — E3-C accepted and closed

The user confirmed all **eight E3-C browser checks** after the documented **2,071/2,071 full tests in 139 files**, **261/261 combined focused**, post-fix **53/53 E3-C**, lint/typecheck/production build and clean Git. **E3-C is 100% accepted**. This feature is *view-only particle movement*, not circuit physics and not a mutation of canonical DOT geometry. Isolate all subsequent E3 development from the accepted particle geometry, rendering, E1/E2/E3-A/B/C, studio/infographic, approval/Undo, provider routes and persistence. No merge or deployment.
