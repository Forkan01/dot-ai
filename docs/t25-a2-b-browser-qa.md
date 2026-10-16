# DOT AI — T25-A2-B Zoom/Pan/Framing Browser Acceptance

Status: **not yet run; awaiting full automated GREEN**. Base A2-A has user-confirmed acceptance and 1,335 passing tests. B adds an independent student camera but must not change the original DOT scene/editor.

## Start

```powershell
git pull --ff-only
npm run dev
```

Open `http://localhost:3000/explore` in a Chrome profile without the extension(s) previously causing a root hydration mismatch.

## Test the real interactive canvas (mark B1–B9 PASS/FAIL)

1. **Default:** Explore renders one Sun/Earth DOT canvas; zoom reads **100%**, **Select** active, **Frame selected** initially disabled. Original Understand/Properties inspector and Move Earth work.
2. **Zoom:** Click **Zoom in** once (125%) and **Zoom out** to 100%. At repeated presses, zoom stops at 300% and 50% respectively. Dot/selection visuals enlarge or shrink while semantic X/Y and object IDs remain unchanged.
3. **Hit testing at zoom:** At 150–200%, click a visible Sun or Earth object *where it is now drawn*. The correct object selects; click and drag Earth at the zoomed location and verify the same object moves instead of teleporting or selecting empty space.
4. **Pan over an object:** Click **Pan**, drag starting directly on Earth and then in empty canvas. The whole scene translates together; **Earth's real normalized X/Y values must NOT change**, and object selection should remain unchanged. This must work at 100% and 200%.
5. **Pan → Select:** After panning, switch back to **Select**, click Sun/Earth at their current on-screen location, and drag. Only the intended object moves; the pan mode does not stay active and pointer capture terminates after release.
6. **Frame selected:** With an actual selection and real Properties loaded, press **Frame selected**. The selected object moves to center of viewport (view-only) without its normalized coordinates changing. Frame should remain disabled when no object is selected or no property snapshot exists.
7. **Reset & animation independence:** Click **Reset view**, verify zoom **100%**, offsets reset (original Sun/Earth positions visible), and selection/scene values remain intact. At nonidentity zoom repeat **Move Earth** and **Return Earth**; particles should animate with no camera snap or duplicated canvas.
8. **Keyboard/mobile/resizing:** Navigate toolbar using Tab, Space/Enter on buttons; focus is visible. At responsive width ~390px, camera toolbar and inspector do not cover one another and inspector can scroll. Resize with camera active; selection hit-testing still matches the transformed visual objects.
9. **Other routes unchanged:** Home prompt, `/infographic` Start guide → Animate explanation, and `/studio` Shape Morph Demo still work; no new browser console errors or automatic AI/network requests.

If B1–B9 pass, report `B1–B9 PASS`; if a step fails, send only the failed step, browser/viewport, expected vs actual, and a screenshot or console snippet. **Source-string and SSR tests cannot substitute for actual pointer/keyboard acceptance.**

This QA does not test pinch/wheel zoom, simulated orbital physics, persistence, authentication or AI-generated arbitrary lessons, which are not implemented in this slice.
