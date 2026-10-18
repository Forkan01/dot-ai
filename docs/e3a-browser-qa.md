# DOT AI — E3-A Browser QA: Guided Object Inspection

**Status: E3-A 100% USER-ACCEPTED (2026-10-18).** Automated GREEN previously verified; all 8 manual browser checks passed by user confirmation.

## Proven local automated baseline

User pulled the E3-A GREEN branch and reported:

- Focused E3-A/E2-C2/E2-C1/E2-B tests: **155/155 passing, 7/7 test files** (3.68 s).
- Full Vitest regression: **1,965/1,965 passing, 135/135 test files** (48.81 s).
- `npm run lint` and `npx tsc --noEmit`: passed, no errors in supplied output.
- `npm run build`: passed; Next.js 16.3.5 compiled and generated 7/7 static pages.
- `git status`: local feature branch synchronized and working tree clean.
- The future Vite native-config-loader ESM warning is non-blocking.
- These are **user-supplied local test results**, not assistant-run browser evidence. No merge/deployment/API billing.

Do **not** close E3-A without explicit user confirmation that browser checks **1–8 passed**.

## Preparation

```powershell
git switch feature/e3a-guided-object-inspection
git pull --ff-only
npm run dev
```

Open `http://localhost:3000/explore?topic=circuit-components`. The accepted E2-C2 teaching guide is inside the Explore panel. Keep the browser console available to inspect any errors.

## Eight manual browser acceptance checks

1. **Single live DOT circuit and unchanged overview.** Confirm Battery (square), Switch (line), Bulb (circle), existing viewport controls and E2 guided lesson appear on one canvas. At **Step 1 — Circuit overview**, **Inspect this component** is **not displayed**. Existing Back/Next/Restart/Focus this step remain correct, with no automatic selection triggered on mount.

2. **Object-specific inspect controls.** Click Next to Step 2 (Battery): **Inspect this component** is visible and enabled once the canvas is ready. It remains available on Step 3 (Switch) and Step 4 (Bulb), and absent on returning to Step 1. It is a keyboard-operable native button; no hover-only actions.

3. **Actual canvas selection and Object inspector.** At Step 2 click **Inspect this component**. The actual Battery is selected in the DOT scene; the existing Object inspector displays Battery and live properties. Repeat for Switch and Bulb steps, confirming identity, role, properties and E1 relationships match the real selected object. The guide feedback may say **inspection requested** first; only the canvas's selected state confirms inspection. No fabricated property values.

4. **No forced selection or forced camera movement.** Select Battery through the existing object list. Advance to the Switch step via Next **without** clicking Inspect: Battery remains selected despite the Switch teaching text. Clicking **Inspect this component** explicitly changes selection to Switch, but **does not additionally zoom/pan/recenter**; any camera motion from Next belongs to the pre-existing E2 guide. Test inspection while a camera movement is already in progress; the inspection must not schedule another camera path. **Focus this step** remains the separate camera-only action, without selection.

5. **Live editing and relationships remain grounded.** Move or edit the Switch through the accepted canvas/approval flow to a valid new location, then inspect it again at Step 3. Inspector properties must reflect the **new live position**. The E1-C related-object inspector remains correct. There must be no additional geometry change, particle owner change or fake circuit physics resulting from Inspect.

6. **Apply/Undo and scene readiness safety.** Ensure a pending B3 proposal, an approved move and B4 Undo receipt remain usable after guided inspections; Inspect must not apply/undo a move or reset a receipt. On initial load, the guide's Inspect control is disabled until the real scene is ready; a rapid/stale click must not cause an exception, unexpected selection or other scene mutation. Browser console shows no new React runtime errors.

7. **Topic safety, narrow screen and accessibility.** Navigate to Sun & Earth and back to circuit: Sun & Earth has no guided circuit inspection button, and Move/Return Earth is unchanged. On return, circuit begins at Step 1 and stale selections/step state do not reappear. Use Tab + Enter/Space to operate Inspect, Next, Back, Restart and Focus. At a narrow viewport (e.g. 375×812), the guide and selected-object inspector must remain usable with scrolling, no permanently obscured control.

8. **Frozen modes and full Explore regression.** Open `/`, `/infographic`, and `/studio`: each behaves as before. Return to circuit Explore and check manual object selection, pan, zoom, reset, authored viewpoints, E2 camera retargeting/reduced motion, guide progress, E1 relationships, scene Apply/Undo and inspection all coexist. No new renderer, circuit simulation, auto-play tour, paid model request or destructive changes.

## Report result

If all eight pass, send **"E3-A browser checks 1–8 passed. Continue the Explore roadmap."** If a check fails, report its number, observed versus expected result, any browser console message, and optionally a screenshot.

**Milestone boundary:** E3-A will be 100% only with confirmed browser acceptance. E3 continues afterward with separate milestones for meaningful object interaction/animation. E4 real AI integration, E5 minimal UI and E6 holistic completion remain future stages. No merge, deployment, API changes or unrelated mode changes are approved.

## October 18, 2026 — final browser acceptance

User explicitly confirmed **"E3-A browser checks 1–8 passed. Complete E3-A acceptance and continue the agreed E3 Explore interaction roadmap."** This records **8/8 browser checks passed** after user-run GREEN (**155/155 focused; 1,965/1,965 full tests in 135 files; lint, TypeScript, production build and clean Git**). Therefore **E3-A Guided Object Inspection is 100% user-accepted**. Browser evidence is the user's report; the assistant did not independently browse the local application. Continue E3 on a new branch without modifying accepted functionality. No merge, deployment or provider billing.
