# E4-B3C-AM — Safe AI Visual Planning (Offline Contract and Review Pilot)

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-am-safe-ai-visual-planning`
**Frozen baseline:** Accepted AL functional + representative desktop visual, commit `439746b90cd1b7a174e8e3594f0f984d34b3b037`.
**Status:** **AM-A automated functional and representative Water Cycle desktop visual baseline ACCEPTED on October 25, 2026:** 30/30 focused tests, 206/206 test files, 3,450 passing and 2 skipped, clean TypeScript/ESLint/Next build, localhost HTTP 200 and clean Git. User screenshots show pre-validation, validated steps, and explicitly approved SVG preview with 1,312/3,600 DOT points. **Electric circuit, malformed JSON, revocation, narrow viewport, keyboard, themes and accessibility review remain open.** No provider calls, keys, persisted projects, scene mutations or merges.

## Mission

Enable user-topic → **AI-authored structured illustration proposal** → **strict validation** → **human review** → optional **temporary DOT preview**. This is a foundation for actual live Gemini scene planning, not a claim that arbitrary Gemini-generated scenes already work in the real Explore/Infographic production canvas.

The user explicitly said real Gemini API use is acceptable when needed. **AM's first gate does not need a charged request**: it tests the contract with independently authored, synthetic *AI-shaped* water-cycle and open electric-circuit proposals. Live provider integration will be a separately implemented local-only transport following successful AM validation, using the user-owned credential from Windows Credential Manager, suitable quota controls and accurate spend consent. The assistant cannot read the user's locally stored Gemini key from GitHub.

## What is included

1. `lib/safeVisualPlanning.ts`: provider-independent `dot-ai-semantic-visual-plan` v1 strict parser and validator. Rejects unknown fields, computed/getter/prototype objects, invalid format/version, unsafe or overly long text, unbounded/malformed JSON, duplicate/unknown part references, incomplete steps and invalid AH geometry. Limits to **2–6** independently identified semantic parts and **32** authored paths. Regenerates a T24-compatible review infographic with semantic `primitive-ref`s and an `explains`/`flows-to` learning order. The preview passes through the actual accepted AJ budgeted point compiler. No arbitrary HTML/SVG markup or executable code is accepted.
2. `lib/syntheticVisualPlans.ts`: two **new** distinctly labeled *synthetic* example JSON plans. Water cycle (evaporation, condensation, precipitation and collection) and a simple **open-switch** circuit (battery, switch, lamp, wires), which should not be incorrectly illustrated as a powered lamp. Both are illustrative and **not scientifically audited or returned by Gemini**.
3. `components/AmVisualPlanningLab.tsx`: new student-friendly, opt-in two-stage review flow. Load a synthetic example or paste external model JSON in an advanced field; explicitly click **Validate proposal**. View summaries and grounded named-part teaching steps **without rendering**; then separately click **Approve temporary preview**. The temporary SVG DOT scene uses AH/AJ curves/dots, step highlights and device/detail presets. Changing the draft clears the reviewed proposal and withdraws approval; the viewer also has a **Revoke preview** control. The topic input and model-request preview construct a provider-neutral instruction but never send it.
4. `app/am-preview/page.tsx`: isolated static learning/review route `/am-preview`. Prior student `/explore`, `/infographic`, `/studio` remain untouched.
5. `tests/e4b3cAMSafeVisualPlanning.test.ts`: **30 focused offline tests** of strict input shape, AH/T24/AJ compatibility, malicious/malformed cases, bounded source, synthetic examples, scope/side-effect isolation, SSR presentation and approval-gate source contracts.
6. This documentation and the visual-fidelity roadmap update.

## Data contract

The only admissible model content is a single JSON object:

~~~json
{
  "format": "dot-ai-semantic-visual-plan",
  "version": 1,
  "topic": "The water cycle",
  "summary": "A simplified overview...",
  "recipe": {
    "format": "dot-semantic-visual-recipe",
    "version": 1,
    "id": "water-cycle",
    "label": "Water cycle",
    "category": "biology",
    "description": "A conceptual view...",
    "viewport": { "width": 480, "height": 360 },
    "parts": ["... 2-6 AH-validated semantic parts with explicit geometry ..."]
  },
  "steps": [
    {"partId":"evaporation","title":"Sunlight and evaporation","explanation":"...","question":"..."}
  ]
}
~~~

The abbreviated `parts` list and single step shown above are **only illustrative pseudodata**, not a complete valid payload. Use `lib/syntheticVisualPlans.ts` for actual complete test fixtures. All steps must reference every distinct recipe part exactly once. Geometry uses bounded polyline/ellipse/Bezier commands rather than an open-ended SVG or JavaScript program.

## Review and authorization model

- **Untrusted:** raw pasted/model JSON; cannot be rendered or applied as scene data.
- **Validated candidate:** plain text and geometry schema pass; AH, T24 and AJ compilers succeed; no fact-check is implied and nothing is saved.
- **Explicitly approved preview:** user selects Approve temporary preview; only the in-memory representation becomes visible as SVG. Selected step highlighting does not change project data.
- **Revoked:** draft edit, new sample or Revoke preview hides geometry; any future model response is considered untrusted again.

All results retain `providerVerified:false`, `scienceVerified:false`, `readOnly:true`, `providerRequests:0`, `sceneMutations:0` in this offline pilot. **Do not reinterpret user consent for API use as permission to bypass schema validation, quota restrictions, human scene approval, or project ownership.**

## Windows verification

Stop any running local server with Ctrl+C. From the accepted AL branch:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-am-safe-ai-visual-planning
git status
npx vitest run tests/e4b3cAMSafeVisualPlanning.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected, not yet locally observed:** **30/30** AM focused tests, **3,450 passed + 2 skipped** across **206** test files, TypeScript/ESLint/production build clean, pristine working tree, and `○ /am-preview` present in the build routes. Any failures must be fixed only on AM source/tests; do not edit accepted AH/AJ/AL scene/data/renderers or pre-existing regression tests.

Start the localhost-only preview:

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

Open **http://127.0.0.1:3000/am-preview** at **100% Chrome zoom**.

## Browser acceptance checklist

1. Initially the **temporary SVG is absent**. You see two synthetic samples and a visible Validate proposal button. Confirm the water cycle description and explicit Synthetic banner.
2. Click **Validate proposal**. Teaching summary + four part cards appear but no illustrated scene yet. Confirm status makes no claim of Gemini verification or scientific truth.
3. Click **Approve temporary preview**. Water cycle dots appear and stage cards highlight evaporation/cloud/rain/lake meaningfully; Overview/Skeleton, Outline and Illustration use the same semantic identities, and Desktop/Mobile presets reduce point counts.
4. Click **Revoke preview**. The SVG disappears but the validated text remains. Change JSON or load Circuit and check that validation and approval are both reset.
5. Load **Electric circuit**, Validate and approve. The switch must remain visibly open; the lamp is not claimed to be powered. Steps should reference all four parts.
6. In Advanced JSON, try deleting a bracket, injecting a script-shaped string, or changing a step reference to an unknown part ID. Validation must reject it **without rendering**.
7. Verify Midnight/Paper/High Contrast themes; check the layout at ~390px viewport, keyboard navigation and reduced-motion where applicable; test previous/next. No horizontal overflow or huge blank layout gaps.
8. Confirm Classic `/infographic?experience=semantic` and `/explore?experience=adaptive` still function exactly as previously accepted.

The stage has no live provider call or user-key interaction: the UI's **safe model request** is a preview of future instructions only. Future Gemini work will use that prompt, a carefully bounded local-only transport, independent quota accounting/consent and this same fail-closed validator before proposing any persistent scene integration.

## Next safe gates

**AM-A** (this milestone) is schema/proposal review. After its Windows/visual acceptance, **AM-B** may implement optional local Gemini generation as a real model return path, with secretless client, local Windows credential access only on the trusted machine, bounded requests and actual usage receipts; no silent dispatch. **AM-C** should evaluate accuracy against multiple topics and integrate reviewed scenes into real Explore/Infographic only with a separately reviewed schema/undo/persistence design.

**No external provider request has been made by these source changes.**


## AM-A Windows and representative visual acceptance — October 25, 2026

Evidence: user-provided PowerShell transcript and three 100% Chrome screenshots from the real `http://127.0.0.1:3000/am-preview` route.

