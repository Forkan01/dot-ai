# DOT AI — T25-B1 Browser QA: Contextual Scene Follow-up

Status: **T25-B1 browser-accepted by user after automated GREEN**.

## Before starting

Confirm the branch `feature/t25-b1-contextual-followup`, focused **46-test** suite, full **1,480-test projected** suite, ESLint, TypeScript, production build and clean Git have all passed on the user's local Windows machine. Run `npm run dev`; open `http://localhost:3000/explore` in the browser profile with unrelated hydration-breaking extensions disabled.

## Browser acceptance (B1-1 through B1-9)

1. **Original Explore unchanged:** One real Sun/Earth dot canvas remains, selection, camera zoom/pan and Understand/Properties work. There is a compact `Ask about selected object` panel in the existing scrolling inspector; no second canvas, modal or new authoring controls.
2. **Initial empty selection:** Before selecting an object, typing **What is this object?** and pressing **Ask** or a suggestion responds that a real object must be selected. No invented object or numerical position.
3. **Actual Earth identity:** Select Earth. Ask **What is this object?** using the suggested button and also manually in the text field. The answer identifies Earth as a planet, grounded in the existing authored DOT demonstration copy.
4. **Live Earth coordinates:** Switch to Properties, confirm Earth live coordinates, ask **Where is it?** and compare the three-decimal X/Y to Properties. Answer explicitly says normalized DOT canvas coordinates **not astronomical distances**. If properties are still pending, it waits instead of inventing a number.
5. **Observation prompt:** Ask **What should I notice?** and confirm the existing authored thinking question is presented as an observation prompt, not as a proven physics or orbital prediction. Switch to Sun and ask the same question; copy must follow the actual Sun context.
6. **Unsupported text:** Enter **Why do black holes evaporate?**. The panel should explain only three offline scene questions are currently supported; it must not hallucinate a science answer or automatically call an AI provider.
7. **Staleness:** Ask **Where is it?** about selected Earth, then drag Earth to a visibly different position or click Move Earth; the old answer must disappear. Ask again and compare to the new live Properties. Select Sun after an Earth answer; the Earth answer must not appear under Sun. Pan/zoom alone should not change source scene coordinates.
8. **Keyboard/mobile:** Reach suggestions, text field and Ask button with Tab/Enter or Space; focus is visible, result is announced via polite live region. On ~390px mobile, the existing inspector scrolls to reveal the form without losing access to Explore navigation and moving the Earth.
9. **Regression/no costs:** Confirm Infographic Start guide, step progress, separate teaching/DOT animation remain functional; `/studio` still has Shape Morph and original Infographic editing and Import/Export. No automatic API/network calls, new hydration/console errors, persistence or scene alterations from answering questions.

Respond `B1-1–B1-9 PASS` or identify the failed step and expected vs actual. Automated source assertions cannot guarantee observed browser interaction. This milestone is intentionally a **limited local question helper**, not unrestricted AI tutoring.

 
## Verified automated gate

User's Windows PowerShell log confirms **46/46 focused** and **1,480/1,480 full tests across 113 test files**, ESLint, TypeScript, successful optimized Next.js 16.3.5 production build, and a clean synced `feature/t25-b1-contextual-followup` working tree. Manual browser verification is still required; automated tests do not prove visual status changes, mobile scrolling, or whether network requests were triggered in real browser interactions.


## User acceptance confirmation

User explicitly confirmed all five compact offline follow-up and regression browser checks worked, and requested the next milestone. Mark B1 accepted after the previously verified 1,480-test local GREEN. The extended checklist has no separately logged per-item pass report.
