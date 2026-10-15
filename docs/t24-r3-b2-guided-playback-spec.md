# DOT AI T24-R3-B2 — Guided Animation Playback Contract v1

Status: **R3-B2-A fully verified GREEN; R3-B2-B integration RED next** (October 15, 2026). R3-B1 is verified GREEN: 1,204/1,204 tests across 98 files; lint, type check, build and clean working tree. R2 manual guided mode passed eight real browser checks.

## Goal

Let a learner explicitly opt into **timed semantic explanation playback** without altering the existing DOT particle timeline. Keep the R2 manual guide as default and fully functional. The R3-A choreography sampler and R3-B1 per-element DOM/Canvas drawing consume a separate, bounded guide clock, not the T17 timeline. No database, paid API requests, autogeneration, simulated orbital physics or persistence changes.

## R3-B2 development gates

1. **R3-B2-A RED/GREEN**: Pure playback state reducer and accessible standalone teaching playback controls; no browser integration. The RED contract tests must fail for unfinished behavior, then be verified GREEN with lint/build.
2. **R3-B2-B RED/GREEN**: Integrate both into `InfographicLivePreview` with a **single browser animation frame loop** that independently advances whichever of the DOT and guide clocks are playing. Apply the choreography frame to relationship canvas and DOM only if animated-guide mode is explicitly active, preserving the unchanged R2 manual route. Create focused regression tests and verify in real browser.
3. **R3-C**: Mobile, preference/accessibility, performance and visual regression polish before release.

**Do not implement B2-B in the B2-A RED step.** Only add pure typed placeholders, this specification, and RED tests. Preserve existing two canvases and all R2 controls.

## R3-B2-A pure state contract

New `lib/infographicGuidePlayback.ts`:

```ts
type InfographicGuidePlaybackMode = "manual" | "animated";

interface InfographicGuidePlaybackState {
  readonly mode: InfographicGuidePlaybackMode;
  readonly playing: boolean;
  readonly timeMs: number;    // integer, inclusive [0,totalDuration]
  readonly stepIndex: number; // valid authored step index
}

type InfographicGuidePlaybackAction =
  | {readonly type: "start"}
  | {readonly type: "tick"; readonly deltaMs: number}
  | {readonly type: "pause"}
  | {readonly type: "resume"}
  | {readonly type: "restart"}
  | {readonly type: "seek"; readonly timeMs: number}
  | {readonly type: "navigate"; readonly direction: InfographicGuideNavigation}
  | {readonly type: "exit-animation"};

function createInfographicGuidePlayback(guide: InfographicGuideV1): InfographicGuidePlaybackState;
function reduceInfographicGuidePlayback(
  guide: InfographicGuideV1,
  state: InfographicGuidePlaybackState,
  action: InfographicGuidePlaybackAction
): InfographicGuidePlaybackState;
function infographicGuidePlaybackDuration(guide: InfographicGuideV1): number;
```

Use existing R1 step/guide contracts, including maximum 12 steps, 100..60,000ms durations and total limit five minutes; no arbitrary clocks. Reject unsupported/malformed actions, state, guide, nonfinite seek/delta values with `RangeError`. Both `timeMs` and `stepIndex` must be internally consistent in **animated** mode; manual mode timeMs is its current step *start boundary*. No silent mutation. All output is independently detached.

### State transitions

- `create`: manual, paused, step 0, guide time 0. This is R2's existing behavior.
- `start`: **explicit opt-in**, animated, playing, step 0, time 0. Restarting an animated session with Start resets it to zero rather than changing DOT time.
- `tick`: only advances when animated AND playing. Accept finite real-number deltas, clamp negative backwards-frame jitter to zero, quantize to integer milliseconds by rounding, cap at total. Recompute step with R1's `[start,end)` boundaries, total inclusive in last step. Automatically set playing=false at total. Never wrap.
- `pause`: holds animated time and current step; no change to manual mode.
- `resume`: only in animated mode, from paused. If at total duration, explicitly resume from 0, then play. No implicit activation of animation from manual mode.
- `restart`: animated, paused, time 0, step 0. The learner must press Resume to animate; avoids surprising automatic motion after reset.
- `seek`: animated and **paused** at the clamped, rounded time. Recompute step; no change to particles. Seeking in manual mode requires explicit Start first (reject with RangeError) rather than silently opt into playback.
- `navigate`: First/Previous/Next/Last from either mode, using R1's navigation. Switch to **manual paused** and show a complete selected step immediately, with guide time set to that step start (choreography is disabled in manual mode).
- `exit-animation`: switch to manual paused, retaining the current visual step, set guide time to that step's start. R2's Exit Guide action remains separate and ends the whole session.
- State is inert while inactive; source edit/AI/import/repair cancels it in UI integration (B2-B).

