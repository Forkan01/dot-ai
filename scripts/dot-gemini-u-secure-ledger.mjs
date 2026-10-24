#!/usr/bin/env node
/**
 * E4-B3C-U — keyless secure Windows ledger bootstrap.
 *
 * --status             Read-only report (never mutates).
 * --init-secure-ledger Explicit operator action, terminal-only typed confirmation
 *                      followed by fixed Windows ACL-at-creation script.
 *
 * No args for a path, project, model, key, billing or request. No network,
 * credential APIs, Windows Hello/OS authentication, dispatch or marker writes.
 * Neither a typed phrase nor a process token constitutes identity proof.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const auditScript = resolve(root, "scripts/dot-gemini-windows-security.mjs");
const setupScript = resolve(root, "scripts/dot-gemini-u-secure-ledger.ps1");
const prefix = "DOT_WINDOWS_SECURITY_AUDIT ";
const marker = "DOT_U_LEDGER_CREATED_WITH_PROTECTED_DACL_SNAPSHOT";

function auditSnapshot() {
  const result = spawnSync(process.execPath, [auditScript, "--status"], {
    encoding: "utf8", timeout: 30_000, maxBuffer: 8192, shell: false,
    windowsHide: true,
  });
  if (result.error || result.status !== 0 || !result.stdout ||
    !result.stdout.trim().startsWith(prefix)) return null;
  try {
    const value = JSON.parse(result.stdout.trim().slice(prefix.length));
    if (!value || typeof value !== "object" || Array.isArray(value) ||
      value.stage !== "E4-B3C-T" ||
      !["observed-offline", "blocked"].includes(value.status) ||
      !["not-initialized", "folder-observed", "unsafe-target", "not-inspected"]
        .includes(value.ledgerState) ||
      typeof value.osTokenSidObserved !== "boolean" ||
      typeof value.aclReadable !== "boolean" ||
      typeof value.ownerMatchesCurrentSid !== "boolean" ||
      typeof value.aclInheritanceProtected !== "boolean" ||
      typeof value.broadWriteAllowObserved !== "boolean" ||
      value.dispatchAllowed !== false || value.credentialLoaded !== false ||
      value.keyReadAllowed !== false || value.providerRequests !== 0 ||
      value.operatorAuthenticated !== false ||
      value.windowsAclVerified !== false) return null;
    return {
      status: value.status, reason: typeof value.reason === "string" ?
        value.reason : null, ledgerState: value.ledgerState,
      sidObserved: value.osTokenSidObserved,
      aclReadable: value.aclReadable,
      ownerMatchesSid: value.ownerMatchesCurrentSid,
      inheritanceProtected: value.aclInheritanceProtected,
      broadWriteObserved: value.broadWriteAllowObserved,
    };
  } catch {
    return null;
  }
}

function emit(status, snapshot = null, reason = null) {
  process.stdout.write("DOT_U_SECURE_LEDGER " + JSON.stringify({
    stage: "E4-B3C-U", status, reason,
    ledgerState: snapshot?.ledgerState ?? "not-inspected",
    tokenSidObserved: snapshot?.sidObserved ?? false,
    aclSnapshotReadable: snapshot?.aclReadable ?? false,
    ownerMatchesCurrentSid: snapshot?.ownerMatchesSid ?? false,
    inheritanceProtected: snapshot?.inheritanceProtected ?? false,
    broadWriteObserved: snapshot?.broadWriteObserved ?? false,
    windowsAclVerified: false,
    operatorAuthenticated: false, freshOperatorChallengeVerified: false,
    googleProjectVerified: false, billingVerified: false,
    consentForSpecificRequestVerified: false,
    credentialStore: "windows-credential-manager-not-configured-by-u",
    credentialLoaded: false, credentialReadAllowed: false,
    globallyDurableOneUse: false, providerRequests: 0,
    dispatchAllowed: false,
  }) + "\n");
}

const cmd = process.argv[2];
if (process.argv.length !== 3 ||
  !["--status", "--init-secure-ledger"].includes(cmd)) {
  process.stderr.write(
    "Usage: node scripts/dot-gemini-u-secure-ledger.mjs --status|--init-secure-ledger\n",
  );
  process.exitCode = 2;
} else if (cmd === "--status") {
  const snapshot = process.platform === "win32" ? auditSnapshot() : null;
  emit(snapshot?.status === "observed-offline" ?
    "read-only-observed" : "blocked",
    snapshot, snapshot ? snapshot.reason : "U_WINDOWS_AUDIT_UNAVAILABLE");
  process.exitCode = 0;
} else if (process.platform !== "win32" ||
  !process.stdin.isTTY || !process.stdout.isTTY) {
  emit("blocked", null, "U_REQUIRES_INTERACTIVE_WINDOWS_TERMINAL");
  process.exitCode = 2;
} else {
  const snapshot = auditSnapshot();
  if (!snapshot || snapshot.status !== "observed-offline" ||
    snapshot.reason !== "T_LEDGER_NOT_INITIALIZED" ||
    snapshot.ledgerState !== "not-initialized" || !snapshot.sidObserved) {
    emit("blocked", snapshot, "U_LEDGER_MUST_BE_UNINITIALIZED");
    process.exitCode = 2;
  } else {
    process.stdout.write(
      "This will CREATE ONE permanent DOT trial-ledger folder in your Windows " +
      "user profile using protected NTFS permissions. It will NOT create an " +
      "attempt marker, read an API key, authenticate you or contact Google.\n" +
      "Existing folders are never reset or repaired.\n",
    );
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    let accepted = false;
    try {
      accepted = (await rl.question(
        "To create the folder, type CREATE DOT LEDGER: ",
      )).trim() === "CREATE DOT LEDGER";
    } catch {
      accepted = false;
    } finally {
      rl.close();
    }
    if (!accepted) {
      emit("blocked", snapshot, "U_OPERATOR_DECLINED");
      process.exitCode = 2;
    } else {
      // Only the source-controlled script is encoded, never caller arguments.
      let source = "";
      try {
        source = readFileSync(setupScript, "utf8");
      } catch {
        emit("blocked", snapshot, "U_SCRIPT_UNAVAILABLE");
        process.exitCode = 2;
      }
      if (source) {
        const run = spawnSync("powershell.exe", [
          "-NoProfile", "-NonInteractive", "-EncodedCommand",
          Buffer.from(source, "utf16le").toString("base64"),
        ], {
          encoding: "utf8", timeout: 30_000, maxBuffer: 4096,
          shell: false, windowsHide: true,
        });
        if (run.error || run.status !== 0 ||
          run.stdout?.trim() !== marker) {
          // Never print raw stdout or stderr (may contain SID or path).
          emit("blocked", null,
            run.status === 43 ? "U_TARGET_ALREADY_EXISTS" :
              "U_SECURE_DIRECTORY_CREATION_UNVERIFIED");
          process.exitCode = 2;
        } else {
          const after = auditSnapshot();
          if (after?.status === "observed-offline" &&
            after.ledgerState === "folder-observed" &&
            after.aclReadable && after.ownerMatchesSid &&
            after.inheritanceProtected && !after.broadWriteObserved) {
            emit("secure-directory-created-snapshot-only", after,
              "U_FURTHER_EFFECTIVE_ACCESS_REVIEW_REQUIRED");
            process.exitCode = 0;
          } else {
            emit("blocked", after,
              "U_POST_CREATE_SNAPSHOT_UNVERIFIED");
            process.exitCode = 2;
          }
        }
      }
    }
  }
}
