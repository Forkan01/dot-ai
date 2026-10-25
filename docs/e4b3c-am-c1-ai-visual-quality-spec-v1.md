# E4-B3C-AM-C1 — AI Visual Quality Specification & Offline Benchmark v1

**Date:** 2026-10-25  
**Status:** Proposed quality contract; implementation and empirical benchmark acceptance pending  
**Parent:** `feature/e4b3c-am-b-local-gemini-planner`  
**Scope:** Documentation and test design only. No API call, new secrets, runtime changes, schema migrations, or modification of accepted AM-A / AM-B / AH–AL code.

## Why

The first real Gemini → AM-A → human-approved temporary DOT preview succeeded (HTTP 200, validated four teaching parts, 188 DOT points), but its bicycle-braking drawing was not recognizable enough. This is a *semantic shape and relationship* failure, not a mere particle-count failure.

DOT's fidelity principle remains: **At a glance, a clean educational object; on inspection, visibly built from dots.** Do not replace semantic DOT geometry with raster images or arbitrary SVG.

## Three independent acceptance gates

1. **Security + schema (existing AM-A):** JSON version, allowed primitives, finite bounds, budget caps, permitted names and teaching overlay contract. On failure: reject. Preserve the existing AM-A validator untouched.
2. **Geometry + semantic assembly (future offline diagnostics):** Independently authored paths by semantic part; scale and orientation plausibility; declared graph relations; endpoint, containment, crossing and contact tolerances as applicable; visible whole-object silhouette. On failure: quality warning or quality rejection, *never* silently invent missing geometry.
3. **Educational + human visual assessment:** Subject recognizability without relying on title; teaching step corresponds to a visibly selected part; mechanism description does not overclaim a specific design; text is readable and accessible. Until calibrated with human examples, no numeric score alone may auto-approve a scene.

**Never conflate:** schema valid ≠ physical mechanism valid ≠ visually accepted.

## Proposed scene-planning pipeline (future design; not implemented)

Topic → choose an explicit 2D *viewpoint* and scope → decompose into named physical/educational parts → declare spatial/functional relationships → author normalized semantic contours/paths → validate geometry + relationships → compile deterministic DOT point samples using existing AH/AJ density policies → T24 teaching overlays → preview + quality diagnostics → explicit human approval.

This is a proposed intermediate *planning representation*, not an approved AM-A schema change. If implemented later, translate via a versioned, validated adapter with a lossless or explicitly reported fallback. Keep IDs stable from proposal through selection, choreography and rendering. Never connect unordered point clouds by a fictional line.

### Suggested planning concepts (non-binding)

- `viewpoint`: front/side/simplified section, 2D coordinate convention and whether intentionally schematic.
- `parts`: stable semantic IDs, roles, named path segments, bounding boxes and optional labels.
- `paths`: contour / centerline / secondary detail / fill hint; independent line, arc, Bezier and closed-outline segments from existing approved primitives only.
- `relations`: `connected_to`, `inside`, `adjacent_to`, `transmits_force_to`, `contacts`, `rotates_about` when relevant; each endpoint must resolve to a known semantic part.
- `teaching`: step references existing part IDs and owns highlight / explanation, without treating text as proof of visual correctness.
- `provenance`: `curated`, `ai-proposed`, or `reviewed`; do not treat model-created data as scientifically verified.

No unrestricted HTML, SVG, code, scripts, arbitrary endpoint URLs, or file paths.

## Deterministic quality diagnostics — candidate rules

| ID | Rule | Detection | Policy at v1 |
| --- | --- | --- | --- |
| Q01 | All part IDs and relation endpoints resolve uniquely | exact references | reject malformed proposed intermediate plan |
| Q02 | Coordinates finite and geometry inside permitted scene bounds | arithmetic | reject |
| Q03 | No zero-length critical paths or degenerate closed outlines | geometry | reject critical item, warn on decorative detail |
| Q04 | Relevant endpoint/contact pairs are within **role-specific** normalized tolerances | distance with declared anchors | warn until validated against benchmark |
| Q05 | Contours sampled independently; no accidental dot-chain across parts | per-path topology | reject compilation defect |
| Q06 | Object scale and composition: no important semantic part invisible or collapsed in target viewport | projected bounds / legibility | warn |
| Q07 | Teaching steps reference visible selectable parts | ID and visibility checks | reject broken step references |
| Q08 | Total and per-part dots fit existing AJ device budgets | deterministic compile | reject budget violation or degrade only through accepted deterministic density policy |
| Q09 | Label readability and collision in desktop/mobile and contrast/reduced-motion modes | layout + browser QA | warn / human acceptance |
| Q10 | Silhouette recognizability and causal/physical correctness | blinded human review | mandatory; cannot auto-pass |

Thresholds are deliberately **not** invented here. Derive geometry tolerances from curated and intentionally broken fixtures, with device-aware pixel-space checks. Do not use arbitrary rules like “more than 500 dots = good.”

