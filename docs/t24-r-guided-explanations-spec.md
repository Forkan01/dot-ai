# T24-R — Guided Visual Explanations v1 (RED contract)

Status: **R1 GREEN locally verified; R2 learner UI next**, October 15, 2026. This is a new opt-in teaching controller, not a released learner UI, and not a change to existing serialized project formats.

## Goal

Turn a validated, editable DOT infographic into an ordered visual explanation. A learner sees a short teaching step, a precisely defined subset of semantic content, the relationships relevant to that step, and an optional visual focus. They can navigate First / Previous / Next / Last or follow a deterministic guide clock. DOT particle animation continues to come from the existing T17/T18 scene sampling; a guide NEVER moves or owns DOT particles.

Example: a CPU explanation may introduce the CPU, then reveal Fetch, Decode, and Execute, then show their relationships. The *concept-specific content must already be validated and authored*. T24-R does not generate CPU diagrams or claim they are accurate automatically.

## Existing source of truth and compatibility

- T24 infographic semantic layer (lib/infographicScene.ts): stable node and link IDs, strict text/role/geometry validation, deterministic node order.
- T24-C (lib/infographicPresentation.ts): projects semantic nodes and directed links into the *current* provided sampled DOT scene and viewport; referenced DOT objects follow that scene's pose.
- T17/T18: timeline/sequence and persistent project animation; their serialization and particle ownership remain unchanged.
- T24-F/Q: authored layer, independent AI proposal and repair review, history/Undo and exported files. Guide steps must not change these histories, previews or source layers.
- T24-O/P: visual audit and explicitly approved layout repair apply only to actual visible/committed data under their own existing contracts.

The first slice is **transient and local**. Keep the guide independent from the top-level 'dot-infographic' v1, T16/T17/T18 parsers and existing editors. A later, explicitly versioned persistence migration may be designed separately. No auto-generation, model call, HTML, external assets, provider settings or storage.

## V1 guide contract

Module target: lib/infographicGuidedExplanation.ts.

InfographicGuideV1:
- 'format': exactly 'dot-infographic-guide'
- 'version': exactly 1
- 'steps': ordered array containing 1–12 InfographicGuideStepV1 objects

Each step has these **seven required, exact keys**:
- 'id': unique, matches existing infographic safe ID syntax (letter followed by up to 63 letters, numbers, _ or -)
- 'title': nonempty, trimmed plain text, at most 120 UTF-16 code units
- 'narration': nonempty, trimmed plain text, at most 500 UTF-16 code units
- 'durationMs': integer in [100, 60_000]; sum over all steps <= 300_000 ms
- 'visibleNodeIds': nonempty ordered list of unique IDs of nodes in the authored T24 layer
- 'visibleLinkIds': unique IDs of links in the authored T24 layer; can be empty
- 'focusNodeIds': unique IDs that must also appear in the same step's visibleNodeIds; can be empty

A visible link is valid only if **both endpoints are visible in that same step**. Step ordering is authoritative, but filtered layer output preserves the authored node/link arrays' source order, not the order of ID references inside the step. Repeated nodes in successive steps implement a cumulative teaching reveal *by explicit authoring*, not hidden state.

Reject unknown root/step fields, unsupported formats/versions, missing required fields, invalid values, duplicate IDs, dangling nodes/links, partially visible link endpoints, excessive counts or durations. No code expressions, external URLs, control-character payloads, or dynamic model output execution. Validation must use the existing T24 layer+scene contract, return detached copies and fail atomically with RangeError; it must not mutate the guide, source layer, DOT scene, groups, or editor.

## Pure, deterministic sampling and navigation

Exports required:

1. validateInfographicGuideV1(input, layer, scene): InfographicGuideV1
   - Strict validation and copy of user-supplied guide against current validated T24 semantic layer and DOT scene.
2. sampleInfographicGuidedStep(guide, layer, scene, width, height, stepIndex): InfographicGuideFrame
   - Validates inputs, projects only the step's visible semantic nodes and links via existing buildInfographicPresentation; returns { stepIndex, stepCount, step, visibleLayer, presentation, focusNodeIds }. No particle mutations, storage or side effects.
