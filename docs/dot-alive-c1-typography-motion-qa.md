# DOT Alive C1 — Readable Particle Typography & Fluid Morphing

**Tracking**: [Issue #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch**: `feature/dot-alive-c1-typography-motion` (based on verified Alive-B branch)  
**Status**: changes committed for **local Windows verification and browser review**, not merged into `main`.

## Why this milestone

The user reviewed real desktop screenshots of Alive-B (2026-11-11). The fish and the new particle-only DOT title rendered, but the **LEARN VISUALLY** subtitle was small, scattered and difficult to read, while the scene-to-brand transition still looked mechanical. The existing accessible, screen-reader-only heading and Canvas-failure fallback were approved and must stay.

We deliberately refine **particle geometry and transition fidelity before adding cinematic reef decorations**. This is **C1 visual refinement**, not the formerly reserved `Alive-C` root homepage cutover.

## Implementation

- `lib/dotAliveGlyphGeometry.ts`: deterministic, purely local per-glyph sampling with Morton (2D interleaved) spatial sorting; character-by-character ink budgets with a minimum for narrow glyphs such as I/L, and stable left-to-right matching between fish source points and brand targets. No randomness or provider activity.
- `components/DotAliveCanvas.tsx`: replaces the previous single rasterized-line mask and fake `L E A R N` inter-character spaces with **separate masks for every real letter**, manual tracking and count allocation for each ink glyph, then composes two particle layers from the same DOT targets. Each word's letter remains more consistently populated. The title and subtitle retain independent particle roles so the subtitle uses **smaller, higher-contrast dots** and doesn't become a blur. The normal central static DOM title remains hidden, while the accessible heading and DOM failure fallback remain unchanged.
- `lib/dotAliveBranding.ts`: greater mobile and desktop subtitle font size, 39–43% dedicated particle budget, adjusted vertical rhythm and subtitle width.
- `lib/dotAliveScene.ts`: mobile budget raised to **750–1100 DOT points**, bounded by viewport area, to provide enough subtitle detail. Desktop remains capped at **1800 DOT points**. Animation phases now last **5700ms school / 1850ms gather / 4400ms readable brand hold / 1950ms reform**.
- `lib/dotAliveArcMotion.ts`: small perpendicular ease envelope on existing DOT `beginDotTransition`/`updateDotTransition`. It adds an absolute, bounded curved path after sampling the standard easing, **never accumulates drift**, and returns to exact target positions at the end. Opposite swirl directions give movement depth without chaotic scattering. Fish body, fin and tail visual waves get distinct, restrained amplitudes.

**No** new routes, API calls, npm dependencies, Gemini key usage, external imagery, hosting changes or root-page replacement. Production preview protection and BYOK security gates stay unchanged.

## Test coverage and proof limits

- `tests/dotAliveGlyphGeometry.test.ts`: **11 new tests** covering mask sampling, determinism, balanced letter allocations including thin letters, and stable source→target matching.
- `tests/dotAliveArcMotion.test.ts`: **7 new tests** for exact source/target endpoints, bounded intermediate curves, clock-based determinism and rejecting bad motion input.
- `tests/dotAlivePreview.test.ts`: **3 extra assertions** on per-glyph masks, no fake spaced subtitle, role-specific dots and motion wiring; existing 18 assertions retained.
- Scene budget assertions updated. Existing layout, fallback and reduced-motion tests remain.

**Projected only**: previous user-verified 237 files, 3,879 passing / 2 skipped; current branch 239 files, approximately **3,900 passing / 2 skipped**, if no regressions. The source has NOT yet passed Windows `tsc`, lint, Vitest or build and MUST NOT be described as verified until the user reports it.

## Windows PowerShell: verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c1-typography-motion
git branch --show-current

npx vitest run tests/dotAliveGlyphGeometry.test.ts tests/dotAliveArcMotion.test.ts tests/dotAliveBranding.test.ts tests/dotAliveScene.test.ts tests/dotAlivePreview.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

**Focused expected**: **63** tests (11+7+12+12+21). Full result requires user run. Non-fatal Vite configuration warning may still appear. Use `npm audit --omit=dev` for the deployable dependency set; the prior full audit had an unresolved development-only minimatch advisory.

After successful local verification:

```powershell
npm run dev -- --hostname localhost --port 3000
```

Open `http://localhost:3000/alive-preview`.

## Visual acceptance checklist

1. **Desktop**: wait until `DOT AI` and the entire `LEARN VISUALLY` appear at once, and capture that phase. All letters, particularly I/V/A/U/Y, should be distinct. There should be no static text ghost behind the particle scene.
2. **Mobile**: use 390×844 and 320×568 device emulation. Subtitle should be readable at normal zoom without clipping; the input, mode toggle, menu and submit remain accessible. Watch CPU/GPU use with the larger particle count.
3. **Motion**: watch at least two full fish → text → fish cycles. The curved travel should be subtle and the particles should settle into fixed, legible coordinates without a final snap, flash or drift. The same fish should return after each cycle.
4. **Reduced motion**: DevTools Rendering → `prefers-reduced-motion:reduce`. The page should show one **static particle-brand frame** without animation and with the normal DOM query controls.
5. **Canvas-disabled case**: keep the visible normal DOM fallback and accessible semantic title; no blank page. Never log or paste secrets.
6. **Offline/security**: page makes no Gemini call, does not enable BYOK/production Google auth, and remains `/alive-preview` only, denied in production.

This improvement is a geometry-and-motion pass, **not a promise of reference-image photorealistic fish/whale/coral**. After approving text legibility and smoothness, refine detailed fish silhouettes and underwater ambience in C2, then request explicit approval before any root homepage cutover.
