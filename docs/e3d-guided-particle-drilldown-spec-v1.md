# DOT AI — E3-D Guided Particle Drill-Down Specification v1

**Status: E3-D 100% USER-ACCEPTED (2026-10-18): 2,129/2,129 full automated GREEN and 8/8 browser checks passed by user report.**

## 1. Scope and accepted baseline

Continue the accepted Explore-first roadmap **E0 audit → E1 learning/scene foundations → E2 camera and guided teaching → E3 Explore interactions → E4 real AI API → E5 minimal Explore UI → E6 end-to-end verification**. E3-A (Inspect real object), E3-B (color emphasis), and E3-C (display-only radial particle movement) are fully user-accepted. E3-C accepted test baseline: **2,071/2,071 full tests in 139 files**, **261/261 combined focused**, lint/tsc/build, **8/8 user-confirmed browser checks**.

The accepted DOT architecture already has independently owned particle groups (`SceneDotGroup`), stable numeric per-particle IDs, real live `Dot` x/y and targetX/Y, inverse-camera `clientPointToStudentScene`, one shared `SolarSystemCanvas` and a single `createAnimationLoop`/renderer. E3-D adds the first **explicit learner interaction with individual existing DOT particles**, without inventing internals, electrical physics, subsystems, deep scene schemas, a new renderer or editor commands.

**Student goal:** After inspecting/highlighting/animating Battery/Switch/Bulb, enter **Inspect individual dots** mode, click a real visible dot in the guided component, and see its **real immutable snapshot at click time**: numeric dot ID, current X/Y, target X/Y, rendered radius, opacity and number of dots in that object's group. These values describe the DOT illustration, **not an electron, circuit state, physical component part, charge, energy or voltage**.

## 2. Contract and pure hit testing

Add `lib/exploreParticleDrillDown.ts` exporting:

```ts
export interface ExploreParticleDrillDownCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly tolerancePx: 12;
  readonly maxDots: 8192;
}

export interface ExploreParticleSnapshotV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly dotId: number;
  readonly x: number;
  readonly y: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly radius: number;
  readonly opacity: number;
  readonly groupDotCount: number;
}

export function createExploreParticleDrillDownCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreParticleDrillDownCueV1 | null;

export function pickExploreLiveParticle(
  cue: ExploreParticleDrillDownCueV1,
  object: VisualObject,
  group: SceneDotGroup,
  point: CanvasPoint,
  width: number,
  height: number,
  cameraZoom: number
): ExploreParticleSnapshotV1 | null;
```

The cue creator must delegate to the **accepted E3-A `createExploreGuidedInspectionIntent`** and produce exactly five detached trusted fields (authored IDs + fixed pixel tolerance/cap). Overview returns null **after validation**. Only the circuit teaching's three object steps expose the action; the Sun/Earth scene has no guided drill-down control.

### Validation

`pickExploreLiveParticle` is a **pure read-only** function; no DOM, clock, fetch, animation loop, scene/particle change, camera update or randomness. It strictly validates exact own cue keys; safe identifier syntax and bound constants; a supported visual object whose ID matches cue; the requested `group.objectId` matches cue and contains a real readonly array of **<=8192** dots; unique safe integer nonnegative dot IDs; non-shared, non-null dot records; finite x/y/targets; finite nonnegative radius and 0..1 opacity; finite width/height >0; finite point x/y; finite `cameraZoom` within existing accepted zoom range **0.5 to 3**. All invalid inputs cause `RangeError`, *including if pointer misses*. Preserve input objects, frozen data, group and particle identities; no mutation.

### Canonical dot picking

