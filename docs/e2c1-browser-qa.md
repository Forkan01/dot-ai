# DOT AI — E2-C1 Browser QA: Guided Camera Only

**Status:** E2-C1 focused GREEN user-verified (93/93 in 4/4 files); full automated verification and browser acceptance pending (2026-10-18).

E2-C1 moves the **existing camera only**. All DOT particles, edited geometry, selection, E1-C relationships, B3 Apply/B4 Undo and the underlying single canvas must behave exactly as before.

## Automated checks (user-run first)

From `feature/e2c1-guided-camera-transitions`:

```powershell
git pull --ff-only
npx vitest run tests/e2c1ExploreCameraTransition.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e2c1-focused.log"
Select-String -Path "$env:TEMP\dot-e2c1-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

**User-verified focused GREEN:** 61 new E2-C1 + 32 accepted E2-B = **93/93 tests across 4/4 files** (2.44s). Next: full regression (projected **1,869/1,869 tests in 131/131 files**), `npm run lint`, `npx tsc --noEmit`, `npm run build` and `git status`. Full project GREEN and browser checks remain **unverified**.

## Browser acceptance

Start `npm run dev`; open `http://localhost:3000/explore?topic=circuit-components`.

1. **One scene:** Only the original DOT particle canvas renders Battery, Switch and Bulb, with intact E1-C relationships and existing 2 authored camera buttons. No reinitialization or second canvas.
2. **Smooth focus and overview:** Click **Inspect switch** and observe the camera pan/zoom smoothly over approximately 480 ms to a centered 2× live Switch; click **Circuit overview** to return smoothly to zoom 1. No physical circuit simulation or DOT-object morphing occurs.
3. **Rapid retarget:** During an unfinished transition, click the opposite viewpoint. Movement should begin from the **current displayed camera**, not jump to the original position. Repeated clicks should not cause shaking, jumps or multiple competing movements.
4. **Manual cancellation:** While a transition is moving, use **Zoom +/−**, **Pan mode dragging**, **Frame selected** and **Reset** separately. Each must immediately stop guided camera motion; manual action must remain in control. Resize mid-transition must stop it safely.
5. **Reduced motion:** In browser/OS accessibility settings turn on **Reduce motion** (or emulate `prefers-reduced-motion: reduce` using DevTools). Both viewpoint buttons should then **snap immediately** to the correct final camera, with no intermediate animation. Turn it off afterward.
6. **No scene edits:** Select Battery, run a camera transition to Switch, then verify Battery remains selected. The Switch stays at its real live position, and no scene-editing proposal/Apply/Undo receipt is consumed. Move Switch to a new location, click Inspect switch again and verify it frames the new live location.
7. **Session safety:** Switch to Sun & Earth and back: the previous camera transition must not resume; topic-keyed session camera/selection/Undo reset still works. Circuit-only buttons must not appear in Sun/Earth. Test keyboard activation and narrow viewport; no hydration/runtime/console error.
8. **Frozen modes:** `/`, `/infographic`, and `/studio` still load and behave as before; Sun/Earth Move/Return Earth, relationships, pan/zoom and B3/B4 workflows remain operational.

## Reporting

After automated verification and all browser checks, reply **"E2-C1 browser checks 1–8 passed"** or identify the failing step, observed behavior and any browser console error. E2-C1 only reaches **100% after explicit user acceptance**. E2-C2 guided teaching choreography is deferred until separately authorized. No merge/deployment or paid model API integration.
