# DOT Mesh Hybrid Semantic Construction V1

Status: committed on `feature/dot-engine-g57-compact-mesh-player`.
Local Vitest/TypeScript/build verification is still required before any billable
Gemini request.

## Why

The older general Mesh pilot asked Gemini to write an entire G5.5 recipe with
absolute pivots, parts, ports, constraints, motion times and captions. A single
incorrect field could reject the whole result. Instead, V1 asks Gemini only
what the scene should explain and which concepts relate, while DOT Engine
constructs and validates every mesh part locally.

## Runtime pipeline

1. User chooses DOT Mesh, enters a 4–120 character learning question, and
   explicitly approves one potentially billable provider request.
2. The existing local-only `/api/ai/mesh/general` endpoint asks Gemini for
   a single compact `dot-mesh-semantic-v1` JSON object using one request
   with `responseMimeType: application/json`, and no automatic retries.
3. The strict semantic validator admits only:
   `format`, `version`, `question`,
   `concepts[{id,label,role}]`,
   `relations[{from,to,kind}]`, `summary` and `limitation`.
   It enforces 2–5 concepts, up to 6 edges, unique safe identifiers,
   bounded text, valid references and exactly the user's question.
4. The deterministic compiler constructs 480×360 positions, color-coded disk
   and ring mesh parts, named port-connected bars and a bounded independent
   moving cue (or a subtle motion of an independent concept if no links).
5. It assembles the existing strict `dot-mesh-general-experience` G5.5
   plan with the canonical four timed educational beats, validates G4
   geometry and swept motion, then applies DOT's visual-quality score.
6. The browser receives the **same** validated mesh plan it already supports
   and independently recompiles and checks it. No UI migration is necessary.

The generator keeps an **offline legacy full-plan JSON compatibility path**
for existing tests and fixtures, but the live Gemini system instruction now
requests only the new compact semantic format.

## Scope and limitations

- This is a **general diagram compiler**, not an unrestricted illustration
  generator or a scientifically verified simulator.
- V1 draws concept nodes and relationships in a small deterministic layout,
  not detailed 3D assets, 20 neuron-to-neuron links or physics simulations.
- Roles are `source`, `process`, `result`, `context`; relations are
  `flow`, `influence`, `sequence`, `link`. New semantic visual templates
  can extend V1 after direct visual review.
- The local cue indicates a relationship or concept emphasis. It does not
  simulate actual information/energy/particle transfer, causality, flow rate,
  electron behavior or physical properties.
- Semantic correctness, visual accuracy and educational usefulness need
  human review of the final output.
- The renderer remains a 2D G4 mesh system; WebGPU and 3D are future work.
- The dedicated gearbox, pulley and pipe-network planners are untouched.
- Particle mode, landing page and older full-plan validation remain intact.

## Reliability and privacy boundaries

- Same local-only gated POST; same separate user cost approval per request;
  same 120-second endpoint cooldown and no automatic retry.
- Gemini never writes triangles, user-supplied executable code, shaders,
  constraints or absolute coordinates for the new pathway.
- Input is parsed as bounded JSON, and both semantic and constructed mesh
  plans are checked by known strict validators.
- No provider raw response or API key is returned or persisted.
- Invalid compact output becomes a finite `dot-mesh-semantic-rejected`
  category. GET readiness advertises `plannerMode: semantic-v1` without
  calling Gemini. It retains `diagnosticsVersion: mesh-schema-v3`.

## Offline checks

Run on the user's PC at the current feature branch:

```powershell
git pull --ff-only
npx vitest run tests/dotMeshSemanticV1.test.ts tests/dotMeshGeneralVisualQuality.test.ts tests/dotMeshG55General.test.ts tests/dotGenerationG56Modes.test.ts
npx tsc --noEmit
npm run build
```

Then restart `npm run dev -- --hostname 127.0.0.1` and inspect the FREE
readiness GET:

```powershell
Invoke-RestMethod http://127.0.0.1:3000/api/ai/mesh/general | Format-List
```

Look for `plannerMode : semantic-v1` and enabled true. No live provider
request should happen unless the user explicitly opts into an individual
generation, after reviewing local check results.

## Next increments

1. Verify V1 offline, review one explicitly approved live output.
2. Extend deterministic templates for layered networks, circuits, mechanisms
   and flows without expanding the provider's JSON burden.
3. Improve semantic quality checks for topic coverage and scientifically
   cautious visual descriptions; keep unknown topics on a generic fallback.
4. Eventually share reusable semantic compilation across DOT AI, DOT Assets,
   DOT Studio and DOT Worlds with backward-compatible versioning.
