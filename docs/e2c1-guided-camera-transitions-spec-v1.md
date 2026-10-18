# DOT AI — E2-C1 Smooth, Interruptible Explore Camera Transitions v1

**Status:** E2-C1 full tests 1,869/1,869, TypeScript and build user-verified; ESLint purity failure repaired in source, local re-verification and browser acceptance pending (2026-10-18).

## Accepted baseline and scope

- E0, E1-A, E1-B, E1-C, E2-A, E2-B: **100% user-accepted**.
- E2-B baseline: locally verified **1,808/1,808 Vitest tests in 129/129 files**, focused **46/46**, lint/TypeScript/build and clean Git; user replied **"Verified"** to browser checks 1–7. Browser acceptance was user-reported, not independently browser-run by the assistant.
- Feature branch: `feature/e2c1-guided-camera-transitions` created from accepted `feature/e2b-explore-viewpoint-controls`. No merges, deployments, dependencies, API calls or changes to frozen Infographic/Studio.
- This is **stage 1 of E2-C**. E2-C1 introduces safe smooth *camera* movement only. **E2-C2** may choreograph authored teaching text and steps after a separate spec/RED/GREEN/acceptance gate. E2-C1 does not create object internals, electric physics, 3D geometry, particle choreography or AI visuals.
- Preserve one `SolarSystemCanvas`, original `studentCanvasViewport` camera transforms, E1 authored lessons and relationships, E2-A validated preview destinations, E2-B circuit-only Overview/Inspect Switch controls, B3 approval/B4 Undo, Sun/Earth, Studio/Infographic.

## New pure contract — `lib/exploreCameraTransition.ts`

```ts
import type { StudentCanvasViewport } from "@/lib/studentCanvasViewport";

export const EXPLORE_CAMERA_TRANSITION_MS = 480;

export interface ExploreCameraTransition {
  readonly from: StudentCanvasViewport;
  readonly to: StudentCanvasViewport;
  readonly startedAtMs: number;
  readonly durationMs: number;
}

export interface ExploreCameraTransitionFrame {
  readonly camera: StudentCanvasViewport;
  readonly progress: number;    // linear elapsed fraction clamped [0,1]
  readonly complete: boolean;
}

export function createExploreCameraTransition(
  from: StudentCanvasViewport,
  to: StudentCanvasViewport,
  startedAtMs: number,
  durationMs?: number
): ExploreCameraTransition;

export function sampleExploreCameraTransition(
  transition: ExploreCameraTransition,
  nowMs: number
): ExploreCameraTransitionFrame;
```

Rules:

- Strict finite numeric camera components. Camera zoom must remain within the **existing** [0.5,3] limits; offsets finite. Reject null, invalid/missing components, NaN, Infinity, negative/non-finite start times and duration outside **120–1200 ms** with `RangeError`. No clamping invalid input into accepting it. `startedAtMs >= 0`.
- `createExploreCameraTransition` validates and **detaches** start/end camera objects, with default duration **480 ms**, no mutation, clocks, scheduler, DOM, global mutable state, browser storage or network calls.
- Sampling requires finite `nowMs >= 0`, validates transition, returns independent values; `progress = clamp((now-start)/duration,0,1)` with no time-driven side effects. For even a past timestamp, camera exactly equals `from`; at or after end, camera exactly equals `to` and `complete:true`. Monotonic times produce monotonic progress; deterministic under repeat/reordered samples.
- Use **ease-in-out cubic** for zoom and offsets: `ease(p) = p<0.5 ? 4*p^3 : 1-(-2*p+2)^3/2`. Sample path always respects zoom limits; no overshoot. `progress` reports actual linear elapsed fraction, not eased fraction.
- The result is purely a **view camera**, never selection, DOT particle geometry, object state, B3 proposal, Undo receipt or instruction to update any scene.
- Zero-distance (equal source/destination cameras) is allowed: all samples remain at the same camera, completion still follows elapsed time; UI may skip RAF for identical cameras.

## E2-C1 UI integration (GREEN only, after verified RED)

