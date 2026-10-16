# DOT AI — T25-A3 Student Infographic Learning Surface v1

Status: **T25-A3-A ACCEPTED — 1,399/1,399 automated tests and user-confirmed browser acceptance** (October 16, 2026).

## Accepted baseline

T25-A1 student Home and routes, T25-A2-A scene-linked Explore inspector and T25-A2-B zoom/pan/framing are accepted by the user in real browsers. T25-A2-B automated baseline: **1,378/1,378 tests**, ESLint, TypeScript and production Next.js build passed, clean Git. The user confirmed all five browser camera and regression checks worked. Preserve previous stable feature branch `feature/t25-a2-b-viewport`; start T25-A3 on **`feature/t25-a3-student-infographic`**, never merge to `main` or `development` without explicit user approval.

## Goal

Deliver the next approved student-first product improvement: **Infographic becomes an accessible, readable, step-by-step learning experience by default**. Keep the validated T24 scene, two synchronized display canvases (DOT particle canvas and relationship canvas), semantic DOM overlay, guided teaching playback and animation clocks unchanged.

Current `/infographic` directly renders `InfographicLivePreview` with its full demonstration UI, including the advanced editor toggle and JSON export/import. Those controls are useful to engineers but visually distracting for students. The **existing** `InfographicLivePreview` is shared with `DotWorkspace` and dozens of T24 tests. Treat backward compatibility as the highest constraint.

### T25-A3-A — Learning versus authoring surface

- Add an optional `variant?: "authoring" | "student"` to `InfographicLivePreview`. Default **`"authoring"`** must maintain previous JSX, editor toggle, layout/diagram tools, theme controls, file import/export, and AI proposal workflows in legacy `/studio` without regressions.
- `StudentInfographic` on `/infographic` explicitly renders `<InfographicLivePreview variant="student" />` and retains the existing student navigation with Infographic active. No duplicated content or canvases.
- Student view has a small lesson heading (grounded local **Sun/Earth motion keyframe**), explanatory subtitle, and the **real** existing Start guide action prominent. Guided navigation and teaching animation controls remain available after Start guide. Keep real DOT **Play/Pause**, **Reset** and **Seek timeline** controls as a clearly labeled secondary animation group; the guide and DOT timelines are distinct.
- In `variant="student"`, do **not** render **Edit infographic**, any JSON **Import/Export** controls, status about exporting edits, or authoring/pending approval/AI/repair panels. Hide controls at render time; do not merely set `display:none` or use a nonfunctional overlay. No buttons for unsupported arbitrary AI generation.
- Preserve the same live accessible semantic `InfographicOverlay` content and original 2 real `<canvas>` elements, original particle and guide independent clocks, SSR-safe stable initial state, reduced-motion preference tracking and timeline controls. Do not add a third canvas or duplicate `requestAnimationFrame` loops.
- The learning panel must remain readable on common 390px-wide phones, scroll internally within available height and avoid overlapping with the top student navigation. No authoring controls in the student route; the advanced editing capabilities remain through the **Engine Lab** route.
- Provide visible keyboard focus, native buttons, appropriate accessible regions/group labels, and clear scope language that the keyframe animation is **not** a physically accurate orbital simulation.
- No model/API calls, database, login, saved-scene system, schema migrations, or new dependencies as part of this slice. Future scene-cued questions/lesson database are separate milestones.

### T25-A3-B — Additional lesson polish (future, separately gated)

Once student variant passes tests and browser checks, explore a more spacious guided card, responsive overlay/layer typography, and lesson-level progress narration within the *validated* T24 guide. Do not rebuild the guide, retime clocks or add invented teaching facts.

## Verification gates

**RED:** New `tests/t25StudentInfographicLearning.test.ts` SSR/integration contracts assert default authoring remains intact, student route uses explicit student variant, authoring controls and file I/O are absent from student markup, real guidance and timeline stay, no additional canvas, deterministic server render and no provider calls, and a compact semantically labeled student control panel. During RED, old components remain unchanged; expect focused failures by design.

**GREEN:** After user verifies RED summary, implement the smallest conditional, backward-compatible change; run focused tests, full Vitest, ESLint, `npx tsc --noEmit`, Next.js build, Git status and browser QA. Do not claim automated GREEN or browser acceptance from GitHub source edits alone.

**Live browser:** Open `/infographic`; check local Sun/Earth scene, **Start guide → Next/Previous → Animate explanation**, independently play/seek the DOT timeline, and confirm no authoring/JSON UI. Resize to mobile. Open `/studio`; confirm complete legacy Infographic Demo editor, Import/Export, original Shape Morph playback. Home/Explore remain functional. Explicitly verify no new console errors or unexpected provider/network calls.

No changes to main/development, deployment/publication or paid APIs.


## October 16, 2026 — T25-A3-A RED checkpoint

Created `feature/t25-a3-student-infographic` from the accepted camera branch. New file `tests/t25StudentInfographicLearning.test.ts` has **21 SSR/integration contracts** (not yet run locally). This is one new test file; assuming the previously verified 1,378-test, 108-file A2-B baseline, the *projected* all-GREEN target is **1,399 tests in 109 files**. Treat that figure as projected, not observed.

The RED suite makes student-specific assertions for an explicit optional `variant="student"`, accessible teaching panel with grounded Sun/Earth copy, Start Guide, original independent DOT timeline, no Edit/Import/Export buttons in student mode, and full original default authoring controls and Engine Lab compatibility. It also checks two canvases, semantic DOM, deterministic server rendering and no network calls. Since the existing `InfographicLivePreview` currently ignores a `variant` prop and `StudentInfographic` uses the default editor preview, several tests **should fail as expected**; many legacy guarantees should already pass.

