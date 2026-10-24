#!/usr/bin/env node
/**
 * E4-B3C-Y Windows Credential Manager bootstrap.
 *
 * --status: constant offline readiness report, never reads or checks vault.
 * --provision: ONLY in an interactive Windows terminal, runs fixed, audited
 *              PowerShell 5.1 script to prompt for a key privately and save
 *              it to Windows Credential Manager. Deliberate user action.
 *
 * No real Gemini call, API client, credential reader, environment secrets,
 * project-ID arguments, key bytes in Node, ledger writes or dispatch approval.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const nativePath = resolve(dirname(fileURLToPath(import.meta.url)),
  "dot-gemini-y-credential-provision.ps1");

function report(status, reason, created = false) {
  return {
    stage: "E4-B3C-Y", status, reason,
    credentialTarget: "DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1",
    localOSVault: "windows-credential-manager",
    credentialPresenceVerifiedByStatus: false,
    credentialProvisionedDuringThisInvocation: created,
    credentialRead: false,
    keyLoadedIntoNode: false,
    keyPrinted: false,
    googleProjectVerified: false,
    billingVerified: false,
    modelVerifiedByProvider: false,
    windowsOperatorAuthenticated: false,
    specificLiveConsentVerified: false,
    ledgerInitializedByY: false,
    globallyDurableOneUse: false,
    providerRequests: 0,
    dispatchAllowed: false,
  };
}

function emit(state) {
  process.stdout.write("DOT_Y_CREDENTIAL_PROVISION " +
    JSON.stringify(state) + "\n");
}

function main() {
  const cmd = process.argv[2];
  if (process.argv.length !== 3 ||
    !["--status", "--provision"].includes(cmd)) {
    process.stderr.write(
      "Usage: node scripts/dot-gemini-y-credential.mjs --status|--provision\n",
    );
    process.exitCode = 2;
    return;
  }
  if (cmd === "--status") {
    emit(report("not-inspected", "Y_STATUS_NEVER_READS_CREDENTIAL_STORE"));
    return;
  }
  if (process.platform !== "win32" ||
    !process.stdin.isTTY || !process.stdout.isTTY) {
    emit(report("blocked", "Y_INTERACTIVE_WINDOWS_TERMINAL_REQUIRED"));
    process.exitCode = 2;
    return;
  }
  let source;
  try {
    source = readFileSync(nativePath, "utf8");
  } catch {
    emit(report("blocked", "Y_NATIVE_SCRIPT_NOT_AVAILABLE"));
    process.exitCode = 2;
    return;
  }
  // Only audited source code crosses argv, base64 encoded for PowerShell.
  // The key is collected by the native child with Read-Host -AsSecureString.
  const run = spawnSync("powershell.exe", [
    "-NoProfile", "-EncodedCommand",
    Buffer.from(source, "utf16le").toString("base64"),
  ], {
    stdio: "inherit", windowsHide: false, shell: false, timeout: 120_000,
  });
  if (run.error || run.status !== 0) {
    emit(report("blocked", "Y_NATIVE_OPERATOR_ACTION_UNVERIFIED"));
    process.exitCode = 2;
  } else {
    // Child exit 0 is evidence of a successful CredWrite call, not proof
    // of future retrieval or permission to spend/use a Gemini key.
    emit(report("operator-store-reported",
      "Y_CREDWRITE_REPORTED_SUCCESS_NO_KEY_READ", true));
  }
}
main();
