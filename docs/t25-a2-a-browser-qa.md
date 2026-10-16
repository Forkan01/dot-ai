# DOT AI — T25-A2-A Enhanced Explore Browser QA

Status: **ready for manual browser testing; automated GREEN verified** (October 16, 2026).

## Automated baseline

The user's Windows PowerShell terminal showed **31/31 T25-A2 targeted tests passing**, **1,335/1,335 full tests in 106/106 files**, ESLint success, TypeScript success, production build success and a clean synchronized Git feature branch. These checks are **not** a substitute for live React/browser interaction tests. Vite's native-config warning remains nonblocking.

## Open the student app

```powershell
# Stop a running server first (Ctrl+C) and fetch this documentation:
git pull --ff-only
npm run dev
```

Open `http://localhost:3000/explore`. Keep Chrome's extensions that previously caused the root hydration warning disabled while testing.

## Acceptance checks — send A2-1…A2-8 PASS/FAIL

1. **Scene rendered:** Sun and Earth are visible as live DOT dots. The inspector lists selectable Sun/Earth objects once the canvas initializes, without an added/duplicated canvas or image placeholder.
2. **Keyboard object selection:** Use Tab to focus the **Sun** object button, press Enter; it becomes selected and the real canvas highlights that object. Tab and select **Earth**; only Earth is selected and the inspector heading/description follows it. Repeat selection, then click the object directly on the canvas.
3. **Understand tab:** Default **Understand** tab is visibly active and describes Sun as a star/reference point and Earth as a planet, with a real thinking question. Switching selection must update the explanation. It should never imply simulated gravitational motion.
4. **Properties tab:** Click **Properties**, select Earth and confirm X/Y/scale/rotation numbers appear. Drag Earth on the canvas and confirm values change from the live scene rather than staying at fixed authored defaults. Check Sun separately.
5. **Independent tabs:** Switch between **Understand** and **Properties** repeatedly. The DOT objects must keep their identities, positions and selection; tab changes must not reset the canvas.
6. **Movement regression:** Click **Move Earth** and watch the existing dot motion. If Earth is selected and Properties is active, the readout should change accordingly. Click **Return Earth** and verify the authored return movement works.
7. **Mobile/keyboard access:** Test a narrow viewport (e.g. 390 × 844). Object list, inspector tabs, movement button and **Learn step by step** link must remain reachable; the inspector scrolls instead of hiding controls. Native keyboard activation and visible focus rings must work.
8. **No wider regressions:** From Explore navigate to `/infographic` and check **Start guide → Animate explanation**; then go to `/studio` and check initial Shape Morph playback. Home `/` should still load. Check for new app-console errors.

Report `A2-1 PASS, A2-2 PASS, ...`; for a failure, say which action and what happened. Avoid sharing the full terminal. If the controls don't respond as expected, a source-level unit test PASS isn't proof of the browser behavior; mark browser acceptance pending and fix the underlying problem on `feature/t25-a2-explore-workspace`.

## Next milestone

When these checks pass, T25-A2-A is fully accepted. Then scope T25-A2-B canvas framing/zoom/pan separately, with hit-testing coordinate accuracy and pointer/keyboard tests **before** adding controls or CSS transforms. Avoid unrelated new AI provider costs, persistence changes, and merges to main/development.
