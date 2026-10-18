# DOT AI — E1-A Explore Lesson Contract v1 (RED Test Milestone)

**Status:** E1-A ACCEPTED — 1,643/1,643 automated GREEN and user-confirmed browser regressions (2026-10-18).

## Accepted parent and strategy

- E0 accepted: `feature/e0-explore-first-audit` at `7cdd82c6c62ae60cffded83c753a33436f7a193d` (acceptance documented; previously user verified original E0 `73135c1` clean checkout).
- E1-A isolated branch: `feature/e1a-explore-lesson-contract`. Do not merge to `main` or `development`.
- Baseline: **1,594/1,594 tests, 119 files**, ESLint, TypeScript, Next.js build, and user-accepted B4 browser checks. E1-A tests must run RED before implementation.
- Explore is the only active development focus; Infographic/Studio remain preserved and paused.
- E1-A is the **offline foundational contract**. E1-B (after separate E1-A acceptance) will thread safe fixture selection, route/topic selection and teaching display through **one existing** `SolarSystemCanvas`. E1-A does not purport to deliver multi-scene browsing yet.

## v1 data contract (additive; no migrations)

`lib/exploreLessonContract.ts` exports:

```ts
interface ExploreLessonTeachingV1 {
  readonly objectId: string;
  readonly role: string;
  readonly explanation: string;
  readonly question: string;
}
interface ExploreLessonDotCountV1 {
  readonly objectId: string;
  readonly count: number;
}
type ExploreLessonRelationKindV1 =
  | "relative-to" | "connects-to" | "controls";
interface ExploreLessonRelationV1 {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly kind: ExploreLessonRelationKindV1;
  readonly description: string;
}
interface ExploreLessonV1 {
  readonly format: "dot-explore-lesson";
  readonly version: 1;
  readonly id: string;
  readonly title: string;
  readonly scene: MultiObjectScene;
  readonly dotCounts: readonly ExploreLessonDotCountV1[];
  readonly teaching: readonly ExploreLessonTeachingV1[];
  readonly relations: readonly ExploreLessonRelationV1[];
}
```

**Pure functions:**

1. `createExploreLesson(lesson)`: Validate and deep-clone the complete contract into a detached canonical lesson. Require exact version/format, nonempty safe IDs (`^[A-Za-z][A-Za-z0-9_-]{0,63}$`), title 1–120 plain-text chars, canonical semantic `MultiObjectScene` (2–12 objects, unique IDs, labels and finite normalized center positions 0–1), exactly one teaching record per object, exactly one dot-count record per object, and 1–16 non-self, unique-ID, grounded relations with supported kinds. Teaching strings are nonblank plain text with bounded lengths (role ≤80, explanation ≤500, question ≤200), relation description ≤200; no control characters or HTML-as-scene execution. Dot counts 1–128 each, total ≤384, and `shape:"dot"` must own exactly one dot. Reject malformed/forged, unknown/duplicate/missing/extra references, invalid coordinates/counts/relations via `RangeError`. No mutation, input globals, I/O, network or storage.
2. `createExploreLessonPreview(lesson,width,height)`: Revalidate, use the existing **DOT target geometry** and stable object-owned particle groups to produce a fresh `SolarSystemPreview`. Requires finite positive viewport. Each dot starts at its target with unique integer ID, existing `DOT_RADIUS`, full opacity, one group per scene object, object order preserved; no random positions or second renderer. The returned preview is independent for each call and safe for `createEditableSceneFromPreview`. The canonical Sun/Earth fixture must match T12 scene objects and dot IDs/counts (64 + 36) and original positions.
3. `createExploreLessonTeachingState(lesson,sceneObjects,selectedId,liveProperties)`: Project lesson-authored roles/explanations/questions onto actual published object IDs and live properties via existing `createStudentExploreLessonState`; maintain original `StudentExploreLessonState` shape. Require exact current object identity/order and basic shape identity, allow position changes after valid drag/approved edit, reject forged/mismatched live selected coordinates, unknown selection, or different scene objects. Never guess coordinates or use a fixed Sun/Earth ID lookup.
4. `lib/exploreLessonFixtures.ts`: Provide `getExploreLessonFixture(id)` returning detached validated `ExploreLessonV1 | null` and `listExploreLessonFixtures()` returning safe detached `{id,title}[]`. Supported IDs:
   - **`sun-earth-motion`**: exact existing `createSolarSystemPreview` semantics (scene ID `solar-system-preview`, `Sun and Earth`, Sun and Earth positions/scales, Sun 64 particles, Earth 36); preserve the **same authored student teaching copy**; relation `earth` → `sun` of kind `relative-to`. No orbital dynamics.
   - **`circuit-components`**: *authored diagram sketch* of three existing DOT shapes (battery `square`, switch `line`, bulb `circle`) with one-to-one teaching and dot counts; descriptive `connects-to`/`controls` metadata. This is **not** an executable electricity simulation and does not magically render wires or current-flow arrows. No hidden AI calls or API charges.
   - Reject/return null for unsupported IDs; never map arbitrary prompts to untrusted fixtures.

