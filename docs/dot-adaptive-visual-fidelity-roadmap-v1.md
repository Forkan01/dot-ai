# DOT AI — Adaptive Visual Fidelity Roadmap v1

**Approved design direction:** October 25, 2026
**Owner decision:** Use a recognizable, structured **2D educational illustration** aesthetic built from DOT primitives. Do not replace DOT with photorealistic raster images; keep geometry editable, inspectable, animatable and identifiable at deep zoom.
**Anchor milestone:** E4-B3C-AG, based on the functionally accepted AF offline Explore focus/inspection (`10122e33c7af6df24e4fa92adb95877e49cea9bf`).
**Plan status:** AG passed Windows verification (3,291 tests passing, 2 skipped) and its Leaf Dot Illustration was positively reviewed at 100% zoom. AH's generic semantic recipe implementation passed Windows verification (25 focused tests, 3,316 passing + 2 skipped full suite), and representative desktop Dot Illustration previews of Rocket, Ringed planet, Flower and Neural network have all passed visual review. Mobile, accessibility and performance QA remain open; main Explore integration and camera-driven automatic fidelity are still separately approval-gated. Integration with the production Explore renderer remains separately approval-gated.

## The design rule

> **At a glance, a clean educational object. On inspection, visibly built from dots.**

This resolves the user's observation that sparse outlines are excellent for explaining DOT structure but can look too diagrammatic to immediately recognize a leaf, water droplet, flower, rocket or molecule. We favor **semantic 2D clarity**, not photographic realism, blur, or brute-force increases in dot count.

## Rendering tiers

| Fidelity level | Typical product context | Visual treatment |
| --- | --- | --- |
| **1. Dot Skeleton** | Introduction, object anatomy/structure, initial construction | Sparse original DOT particles; explicit dot ownership; no fictional connecting lines |
| **2. Dot Stroke** | Normal Explore focus, motion explanation | Medium-density, arc-length-spaced DOT particles arranged on intentionally authored contour/structure paths, with optional fine contour stroke |
| **3. Dot Illustration** | Deep inspection, more advanced Explore, polished teaching visuals | Denser dots only where informative, clean silhouette, coherent semantic subparts (e.g., veins/stem), restrained fill hints, not a flat image |

**Adaptive rather than indiscriminate:** Dot spacing and size may vary with viewing distance, learning intent, object semantics, path role (outer contour vs internal structure vs subtle detail), device capability and accessibility. Do not globally multiply particles without a purpose. The shape's important contours must remain readable at normal scale; its individual dots must remain visible at focus/deep zoom.

## Technical contract and guardrails

- **Semantic object first:** Keep object IDs, educational roles, scene transforms, graph relationships, teaching state and animation ownership independent of chosen rendering style.
- **Topology-aware geometry:** Store contours, stems, veins, branches and molecule bonds as separate path segments. NEVER draw one connecting polyline through an unordered flat list of particle coordinates.
- **Deterministic rendering:** Structured primitives generate dots reproducibly, from defined contours and sample spacing, without a second AI request or a raster intermediate. The pilot uses authored Bezier curves, rings and lines.
- **Backwards compatible:** Existing E1/AD/AE/AF validated scenes and DOT particle APIs continue to function unchanged. New fidelity metadata must have a stable fallback to the existing renderer and preserve selection, animation and undo behavior.
- **Performance budgets:** Per-object point caps, finite-coordinate validation, density calibration based on need, viewport and focus. Retain responsiveness on modest computers and phones; higher fidelity is not necessarily best at every zoom.
- **Educational integrity:** Complex objects should be instantly identifiable and scientifically labeled. High-detail diagrams may show subparts, but avoid pretending a 2D icon is an anatomical cross-section, exact molecular structure or dynamic physical simulation.
- **Access and motion:** Labeled object controls and keyboard navigation must survive style changes. Reduced-motion setting should preserve meaning even if animated dots are disabled.
- **Safety:** Untrusted AI never supplies arbitrary SVG/HTML/scripts. Geometry is generated from validated structured shapes. Do not access Google credentials, make further Gemini requests, or enable hidden billing in visual-fidelity work.

## First visual preference — Level 3 accepted

