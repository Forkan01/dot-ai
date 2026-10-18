# DOT AI — E1-B Browser Acceptance: Two Offline Explore Lessons

**Status:** GREEN implementation committed, user local automated and real browser verification pending (2026-10-18).

## Prerequisite: automated GREEN (not yet user verified)

Pull `feature/e1b-explore-topic-integration` and verify **48/48 E1-B focused** (2 files); projected **1,691/1,691 full** (123 files); `npm run lint`, `npx tsc --noEmit`, `npm run build`, synchronized clean Git. These are **targets**, not reported results yet. Do not claim GREEN until local output is provided.

## Manual browser acceptance checks

Run `npm run dev` and use the Next.js local app:

1. **Default unchanged:** `http://localhost:3000/explore` and `/explore?topic=sun-earth-motion` show the original one-canvas Sun/Earth particles, object inspector, camera, selection, Move Earth, Return Earth and original explanation.
2. **Circuit loads correctly:** navigate directly to `http://localhost:3000/explore?topic=circuit-components` and reload. It must show exactly **Battery, Switch, Bulb** (3 objects, 100 owned dots) in the **existing single** interactive DOT canvas, not an image or new renderer. Verify lesson title **Simple circuit components**, correct dedicated canvas accessible label and topic links.
3. **Authored inspection:** select Battery, Switch, then Bulb. The roles and explanations must match the chosen circuit component (Battery energy source, Switch control, Bulb output) and show the real selected normalized properties. No Sun/Earth teaching copy or Earth-only Move/Return Earth control should appear in Circuit.
4. **Real interaction:** drag a circuit component, zoom in/out, select/pan, frame it and reset view; verify selection, position/properties and particle motion remain synchronized. The conceptual lesson must not claim to calculate voltage/current or animate actual electric flow.
5. **Consent and Undo:** select a circuit component, request `Move selected right` or `Center selected`, verify preview **does not** move particles, click explicit Apply, verify only selected particles animate, and Undo once to reverse. Undo becomes unavailable after reuse or a later drag/selection. Check no stale proposals after switching topics.
6. **Clean session switch:** use the plain `Sun & Earth` / `Simple circuit components` topic links. Confirm no old selection, previous camera offsets, pending proposal, Undo receipt or wrong per-object teaching survives changing subjects; Sun/Earth's Move/Return Earth still works when you return.
7. **Home and guardrails:** on Home, open the circuit link and submit Explore prompts such as `Explain a battery`. Confirm it opens circuit lesson. Sun/Earth still works, and circuit-only Infographic prompts are unsupported (no fake circuit infographic).
8. **Invalid query safety:** visit `/explore?topic=unknown`, `/explore?topic=../circuit-components` and `/explore?topic=circuit-components&topic=sun-earth-motion`. All must fall back to Sun/Earth with an **accessible visible warning**. The URL content must not be rendered as markup or treated as a scene name.
9. **Frozen mode regressions:** `/infographic` remains the existing guided explanation; `/studio` and Shape Morph Demo remain functional and unchanged. Check browser console for hydration/runtime errors.
10. **Responsive and access:** mouse, keyboard focus/selection, narrow mobile viewport; verify topics are reachable and controls usable without introducing a second interactive canvas.

## Reporting

Reply with `E1-B browser checks 1–10 passed` or name the failed check and observed behavior (including console error). Source changes alone cannot establish browser acceptance.

**E1-B acceptance:** focused/full GREEN, lint/TS/build/Git, all relevant browser checks, user's explicit sign-off. **No E1-C branch/merge/deployment before that.**
