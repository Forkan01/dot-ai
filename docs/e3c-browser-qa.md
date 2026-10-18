# DOT AI — E3-C Browser QA: Guided DOT Particle Motion

**Status (2026-10-18): E3-C 100% USER-ACCEPTED.** All eight browser checks passed by explicit user confirmation.

## Evidence and boundaries

On `feature/e3c-guided-dot-motion`, user-reported local tests after fixing the E3-C TypeScript test-only fixture cast confirmed:

- **261/261 combined focused E3-C/E3-B/E3-A/E2 tests passed in 11 files** (prior GREEN verification).
- **2,071/2,071 full Vitest tests passed in 139 files** (prior GREEN verification).
- **53/53 E3-C tests passed in 2 files after the one-line fixture cast fix**, on two local runs.
- **ESLint** clean (prior run, no changes to linted runtime source afterward).
- **TypeScript** `npx tsc --noEmit` passed **after the fix**.
- **Next.js** `npm run build` passed **after the fix**, seven static pages generated with Next.js 16.3.5.
- Git branch synchronized and working tree clean.
- Vite `configLoader: 'native'` ESM/CJS warning and optional editor Tailwind canonical class suggestions are non-blocking; neither is an E3-C build error.

No application runtime code changed after the full project regression run; the only later source fix was the test's `flag as unknown as boolean` cast. Documentation-only browser QA follows. These results are user-reported; assistant has **not** independently run a local browser test.

**E3-C is not 100% accepted until the user explicitly confirms all eight browser checks.**

## Launch

```powershell
git switch feature/e3c-guided-dot-motion
git pull --ff-only
npm run dev
```

Open `http://localhost:3000/explore?topic=circuit-components`, preferably in Chrome/Edge. Open browser DevTools Console for errors. Guide controls are inside the scrollable Object inspector panel.

## Eight manual acceptance checks

1. **Original circuit and Step 1.** The live, single DOT canvas still shows Battery, Switch and Bulb; at Step 1 (overview), there is no **Show DOT movement** button, **Inspect this component** button or **Highlight this component** button. Back/Next/Restart/Focus, pan, zoom and selection work as accepted. No motion starts automatically.

2. **Object-only accessible action.** On Step 2 Battery, Step 3 Switch and Step 4 Bulb, the guide shows three distinct actions: **Inspect this component**, **Highlight this component**, **Show DOT movement**. Show DOT movement is disabled until the live scene loads, reachable with Tab, triggerable with Enter/Space, with a visible focus ring. The overview and Sun/Earth lesson do not show this circuit-specific button.

3. **Real DOT particle outward/inward display motion.** Trigger **Show DOT movement** separately on Battery, Switch and Bulb. Only that object's rendered *existing* dot group briefly moves **outward (around 300 ms), returns (600 ms), inward (900 ms), and back to baseline (1200 ms)**. Other objects must remain unaffected. At standard 800×600 canvas-space, the tested amplitude is 8 px; on larger/smaller viewports it scales. A single center dot moves deterministically along +x, if applicable. The illustration is **view-only geometry**, not simulated circuit physics. Test at larger zoom if 8 px is hard to see. If any target object group has zero particles, report that limitation instead of claiming movement.

4. **Actual DOT state and inspection remain unchanged.** During/after motion, verify selection and E3-A inspector remain on the object independently chosen by the user, and its properties/relationships are unchanged by Show DOT movement. No jump of real object geometry after completing, no change to DOT shape/dot count, no lasting target or object-position change. Camera stays put when motion is triggered directly; **Focus this step** and E2 camera navigation remain separate. Advancing steps must not auto-trigger particle motion.

5. **Repeat, interruption, E3-B mutual exclusion.** Click **Show DOT movement** rapidly twice: the latest single ~1200 ms demonstration restarts, no stacked movement. Click Next, Back, Restart or Focus during motion: the motion cancels promptly, with normal dots restored. Activate **Highlight this component** while motion is active, then Show DOT movement while color emphasis is active: the two decorative cues replace, not overlap, each other. E3-B's two cyan pulses still complete/restore normally on their own.

6. **Real editing, move/Undo, resize and camera independence.** Trigger movement, drag the target or another component, then verify no conflict with live drag and subsequent inspector updates. Exercise an actual **B3 Apply** for a valid approved move and **B4 Undo** with its existing receipt; neither operation is changed or blocked by the view-only motion. Trigger movement then resize the browser: stale view-only clones disappear and DOT geometry reflows normally. Manual pan/zoom does not get hijacked and should not alter actual motion targets. No errors in DevTools.

7. **Reduced motion, navigation and mobile.** Set `prefers-reduced-motion: reduce` using DevTools/OS and click **Show DOT movement**: there is **no motion**, and a readable status explains why. Enable reduce mid-demonstration: existing motion stops on the next drawn frame. Turn off preference, switch to Sun & Earth: no circuit motion control and existing Earth interactions still work. Return to circuit: starts at overview, no stale cue. Check 375×812 responsive viewport; buttons can be reached in the scrollable inspector; keyboard controls work.

8. **Frozen modes, renderer and regression.** Verify `/`, `/infographic`, and `/studio` load and function unchanged. Return to Explore and verify E3-A Inspect, E3-B Highlight, E2 guided teaching/camera, E1 relationship inspector, pan/zoom/reset, approval/Undo and real particle rendering. DevTools shows no new errors, no extra canvas/duplicate animation loop, no new API call or physics simulation.

## Reporting

If all pass, send **"E3-C browser checks 1–8 passed. Complete E3-C acceptance and continue the agreed E3 Explore interaction roadmap."**

If a check fails, share the check number, steps to reproduce, expected vs actual movement/behavior, optional screenshot and any browser console errors. Do not assume automated tests prove animated pixels or runtime interaction.

**Scope:** E3-C adds opt-in view-only particle movement, not true physical simulation or a new canonical motion engine. No merge, deployment, paid provider usage or Infographic/Studio modification is authorized.

## October 18, 2026 — Final E3-C browser acceptance

User explicitly confirmed **"E3-C browser checks 1–8 passed. Complete E3-C acceptance and continue the agreed E3 Explore interaction roadmap."** This records **8/8 browser acceptance checks passed**, in addition to **2,071/2,071 full tests in 139 files**, **261/261 combined focused tests**, **53/53 post-TypeScript-fix E3-C tests**, successful lint/typecheck/Next production build (7/7 static pages), and clean synchronized Git. E3-C is **100% user-accepted**. Browser evidence is reported by the user; no claim is made that the assistant independently executed the browser. Continue E3 in a separate bounded branch with RED → GREEN → browser acceptance; preserve accepted runtime features. No merge, deployment or paid API integration.
