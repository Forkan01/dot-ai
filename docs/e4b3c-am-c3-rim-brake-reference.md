# E4-B3C-AM-C3 — Curated DOT Rim-Brake Geometry Reference

**Status:** implementation committed, Windows verification and visual acceptance PENDING.

This is an offline, intentionally schematic, labeled **cable-actuated rim-brake** reference with a lever/cable inset and front-view caliper near a wheel rim. It does **not** claim engineering-scale realism or a verified brake design. The fixture defines explicit part-owned independent line/arc paths. A deterministic point sampler produces DOT coordinates without raster images, arbitrary SVG, Gemini access, persisted scenes, or changing any previously accepted renderer.

Files:
- `lib/rimBrakeReference.ts`: 6 named semantic parts, explicit path IDs, interaction relations, deterministic sampler.
- `tests/e4b3cAMC3RimBrakeReference.test.ts`: 9 synthetic offline tests, including negative fixtures.

Run:
```powershell
git fetch origin
git switch --track origin/feature/e4b3c-am-c3-rim-brake-reference
npx vitest run tests/e4b3cAMC3RimBrakeReference.test.ts tests/e4b3cAMC2VisualQuality.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Known limitations:** No new browser route or actual on-screen DOT comparison is included in this substep. Human silhouette, brake-pad/rim contact accuracy, physical detail, mobile readability, dot-budget/performance and student teaching quality still require review. The reference is deliberately a first geometry benchmark, not finished educational artwork. Subsequent C3 work should connect this isolated fixture to a read-only DOT preview and assess the viewpoint/assembly fidelity before any Gemini planner changes.

Never claim visual acceptance based only on automated tests. No real Gemini call is authorized.
