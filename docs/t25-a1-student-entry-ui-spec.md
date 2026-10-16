# DOT AI — T25 Student UI Foundation Specification v1

Status: **T25-A1 COMPLETE — 1,304/1,304 tests, lint, TypeScript, build and user-confirmed browser acceptance** (October 16, 2026). Derived from the approved `docs/dot-ai-student-ui-product-target-v1.md` and the separate T24 B2-B automated GREEN baseline (1,273 tests / 102 files). T24 real-browser B1–B10 remains a distinct acceptance gate; the previously observed root HTML hydration warning is tracked and not known to be caused by T25.

## Product outcome

Replace the root developer-first surface with a **student-first, prompt-first Home** in DOT's dark/navy visual language. Give learners clear paths to **Explore** (live DOT object inspection) and **Infographic** (the existing validated T24 guided learning preview). Preserve the current powerful `DotWorkspace` at a separately reachable **Engine Lab** route. Never duplicate/rewrite the T17/T24 scene engine or change old `DotWorkspace` default playback tests.

## Information architecture and delivery stages

- **T25-A1 — Student entry shell (RED → GREEN):** Accessible Home screen with substantial typography, understandable use cases, prompt that honestly supports the local Sun/Earth motion lesson, curated sample lesson cards, responsive native links/navigation, a real Explore route and a real Infographic route that reuse existing DOT engine components, plus isolated legacy `/studio`. Route/link correctness, keyboard/SSR safety, zero automatic external calls and backwards compatibility get contract tests.
- **T25-A2 — Explore learning surface:** Upgrade the first Explore route into a compact object inspector, zoom/pan *only when explicitly implemented/tested*, component explanation cards and supported view switching. A1 may offer supported click/touch selection by reusing `SolarSystemCanvas`; don't promise zoom or a scientific orbital simulator.
- **T25-A3 — Infographic layout polish:** Refine overlay positioning, lesson narration and interaction around the existing `InfographicLivePreview`. Preserve two-canvas, independent DOT/guide clocks, reduced motion and validation. Do not copy entire legacy tool sidebars into the first-release home.
- **T25-B — contextual follow-up** with validated scene revisions and human approval. `T25-C — local reusable scene fixtures`; only then per-user library/database/auth/quotas. Controlled server-side AI work is separately gated. Public beta requires cost limits and abuse protection. Studio/Presentation remains deferred as a *student product* tab but legacy Engine Lab remains accessible throughout.

## A1 route/UX contract

| Route | UX in A1 | Boundaries |
| --- | --- | --- |
| `/` | `StudentHome` with branded nav, main heading, one labeled text input, Explore/Infographic intent, clear submit button, ready Sun/Earth example, secondary Explore and Infographic cards | Must not imply arbitrary prompts already invoke AI |
| `/explore` | `StudentExplore` scene-first real DOT Sun/Earth canvas, clickable objects with simple selected-object description, local move/return interaction, exit/home navigation | Must use existing `SolarSystemCanvas`/known scene; no orbital physics/3D promise |
| `/infographic` | `StudentInfographic` wraps existing `InfographicLivePreview` with student navigation and correct z-index/layout, retaining guide playback and R2/3 controls | No extra canvas or scene rewriting |
| `/studio` | Unmodified `DotWorkspace` (default Shape Morph), with optional unobtrusive Home backlink outside the workspace viewport | Do not change T12/T24 regression expectations |

Navigation exposed with `aria-label="DOT learning navigation"` and `aria-current="page"` on the current real route. Show Home, Explore, Infographic prominently, and **Engine Lab** as secondary access (not marketed as the main student product). Saved Scenes and Settings can be announced as future capabilities, but must NOT be fake working buttons/broken links in A1.

Home is a true prompt-first experience but not misleading. `StudentHome` should use `<form>` with native label and keyboard submit, a view selector/radios for Explore vs Infographic (default Explore), and an `aria-live="polite"` status for unrecognized queries. It should route using Next client-side navigation only after local deterministic resolution; should not place unsanitized user text in URLs. Example topic card can open the supported scene directly.

