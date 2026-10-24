#!/usr/bin/env node
/**
 * E4-B3C-V: Windows read-only on-disk ledger policy observation.
 * No state changes, no keys or secrets, no network, no provider calls.
 * A matching ACL SNAPSHOT is not global authority or Windows authentication.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const script = resolve(dirname(fileURLToPath(import.meta.url)),
  "dot-gemini-v-ledger-audit.ps1");

function result(status, reason, observation = null) {
  return {
    stage: "E4-B3C-V", status, reason,
    ledgerState: observation?.ledgerState ?? "not-inspected",
    tokenSidObserved: observation?.tokenSidObserved ?? false,
    ntfsObserved: observation?.ntfsObserved ?? false,
    aclReadable: observation?.aclReadable ?? false,
    ownerMatchesTokenSid: observation?.ownerMatchesTokenSid ?? false,
    inheritanceProtected: observation?.inheritanceProtected ?? false,
    exactExpectedAllowlist: observation?.exactExpectedAllowlist ?? false,
    broadAllowObserved: observation?.broadAllowObserved ?? false,
    windowsAclFullyVerified: false,
    operatorAuthenticated: false,
    freshOperatorChallengeVerified: false,
    credentialStoreConfigured: false,
    credentialLoaded: false,
    credentialReadAllowed: false,
    googleProjectVerified: false,
    billingVerified: false,
    consentForSpecificRequestVerified: false,
    globallyDurableOneUse: false,
    providerRequests: 0,
    dispatchAllowed: false,
  };
}

function strictNativeObservation(value) {
  if (value === null || typeof value !== "object" ||
    Array.isArray(value)) return null;
  const keys = [
    "format", "ledgerState", "tokenSidObserved", "ntfsObserved",
    "aclReadable", "ownerMatchesTokenSid", "inheritanceProtected",
    "exactExpectedAllowlist", "broadAllowObserved",
  ];
  if (Object.keys(value).length !== keys.length ||
    !keys.every(k => Object.hasOwn(value, k)) ||
    value.format !== "dot-v-native-ledger-audit-v1" ||
    !["not-initialized", "unsafe-target", "folder-observed"]
      .includes(value.ledgerState) ||
    keys.slice(2).some(k => typeof value[k] !== "boolean")) return null;
  return value;
}

function assess(value) {
  if (!value) return result("blocked", "V_NATIVE_EVIDENCE_INVALID");
  if (value.tokenSidObserved !== true) {
    return result("blocked", "V_IDENTITY_UNAVAILABLE");
  }
  if (value.ledgerState === "not-initialized") {
    if ([value.ntfsObserved, value.aclReadable,
      value.ownerMatchesTokenSid, value.inheritanceProtected,
      value.exactExpectedAllowlist, value.broadAllowObserved].some(Boolean)) {
      return result("blocked", "V_EVIDENCE_CONTRADICTORY");
    }
    return result("not-initialized", "V_LEDGER_NOT_INITIALIZED", value);
  }
  if (value.ledgerState === "unsafe-target") {
    if ([value.ntfsObserved, value.aclReadable,
      value.ownerMatchesTokenSid, value.inheritanceProtected,
      value.exactExpectedAllowlist, value.broadAllowObserved].some(Boolean)) {
      return result("blocked", "V_EVIDENCE_CONTRADICTORY");
    }
    return result("blocked", "V_LEDGER_UNSAFE_TARGET", value);
  }
  if (!value.ntfsObserved) return result("blocked", "V_NTFS_NOT_OBSERVED", value);
  if (!value.aclReadable) return result("blocked", "V_ACL_UNREADABLE", value);
  if (!value.ownerMatchesTokenSid) {
    return result("blocked", "V_OWNER_MISMATCH", value);
  }
  if (!value.inheritanceProtected) {
    return result("blocked", "V_ACL_INHERITANCE_UNPROTECTED", value);
  }
  if (value.broadAllowObserved) {
    return result("blocked", "V_BROAD_ALLOW_ACE", value);
  }
  if (!value.exactExpectedAllowlist) {
    return result("blocked", "V_EXPECTED_ACL_RULES_MISMATCH", value);
  }
  return result("policy-snapshot-matched",
    "V_READ_ONLY_SNAPSHOT_NOT_AUTHORIZATION", value);
}

function main() {
  if (process.argv.length !== 3 || process.argv[2] !== "--status") {
    process.stderr.write(
      "Usage: node scripts/dot-gemini-v-ledger-audit.mjs --status\n",
    );
    process.exitCode = 2;
    return;
  }
  let report = result("blocked", "V_WINDOWS_ONLY");
  if (process.platform === "win32") {
    try {
      // Code is fixed by the checkout, not interpolated with user input.
      const ps = readFileSync(script, "utf8");
      const run = spawnSync("powershell.exe",
        ["-NoProfile", "-NonInteractive", "-EncodedCommand",
          Buffer.from(ps, "utf16le").toString("base64")],
        {
          encoding: "utf8", timeout: 15_000, maxBuffer: 8192,
          shell: false, windowsHide: true,
        });
      if (run.error) {
        report = result("blocked", "V_PROBE_LAUNCH_OR_TIMEOUT");
      } else if (run.status !== 0) {
        report = result("blocked", "V_PROBE_NONZERO");
      } else if (!run.stdout || run.stdout.length > 4096) {
        report = result("blocked", "V_PROBE_OUTPUT_UNAVAILABLE");
      } else {
        try {
          report = assess(strictNativeObservation(
            JSON.parse(run.stdout.trim()),
          ));
        } catch {
          report = result("blocked", "V_PROBE_OUTPUT_INVALID");
        }
      }
    } catch {
      report = result("blocked", "V_PROBE_SOURCE_UNAVAILABLE");
    }
  }
  // Only the strict, redacted report is printed; raw PowerShell errors,
  // NTFS SDDL, SIDs, paths and any environment/credential data are omitted.
  process.stdout.write("DOT_V_LEDGER_AUDIT " + JSON.stringify(report) + "\n");
  process.exitCode = 0;
}
main();
