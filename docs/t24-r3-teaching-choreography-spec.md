# DOT AI T24-R3 — Teaching Animation & Visual Choreography v1

Status: **R3-A GREEN fully verified; R3-B incremental browser integration follows** (October 15, 2026). R2 passed 1,156 tests across 95 files and all eight browser checks. This increment only defines a pure deterministic choreography sampler. It does not change the browser presentation, introduce timers, persist an animation schema or call an AI provider.

## 1. Product goal

DOT is not only a static diagram or a particle animation: guided explanations should reveal semantic information when it becomes relevant. R3 makes reveal/focus timing predictable and accessible, with an always-available reduced-motion path.

Examples in the current authored "How DOT animates an explanation" lesson:
- Step 1: title and scope note enter gently; title receives one short, nonflashing focus emphasis.
- Step 2: previously visible content stays opaque; panel, motion note, Earth reference and explanatory connector enter together. The connector still anchors to the caller's *existing sampled T17 DOT pose*.
- Step 3: all previously displayed semantic content remains fully visible; no unnecessary re-fade; no focused element means focus strength is zero.

This is not a physics simulation and does not autonomously generate educational content.

## 2. Existing contracts to reuse unchanged

- `lib/infographicGuidedExplanation.ts`: strict opt-in `InfographicGuideV1`, `validateInfographicGuideV1`, `sampleInfographicGuidedAtTime`, with guide-time step boundaries.
- `lib/infographicGuidedDemo.ts`: compatible three-step authored lesson (R2).
- `lib/infographicPresentation.ts`: same-scene semantic projection, normalized connector positions.
- `lib/easing.ts`: existing bounded, deterministic `applyEasing(t, "ease-out")`; DO NOT duplicate easing rules.
- `components/InfographicLivePreview.tsx`: R2 active manual guide, relationship/particle Canvas, read-only semantic overlay, separate DOT Play/Seek, AI proposals and repair approval. **Do not modify in R3-A**.
- T16/T17/T18 storage/animation and T24 wrapper/editor histories remain unchanged.

## 3. New R3-A pure choreography contract

Target module: `lib/infographicGuideChoreography.ts`.

Exports:

```ts
interface InfographicChoreographyOpacity {
  readonly id: string;
  readonly opacity: number;  // finite in [0,1]
}

interface InfographicGuideChoreographyFrame {
  readonly guideFrame: InfographicGuideFrame;
  readonly guideTimeMs: number;
  readonly stepElapsedMs: number;
  readonly revealDurationMs: number;
  readonly nodeOpacities: readonly InfographicChoreographyOpacity[];
  readonly linkOpacities: readonly InfographicChoreographyOpacity[];
  readonly focusStrength: number; // finite in [0,1]
}

function sampleInfographicGuideChoreography(
  guide: InfographicGuideV1,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number,
  guideTimeMs: number,
  reducedMotion: boolean
): InfographicGuideChoreographyFrame;
```

Use R1's strict guide semantics and scene validation. No new persisted guide fields or parameters for arbitrary animation expressions, CSS, JavaScript, colors, transforms or other effects. Reject an invalid `reducedMotion` value, negative/noninteger/out-of-range guide time, malformed inputs and viewport using `RangeError`. The function must be pure: no `window`, `matchMedia`, `performance.now`, `requestAnimationFrame`, `setTimeout`, `fetch` or global memory; the caller explicitly passes reduced-motion preference and an already sampled DOT scene.

**Clock contract:**
- Same global guide-time intervals as R1: `[start, end)` for each step, with total duration inclusive in the last step.
- `stepElapsedMs = guideTimeMs - sum(durationMs of prior steps)`.
- `revealDurationMs = Math.min(300, Math.floor(currentStep.durationMs / 2))` (never zero because guide steps require 100..60000ms).
- Raw reveal progress: `Math.min(1, stepElapsedMs / revealDurationMs)`. Eased with existing `applyEasing(progress, "ease-out")`. No auto-advance; guide time comes from an explicit caller clock.

**Opacity contract:**
- Return only IDs present in `guideFrame.visibleLayer`, in the original semantic source order. No hidden IDs, duplicate IDs or reordered content.
- **Already visible in the immediately previous step:** opacity `1` from the very beginning of this step.
- **Newly introduced** text, panel, primitive-reference or link: opacity = eased reveal progress; begins at 0, reaches 1 by revealDurationMs.
- Step 0 treats all content as newly introduced.
- A link can only be included if R1 says both endpoints are visible. Link visual fade does not change its meaning, endpoints, source or projected geometry.
- Reappearance after a step where an ID was absent is treated as newly introduced, not a globally remembered occurrence.
- No exit/crossfade ghosts: nodes/links absent from the active step are absent from the returned presentation immediately, just as in R2.

**Focus emphasis:**
- If the active step has no focused IDs, `focusStrength = 0`.
- If focus exists and `reducedMotion === false`: a single nonrepeating ramp `0.6 + 0.4 * easedProgress`, reaching 1 by revealDurationMs. No oscillation, flashing, repeated pulse or particle movement.
- If `reducedMotion === true`: `focusStrength = 1` for an active focus list, else 0.

