# DOT AI — T25-A2-B Camera Zoom, Pan and Scene Framing Spec v1

Status: **T25-A2-B ACCEPTED — 1,378/1,378 automated tests and user-confirmed browser camera/regression checks** (October 16, 2026).
Stable base: `feature/t25-a2-explore-workspace`, T25-A2-A accepted in the browser with **1,335/1,335 tests**, lint, TypeScript and production build passed. This new, isolated branch is `feature/t25-a2-b-viewport`. Do not merge to `main` or `development` without explicit approval.

## Product purpose

DOT Explore will let students zoom toward a concept, pan around the diagram, reset the full view, and frame a selected object **without changing the underlying scene geometry or particle identities**. Objects continue to be editable/inspectable: selected objects must remain accurately hit-testable and draggable at any supported camera zoom or offset.

This is a view-only camera, not an orbital simulation, not a layout transformation and not a new dot renderer.

## Mathematical contract

Camera `StudentCanvasViewport` has `zoom`, `offsetX`, `offsetY`. Scene points use intrinsic canvas pixels; screen points also use intrinsic canvas pixels, before CSS scaling:

```text
screenX = sceneX * zoom + offsetX
screenY = sceneY * zoom + offsetY

sceneX = (screenX - offsetX) / zoom
sceneY = (screenY - offsetY) / zoom
```

- `createStudentCanvasViewport()`: identity camera `{zoom:1,offsetX:0,offsetY:0}`; no global state.
- `projectStudentCanvasPoint(camera, point)` / `unprojectStudentCanvasPoint(camera,point)`: exact inverses up to floating-point accuracy; reject invalid zoom, nonfinite input or result.
- `clientPointToStudentScene(clientX,clientY,bounds,width,height,camera)`: use existing `clientPointToCanvas` for CSS-to-intrinsic scaling, then inverse camera transform, maintaining pointer capture beyond bounds.
- `zoomStudentCanvasViewport(camera,factor,width,height,anchor?)`: positive zoom factor, clamp zoom to [0.5,3]; preserve the scene point under the user-provided screen-space anchor or the intrinsic viewport center. If zoom is already at a bound, don't shift the anchor. Reject invalid finite viewport/dimensions/anchor/factor. Pure/detached output.
- `panStudentCanvasViewport(camera,dx,dy)`: apply finite screen-pixel delta without modifying zoom or any scene object; pure output.
- `frameStudentCanvasObject(camera,normalizedPosition,width,height)`: preserve zoom, bring selected object's *real scene position* to screen center. Reject invalid viewport dimensions/normalized positions.
- `resetStudentCanvasViewport()`: identity camera, including offset reset; no scene mutation.
- All operations validate dangerous input and have no browser APIs, persistence, model calls, timers or external dependencies. Reject nonfinite overflow and malformed states.

## Canvas integration contract

Use the existing T12–T18 `SolarSystemCanvas`, no extra Canvas, no copying the scene or using CSS-only `transform:scale`. Add **optional** camera props, so `/studio` without those props behaves exactly as before.

- Draw particles and selection outline in the camera transform on the Canvas2D context; clear the *whole visible canvas* in identity space on zoomed frames. Restore transforms after drawing even if rendering throws. Never mutate particle pixel coordinates or normalized object positions just to zoom.
- Convert all Select-mode pointer events via inverse camera mapping *before* passing them to existing T13 `beginPreviewDrag` and `updatePreviewDrag`. CSS-scaled bounding boxes and captured pointer movement remain correct. Object coordinates remain untouched by changing camera.
- Add a distinct `pan` interaction mode: drag the canvas background **or** over an object to move the camera, without selecting, editing or dragging that object. Select mode continues the current drag behavior. Only primary pointer/button input; capture/release pointer consistently; guard against multi-pointer and resize.
- Canvas keeps a single existing animation/render loop and two DOT scene objects; camera edits do not reset it and do not reinitialize or save the scene. Keep static SSR and hydration-safe initial camera.
- `StudentExplore` surfaces accessible, real **Zoom in**, **Zoom out**, **Reset view**, **Frame selected**, **Select mode**, **Pan mode** buttons and the current zoom percentage, with a keyboard-selectable navigation strip. Frame Selected disabled if no selected object; no inert controls. Bound the zoom to keep particle dot sizes readable.
- The existing A2-A Understand/Properties educational inspector and original Move/Return Earth button must continue to work with the camera at any zoom. `/studio`, `/infographic` and `/` routes are unchanged.
- Responsive viewport: honor intrinsic canvas size; avoid applying transforms to DOM panels. Reduced motion: no new forced animation for camera operations (immediate viewport changes are acceptable).
- A2-B version one does **not** claim wheel/pinch gesture zoom, orbit physics, 3D spatial navigation, saving camera state or generalized auto-fit-to-content. Explicit toolbar buttons and pan mode come first.

