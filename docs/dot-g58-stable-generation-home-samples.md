# DOT G5.8 — Stable single-row sample rail across generation modes

Status: DRAFT stacked on G5.7 PR #42. No merge, deployment,
Gemini generation or changes to provider model configuration.

## User-observed problem

In G5.6/G5.7, selecting DOT Particles shows TWO sample chips and
selecting DOT Mesh shows SEVEN. Both lists use a wrapping flex layout
under the homepage search box. On viewport widths where mesh chips
wrap to multiple lines, the home content is bottom-anchored, so the
variable number of chip rows pushes the search form/headline up
and down when switching engines. The help text inside the search
box also changes length and may wrap differently.

## User-approved fix

All example questions now appear in one horizontal, non-wrapping
series below the search form, in both modes. The row is fixed
height (Tailwind h-12) with horizontal scrolling when required.

- Source: DOT_HOME_SAMPLE_QUESTIONS in lib/dotGenerationMode.ts
  includes 3 G5.3 mesh mechanics, 4 general mesh examples and
  the historical particle bicycle brake example. Photosynthesis
  exists in both original sets, so it is deduplicated. Eight
  unique questions remain, in the SAME order for either mode.
- Clicking a sample acts exactly like typing the sample question
  and submitting it in the CURRENT selected mode:
  DOT Particles -> original particle engine, DOT Mesh -> the
  selected mechanical or general mesh engine.
- No sample button switches modes or generates an API request
  automatically. If a question has no curated offline scene
  in the selected engine, that engine's gated generation
  viewer opens honestly (no unrelated visual substitution).
- Options menu uses the exact same sample list and the same
  mode-aware launch function, for consistency.
- The footnote inside the search box is now mode-independent,
  eliminating that second source of height variation:
  "Sample questions use the selected engine · Gemini only
  runs with your approval".
- The full-screen DOT Alive background, generation selector,
  prompt, particle/mesh renderers, shape/physics validation,
  provider cost consent and compact player shell are UNCHANGED.

The row uses native buttons, no wrapping, overflow-x-auto,
overflow-y-hidden and a fixed vertical footprint, so narrow
screens can scroll horizontally without pushing the prompt
upward. Buttons remain keyboard navigable as ordinary
interactive elements.

## Windows local QA

Stop the existing dev server first:

    git fetch origin
    git switch --track origin/feature/dot-engine-g58-stable-home-samples
    npm run verify:dot:g58

The command runs:
1. New focused G5.8 layout/route tests
2. TypeScript typecheck
3. ESLint
4. Full dual-engine regression suite (including G5.8)
5. Production build

All are local and make NO paid Gemini requests.
Then start:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000/ and verify:
- Switching repeatedly between DOT Particles and DOT Mesh
  no longer shifts the search box/headline vertically.
- All eight sample chips remain in one horizontal row with
  scrolling if the screen is narrow; no chip wraps to
  another row.
- The sample row and form have unchanged heights regardless
  of selected engine.
- Press Photosynthesis under either engine and confirm
  the correct original particle vs mesh offline scene.
- Press gears or bicycle brakes while in a different engine:
  the selected engine's own generation flow opens and
  DOES NOT silently switch renderer or call Gemini.
- Check the same behavior from the Options menu.
- Check desktop and mobile widths, keyboard-focus movement
  across sample buttons and bottom safe-area positioning.

## Release

Keep G5.8 as draft until the local verifier and visual
review pass. Do not merge or deploy without user's normal
approval process. This UI task does not change scientific
accuracy or media generation quality.
