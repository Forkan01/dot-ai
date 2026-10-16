# DOT AI — T25-A2 Explore Learning Workspace Spec v1

Status: **T25-A2-A RED staged; local RED verification pending, no behavior implemented** (October 16, 2026).
Base: T25-A1 **accepted** (1,304/1,304 Vitest across 104 files, ESLint, TypeScript, Next.js build, confirmed browser functional verification). Browser hydration warning was eliminated after removing problematic browser extensions; no app workaround required.

## Vision and scope

Transform Explore from a basic two-object demo into the next step of the approved **student-first visual learning system**. Keep the central live DOT canvas, then explain what was selected: semantic identity, conceptual meaning, a guided next question, and truthful *current* scene properties. Do not mistake dot-based keyframe motion for a real astronomical simulator. Don't expose full studio commands by default.

### A2-A — Educational inspector and accessible scene object selection

- Preserve `/explore` and the existing `SolarSystemCanvas`, interactive pointer drag and Move/Return Earth controls. Its existing `onSceneChange`, `onSelectionChange`, and `onPropertiesChange` callbacks are the **sources of truth**; do not invent DOM-only scene state that could drift from actual objects.
- Build a pure adapter `lib/studentExploreLearning.ts` to derive lesson-facing cards from **validated live `VisualObject[]` and selected `PreviewObjectProperties`**. It returns a copied ordered selection list, selected summary and semantic teaching copy, and real numeric normalized X/Y, scale, degrees for the selected object. Never fabricate selected properties. Known authored IDs `sun`, `earth` can supply curated scientific role/learning prompts; generic objects must use their own actual label and shape with honest generic text.
- Handle no selection with a clear instruction, unknown/stale selected ID safely as no selection, duplicate/invalid visual objects with `RangeError`, and mismatched/nonfinite live object-properties with `RangeError`; no mutation, browser storage, network, external model or DOM APIs in adapter.
- Add keyboard-accessible object selection buttons generated from live scene objects in the inspector (not an image/fake list). Clicking uses the existing T15 `sceneCommand` action `{ type: "select", objectId, revision }`, preserving the core selection and particle animation behavior. Exactly one semantic selected state (`aria-pressed`), or none when no selection.
- Inspector view tabs **Understand** (brief authored explanation and relevant follow-up question) and **Properties** (actual live normalized object center, scale, rotation). Tab switching changes only the inspector, never scene, DOT object identities or timeline. Explain the Sun/Earth scene is a *keyframe illustration, not an orbital physics simulation*.
- Keep learner controls reachable in common desktop and 390 × 844 mobile sizes with managed panel scrolling; do not hide object actions behind hover alone; focus rings, reduced-motion support and native buttons.
- Keep the Home, Infographic and old `/studio` Engine Lab routes and T24 teaching playback intact. No extra canvas element; no schema migrations, database, AI calls, new dependencies or auto save.

### A2-B — Canvas framing and navigation (future, separately gated)

Investigate actual **zoom/pan** and view framing with pointer coordinate correctness and keyboard controls. Do not transform the canvas with CSS until hit-testing/drag coordinates have tests. A2-A must not expose inert zoom buttons.

## Test plan

- RED unit tests for `createStudentExploreLessonState(objects, selectedId, selectedProperties)`: stable copied output from actual scene objects; known educational roles; correct selected live numeric properties; null and stale selection; reordering; unknown object labels; strict validation and no mutation/calls; no physics simulation claims.
- RED integration/SSR tests for object selection controls sourced from live objects and their T15 revisioned selection commands, `Understand`/`Properties` switch, real scene callback wiring, no additional canvas. Preserve all prior 1,304 tests.
- RED should be observed on user's machine before GREEN code. No modification to `StudentExplore.tsx` or existing DOT components during RED. Typed pure adapter stub is intentionally incomplete, and tests must initially fail. Target test count to be established from committed tests; GREEN cannot be claimed until local Vitest, lint, TypeScript and Next build results.

## Branching

A2 branch: `feature/t25-a2-explore-workspace`, forked from accepted `feature/t25-student-ui-foundation`. Work only there, never merge into `main` or `development` absent explicit user approval. Preserve A1 branch as stable checkpoint.

## Rationale

Real scene semantics and reliable input data before decorative inspector features. This creates a reusable foundation for later AI-generated educational scenes and contextual follow-ups while keeping the student interface simple, verifiable and API-cost-free.


## October 16, 2026 — T25-A2-A RED checkpoint ready

- Created `feature/t25-a2-explore-workspace` from the completed, user-accepted `feature/t25-student-ui-foundation`.
- Added typed, intentionally unimplemented `lib/studentExploreLearning.ts` returning only empty placeholder values. This is a RED scaffold, **not** shipped learner behavior.
- Added **20 unit contracts** in `tests/t25ExploreLearningInspector.test.ts` verifying validated actual Sun/Earth scene identities, authored role labels, live coordinates and labels, absent/stale selection, scene order, unknown shapes, invalid and mismatched properties, no mutation/network.
- Added **11 browser-wiring/SSR contracts** in `tests/t25ExploreStudentUi.test.ts` for clickable keyboard object list, scene selection commands, existing callbacks and a two-view inspector, with the original DOT canvas unaffected.
- **31 new tests** across 2 files. Since the previously verified A1 baseline was 1,304 tests in 104 files, the *projected, not verified* A2 GREEN target is **1,335 tests in 106 files**.
- **No changes** to current `StudentExplore.tsx`, `SolarSystemCanvas.tsx`, `DotWorkspace`, existing route UI or lesson data in the RED commit. T25-A1 remains stable and functioning. No paid model calls or database.

First local RED check (stop `npm run dev` with Ctrl+C before switching branches):

```powershell
git fetch origin
git switch --track origin/feature/t25-a2-explore-workspace
npx vitest run tests/t25ExploreLearningInspector.test.ts tests/t25ExploreStudentUi.test.ts
```

Some tests will pass even in RED (unchanged canvas, old Move Earth control, SSR safety), but new semantic inspector and selection wiring tests must fail as expected. User should send just **Test Files / Tests** summary; do not copy all failure traces. If the new branch already exists locally, use `git switch feature/t25-a2-explore-workspace` and `git pull --ff-only` instead.

After observing RED, implement A2-A GREEN with tests and full gate (focused tests, full Vitest, ESLint, TypeScript, Next build, clean Git) and subsequent manual browser QA. Do not treat SSR source tests as evidence of live pointer/key events; those require real browser testing. No merges without user approval.