## Test-driven workflow

**T25-A2-B1 RED**: pure `lib/studentCanvasViewport.ts` functions exist with typed placeholders intentionally throwing `Error`; tests verify inverse transform math, CSS pointer mapping, anchored/clamped zoom, panning, framing, reset, validation and immutability. **T25-A2-B2 RED**: SSR/source-wiring tests require true camera props, inverse pointer mapping inside the real canvas, Canvas2D transform + safe clear, explicit pan interaction, real accessible controls, unchanged legacy navigation. No modifications to `SolarSystemCanvas.tsx` or `StudentExplore.tsx` until the user verifies local RED.

After RED, implement GREEN on this branch in small verified commits. Run focused tests, full Vitest, ESLint, TypeScript and Next.js build. **Do not claim GREEN until local Windows results are supplied.** Then perform browser QA: zoom-center anchoring, select/drag at nonidentity camera, pan mode over objects with no object movement, framing, reset, pointer across resize and mobile, while Infographic/Engine Lab remain unmodified.

No public deployment, feature merge, AI API calls, database/auth changes or additional dependencies in B.


## October 16, 2026 — RED checkpoint committed

From the confirmed accepted A2-A branch, created `feature/t25-a2-b-viewport` and committed:

- `lib/studentCanvasViewport.ts`: pure typed camera interfaces and zoom limits, with **intentionally RED** projection, inverse, CSS client pointer, anchored zoom, pan and framing functions. Only the identity camera and reset are implemented as trivial constants at RED.
- `tests/t25CanvasViewport.test.ts`: **26 pure camera unit tests** for inverse mapping, CSS scaling, pointer capture outside bounds, zoom anchoring/limits, panning, framing selected object, validation, no mutation or network access.
- `tests/t25ExploreCameraWiring.test.ts`: **14 SSR/source-contract tests** for optional canvas viewport props, Canvas2D camera transform, complete canvas clear, explicit select/pan pointer modes, controlled camera toolbar with accessible buttons and continued A2-A/Engine Lab compatibility.

**40 new tests in 2 files.** At the latest verified A2-A baseline **1,335 tests in 106 files**, the projected GREEN total is **1,375 in 108 files**, **not** a verified test result.

No modifications to `StudentExplore.tsx`, `SolarSystemCanvas.tsx`, scene primitives, editor, animation loop, routes or CSS were made when staging RED. The existing A2-A functionality remains fully present on the current branch. RED failures must be observed locally before GREEN coding.

### Local first-time checkout and targeted RED (PowerShell)

Stop `npm run dev` with Ctrl+C, then:

```powershell
git fetch origin
git switch --track origin/feature/t25-a2-b-viewport
npx vitest run tests/t25CanvasViewport.test.ts tests/t25ExploreCameraWiring.test.ts --reporter=dot
```

**Expect failures.** The source intentionally throws unimplemented errors and lacks the new real camera UI. The focused reporter should limit output; if Vitest still prints all failed assertions, save them to a log **outside** the repository (e.g. PowerShell `... *> "$env:TEMP\dot-t25-a2-b-red.log"`) and show only `Get-Content "$env:TEMP\dot-t25-a2-b-red.log" -Tail 16`. Only the `Test Files` and `Tests` summary is needed.

If the branch already exists locally, run `git switch feature/t25-a2-b-viewport` and `git pull --ff-only` instead of a new track checkout. Never run `git pull origin feature/t25-a2-b-viewport` while still on A2-A, because that could mix feature histories.

After user RED confirmation, implement B GREEN in small commits with the full suite, ESLint, TypeScript, production build and physical browser acceptance. No merge or public deployment without explicit approval.


## October 16, 2026 — RED observed; GREEN implementation awaiting local verification

User switched to `feature/t25-a2-b-viewport` and ran the targeted RED tests using compact Vitest output redirected to a temporary log. The last 14 lines showed **the terminal's final numbered failure marker `[33/33]`**, confirming the expected 33 failing assertions for missing camera functions and controls. The excerpt did not include the complete Vitest Tests summary; the full failure/pass split should not be treated as independently observed. The `ÔÇª` gibberish in the displayed log is console encoding, not an application or test error.

