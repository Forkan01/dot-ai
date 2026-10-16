# DOT AI — T25-A1 Student UI Browser Acceptance

Status: **T25-A1 automated GREEN and functional browser acceptance CONFIRMED; profile extension issue resolved** (October 16, 2026).

## Observed evidence

The user supplied a desktop screenshot of the new root Home: full-width responsive navigation, a prompt-first navy/violet hero, real textarea, Home/Explore/Infographic/Engine Lab links. Dev server responded HTTP 200 for all four routes and for both fixed `sun-earth-motion` routes. The user verified **31/31 T25 focused tests**, **ESLint pass**, **TypeScript pass**, **Next.js 16.3.5 production build success** with all routes, and **clean synchronized Git** at `6b5e0ca`. Full Vitest **1,304/1,304** was confirmed in the immediately preceding local run, *before the navigation Link adjustment*, and the 31 focused tests passed after that adjustment. Do not imply a post-fix full-suite run has already occurred.

Two console observations:
1. **`scroll-behavior: smooth` on `<html>`**: originates in T25-A1's `app/globals.css`. Next warns about route transitions. Small fix on T25 branch simply **removes the unnecessary global smooth scrolling**; no suppression attribute, no route mutation. Commit `5d742b6`. Await local confirmation that warning disappears.
2. **Root `<html>` hydration attribute mismatch** still appears on `/explore` involving `style={{transition-property:"none",margin-right:"0px"}}`. The root `app/layout.tsx` does not define inline `style`. Cause is unconfirmed; track separately, don't hide with `suppressHydrationWarning` or label solved. If it breaks interaction or persists in a clean profile/production, it becomes blocking.

Home hero screenshot indicates the bottom of the prompt card is below the fold on a 1536×842-ish viewport. Ordinary vertical scrolling is valid; a later responsive-compactness polish is desirable once users test it, without assuming a layout failure from a single screenshot.

## Required learner QA (mark PASS/FAIL)

1. **Home:** At `/`, navigation indicates Home, keyboard tab order is sensible, prompt and suggested lesson cards are reachable by scrolling. Try `How does Earth move?` with Explore selected and submit; expect `/explore?topic=sun-earth-motion`.
2. **Unsupported topics:** From Home type `Explain photosynthesis` then submit. Stay on Home and show an honest explanation that only Sun/Earth/motion are supported. No arbitrary AI result or automatic paid provider request.
3. **Explore:** At `/explore`, real Sun/Earth dots display, pointer/touch selects an object and updates the inspector. **Move Earth** causes an animated change and **Return Earth** returns it. Home/Infographic nav remain usable; don't misinterpret this as a physical orbit simulation.
4. **Infographic:** At `/infographic`, original DOT particle and relationship canvases show and the separate **Play infographic animation** and **Start guide** are available. Test R2 First/Next/Last and **Animate explanation** with independent guided timing; no duplicate canvas or frozen controls.
5. **Engine Lab:** `/studio` renders the exact existing DOT workspace with default **Shape Morph**, Shape Morph playback and original Sun & Earth/Infographic mode switching. No lost editing/persistence actions.
6. **Responsive and accessibility:** Test navigation and Home input at 390×844 or narrow browser width. Tab to links, prompt/radio/button and sliders; no inaccessible CTA. Home can scroll. Explore inspector shouldn't block all canvas access.
7. **Console and routing:** With dev server running, visit all four routes and follow prompt/lesson links. The Next **smooth scrolling** warning should disappear after pulling commit `5d742b6`. Keep note of any persisting root-hydration warning, and whether it affects rendering/interaction.

## Quick commands

```powershell
# Stop dev server with Ctrl+C, then:
git pull --ff-only
npx vitest run tests/t25StudentLearningRoutes.test.ts tests/t25StudentEntryUi.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
git status
npm run dev
```

If nothing fails, report **A1: 1–7 PASS**, or note failures and the first error only. Tests count and builds must be locally verified after the latest CSS change before formally marking *this commit* automated GREEN. T25-A2 scene inspector polish starts only once A1 key interactions work in the browser, but a nonblocking extension-related warning alone does not require stopping product development.

