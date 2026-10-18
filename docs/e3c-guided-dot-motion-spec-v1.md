# DOT AI — E3-C Guided DOT Particle Motion Specification v1

**Status: E3-C RED STAGED (2026-10-18), user-run RED verification pending. Inert contract only; no GREEN implementation or accepted runtime modifications.**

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