**October 25, 2026:** The user verified all 23 AG tests and the full 200-file suite (3,291 passing, 2 skipped), passed TypeScript/lint/build, and reviewed the Leaf comparison in the local browser. The user's feedback was that **Dot Illustration looks great**. In the comparison, the leaf used 85 Skeleton, 149 Stroke and 591 Illustration dots. Full verification evidence is in `docs/e4b3c-ag-adaptive-dot-fidelity.md`.

**Rendering preference (not yet a production setting):** Use Dot Illustration as the *leading candidate* for focused and deeper educational visuals; Dot Stroke for general-size readable silhouettes, transitions and reduced density; Dot Skeleton for teaching the DOT construction itself. Keep the mode tied to object semantics, viewing scale and learning purpose rather than simply raising dot count globally.

**Explicitly not completed:** The main Explore renderer has not switched its default, AF camera does not yet adjust fidelity automatically, and other objects/mobile/accessibility/performance still require direct browser evaluation. Changes to existing accepted source remain subject to separate approval.

## Staged implementation from current baseline

| Milestone | Scope | Acceptance gate |
| --- | --- | --- |
| **AG — Visual Fidelity Foundation** (accepted) | Topology-aware points and three fidelity modes, read-only leaf pilot | Functional and leaf desktop visual QA passed; additional release QA tracked separately |
| **AH — Semantic Rendering Recipes** (accepted) | Versioned semantic recipe compiler, Rocket, Planet, Flower, Neural network | Offline regression and four representative desktop illustrations reviewed; accessibility/hardware QA pending |
| **AI — Camera-Aware Fidelity** (accepted functionally) | Discrete Overview → Focus → Deep inspect camera and detail with semantic identity | Full offline tests and first Rocket Deep Inspect screenshot passed; further browser QA open |
| **AJ — Density & Performance Tuning** (accepted visual baseline) | Curvature-aware shared sample lattice, presets, contour highlight | 3,368-test regression and Rocket Desktop/Mobile comparison accepted; measured FPS not established |
| **AK — Opt-In Adaptive Explore Integration** (implemented; pending Windows QA) | New student-facing curated adaptive view reachable inside `/explore`, while preserving classic lessons | Legacy/default route and opt-in checks, full regression/build, desktop/mobile screenshots, no provider or scene mutation |
| **AL — Infographic Fidelity & Teaching Themes** (automated and representative desktop visual accepted; release QA ongoing) | Opt-in semantic DOT infographics on actual `/infographic` using validated T24 overlay contracts, AH named parts, AJ bounded density, and existing T24 themes/type | Full regression and classic route preservation; desktop/mobile screenshots; readable/high-contrast themes; release accessibility still open |
| **AM — Safe AI Visual Planning** (AM-B live pipeline passed; generated visual quality improvement pending) | Provider-neutral AI JSON plan validator over AH geometry, AJ budgets and T24 teaching overlays; synthetic new topics and explicit user-approved temporary scene preview | 30 focused offline tests, full regression, malformed output and scene-mutation rejection; later optional Gemini local adapter with separate quota safeguards |

## Explicit AG scope and limitations

AG implements a **limited v1 experiment**, not yet the mature adaptive scene renderer:

- A pure `lib/dotVisualFidelity.ts` compiles existing accepted photo-glyph identities to three read-only fidelity alternatives, using **separately authored geometry** and fixed per-mode point spacing; it does not yet estimate curvature or vary density continuously with camera distance.
- The illustrative leaf uses two curved blade contours, original dot-style stem and veins, secondary detail strokes, and optional sparse interior point fill. Other glyphs use meaningful contours/rings/droplet/bonds/roots; this does not certify biological drawing fidelity of all future objects.
- A standalone `/ag-preview` React gallery lets the learner compare styles on the same semantic object. It does **not** modify `/explore`, AF's camera, saved project structures, or the live Gemini transport.
- A visual sample is not the same as a production-quality adaptive teaching renderer. A follow-up milestone must connect the accepted style engine to the primary Explore UI, with explicit approval.

## AI milestone implementation status (October 25, 2026)

