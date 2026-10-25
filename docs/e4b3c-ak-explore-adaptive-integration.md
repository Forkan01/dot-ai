# E4-B3C-AK — Opt-In Adaptive Fidelity Inside the Student Explore Route

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-ak-explore-adaptive-integration`
**Frozen baseline:** AJ complete desktop/mobile screenshot acceptance, commit `b4f27f71a9e419ee5ac6d83e91f33e8ceb453237`.
**State:** **AK automated functional verification PASSED on Windows October 25, 2026** after SSR compatibility patch: 24/24 focused tests, all 204/204 test files, 3,392 passed and 2 skipped; `npx tsc --noEmit`, ESLint, Next.js production build, Classic/Adaptive localhost HTTP 200 and clean Git. Earlier 17 synchronous-SSR regressions are resolved. Rocket Overview **and Rocket-hull Deep Inspect** desktop screenshots reviewed; **mobile, keyboard, reduced-motion and complete interaction sign-off PENDING.** No Google Gemini requests.

## Purpose and integration boundary

The user approved the milestone to move the accepted AG/AH/AI/AJ concepts into the **actual DOT student Explore route**, while preserving existing production lessons and provider authorization boundaries. Inspection showed that the established `StudentExplore` is a separate ~60 KB component with a live `SolarSystemCanvas` and currently curated **Sun/Earth and circuit** lessons. The AH recipes are separate **Rocket, Ringed planet, Flower and Neural network** data. Replacing the live renderer or pretending the two data models are already identical would be risky.

Therefore, AK implements **Phase 1 of Explore integration**: a learner-oriented, explicitly opted-in adaptive experience **on the real `/explore` route**, using the approved semantic recipes/camera/density modules. **The original `/explore` remains the default and the original `StudentExplore.tsx` is completely unchanged.** This is a true route-level integration, not yet a replacement of the old canvas or a universal converter between historical lesson formats.

## What changed

- `app/explore/page.tsx`: the **only pre-existing application source file changed**. The synchronous default entry returns Classic Explore when no route props are supplied (including existing synchronous SSR tests); for real Next.js requests, it mounts the separate async AK selector. Only the exact `experience=adaptive` token activates the opt-in. Old `?topic=...` URLs and duplicate/unknown experience values retain the existing lesson.
- `components/AkExplorePageSelector.tsx` (new): holds unchanged `StudentExplore` inside a synchronous Classic wrapper and resolves Next.js 16 Promise-valued URL parameters separately without breaking the old SSR testing contract.
- `components/AkStudentAdaptiveExplore.tsx` (new): a compact student-facing React Explore screen that reuses `StudentNavigation`, AH curated learning objects, the AI semantic camera and focus reducer, AJ curvature-aware nested point budgets, the original authored part meanings, accessible part selection, camera focus, Deep Inspect and overview navigation. Responsive auto profile uses hydration-safe `useSyncExternalStore`, with optional explicit quality preset override.
- `app/explore/ak-explore.css` (new): scoped transition/contour-focus/keyboard-visible CSS and reduced-motion fallback, without changing global student styles.
- `tests/e4b3cAKExploreIntegration.test.ts` (new): **24 new focused offline tests** for default/classic and exact opt-in route selection, real SVG DOT markup, semantics, camera, presets, mobile/accessibility source contracts and provider/legacy isolation.
- `docs/e4b3c-ak-explore-adaptive-integration.md` (new): this acceptance checklist.
- `docs/dot-adaptive-visual-fidelity-roadmap-v1.md`: documentation-only development status update for Phase 1 versus later scene-engine integration.

## Product behavior

Open `/explore` to reach the prior Sun/Earth/circuit product unchanged. A small `Try adaptive DOT objects` link opens `/explore?experience=adaptive`, rendering a real student-oriented Explore page with shared top navigation, four topic pills, interactive DOT SVG, 3 depth buttons and a minimal teaching inspector. The adaptive page provides `Classic Explore lessons` to reverse the opt-in.

Workflow: (1) whole-object overview showing sparse DOT Skeleton; (2) selecting one labeled semantic part centers the AI camera and displays AJ Dot Stroke; (3) choosing Look closer switches to AJ Dot Illustration with closer camera and authored details; (4) changing object or returning to overview clears focus appropriately. Camera transforms come from AH detailed part bounds, while rendered dot sets follow AJ's deterministic curvature-aware budgets. The object part IDs and educational explanations remain stable.

Interactive selection is available via labeled HTML buttons and keyboard-accessible SVG hitboxes; normal selection emphasis follows authored contour paths rather than drawing a persistent selected rectangular box. Viewport selection defaults to Desktop on widths >=1150px, Mobile <=620px, Balanced otherwise. The profile override is local only. Reduced-motion CSS disables focus movement and layer animation.

**This is not yet:** an arbitrary user topic search, the Gemini AI interface, AI-produced 2D recipe generation, a general transformer for every historical DOT scene, a replacement for `SolarSystemCanvas`, or persistence of these demonstrations. The production decision to migrate the original lesson renderer or adapt its existing scene schema remains gated by a separate future milestone.

## Acceptance criteria and Windows commands

Stop current dev server with Ctrl+C, then run from AJ:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-ak-explore-adaptive-integration
git status
npx vitest run tests/e4b3cAKExploreIntegration.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected after AK SSR correction, NOT yet verified:** **24** focused AK tests; full suite **3,392 passed + 2 skipped** across **204** test files; TypeScript/lint/build green, clean worktree. Because `app/explore/page.tsx` reads server search parameters, its build route may now be dynamic (`ƒ /explore`) rather than the former static prerender; this is expected, not automatically a regression. Existing pages and API routes should remain listed. Follow actual Windows output and troubleshoot any failures narrowly in AK's new files and the one approved entry-point edit.

Start localhost:

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

### Browser QA (100% browser zoom)

1. Visit `http://127.0.0.1:3000/explore?topic=sun-earth-motion` and `/explore?topic=circuit-components`. Confirm old scenes and teaching controls still work, selection/camera and visual approval/undo unchanged. This is vital.
2. Visit `http://127.0.0.1:3000/explore` and find `Try adaptive DOT objects`. Click it; verify URL is `/explore?experience=adaptive` and the learner-facing scene is a DOT recipe, not the old development lab.
3. Select Rocket → Viewing window (or Rocket hull) → Look closer. Confirm part meaning stays correct, scene zoom increases, more dots appear, object remains recognizable and outline emphasis follows contours.
4. Select Flower, Ringed planet and Neural network. Verify meaningful part labels, no accidental new visual links, and a stable 'Return to overview' behavior.
5. Resize Chrome to ~390px or use device emulation. Compare Auto / Desktop / Mobile presets, ensuring counts respect 3,600 / 2,000 / 1,100 active DOT cap, buttons wrap, inspector stacks and no horizontal overflow.
6. Tab, Enter, and Space across SVG hit regions and fallback buttons. Verify focus outline; test reduced-motion preference—camera changes must occur without animation.
7. Click `Classic Explore lessons` to confirm default learner scene returns. Open a malformed `?experience=...` to confirm strict fallback.