### Determinism & independence

- State functions do not use `Date`, `performance`, `requestAnimationFrame`, `window`, `document`, `fetch`, `setTimeout`, local storage or environment settings. They do not manipulate T17 particle time.
- User-visible change is explicit: initially none; no automatically playing guides.
- Reduced motion does not skip steps or change guide durations; later B2-B passes browser preference to the R3-A choreography sampler. It must not trigger spontaneous animation, and every step is still accessible.

## R3-B2-A accessible controls contract

New `components/InfographicGuidePlaybackControls.tsx`, with props:

```ts
interface InfographicGuidePlaybackControlsProps {
  readonly guide: InfographicGuideV1;
  readonly state: InfographicGuidePlaybackState;
  readonly onAction: (action: InfographicGuidePlaybackAction) => void;
}
```

- `role="region"`, `aria-label="Guided teaching animation"`.
- In manual mode, show only `type="button"` with `aria-label="Animate explanation"`; do not add a timer or playback automatically.
- In animated mode show a distinct teaching clock progress description `Step N of M`, independent Play/Pause button with exact accessible names `Play guided explanation` or `Pause guided explanation`, `Restart guided explanation`, `Exit guided animation` and a native range `aria-label="Seek guided explanation timeline"` with min 0, max total, step 1, value integer clock. Its onChange dispatches `{type:"seek",timeMs}`. Each button onClick dispatches one and only one action. Keyboard-native, no invented HTML or timers.
- Keep teaching time output accessible in milliseconds/seconds; distinguish from DOT particle playhead.
- Validate guide/state inputs before rendering; invalid data throws `RangeError` instead of presenting misleading controls.
- SSR/static rendering must not invoke callbacks. React escapes all displayed text. This is not a second DOT timeline.
- In B2-B it will render **only inside the active R2 guide panel**, not on the default infographic screen. Default SSR still has exactly two canvases and the original DOT Play/Seek.

## R3-B2-B integration contract (later)

Current `InfographicLivePreview` has R2 `guideSession` plus T17 particle state `timeMs`/`timeRef`/`playing`. Extend transient guide session with pure playback state, not project JSON/history.

Create one loop effect with dependencies on two independently controlled playing flags; use separate refs for real-time DOT and guide clocks and one rAF ownership/cancellation. When only one clock is playing, never mutate the other. Preserve pause/seek semantics and existing T17 duration. The old DOT `Play infographic animation` and `Seek infographic timeline` labels remain unchanged. Never use two independent requestAnimationFrame loops. Guide time may be clamped/rounded, DOT time retains existing behavior.

When `playback.mode === "manual"`, preserve R2 guide presentation exactly as today (no opacity props, instantaneous full reveal). When `mode === "animated"`, sample R3-A choreography frame with the **live DOT frame.scene**, render semantic Canvas with R3-B1 adapter and accessible DOM with matching nodeOpacities/focusStrength; particles are still painted with the original DOT frame and groups. Advancing guide must not advance the DOT clock, and seeking DOT must not move guide time. Explicit UI actions disable stale guide playback after edits, imports, accepted AI proposals and repair. Rejected import/AI attempts must not discard it. Respect `prefers-reduced-motion` in client-only lifecycle-safe effect; server/client initial render must match, and reduced motion renders all semantic content at opacity 1 from each step's first frame.

