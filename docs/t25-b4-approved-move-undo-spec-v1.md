# DOT AI — T25-B4: One-Step Undo for Explicitly Approved Moves

Status: **T25-B4 ACCEPTED — verified automated GREEN and user-confirmed browser acceptance** (2026-10-17).

## Accepted baseline

T25-B3 explicit Apply/Discard moves are **browser-accepted** per the user's confirmation of all five compact checks. The last observed automated verification was **1,554 / 1,554 tests over 117 files**, lint, `tsc --noEmit`, Next.js production build and clean Git. B3 acceptance documentation is recorded on `feature/t25-b3-approved-visual-moves`. Start the next isolated branch **`feature/t25-b4-undo-approved-move`** from that accepted baseline.

## Narrow user-facing goal

After a student explicitly applies a B3 move to Sun or Earth, DOT should offer a small accessible **Undo last approved move** action. The user can reverse **only the most recently successfully applied B3 position change**, once. Reversal must use the existing T14 DOT property update and particle transition, not another renderer.

**No automatic rollback, multi-level history, redo, arbitrary drag history, persistence, external AI calls or new scene authoring.** The original B2 preview still does not change the scene; B3 Apply still requires an independent explicit click and canvas verification. Undo must also require an explicit button click and strict validation of the current live canvas before any particle targets change. Other spontaneous scene movement cannot be mislabeled as an approved edit.

### Receipt recorded ONLY after the canvas actually applies

Introduce pure `lib/studentApprovedMoveUndo.ts` functions:

- `createStudentApprovedMoveUndoReceipt(approvedMove, beforeContext, afterContext)` accepts a B3-approved move already validated in the pre-edit context, checks that **only** the selected object's normalized X/Y changed to the *exact intended destination* in the canonical after-context, while other objects, identity, shape, size, rotation, metadata and selection stay identical. Requires live selected properties at both ends. Returns detached `{objectId,from,to,afterContextKey,instruction}` only after the real canvas reports an applied scene.
- `validateStudentApprovedMoveUndoReceipt(receipt,currentContext)` compares the **entire** canonical post-apply context to `afterContextKey` and verifies object ID, source/destination coordinates, bounded normalized coordinates, and immutable scene identity against the actual current context. Rejects malformed, tampered, stale, missing-property, switched-selection and already-used receipts with `RangeError`. Returns a detached validated reverse move `{objectId,to:originalPosition}`. A pure validator cannot independently track replay, so the canvas additionally consumes revisions and clears the receipt on confirmed undo.
- `isStudentApprovedMoveUndoAvailable(receipt,currentContext)` is a safe predicate for the UI: true only when the exact still-current receipt can be undone, otherwise false; never mutates. No network/storage/timers/eval/side effects.

### Canvas must be authoritative

Extend existing `SolarSystemCanvas` with **optional** B4 props `undoApprovedMoveCommand`, `onApprovedMoveUndoReceipt`, `onApprovedMoveUndoStatus`. Leave Studio and older consumers unaffected. After successful B3 move, build the canonical after-context *from the actual updated* `previewRef.current.scene.objects`, real selected ref and `getPreviewObjectProperties`; emit the receipt only when safely constructed, **not** when the React parent merely requested Apply.

A B4 undo command has revision and the receipt. Check **live current scene and selection** again at the canvas boundary, reject while dragging, reject stale/forged/replayed commands, and reuse `setPreviewObjectProperties(...,{x:receipt.from.x,y:receipt.from.y})`, `retainEditorCounters`, `pauseForEditing`, `refreshSequenceBaseline`, `beginDotTransition`, `onSceneChange`, `onPropertiesChange`. Keep each dot's ID, group, current coordinates and shape. No new RAF loop. Publish real success only after the canvas commits, and consume the receipt so the same change cannot be undone twice. Refuse a later Undo after an unrelated drag, selection, object edit, or scripted Move/Return Earth. New successful B3 applications replace the previous single undo receipt.

### Student-facing controls

Add a separate small `StudentApprovedMoveUndo.tsx` section inside the existing Explore inspector **below B3 approval**. It is hidden or explanatory before a successful Apply, offers **one** native `Undo last approved move` button only for a valid current receipt, and uses `role="status"` with polite feedback. It must not include its own preview, B3 Apply button or attempt to set the scene itself. The parent owns one ephemeral receipt, monotonically increasing undo revision, a synchronous duplicate-click guard, and waits for the canvas success or rejection to report applied status. Disabled/stale receipts must display **Scene changed — undo unavailable** without claiming an undo occurred.

Limit this milestone to ephemeral *one-step* reversal of approved position edits. An Undo click after a new B3 Apply should reverse only the latest approved edit; previous history is not preserved. The B1 Q&A, B2 read-only preview, B3 explicit approval, Sun/Earth canvas, camera and guided Infographic + Studio must remain fully operational.

## Test-driven gates

