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

## Screenshot-led visual iteration: label clarity and subject templates

Two verified live semantic generations (neural networks and water formation)
demonstrated that the new provider path succeeds, but the initial generic
circles did not sufficiently visualize the actual processes. Long labels and
the animated auxiliary cue's label also competed for screen space.

The following zero-provider-call improvements are included:

- `lib/dotMeshGeneralLabels.ts` wraps scene labels to a bounded 1–3 lines
  with measured canvas text widths and per-row horizontal spacing; the
  auxiliary `dot-signal` marker remains visible but its label is hidden.
- `lib/dotMeshSemanticNeural.ts` constructs a toy feed-forward 3–3–2
  neural network with eight distinct neuron meshes, fifteen physical mesh
  connections, and one local animated cue. The diagram is expressly
  illustrative, not an assertion about arbitrary real network sizes.
- `lib/dotMeshSemanticWater.ts` constructs an atom-conserving visual model
  of `2 H₂ + O₂ → 2 H₂O`. It shows twelve individual atom meshes,
  seven molecular bond meshes and a separate independent cue. It does not
  simulate reaction conditions or physical kinetics.
- The semantic compiler only selects these specializations for a compatible
  topic and matching concepts; everything else retains the generic graph
  fallback. No second Gemini call or uncontrolled model-specified geometry.
- `lib/dotMeshSemanticPreviews.ts` provides authored, zero-charge previews
  for the two observed test questions, without requiring another Gemini
  request. These appear in the normal session as offline previews and remain
  clearly distinguished from AI-generated content.
- The 120-second Mesh cooldown is unchanged. On a blocked POST, the server
  now supplies a bounded `retryAfterSeconds` value and the browser explains
  that **no Gemini request was made**. Cooldown is not a provider failure.

These are visual-fidelity improvements, not a claim of general topic-specific
3D assets, scientific verification or dynamic physics simulation. More
specialized diagrams will require further user-visible visual QA.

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
npm run verify:mesh:semantic

# Optional broader dual-mode regression coverage:
npm run test:dual:regression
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
