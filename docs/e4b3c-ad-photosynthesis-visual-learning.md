# E4-B3C-AD — Meaningful Photosynthesis DOT Visual Learning

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-ad-photosynthesis-visual-learning`
**Parent accepted milestone:** AC functional acceptance, commit `1244a5a28fbd903066047168776332a564523af6`.
**Status:** AD implementation written; Windows verification and browser visual QA pending.

## Why AD was needed

The user clarified that the original AC screenshot was captured after zooming out to fit the entire page, explaining the apparent small font. AC's **real issue** was that it showed generic circle/square/triangle primitives named Capture/Mix/Make, not visually recognizable photosynthesis. Do not treat zoomed screenshot scaling as evidence of a native font-size defect.

## Scoped changes

Five **new files** only, without modifying prior accepted AD-parent source, native transport, storage, APIs, routes or main workspace:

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
