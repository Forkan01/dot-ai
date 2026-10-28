# DOT AI — R4B-2 Temporary BYOK HTTP Contract (Not Live)

**Branch:** `feature/v1-r4b2-byok-http-contract`  
**Based on:** verified R4B-1 encrypted Redis session-store adapter branch.  
**Scope:** dependency-injected server-side HTTP handler implementation and offline tests. **No Next.js `/api/byok/*` routes are installed and real browser keys are not accepted.**

## Verified input baseline

Owner-supplied Windows log for R4B-1: **34/34 focused tests**, **217/217 test files**, **3,600 passed and 2 skipped**, lint, build, TypeScript and clean Git status. This R4B-2 branch has **not** yet been locally verified.

## Implemented

`lib/byokHttpContract.ts` exports:

- `handleByokConnect(request,deps)` — fail-closed POST; only with injected server config, authenticated identity callback and global anti-abuse admission; exact HTTPS origin, path, Host and proxy check; capped 1024-byte JSON body; fixed Gemini model/input schema; AES-GCM encrypted session stored via `ByokEncryptedSessionStore`; issue `__Host-dot-byok` Secure/HttpOnly/SameSite=Strict session cookie. **No provider verification is claimed.**
- `handleByokStatus(request,deps)` — fail-closed GET, same-origin Fetch Metadata, status with remaining idle/absolute time and attempts; encrypted record is **not decrypted** and no credential or token is included in JSON; clear cookie on expired/missing record.
- `handleByokDisconnect(request,deps)` — fail-closed POST; server Redis revocation precedes cookie removal; on store errors return 503 and do not falsely report disconnect success.
- `ByokHttpDependencies` — production wiring MUST inject trusted HTTPS origin, 32-byte encryption key, shared Redis store, server-side authentication callback, globally shared atomic rate limiter and trusted clock.
- `BYOK_HTTP_ROUTES_INSTALLED=false` — intentional no-route gate; the current DOT web UI cannot call these handlers.
- `tests/v1R4b2ByokHttpContract.test.ts` — 18 offline tests (mock store only), including origin/host rejection, large JSON, malformed cookies, no-request behavior, storage failure sanitization and no network dispatch.

## Why this is not production-ready

R4B-2 is the **HTTP logic contract**, not final live BYOK service. Before adding Next.js route files or asking users for credentials:

1. **User binding:** Bind each encrypted Redis session to an authenticated principal using a non-PII derived identifier and constant-time ownership checks. Current R4A/B1 record schema contains only the session verifier, not a user owner ID. A stolen BYOK cookie must NOT be usable by a different valid app user. Add ownership to atomic Lua evaluation and data schema before production.
2. **Real login/private hosting:** Choose and configure a complete authenticated access model, not simply an injectable `authorize` callback. Protect browser pages as well as API routes and test logged-out denial.
3. **Global rate limiting:** Configure and test a **shared atomic** throttle for connect/status/disconnect requests and failed login attempts. These handlers expose a callback but no installed limiter. Never trust client-supplied IP headers.
4. **Production secrets:** Provision a strong 32-byte master key through a server-only secret manager. Plan rotation, lost-key handling, credentials never in error monitoring, and encrypted Redis backup retention.
5. **Trusted HTTPS proxy headers:** Validate actual deployed Host/Origin behavior through hosting configuration; no automatic trust of forwarded headers, no dynamic origin chosen from request.
6. **Provider key handling:** Perform end-to-end privacy/security review before accepting live keys; avoid permanent storage, telemetry, body logging and synthetic “valid key” claims. Session creation currently checks credential **shape only**, not Gemini validity or free-tier status.
7. **Real Redis integration:** Test Lua EVAL scripts, one-session concurrency/lease expiry, read/delete consistency, idle TTL and absolute expiry with production-compatible Redis hosting. Offline mocks cannot prove these invariants.
8. **Generation adapter and reviewed scene:** R4C still needs bounded Gemini transport, a fixed allowlist, AM-A validation, explicit human approval and real billing/error reporting. No provider requests exist in this branch.
9. **Operational safeguards:** CSRF, abuse monitoring, legal privacy notices, provider terms, account ownership and audit logs need independent production validation. In-process fake mocks are not suitable for deployment.

No real server routes have been enabled or deployed in R4B-2; `/api/ai/*` production denial remains unchanged.

## Local Windows verification

Stop all running Next dev servers before production build.

```powershell
git fetch origin
git switch --track origin/feature/v1-r4b2-byok-http-contract
git status
npx vitest run tests/v1R4b2ByokHttpContract.test.ts tests/v1R4b1ByokAtomicStore.test.ts tests/v1R4aByokSecurityFoundation.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
git status
```

**Expected focused total:** 52 tests (18 R4B-2 + 17 R4B-1 + 17 R4A).  
**Previous full regression:** 217 files / 3,600 passing + 2 skipped. New test file has 18 cases; do not claim success until Windows verification.

If previously seen generated Next.js `.next/dev/types` corruption returns, stop all Next processes, delete **only** `.next`, rebuild, and type-check. Never change generated `.next` files by hand.

### Next step: R4B-3 authenticated ownership and infrastructure integration

Implement principal-bound encrypted sessions and shared anti-abuse throttling, integrate real Redis in a private test environment with fake keys, then test full HTTPS Connect/Status/Disconnect before installing live routes. **Real user API keys remain out of scope until that review is complete.**
