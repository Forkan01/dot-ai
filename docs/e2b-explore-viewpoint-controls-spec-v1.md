# DOT AI — E2-B Circuit Explore Viewpoint Controls v1

**Status:** E2-B 100% USER-ACCEPTED — 1,808/1,808 automated GREEN and user-confirmed browser verification (2026-10-18).

## Accepted baseline

- E0, E1-A, E1-B, E1-C and E2-A: **100% user-accepted**.
- The user's most recent E2-A evidence: **1,776/1,776 full Vitest tests across 127/127 files**, focused 44/44, ESLint/TypeScript/build GREEN, clean tracked Git, then explicit **"verified, next"** confirming browser smoke. This is user-reported browser verification, not independently executed by the assistant.
- E2-B isolated branch: `feature/e2b-explore-viewpoint-controls`, based on accepted `feature/e2a-explore-viewpoints-contract`. No merge/deployment, paid API usage, package changes or edits to Infographic/Studio.
- Frozen core: one original `SolarSystemCanvas` with `viewport` prop, existing camera in `lib/studentCanvasViewport.ts`, E1-A lesson schema, E1-C relationships, B3/B4 user approval/one-use Undo. Preserve SSR/hydration and topic-keyed session resets.

## Scope: real student-facing camera navigation

In `components/StudentExplore.tsx`, for the **circuit-components lesson only**, expose exactly two authored viewpoint choices in the existing **Explore camera controls** area:

1. **Circuit overview** (`circuit-overview`) — restore identity camera zoom 1 and offsets 0; do **not** reset scene, Undo, selected object, or lesson.
2. **Inspect switch** (`switch-focus`) — use `createExploreViewpointPreview(getCircuitExploreViewpoints(), activeLesson, currentObjects, "switch-focus", width, height)` to frame the real live Switch 2× through the accepted `frameStudentCanvasObject` helper. If Switch was legitimately dragged/edited, target the **current live position**, never its authored original coordinates.

Both are **view-only, immediate camera snaps**—not a 3D inside view, new particle animation/choreography, active electrical simulation, or an AI-generated diagram. E2-C may add camera transitions after a separate gate. **Focus is not selection**; entering a viewpoint must not automatically select Switch, change objects, publish a B3 edit, or consume Undo receipt.

## UI and safety contract

- Import/reuse only accepted `getCircuitExploreViewpoints` and `createExploreViewpointPreview` from E2-A. No duplicate camera math, new canvas instance, engine effect or scene ownership.
- Author the group with `role="group" aria-label="Authored circuit viewpoints"`. Two native `<button type="button">` controls from the E2-A fixture, clear visible names, focus indicators, accessible labels and native `disabled={!liveSceneReady}` before the matching canvas publishes current scene objects. Use authored titles/copy, not user-provided strings.
- Source of truth: `liveSceneReady` from existing E1-B exact scene count/order/shape/label guard; derive `currentObjects` from real `onSceneChange` callbacks. User interaction must validate the view against E2-A's canonical lesson/live geometry and allowlisted viewpoint ID; handle failure without changing camera or scene (readable local status).
- Pass current canvas dimensions at click time: `window.innerWidth`, `window.innerHeight`; `SolarSystemCanvas` already sets its intrinsic width/height from these same values during resize. Never read browser globals during SSR render. No immediate camera jump before a click.
- On success, call **only** `setViewport(result.camera)` plus a concise status update (view name and authored description). Do **not** call `setSceneCommand`, `setSelectedObjectId`, `setObjects`, approval/Undo refs or their callbacks. Existing pan, zoom, frame-selected, reset-view and topic switching still work.
- A status region uses `role="status"` / `aria-live="polite"` and explicitly distinguishes this from a physical circuit simulation; no incorrect active pressed state after manual pan/zoom. Message means **last requested viewpoint**, not persistent selection.
- No authored viewpoint controls for Sun/Earth in E2-B. Its existing Move/Return Earth and E1-C relationship UI remain intact. Circuit-only Infographic remains unsupported.
- Existing relationship link selection does not change merely because a viewport choice was clicked. No loss of pending B3 proposal/B4 receipt when changing the camera. Topic switches, however, continue to remount `StudentExploreSession` and reset stale state.

## Tests and deliberate legacy-gate update

RED stage: add only this specification and new tests in:
- `tests/e2bExploreViewpointUi.test.ts` (static/SSR integration, accessibility, gating, one canvas, existing features).
- `tests/e2bViewpointNavigationSafety.test.ts` (accepted E2-A pure camera behavior, unchanged scene, live-point recenter and regression safety).

Do **not** change existing source or E2-A tests during RED. The test `tests/e2aExploreViewpointFixtures.test.ts` currently asserts `expect(source).not.toContain("createExploreViewpointPreview(")` because E2-A intentionally had no UI. **That assertion becomes obsolete when E2-B integrates the approved viewpoint controls.** In GREEN, change only this one negative assertion to a positive E2-B UI-boundary expectation; keep the other E2-A tests and behavior untouched. This is a transparent, documented supersession—not bypassing accepted safety.

