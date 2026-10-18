# DOT AI — E3-G Guided Two-Dot Measurement Specification v1

**Status (2026-10-18): E3-G 100% USER-ACCEPTED.** All 8/8 browser checks passed by user report; 2,315/2,315 full regression (pre-lint-only correction), 65/65 post-fix dedicated tests, warning-free lint, TypeScript, production build and clean Git.

## Accepted baseline and educational goal

The agreed Explore-first roadmap remains E0 → E1 → E2 → E3 Explore interactions → E4 real AI API → E5 minimal Explore UI → E6 full validation. **E3-A, B, C, D, E and F are 100% user-accepted**. E3-F baseline: **2,250/2,250 Vitest tests in 145 files**, **64/64 dedicated**, ESLint/TypeScript/Next.js production build (7/7 static pages), clean Git and **8/8 browser checks confirmed by the user**.

E3-G extends *genuine interaction* rather than adding another automatic visual effect. On the Battery, Switch and Bulb guided object steps, the learner explicitly enables **Measure between two dots**, clicks two different **existing real DOT particles belonging to the guided object**, and sees their separation along the canvas coordinate plane. The existing canvas draws a thin, temporary line and two rings between their real live positions, with an accessible text result in **DOT canvas pixels**, not centimeters or physical distance. **No electrical, manufacturing, physics, anatomical or real-world size claim.** There is no per-dot edit, scene change, new AI route or additional render loop.

## Approved E3 reuse and strict scope

- Reuse `createExploreParticleDrillDownCue` and `pickExploreLiveParticle` from accepted E3-D. The accepted picker already checks authored identity, live DOT IDs/groups, nearest hit, per-dot radius and camera zoom tolerance using accepted `clientPointToStudentScene`. **Do not rewrite or modify it.**
- Reuse existing guide-step validation, DOT group's current live `x/y`, single `renderMultiObjectScene`, one `createAnimationLoop`, selected-object ring and accepted E3-D visual language.
- Reuse existing buttons, inspector and proper Pan/Select handling. E3-G never selects/changes an object and never starts dragging from a measurement-mode primary pointer click.
- No persistent measurement schema, custom physics, inferred semantic relationships, or fabricated connections between dots. The two-dot line is a geometric overlay only.
- Keep **E3-A/B/C/D/E/F** intact and frozen Infographic/Studio unchanged.

## Pure E3-G contract

New `lib/exploreDotDistance.ts` exports:

```ts
export type ExploreDotDistanceCueV1 = ExploreParticleDrillDownCueV1;
export type ExploreDotDistanceLiveGroup = Readonly<{
  objectId: string;
  dots: readonly Readonly<Dot>[];
}>;
export interface ExploreDotDistanceV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly firstDotId: number;
  readonly secondDotId: number;
  readonly firstX: number;
  readonly firstY: number;
  readonly secondX: number;
  readonly secondY: number;
  readonly dx: number;
  readonly dy: number;
  readonly distancePx: number;
}
export function createExploreDotDistanceCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreDotDistanceCueV1 | null;
export function measureExploreLiveDotPair(
  cue: ExploreDotDistanceCueV1,
  object: VisualObject,
  group: ExploreDotDistanceLiveGroup,
  firstDotId: number,
  secondDotId: number,
  width: number,
  height: number,
  cameraZoom: number
): ExploreDotDistanceV1;
```

### Pure validations and results

