# DOT AI — E2-A Authored 2D Explore Viewpoints Contract v1

**Status:** E2-A ACCEPTED — 1,776/1,776 automated GREEN and user-confirmed browser regression acceptance (2026-10-18).

## Accepted starting point

- E0/E1-A/E1-B/E1-C are **100% user-accepted**. Current baseline from E1-C: **1,732/1,732 Vitest tests in 125/125 files**, lint, TypeScript, production build and clean Git, plus user-reported 8-check browser acceptance.
- New isolated branch: `feature/e2a-explore-viewpoints-contract`, derived from E1-C. Do not merge/deploy or add new dependencies or paid AI calls.
- E2-A is the **first bounded slice of E2** from `docs/e0-explore-first-checkpoint-and-audit-v1.md`: validated authored viewpoints over real DOT object positions. Do not attempt 3D interior geometry, electric physics, artificial anatomical interiors or arbitrary AI scene creation.

## Why viewpoints before inside view?

Explore's two current lessons have canonical 2D DOT primitives, authored conceptual relationships and one authoritative canvas. They do **not** have scene geometry for an actual “inside Sun,” “inside Earth,” or circuit component cross-section. The reliable next layer is an additive pure viewpoint plan:

1. **Overview:** show a canonical lesson as a whole, preserving the existing camera identity and scene.
2. **Focus:** deliberately frame an existing object at authored zoom, with descriptive text explaining what the student is looking at.

The first fixture must refer to the existing **Simple circuit components** scene and focus on **Switch**. It is an inspectable educational 2D close-up, **not** an anatomical cutaway or active circuit simulation. E2-B (separately gated) will wire this plan into the existing Explore camera/selection; later E2 increments may introduce genuinely authored internal layers, explicit transitions and meaningful choreographies.

## API — new additive modules, no E1 schema changes

`lib/exploreViewpointContract.ts`:
```ts
export type ExploreViewpointKindV1 = "overview" | "focus";
export interface ExploreViewpointV1 {
  readonly id: string;                         // safe unique ID
  readonly kind: ExploreViewpointKindV1;
  readonly title: string;                      // bounded plain text
  readonly description: string;                // bounded plain text, accurate
  readonly focusObjectId: string | null;       // actual lesson object ID, or null
  readonly zoom: number;                       // bounded finite [0.5, 3]
}
export interface ExploreViewpointSetV1 {
  readonly format: "dot-explore-viewpoints";
  readonly version: 1;
  readonly lessonId: string;
  readonly views: readonly ExploreViewpointV1[];
}
export interface ExploreViewpointPreview {
  readonly viewpointId: string;
  readonly kind: ExploreViewpointKindV1;
  readonly title: string;
  readonly description: string;
  readonly focusObjectId: string | null;
  readonly camera: StudentCanvasViewport;    // pure, detached camera preview
}
export function createExploreViewpointSet(
  value: ExploreViewpointSetV1, lesson: ExploreLessonV1
): ExploreViewpointSetV1;
export function createExploreViewpointPreview(
  value: ExploreViewpointSetV1,
  lesson: ExploreLessonV1,
  liveObjects: readonly VisualObject[],
  viewpointId: string, width: number, height: number
): ExploreViewpointPreview;
```

`lib/exploreViewpointFixtures.ts`:
```ts
export function getCircuitExploreViewpoints(): ExploreViewpointSetV1;
```

Contract requirements:

- Validate canonical lesson first via `createExploreLesson(lesson)`, preserving strict E1-A v1 lesson contract **without changing it**. Validate exact six keys for every view and exact four set keys; reject additional metadata.
- Set must contain **2–8** ordered views: index 0 is **exactly one** `overview`, with `focusObjectId:null`, `zoom:1`; remaining views are `focus` with a real lesson object ID and zoom **strictly greater than 1** through 3. Reject duplicate view IDs, duplicate overview, unknown objects, malformed IDs, unsupported kinds, NaN/Infinity, markup/control characters, missing/extra fields, and lesson-ID mismatch via `RangeError`.
- All IDs safe `/^[A-Za-z][A-Za-z0-9_-]{0,63}$/`, title ≤120 characters, description ≤300 characters, nonblank plain text; no DOM markup or control bytes.
- `createExploreViewpointSet` returns detached records, never shares views with incoming object, and never mutates lessons, geometry or particles.
- `createExploreViewpointPreview` validates set and live scene identity through **existing** `createExploreLessonTeachingState(validLesson,liveObjects,null,null)`. This must accept legitimate moved/scaled/rotated objects while rejecting missing/reordered/forged objects, labels, and invalid geometry.
- Overview returns exactly `createStudentCanvasViewport()` (camera zoom1, offsets0). Focus uses the **existing** `frameStudentCanvasObject` with the selected real object's **current normalized live position** and the viewpoint's zoom, centered in the given finite positive dimensions. No particle updates, object selection command, timeline activity or browser globals.
- Unknown viewpoint IDs and invalid viewport dimensions reject before calculation. Changing a live object's position changes the *preview camera* but not the authored description, fixture, renderer or particles.
- Only known authored fixture (`circuit-components`) for E2-A: views `circuit-overview` (overview) and `switch-focus` (focus targeting `switch`, zoom2). Accurate copy: conceptual DOT sketch of battery, switch and bulb; switch is represented by a simple line (not a standardized electrical schematic symbol).
- Do not use APIs, browser storage, fetch, mutable global caches, model calls or a second canvas. No E2-A UI; E2-B will render viewpoint controls after RED/GREEN/acceptance.

