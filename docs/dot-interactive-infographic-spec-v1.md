# DOT Interactive Infographic Specification v1

Status: **T24 design contract** (October 13, 2026). This is a proposed,
backward-compatible extension, not yet implemented or rendered. The first
increment targets safe, structured, editable scene semantics. Later T24+
increments add layout, typography, renderer, animation integration, AI planning,
interactive simulations and adaptive teaching.

## 1. Product goal

DOT should explain complex concepts as **accurate, editable, interactive visual
models**, not as flat AI-generated pictures. A topic becomes a semantic scene
with identifiable objects, explanatory text, meaningful relationships, and
step-by-step presentation. User review and correction are fundamental.

The long-term learning loop is:

1. Parse the intended concept and learner goal.
2. Construct a machine-readable explanation plan with semantic entities.
3. Lay out meaningful text, diagrams, data and relationships.
4. Render DOT primitives and accessible text as a coherent infographic.
5. Animate teaching steps on a deterministic timeline.
6. Let the learner interact; simulate only explicitly defined models.
7. Validate output and allow human editing, correction and provenance review.
8. Adapt the explanation to feedback without silently changing source truth.

**The T24 first slice does not implement all eight steps.** In particular,
no LLM calls, simulations, layout algorithm or runtime visual effects are
authorized by this specification alone.

## 2. Current system review (on development after T23 merge)

| Subsystem | Actual existing contract | T24 integration constraint |
| --- | --- | --- |
| Primitives | lib/dotEngine.ts: dot, circle, square, line, triangle; Dot has stable numeric ID and live/target positions | Do not rename shapes or change particle identity and matching |
| Semantic object | lib/visualObjects.ts: VisualObject has ID, shape, optional label, normalized center, positive scale, rotation in radians | Existing scene objects remain valid unchanged; text is NOT shoehorned into a ShapeType |
| Scene | lib/multiObjectScenes.ts: MultiObjectScene contains ordered VisualObject[]; each object owns exactly one SceneDotGroup | New infographic nodes must not require fake particle groups |
| Editor | lib/sceneEditor.ts: EditableScene combines scene, groups and monotonic ID counters; copy-on-write edits | Infographic node IDs have a separate namespace; legacy counters remain untouched |
| Renderer | lib/multiObjectRenderer.ts: Canvas2D renders individual dots in display order; validates ownership; no scene mutation | A later layered renderer will paint semantic content separately, with deterministic z-order and accessible representation |
| T16 save/load | lib/sceneSerialization.ts: strict dot-scene v1 schema, unknown keys rejected; viewport + particles + counters | Never add fields to v1 scene objects or change this parser's acceptance rules |
| T17 project | lib/sceneProjectSerialization.ts: strict dot-project v1 containing T16 scene + timeline | Preserve all supported scene/project fields and values when wrapped (JSON whitespace is not preserved) |
| T18 project | lib/sceneSequencePersistence.ts: dot-project v2 adds baseline + clips; reader also imports T16/T17 | Infographic wrapper must preserve existing timeline, baseline and sequence; do not discard v2 data |
| Motion | lib/sceneTimeline.ts: fixed object IDs and transform keyframes; lib/sceneSequence.ts: clips over timeline ranges; lib/dotTransition.ts: timed particle transitions | Initial infographic layer is static; later text/relationship animation requires explicit new tracks, not reinterpretation of existing ones |
| AI | lib/aiCommandAdapter.ts: dot-ai-plan v1 with strict JSON + T19 textual commands and explicit approval from lib/aiPlanApproval.ts | Do not add undocumented commands to T19 or allow the model to mutate an infographic without preview/approval |
| Research | T22/T23 evaluation and protocol use frozen semantic shape operations | Keep T22/T23 benchmarks and their semantics unchanged |

Legacy shape playback via types/scene.ts and lib/scenePlayer.ts remains
separate from the multi-object editor. SolarSystemCanvas.tsx is the active
editable particle-based preview; DotCanvas.tsx is a legacy shape demo.

## 3. Versioning and migration strategy

Introduce an **opt-in standalone wrapper** named
`{"format":"dot-infographic","version":1}`, instead of modifying
`dot-scene` v1 or `dot-project` v1/v2. Top-level fields:

- `format`: exact string `dot-infographic`.
- `version`: integer `1`.
- `baseProject`: an **unaltered** validated T16 scene, T17 project, or T18
  sequence project JSON object. T24 must use
  `deserializeSequenceProject(JSON.stringify(baseProject), width, height)`
  for source validation and restoration rather than duplicate validators.
- `infographic`: a separate semantic layer with `nodes` and `links`.

New loader and exporter are separate functions. Existing T16/T17/T18 loaders
must still reject unfamiliar top-level formats instead of silently ignoring
infographic data. The T24 loader should import all three existing base formats.

This is an additive format: **T24 does not automatically migrate or overwrite
previous saves.** Explicit export into `dot-infographic` is required.
No existing storage key or UI behavior is changed in this slice.

## 4. Semantic layer v1 (initial implementation target)

Define a discriminated union with stable string IDs. `nodes` order determines
overlay paint order; `links` follow nodes. Node IDs are separate from legacy
scene object IDs. References are validated against their own namespace.

### Node types

**Text node:**

```json
{
  "id": "lesson-title",
  "kind": "text",
  "text": "How does an electric circuit work?",
  "role": "heading",
  "box": { "x": 0.08, "y": 0.07, "width": 0.84, "height": 0.14 }
}
```

Roles: `heading`, `body`, `caption`. Text is plain Unicode and semantic,
not raw HTML or CSS. A later typography system maps roles to theme tokens.

**Panel node:**

```json
{
  "id": "step-one",
  "kind": "panel",
  "role": "step",
  "box": { "x": 0.08, "y": 0.27, "width": 0.38, "height": 0.55 }
}
```

Roles: `group`, `step`, `callout`. A panel is a visual container, not yet
an implicit parent of text or primitive objects. Explicit grouping is planned.

**Existing primitive reference:**

```json
{
  "id": "bulb-illustration",
  "kind": "primitive-ref",
  "role": "illustration",
  "objectId": "bulb-1"
}
```

Roles: `illustration`, `example`. The referenced ID must exist in
`baseProject.scene.scene.objects` (all supported T16/T17/T18 documents
share a nested saved scene). Referencing an object **does not** reallocate,
duplicate or change its particle group, dot IDs, position, or animation.

### Directed relationship links

```json
{
  "id": "explain-circuit",
  "from": "lesson-title",
  "to": "bulb-illustration",
  "relation": "explains"
}
```

Relations: `explains`, `flows-to`, `causes`, `compares-with`.
Both endpoints resolve to existing **infographic node IDs**, including
primitive-ref nodes. Directly linking to raw particle IDs is not allowed.
A self-link or duplicate link ID is invalid. Valid links record semantic
relationships only; geometry/routing is a future renderer step.

### Coordinate, identity and safety rules

- Position and dimensions use normalized 0..1 canvas coordinates, top-left
  origin. `x`, `y` must be finite and >=0; width/height finite and >0;
  each rectangle must fit inside 0..1, allowing small floating tolerance
  only if explicitly defined by tests. V1 does not auto-clip or reflow.
- IDs use `^[A-Za-z][A-Za-z0-9_-]{0,63}$`; unique within their kind's
  collection, and node IDs unique across all node kinds.
- Maximum 128 semantic nodes, 256 links, 2,048 UTF-16 code units per text,
  2,000,000 characters for a serialized wrapper. Reject unknown fields,
  unsupported node kinds, unbounded strings, duplicate IDs, dangling links
  and unknown legacy object references.
- The nested legacy document is independently validated with T18's importer.
  Do not mutate input or leak partially constructed scene state on failure.
- Do not store prompts, model output, JS commands, arbitrary styles, remote
  asset URLs or executable expressions in this schema v1.
- Text should eventually have keyboard-selection semantics and an accessible
  reading order independent of Canvas rendering; the node array is the v1
  deterministic reading order.

## 5. Example minimal portable document

```json
{
  "format": "dot-infographic",
  "version": 1,
  "baseProject": {
    "format": "dot-scene",
    "version": 1,
    "viewport": { "width": 800, "height": 600 },
    "scene": { "id": "empty", "name": "Explanation", "objects": [] },
    "groups": [],
    "nextObjectSerial": 1,
    "nextDotId": 0
  },
  "infographic": {
    "nodes": [
      {
        "id": "title",
        "kind": "text",
        "text": "Electric circuits",
        "role": "heading",
        "box": { "x": 0.08, "y": 0.08, "width": 0.84, "height": 0.12 }
      },
      {
        "id": "step1",
        "kind": "panel",
        "role": "step",
        "box": { "x": 0.08, "y": 0.25, "width": 0.84, "height": 0.55 }
      }
    ],
    "links": [{ "id": "link1", "from": "title", "to": "step1", "relation": "explains" }]
  }
}
```

## 6. Proposed implementation interfaces

T24-A introduces `lib/infographicScene.ts` with these exports:

- `DotInfographicLayerV1` and the discriminated node/link types.
- `serializeDotInfographicDocument(baseProjectJson, layer, width, height):
  string`: validates source using the existing T18 importer, then the
  semantic layer, returning deterministic canonical JSON.
- `deserializeDotInfographicDocument(json, width, height):
  LoadedDotInfographicDocument`: strict bounded parser, validates all
  inputs atomically, delegates restoring the legacy editor/timeline/sequence
  to existing T18 code, returns a deep independent layer.
- The returned loaded document includes `base` (T18
  `LoadedSequenceProject`), `layer` and `sourceFormat`
  (`"t16" | "t17" | "t18"`). T24 format has its own `format/version`.

Validation is **necessary but not sufficient** for visual correctness.
Future renderer, layout and interaction subphases must add dedicated tests.

## 7. T24 development plan

**T24-A — specification and RED contract (current):** review the existing
interfaces, commit this document, add a provider-free schema skeleton and
RED tests for v1 serialization, strict validation, references and migration.
No changes to existing modules, no runtime rendering.

**T24-B — GREEN schema and backwards compatibility:** implement the two
functions, independently validate nested legacy project, enforce all caps,
unknown-field rejection and atomic/no-mutation behavior. Prove T16/T17/T18
documents round-trip without changing underlying dot IDs or animations.

**T24-C — infographic presentation renderer:** add a read-only Canvas/DOM
layer that draws panels/text/relationships with accessible DOM text and
deterministic reading order. Keep existing particle painting unchanged.
Add visual-regression snapshots and narrow viewport tests.

**T24-D — editorial interactions:** select/reposition text, edit copy,
inspect relationships and preserve undo/redo/project ownership. Do not
auto-execute AI-proposed edits.

Subsequent phases will add diagram components, layout constraints,
typography themes, scene choreography, explainable interactions,
simulation state machines, AI infographic planning and visual validation.

## 8. Acceptance gates

- New tests fail in RED, then pass in GREEN.
- Existing 677-test / 54-file T23-verified baseline remains green.
- `npm run lint`, `npx tsc --noEmit`, `npm run build` pass.
- Old strict parsers still reject unknown v1 fields and remain unchanged.
- Same source project and v1 infographic layer yield identical canonical
  output; malformed documents never partially alter live scenes.
- No app changes, external requests, API charges, or merge without approval.
- Feature branch targets `development`, not `main`.


## 9. T24-A RED test checkpoint

The contract is recorded in `lib/infographicScene.ts` and two
test files: `tests/t24InfographicEnvelope.test.ts` and
`tests/t24InfographicValidation.test.ts`.

**RED verified locally on October 13, 2026:** 20 intentionally failing
tests and one passing test, across two files. The failures originated from
the two explicit RED placeholders. This confirmed the tests exercised
unimplemented behavior, not an unexpected regression.

**GREEN code now committed; local verification still required.**
The new code provides:
- Opt-in `dot-infographic` v1 envelope preserving nested T16/T17/T18
  projects without modifying any of their original parsers.
- Delegation to `deserializeSequenceProject` to validate and restore
  existing source scenes, timelines, baselines, and clips.
- Distinct semantic text, panel and primitive-ref nodes with stable IDs,
  normalized canvas boxes, strict roles, and valid legacy object references.
- Directed link validation, unique IDs, no dangling endpoints or self-links.
- Bounds for 128 nodes, 256 links, 2048 characters of text, and 2,000,000
  characters of saved data. Unknown fields and malformed geometry fail
  before a serialized document or restored model is returned.
- Deterministic serialization, independently copied overlay data, and
  no provider calls, paid APIs, automatic edits, or rendering changes.

Run locally on `feature/t24-infographic-scene-spec`:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicEnvelope.test.ts tests/t24InfographicValidation.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

**T24 schema GREEN was verified locally on October 13, 2026:** all
**21/21 new tests** and **698/698 tests across 56 files** passed;
ESLint, TypeScript, production build and Git status were clean.

No T24 work is merged into `development` or `main` until explicit approval.

## 10. T24-C — read-only visual explanation renderer (RED)

The semantic schema is now complete. Rendering is **additive** rather than a
replacement for the particle engine:

- `lib/infographicPresentation.ts` will project validated normalized text,
  panel and primitive-reference nodes onto a caller-supplied viewport.
- Each `primitive-ref` obtains its anchor from the **current**
  `MultiObjectScene` object position. When the T17/T18 engine samples a new
  animated pose, passing it into the projection will update the explanatory
  link endpoints. No particle IDs or dot groups are changed.
- `renderInfographicPresentation` will draw background panels and semantic
  connector lines on a **separate transparent Canvas2D overlay**. It never
  calls `clearRect`, paints DOT dots, reallocates particles, or changes source
  animation data. It must preserve Canvas fill/stroke/alpha values.
- `components/InfographicOverlay.tsx` will render semantic HTML text and
  accessible object descriptions and relationships. Its DOM reading order
  mirrors source node order, uses React escaping for plain-text content,
  and has no event handlers/AI approval/automatic editing.
- Source roles and geometry remain constrained to the existing v1 layer.
  The presentation helper defends against invalid in-memory data before any
  visual operations. Narrow viewport projections scale deterministically.
- Layering model for a future integrated preview:
  1. Existing `renderMultiObjectScene` draws DOT dots to its own canvas.
  2. The infographic overlay canvas draws relationships and panels.
  3. The accessible DOM overlay draws text and describes concept links.
  An animation frame can re-project from the current source scene pose.
- **Not part of this RED/GREEN slice:** mounting a new infographic mode into
  `SolarSystemCanvas`, mouse/keyboard editor tools, real text wrapping/theme
  authoring, physics simulations, inference, or paid model calls. Visual
  integration into a live workspace follows the tested rendering APIs.

**RED verified locally on October 13, 2026:** all **25 tests in 2 test
files failed intentionally**, each reaching an explicit T24-C RED placeholder.
No unexpected application exceptions were reported.

**GREEN committed and awaiting local verification.** The implementation adds
`validateDotInfographicLayerV1` in the schema module so that presentation
projection and serialization share the same strict validation rules.
`buildInfographicPresentation` revalidates the current T10 multi-object
scene, projects semantic boxes to viewport pixels and resolves named
primitive-ref anchors from the **current** scene transforms.
`renderInfographicPresentation` prevalidates pixel geometry and colors,
draws only panels and semantic connectors, leaves the DOT particle canvas
untouched, and restores Canvas state even if a draw throws.
`InfographicOverlay` outputs React-escaped accessible text, labeled panels
and DOT object descriptions, with the semantic relationship list following
all nodes in reading order. Rendering is read-only and offline.

Verify GREEN on `feature/t24-infographic-scene-spec`:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicPresentation.test.ts tests/t24InfographicOverlay.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