**GREEN work on this isolated branch, NOT YET run locally:**
- `lib/studentCanvasViewport.ts` now provides strict pure camera projection/inverse, CSS-to-intrinsic pointer mapping, anchored zoom with 0.5–3 limits, pan, frame-selected and reset; rejects malformed/nonfinite results and never touches scene particles.
- `components/SolarSystemCanvas.tsx` supports optional camera/mode props. Pointer hit-testing and editing use inverse-mapped scene points; pan mode captures display-pixel pointer displacement without selecting/moving objects. Canvas2D drawing saves the context, clears the full untransformed viewport, applies translate/scale, and restores the context, leaving DOT's existing scene and animation loop intact. Legacy Engine Lab gets identity camera by default.
- `components/StudentExplore.tsx` adds real keyboard buttons for **Select**, **Pan**, **Zoom in**, **Zoom out**, **Frame selected**, **Reset view**, a zoom percentage readout, and responsive independent inspector scrolling.
- Added **3 more direct integration tests** in the math suite for T13 zoomed hit-testing, moving Earth under inverse mapping while Sun and particle identities remain unaffected, and scene immutability across zoom/pan/framing. This increases the full B test count from 40 RED contracts to **43 focused GREEN contracts** across the same 2 files. Combined projected total: **1,378 tests across 108 files** (previous fully verified 1,335/106 + 43/2), **not a measured result**.

**Local GREEN gate**:

```powershell
git pull --ff-only
npx vitest run tests/t25CanvasViewport.test.ts tests/t25ExploreCameraWiring.test.ts --reporter=dot
npx vitest run --reporter=dot
npm run lint
npx tsc --noEmit
npm run build
git status
```

Any failed test, ESLint/type/build issue must be fixed on this feature branch then rerun. Do not mark automated GREEN or browser accepted from GitHub source inspection. After GREEN, use `docs/t25-a2-b-browser-qa.md` for actual object drag/zoom/pan and regression checks; visual source smoke tests alone are insufficient. Do not merge to `main` or `development` without explicit user approval.


## October 16, 2026 — Local automated GREEN fully confirmed

User pulled `d772b59` on `feature/t25-a2-b-viewport` and supplied successful Windows PowerShell verification output:

- T25-A2-B focused camera/scene tests: **43/43 passed** across the dedicated camera files.
- Full Vitest regression suite: **1,378/1,378 passed**, projected 108 test files (log excerpt confirms test count but not the exact test-file count).
- `npm run lint`: passed, no ESLint errors.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed, compiled optimized Next.js 16.3.5 app; prerendered `/`, `/explore`, `/infographic`, `/studio` and built the existing dynamic AI API routes.
- `git status`: working tree clean, current branch synchronized with `origin/feature/t25-a2-b-viewport`.

**Conclusion: T25-A2-B automated GREEN verified**. Browser acceptance is **not yet confirmed**. Specifically inspect whether Select-mode pointer hit-testing/dragging still matches transformed objects at zoom and after pan, whether Pan mode over objects only changes camera offsets, whether Frame selected truly centers a selected object without editing the underlying properties, and mobile toolbar/inspector overlap. See `docs/t25-a2-b-browser-qa.md`. Preserve isolated branch; no merge to `main`/`development` or deployment without explicit authorization.


## October 16, 2026 — T25-A2-B browser acceptance complete

User explicitly confirmed: **“T25-A2-B browser verification passed. All five camera and regression checks worked. Continue to the next DOT AI milestone.”** This confirms the manual checks they selected—zoom, selection and dragging at zoom, pan without editing object properties, framing/reset, and Move Earth / Infographic / Engine Lab regressions. A full separate nine-point formal QA checklist was published; do not claim every item was independently observed beyond the user-confirmed five checks. Automated gate previously verified 43/43 focused and 1,378/1,378 full Vitest tests, lint, type checking, production build and clean Git.

**Milestone B complete.** The next planned T25-A3 is student Infographic presentation polish: keep original T24 guide/timeline engines and authoring functions, but make the student `/infographic` route a simpler learning-first experience with editing/export controls reserved for legacy `/studio`. Begin a new branch for T25-A3 RED tests; no merge into `main` or `development`.
