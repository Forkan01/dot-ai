# DOT AI — T25 Student UI Foundation Specification v1

Status: **T25-A1 RED committed; local test verification pending** (October 15, 2026). Derived from the approved `docs/dot-ai-student-ui-product-target-v1.md` and the separate T24 B2-B automated GREEN baseline (1,273 tests / 102 files). T24 real-browser B1–B10 remains a distinct acceptance gate; the previously observed root HTML hydration warning is tracked and not known to be caused by T25.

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
