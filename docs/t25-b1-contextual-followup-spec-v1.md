# DOT AI — T25-B1 Grounded Local Contextual Follow-up Spec v1

Status: **T25-B1 ACCEPTED — 1,480 automated tests and user-confirmed browser checks** (October 16, 2026).

## Accepted baseline and source of truth

T25-A3-B Guided Lesson Progress and Responsive Student Layout is **browser-accepted**, based on the user's explicit confirmation after the five interaction/regression checks. Its verified local automated baseline is **1,434/1,434 Vitest tests in 111 files**, ESLint, TypeScript, optimized Next.js build and clean synchronized Git. The accepted branch remains `feature/t25-a3-b-lesson-progress`.

Start T25-B1 on the new isolated **`feature/t25-b1-contextual-followup`** branch. This follows the approved product target's next phase: **contextual follow-up grounded in selected semantic scene objects, with later controlled/approved scene revisions**. Do **not** merge into `main` or `development` without explicit approval.

## Goal: first genuinely useful follow-up without unpredictable AI or edits

Let a student select a DOT scene object (Sun, Earth, or validated custom shape) and ask a short question about that **actual current object**, using a compact native form and optional prewritten question suggestions under the Explore inspector.

**This B1 slice is intentionally offline and tightly limited.** It is **not** arbitrary chat, an unrestricted science tutor or AI scene creation. We should answer only a few precisely supported context questions, say when an answer is unsupported or live properties aren't available, and never introduce invented coordinates, outside scientific claims or model/API charges. Changing/adding objects based on a response is deferred to T25-B2+ and must require independently validated preview and explicit learner approval; B1 has **no scene-edit actions**.

### Context adapter — `lib/studentSceneFollowUp.ts`

Create a pure `createStudentSceneFollowUpContext(objects, selectedId, properties)` from existing `createStudentExploreLessonState` and canonical `createVisualObject` validation:

- Preserve real object IDs, selected ID, selected `label/shape/role/explanation/question`, and **only live published selected properties**. No authoring defaults as displayed measurements. If there is no selection, no object-related answer can be fabricated.
- Provide deterministic, detached **`contextKey`** containing the **canonical scene objects, selection and live selected properties**. Selection change, scene object addition/removal/edit, and real object coordinate/scale/rotation updates must change the key. No datetime/random hash required.
- Reject malformed objects/duplicate IDs, invalid selected ID, mismatched or nonfinite live props, and an invalid context. Stale selection IDs should not be attached to another object.
- No network, globals, persistence, scene mutation, particle edits or model calls. The adapter is read-only and can be reused for future validated provider requests.

### Supported offline questions and explicit limitations

`answerStudentSceneFollowUp(context, rawQuestion)` returns a detached result:

`{status, question, answer, selectedObjectId, contextKey}` where status is
`"answered" | "unsupported" | "selection-required" | "properties-unavailable"`.

- Exactly these **three** learner intents (case/trim/question-mark tolerant and with specific documented aliases only):
  1. **“What is this object?”** — selected object role and authored description, from `createStudentExploreLessonState`, not invented claims.
  2. **“Where is it?”** — real normalized `X` and `Y` from current `PreviewObjectProperties`, formatted as three decimals; label as *DOT canvas coordinates (0–1), not physical space*; when not yet published respond `properties-unavailable` and do not produce numbers.
  3. **“What should I notice?”** — the selected object's existing authored thought prompt. Make it clear this is an observation prompt, not an inferred answer.
- Unsupported questions, including arbitrary science or physics claims, return an honest `unsupported` explanation. No external inference or silent conversion into another question.
- If no object is selected, respond `selection-required` rather than attributing a sentence to Sun or Earth.
- Reject blank, control character, or overlong input (max 200 characters) with `RangeError`. Inputs must remain literal text (React escaping), never HTML. Supported alias logic must be deterministic and fully unit tested.
- `isStudentSceneFollowUpCurrent(result, currentContext)` rejects inconsistent result/context values and returns false after a real scene or selection change. B1 does not preserve a misleading stale answer after a drag or scene update.

### Explore integration — no second canvas

A small `StudentSceneFollowUp` component receives the *current* validated context plus an explicit user-submitted question. It owns only UI question/answer state. Use a native labeled input, submit button and three keyboard-native suggested question buttons, `role="status"` or `aria-live="polite"` for feedback, and an honest label that only local supported questions work. It must never call an API, start model generation, or dispatch `SceneEditorCommand`/modify particles.

