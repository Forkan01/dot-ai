# DOT AI — T25-A3-B Guided Lesson Progress and Responsive Student Layout

Status: **T25-A3-B ACCEPTED — 1,434 automated tests and user-confirmed browser acceptance** (October 16, 2026).

## Stable baseline and branch discipline

T25-A3-A was explicitly browser-accepted by the user: **“yes worked, next.”** Its previously verified local automated gate: **1,399/1,399 tests across 109 files**, ESLint, TypeScript, Next.js production build and clean Git. The stable accepted branch remains `feature/t25-a3-student-infographic`. This work occurs only on **`feature/t25-a3-b-lesson-progress`**. Do not merge into `main` or `development` without explicit user approval.

## Learner-first goal

Make the currently supported, validated **Sun and Earth** guided Infographic more readable, navigable and approachable on desktop and narrow phones. Students should see **where they are in a lesson** and what step comes next, without new false astronomical teaching facts, without an AI API call and without replacing existing semantic DOT overlays.

The T24 `InfographicGuideV1` already has authored steps, titles and narration, and the `InfographicGuidePlaybackState` already knows the current step and whether the independent guide clock is playing. Use these **actual validated inputs**, never a second timeline, guessed step labels, background timers or hardcoded “3 steps.”

### B1: Reusable pure step model

Add `lib/studentInfographicLessonProgress.ts` exposing `createStudentInfographicLessonProgress(guide,state)`, a **pure** and strictly validated, detached model projected from the T24 guide/playback. It must:
- Validate using existing `validateInfographicGuidePlaybackState`, preserving T24 input bounds, guide schema and step-index consistency.
- Return one-based `currentStep`, `totalSteps`, current title/narration **copied from the currently selected authored step**, and an ordered `steps` array with `id`, `title`, `number`, status `"past"|"current"|"upcoming"`. “Past” is a position, **not an assertion of having completed learning**.
- Work for manual navigation and animated guide seek/pause/restart; never infer content from local Sun/Earth topic strings when a validated guide exists.
- Fail closed with `RangeError` for malformed, inconsistent guide/state. Preserve original inputs with no mutation, DOM, storage, network or new dependencies.

### B2: Presentation-only student lesson outline

Add `components/StudentInfographicLessonProgress.tsx`: accessible and responsive read-only step outline using the pure model. Its `<ol aria-label="Lesson steps">` displays the real authored titles, highlights exactly one current step with `aria-current="step"`, uses ordinal progress `Step X of Y` and gives screen readers a truthful `<progress aria-label="Lesson step position" value=X max=Y>`. It contains **no new navigation buttons** because the validated T24 `InfographicGuideControls` already owns First/Previous/Next/Last. No duplicate narration card, timeline seek, animation or new editor action.

In `InfographicLivePreview variant="student"` only, include this progress overview when `activeGuide` is nonnull, wired to **`activeGuide.guide` and `activeGuide.playback`**. Place above the existing real `InfographicGuideControls` and `InfographicGuidePlaybackControls`. Do not change their semantics or introduce a second `requestAnimationFrame` loop.

Polish the **existing** student-bottom-card layout for 390×844 viewport: clear spacing, legible 14px+ narration and controls, keyboard-native focus states, bounded `max-height` and independent `overflow-y-auto overscroll-contain`, with the fixed student nav unobscured. Leave the existing `InfographicOverlay`'s viewport-derived T24 semantic node positions/typography alone in B; avoiding overlay collisions is a real-browser visual-acceptance check, not something static markup can prove.

### Compatibility and exclusions

- **The default authoring variant stays unchanged.** Existing `/studio` Editor/Infographic Demo, Undo/Redo, JSON Import/Export and provider-preview functions remain available. No lesson outline on the default authoring view.
- The two actual DOT particle/relationship canvases and independent DOT/guide clocks, unchanged T24 guide copy/validated steps, responsive geometry, semantic DOM overlay, reduced motion and Home/Explore remain intact.
- No arbitrary topic generation, API integration, database, scene persistence, accounts, third-party packages or saving user progress in B. “Progress” represents current step location only, not quiz mastery/completion.
- Do not add any CSS-only scaled canvas layer or alter T24 guide state validation/timing.

