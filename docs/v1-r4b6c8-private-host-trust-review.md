# DOT AI R4B-6C8 — Private-Host Trust and Deployment Review (OFFLINE)

**Branch:** `feature/v1-r4b6c8-private-host-trust`  
**Based on:** `feature/v1-r4b6c7-authenticated-byok-preflight`  
**Status:** source committed, awaiting local tests/lint/types/build. **No Vercel deployment or application secrets were changed.**

## Evidence inherited from previous milestones

- R4B-6C7 verified by user: 231/231 files and **3,801/3,801 tests passed**, 2 skipped, lint/TypeScript/production build passed.
- `npm audit --omit=dev` reported **0 vulnerabilities**. Full `npm audit` still reported 16 moderate findings from development-only minimatch versions 3.1.5 and 10.2.6. Documented as still open in `docs/r4b6c7-minimatch-audit-triage-2026-11-02.md`. Do **NOT** apply `npm audit fix --force` or a blanket minimatch 11 override.
- Real local Neon operator check observed `revocationObserved:true`, `beforeCount:1`, `afterCount:0`. This proves SQL session-row deletion after logout, **not** actual captured-cookie replay.
- R4B-6C7 composition is dependency-injected and no Next.js `/api/byok/*` route exists.

## This milestone: code changes

1. `lib/dotPrivateHostNetworkTrust.ts` adds `makeDotTrustedNetworkResolver`, an offline server-only adapter for the **existing** `makeByokRateLimitGate`. An explicitly injected, separately reviewed host adapter must provide `DotVerifiedHostConnection` from **trusted platform connection metadata**. Without such evidence the resolver returns `null`. It validates IPv4/IPv6, canonicalizes IPv6 to avoid alternate-spelling quota evasion, and produces only `net_<HMAC-SHA256>`; the raw address never goes to Redis in this contract. It defensively copies the 32-byte server key. It does **not** read forwarding headers or add an actual host attester.
2. `lib/dotPrivateHostReleaseReadiness.ts` adds `reviewDotPrivateHost`, a **non-authoritative planning checklist**, not a runtime authorization gate. It records missing proofs for HTTPS origin, deployment-protection scope, bypass review, trusted network metadata, four separate server-only keys, production verified SQL login sessions, and independent production-grade Redis. It recognizes a **protected preview** using Vercel Standard Protection, but requires **All Deployments** protection for a proposal involving a production domain. In both cases, returned `byokRoutesEnabled`, `geminiDispatchEnabled`, `productionGoogleAuthEnabled` remain permanently false. The booleans supplied to the checklist **are declarations**, not cryptographically verified evidence.
3. `tests/v1R4b6c8HostNetworkTrust.test.ts` — **13** offline tests for synthetic trusted-connection metadata, tampered headers, absent/failing attestations, IP validation/canonicalization, secret mutation/rotation, zero-network behavior and integration with the existing fail-closed shared rate-limiter adapter.
4. `tests/v1R4b6c8HostReviewReadiness.test.ts` — **14** tests for preview-vs-production deployment protection, invalid origins, missing bypass review, missing auth/Redis/secret attestation and closed BYOK routes.

**No new npm packages, DB migrations, OAuth changes, Redis writes, API key capture, Gemini requests, browser controls or deployed endpoints.** `proxy.ts`, `lib/auth.ts` and `app/api/auth/[...all]/route.ts` are untouched.

## Critical trust boundary — never assume a request header is safe

A string named `X-Forwarded-For`, `X-Real-IP`, or `X-User` is NOT proof that the visitor is who they claim or that the network address is authentic. Even if your eventual edge provider rewrites a header, the operator must verify:

