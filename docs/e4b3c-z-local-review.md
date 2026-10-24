# E4-B3C-Z — Local Credential Inspection Review

**Date:** October 24, 2026
**Branch:** feature/e4b3c-z-native-credential-read-review
**Parent:** Y documentation acceptance 54071614382f01afbe7d7f4a7d8f7ac6cf2be964.
**Status:** Source complete; user Windows tests pending.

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
