# DOT AI T24-R3-B2-B — Live Teaching Playback Integration v1

Status: **B2-B automated GREEN verified; browser QA pending** (October 15, 2026). Previous verified GREEN: B2-A 1,244/1,244 Vitest tests across 100 files, lint, typecheck, optimized Next.js build, clean synchronized feature branch. Do not confuse this baseline with future B2-B additions.

## Intent

Connect the already verified B2-A guide state/controls and R3-A/B1 choreography to the **existing** `components/InfographicLivePreview.tsx`. DOT users should be able to choose the authored guided lesson, then explicitly choose "Animate explanation" to play an educational reveal from 0. The original R2 First/Previous/Next/Last manual mode remains default, complete and instantaneous. DOT particle Play/Pause/Seek and guide Play/Pause/Restart/Seek are independent.

## Architecture: source/clock/presentation separation

- Two clocks: `DOT: {timeMs, playing}` in existing T17 demo; `guideSession.playback: InfographicGuidePlaybackState` from B2-A. The guide clock is transient React-only state and never enters project JSON/history, AI plan or editor history.
- **One playback `requestAnimationFrame` loop.** Existing one-shot resize `requestAnimationFrame(resize)` is not a competing playback loop. Advance both clocks at most once per animation frame through a pure coordinator, producing separate state updates only for clocks whose playing flag is true. The existing DOT clock retains sub-ms smooth values; guide clock is integer milliseconds by its reducer. No accumulation of independent microtimer loops or `setInterval`.
- Single source of DOT geometry remains `createAuthoredInfographicFrame(timeMs, viewport, visibleLayer)`. The guide projector receives exactly `frame.scene`, and never seeks DOT time or moves/creates particles.
- Manual mode: render `sampleInfographicGuidedStep` with no opacity metadata. The existing connection canvas uses `renderInfographicPresentation`. This is exactly the original R2 user experience, including focus.
- Animated mode: render `sampleInfographicGuideChoreography` with `playback.timeMs`, the current `frame.scene` and a boolean reduced-motion preference. Draw relationship shapes using `renderInfographicGuideChoreography` (same existing relationship canvas), and pass `nodeOpacities` + `focusStrength` to `InfographicOverlay`. No third canvas. Intro fade: 0→1; later steps only new concepts and connectors fade, retaining prior content.
- `prefers-reduced-motion` is read only from a client effect (not during SSR), initially false so server and first client render match. Client subscribes to matchMedia change, sets `reducedMotion`, and removes the listener on cleanup. Reduced motion reveals semantic content fully; it never removes narration, focused concepts or accessibility metadata.
- Teaching controls `InfographicGuidePlaybackControls` are mounted **only inside** the current `activeGuide` panel, below original `InfographicGuideControls`. SSR/default preview and shape-morph screen remain unaffected.
- Manual guide navigation passes B2-A `navigate` action, which cancels any guide auto-playing and immediately restores the complete target step (no fade). Exit Guide ends the entire session; Exit Guided Animation returns to manual mode at the current step. Neither action modifies DOT time.
- Explicit guide seek pauses the guide only; DOT seek pauses DOT only. DOT playing may continue independently when guide paused. Both may play simultaneously using one loop.
- On editor open, source edits, valid import, approved AI plan or repair, source incompatibility, and unmount, guide auto-play is effectively canceled. Invalid/rejected import and AI plan must keep current session unchanged. Existing fail-closed gating `activeGuide` checks source/viewport/proposals; one shared animation loop should not tick the guide when that gate is false.
- No API calls, new provider payloads, new persistence fields, extra third-party dependencies, data migrations or changes to `main`/`development` without permission.

## B2-B pure integration seam

Target new `lib/infographicGuideLiveIntegration.ts`, deterministic and mockable with Node/Vitest only.