## Required gates

1. **RED (this checkpoint):** add only E2-A spec, new typed inert contract/fixture modules, and E2-A tests. Do not change existing application, E1-A/B/C contracts, renderer, tests or dependencies. User verifies actual RED failure/passing count locally.
2. **GREEN:** implement the pure viewpoint validator, pure camera preview and authored circuit fixture, **only after user's RED confirmation**. No application wiring.
3. User verifies focused GREEN, full regression (baseline 1,732/125 plus new test counts), lint, typecheck, build, clean Git and browser smoke unchanged. E2-A **100%** only after explicit user acceptance. E2-B camera/UI integration is a later separately gated milestone.

## Windows RED handoff

```powershell
git fetch origin
git switch --track origin/feature/e2a-explore-viewpoints-contract
npx vitest run tests/e2aExploreViewpointContract.test.ts tests/e2aExploreViewpointFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e2a-red.log"
Select-String -Path "$env:TEMP\dot-e2a-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

A nonzero Vitest exit is **expected** at RED; send the failure summary. Do not claim an exact RED count before user verification.


## October 18, 2026 — RED checkpoint staged, not locally run

- **30 E2-A contract tests** in `tests/e2aExploreViewpointContract.test.ts` and **14 fixture/regression tests** in `tests/e2aExploreViewpointFixtures.test.ts` = **44 new tests across 2 new files**.
- New `lib/exploreViewpointContract.ts` is an explicitly **inert, typed RED placeholder** (does not validate or frame viewpoints yet). `lib/exploreViewpointFixtures.ts` returns only the circuit overview, deliberately missing the required Switch focus until GREEN.
- Compare against accepted `feature/e1c-explore-relationship-inspector` shows exactly **five new E2-A files**: these two modules, two tests and this specification. **No accepted application component, existing renderer, lesson v1 contract, E1 relationship inspector, existing tests, Infographic, Studio or `package.json` is changed.**
- Accepted baseline: **1,732/1,732 tests in 125 files**. Projected GREEN target after implementing these 44 new tests is **1,776 tests in 127 files**; actual counts remain unverified.
- **Do not start GREEN until the user runs focused RED and reports the observed failures.** A nonzero test exit is expected and does not establish a broken accepted baseline.
- E2-A estimated progress at RED handoff: **30%**. After RED, implement only two new modules first; E2-B later adds visible viewpoint controls with a separately gated feature branch.

Focused Windows RED verification:

```powershell
git fetch origin
git switch --track origin/feature/e2a-explore-viewpoints-contract
npx vitest run tests/e2aExploreViewpointContract.test.ts tests/e2aExploreViewpointFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e2a-red.log"
Select-String -Path "$env:TEMP\dot-e2a-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

## October 18, 2026 — User-verified RED gate

The user fetched and checked out the isolated `feature/e2a-explore-viewpoints-contract` branch and executed both new E2-A suites. Actual local result: **2 test files failed; 32 tests failed and 12 passed (44 total), 1.67 seconds**. This is the expected RED checkpoint. Proceed with GREEN **only** in `lib/exploreViewpointContract.ts` and `lib/exploreViewpointFixtures.ts`, leaving the accepted E1-A/B/C app, renderer, tests, camera helpers, Infographic/Studio and dependencies unchanged. No test pass claims until the user runs GREEN locally. Estimated E2-A progress **40%** before implementation.


## October 18, 2026 — GREEN modules committed, verification pending

After the locally verified RED (32 failed/12 passed out of 44), the GREEN implementation was committed in the *same isolated* `feature/e2a-explore-viewpoints-contract` branch:

