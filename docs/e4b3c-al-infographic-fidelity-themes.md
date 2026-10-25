# E4-B3C-AL — Infographic Fidelity and Teaching Themes

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-al-infographic-fidelity-themes`
**Parent (accepted AK baseline):** `2e666e4732971cd5d3a7aeca4df1be7b1346247a`.
**State:** **AL corrected Windows automated and representative desktop visual baseline ACCEPTED October 25, 2026:** 28/28 AL tests, 205/205 test files, **3,420 passed and 2 skipped**, TypeScript/lint/build green, semantic route HTTP 200, Git clean. The explicit pixel `line-height` correction removed the huge left-panel vertical gaps in the user-provided desktop Midnight-theme screenshot; the earlier Paper-theme and fins screenshot was also legible. **Mobile, keyboard, reduced-motion, remaining topic/theme combinations and performance QA remain open.** No provider access or scene/project writes.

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


## Windows regression and initial visual evidence — October 25, 2026

User supplied a complete local PowerShell transcript from `feature/e4b3c-al-infographic-fidelity-themes` with the following observed facts:

| Verification | Actual local result |
| --- | --- |
| Focused AL test run | **27/27 passed** (one file) |
| Whole Vitest regression | **205/205 files passed**, **3,419 passed**, 2 skipped (3,421 total), 0 failed |
| TypeScript | `npx tsc --noEmit` green |
| ESLint | `npm run lint` green, no reported errors/warnings |
| Production build | Next.js **16.3.5** green; **15/15 static pages** generated, dynamic `ƒ /infographic` and `ƒ /explore` included in route table |
| Local HTTP | Original `/infographic` and opt-in `/infographic?experience=semantic` both returned HTTP **200** |
| Git | Tracking the AL branch, **nothing to commit, working tree clean** |

The previous Vite/Vitest configuration future-compatibility notice appears in the log but is nonfatal. Prior T24/T25 Infographic and Explore regression tests all passed.

### Two desktop screenshots at default browser zoom

- **A1** confirms the genuine student `/infographic?experience=semantic` URL, Paper theme selected, Rocket topic, Detailed mode, **1,191 DOT points**, readable guided learning cards, and `Classic Infographic` return link. However, most of the **upper left illustration card looks unexpectedly empty** in this frame; the title and drawing are not visible despite the count badge.
- **A2** confirms a rendered recognizable Rocket DOT illustration on its intentionally dark canvas within the Paper theme. The teaching-focus panel reads **Part 3 of 4 · Notice the fins**, and the fins are strongly emphasized relative to the other semantic parts. The displayed figure is clear and the overall layout is visually consistent with the prior AH/AJ render style.

**Disposition:** Accept the **automated functional baseline**, and accept **Paper theme legibility plus named-part highlighting as representative visual evidence**. Do NOT sign off the entire AL desktop visual route until the upper-left blank-panel observation is checked after a hard refresh and the user verifies that the illustration header/drawing appear at their intended position. There is not yet enough evidence to attribute this to a persistent CSS bug, a transient paint/loading state, a scrolling capture difference or a browser condition.

**Remaining visual QA:** at 100% zoom perform Ctrl+Shift+R and inspect initial left panel before scrolling; verify title and drawing are visible without a large empty gap; switch Paper to Midnight and High Contrast and back; test Flower and Neural network, narrow ~390px layout, keyboard focus and reduced motion, previous/next selection and classic-return interaction. No FPS or memory improvement is claimed.

**Source freeze:** This acceptance update is documentation-only; original T24/T25 canvas, AL implementation source, provider/native Gemini scripts and application persistence are unchanged. No new provider request or credential read.


## AL pixel line-height layout correction — October 25, 2026

The user supplied a new screenshot of `/infographic?experience=semantic` at **25% Chrome browser zoom**. The entire 1280 CSS-pixel content column was naturally reduced to around 320 physical screen pixels, but an **independent layout bug** produced massive vertical gaps in the left infographic card: the semantic title appeared well below the panel start and the DOT rocket illustration was pushed even farther down. This confirmed the earlier unexplained blank first screenshot was not acceptable design.

**Root cause (verified by reviewing AL source):** `resolveInfographicTypography` returns `lineHeightPx` as a numeric *pixel count*. The AL React component incorrectly passed `style={{lineHeight: titleType.lineHeightPx}}` and the same for `bodyType`. React/CSS interprets numeric `line-height` as a **unitless multiplier**, so a 31.7 pixel intended line height became roughly 31.7 × font size in pixels, creating enormous whitespace. The original T24 typography utility is correct and remains frozen.

**Small AL-only patch:** convert to explicit CSS pixel strings (`lineHeight: \`${titleType.lineHeightPx}px\`` and `lineHeight: \`${bodyType.lineHeightPx}px\``) in `components/AlStudentSemanticInfographic.tsx`. Add a targeted SSR `line-height:NNpx` regression check in the AL focused test suite. No AH/AJ geometry, T24 typography/themes/validators, scenes, API, persistence, or previously accepted component was altered.

**Verification gate OPEN:** Rerun focused **28** AL tests; expected full suite **3,420 passing + 2 skipped** across **205 test files**, `npx tsc --noEmit`, lint and build. These are test **targets**, not observed results. Start the local server and open the AL page at **100% zoom** to inspect first-screen layout with Paper, Midnight and High Contrast themes. At 25% zoom the centered column will still be tiny by design; the abnormal extra **vertical gaps must be gone**. Only then consider this specific visual issue fixed/accepted.


## Corrected-layout Windows and desktop screenshot acceptance — October 25, 2026

The user pulled the AL pixel-unit fix through commit `7b30da3`, then shared a complete second Windows regression log and a **100% Chrome zoom** screenshot of `/infographic?experience=semantic` on the **Midnight** theme, Rocket, Detailed. The user confirmed that it 'looks perfect now'.

| Gate | Observed result |
| --- | --- |
| Focused AL tests | **28 / 28 passed**, including new regression for `line-height:NNpx` |
| Whole test suite | **205 / 205 files passed**, **3,420 passed, 2 skipped**; no failures |
| TypeScript | `npx tsc --noEmit` passed |
| ESLint | `npm run lint` passed, no reported errors/warnings |
| Next.js production build | **Next.js 16.3.5**, successful compilation, TypeScript, 15/15 static pages generated; dynamic `/infographic` route included |
| Git | On `feature/e4b3c-al-infographic-fidelity-themes`, tracking origin, **working tree clean** |
| Local browser route | `/infographic?experience=semantic&utm_source=chatgpt.com` served HTTP **200** |

**Visual result:** In the 100% zoom Midnight screenshot, `Inside a rocket illustration` appears near the top of the left panel, its short subtitle is immediately below, and the DOT-built rocket follows directly in the dark canvas without the former hundreds-of-pixels empty vertical gaps. The right guided learning panel begins at the same vertical level; Step 1–3 are legible. A prior Paper-theme screenshot established readable theme contrast and showed the selected fins. The browser capture is scrolled partway down, so it does not reverify every header/control on the same frame.

**Disposition:** Freeze/accept the AL **functional, compatibility, pixel-unit layout regression and representative Desktop Paper/Midnight design baseline**. The exact CSS line-height fault is resolved. These results do not certify full mobile/keyboard/reduced-motion accessibility, High Contrast rendering, other recipe visuals, actual performance on low-end hardware or a persisted integrated editable infographic scene. The original T24/T25 editor and Classic Infographic remain frozen.

**Scope:** This acceptance record changes documentation only. No follow-up code/scene/provider/credential/hosting actions are authorized or performed.
