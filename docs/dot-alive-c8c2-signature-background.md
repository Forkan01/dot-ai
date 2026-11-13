# DOT Alive C8C2 — DOT Signature Background V1

Status: **draft feature branch, not yet locally tested or visually approved**.

## Why

The C8C photosynthesis browser screenshots show noticeably better dotted
plant geometry and cause/effect particle flows, but a bright, box-like
rectangle remains around the center. Inspecting the C8C Canvas code found
that the painter filled the complete window with a background, then painted
two additional radial gradients (**soilHaze** and **solarAura**) only inside
a local 480x360 semantic stage rectangle. That confined painting area can
produce a clipped-looking patch regardless of how soft the gradients are.

## Fixed design decision

**DOT Signature Background** is a universal near-black, cinematic,
edge-to-edge background. Its category accents remain subtle and fixed:

- Biology: muted botanical green / teal with very soft warm Sun and root accents
- Space: deep indigo
- Electronics: muted electric cyan
- Chemistry: soft violet/blue
- Humanities: muted warm neutral
- Other/unknown: neutral dark blue-grey

No literal landscapes, starscape illustrations, UI cards, model-chosen colors,
generated CSS, imported images or arbitrary particles. The DOT objects and
their scientifically meaningful motion must stay substantially brighter
than any atmospheric background accent.

## Implementation

- New lib/dotSignatureBackground.ts: pure category resolver and fixed mood
  palette; safe responsive glow layout, full-screen Canvas base and glows.
- lib/dotAnimatedAnswerPainter.ts calls background rendering in *screen
  coordinates*, before translating/scaling to 480x360 DOT scene coordinates.
  Removed the entire stage-clipped soil/sun passes and the old scattered
  ambient twinkle dots. Reaction glow at named action destination remains.
- components/DotAnimatedAnswerSession.tsx selects topic mood once per
  mounted answer and passes it to painter; seamless near-black background
  is also the Canvas-failure fallback color.
- tests/dotSignatureBackground.test.ts: pure category selection, responsive
  sizes, finite low-opacity layers, mocked Canvas verification that every
  background fillRect is exactly the viewport (not the semantic stage), and
  network-free source guarantees.
- Existing C8C visual integration test updated to require the new painter.

No changes to Gemini transport, schema, authored scientific actions, DOT
particle identity, replay, pauses, responsive stage or reduced-motion mode.

## Windows verification — zero API cost

Stop the running development server, then:

    git fetch origin
    git switch --track origin/feature/dot-alive-c8c2-signature-background

    npx vitest run tests/dotSignatureBackground.test.ts tests/dotAnimatedAnswerVisualQuality.test.ts tests/dotAnimatedAnswer.test.ts
    npx tsc --noEmit
    npm run lint
    npm run build
    npx vitest run

These checks have **not yet** run on the user's computer. The Vite native
loader warning from earlier versions is nonblocking.

Then:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000 and submit "How does photosynthesis work?".
There should be NO Gemini generation call for this offline fixture.

### Visual acceptance

- Window backdrop is dark charcoal/near-black everywhere; no visible
  central rectangle, box, clipped halo, or hard scene boundary at any size.
- A subtle teal botanical mood is perceivable *only* near the DOT subject;
  it does not compete with the bright particle plant or flows.
- Warm sunlight and earth tint do not introduce an artificial stage box.
- Captions and controls are readable against the background.
- On 390px mobile and 1650px desktop, the canvas is genuinely full-bleed.
- The other topic mood presets are deterministic and future-ready, but they
  are NOT currently AI-generateable topic-specific animated lessons.
- No new network activity, artifacts, saves, or external imagery.

### Next — separate animation visual improvements

The screenshots also suggest that the small scene scale and molecule
transformations need additional work. Do not disguise this by putting an
illustration in the background. After background QA, prioritize:
(1) stronger causal material absorption/production, (2) richer DOT plant
depth and morphology, (3) motion fluidity based on an actual screen recording
rather than still screenshots. C8D Gemini animation planning stays deferred.
