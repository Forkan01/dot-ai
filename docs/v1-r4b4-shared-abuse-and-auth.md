# DOT AI — V1-R4B4 Shared Abuse & Trusted Authentication Gate

**Branch:** `feature/v1-r4b4-shared-abuse-gate`  
**Base:** `feature/v1-r4b3-byok-owner-bound-sessions`  
**Status:** Committed, **Windows verification pending**. No Next.js BYOK routes, live Redis credentials, public BYOK UI, actual Gemini calls or hosting deployment have been enabled.

## Verified baseline from supplied Windows log (2026-10-29)
- Focused security: **70/70** R4A–R4B3 tests.
- Full regression: **219/219 files; 3,636 passed, 2 skipped**.
- ESLint, TypeScript, Next 16 optimized build and clean working tree all passed.
- The R4B4 code is **new and has not yet been executed** on the user's Windows environment.

## New modules

### `lib/byokSharedAbuseGate.ts`

A server-intended adapter implementing **shared, atomic Redis-side quotas** through a single `EVAL` request:
- fixed initial connect quota: **5/account**, **20/trusted-network**, **500/global**, each per 15-minute fixed window;
- status: **60/account**, **240/trusted-network**, **3,000/global**, per 1-minute fixed window;
- disconnect: **15/account**, **60/trusted-network**, **1,000/global**, per 15-minute fixed window;
- all account/network/global counters checked before any increments; a denied request does not partially consume another counter;
- hashed account and network identifiers in Redis key names using a third independent 32-byte HMAC secret;
- only a fixed `https://*.upstash.io` Redis REST origin; POST JSON command only; request timeout 6 seconds; no redirected requests, redacted error responses, no browser persistence;
- fails closed if Redis rejects commands, the host-supplied identity is missing, a trusted network ID cannot be established, or an unexpected result is received;
- `makeByokRateLimitGate(limiter,resolveTrustedNetwork)` connects to the existing R4B3 `rateLimit(request,action,principal)` shape, **but this callback is not installed in any route**.

**Network provenance matters:** `resolveTrustedNetwork` must use a hosting platform's **verified** client-connection metadata or a controlled reverse proxy after trust-chain validation. DO NOT derive `networkRef` directly from `X-Forwarded-For`, `X-Real-IP`, `X-User`, client cookies, request body or URL. A guessed browser-controlled `networkRef` would nullify network-level anti-abuse protection.

These are **fixed-window** quotas, not sliding windows. They can allow bursts near a boundary; production must assess whether sliding-window throttles, a global host-level WAF, or per-IP account-creation controls are needed. Legitimate users behind shared NAT can share a network bucket. First-release thresholds should be tuned using controlled load tests, not assumed universally correct.

### `lib/byokTrustedAuth.ts`

The proposed `makeByokTrustedAuthorize` adapter requires a `verifyHostSession(request)` callback that **must already validate a real authenticated server-side session**, including cryptographic validation and audience/issuer binding by the selected identity provider. This adapter then checks:
- HTTPS issuer matches an operator-configured expected issuer, never request headers;
- stable opaque **non-PII** subject that follows the R4B3 principal shape;
- authenticated=true and `audience="dot-byok"`;
- timestamp validity, non-expired proof and no more than a 24-hour proof lifetime;
- any missing/invalid proof or authentication outage returns `null` (deny).

This adapter **does not verify signatures or contact an identity provider itself**. Installing it with a callback that merely trusts an arbitrary browser header or decodes an unsigned JWT would be unsafe. Production authentication remains an outstanding release prerequisite.

### `tests/v1R4b4SharedAbuseAndAuth.test.ts`

**22** offline tests covering atomic command shape, counters, privacy of hashed key names, distinct windows, rejected origins, malformed identities, provider failures, denied network attestation and fail-closed behavior. Tests use a mocked `fetch` injection; there are no Redis or provider calls.

## Security warnings and unfinished work

1. **No live BYOK endpoints yet:** `BYOK_HTTP_ROUTES_INSTALLED`, `BYOK_UPSTASH_ROUTE_ENABLED`, `BYOK_ABUSE_GATE_LIVE` and `BYOK_HOST_IDENTITY_LIVE` remain false.
2. **No real Redis integration yet:** mocks confirm command formation but not Lua execution, races, retry semantics or real Upstash limits. Test against a dedicated isolated Redis database with **synthetic fake credentials only**.
3. **No actual private authentication provider:** choose hosting/auth architecture, verify signed user sessions, configure origin and controlled network metadata resolution. Do not enable generic public access before verifying login enforcement on both pages and API endpoints.
4. **Three independent 256-bit server-side secrets:** AES-GCM master key, R4B3 owner-binding HMAC key, R4B4 abuse-counter fingerprint HMAC key. All must be kept outside Git/client bundles and supported by a rotation and backup/privacy policy.
5. **No provider dispatch:** Gemini adapter/model validation, generation concurrency, budget constraints, user approval, JSON schema/geometry validation, and UI are future milestones.
6. **Abuse limits are not billing guarantees:** using a personal paid API key can still incur charges. No silent paid model fallback.
7. **No browser keys stored:** We still must perform a full end-to-end secret/logging review before shipping the form.

## Windows verification

Stop running Next dev/production servers first, then:

```powershell
git fetch origin
git switch --track origin/feature/v1-r4b4-shared-abuse-gate
git status
npx vitest run tests/v1R4b4SharedAbuseAndAuth.test.ts tests/v1R4b3ByokOwnerBinding.test.ts tests/v1R4b2ByokHttpContract.test.ts tests/v1R4b1ByokAtomicStore.test.ts tests/v1R4aByokSecurityFoundation.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
git status
```

**Focused expectation:** 92 tests (R4B4: 22; earlier security tests: 70). If all pass, the full regression should be **3,658 passed, 2 skipped**, **220 test files**. These totals are **not verified** until the actual Windows test log is inspected.

If stale Next.js `.next/dev/types` errors recur, stop running Next processes, delete **only `.next`**, rebuild and rerun typecheck. Don't edit generated types.

## Next (R4B5)

Select the actual hosting/private-login model, configure a dedicated Redis test database and secret management, and validate owner binding, atomic quota/lease scripts, and TTL behavior with simultaneous requests using **fake keys**. Only after successful infrastructure and auth review can the real Connect/Status/Disconnect endpoints be installed. The optional Gemini adapter and student Connect AI UI follow that.

**Release gate:** No public website, no live credentials and no Gemini API dispatch were authorized or activated by R4B4.
