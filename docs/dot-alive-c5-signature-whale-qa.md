# DOT Alive C5A — Signature Particle Whale (Local Visual QA)

**Tracking:** [DOT Alive Issue #21](https://github.com/Forkan01/dot-ai/issues/21)  
**Branch:** `feature/dot-alive-c5-signature-whale`  
**Base:** `feature/dot-alive-c4b-seamless-fish-morph` (C4B visual handoff confirmed by user).  
**Status:** implementation committed; local Windows Vitest/TypeScript/build/security checks and live browser inspection remain pending. No production deployment or `/` homepage cutover.

## Purpose

The user approved proceeding after C4B corrected the flash of old fish between cinematic fish and the particle wordmark. This stage introduces **one featured, larger whale**, inspired by the DOT Alive cinematic aquarium direction, before expanding to alternative creatures such as jellyfish.

Scope is intentionally small: **visual quality first, preserve verified C4B fish→wordmark behavior, do not disrupt mobile or the query UI**.

## Whale design

- `lib/dotAliveSignatureWhale.ts`: authored, deterministic 2D DOT shape with a broad rounded body; separate upper/lower **tail flukes**; dorsal and pectoral fins; bright back/contour dots; belly markings; pale eye and blowhole. All points originate from local triangular/curved parameterizations and deterministic low-discrepancy sampling. No image mask, external asset, AI call or provider dependency.
- C5 whale is **larger than the background schools** and appears in the **upper middle aquarium**, behind the existing four colored fish. It occupies the upper ~35–39% of the canvas on desktop, with safe left/right margins and never reaches the text field. Max **760 desktop DOTs**, **310 mobile DOTs**. On tiny windows less than 240×360 CSS pixels, this extra accent is omitted safely.
- `lib/dotAliveSignatureWhaleCanvas.ts`: independently colors individual anatomy points (outline, blue-cyan body, violet flippers, white eye/ventral spots) with restrained outer glints and a translucent body underlight. Uses the **same existing Canvas 2D element** and no additional animation loop.
- The whale cruises slowly and its tail undulates with a bounded, deterministic, frame-rate-independent phase. It fades in over the first ~900ms, stays visible during the middle of SCHOOL, and fades out smoothly during the final ~1000ms. The whale is absent during GATHER, BRAND and REFORM, so **the C4B exact foreground fish→wordmark handoff remains unchanged**.
- `lib/dotAliveAmbientSchool.ts`: the upper small-fish shoal moves to the far upper-right of the aquarium, giving the whale a visual lane and keeping its nose clear of distracting background objects.
- `components/DotAliveCanvas.tsx`: creates the whale's points only on initial mount or a responsive geometry rebuild, and draws it between the cached ocean background and the other fish. The existing scene clock provides motion; resizing recomputes geometry at the current elapsed time, without a whale-specific reset. CSS width, not DPR-scaled `canvas.width`, controls particle radius. Reduced-motion still displays the stable particle-brand image with no whale motion.

**Important interaction distinction:** this is a **cinematic background/showcase creature**, not a fifth member of the DOT-to-text morph pool. If user later wants the whale itself to become lettering, make that a separately verified scene-choreography milestone.

## Tests

New:
- `tests/dotAliveSignatureWhale.test.ts`: **13** tests for counts/density, eight semantic anatomical parts, bounds, deterministic plans, realistic whale structure, exact phase endpoints, tail motion, quiet mode, resize-clock consistency and invalid inputs.
- `tests/dotAliveSignatureWhaleCanvas.test.ts`: **6** renderer checks for whale being absent in text/morph/reduced motion, gradual opacity, true DOT rendering and bounded viewport-scaled dot sizes.
- `tests/dotAlivePreview.test.ts`: **3** added guards for render depth order, no contamination of C4B's morph pool, and responsive reflow rather than per-frame plan generation.

Previous verified C4 base was 248/248 test files with 3,985 passing and 2 skipped. **Projected only:** 250/250 files, **4,007 passing and 2 skipped**. Do NOT treat these as green until run on Windows.

## Windows PowerShell verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/dot-alive-c5-signature-whale
git branch --show-current

npx vitest run tests/dotAliveSignatureWhale.test.ts tests/dotAliveSignatureWhaleCanvas.test.ts tests/dotAlivePreview.test.ts tests/dotAliveMorphContinuity.test.ts tests/dotAliveResponsiveReflow.test.ts tests/dotAliveAmbientSchool.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

The focused suite above is projected at **85 tests**. If the branch already exists locally, switch without `--track`, then `git pull --ff-only`. Do not force checkout or discard local work.

## Manual browser acceptance criteria

```powershell
npm run dev -- --hostname localhost --port 3000
```

Open: `http://localhost:3000/alive-preview`.

1. **Swimming phase, desktop:** one large softly glowing whale is visible in the upper-middle region, clearly different from the four smaller foreground fish. Recognizable head/eye, broad body, fins and horizontally spread flukes. It drifts steadily, gently articulating tail; does not move too fast.
2. **Swimming phase, mobile 390×844 and 320×568:** whale fits inside the top region; remains identifiable without crowding the top-left logo, Options menu, other fish, or main input panel. Check frame pacing/CPU if on a phone.
3. **Morph start:** whale fades to transparency BEFORE the original four fish morph into `DOT AI` and `LEARN VISUALLY`. Absolutely **no flash of old fish** or jump back to early fish geometry. No whale-shaped halo remains behind the lettering.
4. **Text hold and reform:** the C4B title/tagline remain clear. The whale is absent, the existing main fish reform seamlessly. On the next swim cycle, the whale fades in again naturally.
5. **Resizing:** resize during whale swimming or brand; neither whale nor four-fish animation clocks restart. Existing static ocean and whale layouts adapt together.
6. **Quiet/reduced motion:** focusing the query dampens whale motion rather than abruptly removing its silhouette. `prefers-reduced-motion:reduce` retains only static particle-brand text, as verified in C4.
7. **Security, accessibility, release:** no secret/API/Gemini network calls, no extra DOM canvas, screen-reader heading and fallback remain. The /alive-preview route is still denied in production, and root homepage and hosting are untouched.

This is **C5A whale only**. Any jellyfish, whale-to-text metamorphosis, or alternate aquarium theme should be considered after first real screenshots and performance feedback.
