# DOT AI — E0 Explore-First Checkpoint & Engine Audit v1

**Status:** E0 accepted — local checkout, clean branch and checkpoint commit verified by user (2026-10-18).

## 1. Decision and scope

The user explicitly accepted **T25-B4** after six compact browser checks and requested **E0 — Explore-First Development Strategy**. All T25 features developed to date are preserved. From E0 onward:

- **Explore Mode is the sole active product development priority** until Explore v1 is verified.
- **Infographic Mode is paused**: preserve T24 components, semantic infographic envelopes, tests and the `/infographic` route. Fix blocking regressions only; do not add new features during Explore-first execution.
- **Studio/Presentation is paused**: preserve `/studio`, `DotWorkspace`, shape morph/editor, timeline, existing persistence and tests. No new Studio features.
- **No new T25-B5/T25-C/T25-D features** are started. No unrequested merging to `main` or `development`, database, deployment, provider integrations, new packages or paid API usage.
- No DOT particle or Canvas2D renderer rewrite. Build on existing validated objects, animations, and safe explicit-change boundaries.
- Keep student UI minimal: one visual learning canvas, a compact inspector, a single prompt entry and advanced authoring hidden/paused. **Do not confuse the long-term illustration of interior views with an existing 3D engine or physics simulation.**

## 2. Immutable accepted checkpoint

- Accepted parent branch: `feature/t25-b4-undo-approved-move`.
- Last accepted B4 commit: `59748487b0c7e81ea5db6accea2edc5f4b5cc9a7` (B4 acceptance documentation, source unchanged after passing run).
- New isolated E0 branch: **`feature/e0-explore-first-audit`**, created from the accepted B4 branch. The E0 branch retains every earlier feature and test. No merge or deployment performed.
- User-observed verification before E0: **40/40 focused**, **1,594/1,594 full tests over 119 files**, ESLint, TypeScript, optimized Next.js **16.3.5** build, clean synchronized Git; user-confirmed six browser acceptance checks. E0 audit alone does **not** constitute an additional local test run.
- Stack confirmed by `package.json`: Next.js 16.3.5, React 19.2.8, React DOM 19.2.8, TypeScript, Tailwind 4 and Vitest 4.1.11. No new dependency required for E0/E1 planning.

## 3. Source-backed engine inventory

| System | Actual existing source and capability | Explore-first consequence |
| --- | --- | --- |
| Particle primitives | `lib/dotEngine.ts` defines dots with stable IDs, current pixel X/Y and target X/Y; built-in dot/line/circle/square/triangle target primitives in `lib/visualObjects.ts`. | **Reuse** dot-to-dot movement; do not replace with static images. |
| Semantic object scene | `lib/visualObjects.ts` provides immutable identifiable object descriptions; `lib/multiObjectScenes.ts` validates scenes and distinct per-object dot groups; `lib/sceneEditor.ts` supports the shared editable scene contract. | **Reuse**, then extend Explore teaching metadata separately and compatibly instead of changing the old shape contracts gratuitously. |
| DOT scene sample | `lib/solarSystemPreview.ts` constructs one built-in **Sun (64 dots) + Earth (36 dots)** demonstrator; stable IDs and separate groups, on a normalized 2D canvas. | Keep as regression fixture; **not** evidence of arbitrary subject/inside-view generation. |
| Matching and transitions | `lib/particleMatching.ts` provides a one-to-one Hungarian assignment (O(n³)) suitable for the current 100-dot demo; `lib/dotTransition.ts` provides timed/eased transition snapshots; `lib/animationLoop.ts` has the animation-frame loop. | Keep stable particle identity and smooth movement; **assess performance before scaling to complex many-dot scenes**. |
| Rendering | `lib/multiObjectRenderer.ts` renders validated dots to Canvas2D without mutating motion data. `components/SolarSystemCanvas.tsx` owns the actual canvas, live scene refs and movement transitions. | One underlying renderer; avoid duplicate scene DOM, extra canvas or extra animation loops. |
| Interactions | `lib/objectInteraction.ts`, `lib/previewPointerInteraction.ts` and `lib/studentCanvasViewport.ts` support object hit testing, selection/drag, camera zoom/pan/frame/reset, transformed pointer positions. | **Reuse** for E3; guard drag, selection, camera and changes against stale state. |
| Object properties | `lib/objectProperties.ts` reads canonical selected properties and validates target-only edits while preserving owning groups/dot identity. | Existing edit and animation path is authoritative. |
| Student Explore UI | `app/explore/page.tsx` mounts `components/StudentExplore.tsx`; `lib/studentExploreLearning.ts` validates live selected objects/properties and supplies Sun/Earth-specific authored teaching copy with a generic shape fallback. | **Main E1 gap:** replace the fixed teaching/demo coupling with a reusable validated scene + pedagogical model, retaining current behavior. |
| Local follow-up and consent | `lib/studentSceneFollowUp.ts` (scene fingerprint), `lib/studentVisualFollowUpProposal.ts` (read-only proposal), `lib/studentVisualMoveApproval.ts` (explicit consent/live revalidation) and `lib/studentApprovedMoveUndo.ts` (one-step undo). | Accepted B1/B2/B3/B4 safety and UX behavior are invariants; continue test-first. |
| Student entry and navigation | `components/StudentHome.tsx` has a simple prompt, currently allowlists Sun/Earth/motion rather than answering arbitrary prompts; `components/StudentNavigation.tsx` holds Home/Explore/Infographic links. | E5 may refine prompt-first UI, but **do not advertise general AI topic coverage now**. |
| Existing AI plumbing | `lib/aiCommandAdapter.ts` validates untrusted bounded AI-to-DOT commands; `lib/aiClientPlan.ts` uses the existing `/api/ai/plan` endpoint as a local client for proposal transport. | **Preserve** but do not assume active real-model generation. E4 provider/cost integration needs a separate explicit authorization gate. |
| Preserved Infographic / Studio | `app/infographic/page.tsx` renders `StudentInfographic` / T24 preview; `lib/infographicScene.ts` has a versioned additive semantic envelope; `app/studio/page.tsx` renders `DotWorkspace`. | Do not delete, refactor or feature-expand during Explore-first phase; keep regression coverage. |

