# DOT Alive C3 — Living Schools & Motion Choreography

**Issue:** [DOT Alive #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-c3-living-school`  
**Base:** `feature/dot-alive-c2-fish-ocean` (C2 user confirmed working on desktop/mobile).  
**Status:** implementation committed; local Windows tests, typecheck, build, audit, and browser visual QA **pending**. No root homepage cutover and **no deployment**.

## Why C3

C2 improved the semantic fish anatomy and decorative reef, but the four main fish were mostly anchored to fixed positions. C3 makes DOT Alive feel like a **living ecosystem**, while preserving the existing fish↔DOT AI / LEARN VISUALLY choreography and ensuring continuous resize, reduced motion and a readable query overlay.

## Implementation

1. **Foreground cruising** — `lib/dotAliveCruisePaths.ts` gives each of the four main DOT fish its own deterministic forward-swimming path, with a smooth zero-displacement/zero-velocity envelope at both ends of the SCHOOL phase. The path respects the **actual authored fish extents**, viewport size and lower query-area boundary. No mutation of the DOT engine's canonical fish target geometry. The existing fin/tail articulation remains attached to the moving fish as a cohesive silhouette.
2. **Distant fish schools** — `lib/dotAliveAmbientSchool.ts` derives up to **210 extra mobile / 396 desktop DOT points** from the **same semantic fish recipe** as the main fish. These form two distant, low-opacity schools near the upper and lower aquarium, outside the centered brand text. Schools drift coherently on a shared deterministic clock and fade substantially during GATHER, BRAND and REFORM. No video/image/model data, no new page canvas.
3. **DOT wake trails** — `lib/dotAliveFishWakes.ts` emits up to **48 tiny bounded DOT points** behind the four large tails, with fading distance/opacity and an envelope that reaches zero before branding. Wakes are drawn behind the main fish and never cover the tagline.
4. **Canvas integration** — `components/DotAliveCanvas.tsx` uses `dotAliveCruiseOffset` during SCHOOL, renders ambient DOT points behind the main morphing school, and paints low-opacity wakes in front of the distant school. Ambient dots are allocated **only on resize**, not inside the per-frame loop; per-fish motion offsets are calculated once per background fish per frame. The existing particle text masks, DOT `setTargets`/`beginDotTransition` and C1 responsive reflow paths are unchanged.
5. **Quiet and reduced motion** — `swimEnergy` still eases toward zero when the prompt is focused or Options is opened. The new cruise path and wake trails obey the energy; distant schools are dim. In `prefers-reduced-motion: reduce`, the particle wordmark and tagline are rendered as a **single static composition**, with no animation RAF and no decorative ambient school motion.

## Testing

New deterministic tests:
- `tests/dotAliveCruisePaths.test.ts` — **8 tests** for forward travel, safe margins, morph endpoints, resize independence and quiet mode.
- `tests/dotAliveAmbientSchool.test.ts` — **9 tests** for distinct fish parts, small bounded budgets, composition safety, clock determinism and stillness.
- `tests/dotAliveFishWakes.test.ts` — **7 tests** for bounded trails, fading before the morph, directionality, safe mobile/desktop geometry.
- `tests/dotAlivePreview.test.ts` — **3 additional assertions** for cruise, ambient rendering and unchanged branding/fallback.
- Prior fish, brand, ocean, responsive reflow and private-route tests remain in place.

### Windows PowerShell verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c3-living-school
git branch --show-current

npx vitest run tests/dotAliveCruisePaths.test.ts tests/dotAliveAmbientSchool.test.ts tests/dotAliveFishWakes.test.ts tests/dotAlivePreview.test.ts tests/dotAliveResponsiveReflow.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

**Projected focused tests:** 8+9+7+29+10 = **63** passing, if all assertions are correct. Actual results must come from Windows.

If the local branch already exists, use `git switch feature/dot-alive-c3-living-school` followed by `git pull --ff-only`; never blindly force checkout or discard work.

### Browser visual QA

```powershell
npm run dev -- --hostname localhost --port 3000
```

Open `http://localhost:3000/alive-preview`.

- **Swim phase, desktop:** main fish should move gently forward, with fins and tails remaining cohesive. Tiny pale fish should drift in the background; minimal wake sparkles should trail the main fish without looking like noise.
- **Morph boundary:** the large fish settle toward their canonical DOT targets before scattering into the two-line particle brand. No visible jump or teleported tails. Ambient fish become faint during branding; both lines should remain readable.
- **Mobile (390×844 and 320×568):** small distant fish should remain subtle, not overlap the tagline, query or menu. No clipping or horizontal scrolling.
- **Window resize:** resize during fish swimming, GATHER, BRAND, REFORM. The animation does **not restart** and responsive geometry remains on screen.
- **Reduced motion:** emulated `prefers-reduced-motion: reduce` must present the static all-particle DOT AI + LEARN VISUALLY; no continuous idle loop and no moving ambient shoals/wakes.
- **Keyboard and query:** text area, Explore/Infographic radios, submit and Options remain operable. Supported curated lessons still navigate; unsupported requests still show accurate offline limitations.
- **Performance:** observe DevTools performance on the mobile emulator. The additional 210 mobile or 396 desktop background DOT points are bounded; if frame pacing degrades, reduce background fish before cutting letter density.
- **Browser console:** no Canvas allocation warnings or errors and no Gemini/credential network request.

**Non-goals:** no 3D fluid simulator, photoreal whale/jellyfish, video, remote images, additional page sections, new API endpoints, release/production auth, BYOK changes or Vercel deployment. C3 is designed for local visual review only.

## Next gate

Once tests pass and the user accepts desktop/mobile swimming behavior, choose whether C4 should improve true 2.5D layered depth, add a hero-sized particle creature from the reference images, or proceed toward final visual acceptance. **Do not replace `/` or deploy until explicitly approved.**
