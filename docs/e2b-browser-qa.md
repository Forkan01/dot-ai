# DOT AI — E2-B Browser Acceptance: Authored Circuit Viewpoints

**Status:** E2-B 100% accepted — automated GREEN and user-confirmed seven-area browser verification (2026-10-18).

## Automated GREEN must come first

From `feature/e2b-explore-viewpoint-controls` run:
```powershell
git pull --ff-only
npx vitest run tests/e2bExploreViewpointUi.test.ts tests/e2bViewpointNavigationSafety.test.ts tests/e2aExploreViewpointFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e2b-focused.log"
Select-String -Path "$env:TEMP\dot-e2b-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

**User-verified automated GREEN:** 46/46 focused tests in 3/3 files, **1,808/1,808 full tests in 129/129 files**, successful `npm run lint`, `npx tsc --noEmit`, `npm run build`, and clean synchronized `git status`. The only remaining acceptance gate is the seven browser checks below.

## Browser verification

Run `npm run dev` and open `http://localhost:3000/explore?topic=circuit-components`:

1. **Single original canvas:** Battery, Switch and Bulb use the same moving DOT particles and E1-C relationships; there is one interactive canvas. The top-right camera panel has two authored buttons: **Circuit overview** and **Inspect switch**. Before the circuit scene is ready they are disabled, then enabled.
2. **Circuit overview:** First pan/zoom. Press **Circuit overview**. The camera returns to identity zoom 1 and offsets 0, showing the scene as a whole. Existing objects and selection do not reset or change.
3. **Switch Focus:** Press **Inspect switch**. The same canvas now frames the *real* Switch at 2× without changing its shape, particle count or position. Visible accessible feedback says **Camera-only** and describes the conceptual illustration, not physics.
4. **Moved live Switch:** Drag Switch to a visibly different location using the original drag interaction, then press **Inspect switch** again. The camera centers on the **new live location**, not the original fixture coordinate. No second renderer or scene reload occurs.
5. **Selection, approval and Undo:** Select Battery, then press **Inspect switch**. Battery remains selected (focus is camera-only). Preview a permitted visual move → **Apply** → **Undo** as previously accepted. Camera clicks do not consume a proposal or receipt or apply an edit; camera zoom, pan, Frame selected and Reset remain functional.
6. **Safe transitions:** Test keyboard Tab/Enter/Space on both buttons, screen-reader labels and polite feedback, narrow mobile viewport and resize. Switching lesson topics resets camera, selection, approval/Undo receipts and E2-B feedback through the existing keyed session; the two viewpoint buttons appear **only** in the circuit lesson.
7. **Sun/Earth and modes:** On `/explore?topic=sun-earth-motion`, there must be **no circuit viewpoint group**, and Move/Return Earth, pan/zoom, object relationships and Infographic link keep working. `/`, `/infographic` and `/studio` remain functional; invalid topic URLs safely fall back. Verify no hydration/runtime console errors.

These are **immediate, view-only camera changes**. E2-B does not add inside/3D object geometry, physics simulation, camera animation or arbitrary AI. E2-C is separately gated.

## Reporting and acceptance

Respond **“E2-B browser checks 1–7 passed”** or provide failing check, observed behavior and any console message. E2-B reaches 100% only after verified focused/full GREEN and explicit user browser acceptance. No merge/deployment or subsequent milestone without acceptance.


## October 18, 2026 — Acceptance sign-off

Following successful automated verification (46/46 focused, 1,808/1,808 full, lint/TS/build/clean tracked Git), the user replied **"Verified"** to the requested browser QA checklist. Record checks 1–7 as **user-confirmed**; do not claim separate assistant-run browser evidence.

**E2-B accepted at 100%**. No merge/deployment and no E2-C implementation has been performed.