Render in the existing `StudentExplore` inspector **after the Think about it / Properties area and before Move Earth**, using the same live objects, selection and properties as the inspector. Selection switching, pan/zoom, Move Earth and dragging are still independently controlled by the existing canvas. If context changes, previously computed answers must not be displayed under the new object or outdated position (invalidation can be derived during render; no new event/RAF loop). No additional tabs or popups by default. Remain keyboard/mobile usable.

The existing Sun/Earth object list, Understand/Properties tabs, zoom/pan/frame/reset, independent move animation and `/infographic` guide remain intact; the default `/studio` authoring and T24 guide/canvas are untouched.

## Test-driven, cost-safe delivery

**RED:** Commit typed pure-function placeholders and component stub, with new focused tests for real selection and live coordinates, scene snapshot/stale invalidation, supported and unsupported questions, complete validation, SSR input/button markup and **student-only** wiring, no API/scene mutations and legacy route regressions. Existing Explore code must remain unchanged at RED.

**GREEN (only after user confirms local RED):** Implement small pure adapter and controlled UI, connect once to StudentExplore. User verifies focused Vitest, complete regression, lint, `npx tsc --noEmit`, `npm run build`, clean Git. Then test real browser selection, typed question/suggestions, drag-induced answer invalidation, and no model calls.

**Later T25-B2:** Context snapshots in *read-only* proposals, server-side provider opt-in with explicit cost controls and previews of scene change; subsequent apply requires source-revision validation and user approval. No such behavior is authorized by B1.

No public deployment, account/database work, third-party dependencies or feature merges in this milestone.


## October 16, 2026 — T25-B1 RED checkpoint ready

Committed typed **intentionally incomplete** source placeholders and two focused test files on `feature/t25-b1-contextual-followup`:

- `lib/studentSceneFollowUp.ts`: typed context, answer/result status and stale-answer predicates; placeholders intentionally have no real context projection or supported question answers.
- `components/StudentSceneFollowUp.tsx`: placeholder labeled region, with **no** form or real questions yet.
- `tests/t25SceneFollowUpContext.test.ts`: **31 unit contracts** for actual object identity and properties, deterministic scene fingerprint on selection/geometry changes, zero guessing, strict supported/unsupported questions, input validation, stale result suppression, no source mutations/API calls.
- `tests/t25SceneFollowUpUi.test.ts`: **15 SSR/source contracts** for accessible native question form, three suggested questions, polite feedback, bounded input, actual selected-object wiring, no scene-edit capabilities and retention of one Explore Canvas, existing Explore controls, Infographic and Engine Lab.

**46 tests in 2 new files**. Previously verified full baseline was **1,434 tests in 111 files**; projected GREEN target **1,480 tests in 113 files**, **not yet measured**. No changes to `components/StudentExplore.tsx`, existing DOT scene/renderers/AI routes, user-visible Explorer UI or `/studio` were made during RED staging. Expected tests will fail on the deliberate placeholders and missing UI integration.

### User's next local RED verification (PowerShell)

Stop `npm run dev` if running, then:

