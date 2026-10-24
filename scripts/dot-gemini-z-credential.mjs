#!/usr/bin/env node
/**
 * E4-B3C-Z — native OS Credential Manager retrieval safety boundary.
 *
 * --status: fixed zero-IO/read-only report; NEVER touches the user vault.
 * --inspect-local-vault: OPTIONAL real OS CredReadW, blocked unless an
 * interactive Windows terminal and then native typed confirmation.
 *
 * Neither mode returns the secret, imports an HTTP client, reads env vars,
 * writes files, initializes a ledger, grants consent or calls Gemini.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const sourceFile = resolve(dirname(fileURLToPath(import.meta.url)),
  "dot-gemini-z-native-credential-inspect.ps1");
const SUCCESS = "DOT_Z_FIXED_LOCAL_CREDENTIAL_FORMAT_OBSERVED";

function makeReport(status, reason, locallyObserved = false) {
  return {
    stage: "E4-B3C-Z", status, reason,
    credentialTarget: "DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1",
    vaultBackend: "windows-credential-manager",
    vaultAccessPerformedDuringStatus: false,
    nativeCredentialFormatObserved: locallyObserved,
    keyReturnedToNode: false,
    keyPrinted: false,
    keyForwardedToApp: false,
    keyValidatedByGoogle: false,
    userPresenceAuthenticated: false,
    googleProjectVerifiedByProvider: false,
    billingVerifiedByProvider: false,
    requestConsentVerified: false,
    oneShotAttemptReserved: false,
    ledgerInitializedByZ: false,
    providerRequests: 0,
    dispatchAllowed: false,
  };
}
function emit(report) {
  process.stdout.write("DOT_Z_CREDENTIAL_INSPECTION " +
    JSON.stringify(report) + "\n");
}
function main() {
  const cmd = process.argv[2];
  if (process.argv.length !== 3 ||
    !["--status", "--inspect-local-vault"].includes(cmd)) {
    process.stderr.write(
      "Usage: node scripts/dot-gemini-z-credential.mjs --status|--inspect-local-vault\n",
    );
    process.exitCode = 2;
    return;
  }
  if (cmd === "--status") {
    emit(makeReport("not-inspected", "Z_STATUS_NEVER_READS_CREDENTIALS"));
    return;
  }
  if (process.platform !== "win32" ||
    !process.stdin.isTTY || !process.stdout.isTTY) {
    emit(makeReport("blocked", "Z_INTERACTIVE_WINDOWS_TERMINAL_REQUIRED"));
    process.exitCode = 2;
    return;
  }

  let source;
  try {
    source = readFileSync(sourceFile, "utf8");
  } catch {
    emit(makeReport("blocked", "Z_FIXED_NATIVE_SOURCE_UNAVAILABLE"));
    process.exitCode = 2;
    return;
  }

  // The only child argument carrying data is UTF-16LE source code.
  // Native PowerShell asks for a non-secret confirmation and reads the
  // locally stored credential directly, never exporting any key bytes.
  const command = Buffer.from(source, "utf16le").toString("base64");
  const run = spawnSync("powershell.exe", [
    "-NoProfile", "-EncodedCommand", command,
  ], {
    encoding: "utf8", shell: false, windowsHide: false,
    timeout: 90_000, maxBuffer: 4096,
    // stdio inherited for native Read-Host, not captured by Node.
    stdio: "inherit",
  });
  if (run.error || run.status !== 0) {
    emit(makeReport("blocked", "Z_NATIVE_LOCAL_INSPECTION_UNVERIFIED"));
    process.exitCode = 2;
  } else {
    // Native script exit 0 is tied to a fixed output marker, but Node does
    // not capture stdout with inherited stdio. This is a reported native
    // success, not proof of key validity or a consent to use it.
    emit(makeReport("native-inspection-reported",
      "Z_NATIVE_REPORTED_FORMAT_ONLY_NOT_AUTHORIZATION", true));
  }
}
main();