After the user reports a real local RED failure count, implement GREEN as a small additive `StudentExplore.tsx` change, with the one documented E2-A legacy assertion update. Do not modify renderer, camera helpers, E1 contracts, fixtures, backend, dependencies, Infographic/Studio.

## Verification and acceptance gates

1. User runs focused E2-B RED suites and reports actual failed/passing counts.
2. Assistant implements GREEN on this branch; user reruns new E2-B suites (all passing).
3. User runs full Vitest regression, lint, TypeScript, production build, clean Git. Baseline **1,776 tests / 127 files** plus new E2-B test count; no totals claimed until RED staged and verified.
4. Real browser QA at `/explore?topic=circuit-components`: disabled while unloaded, overview, focus, click/keyboard accessibility, live Switch movement recenter, no selection edit, B3 Apply/Undo, topic reset, Sun/Earth regression and untouched Infographic/Studio. User's explicit sign-off required for **E2-B 100%**.
5. Only after E2-B acceptance discuss E2-C guided viewpoint transitions/inside-view content. No merge, deployment or automatic provider calls.

## PowerShell RED verification

```powershell
git fetch origin
git switch --track origin/feature/e2b-explore-viewpoint-controls
npx vitest run tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e2b-red.log"
Select-String -Path "$env:TEMP\dot-e2b-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

RED is expected to fail in the UI integration suites; do not treat a nonzero exit as an accepted regression. Wait for actual local evidence before writing GREEN.


## October 18, 2026 — RED checkpoint staged

GitHub compare against accepted `feature/e2a-explore-viewpoints-contract` shows **exactly three new files**: this specification and **two new test files**. No existing application, E2-A contract, canvas renderer, accepted test, project manifest, Infographic or Studio has been edited.

- `tests/e2bExploreViewpointUi.test.ts`: **19 tests**, including intentionally failing camera control wiring, scene readiness, circuit-only gating, accessible status, single canvas and the documented E2-A no-UI assertion supersession.
- `tests/e2bViewpointNavigationSafety.test.ts`: **13 tests**, covering real Switch camera centering, moved scene positions, no selected-object or mutation command, scene identity rejection, no provider access, original Apply/Undo and new click-handler safeguards.
- Total **32 new E2-B tests across two files**. The old accepted baseline is **1,776 tests across 127 files**. Projected fully GREEN after E2-B is **1,808 tests across 129 files**. Do not present predicted local RED failure counts as verified.
- **STOP at RED checkpoint:** user must run tests and supply the real failed/passing counts. Only then may GREEN change `components/StudentExplore.tsx` and that single obsolete negative assertion in `tests/e2aExploreViewpointFixtures.test.ts`; no frozen files, providers or dependencies.

```powershell
git fetch origin
git switch --track origin/feature/e2b-explore-viewpoint-controls
npx vitest run tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot *> "$env:TEMP\dot-e2b-red.log"
Select-String -Path "$env:TEMP\dot-e2b-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

Estimated E2-B progress **30%** at RED handoff. E2-A remains **100% accepted**.


## October 18, 2026 — Locally verified RED checkpoint

The user fetched and checked out `feature/e2b-explore-viewpoint-controls` and ran `npx vitest run tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts --reporter=dot`. Their local output confirms **2/2 test files failed, 16 tests failed and 16 passed (32 total), duration 1.65 seconds**. This is the deliberate RED state.

**GREEN authorization:** implement strictly the existing Explore view-only camera controls; alter only `components/StudentExplore.tsx` and the one explicitly superseded E2-A no-UI assertion in `tests/e2aExploreViewpointFixtures.test.ts`. Preserve both new E2-B RED suites unchanged. Existing E2-A camera/fixture contract, renderer, Infographic/Studio and B3/B4 actions remain frozen. Do not assert tests passing until user local GREEN execution.

E2-B progress estimate **40%** at this gate.


## October 18, 2026 — GREEN committed; local GREEN not yet run

E2-B implementation now committed on `feature/e2b-explore-viewpoint-controls` after the user's **16 failed/16 passed RED** checkpoint.

**Committed source changes:**
- `components/StudentExplore.tsx`: import the accepted E2-A pure `createExploreViewpointPreview` and authored `getCircuitExploreViewpoints`; add a session-local viewpoint status; derive circuit-only options; expose native keyboard-friendly buttons in the existing Explore camera panel, disabled until `liveSceneReady`; call `createExploreViewpointPreview(circuitViewpoints, activeLesson, currentObjects, viewpointId, window.innerWidth, window.innerHeight)` only inside an explicit click handler. Success invokes **only** `setViewport(result.camera)` and `setViewpointFeedback`. Errors update feedback and leave camera/scene unchanged. Buttons never issue selection, edit or approval/Undo commands. Sun/Earth has no circuit-only buttons.
- `tests/e2aExploreViewpointFixtures.test.ts`: replace its **single obsolete negative** assertion `not.toContain("createExploreViewpointPreview(")` with a positive `toContain` assertion, with a rationale comment. The other E2-A fixture/renderer/camera regressions remain untouched.
- `docs/e2b-browser-qa.md`: seven browser checks focusing on identity overview, live switch recentering, view-only selection/Undo safety, keyboard/mobile, topic reset and frozen modes.
- Original **32 E2-B RED tests are unchanged**. Static GitHub preflight checked the guarded handler, exact E2-A call, accessible circuit-only fixture options, one original canvas, no editor state setters in the new handler, the one documented assertion repair, and preserved legacy behavior. Static checks are **not executable Vitest or browser evidence**.

