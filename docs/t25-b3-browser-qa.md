# DOT AI — T25-B3 Approved Scene Move Browser QA

Status: **T25-B3 user-accepted after verified automated GREEN**.

## Automated precondition

On `feature/t25-b3-approved-visual-moves`, confirm **37/37 focused tests**, projected **1,554/1,554 full tests in 117 files**, ESLint, `npx tsc --noEmit`, `npm run build`, and clean synchronized Git. Stop other development servers if needed. Run `npm run dev`, open `http://localhost:3000/explore`.

## Real browser acceptance — B3-1 to B3-9

1. **Original Explore:** Sun/Earth DOT canvas, selection, camera zoom/pan, object Properties, B1 local question panel and B2 preview remain; a separate **Approve a visual change** panel follows the preview. No Apply button is shown until a current, successful preview exists. No second canvas, no modal, no extra RAF.
2. **Preview does nothing:** Select Earth, click **Center selected** then **Preview change**. Check before/after coordinates; the dots and Properties remain unchanged until explicit Apply. Inspect B2 preview panel: it still contains no embedded Apply control.
3. **Explicit apply:** With the valid Earth preview still visible, click **Apply previewed change**. Observe Earth smoothly move toward normalized X 0.500, Y 0.500 using the existing renderer. **Only after the canvas applies it** should the status say **Applied**. Confirm the Properties panel reflects X 0.500 and Y 0.500 and the B2 original preview is cleared.
4. **Relative / explicit move:** Select Earth or Sun again. Preview `Move selected right` or `Move selected to 0.40 0.60`; click Apply. Confirm only the selected existing object changes position and other object shape/scale remain intact. Multiple separate approved moves should work; no surprise repeated move from a single click.
5. **Discard/no automatic edit:** Preview another change and click **Discard proposal**. The proposal and Apply disappear, no DOT motion occurs and the status reports discarded. Merely changing suggestions or typing and pressing Preview must never modify live scene geometry.
6. **Staleness after pointer drag:** Preview a change, then **drag the selected object** or select the other object before clicking Apply. Old Apply must disappear or disable and show **Scene changed — preview again**. After drag completes, create a fresh preview and confirm fresh Apply now succeeds.
7. **Existing Earth Move/Return controls:** Click **Move Earth** or **Return Earth**; confirm the old behavior, current canvas coordinates and scene object publication remain correct. Any older preview is invalidated. Make a *new* approved move afterward; it should work against the latest actual position rather than fail due to stale parent context.
8. **Keyboard / mobile:** With ~390px viewport, inspect the scrolling panel and verify native keyboard focus (Tab/Enter/Space) reaches the new Apply/Discard buttons, buttons are not cut off, and the status is announced via polite live region. A rapid double-click or React rerender must not apply an approval twice.
9. **Regression and zero-cost:** B1 object questions and stale-answer prevention, B2 bounds/rejection and read-only preview, independent T24 infographic teaching/DOT guide, and original `/studio` editor, shape morph, JSON import/export still work. No API request, storage modification, accidental new scene objects, console errors or hydration issues from B3.

Please report **B3-1–B3-9 PASS** or describe failed item. Browser verification cannot be replaced by source/SSR tests. The implementation applies only a single explicitly user-approved, source-validated *position edit* to an existing DOT object; no external AI or arbitrary drawing tools are introduced.


## Verified automated precondition

User's Windows terminal output confirms **37/37 focused**, **1,554/1,554 full tests in 117 files**, passing ESLint, `tsc --noEmit`, production Next.js build and clean synchronized Git on the feature branch. Continue with manual browser checks B3-1 through B3-9. Automated tests alone do not prove real interactive canvas movement, approval feedback, stale proposal UI, or mobile usability.


## User acceptance record

User confirmed all five compact explicit Apply/Discard, real DOT movement, stale-state and regression browser checks succeeded, and explicitly requested the next milestone. Extended nine-step browser checklist has not been independently reported item by item; the five-check report is the acceptance evidence.
