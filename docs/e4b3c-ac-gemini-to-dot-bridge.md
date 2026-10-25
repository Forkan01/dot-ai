# E4-B3C-AC — Gemini Generated Content → DOT Explore + Infographic (Offline Pilot)

**Date:** October 25, 2026
**Branch:** feature/e4b3c-ac-gemini-to-dot-offline-bridge
**Parent:** accepted first real Gemini HTTP 200 recording, commit 2db06ee9e8e980d6bcd49ee8b93f1419bee60846.
**Status:** WINDOWS FUNCTIONAL VERIFICATION ACCEPTED on October 25, 2026. All 196 test files, TypeScript, ESLint, build, and the isolated local visual page verified. Visual presentation has documented quality limitations; no further Gemini request.

## Purpose and accepted scope

The user approved beginning integration of Gemini-generated content with DOT AI's Explore and Infographic engines **offline first**, without enabling any further real Gemini calls. This builds on the successful one-off native Google request while preserving the previously approved scene, renderer, AI transport and student UI contracts.

Four NEW files, no modifications to frozen earlier milestone source:

- `lib/geminiDotOfflineBridge.ts`: pure, fail-closed extraction/three-step text parsing and shared conversion into existing validated Explore and Infographic contracts.
- `tests/e4b3cACGeminiDotOfflineBridge.test.ts`: 20 offline tests for genuine DOT geometry, teaching viewpoints, semantic infographic process-flow, approval/undo behavior, input rejection and no provider access.
- `app/ac-preview/page.tsx`: isolated static read-only page for viewing converted actual DOT dot groups, semantic Infographic nodes and lesson text. It does not change the main workspace or existing routes.
- `docs/e4b3c-ac-gemini-to-dot-bridge.md`: this document.

## Actual offline bridge

The bridge consumes an in-memory, already-returned Google `models.generateContent`-shaped response and extracts only **one** completed `candidates[0].content.parts[0].text` candidate. The pilot accepts exactly three sequentially numbered model steps marked with bold headings, each with bounded, plain teaching text. It rejects multiple candidates, incomplete output, parts containing nontext payloads, unexpected markup, malformed numbering, oversized responses and unsupported viewport sizes. It never imports the native Windows credential reader or HTTP transport. Provider usage/account metadata is discarded.

A synthetic fixture reproduces **only the public three-step photosynthesis text** observed in the first successful trial. It contains no keys, provider credentials, account IDs, usage receipts or billable request trigger. Other arbitrary Gemini outputs cannot be assumed compatible; a future expansion would need a supported structured schema and evaluation.

Explore output is a newly generated versioned E1 ExploreLessonV1 with exactly three uniquely owned visual objects, total 72 actual DOT particles, semantic teaching records, explicit conceptual relationships, an identity overview viewpoint, three focus viewpoints and a four-step E2-C2 teaching sequence. It passes through `previewExploreAiPlanningResponse`, `createExploreLessonPreview` and `createExploreTeachingStepPreview`. The output is strictly marked `unverified` and `requiresApproval:true`. This is a conceptual teaching sketch, not a biochemical simulation or model output validation.

Infographic output is a genuine T24 process-flow plan parsed by `parseInfographicAiPlan` and compiled by `previewInfographicAiPlan` into an editable V1 semantic infographic layer with validated nodes and links over the **same new scene** as Explore. The editor history remains empty. The accepted `approveInfographicAiPreview` and `undoInfographicEdit` are available to an explicitly invoked caller, but the bridge never auto-approves or mutates.

The `/ac-preview` route is a **noninteractive static inspection UI**, not the final shared workspace or an API endpoint. It shows DOT dots and semantic node positions but does not animate the lesson, navigate guided camera viewpoints, allow editing or connect to provider transport. Existing Explore and Infographic pages are untouched. This is an isolated functional integration and proof of renderer/contract interoperability rather than a deployed live Gemini UI feature.

## Security

No API calls, browser/network transport, Windows Credential Manager reads, secret handling, file writes, billing, deployment or native `LiveOnce` actions are introduced. The `LiveOnce` script must not be rerun: the user authorized exactly one real Gemini request and it already succeeded. This milestone does NOT provide unrestricted topic generation, source attribution, medical/scientific verification or any guarantee that the first model's explanation is factually perfect.

