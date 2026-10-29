# DOT AI V1-R4B6A — Private Host Readiness / Internal Route Isolation

**Branch:** `feature/v1-r4b6a-private-host-readiness`  
**Starting point:** `feature/v1-r4b5-redis-integration-harness`  
**Current status:** code and offline tests committed; **Windows full verification pending**. No website publication, no Vercel project configured, no production auth provider, no live BYOK credential form.

## Verified previous milestone — 2026-10-29

The owner configured a disposable Upstash Redis REST database and reported the genuine `npm run test:byok:redis` result:
- **6/6 real integration tests passed**, including synthetic encrypted write/read/revoke; 15-minute idle TTL; one atomic lease winner under eight contenders; ten generation maximum; hard 30-minute deadline; atomic network/account/global limiter under concurrency.
- Environment variables for REST URL, token and explicit test opt-in were cleared after the run.
- Prior normal offline regression passed: **221/221 files; 3,668 passed, 2 skipped**; lint/build/typecheck clean.
- This is real **Redis integration**, not real user auth, key acceptance, or Gemini generation. The scratch database must never become production through renaming alone; use a freshly provisioned production database and independent credentials/keys.

## New changes

- `lib/v1PrivateHostRoutePolicy.ts`: explicitly enumerates the 12 developer-only preview routes and exports `denyDotPreviewInProduction(path,environment)`; checks encoded and trailing path variants, permits local development and student routes.
- Root `proxy.ts`: Next.js 16 proxy checks the policy before serving routes. When `NODE_ENV=production`, developer preview URLs return 404 `no-store`, not public HTML. It does **not** authenticate website visitors or enable BYOK endpoints.
- `tests/v1R4b6aPrivateHostRoutes.test.ts`: **12 offline checks** covering all internal previews, encoded bypasses, unrelated pages, local dev, and no credential exposure.

## Two separate authentication layers

**Layer A — Vercel deployment-level private beta protection.**

For initial, invitation-only development, enable Vercel Authentication / Deployment Protection **All Deployments**, covering preview AND production, and verify an incognito visitor without access is denied. Official Vercel 2026-09-09 release notes clarify production-domain protection via Vercel Authentication is now free on all plans, although some older Vercel docs still describe the previous paid tier:
https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan

This is a **future deployment setting**; the current code cannot turn it on itself, and no deployment is authorized yet. Vercel authentication is mainly for authorized team/deployment viewers, **not a ready-made application account system for all students**.

**Layer B — DOT app-specific user authentication for BYOK.**

Future registered users must sign in via a real identity provider and pass server-side authorization **on each sensitive API operation**. Existing `byokTrustedAuth.ts` expects an injected cryptographically verified proof and R4B3 owner-key binding prevents a logged-in account from using another account's stolen BYOK cookie. **The real identity provider is still unconfigured.** Neither a Vercel viewer cookie nor an `X-User` header should be trusted as the DOT principal without an official verification mechanism.

Next.js official security guidance recommends secure authorization in server-side data access / route handlers; `proxy.ts` alone is optimistic routing control and cannot replace it:
https://nextjs.org/docs/app/guides/authentication

A possible implementation is Auth.js or another established account authentication library, but provider selection, configuration, sign-in/session/logout tests, trusted network metadata, secret rotation, and accounts/consent policy need review before activation.

## Route visibility

| Route | Local development | Production (R4B6A behavior) |
| --- | --- | --- |
| `/` / `/explore` / `/infographic` / `/studio` | available | available **if host allows access** |
| 12 named developer preview pages | available | 404 via proxy |
| `/api/ai/explore`, `/api/ai/plan`, `/api/ai/infographic` | existing development-only guards | remain disabled-by-default (403) |
| `/api/byok/connect`, `/api/byok/status`, `/api/byok/disconnect` | no live route | no live route |

**Security caveat:** Production static HTML may still be produced during build even though proxy prevents delivery. Do not include secrets, sensitive user data or API credentials anywhere in static pages/JS/assets or source-controlled demo fixtures. Before deploying, scan static assets and test direct `/_next` asset paths, route rewriting, alternate URLs and all exposed aliases. Use Vercel All Deployments protection as the primary website-level gate.

## Verify R4B6A locally (Windows)

Stop Next dev processes before build. The new branch contains **no network integration invocation**.

```powershell
git fetch origin
git switch --track origin/feature/v1-r4b6a-private-host-readiness
git status
npx vitest run tests/v1R4b6aPrivateHostRoutes.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
git status
```

**Expected:** 12/12 focused tests. If no regression, full normal suite approximately **222 files, 3,680 passing, 2 skipped**, but results are **unverified** until Windows run. The live scratch Redis integration tests are excluded from normal `npx vitest run`.

Optional local **production HTTP** smoke after build:

```powershell
npm run start -- --hostname 127.0.0.1
```

From a second PowerShell terminal:

```powershell
(Invoke-WebRequest http://127.0.0.1:3000/ -UseBasicParsing).StatusCode
try {
  Invoke-WebRequest http://127.0.0.1:3000/ac-preview -UseBasicParsing -ErrorAction Stop
} catch {
  [int]$_.Exception.Response.StatusCode
}
```

Expected: `/` => **200**, `/ac-preview` => **404**. Do not bind Next to the LAN, test URLs only on loopback. Stop the server after verification.

## Release blockers after R4B6A

1. Configure and independently verify **real application login** with server-side signatures, subject, audience, expiry, logout, revocation and session renewal.
2. Attach the R4B4 atomic rate limiter to trusted host network attribution; test denial with no trusted metadata.
3. Configure three separate protected server secrets (encryption, owner-binding HMAC, rate-limit fingerprint HMAC), and a fresh production Redis database, using approved hosting secrets.
4. Validate real client IP metadata and multiple instances / trusted reverse proxy behavior without trusting browser-provided headers.
5. Test BYOK HTTP contract with real authenticated sessions on private hosting, first using synthetic keys, before creating Next `/api/byok/*` routes that can collect keys.
6. Implement fixed allowlisted Gemini adapter and AM-A human-reviewed proposal pipeline. No automatic paid fallback.
7. Review access-denial across all preview routes and static assets, mobile UI, CSP, logs, backup retention, secret rotation and cookie semantics.
8. User explicitly authorizes deployment before any publish action. **A private GitHub repository is not proof of a private website.**

**R4B6A is a security-hardening step, not completion of R4B6 application authentication.**