1. **Cue:** Delegate to `createExploreParticleDrillDownCue`. The validated overview returns null; object steps return exactly its five detached, trusted fields: authored `lessonId`, `stepId`, `objectId`, `tolerancePx: 12` and `maxDots: 8192`. Invalid metadata and viewport reject as accepted E3-D does.
2. **Pair measurement:** Pure and synchronous; no DOM, browser clock, mutable cache, random values, render commands, network or scene writes. Validate cue using accepted `pickExploreLiveParticle` with a guaranteed far-away pointer, so group/object/dot ownership, finite geometry, exact five cue keys, 8192 cap and camera range **0.5..3** are checked even before measuring. Dimension validation remains the accepted picker rule. Validate both IDs are distinct nonnegative safe integers, and both actual dots are **currently present in the validated guided target group**. Missing, duplicate, stale, forged, mismatched, malformed, nonfinite or out-of-bounds input throws `RangeError` rather than producing a plausible measurement.
3. **Real geometry:** `firstX/Y` and `secondX/Y` copy the **current live DOT coordinates**, not targetX/Y or past snapshots. `dx = secondX - firstX`, `dy = secondY - firstY`, and `distancePx = Math.hypot(dx, dy)`. All three must be finite (reject overflow). Distinct dots may legitimately overlap and measure **zero**, whereas selecting the same dot ID twice is rejected as a pair.
4. **Detached output:** exactly the 12 keys shown, independent and immutable-by-convention. Input can be deeply frozen; never alter object, group, dot, IDs, opacity, radius, geometry, targets, drawing order or the original scene. Repeated pure calls return equal but nonidentical result objects. Reversing dot IDs preserves distance magnitude but reverses dx/dy signs. No unit conversion or normalized-position reinterpretation.
5. **Click-time result vs live overlay:** The readout reflects the actual distance at the **second click**. The view-only canvas marker uses live dot IDs and draws between their **current frame** positions while active, without ever storing a new authoritative coordinate or recomputing a persistent edit. If dots later move independently, the marker follows; the text should clearly say it is a click-time snapshot.

## E3-G UI/canvas wiring after observed RED only

Authorized runtime changes: **only new `lib/exploreDotDistance.ts`**, small additive changes in `components/StudentExplore.tsx` and `components/SolarSystemCanvas.tsx`.

- **Student:** a native, keyboard-operable **Measure between two dots** toggle, only on Battery/Switch/Bulb teaching steps when the genuine scene is ready, absent on overview and Sun/Earth. Enter changes label to **Exit dot measurement** and displays instructions/status in the existing scrollable inspector. A revision-numbered nullable `dotDistanceCommand` carries only the trusted cue. The canvas emits a typed click-time `onDotDistanceChange` outcome so the UI can show **first dot chosen**, **distance measured** or **no hit**. A second click on the same ID keeps that dot anchored and prompts for a *different dot*. After a completed pair, a new click begins a fresh pair; exit clears all. Feedback clearly says canvas pixels, not physical units.
- **Canvas:** optional null-default command/callback and ref-owned measurement state, revalidate cue against **mounted authored circuit lesson, current real objects and group**. On an **explicit primary pointer down in Select mode only**, intercept solely measurement mode before existing E3-D/ordinary selection/drag handling. Use accepted E3-D's nearest real-dot picker with inverse camera. First hit anchors ID; second **different** real dot ID produces a detached distance snapshot from the current live group, without selection, drag, B3/B4 receipt mutation or pan. Miss clears any existing result but keeps measurement mode active. A same-ID click never yields a false zero-length measurement.
- **Live visuals:** in the *existing drawing pass after the existing renderer*, draw only a small static ring around each selected actual live dot; if two IDs have been chosen, draw a thin camera-scaled line connecting the **current actual x/y**, then two rings; use `context.save/restore`, existing camera transform and stable dot IDs. One dot → one marker, two dots → one line/two markers; no extra RAF, canvas, renderer, DOM overlay or canonical geometry modification. If either dot disappears, exit/clear rather than connecting unrelated dots.
- **Exclusivity/lifecycle:** New mode cancels E3-B Highlight, E3-C Movement, E3-D Inspect individual dots, E3-E Solo View and E3-F Reveal; starting any of those cancels measurement. E3-A object Inspect and E2 camera remain separate; Back/Next/Restart/Focus, Pan, topic change, drag/real property/scene edit, Apply/Undo, resize, timeline/sequence, unmount cancel. A static marker is compatible with reduced-motion. Exit must restore normal selection behavior; don't steal keyboard focus.
- **No additions** to accepted `Dot` type, DOT renderer, camera math, existing particle picker, E3-A/B/C/D/E/F modules, scene schema, persistence, AI routes, dependencies, Home/Infographic/Studio.