- The point supplied is already in **scene coordinates**, transformed using the accepted `clientPointToStudentScene` and currently mounted `cameraRef.current` at the canvas on pointer-down.
- Evaluate **only the authored target object's actual live group dots**, using their current `x, y` and their rendered radius. If target primitive shape is a single `dot`, use accepted `getDotPrimitiveRadius(object.scale,width,height)`, otherwise use the particle `radius`.
- Accessible hit threshold for each dot is **rendered radius + 12/cameraZoom** scene pixels. Find the **nearest live dot** by squared Euclidean distance inside its own threshold; on exact distance ties choose smaller numeric dot ID, regardless of input order. No hit → `null` (no fake ID or selecting a nearby other object).
- Snapshot is **detached**, records the dot at **click time**, returns exactly the 11 fields above, and uses the actual rendered radius; do not capture mutable particle references, overwrite targets, or reinterpret x/y as normalized coordinates. Current position may differ from target during accepted T06/T17/T18 transitions.
- Empty target group returns null; malformed input never returns a plausible object.

## 3. Student and canvas wiring (only after verified RED)

GREEN runtime file scope: new `lib/exploreParticleDrillDown.ts`, additive isolated changes in `components/StudentExplore.tsx` and `components/SolarSystemCanvas.tsx`. Never modify the accepted `Dot` interface, renderer, `dotTransition`, E1/E2/E3-A/B/C modules, T17/T18 editor, geometry schema, persistence, Infographic/Studio or app routes.

- Student: add an accessible, keyboard-operable **Inspect individual dots** toggle only on object-specific guided steps. Enter requires current live scene plus accepted lesson/step validation. Provide a **revision-numbered optional `dotInspectionCommand`** to existing canvas, using a detached cue; no automatic selection/focus/move/edit. Provide `onParticleInspectionChange` callback to display **snapshot at click** in a small `role="status"` readout inside the existing guided inspector, with clear non-physics language. Show instructions to click a dot. Exit/Next/Back/Restart/Focus and topic changes clear the snapshot and mode. Adding this affordance must not duplicate the canvas or replace the existing inspector. Keep it lightweight; no global UI restructuring until E5.
- Canvas: optional `dotInspectionCommand = null` and `onParticleInspectionChange`. Revalidate the trusted cue against the **mounted authored circuit lesson, live scene objects and actual group** at command receipt, not solely parent state. If enabled, **only an explicit primary pointer-down** in select mode attempts to pick a real dot via `pickExploreLiveParticle`; this intercepts *only inspection-mode* pointers so no selection, dragging, B3/B4 receipt invalidation or geometry changes occur. A miss clears the snapshot but stays in inspection mode. The normal canvas pointer handler remains exactly as before outside the mode. Pan mode remains ordinary pan; switch to pan cancels drill-down mode. Ignore secondary mouse and multipointer events.
- Draw a single **view-only marker/ring** at the currently selected live particle's current x/y inside the existing Canvas 2D draw pass after existing renderer, with existing context save/restore, respecting camera. The marker is identified by actual objectId/dotId on each render; it disappears if the live dot is gone. Never alter the dot or the normal object-selection ring; no extra canvas, renderer, RAF or timer. Snapshot text remains captured-at-click and clearly distinguishes this from continually moving live coordinates.
- **Safe lifecycle**: cue from one topic/step cannot survive change of authored step, resize, unmount, drag, approved edit, undo, or timeline/sequence edits. If real editing begins, drop the read-only inspection without disrupting it; preserve accepted B3 Apply/B4 Undo. E3-B color highlight and E3-C movement are mutually exclusive with dot-inspection mode at activation: enable one → cancel others; enabling E3-B/C exits dot inspection; E3-A Inspect and E2 camera-only focus continue unchanged. Reduced motion has no bearing on a static ring; no automatic animation.
- Mode must be explicit and reversible; preserve selection/inspector, camera zoom, and canonical particle coordinates throughout. Verify keyboard, mobile/touch and accessible status.

## 4. Staged RED → GREEN → browser gates

**RED:** Commit this spec plus inert typed pure API placeholders and **new test files only**, no existing runtime changes. User runs focused RED and reports actual failed/passed counts and import/TS errors; do not claim a count before logs.

