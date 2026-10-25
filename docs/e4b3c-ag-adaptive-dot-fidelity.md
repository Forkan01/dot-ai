# E4-B3C-AG — Adaptive DOT Visual Fidelity Foundation

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-ag-adaptive-dot-fidelity`
**Parent:** AF offline visual-focus acceptance, commit `10122e33c7af6df24e4fa92adb95877e49cea9bf`.
**Status:** WINDOWS FUNCTIONAL VERIFICATION ACCEPTED on October 25, 2026. All 200 test files passed (3,291 passing, 2 skipped), TypeScript/lint/build passed, `/ag-preview` returned HTTP 200, and the user positively reviewed the Leaf Dot Illustration visual. Source frozen; other glyph, mobile and accessibility visual QA still pending.

## Approved design decision

The user agreed: 'At a glance, it should look like a clean educational object. On inspection, it should reveal that the object is built from dots.' They explicitly approved adding this to the DOT development plan and starting the next development step.

See `docs/dot-adaptive-visual-fidelity-roadmap-v1.md` for the committed long-term visual quality roadmap, including AG → AH semantic recipes → AI camera-aware level of detail → AJ performance/curvature-aware density → AK infographic consistency → AL safe AI visual planning.

## This AG increment

AG deliberately uses only newly added files, leaving AF/AE/AD/AC, existing Next.js AI routes, native Gemini transport and saved scenes unchanged:

- `lib/dotVisualFidelity.ts` — pure topology-aware semantic paths (explicit leaf blades/stem/veins, root segments, sun rays, water droplet, symbolic sugar, CO₂/O₂ rings and bonds). Deterministic arc-length resampling into three bounded point density levels. Only the detailed leaf gets restrained interior-dot stippling.
- `components/AgDotFidelityGallery.tsx` — isolated interactive, responsive, three-way visual comparison; object selection among all seven existing AD glyphs; same image bounds across all three fidelity examples; original geometry is never edited.
- `app/ag-preview/page.tsx` — separate static offline rendering lab page, using only the accepted AC synthetic text and AD visual-scene recipe.
- `tests/e4b3cAGAdaptiveDotFidelity.test.ts` — 23 focused offline tests for geometry, topology, deterministic resampling, dot budgets, seven-glyph support, accessibility, no network and freeze.
- `docs/dot-adaptive-visual-fidelity-roadmap-v1.md` — the approved development-plan addition.
- `docs/e4b3c-ag-adaptive-dot-fidelity.md` — this runbook.

### Honest current scope

Skeleton renders a sparse subset of original DOT points. Dot Stroke renders separately authored contours and structural lines as medium-density DOTs, with unobtrusive thin strokes behind them. Dot Illustration adds smaller, more numerous points and finer structural segments; leaves additionally receive restrained semi-transparent fill regions and interior dots. The three variants can be compared for any of the seven existing photosynthesis objects. All parts remain vector/point-based rather than raster or generated pictures.

The authored path roles/scene tiers adapt fidelity by semantic feature rather than a global dot multiplier. **Curvature-sensitive spacing and automatic changes with AF camera zoom are not yet implemented**; these are explicitly planned in AJ/AI. No AI can yet invent general faithful DOT object recipes for arbitrary topics. The user's original Scene/Explore interface remains frozen; AG is a visual experiment at `/ag-preview`.

### Constraints and invariants

- Semantic identity does not change with visual fidelity. Existing AD gallery source, AF camera state, scene graph and inspector are not imported into a writer or mutated.
- Individual contours are independent; a single unordered original `dots[]` is **not** connected by a stroke. The leaf's two blade shapes, stem, veins and smaller detail paths are separate; CO₂/O₂ rings and bonds are intentionally distinct.
- Stroke sampling rejects non-finite points, invalid spacings, degenerate paths and excessive dot counts. Entire object rendering is bounded to 1,800 points in the pilot.
- The demonstration is offline, read-only and synthetic. No OS credential access, Gemini request, API billing, storage, external deployment, or application route modification.

## Verify on Windows without any provider usage

Stop current dev server (`Ctrl+C`), then from the accepted AF working tree:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-ag-adaptive-dot-fidelity
git status
npx vitest run tests/e4b3cAGAdaptiveDotFidelity.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected, not yet observed:** 23 focused AG tests; full regression 3,291 passed and 2 skipped across 200 files, with clean TS/lint/build and Git. The new Next.js page should appear as `○ /ag-preview`. User-machine verification takes precedence; any failures should be corrected narrowly in **new AG files only** after reviewing exact logs.

Then start local-only server:

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

Open **http://127.0.0.1:3000/ag-preview** at browser **100% zoom**. Look especially at Green leaves: compare its sparse Dot Skeleton, smooth Dot Stroke, and richer Dot Illustration silhouette and inner details side-by-side. Then select Sunlight, H₂O, Roots and CO₂ and check that no unrelated points are accidentally joined. Use the `Use for focus` control to compare the preferred mode. Capture a screenshot at 100% zoom and describe which style actually communicates the object best.

Before integration, also review small-screen/mobile layout, keyboard focus and screen-reader labels. The three static samples are not proof that automatic zoom-level transitions already work.

## Next step after acceptance

Following test and visual feedback, propose **AH: semantic rendering recipe contract** for flexible dot-built objects beyond photosynthesis, then a separately approved integration with AF's guided camera/actual student Explore page. Do not automatically merge or rewrite earlier accepted milestones.

**No new Gemini API call is made or authorized in AG.**


## Windows acceptance and leaf visual review — October 25, 2026

The user provided a complete local Windows PowerShell verification log and a Chrome screenshot of `/ag-preview` comparing the same green-leaf object at the three AG fidelity levels. They specifically said, **'The detailed dot illustration looks great.'** This is positive visual approval for the Level 3 leaf rendering, not authorization to change existing production routes or automatic zoom behavior.

| Evidence | Observed result |
| --- | --- |
| Branch / Git | `feature/e4b3c-ag-adaptive-dot-fidelity`, tracking origin, clean working tree |
| Focused AG tests | **23 of 23 passed** |
| Full regression | **200 of 200 files passed; 3,291 passed + 2 skipped** |
| `npx tsc --noEmit` | Passed |
| `npm run lint` | Passed |
| `npm run build` | Next.js 16.3.5 compiled successfully, TypeScript passed, 12/12 static pages generated, including `○ /ag-preview` |
| Local dev server | Loopback host `127.0.0.1:3000`, `GET /ag-preview` returned HTTP 200 |
| Vite configuration warning | Existing nonfatal forward-compatibility warning; no failing tests |

**Screenshot:** The leaf is displayed side-by-side as Dot Skeleton (**85 dots**), Dot Stroke (**149 dots**), and Dot Illustration (**591 dots**). The chosen Level 3 panel shows smoother contours, an upper and lower blade, visible vein structure and subtle interior dots while retaining DOT particles. The selected mode control indicates Dot Illustration is selected for focus. The user expressed a clear positive preference for this result.

**Design takeaway:** Treat **Dot Illustration as the current leading style for recognizable focused/deep educational objects**. Retain Dot Stroke for legible lower-detail presentation, animation and smaller-scale views; retain Dot Skeleton for construction teaching. Do not globally force 591 dots on all objects: use semantic path roles, responsive level-of-detail decisions and per-object budgets. The production default and automatic camera-driven transitions are still future integration work requiring separate approval.

**Remaining QA:** The provided screenshot establishes Leaf comparison only, not the visual quality of Sunlight, Roots, H₂O, CO₂, Sugar or O₂ at Level 3. Mobile browser, keyboard/screen-reader interaction, performance across older devices and reduced-motion are also not manually verified by this screenshot. There is no measurement of frame rate or automatic detail switching.

**Disposition:** Freeze AG's offline three-tier implementation, 23 focused tests, whole-project regression and leaf visual acceptance as a functional baseline. This evidence record is documentation-only; no existing renderer/AF camera/Explore/Infographic/API code, source geometry, tests or native Gemini transport is modified. No extra Google requests or credential reads were made during AG verification.