## RED → GREEN → browser gates

**RED:** Stage this spec, a typed intentionally throwing `lib/exploreDotDistance.ts` and new pure/UI contract tests only. User runs RED and reports actual failed/pass counts. Do not implement GREEN before observed RED.

**GREEN:** Add bounded pure logic and existing-canvas UI only after RED verified; run dedicated + accepted E3/A–F/E2 focused tests, full Vitest, ESLint, `npx tsc --noEmit`, Next.js build and clean Git. All target counts are projections until user logs prove them.

**Browser acceptance:** eight checks for: unchanged overview and object-only native action; two real DOT hit/measurement results at camera zooms; accurate current distance + canvas-pixel language; primary pointer select isolation; one/two live camera-scaled overlays; cancellation/exclusivity; mobile/keyboard/reduced-motion/topic reset; frozen routes and prior modes. Only explicit **user-confirmed 8/8** closes E3-G.

**After E3-G:** Reassess whether E3 interaction foundations are complete before authorizing additional modes. Avoid an endless series of decorative controls; next major steps remain E4 actual API, E5 clean UI, and later real authored object hierarchies/inside views.

**Hard exclusions:** no fabricated physical meaning, electric current simulation, new schema/DB, paid API call, merge, deployment, or modifications to frozen modes.


## October 18, 2026 — RED staged and user verification handoff

Created isolated `feature/e3g-guided-two-dot-measurement` from **fully user-accepted E3-F**, with **exactly four added files**, no runtime component edits:

- `docs/e3g-guided-two-dot-measurement-spec-v1.md` — this design contract and out-of-scope boundary.
- `lib/exploreDotDistance.ts` — typed E3-D-compatible cue, immutable live-group and distance result interfaces; **intentionally throwing RED placeholders**, imported nowhere by accepted runtime.
- `tests/e3gDotDistanceContract.test.ts` — **40** pure contract tests: reused E3-D authored cue; true DOT current positions and independent dot IDs; deltas and `Math.hypot` pixel distance; zero separation for distinct co-located IDs; symmetry, frozen data, safety/invalid IDs/duplicates, camera range and projection, no mutation/provider.
- `tests/e3gGuidedDotDistanceUi.test.ts` — **25** source-contract tests: explicit reversible object-only two-click mode, separate from E3-D picking, precise camera projection, one overlay/renderer/loop, lifecycle/exclusivity/Undo safety, accessible result in DOT canvas pixels, frozen routes.

**Total new RED tests: 65 across 2 new files.** Accepted E3-F baseline: **2,250 tests in 145 files** with lint, TypeScript, build, Git clean and explicit 8/8 browser user confirmation. Projected **eventual** E3-G full GREEN target: **2,315 tests across 147 files**; projected E2/E3-A–G focused target: **505 tests across 19 files**. These figures are arithmetic targets, **not passing evidence**. E3-G RED tests have **not** been run by the assistant or user yet.

### Windows PowerShell — run RED locally