GitHub comparison to E2-A shows **only** those two existing files altered; other E2-B additions are its specification, 2 test files and browser QA. The renderer, underlying lesson/camera/viewpoint contracts and fixtures, original safety implementation, Infographic, Studio, APIs and dependencies remain unchanged.

**Next checkpoint:** user pulls this branch and runs the E2-B 32 tests **plus** the changed 14-test E2-A fixture suite: projected **46/46 in 3 files**. Only after focused GREEN, run the full project suite (projected **1,808/1,808 in 129 files**), lint, TS, build, clean Git and seven real browser checks. **E2-B is estimated ~85%, not accepted until explicit user sign-off.**

```powershell
git pull --ff-only
npx vitest run tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts tests/e2aExploreViewpointFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e2b-focused.log"
Select-String -Path "$env:TEMP\dot-e2b-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If any tests fail, inspect the exact assertion messages before attempting the smallest bounded repair; no merge/deployment/provider/next-stage work is authorized.


## October 18, 2026 — Focused GREEN locally verified

The user pulled E2-B GREEN code from the tracking feature branch and ran:

```powershell
npx vitest run tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts tests/e2aExploreViewpointFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e2b-focused.log"
```

Actual local result: **3/3 test files passed; 46/46 tests passed** (32 new E2-B + 14 E2-A fixtures), duration **1.92 seconds**. This verifies the focused GREEN checkpoint and the intentionally superseded E2-A no-UI assertion.

**Still pending:** complete regression (projected 1,808/1,808 across 129 files), `npm run lint`, `npx tsc --noEmit`, `npm run build`, synchronized clean `git status`, and user browser checks 1–7 in `docs/e2b-browser-qa.md`. Do not claim E2-B 100% or start E2-C before both remaining gates pass. **Estimated E2-B progress: 90%.**

Next local verification:

```powershell
git pull --ff-only
npx vitest run --reporter=dot *> "$env:TEMP\dot-e2b-full.log"
Select-String -Path "$env:TEMP\dot-e2b-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```


## October 18, 2026 — Full automated GREEN user-verified

User checked out the E2-B tracking branch, pulled the latest docs, and executed every automated quality gate locally:

- `npx vitest run --reporter=dot`: **129/129 test files passed, 1,808/1,808 tests passed** (35.04 seconds).
- `npm run lint`: passed (ESLint).
- `npx tsc --noEmit`: passed.
- `npm run build`: passed (Next.js 16.3.5 Turbopack; compile, TypeScript, and all seven static pages generated successfully).
- `git status`: branch synchronized with `origin/feature/e2b-explore-viewpoint-controls`; **working tree clean**.
- Prior focused E2-B + E2-A fixture gate: **46/46 tests across 3/3 files passed**.

**Automated E2-B GREEN is now verified.** Remaining acceptance gate: user's real-browser verification of **checks 1–7** in `docs/e2b-browser-qa.md`, especially Circuit Overview/Inspect Switch on one canvas, live moved Switch centering, selection/approved Apply/Undo preservation, responsive keyboard accessibility, and untouched Sun/Earth/Infographic/Studio. Do not declare E2-B 100% or open E2-C before explicit browser acceptance. Estimated E2-B progress: **95%**. No merge/deployment or provider/cost change.


## October 18, 2026 — User acceptance / E2-B closed

After verifying focused **46/46**, full **1,808/1,808 tests in 129/129 files**, ESLint, TypeScript, Next.js production build and a clean synchronized Git working tree, the user was asked to check all seven browser acceptance areas in `docs/e2b-browser-qa.md`. The user replied **"Verified"**, confirming browser acceptance. This is **user-reported** browser verification, not independent browser execution by the assistant.

**E2-B is 100% accepted.** The accepted `feature/e2b-explore-viewpoint-controls` feature includes the two Circuit camera-only buttons, reuses the original viewport and canvas, preserves real DOT object state, and retains the approved Apply/Undo pathways. E0, E1-A, E1-B, E1-C and E2-A remain accepted.

**No merge, deployment, dependency change or new model API integration has occurred.** E2-C (guided camera transitions, accessibility and cancellation) is the suggested next separately gated milestone; do not create an E2-C implementation branch or make code changes without the user's agreement.
