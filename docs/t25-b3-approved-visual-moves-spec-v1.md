# DOT AI — T25-B3 Explicitly Approved Scene Moves v1

Status: **T25-B3 ACCEPTED — 1,554 automated tests and user-confirmed browser verification** (October 16, 2026).

## Accepted source and boundaries

T25-B2 preview-only visual follow-ups were **browser-accepted** by the user following their five interaction/regression checks. Baseline verified locally: **1,517/1,517 Vitest tests across 115 files**, ESLint, TypeScript, Next.js 16.3.5 production build and clean Git. Preserve the accepted `feature/t25-b2-visual-followup-proposals` branch and work solely on **`feature/t25-b3-approved-visual-moves`**. Do not merge to `main`/`development` without explicit permission.

The user approved continuing to the next development milestone, not an unreviewed broad feature rewrite. This B3 milestone implements ONLY student-authorized repositioning of one selected, already-existing DOT object using the bounded, validated B2 preview. No generation, add/delete, arbitrary AI, server calls, implicit persistence, undo subsystem, or automatic changes.

## Full safety contract (preview → explicit Apply → canvas revalidation → one edit)

1. **B2 remains preview-only.** Keep `components/StudentVisualFollowUpProposal.tsx` read-only and its B2 regression test `never displays an Apply or scene mutation control` passing. Expose an **optional, typed `onProposalChange` callback** that reports a new preview or cleared preview to its parent. Existing uses without this callback remain unchanged, no Apply is embedded inside B2.
2. **Separate B3 approval surface:** Add `components/StudentVisualMoveApproval.tsx`. It displays the B2 proposal before/after summary, a visibly named **Apply previewed change** button only for a *current* non-destructive proposal, and **Discard proposal**. Both keyboard and mobile accessible. No unsolicited apply and no auto-submit on preview. When selection/geometry changes, disable/withdraw Apply and show “Scene changed — preview again.” If the learner discards, clear pending proposal. Show a status message only after real canvas confirmation.
3. **Pure approval gate:** Add `lib/studentVisualMoveApproval.ts`, with `approveStudentVisualMoveProposal(proposal, context, explicitlyApproved)` (explicit true required) and `validateStudentApprovedVisualMove(approval, currentContext)`. Reuse the B2 `isStudentVisualFollowUpProposalCurrent` trust boundary and canonical B1 scene fingerprint. Copy only selected real `objectId`, `from` and normalized `to`, sourceContextKey and instruction. Strictly reject stale/forged/missing context or plan, out-of-range or mismatched source, wrong object, wrong type and unapproved calls with `RangeError`. Never mutate caller inputs, no API, DOM, local storage, timers or side effects.
4. **Canvas-level race defense is mandatory:** Extend **existing** `SolarSystemCanvas` only with an optional `approvedVisualMoveCommand` prop containing a monotonically increasing revision and the approved plan, and a status callback. On receipt, **reconstruct actual B1 context from the canvas's live `previewRef.current.scene.objects`, `selectedObjectRef.current`, and actual `getPreviewObjectProperties`** and re-run `validateStudentApprovedVisualMove` before modifying any targets. Reject if pointer dragging, canvas unavailable, selection switched, scene/coordinates changed, or command has invalid revision. **Do not trust the last published parent React state** as proof of freshness.
5. On valid explicit approval, reuse the existing T14 `setPreviewObjectProperties(preview, objectId, {x,y}, canvas.width,canvas.height)`, `retainEditorCounters`, `pauseForEditing`, `refreshSequenceBaseline`, `beginDotTransition`, and existing `onSceneChange` plus `onPropertiesChange` callbacks. Preserve dot IDs, shape, scale, rotation, group ownership and current particle x/y; only target coordinates change. No second canvas/renderer or new RAF clock. A repeated render or duplicate command revision cannot apply the same proposal twice.
6. **UI status truth:** On approval click, show *pending application* until **canvas** calls confirmed success; only then may show “Applied”. Failed/stale statuses must be honest; never claim applied just because the React button was clicked. Revalidate/stale suppress during scene updates. A new preview should reset any previous approval feedback.
7. Scope stays local and ephemeral: no network, API keys, provider charges, database/persistence, collaborative editing, undo history, or public rollout.

## RED → GREEN gates

**RED:** Typed placeholders for the pure approval gate and separate approval surface; focused tests for valid explicit approval, missing-click refusal, stale/tampered/mismatched source selection, revalidation after geometry movement, detached plan, duplicate revision protection and zero side effects. SSR/source tests ensure B2 preview still cannot apply, B3 approval absent until a real preview, UI uses current B1 context, canvas reads *live internal scene* before T14 edits, preserves one canvas and original B1/B2, Infographic and Studio routes. Add a canvas-level pure helper if it improves ease of testing, but no new planner/physics.

