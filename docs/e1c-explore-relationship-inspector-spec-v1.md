# DOT AI — E1-C Explore Relationship Inspector (Specification v1)

**Status:** E1-C ACCEPTED — 1,732/1,732 automated GREEN and user-confirmed browser acceptance (2026-10-18).

## Inherited accepted checkpoint

E1-B `feature/e1b-explore-topic-integration` is **100% user-accepted** after 1,691/1,691 full Vitest tests across 123 files, clean ESLint, TypeScript, Next.js build, Git and the user's confirmation of browser checks. E1-C is isolated on **`feature/e1c-explore-relationship-inspector`**. No merge, deployment, paid AI integration, dependencies or freeze changes to Infographic/Studio.

## Motivation

The versioned, validated E1-A offline `ExploreLessonV1.relations` already describes relationships between real object IDs, but E1-B shows only per-object authored roles/explanations. A student inspecting Battery, Switch, Bulb or Earth cannot yet see **how the selected objects are connected conceptually**. E1-C surfaces that existing data without inventing current flow, orbital physics or a new visual engine.

## Pure read-only projector

Create `lib/exploreLessonRelationships.ts` with:

```ts
interface ExploreRelatedObject {
  readonly id: string;
  readonly kind: ExploreLessonRelationKindV1;
  readonly direction: "outgoing" | "incoming";
  readonly relatedObjectId: string;
  readonly relatedObjectLabel: string;
  readonly description: string;
}
interface ExploreRelationshipView {
  readonly selectedObjectId: string | null;
  readonly selectedObjectLabel: string | null;
  readonly items: readonly ExploreRelatedObject[];
}
function createExploreRelationshipView(
  lesson: ExploreLessonV1,
  liveSceneObjects: readonly VisualObject[],
  selectedId: string | null
): ExploreRelationshipView;
```

Behavior:
- Reuse `createExploreLessonTeachingState(lesson, liveSceneObjects, selectedId, null)` to verify the original E1-A contract, exact scene object IDs/order/shape/labels and known selected object, while **allowing legitimate position/scale/rotation changes**.
- For selected object, select only relations whose `from` or `to` matches; retain **authored relation order**. `outgoing` if selected is `from`, `incoming` if selected is `to`. `relatedObjectId` points to the other endpoint and `relatedObjectLabel` comes from the **actual matching live object**, never from a guessed label.
- No selected object -> `{selectedObjectId:null,selectedObjectLabel:null,items:[]}` even for a valid multiobject lesson; the panel must not fabricate a selected relationship.
- For a valid selected object with no relationships, return `items:[]`; this is a real supported state, not a failure.
- Reject malformed lessons, unknown IDs and different/misordered/mismatched live objects via existing `RangeError`. Do not mutate inputs; return detached item/list records. No network, browser, I/O, animation, scene or target changes.
- A relation is **authored conceptual metadata** only. Do not automatically draw wires, imply physics, create DOT objects, infer physical connectivity, add 3D or an AI service.

## Student Explore UI

In `components/StudentExplore.tsx`, after E1-C RED is verified, add a compact accessible `<section aria-label="Explore scene relationships">` near the existing inspector's Understand mode (but not inside Properties). Display the current selected object's authored connections; for each related object, a keyboard-native `<button type="button">` uses the **existing `selectObject(item.relatedObjectId)`** T15 scene command to focus that object. Retain current B1/B2/B3/B4 follow-up and explicit Apply/Undo controls unchanged. When no scene/selection, show a neutral “Select an object to see its relationships” hint; no unsafe interim state while the canvas publishes.

Expected examples:
- Sun/Earth: Earth selection -> one *outgoing* `relative-to` relation with **Sun**; Sun -> one *incoming* relation with **Earth**.
- Circuit: Battery -> outgoing `connects-to` **Switch**; Switch -> incoming Battery plus outgoing `controls` **Bulb**; Bulb -> incoming Switch.
- Changes in a selected object's live position may alter the canvas, **not** the authored relationship description, selection identity or particle ownership.

## Gates

