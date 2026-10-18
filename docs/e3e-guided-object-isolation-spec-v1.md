# DOT AI — E3-E Guided Object Isolation Specification v1

**Status: E3-E RED STAGED (2026-10-18). User-run RED verification pending; no accepted runtime modifications or GREEN implementation.**

## Accepted Explore baseline and purpose

Continue the user's agreed roadmap **E0 → E1 → E2 → E3 Explore interactions → E4 real AI API → E5 minimal Explore UI → E6 end-to-end validation**. E3-A object inspection, E3-B temporary color emphasis, E3-C detached particle motion and E3-D genuine particle inspection are now **100% user-accepted**. E3-D baseline: user-run **2,129/2,129 tests in 141 files**, lint, TypeScript, Next.js build, clean Git, and explicitly confirmed **8/8 browser checks**.

E3-E's educational purpose is to isolate a real object visually before future inside-object and hierarchical exploration. It **does not manufacture an internal layer or component anatomy**. The first E3-E slice is a **reversible, student-triggered Solo View**: keep the guided Battery, Switch or Bulb at its usual alpha while *temporarily dimming only other components' displayed DOT particles*.

Accepted DOT canvas behavior: `SolarSystemCanvas` owns exactly one `createAnimationLoop`, one `renderMultiObjectScene`, live `previewRef.current.scene.objects`, and stable per-object particle groups. `renderMultiObjectScene` already renders `Dot.opacity`, and E3-C proved that temporary render-only cloned groups can be supplied to that same call **without modifying the authoritative scene**. Preserve E3-D's real dot-picking, E3-A selection/inspection, E3-B/C cues, E2 camera, B3 Apply/B4 Undo, and all frozen Infographic/Studio code.

## Learner experience

- On Step 2 Battery, Step 3 Switch or Step 4 Bulb, offer one accessible, reversible **Isolate this component** button. Step 1 Overview and Sun/Earth never show it.
- The button requires the existing live lesson/scene readiness and accepted E3-A authored intent validation. Once active it becomes **Exit solo view** and provides plain-language feedback: other illustrated components are merely faded, **not deleted, inactive or electrically disconnected**.
- The guided object's canonical **displayed particle color, opacity, count, IDs and position remain exactly as they were**; other groups render at **16% of their existing per-particle opacity** while solo mode is active (e.g. 0.8 → 0.128). Repeated clicks exit and return every dot's **latest** normal opacity, even if actual objects changed in the meantime. This is **render-only**, not a group state mutation, object visibility toggle, edit, camera action, selection, storage or physical simulation.
- Other DOT groups remain represented in the one renderer and can still be inspected through accepted modes **after solo view is exited**. The only dimming is visual. No new RAF, separate canvas, background DOM shapes or CSS canvas masking.
- Switching guided steps or topic, entering E3-B Highlight, E3-C Show DOT movement, E3-D Inspect individual dots, switching to Pan, scene editing/drag, B3 Apply/B4 Undo, and resize/unmount **cancel solo mode** with no stale snapshots. E3-A Inspect and E2 camera focusing remain distinct actions (and guide navigation cancels solo mode).
- Reduced-motion does not disable a static solo view, and solo view never animates automatically. Accessibility: native keyboard button with visible focus and pressed state, short accessible status description, responsive inside original inspector. No new labels/features on frozen modes.

## Pure E3-E contract: RED before GREEN

New `lib/exploreObjectIsolation.ts` exports (the read-only input type also accepts deeply frozen groups):

```ts
export interface ExploreObjectIsolationCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly dimOpacity: 0.16;
  readonly maxDots: 8192;
}
export function createExploreObjectIsolationCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreObjectIsolationCueV1 | null;
export type ExploreIsolationLiveGroup = Readonly<{
  objectId: string;
  dots: readonly Readonly<Dot>[];
}>;
export function buildExploreObjectIsolationGroups(
  cue: ExploreObjectIsolationCueV1,
  liveObjects: readonly VisualObject[],
  liveGroups: readonly ExploreIsolationLiveGroup[]
): readonly SceneDotGroup[];
```

**Trusted cue:** Delegate to existing `createExploreGuidedInspectionIntent`. Strictly validate inputs even at overview; return null for overview. For object steps return a detached record with **exactly five keys**, authored lesson/step/object IDs, a fixed 0.16 dim factor and conservative 8192 total-dot cap. No new lesson schema, group copy or camera data in cue.

**Read-only render transformation:** Validate every cue field and exact keys; safe identifiers, fixed factor and cap. Validate scene as an array of **unique, safe-ID object records in authored display order**, using the accepted `createVisualObject` for finite geometry. Validate groups in **the same object order**, exactly one group per object, unique owners, total particle count <=8192. All live dots must have unique nonnegative safe integer IDs globally, be unshared actual object records, and have finite x/y/targets, nonnegative finite radius and bounded opacity 0–1. Reject malformed input with `RangeError` *before producing output*; no half-render or silently accepted malformed inactive group.

