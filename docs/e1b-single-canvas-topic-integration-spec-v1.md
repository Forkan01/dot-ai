# DOT AI — E1-B Single-Canvas Explore Topic Integration v1

**Status:** E1-B ACCEPTED — 1,691/1,691 automated GREEN and user-confirmed browser acceptance (2026-10-18).

## Accepted baseline and scope

- Parent: E1-A accepted `feature/e1a-explore-lesson-contract`, with 49/49 focused, **1,643/1,643 full tests across 121 files**, passing ESLint, TypeScript, build and clean Git. The user confirmed the six browser smoke checks with **“yes, done.”**
- Current isolated E1-B branch: `feature/e1b-explore-topic-integration`.
- E1-B is the **first visible two-topic Explore delivery**. The same DOT Canvas2D renderer must show both the authored **Sun and Earth** (original) and **Simple circuit components** (battery/switch/bulb illustration) scenes, selectable via safe known routes. This is not a general AI scene generator or circuit simulator.
- Preserve B1–B4 contextual follow-up, read-only preview, explicit Apply/Discard and one-step Undo; preserve existing controls and workflows for Sun/Earth; do not add extra canvas, RAF loop or editor.
- Infographic and Studio routes, components, and schemas are frozen/preserved. No merges, payments, new dependencies, backend/model/API changes, database, deployment, or feature expansions there.

## E1-B contracts

### 1. Pure allowlisted URL-topic resolver

Add `lib/exploreTopicRouting.ts`:

```ts
export type ExploreTopicId = "sun-earth-motion" | "circuit-components";
export interface ExploreTopicResolution {
  readonly topicId: ExploreTopicId;
  readonly warning: string | null;
}
export function resolveExploreTopicQuery(search: string): ExploreTopicResolution;
```

- Empty query, missing `topic`, or `topic=sun-earth-motion` resolve to original Sun/Earth without warning.
- Exactly one `topic=circuit-components` resolves to the circuit lesson without warning.
- Unsupported IDs, malicious fragments, mixed-case unknown IDs, duplicate topic parameters, oversized query, and non-string inputs **never** become scene or file paths: resolve to Sun/Earth **with a nonempty user-facing warning**.
- Literal allowlist only. Never execute a query string, treat untrusted text as lesson content, mutate arguments or call `fetch`/browser storage.
- The resolver is independent of `window`/React/Next.js so it can run in Node and be unit-tested.

### 2. Existing prompt router and Home

Add `/explore?topic=circuit-components` as an additional allowed `StudentLearningPath` in existing `lib/studentLearningRoutes.ts`. Accept explicitly circuit-related prompts (e.g. `circuit`, `battery`, `switch`, `light bulb`) **for Explore only**. Existing Sun/Earth/motion prompts and the original Infographic route stay unchanged. Reject unsupported and circuit-only Infographic prompts; do not claim a new Infographic lesson. Use word boundaries to avoid partial-word false matches and do not interpolate user text into routes. For mixed/ambiguous prompts use a conservative policy (preserve the existing Sun/Earth mapping or reject; specify consistent tests). Update `components/StudentHome.tsx` to show an additional **Explore Circuit Components** link and honest offline/no-simulation copy. Keep the single home prompt.

### 3. Single original canvas initialization

Add **optional** `initialExploreLesson?: ExploreLessonV1` to `components/SolarSystemCanvas.tsx`. On first mount when the original `previewRef` is null, initialize with:

```ts
initialExploreLesson
  ? createExploreLessonPreview(initialExploreLesson, width, height)
  : createSolarSystemPreview(width, height)
```

Then keep using the same `createEditableSceneFromPreview`, render loop, `renderMultiObjectScene`, resize, pointer selection, camera, live scene publication, B3 Apply/Discard, B4 Undo, timeline/persistence and T14 property edit pathways. Retain exact original fallback expression `createSolarSystemPreview(width, height)` for existing Studio and T12/T25 regressions; do not duplicate Canvas2D or React renderer. Repeated prop changes must not silently overwrite the live canvas; instead re-mount via topic-keyed React element at the student boundary. Keep B4 receipt and counters private to each mounted canvas.

### 4. Student Explore topic/teaching integration

In `components/StudentExplore.tsx`, preserve current server-rendered initial Sun/Earth (hydratable) and inspect the browser query **after mount** using `resolveExploreTopicQuery(window.location.search)`. Load only a validated lesson from `getExploreLessonFixture`. Render exactly **one** `<SolarSystemCanvas key={activeLesson.id} initialExploreLesson={activeLesson} ... />`, preserving all callbacks.

