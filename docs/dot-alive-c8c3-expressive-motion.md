# DOT Alive C8C3 — Expressive learning motion (offline)

**Status:** Implemented on a separate draft branch, **not locally verified**.
This is an offline, deterministic refinement of the existing photosynthesis
fixture; no Gemini calls, no new model credentials, no production deployment.

## Motivation / user screenshots

C8C2 successfully removed the rectangular backdrop and established the
approved near-black DOT Signature Background. The screenshot still showed:
- plant and mechanisms occupying too little of desktop screen;
- a simple line of moving particles without enough visible absorption;
- sugar and O2 as tiny, ambiguous DOT clusters rather than recognizable
  products of a process.

C8C3 addresses these limitations **without returning to infographic cards,
presentations, or adding background illustrations**.

## Architecture

1. **Semantic focus bounds (not arbitrary CSS zoom)**
   The DOT compiler calculates bounded extrema from every compiled object DOT
   and every authored action Bézier control point. The layout function
   optionally fits this *actual* learning scene into the area between the
   Aquarium header and bottom narration. On the reference 1650x746 canvas,
   subject scale should increase by at least ~22% versus the old 480x360
   no-focus stage. On mobile, complete object/flow bounds remain visible.
   Fixed design space and the Signature Background are unchanged.
2. **Organic causal particle movement**
   The one-action-at-a-time animation still samples validated Bézier paths.
   Visible particles receive a small smooth deterministic normal offset,
   zero at each endpoint, giving water, light and gas transport a more
   fluid rhythm. At the destination, a compact particle-ring pulse
   reinforces absorption or transformation, synchronized with the caption.
3. **Meaningful, cohesive products**
   Sugar becomes a small hexagonal DOT emblem inside the leaf, with a short
   "Sugar" annotation only after formation. The photosynthesis explanation
   remains a schematic: this emblem is NOT a molecularly exact structure.
   Oxygen becomes an intact, paired O₂ DOT object. It starts forming near
   the leaf and travels as a **single semantic object** along its release
   curve, instead of materializing as scattered dots in the air. A brief
   O₂ label appears when the pair is recognizable.
4. **Accessible reduced motion**
   Previously the still frame was at ~52% of each action; this sometimes
   left the sugar and O₂ objects halfway assembled. The still-stage sampling
   now uses 88% of each action, when the result is understandable.
5. **No regression of living DOT engine**
   The existing morph-once transitions, rooted leaf sway, pause/replay,
   page-visibility handling, bounded DOT budgets, and approved full-screen
   near-black topic-aware Signature Background remain intact.

New helper:
- lib/dotAnimatedAnswerExpressive.ts — pure deterministic molecule poses
  and soft bounded material flow.

Updated:
- lib/dotAnimatedAnswerCompiler.ts — focus bounds; earlier formation of
  released products so they can travel bonded.
- lib/dotAnimatedAnswerVisuals.ts — optional subject-aware layout preserving
  no-focus compatibility.
- lib/dotAnimatedAnswerFixtures.ts — the schematic sugar ring becomes a
  distinct hexagonal emblem.
- lib/dotAnimatedAnswerPainter.ts — moving cohesive products, brief labels,
  arrival pulses and fluid flow, in the same DOT Canvas.
- components/DotAnimatedAnswerSession.tsx — show completed states in
  reduced-motion still stages.
- tests/dotAnimatedAnswerVisualQuality.test.ts — adapted to painter helper.
- tests/dotAnimatedAnswerExpressive.test.ts — focus/mobile safety, O₂/sugar
  transitions, deterministic endpoints, no API calls or new UI.

## Windows verification (no Gemini calls)

Stop the local dev server, then:

    git fetch origin
    git switch --track origin/feature/dot-alive-c8c3-expressive-motion

    npx vitest run tests/dotAnimatedAnswerExpressive.test.ts tests/dotAnimatedAnswerVisualQuality.test.ts tests/dotAnimatedAnswer.test.ts tests/dotSignatureBackground.test.ts
    npx tsc --noEmit
    npm run lint
    npm run build
    npx vitest run

The historical Vite native config notice is not a test failure.
None of these commands make a Gemini generation request.

Start:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000, submit "How does photosynthesis work?"

## Visual acceptance criteria

- noticeably larger scene on desktop, no clipping on mobile;
- Sun, leaves and roots remain recognizable and separate from captions;
- incoming sunlight/water/CO₂ particles flow and visibly react at plant;
- Sugar gathers inside the leaf with a concise label;
- TWO oxygen circles stay bonded while moving away from the leaf, with
  O₂ label and a gentle fade before narration loop reset;
- first morph happens only once; plant sways without abrupt snapping;
- pause, replay, reduced-motion stills, and Aquarium back still work;
- no rectangular backdrop; Signature Background remains near-black;
- no API usage or unexpected network POST to /api/ai/alive.

This is still a curated *schematic* explanation, not a verified
photochemical simulation. A screenshot can verify composition and structure,
but a short recording/live review is needed to judge fluid motion.

**Do not merge/deploy until test and visual QA succeed.** Existing C8B,
C8C, and C8C2 draft branches remain untouched for rollback.
