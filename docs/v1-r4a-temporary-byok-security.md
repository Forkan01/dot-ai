# DOT AI — V1-R4A Temporary BYOK Security Foundation

**Status:** Implemented as isolated TypeScript contracts + offline unit tests on `feature/v1-r4a-byok-security-foundation`; **local Windows verification pending.** The website does **not** yet accept user API keys and does **not** send BYOK provider requests.

**Starting baseline:** `feature/v1-r2-local-smoke-and-a11y` (3,566 passing tests, 2 skipped; production build and 9/9 HTTP smoke passed on Windows after cleaning stale `.next` generated types). The R2 browser desktop inspection was user-confirmed. Mobile/keyboard QA and original C3D red development overlay were not fully documented.

## Product intent

1. **Offline Explore remains usable with no API:** authored Sun/Earth and circuit lessons; curated adaptive Rocket/Planet/Flower/Neural Network illustrations; local inspect/animate/focus.
2. **Optional BYOK connection (future R4B/R4C):** user brings a provider key, DOT securely holds it in a temporary server-side encrypted session, the AI returns *untrusted* proposal JSON, and DOT runs the existing AM-A geometry/teaching validator and human review gate before temporary preview.
3. **Do not promise arbitrary-topic quality:** prior restricted Gemini→DOT trials proved the transport but showed limited object recognizability. BYOK allows asking, not guaranteed accurate visuals.
4. **No silent paid fallback** or unrestricted provider endpoints. Owners must check the provider account's current free-tier eligibility, model access, terms and quotas. BYOK does not make an API free.

## Implemented in R4A

| File | Responsibility |
| --- | --- |
| `lib/byokPolicy.ts` | exact-field provider/model/key input, strict topic validation, absolute/idle/usage bounds, HTTPS same-origin policy, `__Host-` Secure/HttpOnly/SameSite=Strict cookie configuration |
| `lib/byokSessionCrypto.ts` | Node AES-256-GCM encryption with 96-bit random IV and authenticated session/provider/model AAD; 256-bit opaque tokens; SHA-256 verifier-only record; time checks and TTL calculation |
| `lib/byokStoreContract.ts` | interface for durable atomic storage, per-session quota and single in-flight lease, server-side revocation; deliberately no production backend |
| `tests/v1R4aByokSecurityFoundation.test.ts` | 17 offline tests across integrity, non-network, expiration, origin, cookies, plaintext absence and strict allowlists |

### Fixed initial policy — tentative until user testing