1. RED stage: **only** new specification, typed inert projector stub and new E1-C tests. Old application/renderer/fixtures remain untouched.
2. User runs RED and sends actual failing/passing counts. **Only then** implement GREEN in new relationship projector and minimally in existing `StudentExplore`, keeping all other files unchanged unless exact failures require justified repair.
3. User runs focused E1-C tests, full suite (baseline **1,691 tests in 123 files** plus new E1-C tests/files), ESLint, TypeScript, Next.js build, clean Git; perform browser QA for both lesson relationships and previous controls.
4. E1-C **100%** only after verified automated GREEN plus explicit user browser acceptance; no E2 or additional UI before that.

## Local RED verification

```powershell
git fetch origin
git switch --track origin/feature/e1c-explore-relationship-inspector
npx vitest run tests/e1cExploreRelationships.test.ts tests/e1cExploreRelationshipUi.test.ts --reporter=dot *> "$env:TEMP\dot-e1c-red.log"
Select-String -Path "$env:TEMP\dot-e1c-red.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If local E1-C branch already exists, `git switch feature/e1c-explore-relationship-inspector` then `git pull --ff-only`. These RED tests intentionally fail; do not commit GREEN source before observing user RED output.

## October 18, 2026 — RED checkpoint prepared

- **41 intentionally RED tests** across 2 new files: `tests/e1cExploreRelationships.test.ts` (**24**) and `tests/e1cExploreRelationshipUi.test.ts` (**17**).
- Typed inert stub `lib/exploreLessonRelationships.ts` exports the E1-C projector/interface but **does not yet implement it**. Some baseline assertions already pass, others must fail; exact RED failure count requires user terminal evidence.
- New documentation-only spec `docs/e1c-explore-relationship-inspector-spec-v1.md`.
- GitHub comparison of `feature/e1c-explore-relationship-inspector` against accepted E1-B shows **only these four new files**; no changes to any accepted application source, renderer, fixture/contract, older test, Infographic or Studio.
- Baseline **1,691 tests / 123 files**; projected eventual full GREEN count **1,732 tests / 125 files**, **not yet observed**.

**STOP at RED checkpoint.** Await user verification before implementing relationship projection and Explore UI. Use existing T15 selection, B1–B4 safety and one authoritative DOT renderer. E1-C estimated progress **30%**, E1-B **100% accepted**.

## October 18, 2026 — User-verified RED checkpoint

User fetched and checked out `feature/e1c-explore-relationship-inspector`, then ran both focused E1-C suites. Actual PowerShell summary: **2 test files failed; 31 tests failed, 10 passed (41 total), duration 1.64 seconds**. RED is now confirmed. GREEN is authorized only for pure authored relationship projection and the minimal selected-object Understand inspector, while preserving the accepted E1-B one-canvas architecture and B3/B4 safety. No new paid APIs, packages or renderer changes. E1-C progress estimate **40% before GREEN implementation**.

## October 18, 2026 — GREEN implemented, waiting on local verification

E1-C source work is committed on the isolated `feature/e1c-explore-relationship-inspector` branch:

- `lib/exploreLessonRelationships.ts`: Read-only `createExploreRelationshipView` canonicalizes E1-A lesson records, reuses `createExploreLessonTeachingState(..., null)` for live object and selection identity validation, preserves authored relation order, projects inbound/outbound kind and exact authored description and real related-object labels, and returns detached records. Unknown selection/invalid geometry/forged relations throw `RangeError`. No network, storage, 3D, inferred wires, physical simulations, or particle changes.
- `components/StudentExplore.tsx`: Adds `Explore scene relationships` section **only in Understand view** after authored explanation and question. Until the actual scene matches the selected fixture it shows a neutral unselected view. Clicking/keyboard-activating a related object calls the existing `selectObject(item.relatedObjectId)` and revisioned T15 canvas selection; no independent editor, object mutation or renderer. Original B1/B2/B3/B4 UI and two-topic route reset are retained.
- `docs/e1c-browser-qa.md`: 8 browser-acceptance checks for both lesson relations, keyboard selection, stale-state safety, preserved modes and mobile usability.
- Existing **41 E1-C RED tests remain unchanged**; no test outcomes are implied by source review.

A GitHub compare against accepted E1-B confirms **only** additions to `components/StudentExplore.tsx` and the new E1-C projector, tests and documentation. `components/SolarSystemCanvas.tsx`, `lib/dotEngine.ts`, E1-A lesson fixtures and contracts, B3/B4 implementation, Infographic, Studio, backend, packages and other accepted tests remain unchanged.

Static source-pattern preflight confirms the single canvas, correctly gated pure projector, accessible relationships section, real authored descriptions, direction/kind, keyboard-native related-object buttons and T15 selection command integration. This is **not** executable test or browser proof.

**Next user steps (sequential):**

```powershell
git pull --ff-only
npx vitest run tests/e1cExploreRelationships.test.ts tests/e1cExploreRelationshipUi.test.ts --reporter=dot *> "$env:TEMP\dot-e1c-focused.log"
Select-String -Path "$env:TEMP\dot-e1c-focused.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
```

If **41/41 focused** pass, run full `npx vitest run --reporter=dot` (projected **1,732/1,732**, 125 files), `npm run lint`, `npx tsc --noEmit`, `npm run build`, `git status` and the E1-C browser checklist. If focused/full failures occur, collect errors, diagnose and repair **only this feature branch** before acceptance.

**Estimated E1-C progress: 85% after GREEN source commit, pending local tests and browser acceptance. E1-B remains 100% accepted.**


## October 18, 2026 — Focused GREEN verified by user

The user pulled the E1-C GREEN implementation to their local tracking branch and ran:

```powershell
npx vitest run tests/e1cExploreRelationships.test.ts tests/e1cExploreRelationshipUi.test.ts --reporter=dot *> "$env:TEMP\dot-e1c-focused.log"
```

The user's test summary confirms **41 of 41 passed**, **2 of 2 test files passed**, duration **1.45 seconds**. E1-C's focused GREEN milestone is verified.

**Full regression, lint, TypeScript, production build, clean Git and browser acceptance are not yet verified for E1-C.** The projected full-suite target is **1,732 tests across 125 files**. Do not declare E1-C 100% or start another milestone without those checks and explicit user acceptance.

Next local commands:

```powershell
git pull --ff-only
npx vitest run --reporter=dot *> "$env:TEMP\dot-e1c-full.log"
Select-String -Path "$env:TEMP\dot-e1c-full.log" -Pattern "Test Files|Tests " | Select-Object -Last 3
npm run lint
npx tsc --noEmit
npm run build
git status
```

After complete automated GREEN, follow `docs/e1c-browser-qa.md` for real-browser acceptance of both lesson relationship views, keyboard navigation, preserved B3/B4 and frozen Infographic/Studio. **E1-C progress estimate: 90%.**


## October 18, 2026 — Full automated GREEN verified

The user ran all E1-C gates locally after the 41/41 focused checkpoint. Verified results:

- Full `npx vitest run --reporter=dot`: **1,732/1,732 tests passed in 125/125 files**, duration **30.28 s**.
- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed (Next.js 16.3.5 Turbopack, optimized compilation, TypeScript, page generation 7/7).
- `git status`: clean and synchronized with `origin/feature/e1c-explore-relationship-inspector`.
- Previous focused E1-C suites remained **41/41 passing in 2/2 files**.

**E1-C automated GREEN complete; milestone acceptance remains pending until the user reports real-browser E1-C checks 1–8.** Do not claim E1-C 100% or merge/deploy/start E2 until explicit confirmation. Remaining checks: both authored relationship panels; activating related-object buttons; correct incoming/outgoing direction; preservation of B2/B3/B4 and session reset; keyboard and narrow-viewport behavior; untouched Infographic and Studio.

Estimated E1-C progress: **95%**, awaiting browser acceptance.


## October 18, 2026 — E1-C user acceptance

Following verified 41/41 focused and **1,732/1,732 full local tests in 125/125 files**, passing lint, TypeScript and optimized Next.js production build, and a clean synchronized Git branch, the user received the eight-check browser acceptance list (both topic relationships, related-object selection, existing B2/B3/B4 controls, safe topic reset, keyboard/mobile, preserved Infographic and Studio).

The user replied **"done, next"**, reporting completion of the requested browser check and authorizing the next development milestone. Treat this as **user-reported** sign-off, not independent assistant browser execution.

**E1-C 100% accepted.** E0, E1-A, E1-B also remain 100% accepted. Begin E2-A on a new isolated branch derived from this accepted E1-C checkpoint, staged with specification and RED tests first. No merges/deployment, new dependencies, paid model calls or changes to accepted UI/engine without explicit next-stage GREEN verification.
