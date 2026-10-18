# DOT AI — E2-C1 Browser QA: Guided Camera Only

**Status (2026-10-18): E2-C1 100% user-accepted.** Post-fix ESLint, TypeScript, all 1,869/1,869 Vitest tests across 131/131 files, production build, and clean synchronized Git working tree were reported passed. Browser checks 1–8 were previously user-confirmed passed.

E2-C1 moves the **existing camera only**. All DOT particles, edited geometry, selection, E1-C relationships, B3 Apply/B4 Undo and the underlying single canvas must behave exactly as before.

## Automated checks (user-run first)

From `feature/e2c1-guided-camera-transitions`:

```powershell
git pull --ff-only
npx vitest run tests/e2c1ExploreCameraTransition.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e2c1-focused.log"
Select-String -Path "$env:TEMP\dot-e2c1-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

**User-verified prior run:** 93/93 focused tests and **1,869/1,869 full tests across 131/131 files** passed; TypeScript and Next.js build passed, Git clean. **ESLint failed** once on `performance.now()` in the React handler. The repair starts transition timing from the first RAF callback, with a single corresponding E2-C1 test expectation corrected. After pulling the fix, **rerun lint and the entire automated suite** before browser QA; no post-fix GREEN has been reported yet.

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

## October 18, 2026 — Browser acceptance reported

The user explicitly reported: **"E2-C1 browser checks 1–8 passed."** Record those eight browser checks as **user-verified**. This is not an independently captured browser run. The later first-RAF-timestamp lint repair remains subject to user-run local lint/focused/full Vitest/TypeScript/build checks. **Do not declare E2-C1 100% complete until all post-fix automated gates are green.** Keep E2-C2 isolated in its own spec/feature branch until this gate is satisfied.

## October 18, 2026 — Final post-repair GREEN and E2-C1 acceptance

User supplied local PowerShell output after pulling E2-C1 branch commit `70b0ed2`: `npm run lint` **passed** (no errors); `npx tsc --noEmit` **passed**; `npx vitest run` **1,869/1,869 passed, 131/131 files, 45.75s**; `npm run build` **passed** (Next.js 16.3.5, seven static pages); `git status` **clean** and tracking origin. Vitest emitted a non-blocking Vite future-native config warning. Together with earlier user confirmation **"E2-C1 browser checks 1–8 passed"**, this meets all E2-C1 acceptance criteria: **100% closed**. This is user-supplied local evidence; not an independent assistant-run build/browser session. E2-C2 RED may now begin on its isolated feature branch. No merge/deployment authorized.
