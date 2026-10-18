# DOT AI — E3-F Guided DOT Construction Reveal Specification v1

**Status (2026-10-18): E3-F RED STAGED. User-run RED verification pending; no implementation or changes to accepted runtime.**

## Context and product intent

Continue the approved **Explore-first** roadmap: E0 → E1 → E2 → **E3 Explore interactions** → E4 real AI API → E5 minimal student UI → E6 end-to-end validation. **E3-A** Inspect real object, **E3-B** DOT color emphasis, **E3-C** view-only radial motion, **E3-D** click real particles, and **E3-E** Solo View have been **100% user-accepted**, including eight browser checks for each. The latest accepted E3-E baseline is user-run **2,186/2,186 Vitest tests across 143 files**, **57/57** dedicated E3-E after typing-only fixes, ESLint, TypeScript, Next.js production build (7/7 static pages), and eight browser checks.

**Educational goal:** Show that a simple visual object is assembled from individual existing DOT particles. E3-F adds a bounded, explicit **Reveal DOT structure** action to Battery, Switch and Bulb steps. The learner sees the authored object's *current* real DOT dots appear in a deterministic left-to-right sweep. It is a **view-only teaching illustration**, not electrical behavior, physics, temporal history, object manufacturing, genuine inside-object anatomy or an edit.

This differs from E3-B (color pulse), E3-C (temporary radial displacement), E3-D (click a real dot) and E3-E (dim other groups). No extra camera navigation, inspector selection or semantic teaching object schema is introduced. Future real **authored inside-object scenes** are separate milestones with explicit data and validation; do not invent them here.

## User-facing E3-F behavior

- On Step 2 Battery, Step 3 Switch and Step 4 Bulb, display a native keyboard-operable **Reveal DOT structure** button. Absent on Step 1 overview and Sun/Earth.
- On click, validate the current authored E2 teaching step using E3-A's accepted `createExploreGuidedInspectionIntent` against the **current live objects** and viewport.
- The existing one canvas smoothly displays the target group's original dots in **increasing current live x coordinate order**, breaking ties by live y coordinate, then stable numeric dot ID. This is a *spatial order*, not a claimed order of creation or construction in real life.
- At **0ms** the earliest ordered dot is visible; additional real dots become visible over **1,600ms**, and at completion the untouched live canonical group resumes rendering normally. Hidden target dots have **display-only opacity 0**; the visible ones have their *own original opacity*, including any original zero-opacity dot. All **non-target groups** stay entirely unchanged and are returned by reference.
- No canonical `Dot`, object, position, target, opacity, ID, radius, editor command, selection, camera, undo receipt, saved scene or lesson data may change. Each animated frame uses fresh **detached display dot copies** from the current live group, not an old snapshot restored later.
- Rapid repeated clicks **restart** a single presentation; only one active cue in the single `createAnimationLoop`. No `requestAnimationFrame` elsewhere, extra canvas, renderer, timer or stateful sorting of authoritative groups.
- Next / Back / Restart / Focus, explicit manual Pan, switching to E3-B/C/D/E Solo View, drag/property edit, approved B3 Apply/B4 Undo, scene/timeline/sequence edits, resize, unmount, topic swap or missing live group **cancel** the demonstration. Starting Reveal cancels other temporary cues, not actual editing.
- **Reduced motion:** no progressive reveal for `prefers-reduced-motion: reduce`; offer readable status feedback. If preference changes while playing, cancel on next render frame.
- Keep the UI inside the existing minimalist Guided lesson section, with accessible native button focus and disabled state until live scene readiness, no E4 AI call.

## Pure RED contract

New module `lib/exploreDotConstructionReveal.ts`:

