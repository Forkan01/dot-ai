# DOT AI — R4B-6C7 Authenticated BYOK Host Composition (Offline Preflight)

**Branch:** `feature/v1-r4b6c7-authenticated-byok-preflight`  
**Base:** `feature/v1-r4b6c6-revocation-isolation`  
**Status:** Code committed for LOCAL verification; **not yet run on the user's Windows machine**. No public BYOK routes.

## Prior verified evidence

- The user successfully signed into DOT with Google and tested profile, sign-out, and the Boolean session-check (`true` before logout, `false` afterward and in an incognito session).
- The user ran the read-only R4B-6C6 Neon check and observed `revocationObserved:true`, `beforeCount:1`, `afterCount:0`. This **shows a real SQL session row was deleted**, not literal stale-cookie replay.
- The last **full automated** user-reported regression was R4B-6C5: **228 files, 3,765 passing, 2 skipped**, ESLint/TypeScript/build passed and npm audit zero vulnerabilities. R4B-6C6 automated checks are **not yet confirmed** in the current conversation.

## R4B-6C7 implementation

`lib/dotByokAuthenticatedHost.ts` adds **one server-intended dependency factory**:

```text
Verified Better Auth SQL getSession (fresh database session, no cookie cache)
   → makeDotBetterAuthSessionVerifier (HMAC pseudonymous user principal)
   → composeByokPrivateHost (trusted HTTPS issuer + origin, verified network ref)
   → existing handleByokConnect / Status / Disconnect (NOT routed)
       → ByokUpstashStore (AES-256-GCM encrypted records)
       → ByokSharedAbuseGate (atomic shared rate limits)
```

The module is **dependency-injected**. It does not import `lib/auth.ts`, read `process.env`, fetch at construction, add an API route, generate a key or send a model request. It expects a future, separately approved server-only binding to actual Better Auth and host network metadata.

- All **four 32-byte keys** are strictly validated and pairwise independent: AES-GCM master key, BYOK token owner-HMAC key, abuse/network HMAC key, and verified-user principal HMAC key. Aliased or byte-identical keys are rejected. The factory copies validated secrets so the caller cannot mutate an active binding later.
- `getDatabaseSession(headers)` must be the existing stateful Better Auth `auth.api.getSession({headers,query:{disableCookieCache:true}})` and **must not** trust client headers as an identity. The pure verifier's current 60-second proof is renewed only by a fresh authoritative call.
- Trusted-network resolution must use authenticated host connection metadata, never browser-supplied `X-Forwarded-For`, `X-User`, etc.
- Session and limiter REST origins and tokens are independently configurable and already validated by existing Upstash classes. No Redis operations happen until an explicit test invokes existing handlers.
- The existing HTTP handlers enforce same-origin protection, owner-HMAC cookie binding, expiration and strict status/connect/disconnect semantics. **No Next.js route calls these handlers.**
- Explicit feature constants remain **false**: `DOT_AUTHENTICATED_BYOK_ROUTES_LIVE`, `DOT_AUTHENTICATED_BYOK_GEMINI_DISPATCH_LIVE`; existing `BYOK_HTTP_ROUTES_INSTALLED` and `BYOK_PRIVATE_HOST_COMPOSITION_LIVE` are unchanged.
- **No Gemini SDK, API key ingestion endpoint, new database migration, new app environment variables, new npm dependency, public deployment or auth UI change.**

`tests/v1R4b6c7AuthenticatedByokHost.test.ts` adds **19 fully synthetic offline tests** including: no remote I/O during assembly, all four secret lengths and pairwise independence, copy-after-injection security, HTTPS and Upstash origin rejection, fail-closed missing/expired/revoked auth, two-account HMAC ownership, end-to-end simulated AES-GCM connect → synthetic Redis stored ciphertext → status → disconnect, failure of user B with a copied user A BYOK cookie, forged headers, provider-free behavior and redacted DB outage. Test Redis transports are fake in-memory functions and TEST_API_KEY is explicitly synthetic.

**Important limitation:** The tests prove properties of the current contracts under synthetic server-verified session responses and simulated Redis commands. They do **not** prove a public host's trust boundary, real production Redis availability, session-token replay behavior or live Gemini functionality.

## Windows PowerShell local regression

Run from `C:\Users\aafor\Desktop\Projects\DOT2nd\dot-ai-stable`:

```powershell
git status --short
git fetch origin
git switch --track origin/feature/v1-r4b6c7-authenticated-byok-preflight
git branch --show-current

npx vitest run tests/v1R4b6c7AuthenticatedByokHost.test.ts tests/v1R4b6c6CrossAccountIsolation.test.ts tests/v1R4b6c6NeonRevocation.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit
git status --short
```

**Projected only**: R4B-6C7 suite **19** tests. The focused command **36** tests (19+8+9); full regression **231 files, 3,801 passing and 2 skipped** if no regressions. These are **not observed results** until the user runs them. Existing nonfatal Vite config warning may appear.

## What is still BLOCKING real private BYOK trial

1. Current Google sign-in is **development-only**. `NODE_ENV=production` deliberately denies it. Do not change this flag merely to make the private trial run.
2. No deployment-approved, TLS-terminated host with explicit private access controls and anti-CSRF/origin validation has been verified.
3. No server-trusted network identity resolver has been installed. A raw, client-editable `X-Forwarded-For` header is **not** sufficient.
4. No **production/reviewed Upstash Redis service** is provisioned for the private user-credential session and global rate-limiter. The existing `dot-byok-scratch` is a scratch/test resource, not automatic production.
5. Four independently stored server-only 256-bit keys need secret-manager provisioning and a rotation/revocation design. Do not commit secrets to GitHub, create public `NEXT_PUBLIC_` keys, or paste them in chat. Do not reuse `BETTER_AUTH_SECRET` as a BYOK key.
6. Explicit, reviewed production code binding must supply the *real* Better Auth authoritative session resolver and trusted network reference into this module.
7. Stale-cookie replay/revocation verification (in a secret-safe controlled harness) remains separate from the observed Neon row deletion.
8. The public `/api/byok/*` routes, Gemini dispatch, quota/accounting review and abuse/error integration tests remain **disabled** until the above and operator approval.

## Next recommended checkpoint

R4B-6C8: private-host deployment security and trusted-network origin design, **without activating credentials**. Select actual hosting/proxy trust model, review deployment protection and secret-manager provisioning, configure production auth consciously, and validate an isolated production-capable Upstash project. Only after those checks, consider implementing explicitly authorized BYOK connect/status/disconnect endpoints for a closed pilot.

## Documentation references

- Better Auth authoritative session check: https://www.better-auth.com/docs/concepts/session-management
- Existing implementation: `lib/dotBetterAuthSessionRuntime.ts`, `lib/dotBetterAuthSessionProof.ts`, `lib/byokPrivateHostComposition.ts`, `lib/byokUpstashStore.ts`, `lib/byokSharedAbuseGate.ts`.