**Local verification (October 13, 2026):** 25/25 T24-C tests,
723/723 tests across 58 files and ESLint passed; Git was clean.
TypeScript found six errors in the same presentation validator: a point
predicate unintentionally narrowed the box type so its width/height were
no longer available. The production build was blocked by these same
errors. A one-line typing correction was committed in `2b50d43`; **the
repeated typecheck and build remain pending local confirmation**.

After pulling the fix, rerun:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx tsc --noEmit
npm run build
npx vitest run tests/t24InfographicPresentation.test.ts tests/t24InfographicOverlay.test.ts
git status
```

This adds reusable rendering and accessibility APIs, **not** a mounted
infographic mode in the live workspace. The existing T12 renderer, T17/T18
animation and T20/T21 AI approval flow are unchanged.

All implementation remains on `feature/t24-infographic-scene-spec`.
Do not merge into `development` or `main` before explicit approval.


## 11. T24-D — opt-in live workspace demonstration (RED)

**T24-C verified locally on October 13, 2026:** TypeScript, production build,
ESLint and Git checks are clean; the 25 focused T24-C tests and the full
723-test / 58-file suite passed. T24-C is reusable rendering infrastructure,
not yet a live application preview.

**T24-D design** introduces a separate read-only `Infographic Demo` mode.
The existing `Shape Morph` and `Sun & Earth` modes retain their behavior;
the initial preview remains `Shape Morph`.

1. **Source:** reuse existing T12 Sun/Earth scene with 100 DOT particles.
2. **Motion:** use a T17 Earth keyframe path (start → intermediate → start),
   sampled at bounded millisecond times. This is an illustrative movement
   demo, **not an orbital physics simulation**.
3. **Projection:** calculate each frame's infographic primitive reference
   and relationship anchors from the same T17 sampled scene.
4. **Drawing:** maintain a dedicated DOT particle canvas and a separate
   transparent relationship/panel canvas. The owner clears only its own
   overlay between frames, then uses the T24-C non-clearing drawing API.
5. **HTML:** layer the semantic `InfographicOverlay` with accessible
   text and links. The overlays must not intercept pointer interactions.
6. **Controls:** Play, Pause, Reset and timeline Seek. Stop and dispose of
   animation loops when switching out of the demo mode.
7. **Resize:** update both particle and infographic viewport projections
   together; prevent loss of particle IDs, object ownership or coherence.

T24-D RED contracts:
- `lib/infographicLiveDemo.ts`: deterministic scene/particle/presentation
  frame sampler backed by existing T12/T17 APIs.
- `components/InfographicLivePreview.tsx`: read-only, layered, opt-in
  workspace preview; the original modes are unaffected.
- `tests/t24InfographicLiveFrame.test.ts`: 12 RED frame tests.
- `tests/t24InfographicLiveWorkspace.test.ts`: 8 RED UI/integration tests.

RED verification:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicLiveFrame.test.ts tests/t24InfographicLiveWorkspace.test.ts
```

**RED was confirmed locally on October 13, 2026:** all 20 new tests
failed as expected; 12 sampled-frame tests reached the intentional
placeholder, while the 8 workspace tests found the missing third tab
or the empty preview placeholder. The Vite native-loader warning
was non-blocking.

**GREEN implemented and committed; local verification is pending.**
The new `createInfographicLiveFrame` reuses DOT's 100-particle Sun/Earth
preview, builds a strict 4000 ms T17 Earth transform timeline using
`setSceneKeyframe`, and seeks actual particle positions with
`seekSceneTimeline`. It projects T24 semantic connectors from the
same sampled scene without allocating extra particles or executing AI.
Every frame is independent and deterministic.

`InfographicLivePreview` mounts two independent canvases (original DOT
particle renderer and transparent panel/connector renderer), along with
the accessible `InfographicOverlay` semantic DOM text. It displays
Play/Pause, Reset, Seek, and the educational scope caveat. A
`requestAnimationFrame` loop is cancelled when paused or unmounted;
on resize, projection updates for both canvases. The existing
`DotWorkspace` preserves its original default Shape Morph mode and
existing Sun/Earth editing mode, and adds an optional third
`Infographic Demo` tab. Neither previous mode changes its renderer,
persistence format or AI approval workflow.

Verify on `feature/t24-infographic-scene-spec`:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicLiveFrame.test.ts tests/t24InfographicLiveWorkspace.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected **20/20 T24-D tests** and **743 tests across 60 files**,
subject to local verification. If typechecking, lint or build finds
errors, fix on this feature branch before proceeding. The
rendering demo is not an accurate astronomical or educational physics
simulation, and this does not make arbitrary user-created infographic
scenes editable yet.

This is a live demonstration, **not yet a complete editable infographic
workspace for arbitrary user projects**. Authoring/import, infographic save,
themes, advanced teaching steps, simulations and AI infographic planning
are later milestones.

Do not merge into `development` or `main` without explicit approval.


## 12. T24-D GREEN verification and browser hydration observation

**Windows verification confirmed October 13, 2026:**

- T24-D focused: **20/20 tests passed** across 2 files.
- Full suite: **743/743 tests passed** across 60 files.
- ESLint: passed.
- TypeScript: `npx tsc --noEmit` passed.
- Next.js 16.3.5 production build: passed, routes `/` and `/api/ai/plan`.
- Git: `feature/t24-infographic-scene-spec` up to date and clean.
- Development server: started successfully, `GET /` returned HTTP 200.
- The previous Vite `configLoader: 'native'` warning remains nonfatal.

**Browser diagnostic pending:** while loading `/` with `next dev`,
React reported a hydration-attribute mismatch on the **root `<html>`**:
the DOM carried `style="transition-property: none; margin-right: 0px"`
that did not match the React-rendered attributes. Inspection of
`app/layout.tsx` confirms the app does **not** render that inline
style, and `InfographicLivePreview` reads the browser viewport inside
a post-mount `useEffect`, not during its initial render. This makes
an extension or another pre-hydration DOM modifier a plausible cause,
but **the cause has not been established**.

Diagnosis before changing code:
1. Test `http://localhost:3000` in a clean/Incognito browser session
   with extensions disabled (some extensions may explicitly run in Incognito).
2. Reload and check DevTools and the server console for the same
   `<html>` style mismatch.
3. If it disappears in the clean browser, isolate the extension/profile
   behavior; do not change DOT's SSR markup to work around that local
   mutation.
4. If it persists without extensions, compare View Source versus the
   live root DOM and investigate any script modifying `document.documentElement`
   before hydration. Capture the full console trace.
5. Independently inspect the `Infographic Demo` mode: press Play,
   scrub and Reset, verify Earth dots and the explanation connector
   move together, then return to both legacy modes. Automated tests
   alone are not sufficient for visual validation.

Do **not** blanket-add `suppressHydrationWarning`: it masks an
unresolved mismatch and does not repair underlying DOM state.

T24 remains on its feature branch. No merge into `development` or
`main` without explicit approval.


## 13. T24-E — semantic infographic authoring (RED)

T24-D's **743/743 automated tests in 60 files**, ESLint, TypeScript and
production build are confirmed GREEN. A root HTML hydration attribute
warning was observed in the user's browser session; clean-profile browser
diagnosis and a visual inspection of the live demo remain open and should
not be misrepresented as completed.

**Architecture decision:** make the infographic semantic layer independently
editable before wiring it into the running demo. This avoids conflating
a user-authored infographic with the hard-coded T24-D teaching example.

### E1 — immutable semantic editor with bounded history

The new `lib/infographicEditor.ts` defines operations on the existing
`DotInfographicLayerV1` only:
- Add text, panel or primitive-reference nodes with caller-supplied stable IDs
- Modify plain text or normalized position/size of a text or panel node
- Select/clear selection without changing edit history
- Add or delete semantic links, and delete a node with incident links
- Validate the whole proposed layer using T24's strict schema rules and
  the **current** DOT scene object IDs before accepting an edit
- Undo and redo immutable semantic snapshots with a **32-entry** history cap
- No changes to source DOT objects, dot ownership, animation or base-project
  data; no model requests or automatic persistence

Action selection is deliberately not an editable step. A no-op mutation
should not create a history entry; an edit after Undo discards the Redo
branch. Invalid edits must leave the prior state unchanged.

### E2 — accessible authoring controls

The new `components/InfographicEditorPanel.tsx` defines an explicit
user-driven authoring surface:
- Add text or panel buttons; accessible node selection list
- Editable plain-text field and normalized geometry fields
- Explicit relationship source, target and type selection
- Remove/select/undo/redo actions with correct disabled states
- React text escaping, no implicit API calls or editing of DOT particles

This **first RED checkpoint does not yet mount the panel** into the
live workspace. After the pure editor and panel pass GREEN, the next
small integration slice can connect them to an editable infographic
viewport and its separate persistence actions.

### E3 — explicit portable save/export

Existing `serializeDotInfographicDocument` and
`deserializeDotInfographicDocument` provide the versioned
`dot-infographic` envelope, preserving nested T16/T17/T18 content.
T24-E must export the currently edited/undone semantic layer, and
import without discarding DOT particle IDs, T18 baselines or clips.
No older save format, storage key or editor should silently change.

**New RED tests:** `tests/t24InfographicEditor.test.ts` (17),
`tests/t24InfographicEditorUI.test.ts` (9), and
`tests/t24InfographicEditorPersistence.test.ts` (4): **30 new tests**.

Run RED locally:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicEditor.test.ts tests/t24InfographicEditorUI.test.ts tests/t24InfographicEditorPersistence.test.ts
```

**RED verified locally October 13, 2026:** **30/30 intentionally failing**
tests in 3 files: 17 editor-state, 9 accessible authoring-panel, and 4
edited-document preservation tests. The 21 state/persistence failures
reached the deliberate editor placeholder; the 9 panel failures
identified its empty markup. Vite's native-config warning is nonfatal.

**GREEN implementation committed; local verification pending:**
- `lib/infographicEditor.ts` now uses the same strict T24 layer validator
  as persistence and presentation. It exposes immutable add, edit, remove,
  select and link operations, no-op suppression, atomic rejection of bad
  data, and 32-entry undo/redo histories.
- `components/InfographicEditorPanel.tsx` now renders explicit accessible
  add/select/edit/delete controls, validated text/box updates, a DOT
  primitive-reference selector, relationship creation/removal, and
  disabled-state-aware Undo/Redo.
- Existing `dot-infographic` v1 serializer/importer are reused for
  the portable edited state. Neither strict legacy loaders, particle
  ownership, T17/T18 animation, model gateway nor the live demo changed.
- This phase provides the editing APIs and the **standalone panel**;
  mounting that panel into a live user-editable viewport and connecting
  save/export controls is the following integration increment.

Verify the 30 new tests and existing suite on the feature branch:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicEditor.test.ts tests/t24InfographicEditorUI.test.ts tests/t24InfographicEditorPersistence.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected after GREEN: **773 tests across 63 files**, subject to local
verification. If the tests, TypeScript or build expose issues, correct
them on this feature branch before further integration.

All code remains on `feature/t24-infographic-scene-spec`; never merge to
`development` or `main` without explicit approval.


## 14. T24-E local GREEN checkpoint and disabled-attribute test correction

**Local verification October 13, 2026, before targeted correction:**
29/30 T24-E tests passed; **772/773 tests** passed in the full
63-file suite. The immutable editing tests (17) and persistence
tests (4) all passed; the other 8 editor UI tests passed. ESLint,
TypeScript, Next.js production build and Git working-tree checks
all passed.

**Single remaining issue:** the Undo/Redo UI test used the regex
`/aria-label="Undo infographic edit"[^>]*disabled/`, which also
matched the CSS utility class `disabled:opacity-40` on enabled
buttons. It did not establish that the actual HTML boolean
`disabled` attribute existed. The component's logic correctly
uses `disabled={history.past.length === 0}` and
`disabled={history.future.length === 0}`.

**Test-only correction committed:** extract the opening button tag by
its accessible label, then test for the HTML boolean attribute using
an attribute-boundary-aware pattern. The new predicate was sanity
checked separately with representative enabled and disabled button
markup; it correctly distinguishes the two. No application rendering,
editing logic, DOT particles or persistence behavior changed.

**A full local GREEN re-run is still required:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicEditorUI.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected: **773/773 tests across 63 files**, subject to
verification. The next step after GREEN is mounting the validated
editor panel into an opt-in live infographic authoring mode.

No changes have been merged into `development` or `main`.



## 15. T24-E final GREEN and T24-F live authoring integration (RED)

**T24-E final GREEN, verified locally October 13, 2026:**
- 9/9 targeted authoring-panel tests passed after the HTML-attribute fix.
- Full suite: **773/773 tests, 63/63 test files passed**.
- ESLint, `npx tsc --noEmit`, Next.js production build all passed.
- Git branch `feature/t24-infographic-scene-spec` was clean and current.
- A nonfatal Vite native-loader warning remains. Browser-only hydration
  warning and live visual inspection were previously open; do not silently
  classify them as resolved.

**T24-F objective:** mount the verified T24-E editor into the opt-in
Infographic Demo and project user-authored changes over the same T17
animated scene. This remains a **demo-specific, browser-session-local
authoring surface**; it does not yet replace the actual general-purpose
DOT scene editor.

### F1 — Detachable demo seed and authored live frames

New `lib/infographicAuthoringDemo.ts` contract:
- `createEditableInfographicDemoLayer()`: return an independent, strict
  semantic copy of the T24-D teaching overlay, with no shared mutation.
- `createAuthoredInfographicFrame(t,w,h,layer)`: sample the existing
  T17 Sun/Earth scene/100 particles without changing that scene and overlay
  an explicitly passed semantic layer (validated against current DOT IDs).
- On text/panel edits, the projected text and geometry must change.
- On link edits, the connector endpoints must follow the SAME sampled
  Earth location as the underlying DOT particle group.
- Undo/redo, removal, resize and stale-reference rejection must work
  without mutating any original source frame or legacy document.
- A frame generated from the default semantic seed must equal the previous
  T24-D frame at the same time/viewport.

### F2 — Opt-in editing controls next to the live preview

New `components/InfographicAuthoringWorkspace.tsx` contract:
- Accessible labeled authoring region with the existing validated
  `InfographicEditorPanel`, its selection and history controls.
- Real pointer interaction only in the panel; DOT particles, transparent
  connectors and explanatory text remain non-interactive layers.
- Compact-screen panel scroll support, readable controls and no extra canvas.

The live `InfographicLivePreview` should add an explicit
**Edit infographic** / **Close editor** toggle. The editor is closed
on initial render to preserve T24-D default behavior. When opened,
the existing `applyInfographicEdit`, `undoInfographicEdit` and
`redoInfographicEdit` should update local history. The visible
text/panels/connectors must be projected from that history's layer, not
the old hard-coded default. Keep Play/Pause/Reset/Seek and canvas
lifecycles unchanged; leave `DotWorkspace`'s original two preview modes
untouched. No AI provider calls.

**Intentional boundary:** This integration does not yet persist the
editor state across route changes, tab reloads, or switching preview
modes. Browser file import/export and persistence controls can be added
only in a later, separately verified slice. Warn before losing user edits
in a subsequent UX pass. It is not yet direct dragging/shape authoring.

**24 new RED tests across two files:**
- `tests/t24InfographicAuthoringFrame.test.ts`: 14 tests for seeded
  scenes, semantic changes, animation-aware relationships, 100 stable
  DOT IDs, undo/redo, mobile layout, invalid references and offline safety.
- `tests/t24InfographicAuthoringWorkspace.test.ts`: 10 tests for
  toggle visibility, legacy preview default, editor accessibility,
  controls, independent pointer/scroll behavior and safe rendering.

RED checkpoint:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicAuthoringFrame.test.ts tests/t24InfographicAuthoringWorkspace.test.ts
```

