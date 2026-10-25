# E4-B3C-AM-C2 — Offline Quality Diagnostics Prototype

Status: **Implementation committed; Windows regression and browser review pending.**

New isolated files:
- `lib/visualQualityDiagnostics.ts`: pure deterministic proposed semantic-plan checks.
- `tests/e4b3cAMC2VisualQuality.test.ts`: synthetic fixture and negative regression tests.

Rules implemented as prototype: Q01, Q02, Q03, Q04 (warnings with caller-supplied tolerance), Q06, Q07, Q08. Q05 requires a future compiler integration; Q09 needs browser/accessibility QA; Q10 remains human-only. This module intentionally **does not** assert physical correctness, perform auto-approval, draw any DOT points, modify existing AM-A validators, or read Gemini output.

Run on Windows:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-am-c2-offline-quality-diagnostics
npx vitest run tests/e4b3cAMC2VisualQuality.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

Expected: 13 new focused checks, subject to actual Windows verification. Do not claim acceptance until results are observed. No API calls; no secrets; no changes to existing renderer/validator/transport.
