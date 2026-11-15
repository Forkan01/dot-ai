# DOT G5.7 — Particle-style compact player for every main Mesh answer

Status: DRAFT stacked on G5.6 PR #41 (which itself follows G5.5
PR #40). Neither merged nor deployed. No Gemini request was made.

## Approved intent

Keep DOT Particles and DOT Mesh as **two separate generation engines**.
Use the **existing DOT particle answer player visual design** for
BOTH: all visual/animated mesh lessons should be the star of the
canvas. The original particle player remains unchanged.

This is a PRESENTATION-ONLY milestone. No changes to G4/G5.x indexed
geometry, kinematics, provider schemas, cost controls, safety gates,
review criteria, user prompt routing, or DOT particle rendering.

## Implementation

New reusable components in components/DotMeshCompactPlayer.tsx:
- DotMeshCompactHeader: the particle player's full-screen translucent
  gradient, small floating return button and understated right-side
  source label, with an optional tiny Generate/Options control.
- DotMeshCompactFooter: the particle player's title ABOVE a compact
  translucent narration panel. Same 760px maximum width, 2xl corners,
  border, background tint, text scale and safe-area bottom inset.
- DotMeshCompactPlayback: particle-like Play/Pause and Replay. When
  prefers-reduced-motion is enabled, retains accessible Previous/Next
  stills instead of playing motion.
- DotMeshCompactStages: small accessible step progress dots inline
  with Play/Replay; each has an actual click handler and descriptive
  aria-label. The old tall, numbered stage-chip row is removed from
  the default view.
- DotMeshCompactOptions: separate, scrollable advanced panel,
  outside the measured footer so it cannot waste animation-stage
  space while closed. Explicit one-call Gemini consent, model status,
  topic/demo selector, variation preview and technical mesh
  diagnostics remain available there as appropriate.

Both of the TWO main Mesh generation viewers use this shell:
1. components/DotMeshG51Session.tsx — G5.3 mechanical topics
   (gears, connected pulley, branching pipes), including offline
   and model-planned variants. Topic switching and the local
   variation preview move to Options; captions, stage navigation,
   Play/Replay and strict G5.x API gating are preserved.
2. components/DotMeshGeneralSession.tsx — curated biology/space/
   electronics/water cycle scenes AND unfamiliar Gemini-generated
   mesh scenes. The large, always-open API panel and the verbose
   3-line engineering diagnostics no longer dominate the footer.
   A small Generate button in the header opens separately-gated
   controls. For subjects with no accepted mesh scene the panel
   starts open by default so users can find the generate action;
   there is never a model call without affirmative per-call consent.

The mesh viewers still call renderDotHybridMeshScene with
mode="mesh". Every object stays indexed triangle geometry, not
particle art. The current question selection remains the user
choice from G5.6; particle mode continues to mount the original
DotAnimatedAnswerSession, completely unchanged.

The renderer's existing layoutDotMeshSafeStage uses the ACTUAL
DOM narration footer top to place the swept scene between the
small floating header and smaller footer. The large advanced
panel is a separate overlay and does not increase the measured
footer height. This means more available canvas area, never
forced stretching or a weakened geometry validator.

## Safety / billing

- Main page typing/submission, option-menu opening, timeline
  clicking and replay never call Gemini.
- G5.3 and general mesh endpoints keep exactly the same
  per-call approval checkbox, enabled probe, in-flight guard,
  no-auto-retry, and server-side validators.
- Technical notices and error messages remain visible inside
  the optional separate panel; it automatically reopens after
  a failed request. Successful model plans close Options.
- Generated scenes still visibly show an "AI-generated ·
  Unverified" badge-like header line and require human
  visual/scientific review.
- We do not enable production inference or change .env.local.

## Windows PowerShell local QA (zero API spend)

    git fetch origin
    git switch --track origin/feature/dot-engine-g57-compact-mesh-player
    npm run verify:mesh:g57

This runs:
1. G5.7 compact-player focused tests
2. TypeScript typecheck
3. ESLint
4. Combined particle+mesh regression suite (G1–G5.7 and original C8)
5. Next.js production build

All tests are local and DO NOT call Gemini. Browser review must
still be performed after they pass.

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000/.

### Browser visual QA

1. Keep DOT Mesh selected. Open "Lift with a pulley" and
   check the full-screen animation; compare the title/narration
   panel size with DOT Particles > Photosynthesis.
2. Confirm compact inline Pause/Replay plus 4 clickable stage
   dots. Changing a stage pauses at its intended animation point.
3. Open Options: you can still select gears, pulley, pipes,
   inspect technical data and, if locally configured, find
   explicit one-request Gemini consent. Close Options; the
   animation regains the clean layout.
4. Return Home. Test DOT Mesh > Photosynthesis, Earth orbit,
   electric circuit and water cycle. All have the same compact
   title+caption+controls shell, not a tall stage dashboard.
5. Test a previously generated general mesh scene (re-request
   ONLY with separate explicit consent if needed). The same
   compact shell is used when accepted.
6. Try an unfamiliar general topic with no scene: show the
   compact player footer AND visible generation options
   WITHOUT a hidden request or irrelevant fallback.
7. Compare DOT Particles > Photosynthesis: its ORIGINAL player
   remains visually and functionally unchanged.
8. Test a narrow/mobile screen, touch/keyboard stage dots,
   small 440px tall viewports, prefers-reduced-motion,
   clipped/overlapping labels and audio-free playback.
9. Confirm no unexpected API POST in DevTools Network when
   switching modes, opening/closing Options, changing stage
   or replaying.

### Rollback / acceptance

Keep G5.7 PR draft until all automated checks and browser
visual QA pass. Do not merge/deploy without approval. Returning
to G5.6 restores the former larger mesh panels if necessary.

This milestone does NOT improve the scientific fidelity of
the mesh examples. Refining shapes, moving joints and learning
content is the next separate project phase.
