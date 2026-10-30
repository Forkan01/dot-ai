# DOT AI — R4B-6C1: Google OAuth Setup and Keyless Readiness Contract

**Branch:** `feature/v1-r4b6c1-google-auth-preflight`  
**Base:** `feature/v1-r4b6b-authenticated-byok-composition`

**Status:** preparatory code committed; new tests NOT YET run on Windows. **This branch does NOT install Google sign-in, Better Auth, /api/auth routes, a database connection, OAuth callbacks, public BYOK endpoints, or a website deployment.**

## Verified baseline

The user ran `git pull --ff-only`, `npm run lint` and `npx vitest run tests/v1R4b6bPrivateHostComposition.test.ts` after the ESLint cleanup:
- 0 ESLint errors and 0 warnings; focused 12/12 passed; Git clean.
- Earlier R4B6B full regression: 223 test files, 3,692 passed + 2 skipped; production Next.js build and TypeScript passed.
- HTTP smoke test: `/` returned 200 and `/ac-preview` returned 404.
- R4B5 genuine scratch Redis integration: 6/6, using synthetic credentials. No real Gemini request.

## Why split R4B-6C?

DOT now has a secure **BYOK session layer** but no real application user identity. Better Auth has an official Next.js 16 integration and Google OAuth provider support:

- https://www.better-auth.com/docs/integrations/next
- https://www.better-auth.com/docs/authentication/google
- https://www.better-auth.com/docs/concepts/database
- https://www.better-auth.com/docs/installation
- Google OAuth web-server requirements: https://developers.google.com/identity/protocols/oauth2/web-server

For DOT, use **separate primary PostgreSQL** for users, OAuth account links and revocable login sessions. The existing Upstash scratch Redis is for temporary BYOK testing only; a production Redis store will later be provisioned separately for encrypted provider credentials and rate limits. Better Auth permits other storage modes, but a relational source of truth is the chosen first-release architecture because Google account creation and session revocation need durable records.

R4B-6C1 adds `lib/dotGoogleAuthReadiness.ts`, a dependency-free, injectable validator for the **configuration**. It checks a trusted origin and exact derived Google callback URL, a well-shaped Google OAuth client ID, the presence/length of private secrets, an appropriate PostgreSQL connection URL, and explicit opt-in. Returns only non-sensitive issue codes and the callback URL. It never calls Redis or Google, does not read env implicitly, and never claims a login is actually active. This is NOT cryptographic entropy verification or a production security assessment.

`tests/v1R4b6c1GoogleAuthReadiness.test.ts`: **14 offline tests**, no extra dependencies. Normal test run includes these, while opt-in Redis network tests remain excluded.

## Owner-side setup — DON'T share credentials

### 1. Google OAuth client

Use a Google Cloud project suitable for DOT's website. You may use the same billing/account organization as the separate DOT AI Development Gemini project, but **create a separate OAuth 2.0 Web application client**. A Gemini API key is NOT a Google login secret.

In Google Cloud Console > Google Auth Platform / Clients (wording may vary):

1. Configure OAuth consent branding and the audience/test-user rules. For an early private trial use Testing and authorize only intended test accounts. Google may require app details and consent configuration; choose the smallest permissions.
2. Create **OAuth Client ID > Web application**, named e.g. `DOT Local Login`.
3. **Authorized JavaScript origin:** `http://localhost:3000`.
4. **Authorized redirect URI (exact):** `http://localhost:3000/api/auth/callback/google`.
5. Keep Client ID and Client Secret private in **local** `.env.local` or approved server secrets. Do not paste, screenshot, commit or send them to ChatGPT. Do not provide production redirect origin until a private hostname is chosen.

### 2. Dedicated SQL identity database

Choose a reputable hosted PostgreSQL provider with the appropriate data region (e.g. Frankfurt if available), or for localhost a local PostgreSQL test database. Do **not** reuse Upstash scratch Redis as a replacement for SQL user/account records. Store the Postgres connection string only in `.env.local` / deployment secret manager and configure TLS for cloud connections. Validate backup access, migration policy, cost, region and retention. Database passwords must never be sent here.

### 3. Secret and host configuration

Local server-only variable names for upcoming Better Auth integration (DO NOT create a live API route yet):

```dotenv
DOT_GOOGLE_AUTH_ENABLED=false
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=<random-at-least-32-char-secret>
GOOGLE_CLIENT_ID=<your-oauth-web-client-id>
GOOGLE_CLIENT_SECRET=<your-oauth-web-client-secret>
DATABASE_URL=<dedicated-postgresql-connection>
```

**Do not copy placeholders as values.** `BETTER_AUTH_SECRET` must be independently generated with high entropy, not a password or reused AES/BYOK secret. Never prefix any secret with `NEXT_PUBLIC_`. Use `DOT_GOOGLE_AUTH_ENABLED=false` until the auth library, DB migrations and endpoint protection are tested.

Google's redirect URI must exactly match the callback URL. `http://127.0.0.1:3000` and `http://localhost:3000` are **not interchangeable OAuth origins**. Use `localhost` for OAuth local testing and loopback-only Next binding for local server security.

### 4. No premature installation

The next substep, R4B-6C2, will add a pinned Better Auth dependency, the PostgreSQL adapter/dependency, `/api/auth/[...all]` catch-all, login/logout UI and user-session inspection. Commit lockfile changes together with code. **Do not install libraries or run schema migrations on the scratch Upstash database**. Run migrations only on the designated SQL auth database.

R4B-6C2 must:
- Verify Google ID token/authorization callback and signed server session via maintained library, not browser headers or unsigned JWT.
- Enforce login when accessing protected API handlers and reset/revoke on sign-out.
- Authenticate a **stable non-PII user ID** into the R4B3 account owner HMAC key, and verify account switches/cookie theft resistance.
- Verify that no auth routes enable BYOK or Gemini requests on their own.
- Preserve offline Explore without signing in; the Connect Gemini UI may be reserved for signed-in users.
- Check token and session storage/logging/Google scope minimization, origin/cookie/CSP and fail-closed DB outage behavior.
- Keep the private beta deployment and BYOK route activation explicitly blocked pending a separate release gate.

## Local verification — R4B-6C1

```powershell
git fetch origin
git switch --track origin/feature/v1-r4b6c1-google-auth-preflight
git status
npx vitest run tests/v1R4b6c1GoogleAuthReadiness.test.ts tests/v1R4b6bPrivateHostComposition.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
git status
```

**Projected focused:** 26 tests. **Projected full:** 224 test files, 3,706 passing + 2 skipped. These are **not yet verified** by Windows.

## Release gates

- `DOT_GOOGLE_OAUTH_LIVE=false`, `BYOK_HTTP_ROUTES_INSTALLED=false` and `BYOK_PRIVATE_HOST_COMPOSITION_LIVE=false`.
- No production login, authentication cookies or user records are configured.
- No live API-key intake, no Gemini dispatch, no unprotected public website deployment.
- The R4B6C1 preflight is a secure *configuration checkpoint*, **not** working Google sign-in.

**Important:** Never share any values from the Google Cloud OAuth client secret field, a `DATABASE_URL`, or a `BETTER_AUTH_SECRET` in chat or terminal logs.
