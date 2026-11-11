# DOT Alive — Single-Canvas Homepage V1
**Status:** approved visual direction; implement in isolated preview first  
**Tracking:** [Issue #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-v1-foundation`  
**References:** three user-provided DOT Alive aquarium mockups (desktop whale scene, tall mobile, simplified desktop). Images are *art direction*, not a promise of photorealistic rendering.

## Product decision

DOT Alive becomes the default idle/home experience **after browser visual QA**. Until then, build at `/alive-preview` on a development-only route, preserve the proven `/` StudentHome and Explore/Infographic routes. This is a deliberate new user authorization to begin UI design work before Vercel deployment; it does **not** reopen Google production auth or BYOK.

The homepage is **one immersive 2D aquarium canvas with real, accessible DOM controls overlaid**. No separate traditional hero, feature-card grid or duplicated Home/Explore/Infographic header. Use our existing learning-route resolver and the same Explore/Infographic radio selection; no arbitrary AI request should be claimed to work.

## Visual reference synthesis

- **Desktop scene**: reference 1 provides light shafts, rocky side silhouettes, fish groups, tiny bubbles, depth and the whale as an optional later premium creature. Reference 3 provides the cleaner, more practical composition and low centered search. Adopt dark ink/ocean blues `#02101f`, `#052740`, `#075477`; cyan `#37d9ff`, cobalt `#5597ff`, violet `#be75ff`, coral `#ffa45c`. Soft gradients, slow moving particles and strong foreground contrast.
- **Mobile scene**: reference 2 provides vertical composition. Tiny wordmark top left, options top right, fish in the middle, **query field fixed inside the viewport's lower safe area**, never obscured by browser chrome. The centered animated “DOT AI” title and “LEARN VISUALLY” remain readable. Avoid relying on mouse hover.
- **Brand**: one dynamic DOT AI particle wordmark with a stable accessible DOM fallback. Tagline exactly **LEARN VISUALLY**. Text needs recognizable geometry and crisp fallbacks, not random dots.
- **Artwork expectations**: 2D vector and DOT particle drawing, *not* photographs, AI images, video, shaders, or a photorealistic fluid simulation. The references depict an artistic target. The V1 canvas should achieve its sense of wonder via layered depth, silhouettes, fish motion, restrained glow and choreography.

## DOM layering (desktop + mobile)

1. **Canvas (z0)**: single visible responsive `<canvas>`, CSS gradient + Canvas 2D light shafts, particle fish, bubbles, seafloor/reef silhouettes. Noninteractive and `aria-hidden`; never owns the DOM prompt.
2. **Ambient readability overlay (z1)**: dark gradient behind search area and vignette; decorative, `pointer-events:none`.
3. **Brand and query (z2)**: accessible DOM text fallback for DOT AI and tagline, form textarea, Explore/Infographic `name="learning-view"` radio choices, submit button, aria-live offline support message.
4. **Minimal chrome (z3)**: DOT wordmark or brand top-left; **Options** button top-right; menu includes Samples (curated links) and Engine Lab (`/studio`). Account sign-in/profile optional only via existing `DotLocalAccountMenu` readiness context; never substitute fake account identity.
5. **Footer/credits**: no text clutter or full-height extra sections on the idle screen.

**Desktop** (min width 768): central animated wordmark around 39% viewport height, supporting fish across sides, input no more than 760px near 68–78% height, menu right upper corner. Whale and jellyfish are future cinematic assets, **not foundation prerequisites**.

**Mobile** (under 768): canvas fills `100dvh`; branding in upper third, 2–3 fewer fish with breathing room and reduced density, query panel safe-area-anchored at bottom. Primary controls minimum ~44px tappable. Device rotation and keyboard focus must retain access to submit, with vertical scrolling if viewport too short.

## Behavior and animation state machine

All rendering is deterministic local code, no provider fetches.

- `SCHOOL`: fish cruise in gentle loop. Some foreground body and fin dots jitter subtly, backgrounds move slowly.
- `SCATTER`: fish dots peel into streams/spirals toward a shared logo region; ~0.7–1.3 sec.
- `WORDMARK`: dots form “DOT AI”, hold 2–4 sec; crisp DOM brand/tagline also ensure readable fallback.
- `REFORM`: text dots drift back into fish silhouettes and movement; ~1 sec.
- Repeat after a calm hold. **V1 foundation can start with SCHOOL / WORDMARK transition only**, add full choreography in the next milestone after validating fish geometry.

While typing or when the query menu is open: lower saturation/velocity and reduce distractions; the input remains high contrast. On submit: use `resolveStudentLearningPrompt` to preserve existing allowlisted offline lessons; don't send unknown queries to Gemini. The current implementation's unsupported-topic feedback and navigable authored lesson routes remain authoritative. Return Home after Explore using existing navigation.

Reduced motion: detect `prefers-reduced-motion: reduce`, render a meaningful static still frame with visible fish and brand, no animation loop. On tab hidden: stop/reduce rendering. On reactivation: resume cleanly without large frame-time jumps.

## Particle engine

- Reuse `Dot`, `createDots`, `setTargets`, `updateDots` from `lib/dotEngine.ts` (or a thin deterministic adapter); do not add a second incompatible scene schema.
- Curated fish geometry: elliptical body with tapered nose, triangular tail, dorsal/ventral fins, a contrasting eye dot and outlined body accents. Fish must read as fish **when paused**.
- Deterministic per-index distribution and palette, not frame-by-frame random target churn. Fixed object ordering and stable particle counts for morphing.
- Layered atmosphere and bubble primitives should be cheap and bounded; no network calls, textures, backend resources or heavy GPU libraries required.
- Clamp DPR to 2, avoid viewport-sized CPU allocations per frame; resize via `ResizeObserver` / window resize and reset only as needed; distinguish logical CSS pixels from backing-store pixels.
- Particle budgets (initial target; tune with browser profiling): **mobile 350–650**, compact desktop 700–1200, wide desktop 1200–1800. Budget is an upper bound, not a minimum on weak devices.
- Aim for fluid on common laptops; adapt to ~30fps on lower-power/mobile; static reduced-motion frame. Track average frame time and memory in browser QA. No guarantee of 60fps on every device.

## Build slices (separate review gates)

**Alive-A — Visual foundation (first branch):** Write this spec, deterministic scene recipes/budgets, canvas renderer and isolated `/alive-preview` route. Minimal overlaid query controls, Options menu and static fallback. Verify lint, TypeScript, Vitest, production build and mobile layout. Do not swap `/` yet.

**Alive-B — Semantic fish choreography:** Tune recognizable fish and stable morphs to wordmark; focus/typing and menu-aware dimming; no image/video. Add screenshot/manual QA on desktop and mobile and benchmark. Optionally add a whale/jellyfish only if performance allows.

**Alive-C — Home cutover:** Replace `/` with DOT Alive after explicit visual acceptance, move suggested authored lessons behind Samples, keep keyboard access/account control; update legacy StudentHome tests intentionally, not by deleting coverage.

**Alive-D — polish and hosting:** Responsiveness/reduced motion/resize/low-power tuning; verify real device behavior. Then separate Vercel protected-preview setup and hosting release gates (production auth and BYOK remain off).

## Acceptance criteria

- At first paint, attractive static fish silhouette and legible DOT AI branding; no blank canvas dependency for basic page usability.
- Fish are demonstrably formed from programmatic DOT particles with meaningful geometry, not external raster sprites.
- Motion loops without particle leaks; reduced-motion users see usable static world; tab background pauses work.
- Mobile portrait, landscape, 320–1440+ px layouts keep input, intent toggles, submit and menu accessible.
- Inputs reliably resolve currently supported offline topics; unsupported topics remain accurately labeled; no AI request, storage mutation, credential access or implicit BYOK activation.
- Existing `/`, `/explore`, `/infographic`, `/studio` remain regression-clean until cutover.
- Preview route denied in production, even if deployed to a private host.

## Current constraints / explicit non-goals

Do not begin with a whale/photorealistic coral/fluid shader; implement readable DOT fish and calm ocean first. Do not add a full site navigation, social feed, account onboarding, dashboard or new features. Do not use Gemini while the user is idle. Do not deploy or merge to `main` as part of Alive-A.

## Reference fidelity

Generated references can contain aesthetic elements that may require more than our existing 2D particle renderer. We will measure the actual local canvas against those mockups and iterate. Claims of pixel-perfect reproduction or full animation completion are inappropriate at foundation stage.