**E4-B3C-AI — Camera-Aware Adaptive DOT Fidelity** is implemented as an isolated offline preview on branch `feature/e4b3c-ai-camera-aware-fidelity`. **Windows functional verification passed** (25 focused tests, 202/202 test files, 3,341 passed with 2 skips, TypeScript/lint/build successful); the first Rocket-hull Deep Inspect desktop screenshot showed Dot Illustration with 598 points at 1.58×. Broader camera transitions, mobile/keyboard/reduced-motion and performance QA remain open. The prototype composes AF-style camera positioning and AG/AH semantic visual tiers via a pure state model, without changing the accepted AF camera, AG renderer, AH schema, main Explore UI or Gemini transport.

- Overview → Skeleton at 1×; selecting any named AH object part → Dot Stroke and centered camera; Deep Inspect → Dot Illustration and closer camera.
- Maintains stable part IDs and curated teaching text across all tiers; precompiled DOM layers crossfade without rerunning model APIs or mutating scenes.
- Explicit keyboard controls, labeled fallback buttons, mobile-stacked inspector and `prefers-reduced-motion` fallback.
- Guarantees deep zoom is closer than focus even when a part spans most of the scene. Zoom caps and the same detailed geometry bounds drive all camera centers.
- This is **discrete focus-state level of detail**, not continuous camera-distance-driven sampling or an arbitrary AI-generated recipe pipeline.
- Before acceptance, require full Windows regression, build, browser shots in all three tiers, and verify source-only changes are limited to new AI files plus this roadmap note.

**Next, after acceptance:** AJ covers density/performance tuning; future explicit approval is still required to integrate camera-aware fidelity into the primary student Explore workspace. Any renewed Gemini call requires a fresh one-request authorization.

## AJ milestone implementation status — October 25, 2026

**E4-B3C-AJ — Adaptive Dot Density & Performance** is implemented as a new isolated **offline** preview on branch `feature/e4b3c-aj-dot-density-performance`. **Windows automated verification passed** on October 25, 2026 (27/27 AJ tests, 203/203 test files, 3,368 passing, 2 skipped, clean TypeScript/lint/build and Git); **Rocket Deep Inspect desktop/mobile screenshot visual acceptance passed** (1,191/3,600 Desktop dots and 316/1,100 Mobile dots), while comprehensive accessibility, reduced-motion and measured performance QA remain pending. Previous E4-B3C-AF–AI code and the actual student Explore/Infographic engines remain frozen. See `docs/e4b3c-aj-dot-density-performance.md`.

- Uses one deterministic, curvature-weighted master sample per independently authored semantic path, with preserved sharp corners, endpoint anchors and progressive nested subsets at three fidelity levels.
- Provides strict per-active-scene DOT caps: Desktop 3,600, Balanced 2,000 and Mobile 1,100, with automatic selection from viewport width and manual quality comparison controls. These are **render quality limits, not proven frame-rate benchmarks**.
- Reuses AI's accepted semantic camera for part focus, but improves transitions by retaining shared dot coordinates and keeping at most two SVG fidelity layers mounted during crossfade.
- Replaces the normal selected-part rectangular outline with a contour-based highlight while retaining visible keyboard focus and increasing the readability of nonselected contextual objects.
- Includes a responsive preview, reduced-motion styling and **27/27 passed** focused offline regression tests; all Windows functional gates passed. Mobile accessibility tests, browser screenshots and performance measurements remain pending.

**Integration gate remains unchanged:** Do not automatically promote AJ into `/explore` or saved scene schemas. Do not make further Gemini requests under the consumed previous one-shot authorization. Later production integration requires explicit approval and validation on low-end hardware.

## AK milestone implementation status — October 25, 2026

**AK — Opt-In Adaptive Fidelity Integration for Student Explore** now implements a first **route-level** production-path integration on `feature/e4b3c-ak-explore-adaptive-integration`; **its corrected Windows regression passed** October 25, 2026: 24/24 AK tests, all 204 test files, 3,392 passed and 2 skipped, typecheck/lint/build and Classic/Adaptive localhost HTTP checks green. All 17 initial synchronous-SSR failures were resolved by an AK-only compatibility patch; actual desktop student-facing Rocket Overview (246 dots, 1.00×) and Rocket-hull Deep Inspect (1,191/3,600 dots, 1.58×) screenshots have also passed visual review. Live interaction, mobile, keyboard, reduced-motion and performance sign-off remain pending. It does not claim to have rewritten or integrated AJ into the old `SolarSystemCanvas` rendering loops.

