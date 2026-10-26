# E4-B3C-AM-C3B — Read-only Rim-brake Visual Review

**Status:** Isolated preview committed; Windows tests and actual desktop/mobile browser inspection **not yet verified**.

**Parent:** accepted C3 offline test baseline (209/209 files, 3,496 passing + 2 skipped on user's Windows; source geometry itself is not visually accepted).

## New files

- `components/AmC3BrakeVisualReview.tsx` — renders the existing hand-authored `rimBrakeReference` as DOT circles and path-local optional contours; has only in-memory React state for viewing and component highlighting.
- `app/am-c3-preview/page.tsx` — separate local offline page at `http://127.0.0.1:3000/am-c3-preview`.
- `tests/e4b3cAMC3VisualReview.test.ts` — 8 offline fixture, markup, security-boundary, and regression checks.

**Frozen:** All prior acceptance modules and routes, `lib/rimBrakeReference.ts`, `lib/visualQualityDiagnostics.ts`, AM-A/B, Gemini transport, /explore, /infographic and project persistence.

## Local steps

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-am-c3b-rim-brake-visual-review
npx vitest run tests/e4b3cAMC3VisualReview.test.ts tests/e4b3cAMC3RimBrakeReference.test.ts tests/e4b3cAMC2VisualQuality.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
npm run dev -- --hostname 127.0.0.1
```

Open `http://127.0.0.1:3000/am-c3-preview` locally. No credentials or Gemini calls are involved.

## Browser quality protocol

1. At 100% browser zoom and **before revealing part labels**, decide whether the mechanism is recognizable without relying on the heading. Save an uncropped screenshot of the desktop composition.
2. Compare **DOT points** against **Points + contours**. The latter draws strokes only inside each independently owned part path, never over an arbitrary unowned particle list.
3. Click **Reveal parts for inspection**. Select lever, cable, caliper, left pad, right pad and wheel rim. Check especially whether pads visibly contact the correct braking surfaces at believable positions.
4. Repeat at a phone-sized viewport (e.g. 390×844 CSS pixels), observing text, buttons, canvas and legibility. Check keyboard Tab/Enter/Space and reduced-motion expectations (no movement is implemented).
5. Report *unrecognized shapes, misaligned pad/rim contact, viewpoint inconsistencies, ambiguous assembly connections*, and anything misleading in the teaching text. A validated reference can still fail physical or educational acceptance.

This preview is a visual **evaluation instrument**, not evidence that the reference is already good or physically correct. The lever/cable are schematic insets; no engineering-scale or dynamic contact claims are made.

## Acceptance and follow-on

Automated unit tests do not establish recognizability, physical plausibility, or quality of annotations. Keep the geometry unchanged for unbiased review, record screenshots and human feedback, and apply an explicitly reviewed geometry correction in a separate revision if needed. This preview does not auto-approve or save proposals and does not change Gemini prompts.

Any subsequent real provider call needs fresh explicit single-request authorization.