## Bicycle rim-brake anchor benchmark (explicit assumptions)

Use an intentionally simplified **cable-actuated rim brake** example, not an assertion about every bicycle braking system. The original Gemini description referred to pads contacting a wheel rim; it does *not* describe a disc brake. The benchmark should identify the scope visibly and in text.

**Expected visually meaningful parts:** handlebar/brake lever + pivot, routed cable or cable housing, caliper or brake arms, two pads, wheel rim (and only the wheel detail necessary to explain contact). The exact type of rim caliper must be chosen consistently before drawing.

**Important relations:**
- lever movement causes cable tension;
- cable connects the lever mechanism to the selected brake assembly, with coherent end anchors;
- caliper/arms have meaningful pivots and move the pads toward the rim;
- pads meet *both sides of the rim's braking surface* in the active stage, not an unrelated outer circle;
- wheel rim and pads share the same viewpoint/scale and the brake is placed relative to the wheel consistently.

**Stage inspection:**
1. Pull lever: show location and movement of lever.
2. Transmit tension: emphasize cable path and its connection.
3. Activate caliper: show arm/pad movement at the caliper.
4. Generate friction: highlight contact between pads and rim; do not imply complete wheel stop is instantaneous.

Separate “overview mechanism” from “close-up at brake”. A single 2D canvas may be schematic but cannot claim to depict hidden/internal details it does not show.

## Offline benchmark matrix (future curated fixtures)

| Topic | Fixture variants | Minimum review question |
| --- | --- | --- |
| Cable-actuated bicycle rim brake | curated-good, sparse-but-schema-valid, disconnected cable, misaligned pad/rim, incorrect assembly viewpoint | Can a student recognize a rim-brake assembly and follow lever → cable → pad → rim? |
| Rocket | curated-good, disconnected engine, malformed silhouette | Is body/nose/engine recognizable at overview and selectable at focus? |
| Flower | curated-good, stem/petal disconnected, leaf topology error | Are major botanical parts coherent without fabricated anatomy? |
| Neural network | curated-good, unowned connections, stage highlighting wrong | Are node layers and explicitly declared edges readable and correctly attributed? |
| Simple electric circuit | curated-good, open wire marked closed, mismatched component placement | Are connections/topology consistent with the explanation? |

Use curated offline data only; no Gemini calls. Any generated fixture that came from a live output must be manually privacy-reviewed and sanitized before commit; better to author minimal synthetic regressions.

## Human evaluation rubric (proposed)

Score each item **0 (failed), 1 (partial), 2 (acceptable)**:
- R1 — recognizable uncaptioned subject in overview;
- R2 — coherent relative size, positions and meaningful topology;
- R3 — parts identifiable at focus and dots visibly retain DOT character;
- R4 — teaching highlights correspond to the described action and correct part;
- R5 — labels, visual contrast and interaction readable on tested desktop/mobile views;
- R6 — educational claims faithful to stated scope and viewpoint.

**Tentative advancement rule:** require no zeros and score at least 10/12 across R1–R6 **plus** explicit human review and all existing schema/security validations. This is an initial proposal to calibrate, not a proven product threshold. Reject inaccurate physical explanations regardless of score.

## Benchmark protocol

1. Freeze current accepted AM-B transport and AM-A approval flow.
2. Author paired positive and negative fixtures with deterministic expected diagnostics and no network dependency.
3. Review each fixture at common overview/focus scales, at desktop and mobile viewport presets.
4. Run compiled DOT-point ownership/coordinate/budget invariants; check regression snapshots where stable.
5. Ask a reviewer to identify each rendered object **without title or labels**, then evaluate labeled teaching sequence and accuracy.
6. Record evidence: fixture revision, renderer/ref commit, quality tier, dot count by role, viewport, diagnostic outputs, screenshots, human rubric and reviewer comments. No API keys/private temp paths.
7. Calibrate thresholds from actual false positives and false negatives before turning geometry warnings into hard rejections.
8. A follow-up planner/prompt change may occur only on a separately approved implementation checkpoint. Any second real Gemini call requires a fresh explicit one-request authorization.

## Exit criteria for C1

- This written scope is reviewed and accepted by owner.
- All positive/negative benchmark case descriptions and expected outcomes are agreed.
- Proposed diagnostics are divided into automatic, warning-only and human review.
- Backwards compatibility, privacy, cost and no-write guarantees are documented.
- **Not implied:** benchmark code exists, renderer quality has improved, tests have been run, or another Gemini request has occurred.

## Next approval-gated milestone

**C2 — Offline quality diagnostic prototypes and curated benchmark fixtures.** Implement only in new isolated modules/tests, keep classic DOT and AM-A/AM-B source frozen, measure focused/full tests + lint/typecheck/build locally, then seek browser review. Do not auto-apply AI scenes.