| Gate | Observed outcome |
| --- | --- |
| AM focused tests | **30 passed / 30** (`tests/e4b3cAMSafeVisualPlanning.test.ts`) |
| Full regression | **206/206 files passed**, **3,450 passed, 2 skipped**, 0 failed |
| TypeScript | `npx tsc --noEmit` completed without errors |
| ESLint | `npm run lint` completed without errors |
| Production build | Next.js 16.3.5 compiled, TS passed, **16/16 static pages generated**, with `○ /am-preview` |
| Git checkout | `feature/e4b3c-am-safe-ai-visual-planning`, tracking origin, **nothing to commit, working tree clean** |
| Browser HTTP | `/am-preview` returned **200**; original `/infographic?experience=semantic` also returned **200** |

### Visual sequence reviewed

1. Initial AM student route: clear title, water-cycle and circuit synthetic fixture controls, future Gemini topic field, Advanced JSON disclosure, and explicit `Validate proposal`; no prevalidated diagram shown.
2. Review step: the water-cycle summary and **four semantic parts** (evaporation, condensation, precipitation, collection) are readable, and the UI displays a distinct **Temporary preview approved** state plus revoke control after user action.
3. Approved temporary learning illustration: **1,312 of the 3,600-dot displayed budget**, conceptual sun/cloud/rain/lake geometry, readable right-side learning inspector, four selectable teaching steps, and Skeleton/Outline/Illustration + Desktop/Balanced/Mobile buttons. The first selected step, **Sunlight and evaporation**, is highlighted relative to the other parts. No giant blank spacing problem is visible in these captures.

**Disposition:** AM-A's automated baseline and **representative Water Cycle desktop review** pass. Synthetic illustration is schematic rather than a scientific simulation; its cloud/vapor geometry is only indicative, not a factually validated real-life process. The screenshots demonstrate visible approved state, not the entire manual interaction test matrix.

**Still open:** Verify actual click behavior on Revoke, changing the draft, and reapproval; validate/reject malformed JSON in the browser; check the open-switch circuit illustration for a truly interrupted connection, theme contrast, ~390px mobile layout, keyboard tab/Enter/Space, reduced motion and no horizontal overflow. These tasks are *not* claimed complete. No evidence of any new live Gemini request is present; the source explicitly has no provider dispatch.

**Freeze:** This update is documentation-only. Accepted AL and earlier sources and all AM source/test code remain unchanged. Do not treat the permission to use Gemini as permission to save or auto-apply unreviewed scenes.
