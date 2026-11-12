# DOT Alive C5B — Glowing Jellyfish & Living Ocean

**Tracking:** [DOT Alive Issue #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-c5b-jellyfish-living-ocean`  
**Base:** `feature/dot-alive-c5-signature-whale` (desktop screenshot visually approved by the user on Nov 12, 2026).  
**State:** source implemented and committed. **Windows lint/TypeScript/build/full tests and live mobile/browser QA are pending.** No production deployment, no homepage cutover, no merger into `main`.

## C5B visual concept

DOT Alive's user-approved signature particle whale, four cinematic fish, text morph and query form remain the foreground experience. Add a **small number of delicately glowing jellyfish**, without crowding the aquarium:

- **Desktop:** one medium cyan jellyfish at the left edge around 46% canvas height, plus one smaller violet jellyfish near the upper-right edge. The existing whale remains in the upper-center, and smaller fish retain their four original locations.
- **Mobile:** **one smaller cyan jellyfish only**, keeping the whale and original fish prominent and the form unobstructed.
- Jellyfish anatomy consists of an arched bell, translucent filling, scalloped rim, four inner oral arms, **seven separate tendril strands**, and sparse bioluminescent glints. All anatomy is authored from deterministic DOT point geometry with no images, media, web assets, API/model calls or separate animation timers.
- Bell gently contracts and releases; trailing strands undulate at different phases. Pulse/drift are evaluated from the **same absolute DOT animation clock**, so they continue correctly after resize. The creatures fade in at SCHOOL start and fade out before GATHER; they are completely absent during GATHER/BRAND/REFORM and reduced-motion mode. Quiet query focus suppresses motion without making the creature vanish abruptly.

## Existing implementation preserved

- Whale shape, painter, density, position, motion and color from C5A **unchanged**.
- The C4B **exact last-painted fish pose → lettering** handoff and gradual appearance interpolation **unchanged**.
- The C1 responsive timeline/rebase system unchanged; `elapsed` is never reset by a jellyfish resize.
- Title and `LEARN VISUALLY` remain entirely DOT-generated with accessible hidden heading and Canvas-failure DOM fallback.
- The current `/` homepage remains untouched; only dev-only `/alive-preview` changes.
- No new dependencies, auth changes, credentials, REST endpoints, AI calls or Vercel deployment.

## Files and performance

1. `lib/dotAliveJellyfish.ts`: pure, deterministic anatomy, plans and absolute-time pulse/bell/tentacle animation. **156 DOTs total on mobile**, **558 DOTs total on desktop** (346 + 212); allocated only on mount and genuine resize. Every point stays within the edge positions and below the central heading region; 2D motion bounded and returned to exact canonical coordinates at phase boundaries.
2. `lib/dotAliveJellyfishCanvas.ts`: draws glow underlay plus separately colored DOT anatomy in the **existing single Canvas**. No per-particle Canvas shadowBlur; halos only for sparse bright rim/glints. Only paints during SCHOOL and when animation is permitted.
3. `lib/dotAliveLivingWater.ts`: additional subtle depth layer, using **24 mobile / 35 tablet / 48 desktop plankton motes** and 2–3 low-alpha caustic streaks in the lower scene. Water plans are created only on initial paint / resize; motes drift deterministically. The moving light is dimmed to 34% during BRAND and stops entirely in reduced-motion mode.
4. `components/DotAliveCanvas.tsx`: layers **cached ocean → living water → jellyfish → whale → distant shoal → original four fish**. Jellyfish do not enter the fish or brand targets. `createDotAliveJellyfish` and `createDotAliveLivingWater` execute during reflow, *not* every frame. Both painters share `elapsed` and existing `quiet` behavior.

## Automated checks added

- `tests/dotAliveJellyfish.test.ts` — 13 unit tests (semantic parts, different budgets, geometry, tentacle motion, timing, resize and quiet mode).
- `tests/dotAliveJellyfishCanvas.test.ts` — 7 canvas painter isolation tests (single canvas, stage gates, reduced motion, fade, CSS-pixel sizes).
- `tests/dotAliveLivingWater.test.ts` — 9 field/painter tests (bounded budgets, safe composition, deterministic motion, low-alpha output, reduced-motion behavior).
- `tests/dotAlivePreview.test.ts` — 3 additional integration source checks for correct layer order, no jellyfish in DOT text pool, responsive lifecycle and no network/RAF.
- Existing C5 whale, C4B morph, C1 resize, accessibility and production-preview tests are retained.

The previous fully user-confirmed automated gate was C4 (248 files, 3,985 passed / 2 skipped). C4B and C5A were visually approved but their complete terminal regression logs are **not available**, so C5B must run the full suite. C5B adds 32 test cases over its parent, with **three new test files**. Do not present projected counts as passed.

## Windows PowerShell verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c5b-jellyfish-living-ocean
git branch --show-current

npx vitest run tests/dotAliveJellyfish.test.ts tests/dotAliveJellyfishCanvas.test.ts tests/dotAliveLivingWater.test.ts tests/dotAlivePreview.test.ts tests/dotAliveSignatureWhale.test.ts tests/dotAliveSignatureWhaleCanvas.test.ts tests/dotAliveMorphContinuity.test.ts tests/dotAliveResponsiveReflow.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

Expected targeted suite: 13+7+9+41+13+6+9+10 = **108 tests** (estimated). If the branch already exists locally, use `git switch feature/dot-alive-c5b-jellyfish-living-ocean` and `git pull --ff-only`. Never force-discard local changes.

## Manual visual QA

```powershell
npm run dev -- --hostname localhost --port 3000
```

Visit `http://localhost:3000/alive-preview`.

1. **Desktop, swimming:** the *existing approved whale* retains its look. A translucent cyan jellyfish with a clearly defined luminous bell and several fine, independently moving strands is visible along the left; a smaller violet jellyfish adds depth at the far right. The main four fish are still clearly recognizable.
2. **Underwater motion:** extra marine snow and faint water reflections feel organic but not busy. Jellyfish pulsing should be gentle, not vibrating or fast; motion reduced while query input is focused.
3. **The gather boundary:** during the **last second of swimming**, both jellyfish fade away. The whale also fades as before. Four existing fish change directly into crisp `DOT AI` and `LEARN VISUALLY`, with **no flash of older/plain fish** and no jellyfish ghost remaining behind the text.
4. **Return:** brand holds steady; jellyfish are absent during text and reform. They reappear gradually once the next SCHOOL begins.
5. **Mobile 390×844 and 320×568:** one jellyfish only; it should not overlap the main input, static header, whale, or lower fish substantially. Check retina scaling, performance and no horizontal scrolling. New dynamic particles: <=180 on mobile including 24 water motes. Whale and four-fish budgets are unchanged.
6. **Resize:** resize while jellyfish are visible, during gather, text hold and reform. The global animation does not replay from the beginning.
7. **Reduced motion:** forcing `prefers-reduced-motion:reduce` still yields a static DOT-particle wordmark and accessible query controls. No moving jellyfish, whale or water motes.
8. **Security/architecture:** No new API/network/media requests, no second Canvas element, no hidden timer/RAF, preview remains dev-only and `/` unchanged.

### Next gate

Do not merge/deploy. Ask for Windows test output and one desktop + mobile screenshot of the new swimming phase. Only after acceptance consider C5C performance optimization and final integration planning; keep the approved whale unchanged.
