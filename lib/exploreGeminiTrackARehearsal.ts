import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import { previewRestrictedGeminiSingleTrialOffline } from "@/lib/exploreGeminiSingleTrialAdapter";
import {
  describeGeminiCredentialBoundaryOffline,
  reserveGeminiLocalTrialOnceOffline,
  reviewGeminiLocalTrialPreparationOffline,
} from "@/lib/exploreGeminiLocalTrialSafeguards";

/**
 * E4-B3C-Q private Track A rehearsal. This is deliberately NOT the live
 * runner: it never obtains a key, accepts live consent, calls fetch, or
 * invokes the frozen N adapter's dormant dispatch method.
 *
 * An ephemeral scratch ledger rehearses a single exclusive-create followed
 * by replay denial. It is deleted after the rehearsal. Never use it as the
 * real, irrevocable attempt ledger or as authorization for an API call.
 */
export interface GeminiTrackARehearsalInputV1 {
  readonly wire: GeminiNativeTrialWireReviewV1;
  readonly projectBindingDigest: string;
  readonly expectedOsUsername: string;
  readonly nowEpochMs: number;
}

export type GeminiTrackARehearsalReportV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly initialLocalClaim: null;
      readonly localReplay: null;
      readonly synthetic: true;
      readonly networkRequests: 0;
      readonly credentialLoaded: false;
      readonly dispatchAllowed: false;
      readonly realDeveloperAuthenticated: false;
      readonly durableGlobalClaimVerified: false;
      readonly liveConsentVerified: false;
      readonly scratchLedgerRemoved: boolean;
    }
  | {
      readonly status: "track-a-offline-rehearsal-completed";
      readonly reason: null;
      readonly initialLocalClaim: "recorded";
      readonly localReplay: "blocked";
      readonly synthetic: true;
      readonly networkRequests: 0;
      readonly credentialLoaded: false;
      readonly dispatchAllowed: false;
      readonly realDeveloperAuthenticated: false;
      readonly durableGlobalClaimVerified: false;
      readonly liveConsentVerified: false;
      readonly scratchLedgerRemoved: true;
    };

function plainRecord(input: unknown): Record<string, unknown> | null {
  if (input === null || typeof input !== "object" || Array.isArray(input)) return null;
  const proto: unknown = Object.getPrototypeOf(input);
  if (proto !== Object.prototype && proto !== null) return null;
  return input as Record<string, unknown>;
}

function denied(
  reason: string,
  scratchLedgerRemoved = true,
): GeminiTrackARehearsalReportV1 {
  return {
    status: "blocked", reason,
    initialLocalClaim: null, localReplay: null,
    synthetic: true, networkRequests: 0, credentialLoaded: false,
    dispatchAllowed: false, realDeveloperAuthenticated: false,
    durableGlobalClaimVerified: false, liveConsentVerified: false,
    scratchLedgerRemoved,
  };
}

/**
 * Performs an ACTUAL local-only rehearsal of the frozen N preview and O
 * single-use filesystem collision. Input is only a synthetic, exact-shape
 * packet. The same caller-provided project digest is never treated as proof
 * of a real Google project or account.
 */
export function runGeminiTrackARehearsalOffline(
  input: GeminiTrackARehearsalInputV1,
): GeminiTrackARehearsalReportV1 {
  try {
    const packet = plainRecord(input);
    if (!packet || Object.keys(packet).length !== 4 ||
      !["wire", "projectBindingDigest", "expectedOsUsername", "nowEpochMs"]
        .every(key => Object.hasOwn(packet, key))) {
      return denied("Q_REHEARSAL_INPUT_REJECTED");
    }
    if (typeof packet.nowEpochMs !== "number" ||
      !Number.isSafeInteger(packet.nowEpochMs) ||
      packet.nowEpochMs < 1000 ||
      packet.nowEpochMs > Number.MAX_SAFE_INTEGER - 30_000) {
      return denied("Q_REHEARSAL_CLOCK_REJECTED");
    }

    const preview = previewRestrictedGeminiSingleTrialOffline(input.wire);
    if (preview.status !== "single-trial-preview-offline" ||
      preview.dispatchAllowed !== false || preview.synthetic !== true) {
      return denied("Q_REHEARSAL_WIRE_REJECTED");
    }
    const reviewed = reviewGeminiLocalTrialPreparationOffline({
      preview,
      projectBindingDigest: input.projectBindingDigest,
      expectedOsUsername: input.expectedOsUsername,
      requestedAtEpochMs: input.nowEpochMs - 1000,
      expiresAtEpochMs: input.nowEpochMs + 30_000,
      nowEpochMs: input.nowEpochMs,
      acknowledgement: "offline-preparation-only",
      credentialPolicy: "do-not-load",
      maxRequests: 1,
    });
    if (reviewed.status !== "local-intent-reviewed-offline" ||
      reviewed.dispatchAllowed !== false ||
      reviewed.realDeveloperAuthenticated !== false ||
      reviewed.liveConsentVerified !== false ||
      reviewed.credentialLoaded !== false) {
      return denied("Q_REHEARSAL_OPERATOR_OR_POLICY_REJECTED");
    }

    const boundary = describeGeminiCredentialBoundaryOffline();
    if (boundary.credentialLoaded !== false ||
      boundary.keyReadAllowed !== false ||
      boundary.dispatchAllowed !== false) {
      return denied("Q_REHEARSAL_CREDENTIAL_BOUNDARY_REJECTED");
    }

    // Every run gets a NEW disposable scratch folder, never a real project
    // reservation folder. No caller-controlled filesystem path is accepted.
    const scratchPath = mkdtempSync(join(tmpdir(), "dot-track-a-q-"));
    let success = false;
    let disposed = false;
    try {
      const initial = reserveGeminiLocalTrialOnceOffline(reviewed, scratchPath);
      const second = reserveGeminiLocalTrialOnceOffline(reviewed, scratchPath);
      success = initial.status === "local-reservation-recorded-offline" &&
        initial.localReservationRecorded === true &&
        initial.durableGlobalClaimVerified === false &&
        initial.dispatchAllowed === false &&
        second.status === "blocked" &&
        second.reason === "O_LOCAL_PROJECT_ALREADY_RESERVED" &&
        second.dispatchAllowed === false;
    } finally {
      // This is test-only disposable evidence. Never delete an ACTUAL
      // irreversible project-attempt record in a real trial runner.
      try {
        rmSync(scratchPath, { recursive: true, force: true });
        disposed = true;
      } catch {
        disposed = false;
      }
    }

    if (!disposed) return denied("Q_REHEARSAL_SCRATCH_CLEANUP_UNCERTAIN", false);
    if (!success) return denied("Q_REHEARSAL_ONE_USE_CHECK_FAILED");
    return {
      status: "track-a-offline-rehearsal-completed",
      reason: null, initialLocalClaim: "recorded", localReplay: "blocked",
      synthetic: true, networkRequests: 0, credentialLoaded: false,
      dispatchAllowed: false, realDeveloperAuthenticated: false,
      durableGlobalClaimVerified: false, liveConsentVerified: false,
      scratchLedgerRemoved: true,
    };
  } catch {
    // No thrown error text or user-supplied secret may be returned or logged.
    return denied("Q_REHEARSAL_UNAVAILABLE");
  }
}
