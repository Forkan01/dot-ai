# E4-B3C-R — Persistent Same-Machine Trial Ledger (LIVE GEMINI STILL LOCKED)

**Date:** 2026-10-22  
**Status:** IMPLEMENTATION COMMITTED, LOCAL VERIFICATION PENDING; LIVE GOOGLE KEY ACCESS AND API DISPATCH NOT AUTHORIZED.  
**Branch:** `feature/e4b3c-r-persistent-local-ledger`  
**Immutable accepted parent:** E4-B3C-Q acceptance `d51c7e82e6dafbf030215194a3fff27b7a57e285`. Last verified baseline: **2,986/2,986 Vitest tests in 184 files**, TypeScript, build and post-fix lint green.

## 1. Exact approval and scope

The user said **"ok, do it"** after discussing conversion of the Track A local rehearsal into a more controlled private experiment. That authorizes this isolated implementation of **persistent local one-use attempt state and a no-key operator-facing status/initialization CLI**, without changing accepted/frozen source or executing a billable request. No specific Google project, prompt, current billing tier, key source, acceptable maximum spend or concrete one-request consent was provided, so credential access and real provider dispatch remain blocked.

Exactly FOUR new paths are added:

1. `lib/exploreGeminiPersistentLocalLedger.ts`: genuine exclusive-create, non-disposable filesystem spent-before-send record and read-only status inspection.
2. `scripts/dot-gemini-ledger-status.mjs`: explicit operator command to inspect or initialize a fixed directory under their home; **does not reserve an attempt**, read a credential, run Gemini or accept a project name.
3. `tests/e4b3cRPersistentLocalLedger.test.ts`: 17 safety/persistence tests (2 POSIX-only skips on Windows), including a separate Node process observing a consumed record.
4. `docs/e4b3c-r-persistent-local-ledger.md`: this implementation and verification guide.

No previously accepted C–Q module, tests or docs are modified. No DOT web route/UI, dependency, app config, Git main branch, browser state, cloud project, external storage, shared secret, API model billing or deployment is changed.

## 2. What is genuinely new compared with the Q rehearsal

Q deliberately used **disposable scratch files**, so every run could succeed again. R introduces the **non-disposable same-machine attempt ledger primitive** that a future, separately approved *trusted local host* could use. Its file name is deterministically derived from a 64-character SHA-256 **project-binding digest**, and a separate exact request SHA-256 digest is written **only after** exclusive file creation.

- `inspectGeminiLocalAttemptOffline(binding, root)`: checks the fixed-shape two-field binding, requires a pre-existing absolute directory **outside the Git checkout**, rejects symlinked or noncanonical roots, enforces owner-only directory mode and owner UID on POSIX, and checks the project spent marker *without changing files*. It reports `available-offline`, `consumed-offline` or `blocked`.
- `reserveGeminiLocalAttemptOffline(binding, root)`: requires an available root, opens `<project-digest>.attempt-spent` with `O_CREAT | O_EXCL | O_WRONLY | O_NOFOLLOW` where supported, writes only digests plus `outcome:"spent-before-any-send"`, and flushes the file. Already-present, partial or corrupt markers block a repeat. Uncertain failures **never refund an attempt**; nothing is automatically deleted. Any possible claim is treated as consumed before any future live call.
- The operator CLI defaults to **no action unless `--status` or `--init` is specified**. Its fixed directory is `~/.dot-ai-gemini-trial-ledger`. `--status` only inspects and prints an allowlisted, redacted diagnostic; `--init` deliberately creates an **empty** local state directory with requested owner-only POSIX mode, never a provider authorization, real project claim or Google API key. Neither operation can issue HTTP.

A test spawns a *separate Node process* after reservation to demonstrate that the marker is recognized by ordinary OS-exclusive-create behavior across process lifetimes. All test reservation files are in disposable **test-only** OS temporary directories, not the real home ledger. Any future real operation must leave actual spent markers permanently intact.

## 3. Safety limits: this is not a trusted spend authority