Within **`components/StudentExplore.tsx` only**, retain the accepted E2-B `navigateToViewpoint` click path and its exact validation against `activeLesson`, **live** `currentObjects`, E2-A `getCircuitExploreViewpoints` / `createExploreViewpointPreview`, and same window-based intrinsic canvas dimensions. Before acting, cancel any previous transition. Then:

1. Respect `window.matchMedia("(prefers-reduced-motion: reduce)").matches` (with safe feature availability check) to **snap exactly** to the E2-A destination `setViewport(result.camera)` without scheduling frames. The existing E2-B snap path must remain as a reduced-motion fallback.
2. Otherwise start a transition from the **current displayed camera** (ref synchronized with viewport state and RAF updates) to `result.camera`, using the **first `requestAnimationFrame` callback timestamp** as the transition start and **480-ms default duration**. The first frame begins at progress 0. A single `requestAnimationFrame` chain samples the pure module at subsequent RAF timestamps, calls `setViewport(frame.camera)`, and ends on an exact destination. Never queue competing RAF chains; avoid impure `performance.now()` reads inside the React component.
3. Cancellation must stop the frame request and invalidate stale callbacks on: another viewpoint click, **Zoom ±**, **Pan mode pointer movement** through `onPanRequest`, **Frame selected**, **Reset**, resizing, unmount/topic switch; ideally when object dragging publishes a changed scene. Cancellation must preserve the camera at its most recent sampled frame so manual navigation continues naturally (except Reset/new viewpoint, which explicitly chooses a different camera). Never cancel B3/B4 edits or suppress their receipts.
4. Use refs for request IDs, latest camera and generation; release pending frames on cleanup (e.g., `cancelAnimationFrame`). Handle quick repeated click, late RAF callbacks and topic switches safely.
5. Keep status messaging accurate: a transition is a **camera-only guided movement**; `role="status"` and `aria-live="polite"` remain. Do not announce "completed" until final frame; interruption may show an interrupted status. Reduced motion and same-camera requests are immediate.
6. No browser clock or media-query read during SSR. No use of CSS transform on a second canvas, no independent RAF particle loop. The existing canvas renderer reads `viewport` prop, only camera changes.
7. E2-B's existing static test expects literal `setViewport(result.camera)` within the click handler; keep that legitimate reduced-motion path. Other E1/E2 tests should remain untouched unless one narrowly proven obsolete assertion requires documented supersession (do not edit at RED stage).

## RED → GREEN verification gates

1. RED: add only **this spec**, a typed **inert** `lib/exploreCameraTransition.ts` placeholder and **new test files**, leaving all accepted code/tests unchanged. User runs focused RED, shares actual failure counts and any unexpected compile errors.
2. GREEN: implement pure timing/validation and wire it into existing `StudentExplore.tsx`; add manual QA documentation. User verifies focused GREEN before full regression.
3. Full Vitest against E2-B **1,808 tests/129 files** plus newly staged tests; run lint, `tsc --noEmit`, Next.js production build, clean Git. Totals should be reported as **projected** before user evidence.
4. Browser QA: circuit overview→switch-focus smoothly moves/zooms, fast repeated clicks retarget from current view, manually pan/zoom or reset interrupts immediately, resize/topic switch cleanup, reduced-motion snap, keyboard/mobile, no object/Undo changes, Sun/Earth and frozen Infographic/Studio smoke. E2-C1 **100% only after user confirms**.
5. **Do not** merge/deploy, install dependencies, call paid AI, build E2-C2 choreography or alter particle engine without subsequent explicit approval.

## PowerShell RED handoff