**No change has been made to `StudentInfographic.tsx`, `InfographicLivePreview.tsx`, `InfographicGuideControls`, `InfographicGuidePlaybackControls`, any existing T24 tests or the T24 engine.** This is a safe RED checkpoint; do not mark implementation or GREEN complete.

To verify from Windows PowerShell:

```powershell
# Stop npm run dev with Ctrl+C first.
git fetch origin
git switch --track origin/feature/t25-a3-student-infographic
npx vitest run tests/t25StudentInfographicLearning.test.ts --reporter=dot *> "$env:TEMP\dot-a3-red.log"
Select-String -Path "$env:TEMP\dot-a3-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If the new branch already exists locally, use `git switch feature/t25-a3-student-infographic` and `git pull --ff-only`. RED should show failing tests; provide only the `Test Files`/`Tests` summary, not the full stack traces. Once RED is observed, implement a minimal backward-compatible optional `variant` with all legacy components intact; then full Vitest/lint/tsc/build and real browser checks. Do not merge or call providers.


## October 16, 2026 — RED observed; student GREEN source committed

User checked out `feature/t25-a3-student-infographic` and ran the 21-test focused suite with an outside-repository temp log. Windows PowerShell summary explicitly showed **7 expected RED failures and 14 passes** (one failed test file). The failure source was intentional: the student route previously reused the default engineering demo without a learning-specific variant.

GREEN implementation is committed (not yet locally verified):

- `components/StudentInfographic.tsx` explicitly requests `<InfographicLivePreview variant="student" />`.
- `components/InfographicLivePreview.tsx` adds a fully optional `variant?: "authoring" | "student"` with **`"authoring"` the default**. Old /studio code still uses the default authoring JSX, including `Edit infographic`, file import/export, advanced editor/AI proposal/layout tools, all existing play/seek controls and both canvases.
- Student mode shows a bounded, internally scrollable and accessible learning region with a truthful local Sun/Earth keyframe lesson heading and prominent **Start guide** action. Real T24 guide navigation, independent teaching playback, rendered semantic DOM and DOT timeline remain reused, not recreated. Student mode structurally omits editing toggle, JSON file controls/export message and advanced editor/repair/AI UI. A labeled DOT animation group visibly distinguishes the independent timeline.
- The two underlying canvas layers, existing live RAF clock scheduler, guide components and DOT object identities are left intact; no new data provider, DB, persistence or dependencies.
- Static code checks confirm 21 focused tests still present, only one instance of the canvas pair and guide controls, and student explicit-variant/default-authoring guards. These are **not execution results**.

Run on the checked-out feature branch:

```powershell
git pull --ff-only
npx vitest run tests/t25StudentInfographicLearning.test.ts --reporter=dot *> "$env:TEMP\dot-a3-focused.log"
Select-String -Path "$env:TEMP\dot-a3-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npx vitest run --reporter=dot *> "$env:TEMP\dot-a3-full.log"
Select-String -Path "$env:TEMP\dot-a3-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```

**Projected, not observed:** focused **21/21**, full **1,399/1,399** tests in 109 files based on the accepted A2-B baseline. If any failure occurs, fix it on this branch before claiming GREEN. After local automated GREEN, perform real browser acceptance via `docs/t25-a3-a-browser-qa.md` and verify the full legacy Editor route. Do not merge into `main` or `development` without explicit approval.


## October 16, 2026 — Local automated GREEN confirmed

User pulled commit `5a18b3d` on `feature/t25-a3-student-infographic` and provided Windows PowerShell logs confirming:

- Focused `tests/t25StudentInfographicLearning.test.ts`: **21/21 tests passed**, 1/1 file.
- Full Vitest regression: **1,399/1,399 tests passed** across **109/109 files**.
- `npm run lint`: **passed** without diagnostic output.
- `npx tsc --noEmit`: **passed** without diagnostic output.
- `npm run build`: **passed** on Next.js 16.3.5 (Turbopack). Generated static `/`, `/explore`, `/infographic`, `/studio`; kept existing API routes.
- `git status`: current branch `feature/t25-a3-student-infographic`, synchronized with origin, **working tree clean**.

**T25-A3-A automated GREEN is confirmed, not yet browser accepted.** Continue to `docs/t25-a3-a-browser-qa.md`: visually verify Step 1 of 3, Next/Previous, Animate explanation, independent DOT timeline, responsive scroll and preserved Engine Lab editing and JSON file transfer. Only user-observed real browser interactions can close the acceptance gate. No engine or application code change is indicated by these clean logs, and no feature merges are authorized.


## October 16, 2026 — T25-A3-A browser acceptance confirmed

User replied **“yes worked, next”** immediately after the T25-A3-A browser checklist, confirming the student-first Sun/Earth Infographic presentation, guided explanation/playback, independent DOT timeline, and Engine Lab regression checks they performed were successful. Do not claim a per-item detailed log of all eight checklist points beyond the user's overall acceptance. Previous verified automated gate remains **21/21 focused; 1,399/1,399 full suite in 109 files**, lint, TypeScript and Next.js production build passed and clean Git. No UI workaround was required. **T25-A3-A complete.**

Next: T25-A3-B, additional lesson progress and responsive student presentation polish on a **new** feature branch, with no changes to T24 guide validation, clocks, particle or relationship canvases. Preserve this accepted branch; don't merge to `main`/`development` without explicit user approval.
