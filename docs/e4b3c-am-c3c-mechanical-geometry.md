# E4-B3C-AM-C3C — Mechanically Coherent DOT Geometry (Offline Candidate)

**Status:** Implementation committed; Windows regression and visual acceptance **pending**.  
**Parent:** `feature/e4b3c-am-c3b-rim-brake-visual-review`.  
**Intent:** Fix the C3B screenshot's obvious pad/rim misalignment without making more Gemini requests or inflating dot density.

## Change scope

New files only:
- `lib/rimBrakeC3CReference.ts`: hand-authored 2D geometry for two explicit states (released/engaged) and a narrowly scoped actual-path pad-to-rim clearance checker.
- `components/AmC3CBrakeComparison.tsx`: read-only React/real SVG DOT circles + owner-specific contour lines, baseline-vs-revised panel, state and inspection controls.
- `app/am-c3c-preview/page.tsx`: isolated browser route `/am-c3c-preview`.
- `tests/e4b3cAMC3CMechanicalGeometry.test.ts`: 14 offline validation, contact, regression and SSR/security checks.
- This runbook.

**Frozen:** `lib/rimBrakeReference.ts`, `components/AmC3BrakeVisualReview.tsx`, `app/am-c3-preview/page.tsx`, C2 diagnostics, AM-A/AM-B live Gemini transport and validation, Explore and Infographic renderers and persistence. No edits to older accepted files.

## Mechanical depiction and limitations

- **Main subject:** a deliberately simplified *frontal wheel/rim cross-sectional schematic* for a cable-actuated rim brake. Brake arms, brake pads, tire and rim share this right-hand view and nominal coordinate scale.
- **Left lever:** conceptual inset; visually connected by the cable, **not** drawn at actual scale relative to the wheel/caliper. Labels in the UI explicitly state this limitation.
- **Wheel context:** separate tire cap and two metal-rim sidewalls make the opposing braking surfaces legible; a frontal cross-section is not a photo of a complete wheel.
- **Two states:** the released state offsets pad faces 12 drawing units from their corresponding rim sidewalls, while engaged aligns pad-face lines with both rim sidewall lines (0 drawing units). This is a fixed authored visual state change, not measured motion, physics or guaranteed real brake kinematics.
- **Contact validation:** `inspectC3CPadRimContacts` derives left/right clearances and vertical overlap from **actual path geometry** (`pad-face` and `rim-*-sidewall`). Merely inventing consistent relationship anchor claims cannot fool this particular curated check. This check is **not** a general AI visual planner or scientific validator; it has assumed named vertical segments.
- **DOT identity:** all points are sampled from independent named paths with the inherited DOT sampler. No raster fallback, unrestricted SVG input, arbitrary scripts, auto-approval or saved scene mutation.

## Verification commands (Windows)

Run from a clean working tree, after stopping the existing Next dev server if needed:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-am-c3c-mechanical-geometry
git status
npx vitest run tests/e4b3cAMC3CMechanicalGeometry.test.ts tests/e4b3cAMC3VisualReview.test.ts tests/e4b3cAMC3RimBrakeReference.test.ts tests/e4b3cAMC2VisualQuality.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

Expected, not yet observed: 14 new focused tests. C3B had 8 tests, C3 had 9, and C2 had 13: 44 focused checks across four files, subject to local verification. No Gemini API calls. Full-suite counts must be read from Windows output rather than predicted as accepted evidence.

Then start `npm run dev -- --hostname 127.0.0.1` and visit **http://127.0.0.1:3000/am-c3c-preview**.

## Browser quality review

1. At 100% zoom, compare **Previous geometry** and **Revised geometry** before revealing labels. The revised geometry appears first on small devices and at right on wide desktops. Does the revised front-view brake and wheel read as a genuine mechanism rather than arbitrary letter-like strokes?
2. Compare `DOT points` with `DOT + contours`; the latter draws only separately owned geometry. Confirm readability when paused.
3. Start in `Pads engaged`: both pad surfaces must visibly touch the **rim sidewalls** on opposite sides, not the tire. Verify the on-page clearance readout reads `0.0` on both sides. Change to `Pads released`; look for a visible gap on each side and readout `12.0`.
4. Click `Reveal labels and inspect`; select pads, rim, tire, cable and caliper, and check ownership/highlighting. Baseline intentionally has no separate `tire` selection.
5. Inspect a phone-sized viewport (390 CSS px), keyboard focus, Tab/Enter/Space, and browser reduced-motion. This page does not animate.
6. Record screenshots and human assessment using C1 rubric. Verify that a student recognizes the intended cable-actuated rim brake and that cable/pivot/pad geometry is not mechanically misleading. Note any shape/topology/viewpoint errors.
7. If the Next dev overlay says “1 Issue”, open and capture the actual issue details; do **not** assume it was fixed merely because an unrelated geometry preview renders.

## Acceptance boundary

**Passing tests proves only deterministic geometry contracts, not physical/mechanical correctness or recognizability.** C3C remains a quality candidate until human review and complete regression evidence are green. Do not upgrade Gemini prompts, modify C3B or auto-import this geometry into AM-A/AM-B or classic Explore. No real provider trial is authorized.
