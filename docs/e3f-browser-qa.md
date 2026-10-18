# DOT AI — E3-F Browser QA: Guided DOT Construction Reveal

**Status (2026-10-18): E3-F 100% USER-ACCEPTED.** Eight browser acceptance checks passed by explicit user confirmation.

## Automated GREEN evidence

User's uploaded PowerShell transcript on `feature/e3f-guided-dot-construction-reveal` verifies:

- **Dedicated E3-F focused tests:** 64/64 passed across 2 test files (26 UI + 38 contract).
- **Complete Vitest regression:** 2,250/2,250 passed across **145/145 test files** (40.60s).
- **ESLint:** `npm run lint` completed successfully.
- **TypeScript:** `npx tsc --noEmit` completed successfully.
- **Next.js production build:** `npm run build` compiled, finished TypeScript and generated 7/7 static pages with Next.js 16.3.5.
- **Git:** feature branch current with origin and working tree clean.
- Vite's `configLoader: 'native'` CommonJS/ESM configuration warning is nonblocking.
- The GREEN automated results are **user-run**. No browser acceptance has yet been claimed.

**E3-F is NOT 100% accepted until the user explicitly confirms all eight manual checks.**

## Preparation

```powershell
git switch feature/e3f-guided-dot-construction-reveal
git pull --ff-only
npm run dev
```

Open `http://localhost:3000/explore?topic=circuit-components` in Chrome/Edge; use the existing scrollable **Object inspector → Guided lesson**, and open DevTools Console to watch for errors. At Step 1 select Next to enter Battery, then Switch and Bulb.

## Eight browser acceptance checks

1. **Original circuit/overview preserved.** At Circuit overview Step 1, the original single live DOT canvas still shows Battery, Switch and Bulb. Standard guided Back/Next/Restart/Focus, E2 camera, selection and pan/zoom are unchanged. There is **no Reveal DOT structure button at overview**, and no particle reveal starts automatically. No second canvas, new timer, or separate rendering loop is introduced.

2. **New action only on valid authored object steps.** At Step 2 Battery, Step 3 Switch and Step 4 Bulb, verify the separate native **Reveal DOT structure** button alongside Inspect this component (E3-A), Highlight (E3-B), Show DOT movement (E3-C), Inspect individual dots (E3-D), and Isolate this component (E3-E). The button is disabled until real scene hydration; keyboard Tab and Enter/Space can activate it and the focus ring is visible. The Sun/Earth topic never exposes it.

3. **Truthful spatial construction reveal.** Trigger **Reveal DOT structure** separately for Battery, Switch and Bulb: dots of that **actual existing object's group** progressively become visible from left to right, based on their *current canvas-space x positions*, reaching fully normal display at approximately **1,600ms**. This is a deterministic display order, not an actual electrical or manufacturing sequence. Non-target groups remain normally drawn and never move/fade due to E3-F alone. Compare before/after: final dot size, opacity, color, targets, group ownership and layout are restored; no original particle is replaced in actual scene data. At higher zoom, reveal order and identity should still make sense. The exact timing/order and cloned opacity are covered by pure tests; browser checks the rendered experience.

4. **Re-trigger and no durable edits.** Quickly click **Reveal DOT structure** twice: the latest request restarts one 1.6-second demonstration rather than stacking animations or multiplying fades. Selecting another scene object before triggering Reveal must not change actual object selection/inspector relationships just because reveal started. Verify no DOT IDs, canonical x/y/target x/y, radii, opacity or actual object positions are changed by reveal. A finished or interrupted reveal must not snap any actual dot backward or save a hidden-opacity mask.

5. **Exclusive with accepted E3-B/C/D/E effects.** Start Reveal and then activate **Highlight this component**: reveal cancels and the accepted two cyan color pulses run normally. Repeat with **Show DOT movement**: detached radial motion works normally. Repeat with **Inspect individual dots**: dot picking and its cyan read-only ring work normally. Repeat with **Isolate this component**: only other real groups become temporarily dim at 16% opacity. Start Reveal while any of these cues/modes is active: the older mode is dismissed, and only Reveal proceeds. E3-A explicit object inspection and E2 Focus remain separate, non-automatic actions.

6. **Cancellation, editing, camera and B3/B4 safety.** While Reveal is running, press **Next**, **Back**, **Restart** or **Focus this step**; the cue must cancel and the live dots should immediately draw at normal opacity. Switching to **Pan** cancels it and allows normal camera drag. Try actual object drag/property edits, an approved B3 **Apply**, then B4 **Undo**: operations must remain valid and must not inherit hidden alpha or stale particle clones. Resize the browser during reveal: it cancels and the resized genuine DOT geometry is drawn normally. Manual pan/zoom, object selection and timeline/sequence operations remain unaffected. No ghost particles, console exceptions, or lasting altered dot state.

7. **Reduced-motion, accessibility and topic switching.** With `prefers-reduced-motion: reduce` enabled (DevTools/OS), press Reveal: no progressive display effect should start, and readable teaching feedback should explain it was skipped. Disable it, begin Reveal, enable reduced motion during the 1.6-second effect: motion stops on the next rendered frame, restoring the real dots. Test a **375×812** mobile viewport, focus ring, inspector scrolling and keyboard activation; controls should remain reachable. Switch to Sun & Earth and back: no old reveal or stale opacity, and existing Earth movement/Return still works.

8. **Whole-product and accepted E1–E3 regression.** Verify `/`, `/infographic` and `/studio` still load and behave as accepted. Return to Explore and verify E1 relationships, E2 guided camera/focus, E3-A object Inspect, E3-B two color pulses, E3-C radial movement, E3-D individual-dot picking, E3-E Solo View and standard select/drag/pan/zoom/Undo. The canvas still uses one renderer/animation loop; no extra network/AI provider request, physics simulation, duplicate canvas or unexpected browser console errors.

## Report

If all eight pass, reply:

**"E3-F browser checks 1–8 passed. Complete E3-F acceptance and continue the agreed E3 Explore interaction roadmap."**

If something fails, send the **check number**, the component and step, exact action and what you observed versus expected; include screenshot or console error when helpful. Keep E3-F open for a scoped repair and repeat any impacted checks.

**Boundary:** E3-F is a view-only reveal of actual DOT engine particles; no fabricated circuit anatomy, electron physics, data mutation, schema changes, new rendering loop, provider billing, merge, production deployment or Infographic/Studio development.

## October 18, 2026 — Final E3-F acceptance

The user explicitly confirmed **"E3-F browser checks 1–8 passed. Complete E3-F acceptance and continue the agreed E3 Explore interaction roadmap."** Thus **8/8 E3-F browser checks are user-confirmed passed** following **64/64 dedicated E3-F Vitest**, **2,250/2,250 full Vitest across 145 files**, ESLint, TypeScript, successful Next.js production build with 7/7 static pages, and synchronized clean Git. **E3-F Guided DOT Construction Reveal is 100% user-accepted**. The browser checks are user-reported, not independently executed by the assistant. Subsequent milestones must preserve the accepted E3-A/B/C/D/E/F contracts, E1/E2, genuine DOT state, B3/B4 editing/Undo, frozen Infographic/Studio. No merge, deployment or paid API use.