- The established `/explore` default continues to render the **original StudentExplore** (Sun/Earth and circuit lessons). Only an exact explicit `/explore?experience=adaptive` opt-in mounts the new student-facing AH/AI/AJ adaptive DOT visual learning experience. Each mode provides a direct link to the other.
- Four curated semantic recipes are available through the real student navigation and `/explore` route, with the accepted AJ device budgets, AI focus camera and depth-aware LOD plus contour-based selection.
- Existing scene schema, approved visual move/undo, editor, provider adapter, transport and previous AF–AJ implementation files are untouched. The only intentional old application-file edit is the small `app/explore/page.tsx` route entry point; all other functional AK code is added separately.
- **24/24 offline regression tests passed**, including explicit synchronous Classic Explore SSR checks. Next.js Promise-based URL selection is resolved in a separate async child; previously failed E1/E2/T25 assertions also now pass in the full **3,392-test green regression**. Freeze functional source and obtain remaining browser UX/accessibility sign-off before full AK acceptance.
- **Further integration remains future and separately approval-gated:** adapt historical Explore scene objects to semantic recipes and optimize the existing `SolarSystemCanvas` pipeline, instead of indefinitely keeping two scene systems. Do not silently replace the classic renderer.

## AL milestone implementation status — October 25, 2026

**E4-B3C-AL — Infographic Fidelity & Teaching Themes** has been implemented on isolated `feature/e4b3c-al-infographic-fidelity-themes`; **Windows automated verification and corrected desktop visual baseline passed October 25, 2026 (3,420 passed, 2 skipped, 205 files, green TypeScript/lint/build; Paper and Midnight desktop evidence), while mobile/accessibility and full release QA remain open**. The default student `/infographic` keeps the original T24/T25 Canvas and editor unchanged. Only the exact `?experience=semantic` opt-in accesses the new student-facing, read-only, curated semantic infographic experience. See `docs/e4b3c-al-infographic-fidelity-themes.md`.

- A new pure compiler maps **four AH domain objects** and their part descriptions onto a strictly validated **T24 `DotInfographicLayerV1`** with panels, labeled explanatory steps, primitive references and learning-order links. The relationship order is pedagogical, not a misleading physical process.
- The opt-in UI renders actual **AJ bounded DOT particles** in one SVG illustration, synchronizes selected semantic part highlights and explanatory HTML step cards, offers Outline/Detailed and Desktop/Balanced/Mobile density profiles, and applies **existing validated T24 Midnight/Paper/High-Contrast themes and responsive typography**.
- New source is limited to AL-specific files and the **synchronous default** `app/infographic/page.tsx` entry-point switch. Its async request selector is a separate child, following the AK compatibility correction that restored legacy SSR regression tests. The T24/T25 existing student canvas, persistent project editing and past AF–AK implementations are frozen.
- **28/28 focused AL tests** and all **205/205 test files** passed locally: **3,420 passing, 2 skipped**, clean TypeScript, ESLint, production build and Git. The screenshot-proven large empty left-panel gaps were traced to CSS unitless `line-height` multiplication and corrected by explicit `px` units. A refreshed desktop Midnight-theme Rocket screenshot confirms compact title/description/illustration placement; Paper theme and named fins highlighting were also positively reviewed. **Functional and representative desktop layout baseline accepted/frozen**. Full browser keyboard, mobile and reduced-motion accessibility and measured performance QA remain open. Full integration into T24's saved `MultiObjectScene`/Canvas2D editor is a different, future approval-gated step.

## AM milestone implementation status — October 25, 2026

**E4-B3C-AM — Safe AI Visual Planning** initial offline pilot is implemented on `feature/e4b3c-am-safe-ai-visual-planning`; **Windows automated and representative Water Cycle desktop preview acceptance passed October 25, 2026; remaining manual QA is open**. See `docs/e4b3c-am-safe-ai-visual-planning.md`.