**GREEN (only after RED):** Implement the pure cue/picker, wire toggle + readout + input interception + decorative live marker in accepted single canvas. Run focused E3-D/E3-C/E3-B/E3-A/E2 tests, full Vitest, ESLint, `tsc --noEmit`, Next.js production build and Git cleanliness.

**Browser acceptance (after GREEN):** 8 checks: overview unchanged; object-only toggle; real dot ID/snapshot by click; nearest/tolerance/camera zoom; no changes to object selection/drag/Apply/Undo; correct cancellation on mode/step/topic/resize/edits, E3-B/C exclusivity and E2 camera; keyboard/accessibility/mobile; frozen Home/Infographic/Studio and console. **Only user-confirmed 8/8 completes E3-D.**

**Hard exclusions:** no fake circuit internals, electron physics, new AI calls, arbitrary object anatomy, simulation data, editor commands, persistence, migration, merge, production deployment or changes to accepted modes. This milestone inspects **actual DOT engine particles**, not conceptual physical components.

## October 18, 2026 — E3-D RED staging and handoff

Accepted E3-C baseline: **2,071/2,071 tests across 139 files**, successful lint, TypeScript, build and **8/8 browser checks**, user-confirmed; acceptance is recorded in E3-C docs.

The isolated `feature/e3d-guided-particle-drilldown` branch contains **exactly four new files**, not runtime modifications:

- `docs/e3d-guided-particle-drilldown-spec-v1.md` — this contract and guardrails.
- `lib/exploreParticleDrillDown.ts` — fully typed **intentionally inert** pure cue and nearest-dot picker, currently throwing `RangeError`.
- `tests/e3dParticleDrillDownContract.test.ts` — **33** RED tests for actual E3-A authored object identity; real DOT ownership and stable IDs; nearest-particle/tie-break algorithm; inverse camera mapping and zoom tolerance; true-dot glyph radius; frozen data, detached snapshot, malicious input, no mutation/provider calls.
- `tests/e3dParticleDrillDownUi.test.ts` — **25** RED source-acceptance tests for explicit toggle, accessible live snapshots, scene and drag safety, one canvas and one render loop, accepted E3-A/B/C, E2 camera and frozen-mode protection.

**Total E3-D new RED tests: 58 across 2 new files.** Full all-GREEN **projection**, *not observed*: **2,129 tests across 141 files**. Existing application runtime, accepted tests, DOT renderer, camera, B3/B4, Infographic/Studio and API have not changed. Do not assert a RED failure count until user-supplied logs exist.

### RED run on local Windows PowerShell