**RED confirmed locally on October 13, 2026:** 21 expected failures
and 3 passing tests across two files. All 14 frame tests hit the
intentional editable-seed placeholder; seven UI tests correctly found
the not-yet-mounted editor and missing toggle. The other three UI
tests passed because the legacy workspace and canvas invariants were
already maintained.

**GREEN committed; local verification pending.**

- The existing T24-D lesson remains the single canonical source;
  `createInfographicDemoLayer` strictly validates and deep-detaches a
  fresh semantic seed. No duplicated default lesson content.
- `createAuthoredInfographicFrame` delegates DOT's sampled
  animation and 100 particle identities to T24-D, then projects the
  user-authored semantic layer against that same sampled scene.
- `InfographicAuthoringWorkspace` contains the verified T24-E editor
  controls, isolated in a scrollable, independently interactive panel.
- `InfographicLivePreview` adds an initially closed **Edit infographic**
  toggle and local immutable editing history. Add/remove/edit, undo and
  redo immediately change the semantic overlay, while the DOT
  particle scene, separate canvases and Play/Pause/Seek remain intact.
- The old Shape Morph and Sun/Earth modes and legacy saved project
  formats are unchanged. No model or network calls and no persistent
  browser file/Cloud storage were introduced. Edits remain local to
  the live demo mount.

Local GREEN verification:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicAuthoringFrame.test.ts tests/t24InfographicAuthoringWorkspace.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected **24/24 T24-F tests** and **797/797 total tests across
65 files** if no further regression is found. Both outcomes require
actual local verification; do not mark GREEN until that run passes.

Also launch `npm run dev` and inspect the Infographic Demo manually.
Open the editor, change a heading using the text field, add a
panel, adjust geometry, create a link, undo/redo, and seek/play.
Confirm the explanation updates while Earth particles remain animated.
Changes are not saved when the preview unmounts, so avoid using the
demo for important work yet.

All changes remain on `feature/t24-infographic-scene-spec`. No merge
into `development` or `main` without explicit approval.



## 16. T24-F GREEN and T24-G portable demo JSON (RED)

**T24-F verified locally October 13, 2026:** its 24 targeted tests
passed. The full suite passed **797/797 tests across 65 files**;
ESLint, TypeScript, production build and Git status were clean.
The development server started and returned HTTP 200 for /.

**Important separate issue:** a root HTML hydration-attribute warning
still appeared. Its report referred to unexpected inline
`style="transition-property: none; margin-right: 0px"` on the
`<html>` element. The cause has not been established; verify in a clean,
extensions-disabled browser session before treating it as a product
defect or attempting suppression. Passing unit tests do not prove that
the infographic's animations and editing experience were visually
inspected.

**T24-G scope:** explicit download and upload of the editable
Infographic Demo as a standalone `dot-infographic` v1 JSON document,
built from the real **T17** Sun/Earth source project and its three
Earth keyframes. Semantic content is the edited T24-F layer; underlying
T16 particle groups, monotonic counters and T17 timeline are preserved.

The fixed demonstrator cannot safely replace its source scene with an
arbitrary imported project, because the live preview would still sample
its original Sun/Earth particles. Accordingly:

- `exportInfographicDemoJson(layer,w,h)` should construct a canonical
  T17 source project from the SAME T24-D preview/timeline inputs,
  then use `serializeDotInfographicDocument` to write the separate
  infographic envelope without changing earlier saved formats.
- `importInfographicDemoJson(json,w,h)` should use the existing strict
  infographic deserializer, validate that its nested T17 source matches
  this specific demo (scene, particle data, counters and timeline),
  and return only a detached compatible semantic layer.
- **Do not silently ignore or replace foreign imported scene/animation
  data.** Reject foreign T16/T17/T18 or differently keyed DOT sources
  as incompatible with this demo. General-purpose project loading
  remains a later milestone with its own full scene-mount lifecycle.
- Support document files originating at a different viewport by
  comparing against the canonical demo saved at the file's source
  viewport, not by blindly assuming all imports came from 800×600.
- Import must be atomic; a rejected file cannot overwrite the local
  editor's unsaved changes. No automatic storage, network, AI requests,
  or cloud synchronization.
- `InfographicFileControls` should expose a clear Export JSON button,
  a labeled JSON file chooser, a status region and user-visible errors.
  Use browser download/upload APIs only in direct user interactions,
  with an upload size cap and no server-side or provider calls. Any
  object URL created for a download must be revoked.
- The controls belong only to the opt-in Infographic Demo, not to
  legacy Shape Morph or Sun/Earth screens. Keep the two DOT/connector
  canvases and playback unchanged.

**T24-G RED files:**
- `lib/infographicPortableDemo.ts`: strict export/import function
  contracts with deliberate RED placeholders.
- `components/InfographicFileControls.tsx`: accessible explicit
  browser file control contract with a deliberate empty component.
- `tests/t24InfographicPortableDemo.test.ts`: 12 tests for exact
  full T17/particle data, edited layer, cross-viewport import, strict
  foreign-project rejection and offline semantics.
- `tests/t24InfographicFileControls.test.ts`: 7 tests for
  download/upload buttons, status, opt-in preview, existing canvas
  isolation and network-free markup.

**RED checkpoint — 19 new tests:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicPortableDemo.test.ts tests/t24InfographicFileControls.test.ts
```

**RED confirmed locally October 13, 2026:** **17 intentionally failing**
and 2 passing tests across the 19-test, two-file T24-G checkpoint.
All 12 portable-document tests failed because the export function was
still an explicit RED placeholder. Five of seven UI tests found the
expected missing file controls; the other two legacy-mode/offline
markup invariants passed.

**GREEN implemented and committed; local tests/typecheck/build
remain to be verified:**

1. `createInfographicDemoProject(width,height)` is now the SINGLE shared
   constructor for the existing DOT 100-particle source and its T17
   timeline (Earth keyframes at 0, 2000 and 4000 ms), used by both the
   live preview and the portable file exporter.
2. `exportInfographicDemoJson` exports that complete T17 project in the
   separate strict `dot-infographic` v1 envelope alongside the current
   user-authored layer. No scrubbed pose is substituted for the source.
3. `importInfographicDemoJson` strictly deserializes the whole document,
   verifies an actual T17 source, and compares its nested raw source
   against the canonical project at the SAVED viewport. Foreign scenes,
   tracks, counters or particles are rejected rather than silently
   discarded. Compatible saved files may be reopened at a different
   viewport. The semantic layer is returned as a detached copy.
4. `InfographicFileControls` provides an explicit local JSON download,
   a JSON chooser with a size cap, visible export/import status and error
   reporting, and browser-only APIs limited to user interactions.
   Download object URLs are revoked.
5. `InfographicLivePreview` mounts these controls alongside Edit
   infographic and the existing timeline. Successful import validates
   completely before replacing the editor state and resets the playhead
   to 0; invalid imports leave current edits unchanged. No background
   storage, network requests, AI calls or cloud synchronization were
   added. Existing preview modes and renderers remain untouched.

Run local GREEN checks:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicPortableDemo.test.ts tests/t24InfographicFileControls.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected if no regression: **19/19 T24-G tests**, **816/816 tests
in 67 files**, clean lint/typecheck/build and Git status. This
expectation is NOT a verified local outcome yet. Fix any reported issue
on the feature branch first.

Manual UI smoke test after checks: start `npm run dev`, open
Infographic Demo → Edit infographic, change explanation text, select
Export JSON, switch to another mode or reload, then Import JSON and
check that the text returns. Play/scrub to verify particles and the
explanatory connector remain synchronized. Try an incompatible file to
verify a visible error without losing edits. The persistent JSON file,
not local/browser storage, is the current continuity mechanism.

The root HTML hydration mismatch reported earlier remains an
independent browser diagnostic; it has not been resolved or suppressed.

Do not merge into `development` or `main` without explicit approval.



## 17. T24-G GREEN verification and T24-H direct manipulation (RED)

**T24-G fully verified on October 13, 2026:**
- 19/19 focused tests passed across two test files.
- **816/816 full-suite tests passed across 67 files**.
- ESLint, TypeScript, optimized production build, and Git working tree passed.
- Development server ran and served `GET /` with HTTP 200.
- A persistent React hydration-attribute warning on the root `<html>`
  still needs extension-disabled browser reproduction and proper diagnosis;
  neither hide it nor assume its cause. This warning is distinct from
  the GREEN automated test result.
- `npx run dev` and `nmp run dev` failed only due to command spelling;
  `npm run dev` launched successfully.

### T24-H — Direct manipulation of infographic geometry

**Scope:** make editable semantic text boxes and panels move and resize
directly using mouse, touch or pen pointer events, while retaining the
existing numeric editing controls and all T24-G file persistence.

**Architecture and invariants:**

1. Introduce an independent, pure `infographicDirectManipulation`
   geometry/gesture layer. It maps CSS-scaled viewport pointer
   coordinates into infographic pixel coordinates, snapshots original
   normalized box position/size and clamps move/resize to [0,1].
2. Only text and panel nodes with normalized boxes may be moved or
   resized. A `primitive-ref` is anchored to a moving DOT object and
   must NOT be dragged or resized by the infographic editor.
3. A live pointer move provides a **temporary preview** of box geometry
   and its related semantic connector without changing T24-E history.
   A completed pointer gesture commits at most ONE immutable `set-box`
   edit, using existing whole-layer validation and undo/redo.
   A cancelled gesture discards the preview; stale edits must not
   overwrite newer semantic updates.
4. The editable handle surface is a distinct DOM layer in the
   Infographic Demo, only while the editor is open. Provide visually
   apparent Move and Resize handles, accessible names, pointer-capture
   lifecycle, cancellation, and touch support (`touch-action: none`).
   Do not insert a third canvas or steal pointer events from the
   side panel, toolbar or playback buttons.
5. Transform/persistence integrity: semantic edits update normalized
   node boxes and relationship anchor projections only. T17
   motion, Sun/Earth objects, particle count (100), object ownership
   and existing stable particle IDs remain unchanged.
6. Normalized boxes exported with T24-G JSON must reload with the same
   geometry; no automatic provider, storage or network side effects.
7. Default Shape Morph / Sun & Earth preview modes, the initial
   read-only Infographic Demo, existing REST gateway and legacy
   persistence formats remain exactly as before.
8. Keyboard-accessible numeric controls remain the robust fallback;
   pointer handles should not be the sole way to manipulate content.
   More advanced handles, snapping, multi-selection and draggable
   DOT primitive transforms belong to later milestones.

**T24-H RED contracts:**

- `lib/infographicDirectManipulation.ts`: browser coordinate projection,
  begin, preview and commit a semantic pointer gesture (four deliberate
  RED placeholders); 16 tests.
- `components/InfographicDirectHandles.tsx`: isolated opt-in handle
  surface with selection and temporary preview/commit callbacks
  (deliberate empty RED component); 10 tests.
- `tests/t24InfographicDirectManipulation.test.ts` validates geometry,
  edges, resize minima, invalid targets, atomic commit, undo/redo,
  stale gestures, persistence, DOT IDs and offline safety.
- `tests/t24InfographicDirectHandles.test.ts` checks opt-in visibility,
  accessible handles for text/panels, forbidden primitive dragging,
  projected pixel coordinates, independent layers, and retained
  playback/save controls.

**RED verification (26 new tests):**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicDirectManipulation.test.ts tests/t24InfographicDirectHandles.test.ts
```

**RED confirmed locally October 13, 2026:** **19 intentionally failing**
and **7 passing** tests across the 26-test, two-file checkpoint.
The pure pointer geometry functions threw deliberate RED placeholders
in 15 tests; four UI tests found the intentionally empty direct-handle
overlay. Seven previous mode/canvas/offline/validation invariants
already passed.

**GREEN implementation committed; local checks still pending:**

- `lib/infographicDirectManipulation.ts` implements CSS-scaled
  coordinate mapping, finite/positive validation, normalized box
  movement with viewport clamping, southeast resize with a small
  positive minimum, and a gesture snapshot. Object-linked
  `primitive-ref` nodes cannot be dragged. A completed gesture
  commits through exactly one existing validated T24-E `set-box`
  action, rejecting stale boxes without overwriting newer edits.
- `components/InfographicDirectHandles.tsx` renders labeled Move and
  Resize handles for text/panel nodes only, with pointer capture for
  mouse/touch/pen, explicit cancellation, touch-safe pointer gestures,
  and selectable visual boundaries. It creates **zero canvases**.
- `InfographicLivePreview` includes the handle surface **only when
  the authoring panel is open**. During a gesture, it temporarily
  projects the draft into both HTML text/selection and the existing
  connector/panel presentation. The saved history remains unchanged
  until pointer release; an aborted gesture discards the draft.
- Successful drag/resize becomes one Undo entry and is serialized
  by the unchanged T24-G JSON exporter. Sun/Earth DOT objects and
  the existing 100 particles, T17 animation, AI gateway, and older
  preview modes stay outside the editing operation.

Run on the feature branch:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicDirectManipulation.test.ts tests/t24InfographicDirectHandles.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected if GREEN checks succeed: **26/26 targeted** and
**842/842 tests across 69 files**; this remains a prediction
until verified by the user's local run.

After automated checks, run `npm run dev` and verify:
open Infographic Demo → Edit infographic; drag the Move handle
and southeast resize grip of an explanation and panel; verify the
related connector follows during the gesture. Confirm one Undo
reverts the drag, Redo reapplies it and Export/Import JSON
preserves the normalized geometry. Try a mouse or touch pointer,
and make sure the original two preview modes are unchanged.
A clean browser check for the unrelated root hydration attribute
warning remains open.

All changes remain on `feature/t24-infographic-scene-spec`.
Never merge into `development` or `main` without explicit approval.



## 18. T24-H final GREEN and T24-I semantic layout / typography (RED)

**T24-H GREEN confirmed October 13, 2026:**
- 26/26 focused tests passed across two direct-manipulation files.
- Full suite **842/842 passed across 69 files**.
- ESLint, TypeScript and optimized Next.js production build passed.
- Working tree clean, local preview GET / returned HTTP 200.
- The recurring root HTML hydration attribute mismatch with
  an unexpected inline style persists; investigate separately with
  an extension-free browser profile and a real UI manual test.
  Passing tests do NOT yet establish hands-on mouse/touch UX quality.

**T24-I goal:** move toward readable, reusable visual explanations
after the initial editor, pointer, animations, and portable persistence
are in place. Make *two deliberate semantic layout commands* plus
a role-sensitive responsive typography scale.

### I1 — Reusable, deterministic semantic layout commands

New `lib/infographicLayout.ts` contracts:
- `layoutInfographicLayer(layer, scene, preset, width, height)` with two
  explicit presets: `explainer` and `vertical-steps`.
- Strictly validate the original overlay against live DOT object IDs.
  Return a deep-detached copy with normalized text/panel boxes positioned
  by semantic role and stable source order. Preserve node/link IDs,
  text content, roles, relationship direction, and primitive refs.
  Do not move DOT objects or modify particle groups/T17 keyframes.
- Keep all resulting boxes inside [0,1] and avoid overlapping the
  default lesson's text boxes. On desktop, the explainer's reading
  column should leave visual room for the animated Earth (x≈0.72).
  On mobile portrait, vertical steps should provide a readable broad
  text column rather than keeping desktop pixel positions.
- `applyInfographicLayout(history, preset, scene, width, height)` makes
  exactly one validated, undoable transaction for a layout action,
  not one history item per box. A no-op repeat creates no history.
  Preserve selection, respect bounded undo, clear redo after a
  new branch edit, and reject invalid/unsupported inputs atomically.
- Existing T24-G exported `dot-infographic` v1 remains unchanged:
  *computed layout is stored through the existing node.box data*,
  not by introducing unversioned schema fields.