## Test-first milestones

**RED:** Commit pure typed model placeholder and a semantic progress component placeholder; `tests/t25StudentInfographicLessonProgress.test.ts` exercises real T24 guide/state, ordinal model, navigation/animation consistency, validation, no mutation and no network; `tests/t25StudentInfographicLessonUi.test.ts` exercises semantic accessible outline, authored titles, single aria-current, student-only wiring, responsive panel, authoring independence, two canvases, guide controls and SSR determinism.

**GREEN:** Only after user's local RED run, implement the tested model and student progress component, connect it to student variant and polish panel spacing. Run focused Vitest, full suite, lint, tsc and build, and require real browser checks. Do not call the milestone complete from code inspection alone.

**Browser acceptance:** `/infographic` starts without an extra progress bar; Start guide reveals the real Step 1 of 3 overview and one current step; Next/Previous and Animate explanation update the current outline correctly, including seek. Mobile layout scrolls without covering nav. Exit guide clears the outline. Independent DOT seek remains independent. `/studio` retains old editor, JSON controls and doesn't display student progress. Home/Explore still work, no console errors.

Specification owner: DOT AI T25. No public deployment or merges without explicit user request.


## October 16, 2026 — T25-A3-B RED checkpoint ready

Created `feature/t25-a3-b-lesson-progress` from accepted T25-A3-A. Committed four new files:

- `lib/studentInfographicLessonProgress.ts`: pure typed `createStudentInfographicLessonProgress(guide,state)` RED placeholder; it returns zero/empty values and **does not implement** validated lesson projection.
- `components/StudentInfographicLessonProgress.tsx`: accessible typed read-only presentation placeholder, intentionally lacking a real outline.
- `tests/t25StudentInfographicLessonProgress.test.ts`: **18 unit tests** using the real authored T24 three-step guide and real `InfographicGuidePlayback` reducer to assert current-step model, correct titles, manual and animated progress, extra or single step, validation, immutability and no network calls.
- `tests/t25StudentInfographicLessonUi.test.ts`: **17 SSR/source tests** for step outline/progress accessibility, exactly one current step, responsive horizontal overflow, source-truth wiring, student-only condition, no extra interactive actions, default authoring unchanged, two canvases, guide controls and independent original RAF scheduler.

**35 new RED tests across 2 new files**. Previously verified T25-A3-A full suite: **1,399 tests across 109 files**; projected future B GREEN target **1,434 tests across 111 files**, *not yet observed*. Existing `components/InfographicLivePreview.tsx`, `StudentInfographic.tsx`, T24 guides, playback/timeline and UI are unchanged at RED.

### User's local RED gate (Windows PowerShell)

Stop the development server if it is running (Ctrl+C); then:

