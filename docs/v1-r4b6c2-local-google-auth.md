# DOT AI — R4B6C2 Local Google Sign-In (Better Auth + Neon PostgreSQL)

**Branch:** `feature/v1-r4b6c2-google-signin-local`  
**Base:** `feature/v1-r4b6c1-google-auth-preflight`  
**Status:** source committed but **not yet locally build/type/test verified**. This branch adds actual Better Auth handler and minimal sign-in UI, but it is *disabled by default* and *unavailable in production*. It does NOT enable BYOK, Gemini, or public access.

## Verified starting point

User's most recent Windows verification: `.env.local` ignored by Git; R4B6C1 14/14 focused tests, ESLint clean, Next.js production build and `tsc --noEmit` passed. The `git switch --track` failure was because the local R4B6C1 branch already exists, **not** a code failure. Verify the branch with `git branch --show-current`; their message did not include this command. Full R4B6C1 regression not supplied; last previously verified full regression is R4B6B 3,692 passed, 2 skipped across 223 files.

User already configured Google OAuth Web Application with `http://localhost:3000` and `http://localhost:3000/api/auth/callback/google`, External Testing audience, test user; created a dedicated Neon PostgreSQL project in AWS Frankfurt. Their Upstash `dot-byok-scratch` was successfully integration-tested with 6/6 **synthetic** live Redis tests and will NOT be used as the authentication database.

## Architecture of this branch

- `lib/auth.ts`: actual Better Auth server configuration using `pg.Pool` against **Neon PostgreSQL**, Google OAuth only, no email/password, explicit baseURL/secret, 12-hour DB-backed sessions, no cookie cache enabled.
- `lib/dotLocalGoogleAuthGate.ts`: server-side preflight requiring `NODE_ENV=development`, `DOT_GOOGLE_AUTH_ENABLED=true`, correct OAuth credentials, separate valid SQL URL, and a valid host/secret. Production always denies even if flag is set.
- `app/api/auth/[...all]/route.ts`: locally gated Next.js 16 GET/POST auth routes. When disabled, responds **503 and no-store**; only lazily imports Better Auth after successful readiness check. Does NOT import BYOK credentials or Upstash adapters.
- `app/sign-in/page.tsx` and `components/DotGoogleSignInPanel.tsx`: localhost-only, opt-in sign-in screen at `/sign-in`. Shows authenticated session, Sign out, and Continue Exploring. No homepage changes. Offline Explore remains accessible to everyone.
- `tests/v1R4b6c2LocalGoogleAuth.test.ts`: 15 **offline** safety/configuration/source contract checks, no Google, Neon or Redis calls.
- `package.json`: **exact** versions of `better-auth@1.7.14`, `pg@8.23.1`, and `@types/pg@8.23.1`.

**Important dependency state:** GitHub write tooling cannot run `npm install` or securely regenerate the transitive npm dependency tree. **The existing `package-lock.json` is temporarily out of sync with `package.json` in this branch.** Do not call `npm ci` until the user updates and commits `package-lock.json` using real npm. Do not manually guess transitive integrity hashes. This is an explicit outstanding build and CI blocker.

## Install / verification on Windows (no live login yet)

Stop any Next.js process first. On Windows PowerShell:

```powershell
git fetch origin
git switch --track origin/feature/v1-r4b6c2-google-signin-local
git branch --show-current
git status

# Regenerate lockfile AND install all declared pinned dependencies.
npm install

# Keep real Google login disabled while verifying the build.
# If your .env.local already contains auth values, ensure this setting:
# DOT_GOOGLE_AUTH_ENABLED=false
npx vitest run tests/v1R4b6c2LocalGoogleAuth.test.ts tests/v1R4b6c1GoogleAuthReadiness.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
git status
```

**Expected focused:** 29 tests. **Projected full after installation:** 225 test files, 3,721 passed plus 2 skipped. Projection only; not verified on Windows. The opt-in live Redis suite remains excluded from normal tests.