Display the active lesson title, safe navigation for the two allowlisted Explore routes, and `createExploreLessonTeachingState(activeLesson, objects, selectedObjectId, liveProperties)` for authoritative authored explanations. Do not display Sun/Earth-only Move/Return Earth, Sun/Earth-only disclaimer or jump-to-Infographic link in Circuit mode. An unsupported URL must show a visible, accessible warning while safely defaulting to Sun/Earth.

Since topic changes are discrete learning sessions, use regular full-navigation anchors for topic links (or another explicitly tested state-reset boundary) to avoid stale React client state: no old object selection, pending Apply, proposal, undo receipt, zoom or pan retained after switching. Do not read/window-access during SSR render. Ensure loaded circuit appears only after the client selects it, without an attempt to reuse Sun/Earth dot groups.

### 5. Gates

RED must be prepared with **new tests and new inert `lib/exploreTopicRouting.ts` only**; do **not** modify accepted application components/old routing during RED. Then user runs focused RED and reports observed failure counts; implementation starts only afterwards. GREEN may change **only** necessary `SolarSystemCanvas`, `StudentExplore`, `StudentHome`, `studentLearningRoutes` and new topic resolver, plus E1-B docs/tests if justified by exact failures. No edits to accepted E1-A contract/fixtures unless separately diagnosed and authorized.

Test: strict routing/malicious/duplicate query handling; existing Sun/Earth prompt behavior; circuit Explore-only prompt; input bounds/no network; Home visible link; same one canvas and optional existing renderer initialization; authored circuit roles and no Sun/Earth-only UI; subject switching stale-state boundary; original Infographic/Studio SSR; keyboard/accessibility basics; production route compilation.

**Projected target** = `1,643 + (new E1-B tests)` tests over `121 + (new E1-B files)` files; verify the actual count after RED files are written. Passing tests do not alone prove client-side topic switching: user performs browser acceptance with direct URLs, Home prompt, Back/reload, selection and B3/B4 on circuit, then Infographic/Studio regression. E1-B **100%** only upon automated GREEN plus browser sign-off.

## October 18, 2026 — RED staged, no application changes

- New `lib/exploreTopicRouting.ts` contains an **inert typed RED placeholder**, returning the original Sun/Earth topic. It is not GREEN and must not be used as evidence of circuit routing.
- `tests/e1bExploreTopicRouting.test.ts`: **24** tests for allowlisted query/topic safety, warning/fallback, unsupported IDs, duplicate/malicious inputs, Home circuit prompts, preserving solar/Infographic routing and no external API.
- `tests/e1bExploreTopicUi.test.ts`: **24** tests for the original single canvas/renderer, optional lesson initialization, selected teaching, full-navigation reset boundary, circuit-specific UI controls, accessible warning, B3/B4 callbacks and preserved Infographic/Studio regressions.
- **48 additional tests in 2 additional files.** After GREEN, projected full suite is **1,691 tests in 123 files** (previous accepted E1-A: 1,643 in 121). This count is projected and NOT user verified.
- GitHub blob comparison against accepted E1-A confirms **no changes** to `SolarSystemCanvas`, `StudentExplore`, `StudentHome`, `studentLearningRoutes`, `StudentInfographic`, `DotWorkspace`, E1-A lesson contract/fixtures or `package.json`. No merges, deps, paid AI, backend deployment or other mode work.
- **Await user-run RED.** Do not add GREEN application code or claim exact RED failure count before observed user output.

### Windows RED checkpoint