- Layouts are user-initiated transformations, never automatic
  rewrites when playback/viewport changes. User drag changes
  remain authoritative until the next explicit layout action.

### I2 — Semantic typography without persistence changes

New `lib/infographicTypography.ts` contract:
- Pure role-first type scale: `heading` > `body` > `caption`.
- Ensure legible sizes on compact mobile screens and moderate sizes
  on desktop, positive line-height, readable heading weight.
- Deterministic given role and viewport, no browser globals,
  external font downloads, API calls, or HTML injection.
- Integration should replace hard-coded sizes inside the DOM
  infographic overlay. Typography is presentational only;
  no schema changes or new data fields in the saved v1 envelope.
- Actual text overflow and accessibility require visual smoke tests
  at narrow and wide viewports after GREEN.

### I3 — User-controlled layout selection

New `components/InfographicLayoutControls.tsx` contract:
- Accessible `Infographic layout presets` region offering explicit
  `Apply explainer layout` and `Apply vertical steps layout` actions.
- Keep it available only when the infographic editor is open.
  Original preview read-only default, two existing DOT modes,
  two canvases, Play/Pause/Seek, JSON file import/export and
  primitive-reference motion remain unchanged.
- Make clear that layout is an undoable action, not a live
  AI interpretation or destructive reset of DOT objects.

### RED checkpoint

New T24-I contracts intentionally throw or render null.
**29 new tests across three files:**
- `tests/t24InfographicLayout.test.ts` — 15
- `tests/t24InfographicTypography.test.ts` — 7
- `tests/t24InfographicLayoutControls.test.ts` — 7

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicLayout.test.ts tests/t24InfographicTypography.test.ts tests/t24InfographicLayoutControls.test.ts
```

**RED verified locally October 13, 2026:** 26 expected
failures and 3 passing tests in the 29-test, three-file checkpoint.
All 15 semantic layout tests, all 7 typography tests, and 4 layout
control tests failed on deliberately unimplemented contracts.
Three existing preview, canvas and offline invariants already passed.

**GREEN implementation committed; local verification is pending:**
- `lib/infographicLayout.ts` validates and deep-copies semantic
  content and applies deterministic role-sensitive arrangements
  for `explainer` (narrow reading column) and `vertical-steps`
  (broad stacked reading column). Presets preserve original node
  order, identities, content, links and object-reference nodes.
  The source DOT objects and T17 particle animation are not edited.
- The established immutable T24-E editor now supports a single
  restricted `apply-layout` edit action that replaces **only**
  editable text/panel boxes after validating the complete layer.
  It suppresses unchanged layouts and uses one bounded Undo step
  for the entire new arrangement. Applying after Undo clears Redo.
- `lib/infographicTypography.ts` provides a deterministic viewport-
  aware text scale: heading > body > caption, minimum mobile sizes,
  capped desktop sizes, weighted headings and positive line heights.
  `InfographicOverlay` now applies this scale to the HTML text
  instead of the old fixed CSS clamp strings.
- `InfographicLayoutControls` provides explicit Explainer and
  Vertical steps buttons. The authoring sidebar mounts these
  actions only in the opt-in infographic editor. No new canvas,
  automatic reflow on resize or persistence version was added;
  the established T24-G JSON format stores final normalized boxes.

Run local GREEN verification:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicLayout.test.ts tests/t24InfographicTypography.test.ts tests/t24InfographicLayoutControls.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected if no regression: **29/29 targeted tests** and
**871/871 tests across 72 files**, plus clean lint, typecheck,
build and git status. These are still unverified predictions;
fix any reported issues on this feature branch before proceeding.

Visual smoke test after GREEN:
open Infographic Demo → Edit infographic → apply each layout,
drag one element again, Undo/Redo once, and save/load JSON.
Confirm the connector tracks Earth and text stays readable
at 320×240 and a desktop-sized viewport.

No merge or modifications to `development` or `main` without
explicit user approval.


### T24-I GREEN local checkpoint — TypeScript test correction

**October 13, 2026 user verification:**
- T24-I targeted: **29/29 tests passed** across 3 files.
- Full suite: **871/871 tests passed** across 72 files.
- ESLint passed, local Git working tree clean, development server
  responded HTTP 200 for the root page.
- The first `npx tsc --noEmit` and `npm run build` did **not**
  pass. Both were blocked by the same TS2367 diagnostic in
  `tests/t24InfographicLayout.test.ts`, line 63:
  a `node.kind === "primitive-ref"` check after `boxNodes` had
  already narrowed `node.kind` to `"text" | "panel"`.
- Test-only fix committed: remove the redundant, unreachable
  conditional inside the normalized box assertion loop. No
  production logic, test coverage or user-facing behavior changed.
- The production build and typecheck are **pending local rerun**,
  not verified complete.

Rerun:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx tsc --noEmit
npm run build
git status
```

The root HTML hydration warning is still open. Its presence does
not explain the TS2367 compiler error. Check it separately in a
browser session with all extensions disabled before attributing
it to the application.



## 19. T24-I final GREEN and T24-J reusable semantic diagrams (RED)

**T24-I final GREEN verified locally October 13, 2026:**
- 29/29 targeted tests passed across three new files.
- Full suite **871/871 tests passed across 72 files**.
- ESLint passed, the corrected `npx tsc --noEmit` completed with
  no errors, the optimized Next.js production build completed, and
  `git status` showed a clean, up-to-date feature branch.
- The TS2367 issue in a test file was corrected without modifying
  production code. Layout presets and typography are now an
  automated GREEN milestone.
- Hands-on browser visual validation remains pending, as does
  investigation of the recurring root-HTML hydration-style warning.
  Passing tests do not demonstrate excellent visual quality.

### T24-J — Reusable semantic diagram recipes

**Goal:** Move from individual text/panel editing toward composable,
student-friendly flow and comparison diagrams, then ultimately
toward AI-planned *structured*, editable visual explanations.
This is a safe additive slice, not yet an AI generator or a new
persistence version.

**J1 — Pure diagram recipe compilation**

New `lib/infographicDiagramRecipes.ts` contract:
- Recipe discriminated union:
  - `process-flow`: title and an ordered sequence of steps
  - `comparison`: title, left concept, right concept
- Compiler `compileInfographicDiagram(layer, spec, scene, width, height)`
  validates content, live DOT object refs, bounded input and geometry.
  It deep-copies and appends a deterministic diagram using ONLY the
  existing `text` / `panel` / `link` node shapes and v1 relations:
  `flows-to` for ordered steps and `compares-with` for comparison.
- Process steps use individually editable body text, step panels and
  directed links. Comparisons produce individually editable concepts,
  group panels and a semantic comparison link.
- Allocate deterministic collision-free node/link IDs on each insert;
  never overwrite or mutate the existing explanation, relationships,
  primitive refs, DOT objects or their particles.
- Keep generated normalized boxes within the viewport; comparison
  should arrange horizontally for landscape and vertically for mobile.
  Even at small viewports, geometry must be valid. Real text-fitting
  and layout collision detection need separate visual evaluation.
- Reject empty/invalid text, unsupported recipe kinds, unsafe or
  oversized recipes and v1 node/link capacity overflow atomically.
  Do not fetch resources or send model requests.
- Return a valid v1 `DotInfographicLayerV1` with no recipe metadata
  embedded in the persisted JSON.

**J2 — One undoable insert transaction**

New `insertInfographicDiagram(history, spec, scene, width, height)`:
- Compile against the latest validated scene and history.
- Commit all new nodes and links as ONE immutable T24-E undo item;
  no partial insertion or orphaned links.
- Existing selection remains valid; the new action clears Redo.
  Undo/Redo should remove/restore the entire generated diagram.
- The user can subsequently edit texts, relationships and boxes
  with existing T24-E/H controls and round-trip through T24-G JSON
  without any schema migration.
- T16/T17/T18 source data, 100 demo particle identities and T17
  keyframe motion must remain unchanged.

**J3 — Explicit authoring UI**

New `components/InfographicDiagramControls.tsx` contract:
- Accessible labelled form with a diagram-kind chooser,
  a title field, process steps, left/right comparison concepts,
  and a clear **Insert diagram** action.
- Only mount in the opt-in Infographic Demo authoring sidebar.
  No default preview changes, new canvas, AI calls, provider costs
  or implicit import/export.
- The existing animation, direct manipulation, layout presets,
  saving, undo/redo and read-only initial state all remain intact.

**T24-J RED checkpoint: 25 new tests across two files**
- `tests/t24InfographicDiagramRecipes.test.ts` — 17
- `tests/t24InfographicDiagramControls.test.ts` — 8

The two new compiler functions deliberately throw RED exceptions;
the new UI component deliberately renders null.

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicDiagramRecipes.test.ts tests/t24InfographicDiagramControls.test.ts
```

**RED verified locally October 13, 2026:** 22 expected
failures and 3 passing baseline tests across 25 tests / 2 files.
All 17 compiler/insert tests hit the deliberate RED stubs. Five
UI tests found the empty authoring controls. The existing
read-only preview, two canvas surfaces, and offline baseline
already passed their three UI tests.

**GREEN implemented and committed; user-side checks pending:**

- `lib/infographicDiagramRecipes.ts` validates bounded recipes,
  checks all existing visual-object references, compiles the two
  deterministic process-flow and comparison recipes as ordinary
  validated v1 nodes/links, and allocates a collision-free ID
  namespace for each insertion. Invalid inputs or v1 capacity
  overflow cause an atomic rejection.
- The established `applyInfographicEdit` now accepts an
  `insert-diagram` payload. It validates the combined new nodes
  and links in **one history snapshot** before committing, so
  Undo/Redo removes or restores a complete generated diagram.
- Process-flow steps become separately editable body text +
  step panels with directed `flows-to` links; comparisons become
  two editable concepts with group panels and `compares-with`
  relation. All output is representable by the existing
  `dot-infographic` v1 document, with no migration.
- `InfographicDiagramControls` offers accessible kind, title,
  multiline steps, and left/right inputs with a deliberate Insert
  action. Both sets of inputs are available when their kind is
  selected. Invalid submissions show a local status error, never
  a provider request.
- `InfographicAuthoringWorkspace` mounts controls only when
  opened in `InfographicLivePreview`. The parent synchronously
  validates insertion before setting React state so errors can
  be displayed in the form. Existing particles, T17 motion,
  drag/edit/Undo/Redo, layout presets, and JSON import/export
  are left intact.

Local GREEN verification:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicDiagramRecipes.test.ts tests/t24InfographicDiagramControls.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected **25/25 targeted** and **896/896 tests across
74 files**, pending local confirmation. Do not classify GREEN
until tests, typechecking and production build pass. If any
error occurs, correct it only on the feature branch.

**Projected after GREEN: 896 tests across 74 files**, not yet
verified. After that, manually inspect layout, text readability,
input focus, Undo/Redo and JSON persistence at narrow and desktop
widths. Investigate the independent root HTML hydration warning.

Work exclusively on `feature/t24-infographic-scene-spec`.
Do not modify or merge `development` / `main` without approval.



### T24-J GREEN local check — TypeScript test narrowing correction

**October 13, 2026 user verification:**
- Targeted T24-J: **25/25 tests passed** across two files.
- Full suite: **896/896 tests passed** across 74 files.
- ESLint passed; feature branch was clean after pulling.
- TypeScript and production build were blocked by **seven TS2339**
  diagnostics in `tests/t24InfographicDiagramRecipes.test.ts`:
  filtered nodes used a generic `InfographicNodeV1` union type,
  which also includes `primitive-ref` nodes without boxes.
- Test-only fix: declare explicit `InfographicTextNodeV1`
  type predicates on the three body-text filters used by
  comparison/flow geometry assertions.
- No changes to production diagram compiler, animation,
  persistence format, runtime behaviour, or test expectations.
- **Local TypeScript/build rerun pending**; do not mark full
  T24-J GREEN until verified.

```powershell
git pull origin feature/t24-infographic-scene-spec
npx tsc --noEmit
npm run build
git status
```

The separate non-blocking Vite native-config warning remains.



## 20. T24-J final GREEN and T24-K accessible presentation themes (RED)

**T24-J GREEN confirmed locally October 13, 2026:**
- Focused process-flow/comparison tests: **25/25 passed** across 2 files.
- Entire suite: **896/896 passed** across 74 files.
- ESLint, repaired TypeScript no-emit check, optimized production
  build and clean/up-to-date Git feature branch passed.
- The TS2339 diagnostic was a test-only discriminated-union
  type-narrowing issue; it was fixed without changing production code.
- Manual diagram UI, pointer interaction and visual evaluation remain
  separately necessary before claiming end-to-end browser quality.
- A root-HTML hydration style mismatch observed on older builds
  remains a separate unresolved diagnostic; reproduce with browser
  extensions disabled before identifying the cause.

### T24-K — Named semantic infographic themes

**Purpose:** introduce a reusable visual token system after editable
layouts/diagram recipes, while retaining the original single DOT
scene, accessible semantic overlay and particle/connector separation.

The first milestone includes three theme choices:
- **Midnight**: original dark demonstration appearance,
  including black surface, `#26344A` panel fill,
  `#9DB4D7` link stroke, and 0.8 Canvas2D overlay opacity
- **Paper**: light, high-readability teaching surface
- **High contrast**: stronger foreground, structure and connector
  colors with accessible text/color distinctions

#### K1 — Pure, validated theme tokens and contrast

New `lib/infographicThemes.ts`:
- Strict union IDs `midnight | paper | high-contrast`.
- `resolveInfographicTheme(id)` returns independent deterministic
  tokens for surface, heading/body/caption/object labels, panel fill,
  connector stroke, and overlay opacity.
- All colors are *opaque six-digit HEX*, explicitly bounded
  against arbitrary CSS injection. Reject unknown IDs and unsafe
  colors; never copy unchecked strings into HTML or Canvas2D style.
- `infographicContrastRatio(foreground, background)` applies
  standard WCAG relative luminance for RGB colors.
- All semantic text and DOT reference labels should meet
  at least **4.5:1** relative to the selected background.
  Text atop theme panels must also pass **4.5:1**. Important
  visible relationships should have at least **3:1** contrast
  relative to the background. Contrast ratios are only a
  baseline, not proof of a usable infographic.
- `infographicThemeRenderStyle(tokens)` maps directly to the
  existing `InfographicRenderStyle` with only its existing
  `panelFill`, `linkStroke`, and `opacity` keys.
- Keep theme computation offline and deterministic.

#### K2 — Isolated live renderer styling

After RED verification, connect the selected theme to:
- Infographic Demo surface/background and read-only semantic
  HTML heading, body, caption and DOT-reference labels
- The **existing** relationship Canvas2D renderer's overlay
  panel and connector colors only
- Consistent contrast while the same DOT particles/scene/groups,
  animation and keyframes remain unchanged

Do not add a third canvas, touch particle colors/ownership,
or mutate projected normalized boxes. A changed theme should
produce visible color differences but leave semantic text,
links, scene graphs and temporal behavior byte-for-byte equal.

#### K3 — Accessible explicit theme chooser

New `components/InfographicThemeControls.tsx`:
- Accessible `Infographic appearance themes` section with
  three named buttons and accurate `aria-pressed`.
- Mounted **only when the Infographic Demo editor is open**;
  the initial demo stays read-only with Midnight applied.
- Theme is a local presentation setting, not an Undoable
  scene operation: it changes no node/link data.
- Because `dot-infographic` v1 strictly permits only the
  pre-existing fields, theme selection is **session-only**
  in T24-K. Exported JSON continues to preserve editable
  content but does not persist theme choice. Do not imply
  otherwise. A versioned document setting/migration is a
  separate future milestone.
