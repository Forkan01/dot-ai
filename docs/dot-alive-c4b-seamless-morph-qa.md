# DOT Alive C4B — Seamless Living Fish → Particle Typography Handoff

**Tracking:** [DOT Alive issue #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-c4b-seamless-fish-morph` (from verified C4 branch)  
**Status:** committed and ready for **local Windows tests and browser review**. Do not merge into `main` or deploy until explicitly approved.

## What the user actually observed

C4 desktop screenshots (Nov 12, 2026) showed a cinematic swimming-fish phase, but before `DOT AI / LEARN VISUALLY` formed, the bright C4 creatures appeared to revert briefly to their old, plain DOT fish appearance.

**Confirmed code cause:** `drawParticleSchool` used `isSchool = phase === "school"` to select all C4-specific fish color, contour radius, alpha and glow. The instant `phase` became `"gather"`, the renderer switched all points to the brand transition style even though the dots were still in the fish shape. The four C4 body auras also vanished at the same boundary. Additionally, dot positions were in the static DOT engine while displayed swimming involved separate fin/tail/cruise offsets. The transition originally started from the canonical underlying fish targets rather than the last **visible** fish pose.

**Goal:** no intermediate 'old fish' frame. First morph positions match the immediately preceding visible fish; C4 colors, outline, dot radii, alpha and aura gradually become the brand. Reverse morph similarly returns naturally.

## Implementation

1. `lib/dotAliveMorphContinuity.ts`: a pure helper implements phase-aware smoothstep appearance weights with exact endpoints, a bounded hex-color blender, and a validating `applyDotAliveVisibleHandoff` that copies already-painted fish coordinates onto the existing DOT objects (no regeneration). Gather begins at 100% cinematic fish styling and ends at 100% brand; reform reverses. The fish-body aura fades **early** in gather and returns **late** in reform, so there is no ghost fish glow behind letters.
2. `components/DotAliveCanvas.tsx`: captures each visible school particle coordinate (including C2 articulated fins/tail, C3 cruise, C4 light-aware particle rendering, and any active responsive easing) into a double-precision buffer during every school paint. On first transition into gather, copies that exact last-painted pose to the same DOT objects *before* updating their targets and invoking `beginDotTransition`. The first transition frame therefore starts from the visible fish, not a regenerated baseline.
3. The canvas renderer blends C4 fish and brand particle **color, radius, alpha, per-point halo**, and four creature auras according to the existing DOT timeline; C4 fish appearance stays intact at gather start. Wakes already fade out before handoff, ambient/background scene unchanged. The title and tagline remain generated entirely from DOT particles. No new API or controls.
4. Existing C1 responsive reflow and no-restart ResizeObserver behavior remain, with the visible-pose buffer reallocated on reflow. Reduced-motion still displays a static particle brand. The old root homepage, local-only preview route gate and accessible DOM fallback are untouched.

## Automated tests

- `tests/dotAliveMorphContinuity.test.ts`: **9 new tests** covering exact appearance endpoints and reverse direction, smooth aura/shape blending, exact color endpoints, visible-pose snapshot handoff into DOT transition, preserving articulated fish coordinates and dot identity, invalid input safety.
- `tests/dotAlivePreview.test.ts`: **3 additional checks** for painted pose capture, correct ordering relative to `setTargets`/`beginDotTransition`, continuous C4 styling instead of legacy fish, and existing a11y/resize protections.
- Existing C4/C3 tests retained.

**Projected** focused count: 9 + 35 + 8 + 10 + 7 + 10 = **79** using the six test paths below. Full expected: **249 test files, 3,997 passing and 2 skipped**, assuming no regression from previous user-verified 248 files / 3,985 passing / 2 skipped. All projected numbers are NOT verified outcomes.

### Windows PowerShell: checks

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c4b-seamless-fish-morph
git branch --show-current

npx vitest run tests/dotAliveMorphContinuity.test.ts tests/dotAlivePreview.test.ts tests/dotAliveFishLighting.test.ts tests/dotAliveFishMotion.test.ts tests/dotAliveArcMotion.test.ts tests/dotAliveResponsiveReflow.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

If the branch exists locally, use `git switch feature/dot-alive-c4b-seamless-fish-morph` followed by `git pull --ff-only`.

### Browser visual QA (must pass before further work)

```powershell
npm run dev -- --hostname localhost --port 3000
```

Open `http://localhost:3000/alive-preview`.

- **Critical:** watch the **last 1 second of fish swimming** and the **first 1 second of gather**. The exact same cinematic fish silhouette should begin to disassemble into the wordmark. No plain/old fish flash, no sudden color/radius/glow reset or blink.
- **Brand:** `DOT AI` and `LEARN VISUALLY` still form from dots, hold clearly, and do not overlap normal DOM text.
- **Reform:** on the way back from brand to swimming fish, cinematic color, glints and silhouette should return gradually as particles reach fish positions; no old fish flash before the full scene.
- **Resizing:** resize during SCHOOL, GATHER, BRAND and REFORM. Animation timeline does not restart; morph source still tracks displayed pose after resize.
- **Mobile:** 390×844 and 320×568 preserve the text, fish shape, glassy prompt UI and stable motion without clipping or excessive frame drops.
- **Reduced motion:** static DOT wordmark; no cycling or glows dancing, with screen-reader title/tagline and real Canvas-failure DOM fallback.
- **Security:** no network/model calls, no new routes/credentials, no deployment or homepage cutover.

This is a **handoff repair**, not a new visual feature or creature milestone. After it is verified, use the user's screenshots to decide whether to move to the whale/jellyfish C5 concept.
