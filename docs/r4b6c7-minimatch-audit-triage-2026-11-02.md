# DOT AI — minimatch audit triage (2026-11-02)

**Status:** Open development-toolchain security advisory; **not resolved**.  
**Impacted branch:** `feature/v1-r4b6c7-authenticated-byok-preflight`  
**Advisory:** GHSA-g3hv-75wg-m249 / CVE-2026-118764, **moderate**, globparts amplification / denial of service. GitHub's affected range: `minimatch <11.0.1`. Patched version: `11.0.1+`.

## Verified current project state

User's Windows 11 results on R4B-6C7:

- Focused tests: **36/36 passed**.
- Full suite: **231/231 files; 3,801 passed; 2 skipped**.
- ESLint, TypeScript and Next.js 16.4.3 build: **passed**.
- Full `npm audit`: **16 moderate findings** attributed to the **same minimatch advisory**, propagated through ESLint and its dependency tree. These are not evidence of 16 independent flaws.

Read from `package-lock.json` on this branch:

| path | version | lockfile dev flag |
| --- | --- | --- |
| `node_modules/minimatch` | `3.1.5` | `true` |
| `node_modules/@typescript-eslint/typescript-estree/node_modules/minimatch` | `10.2.6` | `true` |

The two installed versions are pulled through ESLint, `@eslint/config-array`, `@eslint/eslintrc`, `eslint-plugin-import`, `eslint-plugin-jsx-a11y`, `eslint-plugin-react` and `@typescript-eslint/typescript-estree` development tooling. The underlying advisory describes an amplification issue in `minimatch 10.2.6` when compiling adversarial patterns with `optimizationLevel>=2`; the advisory's affected-version range also flags older 3.x installations.

## Why no automated lockfile patch was committed

- **Do not run `npm audit fix --force`:** npm proposes installing `eslint@4.0.0`, a breaking downgrade incompatible with this project. A 'zero findings' outcome obtained by breaking the lint suite is not an acceptable repair.
- **Do not add a blanket `minimatch@11` override** without testing consumers. `minimatch@11` removes `makeRe` and other APIs; ESLint ecosystem projects have reported compatibility issues with major-version overrides. The project currently has `eslint-plugin-import@2.32.0`, which is a potential affected consumer.
- Current R4B-6C7 changes introduce no new Next.js BYOK endpoints or Gemini credential ingestion and do not modify the dependency tree.
- A green build or production audit does **not** close the full development audit finding.

## Minimal safe next actions (Windows PowerShell)

Run these without changing or exposing secrets:

```powershell
npm audit --omit=dev
npm ls minimatch
npm explain minimatch
```

The first checks deployed/runtime dependencies excluding dev packages. **Expected, not confirmed:** `npm audit --omit=dev` reports no findings because the two installed minimatch copies have `dev:true` in the current lockfile. Report an actual result rather than assuming it. The latter two commands show the resolved dependency chain and do not modify `package-lock.json`.

The ordinary `npm audit` will still report open findings until dependency maintainers publish compatible fixes and the project updates its lockfile. Do not mask the advisory using `--audit=false`, `audit-level` tricks, or an unsupported override just to get an all-clear.

## Follow-up release gates

1. Monitor compatible upstream fixes for `@typescript-eslint/typescript-estree`, ESLint plugins and/or patched minimatch versions.
2. When available, make a separate dependency-update branch, update both `package.json` and `package-lock.json` coherently using npm, and rerun `npm ci`, lint, TypeScript, the complete Vitest suite, production build, **both** `npm audit --omit=dev` and `npm audit`.
3. Keep this advisory recorded until full audit is clean or a formally reviewed mitigation exists. Production BYOK remains disabled for unrelated security gates: trusted host/network, secret manager and explicitly authorized credential endpoints.

## References

- GitHub advisory: https://github.com/advisories/GHSA-g3hv-75wg-m249
- Upstream ESLint discussion (Oct 30–31, 2026): https://github.com/eslint/eslint/issues/21463
