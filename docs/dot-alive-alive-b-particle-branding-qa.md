# DOT Alive — Alive-B Particle-Only Brand and Accessible Fallback

**Branch:** `feature/dot-alive-b-particle-branding` (based on `feature/dot-alive-v1-foundation`)  
**Issue:** [#21](https://github.com/Forkan01/dot-ai/issues/21)  
**Status:** source committed; Windows tests/build and human desktop/mobile visual QA pending. **No root-route cutover or deployment.**

## User feedback driving this slice

The user reviewed four screenshots of `/alive-preview` on desktop and phone after Alive-A. The particle fish appeared, but a **large static `DOT AI` heading and `LEARN VISUALLY` tagline overlapped with the particle title**. The user explicitly approved eliminating the permanent central static lettering, rendering **both lines with the existing DOT particle engine**, and keeping accessible screen-reader text, a visible static fallback if Canvas cannot render, and a still DOT composition for reduced-motion users.

The small top-left DOT AI logo remains static navigation by design.

## Alive-B changes

- `lib/dotAliveBranding.ts`: pure brand layout for `DOT AI` + `LEARN VISUALLY`, separate count allocation for dense title vs legible smaller tagline, mobile/desktop geometry, four explicit SCHOOL → GATHER → BRAND → REFORM phases, repeatable low-discrepancy mask sampling.
- `components/DotAliveCanvas.tsx`: two distinct **local Canvas text masks** are rasterized only when viewport changes and turned into ordinary DOT scene target points. Both texts are rendered as **particles**; no overlaid title on successful Canvas. Reuses the existing `Dot`, `createDots`, `setTargets`, `beginDotTransition` and `updateDotTransition` primitives. One shared phase clock coordinates fish↔both texts, not independent loops. If either mask cannot be built, reports `onReady(false)` and retains the DOM fallback.
- `components/DotAlivePreview.tsx`: central `<h1>DOT AI</h1>` and `LEARN VISUALLY` remain **screen-reader-only**. A separate `aria-hidden` normal-text fallback is visible only before Canvas readiness or whenever Canvas 2D/text-mask rendering is unavailable. On Canvas readiness it becomes `display:none` via `hidden` class, removing screenshot overlap. Existing top-left logo, query, mode radios, Options and account controls untouched.
- `lib/dotAliveScene.ts`: mobile particle density now 540–640 (previously as few as 320) to support two text lines, still capped for mobile performance.
- `tests/dotAliveBranding.test.ts`: 12 new deterministic geometry/phase/mask tests; `tests/dotAlivePreview.test.ts`: 5 additional accessibility/fallback/branding checks, adjusted for the existing DOT transition API; old scene budget assertion updated.

No dependency changes, credentials, network calls, Gemini calls, new public routes, host changes or `main` merge.

## Accessibility contract

- Screen readers always encounter exactly one semantic central `<h1>DOT AI</h1>` and separate `LEARN VISUALLY` text. The canvas is decorative `aria-hidden="true"`.
- No large static central text remains visible once Canvas successfully renders both particle masks. The permanently visible small top-left logo is site navigation, not the central brand animation.
- If `getContext("2d")` or mask creation fails, the **ordinary visible DOM title/tagline** stay on screen. Their container has `aria-hidden` to avoid duplication with the screen-reader heading.
- Under `prefers-reduced-motion:reduce`, DOT renders a **single static all-particle brand** with two lines and does **not** start `requestAnimationFrame`. Both the prompt and menu remain keyboard accessible.
- On background tabs, pause animation, and resume without huge time deltas. On viewport resize, rebuild bounded mask targets; cleanup listeners/observer on unmount.

## Windows PowerShell verification

From the DOT repository:

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-b-particle-branding
git branch --show-current

npx vitest run tests/dotAliveBranding.test.ts tests/dotAliveScene.test.ts tests/dotAlivePreview.test.ts tests/v1R4b6aPrivateHostRoutes.test.ts tests/t25StudentEntryUi.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

**Projected, not yet observed:** 12 brand unit tests, 18 preview unit tests, 12 scene tests, 12 route-security tests, 19 T25 tests: **73 focused tests**. Full regression projected **237 files / 3,879 passing, 2 skipped** assuming all previous tests remain green. Source not yet validated by user's local Windows build.

## Manual QA

```powershell
npm run dev -- --hostname localhost --port 3000
```

Open `http://localhost:3000/alive-preview`.

1. Observe start of loop: aquarium with moving DOT fish **and no permanently visible center title**.
2. Observe gathered phase: dots make **DOT AI**, plus **LEARN VISUALLY underneath**; no ghost white text remains behind or over it.
3. Observe reformation: dots return to fish and loop. Check alignment/letter legibility, especially after an entire repeat cycle.
4. Test desktop and mobile device emulation (400×608, 390×844, 320×568), including rotating the view, prompt keyboard focus and Options. The small top-left logo stays.
5. In DevTools Rendering, emulate `prefers-reduced-motion: reduce`: center branding should remain as static **DOT particles** with no movement, while controls remain usable.
6. For Canvas-disabled fallback, simulate `HTMLCanvasElement.prototype.getContext = () => null` in an isolated local browser test **only if comfortable**; otherwise verify the source and tests. Never modify the real application to trigger a failure.
7. Open the original `/`: it should still show the previous StudentHome. `/alive-preview` is still denied in production by the existing proxy.
8. No Gemini/model calls or key intake. If anything looks off, send screenshots and sanitized console errors only.

## Later improvements (not in Alive-B)

After viewing the new particle-only title, refine apparent DOT density and glyph sharpness, transition choreography, fish swimming biomechanics, coral and underwater light depth. Full mockup-level cinematic fidelity is **not** achieved by this text fix alone. Replacing `/` still needs explicit visual approval.
