# DOT AI — T25-B4: One-Step Undo for Explicitly Approved Moves

Status: **RED milestone scoped; RED tests and implementation pending** (2026-10-17).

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
