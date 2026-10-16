# DOT AI — T25-A2 Explore Learning Workspace Spec v1

Status: **T25-A2-A ACCEPTED — automated GREEN and user-confirmed functional browser QA** (October 16, 2026).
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

 
## October 16, 2026 — Observed RED and completed GREEN source

User attached the terminal output after the exact two focused RED suites. **31 tests collected; 23 expected failures and 8 passes**, across 2 test files. Failures were the intentional empty learning adapter and missing scene-bound inspector controls, not unexpected runtime TypeScript/compiler failures. The full terminal failure trace was extensive and was not necessary beyond the summary.

**GREEN implementation now committed (not yet locally tested):**
- `lib/studentExploreLearning.ts` validates each `VisualObject` using the existing canonical DOT object constructor; detects duplicates and malformed selected IDs; provides authored and factual Sun/Star and Earth/Planet educational roles while handling arbitrary other object labels/shapes generically. Selected live `PreviewObjectProperties` are copied only after strict selected-ID and numeric validation; no inferred/fake coordinates, mutations, storage or network.
- `components/StudentExplore.tsx` uses the actual `SolarSystemCanvas` callbacks `onSceneChange`, `onSelectionChange`, `onPropertiesChange` and the existing T15 `sceneCommand` revisioned `select` mechanism, retaining pointer drag and Move/Return Earth behavior. The Inspector lists scene-owned objects as focusable buttons, offers **Understand** (semantic teaching copy + a question) and **Properties** (real normalized coordinates, scale, degrees), and keeps labels and navigation accessible. `sceneCommand` uses unique revisions even on repeated selections. During transient selected ID changes, mismatched old property snapshots are hidden rather than misattributed.
- Existing `SolarSystemCanvas` and `DotWorkspace` source files are unchanged. No new dependencies, schema migrations, AI calls, database or browser storage.

**Local GREEN verification requested:**

```powershell
git pull --ff-only
npx vitest run tests/t25ExploreLearningInspector.test.ts tests/t25ExploreStudentUi.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Target **31/31 focused** and **1,335/1,335 full tests across 106 files**, projected from prior verified A1 baseline, **not observed GREEN results**. When the log is too long, use `npx vitest run --reporter=dot` for a compact output or save output outside repo and show the last lines. Log any failures, fix on A2 feature branch, and rerun the full gate before claiming completed automated GREEN.

After automated tests pass, perform **actual browser QA**: `/explore` loads Sun and Earth, keyboard object buttons select/focus actual objects, Understand teaches the selected object, Properties displays truthful canvas callback values while dragging/moving, Move Earth animation still works, the panel scrolls on mobile, and `/infographic` plus `/studio` work unchanged. Unit and SSR wiring tests do not prove interactive UI correctness.

No merge into main/development without explicit user approval.


## October 16, 2026 — Automated GREEN gate verified by user

After pulling `f0b3686` on `feature/t25-a2-explore-workspace`, user supplied terminal outputs confirming:

- **31/31 targeted T25-A2-A tests passed across 2 files**.
- **1,335/1,335 total Vitest tests passed across 106/106 files**, with compact dot reporter.
- **`npm run lint` passed** (no ESLint errors).
- **`npx tsc --noEmit` passed**.
- **`npm run build` compiled and generated static `/`, `/explore`, `/infographic`, `/studio` routes successfully.
- **`git status` reported a clean working tree**, on `feature/t25-a2-explore-workspace`, up to date with its origin.
- Vitest printed the previously observed Vite native config-loader/ESM compatibility warning. This is nonblocking and unrelated to the T25 scene inspector.

**Conclusion: T25-A2-A automated GREEN is confirmed.** The enhanced inspector's live mouse, keyboard and responsive behavior is not established solely by unit/SSR tests; perform the manual browser steps in `docs/t25-a2-a-browser-qa.md` and report failures before marking full browser acceptance. Do not merge to `main` or `development` without explicit approval.


## October 16, 2026 — T25-A2-A browser acceptance

User reported **“yes it worked. next”** in response to the documented T25-A2-A manual browser checklist, confirming working enhanced Explore learner interactions. Automated baseline was already **1,335/1,335 tests in 106/106 test files**, ESLint, TypeScript and Next.js build passing with clean Git. Mark **T25-A2-A complete** on this branch, preserving it as a stable checkpoint.

The next separate milestone **T25-A2-B** will add mathematically correct canvas camera zoom/pan/framing with independent rendering and inverse pointer mapping. Start as a RED contract on a new branch; no CSS-only transforms or new expensive AI calls. Do not assume browser QA covered future camera controls.
