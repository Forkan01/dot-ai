# DOT AI — E3-E Guided Object Isolation Specification v1

**Status: E3-E 100% USER-ACCEPTED (2026-10-18): full automated GREEN with 2,186/2,186 regression tests and 8/8 manual browser checks by user report.**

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


## October 18, 2026 — RED observed, bounded GREEN implementation committed

The user checked out clean and synchronized `feature/e3e-guided-object-isolation` and ran both dedicated RED test files:

- **RED: 2 test files failed; 36 tests failed, 21 passed, 57 total**, duration **1.50 seconds**.
- This is an observed failing checkpoint. No import/setup error was visible in the summary; the individual failure traces were not provided.
- The original accepted E3-D baseline was **2,129/2,129 tests in 141 files**, lint/TypeScript/build clean, and eight browser checks user-confirmed.

E3-E GREEN implementation now staged **only on the isolated E3-E branch**, modifying exactly three authorized runtime paths:

1. `lib/exploreObjectIsolation.ts`: pure trusted authored cue based on E3-A's validated live inspection; strictly checked five fields and immutable per-frame group construction. Exactly the selected group is **reused by reference**; other groups receive detached, opacity-scaled `Dot` copies. All live objects, group owners, dot ID uniqueness, finite attributes, 8192-dot cap and strict bounds are validated **before** any cloned output is returned. The existing renderer's standard alpha path remains unchanged.
2. `components/StudentExplore.tsx`: explicit **Isolate this component** / **Exit solo view** native accessible toggle on circuit object-specific steps, revision-numbered nullable command and clear no-physics feedback. Validates current authored step/live scene. Cancels on guide navigation, Pan, E3-B highlight, E3-C motion and E3-D particle inspection. Solo View itself cancels other decorative read-only modes and never selects, pans, edits or mutates actual particles.
3. `components/SolarSystemCanvas.tsx`: optional default-null command, stable cancellation callback/ref and latest revision guard. Revalidates cue against actual mounted lesson, semantic objects and canonical DOT groups. Each frame of the **same single render loop** uses the pure adapter to supply view-only `renderGroups` to the **same existing `renderMultiObjectScene` call**, never assigning detached dots to `previewRef` or the editor. Clears on resize, unmount, drag/property edit, B3/B4 through pauseForEditing, scene/timeline/sequence edits, Pan, topic change and other E3 cues.

**Source-only review** confirms one existing `<SolarSystemCanvas>`, one `createAnimationLoop(` and one `renderMultiObjectScene(`; E3-A/E3-B/E3-C/E3-D, E2 camera, B3/B4, Home, Infographic and Studio are not edited. The original accepted test files and dependencies remain untouched.

**All E3-E GREEN tests are still unverified** until a user runs the following commands. The projected focused regression is **376/376 tests across 15 files**; projected full regression is **2,186/2,186 across 143 files**. These are projections, **not** actual passing results.

### Local PowerShell GREEN verification

```powershell
git switch feature/e3e-guided-object-isolation
git pull --ff-only
git status

npx vitest run tests/e3eObjectIsolationContract.test.ts tests/e3eGuidedObjectIsolationUi.test.ts tests/e3dParticleDrillDownContract.test.ts tests/e3dParticleDrillDownUi.test.ts tests/e3cDotMotionContract.test.ts tests/e3cGuidedDotMotionUi.test.ts tests/e3bDotEmphasisContract.test.ts tests/e3bGuidedDotEmphasisUi.test.ts tests/e3aGuidedInspectionIntent.test.ts tests/e3aGuidedInspectionUi.test.ts tests/e2c2ExploreTeachingSequence.test.ts tests/e2c2GuidedTeachingUi.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e3e-focused-green.log"
Select-String -Path "$env:TEMP\dot-e3e-focused-green.log" -Pattern "Test Files|Tests " | Select-Object -Last 3

npm run lint
npx tsc --noEmit
npx vitest run
npm run build
git status
```

If a test or build fails, report the exact failure trace; fix within E3-E and reverify. The existing native Vitest config warning is separately nonblocking. **Do not mark E3-E accepted until full GREEN passes followed by eight browser checks.** No merge, deployment, paid API call, or frozen mode change.


## October 18, 2026 — User-run GREEN Vitest passed; two compiler repairs

User pulled implementation to `8a30465` on a synchronized, clean E3-E branch. Their uploaded terminal transcript confirms:

