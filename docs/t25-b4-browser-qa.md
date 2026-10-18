# DOT AI — T25-B4 Browser Acceptance: One-Step Undo

Status: **T25-B4 accepted — automated GREEN plus user-confirmed browser checks** (2026-10-17).

## Precondition

User must first verify focused 40/40 tests (two B4 files), projected full 1,594/1,594 tests (119 files), ESLint, `npx tsc --noEmit`, Next.js 16.3.5 optimized build and clean branch tracking `feature/t25-b4-undo-approved-move`. Those results are **not yet observed**. Run `npm run dev`, open `http://localhost:3000/explore` and use Properties to inspect the real current Sun/Earth positions.

## Manual checks — B4-1 through B4-8

1. **Before Apply:** Select Earth, inspect its real X/Y. The new `Undo last approved move` area explains Undo requires a successful approval. No Undo action is available for previewing alone or for B2 Discard. The B1 question helper and B2 Preview/B3 Apply controls still work.
2. **Single explicit Apply then Undo:** Preview `Center selected`, check Before/After, click B3 `Apply previewed change`. Only after canvas success, the separate Undo control becomes available with the real original X/Y. Click `Undo last approved move`; Earth smoothly returns to its original X/Y, published Properties update, and status reports `Undone` after actual canvas commit.
3. **Strict single-use:** After successful Undo, the Undo button is gone and cannot be replayed by repeated click, delayed rendering or revisiting the same selection. Zoom and pan must not change scene geometry or generate another receipt.
4. **Another valid approval:** Make a new approved move of Earth, then another approved move. Only the **latest successfully approved move** may be reversed. Undo returns to the position just before the latest move, not to an older starting position. The earlier receipt is overwritten, not stacked.
5. **Staleness:** After a new Apply (with Undo available), drag Earth; the old Undo is unavailable. Repeat and select Sun, drag Sun, or click Move/Return Earth: the previous receipt must be consumed/withdrawn or disabled. It must not reappear merely by selecting Earth again.
6. **Tampering / absence / existing controls:** Preview an unsupported/out-of-bounds instruction, then Discard; none should mint Undo. After a rejected B3 apply, no Undo is invented. Original select/frame/zoom/pan, the B3 stale-proposal rejection and the Move Earth/Return Earth presets still function; a new valid approved move after these can create a new valid Undo.
7. **Accessibility/mobile:** At approximately 390px width the original inspector still scrolls; Undo is keyboard reachable by Tab/Enter/Space with a visible focus indicator, usable button sizes and `aria-live="polite"` status. No second canvas, extra animation loop or auto replay.
8. **Regressions/cost:** The guided Infographic teaching/DOT animation controls and `/studio` Shape Morph/editor, JSON import/export, original B1/B2/B3 behavior remain unchanged. No API calls, persistence, unexpected background requests, hydration errors or console warnings.

Report `B4-1–B4-8 PASS` or the failed item with expected/actual behavior. Source assertions and passing unit tests do not prove the live browser canvas state; don't mark B4 accepted until the user confirms real interactions.

## Next after acceptance

The user has approved **E0 — Explore-First Development Strategy** as the next product-level checkpoint. After browser acceptance of this already-started B4 milestone, **stop adding T25 feature branches**, begin E0 with a safe Git checkpoint, full engine inventory and regression audit, and refocus exclusively on Explore Mode. Preserve Infographic/Studio code without active new development. Then follow agreed E1–E6 Explore-First sequence. No merge/public deployment/provider cost without separate authorization.

 
## October 18, 2026 — Automated preconditions complete

Verified locally by user: 40/40 focused, 1,594/1,594 full suite, 119/119 files, clean lint and TypeScript, successful production build, synchronized clean Git. No known remaining automated failures. The final requirement is browser verification of B4-1 through B4-8 and user acceptance. Preserve the planned immediate E0 Explore-First transition after B4 browser sign-off.

 
## October 18, 2026 — Browser acceptance

User confirmed that all **six compact browser checks** passed: preview-only before Apply, explicitly approved move and actual one-step Undo animation, single-use protection, latest-approved-move reversal, stale-selection/drag/preset refusal, and previously accepted behavior/regressions. This is user-provided browser verification, not an independent itemized assertion of every detail in the earlier eight-point extended checklist.

**T25-B4 is accepted.** E0 Explore-First Strategy begins next, from the B4 accepted branch checkpoint.
