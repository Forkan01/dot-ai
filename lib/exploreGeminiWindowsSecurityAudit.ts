/**
 * E4-B3C-T — Windows-specific, READ-ONLY security evidence assessment.
 *
 * An observed Windows token SID is not a fresh user-presence challenge.
 * A sampled folder DACL is not an authenticated, crash-durable one-use
 * authority and cannot prove the absence of other effective access.
 * This module NEVER reads secrets, obtains approval or dispatches traffic.
 */
export interface DotWindowsSecurityObservationV1 {
  readonly format: "dot-windows-audit-observation-v1";
  readonly identitySidObserved: boolean;
  readonly ledgerState: "not-initialized" | "folder-observed" | "unsafe-target";
  readonly aclReadable: boolean;
  readonly ownerMatchesCurrentSid: boolean;
  readonly aclInheritanceProtected: boolean;
  readonly broadWriteAllowObserved: boolean;
}

export type DotWindowsSecurityAuditV1 = {
  readonly stage: "E4-B3C-T";
  readonly status: "observed-offline" | "blocked";
  readonly reason: string | null;
  readonly osTokenSidObserved: boolean;
  readonly ledgerState: "not-initialized" | "folder-observed" |
    "unsafe-target" | "not-inspected";
  readonly aclReadable: boolean;
  readonly ownerMatchesCurrentSid: boolean;
  readonly aclInheritanceProtected: boolean;
  readonly broadWriteAllowObserved: boolean;
  readonly windowsAclVerified: false;
  readonly freshOperatorChallengeVerified: false;
  readonly operatorAuthenticated: false;
  readonly googleProjectVerified: false;
  readonly billingVerified: false;
  readonly liveConsentVerified: false;
  readonly credentialProvider: "windows-credential-manager-design-only";
  readonly credentialLoaded: false;
  readonly keyReadAllowed: false;
  readonly globallyDurableOneUse: false;
  readonly providerRequests: 0;
  readonly dispatchAllowed: false;
};

type LedgerState = DotWindowsSecurityAuditV1["ledgerState"];
type Details = Pick<DotWindowsSecurityAuditV1, "osTokenSidObserved" |
  "ledgerState" | "aclReadable" | "ownerMatchesCurrentSid" |
  "aclInheritanceProtected" | "broadWriteAllowObserved">;

const blank: Details = {
  osTokenSidObserved: false, ledgerState: "not-inspected",
  aclReadable: false, ownerMatchesCurrentSid: false,
  aclInheritanceProtected: false, broadWriteAllowObserved: false,
};

function report(
  status: DotWindowsSecurityAuditV1["status"],
  reason: string | null,
  details: Details = blank,
): DotWindowsSecurityAuditV1 {
  return {
    stage: "E4-B3C-T", status, reason, ...details,
    windowsAclVerified: false, freshOperatorChallengeVerified: false,
    operatorAuthenticated: false, googleProjectVerified: false,
    billingVerified: false, liveConsentVerified: false,
    credentialProvider: "windows-credential-manager-design-only",
    credentialLoaded: false, keyReadAllowed: false,
    globallyDurableOneUse: false, providerRequests: 0,
    dispatchAllowed: false,
  };
}

/** Used by the CLI when the Windows OS probe cannot be trusted or run. */
export function blockedWindowsSecurityAuditOffline(): DotWindowsSecurityAuditV1 {
  return report("blocked", "T_WINDOWS_PROBE_UNAVAILABLE");
}

/**
 * Interpret only a strict, redacted fixed-format observation. Reject accessors,
 * arbitrary fields, malformed output and all alleged authorization flags.
 * A positive observation remains explicitly not authorized to dispatch.
 */
export function assessWindowsSecurityObservationOffline(
  candidate: unknown,
): DotWindowsSecurityAuditV1 {
  try {
    if (candidate === null || typeof candidate !== "object" ||
      Array.isArray(candidate)) return report("blocked", "T_EVIDENCE_INVALID");
    const proto: unknown = Object.getPrototypeOf(candidate);
    if (proto !== Object.prototype && proto !== null) {
      return report("blocked", "T_EVIDENCE_INVALID");
    }
    const props = Object.getOwnPropertyDescriptors(candidate);
    const names = ["format", "identitySidObserved", "ledgerState",
      "aclReadable", "ownerMatchesCurrentSid",
      "aclInheritanceProtected", "broadWriteAllowObserved"];
    if (Object.keys(props).length !== names.length ||
      !names.every(key => Object.hasOwn(props, key) &&
        Object.hasOwn(props[key], "value"))) {
      return report("blocked", "T_EVIDENCE_INVALID");
    }
    const values = names.map(key => props[key].value as unknown);
    if (values[0] !== "dot-windows-audit-observation-v1" ||
      !["not-initialized", "folder-observed", "unsafe-target"]
        .includes(values[2] as string) ||
      [1, 3, 4, 5, 6].some(i => typeof values[i] !== "boolean")) {
      return report("blocked", "T_EVIDENCE_INVALID");
    }
    const [ , sid, state, read, owner, protectedAcl, broad] = values;
    const details: Details = {
      osTokenSidObserved: sid as boolean,
      ledgerState: state as LedgerState,
      aclReadable: read as boolean,
      ownerMatchesCurrentSid: owner as boolean,
      aclInheritanceProtected: protectedAcl as boolean,
      broadWriteAllowObserved: broad as boolean,
    };

    if (sid === false) return report("blocked", "T_NO_OS_SID_EVIDENCE", details);
    if (state === "not-initialized") {
      if (read !== false || owner !== false || protectedAcl !== false ||
        broad !== false) return report("blocked", "T_EVIDENCE_CONTRADICTORY");
      return report("observed-offline", "T_LEDGER_NOT_INITIALIZED", details);
    }
    if (state === "unsafe-target") {
      if (read !== false || owner !== false || protectedAcl !== false ||
        broad !== false) return report("blocked", "T_EVIDENCE_CONTRADICTORY");
      return report("blocked", "T_LEDGER_TARGET_UNSAFE", details);
    }
    if (read !== true) return report("blocked", "T_ACL_UNAVAILABLE", details);
    if (owner === false) {
      return report("blocked", "T_LEDGER_OWNER_MISMATCH", details);
    }
    if (broad === true) {
      return report("blocked", "T_BROAD_WRITE_ALLOW_OBSERVED", details);
    }
    if (protectedAcl === false) {
      return report("observed-offline", "T_INHERITED_ACL_UNVERIFIED", details);
    }
    return report("observed-offline", "T_ACL_SNAPSHOT_NEEDS_REVIEW", details);
  } catch {
    return report("blocked", "T_EVIDENCE_UNAVAILABLE");
  }
}

/**
 * Design contract only. Future separate authorization is required before
 * creating/reading any credential entry, prompting a native OS challenge,
 * changing ACLs, loading a secret, reserving a trial, or sending a request.
 */
export function describeWindowsCredentialBoundaryOffline(): {
  readonly proposedStore: "windows-credential-manager";
  readonly implementation: "design-only";
  readonly realOperatorChallengeImplemented: false;
  readonly keyReadAllowed: false;
  readonly credentialLoaded: false;
  readonly dispatchAllowed: false;
} {
  return {
    proposedStore: "windows-credential-manager",
    implementation: "design-only",
    realOperatorChallengeImplemented: false,
    keyReadAllowed: false, credentialLoaded: false,
    dispatchAllowed: false,
  };
}