- Keep Shape Morph, Sun & Earth, diagram templates,
  layouts, drag handles, Undo/Redo and JSON export/import
  unchanged.

### T24-K RED checkpoint

RED stubs intentionally throw or render null:

- `lib/infographicThemes.ts` — three pure placeholder APIs
- `components/InfographicThemeControls.tsx` — empty selector
- `tests/t24InfographicThemes.test.ts` — **15 tests**
- `tests/t24InfographicThemeControls.test.ts` — **9 tests**

**Total: 24 new tests across 2 files.**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicThemes.test.ts tests/t24InfographicThemeControls.test.ts
```

**RED verified locally October 13, 2026:** **20 intentionally
failing, 4 passing** tests across two files. Fourteen token/
contrast tests reached intentional RED placeholders and six selector/
default-preview tests found the intentionally unimplemented UI.
Existing safety/compatibility checks accounted for the four passes.

**GREEN implemented and committed; local verification is pending:**
- `lib/infographicThemes.ts` defines deterministic, detached
  Midnight / Paper / High contrast tokens with strict six-digit
  HEX validation, WCAG relative-luminance contrast computation,
  text-on-surface and text-on-panel checks at 4.5:1, connector
  contrast at 3:1, and a safe mapper to the existing Canvas2D
  `InfographicRenderStyle` keys. Midnight preserves the previous
  black surface, panel fill `#26344A`, connector stroke
  `#9DB4D7` and alpha `0.8`.
- `InfographicThemeControls` renders three explicit accessible
  theme buttons with accurate `aria-pressed`, accessible names
  and a clear warning that the selection is session-only and
  not saved in JSON.
- `InfographicOverlay` accepts optional validated named theme
  colors for heading/body/caption and primitive-ref labels.
  No semantic data fields, node or link shapes, or DOT object
  ownership are changed.
- `InfographicLivePreview` retains the default Midnight theme,
  paints its surface/background via selected token, and routes
  panel/link colors only into the **existing** relationship
  canvas. The particle canvas continues using its original
  Sun/Earth colors. A change of theme rerenders presentation,
  not DOT geometry or timeline animation.
- `InfographicAuthoringWorkspace` mounts the selector **only**
  within the opt-in editing sidebar. Shape Morph and Sun/Earth
  preview modes remain isolated; the T24-G v1 JSON remains
  exactly as before (theme not persisted). No network or AI
  requests were introduced.

Run GREEN verification locally:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicThemes.test.ts tests/t24InfographicThemeControls.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected **24/24 new tests** and **920/920 tests across
76 files**, plus clean lint/typecheck/production build. These
are projections and **not** locally confirmed until the user
runs the above commands. Correct any diagnostic on the
feature branch before marking full GREEN.

Manual checks still required: open Infographic Demo → Edit infographic;
switch Midnight → Paper → High contrast; verify the readable
semantic text, caption, object label, connector and filled
panel contrast. Scrub/play the animation without resetting any
semantic edits, then export/import JSON to confirm content
survives while a reloaded session defaults to Midnight.

The recurring root HTML hydration warning remains a separate
diagnostic and should be reproduced without browser extensions.

A later manual browser check should compare the three modes
at wide and narrow viewports for legibility, selected appearance,
correct scene/connector geometry, and original playback.
Investigate the independent hydration warning without hiding it.

Commit only on `feature/t24-infographic-scene-spec`.
Never merge/update `development` or `main` without approval.



## 21. T24-K final GREEN and T24-L AI infographic planning (RED)

### T24-K completed automated verification

**October 14, 2026:**
- New theme focused tests: **24/24** passed across 2 files.
- Full suite: **920/920** tests passed across 76 files.
- ESLint and `npx tsc --noEmit` completed without errors.
- The Next.js 16.3.5 production build completed successfully.
- Working tree was clean on the permitted feature branch, and
  `npm run dev` served `GET /` with HTTP 200.
- The Vite native-config warning is non-blocking.
- Manual visual validation (especially readability, theme
  switching, browser pointer editing) is not yet reported done.
  The earlier root `<html>` hydration mismatch is still an open
  browser investigation, not proved fixed by the server log.

### T24-L — AI-to-semantic-infographic proposal and explicit approval

**Goal:** build a secure, provider-independent first slice that
turns **untrusted AI-proposed JSON** into a meaningful, editable
infographic proposal using the existing T24-J compiler. It must
never execute arbitrary model output, mutate DOT particles or
silently commit a change.

**Important scope:** T24-L v1 does **not** call the external AI
provider. Its UI permits pasting model-generated JSON for
review. The existing T20/T21 AI service currently produces
`dot-ai-plan` **DOT text commands**, not infographic diagram
proposals. A separate future gateway/API-contract update is
required to generate the infographic-plan schema end to end;
do not imply that the provider integration is already wired.

#### L1 — Static instructions, minimal semantic context

New `lib/infographicAiPlanning.ts` contracts:
- `buildInfographicAiRequest(userPrompt, layer, scene)` returns
  the same provider-neutral `DotAiRequest` shape as T20:
  static system instructions and a separately serialized
  user-context message. No prompt text may become instructions.
- Allowlist the current scene's **object IDs** and bounded
  infographic semantic metadata. Do not send particle groups,
  animation buffers, credentials, local file paths, API keys or
  other unneeded project internals.
- Reject invalid/blank/overlong prompts or oversized contexts.
  The model is instructed to produce ONLY the defined
  `dot-infographic-ai-plan` version 1 envelope; no execution,
  automatic approval, code, network access or new DOT owners.

#### L2 — Strict untrusted response parsing

- `parseInfographicAiPlan(json)` accepts exactly one
  versioned object with keys `format`, `version`, `summary`,
  and `diagram`:
  `{"format":"dot-infographic-ai-plan","version":1,
    "summary":"...","diagram":{"kind":"process-flow",...}}`.
- The diagram uses precisely the already-validated
  `process-flow` or `comparison` recipe shapes of T24-J.
  Reject extra keys at any nesting level, missing fields,
  code scripts, autoApply flags, unknown actions, malformed
  JSON, Markdown wrappers and oversized text.
- Retain a detached, immutable-by-convention plan; never
  execute a string or trust an output merely because it
  came from a model.

#### L3 — Read-only preview and approval gate

- `previewInfographicAiPlan(plan, history, scene, width, height)`
  recompiles through T24-J into a separately validated layer,
  returns the explicit node/link IDs being added, and snapshots
  the original semantic layer. It must not change history,
  selection, animation, existing scene or JSON.
- `approveInfographicAiPreview(preview, history, scene,
  width, height)` requires a separate, explicit call. It
  rejects stale history and forged/tampered preview content,
  then reuses `insertInfographicDiagram` for **one** bounded,
  undoable and redoable transaction.
- Existing T24-G export/import saves the approved result in
  the unchanged v1 infographic envelope. Proposal metadata
  never leaks into v1 JSON.

#### L4 — Explicit offline review interface

New `components/InfographicAiReviewPanel.tsx` contract:
- Clearly labeled AI-plan JSON textarea and **Preview**
  action for a *pasted* structured proposal.
- Before approval, show summary, diagram title, and
  proposed node/link counts. Separate **Approve** and
  **Discard** buttons stay disabled with no pending preview.
- Status/error text must be escaped and accessible. Explain
  the workflow is offline and approval is required: no
  paid API call occurs in this milestone.
- Only mount in the opt-in Infographic Demo authoring panel;
  the default read-only Infographic Demo and legacy preview
  modes remain unchanged.
- Do not add canvases or alter T17 dot groups, keyframes,
  object IDs, color themes or the original AI command flow.

### RED verification — 27 tests across two files

New functions and component intentionally **throw / return null**.
This is a strict RED checkpoint, not a failed build.

- `tests/t24InfographicAiPlanning.test.ts` — 17 tests
- `tests/t24InfographicAiReviewPanel.test.ts` — 10 tests

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicAiPlanning.test.ts tests/t24InfographicAiReviewPanel.test.ts
```

**RED verified locally October 14, 2026:** **21 expected
failures and 6 passing tests** across the 27 new tests in two
files. Thirteen adapter tests reached the deliberate unimplemented
functions; eight UI tests found the null review panel. The six
previous invalid-input and read-only/offline safety checks passed.

**GREEN implementation committed — local verification pending:**
- `lib/infographicAiPlanning.ts` builds a static, separate system
  instruction and a bounded allowlisted user/semantic context.
  Neither particles, timeline buffers, credentials nor local
  secrets are included. No provider or network request occurs.
- `parseInfographicAiPlan` accepts only the strict version 1
  `dot-infographic-ai-plan` envelope and the established
  T24-J `process-flow` / `comparison` recipes. It rejects
  additional fields, executable scripts, auto-approval flags,
  malformed JSON, invalid plain text and oversized content.
  Recipe limits are checked through the existing diagram
  compiler, not an untrusted arbitrary command interpreter.
- `previewInfographicAiPlan` compiles a detached validated
  infographic with explicit added node/link IDs and snapshots
  the source layer. It never mutates T24-E history.
- `approveInfographicAiPreview` checks the source snapshot
  against the current layer, recomputes the entire preview,
  rejects a forged or altered proposal, and commits all newly
  generated semantic nodes/links through exactly ONE existing
  T24-J undoable insertion.
- `InfographicAiReviewPanel` provides an accessible offline
  JSON textarea, explicit Preview, Approve and Discard buttons,
  review of the summary/title/new node and link counts, escaped
  status messages, and disabled approval buttons before a
  valid preview. Input changes discard the previous preview.
- `InfographicLivePreview` mounts this panel only inside the
  opt-in authoring sidebar. The live preview projects the
  proposed semantic layer and relationship canvas while
  pending, but editor history, Undo/Redo and exported JSON
  retain *only* committed content. Approving updates history;
  discarding, editing, importing or closing the editor
  removes the pending preview. Existing DOT particles and
  animated references are left unchanged.
- The provider integration is **not** wired in this milestone.
  It is an offline, safe *paste → preview → approve/discard*
  pipeline. Producing model-authored plans through the
  existing T20/T21 gateway will need another explicitly
  scoped milestone.

**Run local GREEN verification:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicAiPlanning.test.ts tests/t24InfographicAiReviewPanel.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected, but **not yet verified**: **27/27 T24-L targeted**
and **947/947 total tests across 78 files**, with passing
lint, TypeScript, optimized build and a clean working tree.
Diagnose and fix any failure on this feature branch before
calling T24-L fully GREEN.

Manual browser test after automated checks: paste a versioned
JSON `process-flow`/`comparison` plan, click Preview and
confirm new projected diagrams and links are visible while
Export JSON is unchanged; click Discard and see the preview
disappear; preview again then Approve and verify one Undo
removes the diagram, Redo restores it, and Export/Import
saves the approved result. Try malformed JSON, stale edits,
responsive widths and theme switching; verify original T17
playback and primitive DOT identities remain untouched.

The separate hydration warning and manual visual readability
review remain open.


After GREEN run focused tests, full Vitest, ESLint,
`npx tsc --noEmit`, optimized production build and
`git status`. Manually check pasted plan Preview →
Approve/Discard, Undo/Redo, JSON persistence, validation
feedback and preserved T17 animation.

No direct external API integration or provider expense is
authorized by this RED phase. Commit only to
`feature/t24-infographic-scene-spec`. Never modify
`development` or `main` without explicit user approval.


### T24-L GREEN local verification — HTML disabled-attribute assertion

**October 14, 2026 local run:** T24-L targeted: **26/27 passed**;
full suite: **946/947 passed across 78 files**. ESLint,
`npx tsc --noEmit`, Next.js production build and clean Git
status all passed.

The single failing assertion was in
`tests/t24InfographicAiReviewPanel.test.ts` and was
**test-only**. A React button was enabled (no `disabled`
HTML attribute), but Tailwind classes such as
`disabled:cursor-not-allowed` include the string `disabled`.
The old assertion mistakenly prohibited that substring.
Corrected both positive and negative assertions to check
the actual HTML boolean attribute with a boundary-aware
regular expression. No application, AI/approval or DOT
animation logic changed.

**The final GREEN test rerun remains unverified.** Execute:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicAiPlanning.test.ts tests/t24InfographicAiReviewPanel.test.ts
npx vitest run
git status
```

Expected after the test correction: 27/27 targeted and
947/947 total tests, but do not claim success until local
output confirms it. The previous successful lint,
typecheck and build do not require rerunning for this
test-assertion-only change.



## 22. T24-L verified GREEN and T24-M local model provider integration (RED)

### T24-L final automated GREEN — October 14, 2026

- `27/27` targeted AI planning/review tests passed in two files.
- Full automated suite: **947/947 passed across 78 files**.
- ESLint, TypeScript and optimized Next.js build passed in the preceding
  T24-L production-code check. The subsequent test-assertion-only
  correction was verified by a clean 947-test full run.
- `git status` clean and up to date on
  `feature/t24-infographic-scene-spec`.
- `npm run dev` started; `GET /` returned HTTP 200.
- The non-blocking Vite config-loader warning and earlier browser
  HTML hydration mismatch remain separate tasks.
- This verifies the *offline* parse/preview/approve workflow, not a
  production-ready public AI endpoint or manually tested final visual UX.

### T24-M — Separate, opt-in local live infographic AI generation

**Goal:** add secure server-side *generation of T24-L plans* via
the OpenAI Responses API, without changing the T20/T21
`dot-ai-plan` text-command pipeline or the T24-L mandatory
human approval boundary. This first RED slice specifies the
server gateway and HTTP handler; the client-side Generate
button can be integrated only after these pass GREEN.

#### M1 — Model gateway with a separate structured output schema

New `lib/openAiInfographicGateway.ts`:
- `generateOpenAiInfographicPlan(request, options)` accepts a
  previously constructed `DotAiRequest` containing static
  instructions and separately serialized user context, plus
  server-only `OpenAiGatewayOptions`.
- POST only to the pinned
  `https://api.openai.com/v1/responses` endpoint, with the
  API key **only** in the Bearer authorization header.
- Use the strict `json_schema` response format for exactly the
  `dot-infographic-ai-plan` envelope and bounded
  `process-flow`/`comparison` variant shapes, not scripts,
  arbitrary tools or autoApply commands.
- Set `store:false`, bounded output tokens and timeout,
  `cache:no-store`, `redirect:error` and
  `credentials:omit`. Do not enable tools.
- Enforce upper bounds on input, responses and provider
  configuration. Reject incomplete/refused/multiple messages,
  malformed provider JSON, invalid plans and upstream errors
  without leaking credentials, upstream raw text or stack traces.
- Reuse `parseInfographicAiPlan` for a detached validated
  proposal. Never execute a scene edit or mutate DOT particles.

#### M2 — Local-only HTTP security boundary

New `lib/infographicAiHttp.ts`:
- `handleInfographicAiHttpRequest(request, dependencies)` is a
  separately injectable, mock-tested POST handler.
- Reject unless `enabled` **and** `isDevelopment`; reject
  public/LAN/HTTPS hosts, missing/mismatched Origin, forwarded
  host/protocol mismatches, cross-site fetches and wrong paths.
- Accept only a bounded JSON envelope with
  `{"prompt": "...", "scene": {...}, "infographic": {...}}`.
  Reject client-supplied system instructions, provider names,
  credentials, executions, auto-approval flags and extra fields.
- Validate the scene and infographic with existing T10/T24
  validators, including live primitive object references,
  before building a new T24-L allowlisted AI request.
- Treat an injected mock provider as untrusted and revalidate
  its plan before returning JSON. Set
  `Cache-Control:no-store`, `Vary:Origin` and `nosniff`.
- Return only the semantic AI plan envelope. No scene edits,
  Undo history changes, exports or automatic approval.

#### M3 — Dedicated disabled-by-default Next.js route