- A **new exact-schema validation boundary** accepts one bounded JSON visual plan, validates AH versioned semantic paths and IDs, maps complete part descriptions into T24 `explains` and reading-order `flows-to` links, and compiles using existing AJ responsive particle budgets. Reject malformed, extra-field, executable, unbounded and unknown-reference data before any DOT render.
- Two new **synthetic AI-shaped** topics (water cycle and an illustrative open-switch electric circuit) test generalization beyond the accepted four AH fixtures; neither originated from Gemini and neither is automatically fact-checked.
- A new isolated `/am-preview` read-only student lab lets a reviewer inspect a JSON draft, explicitly **validate**, and then separately **approve a temporary SVG scene**. Draft edits and Revoke withdraw approval. Browser or project persistence is untouched.
- **30/30 focused tests passed** with **206/206 files green, 3,450 passing and 2 skipped** on Windows; TypeScript, ESLint and production build passed, Git clean, and `/am-preview` returned HTTP 200. User screenshots confirm safe pre-validation → explicit reviewed/approved state → **1,312/3,600 DOT-point** Water Cycle illustration with teaching inspector. **AM-A functional and representative desktop visual baseline accepted**; electric-circuit, malformed JSON, revocation, mobile, keyboard, theme and accessibility checks are still open.
- The user welcomes **real Gemini API use when necessary**. No provider call was required for this first schema/security gate. A subsequent local-only Gemini transport can return strictly bounded output to the same validator while safeguarding the user's Windows credential and quota. No global automatic provider enablement, AI-generated scene writes, or production integration is included in this phase.

## AM-B real Gemini proposal bridge — October 25, 2026

**Windows offline and first human-triggered live Gemini → DOT preview acceptance passed October 25, 2026; illustrative quality gate pending:** isolated branch `feature/e4b3c-am-b-local-gemini-planner`, based on accepted AM-A. See `docs/e4b3c-am-b-local-gemini-planner.md`.

- New Windows-only native PowerShell Gemini generator supports a keyless and networkless `Status` and `SelfTest`. `LiveOnce -Topic "..."` is explicitly human-authorized in a real interactive terminal after warning of potential quota/billing. No provider request has been launched by the developer tools.
- Fixed model `gemini-3.5-flash-lite`, fixed Google HTTPS endpoint and saved Windows Credential Manager key target. Fixed JSON request schema/prompt guidance with one attempt, no automatic retries, redirects, tools or invisible auto-dispatch. Generated response is saved solely as an **untrusted OS-temp JSON file**, never as an accepted or persisted DOT project. The existing AM-A full validation and human temporary-preview gate remain mandatory.
- **24/24 AM-B offline security/transport tests passed** on Windows, including keyless `Status` and native C# `SelfTest`. Entire suite **207/207 files passing with 3,474 passing and 2 skipped**; TypeScript/lint/build were green with no changes to their code paths, Git clean. A single case-sensitive test fixture typo was corrected test-only, then rerun successfully. The user has since completed **one real interactive `LiveOnce` call** (HTTP 200, 661 prompt tokens, 1,125 output tokens, 1,786 total) and the returned bicycle-brake JSON passed AM-A validation. Four semantic steps and a **188/2,000-dot** temporary preview rendered after explicit approval; no scene was saved. **Technical pipeline passed, but the sparse ellipse/line/triangle/circle illustration lacks a recognizable bicycle brake arrangement and is not visually accepted.** Quality checks must assess spatial coherence and mechanical/educational fidelity in addition to schema validity; simply raising the dot count is insufficient.
- Existing AM-A app UI and previous AF–AL implementations are **untouched**, all previous Gemini scripts and Next.js APIs remain frozen. A seamless browser-triggered provider integration needs a later, separately reviewed localhost authorization/CSRF/spending design.

## Evaluation criteria

1. **Recognition:** At 100% zoom, can an unfamiliar learner distinguish the sun, leaf, roots, water, CO₂, oxygen and symbolic sugar without reading all labels?
2. **DOT identity:** At focus/deep zoom, are the points clearly inspectable as the object's construction medium?
3. **Contour correctness:** No unexpected strokes between separate leaf blades, roots, atoms, or unrelated objects; dot paths do not cross text panels.
4. **Meaningful density:** More detail should reveal actual structure, not simply increase computational cost; each tier has bounded dot counts.
5. **Semantic stability:** Same object ID and teaching data across all tiers; no manual scene mutation or provider calls just to change rendering mode.
6. **Practical rendering:** No clipped shapes at regular zoom, reasonable desktop/mobile readability and graceful reduced-motion behavior.

## Change-control rule

Do not modify previously accepted DOT development source unless the user separately approves a specific integration. AG begins as new files on a new feature branch. Tests and screenshots establish whether it is ready to become a reusable rendering subsystem.
