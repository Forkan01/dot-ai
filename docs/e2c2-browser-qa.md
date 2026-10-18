# DOT AI — E2-C2 Browser QA: Guided Teaching Choreography

**Status (2026-10-18): E2-C2 100% USER-ACCEPTED.** All eight browser checks passed by user report; all automated GREEN checks already passed.

**Verified local automated gates on this feature branch:** focused E2-C2/E2-C1/E2-B **146/146 tests in 6/6 files passed** (2.57s); complete Vitest **1,922/1,922 tests in 133/133 files passed** (53.54s); `npm run lint` passed; `npx tsc --noEmit` passed; `npm run build` passed (Next.js 16.3.5, seven static pages); Git synchronized, working tree clean. One future Vite config-loader warning was non-blocking. These are **user-supplied PowerShell logs**, not an independent assistant-run browser test.

E2-C2 is a view-only, user-clicked teaching layer over the existing DOT particle scene. Do not declare 100% accepted until the **eight manual browser checks** are user-confirmed.

## Preparation

```powershell
git switch feature/e2c2-guided-teaching-choreography
git pull --ff-only
npm run dev
```

Open `http://localhost:3000/explore?topic=circuit-components` in a desktop browser. Keep DevTools Console visible when investigating failures. No new dependency, model provider, cloud deployment or billing is needed.

## Eight manual acceptance checks

1. **One original circuit scene and guide.** Verify the live DOT Battery (square), Switch (line), and Bulb (circle) remain in the original **single** particle canvas; the existing "Explore viewpoints" buttons ("Circuit overview", "Inspect switch") and object/relationship inspector still work. A separate "Guided lesson" section appears with **Step 1 of 4** and a clear overview statement. There is no second canvas, simulated current, glowing electrical effects or unexpected autostart.

2. **Guide progress, back and restart.** Click **Next** three times: **Step 2 of 4 – Meet the battery**, **Step 3 of 4 – Inspect the switch**, **Step 4 of 4 – Understand the bulb**. The object steps show the authored role, explanation and question for Battery/Switch/Bulb. **Back** reverses one step; **Restart** returns to Step 1. Back is disabled at Step 1; Next at Step 4. The summary and count must always agree; no timed autoplay or changing steps without a click.

3. **Reuse the accepted camera.** Step 1/2 use **Circuit overview**; Step 3 smoothly animates to a **2×** live Switch focus (normally ~480 ms); Step 4 returns to the identity overview. Click **Focus this step** after manually moving the camera: it must reframe the current step. Click Next/Back rapidly mid-transition: latest requested step wins with no competing movement or camera jump. The guide must never animate DOT shape geometry.

4. **Manual override and reduced motion.** While a guide camera transition runs, manually zoom, drag in Pan mode, use Frame selected (with valid inspector selection) or Reset; each cancels guided movement and manual input remains in control. Resize mid-transition to ensure safe interruption. Text step stays on the same lesson step, without forcing the camera back. **Focus this step** intentionally restores the view. Turn on `prefers-reduced-motion: reduce` in browser DevTools; Next/Back/Focus snap exactly to destination. Turn the preference off afterward.

5. **Real live positions and selection independence.** Select **Battery** in the object inspector, then advance to the Switch step. Battery should remain selected; the guide explanation should correctly describe Switch without falsely claiming Switch was selected. Move the live Switch to a different valid canvas location through the existing approved editing flow, then click **Focus this step** while on Step 3. The camera must focus the **new** Switch position. Existing object properties and relationship records must remain authentic and synchronized.

6. **Apply/Undo protection and invalid-state safety.** Confirm no guide button creates a move proposal, applies geometry, consumes an existing B3 approval or B4 Undo receipt, or changes the scene's particle counts. Test the existing scene follow-up/approval/Undo controls after guide navigation and ensure normal operation. If the scene is not yet ready, guide controls should be disabled; no React runtime error or unknown-object teaching should appear. Guide progress must not advance on a rejected/stale step.

7. **Topic reset, keyboard and mobile.** Switch to **Sun & Earth**, then back to circuit: old guide step and old RAF callback must not resume; circuit guide starts at Step 1. Sun & Earth must have **no** circuit teaching guide and Move/Return Earth must still work. Tab through Back/Next/Restart/Focus buttons and activate with Enter/Space. Test a narrow viewport (e.g. 375×812 via DevTools) to confirm buttons are usable, explanation text readable via inspector scrolling and not covered irretrievably by camera controls. No hydration or console errors.

8. **Frozen-mode regression and clean experience.** Open `/`, `/infographic`, and `/studio`; confirm each loads and behaves as before. Return to Explore and verify manual select/pan/zoom/reset, authored viewpoints, E1 relationships, B3 Apply/B4 Undo, camera feedback and teaching feedback still work. No additional animation engine, second scene, physics simulation, model API request, or unexpected destructive editing.

## Reporting

If all pass, report **"E2-C2 browser checks 1–8 passed."** Otherwise report the check number(s), what happened, expected behavior and browser console error if any; provide a screenshot if the issue is visual.

**Acceptance gate:** Full automated GREEN is recorded, but E2-C2 stays **browser acceptance pending** until the user explicitly confirms the eight checks. Do not merge, deploy or start the next Explore Engine milestone before this acceptance.

## October 18, 2026 — Final E2-C2 browser acceptance

User explicitly confirmed: **"E2-C2 browser checks 1–8 passed. Complete the E2-C2 acceptance review and continue the agreed Explore Engine roadmap."** This records manual browser checks **8/8 passed**. Together with verified GREEN: **146/146 focused in 6 files**, **1,922/1,922 full Vitest in 133 files**, clean ESLint/TypeScript/build and clean Git branch, **E2-C2 is 100% complete and accepted**. This is user-supplied local/browser evidence; the assistant did not independently run the browser. Advance to the agreed **E3 Explore interactions** milestone on a new isolated branch. No merge/deployment/paid provider integration or frozen Infographic/Studio changes authorized.