Return **a new group array** in original order. The isolated target group and its canonical `dots` array are re-used **by reference, without changes**. Every other group is a **new detached group with its own array of detached dots**, preserving exactly ID, x/y, targetX/Y, radius and shape; only opacity becomes `Math.round(dot.opacity * 0.16 * 1e6)/1e6`. Never change input array/group/dot references or semantics, including frozen records. The output groups remain accepted by the existing `renderMultiObjectScene`. Repeat calls are deterministic and return fresh detached off-target records; no caching or global state. For zero/one object group count, forged target, wrong ownership, nonfinite fields, duplicate dots or excessive total budget, throw `RangeError`.

## Bounded GREEN wiring — only after observed RED

**Permitted runtime files:** New pure `lib/exploreObjectIsolation.ts`, and small additive changes to `components/StudentExplore.tsx` and `components/SolarSystemCanvas.tsx`.

- Student: explicit guided button and status, a revision-numbered nullable `dotIsolationCommand`, trusted validation using actual `currentObjects`, and independent cancel helper. On activation, disable current E3-B/E3-C decorative cues and E3-D particle inspection; on E3-B/C/D activation cancel isolation. Guide navigation and Pan mode cancel it; disabled until live canvas loads. Do not trigger selection, viewport changes or geometry edits.
- Canvas: optional default-null command with a stable cue ref, validate incoming revisions and **revalidate authored lesson/step against mounted live objects and groups**, only accept if scene/group is sound. Use pure build function **inside existing single drawing loop** to produce temporary `renderGroups` while mode is active. Maintain existing E3-C view-only clones path and E3-D ring, and never assign render-only groups to `previewRef`, editor state, callbacks or persistence. On real drag/approval/Undo, resize/unmount and timeline/sequence/scene edits cancel mode without interfering with editing; use parent cancellation callback or predictable null-command synchronization to prevent stale UI.
- No modifications to `lib/multiObjectRenderer.ts`, `lib/dotEngine.ts`, accepted E1/E2/E3-A/B/C/D modules, camera, relationship semantics, scene schema, physics, storage, network, package dependencies, AI API, Infographic or Studio.

## Gate and verification discipline

**RED:** On isolated branch `feature/e3e-guided-object-isolation`, stage this specification, a typed **deliberately inert** pure contract and new RED contract/UI tests only. **No accepted runtime or tests changed.** User runs RED locally and shares actual failures/pass totals and any import/compiler surprises. Do not implement GREEN before verified RED.

**GREEN:** Implement only bounded runtime scope, run all E3-E plus prior E3/E2 regressions, full Vitest, lint, TypeScript, Next.js production build and clean Git. Counts are *projections* until user reports logs.

**Browser acceptance:** Explicit eight-check user QA covering object-only toggle and exit, genuine alpha dimming with unchanged target/live dots, selection/picking/exiting, B3/B4/drag/edit readiness, camera/guide/topic/resize cancellation, reduced motion/mobile/accessibility, and full frozen-mode regressions. Do not mark accepted without user-confirmed 8/8.

**Out of scope:** Real component inside view, interior anatomy data, circuit current, voltage, electron motion, per-object particle edits, physics, new AI routes, E4 API usage, merge or deployment. E3-E is a **visual isolation foundation**, not an invented internal scene.


## October 18, 2026 — E3-E RED checkpoint staged

On the isolated `feature/e3e-guided-object-isolation` branch, exactly **four new files** are staged: this specification; `lib/exploreObjectIsolation.ts` with **intentionally throwing, fully typed and inert** cue and renderer-group adapter placeholders; `tests/e3eObjectIsolationContract.test.ts` (**35** pure/authorship/immutability/security tests); and `tests/e3eGuidedObjectIsolationUi.test.ts` (**22** guided action, canvas integration, existing-mode isolation, cancellation and regression safety tests).

**Total staged RED: 57 new tests in 2 new test files.** Accepted E3-D all-GREEN baseline: **2,129 tests in 141 files**, and explicit user 8/8 browser acceptance. Projected eventual all-GREEN E3-E target: **2,186 tests across 143 files** (not run; not a claim). This checkpoint **has not executed** new RED tests, and accepted runtime components, existing tests and renderer have not changed.

### Windows PowerShell — user-run RED verification

```powershell
git fetch origin
git switch feature/e3e-guided-object-isolation
git pull --ff-only
git status
npx vitest run tests/e3eObjectIsolationContract.test.ts tests/e3eGuidedObjectIsolationUi.test.ts --reporter=dot *> "$env:TEMP\dot-e3e-red.log"
Select-String -Path "$env:TEMP\dot-e3e-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

**RED is expected to fail** until the pure functions and UI are implemented. Report the actual failed/passed counts and any unexpected TypeScript/import errors before proceeding. The intentionally inert placeholder should *not* be treated as working functionality. Do not implement GREEN, merge or deploy before RED is verified. Keep E3-A/B/C/D, E1/E2, frozen Infographic/Studio, DOT engine/renderer and provider routes unchanged.