**GREEN only after user supplies RED logs:** Implement the gate, B3 approval component, optional B2 callback, guarded canvas command, and StudentExplore wiring on this feature branch. Have the user run focused/full Vitest, ESLint, TS, production build and clean Git, then live browser QA for preview → apply, exact scene movement and selected properties, stale rejection, discard, duplicate-click protection, original Earth Move button and B1/B2 regressions.

**Browser acceptance** is indispensable: tests cannot establish real pointer timing, React state publishing, canvas dot interpolation or keyboard/mobile layout. Only confirm acceptance after user's observations. No merge, live API calls or deployment is permitted.

 
## October 16, 2026 — RED checkpoint prepared

Created a new branch **`feature/t25-b3-approved-visual-moves`** directly from the accepted B2 feature branch. Files added:

- `lib/studentVisualMoveApproval.ts`: typed intentionally failing placeholders for **`approveStudentVisualMoveProposal(proposal,context,explicitlyApproved)`** and **`validateStudentApprovedVisualMove(approval,currentContext)`**; no effective approval or edit.
- `components/StudentVisualMoveApproval.tsx`: typed separate approval UI placeholder with context, pending preview, callback, discard and status; no real button or mutation yet.
- `tests/t25ApprovedVisualMoveGate.test.ts`: **21 tests** for explicit consent, legitimate B2 proposal, actual source and destination coordinates, mismatch/stale/tamper rejection and pure detached approval; revalidation after live selected or unrelated object movement.
- `tests/t25ApprovedVisualMoveUi.test.ts`: **16 tests** for separate Apply/Discard UI, stale disablement, truthful status, optional B2 preview callback, StudentExplore wiring and internal canvas revalidation/one-revision edit guard, preserving B2 non-destructive component and one original DOT canvas, B1/Infographic/Studio regressions.

**37 tests across 2 new files.** Previously verified baseline: **1,517/1,517 tests across 115 files**. Projected future all-GREEN target: **1,554 tests across 117 files** (**not yet observed**). Existing `SolarSystemCanvas.tsx`, `StudentExplore.tsx`, B2 preview-only UI and previous engines are **unchanged during RED**. Do not try to use B3 Apply yet: no such action exists in the working UI.

### User's Windows PowerShell RED check

Stop `npm run dev` with Ctrl+C if running. Then execute:

