/**
 * E4-B3C-V independent Windows ledger policy SNAPSHOT assessor.
 * Native evidence is untrusted. Nothing here permits secret reads, attempts
 * or provider dispatch. A matching DACL is not full effective-access proof.
 */
const NAMES = Object.freeze([
  "format", "ledgerState", "tokenSidObserved", "ntfsObserved",
  "aclReadable", "ownerMatchesTokenSid", "inheritanceProtected",
  "exactExpectedAllowlist", "broadAllowObserved",
]);

export function decodeNativeLedgerEvidence(candidate) {
  try {
    if (candidate === null || typeof candidate !== "object" ||
      Array.isArray(candidate)) return null;
    const proto = Object.getPrototypeOf(candidate);
    if (proto !== Object.prototype && proto !== null) return null;
    const props = Object.getOwnPropertyDescriptors(candidate);
    if (Object.keys(props).length !== NAMES.length ||
      !NAMES.every(k => Object.hasOwn(props, k) &&
        Object.hasOwn(props[k], "value"))) return null;
    const obj = Object.fromEntries(NAMES.map(k => [k, props[k].value]));
    if (obj.format !== "dot-v-native-ledger-audit-v1" ||
      !["not-initialized", "unsafe-target", "folder-observed"]
        .includes(obj.ledgerState) ||
      NAMES.slice(2).some(k => typeof obj[k] !== "boolean")) return null;
    return Object.freeze(obj);
  } catch {
    return null;
  }
}

function verdict(status, reason, data = null) {
  return Object.freeze({
    stage: "E4-B3C-V", status, reason,
    ledgerState: data?.ledgerState ?? "not-inspected",
    tokenSidObserved: data?.tokenSidObserved ?? false,
    ntfsObserved: data?.ntfsObserved ?? false,
    aclReadable: data?.aclReadable ?? false,
    ownerMatchesTokenSid: data?.ownerMatchesTokenSid ?? false,
    inheritanceProtected: data?.inheritanceProtected ?? false,
    exactExpectedAllowlist: data?.exactExpectedAllowlist ?? false,
    broadAllowObserved: data?.broadAllowObserved ?? false,
    windowsAclFullyVerified: false,
    operatorAuthenticated: false, freshOperatorChallengeVerified: false,
    credentialStoreConfigured: false,
    credentialLoaded: false, credentialReadAllowed: false,
    googleProjectVerified: false, billingVerified: false,
    consentForSpecificRequestVerified: false,
    globallyDurableOneUse: false,
    providerRequests: 0, dispatchAllowed: false,
  });
}

export function blockedVLedgerAudit(reason) {
  // No raw error, exception, path, project ID or SID may be used as reason.
  if (![
    "V_WINDOWS_ONLY", "V_PROBE_LAUNCH_OR_TIMEOUT", "V_PROBE_NONZERO",
    "V_PROBE_OUTPUT_UNAVAILABLE", "V_PROBE_OUTPUT_INVALID",
    "V_PROBE_SOURCE_UNAVAILABLE",
  ].includes(reason)) return verdict("blocked", "V_PROBE_OUTPUT_INVALID");
  return verdict("blocked", reason);
}

export function assessNativeLedgerEvidence(candidate) {
  const value = decodeNativeLedgerEvidence(candidate);
  if (!value) return verdict("blocked", "V_NATIVE_EVIDENCE_INVALID");
  if (!value.tokenSidObserved) return verdict("blocked", "V_IDENTITY_UNAVAILABLE");
  if (value.ledgerState === "not-initialized") {
    if ([value.ntfsObserved, value.aclReadable,
      value.ownerMatchesTokenSid, value.inheritanceProtected,
      value.exactExpectedAllowlist, value.broadAllowObserved].some(Boolean)) {
      return verdict("blocked", "V_EVIDENCE_CONTRADICTORY");
    }
    return verdict("not-initialized", "V_LEDGER_NOT_INITIALIZED", value);
  }
  if (value.ledgerState === "unsafe-target") {
    if ([value.ntfsObserved, value.aclReadable,
      value.ownerMatchesTokenSid, value.inheritanceProtected,
      value.exactExpectedAllowlist, value.broadAllowObserved].some(Boolean)) {
      return verdict("blocked", "V_EVIDENCE_CONTRADICTORY");
    }
    return verdict("blocked", "V_LEDGER_UNSAFE_TARGET", value);
  }
  if (!value.ntfsObserved) return verdict("blocked", "V_NTFS_NOT_OBSERVED", value);
  if (!value.aclReadable) return verdict("blocked", "V_ACL_UNREADABLE", value);
  if (!value.ownerMatchesTokenSid) return verdict("blocked", "V_OWNER_MISMATCH", value);
  if (!value.inheritanceProtected) {
    return verdict("blocked", "V_ACL_INHERITANCE_UNPROTECTED", value);
  }
  if (value.broadAllowObserved) {
    return verdict("blocked", "V_BROAD_ALLOW_ACE", value);
  }
  if (!value.exactExpectedAllowlist) {
    return verdict("blocked", "V_EXPECTED_ACL_RULES_MISMATCH", value);
  }
  return verdict("policy-snapshot-matched",
    "V_READ_ONLY_SNAPSHOT_NOT_AUTHORIZATION", value);
}
