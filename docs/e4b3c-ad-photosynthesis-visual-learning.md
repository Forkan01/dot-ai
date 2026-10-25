# E4-B3C-AD — Meaningful Photosynthesis DOT Visual Learning

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-ad-photosynthesis-visual-learning`
**Parent accepted milestone:** AC functional acceptance, commit `1244a5a28fbd903066047168776332a564523af6`.
**Status:** Windows functional verification PASSED; Stage 1, Mix (Stage 2) and Make (Stage 3) desktop visual checks PASSED on October 25, 2026. Implementation frozen. Mobile, keyboard, reduced-motion and contrast QA remain separate. No second Gemini call.

## Why AD was needed

The user clarified that the original AC screenshot was captured after zooming out to fit the entire page, explaining the apparent small font. AC's **real issue** was that it showed generic circle/square/triangle primitives named Capture/Mix/Make, not visually recognizable photosynthesis. Do not treat zoomed screenshot scaling as evidence of a native font-size defect.

## Scoped changes

Six **new files** only, without modifying prior accepted AD-parent source, native transport, storage, APIs, routes or main workspace:

- `lib/photosynthesisDotVisuals.ts` — pure deterministic DOT geometry for sun and rays, leaves and stem, roots, a water droplet, a CO₂ molecule, a sugar hexagon and an oxygen molecule; stage-tagged directional flow paths; conceptual teaching notes.
- `components/AdPhotosynthesisExperience.tsx` — isolated client-controlled guided stage focus, particle-owned glyphs, path animation, explanatory annotations and responsive infographic cards.
- `app/ad-preview/page.tsx` — isolated statically renderable server page whose content derives from the synthetic AC photosynthesis fixture; no network or credentials.
- `app/ad-preview/ad-preview.css` — scoped motion styling honoring `prefers-reduced-motion`.
- `tests/e4b3cADPhotosynthesisVisuals.test.ts` — 20 offline tests on particle geometry, stage causality, inherited Gemini text, rendering, safety and invariance.

## What it does

Starting from `previewGeminiAsDotLessons(acSyntheticPhotosynthesisEnvelope()).steps` (the **public educational text** from the single successful live AB request, replayed with a synthetic envelope), `buildPhotosynthesisVisualStory` requires exactly Capture/Mix/Make and creates a curated biology-specific illustration. Every physical glyph is formed from sampled DOT points, curves, rings and connected segments: it is **not** a photo or emoji and is **not** falsely attributed to new Gemini scene generation.

The meaningful flow is: sunlight -> leaf; carbon dioxide -> leaf; water -> roots; leaf -> sugar and oxygen. The light path is highlighted in Capture; water and CO₂ in Mix; sugar and O₂ in Make. Roots and leaves always remain recognizable to support context. An active moving dot traces each emphasized path; users can select stages directly or use Previous/Next controls; a reduced-motion browser setting hides moving particles without hiding meaning.

Below the diagram, a responsive three-card infographic shows the same teaching sequence with arrow separators **outside** text cards, rather than across the text. The design uses readable regular-size text at browser 100% zoom. Do not infer typography problems from a previous intentionally zoomed-out screenshot.

**Scientific note:** This is a simplified conceptual learning diagram, not a stoichiometrically balanced chemical equation or simulation. A curated annotation clarifies that sunlight contributes energy, not material that mixes with water. Sugar is represented by a symbolic hexagon, and CO₂/O₂ by simplified molecular glyphs. AI text is marked unverified and should receive educational review; no provider-generated claims are represented as validated science.

## Security and architecture

- No modification to AC / Explore / Infographic core contracts or their routes.
- No second API trial and no call to Gemini or other providers.
- No key import, Credential Manager access, API request, newly initialized ledger, AI client tool or billing.
- The 72-particle AC teaching preview still exists unchanged. AD is a **detached semantic visualization layer**, not a newly persisted DOT object format or replacement of the existing low-level scene graph.
- No automatic approval or persistence. The local interaction affects only stage focus of the isolated demonstration; it does not alter user projects.
- New stage narration references and enriches the synthetic AC response rather than accepting arbitrary LLM topics. Unsupported text/stages fail closed.

## Windows verification

From AC branch:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-ad-photosynthesis-visual-learning
git status
npx vitest run tests/e4b3cADPhotosynthesisVisuals.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected only (not yet verified):** new AD suite 20 passed, full suite 3,228 passed and 2 skipped across 197 test files; TypeScript, lint/build pass, git clean. The Next.js route list should include `○ /ad-preview` alongside previously accepted `○ /ac-preview`.

If those checks pass, launch local-only development server:

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

Open `http://127.0.0.1:3000/ad-preview` in your own browser at **100% zoom**. Use the three step buttons and Next/Previous: verify physical glyph recognition, input and output directions, active-path animations, readable cards, mobile-width layout, and absence of overlap or clipping. Share a screenshot taken at regular zoom (multiple captures if necessary), and any build failures. The server must stay on loopback.

## Next after user acceptance

Once AD passes local functional and visual QA, review stronger object-based interaction and guided DOT camera/motion storytelling. Integrating the isolated page with the main student UI, broad-topic semantic generation and any new live Gemini request are **separate** changes subject to approval and safety review.