**Reduced-motion behavior:**
- If `reducedMotion === true`, all currently visible nodes and links have opacity 1 immediately; return the same semantic content/projection and order, not a different lesson.
- This pure module NEVER guesses OS preference or removes explanations. A later UI module reads the preference only when allowed by React's client lifecycle and passes it in.

**Identity and reproducibility:**
- Repeated calls for identical arguments return deeply detached, structurally equal frames.
- The exact same provided DOT pose is used for connector anchors and reference positions at any given guide time; the function does not invoke T17/T18 seeking and never changes particles.
- No writes to guide, authored layer, scene, history, project export or local storage; no network/provider calls.

## 4. RED / GREEN implementation plan

**R3-A RED (this increment):** specification, typed placeholder and a focused test file. Expected failing tests are intentional; earlier 1,156-test R2 baseline is still the last **verified** full-suite result.

**R3-A GREEN (next increment after user RED verification):** pure sampler implementation, all focused tests passing, full suite, `npm run lint`, `npx tsc --noEmit`, `npm run build`, `git status`. Preserve R2 behavior and original renderers.

**R3-B RED/GREEN (subsequent):** implement opt-in choreography playback and DOM/link Canvas composition, with progressive fade and reduced-motion handling; separate guide clock from T17 particle clock. Author RED UI tests first. Keep R2 manual navigation as the default, support pause/seek/restart (if authorized by B contract), explicit user activation and cancellation on edit/import/AI/repair. Avoid introducing a second uncontrolled requestAnimationFrame loop; carefully design ownership and cleanup.

**R3-C (later):** screen-reader evaluation, browser-level visual regression, reduced-motion, mobile performance, text fit and presentation polish. Interactive simulation is a distinct future specification, not an accidental extension of the guide.

## 5. Required R3-A test coverage

- Exact step boundaries (including total inclusive end) and elapsed milliseconds.
- Initial opacity 0, intermediate ease-out values and final opacity 1.
- Only newly introduced IDs fade at each step; existing IDs remain opaque.
- Links fade only when introduced; no invisible/dangling links.
- No unnecessary re-fade on a recap step; returning IDs after being hidden count as new.
- Focus strength one-time ramp, no focus => 0, reduced motion => constant.
- Reduced motion renders the same content but no opacity transitions.
- Underlying T17 connector pose and DOT groups preserved at independently supplied sampled motion time.
- Repeatability, detachment, invalid inputs, no scene modification, no provider.

Do not merge/change `development` or `main` without explicit user approval. The R3-A RED branch is **intentionally not GREEN** until implemented and verified.


## October 15, 2026 — R3-A verified RED and GREEN source checkpoint

**User-observed RED:** After pulling the feature branch, the focused R3-A suite ran **25 tests, all 25 failed intentionally**. The failures came from the deliberately unfinished `sampleInfographicGuideChoreography` placeholder, including its expected generic error where invalid inputs require `RangeError`. The Vite ESM/CJS native-loader warning was nonblocking.

**GREEN source implementation committed:** The pure sampler now uses R1 strict guide validation and `sampleInfographicGuidedAtTime`, the existing `applyEasing(progress, "ease-out")`, and a previous-step comparison to derive transient opacity for new semantic nodes/links. Retained content stays opaque. Reduced motion immediately makes all visible content fully opaque, and focus strength is nonflashing. The current supplied DOT scene pose is projected; neither the T17/T18 timeline nor R2 UI is modified. There are no network calls or persistence changes.

**GREEN verification is still pending on the user's workstation.** Required commands:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicGuideChoreography.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

If no tests have been added in the meantime, the targeted expectation is **25/25**, and the full suite expectation is **1,181 tests across 96 test files**. These are targets, not passing results. R3-B browser animation is not implemented in this increment; do not claim fade rendering is live in the UI.

Do not merge to `main` or `development` without explicit approval.


## October 15, 2026 — First R3-A GREEN check and narrow TypeScript repair

User verified the choreography tests **25/25**, the full Vitest suite **1,181/1,181 across 96 files**, and ESLint passing. `npx tsc --noEmit` and `npm run build` initially failed solely on **TS2352** in `tests/t24InfographicGuideChoreography.test.ts:185`: a test deliberately supplied non-boolean values using `v as boolean`, which TypeScript disallows without an intermediate `unknown` assertion. The source test was corrected to `v as unknown as boolean`; the choreography sampler, browser UI and runtime behavior were unchanged. The fix is committed on the feature branch, but a local TypeScript/build re-run is still required before marking R3-A complete.

Commands: `git pull origin feature/t24-infographic-scene-spec`, `npx tsc --noEmit`, `npm run build`, and `git status`. Do not merge to `main` or `development` without approval.


## October 15, 2026 — R3-A final verification

After pulling the TS2352 test-cast fix, the user ran `npx tsc --noEmit`, `npm run build` and `git status`: TypeScript passed, the Next.js 16.3.5 production build completed successfully, and the feature branch was synchronized with a clean working tree. Previously, focused Vitest tests (25/25), full Vitest suite (1,181/1,181, 96 files) and ESLint had passed. **R3-A is complete.** These verification results apply to the R3-A checkpoint, not future R3-B RED changes.
