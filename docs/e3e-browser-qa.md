# DOT AI — E3-E Browser QA: Guided Object Isolation (Solo View)

**Status (2026-10-18): E3-E 100% USER-ACCEPTED.** All eight browser acceptance checks passed by explicit user report.

## Automated gate evidence

User supplied local PowerShell logs on `feature/e3e-guided-object-isolation`:

- **E3-E dedicated tests:** 57/57 passed, 2/2 test files, **after** the two typing-only fixes (commit `15295f7`).
- **Full Vitest regression:** 2,186/2,186 tests passed, 143/143 files, before the typing-only fixes; there have been **no behavioral/runtime implementation changes** since this run. The two later fixes only annotated a `Readonly<Dot>` callback and made a test helper accept readonly arrays.
- **ESLint:** `npm run lint` passed before the two typing-only fixes.
- **TypeScript:** `npx tsc --noEmit` passed after the fixes.
- **Next.js 16.3.5 production build:** `npm run build` passed after the fixes, including TypeScript and 7/7 generated static pages.
- **Git:** local E3-E branch synchronized with origin; working tree clean after build.
- Existing advisory for Vite native-config ESM/CommonJS loader was nonblocking.
- These checks are **user-run**; browser behavior has **not** yet been independently verified by the assistant.

**E3-E is NOT 100% accepted** until the user reports all eight manual checks passed. Keep E3-A/B/C/D and frozen modes unchanged; no merge/deployment/paid API use.

## Local preparation

```powershell
git switch feature/e3e-guided-object-isolation
git pull --ff-only
npm run dev
```

Open `http://localhost:3000/explore?topic=circuit-components` in Chrome or Edge. The guided lesson controls live in the existing **Object inspector** (scroll inside the inspector if needed). Open browser DevTools Console to notice errors.

## Eight manual browser acceptance checks

1. **Original circuit and overview unchanged.** With the Circuit overview / Step 1 displayed, confirm the same real single DOT canvas (Battery, Switch, Bulb); accepted Back/Next/Restart/Focus, object selection and camera navigation remain. **No Isolate this component / Exit solo view button** appears on overview; neither new fading nor object selection starts automatically. There must be no second renderer/canvas or duplicate particle animation.

2. **Explicit accessible reversible action on all three component steps.** Advance to Step 2 Battery, Step 3 Switch and Step 4 Bulb. Each has **Isolate this component**, alongside accepted **Inspect this component**, **Highlight this component**, **Show DOT movement**, and **Inspect individual dots**. The Solo View button is disabled until the live scene loads and works with Tab, Enter and Space; visible focus and `aria-pressed` reflect its status. After activation it reads **Exit solo view**. Click again to exit and restore full visibility. No button on Sun & Earth.

3. **Correct real DOT groups and precise view-only dimming.** Enter Solo View separately on Battery, Switch and Bulb. Only the currently guided object's real DOT group retains its original visual opacity/color/size/count/positions; every *other* group's existing dots become faint (their render-only opacity is **16% of their current original per-dot opacity**). Faded components should still be visible, not deleted, disconnected or moved. Exit Solo View: the previous colors/opacity return immediately with no ghosting, even after repeated entrances/exits. This is not electrical physics or a structural inside view. Check visually; the exact 0.16 adapter is already covered by pure automated tests.

4. **No edits, selection changes or hidden camera movements.** Select a different object using the existing list or the canvas, then activate Solo View for the current guide step. The original selected object and E1/E3-A Object inspector properties/relationships should remain correct; Solo View **does not automatically select** the isolated component, modify particle IDs/positions/targets, alter semantic relationships, or pan/zoom camera. E2 **Focus this step** remains the independent camera action. Check that normal object selection resumes exactly as before after exit.

5. **Mode exclusivity, re-entry and guide cancellation.** With Solo View active, click **Highlight this component** (E3-B) and confirm Solo View exits before the normal two-pulse cyan emphasis. Repeat with **Show DOT movement** (E3-C) and **Inspect individual dots** (E3-D): each replaces Solo View, never combines opacity fading with a highlight, particle motion or inspection ring. Starting Solo View while any of those modes is active cancels the older cue. Repeating Solo View on the same step exits rather than stacking 16%-of-16% opacity. Back/Next/Restart/**Focus this step** must cancel Solo View; changing the guide step never starts Solo View automatically.

6. **Real edits, B3/B4 Undo, pan and resize safety.** Enter Solo View, switch to **Pan**, confirm full opacity returns and normal camera drag works. Re-enter and try live object drag, property edits and B3 approved **Apply**, followed by B4 **Undo**: decorative fading must never block editing, change geometry/targets/IDs, affect approval receipts or save stale reduced opacity into the scene. Resize the browser during Solo View: fading ends and current live DOT groups render normally; no stale opacity after reflow. Confirm manual zoom and normal selection remain intact. If the scene content changes, solo mode should cancel rather than retain a missing object.

7. **Reduced motion, accessibility, mobile and topic isolation.** Enable `prefers-reduced-motion: reduce` (DevTools or OS). Static Solo View must still work without flashing or automatic movement, while E3-B/C continue to respect their own reduced-motion behavior. Test keyboard toggle with focus ring, pressed state and understandable status feedback. At roughly **375×812**, scroll within the inspector and confirm Solo View controls remain usable. Switch to **Sun & Earth**, confirm no Solo View control and unchanged Earth movement/Return; return to circuit and confirm the lesson starts at overview with no lingering faded groups or stale Solo View state.

8. **Whole-product regression and no new runtime errors.** Visit `/`, `/infographic` and `/studio`: all accepted functionality unchanged. Return to Explore and recheck E3-A object Inspect, E3-B Highlight, E3-C DOT movement, E3-D individual particle drill-down and ring, E2 camera and teaching controls, E1 relationships, selection, camera pan/zoom/reset, B3 Apply/B4 Undo, and real particle rendering. No second canvas, independent RAF/timer, new provider request, loss of particle identities, or unexpected DevTools Console errors.

## User report

If all eight checks pass, send exactly:

**"E3-E browser checks 1–8 passed. Complete E3-E acceptance and continue the agreed E3 Explore interaction roadmap."**

Otherwise report failed check number(s), the actual topic/step, action performed, expected vs actual appearance/behavior and browser console error or screenshot if relevant. Fix within E3-E and re-verify rather than treating this manual gate as automatically complete.

**Scope boundary:** E3-E is reversible *view-only* fading of existing DOT groups. It is not a true object-inside scene, physics simulation, electrical disconnection, persisted visibility edit, DOT engine rewrite, API feature, merge or deployment.

## October 18, 2026 — E3-E final acceptance

The user explicitly confirmed **"E3-E browser checks 1–8 passed. Complete E3-E acceptance and continue the agreed E3 Explore interaction roadmap."** The reported **8/8 browser checks** cover Solo View's correct real-group fading and restoration, accepted inspection/motion exclusivity, camera and scene isolation, B3/B4 safety, reduced motion, keyboard/mobile, topic reset and frozen routes. Previously user-run automated GREEN: **2,186/2,186 full Vitest tests in 143 files** before two type-only fixes; **57/57 dedicated E3-E tests after fixes**; ESLint passed; post-fix TypeScript/Next.js production build passed (7/7 static pages); Git clean and synchronized. **E3-E is 100% user-accepted.** Browser evidence is user-reported, not independently executed by the assistant. Further work stays on a separate E3 branch, with accepted runtime protected; no merge, deployment or paid provider usage.
