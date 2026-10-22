# E4-B3C-Q — Track A Private Local Runner, OFFLINE REHEARSAL ONLY

**Date:** October 22, 2026  
**Status:** IMPLEMENTED, LOCAL GREEN VERIFICATION PENDING. NO REAL GEMINI KEY OR NETWORK TRAFFIC.  
**Branch:** `feature/e4b3c-q-track-a-private-rehearsal`  
**Parent:** `95327be92809b8a2b26bebd17b76916fc20491c1` (P's single-call authorization design, which descends from formally accepted O). Last user-observed baseline: **2,974 passing tests across 183 files**.

## Purpose and authorization

The user explicitly approved proceeding with **Track A's private runner implementation, still without reading an API key or making the first real Gemini request**. This Q milestone implements a runnable private **offline rehearsal**, not a real call-capable host. It is a working CLI demonstration of the review/one-use order and the local replay behavior, not merely a document or a permission token. It cannot initiate provider traffic, access a real key, or unlock frozen N.

Changes restricted to four new files:

1. `lib/exploreGeminiTrackARehearsal.ts`: reusable run function composing the existing N offline request preview with O's offline OS-account-label and exclusive local reservation checks in a temporary folder.
2. `scripts/dot-gemini-track-a-rehearsal.mjs`: direct Windows/Linux/macOS Node command invoking the fixed Q suite via **already installed Vitest**; no new dependency, no user arguments, no port.
3. `tests/e4b3cQTrackARehearsal.test.ts`: 12 tests exercising success, replay denial, malformed/forged inputs, user-label mismatch, redaction, cleanup and zero network.
4. `docs/e4b3c-q-track-a-private-rehearsal.md`: this operational and security guide.

No previously accepted C–O module or tests, Next.js application route, real API key, shell profile, OS credential store, production ledger, shared database, remote Git settings, user account/billing configuration, deployment or public page is touched.

## What runs and what happens

`runGeminiTrackARehearsalOffline(input)` accepts **only** a strict four-field synthetic packet: an E-style reviewed request, fake project binding SHA-256 digest, caller-supplied OS username label, and explicit local clock value. It rejects any extra `apiKey`, consent flag, state-directory override, live transport switch or untrusted properties. No private key is read from the environment, credential manager, file or request.

It then:

1. Invokes frozen N `previewRestrictedGeminiSingleTrialOffline(wire)`, confirming canonical Gemini-shaped request JSON, the SHA-256 digest, model and bounded request parameters, with `dispatchAllowed:false`.
2. Invokes frozen O `reviewGeminiLocalTrialPreparationOffline` with `acknowledgement:"offline-preparation-only"`, `credentialPolicy:"do-not-load"`, `maxRequests:1`, a synthetic review window, and an exact current OS username label. This is account-label *consistency*, never strong identity.
3. Checks frozen O `describeGeminiCredentialBoundaryOffline()`: credential source still pending, `keyReadAllowed:false`, `credentialLoaded:false`, `dispatchAllowed:false`.
4. Creates a **new, random, disposable private scratch directory** in the local OS temporary directory. Does **not** accept a caller-provided storage path. Calls frozen O `reserveGeminiLocalTrialOnceOffline` twice for the same fake project digest: first succeeds locally; second is **blocked** as a replay. This demonstrates `O_CREAT|O_EXCL` collision, not Google-level spend control.
5. Deletes the scratch directory immediately after the rehearsal. If cleanup is uncertain, returns `blocked` and reports `scratchLedgerRemoved:false`. Scratch data is **not** preserved as a real one-use project reservation and is never to be used as one.
6. Returns only a redacted report: successful local claim/replay statuses and the always-false identity, durability, consent, secret, and dispatch flags. It never returns prompt/system instruction, request text, raw digests, OS account names, a key or actual provider usage.

**Critical limitation:** Running this CLI twice can succeed twice, by design, because each run creates/deletes its own scratch ledger. **That is safe for rehearsal but absolutely inappropriate as a real one-use spend control.** A future real runner must use a separately approved, persistent, access-controlled project state with no automatic ledger deletion/refund, and a trusted single-run authority. Never "upgrade" scratch-path behavior to real dispatch.

## Private CLI

On the project Windows PC (PowerShell), after selecting Q:

```powershell
git fetch origin
git switch --track origin/feature/e4b3c-q-track-a-private-rehearsal
git status

node scripts/dot-gemini-track-a-rehearsal.mjs
```

The CLI internally launches the installed local test runner on one fixed file with verbose output. Sample *format only* (not actual measured output yet):

```text
DOT AI — TRACK A PRIVATE REHEARSAL (SYNTHETIC ONLY)
No API-key read, no Gemini HTTP request, no persistent project ledger, no charge.
DOT_TRACK_A_OFFLINE {"label":"local-one-use-rehearsed","status":"track-a-offline-rehearsal-completed","initialLocalClaim":"recorded","localReplay":"blocked","scratchLedgerRemoved":true,"synthetic":true,"networkRequests":0,"credentialLoaded":false,"dispatchAllowed":false,"realDeveloperAuthenticated":false,"durableGlobalClaimVerified":false,"liveConsentVerified":false}
```

A negative-case report for an incorrect local operator label is also shown and must be blocked. This is fake self-contained test data; **do not provide credentials or actual Google project information** to run it.

## Full verification

```powershell
npx vitest run tests/e4b3cQTrackARehearsal.test.ts
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
```

**Predicted only, not yet user-observed:** Q focused **12/12** passing, full regression **2,986/2,986 tests in 184/184 files**, TypeScript, ESLint, Next.js production build, clean tracking branch. The accepted baseline remains 2,974/2,974 until the user supplies actual Q output. The Vitest CommonJS/ESM warning has been previously informational.

## Sensitive next stage: what is NOT authorized

The only future real-trial steps still gated by **a new scoped explicit user approval** are:

- Verifying the user's actual Google project, entitlement, quotas and exact billing tier under an authenticated session.
- Selecting/accessing a real API key or OS key store, configuring credentials, or exposing secrets to this assistant or GitHub.
- Creating a protected **non-disposable** one-use trial ledger with a real operator authentication/consent mechanism and auditing its persistence/crash semantics.
- Modifying N's two independent hard locks or wiring a live transport to a CLI/route.
- Executing even **one** live Google request or accepting any possible model costs, merging into `main` or publishing a deployment.

Track A may eventually support one **manually supervised** single-machine experiment if the user specifically accepts that bounded threat model, and only after the above project/price/request details have been explicitly approved. It does not and cannot provide production-scale cross-host security. Track B remains the future student-facing production design.

**Disposition: Q LOCAL REHEARSAL IMPLEMENTED, NEVER-LIVE, VERIFICATION PENDING; N AND ALL EARLIER FROZEN IMPLEMENTATIONS UNMODIFIED.**
