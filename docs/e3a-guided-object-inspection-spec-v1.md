# DOT AI — E3-A Guided Object Inspection Specification v1

**Status: E3-A 100% USER-ACCEPTED (2026-10-18).** Full automated GREEN and 8/8 browser checks passed by user report.

## 1. Accepted context and roadmap

The user's agreed Explore-First sequence is **E0 audit → E1 foundations → E2 missing engine capabilities → E3 Explore interactions → E4 real AI API → E5 minimal Explore UI → E6 end-to-end validation/completion**. E3 is intended for object selection, inspection, navigation, and meaningful animation. **This document defines only E3's first bounded slice, not a change to the approved roadmap.**

- E2-C2 **100% user-accepted**: 146/146 focused tests, 1,922/1,922 full tests in 133 files, lint, TypeScript and build all passed, Git clean; user reports browser checks 1–8 passed.
- Current E1 learning inspector already offers genuine DOT scene object selection, properties and E1-C relationships. E2-A/B/C1 already owns trusted camera destinations and smooth interruption-safe motion. E2-C2 added a four-step **text-first** teaching guide that deliberately **does not force scene selection**.
- The first missing connection in E3 is the learner's **explicit ability to inspect the real DOT component discussed in a guided teaching step**. Do not repeat already-accepted selection functionality or silently select objects during step changes.

## 2. E3-A scope — explicit guide-to-scene inspection

When the student is on a guided **Battery, Switch or Bulb** step and the live lesson is ready, a separate **Inspect this component** button will request inspection of that specific real object through the existing accepted `selectObject(objectId)` command path. The genuine canvas publishes selection and object properties back to the accepted Object inspector. The guide keeps its own independent step. At overview, the inspection button is absent. A guide step transition alone never changes selection.

This is selection and inspection only. The existing **Focus this step** controls camera movement separately, without forcing a selection. Do not automatically pan or zoom when the inspection button is clicked. Future E3 object animation and additional interactions require their own scoped specifications, RED/GREEN gates, and user acceptance; no such behavior is implemented here.

## 3. New pure module and contract (RED→GREEN)

Create a separate `lib/exploreGuidedInspection.ts` with the following pure interface:

```ts
export interface ExploreGuidedInspectionIntent {
  readonly lessonId: string;
  readonly stepId: string;
  readonly stepIndex: number;
  readonly objectId: string;
  readonly objectLabel: string;
  readonly role: string;
  readonly question: string;
}
export function createExploreGuidedInspectionIntent(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreGuidedInspectionIntent | null;
```

- Delegate sequence, lesson, viewpoint, step-index, live-scene identity/order/geometry, and viewport validity checks to the accepted **`createExploreTeachingStepPreview`**. Validate all values **even on overview**. For overview, return `null`; never infer a default object selection.
- For object steps, return a **detached immutable-by-convention intent** containing exactly the seven fields above. Obtain ID/role/question from the validated step preview and the label from its real matching live scene object; no hardcoded Battery/Switch/Bulb identity or copied authored values.
- Reject mismatched, stale, forged, reordered, offscreen or nonfinite live geometry as the existing E1/E2 contracts do. Edited but valid live positions remain valid. Reject unsafe step IDs, unknown target objects, unsupported versions and forged metadata through accepted validated contracts.
- No DOM, browser scheduler, RAF, camera set, selection setter, props change, object write, model/API/fetch, current physics state, network, storage, clock or global mutable state. The output **describes an intent**, not an edit or effect.

## 4. Student-facing integration (GREEN only after RED report)

Within **`components/StudentExplore.tsx`** only:

1. Import the pure intent helper and add a `const inspectTeachingObject = (stepIndex: number) => { ... };` handler. This handler validates `activeLesson`, current live scene and authored teaching sequence/viewpoints on **explicit button activation**; it must not trust stale guide step metadata.
2. If valid and on an object step, pass `intent.objectId` to the **existing** `selectObject(intent.objectId)` command path; do not use `setSelectedObjectId` directly. Existing canvas callbacks remain the exclusive source of the selected real object/properties.
3. Provide an accessible `type="button"` named **Inspect this component** only for object-specific guide steps; disable until `liveSceneReady`. Add polite separate guide feedback, with clear success/pending language that does not claim the canvas has confirmed selection until it publishes a callback. The established `Object inspector` remains the location for verified live properties.
4. The guide's Next/Back/Restart/Focus controls must retain E2-C2 behavior, including no selection on mere progression. The new button must not change camera, E1-C relationships, scene geometry, dot ownership, B3 approval/B4 Undo, lesson step, or camera scheduling.
5. Topic switch safely resets guide/selection through accepted keyed session; no new button in Sun/Earth. Original manual selection, relationship link actions, canvas clicking, object dragging, pan/zoom, reduced motion and existing viewpoint control remain operational.
6. No second canvas/renderer, added dependencies, new provider calls, physics or particle animation, forced camera targeting, persistence, Infographic/Studio/UI shell changes, merge or deployment.