```powershell
git fetch origin
git switch --track origin/feature/t25-b1-contextual-followup
npx vitest run tests/t25SceneFollowUpContext.test.ts tests/t25SceneFollowUpUi.test.ts --reporter=dot *> "$env:TEMP\dot-t25b1-red.log"
Select-String -Path "$env:TEMP\dot-t25b1-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If already on a local tracking B1 branch, use `git switch feature/t25-b1-contextual-followup` and `git pull --ff-only` instead of another `--track`. Share the two summary lines only; no need for large failure details. Once RED is confirmed, implement the strict offline model and the real student-only panel in a separate GREEN commit, then run the 46 focused checks, full regression, ESLint, TypeScript, production build and browser QA. **Do not mark GREEN or browser acceptance prematurely, and do not merge or publish without explicit consent.**


## October 16, 2026 — RED verified and GREEN implementation awaiting local checks

The user checked out `feature/t25-b1-contextual-followup` on Windows and supplied the targeted RED summary: **2 failed test files; 35 expected failures, 11 passes, 46 tests**. This confirms intentionally incomplete context/answer logic and missing form. The prior T25-A3-B stable baseline was **1,434/1,434 tests in 111 files**, ESLint/TS/Next.js build passed, and user-confirmed browser QA.

GREEN feature code committed, but **not yet tested on user's Windows environment**:

- `lib/studentSceneFollowUp.ts` uses the existing canonical T25 Explore lesson/visual-object validators to construct live read-only scene context, selected object and actual published property snapshots. Its deterministic canonical JSON fingerprint includes scene geometry, stable object IDs, actual selection and live properties. Pure offline `answerStudentSceneFollowUp` strictly accepts three supported question intents (with documented narrow aliases), reports unsupported/selection-needed/property-pending cases, rejects control chars and >200-character questions, and formats real normalized canvas positions. `isStudentSceneFollowUpCurrent` verifies stored result consistency and suppresses an answer when the original scene context is no longer current.
- `components/StudentSceneFollowUp.tsx` is a client-only local form with native labeled bounded text input, Ask button, three explicit suggested question buttons and polite status feedback. State remains local and no fetch/API or scene command is dispatched. A change to source selection/geometry removes the previous answer and shows a clear re-ask notice, without introducing an additional canvas or animation clock.
- `components/StudentExplore.tsx` now projects follow-up context from the **same** `objects`, `selectedObjectId` and `liveProperties` as the tested scene inspector, and places one `StudentSceneFollowUp` inside the existing responsive inspector before Move Earth. The existing zoom/pan/framing, drag, Understand/Properties and linked Infographic route are preserved. All T24/T25-A3 and Studio components remain untouched.
- Browser checklist is at `docs/t25-b1-browser-qa.md`.

**Projected, not yet observed:** focused **46/46**, full **1,480/1,480 tests across 113 files**. Before declaring GREEN the user must run:

```powershell
git pull --ff-only
npx vitest run tests/t25SceneFollowUpContext.test.ts tests/t25SceneFollowUpUi.test.ts --reporter=dot *> "$env:TEMP\dot-t25b1-focused.log"
Select-String -Path "$env:TEMP\dot-t25b1-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npx vitest run --reporter=dot *> "$env:TEMP\dot-t25b1-full.log"
Select-String -Path "$env:TEMP\dot-t25b1-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```

If the targeted tests, full regression suite, lint, TypeScript or Next.js build fail, fix on this feature branch and repeat all gates. Browser QA afterward is mandatory; no merge into `main` or `development`, no paid provider calls or public deployment without separate explicit user approval.

 
## October 16, 2026 — Automated GREEN confirmed on user machine

User pulled the GREEN implementation `8b3e6b2` on `feature/t25-b1-contextual-followup`, ran the two focused Vitest suites and complete verification, and supplied Windows PowerShell results:

- Focused T25-B1 tests: **46/46 passed**, **2/2 files**.
- Full regression suite: **1,480/1,480 passed**, **113/113 files**.
- `npm run lint`: **passed**, with no lint diagnostics.
- `npx tsc --noEmit`: **passed**, with no type errors.
- `npm run build`: **passed** using Next.js 16.3.5 (Turbopack), compiling all student routes `/`, `/explore`, `/infographic`, `/studio` and existing API endpoints.
- `git status`: **clean** on the synchronized tracking branch `feature/t25-b1-contextual-followup`.

**Conclusion: T25-B1 automated GREEN is verified.** Do not claim browser acceptance until user confirms actual Explore selections, offline answers, stale-response invalidation, responsive panel, and Studio/Infographic regressions as described in `docs/t25-b1-browser-qa.md`. Do not merge or publish without explicit user authorization.


## October 16, 2026 — B1 user browser acceptance

User confirmed: **“T25-B1 browser verification passed. All five offline contextual follow-up and regression checks worked. Continue to the next DOT AI milestone.”** This is confirmation of the five compact browser checks (real Earth/Sun identity, live normalized coordinates, observation follow-up, unsupported-question refusal, answer invalidation after movement, and regression behavior as bundled), **not** an independent itemized report of the longer nine-point checklist. Local automated gate was previously verified **46/46 focused and 1,480/1,480 full tests across 113 files**, with ESLint, TypeScript, optimized Next.js production build and clean synced Git. **T25-B1 accepted.** The next work is T25-B2 preview-only visual follow-up planning on an isolated branch, with no implicit scene mutation, public deployment, paid AI calls, or merge to main/development.
