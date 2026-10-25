# E4-B3C-AI — Camera-Aware Adaptive DOT Fidelity (Offline Prototype)

**Date:** October 25, 2026
**Branch:** `feature/e4b3c-ai-camera-aware-fidelity`
**Frozen parent:** AH desktop gallery visual acceptance and fidelity roadmap, commit `082af90f1359850de6109f7f0203474a6c050471`.
**Status:** Windows functional verification PASSED October 25, 2026: 25/25 AI focused tests, all 202/202 test files, 3,341 passing and 2 skipped; TypeScript/lint/build green, `/ai-preview` HTTP 200, clean Git. User-supplied Rocket-hull Deep Inspect screenshot confirms the high-detail visual state at 1.58× and 598 DOT points. Full cross-tier motion, mobile, keyboard and reduced-motion manual QA remain outstanding. Frozen source; no provider request or production integration authorized.

## Purpose

Connect two previously proven systems *as an independent prototype*: AF's object-centering camera and AG/AH's structured three-level visual fidelity. The requested behavior is **Explore depth drives illustration detail** while semantic identities, teaching copy and selectable object components remain unchanged:

| Interaction | Visual mode | Camera behavior |
| --- | --- | --- |
| **Overview** | Dot Skeleton | Full scene at 1.00×, all semantic parts visible and labeled in inspector |
| **Select object part** | Dot Stroke | Center selected AH semantic part; enlarge within bounded focus zoom; show its label and meaning |
| **Deep Inspect** | Dot Illustration | Use the identical geometry/part identity, increase zoom beyond focus, reveal smaller denser authored points and structural details |
| **Return to Object Focus / Overview** | Previous tier or Dot Skeleton | Restore corresponding camera framing and active selection, or clear selection |

Selection uses click/tap on SVG component hit regions, native labeled buttons, and keyboard Enter/Space activation. The camera translates/scales one stable SVG-coordinate world group. All three precompiled fidelity layers occupy the same viewBox and crossfade during focus changes instead of teleporting dots between unrelated positions. Their part IDs and educational metadata remain identical across tiers.

## Scope — new files only

- `lib/cameraAwareDotFidelity.ts`: pure state machine, three-level fidelity mapping, strict semantic part selection, stable part bounds from compiled Dot Illustration geometry, part hit boxes and bounded camera translation/zoom. Enforces **Deep zoom > Focus zoom** even for wide objects.
- `components/AiCameraAwareFidelityExperience.tsx`: isolated React UI using the accepted AH multi-domain recipes, three precompiled point layers per recipe, CSS crossfade, camera panning/scaling, accessible semantic-part selection, responsive inspector, three depth buttons and overview/return navigation.
- `app/ai-preview/page.tsx`: stand-alone static local-only learning preview route using no project persistence, credentials or AI provider.
- `app/ai-preview/ai-preview.css`: scope-limited 650 ms camera and 450 ms fidelity transitions; focus outlines and `prefers-reduced-motion` fallback that **immediately** switches both camera and detail levels.
- `tests/e4b3cAICameraAwareFidelity.test.ts`: 25 deterministic offline regression tests for state, geometry, identity, zoom invariants, keyboard/mobile/reduced-motion source guards, and no-network property.
- `docs/e4b3c-ai-camera-aware-fidelity.md`: this runbook and review checklist.
- `docs/dot-adaptive-visual-fidelity-roadmap-v1.md`: documentation-only milestone status update.

**Accepted source frozen:** No modification to `/explore`, `/infographic`, AF/AG/AH preview pages or renderers, the underlying scenes, DOT geometry semantics, persistence, provider endpoints, native transport, credential vault, or trial quota ledger. Only new AI-specific files and one existing roadmap file are touched.

## Detailed technical constraints

- The four AH recipe types (Rocket, Ringed planet, Flower, Neural network) all compile with the **same AH validator** to three AG fidelity tiers. The AI milestone label here means the alphabetic milestone, **not a new AI-model invocation**.
- Semantic part IDs and authored educational explanations remain constant. No invented cross-part relationships, no inside-object anatomical structures, no generated raster art, no unsafe markup ingestion.
- Zoom centers the selected part using bounds calculated from the most detailed compiled DOT point set. The user does not lose focus if layer density changes; hitboxes also come from that same detailed geometry.
- Object focus zoom is capped at 2.05×; deep detail is capped at 3.15× and is guaranteed to be at least 20% closer than focus. Very wide groups may be partially clipped in deeper focus; Overview restores full context.
- Overview deliberately starts with **Dot Skeleton** to make the full 3-tier educational progression visible. Whether Dot Stroke is a better production overview default is a separate later usability decision—this does not override the preference for clear and recognizable illustrations.
- The crossfade transitions between point sets, **not exact point-to-point morphing**. Pixel-perfect continuity of individual dots is not claimed.
- This is **focus-state-aware LOD** (Overview / selected / Deep), not browser-wheel-level adaptive sampling or camera-scale-continuous density. A future milestone may introduce continuous curve-aware density and automatic zoom thresholds.
- Read-only, browser-local component state. No saving, applying, editing, collaboration, scene mutation, or external requests.

## Windows PowerShell verification (offline)