### Observed product gap vs ultimate vision

**Existing:** a working particle-backed **2D** object explorer, Sun/Earth authored illustration, live selection/properties, zoom/pan/drag, deterministic local follow-up, preview → user consent → applied move → one-step undo, alongside separately working Infographic and Studio routes.

**Not established by the current audit:** a reusable catalog of rich Explore topics and scenes, generic authored explanatory anatomy/inside views, relation-aware teaching objects and viewpoint transitions, actual physics simulations, 3D interior geometry, automatic generation of arbitrary educational concepts, large-scene performance guarantees, general purpose natural-language scene creation, or production-grade real-model API usage.

**Main architectural concentration risk:** `components/SolarSystemCanvas.tsx` is approximately **1,808 lines** and combines canvas, pointer, timeline, editor, legacy and student command pathways. In E1, isolate new scene/lesson configuration through **additive** modules and optional props instead of adding more large feature-specific effects or forking the renderer. Validate no stale React snapshot can override the live canvas state.

## 4. Explore-first execution sequence (E1–E6)

1. **E1 — Verify and generalize Explore foundations.** Begin with a backward-compatible **Explore Scene / Lesson Contract v1**: a validated educational scene fixture containing canonical objects plus semantic learning metadata (ID, display name, roles, explanations, relationships, supported view and motion). Keep renderer data independent of teaching text. Provide at least the existing Sun/Earth fixture as an exact-regression case plus one additional nonastronomy *offline* lesson as an E1 proof of reusability. Define/verify safe loading, IDs, selection properties, dot-group ownership, unsupported/invalid lessons and no extra canvases. **Write RED tests first**; user verifies RED locally before GREEN. Avoid real AI at this stage.
2. **E2 — Complete Explore-mode capability gaps.** Using accepted E1 contracts, add structured object grouping / validated viewpoints or meaningful inside-view representations where supported, deterministic animations and state-to-state explanation choreography. Do not claim actual 3D, real physics, or arbitrary generation. Choose one inspectable concept at a time.
3. **E3 — Learner interactions.** Progress from selected object to more explicit inspect/pick/zoom, guided focus, pause/play, simple educational controls and safe context-aware follow-ups. Reuse existing camera, transition and approval/Undo machinery; mobile/keyboard/reduced-motion QA.
4. **E4 — Controlled AI integration (only after explicit budget/provider consent).** Plan and evaluate server-side provider-agnostic AI-to-validated-Explore-contract conversion with strict schema, prompt injection/output validation, refusal/fallback, quotas, secrets server-side, request caps and observable costs. Until separately authorized, use deterministic offline fixture/planners with **zero new paid model calls**.
5. **E5 — Minimal Explore-first product UI.** One clean visual workspace plus one prompt input and selected-object inspector. Move advanced creation controls behind existing Studio entry; keep Explore approachable for students. Responsive, keyboard accessible, reduced motion and status transparency.
6. **E6 — Explore v1 integration, performance, acceptance.** Full Vitest, lint, TS/build, real-browser tests for multiple distinct concepts, interactions, semantic accuracy and animation; tests for regressions in preserved Infographic and Studio. User accepts Explore v1 **only** on demonstrated evidence.

The E1–E6 milestones are a **proposed technical refinement of the previously agreed phase labels**, not authorization to silently implement them all. Each must pass RED → GREEN → full regression → browser acceptance separately.

## 5. E0 acceptance checklist and safe local handoff

- [x] T25-B4 accepted with user browser verification and 1,594-test GREEN.
- [x] Separate E0 branch created from accepted B4; no merge, provider, dependency or deployment.
- [x] Read actual code for core renderer/engine, transitions, scene model, interactions, Explore UI, lesson model, AI adapter, Home and paused routes.
- [x] Identify preserved contracts, product gaps, risks and proposed E1-first acceptance boundary.
- [x] User fetched E0 and verified a clean, synchronized local checkout.
- [x] User proceeded from the audited E0 checkpoint to begin E1 preparation.

PowerShell:

```powershell
git fetch origin
git switch --track origin/feature/e0-explore-first-audit
git status
git log -1 --oneline
```

If a local E0 branch already exists, switch to it and `git pull --ff-only` instead of `--track`. The E0 branch has **audit/docs only**; the trusted passing baseline is the accepted B4 test run. An E1 feature branch will be opened only after E0 sign-off, with E1 spec plus intentionally failing tests first.

## 6. Progress reporting

T25-B4: **100% user-accepted**. E0: treat source audit/doc completion separately from local checkout and acceptance (the latter is pending). The **overall Explore v1 percentage is not empirically measurable yet** because E1–E6 have not been tested or scoped to a stable work denominator; do not invent a global product-completion percentage.

## October 18, 2026 — Local E0 checkpoint verified

User ran `git fetch origin`, checked out tracking branch `feature/e0-explore-first-audit`, confirmed `git status` reported **working tree clean and synchronized**, and `git log -1 --oneline` reported exactly **`73135c1 docs(E0): clarify gated AI phase heading`**. E0 checkpoint is **100% accepted**. Begin isolated E1-A **validated offline Explore lesson contract** RED testing; E1-A is a submilestone of E1 and does not yet modify working Explore UI or renderer. Infographic and Studio remain preserved and paused. No merge, deployment, API payments or dependencies.
