# E4-B3C-Z — Local Credential Inspection Review

**Date:** October 24, 2026
**Branch:** feature/e4b3c-z-native-credential-read-review
**Parent:** Y documentation acceptance 54071614382f01afbe7d7f4a7d8f7ac6cf2be964.
**Status:** OFFLINE / KEYLESS STATUS / NONINTERACTIVE SAFETY VERIFICATION ACCEPTED October 24, 2026; source frozen. Interactive native vault inspection remains unexecuted and separately gated.

## Boundary

The user approved writing Z source, not running a real vault read. Existing Y code is frozen. The persistent local trial ledger remains intentionally uninitialized.

Z introduces three new code files plus this document: a native PowerShell inspector, a Node CLI, and twenty offline tests. The Node status mode is entirely keyless and does not inspect the vault. The native inspection mode is Windows-only, interactive, prompts for an exact confirmation, and is NOT run in tests. Native code checks the fixed Y entry in Windows Credential Manager without exporting, printing, hashing, or forwarding secret content. It frees the native allocation and attempts to erase its bounded credential blob copy. A format match is not proof that Google will accept the key.

## Safe initial Windows verification

Run only the commands below from the already synchronized Y checkout:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-z-native-credential-read-review
git status
node scripts/dot-gemini-z-credential.mjs --status
npx vitest run tests/e4b3cZNativeCredentialInspection.test.mjs
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

Expected, NOT yet user observed: 20 focused tests pass; 3,148 tests passed + 2 POSIX skips, 193 test files; lint, tsc, production build and Git clean. The status response MUST show not-inspected, Z_STATUS_NEVER_READS_CREDENTIALS, zero provider requests, and dispatchAllowed:false.

## Separate optional operator action — do not run during this verification

Only after fresh user approval, the interactive command is:

~~~powershell
node scripts/dot-gemini-z-credential.mjs --inspect-local-vault
~~~

This command touches the real Windows credential with CredReadW and therefore is NOT included in initial tests. It asks for CHECK DOT STORED KEY and then only reports a redacted success/failure; it never reveals the key or calls Gemini. The real native execution path has not yet been tested on the user's Windows device. Never paste vault material into logs or chats. A result does not authorize a later application key read or live provider call.

## Key restrictions and future work

Microsoft's CredReadW API returns a native allocation requiring CredFree: https://learn.microsoft.com/en-us/windows/win32/api/wincred/nf-wincred-credreadw
Credential struct: https://learn.microsoft.com/en-us/windows/win32/api/wincred/ns-wincred-credentialw
Windows Credential Manager is not Windows Hello or an operator authentication proof. Same-user processes and administrators present relevant threats. There is no network client, key export, Gemini integration, or billing operation in Z. A separate native transport host and distinct explicit approval for a potentially billable request would be required later.

**User's last verified baseline:** 3,128 passed, 2 skipped, 192 files. No real Z credential inspection or Gemini request has occurred.


## Windows verification and scoped acceptance — October 24, 2026

The user provided PowerShell output from the Z branch, confirming:

| Check | Verified result |
| --- | --- |
| Checkout | Z tracking branch, up to date with origin, clean worktree |
| `node scripts/dot-gemini-z-credential.mjs --status` | `not-inspected`, `Z_STATUS_NEVER_READS_CREDENTIALS`; vaultAccessPerformedDuringStatus:false, keyReturnedToNode:false, keyForwardedToApp:false, providerRequests:0, dispatchAllowed:false |
| Focused Z suite | 20/20 tests passed |
| `npx tsc --noEmit` | Passed |
| `npm run lint` | Passed |
| `npx vitest run` | 193/193 test files passed; 3,148 tests passed and 2 POSIX-only skipped (3,150 total registered) |
| `npm run build` | Next.js 16.3.5 compiled, TypeScript completed, 7/7 static pages generated |
| `git status` | Up-to-date Z branch and clean worktree |

The Vite `configLoader: native` output is a nonfatal future-compatibility warning; tests passed.

**Scope of acceptance:** These results verify only the keyless status path, static/native source contracts, CLI argument guard, noninteractive rejection and lack of provider dispatch in these tests. They do not demonstrate the native OS CredReadW path executing on the user's machine. No source or test changes accompany this documentation acceptance.

**Still NOT approved or performed:** the interactive `--inspect-local-vault` read, exposing key bytes to any application/client, Google authentication/HTTP calls, provider spending, OS operator authentication, any real quota usage, and initializing the optional Windows trial ledger. The user previously observed a successful Y credential write; Z's status intentionally does not re-check that write.

Do not execute `--inspect-local-vault` without separate deliberate approval; do not paste the key or store it in the repository/chat. A successful future format inspection would not authorize sending a Gemini request. Google API traffic remains zero and disabled.

**Accepted baseline: 3,148 passing, two skipped, 193 files; TypeScript, ESLint, build and Git clean.**