New `app/api/ai/infographic/route.ts`:
- Uses the independent local-only flag
  `DOT_INFOGRAPHIC_AI_LOCAL_ENABLED=true`, alongside
  `NODE_ENV=development`. API credentials and model
  remain server-only: `OPENAI_API_KEY` and `OPENAI_MODEL`.
- This is **not** an authorization mechanism suitable for
  public hosting. Before any opt-in local use, bind Next.js
  only to loopback:
  `npm run dev -- --hostname 127.0.0.1`.
- No real API requests or spending are initiated by these
  RED tests; tests inject fake `fetch` and `generate`.
- Never modify the previous `/api/ai/plan` route or enable
  either local flag automatically. Real public deployment
  needs proper authentication, persistent rate limiting,
  account budgets, audit logs and a separate threat review.
- This route intentionally has an unimplemented RED handler
  until user RED verification and GREEN implementation.
- Client-side natural-language generation UI, request
  cancellation and stale-response protection are a subsequent
  part of T24-M after the server gate is verified; T24-L
  paste/preview/approve/discard remains available meanwhile.

### T24-M RED test checkpoint

**28 new tests across two files:**
- `tests/t24OpenAiInfographicGateway.test.ts` — **14**
- `tests/t24InfographicAiHttp.test.ts` — **14**

The two new gateway functions deliberately throw T24-M RED
exceptions; expected failing tests are **intentional**.

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24OpenAiInfographicGateway.test.ts tests/t24InfographicAiHttp.test.ts
```

Record actual RED failures and passes before implementing
GREEN. Do not set the new environment flag or API key for
RED tests. The eventual projected suite if all 28 tests
pass is **975/975 across 80 files**, subject to local
verification and any additions from the client integration.

After GREEN, run focused tests, full Vitest, ESLint,
`npx tsc --noEmit`, Next.js production build and
`git status`. Independently verify localhost disabled
by default, browser approval, no secrets in requests/
responses, and production route rejection.

Work **only** on `feature/t24-infographic-scene-spec`.
Do not merge to `development` or `main` without approval.



### T24-M RED verification and backend GREEN implementation

**October 14, 2026 RED checkpoint:** 28 focused tests were run:
**21 failed and 7 passed**. The intended gateway RED
placeholders caused the provider failures. **Important
test bug discovered:** `tests/t24InfographicAiHttp.test.ts`
had defined `const URL = "..."`, accidentally shadowing
the global `URL` constructor. Thirteen HTTP checks
therefore failed at test setup instead of reaching the
RED handler. Corrected the test helper to `ENDPOINT`
without changing any product behavior or assertions.

**Backend GREEN committed; user verification pending:**
- `lib/openAiInfographicGateway.ts` now independently
  implements the OpenAI Responses gateway with an
  infographic-only strict structured-output schema
  (process flow or comparison), separate system/user roles,
  pinned provider endpoint, server-only Bearer credentials,
  bounded timeouts, size checks, disabled provider storage,
  omitted cookies, no cache/redirects/tools, explicit
  response shape checks and strict reuse of T24-L plan
  validation. No scene changes or provider errors are
  exposed to the client.
- `lib/infographicAiHttp.ts` now implements a fail-closed
  development-only HTTP boundary with required local
  opt-in, loopback/same-origin host and header checks,
  JSON POST only, bounded streaming request size,
  server-side credentials, exact request-field allowlists,
  validated T10 scene objects and T24 semantic layer,
  sanitized server-generated system instruction, and
  revalidation even for injected mock provider plans.
  Returns only a verified proposal with no-store,
  Vary:Origin and nosniff response headers.
- `app/api/ai/infographic/route.ts` remains disabled by
  default and cannot invoke the implementation in
  production. The separate old `/api/ai/plan` command
  handler is unchanged.
- No API configuration was changed; no actual model
  requests or charges were made. All tests inject
  fake provider/fetch functions.
- **This completes only the backend T24-M GREEN slice.**
  An optional Generate button, request cancellation, stale
  response defenses and showing model proposals in T24-L
  Preview/Approve UI should be implemented separately
  *after* verifying the server gates. T24-L's offline
  paste → preview → approve workflow remains intact.

**Run local backend GREEN verification:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24OpenAiInfographicGateway.test.ts tests/t24InfographicAiHttp.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected **28/28 new tests** and **975/975 total tests
across 80 files**, but these counts are *not yet locally
verified*. If any check fails, fix only on
`feature/t24-infographic-scene-spec`.

**Safety reminder:** Do not turn on
`DOT_INFOGRAPHIC_AI_LOCAL_ENABLED` on a normal
LAN-bound `next dev` instance. For any later locally
authorized manual provider testing, bind strictly to
`127.0.0.1`; the current state is disabled by default.
The existing browser hydration warning and visual UX
validation are still independent open tasks.



## 23. T24-M backend GREEN confirmed and T24-M UI/client RED

**October 14, 2026 — backend fully GREEN:**
- Focused local server/provider tests: **28/28** passed in two files.
- Full regression: **975/975 tests across 80 files**.
- ESLint, `npx tsc --noEmit`, optimized Next.js 16.3.5
  production build and clean Git status passed.
- The compiled production routes include
  `/api/ai/infographic` and legacy `/api/ai/plan`.
- Current production route remains disabled by default;
  API keys and local-development flags are not configured
  through tests. The Vite config-loader notice is non-blocking.
- Live browser API/UX verification is **not** complete, and
  the root HTML hydration warning needs separate triage.

### T24-M UI/client — natural-language Generate → Preview → Approve (RED)

With the server gateway already implemented, the final T24-M
slice enables the *user-initiated browser request* to that
gateway while retaining T24-L's strict approval boundary,
offline paste-JSON review, and all existing scenes.

**N1 — Safe browser transport**:
- New `lib/infographicAiClient.ts` defines
  `requestLocalInfographicAiPlan(prompt, scene, layer, options)`.
- Client POSTs exclusively to the fixed relative
  `/api/ai/infographic` path. Only the prompt, validated
  allowlisted semantic scene and infographic v1 layer
  may be sent to the local server.
- Strip particle targets/dot groups/ID counters, secrets
  and arbitrary fields from caller objects. Never expose
  API keys, model settings or trusted system instructions.
- Set JSON Content-Type, same-origin credentials,
  no-store cache, redirect error, optional AbortSignal.
- Validate the response as a bounded strict T24-L plan
  (not executable DOT commands); return only canonical JSON,
  never automatically approve or modify the scene.
- Reject disabled HTTP 403 safely. Bound input/output,
  handle cancellation without leaking server response
  bodies or network error text; do not call the provider
  directly from the client.

**N2 — Latest-request-wins generation session**:
- New `lib/infographicAiGenerationSession.ts` provides an
  API independent of React and the model:
  `createInfographicAiGenerationSession(options)` returns
  `generate(prompt, scene, layer)`, `cancel()`, `dispose()`.
- Uses AbortController per request. Starting a new request
  aborts and supersedes the previous one.
- A returned plan is delivered ONLY to a review/preview
  callback if it is the newest request, the source-revision
  getter is unchanged, and the session has not been canceled
  or disposed. Stale, aborted, or edited-scene results are
  never inserted or even offered for approval.
- Expose sanitized generating/ready/canceled/error states
  to the UI. Never leak provider errors, call approval,
  overwrite user edits, change T17 particles or persist
  anything. Dispose on unmount and invalidate on edits,
  imports or closing the editor.

**N3 — Optional Generate/Cancel authoring UI**:
- Add optional `onGenerate(prompt)`, `onCancel()` and
  `generating` props to the existing
  `InfographicAiReviewPanel` without changing the prior
  T24-L offline user interface when absent.
- When enabled, show a labeled natural-language prompt,
  explicit Generate button (disabled for blank prompts),
  progress state and Cancel while generating.
- A generated result must flow into the existing
  `previewInfographicAiPlan` and change review state
  only; the Approve button remains disabled until a valid
  preview. No automatic insertion, mutation or paid call
  on page load/render. Show safe disabled/unavailable
  status when the server flag is off.
- Only mount within the open Infographic Demo authoring
  sidebar; do not change the Shape Morph or Sun/Earth mode.
  The default build still issues zero provider requests.
- The server stays disabled by default. No real requests,
  API keys, charges or enabling operations are part of
  this RED checkpoint.

### RED tests and next local verification

Three new test files, **28 tests total**:
- `tests/t24InfographicAiClient.test.ts` — **13**
- `tests/t24InfographicAiGenerationSession.test.ts` — **7**
- `tests/t24InfographicAiGenerateControls.test.ts` — **8**

The client transport and session APIs intentionally throw;
the optional Generate UI remains an unimplemented contract.

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicAiClient.test.ts tests/t24InfographicAiGenerationSession.test.ts tests/t24InfographicAiGenerateControls.test.ts
```

Expect some RED failures; record the actual pass/fail
counts before implementing GREEN. If all 28 new tests
pass, the projected full suite will be **1003 tests
across 83 files**. These are NOT verified yet.

After GREEN rerun focused/full Vitest, ESLint, TypeScript,
production build and clean Git status, then manually test
Generate → Preview → Approve/Discard and cancel/stale
requests in a **127.0.0.1-only** development session.
The public/LAN server must never be used for locally
opted-in paid generation.

Commit only to `feature/t24-infographic-scene-spec`.
Do not modify `development` or `main` without explicit
user approval.



### T24-M client RED verified and GREEN implementation submitted

**October 14, 2026 client RED:** 28 new focused tests,
**18 intentionally failed and 10 passed** in 3 files:
- Safe browser transport: 6 RED, 7 already passing.
- Cancellation/revision session: 7 RED, 0 passing.
- Generate/Cancel review controls: 5 RED, 3 passing.
- An independently identified case-sensitive test assertion
  searched for lowercase `offline` but the existing UI
  spelled `Offline`. The test now normalizes HTML casing;
  production copy and previous offline behavior remain intact.

**T24-M client GREEN implemented, not yet locally verified:**
- `lib/infographicAiClient.ts` sends an allowlisted, validated
  semantic scene and infographic v1 layer to the **fixed
  relative** `/api/ai/infographic` URL, exclusively as JSON.
  No provider URL, Bearer token, API key, model settings,
  animation buffers, particle counters or arbitrary caller
  properties are sent. Payload/response sizes are bounded.
  A validated plan is returned as canonical JSON; no edits
  or approvals happen in the transport.
- `lib/infographicAiGenerationSession.ts` uses a separate
  AbortController and monotonic request serial for every
  generation. Newer requests supersede and abort older ones.
  Only a non-aborted, latest response for the **current**
  scene/viewport revision can reach `onProposal`. Cancel,
  dispose, stale revision and provider rejection cannot
  make an AI diagram appear for approval. Only sanitized
  status categories are exposed.
- `InfographicAiReviewPanel` retains its offline paste-JSON
  workflow when no generation callback is provided.
  Optionally it renders an accessible natural-language
  prompt and explicit Generate/Cancel buttons. Blank prompts
  cannot trigger generation; while generating, progress is
  shown and approval stays disabled until a valid proposal.
- `InfographicAuthoringWorkspace` passes generation callbacks
  only into the opt-in authoring sidebar.
- `InfographicLivePreview` creates and disposes one generation
  session per mount, tracks the latest committed semantic
  layer and viewport to reject stale async results, and
  routes successful generated JSON **only** into the existing
  T24-L noncommitting preview. Editing, Undo/Redo, layout
  changes, diagram insertion, direct manipulation, importing,
  manual plan preview, approval/discard or closing the editor
  invalidates in-flight generation. Applying any plan still
  requires the explicit existing Approve button.
- Neither the T17 particle/timeline data, T24-G JSON format,
  existing T20/T21 AI command endpoint, existing T24-M
  server security checks, nor default-disabled configuration
  was changed. No live API calls or charges were made.

**Required local GREEN verification:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicAiClient.test.ts tests/t24InfographicAiGenerationSession.test.ts tests/t24InfographicAiGenerateControls.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected **28/28 new tests** and **1003/1003 total tests
across 83 files**, subject to local confirmation. Do not
claim final GREEN until the full verification passes; fix
any errors only on the feature branch.

**Manual checks remain important:** with local AI endpoint
disabled, Generate should display a safe unavailable/error
status and leave history unchanged. Paste-JSON Preview →
Discard or Approve should continue working. After explicit
local-only opt-in and binding the dev server to
`127.0.0.1`, test Generate → Preview → Approve/Discard,
Cancel, out-of-order responses, edits during generation,
Undo/Redo, persistence and unchanged motion. Do not put
API keys in client JS or enable a LAN/public endpoint.
The old hydration warning/UX review remain separately open.



## 24. T24-M final automated GREEN and T24-N visual quality audit (RED)

### T24-M client + backend verified GREEN

**October 14, 2026 — local verification confirmed:**
- T24-M client targeted tests: **28/28 passed** in 3 files.
- Entire DOT suite: **1,003/1,003 passed across 83 files**.
- ESLint, `npx tsc --noEmit`, optimized Next.js 16.3.5
  production build, and clean/up-to-date feature branch passed.
- Both `/api/ai/infographic` and `/api/ai/plan` compile.
- Default-disabled local infographic provider endpoint remains
  unchanged. No live provider or paid API call was verified
  by the automated test suite.
- The user reported completing local browser smoke testing.
  Do not infer that this establishes visual quality across all
  viewports, full live-provider correctness, or that the
  earlier root HTML hydration warning is fixed.
- The Vite native config-loader warning is non-blocking.

### T24-N — Visual diagnostics, not a manual design editor

**Product goal:** Infographics should be readable and coherent
when DOT AI generates them. Valid semantic JSON and valid
normalized coordinates are necessary but not sufficient:
boxes may overlap, text can clip inside legally sized boxes,
a DOT illustration can move outside the visible viewport, and
relationships can be poorly projected. Detect these issues
before adding autonomous composition and visual repair.

**Initial scope:** pure, deterministic, read-only audit of
the existing `InfographicPresentation` projected from the
strict T24 v1 semantic layer. This checkpoint intentionally
**does not** change DOT particles, animation, semantic
nodes, boxes, links, theme tokens, saved JSON format,
Undo/Redo, provider contracts or camera/DOM state.

#### N1 — Projected geometry and visual collision checks

New `lib/infographicVisualAudit.ts`:
- `auditInfographicVisualQuality(presentation)` returns
  `{width,height,ok,issues}`.
- Each issue has stable `code`, `severity`
  (`error` or `warning`), `nodeIds` in source order,
  optional `linkId` and a short message.
- Codes and intended behavior:
  - `box-outside-viewport`: any text/panel box crossing
    the projected canvas boundary (error)
  - `primitive-outside-viewport`: moving DOT-object
    reference point outside the visible canvas (warning)
  - `text-overlap`: actual positive-area overlap between
    **two semantic text boxes** (error); mere edge contact
    is valid
  - `text-overflow-risk`: clear risk that text will need
    more lines/height than its projected box (warning)
  - `link-outside-viewport`: a connector endpoint outside
    its projected canvas (error)
  - `link-degenerate`: coincident link endpoints despite
    two distinct semantic node IDs (warning)
- **Intentional background layering is not a defect.**
  Text inside its containing panel, panel-on-panel
  grouping and a relationship crossing a panel must
  not produce text-overlap findings.
- Reject NaN/Infinity geometry and non-positive
  viewports, rather than treating them as passable.
  Do not mutate, clamp, repair, or hide problematic
  source geometry.

#### N2 — Responsive typography risk estimator

- Use the existing
  `resolveInfographicTypography(role,width,height)`
  for actual configured font size and line height.
- Estimate multi-line wrapping from the available pixel
  width and text length/word boundaries with a
  deterministic, conservative rule.
