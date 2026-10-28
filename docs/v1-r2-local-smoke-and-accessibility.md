# DOT AI — V1-R2 Local Smoke and Accessibility Gate

**Status:** Source and tests committed; no Windows execution or browser inspection performed yet.  
**Parent branch:** `feature/v1-portfolio-experience-polish` (whose Windows verification is also pending).  
**Scope:** One additive, loopback-only runtime smoke script; one scoped CSS focus rule; an npm command; and offline tests. **No Gemini API calls, no deployment or secrets, no changes to accepted scene generation, routes, or engine behavior.**

## What R2 measures

- A production-mode local Next instance responds with HTTP 200 and expected HTML markers at:
  - `/`
  - `/explore?topic=sun-earth-motion`
  - `/explore?topic=circuit-components`
  - `/explore?experience=adaptive` (Rocket)
  - `/infographic?topic=sun-earth-motion`
  - `/studio`
- Production-disabled `POST /api/ai/explore`, `POST /api/ai/plan` and `POST /api/ai/infographic` each return **403** to a harmless invalid payload.
- Redirects are not followed, any non-200 HTML/non-403 API result fails, and the script accepts **only** `127.0.0.1` with a validated numeric TCP port.
- `app/explore/ak-explore.css` now provides a consistently visible keyboard focus outline for adaptive HTML buttons/links and SVG role-button part targets while preserving its existing reduced-motion CSS.

## Windows steps — verify code first

Stop any currently running Next dev instance. In the existing repository:

```powershell
git fetch origin
git switch --track origin/feature/v1-r2-local-smoke-and-a11y
git status
npx vitest run tests/v1ReleaseLocalSmoke.test.mjs tests/v1PortfolioExperiencePolish.test.ts tests/e4b3cAKExploreIntegration.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

Expected focused count is **44** tests (10 R2 smoke unit tests, 10 R1 homepage tests, 24 AK tests). Full-suite actual counts and warnings should come from the Windows terminal, not an estimated claim.

## Production local HTTP smoke

In **Terminal A** (after successful `npm run build`):

```powershell
npm run start -- --hostname 127.0.0.1
```

In **Terminal B** in the same repository:

```powershell
npm run smoke:v1
```

For a non-default *loopback* port: start `npm run start -- --hostname 127.0.0.1 --port 3001` and run `npm run smoke:v1 -- --port=3001`. A passing run should report **9/9 local HTTP checks**: six HTML route checks and three denied AI route checks.

**Important limitations:** This is a **server HTTP smoke**, not a browser automation. It does not evaluate hydration, React event handlers, Dev Overlay warnings, visual accuracy, keyboard focus navigation, mobile overflow, physical correctness, authentication, or whether the host is really private. A false green result can occur if a page server-renders but client interactivity fails. **Do not use the smoke result as deployment approval.** Leave developer AI flags disabled when running it; it intentionally aborts on unexpected non-403 results.

## Manual browser acceptance (separate)

Use a normal browser with production `next start` for the first pass, then stop it and run the local **dev** server separately to investigate the red `1 Issue` overlay seen in prior screenshots.

| Test | Desktop (~1440×900) | Narrow phone (~390×844) |
| --- | --- | --- |
| Home | Featured Explore DOT Objects button, cards, no misleading AI promise | No overflow, readable call-to-action, no cutoffs |
| Adaptive Rocket | Select Hull via button and SVG, Look closer, Return to overview, change to Flower | Thumb/touch targets and labels, focus, SVG viewport |
| Classic Circuit | Guided Step Next/Back, object inspector, highlight, restart | Inspector/controls reachable without clipping |
| Classic Sun/Earth | Scene loads and selectable items remain interactive | Responsive canvas and navigation |
| Navigation | Tab/Shift+Tab focus clearly visible, Enter/Space activates buttons | Same with keyboard emulation or hardware keyboard |
| Reduced motion | Browser emulate `prefers-reduced-motion: reduce` and verify no unwanted camera animation | Same |
| Browser console | Record any errors/warnings and their routes | Record independently |

For the **red `1 Issue` overlay**, click the badge and save the exact message and stack trace; do not assume the issue is fixed because tests/build pass.

## Private portfolio hosting — separate hard release gate

The codebase has no tested hosting-level site authentication. Keeping a GitHub repository private is **not** sufficient to protect a deployed Next.js URL, including the legacy `/studio` and experimental preview paths. Before sending a live website to employers, verify access controls across all app routes, assets, and APIs using a logged-out browser/client; obtain owner approval for the chosen hosting and audience. Do **not** enable unrestricted public AI inference or deploy Windows Credential Manager material.

## Exit criteria

- Focused, typecheck, lint, full Vitest and build pass on the intended branch.
- Local production smoke returns 9/9 and AI routes demonstrably return 403.
- Desktop/phone interactions and keyboard/reduced motion documented.
- Prior Dev Overlay issue investigated and resolved if genuine.
- Host-level private access verified **before** any external distribution.

**Release verdict remains blocked until these checks and the separate access-control verification actually occur.**