A1 supports one existing **local curated topic** only, `sun-earth-motion`. Pure utility `resolveStudentLearningPrompt(text, intent)` validates `intent: "explore" | "infographic"`, non-empty trimmed text, ≤ 500 characters, and case-insensitive recognition of clear topic tokens `sun`, `earth`, `solar system`, `planet`, `motion`, `orbit` or `orbits`. Return one of `"/explore?topic=sun-earth-motion"` or `"/infographic?topic=sun-earth-motion"` for supported text; return `null` for unsupported/blank/over-limit text rather than hallucinating or invoking AI. Reject malformed intent with `RangeError`. Do not include raw user text in resolved URLs, props, localStorage or API calls.

## Architecture and visual contract

- Next.js 16.3.5 App Router, React 19, TypeScript, Tailwind 4, existing Geist fonts. No new UI package, routing framework, database or provider; use native links and forms.
- New components `components/StudentNavigation.tsx`, `components/StudentHome.tsx`, `components/StudentExplore.tsx`, `components/StudentInfographic.tsx`; pure helper `lib/studentLearningRoutes.ts`; routes `app/page.tsx`, `app/explore/page.tsx`, `app/infographic/page.tsx`, `app/studio/page.tsx`.
- `app/globals.css` must allow root Home vertical scrolling while DOT canvases remain viewport-contained by their own wrappers. Keep responsive usable down to ~390px without navigation overflow. Respect reduced motion and native focus indicators.
- Use dark navy/near black surfaces, restrained blue/violet accent, semantic HTML, clear empty/status text and real DOT scene data instead of static image replacements. The route should always reveal that local Sun/Earth is a **keyframe illustration, not a physics simulation**.
- Retain current `app/layout.tsx` root markup; changing page metadata is allowed, but don't suppress root hydration warning without identifying cause.
- No paid AI, `fetch`, network calls, secret values or auto-generated narration in the new Home/route shell. No new storage/persistence behavior.

## T25-A1 RED → GREEN workflow

RED is a typed contract plus deliberately empty component/page stubs, with focused tests that fail for missing actual behavior. **Do not change `app/page.tsx`, `app/globals.css`, existing engine/components or layout while staging RED.** Observe RED tests locally first; only then implement full A1 GREEN, rerun focused tests and full suite, ESLint, `tsc --noEmit`, `npm run build`, check Git tree. Do not mark browser PASS from SSR/smoke tests. Browser QA must verify Home keyboard/mobile, Explore object selection/move, Infographic Start Guide and Animate, and Engine Lab default Shape Morph separately.

Target test suite growth is based on actual discovery after RED; do not invent achieved counts. All work on `feature/t25-student-ui-foundation`, forked from `feature/t24-infographic-scene-spec` as of October 15, 2026. `main` and `development` untouched; do not merge without explicit approval.


## October 15, 2026 — first RED checkpoint

New branch `feature/t25-student-ui-foundation` created **from the completed T24 feature branch**, not from `main` or `development`, so existing animation/scene changes remain available while work is isolated.

Committed:
- `lib/studentLearningRoutes.ts`: typed, intentionally unimplemented safe local lesson routing. Existing network/AI adapter is untouched.
- `components/StudentHome.tsx`, `StudentNavigation.tsx`, `StudentExplore.tsx`, `StudentInfographic.tsx`: typed RED placeholders, deliberately rendering no new student UI until implementation.
- `app/explore/page.tsx`, `app/infographic/page.tsx`: RED student routes wired to placeholders.
- `app/studio/page.tsx`: **real original DotWorkspace preserved with its default Shape Morph mode**; no old component edited.
- `tests/t25StudentLearningRoutes.test.ts`: **12 tests**, covering topic matching, fixed routes, unsupported input, exact recognized words, validation, side-effect freedom.
- `tests/t25StudentEntryUi.test.ts`: **19 tests**, covering the Home prompt, accessible primary navigation, local demo links, actual Explore scene/inspector, actual T24 infographic canvas/guide, legacy engine isolation and SSR/network safety.

