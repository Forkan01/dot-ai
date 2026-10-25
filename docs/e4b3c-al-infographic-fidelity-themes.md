# E4-B3C-AL — Infographic Fidelity and Teaching Themes

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-al-infographic-fidelity-themes`
**Parent (accepted AK baseline):** `2e666e4732971cd5d3a7aeca4df1be7b1346247a`.
**State:** AL source implemented on isolated branch; **Windows regression and desktop/mobile visual QA PENDING**. No provider access or scene/project writes.

## Why this integration is phased

The next approved roadmap step after AK is **AL — Infographic Fidelity & Teaching Themes**. The existing T24/T25 student Infographic Mode uses `StudentInfographic` + `InfographicLivePreview`, Canvas2D dot/relationship layers, and a T24 text/panel/link schema with existing themes and responsive type. AH/AI/AJ added a different, read-only semantic visual recipe renderer used in the newer Explore surface. Directly replacing T24 scene rendering or serializing AH recipes into T17/T24 scenes would require another explicit design and migration milestone.

**AL is a reversible real-route integration, not a new standalone dev lab:** normal `/infographic` continues using the original T24/T25 canvas unchanged, with a small opt-in link to `/infographic?experience=semantic`. The exact literal query activates a new student-facing, purely offline infographic that combines:

- Real AH named object parts and independent semantic curves for **Rocket, Ringed planet, Flower and Neural network**.
- AJ's bounded, curvature-aware **Dot Stroke / Dot Illustration** outputs and the same Desktop, Balanced and Mobile responsive quality budgets. A persistent DOT data set is never written.
- Strictly validated **T24 `DotInfographicLayerV1`** (text nodes, step panels, `explains` links to existing object-part identities, and `flows-to` links between explanatory tour steps). A tour is a *reading sequence*, not a false claim that one rocket component physically causes the next.
- Existing **T24 Midnight, Paper and High Contrast** visual theme tokens, with validator-verified text/link contrast and actual `resolveInfographicTypography`-based heading/body sizes in the new page.
- Responsive learner-facing HTML reading cards and an interactive SVG illustration. Buttons select named parts and update the highlighted contour and explanatory focus; high detail can be reduced on mobile without changing semantic identity.

## Exact file changes

| Path | Scope |
| --- | --- |
| `lib/semanticInfographicTours.ts` | New curated four-topic lesson compilation to T24 schema, stable AH object-part refs, read-only flags |
| `components/AlStudentSemanticInfographic.tsx` | New student infographic UI with selectable step tour, point-budgeted illustration, themes, typography, native buttons and responsive layout |
| `components/AlInfographicPageSelector.tsx` | New server-side strict query selector, synchronous original `StudentInfographic` fallback |
| `app/infographic/page.tsx` | **Only modified pre-existing application source:** sync default and Promise-valued Next.js query selection via async child. Classic source itself is not modified |
| `app/infographic/al-infographic.css` | New scoped focus/reduced-motion styling, no global T24 changes |
| `tests/e4b3cALInfographicFidelityThemes.test.ts` | **27 new offline tests** for classic SSR, query allowlist, exact T24 validation, themes/contrast/typography, AH/AJ semantics, 3 responsive budgets and no-provider restrictions |
| `docs/e4b3c-al-infographic-fidelity-themes.md` | This runbook |
| `docs/dot-adaptive-visual-fidelity-roadmap-v1.md` | Roadmap status entry only |

Existing accepted `/explore`, Classic `/infographic` component implementation, T24 scene editor, T24 themes, T24 typography, T24 validators, semantic AH recipes, AJ geometry, prior tests, all API routes, saved projects and Gemini native transport are **frozen**.

## Navigation and behaviors to verify

Default Classic Infographic is unchanged at `http://127.0.0.1:3000/infographic`. A floating `Try semantic DOT infographics` link opens the exact `?experience=semantic` route, while the opt-in experience has a `Classic Infographic` link back. Duplicate/malformed/unknown experience values must fail closed to Classic.