No merge to `main` or `development` without explicit approval.


## October 16, 2026 — latest desktop evidence and full GREEN confirmation

User pulled latest `9adccfc` containing the removal of global smooth scrolling and verified:

- **1,304/1,304 full Vitest tests across 104 files passed**, including the T25-A1 suites.
- **ESLint passed**, **TypeScript `--noEmit` passed**, and **Next.js 16.3.5 production build succeeded** with root, Explore, Infographic, and Engine Lab routes.
- `git status` was **clean**, branch synchronized with `origin/feature/t25-student-ui-foundation`.
- `npm run dev` started and returned `GET / 200`.
- A new desktop screenshot displays the Student Home brand/navigation, prompt-first hero, textarea, and Explore/Infographic intent controls. It also shows the Next.js red **1 Issue** badge. The screenshot is not evidence that submitted prompts or interactive canvases were manually tested.
- The previous **smooth-scrolling warning is absent** from this new log; that warning is provisionally resolved.
- The old root `<html>` hydration mismatch **persists** with an extra `style={{transition-property:"none",margin-right:"0px"}}`. No root inline style is present in our `app/layout.tsx`. Browser extension/DOM mutation versus development tooling remain hypotheses, not determined causes.

**Next browser diagnostic, without speculative source code changes**:
1. Keep `npm run dev` running; visit Home in a clean Chrome Guest or Incognito window with extensions disabled.
2. Reload and check whether the red **1 Issue** badge/hydration warning persists.
3. If it persists, stop the dev server and compare `npm run build; npm run start` in the same clean profile. Inspect `document.documentElement.getAttribute("style")` versus the raw HTML response (View Source). Do not add `suppressHydrationWarning` merely to hide the error.
4. Independently confirm the required Home prompt, unsupported topic, Explore object movement/inspector, Infographic guide, legacy Engine Lab, mobile/keyboard checks above; only mark those PASS after direct observation.

The goal is to move to T25-A2 once core student interactions are verified, while tracking nonbreaking dev overlay warnings separately. Automated milestone **GREEN** is complete; browser milestone is still **pending**.


## October 16, 2026 — Incognito cross-check

The user opened `http://localhost:3000` in a Chrome **Incognito** window and shared a screenshot. The page displays the expected Student Home UI with no **red "1 Issue"** badge; only the normal Next.js dev indicator appears. This is evidence that the hydration mismatch present in the regular Chrome profile is **profile-specific or extension-related**, not reproducible in the user's current Incognito setup. An extension is a likely cause, but **the exact cause has not been identified**. Do not modify `app/layout.tsx` or add `suppressHydrationWarning` based on this warning alone. If desired, isolate by disabling regular-profile extensions and re-enabling one at a time.

This cross-check covers **Home rendering only**, not manual acceptance of user interactions. Next confirm prompt routing and honest unsupported-topic feedback, Explore Earth movement/selection, T24 Infographic guide playback, and original Engine Lab. Keep automatic GREEN and browser acceptance distinct; start T25-A2 only after real learner interactions work. No app code change needed for this Incognito observation.


## October 16, 2026 — Final user-confirmed browser acceptance

The user reported that after **removing some Chrome extensions**, the development app's red hydration issue badge no longer appears in the normal browser profile. The earlier warning was therefore **associated with the removed extension(s)**; which specific extension was responsible was not determined. The user explicitly confirmed **functional browser verification was successful** after this change. Treat T25-A1 browser acceptance as **PASS by user confirmation**, without claiming screenshot-level evidence for every individual manual step.

All previous automated gates are also GREEN at latest checked app code: **1,304/1,304 tests across 104 files, ESLint, TypeScript, production Next.js build, clean working tree**. T25-A1 is now complete. The confirmation required **no code change** to fix hydration. The nonblocking Vite config-loader warning is unrelated and remains a future tooling cleanup task.

Next milestone: `T25-A2` richer Explore student experience (scene-derived semantic inspector, keyboard-selectable object list, understand/inspect views, responsive presentation), in a new isolated branch with RED→GREEN tests; preserve legacy Engine Lab, animation engine, schema and DOT object identities.
