# DOT Alive C4 — Cinematic Visual Fidelity (Local QA)

**Issue:** [DOT Alive #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-c4-cinematic-fidelity`  
**Based on:** `feature/dot-alive-c3-living-school`  
**Status:** implementation committed. **Not yet verified by local Windows tests or real-browser screenshots.** No production deploy, no homepage cutover.

## Motivation

C3 desktop screenshots supplied on November 12, 2026 showed:
- The base single-canvas ocean, query controls, fish→DOT title/tagline loop all render.
- Four large fish have recognizable silhouettes, but still look too much like scattered dots rather than coherent luminous creatures.
- Background shoals are nearly invisible; the light beams have obvious triangular edges.
- Corner coral looks sparse and extremely symmetric.
- `LEARN VISUALLY` is readable but unnecessarily tiny and fragmented.

C4 addresses those **existing visual problems**, rather than adding new creatures or changing the DOT architecture.

## Implementation

### Fish lighting, shading and movement
- `lib/dotAliveFishLighting.ts` adds a deterministic semantic palette per fish. The dorsal side gets brighter colors and sparse white glints; ventral body, fins and tail receive distinct hues; contour particles become larger and more defined; gill/scale points are highlighted; eye rings are warm-white with small dark pupils.
- A **very faint (alpha=0.085) elliptical colored radial gradient** behind each of the four fish visually unifies the DOT silhouette. This is translucent lighting, **not a bitmap sprite** or opaque fish body. The semantic fish still consists of independently rendered DOTs.
- The renderer uses a selective, low-alpha outer halo only on brighter spots, rather than an expensive Canvas shadow on every dot. This keeps particle anatomy distinct and bounded.
- `lib/dotAliveFishMotion.ts`: dorsal and ventral fins now flutter with separated phases. A small longitudinal traveling body wave links shoulder and tail while preserving deterministic, bounded motion; the existing envelope still decays to zero before the gather animation. No mutation of DOT targets, no new RAF loops, no external physics dependency.

### Ocean atmosphere, coral and depth
- `lib/dotAliveVolumetricLight.ts` defines four mobile or six desktop light corridors with bounded widths and low-intensity bending.
- `lib/dotAliveOceanArt.ts` removes the harsh triangular shaft fill, replacing it with **five feathered curved strokes per ray** using gentle additive screen compositing and vertical transparency gradients. These are rasterized only when the canvas size changes, using the existing cached backdrop.
- Coral is taller, naturally asymmetrical, and still confined to the lower left/right **outer 32% of the viewport**. Branches use bent quadratic strokes, colored blooms and brighter individual DOT tips. No central logo/form overlap.
- Background shoals rise from alpha 0.31 to 0.48 during swimming, with dots slightly larger. When the title is displayed, shoals remain faint to preserve text legibility.

### Particle typography
- `lib/dotAliveBranding.ts`: increases `LEARN VISUALLY` font size (desktop up to 48px / mobile up to 29px), widens the subtitle's available space, and reserves **43% desktop / 46% mobile** of DOT particles for the tagline. The title retains the majority.
- `components/DotAliveCanvas.tsx`: subtitle dots have brighter near-white/cyan/violet colors, slightly larger 1.14px mobile / 1.42px desktop dot radius, with sparse low-opacity halos. The two-line title/tagline remains **fully DOT particle generated**. No permanent static heading is reintroduced; existing sr-only heading and real DOM fallback remain.

## Safety and performance invariants

- No new npm dependencies, images, video, AI calls, secrets, assets, auth changes or external network requests.
- C1 responsive reflow, C2 fish anatomy, C3 cruise/schools/wake particles, DOT `setTargets` and eased transition engine preserved.
- The page remains `/alive-preview` only (dev-only, production-denied), with the existing route navigation and query controls unchanged; `/` homepage untouched.
- Under `prefers-reduced-motion:reduce`, the static particle brand remains still, with no endless animation RAF and without the swimming fish/glow.
- Ocean background remains a single cached offscreen Canvas bitmap, capped to a 1920×1080 equivalent, rebuilt **on resize only**.
- The creature auras and selective glints are limited to four gradients and a fraction of fish dots per frame. Watch actual mobile frame pacing during browser QA.

## Tests

New/updated coverage:
- `tests/dotAliveFishLighting.test.ts`: **8 new** anatomy shading, finite output, glint, eye, aura color and mutation tests.
- `tests/dotAliveVolumetricLight.test.ts`: **6 new** ray layout, boundedness, coral clearance and invalid-input tests.
- `tests/dotAliveFishMotion.test.ts`: **2 added** natural fin phase and wave safety tests.
- `tests/dotAliveBranding.test.ts`: **2 added** subtitle desktop/mobile readability and clearance checks.
- `tests/dotAlivePreview.test.ts`: **3 added** guards for light-aware particle rendering, brighter branding and feathered ocean, plus updated old C1/C2 assertions.
- Existing ocean, C3 cruise and school tests unchanged.

**Expected focused total:** 8+6+10+6+14+32 = **76** tests in the six primary files below; not yet confirmed. The full test count is not asserted until the user's terminal output arrives.

## Windows PowerShell verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c4-cinematic-fidelity
git branch --show-current

npx vitest run tests/dotAliveFishLighting.test.ts tests/dotAliveVolumetricLight.test.ts tests/dotAliveFishMotion.test.ts tests/dotAliveOceanArt.test.ts tests/dotAliveBranding.test.ts tests/dotAlivePreview.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

If the local C4 branch already exists, use `git switch feature/dot-alive-c4-cinematic-fidelity` and `git pull --ff-only` instead of `--track`. Do not force-checkout or discard uncommitted changes.

## Visual QA

```powershell
npm run dev -- --hostname localhost --port 3000
```

Open `http://localhost:3000/alive-preview`.

1. **Fish scene, desktop:** 4 silhouettes must remain distinctly made from dots, but now have a subtle continuous soft light underlay and better glowing contour/eye/gill/scale detail. Check colored glints do not become over-saturated.
2. **Swimming:** fin phases should look less mechanically synchronized. Fish return smoothly to their canonical positions before the fish→title morph; no sudden snap or extra shape.
3. **Ocean:** rays should look like soft shafts of blue-green light, not hard-edge triangles. Organic luminous corals should be visible at the lower side edges without disturbing the input.
4. **Brand:** `DOT AI` and the full `LEARN VISUALLY` subtitle should both be clearly readable and entirely particle-rendered. No static text overlay. Compare a screenshot with the prior C3 screenshots.
5. **Distant schools:** noticeable but subtle in swimming scene; much fainter during logo hold.
6. **Mobile:** inspect 390×844 and 320×568, specifically tagline letter clarity, edge coral clearance and query controls. C4 draws more light/glints; watch mobile FPS and CPU.
7. **Responsive continuity:** resize while fish swim, gather, display brand or reform; phase must **not** restart.
8. **Accessibility:** reduced motion produces the original still particle brand; screen reader h1 and DOM fallback intact. No Canvas/console errors.

**Review gate:** user confirms tests and sends desktop/mobile visual screenshots. Only after acceptance consider C5 signature creature (whale/jellyfish), more simulation or homepage release. Do not merge or deploy automatically.
