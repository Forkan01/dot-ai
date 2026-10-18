# DOT AI — E2-A Viewpoint Contract Regression Acceptance

**Status:** E2-A automated GREEN and user-reported six-check browser smoke accepted (2026-10-18).

E2-A adds only **offline pure authored viewpoint contracts**, a two-view circuit fixture, and the test coverage. It **does not add visible Overview/Switch Focus controls yet**; this is intentional. E2-B is the separately gated camera/UI integration. Do not mark E2-A failed merely because a new viewpoint button does not appear. Do not claim the student can use an E2-A Switch Focus button in this milestone.

## Automated quality gate

First verify:
```powershell
git pull --ff-only
npx vitest run tests/e2aExploreViewpointContract.test.ts tests/e2aExploreViewpointFixtures.test.ts --reporter=dot *> "$env:TEMP\dot-e2a-focused.log"
Select-String -Path "$env:TEMP\dot-e2a-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

**User verified:** 44/44 focused tests in 2/2 files, then **1,776/1,776 full tests in 127/127 files**, passing `npm run lint`, `npx tsc --noEmit`, `npm run build` and clean synchronized Git. Browser smoke remains to be confirmed.

## Browser smoke, accepted functionality only

Run `npm run dev`, then test:

1. **Home:** `http://localhost:3000/` still shows the original prompt-first entry, Sun/Earth and Circuit lesson links, and no promise of arbitrary AI-generated visuals.
2. **Sun/Earth:** `/explore?topic=sun-earth-motion` still has one particle canvas, the original Move Earth/Return Earth behavior, correct selection/inspector, pan/zoom and the authored relationship between Earth and Sun.
3. **Circuit:** `/explore?topic=circuit-components` still shows the original Battery, Switch and Bulb DOT objects, authored explanations, and the accepted E1-C incoming/outgoing related-object controls.
4. **Safe interactions:** Original drag, Preview → explicit Apply → Undo, selection change, and reset behavior still work. No extra viewpoint controls or camera moves are injected by E2-A.
5. **Isolated views/modes:** Changing topic resets selection, camera and Undo receipt as in E1-B; `/infographic` and `/studio` remain functional, and no hydration/browser console errors appear.
6. **Keyboard/mobile:** Existing scene controls are keyboard reachable and usable at narrow viewport sizes.

No new browser actions are needed to exercise the pure E2-A preview API; its coordinate and validation behavior is covered by the automated tests.

**Acceptance:** only after focused/full tests, quality gates and user-reported browser smoke, E2-A may become **100%**. Do not merge/deploy or start E2-B until accepted.


## October 18, 2026 — Browser sign-off

The user responded **"verified, next"** after being asked to verify the six browser smoke regressions. Record this as **user-reported** passing browser acceptance. No assistant-run browser evidence or independently itemized checks are claimed. **E2-A 100% accepted; E2-B isolated RED preparation authorized.**
