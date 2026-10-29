# DOT AI — R4B-5 Opt-In Real Redis Integration Harness

**Branch:** `feature/v1-r4b5-redis-integration-harness`  
**Baseline:** user-verified R4B-4 — 92/92 focused security tests; 3,658 passing + 2 skipped across 220 files; lint/build/TS clean.

**Implementation state (updated 2026-10-29):** real scratch Upstash Redis integration **verified by the owner's Windows terminal log (6/6 tests passed)**; this is synthetic-data infrastructure validation only. This stage does NOT accept real Gemini keys, install a BYOK route, send AI requests, or deploy DOT.

## Why this stage exists

Prior Upstash storage and rate-limit suites used fake HTTP transports to verify command shapes; they did **not** execute the Lua scripts. R4B-5 introduces an explicitly opt-in scratch-database integration run covering actual Redis REST scripting, simultaneous session claims, quota enforcement and TTL behavior before BYOK is enabled.

Official Upstash docs confirm POST with JSON command arrays and Lua `EVAL` are supported over REST:
- https://upstash.com/docs/redis/features/restapi
- https://upstash.com/docs/redis/sdks/ts/commands/scripts/eval

### Changes

- `tests/integration/byokRedis.live.test.ts`: six real Redis integration tests that exclusively generate synthetic credentials; random account identifiers and isolated hashed session keys; own-key-only cleanup. Tests check encrypted create/read/NX/revoke; physical idle TTL and simulated expiry; concurrent lease admission; 10-usage quota; original 30-minute absolute lifetime; parallel per-account connect throttling.
- `vitest.r4b5.live.config.ts`: dedicated Vitest config selecting only the live Redis suite.
- `vitest.config.ts`: normal `npx vitest run` **excludes** `tests/integration/**`, so normal regression and CI never silently run a network test.
- `package.json`: `npm run test:byok:redis` command runs only the dedicated config.
- `tests/v1R4b5IntegrationHarnessIsolation.test.ts`: ten **offline** guard tests for opt-in isolation, synthetic-only data and absence of destructive whole-database commands.

### Security and operational controls

1. **Dedicated empty scratch Upstash Redis database required.** Never use a production Redis instance, database shared with a real DOT deployment, or personal account containing other data. The integration suite intentionally writes counters, encrypted fake session records and a few random temporary keys.
2. Live tests require the exact environment opt-in `DOT_BYOK_REDIS_LIVE_TEST=YES_SYNTHETIC_ONLY`; missing or invalid opt-in fails before making requests.
3. Requires `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` from the user's **scratch database**, configured only in the local terminal environment. Use a writable standard REST token; a readonly token cannot run the test.
4. **Never paste a Redis token, database password, Gemini API key or secret into GitHub, ChatGPT, logs, screenshots, browser URLs or this project.** The test generates synthetic Gemini-shaped strings by itself. Do not connect the existing Windows Gemini credential vault.
5. Uses random test identities and session verifiers. It NEVER calls Gemini and NEVER issues `FLUSHDB`, `FLUSHALL`, `KEYS`, `SCAN` or wildcard deletion. Cleanup revokes only synthetic session keys it generated. The rate-limit counters expire according to their 15-minute windows.
6. The tests use a simulated trusted-server clock for boundary cases (idle and absolute expiry) without waiting 15–30 minutes. The **physical TTL** is separately checked with Redis `PTTL`. This is a functional integration test, **not** proof of production-grade clock synchronization, load characteristics or data privacy.
7. Upstash commands may count against usage quotas. Choose a scratch database within your budget and check current regional data residency, pricing and backup settings before creating it.
8. Secret exposure in environment variables is local to the shell and child process, but this is not as strong as managed secrets in production. Clear the temporary variables after the run. Do not share full debug logs if a vendor error includes headers.

## Local Windows execution

First, verify the newly committed offline changes (no cloud account needed):

```powershell
git fetch origin
git switch --track origin/feature/v1-r4b5-redis-integration-harness
git status
npx vitest run tests/v1R4b5IntegrationHarnessIsolation.test.ts tests/v1R4b4SharedAbuseAndAuth.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
git status
```

**Expected focused result:** 32 passing tests (10 new isolation + 22 R4B4).  
**Expected normal full regression, if successful:** 221 files, 3,668 passing plus 2 skips. These are projections; do not claim completion until the owner reports terminal output.

### Optional real scratch Redis run (separate approval/setup)

After local tests pass, create a **new, empty, dedicated Upstash Redis test database** from https://console.upstash.com/redis. Do **not** reuse the DOT database intended for real credentials. Choose an appropriate EU data region where available; read current backup/retention and plan details.

In PowerShell, supply the scratch endpoint and bearer token to the **current process only**. Avoid typing the token into a saved script or shell history:

```powershell
$env:UPSTASH_REDIS_REST_URL = Read-Host "Enter scratch Upstash REST URL"
$secureToken = Read-Host "Enter scratch Upstash REST TOKEN" -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
try {
  $env:UPSTASH_REDIS_REST_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  $secureToken.Dispose()
  Remove-Variable secureToken -ErrorAction SilentlyContinue
}
$env:DOT_BYOK_REDIS_LIVE_TEST = "YES_SYNTHETIC_ONLY"
npm run test:byok:redis
Remove-Item Env:\UPSTASH_REDIS_REST_TOKEN,Env:\UPSTASH_REDIS_REST_URL,Env:\DOT_BYOK_REDIS_LIVE_TEST -ErrorAction SilentlyContinue
```

This runs exactly six real-network tests with only synthetic data. After the run, check the scratch database for any test keys left and delete the scratch database when no longer needed; never paste credentials into your report. On failure, remove the environment variables even if the test aborted. These commands are Windows PowerShell-specific.

## Exit criteria — live Redis test verified, production readiness outstanding

- Offline test suite and full regression pass on the user's machine.
- **Verified on 2026-10-29:** all six opted-in integration tests passed against the owner's scratch Upstash Redis REST backend, with synthetic credentials only. The terminal showed 1/1 file and 6/6 tests passed; connection variables were cleared afterward.
- Confirm Redis Lua EVAL, `SET NX EX`, `PTTL`, `PSETEX`, parallel reservation, lease release, session deletion and rate-limit quota behavior.
- Review quotas, clock skew, session TTL bounds, network limits, secret retention and provider billing separately.
- Production identity and network attribution adapters remain **unconfigured**. They must be connected to a real login provider and verified hosting metadata, not user-controlled headers.
- No live `/api/byok/connect`, `/api/byok/status`, `/api/byok/disconnect` Next routes can be installed until the hosting/account auth and production secrets release gates pass.

## Following phase: R4B-6

Select private hosting authentication and initialize a production-compatible trusted-login identity integration using synthetic sessions; verify real protected routes and logout enforcement. Only then progress to Gemini adapter R4C and optional Connect AI student UI.

**No real credentials should be shared in conversation or committed to Git.**
