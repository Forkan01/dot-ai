# DOT Alive C8B — First direct animated answer (offline)

**Status: implemented on C8B feature branch, pending user-local checks and browser visual QA.**
No Gemini generation request is made by this feature. Do not merge, deploy,
remove the C8A draft, or claim production readiness without review.

## User-facing behavior

- The single DOT Alive aquarium input is the main entry; **Explore /
  Infographic radio options are removed from the homepage**.
- Submitting **How does photosynthesis work?** or **Explain photosynthesis**
  opens a full-screen native DOT Canvas animation in the same React app.
- Sun and plant form as native DOT particles using the existing
  createDots -> setTargets -> beginDotTransition -> updateDotTransition
  mechanics used by the DOT Alive fish-to-wordmark animation.
- An organic plant shape subtly sways. The native particle scene then
  demonstrates light reaching leaves, water moving through roots/stem,
  carbon dioxide entering, sugar formation and oxygen release.
- Short captions follow actual motion phases; there is no review-card /
  slideshow / infographic layout.
- Replay / Pause / Aquarium Back are minimal controls.
- With prefers-reduced-motion, instead show accessible, manually selected
  still stages with Previous/Next, keeping the educational meaning.
- C7 offline Explore examples remain in Options as legacy samples (Sun/Earth,
  circuit, adaptive DOT objects). Underlying infographic/editor code and routes
  remain in the repository for compatibility but are not offered as an
  arbitrary generation mode on this simplified homepage.
- Other unsupported free-form topics do **not** call Gemini; a truthful
  offline message explains that animated AI generation is not connected yet.

## Architecture

New files:

- lib/dotAnimatedAnswerTypes.ts — narrow versioned semantic contract; exact
  field sets, finite viewport points, safe labels/IDs/colors, action-reference
  integrity, action duration and particle-count budgets, provider-safe JSON
  parser. Contract contains data, no model-provided HTML, SVG or JS.
- lib/dotAnimatedAnswerFixtures.ts — authored photosynthesis geometry and
  five sequential/overlapping causal actions with descriptions.
- lib/dotAnimatedAnswerCompiler.ts — reuses AG's semantic path sampler for
  static native dots and compiles frame-rate-independent Bézier flow particles.
  Only product objects are revealed after producing/releasing actions.
- components/DotAnimatedAnswerSession.tsx — responsive Canvas 2D stage with
  subtle organic sway, DOT initial morph, cinematic atmospheric light,
  sparse synchronized caption, replay/pause, reduced-motion still frames and
  visibility/resize hygiene.
- tests/dotAnimatedAnswer.test.ts — plan schema, invalid input, relationships,
  motion, budgets, bounded geometry, zero-provider and single-canvas guards.

Changed files:
- components/DotAlivePreview.tsx — C8B offline animated answer is checked
  BEFORE older curated resolver, with no Explore/Infographic picker.
- several C6/C7/C8 source-based tests adapted to the intentionally changed
  homepage; legacy renderer/HTTP boundary tests remain intact.

## Offline checks on Windows

From the repository root:

    git fetch origin
    git switch --track origin/feature/dot-alive-c8b-offline-animated-answer

    npx vitest run tests/dotAnimatedAnswer.test.ts tests/dotAlivePreview.test.ts tests/dotAliveUnifiedLearning.test.ts tests/dotAliveHomepageIntegration.test.ts tests/dotAliveC8LocalAiSearch.test.ts tests/dotAliveC8Diagnostics.test.ts
    npm run lint
    npx tsc --noEmit
    npm run build
    npx vitest run

The regular Vite native loader warning is not a failure.
Do NOT start a paid Gemini trial for this offline milestone.

## Browser QA

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000 and enter "How does photosynthesis work?"

Acceptance criteria:

- ONE animation stage, NOT a review page, proposal, infographic or static
  SVG; central plant with leaves, stem and roots is recognizable
- sun, water and CO2 visibly travel TO leaves; sugar forms INSIDE the plant;
  oxygen visibly travels OUT into the air
- plant gently sways and the initial DOT particles form the semantic scene
- caption follows actual action; Pause freezes; Play resumes; Replay starts
  fresh; Aquarium returns to original living homepage
- browser console is clean; no POST to /api/ai/alive; no Gemini usage change
- desktop and narrow mobile layouts keep entire illustration visible above
  narration, with stable frame rate
- system reduced-motion setting shows step-by-step stills, not continuous
  animation or autoplay

Known limits:
- Only photosynthesis is implemented as an animated answer, authored offline.
- This is a **schematic explanation**, not verified molecular simulation.
- A generic AI-generated path does not exist in C8B; C8D must make Gemini
  generate this versioned action contract after visual QA, and guard the same
  credentials/cooldown/security boundaries as C8A.
- No user data or animation plan persistence, and no production release.

Next milestone is **C8C animation visual tuning** after the user verifies
whether the authored demo looks and moves like DOT Alive's existing fish.