1. **RED:** Typed pure-model and separate UI placeholders with focused tests for valid forward-to-reverse receipt, exact other-object preservation, forged/stale/duplicate rejection, immutability/no side effects, scene identity and selected-object restrictions. SSR/source tests for one-step accessible Undo UI, no Undo before Apply, no Apply in the B2 panel, canvas *live* validation, callbacks only after commit, single renderer and legacy route regressions. **Do not modify the accepted B3 feature source at RED.**
2. **GREEN:** After the user confirms actual RED failures, implement minimal pure receipt logic, canvas receipt/revision plumbing and student-only UI. User runs focused Vitest, full regression, lint, TypeScript, Next.js build and clean Git; if any fail, fix B4 branch only. Actual browser QA must exercise Apply→Undo, inspect coordinates and smooth dot movement, ensure no second undo, discard/no preview undo, selection/drag stale rejection, repeated approvals and mobile+old routes.
3. **Acceptance:** Only after user confirms browser behavior. No merges, database, API keys, paid providers or public deployment without separate approval. Preserve source versioning/immutable semantic scenes and existing DOT particles.


## October 17, 2026 — RED checkpoint prepared

New files staged on isolated `feature/t25-b4-undo-approved-move`:

- `lib/studentApprovedMoveUndo.ts`: intentionally incomplete typed receipt, reverse-plan validator and availability predicate. It currently cannot build a valid receipt or authorize Undo.
- `components/StudentApprovedMoveUndo.tsx`: non-interactive labeled RED UI placeholder. Original B3 canvas and student workspace were **not modified**.
- `tests/t25ApprovedMoveUndoReceipt.test.ts`: **23 unit tests** using the canonical actual Sun/Earth positions and explicit B2→B3 approval to verify exact before/after geometry, entire-scene integrity, no mutation, stale/tampered/incorrect selections and post-undo invalidation.
- `tests/t25ApprovedMoveUndoUi.test.ts`: **17 SSR/source tests** for one-step Undo button, missing/stale receipt refusal, accessible status, independent pure UI, no B2 preview Apply, live canvas receipt capture, duplicate-revision rejection, original T14 DOT movement and previous routes.

**40 new tests in 2 test files.** Previous *observed* stable B3 baseline was **1,554 tests across 117 files**. Projected future GREEN target is **1,594 tests across 119 files**, **not yet run**. The newly introduced unit + UI tests are deliberately RED because both source files are placeholders; the accepted B3 code remains unchanged. Milestone RED preparation estimated **30% complete**, not production progress.

### Local PowerShell RED verification

Stop the dev server if running using Ctrl+C, then run:

```powershell
git fetch origin
git switch --track origin/feature/t25-b4-undo-approved-move

npx vitest run tests/t25ApprovedMoveUndoReceipt.test.ts tests/t25ApprovedMoveUndoUi.test.ts --reporter=dot *> "$env:TEMP\dot-t25b4-red.log"

Select-String -Path "$env:TEMP\dot-t25b4-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

Share just the summary lines. Expected: a mix of intentional failures and passes, not a specific invented count. If the branch already exists locally, use `git switch feature/t25-b4-undo-approved-move` and `git pull --ff-only` instead of `--track`.

After user confirms actual RED output, implement the pure receipt checks and student-only Undo path on this branch. Require focused/full Vitest, lint, `npx tsc --noEmit`, optimized build, clean working tree and real browser QA before claiming GREEN/B4 acceptance. Do not merge `main` or `development` or introduce API charges/persistence without authorization.


## October 17, 2026 — RED observed, GREEN source committed, local verification pending

User's Windows log confirmed the two new RED suites **2 test files failed; 25 expected test failures, 15 passes, 40 total tests**. Correct isolated branch `feature/t25-b4-undo-approved-move` was checked out.

GREEN source committed on that feature branch; **not yet verified by user's local focused/full Vitest, lint, TypeScript, build or browser**:

- `lib/studentApprovedMoveUndo.ts` now creates one-step receipts only for a fully validated B3 approved move, using detached **before and after canonical scene fingerprints** to independently verify precise original/target X/Y and all unrelated scene objects, metadata and selection. The additional `beforeContextKey` field is essential to reject tampered original positions in a center-move receipt; this is a strictly local provenance field, not persisted user data. Receipt validation rejects stale/malformed/mismatched source/target and returns detached reverse geometry. Availability predicate fails closed.
- `components/StudentApprovedMoveUndo.tsx` renders an accessible student-only Undo action with a native click, polite live result and explicit unavailable reasons. It never modifies a scene or makes API calls itself.
- `components/SolarSystemCanvas.tsx` owns the last canvas-minted single-use receipt, only emits it after the actual B3 T14 commit with live updated scene/properties, consumes monotonic undo revisions and checks equality to the canvas-owned receipt plus live canonical context before any T14 mutation. Successful undo reuses existing `setPreviewObjectProperties`, `retainEditorCounters`, `pauseForEditing`, `refreshSequenceBaseline` and `beginDotTransition`; publishes changed scene/properties then truthful canvas completion feedback. Existing selection, drag and Move/Return Earth preset clear any older receipt. No new renderer or RAF.
- `components/StudentExplore.tsx` owns one ephemeral receipt and revisioned Undo request, blocks duplicate click with a ref and waits for real canvas callback. The new control appears below the original B3 consent surface; B1/B2/B3 and existing Studio/Infographic routes are preserved.
- `docs/t25-b4-browser-qa.md` details real browser Undo-after-Apply, single-use, repeated approvals, stale selection/drag/preset, mobile and T24/Studio compatibility.

**Projected GREEN target only:** **40/40 focused** tests across 2 files, **1,594/1,594 full** tests across 119 files. These numbers must be confirmed by the user rather than inferred from source inspection.

### Next local verification (Windows PowerShell)

```powershell
git pull --ff-only
npx vitest run tests/t25ApprovedMoveUndoReceipt.test.ts tests/t25ApprovedMoveUndoUi.test.ts --reporter=dot *> "$env:TEMP\dot-t25b4-focused.log"
Select-String -Path "$env:TEMP\dot-t25b4-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npx vitest run --reporter=dot *> "$env:TEMP\dot-t25b4-full.log"
Select-String -Path "$env:TEMP\dot-t25b4-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```