- **Provider:** Gemini only. Future adapters are separate, independently reviewed modules; never accept user-configured model base URLs.
- **Model allowlist:** `gemini-3.5-flash-lite` only in R4A. Availability and billing eligibility must be rechecked before real provider connections.
- **Hard absolute expiry:** 30 minutes from initial connect; never extend by activity.
- **Idle expiry:** 15 minutes after last authorized use.
- **Generation attempts per connection:** 10 maximum; provider failures still consume an attempt.
- **Concurrency:** 1 active generation per session, enforced by the *future atomic store*.
- **Topic limit:** 120 characters; response size target at most 24KB (enforced only at the *future adapter*).
- **No key persistence:** plaintext credential never goes to localStorage, sessionStorage, browser console, server logs, scene JSON, URL/query strings, or database. Server-side AES-GCM encrypted record is eligible for a TTL store.
- **Cookie:** `__Host-dot-byok`, `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, host-only, session cookie; generated bearer value is not stored in the record. Server expiry and revocation are authoritative, not tab closure or cookie deletion.
- **Disconnect:** future API must delete the server record and clear cookie. Disconnect does not revoke the key at the provider.
- **Request limits:** app quota is *in addition to* provider quotas and does not prevent charges on billable keys; provider spending caps and free-plan restrictions are external.

## Security threat model

**Assets:** user-provided provider key, JWT/cookie-equivalent bearer session, DOT generated topic and AI proposal, project scene, credentials used to encrypt stored keys.

**Threats addressed by R4A building blocks:**
- browser token leaked via JavaScript: HttpOnly cookie config is specified;
- credential disclosure from session DB snapshot: AES-GCM encrypted record and one-way token verifier;
- swapped/tampered ciphertext or session mix-up: GCM authentication tag + bound associated data;
- idle, absolute and generation-budget expiry: pure state/clock rules;
- cross-site credential actions: exact HTTPS Origin and Fetch Metadata policy;
- SSRF and unexpected billing from arbitrary URLs/models: fixed allowlist, no user endpoints;
- accidental provider requests during planning: no fetch, API routes, actual store or new UI.

**NOT addressed yet (release blockers):**
- an installed shared, durable, atomic TTL store (serverless memory Maps are not valid);
- server-side secret/key management, rotation and incident handling;
- actual Origin/CSRF enforcement in a live route, HTTP body size limits and cookie issuance;
- production authenticated user/abuse control, global anti-spam limits and cost protection;
- independent browser/site authentication and denial of access to unapproved visitors;
- complete logging redaction, backups/retention review and provider data-processing disclosures;
- rate-limited Gemini adapter and AM-A JSON proposal integration;
- UX for connecting/disconnecting and showing remaining time/attempts;
- browser/mobile/accessibility review and possible unfinished Next dev overlay issue.

**Important:** No production credential route should be introduced until a real atomic store and trusted hosting secret are configured and tested. A dev-only Map is not a substitute; a stateless encrypted token containing the raw provider key is **not** allowed either. No automatic auto-renew of sessions.

## End-to-end intended session lifecycle (future R4B+)

```text
Browser HTTPS POST /api/byok/connect (body has provider/model/key)
  -> Origin + CSRF + payload + abuse checks, restricted hosting
  -> issue 256-bit random bearer cookie over TLS
  -> AES-GCM encrypt key (server-held 32-byte master key, never client-side)
  -> atomic TTL store: verifier hash + encrypted record (max 1800s)
  -> drop plaintext request body / no logs
Browser POST /api/byok/generate (topic only)
  -> exact Origin/cookie + encrypted record lookup
  -> atomic reserve: not expired, not busy, below quota
  -> controlled server-side request to one approved provider URL/model
  -> size/time/billing limits, validate untrusted AM-A proposal
  -> return read-only review-required proposal, never provider key
  -> release reservation in finally; do not refund quota
Browser explicitly approves temporary DOT preview
  -> existing validation + preview safeguards, no automatic scene save
Browser POST /api/byok/disconnect or deadline reached
  -> revoke/delete server record + clear cookie
```

The current AM-A validator is **not** replaced by R4A. Its 24KB bounded text and strict geometry compilation remain a separate gate. No model-generated HTML/SVG/code is accepted.

## Next checkpoints

- **R4B — Durable storage & credential backend:** deployable encrypted record store with atomic lease/quota, secrets manager, HTTPS-only connect/status/disconnect APIs, immediate revocation and security regression tests. Introduce no open public URL until reviewed.
- **R4C — Gemini adapter:** fixed model, bounded usage, provider-error handling, AM-A validation, review-only temporary preview; no save/apply before explicit student approval.
- **R4D — UX:** compact optional Connect AI dialog; show remaining connection time, quota, disconnected state, free-tier/billing/privacy warning; never return the key to the browser.
- **R4E — Private deployment:** verify host-level gate + API abuse controls + logged-out access denial across all routes and assets, then mobile/desktop QA.

## Verification on Windows

Stop Next development/production servers before the build. Run:

```powershell
git fetch origin
git switch --track origin/feature/v1-r4a-byok-security-foundation
git status
npx vitest run tests/v1R4aByokSecurityFoundation.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

If `.next/dev/types` contains stale corrupted generated files (same issue observed in R2), stop all Next processes, delete *only* `.next`, then rerun `npm run build` and `npx tsc --noEmit`. Do **not** edit the Next-generated TypeScript.

**Exit criterion:** focused/whole test, typecheck, lint and build pass; no regression to R2 `smoke:v1`; no BYOK HTTP route yet; real user keys are never requested for this phase.

## References (reviewed 2026-10-28)

- Google Gemini API security: https://ai.google.dev/gemini-api/docs/api-key
- Gemini model availability: https://ai.google.dev/gemini-api/docs/models
- OWASP session-management guidance: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html

No real credentials are included in this document or in tests.
