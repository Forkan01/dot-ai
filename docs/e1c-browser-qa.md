# DOT AI — E1-C Relationship Inspector Browser Acceptance

**Status:** User-reported browser acceptance complete; E1-C 100% accepted (2026-10-18).

## Automated gates first

Before browser checks, on `feature/e1c-explore-relationship-inspector` verify:

- `npx vitest run tests/e1cExploreRelationships.test.ts tests/e1cExploreRelationshipUi.test.ts --reporter=dot` — projected **41/41 passing over 2 files**.
- `npx vitest run --reporter=dot` — projected **1,732/1,732 over 125 files** (E1-B 1,691/123 plus E1-C 41/2).
- `npm run lint`, `npx tsc --noEmit`, `npm run build`, `git status` — all green and synchronized.

**All automated gates are now user-verified:** 41/41 focused tests (2/2 files); **1,732/1,732 full tests (125/125 files)**; lint, TypeScript, production build and clean synchronized Git. The only remaining acceptance gate is real-browser verification of the eight checks below.

## Browser manual checks

Start `npm run dev`. In `http://localhost:3000/explore?topic=circuit-components`:

1. **No selection:** The original scene draws through the same one DOT canvas. Inspector's Understand tab shows **Object relationships** and a neutral **Select an object to see its relationships** hint; no fake selection, errors or added physics layer.
2. **Battery:** Select Battery. The relationship inspector shows outgoing **connects-to** → **Switch** and its authored conceptual description, with no direct Battery–Bulb relationship invented.
3. **Switch:** Select Switch. It shows in order an incoming **connects-to** from **Battery**, then outgoing **controls** toward **Bulb**. Labels and descriptions correspond to authored lesson records.
4. **Bulb:** Select Bulb. It shows incoming **controls** from **Switch** and nothing pretending to calculate electric current.
5. **Relationship navigation:** Click/keyboard-activate related-object names; the existing T15 scene selection updates, and the inspector's selected object, explanatory content and related relationships follow the actual scene. No second canvas or automatic move.
6. **Read-only vs edits:** Opening/reading a relation changes no particle coordinates. Drag Switch, then select it again; the authored relations remain valid. Preview an explicit Move, Apply, and Undo through the preserved B2/B3/B4 controls. Stale state remains rejected.
7. **Sun/Earth:** Navigate to `/explore?topic=sun-earth-motion`. Select Earth to see **relative-to** → Sun; select Sun to see incoming relation from Earth. Original **Move Earth / Return Earth**, pan, zoom and object inspector continue functioning.
8. **Modes, topic safety, accessibility:** Switch between the two topic links (no stale selection/relation/Undo), exercise keyboard focus on relation buttons and narrow viewport, verify unsupported URLs safely default, and confirm frozen `/infographic` and `/studio` regressions and browser console are clean.

This is authored relationship teaching for 2D DOT scenes, **not** animated wires, 3D interior views, electric-current physics or an arbitrary AI model response.

## Reporting

User replies **“E1-C browser checks 1–8 passed”**, or supplies a failing check and observed behavior. Only automated GREEN **plus explicit user browser acceptance** advances E1-C to 100%. No merge/deployment or next milestone until then.


## October 18, 2026 — Browser QA sign-off

After the eight requested checks, user replied **"done, next"**. Record E1-C browser verification as **user-reported passing**. No independent automated browser test or per-item measurements are claimed. This closes the E1-C acceptance gate at **100%** and authorizes preparation of the isolated E2-A RED checkpoint.