Manual navigation stops animation and displays the target step completely. Closing editor/opening conflicting modes stops guide immediately. Browser unmount cancels the one rAF and other listeners. No changes to paid APIs, persistence, or `main`/`development` without approval.

## RED verification commands (B2-A only)

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicGuidePlayback.test.ts tests/t24InfographicGuidePlaybackControls.test.ts
```

Expected intentionally failing unit/component tests. Do not claim GREEN until local verification. After RED → GREEN run full Vitest, lint, TypeScript, build, and clean Git state. Then start B2-B browser wiring as a separate gated increment.


## October 15, 2026 — R3-B2-A RED prepared

On the existing feature branch, the following files are authored and committed:

- `lib/infographicGuidePlayback.ts`: typed pure playback state/action contract, **intentionally throwing RED placeholders** for creation, duration, and transitions.
- `components/InfographicGuidePlaybackControls.tsx`: typed accessible learner controls, **intentionally rendering null** during RED.
- `tests/t24InfographicGuidePlayback.test.ts`: **26 contract tests** for manual defaults, Start, tick/step boundaries, pause/resume/restart/seek, manual navigation, validation, nonmutation and independent DOT clock.
- `tests/t24InfographicGuidePlaybackControls.test.ts`: **14 contract tests** for opt-in accessibility, annotated progress/range, keyboard-native controls, isolation from DOT playback, SSR safety and invalid state rejection.

**40 new RED tests across two test files**. Expected failures are intentional and have **not been locally verified yet**. Three or more existing/compatibility tests may already pass. Existing R2 guide UI, the DOT animation loop and R3-A/B1 rendering are unchanged. The last verified GREEN result is **1,204/1,204 in 98 test files**. If the 40 new tests pass after GREEN implementation, the projected total is **1,244 tests across 100 files**, subject to actual discovery.

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicGuidePlayback.test.ts tests/t24InfographicGuidePlaybackControls.test.ts
```

After observing RED, implement B2-A GREEN only; do not wire the live browser loop until B2-A's full suite, ESLint, TypeScript and production build are locally GREEN. Main/development branches must remain untouched unless the user approves merging.


## October 15, 2026 — RED verified and B2-A GREEN implementation

**Observed RED:** User executed the two R3-B2-A focused files. **36 expected failures and 4 passes, across 40 tests.** All 26 pure reducer tests failed due to intentional RED stubs. Ten control tests failed because the component deliberately rendered `null`; four SSR/isolation tests passed. The Vite config-loader warning is nonblocking.

**GREEN source implementation now committed (not yet locally verified):**
- `lib/infographicGuidePlayback.ts`: structurally validate authored R1 guide, check exact action/state shapes, independent manual/animated mode, bounded inclusive guide clock, safe finite delta and seek, pause/resume/restart, no wrap, and R1-backed nonwrapping navigation. All returned states are detached copies. Added `validateInfographicGuidePlaybackState` for shared component/state validation.
- `components/InfographicGuidePlaybackControls.tsx`: manual mode shows only an explicit "Animate explanation" opt-in. Animated mode has accessible guide Play/Pause/Restart/Exit, named native range and precise guide time/step output. Pure callbacks, no browser timers, no DOM reads or model/API use.
- R2 guide UI, live browser animation loop, DOT particle timeline, projects/history, and student product shell are **unchanged**. R3-B2-B live integration is the next separate stage.

**Required GREEN commands:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicGuidePlayback.test.ts tests/t24InfographicGuidePlaybackControls.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

**Targets, not yet passing results:** 40/40 focused tests, 1,244/1,244 full suite across 100 files, successful lint, TypeScript, build, clean working tree. Keep `main` and `development` untouched without explicit permission.


## October 15, 2026 — B2-A final verified GREEN

User pulled `8dc7c50` and confirmed **40/40 focused tests**, **1,244/1,244 full tests across 100 files**, clean ESLint, `npx tsc --noEmit`, successful Next.js 16.3.5 production build, and a clean synchronized feature branch. The Vite native config-loader warning is nonblocking. B2-A is complete and its RED placeholders are replaced by passing implementations. B2-B must be verified separately; the new guide animation controls are not yet mounted in the live browser.