After all checks pass, commit and push **only** the generated lockfile (and any intended tracked dependency changes); `.env.local` must remain ignored:

```powershell
git add package-lock.json
git commit -m "build(r4b6c2): lock Better Auth and Neon PostgreSQL dependencies"
git push
```

Do NOT add .env.local, .env, secret keys, database URLs or screenshots.

## Opt-in local Google Sign-In (after dependencies pass)

Only after the above tests/build are green, confirm the following **server-only** variables exist in the local ignored `.env.local`:

```dotenv
DOT_GOOGLE_AUTH_ENABLED=true
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=<independently-generated-random-secret-at-least-32-characters>
GOOGLE_CLIENT_ID=<local-web-client-id-from-Google-Cloud>
GOOGLE_CLIENT_SECRET=<local-web-client-secret>
DATABASE_URL=<Neon-dev-postgresql-direct-connection-string>
```

Do not paste these values into chat, logs or GitHub. Use the **non-pooled** Neon `DATABASE_URL` for initial schema migrations. The project does not call the Google/Gemini/Redis network when the auth flag is off.

Generate a random Better Auth secret locally (PowerShell example; do not print/share its value with others):

```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
[Convert]::ToBase64String($bytes)
```

Paste it privately into `.env.local`. This secret must be separate from the BYOK encryption / HMAC keys.

**Important: Database schema is not created automatically.** The Better Auth CLI can migrate the configured SQL adapter; this writes real tables to your dedicated **development** Neon database. Review permissions and backup settings before confirming any migration. Better Auth CLI docs:
https://www.better-auth.com/docs/concepts/cli

Example explicit local migration after developer review, avoiding automatic `--yes`:

```powershell
# Run Node with --env-file directly (not through NODE_OPTIONS; that is prohibited).
# The child npx process inherits secrets without printing them. Windows PowerShell:
Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
node --env-file=.env.local -e "const {spawnSync}=require('node:child_process');const r=spawnSync('cmd.exe',['/d','/s','/c','npx auth@1.7.14 migrate --config ./lib/auth.ts'],{stdio:'inherit'});process.exit(r.status ?? 1)"
# Review the proposed tables before confirming; do not add --yes.
```

If the CLI fails to read configuration or cannot apply a migration, **do not repeatedly retry blindly**. Report only redacted error text. A completed migration is a prerequisite for successful real Google login. The official Better Auth docs show PostgreSQL `pg.Pool` support and the `auth migrate` CLI.

Launch only on loopback:

```powershell
npm run dev -- --hostname 127.0.0.1
```

In your browser use **http://localhost:3000/sign-in**, NOT `http://127.0.0.1:3000/sign-in`. Google's allowed origins and callback were configured with `localhost`. Sign in with an account explicitly authorized in your Google Auth Platform test audience; Google consent + server session should lead to `/explore`. Sign out through `/sign-in`. Check an incognito/private browser window stays signed out. Avoid copying cookies/session tokens.

**Do not assume success until manually observed and verified.** This local-only route must remain disabled in production even if Google credentials are present.

## Outstanding release gates

1. Complete dependency lockfile, Windows full test/build and local OAuth smoke test.
2. Verify Better Auth PostgreSQL migrations, session revocation/logout, cookie attributes, account switching, CSRF, abnormal/failed callbacks, DB outage and multiple devices.
3. Wire `verifyHostSession` to actual `auth.api.getSession` with server-side DB validation and a stable opaque subject, then connect to R4B6B BYOK composition only after security tests.
4. Verify trusted hosting network identity; production browser-provided forwarding headers are not trusted for rate limiting.
5. Provision a new production Redis database separate from scratch, three independent secrets, and protected hosting.
6. No `/api/byok/*` routes, no Gemini key intake, no public deployment until explicitly approved.

**This is a first local-auth integration, not public-ready authentication.**
