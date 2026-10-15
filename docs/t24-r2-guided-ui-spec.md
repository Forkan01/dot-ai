# T24-R2 — Guided Explanation Learner UI (RED Contract)

Status: **RED authoring/specification only**, October 15, 2026. R1 guide engine is GREEN (1,124/1,124 tests across 92 files). R2 adds a human-facing, explicit, local teaching mode without changing any existing persistence or AI behavior.

## Goal and sample behavior

The learner can start a guided explanation from the existing Infographic Demo. The example uses **the already authored DOT motion lesson**, not a fabricated CPU lesson or an automatic AI-generated explanation.

- Start with heading and scope note.
- Next, reveal the existing panel, motion note, Earth primitive reference and explanation connector.
- Finally, review the relationship.
- At every step, keep the same existing T17 DOT particle scene, sampled at the independent particle playback time.
- Focus IDs highlight already visible semantic nodes, and a readable title/narration explain the current step.

The **guided explanation clock** (R1, deterministic pure time mapping) is separate from the existing T17 particle animation clock. R2 uses explicit manual step navigation only; no auto-advance, timers, external requests or automatic teaching generation. R3 may add opt-in timed choreography later.

## New artifacts

1. `lib/infographicGuidedDemo.ts`: `createInfographicDemoGuide(layer, scene): InfographicGuideV1 | null`. Use one fixed deterministic template for the existing five named nodes and one named link (lesson-heading, lesson-panel, motion-note, earth-ref, scope-note, motion-explanation). Construct the three-step guide and validate with existing `validateInfographicGuideV1`. Return null for incompatible authored/imported content rather than silently inventing teaching steps. Existing node/link IDs must be valid and endpoints visible at each step. No mutation. No API.
2. `components/InfographicGuideControls.tsx`: pure, accessible presentation component taking `guide`, `stepIndex`, `onNavigate`, `onExit`, plus optional `disabled`. Props are driven by the parent and do not own separate playback/editor state.
3. `components/InfographicLivePreview.tsx`: add opt-in guide mode, derived guided frame, and a Start button. The guide controls are visible only when active.
4. `components/InfographicOverlay.tsx`: optional `focusNodeIds` to mark the focused semantic elements with readable data attributes + visible focus indication, without changing their reading order, semantic content, or pointer handling.
5. Narrow automated integration tests and follow-up browser validation.

## UI contract

- Starting guide is an explicit button with `aria-label="Start guided infographic explanation"`. It should be visible only when guide is available and no conflicting editor/AI/repair interaction is active. Initial render stays in normal infographic mode, matching the existing read-only demo and preserving the two canvases.
- Guide panel: `role="region"`, `aria-label="Guided infographic explanation"`. Display `Step N of M`, current title, narration as escaped text, and explicit four buttons `First guided step`, `Previous guided step`, `Next guided step`, `Last guided step`, plus `Exit guided explanation`. Use `type="button"`. First/Previous disabled on first step; Next/Last disabled on last; all navigation disabled if `disabled` is true, but Exit remains available.
- A semantic progress description must remain accessible without relying on color only. The active title/narration should be exposed via normal HTML; an appropriate live region may announce a manual step change, without stealing focus.
- Do not create new Canvas surfaces, URLs, generated markup or fetch calls.
- `onNavigate` is invoked only after an explicit button activation; no callbacks fired during render. Components must render deterministically and safely escape all author-supplied titles/narrations.
- Native keyboard operation of actual buttons (Tab, Enter, Space), visible focus rings, and usable mobile layout; no unsupported application-level global keyboard shortcuts in R2.
- Focus metadata only applies to currently visible semantic nodes, preserving author reading order. No extra DOT particle owners, forced particle transforms, connector geometry changes or unreviewed content.

## Live integration: state and safety

- Preserve existing opt-in Infographic Demo, initial Shape Morph preview, authoring UI, AI proposal/approval, repair review and T24-G JSON save/export.
- Active guide is a transient read-only **learner** view, never an editor history entry or saved file change.
- On start, stop any active **guide** navigation transition (there is no auto transition in R2), close/invalidate editor-only transient drafts and proposals safely; do **not** alter the T17 particle playhead.
- Guides must be derived from a committed compatible source layer and tied to that layer's revision. If source edits/imports/AI approvals/layout repair/undo/redo or another conflicting mode changes the layer or enables authoring, the guide must no longer be applicable. Switch out of guide mode or hide the old guide on render. Do not allow stale guidance to reappear if the source later becomes identical.
- When active, compose R1 `sampleInfographicGuidedStep` over the SAME sampled DOT scene and viewport used for particle painting and connector geometry. Only the visible semantic nodes/links are filtered. Both DOM overlay and relationship Canvas consume that projected guide presentation.
- Exit restores complete committed semantic presentation. Guide state does not change `history.layer`, DOT groups, timestamps, or saved project.
- Existing particle Play/Pause/Seek/Reset remain independent and usable. Starting/navigating/exiting a guide does not seek or reset DOT motion.
- Guard against showing mixed AI/repair proposals and guided content. Guide and editor should not simultaneously be active.
- No auto generation, provider, database, persistent guide schema, T16/T17/T18 serializer change, or silent approval.

## R2 RED acceptance

Add tests that initially fail against unimplemented panel/demo/live integration:
- focused panel: correct region/title/narration, progress text, five accessible buttons, boundary disabled state, explicit callbacks, no implicit mutations/network, deterministic HTML and text escaping;
- integrated: guide template validates, first/middle/final projected semantics via R1, current DOT sampled connector anchors, initial Start affordance without mounting guide by default, two canvases and legacy Shape Morph unchanged, no editor/repair/AI preview silently activated;
- add guide focus/overlay tests separately in GREEN when implementing visible semantic focus marks.

RED may include passing legacy-preservation assertions; do not mislabel the entire test file as failing if some assertions pass. Do not run or claim a full GREEN suite before implementing R2.

## R2 GREEN acceptance

- GREEN on all new focused tests (counts to be taken from actual runner output).
- Existing 1,124 baseline remains GREEN; lint, `npx tsc --noEmit`, and `npm run build` pass.
- `git status` clean after pull.
- Manual browser: desktop/mobile, guide reveal, First/Previous/Next/Last, Exit, narration, focus, independent T17 playhead, edit/AI/repair modes, project import/export, undo/redo, no runtime or hydration warnings.
- Vite native loader warning is nonblocking and separate from this feature.

Work only on `feature/t24-infographic-scene-spec`. Do not merge or change `main` or `development` without explicit approval.
