# DOT AI — T25-A3-A Student Infographic Browser Acceptance

Status: **T25-A3-A browser acceptance confirmed by user; automated GREEN remains verified** (October 16, 2026).

## Before opening the app

After 21/21 targeted tests, 1,399/1,399 full tests across 109 files, ESLint, TypeScript, production build and clean Git were verified on the user's Windows computer for `feature/t25-a3-student-infographic`, start `npm run dev` and open `http://localhost:3000/infographic` with the problematic Chrome extensions disabled.

## Acceptance points (A3-1–A3-8 PASS / FAIL)

1. **Student presentation:** The Infographic navigation item is active; the local Sun and Earth DOT illustration, semantic title/links and both existing particle/relationship canvas layers render. The bottom learning card reads **Sun and Earth — learn step by step**, not **Infographic Demo**.
2. **No editor clutter:** The student route displays no **Edit infographic**, **Import JSON**, **Export JSON**, authoring panel, plan approval or repair tools. No general-purpose paid AI call occurs just from loading.
3. **Start guide:** Press **Start guide** and verify the validated teaching card appears with **Step 1 of 3** and factual narration. **Next**, **Previous**, **First** and **Last** navigate correctly and respect the ends.
4. **Teaching playback:** Press **Animate explanation**; observe the T24 guided transition and seek/restart/pause controls with no duplicate guide or frozen timeline. **Exit guide** restores Start guide.
5. **Independent DOT clock:** Without starting guide, DOT **Play**, **Reset** and **Timeline** work. While a guide is active, the DOT timeline remains separate; seeking one does not silently seek the other. Lesson scope states it is a **keyframe illustration**, not orbital physics simulation.
6. **Responsive accessibility:** At desktop and a phone-sized 390×844 viewport, the student learning card can scroll internally, does not obscure the top nav, and presents visible keyboard focus. Start Guide, playback buttons and range input are reachable with Tab/Enter/Space.
7. **Engine Lab regression:** Open `/studio`: default Shape Morph Demo must still work. Switch the original preview to Infographic Demo and confirm **Edit infographic**, **Export JSON**, **Import JSON**, theme/edit/undo/redo capabilities are present. Existing Engine Lab still uses original T24 preview.
8. **Other routes and console:** Home and Explore stay usable (including camera zoom/pan). Check for console errors or unexpected HTTP requests when opening Infographic; no hydration errors in the tested profile.

Report `A3-1–A3-8 PASS` or identify which specific step failed. Automated SSR tests are not proof that teaching animation, guide navigation, keyboard focus and scrolling work in the browser.

## Scope

T25-A3-A does not enable arbitrary prompts, paid AI scene generation, shared scene library, user accounts or persistence. Those features remain future separately gated work. No merge to main/development without explicit approval.


## October 16, 2026 — User confirmation

User explicitly replied **“yes worked, next”** after the T25-A3-A acceptance instructions. This records overall successful browser verification, not independent evidence for each checklist line. Preserve `feature/t25-a3-student-infographic` as the accepted baseline for future work.
