# DOT AI — T25-B2 Offline Visual Change Proposals v1

Status: **T25-B2 ACCEPTED — 1,517-test automated GREEN and user-confirmed browser acceptance** (October 16, 2026).

## Accepted baseline

The user explicitly accepted T25-B1 with all five compact browser follow-up and regression checks passing. Previously verified local automated gate: **1,480/1,480 Vitest tests in 113 files**, ESLint, TypeScript, Next.js 16.3.5 production build, clean Git. Preserve accepted `feature/t25-b1-contextual-followup`. Work only on new **`feature/t25-b2-visual-followup-proposals`** branch. No merges to `main` or `development` without explicit user approval.

## Scope: inspect change before any scene mutation

T25-B1 already answers a very small set of questions about the live selected DOT object, validates the canonical scene/selection/properties, and suppresses stale text when the scene changes. The original T19 text-command parser and T14 object-property engine both work with normalized [0,1] coordinates.

**T25-B2 creates a safe, explicitly user-initiated, OFFLINE visual-change proposal, not an actual scene edit.** Students can request a position change on the selected object and inspect a structured **before/after position card**. There is no "Apply", no mutation of the live canvas, no ghost overlay claiming a change has happened, no animation and no provider call. Applying an explicitly approved validated proposal is a separate future **T25-B3** milestone.

### Supported commands

Limited case- and surrounding-whitespace-tolerant literal grammar (max 200 chars, control characters rejected):

- `Center selected` → normalized `X 0.500, Y 0.500`.
- `Move selected right`, `left`, `up`, `down` → shift selected object by 0.100 in that canvas axis; in Canvas2D Y increases **down**. Reject an out-of-bounds target; never silently clamp or wrap. Use exact floating point validation and round results to 3 decimals for display.
- `Move selected to 0.40 0.60` → two explicit finite decimal normalized coordinates in [0,1], with *exactly two numeric arguments*. No unit conversion, science inference or AI grammar. **No delete/add/scale/rotate** in B2.

Unrecognized instructions fail closed with `"unsupported"`; missing selection with `"selection-required"`, missing live properties with `"properties-unavailable"`, out-of-range coordinates with `"out-of-bounds"`, and no actual coordinate change with `"unchanged"`. A successful `"proposed"` result carries a strictly detached typed move plan with `objectId`, `from`, `to`, `sourceContextKey`, `instruction` and a human-readable summary. Results must never claim that the scene changed.

### Pure model

`lib/studentVisualFollowUpProposal.ts`:

- `createStudentVisualFollowUpProposal(context,instruction)` validates the original canonical B1 snapshot (against current `createStudentSceneFollowUpContext` output) and the submitted command, checks the selected object and **live** properties, and returns a detached bounded proposal without modifying the input context, any scene or dot groups.
- `isStudentVisualFollowUpProposalCurrent(result,currentContext)` is true only for an intact proposed result that matches the complete canonical current B1 scene fingerprint, current selected object and recalculated result; false for stale position, moved other objects, switched selection or tampering. A proposal remains inert even when current.
- Never fake numeric measurements when the selection or live properties are not published. No `fetch`, APIs, data storage, time/randomness or evaluation.

### Learner UI

`components/StudentVisualFollowUpProposal.tsx` integrates under the **existing** B1 question panel and before Move Earth in `StudentExplore`, getting the identical live `followUpContext` from the existing projector:

- Clearly labeled **Preview a visual change** compact region; show supported example buttons `Center selected` and `Move selected right`, plus native labeled input and `Preview change` submit. Only submit clicks calculate anything.
- Accessible live feedback and actual before/after X/Y in a read-only `<dl>`. Explicit `Preview only — no scene changes applied` disclaimer. The proposal disappears or becomes a "Scene changed — preview again" message whenever source geometry/properties/selection change. Do not show an Apply button.
- Do not interfere with B1 question answer/input, selected inspector properties, zoom/pan/framing, drag, original Move Earth, Infographic or Studio. No second canvas/RAF or additional network calls. Mobile inspector scroll remains available.
- Do not apply a proposed change even after a button click in B2. B3 implementation requires separate RED/GREEN, valid source snapshot, preview against renderer, user confirmation and safely controlled apply.