Stop any prior `npm run dev` with Ctrl+C, then from the accepted AH branch:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-ai-camera-aware-fidelity
git status
npx vitest run tests/e4b3cAICameraAwareFidelity.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

**Expected only; not locally verified yet:** 25/25 AI focused tests, full suite **3,341 passing + 2 previously skipped, across 202 passing test files**, TypeScript/ESLint/production build green, clean worktree. The route list should include `○ /ai-preview` in addition to prior offline preview pages. Treat the actual terminal log as authoritative and investigate any discrepancy before acceptance.

Once green:

~~~powershell
npm run dev -- --hostname 127.0.0.1
~~~

Open `http://127.0.0.1:3000/ai-preview` at **100% browser zoom**, then:

1. Start with **Rocket** and inspect the skeleton at Overview (1×). Select its **Viewing window** directly on the SVG or through the inspector. Confirm focused DOT contours and zoom activate together.
2. Choose **Deep Inspect** or `Look closer · Reveal detailed dots`. Verify that smaller, denser DOT particles and finer recipe details appear **without changing which semantic part is selected**.
3. Return to Object Focus, then Overview; ensure camera motion and detail levels reverse correctly, and the full rocket remains visible.
4. Select **Flower petals**, **Planet ring**, and **Neural network hidden layer**. Their center framing should make sense despite different shapes. Inspect relationship-heavy **Weighted connections**; deep focus may crop outer context and should never zoom out.
5. Use **Tab**, **Enter** and **Space** on hit regions and native labeled controls. Check visible focus ring, ability to reselect any part, and that inspector content remains understandable.
6. Test an approximately **390-pixel mobile viewport** (Chrome device toolbar). The inspector should stack below the canvas; labels and buttons must remain usable; no horizontal document overflow.
7. Enable **reduced motion** in the OS/browser and verify jumps between camera/fidelity states are immediate; all DOT content and controls still appear.

Capture a screenshot of Rocket or Flower **in Deep Inspect** with part selected, and optionally an Overview screenshot to show the fidelity change. Report any zoom jitter, clipping, unexpected dots or scroll overflow.

## Acceptance and next roadmap steps

Functional acceptance requires all tests/typecheck/lint/build green, UI rendering on localhost and manual confirmation that selecting a part changes camera and detail together. Further mobile, keyboard, reduced-motion and timing checks may be tracked as pre-release QA if not observed. AH/AG/AF code must remain frozen unless a future milestone is specifically approved.

After AI is accepted, follow the approved roadmap with AJ density/performance tuning and eventual integration into the **real Explore Mode**. Consider contrast, node-edge clutter and low-end devices. Do not treat these prototypes as production-ready until product integration and browser visual checks are completed.

**API consent boundary:** No new Gemini request is required, authorized or dispatched. Do not reuse the already consumed one-shot live-provider authorization.


## AI Windows verification and Rocket Deep Inspect visual review — October 25, 2026

The user supplied a complete PowerShell verification run and desktop Chrome screenshot at `/ai-preview`. This is grounded evidence for passing offline source checks plus one visible Deep Inspect state. It does not by itself prove every animation frame or keyboard/mobile mode.

| Verification | User-observed result |
| --- | --- |
| Git | Branch `feature/e4b3c-ai-camera-aware-fidelity`, tracking origin, clean working tree |
| AI focused tests | **25 of 25 passed** |
| Full regression | **202 of 202 files passed; 3,341 passed + 2 skipped** (3,343 total) |
| TypeScript | `npx tsc --noEmit` passed |
| ESLint | `npm run lint` passed |
| Production build | Next.js 16.3.5 build succeeded; 14/14 static pages, including `○ /ai-preview` |
| Local preview | `GET /ai-preview` returned HTTP **200** from loopback address `127.0.0.1:3000` |
| Vite warning | Nonfatal native-config-loader future compatibility notice, not a regression failure |

**Screenshot:** UI label reads `DEEP INSPECT · DOT ILLUSTRATION`, **Rocket hull** selected, **598 dots at 1.58× zoom**. Enlarged turquoise rocket-hull outline and dots are visible; its blue window and yellow fins appear dimmed while the right-hand inspector retains the authored hull teaching description and mode details. `Back to object focus` and `Return to overview` remain available.

**Visual refinement candidate:** conspicuous bright vertical strokes on either side of the large hull look consistent with the selected part's rectangular SVG hitbox/selection border, which may compete with the object's true dotted contour. Review whether a contour-following halo or subtler perimeter would improve visual teaching clarity; do not alter accepted AI source under this documentation-only acceptance.

**Additional manual visual QA still open:** compare Overview 1×, Focus and Deep in successive screenshots or during live interaction; inspect switching selected parts; test Flower, Ringed planet and Neural network camera framing; mobile width near 390px; Tab/Enter/Space keyboard focus; reduced-motion preference; effects of high zoom on clipping/contrast; perception of layer crossfade versus abrupt point discontinuity. The automated checks support the intended transitions, but cannot certify those user-perceived effects.

**Disposition:** Accept and freeze AI's **offline functional milestone** and this first Rocket-hull Deep Inspect screenshot, while keeping comprehensive visual/accessibility and performance signoff pending. No change to accepted AF/AG/AH, API handlers, native Gemini transport or one-time authorization. This evidence update is documentation only. The next planned milestone is AJ density/performance tuning, gated by a new user approval.
