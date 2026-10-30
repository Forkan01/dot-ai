# R4B-6C6 — Real Neon Logout-Deletion Evidence + Synthetic Account Isolation

**Base:** `feature/v1-r4b6c5-local-session-probe`  
**Branch:** `feature/v1-r4b6c6-revocation-isolation`  
**Status:** Committed; user must verify locally. No new public API routes.

## Prior verified evidence

- R4B-6C5: 228/228 Vitest files, 3,765 passed, 2 skipped; ESLint clean, TS passed, build passed, `npm audit` ended with 0 vulnerabilities after one transient DNS failure.
- User confirmed actual browser checks: authenticated Google user returns `true`, after logout `false`, incognito `false` through `/api/auth/session-check`.

The browser flow alone cannot prove a previously captured session cookie is invalid. No session token should ever be pasted into chat or stored in a project file.

## R4B-6C6: implementation

1. `lib/dotNeonRevocationEvidence.mjs` — a *pure* strict comparison of two in-memory sets of real DB session-row IDs. Returns `revocationObserved` only if exactly one row disappeared and no new row appeared. Otherwise marks inconclusive or unchanged. Identifiers and PII are never returned.
2. `scripts/r4b6c6-neon-revocation-check.mjs` — opt-in local terminal witness. **Read-only SELECT** of the opaque `id` column in the existing `session` table; never selects the bearer `token`, email, IP, or user agent. Takes snapshot while signed in, asks the operator to sign out in the browser, then compares a second snapshot after ENTER. No disk writes, cookie copies, or credential output. Auto-timeout after three minutes. The script connects only to a Neon `neondb` PostgreSQL database, with `BETTER_AUTH_URL=http://localhost:3000` and `DOT_GOOGLE_AUTH_ENABLED=true`; Node process must be interactive and invocation must explicitly specify `--read-only`. The SQL scope is all sessions in the dedicated dev DB; using only one active test account/browser minimizes unrelated concurrent changes. This is **DB row deletion evidence**, not a literal stale-cookie replay test.
3. `tests/v1R4b6c6CrossAccountIsolation.test.ts` — **8 synthetic no-network tests** composing the *actual* existing `makeDotBetterAuthSessionVerifier` + `makeByokTrustedAuthorize` + encrypted owner-bound BYOK HTTP connect/status/disconnect handlers. Two fake Better Auth users with distinct IDs, simulated revocation/DB outage/expiry/mismatch, stolen BYOK cookie scenario, forged identity headers, independent encrypted records. Synthetic test keys only, never real Google/Gemini credentials or Redis.
4. `tests/v1R4b6c6NeonRevocation.test.ts` — **9 offline tests** for session evidence comparator and script's local-only, zero-token, zero-mutation guards.

**No database migrations, browser UI modifications, packages, Google OAuth scope changes, Gemini API dispatch or public BYOK endpoints.** The existing `DOT_GOOGLE_AUTH_ENABLED` development gate and `BYOK_HTTP_ROUTES_INSTALLED=false` are untouched.

## Verification on Windows 11 — PowerShell

From `C:\Users\aafor\Desktop\Projects\DOT2nd\dot-ai-stable`:

```powershell
git status --short
git fetch origin
git switch --track origin/feature/v1-r4b6c6-revocation-isolation
git branch --show-current

# 17 new offline checks + existing 17 verified-session checks
npx vitest run tests/v1R4b6c6NeonRevocation.test.ts tests/v1R4b6c6CrossAccountIsolation.test.ts tests/v1R4b6c4SessionProof.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit
git status --short
```

**Predictions only:** new checks 17, focused checks 34, full regression **230 test files and 3,782 passed / 2 skipped**. These are NOT verified until user's local run.

Note: Vite's ESM-in-CommonJS compatibility warning remains nonfatal; do not change `package.json` module type solely to suppress it.

## Operator run: real Neon logout-deletion check

Only after tests/build pass:

1. Stop the dev server for build, then start `npm run dev -- --hostname localhost --port 3000` in terminal 1.
2. In your normal localhost Chrome profile, sign in to DOT with Google at `http://localhost:3000/sign-in`; confirm `http://localhost:3000/api/auth/session-check` says `{"authenticated":true}`. Leave this browser signed in.
3. Open terminal 2 in the same project directory. Use the **already ignored** real `.env.local` (do not paste its contents):
   ```powershell
   node --env-file=.env.local scripts/r4b6c6-neon-revocation-check.mjs --read-only
   ```
   The script snapshots only **opaque session row IDs** in RAM and prompts `Press ENTER after signing out:`. Do not press ENTER yet.
4. In the **same original signed-in browser session**, select DOT avatar → **Sign out**. Verify the UI switches to Sign in. Do **not** sign in to another account during this brief check.
5. Return to terminal 2 and press ENTER before the 3-minute timeout.
6. Expected result if exactly one session row was deleted and no other row changed:
   ```json
   {
     "check": "dot-neon-session-row-deletion-v1",
     "revocationObserved": true,
     "reason": "one-session-row-deleted",
     "beforeCount": 1,
     "afterCount": 0,
     "browserCookieReplayVerified": false,
     "byokEnabled": false
   }
   ```
   Counts may differ if other sessions exist. Only `revocationObserved:true` is decisive. If `false` with `inconclusive-concurrent-changes`, don't retry by deleting anything: report sanitized aggregate results.
7. Optionally refresh `http://localhost:3000/api/auth/session-check`; it should still say `{"authenticated":false}`.

**Privacy:** Never share any `DATABASE_URL`, Google OAuth code, session cookie, session token, request headers, SQL `token` field or browser DevTools cookies. The script's aggregate JSON output is safe to share.

## Limits and next release gates

- The CLI checks that a real SQL row disappeared. It does NOT replay an old cookie or prove that a cookie stolen before logout is rejected.
- Unit test of stolen BYOK cookie cross-user remains **synthetic**, not a real cross-account browser check. No BYOK routes are public.
- Further BYOK hosting work needs trusted HTTPS origin, reliable server-trusted network attribution, real identity wiring with a stable server HMAC secret, independent validated encryption/HMAC/abuse secrets, production Redis (NOT scratch), abuse/error handling, deployment protection, and explicit approval to allow provider key intake.
- Keep OFF in production; do not activate `/api/byok/*` or expose the Neon login database to public traffic for these tests.
