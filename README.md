# DOT AI

**Interactive visual learning built from dots.** DOT turns curated concepts into inspectable, component-aware 2D illustrations and guided learning scenes. Its long-term direction is AI-assisted visual explanations with editable structure and meaningful animation, while retaining the ability to inspect the underlying DOT geometry.

> **V1 status:** An offline-first, curated student experience and a separately restricted developer-only AI proof of concept. DOT does **not** yet generate accurate illustrations for arbitrary questions, provide a public Gemini service, or simulate general real-world physics.

## Try the local V1 demo

Run with a supported Node.js/npm installation:

```bash
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open `http://127.0.0.1:3000`. The homepage's **Explore DOT objects** link opens the adaptive, curated illustrations. No API key or cloud-model access is required for these lessons.

| Local route | What you can try | Important limits |
| --- | --- | --- |
| `/` | Student-first homepage, prompt-to-curated-lesson router, featured interactive objects | The text form does not generate arbitrary topics or call Gemini |
| `/explore` | Sun/Earth and circuit-component lessons; select objects, inspect details and follow guided stages | Educational scenes, not orbital or electrical physics simulators |
| `/explore?experience=adaptive` | Rocket, ringed planet, flower and neural-network illustrations; overview, component focus and deeper DOT inspection | Curated authored geometry, not AI-generated on each request |
| `/infographic` | Existing Sun/Earth infographic learning experience | Not a completed general-purpose infographic generator |
| `/studio` | Legacy DOT Engine Lab / scene workspace | Experimental authoring surface, separate from the learner-first V1 |

Experimental `/ag-preview` … `/am-preview` and C3 reference pages may exist in development builds, but they are not the primary employer demonstration.

## What is implemented

- A DOT particle-and-path rendering engine with editable and inspectable scene primitives.
- Named semantic components and independent authored geometry paths, with three illustrative fidelity tiers: Skeleton, Stroke and Illustration.
- Curated multi-domain AH recipes, responsive AJ point-density budgets, and camera-aware object focus/inspection in the adaptive Explore experience.
- Guided educational interactions in classic Explore, including stage navigation and reversible inspection/emphasis effects for supported scenes.
- Tests for strict AI proposal validation, temporary human-reviewed preview, provider-boundary safeguards, and offline semantic-planning experiments.
- A **single restricted local Gemini-to-DOT integration demonstration** was previously recorded as successful; visual quality was not yet accepted. The site does not expose the local Windows credential workflow as a browser feature.

## Architecture at a glance

```text
Student homepage
  ├── Curated prompt / lesson routing (offline allowlist)
  │      ├── Classic Explore → E1–E3 teaching and real DOT canvas
  │      └── Infographic → existing curated T24/T25 learning
  │
  ├── Adaptive Explore (curated)
  │      AH semantic parts + independent geometry paths
  │        → AI camera/inspection state
  │        → AJ bounded DOT density profile
  │        → SVG paths + inspectable DOT particles
  │
  └── Engine Lab → existing editor and scene interactions

Experimental developer-only boundary (not in public student flow):
  model response → AM-A strict untrusted JSON validation
    → explicit human approval → temporary DOT preview
  C2–C4 quality diagnostics and semantic-intent experiments are offline.
```

The engine is based on Next.js 16, React 19, TypeScript, Tailwind CSS 4 and Vitest. The backend routes remain controlled by explicit environment and development-only safeguards.

## Development verification

```bash
npx vitest run tests/t25StudentEntryUi.test.ts tests/e4b3cAKExploreIntegration.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

Baseline evidence from the October 27, 2026 C4A Windows run: **213/213 test files, 3,546 tests passing and 2 skipped**, TypeScript/build passing; there was one nonfatal ESLint warning, subsequently cleaned in a separate release-audit branch. Those counts are historical evidence, **not** acceptance of the current branch or a deployed V1.

Before sharing a private employer trial, verify desktop/phone, keyboard navigation, reduced-motion behavior, browser error overlays, disabled API endpoints, and authenticated/unauthenticated website access.

## Safety and access

- The GitHub repository is private. **Repository privacy does not make a deployed website private.** Configure and test hosting-level access restrictions separately.
- Do not commit API keys, local secrets, credentials, request transcripts containing private data, or Windows credential-store information.
- Public visitor-facing AI endpoints are **not enabled**. Existing local API routes require independent security, identity, quota, billing and abuse-prevention review before any future public AI usage.
- A clean build does not establish educational/physical correctness, visual recognizability, hosting privacy or accessibility acceptance.

## Product roadmap

| Version | Goal |
| --- | --- |
| **V1 — Private portfolio demonstration** | Polish curated Explore, verify student interactions and safeguards, make a restricted employer-viewable deployment |
| **V2 — Hybrid DOT Object Engine** | More recognizable reusable object grammar and visual fidelity while preserving editable DOT structure |
| **V3 — 3D** | Structured 3D object and scene integration after a stable semantic object engine |

Infographic Mode and Studio expansion are intentionally secondary to finishing the initial Explore V1 release.

## Project evidence

- Release-readiness audit: `docs/v1-release-readiness-audit-2026-10-27.md`.
- Visual fidelity roadmap: `docs/dot-adaptive-visual-fidelity-roadmap-v1.md`.
- Curated semantic-planning checkpoint: `docs/e4b3c-am-c4a-semantic-object-planning.md`.
- **Screenshots:** Real app captures will be added after visual QA. Do not substitute generated mockups for screenshots of implemented features.

---

**Project:** DOT AI — experimental interactive visual learning engine. Early-stage software; no claim that every supported illustration or explanation is scientifically verified.