If a gate fails, fix **this** feature branch and repeat before real browser acceptance.

### E0 — Explore-First Development Strategy transition

The user explicitly asked for the right start point for previously approved E0. **Start immediately after T25-B4 GREEN and browser acceptance, before any new T25-B5/T25-C/T25-D feature work.** E0 is a **safe Git checkpoint + comprehensive engine/branch audit**, which protects the accepted DOT particle and scene code, tests, Infographic and Studio without further developing these paused surfaces. Follow with E1 foundations, E2 Explore completion, E3 interactions, E4 optional gated real AI API, E5 minimal Explore UI, E6 final integration/acceptance. No merge, public release, paid API or fresh branches that change accepted product direction without explicit approval.

 
## October 17, 2026 — First local GREEN run and one test assertion correction

User's PowerShell logs on commit `232f5cc` showed:
- Focused B4 Vitest: **39 passed, 1 failed (40 total; 2 files)**.
- Full regression: **1,593 passed, 1 failed (1,594 total; 119 files)**.
- `npm run lint`, `npx tsc --noEmit`, `npm run build` (Next.js 16.3.5) and clean synchronized Git: **passed**.

The only failed assertion was `tests/t25ApprovedMoveUndoUi.test.ts` in **“wires Undo after B3 approval in the original Explore inspector”**. Its `indexOf("<StudentApprovedMoveUndo")` incorrectly hit the **TypeScript generic type** `useState<StudentApprovedMoveUndoReceipt | null>` at source offset **2940**, rather than the actual **JSX component** `<StudentApprovedMoveUndo\n` at offset **16358**. The B3 approval JSX is at offset **16059**, so the real component ordering was correct. This is a test selector false-positive, not an observed browser or Undo implementation fault.

A **test-only patch** narrows the substring to `"<StudentApprovedMoveUndo\\n"` (the literal JS string representing a tag followed by a newline), preserving strict ordering semantics. No application, particle, canvas, B1/B2/B3 or Infographic/Studio source files were changed in this patch. **Re-run focused and full test suites, lint, TS, build, Git**, then perform B4 browser QA. Do not label B4 GREEN or accepted until independently confirmed by the user's local and browser output.

 
## October 18, 2026 — Full automated GREEN verified locally

User confirmed Windows PowerShell verification on the B4 feature branch after the final test-selector correction:
- Focused B4 tests **40/40 passing**, 2/2 files (previous terminal output).
- Entire Vitest regression suite **1,594/1,594 passing in 119/119 files** (39.89 s).
- `npm run lint`: passed; `npx tsc --noEmit`: passed.
- `npm run build`: successful Next.js 16.3.5 Turbopack optimized build, TypeScript, 7/7 static pages and existing dynamic routes.
- `git status`: clean working tree and synchronized with `origin/feature/t25-b4-undo-approved-move`.

**B4 automated GREEN is accepted. Browser acceptance remains pending.** Perform live Explore Apply→Undo, single-use, stale drag/selection/preset refusal, repeat approvals, mobile/keyboard, Infographic/Studio regressions using `docs/t25-b4-browser-qa.md`. Do not mark B4 fully accepted or begin actual E0 code modifications until the user confirms browser behavior.

 
## October 18, 2026 — T25-B4 accepted; E0 authorized

The user explicitly confirmed: **“T25-B4 browser verification passed. All six checks for Apply, Undo, single-use, latest move, stale-state rejection, and regressions passed. Accept T25-B4 and begin E0 — Explore-First Development Strategy.”**

The preceding Windows verification confirmed **40/40 focused tests** and **1,594/1,594 full tests in 119 files**, passing ESLint, `npx tsc --noEmit`, Next.js production build and clean synchronized Git on `feature/t25-b4-undo-approved-move`.

**Final result: B4 accepted (100%).** Proceed to E0 — safe Git checkpoint and architecture audit — on a **new isolated branch** from accepted B4, without merging into `main` or `development`. Stop expanding the T25 roadmap. Explore Mode is the sole active development priority; Infographic and Studio code, routes and tests are preserved but paused. No deployment, real API spending or new dependencies are authorized merely by starting E0.
