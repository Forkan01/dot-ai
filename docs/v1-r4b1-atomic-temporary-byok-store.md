# DOT AI — V1-R4B1 Atomic Temporary BYOK Session Store

**Base:** `feature/v1-r4a-byok-security-foundation`  
**Branch:** `feature/v1-r4b1-atomic-byok-store`  
**Status:** Store adapter and offline test suite implemented, **Windows verification pending**. No BYOK connection route, UI, credential upload, real Redis connection, AI call or deployment was enabled.

## Verified baseline (user Windows terminal, 2026-10-28)

- R4A focused security suite: **17/17** passed.
- Full regression: **216/216 files, 3,583 passing, 2 skipped**.
- ESLint, TypeScript and optimized Next.js build all passed; working tree clean.
- Existing local production routes and denied AI smoke checks had passed in R2. R4B1 does not alter them.

## Why this stage is separate

Users must **never be invited to enter real provider keys** while an API session handler could silently store credentials in process memory, expose them to browser JavaScript, or race across serverless function instances. R4B1 implements only the encryption-compatible shared storage boundary; the website's public surfaces are unchanged.

### New files

- `lib/byokUpstashStore.ts`: a dependency-free, server-intended Upstash Redis REST adapter implementing `ByokEncryptedSessionStore`. Only a trusted `https://*.upstash.io` endpoint is accepted from server configuration. Redis writes persist only an AES-GCM **encrypted envelope** and SHA-256 bearer-token verifier. The module never reads `process.env` itself and does not make a request on import.
- `tests/v1R4b1ByokAtomicStore.test.ts`: **17** offline mocked-transport assertions covering encrypted writes, URL restrictions, TTLs, redacted transport errors, revocation, atomic scripts and one-in-flight lease claims.

## Connection lifetime, capacity and integrity

- **15-minute physical idle TTL** after initial connection; an authorized generation refreshes the physical TTL to at most another 15 minutes.
- **30-minute hard absolute limit** from initial connection; refreshes may never exceed this deadline.
- **10 generation attempts per session**, with failed provider attempts still consuming a reservation. No automatic fallback to paid models.
- **One concurrent in-flight generation** per session via an **atomic Redis EVAL Lua script**, rather than non-atomic read/modify/write or pipelines. The proposed lease lasts 45 seconds and must exceed the future provider's timeout; R4C must enforce a maximum model request duration <45 seconds and use matching reservation IDs.
- **Authenticated storage payload** from R4A AES-GCM, fixed Gemini model and session-bound associated data.
- **Immediate backend revocation** via Redis DEL, independent of clearing cookies.
- **No raw key or browser bearer token** stored in Redis; only encrypted credential envelope and SHA-256 verifier.
- **No cookie issued yet.** The `__Host-dot-byok` cookie is only a policy type in R4A.
- **No public BYOK routes exist yet.** The storage class is opt-in by server code, not automatically initialized in Next.

### Store contract lifecycle

```text
R4A encrypt key and issue opaque 256-bit session token (future authenticated route)
  ↓
R4B1 store.create(encryptedRecord, TTL)
  → Redis SET verifier-key encrypted-JSON NX EX <=900
  ↓
Future generate request with HTTPS-only secure cookie
  → Redis EVAL reserve (idle+absolute clock, usage, busy lease) atomically
  → TTL refreshed to min(15-min idle, remaining 30-min absolute)
  ↓
Provider request bounded to less than the generation lease (R4C; NOT ENABLED)
  ↓
R4B1 store.finishGeneration(matching reservationId)
  → EVAL releases exact lease, no quota refund, no TTL extension
  ↓
Future user disconnect
  → Redis DEL verifier-key; clear HttpOnly cookie
```

### Security caveats

- This commit does **not** establish complete production BYOK security. We still need backend-authenticated Connect/Status/Disconnect endpoints, CSRF controls, global rate limiting, request-size bounds, secrets-manager key rotation, precise cookie issuance, audit logging redaction, backup-retention review and production-integrated Redis concurrency tests.
- The test harness mocks the Redis REST transport and verifies command shapes, arguments and Lua source; it does **not** run Lua against a real Redis instance. **Redis compatibility and concurrency behavior need integration tests before accepting a real API key.**
- Session time checks use the trusted server's clock as the argument. Before launch, assess cross-region clock skew, Upstash data location, secret-rotation behavior and privacy implications of encrypted provider keys in backups.
- The future provider request must be rate limited and globally abuse controlled; BYOK does not guarantee a key is free or prevent usage charges on paid key projects.
- Never pass client-selected REST URLs, API base URLs, model endpoints, or arbitrary commands to this adapter.

## Verify on Windows

Stop any running Next server, then:

```powershell
git fetch origin
git switch --track origin/feature/v1-r4b1-atomic-byok-store
git status
npx vitest run tests/v1R4b1ByokAtomicStore.test.ts tests/v1R4aByokSecurityFoundation.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
git status
```

**Expected focused tests:** 34 (17 R4A + 17 R4B1). Previous full suite was 216 files / 3583 passing / 2 skipped; the new test file adds 17 if successful. A green outcome must be confirmed by actual Windows output.

If TypeScript or build reports corrupted `.next/dev/types`, stop all Next processes, delete `.next` only, rebuild and type-check again.

## Next milestones

1. **R4B2:** configure a secrets-backed store + **private/authenticated** HTTPS Connect, Status and Disconnect handlers, with global anti-abuse throttling, Origin/CSRF controls, request-size limits and browser session cookie issuance. All routes must fail closed before infrastructure is configured. Do not collect a real key before a deployment/access-control review.
2. **R4C:** strict Gemini response planning → AM-A validation → human preview/approval, with fixed model, quota and a provider timeout below lease duration.
3. **R4D/E:** student Connect AI UI, mobile/accessibility/security testing, and opt-in private deployment.

## Vendor references

- Upstash Redis REST JSON-array commands, transactions and scripting: https://upstash.com/docs/redis/features/restapi
- Redis EVAL and atomically executed scripts: https://upstash.com/docs/redis/sdks/ts/commands/scripts/eval
- Gemini model currently allowlisted: https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite

**No real user credentials, Redis tokens, API keys, external deployments or Gemini requests were used in this milestone.**