The opt-in experience starts with the Rocket and a validated four-step teaching tour. The selected part is highlighted in the DOT illustration, while other authored parts remain visible for context. The learner can choose any topic, select a step in the card list, or move Previous / Next. Steps use identical descriptions to the validated AH source and cannot create or edit persistent scenes. Choosing Outline / Detailed switches between bounded AJ fidelity modes; selecting Paper, Midnight or High Contrast changes only the presentation tokens and type. There is no external AI request and no automatic educational truth verification.

**Theme note:** The page's reading surface and panels follow T24 tokens, while the DOT illustration remains against an intentionally dark fixed drawing field, ensuring pale authored DOT colors do not disappear on Paper. This is a design choice, not a verified WCAG audit of the entire combined UI.

**T24 compatibility note:** The newly validated overlay is held in local in-memory tour data; it is **not automatically serialized as a T24 saved document** or converted into a `MultiObjectScene`. The opt-in page uses HTML for guided cards and SVG for AJ dots, so it does not claim to be T24's existing editable Canvas2D scene player. True editable single-scene integration is a future separately approval-gated task.

## Windows PowerShell verification

Stop your previous `npm run dev` with `Ctrl+C`, then from accepted AK:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-al-infographic-fidelity-themes
git status
npx vitest run tests/e4b3cALInfographicFidelityThemes.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected, NOT locally verified:** 27/27 focused AL tests; whole project **3,419 passed + 2 previously skipped**, **205** passing test files, TypeScript and lint clean, Next.js production build successful and clean Git worktree. The `/infographic` route may now be dynamic (`ƒ /infographic`) because it resolves request search parameters, analogous to AK's accepted `/explore`. The actual PowerShell output takes precedence, and any failure must be corrected only within authorized AL sources. Do not modify existing T24/T25 or Explore tests to disguise a compatibility regression.

Run the local loopback server:

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

### Browser QA at 100% zoom

1. Open **classic** `/infographic` and confirm its original DOT Canvas explanation, guided teaching controls, edit/approval interactions and any existing export buttons remain present; test a simple pre-existing interaction. Click the small opt-in link.
2. Confirm `/infographic?experience=semantic` renders DOT navigation, Rocket illustration on the left and **four named guided cards** on the right. Check the cards are logical educational steps, not a physically causal chain.
3. Click the Viewing window and Fins cards, then Previous/Next. The selected colored DOT part and its educational text should change without changing the others' semantic identities.
4. Switch **Midnight → Paper → High Contrast** and confirm text remains readable, card selection visible, DOT object recognizable. Toggle **Outline / Detailed**. The rendered dot count should change but no unexpected line should connect unrelated parts.
5. Try Ringed planet, Flower, Neural network. Check explanations, highlighting and their actual diagrams; specifically avoid unreadable neural connection crossings and loss of small moon/window details.
6. At around 390px CSS viewport width, compare Auto and Mobile budgets. Check reading order, wrapping, button reachability and absence of horizontal overflow. The right-side steps should stack below the drawing.
7. Test Tab/Shift+Tab and Enter/Space on native topic/step/theme buttons and reduced-motion preference. An actual user interaction test is required; source-level CSS/tests cannot certify keyboard usability or contrast in browser.
8. Verify `Classic Infographic` links back correctly and `?experience=unexpected` never opens the opt-in route.

Supply a screenshot of **Paper or High Contrast** with a non-first part selected, preferably desktop and narrow-window screenshots. The source and visual evidence must be reviewed before AL acceptance.

## Separation and security

Do not allow the one previously used Gemini one-shot permission to authorize new requests. **No live Gemini dispatch, credential reads, billing, project serialization, automatic AI scene generation, file exports, scene mutations, external deployment or merging** is introduced or authorized. Future editable T24/AH model convergence will need explicit approval.
