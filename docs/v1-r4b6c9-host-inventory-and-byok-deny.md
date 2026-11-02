# DOT AI — R4B-6C9 Protected Hosting Inventory + Reserved BYOK Route Denial

**Branch**: `feature/v1-r4b6c9-byok-route-deny`  
**Base**: `feature/v1-r4b6c8-private-host-trust`  
**Status**: Code committed, **not yet tested on Windows**. No new deployment or host settings changed.

## Inherited verification

User supplied R4B-6C8 Windows terminal results:
- **233 test files passed**, **3,828 passed / 2 skipped**; focused 46/46.
- ESLint/TypeScript/build passed, `npm audit --omit=dev` 0 vulnerabilities.
- Existing full npm audit development-tooling `minimatch` issue remains separately documented, not resolved.

## Read-only Vercel inventory (2026-11-02)

Using the connected authenticated Vercel integration and explicit ForkBit team scope, the visible project list contains **only `learntranslate`**. **No DOT AI Vercel project was found.** This is limited to the accessible team's project inventory as returned by the connector; it is not an assertion about other accounts or unconnected teams.

**No DOT project was created, linked, deployed, or configured in this milestone.** The existing LearnTranslate project was not modified.

For a future private trial, create a **separate** Vercel project linked specifically to the DOT repository, then independently review deployment protection, shareable bypasses, Google OAuth production configuration, secrets, and trusted edge attribution. Never assume LearnTranslate's configuration protects DOT. Automatic Git deployments could publish an unprotected preview: review project protection *before* importing or activating secret-bearing routes.

## R4B-6C9 implementation

1. `lib/dotByokRouteReservation.ts`: a dependency-free hard deny function for the entire reserved `/api/byok` and `/api/byok/*` path family. Canonicalizes case, path separators and up to four rounds of URL decoding; rejects malformed/ambiguous input, including excess percent encodings. There is **no environment flag** to enable the route.
2. `proxy.ts`: runs this reservation policy before the existing production preview-page guard and responds 404 with no-store headers if reserved. It does **not** import BYOK HTTP handlers, trust browser identity headers or authorize provider access. Homepage, offline Explore, sign-in/profile, and regular routes are unaffected.
3. `tests/v1R4b6c9ByokRouteReservation.test.ts`: **9** offline tests for normal and encoded BYOK paths, bypass attempts, non-BYOK paths, existing local auth policy and no route activation.

This is **defense in depth**. There are still no `app/api/byok/*` routes; each eventual handler would also require independent host session verification, origin checks, encryption and shared abuse controls. Do not simply turn off this guard to enable a public BYOK feature.

## Windows 11 verification

```powershell
git status --short
git fetch origin
git switch --track origin/feature/v1-r4b6c9-byok-route-deny
git branch --show-current

npx vitest run tests/v1R4b6c9ByokRouteReservation.test.ts tests/v1R4b6c8HostNetworkTrust.test.ts tests/v1R4b6c8HostReviewReadiness.test.ts
npm run lint
npx tsc --noEmit
npm run build
npx vitest run
npm audit --omit=dev
git status --short
```

**Projected** focused **36** (9 + 13 + 14); full **234 files, 3,837 passing + 2 skipped**. This is a forecast; only the user's local run can confirm it.

If the local branch already exists, do not use `--track` again; run `git switch feature/v1-r4b6c9-byok-route-deny` and `git pull --ff-only` if already on the branch.

## Next external hosting decision

Before provisioning a Vercel project:
- Identify private *preview* project on ForkBit vs a separate team; confirm repository `Forkan01/dot-ai` and selected branch, no automatic public production release.
- Review available Vercel Authentication/deployment protection, preview protection, automation bypass/shareable links, and project domain. Actual access restrictions must be verified in Vercel, not merely asserted in a boolean checklist.
- Review trusted network attribution with the actual Vercel ingress; currently `getVerifiedConnection` is only an injected contract, not a deployed verified attester.
- Production Google/Better Auth remains hard OFF; a protected preview doesn't automatically grant database-backed sign-in.
- Provision a dedicated production-reviewed Upstash Redis service (not scratch) and four independent server-only 256-bit keys only after exact hosting trust boundary has been agreed.
- No live provider key intake or Gemini calls until explicit approval and full security verification.

**R4B-6C9 does not grant public authorization, collect credentials, or deploy anything.**