```powershell
git fetch origin
git switch --track origin/feature/e1b-explore-topic-integration

npx vitest run tests/e1bExploreTopicRouting.test.ts tests/e1bExploreTopicUi.test.ts --reporter=dot *> "$env:TEMP\\dot-e1b-red.log"
Select-String -Path "$env:TEMP\\dot-e1b-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If a local E1-B branch exists, use `git switch feature/e1b-explore-topic-integration` and `git pull --ff-only`. Failures are **expected**; send observed file/test counts. E1-B progress: **30% estimated, RED prepared**. E1-A: **100% accepted**.

## 2026-10-18 — User RED verification

User fetched and checked out `feature/e1b-explore-topic-integration`, then ran the 48 new E1-B tests. **2 test files failed as expected; 29 tests failed and 19 passed (48 total), 2.50 seconds.** This satisfies RED. GREEN may proceed in the isolated E1-B branch with the allowlisted resolver, existing Home routing, original canvas optional lesson initialization, and Student Explore wiring. No tests are claimed to have passed GREEN yet. Do not merge or proceed to E1-C until 48/48 focused, projected 1,691/1,691 full, lint, TS, build, clean Git, and the browser QA are user-confirmed.

## October 18, 2026 — GREEN implementation committed; user verification pending

The E1-B source implementation now includes:

- `lib/exploreTopicRouting.ts`: literal safe URL topic allowlist, default Sun/Earth fallback, warnings for unknown/unsafe/duplicate/overlong topic queries; no network or scene-text injection.
- `lib/studentLearningRoutes.ts`: bounded keyword prompts to the **new Explore-only circuit lesson**, with original Sun/Earth and Sun-only Infographic behavior preserved; no user input included in the URL.
- `components/SolarSystemCanvas.tsx`: **optional** `initialExploreLesson`, captured once at mount and converted to canonical `createExploreLessonPreview`/original `createEditableSceneFromPreview`. Omitted prop keeps exact original `createSolarSystemPreview(width,height)` behavior for Studio/T12. Reuses one actual DOM Canvas2D element and the same movement loop and B3/B4 receipt pathway; no new RAF or renderer.
- `components/StudentExplore.tsx`: client-resolved safe query after hydration; a **topic-keyed student session and topic-keyed one-canvas child** that reset scene, selection, camera, outstanding approval and Undo refs on switching. Uses E1-A authored explanations grounded in current live objects/properties; Home and in-Explore topic links are full navigation. Circuit avoids the Earth-only preset, orbital disclaimer and Sun-only Infographic link; unknown topic is warned visibly.
- `components/StudentHome.tsx`: authored Circuit Components entry and accurate offline demo copy.
- `docs/e1b-browser-qa.md`: 10 concrete manual verification steps including the circuit scene, B3/B4 and paused modes.

The original 48 RED tests were **not modified**. GitHub compare against accepted E1-A shows changes **only** to the 5 intended implementation files, 2 new tests and 2 E1-B docs; existing E1-A contract/fixtures, Infographic/Studio components, project dependencies and original backend are unchanged. Source-pattern preflight passed for 1 JSX canvas, optional lesson initialization, topic links/guardrails and B3/B4 callback continuity.

**No local GREEN tests have run yet.** Expected new focused: **48/48** over 2 E1-B test files. Expected total regression: **1,691/1,691** in **123 test files** (previous 1,643 + 48). These are **projected**, not verified. Focused GREEN must precede complete regression and browser acceptance. If a failure occurs, request exact error output and patch this feature branch only.

### Windows GREEN commands — focused first

```powershell
git pull --ff-only
npx vitest run tests/e1bExploreTopicRouting.test.ts tests/e1bExploreTopicUi.test.ts --reporter=dot *> "$env:TEMP\\dot-e1b-focused.log"
Select-String -Path "$env:TEMP\\dot-e1b-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If **48/48** pass, then run:

```powershell
npx vitest run --reporter=dot *> "$env:TEMP\\dot-e1b-full.log"
Select-String -Path "$env:TEMP\\dot-e1b-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```

Then perform browser checks in `docs/e1b-browser-qa.md`. Do not accept E1-B or start E1-C without user-verified automated GREEN and browser evidence. **Estimated E1-B: 85% committed, verification pending. E1-A 100% accepted.**

## October 18, 2026 — Focused E1-B GREEN verified

User confirmed after `git pull --ff-only` (already synchronized) that the two E1-B focused suites passed: **2/2 test files, 48/48 tests**, duration **1.37 s**. This verifies focused GREEN only, not the entire regression or manual browser behavior. Next run full Vitest (projected **1,691 tests / 123 files**), `npm run lint`, `npx tsc --noEmit`, `npm run build`, and `git status`. After automated GREEN, complete `docs/e1b-browser-qa.md` and user acceptance. Source code unchanged by this checkpoint documentation.

## October 18, 2026 — Full regression found two remaining failures

User's local PowerShell results after focused **48/48** passing:

- Full Vitest: **2 failing, 1,689 passing, 1,691 total; 2 failed test files, 121 passed, 123 total**.
- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed (Next.js 16.3.5/Turbopack; 7/7 static pages as reported).
- `git status`: clean, synchronized `feature/e1b-explore-topic-integration`.