## 5. RED → GREEN quality gates

- **RED:** On a separate E3-A branch derived from accepted E2-C2, create this spec, an **inert** typed pure `lib/exploreGuidedInspection.ts` placeholder and new tests under `tests/e3a*.test.ts`. Do not change any accepted application file or old tests. User runs new E3-A tests; capture actual passing/failing totals and unexpected TypeScript/import issues. Stop for RED evidence.
- **GREEN:** Implement only the pure contract and the bounded `StudentExplore.tsx` button/handler; leave E1/E2 contracts, renderer, canvas animation engine, old tests and frozen modes alone. Full GREEN totals are projected until user-run evidence.
- **Automated acceptance:** new E3-A tests plus E2-C2/E2-C1/E2-B regressions, full Vitest (accepted baseline 1,922 in 133 files plus new tests), ESLint, TypeScript, production build, clean Git.
- **Browser acceptance:** circuit overview without inspect button; three object steps with correct button; explicit click selects the actual object and inspector reflects live truth; guide advancement alone never selects; Focus this step remains camera-only; manually edit/move object then inspect it; B3/B4 intact; stale scene safety; topic switch and narrow-screen/keyboard; frozen Home/Infographic/Studio unchanged.
- **100% only after explicit user browser confirmation**. All measurements must be labeled observed vs projected.

## 6. Exclusions and phase boundary

This E3-A slice **does not complete E3**. It establishes safe, explicit guided-object inspection and preserves the independently authored teaching UX. More advanced meaningful object animation, transitions, inside-object exploration, or scientific simulation are not claimed as complete or included. E4 paid/real AI API, E5 UI refinement and E6 full-system acceptance remain later roadmap phases. No accepted milestone renamed or altered.

**Next step:** stage an inert RED contract and tests, then user runs and reports the failing RED checkpoint before any GREEN implementation.

## October 18, 2026 — E3-A RED checkpoint staged

The E2-C2 baseline is user-accepted, with **1,922/1,922 tests across 133 files** and all eight browser checks passed. E3-A work is isolated on `feature/e3a-guided-object-inspection`. Exactly four **new** files have been staged (including this specification):

- `lib/exploreGuidedInspection.ts`: typed, inert RED-only placeholder. On any call it intentionally throws `RangeError` and must not be treated as implemented functionality.
- `tests/e3aGuidedInspectionIntent.test.ts`: **25 new tests** covering trusted teaching/lesson/scene identity, valid and invalid states, detachment, explicit intent-only result and isolation from camera/selection/Undo/AI.
- `tests/e3aGuidedInspectionUi.test.ts`: **18 new tests** enforcing an explicit, accessible student action through existing `selectObject`, without auto-selection, scene edits or independent camera scheduling.
- `docs/e3a-guided-object-inspection-spec-v1.md`: this scope and verification plan.

**Total new E3-A RED tests: 43 in 2 files**. Full GREEN target, if all new tests eventually pass, is **1,965 tests in 135 files** (projected only, not observed). No accepted renderer, engine, camera, teaching, UI, tests, Infographic, Studio, dependency, API or persistence file has been modified.

### RED-only PowerShell handoff