```powershell
git fetch origin
git switch feature/e3d-guided-particle-drilldown
git pull --ff-only
git status

npx vitest run tests/e3dParticleDrillDownContract.test.ts tests/e3dParticleDrillDownUi.test.ts --reporter=dot *> "$env:TEMP\dot-e3d-red.log"
Select-String -Path "$env:TEMP\dot-e3d-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

Expected result: **intentionally failing RED tests**, since the picker is inert and no UI/canvas wiring exists. Report the actual failed/passed counts and unexpected import/compiler errors (if any). **Stop before GREEN until the RED output is reviewed**. This checkpoint does not change accepted functionality, merge branches, deploy, spend on API calls, or create invented physical circuit internals.

## October 18, 2026 — RED observed; bounded GREEN implementation staged

User's local RED results on the synchronized E3-D branch: **2 failing test files; 40 failed + 18 passed = 58 tests**, duration **926ms**. The intentionally inert pure API and absent UI produced the expected RED failure gate; the summary contains no evidence of unexpected import failures, although full traces were not supplied.

**GREEN scope (exactly three authorized runtime files):**

1. `lib/exploreParticleDrillDown.ts` — pure authored cue delegates to E3-A trusted inspection, returning exactly five fields with fixed tolerance and group cap. Pure picker uses real current positions, nearest distance with stable numeric-ID tie break, existing zoom-aware inverse camera and single-dot radius, stringent cue/object/group/dot validation, and an 11-field detached click-time snapshot. No DOM, fetch, animation calls or writes to particles.
2. `components/StudentExplore.tsx` — explicit object-step-only **Inspect individual dots** toggle with live scene validation, accessible snapshot readout, revision-numbered optional command, proper mutual exclusion with E3-B color and E3-C decorative motion, exit on lesson change / Pan mode, and no object-selection/scene-edit/camera requests from the particle-mode handler.
3. `components/SolarSystemCanvas.tsx` — optional default-null command and read-only status callback, revalidation against the *actual mounted DOT lesson, semantic scene and owned live DOT group*, explicit primary-pointer interception only while the mode is enabled, actual `clientPointToStudentScene` projection and pure picker. Outside the mode the accepted drag/selection handler is untouched. Exactly one existing canvas loop and renderer call remain. One static camera-scaled ring follows the actual dot's live ID/current coordinates without changing it; input miss removes only the ring. Real edits, timeline/sequence changes, resize, unmount and navigation clear the mode/snapshot; B3/B4 remain authoritative.
4. Accepted DOT engine/renderer, transition, scene serialization, E1/E2/E3-A/B/C modules, Studio, Infographic, routes, dependencies and all prior tests are **unchanged**.

**Automated GREEN has NOT yet been observed.** The projected all-GREEN target is **2,129/2,129 tests across 141 files**, compared with the user-accepted E3-C baseline **2,071/2,071 across 139 files**. After automated GREEN, eight separate browser checks must be user-confirmed before final E3-D acceptance.

### Windows PowerShell — GREEN verification

```powershell
git switch feature/e3d-guided-particle-drilldown
git pull --ff-only
git status

npx vitest run tests/e3dParticleDrillDownContract.test.ts tests/e3dParticleDrillDownUi.test.ts tests/e3cDotMotionContract.test.ts tests/e3cGuidedDotMotionUi.test.ts tests/e3bDotEmphasisContract.test.ts tests/e3bGuidedDotEmphasisUi.test.ts tests/e3aGuidedInspectionIntent.test.ts tests/e3aGuidedInspectionUi.test.ts tests/e2c2ExploreTeachingSequence.test.ts tests/e2c2GuidedTeachingUi.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e3d-focused-green.log"

Select-String -Path "$env:TEMP\dot-e3d-focused-green.log" -Pattern "Test Files|Tests " | Select-Object -Last 3

npm run lint
npx tsc --noEmit
npx vitest run
npm run build
git status
```

If a focused test, lint or typecheck fails, report the exact error and do not advance to browser acceptance. The pre-existing Vite native loader ESM/CJS warning is non-blocking. No merge, deployment, billing, or frozen-mode changes were authorized.

## October 18, 2026 — User-run GREEN verification and bounded compile/test repairs

The user pulled E3-D implementation and reported on a clean synchronized `feature/e3d-guided-particle-drilldown` checkout:

- **Combined focused tests: 318 passed, 1 failed of 319 in 13 files.**
- **Full regression: 2,128 passed, 1 failed of 2,129 across 141 files** (140 files passed, 1 failed).
- **ESLint passed**.
- **TypeScript `npx tsc --noEmit` blocked with 3 reported errors in 2 files**, so `npm run build` also failed at typechecking despite successful SWC/Turbopack compilation:
  1. `components/SolarSystemCanvas.tsx:1139` TS18047: `previewRef.current` nullable after prior guard.
  2. `tests/e3dParticleDrillDownContract.test.ts:230-231` TS2345 (two occurrences): frozen readonly group incompatible with mutable `SceneDotGroup.dots`.
  3. The **single failing test** in `tests/e3dParticleDrillDownContract.test.ts:182` asserted exact `{x:100,y:100}` but accepted inverse pointer projection returned `{x:100.00000000000001,y:100}`: expected floating point roundoff, not bad hit detection. The downstream ID assertion was already otherwise valid.

These were corrected in **three narrow commits**, no changes to E3-A/B/C, DOT engine, shared scene group schema, renderer, camera implementation, Infographic or Studio:
- `3305139`: use previously validated `editor.scene.objects` rather than re-read nullable `previewRef.current` in E3-D cue validation.
- `3db22b0`: accept a readonly structural projection of `SceneDotGroup` with `readonly Readonly<Dot>[]` input, and reference `Readonly<Dot>` for the nearest candidate. Existing mutable scene groups remain structurally compatible; pure picker still never writes.
- `b5eade1`: `point.x` and `point.y` comparisons use Vitest `toBeCloseTo(100,10)` while still asserting the actual picked dot ID; no camera math changed.

**These corrections are source-reviewed but NOT YET locally rerun. E3-D GREEN is still pending, not 100% accepted.** The next gate requires user-run focused 319/319, TypeScript/build and full 2,129/2,129 before eight browser checks.

### Next PowerShell verification

```powershell
git pull --ff-only
git status

