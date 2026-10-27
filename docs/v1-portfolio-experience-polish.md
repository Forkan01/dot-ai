# DOT AI — V1 Portfolio Experience Polish (Homepage + README)

**Branch:** `feature/v1-portfolio-experience-polish`  
**Parent:** `feature/v1-release-readiness-audit`  
**Status:** Code and documentation committed. Windows verification, browser QA and hosting security **pending**. No provider requests.

## Changes

1. `components/StudentHome.tsx` adds a featured, accessible **Explore DOT objects** CTA near the prompt form and a leading card in **Try a visual lesson**. Both point only to the existing allowlisted `/explore?experience=adaptive` route.
2. The featured copy promotes the **curated Rocket, Flower, Planet and Neural Network** illustrations without implying a real provider responds to arbitrary prompts. Existing Sun/Earth, Circuit and Infographic links, typed-question parser and Classic Explore default remain unchanged.
3. `README.md` replaces Next.js starter documentation with accurate DOT architecture, local trial instructions, API safety boundaries, and the V1/V2/V3 roadmap.
4. `tests/v1PortfolioExperiencePolish.test.ts` adds **10 offline assertions** for links, legacy paths, honest descriptions, accessibility markup, zero network during SSR and README/route contracts.
5. The parent audit branch removed an unused C4A test helper that caused a lint warning. That change also exists in C4A's descendant branch. The warning is **not yet confirmed absent on Windows**.

**Frozen:** AH/AJ geometry and camera implementation, E3 classic guided interaction, C2–C4 proof-of-concept, `/api/ai/*`, Windows Gemini/credential scripts, ScenePlayer and project persistence.

## Local verification

Stop any running `npm run dev` before build, then from a clean working tree:

```powershell
git fetch origin
git switch --track origin/feature/v1-portfolio-experience-polish
git status
npx vitest run tests/v1PortfolioExperiencePolish.test.ts tests/t25StudentEntryUi.test.ts tests/e4b3cAKExploreIntegration.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

Expected focused count is **53** (10 new + 19 original Home + 24 adaptive). Actual Windows output is the source of truth. Previous C4A full baseline was 213 test files, 3,546 passing, 2 skipped before these ten tests. A full suite result on the new branch has **not** yet been observed.

## Manual release browser evidence

Start only after the build passes:

```powershell
npm run dev -- --hostname 127.0.0.1
```

Open `http://127.0.0.1:3000`.

1. Home at desktop 1440×900 and phone 390×844: featured CTA visible, no overlap with the form, both classic lesson cards remain, no horizontal scrolling.
2. Click **Explore DOT objects**: lands at `/explore?experience=adaptive` and defaults to Rocket. Select the Hull (or another named part), then **Look closer**, then return **Overview**; try Flower and Neural Network.
3. Test unsupported prompt `Explain photosynthesis`: should show the curated-only feedback **without** an API request or redirect.
4. Open Sun & Earth and Circuit components from separate cards; use guided step controls, verify working scene and inspector, then navigate back.
5. Check Tab/Enter/Space, browser zoom, contrast and reduced-motion option. Confirm no inaccessible buttons or horizontally overflowing cards.
6. The prior **red “1 Issue” Next development overlay** has not been investigated. Click the indicator and copy the precise error, route and stack text; resolve any genuine runtime warning before release acceptance.
7. Open DevTools **Network**, reload each page. Ensure no Gemini or external AI calls are made. Test production disabled AI POST routes only in a safe environment and do not provide any API keys.
8. Capture actual screenshots of Home, adaptive Rocket overview and deep inspect, and a classic guided circuit lesson. Generated mockups must not be represented as screenshots of the implementation.

## Release blockers still open

- No verified private live website URL, authentication gate, or unauthenticated-denial check.
- No user Windows verification yet for the new polish branch.
- Red `1 Issue` message unknown.
- No desktop + phone screenshot or keyboard/reduced-motion acceptance yet.
- Experimental preview pages are present in production build; release must decide whether to gate/unlink/strip them.
- New public Gemini AI generation is **not** included in V1; any future provider call or external deployment requires an explicit separate approval.

**Go/no-go:** This milestone is **implementation-complete, verification pending**, and is **not** approval to deploy publicly or share a URL externally.
