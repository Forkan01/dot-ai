# DOT Engine G5.4 — Mesh-first main page

Status: DRAFT, stacked on G5.3 PR #38. Not merged, deployed, or locally test-verified. No Gemini requests made by this change.

## What changed

The default root page now mounts the mesh-first learning experience. The old DOT particle aquarium and particle-based generated-answer renderer are **not mounted on the main page**.

- Main page: components/DotMeshHome.tsx. Accessible prompt and three sample-topic choices. No legacy particle answer client imports.
- Ambient canvas: components/DotMeshHomeBackdrop.tsx. A real indexed triangle mesh gear mechanism, rendered in mesh-only mode with zero DOT particles, looping under the user's reduced-motion preferences. Replaces decorative particle fish temporarily.
- Routing: lib/dotMeshHomeRouting.ts recognizes only the three model-neutral mechanism families with verified G5.3 validators: gear transmission, lifting pulley, branching pipes. Ambiguous and unsupported prompts display an honest message. No automatic provider request or fallback to an old DOT particle scene.
- Answer canvas: the existing components/DotMeshG51Session.tsx is reused with variant main and initialTopic. All three actual animated mesh scenes retain motion, caption stages, pause/replay, swept-bounds validation and mesh-only rendering.
- Production/default root: app/page.tsx loads DotMeshHome by default; an explicit DOT_MESH_HOME_ENABLED=false returns to the previous homepage release selection, for emergency rollback only.
- Old local Gemini visual/animation endpoints are disabled by default through a separate DOT_LEGACY_PARTICLE_API_ENABLED=true requirement, in addition to their existing dev-only flags.
- Main viewer can optionally use the existing **G5.3** unified geometry+animation provider endpoint only with explicit user checkbox consent and local-dev server flags. Typed prompt submission itself makes NO Gemini request; in production the local-only provider is unavailable.

## Deliberate limitations

Only Gears / Pulley / Branching pipes can be illustrated by the new main page today. Asking about photosynthesis, circuits or other subjects does not silently produce unrelated diagrams or legacy particle animations; instead DOT explains that mesh coverage is not ready. This is not general question-to-visual generation.

The legacy DOT particle engine, aquarium, historical Explore/Infographic routes and isolated /alive-preview remain in the repository for reference and rollback, but are no longer the main-page answer path. We have **not** ported the full Infographic or older Explore topic catalog to meshes. The landing-page aquarium is temporarily replaced by the mesh-native gear scene; a future mesh-native aquarium can restore this aesthetic without the legacy renderer.

Nothing is deleted, merged, deployed, made publicly billable or wired to BYOK.

## Windows 11 local verification

Stop the current dev server, then run:

    git fetch origin
    git switch --track origin/feature/dot-engine-g54-mesh-first-home

    npm run test:g54
    npx tsc --noEmit
    npm run lint
    npm run test:mesh:regression
    npm run build

Restart:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000/ and verify:

1. The main page shows mesh-based rotating gears rather than old particle fish.
2. Type "How does pulling a cable lift a weight?" in the MAIN prompt. The full mesh-only pulley animation appears, including real cable remeshing, stages, Pause and Replay.
3. Return Home. Try a gear-train question, then a branching-pipe question. The selected mesh family should match each question.
4. Type "How does photosynthesis work?" and submit. The UI must **not** display an old particle answer or call Gemini; it must describe the supported mesh scope.
5. Verify keyboard operation, legibility, no clipping, small-screen layouts and reduced-motion behavior.
6. Old standalone tests G1–G5.3 must continue to pass. No unexpected API requests while the homepage loads.
7. Do not turn on live G5.3 provider requests just to test this migration. Any single-request live attempt still requires new explicit consent.

Do not merge or deploy this PR until tests and visual QA pass. Rollback is the server-side DOT_MESH_HOME_ENABLED=false flag; the legacy Gemini routes would still require their own separate explicit legacy API switch.
