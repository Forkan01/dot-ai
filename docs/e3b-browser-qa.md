# DOT AI — E3-B Browser QA: Guided DOT Emphasis

**Status (2026-10-18): E3-B 100% USER-ACCEPTED.** All eight browser checks passed by explicit user report following GREEN automated verification.

## Automated GREEN evidence

User supplied PowerShell results on `feature/e3b-guided-dot-emphasis` after fast-forwarding to `83f43d1`:

- Focused E3-B/E3-A/E2 regressions: **208/208 passed in 9/9 test files** (3.09 s).
- Full project Vitest: **2,018/2,018 passed in 137/137 test files** (43.97 s).
- `npm run lint`, `npx tsc --noEmit`: passed.
- `npm run build`: passed (Next.js 16.3.5, 7/7 static pages).
- Git branch synchronized with origin, working tree clean.
- Vite native-config ESM/CommonJS warning was non-blocking.
- User-run local tests, **not** independent assistant browser execution.

**Full E3-B acceptance requires user confirmation that all eight browser checks passed.**

## Start local browser QA

```powershell
git switch feature/e3b-guided-dot-emphasis
git pull --ff-only
npm run dev
```

Open `http://localhost:3000/explore?topic=circuit-components`. The guided lesson is within the existing Object inspector; scroll inside the inspector panel if necessary. Keep DevTools Console available if any check fails.

## Eight browser checks

1. **Circuit overview and original single canvas.** Battery, Switch and Bulb are real DOT groups in the accepted single canvas. Step 1 (Circuit overview) has **no Highlight this component** or **Inspect this component**. Existing lesson Back/Next/Restart/Focus controls, canvas selection and camera work as before. There is no automatic highlight.

2. **Guided object steps.** Step 2 Battery, Step 3 Switch and Step 4 Bulb each show two separate buttons: **Inspect this component** and **Highlight this component**. Highlight is disabled before the live scene is ready; button is keyboard-operable via Tab + Enter/Space with visible focus. Returning to overview hides object-specific actions.

3. **Genuine two-pulse DOT emphasis.** On each object step, click Highlight. Only that exact object's *existing dots* visibly pulse toward cyan **twice during about 960ms**, then return to original color. Other objects' dots retain their normal colors. Dot identity, count, positions, targets, shape and visual scale are unchanged. This is a teaching highlight, **not simulated electric current**.

4. **No forced selection or camera change.** Select Battery through the object list; navigate to the Switch teaching step without pressing Inspect. Battery remains selected (guide navigation is E2 camera-only). Click Highlight on Switch: Switch dots pulse, but Battery remains selected and inspector properties remain true to Battery. Highlight does not zoom/pan; **Focus this step** remains separate camera navigation and **Inspect this component** remains separate actual selection.

5. **Rapid repeat and guide cancellation.** Click Highlight twice quickly on the same step: one new pulse sequence replaces the old, without doubled intensity or stacked loops. Click Next/Back/Restart mid-pulse: old cue cancels; no stale cyan dots on the previous lesson component. Click Highlight on the new object step and confirm a fresh normal pulse. Let it finish and confirm the baseline color is restored.

6. **Edits, drag, resize and Undo.** Start Highlight, then drag the object, apply a legitimate B3 approved move, and verify B4 Undo still works with existing receipts. Decorative highlighting must never interfere with geometry, selection, approvals, particle ownership or live editing. Resize the browser during a pulse and ensure highlight safely stops and DOT remains responsive. Camera pan/zoom stays independent. No new console errors.

7. **Reduced motion, topics, accessibility and mobile.** Enable `prefers-reduced-motion: reduce` via DevTools/OS: clicking Highlight must produce no flashes and provide understandable text feedback. Enable the preference while a pulse is running: it stops. Turn it off; navigate to Sun & Earth (no circuit guide, existing Move/Return Earth works), then back to circuit (overview, no stale pulse). Check a narrow viewport such as 375×812: controls reachable inside scrollable inspector; native button keyboard access works.

8. **Frozen-mode and comprehensive regressions.** Open `/`, `/infographic`, `/studio` and confirm previous behaviors. Back in Explore, check E3-A Inspect, E2-C2 guide navigation, E2 camera transitions/reduced motion, E1 relationship inspector, object selection, pan/zoom/reset, Apply/Undo and real DOT rendering. No second canvas, separate particle RAF loop, paid model call, console error or unexpected destructive change.

## Reporting

If all pass, send **"E3-B browser checks 1–8 passed. Complete E3-B acceptance and continue the agreed E3 Explore roadmap."** Otherwise report the number, observed vs expected behavior, browser errors and optional screenshot.

**Boundary:** E3-B implements color emphasis only, **not movement-based DOT simulations**. After acceptance, E3 continues with separate scoped RED → GREEN → browser QA. No merge/deploy, paid AI API, Infographic or Studio changes are authorized.

## October 18, 2026 — Final manual acceptance

User explicitly confirmed **"E3-B browser checks 1–8 passed. Complete E3-B acceptance and continue the agreed E3 Explore interaction roadmap."** The reported eight browser checks covered the real two-pulse DOT emphasis, isolation from selection/camera, cancellation and restart, reduced motion, B3/B4 safety, accessibility/topic changes and frozen modes. Together with user-run **208/208 focused tests**, **2,018/2,018 full tests in 137 files**, clean lint/typecheck/build and Git, **E3-B is 100% complete and user-accepted**. This is user-supplied browser evidence, not independent assistant browser execution. E3 continues on an isolated new feature branch; no merge, deployment or paid API integration.