- **Dedicated E3-E:** **57/57 tests passed (2/2 test files)**.
- **Full regression:** **2,186/2,186 tests passed (143/143 files)** in 43.21 seconds.
- **ESLint:** `npm run lint` passed.
- **TypeScript:** **two errors**, so **Next.js production build was not complete** despite successful Turbopack compilation.
  1. `lib/exploreObjectIsolation.ts:133` TS7006 — inferred callback parameter `dot` implicitly `any`; explicitly annotate it as `Readonly<Dot>`.
  2. `tests/e3eObjectIsolationContract.test.ts:174` TS2345 — `isolated` test helper inferred a mutable outer group array but the frozen-data test correctly supplies a readonly array. Explicitly type both helper inputs as `readonly ExploreIsolationLiveGroup[]` and `readonly VisualObject[]`.

Fixes committed on **E3-E only**:
- `9887e7919428bfef233ea63f19785f28ceddb27a` — one callback-parameter type annotation in the pure group transform. No runtime or logic change.
- `df5e7e98e902d9bf9e18196df152233f5fb765b3` — typed immutable test helper parameters with the needed `VisualObject` import. The original frozen-data assertion and all other tests remain unchanged.

**The post-fix `npx tsc --noEmit` and `npm run build` have NOT been user-verified yet.** Do not claim GREEN production gate complete or start browser acceptance until they pass. The existing Vite `configLoader: 'native'` ESM/CJS warning is non-blocking.

### Finish the automated GREEN gate (PowerShell)

```powershell
git pull --ff-only
git status
npx vitest run tests/e3eObjectIsolationContract.test.ts tests/e3eGuidedObjectIsolationUi.test.ts
npx tsc --noEmit
npm run build
git status
```

Expected focused tests: 57/57. The previous full 2,186/2,186 run remains valid evidence for the pre-correction logic (only type annotations and test helper signatures changed), but is not a substitute for the post-fix TypeScript/build run. No merge, deployment, provider spending or frozen-mode changes authorized. Browser acceptance checks 1–8 remain pending.


## October 18, 2026 — Post-fix GREEN completed; manual browser QA staged

The user pulled two type-only corrections through commit `15295f7` on a clean and synchronized `feature/e3e-guided-object-isolation` branch and provided local verification:

- **Dedicated E3-E Vitest after fix:** **57/57 tests passed in 2 files** (702ms).
- **Complete Vitest regression before fix:** **2,186/2,186 passed across 143 files**, 43.21s. The fixes did not change executable behavior or assertions: one explicit `Readonly<Dot>` annotation in the pure adapter and readonly helper parameter signatures in E3-E tests.
- **ESLint:** `npm run lint` previously passed, with no runtime logic modifications afterward.
- **Post-fix TypeScript:** `npx tsc --noEmit` completed successfully, no TypeScript errors.
- **Post-fix production build:** `npm run build` succeeded on Next.js 16.3.5; Turbopack compilation and TypeScript passed; **7/7 static pages generated**.
- **Git:** clean and synchronized with origin after the build.
- Known Vite native-loader ESM/CJS advisory is nonblocking.

These are user-executed automated gates, **not yet browser acceptance**. Following verification, the assistant created `docs/e3e-browser-qa.md` with eight manual checks covering: original scene/overview, object-only native toggle, dimming of non-target DOT groups at 0.16 without live writes, selection and camera safety, exclusion from E3-B/C/D effects, drag/Apply/Undo/resize cancellation, reduced-motion/accessibility/mobile/topic reset, and frozen-mode regression.

**E3-E must NOT be marked 100% accepted until user explicitly confirms browser checks 1–8.** These documentation-only updates do not change the verified application implementation. No merge, deployment, paid provider call, frozen-mode or accepted scene-engine changes.

## October 18, 2026 — E3-E closed at 100%

User confirmed **all eight E3-E browser acceptance checks passed** after automated GREEN: **2,186/2,186 full tests across 143 files** (before type-only corrections), **57/57 dedicated after corrections**, ESLint, post-fix TypeScript/production build (7/7 static pages) and clean Git. **E3-E Guided Object Isolation is accepted.** The accepted implementation is reversible draw-only opacity for non-target DOT groups, not scene mutation, physics or real inside-object anatomy. Do not edit or merge accepted functionality without separately scoped user authorization; continue E3 independently, leave Infographic/Studio frozen, and do not deploy or invoke paid providers.