Provide screenshots of the new `/explore?experience=adaptive` **Deep Inspect** view and, ideally, a classic `/explore?topic=circuit-components` view. Manual accessibility/performance and overall design sign-off are separate from automated tests.

## Security and source-freeze rules

AK makes no OS credential reads, Gemini requests, billing actions, API handler changes, external deployments, scene writes, automatic moves or undo changes. The original scene renderer and accepted AF–AJ modules are unmodified; only the existing `app/explore/page.tsx` is intentionally amended as a strictly allowlisted entry point. Do not merge to other protected branches or replace classic Explore without a separate explicit approval.


## First Windows verification, regression and corrective patch — October 25, 2026

User-supplied PowerShell transcript: clean checkout of AK; focused **23/23 tests passed**, TypeScript passed, ESLint passed, production build passed with dynamic `ƒ /explore` and no other route regressions. Both `/explore` and `/explore?experience=adaptive` served HTTP 200; the screenshot of the actual adaptive URL showed Rocket in Overview at **246 dots, 1.00× zoom** with a readable student inspector and existing DOT navigation.

However, the first full regression reported **192 of 204 files passing, 12 files failing; 3,374 passing, 17 failing and 2 skipped tests**. All 17 failures were React `renderToStaticMarkup(createElement(ExplorePage))` calls in older E1/E2/T25 test suites. The async `export default async function ExplorePage` suspended where historical tests expect an immediately renderable classic SSR page. These failures did not establish deleted lesson controls; the new route's async boundary broke the prior *synchronous SSR component contract*.

### Narrow AK-only correction

- New `components/AkExplorePageSelector.tsx`: separates a synchronous `AkClassicExplore` wrapper (containing the unchanged existing `StudentExplore` and the opt-in link) from a Next.js 16 request-scoped async `AkExplorePageSelector` that awaits the Promise-valued search parameters and accepts only the literal `experience=adaptive` token.
- Updated `app/explore/page.tsx`: the default export is synchronous again and accepts omitted props for existing direct SSR usage. An actual Next.js request still passes a Promise-valued searchParams and mounts the async server selector as a child. Default/classic mode still has the original one-canvas component; adaptive remains opt-in.
- Updated `tests/e4b3cAKExploreIntegration.test.ts`: expanded focused suite to **24** tests; explicitly verifies synchronous classic `renderToStaticMarkup` with canvas, Move Earth, inspector and relationships; tests the async helper independently and strict route allowlist.
- The accepted `StudentExplore.tsx`, all existing regression tests, legacy canvas and scene logic, AH/AI/AJ engines, and Gemini/native transport remain unmodified.

