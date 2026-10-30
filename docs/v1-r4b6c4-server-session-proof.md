# DOT AI — R4B-6C4 Server-Verified Session Identity (BYOK Prerequisite)

## Status

**Source committed, local Windows verification not yet run.**  
Parent: `feature/v1-r4b6c3-account-menu` at commit `60f0564`.

The user successfully tested real Google OAuth login, the account menu, profile and sign-out on localhost, and then verified **TypeScript**, **ESLint**, 13 focused account tests, and **Next.js production build** after the final React children typing fix.

Earlier full R4B6C3 regression: **226 test files, 3,734 passing tests, 2 skipped**, npm audit **zero vulnerabilities** (before final 1-line typing fix).

## Why this milestone exists

Signing in with Google and showing an account menu is not enough to safely hold user-supplied Gemini API credentials. The BYOK contracts require an unguessable, opaque, server-authenticated principal which is verified again on every sensitive operation; browser-provided headers, email, cookies without DB validation, decoded JWTs and React session state are NOT sufficient.

The existing `makeByokTrustedAuthorize` takes a `ByokVerifiedHostSession` proof, requiring `authenticated:true`, HTTPS issuer, audience `dot-byok`, sane issued/expiry times and an opaque principal ID. This milestone adds a Better Auth implementation of that proof boundary, **not** an operational BYOK service.

## Changes

1. `lib/dotBetterAuthSessionProof.ts`: pure, dependency-injected verifier factory that awaits the **trusted server-side** Better Auth session resolver for every request; verifies `user.id`, `session.userId`, `session.id`, UTC `createdAt` and `expiresAt`, maximum 24h DB session age, denies expired/revoked, malformed or outage cases. Derives `principal_<64 hex>` from the opaque Better Auth database `user.id` using a **server-only 32-byte HMAC key** with domain separation `dot/byok/principal/v1`; no name/email/session ID/cookie returned in the proof. The fresh internal proof expires at the earlier of its DB session expiry or 60 seconds.
2. `lib/dotBetterAuthSessionRuntime.ts`: gated localhost-only adapter. When local auth is disabled or the app is running in production, it returns `null` without importing the auth provider. When enabled it lazily imports the existing `lib/auth.ts` and calls the **official Better Auth** `auth.api.getSession({headers,query:{disableCookieCache:true}})`, forcing a DB-backed recheck for revoked sessions. It accepts a secret key from a future server-only BYOK configuration; it **never** reads the key from the browser.
3. `tests/v1R4b6c4SessionProof.test.ts`: **17 offline tests** for claims, failure/expiry behavior, mock revocation, HMAC isolation, fail-closed runtime, and no activation of browser BYOK routes.

## Trust model and limitations

- A client cookie on its own is **not** an authenticated user. A session proof is only trustworthy if `getSession` resolves the request against the authoritative SQL session store. The dependency-injected unit tests are **synthetic** and do NOT demonstrate live Neon revocation.
- `https://dot-auth.internal.invalid` is an **internal logical issuer label**, not a Google issuer and not a reachable auth server. The HTTPS-origin syntax satisfies the pre-existing proof contract; actual production issuer and host must be reviewed later.
- `auth.api.getSession({query:{disableCookieCache:true}})` is documented by Better Auth for sensitive endpoints requiring immediate revocation. Normal DOT `useSession()` UI is unchanged and can still be used for display, but never BYOK authorization.
- Better Auth `lib/auth.ts` uses a SQL `pg.Pool`, and does not enable a cookie session cache. That must remain true on any sensitive BYOK path.
- 32-byte principal HMAC secret must be server-only and independently protected. The current interface permits passing the existing server-owned BYOK binding secret with **domain separation**; consider a dedicated separate key and migration strategy before production.
- Validation requires a current SQL session created within 24h and a proof max lifetime of 60s. If a refreshed Better Auth session spans more than 24h, fail closed and require reauthentication rather than weakening the existing BYOK proof contract.
- No new Google OAuth scopes, no database migrations, no Redis access, no Gemini requests, no public deployment, no raw credentials in repository.

## Windows 11 verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/v1-r4b6c4-session-proof
git branch --show-current

npx vitest run tests/v1R4b6c4SessionProof.test.ts tests/v1R4b6c3AccountMenu.test.ts tests/v1R4b6bPrivateHostComposition.test.ts tests/v1R4b4SharedAbuseAndAuth.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit
git status --short
```

**New suite projected:** 17 passing.  
**Full suite projected:** **227 test files, 3,751 passing and 2 skipped**, assuming no regressions. These are predictions and must not be presented as actual verification.

No new npm install, environment secrets or external service calls required. Stop the Next.js dev server during production build; running builds while the dev server uses `.next` can create confusing conflicts.

The existing real Google login and logout should remain functional without UI changes. `/profile` and `/sign-in` are unchanged.

## Security gates before enabling BYOK

- Real Neon sign-out revocation check from the **server** (and independent session/other account switching); browser UI alone isn't sufficient.
- Explicit trusted host origin and trusted network attribution (never `X-Forwarded-For` from browser).
- Three independent validated 32-byte BYOK AES-GCM, owner-HMAC and abuse-fingerprint secrets.
- A fresh non-scratch Upstash production store and controlled rollouts.
- Review production auth enablement separately; the current localhost-only gate remains OFF in production.
- Only after all are confirmed, consider adding `/api/byok/*` and Gemini key intake with explicit permission.

**This module is only a private, offline-tested prerequisite; no backend credential endpoint is active.**

Better Auth API references:
- https://better-auth.com/docs/basic-usage
- https://better-auth.com/docs/concepts/session-management
