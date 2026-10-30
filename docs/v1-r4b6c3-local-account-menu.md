# DOT AI R4B-6C3 — Local Google Account Menu and Profile

## Scope / objective

Google OAuth was reported successful locally (2026-10-30), but callback redirects to `/explore`, and the existing `Sign out` control was only available on `/sign-in`. This milestone makes **My profile** and **Sign out** visible in DOT's shared navigation without changing Explore or Infographic visual engines, or enabling production authentication.

## Implementation

- `components/DotLocalAuthAvailability.tsx`: client availability context that defaults to `false`. Only accepts a boolean from a server component; no credentials/session data serialized.
- `app/layout.tsx`: calls `dotLocalGoogleAuthStatus().ready` on the server and passes only the boolean through the provider.
- `components/StudentNavigation.tsx`: shared student navigation becomes a client component; renders `DotLocalAccountMenu` **only** when the validated local auth gate is enabled. Covers Home, classic/adaptive Explore, classic/semantic Infographic.
- `components/DotLocalAccountMenu.tsx`: when signed in, initials avatar in navigation, with dropdown showing name/email, **My profile**, **Sign out**. When signed out, unobtrusive **Sign in** link. Shows loading state while validating session; Escape/outside click closes dropdown. Logout uses Better Auth `signOut` then refreshes current route; doesn't discard Explore learning state through a forced redirect.
- `app/profile/page.tsx` and `components/DotLocalProfile.tsx`: local-only account page; only displays verified Better Auth session name/email and sign-out action. When not signed in, only a generic sign-in link is rendered. No profile editing and no user API keys.
- `tests/v1R4b6c3AccountMenu.test.ts`: 13 **offline** tests around UI wiring, disabled state, route guard, and no credential/session storage.

**Production remains OFF.** `dotLocalGoogleAuthStatus` permits only `NODE_ENV=development`, explicit `DOT_GOOGLE_AUTH_ENABLED=true`, validated local origin, Google client, Better Auth secret, and dedicated PostgreSQL URL. Its production-deny invariant is unchanged. Unauthenticated visitors can still use Explore and Infographic; the server does not serialize secrets or fetch a user profile into static markup. The menu obtains identity from Better Auth's validated client session endpoint.

## User verification — Windows 11 PowerShell

Current verified parent: `feature/v1-r4b6c2-security-updates`, 225/225 files, 3,721 tests passed / 2 skipped, lint/build/tsc and npm audit (zero findings). User's login through Google callback reportedly succeeded, but account dropdown was absent by design.

```powershell
git status --short
git fetch origin
git switch --track origin/feature/v1-r4b6c3-account-menu
git branch --show-current

# Focused (13 new + 15 R4B6C2 + 14 R4B6C1) — expected 42
npx vitest run tests/v1R4b6c3AccountMenu.test.ts tests/v1R4b6c2LocalGoogleAuth.test.ts tests/v1R4b6c1GoogleAuthReadiness.test.ts
npm run lint
npm run build
npx tsc --noEmit
npx vitest run
npm audit
git status --short
```

**Projected full regression:** 226 test files, 3,734 pass and 2 skipped if no regressions. These are projections, not verified. No dependency updates or secret values are needed in this branch.

If git says the branch already exists, `git switch feature/v1-r4b6c3-account-menu`. Do not reset or stash `.env.local`.

Start a local dev server (stop an existing server first to ensure port 3000):

```powershell
npm run dev -- --hostname localhost --port 3000
```

`DOT_GOOGLE_AUTH_ENABLED=true` is needed in your **ignored** `.env.local`. Do not commit, paste, screenshot, or upload secrets. Go to `http://localhost:3000/explore`, verify initials avatar in upper-right menu; click to see Google account's name/email, **My profile** and **Sign out**. Open **My profile** at `http://localhost:3000/profile`, refresh, verify current user only. Sign out, confirm navigation shows **Sign in** link and `/profile` displays signed-out state. New incognito visitor should not see signed-in account data. Repeat on Home `/`, adaptive Explore `/explore?experience=adaptive` and Infographic `/infographic`. Guest Explore remains usable.

**Sensitive QA:** Do not include screenshots of a session cookie, Google OAuth codes, Neon credentials or access/refresh tokens. Name/email in screenshots can be blurred.

## Still out of scope

- Protected Google user identity binding into the BYOK host, live encrypted Gemini key collection, and production deployment; all remain disabled.
- Profile editing, saved lessons, uploading avatars, revoking other sessions or deleting an account.
- User-only authorization for any other APIs; page login by itself is not an authorization boundary for future sensitive requests.