- No direct-to-origin ingress path bypasses the edge; the edge fully controls the forwarded network address and strips untrusted client values.
- The app is actually deployed behind that reviewed edge and its documented behavior applies to the exact deployment, domain and proxy topology.
- The injected `getVerifiedConnection` adapter obtains and attests the network metadata under that trust model; it must **never** simply wrap `request.headers.get('x-forwarded-for')` and mark it `verified:true`.
- Connection attestation failure or unexpected proxy topology denies BYOK rate-limit admission; no per-process fallback.
- HMAC secret used for network fingerprinting must be server-only and provisioned through the approved host secret store. The existing independent R4B6C7 abuse key can be used with **domain separation**; no extra client-visible key is necessary.

R4B-6C8 **does not** implement or attest the Vercel runtime adapter, so all hosted BYOK routes remain OFF.

## Vercel protected-preview proposal

Use a **separate DOT Vercel project / environment** rather than linking it accidentally to an existing unrelated app. Do not deploy until a specific project, Git ref and protected domain are reviewed.

- **Protection method**: Vercel Authentication (project/preview-level).
- **Protection scope**: Standard Protection is sufficient only for the **preview URL(s)** it covers. It does **not** secure an ordinary production domain. Vercel's official docs (last updated Jan 7, 2026) note that protecting production domains generally requires a paid plan with the required protection option.
- **Bypass review**: inspect Shareable Links, Protection Bypass for Automation, Deployment Protection Exceptions, and OPTIONS allowlists. Do not create public bypasses while DOT credentials are in review.
- **Trusted network identity**: Vercel's request-header docs state that it overwrites incoming `X-Forwarded-For` to prevent spoofing on the supported ingress; that statement still needs verified integration with the exact host/proxy deployment. The app will not simply trust a browser-supplied header.
- **Production auth**: DOT currently has `DOT_GOOGLE_AUTH_PRODUCTION_ENABLED=false`, and the real auth route uses `dotLocalGoogleAuthStatus().ready` with `NODE_ENV=development`. A protected deployment alone does **not** enable sign-in, nor does it authorize BYOK.
- **Storage**: use a separate production-reviewed Redis DB / service, not `dot-byok-scratch`, and approved TLS Neo/SQL. Never paste tokens or secrets into ChatGPT or commit them to Git.

A preview can be used for future offline UI inspection before authorization is enabled, but **cannot** provide the full BYOK flow with the current hard production deny. Those controls require a separately approved release.

## Local Windows PowerShell verification

From the existing `dot-ai-stable` checkout:

```powershell
git status --short
git fetch origin
git switch --track origin/feature/v1-r4b6c8-private-host-trust
git branch --show-current

npx vitest run tests/v1R4b6c8HostNetworkTrust.test.ts tests/v1R4b6c8HostReviewReadiness.test.ts tests/v1R4b6c7AuthenticatedByokHost.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
npm audit
git status --short
```

**Expected focused:** 46 passing tests (13 + 14 + 19).  
**Projected full:** 232 files / **3,828 passed + 2 skipped**. This prediction is not verification. `npm audit` may still report the documented minimatch development-tooling advisory, while `npm audit --omit=dev` should remain clear pending fresh scan.

## Release checklist still blocking any real BYOK trial

1. Verify Vercel project + preview protection state and all bypass controls directly in the deployment dashboard; no public hosting assumptions.
2. Audit an actual trusted-edge network attribution adapter, including spoofing, hop topology and direct-origin bypass tests.
3. Review and provision four independent 32-byte server-only secrets in a secret manager.
4. Approve production Better Auth login with a separate production SQL database and suitable Google OAuth callback.
5. Verify a separate production-grade Upstash session/limiter configuration, atomic behavior, failures and data expiration.
6. Complete stale-cookie replay verification and real host review.
7. Explicit owner/operator approval to install `/api/byok/*` routes, process personal Gemini API keys and dispatch requests.

## Source documentation

- Vercel Deployment Protection (Jan 7, 2026): https://vercel.com/docs/deployment-protection
- Vercel request headers / overwriting incoming X-Forwarded-For: https://vercel.com/docs/headers/request-headers
- Vercel protection bypass methods (Jan 28, 2026): https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection
