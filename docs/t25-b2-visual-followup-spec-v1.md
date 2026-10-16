# DOT AI — T25-B2 Offline Visual Change Proposals v1

Status: **RED specification committed, local RED tests pending; no feature implementation** (October 16, 2026).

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