npx vitest run tests/e3dParticleDrillDownContract.test.ts tests/e3dParticleDrillDownUi.test.ts tests/e3cDotMotionContract.test.ts tests/e3cGuidedDotMotionUi.test.ts tests/e3bDotEmphasisContract.test.ts tests/e3bGuidedDotEmphasisUi.test.ts tests/e3aGuidedInspectionIntent.test.ts tests/e3aGuidedInspectionUi.test.ts tests/e2c2ExploreTeachingSequence.test.ts tests/e2c2GuidedTeachingUi.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e3d-focused-recheck.log"
Select-String -Path "$env:TEMP\dot-e3d-focused-recheck.log" -Pattern "Test Files|Tests " | Select-Object -Last 3

npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

If anything fails, send the exact test failure trace/typecheck/build output. The existing Vitest native-loader advisory is nonblocking. No browser acceptance or milestone close until all automated gates pass.


## October 18, 2026 — GREEN verified after all three corrections

User pulled the bounded E3-D patch series to commit `d84f833` and ran all the prescribed checks on the feature branch:

- **E3-D dedicated tests:** **58/58 tests, 2/2 test files passed**, 698ms.
- **Full project regression:** **2,129/2,129 tests in 141/141 files passed**, 37.35s.
- **ESLint:** `npm run lint` completed successfully with no errors.
- **TypeScript:** `npx tsc --noEmit` completed successfully with no errors (previous three E3-D errors resolved).
- **Next.js production build:** `npm run build` compiled successfully, finished TypeScript, and generated 7/7 static pages on Next.js 16.3.5.
- **Git:** `feature/e3d-guided-particle-drilldown` synchronized with upstream; clean working tree.
- Existing native Vite ESM/CommonJS config-loader warning remains advisory and does not fail tests.

The previously reported single float-equality test failure is resolved and all source/test fixes have now been verified by the user's runtime. The full regression is **user-reported automated GREEN**, not browser evidence. No runtime source or tests were changed after this verification.

Created `docs/e3d-browser-qa.md` with eight checks for: unchanged circuit overview; reversible native dot-inspection button; real dot IDs and click-time readouts; zoom/pan accurate hits and misses; editor selection/drag/Apply/Undo isolation; mutual exclusion with E3-B/C and guide/resize cancellation; mobile/keyboard/reduced-motion and topic reset; and preserved frozen Home/Infographic/Studio functionality.

**E3-D is NOT YET 100% USER-ACCEPTED.** It requires explicit user confirmation of **all eight browser acceptance checks**. No merge, deployment, provider billing or frozen-mode changes have been performed.

## October 18, 2026 — E3-D accepted and closed

The user explicitly confirmed all **eight E3-D browser acceptance checks** after full GREEN (**2,129/2,129 tests in 141 files**, 58/58 dedicated, lint, TypeScript, production build and clean Git). **E3-D Guided Particle Drill-Down is 100% accepted**. Future milestones must be independently scoped and must retain the particle picking contract, actual live DOT IDs, geometry, inspection marker, E3-A/B/C and E2 camera, B3/B4 Apply/Undo, and frozen Infographic/Studio. No merge or deployment authorized.
