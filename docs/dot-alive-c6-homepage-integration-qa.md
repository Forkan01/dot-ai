# DOT Alive C6 — Reversible Homepage Integration (Local Gate)

**Tracking issue:** [DOT Alive #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-c6-homepage-integration`  
**Base:** `feature/dot-alive-c5c-render-efficiency` (user confirmed it works)  
**Status:** code implemented; local focused/full tests, build, audit and real desktop/mobile browser acceptance **still pending**. No `main` merge and no deployment.

## Goal

Promote the approved **single-canvas DOT Alive aquarium** (whale, jellyfish, glowing fish, seamless DOT text morph) from the isolated local `/alive-preview` experience to the **local `/` homepage**, while keeping the same offline Explore/Infographic learning workflow and an exact reversible production fallback.

This is **not** authorization to open production API, Gemini, BYOK, private auth, user login or AI generation.

## Design decisions

1. `lib/dotAliveHomeRelease.ts` is a pure, server-only mode selector:
   - **Local development** with no `DOT_ALIVE_HOME_ENABLED`: render **Alive** at `/`, so the new real homepage can be tested.
   - **Test and production** with no flag: render the existing **StudentHome** at `/`, protecting the current production release surface.
   - `DOT_ALIVE_HOME_ENABLED=true`: explicitly select **Alive**. A future production release must deliberately enable this during the production build.
   - `DOT_ALIVE_HOME_ENABLED=false`: explicitly select **StudentHome** as a rollback or comparison fallback, including in development.
   - Any other flag value fails to the environment default (production/test = StudentHome). The flag is **not** prefixed `NEXT_PUBLIC_` and is not sent to clients.
2. `app/page.tsx` uses the server selector to render either `<DotAlivePreview mode="home" />` or `<StudentHome />`. The legacy StudentHome, its navigation and all original routes remain in place. No duplicate Canvas or forked animation code.
3. `components/DotAlivePreview.tsx` now has two modes:
   - `preview` (default): existing `/alive-preview` semantics and QA behavior unchanged.
   - `home`: same visual scene, fieldset, keyboard controls, fallback, animation and menu, but a true homepage screen-reader label.
   - **C6C update:** the Options dropdown shows only the four curated **Samples** plus the conditionally available local **Sign in** control. **Explore workspace**, **Infographic workspace**, and **Engine Lab** shortcuts are hidden. Their existing `/explore`, `/infographic`, and `/studio` page implementations remain intact for internal use, and curated learning navigation continues through the homepage. No workspace functionality is deleted.
4. `app/alive-preview/page.tsx` remains a distinct preview page, still prohibited by `lib/v1PrivateHostRoutePolicy.ts` and `proxy.ts` in production. The root route isn't added to that preview ban.
5. All prompt submissions still use the allowlisted `resolveStudentLearningPrompt`. Unsupported topics show the accurate offline limitation; there is **no** model/API call or arbitrary prompt-based backend access. No auth or server secrets are exported to the client.

### Why a flag?

The user approved starting homepage integration, **not** deploying a public site or activating AI. C6 can be reviewed at the real local root without changing the production default. The rollback retains the actual StudentHome component; no new hidden public route is created for it.

**Important:** Depending on Next.js prerendering/caching, `/` can be statically rendered at build time. Changing a production flag is **not necessarily an instant runtime flip**: rebuild/redeploy with `DOT_ALIVE_HOME_ENABLED=false` to roll back if the released production build was created with `true`. Do not claim immediate rollback through only an environment toggle.

## Tests added

`tests/dotAliveHomepageIntegration.test.ts` now includes **12** tests (10 original C6 + 2 C6B menu checks) for:
- local/prod/test default modes, strict explicit opt-in, invalid flag behavior;
- `/` rendering exactly one Canvas and one semantic heading when enabled;
- exact preservation and recovery of the original StudentHome with the flag off;
- no changes to `/alive-preview` default mode or production route denial;
- Explore and Infographic modes, curated lesson URLs, **Samples-only** menu, conditional account access, and preserved internal `/explore`, `/infographic`, and `/studio` pages;
- no API calls or secrets during server rendering;
- C4B morph, C5 whale/jellyfish, C1 reflow, reduced-motion and single-engine preservation.

Existing `tests/t25StudentEntryUi.test.ts` and `tests/dotAlivePreview.test.ts` should continue to pass under Vitest's default `NODE_ENV=test`, which selects StudentHome if not explicitly opted in. The full suite must be run, not just C6-specific tests.

## Windows PowerShell verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c6-homepage-integration
git branch --show-current

npx vitest run tests/dotAliveHomepageIntegration.test.ts tests/dotAlivePreview.test.ts tests/t25StudentEntryUi.test.ts tests/v1R4b6aPrivateHostRoutes.test.ts tests/dotAliveRenderEfficiency.test.ts tests/dotAliveMorphContinuity.test.ts tests/dotAliveResponsiveReflow.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

If the local branch exists already, switch normally and `git pull --ff-only`. Never force/reset uncommitted work. Projected focused tests in these seven files: **12 + 41 + 19 + 12 + 10 + 9 + 10 = 113**; this is an estimate, **not** a verified result.

### Local homepage QA

Use a PowerShell terminal with no explicit release flag:

```powershell
Remove-Item Env:DOT_ALIVE_HOME_ENABLED -ErrorAction SilentlyContinue
npm run dev -- --hostname localhost --port 3000
```

In Chrome compare:
- `http://localhost:3000/` — **DOT Alive aquarium as the actual homepage**.
- `http://localhost:3000/alive-preview` — same scene using the isolated preview mode.
- `http://localhost:3000/explore`, `http://localhost:3000/infographic`, and `http://localhost:3000/studio` — existing learning and lab routes remain intact.
- Verify Options opens via keyboard and Escape closes it. The menu shows **Samples** (plus **Sign in** when available), with **no Workspaces or Engine Lab section**. `/studio` still loads when visited directly; both learning modes still submit authored lesson URLs and unsupported prompts do not trigger API calls.
- Verify whale/jellyfish swim, fish become readable text without an older-fish flash, hidden-tab pause, resize continuity and static reduced-motion branding. Use 1440×900 desktop, 390×844 and 320×568 mobile, plus a real phone if possible.
- Browser console should be free of Canvas and hydration errors. Mobile should have no horizontal scrolling; focus and submit remain responsive.

### Reversible local fallback QA

Stop the current dev server (`Ctrl+C`) and run in the **same PowerShell window**:

```powershell
$env:DOT_ALIVE_HOME_ENABLED="false"
npm run dev -- --hostname localhost --port 3000
```

Now `http://localhost:3000/` must show **the original StudentHome**, including the `What would you like to understand?` heading and old navigation. The independent `/alive-preview` still shows Alive locally. Stop the server and run `Remove-Item Env:DOT_ALIVE_HOME_ENABLED -ErrorAction SilentlyContinue` before returning to normal local behavior.

### Production release safety

- A routine production `npm run build` without this flag should keep `/` as StudentHome. **This is the expected protective default**.
- Later, only after explicit user approval, perform a controlled production-bound build with `DOT_ALIVE_HOME_ENABLED=true` and retest `/`, `/alive-preview` (must remain 404), all Explore/Infographic routes, routing policy and BYOK disabled gates.
- A public deploy would require a separate hosting/privacy/security review and explicit action; C6 does not create it.
- Rollback: set `DOT_ALIVE_HOME_ENABLED=false` for the rollback build, redeploy the last known good release, or revert the cutover branch. Don't assume a runtime env change automatically invalidates a static page.

## Next milestone gate

Ask for terminal results and **one screenshot of `localhost:3000/`** plus mobile viewport feedback. After C6 is green and the user approves, discuss a separate controlled `main` merge and launch checklist. No new visual creatures or provider functionality in this stage.