**The R primitive is real filesystem persistence, but it is not real provider authorization.** The following remain deliberately unresolved and must not be implied by the filesystem tests:

- The caller can choose `projectBindingDigest` and `stateDirectory` when invoking the low-level module. A malicious caller can change these to bypass local uniqueness. The future secure host must own the verified project ID and **one fixed configured directory** and must not let client JSON control either.
- On Windows, Node `fs.mode` does **not** verify the actual NTFS DACL or protected local operator identity. **`windowsAclVerified:false` is always reported.** Initializing the directory does not establish that it is secure. A protected one-operator runner needs explicit Windows ACL or OS secret-store verification and a threat model/approval.
- This is **not global**, cross-machine or cloud-project-enforced one-shot control. Privileged tampering, file deletion, alternate local path, network share semantics and OS compromise are outside its guarantee.
- File `fsync` does not guarantee parent-directory metadata is fully crash-durable on every filesystem; Windows directory-fsync is not implemented. A sudden power loss may leave an uncertain state. A pending/uncertain attempt must be treated as potentially consumed, not retried.
- Merely printing a positive `available-offline` or `attempt-reserved-offline` receipt does NOT provide a trusted identity, user consent, available API key, approved project/budget or permission to call Google.
- Tests intentionally use synthetic digests. The CLI **cannot claim or refund** a real project attempt. No live model, pricing or billing is checked.

**All module and CLI results retain:** `operatorAuthenticated:false`, `globalOneUseVerified:false`, `credentialLoaded:false`, `dispatchAllowed:false`. The CLI reports `providerRequests:0`. Frozen N still has both source-level dispatch locks false. Any later real call needs a *new* explicitly approved local host, protected credentials, trust checks and consent; neither Q nor R opens such a path.

## 4. Commands for Windows PowerShell

From the DOT checkout:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-r-persistent-local-ledger
git status

node scripts/dot-gemini-ledger-status.mjs --status
npx vitest run tests/e4b3cRPersistentLocalLedger.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Optional later, explicit operator decision:** `node scripts/dot-gemini-ledger-status.mjs --init` creates a new empty home-folder ledger outside Git. It does **not** claim an attempt or enable Gemini, and it does **not** prove Windows NTFS ACL privacy. It is not needed to pass tests. Do not delete a real spent marker to retry a possibly sent request.

**Expected, not yet user observed:** R focused 17 tests total (15 on Windows with 2 POSIX-only marked skipped); full registered test count **3,003** across **185 test files**, with 2 platform skips on Windows. TypeScript, ESLint, Next.js build and Git should remain green. Do not count platform-specific skips as passed. If verification fails, change only R-stage files.

## 5. Before any actual Gemini call

The following remain **explicit separate authorizations and preflight requirements**, not technicalities to bypass:

1. User confirms their **actual Google project**, model availability, quota, billing tier, current costs and acceptable maximum *total* spend.
2. User approves exactly one safe, text-only DOT lesson prompt, fixed `store:false`, tools/stream/background disabled, 128 output tokens and no retries.
3. A **genuinely trusted local operator host** verifies Windows account permissions, pins the verified project binding and protected non-disposable state root, checks a real operator challenge/consent, and guards key access from an OS-protected source.
4. Only that host can obtain a short-lived key; credentials never appear in ChatGPT, GitHub, source, test fixture, CLI args, logs, public routes or a user-controlled config packet.
5. A future separately reviewed live adapter verifies protocol and request/response semantics under this exact account, marks attempt consumed before one possible POST, handles uncertain sends as spent and never retries.
6. The user gives **new express consent for the specific potentially billable request**, and authorizes any narrowly reviewed changes required to unlock N. No merge or deployment implied.

**Disposition: E4-B3C-R PERSISTENT LOCAL LEDGER IMPLEMENTED, LOCAL VERIFICATION PENDING; NO REAL GEMINI DISPATCH, AUTHENTICATION OR CREDENTIAL ACCESS.**
