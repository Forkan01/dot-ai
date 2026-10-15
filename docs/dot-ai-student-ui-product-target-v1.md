# DOT AI Student Learning UI — Product Target v1

Status: approved product direction (2026-10-15). This is a planning document, **not** a claim that the UI is implemented. Preserve existing engine and T24 contracts. Reference: approved seven-panel UI concept (Home, Explore, Infographic, object details, follow-up, saved scenes, navigation).

## North star
DOT AI is a visual-learning assistant: a minimal, prompt-first student interface backed by a structured, validated DOT scene engine. AI proposes an explanation plan and scene; DOT renders dots, lines, curves, shapes, objects, scenes and meaningful animation. Prioritize understanding over manual drawing.

## Product surfaces
1. **Home:** simple prompt, Explore and Infographic entry points, suggested learning topics, accessible navigation.
2. **Explore:** large interactive scene; inspect semantic components, zoom/pan, switch supported views, play/pause; compact component inspector.
3. **Infographic:** accessible diagrams, labels, relations, guided steps and playback; clear hierarchy and minimal controls.
4. **Contextual follow-up:** questions grounded in current scene and selected semantic component; show what changed when a new scene is generated.
5. **Saved scenes:** personal private library and curated reusable public educational scenes; ownership and explicit sharing controls.
6. **Menu:** Home, Explore, Infographic, Saved Scenes, settings; optional **Studio/Presentation (later)** entry, not part of first release.

## UX constraints
- ChatGPT-like prompt simplicity, student-first; avoid exposing raw editor/timeline complexity by default.
- Dark/navy visual identity and blue/violet scientific highlights are visual references, not mandatory technical dependencies.
- Accessible DOM text, keyboard support, responsive/mobile design, reduced-motion considerations.
- Concept imagery is illustrative, **not a specification for real 3D**. Do not promise 3D geometry, physics, video or simulation without a separately scoped engine milestone. DOT remains structured and interactive; do not replace it with static generated pictures.

## Delivery order / gates
1. Complete and verify T24 infographic schema, renderer, accessible interactions and backwards compatibility. Do not interrupt ongoing T24 work.
2. Controlled real-model API experiment **after** reliable structured scene validation/rendering. Provider-agnostic server-side adapter; explicit approval, cost and safety limits; never expose keys to browsers.
3. Minimal Home + Explore + Infographic student shell with scene-first rendering, guided steps and component inspection, progressively.
4. Contextual follow-up grounded in semantic scene nodes, with validation and explicit user control over changes.
5. Local JSON scene fixtures first; then PostgreSQL/Supabase scene library with schema versions, ownership, validation state, private/public visibility and reuse eligibility. Cache only context-appropriate validated scenes.
6. Before public beta: authentication, request quotas, rate limits, cost monitoring, application-enforced budget limits and abuse protections.
7. Defer Studio/Presentation until the primary student learning experience is working; preserve existing Create/Edit capabilities for future reuse.

## Scope discipline
- This document authorizes **roadmap alignment only**; it does not implement UI, change tests, add API calls, provision a database, incur costs or merge branches.
- Follow existing T24 acceptance gates and feature-branch workflow. Keep legacy scenes/projects and dot identities intact.
- Track implementation status by actual tests and browser verification, not concept mockups.