```powershell
git fetch origin
git switch --track origin/feature/e2c1-guided-camera-transitions
npx vitest run tests/e2c1ExploreCameraTransition.test.ts tests/e2c1CameraTransitionUi.test.ts --reporter=dot *> "$env:TEMP\dot-e2c1-red.log"
Select-String -Path "$env:TEMP\dot-e2c1-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

RED exit status nonzero is intentionally expected. Do not start GREEN until user reports actual results.


## October 18, 2026 — RED checkpoint staged

The new `feature/e2c1-guided-camera-transitions` branch was created from accepted E2-B and contains **exactly four new files**, with **no changes to existing application, renderer, camera, lessons, tests, Infographic/Studio, dependencies or provider settings**.

- `lib/exploreCameraTransition.ts`: typed **inert RED placeholder**; the factory deliberately retains the start camera and the sampler reports no progress. This must not be treated as an implemented transition.
- `tests/e2c1ExploreCameraTransition.test.ts`: **34 tests** for finite/bounded cameras, input detachment, timestamp/duration validation, deterministic cubic ease-in-out, endpoints, zero-distance views, and no scene/Undo/AI side effects.
- `tests/e2c1CameraTransitionUi.test.ts`: **27 tests** for an explicit-click RAF camera path, reduced motion, cancellation on repeated clicks/manual zoom/pan/reset/frame/resize/unmount, current displayed camera retargeting, no edit/Undo side effects, and original one-canvas, Sun/Earth/Infographic/Studio regression.
- Total **61 new RED tests in 2 test files**. Accepted base: **1,808 tests/129 files**; projected fully GREEN: **1,869 tests/131 files**. These are **targets**, not verified test results.
- **Stop at RED.** The user must run focused tests and report the actual failed/passing counts. Do not start pure transition GREEN or `StudentExplore.tsx` UI wiring until RED verification.

```powershell
git fetch origin
git switch --track origin/feature/e2c1-guided-camera-transitions
npx vitest run tests/e2c1ExploreCameraTransition.test.ts tests/e2c1CameraTransitionUi.test.ts --reporter=dot *> "$env:TEMP\dot-e2c1-red.log"
Select-String -Path "$env:TEMP\dot-e2c1-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

Estimated E2-C1 progress **30%** at this spec/RED handoff; E2-B remains **100% accepted**.


## October 18, 2026 — User-verified RED checkpoint

The user fetched and checked out `feature/e2c1-guided-camera-transitions` and ran the 61 intentionally RED tests:

```powershell
npx vitest run tests/e2c1ExploreCameraTransition.test.ts tests/e2c1CameraTransitionUi.test.ts --reporter=dot *> "$env:TEMP\dot-e2c1-red.log"
```

Reported local result: **2/2 files failed; 42 tests failed, 19 passed (61 total)**, duration **2.40s**. This is the deliberate RED checkpoint. GREEN is authorized **now**, limited to `lib/exploreCameraTransition.ts` and `components/StudentExplore.tsx` plus a new E2-C1 browser QA document. Preserve original E2-C1 tests, all E1/E2 accepted renderer/camera/viewpoint helpers, Infographic/Studio, package manifest and API paths. No merges/deployments.

E2-C1 estimated progress **40%** at this verified RED gate.


## October 18, 2026 — GREEN committed, focused local verification pending

Following **user-verified RED (42 failed, 19 passed, 61 total)**:

1. `lib/exploreCameraTransition.ts` now implements strict finite/bounded source/destination camera validation, 120–1200ms durations (default 480ms), deterministic clamped timestamps, cubic ease-in-out interpolation and exact detached endpoint cameras. Pure functions own no DOM/RAF/network/objects/particles. Weighted offset interpolation avoids overflow for very large but individually finite input offsets.
2. `components/StudentExplore.tsx` still uses only the E2-A authored circuit preview destination and original `SolarSystemCanvas`. E2-C1 adds one camera-only RAF scheduler, refs for latest displayed camera, pending frame ID and stale-callback generation. Clicking another viewpoint cancels and retargets from the **displayed** frame. Zoom ±, pan, Frame selected, Reset, resize and unmount/topic switch cancel guided motion. Reduced-motion and equal-camera clicks snap exactly using the accepted `setViewport(result.camera)` fallback. Only camera state and viewpoint feedback are updated by viewpoint navigation, with no selection/Apply/Undo changes.
3. `docs/e2c1-browser-qa.md` stages browser verification for transition timing, rapid retargeting, manual cancellation, reduced-motion preferences, object/Undo isolation, topic and frozen-mode regressions.
4. The **original 61 E2-C1 RED tests in 2 new files remain unchanged**. GitHub compare against accepted E2-B shows only `StudentExplore.tsx` changed among existing source files; the renderer, viewport helpers, accepted scene/lesson/viewpoint contracts, tests, Infographic/Studio, APIs and dependencies are untouched.