3. sampleInfographicGuidedAtTime(guide, layer, scene, width, height, timeMs): InfographicGuideFrame
   - timeMs is an integer in [0, totalDurationMs]. Step intervals are [start,end) except the last step includes totalDurationMs. At exact boundaries the next step becomes active. The clock controls teaching-step selection ONLY; it never samples T17/T18 or changes the provided scene pose. Seek is deterministic; no timer or requestAnimationFrame in this module.
4. navigateInfographicGuide(guide, stepIndex, action): number
   - Actions: first, previous, next, last. No wraparound; clamp at endpoints. Reject invalid index, unknown action and malformed guide.

The returned 'step' and 'focusNodeIds' can drive future accessible narration, progress indicators and highlights. Focus is metadata only; no animation, layout or accessibility UI is claimed as implemented here.

## Test / acceptance plan

R0 (this commit): add this spec, a TypeScript-compatible, intentionally unimplemented placeholder module, and focused RED tests. Expected: the targeted suite fails **by design**. Existing modules are not modified. The current 1,104-test stable baseline belongs to the prior checkpoint; do not claim all tests GREEN on the RED branch.

R1 (next increment): implement pure validation, filtering, sampling and navigation until targeted tests turn GREEN; run full tests, lint, TypeScript and production build. Preserve original T24 layer/links, all scene/particle data, and older project formats. Add tests for invalid step/time/viewport and immutability.

R2 (later): opt-in guide controls in the existing infographic workspace, accessible semantic reading order and narration, preview/approval boundaries, keyboard access, and browser focus checks. No automatic scene edit.

R3 (later): optional step-to-step fades/highlight choreography, still composed with one sampled DOT pose and a reduced-motion path; then human-reviewed AI teaching-plan generation and learner interactions as separately specified contracts.

## Manual review once R2 is implemented

Verify a three-step lesson on mobile and desktop, node/link reveal, end-of-step boundary changes, First/Prev/Next/Last controls, independent DOT timeline sampling, accessibility, keyboard/focus, reduced motion, no stale repair/AI crossover, Undo/Redo state isolation and no unexpected network traffic.

## Safety and workflow

Work only on feature/t24-infographic-scene-spec; do not merge or alter development/main without explicit approval. RED test failures are intentional only for the new T24-R targeted contract. Never suppress tests or lint rules to claim success. No paid AI calls or secrets.

## R0 verification and R1 implementation (October 15, 2026)

**R0 RED observed on Windows:** after pulling \`887ccde\`, the focused T24-R suite ran **20 tests / 20 expected failures**. All failures were from the deliberately unimplemented \`red()\` functions. The Vite native config loader message was nonblocking.

**R1 source implementation:** \`lib/infographicGuidedExplanation.ts\` now implements the four pure exported functions. It checks exact guide/step schemas, lengths, strict IDs, unique ordered references, cumulative duration, visible link endpoints and focus constraints. It validates semantic source layer/scene against existing T24 contracts, filters visible nodes/links in source order, projects via the existing T24 presentation, resolves exact time boundaries, and navigates without wraparound. The guide does not sample, mutate or own DOT particle animation and makes no provider calls. No serialized format, editor behavior, \`main\` or \`development\` branch is changed.

**Still pending local tests:** Do not describe the new implementation as GREEN until the following commands are executed and inspected.

\`\`\`powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicGuidedExplanation.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
\`\`\`

Target if checks pass without new tests: **20/20 T24-R** and **1,124/1,124 full tests across 92 files**. These are expected counts, not a reported pass. If any test fails, repair this same branch and re-run checks before claiming completion. A browser teaching-step UI is **not** part of R1; schedule its design and tests in R2 only after engine verification.


## R1 GREEN locally verified — October 15, 2026

After pulling \`151c9bc\` to \`feature/t24-infographic-scene-spec\`, user terminal verification confirmed:
- T24-R focused guided engine tests **20/20 passed**.
- Full project suite **1,124/1,124 passed in 92 files**.
- ESLint, \`npx tsc --noEmit\` and Next.js 16.3.5 production build passed.
- \`git status\` reported the clean, up-to-date feature branch.
- Existing Vite config native-loader warning was nonblocking.

These checks verify the **pure guided engine**, not an interactive learner UI. Browser controls, focus styling and safe presentation-mode switching still belong to R2.
