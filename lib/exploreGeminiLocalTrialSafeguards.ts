import { constants, closeSync, fsyncSync, lstatSync, openSync, realpathSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import type { GeminiSingleTrialPreviewV1 } from "@/lib/exploreGeminiSingleTrialAdapter";

/**
 * E4-B3C-O: local offline preparation only.
 * The OS account comparison is a consistency check, NOT cryptographic
 * authentication. A local file claim is NOT a global entitlement or permit.
 * No Gemini secrets, provider traffic, N-stage adapter or DOT route are used.
 */
const DIGEST = /^[a-f0-9]{64}$/;
const MAX_INTENT_AGE_MS = 10 * 60 * 1000;
const MODEL = "gemini-3.8-flash";

export interface GeminiLocalTrialPreparationInputV1 {
  readonly preview: GeminiSingleTrialPreviewV1;
  readonly projectBindingDigest: string;
  readonly expectedOsUsername: string;
  readonly requestedAtEpochMs: number;
  readonly expiresAtEpochMs: number;
  readonly nowEpochMs: number;
  readonly acknowledgement: "offline-preparation-only";
  readonly credentialPolicy: "do-not-load";
  readonly maxRequests: 1;
}

export type GeminiLocalTrialPreparationReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly projectBindingDigest: null;
      readonly requestDigest: null;
      readonly expiresAtEpochMs: null;
      readonly osAccountMatched: false;
      readonly realDeveloperAuthenticated: false;
      readonly credentialLoaded: false;
      readonly liveConsentVerified: false;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "local-intent-reviewed-offline";
      readonly reason: null;
      readonly projectBindingDigest: string;
      readonly requestDigest: string;
      readonly expiresAtEpochMs: number;
      readonly osAccountMatched: true;
      readonly realDeveloperAuthenticated: false;
      readonly credentialLoaded: false;
      readonly liveConsentVerified: false;
      readonly dispatchAllowed: false;
    };

export type GeminiLocalTrialClaimV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly projectBindingDigest: null;
      readonly localReservationRecorded: false;
      readonly realDeveloperAuthenticated: false;
      readonly durableGlobalClaimVerified: false;
      readonly credentialLoaded: false;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "local-reservation-recorded-offline";
      readonly reason: null;
      readonly projectBindingDigest: string;
      readonly localReservationRecorded: true;
      readonly realDeveloperAuthenticated: false;
      readonly durableGlobalClaimVerified: false;
      readonly credentialLoaded: false;
      readonly dispatchAllowed: false;
    };

function plain(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null
    ? value as Record<string, unknown> : null;
}
function exactly(record: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(record);
  return actual.length === keys.length &&
    keys.every(key => Object.hasOwn(record, key));
}
function safeTime(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) &&
    value >= 0 && value <= Number.MAX_SAFE_INTEGER;
}
function blockedIntent(reason: string): GeminiLocalTrialPreparationReviewV1 {
  return {
    status: "blocked", reason, projectBindingDigest: null,
    requestDigest: null, expiresAtEpochMs: null,
    osAccountMatched: false, realDeveloperAuthenticated: false,
    credentialLoaded: false, liveConsentVerified: false,
    dispatchAllowed: false,
  };
}
function blockedClaim(reason: string): GeminiLocalTrialClaimV1 {
  return {
    status: "blocked", reason, projectBindingDigest: null,
    localReservationRecorded: false, realDeveloperAuthenticated: false,
    durableGlobalClaimVerified: false, credentialLoaded: false,
    dispatchAllowed: false,
  };
}

/**
 * This compares the caller's selected local account label to the operating
 * system's currently running user. It does not authenticate a cloud account,
 * protect against an already-compromised local OS process or grant consent.
 */
export function reviewGeminiLocalTrialPreparationOffline(
  input: GeminiLocalTrialPreparationInputV1,
): GeminiLocalTrialPreparationReviewV1 {
  try {
    const data = plain(input);
    if (!data || !exactly(data, [
      "preview", "projectBindingDigest", "expectedOsUsername",
      "requestedAtEpochMs", "expiresAtEpochMs", "nowEpochMs",
      "acknowledgement", "credentialPolicy", "maxRequests",
    ])) return blockedIntent("O_INTENT_PACKET_INVALID");

    const preview = plain(data.preview);
    if (!preview || !exactly(preview, [
      "status", "reason", "requestDigest", "model", "outputCap",
      "timeoutMs", "dispatchAllowed", "synthetic",
    ]) || preview.status !== "single-trial-preview-offline" ||
      preview.reason !== null || preview.model !== MODEL ||
      !Number.isSafeInteger(preview.outputCap) ||
      (preview.outputCap as number) < 1 ||
      (preview.outputCap as number) > 128 ||
      preview.timeoutMs !== 5000 ||
      preview.synthetic !== true || preview.dispatchAllowed !== false ||
      typeof preview.requestDigest !== "string" ||
      !DIGEST.test(preview.requestDigest) ||
      typeof data.projectBindingDigest !== "string" ||
      !DIGEST.test(data.projectBindingDigest) ||
      !safeTime(data.requestedAtEpochMs) ||
      !safeTime(data.expiresAtEpochMs) ||
      !safeTime(data.nowEpochMs) ||
      data.requestedAtEpochMs > data.nowEpochMs ||
      data.nowEpochMs >= data.expiresAtEpochMs ||
      data.expiresAtEpochMs <= data.requestedAtEpochMs ||
      data.expiresAtEpochMs - data.requestedAtEpochMs > MAX_INTENT_AGE_MS ||
      data.acknowledgement !== "offline-preparation-only" ||
      data.credentialPolicy !== "do-not-load" ||
      data.maxRequests !== 1) return blockedIntent("O_INTENT_CONSTRAINT_REJECTED");

    const osUsername = userInfo().username;
    if (typeof data.expectedOsUsername !== "string" ||
      data.expectedOsUsername.length === 0 ||
      data.expectedOsUsername.length > 128 ||
      data.expectedOsUsername !== osUsername) {
      return blockedIntent("O_LOCAL_ACCOUNT_MISMATCH");
    }

    return {
      status: "local-intent-reviewed-offline", reason: null,
      projectBindingDigest: data.projectBindingDigest,
      requestDigest: preview.requestDigest,
      expiresAtEpochMs: data.expiresAtEpochMs,
      osAccountMatched: true,
      realDeveloperAuthenticated: false,
      credentialLoaded: false,
      liveConsentVerified: false,
      dispatchAllowed: false,
    };
  } catch {
    return blockedIntent("O_LOCAL_REVIEW_UNAVAILABLE");
  }
}