## Windows verification commands — safe and offline

From the existing accepted AB branch:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-ac-gemini-to-dot-offline-bridge
git status
npx vitest run tests/e4b3cACGeminiDotOfflineBridge.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected, not yet observed:** 20 focused AC tests, 3,208 passing + 2 existing skipped across 196 files; TypeScript, ESLint and Next.js build pass; clean Git. The pre-render route list should include `/ac-preview`. These expectations depend on first successful Windows verification; failures require narrow repair, not a real Gemini retry.

After passing build, optional local visual inspection (no provider):

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

Open `http://127.0.0.1:3000/ac-preview` locally. This is a static, synthetic presentation of three distinct Explore objects and a generated semantic process-flow diagram. It is not a published or authenticated site. Do not expose the local development server to the public internet.

## Future after AC acceptance

1. Validate AC on Windows and visually inspect the isolated page, correcting ONLY newly introduced AC code as necessary.
2. Build user-driven topic-specific structured Gemini generation with schema and validation, explicit editing/approval, bounded budget and abuse controls. Avoid reusing this one-time test authorization.
3. Integrate accepted AI proposals into the primary student Explore and Infographic workspace through preview/approve instead of editing legacy scene state automatically.
4. Separately approve any further real provider request, local credential read or internet-facing deployment; review authentication and billing controls before enabling anything live.

**Do not rerun AB `LiveOnce`. No new real Gemini request has been made during AC.**


## Windows functional acceptance and browser visual review — October 25, 2026

The user pulled AC commit `c095ff4301bfdf457d70209e9f5ff7fcfc5b0f30`, the narrow fix for TS2367 caused by checking `primitive-ref` after a map already excludes primitive references. Only `app/ac-preview/page.tsx` changed in that repair; all accepted AB and earlier code remained frozen.

**Verified on the user's Windows PC:**

| Check | Observed outcome |
| --- | --- |
| Prior focused AC test run | 20/20 passed |
| Prior full suite | 196/196 test files, 3,208 passed and 2 skipped |
| Prior ESLint | Passed |
| After narrow fix: `npx tsc --noEmit` | Passed |
| After narrow fix: `npm run build` | Passed; Next.js 16.3.5 8/8 static pages generated including `○ /ac-preview` |
| `git status` | Correct AC branch, synchronized and clean |
| `npm run dev -- --hostname 127.0.0.1` | Loopback-only Next.js dev server successfully started |
| Browser `/ac-preview` | HTTP 200, actual page shown in supplied screenshot |

**Visual evidence:** The screenshot shows three DOT particle-owned shapes (circle labeled Capture, square labeled Mix, triangle labeled Make), a separate infographic flow with three connected stage text/panels, and three guided teaching text cards. The side-by-side functional integration is demonstrable without any provider request. The screenshot contains no AI key.

**Visual QA observations requiring a separate approved follow-up:**

- Explore objects currently illustrate the dot renderer's primitives, not recognizable photosynthesis actors (sunlight, leaves, water, carbon dioxide, glucose and oxygen). This is a conceptual synthetic pilot, not a biologically accurate simulation.
- Infographic cards are narrow and lettering is small. Some longer step sentences appear cramped/clipped at the card boundaries in the observed viewport.
- The connector lines run through the content/cards rather than being clearly routed between stages.
- The isolated page is static: it does not play guided animation, support user object inspection, edit or apply scenes, or reuse the main student workspace UI.
- Design and responsive/browser acceptance therefore remain a separate milestone; do not mistake functional QA for visual production readiness.

**Acceptance decision:** AC's offline data translation, contract reuse, validation, isolated static rendering, no-network boundary and regression baseline are accepted and frozen. No code or test changes are made by this record. Human review/approval remains a required separate action for applying generated content. No new Gemini API request was made; the first real live AB request must not be retried under the old one-time consent.

**Next suggested milestone:** A separate new branch to improve the visual learning quality and eventually integrate reviewed AI-generated proposals with the existing main Explore/Infographic interaction systems, retaining existing source, tests, credentials, native transport and no-network default. No new live API or billable traffic without explicit fresh consent.
