# E4-B3C-AA — Native Gemini Transport Preparation (Offline Only)

**Date:** October 25, 2026
**Branch:** feature/e4b3c-aa-gemini-native-transport-offline
**Parent:** E4-B3C-Z accepted, native CredRead format observation, commit bcdfa61c95e2f30eda63ed80dc8373e21803ab7b.
**Status:** WINDOWS OFFLINE VERIFICATION ACCEPTED on October 25, 2026; implementation frozen. Live transport remains permanently disarmed in AA; no real credential read or Google request.

## Purpose

The user approved preparing an isolated native Gemini API transport after their DOT AI Development Google AI Studio project was shown as Free tier, with Gemini 3.5 Flash-Lite project quotas visible, and a dedicated key was stored and format-read through Windows Credential Manager. They did NOT authorize another credential read for AA, a Google API request, an OS storage mutation, or billing.

Five NEW files only, without touching frozen C-Z code:

- lib/exploreGeminiAATransportPlan.mjs — keyless allowlisted REST envelope and strict synthetic response validator.
- scripts/dot-gemini-aa-transport.mjs — offline --status, --preview and --simulate commands; NO live command.
- scripts/dot-gemini-aa-native-transport.ps1 — native future HTTP/Windows CredRead source permanently guarded by an unconditional exit 0 at the beginning.
- tests/e4b3cAANativeTransportOffline.test.mjs — twenty offline tests.
- docs/e4b3c-aa-native-transport-offline.md — this runbook.

## Frozen trial contract

Google documents Gemini REST models.generateContent, authenticated with x-goog-api-key. Model: gemini-3.5-flash-lite. Endpoint: https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent.

Method POST, Content-Type application/json, one prompt: 'Explain photosynthesis to a student in exactly three short steps.' Output token cap 128; temperature 0; no tools, no streaming, no redirects, no retry or fallback, and a 15-second network timeout in future transport source. No project IDs, credentials, model choices, prompts or URLs are accepted as CLI parameters.

Google reference URLs:
- https://ai.google.dev/gemini-api/docs/api-key
- https://ai.google.dev/api/generate-content
- https://ai.google.dev/api
- https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite

## Security and explicit non-authorization

The AA native PowerShell file is SOURCE ONLY. It immediately prints DOT_AA_NATIVE_TRANSPORT_LOCKED_OFFLINE_NO_CREDENTIAL_NO_NETWORK and exits before compiling or invoking any native credential or HTTP code. Neither the AA Node CLI nor existing Next.js routes execute it. The future native C# body has a private method to call CredReadW, then one fixed HTTPS POST. That method is not called in AA; credentials are never accessed. In a future explicitly reviewed version, a managed header string would temporarily contain the key in local native process memory, but it would never go into Node, browser, Git, or printed logs.

AA status reports offlineOnly:true, transportArmed:false, secretStoreAccessed:false, realSendConsentVerified:false, oneUseAttemptReserved:false, providerRequests:0 and dispatchAllowed:false. Even a synthetic success is not Google authentication, project verification, free cost assurance, durable one-use enforcement or consent. The user's optional Windows ledger remains uninitialized and must not be implicitly created.

The native source below the lock has NOT been compiled/tested with live Windows credentials, TLS, the network, proxy policy, Google billing, actual response schema or provider quota. It is a preparation artifact, NOT permission or verified readiness to send. A one-request intended cap is not enforceable across repeated future process launches without a real durable reservation mechanism. Source lock removal and any actual credential access or live send require separately approved and reviewed milestones.

## Safe Windows verification — no credential or network

Run on the local Z branch:

~~~powershell
git fetch origin
git switch --track origin/feature/e4b3c-aa-gemini-native-transport-offline
git status
node scripts/dot-gemini-aa-transport.mjs --status
node scripts/dot-gemini-aa-transport.mjs --preview
node scripts/dot-gemini-aa-transport.mjs --simulate
npx vitest run tests/e4b3cAANativeTransportOffline.test.mjs
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
git status
~~~

Expected, not yet user verified: 20/20 AA tests; 3,168 passed plus 2 POSIX-only skipped across 194 files, typecheck/lint/build clean. All three AA commands must report providerRequests:0 and dispatchAllowed:false. The --preview JSON body and endpoint contain no secret. An occasional Vite configLoader warning is nonfatal if tests pass.

DO NOT attempt to run real transport code by modifying the top-of-file exit guard, compiling C# manually, sourcing/reflecting private methods, adding a --send flag or bypassing the separate approval gate. There is no authorized live command yet.

## What comes next

1. User verifies AA entirely offline and it is frozen.
2. Review a real one-use authorization/OS identity and credential-use flow without putting the key into the Node/browser environment. Address the user's choice to defer the optional persistent ledger explicitly rather than silently bypassing that limitation.
3. Audit and activate native source only in a separately approved change; validate provider model/key behavior and handle bounded response/redacted failures. Obtain new separate approval for one potentially billable request immediately before any send.

**No real Gemini request has been made. Existing accepted code C-Z remains untouched.**

## Windows acceptance — October 25, 2026

The user's Windows PowerShell transcript reported that the original AA focused and full suite had **one failure**, because a source check searched for LF-only `\nexit 0\n` against PowerShell script contents checked out with Windows CRLF. This was a test portability issue, not proof of actual dispatch: AA's native source kept the unconditional early `exit 0` and no provider transport was connected. The test was repaired on the existing AA feature branch in commit `848d07f7a26dfa484606e7d6445b58369b1c3213` to normalize both LF and CRLF before checking the early offline barrier. **Only the AA test file changed; native transport source did not change.**

The user then pulled that commit and reran the requested tests on their Windows computer. Directly observed results:

| Check | Verified result |
| --- | --- |
| Git pull | Fast-forwarded from `52d245e` to `848d07f`; only AA test file changed |
| Focused AA suite | **20/20 passed**; offline native exit barrier assertion green |
| Full `npx vitest run` | **194/194 files passed, 3,168 passed, 2 skipped (3,170 registered)** |
| Final `git status` | AA tracking branch synchronized, working tree clean |
| `npx tsc --noEmit`, `npm run lint`, `npm run build` | Previously passed on original AA source; not rerun after test-only compatibility fix |
| Key reads, Gemini provider requests | **None**; AA CLI remained offline and native transport stayed locked |

The Vite configLoader native compatibility warning was nonfatal; both test suites completed successfully. AA status, preview and synthetic simulation were already observed with `providerRequests:0`, `dispatchAllowed:false`, `secretStoreAccessed:false` and `transportArmed:false` in the earlier user transcript.

**Scoped acceptance:** Accept and freeze AA's offline request plan, keyless CLI, permanently unreachable future native transport source, and tests. The runnable native network path has not been activated, compiled against actual Windows credentials, or evaluated with Google; Google acceptance, real model access and project-specific cost are still unverified. Do not imply that fixed request count in source prevents repeat process invocations. The optional trial ledger remains deferred by the user. No authorization for any real key access or live send has been issued by acceptance.

**Latest accepted baseline:** 194/194 test files, 3,168 passed + 2 skipped, clean Git; prior TypeScript, lint and build green. No billable requests. Any activation or real credential use requires a separately approved, reviewed change and the actual request requires separate explicit consent.