**Static source review is not executable test evidence.** Focused GREEN target: new **61 E2-C1 tests + 32 accepted E2-B tests = 93/93 across 4 files**. Complete regression target: **1,869/1,869 across 131 files**. User must run those gates plus lint, TypeScript, production build, clean Git and 8 browser QA checks. **Estimated E2-C1 progress: 85%; not user-accepted.** No merge, deployment or E2-C2 work.

### Focused GREEN handoff

```powershell
git pull --ff-only
npx vitest run tests/e2c1ExploreCameraTransition.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e2c1-focused.log"
Select-String -Path "$env:TEMP\dot-e2c1-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If any focused tests fail, use the assertion details from the same log to make the smallest bounded E2-C1 repair *before* running full regression.


## October 18, 2026 — Focused GREEN locally verified by user

The user pulled current E2-C1 GREEN on `feature/e2c1-guided-camera-transitions` and executed:

```powershell
npx vitest run tests/e2c1ExploreCameraTransition.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e2c1-focused.log"
```

**Actual local results: 4/4 test files passed, 93/93 tests passed, duration 2.44s** (61 new E2-C1 + 32 accepted E2-B regression). Focused GREEN is user-verified. This does not yet prove full project regression or live browser behavior.

**Next gates:** full Vitest `1,869/1,869` projected tests in `131/131` projected files, `npm run lint`, `npx tsc --noEmit`, `npm run build`, clean synchronized `git status`, then user-confirmed eight browser QA checks in `docs/e2c1-browser-qa.md`. Do not declare E2-C1 accepted or start E2-C2 before these gates and explicit user acceptance. **Estimated E2-C1 progress: 90%.**

```powershell
git pull --ff-only
npx vitest run --reporter=dot *> "$env:TEMP\dot-e2c1-full.log"
Select-String -Path "$env:TEMP\dot-e2c1-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```


## October 18, 2026 — Full regression GREEN; React purity lint repair pending local retest

User local run on E2-C1 commit `3041bba`:

- `npx vitest run --reporter=dot`: **1,869/1,869 tests passed across 131/131 files**, duration 41.66s.
- `npx tsc --noEmit`: **passed**.
- `npm run build`: **passed** (Next.js 16.3.5 Turbopack, static pages 7/7).
- `git status`: clean, tracking feature branch.
- `npm run lint`: **FAILED** with one `react-hooks/purity` error in `components/StudentExplore.tsx:258`, where `performance.now()` was called in the React component's `navigateToViewpoint` handler. This means the automated quality gate **had not passed** despite the passing tests/build.

**Bounded remedy committed after error report:** Do not disable or suppress ESLint. Instead initialize the pure `createExploreCameraTransition(start, result.camera, nowMs)` lazily using the timestamp of the first `requestAnimationFrame` callback, and sample with the same clock in subsequent frames. This avoids impure clock reads during React render while preserving the strict 480ms duration, current camera retargeting, cancellation, reduced-motion snap and view-only state changes. The first RAF frame starts at progress zero. Adjust only the **single obsolete source-inspection test** in `tests/e2c1CameraTransitionUi.test.ts` that demanded the old `performance.now()` implementation; it now requires the first-frame RAF timestamp and explicitly rejects `performance.now()`. No other E2-C1 or accepted tests changed. No renderer/particles/Infographic/Studio/dependency/paid provider edits.

**Retest required:** after pulling the repair, run `npm run lint`, focused camera tests, `npx tsc --noEmit`, and `npm run build`, then full Vitest to confirm **1,869/1,869** still passes on the repaired SHA and Git remains clean. Those are unverified on the fix until the user runs them. After all automation is green, perform browser QA 1–8. **E2-C1 ~92%, not accepted**.

```powershell
git pull --ff-only
npm run lint
npx vitest run tests/e2c1ExploreCameraTransition.test.ts tests/e2c1CameraTransitionUi.test.ts tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e2c1-focused-retest.log"
Select-String -Path "$env:TEMP\dot-e2c1-focused-retest.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npx tsc --noEmit
npm run build
npx vitest run --reporter=dot *> "$env:TEMP\dot-e2c1-full-retest.log"
Select-String -Path "$env:TEMP\dot-e2c1-full-retest.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
git status
```