**Do not re-run AB `LiveOnce` using the earlier one-request permission.**


## Windows verification and Stage 1 screenshot review — October 25, 2026

The user pulled the minimal lint-fix commit `ccee059da1f02d77c04283e2a09fc480cfa04af7` (a JSX-safe apostrophe entity inside AD's disclaimer), and provided Windows terminal output plus **three screenshots captured at explicitly confirmed 100% Chrome browser zoom**.

| Check | Directly observed |
| --- | --- |
| New AD suite | 20 of 20 tests passed |
| Full regression | 197 of 197 test files passed; 3,228 passing and two skipped |
| TypeScript | `npx tsc --noEmit` passed (prior run on unchanged code except the later JSX entity correction) |
| ESLint | **Passed after** apostrophe correction, zero errors/warnings reported |
| Next.js build | 9/9 static pages generated, including `○ /ad-preview`; build passed |
| Git | Correct `feature/e4b3c-ad-photosynthesis-visual-learning` branch, up to date, clean worktree |
| Local site | `npm run dev -- --hostname 127.0.0.1` ready; `GET /ad-preview?...` returned HTTP 200 |

**Observed browser visuals (Stage 1 — Capture):**

- A large central SVG successfully displays sunlight as an articulated DOT sun with rays, green dotted leaves/stem, dimmed CO₂ and H₂O input actors, roots, and symbolic sugar and O₂ products.
- Sun-to-leaf route and animated light-energy marker are shown in the active Capture stage. Stage indicator reads `Guided step 1 of 3`.
- The Stage 1 copy differentiates sunlight as an energy source rather than an ingredient mixed into water.
- The scrollable view shows stage controls and a separate three-card Infographic panel. Text is readable at 100% browser zoom and flow arrows are between cards, not through card text.
- Screenshot 1 and 2 show adjacent scrolled viewport positions of the same canvas; clipping at the browser screenshot boundary is **not** evidence of content clipping.
- Some inactive actors/labels are intentionally very low contrast in the Stage 1 focus view. Future accessibility tuning should examine whether their meaning remains sufficiently discoverable.

**Not independently established by screenshots:** Whether pressing Mix/Make, Next/Previous, and card selection updates the highlighted actor/path as intended; keyboard focus operation; reduced-motion testing; mobile-width rendering; color contrast measurements. Automated tests establish the existence and consistency of the controls and selected-stage data, not manual interaction across all states.

**Acceptance disposition:** AD's source, geometry, TypeScript, tests, lint, build, route, and initial 100%-zoom visual review passed. Freeze the implementation for this verified baseline; classify remaining browser interaction and responsive/a11y observations as QA still to check rather than silently declaring all stages browser-tested. This record is documentation only and does not change AD app/engine code.

**Security preserved:** No new credential access, Gemini request, persistent one-use ledger, deployment, or modification to previously accepted APIs/routes. Existing AB first-trial authorization was fully consumed and MUST NOT be reused.


## Stage 2 and Stage 3 interactive desktop visual verification — October 25, 2026

The user followed up with four additional screenshots of the local `127.0.0.1:3000/ad-preview` browser page and wrote, "I think it worked as you expected." These follow the previously supplied three Stage 1 screenshots at explicitly confirmed 100% browser zoom. They establish visual behavior of the remaining stage selections:

- **Stage 2 / Mix**: the CO₂ molecule, H₂O droplet, roots, and green leaves are brightly highlighted; the CO₂-to-leaf and H₂O-to-roots dotted paths are active with luminous particles. The Stage 2 text panel reads `STAGE 2 · MIX`, and both its guided-stage button and the middle Infographic card are visibly selected.
- **Stage 3 / Make**: the leaf remains highlighted, sugar and oxygen become bright; leaf-to-sugar and leaf-to-oxygen output paths are emphasized with luminous particles. The Stage 3 text panel reads `STAGE 3 · MAKE`, and its guided-stage button and the rightmost Infographic card are visibly selected.
- The Infographic's three responsive cards remain legible and arrows remain outside the cards in the supplied desktop screenshots. Cropped image boundaries are due to browser scrolling and do not show internal content truncation.

**Desktop outcome:** The screenshots now cover Stage 1 Capture, Stage 2 Mix and Stage 3 Make. Stage-dependent visual object emphasis, direction flow, guided copy and synchronized infographic selection are accepted. The screenshots show luminous path particles at those moments; they do not independently certify smooth animation frame cadence.

**Remaining pre-release QA not shown:** mobile viewport layout; keyboard and screen-reader navigation; explicit Next/Previous and card click transitions as input mechanisms (although the selected results are evident); reduced-motion setting and quantitative contrast. The intentionally dim inactive objects may merit an accessibility review. These do not reopen the accepted desktop visual baseline.

**AD milestone disposition:** Desktop functional and three-stage visual acceptance is complete. Freeze source, tests, and accepted transport as-is. No second Gemini call, browser-to-provider integration, credential read, project mutation, or billable action occurred. Any next AE object-inspection implementation needs a new explicitly approved branch and will keep native/provider code frozen.