```ts
interface InfographicDotPlaybackClock {
  readonly timeMs: number; // finite in [0,dotDurationMs], original fractional precision
  readonly playing: boolean;
}
interface InfographicLivePlaybackClocks {
  readonly dot: InfographicDotPlaybackClock;
  readonly guide: InfographicGuidePlaybackState | null;
}
interface InfographicGuideProjection {
  readonly guidedFrame: InfographicGuideFrame;
  readonly choreography: InfographicGuideChoreographyFrame | null;
}

function advanceInfographicLivePlaybackClocks(
  dot: InfographicDotPlaybackClock,
  guided: { readonly guide: InfographicGuideV1; readonly state: InfographicGuidePlaybackState } | null,
  deltaMs: number,
  dotDurationMs: number
): InfographicLivePlaybackClocks;

function projectInfographicLiveGuide(
  guide: InfographicGuideV1,
  playback: InfographicGuidePlaybackState,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number,
  reducedMotion: boolean
): InfographicGuideProjection;
```

`advance...` requirements: validate finite/nonnegative DOT time, positive finite DOT duration, boolean playing, finite delta; R1 guide state validated even when paused; preserve DOT time exactly if DOT clock not playing, and preserve guide object semantically when guide isn't playing. For DOT playing, advance by `Math.max(0,deltaMs)` (not rounded), clamp to duration and stop at end. For guide playing, use B2-A reducer `tick` (integer rounded delta), stopping at guide duration. Zero/negative delta must not rewind. Don't read or call wallclock, browser APIs, DOT scene mutations, network, cache or persistence. Return fresh state objects, without modifying sources. If `guided` is null, output `guide:null`.

`project...` requirements: validate/derive using existing R1 and B2-A, not ad hoc filters; if manual return R2 full step + `choreography:null`. If animated, return R3-A choreography frame and reuse its `guideFrame` as `guidedFrame`; identical source scene and projection pose, never an autonomous DOT sample. Reduced motion controls opacities only, never semantic visibility; manual projection unaffected by reducedMotion. Reject malformed playback/viewport/guide with `RangeError`.

## B2-B RED→GREEN gates

1. **RED**: typed pure helper placeholder, test suite for independent clocks and projecting R2/R3-B1 frames, and small source-integration smoke tests checking real preview's wiring. The placeholder throws only when called. The live preview stays unchanged in RED so old R2 UI remains usable.
2. **GREEN**: implement helper, integrate current live preview with new states and one shared RAF loop, add cleanup and reduced-motion handling. Keep old controls unchanged and mount the new teaching controls inside guide. No dependency changes.
3. User runs focused Vitest, complete Vitest, lint, `tsc --noEmit`, Next build, clean git status.
4. User performs actual browser QA of Start Guide → Animate explanation → step reveals → pause/seek/restart → parallel/separate DOT playback → manual navigation → exit/invalid import → edit cancels → system reduced motion → mobile layout/console. Do not call B2-B browser-verified until the user reports those results.

Source-wiring tests are *smoke checks*, not substitutes for interactive/browser tests. They should catch absent component imports or second playback loop but cannot prove the browser is perfect.

Use `feature/t24-infographic-scene-spec` exclusively, with small commits. Avoid changing development/main.


## October 15, 2026 — B2-B RED checkpoint

Committed on `feature/t24-infographic-scene-spec`:

- `lib/infographicGuideLiveIntegration.ts`: exported typed clock/projection functions with intentional RED placeholders; no live browser behavior changes.
- `tests/t24InfographicGuideLiveIntegration.test.ts`: **21 RED behavior tests**, including independently ticked clocks, fractional DOT preservation, exact final boundaries, manual guide no-fade, animated reveal, reduced-motion immediate visibility, pose-dependent connector anchors, fail-closed validation and no mutation/network calls.
- `tests/t24InfographicGuideLiveWiring.test.ts`: **8 RED/smoke integration tests**, checking the live preview imports the controls and pure coordinator, paints with R3-B1, passes HTML per-node opacity, mounts only inside active guide, retains exactly one playback animation loop and a separately scheduled one-shot resize frame, uses lifecycle-safe reduced-motion event subscriptions, and preserves the existing SSR DOT controls/two canvases. Some SSR/source smoke tests are expected to pass already.