**31 contract tests total.** RED test failures have **not yet been observed on the local Windows machine**. Some tests will pass by design: preserved Engine Lab, unchanged legacy component, empty placeholder determinism. Do not claim a particular RED failure count or any GREEN test count until user runs it. Existing `app/page.tsx` and `app/globals.css` are intentionally **unchanged** during RED, so the default application is still the old DOT workspace until GREEN. The new Explore/Infographic RED routes are incomplete by intent and must not be regarded as production-ready.

First-time local switch from previous T24 feature branch (user should **not** run `git pull origin feature/t25...` while staying on the T24 branch):

```powershell
git fetch origin
git switch --track origin/feature/t25-student-ui-foundation
npx vitest run tests/t25StudentLearningRoutes.test.ts tests/t25StudentEntryUi.test.ts
```

If the local T25 branch already exists, `git switch feature/t25-student-ui-foundation` instead and then `git pull --ff-only`. Do not commit the RED placeholders to main or merge. After observed RED, implement first working student Home, nav, real Explore/Infographic and legacy path, then verify full suite/lint/tsc/build and perform browser QA before T25-A2.

The previous root hydration warning remains an **open, non-blocking, separately tracked** T24 browser observation, and must not be falsely described as solved by new routes.

 
## October 16, 2026 — RED observed and GREEN implementation checkpoint

User ran `git fetch origin`, switched to `feature/t25-student-ui-foundation` with tracking, and executed the exact two targeted RED suites:

- **31 tests collected** across two files; **23 expected RED failures and 8 passes**.
- `t25StudentLearningRoutes`: 12 collected, 8 expected failures from unimplemented resolver and 4 passes.
- `t25StudentEntryUi`: 19 collected, 15 expected failures from deliberately empty Home/nav/learning components and unchanged root route; 4 passes covering preserved old engine/SSR.
- Vite's CommonJS/native ESM loader warning continues to be nonblocking.

**GREEN source has been committed to the isolated feature branch, but has NOT yet been run on the user's computer**:

- New `/` student Home: dark/blue-violet responsive shell, accessible prompt form with Explore/Infographic radio selection, safe local Sun/Earth lesson recognition and explicit unsupported-topic feedback. No automatic AI/API calls, no raw prompt text in URL, no database requests or storage.
- New shared `StudentNavigation`: Home, Explore, Infographic and separate Engine Lab. Native navigation anchors, exactly one `aria-current="page"` in active student view.
- New `/explore`: existing real `SolarSystemCanvas` underneath compact object inspector; select/drag objects and Move/Return Earth. No promises of orbital physics simulation.
- New `/infographic`: reuses the real `InfographicLivePreview`, its two canvases, R2 guided teaching and R3 playback; no independent new rendering engine.
- Existing `/studio`: unchanged `DotWorkspace`, preserving Shape Morph initial behavior and all development controls. Original DotWorkspace code untouched.
- `app/globals.css` now permits Home vertical scrolling, and `app/layout.tsx` changes only metadata (no root hydration-warning suppression).
- Narrow-screen inspector overlap addressed. No new dependencies and no changes to `main` or `development`.

**Next local GREEN verification:**

```powershell
git pull --ff-only
npx vitest run tests/t25StudentLearningRoutes.test.ts tests/t25StudentEntryUi.test.ts
npx vitest run
npm run lint
npx tsc --noEmit
npm run build
git status
```

Expected target **31/31 focused**, projected **1,304/1,304 full tests across 104 files** (baseline 1,273/102 + 31/2). This is an *estimate only*, not a verified pass. Confirm accurate discovered totals from user's output. Do not claim browser acceptance without a new actual browser check of all four routes, prompt submit including unsupported prompts, mobile nav, Explore selection/movement, original infographic guide, Engine Lab and original T24 functionality.

For user convenience, if the terminal is too long, capture to a log **outside** the tracked repo, or share the summary lines only. Do not commit temporary .log files.


## October 16, 2026 — T25-A1 verification observed; navigation lint patch

User pulled GREEN source and verified:

- **31/31 focused T25 tests** across 2 files.
- **1,304/1,304 full Vitest suite tests** across 104 files.
- **TypeScript**: `npx tsc --noEmit` passed.
- **Next.js optimized build**: succeeded with static routes `/`, `/explore`, `/infographic`, `/studio`.
- Git was clean and synchronized at the time of that local run.
- **ESLint was not GREEN**: 2 `@next/next/no-html-link-for-pages` errors in `components/StudentNavigation.tsx`, lines 19 and 29, for internal `href="/"` anchors.

**Fix committed, but not yet verified locally:** `StudentNavigation.tsx` uses `Link` from `next/link` for all five internal navigation links. This preserves server-rendered `<a>` semantics and enables Next client-side routing. Three SSR navigation tests now check that `href` and `aria-current="page"` are on the same anchor regardless of HTML attribute order, which the `Link` renderer is free to choose. No other runtime modules or DOT engine behavior were modified by the lint fix.

Re-run `git pull --ff-only`, focused 31 tests, `npm run lint`, then full Vitest/TypeScript/build and `git status`. **Do not call T25-A1 all-GREEN or browser accepted until the new navigation change is verified on the user's machine.** The earlier Vite native-config warning is nonblocking and unrelated to the Next lint rule.

No merge into `main` or `development`.


## October 16, 2026 — Browser evidence and verified lint correction

User successfully pulled `6b5e0ca`, reran **31/31 focused tests**, **ESLint (passed)**, **TypeScript (passed)** and **Next.js optimized production build (passed)**. `git status` reported a **clean, synchronized working tree**. All four routes returned HTTP 200 from `npm run dev`. User shared a desktop Home screenshot showing the intended visual structure and real prompt. The immediately preceding full-suite run at pre-Link revision had **1,304/1,304 tests passing**; full suite after the navigation Link patch has not yet been rerun. This distinction matters.

Next dev warning about `scroll-behavior: smooth` was introduced by A1's `app/globals.css`. Removed this unnecessary style from that file in commit `5d742b6`, rather than adding a special root data attribute. **This latest CSS change has not yet been locally reverified**. Root hydration mismatch on `<html>` remains under observation and is not assumed fixed. A concrete learner QA checklist now exists at `docs/t25-a1-student-ui-browser-qa.md`, including visual prompts, unsupported inputs, Explore selection/movement, Infographic R2/R3 play, Engine Lab regression, mobile, keyboard and console.

To complete the T25-A1 automated gate on latest HEAD, run `git pull --ff-only`, focused Vitest, lint, TypeScript, build, *full Vitest*, Git status, then short browser QA. Don't claim post-CSS all-GREEN or full browser completion before results. No merge into main/development.


## October 16, 2026 — Final local automated GREEN recorded

After pulling commit `9adccfc` with the global smooth-scroll warning fix, user verified full Vitest **1,304/1,304** (104/104 files), ESLint pass, TypeScript pass, production build pass and clean synchronized Git. Dev server served the student Home. The user shared a second screenshot of the new Home showing the prompt and navigation; a **single Next.js 1 Issue** badge remains, corresponding to the earlier root `<html>` hydration attribute mismatch. The smooth-scrolling warning did not recur in the supplied terminal log. The root hydration mismatch cause is still unconfirmed; do not mark browser QA complete or attribute it definitively to an extension. All functional browser acceptance points (prompt submission, Explore interaction, guided playback, Engine Lab) remain to be confirmed. Detailed checklist and diagnosis in `docs/t25-a1-student-ui-browser-qa.md`.

T25-A1 source is automated GREEN; next priority is short live functionality acceptance before T25-A2, without merging to `main` or `development`.


## October 16, 2026 — T25-A1 fully accepted

User confirmed that disabling/removing problematic Chrome extensions eliminated the browser issue badge in their regular profile, following an earlier clean Incognito result. User explicitly confirmed successful functional browser verification. The previously unconfirmed root hydration mismatch is therefore attributed to a profile-specific extension or removed extensions (exact extension unidentified). No `suppressHydrationWarning` or code workaround was introduced. T25-A1 is complete; proceed to T25-A2 Explore improvements on a separate feature branch, keeping `main` and `development` unchanged.