```ts
export interface ExploreDotConstructionCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly durationMs: 1600;
  readonly maxDots: 8192;
}
export type ExploreConstructionLiveGroup = Readonly<{
  objectId: string;
  dots: readonly Readonly<Dot>[];
}>;
export interface ExploreDotConstructionFrame {
  readonly objectId: string;
  readonly dots: readonly Dot[] | null;
  readonly visibleCount: number;
  readonly totalDots: number;
  readonly complete: boolean;
}
export function createExploreDotConstructionCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotConstructionCueV1 | null;
export function sampleExploreDotConstruction(
  cue: ExploreDotConstructionCueV1,
  object: VisualObject,
  group: ExploreConstructionLiveGroup,
  startTimeMs: number,
  nowMs: number,
  reducedMotion?: boolean
): ExploreDotConstructionFrame;
```

### Validation, geometry and exact deterministic contract

1. **Cue creation:** delegate to accepted E3-A guided inspection; null on the *validated* overview; otherwise return precisely five detached fields (trusted IDs + fixed bounds), no dot/group references. Step indexes, mismatched lessons, fabricated objects, viewport geometry and forged teaching metadata are rejected via the already accepted validator.
2. **Sampler:** validate exact own cue keys, safe IDs, fixed duration/cap, valid `createVisualObject(object)` with matching ID, and group with exactly matching owner ID and an array length **<=8192**. Dot array can be frozen; reject duplicate dot references/IDs, non-safe-integer or negative IDs, nonfinite x/y/targetX/targetY/radius/opacity, radius <0 or opacity outside [0,1]. Validate numeric nonnegative finite start and current timestamps, actual boolean reduced-motion flag. Always validate even before start, after completion, on empty group and under reduced motion. Malformed inputs raise `RangeError` with no partial output or mutation.
3. **Spatial order:** `[x ascending, y ascending, dot id ascending]`, using **live current positions**, never target coordinates or input array rank. The *result array preserves the original group dot order*, IDs/positions/targets/radius; only cloned opacity changes. Ties in x/y resolve by numeric ID, independent of group input order.
4. **Timing:** elapsed = nowMs - startTimeMs. Before start: `{dots:null, visibleCount:0, totalDots:n, complete:false}`. At elapsed=0: `visibleCount=1` for nonempty group. Between 0 and 1600ms: `visibleCount=max(1,ceil(clamp(elapsed/1600,0,1)*n))`. At 1600ms or later: `dots:null, visibleCount:n, totalDots:n, complete:true`. Empty group completes immediately with zero dots. Under reduced motion: no clone, completed immediately, visible count n. The complete frame always returns the *current* canonical live group by leaving renderer override null; never writes stale saved coordinates back.
5. **Display clones:** for an active frame, create a separate array and **one detached `Dot` object per real dot**. Keep original ordering and exact ID, x/y, targetX/Y, radius; set `opacity` to original for the earliest `visibleCount` ranked dots, 0 for the others. Expose total/visible counters for accessible status if helpful; do not fabricate dots.

## GREEN wiring after observed RED

Only allow a new pure `lib/exploreDotConstructionReveal.ts` and isolated additive modifications to `components/StudentExplore.tsx` and `components/SolarSystemCanvas.tsx`. Existing E1/E2/E3-A/B/C/D/E modules, `Dot`, `renderMultiObjectScene`, one animation loop, inspector, camera, editor/Undo, scene schema, persistence, AI routes, dependencies and frozen Infographic/Studio must remain unchanged.

- **Student:** one explicit `Reveal DOT structure` native button only on object steps; revision-numbered nullable `dotConstructionCommand`; accepted authored/live validation; informative user feedback; cancel on guide navigation and Pan; initiating it cancels temporary E3-B color, E3-C motion, E3-D dot inspection and E3-E Solo View. Starting any other cue cancels construction. No selection or camera move from button.
- **Canvas:** optional default-null command, revalidating again against *mounted lesson*, E2 teaching fixture, **actual canonical preview scene and group**, and fixed cue equality. Use existing render loop and `renderMultiObjectScene` **once per frame**. While active, invoke the pure sampler using current live target group, produce temporary `renderGroups` that replace **only** the target group's DOT array with cloned display dots; pass to renderer, never store in `previewRef.current`. Completion/invalidity/reduced motion/cancellations simply drop ref and display current real dots.
- **Protected interactions:** no new RAF; camera, E2 focus, E3-A inspect, E3-B color, E3-C radial motion, E3-D drill-down and E3-E isolation remain fully accepted; no automatic cues on lesson changes. Resize, edit/drag, B3/B4, timeline/sequence, topic/unmount must clear the active construction without affecting canonical DOTs.

