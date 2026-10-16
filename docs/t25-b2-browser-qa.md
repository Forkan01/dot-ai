# DOT AI — T25-B2 Preview-Only Position Proposal Browser QA

Status: **T25-B2 browser accepted by user; automated GREEN previously verified**.

## Before the browser

Verify focused **37/37**, projected full **1,517/1,517** tests in 115 files, `npm run lint`, `npx tsc --noEmit`, `npm run build` and clean `git status` on `feature/t25-b2-visual-followup-proposals`. Only then run `npm run dev` and open `http://localhost:3000/explore`.

## Acceptance — report B2-1 through B2-8

1. **Original scene:** Explore shows the actual Sun/Earth DOT canvas and working selection, zoom, pan, drag, frame/reset, Understand/Properties and original B1 **Ask about selected object** panel. A new **Preview a visual change** section appears below B1 and before Move Earth. No second canvas.
2. **Selection required:** Before selecting an object, choose **Center selected**, then **Preview change**. It asks you to select a DOT object first; no invented current coordinates or change appears.
3. **Grounded center plan:** Select Earth and inspect its live Properties. Choose **Center selected** then **Preview change**. The current X/Y in the read-only comparison match the live object, and the proposed destination is precisely X 0.500, Y 0.500. No Earth movement or particle animation is triggered by Preview change.
4. **Directional and explicit coordinates:** Preview **Move selected right** (+0.100 normalized X); try typing **Move selected left**, **Move selected up**, **Move selected down**, and **Move selected to 0.40 0.60**. The proposed positions reflect the current live source, and **up decreases normalized Y**. Suggestions fill input; they do not generate a preview until the student explicitly submits.
5. **Refusal states:** Preview **Delete Earth**, **Move selected to 2 0.2**, and the object's own unchanged position. Expect clear **unsupported**, **out-of-bounds** and **unchanged** information respectively. No editable plan or real scene effect.
6. **Stale proposals:** Preview a move for Earth, then **drag Earth** or press the existing **Move Earth** control. The prior before/after plan disappears and the panel asks to preview again. Repeat with Sun selected and/or an unrelated scene object's actual geometry changed; the old Earth plan must not appear under Sun. Zoom/pan alone must not change the original source coordinates.
7. **Student usability:** Test 390px-wide mobile inspector scrolling, keyboard Tab/Enter/Space focus for examples, input and Preview change. The result uses a polite live region; screen readers can read the before/after definition list. No Apply control appears.
8. **Regressions/no cost:** B1 offline Q&A continues to work (including stale answers); `/infographic` Start guide, progress, DOT and teaching clocks still work; `/studio` still has Shape Morph and original infographic editor and JSON file controls. No console/hydration errors, automatic provider requests, scene modifications, saved state, or unexpected network access on preview.

Send `B2-1–B2-8 PASS`, or the failing item and what happened. Static tests are not proof of actual browser behavior. T25-B2 deliberately implements **preview only**; any user-approved scene change belongs to a future separately gated milestone.

 
## Automated gate verified

User-provided Windows logs confirm **37/37 focused** and **1,517/1,517 full tests in 115 test files**, ESLint, TypeScript, Next.js 16.3.5 production build and a clean synchronized feature branch. The checks above are now the remaining manual acceptance gate. Browser interaction, visual layout and no scene changes on Preview still require user confirmation.

 
## Acceptance record

The user explicitly confirmed all five compact preview, non-destructive/stale-state and regression checks succeeded and requested the next milestone. The longer eight-point checklist has no independent per-item report. This B2 feature branch is the accepted baseline for T25-B3.