## Test and verification gates

**RED:** Stage typed no-op model and non-interactive UI stub, then focused tests covering supported commands, exact before/after real coords, unknown/out-of-bounds/no-op/missing-live handling, snapshot validation, immutability, staleness and tamper resistance; SSR/source tests for labels, native interaction, read-only preview, absence of Apply/extra canvas/network, StudentExplore wiring and original legacy routes. Do not modify existing Explore or B1 code at RED.

**GREEN:** Only after user supplies actual RED test summary, implement the pure model and student-only UI. Run targeted and full Vitest, lint, `npx tsc --noEmit`, Next.js build, clean Git. Then verify proposal UI, no scene changes, invalidation after dragging/selection, original B1 Q&A, mobile scroll and legacy routes in a real browser. Never claim code-only GREEN or browser acceptance.

No external APIs, secrets, pricing, databases, public deployment or merges in this milestone.


## October 16, 2026 — RED checkpoint ready

Staged on `feature/t25-b2-visual-followup-proposals` from the accepted B1 branch:

- `lib/studentVisualFollowUpProposal.ts`: **typed RED stub** for safe, detached plan output and revalidation with `createStudentVisualFollowUpProposal(context,instruction)` and `isStudentVisualFollowUpProposalCurrent(result,context)`; intentionally unsupported response and no real plan.
- `components/StudentVisualFollowUpProposal.tsx`: **non-interactive RED stub**, existing Explore remains unmodified.
- `tests/t25VisualFollowUpProposal.test.ts`: **23 tests** using actual B1 canonical context and real Earth live property snapshots. Covers bounded deterministic center/directional/explicit coordinate plans, no-op, out-of-bounds, absent selection/live properties, unsupported operations, stale scene and tamper validation, non-mutation and no providers.
- `tests/t25VisualFollowUpPreviewUi.test.ts`: **14 tests** for accessible local preview form, explicit user submit, suggestion buttons, visible no-apply disclaimer and before/after data, single Explore canvas/inspector, original B1 question support, no API or legacy route regressions.

**37 new tests in 2 files.** Accepted B1 baseline: **1,480/1,480 tests in 113 files**. Projected B2 all-GREEN target: **1,517 tests across 115 files**, **not yet observed**. Existing `StudentExplore.tsx`, `StudentSceneFollowUp.tsx`, B1 context/answer logic, DOT engine, T24 and Studio remain unchanged at RED.

### User's local RED verification (Windows PowerShell)

Stop the development server with Ctrl+C if needed. Then:

