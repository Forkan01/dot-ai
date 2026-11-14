# DOT Alive C8D1 — Semantic visual fidelity / recognizable mechanisms

**Status:** Draft feature branch, not merged, not deployed, no live Gemini
generation during implementation. Automated and browser QA remain pending.

## User-reported visual failure

The first Gemini-generated "How do bicycle brakes work?" was syntactically
valid yet not recognizable. Screenshots show a lever-like triangle, isolated
cable trail and red block, but NO visible wheel/rim. The caption says
friction between pad and rim slows the wheel, although no wheel is present.

The animation validator had enforced schema, finite geometry, timings and
DOT budget, NOT whether educationally essential parts existed or were
recognizable. More particles or new background art cannot solve this.

## C8D1 improvements

### Reusable deterministic DOT mechanical shapes

New library lib/dotAnimatedAnswerSemanticQuality.ts defines trusted,
provider-independent DOT primitives for a tire/rim with hub and 8 spokes,
brake lever with pivot, routed cable and friction brake pad. If Gemini
returns a named bicycle-brake part with an anchor but draws a tiny polygon,
DOT can substitute its recognizable template without running arbitrary
model-authored drawing code. A wheel's concentric paths are hollow, so the
renderer does not turn the rim into an opaque filled disk.

### Educational visual completeness gate

- Bicycle rim-brake questions REQUIRE separate identifiable wheel/rim,
  brake lever, cable and pad.
- There must be a rotating wheel, a brake pad moving toward the rim, an
  action for the lever and a cable-transmission action.
- A wheel off the stage or a pad far from the rim is rejected.
- Other topics receive a lightweight two-silhouette check, not a universal
  correctness guarantee.
- Quality applies in Gemini adapter, again at the local HTTP boundary,
  and independently in the browser.
- Rejected plans return the finite error code dot-visual-quality-rejected;
  NO automatic Gemini retry, no silent substitution, no auto-persist.

### Explicit offline comparison reference

New lib/dotBicycleBrakesOfflineDemo.ts presents an authored reference:
large spinning wheel with hub/spokes, brake lever, connected cable and
caliper, two brake pads moving inward, wheel slowing/stopping.

Aquarium Options -> Samples -> Bicycle rim brakes · Offline DOT reference.

This is intentionally a clearly labeled OFFLINE reference, not misrepresented
as Gemini-generated. It uses no tokens and can be reviewed repeatedly.

### Regression coverage

New tests/dotAliveC8D1SemanticVisualQuality.test.ts reproduces a
structurally valid but missing-wheel AI plan, verifies rejection, tests
canonical wheel construction and hollow rings, mechanical part motion,
semantic direction checks, provider-safe error codes and no retries.

## Windows local verification (all checks are zero Gemini generation calls)

Stop your local dev server, then:

    git fetch origin
    git switch --track origin/feature/dot-alive-c8d1-semantic-visual-quality

    npx vitest run tests/dotAliveC8D1SemanticVisualQuality.test.ts tests/dotAliveC8DAnimatedAi.test.ts tests/dotAliveC8DMechanicalMotion.test.ts tests/dotAnimatedAnswer.test.ts tests/dotAnimatedAnswerExpressive.test.ts tests/dotSignatureBackground.test.ts
    npx tsc --noEmit
    npm run lint
    npm run build
    npx vitest run

The Vite native-config warning seen before is nonblocking.

Start the local server:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000 and visit the new OFFLINE reference in Samples.

## Visual acceptance

- Circular hollow wheel with visible tire, rim, hub and spokes.
- Lever connected to caliper/pad region by physical-looking cable.
- Pads begin outside the rim, approach its sides and make visible contact.
- Wheel spins, then stops as pads make contact, with synced short narration.
- Small part labels are subordinate to the actual mechanical animation.
- DOT Signature Background remains seamless and near black.
- Mobile fits the meaningful complete scene; Pause/Replay remain functional.
- Photosynthesis offline demo still works. No real provider POST in this QA.

## Boundaries / next phase

- A reusable semantic object library and visual-completeness checks improve
  the brake case, but DO NOT guarantee good AI art for every arbitrary query.
- The live model may now yield a visible quality-rejection error instead of
  an incomprehensible canvas. This is intentional until fidelity improves.
  Such an attempt may still use Gemini quota; check usage before retrying.
- This illustrates CABLE-ACTUATED RIM brakes, not disc/hydraulic brakes.
- Independent factual/scientific verification is still needed.
- The actual visual-quality acceptance requires local browser QA; a
  technically passing test is not enough.

Keep C8D and C8D1 PRs draft and unmerged pending user review.