```powershell
git fetch origin
git switch --track origin/feature/t25-a3-b-lesson-progress
npx vitest run tests/t25StudentInfographicLessonProgress.test.ts tests/t25StudentInfographicLessonUi.test.ts --reporter=dot *> "$env:TEMP\dot-a3b-red.log"
Select-String -Path "$env:TEMP\dot-a3b-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

Expected: meaningful failures because the RED model and read-only component are intentionally incomplete, while existing T24 baselines still pass. The focus suite should collect all 35 tests, but test totals and failures **must be taken from local output**. Do not paste large failure traces. On an already-checked-out B branch use `git switch feature/t25-a3-b-lesson-progress` and `git pull --ff-only` instead of `--track`.

After the user provides RED output, implement a small GREEN change and reverify the full suite, lint, TypeScript, production build and real browser guide/navigation. No feature merge or external AI use is authorized.


## October 16, 2026 — RED observed; GREEN code ready for user's local checks

User's PowerShell summary from the two new focused RED suites was **2 failed files, 25 expected failures and 10 passes (35 total)**. This confirms intentional gaps in the pure adapter, semantic outline, and student wiring. The original A3-A 1,399-test GREEN baseline was verified in the previous milestone.

Implemented on isolated `feature/t25-a3-b-lesson-progress`:

- `lib/studentInfographicLessonProgress.ts` now validates `InfographicGuideV1` and its independent guide playback with the **existing** `validateInfographicGuidePlaybackState`; returns one-based current index, total step count, current source title/narration and cloned ordered per-step `past/current/upcoming` presentation metadata. No new T24 guide schema, clock, network or storage.
- `components/StudentInfographicLessonProgress.tsx` renders a read-only ordered `<ol aria-label="Lesson steps">` containing authored titles and exactly one `aria-current="step"`, plus an accessible native `<progress>` for *step position* (not learning mastery), with a horizontally scrollable narrow-screen layout and no new buttons or animation controls.
- `components/InfographicLivePreview.tsx` imports and renders the outline only when **`isStudent && activeGuide`**, using the real `activeGuide.guide` and `activeGuide.playback`. It remains absent until Start guide and in the legacy authoring view. Adjusts only the student panel's responsive max-height/overscroll styling, keeping GuideControls, GuidePlaybackControls, semantic overlay, both canvas layers, RAF and DOT timeline unchanged.
- No modifications to `StudentInfographic.tsx`, T24 guided demo, step validation, clocks or Engine Lab components. No merges/deployments or provider calls.

**Pending automated GREEN**: The focused suite should now be **35/35**, and the full regression target is **1,434/1,434 across 111 test files** (projected from the prior verified 1,399/109 baseline, not yet observed). Full Vitest, lint, TypeScript, production build and clean Git must still be verified by user's Windows environment. After automated GREEN, follow `docs/t25-a3-b-browser-qa.md` for actual animation/navigation/mobile and Engine Lab behavior.

### Local GREEN commands

```powershell
git pull --ff-only
npx vitest run tests/t25StudentInfographicLessonProgress.test.ts tests/t25StudentInfographicLessonUi.test.ts --reporter=dot *> "$env:TEMP\dot-a3b-focused.log"
Select-String -Path "$env:TEMP\dot-a3b-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npx vitest run --reporter=dot *> "$env:TEMP\dot-a3b-full.log"
Select-String -Path "$env:TEMP\dot-a3b-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```

If any gate fails, fix it on this B feature branch and rerun before claiming completion. Do not alter `main`/`development` without user's explicit approval.

 
## October 16, 2026 — Locally verified GREEN milestone

The user pulled `47c9bad` on the tracking `feature/t25-a3-b-lesson-progress` branch and supplied the following PowerShell results:

- Focused `t25StudentInfographicLessonProgress` and `t25StudentInfographicLessonUi` suites: **35/35 tests passed in 2/2 files**.
- Full regression suite: **1,434/1,434 tests passed in 111/111 files**.
- `npm run lint`: **passed** without errors.
- `npx tsc --noEmit`: **passed** without errors.
- `npm run build`: **passed** using Next.js 16.3.5, with successful compilation, TypeScript and static-page generation; `/`, `/explore`, `/infographic`, `/studio` and the existing API routes remained in the route manifest.
- `git status`: current branch tracking `origin/feature/t25-a3-b-lesson-progress`, **working tree clean**.

**Conclusion: T25-A3-B automated GREEN accepted.** Live browser verification remains pending, especially Start Guide → Next/Previous → Animate explanation/seek → step-outline synchronization, independent DOT particle timeline, mobile scrolling, Exit Guide, and original Engine Lab authoring. Follow `docs/t25-a3-b-browser-qa.md`. No further source changes were indicated by these results; do not merge to `main`/`development` without explicit user authorization.


## October 16, 2026 — Browser acceptance confirmed by user

User explicitly reported **“T25-A3-B browser verification passed. All five lesson progress, playback and regression checks worked. Continue to the next DOT AI milestone.”** This confirms the five tested areas: guided step outline, manual navigation, animation/seek, independent DOT clock and mobile/Engine Lab regression. It does not establish an itemized independent audit of every point in the longer QA checklist. The earlier local GREEN gate was **35/35 targeted, 1,434/1,434 full tests in 111 files**, lint, TypeScript, production build and clean synchronized Git. **T25-A3-B complete.** Next milestone is T25-B contextual follow-up grounded in actual scenes with no implicit provider/API costs or edits; begin in a separate feature branch. No merge to main/development without explicit approval.