```powershell
git fetch origin
git switch --track origin/feature/t25-b2-visual-followup-proposals
npx vitest run tests/t25VisualFollowUpProposal.test.ts tests/t25VisualFollowUpPreviewUi.test.ts --reporter=dot *> "$env:TEMP\dot-t25b2-red.log"
Select-String -Path "$env:TEMP\dot-t25b2-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

The tests **should intentionally fail** since the planner and preview UI are RED stubs; share the summarized output, not the full stack trace. If this branch is already local use `git switch feature/t25-b2-visual-followup-proposals` and `git pull --ff-only`. After actual RED verification, implement the smallest reliable preview-only GREEN code and retest focused/full Vitest, lint, `npx tsc --noEmit`, Next.js build and real browser. Do not merge or deploy without approval.

 
## October 16, 2026 — RED observed; preview-only GREEN committed

User's Windows PowerShell log on the `feature/t25-b2-visual-followup-proposals` branch confirmed **2 failed test files, 29 expected failures, 8 passes (37 tests)**. This is the intended RED milestone.

GREEN implementation on this same isolated branch is now committed; local GREEN has **not** yet been run:

- `lib/studentVisualFollowUpProposal.ts`: bounded offline grammar for `Center selected`, directions left/right/up/down by 0.100 normalized units and explicit `Move selected to X Y` finite decimal targets. Uses the existing B1 strict canonical scene validation; rejects unsupported, absent selection/properties, out-of-bounds and unchanged targets, never clamps silently. Successful proposal holds a detached object ID/source fingerprint and original/proposed positions; no particle or scene mutation. `isStudentVisualFollowUpProposalCurrent` recomputes and checks the entire original proposal to reject stale/altered values.
- `components/StudentVisualFollowUpProposal.tsx`: user-submitted read-only visual preview. Native instruction form, suggested-fill buttons, `Preview change` action, polite feedback and two-column before/after `<dl>`. Explicit **Preview only — no scene changes applied** disclaimer, no Apply control, no API/scene command, and stale result suppression.
- `components/StudentExplore.tsx`: renders a single preview panel using **the same real `followUpContext`** immediately after the previously accepted B1 offline Q&A and before the existing Move Earth control. Retains one original canvas, selection, camera controls and other Explore actions.
- `docs/t25-b2-browser-qa.md`: browser verification covering change preview, non-destructive behavior, out-of-bounds/unsupported cases, scene fingerprint invalidation, mobile keyboard input and all older route regressions.

**Not yet verified locally:** focused **37/37**, full **1,517/1,517 tests in 115 files** are *projected targets* from the prior verified B1 1,480-test baseline. Require actual local reports for focused/full Vitest, ESLint, TypeScript, production build and clean Git, followed by observed real-browser acceptance. Do not merge to `main` or `development` without explicit approval.

### Next Windows PowerShell checks

```powershell
git pull --ff-only
npx vitest run tests/t25VisualFollowUpProposal.test.ts tests/t25VisualFollowUpPreviewUi.test.ts --reporter=dot *> "$env:TEMP\dot-t25b2-focused.log"
Select-String -Path "$env:TEMP\dot-t25b2-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npx vitest run --reporter=dot *> "$env:TEMP\dot-t25b2-full.log"
Select-String -Path "$env:TEMP\dot-t25b2-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```

If any gate fails, fix this B2 branch and rerun those checks before claiming GREEN.

 
## October 16, 2026 — Locally verified automated GREEN

The user pulled `dbee715` onto `feature/t25-b2-visual-followup-proposals` and provided local Windows PowerShell logs confirming:

- Focused `t25VisualFollowUpProposal` and `t25VisualFollowUpPreviewUi` suites: **37/37 passed in 2/2 files**.
- Full Vitest regression suite: **1,517/1,517 passed in 115/115 files**.
- `npm run lint`: **passed**, no lint errors.
- `npx tsc --noEmit`: **passed**, no TypeScript errors.
- `npm run build`: **passed**, Next.js 16.3.5 (Turbopack), successful production compile, TypeScript checks, static routes `/`, `/explore`, `/infographic`, `/studio` and existing server API routes.
- `git status`: **clean** and synchronized with `origin/feature/t25-b2-visual-followup-proposals`.

**T25-B2 automated GREEN is verified, but live browser acceptance is still pending.** The user should inspect the read-only before/after preview for selected objects, confirm previewing does not move DOT particles or create edits, test invalidation after a drag or new selection, mobile form accessibility and B1/Infographic/Studio regressions. See `docs/t25-b2-browser-qa.md`. No merge to `main` or `development` without explicit user approval.

 
## October 16, 2026 — User browser acceptance confirmed

The user reported: **“T25-B2 browser verification passed. All five visual proposal, non-destructive preview, stale-state and regression checks worked. Continue to the next DOT AI milestone.”** This is confirmation of the five compact browser checks, not an item-by-item independent audit of the eight-point extended checklist. The previously verified local automated gate was **37/37 focused, 1,517/1,517 full tests across 115 files**, ESLint, TypeScript, Next.js production build and a clean synchronized feature branch. **T25-B2 complete.** Next stage: T25-B3, separate explicitly authorized, stale-safe application of previously previewed position changes through the existing T14 canvas property-edit path. No paid API, public deployment, or merge without approval.
