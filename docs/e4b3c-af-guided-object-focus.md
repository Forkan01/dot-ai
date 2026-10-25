# E4-B3C-AF — Deep Object Explore and Guided Camera Focus (Offline Pilot)

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-af-guided-object-focus-offline`
**Frozen base:** AE Windows functional acceptance and H₂O screenshot review, commit `35cbece49f9d2b6d0b6b71298b30ba5c9c3f3513`.
**Status:** WINDOWS FUNCTIONAL VERIFICATION ACCEPTED on October 25, 2026: all 199 test files passed (3,268 tests passed, 2 skipped); typecheck, lint and production build green; selected Green leaves at 1.82× camera zoom visually confirmed in local browser. Further deep-panel, mobile, keyboard and reduced-motion manual visual QA remains open. Source frozen. No new Gemini requests.

## Goal

The user explicitly approved AF after AE: add smooth object-centered DOT camera movement, deeper educational object explanations, stepwise navigation along real modeled visual relationships, and attention to mobile, keyboard and reduced-motion behavior. The user did **not** authorize any further Gemini request, vault read, modification to accepted application engines, activation of API routes, automatic scene editing, or public deployment.

## New files — previously accepted files untouched

1. `lib/photosynthesisGuidedFocus.ts`: pure typed state machine for overview, select, follow an existing incident relationship, Back, stage change, reset, and deeper view. Computes DOT particle bounding boxes, matching selectable hit regions, centered camera transforms and authored deeper concept notes for all seven objects. Invalid object identities or nonadjacent graph traversals are rejected.
2. `components/AfGuidedObjectFocus.tsx`: isolated client React view with smooth camera zoom/pan to an actual selected DOT glyph, arrow/DOT movement on relevant paths, SVG keyboard and pointer interactions, larger labeled button alternatives, an inspector with guided questions and a purely local deep-view inset that magnifies the **same original DOT points**, connected-object buttons, traversal breadcrumbs, Back and stage navigation.
3. `app/af-preview/page.tsx`: isolated statically pre-rendered local pilot route, generated solely from previously accepted AC synthetic Gemini explanation and AD photosynthesis visual geometry.
4. `app/af-preview/af-preview.css`: scoped 600 ms camera transitions, visible keyboard focus outlines, touch manipulation and reduced-motion fallback that disables camera transitions and moving DOT particles.
5. `tests/e4b3cAFGuidedObjectFocus.test.ts`: 20 offline regression tests for geometric camera accuracy, DOT hitbox coverage, typed state transitions, graph-safe traversals, deep view, non-mutation, SSR semantic markup, accessibility source guards and absence of external provider requests.
6. `docs/e4b3c-af-guided-object-focus.md`: this verification checklist.

## Behavior and limits

- **Camera:** when selecting an object, the camera translates/scales its actual AD glyph point bounding box to the center of the same 960×560 viewBox; the rest of the scene remains available as context. Leaf zoom is 1.82×, other objects 2.12×. Overview uses exactly 1×. The 600 ms transition is purely CSS, not a simulated camera lens or an API call.
- **Click/tap and keyboard:** each DOT object's SVG hit area comes directly from its original particle bounding box plus 16px padding; it has role=button, tabIndex=0, aria-label and aria-pressed, Enter/Space handler, focus ring. Labeled ordinary HTML button alternatives are provided below the visual to support small screens, accessibility and easier operation.
- **Deep view:** a selected object can reveal a magnified inset of the original DOT particle pattern and two manually curated science observations plus one key fact. This is **not** a leaf cross-section, model-created image, or a structural molecular simulation. Opening a different object closes the deep view.
- **Relationship journey:** only existing AE/AD incident edges are navigable. The pure state reducer checks adjacency before following, records an in-memory trail capped at 12 steps, and supports Back to the previously inspected object. Navigating a relationship updates the selected object and its authored stage. No graph changes or automatic new connections.
- **Responsiveness/accessibility:** two-column desktop layout stacks the inspector under the SVG on mobile; bottom labeled object buttons wrap; SVG camera keeps targets in transformed DOT coordinates, preventing misalignment between zoom and clicks. Media preference for reduced motion removes camera transition and traveling dots but keeps static paths and relationships.
- **Student UI untouched:** AF is a standalone `/af-preview` pilot. It doesn't wire to the main `/explore`, `/infographic`, or editing tools. No history/persistence or scene modification. The science content is fixed, synthetic and topic-specific, not an arbitrary Gemini-to-scene engine.

## Offline verification (Windows PowerShell)

From the previous AE branch, stop `npm run dev` with Ctrl+C:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-af-guided-object-focus-offline
git status
npx vitest run tests/e4b3cAFGuidedObjectFocus.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected, NOT yet observed:** 20/20 AF focused tests and 3,268 passed plus two existing skips across 199 test files; TypeScript, lint and production build pass; Git clean, `○ /af-preview` added in Next.js route listing. Any failure should be narrowly repaired within AF's new files, without modifying frozen AE and earlier code.

## Browser and interaction QA after passing verification

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

Open **http://127.0.0.1:3000/af-preview** at 100% zoom. Perform these checks:

- **Camera:** select H₂O directly on SVG, confirm it zooms/centers without a separate floating hit target; select Leaf and confirm the camera moves to leaves; click Overview and confirm it returns to full 1× scene.
- **Relationship:** select water → `To Roots` → Back, check selected labels and relationship emphasis. Select Leaf and verify four links to sunlight, CO₂, sugar and O₂, never a fictitious direct water-to-leaf arrow.
- **Deep view:** select leaf and click `Look closer inside this concept`. Confirm the inset is visibly composed of leaf DOTs with two educational observations. Close and switch object: the details should reset.
- **Keyboard:** Tab through object SVG controls and labeled fallback buttons; activate focused targets with Enter/Space; confirm visible yellow focus outline, selected object's inspector announcement and a predictable Back/Overview path.
- **Mobile:** use Chrome DevTools at approximately 390px device viewport; verify the diagram scales, inspector stacks below it, object chips wrap, body does not scroll horizontally and long science explanations remain readable.
- **Reduced motion:** enable Windows / browser reduced motion. Camera changes should jump immediately, animated particles disappear but dotted connector paths remain visible. Restore system setting afterward if desired.

**Scope of browser acceptance:** static unit and SSR tests cannot prove interaction, focus order, mobile layout or animation fluidity across actual devices; provide screenshots of selected Leaf with its deep view and of the responsive inspector, plus PowerShell output, for separate review.

## Security and freezing rules

AF adds no Gemini calls, credential reads, private-host changes, recurring sends, native transport activation, user identity/billing operations, or public sharing. The earlier single Gemini trial authorization was consumed and must never be replayed. No previously accepted files were modified. After Windows QA and manual visual acceptance, freeze AF as the next offline Explore learning capability.


## Windows verification and first camera-focus browser review — October 25, 2026

The user shared the complete Windows PowerShell verification log and a screenshot of `/af-preview` showing Green leaves selected; they also confirmed, 'It's working great.' This record recognizes the exact observations without assuming that all browser interactions were shown.

| Verification | Observed result |
| --- | --- |
| Git branch/worktree | `feature/e4b3c-af-guided-object-focus-offline`, tracking origin, clean |
| Focused AF Vitest | **20/20 passed** |
| Full regression | **199/199 files passed; 3,268 passed + 2 skipped** |
| `npx tsc --noEmit` | Passed |
| `npm run lint` | Passed |
| `npm run build` | Next.js 16.3.5 build passed; static generation 11/11, including `/af-preview` |
| Local server | Loopback Next.js dev server started and `GET /af-preview` returned HTTP 200 |

**Screenshot observations:** A large dot-built green leaf is visibly selected at **Camera zoom 1.82×**. Its outline, magnified particle geometry and object label remain visible within the canvas, with sunlight, CO₂, sugar and O₂ relationship paths highlighted. The right-hand `SELECTED DOT OBJECT` inspector displays `Green leaves`, a scientifically-oriented explanation, a `Look closer inside this concept` control, and four graph-accurate connection choices. Labeled object fallback buttons are visible below the canvas. The user reported the interaction works well.

**Not directly verified in that screenshot:** The deeper-view panel is **closed**, so its expanded magnified inset is covered by automated source/SSR tests but not confirmed by a browser screenshot. Relationship click-through / Back / Overview, 390px mobile layout, keyboard operation, reduced-motion effects and measured smoothness/contrast have not been independently observed here. Do not misstate them as manually accepted.

**Disposition:** Accept AF's offline functional implementation, camera state/geometry, 20 focused tests, complete regression, typecheck/lint/build and **initial desktop Green leaves focus** visual QA as a frozen baseline. Track deeper-panel and accessibility/mobile browser checks separately before any public release. This commit updates documentation only; no tested source, tests or previous milestone code is changed.

**Provider safety:** No additional Gemini provider call, credential read, network dispatch, public deployment or scene persistence occurred in AF. The prior one-time live-trial consent was consumed and must not be reused.
