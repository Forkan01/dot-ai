# DOT AI — R4B-6C2 Security Audit Repair (2026-10-30)

**Branch:** `feature/v1-r4b6c2-security-updates`  
**Base:** `feature/v1-r4b6c2-google-signin-local`.

## Root cause from user's Windows audit and failed tests

- `npm install` installed 34 packages; `npm audit` reported **5 vulnerabilities: 2 moderate, 2 high, 1 critical**.
- `next@16.3.5`: critical advisories; npm identified **16.4.3** as a fix outside the explicitly pinned version. The official Next.js security updates recommend a patched 16.4.x release.
- `vitest@4.1.11` and `@vitest/mocker`: moderate advisories. Vitest released 4.1.12 with the manual/redirect mock hardening backport.
- `sharp <0.35.5`: high vulnerability, patched in 0.35.5. Newer Next 16.4.x supports patched Sharp.
- `zod <4.6.6`: high vulnerability; npm reports ordinary `npm audit fix` available. Do NOT force a major version override without examining which package uses Zod.
- `npm audit --omit=dev` showed the same five reports in the supplied log. Don't assume a vulnerability is development-only based solely on package name; inspect actual resolved dependency tree.
- `npm install-scripts ls` showed a blocked `unrs-resolver@1.12.2` postinstall. **Do not blindly approve**; install may work despite the warning.
- Local focused tests: 28/29 passed, one test failed *solely* because `expect(s).not.toContain("Gemini")` matched a harmless source-code COMMENT in `app/api/auth/[...all]/route.ts`; it was not importing or invoking Gemini.

## Changes committed

1. `tests/v1R4b6c2LocalGoogleAuth.test.ts`: checks for Gemini-related executable imports instead of blanket matching text in harmless comments. No runtime logic changed.
2. `package.json` explicitly pins:
   - `next: 16.4.3` (security-patched)
   - `eslint-config-next: 16.4.3` (same version as Next)
   - `vitest: 4.1.12` (security-patched; preserves major 4).
3. No API-key routes or Google provider calls are enabled by these changes.

**IMPORTANT:** The GitHub connector cannot run `npm install` in the user's Windows repo or safely generate an npm integrity-locked transitive dependency graph. `package-lock.json` remains **temporarily out of sync** in this branch, until the owner regenerates it locally and commits it. No claims are made about passing tests/build or a zero-vulnerability audit until the owner runs them. Never hand-edit guessed lockfile integrity hashes.

## Safe Windows steps

Start from the user's existing R4B6C2 local branch, where `npm install` may already have modified `package-lock.json` without committing it. Do **not** discard that work with `git reset --hard`.

```powershell
git status --short
git fetch origin
git switch --track origin/feature/v1-r4b6c2-security-updates
git branch --show-current

# Regenerate the lockfile for patched pinned top-level versions.
npm install
npm audit
npm ls next eslint-config-next vitest sharp zod
```

If Git refuses the branch switch due to local `package-lock.json` changes: back up the local package-lock (outside tracked files) or `git stash push package-lock.json` (no secrets), then switch branches; `npm install` will regenerate lockfile. Use `git stash list` to see what was stashed. Do not `git stash pop` an old lockfile over the new security update. If an existing local branch has this name, `git switch feature/v1-r4b6c2-security-updates` instead.

If `npm audit` still reports `sharp` or `zod`, run **only** the non-force option:

```powershell
npm audit fix
npm audit
npm ls next eslint-config-next vitest sharp zod
```

`npm audit fix` may update multiple transitive packages within declared compatibility ranges; review its output. If it cannot fix Zod/Sharp, **stop** and report the exact remaining advisory and `npm ls` tree rather than using `--force` or hand-written overrides.

Then run, with local Google login still disabled (set `DOT_GOOGLE_AUTH_ENABLED=false` in ignored `.env.local`):

```powershell
npx vitest run tests/v1R4b6c2LocalGoogleAuth.test.ts tests/v1R4b6c1GoogleAuthReadiness.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
git status --short
```

**Focused expectation:** 29/29. **Full previous baseline:** 224 files/3,706 passed, 2 skipped before the 15 new R4B6C2 tests; projected full **225 files/3,721 passed, 2 skipped**, subject to real verification. Security dependency upgrades can introduce regressions; the test/build outputs are authoritative.

If audit, tests, TypeScript and production build pass, commit only the tracked safe changes (principally package-lock):

```powershell
git add package-lock.json
git commit -m "build(r4b6c2): lock audited patched dependencies"
git push
```

If `npm audit fix` modified package.json unexpectedly, inspect `git diff -- package.json` before staging it. Never stage `.env.local`, tokens, Google secrets or database connection strings.

## Other install-script warning

`unrs-resolver@1.12.2` postinstall was blocked. Until a real build or runtime failure proves it necessary, leave it blocked. Its script is not the reported critical audit finding. Do not blanket-approve third-party postinstalls.

## Release blockers

No Google auth migration or live sign-in yet; no `/api/byok/*` routes; no Gemini key intake; no public deployment. Upstash scratch must remain separate from real user credentials and the Neon authentication database. All auth functionality is local-only and disabled until explicitly configured. After the patch and tests are green, validate Neon schema migration, callback/logout, and authenticated sessions on localhost.

Security reference points:
- https://nextjs.org/blog/nextjs-security-update-october-14-2026
- https://github.com/vitest-dev/vitest/releases/tag/v4.1.12
- https://github.com/advisories/GHSA-wq5f-xc86-pv6w
- https://github.com/advisories/GHSA-mrhx-c7xc-m3w5
