# DOT Alive C8D — local Gemini → semantic DOT animation

**Status:** implemented in draft feature branch, NOT yet locally test-verified,
NOT live Gemini-tested, NOT production-ready, NOT merged/deployed.

## What changed

The C8A experiment successfully called Gemini but generated static
review/presentation plans, which the user rejected. C8B/C8C/C8C2/C8C3
established the corrected experience: ask, see one living DOT animation,
near-black Signature Background, meaningful directed particles, product
morphs, one short caption, replay/pause. C8D connects that *same* animation
contract to a restricted Gemini generation route.

**C8D does not use the old AM visual-plan schema, infographic/presentation
screens, or review cards.** The model returns a single
dot-animated-answer V1 JSON plan: recognizable semantic objects, bounded DOT
path points, directed actions, timings, and short captions. DOT Engine then
validates and compiles the plan and displays it directly in the existing
DotAnimatedAnswerSession.

### New components

- lib/dotAliveGeminiAnimationSchema.ts — compact Gemini JSON guidance
  without nested numeric min/max or array-budget constraints that caused
  HTTP400 compatibility risks in the earlier schema.
- lib/dotAliveGeminiAnimation.ts — server-only fixed Google host, protected
  x-goog-api-key header, no retry, 45s timeout, bounded HTTP response, strict
  versioned DOT validation and actual DOT compiler check. No model code runs.
- lib/dotAliveAnimationHttp.ts — separate opt-in local-only GET/POST endpoint,
  2KB input budget, exact topic body, same-origin guard, one in-flight and
  60s process-local cooldown, redacted error codes, no storage.
- app/api/ai/alive/animate/route.ts — local-only dev Node handler, disabled
  in production even if the opt-in variables are configured.
- lib/dotAliveAnimationClient.ts — client-side non-generating readiness GET;
  one deliberate POST and independent plan/compile checks.
- components/DotAlivePreview.tsx — offline photosynthesis and C7 curated
  samples remain free/instant; unknown questions use Gemini **only** when
  the local animation opt-in returns enabled=true. No extra mode picker.
- components/DotAnimatedAnswerSession.tsx — unobtrusive
  "AI-generated · Unverified" label for model results, not a review page.
- lib/dotAnimatedAnswerObjectMotion.ts — pure object pose planner for
  whole-object translation and rotation (mechanical DOT processes).
- Existing dotAnimatedAnswerTypes/Compiler/Painter now allow bounded
  move/rotate actions as backward-compatible version-one primitives; the
  compiled path/trajectory bounds include all moved/rotated semantic DOTs.
  Motion is executed by our own renderer, never by model-supplied code.
- tests/dotAliveC8DAnimatedAi.test.ts — mocked local boundaries, strict
  plans, provider behavior, no retries, client validation and offline paths.
- tests/dotAliveC8DMechanicalMotion.test.ts — moving object/rotating wheel,
  viewport bounds, deterministic poses and lack of fake particle trails.

### Development security and cost limits

Set in the existing **private, gitignored** project-root .env.local:

    DOT_ALIVE_AI_LOCAL_ENABLED=true
    DOT_ALIVE_ANIMATION_AI_LOCAL_ENABLED=true
    GEMINI_API_KEY=your-private-key
    DOT_ALIVE_GEMINI_MODEL=gemini-3.5-flash-lite

The additional C8D flag is REQUIRED and default-off. Existing C8A key
settings alone do not permit animation generation. Never paste, commit,
screen-record or log the key. Only bind the dev server to loopback:

    npm run dev -- --hostname 127.0.0.1

GET /api/ai/alive/animate tests local configuration only. It is
non-generating and non-billable. Example:

    Invoke-RestMethod http://127.0.0.1:3000/api/ai/alive/animate

Expected: enabled=True and mode=dot-animated-answer after restarting
the dev server. enabled=False means one of the keys/flags isn't loaded.

An explicit unsupported-topic submit on the homepage makes **one**
potentially billable Gemini generateContent request. There are NO provider
retries and no automatic schema repair. HTTP 429 (process-local cooldown)
does not call Gemini. Network timeouts and upstream errors might still
consume quota; inspect usage before any manual retry.

**Do not submit a real Gemini prompt until offline checks pass and you have
decided to allow one billable trial.** The fact that the Gemini metadata
endpoint returned model-ready in C8A does not establish that the new
structured-output schema will succeed for arbitrary animation plans.

The server and client reject untrusted invalid plans and do not execute
provider-generated code or SVG. Scientific truth, physical correctness,
visual quality, object recognizability, and adequate explanation are NOT
guaranteed by structural validation. AI-generated animations are labeled
unverified. The current in-process cooldown is NOT production billing
protection; release will require durable multi-user admission, auth and
quotas, scientific verification and observability without secrets.

### Windows checks (no Gemini generation)

Stop the current dev server and run:

    git fetch origin
    git switch --track origin/feature/dot-alive-c8d-local-ai-animated-answers

    npx vitest run tests/dotAliveC8DAnimatedAi.test.ts tests/dotAliveC8DMechanicalMotion.test.ts tests/dotAliveC8LocalAiSearch.test.ts tests/dotAliveC8Diagnostics.test.ts tests/dotAnimatedAnswer.test.ts tests/dotAnimatedAnswerExpressive.test.ts tests/dotSignatureBackground.test.ts
    npx tsc --noEmit
    npm run lint
    npm run build
    npx vitest run

Vite's previous native-config warning is nonfatal. All tests mock Gemini;
they must not change Google AI Studio usage.

### Browser QA in two stages

**Stage A: offline/zero-cost**
- Without the new opt-in, photosynthesis remains the approved animation.
- Unsupported topics show an honest no-provider status, never static review.
- Aquarium fish and wordmark keep working.
- No model usage changes.
- After the opt-in, GET readiness is True; photosynthesis still uses only
  the local authored fixture.

**Stage B: one explicitly permitted billable generation (later)**
- Ask a novel, simple causal topic such as "How do bicycle brakes work?"
  (not the offline photosynthesis fixture).
- Browser should generate a semantic animated answer directly, showing
  visual objects and motion rather than cards.
- If it fails, record the exact redacted category
  (provider-400, response-incomplete, dot-plan-rejected, etc.). Do NOT
  automatically retry. Review usage and provider/schema feasibility.
- Review recognizability, scientific plausibility, mobile framing and
  pause/replay/reduced-motion. The result is not scientifically verified.

**Keep PR draft and unmerged until the user confirms local checks and
the first actual animation's visual quality.**
