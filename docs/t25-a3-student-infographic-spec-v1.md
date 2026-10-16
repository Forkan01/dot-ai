# DOT AI — T25-A3 Student Infographic Learning Surface v1

Status: **RED specification staged; no feature implementation; local RED not verified** (October 16, 2026).

## Accepted baseline

T25-A1 student Home and routes, T25-A2-A scene-linked Explore inspector and T25-A2-B zoom/pan/framing are accepted by the user in real browsers. T25-A2-B automated baseline: **1,378/1,378 tests**, ESLint, TypeScript and production Next.js build passed, clean Git. The user confirmed all five browser camera and regression checks worked. Preserve previous stable feature branch `feature/t25-a2-b-viewport`; start T25-A3 on **`feature/t25-a3-student-infographic`**, never merge to `main` or `development` without explicit user approval.

## Goal

Deliver the next approved student-first product improvement: **Infographic becomes an accessible, readable, step-by-step learning experience by default**. Keep the validated T24 scene, two synchronized display canvases (DOT particle canvas and relationship canvas), semantic DOM overlay, guided teaching playback and animation clocks unchanged.

Current `/infographic` directly renders `InfographicLivePreview` with its full demonstration UI, including the advanced editor toggle and JSON export/import. Those controls are useful to engineers but visually distracting for students. The **existing** `InfographicLivePreview` is shared with `DotWorkspace` and dozens of T24 tests. Treat backward compatibility as the highest constraint.

### T25-A3-A — Learning versus authoring surface

- Add an optional `variant?: "authoring" | "student"` to `InfographicLivePreview`. Default **`"authoring"`** must maintain previous JSX, editor toggle, layout/diagram tools, theme controls, file import/export, and AI proposal workflows in legacy `/studio` without regressions.
- `StudentInfographic` on `/infographic` explicitly renders `<InfographicLivePreview variant="student" />` and retains the existing student navigation with Infographic active. No duplicated content or canvases.
- Student view has a small lesson heading (grounded local **Sun/Earth motion keyframe**), explanatory subtitle, and the **real** existing Start guide action prominent. Guided navigation and teaching animation controls remain available after Start guide. Keep real DOT **Play/Pause**, **Reset** and **Seek timeline** controls as a clearly labeled secondary animation group; the guide and DOT timelines are distinct.
- In `variant="student"`, do **not** render **Edit infographic**, any JSON **Import/Export** controls, status about exporting edits, or authoring/pending approval/AI/repair panels. Hide controls at render time; do not merely set `display:none` or use a nonfunctional overlay. No buttons for unsupported arbitrary AI generation.
- Preserve the same live accessible semantic `InfographicOverlay` content and original 2 real `<canvas>` elements, original particle and guide independent clocks, SSR-safe stable initial state, reduced-motion preference tracking and timeline controls. Do not add a third canvas or duplicate `requestAnimationFrame` loops.
- The learning panel must remain readable on common 390px-wide phones, scroll internally within available height and avoid overlapping with the top student navigation. No authoring controls in the student route; the advanced editing capabilities remain through the **Engine Lab** route.
- Provide visible keyboard focus, native buttons, appropriate accessible regions/group labels, and clear scope language that the keyframe animation is **not** a physically accurate orbital simulation.
- No model/API calls, database, login, saved-scene system, schema migrations, or new dependencies as part of this slice. Future scene-cued questions/lesson database are separate milestones.

### T25-A3-B — Additional lesson polish (future, separately gated)

Once student variant passes tests and browser checks, explore a more spacious guided card, responsive overlay/layer typography, and lesson-level progress narration within the *validated* T24 guide. Do not rebuild the guide, retime clocks or add invented teaching facts.

## Verification gates

**RED:** New `tests/t25StudentInfographicLearning.test.ts` SSR/integration contracts assert default authoring remains intact, student route uses explicit student variant, authoring controls and file I/O are absent from student markup, real guidance and timeline stay, no additional canvas, deterministic server render and no provider calls, and a compact semantically labeled student control panel. During RED, old components remain unchanged; expect focused failures by design.

**GREEN:** After user verifies RED summary, implement the smallest conditional, backward-compatible change; run focused tests, full Vitest, ESLint, `npx tsc --noEmit`, Next.js build, Git status and browser QA. Do not claim automated GREEN or browser acceptance from GitHub source edits alone.

**Live browser:** Open `/infographic`; check local Sun/Earth scene, **Start guide → Next/Previous → Animate explanation**, independently play/seek the DOT timeline, and confirm no authoring/JSON UI. Resize to mobile. Open `/studio`; confirm complete legacy Infographic Demo editor, Import/Export, original Shape Morph playback. Home/Explore remain functional. Explicitly verify no new console errors or unexpected provider/network calls.

No changes to main/development, deployment/publication or paid APIs.