**Do not claim full GREEN or accept E1-B.** Collect the names and assertions for both failing tests from the user's saved `$env:TEMP\dot-e1b-full.log`, diagnose before changing application or tests. The source is unchanged at this point. Re-run focused affected tests, then full suite, build gates and manual browser QA before acceptance.

## October 18, 2026 — Targeted repair for the two full-suite failures

User pasted exact failing-test output from `dot-e1b-full.log` showing **two** failures and 1,689 passing tests (1,691 total):

1. `tests/t25ExploreStudentUi.test.ts` — legacy source-shape assertion required the lesson variable to be assigned directly from `createStudentExploreLessonState(`. In E1-B the verified teaching contract now uses `const lesson = liveSceneReady ? createExploreLessonTeachingState(activeLesson, ... ) : createStudentExploreLessonState([], null, null)`. The E1-A `createExploreLessonTeachingState` function itself calls the original validated `createStudentExploreLessonState`. **Updated only that legacy assertion** to check the real lesson projection and fallback. No compatibility behavior was removed.
2. `tests/t25StudentEntryUi.test.ts` — Home SSR contract required visible text containing `demo`. The E1-B home blurb accidentally removed that word while expanding from one lesson to two. Restored **`Offline demo lessons: Sun & Earth and simple circuit components in Explore.`** in the always-visible disclaimer. Did **not** alter the test or suggest unavailable AI generation.

Correction commits: `9b3be863` (legacy source assertion) and `22a06aeb` (Home wording). Verified directly against the GitHub head that the revised regex matches actual source and Home contains the required always-rendered demo wording. A compare of these targeted corrections versus `f9f7f3b` shows changes only to `tests/t25ExploreStudentUi.test.ts`, `components/StudentHome.tsx`, and this documentation. DOT renderer, accepted B3/B4 logic, E1-A contracts, Studio and Infographic are unchanged by the corrections.

**Do not claim full GREEN until user confirms rerun.** First run `npx vitest run tests/t25ExploreStudentUi.test.ts tests/t25StudentEntryUi.test.ts tests/e1bExploreTopicRouting.test.ts tests/e1bExploreTopicUi.test.ts --reporter=dot`. Then full 1,691-test suite, lint, TypeScript, build, clean git and browser acceptance. E1-B estimate remains **90%** pending that evidence.


## October 18, 2026 — Final automated GREEN verified

The user pulled correction commit `24fecf3` and ran the affected suites and complete project gates on `feature/e1b-explore-topic-integration`:

- Previous regressions + E1-B suites: **78/78 tests passed in 4/4 files** (1.99 s).
- Full Vitest suite: **1,691/1,691 tests passed in 123/123 files** (27.88 s).
- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed (Next.js 16.3.5 Turbopack, optimized production compilation, TypeScript and route generation).
- `git status`: clean working tree, synchronized with `origin/feature/e1b-explore-topic-integration`.

The nonblocking Vitest/Vite native config-loader warning did not prevent test completion. **All automated GREEN gates are now user-verified**, and the previous two compatibility failures are resolved.

**E1-B is not yet fully accepted.** The remaining gate is real-browser verification of the two Explore topics and the safety/regression checklist in `docs/e1b-browser-qa.md`. In particular verify actual circuit scene behavior, Apply/Undo, session reset when changing topics, unsupported query fallback, Home, Infographic/Studio and narrow mobile/keyboard usability. Only after explicit user sign-off mark E1-B **100%**, then begin E1-C on a new isolated branch. No merging, backend/API, paid provider or deployment is authorized.


## October 18, 2026 — E1-B officially accepted

After user-confirmed **1,691/1,691 tests passing in 123/123 files** (including 78/78 affected regression tests), successful ESLint, `npx tsc --noEmit`, Next.js production build and a clean synchronized Git tree, the user was asked to complete the real-browser acceptance checklist for Sun/Earth, Circuit Components, topic switching, Apply/Undo, invalid queries, Home and frozen Infographic/Studio. The user responded **"ok, done"**. Record this as **user-reported browser acceptance**, not independently executed assistant browser tests.

**E1-B is accepted at 100%.** The next Explore-first increment may now be prepared on a new isolated feature branch. Do not merge into `main`/`development`, deploy, add paid providers or modify frozen Infographic/Studio or the DOT particle renderer without separate authorization.