- The output `text-overflow-risk` is explicitly an
  **estimate**, not an actual font-measurement result.
  It must flag obviously long copy in tiny boxes and
  avoid claiming risk for clearly short copy in large
  boxes. Browser font metrics, word wrapping,
  dynamic font loading and accessible zoom require
  a separate real visual/browser check.
- Unlike geometry errors, text clipping risks carry
  `severity:"warning"`. `ok` is true only when the
  report has no error **or** warning issues. A report
  should describe findings rather than automatically
  rewrite explanations.

#### N3 — Same-scene desktop/mobile audit

- `auditInfographicVisualsAcrossViewports(layer,scene,viewports)`
  projects the SAME validated semantic layer through
  the existing T24-C presentation builder at requested
  widths/heights, returning ordered per-viewport
  reports and an aggregate `ok`.
- Sample viewports include mobile portrait (390×844),
  compact mobile landscape (320×240), and desktop
  (1280×720).
- Reject empty/nonfinite/invalid viewport selections.
- Preserve the original scene and all T17 DOT object IDs,
  groups, keyframes, presentation links and animation
  sampling; no reflow, edits, paints, external libraries,
  network calls or browser globals inside the audit.
- Tests cover empty layers, valid process flows,
  comparisons, seeded lessons, intentional collisions,
  long-copy clipping risks and animated Earth poses.

### T24-N RED checkpoint — 24 new tests

- `tests/t24InfographicVisualAudit.test.ts`:
  **15 tests** (bounding, collisions, text clipping
  estimate, anchor/connector checks, stability).
- `tests/t24InfographicVisualAuditIntegration.test.ts`:
  **9 tests** (responsive composition, existing T24-J
  recipes, animation invariance, offline independence).
- `lib/infographicVisualAudit.ts` contains 2 intentional
  RED placeholder functions; this is a test-first
  checkpoint, **not** the GREEN implementation.

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicVisualAudit.test.ts tests/t24InfographicVisualAuditIntegration.test.ts
```

Record actual RED failures/passes. Implement the audit
only after RED confirmation. Projected full suite after
24 additional passing tests: **1,027 tests across
85 files**; these numbers are not verified yet.

After GREEN run focused/full Vitest, lint, TypeScript
and optimized production build, inspect `git status`,
and manually review the real rendered infographics in
mobile and desktop browsers. Browser screenshot/DOM
verification and a separate hydration diagnostic remain
future quality gates; never claim these are solved by a
headless deterministic audit.

Stay on `feature/t24-infographic-scene-spec`. Do
not alter `development` or `main` without permission.



### T24-N RED verified — 24/24 deliberate failures, GREEN implemented

**October 15, 2026 local RED verification:** the user ran
the two focused T24-N test files on the intended feature
branch. **24 failed / 0 passed**, all at the expected
`auditInfographicVisualQuality` or
`auditInfographicVisualsAcrossViewports` RED throw
placeholders. No new unrelated failure was indicated.
The standard Vite native-config-loader warning remained
non-blocking.

**GREEN implementation committed, pending local verification:**
- `lib/infographicVisualAudit.ts` now exports a pure
  projected-geometry auditor. Detects actual positive-area
  text-to-text collisions (not panels/backgrounds, line
  crossings or touching edges), partially outside text/panel
  bounds, offscreen primitive anchors, outside relationship
  endpoints and coincident relationship endpoints.
- Validates finite geometry, positive box sizes, projected
  viewport dimensions and bounded node/link collections,
  returning stable ordered issues with node/link IDs and
  an error/warning severity. `ok` is false when any issue
  is present, including estimated warnings.
- A deterministic typography-based estimator checks
  likely text clipping by approximating line wrapping
  using DOT's `resolveInfographicTypography` role sizes
  and line heights. **It is not an actual font metric
  calculation and never claims pixel-perfect visibility.**
- `auditInfographicVisualsAcrossViewports` projects
  exactly the existing semantic layer at each requested
  viewport through `buildInfographicPresentation`,
  preserving viewport order and returning an aggregate
  report. No responsive reflow is silently applied.
- No React/browser/canvas access, network calls, API
  keys, scene history, particle groups, animation frames,
  editor behavior, saved JSON or template styles are
  modified by this audit. Only the one new audit library
  and this specification were changed in GREEN.

**Local GREEN verification — not yet observed:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicVisualAudit.test.ts tests/t24InfographicVisualAuditIntegration.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected after successful verification: **24/24 T24-N tests,
1,027/1,027 full tests across 85 files**, lint,
TypeScript and build clean. These numbers are *targets,
not confirmed results*. If any check fails, correct the
implementation/test contract on this feature branch
before calling it GREEN.

Remaining future work:
- Put the report into a user-facing QA/authoring panel
  so potential issues become actionable.
- Validate with real DOM/browser font measurement,
  zoom, responsive screenshots and keyboard access.
- Check the previously reported HTML hydration mismatch.
- Later consider user-approved, undoable auto-repair,
  never silent movement or editing of DOT explanation
  objects or particles.

Production deployment of the AI endpoint remains
disabled by default. Continue on
`feature/t24-infographic-scene-spec` and do not modify
`development` or `main` without explicit approval.



## 25. T24-N verified GREEN and T24-O visual QA review UI (RED)

### T24-N local automated GREEN — October 15, 2026

- The user verified **24/24 targeted visual audit tests** passed in
  two files.
- Entire suite passed: **1,027/1,027 across 85 test files**.
- ESLint, TypeScript (`npx tsc --noEmit`), optimized Next.js
  production build, and clean Git status all succeeded.
- Branch `feature/t24-infographic-scene-spec` tracked its remote.
- The native Vite config-loader warning remained non-blocking.
- This confirms pure read-only diagnostics, **not** actual
  text pixel fitting, manual multi-device QA, a visual UI, or
  resolution of the previously reported hydration issue.

### T24-O — Display visual audit findings where users edit

**Goal:** make T24-N useful in the infographic authoring workspace
without introducing silent repair, changing scene history,
altering DOT animation, or pretending that approximate text
fitting is a browser-measured guarantee.

**O1: Read-only visual quality review component**

New `components/InfographicVisualReviewPanel.tsx`, intentionally
a RED placeholder. Public props:
- `current: InfographicVisualAuditReport` — report for
  the currently displayed semantic presentation.
- `responsive?: InfographicVisualMultiViewportReport` —
  optional ordered reports across mobile/desktop sizes.
- `source?: "committed" | "proposal"` — identify whether
  the findings apply to saved editor history or an
  **unapproved AI preview**.

Accepted behavior after GREEN:
- Dedicated accessible region
  `aria-label="Infographic visual quality review"`.
- Show current viewport dimensions, exact warning/error
  counts, and every T24-N stable finding with message,
  semantic node IDs, and optional affected link ID.
- A clean report means **"No visual issues detected"**,
  not "pixel-perfect" or an unconditional claim of quality.
- Text-clipping issues must be clearly described as
  **estimates requiring browser inspection**.
- Responsive comparison must retain viewport ordering
  and display each tested width/height and issue count,
  not conflate different viewport findings.
- The source label must distinguish the current committed
  layer from an unapproved AI proposal so the user knows
  which diagram the report is describing.
- React must escape messages and IDs from untrusted
  semantic data. Never inject HTML or use unsafe DOM APIs.
- The review panel must not contain auto-repair controls,
  automatic editor actions or provider calls.

**O2: Opt-in authoring sidebar contract**

`components/InfographicAuthoringWorkspace.tsx` now exposes
optional `visualAudit`, `visualResponsive` and
`visualSource` props; it does not render the T24-O panel
yet, so tests intentionally fail. Once GREEN:
- Render the review panel in the **existing** authoring
  sidebar only when a current visual report is supplied.
- Preserve standalone authoring without the report,
  the initially closed editor, original two canvases,
  the Shape Morph mode and all legacy controls.
- In `InfographicLivePreview` derive current findings
  from the SAME presentation being displayed, including
  a pending AI preview, via
  `auditInfographicVisualQuality(frame.presentation)`.
- Derive responsive findings from the source semantic
  layer and the same sampled DOT scene through
  `auditInfographicVisualsAcrossViewports`, with fixed
  diagnostic mobile and desktop viewport sizes.
- Use memoized derived data, not new persisted fields
  or user mutations. As playback/edits/previews change
  presentation, findings can update without changing
  the source scene.
- No component should commit edits automatically, run
  repair on mount or generate AI requests for QA.

**Scope boundary:** automatic visual repair, DOM font
measurement, screenshot comparison, focus/selection
of problem nodes and fixing hydration are **not**
implemented in this milestone. These need separate
verified behavior and consent where editing is involved.

### T24-O RED verification — 23 new tests

- `tests/t24InfographicVisualReviewPanel.test.ts`:
  **13** tests for accessible summaries, counts, issue
  identifiers and messages, unapproved proposal labels,
  responsive results, escaping, read-only behavior.
- `tests/t24InfographicVisualReviewIntegration.test.ts`:
  **10** tests for opt-in authoring composition,
  real projected audit reports, mobile/desktop output,
  source immutability and legacy workspace invariants.
- Stubs are deliberate: `InfographicVisualReviewPanel`
  currently returns `null`, and the authoring workspace
  carries props but does not render the new component.

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicVisualReviewPanel.test.ts tests/t24InfographicVisualReviewIntegration.test.ts
```

Record actual RED results before implementation. If all
23 new tests pass once GREEN, projected regression is
**1,050 tests across 87 files**, pending local verification.
After that, run full Vitest, lint, TypeScript, production
build and `git status`. Confirm the panel's live behavior
manually on mobile and desktop.

Commit only to `feature/t24-infographic-scene-spec`.
Never change `development` or `main` without approval.



### T24-O RED verified and GREEN implementation committed

**October 15, 2026 RED checkpoint:** Local targeted
`t24InfographicVisualReviewPanel` and
`t24InfographicVisualReviewIntegration` runs:
**17 expected failures and 6 passes** (23 tests, two files).
The RED panel returned `null`, and the authoring sidebar
ignored the new optional audit props. No unrelated runtime,
import or TypeScript failures were indicated by that run.
The Vite native config-loader warning remained non-blocking.

**GREEN implementation committed — local verification pending:**
- `components/InfographicVisualReviewPanel.tsx` now
  renders an accessible, read-only Visual quality section,
  the exact current projected viewport, separate
  error/warning totals, every issue code/message, the
  corresponding semantic node IDs and optional link ID.
  A clean report says "No visual issues detected" instead
  of claiming perfect browser rendering. The panel explains
  that text-fit warnings are approximations requiring
  actual browser checks.
- Source labels distinguish the current committed
  infographic from an **unapproved AI proposal**, avoiding
  any implication that merely previewing has saved a plan.
- Optional ordered mobile/desktop responsive results show
  tested dimensions and separate issue counts. Nothing
  silently reflows, clips, removes or alters nodes.
- All untrusted messages and IDs are rendered as escaped
  React text rather than raw HTML; no hidden repair,
  approval, mutation, provider fetch or DOM measurement
  is performed by the visual QA component.
- `components/InfographicAuthoringWorkspace.tsx` now
  displays the review panel **only when** the optional
  `visualAudit` prop is supplied. Standalone legacy
  authoring continues to work without the QA block.
- `components/InfographicLivePreview.tsx` derives the
  current displayed presentation audit via
  `auditInfographicVisualQuality(frame.presentation)`,
  and a fixed diagnostic 390×844 / 1280×720 comparison
  from the same sampled scene and visible semantic layer
  via `auditInfographicVisualsAcrossViewports`.
  Memoized audits run only while the editor is open.
  They include pending, unapproved AI preview geometry
  but never commit or approve it.
- Both original canvases, the T17 animation/keyframes,
  saved project JSON format, AI review approval gate,
  existing DOT workspace modes and production-disabled
  provider route remain untouched.

**Run GREEN checks on the feature branch:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicVisualReviewPanel.test.ts tests/t24InfographicVisualReviewIntegration.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Target **23/23 focused tests**, **1,050/1,050 overall
across 87 files**, passing lint, TypeScript, production
build and a clean Git working tree. These results are
**not yet confirmed by local verification**. If any
check fails, fix on this feature branch before marking
T24-O fully GREEN.

Future quality gates still open: user-centered browser
QA at responsive sizes, real font/zoom measurement,
report-to-node selection/focus, hydration mismatch
investigation, and any *explicitly approved* undoable
layout repair. Do not claim an automated diagnostic
alone proves visual perfection. Neither `development`
nor `main` should be changed without permission.



## 26. T24-O verified GREEN and T24-P safe layout repair preview (RED)

### T24-O automated GREEN — October 15, 2026

The user verified the visual QA review milestone:
- **23/23** targeted tests in 2 files passed.
- Full DOT suite: **1,050/1,050 tests in 87 files**.
- ESLint, TypeScript (`npx tsc --noEmit`), optimized
  Next.js 16.3.5 production build and clean Git status passed.
- The branch was up-to-date with its origin.
- The Vite native config-loader notice is still non-blocking.
- This confirms that the review panel *renders* the current
  and responsive audit reports without a scene mutation.
  It does **not** establish true font pixel-measurement,
  live provider integration, browser/device screenshot
  quality or a fix to the older hydration warning.

### T24-P — Guided, explicit, undoable visual layout repair

**Goal:** For a user-authored or AI-proposed infographic
with visual-quality findings, DOT AI may *suggest* a safer
layout. Merely suggesting it must never change the scene.
This first slice covers the **pure proposal engine and
user-approved commit**, with user-facing repair controls
reserved for a later verified slice.

**P1. Detached, deterministic repair proposal**

New `lib/infographicLayoutRepair.ts` exposes:
- `proposeInfographicLayoutRepair(history, scene, width, height)`
  returning `InfographicLayoutRepairProposal | null`.
- The proposal has a strict
  `format:"dot-infographic-layout-repair"`,
  `version:1`, selected existing T24-I preset,
  source layer & sampled scene snapshots, viewport,
  proposed semantic layer, IDs of edited nodes,
  and T24-N `before`/`after` audit reports.
- Candidates may use only the already tested
  `explainer` and `vertical-steps` layout algorithms.
  Do not ask the model to supply arbitrary coordinates.
  Preserve all semantic IDs, kinds, text, roles,
  relationship links, primitive object references,
  DOT objects/particle groups and original source order.
  Only normalized text/panel box geometry may differ.
- Evaluate source and each candidate against the SAME
  sampled scene and requested viewport. Select a candidate
  only if it strictly reduces flagged findings,
  with **neither error nor warning counts increasing**.
  If no safe improvement is available, return `null`.
  No surprise "best effort" modifications or false
  assertion that every problem is automatically fixable.
- Proposals are detached pure data: no editor history
  edits, network calls, DOM/font readings, saved JSON
  changes, API credentials, storage writes or rendering.

**P2. Explicit approval with stale/tamper protection**

New `approveInfographicLayoutRepair(
preview, history, scene, width, height)`:
- Never use a caller-supplied candidate blindly.
  Verify current source layer, sampled scene and viewport
  snapshots, re-propose/re-score from current data, and
  require a complete exact match to the reviewed proposal.
  Reject forged presets, changed boxes/links, fake score
  reports, extra fields and stale revisions.
- On explicit approval only, apply the verified candidate
  through existing T24-E `applyInfographicEdit` with
  `type:"apply-layout"`. The full repair is exactly
  **one** Undo/Redo history entry, and any preexisting
  history remains intact.
- Unapproved candidates are never persisted or inserted,
  and the AI proposal Preview → Approve workflow remains
  independent. Selection identity is retained; particle
  animations and DOT transforms are not modified.
- No silent repair button is added to the T24-O QA panel
  in this RED slice. A later UI milestone must provide
  separate **Suggest → Preview → Apply/Discard** controls.

### T24-P RED: 22 new tests, two files