/**
 * Atomically create a tombstone, never remove it and never automatically
 * retry. This is only a SAME-MACHINE, SAME-DIRECTORY local proof of a
 * one-use file reservation. It is not global Google-project uniqueness.
 *
 * The caller must supply an existing, privately controlled local directory.
 * Windows NTFS ACLs are not evaluated: operator must separately secure it.
 * Networked FS semantics, privileged mutation and directory replacement
 * are not covered. Never put this directory in the Git repository.
 */
export function reserveGeminiLocalTrialOnceOffline(
  review: GeminiLocalTrialPreparationReviewV1,
  stateDirectory: string,
): GeminiLocalTrialClaimV1 {
  try {
    const packet = plain(review);
    if (!packet || !exactly(packet, [
      "status", "reason", "projectBindingDigest", "requestDigest",
      "expiresAtEpochMs", "osAccountMatched",
      "realDeveloperAuthenticated", "credentialLoaded",
      "liveConsentVerified", "dispatchAllowed",
    ]) || packet.status !== "local-intent-reviewed-offline" ||
      packet.reason !== null || packet.osAccountMatched !== true ||
      packet.realDeveloperAuthenticated !== false ||
      packet.credentialLoaded !== false ||
      packet.liveConsentVerified !== false ||
      packet.dispatchAllowed !== false ||
      typeof packet.projectBindingDigest !== "string" ||
      !DIGEST.test(packet.projectBindingDigest) ||
      typeof packet.requestDigest !== "string" ||
      !DIGEST.test(packet.requestDigest) ||
      !safeTime(packet.expiresAtEpochMs)) {
      return blockedClaim("O_LOCAL_CLAIM_PREPARATION_INVALID");
    }

    if (typeof stateDirectory !== "string" ||
      !isAbsolute(stateDirectory) || stateDirectory.length > 1024) {
      return blockedClaim("O_LOCAL_STATE_DIRECTORY_INVALID");
    }
    const statePath = resolve(stateDirectory);
    const dirStat = lstatSync(statePath);
    if (!dirStat.isDirectory() || dirStat.isSymbolicLink() ||
      realpathSync.native(statePath) !== statePath ||
      (process.platform !== "win32" && (dirStat.mode & 0o077) !== 0)) {
      return blockedClaim("O_LOCAL_STATE_DIRECTORY_UNSAFE");
    }

    // Identical project keys map to an identical file across local invocations.
    // O_EXCL is the local atomic collision gate, not the contents of the file.
    const claimPath = join(statePath, `${packet.projectBindingDigest}.trial-reserved`);
    const flags = constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL |
      (constants.O_NOFOLLOW ?? 0);
    let fd: number;
    try {
      fd = openSync(claimPath, flags, 0o600);
    } catch (error) {
      if (error instanceof Error && "code" in error &&
        (error as NodeJS.ErrnoException).code === "EEXIST") {
        return blockedClaim("O_LOCAL_PROJECT_ALREADY_RESERVED");
      }
      return blockedClaim("O_LOCAL_RESERVATION_UNCERTAIN");
    }

    try {
      // A created claim is never deleted automatically even on uncertain I/O.
      const record = JSON.stringify({
        version: 1,
        projectBindingDigest: packet.projectBindingDigest,
        requestDigest: packet.requestDigest,
        status: "reserved-offline-never-dispatched",
      });
      writeFileSync(fd, `${record}\n`, "utf8");
      fsyncSync(fd);
    } catch {
      return blockedClaim("O_LOCAL_RESERVATION_UNCERTAIN");
    } finally {
      closeSync(fd);
    }

    return {
      status: "local-reservation-recorded-offline", reason: null,
      projectBindingDigest: packet.projectBindingDigest,
      localReservationRecorded: true, realDeveloperAuthenticated: false,
      durableGlobalClaimVerified: false, credentialLoaded: false,
      dispatchAllowed: false,
    };
  } catch {
    return blockedClaim("O_LOCAL_RESERVATION_UNAVAILABLE");
  }
}

/**
 * Document the credential boundary without reading/injecting an API key.
 * A future separately authorized local host will need an OS-protected key
 * source and a short-lived in-memory lease after a trusted one-use claim.
 */
export function describeGeminiCredentialBoundaryOffline(): {
  readonly credentialSource: "external-local-host-pending";
  readonly credentialLoaded: false;
  readonly keyReadAllowed: false;
  readonly dispatchAllowed: false;
} {
  return {
    credentialSource: "external-local-host-pending",
    credentialLoaded: false, keyReadAllowed: false, dispatchAllowed: false,
  };
}