```powershell
git fetch origin
git switch feature/e3g-guided-two-dot-measurement
git pull --ff-only
git status

npx vitest run tests/e3gDotDistanceContract.test.ts tests/e3gGuidedDotDistanceUi.test.ts --reporter=dot *> "$env:TEMP\dot-e3g-red.log"
Select-String -Path "$env:TEMP\dot-e3g-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If `git switch` cannot locate the newly fetched branch, use `git switch --track origin/feature/e3g-guided-two-dot-measurement`.

Failing tests are **intentionally expected** due to the inert pure API and absent UI. Report the actual **failed/passed/test file counts** plus any unexpected import/compile/setup errors. **Do not start GREEN until the RED output is reviewed.** Protect accepted E1/E2/E3-A–F, B3/B4, one-canvas engine/renderer, Infographic/Studio, persistence and provider routes. No merge, deployment or paid API.


## October 18, 2026 — RED observed; scoped GREEN committed

The user checked out `feature/e3g-guided-two-dot-measurement`, confirmed the branch is clean/synchronized, and ran both new RED files:

- **RED Test Files: 2 failed (2); Tests: 43 failed, 22 passed (65 total)**, duration **837ms**.
- The expected RED failures occurred against deliberately inert two-dot APIs and unimplemented UI; the full individual trace was not provided.
- Accepted E3-F baseline remains **2,250/2,250 full tests in 145 files**, successful lint/TypeScript/Next build, and 8/8 user-confirmed browser checks.

**E3-G GREEN implementation staged only on its feature branch** (three authorized runtime paths):

1. `lib/exploreDotDistance.ts`: pure delegated E3-D cue and live-group verification; strict distinct safe integer actual IDs, finite live x/y, `dx/dy/Math.hypot` separation in **DOT canvas pixels**, detached exact 12-field result, no scene writes/network/browser clock. Reuses the accepted E3-D nearest-dot picker for all live group, ownership, cue, canvas and zoom validation.
2. `components/StudentExplore.tsx`: native object-step-only **Measure between two dots / Exit dot measurement** control, `aria-pressed`/focus, revision-numbered optional cue, accessible first-dot and completed-distance readout, clear DOT canvas pixel/physical-unit distinction, mutually exclusive with E3-B/C/D/E/F. Back/Next/Restart/Focus/Pan cancel. Existing inspector, selection and camera controls remain.
3. `components/SolarSystemCanvas.tsx`: optional null-by-default measurement cue/readout/cancel callbacks; revalidates authored lesson against canvas-owned live scene/groups. Only opt-in Select-mode primary pointer clicks intercept before ordinary drag/select: first real picked ID anchors, same ID prompts different dot, second distinct ID creates a detached pure distance snapshot; a miss clears anchors, and after a completed pair a new click starts a fresh pair. The accepted camera-inverse projection and E3-D picker are reused. A thin line and one/two rings are drawn **view-only** between current actual live dot IDs, after the one existing renderer call and within its current camera transform; no extra loop/canvas/RAF. Real edit/drag/Apply/Undo, guide navigation, Pan, scene/timeline/sequence edits, resize, unmount/topic changes and switching E3 cue cancel safely. E3-A/B/C/D/E/F logic, renderer, schema, camera and frozen modes are unchanged.

**Source-level integration review** confirmed one `<SolarSystemCanvas>`, one `createAnimationLoop(`, one `renderMultiObjectScene(`, accepted E3-D/E/F rendering, no new network/provider access and **65 new tests unchanged (40 pure +25 UI)**. **This is NOT an observed passing GREEN result.**

### Local PowerShell GREEN verification

```powershell
git switch feature/e3g-guided-two-dot-measurement
git pull --ff-only
git status

npx vitest run tests/e3gDotDistanceContract.test.ts tests/e3gGuidedDotDistanceUi.test.ts
npx tsc --noEmit

npm run lint
npx vitest run
npm run build
git status
```

Expected/projection **only**: **65/65 dedicated E3-G** and **2,315/2,315 full Vitest across 147 files**. The extended E2/E3-A–G focused regression is projected **505 tests across 19 files**. Do not claim GREEN until the user's local logs prove it. If failures occur, share the exact error and stop before browser QA. A successful automated gate will be followed by eight user-performed browser acceptance checks; **E3-G is not 100% accepted** until all 8/8 pass.

There are no merges, deployment, paid API integration, frozen Infographic/Studio changes or new circuit-physics claims.


## October 18, 2026 — User-run full GREEN evidence and single lint correction

The user uploaded local PowerShell logs from a clean and synchronized `feature/e3g-guided-two-dot-measurement` checkout at `cb96fe7`. These confirm:

- **Dedicated E3-G tests:** **65/65 passed in 2 files** (40 contract + 25 UI), 937ms.
- **Complete Vitest regression:** **2,315/2,315 passed across 147/147 test files**, duration 61.98s.
- **TypeScript:** `npx tsc --noEmit` passed with no errors.
- **Next.js 16.3.5 production build:** `npm run build` passed compilation and TypeScript, generated **7/7 static pages**.
- **Git:** branch synchronized and working tree clean after build.
- **ESLint:** `npm run lint` exited with **0 errors and one warning**, `react-hooks/exhaustive-deps` at `components/SolarSystemCanvas.tsx:1265:6`: the existing canvas-rendering `useEffect` dependency list omitted stable `stopDotDistance`. This is **not a warning-free lint result**.
- Existing Vite native config-loader ESM/CommonJS advisory during Vitest is nonblocking.

**Bounded fix:** commit `11a5f114a89f3f5d5ca6d0bbacb28a1cad7b8beb` adds **only `stopDotDistance`** to the existing rendering effect dependency array. Callback identity is already stabilized with `useCallback`, so no new renderer/RAF/geometry/picking logic was changed. Source compare with the user-verified implementation shows **one changed line in `components/SolarSystemCanvas.tsx`**. The fix still needs user-run lint/typecheck/build validation; do not claim warning-free ESLint yet.

### Next short local verification

```powershell
git pull --ff-only
git status
npm run lint
npx tsc --noEmit
npm run build
npx vitest run tests/e3gDotDistanceContract.test.ts tests/e3gGuidedDotDistanceUi.test.ts
git status
```

The full 2,315/2,315 regression was verified before this narrowly scoped hook dependency fix; there is no behavioral code change. Proceed to eight browser checks only after lint is clean and post-fix checks succeed. The milestone is **NOT 100% accepted** before explicit user browser acceptance; no merge, deployment, API charge or frozen mode change.


## October 18, 2026 — Post-fix automated GREEN complete; browser acceptance pending

The user pulled one-line `stopDotDistance` dependency fix through `ba319e1`, then repeated the following **twice** in a synchronized clean Git checkout:

- `npm run lint` completed with **0 errors and 0 warnings**.
- `npx tsc --noEmit` completed with **0 TypeScript errors**.
- `npm run build` succeeded (Next.js 16.3.5, successful compilation and TypeScript, **7/7 static pages generated**).
- Dedicated `e3gDotDistanceContract.test.ts` + `e3gGuidedDotDistanceUi.test.ts`: **65/65 tests passed, 2/2 test files**.
- `git status`: working tree clean and synchronized with origin after build and tests.

The separate earlier **full regression 2,315/2,315 across 147/147 test files** remains evidence from **before** the one-line stable-hook-dependency change; no measurement/renderer behavior or test assertions changed afterward. The existing Vitest native-loader CommonJS/ESM configuration advisory is nonblocking.

The assistant created `docs/e3g-browser-qa.md` with **eight manual acceptance checks**, covering authored object-only activation, genuine two-real-DOT selection, exact canvas-pixel geometry, repeated pair/same-dot/miss and camera zoom, live marker/read-only safety, E3-B/C/D/E/F exclusion, editing/Pan/resize/mobile/reduced motion, topic reset and frozen-route regressions. This documentation-only handoff does not alter application code.

**E3-G is NOT yet 100% accepted.** The user must explicitly confirm all 8/8 browser checks. After acceptance, **review E3 completeness before authorizing more controls or advancing to E4**. No merge, production deployment, paid AI integration or frozen-mode changes authorized.

## October 18, 2026 — E3-G accepted, E3 review required next

The user explicitly confirmed **E3-G browser checks 1–8 passed**. The accepted outcome is a view-only measurement between two real live DOT particle IDs with a temporary line and click-time distance in DOT canvas pixels. The user previously supplied passing dedicated and full Vitest results, warning-free lint, TypeScript, successful production build and clean Git (see the automated GREEN section). **E3-G is now 100% user-accepted.** Preserve E1/E2 and E3-A through E3-G. The next action is a **roadmap review** of E3 completeness and E4 readiness, not automatic further E3 coding, a merge, a provider call or a production deployment. Infographic and Studio remain frozen.