```powershell
git fetch origin
git switch --track origin/feature/t25-b3-approved-visual-moves

npx vitest run tests/t25ApprovedVisualMoveGate.test.ts tests/t25ApprovedVisualMoveUi.test.ts --reporter=dot *> "$env:TEMP\dot-t25b3-red.log"

Select-String -Path "$env:TEMP\dot-t25b3-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

The new focused suites **should fail intentionally** because the approval boundary and UI are RED stubs. Report the two or three short summary lines only, not the full failure stack. If a local branch of the same name is already checked out, use `git switch feature/t25-b3-approved-visual-moves` then `git pull --ff-only` instead of repeating `--track`.

After the user supplies RED results, implement the smallest safe GREEN with canvas-side validation and a real click-triggered Apply. Then local focused/full Vitest, lint, TypeScript and production build, clean Git, and **actual browser acceptance** are required. In particular, confirm that **Preview change alone does not move dots** and that the browser's **Apply previewed change** does move the selected existing object while preserving particle IDs and all previous controls. No merge, API calls or deployment authorized.

 
## October 16, 2026 — RED confirmed and GREEN source implementation ready for local verification

The user checked out `feature/t25-b3-approved-visual-moves` on Windows and ran the two focused RED suites: **2 failed files, 26 expected failures and 11 passes (37 tests)**. This is the verified intentional RED gate.

B3 GREEN has now been committed only to the isolated B3 feature branch, without merging the previously accepted B2/B1 work:

- `lib/studentVisualMoveApproval.ts`: strictly pure `approveStudentVisualMoveProposal` requires **literal true** consent and calls B2's current-plan checker; `validateStudentApprovedVisualMove` rebuilds the proposed move from the real current B1 context and compares object ID, original/target X/Y, command and source fingerprint, rejecting stale or modified approvals and returning detached geometry.
- `components/StudentVisualMoveApproval.tsx`: separate keyboard-native accessible **Apply previewed change** and **Discard proposal** controls for **only a current B2 proposed move**. No Apply if absent/stale. Shows real before/after coordinates and status, no automatic approval or request.
- `components/StudentVisualFollowUpProposal.tsx`: retains the previously accepted **read-only B2 preview and no embedded Apply button**; adds an optional `onProposalChange` notification on actual user input/submit events only, so the parent can receive or clear a current preview without changing the DOT scene.
- `components/StudentExplore.tsx`: owns ephemeral candidate/approval state, a monotonic approval revision and synchronous duplicate-submit guard; connects B2 preview, the separate B3 consent UI and the one original T14 scene canvas, and records **pending** until the canvas reports success or rejection. Discard has no scene effects.
- `components/SolarSystemCanvas.tsx`: adds an **optional** revisioned `approvedVisualMoveCommand` prop and confirmation callback. The effect checks live `previewRef.current.scene.objects`, `selectedObjectRef.current` and actual `getPreviewObjectProperties`, then rebuilds the canonical B1 snapshot and uses `validateStudentApprovedVisualMove` BEFORE T14 `setPreviewObjectProperties` touches any DOT targets. Rejects stale/forged, duplicate revision, missing canvas or drag, and preserves dot ownership/shape/scale/rotation and old animation loop. On a real accepted move it reuses existing `retainEditorCounters`, `pauseForEditing`, `refreshSequenceBaseline`, `beginDotTransition` and publishes `onSceneChange` plus `onPropertiesChange` before the **Applied** status. Selection effect ordering was reviewed to avoid a same-render selection race; dragging and the existing Move Earth preset now publish updated scene object geometry when finished, ensuring subsequent new previews use the live canonical scene.
- `docs/t25-b3-browser-qa.md`: human interactive verification for preview, Apply, Discard, staleness, double clicks, post-drag/new preset moves, mobile/keyboard and regression safety.

**Status: GREEN source committed, NOT yet verified.** The projected focused total remains **37/37 in 2 files**, projected full suite **1,554/1,554 in 117 files**, but these numbers must be confirmed by the user's actual Windows test output. Run the full gates before acceptance.

### Local PowerShell GREEN verification

```powershell
git pull --ff-only
npx vitest run tests/t25ApprovedVisualMoveGate.test.ts tests/t25ApprovedVisualMoveUi.test.ts --reporter=dot *> "$env:TEMP\dot-t25b3-focused.log"
Select-String -Path "$env:TEMP\dot-t25b3-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npx vitest run --reporter=dot *> "$env:TEMP\dot-t25b3-full.log"
Select-String -Path "$env:TEMP\dot-t25b3-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```

If any check fails, fix only on this feature branch and repeat verification. After automated GREEN, the user must complete `docs/t25-b3-browser-qa.md` and report whether true canvas Apply/Discard, live geometry, original B1/B2/Studio and T24 all work. Do not claim browser acceptance from source inspection; no API calls, publishing or merges have been authorized.


## October 17, 2026 — Automated GREEN verified locally

The user pulled the implementation at `195ca4d` onto `feature/t25-b3-approved-visual-moves` and supplied Windows PowerShell results confirming:

- Targeted approval suites (`t25ApprovedVisualMoveGate`, `t25ApprovedVisualMoveUi`): **37/37 passed**, **2/2 test files**.
- Complete Vitest regression: **1,554/1,554 passed** in **117/117 files**.
- `npm run lint`: **passed** with no diagnostics.
- `npx tsc --noEmit`: **passed** with no type errors.
- `npm run build`: **passed** on Next.js 16.3.5 (Turbopack), including compilation, type validation, static app routes `/`, `/explore`, `/infographic`, `/studio` and existing API routes.
- `git status`: **clean and synchronized** with `origin/feature/t25-b3-approved-visual-moves`.

**Automated GREEN is verified.** The remaining milestone gate is actual user-confirmed browser verification of B3 preview → Apply → real particle motion, Discard, stale proposal refusal, post-drag and Move Earth synchronization, keyboard/mobile and legacy T24/Studio/B1/B2 regressions. See `docs/t25-b3-browser-qa.md`. Do not claim browser acceptance yet or merge/deploy without explicit approval.


## October 17, 2026 — User browser acceptance

User explicitly reported **“T25-B3 browser verification passed. All five explicit approval, actual DOT movement, discard, stale-state and regression checks worked. Continue to the next DOT AI milestone.”** This confirms their five compact QA checks (Preview→Apply and real DOT movement, Discard, stale proposal refusal, original Move Earth and mobile/earlier milestone regressions); it is not an itemized independent report of the longer nine-point browser checklist. The previously verified automated gate was **37/37 focused, 1,554/1,554 full tests in 117 files**, ESLint, TypeScript, production Next.js build and clean synchronized Git. **B3 complete.** Next stage B4: a narrowly scoped one-step undo of the last approved move, guarded by actual canvas scene state, with no API, hidden mutations or merge to main/development.