- `lib/exploreViewpointContract.ts` now canonicalizes the original strict E1-A lesson, enforces exactly the four set keys and six per-view keys, checks lesson ID, safe unique view IDs, 2–8 ordered views, one identity overview, other validated focus object IDs, bounded plain text and valid finite camera zoom. It returns detached viewpoint records and does not modify a lesson or a scene.
- `createExploreViewpointPreview` checks the viewport and allowlisted view ID, validates live scene identity and current geometry through accepted `createExploreLessonTeachingState`, then produces **only a camera preview**. Overview reuses `createStudentCanvasViewport`; Focus reuses `frameStudentCanvasObject` with **live** normalized object coordinates and authored zoom. The returned record cannot apply a scene edit, select an object, draw a new canvas, or simulate physics.
- `lib/exploreViewpointFixtures.ts` now assembles two validated offline viewpoints for the accepted circuit: `circuit-overview` (identity camera) and `switch-focus` (2× toward actual Switch DOT line). Both are accurate conceptual explanations, not 3D interiors or electrical simulations.
- Added `docs/e2a-browser-qa.md` clarifying that E2-A has **no new user-facing viewpoint buttons** and only tests existing browser regressions; E2-B is the later separately gated camera/UI integration.
- The **44 original RED tests are unchanged**. No existing E1-A/B/C scene contract, renderer, current student UI, approved-move/Undo, original tests, Infographic, Studio, `package.json` or backend was changed. GitHub comparison against E1-C shows **six new E2-A files** and zero pre-existing-file changes.

**Source review and comparison are not local test results.** Focused GREEN is expected to pass **44/44 in 2 files**, then projected complete GREEN is **1,776/1,776 in 127 files**. These counts are not yet user-verified. Pending: local focused test, full regression, lint, TypeScript, production build, Git and user browser smoke confirmation. E2-A estimated progress **85%**, never 100% until explicit acceptance. No merge, deployment or E2-B branch yet.

### GREEN focused handoff

```powershell
git pull --ff-only
npx vitest run tests/e2aExploreViewpointContract.test.ts tests/e2aExploreViewpointFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e2a-focused.log"
Select-String -Path "$env:TEMP\dot-e2a-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If any focused tests fail, provide their assertions from `$env:TEMP\dot-e2a-focused.log` and repair this branch before proceeding to the full suite.


## October 18, 2026 — User-verified E2-A focused GREEN

User pulled source commit `3756e30` into the tracking `feature/e2a-explore-viewpoints-contract` branch and ran:

```powershell
npx vitest run tests/e2aExploreViewpointContract.test.ts tests/e2aExploreViewpointFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e2a-focused.log"
```

Reported local outcome: **2/2 test files passed, 44/44 tests passed, duration 1.40s**. This confirms the first GREEN checkpoint for the E2-A strict authored viewpoint contract and offline circuit viewpoint fixture.

**Not yet verified:** full `npx vitest run` (projected **1,776/1,776 tests, 127/127 files**), `npm run lint`, `npx tsc --noEmit`, `npm run build`, `git status`, and browser regression checks. Do not claim E2-A completed or begin E2-B before user-reported acceptance. Estimated E2-A progress: **90%**.

Suggested user handoff:

```powershell
git pull --ff-only
npx vitest run --reporter=dot *> "$env:TEMP\dot-e2a-full.log"
Select-String -Path "$env:TEMP\dot-e2a-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```


## October 18, 2026 — Full automated GREEN verified by user

After focused **44/44 GREEN** in 2/2 files, the user pulled the latest E2-A docs, ran all project quality gates and provided terminal output:

- `npx vitest run --reporter=dot`: **1,776/1,776 tests passed**, **127/127 test files passed** (29.44s).
- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed (Next.js 16.3.5 Turbopack; compiled, finished TypeScript and generated static pages 7/7).
- `git status`: on tracking `feature/e2a-explore-viewpoints-contract`, synchronized and working tree clean.

**E2-A automated GREEN is complete.** The only remaining milestone gate is user-confirmed browser smoke as defined in `docs/e2a-browser-qa.md`. No visible Switch Focus button is expected in E2-A; E2-B adds camera/UI controls separately **after** E2-A acceptance. Do not merge or deploy. **E2-A estimated progress: 95%.**


## October 18, 2026 — E2-A acceptance

After user-verified focused **44/44**, full **1,776/1,776** in **127/127 files**, lint, TypeScript, build and clean synchronized branch, user was asked to complete the six-check E2-A browser regression verification of the existing Home, Sun/Earth, circuit lessons, approved Apply/Undo, Infographic/Studio and keyboard/mobile access. The user replied **"verified, next"**. This counts as **user-reported browser acceptance**, not an independently executed assistant browser test.

**E2-A is 100% accepted**. E2-B may begin only on a new isolated branch with docs and intentionally RED tests first. Preserve E2-A's pure viewpoint contract and fixture, accepted E1-A/B/C, single canvas and B3/B4 safety. No merge/deployment, AI spend, new dependencies or modifications to frozen Infographic/Studio.
