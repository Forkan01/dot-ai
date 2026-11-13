# DOT Alive C8C — Living visual quality

**Status:** committed as a separate draft milestone, **not locally verified**.
No AI generation / network requests occur in this offline animation milestone.
Retain C8B as the fallback; do not merge or deploy without visual QA.

## Before / after

Observed C8B screenshot: an identifiable but flat, sparse dotted plant in a
separately painted 480x360 rectangular scenic band. Water was still traveling
when the caption advanced to carbon dioxide because the authored action
windows overlapped. Products appeared prematurely. The timed initial DOT
morph also restarted on every narration loop.

C8C addresses these issues **without changing the accepted animation-plan
schema**:

1. **Seamless full-bleed stage**: one Canvas covers the entire viewport.
   Radial atmospheric light / sun / soil effects blend with the full-height
   deep-blue background; the semantic 480x360 stage is transformed into the
   free space between the top Aquarium control and bottom caption. No opaque
   rectangle painted behind the smaller stage.
2. **Living plant**: denser, bounded DOT interiors and five new individually
   articulated semantic paths for secondary leaf veins and branching roots.
   Fish-style deterministic light/dark regions and sporadic reflective dots.
   Root DOTs remain pinned while upper leaves flex in two gentle waves.
3. **One causal action per narration**: the authored sunlight -> water ->
   carbon-dioxide -> sugar -> oxygen sequence no longer has overlapping
   active windows. A short caption corresponds to the active particle flow.
4. **Reaction and morph**: flow arrivals brighten their destination
   briefly, and sugar/oxygen DOT clouds converge into their semantic product
   only late in the associated production/release action. Products dissolve
   near the end of the loop, avoiding a hard visible reset.
5. **Continuous living motion**: the initial DOT target gather completes
   once. The independent organic-motion clock continues across replaying
   narration loops and pauses when the animation is paused or hidden.
   Explicit Replay still re-creates the initial formation.
6. **Mobile + accessibility**: full-bleed Canvas uses responsive placement
   in the available window. The system reduce-motion setting continues to
   offer still stages; no image, video or SVG is substituted for DOT Engine.

### Files

- lib/dotAnimatedAnswerVisuals.ts — geometry-independent, pure responsive
  stage, rooted articulation and deterministic semantic particle lighting.
- lib/dotAnimatedAnswerPainter.ts — one full-screen native Canvas painter;
  source DOTs remain the source of truth, with render-time motion and effects.
- lib/dotAnimatedAnswerCompiler.ts — denser bounded stippling; arrival
  highlights; causal product gather/dissolve.
- lib/dotAnimatedAnswerFixtures.ts — five non-overlapping action timings and
  asymmetric secondary veins / side roots.
- components/DotAnimatedAnswerSession.tsx — painter and one-time DOT morph
  integration, continuous organic clock.
- tests/dotAnimatedAnswerVisualQuality.test.ts — pure size/motion/lighting,
  causality/loop and source guards; existing C8B test updated for late
  molecule formation.

## Windows verification (no API usage)

Stop the development server, then:

    git fetch origin
    git switch --track origin/feature/dot-alive-c8c-living-visual-quality

    npx vitest run tests/dotAnimatedAnswerVisualQuality.test.ts tests/dotAnimatedAnswer.test.ts tests/dotAlivePreview.test.ts tests/dotAliveC8LocalAiSearch.test.ts
    npx tsc --noEmit
    npm run lint
    npm run build
    npx vitest run

Build and tests have NOT yet been run on the user's local checkout.
The existing Vite native-config warning is nonblocking.

Start the local server:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000 and submit "How does photosynthesis work?".

### Mandatory visual review

Check:
- no rectangular scenic edge on the full desktop page;
- green leaf interiors have visible variation and enough detail to be
  recognizable without captions;
- roots stay anchored while the leaf tips sway gently;
- caption specifically matches the currently moving light/water/CO2 flow;
- the receiving leaf emits a subtle reaction glow as particles arrive;
- sugar visibly gathers in the leaf and O2 gathers in the air; these
  fade softly before the story restarts;
- the entire DOT plant remains formed when the narrated story loops;
- Pause stops all motion and the caption; Replay restarts the formation;
- phone-sized viewport shows an uncut plant with readable bottom caption;
- reduced-motion setting shows stable, sequential still states;
- **no network POST** and no changes to Google AI Studio usage.

Compare with C8B screenshot and share screenshots or a brief screen
recording. A good code/test result does not certify cinematic fish-level
quality. If the plant still feels mechanical or difficult to understand,
continue improving C8C before C8D Gemini planner work.