```powershell
git fetch origin
git switch feature/e3a-guided-object-inspection
git pull --ff-only
git status
npx vitest run tests/e3aGuidedInspectionIntent.test.ts tests/e3aGuidedInspectionUi.test.ts --reporter=dot *> "$env:TEMP\dot-e3a-red.log"
Select-String -Path "$env:TEMP\dot-e3a-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If the branch is not local yet, use `git switch --track origin/feature/e3a-guided-object-inspection` instead of `git switch feature/e3a-guided-object-inspection`. A nonzero RED Vitest exit code is **expected**; do not equate planned failure with an accidental regression. Please report actual failed/passing counts, and any unexpected compile/import errors. **Stop after RED verification** until GREEN is separately staged. No merge, deployment or paid API usage.

## October 18, 2026 — RED confirmed and bounded GREEN staged

**User-run RED verification:** On clean synchronized `feature/e3a-guided-object-inspection`, focused Vitest executed both E3-A files with **22 failed, 21 passed (43 total), 2 failed files**, duration **943ms**. This satisfies the requested RED checkpoint. The provided summary has no visible import/compile failure; full failure traces were not supplied.

**GREEN implementation now committed:**

- `lib/exploreGuidedInspection.ts`: pure `createExploreGuidedInspectionIntent` calls the accepted `createExploreTeachingStepPreview` to validate sequence/lesson/viewpoints/live objects/index/viewport. Returns **null for overview**, otherwise a detached seven-field selection intent grounded in the validated teaching step and actual live object label. Does not mutate a scene, schedule a camera transition, choose an object without user intent or invoke a provider.
- `components/StudentExplore.tsx`: a circuit-only, accessible **Inspect this component** button on each object teaching step. A click calls `inspectTeachingObject`, validates the currently live lesson and authored step and delegates to the existing `selectObject(intent.objectId)`. The UI reports **selection requested**, not synchronously confirmed; the canvas's existing callbacks remain the source of verified selection and properties.
- Existing E1/E2 tests/source contracts and E2-C1/C2 camera/guide handlers preserved. No code changes in renderer, particle engine, scene editing/Undo, Infographic, Studio, external API, dependencies or persistence. A source and inherited-assertion review confirmed one canvas, accepted E2-B guard/signature, and no camera/selection side-effects from advancing a guide step.

**No GREEN test count is claimed as verified yet.** If all 43 new tests pass, the **projected** full suite is 1,965 tests across 135 files; these are not actual post-GREEN results. Do not declare E3-A complete until full automated GREEN and eight browser checks are user-confirmed.

### Post-GREEN verification (PowerShell)

```powershell
git switch feature/e3a-guided-object-inspection
git pull --ff-only
git status
npx vitest run tests/e3aGuidedInspectionIntent.test.ts tests/e3aGuidedInspectionUi.test.ts tests/e2c2ExploreTeachingSequence.test.ts tests/e2c2GuidedTeachingUi.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e3a-focused-green.log"
Select-String -Path "$env:TEMP\dot-e3a-focused-green.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npx vitest run
npm run build
git status
```

If the focused test command fails, inspect errors rather than claiming an all-GREEN result. After all local automated checks pass, execute E3-A browser acceptance, separately. No merge/deployment/provider integration is authorized.

## October 18, 2026 — User-verified automated GREEN complete

User supplied local PowerShell output after pulling the E3-A branch to commit `ef731f3`:

- Focused E3-A and inherited E2 tests: **155/155 passed across 7/7 files** (3.68s).
- Full project Vitest: **1,965/1,965 passed across 135/135 test files** (48.81s).
- **ESLint** `npm run lint`: passed.
- **TypeScript** `npx tsc --noEmit`: passed.
- **Next.js production build** `npm run build`: passed, 7/7 static pages.
- **Git** synchronized with origin and working tree clean.
- The future Vite config-loader warning is not a failing gate.

**These are user-reported local results, not independent assistant browser testing.** E3-A still requires explicit user confirmation of **all 8 browser checks**. A dedicated `docs/e3a-browser-qa.md` was created with the manual QA procedure. Added/updated documentation does not change any runtime application code or tests. On completion, continue the remaining bounded E3 interaction milestones, preserving the previously accepted DOT renderer, Infographic and Studio modes. Do not merge/deploy/spend paid provider credits unless separately authorized.

## October 18, 2026 — E3-A accepted and closed

User confirmed all **eight E3-A browser acceptance checks** after **155/155 focused and 1,965/1,965 full tests in 135 files**, lint, TypeScript, build and clean Git. **E3-A is 100% accepted** as a bounded explicit-object-inspection slice of E3. Subsequent E3 work must remain isolated: no changes to accepted DOT engine, renderer, camera, E1/E2 teaching, B3/B4 Apply/Undo, frozen Infographic/Studio, providers or dependencies absent separately authorized and regression-verified implementation. No merge or deployment.
