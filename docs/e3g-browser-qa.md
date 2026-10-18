# DOT AI — E3-G Browser QA: Guided Two-Dot Measurement

**Status (2026-10-18): E3-G 100% USER-ACCEPTED.** All eight manual browser acceptance checks passed by explicit user confirmation.

## Automated GREEN evidence and acceptance boundary

The user supplied local Windows PowerShell results on the clean and synchronized `feature/e3g-guided-two-dot-measurement` branch:

- Dedicated E3-G contract/UI tests **65/65 passed in 2 files** after the one-line React Hook dependency fix, repeated twice.
- Full Vitest regression **2,315/2,315 passed across 147/147 test files** before that dependency-only fix; all runtime measurement logic and test assertions remained unchanged.
- `npm run lint` **0 errors, 0 warnings** after fix; re-run twice.
- `npx tsc --noEmit` passed after fix; re-run twice.
- Next.js 16.3.5 `npm run build` passed compilation, TypeScript and **7/7 static pages** after fix; re-run twice.
- Git branch synchronized with origin and working tree clean after verification.
- The existing Vite `configLoader: 'native'` ESM/CommonJS warning is advisory, not a test failure.
- These are **user-run automated results**, not an assistant browser verification. **E3-G is NOT 100% accepted until all eight browser checks pass by explicit user report.**

No merge, deployment, paid API integration, scene-engine replacement, or frozen Infographic/Studio modification is authorized.

## Launch locally

```powershell
git switch feature/e3g-guided-two-dot-measurement
git pull --ff-only
npm run dev
```

Open `http://localhost:3000/explore?topic=circuit-components` in Chrome or Edge. Use the existing Object inspector → Guided lesson and the existing live DOT canvas. Keep DevTools Console open to watch for errors. Step 1 = overview; Step 2 = Battery; Step 3 = Switch; Step 4 = Bulb.

## Eight manual browser acceptance checks

1. **Overview and actual scene unchanged.** The circuit overview retains the genuine Battery/Switch/Bulb particle canvas, normal object selection/inspection, Next/Back/Restart/Focus and E2 camera. The new **Measure between two dots** button does **not** appear at overview, nothing gets measured or highlighted automatically, and there is no second canvas or separate renderer/RAF. No unexpected browser-console errors.

2. **Accessible reversible mode only for real guided components.** Go to each Battery, Switch and Bulb step: a native **Measure between two dots** control appears beside the accepted Inspect, Highlight, Show DOT movement, Inspect individual dots, Isolate and Reveal actions. Before the live scene is ready it must be disabled. Activate with mouse and keyboard (Tab / Enter / Space); focus indication and `aria-pressed` are visible/semantically correct. The label becomes **Exit dot measurement**. Clicking it returns to ordinary Select behavior and clears all markers/results. Sun & Earth never shows the control.

3. **Select two distinct existing live DOTs and read actual pixel geometry.** Enter measurement mode on Battery, then repeat on Switch and Bulb. Click a **visible real dot** in the active component: exactly one cyan ring appears and the inspector says first dot chosen, using its actual numeric ID. Click a **different visible real dot in the same component**: two rings and one thin cyan line join their current positions; the inspector displays both real DOT IDs, separation, Δx and Δy measured in **DOT canvas pixels**, with a disclaimer **not physical distance**. The label must not describe centimeters, electrons or electrical physics. A different component's dot must not be used as a valid measurement of the guided component.

4. **Precise click behavior, zoom and repeated pairs.** With a complete pair, click another visible dot: begin a **new** first-dot selection rather than adding a third ring or keeping the old distance. Click the **same** dot twice: the interface must request a different second ID and must not report an artificial zero-distance between a dot and itself. Click empty canvas: clear anchors, line and result while **remaining in measurement mode**. Zoom in/out using the existing camera and reselect visible target dots; nearest correct particle ID and distance must remain coherent with the inverse camera hit test. Zoom must change on-screen size, **not canvas-pixel distance** for unchanged live coordinates. Two *different* dots sharing the same actual x/y may legitimately measure zero. Return to normal selection upon explicit exit.

