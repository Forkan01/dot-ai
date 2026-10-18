# DOT AI — E3 Explore Interaction Completion Review v1

**Review date: 2026-10-18. Recommendation: CLOSE E3 AS A BOUNDED INTERACTION FOUNDATION; REQUIRE EXPLICIT USER APPROVAL BEFORE STARTING E4.**

This is a **documentation-only assessment**, not acceptance of additional runtime functionality or authorization for any provider call. E3-G has been user-accepted and documented on \`feature/e3g-guided-two-dot-measurement\`. No merge or deployment is implied.

## Grounded verified status

Accepted baseline as last verified by the user:

- **2,315/2,315 Vitest tests passed in 147 files** on E3-G immediately before a one-line \`useEffect\` dependency lint fix.
- **65/65 E3-G dedicated tests passed after that fix**, repeated twice; **ESLint 0 errors/0 warnings**, TypeScript and Next.js production build with **7/7 static pages** passed after fix, repeated twice; Git synchronized/clean after user tests.
- **E3-G browser checks 1–8 passed by explicit user report.** Accepted E3-A/B/C/D/E/F had also each passed their own GREEN and eight browser acceptance checks.
- Browser checks are **user-reported**, not a separate assistant-operated live browser audit.
- The code uses the existing **one canvas, one \`renderMultiObjectScene\`, one \`createAnimationLoop\`**. Pure contract testing and source review guard identity/no-edit invariants; acceptance covers local browser behavior.

## Capability matrix

| Milestone | Accepted capability | Guardrail / truthful limitation |
| --- | --- | --- |
| E1 | Validated semantic lesson objects, particle groups, role/explanation/question and relationships. Two offline-authored example lessons: Sun/Earth and Circuit Components. | No general arbitrary-topic scene authoring from AI; fixed V1 primitives/lesson contract. |
| E2 | Camera viewpoints/focus and guided circuit overview → Battery → Switch → Bulb, with explicit controlled navigation. | Camera and guide metadata do not simulate electrical physics. |
| E3-A | Inspect and select the actual authored object. | No fabricated internal components. |
| E3-B | Transient cyan DOT emphasis. | Visual highlight only. |
| E3-C | Reversible detached particle displacement. | Not a physical force/current simulation. |
| E3-D | Click a genuine live particle and read ID/geometry, respecting zoom/pan. | Live DOT particle ≠ electron/physical atom. |
| E3-E | Solo View dims other live object groups through display-only copies. | Isolation does not delete/disconnect semantic objects. |
| E3-F | Left-to-right timed reveal of genuine DOT structure. | Spatial reveal is not manufacturing or construction history. |
| E3-G | Two distinct live DOT IDs, click-time distance in canvas pixels and a live-marker connecting line. | Canvas-pixel separation ≠ real-world/physical size. |

**Conclusion:** The *agreed narrow E3 interaction foundations* are fully demonstrated on the authored circuit steps. There is no demonstrated E3 blocker requiring an eighth button before progressing. Mark **E3 phase complete for its bounded interaction-foundation scope**, without calling Explore Mode as a whole finished.

## Explicitly unfinished, not E3 acceptance failures

1. **General-purpose AI-driven Explore scenes:** \`lib/exploreLessonFixtures.ts\` lists exactly two authored examples; E3 controls on Battery/Switch/Bulb are guarded to the circuit teaching sequence. The product is not yet an arbitrary-topic visual teacher.
2. **True object-inside exploration / semantic hierarchies:** \`ExploreLessonV1\` has semantic objects, dot counts, teaching and relations, but **no authored nested part scene, drill-down containment hierarchy or verified internal components**. Existing Solo View and DOT construction reveal deliberately do not claim real object interiors. Genuine inside views need a distinct authored schema/content and source-grounded validation in later scoped work.
3. **Physics/simulation:** none of the accepted circuit features models electrical current, switches closing a working circuit or bulb behavior. Such simulations require explicit physical models, assumptions, authored content and separate evaluation.
4. **Minimal student UI:** the guided inspector has accumulated several opt-in action buttons. Preserve accepted features now; **E5** should improve progressive disclosure/interaction grouping and mobile simplicity rather than adding more E3 buttons. The long-term minimalist ChatGPT-like input/canvas vision is not satisfied merely because E3 is accepted.
5. **E4 API teaching integration, adaptive content and production safety:** The existing \`lib/aiCommandAdapter.ts\` (T20) validates an AI command proposal with primitive \`add/move/scale/rotate/delete\` scripts. \`app/api/ai/plan/route.ts\` (T21) is **local-development-only and disabled unless explicitly opted in**, not a live general-purpose Explore teaching pipeline. Generic primitive mutation plans are not a substitute for semantic Explore lessons or inside-part explanations. Public access would require auth, persistent limits, abuse monitoring and provider-cost controls.

## Recommendation and proposed E4 gates (not yet authorized)

**GO for E4 design, not an immediate paid API rollout.** Stop adding E3 decorative controls. Keep the accepted E1/E2/E3-A–G implementations unchanged.

Propose a separately approved, isolated **E4-A Explore AI Planning Contract** milestone:

- Define which bounded user requests are supported (e.g. explain/edit an existing validated Explore scene versus propose a **new authored lesson**). Make semantic constraints explicit; distinguish trusted teaching data from fabricated physical anatomy.
- Start with **offline provider-independent planning** and mock responses, strict untrusted-output schema checking, lesson/topic identity validation, dot/object budgets, failure states, provenance and user-readable warnings. Plan **preview → explicit user acceptance**; no AI-generated content silently commits to the canonical scene, selection, camera, lesson, Undo or existing modes.
- Reuse the accepted T20/T21 architecture only where its primitive command intent really fits; do **not** silently reinterpret \`add/move/scale/rotate/delete\` as a validated lesson generator.
- RED → user-verified RED → GREEN → focused/full Vitest, lint, TypeScript, Next.js build and clean Git → eight browser checks → user acceptance. Do not weaken prior acceptance tests, modify frozen Infographic/Studio or merge E3G without separate approval.
- Treat optional **E4-B server-only provider adapter** as a later explicit authorization checkpoint. \`OPENAI_API_KEY\` stays server-only; **no real provider request/spending without approval**. Require local disabled-by-default gates, allowed request validation, network mocks and request counts, error/budget behavior. Public deployment needs separate security and billing review.
- **E4-C** can later connect an explicitly approved plan preview and user confirmation to the student Explore UI. Retain E5 UI cleanup and E6 end-to-end evaluation as separate gates.

**Decision requested from user:** Approve or adjust **E4-A spec-and-RED-only planning** before any E4 code implementation. No E4 branch, RED tests or API call has been created as part of this review.

## Scope preservation

No change to real DOT particle IDs, targets, rendering, accepted camera, guides, B3/B4, persistence, E3-A–G read-only interactions, Home, Infographic or Studio. No API keys, billing, deployment or merges. This review does not assert complete achievement of DOT AI's long-term interactive infographic/Explore vision.
