#!/usr/bin/env node
/**
 * E4-B3C-R — inspect / initialize ONE dedicated non-disposable local ledger
 * directory. NO provider transport, API key, project ID, attempt reservation,
 * external network access, billing or trusted-developer authentication.
 *
 * Usage:
 *   node scripts/dot-gemini-ledger-status.mjs --status
 *   node scripts/dot-gemini-ledger-status.mjs --init
 *
 * This CLI never deletes a ledger. --init creates ONLY an empty state folder
 * outside Git. It cannot reserve or refund an actual Gemini trial attempt.
 */
import { constants, lstatSync, mkdirSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(homedir(), ".dot-ai-gemini-trial-ledger");
const command = process.argv[2];
const allowed = process.argv.length === 3 &&
  (command === "--status" || command === "--init");

function describe() {
  try {
    const stat = lstatSync(root);
    if (!stat.isDirectory() || stat.isSymbolicLink() ||
      realpathSync.native(root) !== root ||
      (process.platform !== "win32" && (stat.mode & 0o077) !== 0) ||
      (process.platform !== "win32" && typeof process.getuid === "function" &&
        stat.uid !== process.getuid())) {
      return "unsafe-root-blocked";
    }
    return "directory-present-offline";
  } catch (error) {
    if (error && typeof error === "object" && "code" in error &&
      error.code === "ENOENT") return "not-initialized";
    return "unavailable-blocked";
  }
}
function print(state) {
  process.stdout.write(`DOT_LEDGER_STATUS ${JSON.stringify({
    status: state,
    localDirectoryPresent: state === "directory-present-offline",
    windowsAclVerified: false,
    realDeveloperAuthenticated: false,
    globalOneUseVerified: false,
    credentialLoaded: false,
    providerRequests: 0,
    dispatchAllowed: false,
  })}\n`);
}
if (!allowed) {
  process.stderr.write(
    "Usage: node scripts/dot-gemini-ledger-status.mjs --status|--init\n",
  );
  process.exitCode = 2;
} else if (command === "--status") {
  print(describe());
  process.exitCode = 0;
} else {
  // User must explicitly invoke --init. It NEVER deletes or clears a folder.
  // On Windows the 0700 mode does not prove a safe NTFS ACL.
  if (describe() !== "not-initialized") {
    print("already-present-or-unsafe-blocked");
    process.exitCode = 2;
  } else {
    try {
      mkdirSync(root, { recursive: false, mode: 0o700 });
      const status = describe();
      print(status);
      process.exitCode = status === "directory-present-offline" ? 0 : 2;
    } catch {
      print("initialization-unavailable-blocked");
      process.exitCode = 2;
    }
  }
}
