# DOT Alive — Direct Animated Answer (north star, 2026-11-13)

Status: **Approved product direction; NOT implemented or validated by C8A.**
C8A's API transport and JSON validation succeeded at generating a proposal,
but its review cards and primitive static shapes **did not answer the topic
visually**. Keep C8A draft/unmerged until the animation-first contract replaces
the generated experience. Do not claim the current renderer meets this goal.

## The single student experience

1. The user opens the DOT Alive aquarium and asks a free-form question.
2. No Explore-vs-Infographic picker and no slideshow/presentation/review cards.
3. One explicit submission calls an enabled provider at most once. While
   generating, show unobtrusive progress on the **same canvas**.
4. DOT Engine animates **the answer** inside that canvas: objects appear, move,
   transform, interact, and show flow, in a meaningful causal order.
5. Use at most one short synchronized sentence/caption and a few minimal
   replay/pause/mute/return controls. Tap an object to inspect it if useful.
6. User can ask another question without opening a separate workspace.
7. Reduced-motion mode shows a readable sequence of still states. Failures
   remain clear and never silently retry billable provider calls.

**Never substitute** static geometric outlines with surrounding text,
decorative spinning dots, a sequence of infographic cards, or generic
particles moving between unrelated objects. Animation must teach.

## Generation architecture

Query -> AI semantic **animation plan** -> strict validation -> DOT Engine
object geometry and action compiler -> one animated, responsive canvas.

The AI is a planner, not an HTML/SVG/JS author. It outputs structured
object identity, geometry, events, timing, and educational captions.
DOT Engine owns rendering, interpolation, simulation constraints, budget,
camera/focus, accessibility, and safety. Never execute model-supplied code.

### Proposed typed, versioned wire contract (design, not currently accepted)

\`\`\`json
{
  "format": "dot-animated-answer",
  "version": 1,
  "question": "How does photosynthesis work?",
  "answer": "Plants use sunlight to turn water and carbon dioxide into sugars, releasing oxygen.",
  "viewport": { "width": 480, "height": 360 },
  "objects": [
    { "id": "sun", "kind": "sun", "geometry": "semantic-dot-shape" },
    { "id": "plant", "kind": "plant", "geometry": "semantic-dot-shape" },
    { "id": "water", "kind": "water", "geometry": "semantic-dot-shape" },
    { "id": "carbon-dioxide", "kind": "molecule", "geometry": "semantic-dot-shape" },
    { "id": "oxygen", "kind": "molecule", "geometry": "semantic-dot-shape" }
  ],
  "actions": [
    { "kind": "flow", "from": "sun", "to": "plant", "label": "Sunlight powers photosynthesis" },
    { "kind": "flow", "from": "water", "to": "plant", "label": "Water reaches the leaves" },
    { "kind": "flow", "from": "carbon-dioxide", "to": "plant", "label": "Carbon dioxide enters leaves" },
    { "kind": "release", "from": "plant", "to": "oxygen", "label": "Oxygen is released" }
  ]
}
\`\`\`

Illustrative ONLY. Actual implementation must use **bounded, validated
geometry and actions**, not arbitrary strings or these unvalidated object
kinds. The example must be refined to show chloroplast chemistry at an
appropriate educational level, not imply that water/CO2 magically transform
by particle movement.

### Motion primitives for V1

- reveal/morph: DOT dots arrange into a recognizable semantic object.
- flow: DOT particles travel along an explicit bounded path, anchored to
  named source/target objects.
- rotate/orbit: distinct objects move around a defined center.
- transform: particles change from one validated object state to another.
- pulse/highlight: local emphasis for otherwise static parts.
- appear/release: source and destination with directed movement.

Every action references existing object IDs, has validated start/end,
timing/duration, and an explicit meaning. Reject unknown kinds, cycles or
relationships that cannot be staged accurately. Bound duration, counts,
speed, viewBox, and generated content. Reuse AH/AJ geometry/density and the
existing DOT animation clock/morph tooling where possible.

## Avoid repeating the screenshots

The two observed screenshots showed:
- a large "Review the proposed learning steps" card interface;
- then ~188 DOT points forming a sun circle and leaf polygon.

Those confirmed model transport and structural validation, **not** good
visual teaching. The next success criterion is an animated process which a
student understands largely from watching it, with minimal text.

## Implementation milestones

1. **C8B contract + offline demo:** new versioned animation schema,
   validator, deterministic semantic objects/flows, bounded timeline
   compiler, frame tests; **no provider call**. A curated photosynthesis
   demo proves energy/water/carbon-dioxide and oxygen relationships.
2. **C8C single animated canvas:** replace C8A review-page generated flow,
   remove public mode picker for the generated journey, keep internal
   offline renderers for compatibility; add pause/replay, tap-to-inspect,
   reduced motion, one short caption. Return to aquarium on same page.
3. **C8D Gemini planner:** use the **animation** contract rather than AM
   visual-plan/infographic; provider remains local-only, one deliberate
   request, secret never in browser, strict server+client validation,
   no unsafe repair, billable failures classified; local QA with consent.
4. **C8E visual QA:** use multiple unrelated process topics, inspect action
   correctness and recognizability on desktop/mobile, compare against
   expected mechanisms, and reject/clarify impossible scenes rather than
   presenting unsupported physical explanations.

No automatic merge/deploy; existing PR #23 remains a draft until real
animated-answer requirements pass. Keep reusable DOT Engine separate from
DOT AI. Infographic/Studio modules may remain in the codebase for future
products but are not modes on this simple animated answer homepage.
