# DOT AI — Explore V1 Private Portfolio Release Readiness Audit

**Audit date:** 2026-10-27  
**Branch:** `feature/v1-release-readiness-audit` (based on C4A)  
**Evidence:** Source-level inspection of existing main student routes and API guards, plus user Windows verification of C4A; **not** a security penetration test or deployment verification.

## Verified C4A input to this audit

- User-provided Windows output: C4A 16/16 focused; full 213/213 files, 3,546 passing and 2 skipped; TypeScript clean; production Next build successful; Git clean.
- Lint exited with **0 errors, 1 warning** for an unused `clone` helper in `tests/e4b3cAMC4ASemanticPlanning.test.ts`. That helper is removed in this *new audit branch* only; a new Windows lint pass remains pending.
- The Vite config native-loader warning is separate from the app-release checklist and nonfatal in that verified run.

## Product / route inventory

| Route | Observed source behavior | Candidate employer demo |
|---|---|---|
| `/` | StudentHome: prompt form and cards, sends only curated topic matches to routes; explicitly warns unsupported prompts | Good entry, but curated capabilities need stronger prominence |
| `/explore` | Classic student Explore lesson; allowlisted `sun-earth-motion` and `circuit-components`; safe fallback on unsupported URL topics | Main guided lesson demo |
| `/explore?experience=adaptive` | Opt-in curated AH adaptive DOT illustration gallery via AK selector | **Recommended visual flagship** (Rocket → Focus → Deep, then Flower/Network) |
| `/infographic` | Existing student learning/opt-in AL; educational capability is secondary to V1 Explore | Optional secondary tab, not release blocker |
| `/studio` | Original DotWorkspace/Engine Lab still available | Optional advanced/technical showcase; UX requires QA |
| `/ag-preview`, `/ah-preview`, `/aj-preview`, `/am-preview`, `/am-c3d-preview` etc. | Separate experimental pages retained by production build | **Not** the primary employer journey; never present prototypes as production-complete |
| `/api/ai/explore` | production-guarded local mock route; no public Gemini capability | Remain disabled in public-facing deployment |
| `/api/ai/infographic`, `/api/ai/plan` | opt-in development-only routes, require separate authentication/rate-limit/cost review for any public AI service | Leave disabled |
| `lib/c4SemanticObjectPlanning.ts` | isolated curated recipe intent planning contract; no scene writes or network | Not wired into student experience, do not advertise as online AI generation |

### Audit details grounded in code

- `components/StudentHome.tsx`: prompt matches are fixed local destinations; status says offline demo supports two Explore topics, and cards include Sun & Earth and Circuit components. **The adaptive visual gallery is not currently a suggested home card.**
- `components/AkExplorePageSelector.tsx`: default route preserves Classic; only the literal `experience=adaptive` selects AK. The entry is a separate `Try adaptive DOT objects` button in Classic Explore.
- `components/AkStudentAdaptiveExplore.tsx`: curated object choices, depth modes, part focus, mobile-aware AJ density, and read-only scene geometry; no provider dispatch.
- `lib/exploreTopicRouting.ts`: allowlist only and explicit safe fallback. No arbitrary user topic handling.
- `app/api/ai/explore/route.ts`: returns 403 unless development and explicitly locally enabled. Infographic and plan routes similarly guard development mode.
- `.gitignore`: excludes `.env*` and `.next`. This alone does not certify deployment secret management.
- `README.md`: still the create-next-app boilerplate. Needs a truthful project README for CV review.
- `next.config.ts`: no dedicated web-site authentication configuration observed. **Cannot infer access restrictions at hosting level from source alone.**
- `app/studio/page.tsx`: loads the full DotWorkspace; deliberately preserved as Engine Lab.
- Red `1 Issue` bubble appeared in C3D screenshots; its actual message remains **unexamined**. Do not assume it is safe to dismiss.

## P0: Required before sending a private live URL to employers