**Current status:** This is a committed correction, **not yet a verified pass**. Rerun the focused 24 tests, all 204 test files and build on Windows. Expected if successful: **3,392 passed and 2 skipped across 204 files**, plus TypeScript/lint/build green and clean Git. Treat the actual output as authoritative. Check both Classic Explore's live canvas and Adaptive Explore's route after rerun.


## Post-correction Windows regression acceptance — October 25, 2026

The user pulled `22eb827..e0c94dd` on `feature/e4b3c-ak-explore-adaptive-integration` and shared a new clean verification log. This is authoritative local Windows evidence after the asynchronous selection boundary was separated from the synchronous Classic Explore export.

| Gate | Actual observed result |
| --- | --- |
| Focused AK regression | **24/24 passed** in `tests/e4b3cAKExploreIntegration.test.ts` |
| Full Vitest regression | **204/204 test files passed; 3,392 passed, 2 skipped** (3,394 total); **0 failed** |
| Previously failing E1, E2 and T25 SSR tests | **17/17 recovered**; no remaining suspended synchronous renders |
| TypeScript | `npx tsc --noEmit` passed |
| ESLint | `npm run lint` passed, no lint warning/errors |
| Next.js | `npm run build` passed: Next.js 16.3.5 compiled and generated 15/15 static pages; Explore correctly remains a dynamic `ƒ /explore` route |
| Browser server | `npm run dev -- --hostname 127.0.0.1` ready; both `/explore` and `/explore?experience=adaptive` returned HTTP **200** |
| Git | On exact tracked AK feature branch, **working tree clean** |

A nonfatal Vite/Vitest future native config-loader warning remains (ESM loaded as CommonJS); unrelated to AK's app or tests. Its presence does not invalidate the successful test run.

**Disposition:** Accept and freeze AK's **automated functional and legacy route compatibility baseline**. Do not claim completed UX/accessibility/performance signoff. Previously supplied desktop Chrome screenshot verified the **Rocket Overview** at **246 dots, 1.00×**, real DOT student navigation, and an explanatory inspector. A complete route-level Deep Inspect with selection + return, mobile/narrow viewport layout, keyboard/Enter/Space and reduced-motion manual check are still required for complete visual milestone acceptance. The tests verify structural behavior and boundaries, but cannot establish all lived interactions.

**Source freeze:** This evidence update is documentation-only. No application component, original Classic scene renderer, approved move/undo controls, prior AF–AJ logic, provider/Gemini transport or OS credential stores are changed.


## AK Rocket Deep Inspect desktop review — October 25, 2026

The user provided a desktop Chrome screenshot from the **actual student-facing** `http://127.0.0.1:3000/explore?experience=adaptive` route with the mode `DEEP INSPECTION` and semantic part `Rocket hull` selected. This complements the earlier 246-dot, 1.00× Rocket Overview screenshot.

| Visual property | Screenshot observation |
| --- | --- |
| Actual route | `/explore?experience=adaptive` — not a standalone AJ/AI preview |
| Mode / selection | `DEEP INSPECTION`, `Rocket hull` |
| Density | **1,191 dots / 3,600 Desktop budget** |
| Camera | **1.58× zoom** |
| Rendering | Recognizable pointed rocket hull, interior dots and center structure; rocket window and fins remain visible but less emphasized; no old tall rectangular selection outline |
| Inspector | Shows `Rocket hull`, the matching simplified body/payload educational explanation and the caveat that this is an illustrative diagram rather than an anatomical/physical simulation |
| Return controls | `Back to object focus` and `Return to overview` both visibly present, **not yet action-tested in this evidence** |

**Visual disposition:** Pass AK's *representative desktop Overview and Deep Inspect states* and recognize a successful first opt-in route-level bridge of previously accepted AH/AI/AJ visual behavior into real Explore. Together with the previously supplied complete green Windows run (24/24 focused, 204/204 test files, 3,392 passed, 2 skipped, typecheck/lint/build green), AK's **functional and desktop visual baseline is accepted and frozen**.

**Remaining separate QA:** Live manual return-button behavior, choosing Window and other Rocket parts, original Classic Explore on real clicks rather than only tests/HTTP, Flower/Planet/Neural-network visual consistency, ~390px narrow layout, Tab/Enter/Space keyboard focus, reduced-motion, low-powered hardware FPS/memory. A screenshot cannot prove these outcomes. Do not claim full release accessibility or performance acceptance.

**Scope and security:** Documentation-only acceptance. Source code, current Explore engine, previously accepted AF–AJ tools, scene persistence and native Gemini transport untouched. No new provider request, credential read or external deployment.
