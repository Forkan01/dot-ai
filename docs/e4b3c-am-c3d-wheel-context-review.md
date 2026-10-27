# E4-B3C-AM-C3D — Recognizable Wheel Context + Separate Contact View

**Status:** Implementation committed; Windows verification, mechanical review, and desktop/mobile visual acceptance **PENDING**.  
**Base:** `feature/e4b3c-am-c3c-mechanical-geometry`.  
**Design intent:** Address the October 27 browser finding: C3C geometrically aligns pads to rim sidewalls, yet the isolated mechanism is not visually recognizable enough without labels.

## Reference and viewpoint decision

Caliper-style rim brakes mount above the tire, with arms that reach around it to pads on the wheel rim. The dual-pivot variant commonly has an offset pivot, so this stylized depiction **does not claim** to reproduce an exact dual-pivot linkage. Consult the actual manufacturer/service geometry before treating a future motion model as mechanical truth.

Background references used solely to inform the authored educational illustration:
- Park Tool — Dual Pivot Brake Service: https://www.parktool.com/en-us/blog/repair-help/dual-pivot-brake-service
- Park Tool — Rim Brake Identification: https://www.parktool.com/en-int/blog/repair-help/rim-brake-identification
- Sheldon Brown — Caliper Brakes: https://sheldonbrown.com/calipers.html

**Important separation of views:**
1. **Left / side-view wheel context:** a hand-authored full circular tire and rim, 20 spokes, hub, fork, visible arching caliper, cable, brake lever. This is an *illustrative context composition*, **not** a geometrically faithful orthographic projection of the hardware or a wheel contact measurement.
2. **Right / frontal contact section:** unchanged C3C pad-to-rim fixture, with released/engaged states and measured sidewall clearance (12 vs. 0 drawing units). This is a **different viewpoint** with deliberate schematic dimensions; its clearance check is not general physics validation.

Do not concatenate these planes or claim matched coordinate scale. Do not claim physical contact in the wheel-context scene based on model-created relationship anchors. An expert still needs to review caliper design choice, tire/rim structure, cable attachment, fork mounting, and pad movement.

## New isolated files

- `lib/rimBrakeC3DWheelContext.ts` — deterministic authored semantic `Plan`, topology-stable path IDs, full wheel/tire/rim rings, individual spoke paths, fork/caliper/levers.
- `components/AmC3DWheelContextReview.tsx` — read-only DOT SVG gallery with **two separate perspectives**, part selection, dot-vs-fine-contour toggle and released/engaged contact choice.
- `app/am-c3d-preview/page.tsx` — new local preview route only.
- `tests/e4b3cAMC3DWheelContext.test.ts` — 12 networkless fixture, geometry, rendered markup, and isolation checks.
- This note.

**Frozen:** C3B and C3C routes, C2/C3 geometry and diagnostic files, Gemini native scripts and AM-A validation/preview, saved scenes, /explore, /infographic and all existing production API routes. No new credentials, provider calls, or project writes.

## Windows verification

From a clean working tree and with `npm run dev` stopped before building:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-am-c3d-wheel-context-reference
git status
npx vitest run tests/e4b3cAMC3DWheelContext.test.ts tests/e4b3cAMC3CMechanicalGeometry.test.ts tests/e4b3cAMC3VisualReview.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected targets, not accepted evidence:** 12 focused C3D tests, 34 combined C3D/C3C/C3B tests, and no lost baseline tests. Full suite should rise from C3C's 3,518 passing with 2 skips by the 12 new tests *only if* tests are discovered correctly and no other files changed. TypeScript and build must pass on Windows; if `.next/dev/types/validator.ts` is stale and corrupt, stop all Next processes and clear only generated `.next` before retesting.

## Visual evaluation

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

Open **http://127.0.0.1:3000/am-c3d-preview** at 100% browser zoom.

1. Before clicking `Reveal labeled parts`, identify **wheel / tire / fork / caliper / cable**. Do they read as a bicycle assembly rather than detached strokes? Review both `DOT points only` and `DOT + fine contours` — paused visuals should remain attractive.
2. Verify the wheel has radial spokes, clearly circular tire/rim and distinct hub; no invented polyline should join neighboring spokes.
3. Toggle **Pads engaged** and **Pads released** for the **right-hand** contact section. Expect 0.0 / 0.0 and 12.0 / 12.0 drawing-unit sidewall clearances respectively. No claim that wheel context moves or that this represents physical brake dynamics.
4. Reveal labels and select each semantic part. Confirm highlighting affects the correct independently owned component.
5. Check responsive layout at ~390px viewport, keyboard control focus/operation, high contrast and readable dots without needing 100% desktop zoom.
6. Open the Next dev overlay if it shows `1 Issue`: record that actual error. A good-looking preview does not resolve unrelated runtime/hydration issues.
7. Capture screenshots of unlabeled wheel context and close-up in both pad states. Score C1 recognizability / relationships / clarity / educational accuracy separately. **No C3D visual acceptance without human review.**

## Next after quality sign-off

Once a curated DOT visual is recognizable, design a **versioned semantic plan** and translate curated path relationships into restricted AI planning constraints for C4. A second Gemini live trial always needs a new explicit authorization. This C3D branch remains offline and read-only.
