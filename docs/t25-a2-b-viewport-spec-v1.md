# DOT AI — T25-A2-B Camera Zoom, Pan and Scene Framing Spec v1

Status: **RED contract staged; local RED verification pending** (October 16, 2026).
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
