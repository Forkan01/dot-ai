# DOT AI — R4B-6C5 Local Database Session Status Probe

**Branch:** `feature/v1-r4b6c5-local-session-probe`  
**Base:** `feature/v1-r4b6c4-session-proof`  
**Status:** source committed; local tests/build and browser verification **not yet performed**.

## Rationale

R4B6C4 (user-verified 2026-10-30) passed 227/227 test files, 3,751/3,751 tests (2 skipped), lint/type/build, and npm audit with zero findings. But its 17 new tests relied on synthetic database session resolver responses. DOT needs a low-risk check of **real** Better Auth session validation against the existing Neon development PostgreSQL store without enabling public BYOK APIs or disclosing cookie/token contents.

The user previously confirmed Google login, account menu, profile and sign-out working on localhost.

## Changes

- `lib/dotLocalSessionProbeContract.ts`: fail-closed, no-cache JSON status contract: `GET http://localhost:3000/api/auth/session-check` may return only `{"authenticated":true}` or `{"authenticated":false}`. Denies invalid host, URL, query, method, disabled state. Response never exposes raw session ID, token, email, user ID, hash, expiry or error details.
- `app/api/auth/session-check/route.ts`: Next.js 16 node runtime, dynamic GET route. Gate invokes `dotLocalGoogleAuthStatus().ready` (only localhost development with local flag, Google OAuth, Better Auth secret and Neon). The adapter calls existing `verifyDotLocalBetterAuthSession(request, randomBytes(32))` which uses **Better Auth server-side** `auth.api.getSession({headers, query:{disableCookieCache:true}})` and the R4B6C4 session proof contract. The per-invocation 32-byte secret is intentionally ephemeral because this is **only an observation**; never use it for owner-bound BYOK records. It is not sent to the client.
- `tests/v1R4b6c5LocalSessionProbe.test.ts`: 14 offline tests for gate, target, methods, credentials non-disclosure, cache-control, failures, logout simulation and zero BYOK endpoints.

**No new npm dependencies, env vars, Neon migrations, public hosting access, Redis writes, Gemini calls, API keys or personal data stores.** Only existing local Google OAuth app and Neon dev DB used. The `/api/byok/*` routes remain absent. Production deployment must return 404 on the session-check route even if credentials exist.

## Windows PowerShell verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/v1-r4b6c5-local-session-probe
git branch --show-current
npx vitest run tests/v1R4b6c5LocalSessionProbe.test.ts tests/v1R4b6c4SessionProof.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit
git status --short
```

Expected new suite 14 passing, focused 31 passing. If no regressions, projected full suite **228 files, 3,765 passed, 2 skipped**. These numbers remain **unverified** until the user runs checks.

## Manual real Neon/browser validation

1. Stop any running dev server; verify ignored `.env.local` has `DOT_GOOGLE_AUTH_ENABLED=true`, `BETTER_AUTH_URL=http://localhost:3000`, Better Auth secret, complete Google OAuth credentials, and **direct** Neon development `DATABASE_URL`. Never paste credentials or cookies into chat/GitHub/log attachments.
2. Run `npm run dev -- --hostname localhost --port 3000`.
3. Sign in with the authorized Google test account at `http://localhost:3000/sign-in`. Visit `http://localhost:3000/api/auth/session-check` in the **same browser profile**, expect `{"authenticated":true}`. If false, stop and report only the boolean result (not cookies). This validates the real R4B6C4 proof pathway against Better Auth and Neon under current credentials.
4. Open the DOT profile menu and select Sign out.
5. In the same browser profile, revisit/refresh `http://localhost:3000/api/auth/session-check` and expect `{"authenticated":false}`; optionally confirm an incognito browser always sees `false`.
6. For a separate database evidence check, one can inspect the `session` table in Neon's authenticated SQL dashboard without copying any session tokens. Do not include token-bearing rows in screenshots.

**Critical limitation:** After logout, browsers normally delete their own session cookie. Therefore the pre/post status check proves active/inactive browser sessions **but does not by itself prove that a previously captured copy of the old cookie is rejected server-side**. The next security gate must verify stale-cookie replay/revocation with a controlled, secret-safe harness or authoritative DB inspection before a public BYOK launch. Do not share copied cookies or OAuth callback authorization codes. The offline unit tests' synthetic revocation check is not equivalent to live replay verification.

## Before enabling Gemini BYOK

- Real stale-cookie replay/revocation check, no cookie caching, error/outage tests.
- Full three-secret separation, trusted HTTPS origin and trusted network attribution.
- Fresh **non-scratch** Upstash production DB and host protection.
- Deployment-level access controls and explicit operator consent.
- Keep offline Explore available without a login.