## E1-A boundaries and test gates

- RED stage changes **only new library stubs, tests, and docs**. No changes to B4 accepted `SolarSystemCanvas`, `StudentExplore`, `StudentNavigation`, `StudentHome`, `StudentInfographic`, `DotWorkspace`, `/api`, existing tests or `package.json`.
- Each RED suite is imported successfully but has expected failing assertions due to typed placeholder implementations; user must run and confirm actual RED terminal summary.
- GREEN stage after RED: implement purely local validated contract, canonical builder and 2 fixtures. Preserve object/particle identity, non-mutating semantics and exact B4 behavior.
- User verifies focused Vitest, full Vitest, lint, `npx tsc --noEmit`, `npm run build`, clean Git. E1-A's unit tests do not substitute for a browser test: perform regression smoke in Explore/Infographic/Studio, with E1-B specifically responsible for visible switching of second topic.
- **E1-B after E1-A sign-off**: optional validated scene initialization to existing canvas and safe topic selection/teaching UI; test-first, no duplicate canvas/RAF. Avoid bundling renderer refactoring or AI service work into E1-A.

## Development and handoff

```powershell
git fetch origin
git switch --track origin/feature/e1a-explore-lesson-contract
npx vitest run tests/e1ExploreLessonContract.test.ts tests/e1ExploreLessonFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e1a-red.log"
Select-String -Path "$env:TEMP\dot-e1a-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If already on E1-A locally, use `git switch feature/e1a-explore-lesson-contract` and `git pull --ff-only`. RED failures are expected and intentional. **Do not implement GREEN until user shows RED results.** No merges, provider/API purchases, Studio/Infographic modifications, deployments or new packages authorized.

 
## 2026-10-18 — E1-A RED checkpoint staged

New files (no accepted application code changed):

1. `lib/exploreLessonContract.ts` — **intentionally RED**, typed `ExploreLessonV1`, relation/teaching/dot-count interfaces and inert functions `createExploreLesson`, `createExploreLessonPreview`, `createExploreLessonTeachingState`.
2. `lib/exploreLessonFixtures.ts` — **intentionally RED**, typed offline fixture getters returning null/empty until implemented.
3. `tests/e1ExploreLessonContract.test.ts` — **31 tests** for strict lesson validation, full identity/metadata, particle geometry, teaching projection and no network.
4. `tests/e1ExploreLessonFixtures.test.ts` — **18 tests** for exact accepted T12 Sun/Earth baseline, the new circuit-components lesson and the paused-route regressions.

**Total: 49 new RED tests over 2 new test files.** Based on last verified E0/B4 baseline (**1,594 tests, 119 files**), the **projected future GREEN full-suite count is 1,643 tests across 121 files**; this is NOT user-verified yet. The RED run should intentionally show failures; do not claim or guess an exact failed/passed split before the user's local test result.

GitHub blob comparison between E1-A and accepted E0 confirmed **identical** `components/SolarSystemCanvas.tsx`, `components/StudentExplore.tsx`, `components/StudentInfographic.tsx`, `components/DotWorkspace.tsx`, `lib/dotEngine.ts`, `lib/studentApprovedMoveUndo.ts` and `package.json`. No merge, dependency, deployment or paid API action.

### Local Windows RED commands

```powershell
git fetch origin
git switch --track origin/feature/e1a-explore-lesson-contract

npx vitest run tests/e1ExploreLessonContract.test.ts tests/e1ExploreLessonFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e1a-red.log"

Select-String -Path "$env:TEMP\dot-e1a-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If already on the branch, use `git switch feature/e1a-explore-lesson-contract` and `git pull --ff-only`. The typed placeholders are not complete code and should not be used to start E1-A GREEN until RED is confirmed by the user's terminal. **E1-A progress: 30% estimated (RED ready). E0: 100% accepted.**

 
## October 18, 2026 — RED observed and GREEN committed (not yet run locally)

