# DOT AI — V1-R4B6B Authenticated BYOK Backend Composition

**Branch:** `feature/v1-r4b6b-authenticated-byok-composition`  
**Base:** `feature/v1-r4b6a-private-host-readiness`  
**Implementation:** dependency composition + 12 synthetic offline tests. **Windows validation pending.** No real login provider, public BYOK route, Redis secret, Gemini request, or website deployment has been configured.

## Verified starting state

User-provided Windows log for R4B6A: **12/12 focused**, **3,680 passed + 2 skipped across 222 files**, lint/typecheck/build passed, `ƒ Proxy (Middleware)` shown in Next.js production build, Git working tree clean. This confirms code compilation and unit tests, **not yet HTTP behavior of the production preview-blocking proxy**.

Prior R4B5 live scratch Upstash integration: 6/6 passed with synthetic keys; user cleared shell REST token afterward.

## Why this checkpoint?

Separate R4B4 and R4B3 tests prove security pieces independently, but creating the live backend requires correct **composition**: production-bound HTTPS host, verified identity, per-account owner HMAC, independent server secrets, a durable encrypted session store, and a globally atomic rate limiter must ALL be wired together. R4B6B supplies that explicit server-side contract and executes the full synthetic lifecycle without authenticating a real person or accepting real provider keys.

### `lib/byokPrivateHostComposition.ts`

`composeByokPrivateHost(config)` requires:
- `trustedOrigin`: operator-defined **HTTPS** site origin; cannot be selected by a browser request.
- `expectedIssuer`: operator-defined **HTTPS** login issuer.
- `verifyHostSession(request)`: a callback **which must already verify a real signed and revocable login session** via an established auth library/provider; no unsigned JWT, `X-User`, email/body subject, or unverified social login ID.
- `resolveTrustedNetwork(request)`: must use hosting-platform-controlled verified client network identity, not arbitrary `X-Forwarded-For`.
- Three separate 32-byte server secrets: AES-GCM encryption key, account-binding HMAC key, and rate-limit network/account fingerprint HMAC key; reusing any pair fails before constructing the adapter.
- `store`: R4B1-compatible durable encrypted session store (or an offline test double).
- Scratch/prod Upstash Redis URL and REST token, on the server only; restricted to trusted Upstash HTTPS hostname.
- Optional `clock` and fake `redisRequest` for deterministic tests, never from browser input.

The returned `ByokHttpDependencies` can be injected into the existing R4B2 Connect/Status/Disconnect handler contracts **only once a trusted runtime and real identity service are configured**.

No Next `/api/byok/` routes are created and `BYOK_PRIVATE_HOST_COMPOSITION_LIVE=false`. This file is an *integration primitive*, **not** a completed website login implementation.

### `tests/v1R4b6bPrivateHostComposition.test.ts`

12 offline tests (mocked Redis transport and synthetic credentials) cover:
- no initialization calls at construction, and no live routes;
- absence of real identity/net adapters denied;
- invalid HTTPS host/issuer and arbitrary Redis URL rejected;
- independent keys required;
- missing/expired app login blocked before Redis;
- missing/untrusted network identity blocked;
- shared Redis quota denied;
- synthetic connect/status/disconnect with encrypted session, no key exposure;
- copied BYOK cookies cannot read/revoke another logged-in account;
- all three handlers reject unauthenticated use.

**Existing R4B2 tests remain intact.** Expected total if tests pass: **223 files, 3,692 passing + 2 skipped**. These totals are projections; check real Windows output.

## Critical limitations and remaining release gates

1. **No actual auth provider yet:** `verifyHostSession` is a trusted callback contract; test doubles are not sufficient. For production, implement and configure an established authentication library and OAuth/OIDC provider (recommended: Google login through an appropriate maintained Next.js auth solution). The provider should issue a server-verifiable session and stable non-PII account identity. Include login/logout, server-side authorization checks, CSRF, session fixation/replay/revocation, deployment-specific cookie behavior and multi-account tests.
2. **Provider choice and credentials:** OAuth client ID/secret, approved callback origins and server session secret must be configured by the owner in provider and host dashboards. Never commit them, expose them as `NEXT_PUBLIC_*`, or paste into chat.
3. **Network trust:** `resolveTrustedNetwork` remains unwired. Confirm the actual host's trusted client connection metadata and proxy trust chain before letting the limiter run.
4. **Separate private beta gate:** Vercel Deployment Protection **All Deployments** should restrict visitors while beta is private; it does not identify DOT end-users to BYOK APIs. The 2026-09-09 Vercel release note says production-domain deployment protection is available free on all plans: https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan
5. **Remaining production gates:** fresh non-scratch production Redis, secrets manager/rotation, production HTTP smoke tests, privacy/backup retention and observability review, bounded provider transport, strict DOT proposal validation, human approval, safe model/billing disclosure and student Connect AI UI. No silent paid model fallback.
6. **Preview policy:** R4B6A added Next.js 16 `proxy.ts` production deny for 12 internal pages. An HTTP smoke test is still needed; unit tests alone do not prove HTTP 404.

## Run on Windows

Stop any running Next server before the build.

```powershell
git fetch origin
git switch --track origin/feature/v1-r4b6b-authenticated-byok-composition
git status
npx vitest run tests/v1R4b6bPrivateHostComposition.test.ts tests/v1R4b6aPrivateHostRoutes.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
git status
```

**Expected focused:** 24 tests. **Expected full:** 223 files, 3,692 passed, 2 skipped, if green. Do not count the six network integration tests in the normal regression; these remain opt-in.

### HTTP production-route verification (recommended before any deployment)

In one PowerShell window, after the build, start **loopback only**:

```powershell
npm run start -- --hostname 127.0.0.1
```

In a second PowerShell window (do not include secrets):

```powershell
(Invoke-WebRequest "http://127.0.0.1:3000/" -UseBasicParsing).StatusCode
try { Invoke-WebRequest "http://127.0.0.1:3000/ac-preview" -UseBasicParsing -ErrorAction Stop }
catch { [int]$_.Exception.Response.StatusCode }
```

Expected: homepage **200**, internal preview **404**. Stop the server with Ctrl+C afterward. A production build may still list preview routes as statically compiled; the proxy must block them at request time. Use deployment-level Vercel authentication for site access, not the proxy alone.

## Next checkpoint — R4B6C

Choose and integrate a maintained OAuth/session library (e.g. Auth.js Google sign-in or another current compatible provider) with a real identity authority, while retaining default-denied BYOK routes. Validate session creation, lookup, revocation and logout before accepting actual Gemini keys. An installation may require separate owner-side OAuth client setup and dependency lockfile update.

**Release remains blocked.** Nothing in R4B6B publishes DOT or requests live API credentials.