## RED → GREEN → acceptance discipline

**RED:** Stage this spec, a typed deliberately throwing `lib/exploreDotConstructionReveal.ts` placeholder and new **pure/UI contract tests only** on `feature/e3f-guided-dot-construction-reveal`. User runs focused RED tests and reports actual failed/passed counts; stop before GREEN.

**GREEN:** Implement isolated code after RED. Verify E3-F + accepted E3-E/D/C/B/A, E2 regressions; full Vitest, ESLint, `tsc --noEmit`, `npm run build`, Git status. No passing counts claimed until user runs them.

**BROWSER:** After automated GREEN, eight manual checks: object-only action, truthful spatial reveal and restoration, current DOT identity/selection, camera/Undo/edits, E3-B/C/D/E mutual exclusion, cancellation/reduced motion, keyboard/mobile/topic behavior, frozen modes and no runtime errors. Only explicit user-confirmed 8/8 closes E3-F.

**Excluded:** physical/electrical simulations, real authored internals, new scene schema, AI API integration, hidden animations, merges, deployments, Infographic/Studio modifications or paid usage.


## October 18, 2026 — RED staging and user handoff

After E3-E acceptance was committed on `feature/e3e-guided-object-isolation`, the assistant branched to `feature/e3f-guided-dot-construction-reveal` and staged exactly **four new files**:

- `docs/e3f-guided-dot-construction-reveal-spec-v1.md`: this bounded contract, acceptance criteria and scope boundary.
- `lib/exploreDotConstructionReveal.ts`: inert, typed pure API placeholders; both deliberately throw `RangeError` and no application runtime imports them.
- `tests/e3fDotConstructionContract.test.ts`: **38 RED tests** for authored object validation, spatial order, exact 1,600ms timing, live current dots and immutable display samples, malformed inputs, opacity, reduced motion and safety.
- `tests/e3fGuidedDotConstructionUi.test.ts`: **26 RED tests** for object-only native action, existing cue exclusivity, input/edit/camera safety, one renderer/loop, lifecycle cancellation, reduced-motion and frozen-mode regression.

**Total new RED: 64 tests across two new test files**. Accepted E3-E full baseline: **2,186 passing tests across 143 files**. **Projected** full E3-F all-GREEN target: **2,250 tests in 145 files**. **Projected** combined focused test set, including the accepted E2/E3-A/B/C/D/E files: **440 tests across 17 files**. These are arithmetic projections and have **not** been run.

### Windows PowerShell — RED checkpoint

```powershell
git fetch origin
git switch feature/e3f-guided-dot-construction-reveal
git pull --ff-only
git status

npx vitest run tests/e3fDotConstructionContract.test.ts tests/e3fGuidedDotConstructionUi.test.ts --reporter=dot *> "$env:TEMP\dot-e3f-red.log"
Select-String -Path "$env:TEMP\dot-e3f-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If `git switch` doesn't find the local branch after fetching, use `git switch --track origin/feature/e3f-guided-dot-construction-reveal`.

The RED tests are intentionally expected to fail due to the inert pure functions and missing UI. The user must report the actual failing/passing counts and any unexpected import/compilation errors before GREEN begins. Preserve the accepted E1/E2/E3-A–E runtime, frozen Infographic/Studio, provider routes, editor and DOT engine unchanged. **No merge, deployment or paid AI API use** at this gate.
