# DOT Alive C7A — Unified Offline Learning Session (Local QA)

**Tracking:** [DOT Alive Issue #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-c7-unified-learning-shell`  
**Base:** `feature/dot-alive-c6c-simplify-options` (user visually approved the simplified homepage)  
**Status:** source and tests committed. Windows Vitest, ESLint, TypeScript, production build, audit and browser/mobile UX verification **pending**. No `main` merge, production release flag change, or deployment.

## Product goal

The beautiful DOT Alive aquarium is the **one primary user-facing entry point**, with Explore and Infographic modes directly in its query box. C7A replaces the current *full-page navigation* on supported authored offline prompts with an **in-page learning session**, reusing the same existing renderers and learning controls rather than rebuilding them or adding a fake canvas.

The user journey now is:

```text
DOT Alive aquarium (/ or /alive-preview)
  ├─ Enter Sun/Earth + Explore → existing interactive SolarSystemCanvas
  ├─ Enter circuits + Explore → existing interactive circuit lesson
  ├─ Enter Sun/Earth + Infographic → existing guided infographic scene
  └─ Options > Adaptive DOT objects → existing adaptive object explorer
       ↓
  Shared full-screen DOT lesson shell
       ↳ "Aquarium" → return without new route / navigation
       ↳ Sun/Earth only: switch Explore ↔ Infographic in the same shell
```

This remains an **offline curated demonstration**. It is **not** unrestricted text-to-scene generation; unsupported topics still receive a truthful status message with no model request. There is no claim that the underlying Explore canvas and the two existing infographic canvas layers are physically one persistent WebGL/Canvas element. The integration is a **unified user experience**: only one stage mounted at a time, reusing each existing vetted renderer.

## Source changes

1. `lib/dotAliveUnifiedLesson.ts`: exact, pure mapping of **four** allowlisted authored destinations to typed learning session identities: Sun/Earth Explore, circuits Explore, Sun/Earth Infographic, and adaptive DOT object Explore. Unexpected routes throw, rather than loading arbitrary documents or encoding the prompt into a query. Only Sun/Earth can switch between Explore and Infographic, because it is the only authored topic with both modes.
2. `components/DotAlivePreview.tsx`: curated query submissions now use the same `resolveStudentLearningPrompt` and then call `setLesson(dotAliveLessonFromRoute(route))`, **without `window.location.assign` or URL replacement**. All four Options menu samples open the local lesson shell with `preventDefault`. The three-dot menu stays Samples + conditional Sign in, and user input, release flags, network restrictions and supported-topic policy remain unchanged. Returning clears the input and restores the aquarium.
3. `components/DotAliveLearningSession.tsx`: a full-screen accessible learner shell with Back to Aquarium button; in-session mode switching only for Sun/Earth; dynamic imports of existing Explore/Infographic/adaptive components (the heavier scene code is not required for the initial aquarium's interactive DOM). Each scene retains its own live DOT rendering and teaching controls. No new physics implementation or second aquarium RAF loop.
4. `components/StudentExplore.tsx`: optional `embeddedTopic` bypasses reading the browser URL and chooses the verified authored lesson explicitly; `embedded` hides the legacy StudentNavigation and cross-page Infographic shortcuts, since the shell supplies its own return/mode controls. Standalone `/explore` behavior and links remain unchanged.
5. `components/StudentInfographic.tsx`: optional `embedded` hides the old StudentNavigation; reuses `InfographicLivePreview variant="student"` with both established scene layers and guidance controls unchanged. Standalone `/infographic` remains unchanged.
6. `components/AkStudentAdaptiveExplore.tsx`: optional `embedded` hides the old navigation, hides the standalone “Classic Explore lessons” route link, and reserves enough top space for the shared return controls. Embedded sessions point users back to the shared Aquarium button; the four semantic DOT object recipes, focus stages and fidelity behavior remain untouched, and `/explore?experience=adaptive` still works independently.

## C7 boundaries and honesty

- The current `/explore`, `/infographic` and `/studio` URLs **still exist** for compatibility/internal use. Their renderers are not deleted or duplicated.
- The aquarium disappears (unmounts) while a lesson is active; returning to it starts a fresh idle animation cycle. There is **no second aquarium running behind the learning scene**. Cross-mode lesson switches remount the selected learning renderer, clearing prior transient selection or guide state.
- No saved creations/library, free-form AI generation, BYOK, hosted model calls, new schema, user-data persistence, history API routing or server actions. These are separate later milestones.
- Production homepage remains **off by default** without `DOT_ALIVE_HOME_ENABLED=true`; `/alive-preview` remains production-denied; existing BYOK/private host route protection remains.
- Explore circuit lesson remains a conceptual diagram, not an electrical simulation. Sun/Earth is a keyframe teaching scene, not orbital physics. Avoid misleading language on the UI.

## Regression tests

New `tests/dotAliveUnifiedLearning.test.ts` (**12 tests**) checks allowlist, unsupported prompt failure, mode switching constraints, in-page session mounting, four menu samples, reusing the existing interactive Explore and guided Infographic engines, embedded adaptive objects and route-escape protection, accessible return controls, unchanged production gates, and no second aquarium loop or provider requests.

Updated two older tests that incorrectly required `window.location.assign(route)` from the aquarium; they now assert in-page scene selection.

Existing C1 responsive, C4B exact fish-to-brand handoff, C5 whale/jellyfish, C5C performance equivalence and C6 gated-homepage behavior remain unchanged.

## PowerShell verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c7-unified-learning-shell
git branch --show-current

npx vitest run tests/dotAliveUnifiedLearning.test.ts tests/dotAliveHomepageIntegration.test.ts tests/dotAlivePreview.test.ts tests/t25StudentEntryUi.test.ts tests/dotAliveRenderEfficiency.test.ts tests/dotAliveMorphContinuity.test.ts tests/dotAliveResponsiveReflow.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

If the local C7 branch exists, use `git switch feature/dot-alive-c7-unified-learning-shell` then `git pull --ff-only`, not `--track`. Never force-reset an uncommitted branch. Focused and full counts must be reported from actual local output, not projected.

## Browser acceptance at localhost:3000

1. **Entry**: `/` still shows whale, jellyfish, all DOT particle art and the simplified Samples/Sign in menu. No changes to C5 visuals. `/alive-preview` still works independently.
2. **Explore Sun/Earth**: enter "How does Earth move?" with Explore selected and submit. Browser remains at `/`, aquarium is replaced by the existing working SolarSystemCanvas/inspector. Selecting objects, following teaching steps, moving Earth and local follow-up prompts should work. A visible **Aquarium** back button restores the homepage.
3. **Explore circuits**: enter "How does a circuit work?" with Explore. The battery, switch and bulb authored lesson opens, **not the Sun/Earth default**. Browser stays at `/`; circuit guided interaction works, and there is no false electrical simulation claim. Back restores aquarium.
4. **Infographic Sun/Earth**: enter "How does Earth move?" with Infographic selected. The existing real DOT layer(s), guide, controls and animation load inside the full-screen lesson shell; no duplicate old site navigation. Back restores aquarium.
5. **Switch modes**: only during Sun/Earth, select the shell's other-mode button. Switch Explore ↔ Infographic without a full-page navigation, and return to Aquarium. Circuit should not show a misleading unsupported Infographic switch.
6. **Samples**: open Options, click each of the four samples, including Adaptive DOT objects. Each should mount the appropriate in-app scene. Adaptive supports its original focus and zoom/fidelity controls and scrolls on mobile.
7. **Unsupported prompt**: a random topic such as "How does a bicycle brake work?" should display the honest offline limitation **without entering the lesson** or sending a provider request.
8. **Mobile**: repeat at 390×844 and 320×568. Check readable back/mode buttons, scene inspector, guide overlays, scroll and no horizontal overflow. Examine any overlap from legacy scene controls.
9. **Accessibility and lifecycle**: keyboard focus to return/mode buttons, no hydration errors, reduced-motion static aquarium on return, no background aquarium loop while lesson active, and no stale object state from previous lesson on a new entry.
10. **Production security**: default prod build retains StudentHome, `/alive-preview` stays denied, BYOK/API routes not activated, no unauthorized network requests.

## Next gate

First fix any local lint/TypeScript/Vitest failures and get real browser screenshots showing *both* the aquarium and at least one Explore/Infographic lesson in the same URL. Only after C7A is accepted should we consider an actual **scene-level renderer unification / transition choreography** or introducing restricted live AI generation (C8). The present integration is meaningful but is not yet an arbitrary-prompt visual generator.
