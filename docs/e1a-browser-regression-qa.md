# DOT AI — E1-A Browser Regression Acceptance

**Status:** User browser acceptance confirmed (2026-10-18).

## Verified automated prerequisites

User confirmed 49/49 E1-A focused tests, 1,643/1,643 complete Vitest regression tests across 121 files, lint, TypeScript, Next.js build and synchronized clean Git. E1-A changes only the reusable lesson contract and two offline scene fixtures; it has **not yet connected fixture selection to the student UI**.

## Manual smoke checks (E1-A-1 through E1-A-6)

On local branch `feature/e1a-explore-lesson-contract`, start `npm run dev` and open `http://localhost:3000`.

1. **Home remains functional:** Home renders, existing suggested Sun/Earth topic opens `/explore?topic=sun-earth-motion`; do not expect an arbitrary prompt or circuit-components route to be enabled.
2. **Explore scene and selection unchanged:** `/explore` displays the familiar single DOT canvas with separate Sun/Earth object shapes. Select Sun then Earth and confirm the existing role/explanation and live inspector match the selected object; pan/zoom still work.
3. **Dot movement and scene truth unchanged:** Drag Earth and inspect live normalized X/Y. Use the old Move Earth and Return Earth control and confirm visual movement and properties remain synchronized.
4. **Explicit consent preserved:** Preview a current local B2 position change without moving the scene, explicitly Apply B3, then use B4 **Undo last approved move**. Confirm smooth return, one-step/one-use, and that a stale receipt becomes unavailable after selection change or another scene edit.
5. **Infographic regression:** Open `/infographic`; its existing guided teaching/animation remains operable. No new E1-A controls should appear here.
6. **Studio regression:** Open `/studio`; original editor/Shape Morph Demo still operates. No E1-A authoring UI should appear here. Check browser console for hydration/runtime errors and report any observed issue.

Report `E1-A-1 through E1-A-6 PASS` or the failing check, observed behavior and console error if relevant.

## Explicit non-goals

- **Circuit-components is library-only in E1-A.** Its schema, geometry and teaching are automatically unit-tested but it is **not yet visible or switchable** in `/explore`.
- No 3D geometry, current-flow or electrical physics simulation, real AI generation, provider request, new renderer or second canvas.
- No changes to Infographic/Studio beyond preserving existing regression behavior.

## After acceptance

Once the user confirms browser smoke checks, record E1-A as **100% accepted**, then open **E1-B** on a new isolated branch from that accepted checkpoint. E1-B will connect safe topic selection and authored teaching metadata to the existing single Explore canvas without a new renderer or changing accepted B4 behavior. Begin E1-B with design/specification and intentional RED tests; require real RED verification before GREEN.

## October 18, 2026 — E1-A browser QA accepted

Following the six-check browser regression checklist, the user confirmed **“yes, done”**. Record the six compact manual smoke checks as user-reported passing, without claiming independent direct browser execution by the assistant. E1-A acceptance complete; begin E1-B RED on an isolated branch.