1. **Security & access:** Choose restricted hosting/project auth (site access is separate from GitHub privacy); verify logged-out requests are denied. Audit any preview/public deployment aliases and API routes. Do **not** expose Gemini/Google credentials, Windows Credential Manager material or developer-only HTTP endpoints. Deployment configuration is not present in this repo review.
2. **Browser release QA:** At 1440px desktop, 390px phone and keyboard navigation, test `/`, Classic `/explore`, opt-in adaptive `/explore?experience=adaptive`, `/infographic` if advertised. Check `prefers-reduced-motion`, zoom, text contrast, touch target size, screenshots and browser console.
3. **Investigate prior Dev Overlay:** Open the exact `1 Issue` message in local Next.js dev; record stack trace and reproduce after a clean build. Do not claim zero runtime errors until checked.
4. **End-to-end student journey:** Home → suggested lesson → select scene/object → progress teaching steps → restart/back → adaptive Rocket overview/focus/deep → return home. Confirm reset actually behaves and no hidden route dependencies.
5. **Re-run Windows evidence on intended release commit:** focused affected tests, full regression, `npx tsc --noEmit`, `npm run lint` with *0 warnings preferred*, `npm run build` and clean `git status`. Stop Next dev before build to avoid stale generated `.next/dev/types`.

## P1: Strongly recommended before first employer viewing

1. **Homepage discoverability:** Add an obvious curated `Explore DOT Objects` card linking to `/explore?experience=adaptive` and make Rocket the flagship; never imply arbitrary-topic AI success. Preserve classic Sun/Earth + circuit cards and default routing. Requires separate UI implementation/review.
2. **Truthful README:** Replace boilerplate with project mission, architecture diagram, React/Next.js/TypeScript/Vitest stack, curated user journeys, typed AH recipe + AJ density + E3 inspection, strict offline/liveness boundaries, local start commands, tests, and screenshot placeholders. No raw keys, credential instructions, or false public live inference claims.
3. **Student-oriented demo copy:** Clearly distinguish curated offline lessons, optional adaptive visual styles, and the *restricted developer-only* live Gemini proof-of-concept (one previously approved test, visually limited).
4. **Reduce prototype clutter:** Decide whether experimental preview routes should be excluded from a restricted employer deployment, put behind extra gating, or simply left unlinked. Build output includes them, even when not linked.
5. **CV / portfolio screenshots:** Show actual app experience (e.g. adaptive Rocket in overview and deep inspection, E3 circuit guide), not model-generated mockups. Note employer viewing restrictions and tested deployment URL when ready.

## Deferred (not V1 blockers)

- Reliable arbitrary-topic visual object generation; C4 plans used by Gemini automatically.
- Fully general physically correct object simulations, automatic component grammar, and all bicycle mechanical fidelity details.
- Hybrid DOT Object Engine V2; 3D V3; public billing/authenticated AI endpoint; collaboration/Studio V2.

## Suggested smoke script (manual browser protocol)

1. On localhost and later on the restricted deployment, open `/` at desktop/phone.
2. Click curated Sun/Earth card, verify lesson appears and UI is responsive.
3. Click Circuit components, inspect battery, switch, bulb, use Next/Previous and one guided highlight/motion, reset view.
4. Open `/explore?experience=adaptive`; select Rocket, part Focus, Deep Inspect, back Overview; select Flower and Neural network.
5. Visit `/infographic` only if portfolio prominently advertises it; do not assert edit/publish features not verified.
6. Check navigation Home/Explore/Engine Lab, keyboard controls and reduced-motion.
7. Attempt disallowed prompt in home form: should explain supported topics rather than call a provider.
8. Test production disabled AI routes with a harmless request and confirm a denied status; do **not** include credentials.
9. Verify the private-site gate with an unauthenticated browser session.

## Go/no-go

- **C4A functional test verdict:** PASS on user's C4A branch (lint warning noted); isolated semantic planning still not a production AI generator.
- **V1 local developer/demo readiness:** **CONDITIONAL**, pending visual/browser QA and no unresolved runtime issue.
- **Private employer deployment readiness:** **NOT YET VERIFIED**, blocked until access control, production route verification and real deployed-site smoke test.
- **Public open-ended Gemini availability:** **NO**. Never turn on without a separately approved authenticated/cost-controlled design.
- **Release authorization:** Owner's explicit approval needed before exposing any private deployed URL to external audiences or publishing publicly.