**29 new tests across two files.** No new runtime subscriptions/controls are mounted yet; existing R2 manual guide is unchanged. This RED checkpoint has **not** been executed locally, so do not claim a pass or particular failure count.

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicGuideLiveIntegration.test.ts tests/t24InfographicGuideLiveWiring.test.ts
```

If added tests are discovered and GREEN later, the expected full suite is **1,273 tests across 102 files**, compared with the last locally verified **1,244/1,244 across 100 files**. Local RED must be observed first. After B2-B GREEN implementation, run full Vitest, ESLint, TypeScript, Next build, and `git status`, followed by browser QA before claiming browser completion. Do not merge to main/development without approval.


## October 15, 2026 — RED verified and GREEN live source

**Observed local RED:** User ran the focused suite and supplied the terminal attachment. **29 tests collected; 28 expected failures and 1 pass**, reflecting the deliberate pure-helper placeholder and unconnected live UI. The full verbose error trace was not necessary because the diagnostic summary was complete.

**New GREEN implementation (committed, not yet locally verified):**
- `lib/infographicGuideLiveIntegration.ts` validates and independently advances DOT's exact fractional time and the guide's integer teaching clock; projects manual R2 steps or animated R3-A choreography over the supplied DOT scene sample. Handles reduced-motion without changing what content is shown.
- `components/InfographicLivePreview.tsx` keeps guide playback in transient, nonpersistent React state, mounts the dedicated guide controls only when the R2 guide is active, composes Canvas relationship/panel fades using R3-B1 and HTML text/label fades from the same choreography frame.
- The existing particle renderer, DOT timeline labels and two canvases remain unchanged. A single recurring `requestAnimationFrame(advance)` site advances both clocks through the shared pure coordinator. One-shot resize/accessible preference checks are not playback loops.
- Explicit source changes/edit/import/AI/repair close guided animation; rejected proposals continue to be validated before the current session is closed. A client-only media query subscription honors `prefers-reduced-motion` and cleans up listeners on unmount.

**Verification commands (complete terminal output is not needed):**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicGuideLiveIntegration.test.ts tests/t24InfographicGuideLiveWiring.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

**Projected targets, not verified GREEN results:** focused 29/29, full 1,273/1,273 across 102 test files; lint, TypeScript, optimized build and clean Git. After GREEN checks, manual **browser verification** is required for time independence, display transitions, reduced motion, keyboard control and regression. Do not mark B2-B browser verified from source inspection alone. No merge to `main` or `development` without user approval.


## October 15, 2026 — Automated GREEN gate verified

User executed `git pull` on the feature branch to commit `574f87d`, focused B2-A playback tests **40/40 passed** (the B2-B focused tests were not run separately in that command), and full Vitest **1,273/1,273 passing across 102/102 files**, explicitly including both B2-B test files (**21/21 live integration and 8/8 live wiring**). `npm run lint`, `npx tsc --noEmit`, and `npm run build` completed successfully under Next.js 16.3.5. Branch was in sync with its upstream. Vite's native config-loader warning is nonblocking.

`git status` indicated two **untracked, local-only test logs**: `b2b-focused.log` and `b2b-full.log`. The application and test outputs are GREEN, but the working tree is *not clean* until logs are removed or moved outside the repository. Do not commit test log artifacts. `Remove-Item .\\b2b-focused.log, .\\b2b-full.log` is optional only after the user has no need for these logs, followed by `git status`.

**R3-B2-B automated GREEN is complete. Real-browser behavior is still unverified.** Next gate: manual checklist in `docs/t24-r3-b2-b-browser-qa-checklist.md`. Do not declare R3-C or full browser completion merely from Vitest/SSR/source-smoke tests. No merge to main or development without explicit approval.
