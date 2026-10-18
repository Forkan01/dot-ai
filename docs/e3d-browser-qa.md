# DOT AI — E3-D Browser QA: Guided Particle Drill-Down

**Status (2026-10-18): E3-D 100% USER-ACCEPTED.** All eight browser checks passed by explicit user confirmation.

## GREEN evidence and acceptance boundary

After pulling E3-D fix commit `d84f833`, the user supplied full local PowerShell logs on `feature/e3d-guided-particle-drilldown`:

- Dedicated E3-D Vitest files: **58/58 tests passed, 2/2 files** (698ms).
- Complete regression: **2,129/2,129 tests passed, 141/141 files** (37.35s).
- ESLint: `npm run lint` passed.
- TypeScript: `npx tsc --noEmit` passed.
- Next.js 16.3.5 production build: `npm run build` passed, including TypeScript and **7/7 static pages**.
- Git: synchronized with `origin/feature/e3d-guided-particle-drilldown`, working tree clean.
- The known Vite native-config ESM/CJS warning is nonblocking.

All tests are **user-executed**. These results do not constitute an assistant-run browser test. **E3-D is not fully accepted until the user reports all eight browser acceptance checks passed.**

## Start the live application

```powershell
git switch feature/e3d-guided-particle-drilldown
git pull --ff-only
npm run dev
```

Open `http://localhost:3000/explore?topic=circuit-components` in Chrome or Edge, open DevTools Console to monitor browser errors, and locate the **Guided lesson** in the existing scrollable Object inspector at the lower-left. On a compact screen, scroll *inside the inspector* to reach guide actions. The DOT canvas is separate from the inspector.

## Eight browser acceptance checks

1. **Overview and existing DOT scene preserved.** On Step 1 / Circuit overview, only the accepted guide controls appear; there is **no Inspect individual dots** button, and no object-specific Inspect/Highlight/Show movement buttons. Battery, Switch and Bulb remain real DOT particle groups on the **single live canvas**. The lesson does not auto-select, auto-inspect or auto-simulate anything. Confirm original pan/zoom, selection and E2 guided camera behavior are intact.

2. **Explicit, reversible and accessible drill-down mode.** Advance to Steps 2/3/4 (Battery/Switch/Bulb). Each shows a separate **Inspect individual dots** button alongside the accepted **Inspect this component**, **Highlight this component**, and **Show DOT movement** actions. It is disabled until the canvas is ready, focusable by Tab, operable with Enter/Space, with visible keyboard focus. Activate it: the label changes to **Exit dot inspection** and readable instructions invite clicking a real dot. Activating it again exits, clears the readout and removes the ring. Step 1 and the Sun/Earth topic have no circuit drill-down action.

3. **Real particle pick and truthful click-time readout.** In Battery, Switch and Bulb steps separately, enable dot inspection and click a visibly rendered dot from *that step's component* on the canvas. An accessible status appears with the **actual numeric dot ID, parent object, current X/Y, target X/Y, radius, opacity, and group dot count**. A static cyan ring marks the picked real dot. No synthetic dot is created. The readout explicitly identifies this as **DOT illustration data**, not a physical/electrical part, electron, current or simulated physics. If a target component has too few/occluded dots to pick visibly, report it as a failed check rather than assuming success.

4. **Camera-aware nearest-dot hit testing.** While in inspection mode, zoom in/out using accepted zoom controls and use pan then re-enable the mode; click a visually obvious dot at several camera positions. The returned ID and ring should correspond to the **dot under the pointer after the camera transform**, not a stale screen-space position. Try clicking an empty area well away from target dots: this should clear the snapshot/ring without selecting a fake dot. Clicking a visible *other component's* dots must not return that other object's ID. Note that hits have a small pixel tolerance for accessibility and nearby dots may overlap visually; test an unambiguous isolated dot where possible.

5. **Read-only interaction; object selection, drag, Apply and Undo preserved.** Before enabling drill-down, select a different scene object using the existing object list. Turn on drill-down for the guided target, then click its dot: object selection and **E1/E3-A Object inspector data remain on the previously selected object**, while the new particle readout is separate. There is no drag or position change caused by that click; object coordinates and DOT IDs/targets remain unchanged. Exit and confirm normal click-selection and dragging still work. Exercise a valid B3 approved move and B4 Undo before/after particle inspection; no approval, receipt or geometry changes may originate from inspection mode.

6. **Mode exclusivity and cancellation.** While inspecting a dot, use **Highlight this component** (E3-B) and verify the dot-inspection ring/readout clear before the accepted cyan pulses. Repeat with **Show DOT movement** (E3-C), verifying inspection ends and the accepted detached radial demonstration works. After re-enabling inspection, use **Next**, **Back**, **Restart**, or **Focus this step**: old particle inspection must end; no new dot gets inspected automatically. Switching to **Pan** exits dot inspection and allows ordinary dragging of the camera. Resize while inspecting: mode/ring safely clear, no stale captured dot or browser crash. Approved edits and timeline/sequence changes should also cancel inspection rather than block editing.

7. **Responsiveness, keyboard and motion accessibility.** Test a narrow viewport around **375 × 812**. Reach the inspector's drill-down toggle and status readout by scrolling the panel, and activate/exit by keyboard. An accessible `role="status"` readout updates on click, without stealing keyboard focus. Turn on `prefers-reduced-motion: reduce`: the **static particle marker** may remain, but E3-B pulses/E3-C animated DOT movement must continue to respect their already-accepted no-motion behavior. Switch to Sun & Earth; circuit-specific inspection disappears and the existing Earth interactions work. Return to circuit at the overview: no stale dot ID/ring.

8. **No regressions or frozen-mode changes.** Confirm `/`, `/infographic`, and `/studio` still load and behave as before. On Explore, recheck E3-A object inspection, E3-B color emphasis, E3-C radial motion, E2 guided camera, E1 relationships, genuine particle drawing, select/drag/pan/zoom/reset and B3/B4 Apply/Undo. No extra DOT canvas, independent animation RAF, unexpected network/API request or runtime console errors. Nothing should resemble a claim of simulated electrical physics.

## Report results

If all eight pass, send:

**"E3-D browser checks 1–8 passed. Complete E3-D acceptance and continue the agreed E3 Explore interaction roadmap."**

If any check fails, report the **check number**, the step or object, your action, **expected versus observed** outcome, optional screenshot, and any DevTools console error. Keep E3-D open until corrected and reverified.

**Hard boundary:** Only read-only inspection of existing DOT particles; no modifications to accepted E1/E2/E3-A/B/C, DOT engine schema, particle matching, renderer implementation, Infographic, Studio, deployment, merges or paid API integration.

## October 18, 2026 — Final E3-D browser acceptance

User explicitly confirmed **"E3-D browser checks 1–8 passed. Complete E3-D acceptance and continue the agreed E3 Explore interaction roadmap."** This reports **8/8 browser checks passed** following user-run **2,129/2,129 full Vitest tests across 141 files**, **58/58 dedicated E3-D tests**, clean ESLint/TypeScript/Next.js production build with 7/7 static pages and synchronized clean Git. E3-D is **100% user-accepted**. Browser QA is confirmed by the user; it was not independently executed by the assistant. Preserve the accepted DOT particle picker, E1/E2/E3-A/B/C and frozen Infographic/Studio while continuing E3 on a separate branch. No merge/deployment or provider billing.
