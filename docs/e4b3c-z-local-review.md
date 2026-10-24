# E4-B3C-Z — Local Credential Inspection Review

**Date:** October 24, 2026
**Branch:** feature/e4b3c-z-native-credential-read-review
**Parent:** Y documentation acceptance 54071614382f01afbe7d7f4a7d8f7ac6cf2be964.
**Status:** Offline verification accepted on October 24, 2026. Separately user-approved native Windows credential inspection was subsequently executed with reported success; source frozen. No app-side key export, Google request, or provider authorization.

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


## Separately approved native Windows inspection observed — October 24, 2026

Following the earlier offline-only acceptance, the user explicitly approved running the native local read on their own Windows machine. Their PowerShell output confirms:

- `git pull --ff-only`: Already up to date. `git status`: correct Z branch, origin synchronized, clean worktree.
- `node scripts/dot-gemini-z-credential.mjs --inspect-local-vault`: launched the optional interactive mode.
- At the native prompt, the operator typed exactly `CHECK DOT STORED KEY`.
- Native fixed success marker appeared: `DOT_Z_FIXED_LOCAL_CREDENTIAL_FORMAT_OBSERVED`.
- Final report returned `status: native-inspection-reported`, `reason: Z_NATIVE_REPORTED_FORMAT_ONLY_NOT_AUTHORIZATION`, and `nativeCredentialFormatObserved: true`.
- The report explicitly kept `keyReturnedToNode:false`, `keyPrinted:false`, `keyForwardedToApp:false`, `keyValidatedByGoogle:false`, `providerRequests:0`, and `dispatchAllowed:false`.

**Scope of the observed success:** This is evidence of a completed native CredReadW retrieval-and-format-check of the stored fixed-target Windows Generic credential. The transcript does not reveal the credential or show any network call. The local native script attempts to clear its bounded OS-returned blob copy and calls CredFree; the log alone does not independently prove memory forensics outcomes or the stored secret's exact content.

**Still not established:** Google's acceptance of the credential, actual API entitlement, any user-authenticated Windows Hello challenge, identity/project/billing verification by the provider, one-request durability, permission for app-side key retrieval, or permission to send Gemini requests. No live HTTP request or billable action was taken. The optional trial ledger remains deferred by user choice.

**Z disposition:** Keep source/tests frozen; recognize the separately approved real native read as user-observed format-check success. Any next stage that makes credential content available to a native transport and any live Gemini request require their own explicit approval and reviewed guards. No unmasked credential may enter GitHub, browser code, chat or logs.

**Previous suite baseline unchanged:** 193 files, 3,148 passed, two skipped, TypeScript/lint/build passed. This record is documentation-only; no tests need repeat unless implementation changes.