- `tests/t24InfographicLayoutRepair.test.ts`:
  **14** test contracts for deterministic preview,
  strict improvement, semantic preservation, allowed
  normalized boxes, staleness, tamper resistance,
  explicit one-step approval, Undo/Redo and no network.
- `tests/t24InfographicLayoutRepairIntegration.test.ts`:
  **8** test contracts against real T24-C projection,
  T24-I presets, T17 animation and editor history.
- The new module contains two intentional RED
  placeholders. Product code for this milestone is
  **not implemented or verified** at this checkpoint.

Run on Windows PowerShell:

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicLayoutRepair.test.ts tests/t24InfographicLayoutRepairIntegration.test.ts
```

Expected failures are intentional RED. Record the actual
result before implementing GREEN. After verified GREEN,
the projected suite would be **1,072 tests across
89 files** (1,050 + 22); this is an estimate, **not a
test result**.

After the implementation passes focused tests, rerun
full Vitest, ESLint, TypeScript, optimized Next.js build
and `git status`. Manual preview/approval UX, hydration
analysis and real-browser visual QA remain separate.

Work only on `feature/t24-infographic-scene-spec`.
Do not merge or modify `development` or `main`
without the user's explicit permission.



### T24-P RED verified and GREEN repair engine implemented

**October 15, 2026 RED checkpoint:** The user pulled
`f6e3ec6` and ran the two focused T24-P test files.
**22/22 tests failed intentionally** (14 repair engine,
8 integration). Failures consistently reached the
`T24-P RED: propose safe non-mutating visual repair`
placeholder; no unrelated test failure was identified.
Vite's native-config-loader warning was non-blocking.

**GREEN implementation committed; local verification pending:**

- `lib/infographicLayoutRepair.ts` now implements both
  `proposeInfographicLayoutRepair` and
  `approveInfographicLayoutRepair`.
- Proposing validates the viewport and scene; creates a
  detached validated semantic layer; and audits original
  projected geometry at the actual requested viewport.
- It checks ONLY the existing `explainer` and
  `vertical-steps` T24-I layout presets. Suggestions
  are permitted only when boxes actually change,
  **total visual issues strictly decrease**, and neither
  error nor warning counts increase. Stable tie-breaking
  chooses fewer remaining errors then warnings; no
  improvement returns `null`.
- It checks that node IDs, kinds, semantic text, roles,
  links and DOT primitive references do not change.
  Only normalized text/panel boxes may be updated.
  It includes detached source/scene snapshots,
  changed-node IDs and before/after read-only
  T24-N reports. No automatic editor mutation occurs.
- Explicit `approveInfographicLayoutRepair` rejects
  different viewport dimensions, stale source layers
  or changed sampled animation scenes. It recomputes
  the complete deterministic proposal and requires
  exact match, protecting against forged presets,
  modified boxes, links and audit evidence.
- Approval commits the verified candidate using one
  T24-E `apply-layout` operation, preserving existing
  Undo/Redo semantics, selected node and past history.
  Unapproved plans never enter history or persistence.
- The existing T24-O QA panel remains **read-only**.
  No Suggest/Preview/Apply buttons were added in this
  backend-only slice, and no DOT particles, animation
  or project JSON changes were introduced.
- The new unit test file's unused audit helper/imports
  were removed ahead of GREEN lint checks.
- No model call, credentials, browser API, storage
  or network access is required or enabled.

**Run targeted and full GREEN checks locally:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicLayoutRepair.test.ts tests/t24InfographicLayoutRepairIntegration.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

The **expected** regression result is **22/22 targeted**
and **1,072/1,072 full tests across 89 files**.
Neither has been locally confirmed yet. If anything
fails, update and reverify this same feature branch
before marking GREEN.

Follow-on work must explicitly separate
`Suggest → Preview → Apply / Discard` controls,
perform real-browser visual verification and
address the previously reported hydration warning.
Local AI provider remains disabled by default.
Never merge or modify `development` or `main`
without explicit approval.



## 27. T24-P engine verified GREEN; T24-Q Repair Review UI RED

### T24-P verification

On **October 15, 2026**, the user verified:
- T24-P focused `InfographicLayoutRepair` tests: **22/22
  passed across 2 files**.
- Full suite: **1,072/1,072 tests across 89 files**.
- ESLint, `npx tsc --noEmit` and production Next.js 16.3.5
  build all passed; Git working tree was clean and
  synchronized with `feature/t24-infographic-scene-spec`.
- The Vite native config loader warning remains nonblocking.
- The pure repair engine is GREEN, but a browser-based,
  human-usable preview-and-approval UI was still missing.

### T24-Q RED — Explicit UI: Suggest → Preview → Apply / Discard

The frontend must expose T24-P only through a user-driven,
non-destructive review. There must be no background auto
repair or separate model request.

**Q1: Accessible opt-in review component**

New RED placeholder:
`components/InfographicRepairReviewPanel.tsx` with
`InfographicRepairReviewPanelProps`:
- `pending: InfographicLayoutRepairProposal | null`
- `status: string`
- `onSuggest: () => void`
- `onApply: () => void`
- `onDiscard: () => void`
- `disabled?: boolean`

Requirements for GREEN:
- Dedicated accessible region
  `aria-label="Infographic layout repair review"`.
- Explicit semantic `type="button"` actions with
  `aria-label` values "Suggest infographic layout repair",
  "Apply infographic layout repair" and
  "Discard infographic layout repair".
- No network, no timed generation and no action on mount,
  render, responsive resize, playback, or audit changes.
- Apply/Discard are disabled until a valid proposal has
  been calculated by a deliberate Suggest click.
  Suggest and Apply are disabled when a conflicting
  AI request/approval is active.
- The pending proposal is called an **unapproved preview**,
  never a saved result; show its validated preset,
  viewport size, exact changed-node IDs and **before/after**
  error and warning counts. Do not advertise perfect
  rendering: text-fit findings remain heuristics.
- Show a safe status for no improving preset, expired
  proposal, discarded proposal and successful approval.
- Display all source-derived text via escaped React text.
  Never use `dangerouslySetInnerHTML` or render model
  instructions/API configuration.
- No automatic Apply, hidden repair button, added canvas,
  DOM measurement, document format or particle edits.

**Q2: Existing authoring workspace integration**

`components/InfographicAuthoringWorkspace.tsx` has gained
optional RED contracts:
- `repairPending?: InfographicLayoutRepairProposal | null`
- `repairStatus?: string`
- `onRepairSuggest?: () => void`
- `onRepairApply?: () => void`
- `onRepairDiscard?: () => void`
- `repairDisabled?: boolean`

On GREEN:
- Render the repair review component only when ALL three
  action callbacks are supplied. The previous standalone
  editor must remain unchanged without opt-in callbacks.
- Place the repair UI in the existing scrollable authoring
  sidebar near but outside T24-O read-only visual QA and
  separate T24-L/M AI review.
- Keep all other existing editor controls, themes, file
  import/export, modes and the two-canvas renderer intact.
- T24-O's review panel continues to be read-only.

**Q3: Live preview, revision and editor-history boundaries**

In `components/InfographicLivePreview.tsx`:
- Store `pendingRepair` and `repairStatus` independently
  from `pendingAi`. Source snapshot and candidate validation
  use the existing T24-P engine, never arbitrary user JSON.
- On a deliberate Suggest click, pause animation so the
  sampled DOT scene is stable; call
  `proposeInfographicLayoutRepair(history,frame.scene,
    viewport.width,viewport.height)` synchronously.
  If `null`, show a safe no-improvement message.
- A valid repair proposal becomes the visible
  **uncommitted semantic layer** (text/panel boxes only).
  The existing T24-C projection, current visual audit
  and connector canvas must use that very same preview
  layer, while saved history/JSON/Undo remain unchanged.
- Apply calls `approveInfographicLayoutRepair` explicitly,
  using the current source history, scene and viewport;
  full revalidation must happen BEFORE `setHistory`.
  On success, one Undo snapshot; on stale/tampered state,
  reject and discard without changing editor history.
- Discard removes the uncommitted repair and restores the
  original visible layer with zero history changes.
- Editing, changing layouts, diagram insertion, direct
  gestures, Undo/Redo, importing, closing editor, starting
  AI review/generation, timeline seek/play/reset or changing
  the viewport must invalidate a pending repair.
  Two conflicting previews may never be applied on
  top of each other.
- Explicitly check for hidden side effects: no provider
  calls, no altered T17 particles/keyframe/scene transforms,
  no changed T24 project JSON or new auto-storage.
- Do not make a claim of browser-accurate text fit without
  real font rendering and responsive visual QA.

**New RED test files (27 tests total):**
- `tests/t24InfographicRepairReviewPanel.test.ts` —
  **15** tests for explicit actions, issue deltas,
  affected node IDs, accessible descriptions, disabled
  states, safe escaping and no auto-run.
- `tests/t24InfographicRepairReviewIntegration.test.ts` —
  **12** tests for opt-in sidebar mounting,
  independent AI and QA review, unchanged legacy modes,
  two canvases, and render-time immutability.
- RED component deliberately returns `null` and the
  authoring sidebar only declares, but does not render,
  the new optional props. **Do not call this GREEN.**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicRepairReviewPanel.test.ts tests/t24InfographicRepairReviewIntegration.test.ts
```

Expected RED failures should be inspected before
implementing the UI; the exact count is unknown until
run. After all new tests pass, projected total:
**1,099 tests across 91 files**; not yet verified.

After GREEN run full Vitest, lint, TypeScript, optimized
build and `git status`. Manual responsive UI tests should
cover Suggest/Apply/Discard, playback/resizing while
previewing, stale source rejection, Undo/Redo, AI conflicts
and real visual text fit. Hydration mismatch is a
separate unresolved quality gate.

Preserve the default-disabled local AI provider route.
Do not merge or modify `development` or `main` without
the user's explicit permission.



### T24-Q RED verified; frontend GREEN implementation submitted

**October 15, 2026 RED verification:** The user pulled
`4f523a9` and ran the two T24-Q focused test files.
Results: **18 expected failures / 9 passes out of 27**
(12 failing/3 passing component tests; 6 failing/6 passing
sidebar integration tests). Failure patterns were the
intentional `return null` review component and missing
sidebar mounting. The old Vite native-loader warning was
nonblocking.

**GREEN implementation committed; local verification pending:**
- `InfographicRepairReviewPanel` now displays an accessible
  opt-in, explicitly controlled Suggest/Apply/Discard
  workflow. Buttons are `type="button"`, Apply is disabled
  until a pending preview exists, and conflicting AI
  generation/approval disables Suggest/Apply.
  The proposal is labeled **Unapproved — not saved**.
- It displays the existing T24-P validated preset,
  viewport, exact changed semantic node IDs, and
  BEFORE/AFTER error/warning counts. Text-fit figures
  remain estimates, not pixel-perfect browser metrics.
  All status and node ID text is React-escaped.
  Nothing runs during render; no provider request,
  storage or direct edit is introduced by this panel.
- `InfographicAuthoringWorkspace` mounts the repair panel
  only with all three optional callbacks. Existing
  authoring, T24-L/M AI review, T24-O visual QA,
  Shape Morph and initial read-only preview are preserved.
- `InfographicLivePreview` owns a separate `pendingRepair`
  and `repairStatus`. On explicit Suggest, it freezes
  timeline sampling, clears any drag draft and requests
  a strictly improving T24-P preset. With no candidate
  it says no safer layout is available.
- The preview changes only the **visible** T24-C semantic
  layer, including projected connectors and T24-N/O
  QA reporting; committed `history.layer`, project
  export, Undo/Redo, DOT animation and saved JSON remain
  unchanged until approval.
- Explicit Apply calls
  `approveInfographicLayoutRepair` synchronously before
  changing history. This rechecks source, sampled
  scene, viewport, actual preset and visual audit
  evidence. Successful Apply produces one Undo step;
  stale/forged previews are discarded without edits.
  Discard restores the original visual layer.
- Editor edits, layout/diagram commands, direct gestures,
  Undo/Redo, import, manual or generated AI review,
  timeline Play/Reset/Seek and editor close invalidate
  pending repairs. The live preview also checks
  source/viewport/sample revisions during render,
  and a cleanup effect drops stale scene snapshots.
- Source labeling distinguishes **unapproved AI** from
  **unapproved layout repair** proposals in the T24-O
  visual QA panel. One extra regression test protects
  this distinction.

**GREEN verification commands:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npx vitest run tests/t24InfographicRepairReviewPanel.test.ts tests/t24InfographicRepairReviewIntegration.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

New expected focus: **28/28 tests** (15 review panel,
13 integration including source labeling).
Projected full suite: **1,100/1,100 across 91 files**,
provided verification passes. These values are **not yet
verified**. No paid AI calls were made. Provider remains
disabled by default. Follow-on manual browser checks
must cover state isolation, successful and unavailable
repair, viewport/timeline invalidation, Undo/Redo,
separate AI review, accessible focus and actual text fit.

The older hydration warning remains unresolved.
Do not modify or merge `development` or `main` without
explicit user approval.



### T24-Q verification: 1,100 tests GREEN; two React lint errors fixed in source

**October 15, 2026 local results at `63d8d64`:**
- Focused T24-Q review tests **28/28 passed** (15 panel,
  13 integration).
- Full DOT suite **1,100/1,100 passed across 91 files**.
- `npx tsc --noEmit` passed.
- Next.js 16.3.5 optimized production build passed.
- Feature branch and remote were synchronized; working tree clean.
- **ESLint failed with two React rules**, both in
  `components/InfographicLivePreview.tsx`:
  `react-hooks/refs` at line 135, reading
  `repairTimeRef.current` during render; and
  `react-hooks/set-state-in-effect` at line 171,
  synchronously clearing repair state in a useEffect.
- Existing Vite native-config-loader warning was
  non-blocking and did not cause either error.

**Corrective implementation committed (local verification pending):**
- Pending repair and its sampled animation time are now
  a single React state value `InfographicRepairPreviewRevision`.
  Render no longer reads `repairTimeRef.current`.
- A pure `currentInfographicRepairPreview` guard in
  `lib/infographicLayoutRepair.ts` checks layer snapshot,
  *sampled DOT scene snapshot*, exact viewport dimensions
  and playback time; invalid proposals return `null`.
- The live preview uses a memoized sampled scene only
  while a repair is pending. This prevents showing stale
  proposals or allowing stale Apply after changed scenes,
  edits, resizes or animation samples.
- Removed the effect that synchronously invoked
  `setPendingRepair(null)`. Actual viewport resize
  callbacks explicitly discard the pending proposal,
  so returning to a previous size cannot resurrect it.
  Other existing UI event handlers still invalidate
  stale pending repair actions.
- Added **4 focused regression tests** for valid
  source/scene/time, changing time, changed layer,
  changed viewport, changed DOT scene, determinism,
  source immutability and offline operation.
- The old T24-P `approveInfographicLayoutRepair` still
  recomputes and validates before any one-step Undo
  history commit. The AI route remains default-disabled.
- No `development` or `main` changes.

**Run locally — the source review is not a substitute for ESLint:**

```powershell
git pull origin feature/t24-infographic-scene-spec
npm run lint
npx vitest run tests/t24InfographicLayoutRepair.test.ts tests/t24InfographicRepairReviewPanel.test.ts tests/t24InfographicRepairReviewIntegration.test.ts
npx vitest run
npx tsc --noEmit
npm run build
git status
```

Expected if all checks pass: **1,104/1,104 tests across
91 files**, clean ESLint, TypeScript, production build
and Git status. These totals are *targets* pending local
verification and must not be marked GREEN until observed.
Then manually verify the actual browser preview and
responsive repair lifecycle. The older hydration warning
remains a separate issue.