5. **Read-only behavior and genuine live rendering.** Inspect an object and its relationships before entering the measurement mode; pointer clicks to measure must not change the selected object, properties, object position, camera, DOT count, IDs, targets, opacity or B3/B4 approval/Undo state. After two clicks, the line and rings should remain attached to the **actual current live DOT IDs** while rendered; the result explicitly represents a **click-time snapshot** rather than a continuously updated physical measurement. Enter and exit repeatedly without lingering lines/ghosts, transformed coordinates or persistent saved geometry.

6. **Exclusivity and cancellation by other E3 modes/teaching controls.** While measuring, start E3-B **Highlight**, E3-C **Show DOT movement**, E3-D **Inspect individual dots**, E3-E **Isolate this component**, or E3-F **Reveal DOT structure**; the measurement exits and the previous feature runs normally, with no overlapping line/rings. Conversely, activate measurement while one of those modes is active; measurement cancels the old decorative/inspect cue. **Back, Next, Restart and Focus this step** each cancel the measurement and clear its status/overlays; simply entering a new guide step never automatically starts it.

7. **Editing, Pan, resize, mobile and reduced motion.** Enter measurement, switch to **Pan**: measurement exits and normal drag-to-pan works. Re-enter, exit, then verify normal Select/drag and property edits, B3 approved **Apply** and B4 **Undo** with no mutation or stale distance/receipt. During measurement, resizing the viewport cancels it; the actual DOT scene remains responsive. At approximately **375×812** ensure the button, inspector feedback and camera controls stay reachable and keyboard focus is clear. Enable `prefers-reduced-motion: reduce`: the **static** line/rings may still work (there is no new automatic animation); E3-B/C/F keep their own reduced-motion protections.

8. **Topic reset and whole-product regression.** Switch to **Sun & Earth** and back: no measurement cue/marker/result leaks across keyed lesson instances; the original Sun/Earth movement and Return still work. Recheck accepted E1 relationships, E2 guided focus/camera, E3-A object inspection, E3-B two highlight pulses, E3-C dot motion, E3-D real single-particle inspection, E3-E Solo View, E3-F progressive DOT Reveal, and existing selection/pan/zoom/edit/Undo. Home (`/`), `/infographic` and `/studio` must remain unchanged. Confirm no unexpected Console errors, extra canvas/renderer/timer, provider requests, phantom particles, circuit simulation, or effect persistence.

## User acceptance

If all eight pass, reply:

**"E3-G browser checks 1–8 passed. Complete E3-G acceptance and review whether E3 is finished before moving to E4."**

If any check fails, report the check number, component/step, exact actions, expected versus actual behavior, and a screenshot or browser-console message when available. Fix only inside E3-G and rerun impacted checks. **Do not mark E3-G accepted before explicit 8/8 user confirmation.**

## Roadmap gate after E3-G

After acceptance, reassess E3 interaction foundations and excessive inspector control growth before adding another Explore interaction. The approved next major milestones are **E4 real AI API integration, E5 clean/minimal Explore UI and E6 full validation**, with explicit user approval for any implementation that changes the accepted product or introduces paid provider requests. No further E3 mode is implicitly authorized by this browser handoff.

## October 18, 2026 — Formal E3-G user acceptance

The user explicitly confirmed: **"E3-G browser checks 1–8 passed. Complete E3-G acceptance and review whether E3 is finished before moving to E4."** Consequently **all 8/8 manual checks were user-reported passed**, following automated GREEN: **2,315/2,315 full Vitest across 147 files** (before a one-line stable hook-dependency correction), **65/65 dedicated E3-G tests after that correction**, **0-warning/0-error post-fix lint**, post-fix TypeScript, successful Next.js build (7/7 static pages), and clean synchronized Git. This is user-reported browser verification, not browser execution by the assistant. **E3-G Guided Two-Dot Measurement is 100% user-accepted.** Further Explore changes require a separately scoped gate; no merge, deployment or API spending.