User's Windows terminal confirmed **2 failed test files, 26 expected RED failures and 23 passes, 49 total**. Expected test-first checkpoint is now satisfied.

New GREEN source on **`feature/e1a-explore-lesson-contract`**:

- `lib/exploreLessonContract.ts`: detached and tightly validated educational scene/role/relation/dot-budget contract; independently generated object-owned DOT targets from `createVisualObjectTargets` and existing `DOT_RADIUS`, with original T12 particle IDs and positions; read-only authored lesson projection grounded in real object identities, positions, scale/rotation and selected live properties; no network, browser I/O or manual canvas mutation.
- `lib/exploreLessonFixtures.ts`: exactly two local fixtures, original Sun/Earth with same original authored role/explanation/question text, and a **conceptual** battery/switch/bulb three-object lesson. The latter **does not** implement electrical simulation, current-flow animation or actual wires; only known exact IDs are resolved, copies are detached.
- The original **49** RED tests are unchanged. Original `components/SolarSystemCanvas.tsx`, `components/StudentExplore.tsx`, `components/StudentInfographic.tsx`, `components/DotWorkspace.tsx`, `lib/dotEngine.ts`, `lib/studentApprovedMoveUndo.ts` and `package.json` are unchanged. E1-B, not E1-A, will wire scene/topic switching into the visible Explore UI.

**These source commits alone are not test results.** Next confirm focused **49/49** passing (2 files), projected full suite **1,643/1,643** tests (121 files), lint, TypeScript, production build, clean Git. If a focused gate fails, paste the exact assertion/error and repair this E1-A branch only; do not claim GREEN or proceed to E1-B until verified.

### Windows GREEN verification

```powershell
git pull --ff-only

npx vitest run tests/e1ExploreLessonContract.test.ts tests/e1ExploreLessonFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e1a-focused.log"
Select-String -Path "$env:TEMP\dot-e1a-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3

npx vitest run --reporter=dot *> "$env:TEMP\dot-e1a-full.log"
Select-String -Path "$env:TEMP\dot-e1a-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3

npm run lint
npx tsc --noEmit
npm run build
git status
```

After automated GREEN, inspect `/explore` for the original Sun/Earth scene and Apply/Undo behavior, verify `/infographic` and `/studio` still operate; do **not** expect circuit-components to appear in the UI yet because E1-B owns that integration. E1-A acceptance requires real user verification.

**Status estimate: E1-A 80% after implementation, local GREEN and acceptance pending. E0 remains 100%.**

## October 18, 2026 — Automated GREEN independently verified by user

The user ran the full local verification on `feature/e1a-explore-lesson-contract` after pulling the GREEN commits:

- Focused E1-A tests: **49 passed / 49 total, 2 of 2 test files**.
- Full regression: **1,643 passed / 1,643 total, 121 of 121 test files**.
- `npm run lint`: passed; `npx tsc --noEmit`: passed.
- `npm run build`: passed Next.js 16.3.5 (Turbopack), including TypeScript, optimized compilation and route generation.
- `git status`: clean working tree, synchronized with `origin/feature/e1a-explore-lesson-contract`.

**Automated GREEN checkpoint accepted; E1-A milestone acceptance still requires a user-confirmed smoke test of existing browser behavior.** E1-A adds offline library contracts/fixtures, not visible topic switching. Do **not** expect `circuit-components` to appear as a topic in the current UI. Do not open E1-B implementation or claim E1-A 100% until browser acceptance.

Browser acceptance checklist: `docs/e1a-browser-regression-qa.md`.

## October 18, 2026 — E1-A accepted, E1-B authorized

After 49/49 focused and 1,643/1,643 full local tests across 121 files, clean lint, TypeScript/build and Git, user was asked to verify six browser smoke checks (Explore selection, movement/camera, Apply/Undo, Home, Infographic and Studio). User replied **“yes, done”**, confirming the requested E1-A browser checks. **E1-A is user accepted at 100%.**

Begin E1-B on a new isolated feature branch derived from this accepted E1-A. E1-B must connect the two validated offline educational lessons to the **single authoritative Explore canvas**, with safe route topic resolution, authored teaching and subject-safe controls. No new rendering surface, API integration, paid provider, dependencies, deployment or merges to `main`/`development`. Use RED→local confirmation→GREEN→full regression→browser acceptance.
