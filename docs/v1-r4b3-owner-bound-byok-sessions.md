# DOT AI — V1-R4B3 Owner-Bound BYOK Sessions (Offline)

**Branch:** `feature/v1-r4b3-byok-owner-bound-sessions`  
**Base:** `feature/v1-r4b2-byok-http-contract`  
**Status:** ownership implementation and offline tests committed. **Windows validation not yet run.** **No public BYOK routes, Redis credentials, Gemini calls, or website deployment are active.**

## Verified starting point

The supplied Windows terminal output for R4B-2 confirmed 52/52 focused tests, 3,618 passing / 2 skipped across 218 test files, clean lint, TypeScript, production build and Git working tree.

## Security flaw corrected

R4B-2's `authorize(request): Promise<boolean>` proved only that *some* authenticated person was using DOT. A stolen BYOK cookie presented by a **different valid account** could previously select the same Redis encrypted session. R4B-3 changes this design: a connection is bound to the **specific** authenticated account.

### New server-side binding

`lib/byokOwnerBinding.ts`:

- Requires a stable, non-PII principal string from a **trusted server-side login verifier** (8–128 chars: ASCII alphanumeric, colon, underscore, hyphen). Do not use an email, name, client header, query string or request JSON as this principal.
- Uses a **dedicated random 32-byte server HMAC key**, different from the 32-byte AES-GCM encryption key, to derive:
  `HMAC-SHA256(ownerKey, "dot/byok/owner/v1\\0" + principal + "\\0" + opaqueSessionToken)`.
- The derived 64-character hex value is the Redis session verifier and also binds the AES-GCM credential associated data. Raw session bearer token and owner ID are not saved in Redis.
- Account A and account B receive *different lookup identifiers* for the same copied cookie. B cannot read, spend or revoke A's session by presenting A's cookie.
- When a person signs in as B while their browser carries A's old BYOK cookie, a new session can be established for B without overwriting or revealing A's encrypted Redis record. The old record expires by TTL.

`lib/byokHttpContract.ts` now requires:
- `ownerBindingKey: Uint8Array`, separate from `masterKey`.
- `authorize(request): Promise<string|null>` to resolve the authenticated **principal**, rather than a boolean.
- `rateLimit(request,action,principal):Promise<boolean>` so the future shared limiter can enforce account-level limits. This callback remains a stub/injected dependency, NOT an implemented production limiter.
- All Connect/Status/Disconnect operations derive their Redis verifier using the authenticated principal and browser token. Denied/unrecognized identities fail closed.
- No new Next.js API route is enabled; `BYOK_HTTP_ROUTES_INSTALLED=false` is unchanged.

### Tests

- `tests/v1R4b3ByokOwnerBinding.test.ts`: 13 new offline ownership/cryptographic separation tests.
- `tests/v1R4b2ByokHttpContract.test.ts`: existing 18 tests updated for account identity and **5 new** tests for account switching, copied-cookie isolation, invalid principals and separate secrets.

Focused total across R4A, R4B1, revised R4B2 and R4B3: **70 expected tests**, unverified until Windows run. Full previous regression passed: 3,618 plus two skips. If all new assertions pass, 3,636 passing (+ two skipped), 219 test files; don't claim these totals before actual execution.

## Still not secure for real users

- **Real hosting authentication absent:** `authorize` remains an injected mock callback. No real provider or login can be trusted until it is wired to a production authentication service and configured TLS origin.
- **Global anti-abuse not configured:** `rateLimit` accepts a principal but still requires a durable atomic implementation covering account, IP/proxy, connects and requests.
- **Real Redis EVAL/integration unverified:** the offline tests mock requests; run real isolated Redis integration tests using synthetic credentials.
- **No live `/api/byok` endpoints** and no provider request route, no public "Connect AI" UI yet. Keep it that way until a security release gate.
- **Future R4C decrypt boundary:** The legacy R4A `inspectByokEncryptedSession` verifies SHA-256(cookie) and is intentionally not compatible with the new HMAC-derived ownership verifier. **Do not call it for owned sessions.** The future provider adapter must validate the authenticated principal and HMAC-derived verifier prior to decryption (and after atomically reserving the generation allowance), without exposing a record-derived hash as client authority.
- **Storage/backup privacy, key rotation and credential-redacting observability** remain to be reviewed.
- Model availability/free-tier eligibility must be checked before using a real provider key. No automatic paid fallback.

## Windows verification

Stop running Next.js dev/server processes first.

```powershell
git fetch origin
git switch --track origin/feature/v1-r4b3-byok-owner-bound-sessions
git status
npx vitest run tests/v1R4b3ByokOwnerBinding.test.ts tests/v1R4b2ByokHttpContract.test.ts tests/v1R4b1ByokAtomicStore.test.ts tests/v1R4aByokSecurityFoundation.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
git status
```

For stale Next dev-generated files (seen previously), stop Next.js, delete only `.next`, rebuild, then rerun typecheck. Leave generated files unedited.

## Following milestone: R4B4

Implement **real shared atomic rate limits** and a trusted identity adapter, plus real Redis-based expiry/race integration tests using synthetic credentials. The site itself must be privately authenticated before connecting any real key. **No real API keys should be entered or uploaded during R4B3.**
